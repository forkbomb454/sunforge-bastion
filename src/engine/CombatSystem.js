// SUNFORGE: BASTION PROTOCOL — Spatial Hash Grid, Status Rules, Synergies, Damage & Enemy Spawning

import { WORLD, STATUS_RULES, ECONOMY, computeDamageBreakdown, getMasteryRank } from '../config/balance.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { SYNERGY_DEFS } from '../data/towers.js';
import { posAtDist, getMaxDist } from './PathSystem.js';
import { getTalentBonus, hasRelic } from './GameState.js';
import { getHpScaleForWave } from './WaveDirector.js';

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

  const hpScale = isBoss
    ? (state.mode.bossRush ? state.mode.hpMult : state.mode.hpMult * (wave > 100 ? 1 + (wave - 100) * 0.04 : 1))
    : getHpScaleForWave(wave, state.mode);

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
    healerAmt: def.healerAmt || 0,
    phaseCd: def.phaseCd || 0,
    phaseTimer: def.phaseCd || 0,
    splitInto: def.splitInto || null,
    // Stats
    maxHp: Math.round(def.hp * hpScale),
    hp: Math.round(def.hp * hpScale),
    maxShield: Math.round((def.shield || 0) * (isBoss ? state.mode.hpMult : Math.min(8, hpScale * 0.65 + 0.35))),
    shield: Math.round((def.shield || 0) * (isBoss ? state.mode.hpMult : Math.min(8, hpScale * 0.65 + 0.35))),
    shieldHitTimer: 0,
    armor: def.armor || 0,
    regen: (def.regen || 0) * (isBoss ? 1 : Math.min(4, 0.8 + wave * 0.03)),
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
    lastSourceId: 0
  };
  enemy.progress = enemy.dist / Math.max(1, enemy.maxDist);
  state.enemies.push(enemy);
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

export function addRing(state, x, y, r, color = '#f5cb3b', dur = 0.35) {
  if (state.rings.length > 48) state.rings.shift();
  state.rings.push({ x, y, r, color, life: dur, maxLife: dur });
}

export function addParticles(state, x, y, color = '#ffe58a', count = 6, speed = 75, size = 3) {
  if (!state || !state.particles || state.disableParticles) return;
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= 140) state.particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.45 + Math.random() * 0.75);
    const life = 0.25 + Math.random() * 0.30;
    state.particles.push({
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color,
      size: size * (0.7 + Math.random() * 0.6),
      life, maxLife: life
    });
  }
}

export function triggerShake(state, mag = 4) {
  if (!state) return;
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
      enemy.freezeTimer = Math.max(enemy.freezeTimer, opts.freezeDur * durMult);
      enemy.chillTimer = Math.max(enemy.chillTimer, opts.freezeDur * durMult);
    }
    if (opts.brittleBonus) enemy.brittleBonus = Math.max(enemy.brittleBonus, opts.brittleBonus);
  }
  if (opts.burnDps > 0) {
    enemy.burnStacks = Math.min(STATUS_RULES.burn.maxStacks, enemy.burnStacks + 1);
    enemy.burnDps = Math.max(enemy.burnDps, opts.burnDps);
    enemy.burnTimer = Math.max(enemy.burnTimer, (opts.burnDur || 3.0) * durMult);
  }
  if (opts.poisonDps > 0) {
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
    enemy.dist = Math.max(0, enemy.dist - opts.knockback);
    const pos = posAtDist(opts.state.geom, enemy.laneIdx, enemy.dist, false);
    if (pos) { enemy.x = pos.x; enemy.y = pos.y; }
  }
}

export function damageEnemy(state, enemy, rawDmg, dmgType, source, opts = {}, saveMgr = null) {
  if (!enemy || enemy.dead) return 0;

  let mult = 1.0;
  // Talent: global boss/elite bonus & crit
  const bossTal = getTalentBonus(saveMgr?.profile, 'off_boss');
  if (bossTal > 0 && enemy.elite) mult += bossTal * 0.12;
  if (opts.eliteBonus && enemy.elite) mult += opts.eliteBonus;
  if (opts.antiAirBonus && enemy.flying) mult += opts.antiAirBonus;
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
  if (baseCrit > 0 && Math.random() < baseCrit) {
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
    if (res.immune && Math.random() < 0.25) addFloatingText(state, enemy.x, enemy.y - 12, 'IMMUNE', '#9bb0c4', 10);
    return 0;
  }

  if (res.shieldDmg > 0) {
    enemy.shield = Math.max(0, enemy.shield - res.shieldDmg);
    enemy.shieldHitTimer = STATUS_RULES.shield.regenDelaySec;
  }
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

  if (opts.transmuteGold > 0 && !enemy.isBoss && Math.random() < 0.35) {
    const g = Math.round(opts.transmuteGold);
    state.gold += g;
    state.goldEarned += g;
  }

  if (isCrit && saveMgr?.profile?.settings?.damageNumbers !== false) {
    addFloatingText(state, enemy.x, enemy.y - 14, `${Math.round(dealt)}!`, '#ffe169', 13);
  } else if (dealt >= 120 && saveMgr?.profile?.settings?.damageNumbers !== false && Math.random() < 0.28) {
    addFloatingText(state, enemy.x, enemy.y - 10, `${Math.round(dealt)}`, '#f4e8c9', 11);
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
    state
  }, saveMgr);

  if (enemy.hp <= 0 && !enemy.dead) {
    killEnemy(state, enemy, source, saveMgr);
  }
  return dealt;
}

export function killEnemy(state, enemy, source, saveMgr) {
  enemy.dead = true;
  if (enemy.isDecoy) {
    addRing(state, enemy.x, enemy.y, 26, '#42f5d4', 0.3);
    return;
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

  const goldGain = Math.max(1, Math.round(enemy.reward * goldMult));
  state.gold += goldGain;
  state.goldEarned += goldGain;
  if (state.gold > state.peakGold) state.peakGold = state.gold;

  // Assassin T5 Blade of the Eclipse: instant cooldown reset on kill!
  if (source && source.defId === 'assassin' && source.tiers?.[0] >= 5) {
    source.cd = 0;
  }

  // Alchemist T5 Viral Death Blast
  if (source && source.deathBlast) {
    addRing(state, enemy.x, enemy.y, 58, '#a8f05b', 0.32);
    for (const o of state.enemies) {
      if (o.dead || o.id === enemy.id) continue;
      if (Math.hypot(o.x - enemy.x, o.y - enemy.y) <= 58) {
        damageEnemy(state, o, source.deathBlast, 'arcane', source, { poisonDps: 30 }, saveMgr);
      }
    }
  }

  // Pop particle burst!
  const mat = enemy.isBoss ? 'boss' : (enemy.chillTimer > 0 || enemy.freezeTimer > 0 ? 'cryo' : (enemy.armor >= 10 ? 'armored' : (enemy.maxShield > 0 ? 'shield' : 'soft')));
  addParticles(
    state, enemy.x, enemy.y,
    mat === 'cryo' ? '#9ae8ff' : (enemy.accent || enemy.color),
    enemy.isBoss ? 24 : 7,
    enemy.isBoss ? 150 : 85,
    enemy.isBoss ? 5 : 3
  );

  // Boss Kill rewards
  if (enemy.isBoss) {
    state.bossesDefeated++;
    const def = BOSS_DEFS[enemy.defId];
    const cores = Math.round(((def?.starCores || ECONOMY.BOSS_KILL_STAR_CORES)) * (1 + getTalentBonus(saveMgr?.profile, 'tac_cores') * 0.15));
    if (saveMgr) saveMgr.addStarCores(cores);
    addRing(state, enemy.x, enemy.y, 120, '#f5cb3b', 0.8);
    triggerShake(state, 9);
    addFloatingText(state, enemy.x, enemy.y - 20, `BOSS DEFEATED +${goldGain}g +${cores}★`, '#ffe169', 15);
    state.events.push({ type: 'boss_kill', bossId: enemy.defId, name: enemy.name, mat: 'boss' });
  } else {
    state.events.push({ type: 'kill', tag: enemy.tag, mat });
  }

  // Splitters spawn children right at death distance!
  if (enemy.splitInto && enemy.splitInto.length) {
    enemy.splitInto.forEach((cid, i) => {
      const child = spawnEnemy(state, cid, enemy.laneIdx, false, Math.max(0, enemy.dist - i * 10));
      if (child) child.revealedTimer = enemy.revealedTimer;
    });
  }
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
    if (e.revealedTimer > 0) e.revealedTimer -= dt;
    if (e.stunImmTimer > 0) e.stunImmTimer -= dt;
    if (e.chillTimer > 0) e.chillTimer -= dt;
    if (e.weakenTimer > 0) e.weakenTimer -= dt;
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
        damageEnemy(state, e, dmg, 'thermal', null, {}, saveMgr);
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
        damageEnemy(state, e, dmg, 'arcane', null, { armorPierce: 0.7 }, saveMgr);
        if (e.dead) { state.enemies.splice(i, 1); continue; }
      }
    } else {
      e.poisonStacks = 0;
    }

    // Disruptor enemies pulse jams on nearby towers!
    if (e.disruptCd > 0) {
      e.disruptTimer -= dt;
      if (e.disruptTimer <= 0) {
        e.disruptTimer = e.disruptCd;
        const jamResistTalent = 1 - getTalentBonus(saveMgr?.profile, 'def_jam') * 0.25;
        let globalAntiJam = false;
        for (const t of state.towers) if (t.globalAntiJam) globalAntiJam = true;
        if (!globalAntiJam) {
          addRing(state, e.x, e.y, e.disruptRange, e.defId === 'frost_howler' ? '#9ae8ff' : '#f5b82e', 0.45);
          for (const t of state.towers) {
            if (Math.hypot(t.x - e.x, t.y - e.y) <= e.disruptRange) {
              if (t.antiJam || t.auraProtectedJam) continue;
              const dur = e.disruptDur * jamResistTalent * (t.auraJamMult || 1.0);
              if (e.defId === 'frost_howler') t.slowTimer = Math.max(t.slowTimer, dur);
              else t.jamTimer = Math.max(t.jamTimer, dur);
            }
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
    e.dist += e.speed * speedMult * dt;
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
      state.events.push({ type: 'leak', lives: cost });
      if (state.lives <= 0) {
        state.gameOver = true;
        state.victory = false;
      }
    }
  }
}
