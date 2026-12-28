// SUNFORGE: BASTION PROTOCOL — Multi-Path Geometry, Flying Routes & Spatial Clearance

import { WORLD } from '../config/balance.js';

export function buildPathGeometry(map) {
  const lanes = map.paths.map((pts, laneIdx) => {
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.001) {
        segs.push({ a, b, dx, dy, len, start: total, end: total + len });
        total += len;
      }
    }
    // Flying direct route from lane start toward lane exit (gentle arc offset)
    const start = pts[0];
    const end = pts[pts.length - 1];
    const flyLen = Math.max(1, Math.hypot(end.x - start.x, end.y - start.y));
    return { laneIdx, pts, segs, total, start, end, flyLen };
  });

  return { lanes, trackWidth: map.trackWidth || 40 };
}

export function posAtDist(geom, laneIdx, dist, flying = false) {
  const lane = geom.lanes[laneIdx % geom.lanes.length];
  if (!lane) return { x: 0, y: 0, angle: 0, done: true };

  if (flying) {
    if (dist >= lane.flyLen) {
      return { x: lane.end.x, y: lane.end.y, angle: Math.atan2(lane.end.y - lane.start.y, lane.end.x - lane.start.x), done: true };
    }
    const t = Math.max(0, dist / lane.flyLen);
    const dx = lane.end.x - lane.start.x;
    const dy = lane.end.y - lane.start.y;
    const curve = Math.sin(t * Math.PI) * (laneIdx % 2 === 0 ? -24 : 24);
    const nx = -dy / lane.flyLen;
    const ny = dx / lane.flyLen;
    return {
      x: lane.start.x + dx * t + nx * curve,
      y: lane.start.y + dy * t + ny * curve,
      angle: Math.atan2(dy, dx),
      done: false
    };
  }

  if (dist <= 0) {
    const s0 = lane.segs[0];
    return { x: s0.a.x, y: s0.a.y, angle: Math.atan2(s0.dy, s0.dx), done: false };
  }
  if (dist >= lane.total) {
    const sl = lane.segs[lane.segs.length - 1];
    return { x: sl.b.x, y: sl.b.y, angle: Math.atan2(sl.dy, sl.dx), done: true };
  }

  for (let i = 0; i < lane.segs.length; i++) {
    const s = lane.segs[i];
    if (dist <= s.end) {
      const t = (dist - s.start) / s.len;
      return {
        x: s.a.x + s.dx * t,
        y: s.a.y + s.dy * t,
        angle: Math.atan2(s.dy, s.dx),
        done: false
      };
    }
  }
  const sl = lane.segs[lane.segs.length - 1];
  return { x: sl.b.x, y: sl.b.y, angle: Math.atan2(sl.dy, sl.dx), done: true };
}

export function getMaxDist(geom, laneIdx, flying = false) {
  const lane = geom.lanes[laneIdx % geom.lanes.length];
  if (!lane) return 1000;
  return flying ? lane.flyLen : lane.total;
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return { d: Math.hypot(px - ax, py - ay), x: ax, y: ay };
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return { d: Math.hypot(px - bx, py - by), x: bx, y: by };
  const t = c1 / c2;
  const nx = ax + vx * t;
  const ny = ay + vy * t;
  return { d: Math.hypot(px - nx, py - ny), x: nx, y: ny };
}

export function nearestTrackPoint(geom, px, py, laneFilter = -1) {
  let best = { d: Infinity, x: px, y: py, laneIdx: 0, dist: 0 };
  for (const lane of geom.lanes) {
    if (laneFilter >= 0 && lane.laneIdx !== laneFilter) continue;
    for (const s of lane.segs) {
      const res = distToSegment(px, py, s.a.x, s.a.y, s.b.x, s.b.y);
      if (res.d < best.d) {
        const proj = Math.hypot(res.x - s.a.x, res.y - s.a.y);
        best = { d: res.d, x: res.x, y: res.y, laneIdx: lane.laneIdx, dist: s.start + proj };
      }
    }
  }
  return best;
}

export function isPointInWater(map, x, y, pad = 0) {
  if (!map.water) return false;
  const w = map.water;
  const nx = (x - w.x) / Math.max(1, w.rx - pad);
  const ny = (y - w.y) / Math.max(1, w.ry - pad);
  return (nx * nx + ny * ny) <= 1.0;
}

export function getElevatedPadAt(map, x, y) {
  if (!map.elevatedPads) return null;
  for (const p of map.elevatedPads) {
    if (Math.hypot(x - p.x, y - p.y) <= p.r) return p;
  }
  return null;
}

export function isPointInBounds(x, y, margin = 20) {
  return x >= margin && x <= WORLD.WIDTH - margin && y >= margin && y <= WORLD.HEIGHT - margin;
}

export function getActiveLane(state) {
  const count = state.map.paths.length;
  if (count <= 1) return 0;
  if (state.map.dynamicGate) return state.activeGateLane % count;
  return -1; // all lanes open
}
