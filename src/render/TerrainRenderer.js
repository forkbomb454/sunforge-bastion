// The ground, water, plants, light and weather of each map.
// Static ground is painted once at display resolution; only things that move are drawn per frame.

import { WORLD } from '../config/balance.js';
import { sprite, blit, ball, oval, slab, poly, ngon, star, gem, glow, ink, shade, alpha, vivid, edge, OUTLINE, FONT } from './SpriteKit.js';
import { distToSegment as segInfo } from '../engine/PathSystem.js';
import { SCENES, paintLandmark } from './Scenery.js';

const W = WORLD.WIDTH, H = WORLD.HEIGHT;
const distToSegment = (...a) => segInfo(...a).d;

/** ground: 3-stop light-to-dark, road: rim/surface/highlight, leaf: tree tones */
const BIOMES = {
  meadow:  { ground: ['#a4e05a', '#7ccb45', '#55ae3c'], road: ['#a8713a', '#e9c07c', '#f7dca4'], leaf: ['#2f8f3a', '#4fbf47', '#a6ea62'], tree: 'round', deco: 'flower', deco2: ['#fff3f0', '#ffd94a', '#ff7fa0'], glow: '#fff6b0' },
  river:   { ground: ['#b4e36a', '#84cb52', '#4fae58'], road: ['#9b6a3c', '#e6c48c', '#f8e3b4'], leaf: ['#2a8a4e', '#46b865', '#9be87c'], tree: 'round', deco: 'flower', deco2: ['#ffffff', '#ffe04f', '#7fd0ff'], glow: '#fff6b0' },
  autumn:  { ground: ['#f2c65c', '#e0a042', '#c27a34'], road: ['#83502d', '#d9a56a', '#f0c78e'], leaf: ['#b8431f', '#ec7a2a', '#ffc142'], tree: 'round', deco: 'leaf', deco2: ['#ff7a2a', '#d8402a', '#ffd04a'], glow: '#ffd27a' },
  canyon:  { ground: ['#f6c07a', '#e59a55', '#c4713c'], road: ['#7c4530', '#c98f66', '#e6b48a'], leaf: ['#3f8a4a', '#5cb35a', '#a4e07a'], tree: 'cactus', deco: 'rock', deco2: ['#b8683c', '#d98a55', '#8f4c30'], glow: '#ffd9a0' },
  alpine:  { ground: ['#f4fcff', '#cfeafa', '#9fcdea'], road: ['#5f7f9c', '#b9d2e4', '#e2f1fa'], leaf: ['#2c7a74', '#46a596', '#f2fdff'], tree: 'pine', deco: 'snow', deco2: ['#ffffff', '#bfe9ff', '#8fd4f7'], glow: '#d8f6ff' },
  brass:   { ground: ['#eccb86', '#d3a55c', '#a97a42'], road: ['#5a4634', '#a08a72', '#c6b196'], leaf: ['#2f8a62', '#48b57c', '#9ae8a4'], tree: 'planter', deco: 'tile', deco2: ['#f7d584', '#b98236', '#7f5426'], glow: '#ffd36a' },
  bayou:   { ground: ['#6fcf7a', '#3fa56a', '#227a5c'], road: ['#4a4a34', '#96905c', '#bdb67c'], leaf: ['#13694f', '#23946a', '#5ee09a'], tree: 'mushroom', deco: 'flower', deco2: ['#6ff5dc', '#c98bff', '#aaff70'], glow: '#7dffcf' },
  ruins:   { ground: ['#c9dd8a', '#9cc06a', '#6b9a5a'], road: ['#7b6f58', '#cfc3a2', '#ebe2c6'], leaf: ['#2f7f52', '#4cab66', '#a5e384'], tree: 'round', deco: 'tile', deco2: ['#e7dcb8', '#bfae84', '#fff3c4'], glow: '#fff0b0' },
  volcano: { ground: ['#7d5560', '#5c3d4c', '#3e2a3a'], road: ['#2b1d28', '#8a6a66', '#a98a80'], leaf: ['#7a2c22', '#c8482c', '#ff9a3c'], tree: 'charred', deco: 'lava', deco2: ['#ff7a2c', '#ffc23e', '#ff4a26'], glow: '#ff9a4a' },
  citadel: { ground: ['#a9bccb', '#8098ad', '#5d7690'], road: ['#4a5262', '#a7adb8', '#c9ced8'], leaf: ['#2c7a5a', '#44a274', '#95dba2'], tree: 'planter', deco: 'tile', deco2: ['#c9d6e2', '#6f879d', '#f2c65c'], glow: '#ffe2a0' },
  conduit: { ground: ['#4d7fa6', '#33608c', '#224470'], road: ['#1f3654', '#6f93b4', '#9dbdd8'], leaf: ['#1f8f9a', '#35c4c0', '#9dfff0'], tree: 'crystal', deco: 'circuit', deco2: ['#5ff5e4', '#ffe14f', '#8fd4ff'], glow: '#7dfff0' },
  eclipse: { ground: ['#7a5596', '#573c7c', '#38285c'], road: ['#2a1f44', '#8f78a8', '#b9a2cc'], leaf: ['#5a2f8a', '#8a4fc4', '#e0a4ff'], tree: 'crystal', deco: 'lava', deco2: ['#ffb52e', '#c98bff', '#ff7a4a'], glow: '#ffc86a' }
};
const stillQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const GRASSY = new Set(['meadow', 'river', 'autumn', 'bayou', 'ruins']);
const DARK_BIOMES = new Set(['volcano', 'eclipse', 'conduit', 'bayou']);

function insideWaterEllipse(w, x, y, pad = 0) {
  if (!w) return false;
  const nx = (x - w.x) / Math.max(1, w.rx + pad), ny = (y - w.y) / Math.max(1, w.ry + pad);
  return nx * nx + ny * ny <= 1;
}

// ---------- Trees (baked) ----------
function paintTree(g, kind, L, v) {
  const [d, m, t] = L;
  if (kind === 'pine') {
    slab(g, -3, 12, 6, 9, 2, '#8a5a3a', 1.8);
    for (let i = 0; i < 3; i++) { const y = 14 - i * 11, w = 20 - i * 4.5; poly(g, [0, y - 21, w, y, w * 0.35, y - 3, -w * 0.35, y - 3, -w, y], i % 2 ? m : d, 2.2); poly(g, [0, y - 21, w * 0.5, y - 10.5, w * 0.14, y - 12, -w * 0.2, y - 9, -w * 0.5, y - 10.5], t, 1); }
  } else if (kind === 'cactus') {
    for (const [x, y, w, h] of [[-5.5, -20, 11, 40], [-17, -7, 8, 15], [9, -12, 8, 17]]) slab(g, x, y, w, h, 5, m, 2);
    slab(g, -14, 3, 11, 6.5, 3, m, 1.8); slab(g, 4, 0, 11, 6.5, 3, m, 1.8);
    for (const x of [-2, 2]) for (let y = -14; y < 16; y += 7) { g.fillStyle = t; g.fillRect(x, y, 1.6, 3); }
    star(g, 6, 6, 2.6); g.save(); g.translate(0, -21); g.fillStyle = '#ff7fb0'; star(g, 6, 6, 2.8); g.fill(); ink(g, 1.3); g.restore();
  } else if (kind === 'mushroom') {
    slab(g, -5, -2, 10, 21, 4, '#efe6c8', 2); g.beginPath(); g.moveTo(-22, 1); g.quadraticCurveTo(-19, -23, 0, -23); g.quadraticCurveTo(19, -23, 22, 1); g.quadraticCurveTo(0, 8, -22, 1); g.closePath();
    const lg = g.createLinearGradient(0, -22, 0, 6); lg.addColorStop(0, v % 2 ? '#d9a0ff' : t); lg.addColorStop(1, v % 2 ? '#7a3fc0' : d); g.fillStyle = lg; g.fill(); ink(g, 2.4);
    for (const [x, y, r] of [[-9, -9, 3.6], [4, -15, 3], [11, -5, 3.2], [-1, -4, 2.2]]) ball(g, x, y, r, '#eafff2', 1.1);
  } else if (kind === 'crystal') {
    for (const [x, h, w, r] of [[-10, 24, 6, -0.3], [10, 27, 6.5, 0.28], [0, 38, 8.5, 0]]) { g.save(); g.translate(x, 15); g.rotate(r); poly(g, [0, -h, w, -h * 0.66, w * 0.8, 0, -w * 0.8, 0, -w, -h * 0.66], m, 2.2); poly(g, [0, -h, 0, 0, -w * 0.8, 0, -w, -h * 0.66], t, 0); g.restore(); }
  } else if (kind === 'charred') {
    for (const q of [[0, 18, 0, -4, -9, -19], [0, -4, 11, -17], [-4, -11, -15, -13], [5, -10, 7, -24]]) { g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); ink(g, 8.5); ink(g, 4.6, '#5a3b40'); }
    for (const [x, y] of [[-9, -20], [11, -18], [-16, -13], [7, -25]]) ball(g, x, y, 3.4, t, 1.3);
  } else {
    if (kind === 'planter') { slab(g, -15, 6, 30, 14, 3, '#b06f3a', 2.2); slab(g, -17, 3, 34, 6, 2.5, '#e3a553', 1.8); }
    else slab(g, -4, 8, 8, 13, 3, '#8a5a34', 2);
    const p = [[-12, 0, 11], [12, 1, 11], [0, 5, 12], [-7, -11, 11.5], [8, -11, 11], [0, -5, 13]];
    g.fillStyle = edge(d); for (const [x, y, r] of p) { g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fill(); }
    p.forEach(([x, y, r], i) => ball(g, x, y, r, i < 3 ? d : m, 0));
    for (const [x, y, r] of [[-8, -14, 6], [4, -14, 5], [-3, -6, 4.6], [10, -9, 3.6]]) { g.fillStyle = alpha(t, 0.85); g.beginPath(); g.ellipse(x, y, r, r * 0.7, -0.5, 0, 7); g.fill(); }
    if (kind === 'round' && v % 2) for (const [x, y] of [[-12, -3], [6, -2], [11, -13]]) ball(g, x, y, 2.6, '#ff5a50', 1);
  }
}

// ---------- Destructible obstacle props ----------
const PROP_KINDS = [[/crate|cart|wreck/i, 'crate'], [/pillar|obelisk|relay/i, 'pillar'], [/ice|glacier|frost|shard/i, 'ice'], [/gear|piston/i, 'gear'], [/stump|root/i, 'stump']];
function paintProp(g, label) {
  const k = (PROP_KINDS.find(([re]) => re.test(label)) || [0, 'rock'])[1];
  if (k === 'crate') { slab(g, -15, -14, 30, 28, 3, '#c98a45', 2.4); for (const y of [-14, 8]) slab(g, -16.5, y, 33, 6, 2, '#e7b25f', 1.7); g.beginPath(); g.moveTo(-12, 7); g.lineTo(12, -7); ink(g, 5.5); ink(g, 3, '#e7b25f'); }
  else if (k === 'pillar') { slab(g, -14, 8, 28, 9, 3, '#cfc3a2', 2.2); slab(g, -9, -16, 18, 26, 2, '#e8dec2', 2.2); for (const x of [-4, 2]) { g.fillStyle = 'rgba(110,95,60,0.35)'; g.fillRect(x, -13, 2.4, 21); } slab(g, -13, -21, 26, 7, 2.5, '#f0c75a', 2); }
  else if (k === 'ice') { for (const [x, h, w] of [[-10, 20, 7], [9, 24, 7], [0, 36, 9]]) { poly(g, [x, 16 - h, x + w, 16, x - w, 16], '#2f8fdc', 2.8); poly(g, [x, 16 - h, x - w * 0.1, 16, x - w, 16], '#8fdcff', 0); poly(g, [x, 16 - h, x - w * 0.42, 16, x - w * 0.72, 16], '#f0fcff', 0); } }
  else if (k === 'gear') { star(g, 9, 19, 14.5); g.fillStyle = '#d9a23e'; g.fill(); ink(g, 2.4); ball(g, 0, 0, 10.5, '#b87a2c', 1.8); ball(g, 0, 0, 4, '#4a3a2a', 1.6); }
  else if (k === 'stump') { for (const a of [0.5, 2.2, 3.7, 5.3]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 20, Math.sin(a) * 17); ink(g, 9); ink(g, 5.4, '#7d5233'); } ball(g, 0, 0, 13, '#95643d', 2.2); ball(g, 0, -1.5, 9.5, '#e2b57c', 1.4); g.beginPath(); g.arc(0, -1.5, 5, 0, 7); ink(g, 1.2, '#a87746'); }
  else { poly(g, [-18, 8, -14, -9, -3, -17, 11, -13, 18, 2, 13, 14, -8, 15], '#8f8a86', 2.4); poly(g, [-14, -9, -3, -17, 11, -13, 3, -5, -8, -2], '#c9c4bc', 0); poly(g, [18, 2, 13, 14, 4, 15, 3, -5, 11, -13], '#6e6a6c', 0); for (const [x, y] of [[-9, -10], [-3, -13], [4, -11]]) ball(g, x, y, 3.4, '#6fbf4a', 0); }
}

export class TerrainRenderer {
  constructor() {
    this.cacheKey = null;
    this.cacheCanvas = null;
    this.weather = [];
    this.splashes = [];
    this.time = 0;
    this.scale = 1;
  }

  /** Ground is rebuilt only when the map or the backing resolution changes. */
  setScale(s) { this.scale = s; }

  initWeather(map) {
    const kind = map.weather || 'pollen';
    const count = { rain: 64, snow: 52, embers: 46, leaves: 26, pollen: 26, dust: 26, spores: 30, sparks: 28 }[kind] || 26;
    this.weather = [];
    for (let i = 0; i < count; i++) {
      const z = 0.55 + Math.random() * 0.75; // parallax depth
      this.weather.push({
        x: Math.random() * W, y: Math.random() * H, z, ph: Math.random() * 6.28, c: i % 3,
        vx: kind === 'rain' ? -70 : kind === 'leaves' ? 26 + Math.random() * 22 : kind === 'dust' ? 46 + Math.random() * 30 : (Math.random() - 0.5) * 14,
        vy: kind === 'embers' ? -(24 + Math.random() * 34) : kind === 'sparks' ? -(14 + Math.random() * 20) : kind === 'rain' ? 430 : kind === 'snow' ? 32 + Math.random() * 26 : kind === 'leaves' ? 22 + Math.random() * 14 : (Math.random() - 0.5) * 10,
        fall: H * (0.15 + Math.random() * 0.85)
      });
    }
    this.splashes = [];
  }

  buildCache(map) {
    if (typeof document === 'undefined') return;
    this.cacheKey = `${map.id}@${this.scale}`;
    const scene = this.scene = SCENES[map.id] || null; // only the featured maps have one
    this.biome = { ...(BIOMES[map.biome] || BIOMES.meadow), ...scene?.look };
    this.firedAt = -99; this.lastFlash = 0;
    const B = this.biome;
    const c = this.cacheCanvas || document.createElement('canvas');
    c.width = Math.round(W * this.scale); c.height = Math.round(H * this.scale);
    const g = c.getContext('2d');
    g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    g.lineJoin = 'round'; g.lineCap = 'round';

    let seed = 1337;
    for (let i = 0; i < map.id.length; i++) seed = (seed * 31 + map.id.charCodeAt(i)) >>> 0;
    const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const tw = map.trackWidth || 40;
    const roadGap = (x, y) => { let d = 1e9; for (const p of map.paths) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, distToSegment(x, y, p[i].x, p[i].y, p[i + 1].x, p[i + 1].y)); return d - tw / 2; };

    // 1. Ground: soft light falling from the top-left
    const bg = g.createLinearGradient(0, 0, W * 0.8, H);
    bg.addColorStop(0, B.ground[0]); bg.addColorStop(0.5, B.ground[1]); bg.addColorStop(1, B.ground[2]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    this.paintTurf(g, map, B);
    // Painterly blotches
    for (let i = 0; i < 70; i++) {
      const x = rand() * W, y = rand() * H, r = 26 + rand() * 74;
      // Soft rises and hollows
      const px = x + (rand() - 0.5) * r, py = y + (rand() - 0.5) * r * 0.5, rr = r * (0.9 + rand() * 0.6), tone = i % 2 ? shade(B.ground[0], 0.12) : B.ground[2];
      g.save(); g.translate(px, py); g.scale(1, 0.55); const sg = g.createRadialGradient(0, 0, 0, 0, 0, rr); sg.addColorStop(0, alpha(tone, 0.34)); sg.addColorStop(1, alpha(tone, 0)); g.fillStyle = sg; g.fillRect(-rr, -rr, rr * 2, rr * 2); g.restore();
    }
    if (scene) scene.floor(g, map, rand); else this.paintBiomeFloor(g, map, B, rand);

    // 2. Water basin
    if (map.water) this.paintBasin(g, map.water, B);
    if (scene?.bank) scene.bank(g, map.water, rand);

    // 3. Roads: drop shadow, dark rim, packed surface, sunlit crown, pebbles
    const lane = (pts, w, col, dy = 0) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y + dy)); g.stroke(); };
    const roads = (w, col, dy) => { for (const p of map.paths) lane(p, w, col, dy); };
    for (const w of [24, 20, 16, 12]) roads(tw + w, 'rgba(16,18,34,0.085)', 3);
    roads(tw + 8, edge(B.road[0]), 1); roads(tw + 5, B.road[0]);
    // The surface lies a little lower than the ground: dark under the near bank, bright in the middle
    for (let i = 0; i <= 6; i++) roads(tw + 1 - i * 1.9, shade(B.road[1], -0.3 + i * 0.05), i * 0.55);
    for (let i = 0; i < 6; i++) roads(tw * (0.66 - i * 0.1), alpha(B.road[2], 0.17), 1);
    this.paintGrit(g, map, B, lane, tw);
    const dressed = new Set(); // lanes that share a stretch of road dress it once
    for (const pts of map.paths) for (let i = 0; i < pts.length - 1; i++) {
      if (scene) { const id = `${pts[i].x},${pts[i].y},${pts[i + 1].x},${pts[i + 1].y}`; if (dressed.has(id)) continue; dressed.add(id); }
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / (len || 1), uy = (b.y - a.y) / (len || 1);
      for (let d = 8; d < len; d += 11 + rand() * 13) {
        const off = (rand() - 0.5) * (tw - 13), x = a.x + ux * d - uy * off, y = a.y + uy * d + ux * off, r = 1.4 + rand() * 2.8;
        g.fillStyle = shade(B.road[1], -0.24); g.beginPath(); g.ellipse(x, y + 1, r, r * 0.7, 0, 0, 7); g.fill();
        g.fillStyle = shade(B.road[1], 0.32); g.beginPath(); g.ellipse(x, y, r * 0.85, r * 0.55, 0, 0, 7); g.fill();
      }
      // Curb stones and tufts breaking the road edge
      for (let d = 14; d < len - 6; d += 26 + rand() * 30) {
        const s = rand() > 0.5 ? 1 : -1, off = s * (tw / 2 + 4), x = a.x + ux * d - uy * off, y = a.y + uy * d + ux * off;
        if (roadGap(x, y) < 1 || insideWaterEllipse(map.water, x, y, 6)) continue;
        if (rand() > 0.45) { g.save(); g.translate(x, y); ball(g, 0, 0, 2.6 + rand() * 2.4, shade(B.road[0], 0.45), 1.3); g.restore(); }
        else { g.save(); g.translate(x, y); blit(g, this.tuft(map.biome, B)); g.restore(); }
      }
    }
    if (GRASSY.has(map.biome)) this.paintVerge(g, map, B, tw, roadGap);
    this.drawBridges(g, map);

    // 4. High-ground plateaus
    for (const p of (map.elevatedPads || [])) {
      g.fillStyle = 'rgba(12,20,34,0.28)'; g.beginPath(); g.ellipse(p.x + 3, p.y + 12, p.r + 6, p.r + 2, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(p.x, p.y + 8, p.r + 2, p.r, 0, 0, 7); g.fillStyle = '#8f7f68'; g.fill(); ink(g, 2.4);
      for (let i = 0; i < 9; i++) { const t = 0.35 + i * 0.3; g.beginPath(); g.moveTo(p.x + Math.cos(t) * (p.r + 1), p.y + Math.sin(t) * p.r); g.lineTo(p.x + Math.cos(t) * (p.r + 2), p.y + 8 + Math.sin(t) * p.r); ink(g, 1.3, 'rgba(40,30,20,0.5)'); }
      const pg = g.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r); pg.addColorStop(0, '#f8eed2'); pg.addColorStop(1, '#c3b28e');
      g.beginPath(); g.ellipse(p.x, p.y, p.r + 1, p.r - 1, 0, 0, 7); g.fillStyle = pg; g.fill(); ink(g, 2.4);
      g.beginPath(); g.ellipse(p.x, p.y, p.r - 6, p.r - 8, 0, 0, 7); ink(g, 2.4, '#f0b83a');
      poly(g, [p.x, p.y - 7, p.x + 7, p.y + 3, p.x, p.y, p.x - 7, p.y + 3], '#ffd34d', 1.5);
    }

    // 5. Ground decorations, kept off roads and out of water; deliberately small so they never look like blockers
    this.flowers = [];
    for (let i = 0; i < 120; i++) {
      const x = 14 + rand() * (W - 28), y = 14 + rand() * (H - 28);
      if (roadGap(x, y) < 10 || insideWaterEllipse(map.water, x, y, 14) || (map.elevatedPads || []).some(p => Math.hypot(p.x - x, p.y - y) < p.r + 10)) continue;
      if (scene && (map.trees.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 14) || (scene.fewDeco && i % 3 !== 0 && i % 2))) continue;
      if (i % 3 === 0) { if (!scene || this.flowers.length < scene.flowers) this.flowers.push({ x, y, ph: rand() * 6.28, v: i % 9 / 3 | 0 }); continue; }
      g.save(); g.translate(x, y);
      if (i % 3 === 1) blit(g, this.tuft(map.biome, B)); else blit(g, this.deco(map.biome, B, i % 5), 0.75 + rand() * 0.5);
      g.restore();
    }

    // 6. Tree shadows are static, crowns sway live
    for (const t of (map.trees || [])) { if (t.kind) { paintLandmark(g, t); continue; } // A long soft shadow away from the sun
      g.save(); g.translate(t.x + t.r * 0.62, t.y + t.r * 0.95); g.rotate(0.22); g.scale(1, 0.42); const sg = g.createRadialGradient(0, 0, t.r * 0.25, 0, 0, t.r * 1.6); sg.addColorStop(0, 'rgba(14,20,44,0.5)'); sg.addColorStop(0.55, 'rgba(14,20,44,0.3)'); sg.addColorStop(1, 'rgba(14,20,44,0)'); g.fillStyle = sg; g.fillRect(-t.r * 1.7, -t.r * 1.7, t.r * 3.4, t.r * 3.4); g.restore();
    }

    // Sunlight pours in from the upper left and leaves the far corner cooler
    g.save(); g.globalCompositeOperation = 'soft-light';
    const sun = g.createRadialGradient(W * 0.2, -H * 0.1, 30, W * 0.3, H * 0.1, W * 0.95); sun.addColorStop(0, 'rgba(255,246,196,0.72)'); sun.addColorStop(0.5, 'rgba(255,240,190,0.12)'); sun.addColorStop(1, 'rgba(40,30,110,0.42)');
    g.fillStyle = sun; g.fillRect(0, 0, W, H); g.restore();

    // 7. Colored vignette frames the field without dulling it
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.66);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, alpha(shade(B.ground[2], -0.55), 0.38));
    g.fillStyle = vg; g.fillRect(0, 0, W, H);

    this.cacheCanvas = c;
    // Water sparkle anchor points away from bridges
    this.glints = [];
    if (map.water) for (let i = 0; i < 26; i++) {
      const a = rand() * 6.28, r = Math.sqrt(rand()) * 0.86, x = map.water.x + Math.cos(a) * map.water.rx * r, y = map.water.y + Math.sin(a) * map.water.ry * r;
      if (roadGap(x, y) > 6) this.glints.push({ x, y, ph: rand() * 6.28 });
    }
    this.initWeather(map);
  }

  /** Blades of grass, or grains on bare ground: fine enough to read as a surface, never as objects. */
  paintTurf(g, map, B) {
    let s = 97; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, grass = GRASSY.has(map.biome);
    const tones = [alpha(shade(B.ground[0], 0.28), 0.42), alpha(shade(B.ground[2], -0.12), 0.34), alpha(B.ground[0], 0.5), alpha(shade(B.ground[1], -0.2), 0.3)];
    for (let q = 0; q < 4; q++) {
      g.strokeStyle = g.fillStyle = tones[q]; g.lineWidth = grass ? 1.5 : 1; g.beginPath();
      for (let i = 0; i < (grass ? 1050 : 620); i++) {
        const x = rnd() * W, y = rnd() * H, h = 3.5 + rnd() * 4.5, l = (rnd() - 0.5) * 4;
        if (grass) { g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.2, y - h * 0.6, x + l, y - h); } else { const r = 0.5 + rnd() * 1.1; g.moveTo(x + r, y); g.ellipse(x, y, r * 1.5, r, 0, 0, 7); }
      }
      if (grass) g.stroke(); else g.fill();
    }
  }

  /** Wheel ruts and fine grit on the road. */
  paintGrit(g, map, B, lane, tw) {
    for (const p of map.paths) for (const off of [-0.2, 0.2]) { g.save(); g.translate(off * tw * 0.7, off * tw * 0.7); lane(p, 2.6, alpha(shade(B.road[1], -0.35), 0.1)); g.restore(); }
    let s = 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const tone of [alpha(shade(B.road[1], -0.42), 0.34), alpha(shade(B.road[2], 0.3), 0.5)]) {
      g.fillStyle = tone; g.beginPath();
      for (const pts of map.paths) for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
        for (let d = 0; d < len; d += 3.2) { const o = (rnd() - 0.5) * (tw - 5), r = 0.4 + rnd() * 0.8, x = a.x + ux * d - uy * o, y = a.y + uy * d + ux * o; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
      }
      g.fill();
    }
  }

  /** Grass hangs over the edge of the road, so no border looks drawn with a ruler. */
  paintVerge(g, map, B, tw, roadGap) {
    let s = 53; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const tones = [shade(B.ground[2], -0.22), B.ground[2], B.ground[1], shade(B.ground[0], 0.1)];
    tones.forEach((tone, q) => {
      g.fillStyle = tone; g.beginPath();
      for (const pts of map.paths) for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
        for (let d = rnd() * 6; d < len; d += 6.5) for (const side of [-1, 1]) {
          // Clumps with gaps between them
          if (Math.sin((a.x + ux * d) * 0.071 + side * 2) + Math.sin((a.y + uy * d) * 0.093 + d * 0.045) + rnd() * 1.1 < 0.35) continue;
          const o = side * (tw / 2 + 4.5 + rnd() * 2.5), x = a.x + ux * d - uy * o, y = a.y + uy * d + ux * o;
          if (roadGap(x, y) < 3.4 || insideWaterEllipse(map.water, x, y, 12)) continue;
          // Blades lean towards the road and upwards
          const reach = 4.5 + rnd() * 4 - q * 0.6, lx = x + uy * side * reach * 0.75 + (rnd() - 0.5) * 3, down = -ux * side, ly = y + down * reach * (down > 0.3 ? 0.95 : 0.6) - (down > 0.3 ? 0 : 2.4), px = ux * 1.7, py = uy * 1.7;
          g.moveTo(x - px, y - py); g.quadraticCurveTo((x + lx) / 2 - px, (y + ly) / 2 - py - 1, lx, ly); g.quadraticCurveTo((x + lx) / 2 + px, (y + ly) / 2 + py - 1, x + px, y + py);
        }
      }
      g.fill();
    });
  }

  tuft(id, B) {
    return sprite(`tuft:${this.scene?.look ? this.scene.look.ground[0] : id}`, 9, (g) => {
      const cold = id === 'alpine', c = B.leaf;
      for (const [x, h, k] of [[-4, 6, 0], [4, 6.5, 0], [-1.6, 9, 1], [2, 8.5, 1]]) { g.beginPath(); g.moveTo(x * 0.5 - 1.4, 5); g.quadraticCurveTo(x * 0.6, 5 - h * 0.6, x * 1.3, 5 - h); g.quadraticCurveTo(x * 0.9 + 1, 5 - h * 0.4, x * 0.5 + 1.6, 5); g.closePath(); g.fillStyle = k ? (cold ? '#dff6ff' : c[2]) : c[1]; g.fill(); ink(g, 0.9, alpha(shade(c[0], -0.3), 0.8)); }
    });
  }

  deco(id, B, v) {
    return sprite(`deco:${this.scene?.look?.deco2 ? this.scene.look.ground[0] : id}:${v}`, 13, (g) => {
      const col = B.deco2[v % 3];
      if (B.deco === 'flower') { for (let k = 0; k < 3; k++) { const x = (k - 1) * 6.5, y = (k % 2) * 5 - 2; for (let i = 0; i < 5; i++) ball(g, x + Math.cos(i * 1.257) * 2.3, y + Math.sin(i * 1.257) * 2.3, 1.7, B.deco2[(v + k) % 3], 0); ball(g, x, y, 1.4, '#ffb52e', 0); } }
      else if (B.deco === 'leaf') { for (let k = 0; k < 3; k++) { g.save(); g.translate((k - 1) * 7, (k % 2) * 6 - 2); g.rotate(k * 1.3 + v); oval(g, 0, 0, 4, 2.2, B.deco2[(k + v) % 3], 0.9); g.restore(); } }
      else if (B.deco === 'snow') { oval(g, 0, 2, 11, 5, '#ffffff', 0); oval(g, -3, -1, 6, 3.6, '#ffffff', 0); if (v % 2) poly(g, [5, -8, 8, 2, 2, 2], '#9fe2ff', 1.2); }
      else if (B.deco === 'lava') { g.beginPath(); g.moveTo(-10, 2); g.lineTo(-4, -3); g.lineTo(1, 2); g.lineTo(6, -2); g.lineTo(10, 3); ink(g, 4.6, 'rgba(20,10,18,0.7)'); ink(g, 2.4, col); }
      else if (B.deco === 'circuit') { g.beginPath(); g.moveTo(-9, 5); g.lineTo(-3, 5); g.lineTo(3, -4); g.lineTo(9, -4); ink(g, 2.2, col); ball(g, 9, -4, 2.4, col, 0.9); ball(g, -9, 5, 2.4, col, 0.9); }
      else if (B.deco === 'tile') { g.globalAlpha = 0.55; ngon(g, 4, 9, v % 2 ? 0.78 : 0); g.fillStyle = col; g.fill(); ink(g, 1, 'rgba(60,40,20,0.45)'); }
      else { poly(g, [-7, 4, -5, -3, 1, -6, 7, -1, 6, 5], col, 1.4); poly(g, [-5, -3, 1, -6, 3, -2, -2, 0], shade(col, 0.4), 0); }
    });
  }

  paintBiomeFloor(g, map, B, rand) {
    const id = map.biome;
    if (id === 'brass' || id === 'citadel' || id === 'ruins') {
      // Flagstones with uneven tone
      const s = 60;
      for (let y = 0; y < H; y += s) for (let x = (y / s % 2) * -s / 2; x < W; x += s) {
        const v = rand(); g.fillStyle = v > 0.5 ? `rgba(255,250,225,${(v - 0.5) * 0.3})` : `rgba(30,30,50,${(0.5 - v) * 0.2})`;
        g.beginPath(); g.roundRect(x + 2, y + 2, s - 4, s - 4, 6); g.fill();
        g.strokeStyle = 'rgba(40,34,44,0.16)'; g.lineWidth = 2; g.stroke();
      }
      if (id === 'brass') for (let i = 0; i < 4; i++) { g.save(); g.translate(120 + i * 240, i % 2 ? 450 : 150); g.globalAlpha = 0.28; star(g, 12, 52, 43); g.fillStyle = '#8f5a20'; g.fill(); g.beginPath(); g.arc(0, 0, 31, 0, 7); g.fillStyle = '#f2c05a'; g.fill(); g.restore(); }
    } else if (id === 'conduit') {
      g.strokeStyle = 'rgba(150,215,255,0.14)'; g.lineWidth = 1.5;
      for (let x = 0; x <= W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y <= H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (let i = 0; i < 26; i++) { const x = Math.floor(rand() * 20) * 48, y = Math.floor(rand() * 12) * 48, dx = rand() > 0.5 ? 48 : 96; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y); g.lineTo(x + dx, y + 48); g.strokeStyle = 'rgba(95,245,228,0.42)'; g.lineWidth = 2.4; g.stroke(); }
    } else if (id === 'canyon') {
      for (let i = 0; i < 9; i++) { const y = i * 74 + rand() * 30; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 80) g.quadraticCurveTo(x + 40, y + (rand() - 0.5) * 44, x + 80, y + (rand() - 0.5) * 20); g.strokeStyle = i % 2 ? 'rgba(255,226,176,0.3)' : 'rgba(140,66,30,0.17)'; g.lineWidth = 9; g.stroke(); }
    } else if (id === 'volcano' || id === 'eclipse') {
      const col = id === 'volcano' ? '#ff7a2c' : '#ffb52e';
      for (let i = 0; i < 17; i++) { let x = rand() * W, y = rand() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rand() - 0.5) * 66; y += (rand() - 0.5) * 48; g.lineTo(x, y); } ink(g, 9, alpha(col, 0.13)); ink(g, 5, 'rgba(20,10,22,0.6)'); ink(g, 2, alpha(col, 0.95)); }
      if (id === 'eclipse') for (const r of [165, 240]) { g.beginPath(); g.arc(480, 300, r, 0, 7); ink(g, 5, 'rgba(255,190,80,0.2)'); }
    } else if (id === 'alpine') {
      for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(rand() * W, rand() * H, 24 + rand() * 44, 9 + rand() * 14, 0, 0, 7); g.fill(); }
    } else {
      // Mown light bands give lawns depth
      g.save(); g.rotate(-0.42); for (let i = -4; i < 16; i += 2) { g.fillStyle = 'rgba(255,255,220,0.055)'; g.fillRect(-300, i * 62, 1600, 62); } g.restore();
    }
  }

  paintBasin(g, w, B) {
    const e = (dx, dy, x = 0, y = 0) => { g.beginPath(); g.ellipse(w.x + x, w.y + y, w.rx + dx, w.ry + dy, 0, 0, 7); };
    e(15, 14, 0, 2); g.fillStyle = w.lava ? '#2a1720' : shade(B.road[1], 0.1); g.fill(); ink(g, 2.4, alpha(OUTLINE, 0.45));
    e(6, 5); g.fillStyle = w.lava ? '#571a16' : '#2c87a8'; g.fill();
    const wg = g.createRadialGradient(w.x - w.rx * 0.25, w.y - w.ry * 0.3, 6, w.x, w.y, Math.max(w.rx, w.ry));
    (w.lava ? [[0, '#fff09a'], [0.3, '#ffb52e'], [0.7, '#ff6a26'], [1, '#c4301c']] : [[0, '#a5f4ff'], [0.4, '#55d3f2'], [1, '#2a9fd6']]).forEach(([o, c]) => wg.addColorStop(o, c));
    e(0, 0, 0, 3); g.fillStyle = wg; g.fill();
  }

  drawBridges(g, map) {
    if (!map.water) return false;
    const w = map.water, tw = map.trackWidth || 40, lava = w.lava;
    let any = false;
    for (const pts of map.paths) for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
      let s0 = -1, s1 = -1;
      for (let d = 0; d <= len; d += 4) if (insideWaterEllipse(w, a.x + (b.x - a.x) * d / len, a.y + (b.y - a.y) * d / len, 2)) { if (s0 < 0) s0 = d; s1 = d; }
      if (s0 < 0 || s1 - s0 < 8) continue;
      any = true;
      g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      const hw = tw / 2 + 3;
      g.fillStyle = 'rgba(8,22,40,0.3)'; g.fillRect(s0 - 4, -hw + 7, s1 - s0 + 8, hw * 2);
      for (let d = s0 - 6, n = 0; d < s1 + 6; d += 10, n++) { g.fillStyle = lava ? (n % 2 ? '#77808f' : '#8b95a5') : (n % 2 ? '#bd8248' : '#d49a5a'); g.fillRect(d, -hw, 9.2, hw * 2); g.fillStyle = 'rgba(255,240,200,0.28)'; g.fillRect(d, -hw, 2, hw * 2); }
      for (const y of [-hw, hw]) { g.beginPath(); g.moveTo(s0 - 8, y); g.lineTo(s1 + 8, y); ink(g, 7.5); ink(g, 4, lava ? '#e2a43c' : '#f0b45c'); for (const x of [s0 - 8, s1 + 8]) ball(g, x, y, 5, '#ffd24d', 1.7); }
      g.restore();
    }
    return any;
  }

  // ---------- Per-frame ----------
  render(ctx, state, dt, view) {
    const map = state.map, quality = view.quality, k = view.textK;
    if (this.cacheKey !== `${map.id}@${this.scale}`) this.buildCache(map);
    this.time += dt;
    const t = this.time, B = this.biome, rich = quality !== 'low';
    if (this.cacheCanvas) ctx.drawImage(this.cacheCanvas, 0, 0, W, H);

    // What a scene needs to move its parts. Reduced motion holds the scenery still; the device still shows when it fires.
    if (this.scene) {
      const flash = state.mapMechFlash || 0, wait = state.mapMechCd > 0 ? Math.min(1, state.mapMechCd / (map.mechanic?.cd || 1)) : 0;
      if (flash > this.lastFlash) this.firedAt = t;
      this.lastFlash = flash;
      this.env = { map, rich, t: stillQuery?.matches ? 2.4 : t, since: t - this.firedAt, ready: wait === 0, wait };
    }
    if (map.water) this.renderWater(ctx, map, t, rich);
    if (this.scene) this.scene.live(ctx, this.env);
    if (rich) for (const f of this.flowers) { ctx.save(); ctx.translate(f.x, f.y + 4); ctx.transform(1, 0, Math.sin(t * 1.7 + f.ph + f.x * 0.01) * 0.2, 1, 0, 0); ctx.translate(0, -4); blit(ctx, f.v === 0 ? this.deco(map.biome, B, f.v) : this.tuft(map.biome, B), 1.05); ctx.restore(); }
    this.renderLaneHints(ctx, state, t);
    this.renderGates(ctx, state, t);

    for (const ob of state.obstacles) {
      if (ob.cleared || ob.hidden) continue;
      ctx.save(); ctx.translate(ob.x, ob.y);
      ctx.fillStyle = 'rgba(12,20,34,0.3)'; ctx.beginPath(); ctx.ellipse(3, ob.r * 0.6, ob.r * 1.1, ob.r * 0.55, 0, 0, 7); ctx.fill();
      blit(ctx, sprite(`prop:${ob.label}`, 26, (g) => paintProp(g, ob.label || '')), ob.r / 20);
      ctx.translate(0, ob.r * 0.5 + 7.5); ctx.scale(k, k);
      ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.roundRect(-18, -7.5, 36, 15, 3); ctx.fill();
      ctx.fillStyle = '#ffe58a'; ctx.font = `400 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${ob.cost}`, 0, 4.2);
      ctx.restore();
    }

    (map.trees || []).forEach((tr, i) => {
      if (tr.kind) return; // landmarks are part of the baked ground
      const s = sprite(`tree:${this.scene?.look ? map.id : map.biome}:${i % 2}`, 30, (g) => paintTree(g, B.tree, B.leaf, i));
      ctx.save(); ctx.translate(tr.x, tr.y + tr.r * 0.8);
      ctx.transform(1, 0, rich ? Math.sin(t * 1.3 + tr.x * 0.02) * 0.05 + Math.sin(t * 3.1 + i) * 0.012 : 0, 1, 0, 0);
      ctx.translate(0, -tr.r * 0.8);
      if (B.tree === 'crystal' || B.tree === 'mushroom') { ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 1.8 + i) * 0.15; blit(ctx, glow(B.leaf[2]), tr.r * 2 / 16); ctx.restore(); }
      blit(ctx, s, tr.r / 20); ctx.restore();
    });
    this.scene?.over?.(ctx, this.env);
  }

  renderWater(ctx, map, t, rich) {
    const w = map.water;
    ctx.save();
    const own = this.scene?.water;
    if (!own || rich) { ctx.beginPath(); ctx.ellipse(w.x, w.y + 3, w.rx, w.ry, 0, 0, 7); ctx.clip(); }
    ctx.lineWidth = 2;
    if (own) own(ctx, this.env, w);
    else for (let i = 0; i < 3; i++) {
      const p = (t * 0.16 + i / 3) % 1;
      ctx.strokeStyle = w.lava ? `rgba(255,246,170,${(1 - p) * 0.5})` : `rgba(255,255,255,${(1 - p) * 0.42})`;
      ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx * p, w.ry * p, 0, 0, 7); ctx.stroke();
    }
    if (rich) {
      // Rolling caustic bands
      ctx.strokeStyle = w.lava ? 'rgba(255,226,110,0.4)' : 'rgba(225,252,255,0.36)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      const n = own ? -1 : Math.ceil(w.ry / 15);
      for (let i = -n; i <= n; i++) { const y = w.y + i * 15 + Math.sin(t * 0.8 + i) * 3, x0 = w.x + Math.sin(i * 7.3) * w.rx * 0.5 + Math.sin(t * 0.5 + i * 2) * 14; ctx.beginPath(); ctx.moveTo(x0 - 15, y); ctx.quadraticCurveTo(x0 - 7, y - 4, x0, y); ctx.quadraticCurveTo(x0 + 7, y + 4, x0 + 15, y); ctx.stroke(); }
      for (const q of this.glints) {
        const p = (t * (w.lava ? 0.42 : 0.6) + q.ph) % 1;
        if (w.lava) { // rising, bursting bubbles
          const r = 2 + p * 6; ctx.globalAlpha = p < 0.86 ? 0.95 : (1 - p) * 7;
          if (p < 0.86) { ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fffbd0'; ctx.beginPath(); ctx.arc(q.x - r * 0.3, q.y - r * 0.35, r * 0.3, 0, 7); ctx.fill(); }
          else { ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, r + (p - 0.86) * 40, 0, 7); ctx.stroke(); }
        } else { const a = Math.sin(p * Math.PI); ctx.save(); ctx.translate(q.x, q.y); ctx.globalAlpha = a * a; blit(ctx, sprite('glint', 6, (g) => { star(g, 4, 5.5, 1.1); g.fillStyle = '#ffffff'; g.fill(); }), 0.6 + a * 0.6); ctx.restore(); }
      }
      if (!w.lava && this.scene?.lilies !== false) for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.5, x = w.x + Math.cos(a) * w.rx * 0.7, y = w.y + Math.sin(a) * w.ry * 0.7 + Math.sin(t * 1.4 + i) * 1.2; if (this.glints.length < 3) break; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.6 + i) * 0.12); blit(ctx, sprite(`lily:${i % 2}`, 10, (g) => { g.beginPath(); g.arc(0, 0, 8, 0.3, 5.98); g.lineTo(0, 0); g.closePath(); g.fillStyle = '#4fbf5a'; g.fill(); ink(g, 1.4); if (i % 2) for (let k = 0; k < 5; k++) ball(g, Math.cos(k * 1.257) * 2.4, Math.sin(k * 1.257) * 2.4, 1.9, '#ffb8d8', 0.6); })); ctx.restore(); }
    }
    ctx.restore();
    if (w.lava && rich) { ctx.save(); ctx.globalAlpha = 0.34 + Math.sin(t * 2.1) * 0.1; ctx.translate(w.x, w.y); ctx.scale(1, w.ry / w.rx); blit(ctx, glow('#ff7a2c'), w.rx * 1.7 / 16); ctx.restore(); }
    // Bridges are re-drawn over moving water from a cached strip
    if (!this.bridgeKey || this.bridgeKey !== this.cacheKey) {
      this.bridgeKey = this.cacheKey;
      // Only the part on the field; a map without a crossing keeps no strip
      const c = document.createElement('canvas'), x0 = Math.max(0, Math.floor(w.x - w.rx - 40)), y0 = Math.max(0, Math.floor(w.y - w.ry - 40));
      const bw = Math.min(W, Math.ceil(w.x + w.rx + 40)) - x0, bh = Math.min(H, Math.ceil(w.y + w.ry + 40)) - y0;
      c.width = bw * this.scale; c.height = bh * this.scale;
      const g = c.getContext('2d'); g.scale(this.scale, this.scale); g.translate(-x0, -y0); g.lineCap = 'round';
      this.bridge = this.drawBridges(g, map) ? { c, x0, y0, bw, bh } : null;
    }
    const b = this.bridge; if (b) ctx.drawImage(b.c, b.x0, b.y0, b.bw, b.bh);
  }

  renderLaneHints(ctx, state, t) {
    const lanes = state.geom?.lanes || [];
    // Chevrons fade out once the wave is running so the action owns the road
    this.hintA = (this.hintA ?? 1) + ((state.waveActive ? 0.25 : 1) - (this.hintA ?? 1)) * 0.05;
    const s = sprite('chev', 9, (g) => { for (const x of [-3, 3]) { g.beginPath(); g.moveTo(x - 3, -6); g.lineTo(x + 3, 0); g.lineTo(x - 3, 6); ink(g, 3.4, 'rgba(255,255,255,0.95)'); } });
    lanes.forEach((L, li) => {
      if (state.map.dynamicGate && li !== state.activeGateLane % lanes.length) return;
      for (let d = (t * 44) % 110; d < L.total; d += 110) {
        const seg = L.segs.find(q => d <= q.end); if (!seg) continue;
        if (this.scene && li && L.total - d < this.sharedTail(lanes, li)) break; // the first lane already marks the shared road
        const k = (d - seg.start) / seg.len;
        ctx.save(); ctx.globalAlpha = 0.62 * this.hintA; ctx.translate(seg.a.x + seg.dx * k, seg.a.y + seg.dy * k); ctx.rotate(Math.atan2(seg.dy, seg.dx)); blit(ctx, s); ctx.restore();
      }
    });
  }

  /** How much of the end of this lane is the same road as the first lane. */
  sharedTail(lanes, li) {
    if (this.tailKey !== this.cacheKey) { this.tailKey = this.cacheKey; this.tails = []; }
    return this.tails[li] ??= (() => {
      const a = lanes[0].segs, b = lanes[li].segs; let len = 0;
      for (let k = 1; k <= Math.min(a.length, b.length); k++) { const p = a[a.length - k], q = b[b.length - k]; if (p.b.x !== q.b.x || p.b.y !== q.b.y) break; if (p.a.x !== q.a.x || p.a.y !== q.a.y) { if (p.dy === 0 && q.dy === 0) len += Math.min(p.len, q.len); break; } len += p.len; }
      return len;
    })();
  }

  renderGates(ctx, state, t) {
    const seen = new Set();
    const map = state.map;
    for (const pts of map.paths) {
      const s = pts[0], e = pts[pts.length - 1];
      const sx = Math.max(16, Math.min(W - 16, s.x)), sy = Math.max(16, Math.min(H - 16, s.y));
      const ex = Math.max(24, Math.min(W - 24, e.x)), ey = Math.max(26, Math.min(H - 26, e.y));
      if (!seen.has(`s${sx}:${sy}`)) {
        seen.add(`s${sx}:${sy}`);
        ctx.save(); ctx.translate(sx, sy);
        ctx.save(); ctx.globalAlpha = 0.65 + Math.sin(t * 5) * 0.15; blit(ctx, glow('#c04bff'), 2.5); ctx.restore();
        const sw = sprite('rift', 26, (g) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.257); g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(20, 3, 15, 18); g.quadraticCurveTo(12, 7, 4, 0); g.closePath(); g.fillStyle = i % 2 ? '#ff6ad0' : '#9a4bff'; g.fill(); ink(g, 1.4, '#3a1060'); g.restore(); } ball(g, 0, 0, 9, '#2a0f48', 2); });
        ctx.rotate(-t * 2.6); blit(ctx, sw); ctx.rotate(t * 4.4); blit(ctx, sw, 0.58);
        ctx.restore();
      }
      if (!seen.has(`e${ex}:${ey}`)) {
        seen.add(`e${ex}:${ey}`);
        const hurt = state.maxLives ? 1 - state.lives / state.maxLives : 0;
        ctx.save(); ctx.translate(ex, ey);
        ctx.fillStyle = 'rgba(12,20,34,0.32)'; ctx.beginPath(); ctx.ellipse(3, 17, 27, 12, 0, 0, 7); ctx.fill();
        blit(ctx, sprite('corebase', 32, (g) => { ngon(g, 8, 24, 0.39, 0, 7); g.fillStyle = '#7c5a30'; g.fill(); ink(g, 2.4); ngon(g, 8, 24, 0.39, 0, 2); g.fillStyle = '#f2c65c'; g.fill(); ink(g, 2.4); ngon(g, 8, 17.5, 0.39, 0, 2); g.fillStyle = '#6a4a78'; g.fill(); ink(g, 1.6); for (let i = 0; i < 4; i++) gem(g, Math.cos(i * 1.571 + 0.785) * 21, 2 + Math.sin(i * 1.571 + 0.785) * 21, 3.6, '#5cf2dc', 1.2); }));
        ctx.save(); ctx.globalAlpha = 0.8; blit(ctx, glow(hurt > 0.66 ? '#ff5a3c' : '#ffcf4a'), 2.7 + Math.sin(t * 3) * 0.25); ctx.restore();
        ctx.translate(0, -4 + Math.sin(t * 2.2) * 2);
        ctx.save(); ctx.rotate(t * 0.9); blit(ctx, sprite('coresun', 22, (g) => { star(g, 10, 18, 11.5); g.fillStyle = '#ff9d2e'; g.fill(); ink(g, 1.8); ball(g, 0, 0, 11, '#ffd84a', 1.8); })); ctx.restore();
        ctx.beginPath(); ctx.ellipse(0, 0, 19, 6.5, t * 0.8, 0, 7); ink(ctx, 3.4); ink(ctx, 1.8, '#5cf2dc');
        ctx.restore();
      }
    }
    if (map.dynamicGate && map.paths.length > 1) map.paths.forEach((p, i) => {
      const on = i === state.activeGateLane % map.paths.length;
      ctx.fillStyle = on ? '#5fc94a' : '#e8503a'; ctx.beginPath(); ctx.roundRect(36, p[0].y - 11, 62, 22, 5); ctx.fill(); ink(ctx, 2);
      ctx.fillStyle = '#ffffff'; ctx.font = `400 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(on ? 'Open' : 'Shut', 67, p[0].y + 5);
    });
  }

  /** Light, clouds and weather sit above units. */
  renderAtmosphere(ctx, state, dt, view) {
    const quality = view.quality;
    if (quality === 'low') return;
    const t = this.time, B = this.biome, map = state.map, dark = DARK_BIOMES.has(map.biome);

    // Drifting cloud shadows
    const cloud = sprite('cloud', 60, (g) => { for (const [x, y, r] of [[-24, 5, 24], [0, -5, 32], [25, 6, 25]]) { const rg = g.createRadialGradient(x, y, 2, x, y, r); rg.addColorStop(0, 'rgba(16,30,66,0.62)'); rg.addColorStop(1, 'rgba(16,30,66,0)'); g.fillStyle = rg; g.fillRect(-60, -60, 120, 120); } });
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = dark ? 0.16 : 0.24; ctx.translate(((t * (9 + i * 3) + i * 460) % (W + 520)) - 260, 110 + i * 190); ctx.scale(4.1 + i * 0.5, 2.1); blit(ctx, cloud); ctx.restore(); }

    // Slanted shafts of sun
    if (quality === 'high' && !dark && map.weather !== 'rain') {
      const beam = sprite('sunshaft', 50, (g) => { const lg = g.createLinearGradient(-22, 0, 22, 0); lg.addColorStop(0, 'rgba(255,248,205,0)'); lg.addColorStop(0.5, 'rgba(255,248,205,0.6)'); lg.addColorStop(1, 'rgba(255,248,205,0)'); g.fillStyle = lg; g.fillRect(-22, -50, 44, 100); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, -50, 0, 50); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(-50, -50, 100, 100); });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.globalAlpha = 0.17 + Math.sin(t * 0.45 + i * 1.9) * 0.1; ctx.translate(90 + i * 185, 190); ctx.rotate(-0.5); ctx.scale(1.5 + (i % 2), 5.4); blit(ctx, beam); ctx.restore(); }
      ctx.restore();
    }

    if (this.scene?.sky && quality === 'high') this.scene.sky(ctx, this.env);
    this.renderWeather(ctx, map, dt, quality, B, t);

    // Fireflies / motes blinking in shade
    if (map.weather === 'pollen' || dark) {
      const gl = glow(B.glow);
      for (let i = 0; i < 12; i++) { const x = (Math.sin(i * 12.9 + t * 0.16) * 0.5 + 0.5) * W, y = (Math.cos(i * 7.7 + t * 0.12) * 0.5 + 0.5) * H; ctx.save(); ctx.globalAlpha = Math.max(0, Math.sin(t * 1.6 + i * 2.1)) * 0.85; ctx.translate(x, y); blit(ctx, gl, 0.42); ctx.restore(); }
    }
    // Map mechanic: a brief wash in the biome's light
    if (state.mapMechFlash > 0) { ctx.save(); ctx.globalAlpha = Math.min(0.42, state.mapMechFlash * 0.7); ctx.fillStyle = B.glow; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.restore(); }
  }

  renderWeather(ctx, map, dt, quality, B, t) {
    const kind = map.weather || 'pollen';
    const n = quality === 'med' ? this.weather.length >> 1 : this.weather.length;
    ctx.save();
    if (kind === 'rain') { ctx.strokeStyle = 'rgba(225,242,255,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); }
    for (let i = 0; i < n; i++) {
      const p = this.weather[i];
      p.x += (p.vx * p.z + (kind === 'snow' || kind === 'leaves' ? Math.sin(t * 1.4 + p.ph) * 18 : 0)) * dt; p.y += p.vy * p.z * dt;
      if (p.x < -14) p.x = W + 12; else if (p.x > W + 14) p.x = -12;
      if (kind === 'rain') {
        if (p.y > p.fall) { if (this.splashes.length < 40) this.splashes.push({ x: p.x, y: p.y, l: 0.3 }); p.y = -20 - Math.random() * 80; p.x = Math.random() * (W + 80); p.fall = H * (0.1 + Math.random() * 0.9); }
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 3, p.y - 17 * p.z); continue;
      }
      if (p.y < -14) p.y = H + 12; else if (p.y > H + 14) p.y = -12;
      ctx.save(); ctx.translate(p.x, p.y);
      if (kind === 'leaves') { ctx.rotate(t * 1.5 + p.ph); ctx.scale(1, Math.sin(t * 2.6 + p.ph)); blit(ctx, sprite(`leaf:${p.c}`, 7, (g) => oval(g, 0, 0, 5.6, 3, ['#ff7a2a', '#e0452a', '#ffd04a'][p.c], 1)), p.z); }
      else if (kind === 'embers' || kind === 'sparks') { ctx.globalAlpha = 0.55 + Math.sin(t * 7 + p.ph) * 0.4; blit(ctx, glow(kind === 'embers' ? '#ff8a35' : '#ffe14f'), 0.3 * p.z); ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(0, 0, 1.3 * p.z, 0, 7); ctx.fill(); }
      else if (kind === 'snow') { ctx.globalAlpha = 0.92; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 2.5 * p.z, 0, 7); ctx.fill(); }
      else if (kind === 'dust') { ctx.globalAlpha = 0.42; ctx.fillStyle = '#ffe6c0'; ctx.beginPath(); ctx.ellipse(0, 0, 7 * p.z, 1.6, 0, 0, 7); ctx.fill(); }
      else { ctx.globalAlpha = 0.6 + Math.sin(t * 2 + p.ph) * 0.3; ctx.translate(Math.sin(t + p.ph) * 9, 0); blit(ctx, glow(kind === 'spores' ? '#a6ff70' : '#fffbd8'), 0.26 * p.z); }
      ctx.restore();
    }
    if (kind === 'rain') {
      ctx.stroke(); ctx.lineWidth = 1.4;
      for (let i = this.splashes.length - 1; i >= 0; i--) { const s = this.splashes[i]; s.l -= dt; if (s.l <= 0) { this.splashes.splice(i, 1); continue; } const p = 1 - s.l / 0.3; ctx.strokeStyle = `rgba(230,246,255,${0.75 * (1 - p)})`; ctx.beginPath(); ctx.ellipse(s.x, s.y, 2 + p * 7, 1 + p * 3, 0, 0, 7); ctx.stroke(); }
    }
    ctx.restore();
  }
}
