// The hand of every fighter: what its shot, its muzzle and its hit look like, in three strengths and in the
// colour of its strongest path. Nobody shares a hit mark, so a blow can be told apart without seeing who dealt it.

import { sprite, ball, slab, poly, star, ink, shade, alpha } from './SpriteKit.js';
import { TAU } from './FxKit.js';

/** Colour of an attack: before any path is chosen, then for each of the three paths. Heroes have one. */
const TINTS = {
  marksman: ['#f2c879', '#5aa2ff', '#b57bff', '#3fd69a'], hedgehog: ['#f7e3b4', '#ff6a3a', '#ffb02e', '#5cc4f5'],
  artillery: ['#ffb15a', '#a5d84a', '#6a9cff', '#ff5a26'], cryomancer: ['#8fe6ff', '#5ab4ff', '#b3b8ff', '#3fe0e6'],
  sniper: ['#ffe9a8', '#7ab0ff', '#ffd23f', '#b4e06a'], engineer: ['#e0b070', '#ff9d3a', '#45c8d8', '#b98aff'],
  pyromancer: ['#ff8a2e', '#ff4a2a', '#ffc23a', '#ff6f52'], refinery: ['#ffcf3f', '#ff8f4a', '#5fd69a', '#7f9cff'],
  tesla: ['#ffe14f', '#ffd21f', '#7fe4ff', '#ff9ae6'], gunboat: ['#cfe0f0', '#ff6a4a', '#6fa0ff', '#3fd6b4'],
  alchemist: ['#9df04a', '#ff7ab8', '#b77bff', '#ffc83a'], commander: ['#ffd75a', '#ff5a5a', '#45d6e6', '#ffb52e'],
  pilot: ['#ffe0a0', '#ff7a4c', '#6fa8ff', '#9ad65a'], ranger: ['#d7e89a', '#6ab8ff', '#6fd44a', '#ffa04a'],
  trapper: ['#ffb52e', '#ff5f45', '#9cc4d8', '#ffcf3f'], assassin: ['#e6eef6', '#ff5f7e', '#a07aff', '#3fd6c8'],
  medic: ['#9af0d8', '#ff8a94', '#45e0cc', '#c79aff'], warden: ['#ffcf3f', '#ff8f4a', '#6a9cff', '#b98aff'],
  sunweaver: ['#ffe066', '#ff9a3a', '#ff8fcf', '#4fe0cc'], summoner: ['#62f5df', '#a5d67a', '#ff7048', '#9a7aff'],
  chronomancer: ['#75f2e6', '#3fe0d8', '#ffcf4a', '#a97aff'],
  vance: ['#ffcf3f'], lyra: ['#bff2ff'], kaelith: ['#ff9a2e'], orin: ['#ffd94a'], tinker7: ['#69f0e0'], vespera: ['#56f0d8'], zephyr: ['#9fd4ff'], malakor: ['#c39bff']
};
export const ATTACKERS = Object.keys(TINTS);

const styles = new WeakMap();
/**
 * How this unit fights right now: id, power (0 at tiers 0-2, 1 at 3-4, 2 at 5), its colour and whether it is ascended.
 * Heroes grow at levels 10 and 15. Null for anything that is not a tower or hero.
 */
export function styleOf(u) {
  const tints = u && TINTS[u.defId];
  if (!tints) return null;
  const t = u.tiers, sig = t ? t[0] * 100 + t[1] * 10 + t[2] + (u.ascended || 0) * 1000 : u.level || 1, known = styles.get(u);
  if (known && known.sig === sig) return known;
  const top = t ? Math.max(t[0], t[1], t[2]) : 0;
  const p = t ? (top >= 5 ? 2 : top >= 3 ? 1 : 0) : sig >= 15 ? 2 : sig >= 10 ? 1 : 0;
  const path = t && top ? t.indexOf(top) : -1, c = tints[path + 1] || tints[0];
  const style = { id: u.defId, sig, p, path, c, asc: !!u.ascended, hero: !t };
  styles.set(u, style);
  return style;
}

const DARK = '#2a3040', STEEL = '#dfe7ee', WOOD = '#b07a45', RED = '#e8413c', WHITE = '#ffffff';

/** An outlined stroke along whatever path `draw` leaves behind. */
function line(g, w, color, draw, out = DARK) {
  g.beginPath(); draw(g); g.lineCap = 'round'; g.lineJoin = 'round';
  ink(g, w + 2.4, out); ink(g, w, color);
}
const shaft = (g, x1, x2, color, w = 1.8) => { g.beginPath(); g.moveTo(x1, 0); g.lineTo(x2, 0); ink(g, w + 2.2); ink(g, w, color); };
const both = (fn) => { fn(-1); fn(1); };
const around = (g, n, draw, from = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(from + i / n * TAU); draw(i); g.restore(); } };
function crescent(g, r, thick, color, a0 = -1.15, a1 = 1.15) {
  g.beginPath(); g.arc(0, 0, r, a0, a1); g.quadraticCurveTo(r - thick, 0, Math.cos(a0) * r, Math.sin(a0) * r); g.closePath(); g.fillStyle = color; g.fill();
}
const plusPath = (g, r, w) => { g.beginPath(); g.moveTo(-w, -r); g.lineTo(w, -r); g.lineTo(w, -w); g.lineTo(r, -w); g.lineTo(r, w); g.lineTo(w, w); g.lineTo(w, r); g.lineTo(-w, r); g.lineTo(-w, w); g.lineTo(-r, w); g.lineTo(-r, -w); g.lineTo(-w, -w); g.closePath(); };
function cog(g, r, teeth, color, hole = 0.42) {
  g.beginPath();
  for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * TAU, q = i % 4 < 2 ? r : r * 0.74; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  g.closePath(); g.moveTo(r * hole, 0); g.arc(0, 0, r * hole, 0, TAU, true); g.fillStyle = color; g.fill(); ink(g, 1.6);
}
function flame(g, x, y, s, outer, inner = '#fff0a0', edge = '#a82a08') {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(1, -11); g.quadraticCurveTo(8, -2, 5.6, 4); g.quadraticCurveTo(0, 9.5, -5.6, 4); g.quadraticCurveTo(-7, -1, -2.4, -4.6); g.quadraticCurveTo(0, -7, 1, -11); g.fillStyle = outer; g.fill(); ink(g, 1.5, edge);
  g.beginPath(); g.ellipse(0, 2.4, 2.6, 4, 0, 0, TAU); g.fillStyle = inner; g.fill(); g.restore();
}
const leafAt = (g, len, w, c) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -w, len, 0); g.quadraticCurveTo(len * 0.45, w, 0, 0); g.fillStyle = c; g.fill(); ink(g, 1.4, shade(c, -0.65)); g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.75, 0); ink(g, 1, shade(c, 0.65)); };
const jag = (g, len, w, color, out) => line(g, w, color, () => { g.moveTo(2, 0); g.lineTo(len * 0.36, -len * 0.16); g.lineTo(len * 0.5, len * 0.1); g.lineTo(len, -len * 0.05); }, out);

// ---------- Shots: they fly towards +x and fit in 16 units ----------
const SHOTS = {
  // Crossbow Cat: a crossbow bolt whose head grows broader
  marksman: (g, c, p) => { shaft(g, -10, 6, p ? shade(c, 0.35) : WOOD, 2 + p * 0.4); const h = 4.4 + p * 1.1; poly(g, [13 + p, 0, 3, -h, 5, 0, 3, h], p > 1 ? '#fff4c4' : STEEL, 1.3); both(d => poly(g, [-4, d, -11.5, d * (4.8 + p), -10, d * 0.8], c, 1)); if (p) both(d => poly(g, [0, d, -5, d * (4 + p), -4, d * 0.8], shade(c, 0.5), 0.9)); },
  hedgehog: (g, c, p) => { const h = 2.6 + p * 0.7; poly(g, [13.5, 0, 0, -h, -10, 0, 0, h], c, 1.5); poly(g, [13.5, 0, 4, -h * 0.6, 4, h * 0.6], '#5b3420', 0); if (p > 1) both(d => poly(g, [-1, d * 1.6, -9, d * 5.4, -5, d * 1.2], shade(c, 0.4), 1)); },
  // Rocket Cat: a fat rocket with fins in the path colour
  artillery: (g, c, p) => { both(d => poly(g, [-3, d * 3, -10, d * (7 + p), -8, d * 2], c, 1.2)); slab(g, -8.5, -3.8 - p * 0.4, 13.5, 7.6 + p * 0.8, 2, p > 1 ? '#ffe9b0' : '#f4f1e6', 1.5); g.fillStyle = c; for (let i = 0; i <= p; i++) g.fillRect(-5 + i * 3, -3.2 - p * 0.4, 1.6, 6.4 + p * 0.8); poly(g, [13.5 + p * 0.8, 0, 4.5, -4.2 - p * 0.4, 4.5, 4.2 + p * 0.4], p > 1 ? '#ffcf3f' : RED, 1.4); },
  cryomancer: (g, c, p) => { poly(g, [14, 0, 1, 3.8 + p * 0.8, -9, 1.6, -9, -1.6, 1, -3.8 - p * 0.8], c, 1.5); poly(g, [14, 0, 1, -3.8 - p * 0.8, -8, -1, -2, 0], '#f2fdff', 0); if (p) both(d => poly(g, [-1, d * 2.4, -10, d * 7, -7, d * 1.6], shade(c, 0.5), 1)); },
  engineer: (g, c, p) => { shaft(g, -7, 5, '#c3cfda', 2.2 + p * 0.3); slab(g, -10, -4 - p * 0.5, 3.6, 8 + p, 1, c, 1.3); poly(g, [11 + p, 0, 3.6, -2.8 - p * 0.4, 3.6, 2.8 + p * 0.4], p > 1 ? '#fff0b0' : '#eef4fa', 1.2); if (p) slab(g, -4.4, -2.9, 2.4, 5.8, 0.6, shade(c, 0.4), 1); },
  // Fire Cat, third path: a ball of molten rock
  pyromancer: (g, c, p) => { g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-4, -8, 4, -6); g.quadraticCurveTo(10, 0, 4, 6); g.quadraticCurveTo(-4, 8, -13, 0); g.fillStyle = c; g.fill(); ink(g, 1.4, '#a82a08'); ball(g, 2.6, 0, 4.8, p > 1 ? '#fff0a0' : '#ffb52e', 0); poly(g, [5, -3, 7.4, 0, 4.6, 2.8, 2, 0.6], '#7a4636', 0.8); },
  gunboat: (g, c, p) => { ball(g, 0, 0, 5.8 + p * 0.5, '#465268', 1.6); g.beginPath(); g.arc(0, 0, 3.6 + p * 0.4, -1.1, 1.1); ink(g, 2.1, c); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-2.2, -2.7, 1.7, 1.1, -0.7, 0, TAU); g.fill(); },
  // Gunboat Cat's cannon: a heavy ball that already glows
  shell: (g, c, p) => { ball(g, 0, 0, 8.4, p > 1 ? '#7a3f34' : '#38435a', 1.8); star(g, 5, 4.8, 2.1); g.fillStyle = c; g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-3.4, -4.4, 2.4, 1.4, -0.7, 0, TAU); g.fill(); },
  alchemist: (g, c, p) => { slab(g, -11, -2.1, 5.4, 4.2, 1, WOOD, 1.1); g.beginPath(); g.arc(0.6, 0, 6.2 + p * 0.6, 0, TAU); g.fillStyle = '#eefcff'; g.fill(); ink(g, 1.6); g.beginPath(); g.arc(0.6, 0, 4.9 + p * 0.6, -0.5, Math.PI + 0.2); g.fillStyle = c; g.fill(); g.fillStyle = WHITE; for (let i = 0; i <= p; i++) { g.beginPath(); g.arc(-1 + i * 2.2, 1.4 + (i % 2) * 1.8, 0.9, 0, TAU); g.fill(); } },
  // Pilot Cat: a slim tracer round, never mistaken for the Gunboat Cat's round shot
  pilot: (g, c, p) => { slab(g, -9, -2.2 - p * 0.3, 10, 4.4 + p * 0.6, 1.2, c, 1.3); poly(g, [11 + p, 0, 7, -2.1 - p * 0.3, 0.5, -2.2 - p * 0.3, 0.5, 2.2 + p * 0.3, 7, 2.1 + p * 0.3], '#fff4d0', 1.2); if (p) both(d => poly(g, [-5, d * 2, -11, d * 5, -9, d * 1.6], STEEL, 0.9)); },
  ranger: (g, c, p) => { shaft(g, -13, 8, '#fff3d6', 1.6 + p * 0.2); poly(g, [15, 0, 6, -4 - p * 0.8, 8.4, 0, 6, 4 + p * 0.8], p > 1 ? '#fff0a0' : '#c5d2de', 1.2); for (let i = 0; i <= Math.min(1, p) + 1; i++) both(d => { g.save(); g.translate(-6 - i * 3.6, 0); g.rotate(d * 2.55); leafAt(g, 6.6, 2.2, i % 2 ? shade(c, 0.35) : c); g.restore(); }); },
  trapper: (g, c, p) => { for (let i = -1; i <= 1; i++) slab(g, -7, i * 3.7 - 1.9, 13, 3.9, 1.2, i ? c : shade(c, 0.25), 1.2); g.fillStyle = '#4a3324'; g.fillRect(-3, -5.8, 2.4, 11.6); g.beginPath(); g.moveTo(6, -1); g.quadraticCurveTo(10, -6, 12, -2); ink(g, 1.6, WOOD); star(g, 6, 3.4 + p, 1.4); g.save(); g.translate(12, -2); star(g, 6, 3.2 + p * 0.8, 1.3); g.fillStyle = '#fff0a0'; g.fill(); g.restore(); },
  assassin: (g, c, p) => { star(g, p > 1 ? 6 : 4, 11 + p, 3.4); g.fillStyle = c; g.fill(); ink(g, 1.5); star(g, p > 1 ? 6 : 4, 6.4, 2); g.fillStyle = WHITE; g.fill(); ball(g, 0, 0, 1.8, '#3b4656', 0); },
  medic: (g, c, p) => { shaft(g, 5, 13, STEEL, 0.9); slab(g, -7.5, -3.1 - p * 0.3, 12.5, 6.2 + p * 0.6, 1.6, '#f6fffd', 1.4); slab(g, -5, -1.6, 7.5, 3.2, 1, c, 0); slab(g, -11, -3.8, 2.8, 7.6, 1, c, 1.2); },
  summoner: (g, c, p) => { star(g, 5 + p, 10.4, 4.6); g.fillStyle = c; g.fill(); ink(g, 1.5); g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fillStyle = '#f2fffb'; g.fill(); g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fillStyle = shade(c, -0.35); g.fill(); },
  // Heroes
  vance: (g, c, p) => { shaft(g, -12, 5, '#c4343c', 2.4); poly(g, [14, 0, 4, -5.4, 6.4, 0, 4, 5.4], c, 1.4); for (let i = 0; i <= p; i++) { const x = -4 - i * 3.4; poly(g, [x + 3, 0, x - 1.6, -5, x - 3.6, -5, x, 0, x - 3.6, 5, x - 1.6, 5], i ? '#fff0b0' : c, 0.9); } },
  lyra: (g, c, p) => { poly(g, [14, 0, 5, -4.8, -7, -3, -11, 0, -7, 3, 5, 4.8], c, 1.5); poly(g, [14, 0, 5, -4.8, -7, -3, 0, 0], WHITE, 0); g.beginPath(); g.moveTo(5, -4.8); g.lineTo(5, 4.8); ink(g, 1, '#5fb8dc'); if (p) both(d => { g.save(); g.translate(-6, d * 6); poly(g, [5, 0, 0, -2.2, -5, 0, 0, 2.2], '#e8fbff', 1); g.restore(); }); },
  kaelith: (g, c, p) => { for (let i = -1; i <= 1; i++) { g.save(); g.rotate(i * 0.42); leafAt(g, i ? 10 : 14, i ? 3 : 4.4, i ? '#ff5e1e' : c); g.restore(); } g.save(); g.rotate(Math.PI); leafAt(g, 13, 3.4 + p, '#ff5e1e'); g.restore(); ball(g, 1, 0, 3.4 + p * 0.5, '#fff0a0', 0); },
  orin: (g, c, p) => { ball(g, 0, 0, 8.4 + p * 0.6, c, 1.7); g.beginPath(); g.arc(0, 0, 5.8, 0, TAU); ink(g, 1.4, shade(c, -0.4)); line(g, 1.6, '#fffbe0', () => { g.moveTo(-3.4, -3); g.quadraticCurveTo(-3.6, 1, 0, 1); g.quadraticCurveTo(3.6, 1, 3.4, -3); g.moveTo(0, 1); g.lineTo(0, 4); }, shade(c, -0.5)); },
  tinker7: (g, c, p) => { cog(g, 9 + p * 0.8, 7, c, 0.36); g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); ink(g, 1.4, WHITE); }
};
const SHOT_TURNS = { alchemist: 8, assassin: 16, summoner: 6, orin: 9, tinker7: 12, trapper: 5 };

// ---------- Muzzles: the weapon's tip is at 0,0 and the shot leaves towards +x ----------
const flash = (g, c, len, w, n = 7) => { g.save(); g.translate(len * 0.42, 0); g.scale(len / 13, w / 9); star(g, n, 13, 5); g.fillStyle = c; g.fill(); star(g, n, 8, 3.4, 0.3); g.fillStyle = '#fffbe2'; g.fill(); g.restore(); };
const MUZZLES = {
  marksman: (g, c, p) => { for (let i = 0; i <= 1 + p; i++) line(g, 1.7, i ? c : WHITE, () => g.arc(-5 + i * 4.4, 0, 7 + i * 1.6, -0.75, 0.75), shade(c, -0.55)); poly(g, [13 + p * 2, 0, 5, -2.4, 5, 2.4], WHITE, 0); },
  hedgehog: (g, c, p) => around(g, 7 + p * 2, () => poly(g, [15 + p, 0, 6, -1.7, 6, 1.7], c, 1)),
  artillery: (g, c, p) => { for (const [x, y, r] of [[4, -5, 5], [5, 5, 5.4], [12, -3, 4.4], [12, 4, 4], [-3, 0, 5]]) ball(g, x, y, r + p, '#cfc6c4', 0); flash(g, '#ff9d2e', 15 + p * 2, 9 + p, 8); poly(g, [9, 0, 2, -3, 2, 3], c, 0); },
  sniper: (g, c, p) => { poly(g, [22, 0, 2, -2.2 - p * 0.4, 2, 2.2 + p * 0.4], '#fffbe2', 0); both(d => poly(g, [1, d * (12 + p * 2), -1.6, 0, 4, 0], c, 0)); star(g, 4, 7 + p, 2.4, 0.785); g.fillStyle = c; g.fill(); star(g, 4, 4.4, 1.7); g.fillStyle = WHITE; g.fill(); },
  engineer: (g, c, p) => { for (const [x, y] of [[1, -6], [1, 6]]) ball(g, x, y, 3.6 + p * 0.5, '#e4e9ee', 0); star(g, 4, 11 + p, 3.6); g.fillStyle = c; g.fill(); star(g, 4, 6, 2); g.fillStyle = WHITE; g.fill(); },
  pyromancer: (g, c, p) => { for (const a of [-0.7, 0.7, 0]) { g.save(); g.rotate(a); leafAt(g, (a ? 11 : 16) + p * 1.4, 4, a ? c : '#ffb52e'); g.restore(); } ball(g, 2, 0, 3.4, '#fff6cf', 0); },
  tesla: (g, c, p) => around(g, 4 + p, () => jag(g, 14 + p, 1.7, c, shade(c, -0.6)), 0.3),
  gunboat: (g, c, p) => { g.beginPath(); g.ellipse(9, 0, 3.6 + p * 0.6, 9 + p, 0, 0, TAU); ink(g, 4.4, 'rgba(226,232,238,0.9)'); flash(g, '#ffb52e', 14 + p * 2, 6 + p, 6); poly(g, [8, 0, 1, -2, 1, 2], c, 0); },
  alchemist: (g, c, p) => { for (const [x, y, r] of [[3, 0, 4.6], [9, -4, 3.2], [11, 3, 2.6], [15, -1, 1.8]].slice(0, 3 + p)) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = alpha(c, 0.75); g.fill(); ink(g, 1.1, WHITE); } },
  pilot: (g, c, p) => { both(d => { g.save(); g.translate(0, d * 6); flash(g, c, 12 + p * 2, 4, 5); g.restore(); }); },
  ranger: (g, c, p) => { both(d => { for (let i = 0; i <= Math.min(1, p); i++) { g.save(); g.rotate(d * (0.5 + i * 0.5)); g.translate(3, 0); leafAt(g, 8 + p, 2.6, i ? shade(c, 0.4) : c); g.restore(); } }); poly(g, [17, 0, 2, -1.5, 2, 1.5], WHITE, 0); },
  trapper: (g, c, p) => { for (const [x, y, r] of [[2, -3, 3.8], [4, 3, 4], [-1, 0, 3.4]]) ball(g, x, y, r + p * 0.5, '#d8c9ae', 0); around(g, 5 + p, () => { g.beginPath(); g.moveTo(7, 0); g.lineTo(11 + p, 0); ink(g, 1.8, c); }, 0.3); },
  assassin: (g, c, p) => { g.save(); g.translate(-6, 0); crescent(g, 17 + p * 2, 7, c, -1, 1); crescent(g, 15 + p * 2, 3, WHITE, -0.7, 0.7); g.restore(); },
  medic: (g, c, p) => { for (const [x, y, r] of [[5, 0, 5.4], [12, -5, 3.2], [12, 5, 3.2]].slice(0, 1 + p)) { g.save(); g.translate(x, y); plusPath(g, r, r * 0.36); g.fillStyle = WHITE; g.fill(); ink(g, 1.4, shade(c, -0.35)); g.restore(); } },
  sunweaver: (g, c, p) => { around(g, 8 + p * 2, (i) => poly(g, [i % 2 ? 11 : 15 + p, 0, 6, -1.8, 6, 1.8], c, 0)); ball(g, 0, 0, 5, '#fff6cf', 0); },
  summoner: (g, c, p) => { g.beginPath(); g.arc(0, 0, 8 + p, 0, TAU); ink(g, 2, c); star(g, 5 + p, 7, 3); g.fillStyle = '#f2fffb'; g.fill(); },
  cryomancer: (g, c, p) => { for (const a of [-0.6, 0, 0.6]) { g.save(); g.rotate(a); poly(g, [14 + p, 0, 3, -2.2, 3, 2.2], a ? c : '#f2fdff', 0.9); g.restore(); } },
  vance: (g, c, p) => { for (let i = 0; i <= 1 + p; i++) line(g, 2.2, i % 2 ? '#ff6a5a' : c, () => { g.moveTo(1 + i * 4, -5 - i); g.lineTo(7 + i * 4, 0); g.lineTo(1 + i * 4, 5 + i); }); },
  lyra: (g, c, p) => around(g, 6, () => line(g, 1.5, i6(p), () => { g.moveTo(3, 0); g.lineTo(12 + p, 0); g.moveTo(8, 0); g.lineTo(11, -3); g.moveTo(8, 0); g.lineTo(11, 3); }, '#3f8fb8')),
  kaelith: (g, c, p) => { for (const a of [-0.9, 0.9, -0.45, 0.45, 0]) { g.save(); g.rotate(a); leafAt(g, 16 + p - Math.abs(a) * 6, 3.4, a ? '#ff5e1e' : c); g.restore(); } },
  orin: (g, c, p) => { g.beginPath(); g.arc(3, 0, 8 + p, 0, TAU); ink(g, 2.4, c); star(g, 6, 9, 3); g.fillStyle = '#fff6c8'; g.fill(); },
  tinker7: (g, c, p) => { for (const y of [-5, 0, 5].slice(0, 2 + p)) line(g, 1.6, c, () => { g.moveTo(1, y); g.lineTo(6, y); g.lineTo(6, y + 3); g.lineTo(13, y + 3); }, '#14524e'); },
  vespera: (g, c, p) => { g.save(); g.translate(-5, 0); crescent(g, 17 + p * 2, 8, '#3a2a66', -1.2, 1.2); crescent(g, 16 + p * 2, 3.4, c, -1, 1); g.restore(); },
  zephyr: (g, c, p) => { for (let i = 0; i <= 1 + p; i++) line(g, 1.8, i % 2 ? '#ffe14f' : c, () => { g.moveTo(-1, -6 + i * 4.6); g.quadraticCurveTo(9, -9 + i * 5, 12 + i * 2, -4 + i * 4); }, '#28507e'); }
};
const i6 = (p) => (p > 1 ? '#ffffff' : '#d8f6ff');

// ---------- Hits: centred, and each fits in 24 units ----------
/** `s` grows the picture a little with each stage, on top of the size it is drawn at. */
const HITS = {
  // Crossbow Cat: four bolts cross in an X
  marksman: (g, c, p) => { around(g, 4, () => poly(g, [4, 0, 19 + p, -2.6 - p * 0.7, 16, 0, 19 + p, 2.6 + p * 0.7], c, 1.6), 0.785); star(g, 4, 7 + p, 2.8); g.fillStyle = WHITE; g.fill(); if (p) around(g, 4, () => line(g, 1.7, shade(c, 0.45), () => { g.moveTo(11, -4); g.lineTo(15, 0); g.lineTo(11, 4); })); },
  // Needle Cat: needles stand in the shell, tips outwards
  hedgehog: (g, c, p) => { around(g, 6 + p * 2, (i) => { poly(g, [i % 2 ? 17 : 21, 0, 6, -2.3, 6, 2.3], c, 1.4); poly(g, [i % 2 ? 17 : 21, 0, 13, -1.1, 13, 1.1], '#5b3420', 0); }, 0.2); ball(g, 0, 0, 4 + p, WHITE, 0); },
  // Rocket Cat: petals of fire with rubble between
  artillery: (g, c, p) => { const n = 7 + p; around(g, n, (i) => { g.beginPath(); g.moveTo(4, -4); g.quadraticCurveTo(12, -8, i % 2 ? 17 : 22, -1.5); g.quadraticCurveTo(14, 1, 5, 5); g.closePath(); g.fillStyle = i % 2 ? c : '#ff8a2a'; g.fill(); ink(g, 1.4, i % 2 ? shade(c, -0.65) : '#8f3208'); }); star(g, 10, 12.5, 8, 0.3); g.fillStyle = '#ffc93a'; g.fill(); star(g, 9, 8, 5); g.fillStyle = '#fffbe0'; g.fill(); around(g, 4 + p, (i) => poly(g, [17, -2.6 - (i % 2), 21.5, -1, 20, 2.6, 16.5, 2], '#5d5560', 1), 0.62); },
  // Ice Cat: a full snowflake
  cryomancer: (g, c, p) => around(g, 6, () => line(g, 2 + p * 0.3, p > 1 ? WHITE : '#eefcff', () => { g.moveTo(0, 0); g.lineTo(18 + p, 0); g.moveTo(9, 0); g.lineTo(13, -5); g.moveTo(9, 0); g.lineTo(13, 5); if (p) { g.moveTo(14, 0); g.lineTo(17, -3.6); g.moveTo(14, 0); g.lineTo(17, 3.6); } }, shade(c, -0.42)), 0.26),
  // Sniper Cat: a gun sight closes on the spot
  sniper: (g, c, p) => { line(g, 2.2, c, () => g.arc(0, 0, 12, 0, TAU)); around(g, 4, () => line(g, 2.2, c, () => { g.moveTo(9, 0); g.lineTo(20 + p, 0); })); if (p) { g.beginPath(); g.arc(0, 0, 16.5, 0, TAU); g.setLineDash([5, 5.4]); ink(g, 1.8, WHITE); g.setLineDash([]); } star(g, 4, 6 + p, 1.9, 0.785); g.fillStyle = WHITE; g.fill(); },
  // Builder Cat: a hexagon nut and flying filings
  engineer: (g, c, p) => { around(g, 6 + p * 2, (i) => { g.beginPath(); g.moveTo(14, 0); g.lineTo(i % 2 ? 18 : 21.5, 0); g.lineCap = 'round'; ink(g, 3.4, DARK); ink(g, 1.7, '#fff0b0'); }, 0.26); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 11.5, Math.sin(a) * 11.5); } g.closePath(); g.moveTo(5, 0); g.arc(0, 0, 5, 0, TAU, true); g.fillStyle = c; g.fill(); ink(g, 1.8); },
  // Fire Cat: tongues of flame lick up
  pyromancer: (g, c, p) => { flame(g, -9, 3, 1.02, c); flame(g, 9, 3, 1.02, c); if (p) { flame(g, -15, 8, 0.7, shade(c, 0.2)); flame(g, 15, 8, 0.7, shade(c, 0.2)); } flame(g, 0, -2, 1.45 + p * 0.12, p > 1 ? c : '#ff7a22', p > 1 ? WHITE : '#fff0a0'); },
  // Storm Cat: forks of static around a tuft of fur
  tesla: (g, c, p) => { around(g, 5 + p, () => jag(g, 20 + p, 2.2, c, shade(c, -0.66)), 0.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ball(g, Math.cos(a) * 4, Math.sin(a) * 4, 3.4, '#fffdf2', 0); } ball(g, 0, 0, 4, WHITE, 0); },
  // Gunboat Cat: a crown of water
  gunboat: (g, c, p) => { g.beginPath(); g.ellipse(0, 11, 17 + p, 5.4, 0, 0, TAU); g.fillStyle = 'rgba(110,200,245,0.7)'; g.fill(); ink(g, 1.8, '#2f7fae'); both(d => { for (const [x, h, w] of [[17, 7, 3.6], [9, 15, 4.2]]) line(g, w, '#dff6ff', () => { g.moveTo(d * 3.6, 11); g.quadraticCurveTo(d * x * 0.42, 8 - h * 1.35, d * x, 8 - h); }, '#2f7fae'); }); line(g, 4.6, WHITE, () => { g.moveTo(0, 11); g.lineTo(0, -8 - p); }, '#2f7fae'); for (const [x, y, r] of [[0, -16, 3.6], [-14, -13, 2.7], [14, -13, 2.7], [-21, -4, 2], [21, -4, 2]].slice(0, 3 + p)) ball(g, x, y, r, '#bfeaff', 1.4); ball(g, 0, 10, 5 + p * 0.8, c, 1.4); },
  // Potion Cat: a splat that drips and bubbles
  alchemist: (g, c, p) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r = 11.5 + Math.sin(a * 5) * 3.8 + Math.sin(a * 3 + 1) * 1.6; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); ink(g, 2, shade(c, -0.68)); for (const [x, y, r] of [[-3, -3, 4], [5, 2, 2.8], [-1, 6, 2], [14, -11, 3.4], [-15, -9, 2.8], [12, 13, 2.4]].slice(0, 4 + p)) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = shade(c, 0.6); g.fill(); ink(g, 1.1, shade(c, -0.5)); } },
  // Captain Cat: chevrons of rank
  commander: (g, c, p) => { for (let i = 0; i <= 1 + Math.min(1, p); i++) line(g, 4.4, i % 2 ? '#fff3c4' : c, () => { g.moveTo(-13, 10 - i * 8.6); g.lineTo(0, 0 - i * 8.6); g.lineTo(13, 10 - i * 8.6); }); if (p > 1) { g.save(); g.translate(0, 14); star(g, 5, 6, 2.6, -Math.PI / 2); g.fillStyle = c; g.fill(); ink(g, 1.3); g.restore(); } },
  // Pilot Cat: bullet holes in a row, and spent shells
  pilot: (g, c, p) => { for (const x of [-12, 0, 12].slice(0, 3)) { g.save(); g.translate(x, x * 0.16); star(g, 6, 7.4 + p, 3); g.fillStyle = c; g.fill(); ink(g, 1.4); g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fillStyle = '#fffbe0'; g.fill(); g.restore(); } for (const [x, y, a] of [[-7, -11, -0.6], [9, -12, 0.5], [2, 13, 2.6]].slice(0, 1 + p)) { g.save(); g.translate(x, y); g.rotate(a); poly(g, [-4.5, -2, 3.5, -2, 5.5, 0, 3.5, 2, -4.5, 2], '#ffcf45', 1.2); g.restore(); } },
  // Archer Cat: a fan of leaves
  ranger: (g, c, p) => { both(d => { for (let i = 0; i <= 1 + Math.min(1, p); i++) { g.save(); g.scale(d, 1); g.rotate(-0.15 - i * 0.62); g.translate(4, 0); leafAt(g, 15 + p - i * 1.4, 4.6, i % 2 ? shade(c, 0.35) : c); g.restore(); } }); poly(g, [0, 17 + p, -4, 3, 0, 6, 4, 3], '#fff3d6', 1.5); star(g, 4, 5, 1.6, -0.8); g.fillStyle = WHITE; g.fill(); },
  // Trapper Cat: the jaws of a trap
  trapper: (g, c, p) => both(d => { g.beginPath(); g.moveTo(-18, d * 3); g.quadraticCurveTo(0, d * 24, 18, d * 3); g.lineCap = 'round'; ink(g, 7.4); ink(g, 4.6, c); const n = 5 + p; for (let i = 0; i < n; i++) { const x = -13 + 26 * i / (n - 1), y = d * (12 - x * x * 0.05); poly(g, [x - 3, y, x, y - d * 8.6, x + 3, y], '#f4f7fa', 1.2); } }),
  // Cat: three claws
  assassin: (g, c, p) => { const n = p > 1 ? 4 : 3; for (let i = 0; i < n; i++) { const m = i - (n - 1) / 2, L = 21 - Math.abs(m) * 3.4, w = 2.3 + p * 0.35; g.save(); g.rotate(0.62); g.translate(m * 9, m * 2); g.beginPath(); g.moveTo(2, -L); g.quadraticCurveTo(w + 1.4, 0, -2.4, L); g.quadraticCurveTo(-w + 0.6, 0, 2, -L); g.lineJoin = 'round'; ink(g, 3.4, '#231c30'); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(1.6, -L * 0.8); g.quadraticCurveTo(w * 0.7 + 0.8, 0, -1.4, L * 0.75); g.quadraticCurveTo(0.4, 0, 1.6, -L * 0.8); g.fillStyle = WHITE; g.fill(); g.restore(); } },
  // Medic Cat: a cross and a little heart
  medic: (g, c, p) => { for (const [x, y, a] of [[-11.5, -4, -0.5], [-4.4, -12, -0.15], [4.4, -12, 0.15], [11.5, -4, 0.5]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 4 + p * 0.3, 5.4 + p * 0.3, 0, 0, TAU); g.fillStyle = c; g.fill(); ink(g, 1.7); g.restore(); } g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(8, -3, 13, 5, 10, 11); g.bezierCurveTo(8, 15, 3, 12, 0, 12); g.bezierCurveTo(-3, 12, -8, 15, -10, 11); g.bezierCurveTo(-13, 5, -8, -3, 0, -3); g.closePath(); g.fillStyle = c; g.fill(); ink(g, 1.9); g.save(); g.translate(0, 5); plusPath(g, 5.4, 1.7); g.fillStyle = WHITE; g.fill(); g.restore(); for (const [x, y] of [[18, -14], [-18, -13]].slice(0, p)) { g.save(); g.translate(x, y); plusPath(g, 4.6, 1.5); g.fillStyle = WHITE; g.fill(); ink(g, 1.3, shade(c, -0.5)); g.restore(); } },
  // Hammer Cat: the ground breaks open
  warden: (g, c, p) => { around(g, 6 + p, (i) => line(g, 2.6, '#4a3a2c', () => { g.moveTo(3, 0); g.lineTo(9, i % 2 ? -2.6 : 2.4); g.lineTo(13, 0.6); g.lineTo(20 + p, i % 2 ? 2.6 : -2); }, c), 0.3); for (const [x, y, s] of [[-13, -11, 4.4], [12, -13, 3.8], [15, 9, 4.2], [-11, 13, 3.4]].slice(0, 2 + p)) { g.save(); g.translate(x, y); poly(g, [-s, s * 0.6, -s * 0.5, -s * 0.8, s * 0.7, -s * 0.6, s, s * 0.7], '#b9a58c', 1.3); g.restore(); } star(g, 7, 7, 3.6); g.fillStyle = '#fff3c4'; g.fill(); },
  // Sunbeam Cat: a small sun
  sunweaver: (g, c, p) => { around(g, 10 + p * 2, (i) => poly(g, [i % 2 ? 15 : 21, 0, 10, -2.7, 10, 2.7], i % 2 ? '#fff0a0' : c, 1.2)); g.beginPath(); g.arc(0, 0, 8.6, 0, TAU); g.fillStyle = alpha('#fff6cf', 0.95); g.fill(); ink(g, 2.2, c); },
  // Wizard Cat: a drawn spell
  summoner: (g, c, p) => { line(g, 2, c, () => g.arc(0, 0, 17, 0, TAU)); line(g, 1.9, '#f2fffb', () => { const n = p > 1 ? 8 : p ? 7 : 3, skip = p > 1 ? 3 : p ? 2 : 1; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i * skip / n * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 14, Math.sin(a) * 14); } }, shade(c, -0.55)); ball(g, 0, 0, 3.6 + p * 0.6, c, 1.2); if (p) around(g, 4, () => ball(g, 21, 0, 2 + p * 0.4, c, 1.1), 0.785); },
  // Clock Cat: a clock face
  chronomancer: (g, c, p) => { g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fillStyle = alpha(c, 0.32); g.fill(); line(g, 2.4, c, () => g.arc(0, 0, 16, 0, TAU)); around(g, p ? 12 : 4, (i) => { g.beginPath(); g.moveTo(p && i % 3 ? 12.6 : 10.6, 0); g.lineTo(13.4, 0); ink(g, 2, WHITE); }); line(g, 2.2, WHITE, () => { g.moveTo(0, -10.5); g.lineTo(0, 0); g.lineTo(6.6, 3.4); }, shade(c, -0.6)); if (p > 1) around(g, 4, () => poly(g, [23, 0, 19, -3, 19, 3], c, 1)); },
  // Banker Cat: money
  refinery: (g, c, p) => { ball(g, 0, 0, 14 + p, c, 2); g.beginPath(); g.arc(0, 0, 10, 0, TAU); ink(g, 1.8, shade(c, -0.4)); star(g, 5, 7, 3, -Math.PI / 2); g.fillStyle = '#fffbe0'; g.fill(); },
  // Heroes
  vance: (g, c, p) => { for (let i = p; i >= 0; i--) both(d => { g.save(); g.scale(d, 1); g.translate(0, i * 5.4 - p * 1.6); g.beginPath(); g.moveTo(0, 16); g.lineTo(18, 3); g.lineTo(18, -3.6); g.lineTo(0, 9); g.closePath(); g.fillStyle = i % 2 ? '#fff3c4' : '#c4343c'; g.fill(); ink(g, 1.6); g.restore(); }); g.save(); g.translate(0, -7); star(g, 5, 13 + p, 5.6, -Math.PI / 2); g.fillStyle = c; g.fill(); ink(g, 1.8); star(g, 5, 7.4, 3.3, -Math.PI / 2); g.fillStyle = '#fff8d8'; g.fill(); g.restore(); },
  lyra: (g, c, p) => { if (p > 1) { g.beginPath(); g.ellipse(0, 12, 21, 6, 0, 0, TAU); g.fillStyle = 'rgba(225,248,255,0.85)'; g.fill(); ink(g, 1.6, '#4f9fc4'); } const row = [[-15, 14, -0.8], [15, 14, 0.8], [-9, 20, -0.42], [9, 20, 0.42], [0, 27, 0]].slice(p ? 0 : 2); for (const [x, h, a] of row) { g.save(); g.translate(x * 0.62, 12); g.rotate(a); const w = 4.2 + p * 0.4; poly(g, [-w, 0, -w, -h * 0.68, 0, -h, w, -h * 0.68, w, 0, 0, 3], '#a9e6fb', 1.6); poly(g, [-w, -1, -w, -h * 0.68, 0, -h, 0, 0], WHITE, 0); g.restore(); } if (p > 1) for (const [x, y] of [[-17, -9], [17, -9]]) { g.save(); g.translate(x, y); star(g, 4, 5.4, 1.6); g.fillStyle = WHITE; g.fill(); g.restore(); } },
  kaelith: (g, c, p) => { const n = 2 + p; both(d => { g.save(); g.scale(d, 1); for (let i = 0; i < n; i++) { g.save(); g.translate(2, 7); g.rotate(-1.25 + i * (1.35 / n)); leafAt(g, 19 + p * 1.6 - i * 1.6, 5, ['#ffe27a', c, '#ff5e1e', '#d8321a'][i]); g.restore(); } g.restore(); }); flame(g, 0, 2, 1.05 + p * 0.16, '#ff5e1e', '#fff6cf'); },
  orin: (g, c, p) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5236; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 12, Math.sin(a) * 12); } g.closePath(); g.fillStyle = c; g.fill(); ink(g, 2); both(d => { g.beginPath(); g.moveTo(d * 9, -5); g.quadraticCurveTo(d * 22, -6, d * 18, -19 - p); g.quadraticCurveTo(d * 13, -11, d * 6, -11); g.closePath(); g.fillStyle = '#fff6df'; g.fill(); ink(g, 1.8); }); star(g, 4, 7 + p, 2.4); g.fillStyle = '#fffbe0'; g.fill(); if (p) for (let i = 0; i < 3 + p * 2; i++) { const a = 0.35 + i / (2 + p * 2) * 2.44; line(g, 2, p > 1 ? '#fff0a0' : c, () => { g.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); g.lineTo(Math.cos(a) * (18 + p * 1.6), Math.sin(a) * (18 + p * 1.6)); }); } },
  tinker7: (g, c, p) => { if (p) { g.save(); g.translate(14, -13); cog(g, 7, 6, '#ffcf3f', 0.4); g.restore(); } if (p > 1) { g.save(); g.translate(-15, 12); cog(g, 8, 6, WHITE, 0.4); g.restore(); } cog(g, 13 + p, 8, c, 0.5); for (const a of [0.4, 2.2, 3.7, 5.3].slice(0, 2 + p)) { g.save(); g.rotate(a); line(g, 1.8, '#eafffb', () => { g.moveTo(15, 0); g.lineTo(18, 0); g.lineTo(18, 4); g.lineTo(22, 4); }, '#14524e'); g.restore(); } g.beginPath(); g.arc(0, 0, 4 + p * 0.6, 0, TAU); g.fillStyle = WHITE; g.fill(); },
  vespera: (g, c, p) => { for (let i = p; i > 0; i--) { g.save(); g.translate(-5 - i * 6, 3 + i * 3); g.rotate(-0.5); crescent(g, 17, 8, '#2a1d52', -1.5, 1.5); crescent(g, 16, 4, i > 1 ? '#b98aff' : '#8f7af0', -1.2, 1.2); g.restore(); } g.save(); g.translate(p * 3, -p); g.rotate(-0.5); crescent(g, 20, 13, '#2a1d52', -1.7, 1.7); crescent(g, 19, 7, c, -1.45, 1.45); crescent(g, 18.4, 2.8, WHITE, -1, 1); g.restore(); for (const [x, y] of [[17, -14], [-17, 16]].slice(0, p)) { g.save(); g.translate(x, y); star(g, 4, 6, 1.7); g.fillStyle = WHITE; g.fill(); g.restore(); } },
  zephyr: (g, c, p) => { around(g, 3 + p, () => line(g, 2.8, c, () => { g.moveTo(5, 0); g.quadraticCurveTo(18, 1, 17, 11); g.quadraticCurveTo(15, 16, 10, 13); }, '#28507e')); g.save(); const s = 0.9 + p * 0.14; g.scale(s, s); poly(g, [3, -15, -7, 2, -1, 2, -4, 15, 8, -3, 1.6, -3, 7, -15], '#ffe14f', 1.7); if (p) poly(g, [2.6, -11, -3.6, 0.4, 1, 0.4, 5, -11], '#fffbe0', 0); g.restore(); },
  malakor: (g, c, p) => { line(g, 2, c, () => g.arc(0, 0, 19, 0.5, 2.64)); line(g, 2, c, () => g.arc(0, 0, 19, 3.64, 5.78)); poly(g, [-9, -13, 9, -13, 2, 0, 9, 13, -9, 13, -2, 0], '#f3ecff', 1.7); poly(g, [-5, -7, 5, -7, 0, -1], c, 0); poly(g, [-6.6, 11.4, 6.6, 11.4, 0, 4.6], c, 0); both(d => slab(g, -11, d * 14.4 - 2, 22, 4, 1.4, p > 1 ? '#ffcf4a' : '#8a5bd0', 1.4)); if (p) both(d => line(g, 2.6, p > 1 ? '#ffe9a0' : WHITE, () => { g.moveTo(d * 17, -5); g.lineTo(d * 22, 0); g.lineTo(d * 17, 5); }, '#4a2f86')); },
};

/** How a hit mark moves: life in seconds, size at the start and end, turn, rise, whether it lies along the shot (2: only mirrored by it), and a size for each stage where the usual one hides too much or too little. */
const MOTION = {
  _: { life: 0.26, from: 0.55, to: 1.08 },
  marksman: { life: 0.24, from: 1.5, to: 0.92 }, sniper: { life: 0.36, from: 1.75, to: 0.95, size: [1.55, 1.35, 1.15] }, trapper: { life: 0.3, from: 1, to: 0.96, bite: 1 }, assassin: { life: 0.28, from: 0.75, to: 1.08, size: [1.5, 1.3, 1.15], wipe: 1, along: 2 },
  engineer: { life: 0.26, from: 0.6, to: 1.05, spin: 5 }, tinker7: { life: 0.3, from: 0.6, to: 1.08, spin: 4 }, pyromancer: { life: 0.3, from: 0.5, to: 1.1, rise: 9 }, kaelith: { life: 0.32, from: 0.5, to: 1.15, rise: 7 },
  gunboat: { life: 0.3, from: 0.6, to: 1.08, grow: 1 }, lyra: { life: 0.36, from: 0.6, to: 1, grow: 1 }, medic: { life: 0.34, from: 0.55, to: 1, rise: 11 }, cryomancer: { life: 0.32, from: 0.5, to: 1.06, spin: 1.6 },
  summoner: { life: 0.34, from: 0.6, to: 1.04, spin: -3.4 }, chronomancer: { life: 0.34, from: 0.7, to: 1.02 }, malakor: { life: 0.36, from: 0.7, to: 1.04 }, zephyr: { life: 0.3, from: 0.6, to: 1.08, spin: 0 }, vespera: { life: 0.28, from: 0.7, to: 1.12, wipe: 1, along: 1 },
  pilot: { life: 0.22, from: 0.7, to: 1.02, along: 1 }, sunweaver: { life: 0.26, from: 0.6, to: 1.06, spin: 1.2 }, ranger: { life: 0.28, from: 0.55, to: 1.06 }, vance: { life: 0.26, size: [0.95, 0.85, 0.72], from: 1.4, to: 0.95 }, orin: { life: 0.3, from: 0.6, to: 1.05 }
};
export const motionOf = (id) => MOTION[id] || MOTION._;

export function shotPicture(s, kind = s.id) {
  const paint = SHOTS[kind];
  return paint ? sprite(`shot:${kind}:${s.p}:${s.c}`, 16, (g) => paint(g, s.c, s.p)) : null;
}
export const shotTurns = (kind) => SHOT_TURNS[kind] || 0;
export function muzzlePicture(s) {
  const paint = MUZZLES[s.id];
  return paint ? sprite(`muz:${s.id}:${s.p}:${s.c}`, 24, (g) => { g.lineJoin = 'round'; paint(g, s.c, s.p); }) : null;
}
export function hitPicture(s) {
  const paint = HITS[s.id];
  return paint ? sprite(`hit:${s.id}:${s.p}:${s.c}`, 26, (g) => { g.lineJoin = 'round'; paint(g, s.c, s.p); }) : null;
}
/** Worn behind every hit of an ascended tower. */
export const crownPicture = () => sprite('hit:crown', 26, (g) => { star(g, 12, 25, 19.5); g.fillStyle = 'rgba(255,214,90,0.9)'; g.fill(); g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.globalCompositeOperation = 'destination-out'; g.fill(); });

// ---------- How a shell breaks, by what it is made of ----------
const POPS = {
  soft: (g, c) => { around(g, 7, () => { g.beginPath(); g.moveTo(8, -3); g.quadraticCurveTo(15, -5, 20, -1.6); g.quadraticCurveTo(15, 1, 8, 3); g.closePath(); g.fillStyle = c; g.fill(); ink(g, 1.3, shade(c, -0.6)); }); star(g, 7, 10, 5, 0.4); g.fillStyle = WHITE; g.fill(); },
  ceramic: (g, c) => { around(g, 6, (i) => poly(g, [7, -4, 13, -6 - (i % 2), 20, -1, 15, 5, 8, 3], i % 2 ? shade(c, 0.3) : c, 1.6)); star(g, 6, 8, 3.4); g.fillStyle = '#fff4dc'; g.fill(); },
  armored: (g, c) => { around(g, 4, () => { g.beginPath(); g.moveTo(8, -7); g.lineTo(18, -9); g.quadraticCurveTo(22, 0, 18, 9); g.lineTo(8, 7); g.closePath(); g.fillStyle = c; g.fill(); ink(g, 1.8); ball(g, 14, 0, 2.1, STEEL, 1); }, 0.785); star(g, 4, 11, 2.6); g.fillStyle = '#fff0b0'; g.fill(); },
  shield: (g, c) => { around(g, 6, () => { g.save(); g.translate(14, 0); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 6, Math.sin(a) * 6); } g.closePath(); g.fillStyle = 'rgba(140,225,255,0.4)'; g.fill(); ink(g, 1.9, '#c6f3ff'); g.restore(); }); star(g, 6, 7, 3); g.fillStyle = WHITE; g.fill(); },
  spore: (g, c) => { for (const [x, y, r] of [[-9, 3, 8], [8, 4, 8.4], [0, -7, 9], [0, 7, 7]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = alpha(c, 0.55); g.fill(); } around(g, 8, (i) => ball(g, i % 2 ? 16 : 20, 0, 2.3, shade(c, 0.45), 1)); },
  cryo: (g) => { around(g, 8, (i) => { poly(g, [i % 2 ? 16 : 22, 0, 8, -3.4, 5, 0, 8, 3.4], '#a8ecff', 1.4); poly(g, [i % 2 ? 16 : 22, 0, 8, -3.4, 5, 0], WHITE, 0); }); }
};
export function popPicture(mat, color) {
  const kind = POPS[mat] ? mat : 'soft';
  return sprite(`pop:${kind}:${kind === 'cryo' || kind === 'shield' ? '' : color}`, 24, (g) => { g.lineJoin = 'round'; POPS[kind](g, color); });
}
