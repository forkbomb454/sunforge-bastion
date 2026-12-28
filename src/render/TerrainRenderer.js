// SUNFORGE: BASTION PROTOCOL — Rich Offscreen-Cached 2.5D Biomes, Timber Bridges, Animated Portals & Sunforge Core

import { WORLD } from '../config/balance.js';

function insideWaterEllipse(w, x, y, pad = 0) {
  if (!w) return false;
  const nx = (x - w.x) / Math.max(1, w.rx + pad);
  const ny = (y - w.y) / Math.max(1, w.ry + pad);
  return (nx * nx + ny * ny) <= 1.0;
}

export class TerrainRenderer {
  constructor() {
    this.cacheMapId = null;
    this.cacheCanvas = null;
    this.weather = [];
    this.time = 0;
  }

  initWeather(map) {
    this.weather = [];
    const kind = map.weather || 'pollen';
    const count = kind === 'rain' ? 56 : (kind === 'snow' || kind === 'embers' ? 38 : 26);
    for (let i = 0; i < count; i++) {
      this.weather.push({
        x: Math.random() * WORLD.WIDTH,
        y: Math.random() * WORLD.HEIGHT,
        s: 1.5 + Math.random() * 2.8,
        vx: kind === 'rain' ? -45 : (kind === 'leaves' || kind === 'dust' ? 28 + Math.random() * 20 : (Math.random() - 0.5) * 16),
        vy: kind === 'embers' || kind === 'sparks' ? -(22 + Math.random() * 30) : (kind === 'rain' ? 260 : (kind === 'snow' ? 36 + Math.random() * 24 : 12 + Math.random() * 14)),
        ph: Math.random() * Math.PI * 2
      });
    }
  }

  buildCache(map) {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.width = WORLD.WIDTH;
    c.height = WORLD.HEIGHT;
    const g = c.getContext('2d');

    // 1. Rich base biome gradient + warm top-left sunlight bloom
    const bgGrad = g.createLinearGradient(0, 0, WORLD.WIDTH, WORLD.HEIGHT);
    bgGrad.addColorStop(0, map.bgLight || map.bg);
    bgGrad.addColorStop(0.55, map.bg);
    bgGrad.addColorStop(1, map.bgAccent);
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    const sunGrad = g.createRadialGradient(130, 80, 20, 180, 140, 620);
    sunGrad.addColorStop(0, 'rgba(255,244,200,0.16)');
    sunGrad.addColorStop(1, 'rgba(255,244,200,0)');
    g.fillStyle = sunGrad;
    g.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    // 2. Deterministic organic terrain patches
    let seed = 1337;
    for (let i = 0; i < map.id.length; i++) seed = (seed * 31 + map.id.charCodeAt(i)) >>> 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

    for (let i = 0; i < 46; i++) {
      const px = rand() * WORLD.WIDTH;
      const py = rand() * WORLD.HEIGHT;
      const rx = 24 + rand() * 62;
      const ry = 16 + rand() * 38;
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.075)';
      g.beginPath();
      g.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }

    // 3. Biome-Specific Ground Art & Architectural Details
    const biome = map.biome || 'meadow';
    if (biome === 'brass' || biome === 'citadel') {
      g.strokeStyle = 'rgba(255,235,190,0.08)';
      g.lineWidth = 1;
      for (let x = 64; x < WORLD.WIDTH; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, WORLD.HEIGHT); g.stroke(); }
      for (let y = 60; y < WORLD.HEIGHT; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(WORLD.WIDTH, y); g.stroke(); }
      // Recessed clockwork gear inlays
      for (let i = 0; i < 4; i++) {
        const gx = 120 + i * 240;
        const gy = i % 2 === 0 ? 150 : 450;
        g.save();
        g.translate(gx, gy);
        g.strokeStyle = 'rgba(242,184,48,0.12)';
        g.lineWidth = 4;
        g.beginPath(); g.arc(0, 0, 42, 0, Math.PI * 2); g.stroke();
        g.setLineDash([8, 6]);
        g.lineWidth = 7;
        g.beginPath(); g.arc(0, 0, 48, 0, Math.PI * 2); g.stroke();
        g.restore();
      }
      // Corner rivets
      g.fillStyle = 'rgba(255,230,175,0.18)';
      for (let x = 64; x < WORLD.WIDTH; x += 64) {
        for (let y = 60; y < WORLD.HEIGHT; y += 60) {
          g.beginPath(); g.arc(x + 4, y + 4, 1.8, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (biome === 'conduit') {
      g.strokeStyle = 'rgba(90,240,220,0.14)';
      g.lineWidth = 1.6;
      for (let i = 0; i < 24; i++) {
        const x1 = Math.floor(rand() * 15) * 64;
        const y1 = Math.floor(rand() * 10) * 60;
        const x2 = x1 + (rand() > 0.5 ? 64 : 128);
        const y2 = y1 + (rand() > 0.5 ? 60 : 0);
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y1); g.lineTo(x2, y2); g.stroke();
        g.fillStyle = 'rgba(110,250,235,0.28)';
        g.beginPath(); g.arc(x2, y2, 3, 0, Math.PI * 2); g.fill();
      }
    } else if (biome === 'canyon') {
      g.strokeStyle = 'rgba(90,48,20,0.16)';
      g.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const rx = 100 + rand() * 760;
        const ry = 80 + rand() * 440;
        g.beginPath(); g.ellipse(rx, ry, 50 + rand() * 40, 22 + rand() * 14, 0, 0, Math.PI * 2); g.stroke();
      }
    } else if (biome === 'volcano' || biome === 'eclipse') {
      g.strokeStyle = 'rgba(255,106,43,0.26)';
      g.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        let x = rand() * WORLD.WIDTH, y = rand() * WORLD.HEIGHT;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (rand() - 0.5) * 44; y += (rand() - 0.5) * 34; g.lineTo(x, y); }
        g.stroke();
      }
      if (biome === 'eclipse') {
        g.strokeStyle = 'rgba(245,184,46,0.18)';
        g.lineWidth = 3;
        g.beginPath(); g.arc(480, 300, 175, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(480, 300, 235, 0, Math.PI * 2); g.stroke();
      }
    } else if (biome === 'alpine') {
      for (let i = 0; i < 18; i++) {
        const sx = rand() * WORLD.WIDTH, sy = rand() * WORLD.HEIGHT;
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.beginPath(); g.ellipse(sx, sy, 22 + rand() * 28, 12 + rand() * 12, rand() * Math.PI, 0, Math.PI * 2); g.fill();
      }
      // Ice spires
      for (let i = 0; i < 8; i++) {
        const ix = 60 + rand() * 840, iy = 50 + rand() * 500;
        g.fillStyle = 'rgba(215,244,255,0.35)';
        g.beginPath(); g.moveTo(ix, iy - 12); g.lineTo(ix + 7, iy + 6); g.lineTo(ix - 7, iy + 6); g.closePath(); g.fill();
      }
    } else {
      // Wildflower tufts / fallen autumn leaves / bayou marsh spots
      const colors = biome === 'autumn'
        ? ['#e87d2e', '#c94026', '#f2bd3a']
        : (biome === 'bayou' ? ['#58e8c8', '#90f26b', '#419c70'] : ['#ffd966', '#ff7f66', '#fff6d6']);
      for (let i = 0; i < 55; i++) {
        const px = 28 + rand() * (WORLD.WIDTH - 56);
        const py = 28 + rand() * (WORLD.HEIGHT - 56);
        g.fillStyle = colors[i % colors.length];
        g.globalAlpha = 0.72;
        g.beginPath(); g.arc(px, py, biome === 'autumn' ? 2.8 : 2.1, 0, Math.PI * 2); g.fill();
        if (biome !== 'autumn' && i % 3 === 0) {
          g.beginPath(); g.arc(px + 4, py + 2, 1.8, 0, Math.PI * 2); g.fill();
        }
      }
      g.globalAlpha = 1;
    }

    // 4. Water / Magma Basin + Shoreline Reeds / Lily Pads
    if (map.water) {
      const w = map.water;
      g.fillStyle = w.lava ? '#2d1512' : '#4a3d2d';
      g.beginPath(); g.ellipse(w.x, w.y, w.rx + 10, w.ry + 10, 0, 0, Math.PI * 2); g.fill();
      const wg = g.createRadialGradient(w.x - w.rx * 0.2, w.y - w.ry * 0.2, 8, w.x, w.y, Math.max(w.rx, w.ry));
      if (w.lava) {
        wg.addColorStop(0, '#ffcb47');
        wg.addColorStop(0.55, '#eb5421');
        wg.addColorStop(1, '#781d12');
      } else {
        wg.addColorStop(0, '#62d4ed');
        wg.addColorStop(0.65, '#2b86a8');
        wg.addColorStop(1, '#1a536e');
      }
      g.fillStyle = wg;
      g.beginPath(); g.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = w.lava ? 'rgba(255,220,110,0.45)' : 'rgba(210,248,255,0.42)';
      g.lineWidth = 2;
      g.beginPath(); g.ellipse(w.x, w.y, w.rx - 10, w.ry - 10, 0, 0, Math.PI * 2); g.stroke();
      if (!w.lava) {
        // Lily pads
        for (let i = 0; i < 4; i++) {
          const a = i * 1.6 + 0.4;
          const lx = w.x + Math.cos(a) * w.rx * 0.55;
          const ly = w.y + Math.sin(a) * w.ry * 0.55;
          g.fillStyle = biome === 'bayou' ? '#49ba82' : '#4a9e4e';
          g.beginPath(); g.arc(lx, ly, 7, 0.25, Math.PI * 2 - 0.25); g.lineTo(lx, ly); g.closePath(); g.fill();
        }
      }
    }

    // 5. Road paths with shadow, beveled curb, inner surface, cobble flecks & dashes
    const tw = map.trackWidth || 40;
    const drawLane = (pts, width, color) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.stroke();
    };

    for (const pts of map.paths) {
      g.save(); g.translate(0, 4); drawLane(pts, tw + 11, 'rgba(10,14,18,0.32)'); g.restore();
      drawLane(pts, tw + 9, map.pathOuter);
      drawLane(pts, tw - 2, map.pathInner);
      g.save();
      g.setLineDash([12, 16]);
      drawLane(pts, 2.5, 'rgba(60,40,20,0.22)');
      g.restore();
      // Cobblestone shoulder flecks
      g.fillStyle = 'rgba(255,250,235,0.16)';
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const steps = Math.max(1, Math.floor(len / 34));
        const nx = -(b.y - a.y) / Math.max(1, len);
        const ny = (b.x - a.x) / Math.max(1, len);
        for (let k = 1; k < steps; k++) {
          const t = k / steps;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          const side = k % 2 === 0 ? 1 : -1;
          g.beginPath(); g.arc(px + nx * side * (tw * 0.3), py + ny * side * (tw * 0.3), 2.1, 0, Math.PI * 2); g.fill();
        }
      }
    }

    // 6. Automatic Timber & Brass Bridges where road crosses water/lava!
    this.drawBridges(g, map);

    // 7. Elevated High-Ground Pads
    for (const p of (map.elevatedPads || [])) {
      g.fillStyle = 'rgba(0,0,0,0.34)';
      g.beginPath(); g.ellipse(p.x, p.y + 6, p.r + 4, p.r + 2, 0, 0, Math.PI * 2); g.fill();
      const pg = g.createRadialGradient(p.x - 6, p.y - 6, 4, p.x, p.y, p.r);
      pg.addColorStop(0, '#cfc5ad');
      pg.addColorStop(0.75, '#7c7566');
      pg.addColorStop(1, '#4f4a40');
      g.fillStyle = pg;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f2b830';
      g.lineWidth = 2.2;
      g.beginPath(); g.arc(p.x, p.y, p.r - 4, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#ffe58a';
      g.font = 'bold 10px sans-serif';
      g.textAlign = 'center';
      g.fillText('▲', p.x, p.y + 3);
    }

    // 8. Layered Stylized Trees
    for (const tr of (map.trees || [])) {
      g.fillStyle = 'rgba(8,14,10,0.35)';
      g.beginPath(); g.ellipse(tr.x + 5, tr.y + 7, tr.r + 3, tr.r * 0.85, 0, 0, Math.PI * 2); g.fill();
      const cDark = biome === 'autumn' ? '#8f3f18' : (biome === 'alpine' ? '#3d6d82' : (biome === 'volcano' ? '#3b2522' : '#1f4f2b'));
      const cMid  = biome === 'autumn' ? '#d9782b' : (biome === 'alpine' ? '#79acc4' : (biome === 'volcano' ? '#6e3d32' : '#3d8e3f'));
      const cTop  = biome === 'autumn' ? '#f5b841' : (biome === 'alpine' ? '#dcf2ff' : (biome === 'volcano' ? '#a65d42' : '#65bf52'));
      g.fillStyle = cDark; g.beginPath(); g.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2); g.fill();
      g.fillStyle = cMid; g.beginPath(); g.arc(tr.x - 3, tr.y - 3, tr.r * 0.78, 0, Math.PI * 2); g.fill();
      g.fillStyle = cTop; g.beginPath(); g.arc(tr.x - 6, tr.y - 6, tr.r * 0.45, 0, Math.PI * 2); g.fill();
    }

    // 9. Soft Cinematic Vignette
    const vig = g.createRadialGradient(WORLD.WIDTH * 0.5, WORLD.HEIGHT * 0.5, WORLD.HEIGHT * 0.42, WORLD.WIDTH * 0.5, WORLD.HEIGHT * 0.5, WORLD.WIDTH * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8,12,18,0.28)');
    g.fillStyle = vig;
    g.fillRect(0, 0, WORLD.WIDTH, WORLD.HEIGHT);

    this.cacheCanvas = c;
    this.cacheMapId = map.id;
    this.initWeather(map);
  }

  drawBridges(g, map) {
    if (!map.water) return;
    const w = map.water;
    const tw = map.trackWidth || 40;
    for (const pts of map.paths) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const samples = Math.max(1, Math.floor(len / 12));
        const span = [];
        for (let k = 0; k <= samples; k++) {
          const t = k / samples;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          if (insideWaterEllipse(w, px, py, -2)) span.push({ px, py, k });
        }
        if (!span.length) continue;

        // Subtle dark drop-shadow beneath bridge deck
        for (const s of span) {
          g.save();
          g.translate(s.px, s.py + 5);
          g.rotate(ang);
          g.fillStyle = 'rgba(0,0,0,0.32)';
          g.fillRect(-6, -tw * 0.56, 12, tw * 1.12);
          g.restore();
        }
        // Timber planks & brass side rails
        for (const s of span) {
          g.save();
          g.translate(s.px, s.py);
          g.rotate(ang);
          g.fillStyle = s.k % 2 === 0 ? '#6e4c2e' : '#5e3f24';
          g.fillRect(-5, -tw * 0.55, 10, tw * 1.1);
          g.fillStyle = '#d9a441';
          g.fillRect(-6, -tw * 0.56, 12, 3.5);
          g.fillRect(-6, tw * 0.56 - 3.5, 12, 3.5);
          g.restore();
        }
        // Stone bridgehead sills + 4 gleaming brass corner bollards at entry/exit of crossing
        const ends = [span[0], span[span.length - 1]];
        for (const end of ends) {
          g.save();
          g.translate(end.px, end.py);
          g.rotate(ang);
          g.fillStyle = '#8b8374';
          g.fillRect(-3.5, -tw * 0.61, 7, tw * 1.22);
          for (const sy of [-tw * 0.56, tw * 0.56]) {
            g.fillStyle = '#473619';
            g.beginPath(); g.arc(0, sy, 4.6, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#ffe169';
            g.beginPath(); g.arc(-0.5, sy - 0.5, 3, 0, Math.PI * 2); g.fill();
          }
          g.restore();
        }
      }
    }
  }

  render(ctx, state, dt, quality = 'high') {
    if (this.cacheMapId !== state.map.id || !this.cacheCanvas) {
      this.buildCache(state.map);
    }
    this.time += dt;

    if (this.cacheCanvas) ctx.drawImage(this.cacheCanvas, 0, 0);

    // Animated water/lava shimmer underneath bridges
    if (state.map.water) {
      const w = state.map.water;
      ctx.save();
      ctx.strokeStyle = w.lava ? 'rgba(255,235,140,0.32)' : 'rgba(220,250,255,0.28)';
      ctx.lineWidth = 2;
      const pulse = (Math.sin(this.time * 2.2) + 1) * 0.5;
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.rx * (0.45 + pulse * 0.35), w.ry * (0.45 + pulse * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      this.drawBridges(ctx, state.map);
    }

    // Subtle animated golden directional chevrons along active lanes
    if (state.geom && state.geom.lanes) {
      const laneCount = state.geom.lanes.length;
      const spacing = 120;
      const speed = 38;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,225,115,0.42)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let li = 0; li < laneCount; li++) {
        if (state.map.dynamicGate && li !== (state.activeGateLane % laneCount)) continue;
        const pts = state.geom.lanes[li].pts;
        const offset = (this.time * speed) % spacing;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const segLen = Math.hypot(b.x - a.x, b.y - a.y);
          if (segLen < 36) continue;
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          for (let d = offset; d < segLen - 16; d += spacing) {
            if (d < 16) continue;
            const t = d / segLen;
            const cx = a.x + (b.x - a.x) * t;
            const cy = a.y + (b.y - a.y) * t;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(-4, -5); ctx.lineTo(3, 0); ctx.lineTo(-4, 5);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore();
    }

    // Animated Entry Rift Portals & Spinning Sunforge Core Reactor
    const seenStarts = new Set();
    const seenEnds = new Set();
    for (const pts of state.map.paths) {
      const s = pts[0];
      const sx = Math.max(14, Math.min(WORLD.WIDTH - 14, s.x));
      const sy = Math.max(14, Math.min(WORLD.HEIGHT - 14, s.y));
      const sk = `${Math.round(sx)}:${Math.round(sy)}`;
      if (!seenStarts.has(sk)) {
        seenStarts.add(sk);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(this.time * 2.2);
        ctx.fillStyle = '#eb5e34';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffe58a'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#181414'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      const e = pts[pts.length - 1];
      const ex = Math.max(18, Math.min(WORLD.WIDTH - 18, e.x));
      const ey = Math.max(18, Math.min(WORLD.HEIGHT - 18, e.y));
      const ek = `${Math.round(ex)}:${Math.round(ey)}`;
      if (!seenEnds.has(ek)) {
        seenEnds.add(ek);
        const pulse = (Math.sin(this.time * 4) + 1) * 0.5;
        ctx.save();
        ctx.translate(ex, ey);
        const eg = ctx.createRadialGradient(0, 0, 3, 0, 0, 24 + pulse * 4);
        eg.addColorStop(0, '#fff7cc');
        eg.addColorStop(0.5, '#f2b830');
        eg.addColorStop(1, 'rgba(63,212,194,0)');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0, 0, 24 + pulse * 4, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(this.time * 1.4);
        ctx.strokeStyle = '#ffe169'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 1.3); ctx.stroke();
        ctx.rotate(-this.time * 3.1);
        ctx.strokeStyle = '#3fd4c2'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 1.4); ctx.stroke();
        ctx.fillStyle = '#fff5d4'; ctx.beginPath(); ctx.arc(0, 0, 4.5 + pulse, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Dynamic quarry lane switch indicator
    if (state.map.dynamicGate && state.map.paths.length > 1) {
      for (let i = 0; i < state.map.paths.length; i++) {
        const pt = state.map.paths[i][0];
        const active = i === (state.activeGateLane % state.map.paths.length);
        ctx.save();
        ctx.fillStyle = active ? 'rgba(122,196,96,0.92)' : 'rgba(235,94,52,0.85)';
        ctx.beginPath();
        ctx.roundRect(12, pt.y - 11, 56, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#0c1218';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(active ? 'OPEN' : 'LOCKED', 40, pt.y + 4);
        ctx.restore();
      }
    }

    // Destructible obstacles
    for (const ob of state.obstacles) {
      if (ob.cleared) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(ob.x, ob.y + 6, ob.r + 2, ob.r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c5347';
      ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7c7060';
      ctx.beginPath(); ctx.arc(ob.x - 4, ob.y - 5, ob.r * 0.65, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d99e32';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r + 3, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(12,18,26,0.88)';
      ctx.beginPath(); ctx.roundRect(ob.x - 20, ob.y - 8, 40, 16, 4); ctx.fill();
      ctx.fillStyle = '#ffe58a';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${ob.cost}g`, ob.x, ob.y + 3);
      ctx.restore();
    }

    // Subtle weather overlay
    if (quality === 'low') return;
    const limit = quality === 'med' ? Math.ceil(this.weather.length * 0.5) : this.weather.length;
    const kind = state.map.weather || 'pollen';
    ctx.save();
    for (let i = 0; i < limit; i++) {
      const p = this.weather[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -10) p.x = WORLD.WIDTH + 10;
      if (p.x > WORLD.WIDTH + 10) p.x = -10;
      if (p.y < -10) p.y = WORLD.HEIGHT + 10;
      if (p.y > WORLD.HEIGHT + 10) p.y = -10;

      if (kind === 'rain') {
        ctx.strokeStyle = 'rgba(190,225,255,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4, p.y + 12); ctx.stroke();
      } else {
        ctx.fillStyle = kind === 'embers' ? 'rgba(255,140,60,0.68)' :
          kind === 'sparks' ? 'rgba(255,228,110,0.6)' :
          kind === 'snow' ? 'rgba(240,250,255,0.72)' :
          kind === 'leaves' ? 'rgba(235,140,55,0.58)' :
          kind === 'spores' ? 'rgba(165,240,95,0.48)' : 'rgba(255,245,195,0.45)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}
