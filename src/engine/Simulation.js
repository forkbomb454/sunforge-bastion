// Advances a match one fixed step at a time. Also map devices, achievements and rewards.

import { WORLD, ECONOMY } from '../config/balance.js';
import { ACHIEVEMENT_DEFS, TOWER_LEVELS } from '../data/progression.js';
import { getTalentBonus, hasRelic, offerRelicDraft } from './GameState.js';
import { buildWaveQueue } from './WaveDirector.js';
import { SpatialGrid, spawnEnemy, updateEnemies, damageEnemy, applyStatus, addFloatingText, addRing, addFx, addImpact, triggerShake, evaluateSynergies } from './CombatSystem.js';
import { updateTowers, updateIngots, processWaveEconomy } from './TowerSystem.js';
import { updateProjectiles, updateStrikes, updatePools, updateMines, updateSummons } from './Weapons.js';
import { updateHero, grantHeroXP } from './HeroSystem.js';
import { updateBosses } from './BossSystem.js';

export class Simulation {
  constructor(state, saveMgr) {
    this.state = state;
    this.saveMgr = saveMgr;
    this.grid = new SpatialGrid(WORLD.GRID_CELL);
    this.achCheckTimer = 0;
    this.finalized = false;
  }

  startNextWave() {
    const s = this.state;
    if (s.waveActive || s.gameOver) return false;
    s.wave++;
    // Quarry dynamic gate rotates lane every wave!
    if (s.map.dynamicGate && s.map.paths.length > 1) {
      s.activeGateLane = (s.wave - 1) % s.map.paths.length;
    }
    s.spawnQueue = buildWaveQueue(s.wave, s);
    s.spawnTimer = s.spawnQueue.length ? s.spawnQueue[0].delay : 0;
    s.waveActive = true;
    s.events.push({ type: 'wave_start', wave: s.wave });
    return true;
  }

  activateMapMechanic() {
    const s = this.state;
    const mech = s.map.mechanic;
    if (!mech || s.mapMechCd > 0) return false;

    const cdMult = (getTalentBonus(this.saveMgr?.profile, 'sup_map') > 0 ? 0.75 : 1.0) * (hasRelic(s, 'relic_haste') ? 0.82 : 1.0);
    s.mapMechCd = mech.cd * cdMult;
    s.mapMechFlash = 0.6;
    s.mapMechUses++;
    if (this.saveMgr) this.saveMgr.profile.stats.abilitiesUsed++;
    s.events.push({ type: 'map_mech', id: mech.id });
    if (['avalanche', 'eruption', 'bastion_mortar', 'grid_emp'].includes(mech.id)) triggerShake(s, 5);

    const living = s.enemies.filter(e => !e.dead);
    switch (mech.id) {
      case 'sun_bell':
        s.sunBellTimer = 6.0;
        for (const e of living) e.revealedTimer = Math.max(e.revealedTimer, 7.0);
        addRing(s, 480, 300, 320, '#f5cb3b', 0.6);
        break;
      case 'waterwheel':
        for (const e of living) applyStatus(e, { slowFactor: 0.45, slowDur: 4.0, isCryo: true, state: s }, this.saveMgr);
        s.gold += 65; s.goldEarned += 65;
        addFloatingText(s, 480, 260, '+65', '#5ad1f5', 14);
        break;
      case 'harvest_gust':
        for (const e of living) applyStatus(e, { knockback: 95, state: s }, this.saveMgr);
        addRing(s, 480, 300, 300, '#c9f25c', 0.55);
        break;
      case 'quarry_gate':
        s.activeGateLane = (s.activeGateLane + 1) % Math.max(1, s.map.paths.length);
        for (const e of living) applyStatus(e, { stunDur: 1.0, state: s }, this.saveMgr);
        addFloatingText(s, 480, 280, `Lane ${s.activeGateLane + 1} open`, '#f2b830', 14);
        break;
      case 'avalanche':
        for (const e of living) {
          applyStatus(e, { freezeDur: 3.2, bossChill: true, brittleBonus: 0.5, state: s }, this.saveMgr);
          damageEnemy(s, e, 45 + s.wave * 3, 'cryo', null, { ignoreImmunity: true }, this.saveMgr);
        }
        living.slice(0, 14).forEach(e => addFx(s, 'frost', e.x, e.y, 40, '#aef0ff', 0.8));
        addRing(s, 480, 300, 380, '#aef0ff', 0.7);
        break;
      case 'steam_vent':
        for (const e of living) {
          if (e.shield > 0) e.shield *= 0.4;
          damageEnemy(s, e, 75 + s.wave * 5, 'thermal', null, {}, this.saveMgr);
        }
        living.slice(0, 14).forEach(e => addFx(s, 'dust', e.x, e.y, 42, '#ffffff', 0.8));
        addRing(s, 480, 300, 300, '#f28b3b', 0.55);
        break;
      case 'spore_cloud':
        for (const e of living) {
          applyStatus(e, { poisonDps: 24 + s.wave * 1.5, poisonDur: 5.5, state: s }, this.saveMgr);
          applyStatus(e, { poisonDps: 24 + s.wave * 1.5, poisonDur: 5.5, state: s }, this.saveMgr);
        }
        addRing(s, 480, 300, 340, '#a8f05b', 0.65);
        break;
      case 'solar_lens': {
        const strong = [...living].sort((a, b) => (b.hp + b.shield) - (a.hp + a.shield))[0];
        if (strong) {
          s.beams.push({ x1: 480, y1: 0, x2: strong.x, y2: strong.y, color: '#ffe169', width: 9, glow: true, chain: false, life: 0.45 });
          addImpact(s, strong.x, strong.y, 60, 'thermal');
          damageEnemy(s, strong, 320 + s.wave * 24, 'arcane', null, { armorPierce: 1.0, ignoreImmunity: true }, this.saveMgr);
        }
        break;
      }
      case 'eruption':
        for (const e of living) {
          if (!e.flying) applyStatus(e, { burnDps: 34 + s.wave * 2.2, burnDur: 5.0, state: s }, this.saveMgr);
          if (!e.flying) damageEnemy(s, e, 60 + s.wave * 4, 'thermal', null, {}, this.saveMgr);
        }
        living.filter(e => !e.flying).slice(0, 12).forEach(e => addImpact(s, e.x, e.y, 46, 'thermal'));
        addRing(s, 480, 300, 340, '#ff5b38', 0.65);
        break;
      case 'bastion_mortar':
        for (const e of living) {
          damageEnemy(s, e, 110 + s.wave * 6, 'explosive', null, { stunDur: 1.1, state: s }, this.saveMgr);
        }
        living.slice(0, 12).forEach(e => addImpact(s, e.x, e.y, 52, 'explosive'));
        addRing(s, 480, 300, 360, '#f28b3b', 0.6);
        break;
      case 'grid_emp':
        for (const e of living) {
          e.shield = 0;
          if (e.disruptCd > 0) applyStatus(e, { stunDur: 3.0, state: s }, this.saveMgr);
          damageEnemy(s, e, 65 + s.wave * 4, 'voltaic', null, {}, this.saveMgr);
        }
        living.slice(0, 14).forEach(e => addImpact(s, e.x, e.y, 38, 'voltaic'));
        addRing(s, 480, 300, 380, '#ffe169', 0.65);
        break;
      case 'eclipse_rewind':
        for (const e of living) applyStatus(e, { knockback: 120, state: s }, this.saveMgr);
        s.globalHasteTimer = Math.max(s.globalHasteTimer, 5.0);
        addRing(s, 480, 300, 380, '#75f2e6', 0.7);
        break;
      default:
        break;
    }
    return true;
  }

  step(dt) {
    const s = this.state;
    if (s.paused) return;
    if (s.gameOver) { this.fadeEffects(dt); return; } // the last blast finishes behind the result

    s.matchTime += dt;
    if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt * 14);
    if (s.mapMechCd > 0) s.mapMechCd = Math.max(0, s.mapMechCd - dt);
    if (s.mapMechFlash > 0) s.mapMechFlash = Math.max(0, s.mapMechFlash - dt);
    if (s.globalHasteTimer > 0) s.globalHasteTimer = Math.max(0, s.globalHasteTimer - dt);
    if (s.globalGoldTimer > 0) s.globalGoldTimer = Math.max(0, s.globalGoldTimer - dt);
    if (s.chronoFreezeTimer > 0) s.chronoFreezeTimer = Math.max(0, s.chronoFreezeTimer - dt);
    if (s.sunBellTimer > 0) s.sunBellTimer = Math.max(0, s.sunBellTimer - dt);

    // Skybreaker Storm active rain (Zephyr Ultimate)
    if (s.skyStormTimer > 0) {
      s.skyStormTimer -= dt;
      s._stormTick = (s._stormTick || 0) - dt;
      if (s._stormTick <= 0 && s.enemies.length > 0) {
        s._stormTick = 0.42;
        const pool = s.enemies.filter(e => !e.dead);
        const tgt = pool[Math.floor(Math.random() * pool.length)];
        if (tgt) {
          s.beams.push({ x1: tgt.x + (Math.random() - 0.5) * 40, y1: 0, x2: tgt.x, y2: tgt.y, color: '#ffe169', width: 3.5, chain: true, life: 0.22 });
          damageEnemy(s, tgt, 145 + (s.hero?.level || 1) * 14, 'voltaic', s.hero, { shieldMult: 3.0 }, this.saveMgr);
        }
      }
    }

    // Spawn queued wave enemies
    if (s.spawnQueue.length > 0) {
      s.spawnTimer -= dt;
      let spawnedSafety = 0;
      while (s.spawnQueue.length > 0 && s.spawnTimer <= 0 && spawnedSafety < 8) {
        const next = s.spawnQueue.shift();
        spawnEnemy(s, next.id, next.laneIdx, !!next.isBoss, 0);
        if (s.spawnQueue.length > 0) s.spawnTimer += s.spawnQueue[0].delay;
        spawnedSafety++;
      }
    }

    // Rebuild Spatial Hash Grid once per fixed step
    this.grid.rebuild(s.enemies);

    // Core simulation updates
    updateBosses(s, dt, this.saveMgr);
    updateTowers(s, dt, this.grid, this.saveMgr);
    updateHero(s, dt, this.grid, this.saveMgr);
    updateProjectiles(s, dt, this.grid, this.saveMgr);
    updateStrikes(s, dt, this.grid, this.saveMgr);
    updatePools(s, dt, this.grid, this.saveMgr);
    updateMines(s, dt, this.grid, this.saveMgr);
    updateSummons(s, dt, this.grid, this.saveMgr);
    updateEnemies(s, dt, this.grid, this.saveMgr);
    updateIngots(s, dt);

    this.fadeEffects(dt);

    // Wave clear check
    if (s.waveActive && s.spawnQueue.length === 0 && s.enemies.length === 0 && !s.gameOver) {
      s.waveActive = false;
      processWaveEconomy(s, this.saveMgr);
      this.awardRound();
      grantHeroXP(s, 75 + s.wave * 18, this.saveMgr);
      evaluateSynergies(s, this.saveMgr);
      if (s.wave === 3 || (s.wave >= 10 && s.wave % 10 === 0)) {
        offerRelicDraft(s);
      }

      if (!s.endlessMode && !s.wonOnce && s.wave >= s.targetWave) {
        s.wonOnce = true;
        s.victory = true;
        s.gameOver = true;
      } else if (s.autoWave && !s.gameOver) {
        s.betweenWaveTimer = 1.1;
      }
    }

    if (!s.waveActive && s.autoWave && !s.gameOver && s.wave > 0) {
      s.betweenWaveTimer -= dt;
      if (s.betweenWaveTimer <= 0) this.startNextWave();
    }

    // Periodically evaluate achievements (every 0.6s)
    this.achCheckTimer += dt;
    if (this.achCheckTimer >= 0.6) {
      this.achCheckTimer = 0;
      this.checkAchievements();
    }

    // Finalize match rewards on win/defeat once
    if (s.gameOver && !this.finalized) {
      this.finalized = true;
      this.finalizeMatch();
    }
  }

  /** Ages every purely visual list. */
  fadeEffects(dt) {
    const s = this.state;
    if (s.gameOver) {
      if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt * 14);
      s.projectiles.length = s.strikes.length = 0; // nothing hangs in mid-air behind the result
    }
    for (let i = s.beams.length - 1; i >= 0; i--) {
      s.beams[i].life -= dt;
      if (s.beams[i].life <= 0) s.beams.splice(i, 1);
    }
    for (let i = s.rings.length - 1; i >= 0; i--) {
      s.rings[i].life -= dt;
      if (s.rings[i].life <= 0) s.rings.splice(i, 1);
    }
    for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
      const f = s.floatingTexts[i];
      f.life -= dt; f.y += f.vy * dt;
      if (f.life <= 0) s.floatingTexts.splice(i, 1);
    }
    for (let i = s.fx.length - 1; i >= 0; i--) {
      s.fx[i].life -= dt;
      if (s.fx[i].life <= 0) s.fx.splice(i, 1);
    }
    if (s.particles) {
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        if (pt.vr) pt.rot += pt.vr * dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
    }
  }

  /** Every cleared round pays player XP, and tower XP shared by what was spent on each kind of tower. */
  awardRound() {
    const s = this.state, mgr = this.saveMgr;
    if (!mgr?.addTowerXP) return;
    const spent = {};
    let total = 0;
    for (const t of s.towers) { const v = Math.max(1, t.invested || 0); spent[t.defId] = (spent[t.defId] || 0) + v; total += v; }
    const pool = 30 + s.wave * 8;
    for (const [id, v] of Object.entries(spent)) {
      const xp = Math.round(pool * v / total);
      mgr.addTowerXP(id, xp);
      s.towerXpEarned[id] = (s.towerXpEarned[id] || 0) + xp;
    }
    this.awardXP(20 + s.wave * 3);
  }

  awardXP(amount) {
    const s = this.state, p = this.saveMgr.profile, before = p.level;
    this.saveMgr.addAccountXP(amount); // also saves the tower XP above
    s.xpEarned += amount;
    if (p.level === before) return;
    const towers = Object.keys(TOWER_LEVELS).filter(id => TOWER_LEVELS[id] > before && TOWER_LEVELS[id] <= p.level && !p.unlockedTowers.includes(id));
    p.unlockedTowers.push(...towers);
    this.saveMgr.saveProfile();
    s.newTowers.push(...towers);
    s.events.push({ type: 'player_level', level: p.level, towers });
  }

  checkAchievements() {
    if (!this.saveMgr) return;
    const p = this.saveMgr.profile;
    const s = this.state;
    const unlock = (id) => {
      if (p.achievements[id]) return;
      const def = ACHIEVEMENT_DEFS.find(a => a.id === id);
      if (!def) return;
      p.achievements[id] = Date.now();
      p.starCores += def.cores;
      p.totalStarCoresEarned += def.cores;
      s.events.push({ type: 'achievement', name: def.name, cores: def.cores });
      this.saveMgr.saveProfile();
    };

    if (p.stats.totalKills + s.kills >= 25) unlock('first_blood');
    if (s.wave >= 10) unlock('wave_10');
    if (s.wave >= 20) unlock('wave_20');
    if (s.wave >= 40 && s.wonOnce) unlock('wave_40');
    if (s.wave >= 60) unlock('wave_60');
    if (s.wave >= 80) unlock('wave_80');
    if (s.wave >= 100) unlock('wave_100');

    const t5Count = s.towers.filter(t => t.tiers.some(v => v >= 5)).length;
    if (t5Count >= 1) unlock('first_t5');
    if (t5Count >= 3) unlock('triple_t5');

    if (s.hero && s.hero.level >= 10) unlock('hero_lv10');
    if (s.hero && s.hero.level >= 20) unlock('hero_lv20');

    if (s.activeSynergies.length >= 1) unlock('syn_first');
    if (s.activeSynergies.length >= 3) unlock('syn_three');

    if (p.stats.bossesDefeated + s.bossesDefeated >= 1) unlock('boss_1');
    if (p.stats.bossesDefeated + s.bossesDefeated >= 5) unlock('boss_5');

    if (p.stats.totalKills + s.kills >= 1000) unlock('kills_1000');
    if (p.stats.totalKills + s.kills >= 10000) unlock('kills_10000');
    if (p.stats.totalGoldEarned + s.goldEarned >= 50000) unlock('gold_50k');

    if (s.wonOnce && s.modeId === 'hard') unlock('hard_win');
    if (s.wonOnce && s.modeId === 'boss_rush') unlock('boss_rush_win');

    const talentRanks = Object.values(p.talents).reduce((a, b) => a + b, 0);
    if (talentRanks >= 5) unlock('talent_5');
    if (s.mapMechUses >= 5) unlock('map_mech_5');

    // Secret Achievements
    if (s.obstaclesCleared >= 2) unlock('secret_demo');
    if (s.wonOnce && s.lives >= s.maxLives) unlock('secret_untouch');
    if (s.gold >= 15000) unlock('secret_gilded');
    if (s.chronoMedicTriggered) unlock('secret_chrono');
  }

  finalizeMatch() {
    if (!this.saveMgr) return;
    const s = this.state;
    const coreTalent = 1 + getTalentBonus(this.saveMgr.profile, 'tac_cores') * 0.15;
    let xpGain = s.victory ? 400 : 0; // on top of what each round already paid
    let cores = s.victory ? Math.round(s.mode.starCores * coreTalent) : Math.floor(s.wave * 0.6);

    if (s.victory && s.challengeKey && !this.saveMgr.profile.completedChallenges[s.challengeKey]) {
      this.saveMgr.profile.completedChallenges[s.challengeKey] = true;
      cores += s.challengeKey.startsWith('weekly:') ? 95 : 40;
      xpGain += s.challengeKey.startsWith('weekly:') ? 750 : 320;
    }

    this.saveMgr.addStarCores(cores);
    if (xpGain) this.awardXP(xpGain);
    this.saveMgr.recordMatch({
      victory: s.victory,
      mapId: s.mapId,
      modeId: s.modeId,
      mapName: s.map.name,
      modeName: s.mode.name,
      heroName: s.hero ? s.hero.name : s.heroId,
      wave: s.wave,
      kills: s.kills,
      damage: s.totalDamage,
      goldEarned: s.goldEarned,
      bossesDefeated: s.bossesDefeated
    });
    this.checkAchievements();
    s.endRewards = { xp: s.xpEarned, starCores: cores };
    if (s.victory) this.saveMgr.clearSavedMatch();
  }

  continueEndless() {
    this.state.endlessMode = true;
    this.state.gameOver = false;
    this.state.victory = false;
    this.state.targetWave = 9999;
    this.finalized = false;
  }
}
