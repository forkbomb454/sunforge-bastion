// SUNFORGE: BASTION PROTOCOL — Application Bootstrap, Fixed-Timestep Loop & Android Bridge

import { WORLD } from './config/balance.js';
import { COSMETIC_SKINS } from './data/progression.js';
import { TOWER_LIST } from './data/towers.js';
import { SaveManager } from './storage/SaveManager.js';
import { createMatchState, serializeState, deserializeState, offerRelicDraft, pickRelic } from './engine/GameState.js';
import { Simulation } from './engine/Simulation.js';
import { placeTower, upgradeTower, sellTower, collectBank, clearObstacle, triggerTowerAbility, rebuildTowerStats, ascendTower, findSmartPlacementSpot, TARGET_MODES } from './engine/TowerSystem.js';
import { deployHero, buyHeroLevel, triggerHeroAbility, rebuildHeroStats } from './engine/HeroSystem.js';
import { evaluateSynergies } from './engine/CombatSystem.js';
import { TerrainRenderer } from './render/TerrainRenderer.js';
import { renderUnits } from './render/UnitRenderer.js';
import { renderEffects } from './render/EffectsRenderer.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { MenuUI } from './ui/MenuUI.js';
import { HudUI } from './ui/HudUI.js';

function haptic(ms = 14) {
  try {
    if (!saveMgr.profile.settings.haptics) return;
    if (window.AndroidBridge && window.AndroidBridge.vibrate) window.AndroidBridge.vibrate(ms);
    else if (navigator.vibrate) navigator.vibrate(ms);
  } catch (_) {}
}

const saveMgr = new SaveManager();
const sound = new SoundEngine();
sound.applySettings(saveMgr.profile.settings);

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menuRoot = document.getElementById('menuRoot');

const terrainRenderer = new TerrainRenderer();
let state = null;
let sim = null;
let mode = 'menu'; // menu | game
let selectedTowerId = null;
let selectedObsId = null;
let selectedEnemyId = null;
let placement = { active: false, defId: null, isHero: false, x: -1, y: -1 };
let lastTime = 0;
let acc = 0;

function getSelectedEntities() {
  if (!state) return { t: null, h: null, obs: null, enemy: null };
  const t = state.towers.find(x => x.id === selectedTowerId) || null;
  const h = state.hero && state.hero.id === selectedTowerId ? state.hero : null;
  const obs = state.obstacles.find(o => o.id === selectedObsId && !o.cleared) || null;
  const enemy = state.enemies.find(e => e.id === selectedEnemyId && !e.dead) || null;
  return { t, h, obs, enemy };
}

function getTrailColor() {
  const sk = COSMETIC_SKINS.find(s => s.id === saveMgr.profile.cosmetics.equipped);
  return sk ? sk.trail : '#f5cb3b';
}

function launchMatch(opts, restoredState = null) {
  sound.unlock();
  state = restoredState || createMatchState(opts, saveMgr);
  if (restoredState) evaluateSynergies(state, saveMgr);
  sim = new Simulation(state, saveMgr);
  selectedTowerId = null;
  selectedObsId = null;
  selectedEnemyId = null;
  placement = { active: false, defId: null, isHero: false, x: -1, y: -1 };
  mode = 'game';
  menuUI.hide();
  hudUI.show();
  hudUI.setTab('build');
  sound.setMusicMode('combat');
  terrainRenderer.buildCache(state.map);
  hudUI.toast(`${state.map.name} • ${state.mode.name}`);
}

const menuUI = new MenuUI(menuRoot, saveMgr, sound, {
  onStartMatch: (opts) => launchMatch(opts),
  onContinueMatch: () => {
    const snap = saveMgr.loadMatch();
    if (!snap) return hudUI.toast('No saved match found.');
    const restored = deserializeState(snap.data, saveMgr, rebuildTowerStats, rebuildHeroStats);
    if (!restored) return hudUI.toast('Saved match could not load.');
    launchMatch({}, restored);
    hudUI.toast(`Resumed Wave ${restored.wave}!`);
  },
  onSettingsChanged: () => sound.applySettings(saveMgr.profile.settings),
  onNotify: (msg) => hudUI.toast(msg)
});

const hudUI = new HudUI(saveMgr, {
  onCycleSpeed: () => {
    if (!state) return;
    sound.click();
    state.speed = state.speed === 1 ? 2 : (state.speed === 2 ? 3 : 1);
  },
  onToggleAuto: () => {
    if (!state) return;
    sound.click();
    state.autoWave = !state.autoWave;
    saveMgr.profile.settings.autoStartWave = state.autoWave;
    saveMgr.saveProfile();
  },
  onSendWave: () => {
    if (!sim) return;
    sound.unlock();
    if (sim.startNextWave()) { haptic(16); hudUI.toast(`Wave ${state.wave} incoming!`); }
  },
  onTogglePause: () => {
    if (!state || state.gameOver) return;
    sound.click();
    state.paused = !state.paused;
    if (state.paused) hudUI.showPause(state);
    else hudUI.hidePause();
  },
  onSaveMatch: () => {
    if (!state) return;
    const ok = saveMgr.saveMatch(serializeState(state));
    sound.click();
    hudUI.toast(ok ? `Match saved at Wave ${state.wave}!` : 'Save failed.');
  },
  onOpenSettings: () => {
    sound.click();
    menuUI.openSettingsModal(true);
  },
  onConfirmHome: () => {
    if (!state) return;
    if (!state.gameOver) saveMgr.saveMatch(serializeState(state));
    quitToMenu();
  },
  onQuitToMenu: () => quitToMenu(),
  onRestartMatch: () => {
    if (!state) return;
    launchMatch({ mapId: state.mapId, modeId: state.modeId, heroId: state.heroId, challengeKey: state.challengeKey });
  },
  onContinueEndless: () => {
    if (!sim) return;
    sim.continueEndless();
    hudUI.els.endOverlay.innerHTML = '';
    hudUI.toast('Endless Mode engaged!');
  },
  onSelectHeroShop: () => {
    if (!state) return;
    sound.click();
    if (state.hero) {
      selectedTowerId = state.hero.id; selectedObsId = null; selectedEnemyId = null;
      placement.active = false;
      hudUI.setTab('inspect');
    } else {
      const spot = findSmartPlacementSpot(state, state.heroId, true);
      placement = { active: true, defId: state.heroId, isHero: true, x: spot.x, y: spot.y };
    }
  },
  onSelectTowerShop: (defId) => {
    sound.click();
    const spot = findSmartPlacementSpot(state, defId, false);
    placement = { active: true, defId, isHero: false, x: spot.x, y: spot.y };
  },
  onConfirmPlacement: () => attemptPlace(placement.x, placement.y),
  onCancelPlacement: () => { placement.active = false; sound.click(); },
  onUpgradeTower: (t, pi) => {
    const res = upgradeTower(state, t, pi, saveMgr);
    if (res.ok) { haptic(18); hudUI.inspKey = ''; hudUI.toast(`Upgraded to ${t.tiers.join('-')}`); }
    else hudUI.toast(res.reason);
  },
  onAscendTower: (t) => {
    const res = ascendTower(state, t, saveMgr);
    if (res.ok) { haptic(28); hudUI.inspKey = ''; hudUI.toast(`☀ Ascended Rank ${res.rank}!`); }
    else hudUI.toast(res.reason);
  },
  onToggleMute: () => {
    saveMgr.profile.settings.muted = !saveMgr.profile.settings.muted;
    saveMgr.saveProfile();
    sound.applySettings(saveMgr.profile.settings);
    hudUI.invalidateAll();
  },
  onSellTower: (t) => {
    const res = sellTower(state, t, saveMgr);
    if (res.ok) { selectedTowerId = null; hudUI.inspKey = ''; hudUI.setTab('build'); }
    else hudUI.toast(res.reason);
  },
  onCollectBank: (t) => {
    const amt = collectBank(state, t);
    if (amt > 0) { haptic(20); hudUI.inspKey = ''; }
  },
  onClearObstacle: (obsId) => {
    const res = clearObstacle(state, obsId, saveMgr);
    if (res.ok) { selectedObsId = null; haptic(22); hudUI.inspKey = ''; hudUI.toast(`Cleared! +${res.salvage}g salvage`); }
    else hudUI.toast(res.reason);
  },
  onHeroAbility: (id) => {
    if (triggerHeroAbility(state, id, saveMgr)) { haptic(24); hudUI.toast('Hero Ability Activated!'); }
  },
  onTowerAbility: (tid) => {
    const t = state.towers.find(x => x.id === tid);
    if (t && triggerTowerAbility(state, t, saveMgr)) { haptic(22); hudUI.toast('Tower Ability Activated!'); }
  },
  onMapMechanic: () => {
    if (sim && sim.activateMapMechanic()) { haptic(24); hudUI.toast(`${state.map.mechanic.name} triggered!`); }
  },
  onBuyHeroLevel: () => {
    const res = buyHeroLevel(state, saveMgr);
    if (res.ok) { haptic(20); hudUI.inspKey = ''; hudUI.toast(`Hero reached Level ${res.level}!`); }
    else hudUI.toast(res.reason);
  },
  onOpenWaveIntel: () => {
    if (!state) return;
    sound.click();
    hudUI.showWaveIntel(state);
  },
  onOpenRelicDraft: () => {
    if (!state) return;
    sound.click();
    hudUI.showRelicDraft(state);
  },
  onPickRelic: (id) => {
    if (!state) return;
    if (pickRelic(state, id)) {
      sound.click();
      haptic(24);
      state.towers.forEach(t => rebuildTowerStats(state, t, saveMgr));
      hudUI.hideRelicDraft();
      hudUI.invalidateAll();
      hudUI.toast('Bastion Relic Equipped!');
    }
  }
});

hudUI.bind(document);
menuUI.renderMainMenu();
sound.setMusicMode('menu');

function quitToMenu() {
  mode = 'menu';
  state = null;
  sim = null;
  hudUI.hide();
  menuUI.renderMainMenu();
  sound.setMusicMode('menu');
}

function attemptPlace(wx, wy) {
  if (!state || !placement.active) return;
  const res = placement.isHero
    ? deployHero(state, wx, wy, saveMgr)
    : placeTower(state, placement.defId, wx, wy, saveMgr);
  if (res.ok) {
    haptic(20);
    selectedTowerId = placement.isHero ? res.hero.id : res.tower.id;
    selectedObsId = null;
    placement.active = false;
    hudUI.setTab('inspect');
  } else {
    hudUI.toast(res.reason);
  }
}

function canvasWorldPoint(clientX, clientY, isTouch = false) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / Math.max(1, rect.width)) * WORLD.WIDTH;
  let y = ((clientY - rect.top) / Math.max(1, rect.height)) * WORLD.HEIGHT;
  if (isTouch && placement.active) y = Math.max(24, y - 34); // Android finger-offset!
  return { x, y };
}

canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'game' || !placement.active) return;
  const pt = canvasWorldPoint(e.clientX, e.clientY, e.pointerType === 'touch');
  placement.x = pt.x;
  placement.y = pt.y;
});

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'game' || !state) return;
  sound.unlock();
  const isTouch = e.pointerType === 'touch';
  const pt = canvasWorldPoint(e.clientX, e.clientY, isTouch);

  if (placement.active) {
    placement.x = pt.x;
    placement.y = pt.y;
    if (isTouch) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    } else {
      attemptPlace(pt.x, pt.y);
    }
    return;
  }

  // Click/tap gold ingot
  for (let i = state.ingots.length - 1; i >= 0; i--) {
    const g = state.ingots[i];
    if (Math.hypot(pt.x - g.x, pt.y - g.y) <= 22) {
      state.gold += g.value; state.goldEarned += g.value;
      state.ingots.splice(i, 1);
      haptic(10);
      hudUI.toast(`+${g.value}g`);
      return;
    }
  }

  // Select Hero
  if (state.hero && Math.hypot(pt.x - state.hero.x, pt.y - state.hero.y) <= 24) {
    selectedTowerId = state.hero.id; selectedObsId = null; selectedEnemyId = null;
    hudUI.setTab('inspect');
    return;
  }

  // Select Tower
  for (const t of state.towers) {
    if (Math.hypot(pt.x - t.x, pt.y - t.y) <= t.radius + 8) {
      selectedTowerId = t.id; selectedObsId = null; selectedEnemyId = null;
      hudUI.setTab('inspect');
      return;
    }
  }

  // Select Obstacle
  for (const ob of state.obstacles) {
    if (!ob.cleared && Math.hypot(pt.x - ob.x, pt.y - ob.y) <= ob.r + 6) {
      selectedTowerId = null; selectedObsId = ob.id; selectedEnemyId = null;
      hudUI.setTab('inspect');
      return;
    }
  }

  // Select Live Enemy / Boss
  for (const en of state.enemies) {
    if (!en.dead && Math.hypot(pt.x - en.x, pt.y - en.y) <= Math.max(20, en.radius + 8)) {
      selectedEnemyId = en.id; selectedTowerId = null; selectedObsId = null;
      hudUI.setTab('inspect');
      return;
    }
  }

  selectedTowerId = null;
  selectedObsId = null;
  selectedEnemyId = null;
  hudUI.inspKey = '';
});

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (mode !== 'game' || !state) return;
  const k = e.key.toUpperCase();
  if (k === 'ESCAPE') {
    if (hudUI.els.waveOverlay?.innerHTML) { hudUI.hideWaveIntel(); return; }
    if (hudUI.els.relicOverlay?.innerHTML) { hudUI.hideRelicDraft(); return; }
    if (placement.active) { placement.active = false; return; }
    state.paused = !state.paused;
    if (state.paused) hudUI.showPause(state); else hudUI.hidePause();
    return;
  }
  if (k === 'P') {
    state.paused = !state.paused;
    if (state.paused) hudUI.showPause(state); else hudUI.hidePause();
    return;
  }
  if (k === 'M') {
    hudUI.cb.onToggleMute?.();
    return;
  }
  if (e.code === 'Tab') {
    const sel = state.towers.find(x => x.id === selectedTowerId) || (state.hero && state.hero.id === selectedTowerId ? state.hero : null);
    if (sel) {
      e.preventDefault();
      const idx = TARGET_MODES.indexOf(sel.targetMode);
      sel.targetMode = TARGET_MODES[(idx + 1) % TARGET_MODES.length];
      hudUI.inspKey = '';
      hudUI.toast(`Target: ${sel.targetMode}`);
    }
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); sim?.startNextWave(); return; }
  if (k === 'F') { state.speed = state.speed === 1 ? 2 : (state.speed === 2 ? 3 : 1); return; }

  const match = TOWER_LIST.find(t => t.hotkey === k);
  if (match && saveMgr.isTowerUnlocked(match.id)) {
    const spot = findSmartPlacementSpot(state, match.id, false);
    placement = { active: true, defId: match.id, isHero: false, x: spot.x, y: spot.y };
  }
});

// Auto-pause on Android home/background switch
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'game' && state && !state.paused && !state.gameOver) {
    state.paused = true;
    saveMgr.saveMatch(serializeState(state));
    hudUI.showPause(state);
  }
});

// Android Hardware Back Button Bridge
window.__onAndroidBack = function() {
  if (hudUI.els.waveOverlay?.innerHTML) { hudUI.hideWaveIntel(); return true; }
  if (hudUI.els.relicOverlay?.innerHTML) { hudUI.hideRelicDraft(); return true; }
  if (menuUI.activeModal) {
    if (mode === 'game') menuUI.hide();
    else menuUI.renderMainMenu();
    return true;
  }
  if (mode === 'game' && state) {
    if (placement.active) { placement.active = false; return true; }
    if (state.gameOver) { quitToMenu(); return true; }
    state.paused = !state.paused;
    if (state.paused) hudUI.showPause(state); else hudUI.hidePause();
    return true;
  }
  return false;
};

// Expose safe read-only debug/QA handle for verification
window.__SUNFORGE__ = {
  getState: () => state,
  getProfile: () => saveMgr.profile,
  getMode: () => mode,
  placeTestTower: (id, x, y) => placeTower(state, id, x, y, saveMgr),
  ascendTower: (t) => ascendTower(state, t, saveMgr),
  findSmartSpot: (id) => findSmartPlacementSpot(state, id, false),
  offerRelicDraft: () => offerRelicDraft(state),
  pickRelic: (id) => {
    const ok = pickRelic(state, id);
    if (ok) state.towers.forEach(t => rebuildTowerStats(state, t, saveMgr));
    return ok;
  },
  selectEnemy: (id) => { selectedEnemyId = id; selectedTowerId = null; selectedObsId = null; hudUI.setTab('inspect'); }
};

function frame(now) {
  if (!lastTime) lastTime = now;
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (mode === 'game' && state && sim) {
    state.disableParticles = saveMgr.profile.settings.particles === 'low';
    acc += rawDt * (state.paused ? 0 : state.speed);
    let steps = 0;
    while (acc >= WORLD.FIXED_DT && steps < WORLD.MAX_STEPS_PER_FRAME * state.speed) {
      sim.step(WORLD.FIXED_DT);
      acc -= WORLD.FIXED_DT;
      steps++;
    }
    if (steps >= WORLD.MAX_STEPS_PER_FRAME * state.speed) acc = 0;

    // Adaptive Music Mode
    const hasBoss = state.enemies.some(e => e.isBoss && !e.dead);
    sound.setMusicMode(hasBoss ? 'boss' : 'combat');
    sound.handleEvents(state.events);

    // End Screen trigger
    if (state.gameOver && !hudUI.els.endOverlay.innerHTML) {
      if (state.victory) sound.victory(); else sound.defeat();
      hudUI.showEnd(state);
    }

    // Render 2.5D Battlefield with optional micro screen shake
    const { t, h, obs, enemy } = getSelectedEntities();
    ctx.save();
    if (state.screenShake > 0.1 && saveMgr.profile.settings.particles !== 'low') {
      ctx.translate((Math.random() - 0.5) * state.screenShake * 1.4, (Math.random() - 0.5) * state.screenShake * 1.4);
    }
    terrainRenderer.render(ctx, state, state.paused ? 0 : rawDt, saveMgr.profile.settings.particles);
    renderUnits(ctx, state, selectedEnemyId || selectedTowerId, rawDt);
    renderEffects(ctx, state, placement, getTrailColor());
    ctx.restore();

    // Update Key-Diffed HUD
    hudUI.update(state, t, h, obs, enemy, placement);
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
