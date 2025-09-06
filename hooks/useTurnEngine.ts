// rmv-stories/hooks/useTurnEngine.ts
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as T from "../types";
import { useData } from "../contexts/DataContext";

/** ----------------- small utils ----------------- */
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const rnd = () => Math.random();
const nowIso = () => new Date().toISOString();

const toArray = <A,>(v?: A[] | null): A[] => (Array.isArray(v) ? v : []);
const pickRandom = <A,>(arr: A[]): A | undefined =>
  arr.length ? arr[Math.floor(Math.random() * arr.length)] : undefined;

type EngineCallbacks = {
  onLog?: (entry: any) => void | Promise<void>;
  onFinish?: (final: { winnerId?: string; log: any[]; result?: any }) => void | Promise<void>;
};

type Phase = "pick-attack" | "pick-defense" | "animating";

type Snap = {
  turn: number;
  attackerId?: string;
  defenderId?: string;
  turnOwnerId?: string;
  phase: Phase;
  expect?: "attack" | "defense";
  health: Record<string, number>;
  stamina: Record<string, number>;
  /** Best Of scoring */
  falls: Record<string, number>;
  fallIndex: number;
  log: any[];
  status: "active" | "finished";
};

type Engine = {
  snap: Snap;
  isRunning: boolean;
  start: () => void;
  pause: () => void;
  setSpeed: (mul: number) => void;
  chooseMove: (moveId: string) => void;
  moves: T.Move[];
};

/** Fallback moves if a bucket is empty */
const FALLBACK_ATTACK: T.Move = {
  id: "fb-atk-jab",
  name: "Quick Jab",
  category: "ATTACK",
  baseDamage: 6,
  baseHit: 0.9,
  tier: 1,
  staminaCost: 2,
};
const FALLBACK_DEFENSE: T.Move = {
  id: "fb-def-guard",
  name: "Basic Guard",
  category: "DEFENSE",
  baseBlock: 0.4,
  baseHit: 1.0,
  tier: 1,
  staminaCost: 2,
};
const FALLBACK_FINISHER: T.Move = {
  id: "fb-fin-ddt",
  name: "Quick DDT",
  category: "FINISHER",
  baseDamage: 20,
  baseHit: 0.6,
  tier: 2,
  staminaCost: 8,
};

/** Build a map by id for O(1) lookups */
function indexMoves(moves: T.Move[]): Record<string, T.Move> {
  const m: Record<string, T.Move> = {};
  for (const mv of moves) m[mv.id] = mv;
  return m;
}

/** Safely translate a list of ids to actual move defs, with fallback if empty */
function buildMoveKit(
  ids: string[] | undefined | null,
  movesById: Record<string, T.Move>,
  category: "ATTACK" | "DEFENSE" | "FINISHER"
) {
  const list: T.Move[] = [];
  for (const id of toArray(ids)) {
    const mv = movesById[id];
    if (mv) list.push(mv);
  }
  if (list.length === 0) {
    if (category === "ATTACK") list.push(FALLBACK_ATTACK);
    else if (category === "DEFENSE") list.push(FALLBACK_DEFENSE);
    else list.push(FALLBACK_FINISHER);
  }
  return list;
}

/** Resolve an exchange between one attack and one defense */
function resolveExchange(
  attacker: { id: string; move: T.Move },
  defender: { id: string; move: T.Move }
) {
  const atk = attacker.move;
  const def = defender.move;

  const baseHit = clamp01(atk.baseHit ?? 0.8);
  const block = clamp01(def.baseBlock ?? 0.0);
  const hitP = clamp01(baseHit * (1 - block * 0.9)); // simple mitigation

  const didHit = rnd() < hitP;
  const baseDmg = Math.max(0, atk.baseDamage ?? 0);
  const mitig = didHit ? Math.round(baseDmg * (1 - block * 0.7)) : 0;

  const winnerId = didHit ? attacker.id : defender.id;
  const loserId = didHit ? defender.id : attacker.id;

  const text = didHit
    ? `${attacker.id} lands ${atk.name} for ${mitig} damage (block ${Math.round(block * 100)}%).`
    : `${defender.id} blocked ${attacker.id}'s ${atk.name}.`;

  return { didHit, damage: mitig, winnerId, loserId, text, attackName: atk.name, defenseName: def.name };
}

/** Simple CPU policy */
function cpuPick(moves: T.Move[], want: "attack" | "defense"): T.Move {
  if (want === "defense") {
    const sorted = [...moves].sort((a, b) => (b.baseBlock ?? 0) - (a.baseBlock ?? 0));
    return sorted[0] || FALLBACK_DEFENSE;
  } else {
    const score = (m: T.Move) => (m.baseDamage ?? 0) * clamp01(m.baseHit ?? 0.8);
    const sorted = [...moves].sort((a, b) => score(b) - score(a));
    return sorted[0] || FALLBACK_ATTACK;
  }
}

/** ----------------- THE HOOK ----------------- */
export function useTurnEngine(
  match: T.Match,
  wrestlers: T.Character[],
  cb: EngineCallbacks = {}
): Engine {
  const moves: T.Move[] = []; // TODO: fetch moves from API

  // Indexed list and per-wrestler kits
  const movesById = useMemo(() => indexMoves(moves || []), [moves]);

  const kits = useMemo(() => {
    const k: Record<string, { ATTACK: T.Move[]; DEFENSE: T.Move[]; FINISHER: T.Move[] }> = {};
    for (const w of toArray(wrestlers)) {
      const lo = w.loadout || { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] };
      k[w.id] = {
        ATTACK: buildMoveKit(lo.attackIds, movesById, "ATTACK"),
        DEFENSE: buildMoveKit(lo.defenseIds, movesById, "DEFENSE"),
        FINISHER: buildMoveKit(lo.finisherIds, movesById, "FINISHER"),
      };
    }
    return k;
  }, [wrestlers, movesById]);

  // initial snap
  const firstId = wrestlers[0]?.id;
  const secondId = wrestlers[1]?.id;
  const [snap, setSnap] = useState<Snap>(() => ({
    turn: 1,
    attackerId: firstId,
    defenderId: secondId,
    turnOwnerId: firstId,
    phase: "pick-attack",
    expect: "attack",
    health: {
      [firstId || "A"]: 100,
      [secondId || "B"]: 100,
    },
    stamina: {
      [firstId || "A"]: 100,
      [secondId || "B"]: 100,
    },
    falls: { [firstId || "A"]: 0, [secondId || "B"]: 0 },
    fallIndex: 1,
    log: [],
    status: "active",
  }));

  // running state
  const [isRunning, setRunning] = useState(false);
  const speedRef = useRef(1); // 1x, 2x, 4x
  const timerRef = useRef<number | null>(null);

  // local selections in current turn
  const selectionRef = useRef<{ attack?: T.Move; defense?: T.Move }>({});

  // post log helper
  const postLog = useCallback(
    async (entry: any) => {
      setSnap((s) => ({ ...s, log: [...s.log, entry] }));
      try {
        await cb.onLog?.(entry);
      } catch {}
    },
    [cb.onLog]
  );

  // choose move (for human)
  const chooseMove = useCallback(
    (moveId: string) => {
      if (snap.status === "finished") return;
      const owner = snap.turnOwnerId!;
      const expect = snap.expect || "attack";
      const kit = kits[owner] || { ATTACK: [FALLBACK_ATTACK], DEFENSE: [FALLBACK_DEFENSE], FINISHER: [FALLBACK_FINISHER] };

      if (expect === "attack") {
        const all = [...toArray(kit.ATTACK), ...toArray(kit.FINISHER)];
        const mv = all.find((m) => m.id === moveId) || kit.ATTACK[0];
        selectionRef.current.attack = mv;
        setSnap((s) => ({ ...s, phase: "pick-defense", expect: "defense" }));
      } else {
        const mv = toArray(kit.DEFENSE).find((m) => m.id === moveId) || kit.DEFENSE[0];
        selectionRef.current.defense = mv;
        setSnap((s) => ({ ...s, phase: "animating", expect: undefined }));
      }
    },
    [kits, snap.expect, snap.status, snap.turnOwnerId]
  );

  // main tick (CPU decisions & resolution)
  const tick = useCallback(() => {
    setSnap((s) => {
      if (s.status === "finished") return s;

      const attackerId = s.turnOwnerId!;
      const defenderId = s.defenderId!;
      const attackerIsCpu = (match.control?.[attackerId] ?? "cpu") !== "human";
      const defenderIsCpu = (match.control?.[defenderId] ?? "cpu") !== "human";

      const atkKit = kits[attackerId] || { ATTACK: [FALLBACK_ATTACK], DEFENSE: [FALLBACK_DEFENSE], FINISHER: [FALLBACK_FINISHER] };
      const defKit = kits[defenderId] || { ATTACK: [FALLBACK_ATTACK], DEFENSE: [FALLBACK_DEFENSE], FINISHER: [FALLBACK_FINISHER] };

      // if expecting attack and attacker is CPU, pick immediately
      if (s.expect === "attack" && attackerIsCpu) {
        const mv = cpuPick([...toArray(atkKit.ATTACK), ...toArray(atkKit.FINISHER)], "attack");
        selectionRef.current.attack = mv;
        return { ...s, phase: "pick-defense", expect: "defense" };
      }
      // if expecting defense and defender is CPU, pick immediately and go to resolve
      if (s.expect === "defense" && defenderIsCpu) {
        const mv = cpuPick(toArray(defKit.DEFENSE), "defense");
        selectionRef.current.defense = mv;
        return { ...s, phase: "animating", expect: undefined };
      }

      // if animating, resolve exchange after a small "animation delay"
      if (s.phase === "animating") {
        const attackMove = selectionRef.current.attack || atkKit.ATTACK[0];
        const defenseMove = selectionRef.current.defense || defKit.DEFENSE[0];

        const res = resolveExchange(
          { id: attackerId, move: attackMove },
          { id: defenderId, move: defenseMove }
        );

        const nh = { ...s.health };
        nh[res.loserId] = clamp(nh[res.loserId] - res.damage, 0, 100);

        // structured + readable log entries
        const turnHead = {
          turn: s.turn,
          text: `Turn ${s.turn}: ${attackerId} attacks, ${defenderId} defends.`,
          attackerId,
          defenderId,
          at: nowIso(),
        };
        const action = {
          turn: s.turn,
          text: res.text,
          attackerId,
          defenderId,
          attackMoveName: res.attackName,
          defenseMoveName: res.defenseName,
          damage: res.damage,
          didHit: res.didHit,
          isHighlight: true,
          at: nowIso(),
        };

        // KO?
        const isKO = nh[res.loserId] <= 0;

        // BEST OF logic
        if (isKO) {
          const nextFalls = { ...s.falls };
          nextFalls[res.winnerId] = (nextFalls[res.winnerId] ?? 0) + 1;

          const targetFalls =
            match.gameMode === "BEST_OF"
              ? Number(match.rules?.targetFalls ?? 2)
              : 1;

          const winnerScore = nextFalls[res.winnerId] || 0;
          const loserScore = nextFalls[res.loserId] || 0;

          const fallLogHead = {
            turn: s.turn,
            text: `Fall ${s.fallIndex} to ${res.winnerId} (Score ${winnerScore}–${loserScore}).`,
            winnerId: res.winnerId,
            loserId: res.loserId,
            isHighlight: true,
            at: nowIso(),
          };

          // If reached target falls (BEST_OF) or non-BEST_OF (target=1) → finish match
          if (winnerScore >= targetFalls) {
            const finalLog = [...s.log, turnHead, action, fallLogHead];

            // callbacks outside state reducer
            queueMicrotask(async () => {
              try {
                await cb.onLog?.(turnHead);
                await cb.onLog?.(action);
                await cb.onLog?.(fallLogHead);
                await cb.onFinish?.({
                  winnerId: res.winnerId,
                  log: finalLog,
                  result: { winnerId: res.winnerId },
                });
              } catch {}
            });

            return {
              ...s,
              log: finalLog,
              health: nh,
              falls: nextFalls,
              status: "finished",
            };
          }

          // Not finished yet → reset for next fall, fall winner starts next
          const a = res.winnerId;
          const d = res.loserId;

          const resetHealth = { ...nh, [a]: 100, [d]: 100 };
          const resetStamina = { ...s.stamina, [a]: 100, [d]: 100 };

          const nextLog = [...s.log, turnHead, action, fallLogHead];

          queueMicrotask(async () => {
            try {
              await cb.onLog?.(turnHead);
              await cb.onLog?.(action);
              await cb.onLog?.(fallLogHead);
            } catch {}
          });

          return {
            ...s,
            log: nextLog,
            health: resetHealth,
            stamina: resetStamina,
            attackerId: a,
            defenderId: d,
            turnOwnerId: a,
            turn: s.turn + 1,
            fallIndex: s.fallIndex + 1,
            falls: nextFalls,
            phase: "pick-attack",
            expect: "attack",
            status: "active",
          };
        }

        // No KO → continue normal flow
        const newTurn = s.turn + 1;
        const nextOwner = res.winnerId;
        const nextDef = res.loserId;
        const nextLog = [...s.log, turnHead, action];

        queueMicrotask(async () => {
          try {
            await cb.onLog?.(turnHead);
            await cb.onLog?.(action);
          } catch {}
        });

        return {
          ...s,
          log: nextLog,
          health: nh,
          turn: newTurn,
          turnOwnerId: nextOwner,
          attackerId: nextOwner,
          defenderId: nextDef,
          phase: "pick-attack",
          expect: "attack",
          status: "active",
        };
      }

      return s;
    });
  }, [kits, match.control, match.gameMode, match.rules?.targetFalls, cb]);

  // Start/pause controls
  const start = useCallback(() => {
    if (timerRef.current) return;
    setRunning(true);
    const baseMs = 600; // base heartbeat
    const run = () => {
      tick();
      timerRef.current = window.setTimeout(
        run,
        Math.max(100, baseMs / speedRef.current)
      ) as unknown as number;
    };
    timerRef.current = window.setTimeout(run, 0) as unknown as number;
  }, [tick]);

  const pause = useCallback(() => {
    setRunning(false);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const setSpeed = useCallback(
    (mul: number) => {
      speedRef.current = Math.max(1, Math.min(8, Math.floor(mul)));
      if (timerRef.current) {
        pause();
        start();
      }
    },
    [pause, start]
  );

  // Cleanup on unmount or match change
  useEffect(() => () => pause(), [pause]);

  // Reset snap if match/wrestlers change
  useEffect(() => {
    const a = wrestlers[0]?.id;
    const d = wrestlers[1]?.id;
    setSnap({
      turn: 1,
      attackerId: a,
      defenderId: d,
      turnOwnerId: a,
      phase: "pick-attack",
      expect: "attack",
      health: { [a || "A"]: 100, [d || "B"]: 100 },
      stamina: { [a || "A"]: 100, [d || "B"]: 100 },
      falls: { [a || "A"]: 0, [d || "B"]: 0 },
      fallIndex: 1,
      log: [],
      status: "active",
    });
    selectionRef.current = {};
  }, [match.id, wrestlers.map((w) => w.id).join("|")]);

  return {
    snap,
    isRunning,
    start,
    pause,
    setSpeed,
    chooseMove,
    moves: [], // expose all moves for pages to map ids → defs
  };
}
