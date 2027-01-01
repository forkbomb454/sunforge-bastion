// Damage, status and economy numbers.

export const WORLD = {
  WIDTH: 960,
  HEIGHT: 600,
  MAX_STEPS_PER_FRAME: 3,
  FIXED_DT: 1 / 60,
  GRID_CELL: 64
};

export const DAMAGE_TYPES = ['kinetic', 'explosive', 'thermal', 'cryo', 'voltaic', 'arcane'];

export const DAMAGE_META = {
  kinetic:   { label: 'Kinetic',   color: '#e6dcc5' },
  explosive: { label: 'Explosive', color: '#f28b3b' },
  thermal:   { label: 'Thermal',   color: '#ef5b38' },
  cryo:      { label: 'Cryo',      color: '#3ec2f0' },
  voltaic:   { label: 'Voltaic',   color: '#f5cb3b' },
  arcane:    { label: 'Arcane',    color: '#3fd4c2' }
};

export const STATUS_RULES = {
  slow: {
    maxFactor: 0.70,        // 70% max ordinary slow
    maxWithCryo: 0.82       // 82% cap when stacked with cryo chill
  },
  burn: {
    maxStacks: 5,
    tickInterval: 0.5
  },
  freeze: {
    postImmunitySec: 1.5,   // Time after a freeze before the same or a shorter one lands again
    bossChillFactor: 0.35,  // Bosses get chilled instead of fully stopped
    brittleBonus: 0.35      // +35% kinetic & explosive damage on frozen/chilled targets
  },
  poison: {
    maxStacks: 4,
    tickInterval: 0.6,
    armorReduction: 0.50,   // Halves flat armor
    regenSuppression: 0.80  // Suppresses 80% of enemy regeneration
  },
  stun: {
    postImmunitySec: 2.5    // Prevents infinite stun-lock exploits
  },
  knockback: {
    reserve: 170,           // Distance an enemy can be pushed back in a row
    recovery: 0.5           // Share of its own walking that restores the reserve: pushes slow a wave, never stop it
  },
  weaken: {
    baseMult: 0.25,
    strongMult: 0.45
  },
  shield: {
    regenDelaySec: 3.5,
    regenRatePct: 0.14      // 14% max shield / sec after delay
  }
};

export const ECONOMY = {
  BASE_START_GOLD: 720,
  SELL_RATIO: 0.72,
  OBSTACLE_DEFAULT_CLEAR_COST: 160,
  WAVE_CLEAR_BASE: 110,
  WAVE_CLEAR_PER_WAVE: 14,
  BOSS_KILL_STAR_CORES: 15,
  HERO_GOLD_LEVEL_MULT: 0.45,
  MAX_TIER_5_PER_PATH: 1,
  BANK_BASE_INTEREST: 0.15,
  BANK_MAX_VAULT_BASE: 5000,
  SYNERGY_RANGE: 165,
  // Inner layers bolt out of a broken shell faster than they march on their own.
  // Tuned so layered foes stay as hard as the single-lump foes they replaced.
  RELEASED_LAYER_SPEED: 1.12,
  // Makes up for inner layers wearing lighter armor than the lump they came from.
  RELEASED_LAYER_HP: 1.22
};

// How many times its listed health an enemy has, as [round, times]. Straight lines in between.
export const ENEMY_HEALTH = [[1, 1], [5, 1.8], [10, 4], [15, 7.5], [20, 12], [30, 25], [40, 42], [50, 100], [60, 210]];
export const BOSS_HEALTH = [[1, 1], [20, 1.9], [40, 3.2], [60, 7], [80, 10], [100, 13]];
// Boss Rush sends all five within a few minutes, so there the later ones have less than their listed health.
export const BOSS_RUSH_HEALTH = [[1, 0.55], [2, 0.35], [3, 0.5], [4, 0.4], [5, 0.45]];
export const LATE_GROWTH = 0.055; // both keep growing by this share every round after their last point

export const HERO_XP_TABLE = [
  0,
  160, 360, 680, 1150, 1850,
  2750, 3900, 5350, 7100, 9200,
  11600, 14400, 17600, 21200, 25300,
  29900, 35100, 41000, 47800, 56000
]; // Index = level (1..20), value = XP needed for next level

export const ACCOUNT_XP_PER_LEVEL = (level) => Math.round(250 + level * 140 + level * level * 18);

export const MASTERY_THRESHOLDS = [0, 300, 1200, 4000, 11000, 26000];

export function getMasteryRank(damageOrPops) {
  let rank = 0;
  for (let i = 1; i < MASTERY_THRESHOLDS.length; i++) {
    if (damageOrPops >= MASTERY_THRESHOLDS[i]) rank = i;
  }
  return rank;
}

/**
 * Compute final damage against an enemy considering resistances, immunities,
 * flat armor, shield absorption, brittle, weaken, poison, and voltaic bonus.
 */
export function computeDamageBreakdown(rawDmg, dmgType, enemy, opts = {}) {
  if (!enemy || enemy.dead) return { total: 0, shieldDmg: 0, hullDmg: 0, immune: false };
  const ignoreImmunity = !!opts.ignoreImmunity;
  const armorPierce = opts.armorPierce || 0; // 0..1

  const resistMap = enemy.resistances || {};
  let typeMult = resistMap[dmgType] !== undefined ? resistMap[dmgType] : 1.0;

  // Boss alternating elemental aegis
  if (enemy.aegisType && enemy.aegisType === dmgType && !ignoreImmunity) {
    typeMult = 0.25;
  }

  if (typeMult <= 0 && !ignoreImmunity) {
    return { total: 0, shieldDmg: 0, hullDmg: 0, immune: true };
  }
  if (ignoreImmunity && typeMult < 1) {
    typeMult = 1.0;
  }

  // Brittle bonus from Cryo Freeze/Chill
  let dmg = rawDmg * typeMult;
  if ((enemy.freezeTimer > 0 || enemy.chillTimer > 0) && (dmgType === 'kinetic' || dmgType === 'explosive')) {
    dmg *= (1 + (enemy.brittleBonus || STATUS_RULES.freeze.brittleBonus));
  }

  // Weaken debuff
  if (enemy.weakenTimer > 0) {
    dmg *= (1 + (enemy.weakenAmt || STATUS_RULES.weaken.baseMult));
  }

  // Shield layer absorption (Voltaic deals 2.2x to shields)
  let shieldDmg = 0;
  let hullDmg = 0;
  let remaining = dmg;

  if (enemy.shield > 0) {
    const shieldMult = dmgType === 'voltaic' ? 2.2 : (dmgType === 'arcane' ? 1.25 : 1.0);
    const effective = remaining * shieldMult;
    if (effective <= enemy.shield) {
      shieldDmg = effective;
      remaining = 0;
    } else {
      shieldDmg = enemy.shield;
      remaining = (effective - enemy.shield) / shieldMult;
    }
  }

  if (remaining > 0) {
    // Flat armor reduction
    let effArmor = enemy.armor || 0;
    if (enemy.poisonStacks > 0) effArmor *= (1 - STATUS_RULES.poison.armorReduction);
    if (dmgType === 'explosive' || dmgType === 'arcane') effArmor *= 0.5;
    effArmor *= Math.max(0, 1 - armorPierce);
    hullDmg = Math.max(1, remaining - effArmor);
  }

  return {
    total: shieldDmg + hullDmg,
    shieldDmg,
    hullDmg,
    immune: false
  };
}

export function roundGold(value) {
  return Math.max(0, Math.round(value / 5) * 5);
}

/** Deterministic PRNG (Mulberry32) for Daily/Weekly challenges & Chaos Draft */
export function createSeededRng(seedStr) {
  let h = 2166136261 >>> 0;
  const s = String(seedStr);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
