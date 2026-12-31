// What the animals wear and carry: hats, coats, things on their backs, and one weapon per trade.

import { shade, alpha, gem, glow, blit, OUTLINE } from './SpriteKit.js';
import { P, E, R, starPath, paint, mark, line, cord, both, CREAM, WHITE, GOLD, STEEL, DARK, ORANGE } from './AnimalArt.js';

const TAU = Math.PI * 2;
const ICE = '#8fe2ff', GLOWY = '#7ff5ff', WOOD = '#b07a45', RED = '#e8413c';

// ---------- Hats: brim centre at 0,0, half width 9 ----------
export const HATS = {
  cap(g, s) { paint(g, 'M-9,1 C-9,-9 9,-9 9,1Z', s); paint(g, 'M-1,-1.5 Q9,-3.5 14.5,1 Q8,3.5 -1,2.500Z', shade(s, -0.25), 1.5); mark(g, E(0, -6.2, 1.5, 1), GOLD); },
  feather(g, s) { paint(g, 'M-9.5,1.5 Q-5,-9.5 7,-7 L14,1 Q2,-1 -9.5,1.500Z', s); paint(g, 'M-5,-4 C-10,-9 -11,-14 -8,-18 C-4,-14 -3,-9 -4,-4Z', RED, 1.3); },
  hardhat(g, s, a, big) { paint(g, 'M-9,0 C-9,-11 9,-11 9,0Z', '#ffc62e'); paint(g, R(-2, -9.5, 4, 9, 1.5), '#ffe07a', 1.2); paint(g, R(-11.5, -1.2, 23, 3.2, 1.6), '#f0a51c', 1.5); if (big) { paint(g, E(0, -4, 3.4), DARK, 1.3); mark(g, E(0, -4, 2.1), '#fffbd0'); } },
  helmet(g, s, a, big) { paint(g, 'M-10,3 C-11,-12 11,-12 10,3 L6,2 Q0,-1 -6,2Z', s); paint(g, 'M-1.7,-9 L1.700,-9 L2,0.5 L-2,0.500Z', a, 1.2); both(g, () => mark(g, E(-7.4, 0, 1.1), a)); if (big) both(g, () => paint(g, 'M-8,-4 L-15,-10 L-9.5,-9.5 L-11,-15 L-4.5,-8Z', a, 1.4)); },
  viking(g, s, a) { both(g, () => paint(g, 'M-7,-3 C-13,-3 -16,-8 -14,-15 C-11.5,-10 -9,-9 -5,-8Z', CREAM)); paint(g, 'M-9.5,1 C-9.5,-11 9.5,-11 9.5,1Z', STEEL); paint(g, R(-10.5, -1.5, 21, 3.7, 1.5), s, 1.4); mark(g, E(0, 0.3, 1.2), a); },
  crown(g, s, a) { paint(g, 'M-9,2 L-11,-9 L-5.5,-4 L0,-12 L5.500,-4 L11,-9 L9,2Z', GOLD); for (const [x, y, c] of [[-11, -9.5, a], [0, -12.5, s], [11, -9.5, a]]) paint(g, E(x, y, 1.9), c, 1.1, 0); gem(g, 0, -1.5, 2.6, s, 1); },
  icecrown(g) { paint(g, 'M-10,2 L-13,-9 L-7,-5 L-5.5,-15 L-1.5,-7 L1.500,-19 L4,-7 L8,-14 L8,-5 L13,-8 L10,2Z', ICE); mark(g, 'M-5,-12 L-3,-5 L-6,0Z M1.500,-16 L2,-4 L-1,0Z', WHITE); },
  firecrown(g) { paint(g, 'M-9,2 C-13,-4 -11,-9 -9,-12 C-8,-8 -6,-7 -5,-7 C-6,-13 -2,-16 0,-20 C2,-16 6,-13 5,-7 C7,-8 8,-10 9,-13 C12,-8 12,-3 9,2Z', '#ff6a22'); mark(g, 'M-6,1 C-7,-4 -3,-7 0,-12 C3,-7 7,-4 6,1Z', '#ffd34d'); mark(g, 'M-2.5,1 C-3,-2 -1,-4 0,-6 C1,-4 3,-2 2.5,1Z', WHITE); },
  leaf(g) { both(g, () => { for (const [x, y, r] of [[-9, -1, -0.9], [-7, -5, -0.5], [-3, -7, -0.2]]) paint(g, E(x, y, 2.4, 4.8, r), '#6ccb3f', 1.3); }); paint(g, E(0, -5, 2.3), '#ffd34d', 1.2); },
  wizard(g, s, a, big) { const h = big ? -24 : -18; paint(g, `M-7.5,1 L-1,${h} Q2,${h - 1} 5,${h + 5} L3,${h + 6} L7.500,1Z`, s); paint(g, 'M-13.5,1 Q0,-5 13.5,1 Q0,6 -13.5,1Z', shade(s, -0.12)); line(g, 'M-7,-2.2 Q0,-4.8 7,-2.2', a, 2.2); mark(g, starPath(5, big ? 4 : 3.2, 1.5, 0, -8.5), GOLD); if (big) { mark(g, starPath(5, 2.2, 0.9, -1, -15.5), GOLD); mark(g, E(-4, -5, 0.8), GOLD); mark(g, E(4, -5.5, 0.9), GOLD); } },
  tophat(g, s, a, big) { const h = big ? 15 : 11; paint(g, `M-6.5,1 L-7.5,${-h} Q0,${-h - 2} 7.5,${-h} L6.500,1Z`, s); mark(g, 'M-6.5,-4 Q0,-2.7 6.6,-4 L6.400,-0.5 Q0,0.7 -6.4,-0.500Z', a); paint(g, 'M-11.5,0.5 Q0,-2.5 11.5,0.5 Q0,5 -11.5,0.500Z', s); if (big) gem(g, 0, -2.2, 2.5, '#5cf2dc', 1); },
  eyeshade(g, s) { line(g, 'M-9,0 Q0,-3.5 9,0', OUTLINE, 4.6); line(g, 'M-9,0 Q0,-3.5 9,0', shade(s, -0.2), 2.6); paint(g, 'M-7,-1 Q0,-4 7,-1 Q12,1.5 11,4 Q0,-1 -11,4 Q-12,1.5 -7,-1Z', alpha('#3fd36a', 0.9), 1.4, 0); },
  band(g, s, a, big) { paint(g, 'M8,0 C13,-3 16,-6 19,-3 C17,-1 15,0 12,1 C15,1 18,3 17,6 C13,5 10,3 8,2Z', s, 1.4); paint(g, 'M-9.5,-1.5 Q0,-5 9.5,-1.5 L9.500,2 Q0,-1.5 -9.5,2Z', s, 1.5); if (big) { paint(g, R(-4, -4.5, 8, 4.5, 1), STEEL, 1.2); mark(g, 'M-2,-1.5 L0,-3.7 L2,-1.500Z', OUTLINE); } else mark(g, E(0, -1.6, 1.2), a); },
  goggles(g, s) { line(g, 'M-10,1 Q0,-3 10,1', OUTLINE, 4.8); line(g, 'M-10,1 Q0,-3 10,1', '#6d4a2c', 2.8); both(g, () => { paint(g, E(-4.3, -1.6, 4), GOLD, 1.5); paint(g, E(-4.3, -1.6, 2.5), s === GOLD ? GLOWY : shade(s, 0.45), 1, 0); mark(g, E(-5.2, -2.6, 0.9), WHITE); }); },
  beret(g, s, a) { paint(g, 'M-9,1 C-14,-4 -10,-10 0,-9.5 C9,-9.5 14,-5 9,1 Q0,-1.5 -9,1Z', s); line(g, 'M-8.5,0.8 Q0,-1.5 8.5,0.8', shade(s, -0.4), 2); mark(g, starPath(5, 3, 1.3, -4, -4), a); },
  captain(g, s, a, big) { paint(g, `M-9,0 L-12,${big ? -10 : -8} Q0,${big ? -16 : -12} 12,${big ? -10 : -8} L9,0Z`, WHITE); paint(g, 'M-9.5,-3 Q0,-5 9.5,-3 L9.500,1 Q0,-1 -9.5,1Z', s, 1.4); paint(g, 'M-7.5,0.5 Q0,-1.5 7.5,0.5 Q4,4.2 0,4 Q-4,4.2 -7.5,0.500Z', '#1f2735', 1.3); mark(g, starPath(5, big ? 4 : 3.2, 1.5, 0, -6), a); },
  sailor(g, s) { paint(g, 'M-6,-2 C-8,-9 8,-9 6,-2Z', WHITE); paint(g, 'M-9,1.5 L-10,-4 Q0,-1 10,-4 L9,1.5 Q0,4 -9,1.500Z', WHITE); line(g, 'M-9,-0.5 Q0,2.3 9,-0.5', s, 1.5); },
  kabuto(g, s, a) { paint(g, 'M-10,2 L-15,5 L-12.5,-3 C-11,-12 11,-12 12.5,-3 L15,5 L10,2 Q0,-3 -10,2Z', s); paint(g, 'M0,-4 C-4,-7 -10,-9 -10,-19 C-6,-14 -3,-12 0,-12 C3,-12 6,-14 10,-19 C10,-9 4,-7 0,-4Z', a, 1.5); },
  halo(g, s) { g.save(); g.translate(0, -10); line(g, E(0, 0, 9.5, 3.6), OUTLINE, 5); line(g, E(0, 0, 9.5, 3.6), GOLD, 2.8); g.restore(); paint(g, 'M-8.5,0.5 Q0,-4 8.5,0.5 L8,3 Q0,-1 -8,3Z', s, 1.3); gem(g, 0, -1.3, 2, WHITE, 1); },
  horns(g, s) { both(g, () => paint(g, 'M-4,0 C-10,-2 -13,-8 -10,-17 C-8,-11 -4,-9 -1.5,-3Z', s)); },
  plume(g, s, a, big) { paint(g, `M-9,-4 C-10,${big ? -20 : -16} 9,${big ? -20 : -16} 10,-3 L5,-6 L-4,-6Z`, a); paint(g, 'M-10,4 C-11,-11 11,-11 10,4 L5.500,3 L4,-1 L-4,-1 L-5.5,3Z', s); line(g, 'M0,-7 L0,-1', shade(s, -0.4), 1.6); },
  coil(g, s) { paint(g, 'M-8.5,1 C-8.5,-7 8.5,-7 8.5,1Z', DARK); for (const [y, r] of [[-7, 4.5], [-10, 3.9], [-13, 3.2]]) paint(g, E(0, y, r, 1.9), '#f08a3c', 1.3); paint(g, E(0, -17, 3.9), s, 1.5); mark(g, E(-1.2, -18.2, 1.1), WHITE); },
  medic(g, s, a, big) { paint(g, `M-8.5,1 L-9.5,${big ? -9 : -6.5} Q0,${big ? -13 : -10} 9.5,${big ? -9 : -6.5} L8.500,1 Q0,-1.5 -8.5,1Z`, WHITE); mark(g, R(-1.2, big ? -9 : -7.7, 2.4, 6.5, 0.4), RED); mark(g, R(-3.3, big ? -7 : -5.7, 6.6, 2.4, 0.4), RED); },
  ranger(g, s, a, big) { paint(g, 'M-14,0 Q0,-6 14,0 Q8,5 0,3.5 Q-8,5 -14,0Z', s); paint(g, 'M-6.5,0 C-7,-9 -3,-9.5 0,-7.5 C3,-9.5 7,-9 6.5,0Z', shade(s, 0.12)); line(g, 'M-6.5,-1 Q0,0.8 6.5,-1', a, 2); if (big) paint(g, 'M5,-2 C12,-7 13,-13 11,-17 C6,-14 4,-8 4,-3Z', a, 1.3); },
  hood(g, s, a) { paint(g, 'M-12.5,13 C-16,-2 -9,-10.5 1,-15 C1,-11 5,-10 8,-7 C14,-1 14,7 12.5,13 L9.500,11 C12,2 9.5,-6.5 0,-6.5 C-9.5,-6.5 -12,2 -9.5,11Z', s); line(g, 'M-10,9 C-11.5,1.5 -9,-6.2 0,-6.2 C9,-6.2 11.5,1.5 10,9', a, 1.4); },
  headset(g, s, a) { line(g, 'M-10.5,4 C-10.5,-9 10.5,-9 10.5,4', OUTLINE, 4.8); line(g, 'M-10.5,4 C-10.5,-9 10.5,-9 10.5,4', s, 2.6); both(g, () => paint(g, R(-13, 1, 4.6, 8, 2), DARK, 1.4)); line(g, 'M-11,9 Q-9,13 -4,12.5', OUTLINE, 1.8); mark(g, E(-4, 12.5, 1.7), a); },
  dish(g, s, a) { HATS.helmet(g, s, a); line(g, 'M0,-8 L0,-13', OUTLINE, 2.6); paint(g, 'M-8,-20 Q-3,-11 7,-12.5 Q1,-15 -8,-20Z', STEEL, 1.5); mark(g, E(-0.5, -17.5, 1.5), a); },
  sunrays(g, s) { g.save(); g.beginPath(); g.rect(-20, -24, 40, 24.5); g.clip(); paint(g, starPath(11, 15, 9.5, 0, -1), GOLD); g.restore(); paint(g, 'M-9,2 C-9,-9 9,-9 9,2Z', s); mark(g, E(0, -3.5, 2.2), '#fff7c0'); },
  hourglass(g, s, a) { HATS.crown(g, a, s); paint(g, 'M-4.5,-23 L4.500,-23 L0.800,-17.5 L4.500,-12 L-4.5,-12 L-0.8,-17.500Z', '#dffaff', 1.4); mark(g, 'M-3,-12.5 L3,-12.5 L0,-15.500Z', GOLD); }
};

// ---------- Worn on the back: tower frame, behind the body ----------
const wing = (g, color, tip, k = 1) => both(g, () => { g.save(); g.translate(-5, 2); g.scale(k, k); paint(g, 'M0,3 C-6,8 -14,9 -19,6 L-16,3 C-21,2 -25,-2 -26,-7 L-21,-6 C-25,-10 -26,-15 -24,-20 C-17,-17 -6,-13 0,-5Z', color); mark(g, 'M-23.5,-18 C-17,-15 -8,-11 -2,-4 C-10,-7 -18,-10 -23.5,-18Z', tip); g.restore(); });
export const BACKS = {
  cape(g, s, a, big) { const w = big ? 17 : 13; paint(g, `M-6,-4 L6,-4 C10,3 ${w},9 ${w},15 L${w * 0.5},13 L0,17 L${-w * 0.5},13 L${-w},15 C${-w},9 -10,3 -6,-4Z`, s); if (big) line(g, `M${-w + 1.5},13.5 L${-w * 0.5},11 L0,15 L${w * 0.5},11 L${w - 1.5},13.5`, GOLD, 1.7); },
  pack(g, s, a) { paint(g, R(-14, -6, 28, 19, 5), s); both(g, () => { paint(g, R(-15.5, 1, 5, 9, 2), shade(s, -0.2), 1.4); }); paint(g, R(-10, -10, 20, 5, 2.5), a, 1.5); },
  tanks(g, s, a, big) { both(g, () => { paint(g, R(-16.5, -9 - (big ? 4 : 0), 8, 21, 4), s); paint(g, R(-14.5, -12.5 - (big ? 4 : 0), 4, 4, 1), STEEL, 1.3); mark(g, R(-16, -1, 7, 3, 0), a); }); },
  quiver(g, s, a) { g.save(); g.rotate(-0.5); for (const x of [-4, 0, 4]) { line(g, `M${x - 8},0 L${x - 8},-18`, OUTLINE, 3.2); line(g, `M${x - 8},0 L${x - 8},-18`, CREAM, 1.4); paint(g, `M${x - 10},-14 L${x - 8},-20 L${x - 6},-14Z`, a, 1.1); } paint(g, R(-14, -10, 12, 20, 3), s); g.restore(); },
  feathers(g, s, a, big) { wing(g, s, shade(s, 0.35), big ? 1.12 : 0.85); },
  goldwings(g) { wing(g, GOLD, '#fff3b0', 1.12); },
  icewings(g) { both(g, () => { paint(g, 'M-4,2 L-15,-20 L-15,-7 L-27,-14 L-20,-2 L-29,1 L-18,5 L-22,12 L-4,8Z', ICE); mark(g, 'M-5,3 L-14,-14 L-13,-3Z M-6,5 L-24,-11 L-16,0Z', WHITE); }); },
  flamewings(g) { both(g, () => { paint(g, 'M-4,8 C-14,14 -23,9 -27,2 C-22,4 -20,2 -20,0 C-28,-4 -29,-14 -25,-21 C-23,-13 -18,-12 -16,-12 C-18,-17 -16,-22 -13,-25 C-12,-15 -5,-10 -3,-2Z', '#ff5a22'); mark(g, 'M-4,6 C-13,9 -18,4 -21,-2 C-25,-7 -25,-12 -24,-16 C-20,-9 -8,-9 -4,0Z', '#ffc62e'); }); },
  batwings(g, s, a, big) { both(g, () => { g.save(); const k = big ? 1.1 : 0.9; g.scale(k, k); paint(g, 'M-4,-1 C-10,-14 -20,-19 -27,-18 C-29,-10 -29,-2 -26,7 L-21,3 L-18,10 L-13,5 L-9,11 L-4,7Z', s); line(g, 'M-26.5,-17.5 L-21,3 M-26.5,-17.5 L-13,5', shade(s, -0.4), 1.3); g.restore(); }); },
  leafwings(g) { both(g, () => { for (const [r, l] of [[-0.95, 20], [-0.45, 25], [0.05, 23], [0.5, 17]]) { g.save(); g.translate(-4, 3); g.rotate(-r); paint(g, `M0,0 Q${-l / 2},${-l * 0.32} ${-l},0 Q${-l / 2},${l * 0.32} 0,0Z`, '#6ccb3f', 1.4); line(g, `M-2,0 L${-l + 4},0`, '#3d8f2c', 1); g.restore(); } }); },
  metalwings(g, s, a) { both(g, () => { for (const [r, l] of [[-0.9, 21], [-0.42, 26], [0.05, 23]]) { g.save(); g.translate(-5, 3); g.rotate(-r); paint(g, `M0,-3 L${-l},-1.5 L${-l + 4},4 L0,4Z`, s, 1.5); mark(g, E(-l + 5.5, 1, 1.3), a); g.restore(); } }); },
  banners(g, s, a, big) { both(g, () => { cord(g, 'M-9,12 L-15,-23', WOOD, 1.9); paint(g, `M-15,-22 L-29,-19 L-25,-13 L-28,${big ? -4 : -8} L-12.5,-9Z`, s); mark(g, starPath(5, 3.2, 1.4, -19.5, -14.5), a); }); if (big) { paint(g, E(-15, -24, 2), GOLD, 1.1); paint(g, E(15, -24, 2), GOLD, 1.1); } },
  sunburst(g, s, a, big) { paint(g, starPath(12, big ? 31 : 25, big ? 21 : 18, 0, -4), GOLD); paint(g, E(0, -4, big ? 19.5 : 16.5), s, 1.4); mark(g, E(0, -4, big ? 15 : 12), alpha('#fff7c0', 0.6)); },
  gear(g, s, a, big) { const r = big ? 23 : 18; paint(g, starPath(12, r + 5, r - 1, 0, -2), s); paint(g, E(0, -2, r - 4), shade(s, -0.3), 1.4); line(g, E(0, -2, r - 7), a, 2); },
  carapace(g, s, a, big) { const p = 'M-15,14 C-20,-2 -14,-16 0,-18 C14,-16 20,-2 15,14Z'; if (big) BACKS.gear(g, s, a, true); paint(g, p, '#d99a3a'); g.save(); g.clip(P(p)); for (const y of [-9, -2, 5, 12]) line(g, `M-22,${y + 5} Q0,${y - 5} 22,${y + 5}`, '#8a5a1c', 1.8); g.restore(); line(g, p, OUTLINE, 1.7); both(g, () => { for (const y of [-2, 5]) mark(g, E(-14.5, y + 4, 1.2), a); }); },
  clock(g, s, a, big) { const r = big ? 26 : 20; paint(g, E(0, -4, r), s); paint(g, E(0, -4, r - 4.5), big ? '#2b2350' : CREAM, 1.3); for (let i = 0; i < 12; i++) { const q = i * TAU / 12; line(g, `M${Math.cos(q) * (r - 9)},${Math.sin(q) * (r - 9) - 4} L${Math.cos(q) * (r - 6)},${Math.sin(q) * (r - 6) - 4}`, big ? GOLD : OUTLINE, 1.7); } },
  rockets(g, s, a, big) { both(g, () => { for (let i = 0; i < (big ? 3 : 2); i++) { g.save(); g.translate(-10 - i * 5, -6 + i * 4); g.rotate(-0.28 - i * 0.12); paint(g, 'M-2.7,9 L-2.7,-7 Q0,-14 2.7,-7 L2.700,9Z', CREAM, 1.4); mark(g, 'M-2.2,-7 Q0,-13 2.2,-7Z', s); paint(g, 'M-2.7,4 L-5,10 L5,10 L2.700,4Z', a, 1.2); g.restore(); } }); },
  coils(g, s, a, big) { both(g, () => { cord(g, 'M-7,10 L-16,2', DARK, 3); for (let i = 0; i < 4; i++) paint(g, E(-17, 0 - i * 3.6, 4.6 - i * 0.4, 2.2), i % 2 ? '#d9702a' : '#f7a14e', 1.2); paint(g, E(-17, big ? -17 : -15.5, big ? 5 : 3.7), a, 1.5); }); },
  blades(g, s, a, big) { both(g, () => { g.save(); g.translate(0, 2); g.rotate(-0.72); paint(g, `M-2,-5 L-2,${big ? -30 : -24} L0,${big ? -34 : -27} L2,${big ? -30 : -24} L2,-5Z`, big ? s : STEEL, 1.5); paint(g, R(-5, -7, 10, 3, 1), a, 1.3); g.restore(); }); },
  shieldback(g, s, a, big) { const k = big ? 1.35 : 1.05; g.save(); g.translate(0, 1); g.scale(k, k); paint(g, 'M-16,-13 Q0,-20 16,-13 C17,2 11,11 0,16 C-11,11 -17,2 -16,-13Z', s); line(g, 'M-12.5,-10 Q0,-15.5 12.5,-10 C13,1 8,8 0,12 C-8,8 -13,1 -12.5,-10Z', a, 1.7); g.restore(); },
  coins(g, s, a, big) { both(g, () => { for (let j = 0; j < 2; j++) for (let i = 0; i < (big ? 6 : 4) - j * 2; i++) paint(g, E(-14 - j * 7, 12 - i * 3.2, 4.7, 2.3), GOLD, 1.2); }); },
  sacks(g, s) { both(g, () => { paint(g, 'M-9,-4 C-22,-3 -23,13 -14,14 L-6,14Z', '#d9b07a'); paint(g, 'M-14,-4 L-17,-9 L-9,-9 L-10,-4Z', '#c4955c', 1.3); mark(g, starPath(5, 3, 1.3, -15, 6), GOLD); }); },
  potions(g, s, a, big) { both(g, () => { paint(g, R(-17.5, big ? -14 : -7, 9, big ? 26 : 19, 4), alpha('#e9fff0', 0.95), 1.6, 0); mark(g, R(-16.3, big ? -4 : 0, 6.6, big ? 14.5 : 10.5, 3), s); mark(g, E(-14, big ? 3 : 5, 1.2), WHITE); mark(g, E(-11.7, big ? -1 : 2, 0.9), WHITE); paint(g, R(-15.5, big ? -17 : -10, 5, 4, 1), WOOD, 1.2); }); },
  portal(g, s, a, big) { const r = big ? 26 : 20; blit(g, glow(a), r / 11); line(g, E(0, -4, r - 2, r), OUTLINE, 6.5); line(g, E(0, -4, r - 2, r), s, 4); mark(g, E(0, -4, r - 5, r - 3), alpha('#24104a', 0.85)); line(g, `M${-r * 0.5},-10 C-4,-22 14,-14 ${r * 0.5},0 M${r * 0.4},6 C4,14 -12,10 ${-r * 0.55},0`, a, 2); },
  rocks(g, s, a, big) { both(g, () => { paint(g, 'M-6,-2 L-13,-13 L-22,-12 L-25,-2 L-20,9 L-8,11Z', s); line(g, 'M-15,-11 L-17,-3 L-22,0 M-17,-3 L-13,4', a, 1.6); }); if (big) paint(g, 'M-12,-13 L-7,-25 L0,-19 L8,-26 L12,-13Z', s); },
  jaws(g, s, a, big) { const r = big ? 25 : 20, p = new Path2D(); for (let i = 0; i <= 16; i++) { const q = Math.PI * (0.95 + i / 16 * 1.1), rr = i % 2 ? r - 6 : r + 1; p[i ? 'lineTo' : 'moveTo'](Math.cos(q) * rr, Math.sin(q) * rr + 2); } for (let i = 16; i >= 0; i--) { const q = Math.PI * (0.95 + i / 16 * 1.1); p.lineTo(Math.cos(q) * (r + 6), Math.sin(q) * (r + 6) + 2); } p.closePath(); paint(g, p, s); },
  sails(g, s, a, big) { cord(g, 'M-5,12 L-5,-31', WOOD, 2.2); paint(g, `M-4,-30 C8,-26 ${big ? 22 : 17},-14 ${big ? 19 : 14},-2 L-4,0Z`, s); paint(g, 'M-6,-28 C-13,-20 -18,-10 -18,-2 L-6,0Z', shade(s, 0.35)); paint(g, 'M-5,-31 L5,-35 L-5,-38Z', a, 1.3); }
};

// ---------- Clothes over the body ----------
export function dress(g, c, wide = 1) {
  const { top, suit: s, trim: a, t, path } = c;
  const side = c.minor >= 0 ? c.suits[c.minor] : null;
  g.save(); g.scale(wide, 1);
  if (top >= 3) {
    paint(g, 'M-6.5,-2 C-9,1 -10,6 -9.6,11 Q0,14.5 9.6,11 C10,6 9,1 6.5,-2 L2.500,1 L0,5 L-2.5,1Z', top >= 5 ? s : shade(s, 0.05), 1.5);
    line(g, 'M0,5 L0,12.3', shade(s, -0.45), 1.3);
    line(g, 'M-9.5,9.3 Q0,12.5 9.5,9.3', top >= 5 ? GOLD : a, 2.3);
    if (top >= 4) paint(g, top >= 5 ? starPath(6, 4.6, 2.3, 0, 6) : E(0, 6, 3), top >= 5 ? GOLD : a, 1.3);
  } else if (top >= 1) {
    line(g, 'M-9.3,9 Q0,12.3 9.3,9', OUTLINE, 5); line(g, 'M-9.3,9 Q0,12.3 9.3,9', s, 2.7); paint(g, R(-2.2, 8.4, 4.4, 4.2, 1), GOLD, 1.1);
  }
  if (side) { line(g, 'M-7.5,-0.5 Q0,13 8,8', OUTLINE, 4.4); line(g, 'M-7.5,-0.5 Q0,13 8,8', side, 2.3); if (t[c.minor] >= 2) for (const [x, y] of [[-4.5, 4], [0, 7.2], [5, 8.6]]) mark(g, E(x, y, 1.3), GOLD); }
  if (top >= 2) { paint(g, 'M-8,-1.5 Q0,4.5 8,-1.5 L8,2 Q0,7.5 -8,2Z', top >= 5 ? GOLD : shade(s, 0.15), 1.4); if (top < 4) paint(g, 'M4,3 L9.500,9 L5.500,10 L1.500,4Z', shade(s, 0.15), 1.3); }
  if (top >= 4) both(g, () => { paint(g, E(-9.3, 1.5, 4.4, 3.9), top >= 5 ? GOLD : a, 1.5); if (top >= 5) mark(g, E(-9.3, 1.7, 1.7), s); });
  g.restore();
}

// ---------- Weapons: grip at 0,0, muzzle towards +x ----------
const tube = (g, x, y, len, w, color, tip) => { paint(g, R(x, y - w / 2, len, w, Math.min(2.5, w / 3)), color, 1.6); if (tip) paint(g, R(x + len - 4, y - w / 2 - 1.2, 5, w + 2.4, 1.5), tip, 1.5); };
const paws = (g, c, ...at) => { for (const [x, y] of at) paint(g, E(x, y, 3.3), c.paw, 1.4); };
const flask = (g, x, y, r, col) => { paint(g, R(x - 2, y - r - 5, 4, 6, 1), CREAM, 1.3); paint(g, E(x, y, r), '#eefcff', 1.6, 0); mark(g, `M${x - r + 1.2},${y - 0.5} Q${x},${y + 1.5} ${x + r - 1.2},${y - 0.5} A${r - 1.2},${r - 1.2} 0 0 1 ${x - r + 1.2},${y - 0.5}Z`, col); mark(g, E(x - r * 0.4, y - r * 0.45, r * 0.2, r * 0.32, 0.6), WHITE); mark(g, E(x + r * 0.25, y + r * 0.35, r * 0.18), 'rgba(255,255,255,0.7)'); };
const blade = (g, x, y, len, w, color) => paint(g, `M${x},${y - w} L${x + len * 0.75},${y - w * 1.1} L${x + len},${y} L${x},${y + w}Z`, color, 1.4);

export const GUNS = {
  marksman(g, c) {
    const [a, b, d] = c.t, L = 17 + b * 1.6, bow = 9 + b * 1.1 + (a >= 3 ? 1.5 : 0), n = a >= 5 ? 3 : a >= 1 ? 2 : 1, rail = b >= 5;
    paint(g, R(-8, -2.7, L + 2, 5.4, 2), rail ? '#e9edf5' : WOOD); paint(g, 'M-3,2 L-6,8 L-2,8.5 L1,2.500Z', shade(WOOD, -0.25), 1.4);
    const limb = (x, h, col, w) => cord(g, `M${x - 5},${-h} Q${x + 5},${-h * 0.5} ${x + 2},0 Q${x + 5},${h * 0.5} ${x - 5},${h}`, col, w);
    const lc = c.top >= 5 ? GOLD : c.top >= 3 ? c.suit : '#8a4b22';
    for (let i = 0; i < (a >= 5 ? 3 : a >= 3 ? 2 : 1); i++) limb(L - 4 - i * 6, bow - i * 1.2, lc, 2.8 + b * 0.3);
    line(g, `M${L - 9},${-bow} L${-1 - c.top * 0.2},0 L${L - 9},${bow}`, CREAM, 1.3);
    if (rail) { for (const y of [-5, 5]) paint(g, R(0, y - 1.7, L + 9, 3.4, 1.5), GOLD, 1.4); line(g, `M2,0 L${L + 8},0`, GLOWY, 2.6); }
    for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * 4.2; line(g, `M0,${y} L${L + 3},${y}`, OUTLINE, 3.4); line(g, `M0,${y} L${L + 3},${y}`, CREAM, 1.5); const h = 2.6 + b * 0.5; paint(g, `M${L + 1},${y - h} L${L + 7 + b * 1.2},${y} L${L + 1},${y + h}Z`, b >= 3 ? c.trim : STEEL, 1.3); }
    if (a >= 3) paint(g, E(1, 6, 5.5 + (a - 3) * 0.7), DARK, 1.5), mark(g, E(1, 6, 2.2), c.trim);
    if (d >= 3) for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.42); tube(g, 5, 0, 13 + d, 3, STEEL, d >= 5 ? GOLD : c.suits[2]); g.restore(); }
    else if (d >= 1) { paint(g, R(1, -8, 9, 3.6, 1.7), DARK, 1.3); mark(g, E(9, -6.2, 1.6), GLOWY); }
    paws(g, c, [-1, 3], [9, 3.5]);
  },
  hedgehog(g, c) {
    // A handful of quills, bigger and hotter as it learns
    const n = 1 + Math.min(4, c.top), col = c.t[1] >= 3 ? ORANGE : c.t[2] >= 3 ? ICE : CREAM;
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i - (n - 1) / 2) * 0.3); paint(g, `M4,-1.7 L${17 + c.top * 1.5},0 L4,1.700Z`, col, 1.3); mark(g, `M${11 + c.top},-0.9 L${17 + c.top * 1.5},0 L${11 + c.top},0.900Z`, '#5b3420'); g.restore(); }
    paws(g, c, [4, 0.5]);
  },
  artillery(g, c) {
    const [a, b, d] = c.t, n = a >= 4 ? 3 : a >= 2 ? 2 : 1, w = (n > 2 ? 6.8 : n > 1 ? 8 : 11) + b * 0.9, L = 27 + b * 2;
    const body = b >= 5 ? '#e9edf5' : d >= 3 ? '#c4432c' : a >= 3 ? c.suit : '#5f7f4a', y0 = 0;
    for (let i = 0; i < n; i++) {
      const y = y0 + (i - (n - 1) / 2) * w * 0.9;
      paint(g, `M-13,${y - w / 2 - 2} L-8,${y - w / 2} L-8,${y + w / 2} L-13,${y + w / 2 + 2}Z`, DARK, 1.5);
      paint(g, R(-9, y - w / 2, L, w, 2), body); mark(g, R(-5, y - w / 2 + 0.9, 3, w - 1.8, 0), c.trim);
      const x = L - 9;
      paint(g, `M${x},${y - w * 0.32} Q${x + 9 + b},${y - w * 0.28} ${x + 11 + b * 1.3},${y} Q${x + 9 + b},${y + w * 0.28} ${x},${y + w * 0.32}Z`, d >= 1 ? '#ff7a2c' : RED, 1.4);
      paint(g, R(x - 4, y - w / 2 - 1.5, 5, w + 3, 1.5), c.top >= 5 ? GOLD : DARK, 1.5);
    }
    if (b >= 2) { paint(g, R(-1, y0 - w * n * 0.5 - 4, 10, 4, 1.5), DARK, 1.3); mark(g, E(8, y0 - w * n * 0.5 - 2, 1.6), '#ff5b50'); }
    if (d >= 4) for (const x of [-4, 3]) paint(g, E(x, 5, 3.6), ORANGE, 1.3);
    paint(g, R(1, 0, 3.4, 7, 1.5), DARK, 1.3); paws(g, c, [2, 5], [11, 2.5]);
  },
  cryomancer(g, c) {
    const [a, b, d] = c.t;
    if (d >= 3) { // lance
      const L = 25 + d * 2; paint(g, `M-9,-1.8 L10,-2.6 L10,-6 L${L},0 L10,6 L10,2.6 L-9,1.800Z`, ICE); mark(g, `M11,-3.5 L${L - 3},0 L11,0Z`, WHITE);
      if (d >= 4) for (const s of [-1, 1]) paint(g, `M9,${s * 5} L22,${s * 8.5} L7,${s * 11}Z`, '#dff8ff', 1.3);
      if (d >= 5) for (const s of [-1, 1]) paint(g, `M0,${s * 7} L${L},${s * 11.5} L-2,${s * 12}Z`, GOLD, 1.3);
    } else if (b >= 3) { // snow globe of wind
      const r = 6.5 + b * 0.8; paint(g, E(13, -2, r), '#dff6ff'); line(g, `M${13 - r + 2},-2 C10,-9 17,-8 ${13 + r - 3},-3 M${13 + r - 2},-1 C15,6 9,4 9,0`, '#45b6e6', 2); paint(g, starPath(6, 3.5, 1.3, 13, -2), WHITE, 1, 0); paint(g, R(9, r - 4, 8, 4, 1.5), c.top >= 5 ? GOLD : WOOD, 1.3);
    } else { // snowball, then a growing crystal on a stick
      if (c.top >= 1 || a >= 1) { cord(g, 'M-6,6 L12,-3', WOOD, 2.4); const s = 5 + a * 1.5 + c.top * 0.4; paint(g, `M${13 + s},${-4 - s} L${13 + s * 0.55},${-4 + s * 0.5} L13,${-4 + s * 0.7} L${13 - s * 0.6},-4 L${13 - s * 0.2},${-4 - s * 0.7}Z`, ICE); mark(g, `M${13 + s - 2},${-4 - s + 2} L13,-3 L${13 - s * 0.1},${-4 - s * 0.55}Z`, WHITE); if (a >= 3) for (const [x, y] of [[8, -12], [20, 4]]) paint(g, starPath(4, 4.2, 1.6, x, y), WHITE, 1.2, 0); }
      else { paint(g, E(11, -1, 5.5), '#eaf9ff', 1.6); mark(g, E(9.5, -2.8, 1.8), WHITE); }
    }
    paws(g, c, [2, 2], [8, 1]);
  },
  sniper(g, c) {
    const [a, b, d] = c.t, L = 29 + a * 2.4 + (d >= 3 ? -3 : 0), w = 3.7 + a * 0.55, metal = a >= 5 ? '#e9edf5' : a >= 3 ? '#5a7fae' : '#566173';
    paint(g, 'M-14,-1.5 L-3,-3 L5,-3 L5,3 L-4,3 L-13,6.500Z', d >= 3 ? DARK : WOOD); tube(g, 3, -1, L, w, metal, c.top >= 5 ? GOLD : DARK);
    if (a >= 3) for (let i = 0; i < 3 + (a - 3); i++) paint(g, R(10 + i * 5.5, -1 - w / 2 - 1.6, 2.7, w + 3.2, 1), GLOWY, 1.1);
    if (b >= 3) tube(g, 3, 4, L * 0.65, 3.2, STEEL, '#ffe14f'); else if (b >= 1) paint(g, R(12, 1.5, 8, 3, 1.3), '#ffe14f', 1.2);
    const s = 0.85 + c.top * 0.05; g.save(); g.translate(7, -5.8); g.scale(s, s); paint(g, R(-6, -2.5, 13, 5, 2), DARK, 1.4); paint(g, E(8, 0, 2, 3.6), '#ff6156', 1.3); g.restore();
    if (d >= 2) paint(g, 'M4,3 L10,3 L12,12 L7,12.500Z', d >= 5 ? GOLD : '#d6a33a', 1.4); if (d >= 4) paint(g, E(-1, 7, 4.5), GOLD, 1.4);
    paws(g, c, [-1, 3.5], [12, 2.5]);
  },
  engineer(g, c) {
    const [a, b, d] = c.t;
    if (b >= 3 && b >= a && b >= d) { const k = 1 + (b - 3) * 0.16; g.save(); g.rotate(-0.35); g.scale(k, k); cord(g, 'M-6,0 L16,0', b >= 5 ? GOLD : STEEL, 3.6); paint(g, 'M14,-3 C16,-9 24,-10 27,-6 L21,-3.5 L21,2 L27,5 C24,9 16,8 14,3Z', b >= 5 ? GOLD : STEEL); g.restore(); blit(g, glow('#7ff5ff'), 0.4); paws(g, c, [0, 1]); return; }
    if (d >= 3 && d > a) { paint(g, R(-4, -5, 14, 10, 3), '#e08a2c'); cord(g, `M9,0 L14,0`, DARK, 4); cord(g, `M24,-${7 + d} L18,-${7 + d} C10,-${6 + d} 10,${6 + d} 18,${7 + d} L24,${7 + d}`, RED, 5); line(g, `M22,-${7 + d} L24.500,-${7 + d} M22,${7 + d} L24.500,${7 + d}`, WHITE, 5); paws(g, c, [1, 3]); return; }
    paint(g, R(-5, -4.5, 15, 9, 2.5), '#e08a2c'); paint(g, 'M-3,3 L-5,10 L0,10 L2,4Z', DARK, 1.4); tube(g, 8, -1, 9 + a, 4.5 + (a >= 3 ? 2 : 0), STEEL, a >= 3 ? c.suit : DARK);
    if (a >= 2) tube(g, 6, -6.5, 10 + a, 3.7, STEEL, c.trim); if (a >= 4) paint(g, E(2, -7, 3.8), GLOWY, 1.4);
    if (b >= 1) { g.save(); g.translate(2, 6); g.rotate(0.6); cord(g, 'M0,0 L10,0', STEEL, 2.2); line(g, 'M16,-3 A4,4 0 1 0 16,3', OUTLINE, 5); line(g, 'M16,-3 A4,4 0 1 0 16,3', STEEL, 2.6); g.restore(); }
    paws(g, c, [-1, 4], [9, 3]);
  },
  pyromancer(g, c) {
    const [a, b, d] = c.t;
    if (b >= 3) { const r = 5 + b * 0.8; cord(g, 'M-7,5 L12,-1', '#7d4a2a', 2.6); paint(g, starPath(8, r + 4, r, 16, -2), b >= 5 ? GOLD : ORANGE); paint(g, E(16, -2, r - 1), '#fff3a8', 1.3); paws(g, c, [1, 2.5], [7, 1]); return; }
    const w = 7 + a * 0.8, L = 13 + a;
    paint(g, R(-8, -w / 2, L + 8, w, 2.5), a >= 3 ? c.suit : '#6a7484'); paint(g, `M${L - 1},${-w * 0.45} L${L + 7},${-w * 0.8 - a * 0.4} L${L + 7},${w * 0.8 + a * 0.4} L${L - 1},${w * 0.45}Z`, a >= 5 ? GOLD : '#d9742c');
    paint(g, `M${L + 6},-3 C${L + 11},-7 ${L + 12},-3 ${L + 17},0 C${L + 12},3 ${L + 11},7 ${L + 6},3Z`, '#ff7a22', 1.2); mark(g, E(L + 9, 0, 2.6, 1.9), '#fff0a0');
    if (a >= 5) for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.4); tube(g, 4, 0, L, 4, c.suit, GOLD); g.restore(); }
    if (d >= 2) { paint(g, R(-6, -w / 2 - 8 - d * 0.4, 14 + d, 7 + d * 0.4, 3), '#8b4d33'); paint(g, E(9 + d, -w / 2 - 4.5, 3.3 + d * 0.3), '#ff9d2e', 1.4); }
    cord(g, 'M-7,3 C-10,9 -4,10 -1,6', '#5b3420', 2); paws(g, c, [0, 4], [9, 4.5]);
  },
  tesla(g, c) {
    const [a, b, d] = c.t, col = b >= 3 ? GLOWY : d >= 3 ? '#ff8fe0' : '#ffe14f';
    if (d >= 3) { cord(g, 'M-6,4 L10,0', DARK, 3); paint(g, `M8,-4 L${26 + d * 2},0 L8,4Z`, col); if (d >= 5) for (const s of [-1, 1]) paint(g, `M6,${s * 5} L${26},${s * 9} L5,${s * 9}Z`, col, 1.3); }
    else { cord(g, 'M-6,4 L9,-2', DARK, 3); const n = 2 + (a >= 3 ? 1 : 0); for (let i = 0; i < n; i++) paint(g, E(9 + i * 3.2, -2 - i * 1.2, 1.8, 4.5 - i * 0.5, -0.3), i % 2 ? '#d9702a' : '#f7a14e', 1.2); paint(g, E(12 + n * 3, -3 - n * 1.2, 4 + c.top * 0.6), col, 1.5); mark(g, E(11 + n * 3, -4.5 - n * 1.2, 1.3), WHITE); }
    paws(g, c, [1, 2.5]);
  },
  assassin(g, c) {
    const [a, b, d] = c.t;
    if (b >= 2) { const r = 6 + b * 0.9; for (const [x, y, k] of b >= 4 ? [[18, -2, 0.95], [9, 9, 0.65], [25, 10, 0.65]] : [[16, -3, 1]]) { g.save(); g.translate(x, y); g.scale(k, k); paint(g, starPath(4, r + 2.5, r * 0.34, 0, 0, 0.4), b >= 5 ? '#b98aff' : b >= 3 ? '#9be24a' : STEEL); paint(g, E(0, 0, 1.9), DARK, 1, 0); g.restore(); } paws(g, c, [6, 0]); return; }
    const L = 18 + a * 2.4 + d;
    blade(g, 5, -2, L, 2.3 + a * 0.45, a >= 5 ? '#ff5a6e' : d >= 5 ? GOLD : '#eef4fa'); line(g, `M7,-2 L${L},-2.2`, 'rgba(90,110,130,0.5)', 1); paint(g, R(2.5, -6.5, 3.2, 9, 1.3), c.top >= 3 ? c.trim : '#c23a55', 1.3);
    if (d >= 1 || a >= 2) { g.save(); g.translate(-2, 7); g.rotate(0.35); blade(g, 3, 0, 11 + d * 1.5, 1.9, '#eef4fa'); paint(g, R(1, -3, 2.5, 6, 1), c.trim, 1.1); g.restore(); }
    cord(g, 'M-4,-1.8 L3,-2', DARK, 2.4); paws(g, c, [0, -1]);
  },
  medic(g, c) {
    const [a, b, d] = c.t;
    if (d >= 3) { const r = 6 + d * 0.7; cord(g, 'M-6,8 L11,-4', GOLD, 2.4); paint(g, starPath(8, r + 4, r * 0.8, 14, -7), '#fff3a8'); paint(g, E(14, -7, r * 0.6), d >= 5 ? '#c9a0ff' : WHITE, 1.3); paws(g, c, [1, 3]); return; }
    if (b >= 2) { const n = b >= 4 ? 2 : 1; for (let i = 0; i < n; i++) { const y = n > 1 ? i * 9 - 5 : 0; paint(g, R(-5, y - 1.3, 6, 2.6, 1), STEEL, 1.2); paint(g, R(-6.5, y - 4, 2.6, 8, 1), RED, 1.2); paint(g, R(0, y - 4 - b * 0.3, 15 + b, 8 + b * 0.6, 2), '#f2fdff', 1.5, 0); mark(g, R(5, y - 2.8 - b * 0.3, 9 + b, 5.6 + b * 0.6, 1), b >= 5 ? '#ff6fae' : '#45e0c0'); line(g, `M${15 + b},${y} L${25 + b},${y}`, OUTLINE, 2.8); line(g, `M${15 + b},${y} L${24 + b},${y}`, WHITE, 1); } paws(g, c, [3, 5]); return; }
    paint(g, R(1, -4, 17 + a, 13 + a * 0.6, 3), a >= 5 ? '#fff0c0' : '#ffffff'); cord(g, `M6,-4 C6,-9 13,-9 13,-4`, '#c23a44', 1.7); const m = 9.5 + a / 2, y = 2.5 + a * 0.3; mark(g, R(m - 1.7, y - 5, 3.4, 10, 0.5), RED); mark(g, R(m - 5, y - 1.7, 10, 3.4, 0.5), RED); paws(g, c, [2, 0]);
  },
  ranger(g, c) {
    g.translate(8.5, 0.5);
    const [a, b, d] = c.t, r = 12 + c.top * 0.7, col = c.top >= 5 ? (b >= 5 ? '#6ccb3f' : GOLD) : c.top >= 3 ? c.suit : WOOD, n = a >= 5 || b >= 4 ? 3 : a >= 2 || d >= 3 ? 2 : 1;
    cord(g, `M0,${-r} C${r * 0.35},${-r} ${r * 0.8},${-r * 0.5} ${r * 0.62},0 C${r * 0.8},${r * 0.5} ${r * 0.35},${r} 0,${r}`, col, 3 + c.top * 0.2); line(g, `M0,${-r} L-4,0 L0,${r}`, CREAM, 1.3);
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i - (n - 1) / 2) * 0.2); line(g, `M-5,0 L${r + 5},0`, OUTLINE, 3.4); line(g, `M-5,0 L${r + 5},0`, CREAM, 1.5); paint(g, `M${r + 3},-3.5 L${r + 11},0 L${r + 3},3.500Z`, b >= 1 ? '#7bd64a' : d >= 3 ? ORANGE : STEEL, 1.3); paint(g, 'M-6,-2.8 L0,0 L-6,2.800Z', RED, 1); g.restore(); }
    paws(g, c, [-3, 0], [r * 0.62, 2]);
  },
  trapper(g, c) {
    const [a, b, d] = c.t, r = 7.5 + c.top * 0.8, x = 10;
    if (b >= 3 || (b > a && b > d)) { const p = new Path2D(); for (let i = 0; i <= 14; i++) { const q = Math.PI * (1 + i / 14); p[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * (i % 2 ? r - 2 : r + 5), Math.sin(q) * (i % 2 ? r - 2 : r + 5) + 2); } for (let i = 0; i <= 14; i++) { const q = Math.PI * i / 14; p.lineTo(x + Math.cos(q) * (r + 4), 2 + Math.sin(q) * 4.5); } p.closePath(); paint(g, p, b >= 5 ? GOLD : STEEL); paint(g, E(x, 3, 4, 2), RED, 1.2); }
    else { paint(g, starPath(8, r + 4, r - 1, x, 0), d >= 3 ? GOLD : STEEL); paint(g, E(x, 0, r - 0.5), a >= 5 ? '#6a35c9' : a >= 3 ? RED : DARK); paint(g, E(x, 0, r * 0.4), a >= 5 ? GLOWY : '#ffe14f', 1.2); if (d >= 1) mark(g, starPath(5, 3.3, 1.4, x, 0), '#b5651a'); }
    paws(g, c, [3, 4], [16, 5]);
  },
  sunweaver(g, c) {
    g.translate(3, 1);
    const [a, b, d] = c.t, r = 7.5 + c.top * 0.45, glass = d >= 3 ? '#8ff5e2' : b >= 3 ? '#ffd1f0' : '#fff2a0';
    cord(g, 'M-6,6 L6,1', WOOD, 2.6);
    if (c.top >= 3) paint(g, starPath(12, r + 6, r, 13, -2), '#ff9d2e'); 
    paint(g, E(13, -2, r), GOLD); paint(g, E(13, -2, r - 2.7), glass, 1.3); mark(g, E(10.5, -5, 2, 2.8, 0.6), WHITE);
    if (a >= 3) for (const q of a >= 5 ? [-1, 0, 1] : [0]) gem(g, 13 + r + 5, -2 + q * 9, 4, '#fff7c0', 1.3);
    paws(g, c, [2, 3]);
  },
  warden(g, c) {
    const [a, b, d] = c.t, h = 15 + a * 1.7, w = 11 + a * 0.9, y = -9;
    if (b >= 1) { const k = 0.8 + b * 0.09; g.save(); g.translate(9, 9); g.scale(k, k); paint(g, 'M-9,-9 Q0,-13 9,-9 C10,1 6,8 0,11 C-6,8 -10,1 -9,-9Z', b >= 5 ? GOLD : b >= 3 ? c.suits[1] : '#6b8ac0'); mark(g, starPath(4, 4.5, 1.9, 0, -1), WHITE); g.restore(); }
    g.save(); g.rotate(-0.45); cord(g, 'M-8,0 L17,0', WOOD, 3.4); const head = a >= 5 ? GOLD : a >= 3 ? c.suit : d >= 3 ? '#8a5ad0' : '#8794a8';
    paint(g, R(14, -h / 2, w, h, 2.5), head); paint(g, R(13, -h / 2 - 1.5, w + 2, 3.7, 1.2), c.trim, 1.3); paint(g, R(13, h / 2 - 2.2, w + 2, 3.7, 1.2), c.trim, 1.3); if (a >= 3) line(g, `M17,-4 L21,0 L18,4`, a >= 5 ? '#ff7a22' : GOLD, 2); if (d >= 1) mark(g, E(14 + w / 2, 0, 2.5), d >= 3 ? '#e6b3ff' : ORANGE); g.restore();
    paws(g, c, [0, 0], [7, -2.5]);
  },
  summoner(g, c) {
    const [a, b, d] = c.t, col = b >= 3 ? '#ff7a4c' : d >= 3 ? '#b98aff' : a >= 3 ? '#8fd15a' : '#4cf0d6', r = 4.8 + c.top * 0.45;
    g.translate(3, 2);
    cord(g, 'M-7,10 L10,-6', c.top >= 5 ? GOLD : WOOD, 2.6); cord(g, `M${8 - r * 0.4},${-3 - r} C${4 - r * 0.2},${-16 - r} ${22 + r * 0.6},${-16 - r} ${17 + r * 0.6},-5`, c.top >= 5 ? GOLD : WOOD, 2.2); paint(g, E(12.5, -9 - r * 0.3, r), col, 1.5); mark(g, E(11, -11 - r * 0.3, 1.5), WHITE); paws(g, c, [0, 3]);
  },
  chronomancer(g, c) {
    g.translate(3, 1);
    const [a, b, d] = c.t, r = 6 + c.top * 0.4;
    cord(g, 'M-7,10 L10,-5', d >= 3 ? '#5b4a86' : WOOD, 2.6); paint(g, E(13, -8, r), c.top >= 5 ? GOLD : '#e0a53a'); paint(g, E(13, -8, r - 2.3), d >= 3 ? '#33245c' : CREAM, 1.2); line(g, `M13,-8 L${13 + r * 0.45},-8 M13,-8 L13,${-8 - r * 0.5}`, d >= 3 ? '#e6b3ff' : OUTLINE, 1.8);
    if (b >= 2) for (const s of [1]) paint(g, `M${13 + s * r},-9 L${13 + s * (r + 9)},-16 L${13 + s * (r + 7)},-6Z`, GLOWY, 1.2); if (a >= 3) paint(g, R(9, -8 - r - 4, 8, 4, 1.2), GOLD, 1.2); paws(g, c, [0, 3]);
  },
  alchemist(g, c) {
    const [a, b, d] = c.t, col = d >= 3 ? GOLD : b >= 3 ? '#b05cf0' : a >= 3 ? '#ff6fae' : '#8ce83a';
    if (b >= 4) { tube(g, -4, -2, 24 + b, 9, '#5d8f49', c.trim); paint(g, E(2, -9, 5), col, 1.5); paws(g, c, [2, 4], [12, 4]); return; }
    flask(g, 14, 0, 6 + c.top * 0.5, col); if (c.top >= 2) flask(g, 3, 7, 4 + c.top * 0.3, a >= d ? '#ff9ad0' : '#5fe0ff'); paws(g, c, [7, 3]);
  },
  commander(g, c) {
    const [a, b, d] = c.t, k = 1 + c.top * 0.09, cloth = c.top >= 1 ? c.suit : RED;
    cord(g, `M3,13 L3,${-27 - c.top}`, c.top >= 5 ? GOLD : WOOD, 2.4); g.save(); g.translate(4, -26 - c.top); g.scale(k, k); paint(g, 'M0,0 Q8,-4 14,0 T27,0 L22,7 L26,14 Q20,16 14,13 T0,14Z', cloth); mark(g, starPath(5, 4.7, 2, 11, 6.5), c.top >= 3 ? GOLD : CREAM); g.restore(); if (c.top >= 4) paint(g, `M0,${-28 - c.top} L3,${-36 - c.top} L6,${-28 - c.top}Z`, GOLD, 1.3);
    if (a >= 4) { paint(g, 'M7,3 L21,-4 L21,11Z', GOLD, 1.5); } paws(g, c, [3, 3]);
  },
  refinery() {},
  gunboat() {},
  pilot() {}
};

/** Distance from the grip to where shots leave. */
export const TIPS = {
  marksman: (t) => 26 + t[1] * 2.8, hedgehog: (t, top) => 18 + top, artillery: (t) => 28 + t[1] * 3, cryomancer: (t) => (t[2] >= 3 ? 26 + t[2] * 2 : 14), sniper: (t) => 33 + t[0] * 2.4, engineer: (t) => 20 + t[0],
  pyromancer: (t) => (t[1] >= 3 ? 18 : 24 + t[0]), tesla: (t) => (t[2] >= 3 ? 34 : 20), assassin: () => 20, medic: () => 22, ranger: (t, top) => 30 + top, trapper: () => 14, sunweaver: () => 15, summoner: () => 14, chronomancer: () => 14, alchemist: () => 14
};

