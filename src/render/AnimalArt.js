// The cats: faces, bodies and tails, painted flat with an ink edge. Every fighter is a cat; coat, ears, eyes and build tell them apart.
// Everything is drawn upright and looking a little to the right; TowerArt mirrors it for the other side.

import { ink, shade, alpha, edge, form, OUTLINE } from './SpriteKit.js';

const TAU = Math.PI * 2;
export const CREAM = '#fff3d6', WHITE = '#ffffff', GOLD = '#ffcf3f', STEEL = '#b9c6d3', DARK = '#3b4656', NOSE = '#2a1f26', ORANGE = '#ff9d2e';

// ---------- Brushes ----------
const paths = new Map();
/** SVG path text to a reusable path. Each path remembers its rough box, which the light needs. */
export function P(d) {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    if (!/[a-zHVS]/.test(d)) { // plain absolute coordinates only
      const n = d.match(/-?\d*\.?\d+/g).map(Number); let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
      for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
      p.box = [x0, y0, x1 - x0, y1 - y0];
    }
    paths.set(d, p);
  }
  return p;
}
export function E(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); const w = Math.abs(Math.cos(rot)) * rx + Math.abs(Math.sin(rot)) * ry, h = Math.abs(Math.sin(rot)) * rx + Math.abs(Math.cos(rot)) * ry; p.box = [x - w, y - h, w * 2, h * 2]; return p; }
export function R(x, y, w, h, r = 1.5) { const p = new Path2D(); p.roundRect(x, y, w, h, r); p.box = [x, y, w, h]; return p; }
export function starPath(n, outer, inner, x = 0, y = 0, rot = -Math.PI / 2) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n + rot, r = i % 2 ? inner : outer; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
  p.closePath(); p.box = [x - outer, y - outer, outer * 2, outer * 2];
  return p;
}
/** Colour, light and shade, and an outline in a deep tone of the same colour. gloss: 0 cloth and fur, 1 polished. */
export function paint(g, path, color, line = 1.7, rim = 1, gloss = 0) {
  const p = typeof path === 'string' ? P(path) : path;
  g.fillStyle = color; g.fill(p);
  if (rim && p.box && color[0] === '#') form(g, p, p.box, gloss, color);
  if (line) { g.lineWidth = line; g.strokeStyle = edge(color); g.stroke(p); }
}
/** Paint without ink, for markings. */
export const mark = (g, path, color) => { g.fillStyle = color; g.fill(typeof path === 'string' ? P(path) : path); };
export function line(g, d, color = OUTLINE, w = 1.4) { g.strokeStyle = color; g.lineWidth = w; g.stroke(typeof d === 'string' ? P(d) : d); }
/** A painted stroke with an ink edge. */
export function cord(g, d, color, w = 3) {
  line(g, d, edge(color), w + 2.6); line(g, d, color, w);
  if (w >= 2.2) { g.save(); g.translate(-w * 0.14, -w * 0.18); line(g, d, 'rgba(255,250,222,0.38)', w * 0.34); g.restore(); }
}
export function both(g, fn) { for (const s of [-1, 1]) { g.save(); g.scale(s, 1); fn(s); g.restore(); } }

// ---------- The cats ----------
/**
 * fur      coat                soft     muzzle and belly          mark     stripes, spots, patches
 * eye      colour of the eyes (a pair for odd eyes)               mood     slant of the brows: 0 calm, 0.4 fierce
 * coat     markings, any of: stripes spots rosettes mask blaze cap patch calico halves
 * ears     point | big | tuft | short                      wide     build, 1 is slim
 * fluff    1 long cheeks, 2 a full ruff                           tail     thin | full | ringed | short
 * socks    colour of the paws (default: a darker coat)            extra    one thing nobody else has, see EXTRAS
 */
const CATS = {
  marksman:     { fur: '#f58a32', soft: CREAM, mark: '#b9501a', eye: '#b6ec52', coat: ['stripes'], tail: 'ringed', socks: CREAM },
  hedgehog:     { fur: '#f4d9a8', soft: '#fff6e0', mark: '#8a5836', eye: '#ffb63a', coat: ['mask'], extra: 'spikes', mood: 0.26, tail: 'thin' },
  artillery:    { fur: '#8d5733', soft: '#e8c08c', mark: '#5a351d', eye: '#ffd24a', coat: ['stripes'], ears: 'short', wide: 1.14, fluff: 1, tail: 'full', mood: 0.16 },
  cryomancer:   { fur: '#eaf6ff', soft: WHITE, mark: '#86bfe8', eye: '#38b4f2', coat: ['stripes'], ears: 'point', fluff: 1, tail: 'full', socks: '#9fd0f0' },
  engineer:     { fur: '#fffaf0', soft: WHITE, mark: '#ee9238', mark2: '#4a3a38', eye: '#8fd65a', coat: ['calico'], tail: 'ringed', socks: WHITE },
  alchemist:    { fur: '#f2b8a4', soft: '#fbd9c9', mark: '#c97f70', eye: '#9cf26a', coat: [], ears: 'big', extra: 'wrinkles', tail: 'thin', mood: 0.02 },
  commander:    { fur: '#f7c25a', soft: '#fff2cf', mark: '#c9802a', eye: '#58c9a8', coat: ['stripes'], fluff: 2, tail: 'full', wide: 1.05, mood: 0.18 },
  sniper:       { fur: '#7f91a8', soft: '#c2cedb', mark: '#55657a', eye: '#ffb42e', coat: ['stripes'], tail: 'thin', mood: 0.34 },
  pyromancer:   { fur: '#e2492a', soft: '#ffcf6a', mark: '#8c1f10', eye: '#ffe14a', coat: ['stripes'], ears: 'tuft', extra: 'embers', tail: 'full', mood: 0.3 },
  tesla:        { fur: '#fff4cf', soft: WHITE, mark: '#e0b85e', eye: '#4fc4ff', coat: [], fluff: 0, extra: 'static', tail: 'full' },
  refinery:     { fur: '#3b3d4e', soft: WHITE, mark: WHITE, eye: '#ffd640', coat: ['blaze'], wide: 1.14, tail: 'short', socks: WHITE, mood: 0.04, extra: 'jowls' },
  assassin:     { fur: '#2f2b3b', soft: '#57506a', mark: '#4a4460', eye: '#b8f04a', coat: [], tail: 'thin', mood: 0.4, socks: '#57506a' },
  medic:        { fur: '#ffffff', soft: '#ffffff', mark: '#f0a458', eye: '#5fc4f0', coat: ['patch'], tail: 'ringed', mood: 0 },
  summoner:     { fur: '#8f7ad0', soft: '#e9e0ff', mark: '#6450a8', eye: '#8af8e2', coat: ['cap'], ears: 'big', tail: 'full', socks: '#e9e0ff', mood: 0.08 },
  ranger:       { fur: '#d8a45c', soft: '#fff0cf', mark: '#5e3a1c', eye: '#8fdc50', coat: ['spots'], ears: 'tuft', tail: 'ringed', mood: 0.14 },
  trapper:      { fur: '#b4b2ae', soft: '#f6f3ea', mark: '#3c3a42', eye: '#f6a83a', coat: ['bandit', 'stripes'], ears: 'short', fluff: 1, tail: 'ringed', mood: 0.28 },
  chronomancer: { fur: '#efa14a', soft: '#fff3dc', mark: '#423b4c', eye: ['#5ff0dc', '#ffd84a'], coat: ['halves'], extra: 'brows', tail: 'thin', mood: -0.1 },
  sunweaver:    { fur: '#ffe39a', soft: '#fff8e0', mark: '#f08f2a', eye: '#ff7f3a', coat: ['cap', 'mask'], ears: 'big', extra: 'rays', tail: 'ringed', mood: 0.14 },
  warden:       { fur: '#6c7d96', soft: '#bcc8d6', mark: '#465468', eye: '#ffc23a', coat: ['stripes'], ears: 'short', wide: 1.16, extra: 'scar', tail: 'short', mood: 0.36 },
  gunboat:      { fur: '#ffffff', soft: '#ffffff', mark: '#a5683a', eye: '#3fb6e8', coat: ['cap'], tail: 'ringed', mood: 0.02 },
  pilot:        { fur: '#f5e6cb', soft: '#fff7e6', mark: '#5c4034', eye: '#4cb6f5', coat: ['mask', 'points'], tail: 'thin', socks: '#5c4034', mood: 0.2 },
  // Heroes
  vance:   { fur: '#97a5b8', soft: '#f2f5f9', mark: '#566477', eye: '#4fb0ee', coat: ['stripes'], ears: 'tuft', fluff: 1, extra: 'scar', tail: 'full', mood: 0.32, wide: 1.04 },
  lyra:    { fur: '#eef2f6', soft: WHITE, mark: '#66738a', eye: '#36baf0', coat: ['rosettes'], ears: 'short', fluff: 1, tail: 'ringed', mood: 0.24 },
  kaelith: { fur: '#f0502a', soft: '#ffd05a', mark: '#a82814', eye: '#ffc62e', coat: ['mask'], extra: 'flames', tail: 'full', mood: 0.32 },
  orin:    { fur: '#7c4a32', soft: '#eec79c', mark: '#4c2a1c', eye: '#ffce3a', coat: ['stripes'], ears: 'short', wide: 1.16, extra: 'beard', tail: 'short', mood: 0.3 },
  tinker7: { fur: '#a9b9c9', soft: '#dfe8f0', mark: '#5e7186', eye: '#5ff5e6', coat: [], extra: 'robot', tail: 'thin', mood: 0 },
  vespera: { fur: '#5d4788', soft: '#cdb0ec', mark: '#3c2c60', eye: '#ff4a62', coat: ['cap'], ears: 'big', extra: 'fangs', tail: 'thin', mood: 0.36 },
  zephyr:  { fur: '#fbfaf5', soft: WHITE, mark: '#7a5230', eye: '#ffca34', coat: ['points', 'cap'], ears: 'tuft', fluff: 1, extra: 'bolt', tail: 'full', mood: 0.4 },
  malakor: { fur: '#8e9bb8', soft: '#dfe5f2', mark: '#5f6b8c', eye: '#b47cff', coat: ['stripes'], fluff: 1, extra: 'elder', tail: 'full', mood: 0.1 }
};

const SKULL = 'M0,-10 C7.5,-10 12.8,-5.5 12.8,1 C12.8,7.6 7,10.4 0,10.4 C-7,10.4 -12.8,7.6 -12.8,1 C-12.8,-5.5 -7.5,-10 0,-10Z';
const CHEEKS = 'M0,-10 C7.5,-10 12.4,-6 12.6,-0.5 L16.8,1.6 L13.4,3.8 L16,7.4 L11.4,7.8 L11.6,11.4 C8,10.6 4,11 0,11 C-4,11 -8,10.6 -11.6,11.4 L-11.4,7.8 L-16,7.4 L-13.4,3.8 L-16.8,1.6 L-12.6,-0.5 C-12.4,-6 -7.5,-10 0,-10Z';
// Outer ear, inner ear: the left one, mirrored for the right
const EARS = {
  point: ['M-12.2,0 C-13.6,-6 -14,-13 -12.8,-18.2 C-8.500,-16.5 -4,-12.5 -1.5,-8.6Z', 'M-10.4,-5 C-11.3,-9 -11.6,-12.6 -11.2,-14.6 C-8.500,-13 -6.3,-10.8 -5,-8.7Z'],
  big: ['M-11.6,2 C-16,-6 -18.4,-15 -17.4,-21.5 C-10.5,-20 -4,-14.5 -1.2,-8.4Z', 'M-10.8,-3 C-13.8,-9 -15.6,-14.6 -15.2,-18 C-10.500,-16.5 -6.4,-12.6 -4.6,-8.8Z'],
  short: ['M-12.8,-1 C-15,-6 -15.6,-10.800 -14.4,-15 C-9.500,-14.600 -5,-12 -2.4,-8.8Z', 'M-11.4,-5 C-12.8,-8.600 -13,-10.800 -12.6,-12.300 C-9.800,-11.800 -7.4,-10.600 -5.8,-9Z'],
  tuft: ['M-12.2,0 C-13.6,-6 -14.2,-13 -13,-18 C-8.500,-16.5 -4,-12.5 -1.5,-8.6Z', 'M-10.4,-5 C-11.3,-9 -11.6,-12.6 -11.2,-14.6 C-8.500,-13 -6.3,-10.8 -5,-8.7Z']
};

function drawEars(g, c, f) {
  const kind = f.ears || 'point', [outer, inner] = EARS[kind], tip = f.coat.includes('points') || f.coat.includes('mask');
  for (const s of [-1, 1]) {
    g.save(); g.scale(-s, 1); // drawn as the left ear
    const half = f.coat.includes('halves') && s < 0, dark = tip || half || (s > 0 && (f.coat.includes('patch') || f.coat.includes('calico'))) || f.coat.includes('cap');
    const paintIt = s < 0 && f.coat.includes('calico') ? f.mark2 : dark ? f.mark : f.fur;
    if (kind === 'tuft') paint(g, 'M-13.6,-13 L-16,-24.5 L-10.2,-16.500Z', f.extra === 'embers' ? ORANGE : f.mark, 1.4);
    paint(g, outer, paintIt);
    mark(g, inner, f.extra === 'robot' ? '#5ff5e6' : '#f59aa8');
    g.restore();
  }
}

/** Markings, painted inside the skull. */
function drawCoat(g, f) {
  const has = (k) => f.coat.includes(k), m = f.mark;
  if (has('halves')) mark(g, 'M0,-12 L-16,-12 L-16,12 L0,12 L1.4,6 L-1,0Z', m);
  if (has('calico')) { mark(g, 'M-1.5,-12 C-1,-6 -3,-2 -8,-1 C-11,0 -14,2 -15,-2 L-14,-12Z', f.mark2); mark(g, 'M2.5,-12 C2,-7 5,-2 9,2 C11,4 14,4 15,0 L14,-12Z', m); }
  if (has('patch')) mark(g, 'M1.5,-12 C0.5,-6 1,2 5,4.5 C9,6.500 14,4 15,0 L14,-12Z', m);
  if (has('cap')) mark(g, 'M-15,-1 C-10,-1.5 -9,-6.5 -4.5,-6.8 C-2,-6.8 -1.4,-4.500 0,-3 C1.4,-4.500 2,-6.8 4.5,-6.8 C9,-6.5 10,-1.5 15,-1 L14,-12 L-14,-12Z', m);
  if (has('mask')) { mark(g, 'M0,-6.5 C5,-6 9.500,-1.5 9.2,3 C8.800,8 5,11 0,11 C-5,11 -8.8,8 -9.2,3 C-9.5,-1.5 -5,-6 0,-6.500Z', f.coat.includes('cap') ? shade(f.fur, 0.35) : m); }
  if (has('bandit')) both(g, () => mark(g, 'M-1,-3 C-4,-6 -9,-5.5 -11.5,-1 L-14,4.500 C-9,5.500 -3,4.5 -1,0Z', m));
  if (has('stripes')) {
    for (const d of ['M0,-10.5 L0,-5.6', 'M-3.8,-10.4 L-3,-6.4', 'M3.800,-10.4 L3,-6.4']) line(g, d, m, 2);
    both(g, () => { line(g, 'M-13.5,-2.6 L-9.6,-1.8', m, 1.9); line(g, 'M-13.5,1.6 L-9.8,1.700', m, 1.9); line(g, 'M-12.6,5.8 L-9.4,4.900', m, 1.8); });
  }
  if (has('spots')) both(g, () => { for (const [x, y, r] of [[-2, -7.6, 1.2], [-5.6, -7, 1.2], [-9.8, -4, 1.2], [-11, 0.6, 1.1], [-9.6, 4.6, 1], [-6.6, 7.4, 0.9]]) mark(g, E(x, y, r, r * 0.85), m); });
  if (has('rosettes')) { both(g, () => { for (const [x, y, r] of [[-3.4, -7.4, 1.5], [-7.5, -6, 1.4], [-10.6, -1.6, 1.3], [-10.2, 3, 1.2]]) line(g, E(x, y, r, r * 0.8), m, 1.2); }); mark(g, E(0, -5.6, 1, 1.4), m); }
}

function eyes(g, c, f) {
  const { x, y, rx, ry } = f.eyes, top5 = c.top >= 5;
  for (const s of [-1, 1]) {
    const col = Array.isArray(f.eye) ? f.eye[s < 0 ? 0 : 1] : f.eye;
    if (f.extra === 'robot') { // two lit screens
      paint(g, R(s * x - rx, y - ry * 0.9, rx * 2, ry * 1.8, 2), '#12303a', 1.3, 0); mark(g, R(s * x - 1.5 + 0.4, y - 2.1, 3, 4.2, 1.3), c.top >= 5 ? '#ffffff' : col); continue;
    }
    mark(g, E(s * x, y, rx, ry), col); mark(g, E(s * x, y + ry * 0.5, rx * 0.8, ry * 0.45), 'rgba(255,255,255,0.35)'); line(g, E(s * x, y, rx, ry), OUTLINE, 1.3);
    // A tall pupil; it narrows as the cat gets stronger
    const px = s * x + 0.5; mark(g, E(px, y + 0.2, rx * (top5 ? 0.38 : c.top >= 3 ? 0.46 : 0.56), ry * 0.78), NOSE);
    mark(g, E(px - 0.9, y - 1.3, 1.05), WHITE); mark(g, E(px + 0.8, y + 1.2, 0.5), 'rgba(255,255,255,0.8)');
    const slant = (f.mood ?? 0.08) + (c.top >= 3 ? 0.18 : 0), brow = f.fur === '#2f2b3b' ? '#8a82a6' : OUTLINE;
    g.strokeStyle = brow; g.lineWidth = 1.8; g.beginPath(); g.moveTo(s * (x + rx), y - ry - 0.6); g.lineTo(s * (x - rx * 0.85), y - ry - 0.6 + slant * 7); g.stroke();
  }
}

/** What only one cat has: behind the head (true) or over the face (false). */
const EXTRAS = {
  spikes: (g, c, f, back) => { // a crest of needles
    if (!back) return;
    const q = c.quill || f.mark, l = 1 + c.top * 0.04;
    for (const [a, len] of [[-1.15, 19], [-0.76, 22], [-0.38, 24.5], [0, 26], [0.38, 24.5], [0.76, 22], [1.15, 19]]) { g.save(); g.rotate(a); paint(g, `M-3.6,-6 L0,${-len * l} L3.6,-6Z`, q, 1.5); mark(g, `M-0.9,-9 L-0.2,${-len * l + 4} L0.9,-9Z`, shade(q, 0.35)); g.restore(); }
  },
  wrinkles: (g, c, f, back) => { if (!back) { line(g, 'M-3.6,-7.6 Q0,-9 3.600,-7.6 M-2.6,-5.6 Q0,-6.8 2.600,-5.6', f.mark, 1.1); both(g, () => mark(g, E(-8.4, 4.4, 2, 1.3), '#f58f88')); } },
  embers: (g, c, f, back) => { if (back) both(g, () => { paint(g, 'M-8,7 L-17,6.5 L-13.8,2.5 L-19,-2.500 L-12.5,-4 L-8,-6Z', ORANGE); mark(g, 'M-9,4.500 L-13.6,4.200 L-11.6,1.500 L-14.2,-0.8 L-9,-2Z', '#ffd75a'); }); },
  static: (g, c, f, back) => { // fur standing on end
    if (!back) return; const w = c.wool || f.fur;
    paint(g, starPath(17, 19, 13.5, 0, 0.5), w); mark(g, starPath(17, 15.5, 12, 0, 0.5, 0.1), shade(w, 0.4));
  },
  jowls: (g, c, f, back) => { if (!back) both(g, () => mark(g, E(-8.2, 4.2, 2, 1.300), '#f07f92')); },
  brows: (g, c, f, back) => { if (!back) both(g, () => { paint(g, 'M-9.4,-5.4 Q-5.4,-9 -1.2,-5.7 Q-4.8,-4.8 -9.4,-5.400Z', WHITE, 1, 0); line(g, 'M-1.5,7 Q-5,9 -7.5,12.500', OUTLINE, 3.6); line(g, 'M-1.5,7 Q-5,9 -7.5,12.500', WHITE, 1.8); }); },
  rays: (g, c, f, back) => { if (back) { paint(g, starPath(12, 21, 15, 0, 0.5), '#ffb02e'); mark(g, starPath(12, 17, 13, 0, 0.5), '#ffe27a'); } },
  scar: (g, c, f, back) => { if (!back) { line(g, 'M8.800,-6.6 L6.600,-2.6 M8.200,2.800 L7.600,5.600', '#f3b8b0', 1.7); line(g, 'M6.700,-5.800 L9.300,-4.600', '#f3b8b0', 1.2); } },
  flames: (g, c, f, back) => {
    if (!back) return; const h = 1 + c.top * 0.06;
    g.save(); g.translate(0, -3); g.scale(h, h); paint(g, 'M-9,1 C-14,-4 -12,-12 -9,-15 C-8.500,-11 -7,-10 -5.5,-10 C-7,-16 -3,-21 0.5,-23 C-0.5,-18 3,-16 3.5,-12 C6,-13 7,-15 7,-17.500 C12,-13 13,-5 9,1Z', ORANGE); mark(g, 'M-5,0 C-7,-6 -3,-11 0,-15 C0,-10 5,-7 5,0Z', '#ffe27a'); g.restore();
  },
  beard: (g, c, f, back) => { if (back) paint(g, 'M-11,4 C-11,12 -6,17 0,19.500 C6,17 11,12 11,4Z', f.mark); else both(g, () => { paint(g, R(-13.6, 3.200, 3.4, 4.200, 1.5), GOLD, 1.200); }); },
  robot: (g, c, f, back) => {
    if (back) { line(g, 'M0,-9 L0,-19', OUTLINE, 3); paint(g, E(0, -20.500, 2.8), '#ff7a4a', 1.4); return; }
    line(g, 'M0,-9.6 L0,-4 M-12,4.500 L-8.500,4.500 M12,4.500 L8.500,4.500', f.mark, 1.2); both(g, () => { mark(g, E(-9.6, -4.500, 0.9), f.mark); mark(g, E(-8.4, 7.4, 0.9), f.mark); });
  },
  fangs: (g, c, f, back) => { if (!back) both(g, () => { mark(g, 'M-3.6,7.2 L-1.4,7.600 L-2.4,11.200Z', WHITE); line(g, 'M-3.6,7.2 L-1.4,7.600 L-2.4,11.200Z', OUTLINE, 0.8); }); },
  bolt: (g, c, f, back) => { if (!back) { paint(g, 'M1.6,-9.6 L-2.6,-5.6 L-0.4,-5.300 L-1.6,-2 L2.600,-6.2 L0.500,-6.500Z', GOLD, 0.9, 0); } },
  elder: (g, c, f, back) => { if (back) paint(g, 'M-9,5 C-9,12 -4,16 -1.5,23 C4,17 9,12 9,5Z', '#f4f6fb'); else both(g, () => paint(g, 'M-9.6,-5.2 Q-5.4,-9.4 -1.2,-5.700 Q-4.8,-4.600 -9.6,-5.200Z', '#f4f6fb', 1, 0)); }
};

function drawFace(g, c, f) {
  const extra = EXTRAS[f.extra], skull = f.fluff ? CHEEKS : SKULL;
  g.save(); g.scale(f.wide ? 1 + (f.wide - 1) * 0.5 : 1, 1);
  if (f.fluff === 2) { const ruff = c.top >= 5 ? shade(f.mark, 0.12) : f.mark; paint(g, starPath(15, 18.5, 14.5, 0, 2.500), ruff); mark(g, starPath(15, 15.500, 12.500, 0, 2.500, 0.1), shade(ruff, 0.25)); }
  extra?.(g, c, f, true); drawEars(g, c, f);
  mark(g, skull, f.fur); g.save(); g.clip(P(skull)); drawCoat(g, f);
  // Muzzle: two soft pads, a small nose, whiskers
  if (f.coat.includes('blaze')) mark(g, 'M0,-9.6 C1.500,-5 1.500,-1 3.500,2 C7,2.500 9,5 7.500,7.500 C5,9.600 2,9.8 0,9.8 C-2,9.8 -5,9.6 -7.5,7.500 C-9,5 -7,2.500 -3.5,2 C-1.5,-1 -1.5,-5 0,-9.600Z', WHITE);
  const pad = f.coat.includes('mask') && !f.coat.includes('cap') ? shade(f.mark, 0.28) : f.soft;
  both(g, () => mark(g, E(-2.7, 5.7, 3.9, 3.1), pad)); g.restore();
  form(g, P(skull), P(skull).box, f.extra === 'robot' ? 0.9 : 0.12, f.fur, 0.62); line(g, skull, edge(f.fur), 1.8);
  const lash = pad === '#57506a' || f.fur === '#3b3d4e' ? '#d9d3e6' : alpha(OUTLINE, 0.6);
  both(g, () => line(g, 'M-7.6,5 L-15.2,3.700 M-7.4,6.700 L-14.6,8.300', lash, 0.9));
  eyes(g, c, f);
  extra?.(g, c, f, false);
  paint(g, 'M-2.2,2.9 Q0,2.2 2.200,2.9 Q1.500,4.900 0,5.200 Q-1.5,4.900 -2.2,2.900Z', f.extra === 'robot' ? DARK : '#ff7f95', 0.9, 0);
  line(g, 'M-3.4,7 Q-1.7,8.900 0,6.900 Q1.700,8.900 3.4,7', pad === '#57506a' ? '#d9d3e6' : OUTLINE, 1.25);
  g.restore();
}

// eyes: where lids close when blinking. hat: [brim height, half width] on this skull.
export const FACES = Object.fromEntries(Object.entries(CATS).map(([id, f]) => {
  const k = f.wide ? 1 + (f.wide - 1) * 0.5 : 1;
  return [id, { ...f, id, eyes: { x: 5, y: -0.9, rx: 3.5, ry: 3.7 }, wideFace: k, hat: [-6, 9.2 * k], draw: drawFace }];
}));

/** Closed eyes, laid over the face for a few frames. */
export function drawLids(g, id) {
  const f = FACES[id], { x, y, rx, ry } = f.eyes, has = (k) => f.coat.includes(k);
  g.save(); g.scale(f.wideFace, 1);
  for (const s of [-1, 1]) {
    const lid = (has('halves') && s < 0) || has('bandit') || (has('mask') && !has('cap')) || (s > 0 && has('patch')) ? f.mark : has('calico') ? (s < 0 ? f.mark2 : f.mark) : f.fur;
    mark(g, E(s * x, y, rx + 0.4, ry + 0.4), lid); line(g, `M${s * x - rx},${y + 0.6} Q${s * x},${y + 2.8} ${s * x + rx},${y + 0.6}`, lid === '#2f2b3b' ? '#d9d3e6' : OUTLINE, 1.6);
  }
  g.restore();
}

// ---------- Tail: drawn round its root so it can wag ----------
export function drawTail(g, id, c) {
  const f = FACES[id], tip = ['mask', 'cap', 'points', 'halves'].some(k => f.coat.includes(k)) || f.socks === WHITE ? (f.socks === WHITE && !f.coat.includes('calico') ? WHITE : f.mark) : null;
  const fur = c.wool || f.fur;
  if (f.tail === 'short') { cord(g, 'M0,0 C-5,1 -9,-2 -10,-7', fur, 4.6); if (tip) mark(g, E(-10, -7.2, 2.300), tip); return; }
  if (f.tail === 'full') { // a brush
    paint(g, 'M0,3 C-8,7.500 -18,4 -19,-5.500 C-19.6,-12 -16,-16.500 -12.8,-17.500 C-12,-12.500 -8.500,-10 -4,-5Z', fur);
    mark(g, 'M-18.4,-7.500 C-18.6,-12 -15.6,-15.600 -13.4,-16.300 C-13,-13.500 -11.8,-11.500 -10,-9.800 L-12.6,-7.600 L-14,-9.400 L-15.6,-6.600Z', f.extra === 'embers' || f.extra === 'flames' ? '#ffd34d' : tip || f.soft); return;
  }
  const d = 'M0,0 C-10,5 -17,0 -14,-8 C-12.5,-12 -15,-15.500 -18.500,-14.500';
  cord(g, d, fur, f.tail === 'ringed' ? 4.4 : 3.400);
  if (f.tail === 'ringed') for (const [x, y, r] of [[-6, 2.1, 1.5], [-11.8, -0.4, 1.700], [-14, -5.800, 1.700], [-13.900, -10.600, 1.700]]) mark(g, E(x, y, r * 1.05, 1.9), f.mark);
  if (tip || f.tail === 'ringed') mark(g, E(-17.300, -14.400, 1.900), tip || f.mark);
}
export const TAIL_ROOT = [-6, 9];

/** Trunk of the body with feet, before any clothes. */
export function drawBody(g, id, c) {
  const f = FACES[id], has = (k) => f.coat.includes(k), wide = f.wide || 1, trunk = 'M0,-3 C6,-3 8.500,1 9.200,6 C9.800,11.500 6,14.200 0,14.200 C-6,14.200 -9.8,11.500 -9.2,6 C-8.5,1 -6,-3 0,-3Z';
  both(g, () => paint(g, E(-4.9, 13.2, 4, 2.9), f.socks || shade(f.fur, -0.12), 1.5));
  g.save(); g.scale(wide, 1);
  mark(g, trunk, c.wool || f.fur);
  g.save(); g.clip(P(trunk));
  if (has('halves')) mark(g, 'M0,-4 L-12,-4 L-12,16 L0,16Z', f.mark);
  if (has('calico')) { mark(g, E(-8, 3, 4.500, 4), f.mark2); mark(g, E(8.500, 9, 4, 4.500), f.mark); }
  if (has('patch') || (has('cap') && !has('mask'))) mark(g, E(8.6, 5, 3.6, 5), f.mark);
  mark(g, E(0, 7.8, 5.6, 6), f.soft);
  if (has('stripes')) both(g, () => { for (const y of [2.4, 6, 9.600]) line(g, `M-10,${y} L-6.6,${y + 0.700}`, f.mark, 1.700); });
  if (has('spots')) both(g, () => { for (const [x, y] of [[-6.8, 2.500], [-7.800, 6], [-6.900, 9.500]]) mark(g, E(x, y, 1), f.mark); });
  if (has('rosettes')) both(g, () => { line(g, E(-7, 4, 1.2), f.mark, 1); line(g, E(-7.5, 8.5, 1.2), f.mark, 1); });
  if (f.extra === 'robot') { mark(g, R(-4, 4.500, 8, 6.500, 1.500), '#12303a'); mark(g, E(0, 7.8, 1.9), f.eye); }
  g.restore(); form(g, P(trunk), P(trunk).box, f.extra === 'robot' ? 0.8 : 0, c.wool || f.fur, 0.7); line(g, trunk, edge(f.fur), 1.7);
  g.restore();
}
