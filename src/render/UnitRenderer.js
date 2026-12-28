// SUNFORGE: BASTION PROTOCOL — Animated 2.5D Silhouettes for 18 Towers, 8 Heroes, 28 Enemies, 5 Bosses & Portraits

import { TOWER_DEFS } from '../data/towers.js';
import { HERO_DEFS } from '../data/heroes.js';
import { ENEMY_DEFS } from '../data/enemies.js';
import { BOSS_DEFS } from '../data/bosses.js';
import { DAMAGE_META } from '../config/balance.js';

function drawMuzzleFlash(g, x, y, color) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#fff9d6';
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const rad = i % 2 === 0 ? 10 : 4;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = color; g.lineWidth = 1.4; g.stroke();
  g.restore();
}

function drawTowerSilhouette(g, defId, color, accent, r, angle = 0, maxTier = 0, isHero = false, time = 0, recoil = 0, muzzleFlash = 0) {
  // Tier-5 Apex rotating golden halo ring!
  if (!isHero && maxTier >= 5) {
    g.save();
    g.rotate(time * 1.4);
    g.strokeStyle = 'rgba(255,225,105,0.85)';
    g.lineWidth = 2.2;
    g.setLineDash([7, 5]);
    g.beginPath(); g.arc(0, 0, r + 5.5, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  // Base shadow
  g.fillStyle = 'rgba(0,0,0,0.36)';
  g.beginPath(); g.ellipse(0, r * 0.28, r + 2.5, r * 0.9, 0, 0, Math.PI * 2); g.fill();

  // Pedestal plate
  g.fillStyle = isHero ? '#3b242c' : '#242f3d';
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = isHero ? '#f5cb3b' : (maxTier >= 5 ? '#ffe169' : maxTier >= 3 ? '#3fd4c2' : 'rgba(255,240,200,0.40)');
  g.lineWidth = isHero || maxTier >= 5 ? 2.6 : 1.7;
  g.stroke();

  g.save();
  g.rotate(angle);
  const kick = -recoil * 4.2;

  if (isHero) {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(-r * 0.85, -r * 0.5); g.lineTo(-r * 0.15, 0); g.lineTo(-r * 0.85, r * 0.5); g.closePath(); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
    g.fillStyle = accent; g.beginPath(); g.roundRect(4 + kick, -3.5, r * 0.98, 7, 3); g.fill();
    g.fillStyle = '#fff5d4';
    g.beginPath(); g.moveTo(0, -6); g.lineTo(6, 0); g.lineTo(0, 6); g.lineTo(-6, 0); g.closePath(); g.fill();
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.05, 0, accent);
  } else if (defId === 'marksman') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#cbd5e0'; g.fillRect(kick, -3.5, r * 1.08, 7);
    if (maxTier >= 2) { g.fillStyle = accent; g.fillRect(3 + kick, -6.5, r * 0.75, 2.6); g.fillRect(3 + kick, 3.9, r * 0.75, 2.6); }
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.08, 0, accent);
  } else if (defId === 'ranger') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2.8;
    g.beginPath(); g.arc(3 + kick * 0.5, 0, r * 0.74, -1.05, 1.05); g.stroke();
    g.strokeStyle = '#eef5f8'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(3 + Math.cos(-1.05) * r * 0.74, Math.sin(-1.05) * r * 0.74); g.lineTo(-2 + kick, 0); g.lineTo(3 + Math.cos(1.05) * r * 0.74, Math.sin(1.05) * r * 0.74); g.stroke();
    g.fillStyle = '#fff5d4'; g.fillRect(kick, -1.5, r * 1.15, 3);
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.15, 0, accent);
  } else if (defId === 'artillery') {
    g.fillStyle = '#332924'; g.beginPath(); g.roundRect(-r * 0.68, -r * 0.62, r * 1.36, r * 1.24, 4); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.64, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#404a54'; g.beginPath(); g.roundRect(kick, -6.5, r * 1.16, 13, 4); g.fill();
    g.fillStyle = accent; g.fillRect(r * 0.74 + kick, -7.2, 4.5, 14.4);
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.22, 0, accent);
  } else if (defId === 'cryomancer') {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = (Math.PI * 2 * i) / 6; const px = Math.cos(a) * r * 0.78, py = Math.sin(a) * r * 0.78; if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.closePath(); g.fill();
    g.save(); g.rotate(time * 1.3);
    g.fillStyle = accent;
    g.beginPath(); g.moveTo(0, -r * 0.56); g.lineTo(r * 0.42, 0); g.lineTo(0, r * 0.56); g.lineTo(-r * 0.42, 0); g.closePath(); g.fill();
    g.restore();
  } else if (defId === 'chronomancer') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.58, 0, Math.PI * 2); g.stroke();
    // Spinning astrolabe hands
    g.save(); g.rotate(time * 2.2); g.strokeStyle = '#fff5d4'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.5, 0); g.stroke(); g.restore();
    g.save(); g.rotate(time * 0.6); g.strokeStyle = accent; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.36, 0); g.stroke(); g.restore();
  } else if (defId === 'engineer') {
    g.save(); g.rotate(time * 1.1);
    g.fillStyle = '#c2922f';
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.fillRect(r * 0.46, -3, 6, 6);
    }
    g.restore();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.68, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#cbd5e0'; g.fillRect(kick, -3.5, r * 0.95, 7);
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
  } else if (defId === 'alchemist') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.74, 0, Math.PI * 2); g.fill();
    const bub = (Math.sin(time * 5.2) + 1) * 0.5;
    g.fillStyle = '#24472c'; g.beginPath(); g.arc(0, 0, r * 0.52, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.beginPath(); g.arc(-2, 1, 4.5 + bub * 1.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#dfffab'; g.beginPath(); g.arc(3, -3, 2.5 - bub * 0.7, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.fillRect(4 + kick, -3, r * 0.62, 6);
  } else if (defId === 'pyromancer') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.76, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#33221c'; g.beginPath(); g.roundRect(kick, -6, r * 0.98, 12, 3); g.fill();
    const flick = 3.5 + Math.sin(time * 16) * 1.6;
    g.fillStyle = '#ff6a26'; g.beginPath(); g.arc(r * 0.95 + kick, 0, flick + 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(r * 0.98 + kick, 0, flick, 0, Math.PI * 2); g.fill();
  } else if (defId === 'tesla') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, r * 0.5, 0, Math.PI * 2); g.stroke();
    const pulse = (Math.sin(time * 9) + 1) * 0.5;
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, 5.5 + pulse * 2.2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff9c4'; g.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + i * 2.1;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65); g.stroke();
    }
  } else if (defId === 'refinery') {
    const press = (Math.sin(time * 3.5) + 1) * 0.5;
    g.fillStyle = color; g.beginPath(); g.roundRect(-r * 0.76, -r * 0.76, r * 1.52, r * 1.52, 5); g.fill();
    g.fillStyle = accent; g.fillRect(-r * (0.36 + press * 0.1), -r * (0.36 + press * 0.1), r * (0.72 + press * 0.2), r * (0.72 + press * 0.2));
    g.fillStyle = '#33220a'; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
  } else if (defId === 'commander') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.fill();
    g.save(); g.rotate(time * 1.6);
    g.strokeStyle = accent; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, r * 0.62, -0.8, 0.8); g.stroke();
    g.restore();
    g.fillStyle = accent;
    g.beginPath(); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.52, r * 0.35); g.lineTo(-r * 0.52, r * 0.35); g.closePath(); g.fill();
  } else if (defId === 'medic') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.78, 0, Math.PI * 2); g.fill();
    const glow = (Math.sin(time * 3.8) + 1) * 0.5;
    g.strokeStyle = `rgba(110,245,220,${0.4 + glow * 0.45})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.64, 0, Math.PI * 2); g.stroke();
    g.fillStyle = accent; g.fillRect(-3.2, -r * 0.48, 6.4, r * 0.96); g.fillRect(-r * 0.48, -3.2, r * 0.96, 6.4);
  } else if (defId === 'sniper') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.70, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.fillRect(kick, -2.5, r * 1.42, 5);
    g.fillStyle = '#eef5f8'; g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.fill();
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.42, 0, accent);
  } else if (defId === 'assassin') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.70, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent;
    g.beginPath(); g.moveTo(r * 1.12 + kick, 0); g.lineTo(0, -5.5); g.lineTo(0, 5.5); g.closePath(); g.fill();
    g.fillStyle = '#eef5f8'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
  } else if (defId === 'summoner') {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.76, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 3; i++) {
      const a = time * 2.5 + (Math.PI * 2 * i) / 3;
      g.fillStyle = accent;
      g.beginPath(); g.arc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, 3.6, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#fff5d4'; g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.fill();
  } else if (defId === 'trapper') {
    g.fillStyle = color; g.beginPath(); g.roundRect(-r * 0.72, -r * 0.65, r * 1.44, r * 1.3, 6); g.fill();
    g.fillStyle = '#2d323a'; g.beginPath(); g.arc(0, 0, r * 0.48, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d99e32'; g.fillRect(4 + kick, -3.5, r * 0.72, 7);
  } else if (defId === 'sunweaver') {
    // Golden solar mirror petals + bright focusing lens
    g.save(); g.rotate(time * 0.9);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = color;
      g.beginPath(); g.roundRect(r * 0.35, -4, r * 0.52, 8, 3); g.fill();
    }
    g.restore();
    g.fillStyle = '#472a0b'; g.beginPath(); g.arc(0, 0, r * 0.56, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, r * 0.34, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fffdf0'; g.fillRect(2 + kick, -2.5, r * 0.88, 5);
  } else if (defId === 'warden') {
    // Heavy octagonal hydraulic piston slammer
    const slam = (Math.sin(time * 2.8) + 1) * 0.5;
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (Math.PI * 2 * i) / 8 + 0.4; const px = Math.cos(a) * r * 0.8, py = Math.sin(a) * r * 0.8; if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.closePath(); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, r * (0.34 + slam * 0.14), 0, Math.PI * 2); g.fill();
    g.fillStyle = '#20262e'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.74, 0, Math.PI * 2); g.fill();
    g.fillStyle = accent; g.beginPath(); g.roundRect(kick, -4.5, r * 0.98, 9, 3); g.fill();
  }

  g.restore();

  if (!isHero && maxTier > 0) {
    const pipW = Math.min(5, maxTier);
    for (let i = 0; i < pipW; i++) {
      g.fillStyle = i === 4 ? '#ffe169' : '#3fd4c2';
      g.fillRect(-10 + i * 4.5, r + 2, 3.5, 3);
    }
  }
}

export function paintPortrait(canvas, id, isHero = false, tiers = [0, 0, 0]) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const def = isHero ? HERO_DEFS[id] : TOWER_DEFS[id];
  if (!def) return;
  const maxTier = Math.max(...tiers);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  drawTowerSilhouette(ctx, id, def.color, def.accent, Math.min(w, h) * 0.34, -0.4, maxTier, isHero, 0.5, 0, 0);
  ctx.restore();
}

export function paintEnemyPortrait(canvas, enemyOrId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const e = typeof enemyOrId === 'string' ? (ENEMY_DEFS[enemyOrId] || BOSS_DEFS[enemyOrId]) : enemyOrId;
  if (!e) return;
  const r = Math.min(w, h) * 0.32;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.fillStyle = e.color || '#5a6875';
  if (e.flying) {
    ctx.beginPath(); ctx.moveTo(r * 1.1, 0); ctx.lineTo(-r * 0.85, -r * 0.85); ctx.lineTo(-r * 0.35, 0); ctx.lineTo(-r * 0.85, r * 0.85); ctx.closePath(); ctx.fill();
  } else if (e.isBoss || e.tag === 'armored' || e.tag === 'miniboss') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = (Math.PI * 2 * i) / 6; const px = Math.cos(a) * r, py = Math.sin(a) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = e.accent || '#f5cb3b'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = e.accent || '#fff'; ctx.beginPath(); ctx.arc(r * 0.25, 0, Math.max(3, r * 0.24), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function renderUnits(ctx, state, selectedId, dt) {
  const time = performance.now() * 0.001;
  const pulse = (Math.sin(time * 6) + 1) * 0.5;

  // 1. Allied Summons (Golems, Drakes, Hawks, Arc-Bots)
  for (const s of state.summons) {
    ctx.save();
    ctx.translate(s.x, s.y);
    const rad = s.isTitan ? 16 : 9.5;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(0, rad * 0.65, rad, rad * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(s.angle);
    ctx.fillStyle = s.color;
    if (s.type === 'drake' || s.type === 'hawk') {
      const flap = Math.sin(time * 12 + s.id) * 0.22;
      ctx.beginPath(); ctx.moveTo(rad, 0); ctx.lineTo(-rad * 0.7, -rad * (1 + flap)); ctx.lineTo(-rad * 0.3, 0); ctx.lineTo(-rad * 0.7, rad * (1 + flap)); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.roundRect(-rad * 0.8, -rad * 0.8, rad * 1.6, rad * 1.6, 4); ctx.fill();
      ctx.strokeStyle = '#fff5d4'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Deployed Towers
  for (const t of state.towers) {
    const def = TOWER_DEFS[t.defId];
    if (!def) continue;
    const isSel = t.id === selectedId;
    if (isSel) {
      ctx.save();
      ctx.fillStyle = 'rgba(242,184,48,0.10)';
      ctx.strokeStyle = 'rgba(245,203,59,0.75)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(t.x, t.y);
    drawTowerSilhouette(ctx, t.defId, def.color, def.accent, t.radius, t.angle, Math.max(...t.tiers), false, time, t.recoil || 0, t.muzzleFlash || 0);

    if (t.jamTimer > 0) {
      ctx.strokeStyle = '#f5b82e';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, t.radius + 4 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f5b82e';
      ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('JAM', 0, -t.radius - 4);
    } else if (t.overclockTimer > 0) {
      ctx.strokeStyle = '#69f0e0';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, t.radius + 4, 0, Math.PI * 2); ctx.stroke();
    }
    if (t.isBank && t.bankBalance > 0) {
      ctx.fillStyle = 'rgba(10,16,24,0.88)';
      ctx.beginPath(); ctx.roundRect(-22, -t.radius - 16, 44, 13, 3); ctx.fill();
      ctx.fillStyle = '#ffe58a';
      ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(t.bankBalance)}g`, 0, -t.radius - 6);
    }
    ctx.restore();
  }

  // 3. Deployed Hero
  if (state.hero) {
    const h = state.hero;
    if (h.id === selectedId) {
      ctx.save();
      ctx.fillStyle = 'rgba(232,93,117,0.10)';
      ctx.strokeStyle = 'rgba(245,203,59,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(h.x, h.y);
    drawTowerSilhouette(ctx, h.defId, h.color, h.accent, h.radius, h.angle, 5, true, time, h.recoil || 0, h.muzzleFlash || 0);
    ctx.fillStyle = '#121822';
    ctx.beginPath(); ctx.roundRect(-14, h.radius - 2, 28, 12, 4); ctx.fill();
    ctx.fillStyle = '#ffe58a';
    ctx.font = 'bold 8.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`LV${h.level}`, 0, h.radius + 7);
    ctx.restore();
  }

  // 4. Enemies & 5 Multi-Phase Bosses
  for (const e of state.enemies) {
    if (e.dead) continue;
    ctx.save();
    const isStealthed = e.stealth && e.revealedTimer <= 0;
    if (isStealthed) ctx.globalAlpha = 0.42;
    if (e.isDecoy) ctx.globalAlpha = 0.6;

    ctx.translate(e.x, e.y);
    const r = e.radius;

    // Selected enemy reticle
    if (selectedId === e.id) {
      ctx.strokeStyle = '#ffe169';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, e.flying ? r + 9 : r * 0.68, r * 0.9, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Disruptor warning pulse ring
    if (e.disruptCd > 0 && !e.isBoss) {
      ctx.strokeStyle = e.defId === 'frost_howler' ? 'rgba(154,232,255,0.45)' : 'rgba(245,184,46,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r + 4 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
    }

    // Boss rotating ring & Solaris Aegis
    if (e.isBoss) {
      ctx.save();
      ctx.rotate(time * (1.2 + e.bossPhase * 0.8));
      ctx.strokeStyle = e.aegisType ? (DAMAGE_META[e.aegisType]?.color || '#ffe169') : e.accent;
      ctx.lineWidth = 3.6;
      ctx.setLineDash([14, 7]);
      ctx.beginPath(); ctx.arc(0, 0, r + 7 + pulse * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Animated scuttling legs on non-flying ground units
    if (!e.flying && !e.isBoss) {
      const legSwing = Math.sin(e.dist * 0.28 + e.id) * 3.5;
      ctx.save();
      ctx.rotate(e.angle);
      ctx.strokeStyle = '#1d2229';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2, -r * 0.8); ctx.lineTo(-2 + legSwing, -r * 1.18);
      ctx.moveTo(4, -r * 0.75); ctx.lineTo(4 - legSwing, -r * 1.12);
      ctx.moveTo(-2, r * 0.8); ctx.lineTo(-2 - legSwing, r * 1.18);
      ctx.moveTo(4, r * 0.75); ctx.lineTo(4 + legSwing, r * 1.12);
      ctx.stroke();
      ctx.restore();
    }

    // Body silhouette
    ctx.fillStyle = e.hitFlash > 0 ? '#fff9e6' : e.color;
    if (e.flying) {
      const flap = Math.sin(time * 13 + e.id) * 0.22;
      ctx.save(); ctx.rotate(e.angle);
      ctx.beginPath(); ctx.moveTo(r * 1.18, 0); ctx.lineTo(-r * 0.85, -r * (0.9 + flap)); ctx.lineTo(-r * 0.35, 0); ctx.lineTo(-r * 0.85, r * (0.9 + flap)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = e.accent; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    } else if (e.isBoss || e.tag === 'armored' || e.tag === 'miniboss') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + (e.isBoss ? 0.3 : 0);
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = e.accent; ctx.lineWidth = e.isBoss ? 3 : 2; ctx.stroke();
      if (e.isBoss && e.bossPhase >= 1) {
        // Glowing phase crack lines
        ctx.strokeStyle = e.bossPhase === 2 ? '#ff542e' : '#ffcf54';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(0, r * 0.1); ctx.lineTo(r * 0.5, -r * 0.35); ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = e.accent; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // Core accent eye
    ctx.fillStyle = e.accent;
    ctx.beginPath(); ctx.arc(Math.cos(e.angle) * r * 0.35, Math.sin(e.angle) * r * 0.35, Math.max(2.5, r * 0.24), 0, Math.PI * 2); ctx.fill();

    // Energy Shield bubble overlay
    if (e.shield > 0) {
      ctx.strokeStyle = 'rgba(100,225,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r + 3, 0, Math.PI * 2); ctx.stroke();
    }

    // Status overlays
    if (e.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(155,235,255,0.48)';
      ctx.fillRect(-r, -r, r * 2, r * 2);
    } else if (e.burnTimer > 0) {
      ctx.fillStyle = '#ff7043';
      ctx.beginPath(); ctx.arc(r * 0.6, -r * 0.6, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    if (e.poisonStacks > 0) {
      ctx.fillStyle = '#a8f05b';
      ctx.beginPath(); ctx.arc(-r * 0.6, -r * 0.6, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    if (e.stunTimer > 0) {
      ctx.fillStyle = '#ffe169';
      ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★', 0, -r - 8);
    }

    // Compact HP/Shield bar for damaged or elite enemies
    if (!e.isBoss && (e.hp < e.maxHp || e.shield > 0 || e.elite)) {
      const bw = Math.max(22, r * 1.9);
      const bx = -bw / 2;
      const by = -r - 7;
      ctx.fillStyle = 'rgba(10,14,20,0.8)';
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = '#eb5e34';
      ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4);
      if (e.maxShield > 0 && e.shield > 0) {
        ctx.fillStyle = '#5ad1f5';
        ctx.fillRect(bx, by - 2.5, bw * Math.max(0, e.shield / e.maxShield), 2);
      }
    }

    ctx.restore();
  }
}
