// SUNFORGE: BASTION PROTOCOL v3.0 — Masterwork 2.5D Silhouettes (18 Towers, 8 Heroes, 28 Enemies, 5 Multi-Part Bosses)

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

function drawHeroSilhouette(g, defId, color, accent, r, time, kick, muzzleFlash) {
  if (defId === 'vance') {
    // Swept Marshal command cape, gold chevrons, twin-rail tactical rifle
    g.fillStyle = '#183f5e';
    g.beginPath(); g.moveTo(-r * 0.92, -r * 0.56); g.lineTo(-r * 0.1, 0); g.lineTo(-r * 0.92, r * 0.56); g.lineTo(-r * 0.65, 0); g.closePath(); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
    // Shoulder gold chevrons
    g.fillStyle = accent;
    g.fillRect(-5, -r * 0.68, 7, 3.2);
    g.fillRect(-5, r * 0.68 - 3.2, 7, 3.2);
    // Twin-rail tactical rifle
    g.fillStyle = '#d4dee8'; g.fillRect(2 + kick, -5, r * 1.05, 3); g.fillRect(2 + kick, 2, r * 1.05, 3);
    g.fillStyle = accent; g.fillRect(4 + kick, -2, r * 0.72, 4);
    g.fillStyle = '#fff5d4'; g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill();
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.12, 0, accent);
  } else if (defId === 'lyra') {
    // Glacial hex-mantle, frost crystal staff, 3 orbiting ice shards
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const px = Math.cos(a) * r * 0.78, py = Math.sin(a) * r * 0.78;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
    // Frost staff
    g.fillStyle = '#cfeefa'; g.fillRect(kick, -2.2, r * 1.15, 4.4);
    g.fillStyle = '#6fe3ff';
    g.beginPath(); g.moveTo(r * 1.25 + kick, 0); g.lineTo(r * 0.9 + kick, -5.5); g.lineTo(r * 0.65 + kick, 0); g.lineTo(r * 0.9 + kick, 5.5); g.closePath(); g.fill();
    // 3 orbiting ice shards
    for (let i = 0; i < 3; i++) {
      const a = time * 2.4 + (Math.PI * 2 * i) / 3;
      const ix = Math.cos(a) * (r * 0.88), iy = Math.sin(a) * (r * 0.88);
      g.fillStyle = '#d6f7ff';
      g.beginPath(); g.moveTo(ix + 4, iy); g.lineTo(ix, iy - 3); g.lineTo(ix - 4, iy); g.lineTo(ix, iy + 3); g.closePath(); g.fill();
    }
  } else if (defId === 'kaelith') {
    // Swept blazing phoenix wing-plumes, ember crest, pulsing solar fireball emitter
    const flap = Math.sin(time * 6.5) * 0.14;
    g.fillStyle = '#e0531f';
    g.beginPath(); g.moveTo(-2, -r * 0.35); g.lineTo(-r * 1.02, -r * (0.85 + flap)); g.lineTo(-r * 0.48, -r * 0.1); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-2, r * 0.35); g.lineTo(-r * 1.02, r * (0.85 + flap)); g.lineTo(-r * 0.48, r * 0.1); g.closePath(); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.68, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
    // Ember crest
    g.fillStyle = '#ffcf54';
    g.beginPath(); g.moveTo(r * 0.4, 0); g.lineTo(-r * 0.25, -5.5); g.lineTo(-r * 0.05, 0); g.lineTo(-r * 0.25, 5.5); g.closePath(); g.fill();
    // Pulsing solar fireball emitter
    const fb = 5 + Math.sin(time * 12) * 1.5;
    g.fillStyle = '#ff7026'; g.beginPath(); g.arc(r * 0.85 + kick, 0, fb + 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff3ad'; g.beginPath(); g.arc(r * 0.88 + kick, 0, fb * 0.72, 0, Math.PI * 2); g.fill();
  } else if (defId === 'orin') {
    // Octagonal gilded bullion shield, gold coin pauldrons, rotating crown emblem
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + 0.39;
      const px = Math.cos(a) * r * 0.8, py = Math.sin(a) * r * 0.8;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2.4; g.stroke();
    // Gold coin pauldrons
    g.fillStyle = '#f5cb3b';
    g.beginPath(); g.arc(-2, -r * 0.64, 5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-2, r * 0.64, 5, 0, Math.PI * 2); g.fill();
    // Rotating crown emblem
    g.save(); g.rotate(time * 1.2);
    g.fillStyle = '#fff2a6';
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.beginPath(); g.moveTo(0, -3); g.lineTo(7.5, 0); g.lineTo(0, 3); g.closePath(); g.fill();
    }
    g.restore();
    g.fillStyle = '#d4a62a'; g.fillRect(r * 0.35 + kick, -4.5, r * 0.68, 9);
  } else if (defId === 'tinker7') {
    // Riveted brass automaton dome, spinning rear gear wheel, twin cyan arc prongs
    g.save(); g.translate(-r * 0.52, 0); g.rotate(time * 2.2);
    g.fillStyle = '#b88628';
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.fillRect(5, -2, 5, 4); }
    g.beginPath(); g.arc(0, 0, 5.5, 0, Math.PI * 2); g.fill();
    g.restore();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#d9a441'; g.lineWidth = 2.2; g.stroke();
    // Twin cyan arc prongs
    g.fillStyle = '#5c6670'; g.fillRect(kick, -6.5, r * 0.98, 3.2); g.fillRect(kick, 3.3, r * 0.98, 3.2);
    g.fillStyle = accent; g.beginPath(); g.arc(r * 0.95 + kick, -4.9, 2.8, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(r * 0.95 + kick, 4.9, 2.8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff9d6'; g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill();
  } else if (defId === 'vespera') {
    // Asymmetric shadow-cloak streamers, twin crescent eclipse blades, glowing teal ocular sigil
    g.fillStyle = '#131f2b';
    g.beginPath(); g.moveTo(-r * 1.05, -r * 0.65); g.lineTo(0, -r * 0.25); g.lineTo(-r * 0.62, r * 0.15); g.lineTo(-r * 0.92, r * 0.72); g.lineTo(-r * 0.12, r * 0.2); g.closePath(); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.68, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 1.8; g.stroke();
    // Twin crescent eclipse blades
    g.strokeStyle = '#9cfcf0'; g.lineWidth = 2.6;
    g.beginPath(); g.arc(r * 0.35 + kick, -3, r * 0.72, -1.2, 0.25); g.stroke();
    g.beginPath(); g.arc(r * 0.35 + kick, 3, r * 0.72, -0.25, 1.2); g.stroke();
    // Glowing teal ocular sigil
    g.fillStyle = accent; g.beginPath(); g.ellipse(2, 0, 5.2, 3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0e1720'; g.beginPath(); g.arc(2.5, 0, 1.6, 0, Math.PI * 2); g.fill();
  } else if (defId === 'zephyr') {
    // Swept storm-falcon pinions, orbiting lightning nodes, skybreaker trident
    g.fillStyle = '#1d3c59';
    g.beginPath(); g.moveTo(4, -r * 0.2); g.lineTo(-r * 0.98, -r * 0.95); g.lineTo(-r * 0.45, -r * 0.1); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(4, r * 0.2); g.lineTo(-r * 0.98, r * 0.95); g.lineTo(-r * 0.45, r * 0.1); g.closePath(); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.66, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
    // Skybreaker trident
    g.fillStyle = accent;
    g.fillRect(kick, -2, r * 1.15, 4);
    g.fillRect(r * 0.7 + kick, -7, r * 0.4, 2.4);
    g.fillRect(r * 0.7 + kick, 4.6, r * 0.4, 2.4);
    // Orbiting lightning nodes
    for (let i = 0; i < 2; i++) {
      const a = time * 4.5 + i * Math.PI;
      g.fillStyle = '#fff59c'; g.beginPath(); g.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 3, 0, Math.PI * 2); g.fill();
    }
  } else if (defId === 'malakor') {
    // Nested celestial astrolabe rings with counter-rotating golden clock hands & arcane core
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.74, 0, Math.PI * 2); g.fill();
    g.save(); g.rotate(time * 1.5);
    g.strokeStyle = '#f2c14e'; g.lineWidth = 2.2;
    g.beginPath(); g.arc(0, 0, r * 0.88, -0.9, 0.9); g.stroke();
    g.beginPath(); g.arc(0, 0, r * 0.88, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
    g.restore();
    g.save(); g.rotate(-time * 2.4);
    g.strokeStyle = accent; g.lineWidth = 1.8;
    g.beginPath(); g.arc(0, 0, r * 0.56, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#fff5c4'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.5, 0); g.stroke();
    g.restore();
    g.save(); g.rotate(time * 0.9);
    g.strokeStyle = '#f5cb3b'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.36, 0); g.stroke();
    g.restore();
    g.fillStyle = '#d4fff8'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, r * 0.72, 0, Math.PI * 2); g.fill();
    g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
    g.fillStyle = accent; g.beginPath(); g.roundRect(4 + kick, -3.5, r * 0.98, 7, 3); g.fill();
    g.fillStyle = '#fff5d4';
    g.beginPath(); g.moveTo(0, -6); g.lineTo(6, 0); g.lineTo(0, 6); g.lineTo(-6, 0); g.closePath(); g.fill();
    if (muzzleFlash > 0) drawMuzzleFlash(g, r * 1.05, 0, accent);
  }
}

function drawTowerSilhouette(g, defId, color, accent, r, angle = 0, maxTier = 0, isHero = false, time = 0, recoil = 0, muzzleFlash = 0, ascended = 0) {
  // Sunforge Ascendancy counter-rotating 8-point golden solar star & verdigris inner ring!
  if (!isHero && ascended >= 1) {
    g.save();
    g.rotate(-time * (0.9 + ascended * 0.35));
    g.fillStyle = `rgba(255,215,90,${0.28 + ascended * 0.08})`;
    g.strokeStyle = '#ffe169';
    g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      const rad = i % 2 === 0 ? r + 9 + ascended * 1.6 : r + 2.5;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill(); g.stroke();
    g.restore();
    g.save();
    g.rotate(time * 2.0);
    g.strokeStyle = '#3fd4c2';
    g.lineWidth = 2;
    g.setLineDash([5, 4]);
    g.beginPath(); g.arc(0, 0, r + 4.5, 0, Math.PI * 2); g.stroke();
    g.restore();
  } else if (!isHero && maxTier >= 5) {
    // Tier-5 Apex rotating golden halo ring!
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
  g.strokeStyle = isHero ? '#f5cb3b' : (ascended >= 1 || maxTier >= 5 ? '#ffe169' : maxTier >= 3 ? '#3fd4c2' : 'rgba(255,240,200,0.40)');
  g.lineWidth = isHero || maxTier >= 5 || ascended >= 1 ? 2.6 : 1.7;
  g.stroke();

  // Tier-3+ riveted brass/verdigris armor rim segments
  if (!isHero && maxTier >= 3) {
    g.save();
    g.strokeStyle = ascended >= 1 || maxTier >= 5 ? '#f5cb3b' : '#3fd4c2';
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a0 = i * (Math.PI / 2) + 0.24;
      g.beginPath(); g.arc(0, 0, r - 1, a0, a0 + 0.58); g.stroke();
    }
    g.restore();
  }

  g.save();
  g.rotate(angle);
  const kick = -recoil * 4.2;

  if (isHero) {
    drawHeroSilhouette(g, defId, color, accent, r, time, kick, muzzleFlash);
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
    g.save(); g.rotate(time * 2.2); g.strokeStyle = '#fff5d4'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.5, 0); g.stroke(); g.restore();
    g.save(); g.rotate(time * 0.6); g.strokeStyle = accent; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.36, 0); g.stroke(); g.restore();
  } else if (defId === 'engineer') {
    g.save(); g.rotate(time * 1.1);
    g.fillStyle = '#c2922f';
    for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.fillRect(r * 0.46, -3, 6, 6); }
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

function drawBossBody(g, e, r, time, pulse) {
  const id = e.defId || e.id;
  const flash = e.hitFlash > 0;
  const base = flash ? '#fff9e6' : (e.color || '#474f59');
  const acc = e.accent || '#f5cb3b';
  const phase = e.bossPhase || 0;

  if (id === 'kragmor') {
    // Heavy dark-iron treads, octagonal riveted hull, reciprocating hydraulic pistons, furnace grate
    g.save();
    g.rotate(e.angle || 0);
    g.fillStyle = '#20252b';
    g.beginPath(); g.roundRect(-r * 0.92, -r * 0.96, r * 1.84, r * 0.34, 4); g.fill();
    g.beginPath(); g.roundRect(-r * 0.92, r * 0.62, r * 1.84, r * 0.34, 4); g.fill();
    // Reciprocating shoulder pistons
    const pShift = Math.sin(time * 5 + phase) * 3.5;
    g.fillStyle = '#7c8794';
    g.fillRect(-r * 0.25 + pShift, -r * 1.06, r * 0.56, r * 0.22);
    g.fillRect(-r * 0.25 - pShift, r * 0.84, r * 0.56, r * 0.22);
    // Octagonal hull
    g.fillStyle = base;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + 0.39;
      const px = Math.cos(a) * r * 0.86, py = Math.sin(a) * r * 0.86;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 2.8; g.stroke();
    // Glowing orange furnace-grate chest
    g.fillStyle = phase >= 2 ? '#ff4f24' : '#ff8c2e';
    g.beginPath(); g.roundRect(-r * 0.25, -r * 0.36, r * 0.66, r * 0.72, 4); g.fill();
    g.fillStyle = '#2b1d14';
    for (let y = -r * 0.2; y <= r * 0.22; y += r * 0.18) g.fillRect(-r * 0.24, y, r * 0.64, 3);
    g.restore();
  } else if (id === 'zephyrax') {
    // 4 animated thunder-wyvern warship wings, tail stabilizer, crackling lightning core
    const flap = Math.sin(time * 9) * 0.18;
    g.save();
    g.rotate(e.angle || 0);
    // Rear stabilizer
    g.fillStyle = '#1b3852';
    g.beginPath(); g.moveTo(-r * 0.4, 0); g.lineTo(-r * 1.15, -r * 0.42); g.lineTo(-r * 0.92, 0); g.lineTo(-r * 1.15, r * 0.42); g.closePath(); g.fill();
    // Lower wings
    g.fillStyle = '#2c5b82';
    g.beginPath(); g.moveTo(-r * 0.1, -r * 0.2); g.lineTo(-r * 0.85, -r * (1.05 + flap)); g.lineTo(-r * 0.35, -r * 0.2); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-r * 0.1, r * 0.2); g.lineTo(-r * 0.85, r * (1.05 + flap)); g.lineTo(-r * 0.35, r * 0.2); g.closePath(); g.fill();
    // Primary swept wings
    g.fillStyle = base;
    g.beginPath(); g.moveTo(r * 1.05, 0); g.lineTo(-r * 0.28, -r * (1.12 - flap)); g.lineTo(-r * 0.05, 0); g.lineTo(-r * 0.28, r * (1.12 - flap)); g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 2.4; g.stroke();
    // Lightning core
    g.fillStyle = acc; g.beginPath(); g.arc(r * 0.18, 0, r * (0.28 + pulse * 0.06), 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fffde6'; g.beginPath(); g.arc(r * 0.18, 0, r * 0.13, 0, Math.PI * 2); g.fill();
    g.restore();
  } else if (id === 'morvex') {
    // 6 articulated spider-mandible legs, segmented bio-shell, 3 pulsing lime brood-sacs
    g.save();
    g.rotate(e.angle || 0);
    g.strokeStyle = '#233b1b'; g.lineWidth = 3.2;
    for (let i = -1; i <= 1; i++) {
      const sw = Math.sin(time * 7 + i * 1.8) * 4;
      const bx = i * r * 0.34;
      g.beginPath(); g.moveTo(bx, -r * 0.55); g.lineTo(bx + sw, -r * 1.15); g.stroke();
      g.beginPath(); g.moveTo(bx, r * 0.55); g.lineTo(bx - sw, r * 1.15); g.stroke();
    }
    // Mandibles
    g.strokeStyle = '#c9f25c'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(r * 0.65, -r * 0.25); g.lineTo(r * 1.08, -r * 0.12); g.stroke();
    g.beginPath(); g.moveTo(r * 0.65, r * 0.25); g.lineTo(r * 1.08, r * 0.12); g.stroke();
    // Segmented bio-shell
    g.fillStyle = base;
    g.beginPath(); g.ellipse(0, 0, r * 0.92, r * 0.72, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = acc; g.lineWidth = 2.4; g.stroke();
    // 3 pulsing lime brood-sacs
    const sacR = r * (0.2 + pulse * 0.06);
    g.fillStyle = '#a8f05b';
    g.beginPath(); g.arc(-r * 0.32, -r * 0.24, sacR, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-r * 0.32, r * 0.24, sacR, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(r * 0.18, 0, sacR * 1.15, 0, Math.PI * 2); g.fill();
    g.restore();
  } else if (id === 'null_prime') {
    // Faceted crystalline octahedron surrounded by 4 counter-rotating holographic Aether shards
    g.save();
    g.rotate(time * 0.8);
    g.fillStyle = base;
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      const rad = i % 2 === 0 ? r * 0.92 : r * 0.72;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 2.6; g.stroke();
    g.restore();
    // Inner facet diamond
    g.fillStyle = '#42f5d4';
    g.beginPath(); g.moveTo(0, -r * 0.42); g.lineTo(r * 0.32, 0); g.lineTo(0, r * 0.42); g.lineTo(-r * 0.32, 0); g.closePath(); g.fill();
    // 4 counter-rotating shards
    g.save();
    g.rotate(-time * 1.9);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      g.fillStyle = 'rgba(110,255,232,0.85)';
      g.beginPath();
      g.arc(Math.cos(a) * (r * 0.98), Math.sin(a) * (r * 0.98), r * 0.16, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  } else if (id === 'solaris_eclipse') {
    // 8-point blazing solar corona crown, dark eclipsed singularity core, armillary rings tinted to aegisType
    const aegisCol = (e.aegisType && DAMAGE_META[e.aegisType]?.color) || acc;
    g.save();
    g.rotate(time * 0.7);
    g.fillStyle = flash ? '#fff9e6' : '#d98a1e';
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      const rad = i % 2 === 0 ? r * 1.08 : r * 0.68;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = '#ffe58a'; g.lineWidth = 1.8; g.stroke();
    g.restore();
    // Dark eclipsed singularity core
    g.fillStyle = '#17120e';
    g.beginPath(); g.arc(0, 0, r * 0.56, 0, Math.PI * 2); g.fill();
    g.strokeStyle = aegisCol; g.lineWidth = 2.8; g.stroke();
    // Rotating armillary ellipse
    g.save();
    g.rotate(-time * 1.6);
    g.strokeStyle = aegisCol; g.lineWidth = 2.2;
    g.beginPath(); g.ellipse(0, 0, r * 0.88, r * 0.34, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  } else {
    g.fillStyle = base;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + 0.3;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 3; g.stroke();
  }

  // Phase damage cracks on boss hull
  if (phase >= 1) {
    g.strokeStyle = phase === 2 ? '#ff542e' : '#ffcf54';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(-r * 0.45, -r * 0.18); g.lineTo(0, r * 0.1); g.lineTo(r * 0.45, -r * 0.32); g.stroke();
  }
}

function drawEnemyBody(g, e, r, time, pulse) {
  const flash = e.hitFlash > 0;
  const fill = flash ? '#fff9e6' : (e.color || '#5a6875');
  const acc = e.accent || '#f5cb3b';
  const ang = e.angle || 0;

  if (e.isBoss || BOSS_DEFS[e.defId || e.id]) {
    drawBossBody(g, e, r, time, pulse);
    return;
  }

  // Animated organic thorn-petals for regenerating enemies
  if ((e.regen || 0) > 0) {
    g.save();
    g.rotate(time * 1.1);
    g.fillStyle = '#5eb848';
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath(); g.ellipse(r * 0.92, 0, r * 0.28, r * 0.16, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  g.save();
  g.rotate(ang);
  g.fillStyle = fill;

  if (e.flying) {
    const flap = Math.sin(time * 13 + (e.id || 0)) * 0.22;
    if (e.elite) {
      // Quad-pinion elite Valkyrie/Wyvern wings
      g.beginPath();
      g.moveTo(r * 0.2, -r * 0.1); g.lineTo(-r * 0.95, -r * (1.1 + flap)); g.lineTo(-r * 0.5, -r * 0.1);
      g.closePath(); g.fill();
      g.beginPath();
      g.moveTo(r * 0.2, r * 0.1); g.lineTo(-r * 0.95, r * (1.1 + flap)); g.lineTo(-r * 0.5, r * 0.1);
      g.closePath(); g.fill();
    }
    g.beginPath();
    g.moveTo(r * 1.2, 0);
    g.lineTo(-r * 0.85, -r * (0.9 + flap));
    g.lineTo(-r * 0.32, 0);
    g.lineTo(-r * 0.85, r * (0.9 + flap));
    g.closePath(); g.fill();
    g.strokeStyle = e.elite ? '#ffe169' : acc; g.lineWidth = e.elite ? 2.4 : 1.8; g.stroke();
  } else if (e.stealth || e.tag === 'stealth') {
    // Sleek hooded diamond-wraith silhouette
    g.beginPath();
    g.moveTo(r * 1.15, 0);
    g.lineTo(0, -r * 0.82);
    g.lineTo(-r * 1.05, 0);
    g.lineTo(0, r * 0.82);
    g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 1.8; g.stroke();
  } else if (e.tag === 'fast') {
    // Forward-swept dart beetle carapace with twin speed fins
    g.beginPath();
    g.moveTo(r * 1.25, 0);
    g.lineTo(-r * 0.35, -r * 0.88);
    g.lineTo(-r * 0.95, -r * 0.55);
    g.lineTo(-r * 0.6, 0);
    g.lineTo(-r * 0.95, r * 0.55);
    g.lineTo(-r * 0.35, r * 0.88);
    g.closePath(); g.fill();
    g.strokeStyle = acc; g.lineWidth = 1.6; g.stroke();
  } else if ((e.splitInto && e.splitInto.length) || e.tag === 'splitter') {
    // Segmented carrier hull showing 3 glowing inner pod cores
    g.beginPath(); g.roundRect(-r * 0.95, -r * 0.78, r * 1.9, r * 1.56, r * 0.45); g.fill();
    g.strokeStyle = acc; g.lineWidth = 1.8; g.stroke();
    g.fillStyle = acc;
    for (let i = -1; i <= 1; i++) {
      g.beginPath(); g.arc(i * r * 0.45, 0, Math.max(2, r * 0.22), 0, Math.PI * 2); g.fill();
    }
  } else if (e.tag === 'armored' || e.tag === 'miniboss' || e.elite) {
    // Riveted hexagonal plate (elite gets golden trim & chevron)
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath(); g.fill();
    g.strokeStyle = e.elite ? '#ffe169' : acc; g.lineWidth = e.elite ? 2.8 : 2; g.stroke();
    if (e.elite) {
      g.strokeStyle = '#ffe169'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-r * 0.2, -r * 0.35); g.lineTo(r * 0.3, 0); g.lineTo(-r * 0.2, r * 0.35); g.stroke();
    }
  } else {
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = acc; g.lineWidth = 1.6; g.stroke();
  }

  // Core accent eye
  g.fillStyle = acc;
  g.beginPath(); g.arc(r * 0.35, 0, Math.max(2.3, r * 0.22), 0, Math.PI * 2); g.fill();
  g.restore();

  // Rotating top jammer / siphon emitter dish
  if ((e.disruptCd || 0) > 0 || (e.healerCd || 0) > 0) {
    g.save();
    g.rotate(time * 3.5);
    g.strokeStyle = (e.healerCd || 0) > 0 ? '#8ef59d' : '#f5cb3b';
    g.lineWidth = 1.8;
    g.beginPath(); g.arc(0, 0, r * 0.56, -0.7, 0.7); g.stroke();
    g.beginPath(); g.arc(0, 0, r * 0.56, Math.PI - 0.7, Math.PI + 0.7); g.stroke();
    g.restore();
  }
}

export function paintPortrait(canvas, id, isHero = false, tiers = [0, 0, 0], ascended = 0) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const def = isHero ? HERO_DEFS[id] : TOWER_DEFS[id];
  if (!def) return;
  const maxTier = Math.max(...tiers);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  drawTowerSilhouette(ctx, id, def.color, def.accent, Math.min(w, h) * 0.32, -0.35, maxTier, isHero, 0.5, 0, 0, ascended);
  ctx.restore();
}

export function paintEnemyPortrait(canvas, enemyOrId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const isStr = typeof enemyOrId === 'string';
  const eDef = isStr ? (ENEMY_DEFS[enemyOrId] || BOSS_DEFS[enemyOrId]) : enemyOrId;
  if (!eDef) return;
  const fake = isStr
    ? { ...eDef, defId: enemyOrId, isBoss: !!BOSS_DEFS[enemyOrId], angle: -0.25, bossPhase: 0, hitFlash: 0 }
    : eDef;
  const r = Math.min(w, h) * 0.31;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  drawEnemyBody(ctx, fake, r, 0.8, 0.5);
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
    drawTowerSilhouette(ctx, t.defId, def.color, def.accent, t.radius, t.angle, Math.max(...t.tiers), false, time, t.recoil || 0, t.muzzleFlash || 0, t.ascended || 0);

    if ((t.ascended || 0) > 0) {
      ctx.fillStyle = 'rgba(12,18,24,0.92)';
      ctx.beginPath(); ctx.roundRect(-16, -t.radius - 18, 32, 13, 4); ctx.fill();
      ctx.strokeStyle = '#ffe169'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffe169';
      ctx.font = 'bold 8.5px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`☀${'I'.repeat(t.ascended)}`, 0, -t.radius - 8.5);
    }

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
    drawTowerSilhouette(ctx, h.defId, h.color, h.accent, h.radius, h.angle, 5, true, time, h.recoil || 0, h.muzzleFlash || 0, 0);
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

    // Animated scuttling legs on non-flying ground units (non-boss)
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

    // Shared detailed body renderer (also used by Codex & Enemy Inspector portraits)
    drawEnemyBody(ctx, e, r, time, pulse);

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
