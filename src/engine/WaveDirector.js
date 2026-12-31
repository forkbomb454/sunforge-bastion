// Decides what each wave is made of.

import { createSeededRng } from '../config/balance.js';
import { ENEMY_DEFS, ENEMY_LIST } from '../data/enemies.js';
import { BOSS_DEFS, BOSS_ORDER } from '../data/bosses.js';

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

  // --- BOSS RUSH MODE (Waves 1..5 consecutive bosses) ---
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

  // --- CURATED EARLY-TO-ENDLESS WAVES ---
  const scale = 1 + Math.max(0, waveNum - 1) * 0.14;
  if (waveNum === 1) {
    pushGroup('skitter', 12, 0.72, 0.15);
  } else if (waveNum === 2) {
    pushGroup('skitter', 10, 0.62, 0.15);
    pushGroup('dartling', 6, 0.65, 1.0);
  } else if (waveNum === 3) {
    pushGroup('skitter', 10, 0.55, 0.15);
    pushGroup('bulwark', 5, 0.95, 0.8);
  } else if (waveNum === 4) {
    pushGroup('dartling', 10, 0.52, 0.15);
    pushGroup('glimmer', 6, 0.85, 1.0);
  } else if (waveNum === 5) {
    pushGroup('bulwark', 8, 0.82, 0.15);
    pushGroup('mossling', 8, 0.72, 0.9);
  } else if (waveNum === 6) {
    pushGroup('wisp_air', 7, 0.80, 0.15);
    pushGroup('skitter', 14, 0.35, 0.7);
  } else if (waveNum === 7) {
    pushGroup('veil_stalker', 7, 0.85, 0.15);
    pushGroup('cluster_pod', 6, 0.92, 1.0);
  } else if (waveNum === 8) {
    pushGroup('ember_brute', 6, 0.90, 0.15);
    pushGroup('frost_husk', 6, 0.90, 1.1);
  } else if (waveNum === 9) {
    pushGroup('arc_leech', 7, 0.75, 0.15);
    pushGroup('phase_blink', 6, 0.88, 1.0);
  } else if (waveNum === 10) {
    pushGroup('iron_guard', 6, 0.95, 0.15);
    pushGroup('glimmer', 10, 0.52, 0.9);
    pushGroup('wisp_air', 6, 0.70, 1.0);
  } else if (waveNum <= 19) {
    const idx = waveNum - 10;
    pushGroup('iron_guard', 4 + idx, 0.75, 0.2);
    if (waveNum >= 12) pushGroup('emp_saboteur', 2 + Math.floor(idx / 2), 1.4, 1.0);
    if (waveNum >= 13) pushGroup('sky_hornet', 4 + idx, 0.55, 0.9);
    if (waveNum >= 14) pushGroup('frost_howler', 2 + Math.floor(idx / 2), 1.3, 1.0);
    if (waveNum >= 15) pushGroup('hive_carrier', 3 + Math.floor(idx / 2), 1.4, 0.8);
    if (waveNum >= 16) pushGroup('siphon_priest', 2 + Math.floor(idx / 3), 1.5, 1.0);
    if (waveNum >= 17) pushGroup('thorn_regenerator', 4 + Math.floor(idx / 2), 1.1, 0.8);
    if (waveNum >= 18) pushGroup('gilded_juggernaut', 2, 2.2, 1.2);
    if (waveNum === 19) pushGroup('war_zeppelin', 1, 1.0, 1.5);
  } else {
    // Wave 20+: Escalating mix + Mini-bosses + Major Bosses at W20, W40, W60, W80, W100, and cycling beyond
    const tiers3 = ['iron_guard', 'emp_saboteur', 'frost_howler', 'siphon_priest', 'sky_hornet', 'hive_carrier', 'thorn_regenerator'];
    const tiers4 = ['gilded_juggernaut', 'aether_valkyrie', 'plague_behemoth', 'dread_mortar', 'storm_drake', 'mirror_wraith'];
    const g1 = tiers3[Math.floor(rng() * tiers3.length)];
    const g2 = tiers4[Math.floor(rng() * tiers4.length)];
    const g3 = tiers4[Math.floor(rng() * tiers4.length)];
    pushGroup(g1, Math.round(6 + scale * 1.4), Math.max(0.24, 0.65 - waveNum * 0.004), 0.15);
    pushGroup(g2, Math.max(2, Math.round(scale * 0.68)), Math.max(0.42, 1.05 - waveNum * 0.005), 0.9);
    if (waveNum >= 30) {
      pushGroup(g3, Math.max(2, Math.round(scale * 0.55)), Math.max(0.45, 1.15 - waveNum * 0.005), 1.0);
    }
    if (waveNum % 10 === 0 && waveNum % 20 !== 0) {
      const mini = waveNum >= 70 ? 'void_reaver' : (waveNum >= 50 ? 'citadel_ram' : 'war_zeppelin');
      pushGroup(mini, Math.max(1, Math.floor(waveNum / 30)), 2.8, 1.5);
    }
  }

  // Major Bosses on Wave 20, 40, 60, 80, 100, 120...
  if (waveNum > 0 && waveNum % 20 === 0) {
    const bossIdx = (Math.floor(waveNum / 20) - 1) % BOSS_ORDER.length;
    const bossId = BOSS_ORDER[bossIdx];
    const laneIdx = state.map.dynamicGate ? state.activeGateLane % laneCount : 0;
    queue.unshift({ id: bossId, isBoss: true, laneIdx, delay: 0.6 });
  }

  // Special Ops mode adds extra Stealth & Shield units
  if (mode.stealthBoost) {
    pushGroup('veil_stalker', Math.max(3, Math.floor(waveNum * 0.45)), 0.55, 0.9);
  }
  if (mode.shieldBoost) {
    pushGroup('glimmer', Math.max(3, Math.floor(waveNum * 0.4)), 0.5, 0.8);
  }

  return queue;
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
      bossName,
      bossId,
      groups: Object.entries(counts).sort((a, b) => b[1] - a[1]),
      summary: bossName ? `BOSS: ${bossName}${parts.length ? ' + ' + parts[0] : ''}` : parts.join(', '),
      tags: [...tags].slice(0, 3)
    });
  }
  return list;
}

export function getHpScaleForWave(waveNum, mode) {
  let mult = 1.0;
  if (waveNum <= 10) mult = 1 + (waveNum - 1) * 0.08;
  else if (waveNum <= 25) mult = 1.72 + (waveNum - 10) * 0.14;
  else if (waveNum <= 50) mult = 3.82 + (waveNum - 25) * 0.24;
  else if (waveNum <= 80) mult = 9.82 + (waveNum - 50) * 0.48;
  else mult = 24.22 + (waveNum - 80) * 0.95;
  return mult * (mode.hpMult || 1.0);
}
