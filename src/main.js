// Starts the game, runs the fixed-step loop and talks to the Android app.

import { WORLD } from './config/balance.js';
import { COSMETIC_SKINS, RELIC_DEFS } from './data/progression.js';
import { TOWER_LIST, TOWER_DEFS } from './data/towers.js';
import { HERO_DEFS } from './data/heroes.js';
import { SaveManager } from './storage/SaveManager.js';
import { createMatchState, serializeState, deserializeState, offerRelicDraft, pickRelic } from './engine/GameState.js';
import { Simulation } from './engine/Simulation.js';
import { placeTower, upgradeTower, sellTower, collectBank, clearObstacle, triggerTowerAbility, rebuildTowerStats, ascendTower, findSmartPlacementSpot, towerAvailability, TARGET_MODES, ABILITY_META } from './engine/TowerSystem.js';
import { deployHero, buyHeroLevel, triggerHeroAbility, rebuildHeroStats } from './engine/HeroSystem.js';
import { evaluateSynergies } from './engine/CombatSystem.js';
import { Stage } from './render/Stage.js';
import { Backdrop } from './render/Backdrop.js';
import { paintPortrait } from './render/UnitRenderer.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { MenuUI } from './ui/MenuUI.js';
import { HudUI } from './ui/HudUI.js';
import { Haptics } from './ui/Haptics.js';
import { bindShopDrag, toWorld } from './ui/DragPlace.js';

const saveMgr = new SaveManager();
const sound = new SoundEngine();
sound.applySettings(saveMgr.profile.settings);
const haptics = new Haptics(() => !!saveMgr.profile.settings.haptics);

const canvas = document.getElementById('gameCanvas');
const menuRoot = document.getElementById('menuRoot');
const stage = new Stage(canvas);
const backdrop = new Backdrop(document.getElementById('backdrop'));
const calmQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');

const NO_PLACEMENT = { active: false, defId: null, isHero: false, x: -1, y: -1, dragging: false };
let state = null;
let sim = null;
let mode = 'menu'; // menu | game
let selectedTowerId = null;
let selectedObsId = null;
let selectedEnemyId = null;
let placement = { ...NO_PLACEMENT };
let lastTime = 0;
let acc = 0;
let hudClock = 0;
let endClock = 0;        // lets the last explosion play out before the end screen
let hold = 0;            // hit-stop, in real seconds
let slow = 0;            // remaining slow motion, in real seconds
let slowSpan = 1;

const quality = () => saveMgr.profile.settings.particles || 'high';

// Android web engines from before September 2022 don't know container units, so the stage is measured for them
if (!window.CSS?.supports?.('width', '1cqw')) {
  const host = canvas.closest('.canvas-stage');
  new ResizeObserver(([box]) => {
    host.style.setProperty('--w100', `${box.contentRect.width}px`);
    host.style.setProperty('--h100', `${box.contentRect.height}px`);
  }).observe(host);
}

// ---------- Android app: the phone's shape, screen and gestures ----------
const phone = window.AndroidBridge || null;

/** Keeps controls clear of the punch-hole and the rounded screen corners. */
function applyInsets() {
  const csv = phone?.insets?.();
  if (!csv) return;
  const [top, right, bottom, left, corner] = csv.split(',').map((n) => Math.max(0, Number(n) || 0));
  const css = document.documentElement.style;
  for (const [side, px] of [['t', top], ['r', right], ['b', bottom], ['l', left]]) css.setProperty(`--cut-${side}`, `${px}px`);
  // A button with 10px corners sits fully inside a corner of radius r from 0.3 * (r - 10) away
  css.setProperty('--edge', `${Math.min(14, Math.max(0, (corner - 10) * 0.3)).toFixed(1)}px`);
}
window.__onAndroidInsets = applyInsets;
applyInsets();

function applyPhoneSettings() {
  const st = saveMgr.profile.settings;
  phone?.setRefreshLimit?.(st.smooth === false ? 60 : 120);
  phone?.setOrientation?.(st.screen || 'auto');
}
applyPhoneSettings();

/** Swipes that start on the shop drag a tower; every other screen edge keeps the system's Back gesture. */
function guardEdges() {
  if (!phone?.guardEdges) return;
  const box = mode === 'game' && state && !state.paused && !state.gameOver ? document.getElementById('sidebarBody').getBoundingClientRect() : null;
  phone.guardEdges(box ? [box.left, box.top, box.right, box.bottom].map(Math.round).join(',') : '');
}
window.addEventListener('resize', () => { applyInsets(); requestAnimationFrame(guardEdges); });

function getSelectedEntities() {
  if (!state) return { t: null, h: null, obs: null, enemy: null };
  const t = state.towers.find(x => x.id === selectedTowerId) || null;
  const h = state.hero && state.hero.id === selectedTowerId ? state.hero : null;
  const obs = state.obstacles.find(o => o.id === selectedObsId && !o.cleared) || null;
  const enemy = state.enemies.find(e => e.id === selectedEnemyId && !e.dead) || null;
  return { t, h, obs, enemy };
}

function select(kind, id) {
  selectedTowerId = kind === 'unit' ? id : null;
  selectedObsId = kind === 'obstacle' ? id : null;
  selectedEnemyId = kind === 'enemy' ? id : null;
  if (kind) haptics.play('snap');
  hudUI.refresh();
}

function getTrailColor() {
  const sk = COSMETIC_SKINS.find(s => s.id === saveMgr.profile.cosmetics.equipped);
  return sk ? sk.trail : '#f5cb3b';
}

function cancelPlacement() {
  shopDrag?.abort();
  placement = { ...NO_PLACEMENT };
  hudUI.refresh();
}

function setPaused(flag) {
  if (!state || state.gameOver) return;
  state.paused = flag;
  if (flag) { shopDrag?.abort(); hudUI.showPause(state); } else hudUI.hidePause();
  sound.setDucked(flag);
  guardEdges();
}

function launchMatch(opts, restoredState = null) {
  sound.unlock();
  state = restoredState || createMatchState(opts, saveMgr);
  if (restoredState) evaluateSynergies(state, saveMgr);
  sim = new Simulation(state, saveMgr);
  selectedTowerId = selectedObsId = selectedEnemyId = null;
  placement = { ...NO_PLACEMENT };
  acc = 0; hold = 0; slow = 0; endClock = 0;
  mode = 'game';
  backdrop.stop();
  menuUI.hide();
  hudUI.clearOverlays();
  hudUI.show();
  hudUI.reset();
  sound.setDucked(false);
  sound.setMusicMode('combat');
  stage.prepare(state, quality());
  canvas.closest('.canvas-stage').style.setProperty('--land', state.map.bg);
  keepAwake();
  guardEdges();
  hudUI.toast(`${state.map.name}, ${state.mode.name}`);
}

/** Browser version only; the Android app keeps the screen on natively. */
let wakeLock = null;
async function keepAwake() {
  try { if (!wakeLock && navigator.wakeLock && !window.AndroidBridge) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (_) { wakeLock = null; }
}

const menuUI = new MenuUI(menuRoot, saveMgr, sound, {
  onStartMatch: (opts) => launchMatch(opts),
  onContinueMatch: () => {
    const snap = saveMgr.loadMatch();
    if (!snap) return hudUI.toast('There is no saved battle.');
    const restored = deserializeState(snap.data, saveMgr, rebuildTowerStats, rebuildHeroStats);
    if (!restored) return hudUI.toast('That save could not be opened.');
    launchMatch({}, restored);
    hudUI.toast(`Back at round ${restored.wave}`);
  },
  onSettingsChanged: () => { sound.applySettings(saveMgr.profile.settings); applyPhoneSettings(); hudUI.invalidateAll(); },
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
    if (sim.startNextWave()) { haptics.play('pickup'); hudUI.refresh(); }
  },
  onTogglePause: () => {
    if (!state || state.gameOver) return;
    sound.click();
    setPaused(!state.paused);
  },
  onSaveMatch: () => {
    if (!state) return;
    const ok = saveMgr.saveMatch(serializeState(state));
    sound.click();
    hudUI.toast(ok ? `Saved at round ${state.wave}` : 'Could not save');
  },
  onOpenSettings: () => {
    sound.click();
    menuUI.openSettingsModal(true);
  },
  onDeselect: () => { sound.click(); select(null); },
  onSaveAndQuit: () => {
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
    endClock = 0;
    hudUI.hideEnd();
    hudUI.toast('No last round now');
  },
  onSelectHeroShop: () => {
    if (!state) return;
    sound.click();
    if (state.hero) {
      placement = { ...NO_PLACEMENT };
      select('unit', state.hero.id);
    } else {
      const spot = findSmartPlacementSpot(state, state.heroId, true);
      placement = { active: true, defId: state.heroId, isHero: true, x: spot.x, y: spot.y, dragging: false };
      hudUI.refresh();
    }
  },
  onSelectTowerShop: (defId) => {
    sound.click();
    const spot = findSmartPlacementSpot(state, defId, false);
    placement = { active: true, defId, isHero: false, x: spot.x, y: spot.y, dragging: false };
    hudUI.refresh();
  },
  onConfirmPlacement: () => attemptPlace(placement.x, placement.y),
  onCancelPlacement: () => { cancelPlacement(); sound.click(); },
  onUpgradeTower: (t, pi) => {
    const res = upgradeTower(state, t, pi, saveMgr);
    if (res.ok) hudUI.refresh();
    else refuse(res.reason);
  },
  onOpenUpgrade: (t, pi) => {
    const res = saveMgr.openUpgrade(t.defId, pi);
    if (res.ok) { sound.click(); haptics.play('ability'); hudUI.refresh(); }
    else refuse(res.reason);
  },
  onAscendTower: (t) => {
    const res = ascendTower(state, t, saveMgr);
    if (res.ok) { hudUI.refresh(); hudUI.toast(`Ascended to rank ${res.rank}`); }
    else refuse(res.reason);
  },
  onToggleMute: () => {
    saveMgr.profile.settings.muted = !saveMgr.profile.settings.muted;
    saveMgr.saveProfile();
    sound.applySettings(saveMgr.profile.settings);
    hudUI.invalidateAll();
  },
  onSellTower: (t) => {
    const res = sellTower(state, t, saveMgr);
    if (res.ok) { selectedTowerId = null; hudUI.refresh(); }
    else refuse(res.reason);
  },
  onCollectBank: (t) => {
    const amt = collectBank(state, t);
    if (amt > 0) hudUI.refresh();
  },
  onClearObstacle: (obsId) => {
    const res = clearObstacle(state, obsId, saveMgr);
    if (res.ok) { selectedObsId = null; haptics.play('ability'); hudUI.refresh(); hudUI.toast(`Cleared. ${res.salvage} gold salvaged.`); }
    else refuse(res.reason);
  },
  onHeroAbility: (id) => {
    if (!state || !triggerHeroAbility(state, id, saveMgr)) return;
    const ab = HERO_DEFS[state.heroId].abilities.find(a => a.id === id);
    hudUI.toast(ab.name);
    hudUI.refresh();
  },
  onTowerAbility: (tid) => {
    const t = state?.towers.find(x => x.id === tid);
    if (!t || !triggerTowerAbility(state, t, saveMgr)) return;
    const ab = ABILITY_META[t.abilityId];
    hudUI.toast(ab.name);
    hudUI.refresh();
  },
  onMapMechanic: () => {
    if (sim && sim.activateMapMechanic()) { hudUI.toast(state.map.mechanic.name); hudUI.refresh(); }
  },
  onBuyHeroLevel: () => {
    const res = buyHeroLevel(state, saveMgr);
    if (res.ok) hudUI.refresh();
    else refuse(res.reason);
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
      haptics.play('ability');
      state.towers.forEach(t => rebuildTowerStats(state, t, saveMgr));
      hudUI.hideRelicDraft();
      hudUI.invalidateAll();
      hudUI.toast(RELIC_DEFS.find(r => r.id === id).name);
    }
  }
});

hudUI.bind(document);
menuUI.renderMainMenu();
sound.setMusicMode('menu');
// Signs on the field are painted once and kept, so the lettering has to be there first
Promise.all([...document.fonts].filter(f => f.family.includes('Lalezar')).map(f => f.load())).catch(() => {}).finally(() => backdrop.start(quality()));

const shopDrag = bindShopDrag(document.getElementById('sidebarBody'), canvas, document.getElementById('dragChip'), {
  canDrag: (card) => mode === 'game' && !!state && !state.paused && !state.gameOver && !card.disabled && !(card.dataset.drag === 'hero' && state.hero),
  onPickup: (card) => {
    sound.unlock();
    const isHero = card.dataset.drag === 'hero';
    placement = { active: true, defId: isHero ? state.heroId : card.dataset.drag, isHero, x: -1, y: -1, dragging: true };
    paintPortrait(document.querySelector('#dragChip canvas'), placement.defId, isHero);
    haptics.play('pickup');
    hudUI.refresh();
  },
  onCarry: (pt) => {
    if (!placement.dragging) return;
    placement.x = pt ? pt.x : -1;
    placement.y = pt ? Math.max(24, pt.y) : -1;
  },
  onDrop: () => {
    if (!placement.dragging) return;
    placement.dragging = false;
    // A spot that does not work stays on the field, ready to be nudged, instead of vanishing
    attemptPlace(placement.x, placement.y, true);
  },
  onCancel: () => { if (placement.dragging) { placement = { ...NO_PLACEMENT }; hudUI.refresh(); } }
});

function refuse(reason) {
  haptics.play('deny');
  sound.deny();
  hudUI.toast(reason);
}

function quitToMenu() {
  shopDrag.abort();
  mode = 'menu';
  state = null;
  sim = null;
  sound.setDucked(false);
  hudUI.hide();
  menuUI.renderMainMenu();
  sound.setMusicMode('menu');
  backdrop.start(quality());
  guardEdges();
}

function attemptPlace(wx, wy, dropped = false) {
  if (!state || !placement.active) return;
  const res = placement.isHero
    ? deployHero(state, wx, wy, saveMgr)
    : placeTower(state, placement.defId, wx, wy, saveMgr);
  if (!res.ok) { refuse(res.reason); hudUI.refresh(); return; }
  const id = placement.isHero ? res.hero.id : res.tower.id;
  placement = { ...NO_PLACEMENT };
  // Dragging leaves the field clear for the next build; the tap flow opens the new unit's upgrades
  if (dropped) { selectedTowerId = selectedObsId = selectedEnemyId = null; hudUI.refresh(); }
  else { selectedTowerId = id; selectedObsId = selectedEnemyId = null; hudUI.refresh(); }
}

canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'game' || !placement.active || placement.dragging) return;
  // A finger only steers the unit it pressed down on the field with
  if (e.pointerType === 'touch' && fieldPointer !== e.pointerId) return;
  const pt = toWorld(canvas, e.clientX, e.clientY, e.pointerType === 'touch');
  placement.x = pt.x;
  placement.y = Math.max(0, pt.y);
});
let fieldPointer = null;
const releaseField = (e) => { if (fieldPointer === e.pointerId) fieldPointer = null; };
canvas.addEventListener('pointerup', releaseField);
canvas.addEventListener('pointercancel', releaseField);
// The right mouse button puts a unit back, or closes the open board
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (mode !== 'game' || !state || state.paused) return;
  if (placement.active && !placement.dragging) cancelPlacement(); else if (!placement.active) select(null);
});

canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'game' || !state || state.paused || state.gameOver || placement.dragging) return;
  sound.unlock();
  const isTouch = e.pointerType === 'touch';

  if (placement.active) {
    const pt = toWorld(canvas, e.clientX, e.clientY, isTouch);
    if (isTouch) {
      if (fieldPointer !== null) return; // ignore a second finger
      fieldPointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
    placement.x = pt.x;
    placement.y = Math.max(0, pt.y);
    if (!isTouch) attemptPlace(pt.x, pt.y);
    return;
  }

  // The nearest thing under the finger wins; fingers get a wider halo than a mouse
  const pt = toWorld(canvas, e.clientX, e.clientY);
  const slop = isTouch ? 22 / Math.max(0.2, pt.pxPerUnit) : 8;
  let best = null, bestD = Infinity;
  const consider = (kind, o, radius, bias = 0) => {
    const d = Math.hypot(pt.x - o.x, pt.y - o.y) - radius;
    if (d <= slop && d + bias < bestD) { bestD = d + bias; best = { kind, o }; }
  };
  for (const g of state.ingots) consider('ingot', g, 14, -20);
  if (state.hero) consider('unit', state.hero, state.hero.radius);
  for (const t of state.towers) consider('unit', t, t.radius);
  for (const ob of state.obstacles) if (!ob.cleared && !ob.hidden) consider('obstacle', ob, ob.r, 4);
  // Passing enemies must not steal taps meant for a tower
  for (const en of state.enemies) if (!en.dead) consider('enemy', en, en.radius, 12);

  if (!best) { select(null); return; }
  if (best.kind === 'ingot') {
    const g = best.o;
    state.gold += g.value; state.goldEarned += g.value;
    state.ingots.splice(state.ingots.indexOf(g), 1);
    state.events.push({ type: 'gold' });
    hudUI.toast(`+${g.value} gold`);
    return;
  }
  select(best.kind, best.o.id);
});

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (mode !== 'game' || !state) return;
  const k = e.key.toUpperCase();
  if (k === 'ESCAPE') {
    if (hudUI.els.waveOverlay?.innerHTML) { hudUI.hideWaveIntel(); return; }
    if (hudUI.els.relicOverlay?.innerHTML) { hudUI.hideRelicDraft(); return; }
    if (menuUI.activeModal) { menuUI.hide(); return; }
    if (placement.active) { cancelPlacement(); return; }
    if (selectedTowerId || selectedObsId || selectedEnemyId) { select(null); return; }
    setPaused(!state.paused);
    return;
  }
  if (k === 'P') { setPaused(!state.paused); return; }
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
      hudUI.refresh();
      hudUI.toast(`Aim: ${sel.targetMode.toLowerCase()}`);
    }
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); sim?.startNextWave(); return; }
  if (k === 'F') { state.speed = state.speed === 1 ? 2 : (state.speed === 2 ? 3 : 1); return; }

  const match = TOWER_LIST.find(t => t.hotkey === k);
  if (match && saveMgr.isTowerUnlocked(match.id)) {
    const usable = towerAvailability(state, match.id), spot = usable.ok ? findSmartPlacementSpot(state, match.id, false) : null;
    if (!spot) { hudUI.toast(usable.reason || 'No room here'); return; }
    placement = { active: true, defId: match.id, isHero: false, x: spot.x, y: spot.y, dragging: false };
    hudUI.refresh();
  }
});

// Auto-pause on Android home/background switch
function enterBackground() {
  if (mode === 'game' && state && !state.gameOver) {
    saveMgr.saveMatch(serializeState(state));
    if (!state.paused) setPaused(true);
  }
  sound.suspend();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) enterBackground();
  else { lastTime = 0; sound.resume(); if (mode === 'game') keepAwake(); }
});
// The app calls these from onPause/onResume, which fire earlier and more reliably than page visibility
window.__onAndroidPause = enterBackground;
window.__onAndroidResume = () => { lastTime = 0; sound.resume(); };

// Android Hardware Back Button Bridge
window.__onAndroidBack = function() {
  if (hudUI.els.waveOverlay?.innerHTML) { hudUI.hideWaveIntel(); return true; }
  if (hudUI.els.relicOverlay?.innerHTML) { hudUI.hideRelicDraft(); return true; }
  if (menuUI.activeModal) {
    menuUI.back();
    return true;
  }
  if (mode === 'game' && state) {
    if (placement.active) { cancelPlacement(); return true; }
    if (!state.paused && !state.gameOver && (selectedTowerId || selectedObsId || selectedEnemyId)) { select(null); return true; }
    if (state.gameOver) { quitToMenu(); return true; }
    setPaused(!state.paused);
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
  selectEnemy: (id) => { selectedEnemyId = id; selectedTowerId = null; selectedObsId = null; hudUI.refresh(); },
  getPlacement: () => ({ ...placement }),
  getStage: () => stage,
  getBackdrop: () => backdrop,
  getSim: () => sim,
  startNextWave: () => sim?.startNextWave()
};

/** Moments worth a banner, a rumble or a beat of slow motion. Reads events before the sound engine drains them. */
function stageMoments(events) {
  haptics.feel(events);
  for (const ev of events) {
    if (ev.type === 'boss_spawn') hudUI.announce({ kind: 'boss', title: ev.name, sub: ev.subtitle, color: ev.color });
    else if (ev.type === 'boss_phase') { hudUI.announce({ kind: 'phase', title: ev.phase, sub: ev.name, color: '#ff8a3c' }); hold = Math.max(hold, 0.05); slowDown(0.35); }
    else if (ev.type === 'boss_kill') { hudUI.announce({ kind: 'win', title: 'Boss defeated', sub: ev.name, color: '#ffd75a' }); hold = Math.max(hold, 0.09); slowDown(1.15); }
    else if (ev.type === 'wave_start') hudUI.announce({ kind: 'wave', title: `Round ${ev.wave}`, sub: '', color: '#7dffcf' });
    else if (ev.type === 'achievement') hudUI.toast(`Medal: ${ev.name}, +${ev.cores} cores`);
    else if (ev.type === 'player_level') hudUI.announce({ kind: 'phase', title: `Level ${ev.level}`, sub: ev.towers.length ? `New: ${ev.towers.map(id => TOWER_DEFS[id].short).join(', ')}` : '', color: '#ffd75a' });
    else if (ev.type === 'relic_offer') hudUI.toast('Choose a relic');
    else if (ev.type === 'leak') hudUI.flashLeak();
  }
}
function slowDown(seconds) { slow = Math.max(slow, seconds); slowSpan = slow; }

/** 1 in normal play, near 0 during hit-stop, easing back up through slow motion. */
function timeScale(dt) {
  if (calmQuery?.matches) { hold = slow = 0; return 1; }
  if (hold > 0) { hold -= dt; return 0.02; }
  if (slow > 0) { slow = Math.max(0, slow - dt); const p = 1 - slow / slowSpan; return 0.2 + 0.8 * p * p; }
  return 1;
}

function frame(now) {
  // Scheduled first: one bad frame must never stop the game
  requestAnimationFrame(frame);
  const raw = lastTime ? (now - lastTime) / 1000 : 0;
  lastTime = now;
  if (mode !== 'game' || !state || !sim) {
    backdrop.frame(raw, { quality: quality(), calm: !!calmQuery?.matches, covered: !!menuUI.activeModal });
    return;
  }

  const dt = Math.min(0.05, Math.max(0, raw));
  state.disableParticles = quality() === 'low';
  if (!state.paused) {
    acc += dt * state.speed * timeScale(dt);
    const maxSteps = WORLD.MAX_STEPS_PER_FRAME * state.speed;
    let steps = 0;
    while (acc >= WORLD.FIXED_DT && steps < maxSteps) {
      if (acc < WORLD.FIXED_DT * 2 || steps === maxSteps - 1) stage.remember(state);
      sim.step(WORLD.FIXED_DT);
      acc -= WORLD.FIXED_DT;
      steps++;
    }
    if (steps >= maxSteps) acc = Math.min(acc, WORLD.FIXED_DT * 0.99);
    stage.govern(raw);
  }

  // Adaptive Music Mode
  sound.setMusicMode(state.enemies.some(e => e.isBoss && !e.dead) ? 'boss' : 'combat');
  sound.setIntensity(state.waveActive ? Math.min(1, 0.35 + state.enemies.length / 40) : 0);
  if (state.events.length) { stageMoments(state.events); sound.handleEvents(state.events); }

  const { t, h, obs, enemy } = getSelectedEntities();
  stage.draw(state, {
    placement, selectedId: selectedEnemyId || selectedTowerId, trail: getTrailColor(), dt,
    alpha: Math.min(1, acc / WORLD.FIXED_DT), quality: quality(), calm: !!calmQuery?.matches
  });

  // End screen, once the final blast has been seen
  if (state.gameOver && placement.active) cancelPlacement();
  if (state.gameOver && !hudUI.endShown) {
    endClock += dt;
    if (endClock > (state.victory ? 1.5 : 1.0)) {
      if (state.victory) { sound.victory(); haptics.play('victory'); } else { sound.defeat(); haptics.play('defeat'); }
      hudUI.showEnd(state);
    }
  }

  // Readouts refresh about 20 times a second, or at once after an action
  hudClock += dt;
  if (hudClock >= 0.05 || hudUI.dirty) { hudClock = 0; hudUI.update(state, t, h, obs, enemy, placement); }
}

requestAnimationFrame(frame);
