// Decides what each round is made of. Rounds 1 to 60 come from data/rounds.js.

import { createSeededRng, ENEMY_HEALTH, BOSS_HEALTH, BOSS_RUSH_HEALTH, LATE_GROWTH } from '../config/balance.js';
import { ENEMY_DEFS, ENEMY_LIST, getLayerTotals } from '../data/enemies.js';
import { BOSS_DEFS, BOSS_ORDER } from '../data/bosses.js';
import { ROUNDS, LATE_ROUNDS, BOSS_RUSH_ESCORTS, getRoundHint } from '../data/rounds.js';

export { getRoundHint };

/** How much work an enemy is with everything inside it. Shields count for less because they do not grow as fast. */
const toughness = (id) => { const t = getLayerTotals(id); return t.hp + t.shield * 0.65; };

/** Strength of a whole round after 60, before health scaling. Crowds stop growing at 100, so a phone keeps up; health does not. */
const lateStrength = (n, kind) => 16500 * (1 + (Math.min(n, 100) - 60) * 0.012) * ({ rest: 0.6, landmark: 1.12, test: 1.05 }[kind] || 0.9);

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

/**
 * A round drawn at random for the Randomized mode: two groups early on, six later, each starting while the one before
 * still arrives. Together they are about as strong as the usual round of that number, so luck decides what comes, not how much.
 */
function drawRound(n, rng) {
  const maxTier = n < 6 ? 1 : n < 15 ? 2 : n < 28 ? 3 : 4;
  const pool = ENEMY_LIST.filter(e => e.tier <= maxTier && !e.miniboss);
  const strength = (from) => getRound(from).groups.reduce((sum, [id, count]) => sum + (BOSS_DEFS[id] ? 0 : toughness(id) * count), 0);
  const near = (strength(Math.max(1, n - 1)) + strength(n) + strength(n + 1)) / 3; // evens out rushes and pauses
  const kinds = 2 + Math.min(4, Math.floor(n / 6)), groups = [];
  let at = 0;
  for (let g = 0; g < kinds; g++) {
    const pick = pool[Math.floor(rng() * pool.length)];
    // Flyers skip most of the towers and hidden ones pass those without the sight for them, so fewer of them do the same harm
    const threat = toughness(pick.id) * (pick.flying ? 1.8 : 1) * (pick.stealth ? 1.3 : 1);
    const count = Math.max(1, Math.min(60, Math.round(near / kinds / threat)));
    const gap = Math.min(3.5, Math.max(0.12, 7 / count));
    groups.push([pick.id, Math.max(count, n < 6 ? 3 : 1), gap, at]);
    at += 4;
  }
  if (n % 10 === 0) groups.push([n >= 30 ? 'citadel_ram' : 'war_zeppelin', 1, 0, at, 'a']);
  return groups;
}

/** Everything that enters in round n, in order: which enemy, on which road, and how many seconds after the one before it. */
export function buildWaveQueue(waveNum, state) {
  const { mode, map } = state, roads = Math.max(1, map.paths.length);
  let groups;
  if (mode.bossRush) groups = [[BOSS_ORDER[(waveNum - 1) % BOSS_ORDER.length], 1, 0, 0.35], ...BOSS_RUSH_ESCORTS[(waveNum - 1) % BOSS_ORDER.length]];
  else if (mode.randomized && waveNum % 20 !== 0) groups = drawRound(waveNum, createSeededRng(`${state.seed}:w${waveNum}`));
  else groups = [...getRound(waveNum).groups];
  // Special Ops mixes extra hidden and shielded enemies into every round
  if (mode.stealthBoost) groups.push(['veil_stalker', Math.max(3, Math.floor(waveNum * 0.45)), 0.55, 6]);
  if (mode.shieldBoost) groups.push(['glimmer', Math.max(3, Math.floor(waveNum * 0.4)), 0.5, 11]);

  const spawns = [];
  for (const [id, count, gap, at, road] of groups) {
    for (let i = 0; i < count; i++) {
      const laneIdx = map.dynamicGate ? state.activeGateLane % roads : (road ? waveNum - 1 + 'abc'.indexOf(road) : i) % roads;
      spawns.push({ id, isBoss: !!BOSS_DEFS[id], laneIdx, at: at + i * gap });
    }
  }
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
    const kinds = Object.keys(counts).map(id => ENEMY_DEFS[id]).filter(Boolean);
    const parts = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([id, n]) => `${n}× ${ENEMY_DEFS[id] ? ENEMY_DEFS[id].name.split(' ')[0] : id}`);
    // The three things to prepare for, what stops a defense cold first. A single hidden flyer counts as much as a crowd.
    const tags = [
      ['Stealth', d => d.stealth], ['Air', d => d.flying], ['Jammer', d => d.disruptCd],
      ['Armor', d => d.armor >= 8], ['Shield', d => d.shield > 0], ['Regen', d => d.regen > 0]
    ].filter(([, has]) => kinds.some(has)).map(([name]) => name);
    list.push({
      wave: wNum,
      hint: state.mode.bossRush || state.mode.randomized ? '' : getRoundHint(wNum),
      bossName,
      bossId,
      groups: Object.entries(counts).sort((a, b) => b[1] - a[1]),
      summary: bossName ? `BOSS: ${bossName}${parts.length ? ' + ' + parts[0] : ''}` : parts.join(', '),
      tags: tags.slice(0, 3)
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
