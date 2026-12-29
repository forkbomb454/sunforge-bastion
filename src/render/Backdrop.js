// SUNFORGE: BASTION PROTOCOL — A real battle that plays itself behind the main menu
// It never receives the save manager, so nothing that happens here can touch the player's progress.

import { WORLD } from '../config/balance.js';
import { createMatchState } from '../engine/GameState.js';
import { Simulation } from '../engine/Simulation.js';
import { placeTower, upgradeTower, findSmartPlacementSpot } from '../engine/TowerSystem.js';
import { deployHero } from '../engine/HeroSystem.js';
import { Stage } from './Stage.js';

export const SCENES = [
  { map: 'sunlit_gate', hero: 'vance', wave: 12, crew: 'artillery:420 tesla:240 marksman:052 cryomancer:302 pyromancer:420 sunweaver:204' },
  { map: 'amber_bridge', hero: 'lyra', wave: 13, crew: 'cryomancer:420 ranger:240 artillery:204 tesla:420 alchemist:240 marksman:420' },
  { map: 'obsidian_caldera', hero: 'kaelith', wave: 14, crew: 'pyromancer:502 artillery:240 sniper:420 chronomancer:240 tesla:204 summoner:420' },
  { map: 'whisper_orchard', hero: 'orin', wave: 13, crew: 'ranger:420 alchemist:402 marksman:240 engineer:420 trapper:240 sunweaver:420' },
  { map: 'frost_canyon', hero: 'lyra', wave: 14, crew: 'tesla:052 cryomancer:240 sniper:204 artillery:420 warden:240 pyromancer:204' },
  { map: 'aether_circuit', hero: 'vance', wave: 14, crew: 'sunweaver:520 tesla:420 assassin:240 marksman:204 chronomancer:420 artillery:042' }
];
const NO_PLACEMENT = { active: false, defId: null, isHero: false, x: -1, y: -1, dragging: false };
const SCENE_SECONDS = 70, SCENE_WAVES = 5;

export class Backdrop {
  constructor(host) {
    this.host = host;
    this.canvas = host.querySelector('canvas');
    this.stage = new Stage(this.canvas, 1.5);
    this.next = 0;
    this.on = false;
    this.state = this.sim = null;
    this.vw = this.vh = 0;
    this.cost = 0; this.costN = 0; this.tooSlow = false;
  }

  start(quality) {
    this.on = true;
    this.host.classList.remove('hidden', 'swap');
    this.load(quality);
  }

  stop() {
    this.on = false;
    this.state = this.sim = null;
    this.host.classList.add('hidden');
    this.canvas.width = this.canvas.height = 1; // hands the memory to the match
  }

  load(quality) {
    const scene = SCENES[this.next++ % SCENES.length];
    const s = createMatchState({ mapId: scene.map, modeId: 'standard', heroId: scene.hero }, null);
    s.gold = 1e7;
    s.wave = scene.wave - 1;
    this.scene = scene;
    this.state = s;
    this.sim = new Simulation(s, null);
    this.crew = [scene.hero, ...scene.crew.split(' ')];
    this.age = 0; this.acc = 0; this.idle = 0; this.wait = 0.15; this.swap = 0;
    this.focus = WORLD.WIDTH / 2;
    this.drawn = false;
    this.resize();
    this.stage.prepare(s, quality);
  }

  /** Covers the screen like a wallpaper; the overhang is what the slow camera pan uses up. */
  resize() {
    this.vw = window.innerWidth; this.vh = window.innerHeight;
    const ratio = WORLD.WIDTH / WORLD.HEIGHT;
    this.w = Math.max(this.vw * (this.vw > this.vh ? 1.16 : 1), this.vh * ratio);
    this.h = this.w / ratio;
    this.canvas.style.width = `${Math.round(this.w)}px`;
    this.canvas.style.height = `${Math.round(this.h)}px`;
    this.stage.sizeStale = true;
    this.drawn = false;
  }

  /** The hero and the crews drop in one after another, then the waves begin. */
  muster(dt) {
    if (!this.crew.length || (this.wait -= dt) > 0) return;
    this.wait = 0.26;
    const s = this.state, [id, tiers] = this.crew.shift().split(':');
    const spot = findSmartPlacementSpot(s, id, !tiers);
    if (!tiers) deployHero(s, spot.x, spot.y, null);
    else {
      const res = placeTower(s, id, spot.x, spot.y, null);
      if (res.ok) [...tiers].forEach((n, path) => { for (let i = 0; i < Number(n); i++) upgradeTower(s, res.tower, path, null); });
    }
    const all = s.hero ? [...s.towers, s.hero] : s.towers;
    if (all.length) this.focus = all.reduce((sum, u) => sum + u.x, 0) / all.length;
    if (!this.crew.length) { s.autoWave = true; this.sim.startNextWave(); }
  }

  advance(dt) {
    const s = this.state;
    this.muster(dt);
    this.acc += dt;
    while (this.acc >= WORLD.FIXED_DT) {
      if (this.acc < WORLD.FIXED_DT * 2) this.stage.remember(s);
      this.sim.step(WORLD.FIXED_DT);
      this.acc -= WORLD.FIXED_DT;
      s.lives = s.maxLives; s.pendingRelicChoices = null; s.events.length = 0;
    }
  }

  paint(dt, quality, calm) {
    const s = this.state, roomX = this.w - this.vw, sideways = this.vw > this.vh;
    // Sideways, the menu covers the right half, so the view leans left; upright it drifts around the crews
    const want = sideways ? roomX * (0.72 + Math.sin(this.age * 0.11) * 0.28)
      : (this.focus / WORLD.WIDTH) * this.w - this.vw / 2 + Math.sin(this.age * 0.09) * this.vw * 0.42;
    const x = Math.max(0, Math.min(roomX, want)), y = Math.max(0, (this.h - this.vh) / 2);
    this.canvas.style.transform = `translate3d(${-x.toFixed(1)}px, ${-y.toFixed(1)}px, 0)`;
    this.stage.draw(s, { placement: NO_PLACEMENT, selectedId: null, trail: '#f5cb3b', dt, alpha: Math.min(1, this.acc / WORLD.FIXED_DT), quality, calm });
    this.drawn = true;
  }

  frame(raw, { quality, calm, covered }) {
    if (!this.on || !this.state || covered) return;
    if (window.innerWidth !== this.vw || window.innerHeight !== this.vh) this.resize();

    // Battery saver, reduced motion or a slow phone: one finished picture instead of a film
    if (calm || quality === 'low' || this.tooSlow) {
      if (this.drawn) return;
      for (let i = 0; i < 40 && this.crew.length; i++) { this.wait = 0; this.muster(1); }
      if (this.age === 0) { for (let i = 0; i < 90; i++) this.advance(0.05); this.age = 4.5; }
      this.paint(0, quality, true);
      return;
    }

    this.idle += raw;
    if (this.idle < 0.0125) return; // 60 pictures a second is plenty behind a menu
    const dt = Math.min(0.05, this.idle), began = performance.now();
    this.idle = 0;
    this.age += dt;
    this.advance(dt);
    if (this.state.gameOver) { this.load(quality); return; }
    this.paint(dt, quality, false);

    this.cost += (performance.now() - began - this.cost) * 0.08;
    if (++this.costN > 90 && this.cost > 13) this.tooSlow = true;

    if (this.swap) {
      if ((this.swap -= dt) <= 0) { this.load(quality); this.host.classList.remove('swap'); }
    } else if (this.age > SCENE_SECONDS || this.state.wave > this.scene.wave + SCENE_WAVES) {
      this.swap = 0.8;
      this.host.classList.add('swap');
    }
  }
}
