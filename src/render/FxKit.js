// Small shared pictures and strokes that every effect is made of.

import { sprite, ball, poly, star, ink, shade, alpha } from './SpriteKit.js';

export const TAU = Math.PI * 2;
/** Stable noise: the same seed always gives the same shape, so nothing jitters while paused. */
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

// ---------- Shared effect sprites ----------
export const S = {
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
  leaf: (c) => sprite(`leaf:${c}`, 8, (g) => { g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(0, -5.4, 6.6, 0); g.quadraticCurveTo(0, 5.4, -6, 0); g.fillStyle = c; g.fill(); ink(g, 1.1, shade(c, -0.6)); g.beginPath(); g.moveTo(-5, 0); g.lineTo(4, 0); ink(g, 0.9, shade(c, 0.6)); }),
  plus: (c) => sprite(`plus:${c}`, 8, (g) => { g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -5); g.lineTo(0, 5); g.lineCap = 'round'; ink(g, 5, shade(c, -0.5)); ink(g, 2.8, '#ffffff'); }),
  bubble: (c) => sprite(`bubble:${c}`, 8, (g) => { g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fillStyle = alpha(c, 0.42); g.fill(); ink(g, 1.5, c); g.beginPath(); g.arc(-1.8, -1.9, 1.3, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); }),
  coin: (c) => sprite(`coinbit:${c}`, 9, (g) => { ball(g, 0, 0, 6.6, c, 1.5); g.beginPath(); g.arc(0, 0, 4.1, 0, TAU); ink(g, 1.1, shade(c, -0.4)); star(g, 5, 2.8, 1.2, -Math.PI / 2); g.fillStyle = '#fffbe0'; g.fill(); }),
  paw: (c) => sprite(`paw:${c}`, 9, (g) => { const pads = [[0, 2.6, 3.9, 3.1], [-5, -1.4, 1.7, 2.2], [-1.9, -4.5, 1.7, 2.3], [1.9, -4.5, 1.7, 2.3], [5, -1.4, 1.7, 2.2]]; for (const w of [1.5, 0]) for (const [x, y, rx, ry] of pads) { g.beginPath(); g.ellipse(x, y, rx + w, ry + w, 0, 0, TAU); g.fillStyle = w ? shade(c, -0.55) : shade(c, 0.45); g.fill(); } }),
  chevUp: (c) => sprite(`chevup:${c}`, 9, (g) => { g.beginPath(); g.moveTo(-6, 4); g.lineTo(0, -3); g.lineTo(6, 4); ink(g, 5.4); ink(g, 3.2, shade(c, 0.35)); })
};

export function shockwave(ctx, x, y, r, t, color, w = 5) {
  if (t <= 0 || t >= 1) return;
  const a = 1 - t, R = Math.max(1, r * easeOut(t));
  ctx.globalAlpha = a * 0.35; ctx.strokeStyle = color; ctx.lineWidth = w * 2.4 * a + 1;
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
  ctx.globalAlpha = a * 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w * 0.62 * a);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Jagged polyline left as the current path so it can be stroked several times. */
export function boltPath(ctx, x1, y1, x2, y2, seed) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const n = Math.max(3, Math.min(9, Math.round(len / 20))), sway = Math.min(26, 8 + len * 0.1);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i < n; i++) { const k = i / n, o = (rnd(seed + i * 3.7) - 0.5) * sway; ctx.lineTo(x1 + dx * k - (dy / len) * o, y1 + dy * k + (dx / len) * o); }
  ctx.lineTo(x2, y2);
}
export function strokeBolt(ctx, w, color, a) {
  ctx.globalAlpha = a * 0.4; ctx.strokeStyle = shade(color, -0.6); ctx.lineWidth = w * 4.4; ctx.stroke();
  ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = w * 2.7; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, w * 1.15); ctx.stroke();
}

export const flameSprite = () => sprite('flameT', 9, (g) => {
  g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(6.6, 0, 4, 4.8); g.quadraticCurveTo(0, 8.6, -4, 4.8); g.quadraticCurveTo(-6.6, 0, 0, -8); g.fillStyle = '#ff7a22'; g.fill(); ink(g, 1, '#b83208');
  g.beginPath(); g.ellipse(0, 2.8, 2.1, 3.4, 0, 0, TAU); g.fillStyle = '#fff0a0'; g.fill();
});
