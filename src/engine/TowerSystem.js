// SUNFORGE: BASTION PROTOCOL — Tower Placement, 5-2-0 Crosspaths, 6 Target Modes, Combat, Summons & Abilities

import { ECONOMY } from '../config/balance.js';
import { TOWER_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { getElevatedPadAt, isPointInBounds, isPointInWater, nearestTrackPoint, posAtDist, getActiveLane } from './PathSystem.js';
import { getTalentBonus, getTowerBaseCost, getUpgradeCost, hasRelic } from './GameState.js';
import { damageEnemy, applyStatus, addFloatingText, addRing, addFx, addImpact, addParticles, triggerShake, evaluateSynergies } from './CombatSystem.js';

export const TARGET_MODES = ['First', 'Last', 'Strongest', 'Weakest', 'Closest', 'Priority'];

export const ABILITY_META = {
  volley_surge:   { name: 'Overdrive Volley', icon: '⚡', cd: 28, desc: 'Doubles fire rate of this Marksman for 6s.' },
  carpet_barrage: { name: 'Rolling Barrage',  icon: '💣', cd: 34, desc: 'Shells the lane with 6 explosive bombardments!' },
  frost_nova:     { name: 'Frost Nova',       icon: '❄️', cd: 32, desc: 'Freezes & shatters every enemy in range + chilled foes.' },
  overclock:      { name: 'Overclock Boost',  icon: '🔧', cd: 30, desc: 'Boosts nearby towers +55% fire rate & repairs jams for 7s.' },
  acid_surge:     { name: 'Pandemic Surge',   icon: '☣️', cd: 34, desc: 'Coats all enemies in maximum Poison & Weaken stacks.' },
  rally_call:     { name: 'Rally Call',       icon: '📯', cd: 38, desc: 'Grants +50% global attack speed for 7s!' },
  supply_drop:    { name: 'Tactical Air-Drop',icon: '📦', cd: 36, desc: 'Drops +350 instant Gold straight into reserves.' },
  meteor_shower:  { name: 'Meteor Shower',    icon: '☄️', cd: 36, desc: 'Rains 5 blazing meteors creating fire pools!' },
  chain_surge:    { name: 'Ball Lightning',   icon: '🌩️', cd: 30, desc: 'Smites up to 14 enemies with shield-breaking lightning.' },
  bank_payout:    { name: 'Dividend Payout',  icon: '💰', cd: 42, desc: 'Collects bank profit + pays +1,250 bonus Gold!' },
  shadow_mark:    { name: 'Mark for Death',   icon: '👁️', cd: 26, desc: 'Devastating strike + weakens the strongest enemy (+45% dmg).' },
  aegis_restore:  { name: 'Aegis Restore',    icon: '🛡️', cd: 40, desc: 'Cleanses ALL jams & restores +15 Ward Shield.' },
  summon_titan:   { name: 'Call Colossus',    icon: '🗿', cd: 42, desc: 'Summons a giant Obsidian Colossus marching down the lane!' },
  arrow_rain:     { name: 'Arrow Rain',       icon: '🏹', cd: 32, desc: 'Showers piercing broadheads onto 16 foes across the map.' },
  mine_field:     { name: 'Carpet Minefield', icon: '🧨', cd: 30, desc: 'Scatters 8 explosive mines along the nearest lane.' },
  chrono_freeze:  { name: 'Chrono-Freeze',    icon: '⏳', cd: 48, desc: 'Stops time for non-boss enemies (chills bosses 60%) for 4.5s!' },
  solar_flare:    { name: 'Helios Flare',     icon: '☀️', cd: 34, desc: 'Strips 50% shields globally, reveals Stealth & burns all foes!' },
  seismic_shock:  { name: 'Seismic Shock',    icon: '🌋', cd: 34, desc: 'Earthquake slams all ground foes for heavy dmg, 1.8s stun & weaken!' }
};

export function canPlaceUnit(state, defId, x, y, isHero = false) {
  if (!isPointInBounds(x, y, 24)) return { ok: false, reason: 'Out of bounds' };

  if (!isHero) {
    const def = TOWER_DEFS[defId];
    if (!def) return { ok: false, reason: 'Unknown tower' };
    if (state.mode.noRefinery && defId === 'refinery') return { ok: false, reason: 'Refinery banned in Special Ops' };
    if (state.mode.maxTowers && state.towers.length >= state.mode.maxTowers) {
      return { ok: false, reason: `Tower cap (${state.mode.maxTowers}) reached` };
    }
  } else if (state.hero) {
    return { ok: false, reason: 'Hero already deployed' };
  }

  const rad = isHero ? 18 : (TOWER_DEFS[defId]?.radius || 17);
  const inWater = isPointInWater(state.map, x, y, 6);
  const isLava = !!(state.map.water && state.map.water.lava);
  if (inWater) {
    if (isLava) return { ok: false, reason: 'Cannot build on magma' };
    if (isHero || !TOWER_DEFS[defId]?.canPlaceWater) return { ok: false, reason: 'Water spot (Cryo/Tesla/Refinery)' };
  }

  // Track clearance
  const nearest = nearestTrackPoint(state.geom, x, y);
  if (nearest.d < state.geom.trackWidth * 0.5 + rad * 0.62) {
    return { ok: false, reason: 'Too close to road' };
  }

  // Obstacles
  for (const ob of state.obstacles) {
    if (!ob.cleared && Math.hypot(x - ob.x, y - ob.y) < ob.r + rad * 0.72) {
      return { ok: false, reason: `Clear ${ob.label} first` };
    }
  }

  // Trees
  for (const tr of (state.map.trees || [])) {
    if (Math.hypot(x - tr.x, y - tr.y) < tr.r + rad * 0.6) {
      return { ok: false, reason: 'Blocked by tree' };
    }
  }

  // Existing towers & hero
  for (const t of state.towers) {
    const tr = TOWER_DEFS[t.defId]?.radius || 17;
    if (Math.hypot(x - t.x, y - t.y) < tr + rad - 2) return { ok: false, reason: 'Overlaps tower' };
  }
  if (state.hero && Math.hypot(x - state.hero.x, y - state.hero.y) < 18 + rad - 2) {
    return { ok: false, reason: 'Overlaps Hero' };
  }

  return { ok: true, elevated: !!getElevatedPadAt(state.map, x, y) };
}

export function placeTower(state, defId, x, y, saveMgr) {
  const check = canPlaceUnit(state, defId, x, y, false);
  if (!check.ok) return { ok: false, reason: check.reason };
  const cost = getTowerBaseCost(state, defId, saveMgr);
  if (state.gold < cost) return { ok: false, reason: 'Not enough Gold' };

  state.gold -= cost;
  if (defId === 'marksman' && cost === 0) state.freeMarksmanUsed = true;

  const tower = {
    id: state.nextId++,
    defId,
    x, y,
    angle: 0,
    tiers: [0, 0, 0],
    targetMode: 'First',
    invested: cost,
    kills: 0,
    damage: 0,
    bankBalance: 0,
    elevated: !!check.elevated,
    ascended: 0,
    cd: 0,
    turretTimer: 1.5,
    mineTimer: 1.2,
    summonTimer: 1.5,
    fireRingTimer: 3.0,
    jamTimer: 0,
    slowTimer: 0,
    overclockTimer: 0,
    abilityCd: 0,
    recoil: 0,
    muzzleFlash: 0,
    beamTargetId: 0,
    beamRamp: 0,
    synergies: [],
    dmgBreakdown: {}
  };

  rebuildTowerStats(state, tower, saveMgr);
  state.towers.push(tower);
  evaluateSynergies(state, saveMgr);
  addFx(state, 'dust', x, y + 8, 34, '#fff3d6', 0.5);
  addRing(state, x, y, 36, '#f5cb3b', 0.35);
  state.events.push({ type: 'place', defId, x });
  return { ok: true, tower };
}

export function rebuildTowerStats(state, tower, saveMgr) {
  const def = TOWER_DEFS[tower.defId];
  if (!def) return;
  const p = saveMgr ? saveMgr.profile : null;

  // Reset base properties from definition
  Object.assign(tower, {
    name: def.name, short: def.short, cat: def.cat, radius: def.radius,
    range: def.range, rate: def.rate, dmg: def.dmg, dmgType: def.dmgType,
    pierce: def.pierce || 1, projSpeed: def.projSpeed || 520,
    splashRadius: def.splashRadius || 0,
    multiShot: 1, spread: 0.14,
    ricochet: 0, splitDarts: 0, clusterCount: 0, homing: false,
    isPulse: !!def.isPulse, isHitscan: !!def.isHitscan, isStream: !!def.isStream,
    isBeam: !!def.isBeam, beamRampBonus: 0, isChain: !!def.isChain, chainCount: def.chainCount || 0,
    isEconomy: !!def.isEconomy, waveGold: def.waveGold || 0,
    isBank: false, bankRate: ECONOMY.BANK_BASE_INTEREST, bankCap: ECONOMY.BANK_MAX_VAULT_BASE,
    seeStealth: !!def.seeStealth, revealOnHit: false, revealAura: false, globalStealth: false,
    armorPierce: 0, shieldMult: 0, critChance: def.critChance || 0,
    eliteBonus: 0, antiAirBonus: def.antiAirBonus || 0, antiDisruptor: 1, executeMult: 0,
    ignoreImmunity: false, pctHpDmg: 0,
    slowFactor: def.slowFactor || 0, slowDur: def.slowDur || 0,
    freezeDur: 0, brittleBonus: 0, bossChill: false, globalShatter: false,
    burnDps: def.burnDps || 0, burnDur: def.burnDur || 3.0,
    poisonDps: def.poisonDps || 0, poisonDur: def.poisonDur || 3.5,
    stunDur: 0, weakenDur: 0, weakenStrong: false, knockback: def.knockback || 0,
    poolType: null, poolDur: 0, poolDps: 0, fireRing: false, deathBlast: 0,
    killGoldBonus: 0, transmuteGold: 0, globalGoldMult: 0, mintAura: 0, townTax: 0, sellBonus: 0,
    antiJam: !!def.antiJam, cleanseCd: def.cleanseCd || 3.5, wardPerWave: def.wardPerWave || 0, healPerWave: 0,
    globalAntiJam: false,
    auraSpeed: def.auraSpeed || 0, auraDmg: def.auraDmg || 0, auraRange: def.auraRange || 0,
    auraPierce: 0, auraStealth: false, auraIgnoreImm: false, auraAntiJam: false,
    auraCdMult: 1, auraDiscount: 0, auraGold: 0, brewPower: 0,
    dropMines: !!def.dropMines, mineCd: def.mineCd || 3.5, mineDmg: def.mineDmg || 40,
    maxMines: def.maxMines || 6, mineRadius: 46, trapGold: 0,
    turretCd: def.turretCd || 0, maxTurrets: def.maxTurrets || 0, turretPower: 1, elementalTurrets: false, harvesterBonus: 0,
    summonType: def.summonType || null, summonCd: def.summonCd || 0, maxSummons: def.maxSummons || 0,
    summonPower: 1, summonArmorPierce: 0, summonSlow: false,
    globalAir: false, grantLives: 0, abilityId: null
  });

  // Apply every unlocked tier across all 3 paths in order
  for (let pi = 0; pi < 3; pi++) {
    const cur = tower.tiers[pi] || 0;
    for (let ti = 0; ti < cur; ti++) {
      def.paths[pi].tiers[ti].apply(tower);
    }
  }

  // Global Talents
  if (p) {
    tower.dmg *= (1 + getTalentBonus(p, 'off_edge') * 0.05);
    if (!tower.isBeam && !tower.isPulse && tower.pierce > 0) tower.pierce += getTalentBonus(p, 'off_pierce');
    tower.range *= (1 + getTalentBonus(p, 'sup_range') * 0.05);
    tower.rate *= (1 + getTalentBonus(p, 'tac_speed') * 0.04);
    const bankTal = getTalentBonus(p, 'eco_bank');
    if (tower.isBank && bankTal > 0) {
      tower.bankRate += bankTal * 0.03;
      tower.bankCap = Math.round(tower.bankCap * (1 + bankTal * 0.20));
    }
  }

  // Elevated Pad high-ground bonus
  if (tower.elevated) {
    tower.range *= 1.15;
    tower.dmg *= (1.10 + getTalentBonus(p, 'tac_elev') * 0.10);
  }

  // Sunforge Ascendancy I-III endgame scaling
  const asc = tower.ascended || 0;
  if (asc > 0) {
    tower.dmg *= (1 + 0.40 * asc);
    tower.rate *= (1 + 0.18 * asc);
    tower.range *= (1 + 0.10 * asc);
    tower.armorPierce = Math.max(tower.armorPierce || 0, Math.min(0.9, 0.25 * asc));
    tower.seeStealth = true;
    tower.antiJam = true;
  }
}

export const ASCEND_COSTS = [5500, 9500, 15000];

export function getAscendCost(state, tower, saveMgr) {
  const rank = tower?.ascended || 0;
  if (rank >= 3) return 0;
  const mult = (state.mode.costMult || 1) * (hasRelic(state, 'relic_architect') ? 0.9 : 1);
  return Math.round(ASCEND_COSTS[rank] * mult);
}

export function canAscendTower(state, tower, saveMgr) {
  if (!tower) return { ok: false, cost: 0, nextRank: 0, reason: 'No tower' };
  const rank = tower.ascended || 0;
  if (rank >= 3) return { ok: false, cost: 0, nextRank: 3, reason: 'MAX ASCENDANCY' };
  if (Math.max(...(tower.tiers || [0, 0, 0])) < 5) {
    return { ok: false, cost: 0, nextRank: rank + 1, reason: 'Requires Tier 5' };
  }
  const cost = getAscendCost(state, tower, saveMgr);
  if (state.gold < cost) {
    return { ok: false, cost, nextRank: rank + 1, reason: `Need ${cost}g` };
  }
  return { ok: true, cost, nextRank: rank + 1 };
}

export function ascendTower(state, tower, saveMgr) {
  const check = canAscendTower(state, tower, saveMgr);
  if (!check.ok) return { ok: false, reason: check.reason };
  state.gold -= check.cost;
  tower.invested += check.cost;
  tower.ascended = (tower.ascended || 0) + 1;
  rebuildTowerStats(state, tower, saveMgr);
  evaluateSynergies(state, saveMgr);
  const roman = 'I'.repeat(tower.ascended);
  addRing(state, tower.x, tower.y, 90, '#ffe169', 0.7);
  addFx(state, 'ascend', tower.x, tower.y, 60, '#ffe169', 1.7);
  addParticles(state, tower.x, tower.y, '#ffe169', 14, 130, 3, 'spark');
  addFloatingText(state, tower.x, tower.y - 26, `☀ ASCENDED ${roman}!`, '#ffe169', 15);
  triggerShake(state, 5);
  state.events.push({ type: 'ascend', rank: tower.ascended });
  return { ok: true, rank: tower.ascended, cost: check.cost };
}

export function canUpgradePath(state, tower, pathIdx, saveMgr) {
  const cur = tower.tiers[pathIdx];
  if (cur >= 5) return { ok: false, reason: 'MAX TIER' };

  const activePaths = tower.tiers.filter(v => v > 0).length;
  if (cur === 0 && activePaths >= 2) {
    return { ok: false, reason: 'Locked (2-path max)' };
  }

  const otherHigh = tower.tiers.some((v, idx) => idx !== pathIdx && v >= 3);
  if (cur >= 2 && otherHigh) {
    return { ok: false, reason: 'Crosspath lock (5-2-0)' };
  }

  // Tier 5 global cap (1 default, 2 with Dual Apex License talent)
  if (cur === 4) {
    const cap = getTalentBonus(saveMgr?.profile, 'tac_dual') > 0 ? 2 : ECONOMY.MAX_TIER_5_PER_PATH;
    const existingT5 = state.towers.filter(o => o.defId === tower.defId && o.tiers[pathIdx] >= 5).length;
    if (existingT5 >= cap) return { ok: false, reason: `Apex cap (${cap}) reached` };
  }

  const cost = getUpgradeCost(state, tower, pathIdx, saveMgr);
  if (state.gold < cost) return { ok: false, reason: `Need ${cost}g`, cost };
  return { ok: true, cost };
}

export function upgradeTower(state, tower, pathIdx, saveMgr) {
  const check = canUpgradePath(state, tower, pathIdx, saveMgr);
  if (!check.ok) return { ok: false, reason: check.reason };

  state.gold -= check.cost;
  tower.invested += check.cost;
  tower.tiers[pathIdx]++;
  const prevLivesGrant = tower.grantLives || 0;
  rebuildTowerStats(state, tower, saveMgr);

  if (tower.grantLives > prevLivesGrant && !state.mode.noHeal) {
    const diff = tower.grantLives - prevLivesGrant;
    state.lives = Math.min(state.maxLives + 30, state.lives + diff);
    addFloatingText(state, tower.x, tower.y - 22, `+${diff} LIVES`, '#7ac460', 13);
  }

  evaluateSynergies(state, saveMgr);
  const tier = tower.tiers[pathIdx];
  addRing(state, tower.x, tower.y, 40 + tier * 6, tier === 5 ? '#ffe169' : '#3fd4c2', 0.4);
  // Tier 5 earns the full pillar of light; earlier tiers sparkle in their path's color
  if (tier === 5) { addFx(state, 'ascend', tower.x, tower.y, 46, '#ffd75a', 1.3); triggerShake(state, 4); }
  else addFx(state, 'level', tower.x, tower.y, 26 + tier * 4, ['#ff9a5c', '#6fe0ff', '#b4f26c'][pathIdx], 0.8);
  state.events.push({ type: 'upgrade', tier, defId: tower.defId });
  return { ok: true, cost: check.cost };
}

export function getSellRefund(state, tower, saveMgr) {
  if (!tower) return 0;
  const ratio = Math.min(0.95, ECONOMY.SELL_RATIO + getTalentBonus(saveMgr?.profile, 'eco_sell') * 0.05 + (tower.sellBonus || 0));
  return Math.round((tower.invested || 0) * ratio + (tower.bankBalance || 0));
}

export function sellTower(state, tower, saveMgr) {
  if (state.mode.noSell) return { ok: false, reason: 'Selling disabled in Challenge mode' };
  const refund = getSellRefund(state, tower, saveMgr);
  state.gold += refund;
  state.goldEarned += refund;
  state.towers = state.towers.filter(t => t.id !== tower.id);
  evaluateSynergies(state, saveMgr);
  addFloatingText(state, tower.x, tower.y - 12, `+${refund}g`, '#ffe169', 14);
  addFx(state, 'dust', tower.x, tower.y, 38, '#ffe9b0', 0.55);
  state.events.push({ type: 'sell' });
  return { ok: true, refund };
}

/** Suggests a spot that watches plenty of road, leaves neighbours room and favours free high ground. */
export function findSmartPlacementSpot(state, defId, isHero = false) {
  if (!state || !state.map) return { x: 480, y: 300 };
  const def = isHero ? HERO_DEFS[defId] : TOWER_DEFS[defId];
  const reach = Math.min(190, def?.range || 130); // beyond this every spot sees the whole map
  const road = [];
  for (const lane of state.geom.lanes) for (let d = 0; d <= lane.total; d += 26) road.push(posAtDist(state.geom, lane.laneIdx, d));
  const crew = state.hero ? [...state.towers, state.hero] : state.towers;
  let best = null, bestScore = -Infinity;
  const consider = (x, y, bonus) => {
    let score = bonus - Math.hypot(x - 480, y - 300) * 0.004;
    for (const p of road) if (Math.hypot(p.x - x, p.y - y) <= reach) score++;
    if (defId === 'refinery') score = -score; // an income tower should not take a firing position
    for (const u of crew) { const d = Math.hypot(u.x - x, u.y - y); if (d < 54) score -= (54 - d) * 0.4; }
    if (score > bestScore && canPlaceUnit(state, defId, x, y, isHero).ok) { bestScore = score; best = { x, y }; }
  };
  for (const p of (state.map.elevatedPads || [])) consider(p.x, p.y, 6);
  for (let y = 48; y <= 552; y += 24) for (let x = 48; x <= 912; x += 24) consider(x, y, 0);
  return best || { x: 480, y: 300 };
}

export function collectBank(state, tower) {
  if (!tower || !tower.isBank || (tower.bankBalance || 0) <= 0) return 0;
  const amt = Math.round(tower.bankBalance);
  tower.bankBalance = 0;
  state.gold += amt;
  state.goldEarned += amt;
  if (state.gold > state.peakGold) state.peakGold = state.gold;
  addFloatingText(state, tower.x, tower.y - 22, `BANK +${amt}g`, '#ffe169', 15);
  state.events.push({ type: 'gold' });
  return amt;
}

export function clearObstacle(state, obsId, saveMgr) {
  const ob = state.obstacles.find(o => o.id === obsId && !o.cleared);
  if (!ob) return { ok: false, reason: 'Already cleared' };
  const cost = Math.round(ob.cost * (getTalentBonus(saveMgr?.profile, 'eco_clear') > 0 ? 0.60 : 1.0));
  if (state.gold < cost) return { ok: false, reason: `Need ${cost}g` };
  state.gold -= cost;
  ob.cleared = true;
  state.obstaclesCleared++;
  const salvage = ob.salvageGold || 0;
  if (salvage > 0) {
    state.gold += salvage;
    state.goldEarned += salvage;
    addFloatingText(state, ob.x, ob.y - 10, `CLEARED +${salvage}g salvage`, '#ffe169', 12);
  }
  addImpact(state, ob.x, ob.y, ob.r * 2.3, 'explosive', '#f28b3b');
  state.events.push({ type: 'explosion', x: ob.x });
  return { ok: true, cost, salvage };
}

export function getEffectiveUnitStats(state, unit, saveMgr) {
  let speedMult = 1.0;
  let dmgMult = 1.0;
  let rangeBonus = 0;
  let pierceBonus = 0;
  let canStealth = !!unit.seeStealth;
  let ignoreImm = !!unit.ignoreImmunity;
  let antiJam = !!unit.antiJam;
  let jamMult = 1.0;
  let cdMult = 1 - getTalentBonus(saveMgr?.profile, 'sup_cd') * 0.08;

  if (state.globalHasteTimer > 0) speedMult += 0.50;
  if (state.sunBellTimer > 0) { speedMult += 0.20; canStealth = true; }
  if (unit.overclockTimer > 0) { speedMult += 0.55; antiJam = true; }

  for (const o of state.towers) {
    if (o.globalStealth) canStealth = true;
    if (o.globalAntiJam) antiJam = true;
    if (o.id === unit.id) continue;
    const dist = Math.hypot(o.x - unit.x, o.y - unit.y);
    if (dist <= o.range) {
      if (o.auraSpeed) speedMult += o.auraSpeed;
      if (o.auraDmg) dmgMult += o.auraDmg;
      if (o.auraRange) rangeBonus = Math.max(rangeBonus, o.auraRange);
      if (o.auraPierce) pierceBonus = Math.max(pierceBonus, o.auraPierce);
      if (o.auraStealth || o.revealAura) canStealth = true;
      if (o.auraIgnoreImm) ignoreImm = true;
      if (o.auraAntiJam) jamMult = Math.min(jamMult, 0.5);
      if (o.auraCdMult && o.auraCdMult < 1) cdMult *= o.auraCdMult;
    }
  }

  if (state.hero && (!unit.isHero)) {
    const h = state.hero;
    const dist = Math.hypot(h.x - unit.x, h.y - unit.y);
    if (dist <= h.range) {
      if (h.auraSpeed) speedMult += h.auraSpeed;
      if (h.auraDmg) dmgMult += h.auraDmg;
      if (h.auraAntiJam) jamMult = Math.min(jamMult, 0.5);
      if (getTalentBonus(saveMgr?.profile, 'her_aura') > 0) speedMult += 0.08;
    }
    if (h.globalCdBonus) cdMult *= (1 - h.globalCdBonus);
  }

  // Synergies modifying fire rate
  if (unit.synergies?.includes('aerial_supremacy')) speedMult += 0.18;

  // Bastion Relics
  if (hasRelic(state, 'relic_highground')) {
    rangeBonus += (unit.range || 0) * 0.12;
    speedMult += 0.10;
  }
  if (hasRelic(state, 'relic_haste')) cdMult *= 0.82;
  if (hasRelic(state, 'relic_crit') && unit.tiers && Math.max(...unit.tiers) >= 3) canStealth = true;

  // Sniper T5 Sun-Fury Defender reactive acceleration as Core takes damage or foes approach exit
  if (unit.defId === 'sniper' && unit.tiers?.[2] >= 5) {
    const lostPct = 1 - (state.lives / Math.max(1, state.maxLives));
    speedMult += lostPct * 1.2 + (state.enemies.some(e => !e.dead && e.progress > 0.65) ? 0.35 : 0);
  }

  if (unit.slowTimer > 0) speedMult *= 0.58;

  return {
    rate: (unit.rate || 0) * speedMult,
    dmg: (unit.dmg || 0) * dmgMult,
    range: (unit.range || 0) + rangeBonus,
    pierce: (unit.pierce || 1) + pierceBonus,
    canStealth, ignoreImm, antiJam, jamMult,
    cdMult: Math.max(0.45, cdMult)
  };
}

export function selectTarget(candidates, unit, mode, canStealth, globalAir = false) {
  let valid = [];
  for (let i = 0; i < candidates.length; i++) {
    const e = candidates[i];
    if (e.dead) continue;
    if (e.stealth && e.revealedTimer <= 0 && !canStealth) continue;
    valid.push(e);
  }
  if (!valid.length && !globalAir) return null;
  if (!valid.length) return null;

  if (mode === 'Last') {
    return valid.reduce((a, b) => (b.progress < a.progress ? b : a));
  }
  if (mode === 'Strongest') {
    return valid.reduce((a, b) => ((b.hp + b.shield) > (a.hp + a.shield) ? b : a));
  }
  if (mode === 'Weakest') {
    return valid.reduce((a, b) => ((b.hp + b.shield) < (a.hp + a.shield) ? b : a));
  }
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
  // Default: 'First'
  return valid.reduce((a, b) => (b.progress > a.progress ? b : a));
}

export function fireUnitWeapon(state, unit, target, eff, grid, saveMgr) {
  const opts = {
    armorPierce: unit.armorPierce,
    shieldMult: unit.shieldMult,
    critChance: unit.critChance,
    eliteBonus: unit.eliteBonus,
    antiAirBonus: unit.antiAirBonus,
    antiDisruptor: unit.antiDisruptor,
    executeMult: unit.executeMult,
    ignoreImmunity: eff.ignoreImm,
    pctHpDmg: unit.pctHpDmg,
    slowFactor: unit.slowFactor,
    slowDur: unit.slowDur,
    freezeDur: unit.freezeDur,
    brittleBonus: unit.brittleBonus,
    bossChill: unit.bossChill,
    burnDps: unit.burnDps,
    burnDur: unit.burnDur,
    poisonDps: unit.poisonDps,
    poisonDur: unit.poisonDur,
    stunDur: unit.stunDur,
    weakenDur: unit.weakenDur,
    weakenStrong: unit.weakenStrong,
    knockback: unit.knockback,
    revealOnHit: unit.revealOnHit || eff.canStealth,
    transmuteGold: unit.transmuteGold,
    state
  };

  unit.angle = Math.atan2(target.y - unit.y, target.x - unit.x);
  unit.recoil = 1.0;
  unit.muzzleFlash = 0.09;

  // 1. PULSE AURA (Cryomancer, Chronomancer, Medic Cleanse Nova, Malakor, Warden)
  if (unit.isPulse) {
    const near = grid.queryRadius(unit.x, unit.y, eff.range);
    addRing(state, unit.x, unit.y, eff.range, unit.dmgType === 'cryo' ? '#8ce6ff' : (unit.defId === 'warden' ? '#f5b82e' : '#62f5df'), 0.28);
    if (unit.defId === 'warden') triggerShake(state, 2.5);
    let hits = 0;
    for (const e of near) {
      if (e.dead) continue;
      if (e.stealth && e.revealedTimer <= 0 && !eff.canStealth) continue;
      damageEnemy(state, e, eff.dmg, unit.dmgType, unit, opts, saveMgr);
      if (++hits >= eff.pierce) break;
    }
    state.events.push({ type: 'shoot', cat: unit.dmgType, x: unit.x });
    return;
  }

  // 2. CHAIN LIGHTNING (Tesla, Zephyr, Tinker-7 Lv12+)
  if (unit.isChain) {
    const primaryCount = Math.max(1, unit.multiShot || 1);
    const pool = grid.queryRadius(unit.x, unit.y, eff.range);
    const used = new Set();
    const extraJumps = hasRelic(state, 'relic_voltaic') ? 2 : 0;
    for (let p = 0; p < primaryCount; p++) {
      let cur = p === 0 ? target : pool.find(e => !e.dead && !used.has(e.id));
      if (!cur) break;
      let prevX = unit.x;
      let prevY = unit.y;
      const jumps = Math.max(2, (unit.chainCount || 4) + extraJumps);
      for (let j = 0; j < jumps; j++) {
        if (!cur || cur.dead) break;
        used.add(cur.id);
        state.beams.push({ x1: prevX, y1: prevY, x2: cur.x, y2: cur.y, color: '#ffe169', width: j === 0 ? 3 : 2, chain: true, life: 0.14 });
        damageEnemy(state, cur, eff.dmg * Math.pow(0.92, j), unit.dmgType, unit, opts, saveMgr);
        prevX = cur.x;
        prevY = cur.y;
        const nexts = grid.queryRadius(cur.x, cur.y, 120);
        cur = nexts.find(n => !n.dead && !used.has(n.id));
      }
    }
    state.events.push({ type: 'shoot', cat: 'voltaic', x: unit.x });
    return;
  }

  // 3. ESCALATING SOLAR / MAGMA BEAM (Sunweaver, Pyromancer Magma Lance)
  if (unit.isBeam) {
    const beamCount = Math.max(1, unit.multiShot || 1);
    const pool = grid.queryRadius(unit.x, unit.y, eff.range).filter(e => !e.dead && (!e.stealth || e.revealedTimer <= 0 || eff.canStealth));
    const chosen = [target];
    for (const e of pool) {
      if (chosen.length >= beamCount) break;
      if (e.id !== target.id) chosen.push(e);
    }
    if (unit.beamTargetId === target.id) {
      unit.beamRamp = Math.min(2.0, (unit.beamRamp || 0) + 0.22 + (unit.beamRampBonus || 0) * 0.15);
    } else {
      unit.beamTargetId = target.id;
      unit.beamRamp = 0.15;
    }
    const rampMult = 1 + unit.beamRamp;
    const beamColor = unit.defId === 'sunweaver' ? '#ffe066' : '#ff7b3b';
    for (const tgt of chosen) {
      state.beams.push({
        x1: unit.x, y1: unit.y, x2: tgt.x, y2: tgt.y,
        color: beamColor, width: 3 + unit.beamRamp * 2.2, glow: true, chain: false, life: 0.16
      });
      if (unit.splashRadius > 0) {
        addRing(state, tgt.x, tgt.y, unit.splashRadius, beamColor, 0.2);
        for (const e of grid.queryRadius(tgt.x, tgt.y, unit.splashRadius)) {
          damageEnemy(state, e, eff.dmg * rampMult, unit.dmgType, unit, opts, saveMgr);
        }
      } else {
        damageEnemy(state, tgt, eff.dmg * rampMult, unit.dmgType, unit, opts, saveMgr);
      }
      addParticles(state, tgt.x, tgt.y, beamColor, 2, 48, 2.5);
    }
    state.events.push({ type: 'shoot', cat: unit.dmgType, x: unit.x });
    return;
  }

  // 4. HITSCAN / SNIPER / ASSASSIN
  if (unit.isHitscan) {
    state.beams.push({
      x1: unit.x, y1: unit.y, x2: target.x, y2: target.y,
      color: unit.dmgType === 'thermal' ? '#ff7b3b' : (unit.defId === 'assassin' || unit.defId === 'vespera' ? '#56f0d8' : '#ffe169'),
      width: 2.2, chain: false, life: 0.13
    });
    if (unit.splashRadius > 0) {
      addImpact(state, target.x, target.y, unit.splashRadius, unit.dmgType, '#f28b3b');
      for (const e of grid.queryRadius(target.x, target.y, unit.splashRadius)) {
        damageEnemy(state, e, eff.dmg, unit.dmgType, unit, opts, saveMgr);
      }
    } else {
      damageEnemy(state, target, eff.dmg, unit.dmgType, unit, opts, saveMgr);
    }
    // Ricochet hitscan (Sniper Path 2)
    if (unit.ricochet > 0) {
      let cur = target;
      const seen = new Set([target.id]);
      for (let r = 0; r < unit.ricochet; r++) {
        const next = grid.queryRadius(cur.x, cur.y, 145).find(e => !e.dead && !seen.has(e.id));
        if (!next) break;
        seen.add(next.id);
        state.beams.push({ x1: cur.x, y1: cur.y, x2: next.x, y2: next.y, color: '#f5cb3b', width: 2, chain: false, life: 0.11 });
        damageEnemy(state, next, eff.dmg * 0.78, unit.dmgType, unit, opts, saveMgr);
        cur = next;
      }
    }
    state.events.push({ type: 'shoot', cat: unit.dmgType, x: unit.x });
    return;
  }

  // 5. TRUE FLAME STREAM PLUMES (Pyromancer)
  if (unit.isStream) {
    const count = Math.max(2, (unit.multiShot || 1) + 1);
    const baseAngle = Math.atan2(target.y - unit.y, target.x - unit.x);
    const spread = Math.max(0.20, unit.spread || 0.22);
    const spd = 280;
    for (let s = 0; s < count; s++) {
      const offset = (s - (count - 1) / 2) * spread + (Math.random() - 0.5) * 0.08;
      const ang = baseAngle + offset;
      const life = Math.max(0.38, eff.range / spd);
      state.projectiles.push({
        id: state.nextId++,
        ownerId: unit.id,
        ownerRef: unit,
        isFlamePuff: true,
        x: unit.x + Math.cos(ang) * 16,
        y: unit.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        speed: spd,
        dmg: eff.dmg,
        dmgType: unit.dmgType,
        pierceLeft: Math.max(3, eff.pierce),
        hitIds: new Set(),
        splashRadius: unit.splashRadius || 0,
        clusterCount: 0, ricochetLeft: 0, splitDarts: 0,
        poolType: unit.poolType || null, poolDur: unit.poolDur || 0, poolDps: unit.poolDps || 0,
        color: '#ff8533',
        life, maxLife: life,
        r: 7,
        opts
      });
    }
    state.events.push({ type: 'shoot', cat: 'thermal', x: unit.x });
    return;
  }

  // 6. PROJECTILES (single, multiShot, spread, splash, clusters, homing, pools)
  const count = Math.max(1, unit.multiShot || 1);
  const baseAngle = Math.atan2(target.y - unit.y, target.x - unit.x);
  const spread = unit.spread || 0.14;
  const artBonus = (unit.defId === 'artillery' && unit.synergies?.includes('seismic_artillery')) ? 1.18 : 1.0;
  for (let s = 0; s < count; s++) {
    const offset = count === 1 ? 0 : (s - (count - 1) / 2) * spread;
    const ang = baseAngle + offset;
    const spd = unit.projSpeed || 520;
    state.projectiles.push({
      id: state.nextId++,
      ownerId: unit.id,
      ownerRef: unit,
      x: unit.x + Math.cos(ang) * 14,
      y: unit.y + Math.sin(ang) * 14,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      speed: spd,
      targetId: unit.homing ? target.id : 0,
      homing: !!unit.homing,
      dmg: eff.dmg,
      dmgType: unit.dmgType,
      pierceLeft: eff.pierce,
      hitIds: new Set(),
      splashRadius: Math.round((unit.splashRadius || 0) * artBonus),
      clusterCount: unit.clusterCount || 0,
      ricochetLeft: unit.ricochet || 0,
      splitDarts: unit.splitDarts || 0,
      poolType: unit.poolType || null,
      poolDur: unit.poolDur || 0,
      poolDps: unit.poolDps || 0,
      color: unit.dmgType === 'thermal' ? '#ff8533' : unit.dmgType === 'cryo' ? '#7ce8ff' : unit.dmgType === 'explosive' ? '#f2a13b' : unit.dmgType === 'arcane' ? '#69f0c8' : '#f7e6a8',
      life: Math.max(0.8, eff.range / spd + 0.4),
      r: unit.splashRadius >= 40 ? 7 : 4.5,
      opts
    });
  }
  state.events.push({ type: 'shoot', cat: unit.dmgType, x: unit.x });
}

export function spawnMineOnLane(state, owner, dmg, radius = 46, maxMines = 10, trapGold = 0, reveal = false) {
  const activeCount = state.mines.filter(m => m.ownerId === owner.id).length;
  if (activeCount >= maxMines) return;
  const near = nearestTrackPoint(state.geom, owner.x, owner.y, getActiveLane(state));
  const jitter = (Math.random() - 0.5) * 28;
  state.mines.push({
    id: state.nextId++,
    x: near.x + jitter,
    y: near.y + (Math.random() - 0.5) * 16,
    r: 14,
    blastRadius: radius,
    dmg: Math.round(dmg * (hasRelic(state, 'relic_summon') ? 1.35 : 1.0)),
    dmgType: owner.poisonDps > 0 ? 'arcane' : 'explosive',
    charges: 1,
    ownerId: owner.id,
    ownerRef: owner,
    trapGold,
    revealStealth: reveal || !!owner.seeStealth,
    armorPierce: owner.armorPierce || 0,
    slowFactor: owner.slowFactor || 0,
    slowDur: owner.slowDur || 0,
    poisonDps: owner.poisonDps || 0,
    stunDur: owner.stunDur || 0,
    weakenDur: owner.weakenDur || 0,
    eliteBonus: owner.eliteBonus || 0,
    color: owner.poisonDps > 0 ? '#a8f05b' : '#f07b32'
  });
}

export function spawnSummon(state, owner, type, maxCount, power = 1, isTitan = false) {
  const cur = state.summons.filter(s => s.ownerId === owner.id && !s.isTitan);
  if (!isTitan && cur.length >= maxCount) return;
  const near = nearestTrackPoint(state.geom, owner.x, owner.y, getActiveLane(state));
  state.summons.push({
    id: state.nextId++,
    ownerId: owner.id,
    ownerRef: owner,
    type,
    isTitan,
    x: near.x + (Math.random() - 0.5) * 32,
    y: near.y + (Math.random() - 0.5) * 32,
    angle: 0,
    dmg: Math.round((isTitan ? 130 : (type === 'drake' ? 28 : (type === 'hawk' ? 24 : 20))) * power * (hasRelic(state, 'relic_summon') ? 1.35 : 1.0)),
    dmgType: type === 'drake' ? 'thermal' : (type === 'turret_bot' ? 'voltaic' : (type === 'golem' ? 'arcane' : 'kinetic')),
    range: isTitan ? 145 : (type === 'drake' || type === 'hawk' ? 140 : 112),
    rate: isTitan ? 1.5 : (type === 'turret_bot' ? 1.85 : 1.15),
    cd: 0.2,
    life: isTitan ? 18 : 22,
    maxLife: isTitan ? 18 : 22,
    flying: type === 'drake' || type === 'hawk',
    armorPierce: owner.summonArmorPierce || 0,
    slowFactor: owner.summonSlow ? 0.35 : 0,
    burnDps: owner.burnDps || 0,
    shieldMult: owner.shieldMult || 1,
    color: isTitan ? '#f2b830' : (type === 'drake' ? '#ff7043' : (type === 'hawk' ? '#c9f25c' : (type === 'golem' ? '#56e0cf' : '#ffe169')))
  });
}

export function triggerTowerAbility(state, tower, saveMgr) {
  if (!tower || !tower.abilityId || tower.abilityCd > 0) return false;
  const meta = ABILITY_META[tower.abilityId];
  if (!meta) return false;
  const eff = getEffectiveUnitStats(state, tower, saveMgr);
  tower.abilityCd = meta.cd * eff.cdMult;
  state.abilitiesUsed++;
  state.events.push({ type: 'ability', id: tower.abilityId });

  const id = tower.abilityId;
  const present = [...state.enemies]; // a blast strikes each enemy once: layers it sets free are not hit a second time
  if (id === 'volley_surge' || id === 'overclock') {
    tower.overclockTimer = 6.5;
    if (id === 'overclock') {
      for (const o of state.towers) {
        if (Math.hypot(o.x - tower.x, o.y - tower.y) <= tower.range + 40) {
          o.overclockTimer = 7.0;
          o.jamTimer = 0; o.slowTimer = 0;
        }
      }
    }
    addRing(state, tower.x, tower.y, 110, '#ffe169', 0.5);
  } else if (id === 'carpet_barrage' || id === 'meteor_shower') {
    const targets = state.enemies.filter(e => !e.dead).slice(0, 6);
    const count = id === 'carpet_barrage' ? 6 : 5;
    for (let i = 0; i < count; i++) {
      const t = targets[i % Math.max(1, targets.length)];
      const x = t ? t.x : tower.x + (Math.random() - 0.5) * 180;
      const y = t ? t.y : tower.y + (Math.random() - 0.5) * 120;
      addImpact(state, x, y, 72, id === 'carpet_barrage' ? 'explosive' : 'thermal', '#ff7043');
      for (const e of [...state.enemies]) {
        if (!e.dead && Math.hypot(e.x - x, e.y - y) <= 72) {
          damageEnemy(state, e, id === 'carpet_barrage' ? 220 : 185, id === 'carpet_barrage' ? 'explosive' : 'thermal', tower, { burnDps: 30, stunDur: 0.7 }, saveMgr);
        }
      }
      if (id === 'meteor_shower') {
        state.pools.push({ x, y, r: 44, type: 'fire', dps: 48, life: 4.5, ownerRef: tower, tick: 0 });
      }
    }
  } else if (id === 'frost_nova') {
    addRing(state, tower.x, tower.y, eff.range * 1.4, '#8ce6ff', 0.6);
    addImpact(state, tower.x, tower.y, eff.range, 'cryo', '#8ce6ff');
    for (const e of present) {
      if (e.dead) continue;
      if (Math.hypot(e.x - tower.x, e.y - tower.y) <= eff.range * 1.4 || e.chillTimer > 0) {
        applyStatus(e, { freezeDur: 3.0, brittleBonus: 0.6, state }, saveMgr);
        damageEnemy(state, e, 160, 'cryo', tower, { ignoreImmunity: true }, saveMgr);
      }
    }
  } else if (id === 'acid_surge') {
    for (const e of present) {
      if (e.dead) continue;
      applyStatus(e, { poisonDps: 55, poisonDur: 6.0, weakenStrong: true, weakenDur: 5.0, state }, saveMgr);
      damageEnemy(state, e, 95, 'arcane', tower, { armorPierce: 1.0 }, saveMgr);
    }
    addRing(state, 480, 300, 320, '#a8f05b', 0.6);
  } else if (id === 'rally_call') {
    state.globalHasteTimer = 7.0;
    addRing(state, tower.x, tower.y, 260, '#f2b830', 0.65);
  } else if (id === 'supply_drop') {
    state.gold += 350; state.goldEarned += 350;
    addFloatingText(state, tower.x, tower.y - 22, '+350g AIR-DROP', '#ffe169', 15);
  } else if (id === 'bank_payout') {
    const collected = collectBank(state, tower);
    state.gold += 1250; state.goldEarned += 1250;
    addFloatingText(state, tower.x, tower.y - 36, `+${1250 + collected}g DIVIDEND`, '#ffe169', 15);
  } else if (id === 'chain_surge') {
    const list = [...state.enemies].filter(e => !e.dead).sort((a, b) => (b.hp + b.shield) - (a.hp + a.shield)).slice(0, 14);
    for (const e of list) {
      state.beams.push({ x1: tower.x, y1: tower.y, x2: e.x, y2: e.y, color: '#ffe169', width: 3.5, chain: true, life: 0.35 });
      damageEnemy(state, e, 280, 'voltaic', tower, { shieldMult: 3.5, stunDur: 0.8 }, saveMgr);
    }
  } else if (id === 'shadow_mark') {
    const strong = [...state.enemies].filter(e => !e.dead).sort((a, b) => (b.hp + b.shield) - (a.hp + a.shield))[0];
    if (strong) {
      applyStatus(strong, { weakenStrong: true, weakenDur: 6.0, revealStealth: true, state }, saveMgr);
      damageEnemy(state, strong, 720, 'kinetic', tower, { armorPierce: 1.0, ignoreImmunity: true }, saveMgr);
      state.beams.push({ x1: tower.x, y1: tower.y, x2: strong.x, y2: strong.y, color: '#e85d75', width: 4, chain: false, life: 0.3 });
    }
  } else if (id === 'aegis_restore') {
    state.wardShield = Math.min(state.maxWard + 30, state.wardShield + 15);
    for (const t of state.towers) { t.jamTimer = 0; t.slowTimer = 0; }
    addRing(state, tower.x, tower.y, 260, '#5ad1f5', 0.6);
  } else if (id === 'summon_titan') {
    spawnSummon(state, tower, 'golem', 99, 2.2, true);
  } else if (id === 'arrow_rain') {
    const list = state.enemies.filter(e => !e.dead).slice(0, 16);
    for (const e of list) {
      damageEnemy(state, e, 165, 'kinetic', tower, { antiAirBonus: 1.0, revealOnHit: true }, saveMgr);
      addRing(state, e.x, e.y, 24, '#c9f25c', 0.25);
    }
  } else if (id === 'mine_field') {
    for (let i = 0; i < 8; i++) spawnMineOnLane(state, tower, tower.mineDmg * 1.35, 58, 28, tower.trapGold, true);
  } else if (id === 'chrono_freeze') {
    state.chronoFreezeTimer = 4.5;
    if (state.towers.some(t => t.defId === 'medic')) state.chronoMedicTriggered = true;
    addRing(state, tower.x, tower.y, 320, '#75f2e6', 0.7);
  } else if (id === 'solar_flare') {
    for (const e of present) {
      if (e.dead) continue;
      if (e.shield > 0) e.shield *= 0.5;
      e.revealedTimer = Math.max(e.revealedTimer, 10.0);
      damageEnemy(state, e, 240, 'thermal', tower, { burnDps: 45, burnDur: 5.0, ignoreImmunity: true }, saveMgr);
    }
    addRing(state, 480, 300, 420, '#ffe066', 0.7);
    triggerShake(state, 5);
  } else if (id === 'seismic_shock') {
    for (const e of present) {
      if (e.dead || e.flying) continue;
      damageEnemy(state, e, 260, 'explosive', tower, { stunDur: 1.8, weakenDur: 5.0, armorPierce: 1.0, state }, saveMgr);
    }
    addRing(state, 480, 300, 380, '#f5b82e', 0.65);
    triggerShake(state, 6);
  }
  return true;
}

export function updateTowers(state, dt, grid, saveMgr) {
  for (const t of state.towers) {
    if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 8);
    if (t.muzzleFlash > 0) t.muzzleFlash = Math.max(0, t.muzzleFlash - dt);
    if (t.abilityCd > 0) t.abilityCd = Math.max(0, t.abilityCd - dt);
    if (t.overclockTimer > 0) t.overclockTimer -= dt;
    if (t.slowTimer > 0) t.slowTimer -= dt;
    if (t.jamTimer > 0) { t.jamTimer -= dt; continue; }

    // Medic cleanses nearby jammed towers!
    if (t.antiJam) {
      t.cleanseTimer = (t.cleanseTimer || 0) - dt;
      if (t.cleanseTimer <= 0) {
        t.cleanseTimer = t.cleanseCd;
        for (const o of state.towers) {
          if (Math.hypot(o.x - t.x, o.y - t.y) <= t.range) {
            if (o.jamTimer > 0 || o.slowTimer > 0) {
              o.jamTimer = 0; o.slowTimer = 0;
              addRing(state, o.x, o.y, 24, '#62f5df', 0.25);
            }
          }
        }
      }
    }

    // Automated turret & summon builders (only while wave active or enemies present)
    const active = state.waveActive || state.enemies.length > 0;
    if (active && t.maxTurrets > 0 && t.turretCd > 0) {
      t.turretTimer -= dt;
      if (t.turretTimer <= 0) {
        t.turretTimer = t.turretCd * (t.synergies?.includes('automated_logistics') ? 0.80 : 1.0);
        const types = t.elementalTurrets ? ['turret_bot', 'drake', 'golem'] : ['turret_bot'];
        spawnSummon(state, t, types[Math.floor(Math.random() * types.length)], t.maxTurrets, t.turretPower || 1);
      }
    }
    if (active && t.summonType && t.maxSummons > 0 && t.summonCd > 0) {
      t.summonTimer -= dt;
      if (t.summonTimer <= 0) {
        t.summonTimer = t.summonCd;
        spawnSummon(state, t, t.summonType, t.maxSummons, t.summonPower || 1);
      }
    }
    if (active && t.dropMines && t.mineCd > 0) {
      t.mineTimer -= dt;
      if (t.mineTimer <= 0) {
        t.mineTimer = t.mineCd;
        spawnMineOnLane(state, t, t.mineDmg, t.mineRadius || 46, t.maxMines || 8, t.trapGold || 0);
      }
    }
    if (active && t.fireRing) {
      t.fireRingTimer -= dt;
      if (t.fireRingTimer <= 0) {
        t.fireRingTimer = 3.0;
        addRing(state, t.x, t.y, t.range, '#ff7043', 0.45);
        for (const e of grid.queryRadius(t.x, t.y, t.range)) {
          damageEnemy(state, e, t.dmg * 2.5, 'thermal', t, { burnDps: t.burnDps }, saveMgr);
        }
      }
    }

    if (t.rate <= 0) continue; // Pure aura/economy tower
    const eff = getEffectiveUnitStats(state, t, saveMgr);
    t.cd -= dt;
    if (t.cd > 0) continue;

    const candidates = t.globalAir
      ? state.enemies.filter(e => !e.dead && (e.flying || Math.hypot(e.x - t.x, e.y - t.y) <= eff.range))
      : grid.queryRadius(t.x, t.y, eff.range);

    const target = selectTarget(candidates, t, t.targetMode, eff.canStealth, t.globalAir);
    if (!target) continue;

    t.cd = 1 / Math.max(0.1, eff.rate);
    fireUnitWeapon(state, t, target, eff, grid, saveMgr);
  }
}

export function updateProjectiles(state, dt, grid, saveMgr) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) { state.projectiles.splice(i, 1); continue; }
    if (p.isFlamePuff) {
      const prog = 1 - p.life / Math.max(0.05, p.maxLife || 0.5);
      p.r = 7 + prog * 15;
    }

    if (p.homing && p.targetId) {
      const tgt = state.enemies.find(e => e.id === p.targetId && !e.dead);
      if (tgt) {
        const want = Math.atan2(tgt.y - p.y, tgt.x - p.x);
        p.vx = Math.cos(want) * p.speed;
        p.vy = Math.sin(want) * p.speed;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const near = grid.queryRadius(p.x, p.y, p.r + 14);
    for (const e of near) {
      if (e.dead || p.hitIds.has(e.id)) continue;
      if (e.stealth && e.revealedTimer <= 0 && !p.opts.revealOnHit) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) > e.radius + p.r + 4) continue;

      p.hitIds.add(e.id);
      if (p.splashRadius > 0) {
        addImpact(state, p.x, p.y, p.splashRadius, p.dmgType, p.color, p.opts?.poisonDps > 0);
        for (const o of grid.queryRadius(p.x, p.y, p.splashRadius)) {
          if (!o.dead) damageEnemy(state, o, p.dmg, p.dmgType, p.ownerRef, p.opts, saveMgr);
        }
      } else {
        damageEnemy(state, e, p.dmg, p.dmgType, p.ownerRef, p.opts, saveMgr);
        if (state.particles.length < 100) addParticles(state, p.x, p.y, p.color, 2, 105, 2, 'spark');
      }

      // Ground hazard pools (fire, acid, bramble)
      if (p.poolType && state.pools.length < 40) {
        state.pools.push({
          x: e.x, y: e.y, r: p.poolType === 'fire' ? 38 : 34,
          type: p.poolType, dps: p.poolDps, life: p.poolDur, ownerRef: p.ownerRef, tick: 0
        });
      }

      // Cluster bomblets
      if (p.clusterCount > 0) {
        for (let c = 0; c < p.clusterCount; c++) {
          const a = (Math.PI * 2 * c) / p.clusterCount;
          state.projectiles.push({
            id: state.nextId++, ownerId: p.ownerId, ownerRef: p.ownerRef,
            x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, speed: 260,
            dmg: p.dmg * 0.42, dmgType: p.dmgType, pierceLeft: 1, hitIds: new Set([e.id]),
            splashRadius: 30, clusterCount: 0, ricochetLeft: 0, splitDarts: 0,
            color: p.color, life: 0.35, r: 4, opts: p.opts
          });
        }
        p.clusterCount = 0;
      }

      // Split darts
      if (p.splitDarts > 0) {
        for (let d = 0; d < p.splitDarts; d++) {
          const a = Math.atan2(p.vy, p.vx) + (d % 2 === 0 ? 0.55 : -0.55) * (1 + Math.floor(d / 2) * 0.35);
          state.projectiles.push({
            id: state.nextId++, ownerId: p.ownerId, ownerRef: p.ownerRef,
            x: e.x, y: e.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, speed: 520,
            dmg: p.dmg * 0.45, dmgType: p.dmgType, pierceLeft: 1, hitIds: new Set([e.id]),
            splashRadius: 0, clusterCount: 0, ricochetLeft: 0, splitDarts: 0,
            color: p.color, life: 0.25, r: 3, opts: p.opts
          });
        }
        p.splitDarts = 0;
      }

      // Ricochet redirect
      if (p.ricochetLeft > 0) {
        const next = grid.queryRadius(e.x, e.y, 130).find(n => !n.dead && !p.hitIds.has(n.id));
        if (next) {
          const ang = Math.atan2(next.y - p.y, next.x - p.x);
          p.vx = Math.cos(ang) * p.speed;
          p.vy = Math.sin(ang) * p.speed;
          p.ricochetLeft--;
          continue;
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
    if (pl.tick >= 0.45) {
      pl.tick = 0;
      const near = grid.queryRadius(pl.x, pl.y, pl.r);
      for (const e of near) {
        if (e.dead || e.flying) continue;
        damageEnemy(state, e, pl.dps * 0.45, pl.type === 'fire' ? 'thermal' : 'arcane', pl.ownerRef, {
          slowFactor: pl.type === 'bramble' ? 0.35 : 0,
          slowDur: pl.type === 'bramble' ? 1.0 : 0,
          poisonDps: pl.type === 'acid' ? 14 : 0
        }, saveMgr);
      }
    }
  }
}

export function updateMines(state, dt, grid, saveMgr) {
  for (let i = state.mines.length - 1; i >= 0; i--) {
    const m = state.mines[i];
    const near = grid.queryRadius(m.x, m.y, m.r + 12);
    const trigger = near.find(e => !e.dead && !e.flying && (!e.stealth || e.revealedTimer > 0 || m.revealStealth));
    if (!trigger) continue;

    addImpact(state, m.x, m.y, m.blastRadius, m.dmgType, m.color, m.poisonDps > 0);
    for (const e of grid.queryRadius(m.x, m.y, m.blastRadius)) {
      if (e.dead || e.flying) continue;
      damageEnemy(state, e, m.dmg, m.dmgType, m.ownerRef, {
        armorPierce: m.armorPierce, slowFactor: m.slowFactor, slowDur: m.slowDur,
        poisonDps: m.poisonDps, stunDur: m.stunDur, weakenDur: m.weakenDur,
        eliteBonus: m.eliteBonus, revealOnHit: m.revealStealth, state
      }, saveMgr);
    }

    if (m.trapGold > 0) {
      const bonus = m.ownerRef?.synergies?.includes('guild_monopoly') ? 1.25 : 1.0;
      const g = Math.round(m.trapGold * bonus);
      state.gold += g; state.goldEarned += g;
    }

    m.charges--;
    if (m.charges <= 0) state.mines.splice(i, 1);
  }
}

export function updateSummons(state, dt, grid, saveMgr) {
  for (let i = state.summons.length - 1; i >= 0; i--) {
    const s = state.summons[i];
    s.life -= dt;
    if (s.life <= 0) { state.summons.splice(i, 1); continue; }
    s.cd -= dt;
    if (s.cd > 0) continue;

    const near = grid.queryRadius(s.x, s.y, s.range);
    const tgt = selectTarget(near, s, 'First', true);
    if (!tgt) continue;

    s.angle = Math.atan2(tgt.y - s.y, tgt.x - s.x);
    // Patrol smoothly toward target if mobile (drake, hawk, golem)
    if (s.type === 'drake' || s.type === 'hawk') {
      s.x += (tgt.x - s.x) * 0.04;
      s.y += (tgt.y - s.y) * 0.04;
    }
    s.cd = 1 / Math.max(0.2, s.rate);
    state.beams.push({ x1: s.x, y1: s.y, x2: tgt.x, y2: tgt.y, color: s.color, width: s.isTitan ? 4 : 2, chain: s.dmgType === 'voltaic', life: 0.14 });
    damageEnemy(state, tgt, s.dmg, s.dmgType, s.ownerRef, {
      armorPierce: s.armorPierce, slowFactor: s.slowFactor, slowDur: 1.5, burnDps: s.burnDps, shieldMult: s.shieldMult
    }, saveMgr);
  }
}

export function updateIngots(state, dt) {
  for (let i = state.ingots.length - 1; i >= 0; i--) {
    const g = state.ingots[i];
    g.life -= dt;
    if (g.life <= 0) {
      // Auto-collect gracefully on expire (great for Android ergonomics!)
      state.gold += g.value;
      state.goldEarned += g.value;
      addFloatingText(state, g.x, g.y - 10, `+${g.value}g`, '#ffe169', 12);
      state.ingots.splice(i, 1);
    }
  }
}

export function processWaveEconomy(state, saveMgr) {
  let bonusGold = ECONOMY.WAVE_CLEAR_BASE + state.wave * ECONOMY.WAVE_CLEAR_PER_WAVE;
  if (hasRelic(state, 'relic_bounty')) bonusGold += 65;
  if (hasRelic(state, 'relic_ward')) {
    state.maxWard = Math.max(state.maxWard, state.wardShield + 5);
    state.wardShield = Math.min(state.maxWard, state.wardShield + 5);
  }
  const talCore = getTalentBonus(saveMgr?.profile, 'def_regen');
  if (talCore > 0 && !state.mode.noHeal) state.lives = Math.min(state.maxLives, state.lives + 2);

  for (const t of state.towers) {
    // Check Mint aura from nearby T5 Sunforge Central Mint + Automated Logistics synergy
    let prodMult = 1.0;
    if (t.isEconomy && t.synergies?.includes('automated_logistics')) prodMult += 0.20;
    for (const o of state.towers) {
      if (o.id !== t.id && o.mintAura && Math.hypot(o.x - t.x, o.y - t.y) <= 180) {
        prodMult += o.mintAura;
      }
    }

    if (t.isBank) {
      t.bankBalance = Math.min(t.bankCap, Math.round((t.bankBalance || 0) * (1 + t.bankRate) + 180 * prodMult));
      addFloatingText(state, t.x, t.y - 20, `VAULT ${t.bankBalance}g`, '#ffe169', 11);
    } else if (t.waveGold > 0) {
      let amt = Math.round(t.waveGold * prodMult);
      if (t.townTax > 0) {
        const allies = state.towers.filter(o => o.id !== t.id && Math.hypot(o.x - t.x, o.y - t.y) <= t.range).length;
        amt += Math.floor(allies / 2) * t.townTax;
      }
      state.ingots.push({ id: state.nextId++, x: t.x + (Math.random() - 0.5) * 34, y: t.y + (Math.random() - 0.5) * 26, value: amt, life: 4.5 });
    }

    if (t.wardPerWave > 0) {
      state.maxWard = Math.max(state.maxWard, state.wardShield + t.wardPerWave);
      state.wardShield = Math.min(state.maxWard, state.wardShield + t.wardPerWave);
    }
    if (t.healPerWave > 0 && !state.mode.noHeal) {
      state.lives = Math.min(state.maxLives + 40, state.lives + t.healPerWave);
    }
  }

  if (state.hero && state.hero.waveGold > 0) {
    bonusGold += Math.round(state.hero.waveGold);
  }

  state.gold += bonusGold;
  state.goldEarned += bonusGold;
  if (state.gold > state.peakGold) state.peakGold = state.gold;
  state.events.push({ type: 'wave_clear', gold: bonusGold });
}
