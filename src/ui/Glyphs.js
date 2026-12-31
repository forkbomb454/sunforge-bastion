// Hand-drawn picture icons for powers, map devices and relics: flat paint inside the same ink outline as the units on the field.

import { OUTLINE } from '../render/SpriteKit.js';

const Y = '#ffc233', O = '#f27a30', R = '#dd4538', B = '#4a9fdc', C = '#b4e8f7', T = '#30b5a4', G = '#74c24c', V = '#7d62c4', S = '#cfd4da', D = '#66707f', W = '#fff6df', N = '#96623a';

const p = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const c = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
/** A painted stroke with an ink edge. */
const l = (d, color, w = 2.6) => `<path d="${d}" fill="none" stroke-width="${w + 3.4}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
/** Plain ink detail. */
const i = (d, w = 2) => `<path d="${d}" fill="none" stroke-width="${w}"/>`;
/** Paint without an outline, for highlights and shade. */
const h = (d, fill, o = 1) => `<path d="${d}" fill="${fill}" stroke="none" opacity="${o}"/>`;
const turn = (deg, body, x = 16, y = 16) => `<g transform="rotate(${deg} ${x} ${y})">${body}</g>`;
const at = (x, y, k, body) => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;

const arrow = (head = S) => l('M16 28V9', N, 2) + p('M16 2.5 21 10.5H11Z', head) + p('M13 28.5V23l3 2 3-2v5.5l-3-1.8z', R);
const bolt = (fill = Y) => p('M18.5 2.5 6.5 18h8L12 29.5 25.5 13h-8z', fill) + h('M17 6.5 10 16h2.6l5-7z', '#fff', 0.55);
const flame = (a = O, b = Y) => p('M17 2.5c1 5-2.4 6.8-4.6 10C10.8 11.5 10.5 10 10.6 8.6 7.2 11.7 5.5 15.4 5.5 19 5.5 25 10 29.5 16 29.500S26.5 25 26.5 19C26.5 12 21 8.5 17 2.500z', a) + h('M16.2 14.500c.6 3-4.7 4.5-4.7 9 0 2.6 2 4.5 4.5 4.500s4.7-1.9 4.7-4.700c0-3.6-3-5-4.5-8.800z', b);
const flake = (color = C) => [0, 60, 120].map(a => turn(a, l('M16 3.500V28.500M12 6.500l4 3.5 4-3.500M12 25.500l4-3.5 4 3.5', color, 2))).join('');
const shield = (fill = B) => p('M16 2.5 27 6.500v8.500c0 7-4.6 12-11 14.500C9.6 27 5 22 5 15V6.500z', fill) + h('M16 5.500v20.700C11 24 7.7 20 7.7 14.800V8.500z', '#fff', 0.28);
const skull = p('M16 3C9.5 3 5 7.4 5 13.200c0 3.5 1.6 6.2 4.2 8V26c0 1.2.9 2 2 2h9.600c1.1 0 2-.8 2-2v-4.800c2.6-1.8 4.2-4.5 4.2-8C27 7.4 22.5 3 16 3z', W) + `<g stroke="none" fill="${OUTLINE}"><circle cx="11.4" cy="14" r="3"/><circle cx="20.6" cy="14" r="3"/><path d="m16 17.5 1.7 3.400h-3.400zM12.6 24h1.600v4h-1.600zM17.8 24h1.600v4h-1.600z"/></g>`;
const sun = (core = Y) => Array.from({ length: 8 }, (_, n) => turn(n * 45, p('M16 1.5 19 8.500h-6z', O))).join('') + c(16, 16, 7.6, core) + h('M11.3 15a5 5 0 0 1 4.7-4.700v2.200a3 3 0 0 0-2.6 2.500z', '#fff', 0.8);
const bomb = l('M20.5 9.500c1-3 3-4 5.5-3.5', N, 1.8) + p('M17.5 7.5 23.5 12l-2.4 3-6-4.500z', D) + c(13.5, 19, 9.5, D) + h('M7.3 18a6.5 6.5 0 0 1 5-5.300l.5 2.100a4.5 4.5 0 0 0-3.3 3.600z', '#fff', 0.55) + p('m27 1.5 1 2.6 2.5 1-2.5 1.1-1 2.5-1.1-2.5-2.5-1.1 2.5-1z', Y);
const burst = p('m16 1.5 3.3 6.3 6.6-2.7-1.7 6.9 6.3 2.7-5.5 4.2 2.8 6.5-7-.6-2.3 5.7-4-5-6 3 .4-6.7-6.9-1.7 5-4.7-3-6.1 6.9.7z', O) + p('m16 9.5 1.9 3.5 3.7-.7-1.2 3.5 2.9 2.3-3.7.9-.4 3.7-3-2.3-3.3 1.8.4-3.7-3.4-1.6 3.2-1.9-.6-3.700z', Y);
const clock = (face = W) => c(16, 17, 11.5, face) + p('M13 1.800h6v3.700h-6z', Y) + i('M16 10v7l4.5 3', 2.6);
const coins = p('M4.5 20v4.500c0 2 3.6 3.5 8 3.500s8-1.5 8-3.500V20z', '#e0982a') + `<ellipse cx="12.5" cy="20" rx="8" ry="3.5" fill="${Y}"/>` + p('M11.5 9.500V14c0 2 3.6 3.5 8 3.500s8-1.5 8-3.500V9.500z', '#e0982a') + `<ellipse cx="19.5" cy="9.5" rx="8" ry="3.5" fill="${Y}"/>`;
const gear = (fill = S) => Array.from({ length: 8 }, (_, n) => turn(n * 45, p('M13.2 2h5.600v6h-5.600z', fill))).join('') + `<circle cx="16" cy="16" r="9.6" fill="${fill}"/>` + c(16, 16, 3.8, OUTLINE);
const bot = (body = Y, eye = R) => i('M16 6V2.5') + p('M6 11.500h20v13H6z', body) + p('M9 6h14v5.500H9z', S) + c(16, 18, 4, W) + c(16, 18, 1.4, eye) + p('M3 14h3v7H3zM26 14h3v7h-3zM9 24.500h4.500V29H9zM18.5 24.500H23V29h-4.500z', D);
const eye = (iris = R) => p('M2 16C5.5 9.5 10.5 6.5 16 6.500S26.5 9.5 30 16c-3.5 6.5-8.5 9.5-14 9.500S5.5 22.5 2 16z', W) + c(16, 16, 6, iris) + `<circle cx="16" cy="16" r="2.3" fill="${OUTLINE}" stroke="none"/><circle cx="14" cy="13.7" r="1.3" fill="#fff" stroke="none"/>`;
const cloud = (fill = S) => p('M9 20.500a6 6 0 0 1-.5-12A8 8 0 0 1 23.6 9a5.8 5.8 0 0 1-.6 11.500z', fill) + h('M9.5 10.800a5.8 5.8 0 0 1 9-3.4 7 7 0 0 0-7.3 5z', '#fff', 0.7);
const flask = (fluid = G) => p('M12 3h8v3h-1v6l7 12.500c1 2-.3 4.5-2.7 4.500H8.700C6.3 29 5 26.5 6 24.500L13 12V6h-1z', W) + h('M11 18.500h10l3.7 6.700c.6 1.2-.1 2.5-1.5 2.500H8.800c-1.4 0-2.1-1.3-1.5-2.500z', fluid) + `<g stroke="none" fill="#fff" opacity=".75"><circle cx="13" cy="24" r="1.5"/><circle cx="18" cy="21.7" r="1.1"/></g>`;
const mountain = (a, snow) => p('M2 27 12 8.500l5 8 3.5-5L30 27z', a) + p('m12 8.5 4 6.5-2.5-.7-1.8 2-1.7-2.3-2.4 1.400z', snow);

/** One picture per power, device or relic, keyed by its own id. */
const ART = {
  // Heroes
  vance_volley: turn(28, at(-4, 0, 0.92, arrow()) + at(7, 2.5, 0.92, arrow())),
  vance_barrage: burst,
  vance_ult: shield() + p('m16 8.5 1.9 4.1 4.5.5-3.3 3 .9 4.4-4-2.2-4 2.2.9-4.4-3.3-3 4.5-.5z', Y),
  lyra_lance: turn(45, p('M16 1.5 20.5 13 18 29.500h-4L11.5 13z', C) + h('M16 4.500V28h-1.300L13 13.200z', '#fff', 0.8)),
  lyra_nova: Array.from({ length: 6 }, (_, n) => turn(n * 60, p('M16 1.5 19.3 8.5 16 13l-3.3-4.500z', C))).join('') + c(16, 16, 3.4, W),
  lyra_ult: flake(),
  kaelith_flare: flame(),
  kaelith_meteor: p('M29.5 2.5 22 17l-3-1-7-7-1-2.500z', O) + p('m27 5-7 10-3.5-3.500z', Y) + c(12, 20, 8.5, N) + `<g fill="${OUTLINE}" stroke="none" opacity=".45"><circle cx="9.5" cy="18.5" r="2"/><circle cx="14.5" cy="22.5" r="1.6"/><circle cx="14" cy="16.7" r="1.1"/></g>`,
  kaelith_ult: sun(),
  orin_mint: coins,
  orin_triage: p('M16 28.500C7.5 22.5 3 18 3 12.2 3 8 6 5 9.7 5c2.6 0 5 1.4 6.3 3.900C17.3 6.4 19.7 5 22.3 5 26 5 29 8 29 12.200c0 5.8-4.5 10.3-13 16.300z', G) + p('M13.8 10.500h4.400v3.700H22v4.400h-3.800v3.700h-4.400v-3.700H10v-4.400h3.800z', W),
  orin_ult: p('M4 10.5 9.5 16 16 5.5 22.5 16 28 10.5 25.5 26h-19z', Y) + p('M6.5 23.500h19v4.500h-19z', O) + c(16, 18.5, 2.4, R),
  tinker_bot: bot(),
  tinker_over: bolt(),
  tinker_ult: bot(O, Y) + p('M9 6 6 2.500M23 6l3-3.5', 'none'),
  vespera_mark: eye(V),
  vespera_blink: turn(40, p('M16 1.5 19 7v12.500h-6V7z', S) + p('M9.5 19.500h13V23h-13z', V) + p('M14 23h4v7h-4z', N)) + h('M16 6v12h-1.200V7.500z', '#fff', 0),
  vespera_ult: sun(Y).replace(`<circle cx="16" cy="16" r="7.6" fill="${Y}"/>`, `<circle cx="16" cy="16" r="7.6" fill="${Y}"/><circle cx="18" cy="16" r="6.6" fill="#3a2c5c"/>`),
  zephyr_arc: cloud() + at(8, 13.5, 0.62, bolt()),
  zephyr_vortex: l('M27.5 13C26 6.5 20.5 3.5 15 4.5 8.5 5.7 4.5 11 5 17c.5 5.5 5 9.5 10.5 9.5 5 0 9-3.5 9-8.2 0-4.2-3.2-7.3-7.2-7.3-3.5 0-6.3 2.5-6.3 5.8 0 2.7 2 4.7 4.7 4.7', T, 2.8),
  zephyr_ult: at(-5, 4, 0.72, bolt()) + at(14, 4, 0.72, bolt()) + at(3, 1, 0.82, bolt(W)),
  malakor_haste: p('M3 6.5 14.5 16 3 25.500zM15.5 6.5 27 16l-11.5 9.500z', T) + p('M26.5 6.500H30v19h-3.500z', T),
  malakor_rewind: `<g transform="translate(32 0) scale(-1 1)">${p('M3 6.5 14.5 16 3 25.500zM15.5 6.5 27 16l-11.5 9.500z', V) + p('M26.5 6.500H30v19h-3.500z', V)}</g>`,
  malakor_ult: p('M9 5.500c0 5.5 5 7.5 5 10.500s-5 5-5 10.500h14c0-5.5-5-7.5-5-10.500s5-5 5-10.500z', C) + h('M11.5 24.800c.6-2.8 3-3.6 4.5-5.2 1.5 1.6 3.9 2.4 4.5 5.200zM12.5 10.500h7c-.9 1.8-2.6 2.8-3.5 4.3-.9-1.5-2.6-2.5-3.5-4.300z', Y) + p('M6.5 2.500h19V6h-19zM6.5 26h19v3.500h-19z', N),

  // Map devices
  sun_bell: p('M14 2.500h4V6h-4z', O) + p('M16 5c5.5 0 8 4 8 9.5 0 4.5 1.5 6.5 3.5 8.500h-23C6.5 21 8 19 8 14.5 8 9 10.5 5 16 5z', Y) + h('M11 16c0-4 .8-6.7 3-8.3-1 3-1 7.3-1.8 12.300h-2c.6-1.3.8-2.5.8-4z', '#fff', 0.7) + p('M13 23h6c0 3-1 5-3 5s-3-2-3-5z', O),
  waterwheel: p('M16 2.500c5 7 9.5 11.5 9.5 17 0 5.5-4.2 9.5-9.5 9.500S6.5 25 6.5 19.500c0-5.5 4.5-10 9.5-17z', B) + h('M10 19.500c0-2.5 1.7-5 3.5-7.5-.4 3.5-.6 7 1.5 11-3 .2-5-1.5-5-3.500z', '#fff', 0.6),
  harvest_gust: p('M4 27C3.5 14 11 5 28 4c-.5 16-8 24-19.5 21.500z', O) + i('M4 28.500C8 20 14 13.5 22 9.5') + i('M12.5 18.5 12 12.500M15.5 15.500l6 1.5', 1.8),
  quarry_gate: l('M16 29v-9M16 20 8 9M16 20l8-11', S, 3) + p('m4.5 3.5 8 .5L6 11z', Y) + p('m27.5 3.5-8 .5L26 11z', R),
  avalanche: mountain(D, W) + c(6, 25, 3.6, W) + c(13, 26.5, 2.8, W) + c(20, 25.5, 3.4, W),
  steam_vent: gear() + at(9, 9, 0.44, cloud(W)),
  spore_cloud: cloud(G) + `<g>${c(8, 25.5, 2.2, G)}${c(16, 27, 2.6, G)}${c(24, 25, 1.9, G)}</g>` + `<g fill="${OUTLINE}" stroke="none"><circle cx="12.5" cy="13.5" r="1.7"/><circle cx="19" cy="13.5" r="1.7"/></g>`,
  solar_lens: l('M22 22l7 7', N, 3.2) + c(14, 14, 11, Y) + c(14, 14, 7.6, C) + h('M9 13.500A5.3 5.3 0 0 1 14.5 8.700v2.200a3 3 0 0 0-3.2 2.900z', '#fff', 0.9),
  eruption: p('M13 12c-1-3 .5-5-1-8.5 3 1 4 2.5 4.5 4.500C17.5 6 19 5 21 4.500c-1 3 .5 5-1.5 7.500z', O) + p('M12 11.500h8L29 28.500H3z', N) + h('m13 12.5 1.5 5 1.7-2 1.8 6 1.7-9z', O),
  bastion_mortar: turn(-40, p('M9.5 5h13l-1.5 17h-10z', D) + p('M8 3h16v4.500H8z', S), 16, 14) + c(12, 24.5, 4.8, N) + c(12, 24.5, 1.3, OUTLINE),
  grid_emp: c(16, 16, 13, '#3d4c66') + at(4.6, 4.8, 0.7, bolt()),
  eclipse_rewind: clock('#cbbcf0') + p('M2.5 9.5 11 7.5 9 15.500z', V),

  // Tower powers
  volley_surge: at(-5.5, 0, 0.95, arrow(Y)) + at(7, 0, 0.95, arrow(Y)),
  carpet_barrage: bomb,
  quill_storm: Array.from({ length: 8 }, (_, n) => turn(n * 45, p('M16 .8 18.2 11h-4.4z', W))).join('') + c(16, 16, 6.4, N) + h('M12 14.500a4.5 4.5 0 0 1 4-3v1.800a3 3 0 0 0-2.3 1.800z', '#fff', 0.6),
  broadside: p('M3 17.500h26l-4 9.500H7z', N) + p('M14.500 4h3v13.500h-3z', S) + p('M17.500 4.500 26 8l-8.5 4z', R) + `<g fill="${OUTLINE}" stroke="none"><circle cx="10.5" cy="22" r="1.8"/><circle cx="16" cy="22" r="1.8"/><circle cx="21.5" cy="22" r="1.8"/></g>`,
  strafe_run: at(0, 0, 0.8, p('M16 1.5c2 0 3 2.5 3 5.500v4.500l11 5.500v3.500l-11-2.500v6l3.5 2.500v2.500L16 28l-6.5 1.500V27l3.5-2.500v-6L2 21v-3.500l11-5.500V7c0-3 1-5.5 3-5.500z', R) + c(16, 8.500, 2, C)) + l('M27.5 18v5M22.5 24v5M27.5 26v3.5', Y, 1.6),
  bomb_run: at(3, -1, 0.72, p('M16 1.5c2 0 3 2.5 3 5.500v4.500l11 5.500v3.500l-11-2.500v6l3.5 2.500v2.500L16 28l-6.5 1.500V27l3.5-2.500v-6L2 21v-3.500l11-5.500V7c0-3 1-5.5 3-5.500z', S) + c(16, 8.500, 2, C)) + at(7, 18.5, 0.42, bomb) + at(-0.5, 16, 0.42, bomb),
  frost_nova: flake(W),
  overclock: turn(45, p('M12.8 13.500h6.400V28a3.2 3.2 0 0 1-6.4 0z', S) + p('M10 2.500v6l3 2.500h6l3-2.500v-6c3 1.5 4.5 4 4.5 7 0 4-3.5 7-10.5 7s-10.5-3-10.5-7c0-3 1.5-5.5 4.5-7z', S)),
  acid_surge: flask(),
  rally_call: p('M3 13.5 21 5.500v17L3 16.500z', Y) + p('M21 3.500c4 1.5 6.5 5.5 6.5 10.500S25 23 21 24.500z', O) + p('M7 17.8 13.5 20v4c0 2-1.3 3-3 3-2 0-3.5-1.3-3.5-3.500z', N),
  supply_drop: p('M4 12.500C4 6.5 9 2.5 16 2.500s12 4 12 10c-2.5-1.7-5.5-1.7-8 0-2.5-1.7-5.5-1.7-8 0-2.5-1.7-5.5-1.7-8 0z', R) + i('M4.5 12.5 11 20M27.5 12.5 21 20M12 12.500l1 7M20 12.500l-1 7', 1.6) + p('M9.5 19.500h13v10h-13z', N) + i('M9.5 24.500h13', 1.8),
  meteor_shower: null,
  chain_surge: c(16, 16, 9.5, C) + c(16, 16, 5, W) + l('M3 9l4 2-1.5 4M29 23l-4-2 1.5-4M22.5 3l-2 4', Y, 1.8),
  bank_payout: p('M4 7.500h24V26H4z', D) + c(16, 16.7, 6.4, S) + i('M16 12v9.500M11.3 16.700h9.4', 1.8) + c(16, 16.7, 2, Y) + p('M6.5 26H11v3H6.500zM21 26h4.500v3H21z', N),
  shadow_mark: skull,
  aegis_restore: shield(T) + p('M13.8 8.500h4.400v4H22v4.400h-3.800v4h-4.400v-4H10v-4.400h3.800z', W),
  summon_titan: p('M9 3h14v9.500H9z', D) + p('M4 11h24v10.500h-5V29h-5.500v-5h-3v5H9v-7.500H4z', '#8a93a3') + `<g stroke="none" fill="${O}"><path d="M11.5 6.500h3.500V9h-3.500zM17 6.500h3.500V9H17z"/></g>` + p('m16 13.5 2.5 3-2.5 3-2.5-3z', O),
  arrow_rain: turn(180, at(-6, 4, 0.78, arrow()) + at(4, -1, 0.78, arrow()) + at(14, 4, 0.78, arrow())),
  mine_field: Array.from({ length: 8 }, (_, n) => turn(n * 45, p('M14.5 2.500h3v6h-3z', S))).join('') + c(16, 16, 9.5, D) + c(16, 16, 3.6, R) + h('M10 15a6 6 0 0 1 5-5v1.900a4 4 0 0 0-3.2 3.100z', '#fff', 0.5),
  chrono_freeze: clock(C) + `<g opacity=".95">${at(18, 17, 0.42, flake(W))}</g>`,
  solar_flare: sun(W),
  seismic_shock: p('M2 14h11l-2 5 4 3-2.5 7H2z', N) + p('M30 14H17l-2 4.5 4.5 3.5-2 7H30z', N) + p('M12.5 2.500h7v5H24l-8 6-8-6h4.500z', Y),

  // Relics
  relic_catalyst: at(-3, 0, 0.8, flame()) + at(12, 11, 0.62, flake()),
  relic_voltaic: p('M8 25h16v4.500H8z', N) + p('M13.5 12h5v13h-5z', S) + i('M11 15.500h10M11 19h10M11 22.500h10', 2.6) + c(16, 8, 5.8, Y) + l('M25 4l3 2.5-2.5 3M7 4 4 6.500l2.5 3', C, 1.4),
  relic_munitions: at(-4, 2, 0.9, arrow(O)) + at(6, 0, 0.9, arrow(S)) + at(0, 0, 1, ''),
  relic_bounty: c(16, 20, 9.5, Y) + c(16, 20, 5.2, W) + p('M11 3h10l3 5-8 6-8-6z', R) + h('M12 4.500h4L12.5 8H10z', '#fff', 0.55),
  relic_architect: p('M5 4h19c2 0 3 1 3 3v21H8c-2 0-3-1-3-3z', '#3f7fc4') + `<g stroke="#fff" fill="none" stroke-width="1.7"><path d="M9.5 22.500V15l6.5-5.5 6.5 5.500v7.500z"/><path d="M14 22.500V18h4v4.5"/></g>`,
  relic_ward: p('M12 2.500h8V6h-8z', S) + p('M8 6h16v23H8z', '#34445c') + p('M10.5 14h11v12.500h-11z', T) + h('M11.5 15h3v10.500h-3z', '#fff', 0.5),
  relic_venom: flask(V),
  relic_haste: gear(T) + i('M16 8v8l5 3', 0),
  relic_crit: c(16, 16, 12.5, W) + c(16, 16, 7.8, R) + c(16, 16, 3, W) + l('M16 1v6M16 25v6M1 16h6M25 16h6', S, 1.6),
  relic_titan: turn(45, p('M16 0 19.5 5v14h-7V5z', S) + p('M8 19h16v3.500H8z', Y) + p('M14 22.500h4v7h-4z', R)) + turn(-45, p('M16 0 19.5 5v14h-7V5z', S) + p('M8 19h16v3.500H8z', Y) + p('M14 22.500h4v7h-4z', R)),
  relic_summon: bot(T, O),
  relic_highground: mountain(G, W) + l('M20 14V3', N, 1.6) + p('M20 2.5 29 6l-9 3.500z', R)
};
ART.meteor_shower = at(-1.5, 9.5, 0.66, ART.kaelith_meteor) + at(12, -1.5, 0.66, ART.kaelith_meteor);

/** Interface pictures that belong to the same set. */
const UI = {
  core: `<path d="M16 2 27.5 9v14L16 30 4.5 23V9z" fill="${O}"/>` + p('M16 7.5 22.8 11.700v8.600L16 24.500l-6.8-4.200v-8.600z', Y) + h('M16 9.500v5.700l-5 3v-5.500z', '#fff', 0.65),
  gold: c(16, 16, 12.5, Y) + `<circle cx="16" cy="16" r="8.3" fill="#e89a26" stroke="#a4620f" stroke-width="1.6"/>` + `<path d="m16 10.5 1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="${W}" stroke="none"/>`,
  medal: p('M8 2.500h6l2 5 2-5h6l-4.5 11h-7z', R) + c(16, 20, 9, Y) + `<path d="m16 14.5 1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="${W}" stroke="none"/>`,
  trophy: l('M8 7H3.500c0 5 1.8 8 5.5 8.500M24 7h4.500c0 5-1.8 8-5.5 8.5', Y, 2) + p('M7.5 3h17c0 9-1.5 15-6 17v4h4.500v5H9v-5h4.500v-4c-4.5-2-6-8-6-17z', Y) + h('M10.5 5.500h3c0 5 .4 9 2 12-3.3-1.5-4.8-6-5-12z', '#fff', 0.6),
  gear: gear(),
  skull,
  book: p('M4 5.500C8 3.5 12.5 4 16 7c3.5-3 8-3.5 12-1.500V26c-4-1.8-8.5-1.3-12 1.5-3.5-2.8-8-3.3-12-1.500z', W) + i('M16 7v20.5') + `<g stroke="#a98a58" fill="none" stroke-width="1.7"><path d="M7.5 10.500c2-.6 3.8-.4 5.5.5M7.5 15c2-.6 3.8-.4 5.5.5M24.5 10.500c-2-.6-3.8-.4-5.5.5M24.5 15c-2-.6-3.8-.4-5.5.5"/></g>`,
  hammer: turn(40, p('M14 12h4v17.500h-4z', N) + p('M6 3.500h17.500l3 4-3 4.500H6z', S) + h('M8 5.500h14v2H8z', '#fff', 0.6)),
  sun: sun(),
  heart: p('M16 28.5C7.5 22.5 3 18 3 12.2 3 8 6 5 9.7 5c2.6 0 5 1.4 6.3 3.900C17.3 6.4 19.7 5 22.3 5 26 5 29 8 29 12.200c0 5.8-4.5 10.3-13 16.300z', R) + h('M6 12.500c0-2.7 1.5-4.4 3.8-4.5-1 2-1.3 4.5-.5 7.500C7 15 6 14 6 12.500z', '#fff', 0.55),
  ward: shield(),
  flag: l('M7 29.500V3', N, 2.4) + p('M7 3.500c6-2.5 11 3 20 0v13c-9 3-14-2.5-20 0z', T),
  loop: l('M16 16c-2.5-3.5-5-5.5-8-5.500a5.5 5.5 0 0 0 0 11c3 0 5.5-2 8-5.500s5-5.5 8-5.500a5.5 5.5 0 0 1 0 11c-3 0-5.5-2-8-5.500z', Y, 3),
  dice: p('M16 2.5 28 9v14L16 29.5 4 23V9z', W) + i('M4 9l12 6.500L28 9M16 15.500v14') + `<g fill="${R}" stroke="none"><circle cx="16" cy="9" r="1.9"/><circle cx="8" cy="16" r="1.7"/><circle cx="12" cy="22.5" r="1.7"/><circle cx="20" cy="17.5" r="1.6"/><circle cx="22" cy="20.3" r="1.6"/><circle cx="24.3" cy="22.8" r="1.6"/></g>`,
  tag: p('M3 14.5 14.5 3H28v13.500L16.5 28z', G) + c(22.5, 8.5, 2.2, W) + i('M10 15.500l6.5 6.500M13.5 12l6.5 6.5', 1.8),
  chain: turn(-45, p('M2 11.500h13v9H2zM17 11.500h13v9H17z', S) + p('M10 14.500h12v3H10z', Y)),
  barred: c(16, 16, 12.5, Y) + i('M16 9.500v13M12.5 12.500h7M12.5 19.500h7', 1.8) + l('M7 7l18 18', R, 3),
  sword: turn(40, p('M16 0 19.5 5v14.500h-7V5z', S) + p('M8.5 19.500h15V23h-15z', Y) + p('M14 23h4v7h-4z', N)),
  boot: p('M9 3h10v11c4 1.5 9 3 9 8v4.500H9z', N) + p('M8 26h20.500v3.500H8z', D) + i('M2 9h4M1 14h5M2 19h4', 2),
  plate: p('M7 3.5 11 5.500c3 1.5 7 1.5 10 0l4-2 3.5 8-4 2.500v13c-5.5 3-11.5 3-17 0V14l-4-2.500z', S) + i('M16 7v21M9 18h14', 1.6),
  range: `<circle cx="16" cy="16" r="12.5" stroke-width="5.5"/><circle cx="16" cy="16" r="12.5" stroke="${T}" stroke-width="2.4" stroke-dasharray="5 3.7"/>` + c(16, 16, 4.6, Y),
  phone: p('M9 2.500h14a2 2 0 0 1 2 2v23a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-23a2 2 0 0 1 2-2z', D) + p('M9.5 6.500h13v17h-13z', C) + p('M16 9v8.500M12.5 14.5 16 18l3.5-3.5', 'none') + `<circle cx="16" cy="26.5" r="1" fill="${W}" stroke="none"/>`,
  globe: c(16, 16, 12.5, B) + i('M3.5 16h25M16 3.500c4 3.5 5.5 7.5 5.5 12.500S20 25 16 28.500C12 25 10.5 21 10.5 16S12 7 16 3.500z', 1.7),
  lock: p('M9.5 14v-4a6.5 6.5 0 0 1 13 0v4h-3.300v-4a3.2 3.2 0 0 0-6.4 0v4z', S) + p('M5.5 13.500h21v15h-21z', Y) + c(16, 20, 2, OUTLINE) + i('M16 20v4', 2.4)
};

/** Some subjects share a picture with a power that shows the same thing. */
const SAME = {
  mode_standard: 'flag', mode_hard: 'relic_titan', mode_endless: 'loop', mode_boss_rush: 'skull', mode_challenge: 'barred', mode_randomized: 'dice', mode_survival: 'heart', mode_spec_ops: 'vespera_mark',
  off_edge: 'hammer', off_pierce: 'vance_volley', off_armor: 'plate', off_boss: 'skull', off_crit: 'relic_crit',
  def_ward: 'ward', def_lives: 'heart', def_jam: 'grid_emp', def_spikes: 'mine_field', def_regen: 'orin_triage',
  eco_gold: 'orin_mint', eco_bounty: 'relic_bounty', eco_sell: 'tag', eco_bank: 'bank_payout', eco_clear: 'carpet_barrage',
  sup_range: 'range', sup_status: 'acid_surge', sup_syn: 'chain', sup_cd: 'eclipse_rewind', sup_map: 'sun_bell',
  her_xp: 'book', her_start: 'medal', her_cost: 'orin_ult', her_ab: 'tinker_over', her_aura: 'rally_call',
  tac_speed: 'gear', tac_first: 'volley_surge', tac_elev: 'relic_highground', tac_cores: 'core', tac_dual: 'sun'
};

const wrap = (body) => `<svg class="glyph" viewBox="-1 -1 34 34" width="1em" height="1em" aria-hidden="true" focusable="false" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const cache = new Map();

/** Picture for a power, map device, relic or interface subject. */
export function glyph(id) {
  if (!cache.has(id)) {
    const name = SAME[id] || id, body = ART[name] || UI[name];
    if (!body) throw new Error(`No picture drawn for "${id}"`);
    cache.set(id, wrap(body));
  }
  return cache.get(id);
}
export const GLYPH_IDS = [...Object.keys(ART), ...Object.keys(UI), ...Object.keys(SAME)];
