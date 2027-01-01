// Aiming and firing, and everything a tower sets loose on the field: shots, bombs, pools, mines and helpers.

import { WORLD } from '../config/balance.js';
import { nearestTrackPoint, posAtDist, getActiveLane } from './PathSystem.js';
import { getTalentBonus, hasRelic } from './GameState.js';
import { damageEnemy, applyStatus, addRing, addFx, addImpact, addParticles, triggerShake } from './CombatSystem.js';

const COLORS = { thermal: '#ff8533', cryo: '#7ce8ff', explosive: '#f2a13b', arcane: '#69f0c8', voltaic: '#ffe169', kinetic: '#f7e6a8' };
const LOOKS = { hedgehog: 'quill', gunboat: 'shot', pilot: 'shot', assassin: 'blade' };
const visible = (e, canStealth) => !e.dead && (!e.stealth || e.revealedTimer > 0 || canStealth);
const strength = e => e.hp + e.shield;
export const strongest = list => [...list].sort((a, b) => strength(b) - strength(a));

/** What a unit can do right now, with every aura, tonic, surge and relic counted in. */
export function getEffectiveUnitStats(state, unit, saveMgr) {
  let speedMult = 1.0, dmgMult = 1.0, rangeBonus = 0, pierceBonus = 0, armor = 0, projSpeed = 1, bossBonus = 0, kindSpeed = 0;
  let canStealth = !!unit.seeStealth;
  let ignoreImm = !!unit.ignoreImmunity;
  let cdMult = 1 - getTalentBonus(saveMgr?.profile, 'sup_cd') * 0.08;

  if (state.globalHasteTimer > 0) speedMult += 0.50;
  if (state.sunBellTimer > 0) { speedMult += 0.20; canStealth = true; }
  if (unit.overclockTimer > 0) speedMult += 0.55;
  if (unit.tonicTimer > 0) { speedMult += unit.tonicSpeed; dmgMult += unit.tonicDmg; }

  for (const o of state.towers) {
    if (o.globalStealth) canStealth = true;
    if (o.globalBossDmg) bossBonus = Math.max(bossBonus, o.globalBossDmg);
    if (o.kindSpeed && o.defId === unit.defId) kindSpeed = Math.max(kindSpeed, o.kindSpeed);
    if (o.id === unit.id) continue;
    const dx = o.x - unit.x, dy = o.y - unit.y;
    if (dx * dx + dy * dy > o.range * o.range) continue;
    if (o.auraSpeed) speedMult += o.auraSpeed;
    if (o.auraDmg) dmgMult += o.auraDmg;
    if (o.auraRange) rangeBonus = Math.max(rangeBonus, o.auraRange);
    if (o.auraPierce) pierceBonus = Math.max(pierceBonus, o.auraPierce);
    if (o.auraArmor) armor = Math.max(armor, o.auraArmor);
    if (o.auraProjSpeed) projSpeed = Math.max(projSpeed, 1 + o.auraProjSpeed);
    if (o.auraStealth || o.revealAura) canStealth = true;
    if (o.auraIgnoreImm) ignoreImm = true;
    if (o.auraCdMult && o.auraCdMult < 1) cdMult *= o.auraCdMult;
  }
  speedMult += kindSpeed;

  if (state.hero && !unit.isHero) {
    const h = state.hero;
    if (Math.hypot(h.x - unit.x, h.y - unit.y) <= h.range) {
      if (h.auraSpeed) speedMult += h.auraSpeed;
      if (h.auraDmg) dmgMult += h.auraDmg;
      if (getTalentBonus(saveMgr?.profile, 'her_aura') > 0) speedMult += 0.08;
    }
  }
  if (state.hero?.globalCdBonus) cdMult *= (1 - state.hero.globalCdBonus);

  if (unit.synergies?.includes('aerial_supremacy') && unit.defId === 'ranger') speedMult += 0.18;

  if (hasRelic(state, 'relic_highground')) {
    rangeBonus += (unit.range || 0) * 0.12;
    speedMult += 0.10;
  }
  if (hasRelic(state, 'relic_haste')) cdMult *= 0.82;
  if (hasRelic(state, 'relic_crit') && unit.tiers && Math.max(...unit.tiers) >= 3) canStealth = true;

  // Sniper Cat, Rapid Rifle tier 5: every lost life makes it faster
  if (unit.defId === 'sniper' && unit.tiers?.[2] >= 5) speedMult += (1 - state.lives / Math.max(1, state.maxLives)) * 1.2;

  if (unit.surgeTimer > 0) speedMult *= unit.surgeMult || 2;
  if (unit.slowTimer > 0) speedMult *= 0.58;

  return {
    rate: (unit.rate || 0) * speedMult,
    dmg: (unit.dmg || 0) * dmgMult,
    range: ((unit.range || 0) + rangeBonus) * (unit.stormTimer > 0 ? 1.8 : 1),
    pierce: (unit.pierce || 1) + pierceBonus,
    speedMult, dmgMult, pierceBonus, armor, projSpeed, bossBonus,
    canStealth, ignoreImm,
    cdMult: Math.max(0.45, cdMult)
  };
}

export function selectTarget(candidates, unit, mode, canStealth) {
  const valid = [];
  for (const e of candidates) if (visible(e, canStealth)) valid.push(e);
  if (!valid.length) return null;

  if (mode === 'Last') return valid.reduce((a, b) => (b.progress < a.progress ? b : a));
  if (mode === 'Strongest') return valid.reduce((a, b) => (strength(b) > strength(a) ? b : a));
  if (mode === 'Weakest') return valid.reduce((a, b) => (strength(b) < strength(a) ? b : a));
  if (mode === 'Closest') {
    return valid.reduce((a, b) => (Math.hypot(b.x - unit.x, b.y - unit.y) < Math.hypot(a.x - unit.x, a.y - unit.y) ? b : a));
  }
  if (mode === 'Priority') {
    const score = (e) => {
      if (e.isBoss) return 10000 + e.progress * 100;
      if (e.disruptCd > 0 || e.healerCd > 0) return 5000 + e.progress * 100;
      if (e.elite) return 3000 + e.progress * 100;
      if (e.flying || e.stealth) return 1500 + e.progress * 100;
      return e.progress * 100;
    };
    return valid.reduce((a, b) => (score(b) > score(a) ? b : a));
  }
  return valid.reduce((a, b) => (b.progress > a.progress ? b : a)); // First
}

/** Everything a hit from this unit carries with it. */
function hitOpts(state, unit, eff) {
  return {
    armorPierce: Math.min(1, (unit.armorPierce || 0) + (eff.armor || 0)),
    shieldMult: unit.shieldMult, shieldLock: unit.shieldLock, shieldCrit: unit.shieldCrit,
    critChance: unit.critChance,
    eliteBonus: unit.eliteBonus, bossBonus: eff.bossBonus, antiAirBonus: unit.antiAirBonus, antiDisruptor: unit.antiDisruptor,
    armoredBonus: unit.armoredBonus, huntBonus: unit.huntBonus, executeMult: unit.executeMult,
    ignoreImmunity: eff.ignoreImm, pctHpDmg: unit.pctHpDmg,
    slowFactor: unit.slowFactor, slowDur: unit.slowDur,
    freezeDur: unit.freezeDur, brittleBonus: unit.brittleBonus, bossChill: unit.bossChill,
    burnDps: unit.burnDps, burnDur: unit.burnDur, poisonDps: unit.poisonDps, poisonDur: unit.poisonDur,
    stunDur: unit.stunDur, weakenDur: unit.weakenDur, weakenStrong: unit.weakenStrong,
    knockback: unit.knockback, transmuteGold: unit.transmuteGold, transmuteElite: unit.transmuteElite,
    canStealth: eff.canStealth, revealOnHit: unit.revealOnHit,
    state
  };
}

/** Hits everything along a straight line once. Returns the enemies it struck. */
export function strikeLine(state, x, y, angle, len, width, dmg, dmgType, unit, opts, saveMgr, color, thick = 5) {
  const cx = Math.cos(angle), cy = Math.sin(angle);
  const struck = state.enemies.filter(e => {
    if (!visible(e, opts.canStealth)) return false;
    const dx = e.x - x, dy = e.y - y, along = dx * cx + dy * cy;
    return along > -e.radius && along < len + e.radius && Math.abs(dy * cx - dx * cy) <= width + e.radius;
  });
  state.beams.push({ x1: x, y1: y, x2: x + cx * len, y2: y + cy * len, color, width: thick, glow: true, chain: false, life: 0.2 });
  for (const e of struck) damageEnemy(state, e, dmg, dmgType, unit, opts, saveMgr);
  return struck;
}

/** Hits everything in a circle once. */
function blast(state, x, y, r, dmg, dmgType, unit, opts, saveMgr, { grid = null, ground = false, skip = null } = {}) {
  const near = grid ? grid.queryRadius(x, y, r) : state.enemies.filter(e => !e.dead && Math.hypot(e.x - x, e.y - y) <= r + (e.radius || 12));
  for (const e of near) {
    if (e.dead || (ground && e.flying) || skip?.includes(e)) continue;
    damageEnemy(state, e, dmg, dmgType, unit, opts, saveMgr);
  }
}

/** Something that lands after a moment: a bomb, meteor or cannonball. The renderer may draw it falling by its delay. */
export function dropStrike(state, strike) {
  state.strikes.push({ r: 50, dmgType: 'explosive', look: 'bomb', opts: {}, ground: false, total: strike.delay || 0.01, ...strike });
}

export function updateStrikes(state, dt, grid, saveMgr) {
  for (let i = state.strikes.length - 1; i >= 0; i--) {
    const s = state.strikes[i];
    s.delay -= dt;
    if (s.delay > 0) continue;
    state.strikes.splice(i, 1);
    addImpact(state, s.x, s.y, s.r, s.dmgType, COLORS[s.dmgType]);
    blast(state, s.x, s.y, s.r, s.dmg, s.dmgType, s.owner, s.opts, saveMgr, { ground: s.ground });
    if (s.fire && state.pools.length < 48) state.pools.push({ x: s.x, y: s.y, r: Math.min(46, s.r * 0.75), type: 'fire', dps: s.fire, life: s.fireDur || 3.5, ownerRef: s.owner, tick: 0 });
  }
}

function launch(state, unit, eff, opts, x, y, angle, extra = {}) {
  const speed = extra.speed || (unit.projSpeed || 520) * eff.projSpeed;
  const splash = extra.splashRadius ?? unit.splashRadius ?? 0;
  const p = {
    id: state.nextId++, ownerId: unit.id, ownerRef: unit,
    x: x + Math.cos(angle) * 14, y: y + Math.sin(angle) * 14,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, speed,
    dmg: eff.dmg, dmgType: unit.dmgType, pierceLeft: eff.pierce, hitIds: new Set(),
    splashRadius: splash, clusterCount: 0, ricochetLeft: 0, splitDarts: 0, poolType: null,
    look: LOOKS[unit.defId] || null,
    life: Math.max(0.8, eff.range / speed + 0.4), r: splash >= 40 ? 7 : 4.5, opts, ...extra
  };
  p.color = extra.color || COLORS[p.dmgType] || COLORS.kinetic;
  state.projectiles.push(p);
  return p;
}

/** What a unit's ordinary shot does after it hits. */
const traits = (unit) => ({
  homing: !!unit.homing, clusterCount: unit.clusterCount || 0, ricochetLeft: unit.ricochet || 0, splitDarts: unit.splitDarts || 0,
  poolType: unit.poolType || null, poolDur: unit.poolDur || 0, poolDps: unit.poolDps || 0
});

export function fireUnitWeapon(state, unit, target, eff, grid, saveMgr) {
  const home = unit.flight || unit;
  const opts = hitOpts(state, unit, eff);
  unit.angle = Math.atan2(target.y - home.y, target.x - home.x);
  unit.recoil = 1.0;
  unit.muzzleFlash = 0.09;

  const sp = unit.special;
  unit.shotCount = (unit.shotCount || 0) + 1;
  const due = !!sp && unit.shotCount % sp.every === 0;
  if (due) state.events.push({ type: 'special', kind: sp.kind, defId: unit.defId, x: home.x, y: home.y });

  const origins = unit.wingmen && unit.flight ? [home, ...unit.flight.wing] : [home];
  for (const o of origins) volley(state, unit, target, eff, opts, grid, saveMgr, o, due ? sp : null);
  state.events.push({ type: 'shoot', cat: unit.isStream && !unit.isBeam ? 'thermal' : unit.dmgType, x: home.x, defId: unit.defId, tier: unit.isHero ? (unit.level >= 15 ? 5 : unit.level >= 10 ? 3 : 0) : Math.max(...unit.tiers) });
}

function volley(state, unit, target, eff, opts, grid, saveMgr, from, sp) {
  const { x, y } = from;
  const aim = Math.atan2(target.y - y, target.x - x);

  if (sp?.kind === 'fan' || sp?.kind === 'burst') {
    for (let i = 0; i < sp.count; i++) launch(state, unit, eff, opts, x, y, aim + (i + 0.5) * Math.PI * 2 / sp.count, { dmg: eff.dmg * sp.mult, look: sp.look || LOOKS[unit.defId], splashRadius: 0 });
  } else if (sp?.kind === 'spines') {
    for (let i = 0; i < sp.count; i++) strikeLine(state, x, y, aim + i * Math.PI * 2 / sp.count, 1100, 7, eff.dmg * sp.mult, unit.dmgType, unit, opts, saveMgr, sp.color, 4);
  } else if (sp?.kind === 'shell') {
    for (let i = 0; i < sp.count; i++) {
      launch(state, unit, eff, opts, x, y, aim + (i - (sp.count - 1) / 2) * 0.16, { dmg: eff.dmg * sp.mult, dmgType: 'explosive', splashRadius: sp.splash, pierceLeft: 1, look: 'cannonball', r: 8 });
    }
  } else if (sp?.kind === 'lance') {
    strikeLine(state, x, y, aim, Math.max(sp.len, eff.range), 12, eff.dmg * sp.mult, unit.dmgType, unit, opts, saveMgr, sp.color, 7);
    return;
  }

  // A circle of cold, time, light or a slam of the hammer
  if (unit.isPulse) {
    const slam = unit.defId === 'warden';
    addRing(state, x, y, eff.range, unit.dmgType === 'cryo' ? '#8ce6ff' : (slam ? '#f5b82e' : '#62f5df'), 0.28);
    if (slam) triggerShake(state, 2.5);
    const hitWith = sp?.kind === 'stun' ? { ...opts, stunDur: Math.max(opts.stunDur || 0, sp.stun) } : opts;
    let hits = 0, craters = 0;
    for (const e of grid.queryRadius(x, y, eff.range)) {
      if (!visible(e, eff.canStealth)) continue;
      if (unit.poolType && craters < 2 && !e.flying && state.pools.length < 40) {
        craters++;
        state.pools.push({ x: e.x, y: e.y, r: 38, type: unit.poolType, dps: unit.poolDps, life: unit.poolDur, ownerRef: unit, tick: 0 });
      }
      damageEnemy(state, e, eff.dmg, unit.dmgType, unit, hitWith, saveMgr);
      if (++hits >= eff.pierce) break;
    }
    if (sp?.kind === 'spikes') {
      for (const e of state.enemies.filter(n => !n.dead && (n.chillTimer > 0 || n.freezeTimer > 0)).slice(0, sp.count)) {
        addFx(state, 'frost', e.x, e.y, 30, '#aef0ff', 0.5);
        damageEnemy(state, e, eff.dmg * sp.mult, unit.dmgType, unit, opts, saveMgr);
      }
    }
    return;
  }

  // Lightning that jumps
  if (unit.isChain) {
    const pool = grid.queryRadius(x, y, eff.range);
    const used = new Set();
    const jumps = Math.max(2, (unit.chainCount || 4) + eff.pierceBonus + (hasRelic(state, 'relic_voltaic') ? 2 : 0));
    for (let p = 0; p < Math.max(1, unit.multiShot || 1); p++) {
      let cur = p === 0 ? target : pool.find(e => visible(e, eff.canStealth) && !used.has(e.id));
      let px = x, py = y;
      for (let j = 0; j < jumps && cur; j++) {
        used.add(cur.id);
        state.beams.push({ x1: px, y1: py, x2: cur.x, y2: cur.y, color: '#ffe169', width: j === 0 ? 3 : 2, chain: true, life: 0.14 });
        px = cur.x; py = cur.y;
        damageEnemy(state, cur, eff.dmg * Math.pow(0.92, j), unit.dmgType, unit, opts, saveMgr);
        cur = grid.queryRadius(px, py, 120).find(n => visible(n, eff.canStealth) && !used.has(n.id));
      }
    }
    return;
  }

  // A beam that grows stronger while it holds one enemy
  if (unit.isBeam) {
    const chosen = [target];
    for (const e of grid.queryRadius(x, y, eff.range)) {
      if (chosen.length >= Math.max(1, unit.multiShot || 1)) break;
      if (e.id !== target.id && visible(e, eff.canStealth)) chosen.push(e);
    }
    if (unit.beamTargetId === target.id) {
      unit.beamRamp = Math.min(2.0, (unit.beamRamp || 0) + 0.22 + (unit.beamRampBonus || 0) * 0.15);
    } else {
      unit.beamTargetId = target.id;
      unit.beamRamp = 0.15;
    }
    const dmg = eff.dmg * (1 + unit.beamRamp);
    const color = unit.defId === 'sunweaver' ? '#ffe066' : '#ff7b3b', width = 3 + unit.beamRamp * 2.2;
    for (const tgt of chosen) {
      if (unit.beamPierce) {
        strikeLine(state, x, y, Math.atan2(tgt.y - y, tgt.x - x), eff.range + 30, 9, dmg, unit.dmgType, unit, opts, saveMgr, color, width);
      } else {
        state.beams.push({ x1: x, y1: y, x2: tgt.x, y2: tgt.y, color, width, glow: true, chain: false, life: 0.16 });
        if (unit.splashRadius > 0) {
          addRing(state, tgt.x, tgt.y, unit.splashRadius, color, 0.2);
          blast(state, tgt.x, tgt.y, unit.splashRadius, dmg, unit.dmgType, unit, opts, saveMgr, { grid });
        } else {
          damageEnemy(state, tgt, dmg, unit.dmgType, unit, opts, saveMgr);
        }
      }
      addParticles(state, tgt.x, tgt.y, color, 2, 48, 2.5);
    }
    return;
  }

  // Straight through everything in line
  if (unit.lineBeams) {
    const others = grid.queryRadius(x, y, eff.range).filter(e => e.id !== target.id && visible(e, eff.canStealth));
    const aims = [aim];
    // A second beam looks for an enemy the first one will miss
    while (aims.length < unit.lineBeams) {
      const next = others.map(e => Math.atan2(e.y - y, e.x - x)).find(a => aims.every(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.12));
      aims.push(next ?? aim + 0.22 * aims.length);
    }
    for (const a of aims) {
      const struck = strikeLine(state, x, y, a, 1100, 8, eff.dmg * unit.lineMult, unit.dmgType, unit, opts, saveMgr, unit.dmgType === 'cryo' ? '#aef0ff' : '#ffe169', 5);
      if (unit.splashRadius > 0 && a === aim) blast(state, target.x, target.y, unit.splashRadius, eff.dmg, unit.dmgType, unit, opts, saveMgr, { grid, skip: struck });
    }
    return;
  }

  // Hits at once: the Sniper Cat, the Cat, Vespera
  if (unit.isHitscan) {
    const swift = unit.defId === 'assassin' || unit.defId === 'vespera';
    state.beams.push({ x1: x, y1: y, x2: target.x, y2: target.y, color: swift ? '#56f0d8' : '#ffe169', width: 2.2, chain: false, life: 0.13 });
    const strike = (e, dmg) => {
      if (unit.splashRadius > 0) {
        addImpact(state, e.x, e.y, unit.splashRadius, unit.dmgType, '#f28b3b');
        blast(state, e.x, e.y, unit.splashRadius, dmg, unit.dmgType, unit, opts, saveMgr, { grid });
      } else damageEnemy(state, e, dmg, unit.dmgType, unit, opts, saveMgr);
    };
    let cur = target;
    const seen = new Set([target.id]);
    strike(target, eff.dmg);
    for (let r = 0; r < (unit.ricochet || 0) + eff.pierceBonus; r++) {
      const next = grid.queryRadius(cur.x, cur.y, 145).find(e => visible(e, eff.canStealth) && !seen.has(e.id));
      if (!next) break;
      seen.add(next.id);
      state.beams.push({ x1: cur.x, y1: cur.y, x2: next.x, y2: next.y, color: '#f5cb3b', width: 2, chain: false, life: 0.11 });
      damageEnemy(state, next, eff.dmg * 0.78, unit.dmgType, unit, opts, saveMgr);
      cur = next;
    }
    return;
  }

  // Puffs of flame that widen as they fly
  if (unit.isStream) {
    const count = Math.max(2, (unit.multiShot || 1) + 1), spread = Math.max(0.20, unit.spread || 0.22), speed = 280;
    const life = Math.max(0.38, eff.range / speed);
    for (let s = 0; s < count; s++) {
      const p = launch(state, unit, eff, opts, x, y, aim + (s - (count - 1) / 2) * spread + (Math.random() - 0.5) * 0.08, {
        ...traits(unit), isFlamePuff: true, speed, pierceLeft: Math.max(3, eff.pierce), color: '#ff8533', life, r: 7
      });
      p.maxLife = life;
    }
    return;
  }

  // Quills in every direction. One always flies at the target.
  if (unit.isRadial) {
    const speed = (unit.projSpeed || 430) * eff.projSpeed;
    for (let i = 0; i < unit.quills; i++) launch(state, unit, eff, opts, x, y, aim + i * Math.PI * 2 / unit.quills, { ...traits(unit), life: eff.range / speed + 0.02 });
    return;
  }

  // Ordinary shots
  const count = Math.max(1, unit.multiShot || 1), spread = unit.spread || 0.14;
  const wide = unit.defId === 'artillery' && unit.synergies?.includes('seismic_artillery') ? 1.18 : 1.0;
  for (let s = 0; s < count; s++) {
    launch(state, unit, eff, opts, x, y, aim + (s - (count - 1) / 2) * spread, {
      ...traits(unit), targetId: unit.homing ? target.id : 0, splashRadius: Math.round((unit.splashRadius || 0) * wide)
    });
  }
}

/** Small guns beside a tower. Each looks for its own target. */
export function updateSideGuns(state, t, eff, dt, grid) {
  const { n, rate, mult } = t.sideGuns;
  if (!t.guns || t.guns.length !== n) {
    t.guns = Array.from({ length: n }, (_, i) => {
      const a = Math.PI * 2 * i / n;
      return { dx: Math.cos(a) * (t.radius + 5), dy: Math.sin(a) * (t.radius + 5), angle: a, cd: i / n / rate };
    });
  }
  for (const g of t.guns) {
    g.cd -= dt;
    if (g.cd > 0) continue;
    const seen = grid.queryRadius(t.x, t.y, eff.range).filter(e => visible(e, eff.canStealth));
    if (!seen.length) continue;
    const e = seen[Math.floor(Math.random() * seen.length)];
    g.cd = 1 / (rate * eff.speedMult);
    g.angle = Math.atan2(e.y - t.y - g.dy, e.x - t.x - g.dx);
    launch(state, t, eff, hitOpts(state, t, eff), t.x + g.dx, t.y + g.dy, g.angle, { dmg: eff.dmg * mult, splashRadius: 0 });
  }
}

/** Weather around a tower that never stops: fire, snow, static or light. */
export function updateField(state, t, eff, dt, grid, saveMgr) {
  const f = t.field, TICK = 0.5;
  t.fieldTimer = (t.fieldTimer || 0) - dt;
  if (t.fieldTimer > 0) return;
  t.fieldTimer = TICK;
  const near = f.global ? state.enemies.filter(e => !e.dead) : grid.queryRadius(t.x, t.y, eff.range);
  const opts = {
    slowFactor: f.slow, slowDur: f.slow ? 0.9 : 0, armorPierce: t.armorPierce, ignoreImmunity: eff.ignoreImm,
    weakenDur: f.weaken || f.weakenStrong ? 0.9 : 0, weakenStrong: !!f.weakenStrong
  };
  for (const e of near) {
    if (e.dead) continue;
    if (f.reveal) e.revealedTimer = Math.max(e.revealedTimer, 0.9);
    if (!visible(e, eff.canStealth)) continue;
    if (f.shieldLock) e.shieldHitTimer = Math.max(e.shieldHitTimer, 0.9);
    if (f.shieldBurn && e.shield > 0) { e.shield = Math.max(0, e.shield - e.maxShield * f.shieldBurn * TICK); e.shieldHitTimer = Math.max(e.shieldHitTimer, 0.9); }
    if (f.emp) {
      e.shield = e.isBoss ? Math.max(0, e.shield - e.maxShield * 0.10 * TICK) : 0;
      e.shieldHitTimer = Math.max(e.shieldHitTimer, 0.9);
      e.mutedTimer = 0.9;
    }
    if (f.dps) damageEnemy(state, e, f.dps * TICK * t.power * eff.dmgMult, f.type, t, opts, saveMgr);
    else applyStatus(e, { ...opts, source: t, state }, saveMgr);
  }
}

/** The plane steers round its runway, or after the enemies when the autopilot is on. */
export function updateFlight(state, t, eff, dt) {
  const f = t.flight, speed = t.planeSpeed;
  let gx, gy;
  const chase = (t.autopilot || t.chaseTimer > 0) && state.enemies.length ? selectTarget(state.enemies, f, t.targetMode, eff.canStealth) : null;
  f.pass = Math.max(0, (f.pass || 0) - dt);
  if (chase) {
    gx = Math.max(12, Math.min(WORLD.WIDTH - 12, chase.x));
    gy = Math.max(12, Math.min(WORLD.HEIGHT - 12, chase.y));
    if (Math.hypot(gx - f.x, gy - f.y) < 24) f.pass = 0.35; // fly on over it, then come round again
  } else {
    const r = t.flightR, pad = r + 18;
    const cx = Math.max(pad, Math.min(WORLD.WIDTH - pad, t.x)), cy = Math.max(pad, Math.min(WORLD.HEIGHT - pad, t.y));
    const a = Math.atan2(f.y - cy, f.x - cx) + 0.42;
    gx = cx + Math.cos(a) * r; gy = cy + Math.sin(a) * r;
  }
  if (!chase || f.pass <= 0) {
    const want = Math.atan2(gy - f.y, gx - f.x), turn = Math.atan2(Math.sin(want - f.angle), Math.cos(want - f.angle));
    f.angle += Math.max(-4.2 * dt, Math.min(4.2 * dt, turn));
  }
  f.x = Math.max(4, Math.min(WORLD.WIDTH - 4, f.x + Math.cos(f.angle) * speed * dt));
  f.y = Math.max(4, Math.min(WORLD.HEIGHT - 4, f.y + Math.sin(f.angle) * speed * dt));
  f.wing = Array.from({ length: t.wingmen || 0 }, (_, i) => {
    const side = i % 2 ? 1 : -1, back = f.angle + Math.PI - side * 0.85;
    return { x: f.x + Math.cos(back) * 38, y: f.y + Math.sin(back) * 38, angle: f.angle };
  });
}

/** Drops a bomb when something walks under the plane. */
export function updateBombs(state, t, eff, dt, grid) {
  const b = t.bombs;
  t.bombTimer = (t.bombTimer || 0) - dt * eff.speedMult;
  if (t.bombTimer > 0) return;
  for (const o of [t.flight, ...(t.flight.wing || [])]) {
    const e = grid.queryRadius(o.x, o.y, 58).find(n => !n.flying && visible(n, eff.canStealth));
    if (!e) continue;
    t.bombTimer = b.cd;
    const at = posAtDist(state.geom, e.laneIdx, e.dist + e.speed * 0.3);
    dropStrike(state, { x: at.x, y: at.y, r: b.r, dmg: b.dmg * t.power * eff.dmgMult, delay: 0.35, owner: t, opts: hitOpts(state, t, eff), ground: true, fire: b.fire, fireDur: 3.5 });
  }
}

export function spawnMineOnLane(state, owner, dmg, radius = 46, maxMines = 10, trapGold = 0, reveal = false, at = null) {
  const own = state.mines.filter(m => m.ownerId === owner.id && !!m.walker === !!at);
  if (own.length >= maxMines) return;
  let spot = at;
  if (!spot) {
    // Anywhere on the open road within reach, away from the mines that already lie there
    const near = nearestTrackPoint(state.geom, owner.x, owner.y, getActiveLane(state));
    const span = Math.sqrt(Math.max(0, owner.range * owner.range - near.d * near.d)) * 0.9 || 20;
    let room = -1;
    for (let i = 0; i < 6; i++) {
      const p = posAtDist(state.geom, near.laneIdx, near.dist + (Math.random() * 2 - 1) * span);
      if (Math.hypot(p.x - owner.x, p.y - owner.y) > Math.max(owner.range, near.d + 6)) continue;
      const gap = own.reduce((g, m) => Math.min(g, Math.hypot(m.x - p.x, m.y - p.y)), 999);
      if (gap > room) { room = gap; spot = p; }
    }
    spot = spot || near;
  }
  const poison = owner.poisonDps > 0;
  state.mines.push({
    id: state.nextId++,
    x: spot.x + (Math.random() - 0.5) * 12, y: spot.y + (Math.random() - 0.5) * 12,
    r: 14, blastRadius: radius,
    dmg: Math.round(dmg * (owner.power || 1) * (hasRelic(state, 'relic_summon') ? 1.35 : 1.0)),
    dmgType: poison ? 'arcane' : 'explosive',
    charges: owner.mineCharges || 1,
    ownerId: owner.id, ownerRef: owner, walker: !!at, trapGold,
    revealStealth: reveal || !!owner.seeStealth,
    armorPierce: owner.armorPierce || 0, slowFactor: owner.slowFactor || 0, slowDur: owner.slowDur || 0,
    poisonDps: owner.poisonDps || 0, stunDur: owner.stunDur || 0,
    weakenDur: owner.weakenDur || 0, weakenStrong: !!owner.weakenStrong, eliteBonus: owner.eliteBonus || 0,
    color: poison ? '#a8f05b' : '#f07b32'
  });
}

export function updateMines(state, dt, grid, saveMgr) {
  for (let i = state.mines.length - 1; i >= 0; i--) {
    const m = state.mines[i];
    if (m.rearm > 0) { m.rearm -= dt; continue; }
    if (!grid.queryRadius(m.x, m.y, m.r + 12).some(e => !e.flying && visible(e, m.revealStealth))) continue;

    addImpact(state, m.x, m.y, m.blastRadius, m.dmgType, m.color, m.poisonDps > 0);
    blast(state, m.x, m.y, m.blastRadius, m.dmg, m.dmgType, m.ownerRef, {
      armorPierce: m.armorPierce, slowFactor: m.slowFactor, slowDur: m.slowDur, poisonDps: m.poisonDps,
      stunDur: m.stunDur, weakenDur: m.weakenDur, weakenStrong: m.weakenStrong, eliteBonus: m.eliteBonus, revealOnHit: m.revealStealth, state
    }, saveMgr, { grid, ground: true });

    if (m.trapGold > 0) {
      const g = Math.round(m.trapGold * (m.ownerRef?.synergies?.includes('guild_monopoly') ? 1.25 : 1.0));
      state.gold += g; state.goldEarned += g;
    }
    m.charges--;
    m.rearm = 0.6;
    if (m.charges <= 0) state.mines.splice(i, 1);
  }
}

const HELPERS = {
  golem: { dmg: 20, dmgType: 'arcane', range: 112, rate: 1.15, color: '#56e0cf', walk: 30 },
  drake: { dmg: 28, dmgType: 'thermal', range: 140, rate: 1.15, color: '#ff7043', flying: true },
  hawk: { dmg: 24, dmgType: 'kinetic', range: 140, rate: 1.15, color: '#c9f25c', flying: true },
  turret_bot: { dmg: 20, dmgType: 'voltaic', range: 112, rate: 1.85, color: '#ffe169' }
};
/** The three kits of the Builder Builder Cat. */
const KITS = [
  { look: 'frost_bot', dmgType: 'cryo', color: '#8ce6ff', slowFactor: 0.35 },
  { look: 'arc_bot', dmgType: 'voltaic', color: '#ffe169', jumps: 2 },
  { look: 'ember_bot', dmgType: 'thermal', color: '#ff7043', burnDps: 16 }
];

export function spawnSummon(state, owner, type, maxCount, power = 1, isTitan = false, extra = {}) {
  if (!isTitan && !extra.persist && state.summons.filter(s => s.ownerId === owner.id && !s.isTitan && !s.persist).length >= maxCount) return null;
  const base = HELPERS[type], turret = type === 'turret_bot';
  const near = nearestTrackPoint(state.geom, owner.x, owner.y, getActiveLane(state));
  if (turret && owner.elementalTurrets && !extra.look) {
    owner.kitNext = ((owner.kitNext ?? -1) + 1) % KITS.length;
    extra = { ...KITS[owner.kitNext], ...extra };
  }
  const boost = power * (owner.power || 1) * (hasRelic(state, 'relic_summon') ? 1.35 : 1.0);
  const life = isTitan ? 18 : 22;
  const s = {
    id: state.nextId++, ownerId: owner.id, ownerRef: owner, type, isTitan,
    look: extra.look || owner.summonLook || null,
    x: near.x + (Math.random() - 0.5) * 32, y: near.y + (Math.random() - 0.5) * 32, angle: 0,
    laneIdx: near.laneIdx, dist: near.dist,
    dmg: Math.round(((isTitan ? 130 : base.dmg) + (turret ? owner.turretDmg || 0 : 0)) * boost),
    dmgType: base.dmgType, range: isTitan ? 145 : base.range,
    rate: (isTitan ? 1.5 : base.rate) * (turret ? owner.turretRate || 1 : 1),
    cd: 0.2, life, maxLife: life, flying: !!base.flying,
    walk: isTitan ? 26 : base.walk || 0,
    armorPierce: owner.summonArmorPierce || 0,
    slowFactor: owner.summonSlow || 0,
    burnDps: owner.summonBurn || (type === 'drake' ? owner.burnDps || 0 : 0),
    shieldMult: owner.summonShield || 1,
    splash: isTitan ? 60 : (turret ? owner.turretSplash || 0 : type === 'golem' ? owner.summonSlam || 0 : 0),
    breath: type === 'drake' && !!owner.summonBreath,
    weakenDur: owner.summonWeaken || 0,
    ignoreImmunity: !!owner.ignoreImmunity,
    color: isTitan ? '#f2b830' : base.color,
    ...extra
  };
  if (s.walk) { const p = posAtDist(state.geom, s.laneIdx, s.dist); s.x = p.x; s.y = p.y; }
  state.summons.push(s);
  return s;
}

export function updateSummons(state, dt, grid, saveMgr) {
  for (let i = state.summons.length - 1; i >= 0; i--) {
    const s = state.summons[i];
    if (!s.persist) s.life -= dt;
    if (s.life <= 0 || (s.persist && !state.towers.includes(s.ownerRef))) { state.summons.splice(i, 1); continue; }

    const busy = state.waveActive || state.enemies.length > 0;
    const tgt = busy ? selectTarget(grid.queryRadius(s.x, s.y, s.range), s, 'First', true) : null;

    if (s.flying) {
      // Fly to the enemy that is furthest along and circle just short of it; with nothing to hunt, go home
      const prey = busy ? selectTarget(state.enemies, s, 'First', true) : null;
      const gx = prey ? prey.x : s.ownerRef.x, gy = prey ? prey.y : s.ownerRef.y, d = Math.hypot(gx - s.x, gy - s.y);
      if (d > 46) {
        s.angle = Math.atan2(gy - s.y, gx - s.x);
        s.x += Math.cos(s.angle) * 170 * dt; s.y += Math.sin(s.angle) * 170 * dt;
      }
    } else if (s.walk && busy && (s.isTitan || s.patrol || !tgt)) {
      // Up the road, against the stream. A patrol turns round at the ends.
      const total = state.geom.lanes[s.laneIdx].total;
      s.dist += s.walk * (s.back ? 1 : -1) * dt;
      if (s.dist < 60) { s.dist = 60; s.back = !!s.patrol; }
      if (s.dist > total - 60) { s.dist = total - 60; s.back = false; }
      const p = posAtDist(state.geom, s.laneIdx, s.dist);
      s.x = p.x; s.y = p.y;
      s.angle = p.angle + (s.back ? 0 : Math.PI);
    }
    if (s.patrol && busy) {
      s.mineTimer = (s.mineTimer ?? 1) - dt;
      if (s.mineTimer <= 0) { s.mineTimer = 2.4; spawnMineOnLane(state, s.ownerRef, s.ownerRef.mineDmg, 62, 14, 0, false, { x: s.x, y: s.y }); }
    }

    s.cd -= dt;
    if (s.cd > 0 || !tgt) continue;
    s.angle = Math.atan2(tgt.y - s.y, tgt.x - s.x);
    s.cd = 1 / Math.max(0.2, s.rate);
    const opts = {
      armorPierce: s.armorPierce, slowFactor: s.slowFactor, slowDur: s.slowFactor ? 1.5 : 0, burnDps: s.burnDps,
      shieldMult: s.shieldMult, weakenDur: s.weakenDur, ignoreImmunity: s.ignoreImmunity, canStealth: true
    };
    if (s.breath) {
      strikeLine(state, s.x, s.y, s.angle, s.range, 9, s.dmg, s.dmgType, s.ownerRef, opts, saveMgr, s.color, 5);
      continue;
    }
    state.beams.push({ x1: s.x, y1: s.y, x2: tgt.x, y2: tgt.y, color: s.color, width: s.isTitan ? 4 : 2, chain: s.dmgType === 'voltaic', life: 0.14 });
    if (s.splash) {
      addRing(state, tgt.x, tgt.y, s.splash, s.color, 0.25);
      blast(state, tgt.x, tgt.y, s.splash, s.dmg, s.dmgType, s.ownerRef, opts, saveMgr, { grid });
    } else {
      damageEnemy(state, tgt, s.dmg, s.dmgType, s.ownerRef, opts, saveMgr);
    }
    let from = tgt;
    for (const e of s.jumps ? grid.queryRadius(tgt.x, tgt.y, 95).filter(n => n !== tgt).slice(0, s.jumps) : []) {
      state.beams.push({ x1: from.x, y1: from.y, x2: e.x, y2: e.y, color: s.color, width: 2, chain: true, life: 0.14 });
      damageEnemy(state, e, s.dmg, s.dmgType, s.ownerRef, opts, saveMgr);
      from = e;
    }
  }
}

export function updateProjectiles(state, dt, grid, saveMgr) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) { state.projectiles.splice(i, 1); continue; }
    if (p.isFlamePuff) p.r = 7 + (1 - p.life / Math.max(0.05, p.maxLife || 0.5)) * 15;

    if (p.homing) {
      let tgt = p.targetId ? state.enemies.find(e => e.id === p.targetId && !e.dead && !p.hitIds.has(e.id)) : null;
      if (!tgt) {
        tgt = grid.queryRadius(p.x, p.y, 150).find(e => visible(e, p.opts.canStealth) && !p.hitIds.has(e.id));
        p.targetId = tgt ? tgt.id : 0;
      }
      if (tgt) {
        const want = Math.atan2(tgt.y - p.y, tgt.x - p.x);
        p.vx = Math.cos(want) * p.speed;
        p.vy = Math.sin(want) * p.speed;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    for (const e of grid.queryRadius(p.x, p.y, p.r + 14)) {
      if (p.hitIds.has(e.id) || !visible(e, p.opts.canStealth)) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) > e.radius + p.r + 4) continue;

      p.hitIds.add(e.id);
      if (p.splashRadius > 0) {
        addImpact(state, p.x, p.y, p.splashRadius, p.dmgType, p.color, p.opts?.poisonDps > 0);
        blast(state, p.x, p.y, p.splashRadius, p.dmg, p.dmgType, p.ownerRef, p.opts, saveMgr, { grid });
      } else {
        damageEnemy(state, e, p.dmg, p.dmgType, p.ownerRef, p.opts, saveMgr);
        if (state.particles.length < 100) addParticles(state, p.x, p.y, p.color, 2, 105, 2, 'spark');
      }

      if (p.poolType && state.pools.length < 40) {
        state.pools.push({ x: e.x, y: e.y, r: p.poolType === 'fire' ? 38 : 34, type: p.poolType, dps: p.poolDps, life: p.poolDur, ownerRef: p.ownerRef, tick: 0 });
      }

      const shard = (a, speed, dmg, splashRadius, life, r) => state.projectiles.push({
        id: state.nextId++, ownerId: p.ownerId, ownerRef: p.ownerRef, look: p.look,
        x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, speed,
        dmg, dmgType: p.dmgType, pierceLeft: 1, hitIds: new Set([e.id]),
        splashRadius, clusterCount: 0, ricochetLeft: 0, splitDarts: 0, color: p.color, life, r, opts: p.opts
      });
      for (let c = 0; c < p.clusterCount; c++) shard((Math.PI * 2 * c) / p.clusterCount, 260, p.dmg * 0.42, 30, 0.35, 4);
      p.clusterCount = 0;
      for (let d = 0; d < p.splitDarts; d++) shard(Math.atan2(p.vy, p.vx) + (d % 2 === 0 ? 0.55 : -0.55) * (1 + Math.floor(d / 2) * 0.35), 520, p.dmg * 0.45, 0, 0.25, 3);
      p.splitDarts = 0;

      if (p.ricochetLeft > 0) {
        const next = grid.queryRadius(e.x, e.y, 130).find(n => visible(n, p.opts.canStealth) && !p.hitIds.has(n.id));
        if (next) {
          const ang = Math.atan2(next.y - p.y, next.x - p.x);
          p.vx = Math.cos(ang) * p.speed;
          p.vy = Math.sin(ang) * p.speed;
          p.life = Math.max(p.life, 0.35);
          p.ricochetLeft--;
          break;
        }
      }

      p.pierceLeft--;
      if (p.pierceLeft <= 0) { state.projectiles.splice(i, 1); break; }
    }
  }
}

export function updatePools(state, dt, grid, saveMgr) {
  for (let i = state.pools.length - 1; i >= 0; i--) {
    const pl = state.pools[i];
    pl.life -= dt;
    if (pl.life <= 0) { state.pools.splice(i, 1); continue; }
    pl.tick += dt;
    if (pl.type === 'rift') {
      if (pl.tick < 0.7) continue;
      const e = selectTarget(grid.queryRadius(pl.x, pl.y, 150), pl, 'First', true);
      if (!e) continue;
      pl.tick = 0;
      state.beams.push({ x1: pl.x, y1: pl.y, x2: e.x, y2: e.y, color: '#69f0c8', width: 3, chain: false, life: 0.16 });
      damageEnemy(state, e, pl.dps, 'arcane', pl.ownerRef, { ignoreImmunity: true }, saveMgr);
      continue;
    }
    if (pl.tick < 0.45) continue;
    pl.tick = 0;
    const bramble = pl.type === 'bramble';
    for (const e of grid.queryRadius(pl.x, pl.y, pl.r)) {
      if (e.flying) continue;
      damageEnemy(state, e, pl.dps * 0.45, pl.type === 'fire' ? 'thermal' : 'arcane', pl.ownerRef, {
        slowFactor: bramble ? 0.35 : 0, slowDur: bramble ? 1.0 : 0, poisonDps: pl.type === 'acid' ? 14 : 0,
        ignoreImmunity: !!pl.ownerRef?.ignoreImmunity
      }, saveMgr);
    }
  }
}
