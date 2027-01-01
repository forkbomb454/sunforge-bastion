// Towers: placing, upgrading, aiming, firing, selling and their abilities.

import { ECONOMY } from '../config/balance.js';
import { TOWER_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { UPGRADE_XP } from '../data/progression.js';
import { getElevatedPadAt, isPointInBounds, isPointInWater, nearestTrackPoint, posAtDist, getActiveLane } from './PathSystem.js';
import { getTalentBonus, getTowerBaseCost, getUpgradeCost, hasRelic } from './GameState.js';
import { damageEnemy, applyStatus, addFloatingText, addRing, addFx, addImpact, addParticles, triggerShake, evaluateSynergies } from './CombatSystem.js';
import { getEffectiveUnitStats, selectTarget, fireUnitWeapon, updateSideGuns, updateField, updateFlight, updateBombs, dropStrike, spawnMineOnLane, spawnSummon, strongest } from './Weapons.js';

export { getEffectiveUnitStats, selectTarget, fireUnitWeapon, spawnMineOnLane, spawnSummon };

export const TARGET_MODES = ['First', 'Last', 'Strongest', 'Weakest', 'Closest', 'Priority'];

export const ABILITY_META = {
  volley_surge:   { name: 'Overdrive Volley', cd: 28, desc: 'This cat fires twice as fast for 6s.' },
  quill_storm:    { name: 'Needle Storm',      cd: 28, desc: 'For 5s needles fly 80% further and three times as fast.' },
  carpet_barrage: { name: 'Rolling Barrage',  cd: 34, desc: 'Walks 6 rockets back along the road from the leading enemy.' },
  frost_nova:     { name: 'Frost Nova',       cd: 32, desc: 'Freezes and hurts every enemy near it, and any that is already cold.' },
  overclock:      { name: 'Overclock Boost',  cd: 30, desc: 'Nearby towers fire 55% faster for 7s, and their jams are cleared.' },
  acid_surge:     { name: 'Pandemic Surge',   cd: 34, desc: 'Poisons every enemy on the map. They take 45% more damage for 5s.' },
  rally_call:     { name: 'Rally Call',       cd: 38, desc: 'Every tower fires 50% faster for 7s.' },
  supply_drop:    { name: 'Air-Drop',         cd: 36, desc: 'A crate with 350 gold.' },
  meteor_shower:  { name: 'Meteor Shower',    cd: 36, desc: '5 meteors on the leading enemies, each leaving a pool of fire.' },
  chain_surge:    { name: 'Ball Lightning',   cd: 30, desc: 'Lightning hits the 14 strongest enemies and does 3.5 times damage to shields.' },
  bank_payout:    { name: 'Dividend',         cd: 42, desc: 'Empties the vault and adds 1,250 gold.' },
  shadow_mark:    { name: 'Mark for Death',   cd: 26, desc: 'One heavy blow to the strongest enemy, which then takes 45% more damage for 6s.' },
  aegis_restore:  { name: 'Aegis Restore',    cd: 40, desc: 'Clears every jam and restores 15 ward.' },
  summon_titan:   { name: 'Call Colossus',    cd: 42, desc: 'A giant of obsidian marches up the road for 18s.' },
  arrow_rain:     { name: 'Arrow Rain',       cd: 32, desc: 'Arrows fall on 16 enemies anywhere on the map.' },
  mine_field:     { name: 'Carpet Minefield', cd: 30, desc: 'Scatters 8 stronger mines along the road in range.' },
  chrono_freeze:  { name: 'Time Stop',        cd: 48, desc: 'Time stops for 4.5s. Bosses slow down by 60%.' },
  solar_flare:    { name: 'Solar Flare',      cd: 34, desc: 'Takes 50% off every shield, reveals stealth and burns every enemy.' },
  seismic_shock:  { name: 'Earthquake',       cd: 34, desc: 'Hits everything on the ground, stuns for 1.8s, and what it hits takes 25% more damage for 5s.' },
  broadside:      { name: 'Broadside',        cd: 30, desc: '10 cannonballs on the enemies in reach, 260 damage each.' },
  strafe_run:     { name: 'Strafing Run',     cd: 32, desc: 'For 6s the plane chases enemies and fires three times as fast.' },
  bomb_run:       { name: 'Bombing Run',      cd: 38, desc: '10 bombs back along the road from the leading enemy, 420 damage each.' }
};

/** Water a boat can float on. Lava does not count. */
export const mapHasWater = (map) => !!map.water && !map.water.lava;

/** Whether this tower can be used in this match at all, whatever the spot or the gold. */
export function towerAvailability(state, defId) {
  if (state.mode.noRefinery && defId === 'refinery') return { ok: false, reason: 'No Banker Cat in Special Ops' };
  if (TOWER_DEFS[defId]?.waterOnly && !mapHasWater(state.map)) return { ok: false, reason: 'This map has no water' };
  return { ok: true };
}

export function canPlaceUnit(state, defId, x, y, isHero = false) {
  if (!isPointInBounds(x, y, 24)) return { ok: false, reason: 'Off the map' };

  const def = isHero ? null : TOWER_DEFS[defId];
  if (!isHero) {
    if (!def) return { ok: false, reason: 'Unknown tower' };
    const usable = towerAvailability(state, defId);
    if (!usable.ok) return usable;
    if (state.mode.maxTowers && state.towers.length >= state.mode.maxTowers) {
      return { ok: false, reason: `Only ${state.mode.maxTowers} towers here` };
    }
  } else if (state.hero) {
    return { ok: false, reason: 'Your hero is already here' };
  }

  const rad = isHero ? 18 : (def.radius || 17);
  if (def?.waterOnly) {
    if (!isPointInWater(state.map, x, y, rad * 0.8)) return { ok: false, reason: 'The Gunboat Cat needs water' };
  } else if (isPointInWater(state.map, x, y, 6)) {
    if (state.map.water.lava) return { ok: false, reason: 'Not on magma' };
    if (!def?.canPlaceWater) return { ok: false, reason: 'Not on water' };
  }

  // Track clearance
  // A hull is wider than its captain and sits lower, so boats keep further from banks and bridges
  const boat = !!def?.waterOnly;
  const nearest = nearestTrackPoint(state.geom, x, boat ? y + 9 : y);
  if (nearest.d < state.geom.trackWidth * 0.5 + rad * (boat ? 0.95 : 0.62)) {
    return { ok: false, reason: 'Too close to the road' };
  }

  // Obstacles
  for (const ob of state.obstacles) {
    if (!ob.cleared && Math.hypot(x - ob.x, y - ob.y) < ob.r + rad * 0.72) {
      return { ok: false, reason: `Clear the ${ob.label} first` };
    }
  }

  // Trees
  for (const tr of (state.map.trees || [])) {
    if (Math.hypot(x - tr.x, y - tr.y) < tr.r + rad * 0.6) {
      return { ok: false, reason: tr.label ? `Blocked by ${tr.label[0].toLowerCase()}${tr.label.slice(1)}` : 'A tree is in the way' };
    }
  }

  // Existing towers & hero
  for (const t of state.towers) {
    const tr = TOWER_DEFS[t.defId]?.radius || 17;
    if (Math.hypot(x - t.x, y - t.y) < tr + rad - 2) return { ok: false, reason: 'No room here' };
  }
  if (state.hero && Math.hypot(x - state.hero.x, y - state.hero.y) < 18 + rad - 2) {
    return { ok: false, reason: 'No room here' };
  }

  return { ok: true, elevated: !!getElevatedPadAt(state.map, x, y) };
}

/** A tower with all its clocks at rest. Placing and loading both start here. */
export function createTower(fields) {
  return { tiers: [0, 0, 0], synergies: [], dmgBreakdown: {}, ...AT_REST, ...fields };
}

const AT_REST = {
  angle: 0, targetMode: 'First', invested: 0, kills: 0, damage: 0, bankBalance: 0, elevated: false, ascended: 0,
  cd: 0, turretTimer: 1.5, mineTimer: 1.2, summonTimer: 1.5, fireRingTimer: 3.0, riftTimer: 2, tonicCd: 2, fieldTimer: 0, bombTimer: 0,
  jamTimer: 0, slowTimer: 0, overclockTimer: 0, abilityCd: 0, surgeTimer: 0, surgeMult: 1, stormTimer: 0, chaseTimer: 0,
  tonicTimer: 0, tonicDmg: 0, tonicSpeed: 0, spin: 0, shotCount: 0, burstLeft: 0, burstTimer: 0,
  recoil: 0, muzzleFlash: 0, beamTargetId: 0, beamRamp: 0
};

export function placeTower(state, defId, x, y, saveMgr) {
  const check = canPlaceUnit(state, defId, x, y, false);
  if (!check.ok) return { ok: false, reason: check.reason };
  const cost = getTowerBaseCost(state, defId, saveMgr);
  if (state.gold < cost) return { ok: false, reason: 'Not enough gold' };

  state.gold -= cost;
  if (defId === 'marksman' && cost === 0) state.freeMarksmanUsed = true;

  const tower = createTower({ id: state.nextId++, defId, x, y, invested: cost, elevated: !!check.elevated });
  rebuildTowerStats(state, tower, saveMgr);
  state.towers.push(tower);
  evaluateSynergies(state, saveMgr);
  addFx(state, 'dust', x, y + 8, 34, '#fff3d6', 0.5);
  addRing(state, x, y, 36, '#f5cb3b', 0.35);
  addFx(state, 'paws', x, y + 10, 30, TOWER_DEFS[defId].accent, 1.1);
  state.events.push({ type: 'place', defId, x });
  return { ok: true, tower };
}

export function rebuildTowerStats(state, tower, saveMgr) {
  const def = TOWER_DEFS[tower.defId];
  if (!def) return;
  const p = saveMgr ? saveMgr.profile : null;

  for (const k in AT_REST) if (tower[k] === undefined) tower[k] = AT_REST[k];
  tower.synergies ??= [];

  // Reset base properties from definition
  Object.assign(tower, {
    name: def.name, short: def.short, role: def.role, cat: def.cat, radius: def.radius,
    range: def.range, rate: def.rate, dmg: def.dmg, dmgType: def.dmgType,
    pierce: def.pierce || 1, projSpeed: def.projSpeed || 520,
    splashRadius: def.splashRadius || 0,
    // How it fires
    multiShot: def.multiShot || 1, spread: def.spread || 0.14, burst: 1, spoolMax: 0, special: null, sideGuns: null,
    ricochet: 0, splitDarts: 0, clusterCount: 0, homing: false, lineBeams: 0, lineMult: 1,
    isPulse: !!def.isPulse, isHitscan: !!def.isHitscan, isStream: !!def.isStream, isRadial: !!def.isRadial, quills: def.quills || 0,
    isBeam: !!def.isBeam, beamRampBonus: 0, beamPierce: false, isChain: !!def.isChain, chainCount: def.chainCount || 0,
    field: null, fireRing: false, meteors: 0,
    isPlane: !!def.isPlane, flightR: def.flightR || 0, planeSpeed: def.planeSpeed || 0, autopilot: false, wingmen: 0, bombs: null,
    // What a hit does
    armorPierce: 0, shieldMult: 0, shieldLock: false, shieldCrit: false, critChance: def.critChance || 0,
    eliteBonus: 0, armoredBonus: 0, huntBonus: 0, antiAirBonus: def.antiAirBonus || 0, antiDisruptor: 1, executeMult: 0,
    ignoreImmunity: false, pctHpDmg: 0,
    slowFactor: def.slowFactor || 0, slowDur: def.slowDur || 0,
    freezeDur: 0, brittleBonus: 0, bossChill: false,
    burnDps: def.burnDps || 0, burnDur: def.burnDur || 3.0,
    poisonDps: def.poisonDps || 0, poisonDur: def.poisonDur || 3.5,
    stunDur: 0, weakenDur: 0, weakenStrong: false, knockback: def.knockback || 0,
    poolType: null, poolDur: 0, poolDps: 0, deathBlast: 0,
    // Sight
    seeStealth: !!def.seeStealth, revealOnHit: false, revealAura: false, globalStealth: false, globalAir: false,
    // Gold
    isEconomy: !!def.isEconomy, waveGold: def.waveGold || 0,
    isBank: false, bankRate: ECONOMY.BANK_BASE_INTEREST, bankCap: ECONOMY.BANK_MAX_VAULT_BASE, autoPay: false,
    killGoldBonus: 0, eliteBounty: 0, transmuteGold: 0, transmuteElite: false, globalGoldMult: 0, mintAura: 0, townTax: 0, sellBonus: 0,
    harvesterBonus: 0, hasDrone: false,
    // Care and protection
    antiJam: !!def.antiJam, cleanses: !!def.cleanses, cleanseCd: def.cleanseCd || 3.5, globalCleanse: false, globalAntiJam: false,
    wardPerWave: def.wardPerWave || 0, healPerWave: 0, grantLives: 0,
    // What it does for its neighbours
    tonic: null, kindSpeed: 0, globalBossDmg: 0,
    auraSpeed: def.auraSpeed || 0, auraDmg: def.auraDmg || 0, auraRange: def.auraRange || 0,
    auraPierce: 0, auraArmor: 0, auraProjSpeed: 0, auraStealth: false, auraIgnoreImm: false, auraAntiJam: false, auraNoJam: false,
    auraCdMult: 1, auraDiscount: 0, auraGold: 0,
    // Mines, turrets and helpers
    dropMines: !!def.dropMines, mineCd: def.mineCd || 3.5, mineDmg: def.mineDmg || 40, mineCharges: 1,
    maxMines: def.maxMines || 6, mineRadius: 46, trapGold: 0, harvester: false,
    turretCd: def.turretCd || 0, maxTurrets: def.maxTurrets || 0, turretPower: 1, turretRate: 1, turretDmg: 0, turretSplash: 0, elementalTurrets: false,
    summonType: def.summonType || null, summonLook: null, summonCd: def.summonCd || 0, maxSummons: def.maxSummons || 0,
    summonPower: 1, summonArmorPierce: 0, summonSlow: 0, summonSlam: 0, summonBurn: 0, summonBreath: false, summonShield: 0, summonWeaken: 0,
    rifts: 0, abilityId: null
  });

  // Apply every unlocked tier across all 3 paths in order
  for (let pi = 0; pi < 3; pi++) {
    const cur = tower.tiers[pi] || 0;
    for (let ti = 0; ti < cur; ti++) {
      def.paths[pi].tiers[ti].apply(tower);
    }
  }

  // `power` scales what does not come out of the barrel: mines, bombs, helpers and fields
  let power = 1;
  const strengthen = (m) => { tower.dmg *= m; power *= m; };

  // Global Talents
  if (p) {
    strengthen(1 + getTalentBonus(p, 'off_edge') * 0.05);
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
    strengthen(1.10 + getTalentBonus(p, 'tac_elev') * 0.10);
  }

  // Sunforge Ascendancy I-III endgame scaling
  const asc = tower.ascended || 0;
  if (asc > 0) {
    strengthen(1 + 0.40 * asc);
    tower.rate *= (1 + 0.18 * asc);
    tower.range *= (1 + 0.10 * asc);
    tower.armorPierce = Math.max(tower.armorPierce || 0, Math.min(0.9, 0.25 * asc));
    tower.seeStealth = true;
    tower.antiJam = true;
  }

  tower.power = power;
  if (tower.isPlane && !tower.flight) tower.flight = { x: tower.x + tower.flightR, y: tower.y, angle: Math.PI / 2, wing: [] };
}

export const ASCEND_COSTS = [5500, 9500, 15000];

export function getAscendCost(state, tower, saveMgr) {
  const rank = tower?.ascended || 0;
  if (rank >= 3) return 0;
  const mult = (state.mode.costMult || 1) * (hasRelic(state, 'relic_architect') ? 0.88 : 1);
  return Math.round(ASCEND_COSTS[rank] * mult);
}

export function canAscendTower(state, tower, saveMgr) {
  if (!tower) return { ok: false, cost: 0, nextRank: 0, reason: 'No tower' };
  const rank = tower.ascended || 0;
  if (rank >= 3) return { ok: false, cost: 0, nextRank: 3, reason: 'Fully ascended' };
  if (Math.max(...(tower.tiers || [0, 0, 0])) < 5) {
    return { ok: false, cost: 0, nextRank: rank + 1, reason: 'Needs tier 5' };
  }
  const cost = getAscendCost(state, tower, saveMgr);
  if (state.gold < cost) {
    return { ok: false, cost, nextRank: rank + 1, reason: `You need ${cost} gold` };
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
  addFloatingText(state, tower.x, tower.y - 26, `Ascended ${roman}`, '#ffe169', 15);
  triggerShake(state, 5);
  state.events.push({ type: 'ascend', rank: tower.ascended });
  return { ok: true, rank: tower.ascended, cost: check.cost };
}

export function canUpgradePath(state, tower, pathIdx, saveMgr) {
  const cur = tower.tiers[pathIdx];
  if (cur >= 5) return { ok: false, reason: 'Finished' };

  const activePaths = tower.tiers.filter(v => v > 0).length;
  if (cur === 0 && activePaths >= 2) {
    return { ok: false, reason: 'Two paths only' };
  }

  const otherHigh = tower.tiers.some((v, idx) => idx !== pathIdx && v >= 3);
  if (cur >= 2 && otherHigh) {
    return { ok: false, reason: 'One path past 2' };
  }

  // Tower XP opens each tier once; after that it only costs gold
  if (saveMgr?.openTiers && saveMgr.openTiers(tower.defId, pathIdx) <= cur) {
    return { ok: false, reason: `Needs ${UPGRADE_XP[cur]} XP`, xp: UPGRADE_XP[cur] };
  }

  // Tier 5 global cap (1 default, 2 with Dual Apex License talent)
  if (cur === 4) {
    const cap = getTalentBonus(saveMgr?.profile, 'tac_dual') > 0 ? 2 : ECONOMY.MAX_TIER_5_PER_PATH;
    const existingT5 = state.towers.filter(o => o.defId === tower.defId && o.tiers[pathIdx] >= 5).length;
    if (existingT5 >= cap) return { ok: false, reason: `Only ${cap} per match` };
  }

  const cost = getUpgradeCost(state, tower, pathIdx, saveMgr);
  if (state.gold < cost) return { ok: false, reason: `You need ${cost} gold`, cost };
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
    addFloatingText(state, tower.x, tower.y - 22, `+${diff} lives`, '#7ac460', 13);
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
  if (state.mode.noSell) return { ok: false, reason: 'No selling in Challenge' };
  const refund = getSellRefund(state, tower, saveMgr);
  state.gold += refund;
  state.goldEarned += refund;
  state.towers = state.towers.filter(t => t.id !== tower.id);
  state.summons = state.summons.filter(s => s.ownerId !== tower.id);
  evaluateSynergies(state, saveMgr);
  addFloatingText(state, tower.x, tower.y - 12, `+${refund}`, '#ffe169', 14);
  addFx(state, 'dust', tower.x, tower.y, 38, '#ffe9b0', 0.55);
  state.events.push({ type: 'sell' });
  return { ok: true, refund };
}

/** Suggests a spot that watches plenty of road, leaves neighbours room and favours free high ground. */
export function findSmartPlacementSpot(state, defId, isHero = false) {
  if (!state || !state.map) return { x: 480, y: 300 };
  const def = isHero ? HERO_DEFS[defId] : TOWER_DEFS[defId];
  const reach = def?.isPlane ? def.flightR + 60 : Math.min(190, def?.range || 130); // beyond this every spot sees the whole map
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
  if (def?.waterOnly) {
    const w = mapHasWater(state.map) ? state.map.water : { x: 0, y: 0, rx: -1, ry: -1 };
    for (let y = w.y - w.ry; y <= w.y + w.ry; y += 12) for (let x = w.x - w.rx; x <= w.x + w.rx; x += 12) consider(Math.round(x), Math.round(y), 0);
  } else {
    for (let y = 48; y <= 552; y += 24) for (let x = 48; x <= 912; x += 24) consider(x, y, 0);
  }
  return best || { x: 480, y: 300 };
}

export function collectBank(state, tower) {
  if (!tower || !tower.isBank || (tower.bankBalance || 0) <= 0) return 0;
  const amt = Math.round(tower.bankBalance);
  tower.bankBalance = 0;
  state.gold += amt;
  state.goldEarned += amt;
  if (state.gold > state.peakGold) state.peakGold = state.gold;
  addFloatingText(state, tower.x, tower.y - 22, `+${amt}`, '#ffe169', 15);
  state.events.push({ type: 'gold' });
  return amt;
}

export function clearObstacle(state, obsId, saveMgr) {
  const ob = state.obstacles.find(o => o.id === obsId && !o.cleared);
  if (!ob) return { ok: false, reason: 'Already cleared' };
  const cost = Math.round(ob.cost * (getTalentBonus(saveMgr?.profile, 'eco_clear') > 0 ? 0.60 : 1.0));
  if (state.gold < cost) return { ok: false, reason: `You need ${cost} gold` };
  state.gold -= cost;
  ob.cleared = true;
  state.obstaclesCleared++;
  const salvage = ob.salvageGold || 0;
  if (salvage > 0) {
    state.gold += salvage;
    state.goldEarned += salvage;
    addFloatingText(state, ob.x, ob.y - 10, `+${salvage}`, '#ffe169', 12);
  }
  addImpact(state, ob.x, ob.y, ob.r * 2.3, 'explosive', '#f28b3b');
  state.events.push({ type: 'explosion', x: ob.x });
  return { ok: true, cost, salvage };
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
  if (id === 'volley_surge' || id === 'quill_storm' || id === 'strafe_run') {
    tower.surgeTimer = id === 'quill_storm' ? 5 : 6;
    tower.surgeMult = id === 'volley_surge' ? 2 : 3;
    if (id === 'quill_storm') tower.stormTimer = 5;
    if (id === 'strafe_run') tower.chaseTimer = 6;
    addRing(state, tower.x, tower.y, 110, '#ffe169', 0.5);
  } else if (id === 'overclock') {
    for (const o of state.towers) {
      if (Math.hypot(o.x - tower.x, o.y - tower.y) <= eff.range + 40) {
        o.overclockTimer = 7.0;
        o.jamTimer = 0; o.slowTimer = 0;
      }
    }
    addRing(state, tower.x, tower.y, 110, '#ffe169', 0.5);
  } else if (id === 'carpet_barrage' || id === 'bomb_run') {
    // From the leading enemy on the ground back towards the entrance
    const run = id === 'bomb_run';
    const lead = selectTarget(state.enemies.filter(e => !e.flying), tower, 'First', true);
    const lane = lead ? lead.laneIdx : Math.max(0, getActiveLane(state));
    const from = lead ? lead.dist + 20 : state.geom.lanes[lane].total * 0.6;
    for (let i = 0; i < (run ? 10 : 6); i++) {
      const at = posAtDist(state.geom, lane, Math.max(0, from - i * (run ? 48 : 56)));
      dropStrike(state, { x: at.x, y: at.y, r: run ? 70 : 72, dmg: (run ? 420 : 220) * tower.power, delay: 0.25 + i * 0.12, look: run ? 'bomb' : 'rocket',
        owner: tower, ground: run, fire: run ? 40 : 0, opts: { burnDps: 30, stunDur: 0.7, canStealth: true } });
    }
  } else if (id === 'meteor_shower') {
    const leaders = present.filter(e => !e.dead).sort((a, b) => b.progress - a.progress).slice(0, 5);
    for (let i = 0; i < 5; i++) {
      const t = leaders[i % Math.max(1, leaders.length)] || { x: tower.x + (Math.random() - 0.5) * 180, y: tower.y + (Math.random() - 0.5) * 120 };
      dropStrike(state, { x: t.x, y: t.y, r: 72, dmg: 185 * tower.power, dmgType: 'thermal', look: 'meteor', delay: 0.3 + i * 0.1, owner: tower, fire: 48, fireDur: 4.5, opts: { burnDps: 30, ignoreImmunity: tower.ignoreImmunity } });
    }
  } else if (id === 'broadside') {
    const inReach = present.filter(e => !e.dead && Math.hypot(e.x - tower.x, e.y - tower.y) <= eff.range + 40).sort((a, b) => b.progress - a.progress);
    for (let i = 0; i < 10; i++) {
      const t = inReach[i % Math.max(1, inReach.length)] || nearestTrackPoint(state.geom, tower.x, tower.y);
      dropStrike(state, { x: t.x, y: t.y, r: 56, dmg: 260 * tower.power, delay: 0.2 + i * 0.07, look: 'cannonball', owner: tower, opts: { armorPierce: 0.5, eliteBonus: tower.eliteBonus, stunDur: tower.stunDur } });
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
      applyStatus(e, { poisonDps: 55, poisonDur: 6.0, weakenStrong: true, weakenDur: 5.0, source: tower, state }, saveMgr);
      damageEnemy(state, e, 95, 'arcane', tower, { armorPierce: 1.0 }, saveMgr);
    }
    addRing(state, 480, 300, 320, '#a8f05b', 0.6);
  } else if (id === 'rally_call') {
    state.globalHasteTimer = 7.0;
    addRing(state, tower.x, tower.y, 260, '#f2b830', 0.65);
  } else if (id === 'supply_drop') {
    state.gold += 350; state.goldEarned += 350;
    addFloatingText(state, tower.x, tower.y - 22, '+350', '#ffe169', 15);
  } else if (id === 'bank_payout') {
    const collected = collectBank(state, tower);
    state.gold += 1250; state.goldEarned += 1250;
    addFloatingText(state, tower.x, tower.y - 36, `+${1250 + collected}`, '#ffe169', 15);
  } else if (id === 'chain_surge') {
    const list = strongest(state.enemies.filter(e => !e.dead)).slice(0, 14);
    for (const e of list) {
      state.beams.push({ x1: tower.x, y1: tower.y, x2: e.x, y2: e.y, color: '#ffe169', width: 3.5, chain: true, life: 0.35 });
      damageEnemy(state, e, 280, 'voltaic', tower, { shieldMult: 3.5, stunDur: 0.8 }, saveMgr);
    }
  } else if (id === 'shadow_mark') {
    const strong = strongest(state.enemies.filter(e => !e.dead))[0];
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
    if (tower.synergies.includes('temporal_ward')) {
      state.chronoMedicTriggered = true;
      for (const e of present) damageEnemy(state, e, 200, 'arcane', tower, { armorPierce: 1.0, ignoreImmunity: true }, saveMgr);
    }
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
      damageEnemy(state, e, 260 * tower.power, 'explosive', tower, { stunDur: 1.8, weakenDur: 5.0, armorPierce: 1.0, state }, saveMgr);
    }
    addRing(state, 480, 300, 380, '#f5b82e', 0.65);
    triggerShake(state, 6);
  }
  return true;
}

const CLOCKS = ['abilityCd', 'overclockTimer', 'slowTimer', 'surgeTimer', 'stormTimer', 'chaseTimer', 'tonicTimer', 'muzzleFlash'];

export function updateTowers(state, dt, grid, saveMgr) {
  const active = state.waveActive || state.enemies.length > 0;
  for (const t of state.towers) {
    if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 8);
    for (const k of CLOCKS) if (t[k] > 0) t[k] = Math.max(0, t[k] - dt);

    const eff = getEffectiveUnitStats(state, t, saveMgr);
    if (t.isPlane) updateFlight(state, t, eff, dt); // a jammed plane keeps flying, it only stops shooting
    if (t.hasDrone) {
      const a = state.matchTime * 1.4 + t.id;
      t.drone = { x: t.x + Math.cos(a) * t.range * 0.55, y: t.y + Math.sin(a) * t.range * 0.55 };
    }
    if (t.jamTimer > 0) { t.jamTimer -= dt; t.spin = 0; continue; }

    if (t.cleanses || t.globalCleanse) cleanse(state, t, dt);
    if (active) runWorkshop(state, t, eff, dt, saveMgr);
    if (t.field) updateField(state, t, eff, dt, grid, saveMgr);
    if (t.rate <= 0) continue; // Pure aura/economy tower
    if (t.sideGuns) updateSideGuns(state, t, eff, dt, grid);
    if (t.bombs) updateBombs(state, t, eff, dt, grid);

    t.cd -= dt;
    if (t.burstLeft > 0) t.burstTimer -= dt;
    const volley = t.cd <= 0, follow = t.burstLeft > 0 && t.burstTimer <= 0;
    if (!volley && !follow) continue;

    const eye = t.flight || t;
    const candidates = t.globalAir
      ? state.enemies.filter(e => !e.dead && (e.flying || Math.hypot(e.x - eye.x, e.y - eye.y) <= eff.range))
      : grid.queryRadius(eye.x, eye.y, eff.range);
    const target = selectTarget(candidates, eye, t.targetMode, eff.canStealth);
    if (!target) {
      t.burstLeft = 0;
      if (t.spin > 0) t.spin = Math.max(0, t.spin - dt * 0.5);
      continue;
    }

    if (volley) {
      // Wound up, the Crossbow Cat fires faster and faster for as long as something is in range
      if (t.spoolMax) t.spin = Math.min(1, t.spin + 0.05);
      t.cd = 1 / Math.max(0.1, eff.rate * (1 + t.spoolMax * (t.spin || 0)));
      t.burstLeft = t.burst - 1;
    } else {
      t.burstLeft--;
    }
    t.burstTimer = Math.min(0.09, t.cd / (t.burst + 1));
    fireUnitWeapon(state, t, target, eff, grid, saveMgr);
  }
}

/** Clears jams from the towers around it, or everywhere. */
function cleanse(state, t, dt) {
  t.cleanseTimer = (t.cleanseTimer || 0) - dt;
  if (t.cleanseTimer > 0) return;
  t.cleanseTimer = t.cleanseCd * (t.synergies?.includes('temporal_ward') ? 0.6 : 1);
  for (const o of state.towers) {
    if (!(o.jamTimer > 0 || o.slowTimer > 0)) continue;
    if (!t.globalCleanse && Math.hypot(o.x - t.x, o.y - t.y) > t.range) continue;
    o.jamTimer = 0; o.slowTimer = 0;
    addRing(state, o.x, o.y, 24, '#62f5df', 0.25);
  }
}

/** What a tower makes while a wave is on: turrets, helpers, mines, tonics, rings of fire, meteors and rifts. */
function runWorkshop(state, t, eff, dt, saveMgr) {
  if (t.maxTurrets > 0 && t.turretCd > 0) {
    t.turretTimer -= dt;
    if (t.turretTimer <= 0) {
      t.turretTimer = t.turretCd * (t.synergies?.includes('automated_logistics') ? 0.80 : 1.0);
      spawnSummon(state, t, 'turret_bot', t.maxTurrets, t.turretPower);
    }
  }
  if (t.summonType && t.maxSummons > 0 && t.summonCd > 0) {
    t.summonTimer -= dt;
    if (t.summonTimer <= 0) {
      t.summonTimer = t.summonCd;
      spawnSummon(state, t, t.summonType, t.maxSummons, t.summonPower);
    }
  }
  if (t.harvester && !state.summons.some(s => s.ownerId === t.id && s.patrol)) {
    spawnSummon(state, t, 'turret_bot', 1, t.turretPower, false, { look: 'harvester', persist: true, patrol: true, walk: 34 });
  }
  if (t.dropMines && t.mineCd > 0) {
    t.mineTimer -= dt * eff.speedMult;
    if (t.mineTimer <= 0) {
      t.mineTimer = t.mineCd;
      spawnMineOnLane(state, t, t.mineDmg, t.mineRadius || 46, t.maxMines || 8, t.trapGold || 0);
    }
  }
  if (t.tonic) {
    t.tonicCd = (t.tonicCd || 0) - dt;
    if (t.tonicCd <= 0) {
      const thirsty = state.towers.filter(o => o.id !== t.id && o.rate > 0 && !(o.tonicTimer > 0) && Math.hypot(o.x - t.x, o.y - t.y) <= eff.range);
      const o = thirsty.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
      if (o) {
        t.tonicCd = t.tonic.cd;
        o.tonicTimer = t.tonic.dur; o.tonicDmg = t.tonic.dmg; o.tonicSpeed = t.tonic.speed;
        state.beams.push({ x1: t.x, y1: t.y, x2: o.x, y2: o.y, color: '#a8f05b', width: 2, chain: false, life: 0.2 });
        addFx(state, 'acid', o.x, o.y, 24, '#a8f05b', 0.45);
        state.events.push({ type: 'tonic', x: o.x, towerId: o.id });
      }
    }
  }
  if (t.fireRing) {
    t.fireRingTimer -= dt;
    if (t.fireRingTimer <= 0) {
      t.fireRingTimer = 3.0;
      const near = state.enemies.filter(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= eff.range + (e.radius || 12));
      if (near.length) addRing(state, t.x, t.y, eff.range, '#ff7043', 0.45);
      for (const e of near) damageEnemy(state, e, eff.dmg * 2.5, 'thermal', t, { burnDps: t.burnDps, ignoreImmunity: eff.ignoreImm }, saveMgr);
      for (let i = 0; i < t.meteors && near.length; i++) {
        const e = near[Math.floor(Math.random() * near.length)];
        dropStrike(state, { x: e.x, y: e.y, r: 52, dmg: eff.dmg * 2, dmgType: 'thermal', look: 'meteor', delay: 0.35 + i * 0.12, owner: t, opts: { burnDps: t.burnDps, ignoreImmunity: eff.ignoreImm } });
      }
    }
  }
  if (t.rifts) {
    t.riftTimer = (t.riftTimer || 0) - dt;
    if (t.riftTimer <= 0 && state.pools.filter(p => p.type === 'rift' && p.ownerRef === t).length < t.rifts) {
      t.riftTimer = 3;
      const near = nearestTrackPoint(state.geom, t.x, t.y, getActiveLane(state));
      const at = posAtDist(state.geom, near.laneIdx, near.dist + (Math.random() - 0.5) * eff.range * 1.4);
      state.pools.push({ x: at.x, y: at.y, r: 26, type: 'rift', dps: eff.dmg * 0.6, life: 9, ownerRef: t, tick: 0 });
      addFx(state, 'arcane', at.x, at.y, 40, '#69f0c8', 0.6);
    }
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
      addFloatingText(state, g.x, g.y - 10, `+${g.value}`, '#ffe169', 12);
      state.ingots.splice(i, 1);
    }
  }
}

/** Extra gold a vault puts in each wave on top of what the Banker Cat earns. */
const VAULT_DEPOSIT = 85;

/** Gold this tower brings in when a wave is cleared. */
export function getWaveIncome(state, t) {
  let gold = (t.waveGold || 0) + (t.isBank ? VAULT_DEPOSIT : 0);
  if (t.isEconomy) {
    let mult = 1 + (t.synergies?.includes('automated_logistics') ? 0.20 : 0);
    for (const o of state.towers) {
      if (o.id !== t.id && o.mintAura && Math.hypot(o.x - t.x, o.y - t.y) <= Math.max(180, o.range)) mult += o.mintAura;
    }
    gold *= mult;
  }
  if (t.townTax > 0) gold += t.townTax * state.towers.filter(o => o.id !== t.id && Math.hypot(o.x - t.x, o.y - t.y) <= t.range).length;
  return Math.round(gold);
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
    const amt = getWaveIncome(state, t);
    if (t.isBank) {
      t.bankBalance = Math.min(t.bankCap, Math.round((t.bankBalance || 0) * (1 + t.bankRate) + amt));
      if (t.autoPay && t.bankBalance >= t.bankCap) collectBank(state, t);
      else addFloatingText(state, t.x, t.y - 20, `Vault ${t.bankBalance}`, '#ffe169', 11);
    } else if (amt > 0) {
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
