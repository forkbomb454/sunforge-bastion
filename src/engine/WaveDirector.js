// Decides what each round is made of. Rounds 1 to 60 come from data/rounds.js.

import { createSeededRng, ENEMY_HEALTH, BOSS_HEALTH, BOSS_RUSH_HEALTH, LATE_GROWTH } from '../config/balance.js';
import { ENEMY_DEFS, ENEMY_LIST, getLayerTotals } from '../data/enemies.js';
import { BOSS_DEFS, BOSS_ORDER } from '../data/bosses.js';
import { ROUNDS, LATE_ROUNDS, getRoundHint } from '../data/rounds.js';

export { getRoundHint };

/** How much work an enemy is with everything inside it. Shields count for less because they do not grow as fast. */
const toughness = (id) => { const t = getLayerTotals(id); return t.hp + t.shield * 0.65; };

/** Strength of a whole round after 60, before health scaling. */
const lateStrength = (n, kind) => 16500 * (1 + (n - 60) * 0.012) * ({ rest: 0.6, landmark: 1.12, test: 1.05 }[kind] || 0.9);

/** What round n is made of: [enemy, how many, seconds between them, seconds after the start, road]. */
export function getRound(n) {
  if (n <= ROUNDS.length) return ROUNDS[n - 1];
  const base = LATE_ROUNDS[(n - 1) % 10], strength = lateStrength(n, base.kind);
  const groups = base.groups.map(([id, share, at]) => {
    const count = Math.max(1, Math.round(strength * share / toughness(id)));
    return [id, count, Math.max(0.1, Math.min(3.5, 15 / count)), at];
  });
  if (n % 20 === 0) return { ...base, kind: 'boss', groups: [[BOSS_ORDER[(n / 20 - 1) % BOSS_ORDER.length], 1, 0, 0, 'a'], ...groups] };
  // A mini-boss leads every tenth round between the bosses, and one more joins every 40 rounds
  if (n % 10 === 0) groups.unshift([n % 40 === 10 ? 'citadel_ram' : 'void_reaver', 1 + Math.floor((n - 60) / 40), 6, 0, 'a']);
  return { ...base, groups };
}

export function buildWaveQueue(waveNum, state) {
  const mode = state.mode;
  const queue = [];
  const laneCount = state.map.paths.length;
  const rng = createSeededRng(`${state.seed}:w${waveNum}`);

  const pushGroup = (enemyId, count, spacing, delayBefore = 0) => {
    const def = ENEMY_DEFS[enemyId];
    if (!def) return;
    let timeOffset = delayBefore;
    for (let i = 0; i < count; i++) {
      const laneIdx = state.map.dynamicGate
        ? state.activeGateLane % laneCount
        : (laneCount > 1 ? (i % laneCount) : 0);
      queue.push({ id: enemyId, isBoss: false, laneIdx, delay: i === 0 ? timeOffset : spacing });
      timeOffset = spacing;
    }
  };

  // --- BOSS RUSH MODE (rounds 1 to 5, one boss each) ---
  if (mode.bossRush) {
    const bossId = BOSS_ORDER[(waveNum - 1) % BOSS_ORDER.length];
    const laneIdx = state.map.dynamicGate ? state.activeGateLane % laneCount : 0;
    queue.push({ id: bossId, isBoss: true, laneIdx, delay: 0.5 });
    // Light escort pack so economy & AoE towers stay relevant
    const escortId = waveNum <= 2 ? 'bulwark' : (waveNum === 3 ? 'thorn_regenerator' : 'emp_saboteur');
    pushGroup(escortId, 4 + waveNum * 2, 1.35, 2.2);
    if (waveNum >= 4) pushGroup('aether_valkyrie', 2, 2.2, 3.0);
    return queue;
  }

  // --- RANDOMIZED / CHAOS DRAFT MODE ---
  if (mode.randomized && waveNum % 20 !== 0) {
    const maxTier = waveNum < 6 ? 1 : (waveNum < 15 ? 2 : (waveNum < 28 ? 3 : 4));
    const pool = ENEMY_LIST.filter(e => e.tier <= maxTier && !e.miniboss);
    const groups = 2 + Math.min(4, Math.floor(waveNum / 6));
    for (let g = 0; g < groups; g++) {
      const pick = pool[Math.floor(rng() * pool.length)];
      const cnt = Math.max(3, Math.round((6 + waveNum * 0.9) / Math.max(1, pick.tier * 0.85)));
      pushGroup(pick.id, cnt, Math.max(0.22, 0.85 - waveNum * 0.012), g === 0 ? 0.2 : 1.1);
    }
    if (waveNum % 10 === 0) {
      pushGroup(waveNum >= 30 ? 'citadel_ram' : 'war_zeppelin', 1, 1.0, 2.0);
    }
    return queue;
  }

  // --- EVERY OTHER MODE ---
  const spawns = [];
  const add = ([id, count, gap, at, road]) => {
    for (let i = 0; i < count; i++) {
      const laneIdx = state.map.dynamicGate ? state.activeGateLane % laneCount : (road ? waveNum - 1 + 'abc'.indexOf(road) : i) % laneCount;
      spawns.push({ id, isBoss: !!BOSS_DEFS[id], laneIdx, at: at + i * gap });
    }
  };
  getRound(waveNum).groups.forEach(add);
  // Special Ops mixes extra hidden and shielded enemies into every round
  if (mode.stealthBoost) add(['veil_stalker', Math.max(3, Math.floor(waveNum * 0.45)), 0.55, 6]);
  if (mode.shieldBoost) add(['glimmer', Math.max(3, Math.floor(waveNum * 0.4)), 0.5, 11]);

  spawns.sort((a, b) => a.at - b.at);
  let clock = -0.15; // a breath before the first one
  return spawns.map(({ at, ...unit }) => { const delay = at - clock; clock = at; return { ...unit, delay }; });
}

export function getWavePreview(state, count = 3) {
  const list = [];
  for (let i = 1; i <= count; i++) {
    const wNum = state.wave + i;
    if (state.mode.targetWave < 9000 && wNum > state.mode.targetWave) break;
    const q = buildWaveQueue(wNum, state);
    const counts = {};
    let bossName = null, bossId = null;
    for (const item of q) {
      if (item.isBoss) {
        bossId = item.id;
        bossName = BOSS_DEFS[item.id]?.name || item.id;
      } else {
        counts[item.id] = (counts[item.id] || 0) + 1;
      }
    }
    const tags = new Set();
    const parts = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, n]) => {
        const d = ENEMY_DEFS[id];
        if (d) {
          if (d.stealth) tags.add('Stealth');
          if (d.flying) tags.add('Air');
          if (d.shield > 0) tags.add('Shield');
          if (d.armor >= 8) tags.add('Armor');
          if (d.regen > 0) tags.add('Regen');
          if (d.disruptCd) tags.add('Jammer');
        }
        return `${n}× ${d ? d.name.split(' ')[0] : id}`;
      });
    list.push({
      wave: wNum,
      hint: state.mode.bossRush || state.mode.randomized ? '' : getRoundHint(wNum),
      bossName,
      bossId,
      groups: Object.entries(counts).sort((a, b) => b[1] - a[1]),
      summary: bossName ? `BOSS: ${bossName}${parts.length ? ' + ' + parts[0] : ''}` : parts.join(', '),
      tags: [...tags].slice(0, 3)
    });
  }
  return list;
}

/** Reads a curve of [round, value] points, with straight lines between them. */
function onCurve(points, n) {
  for (let i = 1; i < points.length; i++) {
    const [a, from] = points[i - 1], [b, to] = points[i];
    if (n <= b) return from + (to - from) * (n - a) / (b - a);
  }
  const [last, value] = points[points.length - 1];
  return value * (1 + LATE_GROWTH) ** (n - last);
}

/** How many times the listed health a normal enemy has in this round. */
export function getHpScaleForWave(waveNum, mode) {
  return onCurve(ENEMY_HEALTH, waveNum) * (mode.hpMult || 1.0);
}

/** The same for bosses. */
export function getBossHpScale(waveNum, mode) {
  return onCurve(mode.bossRush ? BOSS_RUSH_HEALTH : BOSS_HEALTH, waveNum) * (mode.hpMult || 1.0);
}
