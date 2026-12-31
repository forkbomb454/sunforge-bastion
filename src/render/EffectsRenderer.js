// Projectiles, blasts, floating numbers and the preview while you place a tower.
// Everything here is driven by simulation lifetimes (never wall-clock), so effects freeze with Pause,
// speed up at 2x/3x and slow down with boss-kill slow motion.

import { TOWER_DEFS, SYNERGY_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { canPlaceUnit } from '../engine/TowerSystem.js';
import { WORLD } from '../config/balance.js';
import { drawPlacementGhost } from './UnitRenderer.js';
import { sprite, put, ball, oval, slab, poly, star, gem, glow, ink, shade, alpha, OUTLINE, FONT } from './SpriteKit.js';

const TAU = Math.PI * 2;
/** Stable noise: the same seed always gives the same shape, so nothing jitters while paused. */
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

// ---------- Shared effect sprites ----------
const S = {
  trail: (c) => sprite(`trail:${c}`, 20, (g) => {
    const lg = g.createLinearGradient(-20, 0, 16, 0);
    lg.addColorStop(0, alpha(c, 0)); lg.addColorStop(0.6, alpha(c, 0.5)); lg.addColorStop(1, alpha(shade(c, 0.55), 0.95));
    g.fillStyle = lg; g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(4, -6, 12, -6); g.arc(12, 0, 6, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(4, 6, -20, 0); g.fill();
  }),
  puff: (c) => sprite(`puff:${c}`, 16, (g) => {
    for (const [x, y, r] of [[-5, 2, 8.5], [5, 3, 8], [0, -4, 9]]) {
      const rg = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 1, x, y, r);
      rg.addColorStop(0, shade(c, 0.5)); rg.addColorStop(0.75, c); rg.addColorStop(1, alpha(c, 0));
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
  }),
  blast: (c) => sprite(`blast:${c}`, 20, (g) => {
    star(g, 11, 18, 11.5); g.fillStyle = c; g.fill(); ink(g, 1.4, shade(c, -0.45));
    star(g, 10, 13.5, 8.5, 0.2); g.fillStyle = '#ffc93a'; g.fill();
    star(g, 9, 8.5, 5.4, 0.5); g.fillStyle = '#fffbe0'; g.fill();
  }),
  burst: (c) => sprite(`burst:${c}`, 20, (g) => {
    star(g, 9, 18, 8.4); g.fillStyle = shade(c, 0.25); g.fill();
    star(g, 9, 12.5, 6, 0.35); g.fillStyle = '#ffffff'; g.fill();
  }),
  shard: (c) => sprite(`shard:${c}`, 6, (g) => { poly(g, [-4.6, 2.6, -1.4, -4.6, 4.8, -0.4, 1.2, 4.4], c, 1.3); poly(g, [-3, 1, -1.2, -3.2, 2, -0.6], shade(c, 0.6), 0); }),
  ice: () => sprite('iceshard', 12, (g) => { poly(g, [11, 0, 0, 4, -7, 2.4, -7, -2.4, 0, -4], '#8fe2ff', 1.4); poly(g, [11, 0, 0, -4, -7, -2.4, -3, 0], '#f2fdff', 0); }),
  flake: () => sprite('flake', 7, (g) => { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(-5.4, 0); g.lineTo(5.4, 0); ink(g, 3.2, 'rgba(60,140,190,0.8)'); ink(g, 1.5, '#ffffff'); g.restore(); } }),
  spark4: (c) => sprite(`spark4:${c}`, 10, (g) => { star(g, 4, 9, 2.1); g.fillStyle = c; g.fill(); star(g, 4, 5, 1.4); g.fillStyle = '#ffffff'; g.fill(); }),
  drop: (c) => sprite(`drop:${c}`, 6, (g) => ball(g, 0, 0, 4.6, c, 1.2)),
  splat: (c) => sprite(`splat:${c}`, 20, (g) => {
    g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 12 + Math.sin(a * 7) * 3.2 + Math.sin(a * 3 + 1) * 1.8; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
    const rg = g.createRadialGradient(-4, -4, 1, 0, 0, 17); rg.addColorStop(0, shade(c, 0.6)); rg.addColorStop(0.6, c); rg.addColorStop(1, shade(c, -0.18)); g.fillStyle = rg; g.fill(); ink(g, 2.1, shade(c, -0.72));
  }),
  rays: (c) => sprite(`rays:${c}`, 40, (g) => {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.save(); g.rotate(a); const lg = g.createLinearGradient(0, 0, 40, 0); lg.addColorStop(0, alpha(shade(c, 0.4), 0.85)); lg.addColorStop(1, alpha(c, 0)); g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, -5.4); g.lineTo(40, 5.4); g.closePath(); g.fill(); g.restore(); }
  }),
  pillar: (c) => sprite(`pillar:${c}`, 40, (g) => {
    const lg = g.createLinearGradient(-15, 0, 15, 0); lg.addColorStop(0, alpha(c, 0)); lg.addColorStop(0.5, alpha(shade(c, 0.6), 0.95)); lg.addColorStop(1, alpha(c, 0));
    g.fillStyle = lg; g.fillRect(-15, -40, 30, 80); g.globalCompositeOperation = 'destination-in';
    const v = g.createLinearGradient(0, -40, 0, 40); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.75, '#000'); v.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = v; g.fillRect(-40, -40, 80, 80);
  }),
  rift: () => sprite('rift', 22, (g) => {
    ball(g, 0, 0, 13, '#1d2a4a', 1.6);
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(11, 3, 12, 15); ink(g, 5.4); ink(g, 3.2, '#69f0c8'); g.restore(); }
  }),
  chevUp: (c) => sprite(`chevup:${c}`, 9, (g) => { g.beginPath(); g.moveTo(-6, 4); g.lineTo(0, -3); g.lineTo(6, 4); ink(g, 5.4); ink(g, 3.2, shade(c, 0.35)); })
};

function shockwave(ctx, x, y, r, t, color, w = 5) {
  if (t <= 0 || t >= 1) return;
  const a = 1 - t, R = Math.max(1, r * easeOut(t));
  ctx.globalAlpha = a * 0.35; ctx.strokeStyle = color; ctx.lineWidth = w * 2.4 * a + 1;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  ctx.globalAlpha = a * 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w * 0.62 * a);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Jagged polyline left as the current path so it can be stroked several times. */
function boltPath(ctx, x1, y1, x2, y2, seed) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const n = Math.max(3, Math.min(9, Math.round(len / 20))), sway = Math.min(26, 8 + len * 0.1);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i < n; i++) { const k = i / n, o = (rnd(seed + i * 3.7) - 0.5) * sway; ctx.lineTo(x1 + dx * k - (dy / len) * o, y1 + dy * k + (dx / len) * o); }
  ctx.lineTo(x2, y2);
}
function strokeBolt(ctx, w, color, a) {
  ctx.globalAlpha = a * 0.4; ctx.strokeStyle = shade(color, -0.6); ctx.lineWidth = w * 4.4; ctx.stroke();
  ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = w * 2.7; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, w * 1.15); ctx.stroke();
}

// ---------- Ground layer (drawn under units) ----------
export function renderGroundEffects(ctx, state, view) {
  const time = view.time;
  if (state.synergyLinks?.length) {
    ctx.save(); ctx.lineCap = 'round';
    for (const l of state.synergyLinks) {
      ctx.strokeStyle = l.color;
      ctx.beginPath(); ctx.moveTo(l.ax, l.ay); ctx.lineTo(l.bx, l.by);
      ctx.globalAlpha = 0.2; ctx.lineWidth = 6; ctx.setLineDash([]); ctx.stroke();
      ctx.globalAlpha = 0.85; ctx.lineWidth = 2.2; ctx.setLineDash([3, 11]); ctx.lineDashOffset = -time * 24; ctx.stroke();
    }
    ctx.restore();
  }

  for (const t of state.towers) if (t.field && !(t.jamTimer > 0)) weather(ctx, t, view);
  for (const s of state.strikes) landingMark(ctx, s);

  for (const pl of state.pools) {
    const a = clamp01(pl.life / 0.6), k = pl.r / 20, seed = pl.x * 0.13 + pl.y * 0.07;
    if (pl.type === 'fire') {
      put(ctx, S.splat('#ff6a22'), pl.x, pl.y, k * 1.18, seed, a * 0.62);
      put(ctx, glow('#ff8a2e'), pl.x, pl.y, pl.r * 1.5 / 16, 0, a * 0.6);
      for (let i = 0; i < 6; i++) { const p = (time * 1.5 + rnd(seed + i)) % 1, q = i * 1.05 + seed; put(ctx, flameSprite(), pl.x + Math.cos(q) * pl.r * 0.62, pl.y + Math.sin(q) * pl.r * 0.42 - p * 15, (1 - p) * 1.25, 0, a); }
    } else if (pl.type === 'acid') {
      put(ctx, S.splat('#86dd35'), pl.x, pl.y, k * (1.16 + Math.sin(time * 3 + seed) * 0.03), seed, a * 0.72);
      for (let i = 0; i < 5; i++) { const p = (time * 0.8 + rnd(seed + i * 2)) % 1, q = i * 1.26 + seed; put(ctx, S.drop('#c4ff6e'), pl.x + Math.cos(q) * pl.r * 0.55, pl.y + Math.sin(q) * pl.r * 0.45 - p * 6, p < 0.85 ? 0.3 + p * 0.8 : 0, 0, a); }
    } else if (pl.type === 'rift') {
      const open = Math.min(1, (9 - pl.life) * 3 + 0.2) * a;
      put(ctx, glow('#69f0c8'), pl.x, pl.y, pl.r * 1.7 / 16, 0, open * 0.8);
      put(ctx, S.rift(), pl.x, pl.y, k * 1.15 * open, time * 2.2 + seed, open);
      put(ctx, S.rift(), pl.x, pl.y, k * 0.62 * open, -time * 3.4 + seed, open);
    } else {
      put(ctx, sprite('bramble', 22, (g) => {
        for (let i = 0; i < 7; i++) { const q = i * 0.9; g.save(); g.rotate(q); g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(10, 8, 19, 1); ink(g, 5); ink(g, 2.9, i % 2 ? '#4f9a3c' : '#3d7f34'); for (const x of [7, 13]) poly(g, [x, 3, x + 3, 9, x + 4.4, 3], '#cfe88a', 0.9); g.restore(); }
      }), pl.x, pl.y, k * 0.98, Math.sin(time * 1.2 + seed) * 0.05 + seed, a * 0.92);
    }
  }

  for (const m of state.mines) {
    put(ctx, sprite(`mine:${m.color}`, 11, (g) => { g.fillStyle = 'rgba(8,16,26,0.32)'; g.beginPath(); g.ellipse(1, 3, 9.4, 7, 0, 0, TAU); g.fill(); star(g, 8, 9.8, 7); g.fillStyle = '#4a566a'; g.fill(); ink(g, 1.5); ball(g, 0, 0, 5.6, '#6d7b92', 1.2); ball(g, 0, 0, 2.7, m.color, 1); }), m.x, m.y);
    if ((time * 1.6 + m.id * 0.31) % 1 < 0.35) put(ctx, glow(m.color), m.x, m.y, 0.75, 0, 0.9);
  }

  for (const g of state.ingots) {
    const bob = Math.abs(Math.sin(time * 4 + g.id)) * 4, p = (time * 0.9 + g.id * 0.21) % 1;
    ctx.globalAlpha = (1 - p) * 0.8; ctx.strokeStyle = '#fff2a8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(g.x, g.y, 10 + p * 15, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    put(ctx, sprite('ingot', 14, (q) => { poly(q, [-11, 6, -7, -5, 7, -5, 11, 6], '#ffc62e', 1.9); poly(q, [-7, -5, 7, -5, 8.4, -1, -8.4, -1], '#fff0a0', 0); }), g.x, g.y - bob, view.unitK);
    put(ctx, S.spark4('#fff6c8'), g.x + 7, g.y - 7 - bob, 0.45 + Math.sin(time * 6 + g.id) * 0.25);
  }
}

// ---------- Weather that some towers carry around with them ----------
const WEATHER = { fire: '#ff8a2e', blizzard: '#8fe6ff', static: '#ffe14f', light: '#ffe58a' };
function weather(ctx, t, view) {
  const f = t.field, time = view.time, c = WEATHER[f.kind] || '#ffffff', R = f.global ? 95 : Math.min(260, t.range), n = view.quality === 'low' ? 6 : 12, seed = t.id * 1.7;
  put(ctx, glow(c), t.x, t.y, R * 1.05 / 16, 0, 0.3 + Math.sin(time * 2 + seed) * 0.04);
  ctx.save(); ctx.globalAlpha = 0.45; ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.setLineDash([5, 12]); ctx.lineDashOffset = -time * 30;
  ctx.beginPath(); ctx.arc(t.x, t.y, R, 0, TAU); ctx.stroke(); ctx.restore();
  if (f.kind === 'static') {
    // Sparks jump from place to place a few times a second
    const beat = Math.floor(time * 7);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < n / 3; i++) { const s = seed + i * 13 + beat * 3.1, a = rnd(s) * TAU, d = R * (0.35 + rnd(s + 1) * 0.5), x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d; boltPath(ctx, x, y, x + (rnd(s + 2) - 0.5) * 58, y + (rnd(s + 3) - 0.5) * 58, s); strokeBolt(ctx, 1.3, c, 0.7); }
    ctx.restore();
    return;
  }
  for (let i = 0; i < n; i++) {
    const p = (time * (f.kind === 'fire' ? 0.9 : 0.35) + rnd(seed + i)) % 1, d = R * (0.3 + rnd(seed + i * 3) * 0.65), a = i / n * TAU + seed + (f.kind === 'blizzard' ? time * 0.7 : 0);
    const x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d, show = Math.sin(p * Math.PI);
    if (f.kind === 'fire') put(ctx, flameSprite(), x, y - p * 16, 1.5 * (1.1 - p), 0, show);
    else if (f.kind === 'blizzard') put(ctx, S.flake(), x + Math.sin(time * 2 + i) * 6, y + p * 18, 0.65 + rnd(seed + i * 5) * 0.5, time + i, show * 0.95);
    else put(ctx, S.spark4('#fff3b0'), x, y - p * 22, 0.9 * show, 0, show);
  }
}

// ---------- Bombs, rockets and meteors on their way down ----------
/** Shows where it will land: a ring that closes and a shadow that grows. */
function landingMark(ctx, s) {
  const p = clamp01(1 - s.delay / s.total);
  if (s.delay > s.total) return;
  ctx.save(); ctx.globalAlpha = 0.16 + p * 0.26; ctx.fillStyle = '#0c1420'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * (0.2 + p * 0.35), s.r * (0.13 + p * 0.23), 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.75 * p; ctx.strokeStyle = s.look === 'meteor' ? '#ffb15a' : '#ffffff'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1.5 - p * 0.5), 0, TAU); ctx.stroke(); ctx.restore();
}
const FALLING = {
  bomb: () => sprite('fall:bomb', 15, (g) => { for (const d of [-1, 1]) poly(g, [-5, d * 2, -13, d * 7.5, -11, d * 1], '#e8413c', 1.3); g.beginPath(); g.ellipse(1, 0, 10, 6.4, 0, 0, TAU); g.fillStyle = '#3f4a5e'; g.fill(); ink(g, 1.8); slab(g, -3, -6, 3.4, 12, 0.5, '#ffb52e', 1); }),
  rocket: () => sprite('fall:rocket', 15, SHOTS.rocket(true)),
  cannonball: () => sprite('fall:ball', 10, SHOTS.cannonball(false)),
  meteor: () => sprite('fall:meteor', 14, (g) => { poly(g, [11, 0, 6, -8, -3, -9.5, -9, -4, -9, 5, -2, 9.5, 7, 7.5], '#7a4636', 1.9); poly(g, [8, -1, 3, -6, -3, -5, 0, 0], '#ffb52e', 0.9); ball(g, -3.5, 4, 2, '#ff7a22', 0.9); })
};
function renderStrikes(ctx, state, view) {
  for (const s of state.strikes) {
    if (s.delay > s.total) continue;
    // Rockets and meteors come in at a slant, bombs and cannonballs drop straight
    const q = clamp01(s.delay / s.total), slant = s.look === 'meteor' || s.look === 'rocket' ? 0.55 : 0.12, h = q * (s.look === 'bomb' && s.total <= 0.36 ? 46 : 270);
    ctx.save(); ctx.translate(s.x - h * slant, s.y - h); ctx.rotate(Math.atan2(1, slant));
    if (s.look === 'meteor' || s.look === 'rocket') trail(ctx, 62, 12, '#ff8a2e', 0.9);
    put(ctx, (FALLING[s.look] || FALLING.bomb)(), 0, 0, (1 + q * 0.35) * view.unitK, 0);
    ctx.restore();
  }
}

const flameSprite = () => sprite('flameT', 9, (g) => {
  g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(6.6, 0, 4, 4.8); g.quadraticCurveTo(0, 8.6, -4, 4.8); g.quadraticCurveTo(-6.6, 0, 0, -8); g.fillStyle = '#ff7a22'; g.fill(); ink(g, 1, '#b83208');
  g.beginPath(); g.ellipse(0, 2.8, 2.1, 3.4, 0, 0, TAU); g.fillStyle = '#fff0a0'; g.fill();
});

// ---------- Projectiles ----------
function trail(ctx, len, w, color, a) {
  const s = S.trail(color), prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * a;
  ctx.drawImage(s.c, -len, -w * 1.66, len * 1.25, w * 3.33);
  ctx.globalAlpha = prev;
}
const ORB = {
  explosive: () => sprite('p:bomb', 9, (g) => { for (const d of [-1, 1]) poly(g, [-4, d * 2, -8, d * 6, -7, d * 1], '#ff9d2e', 1); ball(g, 0, 0, 5.8, '#3f4a5e', 1.5); g.beginPath(); g.arc(0, 0, 4, -0.9, 0.9); ink(g, 1.8, '#ffb52e'); }),
  cryo: () => sprite('p:ice', 9, (g) => { poly(g, [8, 0, 0, 5, -6, 0, 0, -5], '#6fdcff', 1.4); poly(g, [8, 0, 0, -5, -2, 0], '#f4feff', 0); }),
  voltaic: () => sprite('p:volt', 9, (g) => { star(g, 6, 8, 3.6); g.fillStyle = '#ffe14f'; g.fill(); ink(g, 1.1, '#b87a08'); ball(g, 0, 0, 3.1, '#fffbe0', 0); }),
  arcane: () => sprite('p:arc', 9, (g) => { ball(g, 0, 0, 5.6, '#3fd8a8', 1.4); g.fillStyle = '#eafff6'; g.beginPath(); g.arc(1, -1, 2.4, 0, TAU); g.fill(); }),
  thermal: () => sprite('p:fire', 9, (g) => { g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-2, -6.4, 4, -4.4); g.quadraticCurveTo(8, 0, 4, 4.4); g.quadraticCurveTo(-2, 6.4, -8, 0); g.fillStyle = '#ff5e1e'; g.fill(); ink(g, 1.2, '#a82a08'); ball(g, 2.4, 0, 2.9, '#fff0a0', 0); })
};

// ---------- What each animal throws ----------
const shaft = (g, x1, x2, color, w = 1.8) => { g.beginPath(); g.moveTo(x1, 0); g.lineTo(x2, 0); ink(g, w + 2.2); ink(g, w, color); };
/** tier: strongest path of the shooter. Every picture flies towards +x and fits in 15 units. */
const SHOTS = {
  bolt: (hot) => (g) => { shaft(g, -9, 6, hot ? '#ffcf3f' : '#b07a45', 2); poly(g, [12, 0, 4, -4.4, 4, 4.4], hot ? '#fff0a0' : '#dfe7ee', 1.3); for (const d of [-1, 1]) poly(g, [-4, d * 1, -10, d * 4.8, -9.5, d * 0.8], '#e8413c', 1); },
  arrow: (hot) => (g) => { shaft(g, -12, 8, '#fff3d6', 1.5); poly(g, [14, 0, 6, -4, 8, 0, 6, 4], hot ? '#ffcf3f' : '#b9c6d3', 1.2); for (const d of [-1, 1]) poly(g, [-7, d * 0.7, -13.5, d * 4.4, -12, d * 0.7], hot ? '#6ccb3f' : '#f07b32', 1); },
  quill: (hot) => (g) => { poly(g, [13, 0, 0, -2.8, -9, 0, 0, 2.8], hot ? '#ff9d2e' : '#fff3d6', 1.4); poly(g, [13, 0, 5, -1.7, 5, 1.7], '#5b3420', 0); },
  rocket: (hot) => (g) => { poly(g, [-8, -3, -14, 0, -8, 3], '#ffb52e', 0); for (const d of [-1, 1]) poly(g, [-3, d * 3, -9, d * 7.5, -8, d * 2], '#e8413c', 1.2); slab(g, -8, -3.9, 13, 7.8, 2, hot ? '#ffcf3f' : '#f4f1e6', 1.5); poly(g, [13, 0, 4.5, -4.2, 4.5, 4.2], '#e8413c', 1.4); },
  cannonball: (hot) => (g) => { ball(g, 0, 0, 6.4, hot ? '#7a3f34' : '#3f4a5e', 1.6); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-2.2, -2.6, 1.7, 1.1, -0.7, 0, TAU); g.fill(); },
  rivet: (hot) => (g) => { shaft(g, -7, 5, '#b9c6d3', 2); slab(g, -9, -3.4, 3, 6.8, 1, hot ? '#ffcf3f' : '#d9822b', 1.2); poly(g, [10, 0, 4, -2.4, 4, 2.4], '#eef4fa', 1.1); },
  bullet: (hot) => (g) => { slab(g, -6, -2.6, 8, 5.2, 1, '#f0b437', 1.3); poly(g, [8.5, 0, 6, -2.2, 1.5, -2.6, 1.5, 2.6, 6, 2.2], hot ? '#fff0a0' : '#dfe7ee', 1.2); },
  flask: (hot) => (g) => { slab(g, -9.5, -1.9, 5, 3.8, 1, '#b07a45', 1.1); ball(g, 1, 0, 6, hot ? '#c98bff' : '#9df04a', 1.5); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-0.8, -2.5, 1.8, 1.1, -0.6, 0, TAU); g.fill(); },
  syringe: () => (g) => { shaft(g, 5, 12, '#dfe7ee', 0.8); slab(g, -7, -2.8, 12, 5.6, 1.4, '#58e6d0', 1.3); slab(g, -10, -3.4, 2.6, 6.8, 1, '#e8413c', 1.1); },
  star4: (hot) => (g) => { star(g, 4, 10, 3.2); g.fillStyle = hot ? '#b98aff' : '#cfd9e3'; g.fill(); ink(g, 1.4); ball(g, 0, 0, 1.7, '#3b4656', 0); },
  magic: (hot) => (g) => { star(g, 5, 9.5, 4.4); g.fillStyle = hot ? '#ffcf3f' : '#62f5df'; g.fill(); ink(g, 1.4); star(g, 5, 5, 2.4); g.fillStyle = '#ffffff'; g.fill(); },
  ice: () => (g) => { poly(g, [12, 0, 1, 4.6, -8, 2.4, -5, 0, -8, -2.4, 1, -4.6], '#8fe2ff', 1.5); poly(g, [12, 0, 1, -4.6, -8, -2.4, -3, 0], '#f2fdff', 0); }
};
const SHOT_OF = {
  marksman: 'bolt', vance: 'bolt', hedgehog: 'quill', artillery: 'rocket', cryomancer: 'ice', lyra: 'ice', engineer: 'rivet', tinker7: 'rivet', alchemist: 'flask', gunboat: 'cannonball',
  pilot: 'bullet', sniper: 'bullet', ranger: 'arrow', zephyr: 'arrow', medic: 'syringe', summoner: 'magic', assassin: 'star4', vespera: 'star4'
};
const SPINS = { flask: 9, star4: 16, magic: 7 };
/** The picture for a shot, or null when only its damage type is known. */
function shotOf(p) {
  const owner = p.ownerRef, kind = SHOT_OF[owner?.defId];
  if (!kind) return null;
  const hot = !!owner.tiers && Math.max(...owner.tiers) >= 4;
  return { kind, pic: sprite(`shot:${kind}:${hot ? 1 : 0}`, 15, SHOTS[kind](hot)) };
}
const TRAIL = { explosive: '#ffb15a', cryo: '#8fe6ff', voltaic: '#ffe14f', arcane: '#69f0c8', thermal: '#ff8a2e' };

function renderProjectiles(ctx, state, trailColor, view) {
  const rich = view.quality !== 'low';
  for (const p of state.projectiles) {
    if (p.isFlamePuff) {
      const t = clamp01(1 - p.life / Math.max(0.05, p.maxLife || 0.5));
      if (rich) put(ctx, glow('#ff8a2e'), p.x, p.y, p.r * 1.7 / 16, 0, 0.55 * (1 - t));
      if (t < 0.7) put(ctx, S.puff(t < 0.28 ? '#ffd24a' : '#ff8426'), p.x, p.y, p.r / 13, p.id + t * 3, 0.95 * (1 - t));
      if (rich && t > 0.45) put(ctx, S.puff('#6f6470'), p.x, p.y - 4, p.r / 13, p.id - t * 2, 0.42 * (1 - t) * 2);
      continue;
    }
    const k = Math.max(0.72, (p.r || 4.5) / 5.4) * view.unitK, col = TRAIL[p.dmgType] || trailColor || p.color;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
    trail(ctx, Math.min(46, 16 + (p.speed || 300) * 0.045) * k, 5.2 * k, col, 0.85);
    const shot = shotOf(p);
    if (shot) {
      if (rich && TRAIL[p.dmgType]) put(ctx, glow(col), 0, 0, 0.72 * k, 0, 0.5);
      const spin = SPINS[shot.kind];
      put(ctx, shot.pic, 0, 0, k, spin ? view.time * spin + p.id : 0);
    } else if (ORB[p.dmgType]) {
      if (rich) put(ctx, glow(col), 0, 0, 0.72 * k, 0, 0.6);
      put(ctx, ORB[p.dmgType](), 0, 0, k, p.dmgType === 'voltaic' ? view.time * 14 + p.id : 0);
    } else {
      put(ctx, sprite(`p:bolt:${col}`, 11, (g) => { slab(g, -8, -1.7, 13, 3.4, 1.4, col, 1.2); poly(g, [10, 0, 4, -3.6, 4, 3.6], '#eef4fa', 1.2); for (const d of [-1, 1]) poly(g, [-5, d * 1.4, -9.5, d * 4.6, -8.4, d * 1], '#ffffff', 0.9); }), 0, 0, k);
    }
    ctx.restore();
  }
}

// ---------- Beams & lightning ----------
function renderBeams(ctx, state, view) {
  if (!state.beams.length) return;
  const rich = view.quality !== 'low', tick = Math.floor(state.matchTime * 24);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const b of state.beams) {
    const a = clamp01(b.life / 0.11), dx = b.x2 - b.x1, dy = b.y2 - b.y1, len = Math.hypot(dx, dy) || 1;
    const seed = b.x2 * 0.37 + b.y2 * 0.11 + tick;
    if (b.chain) {
      boltPath(ctx, b.x1, b.y1, b.x2, b.y2, seed); strokeBolt(ctx, b.width, b.color, a);
      if (rich) {
        // Forks peel off toward the ground
        for (let i = 0; i < 2; i++) { const q = 0.35 + rnd(seed + i * 9) * 0.45, r = 16 + rnd(seed + i * 5) * 22, an = Math.atan2(dy, dx) + (i ? 1 : -1) * (0.5 + rnd(seed + i) * 0.7), sx = b.x1 + dx * q, sy = b.y1 + dy * q; boltPath(ctx, sx, sy, sx + Math.cos(an) * r, sy + Math.sin(an) * r, seed + i * 17); strokeBolt(ctx, b.width * 0.5, b.color, a * 0.8); }
        ctx.globalAlpha = 1;
        put(ctx, S.spark4(b.color), b.x2, b.y2, 1.25 * a + 0.3, seed, a);
        ctx.strokeStyle = '#fff6b8'; ctx.lineWidth = 1.7; ctx.globalAlpha = a; ctx.beginPath();
        for (let i = 0; i < 4; i++) { const an = rnd(seed + i * 2.3) * TAU, r0 = 7 + (1 - a) * 9; ctx.moveTo(b.x2 + Math.cos(an) * r0, b.y2 + Math.sin(an) * r0); ctx.lineTo(b.x2 + Math.cos(an) * (r0 + 7), b.y2 + Math.sin(an) * (r0 + 7)); }
        ctx.stroke();
      }
    } else {
      // Start at the weapon's tip rather than the crew's chest
      const off = Math.min(20, len * 0.3), sx = b.x1 + (dx / len) * off, sy = b.y1 + (dy / len) * off;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(b.x2, b.y2);
      if (b.glow) {
        const w = b.width * (1 + Math.sin(state.matchTime * 46) * 0.12);
        ctx.strokeStyle = b.color; ctx.globalAlpha = a * 0.24; ctx.lineWidth = w * 4.4; ctx.stroke();
        ctx.globalAlpha = a * 0.75; ctx.lineWidth = w * 2; ctx.stroke();
        ctx.globalAlpha = a; ctx.strokeStyle = '#fffdf0'; ctx.lineWidth = Math.max(1.5, w * 0.8); ctx.stroke();
        if (rich) {
          // Rippling heat haze hugging the beam
          ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff3c0'; ctx.globalAlpha = a * 0.5;
          for (const d of [-1, 1]) { ctx.beginPath(); for (let i = 0; i <= 12; i++) { const q = i / 12, o = d * (w * 1.5 + Math.sin(q * 15 - state.matchTime * 26 * d) * 3.2); ctx.lineTo(sx + (b.x2 - sx) * q - (dy / len) * o, sy + (b.y2 - sy) * q + (dx / len) * o); } ctx.stroke(); }
          ctx.globalAlpha = 1;
          put(ctx, glow(b.color), b.x2, b.y2, w * 0.34 + 0.5, 0, a); put(ctx, S.burst(b.color), b.x2, b.y2, 0.32 + w * 0.05, state.matchTime * 9, a);
        }
      } else {
        ctx.strokeStyle = b.color; ctx.globalAlpha = a * 0.3; ctx.lineWidth = b.width * 4; ctx.stroke();
        ctx.globalAlpha = a; ctx.lineWidth = b.width * 1.5; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, b.width * 0.6); ctx.stroke();
        if (rich) { ctx.globalAlpha = 1; put(ctx, S.burst(b.color), b.x2, b.y2, 0.5 + (1 - a) * 0.3, seed, a); }
      }
    }
  }
  ctx.restore();
}

// ---------- Composite blasts ----------
function boom(ctx, x, y, r, t, seed, color) {
  if (t <= 0 || t >= 1) return;
  // Smoke first so the fireball sits on top of it
  if (t > 0.08) for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + seed, d = r * (0.2 + 0.52 * easeOut(t)) * (0.7 + rnd(seed + i) * 0.5);
    put(ctx, S.puff(i % 2 ? '#8d8290' : '#b9adb0'), x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - t * t * 20, (r / 30) * (0.45 + t * 0.75), a + t, Math.min(0.82, (1 - t) * 1.2));
  }
  if (t < 0.42) {
    const q = t / 0.42;
    put(ctx, glow('#ffb52e'), x, y, (r * 1.7) / 16, 0, 1 - q);
    put(ctx, S.blast(color), x, y, (r / 19) * (0.45 + 0.6 * easeOut(q)), seed + q * 0.5, 1 - q * q * q);
    ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2.6 * (1 - q); ctx.globalAlpha = 1 - q; ctx.beginPath();
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed, d = r * (0.5 + easeOut(q) * 0.85); ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); ctx.lineTo(x + Math.cos(a) * (d + r * 0.2), y + Math.sin(a) * (d + r * 0.2)); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  shockwave(ctx, x, y, r * 1.15, t * 1.9, '#ffb15a', 5);
}

const FX = {
  boom: (ctx, f, t) => boom(ctx, f.x, f.y, f.r, t, f.seed, f.color),
  frost(ctx, f, t) {
    const n = f.r > 30 ? 9 : 6, d = f.r * (0.15 + 0.72 * easeOut(t));
    put(ctx, S.puff('#d8f6ff'), f.x, f.y, (f.r / 15) * (0.5 + t * 0.7), f.seed, (1 - t) * 0.6);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + f.seed; put(ctx, S.ice(), f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, Math.min(1.9, f.r / 24) * (1 - t * 0.55), a + t * 0.6, 1 - t * t); }
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + f.seed * 2; put(ctx, S.spark4('#ffffff'), f.x + Math.cos(a) * d * 0.7, f.y + Math.sin(a) * d * 0.7, 0.65 * Math.sin(t * Math.PI), 0, 1); }
    shockwave(ctx, f.x, f.y, f.r, t * 1.6, f.color, 4);
  },
  acid(ctx, f, t) {
    put(ctx, S.splat(f.color), f.x, f.y, (f.r / 17) * (0.35 + 0.65 * easeOut(clamp01(t * 2.4))), f.seed, t < 0.45 ? 0.9 : 0.9 * (1 - (t - 0.45) / 0.55));
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.seed, d = f.r * 1.15 * easeOut(t) * (0.6 + rnd(f.seed + i) * 0.6); put(ctx, S.drop(f.color), f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.8 - Math.sin(t * Math.PI) * 13, (1 - t) * Math.min(1.3, f.r / 26 + 0.25)); }
  },
  arcane(ctx, f, t) {
    put(ctx, glow(f.color), f.x, f.y, f.r * 1.2 / 16, 0, 1 - t);
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.seed + t * 2.4); ctx.globalAlpha = 1 - t; star(ctx, 6, f.r * (0.4 + easeOut(t) * 0.6), f.r * (0.24 + easeOut(t) * 0.34)); ink(ctx, 6, alpha(shade(f.color, -0.55), 0.55)); ink(ctx, 3.4, f.color); ink(ctx, 1.4, '#f0fff9'); ctx.restore();
    shockwave(ctx, f.x, f.y, f.r, t * 1.4, f.color, 4);
  },
  zap(ctx, f, t) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const s = f.seed + Math.floor(t * 7);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + f.seed + rnd(s + i) * 0.6, r = f.r * (0.6 + rnd(s * 2 + i) * 0.5); boltPath(ctx, f.x, f.y, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, s + i * 5); strokeBolt(ctx, 2.1, f.color, 1 - t * t); }
    ctx.restore(); put(ctx, S.spark4(f.color), f.x, f.y, 1.5 * (1 - t), f.seed, 1 - t);
  },
  dust(ctx, f, t) { for (let i = 0; i < 9; i++) { const a = i * 0.698 + f.seed, d = f.r * (0.35 + 0.75 * easeOut(t)); put(ctx, S.puff(f.color), f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.62, (f.r / 44) * (0.6 + t * 0.6), a, (1 - t) * 0.85); } },
  level(ctx, f, t) {
    ctx.save(); ctx.globalAlpha = 1 - t; ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, f.r * (0.6 + t * 0.6), f.r * (0.32 + t * 0.32), 0, 0, TAU); ink(ctx, 5 * (1 - t) + 1, f.color); ctx.restore();
    put(ctx, S.pillar(f.color), f.x, f.y - 18, f.r / 26, 0, Math.sin(t * Math.PI) * 0.75);
    for (let i = 0; i < 3; i++) { const q = clamp01(t * 1.35 - i * 0.16); if (q > 0 && q < 1) put(ctx, S.chevUp(f.color), f.x + (i - 1) * 13, f.y + 4 - q * 44, 1.05, 0, Math.sin(q * Math.PI)); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.seed, d = f.r * (0.5 + t * 0.7); put(ctx, S.spark4('#fffbe0'), f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.7 - t * 16, 0.75 * Math.sin(t * Math.PI), a); }
  },
  ascend(ctx, f, t) {
    const a = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
    put(ctx, S.rays(f.color), f.x, f.y, (f.r / 26) * (0.5 + easeOut(t)), t * 1.6, a * 0.85); put(ctx, S.rays('#ffffff'), f.x, f.y, (f.r / 40) * (0.5 + easeOut(t)), -t * 2.2, a * 0.6);
    const s = S.pillar(f.color), w = f.r * 1.5 * (0.6 + a * 0.5), h = f.r * 5.4;
    ctx.globalAlpha = a * 0.95; ctx.drawImage(s.c, f.x - w, f.y - h * 0.9, w * 2, h); ctx.globalAlpha = 1;
    for (let i = 0; i < 10; i++) { const q = (t * 1.3 + rnd(f.seed + i)) % 1, x = f.x + (rnd(f.seed + i * 3) - 0.5) * f.r * 1.5; put(ctx, S.spark4('#fff6c0'), x, f.y + 14 - q * f.r * 2.3, 0.9 * Math.sin(q * Math.PI), 0, a); }
    shockwave(ctx, f.x, f.y, f.r * 2, t * 1.5, f.color, 8); shockwave(ctx, f.x, f.y, f.r * 2.4, t * 1.5 - 0.3, f.color, 5);
  },
  nova(ctx, f, t) {
    put(ctx, glow('#fff0b0'), f.x, f.y, (f.r * 3.2 * easeOut(clamp01(t * 3))) / 16, 0, 1 - t);
    put(ctx, S.rays('#ffe27a'), f.x, f.y, (f.r / 24) * easeOut(t), t * 1.1 + f.seed, (1 - t) * 0.9);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.seed, d = i ? f.r * (0.35 + rnd(f.seed + i) * 0.55) : 0; boom(ctx, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.8, f.r * (i ? 0.42 : 0.85), t * 1.75 - i * 0.1, f.seed + i, i % 2 ? '#ff6a2a' : '#ff9d2e'); }
    shockwave(ctx, f.x, f.y, f.r * 2.4, t * 1.3, f.color, 14); shockwave(ctx, f.x, f.y, f.r * 3, t * 1.3 - 0.2, '#ffd75a', 9);
  },
  shock(ctx, f, t) {
    put(ctx, glow(f.color), f.x, f.y, f.r * 1.3 / 16, 0, (1 - t) * 0.8);
    ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 1 - t; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = i * 0.5236 + f.seed, d = f.r * easeOut(t); ctx.moveTo(f.x + Math.cos(a) * d * 0.55, f.y + Math.sin(a) * d * 0.55); ctx.lineTo(f.x + Math.cos(a) * d * 0.9, f.y + Math.sin(a) * d * 0.9); }
    ink(ctx, 6 * (1 - t) + 0.5, f.color); ink(ctx, 2.2 * (1 - t) + 0.4, '#ffffff'); ctx.restore();
    for (let i = 0; i < 3; i++) shockwave(ctx, f.x, f.y, f.r * (1 - i * 0.12), t * 1.35 - i * 0.14, f.color, 11 - i * 2);
  },
  portal(ctx, f, t) {
    const a = Math.sin(clamp01(t) * Math.PI), k = f.r / 40;
    put(ctx, glow('#8a2bff'), f.x, f.y, f.r * 1.7 / 16, 0, a); put(ctx, S.rays('#c86bff'), f.x, f.y, k * (0.6 + a * 0.7), -t * 5, a * 0.95); put(ctx, S.rays(f.color), f.x, f.y, k * (0.4 + a * 0.6), t * 4, a * 0.9);
    ctx.save(); ctx.globalAlpha = a * 0.9; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.44 * a + 1, 0, TAU); ctx.fillStyle = '#1c0a34'; ctx.fill(); ink(ctx, 4, '#e6b0ff'); ctx.restore();
    shockwave(ctx, f.x, f.y, f.r * 1.7, t * 1.6, f.color, 10);
  },
  leak(ctx, f, t) { put(ctx, glow(f.color), f.x, f.y, f.r * 1.5 / 16, 0, 1 - t); shockwave(ctx, f.x, f.y, f.r * 1.4, t, f.color, 10); shockwave(ctx, f.x, f.y, f.r * 1.4, t - 0.2, f.color, 7); }
};

export function renderEffects(ctx, state, trailColor, view) {
  ctx.save();
  renderProjectiles(ctx, state, trailColor, view);
  renderStrikes(ctx, state, view);

  for (const r of state.rings) {
    const t = 1 - r.life / r.maxLife;
    ctx.fillStyle = r.color; ctx.globalAlpha = (1 - t) * 0.09; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * easeOut(t), 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; shockwave(ctx, r.x, r.y, r.r, Math.max(0.02, t), r.color, Math.min(6, 2.6 + r.r * 0.018));
  }

  for (const f of state.fx) { ctx.globalAlpha = 1; FX[f.kind]?.(ctx, f, clamp01(1 - f.life / f.maxLife)); }
  ctx.globalAlpha = 1;
  renderBeams(ctx, state, view);

  for (const p of state.particles) {
    const a = clamp01(p.life / Math.max(0.05, p.maxLife));
    if (p.shape === 'burst') put(ctx, S.burst(p.color), p.x, p.y, (p.size / 17) * (1.15 - a * 0.55), p.rot, a < 0.4 ? a * 2.5 : 1);
    else if (p.shape === 'shard') put(ctx, S.shard(p.color), p.x, p.y, (p.size / 4.4) * (0.45 + a * 0.55), p.rot, Math.min(1, a * 2.2));
    else if (p.shape === 'spark') { const l = 0.055; ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.85; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * l, p.y - p.vy * l); ctx.stroke(); ctx.globalAlpha = 1; }
    else put(ctx, S.drop(p.color), p.x, p.y, (p.size / 4.6) * (0.4 + a * 0.6), 0, a);
  }
  ctx.restore();
}

// ---------- Overlay layer: tint, placement preview and combat text ----------
/** Each label's place relative to its own track. Chosen once, so nothing ever hops; null means it made room for a bigger number. */
const places = new WeakMap();

/** Lays out the floating labels so that no two readable ones ever print over each other. */
function layoutLabels(ctx, state, k) {
  const top = 18 * k, solid = [], out = [], fresh = [];
  const rank = f => f.dmg ?? 1e15; // words outrank numbers, big numbers outrank small ones
  const free = (b, y) => solid.every(o => Math.abs(o.x - b.x) >= (o.w + b.w) / 2 || Math.abs(o.y - y) >= (o.h + b.h) / 2);
  const show = (b, y) => { b.y = y; out.push(b); if (b.alpha > 0.4) solid.push(b); };

  for (const f of [...state.floatingTexts].sort((a, b) => rank(b) - rank(a))) {
    const place = places.get(f);
    if (place === null) continue;
    const t = 1 - f.life / f.maxLife, pop = t < 0.18 ? 0.7 + (t / 0.18) * 0.45 : 1.15 - Math.min(0.15, (t - 0.18) * 0.6);
    const font = `400 ${(f.size * 1.16 * k * pop).toFixed(1)}px ${FONT}`;
    ctx.font = font;
    const half = ctx.measureText(f.text).width / 2 + 4;
    const b = { f, font, alpha: Math.min(1, (1 - t) * 2.4), x: Math.max(half, Math.min(WORLD.WIDTH - half, f.x)), y: 0, w: (half * 2.3) / pop, h: f.size * k * 1.05 };
    if (place === undefined) { fresh.push(b); continue; }
    const y = Math.max(top, f.y + place);
    if (f.dmg !== undefined && b.alpha > 0.4 && !free(b, y)) places.set(f, null);
    else show(b, y);
  }

  // New labels take the nearest free height, low enough to finish rising before the top edge
  for (const b of fresh) {
    const f = b.f, highest = top - f.vy * f.life, wish = Math.max(highest, f.y), spots = [wish];
    for (const o of solid) for (const side of [-1, 1]) spots.push(o.y + side * ((o.h + b.h) / 2 + 0.5));
    const y = spots.filter(v => v >= highest && v <= WORLD.HEIGHT - b.h / 2 && free(b, v)).sort((p, q) => Math.abs(p - wish) - Math.abs(q - wish))[0];
    const lost = y === undefined || Math.abs(y - wish) > 90;
    if (lost && f.dmg !== undefined) { places.set(f, null); continue; }
    places.set(f, (y ?? wish) - f.y);
    show(b, y ?? wish);
  }
  return out;
}

export function renderOverlay(ctx, state, placement, view) {
  if (state.chronoFreezeTimer > 0) {
    ctx.save(); const a = Math.min(1, state.chronoFreezeTimer);
    const vg = ctx.createRadialGradient(480, 300, 160, 480, 300, 560); vg.addColorStop(0, `rgba(90,230,240,${0.05 * a})`); vg.addColorStop(1, `rgba(60,190,230,${0.36 * a})`);
    ctx.fillStyle = vg; ctx.fillRect(-20, -20, WORLD.WIDTH + 40, WORLD.HEIGHT + 40); ctx.restore();
  }
  if (placement?.active && placement.x >= 0 && placement.y >= 0) renderPlacement(ctx, state, placement, view);

  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.4 * view.textK; ctx.strokeStyle = OUTLINE;
  for (const { f, font, alpha, x, y } of layoutLabels(ctx, state, view.textK)) {
    ctx.globalAlpha = alpha; ctx.font = font;
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
  }
  ctx.restore();
}

function label(ctx, text, x, y, color, border, k) {
  ctx.font = `400 ${13 * k}px ${FONT}`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 18 * k, h = 20 * k;
  x = Math.max(w / 2 + 2, Math.min(WORLD.WIDTH - w / 2 - 2, x));
  ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 4 * k); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = color; ctx.fillText(text, x, y + 4.6 * k);
}

function renderPlacement(ctx, state, placement, view) {
  const { isHero, x, y } = placement;
  const defId = isHero ? state.heroId : placement.defId;
  const def = isHero ? HERO_DEFS[defId] : TOWER_DEFS[defId];
  if (!def) return;
  const check = canPlaceUnit(state, defId, x, y, isHero), k = view.textK, t = view.time;
  const badges = [];
  ctx.save(); ctx.lineCap = 'round';

  const link = (o, color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 30; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(o.x, o.y); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; };
  if (!isHero) {
    const seen = new Set();
    for (const o of state.towers) {
      const d = Math.hypot(o.x - x, o.y - y);
      if (d <= 165) for (const syn of SYNERGY_DEFS) {
        const hit = (syn.pair[0] === defId && syn.pair[1] === o.defId) || (syn.pair[1] === defId && syn.pair[0] === o.defId);
        if (!hit) continue;
        link(o, syn.color, 3);
        if (!seen.has(syn.id)) { seen.add(syn.id); badges.push({ text: syn.name, color: syn.color }); }
      }
      if (o.defId === 'commander' && d <= (o.auraRange || 145)) link(o, '#f5cb3b', 2);
    }
    if (state.hero && Math.hypot(state.hero.x - x, state.hero.y - y) <= (state.hero.range || 145)) link(state.hero, '#ffe169', 2);
  }

  const R = Math.min(260, def.range || 120), ok = check.ok, col = ok ? '#ffffff' : '#ff5a48';
  ctx.fillStyle = ok ? 'rgba(255,255,255,0.2)' : 'rgba(255,70,50,0.26)';
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -t * 20; ctx.stroke(); ctx.setLineDash([]);
  // Footprint
  ctx.beginPath(); ctx.arc(x, y, (def.radius || 18) + 5 + Math.sin(t * 6) * 1.5, 0, TAU); ctx.fillStyle = ok ? 'rgba(90,235,120,0.42)' : 'rgba(255,60,44,0.5)'; ctx.fill();
  ctx.strokeStyle = ok ? '#7dff9a' : '#ff6a58'; ctx.lineWidth = 2.4; ctx.stroke();
  drawPlacementGhost(ctx, defId, isHero, x, y, ok, view);

  // Labels flip below the ghost when it is near the top edge
  const up = y > 74 * k, ly = up ? y - 36 - 12 * k : y + 36 + 12 * k;
  if (!ok && check.reason) label(ctx, check.reason, x, ly, '#ffb4a8', '#ff6a58', k);
  else if (check.elevated) label(ctx, 'High ground', x, ly, '#ffe58a', '#f2b830', k);
  badges.slice(0, 3).forEach((b, i) => label(ctx, b.text, x, up ? Math.min(WORLD.HEIGHT - 12, y + 38 + i * 23 * k) : ly + (i + 1) * 23 * k, b.color, b.color, k));
  ctx.restore();
}
