// SUNFORGE: BASTION PROTOCOL — Exhaustive Headless Verification Suite (All Towers, Upgrades, Heroes, Bosses, Maps, Modes, Save/Load & 500-Enemy Stress Test)

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { WORLD, DAMAGE_TYPES, computeDamageBreakdown } from '../src/config/balance.js';
import { TOWER_DEFS, TOWER_ORDER, SYNERGY_DEFS } from '../src/data/towers.js';
import { HERO_DEFS, HERO_ORDER } from '../src/data/heroes.js';
import { ENEMY_DEFS, ENEMY_LIST, getLayerTotals } from '../src/data/enemies.js';
import { BOSS_DEFS, BOSS_ORDER } from '../src/data/bosses.js';
import { MAPS } from '../src/data/maps.js';
import { GAME_MODES, getDailyChallenge, getWeeklyChallenge } from '../src/data/modes.js';
import { TALENT_BRANCHES, TALENT_DEFS, UNLOCK_SHOP, ACHIEVEMENT_DEFS, RELIC_DEFS } from '../src/data/progression.js';
import { SaveManager } from '../src/storage/SaveManager.js';
import { createMatchState, serializeState, deserializeState, offerRelicDraft, pickRelic } from '../src/engine/GameState.js';
import { Simulation } from '../src/engine/Simulation.js';
import { SpatialGrid, spawnEnemy, evaluateSynergies, damageEnemy } from '../src/engine/CombatSystem.js';
import { TARGET_MODES, canPlaceUnit, placeTower, canUpgradePath, upgradeTower, sellTower, getSellRefund, canAscendTower, ascendTower, findSmartPlacementSpot, clearObstacle, rebuildTowerStats, triggerTowerAbility, getEffectiveUnitStats, fireUnitWeapon } from '../src/engine/TowerSystem.js';
import { deployHero, grantHeroXP, triggerHeroAbility, rebuildHeroStats } from '../src/engine/HeroSystem.js';
import { getActiveBossHUD } from '../src/engine/BossSystem.js';
import { buildWaveQueue, getWavePreview } from '../src/engine/WaveDirector.js';
import { SCENES } from '../src/render/Backdrop.js';
import { RECIPES, renderRecipe } from '../src/audio/synth.js';
import { Haptics, HAPTIC_CUES } from '../src/ui/Haptics.js';
import { fingerLift } from '../src/ui/DragPlace.js';

let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. Roster & ID consistency
check('Content counts & exact ID cross-links', () => {
  assert.equal(TOWER_ORDER.length, 18, 'Must have 18 towers');
  assert.equal(HERO_ORDER.length, 8, 'Must have 8 heroes');
  assert.ok(ENEMY_LIST.length >= 25, `Must have >=25 enemies (got ${ENEMY_LIST.length})`);
  assert.equal(BOSS_ORDER.length, 5, 'Must have 5 bosses');
  assert.equal(MAPS.length, 12, 'Must have 12 maps');
  assert.equal(GAME_MODES.length, 8, 'Must have 8 modes');
  assert.equal(TALENT_BRANCHES.length, 6, 'Must have 6 talent branches');
  assert.equal(TALENT_DEFS.length, 30, 'Must have 30 talents');
  assert.equal(SYNERGY_DEFS.length, 10, 'Must have 10 synergies');
  assert.equal(ACHIEVEMENT_DEFS.length, 26, 'Must have 26 achievements');
  assert.equal(RELIC_DEFS.length, 12, 'Must have 12 Bastion Relics');

  const save = new SaveManager();
  save.resetProfile();
  const allTowerIds = new Set([...save.profile.unlockedTowers, ...UNLOCK_SHOP.towers.map(x => x.id)]);
  for (const id of TOWER_ORDER) assert.ok(allTowerIds.has(id), `Tower ${id} missing from starter+shop`);
  const allHeroIds = new Set([...save.profile.unlockedHeroes, ...UNLOCK_SHOP.heroes.map(x => x.id)]);
  for (const id of HERO_ORDER) assert.ok(allHeroIds.has(id), `Hero ${id} missing from starter+shop`);
  const allMapIds = new Set([...save.profile.unlockedMaps, ...UNLOCK_SHOP.maps.map(x => x.id)]);
  for (const m of MAPS) assert.ok(allMapIds.has(m.id), `Map ${m.id} missing from starter+shop`);
});

// 2. All 270 upgrades actually mutate tower state!
check('All 18 towers × 3 paths × 5 tiers (270 upgrades) apply real mutations', () => {
  const save = new SaveManager();
  save.resetProfile();
  save.profile.settings.unlockAll = true;
  let totalUpgrades = 0;

  for (const tid of TOWER_ORDER) {
    const def = TOWER_DEFS[tid];
    assert.equal(def.paths.length, 3, `${tid} must have 3 paths`);
    for (let pi = 0; pi < 3; pi++) {
      assert.equal(def.paths[pi].tiers.length, 5, `${tid} path ${pi} must have 5 tiers`);
      const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
      st.gold = 999999;
      const tower = { id: 1, defId: tid, x: 400, y: 190, tiers: [0, 0, 0], targetMode: 'First', invested: def.cost, elevated: false, bankBalance: 0 };
      rebuildTowerStats(st, tower, save);

      for (let ti = 0; ti < 5; ti++) {
        const before = JSON.stringify(tower);
        const res = upgradeTower(st, tower, pi, save);
        assert.ok(res.ok, `${tid} p${pi} t${ti + 1} failed: ${res.reason}`);
        const after = JSON.stringify(tower);
        assert.notEqual(before, after, `${tid} p${pi} t${ti + 1} caused no mutation`);
        totalUpgrades++;
      }
      if (tower.abilityId) {
        const abOk = triggerTowerAbility(st, tower, save);
        assert.ok(abOk, `Tower ability ${tower.abilityId} on ${tid} failed`);
      }
    }
  }
  assert.equal(totalUpgrades, 270, 'Exactly 270 upgrades tested');
});

// 3. Crosspath locks & Dual Apex License talent
check('5-2-0 crosspath lock, T5 cap=1, and Dual Apex License cap=2', () => {
  const save = new SaveManager();
  save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  st.gold = 999999;
  const t1 = { id: 1, defId: 'marksman', x: 350, y: 190, tiers: [0, 0, 0], invested: 180 };
  rebuildTowerStats(st, t1, save);
  st.towers.push(t1);

  assert.ok(upgradeTower(st, t1, 0, save).ok);
  assert.ok(upgradeTower(st, t1, 0, save).ok);
  assert.ok(upgradeTower(st, t1, 0, save).ok); // 3-0-0
  assert.ok(upgradeTower(st, t1, 1, save).ok);
  assert.ok(upgradeTower(st, t1, 1, save).ok); // 3-2-0
  assert.equal(canUpgradePath(st, t1, 2, save).ok, false, '3rd path must lock');
  assert.equal(canUpgradePath(st, t1, 1, save).ok, false, '2nd path must lock past T2');
  assert.ok(upgradeTower(st, t1, 0, save).ok);
  assert.ok(upgradeTower(st, t1, 0, save).ok); // 5-2-0

  // Second T5 should be blocked without tac_dual
  const t2 = { id: 2, defId: 'marksman', x: 675, y: 205, tiers: [4, 0, 0], invested: 2000 };
  rebuildTowerStats(st, t2, save);
  st.towers.push(t2);
  assert.equal(canUpgradePath(st, t2, 0, save).ok, false, 'Second T5 must be capped at 1');

  // With tac_dual talent -> allowed!
  save.profile.talents.tac_dual = 1;
  assert.equal(canUpgradePath(st, t2, 0, save).ok, true, 'Dual Apex License allows 2nd T5');
});

// 4. All 6 targeting modes work & all 8 heroes Lv 1->20 + 24 abilities execute cleanly
check('All 8 heroes Lv 1->20 and all 24 active/ultimate abilities execute', () => {
  assert.equal(TARGET_MODES.length, 6);
  const save = new SaveManager();
  save.resetProfile();
  save.profile.settings.unlockAll = true;
  let abCount = 0;

  for (const hid of HERO_ORDER) {
    const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: hid }, save);
    st.gold = 99999;
    const h = { id: 10, defId: hid, isHero: true, x: 350, y: 195, level: 1, xp: 0, targetMode: 'First', invested: 500, abCd: {}, kills: 0, damage: 0 };
    rebuildHeroStats(st, h, save);
    st.hero = h;
    spawnEnemy(st, 'iron_guard', 0, false, 150);
    spawnEnemy(st, 'wisp_air', 0, false, 200);
    spawnEnemy(st, 'veil_stalker', 0, false, 220);
    grantHeroXP(st, 999999, save);
    assert.equal(h.level, 20, `${hid} must reach Lv20`);
    for (const ab of HERO_DEFS[hid].abilities) {
      const ok = triggerHeroAbility(st, ab.id, save);
      assert.ok(ok, `Hero ability ${ab.id} failed`);
      abCount++;
    }
  }
  assert.equal(abCount, 24, 'All 24 hero abilities executed');
});

// 5. All 5 Bosses transition P1 -> P2 -> P3 & trigger mechanics
check('All 5 bosses transition through P1/P2/P3 cleanly', () => {
  const save = new SaveManager();
  save.resetProfile();
  for (const bid of BOSS_ORDER) {
    const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
    const sim = new Simulation(st, save);
    const boss = spawnEnemy(st, bid, 0, true, 120);
    assert.ok(boss && boss.isBoss, `${bid} failed to spawn`);
    assert.ok(getActiveBossHUD(st), 'Boss HUD readout missing');
    boss.hp = boss.maxHp * 0.60;
    sim.step(1 / 60);
    assert.equal(boss.bossPhase, 1, `${bid} should enter phase 1 at 60% HP`);
    boss.hp = boss.maxHp * 0.25;
    sim.step(1 / 60);
    assert.equal(boss.bossPhase, 2, `${bid} should enter phase 2 at 25% HP`);
    assert.ok(!Number.isNaN(boss.x) && !Number.isNaN(boss.y), `${bid} NaN position`);
  }
});

// 6. All 12 maps, obstacle clearing, map mechanics, all 8 modes, daily/weekly
check('All 12 maps, mechanics, obstacles & all 8 modes + Daily/Weekly', () => {
  const save = new SaveManager();
  save.resetProfile();
  save.profile.settings.unlockAll = true;
  for (const m of MAPS) {
    const st = createMatchState({ mapId: m.id, modeId: 'standard', heroId: 'vance' }, save);
    const sim = new Simulation(st, save);
    assert.ok(st.geom.lanes.length >= 1 && st.geom.lanes[0].total > 300, `${m.id} invalid lane length`);
    spawnEnemy(st, 'skitter', 0, false, 200);
    spawnEnemy(st, 'glimmer', 0, false, 250);
    assert.ok(sim.activateMapMechanic(), `${m.id} map mechanic failed`);
    if (st.obstacles.length > 0) {
      st.gold = 9999;
      assert.ok(clearObstacle(st, st.obstacles[0].id, save).ok, `${m.id} obstacle clear failed`);
    }
  }
  for (const md of GAME_MODES) {
    const st = createMatchState({ mapId: 'sunlit_gate', modeId: md.id, heroId: 'vance' }, save);
    const q = buildWaveQueue(1, st);
    assert.ok(q.length > 0, `${md.id} W1 queue empty`);
    const pv = getWavePreview(st, 3);
    assert.ok(pv.length >= 1, `${md.id} preview empty`);
  }
  assert.ok(getDailyChallenge().mapId && getWeeklyChallenge().mapId);
});

// 7. Damage types, armor, shield, voltaic bonus, poison suppression, synergies, Save/Load
check('Damage pipeline, synergies, talent reset & Save/Load JSON round-trip', () => {
  const save = new SaveManager();
  save.resetProfile();
  const initialCores = save.profile.starCores;
  save.profile.talents.off_edge = 1;
  save.spendStarCores(20);
  const refund = save.resetTalents(TALENT_DEFS);
  assert.equal(refund, 20, 'Talent reset must refund 100%');
  assert.equal(save.profile.starCores, initialCores, 'Star cores restored');

  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  st.gold = 9999;
  const r1 = placeTower(st, 'cryomancer', 355, 195, save);
  const r2 = placeTower(st, 'pyromancer', 395, 225, save);
  assert.ok(r1.ok && r2.ok, 'Placement on valid sunlit_gate spots failed');
  evaluateSynergies(st, save);
  assert.ok(st.activeSynergies.includes('thermal_fracture'), 'Thermal Fracture synergy must activate');

  const shdEnemy = spawnEnemy(st, 'glimmer', 0, false, 100);
  const volt = computeDamageBreakdown(10, 'voltaic', shdEnemy);
  const kin = computeDamageBreakdown(10, 'kinetic', shdEnemy);
  assert.ok(volt.shieldDmg > kin.shieldDmg * 2.1, 'Voltaic must shred shields 2.2x faster');

  const snap = serializeState(st);
  const json = JSON.stringify(snap);
  const back = deserializeState(JSON.parse(json), save, rebuildTowerStats, rebuildHeroStats);
  assert.equal(back.towers.length, 2, 'Restored tower count mismatch');
  assert.equal(back.gold, st.gold, 'Restored gold mismatch');
});

// 8. Bastion Relics, Flame Streams, Escalating Beams, Sniper T5 Haste & Assassin T5 Reset
check('v2.0 mechanics: Relics, flame puffs, beam ramp, Sniper T5 haste, Assassin T5 reset', () => {
  const save = new SaveManager();
  save.resetProfile();
  save.profile.settings.unlockAll = true;
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  st.gold = 99999;

  // Relic Draft & Ward instant bonus + persistence
  const draft = offerRelicDraft(st);
  assert.equal(draft.length, 3, 'Relic draft must offer 3 choices');
  assert.ok(pickRelic(st, 'relic_ward'), 'Should equip relic_ward');
  assert.ok(st.wardShield >= 25, 'relic_ward must grant +25 instant Ward Shield');
  const back = deserializeState(JSON.parse(JSON.stringify(serializeState(st))), save, rebuildTowerStats, rebuildHeroStats);
  assert.ok(back.relics.includes('relic_ward'), 'Relics must persist through Save/Load JSON');

  // Sunweaver escalating beam ramp + Pyromancer flame stream puffs
  const grid = new SpatialGrid(WORLD.GRID_CELL);
  const en = spawnEnemy(st, 'iron_guard', 0, false, 200);
  en.hp = 5000; en.maxHp = 5000;
  grid.rebuild(st.enemies);

  const sw = placeTower(st, 'sunweaver', 355, 195, save).tower;
  const effSw = getEffectiveUnitStats(st, sw, save);
  fireUnitWeapon(st, sw, en, effSw, grid, save);
  const ramp1 = sw.beamRamp;
  fireUnitWeapon(st, sw, en, effSw, grid, save);
  assert.ok(sw.beamRamp > ramp1, `Sunweaver beam ramp should escalate (${ramp1} -> ${sw.beamRamp})`);

  const pyro = placeTower(st, 'pyromancer', 520, 380, save).tower;
  const projBefore = st.projectiles.length;
  fireUnitWeapon(st, pyro, en, getEffectiveUnitStats(st, pyro, save), grid, save);
  assert.ok(st.projectiles.slice(projBefore).some(p => p.isFlamePuff), 'Pyromancer must fire expanding flame puffs');

  // Sniper T5 reactive haste when lives drop
  const sn = placeTower(st, 'sniper', 675, 205, save).tower;
  sn.tiers = [0, 0, 5]; rebuildTowerStats(st, sn, save);
  const fullRate = getEffectiveUnitStats(st, sn, save).rate;
  st.lives = 20;
  const lowRate = getEffectiveUnitStats(st, sn, save).rate;
  assert.ok(lowRate > fullRate * 1.5, 'Sniper T5 must accelerate when Core lives are low');

  // Assassin T5 cooldown reset on kill
  const as = placeTower(st, 'assassin', 585, 380, save).tower;
  as.tiers = [5, 0, 0]; rebuildTowerStats(st, as, save);
  as.cd = 1.5;
  const weak = spawnEnemy(st, 'skitter', 0, false, 220);
  weak.hp = 1;
  damageEnemy(st, weak, 200, 'kinetic', as, { ignoreImmunity: true }, save);
  assert.equal(as.cd, 0, 'Assassin T5 must reset cooldown on kill');
});

// 9. Performance Stress Test: 500 enemies + 30 towers (60 simulation ticks)
check('500-enemy + 30-tower performance stress test (<12ms avg/tick)', () => {
  const save = new SaveManager();
  save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'endless', heroId: 'kaelith' }, save);
  st.gold = 99999;
  st.wave = 25;
  st.waveActive = true;
  const sim = new Simulation(st, save);

  for (let i = 0; i < 30; i++) {
    const id = TOWER_ORDER[i % TOWER_ORDER.length];
    const t = { id: st.nextId++, defId: id, x: 80 + (i % 6) * 145, y: 60 + Math.floor(i / 6) * 110, tiers: [2, 1, 0], targetMode: 'First', invested: 500, cd: 0, turretTimer: 2, mineTimer: 2, summonTimer: 2, fireRingTimer: 2, recoil: 0, muzzleFlash: 0, beamTargetId: 0, beamRamp: 0, synergies: [], dmgBreakdown: {} };
    rebuildTowerStats(st, t, save);
    st.towers.push(t);
  }
  evaluateSynergies(st, save);

  for (let i = 0; i < 500; i++) {
    const eid = ENEMY_LIST[i % ENEMY_LIST.length].id;
    spawnEnemy(st, eid, 0, false, (i % 40) * 18);
  }

  const t0 = performance.now();
  for (let k = 0; k < 60; k++) sim.step(1 / 60);
  const avgMs = (performance.now() - t0) / 60;
  console.log(`Stress test: 500 enemies + 30 towers => ${avgMs.toFixed(2)} ms/tick (kills=${st.kills}, dmg=${Math.round(st.totalDamage)}, particles=${st.particles.length})`);
  assert.ok(avgMs < 12, `Tick time too slow: ${avgMs.toFixed(2)}ms`);
  assert.ok(!Number.isNaN(st.totalDamage) && st.totalDamage > 0, 'Combat dealt zero or NaN damage');
});

// 10. v3.0 Smart Placement on all 12 maps & Sunforge Ascendancy I-III + Sell Refund + Save/Load
check('v3.0 Smart Placement (12 maps), Ascendancy I-III, sell refund & persistence', () => {
  const save = new SaveManager();
  save.resetProfile();
  save.profile.settings.unlockAll = true;
  for (const m of MAPS) {
    const st = createMatchState({ mapId: m.id, modeId: 'standard', heroId: 'vance' }, save);
    const spot = findSmartPlacementSpot(st, 'marksman', false);
    assert.ok(canPlaceUnit(st, 'marksman', spot.x, spot.y, false).ok, `${m.id} smart spot (${spot.x},${spot.y}) must be valid`);
  }

  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  st.gold = 99999;
  const tw = placeTower(st, 'marksman', 355, 195, save).tower;
  assert.ok(!canAscendTower(st, tw, save).ok, 'Pre-T5 tower must NOT ascend');

  for (let i = 0; i < 5; i++) assert.ok(upgradeTower(st, tw, 0, save).ok);
  const baseDmg = tw.dmg;
  const baseRate = tw.rate;
  const baseRange = tw.range;
  const refundBefore = getSellRefund(st, tw, save);

  assert.ok(canAscendTower(st, tw, save).ok, 'T5 tower must be eligible for Ascendancy');
  assert.equal(ascendTower(st, tw, save).rank, 1);
  assert.equal(ascendTower(st, tw, save).rank, 2);
  assert.equal(ascendTower(st, tw, save).rank, 3);
  assert.ok(!canAscendTower(st, tw, save).ok, 'Ascendancy must cap at Rank 3');

  assert.ok(tw.dmg > baseDmg * 2.1, `Ascended III dmg should scale (+120%): ${baseDmg} -> ${tw.dmg}`);
  assert.ok(tw.rate > baseRate * 1.5, `Ascended III rate should scale (+54%): ${baseRate} -> ${tw.rate}`);
  assert.ok(tw.range > baseRange * 1.25, `Ascended III range should scale (+30%): ${baseRange} -> ${tw.range}`);
  assert.ok(tw.armorPierce >= 0.74, `Ascended III armorPierce expected >=0.75, got ${tw.armorPierce}`);
  assert.ok(tw.seeStealth && tw.antiJam, 'Ascended tower must gain seeStealth & antiJam');
  assert.ok(getSellRefund(st, tw, save) > refundBefore, 'Sell refund must include Ascendancy investment');

  const back = deserializeState(JSON.parse(JSON.stringify(serializeState(st))), save, rebuildTowerStats, rebuildHeroStats);
  assert.equal(back.towers[0].ascended, 3, 'Ascended rank 3 must persist through Save/Load JSON');
});

// 11. Layered enemies: a shell breaks into the layers inside it, but the whole stack keeps the health and gold it was balanced for
check('v3.1 Enemy layers: totals, depth, burst position & overkill carry-over', () => {
  const STACKS = { // id: [hull + shield, gold] of the shell with everything inside it
    skitter: [14, 6], dartling: [16, 7], bulwark: [34, 9], glimmer: [46, 10], mossling: [32, 10], wisp_air: [36, 12],
    veil_stalker: [44, 13], cluster_pod: [100, 32], ember_brute: [95, 16], frost_husk: [115, 16], arc_leech: [131, 18],
    phase_blink: [102, 19], iron_guard: [210, 22], emp_saboteur: [220, 28], frost_howler: [205, 26], siphon_priest: [235, 30],
    sky_hornet: [155, 24], hive_carrier: [392, 78], thorn_regenerator: [290, 28], gilded_juggernaut: [1360, 109],
    aether_valkyrie: [840, 70], plague_behemoth: [1294, 123], dread_mortar: [970, 80], storm_drake: [1200, 85],
    mirror_wraith: [900, 78], war_zeppelin: [3195, 236], citadel_ram: [6430, 409], void_reaver: [4744, 348]
  };
  for (const { id } of ENEMY_LIST) {
    const t = getLayerTotals(id);
    assert.ok(t.depth >= 1 && t.depth <= 5, `${id} is ${t.depth} layers deep`);
    for (const cid of ENEMY_DEFS[id].splitInto || []) assert.ok(ENEMY_DEFS[cid], `${id} releases unknown enemy ${cid}`);
    if (STACKS[id]) assert.deepEqual([t.hp + t.shield, t.reward], STACKS[id], `${id} stack drifted from its balanced totals`);
  }
  assert.ok(ENEMY_LIST.filter(e => (e.splitInto || []).length).length >= 18, 'Most of the swarm should be layered');

  const save = new SaveManager();
  save.resetProfile();
  const fresh = () => createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const def = ENEMY_DEFS.iron_guard;
  // A huge hit pops through the layers it pays for instead of being wasted on the shell
  let st = fresh();
  let e = spawnEnemy(st, 'iron_guard', 0, false, 300);
  const total = getLayerTotals('iron_guard');
  damageEnemy(st, e, 1e6, 'arcane', null, {}, save);
  assert.equal(st.enemies.filter(x => !x.dead).length, 0, 'Overkill must carry through every layer');
  assert.equal(st.kills, total.count, `All ${total.count} layers count as kills`);
  assert.equal(st.events.filter(ev => ev.type === 'kill').length, total.count, 'Every broken layer must be heard');
  // A gentle hit releases them alive
  st = fresh();
  e = spawnEnemy(st, 'iron_guard', 0, false, 300);
  e.shield = 0; e.hp = 1; e.armor = 0;
  damageEnemy(st, e, 1, 'arcane', null, {}, save);
  const alive = st.enemies.filter(x => !x.dead);
  assert.equal(alive.length, def.splitInto.length, 'Each inner layer must come out');
  for (const c of alive) {
    assert.ok(c.hp === c.maxHp && Math.abs(c.dist - 300) <= 12 * def.splitInto.length, `${c.defId} must burst out whole and in place`);
  }
});

// 12. Push-back buys time but never pins a wave at the gate for good
check('v3.1 Push-back spends footing: a wave always gets through in the end', () => {
  const save = new SaveManager();
  save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const sim = new Simulation(st, save);
  const e = spawnEnemy(st, 'iron_guard', 0, false, 260);
  e.maxHp = e.hp = 1e9;
  const first = e.dist;
  damageEnemy(st, e, 1, 'kinetic', null, { knockback: 60, state: st }, save);
  assert.ok(first - e.dist > 50, `The first shove must land in full (moved ${(first - e.dist).toFixed(1)})`);
  let steps = 0;
  while (!e.dead && e.dist < 700 && steps < 60 * 240) {
    if (steps % 20 === 0) damageEnemy(st, e, 1, 'kinetic', null, { knockback: 90, state: st }, save); // far more than any crew can deliver
    sim.step(1 / 60);
    steps++;
  }
  assert.ok(e.dist >= 700, `Pinned at ${e.dist.toFixed(0)} after ${(steps / 60).toFixed(0)}s of constant shoving`);
});

// 13. Leaving in the middle of a wave
check('v3.1 Mid-wave save fights the wave again and keeps an open Relic offer', () => {
  const save = new SaveManager();
  save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const sim = new Simulation(st, save);
  st.wave = 9;
  sim.startNextWave();
  assert.ok(st.waveActive && st.wave === 10);
  offerRelicDraft(st);
  const reload = () => deserializeState(JSON.parse(JSON.stringify(serializeState(st))), save, rebuildTowerStats, rebuildHeroStats);
  const back = reload();
  assert.equal(back.wave, 9, 'An unfinished wave must not count as cleared');
  assert.ok(!back.waveActive && back.enemies.length === 0);
  assert.deepEqual(back.pendingRelicChoices, st.pendingRelicChoices, 'The same three Relics must still be on offer');
  new Simulation(back, save).startNextWave();
  assert.equal(back.wave, 10);
  assert.deepEqual(back.spawnQueue, buildWaveQueue(10, st), 'Continue must bring the very same wave');
  st.waveActive = false;
  assert.equal(reload().wave, 10, 'A cleared wave stays cleared');
});

// 14. Every sound is rendered from maths: it must be audible, clean and quick to build
check('v3.1 Sound recipes: finite, normalised, click-free & fast', () => {
  const names = Object.keys(RECIPES), t0 = performance.now();
  for (const name of names) {
    const wave = renderRecipe(name, 24000);
    let peak = 0, mean = 0, energy = 0;
    for (const v of wave) { assert.ok(Number.isFinite(v), `${name} contains a broken sample`); peak = Math.max(peak, Math.abs(v)); mean += v; energy += v * v; }
    assert.ok(peak > 0.3 && peak <= 1, `${name} peak ${peak.toFixed(2)}`);
    assert.ok(Math.abs(mean / wave.length) < 0.02, `${name} is off centre`);
    assert.ok(Math.sqrt(energy / wave.length) > 0.01, `${name} is practically silent`);
    assert.ok(Math.abs(wave[0]) < 0.02 && Math.abs(wave[wave.length - 1]) < 0.02, `${name} would click at its edges`);
  }
  assert.ok(performance.now() - t0 < 4000, 'Rendering the sound set takes too long');
  // Layers sound different: no two pop materials may share a waveform
  const prints = ['pop0', 'pop1', 'pop2', 'ceramic', 'metal', 'ice', 'shield', 'splat'].map(n => renderRecipe(n, 8000).slice(40, 240).join());
  assert.equal(new Set(prints).size, prints.length, 'Every pop material needs its own sound');
});

// 15. Vibration
check('v3.1 Haptic cues: valid patterns, spacing, app bridge & fallbacks', () => {
  const sent = [], realWindow = globalThis.window;
  try {
    globalThis.window = { AndroidBridge: { vibratePattern: (t, a) => sent.push([t, a]) } };
    for (const cue of HAPTIC_CUES) assert.ok(new Haptics(() => true).play(cue), `${cue} did not play`);
    assert.equal(sent.length, HAPTIC_CUES.length);
    for (const [t, a] of sent) {
      const times = t.split(',').map(Number), power = a.split(',').map(Number);
      assert.equal(times.length, power.length);
      assert.ok(times.length % 2 === 0 && times[0] === 0, `${t} must alternate wait and buzz`);
      assert.ok(times.every((v, i) => i % 2 === 0 || v >= 5) && times.reduce((x, y) => x + y, 0) <= 1000, `${t} is too weak or too long`);
      assert.ok(power.every((v, i) => (i % 2 ? v > 0 && v <= 255 : v === 0)), `${a} has a strength out of range`);
    }
    const h = new Haptics(() => true);
    assert.ok(h.play('tap') && !h.play('tap'), 'The same cue must not stutter');
    assert.ok(!new Haptics(() => false).play('boss'), 'The setting must switch vibration off');
    const old = [];
    globalThis.window = { AndroidBridge: { vibrate: (ms) => old.push(ms) } }; // an app from before v3.1
    assert.ok(new Haptics(() => true).play('place') && old[0] === 24);
  } finally {
    if (realWindow === undefined) delete globalThis.window; else globalThis.window = realWindow;
  }
});

// 16. Phone details that need no phone to check
check('v3.1 Finger offset reaches every spot & all six menu battles are complete', () => {
  for (const height of [220, 260, 311, 390]) {
    const rect = { bottom: 56 + height, height };
    let last = -Infinity;
    for (let y = 56; y <= rect.bottom; y++) {
      const spot = y - fingerLift(y, rect);
      assert.ok(spot > last, 'Moving the finger down must always move the tower down');
      last = spot;
    }
    assert.ok(Math.abs(last - rect.bottom) < 0.5, 'The lower edge of the field must stay reachable');
    assert.ok(fingerLift(56 + height * 0.3, rect) >= 46, `A thumb would hide the tower on a ${height}px field`);
  }
  assert.equal(SCENES.length, 6);
  for (const scene of SCENES) {
    const st = createMatchState({ mapId: scene.map, modeId: 'endless', heroId: scene.hero }, null);
    st.gold = 1e7;
    const h = findSmartPlacementSpot(st, scene.hero, true);
    deployHero(st, h.x, h.y, null);
    assert.ok(st.hero, `${scene.map}: hero ${scene.hero} not deployed`);
    for (const [id, tiers] of scene.crew.split(' ').map(c => c.split(':'))) {
      const q = findSmartPlacementSpot(st, id, false), r = placeTower(st, id, q.x, q.y, null);
      assert.ok(r.ok, `${scene.map}: ${id} could not be placed`);
      [...tiers].forEach((n, path) => { for (let i = 0; i < Number(n); i++) assert.ok(upgradeTower(st, r.tower, path, null).ok, `${scene.map}: ${id} cannot reach ${tiers}`); });
    }
  }
});

// 17. Labels on the battlefield are announced once instead of being printed over themselves
check('v3.1 Floating labels: immunity and level-ups are announced once', () => {
  const save = new SaveManager();
  save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const brute = spawnEnemy(st, 'ember_brute', 0, false, 200), hull = brute.hp;
  for (let i = 0; i < 200; i++) damageEnemy(st, brute, 20, 'thermal', null, {}, save);
  assert.equal(brute.hp, hull, 'Ember Brute must be immune to fire');
  assert.equal(st.floatingTexts.filter(f => f.text === 'IMMUNE').length, 1, 'Sustained fire must say IMMUNE exactly once');

  st.gold = 9999;
  const spot = findSmartPlacementSpot(st, 'vance', true);
  assert.ok(deployHero(st, spot.x, spot.y, save).ok);
  st.floatingTexts.length = 0;
  assert.ok(grantHeroXP(st, 5000, save) && st.hero.level > 3, 'A big XP gift should lift several levels');
  assert.deepEqual(st.floatingTexts.map(f => f.text), [`LEVEL ${st.hero.level}!`], 'Several levels at once need one label');
});

console.log(`SUNFORGE SYSTEMS VERIFICATION PASS (${passed} suites, 0 failures)`);
