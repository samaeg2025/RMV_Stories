// rmv-stories/game/config.ts
// Central place for gameplay tuning + small math helpers.
// Keeps numbers out of components/engine so balancing is easy.

import type { Difficulty } from "../types";

/* ===============================
 * General numeric helpers
 * =============================== */
export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic RNG (mulberry32) for reproducible sims/tests */
export type RNG = () => number;
export function mulberry32(seed: number): RNG {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/* ===============================
 * Loadout & inventory rules
 * =============================== */
export const LOADOUT_SLOTS = {
  ATTACK: 5,     // exactly 5 equipped attack moves
  DEFENSE: 5,    // exactly 5 equipped defense moves
  FINISHER: 3,   // exactly 3 finishers
  UTILITY_MAX: 3 // up to 3 optional
} as const;

/* ===============================
 * Hit / Crit / Block tuning
 * =============================== */
export const HIT = {
  MIN: 0.35,          // lower clamp for hit chance
  MAX: 0.95,          // upper clamp for hit chance
  CRIT_CHANCE: 0.05,  // flat 5%
  CRIT_MULT: 1.25,    // 25% extra dmg
  RNG_WOBBLE: 0.03,   // ±3% variance to hit calc
};

export const BLOCK = {
  REDUCTION: 0.35,    // 35% of damage goes through on successful block
};

/* ===============================
 * Stamina system
 * =============================== */
export const STAMINA = {
  MAX: 100,
  REGEN_IDLE: 8,      // per second when idle
  REGEN_MOVE: 4,      // per second when acting/moving
  REGEN_STUN: 2,      // per second when stunned
  LOW_THRESHOLD: 0.30, // below 30% stamina → slight penalties
  LOW_ATTACK_SCALING: 0.90,   // 10% worse when low
  LOW_DEFENSE_SCALING: 0.90,
};

/* ===============================
 * Combo / Diminishing Returns
 * =============================== */
export const COMBO = {
  START_PENALTY_AT: 3,     // streak ≥ 3 starts to get harder
  STEP_PENALTY: 0.12,      // -12% effective hit scaling per step after 2
  FLOOR: 0.60,             // never reduce below 60% effectiveness
  ANTI_BOOST_STEP: 0.06,   // defender gets +6% block/reversal per step after 2
  ANTI_BOOST_CAP: 0.25,    // up to +25% advantage to break the streak
};

/** Returns attacker hit scaling given streak length (≥0) */
export function comboHitScaling(streak: number): number {
  if (streak < COMBO.START_PENALTY_AT) return 1;
  const extra = streak - (COMBO.START_PENALTY_AT - 1); // streak=3 -> 1 step
  const scale = 1 - COMBO.STEP_PENALTY * extra;
  return clamp(scale, COMBO.FLOOR, 1);
}

/** Returns defender anti-combo boost to block/reversal odds */
export function antiComboBoost(streak: number): number {
  if (streak < COMBO.START_PENALTY_AT) return 0;
  const extra = streak - (COMBO.START_PENALTY_AT - 1);
  return clamp(COMBO.ANTI_BOOST_STEP * extra, 0, COMBO.ANTI_BOOST_CAP);
}

/* ===============================
 * Difficulty knobs
 * =============================== */
export const DIFFICULTY_REVERSAL_BASE: Record<Difficulty, number> = {
  easy: 0.12,
  normal: 0.18,
  hard: 0.22,
  legend: 0.26,
};

export const DIFFICULTY_REWARD_MULT: Record<Difficulty, number> = {
  easy: 1.0,
  normal: 1.1,
  hard: 1.2,
  legend: 1.35,
};

/** CPU AI weights per difficulty (higher = more emphasis) */
export const AI_WEIGHTS: Record<
  Difficulty,
  { dmg: number; hit: number; stun: number; fin: number; eff: number; risk: number; combo: number }
> = {
  easy:   { dmg: 1.0, hit: 1.0, stun: 0.6, fin: 0.8, eff: 0.8, risk: 0.8, combo: 0.6 },
  normal: { dmg: 1.1, hit: 1.1, stun: 0.8, fin: 1.0, eff: 1.0, risk: 1.0, combo: 0.8 },
  hard:   { dmg: 1.2, hit: 1.2, stun: 1.0, fin: 1.2, eff: 1.1, risk: 1.1, combo: 1.0 },
  legend: { dmg: 1.3, hit: 1.3, stun: 1.2, fin: 1.4, eff: 1.2, risk: 1.2, combo: 1.1 },
};

/* ===============================
 * Progression / Store / Rewards
 * =============================== */
export const STORE = {
  BASE_COST: 200,              // baseline coin price for tier 1
  TIER_MULT: 0.25,             // +25% cost per tier step
};

export function calcMoveCost(tier: 1|2|3|4|5, base: number = STORE.BASE_COST): number {
  return Math.round(base * (1 + STORE.TIER_MULT * (tier - 1)));
}

export const TRAINING = {
  DMG_PER_LVL: 2,              // +2 damage per level
  HIT_PER_LVL: 0.01,           // +1% hit per level (clamped by HIT.MAX)
  STAMINA_REDUCE_EVERY: 3,     // reduce stamina cost by 1 every 3 levels
};

export function moveLevelDamageBonus(level: number) {
  return TRAINING.DMG_PER_LVL * level;
}
export function moveLevelHitBonus(level: number) {
  return TRAINING.HIT_PER_LVL * level;
}

export const REWARDS = {
  BASE_COINS: 50,
  WIN_BONUS: 25,
  BASE_XP: 30,
  PERFORMANCE: {
    COMBO_MAX: 20,    // up to +20 coins for great combos
    FINISHER: 15,     // +15 coins if you win with finisher
    NEAR_FALLS: 10,   // +10 for multiple near falls (pin counts in modes that use it)
  }
};

/* ===============================
 * Attribute scaling helpers
 * =============================== */
/** Scale offensive success slightly with power. (power 50 → +10%) */
export function powerAttackScaling(power: number): number {
  return 1 + clamp(power, 0, 100) * 0.002;
}
/** Scale defensive success slightly with power. (power 50 → +7.5%) */
export function powerDefenseScaling(power: number): number {
  return 1 + clamp(power, 0, 100) * 0.0015;
}

/** Stamina modifier for attacker; apply when ratio < LOW_THRESHOLD */
export function staminaAttackScaling(staminaRatio: number): number {
  return staminaRatio < STAMINA.LOW_THRESHOLD ? STAMINA.LOW_ATTACK_SCALING : 1;
}
/** Stamina modifier for defender; apply when ratio < LOW_THRESHOLD */
export function staminaDefenseScaling(staminaRatio: number): number {
  return staminaRatio < STAMINA.LOW_THRESHOLD ? STAMINA.LOW_DEFENSE_SCALING : 1;
}

/* ===============================
 * Hit/Block/Reversal math helpers
 * (pure functions to reuse in engine)
 * =============================== */
export function computeHitChance(
  baseHit: number,
  {
    attackerPower,
    attackerStaminaRatio,
    attackerStreak,
    rngJitter = 0,
  }: { attackerPower: number; attackerStaminaRatio: number; attackerStreak: number; rngJitter?: number }
) {
  const base = clamp(baseHit, 0, 1);
  const atkScale = powerAttackScaling(attackerPower);
  const stamScale = staminaAttackScaling(attackerStaminaRatio);
  const comboScale = comboHitScaling(attackerStreak);
  const wobble = 1 + clamp(rngJitter, -HIT.RNG_WOBBLE, HIT.RNG_WOBBLE);
  const raw = base * atkScale * stamScale * comboScale * wobble;
  return clamp(raw, HIT.MIN, HIT.MAX);
}

export function computeBlockChance(
  baseBlock: number,
  {
    defenderPower,
    defenderStaminaRatio,
    attackerStreak,
  }: { defenderPower: number; defenderStaminaRatio: number; attackerStreak: number }
) {
  const base = clamp(baseBlock, 0, 1);
  const defScale = powerDefenseScaling(defenderPower) * staminaDefenseScaling(defenderStaminaRatio);
  const anti = 1 + antiComboBoost(attackerStreak);
  return clamp(base * defScale * anti, 0, 0.98); // cap block so it never becomes absolute
}

export function computeReversalChance(
  difficulty: Difficulty,
  {
    defenderPower,
    attackerStreak,
  }: { defenderPower: number; attackerStreak: number }
) {
  const base = DIFFICULTY_REVERSAL_BASE[difficulty] ?? DIFFICULTY_REVERSAL_BASE.normal;
  const defScale = 0.0 + clamp(defenderPower, 0, 100) * 0.001; // +10% at power 100
  const anti = antiComboBoost(attackerStreak); // helps defender
  return clamp(base + defScale + anti * 0.5, 0.02, 0.6); // keep within sensible window
}

/* ===============================
 * Damage calculation helper
 * =============================== */
export function computeDamage({
  baseDamage,
  attackerPower,
  moveLevel,
  crit = false,
  blocked = false,
}: {
  baseDamage: number;
  attackerPower: number;
  moveLevel: number;
  crit?: boolean;
  blocked?: boolean;
}) {
  const lvl = moveLevelDamageBonus(moveLevel);
  const powerScale = 0.75 + clamp(attackerPower, 0, 100) / 200; // 50 power → 1.0x, 100 → 1.25x
  let dmg = (baseDamage + lvl) * powerScale;
  if (crit) dmg *= HIT.CRIT_MULT;
  if (blocked) dmg *= BLOCK.REDUCTION;
  return Math.max(1, Math.round(dmg));
}
