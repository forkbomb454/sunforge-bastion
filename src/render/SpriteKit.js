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

// ---------- Shaded primitives: everything looks like a soft, painted toy lit from the upper left ----------
export function ink(g, w = 1.8, color = OUTLINE) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}
const edges = new Map();
/** The outline of a colour: its own hue, very dark. Softer than black and still clear on grass. */
export function edge(color) {
  if (color[0] !== '#' || color.length !== 7) return OUTLINE;
  let v = edges.get(color);
  if (!v) { const [r, g, b] = rgb(color), m = (c, t) => Math.round(t + (c - t) * 0.24); edges.set(color, v = `rgb(${m(r, 22)},${m(g, 16)},${m(b, 34)})`); }
  return v;
}
const LIGHT = 'rgba(255,250,226,', WARM = 'rgba(206,112,118,', COOL = 'rgba(138,150,214,';
/**
 * Light and shade over a finished shape, whatever is painted on it.
 * Shade multiplies and light overlays, so colours get deeper and brighter instead of grey.
 * box is its rough bounding box [x, y, w, h]; gloss 0 is cloth and fur, 1 is lacquer.
 */
export function form(g, path, box, gloss = 0.35, color = '#ff8040', depth = 1) {
  const [x, y, w, h] = box, m = Math.min(w, h), R = Math.max(w, h);
  if (m < 1.6) return;
  const [cr, , cb] = rgb(color), DEEP = cr > cb + 34 ? WARM : COOL, k = Math.min(1.5, m / 15);
  g.save(); g.clip(path); g.lineJoin = 'round';
  // The far side turns away from the light, in a few soft steps
  g.globalCompositeOperation = 'multiply';
  const dg = g.createRadialGradient(x + w * 0.38, y + h * 0.28, m * 0.3, x + w * 0.42, y + h * 0.36, R * 0.8);
  dg.addColorStop(0, `${DEEP}0)`); dg.addColorStop(1, `${DEEP}${0.62 * depth})`);
  g.fillStyle = dg; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.translate(-1.5 * k, -2.1 * k); g.strokeStyle = `${DEEP}${0.15 * depth})`;
  for (const q of [8.4, 7.2, 6, 4.9, 3.8, 2.8]) { g.lineWidth = q * k; g.stroke(path); }
  g.translate(1.5 * k, 2.1 * k);
  // Light falls on the near side and catches its edge
  g.globalCompositeOperation = 'overlay';
  const lg = g.createRadialGradient(x + w * 0.32, y + h * 0.2, m * 0.04, x + w * 0.36, y + h * 0.28, R * 0.52);
  lg.addColorStop(0, `${LIGHT}0.62)`); lg.addColorStop(1, `${LIGHT}0)`);
  g.fillStyle = lg; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.globalCompositeOperation = 'source-over';
  g.translate(1.5 * k, 1.9 * k); g.strokeStyle = `${LIGHT}0.15)`;
  for (const q of [3.8, 2.7, 1.7]) { g.lineWidth = q * k; g.stroke(path); }
  g.restore();
  if (gloss > 0 && m > 5) {
    g.save(); g.clip(path); g.fillStyle = `rgba(255,255,255,${0.18 + gloss * 0.5})`;
    g.beginPath(); g.ellipse(x + w * 0.3, y + h * 0.2, w * 0.13, h * 0.07, -0.5, 0, 7); g.fill(); g.restore();
  }
}

export function ball(g, x, y, r, color, line = 1.8) {
  const rg = g.createRadialGradient(x - r * 0.36, y - r * 0.44, r * 0.05, x - r * 0.05, y - r * 0.08, r * 1.12);
  rg.addColorStop(0, shade(color, 0.62)); rg.addColorStop(0.3, shade(color, 0.2)); rg.addColorStop(0.58, color);
  rg.addColorStop(0.88, shade(color, -0.36)); rg.addColorStop(1, shade(color, -0.16)); // light bouncing back along the rim
  g.fillStyle = rg;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  if (line) ink(g, line, edge(color));
  if (line && r > 2.4) { g.fillStyle = 'rgba(255,255,255,0.72)'; g.beginPath(); g.ellipse(x - r * 0.36, y - r * 0.52, r * 0.24, r * 0.13, -0.55, 0, 7); g.fill(); }
}

export function oval(g, x, y, rx, ry, color, line = 1.8, rot = 0) {
  g.save();
  g.translate(x, y); g.rotate(rot); g.scale(1, ry / rx);
  ball(g, 0, 0, rx, color, 0);
  g.restore();
  if (line) {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ink(g, line, edge(color));
    if (Math.min(rx, ry) > 4) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x - rx * 0.34, y - ry * 0.5, rx * 0.22, ry * 0.12, -0.3, 0, 7); g.fill(); }
  }
}

export function slab(g, x, y, w, h, rad, color, line = 1.6) {
  const lg = g.createLinearGradient(x, y, x + w * 0.25, y + h);
  lg.addColorStop(0, shade(color, 0.46)); lg.addColorStop(0.28, shade(color, 0.12));
  lg.addColorStop(0.62, color); lg.addColorStop(1, shade(color, -0.4));
  g.fillStyle = lg;
  g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill();
  if (line) ink(g, line, edge(color));
}

export function poly(g, pts, fill, line = 1.6) {
  let x0 = pts[0], x1 = x0, y0 = pts[1], y1 = y0;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) { const x = pts[i], y = pts[i + 1]; g.lineTo(x, y); if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; }
  g.closePath();
  if (line && fill[0] === '#' && fill.length === 7 && Math.min(x1 - x0, y1 - y0) > 3) {
    const lg = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.45, y1); lg.addColorStop(0, shade(fill, 0.34)); lg.addColorStop(0.5, fill); lg.addColorStop(1, shade(fill, -0.3)); g.fillStyle = lg;
  } else g.fillStyle = fill;
  g.fill();
  if (line) ink(g, line, edge(fill));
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
