// Landmarks, floors and living details of the six featured maps.
// Everything that stands still is painted once into the baked ground. Only the moving parts below
// (`live`, `water`, `sky`) run every frame, and they draw small cached sprites.
//
// A landmark is an entry of `trees` in data/maps.js with a `kind`: it blocks building inside its circle,
// so its picture has to fill that circle and not reach far past it. Landmarks are drawn for a radius of 40.

import { WORLD } from '../config/balance.js';
import { sprite, blit, put, ball, oval, slab, poly, ngon, star, glow, ink, shade, alpha, OUTLINE } from './SpriteKit.js';

const W = WORLD.WIDTH, H = WORLD.HEIGHT, TAU = Math.PI * 2;
const { sin, cos, max, min, abs, PI } = Math;

// ---------- Small helpers ----------
const line = (g, pts, w, col) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); ink(g, w, col); };
const at = (g, x, y, k, rot, fn) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (k !== 1) g.scale(k, k); fn(g); g.restore(); };

const puff = (col) => sprite(`puff:${col}`, 12, (g) => {
  const rg = g.createRadialGradient(-2, -3, 1, 0, 0, 12);
  rg.addColorStop(0, alpha(col, 0.95)); rg.addColorStop(0.6, alpha(col, 0.55)); rg.addColorStop(1, alpha(col, 0));
  g.fillStyle = rg; g.fillRect(-12, -12, 24, 24);
});

/** A column of smoke or steam that thins out as it climbs. */
function smoke(ctx, x, y, t, col, n = 4, size = 1, rise = 40, a = 0.6) {
  const s = puff(col);
  for (let i = 0; i < n; i++) {
    const p = (t * 0.28 + i / n) % 1;
    put(ctx, s, x + p * p * 16 * size + sin(t + i * 2) * 2 * p, y - p * rise * size, (0.35 + p * 0.95) * size, 0, a * (p < 0.15 ? p / 0.15 : 1 - p));
  }
}

/** The light on a map device: steady when it is ready, faint while it recharges. Low quality keeps it for the moment it fires. */
function readyGlow(ctx, x, y, k, col, e) { if (e.rich || e.since < 3) put(ctx, glow(col), x, y, k * (e.ready ? 1 + sin(e.t * 3) * 0.12 : 0.6), 0, e.ready ? 0.75 : 0.22); }

/** Gable house seen from the front and a little above. */
function house(g, x, y, w, h, wall, roof, { door = true, lit = false, rows = 3 } = {}) {
  slab(g, x - w / 2, y - h, w, h, 2, wall, 2.2);
  poly(g, [x - w / 2 - 5, y - h + 3, x - w * 0.34, y - h * 1.95, x + w * 0.34, y - h * 1.95, x + w / 2 + 5, y - h + 3], roof, 2.4);
  for (let i = 1; i <= rows; i++) { const q = i / (rows + 1), hw = w * 0.34 + (w * 0.16 + 5) * q, yy = y - h * 1.95 + (h * 0.95 + 3) * q; line(g, [x - hw + 1, yy, x + hw - 1, yy], 1.3, alpha(shade(roof, -0.45), 0.65)); }
  line(g, [x - w * 0.33, y - h * 1.95 + 1.6, x + w * 0.33, y - h * 1.95 + 1.6], 2, shade(roof, 0.45));
  if (door) slab(g, x - 4.5, y - h * 0.68, 9, h * 0.68, 1.5, '#6b4228', 1.6);
  for (const s of [-1, 1]) if (w > 30) slab(g, x + s * w * 0.31 - 4, y - h * 0.68, 8, 7.5, 1, lit ? '#ffd35a' : '#8fd2ea', 1.5);
}

// ---------- Landmarks, painted at radius 40 ----------
const PAINT = {
  windmill(g) {
    oval(g, 0, 33, 31, 9, '#c9b48a', 2);
    poly(g, [-23, 34, -14, -14, 14, -14, 23, 34], '#f6ead0', 2.6);
    poly(g, [4, 34, 3, -14, 14, -14, 23, 34], '#d5c19b', 0);
    for (const [y, h] of [[2, 4], [20, 5]]) { const a = 14 + (y + 14) * 0.19; poly(g, [-a, y, a, y, a + 1, y + h, -a - 1, y + h], '#d8604a', 1.4); }
    slab(g, -6, 20, 12, 14, 5, '#7a4a2a', 1.8); slab(g, -4, 7, 8, 8, 3.5, '#6fc3e6', 1.6);
    g.beginPath(); g.moveTo(-17, -12); g.quadraticCurveTo(-15, -34, 0, -35); g.quadraticCurveTo(15, -34, 17, -12); g.closePath();
    const lg = g.createLinearGradient(-15, -34, 15, -12); lg.addColorStop(0, '#ff8d68'); lg.addColorStop(1, '#a93226'); g.fillStyle = lg; g.fill(); ink(g, 2.4);
  },
  belltower(g) {
    oval(g, 0, 32, 34, 11, '#b9ab8c', 2); oval(g, 0, 28, 28, 9, '#dccfae', 1.8);
    poly(g, [-21, 30, -18, -14, 18, -14, 21, 30], '#efe0bb', 2.6); poly(g, [7, 30, 6, -14, 18, -14, 21, 30], '#cdb98f', 0);
    for (const y of [16, 24]) line(g, [-19, y, 19, y], 1.1, 'rgba(110,86,50,0.4)');
    slab(g, -6, 17, 12, 13, 5, '#7a4a2a', 1.7);
    slab(g, -21, 8, 42, 5, 2, '#f7ecce', 1.8);
    g.beginPath(); g.moveTo(-12, 8); g.lineTo(-12, -5); g.quadraticCurveTo(-12, -15, 0, -15); g.quadraticCurveTo(12, -15, 12, -5); g.lineTo(12, 8); g.closePath(); g.fillStyle = '#4b3550'; g.fill(); ink(g, 2);
    poly(g, [-25, -13, 0, -43, 25, -13], '#d9553c', 2.6); poly(g, [0, -43, 25, -13, 6, -13], '#a93a2a', 0);
    for (const q of [0.45, 0.7]) line(g, [-25 * q, -43 + 30 * q, 25 * q, -43 + 30 * q], 1.3, 'rgba(90,20,14,0.45)');
    ball(g, 0, -43, 3.6, '#ffd34d', 1.6);
  },
  cottage(g) { slab(g, 13, -36, 9, 18, 1.5, '#b06a4a', 2); house(g, 0, 32, 54, 30, '#fbeed2', '#c8683a'); for (const s of [-20, 20]) oval(g, s, 33, 8, 4.6, '#4fa845', 1.4); },
  mill(g) {
    oval(g, 3, 34, 38, 8, '#a5885c', 1.8);
    slab(g, 18, -39, 9, 18, 1.5, '#8f7f72', 2);
    house(g, 3, 34, 60, 32, '#e6c793', '#8c5236', { rows: 4 });
    for (const x of [-20, 26]) line(g, [x, 4, x, 33], 3, '#8a5a34');
    line(g, [-26, 18, 32, 18], 2.4, '#8a5a34');
  },
  barn(g) {
    oval(g, 0, 33, 38, 8, '#a9853f', 1.8);
    house(g, -4, 33, 56, 30, '#c9503c', '#6f4a3a', { door: false });
    slab(g, -15, 12, 22, 21, 1, '#f3e2c0', 2); line(g, [-15, 12, 7, 33], 2, '#a8452f'); line(g, [7, 12, -15, 33], 2, '#a8452f');
    for (const [x, y] of [[27, 28], [21, 34], [33, 34]]) { ball(g, x, y, 7, '#f0c04a', 1.8); g.beginPath(); g.arc(x, y, 3.4, 0, 7); ink(g, 1.1, '#a87a1e'); }
  },
  fishhut(g) {
    for (const x of [-24, 24]) line(g, [x, 20, x, 36], 4.5); 
    slab(g, -31, 24, 62, 9, 2, '#b78350', 2); house(g, 2, 26, 46, 27, '#7fb3bd', '#d9a24a');
    line(g, [-26, 24, -26, -14], 4); line(g, [-26, 24, -26, -14], 2, '#c98f55');
    for (let i = 0; i < 4; i++) line(g, [-26, -12 + i * 6, -15, -6 + i * 6], 1.2, '#f4e6c0');
  },
  cornice(g) {
    poly(g, [-44, 34, -34, 8, -22, 2, -12, -24, -2, -42, 8, -26, 18, -20, 30, 6, 44, 34, 20, 40, -20, 40], '#7d9cbc', 2.8);
    poly(g, [-2, -42, 8, -26, 18, -20, 30, 6, 44, 34, 20, 40, 6, 18, 10, -4], '#4f6f93', 0);
    poly(g, [-34, 8, -22, 2, -12, -24, -6, 0, -14, 22, -30, 32], '#a9c4dc', 0);
    poly(g, [-2, -42, 8, -26, 18, -20, 25, -5, 16, -9, 11, 2, 3, -10, -5, 4, -11, -8, -19, 2, -23, 1, -12, -24], '#ffffff', 2);
    poly(g, [-2, -42, 8, -26, 18, -20, 25, -5, 16, -9, 11, 2, 5, -9], '#cfe6f6', 0);
    poly(g, [-44, 34, -38, 18, -28, 27, -14, 24, 0, 32, 14, 24, 26, 29, 38, 20, 44, 34, 24, 42, -22, 42], '#f4fbff', 2);
  },
  ridge(g) {
    poly(g, [-44, 32, -30, -6, -18, 2, -4, -34, 10, -8, 22, -20, 44, 32, 14, 39, -20, 39], '#86a3c0', 2.8);
    poly(g, [-4, -34, 10, -8, 22, -20, 44, 32, 14, 39, 0, 10], '#5a7a9c', 0);
    poly(g, [-4, -34, 4, -19, -1, -10, -7, -16, -13, -8, -14, -9], '#ffffff', 1.6); poly(g, [22, -20, 30, -1, 24, 2, 19, -5, 14, 0, 10, -8], '#eaf6ff', 1.6); poly(g, [-30, -6, -24, -2, -26, 8, -31, 4, -35, 8], '#ffffff', 1.4);
    poly(g, [-7, 1, 3, 1, 5, 14, 9, 30, -12, 30, -9, 14], '#6fd0f2', 1.8); for (const x of [-6, -1.5, 3]) line(g, [x * 0.7, 3, x, 15, x * 1.5, 29], 1.7, '#e6fbff');
    poly(g, [-44, 32, -34, 20, -20, 28, -4, 24, 12, 31, 28, 22, 44, 32, 16, 41, -20, 41], '#f4fbff', 2);
  },
  hut(g) {
    slab(g, 12, -36, 9, 20, 1.5, '#7f8b98', 2);
    slab(g, -28, 4, 56, 28, 2, '#a5683c', 2.4); for (const y of [11, 18, 25]) line(g, [-27, y, 27, y], 1.5, 'rgba(70,36,16,0.6)');
    slab(g, -5, 13, 10, 19, 1.5, '#5f3a22', 1.7); for (const x of [-22, 12]) slab(g, x, 11, 10, 9, 1, '#ffd35a', 1.8);
    poly(g, [-35, 8, -18, -26, 18, -26, 35, 8, 27, 11, 18, 7, 7, 12, -5, 7, -16, 12, -27, 8], '#ffffff', 2.4); poly(g, [2, -26, 18, -26, 35, 8, 27, 11, 18, 7, 9, 11], '#cfe4f4', 0);
    oval(g, -31, 33, 8, 4, '#ffffff', 1.3); oval(g, 28, 34, 11, 4.6, '#ffffff', 1.3);
  },
  workshop(g) {
    for (const x of [20, 31]) slab(g, x, -40, 8, 34, 1.5, '#8e4b36', 2);
    slab(g, -38, -8, 76, 42, 2, '#b5654a', 2.6); for (const y of [0, 9, 18, 27]) line(g, [-37, y, 37, y], 0.9, 'rgba(70,24,16,0.45)');
    for (let i = 0; i < 4; i++) { const x = -40 + i * 20; poly(g, [x, -7, x, -22, x + 20, -7], '#5f7f86', 2.2); poly(g, [x + 2, -10, x + 2, -18, x + 13, -10], '#bfeaf0', 1); }
    for (const x of [-34, 22]) slab(g, x, 6, 12, 14, 5, '#ffd36a', 1.8);
    slab(g, -14, -14, 28, 48, 3, '#d8955a', 2.4); poly(g, [-18, -13, 0, -34, 18, -13], '#3f9080', 2.4);
    ball(g, 0, 1, 11.5, '#e2a43c', 2.2); ball(g, 0, 1, 8.8, '#fff6da', 1.3); for (let i = 0; i < 12; i++) line(g, [cos(i * PI / 6) * 7, 1 + sin(i * PI / 6) * 7, cos(i * PI / 6) * 8.2, 1 + sin(i * PI / 6) * 8.2], 1.1);
    slab(g, -7, 19, 14, 15, 5, '#5a3a26', 1.8);
  },
  boiler(g) {
    oval(g, 0, 32, 38, 9, '#6f543a', 2);
    for (const x of [-26, 26]) slab(g, x - 5, 16, 10, 18, 2, '#6d5a4c', 2);
    slab(g, -37, -8, 74, 34, 16, '#d98a45', 2.8); for (const x of [-20, 0, 20]) { slab(g, x - 2.5, -8, 5, 34, 1, '#f3c069', 1.5); for (const y of [-2, 9, 20]) ball(g, x, y, 1.4, '#7f4a1c', 0); }
    slab(g, -31, -34, 11, 28, 2, '#8a5a36', 2.2); slab(g, -34, -38, 17, 6, 2, '#e3a553', 1.9);
    slab(g, 6, -26, 16, 20, 3, '#c0703a', 2.2); slab(g, 3, -30, 22, 6, 2, '#f3c069', 1.9);
    ball(g, -10, 9, 7.5, '#fff6da', 2);
  },
  townhouse(g) { slab(g, -20, -38, 8, 16, 1.5, '#a5563c', 2); house(g, 0, 34, 60, 33, '#f0d9a4', '#3f9080', { lit: true, rows: 4 }); slab(g, -31, 0, 62, 4, 1.5, '#c8873e', 1.6); poly(g, [-11, -8, 0, -22, 11, -8], '#e9c884', 2); ball(g, 0, -11, 3.4, '#ffd36a', 1.3); },
  volcano(g) {
    oval(g, 0, 26, 43, 15, '#3a2735', 0);
    poly(g, [-44, 30, -32, 8, -18, -20, -13, -27, 13, -27, 19, -18, 31, 8, 44, 30, 22, 39, -20, 39], '#6e4450', 2.8);
    poly(g, [6, -27, 13, -27, 19, -18, 31, 8, 44, 30, 22, 39, 8, 39, 12, 8], '#472c3c', 0);
    poly(g, [-32, 8, -18, -20, -13, -27, -7, -27, -14, 4, -24, 30, -36, 26], '#966070', 0);
    for (const q of [[-3, -24, -8, -6, -2, 6, -9, 22, -5, 37], [7, -24, 10, -10, 17, 2, 18, 18, 28, 33], [-10, -22, -18, -4, -24, 12]]) { line(g, q, 7, '#2c1420'); line(g, q, 4.4, '#ff6a26'); line(g, q, 1.7, '#ffd84a'); }
    oval(g, 0, -27, 14, 5.5, '#2c1420', 2.4); oval(g, 0, -26.4, 10.5, 3.6, '#ffb52e', 0);
  },
  spires(g) {
    for (const [x, y, h, w] of [[-22, 14, 26, 9], [20, 12, 34, 9.5], [-3, 8, 46, 11], [8, 26, 26, 10], [-13, 28, 20, 9.5], [27, 29, 12, 8]]) {
      poly(g, [x - w, y - h, x + w, y - h, x + w, y, x, y + w * 0.5, x - w, y], '#5b4356', 2.2); poly(g, [x - w, y - h, x - w * 0.3, y - h, x - w * 0.3, y + w * 0.3, x - w, y], '#7f6076', 0); poly(g, [x + w * 0.45, y - h, x + w, y - h, x + w, y, x + w * 0.45, y + w * 0.25], '#3b2a40', 0);
      poly(g, [x - w, y - h, x - w * 0.5, y - h - w * 0.45, x + w * 0.5, y - h - w * 0.45, x + w, y - h, x + w * 0.5, y - h + w * 0.45, x - w * 0.5, y - h + w * 0.45], '#a5859a', 1.8);
    }
  },
  bastion(g) {
    oval(g, 0, 30, 37, 12, '#4d5a6c', 2.2);
    slab(g, -32, -10, 64, 42, 7, '#93a3b5', 2.8); for (const [y, o] of [[6, 0], [16, 9], [25, 0]]) { line(g, [-31, y, 31, y], 1.2, 'rgba(38,48,66,0.45)'); for (let x = -22 + o; x < 30; x += 18) line(g, [x, y, x, y + 9], 1.1, 'rgba(38,48,66,0.35)'); }
    oval(g, 0, -10, 35, 18, '#c3cfda', 2.8); oval(g, 0, -10, 27, 12.5, '#6d7d91', 2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.31; slab(g, cos(a) * 31 - 4.5, -10 + sin(a) * 15.5 - 7, 9, 9, 1.5, '#d6e0e8', 1.8); }
  },
  keep(g) {
    oval(g, 0, 32, 39, 11, '#4d5a6c', 2);
    for (const x of [-25, 25]) { slab(g, x - 11, -12, 22, 45, 2, '#8c9cae', 2.4); poly(g, [x - 14, -11, x, -36, x + 14, -11], '#3f5f94', 2.4); }
    slab(g, -20, -4, 40, 38, 2, '#aab8c6', 2.6); for (let x = -20; x < 18; x += 10.6) slab(g, x, -10, 7, 8, 1, '#cfdae4', 1.7);
    slab(g, -7, 14, 14, 20, 7, '#4a3222', 2); for (const x of [-25, 25]) slab(g, x - 3, 2, 6, 10, 3, '#ffd35a', 1.6); slab(g, -14, 3, 6, 7, 1, '#ffd35a', 1.4); slab(g, 8, 3, 6, 7, 1, '#ffd35a', 1.4);
  },
  wall(g) { slab(g, -24, -56, 64, 112, 2, '#77889b', 2.6); slab(g, -12, -56, 52, 112, 1, '#a9b7c5', 1.6); for (let y = -48; y < 50; y += 24) line(g, [-10, y, 40, y], 1.1, 'rgba(38,48,66,0.4)'); for (let y = -54; y < 48; y += 17) slab(g, -28, y, 14, 11, 1.5, '#d6e0e8', 1.9); },
  brazier(g) { oval(g, 0, 26, 24, 8, '#4d5a6c', 1.8); slab(g, -9, 0, 18, 27, 3, '#8b9bad', 2.4); poly(g, [-26, -8, 26, -8, 16, 8, -16, 8], '#b98236', 2.6); oval(g, 0, -8, 26, 8, '#3a2a26', 2.4); oval(g, 0, -8, 19, 5, '#ff8a2e', 0); },
  statue(g) { slab(g, -26, 14, 52, 20, 3, '#8b9bad', 2.6); slab(g, -20, 6, 40, 10, 2, '#b8c5d1', 2.2); star(g, 12, 27, 16); g.save(); g.translate(0, -12); star(g, 12, 25, 15); g.fillStyle = '#d9a23e'; g.fill(); ink(g, 2.4); ball(g, 0, 0, 14, '#f7c948', 2.2); ball(g, 0, 0, 6, '#5cf2dc', 1.8); g.restore(); },
  gatepost(g) { oval(g, 0, 32, 34, 10, '#4d5a6c', 2); slab(g, -22, -16, 44, 48, 3, '#93a3b5', 3.2); slab(g, -28, -28, 56, 15, 3, '#d6e0e8', 3); slab(g, -11, -8, 22, 32, 2, '#d8483a', 2.4); star(g, 6, 7, 3.4); g.save(); g.translate(0, 5); star(g, 6, 8, 4); g.fillStyle = '#ffd34d'; g.fill(); g.restore(); },
  part() {}
};

const SAILS = (g) => { for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); line(g, [0, 0, 0, -40], 4.6); line(g, [0, 0, 0, -40], 2.4, '#a8703e'); poly(g, [2, -10, 13, -12, 13, -39, 2, -40], '#fff8e4', 1.8); for (const y of [-19, -26, -33]) line(g, [2, y, 13, y], 1, '#c9a06a'); line(g, [7.5, -11, 7.5, -39], 1, '#c9a06a'); g.restore(); } ball(g, 0, 0, 4.6, '#d8604a', 1.8); };
const BELL = (g) => { g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(-7, 3, -7.5, 10); g.lineTo(-10, 14); g.lineTo(10, 14); g.lineTo(7.5, 10); g.quadraticCurveTo(7, 3, 3, 0); g.closePath(); const lg = g.createLinearGradient(-9, 0, 9, 0); lg.addColorStop(0, '#fff0a0'); lg.addColorStop(0.5, '#f2b52e'); lg.addColorStop(1, '#a8701a'); g.fillStyle = lg; g.fill(); ink(g, 1.7); ball(g, 0, 15.5, 2.6, '#8a5a1c', 1.2); };
const WHEEL = (g) => { for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); slab(g, 12, -2.6, 10, 5.2, 1, '#9b6a3c', 1.3); g.restore(); } g.beginPath(); g.arc(0, 0, 15.5, 0, 7); ink(g, 6); g.beginPath(); g.arc(0, 0, 15.5, 0, 7); ink(g, 3.2, '#c98f52'); for (let i = 0; i < 3; i++) { const a = i * PI / 3; line(g, [cos(a) * 15, sin(a) * 15, -cos(a) * 15, -sin(a) * 15], 3.6); line(g, [cos(a) * 15, sin(a) * 15, -cos(a) * 15, -sin(a) * 15], 1.8, '#c98f52'); } ball(g, 0, 0, 4, '#ffd24d', 1.5); };
const GEAR = (g) => { star(g, 14, 22, 17.5); g.fillStyle = '#c98a35'; g.fill(); ink(g, 2); ball(g, 0, 0, 14, '#eab95a', 1.6); for (let i = 0; i < 5; i++) ball(g, cos(i * 1.257) * 8.5, sin(i * 1.257) * 8.5, 3, '#6d4a26', 1.1); ball(g, 0, 0, 3.4, '#6d4a26', 1.2); };
const CANNON = (g) => { slab(g, -26, -5.5, 30, 11, 3, '#4a5364', 2.2); slab(g, -29, -7, 7, 14, 2, '#6d7890', 1.9); ball(g, 2, 0, 9.5, '#5d687c', 2.2); ball(g, 2, 0, 3.6, '#f0b83a', 1.4); };
const FLAG = (g, col) => { g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(7, -8, 13, -5); g.quadraticCurveTo(18, -3, 22, -5); g.lineTo(18, 0); g.lineTo(22, 6); g.quadraticCurveTo(14, 8, 9, 5); g.quadraticCurveTo(4, 3, 0, 6); g.closePath(); g.fillStyle = col; g.fill(); ink(g, 1.6); };
const DUCK = (g) => { oval(g, 0, 1, 6.5, 4, '#fffdf0', 1.4); oval(g, -1.5, 0.4, 3.6, 2.4, '#e4dcc4', 0.8); ball(g, 5.4, -3, 3, '#3f9a58', 1.2); poly(g, [8, -3.4, 11.4, -2.4, 8, -1.4], '#ffae2e', 0.9); };
const FLOE = (g) => { poly(g, [-13, 2, -8, -6, 4, -7, 13, -1, 9, 6, -5, 7], '#8cc9ea', 1.4); poly(g, [-13, 0, -8, -8, 4, -9, 13, -3, 9, 3, -5, 4], '#fbfeff', 1.4); };
const REEDS = (g) => { for (const [x, h, r] of [[-7, 15, -0.18], [-2, 20, -0.05], [3, 17, 0.08], [8, 13, 0.22]]) { g.save(); g.translate(x, 9); g.rotate(r); line(g, [0, 0, 0, -h], 2.6, '#2c6b3c'); line(g, [0, 0, 0, -h], 1.3, '#7fd06a'); slab(g, -1.7, -h - 5, 3.4, 7, 1.7, '#8a5630', 1); g.restore(); } };
const BUTTERFLY = (g, c) => { for (const s of [-1, 1]) { oval(g, s * 3, -1.4, 3, 2.6, c, 0.9); oval(g, s * 2.4, 1.8, 2, 1.8, shade(c, 0.35), 0.7); } line(g, [0, -3, 0, 3], 1.5); };

const banner = (ctx, x, y, col, t, k = 1) => { line(ctx, [x, y, x, y - 26 * k], 3.4); line(ctx, [x, y, x, y - 26 * k], 1.6, '#e3c27a'); ctx.save(); ctx.translate(x, y - 20 * k); ctx.transform(k * (0.92 + sin(t * 3.4 + x) * 0.08), sin(t * 3.4 + x) * 0.13, 0, k, 0, 0); blit(ctx, sprite(`flag:${col}`, 24, (g) => FLAG(g, col))); ctx.restore(); };
const butterflies = (ctx, spots, t) => { spots.forEach(([x, y, c], i) => { ctx.save(); ctx.translate(x + sin(t * 0.7 + i * 2) * 26, y + sin(t * 1.1 + i) * 12 + sin(t * 5 + i) * 2); ctx.rotate(sin(t * 0.7 + i) * 0.5); ctx.scale(0.35 + abs(sin(t * 9 + i * 2)) * 0.75, 1.1); blit(ctx, sprite(`bfly:${c}`, 7, (g) => BUTTERFLY(g, c))); ctx.restore(); }); };

/** Rows of a crop on flat ground: colour and low strokes only, so it still reads as ground you can build on. */
function field(g, x, y, w, h, rot, base, row) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 16); g.fillStyle = base; g.fill(); g.clip();
  for (let r = -h / 2 + 5; r < h / 2; r += 10) { g.beginPath(); g.moveTo(-w / 2, r); g.lineTo(w / 2, r); g.setLineDash([5, 4]); ink(g, 3, row); }
  g.setLineDash([]); g.restore();
}
const softStroke = (g, pts, w, col) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length - 2; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); ink(g, w, col); };

// ---------- The six scenes ----------
// look: palette changes, floor: ground under the road, bank: over the basin rim, water: its surface,
// live: moving parts, over: in front of the trees, sky: above the units
export const SCENES = {
  // A village meadow: bell tower, windmill and a duck pond
  sunlit_gate: {
    flowers: 18,
    floor(g) {
      g.save(); g.rotate(-0.42); for (let i = -5; i < 17; i += 2) { g.fillStyle = 'rgba(255,255,205,0.1)'; g.fillRect(-300, i * 48, 1600, 48); } g.restore();
      field(g, 204, 420, 158, 146, 0, 'rgba(196,214,84,0.34)', 'rgba(92,140,40,0.26)');
      field(g, 758, 226, 170, 88, 0, 'rgba(226,206,96,0.32)', 'rgba(150,130,40,0.25)');
      // Footpath from the bell tower to the road
      for (const [w, c] of [[17, 'rgba(120,96,44,0.28)'], [12, 'rgba(236,212,150,0.62)']]) softStroke(g, [363, 450, 363, 480, 358, 514], w, c);
      for (const [w, c] of [[17, 'rgba(120,96,44,0.28)'], [12, 'rgba(236,212,150,0.62)']]) softStroke(g, [560, 134, 610, 96, 700, 112, 800, 124, 868, 112], w, c);
    },
    bank(g, w) { for (const a of [0.5, 0.95, 2.5, 3.6, 5.6]) at(g, w.x + cos(a) * (w.rx + 5), w.y + sin(a) * (w.ry + 4) - 5, 0.9, 0, (q) => blit(q, sprite('reeds', 26, REEDS))); },
    live(ctx, e) {
      const { t, map } = e, mill = map.trees.find(q => q.kind === 'windmill'), bell = map.trees.find(q => q.kind === 'belltower'), k = bell.r / 40;
      put(ctx, sprite('sails', 44, SAILS), mill.x, mill.y - 20 * mill.r / 40, mill.r / 40, e.rich ? t * 0.55 : 0); // low quality parks the sails
      readyGlow(ctx, bell.x, bell.y - 3 * k, 1.5 * k, '#ffd84a', e);
      at(ctx, bell.x, bell.y - 13 * k, k, e.since < 4 ? sin(e.since * 9) * 0.75 * (1 - e.since / 4) : sin(t * 1.6) * 0.07, (q) => blit(q, sprite('bell', 20, BELL)));
      if (e.since < 1.8) for (let i = 0; i < 3; i++) { const p = (e.since - i * 0.35) / 0.9; if (p > 0 && p < 1) { ctx.beginPath(); ctx.arc(bell.x, bell.y - 4, 16 + p * 70, 0, 7); ink(ctx, 4 * (1 - p) + 0.5, `rgba(255,232,120,${0.85 * (1 - p)})`); } }
      if (!e.rich) return;
      const c = map.trees.find(q => q.kind === 'cottage'); smoke(ctx, c.x + 9, c.y - 19, t, '#ffffff', 3, 0.5, 40, 0.5);
      for (let i = 0; i < 3; i++) { const a = -t * 0.13 + i * 0.24, w = map.water; ctx.save(); ctx.translate(w.x + cos(a) * w.rx * 0.74, w.y + sin(a) * w.ry * 0.7 + sin(t * 2.2 + i)); if (sin(a) < 0) ctx.scale(-1, 1); ctx.scale(i ? 0.68 : 1.05, i ? 0.68 : 1.05); blit(ctx, sprite('duck', 13, DUCK)); ctx.restore(); }
      butterflies(ctx, [[520, 330, '#ff8fb8'], [560, 420, '#ffd84a'], [330, 130, '#8fd8ff'], [180, 370, '#ffffff']], t);
    }
  },

  // Harvest time on a wide river: mill wheel, barn and three plank bridges
  amber_bridge: {
    look: { ground: ['#f5e384', '#dfc95a', '#b2b14c'], road: ['#8d5c38', '#e2bb86', '#f5ddb0'], leaf: ['#4d8a34', '#7fae3c', '#d2df62'], deco2: ['#ffffff', '#ff9a4a', '#e86a4a'], glow: '#ffe9a0' },
    flowers: 14, lilies: false,
    floor(g) {
      field(g, 200, 224, 176, 72, 0, 'rgba(244,190,60,0.5)', 'rgba(176,112,24,0.32)');
      field(g, 204, 336, 180, 66, 0, 'rgba(170,190,70,0.42)', 'rgba(96,124,36,0.28)');
      field(g, 760, 278, 140, 180, 0, 'rgba(244,190,60,0.46)', 'rgba(176,112,24,0.3)');
      field(g, 736, 467, 250, 58, 0, 'rgba(170,190,70,0.4)', 'rgba(96,124,36,0.26)');
      field(g, 775, 76, 190, 74, 0, 'rgba(244,190,60,0.4)', 'rgba(176,112,24,0.26)');
    },
    bank(g, w, rand) {
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, y = 8 + i * 23, x = w.x + s * (w.rx * Math.sqrt(max(0, 1 - ((y - w.y) / w.ry) ** 2)) + 8 + rand() * 5); at(g, x, y, 1, 0, (q) => ball(q, 0, 0, 3 + rand() * 4, '#b9ab93', 1.5)); }
      for (const [x, y] of [[386, 214], [384, 60], [578, 130], [386, 356], [570, 478], [390, 478], [574, 34], [562, 582]]) at(g, x, y - 4, 1, 0, (q) => blit(q, sprite('reeds', 26, REEDS)));
    },
    water(ctx, e, w) {
      // The current: long streaks sliding downstream
      const { t } = e, n = e.rich ? 18 : 6;
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) { const len = 16 + (i % 4) * 9, y = (i * 97 + t * (34 + (i % 3) * 13)) % (H + 90) - 60, x = w.x + sin(i * 12.9) * w.rx * 0.84 * Math.sqrt(max(0, 1 - ((y - w.y) / w.ry) ** 2)); // the river narrows towards both ends
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sin(t + i) * 4, y + len / 2, x, y + len); ink(ctx, i % 3 ? 2 : 3, i % 3 ? 'rgba(235,253,255,0.5)' : 'rgba(20,110,170,0.28)'); }
      if (e.rich) for (let i = 0; i < 5; i++) { const y = (i * 131 + t * 26) % (H + 40) - 20; ctx.save(); ctx.translate(w.x + sin(i * 5.1 + y * 0.01) * w.rx * 0.6, y); ctx.rotate(t * 0.5 + i); blit(ctx, sprite(`driftleaf:${i % 2}`, 7, (g) => { oval(g, 0, 0, 5, 2.7, i % 2 ? '#ff9a3a' : '#ffd04a', 1); line(g, [-5, 0, 5, 0], 0.8, 'rgba(120,60,10,0.6)'); })); ctx.restore(); }
    },
    live(ctx, e) {
      const { t, map } = e, m = map.trees.find(q => q.kind === 'mill'), k = m.r / 40, x = m.x - 37 * k, y = m.y + 14 * k, on = e.since < 4;
      this.turn = (this.turn || 0) + (e.t - (this.last ?? e.t)) * (on ? 4.6 : e.ready ? 0.9 : 0.35); this.last = e.t;
      readyGlow(ctx, x, y, 2.3 * k, '#ffe58a', e);
      put(ctx, sprite('millwheel', 26, WHEEL), x, y, k, -this.turn);
      if (e.rich) for (let i = 0, n = on ? 7 : 3; i < n; i++) { const p = (t * (on ? 1.5 : 0.8) + i / n) % 1; put(ctx, puff('#ffffff'), x - 8 - p * (on ? 58 : 18), y + (14 + sin(i * 2.4) * 7) * k, (0.3 + p * 0.5) * (on ? 1.3 : 0.8), 0, 0.85 * (1 - p)); }
      if (!e.rich) return;
      const b = map.trees.find(q => q.kind === 'fishhut'); smoke(ctx, b.x + 6, b.y - 24, t, '#ffffff', 2, 0.4, 36, 0.4);
      butterflies(ctx, [[250, 200, '#ff9a4a'], [710, 330, '#ffffff'], [690, 60, '#ffd84a']], t);
    }
  },

  // A mountain pass at dusk light: snow ridge, warm hut and a lake with ice floes
  frost_canyon: {
    look: { ground: ['#fbfeff', '#d9ecf9', '#aacbe8'], road: ['#3f5876', '#8ea8c2', '#bdd1e2'] },
    flowers: 10, lilies: false,
    floor(g, map, rand) {
      for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.6)' : 'rgba(120,164,206,0.16)'; g.beginPath(); g.ellipse(rand() * W, rand() * H, 40 + rand() * 60, 10 + rand() * 14, -0.12, 0, 7); g.fill(); }
      for (let i = 0; i < 9; i++) { const x = rand() * W, y = 30 + i * 66; softStroke(g, [x - 90, y, x - 40, y - 12, x, y - 2, x + 50, y + 9, x + 100, y - 4], 2.4, 'rgba(120,160,200,0.26)'); }
      // Snow-capped rock closes the pass above and below
      for (const [y, d] of [[0, 1], [H, -1]]) for (const [h, c] of [[15, '#6d8bab'], [9, '#ffffff']]) {
        g.beginPath(); g.moveTo(-10, y - d * 10);
        for (let x = -10; x <= W + 30; x += 30) g.lineTo(x, y + d * (h * (0.45 + 0.55 * abs(sin(x * 0.7 + (d > 0 ? 0 : 2))))));
        g.lineTo(W + 20, y - d * 10); g.closePath(); g.fillStyle = c; g.fill(); if (c !== '#ffffff') ink(g, 2, '#48627f');
      }
      // Sledge tracks from the hut to the pass
      for (const o of [-4, 4]) softStroke(g, [84, 484 + o, 104, 492 + o, 126, 486 + o], 2.2, 'rgba(92,128,168,0.5)');
      for (const o of [-4, 4]) softStroke(g, [300, 340 + o, 420, 312 + o, 470, 340 + o, 560, 358 + o, 690, 330 + o, 760, 318 + o, 840, 220 + o], 2.2, 'rgba(92,128,168,0.3)');
    },
    bank(g, w) {
      g.beginPath(); g.ellipse(w.x, w.y + 3, w.rx - 1, w.ry - 1, 0, 0, 7); ink(g, 9, 'rgba(240,251,255,0.75)');
      for (const [a, k] of [[0.35, 0.75], [1.05, 0.62], [5.75, 0.8], [5.1, 0.6]]) at(g, w.x + cos(a) * (w.rx + 6), w.y + sin(a) * (w.ry + 5) - 3, k, 0, (q) => { for (const [x, h, r] of [[-6, 16, 5], [6, 13, 5], [0, 23, 6]]) { poly(q, [x, 8 - h, x + r, 8, x - r, 8], '#6cc0ee', 1.8); poly(q, [x, 8 - h, x - r * 0.1, 8, x - r, 8], '#d8f4ff', 0); } });
    },
    live(ctx, e) {
      const { t, map } = e, c = map.trees.find(q => q.kind === 'cornice'), hut = map.trees.find(q => q.kind === 'hut'), k = c.r / 40, w = map.water;
      readyGlow(ctx, c.x - 4 * k, c.y - 22 * k, 2 * k, '#bff2ff', e);
      if (e.rich) put(ctx, glow('#ffc24a'), hut.x, hut.y + 14, 1.7, 0, 0.5 + sin(t * 5) * 0.07);
      if (e.since < 2.2) { const p = e.since / 2.2, s = puff('#ffffff'); for (let i = 0; i < 16; i++) { const q = min(1, max(0, p * 1.7 - (i % 4) * 0.16)), a = 2.1 + (i % 8) * 0.16; if (q > 0) put(ctx, s, c.x + cos(a) * q * 150 + sin(i * 9) * 14, c.y - 20 * k + sin(a) * q * 110 + sin(i * 5) * 8, 1.1 + q * 2.2, 0, (1 - p) * 0.95); } }
      if (!e.rich) return;
      smoke(ctx, hut.x + 16, hut.y - 34, t, '#ffffff', 4, 0.75, 46, 0.75);
      for (let i = 0; i < 4; i++) put(ctx, sprite('floe', 16, FLOE), w.x - 30 + i * 34 + sin(t * 0.25 + i * 2) * 8, w.y + [-46, 40, -34, 8][i] + sin(t * 0.8 + i) * 1.4, [0.95, 0.8, 0.65, 0.7][i], sin(t * 0.2 + i) * 0.2);
    },
    over(ctx, e) {
      if (!e.rich) return;
      // Lanterns on the pines mark the way in the dusk
      for (const q of e.map.trees) if (!q.kind) { put(ctx, glow('#ffb84a'), q.x + q.r * 0.5, q.y + 2, 1.05 + sin(e.t * 4 + q.x) * 0.08, 0, 0.8); put(ctx, sprite('lantern', 6, (g) => { slab(g, -2.6, -3, 5.2, 6.4, 1.2, '#ffd35a', 1.4); line(g, [-3, -3.4, 3, -3.4], 1.8); }), q.x + q.r * 0.5, q.y + 2); }
    },
    sky(ctx, e) {
      // Northern light, very faint, across the ridge
      const s = sprite('aurora', 50, (g) => { const lg = g.createLinearGradient(0, -50, 0, 50); lg.addColorStop(0, 'rgba(120,255,214,0)'); lg.addColorStop(0.6, 'rgba(120,255,214,0.5)'); lg.addColorStop(1, 'rgba(170,150,255,0)'); g.fillStyle = lg; g.fillRect(-50, -50, 100, 100); });
      ctx.save(); ctx.globalAlpha = 0.24 + sin(e.t * 0.6) * 0.08; ctx.drawImage(s.c, 0, -40 + sin(e.t * 0.3) * 8, W, 130); ctx.restore();
    }
  },

  // The clockmakers' square: fountain court, workshop clock and boiler house
  clockwork_plaza: {
    look: { ground: ['#f3dca6', '#dfbb7c', '#b88c56'], road: ['#54402f', '#8f7a68', '#b5a08a'] },
    flowers: 8, lilies: false,
    floor(g, map, rand) {
      const w = map.water;
      // Paving laid in rings around the fountain
      for (let r = 104, n = 0; r < 640; r += 34, n++) {
        const c = Math.round(TAU * r / 58);
        for (let i = 0; i < c; i++) { const a = (i + (n % 2) / 2) / c * TAU, v = rand(); g.beginPath(); g.ellipse(w.x, w.y, r + 15, (r + 15) * 0.86, 0, a + 1.4 / r, a + TAU / c - 1.4 / r); g.ellipse(w.x, w.y, r - 15, (r - 15) * 0.86, 0, a + TAU / c - 1.4 / r, a + 1.4 / r, true); g.closePath(); g.fillStyle = v > 0.5 ? `rgba(255,248,220,${(v - 0.5) * 0.5})` : `rgba(96,56,20,${(0.5 - v) * 0.3})`; g.fill(); ink(g, 1.4, 'rgba(96,60,26,0.2)'); }
      }
      for (const [r, wd] of [[132, 6], [236, 5]]) { g.beginPath(); g.ellipse(w.x, w.y, r, r * 0.86, 0, 0, 7); ink(g, wd + 2, 'rgba(96,60,26,0.35)'); g.beginPath(); g.ellipse(w.x, w.y, r, r * 0.86, 0, 0, 7); ink(g, wd - 1, 'rgba(246,204,110,0.75)'); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; at(g, w.x + cos(a) * 184, w.y + sin(a) * 158, 1, a, (q) => { slab(q, -9, -2.5, 18, 5, 2, '#e9b95a', 1); }); }
    },
    bank(g, w) {
      g.beginPath(); g.ellipse(w.x, w.y + 2, w.rx + 9, w.ry + 8, 0, 0, 7); ink(g, 12, '#6b4d2a'); g.beginPath(); g.ellipse(w.x, w.y + 1, w.rx + 9, w.ry + 8, 0, 0, 7); ink(g, 8, '#e9c07a'); g.beginPath(); g.ellipse(w.x, w.y, w.rx + 10, w.ry + 9, 0, 0, 7); ink(g, 2, '#fff0c4');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; at(g, w.x + cos(a) * (w.rx + 9), w.y + sin(a) * (w.ry + 8), 1, 0, (q) => { ball(q, 0, 0, 6.6, '#c98a35', 1.8); ball(q, 0, -1, 3, '#5cf2dc', 1); }); }
    },
    live(ctx, e) {
      const { t, map } = e, w = map.water, shop = map.trees.find(q => q.kind === 'workshop'), b = map.trees.find(q => q.kind === 'boiler'), k = shop.r / 40, kb = b.r / 40, on = e.since < 2.6;
      at(ctx, shop.x, shop.y + k, k, 0, (g) => { const a = t * 0.5, m = t * 3; line(g, [0, 0, cos(a) * 4.6, sin(a) * 4.6], 2); line(g, [0, 0, cos(m) * 7, sin(m) * 7], 1.4); ball(g, 0, 0, 1.4, '#d8604a', 0); });
      const gear = sprite('brassgear', 25, GEAR);
      if (e.rich || on) put(ctx, gear, shop.x - 27 * k, shop.y + 27 * k, 0.5 * k, t * 0.9);
      put(ctx, gear, b.x + 28 * kb, b.y + 24 * kb, 0.52 * kb, e.rich || on ? -t * (on ? 5 : 0.9) : 0); put(ctx, gear, b.x + 9 * kb, b.y + 32 * kb, 0.36 * kb, e.rich || on ? t * (on ? 7.2 : 1.3) + 0.2 : 0);
      readyGlow(ctx, b.x - 10 * kb, b.y + 9 * kb, 1.2 * kb, '#ff9a3a', e);
      at(ctx, b.x - 10 * kb, b.y + 9 * kb, kb, e.ready ? 0.7 + sin(t * 9) * 0.08 : -2.2 + 2.9 * (1 - e.wait), (g) => line(g, [0, 0, 0, -5.4], 1.6, '#d8302a'));
      if (on) smoke(ctx, b.x + 14 * kb, b.y - 30 * kb, t * 3.4, '#ffffff', 8, 2.1, 62, 0.95 * (1 - e.since / 2.6));
      if (!e.rich) return;
      smoke(ctx, b.x - 25 * kb, b.y - 38 * kb, t, '#ffffff', 4, 0.9, 50, 0.6); smoke(ctx, shop.x + 24 * k, shop.y - 38 * k, t + 1, '#d9ccc0', 3, 0.7, 34, 0.5);
      // Spouts throw water from the rim into the basin
      const drop = sprite('drop', 5, (g) => ball(g, 0, 0, 3.4, '#dffaff', 0));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8, x = w.x + cos(a) * (w.rx + 7), y = w.y + sin(a) * (w.ry + 6); for (let j = 0; j < 2; j++) { const p = (t * 0.9 + j * 0.5 + i * 0.13) % 1; put(ctx, drop, x - cos(a) * p * 30, y - 6 - sin(a) * p * 24 - sin(p * PI) * 15, 0.95 - p * 0.35, 0, 0.95 - p * 0.4); } }
    }
  },

  // Inside the crater: a crossing over the lava lake, basalt columns and a live volcano
  obsidian_caldera: {
    look: { ground: ['#74505f', '#523748', '#35243a'], road: ['#1f1524', '#a08078', '#c9aa9c'] },
    flowers: 8, fewDeco: true,
    floor(g, map, rand) {
      // Six-sided basalt tiles, some with light in the joints
      const s = 27;
      for (let j = 0, y = 0; y < H + s; y += s * 1.5, j++) for (let x = (j % 2) * s * 0.866; x < W + s; x += s * 1.732) { const v = rand(); ngon(g, 6, s - 1.6, PI / 6, x, y); g.fillStyle = v > 0.5 ? `rgba(196,146,160,${(v - 0.5) * 0.32})` : `rgba(14,8,22,${(0.5 - v) * 0.44})`; g.fill(); ink(g, 1.5, 'rgba(14,8,20,0.34)'); }
      for (let i = 0; i < 15; i++) {
        let x = Math.round(rand() * 20) * s * 1.732, y = Math.round(rand() * 7) * s * 3 + s; const q = [x, y]; let a = Math.floor(rand() * 6);
        for (let k = 0; k < 4; k++) { a += rand() > 0.5 ? 1 : -1; x += cos(a * PI / 3 + PI / 6) * s; y += sin(a * PI / 3 + PI / 6) * s; q.push(x, y); }
        line(g, q, 8, 'rgba(255,110,40,0.12)'); line(g, q, 3.6, 'rgba(24,8,16,0.8)'); line(g, q, 1.6, '#ff8a3a');
      }
    },
    live(ctx, e) {
      const { t, map } = e, v = map.trees.find(q => q.kind === 'volcano'), k = v.r / 40, y = v.y - 27 * k, on = e.since < 2.4;
      readyGlow(ctx, v.x, y, (on ? 5.5 : 2.6) * k, '#ff8a35', on ? { ...e, ready: true } : e);
      if (e.rich) { put(ctx, glow('#ff6a26'), v.x - 6 * k, v.y + 6 * k, 1.8 * k, 0, 0.4 + sin(t * 1.7) * 0.16); put(ctx, glow('#ff6a26'), v.x + 18 * k, v.y + 14 * k, 1.5 * k, 0, 0.4 + sin(t * 2.1 + 2) * 0.16); smoke(ctx, v.x, y, t * 0.7, '#5a4454', 4, 1.5, 34, 0.75); }
      const drop = sprite('lavadrop', 8, (g) => { ball(g, 0, 0, 5.4, '#ff7a26', 1.4); ball(g, -1, -1, 2.4, '#ffe58a', 0); });
      for (let i = 0, n = on ? 14 : e.rich ? 3 : 0; i < n; i++) { const p = (t * (on ? 1.05 : 0.45) + i * 0.37) % 1, vx = sin(i * 7.7) * (on ? 105 : 26); put(ctx, drop, v.x + vx * p, y - sin(p * PI) * (on ? 62 : 20) * k + p * (on ? 62 : 20) * k, on ? 1.15 : 0.6, 0, min(1, (1 - p) * 3)); }
    }
  },

  // The last fortress: three gates, one long wall with cannons, a wide moat, rain
  tri_bastion: {
    look: { ground: ['#b9c9d4', '#8ba2b4', '#637c96'], road: ['#3c4456', '#b7b3ac', '#dad6cc'] },
    flowers: 5, lilies: false, fewDeco: true,
    floor(g, map, rand) {
      for (let j = 0, y = 0; y < H; y += 44, j++) for (let x = -(j % 2) * 44; x < W; x += 88) { const v = rand(); g.beginPath(); g.roundRect(x + 1.5, y + 1.5, 85, 41, 4); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * 0.26})` : `rgba(24,34,58,${(0.5 - v) * 0.26})`; g.fill(); ink(g, 1.6, 'rgba(30,42,66,0.17)'); if (v > 0.86) line(g, [x + 20, y + 4, x + 32, y + 20, x + 27, y + 38], 1.3, 'rgba(30,42,66,0.3)'); }
      // The inner yard is paved in warm sandstone, laid in a ring round the high ground
      g.save(); g.beginPath(); g.ellipse(640, 306, 292, 158, 0, 0, 7); g.clip(); g.fillStyle = '#d3c19b'; g.fillRect(340, 140, 600, 340);
      for (let j = 0, y = 146; y < 470; y += 27, j++) for (let x = 330 - (j % 2) * 26; x < 940; x += 52) { const v = rand(); g.beginPath(); g.roundRect(x + 1, y + 1, 50, 25, 3); g.fillStyle = v > 0.5 ? `rgba(255,248,222,${(v - 0.5) * 0.5})` : `rgba(96,76,50,${(0.5 - v) * 0.28})`; g.fill(); ink(g, 1.3, 'rgba(92,72,46,0.24)'); }
      g.restore();
      for (const [w, c] of [[11, '#56657a'], [7, '#c4cfd9'], [2, '#eef4f8']]) { g.beginPath(); g.ellipse(640, 306, 292, 158, 0, 0, 7); ink(g, w, c); }
      // Moss in the wet corners
      for (let i = 0; i < 16; i++) { const x = rand() * W * 0.94, y = i % 2 ? 24 + rand() * 80 : 420 + rand() * 60; g.fillStyle = 'rgba(92,146,84,0.24)'; g.beginPath(); for (let k = 0; k < 4; k++) g.ellipse(x + (rand() - 0.5) * 46, y + (rand() - 0.5) * 18, 12 + rand() * 16, 5 + rand() * 7, 0, 0, 7); g.fill(); }
      // The order's compass set flat into the yard
      at(g, 772, 352, 1, 0, (q) => { q.globalAlpha = 0.72; for (const r of [66, 50]) { q.beginPath(); q.arc(0, 0, r, 0, 7); ink(q, 4, '#b98236'); } star(q, 8, 47, 18, PI / 8); q.fillStyle = '#e9b84e'; q.fill(); star(q, 4, 47, 12); q.fillStyle = '#4d6a9c'; q.fill(); });
    },
    puddles: [[170, 104, 30, 9], [330, 252, 26, 8], [160, 340, 34, 9], [340, 396, 24, 8], [640, 140, 32, 9], [800, 444, 30, 8], [500, 88, 34, 9]],
    bank(g, w) {
      for (const p of this.puddles) { g.beginPath(); g.ellipse(p[0], p[1], p[2], p[3], -0.06, 0, 7); g.fillStyle = 'rgba(206,232,250,0.5)'; g.fill(); ink(g, 1.4, 'rgba(60,84,116,0.4)'); }
      g.beginPath(); g.ellipse(w.x, w.y + 1, w.rx + 9, w.ry + 9, 0, 0, 7); ink(g, 15, '#3f4d62'); g.beginPath(); g.ellipse(w.x, w.y, w.rx + 9, w.ry + 9, 0, 0, 7); ink(g, 11, '#a3b2c0');
      for (let a = PI * 1.06; a < PI * 1.86; a += 0.055) line(g, [w.x + cos(a) * (w.rx + 4), w.y + sin(a) * (w.ry + 4), w.x + cos(a) * (w.rx + 14), w.y + sin(a) * (w.ry + 14)], 1.5, 'rgba(40,52,72,0.55)');
    },
    water(ctx, e, w) {
      const n = e.rich ? 11 : 0; ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) { const x = 210 + (i * 173 + e.t * 9) % 760, y = 505 + (i * 41) % 92 + sin(e.t * 0.9 + i) * 2; ctx.beginPath(); ctx.moveTo(x - 17, y); ctx.quadraticCurveTo(x - 8, y - 4, x, y); ctx.quadraticCurveTo(x + 8, y + 4, x + 17, y); ink(ctx, 2.2, 'rgba(228,248,255,0.42)'); }
    },
    live(ctx, e) {
      const { t, map } = e, gun = sprite('wallgun', 32, CANNON), seen = {};
      map.trees.forEach((q) => {
        const k = q.r / 40;
        const i = seen[q.kind] = (seen[q.kind] ?? -1) + 1;
        if (q.kind === 'bastion') {
          const dt = e.since - i * 0.12, kick = dt > 0 && dt < 0.5 ? (1 - dt / 0.5) : 0;
          readyGlow(ctx, q.x, q.y - 12 * k, 1.9 * k, '#ffc24a', e);
          put(ctx, gun, q.x + (2 + kick * 9) * k, q.y - 13 * k, k * 1.05, [0.42, -0.3, 0.12][i % 3]);
          if (kick > 0) { put(ctx, glow('#ffd98a'), q.x - 34 * k, q.y - 18 * k, 2.6 * kick + 0.4, 0, kick); put(ctx, puff('#ffffff'), q.x - (40 + (1 - kick) * 22) * k, q.y - 18 * k, 1 + (1 - kick) * 1.6, 0, kick); }
          if (e.rich) banner(ctx, q.x + 21 * k, q.y - 12 * k, i % 2 ? '#e8b53a' : '#d8483a', t, k);
        } else if (q.kind === 'brazier') {
          if (e.rich) put(ctx, glow('#ff9a3a'), q.x, q.y - 14 * k, 2.1 * k + sin(t * 9 + i) * 0.12, 0, 0.75);
          const f = sprite('flame', 14, (g) => { for (const [s, c] of [[1, '#ff6a26'], [0.62, '#ffd84a']]) { g.beginPath(); g.moveTo(0, -12 * s + 1); g.quadraticCurveTo(9 * s, -1, 6 * s, 5); g.quadraticCurveTo(0, 11 * s, -6 * s, 5); g.quadraticCurveTo(-8 * s, -2, -2 * s, -4 * s); g.closePath(); g.fillStyle = c; g.fill(); if (s === 1) ink(g, 1.4, '#a8341a'); } });
          ctx.save(); ctx.translate(q.x, q.y - 14 * k); ctx.scale(k * 1.5 * (1 + sin(t * 11 + i) * 0.08), k * 1.5 * (1 + sin(t * 8 + i * 2) * 0.14)); blit(ctx, f); ctx.restore();
        } else if (q.kind === 'keep' && e.rich) banner(ctx, q.x, q.y - 9 * k, '#d8483a', t, k * 1.1);
      });
      if (!e.rich) return;
      this.puddles.forEach((p, i) => { const q = (t * 1.1 + i * 0.37) % 1; ctx.beginPath(); ctx.ellipse(p[0] + sin(i * 5 + Math.floor(t * 1.1 + i * 0.37) * 3) * p[2] * 0.5, p[1], 2 + q * 11, 1 + q * 3.6, 0, 0, 7); ink(ctx, 1.5, `rgba(255,255,255,${0.8 * (1 - q)})`); });
    }
  }
};

/** Paints a landmark with its shadow into the baked ground. */
export function paintLandmark(g, tr) {
  const fn = PAINT[tr.kind];
  if (!fn || tr.kind === 'part') return;
  const k = tr.r / 40;
  g.save(); g.translate(tr.x, tr.y);
  g.fillStyle = 'rgba(12,22,36,0.3)'; g.beginPath(); g.ellipse(10 * k, 30 * k, 44 * k, 17 * k, 0, 0, 7); g.fill();
  g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round'; fn(g); g.restore();
}

/** Every landmark kind that can be painted; the map test checks the data against this list. */
export const LANDMARKS = Object.keys(PAINT);
