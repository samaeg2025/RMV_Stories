// rmv-stories/services/engine/matchEngine.ts
import { Character } from "../../types";
import { WRESTLING_MOVES } from "../../constants";

export type MatchStatus = "idle" | "ready" | "running" | "paused" | "finished";

export interface WrestlerState {
  id: string;
  name: string;
  maxHp: number;
  hp: number;
  stamina: number;     // 0..100
  attack: number;      // base damage modifier
  defense: number;     // damage reduction
  agility: number;     // affects hit chance & cadence
  isKO: boolean;
}

export interface MatchSnapshot {
  clockMs: number;
  status: MatchStatus;
  speed: number; // 0.5, 1, 2, 4
  attackerIndex: 0 | 1;
  wrestlers: [WrestlerState, WrestlerState];
  lastEvent?: string;
  log: string[];
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const rand = (min = 0, max = 1) => Math.random() * (max - min) + min;

function fromCharacter(c: any): WrestlerState {
  // Ensure we always get a usable name
  const safeName =
    c?.nameEn?.trim?.() ||
    c?.displayName?.trim?.() ||
    c?.name?.trim?.() ||
    "Wrestler";

  return {
    id: c.id,
    name: safeName,
    maxHp: 100,
    hp: 100,
    stamina: 100,
    attack: 10,
    defense: 5,
    agility: 10,
    isKO: false,
  };
}

type Move = {
  name: string;
  hitChance: number;       // 0..1
  damage: number;          // base damage
  blockMitigation: number; // 0..1
};

function normalizeMoves(): Move[] {
  return (WRESTLING_MOVES as any[]).slice(0, 30).map((m) => {
    const hit = clamp((m["Hit Chance"] ?? 7) / 10, 0.1, 0.95);
    const dmgNum = m["Damage Effect Number"] ?? m["Effect Number"] ?? 7;
    const dmg = 5 + (dmgNum / 10) * 15; // 5..20
    const blockNum = m["Block Effect Number"] ?? 5;
    const blockMit = clamp(blockNum / 10, 0.1, 0.8);
    return {
      name: m.Name || m.name || "Move",
      hitChance: hit,
      damage: dmg,
      blockMitigation: blockMit,
    };
  });
}

const MOVES: Move[] = normalizeMoves();

export class MatchEngine {
  private state: MatchSnapshot;

  constructor(a: Character, b: Character) {
    const w1 = fromCharacter(a);
    const w2 = fromCharacter(b);

    // randomize a bit
    w1.attack += Math.floor(rand(-2, 3));
    w2.attack += Math.floor(rand(-2, 3));
    w1.defense += Math.floor(rand(-2, 3));
    w2.defense += Math.floor(rand(-2, 3));
    w1.agility += Math.floor(rand(-2, 3));
    w2.agility += Math.floor(rand(-2, 3));

    const first: 0 | 1 = rand(0, w1.agility + w2.agility) < w1.agility ? 0 : 1;

    this.state = {
      clockMs: 0,
      status: "ready",
      speed: 1,
      attackerIndex: first,
      wrestlers: [w1, w2],
      log: ["Match ready!"],
    };
  }

  snapshot(): MatchSnapshot {
    return JSON.parse(JSON.stringify(this.state));
  }

  setSpeed(mult: number) {
    this.state.speed = [0.5, 1, 2, 4].includes(mult) ? mult : 1;
  }

  pause() {
    if (this.state.status === "running") this.state.status = "paused";
  }

  start() {
    if (this.state.status === "ready" || this.state.status === "paused") {
      this.state.status = "running";
      this.pushLog("Match started!");
    }
  }

  private finishIfKO() {
    const [a, b] = this.state.wrestlers;
    if (a.isKO || b.isKO) {
      this.state.status = "finished";
      const winner = a.isKO ? b.name : a.name;
      this.pushLog(`KNOCKOUT! ${winner} wins!`);
    }
  }

  tick(deltaMs: number) {
    if (this.state.status !== "running") return;

    const scaled = deltaMs * this.state.speed;
    this.state.clockMs += scaled;

    this.passiveRegen(scaled);

    const exchangeChance = 0.15 * this.state.speed;
    if (Math.random() < exchangeChance) {
      this.exchange();
      this.finishIfKO();
    }
  }

  private passiveRegen(deltaMs: number) {
    const [a, b] = this.state.wrestlers;
    const staminaGain = (2 / 1000) * deltaMs;   // ~2/s
    const hpGain = (0.2 / 1000) * deltaMs;     // ~0.2/s

    for (const w of [a, b]) {
      if (!w.isKO) {
        w.stamina = clamp(w.stamina + staminaGain, 0, 100);
        if (w.hp > w.maxHp * 0.25) {
          w.hp = clamp(w.hp + hpGain, 0, w.maxHp);
        }
      }
    }
  }

  private chooseMove(): Move {
    const sorted = [...MOVES].sort((m1, m2) => m2.hitChance - m1.hitChance);
    const r = Math.random();
    if (r < 0.60) return sorted[0];
    if (r < 0.85) return sorted[1 % sorted.length];
    return MOVES[Math.floor(rand(0, MOVES.length))];
  }

  private exchange() {
    const atkIdx = this.state.attackerIndex;
    const defIdx = (atkIdx === 0 ? 1 : 0) as 0 | 1;
    const A = this.state.wrestlers[atkIdx];
    const D = this.state.wrestlers[defIdx];

    if (A.isKO || D.isKO) return;

    const move = this.chooseMove();

    const staminaCost = 10 - clamp(A.agility / 20, 0, 4); // 6..10
    if (A.stamina < staminaCost) {
      this.pushLog(`${A.name} looks tired…`);
      this.swapAttacker();
      return;
    }
    A.stamina = clamp(A.stamina - staminaCost, 0, 100);

    const agiBonus = clamp((A.agility - D.agility) / 50, -0.15, 0.15);
    const hitChance = clamp(move.hitChance + agiBonus, 0.05, 0.98);
    const isHit = Math.random() < hitChance;

    if (!isHit) {
      this.pushLog(`${A.name} tries ${move.name} — MISSES!`);
      this.swapAttacker();
      return;
    }

    const blocked = Math.random() < 0.35;
    const base = move.damage + (A.attack * 0.6);
    const defRed = D.defense * 0.5;
    let actual = Math.max(1, base - defRed);

    if (blocked) {
      actual = actual * (1 - move.blockMitigation);
    }

    D.hp = clamp(D.hp - actual, 0, D.maxHp);
    if (D.hp <= 0) {
      D.isKO = true;
      this.pushLog(`${A.name} lands ${move.name} — **K.O.!**`);
    } else {
      this.pushLog(`${A.name} hits ${move.name}${blocked ? " (blocked)" : ""} for ${Math.round(actual)}!`);
    }

    this.swapAttacker();
  }

  private swapAttacker() {
    this.state.attackerIndex = this.state.attackerIndex === 0 ? 1 : 0;
  }

  private pushLog(msg: string) {
    this.state.lastEvent = msg;
    this.state.log.push(msg);
    if (this.state.log.length > 30) this.state.log.shift();
  }
}
