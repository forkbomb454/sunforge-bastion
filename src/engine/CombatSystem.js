// Enemies, damage, status effects and synergies.

import { WORLD, STATUS_RULES, ECONOMY, computeDamageBreakdown, getMasteryRank } from '../config/balance.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { SYNERGY_DEFS } from '../data/towers.js';
import { posAtDist, getMaxDist, nearestTrackPoint } from './PathSystem.js';
import { getTalentBonus, hasRelic } from './GameState.js';
import { getHpScaleForWave, getBossHpScale } from './WaveDirector.js';

/** An enemy that walks at this speed or more counts as fast. */
export const FAST_ENEMY = 80;

export class SpatialGrid {
  constructor(cellSize = WORLD.GRID_CELL) {
    this.cellSize = cellSize;
    this.cols = Math.ceil(WORLD.WIDTH / cellSize) + 2;
    this.cells = new Map();
  }

  clear() {
    this.cells.clear();
  }

  key(cx, cy) {
    return (cx + 1) * 100 + (cy + 1);
  }

  rebuild(enemies) {
    this.cells.clear();
    const cs = this.cellSize;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      const cx = Math.floor(e.x / cs);
      const cy = Math.floor(e.y / cs);
      const k = this.key(cx, cy);
      let bucket = this.cells.get(k);
      if (!bucket) {
        bucket = [];
        this.cells.set(k, bucket);
      }
      bucket.push(e);
    }
  }

  queryRadius(x, y, r, out = []) {
    out.length = 0;
    const cs = this.cellSize;
    const r2 = r * r;
    const minX = Math.floor((x - r) / cs);
    const maxX = Math.floor((x + r) / cs);
    const minY = Math.floor((y - r) / cs);
    const maxY = Math.floor((y + r) / cs);
    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const bucket = this.cells.get(this.key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const e = bucket[i];
          if (e.dead) continue;
          const dx = e.x - x;
          const dy = e.y - y;
          const rad = e.radius || 12;
          if (dx * dx + dy * dy <= (r + rad) * (r + rad) || dx * dx + dy * dy <= r2) {
            out.push(e);
          }
        }
      }
    }
    return out;
  }
}

export function spawnEnemy(state, id, laneIdx = 0, isBoss = false, startDist = 0, waveOverride = null) {
  const wave = waveOverride ?? Math.max(1, state.wave);
  const def = isBoss ? BOSS_DEFS[id] : ENEMY_DEFS[id];
  if (!def) return null;

  const hpScale = isBoss ? getBossHpScale(wave, state.mode) : getHpScaleForWave(wave, state.mode);
  const shieldScale = isBoss ? hpScale : Math.min(20, hpScale * 0.65 + 0.35);
  const healScale = isBoss ? 1 : Math.sqrt(hpScale); // healing keeps up with health, but only halfway

  const pos = posAtDist(state.geom, laneIdx, startDist, !!def.flying);
  const enemy = {
    id: state.nextId++,
    defId: id,
    name: def.name,
    subtitle: def.subtitle || '',
    isBoss: !!isBoss,
    elite: !!def.elite || !!isBoss,
    miniboss: !!def.miniboss,
    tag: def.tag || (isBoss ? 'boss' : 'basic'),
    flying: !!def.flying,
    stealth: !!def.stealth,
    revealedTimer: 0,
    disruptCd: def.disruptCd || 0,
    disruptTimer: def.disruptCd ? def.disruptCd * 0.6 : 0,
    disruptDur: def.disruptDur || 2.5,
    disruptRange: def.disruptRange || 130,
    healerCd: def.healerCd || 0,
    healerTimer: def.healerCd || 0,
    healerAmt: (def.healerAmt || 0) * healScale,
    phaseCd: def.phaseCd || 0,
    phaseTimer: def.phaseCd || 0,
    splitInto: def.splitInto || null,
    // Stats
    maxHp: Math.round(def.hp * hpScale),
    hp: Math.round(def.hp * hpScale),
    maxShield: Math.round((def.shield || 0) * shieldScale),
    shield: Math.round((def.shield || 0) * shieldScale),
    shieldHitTimer: 0,
    armor: def.armor || 0,
    regen: (def.regen || 0) * healScale,
    speed: def.speed * (state.mode.speedMult || 1.0),
    reward: Math.round((def.reward || 8) * (state.mode.rewardMult || 1.0)),
    livesCost: def.lives || (isBoss ? 60 : 1),
    radius: def.radius || 12,
    color: def.color,
    accent: def.accent,
    resistances: { ...(def.resistances || {}) },
    // Position & Pathing
    laneIdx,
    dist: startDist,
    maxDist: getMaxDist(state.geom, laneIdx, !!def.flying),
    x: pos.x,
    y: pos.y,
    angle: pos.angle,
    progress: 0,
    // Status Effects
    slowFactor: 0,
    slowTimer: 0,
    chillTimer: 0,
    freezeTimer: 0,
    brittleBonus: STATUS_RULES.freeze.brittleBonus,
    burnStacks: 0,
    burnDps: 0,
    burnTimer: 0,
    burnTick: 0,
    poisonStacks: 0,
    poisonDps: 0,
    poisonTimer: 0,
    poisonTick: 0,
    stunTimer: 0,
    stunImmTimer: 0,
    weakenTimer: 0,
    weakenAmt: 0,
    // Boss fields
    bossPhase: 0,
    aegisType: null,
    aegisTimer: def.aegisCycleSec || 0,
    slamTimer: def.slamCooldown ? def.slamCooldown * 0.7 : 0,
    summonTimer: def.summonCooldown ? def.summonCooldown * 0.6 : 0,
    blinkTimer: def.blinkCooldown ? def.blinkCooldown * 0.8 : 0,
    burrowTimer: 0,
    isDecoy: false,
    dead: false,
    hitFlash: 0,
    crackStage: 0,   // 0 intact, 1 cracked, 2 breaking (drives shell art + shatter SFX)
    bornTimer: 0,    // brief pop-out when released from an outer layer
    lastSourceId: 0
  };
  enemy.progress = enemy.dist / Math.max(1, enemy.maxDist);
  state.enemies.push(enemy);
  if (isBoss) {
    addFx(state, 'portal', Math.max(40, Math.min(WORLD.WIDTH - 40, pos.x)), Math.max(40, Math.min(WORLD.HEIGHT - 40, pos.y)), 110, def.accent, 1.5);
    triggerShake(state, 6);
    state.events.push({ type: 'boss_spawn', bossId: id, name: def.name, subtitle: def.subtitle || '', color: def.accent });
  }
  return enemy;
}

export function evaluateSynergies(state, saveMgr) {
  const bonusRange = getTalentBonus(saveMgr?.profile, 'sup_syn') * 25;
  const synRange = ECONOMY.SYNERGY_RANGE + bonusRange;
  const found = [];
  const activeSet = new Set();

  for (const t of state.towers) t.synergies = [];

  for (const syn of SYNERGY_DEFS) {
    const [aId, bId] = syn.pair;
    const as = state.towers.filter(t => t.defId === aId);
    const bs = state.towers.filter(t => t.defId === bId);
    let linked = false;
    for (const a of as) {
      for (const b of bs) {
        if (Math.hypot(a.x - b.x, a.y - b.y) <= synRange) {
          if (!a.synergies.includes(syn.id)) a.synergies.push(syn.id);
          if (!b.synergies.includes(syn.id)) b.synergies.push(syn.id);
          found.push({ id: syn.id, name: syn.name, color: syn.color, ax: a.x, ay: a.y, bx: b.x, by: b.y });
          activeSet.add(syn.id);
          linked = true;
        }
      }
    }
    if (linked && saveMgr) {
      if (!saveMgr.profile.stats._seenSyns) saveMgr.profile.stats.synergiesTriggered++;
    }
  }

  state.activeSynergies = [...activeSet];
  state.synergyLinks = found;
}

export function addFloatingText(state, x, y, text, color = '#ffe58a', size = 12) {
  if (state.floatingTexts.length > 70) state.floatingTexts.shift();
  state.floatingTexts.push({ x, y, vy: -34, text, color, size, life: 0.72, maxLife: 0.72 });
}

/** Damage readout. Hits landing close together add up into one growing number instead of a smear of digits. */
function addDamageNumber(state, x, y, dealt, crit) {
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const f = state.floatingTexts[i];
    if (f.dmg === undefined || f.life < f.maxLife * 0.3 || Math.abs(f.x - x) > 46 || Math.abs(f.y - y) > 44) continue;
    f.dmg += dealt;
    f.crit = f.crit || crit;
    f.text = `${Math.round(f.dmg)}${f.crit ? '!' : ''}`;
    if (crit) f.color = '#ffe169';
    f.size = Math.min(17, f.size + 0.5);
    f.life = Math.min(f.maxLife, f.life + 0.08);
    return;
  }
  addFloatingText(state, x, y, `${Math.round(dealt)}${crit ? '!' : ''}`, crit ? '#ffe169' : '#f4e8c9', crit ? 13 : 11);
  const f = state.floatingTexts[state.floatingTexts.length - 1];
  f.dmg = dealt; f.crit = crit;
}

export function addRing(state, x, y, r, color = '#f5cb3b', dur = 0.35) {
  if (state.rings.length > 48) state.rings.shift();
  state.rings.push({ x, y, r, color, life: dur, maxLife: dur });
}

const MAX_PARTICLES = 200;

/** shape: 'dot' | 'shard' (spinning shell fragment) | 'spark' (streak) */
export function addParticles(state, x, y, color = '#ffe58a', count = 6, speed = 75, size = 3, shape = 'dot') {
  if (!state || !state.particles || state.disableParticles) return;
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.45 + Math.random() * 0.75);
    const life = 0.25 + Math.random() * 0.30;
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color, shape,
      rot: ang, vr: (Math.random() - 0.5) * 16,
      size: size * (0.7 + Math.random() * 0.6),
      life, maxLife: life
    });
  }
}

/** One-frame-bright star burst: the visual "pop" that sells every shell break. */
export function addBurst(state, x, y, r, color) {
  if (!state || !state.particles || state.disableParticles) return;
  if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
  state.particles.push({ x, y, vx: 0, vy: 0, color, shape: 'burst', rot: Math.random() * 6.28, vr: 0, size: r, life: 0.15, maxLife: 0.15 });
}

const MAX_FX = 56;
/** Short composite effects (fireball, frost shatter, shockwave...). Purely visual. */
export function addFx(state, kind, x, y, r = 40, color = '#ffb52e', dur = 0.7) {
  if (!state || !state.fx || state.disableParticles) return;
  if (state.fx.length >= MAX_FX) state.fx.shift();
  state.fx.push({ kind, x, y, r, color, life: dur, maxLife: dur, seed: Math.random() * 100 });
}

/** Elemental blast shared by shells, mines and abilities. Falls back to a plain ring on Low quality. */
export function addImpact(state, x, y, r, dmgType, color = '#f2a13b', acid = false) {
  if (!state) return;
  const kind = ['cryo', 'arcane', 'voltaic'].includes(dmgType) ? dmgType : dmgType === 'kinetic' ? null : 'boom';
  if (kind && state.events.length < 160) state.events.push({ type: 'impact', kind, r, x });
  if (state.disableParticles) { addRing(state, x, y, r, color, 0.25); return; }
  if (dmgType === 'cryo') addFx(state, 'frost', x, y, r, '#8fe6ff', 0.6);
  else if (dmgType === 'arcane') addFx(state, acid ? 'acid' : 'arcane', x, y, r, acid ? '#b9f52a' : '#3df0b8', 0.6);
  else if (dmgType === 'voltaic') addFx(state, 'zap', x, y, r, '#ffe14f', 0.35);
  else if (dmgType === 'kinetic') addRing(state, x, y, r, color, 0.25);
  else {
    addFx(state, 'boom', x, y, r, dmgType === 'thermal' ? '#ff5a26' : '#ff9d2e', 0.85);
    if (r >= 70) triggerShake(state, 2);
  }
}

/** What a shell is made of; shared by pop particles and the pop synthesizer. */
export function getShellMaterial(e) {
  if (e.isBoss) return 'boss';
  if (e.chillTimer > 0 || e.freezeTimer > 0) return 'cryo';
  if (e.armor >= 10) return 'ceramic';
  if (e.armor >= 4) return 'armored';
  if (e.maxShield > 0) return 'shield';
  if (e.regen > 0) return 'spore';
  return 'soft';
}

export function triggerShake(state, mag = 4) {
  if (!state) return;
  if (mag < 3) {
    // Small thumps are spaced out so rapid artillery never becomes a constant tremble
    if (state.matchTime - (state.lastThump ?? -9) < 0.55) return;
    state.lastThump = state.matchTime;
  }
  state.screenShake = Math.max(state.screenShake || 0, mag);
}

export function applyStatus(enemy, opts, saveMgr) {
  if (!enemy || enemy.dead) return;
  const durMult = (1 + getTalentBonus(saveMgr?.profile, 'sup_status') * 0.20) * (hasRelic(opts.state, 'relic_venom') ? 1.20 : 1.0);

  if (opts.revealStealth || opts.revealOnHit) {
    enemy.revealedTimer = Math.max(enemy.revealedTimer, 4.5);
  }
  if (opts.slowFactor && opts.slowDur) {
    const cap = enemy.chillTimer > 0 ? STATUS_RULES.slow.maxWithCryo : STATUS_RULES.slow.maxFactor;
    enemy.slowFactor = Math.min(cap, Math.max(enemy.slowFactor, opts.slowFactor));
    enemy.slowTimer = Math.max(enemy.slowTimer, opts.slowDur * durMult);
    if (opts.isCryo) enemy.chillTimer = Math.max(enemy.chillTimer, opts.slowDur * durMult);
  }
  if (opts.freezeDur > 0) {
    if (enemy.isBoss) {
      enemy.chillTimer = Math.max(enemy.chillTimer, opts.freezeDur * 1.15);
      enemy.slowFactor = Math.max(enemy.slowFactor, opts.bossChill ? 0.45 : STATUS_RULES.freeze.bossChillFactor);
      enemy.slowTimer = Math.max(enemy.slowTimer, opts.freezeDur * 1.15);
    } else if (enemy.stunImmTimer <= 0) {
      // Ice needs a moment before it takes hold again, or one Ice Cat could stop a round for good. A longer freeze always lands.
      const hold = opts.freezeDur * durMult;
      if (!(enemy.thawTimer > 0) || hold > enemy.lastFreeze) {
        enemy.freezeTimer = Math.max(enemy.freezeTimer, hold);
        enemy.thawTimer = hold + STATUS_RULES.freeze.postImmunitySec;
        enemy.lastFreeze = hold;
      }
      enemy.chillTimer = Math.max(enemy.chillTimer, opts.freezeDur * durMult);
    }
    if (opts.brittleBonus) enemy.brittleBonus = Math.max(enemy.brittleBonus, opts.brittleBonus);
  }
  if (opts.burnDps > 0) {
    enemy.burnSource = opts.source || enemy.burnSource;
    enemy.burnStacks = Math.min(STATUS_RULES.burn.maxStacks, enemy.burnStacks + 1);
    enemy.burnDps = Math.max(enemy.burnDps, opts.burnDps);
    enemy.burnTimer = Math.max(enemy.burnTimer, (opts.burnDur || 3.0) * durMult);
  }
  if (opts.poisonDps > 0) {
    enemy.poisonSource = opts.source || enemy.poisonSource;
    enemy.poisonStacks = Math.min(STATUS_RULES.poison.maxStacks, enemy.poisonStacks + 1);
    enemy.poisonDps = Math.max(enemy.poisonDps, opts.poisonDps);
    enemy.poisonTimer = Math.max(enemy.poisonTimer, (opts.poisonDur || 3.5) * durMult);
  }
  if (opts.stunDur > 0 && enemy.stunImmTimer <= 0) {
    const dur = enemy.isBoss ? opts.stunDur * 0.3 : opts.stunDur;
    enemy.stunTimer = Math.max(enemy.stunTimer, dur);
    if (dur > 0.2) enemy.stunImmTimer = dur + STATUS_RULES.stun.postImmunitySec;
  }
  if (opts.weakenDur > 0 || opts.weakenStrong) {
    enemy.weakenTimer = Math.max(enemy.weakenTimer, (opts.weakenDur || 3.5) * durMult);
    enemy.weakenAmt = Math.max(enemy.weakenAmt, opts.weakenStrong ? STATUS_RULES.weaken.strongMult : STATUS_RULES.weaken.baseMult);
  }
  if (opts.knockback > 0 && !enemy.isBoss && !enemy.flying && opts.state && opts.state.geom) {
    // Every shove spends footing, which returns at half the pace the enemy walks: strong pushes land in
    // full, yet a wall of Wardens can never pin a wave at the gate for good
    const room = enemy.footing ?? STATUS_RULES.knockback.reserve, shove = Math.min(opts.knockback, room);
    enemy.footing = room - shove;
    enemy.dist = Math.max(0, enemy.dist - shove);
    const pos = posAtDist(opts.state.geom, enemy.laneIdx, enemy.dist, false);
    if (pos) { enemy.x = pos.x; enemy.y = pos.y; }
  }
}

/** Jams a tower, or slows it. Protected towers shrug it off; a protective aura halves the time. */
export function jamTower(state, tower, dur, saveMgr, slowOnly = false) {
  if (tower.antiJam) return false;
  let mult = 1 - getTalentBonus(saveMgr?.profile, 'def_jam') * 0.25;
  let half = false;
  for (const o of state.towers) {
    if (o.globalAntiJam) return false;
    if (o.id === tower.id || !(o.auraNoJam || o.auraAntiJam) || Math.hypot(o.x - tower.x, o.y - tower.y) > o.range) continue;
    if (o.auraNoJam) return false;
    half = true;
  }
  const h = state.hero;
  if (h?.auraAntiJam && Math.hypot(h.x - tower.x, h.y - tower.y) <= h.range) half = true;
  if (half) mult *= 0.5;
  const key = slowOnly ? 'slowTimer' : 'jamTimer';
  tower[key] = Math.max(tower[key] || 0, dur * mult);
  return true;
}

export function damageEnemy(state, enemy, rawDmg, dmgType, source, opts = {}, saveMgr = null) {
  if (!enemy || enemy.dead) return 0;

  let mult = 1.0;
  // Talent: global boss/elite bonus & crit
  const bossTal = getTalentBonus(saveMgr?.profile, 'off_boss');
  if (bossTal > 0 && enemy.elite) mult += bossTal * 0.12;
  if (opts.eliteBonus && enemy.elite) mult += opts.eliteBonus;
  if (opts.bossBonus && enemy.isBoss) mult += opts.bossBonus;
  if (opts.antiAirBonus && enemy.flying) mult += opts.antiAirBonus;
  if (opts.armoredBonus && (enemy.armor >= 4 || enemy.shield > 0)) mult += opts.armoredBonus;
  if (opts.huntBonus && (enemy.speed >= FAST_ENEMY || enemy.weakenTimer > 0)) mult += opts.huntBonus;
  if (opts.antiDisruptor && (enemy.disruptCd > 0 || enemy.stealth)) mult *= opts.antiDisruptor;
  if (opts.executeMult && enemy.hp / Math.max(1, enemy.maxHp) < 0.45) mult *= opts.executeMult;

  // Named Synergies!
  if (source && source.synergies && source.synergies.length) {
    if (dmgType === 'thermal' && source.synergies.includes('thermal_fracture') && (enemy.chillTimer > 0 || enemy.freezeTimer > 0)) {
      mult *= 1.25;
      addRing(state, enemy.x, enemy.y, 26, '#f28b3b', 0.22);
    }
    if (source.defId === 'sniper' && source.synergies.includes('kill_zone')) {
      mult *= 1.25;
      enemy.revealedTimer = Math.max(enemy.revealedTimer, 3.0);
    }
    if (dmgType === 'voltaic' && source.synergies.includes('conductive_corrosion') && enemy.poisonStacks > 0) {
      mult *= 1.30;
      enemy.poisonTimer = Math.max(enemy.poisonTimer, 3.0);
    }
    if (source.defId === 'ranger' && source.synergies.includes('aerial_supremacy') && enemy.flying) {
      mult *= 1.35;
    }
    if (source.defId === 'assassin' && source.synergies.includes('execution_protocol') && (enemy.poisonStacks > 0 || enemy.weakenTimer > 0)) {
      mult *= 1.30;
    }
    if (source.defId === 'sunweaver' && source.synergies.includes('prismatic_focus') && (enemy.chillTimer > 0 || enemy.freezeTimer > 0)) {
      mult *= 1.30;
      addRing(state, enemy.x, enemy.y, 22, '#7ce8ff', 0.2);
    }
    if (source.defId === 'artillery' && source.synergies.includes('seismic_artillery') && (enemy.stunTimer > 0 || enemy.slowTimer > 0)) {
      mult *= 1.28;
    }
  }

  // Bastion Relic Damage Multipliers
  if (hasRelic(state, 'relic_catalyst') && (dmgType === 'thermal' || dmgType === 'cryo')) mult *= 1.25;
  if (hasRelic(state, 'relic_voltaic') && dmgType === 'voltaic') mult *= 1.25;
  if (hasRelic(state, 'relic_munitions') && (dmgType === 'kinetic' || dmgType === 'explosive')) mult *= 1.15;
  if (hasRelic(state, 'relic_titan') && enemy.elite) mult *= 1.25;

  // Critical strike check
  let isCrit = false;
  const baseCrit = (opts.critChance || 0) + (getTalentBonus(saveMgr?.profile, 'off_crit') > 0 ? 0.08 : 0) + (hasRelic(state, 'relic_crit') ? 0.10 : 0);
  if ((opts.shieldCrit && enemy.shield > 0) || (baseCrit > 0 && Math.random() < baseCrit)) {
    isCrit = true;
    mult *= source?.tiers?.[0] === 5 && source?.defId === 'assassin' ? 3.0 : 2.0;
  }

  // Global percentage-HP entropy damage (Chronomancer path 3 / Malakor Lv15+)
  let bonusRaw = 0;
  if (opts.pctHpDmg > 0) {
    bonusRaw = enemy.isBoss ? Math.min(260, enemy.maxHp * opts.pctHpDmg * 0.14) : enemy.maxHp * opts.pctHpDmg;
  }

  // Extra shield multiplier override
  if (opts.shieldMult && enemy.shield > 0) {
    mult *= Math.max(1, opts.shieldMult / (dmgType === 'voltaic' ? 2.2 : 1.0));
  }

  const armorPierce = Math.min(1, (opts.armorPierce || 0) + getTalentBonus(saveMgr?.profile, 'off_armor') * 0.10 +
    (hasRelic(state, 'relic_munitions') ? 0.15 : 0) +
    (source?.synergies?.includes('execution_protocol') ? 0.12 : 0));

  const res = computeDamageBreakdown(rawDmg * mult + bonusRaw, dmgType, enemy, {
    ignoreImmunity: !!opts.ignoreImmunity,
    armorPierce
  });

  if (res.immune || res.total <= 0) {
    // Said once per spot: standing in flames would otherwise repeat it with every tick
    const said = f => f.text === 'Immune' && Math.abs(f.x - enemy.x) < 110 && Math.abs(f.y - enemy.y) < 60;
    if (res.immune && Math.random() < 0.25 && !state.floatingTexts.some(said)) addFloatingText(state, enemy.x, enemy.y - 12, 'Immune', '#9bb0c4', 10);
    return 0;
  }

  if (res.shieldDmg > 0) {
    enemy.shield = Math.max(0, enemy.shield - res.shieldDmg);
    enemy.shieldHitTimer = Math.max(enemy.shieldHitTimer, STATUS_RULES.shield.regenDelaySec);
  }
  if (opts.shieldLock) enemy.shieldHitTimer = Math.max(enemy.shieldHitTimer, 10);
  enemy.hp -= res.hullDmg;
  enemy.hitFlash = 0.09;
  if (source) enemy.lastSourceId = source.id;

  const dealt = res.total;
  state.totalDamage += dealt;
  if (state.damageByType[dmgType] !== undefined) state.damageByType[dmgType] += dealt;

  if (source) {
    source.damage = (source.damage || 0) + dealt;
    if (!source.dmgBreakdown) source.dmgBreakdown = {};
    source.dmgBreakdown[dmgType] = (source.dmgBreakdown[dmgType] || 0) + dealt;
    if (saveMgr && !source.isHero && source.defId) {
      saveMgr.profile.mastery[source.defId] = (saveMgr.profile.mastery[source.defId] || 0) + dealt;
      getMasteryRank(saveMgr.profile.mastery[source.defId]);
    }
  }

  if (opts.transmuteGold > 0 && !enemy.transmuted && !enemy.isDecoy) {
    enemy.transmuted = true; // each enemy is tried once, and the layers inside it count as the same enemy
    if (Math.random() < 1 / 3 || (opts.transmuteElite && enemy.elite)) {
      state.gold += opts.transmuteGold;
      state.goldEarned += opts.transmuteGold;
      addFloatingText(state, enemy.x, enemy.y - 16, `+${opts.transmuteGold}`, '#ffe169', 11);
    }
  }

  if (isCrit && saveMgr?.profile?.settings?.damageNumbers !== false) {
    addDamageNumber(state, enemy.x, enemy.y - 14, dealt, true);
  } else if (dealt >= 120 && saveMgr?.profile?.settings?.damageNumbers !== false && Math.random() < 0.28) {
    addDamageNumber(state, enemy.x, enemy.y - 10, dealt, false);
  }

  // Apply on-hit statuses safely
  applyStatus(enemy, {
    revealStealth: opts.revealStealth || opts.revealOnHit,
    slowFactor: opts.slowFactor,
    slowDur: opts.slowDur,
    isCryo: dmgType === 'cryo',
    freezeDur: opts.freezeDur,
    brittleBonus: opts.brittleBonus,
    burnDps: opts.burnDps,
    burnDur: opts.burnDur,
    poisonDps: opts.poisonDps,
    poisonDur: opts.poisonDur,
    stunDur: opts.stunDur,
    weakenDur: opts.weakenDur,
    weakenStrong: opts.weakenStrong,
    knockback: opts.knockback,
    source, state
  }, saveMgr);

  if (enemy.hp <= 0 && !enemy.dead) {
    killEnemy(state, enemy, source, saveMgr);
  } else if (enemy.maxHp >= 60 && !enemy.isDecoy) {
    // Tough shells visibly crack at 2/3 and 1/3 health
    const pct = enemy.hp / enemy.maxHp;
    const stage = pct <= 0.34 ? 2 : (pct <= 0.67 ? 1 : 0);
    if (stage > enemy.crackStage) {
      enemy.crackStage = stage;
      if (!enemy.isBoss) {
        const mat = getShellMaterial(enemy);
        addParticles(state, enemy.x, enemy.y, enemy.color, 4, 105, 3.6, 'shard');
        state.events.push({ type: 'crack', mat, stage, x: enemy.x });
      }
    }
  }
  return dealt;
}

/**
 * Breaks a shell and releases the layers inside. Damage beyond what the shell needed
 * punches through into those layers, so one huge hit can still clear a whole stack.
 * Returns whatever damage is left after the stack absorbed it.
 */
export function killEnemy(state, enemy, source, saveMgr) {
  let carry = Math.max(0, -enemy.hp);
  enemy.dead = true;
  if (enemy.isDecoy) {
    addRing(state, enemy.x, enemy.y, 26, '#42f5d4', 0.3);
    return 0;
  }
  state.kills++;
  if (source) source.kills = (source.kills || 0) + 1;

  // Compute gold bounty with talents, relics, global bonuses, hero/tower aura bonuses, Golden Citadel
  let goldMult = 1 + getTalentBonus(saveMgr?.profile, 'eco_bounty') * 0.06 + (hasRelic(state, 'relic_bounty') ? 0.18 : 0);
  if (source && source.killGoldBonus) goldMult += source.killGoldBonus;
  if (state.globalGoldTimer > 0) goldMult *= 2.0;

  for (const t of state.towers) {
    if (t.globalGoldMult) goldMult += t.globalGoldMult;
    if ((t.auraGold || t.harvesterBonus) && Math.hypot(t.x - enemy.x, t.y - enemy.y) <= t.range) {
      goldMult += (t.auraGold || 0) + (t.harvesterBonus || 0);
    }
  }
  if (state.hero && state.hero.auraGold && Math.hypot(state.hero.x - enemy.x, state.hero.y - enemy.y) <= state.hero.range) {
    goldMult += state.hero.auraGold;
  }

  const bounty = enemy.elite && source?.eliteBounty ? source.eliteBounty : 0;
  const goldGain = Math.max(1, Math.round(enemy.reward * goldMult)) + bounty;
  if (bounty) addFloatingText(state, enemy.x, enemy.y - 18, `+${goldGain}`, '#ffe169', 14);
  state.gold += goldGain;
  state.goldEarned += goldGain;
  if (state.gold > state.peakGold) state.peakGold = state.gold;

  // Ninja Cat, Hunter path tier 5: a kill readies the next strike
  if (source && source.defId === 'assassin' && source.tiers?.[0] >= 5) {
    source.cd = 0;
  }

  // Potion Frog, Strong Acid path tier 5: what it defeats bursts and poisons its neighbours
  if (source && source.deathBlast) {
    addImpact(state, enemy.x, enemy.y, 58, 'arcane', '#a8f05b', true);
    for (const o of [...state.enemies]) {
      if (o.dead || o.id === enemy.id) continue;
      if (Math.hypot(o.x - enemy.x, o.y - enemy.y) <= 58) {
        damageEnemy(state, o, source.deathBlast, 'arcane', source, { poisonDps: 30 }, saveMgr);
      }
    }
  }

  // Pop burst: star flash + spinning shell fragments + bright core sparks
  const mat = getShellMaterial(enemy);
  const hard = mat === 'ceramic' || mat === 'armored' || mat === 'cryo';
  const shellCol = mat === 'cryo' ? '#9ae8ff' : enemy.color;
  addBurst(state, enemy.x, enemy.y, enemy.radius * (enemy.isBoss ? 2.6 : 1.9), enemy.accent || '#fff3c4');
  addParticles(state, enemy.x, enemy.y, shellCol, enemy.isBoss ? 18 : (hard ? 6 : 4), enemy.isBoss ? 170 : 115, enemy.isBoss ? 7 : (hard ? 4.4 : 3.4), 'shard');
  addParticles(state, enemy.x, enemy.y, enemy.accent || '#ffe58a', enemy.isBoss ? 14 : 3, enemy.isBoss ? 190 : 140, enemy.isBoss ? 4 : 2.4, 'spark');
  if (mat === 'cryo') addFx(state, 'frost', enemy.x, enemy.y, enemy.radius * 1.9, '#9ae8ff', 0.45);
  else if (mat === 'spore') addFx(state, 'acid', enemy.x, enemy.y, enemy.radius * 1.7, enemy.accent, 0.45);
  else if (enemy.elite && !enemy.isBoss) addFx(state, 'boom', enemy.x, enemy.y, enemy.radius * 2.4, enemy.color, 0.8);

  // Boss Kill rewards
  if (enemy.isBoss) {
    state.bossesDefeated++;
    const def = BOSS_DEFS[enemy.defId];
    const cores = Math.round(((def?.starCores || ECONOMY.BOSS_KILL_STAR_CORES)) * (1 + getTalentBonus(saveMgr?.profile, 'tac_cores') * 0.15));
    if (saveMgr) saveMgr.addStarCores(cores);
    addRing(state, enemy.x, enemy.y, 150, '#f5cb3b', 0.8);
    addFx(state, 'nova', enemy.x, enemy.y, 130, enemy.accent, 1.5);
    triggerShake(state, 9);
    addFloatingText(state, enemy.x, enemy.y - 20, `+${goldGain} gold, +${cores} cores`, '#ffe169', 15);
    state.events.push({ type: 'boss_kill', bossId: enemy.defId, name: enemy.name, mat: 'boss' });
  } else {
    state.events.push({ type: 'kill', tag: enemy.tag, mat, size: enemy.radius, x: enemy.x });
  }

  // Inner layers burst out right where the shell broke
  if (enemy.splitInto && enemy.splitInto.length) {
    enemy.splitInto.forEach((cid, i) => {
      // Air and ground routes measure distance differently, so a flyer that drops
      // ground troops lands them on the nearest stretch of road.
      const sameRoute = !!ENEMY_DEFS[cid].flying === enemy.flying;
      const from = sameRoute ? enemy.dist : nearestTrackPoint(state.geom, enemy.x, enemy.y, enemy.laneIdx).dist;
      const child = spawnEnemy(state, cid, enemy.laneIdx, false, Math.max(0, from - i * 10));
      if (!child) return;
      child.revealedTimer = enemy.revealedTimer;
      child.transmuted = enemy.transmuted;
      child.bornTimer = 0.18;
      child.footing = enemy.footing; // a wave cannot be pinned layer by layer either
      child.speed *= ECONOMY.RELEASED_LAYER_SPEED;
      child.maxHp = child.hp = Math.round(child.maxHp * ECONOMY.RELEASED_LAYER_HP);
      if (carry <= 0) return;
      const soaked = Math.min(carry, child.shield);
      child.shield -= soaked;
      carry -= soaked;
      if (carry <= 0) return;
      child.hp -= carry;
      carry = child.hp <= 0 ? killEnemy(state, child, source, saveMgr) : 0;
    });
  }
  return carry;
}

export function updateEnemies(state, dt, grid, saveMgr) {
  const dotRelic = hasRelic(state, 'relic_venom') ? 1.30 : 1.0;
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.dead) {
      state.enemies.splice(i, 1);
      continue;
    }

    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.bornTimer > 0) e.bornTimer -= dt;
    if (e.revealedTimer > 0) e.revealedTimer -= dt;
    if (e.stunImmTimer > 0) e.stunImmTimer -= dt;
    if (e.chillTimer > 0) e.chillTimer -= dt;
    if (e.thawTimer > 0) e.thawTimer -= dt;
    if (e.mutedTimer > 0) e.mutedTimer -= dt;
    if (e.weakenTimer > 0) { e.weakenTimer -= dt; if (e.weakenTimer <= 0) e.weakenAmt = 0; }
    if (e.slowTimer > 0) e.slowTimer -= dt;
    else e.slowFactor = 0;

    // Shield recharge after delay
    if (e.maxShield > 0) {
      if (e.shieldHitTimer > 0) e.shieldHitTimer -= dt;
      else if (e.shield < e.maxShield) {
        e.shield = Math.min(e.maxShield, e.shield + e.maxShield * STATUS_RULES.shield.regenRatePct * dt);
      }
    }

    // Regeneration (80% suppressed by Poison!)
    if (e.regen > 0 && e.hp < e.maxHp) {
      const suppress = e.poisonStacks > 0 ? (1 - STATUS_RULES.poison.regenSuppression) : 1.0;
      e.hp = Math.min(e.maxHp, e.hp + e.regen * suppress * dt);
    }

    // Burn DoT
    if (e.burnTimer > 0) {
      e.burnTimer -= dt;
      e.burnTick += dt;
      if (e.burnTick >= STATUS_RULES.burn.tickInterval) {
        e.burnTick = 0;
        const dmg = e.burnDps * (0.65 + e.burnStacks * 0.35) * STATUS_RULES.burn.tickInterval * dotRelic;
        damageEnemy(state, e, dmg, 'thermal', e.burnSource, { ignoreImmunity: !!e.burnSource?.ignoreImmunity }, saveMgr);
        if (e.dead) { state.enemies.splice(i, 1); continue; }
      }
    } else {
      e.burnStacks = 0;
    }

    // Poison DoT
    if (e.poisonTimer > 0) {
      e.poisonTimer -= dt;
      e.poisonTick += dt;
      if (e.poisonTick >= STATUS_RULES.poison.tickInterval) {
        e.poisonTick = 0;
        const dmg = e.poisonDps * (0.65 + e.poisonStacks * 0.35) * STATUS_RULES.poison.tickInterval * dotRelic;
        damageEnemy(state, e, dmg, 'arcane', e.poisonSource, { armorPierce: 0.7, ignoreImmunity: !!e.poisonSource?.ignoreImmunity }, saveMgr);
        if (e.dead) { state.enemies.splice(i, 1); continue; }
      }
    } else {
      e.poisonStacks = 0;
    }

    // Disruptor enemies pulse jams on nearby towers!
    if (e.disruptCd > 0 && !(e.mutedTimer > 0)) {
      e.disruptTimer -= dt;
      if (e.disruptTimer <= 0) {
        e.disruptTimer = e.disruptCd;
        const chills = e.defId === 'frost_howler';
        if (!state.towers.some(t => t.globalAntiJam)) {
          addRing(state, e.x, e.y, e.disruptRange, chills ? '#9ae8ff' : '#f5b82e', 0.45);
          for (const t of state.towers) {
            if (Math.hypot(t.x - e.x, t.y - e.y) <= e.disruptRange) jamTower(state, t, e.disruptDur, saveMgr, chills);
          }
          state.events.push({ type: 'jam' });
        }
      }
    }

    // Healer enemies restore allies
    if (e.healerCd > 0) {
      e.healerTimer -= dt;
      if (e.healerTimer <= 0) {
        e.healerTimer = e.healerCd;
        const near = grid.queryRadius(e.x, e.y, 130);
        addRing(state, e.x, e.y, 110, '#8ef59d', 0.35);
        for (const o of near) {
          if (o.dead || o.id === e.id) continue;
          o.hp = Math.min(o.maxHp, o.hp + e.healerAmt);
          if (o.maxShield > 0) o.shield = Math.min(o.maxShield, o.shield + e.healerAmt * 0.5);
        }
      }
    }

    // Blink enemies warp forward
    if (e.phaseCd > 0 && !e.stunTimer && !e.freezeTimer && state.chronoFreezeTimer <= 0) {
      e.phaseTimer -= dt;
      if (e.phaseTimer <= 0) {
        e.phaseTimer = e.phaseCd;
        e.dist = Math.min(e.maxDist - 25, e.dist + 88);
        addRing(state, e.x, e.y, 24, '#62f5df', 0.25);
      }
    }

    // Stun / Freeze / Chrono-Freeze
    if (e.stunTimer > 0) { e.stunTimer -= dt; continue; }
    if (e.freezeTimer > 0) { e.freezeTimer -= dt; continue; }
    if (state.chronoFreezeTimer > 0 && !e.isBoss) continue;

    // Movement
    let speedMult = 1 - Math.min(STATUS_RULES.slow.maxWithCryo, e.slowFactor || 0);
    if (state.chronoFreezeTimer > 0 && e.isBoss) speedMult *= 0.40;
    if (e.burrowTimer > 0) {
      e.burrowTimer -= dt;
      speedMult *= 2.0;
    }
    const stride = e.speed * speedMult * dt;
    e.dist += stride;
    if (e.footing !== undefined) e.footing = Math.min(STATUS_RULES.knockback.reserve, e.footing + stride * STATUS_RULES.knockback.recovery);
    const pos = posAtDist(state.geom, e.laneIdx, e.dist, e.flying);
    e.x = pos.x;
    e.y = pos.y;
    e.angle = pos.angle;
    e.progress = Math.min(1, e.dist / Math.max(1, e.maxDist));

    // Reached Sunforge Core!
    if (pos.done) {
      e.dead = true;
      state.enemies.splice(i, 1);
      if (e.isDecoy) continue;
      let cost = e.livesCost;
      if (state.wardShield > 0) {
        const absorbed = Math.min(state.wardShield, cost);
        state.wardShield -= absorbed;
        cost -= absorbed;
      }
      if (cost > 0) state.lives = Math.max(0, state.lives - cost);
      addFx(state, 'leak', Math.max(26, Math.min(WORLD.WIDTH - 26, e.x)), Math.max(26, Math.min(WORLD.HEIGHT - 26, e.y)), 60, '#ff4a3c', 0.6);
      state.events.push({ type: 'leak', lives: cost });
      if (state.lives <= 0) {
        state.gameOver = true;
        state.victory = false;
      }
    }
  }
}
