// SUNFORGE: BASTION PROTOCOL — Unit composition: towers, heroes, summons, foes, bosses & their status overlays

import { TOWER_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { DAMAGE_META } from '../config/balance.js';
import { drawWarden } from './TowerArt.js';
import { drawFoe, visualRadius } from './EnemyArt.js';
import { drawBoss } from './BossArt.js';
import { sprite, blit, ball, oval, slab, poly, glow, ink, shade, alpha, OUTLINE } from './SpriteKit.js';

const FONT = 'system-ui, sans-serif';
const padK = (unitK) => 1 + (unitK - 1) * 0.3;

export function paintPortrait(canvas, id, isHero = false, tiers = [0, 0, 0], ascended = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const def = isHero ? HERO_DEFS[id] : TOWER_DEFS[id];
  if (!def) return;
  ctx.save();
  ctx.translate(w / 2, h / 2 + 1);
  drawWarden(ctx, { defId: id, color: def.color, accent: def.accent, r: Math.min(w, h) * 0.32, angle: -0.35, tiers, ascended, isHero, level: 10, time: 0.5 });
  ctx.restore();
}

export function paintEnemyPortrait(canvas, enemyOrId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const id = typeof enemyOrId === 'string' ? enemyOrId : enemyOrId.defId;
  const def = ENEMY_DEFS[id] || BOSS_DEFS[id];
  if (!def) return;
  const src = typeof enemyOrId === 'string' ? {} : enemyOrId;
  const look = { ...def, defId: id, angle: -0.2, bossPhase: src.bossPhase || 0, crackStage: src.crackStage || 0, aegisType: src.aegisType, hitFlash: 0 };
  ctx.save();
  ctx.translate(w / 2, h / 2);
  if (BOSS_DEFS[id]) drawBoss(ctx, look, Math.min(w, h) * 0.34, 0.8);
  else drawFoe(ctx, look, Math.min(w, h) * 0.31, 0.8);
  ctx.restore();
}

/** Ghost used while dragging a unit onto the field. */
export function drawPlacementGhost(ctx, defId, isHero, x, y, ok, view) {
  const def = isHero ? HERO_DEFS[defId] : TOWER_DEFS[defId];
  if (!def) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = ok ? 0.95 : 0.55;
  drawWarden(ctx, { defId, color: def.color, accent: def.accent, r: (isHero ? 19 : (def.radius || 17)) * view.unitK, padR: (isHero ? 19 : (def.radius || 17)) * padK(view.unitK), angle: -0.6, tiers: [0, 0, 0], isHero, level: 1, time: view.time });
  ctx.restore();
}

// ---------- Presentation-only memory (never touches the simulation) ----------
const memory = new WeakMap();
/** Elastic scale: drop-in when built, punch when upgraded. */
function growth(unit, rank, now) {
  let m = memory.get(unit);
  if (!m) { m = { rank, at: now }; memory.set(unit, m); }
  if (m.rank !== rank) { m.rank = rank; m.at = now; }
  const t = (now - m.at) / 0.5;
  return t >= 1 ? 1 : 1 + Math.sin(t * Math.PI * 2.5) * 0.3 * (1 - t) * (1 - t);
}

/** 0..1: how much power a slow weapon has gathered for its next shot. Quick weapons get none, recoil is enough for them. */
function chargeOf(unit, hunting, now) {
  const heavy = unit.rate > 0 ? Math.max(0, Math.min(1, (1.45 - unit.rate) / 0.5)) : 0;
  if (!heavy) return 0;
  const m = memory.get(unit), dt = Math.max(0, Math.min(0.1, now - (m.seen ?? now)));
  m.seen = now;
  m.heat = (m.heat || 0) + ((hunting && !(unit.jamTimer > 0) ? 1 : 0) - (m.heat || 0)) * Math.min(1, dt * 5);
  return heavy * m.heat * Math.max(0, Math.min(1, 1 - (unit.cd || 0) * unit.rate));
}

function tag(ctx, text, y, color, border, k = 1) {
  ctx.save();
  ctx.translate(0, y - 3); ctx.scale(k, k); y = 3;
  ctx.font = `800 9px ${FONT}`;
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 10;
  ctx.fillStyle = 'rgba(14,20,30,0.9)';
  ctx.beginPath(); ctx.roundRect(-w / 2, y - 9.5, w, 13, 6.5); ctx.fill();
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.fillStyle = color;
  ctx.fillText(text, 0, y);
  ctx.restore();
}

function rangeDisc(ctx, x, y, r, rgb, time) {
  ctx.save();
  ctx.fillStyle = `rgba(${rgb},0.13)`;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
  ctx.setLineDash([11, 7]); ctx.lineDashOffset = -time * 14; ctx.stroke();
  ctx.restore();
}

const shadow = () => sprite('shadow', 16, (g) => {
  const rg = g.createRadialGradient(0, 0, 3, 0, 0, 15);
  rg.addColorStop(0, 'rgba(8,16,26,0.5)'); rg.addColorStop(0.65, 'rgba(8,16,26,0.3)'); rg.addColorStop(1, 'rgba(8,16,26,0)');
  g.fillStyle = rg; g.fillRect(-16, -16, 32, 32);
});
function castShadow(ctx, y, rx, ry) {
  ctx.save(); ctx.translate(0, y); ctx.scale(rx / 13, ry / 13); blit(ctx, shadow()); ctx.restore();
}

function drawSummon(ctx, s, time) {
  const R = s.isTitan ? 17 : 10;
  const bob = Math.sin(time * 5 + s.id) * 1.4;
  castShadow(ctx, s.flying ? R + 10 : R * 0.7, R * 1.05, R * 0.55);
  // Fades in its last two seconds so the player sees it running out
  if (s.life < 2) ctx.globalAlpha *= 0.45 + 0.55 * Math.abs(Math.sin(time * 9));
  ctx.translate(0, s.flying ? bob - 4 : -Math.abs(bob));
  ctx.scale(R / 10, R / 10);
  if (s.flying) {
    ctx.rotate(s.angle);
    const f = 0.85 + Math.sin(time * 13 + s.id) * 0.3;
    for (const d of [-1, 1]) { ctx.save(); ctx.scale(1, d * f); blit(ctx, sprite(`sw:${s.color}`, 22, (g) => poly(g, [5, 2, -3, 17, -10, 13, -7, 2], shade(s.color, 0.3), 1.6))); ctx.restore(); }
    blit(ctx, sprite(`sb:${s.type}:${s.color}`, 16, (g) => {
      poly(g, [-6, 0, -14, -5, -12, 0, -14, 5], shade(s.color, -0.2), 1.5); oval(g, 0, 0, 9.5, 5.4, s.color, 1.8); poly(g, [8, -2, 13, 0, 8, 2], '#ffcf45', 1.1);
      for (const d of [-1, 1]) { g.fillStyle = OUTLINE; g.beginPath(); g.arc(6, d * 2.4, 1.3, 0, 7); g.fill(); }
    }));
  } else {
    blit(ctx, sprite(`sg:${s.type}:${s.color}`, 18, (g) => {
      for (const d of [-1, 1]) ball(g, d * 9.5, 2, 4.2, shade(s.color, -0.15), 1.6);
      slab(g, -8, -9, 16, 17, 5.5, s.color, 1.9); g.fillStyle = '#121a26'; g.beginPath(); g.roundRect(-5.5, -5, 11, 5.5, 2.4); g.fill();
      for (const d of [-1, 1]) { g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(d * 2.6, -2.2, 1.5, 0, 7); g.fill(); }
      if (s.type === 'turret_bot') slab(g, 3, -13, 11, 4.6, 2, '#aebccb', 1.4); else ball(g, 0, 4, 2.4, '#fff6c4', 1);
    }));
  }
}

function drawEnemy(ctx, e, time, selected, unitK) {
  const hidden = e.stealth && e.revealedTimer <= 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (hidden) ctx.globalAlpha = 0.45 + Math.sin(time * 4 + e.id) * 0.06;
  if (e.isDecoy) ctx.globalAlpha = 0.6;
  const R = (e.isBoss ? e.radius : visualRadius(e)) * unitK;
  const lift = e.flying ? 9 : 0;

  castShadow(ctx, e.flying ? R + 9 : R * 0.72, R * (e.flying ? 0.85 : 1.02), R * 0.5);

  if (selected) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -time * 20;
    ctx.beginPath(); ctx.arc(0, 0, R + 8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  if (e.disruptCd > 0 && !e.isBoss) {
    const p = (time * 0.8 + e.id * 0.37) % 1;
    ctx.strokeStyle = alpha(e.defId === 'frost_howler' ? '#9ae8ff' : '#ffc23e', 0.7 * (1 - p)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, R + p * 16, 0, Math.PI * 2); ctx.stroke();
  }

  const frozen = e.freezeTimer > 0;
  const gait = e.dist * 0.2 + e.id;
  // Little feet patter under ground troops
  if (!e.flying && !e.isBoss) {
    const f = sprite('foot', 5, (g) => oval(g, 0, 0, 3.8, 2.6, '#38404e', 1.3));
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(d * R * 0.45 + Math.sin(gait + (d > 0 ? Math.PI : 0)) * R * 0.17, R * 0.86 - Math.max(0, Math.cos(gait + (d > 0 ? Math.PI : 0))) * 2.2);
      blit(ctx, f, R / 13); ctx.restore();
    }
  }

  ctx.save();
  let sx = 1, sy = 1, y = 0;
  if (e.flying) y = -lift * 0.35 + (frozen ? 0 : Math.sin(time * 4 + e.id) * 1.6);
  else if (!e.isBoss && !frozen) { const b = Math.abs(Math.sin(gait)); y = -b * R * 0.13; sy = 0.96 + b * 0.07; sx = 1.03 - b * 0.05; }
  // Inner layers pop out of the broken shell with a stretch; every hit gives a squash
  if (e.bornTimer > 0) { const p = 1 - e.bornTimer / 0.18; const s = 0.45 + 0.55 * p + Math.sin(p * Math.PI) * 0.4; sx *= s; sy *= s; }
  if (e.hitFlash > 0) { const p = e.hitFlash / 0.09; const m = e.isBoss ? 0.035 : 0.13; sx *= 1 + p * m; sy *= 1 - p * m; }
  ctx.translate(0, y); ctx.scale(sx, sy);
  if (e.isBoss) drawBoss(ctx, e, R, time); else drawFoe(ctx, e, R, time);
  ctx.restore();

  if (e.shield > 0) {
    ctx.save();
    const s = sprite('bubble', 20, (g) => {
      const rg = g.createRadialGradient(-5, -6, 2, 0, 0, 16);
      rg.addColorStop(0, 'rgba(225,250,255,0.42)'); rg.addColorStop(0.6, 'rgba(110,215,255,0.1)'); rg.addColorStop(1, 'rgba(90,205,255,0.5)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); ink(g, 1.7, '#8fe6ff');
      g.beginPath(); g.arc(0, 0, 12.5, -2.6, -1.7); ink(g, 2.4, 'rgba(255,255,255,0.85)');
    });
    ctx.globalAlpha *= 0.55 + 0.45 * Math.min(1, e.shield / Math.max(1, e.maxShield));
    ctx.translate(0, y); blit(ctx, s, (R * 1.24 + Math.sin(time * 5 + e.id) * 0.5) / 16);
    ctx.restore();
  }
  if (frozen) {
    blit(ctx, sprite('iceblock', 20, (g) => {
      poly(g, [-13, -8, -5, -15, 8, -14, 15, -4, 12, 10, 2, 15, -11, 11, -15, 2], 'rgba(170,236,255,0.55)', 1.8);
      poly(g, [-9, -7, -2, -12, -5, 2], 'rgba(255,255,255,0.75)', 0); poly(g, [6, 6, 11, 0, 8, 10], 'rgba(255,255,255,0.5)', 0);
    }), R / 12.5);
  } else if (e.chillTimer > 0) {
    ctx.save(); ctx.globalAlpha *= 0.4; blit(ctx, glow('#8fe6ff'), R * 1.5 / 16); ctx.restore();
  }
  if (e.burnTimer > 0) {
    const s = sprite('flame', 8, (g) => { g.beginPath(); g.moveTo(0, -7); g.quadraticCurveTo(6, 0, 3.6, 4); g.quadraticCurveTo(0, 8, -3.6, 4); g.quadraticCurveTo(-6, 0, 0, -7); g.fillStyle = '#ff7a22'; g.fill(); g.beginPath(); g.ellipse(0, 2.4, 1.8, 3, 0, 0, 7); g.fillStyle = '#fff0a0'; g.fill(); });
    for (let i = 0; i < 3; i++) { const p = (time * 1.9 + i / 3 + e.id * 0.17) % 1; ctx.save(); ctx.translate((i - 1) * R * 0.6, R * 0.25 - p * R * 1.3); blit(ctx, s, (1 - p) * R / 11); ctx.restore(); }
  }
  if (e.poisonStacks > 0) {
    const s = sprite('toxin', 5, (g) => ball(g, 0, 0, 3.8, '#9df04a', 1));
    for (let i = 0; i < Math.min(4, 1 + e.poisonStacks); i++) { const p = (time * 1.1 + i * 0.29 + e.id * 0.31) % 1; ctx.save(); ctx.translate(Math.sin(i * 2.6 + p * 3) * R * 0.7, R * 0.3 - p * R * 1.4); blit(ctx, s, (0.35 + p * 0.5) * R / 12); ctx.restore(); }
  }
  if (e.stunTimer > 0) {
    for (let i = 0; i < 3; i++) { const t = time * 5 + i * 2.09; ctx.save(); ctx.translate(Math.cos(t) * R * 0.75, -R - 4 + Math.sin(t) * 3); blit(ctx, sprite('stun', 5, (g) => { g.beginPath(); for (let j = 0; j < 10; j++) { const q = j * Math.PI / 5, rr = j % 2 ? 1.8 : 4.2; g[j ? 'lineTo' : 'moveTo'](Math.cos(q) * rr, Math.sin(q) * rr); } g.closePath(); g.fillStyle = '#ffe14f'; g.fill(); ink(g, 0.9); })); ctx.restore(); }
  }

  // Health bar only where cracks alone don't tell the story
  if (!e.isBoss && (e.elite || (e.maxHp >= 60 && e.hp < e.maxHp))) {
    const bw = Math.max(24, R * 1.8), x = -bw / 2, by = -R - 9;
    ctx.fillStyle = 'rgba(14,20,30,0.85)'; ctx.beginPath(); ctx.roundRect(x - 1.2, by - 1.2, bw + 2.4, 5.8, 2.9); ctx.fill();
    const p = Math.max(0, e.hp / e.maxHp);
    if (p > 0.03) { ctx.fillStyle = p > 0.6 ? '#7be04a' : p > 0.3 ? '#ffc62e' : '#ff5a3c'; ctx.beginPath(); ctx.roundRect(x, by, bw * p, 3.4, 1.7); ctx.fill(); }
    if (e.maxShield > 0 && e.shield > 0) { ctx.fillStyle = '#7fe0ff'; ctx.fillRect(x, by - 3.4, bw * Math.min(1, e.shield / e.maxShield), 2); }
  }
  ctx.restore();
}

export function renderUnits(ctx, state, selectedId, view) {
  const { time, unitK, textK } = view;

  for (const m of [...state.towers, ...(state.hero ? [state.hero] : [])]) {
    if (m.id === selectedId) rangeDisc(ctx, m.x, m.y, m.range, m === state.hero ? '255,120,140' : '255,255,255', time);
  }

  // Ground forces walk under towers' barrels; flyers pass above everything
  for (const e of state.enemies) if (!e.dead && !e.flying) drawEnemy(ctx, e, time, e.id === selectedId, unitK);
  for (const s of state.summons) { ctx.save(); ctx.translate(s.x, s.y); drawSummon(ctx, s, time); ctx.restore(); }

  const crew = state.hero ? [...state.towers, state.hero] : [...state.towers];
  crew.sort((a, b) => a.y - b.y);
  const hunting = state.enemies.some(e => !e.dead);
  for (const u of crew) {
    const isHero = u === state.hero;
    const def = isHero ? u : TOWER_DEFS[u.defId];
    if (!def) continue;
    const rank = isHero ? Math.floor(u.level / 5) : u.tiers[0] + u.tiers[1] + u.tiers[2] + (u.ascended || 0) * 10;
    const g = growth(u, rank, time);
    ctx.save();
    ctx.translate(u.x, u.y);
    if (u.overclockTimer > 0) { ctx.save(); ctx.globalAlpha = 0.6 + Math.sin(time * 12) * 0.2; blit(ctx, glow('#ffb52e'), u.radius * 2.3 / 16); ctx.restore(); }
    ctx.save();
    ctx.scale(g, 2 - g);
    if (u.jamTimer > 0) ctx.translate(Math.sin(time * 50) * 0.9, 0);
    drawWarden(ctx, {
      defId: u.defId, color: def.color, accent: def.accent, r: u.radius * unitK, padR: u.radius * padK(unitK), angle: u.angle, tiers: u.tiers || [0, 0, 0], ascended: u.ascended || 0,
      isHero, level: u.level, time, recoil: u.recoil, charge: chargeOf(u, hunting, time), muzzleFlash: u.muzzleFlash, seed: u.id % 17, muzzleColor: DAMAGE_META[u.dmgType]?.color
    });
    ctx.restore();

    if (isHero) tag(ctx, `LV ${u.level}`, u.radius + 11 + (textK - 1) * 6, '#ffe58a', u.accent, textK);
    else if (u.jamTimer > 0) {
      for (let i = 0; i < 3; i++) { const a = Math.floor(time * 14 + i * 3) * 1.9; ctx.strokeStyle = '#ffe14f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.lineTo(Math.cos(a + 0.4) * 14, Math.sin(a + 0.4) * 14); ctx.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); ctx.stroke(); }
      tag(ctx, 'JAMMED', -u.radius - 9, '#ffc23e', '#ffc23e', textK);
    } else if (u.ascended > 0) tag(ctx, `☀ ${'I'.repeat(u.ascended)}`, -u.radius - 11, '#ffe169', '#ffe169', textK);
    else if (u.isBank && u.bankBalance > 0) tag(ctx, `${Math.round(u.bankBalance)}g`, -u.radius - 11, '#ffe58a', '#f2b830', textK);
    ctx.restore();
  }

  for (const e of state.enemies) if (!e.dead && e.flying) drawEnemy(ctx, e, time, e.id === selectedId, unitK);
}
