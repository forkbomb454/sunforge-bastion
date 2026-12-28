// SUNFORGE: BASTION PROTOCOL — 8 Game Modes + Deterministic Daily & Weekly Challenges

import { createSeededRng } from '../config/balance.js';
import { MAPS } from './maps.js';
import { HERO_ORDER } from './heroes.js';

export const GAME_MODES = [
  {
    id: 'standard', name: 'Standard', badge: 'STD',
    targetWave: 40, startGold: 720, lives: 120, costMult: 1.0, hpMult: 1.0, speedMult: 1.0, rewardMult: 1.0,
    starCores: 25, desc: 'Classic campaign to Wave 40. Balanced economy & escalating Bosses at W20 and W40.'
  },
  {
    id: 'hard', name: 'Hard', badge: 'HRD',
    targetWave: 60, startGold: 640, lives: 75, costMult: 1.12, hpMult: 1.25, speedMult: 1.12, rewardMult: 0.90,
    starCores: 45, desc: 'Stronger Hollow Swarm, +12% tower prices, fewer resources. Bosses through W60.'
  },
  {
    id: 'endless', name: 'Endless', badge: '∞',
    targetWave: 9999, startGold: 850, lives: 150, costMult: 1.0, hpMult: 1.0, speedMult: 1.0, rewardMult: 1.05,
    starCores: 60, desc: 'How far can your Bastion survive? Scales past Wave 100 with rotating Bosses!'
  },
  {
    id: 'boss_rush', name: 'Boss Rush', badge: 'BR',
    targetWave: 5, startGold: 5200, lives: 100, costMult: 1.0, hpMult: 0.85, speedMult: 1.0, rewardMult: 1.2,
    bossRush: true, starCores: 55, desc: '5 consecutive multi-phase Boss battles with huge starting gold!'
  },
  {
    id: 'challenge', name: 'Challenge', badge: 'CHG',
    targetWave: 40, startGold: 950, lives: 50, costMult: 1.08, hpMult: 1.18, speedMult: 1.06, rewardMult: 0.95,
    noSell: true, maxTowers: 10, starCores: 50, desc: 'Max 10 towers placed & selling disabled. Every slot counts!'
  },
  {
    id: 'randomized', name: 'Randomized', badge: 'RND',
    targetWave: 40, startGold: 820, lives: 110, costMult: 1.0, hpMult: 1.08, speedMult: 1.04, rewardMult: 1.1,
    randomized: true, starCores: 48, desc: 'Unpredictable enemy waves & random -15% to +15% upgrade discounts!'
  },
  {
    id: 'survival', name: 'Survival', badge: 'SRV',
    targetWave: 60, startGold: 680, lives: 20, costMult: 1.06, hpMult: 1.15, speedMult: 1.20, rewardMult: 1.0,
    noHeal: true, starCores: 58, desc: 'Only 20 Lives, no healing, and relentless +20% faster enemies!'
  },
  {
    id: 'spec_ops', name: 'Special Ops', badge: 'OPS',
    targetWave: 40, startGold: 1100, lives: 80, costMult: 1.0, hpMult: 1.22, speedMult: 1.10, rewardMult: 1.15,
    stealthBoost: true, shieldBoost: true, noRefinery: true, starCores: 62,
    desc: 'High-intel op: extra Stealth & Shielded enemies, Mint/Refinery offline!'
  }
];

export const MODE_MAP = Object.fromEntries(GAME_MODES.map(m => [m.id, m]));

function getUtcDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function getIsoWeekKey() {
  const d = new Date();
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThu = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d - firstThu) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function getDailyChallenge() {
  const key = `daily:${getUtcDateKey()}`;
  const rng = createSeededRng(key);
  const map = MAPS[Math.floor(rng() * MAPS.length)];
  const heroId = HERO_ORDER[Math.floor(rng() * HERO_ORDER.length)];
  const modePool = ['hard', 'challenge', 'survival', 'spec_ops', 'randomized'];
  const modeId = modePool[Math.floor(rng() * modePool.length)];
  return {
    key, title: 'Daily Challenge', dateLabel: getUtcDateKey(),
    mapId: map.id, mapName: map.name, modeId, heroId,
    starCores: 40, xp: 320,
    desc: `Conquer ${map.name} in ${MODE_MAP[modeId].name} mode leading ${heroId.toUpperCase()}.`
  };
}

export function getWeeklyChallenge() {
  const key = `weekly:${getIsoWeekKey()}`;
  const rng = createSeededRng(key);
  const advMaps = MAPS.slice(6);
  const map = advMaps[Math.floor(rng() * advMaps.length)];
  const heroId = HERO_ORDER[Math.floor(rng() * HERO_ORDER.length)];
  const modePool = ['boss_rush', 'hard', 'survival', 'spec_ops'];
  const modeId = modePool[Math.floor(rng() * modePool.length)];
  return {
    key, title: 'Weekly Directive', dateLabel: getIsoWeekKey(),
    mapId: map.id, mapName: map.name, modeId, heroId,
    starCores: 95, xp: 750,
    desc: `Elite weekly run: ${map.name} • ${MODE_MAP[modeId].name} • Hero ${heroId.toUpperCase()}.`
  };
}
