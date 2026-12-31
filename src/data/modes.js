// The 8 rule sets, and how the daily and weekly challenges are picked.

import { createSeededRng } from '../config/balance.js';
import { MAPS } from './maps.js';
import { HERO_ORDER } from './heroes.js';

export const GAME_MODES = [
  {
    id: 'standard', name: 'Standard', badge: 'STD',
    targetWave: 40, startGold: 650, lives: 150, costMult: 1.0, hpMult: 1.0, speedMult: 1.0, rewardMult: 1.0,
    starCores: 25, desc: 'Hold out for 40 rounds. Bosses come on rounds 20 and 40.'
  },
  {
    id: 'hard', name: 'Hard', badge: 'HRD',
    targetWave: 60, startGold: 650, lives: 100, costMult: 1.12, hpMult: 1.25, speedMult: 1.12, rewardMult: 0.90,
    starCores: 45, desc: '60 rounds of tougher enemies. Towers cost 12% more and kills pay less.'
  },
  {
    id: 'endless', name: 'Endless', badge: '∞',
    targetWave: 9999, startGold: 850, lives: 150, costMult: 1.0, hpMult: 1.0, speedMult: 1.0, rewardMult: 1.05,
    starCores: 60, desc: 'No last round. See how far you get past 100.'
  },
  {
    id: 'boss_rush', name: 'Boss Rush', badge: 'BR',
    targetWave: 5, startGold: 5200, lives: 100, costMult: 1.0, hpMult: 0.85, speedMult: 1.0, rewardMult: 1.2,
    bossRush: true, starCores: 55, desc: 'All 5 bosses in a row, with plenty of gold to start.'
  },
  {
    id: 'challenge', name: 'Challenge', badge: 'CHG',
    targetWave: 40, startGold: 950, lives: 50, costMult: 1.08, hpMult: 1.18, speedMult: 1.06, rewardMult: 0.95,
    noSell: true, maxTowers: 10, starCores: 50, desc: '10 towers at most, and no selling.'
  },
  {
    id: 'randomized', name: 'Randomized', badge: 'RND',
    targetWave: 40, startGold: 820, lives: 110, costMult: 1.0, hpMult: 1.08, speedMult: 1.04, rewardMult: 1.1,
    randomized: true, starCores: 48, desc: 'Every round is drawn at random, and upgrade prices shift by up to 15%.'
  },
  {
    id: 'survival', name: 'Survival', badge: 'SRV',
    targetWave: 60, startGold: 680, lives: 20, costMult: 1.06, hpMult: 1.15, speedMult: 1.20, rewardMult: 1.0,
    noHeal: true, starCores: 58, desc: '20 lives, no healing, and enemies 20% faster.'
  },
  {
    id: 'spec_ops', name: 'Special Ops', badge: 'OPS',
    targetWave: 40, startGold: 1100, lives: 80, costMult: 1.0, hpMult: 1.22, speedMult: 1.10, rewardMult: 1.15,
    stealthBoost: true, shieldBoost: true, noRefinery: true, starCores: 62,
    desc: 'More stealth and shields than usual, and no Banker Pig.'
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
    key, title: 'Weekly Challenge', dateLabel: getIsoWeekKey(),
    mapId: map.id, mapName: map.name, modeId, heroId,
    starCores: 95, xp: 750,
    desc: `Elite weekly run: ${map.name} • ${MODE_MAP[modeId].name} • Hero ${heroId.toUpperCase()}.`
  };
}
