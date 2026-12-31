// The animals: faces, bodies and tails, painted flat with an ink edge.
// Everything is drawn upright and looking a little to the right; TowerArt mirrors it for the other side.

import { ink, shade, alpha, OUTLINE } from './SpriteKit.js';

const TAU = Math.PI * 2;
export const CREAM = '#fff3d6', WHITE = '#ffffff', GOLD = '#ffcf3f', STEEL = '#b9c6d3', DARK = '#3b4656', NOSE = '#2a1f26', ORANGE = '#ff9d2e';

// ---------- Brushes ----------
const paths = new Map();
/** SVG path text to a reusable path. */
export function P(d) {
  let p = paths.get(d);
  if (!p) { p = new Path2D(d); paths.set(d, p); }
  return p;
}
export function E(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; }
export function R(x, y, w, h, r = 1.5) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }
export function starPath(n, outer, inner, x = 0, y = 0, rot = -Math.PI / 2) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n + rot, r = i % 2 ? inner : outer; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
  p.closePath();
  return p;
}
const shadows = new Map();
/** The shaded side of a paint: deeper and a little warmer, so yellow turns amber and not khaki. */
function under(hex) {
  let v = shadows.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    v = r > b + 40 ? g > 165 ? [r * 0.92, g * 0.79, b * 0.68] : [r * 0.8, g * 0.68, b * 0.62] : [r * 0.7, g * 0.74, b * 0.84];
    v = `rgb(${v.map(Math.round).join(',')})`;
    shadows.set(hex, v);
  }
  return v;
}
/** Flat paint, a darker lower right edge, a light upper left edge, ink around it. */
export function paint(g, path, color, line = 1.7, rim = 1) {
  const p = typeof path === 'string' ? P(path) : path;
  g.fillStyle = color; g.fill(p);
  if (rim && color[0] === '#') {
    g.save(); g.clip(p);
    g.translate(-1.4 * rim, -1.8 * rim); g.lineWidth = 4.2 * rim; g.strokeStyle = under(color); g.stroke(p);
    g.translate(2.7 * rim, 3.4 * rim); g.lineWidth = 2 * rim; g.strokeStyle = 'rgba(255,255,255,0.4)'; g.stroke(p);
    g.restore();
  }
  if (line) { g.lineWidth = line; g.strokeStyle = OUTLINE; g.stroke(p); }
}
/** Paint without ink, for markings. */
export const mark = (g, path, color) => { g.fillStyle = color; g.fill(typeof path === 'string' ? P(path) : path); };
export function line(g, d, color = OUTLINE, w = 1.4) { g.strokeStyle = color; g.lineWidth = w; g.stroke(typeof d === 'string' ? P(d) : d); }
/** A painted stroke with an ink edge. */
export function cord(g, d, color, w = 3) { line(g, d, OUTLINE, w + 2.6); line(g, d, color, w); }
export function both(g, fn) { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); fn(s); g.restore(); } }

function eyes(g, c, { x = 4.4, y = -1, rx = 3.1, ry = 3.9, iris = NOSE, white = WHITE, mood = 0.08 }) {
  const glow = c.top >= 5 ? c.suit : null;
  for (const s of [-1, 1]) {
    mark(g, E(s * x, y, rx, ry), white); line(g, E(s * x, y, rx, ry), OUTLINE, 1.2);
    const px = s * x + 0.55, big = Math.min(rx, ry) * 0.68;
    if (glow || iris !== NOSE) { mark(g, E(px, y + 0.4, big * 1.18), glow || iris); mark(g, E(px, y + 0.4, big * 0.66), NOSE); } else mark(g, E(px, y + 0.4, big), NOSE);
    mark(g, E(px - 0.8, y - 0.9, big * 0.36), WHITE);
    // Brow: flat when calm, slanted once the animal means business
    const slant = mood + (c.top >= 3 ? 0.22 : 0);
    g.strokeStyle = OUTLINE; g.lineWidth = 1.9;
    g.beginPath(); g.moveTo(s * (x + rx), y - ry - 0.5); g.lineTo(s * (x - rx * 0.85), y - ry - 0.5 + slant * 7); g.stroke();
  }
}
const nose = (g, y, rx = 2.2, ry = 1.6, color = NOSE) => { mark(g, E(0, y, rx, ry), color); mark(g, E(-0.7, y - 0.6, rx * 0.35, ry * 0.3), 'rgba(255,255,255,0.7)'); };
const smile = (g, y, w = 2.6) => line(g, `M${-w},${y} Q${-w / 2},${y + 1.9} 0,${y} Q${w / 2},${y + 1.9} ${w},${y}`, OUTLINE, 1.25);
const muzzle = (g, y, rx, ry, color) => mark(g, E(0, y, rx, ry), color);

// ---------- Faces ----------
// eye: where lids close when blinking. hat: [brim height, half width] on this skull.
export const FACES = {
  fox: {
    fur: '#f0702b', soft: CREAM, eye: { x: 4.6, y: -0.8 }, hat: [-6.2, 8],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-11,-2 Q-14.5,-14 -11.5,-20 Q-4,-15 -1.5,-8Z', f.fur); mark(g, 'M-9,-6 Q-11,-12 -10.4,-15.5 Q-6.5,-12 -4.6,-8Z', CREAM); mark(g, 'M-12.7,-14 L-11.5,-19.3 Q-9.5,-18 -7.8,-15.800Z', '#4a2a26'); });
      paint(g, 'M0,10.5 C-3,10 -7,7.5 -14,4 C-13,-5 -8,-10 0,-10 C8,-10 13,-5 14,4 C7,7.5 3,10 0,10.500Z', f.fur);
      mark(g, 'M0,9.7 C-3,9 -7,6.8 -12.8,3.8 C-9,1.5 -3,1 0,5 C3,1 9,1.5 12.8,3.8 C7,6.8 3,9 0,9.700Z', CREAM);
      eyes(g, c, f.eye); nose(g, 7.6, 2.3, 1.8);
    }
  },
  wolf: {
    fur: '#8794a6', soft: '#eef2f6', eye: { x: 4.5, y: -0.6, iris: '#4aa3df', mood: 0.34, ry: 3.4 }, hat: [-6, 8.5],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-11,-2 L-12,-19 Q-5,-14 -2,-8Z', f.fur); mark(g, 'M-9,-6 L-10.2,-14.5 Q-6.5,-12 -4.6,-8Z', '#d7a8a4'); });
      paint(g, 'M0,11.5 C-3,11 -5,9.5 -7,9 L-9,11 L-10.5,7 L-14.5,7.5 L-12.5,3 C-13,-5 -8,-10 0,-10 C8,-10 13,-5 12.5,3 L14.500,7.5 L10.500,7 L9,11 L7,9 C5,9.5 3,11 0,11.500Z', f.fur);
      mark(g, 'M0,10.5 C-4,10 -6,8 -10.5,5.5 C-8,1.5 -3,2 0,4 C3,2 8,1.5 10.5,5.5 C6,8 4,10 0,10.500Z', f.soft);
      mark(g, 'M0,-9.5 L-2.2,-3 L0,1 L2.200,-3Z', '#5a6678');
      eyes(g, c, f.eye); nose(g, 6, 2.6, 1.9); smile(g, 8.2, 2.4);
    }
  },
  bear: {
    fur: '#9a5f36', soft: '#e9c08e', eye: { x: 4.3, y: -2, rx: 2.6, ry: 3.2 }, hat: [-7, 9.5],
    draw(g, c, f) {
      both(g, () => { paint(g, E(-9, -8.5, 4.7), f.fur); mark(g, E(-9, -8.3, 2.5), f.soft); });
      paint(g, E(0, 0, 12.5, 11), f.fur);
      paint(g, E(0, 4.8, 6.6, 5), f.soft, 1.2); nose(g, 2.7, 3, 2.1); smile(g, 6, 2.6);
      eyes(g, c, f.eye);
    }
  },
  penguin: {
    fur: '#2b3f63', soft: WHITE, eye: { x: 4, y: -1.5, rx: 2.8, ry: 3.5 }, hat: [-6.5, 8.5],
    draw(g, c, f) {
      paint(g, E(0, 0, 11.5, 11), f.fur);
      mark(g, 'M0,-3.5 C-2,-8.5 -9.5,-7.5 -9.3,-0.5 C-9.2,6 -4,9.5 0,9.5 C4,9.5 9.2,6 9.3,-0.5 C9.500,-7.5 2,-8.5 0,-3.500Z', WHITE);
      both(g, () => mark(g, E(-7, 3.8, 1.9, 1.2), '#ffb3b0'));
      eyes(g, c, f.eye);
      paint(g, 'M-4.2,3 Q0,0.8 4.6,3 Q2.500,7.8 0.6,8.2 Q-2.3,7.5 -4.2,3Z', ORANGE, 1.3);
    }
  },
  beaver: {
    fur: '#a0632f', soft: '#e4b27a', eye: { x: 4.3, y: -2.1, rx: 2.9, ry: 3.5 }, hat: [-8.2, 9.5],
    draw(g, c, f) {
      both(g, () => { paint(g, E(-10, -6.5, 3.4), f.fur); mark(g, E(-10, -6.5, 1.6), '#6d3f22'); });
      paint(g, 'M0,-10.5 C8,-10.5 11.5,-5 12.5,2 C13.500,8 7,10 0,10 C-7,10 -13.5,8 -12.5,2 C-11.5,-5 -8,-10.5 0,-10.500Z', f.fur);
      paint(g, R(-3.2, 6.5, 3.2, 6.2, 1), WHITE, 1.2, 0); paint(g, R(0, 6.5, 3.2, 6.2, 1), WHITE, 1.2, 0);
      both(g, () => paint(g, E(-3.7, 4.5, 4.6, 3.6), f.soft, 1.1));
      nose(g, 1.4, 3.4, 2.3); eyes(g, c, f.eye);
    }
  },
  frog: {
    fur: '#62c93f', soft: '#e6f7a6', eye: { x: 6.6, y: -7.5, rx: 4, ry: 4.2, iris: '#ff6a2b', mood: 0.05 }, hat: [-6.5, 5.5],
    draw(g, c, f) {
      both(g, () => paint(g, E(-6.6, -7.2, 5.5), f.fur));
      paint(g, 'M0,-7 C8,-7 13.5,-3 13.5,2.5 C13.500,8 7,10 0,10 C-7,10 -13.5,8 -13.5,2.5 C-13.5,-3 -8,-7 0,-7Z', f.fur);
      mark(g, 'M-12.4,4 Q0,7.5 12.4,4 C11,8 6,9.3 0,9.3 C-6,9.3 -11,8 -12.4,4Z', f.soft);
      line(g, 'M-10.5,2.2 Q-5,6.6 0,6.3 Q6,6.6 11,1.5', OUTLINE, 1.5);
      both(g, () => mark(g, E(-1.6, -1.2, 0.8, 0.6), '#2f6b22'));
      eyes(g, c, f.eye);
    }
  },
  lion: {
    fur: '#f6b845', soft: '#fff0c8', eye: { x: 4.2, y: -1.5, rx: 2.8, ry: 3.4 }, hat: [-7.5, 8],
    draw(g, c, f) {
      const mane = c.top >= 5 ? '#e0622a' : '#b4511f';
      paint(g, starPath(13, 18.5, 14, 0, 0.5), mane); mark(g, starPath(13, 14, 11, 0, 0.5, 0.1), shade(mane, 0.2));
      both(g, () => paint(g, E(-8, -8, 3.5), f.fur, 1.4));
      paint(g, E(0, 0.5, 10.5, 9.8), f.fur);
      both(g, () => mark(g, E(-2.6, 5, 3.6, 3), f.soft));
      mark(g, 'M-1.8,-5 L1.800,-5 L2.400,2 L-2.4,2Z', shade(f.fur, 0.25));
      mark(g, 'M-3,1.8 L3,1.8 L0,4.700Z', '#a2473a'); smile(g, 5.4, 3); eyes(g, c, f.eye);
    }
  },
  owl: {
    fur: '#8f6540', soft: '#f3ddb4', eye: { x: 5.3, y: -1, rx: 4.6, ry: 4.7, iris: '#ffc42e', mood: 0.28 }, hat: [-7, 8.5],
    draw(g, c, f) {
      both(g, () => paint(g, 'M-4,-8 Q-9,-10 -13.5,-17 Q-14.5,-8 -11,-3Z', shade(f.fur, -0.15)));
      paint(g, E(0, 0, 12.5, 11), f.fur);
      both(g, () => mark(g, E(-5.4, 0, 6.4, 7.2), f.soft));
      mark(g, 'M0,-9.5 L-3.5,-7 L0,-0.5 L3.500,-7Z', shade(f.fur, -0.2));
      eyes(g, c, f.eye); paint(g, 'M-2.3,2 Q0,0.6 2.3,2 L0,7.500Z', ORANGE, 1.3);
    }
  },
  lizard: {
    fur: '#ee4a2a', soft: '#ffd75a', eye: { x: 6, y: -4, rx: 3.3, ry: 3.7, iris: '#ffd23a', mood: 0.3 }, hat: [-7.5, 6.5],
    draw(g, c, f) {
      // Frills of flame behind the cheeks
      both(g, () => { paint(g, 'M-8,4 L-17,4 L-13.5,0 L-18.5,-5 L-12.5,-5.5 L-13,-11.5 L-6,-7Z', ORANGE); });
      paint(g, 'M0,-9.5 C6,-9.5 10.5,-6 11,-1 C11.500,4 8,10.5 0,10.5 C-8,10.5 -11.5,4 -11,-1 C-10.5,-6 -6,-9.5 0,-9.500Z', f.fur);
      mark(g, 'M-9,5 Q0,8.5 9,5 Q6,9.8 0,9.8 Q-6,9.8 -9,5Z', f.soft);
      line(g, 'M-8.5,3.8 Q0,8 8.8,3', OUTLINE, 1.4);
      both(g, () => mark(g, E(-1.7, 1.2, 0.8, 0.7), '#7d1d10'));
      mark(g, E(0, -6, 1.6, 2.2), f.soft); mark(g, E(-3.6, -8, 1.1), f.soft); mark(g, E(3.6, -8, 1.1), f.soft);
      eyes(g, c, f.eye);
    }
  },
  sheep: {
    fur: '#5b4a55', soft: '#fffaf0', eye: { x: 3.7, y: -0.5, rx: 2.7, ry: 3.4 }, hat: [-9, 7],
    draw(g, c, f) {
      const wool = c.wool || f.soft;
      both(g, () => paint(g, 'M-7,-1 Q-13,-4 -16.5,0.5 Q-13,5 -7,3Z', f.fur));
      paint(g, 'M0,-5 C6,-5 7.5,-2 7.3,3 C7,8.5 4,11 0,11 C-4,11 -7,8.5 -7.3,3 C-7.5,-2 -6,-5 0,-5Z', f.fur);
      line(g, 'M-1.5,7.2 L0,8.6 L1.500,7.2', '#ffb9b4', 1.4);
      eyes(g, c, f.eye);
      const puff = new Path2D(); for (const [x, y, r] of [[-7.5, -6, 4.8], [7.5, -6, 4.8], [-3.5, -10, 5.2], [3.7, -10, 5.2], [0, -5.5, 4.6]]) { puff.moveTo(x + r, y); puff.arc(x, y, r, 0, TAU); }
      line(g, puff, OUTLINE, 3.4); mark(g, puff, wool); mark(g, E(-4, -11.5, 2.6, 1.6), '#ffffff');
    }
  },
  pig: {
    fur: '#ff9fae', soft: '#ffc9d0', eye: { x: 4.7, y: -2.2, rx: 2.9, ry: 3.6, mood: 0.02 }, hat: [-8.5, 9],
    draw(g, c, f) {
      both(g, () => paint(g, 'M-4,-8 Q-9,-15 -14,-12.5 Q-13.5,-5 -8.5,-3Z', '#f2798e'));
      paint(g, E(0, 0.5, 12, 10.8), f.fur);
      both(g, () => mark(g, E(-8.5, 3.5, 2.2, 1.5), '#ff7d92'));
      paint(g, E(0, 3.6, 5.2, 3.8), '#ff7f95', 1.3); both(g, () => mark(g, E(-1.9, 3.6, 1, 1.5), '#8d2f45')); smile(g, 8, 2.6);
      eyes(g, c, f.eye);
    }
  },
  cat: {
    fur: '#34303f', soft: '#57506a', eye: { x: 4.7, y: -0.8, rx: 3.4, ry: 3.5, iris: '#1d1a26', white: '#b8f04a', mood: 0.4 }, hat: [-5.5, 9],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-11.5,0 L-11.5,-17 L-1.5,-9Z', f.fur); mark(g, 'M-9.5,-5 L-9.7,-12.5 L-4.5,-8.200Z', '#e58aa0'); });
      paint(g, 'M0,-10 C7.500,-10 12.5,-5 12.5,1 C12.500,7.5 7,10 0,10 C-7,10 -12.5,7.5 -12.5,1 C-12.5,-5 -7.5,-10 0,-10Z', f.fur);
      both(g, () => { line(g, 'M-8,4.5 L-15.5,3 M-8,6 L-15,7.5', '#d9d3e6', 0.9); });
      eyes(g, c, f.eye); mark(g, 'M-1.7,4 L1.700,4 L0,5.900Z', '#ff8fa3'); line(g, 'M-2.6,7.8 Q-1.3,8.6 0,6.6 Q1.300,8.6 2.6,7.8', '#d9d3e6', 1);
    }
  },
  dog: {
    fur: '#fff8ec', soft: '#b06a36', eye: { x: 4.3, y: -1.8, rx: 2.8, ry: 3.5, mood: 0.02 }, hat: [-7, 8.5],
    draw(g, c, f) {
      paint(g, E(0, 0, 11.5, 10.5), f.fur);
      g.save(); g.clip(E(0, 0, 11, 10)); mark(g, E(6.5, -3, 6.5, 7.5), f.soft); g.restore();
      both(g, () => paint(g, 'M-7,-8.5 Q-14,-10 -15.5,-1 Q-16,7 -12,7.5 Q-8.5,5 -8.5,-2Z', f.soft));
      both(g, () => mark(g, E(-2.3, 4.8, 3.2, 2.7), WHITE));
      eyes(g, c, f.eye); nose(g, 2.7, 2.7, 1.9); smile(g, 5.3, 2.8);
      paint(g, 'M-1.6,7 L1.900,7 Q2.300,11 0.2,11 Q-2,11 -1.6,7Z', '#ff7d8a', 1);
    }
  },
  rabbit: {
    fur: '#f1ecf5', soft: '#ffc2cc', eye: { x: 4.2, y: -1, rx: 2.8, ry: 3.8, iris: '#7a4fc9' }, hat: [-6, 9],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-3.5,-7 C-9,-13 -12,-25 -8,-27 C-3,-27.5 -1,-16 -1.2,-8Z', f.fur); mark(g, 'M-4,-11 C-7,-16 -8.5,-23 -7,-24 C-4.5,-23 -3.2,-17 -3,-11Z', f.soft); });
      paint(g, 'M0,-9.5 C7,-9.5 11,-5 11,1 C11,7.5 6,9.5 0,9.5 C-6,9.5 -11,7.5 -11,1 C-11,-5 -7,-9.5 0,-9.500Z', f.fur);
      both(g, () => { mark(g, E(-7.2, 4, 2.1, 1.4), f.soft); line(g, 'M-6.5,5 L-13.5,4 M-6.5,6.3 L-13,8', '#8a8196', 0.8); });
      paint(g, R(-2, 6.3, 4, 4.3, 0.8), WHITE, 1, 0); line(g, 'M0,6.5 L0,10.3', OUTLINE, 0.8);
      mark(g, 'M-1.9,3.3 L1.900,3.3 L0,5.500Z', '#ff7f95'); smile(g, 5.6, 2.4); eyes(g, c, f.eye);
    }
  },
  deer: {
    fur: '#c58148', soft: '#ffe6c2', eye: { x: 5, y: -1.5, rx: 2.8, ry: 3.7 }, hat: [-6, 6.5],
    draw(g, c, f) {
      const big = 1 + Math.min(5, c.top) * 0.05, horn = c.top >= 5 ? GOLD : '#efd9b0';
      both(g, () => { g.save(); g.translate(-3.5, -7); g.scale(big, big); cord(g, 'M0,0 C-2,-6 -8,-7 -8.5,-14 M-3.5,-5 C-1.5,-8 -2.5,-11 -1.5,-13 M-7,-8.5 C-11,-8.5 -13,-10 -13.5,-13', horn, 2.3); g.restore(); });
      both(g, () => { paint(g, 'M-6,-4 Q-12,-9 -17,-5.5 Q-13,0 -7,0Z', f.fur); mark(g, 'M-8,-3.5 Q-12,-6 -14.5,-4.7 Q-11.5,-1.7 -8,-1.500Z', '#f3b6a2'); });
      paint(g, 'M0,-9.5 C6,-9.5 9.5,-5 9,0 C8.500,4 6,10.5 0,10.5 C-6,10.5 -8.5,4 -9,0 C-9.5,-5 -6,-9.5 0,-9.500Z', f.fur);
      mark(g, 'M0,2.5 C4,2.5 5.5,5 5,7 C4,9.7 2,10 0,10 C-2,10 -4,9.7 -5,7 C-5.5,5 -4,2.5 0,2.500Z', f.soft);
      mark(g, E(-1.5, -6.5, 0.9), f.soft); mark(g, E(1.7, -7.2, 0.9), f.soft);
      eyes(g, c, f.eye); nose(g, 5.7, 2.7, 2); 
    }
  },
  badger: {
    fur: '#fbf7ee', soft: '#2d2b36', eye: { x: 5, y: 0, rx: 2.7, ry: 3.2, mood: 0.3 }, hat: [-7.8, 8.5],
    draw(g, c, f) {
      both(g, () => { paint(g, E(-9.5, -7, 3.6), f.soft, 1.5); mark(g, E(-9.5, -6.8, 1.5), WHITE); });
      const skull = 'M0,-10 C7,-10 12.5,-5 12.5,1 C11,7 4,11 0,11 C-4,11 -11,7 -12.5,1 C-12.5,-5 -7,-10 0,-10Z';
      paint(g, skull, f.fur);
      g.save(); g.clip(P(skull)); both(g, () => mark(g, 'M-3,-12 C-1.5,-5 -1.7,4 -2.8,9 C-6,7 -8.7,3 -8.7,-1 C-8.7,-5 -8,-9 -7.5,-12Z', f.soft)); g.restore(); line(g, skull, OUTLINE, 1.7);
      eyes(g, c, f.eye); nose(g, 8.3, 2.7, 2);
    }
  },
  tortoise: {
    fur: '#a5cc5c', soft: '#dff0a4', eye: { x: 4.2, y: -1.5, rx: 3, ry: 3.7, mood: -0.1 }, hat: [-6.5, 7.5],
    draw(g, c, f) {
      paint(g, 'M0,-10 C6.500,-10 10,-6 10,0 C10,7 6,10.5 0,10.5 C-6,10.5 -10,7 -10,0 C-10,-6 -6.5,-10 0,-10Z', f.fur);
      mark(g, 'M-8.7,4 Q0,7 8.7,4 Q6,9.8 0,9.8 Q-6,9.8 -8.7,4Z', f.soft);
      line(g, 'M-6,4.5 Q0,7.5 6.2,4', OUTLINE, 1.4); both(g, () => mark(g, E(-1.3, 1.8, 0.7), '#4f6b25'));
      mark(g, E(-3.5, -7.3, 1.6, 1.1), shade(f.fur, -0.18)); mark(g, E(3, -7.6, 1.9, 1.1), shade(f.fur, -0.18));
      eyes(g, c, f.eye);
      // Bushy white brows: the oldest of the crew
      both(g, () => paint(g, 'M-8.5,-5.5 Q-5,-9 -1.2,-5.8 Q-4.5,-5.2 -8.5,-5.500Z', WHITE, 1, 0));
    }
  },
  rooster: {
    fur: '#fff6e2', soft: '#ffd06a', eye: { x: 4.3, y: -1.5, rx: 2.8, ry: 3.5, mood: 0.22 }, hat: [-7, 6],
    draw(g, c, f) {
      const comb = c.top >= 5 ? ORANGE : '#e23b36';
      paint(g, 'M-6,-6 C-10,-10 -9,-15 -6,-15 C-4.5,-15 -3.5,-13.5 -3,-12 C-3.5,-17 -1,-19.5 1,-19 C3,-18.5 3.5,-16 3,-13 C5,-16 8.5,-15.5 8.5,-12.5 C8.500,-9.5 6.5,-7 5,-6Z', comb);
      paint(g, 'M0,-9.5 C6.500,-9.5 9.5,-5 9.5,0 C9.500,5 11,8 12,11 L7,9.5 L4.500,12.5 L0,10 L-4.5,12.5 L-7,9.5 L-12,11 C-11,8 -9.5,5 -9.5,0 C-9.5,-5 -6.5,-9.5 0,-9.500Z', f.fur);
      eyes(g, c, f.eye);
      both(g, () => paint(g, 'M-0.5,6 C-4,6.5 -4.5,12.5 -2,13 C0,13 0,9 -0.2,6Z', comb, 1.2));
      paint(g, 'M-3.7,2 Q0,-0.5 4,2 L0.500,8Z', '#ffb11f', 1.3);
    }
  },
  rhino: {
    fur: '#8c9bb0', soft: '#c3cedb', eye: { x: 6.3, y: -3, rx: 2.5, ry: 2.9, mood: 0.34 }, hat: [-8, 8],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-6,-8 Q-12,-17 -13.5,-13 Q-14,-6 -9,-4.500Z', f.fur); mark(g, 'M-8,-8 Q-11.5,-13 -12,-11.5 Q-12,-7.5 -9.5,-6Z', '#d99aa0'); });
      paint(g, 'M0,-10 C6,-10 10,-7 10.5,-2 C13,2 13,10 7,11.5 C3,12.3 -3,12.3 -7,11.5 C-13,10 -13,2 -10.5,-2 C-10,-7 -6,-10 0,-10Z', f.fur);
      mark(g, 'M-10.5,5 C-6,3 6,3 10.5,5 C11,9 8.5,10.5 6.5,10.8 C3,11.5 -3,11.5 -6.5,10.8 C-8.5,10.5 -11,9 -10.5,5Z', f.soft);
      both(g, () => mark(g, E(-6, 6.5, 1.2, 0.9), '#4b5668')); line(g, 'M-5,9.3 Q0,10.8 5.5,9', OUTLINE, 1.3);
      eyes(g, c, f.eye);
      const h = 1 + c.top * 0.05, tip = c.top >= 5 ? GOLD : '#fff0d0';
      paint(g, `M-4.5,5.5 Q-3,-4 ${1.5 * h},${-13 * h} Q4.200,-3 4.5,5.5 Q0,7.5 -4.5,5.500Z`, tip, 1.6); line(g, 'M-3.3,2.2 Q0,3.7 3.7,2.2', alpha('#7a5a2a', 0.6), 1);
    }
  },
  hedgehog: {
    fur: '#ffe0b0', soft: '#7a4a2c', eye: { x: 4, y: -0.5, rx: 2.6, ry: 3.4 }, hat: [-6, 7],
    draw(g, c, f) {
      const q = c.quill || f.soft;
      paint(g, starPath(15, 19 + c.top * 0.5, 12.5, 0, -2), q); mark(g, starPath(13, 14.5, 10, 0, -2, 0.2), shade(q, 0.25));
      both(g, () => { paint(g, E(-8, -5, 3.2), f.fur, 1.4); mark(g, E(-8, -5, 1.5), '#e59a80'); });
      paint(g, 'M0,-7 C2,-9 6,-8 8,-4.5 C10.500,0 9,6 3.5,8.5 Q0,10.5 -3.5,8.5 C-9,6 -10.5,0 -8,-4.5 C-6,-8 -2,-9 0,-7Z', f.fur);
      both(g, () => mark(g, E(-6, 4.3, 1.8, 1.2), '#ffab95'));
      eyes(g, c, f.eye); nose(g, 5.2, 2.5, 2.1); smile(g, 7.2, 1.9);
    }
  },
  otter: {
    fur: '#8a5a3a', soft: '#f5dcb8', eye: { x: 4.5, y: -2, rx: 2.9, ry: 3.5, mood: 0.02 }, hat: [-8.5, 9],
    draw(g, c, f) {
      both(g, () => paint(g, E(-10.5, -4.5, 2.9), f.fur, 1.5));
      paint(g, 'M0,-10 C8,-10 11.5,-5.5 12,0.5 C12.500,7.5 7,10.5 0,10.5 C-7,10.5 -12.5,7.5 -12,0.5 C-11.5,-5.5 -8,-10 0,-10Z', f.fur);
      mark(g, 'M0,1 C4,-0.5 9.5,0.5 10.5,4 C10,8.5 5,9.7 0,9.7 C-5,9.7 -10,8.5 -10.5,4 C-9.5,0.5 -4,-0.5 0,1Z', f.soft);
      both(g, () => line(g, 'M-5,4.7 L-14,3 M-5,6 L-13.5,7.5', '#5b3a26', 0.9));
      eyes(g, c, f.eye); nose(g, 2, 3, 2); smile(g, 4.7, 3.1);
    }
  },
  goose: {
    fur: '#ffffff', soft: '#e6eef5', eye: { x: 4, y: -2.5, rx: 2.5, ry: 3.2, mood: 0.2 }, hat: [-7.5, 8],
    draw(g, c, f) {
      paint(g, 'M0,-10 C6.500,-10 9,-6 9,-2 C9,3 6,5 5.5,14 L-6.5,14 C-6,6 -9,3 -9,-2 C-9,-6 -6.5,-10 0,-10Z', f.fur);
      eyes(g, c, f.eye);
      // A long flat bill, turned to the side it is looking
      paint(g, 'M-3.5,1.5 C-1,-1.8 4,-1.5 8,1 C12,2.5 16,3 16.5,4.8 C16.500,7 11,8.3 5,8 C-0.5,7.7 -4.5,5.5 -3.5,1.500Z', ORANGE, 1.5); line(g, 'M-2,4.5 Q5,6.5 15.5,5', '#a4500e', 1.2); mark(g, E(5.5, 1.7, 1, 0.7), '#a4500e'); mark(g, E(14.5, 4, 1.7, 0.9), '#ffd9a0');
    }
  },
  leopard: {
    fur: '#eef1f4', soft: '#5d6878', eye: { x: 4.6, y: -1, rx: 2.9, ry: 3.4, iris: '#38b6ea', mood: 0.3 }, hat: [-6.5, 9],
    draw(g, c, f) {
      both(g, () => { paint(g, E(-9, -7.5, 4), f.fur); mark(g, E(-9, -7.5, 2), f.soft); });
      paint(g, E(0, 0, 12.3, 10.5), f.fur);
      both(g, () => { for (const [x, y, r] of [[-3.2, -7.7, 1.4], [-7.3, -5.5, 1.5], [-10, -1, 1.3], [-9.5, 3.2, 1.2], [-7, 6.5, 1.1]]) line(g, E(x, y, r, r * 0.8), f.soft, 1.1); });
      mark(g, E(0, -5.3, 1, 1.4), f.soft); both(g, () => { mark(g, E(-2.4, 5, 3.3, 2.7), WHITE); line(g, 'M-7,5 L-14.5,4 M-7,6.5 L-14,8', '#7f8a99', 0.8); });
      eyes(g, c, f.eye); mark(g, 'M-2.3,2.3 L2.300,2.3 L0,4.700Z', '#f08a9b'); smile(g, 5.3, 2.6);
    }
  },
  firebird: {
    fur: '#f2482a', soft: '#ffc23a', eye: { x: 4.4, y: -1.5, rx: 2.9, ry: 3.4, iris: '#ffb01f', mood: 0.34 }, hat: [-8, 6],
    draw(g, c, f) {
      const h = 1 + c.top * 0.07;
      g.save(); g.translate(0, -5); g.scale(h, h);
      paint(g, 'M-9,1 C-13,-4 -12,-10 -9.5,-13 C-9,-9 -7,-8 -5.5,-8 C-7,-14 -3,-18 0.5,-20 C-0.5,-15 3,-13 3.5,-10 C6,-11 6.5,-13 6.5,-15 C11,-11 12,-5 9,1Z', ORANGE); mark(g, 'M-4.5,0 C-6.5,-5 -3,-9 0,-12 C0,-8 4.5,-6 4.5,0Z', '#ffe27a'); g.restore();
      paint(g, 'M0,-9 C7,-9 10.5,-5 10.5,0 C10.500,4 13,7 14.5,9 L8.500,8.5 L6,12.5 L0,10 L-6,12.5 L-8.5,8.5 L-14.5,9 C-13,7 -10.5,4 -10.5,0 C-10.5,-5 -7,-9 0,-9Z', f.fur);
      both(g, () => mark(g, 'M-1,-4 C-5,-8 -10,-4 -9,2 C-6,4.5 -2,3 -1,-4Z', f.soft)); eyes(g, c, f.eye);
      paint(g, 'M-3.5,1.5 Q0,-1.5 4,1.5 Q3.500,5.5 0.8,9 Q-2.5,6 -3.5,1.500Z', '#ffe08a', 1.3);
    }
  },
  bull: {
    fur: '#7b4630', soft: '#eec39a', eye: { x: 4.7, y: -2.3, rx: 2.6, ry: 3, mood: 0.36 }, hat: [-7.5, 7],
    draw(g, c, f) {
      const horn = c.top >= 5 ? GOLD : '#fff0d0';
      both(g, () => { paint(g, 'M-6,-9 C-12,-8 -16,-11 -15,-20 C-19.5,-16 -21,-6 -13,-2.5 C-10,-1.5 -7,-3 -6,-9Z', horn); paint(g, 'M-9,-3 Q-15,-3 -16.5,1.5 Q-12,3.5 -8.5,1.500Z', f.fur, 1.4); });
      paint(g, 'M0,-10.5 C7,-10.5 10.5,-6 10,-1 C10,4 9.5,11.5 0,11.5 C-9.5,11.5 -10,4 -10,-1 C-10.5,-6 -7,-10.5 0,-10.500Z', f.fur);
      paint(g, 'M-5,-10 C-4,-14 4,-14 5,-10 C4,-6.5 2,-7.5 0,-5.5 C-2,-7.5 -4,-6.5 -5,-10Z', '#3f2219', 1.2);
      paint(g, E(0, 6, 7, 4.9), f.soft, 1.3); both(g, () => mark(g, E(-3, 5, 1.2, 1.5), '#5b2f20'));
      line(g, 'M-2.6,6.8 C-3,12.3 3,12.3 2.6,6.8', OUTLINE, 3.6); line(g, 'M-2.6,6.8 C-3,12.3 3,12.3 2.6,6.8', GOLD, 1.9);
      eyes(g, c, f.eye);
    }
  },
  armadillo: {
    fur: '#d99a3a', soft: '#5e6d7f', eye: { x: 4.5, y: -0.5, rx: 3.1, ry: 3.1, white: '#17303a', iris: '#5ff5e6', mood: 0 }, hat: [-10, 7],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-6,-6 Q-10,-15 -14,-13 Q-16,-7 -9,-2Z', '#e9a9a0'); });
      // A long snout
      paint(g, 'M0,-5 C7,-5 10,-2 9.5,1.5 C9,5 5,6.5 4,10 C3.500,14.5 1.5,16 0,16 C-1.5,16 -3.5,14.5 -4,10 C-5,6.5 -9,5 -9.5,1.5 C-10,-2 -7,-5 0,-5Z', STEEL);
      line(g, 'M-3.5,8.5 L3.500,8.5', shade(STEEL, -0.4), 1.2); mark(g, E(0, 14, 2.2, 1.5), NOSE);
      // Banded shell over the skull
      paint(g, 'M-12,1.5 C-13,-13 13,-13 12,1.5 Q6,-4.5 0,-4.5 Q-6,-4.5 -12,1.500Z', f.fur); line(g, 'M-11.5,-3.5 Q0,-11.5 11.5,-3.5 M-9,-7 Q0,-13 9,-7', '#8a5a1c', 1.7); both(g, () => mark(g, E(-9.7, -1.8, 0.9), '#ffe9b0'));
      eyes(g, { ...c, top: Math.min(c.top, 2) }, f.eye);
    }
  },
  bat: {
    fur: '#5a4482', soft: '#c9a7e8', eye: { x: 4.3, y: -0.8, rx: 3, ry: 3.5, iris: '#e8364f', mood: 0.34 }, hat: [-6, 7],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-1.5,-7 C-5,-17 -13,-23 -16.5,-20 C-18,-11 -14,-3 -9,0Z', f.fur); mark(g, 'M-4.5,-8 C-7,-14 -12,-18.5 -14.3,-17 C-15,-11 -12,-6 -9,-4Z', '#f08bb0'); });
      paint(g, E(0, 0.5, 10.5, 9.8), f.fur); mark(g, E(0, 4.7, 5.5, 4), f.soft);
      eyes(g, c, f.eye); paint(g, 'M-2.5,2.5 Q0,0.7 2.5,2.5 Q1.500,4.5 0,4.2 Q-1.5,4.5 -2.5,2.500Z', '#3a2a58', 0.8, 0);
      line(g, 'M-4,6 Q0,8 4,6', OUTLINE, 1.2); both(g, () => { mark(g, 'M-3.3,6.2 L-1.3,6.9 L-2.2,9.800Z', WHITE); line(g, 'M-3.3,6.2 L-1.3,6.9 L-2.2,9.800Z', OUTLINE, 0.7); });
    }
  },
  eagle: {
    fur: '#ffffff', soft: '#6b4426', eye: { x: 4.5, y: -2, rx: 2.9, ry: 3, iris: '#ffc62e', mood: 0.42 }, hat: [-7.5, 7],
    draw(g, c, f) {
      paint(g, 'M0,-10.5 C5,-11 8,-9 10.5,-10.5 C11,-7 11.5,-5 11.5,-1 L15,1 L12,3.5 L14.500,7 L10,7.5 L10,11.5 L5,9.5 L0,12 L-5,9.5 L-10,11.5 L-10,7.5 L-14.5,7 L-12,3.5 L-15,1 L-11.5,-1 C-11.5,-5 -11,-7 -10.5,-10.5 C-8,-9 -5,-11 0,-10.500Z', f.fur);
      eyes(g, c, f.eye);
      paint(g, 'M-4.5,0.5 Q0,-2.5 5,0.5 Q6,5 3,7.5 Q2.700,10 0.8,11 Q-1,8 -2.5,6.5 Q-4.5,4 -4.5,0.500Z', '#ffb11f', 1.5); line(g, 'M-3.5,4 Q0,3 4.5,4.3', '#a4600e', 1);
    }
  },
  elephant: {
    fur: '#93a0b8', soft: '#e3a5b4', eye: { x: 5, y: -3, rx: 2.4, ry: 3, iris: '#8a4fe0', mood: 0.14 }, hat: [-8, 8.5],
    draw(g, c, f) {
      both(g, () => { paint(g, 'M-7,-9 C-14,-15 -22,-10 -21,-1 C-20.5,6 -14,10 -8,5Z', f.fur); mark(g, 'M-10,-7 C-14,-11 -19,-8 -18.5,-1 C-18,3.5 -14,6 -10.5,3Z', f.soft); });
      paint(g, 'M0,-10.5 C7,-10.5 10.5,-6 10.5,-0.5 C10.500,5 7,8 0,8 C-7,8 -10.5,5 -10.5,-0.5 C-10.5,-6 -7,-10.5 0,-10.500Z', f.fur);
      both(g, () => paint(g, 'M-4,4 Q-9.5,6 -9.5,12.5 Q-5,11 -2.5,6.500Z', c.top >= 5 ? GOLD : '#fff6e0', 1.3));
      paint(g, 'M-3.7,-1 C-4,5 -4,12 0,15 C4,17.5 9,15.5 8.5,11.5 C6.500,12.5 4.5,12 4,9.5 C3.700,6 3.7,3 3.7,-1 C2,-3 -2,-3 -3.7,-1Z', f.fur, 1.6);
      line(g, 'M-3.2,3 L3.300,3 M-3.2,6.3 L3.400,6.3 M-2.5,9.7 L3.500,9.3', alpha(OUTLINE, 0.45), 1); eyes(g, c, f.eye);
    }
  }
};

/** Closed eyes, laid over the face for a few frames. */
export function drawLids(g, id) {
  const f = FACES[id], { x = 4.4, y = -1, rx = 3.1, ry = 3.9 } = f.eye;
  const lid = { sheep: '#5b4a55', badger: '#2d2b36', armadillo: '#17303a', owl: '#f3ddb4', penguin: '#dbe6f2' }[id] || f.fur;
  for (const s of [-1, 1]) { mark(g, E(s * x, y, rx + 0.3, ry + 0.3), lid); line(g, `M${s * x - rx},${y + 0.6} Q${s * x},${y + 2.8} ${s * x + rx},${y + 0.6}`, OUTLINE, 1.6); }
}

// ---------- Tails: drawn round their root so they can wag ----------
export const TAILS = {
  fox: [-6, 9, (g, f) => { paint(g, 'M0,2 C-8,6 -17,3 -18,-6 C-18.5,-12 -15,-15 -13,-16 C-13,-11 -8,-9 -4,-5Z', f.fur); mark(g, 'M-17.4,-6 C-18,-11 -15,-14.3 -13.5,-15 C-13.5,-11.5 -11.5,-10 -9.5,-8.7 L-12.5,-6.5 L-13.5,-8.5 L-15,-5.500Z', CREAM); }],
  wolf: [-6, 9, (g, f) => { paint(g, 'M0,2 C-8,6 -16,2 -16.5,-7 L-13,-6 L-12.5,-10 C-9,-7 -5,-6 -2,-4Z', f.fur); }],
  beaver: [-5, 10, (g) => { paint(g, 'M0,1 C-5,5 -14,7 -19,1 C-21,-4 -17,-8 -12,-7 C-7,-6 -2,-4 0,-2Z', '#6b4128'); line(g, 'M-17,-4 L-8,3.5 M-13,-5.5 L-5,2 M-17,1.5 L-9,-5 M-11,4 L-4.5,-2', '#a87a50', 1); }],
  lion: [-6, 9, (g, f) => { cord(g, 'M0,0 C-8,3 -13,-1 -14,-9', f.fur, 2.4); paint(g, E(-14, -11, 3.2, 4.2, 0.2), '#b4511f', 1.5); }],
  lizard: [-5, 10, (g, f) => { paint(g, 'M1,2 C-8,7 -17,4 -18,-5 C-16,-2 -11,-2 -7,-2 C-4,-2 -2,-3 0,-4Z', f.fur); paint(g, 'M-18,-3 C-23,-7 -20,-13 -17,-17 C-17,-13 -13,-12 -14,-7 C-14,-4 -16,-3 -18,-3Z', ORANGE, 1.4); mark(g, 'M-17.8,-4.5 C-20,-7 -18,-10.5 -17,-12 C-17,-9.5 -15.3,-8.5 -15.6,-6.5 C-15.7,-5 -16.7,-4.3 -17.8,-4.500Z', '#ffe27a'); }],
  pig: [-8, 8, (g, f) => cord(g, 'M0,0 C-5,2 -8,-2 -5,-4 C-2.5,-5 -3,0 -8,-1.5', f.fur, 1.9)],
  cat: [-6, 9, (g, f) => cord(g, 'M0,0 C-9,4 -15,0 -12,-7 C-10.5,-11 -13,-14 -16,-13.5', f.fur, 3.2)],
  leopard: [-6, 9, (g, f) => { cord(g, 'M0,0 C-10,5 -17,0 -14,-8 C-12.5,-12 -15,-15 -18,-14', f.fur, 4.4); for (const [x, y] of [[-6, 2.2], [-12, -0.5], [-14, -6], [-14, -11]]) mark(g, E(x, y, 1.3), f.soft); }],
  dog: [-7, 8, (g, f) => cord(g, 'M0,0 C-5,1 -9,-3 -9.5,-9', f.soft, 3.2)],
  badger: [-7, 10, (g) => paint(g, 'M0,2 C-6,4 -11,2 -12,-4 C-8,-3 -4,-4 0,-4Z', '#8d8b96')],
  rooster: [-5, 7, (g, f, c) => { const k = ['#1f7a6d', '#2f59b8', '#e23b36'], n = c.top >= 5 ? [GOLD, ORANGE, '#ffe27a'] : k; paint(g, 'M0,3 C-8,6 -16,3 -18,-2 C-12,-2 -6,-3 -1,-4Z', n[2]); paint(g, 'M0,2 C-9,2 -18,-5 -17,-13 C-12,-9 -6,-7 0,-5Z', n[1]); paint(g, 'M1,0 C-7,-3 -13,-11 -10,-19 C-6,-14 -2,-10 2,-6Z', n[0]); }],
  otter: [-6, 8, (g, f) => paint(g, 'M0,2 C-7,4 -13,1 -15,-5 C-10,-3 -5,-4 0,-4Z', f.fur)],
  bull: [-7, 8, (g, f) => { cord(g, 'M0,0 C-6,1 -10,-3 -10,-8', f.fur, 2); paint(g, E(-10, -10, 2.2, 3), '#3f2219', 1.2); }],
  elephant: [-7, 8, (g, f) => cord(g, 'M0,0 C-5,2 -8,0 -9,-4', f.fur, 1.9)],
  firebird: [-5, 8, (g) => { for (const [a, col] of [[-0.75, '#f2482a'], [-0.4, ORANGE], [-0.05, '#ffd34d']]) { g.save(); g.rotate(a); paint(g, 'M0,3 C-8,5 -17,3 -22,-3 C-15,-3 -7,-4 0,-3Z', col); mark(g, E(-16.5, -0.6, 1.9, 1.2), '#c22d18'); g.restore(); } }],
  armadillo: [-6, 10, (g) => { for (let i = 3; i >= 0; i--) paint(g, E(-3 - i * 3.2, 0.5 - i * i * 0.7, 3.6 - i * 0.55), i % 2 ? '#5e6d7f' : '#d99a3a', 1.3); }]
};

/** Trunk of the body with feet, before any clothes. */
export function drawBody(g, id, c) {
  const f = FACES[id], bird = ['penguin', 'owl', 'rooster', 'goose', 'firebird', 'eagle'].includes(id);
  const coat = { eagle: '#6b4426', sheep: f.soft, badger: '#8d8b96', hedgehog: '#c98a55', armadillo: '#d99a3a' }[id] || f.fur;
  const belly = { fox: CREAM, penguin: WHITE, bear: f.soft, frog: f.soft, beaver: f.soft, owl: f.soft, lizard: f.soft, lion: f.soft, otter: f.soft, tortoise: null, dog: null, sheep: null, hedgehog: '#ffe0b0', bat: f.soft, wolf: f.soft, leopard: WHITE, elephant: null, badger: '#2d2b36', firebird: f.soft, armadillo: STEEL }[id];
  const foot = bird ? ORANGE : { bear: '#7a4726', sheep: '#5b4a55', bull: '#3f2219', armadillo: '#5e6d7f', pig: '#d95f78', rhino: '#6b788c', elephant: '#76829a', cat: '#57506a' }[id] || shade(coat, -0.12);
  const wide = ['bear', 'rhino', 'bull', 'elephant', 'pig'].includes(id) ? 1.14 : 1;
  both(g, () => paint(g, bird ? 'M-1.5,12.5 Q-5,10.5 -9,14 Q-8,16.5 -1.5,15.500Z' : E(-4.7, 13.2, 3.9, 2.9), foot, 1.5));
  g.save(); g.scale(wide, 1);
  if (id === 'sheep') {
    const w = new Path2D(); for (const [x, y, r] of [[-6, 3, 5], [6, 3, 5], [-7, 8.5, 4.6], [7, 8.5, 4.6], [0, 10.5, 5], [0, 4, 6]]) { w.moveTo(x + r, y); w.arc(x, y, r, 0, TAU); }
    line(g, w, OUTLINE, 3.4); mark(g, w, c.wool || f.soft);
  } else {
    paint(g, 'M0,-3 C6,-3 8.5,1 9.2,6 C9.800,11.5 6,14.2 0,14.2 C-6,14.2 -9.8,11.5 -9.2,6 C-8.5,1 -6,-3 0,-3Z', coat);
    if (belly) mark(g, E(0, 7.5, 5.8, 5.8), belly);
    if (id === 'owl') for (let y = 5; y < 13; y += 3) line(g, `M-3.5,${y} l1.700,1.5 l1.800,-1.5 l1.800,1.5 l1.700,-1.5`, '#8f6540', 1.1);
    if (id === 'lizard') both(g, () => { mark(g, E(-7.3, 4, 1.1), '#ffd75a'); mark(g, E(-7.7, 8, 1.3), '#ffd75a'); });
    if (id === 'leopard') both(g, () => { line(g, E(-7, 4, 1.2), f.soft, 1); line(g, E(-7.5, 8.5, 1.2), f.soft, 1); });
    if (id === 'deer') both(g, () => { mark(g, E(-6.5, 5, 1), f.soft); mark(g, E(-7, 8.5, 0.9), f.soft); mark(g, E(-4.5, 2.5, 0.8), f.soft); });
  }
  g.restore();
}
