// Watches the field from frame to frame and gives every blow the hand of whoever dealt it.
// The engine only says that a beam, a ring or a wound exists. Who made it is worked out here from shot counters,
// starting points and the enemies' last attacker. Nothing in the game state is ever changed, and all ages run on
// match time, so everything here stops with Pause and is forgotten together with its match.

import { sprite, put, glow, star, ink, shade, alpha } from './SpriteKit.js';
import { S, TAU, rnd, easeOut, clamp01, shockwave, boltPath, strokeBolt } from './FxKit.js';
import { styleOf, motionOf, shotPicture, muzzlePicture, hitPicture, crownPicture, popPicture } from './AttackArt.js';
import { getShellMaterial } from '../engine/CombatSystem.js';

const calmQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const isCalm = () => !!calmQuery?.matches;

const memories = new WeakMap();
const LIMIT = { high: { marks: 44, pops: 26 }, low: { marks: 14, pops: 8 } };

function memoryOf(state) {
  let m = memories.get(state);
  if (!m) {
    m = {
      clock: 0, seen: state.matchTime, view: 0, wave: state.waveActive,
      units: new Map(), know: new Map(), fired: new Map(), casting: new Set(), blasts: new Set(),
      foes: [], flash: new WeakMap(), struck: new WeakMap(), shots: [], strikes: [], mines: [],
      style: new WeakMap(), marks: [], pops: [], casts: [], volley: new Map()
    };
    memories.set(state, m);
  }
  return m;
}

/** Attacks without a weapon to aim show their muzzle picture at the caster's hands. */
const CASTERS = new Set(['cryomancer', 'summoner', 'trapper', 'orin']);

export function trackAttacks(state, view) {
  const m = memoryOf(state);
  // After the last blow the match clock stands still while the blasts fade, so the view's clock takes over
  const dt = state.gameOver ? view.time - m.view : state.matchTime - m.seen;
  m.view = view.time; m.seen = state.matchTime;
  if (!(dt > 0)) return m;
  m.clock += Math.min(dt, 0.5);
  const now = m.clock, lim = LIMIT[view.quality === 'low' ? 'low' : 'high'];
  expire(m.marks, now); expire(m.pops, now); expire(m.casts, now);

  // Who fired or used an ability since the last frame
  m.units.clear(); m.fired.clear(); m.casting.clear(); m.blasts.clear();
  for (const u of state.towers) meet(m, u, now, state);
  if (state.hero) meet(m, state.hero, now, state);
  if (m.know.size > m.units.size + 8) for (const id of m.know.keys()) if (!m.units.has(id)) { m.know.delete(id); m.volley.delete(id); }
  if (m.wave && !state.waveActive) for (const u of state.towers) if (u.isEconomy || u.isBank) cast(m, u, 'payday', now, 0.8);
  m.wave = state.waveActive;

  claimBeams(m, state);
  claimBlasts(m, state, dt);

  // Fresh wounds and broken shells
  for (const e of m.foes) if (e.dead && e.hp <= 0 && !e.isDecoy) breakShell(m, e, now, lim);
  for (const e of state.enemies) {
    const before = m.flash.get(e) || 0;
    if (e.hitFlash > 0 && e.hitFlash > before - dt * 0.5) wound(m, e, now, lim, dt);
    m.flash.set(e, e.hitFlash);
  }
  keep(m.foes, state.enemies); keep(m.shots, state.projectiles); keep(m.strikes, state.strikes); keep(m.mines, state.mines);
  return m;
}
const keep = (list, from) => { list.length = 0; for (const o of from) list.push(o); };
function expire(list, now) {
  let n = 0;
  for (const o of list) if (now - o.born < o.life) list[n++] = o;
  list.length = n;
}

function meet(m, u, now, state) {
  m.units.set(u.id, u);
  let k = m.know.get(u.id);
  if (!k) { k = { shots: u.shotCount || 0, cd: cooldowns(u), sig: u.signatureFlash || 0, at: -9 }; m.know.set(u.id, k); return; }
  const shots = u.shotCount || 0;
  if (shots !== k.shots) {
    k.shots = shots; k.at = now;
    m.fired.set(u.id, 0);
    if (CASTERS.has(u.defId) && !u.isPulse) cast(m, u, 'muzzle', now, 0.12);
    if (u.special && shots % u.special.every === 0) cast(m, u, u.special.kind, now, 0.34);
  }
  const cd = cooldowns(u);
  if (cd > k.cd + 1) { m.casting.add(u.id); cast(m, u, 'ability', now, 0.95, u.abilityId || lastUsed(u)); if (!m.fired.has(u.id)) m.fired.set(u.id, 0); if (u.abilityId === 'arrow_rain') k.rain = now; }
  k.cd = cd;
  const sig = u.signatureFlash || 0;
  if (sig > k.sig) cast(m, u, 'signature', now, 0.6);
  k.sig = sig;
}
function cooldowns(u) {
  if (!u.abCd) return u.abilityCd || 0;
  let n = 0; for (const k in u.abCd) n += u.abCd[k] || 0; return n;
}
function lastUsed(u) {
  let best = '', most = 0; for (const k in u.abCd || {}) if (u.abCd[k] > most) { most = u.abCd[k]; best = k; } return best;
}
function cast(m, u, kind, born, life, ability = '') {
  const s = styleOf(u);
  if (!s) return;
  if (m.casts.length > 30) m.casts.shift();
  m.casts.push({ u, s, kind, born, life, ability, aim: u.angle || 0 });
}

const homeOf = (u) => u.flight || u;
function shooterAt(m, x, y) {
  for (const id of m.fired.keys()) {
    const u = m.units.get(id), h = homeOf(u);
    if (Math.abs(h.x - x) < 7 && Math.abs(h.y - y) < 7) return u;
    if (u.flight?.wing) for (const w of u.flight.wing) if (Math.abs(w.x - x) < 7 && Math.abs(w.y - y) < 7) return u;
  }
  return null;
}
/** A beam belongs to the unit it starts from; the next jump belongs to the beam that ends where it starts. */
function claimBeams(m, state) {
  let last = null, lx = 0, ly = 0;
  for (const b of state.beams) {
    if (m.style.has(b)) continue;
    let own = null;
    if (last && b.x1 === lx && b.y1 === ly) own = { s: last.s, hop: last.hop + 1 };
    else { const u = shooterAt(m, b.x1, b.y1); if (u) own = { s: styleOf(u), hop: 0, bend: (u.shotCount || 0) % 2 ? 1 : -1 }; }
    m.style.set(b, own);
    if (own) { last = own; lx = b.x2; ly = b.y2; } else last = null;
  }
}
/** Blasts and rings: a pulse around its caster, or the end of a shot, bomb, mine or beam that is gone now. */
function claimBlasts(m, state, dt) {
  let gone = null;
  const near = (x, y) => {
    if (!gone) {
      const live = new Set(state.projectiles); gone = [];
      for (const p of m.shots) if (!live.has(p) || p.hitIds?.size) gone.push([p.x, p.y, p.ownerRef]);
      const falling = new Set(state.strikes); for (const s of m.strikes) if (!falling.has(s)) gone.push([s.x, s.y, s.owner]);
      const laid = new Set(state.mines); for (const q of m.mines) if (!laid.has(q)) gone.push([q.x, q.y, q.ownerRef || m.units.get(q.ownerId)]);
    }
    let best = null, d0 = 30 + dt * 640;
    for (const g of gone) { const d = Math.hypot(g[0] - x, g[1] - y); if (d < d0 && g[2]) { d0 = d; best = g[2]; } }
    if (best) return best;
    for (const b of state.beams) { const own = m.style.get(b); if (own && Math.abs(b.x2 - x) < 2 && Math.abs(b.y2 - y) < 2) return own.s; }
    return null;
  };
  for (const r of state.rings) {
    if (m.style.has(r)) continue;
    const u = shooterAt(m, r.x, r.y);
    m.style.set(r, u?.isPulse && !m.casting.has(u.id) && r.maxLife < 0.3 ? { s: styleOf(u), pulse: true } : null);
  }
  for (const f of state.fx) {
    if (m.style.has(f)) continue;
    let own = null;
    if (f.kind === 'boom' || f.kind === 'frost' || f.kind === 'arcane' || f.kind === 'acid' || f.kind === 'zap') {
      const who = near(f.x, f.y) || shooterAt(m, f.x, f.y), s = who && (who.sig !== undefined ? who : styleOf(who));
      if (s) { own = { s }; m.blasts.add(s.id); }
    }
    m.style.set(f, own);
  }
}
/** The style of a beam, ring or blast, or null when nobody in particular made it. */
export const claimed = (state, o) => memories.get(state)?.style.get(o) || null;

function wound(m, e, now, lim, dt) {
  const u = m.units.get(e.lastSourceId), s = u && styleOf(u);
  if (!s) return;
  const old = m.struck.get(e), again = old && old.id === u.id;
  // A steady attack leaves gaps between its marks, so that the enemy under them stays in sight
  if (old && now - old.at < (again ? (u.isStream || u.isBeam || u.rate > 3 ? 0.55 : 0.3) : 0.08)) return;
  const fired = m.fired.get(u.id), fresh = fired !== undefined;
  // Burning, poison and weather also wound, but only a blow gets a mark
  if (!fresh) {
    if (e.burnSource === u && e.burnTimer > 0 && e.burnTick <= dt + 0.02) return;
    if (e.poisonSource === u && e.poisonTimer > 0 && e.poisonTick <= dt + 0.02) return;
    if (u.field && u.fieldTimer > 0.5 - dt - 0.02) return;
  }
  const many = m.casting.has(u.id), n = fired || 0;
  if (m.blasts.has(s.id)) return; // its blast already carries the mark
  if (fresh) { if (n >= (many ? 16 : 8)) return; m.fired.set(u.id, n + 1); }
  if (m.marks.length >= lim.marks) { if (!many) return; m.marks.shift(); }
  const h = homeOf(u), mo = motionOf(s.id);
  // One blow that strikes a whole column gets smaller marks, so that every face stays visible
  let volley = m.volley.get(u.id);
  if (!volley || now - volley.at > 0.05) m.volley.set(u.id, volley = { at: now, n: 0 });
  volley.n++;
  m.struck.set(e, { id: u.id, at: now });
  m.marks.push({ e, x: e.x, y: e.y, r: e.radius, s, mo, volley, born: now, life: mo.life * (many ? 1.3 : 1), big: many, wide: !!u.isPulse, aim: Math.atan2(e.y - h.y, e.x - h.x), seed: e.id * 0.7 + now, rain: many && u.abilityId === 'arrow_rain' });
}

function breakShell(m, e, now, lim) {
  const u = m.units.get(e.lastSourceId), s = u && styleOf(u), old = m.struck.get(e);
  // The final blow is seen too, unless the same hand has just marked this enemy
  if (s && !(old && old.id === u.id && now - old.at < 0.12) && !m.blasts.has(s.id) && m.marks.length < lim.marks) {
    const n = m.fired.get(u.id) || 0, h = homeOf(u), mo = motionOf(s.id);
    if (n < 8) { if (m.fired.has(u.id)) m.fired.set(u.id, n + 1); m.marks.push({ e: null, x: e.x, y: e.y, r: e.radius, s, mo, born: now, life: mo.life, big: false, aim: Math.atan2(e.y - h.y, e.x - h.x), seed: e.id, rain: false }); }
  }
  if (e.isBoss || m.pops.length >= lim.pops) return;
  m.pops.push({ x: e.x, y: e.y, r: e.radius, mat: getShellMaterial(e), color: e.color, born: now, life: 0.24, seed: e.id * 1.3 });
}

// ---------- Drawing ----------
/** Shells bursting: under the shots, so that the next blow is never covered. */
export function drawPops(ctx, state) {
  const m = memories.get(state);
  if (!m) return;
  const calm = isCalm();
  for (const p of m.pops) {
    const t = (m.clock - p.born) / p.life;
    put(ctx, popPicture(p.mat, p.color), p.x, p.y, (p.r / 15) * (0.55 + 0.75 * easeOut(t)), p.seed + (calm ? 0 : t * (p.mat === 'shield' ? 0.2 : 0.7)), t < 0.45 ? 1 : (1 - t) / 0.55);
  }
}

const SIZE = [0.62, 0.8, 1];
export function drawHits(ctx, state, view) {
  const m = memories.get(state);
  if (!m) return;
  const calm = isCalm(), room = 1 - 0.28 * clamp01((m.marks.length - 12) / 20);
  for (const h of m.marks) {
    const t = clamp01((m.clock - h.born) / h.life), mo = h.mo, e = h.e;
    if (e && !e.dead) { h.x = e.x; h.y = e.y; }
    const body = Math.max(0.72, Math.min(1.7, h.r / 14)), base = room * SIZE[h.s.p] * (mo.size ? mo.size[h.s.p] : 1) * body * (0.6 + view.unitK * 0.4) * (h.volley?.n > 3 ? (h.big ? 0.9 : 0.68) : h.big ? 1.25 : h.wide ? 0.74 : 1);
    const grow = calm ? 1 : mo.from + (mo.to - mo.from) * easeOut(Math.min(1, t * 1.7));
    const a = t < 0.5 ? 1 : (1 - t) * 2, y = h.y - (mo.rise && !calm ? mo.rise * easeOut(t) : 0);
    if (h.rain) {
      const q = clamp01(t * 2.4), shot = shotPicture(h.s);
      if (q < 1) { put(ctx, shot, h.x - (1 - q) * 16, y - (1 - q) * 120, 1.15, 1.44, 1); continue; }
    }
    if (h.s.asc) put(ctx, crownPicture(), h.x, y, base * grow, calm ? 0 : t * 1.2, a * 0.9);
    const pic = hitPicture(h.s);
    if (mo.bite && !calm) {
      // Jaws: wide open, then shut
      const k = base * grow, open = 1 + 0.55 * (1 - easeOut(Math.min(1, t * 2.6))), w = 26 * k;
      ctx.globalAlpha = a; ctx.drawImage(pic.c, h.x - w, y - w * open, w * 2, w * 2 * open); ctx.globalAlpha = 1;
    } else if (mo.grow && !calm) {
      // Water and ice shoot up from the ground
      const k = base * mo.to, up = 0.35 + 0.65 * easeOut(Math.min(1, t * 2.4)), w = 26 * k, foot = y + 12 * k;
      ctx.globalAlpha = a; ctx.drawImage(pic.c, h.x - w, foot - (w + 12 * k) * up, w * 2, w * 2 * up); ctx.globalAlpha = 1;
    } else if (mo.along) {
      const flip = Math.cos(h.aim) < 0 ? -1 : 1, k = base * grow;
      ctx.save(); ctx.translate(h.x, y); ctx.scale(flip, 1); if (mo.along === 1) ctx.rotate(Math.atan2(Math.sin(h.aim), Math.abs(Math.cos(h.aim))) * 0.7);
      if (mo.wipe && !calm && t < 0.3) { ctx.beginPath(); ctx.rect(-30 * k, -30 * k, 60 * k, 60 * k * (t / 0.3)); ctx.clip(); }
      put(ctx, pic, 0, 0, k, 0, a); ctx.restore();
    } else put(ctx, pic, h.x, y, base * grow, mo.spin && !calm ? h.seed % 1 + t * mo.spin * 0.35 : 0, a);
  }
  ctx.globalAlpha = 1;
}

// ---------- Beams, each in its owner's manner ----------
/** Draws a beam that has an owner. Returns false when the plain look should be used. */
export function drawOwnBeam(ctx, b, own, state, view) {
  const { s, hop } = own, rich = view.quality !== 'low', now = state.matchTime;
  const dx = b.x2 - b.x1, dy = b.y2 - b.y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, a = clamp01(b.life / 0.11), grow = 1 + s.p * 0.28;
  const off = hop ? 4 : Math.min(20 + s.p * 3, len * 0.3), sx = b.x1 + ux * off, sy = b.y1 + uy * off;
  const line = (w, color, al) => { ctx.globalAlpha = al; ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke(); };
  const straight = () => { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(b.x2, b.y2); };
  const seed = b.x2 * 0.37 + b.y2 * 0.11 + Math.floor(now * 24);

  if (s.id === 'tinker7' && b.chain) {
    // Current that turns only square corners
    ctx.beginPath(); ctx.moveTo(b.x1, b.y1);
    const n = Math.max(2, Math.round(len / 34));
    for (let i = 0; i < n; i++) { const q0 = i / n, q1 = (i + 1) / n, side = (i % 2 ? 1 : -1) * (5 + rnd(seed + i) * 5); for (const q of [q0 + 0.12 / n, q1 - 0.12 / n]) ctx.lineTo(b.x1 + dx * q - uy * side, b.y1 + dy * q + ux * side); }
    ctx.lineTo(b.x2, b.y2); ctx.lineJoin = 'miter';
    line(Math.min(9, b.width * 3 * grow), '#14524e', a * 0.6); line(Math.min(5.4, b.width * 1.7 * grow), s.c, a); line(1.6, '#ffffff', a); ctx.lineJoin = 'round';
    return true;
  }
  if (b.chain) {
    // Storm Cat: thick, woolly static. Zephyr: thin, fast sky lightning with a gold heart
    const eagle = s.id === 'zephyr', w = Math.min(eagle ? 3.4 : 3.8, b.width * grow * (eagle ? 0.8 : 1));
    boltPath(ctx, b.x1, b.y1, b.x2, b.y2, seed); strokeBolt(ctx, w, eagle ? (hop % 2 ? '#ffe14f' : s.c) : s.c, a);
    if (rich && hop < 2 + s.p) {
      if (eagle) { boltPath(ctx, b.x1, b.y1, b.x2, b.y2, seed + 40); line(1.4, '#ffe14f', a * 0.8); }
      else for (let i = 0; i <= Math.min(1, s.p); i++) { const q = 0.35 + rnd(seed + i * 9) * 0.45, r = 14 + rnd(seed + i * 5) * 18, an = Math.atan2(dy, dx) + (i ? 1 : -1) * (0.5 + rnd(seed + i) * 0.7), x = b.x1 + dx * q, y = b.y1 + dy * q; boltPath(ctx, x, y, x + Math.cos(an) * r, y + Math.sin(an) * r, seed + i * 17); strokeBolt(ctx, w * 0.5, s.c, a * 0.8); }
      if (!eagle && s.p) for (let i = 0; i < 1 + s.p; i++) { const q = (i + 0.5) / (1 + s.p); put(ctx, S.puff('#fffdf2'), b.x1 + dx * q, b.y1 + dy * q, 0.2 + s.p * 0.05, i, a * 0.85); }
    }
    return true;
  }
  if (s.id === 'assassin' || s.id === 'vespera') {
    // No shot at all: the cat has been there and back. A tapering arc, never a straight line
    const bat = s.id === 'vespera', bend = (own.bend || (hop % 2 ? 1 : -1)) * Math.min(46, 10 + len * 0.18), mx = (sx + b.x2) / 2 - uy * bend, my = (sy + b.y2) / 2 + ux * bend, w = (bat ? 7 : 5) * grow;
    const blade = (k, color, al) => { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx - uy * w * k, my + ux * w * k, b.x2, b.y2); ctx.quadraticCurveTo(mx + uy * w * k, my - ux * w * k, sx, sy); ctx.fillStyle = color; ctx.globalAlpha = al; ctx.fill(); };
    blade(1.7, bat ? '#2a1d52' : shade(s.c, -0.5), a * 0.55); blade(1, bat && s.p > 1 ? '#b98aff' : s.c, a * 0.95); blade(0.4, '#ffffff', a);
    if (rich && bat) for (let i = 1; i <= 1 + s.p; i++) { const q = i / (2 + s.p), k = 2 * q * (1 - q); put(ctx, S.spark4(s.c), sx * (1 - q) * (1 - q) + mx * k + b.x2 * q * q, sy * (1 - q) * (1 - q) + my * k + b.y2 * q * q, 0.55 + s.p * 0.1, now * 6 + i, a); }
    return true;
  }
  if (s.id === 'sniper' && !b.glow) {
    // A hairline that thins out behind the bullet; stronger rifles leave rings in the air
    const q0 = 1 - clamp01(b.life / 0.13);
    ctx.beginPath(); ctx.moveTo(sx + dx * q0 * 0.45, sy + dy * q0 * 0.45); ctx.lineTo(b.x2, b.y2);
    line(4.2 * grow, shade(s.c, -0.45), a * 0.35); line(2.2 * grow, s.c, a * 0.9); line(1, '#ffffff', a);
    if (rich && !hop && s.p) { ctx.strokeStyle = '#ffffff'; for (let i = 0; i < s.p + 1; i++) { const d = 46 + i * 44; if (d > len - 20) break; ctx.globalAlpha = a * 0.75; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(b.x1 + ux * d, b.y1 + uy * d, 2.6, (7 + s.p * 2) * (0.7 + q0 * 0.6), Math.atan2(dy, dx), 0, TAU); ctx.stroke(); } }
    if (hop) { ctx.globalAlpha = 1; put(ctx, S.spark4(s.c), b.x1, b.y1, 0.9, 0.785, a); }
    return true;
  }
  if (!b.glow) { straight(); line(b.width * 4 * grow, s.c, a * 0.3); line(b.width * 1.6 * grow, s.c, a); line(Math.max(1, b.width * 0.6), '#ffffff', a); return true; }

  // Held beams and piercing lines
  const w = b.width * (0.9 + s.p * 0.16) * (1 + (isCalm() ? 0 : Math.sin(now * 23) * 0.07));
  straight();
  if (s.id === 'sunweaver') {
    // Sunlight: a clear shaft with small suns running down it
    line(w * 3.6, s.c, a * 0.26); line(w * 1.9, s.c, a * 0.85); line(Math.max(1.6, w * 0.85), '#fffdf0', a);
    if (rich) { const n = Math.min(5, 1 + s.p + Math.floor(len / 90)); for (let i = 0; i < n; i++) { const q = (now * 2.4 + i / n) % 1; put(ctx, sunBit(s.c), sx + (b.x2 - sx) * q, sy + (b.y2 - sy) * q, 0.62 + s.p * 0.16, now * 5, a); } }
    return true;
  }
  if (s.id === 'pyromancer' || s.id === 'kaelith') {
    // Fire: ragged edges that curl along the beam
    const n = Math.max(6, Math.min(16, Math.round(len / 16))), fat = s.id === 'kaelith' ? 1.25 : 1;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    for (const side of [1, -1]) for (let j = 1; j < n; j++) { const i = side > 0 ? j : n - j, q = i / n, o = side * w * fat * (1.15 + Math.sin(i * 2.3 - now * 24 * side) * 0.5) * Math.min(1, q * 3); ctx.lineTo(sx + (b.x2 - sx) * q - uy * o, sy + (b.y2 - sy) * q + ux * o); if (side > 0 && j === n - 1) ctx.lineTo(b.x2, b.y2); }
    ctx.closePath(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = shade(s.c, -0.12); ctx.fill(); straight(); line(w * 1.15 * fat, '#ffb52e', a); line(Math.max(1.6, w * 0.6), '#fffbe0', a);
    if (rich) { ctx.globalAlpha = 1; put(ctx, S.burst(s.c), b.x2, b.y2, 0.34 + w * 0.045, now * 6, a); }
    return true;
  }
  const cold = s.id === 'cryomancer' || s.id === 'lyra';
  line(w * 3.4, s.c, a * 0.26); line(w * 1.7, s.c, a * 0.9); line(Math.max(1.4, w * 0.7), '#ffffff', a);
  if (rich) {
    // Icicles, needles or chevrons fly along the line, so that it is clear whose it is
    const n = Math.min(7, 2 + Math.floor(len / 130)), run = Math.atan2(dy, dx), pic = cold ? S.ice() : s.id === 'sniper' ? null : shotPicture(s);
    if (pic) for (let i = 0; i < n; i++) { const q = (now * 3 + i / n) % 1; put(ctx, pic, sx + (b.x2 - sx) * q, sy + (b.y2 - sy) * q, 0.9 + s.p * 0.14, run, a); }
    else { ctx.strokeStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const d = 50 + i * 60; if (d > len) break; ctx.globalAlpha = a * 0.7; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx + ux * d, sy + uy * d, 4, 14, run, 0, TAU); ctx.stroke(); } }
  }
  return true;
}
const sunBit = (c) => sprite(`sunbit:${c}`, 10, (g) => { star(g, 8, 9, 5); g.fillStyle = c; g.fill(); ink(g, 1, shade(c, -0.35)); g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fillStyle = '#fffdf0'; g.fill(); });

// ---------- Pulses: cold, time and the hammer ----------
export function drawPulse(ctx, r, s, view) {
  const t = clamp01(1 - r.life / r.maxLife), R = r.r * (0.25 + 0.75 * easeOut(t)), a = 1 - t * t, rich = view.quality !== 'low', calm = isCalm();
  if (s.id === 'warden') {
    // The hammer: cracks run out through the ground, stones jump
    // Each crack is a wedge: wide near the hammer, closed at its end, with one lit edge. It starts well outside the Hammer Cat.
    const n = 5 + s.p * 2, from = 30;
    if (R > from + 14) {
      ctx.lineJoin = 'round'; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const q = i / n * TAU + r.x + rnd(i + r.x) * 0.5, d = from + (R - from) * (0.55 + rnd(i + r.y) * 0.4), w = 4.6 + s.p * 1.1, side = [];
        for (let j = 0; j <= 4; j++) { const k = j / 4, l = from + (d - from) * k, v = q + (j % 2 ? 1 : -1) * (j ? 7 / l : 0), half = w * (1 - k) * (0.7 + rnd(i * 5 + j) * 0.5); side.push([r.x + Math.cos(v) * l, r.y + Math.sin(v) * l * 0.94, -Math.sin(q) * half, Math.cos(q) * half]); }
        side.forEach(([x, y, ox, oy], j) => ctx[j ? 'lineTo' : 'moveTo'](x + ox, y + oy)); side.reverse().forEach(([x, y, ox, oy]) => ctx.lineTo(x - ox, y - oy)); ctx.closePath();
      }
      ctx.globalAlpha = a * 0.9; ctx.strokeStyle = s.c; ctx.lineWidth = 2.6; ctx.stroke(); ctx.fillStyle = '#43342a'; ctx.fill();
    }
    if (rich) for (let i = 0; i < 6 + s.p * 2; i++) { const q = i / (6 + s.p * 2) * TAU + 0.4 + r.x; put(ctx, i % 2 ? S.puff('#d8c4a0') : S.shard('#a5917a'), r.x + Math.cos(q) * R * 0.92, r.y + Math.sin(q) * R * 0.86 - (i % 2 ? 0 : Math.sin(t * Math.PI) * 16), i % 2 ? 0.55 + s.p * 0.12 : 1.05, q + t * 5, a * 0.9); }
    ctx.globalAlpha = 1; shockwave(ctx, r.x, r.y, r.r, Math.max(0.02, t), s.c, 5 + s.p * 1.5);
    return;
  }
  ctx.fillStyle = s.c; ctx.globalAlpha = (1 - t) * (s.id === 'cryomancer' ? 0.16 : 0.1); ctx.beginPath(); ctx.arc(r.x, r.y, R, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  if (s.id === 'cryomancer') {
    // Cold: a rim of ice splinters, and snow inside from tier 3
    shockwave(ctx, r.x, r.y, r.r, Math.max(0.02, t), s.c, 3.4 + s.p);
    const n = rich ? 10 + s.p * 3 : 6;
    for (let i = 0; i < n; i++) { const q = i / n * TAU + r.x; put(ctx, S.ice(), r.x + Math.cos(q) * R * 0.95, r.y + Math.sin(q) * R * 0.95, 0.62 + s.p * 0.2, q, a); }
    if (rich && s.p) for (let i = 0; i < 4 + s.p * 3; i++) { const q = i * 2.4 + r.y; put(ctx, S.flake(), r.x + Math.cos(q) * R * (0.3 + (i % 3) * 0.2), r.y + Math.sin(q) * R * (0.3 + (i % 3) * 0.2), 0.9 + s.p * 0.15, q + t * 2, a); }
    return;
  }
  if (s.id === 'medic') {
    // The Medic Cat's clean light: a soft ring with crosses drifting outwards
    shockwave(ctx, r.x, r.y, r.r, Math.max(0.02, t), s.c, 3.4 + s.p);
    const n = rich ? 8 + s.p * 2 : 5;
    for (let i = 0; i < n; i++) { const q = i / n * TAU + (calm ? 0 : t * 0.5); put(ctx, S.plus(s.c), r.x + Math.cos(q) * R * (i % 2 ? 0.94 : 0.62), r.y + Math.sin(q) * R * (i % 2 ? 0.94 : 0.62), 0.95 + s.p * 0.18, 0, a); }
    return;
  }
  // Time: a dial opens. The Clock Cat's hands sweep forward, Malakor's sand circle turns back
  const elephant = s.id === 'malakor', turn = calm ? 0 : (elephant ? -1 : 1) * t * 1.6, n = rich ? 12 : 6;
  ctx.lineCap = 'round'; ctx.globalAlpha = a; ctx.strokeStyle = s.c; ctx.lineWidth = 3 + s.p; ctx.beginPath(); ctx.arc(r.x, r.y, R, 0, TAU); ctx.stroke();
  ctx.beginPath(); for (let i = 0; i < n; i++) { const q = i / n * TAU + turn, inner = i % 3 ? 0.9 : 0.82; ctx.moveTo(r.x + Math.cos(q) * R * inner, r.y + Math.sin(q) * R * inner); ctx.lineTo(r.x + Math.cos(q) * R * 0.97, r.y + Math.sin(q) * R * 0.97); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4 + s.p * 0.5; ctx.stroke();
  if (elephant) { for (let i = 0; i < 4 + s.p * 2; i++) { const q = i / (4 + s.p * 2) * TAU - turn; put(ctx, S.spark4(i % 2 ? '#ffe9a0' : s.c), r.x + Math.cos(q) * R * 0.66, r.y + Math.sin(q) * R * 0.66, 0.9 + s.p * 0.15, q, a); } }
  else {
    // The minute sweeps round like a hand over a dial. A wedge and not a line, so that nobody takes it for a beam
    const l = Math.min(62, R * 0.6), end = -Math.PI / 2 + (calm ? 1.6 : t * 5.6), start = Math.max(-Math.PI / 2, end - 1.5);
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.arc(r.x, r.y, l, start, end); ctx.closePath(); ctx.fillStyle = s.c; ctx.globalAlpha = a * 0.3; ctx.fill();
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(r.x, r.y, l, start, end); ctx.strokeStyle = s.c; ctx.lineWidth = 2.6 + s.p * 0.7; ctx.stroke();
    put(ctx, S.spark4('#ffffff'), r.x + Math.cos(end) * l, r.y + Math.sin(end) * l, 0.8 + s.p * 0.15, end, a);
  }
  ctx.globalAlpha = 1;
}

// ---------- Abilities, special shots and signature attacks ----------
/**
 * What an ability looks like where it is called. The pictures are the cat's own, so no two look alike.
 * spray: its shots fan out. launch: its shots go up into the sky. rise: its marks climb. coins: money fountains up. wave: its marks ride a wide ring.
 */
const CALLS = {
  volley_surge: 'spray', quill_storm: 'spray', strafe_run: 'spray', overclock: 'wave', carpet_barrage: 'launch', bomb_run: 'launch', meteor_shower: 'launch', broadside: 'launch',
  frost_nova: 'wave', acid_surge: 'wave', rally_call: 'wave', supply_drop: 'coins', bank_payout: 'coins', chain_surge: 'spray', shadow_mark: 'spray', aegis_restore: 'rise', summon_titan: 'rise', arrow_rain: 'launch',
  mine_field: 'spray', chrono_freeze: 'wave', solar_flare: 'wave', seismic_shock: 'wave',
  vance_volley: 'spray', vance_barrage: 'launch', vance_ult: 'wave', lyra_lance: 'spray', lyra_nova: 'wave', lyra_ult: 'wave', kaelith_flare: 'spray', kaelith_meteor: 'launch', kaelith_ult: 'wave',
  orin_mint: 'coins', orin_triage: 'wave', orin_ult: 'rise', tinker_bot: 'rise', tinker_over: 'wave', tinker_ult: 'rise', vespera_mark: 'rise', vespera_blink: 'spray', vespera_ult: 'wave',
  zephyr_arc: 'spray', zephyr_vortex: 'wave', zephyr_ult: 'launch', malakor_haste: 'rise', malakor_rewind: 'wave', malakor_ult: 'wave'
};

export function drawCasts(ctx, state, view) {
  const m = memories.get(state);
  if (!m) return;
  const rich = view.quality !== 'low', calm = isCalm(), K = view.unitK;
  for (const c of m.casts) {
    const t = clamp01((m.clock - c.born) / c.life), h = homeOf(c.u), s = c.s, x = h.x, y = h.y, a = t < 0.6 ? 1 : (1 - t) / 0.4;
    if (c.kind === 'muzzle') { put(ctx, muzzlePicture(s), x + Math.cos(c.aim) * 19 * K, y - 4 + Math.sin(c.aim) * 15 * K, (0.7 + s.p * 0.16) * (0.75 + t * 0.35) * K, c.aim, 1 - t * 0.5); continue; }
    if (c.kind === 'ability') { ability(ctx, c, s, x, y, t, a, rich, calm, K); continue; }
    if (c.kind === 'signature') {
      // A hero's own crest flares up behind the blow
      ringOf(ctx, x, y, 26 + 34 * easeOut(t), s.c, a * 0.9, 4 * (1 - t) + 1);
      const n = rich ? 6 : 3; for (let i = 0; i < n; i++) { const q = i / n * TAU + (calm ? 0 : t * 1.4), d = 22 + 40 * easeOut(t); put(ctx, S.spark4(i % 2 ? '#ffffff' : s.c), x + Math.cos(q) * d, y + Math.sin(q) * d * 0.8, 1 - t * 0.4, q, a); }
      put(ctx, hitPicture(s), x, y - (30 + 12 * easeOut(t)) * K, (0.7 + 0.35 * easeOut(Math.min(1, t * 3))) * K, 0, a);
      continue;
    }
    if (c.kind === 'payday') { for (let i = 0; i < (rich ? 5 + s.p * 2 : 3); i++) { const q = clamp01(t * 1.4 - i * 0.05), side = (i % 2 ? 1 : -1) * (4 + i * 3.4); if (q > 0 && q < 1) put(ctx, S.coin(s.c), x + side * q * 1.5, y - 14 - Math.sin(q * Math.PI) * (30 + (i % 3) * 7), 0.95, calm ? 0 : q * 5 * (i % 2 ? 1 : -1), 1 - q * q * q); } continue; }
    special(ctx, c, s, x, y, t, a, rich, K);
  }
  ctx.globalAlpha = 1;
}
function ringOf(ctx, x, y, r, color, a, w) {
  ctx.globalAlpha = a; ctx.strokeStyle = alpha(shade(color, -0.55), 0.6); ctx.lineWidth = w + 2.4; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); ctx.globalAlpha = 1;
}
function ability(ctx, c, s, x, y, t, a, rich, calm, K) {
  const how = CALLS[c.ability] || 'wave', hit = hitPicture(s), shot = shotPicture(s) || hit, out = easeOut(t), n = rich ? 8 : 4;
  put(ctx, S.rays(s.c), x, y, (0.75 + 0.6 * out) * K, calm ? 0 : t * 0.9, a * 0.55);
  ringOf(ctx, x, y, 20 + 46 * out, s.c, a * 0.9, 5 * (1 - t) + 1.2);
  if (how === 'spray') for (let i = 0; i < n; i++) { const q = i / n * TAU + (calm ? 0 : t * 0.7), d = 24 + 78 * out; put(ctx, shot, x + Math.cos(q) * d, y + Math.sin(q) * d, (shot === hit ? 0.5 : 1) * (1.1 + s.p * 0.12), shot === hit ? 0 : q, a); }
  else if (how === 'launch') for (let i = 0; i < 6; i++) { const q = clamp01(t * 1.7 - i * 0.12); if (q > 0 && q < 1) put(ctx, shot, x + (i - 2.5) * (7 + q * 9), y - 12 - q * q * 190, (shot === hit ? 0.55 : 1.05) * (1.1 + s.p * 0.12), shot === hit ? 0 : -Math.PI / 2 + (i - 2.5) * 0.08, 1 - q * q); }
  else if (how === 'coins') for (let i = 0; i < (rich ? 11 : 5); i++) { const q = clamp01(t * 1.5 - (i % 4) * 0.1), side = (i % 2 ? 1 : -1) * (8 + i * 5.2); if (q > 0 && q < 1) put(ctx, S.coin(i % 3 ? '#ffd23e' : s.c), x + side * q * 1.4 * K, y - 10 - Math.sin(q * Math.PI * 0.8) * (46 + (i % 3) * 16) * K, (1.15 + (i % 3) * 0.2) * K, calm ? 0 : q * side * 0.09, q > 0.75 ? (1 - q) * 4 : 1); }
  else if (how === 'rise') for (let i = 0; i < 5; i++) { const q = clamp01(t * 1.45 - (i % 3) * 0.14); if (q > 0 && q < 1) put(ctx, hit, x + (i - 2) * 16 * K, y + 6 - easeOut(q) * (44 + (i % 2) * 14) * K, (i === 2 ? 0.72 : 0.44) * K, 0, Math.sin(q * Math.PI)); }
  else for (let i = 0; i < n; i++) { const q = i / n * TAU + (calm ? 0 : t * 0.5), d = 30 + 92 * out; put(ctx, hit, x + Math.cos(q) * d, y + Math.sin(q) * d * 0.86, 0.5 + s.p * 0.05, 0, a); }
  if (how !== 'rise' && how !== 'coins') put(ctx, hit, x, y - (24 + 16 * out) * K, (0.65 + 0.5 * easeOut(Math.min(1, t * 3))) * K, 0, a);
}
/** The shot that comes every few times. Each kind has its own sign around the shooter. */
function special(ctx, c, s, x, y, t, a, rich, K) {
  const out = easeOut(t), ux = Math.cos(c.aim), uy = Math.sin(c.aim);
  ctx.lineCap = 'round';
  if (c.kind === 'lance') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(c.aim); ctx.globalAlpha = a * 0.8; ctx.fillStyle = s.c;
    for (let i = 0; i < 3; i++) { const d = 24 + out * 46 + i * 13; ctx.beginPath(); ctx.moveTo(d, -13 + i * 2); ctx.lineTo(d + 13, 0); ctx.lineTo(d, 13 - i * 2); ctx.lineTo(d + 5, 0); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  } else if (c.kind === 'shell') {
    for (let i = 0; i < (rich ? 5 : 2); i++) { const q = (i - 2) * 0.35, d = (26 + 26 * out) * K; put(ctx, S.puff('#d5d9de'), x + Math.cos(c.aim + q) * d, y + Math.sin(c.aim + q) * d, 0.6 + t * 0.5, i + t, a * 0.75); }
    put(ctx, S.blast(s.c), x + ux * 27 * K, y + uy * 27 * K, (0.6 + s.p * 0.12) * (1 - t * 0.4), c.born, (1 - t) * (1 - t));
  } else if (c.kind === 'stun') {
    ctx.beginPath(); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, d = 22 + 32 * out; ctx.moveTo(x + Math.cos(q) * d, y + Math.sin(q) * d); ctx.lineTo(x + Math.cos(q) * (d + (i % 3 ? 7 : 13)), y + Math.sin(q) * (d + (i % 3 ? 7 : 13))); }
    ctx.globalAlpha = a; ctx.strokeStyle = shade(s.c, -0.5); ctx.lineWidth = 5.4; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.8; ctx.stroke();
  } else if (c.kind === 'spikes') {
    for (let i = 0; i < 7; i++) { const q = i / 7 * TAU; put(ctx, S.ice(), x + Math.cos(q) * 25, y + Math.sin(q) * 17 - out * 16, 1.3 * (0.5 + out * 0.6), -Math.PI / 2 + Math.cos(q) * 0.5, a); }
  } else {
    // fan, burst and spines: a crown of short strokes opens all the way round
    const n = c.kind === 'spines' ? 8 : 12, long = c.kind === 'spines' ? 26 : 11;
    ctx.beginPath(); for (let i = 0; i < n; i++) { const q = c.aim + (i + (c.kind === 'spines' ? 0 : 0.5)) / n * TAU, d = 22 + 26 * out; ctx.moveTo(x + Math.cos(q) * d, y + Math.sin(q) * d); ctx.lineTo(x + Math.cos(q) * (d + long * (1 - t * 0.5)), y + Math.sin(q) * (d + long * (1 - t * 0.5))); }
    ctx.globalAlpha = a; ctx.strokeStyle = shade(s.c, -0.55); ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = s.c; ctx.lineWidth = 2.8; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- States that last: surge, storm, overclock and tonic ----------
/** Drawn in the unit's own space, under the cat. */
export function drawStates(ctx, u, view) {
  const r = u.radius * view.unitK, time = isCalm() ? 0 : view.time, rich = view.quality !== 'low', s = styleOf(u);
  if (u.tonicTimer > 0) {
    // Tonic: green fizz rises from the feet
    put(ctx, glow('#a8f05b'), 0, 4, r * 1.9 / 16, 0, 0.55);
    for (let i = 0; i < (rich ? 5 : 3); i++) { const p = (view.time * 0.9 + i * 0.21 + u.id * 0.13) % 1; put(ctx, S.bubble('#a8f05b'), Math.sin(i * 2.4) * r * 0.95, r * 0.8 - p * r * 2.1, 0.45 + (i % 3) * 0.16, 0, Math.sin(p * Math.PI)); }
  }
  if (u.overclockTimer > 0) {
    // Overclock: a toothed ring turns round the stand
    put(ctx, sprite('state:gear', 30, (g) => { g.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, q = i % 4 < 2 ? 28 : 24; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.moveTo(20.5, 0); g.arc(0, 0, 20.5, 0, TAU, true); g.fillStyle = 'rgba(255,181,46,0.85)'; g.fill(); ink(g, 1.4, '#8a4f08'); }), 0, 4, r * 1.5 / 28, time * 2.4, 0.9);
  }
  if (u.surgeTimer > 0 || u.stormTimer > 0) {
    // Surge: the cat's own shots circle it, ready to go
    const c = s?.c || '#ff8a5a', shot = s && (shotPicture(s) || hitPicture(s)), n = u.stormTimer > 0 ? 7 : 4, own = !!shotPicture(s);
    put(ctx, glow(c), 0, 0, r * 2.2 / 16, 0, 0.6);
    for (let i = 0; i < n; i++) { const a = time * (u.stormTimer > 0 ? 6 : 4) + i / n * TAU; put(ctx, shot, Math.cos(a) * r * 1.6, 4 + Math.sin(a) * r * 1.05, (own ? 0.78 : 0.34) * view.unitK, own ? a + Math.PI / 2 : 0, 0.95); }
  }
}
/** The Captain Cat does not shoot: its call rolls over the towers it leads while enemies are about. */
export function drawCall(ctx, u, view) {
  const s = styleOf(u), p = (view.time * 0.42 + u.id * 0.27) % 1;
  if (!s || p > 0.42) return;
  const q = p / 0.42, a = Math.sin(q * Math.PI) * 0.75;
  ctx.lineCap = 'round'; ctx.strokeStyle = s.c;
  for (let i = 0; i <= 1 + s.p; i++) { const d = (18 + q * 34 + i * 7) * view.unitK; ctx.globalAlpha = a * (1 - i * 0.2); ctx.lineWidth = 3.2 - i * 0.5; ctx.beginPath(); for (const w of [-Math.PI / 2, 0, Math.PI]) { ctx.moveTo(Math.cos(w - 0.42) * d, Math.sin(w - 0.42) * d); ctx.arc(0, 0, d, w - 0.42, w + 0.42); } ctx.stroke(); }
  ctx.globalAlpha = 1;
}
