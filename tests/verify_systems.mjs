// Tests the simulation without a browser. Run: node tests/verify_systems.mjs

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { WORLD, DAMAGE_TYPES, computeDamageBreakdown } from '../src/config/balance.js';
import { TOWER_DEFS, TOWER_ORDER, SYNERGY_DEFS } from '../src/data/towers.js';
import { HERO_DEFS, HERO_ORDER, nextHeroReward } from '../src/data/heroes.js';
import { ENEMY_DEFS, ENEMY_LIST, getLayerTotals } from '../src/data/enemies.js';
import { BOSS_DEFS, BOSS_ORDER } from '../src/data/bosses.js';
import { MAPS } from '../src/data/maps.js';
import { ROUNDS } from '../src/data/rounds.js';
import { GAME_MODES, getDailyChallenge, getWeeklyChallenge } from '../src/data/modes.js';
import { TALENT_BRANCHES, TALENT_DEFS, TOWER_LEVELS, UPGRADE_XP, UNLOCK_SHOP, ACHIEVEMENT_DEFS, RELIC_DEFS } from '../src/data/progression.js';
import { SaveManager } from '../src/storage/SaveManager.js';
import { createMatchState, serializeState, deserializeState, offerRelicDraft, pickRelic } from '../src/engine/GameState.js';
import { Simulation } from '../src/engine/Simulation.js';
import { SpatialGrid, spawnEnemy, evaluateSynergies, damageEnemy, applyStatus, jamTower } from '../src/engine/CombatSystem.js';
import { TARGET_MODES, canPlaceUnit, placeTower, canUpgradePath, upgradeTower, sellTower, getSellRefund, canAscendTower, ascendTower, findSmartPlacementSpot, clearObstacle, rebuildTowerStats, triggerTowerAbility, getEffectiveUnitStats, fireUnitWeapon, towerAvailability, getWaveIncome, processWaveEconomy, ABILITY_META } from '../src/engine/TowerSystem.js';
import { deployHero, grantHeroXP, triggerHeroAbility, rebuildHeroStats } from '../src/engine/HeroSystem.js';
import { getActiveBossHUD } from '../src/engine/BossSystem.js';
import { isPointInWater, nearestTrackPoint, posAtDist } from '../src/engine/PathSystem.js';
import { buildWaveQueue, getWavePreview, getRound, getRoundHint, getHpScaleForWave, getBossHpScale } from '../src/engine/WaveDirector.js';
import { SCENES } from '../src/render/Backdrop.js';
import { LANDMARKS } from '../src/render/Scenery.js';
import { RECIPES, renderRecipe } from '../src/audio/synth.js';
import { glyph } from '../src/ui/Glyphs.js';
import { Haptics, HAPTIC_CUES } from '../src/ui/Haptics.js';
import { fingerLift } from '../src/ui/DragPlace.js';

let passed = 0, failed = 0; // ALL=1 runs every suite and lists all failures; without it the first one stops the run
function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    if (!process.env.ALL) throw err;
    console.error(err.message, (err.stack.match(/verify_systems\.mjs:\d+/g) || []).slice(0, 3).join(' '));
    failed++;
    process.exitCode = 1;
  }
}

// 1. Roster & ID consistency
check('Content counts & exact ID cross-links', () => {
  assert.equal(TOWER_ORDER.length, 21, 'Must have 21 towers');
  assert.deepEqual([...TOWER_ORDER].sort(), Object.keys(TOWER_DEFS).sort(), 'The shop order must list every tower once');
  assert.equal(new Set(TOWER_ORDER.map(id => TOWER_DEFS[id].hotkey)).size, 21, 'Every tower needs its own key');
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
  for (const id of TOWER_ORDER) assert.ok(TOWER_LEVELS[id] >= 1, `Tower ${id} has no unlock level`);
  assert.deepEqual(Object.keys(TOWER_LEVELS).sort(), [...TOWER_ORDER].sort(), 'Unlock levels must list exactly the towers');
  const allHeroIds = new Set([...save.profile.unlockedHeroes, ...UNLOCK_SHOP.heroes.map(x => x.id)]);
  for (const id of HERO_ORDER) assert.ok(allHeroIds.has(id), `Hero ${id} missing from starter+shop`);
  const allMapIds = new Set([...save.profile.unlockedMaps, ...UNLOCK_SHOP.maps.map(x => x.id)]);
  for (const m of MAPS) assert.ok(allMapIds.has(m.id), `Map ${m.id} missing from starter+shop`);
});

// 2. All 315 upgrades actually mutate tower state!
check('All 21 towers × 3 paths × 5 tiers (315 upgrades) apply real mutations', () => {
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
  assert.equal(totalUpgrades, 315, 'Exactly 315 upgrades tested');
});

// 2b. The texts are promises: every number in an upgrade text is read and compared with what the upgrade changes
check('One animal: every fighter is a cat, and no text names another one', () => {
  for (const d of Object.values(TOWER_DEFS)) { assert.match(d.name, / Cat$/, `${d.id} is not a cat`); assert.ok(d.name.startsWith(d.short.replace(/s$/, '')), d.id); }
  const other = /\b(fox|hedgehog|bear|penguin|owl|beaver|lizard|pig|sheep|otter|frog|lion|goose|geese|deer|badger|dog|rhino|rooster|rabbit|tortoise|quill|crow|wolf|eagle|animal)s?\b/i, found = [];
  const walk = (v, at) => { if (typeof v === 'string') { if (/[ A-Z]/.test(v) && other.test(v)) found.push(`${at}: ${v}`); } else if (v && typeof v === 'object') for (const [q, x] of Object.entries(v)) walk(x, `${at}.${q}`); };
  for (const [name, data] of Object.entries({ TOWER_DEFS, HERO_DEFS, ENEMY_DEFS, BOSS_DEFS, GAME_MODES })) walk(data, name);
  for (let n = 1; n <= 60; n++) walk(getRoundHint(n), `round ${n}`);
  assert.deepEqual(found, []);
});

check('Every number in all 315 upgrade texts matches the code', () => {
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, null);
  const pct = v => v / 100;
  // [wording, (after, before) => value, how the printed number reads]. Rules run in order, and each takes its words out of the text.
  const RULES = [
    [/Every (\d)(?:nd|rd) volley(?= adds)/, a => a.special.every], [/adds a cannonball that does (\d+) times/, a => (a.special.count === 1 ? a.special.mult : NaN)], [/adds two cannonballs that do (\d+) times/, a => (a.special.count === 2 ? a.special.mult : NaN)],
    [/the damage and bursts? (\d+) wide/, a => a.special.splash],
    // Neighbours first, because they share words with the tower's own numbers
    [/nearby Banker Cats earn (\d+)% more/i, a => a.mintAura, pct], [/recharge in (\d+)% less time/, a => 1 - a.auraCdMult, pct],
    [/Every 7s it throws a tonic to a nearby tower: (\d+)% more damage/, a => a.tonic.dmg, pct], [/ and (\d+)% more speed for 12s/, a => (a.tonic.cd === 7 && a.tonic.dur === 12 ? a.tonic.speed : NaN), pct],
    [/Towers? near|(?:Nearby towers|and) fire (\d+)% faster/i, a => a.auraSpeed, pct], [/Nearby towers(?: see stealth)? do (\d+)% more damage|(?<=fire \d+% faster(?:,| and) |^\W*(?:and|,) )do (\d+)% more damage/i, a => a.auraDmg, pct],
    [/does (\d+)% more damage to bosses/, a => a.globalBossDmg, pct], [/, fire (\d+)% faster/, a => a.auraSpeed, pct], [/(?:Nearby towers|,| and)+ do (\d+)% more damage(?! to)/, (a, b) => a.auraDmg || a.summonPower / b.summonPower - 1, pct],
    [/(?:towers|and|,) reach (\d+) further/, a => a.auraRange], [/ignore (\d+)% more armor/, a => a.auraArmor, pct], [/hit (\d+) more enemies(?: a shot|\.)/, a => a.auraPierce],
    [/nearby towers fly (\d+)% faster/, a => a.auraProjSpeed - 0, pct],
    [/pgrades (?:of nearby towers )?cost (\d+)% less/, a => a.auraDiscount, pct], [/all Sniper Cats shoot (\d+)% faster/, a => a.kindSpeed, pct],
    // Gold
    [/every kill on the map pays (\d+)% more/, a => a.globalGoldMult, pct], [/every kill in its range pays (\d+)% more/, a => a.harvesterBonus, pct],
    [/(?:kills in range|, kills) pay (\d+)% more/i, a => a.auraGold || a.harvesterBonus, pct],
    [/ts (?:other )?kills pay (\d+)% more/, (a, b) => a.killGoldBonus - b.killGoldBonus, pct],
    [/([\d,]+) more gold a round/, (a, b) => a.waveGold - b.waveGold], [/(\d+) gold a round for every tower/, a => a.townTax], [/and (\d+) for every tower in range/, a => a.townTax],
    [/sells for (\d+)% more/, a => a.sellBonus, pct], [/(\d+) lives when you buy it/, a => a.grantLives],
    [/Puts in (\d+) extra gold/, () => 85], [/grows (\d+)% (?:every|a) round/, a => a.bankRate, pct], [/holds ([\d,]+)/, a => a.bankCap],
    [/One in three enemies(?: it hits)? drops (\d+) extra gold/, a => a.transmuteGold], [/(\d+) gold for every elite or boss/, a => a.eliteBounty],
    [/(?:Every mine(?: that goes off)? pays|and pay) (\d+) gold/, a => a.trapGold],
    [/\+(\d+) ward a round/, (a, b) => a.wardPerWave - b.wardPerWave], [/\+(\d+) lives a round/, (a, b) => a.healPerWave - b.healPerWave],
    // Mines, turrets, helpers, bombs
    [/Clears jams every ([\d.]+)s instead of every 3.5s/, a => a.cleanseCd],
    [/bomb(?: on enemies below)? every ([\d.]+)s/, a => a.bombs.cd], [/(?:that does|Bombs do) (\d+) damage(?= and (?:burst|leave))/, a => (a.bombs ? a.bombs.dmg : NaN)],
    [/leave fire for 3.5s that does (\d+) damage a second/, a => a.bombs.fire], [/(?:Bombs do (?:\d+) damage )?and bursts? (\d+) wide(?=\. New ability|,| and|\.$)/, a => (a.bombs ? a.bombs.r : a.mineRadius)],
    [/(?<=more damage and )burst (\d+) wide/, a => a.mineRadius], [/Mines do (\d+) more/, (a, b) => a.mineDmg - b.mineDmg], [/and (\d+) more fit on the road|(\d+) more(?: mines)? fit on the road/, (a, b) => a.maxMines - b.maxMines],
    [/Lays mines in (\d+)% less time/, (a, b) => 1 - a.mineCd / b.mineCd, pct], [/Lays a mine every ([\d.]+)s/, a => a.mineCd], [/, up to (\d+)\. They do/, a => a.maxMines],
    [/ (\d+) damage, burst/, a => a.mineDmg], [/(\d+) wide, ignore/, a => a.mineRadius],
    [/nails on the road every ([\d.]+)s/, a => a.mineCd], [/(?:that do|Nails do) (\d+) damage(?! a)/, a => a.mineDmg],
    [/Turrets take (\d+)% less time to build/, (a, b) => 1 - a.turretCd / b.turretCd, pct], [/built in (\d+)% less time/, (a, b) => 1 - a.turretCd / b.turretCd, pct],
    [/Turrets shoot (\d+)% faster/, (a, b) => a.turretRate / b.turretRate - 1, pct], [/do (\d+) more damage/, (a, b) => a.turretDmg - b.turretDmg],
    [/(\d+) more (?:can stand|at a time)/, (a, b) => a.maxTurrets - b.maxTurrets], [/[Uu]p to (\d+) (?:plasma )?turrets/, a => a.maxTurrets], [/They do ([\d.]+) times the damage/, a => a.turretPower],
    [/shots burst (\d+) wide/, a => a.turretSplash],
    [/(\d+) more (?:golem|drake)/, (a, b) => a.maxSummons - b.maxSummons], [/[Uu]p to (\d+) (?:golems|drakes)/, a => a.maxSummons], [/one every (\d+)s/, a => a.summonCd],
    [/(?:come|called|helpers come) in (\d+)% less time/, (a, b) => 1 - a.summonCd / b.summonCd, pct],
    [/They do (\d+)% more damage/, (a, b) => a.summonPower / b.summonPower - 1, pct], [/and (?:they )?do (\d+)% more damage(?! to)/, (a, b) => a.summonPower / b.summonPower - 1, pct],
    [/do ([\d.]+) times the damage/, (a, b) => a.summonPower / b.summonPower], [/and (\d+) times that to shields/, a => a.summonShield],
    [/hit everything (\d+) around the blow/, a => a.summonSlam], [/slow it by (\d+)%/, a => a.summonSlow, pct], [/and ignore (\d+)% of armor/, a => a.summonArmorPierce, pct],
    [/Drakes burn for (\d+) a second|drakes that burn for (\d+) a second/, a => a.summonBurn], [/leading enemy for (\d+) damage/, a => a.summonPower * 24],
    // Special attacks
    [/Every 8th volley also sends (\d+) bolts/, a => (a.special.every === 8 ? a.special.count : NaN)], [/Every 4th throw adds a ring of (\d+) blades/, a => (a.special.every === 4 ? a.special.count : NaN)],
    [/Every 4th shot is a lance that goes through everything in line for ([\d.]+) times/, a => (a.special.every === 4 ? a.special.mult : NaN)],
    [/Every 4th burst sends (\d+) spines/, a => (a.special.every === 4 ? a.special.count : NaN)], [/Every 3rd pulse drives ice spikes into up to (\d+)/, a => (a.special.every === 3 ? a.special.count : NaN)],
    [/Every 3rd pulse stuns for (\d+)s/, a => (a.special.every === 3 ? a.special.stun : NaN)],
    [/Every (?:3rd|2nd) volley fires (\d+) shots/, a => a.special.count],
    [/Every 3s, (\d+) meteors/, a => a.meteors], [/Every 3s a ring of fire hits everything in range for ([\d.]+) times its damage/, a => (a.fireRing ? 2.5 : NaN)],
    [/up to (\d+)% extra/, a => a.spoolMax, pct], [/ and (\d+) swivel guns/, a => a.sideGuns.n], [/^Two small guns()/, a => a.sideGuns.n - 2],
    [/does (\d+) damage a second to everything in range/, a => a.field.dps], [/The fire around it does (\d+) damage a second/, a => a.field.dps],
    [/slows by (\d+)% and does/, a => a.field.slow, pct], [/^.*?(?:all the time|crackles).*? (\d+) damage a second/, a => a.field.dps], [/burns (\d+)% off every shield/, a => a.field.shieldBurn, pct],
    [/enemy in line for ([\d.]+) times the damage/, a => a.lineMult], [/in a circle (\d+) wider/, (a, b) => a.flightR - b.flightR], [/Flies (\d+)% faster/, (a, b) => a.planeSpeed / b.planeSpeed - 1, pct],
    // The tower's own shot
    [/Breathes a beam (\d+) times a second/, a => (a.isBeam ? a.rate : NaN)], [/for (\d+) damage\. It gets up to 3 times/, a => a.dmg],
    [/(\d+)% more damage a shot/, (a, b) => a.dmg / b.dmg - 1, pct], [/\+(\d+) damage/, (a, b) => a.dmg - b.dmg],
    [/(\d+)% more damage to elites and bosses/, (a, b) => a.eliteBonus - b.eliteBonus, pct], [/(\d+)% more damage to flyers/, (a, b) => a.antiAirBonus - b.antiAirBonus, pct],
    [/(\d+)% more damage to jammers and stealth/, a => a.antiDisruptor - 1, pct], [/(\d+)% more damage to armored or shielded/, a => a.armoredBonus, pct],
    [/(\d+)% more damage to fast or weakened/, a => a.huntBonus, pct], [/(\d+)% more damage to enemies below 45% health/, a => a.executeMult - 1, pct],
    [/([\d.]+) times damage to shields/, a => a.shieldMult], [/ignores (\d+)% of armor/i, a => a.armorPierce, pct],
    [/(\d+)% of hits crit/, a => a.critChance, pct], [/, and (\d+)% more hits crit/, (a, b) => a.critChance - b.critChance, pct],
    [/(?<!towers )(?:Fires|shoot) (\d+)% faster/, (a, b) => a.rate / b.rate - 1, pct],
    [/Fires (\d+) quick shots|Shoots (\d+) quick arrows/, a => a.burst], [/\+(\d+) range/, (a, b) => a.range - b.range], [/range grows to (\d+)/, a => a.range],
    [/Pierces (\d+) more/i, (a, b) => a.pierce - b.pierce], [/Hits (\d+) more enemies/i, (a, b) => a.pierce - b.pierce], [/go(?:es)? through (\d+) enemies/, a => a.pierce],
    [/(\d+) needles at a time/, a => a.quills], [/Holds 2 enemies at a time with (\d+) beams/, a => a.multiShot],
    [/Breathes (\d+) flames/, a => a.multiShot + 1], [/(\d+) (?:bolts|arrows|blades|icicles|orbs|shots|beams)(?: at a time)?(?=[ ,.])/, a => a.multiShot],
    [/bounces? to (\d+) more enemies/, a => a.ricochet], [/bounces? (\d+) times/, a => a.ricochet], [/(?:split|break) into (\d+) splinters/, a => a.splitDarts],
    [/burst into (\d+) bomblets|(\d+) bomblets/, a => a.clusterCount], [/(?:Bolts|Rockets|Arrows) (?:bounce .*? and )?fly (\d+)% faster|and fly (\d+)% faster/, (a, b) => a.projSpeed / b.projSpeed - 1, pct],
    [/(?:Blasts|Splashes) are (\d+) wider/, (a, b) => a.splashRadius - b.splashRadius], [/bursts? (\d+) wide/i, a => a.splashRadius],
    [/Lightning jumps to (\d+) more/, (a, b) => a.chainCount - b.chainCount], [/hits (\d+) enemies/, a => a.chainCount],
    // What a hit leaves behind
    [/Slows by (\d+)%/i, a => a.slowFactor, pct], [/, for ([\d.]+)s longer/, (a, b) => a.slowDur - b.slowDur], [/^\W*(?:Sees stealth\. )? for ([\d.]+)s\./, a => a.slowDur],
    [/freezes? for ([\d.]+)s/i, a => a.freezeDur], [/take (\d+)% more kinetic/, a => a.brittleBonus, pct], [/stuns? for ([\d.]+)s/i, a => a.stunDur],
    [/takes? 45% more damage()/, a => (a.weakenStrong || a.field?.weakenStrong ? 0 : NaN)], [/take 25% more damage for ([\d.]+)s/, a => a.weakenDur || a.summonWeaken], [/take 25% more damage()/, a => (a.field.weaken ? 0 : NaN)],
    [/burns? last ([\d.]+)s longer/, (a, b) => a.burnDur - b.burnDur], [/poisons? for (\d+) a second/i, a => a.poisonDps], [/, ([\d.]+)s longer/, (a, b) => a.poisonDur - b.poisonDur],
    [/burns? for (\d+) a second/i, a => a.burnDps || a.summonBurn],
    [/(?:ground|road) (?:for|lasts?) ([\d.]+)s/, a => a.poolDur], [/Puddles last ([\d.]+)s/, a => a.poolDur], [/leaves 2 craters on the road for ([\d.]+)s/, a => a.poolDur], [/do(?:es)? (\d+) damage a second/, a => a.poolDps],
    [/shields it hits do not grow back for (\d+)s/, a => (a.shieldLock ? 10 : NaN)], [/burst for (\d+) damage/, a => a.deathBlast],
    [/Pushes (\d+) further/, (a, b) => a.knockback - b.knockback], [/(?:push|pushes) enemies (\d+) back/, a => a.knockback],
    [/(?:plus|Takes) ([\d.]+)% of (?:an enemy’s )?full health/, a => a.pctHpDmg, pct]
  ];
  const wrong = [];
  for (const def of Object.values(TOWER_DEFS)) def.paths.forEach((path, pi) => path.tiers.forEach((tier, ti) => {
    const build = n => { const t = { defId: def.id, x: 400, y: 190, tiers: [0, 0, 0] }; t.tiers[pi] = n; rebuildTowerStats(st, t, null); return t; };
    const before = build(ti), after = build(ti + 1);
    let left = tier.desc;
    for (const [wording, value, read = v => v] of RULES) {
      const hit = left.match(wording);
      if (!hit) continue;
      const said = read(Number((hit.slice(1).find(g => g !== undefined) || '0').replace(/,/g, '')));
      let is; try { is = value(after, before); } catch { is = NaN; }
      if (!(Math.abs(is - said) < 0.006 * Math.max(1, Math.abs(said)))) wrong.push(`${def.short} ${pi + 1}-${ti + 1}: "${hit[0]}" but the code gives ${is}`);
      left = left.replace(wording, ' ');
    }
    if (/\d/.test(left)) wrong.push(`${def.short} ${pi + 1}-${ti + 1}: unchecked number in "${left}"`);
    if (/New ability/.test(tier.desc) !== (!!after.abilityId && !before.abilityId)) wrong.push(`${def.short} ${pi + 1}-${ti + 1}: ability text`);
    if (/^[^.]*\bSees stealth/i.test(tier.desc) && !after.seeStealth) wrong.push(`${def.short} ${pi + 1}-${ti + 1}: does not see stealth`);
    if (/ignores all armor/i.test(tier.desc) && after.armorPierce < 1) wrong.push(`${def.short} ${pi + 1}-${ti + 1}: does not ignore all armor`);
    if (/immune/.test(tier.desc) && !(after.ignoreImmunity || after.auraIgnoreImm)) wrong.push(`${def.short} ${pi + 1}-${ti + 1}: immunity text`);
  }));
  assert.deepEqual(wrong, [], `${wrong.length} texts do not match`);
});

// 3. Crosspath locks & Dual Apex License talent
check('5-2-0 crosspath lock, T5 cap=1, and Dual Apex License cap=2', () => {
  const save = new SaveManager();
  save.resetProfile();
  save.profile.settings.unlockAll = true; // tower XP has its own test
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

// 3b. Levelling: rounds pay XP, player levels bring towers, tower XP opens upgrades
check('Player level unlocks towers; tower XP opens upgrades once and for all', () => {
  const save = new SaveManager();
  save.resetProfile();
  assert.deepEqual(TOWER_ORDER.filter(id => save.isTowerUnlocked(id)), ['marksman', 'hedgehog', 'artillery'], 'A new player starts with three towers');
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const sim = new Simulation(st, save);
  st.gold = 999999;
  const spot = findSmartPlacementSpot(st, 'marksman');
  const { tower } = placeTower(st, 'marksman', spot.x, spot.y, save);
  assert.equal(canUpgradePath(st, tower, 0, save).xp, UPGRADE_XP[0], 'Tier 1 must ask for tower XP first');
  assert.equal(save.openUpgrade('marksman', 0).ok, false, 'No XP, no upgrade');

  for (let w = 1; w <= 10; w++) { st.wave = w; sim.awardRound(); }
  assert.equal(st.xpEarned, 365, 'Ten rounds pay 20 + 3 per round number');
  assert.equal(save.towerXp('marksman'), 740, 'The only kind of tower built takes the whole pool');
  assert.ok(save.openUpgrade('marksman', 0).ok && canUpgradePath(st, tower, 0, save).ok, 'XP opens tier 1');
  assert.equal(save.towerXp('marksman'), 740 - UPGRADE_XP[0], 'Opening a tier spends the XP');
  assert.ok(upgradeTower(st, tower, 0, save).ok);
  assert.equal(canUpgradePath(st, tower, 0, save).ok, false, 'Tier 2 is still closed');

  for (let w = 11; w <= 40; w++) { st.wave = w; sim.awardRound(); }
  assert.ok(save.profile.level >= 4 && save.isTowerUnlocked('sniper') && st.newTowers.includes('sniper'), 'A full match brings new towers');
  assert.ok(st.events.some(e => e.type === 'player_level'), 'Levelling up is announced');
  const back = deserializeState(JSON.parse(JSON.stringify(serializeState(st))), save, rebuildTowerStats, rebuildHeroStats);
  assert.equal(back.xpEarned, st.xpEarned, 'XP earned survives saving');
  assert.equal(new SaveManager().openTiers('marksman', 0), 1, 'Opened upgrades survive a restart');
  save.resetProfile();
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

// ---------- Featured maps ----------
const FEATURED = MAPS.filter(m => m.featured);
/** As many units as fit side by side, tried on a fine grid with the game's own rules. */
function fitUnits(st, id, near = Infinity) {
  let n = 0;
  st.gold = 1e9;
  for (let y = 24; y <= 576; y += 8) for (let x = 24; x <= 936; x += 8) if (nearestTrackPoint(st.geom, x, y).d < near && canPlaceUnit(st, id, x, y).ok && placeTower(st, id, x, y, null).ok) n++;
  return n;
}

check('Featured maps: six settings, honest building room, clear pads, boats and road lengths', () => {
  assert.deepEqual(FEATURED.map(m => m.tier).sort(), ['Advanced', 'Beginner', 'Beginner', 'Expert', 'Intermediate', 'Intermediate']);
  assert.equal(new Set(FEATURED.map(m => m.biome)).size, 6, 'Each featured map has a setting of its own');
  // Road length the rounds are balanced on (version 3.3.0). A lane may differ by 10%.
  const LENGTHS = { sunlit_gate: [3114], amber_bridge: [3044], frost_canyon: [2799], clockwork_plaza: [2769], obsidian_caldera: [3224], tri_bastion: [1199, 1009, 1174] };
  for (const m of FEATURED) {
    const fresh = () => createMatchState({ mapId: m.id, modeId: 'standard', heroId: 'vance' }, null), st = fresh(), half = m.trackWidth / 2;
    st.geom.lanes.forEach((l, i) => {
      assert.ok(Math.abs(l.total / LENGTHS[m.id][i] - 1) <= 0.1, `${m.id} lane ${i} is ${Math.round(l.total)} long, was ${LENGTHS[m.id][i]}`);
      assert.ok([-24, 985].includes(l.start.x) && [-24, 985].includes(l.end.x), `${m.id}: the road must start and end outside the field`);
      for (let k = 1; k < l.segs.length; k++) { const a = l.segs[k - 1], b = l.segs[k], c = (a.dx * b.dx + a.dy * b.dy) / (a.len * b.len); assert.ok(c > Math.cos(0.36), `${m.id}: a bend at ${b.a.x},${b.a.y} is not smooth`); }
      for (let d = 30; d < l.total - 30; d += 10) { const p = posAtDist(st.geom, i, d); assert.ok(p.x > -24 && p.x < 985 && p.y - half > 128 && p.y < 600 - half - 20, `${m.id}: the road leaves the field or runs under the boss bar at ${p.x},${p.y}`); }
    });
    assert.ok(fitUnits(st, 'marksman', 135) >= 40, `${m.id}: too few spots near the road`);
    if (m.water && !m.water.lava) assert.ok(fitUnits(fresh(), 'gunboat') >= 4, `${m.id}: the water must hold 4 boats`);
    for (const p of m.elevatedPads) {
      const r = canPlaceUnit(fresh(), 'artillery', p.x, p.y);
      assert.ok(r.ok && r.elevated, `${m.id}: high ground at ${p.x},${p.y} is not usable: ${r.reason}`);
      const q = nearestTrackPoint(st.geom, p.x, p.y).d;
      assert.ok(q >= half + p.r && q < 110, `${m.id}: high ground at ${p.x},${p.y} is ${Math.round(q)} from the road`);
    }
    const things = [...m.obstacles, ...m.trees];
    for (const o of things) {
      assert.ok(nearestTrackPoint(st.geom, o.x, o.y).d >= half + o.r - (o.kind ? 4 : 1), `${m.id}: ${o.label || 'a tree'} at ${o.x},${o.y} stands on the road`);
      assert.ok(m.elevatedPads.every(p => Math.hypot(p.x - o.x, p.y - o.y) >= p.r + o.r), `${m.id}: ${o.label || 'a tree'} at ${o.x},${o.y} covers high ground`);
      if (o.kind) assert.ok(LANDMARKS.includes(o.kind) && o.label, `${m.id}: unknown landmark ${o.kind}`);
    }
    for (const o of m.obstacles) assert.ok(!isPointInWater(m, o.x, o.y, -o.r) && m.trees.every(t => Math.hypot(t.x - o.x, t.y - o.y) > t.r + o.r), `${m.id}: ${o.id} is not clear of water and trees`);
  }
});

check('Featured maps: walkers keep to the road, pushed-back walkers and flyers behave, units on a moved road still load', () => {
  for (const m of FEATURED) {
    const save = new SaveManager(); save.resetProfile(); save.profile.settings.unlockAll = true;
    let st = createMatchState({ mapId: m.id, modeId: 'standard', heroId: 'vance', seed: 'road' }, save), sim = new Simulation(st, save);
    st.lives = st.maxLives = 1e6;
    st.geom.lanes.forEach((l, i) => { for (let k = 0; k < 8; k++) spawnEnemy(st, k % 4 === 3 ? 'wisp_air' : 'skitter', i, false, 30 + k * l.total / 10); });
    for (const e of st.enemies) { e.hp = e.maxHp = 1e8; if (!e.flying) e.speed = 150; }
    st.waveActive = true; st.spawnQueue = [{ id: 'skitter', laneIdx: 0, delay: 1e9 }]; st.spawnTimer = 1e9;
    for (let i = 0; i < 900; i++) {
      if (i % 150 === 75) for (const e of st.enemies) if (!e.dead) e.dist = Math.max(0, e.dist - 95); // a gust
      sim.step(1 / 60);
      for (const e of st.enemies) {
        if (e.dead) continue;
        assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y), `${m.id}: ${e.defId} lost its place`);
        if (!e.flying) assert.ok(nearestTrackPoint(st.geom, e.x, e.y).d < m.trackWidth / 2, `${m.id}: a walker left the road at ${Math.round(e.x)},${Math.round(e.y)}`);
      }
    }
    // A match saved before the road moved can have units standing on it
    st = createMatchState({ mapId: m.id, modeId: 'standard', heroId: 'vance', seed: 'moved' }, save); st.gold = 1e7;
    for (const id of ['marksman', 'cryomancer', 'artillery', 'sniper', 'refinery']) { const q = findSmartPlacementSpot(st, id); assert.ok(placeTower(st, id, q.x, q.y, save).ok); }
    const snap = JSON.parse(JSON.stringify(serializeState(st)));
    snap.towers.forEach((t, i) => Object.assign(t, posAtDist(st.geom, 0, 300 + i * 150)));
    st = deserializeState(snap, save, rebuildTowerStats, rebuildHeroStats); sim = new Simulation(st, save);
    assert.equal(st.towers.length, 5, `${m.id}: a saved tower was lost`);
    sim.startNextWave(); for (let i = 0; i < 1200; i++) sim.step(1 / 60);
    for (const t of [...st.towers]) assert.ok(sellTower(st, t, save).ok, `${m.id}: a tower on the road cannot be sold`);
  }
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
check('Mechanics: Relics, flame puffs, beam ramp, Sniper T5 haste, Assassin T5 reset', () => {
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

// ---------- What the upgrades really do on the field ----------

/** A quiet battlefield with one upgraded tower on it. Enemies are dummies that do not walk away or die. */
function range(defId, tiers = [0, 0, 0], { map = 'sunlit_gate', at = null, save = null, hero = 'vance' } = {}) {
  const st = createMatchState({ mapId: map, modeId: 'standard', heroId: hero, seed: 'range' }, save);
  st.gold = 1e7; st.disableParticles = true; st.wave = 5;
  const sim = new Simulation(st, save);
  const add = (id, up = [0, 0, 0], spot = null) => {
    const q = spot || findSmartPlacementSpot(st, id), r = placeTower(st, id, q.x, q.y, save);
    assert.ok(r.ok, `${id} not placed: ${r.reason}`);
    r.tower.tiers = [...up]; rebuildTowerStats(st, r.tower, save); evaluateSynergies(st, save);
    return r.tower;
  };
  const tower = defId ? add(defId, tiers, at) : null;
  const dummy = (over = {}, id = 'bulwark') => {
    const near = tower ? nearestTrackPoint(st.geom, tower.x, tower.y) : { dist: 200, laneIdx: 0 };
    const e = spawnEnemy(st, id, near.laneIdx, false, over.dist ?? near.dist);
    Object.assign(e, { hp: 1e8, maxHp: 1e8, shield: 0, maxShield: 0, armor: 0, speed: 0, splitInto: null, regen: 0, stealth: false, resistances: {} }, over);
    return e;
  };
  const run = (sec, each) => { for (let i = 0; i < sec * 60; i++) { sim.step(1 / 60); if (each) each(i); } };
  const aim = (e) => { const grid = new SpatialGrid(WORLD.GRID_CELL); grid.rebuild(st.enemies); fireUnitWeapon(st, tower, e, getEffectiveUnitStats(st, tower, save), grid, save); };
  st.waveActive = true; st.spawnQueue = [{ id: 'skitter', laneIdx: 0, delay: 1e9 }]; st.spawnTimer = 1e9;
  return { st, sim, tower, add, dummy, run, aim };
}
const lost = e => 1e8 - e.hp;

check('Gunboat needs water: right on 9 maps, refused on 3, and it is the only one tied to it', () => {
  const dry = [];
  for (const m of MAPS) {
    const st = createMatchState({ mapId: m.id, modeId: 'standard', heroId: 'vance' }, null);
    st.gold = 1e6;
    for (const id of TOWER_ORDER) {
      const usable = towerAvailability(st, id), q = findSmartPlacementSpot(st, id), r = canPlaceUnit(st, id, q.x, q.y);
      assert.equal(r.ok, usable.ok, `${m.id}: ${id} at ${q.x},${q.y}: ${r.reason}`);
      if (id !== 'gunboat') assert.ok(usable.ok, `${id} must be usable on ${m.id}`);
    }
    if (!towerAvailability(st, 'gunboat').ok) { dry.push(m.id); assert.equal(placeTower(st, 'gunboat', 480, 300, null).reason, 'This map has no water'); continue; }
    const q = findSmartPlacementSpot(st, 'gunboat'), boat = placeTower(st, 'gunboat', q.x, q.y, null).tower;
    assert.ok(isPointInWater(st.map, boat.x, boat.y, boat.radius * 0.8), `${m.id}: the boat sits on land`);
    const land = findSmartPlacementSpot(st, 'marksman');
    assert.equal(canPlaceUnit(st, 'gunboat', land.x, land.y).ok, false, 'A boat may not stand on land');
    assert.equal(sellTower(st, boat, null).ok, true);
  }
  assert.deepEqual(dry.sort(), ['aether_circuit', 'crown_eclipse', 'obsidian_caldera']);
  const st = createMatchState({ mapId: 'amber_bridge', modeId: 'spec_ops', heroId: 'vance' }, null);
  assert.equal(towerAvailability(st, 'refinery').ok, false, 'Special Ops has no Banker Cat');
  assert.equal(canPlaceUnit(st, 'marksman', 480, 420).reason, 'Not on water');
});

check('Pilot: loops round its runway, shoots from the plane, keeps flying when jammed, survives saving', () => {
  const { st, tower: t, run, dummy, add } = range('pilot');
  const seen = new Set(), cx = Math.max(123, Math.min(837, t.x)), cy = Math.max(123, Math.min(477, t.y));
  run(12, i => {
    const f = t.flight, d = Math.hypot(f.x - cx, f.y - cy);
    assert.ok(Number.isFinite(f.x + f.y + f.angle) && f.x >= 0 && f.x <= 960 && f.y >= 0 && f.y <= 600, 'The plane left the map');
    if (i > 120) assert.ok(Math.abs(d - t.flightR) < 22, `Loop radius ${d.toFixed(0)} instead of ${t.flightR}`);
    seen.add(Math.floor((Math.atan2(f.y - cy, f.x - cx) + Math.PI) / (Math.PI / 4)));
  });
  assert.ok(seen.size >= 8, 'It must come round the whole circle');
  const e = dummy(); run(8);
  assert.ok(lost(e) > 0, 'It must hit what is near the plane');
  t.jamTimer = 5; const f0 = { ...t.flight }, hp = e.hp; run(0.2); const hp1 = e.hp; run(2);
  assert.ok(Math.hypot(t.flight.x - f0.x, t.flight.y - f0.y) > 5 && e.hp === hp1 && hp1 <= hp, 'Jammed: flies on, does not shoot');

  const back = deserializeState(JSON.parse(JSON.stringify(serializeState(st))), null, rebuildTowerStats, rebuildHeroStats);
  const sim2 = new Simulation(back, null), g = back.towers[0];
  assert.ok(g.flight, 'A loaded plane is in the air'); const x0 = g.flight.x, y0 = g.flight.y;
  for (let i = 0; i < 30; i++) sim2.step(1 / 60);
  assert.ok(Math.hypot(g.flight.x - x0, g.flight.y - y0) > 40);

  const a = range('pilot', [0, 0, 5]); a.dummy({ dist: 40 });
  a.run(8);
  const far = a.st.enemies[0];
  assert.ok(Math.hypot(a.tower.flight.x - far.x, a.tower.flight.y - far.y) < 190 && lost(far) > 0, 'Autopilot follows an enemy at the entrance');
  assert.equal(a.tower.flight.wing.length, 2, 'Two planes fly beside it');

  const b = range('pilot', [0, 1, 0]); b.tower.rate = 0.0001; b.tower.cd = 1e9;
  const ground = [], air = b.dummy({}, 'wisp_air');
  const lane = b.st.geom.lanes[0]; for (let d = 20; d < lane.total; d += 40) ground.push(b.dummy({ dist: d }));
  air.x = ground[4].x; air.y = ground[4].y;
  b.run(15);
  assert.ok(ground.some(x => lost(x) >= 60) && lost(air) === 0, 'Bombs hit the ground only');
  assert.ok(sellTower(b.st, b.tower, null).ok && b.st.towers.length === 0);
});

check('Needle, Crossbow, Gunboat, Ninja and Pilot Cats: volleys, rings, lances and side guns', () => {
  let r = range('hedgehog'); r.aim(r.dummy());
  const dirs = r.st.projectiles.map(p => Math.atan2(p.vy, p.vx)).sort((a, b) => a - b);
  assert.equal(dirs.length, 8);
  for (let i = 1; i < 8; i++) assert.ok(Math.abs(dirs[i] - dirs[i - 1] - Math.PI / 4) < 1e-6, 'Needles must fly in every direction');
  r = range('hedgehog', [0, 0, 5]); const lane = r.st.geom.lanes[0], all = [];
  for (let d = 10; d < lane.total; d += 20) all.push(r.dummy({ dist: d }));
  r.run(6);
  assert.ok(all.some(e => lost(e) > 0 && Math.hypot(e.x - r.tower.x, e.y - r.tower.y) > r.tower.range + 60), 'Spines cross the whole map');
  r = range('hedgehog', [4, 0, 0]); r.tower.cd = 1e9; let e = r.dummy(); r.run(4.02);
  assert.ok(Math.abs(lost(e) / 4 - 50) < 8, `The bonfire does ${(lost(e) / 4).toFixed(0)} a second`);

  r = range('marksman', [3, 0, 0]); r.dummy(); let shots = 0; const base = r.tower.rate;
  r.run(20); r.tower.shotCount = 0; r.run(10); shots = r.tower.shotCount / 10;
  assert.ok(shots > base * 1.5 && shots < base * 1.66, `Wound up it fires ${shots.toFixed(2)} a second, at rest ${base.toFixed(2)}`);
  r.st.enemies.length = 0; r.run(3); assert.equal(r.tower.spin, 0, 'It winds down again');
  r = range('marksman', [5, 0, 0]); e = r.dummy(); for (let i = 0; i < 7; i++) r.aim(e); let n = r.st.projectiles.length; r.aim(e);
  assert.equal(r.st.projectiles.length - n, 6 + 18, 'The 8th volley also goes all round');
  r = range('marksman', [0, 4, 0]); e = r.dummy(); const inLine = r.dummy();
  inLine.x = r.tower.x + (e.x - r.tower.x) * 2; inLine.y = r.tower.y + (e.y - r.tower.y) * 2;
  for (let i = 0; i < 4; i++) r.aim(e);
  assert.ok(Math.abs(lost(e) - r.tower.dmg * 2.5) < 1 && Math.abs(lost(inLine) - r.tower.dmg * 2.5) < 1, 'The 4th shot is a lance through everything in line');
  assert.ok(r.st.events.some(ev => ev.type === 'special' && ev.kind === 'lance'));
  r = range('marksman', [0, 0, 5]); r.dummy(); r.tower.cd = 1e9; r.run(3);
  assert.ok(r.tower.guns.length === 2 && lost(r.st.enemies[0]) > 0, 'The small crossbows shoot on their own');
  r = range('marksman', [0, 0, 4]); const slow = r.dummy(), fast = r.dummy({ speed: 100 });
  damageEnemy(r.st, slow, 100, 'kinetic', r.tower, { huntBonus: r.tower.huntBonus }); damageEnemy(r.st, fast, 100, 'kinetic', r.tower, { huntBonus: r.tower.huntBonus });
  assert.ok(Math.abs(lost(fast) / lost(slow) - 1.4) < 0.01);

  r = range('gunboat', [0, 3, 0]); e = r.dummy(); r.aim(e); r.aim(e);
  assert.equal(r.st.projectiles.filter(p => p.look === 'cannonball').length, 2, 'Every 2nd volley adds two cannonballs');
  r = range('gunboat', [5, 0, 0]); r.dummy(); r.run(0.5); assert.equal(r.tower.guns.length, 4);
  r = range('assassin', [0, 5, 0]); e = r.dummy(); for (let i = 0; i < 4; i++) r.aim(e);
  assert.equal(r.st.projectiles.length, 7 * 4 + 14);
  r = range('pilot', [3, 0, 0]); e = r.dummy(); for (let i = 0; i < 3; i++) r.aim(e);
  assert.equal(r.st.projectiles.length, 2 * 3 + 12);
  r = range('sniper', [0, 0, 3]); r.dummy(); r.run(0.4); assert.equal(r.tower.shotCount, 3, 'Three quick shots');
  r.run(0.5); assert.equal(r.tower.shotCount, 3, 'and then a pause');
  r = range('sniper', [5, 0, 0]); r.tower.critChance = 0; e = r.dummy(); const behind = r.dummy(); behind.x = 2 * e.x - r.tower.x; behind.y = 2 * e.y - r.tower.y; r.aim(e);
  assert.ok(Math.abs(lost(behind) - lost(e)) < 1 && lost(behind) > r.tower.dmg - 1, `Titan-Killer goes on through: ${lost(e)} then ${lost(behind)}, its damage is ${r.tower.dmg}`);
  const second = r.add('sniper'); r.tower.tiers = [0, 5, 0]; rebuildTowerStats(r.st, r.tower, null);
  assert.ok(Math.abs(getEffectiveUnitStats(r.st, second, null).speedMult - 1.22) < 1e-9, 'All Sniper Cats are faster');
  r = range('ranger', [0, 0, 3]); r.dummy(); r.run(0.5); assert.equal(r.tower.shotCount, 3);
});

check('Rocket, Ice, Fire, Storm and Sunbeam Cats: bursts, spikes, storms, beams and meteors', () => {
  let r = range('artillery', [0, 1, 0]); const bare = r.dummy(), plate = r.dummy({ armor: 8 }), opt = { armoredBonus: r.tower.armoredBonus, armorPierce: 1 };
  damageEnemy(r.st, bare, 100, 'explosive', r.tower, opt); damageEnemy(r.st, plate, 100, 'explosive', r.tower, opt);
  assert.ok(Math.abs(lost(plate) / lost(bare) - 1.45) < 0.01, 'Shaped Charge is for armor');
  r = range('artillery', [0, 5, 0]); r.aim(r.dummy()); assert.equal(r.st.projectiles[0].pierceLeft, 4);
  assert.ok(r.st.projectiles[0].speed > 380 * 2);

  r = range('cryomancer', [4, 0, 0]); let e = r.dummy(), far = r.dummy({ dist: 10, chillTimer: 60 });
  const gap = Math.hypot(far.x - r.tower.x, far.y - r.tower.y); assert.ok(gap > r.tower.range + 20);
  r.aim(e); r.aim(e); assert.equal(lost(far), 0); r.aim(e); assert.ok(lost(far) > 0, 'Every 3rd pulse reaches cold enemies anywhere');
  r = range('cryomancer', [0, 4, 0]); r.tower.cd = 1e9; e = r.dummy({ shield: 5, maxShield: 100 }); r.run(5);
  assert.ok(lost(e) > 60 && e.slowFactor >= 0.6 && e.weakenTimer > 0 && e.shield <= 5, 'The blizzard slows, hurts, weakens and keeps shields down');
  r = range('cryomancer', [0, 0, 5]); e = r.dummy(); far = r.dummy(); far.x = 2 * e.x - r.tower.x; far.y = 2 * e.y - r.tower.y; r.aim(e);
  assert.ok(lost(far) > 0 && r.st.beams.length === 2 && !r.st.projectiles.length, 'Two beams through everything in line');

  r = range('pyromancer', [4, 0, 0]); r.dummy(); r.run(4); assert.ok(r.st.summons.some(s => s.look === 'phoenix'), 'A phoenix flies');
  r = range('pyromancer', [0, 4, 0]); e = r.dummy(); far = r.dummy(); far.x = r.tower.x + (e.x - r.tower.x) * 1.4; far.y = r.tower.y + (e.y - r.tower.y) * 1.4; r.aim(e);
  assert.ok(lost(far) > 0, 'The ray goes through');
  r = range('pyromancer', [0, 0, 5]); r.dummy(); r.run(3.1); assert.equal(r.st.strikes.length, 5, '5 meteors on their way'); r.run(1.5); assert.equal(r.st.strikes.length, 0);

  r = range('tesla', [0, 2, 0]); e = r.dummy({ shield: 500, maxShield: 1000 }); r.tower.cd = 0; r.run(0.1); r.tower.cd = 1e9; const left = e.shield; r.run(8);
  assert.ok(left < 500 && e.shield === left, 'The shield stays down for 10s'); r.run(4); assert.ok(e.shield > left);
  r = range('tesla', [0, 5, 0]); r.tower.cd = 1e9; e = r.dummy({ shield: 500, maxShield: 500, stealth: true, disruptCd: 1, disruptTimer: 0.5, disruptRange: 400, disruptDur: 9 });
  r.st.towers[0].jamTimer = 0; r.run(3); assert.ok(e.shield === 0 && e.revealedTimer > 0 && !(r.tower.jamTimer > 0), 'Blackout: no shield, no stealth, no jamming');
  r = range('tesla', [0, 0, 3]); e = r.dummy({ shield: 1e6, maxShield: 1e6 }); r.tower.critChance = 0; r.aim(e);
  assert.ok(Math.abs((1e6 - e.shield) - r.tower.dmg * 2 * 2.2) < 1, 'Shielded enemies are always crit');
});

check('Builder, Trapper, Wizard and Archer Cats: kits, walkers, mines, breath and rifts', () => {
  let r = range('engineer', [3, 0, 0]); r.dummy(); r.run(24);
  assert.deepEqual([...new Set(r.st.summons.map(s => s.look))].sort(), ['arc_bot', 'ember_bot', 'frost_bot'], 'Three kinds of turret');
  r = range('engineer', [0, 0, 5]); r.dummy(); r.run(1); const h = r.st.summons.find(s => s.look === 'harvester'), d0 = h.dist; r.run(4);
  assert.ok(Math.abs(h.dist - d0) > 80 && r.st.mines.some(m => m.walker), 'The harvester walks and drops mines');
  assert.ok(r.tower.drone && Number.isFinite(r.tower.drone.x));
  sellTower(r.st, r.tower, null); r.run(0.1); assert.equal(r.st.summons.length, 0, 'It leaves with its tower');

  r = range('trapper', [0, 0, 4]); r.run(30);
  assert.ok(r.st.mines.length >= 8 && r.st.mines.every(m => nearestTrackPoint(r.st.geom, m.x, m.y).d < 20), 'Mines lie on the road');
  assert.ok(Math.max(...r.st.mines.map(a => Math.hypot(a.x - r.st.mines[0].x, a.y - r.st.mines[0].y))) > 40, 'and spread out');
  const m = r.st.mines[0], gold = r.st.gold; r.st.mines.length = 0; r.st.mines.push(m); r.tower.mineTimer = 1e9; r.tower.cd = 1e9;
  const e = r.dummy(); e.x = m.x; e.y = m.y; r.st.enemies.forEach(x => { x.stunTimer = 99; }); r.run(3);
  assert.equal(r.st.gold - gold, 36, 'Goes off twice and pays 18 each time'); assert.equal(r.st.mines.length, 0);

  r = range('summoner', [0, 0, 0]); r.run(2); const g = r.st.summons[0], start = g.dist; r.run(3); assert.ok(g.dist < start - 60, 'Golems walk up the road');
  r = range('summoner', [2, 0, 0]); const a = r.dummy(), b = r.dummy(); r.tower.cd = 1e9; r.run(5); assert.ok(lost(a) > 0 && lost(b) > 0 && a.slowFactor > 0.3, 'One slam hits both');
  r = range('summoner', [0, 3, 0]); r.dummy(); r.dummy(); r.tower.cd = 1e9; r.run(8); assert.ok(r.st.enemies.every(x => lost(x) > 0 && x.burnTimer > 0), 'Drakes breathe through a line and burn');
  r = range('summoner', [0, 0, 5]); r.dummy(); r.run(12); assert.ok(r.st.pools.some(p => p.type === 'rift'), 'Rifts open');
  r = range('summoner', [0, 0, 4]); const w = r.dummy(); r.tower.cd = 1e9; r.run(6); assert.ok(w.weakenTimer > 0, 'Its helpers weaken too');
  r = range('warden', [3, 0, 0]); r.dummy(); r.dummy(); r.dummy(); r.aim(r.st.enemies[0]); assert.equal(r.st.pools.length, 2, 'Two craters');
  r = range('chronomancer', [2, 0, 0]); const c = r.dummy(); r.aim(c); r.aim(c); assert.ok(!(c.stunTimer > 0)); r.aim(c); assert.ok(c.stunTimer > 0.9);
});

check('Helpers: tonic, armor and shot auras, jam protection, cleansing, taxes and gold', () => {
  let r;
  const beside = (id, tiers) => { r = range('marksman', [0, 0, 0], { at: { x: 355, y: 195 } }); const spot = [[40, 0], [-40, 0], [44, 10], [0, -46], [-46, -10], [-46, -30], [40, 40]].map(([x, y]) => ({ x: 355 + x, y: 195 + y })).find(q => canPlaceUnit(r.st, id, q.x, q.y).ok); return r.add(id, tiers, spot); };
  const eff = () => getEffectiveUnitStats(r.st, r.tower, null);
  beside('alchemist', [1, 0, 0]); r.run(3); assert.ok(Math.abs(eff().dmgMult - 1.12) < 1e-9 && Math.abs(eff().speedMult - 1.10) < 1e-9, 'The tonic works');
  beside('alchemist', [4, 0, 0]); assert.equal(eff().armor, 0.20);
  beside('commander', [3, 0, 0]); assert.equal(eff().pierce, r.tower.pierce + 2);
  beside('commander', [0, 1, 0]); assert.equal(eff().projSpeed, 1.25);
  const lion = beside('commander', [0, 0, 3]); assert.equal(getWaveIncome(r.st, lion), 30, '30 gold for the one tower in range');
  beside('commander', [0, 4, 0]); assert.ok(jamTower(r.st, r.tower, 4, null)); assert.equal(r.tower.jamTimer, 2, 'Half as long');
  beside('commander', [0, 5, 0]); assert.equal(jamTower(r.st, r.tower, 4, null), false); assert.equal(eff().bossBonus, 0.12);
  beside('engineer', [0, 5, 0]); assert.equal(jamTower(r.st, r.tower, 4, null), false);
  beside('warden', [0, 2, 0]); r.tower.jamTimer = 9; r.run(4); assert.ok(r.tower.jamTimer > 4, 'The Hammer Cat shortens jams but does not clear them');
  beside('medic', [0, 0, 0]); r.tower.jamTimer = 9; r.run(3.6); assert.equal(r.tower.jamTimer, 0, 'The Medic Cat does');
  r = range('medic', [0, 0, 5], { at: { x: 355, y: 195 } }); const far = r.add('marksman', [0, 0, 0], { x: 675, y: 205 }); far.jamTimer = 9; const s = r.dummy({ dist: 20, shield: 1000, maxShield: 1000 });
  r.tower.cd = 1e9; r.run(4); assert.ok(far.jamTimer === 0 && s.shield < 700, 'Its light reaches the whole map');

  r = range('chronomancer'); const pal = r.add('medic', [0, 0, 0]); evaluateSynergies(r.st, null);
  if (!pal.synergies.includes('temporal_ward')) { pal.x = r.tower.x + 40; evaluateSynergies(r.st, null); }
  r.tower.abilityId = 'chrono_freeze'; const x = r.dummy({ dist: 30 }); triggerTowerAbility(r.st, r.tower, null);
  assert.equal(lost(x), 200, 'Steady Pulse: Time Stop also hurts'); assert.ok(r.st.chronoMedicTriggered);

  r = range('refinery', [0, 2, 0]); assert.equal(getWaveIncome(r.st, r.tower), 95 + 30 + 85);
  r.tower.tiers = [0, 5, 0]; rebuildTowerStats(r.st, r.tower, null); r.tower.bankBalance = 34000; const purse = r.st.gold; processWaveEconomy(r.st, null);
  assert.ok(r.tower.bankBalance === 0 && r.st.gold - purse >= 35000, 'A full hoard pays out by itself');

  r = range('assassin', [0, 0, 4]); const elite = r.dummy({ elite: true, reward: 10, hp: 1 }); let g = r.st.gold; damageEnemy(r.st, elite, 50, 'kinetic', r.tower);
  assert.ok(r.st.gold - g >= 120 + 10, 'A bounty for elites'); const plain = r.dummy({ reward: 10, hp: 1 }); g = r.st.gold; damageEnemy(r.st, plain, 50, 'kinetic', r.tower); assert.ok(r.st.gold - g < 30);
  r = range('alchemist', [0, 0, 3]); g = r.st.gold; let paid = 0;
  for (let i = 0; i < 600; i++) { const q = r.dummy(); for (let k = 0; k < 5; k++) damageEnemy(r.st, q, 1, 'arcane', r.tower, { transmuteGold: r.tower.transmuteGold }); }
  paid = (r.st.gold - g) / 8; assert.ok(paid > 150 && paid < 250, `One in three of 600 enemies pays once, got ${paid}`);
});

check('Powers do what they say: surges, runs, barrages and storms', () => {
  const use = (id, tiers) => { const r = range(id, tiers); const e = r.dummy(), before = getEffectiveUnitStats(r.st, r.tower, null); assert.ok(triggerTowerAbility(r.st, r.tower, null)); return { ...r, e, before, now: () => getEffectiveUnitStats(r.st, r.tower, null) }; };
  let r = use('marksman', [4, 0, 0]); assert.ok(Math.abs(r.now().rate / r.before.rate - 2) < 1e-9); r.run(6.1); assert.ok(Math.abs(r.now().rate / r.before.rate - 1) < 1e-9, 'and it ends after 6s');
  r = use('hedgehog', [0, 4, 0]); assert.ok(Math.abs(r.now().rate / r.before.rate - 3) < 1e-9 && Math.abs(r.now().range / r.before.range - 1.8) < 1e-9);
  r = use('pilot', [4, 0, 0]); assert.ok(Math.abs(r.now().rate / r.before.rate - 3) < 1e-9 && r.tower.chaseTimer === 6);
  for (const [id, tiers, count, dmg] of [['artillery', [4, 0, 0], 6, 220], ['pilot', [0, 4, 0], 10, 420], ['gunboat', [0, 4, 0], 10, 260], ['pyromancer', [4, 0, 0], 5, 185]]) {
    r = use(id, tiers); assert.equal(r.st.strikes.length, count, `${id} drops ${count}`); assert.ok(r.st.strikes.every(s => Math.abs(s.dmg - dmg * (r.tower.elevated ? 1.1 : 1)) < 1e-9), `${id}: ${r.st.strikes[0].dmg} instead of ${dmg}`);
    r.tower.cd = 1e9; r.run(2); assert.ok(lost(r.e) > 0 && !r.st.strikes.length, `${id} hits`);
  }
  for (const id of Object.keys(ABILITY_META)) assert.ok(glyph(id).includes('<'), `${id} has no picture`);
});

check('Heroes: a signature attack from level 5, and the next reward is always known', () => {
  for (const id of HERO_ORDER) {
    const def = HERO_DEFS[id], fire = (level) => {
      const r = range(null, null, { hero: id }), q = findSmartPlacementSpot(r.st, id, true);
      const h = deployHero(r.st, q.x, q.y, null).hero; h.level = level; rebuildHeroStats(r.st, h, null);
      const at = nearestTrackPoint(r.st.geom, h.x, h.y); r.dummy({ dist: at.dist }); r.dummy({ dist: at.dist + 20 });
      let count = 0; r.run(12, () => { count += r.st.events.filter(e => e.type === 'signature' && e.heroId === id).length; r.st.events.length = 0; });
      return { count, shots: h.shotCount, h };
    };
    assert.equal(fire(4).count, 0, `${id} must not know it at level 4`);
    const five = fire(5);
    assert.equal(five.count, Math.floor(five.shots / def.signature.every), `${id}: every ${def.signature.every}th attack`);
    assert.ok(five.count > 0 && five.h.damage > 0);
    let lv = 1, steps = 0; while (nextHeroReward(id, lv)) { const n = nextHeroReward(id, lv); assert.ok(n.level > lv && n.text.length > 8); lv = n.level; steps++; }
    assert.ok(lv === 20 && steps === Object.keys(def.levelMilestones).filter(k => k > 1).length, `${id}: ${steps} rewards, the last at ${lv}`);
    for (const ab of def.abilities) assert.ok(def.levelMilestones[ab.unlockLv].includes(ab.name), `${id}: ${ab.name} is not announced`);
    assert.ok(def.lines.place && def.lines.ability && def.lines.level && def.lines.win);
  }
});

check('Heroes hit as many enemies as their sheet says', () => {
  const save = new SaveManager();
  for (const heroId of HERO_ORDER) {
    const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId }, save);
    st.gold = 99999;
    const spot = findSmartPlacementSpot(st, heroId, true);
    deployHero(st, spot.x, spot.y, save);
    assert.ok(st.hero, `${heroId} must deploy`);
    assert.ok(st.hero.pierce >= (HERO_DEFS[heroId].pierce || 1), `${heroId} hits ${st.hero.pierce}, the sheet says ${HERO_DEFS[heroId].pierce}`);
  }
});

check('Every tower at every tier 5 fights a full wave on every map without a glitch', () => {
  let seed = 11; const real = Math.random; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  try {
    MAPS.forEach((m, mi) => {
      const st = createMatchState({ mapId: m.id, modeId: 'endless', heroId: HERO_ORDER[mi % 8], seed: 'soak' }, null), sim = new Simulation(st, null);
      st.gold = 1e9; st.lives = st.maxLives = 1e6; st.disableParticles = true;
      const q = findSmartPlacementSpot(st, st.heroId, true); deployHero(st, q.x, q.y, null); grantHeroXP(st, 60000, null);
      TOWER_ORDER.forEach((id, i) => {
        const s = findSmartPlacementSpot(st, id), r = placeTower(st, id, s.x, s.y, null);
        if (!r.ok) return;
        const main = (i + mi) % 3; for (let k = 0; k < 5; k++) upgradeTower(st, r.tower, main, null); for (let k = 0; k < 2; k++) upgradeTower(st, r.tower, (main + 1 + mi % 2) % 3, null);
        r.tower.targetMode = TARGET_MODES[(i + mi) % 6];
      });
      assert.ok(st.towers.length >= 19, `${m.id}: only ${st.towers.length} towers fit`);
      st.wave = 34; sim.startNextWave();
      for (let i = 0; i < 60 * 25; i++) {
        if (i % 300 === 100) for (const t of st.towers) triggerTowerAbility(st, t, null);
        sim.step(1 / 60); st.events.length = 0;
      }
      for (const list of [st.enemies, st.projectiles, st.summons, st.mines, st.pools, st.towers]) for (const o of list) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y), `${m.id}: something is nowhere`);
      assert.ok(Number.isFinite(st.gold) && Number.isFinite(st.totalDamage) && st.totalDamage > 0);
      assert.ok(st.mines.length < 160 && st.summons.length < 60 && st.pools.length <= 48 && st.projectiles.length < 2500, `${m.id}: lists grow (${st.mines.length} ${st.summons.length} ${st.pools.length} ${st.projectiles.length})`);
    });
  } finally { Math.random = real; }
});

check('"Anywhere on the map" is true from the furthest corner, and saves keep every tower and helper', () => {
  for (const [id, tiers] of [['sniper', [0, 0, 0]], ['assassin', [0, 0, 5]]]) {
    const t = { defId: id, x: 20, y: 580, tiers }; rebuildTowerStats(createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, null), t, null);
    assert.ok(t.range >= Math.hypot(960, 600), `${id} reaches ${t.range}`);
  }
  for (const id of TOWER_ORDER) {
    const { st, tower: t, run, dummy } = range(id, [2, 0, 4]);
    dummy(); run(6);
    const back = deserializeState(JSON.parse(JSON.stringify(serializeState(st))), null, rebuildTowerStats, rebuildHeroStats), g = back.towers[0];
    assert.deepEqual([g.defId, g.x, g.y, g.tiers, g.dmg, g.range, g.rate, g.targetMode], [id, t.x, t.y, [2, 0, 4], t.dmg, t.range, t.rate, t.targetMode], `${id} changed in the save`);
    const sim = new Simulation(back, null); for (let i = 0; i < 180; i++) sim.step(1 / 60);
    assert.ok(Number.isFinite(back.gold) && back.towers.length === 1, id);
    const purse = back.gold; assert.ok(sellTower(back, g, null).ok && back.gold > purse && back.towers.length === 0);
    for (let i = 0; i < 60; i++) sim.step(1 / 60);
    assert.equal(back.summons.filter(s => s.ownerId === g.id).length, 0, `${id} leaves helpers behind`);
  }
  // A player from before the levels keeps what they had
  const save = new SaveManager(); save.resetProfile();
  assert.ok(!save.isTowerUnlocked('chronomancer'));
  save.profile.unlockedTowers.push('chronomancer');
  assert.ok(save.isTowerUnlocked('chronomancer'));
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

// 10. Smart Placement on all 12 maps & Sunforge Ascendancy I-III + Sell Refund + Save/Load
check('Smart Placement (12 maps), Ascendancy I-III, sell refund & persistence', () => {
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
check('Enemy layers: totals, depth, burst position & overkill carry-over', () => {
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
check('Push-back spends footing: a wave always gets through in the end', () => {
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
check('Mid-wave save fights the wave again and keeps an open Relic offer', () => {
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
check('Sound recipes: finite, normalised, click-free & fast', () => {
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
check('Haptic cues: valid patterns, spacing, app bridge & fallbacks', () => {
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
check('Finger offset reaches every spot & all six menu battles are complete', () => {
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
check('Floating labels: immunity and level-ups are announced once', () => {
  const save = new SaveManager();
  save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const brute = spawnEnemy(st, 'ember_brute', 0, false, 200), hull = brute.hp;
  for (let i = 0; i < 200; i++) damageEnemy(st, brute, 20, 'thermal', null, {}, save);
  assert.equal(brute.hp, hull, 'Ember Brute must be immune to fire');
  assert.equal(st.floatingTexts.filter(f => f.text === 'Immune').length, 1, 'Sustained fire must say Immune exactly once');

  st.gold = 9999;
  const spot = findSmartPlacementSpot(st, 'vance', true);
  assert.ok(deployHero(st, spot.x, spot.y, save).ok);
  st.floatingTexts.length = 0;
  assert.ok(grantHeroXP(st, 5000, save) && st.hero.level > 3, 'A big XP gift should lift several levels');
  assert.deepEqual(st.floatingTexts.map(f => f.text), [`Level ${st.hero.level}`], 'Several levels at once need one label');
});

// 18. Rounds
check('Rounds: each new enemy is taught before it is mixed, and every hint is plain', () => {
  const save = new SaveManager(); save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  assert.equal(ROUNDS.length, 60);
  const met = new Set();
  let sinceRest = 0;
  for (let n = 1; n <= 60; n++) {
    const { kind, groups } = getRound(n), hint = getRoundHint(n), queue = buildWaveQueue(n, st);
    const fresh = [...new Set(groups.map(g => g[0]))].filter(id => !met.has(id));
    assert.ok(fresh.length <= 1, `round ${n} brings ${fresh.join(' and ')} at once`);
    if (fresh.length) {
      assert.equal(queue[0].id, fresh[0], `round ${n}: the new enemy must come first`);
      const alone = groups.filter(g => g[0] !== fresh[0]).map(g => g[3]);
      assert.ok(Math.min(...alone, 99) >= 5, `round ${n}: the new enemy needs a moment on its own`);
      assert.ok(['first', 'landmark', 'boss'].includes(kind) && hint, `round ${n} needs a hint`);
      if (n > 1) assert.ok(hint.includes((ENEMY_DEFS[fresh[0]] || BOSS_DEFS[fresh[0]]).name.split(' ')[0]), `round ${n}: the hint must name the newcomer`);
      met.add(fresh[0]);
    } else assert.equal(hint, '', `round ${n} brings nothing new, so it needs no hint`);
    if (hint) assert.ok(/^[A-Z][^!]+\.$/.test(hint) && hint.length <= 140 && !/wave|\p{Extended_Pictographic}|—/iu.test(hint), `round ${n}: ${hint}`);
    assert.equal(kind === 'boss', n % 20 === 0);
    if (n % 20 === 19) assert.equal(kind, 'landmark', 'The hardest round comes before the boss');
    sinceRest = kind === 'first' || kind === 'rest' ? 0 : sinceRest + 1;
    assert.ok(sinceRest <= 4, `round ${n}: no pause for too long`);
  }
  for (const { id } of ENEMY_LIST) assert.ok(met.has(id), `${id} never shows up in rounds 1 to 60`);
  assert.equal(getRoundHint(61), '');
  st.wave = 23;
  assert.ok(getWavePreview(st, 1)[0].hint.startsWith('Brass Hornets') && getWavePreview(st, 1)[0].tags.includes('Air'), 'A few new flyers must not be hidden by a crowd');
});

check('Rounds: the same for everyone, sensible in every mode, on every road and far into Endless', () => {
  const save = new SaveManager(); save.resetProfile(); save.profile.settings.unlockAll = true;
  const make = (mapId, modeId, seed = 'a') => createMatchState({ mapId, modeId, heroId: 'vance', seed }, save);
  const one = make('sunlit_gate', 'standard', 'a'), two = make('sunlit_gate', 'standard', 'b');
  for (let n = 1; n <= 60; n++) assert.deepEqual(buildWaveQueue(n, one), buildWaveQueue(n, two), `round ${n} depends on the seed`);
  const wild = [1, 2, 3, 4, 5].map(k => JSON.stringify(buildWaveQueue(12, make('sunlit_gate', 'randomized', 'r' + k))));
  assert.ok(new Set(wild).size > 1, 'Randomized must stay random');

  for (const map of MAPS) for (const mode of GAME_MODES) {
    const st = make(map.id, mode.id), last = mode.id === 'endless' ? 240 : mode.targetWave;
    const used = new Set();
    for (let n = 1; n <= last; n++) {
      if (map.dynamicGate) st.activeGateLane = (n - 1) % map.paths.length;
      const queue = buildWaveQueue(n, st), secs = queue.reduce((sum, q) => sum + q.delay, 0), where = `${map.id} ${mode.id} round ${n}`;
      assert.ok(queue.length >= 5 && queue.length <= 420, `${where}: ${queue.length} enemies`);
      assert.ok(secs >= 4 && secs <= 60, `${where}: ${secs.toFixed(0)}s of arrivals`);
      for (const q of queue) {
        assert.ok(q.delay >= 0 && (q.isBoss ? BOSS_DEFS : ENEMY_DEFS)[q.id] && q.laneIdx >= 0 && q.laneIdx < map.paths.length, `${where}: ${JSON.stringify(q)}`);
        if (map.dynamicGate) assert.equal(q.laneIdx, st.activeGateLane, `${where}: a closed road is used`);
        used.add(q.laneIdx);
      }
      assert.equal(queue.some(q => q.isBoss), mode.bossRush || n % 20 === 0, where);
    }
    assert.equal(used.size, map.paths.length, `${map.id} ${mode.id} leaves a road empty`);
  }

  // After 60 the same kind of round comes back every twenty and always asks for more, and no number breaks
  const st = make('sunlit_gate', 'endless');
  const strength = n => buildWaveQueue(n, st).filter(q => !q.isBoss).reduce((sum, q) => sum + getLayerTotals(q.id).hp, 0) * getHpScaleForWave(n, st.mode);
  for (let n = 81; n <= 240; n++) assert.ok(strength(n) > strength(n - 20) && Number.isFinite(strength(n)), `round ${n} is no harder than round ${n - 20}`);
  for (let n = 2; n <= 240; n++) assert.ok(getHpScaleForWave(n, st.mode) > getHpScaleForWave(n - 1, st.mode) && getBossHpScale(n, st.mode) > getBossHpScale(n - 1, st.mode));
});

check('Ice cannot hold a round in place for good, and a longer freeze still lands', () => {
  const save = new SaveManager(); save.resetProfile();
  const st = createMatchState({ mapId: 'sunlit_gate', modeId: 'standard', heroId: 'vance' }, save);
  const sim = new Simulation(st, save), e = spawnEnemy(st, 'iron_guard', 0, false, 100);
  e.hp = e.maxHp = 1e9; st.waveActive = true;
  for (let i = 0; i < 60 * 20; i++) { if (i % 20 === 0) applyStatus(e, { freezeDur: 1.1, state: st }, save); sim.step(1 / 60); }
  assert.ok(e.dist > 300, `20 seconds of freezing left it at ${e.dist.toFixed(0)}`);
  applyStatus(e, { freezeDur: 1.1, state: st }, save); applyStatus(e, { freezeDur: 3, state: st }, save);
  assert.ok(e.freezeTimer >= 3, 'An ability must not be wasted on a thawing enemy');
});

console.log(`SUNFORGE SYSTEMS VERIFICATION ${failed ? 'FAIL' : 'PASS'} (${passed} suites, ${failed} failures)`);
