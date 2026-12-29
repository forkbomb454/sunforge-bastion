// SUNFORGE: BASTION PROTOCOL — 5 Colossus bosses: shaded hulls with moving parts, phase cracks & aura
// Painted at a nominal radius of 40 (static parts are cached sprites; moving parts are composed live).

import { sprite, flashSprite, blit, ball, oval, slab, poly, ngon, star, gem, glow, ink, shade, alpha, vivid } from './SpriteKit.js';
import { DAMAGE_META } from '../config/balance.js';
import { BOSS_DEFS } from '../data/bosses.js';

const GOLD = '#ffcf45', IRON = '#596779', DARK = '#2b3442';
const N = 40;

function bossEyes(g, x, gap, s, color) {
  for (const d of [-1, 1]) {
    poly(g, [x - 4 * s, d * gap - 3 * s * d, x + 5 * s, d * gap - 0.6 * s * d, x + 3 * s, d * gap + 3 * s * d, x - 3 * s, d * gap + 2.4 * s * d], color, 1.6);
    g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(x + 1.4 * s, d * gap, 1.2 * s, 0, 7); g.fill();
  }
}

const PARTS = {
  kragmor: {
    treads(g) {
      for (const d of [-1, 1]) {
        slab(g, -38, d * 31 - 8.5, 74, 17, 7, DARK, 2.6);
        for (let i = 0; i < 6; i++) ball(g, -30 + i * 12, d * 31, 4.4, IRON, 1.4);
      }
    },
    hull(g, c) {
      ngon(g, 8, 33, 0.39);
      const lg = g.createLinearGradient(-24, -28, 20, 28); lg.addColorStop(0, shade(c, 0.5)); lg.addColorStop(0.5, c); lg.addColorStop(1, shade(c, -0.4));
      g.fillStyle = lg; g.fill(); ink(g, 3);
      ngon(g, 8, 25, 0.39); ink(g, 2, GOLD);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ball(g, Math.cos(a) * 28.5, Math.sin(a) * 28.5, 2.4, GOLD, 1); }
      for (const d of [-1, 1]) { slab(g, -30, d * 13 - 4, 14, 8, 3, IRON, 1.8); g.fillStyle = '#ff9d3a'; g.fillRect(-29, d * 13 - 1.5, 6, 3); }
    },
    head(g, c, a) {
      slab(g, 2, -14, 24, 28, 7, shade(c, 0.12), 2.6);
      slab(g, 20, -9.5, 7, 19, 2.5, '#ff7a22', 1.8);
      for (let i = -1; i <= 1; i++) { g.fillStyle = '#2b1408'; g.fillRect(20, i * 5.4 - 1, 7, 2); }
      bossEyes(g, 12, 7, 1.25, a);
      for (const d of [-1, 1]) poly(g, [6, d * 13, 0, d * 26, 14, d * 14], GOLD, 2);
    }
  },
  zephyrax: {
    wing(g, c, a) {
      poly(g, [8, 5, -8, 44, -22, 40, -16, 28, -30, 27, -18, 6], shade(c, 0.1), 2.6);
      poly(g, [5, 9, -8, 38, -13, 18], shade(c, 0.45), 1.4);
      g.beginPath(); g.moveTo(8, 5); g.lineTo(-8, 44); ink(g, 4); ink(g, 2.2, a);
    },
    body(g, c, a) {
      poly(g, [-18, 0, -42, -15, -34, 0, -42, 15], a, 2.2);
      oval(g, 0, 0, 33, 14, c, 3);
      for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-16 + i * 9, 0, 3, 11, 0, -1.3, 1.3); ink(g, 1.6, shade(c, -0.35)); }
      poly(g, [28, -8, 47, 0, 28, 8], GOLD, 2.4);
      for (const d of [-1, 1]) poly(g, [20, d * 9, 6, d * 21, 26, d * 12], a, 1.8);
      bossEyes(g, 22, 5.6, 1.05, '#fff06a');
    }
  },
  morvex: {
    shell(g, c, a) {
      oval(g, -14, 0, 26, 24, c, 3);
      for (const [x, y, r] of [[-24, -9, 8], [-24, 9, 8], [-9, 0, 9], [-8, -15, 5.5], [-8, 15, 5.5]]) { ball(g, x, y, r, '#b4f04c', 1.8); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.4, r * 0.24, 0, 7); g.fill(); }
      oval(g, 17, 0, 16, 15, shade(c, 0.16), 2.8);
      for (const d of [-1, 1]) poly(g, [28, d * 5, 44, d * 9, 38, d * 1.5], GOLD, 2);
      for (const [x, y] of [[17, 10], [17, -10], [12, 6.5], [12, -6.5]]) ball(g, x, y, 2.4, a, 1);
      bossEyes(g, 24, 5, 1, '#ff5a4a');
    }
  },
  null_prime: {
    crystal(g, c, a) {
      poly(g, [0, -36, 26, 0, 0, 36, -26, 0], c, 3);
      poly(g, [0, -36, 0, 36, -26, 0], shade(c, 0.38), 0); poly(g, [0, -36, 9, 0, 0, 36, -9, 0], shade(c, 0.6), 1.6);
      poly(g, [0, -36, 26, 0, 9, 0], shade(c, 0.12), 0); poly(g, [0, -36, 26, 0, 0, 36, -26, 0], 'rgba(0,0,0,0)', 3);
      g.fillStyle = '#101a28'; g.beginPath(); g.ellipse(0, -1, 14, 8.5, 0, 0, 7); g.fill(); ink(g, 2, a);
      ball(g, 0, -1, 6, a, 1.4); g.fillStyle = '#fff'; g.beginPath(); g.arc(-2, -3, 1.8, 0, 7); g.fill();
    },
    shard(g, c, a) { poly(g, [0, -10, 5.5, 0, 0, 10, -5.5, 0], a, 2); poly(g, [0, -10, 0, 10, -5.5, 0], shade(a, 0.5), 0); }
  },
  solaris_eclipse: {
    corona(g) {
      star(g, 14, 45, 27); g.fillStyle = '#ff8a1f'; g.fill(); ink(g, 2.4, '#8a3b06');
      star(g, 14, 37, 26, 0.22); g.fillStyle = '#ffd84a'; g.fill();
    },
    core(g, c, a) {
      ball(g, 0, 0, 26, '#33233f', 3); g.beginPath(); g.arc(0, 0, 26, -2.5, -0.7); ink(g, 4, '#fff0a6');
      bossSun(g, a);
    }
  }
};
function bossSun(g, a) {
  for (const d of [-1, 1]) {
    poly(g, [d * 4, 0, d * 17, -8, d * 15, 3, d * 7, 5], a, 1.8);
    g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(d * 11, -1, 2.2, 0, 7); g.fill();
  }
  poly(g, [0, -21, 5, -13, 0, -8, -5, -13], GOLD, 1.8);
  g.beginPath(); g.moveTo(-9, 12); g.lineTo(-4, 9.5); g.lineTo(0, 13); g.lineTo(4, 9.5); g.lineTo(9, 12); ink(g, 2.4, a);
}

const CRACK = [[-24, -10, -12, -4, -15, 6, -2, 12], [10, -26, 6, -12, 15, -4], [-8, -28, -5, -17], [18, 20, 8, 14, 11, 4], [-22, 16, -12, 14]];

export function drawBoss(ctx, e, R, time) {
  const id = e.defId || e.id;
  const def = BOSS_DEFS[id] || e;
  const c = vivid(def.color || '#5a6875', 1.6, 0.28), a = vivid(def.accent || '#f5cb3b', 1.2, 0);
  const phase = e.bossPhase || 0;
  const k = (R * 1.16) / N;
  const flash = e.hitFlash > 0;
  const set = PARTS[id] || PARTS.kragmor;
  const part = (name) => {
    const s = sprite(`boss:${id}:${name}`, 50, (g) => set[name](g, c, a));
    return flash ? flashSprite(`boss:${id}:${name}:f`, s) : s;
  };
  const rage = 1 + phase * 0.6;

  ctx.save();
  ctx.scale(k, k);
  // Menacing aura grows with each phase
  ctx.save();
  ctx.globalAlpha *= 0.4 + phase * 0.16 + Math.sin(time * 3 * rage) * 0.1;
  blit(ctx, glow(phase >= 2 ? '#ff4a2a' : a), 4.2 + phase * 0.4);
  ctx.restore();

  if (id === 'null_prime') {
    ctx.translate(0, Math.sin(time * 2) * 3);
    for (let i = 0; i < 6; i++) {
      const t = -time * 1.3 * rage + i * Math.PI / 3;
      ctx.save(); ctx.translate(Math.cos(t) * 41, Math.sin(t) * 25); ctx.rotate(t * 0.6); blit(ctx, part('shard')); ctx.restore();
    }
    ctx.save(); ctx.rotate(Math.sin(time * 1.1) * 0.12); blit(ctx, part('crystal')); ctx.restore();
  } else if (id === 'solaris_eclipse') {
    ctx.save(); ctx.rotate(time * 0.5 * rage); const p = 1 + Math.sin(time * 4 * rage) * 0.045; ctx.scale(p, p); blit(ctx, part('corona')); ctx.restore();
    blit(ctx, part('core'));
    const ac = (e.aegisType && DAMAGE_META[e.aegisType]?.color) || a;
    for (const d of [-1, 1]) { ctx.save(); ctx.rotate(d * time * 0.9); ctx.beginPath(); ctx.ellipse(0, 0, 39, 15, 0, 0, 7); ink(ctx, 4.4); ink(ctx, 2.4, ac); ctx.restore(); }
  } else {
    ctx.rotate(e.angle || 0);
    if (Math.cos(e.angle || 0) < -0.3) ctx.scale(1, -1);
    if (id === 'zephyrax') {
      const f = 0.86 + Math.sin(time * 7 * rage) * 0.2;
      for (const d of [-1, 1]) { ctx.save(); ctx.scale(1, d * f); blit(ctx, part('wing')); ctx.restore(); }
      blit(ctx, part('body'));
    } else if (id === 'morvex') {
      for (let i = 0; i < 4; i++) for (const d of [-1, 1]) {
        const sw = Math.sin(time * 6 * rage + i * 1.7 + (d > 0 ? 3.1 : 0)) * 5, x = -22 + i * 12;
        ctx.beginPath(); ctx.moveTo(x, d * 14); ctx.lineTo(x + sw * 0.5 - 2, d * 33); ctx.lineTo(x + sw + 4, d * 45);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ink(ctx, 7.5); ink(ctx, 4, shade(c, -0.1));
      }
      const b = 1 + Math.sin(time * 3) * 0.025; ctx.scale(b, b); blit(ctx, part('shell'));
    } else {
      blit(ctx, part('treads'));
      const p = Math.sin(time * 5 * rage) * 3.4;
      for (const d of [-1, 1]) { ctx.save(); ctx.translate(p * d, d * 24); blit(ctx, sprite('boss:piston', 16, (g) => slab(g, -13, -4.5, 26, 9, 3.5, '#b9c6d3', 2.2))); ctx.restore(); }
      blit(ctx, part('hull')); ctx.translate(Math.sin(time * 2) * 1.2, 0); blit(ctx, part('head'));
    }
  }
  if (phase) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < (phase === 1 ? 2 : 5); i++) {
      const q = CRACK[i];
      ctx.beginPath(); ctx.moveTo(q[0], q[1]); for (let j = 2; j < q.length; j += 2) ctx.lineTo(q[j], q[j + 1]);
      ink(ctx, 4.4); ink(ctx, 2.3, phase === 2 ? (Math.sin(time * 14) > 0 ? '#ffd24a' : '#ff5a2e') : '#ffcf54');
    }
  }
  ctx.restore();
}
