// rmv-stories/types.ts

export type ID = string;

/* =========================
 * Global gameplay enums
 * ========================= */
export type Difficulty = 'easy' | 'normal' | 'hard' | 'legend';

export type GameMode =
  | 'EXHIBITION'          // classic 1v1 — default rules
  | 'BEST_OF'             // best of N falls (pin/submission count)
  | 'IRON_MAN'            // most falls within a time limit
  | 'LAST_MAN_STANDING'   // 10-count KO only
  | 'NO_DQ'               // weapons allowed, no DQ
  | 'CUSTOM';             // rules defined via flags

export type PlayerControl = 'human' | 'cpu';

export type MoveCategory =
  | 'ATTACK'
  | 'DEFENSE'
  | 'GRAPPLE'
  | 'STRIKE'
  | 'SIGNATURE'
  | 'FINISHER'
  | 'UTILITY';

/* =========================
 * Move catalog & ownership
 * ========================= */
export interface Move {
  id: ID;
  name: string;
  category: MoveCategory;
  tier: 1 | 2 | 3 | 4 | 5;         // rarity/power gating
  baseDamage: number;              // before scaling
  baseHit: number;                 // 0..1 (e.g., 0.75 = 75%)
  baseBlock?: number;              // 0..1 chance to block (for DEFENSE-type)
  staminaCost: number;             // stamina cost to perform
  comboAffinity?: number;          // sustains combos better (0..1)
  tags?: string[];                 // "aerial", "submission", "heavy", etc.
  levelCap?: number;               // per-move max level
  unlockCost?: number;             // store price in coins
}

export interface OwnedMove {
  moveId: ID;
  level: number;                   // training raises this
  equipped: boolean;               // part of current loadout or not
}

/* =========================
 * Match rules & comments
 * ========================= */
export interface Rules {
  pinfall: boolean;
  submission: boolean;
  dq: boolean;
  countOut: boolean;
  ropeBreak: boolean;
  timeLimitSec?: number;           // for Iron Man / custom timed modes
  weaponsAllowed?: boolean;
  fallsCountAnywhere?: boolean;
  targetFalls?: number;            // for BEST_OF (e.g., 2 = best of 3)
}

export interface Comment {
  id: ID;
  author: string;                  // "Narrator" | character name | user
  text: string;
  createdAt: string;               // ISO timestamp
  image?: string;                  // optional dataURL or URL
}

export interface LogEntry {
  id: ID;
  turn: number;
  text: string;
  isHighlight?: boolean;
}

/* =========================
 * Core domain entities
 * ========================= */
export interface Character {
  id: ID;
  nameEn: string;
  defaultImage?: string;
  images?: Array<string | { url?: string; src?: string; data?: string }>;
  power: number;                   // 0..100

  // Progression
  xp?: number;                     // character XP
  coins?: number;                  // store currency
  level?: number;                  // character level

  // Inventory & loadout
  inventory?: OwnedMove[];         // all owned moves (can be equipped)
  loadout?: {
    attackIds: ID[];               // e.g., exactly 5 equipped attack moves
    defenseIds: ID[];              // e.g., exactly 5 defense moves
    finisherIds: ID[];             // e.g., exactly 3 finisher moves
    utilityIds?: ID[];             // optional: taunts/buffs/etc.
  };

  // Stats & social
  matchesWon?: number;
  matchesLost?: number;
  comments?: Comment[];
}

export interface Match {
  id: ID;
  name: string;

  // legacy label kept for UI display ("Cage", "Street Fight", etc.)
  type: string;

  wrestlerIds: ID[];
  winnerId?: ID | null;

  // NEW: gameplay configuration
  gameMode: GameMode;                // e.g. 'EXHIBITION'
  difficulty?: Difficulty;           // AI difficulty (if any CPU involved)
  control: Record<ID, PlayerControl>; // wrestlerId -> 'human' | 'cpu'
  rules: Rules;                      // resolved rules for this match

  // Narrative/UX
  log: LogEntry[];
  story?: string;
  comments: Comment[];

  createdAt?: string;
  updatedAt?: string;
}

/* =========================
 * Turn-battle scaffolding
 * ========================= */
export interface BattleState {
  turnIndex: number;               // starts at 1
  currentActor: ID;                // who acts now
  defenderId: ID;                  // the other wrestler
  streakByWrestler: Record<ID, number>; // consecutive wins for combo DR
  hp: Record<ID, number>;          // health per wrestler
  stamina: Record<ID, number>;     // stamina per wrestler
}

/* =========================
 * Utility: reasonable default rules
 * ========================= */
export function defaultRulesFor(mode: GameMode): Rules {
  switch (mode) {
    case 'BEST_OF':
      return {
        pinfall: true,
        submission: true,
        dq: true,
        countOut: true,
        ropeBreak: true,
        targetFalls: 2,            // best of 3
      };
    case 'IRON_MAN':
      return {
        pinfall: true,
        submission: true,
        dq: true,
        countOut: true,
        ropeBreak: true,
        timeLimitSec: 900,         // 15 minutes
      };
    case 'LAST_MAN_STANDING':
      return {
        pinfall: false,
        submission: false,
        dq: false,
        countOut: false,
        ropeBreak: false,
      };
    case 'NO_DQ':
      return {
        pinfall: true,
        submission: true,
        dq: false,
        countOut: false,
        ropeBreak: false,
        weaponsAllowed: true,
      };
    case 'CUSTOM':
      // Caller must set later
      return {
        pinfall: true,
        submission: true,
        dq: true,
        countOut: true,
        ropeBreak: true,
      };
    case 'EXHIBITION':
    default:
      return {
        pinfall: true,
        submission: true,
        dq: true,
        countOut: true,
        ropeBreak: true,
      };
  }
}
