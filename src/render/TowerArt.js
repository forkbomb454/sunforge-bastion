// SUNFORGE: BASTION PROTOCOL — Warden Crews: 18 Towers & 8 Heroes as chunky 2.5D characters
// Each unit is three stacked sprites: a pedestal (fixed), a body and a weapon (both aim, the weapon
// recoils), topped with a head. Tier and dominant path change the pedestal, armor, headgear and gun.

import { sprite, blit, ball, oval, slab, poly, ngon, star, gem, glow, ink, shade, alpha, vivid, OUTLINE } from './SpriteKit.js';

const STEEL = '#aebccb', DARK = '#3b4656', BRASS = '#f0b437', GOLD = '#ffd449', WOOD = '#a8713f', CREAM = '#fff3d6';
const SKIN = ['#f2c69a', '#c98d5f', '#8d5b3c', '#e8b48a'];

// ---------- Small parts ----------
function eyes(g, x, r = 2.5, gap = 3.6, iris = OUTLINE) {
  for (const s of [-1, 1]) {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(x, s * gap, r * 0.9, r * 1.12, 0, 0, Math.PI * 2); g.fill(); ink(g, 0.9);
    g.fillStyle = iris;
    g.beginPath(); g.arc(x + r * 0.32, s * gap, r * 0.5, 0, Math.PI * 2); g.fill();
  }
}
function visor(g, x, color) {
  g.fillStyle = '#141a24';
  g.beginPath(); g.roundRect(x - 1.6, -6.4, 5, 12.8, 2.4); g.fill(); ink(g, 1.1);
  g.fillStyle = color;
  g.beginPath(); g.roundRect(x, -5, 2.4, 10, 1.2); g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(x + 0.5, -4, 0.9, 3);
}
function hands(g, x1, x2, color) { ball(g, x1, 6.4, 3.3, color, 1.3); ball(g, x2, -5.8, 3.3, color, 1.3); }
function barrel(g, y, len, w, color, tip = DARK) {
  slab(g, 4, y - w / 2, len, w, Math.min(2.4, w / 2), color, 1.4);
  slab(g, 4 + len - 4, y - w / 2 - 1, 5, w + 2, 1.6, tip, 1.3);
}

// ---------- Pedestals: silhouette changes at T1, T3, T5 and Ascended ----------
function paintPad(g, r, top, path, asc, isHero, accent) {
  const side = asc ? '#a86a10' : top >= 5 ? '#b57a17' : top >= 3 ? '#33465c' : top >= 1 ? '#5b6675' : '#7a5836';
  const face = asc ? '#ffe287' : top >= 5 ? '#ffc93f' : top >= 3 ? '#6f8ba8' : top >= 1 ? '#a3aebb' : '#b98d59';
  const R = r * 1.1, dy = 5;
  const outline = (rad, y) => {
    if (top >= 5 || asc) { g.save(); g.translate(0, y); star(g, 8, rad * 1.13, rad * 0.96, Math.PI / 8); g.restore(); }
    else if (top >= 3) ngon(g, 8, rad * 1.06, Math.PI / 8, 0, y);
    else { g.beginPath(); g.ellipse(0, y, rad, rad * 0.95, 0, 0, Math.PI * 2); }
  };
  g.fillStyle = 'rgba(12,20,28,0.32)';
  g.beginPath(); g.ellipse(2.5, dy + 5, R * 1.16, R * 1.02, 0, 0, Math.PI * 2); g.fill();
  outline(R, dy); g.fillStyle = side; g.fill(); ink(g, 2);
  outline(R, 0);
  const lg = g.createLinearGradient(-R, -R, R, R);
  lg.addColorStop(0, shade(face, 0.4)); lg.addColorStop(0.55, face); lg.addColorStop(1, shade(face, -0.22));
  g.fillStyle = lg; g.fill(); ink(g, 2);
  // Inlay
  g.beginPath(); g.arc(0, 0, R * 0.76, 0, Math.PI * 2);
  g.fillStyle = isHero ? '#7c2f44' : shade(side, -0.12); g.fill();
  ink(g, 1.3, top >= 3 || isHero ? accent : shade(side, -0.4));
  if (top >= 1 && !isHero) {
    // One stud per tier, in the dominant path's color
    const pc = ['#ff8a4c', '#59d8ff', '#a6ee5c'][path];
    for (let i = 0; i < Math.min(5, top); i++) {
      const a = Math.PI / 2 + (i - (Math.min(5, top) - 1) / 2) * 0.44;
      ball(g, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 2.3, i === 4 ? '#ffffff' : pc, 1);
    }
  }
  if (top >= 4 || asc) for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    gem(g, Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, 3.6, asc ? '#5cf2dc' : accent);
  }
}

// ---------- Bodies ----------
function paintBody(g, color, accent, top, path, look) {
  if (look.cape || top >= 4) {
    // Banner cape streams behind veterans
    const cc = look.cape || accent;
    poly(g, [-4, -8.5, -19, -11.5, -15.5, -4, -20.5, 0, -15.5, 4, -19, 11.5, -4, 8.5], shade(cc, -0.15));
    poly(g, [-6, -5, -15, -7, -12.5, 0, -15, 7, -6, 5], shade(cc, 0.12), 0);
  }
  if (look.pack) { slab(g, -15.5, -6.5, 9, 13, 3, look.pack, 1.6); ball(g, -11, 0, 2.2, accent, 0.9); }
  oval(g, -1, 0, 9.4, 11.2, color);
  // Shoulders: cloth -> plate -> spiked plate
  const sc = top >= 5 ? GOLD : top >= 3 ? STEEL : shade(color, 0.12);
  const sr = 4 + Math.min(3, top) * 0.35 + (path === 1 && top >= 3 ? 0.5 : 0);
  for (const s of [-1, 1]) {
    if (top >= 4) poly(g, [-4, s * 10, 1.5, s * (12 + sr), 3.5, s * 10], top >= 5 ? CREAM : STEEL, 1.3);
    ball(g, 0, s * 9.6, sr, sc, 1.6);
  }
  g.fillStyle = accent;
  g.beginPath(); g.roundRect(-3, -7.5, 3, 15, 1.4); g.fill();
}

// ---------- Heads ----------
function paintHead(g, color, accent, top, look, skin) {
  const metal = top >= 3 && top < 5 ? shade(color, 0.3) : shade(color, 0.05);
  const hat = look.hat;
  if (hat === 'hood' || hat === 'cowl') {
    const hc = hat === 'cowl' ? shade(color, -0.1) : color;
    poly(g, [-13.5, 0, -5, -8.6, 4, -7.8, 4, 7.8, -5, 8.6], hc);
    ball(g, 0, 0, 8.4, hc);
    g.fillStyle = '#141a24'; g.beginPath(); g.ellipse(3.8, 0, 4.2, 6, 0, 0, Math.PI * 2); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = accent; g.beginPath(); g.ellipse(5, s * 2.7, 1.6, 1.8, 0, 0, Math.PI * 2); g.fill(); }
  } else if (hat === 'helm') {
    ball(g, 0, 0, 8.6, metal); visor(g, 5, accent);
    slab(g, -9.5, -1.8, 13, 3.6, 1.6, accent, 1.2);
  } else {
    ball(g, 0, 0, 8.2, skin); eyes(g, 5.2);
    if (hat === 'cap') {
      g.beginPath(); g.arc(-0.6, 0, 8.7, 0.95, Math.PI * 2 - 0.95); g.closePath();
      g.fillStyle = color; g.fill(); ink(g, 1.6);
      slab(g, 2, -7, 3.2, 14, 1.6, accent, 1.2); ball(g, -3, 0, 2.4, accent, 1);
    } else if (hat === 'goggles') {
      g.beginPath(); g.arc(-1.6, 0, 8.6, 0.85, Math.PI * 2 - 0.85); g.closePath();
      g.fillStyle = shade(color, -0.15); g.fill(); ink(g, 1.6);
      for (const s of [-1, 1]) { ball(g, 4.6, s * 3.7, 3.4, '#7fe9ff', 1.7); g.fillStyle = '#fff'; g.beginPath(); g.arc(3.8, s * 3.7 - 1.1, 0.9, 0, 7); g.fill(); }
    } else if (hat === 'wide') {
      // Wide-brim ranger/trapper/chrono hat
      oval(g, -2.6, 0, 9.6, 11, shade(color, -0.12)); oval(g, -3.6, 0, 6, 6.6, color, 1.4);
      g.beginPath(); g.ellipse(-3.6, 0, 6, 6.6, 0, -1.2, 1.2); ink(g, 1.8, accent);
    } else if (hat === 'crown') {
      star(g, 7, 8.8, 5.6); g.save(); g.translate(-1.5, 0); g.fillStyle = GOLD; star(g, 7, 9.2, 6); g.fill(); ink(g, 1.4); g.restore();
      ball(g, -1.5, 0, 4.6, accent, 1.2);
    } else if (hat === 'medic') {
      g.beginPath(); g.arc(-0.8, 0, 8.7, 0.9, Math.PI * 2 - 0.9); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); ink(g, 1.6);
      g.fillStyle = '#ff5468'; g.fillRect(-6.2, -1.4, 7, 2.8); g.fillRect(-4.1, -3.5, 2.8, 7);
    } else if (hat === 'hair') {
      g.beginPath(); g.arc(-1.4, 0, 8.8, 1.05, Math.PI * 2 - 1.05); g.closePath(); g.fillStyle = look.hair; g.fill(); ink(g, 1.6);
      for (const s of [-1, 0, 1]) poly(g, [-6, s * 4.4 - 2.6, -14, s * 6.4, -6, s * 4.4 + 2.6], shade(look.hair, 0.1), 1.3);
      g.beginPath(); g.arc(-1, 0, 6.4, -0.9, 0.9); ink(g, 2, accent);
    }
  }
  if (top >= 5 && hat !== 'crown') {
    // Apex laurel
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const a = s * (2.1 + i * 0.36);
      oval(g, Math.cos(a) * 9.4, Math.sin(a) * 9.4, 2, 1, GOLD, 0.7, a + 1.2);
    }
  }
}

// ---------- Weapons: g, tiers[3], top tier, accent ----------
const WEAPONS = {
  marksman(g, t, top, ac) {
    const n = t[0] >= 5 ? 4 : t[0] >= 3 ? 3 : t[0] >= 1 ? 2 : 1, w = 4 + (t[1] >= 1 ? 1.4 : 0) + (t[1] >= 3 ? 1.8 : 0) + (t[1] >= 5 ? 1.6 : 0);
    slab(g, -3, -4.5, 11, 9, 2.5, WOOD);
    for (let i = 0; i < n; i++) barrel(g, (i - (n - 1) / 2) * (w + 0.8), 17 + t[1] * 1.3, w, STEEL, t[1] >= 3 ? ac : DARK);
    if (t[2] >= 1) { slab(g, 5, -9 - (t[2] > 2 ? 1.5 : 0), 10, 4, 2, DARK, 1.3); ball(g, 15, -7.4, 2.4, '#7fe9ff', 1); }
    if (t[2] >= 4) poly(g, [15, 5, 29, 8, 15, 10], CREAM);
    hands(g, 3, 12, '#5b4636');
  },
  artillery(g, t, top, ac) {
    const n = t[0] >= 4 ? 3 : t[0] >= 2 ? 2 : 1, w = (n > 1 ? 9 : 13) + t[1] * 0.8, L = 17 + t[1] * 2;
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * (w * 0.92);
      slab(g, -8, y - w / 2 - 1.5, 14, w + 3, 4, DARK); slab(g, 1, y - w / 2, L, w, 4, t[2] >= 3 ? '#c4512d' : '#66788c');
      slab(g, L - 4, y - w / 2 - 2, 6.5, w + 4, 2.5, top >= 5 ? GOLD : ac); g.fillStyle = '#10151d'; g.beginPath(); g.ellipse(L + 2, y, 1.6, w * 0.36, 0, 0, 7); g.fill();
    }
    if (t[2] >= 1) for (const s of [-1, 1]) ball(g, -4, s * 10, 3.6, '#ff7a34', 1.3);
  },
  cryomancer(g, t, top) {
    slab(g, -4, -1.8, 24, 3.6, 1.8, '#dff6ff');
    const s = 5 + top * 0.9;
    if (top >= 2) { gem(g, 19, -6 - top * 0.5, 3.4, '#8fe6ff'); gem(g, 19, 6 + top * 0.5, 3.4, '#8fe6ff'); }
    if (t[2] >= 3) poly(g, [20, -4, 37, 0, 20, 4], '#c9f5ff');
    poly(g, [20 + s, 0, 20, s, 20 - s * 1.2, 0, 20, -s], '#5fd4ff'); poly(g, [20 + s * 0.4, -s * 0.2, 20, -s * 0.8, 20 - s * 0.7, 0], '#e8fbff', 0);
    hands(g, 2, 9, '#2f6f92');
  },
  engineer(g, t, top, ac) {
    slab(g, 0, -4, 13, 8, 2.4, '#e0862b'); barrel(g, 0, 13 + t[0], 5 + (t[0] >= 3 ? 2 : 0), STEEL);
    if (t[0] >= 2) for (const s of [-1, 1]) { slab(g, -6, s * 11 - 3, 12, 6, 2, DARK, 1.4); barrel(g, s * 11, 5, 3, STEEL, ac); }
    if (t[1] >= 1) { g.save(); g.translate(4, 11); g.rotate(0.5); slab(g, -2, -1.8, 15 + t[1], 3.6, 1.6, STEEL); g.beginPath(); g.arc(15 + t[1], 0, 4.6, 0.6, 5.7); ink(g, 5, OUTLINE); ink(g, 2.8, STEEL); g.restore(); }
    if (t[2] >= 2) { g.beginPath(); g.arc(9, -9, 3.6, 0.4, 5.4); ink(g, 4.6); ink(g, 2.4, '#ff5b50'); }
    hands(g, 2, 9, '#6d4a25');
  },
  alchemist(g, t, top, ac) {
    const flask = (x, y, r, c) => { slab(g, x - 1.8, y - r - 4, 3.6, 5, 1, CREAM, 1.2); ball(g, x, y, r, c, 1.6); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.35, r * 0.24, r * 0.4, 0.6, 0, 7); g.fill(); };
    if (t[1] >= 2) barrel(g, 0, 16 + t[1], 6 + t[1] * 0.4, '#5d8f49', ac);
    flask(13, 5.5, 5 + top * 0.45, t[2] >= 3 ? GOLD : t[1] >= 3 ? '#c05bff' : '#8af04c');
    if (top >= 2) flask(10, -7, 4.2 + top * 0.2, '#ff8bd0');
    hands(g, 7, 6, '#38643f');
  },
  commander(g, t, top, ac) {
    slab(g, -8, 8, 30, 3, 1.4, WOOD);
    const w = 12 + top * 1.6;
    poly(g, [9, 9, 9 + w, 9, 9 + w - 3, 2.5, 9 + w, -4, 9, -4], t[1] >= 3 ? '#28b9c9' : t[2] >= 3 ? '#ef9d22' : '#ef4c57');
    g.save(); g.translate(9 + w * 0.42, 2.5); star(g, 5, 4.6, 2, -Math.PI / 2); g.fillStyle = CREAM; g.fill(); g.restore();
    if (t[1] >= 1) { g.beginPath(); g.arc(4, -10, 5 + t[1] * 0.4, -1.4, 1.4); ink(g, 4.4); ink(g, 2.2, '#7fe9ff'); ball(g, 4, -10, 2, STEEL, 1); }
    hands(g, 2, 3, '#1c5d58');
  },
  sniper(g, t, top, ac) {
    slab(g, -8, -3.4, 16, 6.8, 2.2, WOOD); const L = 27 + top * 1.6;
    barrel(g, 0, L, 3.8 + t[0] * 0.6, t[0] >= 3 ? '#6fa8d8' : STEEL, top >= 4 ? GOLD : DARK);
    if (t[0] >= 3) for (let i = 0; i < 3; i++) slab(g, 11 + i * 6, -4.6, 2.6, 9.2, 1, '#59d8ff', 1);
    if (t[1] >= 2) barrel(g, 5.4, L * 0.72, 3, STEEL, '#ffe14f');
    slab(g, 3, -8.4, 12, 4.2, 2, DARK, 1.3); ball(g, 15, -6.3, 2.5, '#ff6f61', 1);
    if (t[2] >= 2) slab(g, 4, 3.5, 5, 7.5, 1.6, BRASS);
    hands(g, 0, 11, '#5b4636');
  },
  pyromancer(g, t, top, ac) {
    for (const s of [-1, 1]) slab(g, -13, s * 4.4 - 3.2, 10, 6.4, 3, '#e8452c');
    const w = 7 + top * 0.6; slab(g, 0, -w / 2, 15, w, 2.4, DARK);
    if (t[1] >= 3) { poly(g, [14, -7, 26, -2, 26, 2, 14, 7], '#ffd34d'); ball(g, 18, 0, 3.6, '#fff5b8', 1); }
    else poly(g, [13, -w * 0.45, 21 + t[0], -w * 0.8, 21 + t[0], w * 0.8, 13, w * 0.45], t[0] >= 3 ? GOLD : '#d0622a');
    if (t[2] >= 2) { slab(g, -2, 7, 14, 8, 3, '#8b4d33'); ball(g, 12, 11, 3.8, '#ff8f32', 1.3); }
    hands(g, 3, 9, '#5c2a1c');
  },
  assassin(g, t, top, ac) {
    const L = 15 + top * 1.8;
    for (const s of [-1, 1]) {
      poly(g, [6, s * 7.5 - 2.4, 6 + L, s * (t[1] >= 3 ? 11 : 6.5), 6, s * 7.5 + 2.4], s > 0 || t[1] ? '#e6eef6' : shade(ac, 0.1));
      slab(g, 3.5, s * 7.5 - 3.6, 3, 7.2, 1.2, top >= 5 ? GOLD : ac, 1.2); ball(g, 2.6, s * 7.5, 3, '#4b2f3b', 1.2);
    }
    if (t[1] >= 4) for (const s of [-1, 1]) poly(g, [2, s * 13, 15, s * 18, 3, s * 16.5], ac);
  },
  medic(g, t, top) {
    slab(g, -2, -4, 14, 8, 2.6, '#ffffff'); barrel(g, 0, 14 + t[1], 4.6 + t[1] * 0.4, t[2] >= 3 ? '#b78bff' : '#58e6d0', '#ff5468');
    if (t[0] >= 2) { slab(g, -2, 7, 13, 10, 3, '#ffffff'); g.fillStyle = '#ff5468'; g.fillRect(1, 11, 7, 2.2); g.fillRect(3.4, 8.6, 2.2, 7); }
    if (t[1] >= 3) for (let i = 0; i < 3; i++) poly(g, [14, -9 + i * 1.5, 24, -10 + i * 3, 14, -6 + i * 1.5], STEEL, 1);
    hands(g, 2, 9, '#ffffff');
  },
  ranger(g, t, top, ac) {
    const R = 13 + top * 0.9;
    g.beginPath(); g.arc(3, 0, R, -1.12, 1.12); ink(g, 6.4); ink(g, 3.8, top >= 5 ? GOLD : t[0] >= 3 ? '#59d8ff' : WOOD);
    g.beginPath(); g.moveTo(3 + Math.cos(1.12) * R, Math.sin(1.12) * R); g.lineTo(2, 0); g.lineTo(3 + Math.cos(1.12) * R, -Math.sin(1.12) * R); ink(g, 1.1, CREAM);
    const n = t[0] >= 4 || t[1] >= 4 ? 3 : top >= 2 ? 2 : 1;
    for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * 5; slab(g, 0, y - 1, 21, 2, 0.8, CREAM, 1); poly(g, [28, y, 20, y - 3, 20, y + 3], t[1] >= 2 ? '#8be04c' : STEEL, 1.2); }
    hands(g, 1, 12, '#3c5c2c');
  },
  trapper(g, t, top, ac) {
    slab(g, -2, -7, 17, 14, 5, '#8a6242'); slab(g, 11, -8.5, 6, 17, 3, top >= 5 ? GOLD : ac);
    const r = 5.4 + top * 0.5; g.save(); g.translate(17, 0);
    star(g, 8, r + 4, r * 0.8); g.fillStyle = STEEL; g.fill(); ink(g, 1.4); g.restore();
    ball(g, 17, 0, r, t[0] >= 3 ? '#e8452c' : t[1] >= 3 ? '#5fa84a' : DARK); ball(g, 17, 0, 2, '#ffe14f', 0.9);
    hands(g, 2, 5, '#4c3523');
  },
  sunweaver(g, t, top, ac) {
    const R = 9 + top * 0.8; slab(g, 0, -2.5, 10, 5, 2, BRASS);
    if (top >= 3) { g.save(); g.translate(16, 0); star(g, 10, R + 5, R * 0.9); g.fillStyle = '#ff9d2e'; g.fill(); ink(g, 1.4); g.restore(); }
    oval(g, 16, 0, R * 0.62, R, BRASS); oval(g, 17, 0, R * 0.42, R * 0.74, t[2] >= 3 ? '#8ff5e2' : '#fff2a0', 1.2);
    if (t[1] >= 2) for (const s of [-1, 1]) { slab(g, 4, s * 12 - 2, 9, 4, 1.6, BRASS, 1.2); ball(g, 14, s * 12, 3, '#fff2a0', 1.1); }
    hands(g, 3, 7, '#7a4610');
  },
  warden(g, t, top, ac) {
    slab(g, -5, 5.5, 25, 4, 1.8, WOOD); const h = 15 + t[0] * 1.5;
    slab(g, 14, 7.5 - h / 2, 11 + t[0] * 0.5, h, 3, t[0] >= 4 ? GOLD : '#77879a'); slab(g, 17, 7.5 - h / 2 - 1.2, 3.6, h + 2.4, 1.4, ac, 1.2);
    if (t[1] >= 1) { const s = 7 + t[1] * 0.8; poly(g, [6, -9 - s, 12, -9 - s * 0.6, 12, -9 + s * 0.6, 6, -9 + s], t[1] >= 4 ? GOLD : '#5b87c9'); gem(g, 9.5, -9, 2.6, '#8fe6ff'); }
    if (t[2] >= 2) barrel(g, -4, 16, 7, STEEL, '#ff7a34');
    hands(g, 1, 9, '#39424f');
  },
  summoner(g, t, top) {
    const c = t[1] >= 3 ? '#ff7a4c' : t[2] >= 3 ? '#b78bff' : '#4cf0d6';
    slab(g, -3, -1.6, 16, 3.2, 1.4, WOOD); g.beginPath(); g.arc(17, 0, 7 + top * 0.6, 0.7, 5.6); ink(g, 5); ink(g, 2.8, top >= 5 ? GOLD : '#7f94a8');
    ball(g, 17, 0, 4.6 + top * 0.6, c, 1.4); hands(g, 2, 8, '#24525a');
  },
  chronomancer(g, t, top) {
    slab(g, -3, -1.8, 14, 3.6, 1.6, WOOD); const R = 8 + top * 0.7;
    ball(g, 17, 0, R, top >= 5 ? GOLD : BRASS); ball(g, 17, 0, R * 0.74, t[2] >= 3 ? '#3a2b55' : CREAM, 1.2);
    g.beginPath(); g.moveTo(17, 0); g.lineTo(17 + R * 0.55, 0); g.moveTo(17, 0); g.lineTo(17, -R * 0.42); ink(g, 1.8, t[2] >= 3 ? '#d6a8ff' : OUTLINE);
    if (t[1] >= 2) for (const s of [-1, 1]) poly(g, [12, s * R, 21, s * (R + 6), 22, s * R], '#7fe9ff'); hands(g, 2, 8, '#1f5a60');
  }
};

// Machines have no crew head; the whole upper half is the device.
const MACHINES = {
  tesla(g, t, top, color, ac) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; slab(g, Math.cos(a) * 11 - 3, Math.sin(a) * 11 - 3, 6, 6, 2, DARK, 1.4); }
    const c = t[1] >= 3 ? '#59d8ff' : t[2] >= 3 ? '#ff7fd8' : '#ffe14f';
    ball(g, 0, 0, 13, color); const rings = 2 + Math.floor(top / 2);
    for (let i = 0; i < rings; i++) { g.beginPath(); g.arc(0, 0, 12 - i * 2.5, 0, 7); ink(g, 2.4, i % 2 ? shade('#e08a35', -0.2) : '#f7a94e'); }
    if (top >= 3) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; poly(g, [Math.cos(a - 0.18) * 11, Math.sin(a - 0.18) * 11, Math.cos(a) * (17 + top), Math.sin(a) * (17 + top), Math.cos(a + 0.18) * 11, Math.sin(a + 0.18) * 11], top >= 5 ? GOLD : STEEL, 1.4); }
    ball(g, 0, -1.5, 5.6 + top * 0.5, c);
  },
  refinery(g, t, top, color, ac) {
    slab(g, -14, -12, 28, 25, 5, color); slab(g, -11, -15, 8, 12, 2.5, '#8f5a3a'); slab(g, -12, -17, 10, 4, 1.6, DARK);
    if (t[0] >= 2) { slab(g, 4, -14, 7, 10, 2.5, '#8f5a3a'); slab(g, 3, -16, 9, 4, 1.6, DARK); }
    slab(g, -9, -2, 18, 12, 3, t[1] >= 3 ? '#4f6f8f' : '#5a3a18');
    if (t[1] >= 2) { ball(g, 0, 4, 5.4, STEEL); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; g.moveTo(0, 4); g.lineTo(Math.cos(a) * 5, 4 + Math.sin(a) * 5); } ink(g, 1.6); }
    const coins = 2 + top; for (let i = 0; i < coins; i++) oval(g, -10 + (i % 5) * 5, 13 - Math.floor(i / 5) * 3 - (i % 2), 3.5, 2.3, GOLD, 1.1);
  }
};

const LOOKS = {
  marksman: { hat: 'cap' }, artillery: { hat: 'goggles', small: true }, cryomancer: { hat: 'hood' }, engineer: { hat: 'goggles', pack: '#d98a2e' },
  alchemist: { hat: 'goggles', pack: '#5fae4a' }, commander: { hat: 'cap', cape: '#e0444f' }, sniper: { hat: 'wide' }, pyromancer: { hat: 'helm' },
  assassin: { hat: 'cowl', cape: '#c23a55' }, medic: { hat: 'medic', pack: '#ff6474' }, summoner: { hat: 'hood', cape: '#2f8f93' }, ranger: { hat: 'wide', pack: '#8a5a30' },
  trapper: { hat: 'wide', pack: '#6b4a2c' }, chronomancer: { hat: 'hood', cape: '#2e8f9c' }, sunweaver: { hat: 'crown', cape: '#f29a2c' }, warden: { hat: 'helm' },
  // Heroes
  vance: { hat: 'cap', cape: '#e0444f', gun: 'marksman', path: 0 }, lyra: { hat: 'hair', hair: '#d8f4ff', cape: '#4fb8e8', gun: 'cryomancer', path: 2 },
  kaelith: { hat: 'hair', hair: '#ff8a2c', cape: '#ff5b2e', gun: 'pyromancer', path: 1 }, orin: { hat: 'helm', cape: '#d99a1f', gun: 'warden', path: 1 },
  tinker7: { hat: 'helm', pack: '#e0a23a', gun: 'engineer', path: 0 }, vespera: { hat: 'cowl', cape: '#275c6b', gun: 'assassin', path: 1 },
  zephyr: { hat: 'hair', hair: '#fff0a8', cape: '#3f8fd0', gun: 'ranger', path: 0 }, malakor: { hat: 'hood', cape: '#7a4fc9', gun: 'chronomancer', path: 2 }
};
const HERO_EXTRA = { orin: 2.2 };

function dominant(tiers) {
  let p = 0;
  for (let i = 1; i < 3; i++) if (tiers[i] > tiers[p]) p = i;
  return p;
}

function muzzle(g, x, color, k) {
  g.save();
  g.translate(x, 0);
  g.scale(k, k);
  blit(g, sprite(`muzzle:${color}`, 15, (q) => {
    star(q, 7, 14, 5); q.fillStyle = alpha(color, 0.85); q.fill();
    star(q, 7, 9, 3.5, 0.3); q.fillStyle = '#fffbe2'; q.fill();
  }));
  g.restore();
}

/** Where shots leave each weapon, in gun units. */
const TIPS = {
  sniper: (t, top) => 29 + top * 1.6, artillery: (t) => 22 + t[1] * 2, cryomancer: () => 20, alchemist: () => 14, medic: (t) => 16 + t[1],
  summoner: () => 17, chronomancer: () => 17, trapper: () => 17, assassin: (t, top) => 18 + top * 1.8, sunweaver: () => 18, pyromancer: () => 24
};

/** Slow, heavy weapons visibly gather power before each shot: light swells at the tip and sparks are drawn into it. */
function gather(g, x, color, q, top, t) {
  g.save();
  g.translate(x, 0);
  const a = g.globalAlpha, swell = q * q;
  g.globalAlpha = a * Math.min(1, q * 1.4);
  blit(g, glow(color === '#e6dcc5' ? '#ffd75a' : color), (6 + swell * (13 + top * 1.6)) / 16);
  g.globalAlpha = a * swell;
  blit(g, glow('#fffdf0'), (3 + swell * (5 + top * 0.8)) / 16);
  g.fillStyle = '#fffbe2';
  for (let i = 0; i < 5; i++) {
    const p = (t * 1.7 + i / 5) % 1, dir = i * 2.4 + t * 0.6, d = (1 - p) * (13 + top * 1.6);
    g.globalAlpha = a * q * p;
    g.beginPath(); g.arc(Math.cos(dir) * d, Math.sin(dir) * d, 1.1 + p * 1.1, 0, 7); g.fill();
  }
  g.restore();
}

/**
 * padR keeps the pedestal near the unit's true footprint while the crew is drawn larger on small screens.
 * @param o { defId, color, accent, r, padR, angle, tiers, ascended, isHero, level, time, recoil, charge, muzzleFlash, seed, muzzleColor }
 */
export function drawWarden(g, o) {
  const { defId, accent, r, isHero, time } = o;
  const color = vivid(o.color);
  const asc = o.ascended || 0;
  // Heroes grow through the same silhouettes as they level: 1 / 5 / 10 / 15 / 20
  const heroTop = isHero ? Math.min(5, 1 + Math.floor((o.level || 1) / 5)) : 0;
  const look = LOOKS[defId] || LOOKS.marksman;
  const tiers = isHero ? [0, 1, 2].map(i => (i === look.path ? heroTop : Math.max(0, heroTop - 3))) : o.tiers;
  const top = isHero ? heroTop : Math.max(...tiers);
  const path = dominant(tiers);
  const sig = `${defId}:${tiers.join('')}`;
  const k = (r / 17) * (isHero ? 1.18 : 1);
  const seed = o.seed || 0;
  const charge = o.charge || 0;

  // Ascended corona / apex halo behind everything
  if (asc || top >= 5) {
    g.save();
    g.globalAlpha *= 0.55 + Math.sin(time * 3 + seed) * 0.12;
    blit(g, glow(asc ? '#ffd75a' : accent), (r * (asc ? 2.5 + asc * 0.22 : 2)) / 16);
    g.restore();
  }
  if (asc) {
    g.save();
    g.rotate(-time * (0.6 + asc * 0.25));
    blit(g, sprite(`corona:${asc}`, 40, (q) => {
      star(q, 8 + asc * 2, 27 + asc * 3, 19, 0); q.fillStyle = '#ffc62e'; q.fill(); ink(q, 1.8, '#9c5a08');
      star(q, 8 + asc * 2, 22 + asc * 2, 17, 0.2); q.fillStyle = '#fff0a6'; q.fill();
    }), r / 17);
    g.restore();
  }

  blit(g, sprite(`pad:${isHero ? 'h' : ''}${top}:${path}:${asc ? 1 : 0}:${accent}`, 34, (q) => paintPad(q, 17, top, path, asc, isHero, accent)), (o.padR || r) / 17);

  const machine = !isHero && MACHINES[defId];
  const breathe = Math.sin(time * 2.4 + seed * 1.7);
  const recoil = o.recoil || 0;
  g.save();
  g.translate(0, machine ? -3 : -2.5 + breathe * 0.35);

  if (machine) {
    const pump = 1 + breathe * 0.012 + recoil * 0.09;
    g.save(); g.scale(k * pump, k * (2 - pump) * 1.0);
    blit(g, sprite(`mach:${sig}`, 34, (q) => machine(q, tiers, top, color, accent)));
    g.restore();
    if (defId === 'tesla') {
      const c = tiers[1] >= 3 ? '#59d8ff' : tiers[2] >= 3 ? '#ff7fd8' : '#ffe14f';
      g.save(); g.globalAlpha *= 0.6 + recoil * 0.4; blit(g, glow(c), (9 + top + recoil * 9 + charge * charge * 6 + breathe) * k / 16);
      g.strokeStyle = '#fffbd6'; g.lineWidth = 1.5; g.lineJoin = 'round';
      for (let i = 0; i < 2 + (top >= 3 ? 2 : 0); i++) {
        const a = Math.floor(time * 11 + i * 3.7 + seed) * 2.4 + i;
        g.beginPath(); g.moveTo(Math.cos(a) * 4 * k, Math.sin(a) * 4 * k);
        g.lineTo(Math.cos(a + 0.35) * 9 * k, Math.sin(a + 0.35) * 9 * k); g.lineTo(Math.cos(a - 0.1) * 15 * k, Math.sin(a - 0.1) * 15 * k); g.stroke();
      }
      g.restore();
    } else {
      // Refinery smoke + furnace throb
      for (let i = 0; i < 3; i++) {
        const p = (time * 0.45 + i / 3 + seed * 0.13) % 1;
        g.fillStyle = `rgba(245,240,228,${(1 - p) * 0.42})`;
        g.beginPath(); g.arc((-7 + Math.sin(p * 5 + i) * 3) * k, (-17 - p * 17) * k, (2 + p * 5) * k, 0, 7); g.fill();
      }
    }
  } else {
    const swing = defId === 'warden' || defId === 'orin';
    g.rotate(o.angle || 0);
    g.scale(k, k * (1 + breathe * 0.012));
    const kick = -recoil * (defId === 'artillery' ? 6.5 : 4.2);
    // Whole crew leans back with the shot
    g.translate(kick * 0.28, 0);
    blit(g, sprite(`body:${sig}`, 30, (q) => {
      if (look.small) q.scale(0.9, 0.9);
      paintBody(q, color, accent, top, path, look);
      if (HERO_EXTRA[defId]) { q.lineWidth = HERO_EXTRA[defId]; q.strokeStyle = GOLD; q.beginPath(); q.arc(-1, 0, 7, 0, 7); q.stroke(); }
    }));
    g.save();
    if (swing) g.rotate(charge * charge * charge * 0.55 - recoil * 0.75); else g.translate(kick, 0); // hammers are raised before they fall
    const gunId = isHero ? look.gun : defId, gun = WEAPONS[gunId] || WEAPONS.marksman, tip = TIPS[gunId] ? TIPS[gunId](tiers, top) : 25 + top * 1.4;
    blit(g, sprite(`gun:${sig}`, 48, (q) => gun(q, tiers, top, accent)));
    if (charge > 0.2 && !swing) gather(g, tip, o.muzzleColor || accent, (charge - 0.2) / 0.8, top, time + seed * 0.37);
    if ((o.muzzleFlash || 0) > 0 && !swing) muzzle(g, tip, o.muzzleColor || accent, 0.65 + top * 0.09);
    if (defId === 'pyromancer' || defId === 'kaelith') blit2(g, 22, glow('#ff9a3c'), 6 + Math.sin(time * 17 + seed) * 1.6);
    if (defId === 'sunweaver') blit2(g, 17, glow('#fff0a0'), 9 + breathe * 1.6 + recoil * 6);
    if (defId === 'cryomancer' || defId === 'lyra') blit2(g, 20, glow('#8fe6ff'), 9 + breathe * 2 + recoil * 8);
    if (defId === 'summoner') blit2(g, 17, glow('#4cf0d6'), 9 + breathe * 2 + recoil * 6);
    g.restore();
    g.save();
    if (look.small) { g.translate(-7, 0); g.scale(0.86, 0.86); } else g.translate(-0.8, 0);
    blit(g, sprite(`head:${sig}`, 20, (q) => paintHead(q, color, accent, top, look, SKIN[defId.length % SKIN.length])));
    g.restore();
  }
  g.restore();

  // Elemental orbiters mark T4+ casters and all heroes from level 10
  const orbit = { cryomancer: '#aef0ff', lyra: '#d6f7ff', summoner: '#62f5df', chronomancer: '#75f2e6', malakor: '#c9a0ff', zephyr: '#ffe169' }[defId];
  if (orbit && top >= (isHero ? 3 : 2)) {
    const n = Math.min(4, top - (isHero ? 1 : 0));
    const gs = sprite(`orb:${orbit}`, 6, (q) => gem(q, 0, 0, 4.4, orbit));
    for (let i = 0; i < n; i++) {
      const a = time * 1.7 + (Math.PI * 2 * i) / n;
      g.save(); g.translate(Math.cos(a) * r * 1.42, Math.sin(a) * r * 1.2 - 4); blit(g, gs); g.restore();
    }
  }
}

function blit2(g, x, s, rad) {
  g.save(); g.translate(x, 0); g.globalAlpha *= 0.75; blit(g, s, rad / 16); g.restore();
}
