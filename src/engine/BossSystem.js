// SUNFORGE: BASTION PROTOCOL — 5 Multi-Phase Boss Encounters (Phases 100% -> 66% -> 33%)

import { DAMAGE_TYPES } from '../config/balance.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { getTalentBonus } from './GameState.js';
import { spawnEnemy, addFloatingText, addRing, addFx, triggerShake } from './CombatSystem.js';

export function updateBosses(state, dt, saveMgr) {
  for (const e of state.enemies) {
    if (e.dead || !e.isBoss || e.isDecoy) continue;
    const def = BOSS_DEFS[e.defId];
    if (!def) continue;

    const hpPct = e.hp / Math.max(1, e.maxHp);
    const jamResistTalent = 1 - getTalentBonus(saveMgr?.profile, 'def_jam') * 0.25;
    const globalAntiJam = state.towers.some(t => t.globalAntiJam);

    // Check Phase Transitions (0 -> 1 at 66%, 1 -> 2 at 33%)
    if (hpPct <= 0.66 && e.bossPhase < 1) {
      e.bossPhase = 1;
      onPhaseEnter(state, e, def, 1, jamResistTalent, globalAntiJam);
    }
    if (hpPct <= 0.33 && e.bossPhase < 2) {
      e.bossPhase = 2;
      onPhaseEnter(state, e, def, 2, jamResistTalent, globalAntiJam);
    }

    // Ongoing boss-specific signature behaviors
    if ((e.defId === 'kragmor' || e.defId === 'zephyrax' || e.defId === 'solaris_eclipse') && def.slamCooldown) {
      e.slamTimer -= dt;
      if (e.slamTimer <= 0) {
        e.slamTimer = e.bossPhase === 2 ? def.slamCooldown * 0.72 : def.slamCooldown;
        if (!globalAntiJam && e.bossPhase >= 1) {
          addRing(state, e.x, e.y, def.slamRange, '#f07b32', 0.65);
          addFx(state, 'shock', e.x, e.y, def.slamRange, '#ff8a3c', 0.8);
          triggerShake(state, 4);
          for (const t of state.towers) {
            if (t.antiJam) continue;
            if (Math.hypot(t.x - e.x, t.y - e.y) <= def.slamRange) {
              t.jamTimer = Math.max(t.jamTimer, def.slamDur * jamResistTalent);
            }
          }
          state.events.push({ type: 'boss_slam', x: e.x });
        }
      }
    }

    if (e.defId === 'morvex' && def.summonCooldown) {
      e.summonTimer -= dt;
      if (e.summonTimer <= 0) {
        e.summonTimer = e.bossPhase === 2 ? def.summonCooldown * 0.68 : def.summonCooldown;
        const unit = e.bossPhase === 2 ? 'thorn_regenerator' : 'mossling';
        spawnEnemy(state, unit, e.laneIdx, false, Math.max(0, e.dist - 16));
        spawnEnemy(state, unit, e.laneIdx, false, Math.max(0, e.dist - 30));
        addRing(state, e.x, e.y, 48, '#a8f05b', 0.4);
      }
    }

    if (e.defId === 'null_prime' && def.blinkCooldown) {
      e.blinkTimer -= dt;
      if (e.blinkTimer <= 0) {
        e.blinkTimer = e.bossPhase === 2 ? def.blinkCooldown * 0.65 : def.blinkCooldown;
        e.dist = Math.min(e.maxDist - 80, e.dist + 82);
        e.revealedTimer = 0; // Re-cloaks!
        addRing(state, e.x, e.y, 52, '#42f5d4', 0.45);
      }
    }

    if (e.defId === 'solaris_eclipse' && def.aegisCycleSec) {
      e.aegisTimer -= dt;
      if (e.aegisTimer <= 0) {
        e.aegisTimer = e.bossPhase === 2 ? 6.5 : def.aegisCycleSec;
        const nextIdx = (DAMAGE_TYPES.indexOf(e.aegisType) + 1) % DAMAGE_TYPES.length;
        e.aegisType = DAMAGE_TYPES[nextIdx];
        addFloatingText(state, e.x, e.y - 44, `AEGIS: ${e.aegisType.toUpperCase()}`, '#ffe169', 13);
        addRing(state, e.x, e.y, 76, '#f5b82e', 0.5);
      }
    }
  }
}

function onPhaseEnter(state, e, def, phase, jamResistTalent, globalAntiJam) {
  const phaseInfo = def.phases[phase];
  addRing(state, e.x, e.y, 170, '#ff7043', 0.75);
  addFx(state, 'shock', e.x, e.y, 190, def.accent, 1.0);
  triggerShake(state, 7);
  state.events.push({ type: 'boss_phase', name: def.name, phase: phaseInfo.label });

  if (e.defId === 'kragmor') {
    if (phase === 1) {
      if (!globalAntiJam) {
        for (const t of state.towers) {
          if (!t.antiJam && Math.hypot(t.x - e.x, t.y - e.y) <= def.slamRange) {
            t.jamTimer = Math.max(t.jamTimer, 3.2 * jamResistTalent);
          }
        }
      }
      spawnEnemy(state, 'bulwark', e.laneIdx, false, Math.max(0, e.dist - 20));
      spawnEnemy(state, 'bulwark', e.laneIdx, false, Math.max(0, e.dist - 40));
    } else {
      e.speed *= 1.45;
      e.armor = Math.max(6, e.armor - 12);
      spawnEnemy(state, 'ember_brute', e.laneIdx, false, Math.max(0, e.dist - 25));
      spawnEnemy(state, 'ember_brute', e.laneIdx, false, Math.max(0, e.dist - 50));
    }
  } else if (e.defId === 'zephyrax') {
    if (phase === 1) {
      e.shield = Math.max(e.shield, e.maxShield * 0.9);
      spawnEnemy(state, 'sky_hornet', e.laneIdx, false, Math.max(0, e.dist - 15));
      spawnEnemy(state, 'sky_hornet', e.laneIdx, false, Math.max(0, e.dist - 35));
      spawnEnemy(state, 'sky_hornet', e.laneIdx, false, Math.max(0, e.dist - 55));
    } else {
      e.speed *= 1.4;
      if (!globalAntiJam) {
        for (const t of state.towers) {
          if (!t.antiJam && Math.hypot(t.x - e.x, t.y - e.y) <= def.slamRange) {
            t.jamTimer = Math.max(t.jamTimer, 2.5 * jamResistTalent);
          }
        }
      }
    }
  } else if (e.defId === 'morvex') {
    if (phase === 1) {
      e.burrowTimer = 4.2;
      spawnEnemy(state, 'hive_carrier', e.laneIdx, false, Math.max(0, e.dist - 15));
      spawnEnemy(state, 'hive_carrier', e.laneIdx, false, Math.max(0, e.dist - 38));
    } else {
      e.regen *= 2.2;
      spawnEnemy(state, 'plague_behemoth', e.laneIdx, false, Math.max(0, e.dist - 25));
    }
  } else if (e.defId === 'null_prime') {
    if (phase === 1) {
      for (let i = 0; i < 2; i++) {
        const d = spawnEnemy(state, 'mirror_wraith', e.laneIdx, false, Math.max(0, e.dist - i * 32));
        if (d) { d.isDecoy = true; d.maxHp = Math.round(e.maxHp * 0.08); d.hp = d.maxHp; d.reward = 0; d.name = 'Mirror Decoy'; }
      }
    } else {
      e.shield = e.maxShield;
      e.dist = Math.min(e.maxDist - 90, e.dist + 95);
    }
  } else if (e.defId === 'solaris_eclipse') {
    if (phase === 1) {
      e.shield = e.maxShield;
      spawnEnemy(state, 'war_zeppelin', e.laneIdx, false, Math.max(0, e.dist - 30));
    } else {
      spawnEnemy(state, 'void_reaver', e.laneIdx, false, Math.max(0, e.dist - 30));
      if (!globalAntiJam) {
        for (const t of state.towers) {
          if (!t.antiJam && Math.hypot(t.x - e.x, t.y - e.y) <= def.slamRange) {
            t.jamTimer = Math.max(t.jamTimer, 2.8 * jamResistTalent);
          }
        }
      }
    }
  }
}

export function getActiveBossHUD(state) {
  const b = state.enemies.find(e => e.isBoss && !e.dead && !e.isDecoy);
  if (!b) return null;
  const def = BOSS_DEFS[b.defId];
  return {
    id: b.defId,
    name: b.name,
    subtitle: def?.subtitle || '',
    hp: Math.max(0, Math.round(b.hp)),
    maxHp: Math.max(1, b.maxHp),
    shield: Math.max(0, Math.round(b.shield)),
    maxShield: Math.max(0, b.maxShield),
    phaseIdx: b.bossPhase,
    phaseLabel: def?.phases[b.bossPhase]?.label || 'Phase 1',
    aegisType: b.aegisType,
    weakness: def?.weakness || ''
  };
}
