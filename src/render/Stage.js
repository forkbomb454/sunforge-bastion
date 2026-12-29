// SUNFORGE: BASTION PROTOCOL — Stage: sharp hi-DPI backing, refresh-rate independent motion, camera punch & layer order

import { WORLD } from '../config/balance.js';
import { TerrainRenderer } from './TerrainRenderer.js';
import { renderUnits } from './UnitRenderer.js';
import { renderGroundEffects, renderEffects, renderOverlay } from './EffectsRenderer.js';

const W = WORLD.WIDTH, H = WORLD.HEIGHT;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MOVERS = ['enemies', 'projectiles', 'summons', 'particles'];
const MAX_SCALE = { low: 1, med: 1.5, high: 2 };

export class Stage {
  constructor(canvas, limit = 2) {
    this.canvas = canvas;
    this.limit = limit;      // sharpest backing this stage ever asks for
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.terrain = new TerrainRenderer();
    this.scale = 1;          // backing pixels per world unit
    this.cap = limit;        // lowered by govern() when the phone cannot keep up
    this.fixedScale = 0;     // QA only: pins the backing scale
    this.probe = null;
    this.settled = false;
    this.frames = 0;
    this.elapsed = 0;
    /** Shared by every renderer. time stops while the match is paused. */
    this.view = { time: 0, quality: 'high', unitK: 1, textK: 1 };
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { this.sizeStale = true; }).observe(canvas);
    this.sizeStale = true;
  }

  /** Matches the backing store to the canvas' real size in device pixels. */
  fit(quality) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 20) return;
    this.sizeStale = false;
    this.view.quality = quality;
    const cssPerUnit = rect.width / W;
    // Small screens get chunkier crews and lettering; footprints and ranges stay honest
    this.view.unitK = clamp(0.8 / cssPerUnit, 1, 1.3);
    this.view.textK = clamp(0.92 / cssPerUnit, 1, 2);
    const limit = Math.min(this.cap, MAX_SCALE[quality] || 2);
    const want = this.fixedScale || clamp(Math.ceil(cssPerUnit * (window.devicePixelRatio || 1) * 4 - 0.2) / 4, 1, limit);
    if (want === this.scale && this.canvas.width === Math.round(W * want)) return;
    this.scale = want;
    this.canvas.width = Math.round(W * want);
    this.canvas.height = Math.round(H * want);
    this.terrain.setScale(want);
  }

  prepare(state, quality) {
    // Every match starts from full sharpness again
    this.cap = this.limit; this.probe = null; this.settled = false; this.frames = 0; this.elapsed = 0;
    this.fit(quality);
    this.terrain.buildCache(state.map);
  }

  /** Trades sharpness for speed only when that really helps (never in OS battery-saver, where frames are capped anyway). */
  govern(rawSeconds) {
    if (this.settled || this.fixedScale) return;
    if (rawSeconds > 0.25) return; // app switch or debugger, not load
    this.frames++; this.elapsed += rawSeconds;
    if (this.frames < 100) return;
    const avg = (this.elapsed / this.frames) * 1000;
    this.frames = 0; this.elapsed = 0;
    if (this.probe) {
      if (avg > this.probe.avg * 0.93) { this.cap = this.probe.cap; this.settled = true; this.sizeStale = true; }
      this.probe = null;
      return;
    }
    if (avg > 21 && this.scale > 1) {
      this.probe = { avg, cap: this.cap };
      this.cap = Math.max(1, this.scale - 0.5);
      this.sizeStale = true;
    }
  }

  /** Call right before the last fixed step of a frame. */
  remember(state) {
    for (const key of MOVERS) for (const o of state[key]) { o.px = o.x; o.py = o.y; }
  }

  /** Slides movers between their previous and current step so 90/120/165 Hz screens stay smooth. */
  interpolate(state, a) {
    for (const key of MOVERS) for (const o of state[key]) {
      o.tx = o.x; o.ty = o.y;
      if (o.px === undefined) continue;
      const dx = o.x - o.px, dy = o.y - o.py;
      if (dx * dx + dy * dy > 1600) continue; // teleports (blink, knockback) snap
      o.x = o.px + dx * a; o.y = o.py + dy * a;
    }
  }

  release(state) {
    for (const key of MOVERS) for (const o of state[key]) if (o.tx !== undefined) { o.x = o.tx; o.y = o.ty; }
  }

  draw(state, { placement, selectedId, trail, dt, alpha, quality, calm }) {
    const { ctx, view, terrain } = this;
    if (this.sizeStale || view.quality !== quality) this.fit(quality);
    const step = state.paused ? 0 : dt;
    view.time += step;

    // Absolute transform each frame: nothing a renderer forgets to restore can leak into the next one
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
    if (ctx.setLineDash) ctx.setLineDash([]);

    const punch = calm || quality === 'low' || state.paused ? 0 : Math.min(12, state.screenShake || 0);
    if (punch > 0.1) {
      // The zoom always exceeds the offset, so a shake can never uncover the edge of the field
      const t = view.time * 36, z = 1 + punch * 0.0042;
      ctx.translate(W / 2 + Math.sin(t * 1.3) * Math.cos(t * 0.7) * punch * 0.75, H / 2 + Math.sin(t * 1.7 + 2) * punch * 0.6);
      ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    }

    ctx.save();
    this.interpolate(state, state.paused ? 1 : alpha);
    try {
      terrain.render(ctx, state, step, view);
      renderGroundEffects(ctx, state, view);
      renderUnits(ctx, state, selectedId, view);
      renderEffects(ctx, state, trail, view);
      terrain.renderAtmosphere(ctx, state, step, view);
      renderOverlay(ctx, state, placement, view);
    } finally {
      this.release(state);
      ctx.restore();
    }
  }
}
