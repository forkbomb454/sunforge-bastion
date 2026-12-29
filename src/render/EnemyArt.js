// SUNFORGE: BASTION PROTOCOL — Hollow Swarm art: glossy layered shells with faces, crack stages & wing beats
// Every foe is painted at a nominal radius of 12 and scaled. Cracks glow in the color of the layer hiding inside.

import { sprite, flashSprite, blit, ball, oval, slab, poly, ngon, star, gem, ink, shade, alpha, vivid, OUTLINE } from './SpriteKit.js';
import { ENEMY_DEFS } from '../data/enemies.js';

const STEEL = '#9fb0c2', GOLD = '#ffcf45';

/** kind = silhouette; rot = sprite turns with the road (others stay upright so faces read) */
const LOOK = {
  skitter: { kind: 'bug' }, dartling: { kind: 'dart', rot: true }, bulwark: { kind: 'dome' }, glimmer: { kind: 'orb' }, mossling: { kind: 'spore' },
  wisp_air: { kind: 'flyer', rot: true }, veil_stalker: { kind: 'ghost' }, cluster_pod: { kind: 'pod' }, ember_brute: { kind: 'lava' }, frost_husk: { kind: 'ice' },
  arc_leech: { kind: 'coil' }, phase_blink: { kind: 'ghost' }, iron_guard: { kind: 'knight' }, emp_saboteur: { kind: 'bomb' }, frost_howler: { kind: 'beast' },
  siphon_priest: { kind: 'priest' }, sky_hornet: { kind: 'flyer', rot: true, stripes: true }, hive_carrier: { kind: 'pod' }, thorn_regenerator: { kind: 'spore', thorns: true },
  gilded_juggernaut: { kind: 'knight', horns: true }, aether_valkyrie: { kind: 'flyer', rot: true, crest: true }, plague_behemoth: { kind: 'spore', thorns: true, big: true },
  dread_mortar: { kind: 'mortar' }, storm_drake: { kind: 'flyer', rot: true, crest: true, tail: true }, mirror_wraith: { kind: 'ghost', facets: true },
  war_zeppelin: { kind: 'blimp', rot: true }, citadel_ram: { kind: 'ram', rot: true }, void_reaver: { kind: 'flyer', rot: true, crest: true, tail: true }
};

function face(g, x, y, s, iris, angry = true) {
  for (const d of [-1, 1]) {
    g.fillStyle = '#fffdf2';
    g.beginPath(); g.ellipse(x + d * 3.5 * s, y, 2.5 * s, 3 * s, 0, 0, 7); g.fill(); ink(g, 1);
    g.fillStyle = iris;
    g.beginPath(); g.arc(x + d * 3.1 * s + 0.5, y + 0.6 * s, 1.35 * s, 0, 7); g.fill();
    if (angry) { g.beginPath(); g.moveTo(x + d * 6.4 * s, y - 4.3 * s); g.lineTo(x + d * 1.1 * s, y - 2.1 * s); ink(g, 2 * s); }
  }
}
function sideEyes(g, x, iris) {
  for (const d of [-1, 1]) {
    g.fillStyle = '#fffdf2'; g.beginPath(); g.ellipse(x, d * 3, 2.4, 1.9, 0, 0, 7); g.fill(); ink(g, 0.9);
    g.fillStyle = iris; g.beginPath(); g.arc(x + 0.9, d * 3, 1.1, 0, 7); g.fill();
  }
}
function gloss(g, r = 12) {
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath(); g.ellipse(-r * 0.4, -r * 0.5, r * 0.3, r * 0.17, -0.6, 0, 7); g.fill();
}

const PAINT = {
  bug(g, c, a) {
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 4, -9); g.quadraticCurveTo(d * 6, -15, d * 10, -15); ink(g, 1.8); ball(g, d * 10, -15, 1.9, a, 1); }
    ball(g, 0, 0, 11.6, c, 2.2); g.beginPath(); g.arc(0, 0, 11.6, 0.35, Math.PI - 0.35); g.closePath(); g.fillStyle = alpha(shade(a, 0.1), 0.75); g.fill(); ink(g, 1.3);
    face(g, 0, -1.5, 0.95, OUTLINE); gloss(g);
  },
  dart(g, c, a) {
    for (const d of [-1, 1]) poly(g, [-2, d * 6, -14, d * 12, -9, d * 3], a, 1.7);
    poly(g, [16, 0, 4, 9, -9, 8, -13, 0, -9, -8, 4, -9], c, 2.2);
    poly(g, [14, -0.5, 3, -7, -8, -6, -3, -2], shade(c, 0.35), 0); poly(g, [-4, -5, 4, 0, -4, 5, -8, 0], a, 1.2); sideEyes(g, 7.5, '#c22b1a');
  },
  dome(g, c, a) {
    oval(g, 0, 4, 12.5, 7.5, shade(c, -0.3), 2.2); g.beginPath(); g.arc(0, 1, 12.2, Math.PI, 0); g.quadraticCurveTo(12, 6, 0, 6.5); g.quadraticCurveTo(-12, 6, -12.2, 1); g.closePath();
    const lg = g.createLinearGradient(-8, -12, 8, 8); lg.addColorStop(0, shade(c, 0.62)); lg.addColorStop(0.5, c); lg.addColorStop(1, shade(c, -0.4)); g.fillStyle = lg; g.fill(); ink(g, 2.2);
    g.beginPath(); g.moveTo(0, -11.2); g.lineTo(0, -4); g.moveTo(-11, -3.6); g.quadraticCurveTo(0, -7, 11, -3.6); ink(g, 1.5);
    for (const [x, y] of [[-6.5, -6], [6.5, -6]]) ball(g, x, y, 1.6, GOLD, 0.9); face(g, 0, 2.2, 0.85, OUTLINE); gloss(g, 11);
  },
  orb(g, c, a) { ball(g, 0, 0, 11, c, 2.2); g.save(); g.scale(1, 0.4); g.beginPath(); g.arc(0, 4, 14.5, 0.2, Math.PI - 0.2); g.restore(); ink(g, 4); ink(g, 2.2, a); gem(g, 0, -11.5, 4, a, 1.3); face(g, 0, 0, 0.9, '#0f5f86'); gloss(g, 11); },
  spore(g, c, a, L) {
    const n = L.big ? 11 : L.thorns ? 9 : 7;
    for (let i = 0; i < n; i++) { const t = (i / n) * 6.283; if (L.thorns) poly(g, [Math.cos(t - 0.24) * 10, Math.sin(t - 0.24) * 10, Math.cos(t) * 16.5, Math.sin(t) * 16.5, Math.cos(t + 0.24) * 10, Math.sin(t + 0.24) * 10], a, 1.4); else ball(g, Math.cos(t) * 10, Math.sin(t) * 10, 3.8, shade(c, 0.12), 1.5); }
    ball(g, 0, 0, 11.4, c, 2.2); for (const [x, y, r] of [[-5, -7, 2.6], [5.5, -6, 2.1], [-7, 4, 1.9], [6.5, 5.5, 2.5]]) ball(g, x, y, r, a, 1); face(g, 0, 0, L.big ? 0.8 : 0.9, '#2a5a14'); gloss(g, 11);
  },
  ghost(g, c, a, L) {
    g.beginPath(); g.moveTo(-10.5, 9); g.quadraticCurveTo(-13, -13, 0, -14); g.quadraticCurveTo(13, -13, 10.5, 9); g.lineTo(6, 6); g.lineTo(3, 12); g.lineTo(0, 7); g.lineTo(-3, 12); g.lineTo(-6, 6); g.closePath();
    const lg = g.createLinearGradient(-6, -14, 6, 12); lg.addColorStop(0, shade(c, 0.38)); lg.addColorStop(0.6, c); lg.addColorStop(1, shade(a, -0.25)); g.fillStyle = lg; g.fill(); ink(g, 2.2);
    if (L.facets) { poly(g, [0, -14, 7, -4, 0, 3, -7, -4], alpha(a, 0.5), 1.1); for (const d of [-1, 1]) gem(g, d * 13, -4, 3.4, a, 1.2); }
    g.fillStyle = '#0d1420'; g.beginPath(); g.ellipse(0, -2.5, 7.4, 5.8, 0, 0, 7); g.fill();
    for (const d of [-1, 1]) { g.fillStyle = a; g.beginPath(); g.ellipse(d * 3.2, -2.6, 2.1, 2.7, d * -0.35, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(d * 3.2, -3.4, 0.8, 0, 7); g.fill(); }
  },
  pod(g, c, a) {
    oval(g, 0, 0, 13.4, 10.8, c, 2.2); for (const x of [-7.4, 0, 7.4]) { ball(g, x, -6.5, 4, a, 1.4); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x - 1.2, -7.9, 1.1, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(-4, -2); g.lineTo(-4.6, 9.6); g.moveTo(4, -2); g.lineTo(4.6, 9.6); ink(g, 1.2, alpha(OUTLINE, 0.6)); face(g, 0, 2.5, 0.95, OUTLINE);
  },
  lava(g, c, a) {
    for (const d of [-1, 1]) poly(g, [d * 5, -8, d * 11, -16, d * 11, -5], shade(c, -0.35), 1.8); ngon(g, 7, 12.6, 0.3); const rg = g.createRadialGradient(-3, -4, 1, 0, 0, 14); rg.addColorStop(0, shade(c, 0.4)); rg.addColorStop(1, shade(c, -0.45)); g.fillStyle = rg; g.fill(); ink(g, 2.2);
    g.beginPath(); g.moveTo(-9, 5); g.lineTo(-4, 7); g.lineTo(-1, 11); g.moveTo(3, 6); g.lineTo(8, 5); g.lineTo(10, 1); g.moveTo(-10, -4); g.lineTo(-6, -7); ink(g, 3.2, '#ff8a1f'); ink(g, 1.3, '#fff0a0'); face(g, 0, -1, 1, '#a81800');
  },
  ice(g, c, a) {
    for (let i = 0; i < 7; i++) { const t = i * 0.897 - 1.57; poly(g, [Math.cos(t - 0.3) * 9, Math.sin(t - 0.3) * 9, Math.cos(t) * (i % 2 ? 14 : 17), Math.sin(t) * (i % 2 ? 14 : 17), Math.cos(t + 0.3) * 9, Math.sin(t + 0.3) * 9], i % 2 ? a : shade(c, 0.4), 1.4); }
    ngon(g, 8, 11.4, 0.39); const lg = g.createLinearGradient(-8, -10, 8, 10); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.45, shade(c, 0.25)); lg.addColorStop(1, shade(c, -0.25)); g.fillStyle = lg; g.fill(); ink(g, 2.2); poly(g, [-8, -5, -1, -10, -3, -2], 'rgba(255,255,255,0.7)', 0); face(g, 0, 0.5, 0.95, '#1f6fa8');
  },
  coil(g, c, a) { ball(g, 0, 0, 11.8, c, 2.2); for (const y of [-7, 5.5]) { g.beginPath(); g.ellipse(0, y, 9.6, 3, 0, 0.15, Math.PI - 0.15); ink(g, 4); ink(g, 2.3, a); } for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 5, -10); g.lineTo(d * 9, -14); g.lineTo(d * 7, -16); g.lineTo(d * 11, -20); ink(g, 3.4); ink(g, 1.7, a); } face(g, 0, -0.5, 0.95, '#7a5200'); gloss(g, 11); },
  knight(g, c, a, L) {
    if (L.horns) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 7, -7); g.quadraticCurveTo(d * 17, -8, d * 15, -18); g.quadraticCurveTo(d * 12, -11, d * 4, -11); g.closePath(); g.fillStyle = GOLD; g.fill(); ink(g, 1.8); }
    const m = L.horns ? shade(c, 0.12) : STEEL; for (const d of [-1, 1]) ball(g, d * 10.4, 4, 4.6, m, 1.8);
    g.beginPath(); g.moveTo(-10.5, 9); g.lineTo(-11.5, -4); g.quadraticCurveTo(-9, -13.5, 0, -13.5); g.quadraticCurveTo(9, -13.5, 11.5, -4); g.lineTo(10.5, 9); g.quadraticCurveTo(0, 14, -10.5, 9); g.closePath();
    const lg = g.createLinearGradient(-10, -12, 10, 12); lg.addColorStop(0, shade(m, 0.55)); lg.addColorStop(0.45, m); lg.addColorStop(1, shade(m, -0.42)); g.fillStyle = lg; g.fill(); ink(g, 2.3);
    slab(g, -2, -14.5, 4, 26, 1.6, a, 1.4); g.fillStyle = '#0f141c'; g.beginPath(); g.roundRect(-8.6, -4.6, 17.2, 6.4, 2.6); g.fill(); ink(g, 1.3, a);
    for (const d of [-1, 1]) { g.fillStyle = L.horns ? '#ff5a30' : '#ffd84a'; g.beginPath(); g.ellipse(d * 4, -1.4, 2.4, 1.5, d * 0.35, 0, 7); g.fill(); ball(g, d * 7.6, 6.2, 1.2, GOLD, 0.7); }
  },
  bomb(g, c, a) { slab(g, -2.2, -17, 4.4, 8, 1.6, STEEL); ball(g, 0, -18, 3.4, a, 1.4); ball(g, 0, 0, 11.8, c, 2.2); g.beginPath(); g.ellipse(0, 4.5, 11, 4, 0, 0.1, Math.PI - 0.1); ink(g, 5); ink(g, 3, a); for (let i = -2; i <= 2; i++) poly(g, [i * 4.6 - 1.6, 6.4, i * 4.6 + 1, 6.4, i * 4.6 + 2.2, 9, i * 4.6 - 0.4, 9], OUTLINE, 0); face(g, 0, -1.8, 0.95, '#a85a00'); gloss(g, 11); },
  beast(g, c, a) { for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 5, -8); g.quadraticCurveTo(d * 15, -12, d * 13, -19); g.quadraticCurveTo(d * 8, -14, d * 2, -11); g.closePath(); g.fillStyle = '#eefaff'; g.fill(); ink(g, 1.7); } star(g, 11, 13.6, 10.5, 0.2); g.fillStyle = a; g.fill(); ink(g, 2); ball(g, 0, 0.5, 10.2, c, 1.6); g.fillStyle = '#0f1722'; g.beginPath(); g.ellipse(0, 6, 4.6, 3, 0, 0, 7); g.fill(); poly(g, [-3.4, 4, -1.4, 4, -2.4, 6.8], '#fff', 0); poly(g, [3.4, 4, 1.4, 4, 2.4, 6.8], '#fff', 0); face(g, 0, -2.2, 0.9, '#185f96'); },
  priest(g, c, a) { g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(12, -8, 12, 10); g.quadraticCurveTo(0, 14.5, -12, 10); g.quadraticCurveTo(-12, -8, 0, -18); g.closePath(); const lg = g.createLinearGradient(-8, -14, 8, 12); lg.addColorStop(0, shade(c, 0.45)); lg.addColorStop(1, shade(c, -0.35)); g.fillStyle = lg; g.fill(); ink(g, 2.2); g.fillStyle = '#0f1a16'; g.beginPath(); g.ellipse(0, -3, 6.8, 6.4, 0, 0, 7); g.fill(); for (const d of [-1, 1]) { g.fillStyle = a; g.beginPath(); g.ellipse(d * 2.9, -3, 1.8, 2.4, 0, 0, 7); g.fill(); } gem(g, 0, 8, 3.8, a, 1.3); },
  mortar(g, c, a) { for (const d of [-1, 1]) slab(g, d * 10 - 3.6, -7, 7.2, 19, 3.2, '#39424f', 2); slab(g, -9, -8, 18, 18, 5, c, 2.2); slab(g, -5.6, -18, 11.2, 14, 3, STEEL, 2); g.fillStyle = '#ff7a2a'; g.beginPath(); g.ellipse(0, -17, 4.4, 2, 0, 0, 7); g.fill(); ink(g, 1.4); slab(g, -7.4, -7.5, 14.8, 4, 1.8, a, 1.4); face(g, 0, 2.4, 0.95, '#a82a00'); },
  flyer(g, c, a, L) {
    if (L.tail) { g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-16, 5, -21, -1); ink(g, 5.4); ink(g, 3, a); poly(g, [-20, -4.5, -26, -1, -20, 3], a, 1.4); }
    poly(g, [-9, 0, -16, -5, -13, 0, -16, 5], a, 1.6); oval(g, 0, 0, 12.4, 7.2, c, 2.1); if (L.stripes) for (const x of [-6, -1.5]) { g.beginPath(); g.ellipse(x, 0, 1.4, 6.4, 0, 0, 7); g.fillStyle = OUTLINE; g.fill(); }
    if (L.crest) { poly(g, [5, 0, -7, -3.4, -11, 0, -7, 3.4], a, 1.2); for (const d of [-1, 1]) poly(g, [9, d * 4, 15, d * 8, 6, d * 6.4], GOLD, 1.3); } poly(g, [11, -2.4, 17, 0, 11, 2.4], GOLD, 1.3); sideEyes(g, 8, '#0f5f86');
  },
  blimp(g, c, a) { for (const d of [-1, 1]) poly(g, [-9, d * 3, -18, d * 9.5, -14, d * 1.5], a, 1.6); slab(g, -5, 5.5, 11, 5.4, 2, '#7a4b2b', 1.6); oval(g, 0, 0, 16.5, 9.2, c, 2.2); for (const x of [-7.5, 0, 7.5]) { g.beginPath(); g.ellipse(x, 0, 2, 8.6 - Math.abs(x) * 0.12, 0, -1.4, 1.4); ink(g, 1.4, alpha(OUTLINE, 0.75)); } star(g, 5, 4.6, 2.1, 0); g.fillStyle = a; g.fill(); ink(g, 1.2); ball(g, 16, 0, 2.8, GOLD, 1.3); sideEyes(g, 11.5, '#a82a00'); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-2, -5.4, 9, 1.6, 0, 0, 7); g.fill(); },
  ram(g, c, a) { for (const d of [-1, 1]) { slab(g, -11, d * 10.4 - 3, 21, 6, 2.6, '#333c49', 1.9); for (let i = 0; i < 4; i++) ball(g, -8 + i * 5, d * 10.4, 1.7, STEEL, 0.8); } slab(g, -13, -9, 24, 18, 5, c, 2.2); slab(g, 6, -5, 10, 10, 2, '#7a4b2b', 1.8); poly(g, [14, -7.5, 21, -3, 21, 3, 14, 7.5], GOLD, 1.9); slab(g, -9, -5.4, 12, 10.8, 3, shade(c, 0.2), 1.6); ball(g, -3, 0, 3.6, a, 1.4); sideEyes(g, 7.4, '#a82a00'); }
};

const CRACKS = [
  [-3, -11.5, 0, -8, -3, -5.5], [10, -5, 6.5, -6, 8, -9], [-11, 2, -7.5, 4.5, -9, 7.5], [3, 11, 1, 7, 6, 5], [-3, 11, -4, 7.5]
];
function cracks(g, stage, inner) {
  for (let i = 0; i < (stage === 1 ? 2 : 5); i++) {
    const p = CRACKS[i];
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]);
    ink(g, stage === 1 ? 2.2 : 2.7); ink(g, stage === 1 ? 1 : 1.35, inner);
  }
}

function wings(c, a, elite) {
  return sprite(`wing:${c}:${a}:${elite ? 1 : 0}`, 26, (g) => {
    for (const d of [-1, 1]) {
      poly(g, [5, d * 4, -3, d * (elite ? 23 : 18), -9, d * (elite ? 22 : 16), -6, d * 12, -13, d * 11, -7, d * 3], c, 1.9);
      poly(g, [3, d * 6, -3, d * (elite ? 19 : 15), -5, d * 8], a, 1);
    }
  });
}

/** Visual size: small foes are drawn larger than their hitbox so they read on a phone. */
export function visualRadius(e) {
  const r = e.radius || 12;
  return r < 16 ? r * 1.32 : r * 1.16;
}

/** Draws a non-boss foe centred on the origin at visual radius R. */
export function drawFoe(ctx, e, R, time) {
  const id = e.defId || e.id;
  const def = ENEMY_DEFS[id] || e;
  const look = LOOK[id] || { kind: 'bug' };
  const color = vivid(def.color, 1.5, 0.2);
  const accent = vivid(def.accent, 1.25, 0.05);
  const stage = e.crackStage || 0;
  const key = `foe:${id}:${stage}`;
  let spr = sprite(key, 27, (g) => {
    (PAINT[look.kind] || PAINT.bug)(g, color, accent, look);
    if (stage) {
      const inner = def.splitInto?.length ? vivid(ENEMY_DEFS[def.splitInto[0]].color, 1.7, 0.45) : '#ffe9a8';
      cracks(g, stage, inner);
    }
  });
  if (e.hitFlash > 0) spr = flashSprite(`${key}:f`, spr);
  const k = R / 12;
  const seed = typeof e.id === 'number' ? e.id : 0;

  ctx.save();
  if (look.rot) ctx.rotate(e.angle || 0);
  else if (Math.cos(e.angle || 0) < -0.3) ctx.scale(-1, 1);
  if (look.kind === 'flyer') {
    ctx.save();
    ctx.scale(k, k * (0.82 + Math.sin(time * (def.elite ? 11 : 19) + seed) * 0.24));
    blit(ctx, wings(shade(color, 0.45), accent, def.elite));
    ctx.restore();
  }
  blit(ctx, spr, k);
  ctx.restore();
}
