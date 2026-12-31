// Drawing helpers, and the cache that paints each sprite only once.
// Shaded art (gradients, rims, outlines) is painted once into an offscreen canvas and then
// blitted every frame, so rich units cost one drawImage each instead of dozens of path fills.

export const OUTLINE = '#1a1f2b';
/** Lettering on the field: the same face as the interface. */
export const FONT = "'Lalezar', 'Baloo Bhaijaan 2', system-ui, sans-serif";

const PX_PER_UNIT = 2.5;    // sharp at the 2x backing scale used on phones
const MAX_SPRITES = 520;
const cache = new Map();
let clock = 0;

/** Drops the sprites that have gone unused the longest once the cache is full. */
function evict() {
  const old = [...cache.entries()].sort((a, b) => a[1].used - b[1].used);
  for (let i = 0; i < old.length >> 3; i++) cache.delete(old[i][0]);
}

/**
 * Get (or bake) a square sprite centred on the origin.
 * @param key  unique cache key
 * @param half half-extent in world units
 * @param paint (g) => void, drawing in world units around 0,0
 */
export function sprite(key, half, paint) {
  if (vector) return { half, paint };
  let s = cache.get(key);
  if (s) { s.used = ++clock; return s; }
  const c = document.createElement('canvas');
  const px = Math.max(2, Math.ceil(half * 2 * PX_PER_UNIT));
  c.width = c.height = px;
  const g = c.getContext('2d');
  g.scale(px / (half * 2), px / (half * 2));
  g.translate(half, half);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  paint(g);
  s = { c, half, used: ++clock };
  if (cache.size >= MAX_SPRITES) evict();
  cache.set(key, s);
  return s;
}

let bench = null;
/**
 * Like sprite(), but keeps only the painted part. The animals leave most of their square empty,
 * and copying empty pixels every frame costs as much as copying full ones.
 */
export function cutout(key, half, paint) {
  if (vector) return { half, paint };
  let s = cache.get(key);
  if (s) { s.used = ++clock; return s; }
  bench ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const px = Math.ceil(half * 2 * PX_PER_UNIT), g = bench;
  g.canvas.width = g.canvas.height = px; // also clears it
  g.scale(px / (half * 2), px / (half * 2)); g.translate(half, half);
  g.lineJoin = 'round'; g.lineCap = 'round';
  paint(g);
  const a = new Uint32Array(g.getImageData(0, 0, px, px).data.buffer);
  let x0 = px, y0 = px, x1 = 0, y1 = 0;
  for (let y = 0, i = 0; y < px; y++) for (let x = 0; x < px; x++, i++) if (a[i] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), c = document.createElement('canvas'), u = half * 2 / px;
  c.width = w; c.height = h;
  if (x1 >= x0) c.getContext('2d').drawImage(g.canvas, x0, y0, w, h, 0, 0, w, h);
  s = { c, half, box: [x0 * u - half, y0 * u - half, w * u, h * u], used: ++clock };
  if (cache.size >= MAX_SPRITES) evict();
  cache.set(key, s);
  return s;
}

let vector = false;
/** Runs fn with every sprite drawn as shapes instead of cached pixels: sharp at any size, for large portraits. */
export function drawSharp(fn) {
  vector = true;
  try { fn(); } finally { vector = false; }
}

export function blit(ctx, s, scale = 1) {
  if (s.paint) {
    ctx.save(); ctx.scale(scale, scale); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    s.paint(ctx); ctx.restore();
    return;
  }
  if (s.box) { const [x, y, w, h] = s.box; ctx.drawImage(s.c, x * scale, y * scale, w * scale, h * scale); return; }
  const h = s.half * scale;
  ctx.drawImage(s.c, -h, -h, h * 2, h * 2);
}

/** Fast positioned blit: skips save/restore unless the sprite is rotated. */
export function put(ctx, s, x, y, k = 1, rot = 0, a = 1) {
  if (a <= 0.01 || k <= 0) return;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * (a < 1 ? a : 1);
  const h = s.half * k;
  if (rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.drawImage(s.c, -h, -h, h * 2, h * 2);
    ctx.restore();
  } else ctx.drawImage(s.c, x - h, y - h, h * 2, h * 2);
  ctx.globalAlpha = prev;
}

/** White-hot copy of a sprite for hit flashes. */
export function flashSprite(key, base) {
  return sprite(key, base.half, (g) => {
    g.drawImage(base.c, -base.half, -base.half, base.half * 2, base.half * 2);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255,252,240,0.78)';
    g.fillRect(-base.half, -base.half, base.half * 2, base.half * 2);
  });
}

// ---------- Color ----------
const rgbMemo = new Map();
function rgb(hex) {
  let v = rgbMemo.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = [n >> 16, (n >> 8) & 255, n & 255];
    rgbMemo.set(hex, v);
  }
  return v;
}
/** amt > 0 mixes toward white, amt < 0 toward a deep navy (never muddy black). */
export function shade(hex, amt) {
  const [r, g, b] = rgb(hex);
  const t = amt > 0 ? [255, 255, 255] : [16, 20, 40];
  const k = Math.abs(amt);
  const m = (a, i) => Math.round(a + (t[i] - a) * k);
  return `#${((1 << 24) | (m(r, 0) << 16) | (m(g, 1) << 8) | m(b, 2)).toString(16).slice(1)}`;
}
export function alpha(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Pushes a color toward a brighter, more saturated toy-like tone. */
const vividMemo = new Map();
export function vivid(hex, sat = 1.35, lift = 0.1) {
  const key = `${hex}${sat}${lift}`;
  let v = vividMemo.get(key);
  if (!v) { v = boost(hex, sat, lift); vividMemo.set(key, v); }
  return v;
}
function boost(hex, sat, lift) {
  const [r, g, b] = rgb(hex);
  const l = (r + g + b) / 3;
  const m = (c) => Math.max(0, Math.min(255, Math.round((l + (c - l) * sat) * (1 + lift) + 255 * lift * 0.35)));
  return `#${((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)).toString(16).slice(1)}`;
}

// ---------- Shaded primitives (light from top-left) ----------
export function ink(g, w = 1.8, color = OUTLINE) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}

export function ball(g, x, y, r, color, line = 1.8) {
  const rg = g.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r * 1.05);
  rg.addColorStop(0, shade(color, 0.55));
  rg.addColorStop(0.38, shade(color, 0.12));
  rg.addColorStop(1, shade(color, -0.38));
  g.fillStyle = rg;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  if (line) ink(g, line);
}

export function oval(g, x, y, rx, ry, color, line = 1.8, rot = 0) {
  g.save();
  g.translate(x, y); g.rotate(rot); g.scale(1, ry / rx);
  ball(g, 0, 0, rx, color, 0);
  g.restore();
  if (line) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ink(g, line); }
}

export function slab(g, x, y, w, h, rad, color, line = 1.6) {
  const lg = g.createLinearGradient(0, y, 0, y + h);
  lg.addColorStop(0, shade(color, 0.36));
  lg.addColorStop(0.45, color);
  lg.addColorStop(1, shade(color, -0.36));
  g.fillStyle = lg;
  g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill();
  if (line) ink(g, line);
}

export function poly(g, pts, fill, line = 1.6) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = fill; g.fill();
  if (line) ink(g, line);
}

export function ngon(g, n, r, rot = 0, x = 0, y = 0) {
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + rot;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

export function star(g, points, outer, inner, rot = 0) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points + rot;
    const r = i % 2 ? inner : outer;
    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}

export function gem(g, x, y, r, color, line = 1.2) {
  poly(g, [x + r, y, x, y + r, x - r, y, x, y - r], color, line);
  poly(g, [x, y - r * 0.7, x + r * 0.25, y, x - r * 0.6, y], shade(color, 0.6), 0);
}

/** Soft additive glow sprite. */
export function glow(color) {
  return sprite(`glow:${color}`, 16, (g) => {
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 16);
    rg.addColorStop(0, alpha(color, 0.95));
    rg.addColorStop(0.35, alpha(color, 0.42));
    rg.addColorStop(1, alpha(color, 0));
    g.fillStyle = rg;
    g.fillRect(-16, -16, 32, 32);
  });
}
