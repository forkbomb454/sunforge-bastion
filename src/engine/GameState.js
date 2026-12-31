// Creates a match, and saves and loads it.

import { ECONOMY, createSeededRng } from '../config/balance.js';
import { MAP_MAP, MAPS } from '../data/maps.js';
import { MODE_MAP, GAME_MODES } from '../data/modes.js';
import { HERO_DEFS } from '../data/heroes.js';
import { TOWER_DEFS } from '../data/towers.js';
import { RELIC_DEFS } from '../data/progression.js';
import { buildPathGeometry } from './PathSystem.js';
import { createTower } from './TowerSystem.js';

export function getTalentBonus(profile, id) {
  return (profile && profile.talents && profile.talents[id]) || 0;
}

export function hasRelic(state, id) {
  return !!(state && state.relics && state.relics.includes(id));
}

export function offerRelicDraft(state) {
  if (!state || (state.pendingRelicChoices && state.pendingRelicChoices.length)) return null;
  const owned = new Set(state.relics || []);
  const pool = RELIC_DEFS.filter(r => !owned.has(r.id));
  if (!pool.length) return null;
  const rng = createSeededRng(`${state.seed}:relic:${state.wave}:${state.relicDraftsEarned || 0}`);
  const copy = [...pool];
  const picks = [];
  while (picks.length < 3 && copy.length > 0) {
    const idx = Math.floor(rng() * copy.length);
    picks.push(copy.splice(idx, 1)[0].id);
  }
  state.pendingRelicChoices = picks;
  state.relicDraftsEarned = (state.relicDraftsEarned || 0) + 1;
  state.events.push({ type: 'relic_offer', choices: picks });
  return picks;
}

export function pickRelic(state, relicId) {
  if (!state || !RELIC_DEFS.some(r => r.id === relicId)) return false;
  if (!state.relics) state.relics = [];
  if (!state.relics.includes(relicId)) {
    state.relics.push(relicId);
    if (relicId === 'relic_ward') {
      state.maxWard = Math.max(state.maxWard, state.wardShield + 25);
      state.wardShield += 25;
    }
  }
  state.pendingRelicChoices = null;
  state.events.push({ type: 'upgrade', tier: 5 });
  return true;
}

export function createMatchState(opts, saveMgr) {
  const profile = saveMgr ? saveMgr.profile : { talents: {}, cosmetics: { equipped: 'brass_classic' }, settings: {} };
  const map = MAP_MAP[opts.mapId] || MAPS[0];
  const mode = MODE_MAP[opts.modeId] || GAME_MODES[0];
  const heroId = opts.heroId && HERO_DEFS[opts.heroId] ? opts.heroId : 'vance';
  const seed = opts.seed || `${map.id}:${mode.id}:${Date.now()}`;

  const startGold = Math.round(mode.startGold + getTalentBonus(profile, 'eco_gold') * 85);
  const startLives = mode.lives + (mode.noHeal ? 0 : getTalentBonus(profile, 'def_lives') * 20);
  const maxWard = getTalentBonus(profile, 'def_ward') * 15;

  const state = {
    seed,
    challengeKey: opts.challengeKey || null,
    mapId: map.id,
    modeId: mode.id,
    heroId,
    map,
    mode,
    geom: buildPathGeometry(map),
    // Match Progression
    wave: 0,
    targetWave: mode.targetWave,
    waveActive: false,
    autoWave: !!(profile.settings && profile.settings.autoStartWave),
    endlessMode: mode.id === 'endless',
    speed: 1,
    paused: false,
    gameOver: false,
    victory: false,
    wonOnce: false,
    // Economy & Core
    gold: startGold,
    goldEarned: startGold,
    lives: startLives,
    maxLives: startLives,
    wardShield: maxWard,
    maxWard: maxWard,
    wardRegenTimer: 0,
    // Dynamic mechanics
    activeGateLane: 0,
    mapMechCd: 0,
    mapMechFlash: 0,
    globalHasteTimer: 0,
    globalGoldTimer: 0,
    chronoFreezeTimer: 0,
    sunBellTimer: 0,
    skyStormTimer: 0,
    // Entities
    nextId: 1,
    towers: [],
    hero: null,
    enemies: [],
    projectiles: [],
    strikes: [], // bombs, meteors and cannonballs on their way down
    beams: [],
    pools: [],
    mines: [],
    summons: [],
    ingots: [],
    floatingTexts: [],
    rings: [],
    particles: [],
    fx: [],
    screenShake: 0,
    relics: [],
    pendingRelicChoices: null,
    relicDraftsEarned: 0,
    // Obstacles (clone from map)
    obstacles: (map.obstacles || []).map(o => ({ ...o, cleared: false })),
    // Spawner Queue
    spawnQueue: [],
    spawnTimer: 0,
    betweenWaveTimer: 0,
    // Synergies & Stats
    activeSynergies: [],
    kills: 0,
    totalDamage: 0,
    bossesDefeated: 0,
    obstaclesCleared: 0,
    mapMechUses: 0,
    abilitiesUsed: 0,
    xpEarned: 0,
    towerXpEarned: {},
    newTowers: [],
    freeMarksmanUsed: false,
    damageByType: { kinetic: 0, explosive: 0, thermal: 0, cryo: 0, voltaic: 0, arcane: 0 },
    matchTime: 0,
    peakGold: startGold,
    chronoMedicTriggered: false,
    // Active buffs/events & randomized cost modifiers
    discountSeedMap: {},
    events: [] // transient notifications for UI / audio
  };

  // Pre-seed exit razor-mines from Defensive talent
  if (getTalentBonus(profile, 'def_spikes') > 0) {
    for (let li = 0; li < state.geom.lanes.length; li++) {
      const lane = state.geom.lanes[li];
      const pt = lane.pts[Math.max(0, lane.pts.length - 2)];
      const end = lane.pts[lane.pts.length - 1];
      state.mines.push({
        id: state.nextId++,
        x: (pt.x * 0.25 + end.x * 0.75),
        y: (pt.y * 0.25 + end.y * 0.75),
        r: 18, blastRadius: 56, dmg: 45, dmgType: 'explosive',
        charges: 4, ownerId: 0, fromTalent: true, revealStealth: true,
        color: '#f2b830'
      });
    }
  }

  return state;
}

export function serializeState(state) {
  const serializeUnit = (u) => ({
    id: u.id,
    defId: u.defId,
    isHero: !!u.isHero,
    x: Math.round(u.x * 10) / 10,
    y: Math.round(u.y * 10) / 10,
    angle: Math.round((u.angle || 0) * 100) / 100,
    tiers: u.tiers ? [...u.tiers] : [0, 0, 0],
    targetMode: u.targetMode || 'First',
    invested: Math.round(u.invested || 0),
    kills: u.kills || 0,
    damage: Math.round(u.damage || 0),
    level: u.level || 1,
    xp: Math.round(u.xp || 0),
    bankBalance: Math.round(u.bankBalance || 0),
    elevated: !!u.elevated,
    ascended: u.ascended || 0,
    abCd: u.abCd ? { ...u.abCd } : {},
    abilityCd: u.abilityCd || 0
  });

  return {
    v: 1,
    seed: state.seed,
    challengeKey: state.challengeKey,
    mapId: state.mapId,
    modeId: state.modeId,
    heroId: state.heroId,
    // An unfinished wave is fought again on Continue, so leaving the app never skips a boss
    wave: state.waveActive ? state.wave - 1 : state.wave,
    targetWave: state.targetWave,
    endlessMode: state.endlessMode,
    wonOnce: state.wonOnce,
    gold: Math.round(state.gold),
    goldEarned: Math.round(state.goldEarned),
    lives: Math.round(state.lives),
    maxLives: Math.round(state.maxLives),
    wardShield: Math.round(state.wardShield),
    maxWard: Math.round(state.maxWard),
    activeGateLane: state.activeGateLane,
    mapMechCd: Math.round(state.mapMechCd * 10) / 10,
    nextId: state.nextId,
    kills: state.kills,
    totalDamage: Math.round(state.totalDamage),
    bossesDefeated: state.bossesDefeated,
    obstaclesCleared: state.obstaclesCleared,
    mapMechUses: state.mapMechUses,
    abilitiesUsed: state.abilitiesUsed,
    xpEarned: state.xpEarned,
    towerXpEarned: { ...state.towerXpEarned },
    newTowers: [...state.newTowers],
    freeMarksmanUsed: state.freeMarksmanUsed,
    peakGold: Math.round(state.peakGold),
    matchTime: Math.round(state.matchTime),
    damageByType: { ...state.damageByType },
    clearedObstacles: state.obstacles.filter(o => o.cleared).map(o => o.id),
    towers: state.towers.map(serializeUnit),
    hero: state.hero ? serializeUnit(state.hero) : null,
    discountSeedMap: { ...state.discountSeedMap },
    relics: [...(state.relics || [])],
    relicDraftsEarned: state.relicDraftsEarned || 0,
    pendingRelicChoices: state.pendingRelicChoices ? [...state.pendingRelicChoices] : null
  };
}

export function deserializeState(snapshot, saveMgr, rebuildTowerStats, rebuildHeroStats) {
  if (!snapshot || !snapshot.mapId || !snapshot.modeId) return null;
  const state = createMatchState({
    mapId: snapshot.mapId,
    modeId: snapshot.modeId,
    heroId: snapshot.heroId,
    seed: snapshot.seed,
    challengeKey: snapshot.challengeKey
  }, saveMgr);

  state.wave = snapshot.wave || 0;
  state.targetWave = snapshot.targetWave || state.mode.targetWave;
  state.endlessMode = !!snapshot.endlessMode;
  state.wonOnce = !!snapshot.wonOnce;
  state.gold = snapshot.gold ?? state.gold;
  state.goldEarned = snapshot.goldEarned ?? state.gold;
  state.lives = snapshot.lives ?? state.lives;
  state.maxLives = snapshot.maxLives ?? state.maxLives;
  state.wardShield = snapshot.wardShield ?? state.wardShield;
  state.maxWard = snapshot.maxWard ?? state.maxWard;
  state.activeGateLane = snapshot.activeGateLane || 0;
  state.mapMechCd = snapshot.mapMechCd || 0;
  state.nextId = snapshot.nextId || 100;
  state.kills = snapshot.kills || 0;
  state.totalDamage = snapshot.totalDamage || 0;
  state.bossesDefeated = snapshot.bossesDefeated || 0;
  state.obstaclesCleared = snapshot.obstaclesCleared || 0;
  state.mapMechUses = snapshot.mapMechUses || 0;
  state.abilitiesUsed = snapshot.abilitiesUsed || 0;
  state.xpEarned = snapshot.xpEarned || 0;
  state.towerXpEarned = { ...(snapshot.towerXpEarned || {}) };
  state.newTowers = [...(snapshot.newTowers || [])];
  state.freeMarksmanUsed = !!snapshot.freeMarksmanUsed;
  state.peakGold = snapshot.peakGold || state.gold;
  state.matchTime = snapshot.matchTime || 0;
  state.damageByType = { ...state.damageByType, ...(snapshot.damageByType || {}) };
  state.discountSeedMap = { ...(snapshot.discountSeedMap || {}) };
  state.relics = Array.isArray(snapshot.relics) ? [...snapshot.relics] : [];
  state.relicDraftsEarned = snapshot.relicDraftsEarned || 0;
  state.pendingRelicChoices = Array.isArray(snapshot.pendingRelicChoices) && snapshot.pendingRelicChoices.length ? [...snapshot.pendingRelicChoices] : null;

  const clearedSet = new Set(snapshot.clearedObstacles || []);
  for (const ob of state.obstacles) {
    if (clearedSet.has(ob.id)) ob.cleared = true;
  }

  state.towers = [];
  for (const td of (snapshot.towers || [])) {
    if (!TOWER_DEFS[td.defId]) continue;
    const t = createTower({
      id: td.id, defId: td.defId, x: td.x, y: td.y, angle: td.angle || 0,
      tiers: td.tiers || [0, 0, 0],
      targetMode: td.targetMode || 'First',
      invested: td.invested || TOWER_DEFS[td.defId].cost,
      kills: td.kills || 0,
      damage: td.damage || 0,
      bankBalance: td.bankBalance || 0,
      elevated: !!td.elevated,
      ascended: td.ascended || 0,
      abilityCd: td.abilityCd || 0
    });
    if (rebuildTowerStats) rebuildTowerStats(state, t, saveMgr);
    state.towers.push(t);
  }

  if (snapshot.hero && HERO_DEFS[snapshot.hero.defId]) {
    const hd = snapshot.hero;
    const h = {
      id: hd.id,
      defId: hd.defId,
      isHero: true,
      x: hd.x,
      y: hd.y,
      angle: hd.angle || 0,
      level: hd.level || 1,
      xp: hd.xp || 0,
      targetMode: hd.targetMode || 'First',
      invested: hd.invested || HERO_DEFS[hd.defId].cost,
      kills: hd.kills || 0,
      damage: hd.damage || 0,
      elevated: !!hd.elevated,
      cd: 0, summonTimer: 3, jamTimer: 0, slowTimer: 0,
      recoil: 0, muzzleFlash: 0,
      abCd: hd.abCd || {},
      dmgBreakdown: {}
    };
    if (rebuildHeroStats) rebuildHeroStats(state, h, saveMgr);
    state.hero = h;
  }

  return state;
}

export function getCostDiscountFactor(state, tower) {
  let disc = hasRelic(state, 'relic_architect') ? 0.12 : 0;
  // Aura discounts from nearby Commanders, Orin, etc.
  for (const other of state.towers) {
    if (other.id === tower.id || !other.auraDiscount) continue;
    const dist = Math.hypot(other.x - tower.x, other.y - tower.y);
    if (dist <= other.range) disc = Math.max(disc, other.auraDiscount);
  }
  if (state.hero && state.hero.auraDiscount) {
    const dist = Math.hypot(state.hero.x - tower.x, state.hero.y - tower.y);
    if (dist <= state.hero.range) disc = Math.max(disc, state.hero.auraDiscount);
  }
  return Math.max(0.55, 1 - disc);
}

export function getTowerBaseCost(state, defId, saveMgr) {
  const def = TOWER_DEFS[defId];
  if (!def) return 0;
  if (defId === 'marksman' && !state.freeMarksmanUsed && getTalentBonus(saveMgr?.profile, 'tac_first') > 0) {
    return 0;
  }
  return Math.max(0, Math.round(def.cost * state.mode.costMult));
}

export function getUpgradeCost(state, tower, pathIdx, saveMgr) {
  const def = TOWER_DEFS[tower.defId];
  if (!def) return Infinity;
  const curTier = tower.tiers[pathIdx];
  if (curTier >= 5) return Infinity;
  const tierDef = def.paths[pathIdx].tiers[curTier];
  let mult = state.mode.costMult * getCostDiscountFactor(state, tower);
  if (state.mode.randomized) {
    const k = `${tower.defId}:${pathIdx}:${curTier}`;
    if (state.discountSeedMap[k] === undefined) {
      let h = 0;
      const str = `${state.seed}:${k}`;
      for (let i = 0; i < str.length; i++) h = ((h * 31) + str.charCodeAt(i)) | 0;
      state.discountSeedMap[k] = 0.85 + (Math.abs(h) % 31) / 100; // 0.85 .. 1.15
    }
    mult *= state.discountSeedMap[k];
  }
  return Math.max(25, Math.round((tierDef.cost * mult) / 5) * 5);
}

export { ECONOMY };
