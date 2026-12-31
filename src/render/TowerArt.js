// Puts the animals together: which animal stands for which tower, what it wears on each path, and how it moves.
// A unit is a few cached pictures (stand, back, tail, body, weapon, head). It never tips over: it mirrors to face
// its target, and only the weapon turns.

import { sprite, cutout, blit, star, glow, ink, shade, gem, OUTLINE } from './SpriteKit.js';
import { FACES, TAILS, drawBody, drawLids, E, R, starPath, paint, mark, line, cord, both, CREAM, WHITE, GOLD, STEEL, DARK, ORANGE } from './AnimalArt.js';
import { muzzlePicture } from './AttackArt.js';
import { HATS, BACKS, GUNS, TIPS, dress } from './AnimalGear.js';

const WOOD = '#b07a45', TAU = Math.PI * 2;

/**
 * face     the animal (AnimalArt)
 * suits    cloth of each path, worn from tier 3 (belts and flags before that)
 * trim     second colour
 * base     hat before any path is chosen, or null
 * hats     per path: [tier 3 and 4, tier 5]
 * backs    per path: what it carries on its back, small at tier 3, large at tier 5
 * hold     'aim' turns the weapon to the target, 'lift' raises it with each pulse, 'swing' brings it down
 */
const CAST = {
  marksman:     { face: 'fox', suits: ['#2f6fd0', '#7a3fc0', '#1f8f6a'], trim: '#ffd34d', base: 'feather', hats: [['goggles', 'helmet'], ['kabuto', 'crown'], ['ranger', 'hood']], backs: ['quiver', 'goldwings', 'cape'], hold: 'aim' },
  hedgehog:     { face: 'hedgehog', suits: ['#d8452f', '#e07a1c', '#2f8fc9'], trim: '#ffe27a', base: null, hats: [['band', 'kabuto'], ['firecrown', 'firecrown'], ['goggles', 'icecrown']], backs: ['blades', 'flamewings', 'icewings'], quills: ['#c9302a', '#ff7a22', '#4fb7ea'], hold: 'aim' },
  artillery:    { face: 'bear', suits: ['#4f7a3a', '#3a5f9a', '#c4432c'], trim: '#ffb52e', base: 'band', hats: [['beret', 'captain'], ['helmet', 'helmet'], ['goggles', 'firecrown']], backs: ['rockets', 'metalwings', 'tanks'], hold: 'aim' },
  cryomancer:   { face: 'penguin', suits: ['#3a86d8', '#6a7fe0', '#1fa6b8'], trim: '#e8fbff', base: null, hats: [['viking', 'icecrown'], ['hood', 'halo'], ['helmet', 'kabuto']], backs: ['icewings', 'cape', 'metalwings'], hold: 'lift' },
  engineer:     { face: 'beaver', suits: ['#d9822b', '#2f8f9c', '#8a5bb8'], trim: '#ffe14f', base: 'hardhat', hats: [['hardhat', 'dish'], ['goggles', 'coil'], ['helmet', 'helmet']], backs: ['gear', 'coils', 'metalwings'], hold: 'aim' },
  alchemist:    { face: 'frog', suits: ['#d8488a', '#7a3fc0', '#d99a1c'], trim: '#c8ff6e', base: null, hats: [['band', 'halo'], ['goggles', 'horns'], ['tophat', 'crown']], backs: ['potions', 'batwings', 'coins'], hold: 'aim' },
  commander:    { face: 'lion', suits: ['#d8363c', '#1f8f9c', '#e09a1c'], trim: '#ffe27a', base: 'captain', hats: [['plume', 'plume'], ['headset', 'dish'], ['tophat', 'crown']], backs: ['banners', 'metalwings', 'coins'], hold: 'lift' },
  sniper:       { face: 'owl', suits: ['#3a5f9a', '#c9a21c', '#5a7a3a'], trim: '#ff6156', base: 'beret', hats: [['helmet', 'dish'], ['headset', 'captain'], ['band', 'helmet']], backs: ['metalwings', 'pack', 'blades'], hold: 'aim' },
  pyromancer:   { face: 'lizard', suits: ['#a82a1c', '#e09a1c', '#6b4a55'], trim: '#ffd34d', base: null, hats: [['goggles', 'firecrown'], ['sunrays', 'sunrays'], ['helmet', 'horns']], backs: ['flamewings', 'sunburst', 'rocks'], hold: 'aim' },
  tesla:        { face: 'sheep', suits: ['#e0b01c', '#2f8fc9', '#c84fb0'], trim: '#ffe14f', base: null, hats: [['coil', 'crown'], ['dish', 'coil'], ['goggles', 'halo']], backs: ['coils', 'coils', 'coils'], wool: ['#fff2a8', '#bfefff', '#ffcdf2'], hold: 'aim' },
  refinery:     { face: 'pig', suits: ['#c4432c', '#2f7a5a', '#4f6fc0'], trim: '#ffcf3f', base: 'eyeshade', hats: [['hardhat', 'crown'], ['tophat', 'tophat'], ['beret', 'captain']], backs: ['coins', 'coins', 'banners'], hold: 'mint' },
  assassin:     { face: 'cat', suits: ['#c23a55', '#5a3fb0', '#1f7a7a'], trim: '#ffd34d', base: 'band', hats: [['band', 'kabuto'], ['hood', 'hood'], ['tophat', 'crown']], backs: ['blades', 'batwings', 'cape'], hold: 'aim' },
  medic:        { face: 'dog', suits: ['#e05560', '#1fa89a', '#8a5bd0'], trim: '#ffffff', base: 'medic', hats: [['medic', 'halo'], ['headset', 'coil'], ['hood', 'sunrays']], backs: ['shieldback', 'tanks', 'goldwings'], hold: 'aim' },
  summoner:     { face: 'rabbit', suits: ['#5a7a4a', '#d0482c', '#5a3fc0'], trim: '#5cf2dc', base: 'wizard', hats: [['wizard', 'wizard'], ['wizard', 'firecrown'], ['wizard', 'wizard']], backs: ['rocks', 'flamewings', 'portal'], hold: 'lift' },
  ranger:       { face: 'deer', suits: ['#2f7fc0', '#3f8f3a', '#d9822b'], trim: '#ffe27a', base: null, hats: [['band', 'crown'], ['leaf', 'leaf'], ['band', 'sunrays']], backs: ['feathers', 'leafwings', 'quiver'], hold: 'aim' },
  trapper:      { face: 'badger', suits: ['#c4432c', '#5a7a8a', '#d99a1c'], trim: '#ffb52e', base: 'ranger', hats: [['hardhat', 'horns'], ['ranger', 'viking'], ['tophat', 'crown']], backs: ['tanks', 'jaws', 'sacks'], hold: 'lift' },
  chronomancer: { face: 'tortoise', suits: ['#1f8f8a', '#d9a01c', '#5a3fa0'], trim: '#75f2e6', base: null, hats: [['tophat', 'hourglass'], ['goggles', 'crown'], ['hood', 'horns']], backs: ['clock', 'metalwings', 'clock'], always: 'clock', hold: 'lift' },
  sunweaver:    { face: 'rooster', suits: ['#e8762a', '#d85a9a', '#1f9a8a'], trim: '#fff099', base: null, hats: [['goggles', 'crown'], ['halo', 'halo'], ['band', 'sunrays']], backs: ['sunburst', 'goldwings', 'feathers'], hold: 'aim' },
  warden:       { face: 'rhino', suits: ['#c4632c', '#3a62b0', '#7a4fc0'], trim: '#ffcf3f', base: null, hats: [['helmet', 'viking'], ['plume', 'plume'], ['goggles', 'horns']], backs: ['rocks', 'shieldback', 'gear'], hold: 'swing' },
  gunboat:      { face: 'otter', suits: ['#c4432c', '#3a5f9a', '#1f8f7a'], trim: '#ffcf3f', base: 'sailor', hats: [['band', 'horns'], ['captain', 'captain'], ['tophat', 'crown']], backs: ['sails', 'sails', 'sails'], hold: 'boat' },
  pilot:        { face: 'goose', suits: ['#d8452f', '#3a6fc0', '#4f8a3a'], trim: '#ffd34d', base: 'goggles', hats: [['goggles', 'goggles'], ['goggles', 'helmet'], ['goggles', 'captain']], backs: ['cape', 'cape', 'cape'], hold: 'plane' },
  // Heroes borrow a weapon and grow along one path
  vance:   { face: 'wolf', suits: ['#c4343c'], trim: '#ffcf3f', hero: [null, 'beret', 'beret', 'captain', 'captain', 'plume'], back: 'cape', gun: 'marksman', path: 0, hold: 'aim' },
  lyra:    { face: 'leopard', suits: ['', '', '#2f86c9'], trim: '#dff8ff', hero: [null, null, 'band', 'icecrown', 'icecrown', 'icecrown'], back: 'icewings', gun: 'cryomancer', path: 2, hold: 'aim' },
  kaelith: { face: 'firebird', suits: ['', '#b8321c'], trim: '#ffd34d', hero: [null, null, null, null, null, null], back: 'flamewings', gun: 'pyromancer', path: 1, hold: 'aim' },
  orin:    { face: 'bull', suits: ['#c08a1c'], trim: '#fff0a0', hero: [null, null, 'helmet', 'helmet', 'crown', 'crown'], back: 'shieldback', gun: 'warden', path: 0, hold: 'swing' },
  tinker7: { face: 'armadillo', suits: ['#3a7f9a'], trim: '#5ff5e6', hero: [null, null, 'coil', 'coil', 'coil', 'coil'], back: 'carapace', always: 'carapace', gun: 'engineer', path: 0, hold: 'aim' },
  vespera: { face: 'bat', suits: ['', '#1f6e78'], trim: '#56f0d8', hero: [null, null, 'band', 'band', 'horns', 'horns'], back: 'batwings', always: 'batwings', gun: 'assassin', path: 1, hold: 'aim' },
  zephyr:  { face: 'eagle', suits: ['#3a6fd0'], trim: '#ffe14f', hero: [null, null, 'band', 'goggles', 'crown', 'crown'], back: 'feathers', always: 'feathers', gun: 'ranger', path: 0, hold: 'aim' },
  malakor: { face: 'elephant', suits: ['', '', '#6a3fc0'], trim: '#7cf5e6', hero: [null, null, 'band', 'tophat', 'hourglass', 'hourglass'], back: 'clock', gun: 'chronomancer', path: 2, hold: 'lift' }
};
const FALLBACK = CAST.marksman;

/** The path with the most tiers, and the runner-up (or -1). */
function rankPaths(t) {
  let a = 0;
  for (let i = 1; i < 3; i++) if (t[i] > t[a]) a = i;
  let b = -1;
  for (let i = 0; i < 3; i++) if (i !== a && t[i] > 0 && (b < 0 || t[i] > t[b])) b = i;
  return [a, b];
}

// ---------- The stand: grass, then stone, steel, gold ----------
function paintStand(g, top, path, asc, isHero, accent, suit) {
  g.fillStyle = 'rgba(12,20,28,0.3)'; g.beginPath(); g.ellipse(1.5, 3, 19, 8.5, 0, 0, TAU); g.fill();
  if (!top && !isHero && !asc) { paint(g, E(0, 0.5, 15, 6.5), '#c79a63', 1.6); mark(g, E(0, -0.5, 10.5, 4), '#b3854f'); return; }
  const side = asc ? '#a86a10' : top >= 5 ? '#b57a17' : top >= 3 ? '#33465c' : isHero ? '#5d2436' : '#5b6675', face = asc ? '#ffe287' : top >= 5 ? '#ffc93f' : top >= 3 ? '#7f9cba' : isHero ? '#a8485c' : '#b3bdc9';
  const big = top >= 5 || asc ? 1.16 : top >= 3 ? 1.08 : 1, drop = top >= 3 || asc ? 4.5 : 3;
  const shape = (y) => { if (top >= 3 && top < 5 && !asc) { const p = new Path2D(), n = 8, r = 1.03; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.PI / n; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 16.5 * big * r, y + Math.sin(a) * 7.5 * big * r); } p.closePath(); return p; } return E(0, y, 16 * big, 7.2 * big); };
  paint(g, shape(drop), side, 1.8, 0); paint(g, R(-16 * big, 0, 32 * big, drop, 0), side, 0, 0); line(g, `M${-16.2 * big},0 L${-16.2 * big},${drop} M${16.2 * big},0 L${16.2 * big},${drop}`, OUTLINE, 1.8);
  if (top >= 5 || asc) for (const s of [-1, 1]) paint(g, E(s * 16.3 * big, drop, 3), asc ? '#5cf2dc' : suit, 1.3);
  paint(g, shape(0), face, 1.8); line(g, E(0, 0, 11.5 * big, 4.6 * big), isHero ? accent : suit || accent, 1.9);
  // One stud per tier along the front, in the colour of the main path
  if (!isHero) for (let i = 0; i < Math.min(5, top); i++) { const a = Math.PI / 2 - (i - (Math.min(5, top) - 1) / 2) * 0.42; paint(g, E(Math.cos(a) * 16 * big, Math.sin(a) * 7 * big + drop * 0.5, 2.2), i === 4 ? WHITE : ['#ff8a4c', '#59d8ff', '#a6ee5c'][path], 1.1, 0); }
}

// ---------- Rigs that are more than an animal on a stand ----------
function paintCoil(g, c) {
  // The storm sheep sits on this
  paint(g, 'M-13,15 L-10,8 L10,8 L13,15 Q0,19 -13,15Z', DARK);
  for (let i = 0; i < 2 + (c.top >= 3 ? 1 : 0); i++) paint(g, E(0, 13.5 - i * 3.4, 12.5 - i * 0.7, 3.8), i % 2 ? '#d9702a' : '#f7a14e', 1.4);
}
function paintMint(g, c) {
  // Coin press in front of the banker
  const { t, top } = c, w = 13 + top * 0.7;
  if (t[1] >= 3) { paint(g, R(-w, 1, w * 2, 16, 3), '#5d7f9f'); paint(g, E(0, 9, 5.8), STEEL, 1.5); line(g, 'M0,4.5 L0,13.5 M-4.5,9 L4.500,9', DARK, 1.8); paint(g, E(0, 9, 2), GOLD, 1.1); }
  else if (t[2] >= 3) { paint(g, R(-w, 5, w * 2, 12, 2), WOOD); paint(g, `M${-w - 2},5 L${-w + 1},-1 L${w - 1},-1 L${w + 2},5Z`, c.suit); for (let i = 0; i < 4; i++) mark(g, `M${-w + 2 + i * w * 0.5},-0.2 l${w * 0.24},0 l0.800,4.5 l${-w * 0.27},0Z`, CREAM); }
  else { paint(g, R(-w, 6, w * 2, 11, 3), t[0] >= 3 ? c.suit : '#8f5a3a'); paint(g, R(-w + 2.5, 9, w * 2 - 5, 5, 1.5), '#3a2417', 1.2); mark(g, R(-w + 4, 10, w * 2 - 8, 3, 1), t[0] >= 1 ? '#ff9d2e' : '#7a4a2a'); if (t[0] >= 2) both(g, () => { paint(g, R(-w - 3, -6, 6, 14, 1.5), '#8f5a3a', 1.5); paint(g, R(-w - 4, -8, 8, 3.5, 1), DARK, 1.3); }); }
  const n = 2 + top; for (let i = 0; i < n; i++) paint(g, E(-8 + (i % 4) * 5.3, 16.5 - Math.floor(i / 4) * 2.6, 3.6, 1.9), GOLD, 1.1);
}
function paintHull(g, c) {
  const { t, top, suit } = c, L = 21 + top * 1.3, hull = top >= 5 ? shade(suit, -0.1) : top >= 3 ? suit : '#a86a3a';
  g.fillStyle = 'rgba(10,40,70,0.35)'; g.beginPath(); g.ellipse(0, 15, L + 3, 6, 0, 0, TAU); g.fill();
  if (t[1] >= 3) { paint(g, R(-L + 3, -4, 9, 12, 1.5), STEEL); paint(g, R(-L + 4.5, -11, 5, 8, 1), suit, 1.4); mark(g, R(-L + 4.5, -9, 5, 2, 0), WHITE); }
  paint(g, `M${-L},2 L${L + 4},0 Q${L},14 ${L - 7},16 L${-L + 5},16 Q${-L - 1},11 ${-L},2Z`, hull);
  line(g, `M${-L + 0.5},6 Q0,8 ${L + 0.5},4.5`, top >= 5 ? GOLD : c.trim, 2.5);
  paint(g, `M${-L - 1.5},3.5 L${-L - 1},0 L${L + 6},-2.5 L${L + 5},1.500Z`, top >= 3 ? CREAM : WOOD, 1.5);
  for (let i = 0; i < 1 + Math.min(3, Math.floor(top / 1.5)); i++) { const x = -8 + i * 7; paint(g, E(x, 10.5, 2.4), DARK, 1.3); mark(g, E(x, 10.5, 1.1), top >= 4 ? '#ffd34d' : '#9adcf5'); }
  if (t[2] >= 3) paint(g, `M${L + 3},-1 L${L + 10},-6 L${L + 6},3Z`, GOLD, 1.4); if (top >= 5) paint(g, starPath(5, 4.5, 2, L - 4, 8), GOLD, 1.2);
}
function paintCannon(g, c) {
  const [a, b, d] = c.t, n = a >= 4 ? 3 : a >= 2 ? 2 : 1, w = 7 + b * 0.9, L = 17 + b * 1.7;
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * w * 0.95; paint(g, E(-3, y, w * 0.62), DARK, 1.5); paint(g, `M-4,${y - w * 0.58} L${L},${y - w * 0.42} L${L},${y + w * 0.42} L-4,${y + w * 0.58}Z`, b >= 5 ? '#e9edf5' : d >= 3 ? '#c4632c' : '#56627a'); paint(g, R(L - 2, y - w * 0.56, 4, w * 1.12, 1.2), c.top >= 5 ? GOLD : DARK, 1.4); }
  if (d >= 1) paint(g, R(0, -w * n * 0.5 - 3, 8, 3.3, 1.3), c.trim, 1.2);
}
function paintRunway(g, c) {
  const { top, t } = c;
  g.fillStyle = 'rgba(12,20,28,0.28)'; g.beginPath(); g.ellipse(1, 13, 24, 9.5, 0, 0, TAU); g.fill();
  paint(g, 'M-21,8 L15,4 L23,14 L-14,20Z', top >= 5 ? '#4a5a78' : top >= 3 ? '#707c8c' : '#8a8f96', 1.7); line(g, 'M-14,13.3 L-8,12.6 M-3,12 L3,11.3 M8,10.8 L14,10', top >= 5 ? GOLD : WHITE, 2);
  for (let i = 0; i < Math.min(5, top); i++) paint(g, E(-13 + i * 6.5, 19 - i * 0.9, 1.9), i === 4 ? WHITE : ['#ff8a4c', '#59d8ff', '#a6ee5c'][c.path], 1, 0);
  // Hut and windsock
  if (top >= 3) { paint(g, 'M-22,8 L-22,-5 Q-15,-13 -8,-5 L-8,6Z', c.suit); paint(g, 'M-19,8 L-19,-1 Q-15,-5 -11,-1 L-11,7Z', '#2b3546', 1.3, 0); if (top >= 5) paint(g, starPath(5, 4, 1.7, -15, -9), GOLD, 1.2); }
  else { paint(g, R(-20, -2, 11, 9, 1), WOOD, 1.5); paint(g, 'M-22,-1 L-14.5,-8 L-7,-1Z', '#c4432c', 1.5); mark(g, R(-16.5, 2, 4, 5, 0.5), '#3a2417'); }
  cord(g, 'M16,5 L16,-12', STEEL, 1.5); paint(g, `M16,-12 L25,-10.5 L25,-7 L16,-6Z`, ORANGE, 1.3); mark(g, 'M19,-11.3 L21.500,-10.9 L21.500,-6.7 L19,-6.300Z', WHITE); if (t[1] >= 3) { cord(g, 'M9,3 L9,-6', STEEL, 1.5); paint(g, 'M3,-13 Q7,-4 15,-7 Q9,-8 3,-13Z', STEEL, 1.3); }
}
/** The plane from above, nose towards +x. The goose's head is added upright on top. */
function paintPlane(g, c) {
  const { t, top, suit } = c, [a, b, d] = t, span = 21 + top * 1.3, skin = top >= 5 ? shade(suit, 0.05) : top >= 1 ? suit : '#e2b24a', wingC = top >= 5 ? GOLD : top >= 3 ? CREAM : '#f0d28a';
  both2(g, (s) => {
    paint(g, `M-17,${s * 1} L-24,${s * 9} L-19,${s * 10} L-11,${s * 2}Z`, wingC, 1.5);
    if (d >= 3 && d >= a && d >= b) paint(g, `M8,${s * 3} L-10,${s * span} L-16,${s * span} L-7,${s * 3}Z`, wingC); // swept jet wings
    else { paint(g, `M7,${s * 2} L6,${s * span} Q1,${s * (span + 3)} -3,${s * span} L-5,${s * 2}Z`, wingC); if (b >= 3) paint(g, `M1,${s * 2} L0,${s * (span - 4)} L-8,${s * (span - 4)} L-10,${s * 2}Z`, shade(wingC, -0.12)); }
    paint(g, E(0, s * span * 0.62, 3.3), suit, 1.2); mark(g, E(0, s * span * 0.62, 1.5), WHITE);
    for (let i = 0; i < Math.min(3, Math.ceil(a / 2) + 0); i++) { const y = s * (6.5 + i * 5); paint(g, R(3, y - 1.3, 11, 2.6, 1), DARK, 1.2); }
    if (b >= 1) paint(g, E(-1, s * (span * 0.38), 5.5, 2.3), b >= 5 ? GOLD : RED2, 1.3);
  });
  paint(g, 'M20,0 C20,-6 12,-7.5 4,-7 C-8,-6.5 -18,-3.5 -24,0 C-18,3.5 -8,6.5 4,7 C12,7.5 20,6 20,0Z', skin); line(g, 'M-20,0 L-11,0', shade(skin, -0.4), 1.6); paint(g, 'M20.500,0 C20,-5 17,-6 14.5,-6.2 L14.500,6.2 C17,6 20,5 20.5,0Z', top >= 3 ? c.trim : RED2, 1.5);
  if (top >= 5) { paint(g, 'M-14,-1.7 L-26,-3 L-24,0 L-26,3 L-14,1.700Z', '#ff7a22', 1.3); }
}
const RED2 = '#d8452f';
const both2 = (g, fn) => { fn(-1); fn(1); };

// ---------- Moving parts ----------
/** The animal's own flash at the tip of its weapon. left: 1 at the shot, 0 when it is over. */
function muzzleFlash(g, x, style, k, left) {
  const pic = style && muzzlePicture(style);
  if (!pic) return;
  g.save(); g.translate(x, 0); g.globalAlpha *= 0.55 + left * 0.45;
  if (style.asc) blit(g, sprite('muz:crown', 15, (q) => { star(q, 10, 14, 6); q.fillStyle = '#ffd75a'; q.fill(); }), k * 1.1);
  blit(g, pic, k * (1.12 - left * 0.3)); g.restore();
}

/** Slow, heavy weapons visibly gather power before each shot: light swells at the tip and sparks are drawn into it. */
function gather(g, x, color, q, top, t) {
  g.save(); g.translate(x, 0);
  const a = g.globalAlpha, swell = q * q;
  g.globalAlpha = a * Math.min(1, q * 1.4);
  blit(g, glow(color === '#e6dcc5' ? '#ffd75a' : color), (6 + swell * (13 + top * 1.6)) / 16);
  g.globalAlpha = a * swell; blit(g, glow('#fffdf0'), (3 + swell * (5 + top * 0.8)) / 16);
  g.fillStyle = '#fffbe2';
  for (let i = 0; i < 5; i++) {
    const p = (t * 1.7 + i / 5) % 1, dir = i * 2.4 + t * 0.6, d = (1 - p) * (13 + top * 1.6);
    g.globalAlpha = a * q * p; g.beginPath(); g.arc(Math.cos(dir) * d, Math.sin(dir) * d, 1.1 + p * 1.1, 0, 7); g.fill();
  }
  g.restore();
}

/** Everything the painters need to know about one unit. */
function describe(o) {
  const spec = CAST[o.defId] || FALLBACK, isHero = !!o.isHero;
  // Heroes change look at levels 1, 5, 10, 15 and 20
  const heroTop = isHero ? Math.min(5, 1 + Math.floor((o.level || 1) / 5)) : 0;
  const t = isHero ? [0, 1, 2].map(i => (i === spec.path ? heroTop : Math.max(0, heroTop - 3))) : [0, 1, 2].map(i => Math.max(0, Math.min(5, o.tiers?.[i] | 0)));
  const [path, minor] = rankPaths(t), top = Math.max(...t), face = FACES[spec.face];
  return {
    spec, face, t, top, path, minor: isHero ? -1 : minor, isHero, suits: spec.suits, suit: spec.suits[path] || spec.suits.find(Boolean), trim: spec.trim,
    wool: top >= 3 ? spec.wool?.[path] : null, quill: top >= 3 ? spec.quills?.[path] : null,
    paw: ['penguin', 'owl'].includes(spec.face) ? shade(face.fur, 0.1) : { sheep: '#5b4a55', badger: '#2d2b36', tortoise: '#a5cc5c', eagle: '#ffb11f', armadillo: '#5e6d7f', hedgehog: '#ffe0b0' }[spec.face] || face.fur
  };
}

function hatOf(c) {
  if (c.isHero) return [c.spec.hero[c.top], c.top >= 5];
  if (c.top < 3) return [c.spec.base, false];
  return [c.spec.hats[c.path][c.top >= 5 ? 1 : 0], c.top >= 5];
}

const HEAD_Y = -9.5;
const BIG = [1, 1, 1.02, 1.05, 1.1, 1.17];

function paintHead(g, c) {
  c.face.draw(g, c, c.face);
  const [hat, big] = hatOf(c);
  if (!hat || !HATS[hat]) return;
  const [y, w] = c.face.hat, k = w / 9;
  g.save(); g.translate(0, hat === 'hood' ? 0 : y + 1.5); g.scale(hat === 'hood' ? 1 : k, hat === 'hood' ? 1 : k); HATS[hat](g, c.suit, c.trim, big); g.restore();
}

/** Tall hats, antlers and hulls need a little more room in a square portrait. */
export const portraitFit = (id) => ({ summoner: 0.88, kaelith: 0.86, tesla: 0.88, tinker7: 0.9, gunboat: 0.84, commander: 0.92, pilot: 0.9, ranger: 0.92, zephyr: 0.94, malakor: 0.92 })[id] || 1;

/** Seconds are split so each animal blinks on its own beat. */
const blinking = (time, seed) => ((time * 0.29 + seed * 0.377) % 1) < 0.035;

/** Head with its blink, drawn upright. */
function blitHead(g, c, sig, time, seed) {
  blit(g, cutout(`head:${sig}`, 38, (q) => paintHead(q, c)));
  if (blinking(time, seed)) blit(g, cutout(`lids:${c.spec.face}`, 14, (q) => drawLids(q, c.spec.face)));
}

/** The plane of the pilot, at 0,0. Heading turns freely; the head on top stays upright. */
export function drawPlane(g, o) {
  const c = describe(o), sig = `${o.defId}:${c.t.join('')}`, k = (o.r / 17) * BIG[c.top] * 0.95, a = o.heading || 0, left = Math.cos(a) < 0;
  g.save(); g.scale(k, k);
  g.save(); g.rotate(a);
  blit(g, cutout(`plane:${sig}`, 36, (q) => paintPlane(q, c)));
  if (!o.parked) { // propeller
    g.globalAlpha *= 0.55; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(21, 0, 1.8, 9 + Math.sin(o.time * 50) * 2, 0, 0, TAU); g.fill();
    if ((o.muzzleFlash || 0) > 0) { g.globalAlpha = 1; muzzleFlash(g, 24, o.style, 0.86 + c.top * 0.05, o.muzzleFlash / 0.09); }
  } else line(g, 'M21,-8 L21,8', DARK, 2.4);
  g.restore();
  g.scale(left ? -0.8 : 0.8, 0.8); g.translate(0, -6);
  // Scarf streams behind
  const f = Math.sin(o.time * 9 + (o.seed || 0)) * 2;
  g.fillStyle = c.top >= 1 ? c.trim : RED2; g.beginPath(); g.moveTo(-4, 8); g.quadraticCurveTo(-12, 6 + f, -19, 9 - f); g.lineTo(-18, 13 - f); g.quadraticCurveTo(-11, 10 + f, -3, 12); g.closePath(); g.fill(); ink(g, 1.4);
  blitHead(g, c, sig, o.time, o.seed || 0);
  g.restore();
}

/**
 * padR keeps the stand near the unit's true footprint while the animal is drawn larger on small screens.
 * @param o { defId, color, accent, r, padR, angle, tiers, ascended, isHero, level, time, recoil, charge, muzzleFlash, seed, style, flight }
 */
export function drawWarden(g, o) {
  const { defId, r } = o, time = o.time || 0, accent = o.accent || '#ffe169';
  const c = describe(o), { spec, top, t, path, isHero } = c;
  const asc = o.ascended || 0, seed = o.seed || 0, charge = o.charge || 0, recoil = o.recoil || 0, hold = spec.hold;
  const sig = `${defId}:${t.join('')}`;
  const k = (r / 17) * (isHero ? 1.08 : 1) * BIG[top] * 0.9, foot = 12.5;
  const breathe = Math.sin(time * 2.4 + seed * 1.7);
  const angle = o.angle || 0, dir = Math.cos(angle) < 0 ? -1 : 1, aim = Math.atan2(Math.sin(angle), Math.abs(Math.cos(angle)));

  // Light behind finished and ascended units
  if (asc || top >= 5) {
    g.save(); g.globalAlpha *= 0.55 + Math.sin(time * 3 + seed) * 0.12;
    blit(g, glow(asc ? '#ffd75a' : accent), (r * (asc ? 2.5 + asc * 0.22 : 2)) / 16); g.restore();
  }
  if (asc) {
    g.save(); g.rotate(-time * (0.6 + asc * 0.25));
    blit(g, sprite(`corona:${asc}`, 40, (q) => {
      star(q, 8 + asc * 2, 27 + asc * 3, 19, 0); q.fillStyle = '#ffc62e'; q.fill(); ink(q, 1.8, '#9c5a08');
      star(q, 8 + asc * 2, 22 + asc * 2, 17, 0.2); q.fillStyle = '#fff0a6'; q.fill();
    }), r / 17); g.restore();
  }

  if (hold === 'plane') {
    g.save(); g.scale(k, k); blit(g, cutout(`runway:${sig}`, 30, (q) => paintRunway(q, c))); g.restore();
    if (!o.flight) { g.save(); g.translate(0, -2 * k); drawPlane(g, { ...o, heading: -0.35, parked: true, time }); g.restore(); }
    return;
  }

  if (hold !== 'boat') {
    g.save(); g.translate(0, foot * k); blit(g, cutout(`stand:${isHero ? 'h' : ''}${top}:${path}:${asc ? 1 : 0}:${c.suit}`, 26, (q) => paintStand(q, top, path, asc, isHero, accent, c.suit)), Math.max((o.padR || r) / 17, k * 0.86)); g.restore();
  } else {
    // Ripples and a slow roll on the water
    g.save(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.6;
    for (let i = 0; i < 2; i++) { const p = (time * 0.4 + i / 2 + seed * 0.13) % 1; g.globalAlpha = (1 - p) * 0.7; g.beginPath(); g.ellipse(0, 14 * k, (22 + p * 11) * k, (5.5 + p * 4) * k, 0, 0, TAU); g.stroke(); }
    g.restore();
  }

  g.save();
  g.scale(dir * k, k);
  const boat = hold === 'boat';
  if (boat) { g.translate(0, Math.sin(time * 1.8 + seed) * 1.2 - 1); g.rotate(Math.sin(time * 1.3 + seed) * 0.035); }
  // Lean back with the shot, lift with a pulse, breathe in between
  const still = hold === 'lift' || hold === 'mint' || hold === 'swing', lean = still ? 0 : -recoil * 1.7;
  g.translate(lean * Math.cos(aim), foot + (still ? -recoil * 2.2 : lean * Math.sin(aim) * 0.5));
  g.scale(1 + recoil * (still ? -0.03 : 0.035) - breathe * 0.008, 1 - recoil * (still ? -0.07 : 0.045) + breathe * 0.016);
  g.translate(0, -foot);

  // Behind the animal
  const worn = top >= 3 ? (isHero ? spec.back : spec.backs[path]) : null, backs = worn && worn !== spec.always ? [worn, spec.always].filter(Boolean) : [spec.always].filter(Boolean);
  for (const back of boat ? [] : backs) {
    const flap = /wings|feathers/.test(back) ? 1 + Math.sin(time * 3.1 + seed) * 0.035 + recoil * 0.05 : 1;
    g.save(); g.scale(flap, 1); blit(g, cutout(`back:${sig}:${back}`, 46, (q) => { const s = top >= 4 ? 1 : 0.86; q.scale(s, s); BACKS[back](q, c.suit, c.trim, top >= 5); }));
    if (back === 'clock') { // the hands really turn
      const s = top >= 4 ? 1 : 0.86, rr = (top >= 5 ? 26 : 20) * s; g.lineCap = 'round'; g.strokeStyle = top >= 5 ? '#75f2e6' : OUTLINE;
      for (const [w, l, v] of [[2.6, 0.5, 0.12], [1.8, 0.78, 1]]) { const q = time * v + seed; g.lineWidth = w; g.beginPath(); g.moveTo(0, -4 * s); g.lineTo(Math.cos(q) * rr * l, -4 * s + Math.sin(q) * rr * l); g.stroke(); }
    }
    g.restore();
  }
  if (boat) {
    blit(g, cutout(`hull:${sig}`, 46, (q) => { if (top >= 3) { q.save(); q.translate(-6, 0); BACKS.sails(q, c.suit, c.trim, top >= 5); q.restore(); } }));
  }
  const tail = TAILS[spec.face];
  if (tail && !boat && hold !== 'mint') {
    g.save(); g.translate(tail[0], tail[1]); g.rotate(Math.sin(time * 2.9 + seed * 2) * 0.13 + recoil * 0.12);
    blit(g, cutout(`tail:${spec.face}:${top >= 5 ? 1 : 0}`, 26, (q) => tail[2](q, c.face, c))); g.restore();
  }
  blit(g, cutout(`body:${sig}`, 26, (q) => {
    if (defId === 'tesla') { paintCoil(q, c); q.translate(0, -7); }
    drawBody(q, spec.face, c);
    if (spec.face === 'tortoise') { paint(q, E(0, 6, 10, 9), '#6f8f3a'); paint(q, E(0, 6, 7.2, 6.6), '#f2dfa0', 1.3); line(q, 'M-7,6 L7,6 M0,-0.5 L0,12.5', '#b99a4a', 1.2); }
    dress(q, c, { bear: 1.14, rhino: 1.14, bull: 1.14, elephant: 1.14, pig: 1.14, sheep: 1.05 }[spec.face] || 1);
  }));

  const gunId = spec.gun || defId, gun = GUNS[gunId];
  const drawGun = () => {
    g.save();
    if (boat) { g.translate(12 + top * 0.5, 3); g.rotate(aim); g.translate(-recoil * 4.5, 0); blit(g, cutout(`gun:${sig}`, 34, (q) => paintCannon(q, c))); }
    else {
      // Aiming up, the weapon comes out beside the head instead of hiding behind it
      const rise = hold === 'aim' ? Math.max(0, -Math.sin(aim) - 0.4) / 0.6 : 0;
      g.translate(3 + rise * 9, (defId === 'tesla' ? -1.5 : 5) - rise * 6);
      if (hold === 'swing') g.rotate(-charge * charge * charge * 0.55 + recoil * 1.15);
      else if (hold === 'lift') { g.translate(1.5, -recoil * 3.5); g.rotate(breathe * 0.03 - recoil * 0.12); }
      else { g.rotate(aim); g.translate(-recoil * 3.8, 0); }
      blit(g, cutout(`gun:${sig}`, 52, (q) => gun(q, c)));
    }
    if (hold === 'aim' || boat) {
      const tip = boat ? 19 + t[1] * 1.7 : TIPS[gunId]?.(t, top) ?? 20;
      if (charge > 0.2) gather(g, tip, o.style?.c || accent, (charge - 0.2) / 0.8, top, time + seed * 0.37);
      if ((o.muzzleFlash || 0) > 0) muzzleFlash(g, tip, o.style, 0.66 + top * 0.05, o.muzzleFlash / 0.09);
    }
    g.restore();
  };
  const up = hold === 'aim' && aim < -0.55, mint = hold === 'mint';
  if (up) drawGun();
  g.save();
  // The face follows the target a little: across, and up or down
  const look = hold === 'aim' || boat ? aim : 0;
  g.translate((boat ? -5 : defId === 'tesla' ? 0 : 0.5) + Math.cos(look) * 0.7 + lean * 0.35, HEAD_Y + (defId === 'tesla' ? -7 : boat ? -1.5 : 0) + Math.sin(look) * 1.5 + breathe * 0.35);
  g.rotate(look * 0.07 + Math.sin(time * 1.1 + seed) * 0.022);
  blitHead(g, c, sig, time, seed);
  g.restore();
  if (boat) blit(g, cutout(`bow:${sig}`, 40, (q) => paintHull(q, c)));
  if (mint) {
    blit(g, cutout(`mint:${sig}`, 26, (q) => paintMint(q, c)));
    // A fresh coin flips out of the press
    const p = (time * 0.55 + seed * 0.21) % 1;
    if (p < 0.6) { const q = p / 0.6; g.save(); g.translate(9 + q * 7, 6 - Math.sin(q * Math.PI) * 15); g.scale(Math.cos(q * 14), 1); blit(g, sprite('mintcoin', 6, (s) => { paint(s, E(0, 0, 4.3), GOLD, 1.3); mark(s, starPath(5, 2.2, 1, 0, 0), '#b5701a'); })); g.restore(); }
  } else if (!up && gun) drawGun();
  // Storm wool crackles
  if (defId === 'tesla') {
    g.save(); g.strokeStyle = t[1] >= 3 ? '#9af4ff' : t[2] >= 3 ? '#ffb0ea' : '#fff27a'; g.lineWidth = 1.7; g.lineJoin = 'round';
    for (let i = 0; i < 2 + (top >= 3 ? 1 : 0); i++) { const a = Math.floor(time * 9 + i * 3.7 + seed) * 2.4 + i, x = Math.cos(a) * 12, y = -9 + Math.sin(a) * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x * 1.25 + 2, y * 1.2); g.lineTo(x * 1.35 - 1, y * 1.35); g.lineTo(x * 1.7, y * 1.55); g.stroke(); }
    g.restore();
  }
  g.restore();

  // Elemental orbiters mark strong casters and heroes from level 10
  const orbit = { cryomancer: '#aef0ff', lyra: '#d6f7ff', summoner: '#62f5df', chronomancer: '#75f2e6', malakor: '#c9a0ff', zephyr: '#ffe169' }[defId];
  if (orbit && !o.portrait && top >= (isHero ? 3 : 4)) {
    const n = Math.min(4, top - 1), gs = sprite(`orb:${orbit}`, 6, (q) => gem(q, 0, 0, 4.4, orbit));
    for (let i = 0; i < n; i++) { const a = time * 1.7 + (TAU * i) / n; g.save(); g.translate(Math.cos(a) * r * 1.6, Math.sin(a) * r * 0.6 + 4 * k); blit(g, gs, r / 27); g.restore(); }
  }
}
