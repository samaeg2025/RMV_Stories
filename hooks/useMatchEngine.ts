// rmv-stories/hooks/useTurnEngine.ts
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import * as T from "../types";
import {
  RNG,
  mulberry32,
  HIT,
  STAMINA,
  computeHitChance,
  computeBlockChance,
  computeReversalChance,
  computeDamage,
} from "../game/config";

/** Minimal move reference for action picking */
type MoveRef = {
  id: string;
  def: T.Move;
  level: number; // owned level or 1
  category: T.MoveCategory;
};

export type EngineStatus = "idle" | "awaiting-input" | "resolving" | "finished";

export type EngineAction =
  | { type: "RESET"; seed?: number }
  | { type: "PICK_MOVE"; wrestlerId: string; moveId: string; defenseMoveId?: string }
  | { type: "CPU_TURN" }
  | { type: "RESOLVE" }
  | { type: "TICK" }; // reserved for timed modes (iron man), not used yet

export interface TurnSnapshot {
  status: EngineStatus;
  seed: number;
  turnIndex: number;
  actorId: string;     // who acts now
  defenderId: string;  // the other side
  streakBy: Record<string, number>;
  hp: Record<string, number>;
  stamina: Record<string, number>;
  chosen: { [id: string]: string | undefined }; // wrestlerId -> moveId (for current resolution)
  log: T.LogEntry[];
  winnerId?: string | null;
}

export interface UseTurnEngineOpts {
  /** optional initial seed for deterministic sims */
  seed?: number;
  /** called when a winner is decided */
  onFinish?: (payload: { winnerId: string; log: T.LogEntry[] }) => void;
  /** initial HP/stamina (defaults 100) */
  baseHP?: number;
  baseStamina?: number;
}

/** Build a quick lookup: moveId -> (def, level) for a given character */
function buildMoveKit(char: T.Character, moveDefs: T.Move[]): Record<string, MoveRef> {
  const byId: Record<string, T.Move> = {};
  for (const d of moveDefs) byId[d.id] = d;

  const invLevels = new Map<string, number>();
  for (const om of char.inventory || []) invLevels.set(om.moveId, om.level ?? 1);

  const kit: Record<string, MoveRef> = {};
  const load = char.loadout || { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] };
  const ids = new Set<string>([
    ...load.attackIds,
    ...load.defenseIds,
    ...load.finisherIds,
    ...(load.utilityIds || []),
  ]);

  for (const id of ids) {
    const def = byId[id];
    if (!def) continue;
    kit[id] = {
      id,
      def,
      level: invLevels.get(id) ?? 1,
      category: def.category,
    };
  }
  return kit;
}

type State = TurnSnapshot & {
  // cached context
  order: string[]; // [w1, w2]
  control: Record<string, T.PlayerControl>;
  difficulty: T.Difficulty;
  rng: RNG;
};

function makeInitialState(
  match: T.Match,
  roster: T.Character[],
  opts: UseTurnEngineOpts
): State {
  const [w1, w2] = match.wrestlerIds;
  const baseHP = Math.max(1, opts.baseHP ?? 100);
  const baseSTM = Math.max(1, opts.baseStamina ?? 100);
  const seed = typeof opts.seed === "number" ? opts.seed : Date.now() >>> 0;

  return {
    status: match.winnerId ? "finished" : "awaiting-input",
    seed,
    turnIndex: 1,
    actorId: w1,
    defenderId: w2,
    streakBy: { [w1]: 0, [w2]: 0 },
    hp: { [w1]: baseHP, [w2]: baseHP },
    stamina: { [w1]: baseSTM, [w2]: baseSTM },
    chosen: {},
    log: match.log || [],
    winnerId: match.winnerId ?? null,

    order: [w1, w2],
    control: match.control || { [w1]: "cpu", [w2]: "cpu" },
    difficulty: match.difficulty || "normal",
    rng: mulberry32(seed),
  };
}

function swapRoles(s: State): State {
  return { ...s, actorId: s.defenderId, defenderId: s.actorId };
}

/** Helper: push a log line with next turn number */
function logLine(s: State, text: string, isHighlight = false): T.LogEntry {
  return {
    id: `log_${s.turnIndex}_${Math.random().toString(36).slice(2, 7)}`,
    turn: s.turnIndex,
    text,
    isHighlight,
  };
}

/** CPU move selection: simple expected-value scorer */
function pickCpuMove(
  s: State,
  actor: T.Character,
  defender: T.Character,
  actorKit: Record<string, MoveRef>,
  rng: RNG
): string | undefined {
  // Prefer: FINISHER when defender HP low, else ATTACK/GRAPPLE, rarely DEFENSE
  const moves = Object.values(actorKit);
  if (!moves.length) return undefined;

  let bestScore = -Infinity;
  let best: MoveRef | undefined;

  for (const mv of moves) {
    const baseHit = mv.def.baseHit ?? 0.7;
    const baseBlock = mv.def.baseBlock ?? 0.0;

    // crude hp ratios
    const aStam = (s.stamina[actor.id] ?? 100) / 100;
    const aStreak = s.streakBy[actor.id] ?? 0;

    // small jitter so choices vary
    const jitter = (rng() - 0.5) * 0.02;

    // expected hit chance (no explicit defender defense move here)
    const pHit = computeHitChance(baseHit, {
      attackerPower: actor.power ?? 50,
      attackerStaminaRatio: aStam,
      attackerStreak: aStreak,
      rngJitter: jitter,
    });

    const dmg = computeDamage({
      baseDamage: mv.def.baseDamage,
      attackerPower: actor.power ?? 50,
      moveLevel: mv.level,
    });

    // prefer finishers if defender is low or if we have stamina
    let bias = 0;
    const dHP = s.hp[defender.id] ?? 100;
    if (mv.category === "FINISHER") {
      bias += dHP <= 35 ? 10 : 4;
    } else if (mv.category === "DEFENSE") {
      bias -= 2; // slightly disfavor defense on CPU attack turns
    }

    const staminaPenalty = Math.max(0, mv.def.staminaCost - 8) * 0.5;
    const expected = pHit * dmg - staminaPenalty + bias;

    if (expected > bestScore) {
      bestScore = expected;
      best = mv;
    }
  }

  return best?.id;
}

/** Resolve a single clash between actor's chosen move and defender defense (optional) */
function resolveClash(
  s: State,
  actor: T.Character,
  defender: T.Character,
  chosenAttack: MoveRef | undefined,
  chosenDefense: MoveRef | undefined
): { next: "same" | "swap" | "reverse"; dmg: number; blocked: boolean; crit: boolean; ko: boolean } {
  const rng = s.rng;

  // No attack picked — pass turn
  if (!chosenAttack) {
    return { next: "swap", dmg: 0, blocked: false, crit: false, ko: false };
  }

  const aStamRatio = (s.stamina[actor.id] ?? 100) / 100;
  const aStreak = s.streakBy[actor.id] ?? 0;
  const dStamRatio = (s.stamina[defender.id] ?? 100) / 100;

  // 1) Reversal chance
  const pRev = computeReversalChance(s.difficulty, {
    defenderPower: defender.power ?? 50,
    attackerStreak: aStreak,
  });
  if (rng() <= pRev) {
    // light counter damage
    const cd = Math.max(1, Math.round((chosenAttack.def.baseDamage || 8) * 0.25));
    return { next: "reverse", dmg: cd, blocked: false, crit: false, ko: false };
  }

  // 2) Block chance (only if defense move present)
  let blocked = false;
  let baseBlock = chosenDefense?.def.baseBlock ?? 0;
  if (baseBlock > 0) {
    const pBlock = computeBlockChance(baseBlock, {
      defenderPower: defender.power ?? 50,
      defenderStaminaRatio: dStamRatio,
      attackerStreak: aStreak,
    });
    blocked = Math.random() <= pBlock;
  }

  // 3) Hit chance
  const baseHit = chosenAttack.def.baseHit ?? 0.7;
  const hit = computeHitChance(baseHit, {
    attackerPower: actor.power ?? 50,
    attackerStaminaRatio: aStamRatio,
    attackerStreak: aStreak,
    rngJitter: (rng() - 0.5) * 0.06, // ±3% wobble applied multiplicatively in helper
  });
  if (rng() > hit) {
    // miss → turn swaps
    return { next: "swap", dmg: 0, blocked: false, crit: false, ko: false };
  }

  // 4) Damage (possible crit)
  const crit = rng() <= HIT.CRIT_CHANCE;
  const dmg = computeDamage({
    baseDamage: chosenAttack.def.baseDamage,
    attackerPower: actor.power ?? 50,
    moveLevel: chosenAttack.level,
    crit,
    blocked,
  });

  // If we hit, attacker keeps turn ("same"), unless we decide to swap on block.
  // To make defense valuable, if fully blocked we swap; if partial block, still keep?
  // We'll make blocked hit still "same" so attacker can chain unless combo DR kicks in; tweak if needed.
  const next = blocked ? "swap" : "same";

  const dNewHP = Math.max(0, (s.hp[defender.id] ?? 100) - dmg);
  const ko = dNewHP <= 0;

  return { next, dmg, blocked, crit, ko };
}

function reducer(s: State, a: EngineAction): State {
  switch (a.type) {
    case "RESET": {
      // preserve order/control/difficulty; reset stats/log
      const base = 100;
      const rng = mulberry32(typeof a.seed === "number" ? a.seed : s.seed);
      return {
        ...s,
        status: "awaiting-input",
        seed: typeof a.seed === "number" ? a.seed : s.seed,
        rng,
        turnIndex: 1,
        actorId: s.order[0],
        defenderId: s.order[1],
        streakBy: { [s.order[0]]: 0, [s.order[1]]: 0 },
        hp: { [s.order[0]]: base, [s.order[1]]: base },
        stamina: { [s.order[0]]: base, [s.order[1]]: base },
        chosen: {},
        log: [],
        winnerId: null,
      };
    }
    case "PICK_MOVE": {
      if (s.status === "finished") return s;
      // store chosen move for the actor; defenseMoveId is optional (when we add reactive defense)
      const chosen = { ...s.chosen, [a.wrestlerId]: a.moveId };
      return { ...s, chosen, status: "resolving" };
    }
    case "CPU_TURN": {
      // no-op here; UI should call pick after computing CPU choice
      return s;
    }
    case "RESOLVE": {
      if (s.status === "finished") return s;

      // Resolve currently chosen actor move vs optional defender defense (if any)
      const nextState = { ...s };
      const actorId = s.actorId;
      const defenderId = s.defenderId;

      // Safety: must have a chosen move for actor; if none, swap
      const actorMoveId = s.chosen[actorId];
      const defenderMoveId = s.chosen[defenderId]; // reserved for future reactive defense
      const actorRef = nextState as any; // will be enriched by external helpers in the hook wrapper
      if (!actorMoveId || !actorRef.__kits) {
        // swap turn if no choice
        nextState.status = "awaiting-input";
        return swapRoles({ ...nextState, turnIndex: s.turnIndex + 1, chosen: {} });
      }

      const kits: Record<string, Record<string, MoveRef>> = (actorRef.__kits as any) || {};
      const actorKit = kits[actorId] || {};
      const defenderKit = kits[defenderId] || {};

      const atk = (actorKit[actorMoveId] || undefined) as MoveRef | undefined;
      const def = defenderMoveId ? (defenderKit[defenderMoveId] || undefined) : undefined;

      // Spend stamina for attack
      if (atk) {
        nextState.stamina[actorId] = Math.max(0, (nextState.stamina[actorId] ?? 100) - (atk.def.staminaCost ?? 0));
      }

      const res = resolveClash(
        s,
        actorRef.__charMap[actorId],
        actorRef.__charMap[defenderId],
        atk,
        def
      );

      // Apply damage
      if (res.dmg > 0) {
        nextState.hp[defenderId] = Math.max(0, (nextState.hp[defenderId] ?? 100) - res.dmg);
      }

      // Log message
      const aName = actorRef.__charMap[actorId]?.nameEn || actorId;
      const dName = actorRef.__charMap[defenderId]?.nameEn || defenderId;
      let line = `⚡ ${aName} used ${(atk?.def.name) || "a move"}`;
      if (res.crit) line += " (CRIT)";
      if (res.blocked) line += ` — ${dName} blocked`;
      if (res.dmg > 0) line += ` • ${res.dmg} dmg`;
      const entry = logLine(s, line, res.crit || res.blocked);
      nextState.log = [...s.log, entry];

      // KO?
      if (res.ko) {
        nextState.status = "finished";
        nextState.winnerId = actorId;
        const winEntry = logLine(s, `🏁 ${aName} wins by KO!`, true);
        nextState.log = [...nextState.log, winEntry];
        return { ...nextState, chosen: {} };
      }

      // Update streaks & turn ownership
      if (res.next === "same") {
        nextState.streakBy[actorId] = (nextState.streakBy[actorId] ?? 0) + 1;
        nextState.streakBy[defenderId] = 0;
        // Actor retains the turn; still awaiting next input
        nextState.status = "awaiting-input";
        nextState.turnIndex = s.turnIndex + 1;
        nextState.chosen = {};
        return nextState;
      }

      if (res.next === "reverse") {
        // Counter damage already applied; swap turn
        nextState.streakBy[actorId] = 0;
        nextState.streakBy[defenderId] = 1; // give defender momentum for reversing
        nextState.status = "awaiting-input";
        nextState.turnIndex = s.turnIndex + 1;
        nextState.chosen = {};
        return swapRoles(nextState);
      }

      // swap by default
      nextState.streakBy[actorId] = 0;
      nextState.streakBy[defenderId] = 0;
      nextState.status = "awaiting-input";
      nextState.turnIndex = s.turnIndex + 1;
      nextState.chosen = {};
      return swapRoles(nextState);
    }
    case "TICK": {
      // reserved for timed modes (Iron Man)
      return s;
    }
    default:
      return s;
  }
}

/**
 * Turn-based engine hook.
 * - Accepts the current match, the two wrestlers, and the global move DB.
 * - Exposes snapshot + functions to pick moves (human) and to have CPU act.
 * - Calls `onFinish` when a winner is decided (so the page can persist).
 */
export function useTurnEngine(
  match: T.Match,
  roster: T.Character[],
  moveDB: T.Move[],
  opts: UseTurnEngineOpts = {}
) {
  // Character map & kits (per-character move lookup)
  const charMap = useMemo(
    () => Object.fromEntries(roster.map((c) => [c.id, c] as const)),
    [roster]
  );
  const kits = useMemo(
    () =>
      Object.fromEntries(
        roster.map((c) => [c.id, buildMoveKit(c, moveDB)] as const)
      ),
    [roster, moveDB]
  );

  const [state, dispatchBase] = useReducer(
    reducer,
    makeInitialState(match, roster, opts)
  );

  // Attach transient helpers into reducer scope (safe via ref)
  const helpersRef = useRef<{ kits: typeof kits; charMap: typeof charMap }>();
  helpersRef.current = { kits, charMap };

  const dispatch = useCallback((a: EngineAction) => {
    // inject helpers into state just-in-time
    (state as any).__kits = helpersRef.current?.kits;
    (state as any).__charMap = helpersRef.current?.charMap;
    // @ts-ignore
    return dispatchBase(a);
  }, [state]);

  // When someone wins, notify parent exactly once for that winner/log
  const finishNotifiedRef = useRef<string | null>(null);
  useEffect(() => {
    if (state.status === "finished" && state.winnerId && finishNotifiedRef.current !== state.winnerId) {
      finishNotifiedRef.current = state.winnerId;
      opts.onFinish?.({ winnerId: state.winnerId, log: state.log });
    }
  }, [state.status, state.winnerId, state.log, opts]);

  // Public API
  const pickHumanMove = useCallback((wrestlerId: string, moveId: string) => {
    dispatch({ type: "PICK_MOVE", wrestlerId, moveId });
    dispatch({ type: "RESOLVE" });
  }, [dispatch]);

  const performCpuTurn = useCallback(() => {
    const actorId = state.actorId;
    const defenderId = state.defenderId;
    const actor = charMap[actorId];
    const defender = charMap[defenderId];
    const kit = kits[actorId];

    const mvId = pickCpuMove(state as any, actor, defender, kit, state.rng);
    if (!mvId) {
      // pass if no move
      dispatch({ type: "RESOLVE" });
      return;
    }
    dispatch({ type: "PICK_MOVE", wrestlerId: actorId, moveId: mvId });
    dispatch({ type: "RESOLVE" });
  }, [state, dispatch, kits, charMap]);

  const reset = useCallback((seed?: number) => {
    finishNotifiedRef.current = null;
    dispatch({ type: "RESET", seed });
  }, [dispatch]);

  // Convenience flags
  const isFinished = state.status === "finished";
  const isAwaitingInput = state.status === "awaiting-input";

  return {
    snapshot: state as TurnSnapshot,
    isFinished,
    isAwaitingInput,
    pickHumanMove,
    performCpuTurn,
    reset,
  };
}
