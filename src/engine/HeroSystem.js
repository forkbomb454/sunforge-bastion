// Heroes: placing, levelling and their abilities.

import { HERO_XP_TABLE, ECONOMY } from '../config/balance.js';
import { HERO_DEFS } from '../data/heroes.js';
import { getTalentBonus } from './GameState.js';
import { canPlaceUnit } from './TowerSystem.js';
import { getEffectiveUnitStats, selectTarget, fireUnitWeapon, spawnSummon, strikeLine, strongest } from './Weapons.js';
import { damageEnemy, applyStatus, addFloatingText, addRing, addFx, addImpact } from './CombatSystem.js';

export function getHeroDeployCost(state, saveMgr) {
  const def = HERO_DEFS[state.heroId];
  if (!def) return 600;
  const tal = getTalentBonus(saveMgr?.profile, 'her_cost') * 0.12;
  return Math.max(250, Math.round(def.cost * state.mode.costMult * (1 - tal)));
}

export function getHeroGoldLevelCost(state, hero, saveMgr) {
  if (!hero || hero.level >= 20) return Infinity;
  const need = HERO_XP_TABLE[hero.level] - hero.xp;
  const tal = getTalentBonus(saveMgr?.profile, 'her_cost') * 0.12;
  return Math.max(40, Math.round(Math.max(1, need) * ECONOMY.HERO_GOLD_LEVEL_MULT * (1 - tal)));
}

export function rebuildHeroStats(state, hero, saveMgr) {
  const def = HERO_DEFS[hero.defId];
  if (!def) return;
  hero.name = def.name;
  hero.title = def.title;
  hero.role = def.role;
  hero.dmgType = def.dmgType;
  hero.projSpeed = def.projSpeed || 540;
  hero.pierce = def.pierce || 1;
  hero.isHitscan = !!def.isHitscan;
  hero.isChain = !!def.isChain;
  hero.isPulse = !!def.isPulse;
  hero.chainCount = def.chainCount || 0;
  hero.slowFactor = def.slowFactor || 0;
  hero.slowDur = def.slowDur || 2.2;
  hero.burnDps = def.burnDps || 0;
  hero.burnDur = def.burnDur || 3.5;
  hero.splashRadius = def.splashRadius || 0;
  hero.summonType = def.summonType || null;
  hero.summonCd = def.summonCd || 0;
  hero.maxSummons = def.maxSummons || 0;
  hero.waveGold = def.waveGold || 0;
  hero.antiAirBonus = def.antiAirBonus || 0;
  hero.critChance = def.critChance || 0;
  hero.seeStealth = !!def.seeStealth;
  hero.color = def.color;
  hero.accent = def.accent;
  hero.radius = 18;
  hero.auraSpeed = 0; hero.auraDmg = 0; hero.auraDiscount = 0; hero.auraGold = 0; hero.auraAntiJam = false;
  hero.armorPierce = 0; hero.eliteBonus = 0; hero.poisonDps = 0; hero.globalAir = false;
  hero.ignoreImmunity = false; hero.multiShot = 1; hero.pctHpDmg = 0; hero.knockback = 0;
  hero.globalCdBonus = 0; hero.summonPower = 1; hero.summonArmorPierce = 0;

  def.applyLevel(hero, hero.level);

  if (hero.elevated) {
    hero.range *= 1.15;
    hero.dmg *= (1.10 + getTalentBonus(saveMgr?.profile, 'tac_elev') * 0.10);
  }
}

export function deployHero(state, x, y, saveMgr) {
  const check = canPlaceUnit(state, state.heroId, x, y, true);
  if (!check.ok) return { ok: false, reason: check.reason };
  const cost = getHeroDeployCost(state, saveMgr);
  if (state.gold < cost) return { ok: false, reason: `You need ${cost} gold` };
  state.gold -= cost;

  const startLv = 1 + getTalentBonus(saveMgr?.profile, 'her_start');
  const hero = {
    id: state.nextId++,
    defId: state.heroId,
    isHero: true,
    x, y,
    angle: 0,
    level: Math.min(20, startLv),
    xp: startLv > 1 ? HERO_XP_TABLE[startLv - 1] : 0,
    targetMode: 'First',
    invested: cost,
    kills: 0, damage: 0,
    elevated: !!check.elevated,
    cd: 0, summonTimer: 2.5, jamTimer: 0, slowTimer: 0, overclockTimer: 0,
    abCd: {},
    dmgBreakdown: {}
  };
  rebuildHeroStats(state, hero, saveMgr);
  state.hero = hero;
  addRing(state, x, y, 48, hero.accent, 0.45);
  addFx(state, 'ascend', x, y, 44, hero.accent, 1.1);
  state.events.push({ type: 'place', defId: state.heroId, x });
  return { ok: true, hero };
}

export function grantHeroXP(state, amount, saveMgr) {
  const h = state.hero;
  if (!h || h.level >= 20) return false;
  const mult = 1 + getTalentBonus(saveMgr?.profile, 'her_xp') * 0.18;
  h.xp += Math.round(amount * mult);
  let leveled = false;
  while (h.level < 20 && h.xp >= HERO_XP_TABLE[h.level]) {
    h.level++;
    rebuildHeroStats(state, h, saveMgr);
    addRing(state, h.x, h.y, 58, '#ffe169', 0.55);
    addFx(state, 'level', h.x, h.y, 42, '#ffe169', 0.9);
    state.events.push({ type: 'hero_level', level: h.level });
    leveled = true;
  }
  if (leveled) addFloatingText(state, h.x, h.y - 26, `Level ${h.level}`, '#ffe169', 15);
  return leveled;
}

export function buyHeroLevel(state, saveMgr) {
  const h = state.hero;
  if (!h || h.level >= 20) return { ok: false, reason: 'Already level 20' };
  const cost = getHeroGoldLevelCost(state, h, saveMgr);
  if (state.gold < cost) return { ok: false, reason: `You need ${cost} gold` };
  state.gold -= cost;
  h.invested += cost;
  h.level++;
  h.xp = HERO_XP_TABLE[h.level - 1];
  rebuildHeroStats(state, h, saveMgr);
  addRing(state, h.x, h.y, 58, '#ffe169', 0.5);
  addFx(state, 'level', h.x, h.y, 42, '#ffe169', 0.9);
  state.events.push({ type: 'hero_level', level: h.level });
  return { ok: true, level: h.level };
}

export function triggerHeroAbility(state, abilityId, saveMgr) {
  const h = state.hero;
  if (!h) return false;
  const def = HERO_DEFS[h.defId];
  const ab = def?.abilities.find(a => a.id === abilityId);
  if (!ab || h.level < ab.unlockLv) return false;
  if ((h.abCd[ab.id] || 0) > 0) return false;

  const eff = getEffectiveUnitStats(state, h, saveMgr);
  h.abCd[ab.id] = ab.cd * eff.cdMult;
  const pow = (1 + getTalentBonus(saveMgr?.profile, 'her_ab') * 0.15) * (1 + (h.level - 1) * 0.08);
  state.abilitiesUsed++;
  state.events.push({ type: 'ability', id: ab.id });

  const id = ab.id;
  const living = state.enemies.filter(e => !e.dead);

  if (id === 'vance_volley') {
    h.overclockTimer = 6.0;
    for (const t of state.towers) {
      if (Math.hypot(t.x - h.x, t.y - h.y) <= h.range + 40) t.overclockTimer = 6.0;
    }
    addRing(state, h.x, h.y, h.range + 40, '#f5cb3b', 0.55);
  } else if (id === 'vance_barrage') {
    const tgt = strongest(living)[0];
    const x = tgt ? tgt.x : 480, y = tgt ? tgt.y : 300;
    addImpact(state, x, y, 96, 'explosive', '#f28b3b');
    for (const e of living) {
      if (Math.hypot(e.x - x, e.y - y) <= 96) {
        damageEnemy(state, e, 180 * pow, 'explosive', h, { stunDur: 1.8, state }, saveMgr);
      }
    }
  } else if (id === 'vance_ult') {
    state.wardShield = Math.min(state.maxWard + 40, state.wardShield + 16);
    state.globalHasteTimer = 8.0;
    for (const t of state.towers) { t.jamTimer = 0; t.slowTimer = 0; if (h.level >= 20) t.overclockTimer = Math.max(t.overclockTimer, 8.0); }
    addRing(state, 480, 300, 340, '#f5cb3b', 0.7);
  } else if (id === 'lyra_lance') {
    const list = living.slice(0, 8);
    for (const e of list) {
      state.beams.push({ x1: h.x, y1: h.y, x2: e.x, y2: e.y, color: '#aef0ff', width: 3.5, chain: false, life: 0.25 });
      damageEnemy(state, e, 145 * pow, 'cryo', h, { freezeDur: 2.2, brittleBonus: 0.65, ignoreImmunity: true, state }, saveMgr);
    }
  } else if (id === 'lyra_nova') {
    for (const e of living) {
      if (e.chillTimer > 0 || e.freezeTimer > 0 || Math.hypot(e.x - h.x, e.y - h.y) <= h.range + 60) {
        damageEnemy(state, e, 220 * pow, 'cryo', h, { ignoreImmunity: true }, saveMgr);
        addImpact(state, e.x, e.y, 32, 'cryo', '#8ce6ff');
      }
    }
  } else if (id === 'lyra_ult') {
    for (const e of living) {
      applyStatus(e, { freezeDur: 4.5, bossChill: true, brittleBonus: 0.85, state }, saveMgr);
      damageEnemy(state, e, 140 * pow, 'cryo', h, { ignoreImmunity: true }, saveMgr);
    }
    addRing(state, 480, 300, 380, '#8ce6ff', 0.8);
  } else if (id === 'kaelith_flare') {
    addRing(state, h.x, h.y, h.range + 80, '#ff8533', 0.5);
    for (const e of living) {
      if (Math.hypot(e.x - h.x, e.y - h.y) <= h.range + 80) {
        damageEnemy(state, e, 120 * pow, 'thermal', h, { burnDps: 36 * pow, burnDur: 4.5, revealOnHit: true }, saveMgr);
      }
    }
  } else if (id === 'kaelith_meteor') {
    const targets = strongest(living).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const t = targets[i % Math.max(1, targets.length)];
      const x = t ? t.x : 480 + (i - 1) * 140, y = t ? t.y : 300;
      addImpact(state, x, y, 80, 'thermal', '#ff5b38');
      for (const e of living) {
        if (Math.hypot(e.x - x, e.y - y) <= 80) {
          damageEnemy(state, e, 240 * pow, 'thermal', h, { burnDps: 45 * pow }, saveMgr);
        }
      }
      state.pools.push({ x, y, r: 46, type: 'fire', dps: 38 * pow, life: 5.0, ownerRef: h, tick: 0 });
    }
  } else if (id === 'kaelith_ult') {
    for (const e of living) {
      damageEnemy(state, e, 290 * pow, 'thermal', h, { burnDps: 65 * pow, burnDur: 5.5, ignoreImmunity: true }, saveMgr);
    }
    addRing(state, 480, 300, 420, '#ffba42', 0.85);
  } else if (id === 'orin_mint') {
    const gain = Math.round(140 + h.level * 28);
    state.gold += gain; state.goldEarned += gain;
    addFloatingText(state, h.x, h.y - 26, `+${gain}`, '#ffe169', 15);
  } else if (id === 'orin_triage') {
    state.wardShield = Math.min(state.maxWard + 30, state.wardShield + 12);
    if (!state.mode.noHeal) state.lives = Math.min(state.maxLives + 25, state.lives + 3);
    for (const t of state.towers) { t.jamTimer = 0; t.slowTimer = 0; }
    addRing(state, h.x, h.y, 260, '#7ac460', 0.55);
  } else if (id === 'orin_ult') {
    state.globalGoldTimer = 9.0;
    state.globalHasteTimer = Math.max(state.globalHasteTimer, 6.0);
    addRing(state, 480, 300, 340, '#ffe169', 0.75);
  } else if (id === 'tinker_bot') {
    spawnSummon(state, h, 'turret_bot', 99, 1.45 * (1 + h.level * 0.08));
    spawnSummon(state, h, 'turret_bot', 99, 1.45 * (1 + h.level * 0.08));
  } else if (id === 'tinker_over') {
    for (const t of state.towers) {
      if (Math.hypot(t.x - h.x, t.y - h.y) <= h.range + 55) {
        t.overclockTimer = 7.0; t.jamTimer = 0; t.slowTimer = 0;
      }
    }
    addRing(state, h.x, h.y, h.range + 55, '#69f0e0', 0.55);
  } else if (id === 'tinker_ult') {
    spawnSummon(state, h, 'turret_bot', 99, 2.0 * (1 + h.level * 0.09), true);
  } else if (id === 'vespera_mark') {
    for (const e of living) e.revealedTimer = Math.max(e.revealedTimer, 8.0);
    const strong = strongest(living)[0];
    if (strong) {
      applyStatus(strong, { weakenStrong: true, weakenDur: 6.0, revealStealth: true, state }, saveMgr);
      addRing(state, strong.x, strong.y, 44, '#56f0d8', 0.5);
    }
  } else if (id === 'vespera_blink') {
    const top6 = strongest(living).slice(0, 6);
    for (const e of top6) {
      state.beams.push({ x1: h.x, y1: h.y, x2: e.x, y2: e.y, color: '#56f0d8', width: 3, chain: false, life: 0.28 });
      damageEnemy(state, e, 240 * pow, 'arcane', h, { armorPierce: 1.0, ignoreImmunity: true }, saveMgr);
    }
  } else if (id === 'vespera_ult') {
    const strong = strongest(living)[0];
    if (strong) {
      strong.shield = Math.max(0, strong.shield * 0.75);
      damageEnemy(state, strong, 680 * pow, 'arcane', h, { armorPierce: 1.0, ignoreImmunity: true }, saveMgr);
      addRing(state, strong.x, strong.y, 70, '#56f0d8', 0.65);
    }
  } else if (id === 'zephyr_arc') {
    const top10 = strongest(living).slice(0, 10);
    for (const e of top10) {
      state.beams.push({ x1: h.x, y1: h.y, x2: e.x, y2: e.y, color: '#ffe169', width: 3, chain: true, life: 0.3 });
      damageEnemy(state, e, 165 * pow, 'voltaic', h, { shieldMult: 3.0, stunDur: 0.6 }, saveMgr);
    }
  } else if (id === 'zephyr_vortex') {
    for (const e of living) {
      if (e.shield > 0) e.shield *= 0.55;
      applyStatus(e, { slowFactor: 0.62, slowDur: 4.0, knockback: 45, state }, saveMgr);
    }
    addRing(state, 480, 300, 320, '#3ec2f0', 0.6);
  } else if (id === 'zephyr_ult') {
    state.skyStormTimer = 8.0;
    addRing(state, 480, 300, 360, '#ffe169', 0.75);
  } else if (id === 'malakor_haste') {
    state.globalHasteTimer = Math.max(state.globalHasteTimer, 5.0);
    for (const t of state.towers) t.abilityCd = Math.max(0, t.abilityCd - 5);
    for (const k of Object.keys(h.abCd)) if (k !== id) h.abCd[k] = Math.max(0, h.abCd[k] - 5);
    addRing(state, h.x, h.y, 280, '#7cf5e6', 0.6);
  } else if (id === 'malakor_rewind') {
    for (const e of living) applyStatus(e, { knockback: 110, slowFactor: 0.55, slowDur: 3.5, state }, saveMgr);
    addRing(state, 480, 300, 340, '#7cf5e6', 0.6);
  } else if (id === 'malakor_ult') {
    state.chronoFreezeTimer = 5.5;
    addRing(state, 480, 300, 420, '#7cf5e6', 0.85);
  }
  return true;
}

export function updateHero(state, dt, grid, saveMgr) {
  const h = state.hero;
  if (!h) return;
  if (h.signatureFlash > 0) h.signatureFlash = Math.max(0, h.signatureFlash - dt);
  if (h.recoil > 0) h.recoil = Math.max(0, h.recoil - dt * 8);
  if (h.muzzleFlash > 0) h.muzzleFlash = Math.max(0, h.muzzleFlash - dt);
  for (const k of Object.keys(h.abCd)) {
    if (h.abCd[k] > 0) h.abCd[k] = Math.max(0, h.abCd[k] - dt);
  }
  if (h.overclockTimer > 0) h.overclockTimer -= dt;
  if (h.slowTimer > 0) h.slowTimer -= dt;
  if (h.jamTimer > 0) { h.jamTimer -= dt; return; }

  const active = state.waveActive || state.enemies.length > 0;
  if (active && h.summonType && h.maxSummons > 0) {
    h.summonTimer -= dt;
    if (h.summonTimer <= 0) {
      h.summonTimer = h.summonCd;
      spawnSummon(state, h, h.summonType, h.maxSummons, h.summonPower || 1);
    }
  }

  const eff = getEffectiveUnitStats(state, h, saveMgr);
  h.cd -= dt;
  if (h.cd > 0) return;

  const candidates = h.globalAir
    ? state.enemies.filter(e => !e.dead && (e.flying || Math.hypot(e.x - h.x, e.y - h.y) <= eff.range))
    : grid.queryRadius(h.x, h.y, eff.range);

  const tgt = selectTarget(candidates, h, h.targetMode, eff.canStealth, h.globalAir);
  if (!tgt) return;

  h.cd = 1 / Math.max(0.15, eff.rate);
  fireUnitWeapon(state, h, tgt, eff, grid, saveMgr);
  const sig = HERO_DEFS[h.defId].signature;
  if (h.level >= sig.unlockLv && h.shotCount % sig.every === 0) signatureAttack(state, h, tgt, eff, grid, saveMgr);
}

/** The attack every hero learns at level 5 and mixes in between ordinary shots. */
function signatureAttack(state, h, tgt, eff, grid, saveMgr) {
  const { x, y } = tgt, aim = Math.atan2(y - h.y, x - h.x);
  const opts = {
    armorPierce: h.armorPierce, critChance: h.critChance, eliteBonus: h.eliteBonus, antiAirBonus: h.antiAirBonus, shieldMult: h.shieldMult,
    ignoreImmunity: eff.ignoreImm, canStealth: eff.canStealth, burnDps: h.burnDps, burnDur: h.burnDur, state
  };
  const around = (r, mult, extra) => {
    for (const e of grid.queryRadius(x, y, r)) damageEnemy(state, e, eff.dmg * mult, h.dmgType, h, { ...opts, ...extra }, saveMgr);
  };
  h.signatureFlash = 0.35;
  state.events.push({ type: 'signature', heroId: h.defId, x, y });

  if (h.defId === 'vance') {
    strikeLine(state, h.x, h.y, aim, 520, 12, eff.dmg * 2.5, h.dmgType, h, opts, saveMgr, h.accent, 7);
  } else if (h.defId === 'lyra') {
    addImpact(state, x, y, 70, 'cryo', h.accent);
    around(70, 1.5, { freezeDur: 1.0, brittleBonus: h.brittleBonus });
  } else if (h.defId === 'kaelith') {
    const len = eff.range + 60;
    strikeLine(state, h.x, h.y, aim, len, 14, eff.dmg * 1.5, h.dmgType, h, opts, saveMgr, h.accent, 9);
    for (let i = 1; i <= 3 && state.pools.length < 44; i++) {
      state.pools.push({ x: h.x + Math.cos(aim) * len * i / 3.2, y: h.y + Math.sin(aim) * len * i / 3.2, r: 34, type: 'fire', dps: 14 + h.level * 2.4, life: 3, ownerRef: h, tick: 0 });
    }
  } else if (h.defId === 'orin') {
    addFx(state, 'shock', x, y, 60, h.accent, 0.6);
    around(60, 1.5, { stunDur: 0.8 });
    state.gold += 8; state.goldEarned += 8;
    addFloatingText(state, x, y - 14, '+8', '#ffe169', 12);
  } else if (h.defId === 'tinker7') {
    let from = h, cur = tgt;
    const seen = new Set();
    for (let i = 0; i < 5 && cur; i++) {
      seen.add(cur.id);
      state.beams.push({ x1: from.x, y1: from.y, x2: cur.x, y2: cur.y, color: h.accent, width: 4, chain: true, life: 0.2 });
      from = { x: cur.x, y: cur.y };
      damageEnemy(state, cur, eff.dmg * 2, h.dmgType, h, opts, saveMgr);
      cur = grid.queryRadius(from.x, from.y, 130).find(e => !seen.has(e.id) && (!e.stealth || e.revealedTimer > 0 || eff.canStealth));
    }
  } else if (h.defId === 'vespera') {
    for (const e of strongest(state.enemies.filter(n => !n.dead)).slice(0, 3)) {
      state.beams.push({ x1: h.x, y1: h.y, x2: e.x, y2: e.y, color: h.accent, width: 3, chain: false, life: 0.2 });
      damageEnemy(state, e, eff.dmg * 1.5, h.dmgType, h, opts, saveMgr);
    }
  } else if (h.defId === 'zephyr') {
    state.beams.push({ x1: x, y1: 0, x2: x, y2: y, color: h.accent, width: 6, chain: true, life: 0.25 });
    addImpact(state, x, y, 60, 'voltaic', h.accent);
    around(60, 2.5, {});
  } else if (h.defId === 'malakor') {
    addRing(state, h.x, h.y, eff.range, h.accent, 0.5);
    for (const e of grid.queryRadius(h.x, h.y, eff.range)) applyStatus(e, { knockback: 60, state }, saveMgr);
  }
}
