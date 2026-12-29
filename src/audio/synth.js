// SUNFORGE: BASTION PROTOCOL — Original sound recipes, rendered from maths into short sample buffers (no audio files, no network)

const TAU = Math.PI * 2;
const TAIL = 7.9; // a voice is inaudible after this many decay times
const makeNoise = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; }; };

/** Pitched body: glides from f0 to f1 with time constant `glide`, fades with `decay`. shape: 0 sine … 1 hollow/buzzy. */
function body(o, sr, f0, f1, glide, amp, decay, at = 0, shape = 0) {
  let ph = 0, bend = f0 - f1, fade = 1;
  const start = Math.floor(at * sr), end = Math.min(o.length, start + Math.ceil(decay * TAIL * sr));
  // Exponentials are stepped by multiplication: the same curve without two exp() calls per sample
  const kBend = Math.exp(-1 / (glide * sr)), kFade = Math.exp(-1 / (decay * sr)), rise = 900 / sr, w = TAU / sr;
  for (let i = start, n = 0; i < end; i++, n++) {
    ph += (f1 + bend) * w;
    const env = Math.min(1, n * rise) * fade, s = Math.sin(ph);
    o[i] += amp * env * (shape ? s * (1 - shape) + Math.tanh(s * 5) * shape * 0.7 : s);
    bend *= kBend; fade *= kFade;
  }
}

/** Steady partial. A two-term recurrence replaces sin(), so long chimes cost a phone almost nothing. */
function tone(o, sr, f, amp, decay, at = 0) {
  const start = Math.floor(at * sr), end = Math.min(o.length, start + Math.ceil(decay * TAIL * sr));
  const w = TAU * f / sr, k = 2 * Math.cos(w), kFade = Math.exp(-1 / (decay * sr)), rise = 900 / sr;
  let s1 = 0, s2 = -Math.sin(w), fade = amp;
  for (let i = start, n = 0; i < end; i++, n++) {
    const s = k * s1 - s2; s2 = s1; s1 = s;
    o[i] += s * fade * Math.min(1, n * rise);
    fade *= kFade;
  }
}

/** Band-limited noise between lo and hi Hz. attack softens the start. */
function hiss(o, sr, lo, hi, amp, decay, at = 0, attack = 0.0006, seed = 7919) {
  const rnd = makeNoise(seed), start = Math.floor(at * sr), kFade = Math.exp(-1 / (decay * sr)), rise = 1 / (attack * sr);
  const end = Math.min(o.length, start + Math.ceil((decay * TAIL + attack) * sr));
  const kh = 1 - Math.exp(-TAU * hi / sr), kl = 1 - Math.exp(-TAU * lo / sr);
  let a = 0, a2 = 0, b = 0, fade = amp * 1.8;
  for (let i = start, n = 0; i < end; i++, n++) {
    a += (rnd() - a) * kh; a2 += (a - a2) * kh; b += (a2 - b) * kl;
    o[i] += Math.min(1, n * rise) * fade * (a2 - b);
    fade *= kFade;
  }
}

/** Struck material: [freq, level, decay] partials ringing together. */
function ring(o, sr, partials, amp = 1, at = 0) {
  for (const [f, a, d] of partials) tone(o, sr, f, a * amp, d, at);
}

const note = (semi) => 440 * Math.pow(2, semi / 12);
const chime = (o, sr, f, amp, at, len = 0.28) => ring(o, sr, [[f, 0.62, len], [f * 2.01, 0.26, len * 0.6], [f * 3.02, 0.12, len * 0.35], [f * 5.4, 0.05, len * 0.12]], amp, at);

const seconds = (d, paint, peak = 0.9) => ({ d, paint, peak });

export const RECIPES = {
  // ---- Layered pops: every material breaks differently ----
  pop0: seconds(0.12, (o, sr) => { body(o, sr, 1500, 300, 0.012, 0.85, 0.022); body(o, sr, 520, 170, 0.018, 0.5, 0.03); hiss(o, sr, 2200, 11000, 0.7, 0.007); }),
  pop1: seconds(0.12, (o, sr) => { body(o, sr, 1750, 360, 0.010, 0.85, 0.020); body(o, sr, 600, 200, 0.016, 0.45, 0.028); hiss(o, sr, 2600, 12000, 0.7, 0.006, 0, 0.0006, 104729); }),
  pop2: seconds(0.13, (o, sr) => { body(o, sr, 1250, 250, 0.014, 0.85, 0.026); body(o, sr, 440, 150, 0.02, 0.55, 0.034); hiss(o, sr, 1800, 9500, 0.65, 0.008, 0, 0.0006, 15485863); }),
  ceramic: seconds(0.26, (o, sr) => { hiss(o, sr, 1500, 9000, 1, 0.012); ring(o, sr, [[1310, 0.5, 0.05], [2170, 0.45, 0.042], [3340, 0.35, 0.032], [4720, 0.22, 0.022]]); for (let i = 0; i < 5; i++) ring(o, sr, [[2300 + i * 610, 0.3, 0.018]], 0.7, 0.03 + i * 0.021); body(o, sr, 420, 180, 0.02, 0.5, 0.03); }),
  metal: seconds(0.34, (o, sr) => { hiss(o, sr, 900, 7000, 0.8, 0.014); ring(o, sr, [[523, 0.55, 0.09], [1187, 0.5, 0.075], [1853, 0.38, 0.06], [2741, 0.28, 0.05], [3905, 0.16, 0.036]]); body(o, sr, 260, 110, 0.03, 0.6, 0.045); }),
  ice: seconds(0.34, (o, sr) => { hiss(o, sr, 3200, 13000, 0.75, 0.018); for (let i = 0; i < 8; i++) ring(o, sr, [[2600 + ((i * 977) % 3700), 0.4, 0.045 - i * 0.003]], 0.8 - i * 0.05, i * 0.016 + (i % 3) * 0.007); body(o, sr, 900, 420, 0.02, 0.35, 0.03); }),
  shield: seconds(0.32, (o, sr) => { body(o, sr, 1900, 210, 0.05, 0.7, 0.085, 0, 0.35); body(o, sr, 2860, 320, 0.045, 0.4, 0.07, 0.004); hiss(o, sr, 2400, 10000, 0.5, 0.03); }),
  splat: seconds(0.24, (o, sr) => { hiss(o, sr, 180, 1500, 1.4, 0.045, 0, 0.002); body(o, sr, 360, 90, 0.035, 0.7, 0.055); body(o, sr, 240, 620, 0.03, 0.35, 0.04, 0.05); body(o, sr, 300, 800, 0.03, 0.22, 0.03, 0.095); }),
  crack: seconds(0.1, (o, sr) => { hiss(o, sr, 2000, 9000, 1, 0.005); hiss(o, sr, 1600, 7000, 0.8, 0.006, 0.022, 0.0006, 32452843); ring(o, sr, [[1720, 0.3, 0.016], [2650, 0.24, 0.012]]); }),

  // ---- Weapons: short and soft so pops stay on top ----
  bolt: seconds(0.1, (o, sr) => { hiss(o, sr, 1400, 7000, 0.8, 0.012, 0, 0.001); body(o, sr, 760, 260, 0.018, 0.7, 0.024); }),
  cannon: seconds(0.42, (o, sr) => { body(o, sr, 210, 48, 0.035, 1, 0.11); hiss(o, sr, 90, 1300, 1.2, 0.05); hiss(o, sr, 1500, 6000, 0.45, 0.01); }),
  flame: seconds(0.3, (o, sr) => { hiss(o, sr, 260, 1700, 1.5, 0.09, 0, 0.03); hiss(o, sr, 1500, 5200, 0.4, 0.06, 0, 0.02, 49979687); }),
  frost: seconds(0.2, (o, sr) => { hiss(o, sr, 3000, 12000, 0.6, 0.04, 0, 0.004); body(o, sr, 1750, 1050, 0.05, 0.42, 0.05); body(o, sr, 2630, 1580, 0.05, 0.22, 0.04); }),
  zap: seconds(0.2, (o, sr) => { const r = makeNoise(86028121); let g = 1; for (let i = 0; i < o.length; i++) { const t = i / sr; if (i % 90 === 0) g = 0.25 + Math.abs(r()); const ph = (t * (170 + 900 * Math.exp(-t / 0.03))) % 1; o[i] += (ph * 2 - 1) * 0.6 * g * Math.exp(-t / 0.045) * Math.min(1, t * 1500); } hiss(o, sr, 2500, 11000, 0.7, 0.03); }),
  arcane: seconds(0.24, (o, sr) => { ring(o, sr, [[880, 0.5, 0.06], [1327, 0.35, 0.05], [1766, 0.2, 0.04]]); body(o, sr, 620, 940, 0.05, 0.35, 0.05); }),

  // ---- Impacts & big moments ----
  boom: seconds(0.8, (o, sr) => { body(o, sr, 150, 38, 0.07, 1, 0.19); hiss(o, sr, 50, 900, 1.7, 0.13); hiss(o, sr, 900, 5000, 0.5, 0.045); for (let i = 0; i < 6; i++) hiss(o, sr, 500, 3200, 0.35 - i * 0.04, 0.03, 0.09 + i * 0.055, 0.004, 7001 + i * 997); }),
  megaboom: seconds(2.2, (o, sr) => { body(o, sr, 120, 26, 0.16, 1, 0.55); hiss(o, sr, 35, 620, 2, 0.45); hiss(o, sr, 700, 4600, 0.6, 0.12); body(o, sr, 95, 30, 0.1, 0.7, 0.3, 0.17); body(o, sr, 82, 28, 0.1, 0.6, 0.3, 0.36); for (let i = 0; i < 12; i++) hiss(o, sr, 400, 3600, 0.36 - i * 0.022, 0.05, 0.2 + i * 0.12, 0.004, 9001 + i * 991); }),
  roar: seconds(1.7, (o, sr) => { const r = makeNoise(122949823); let lp = 0, p1 = 0, p2 = 0, p3 = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, env = Math.min(1, t / 0.09) * Math.exp(-Math.max(0, t - 0.55) / 0.34), f = 88 + 34 * Math.sin(Math.min(1, t / 0.5) * Math.PI) - t * 14; p1 += f / sr; p2 += f * 1.013 / sr; p3 += f * 0.502 / sr; const growl = 0.62 + 0.38 * Math.sin(t * TAU * 27); const saw = ((p1 % 1) + (p2 % 1) + (p3 % 1)) * 0.667 - 1; lp += (saw * 1.1 + r() * 0.55 - lp) * (0.05 + 0.1 * env); o[i] += Math.tanh(lp * 2.2) * env * growl; } body(o, sr, 70, 34, 0.3, 0.8, 0.5); }),
  phase: seconds(1.1, (o, sr) => { body(o, sr, 60, 330, 0.35, 0.5, 0.35, 0, 0.5); body(o, sr, 140, 36, 0.09, 1, 0.3, 0.22); hiss(o, sr, 80, 1500, 1.3, 0.2, 0.22); ring(o, sr, [[311, 0.3, 0.3], [466, 0.24, 0.26], [622, 0.16, 0.2]], 1, 0.22); }),
  slam: seconds(0.7, (o, sr) => { body(o, sr, 130, 34, 0.06, 1, 0.2); hiss(o, sr, 60, 700, 1.5, 0.12); }),
  leak: seconds(0.6, (o, sr) => { body(o, sr, 466, 440, 0.1, 0.55, 0.1, 0, 0.6); body(o, sr, 330, 311, 0.1, 0.6, 0.16, 0.13, 0.6); body(o, sr, 110, 46, 0.06, 0.9, 0.16); }),
  jam: seconds(0.4, (o, sr) => { const r = makeNoise(1299709); let v = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; if (i % 260 === 0) v = r(); o[i] += v * 0.5 * Math.exp(-t / 0.1) * (Math.sin(t * TAU * 58) > 0 ? 1 : 0.2); } }),

  // ---- Building & rewards ----
  place: seconds(0.32, (o, sr) => { body(o, sr, 240, 82, 0.022, 1, 0.05); hiss(o, sr, 200, 2600, 0.8, 0.016); ring(o, sr, [[1046, 0.3, 0.07], [1568, 0.22, 0.06]], 1, 0.055); hiss(o, sr, 2500, 8000, 0.4, 0.007, 0.055); }),
  upgrade: seconds(0.62, (o, sr) => { [0, 4, 7, 12].forEach((s, i) => chime(o, sr, note(3 + s), 0.75, i * 0.055, 0.17)); hiss(o, sr, 4000, 13000, 0.22, 0.12, 0.1, 0.05); }),
  ascend: seconds(2, (o, sr) => { [-9, -2, 3, 7, 10, 15].forEach((s, i) => chime(o, sr, note(s), 0.6, i * 0.07, 0.62)); for (let i = 0; i < 9; i++) chime(o, sr, note(15 + [0, 4, 7, 12, 16][i % 5]), 0.22, 0.45 + i * 0.075, 0.12); body(o, sr, 60, 250, 0.4, 0.45, 0.3); hiss(o, sr, 3500, 12000, 0.3, 0.4, 0, 0.35); }),
  level: seconds(0.7, (o, sr) => { [3, 7, 10, 15].forEach((s, i) => chime(o, sr, note(s), 0.72, i * 0.07, 0.2)); }),
  ability: seconds(0.6, (o, sr) => { body(o, sr, 180, 900, 0.12, 0.55, 0.12, 0, 0.3); hiss(o, sr, 700, 5200, 0.8, 0.09, 0, 0.05); chime(o, sr, note(10), 0.6, 0.12, 0.2); chime(o, sr, note(17), 0.45, 0.17, 0.2); }),
  coin: seconds(0.3, (o, sr) => { ring(o, sr, [[1976, 0.6, 0.03]]); ring(o, sr, [[2637, 0.6, 0.09], [5274, 0.18, 0.04]], 1, 0.045); }),
  relic: seconds(1, (o, sr) => { [10, 14, 17, 22, 26].forEach((s, i) => chime(o, sr, note(s), 0.5, i * 0.08, 0.26)); }),
  clear: seconds(0.8, (o, sr) => { [3, 10, 15].forEach((s, i) => chime(o, sr, note(s), 0.72, i * 0.1, 0.26)); }),
  horn: seconds(0.7, (o, sr) => { for (const [f, a] of [[196, 0.6], [294, 0.45], [392, 0.25]]) { let p = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; p += f / sr * TAU; o[i] += a * Math.tanh(Math.sin(p) * 1.7 + Math.sin(p * 2) * 0.35) * Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - 0.2) / 0.13); } } }),
  click: seconds(0.05, (o, sr) => { body(o, sr, 1500, 900, 0.006, 0.8, 0.008); hiss(o, sr, 2500, 9000, 0.4, 0.003); }),
  deny: seconds(0.24, (o, sr) => { body(o, sr, 196, 185, 0.05, 0.8, 0.032, 0, 0.7); body(o, sr, 165, 155, 0.05, 0.8, 0.04, 0.09, 0.7); }),
  victory: seconds(2.6, (o, sr) => { [[3, 0], [7, 0.13], [10, 0.26], [15, 0.42], [12, 0.62], [15, 0.76], [19, 0.95]].forEach(([s, t]) => { chime(o, sr, note(s), 0.6, t, 0.4); chime(o, sr, note(s - 12), 0.35, t, 0.4); }); for (const s of [3, 7, 10]) chime(o, sr, note(s), 0.4, 0.95, 0.8); hiss(o, sr, 4000, 13000, 0.25, 0.4, 0.95, 0.05); }),
  defeat: seconds(2.2, (o, sr) => { [[0, 0], [-4, 0.26], [-7, 0.52], [-12, 0.82]].forEach(([s, t]) => { body(o, sr, note(s), note(s), 1, 0.5, 0.26, t, 0.35); body(o, sr, note(s - 12), note(s - 12), 1, 0.4, 0.3, t); }); body(o, sr, 90, 30, 0.2, 0.8, 0.5, 0.82); }),

  // ---- Instruments for the adaptive score (root = A3 220 Hz, bass = A1 55 Hz) ----
  pluck: seconds(0.9, (o, sr) => { const n = Math.round(sr / 220), buf = new Float32Array(n), r = makeNoise(179424673); for (let i = 0; i < n; i++) buf[i] = r(); let k = 0; for (let i = 0; i < o.length; i++) { const nx = (k + 1) % n; o[i] = buf[k] * Math.min(1, i / 60); buf[k] = (buf[k] * 0.52 + buf[nx] * 0.48) * 0.9955; k = nx; } }, 0.7),
  bell: seconds(1.1, (o, sr) => chime(o, sr, 440, 1, 0, 0.32), 0.6),
  bass: seconds(0.7, (o, sr) => { let p = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; p += 55 / sr * TAU; o[i] = (Math.sin(p) * 0.8 + Math.sin(p * 2) * 0.32 + Math.tanh(Math.sin(p) * 3) * 0.24 * Math.exp(-t / 0.09)) * Math.min(1, t / 0.006) * Math.exp(-t / 0.24); } }, 0.8),
  pad: seconds(3.4, (o, sr) => { const f = [220, 220.9, 219.2, 440.6]; let lp = 0, lp2 = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; let s = 0; for (const q of f) s += ((q * t) % 1) * 2 - 1; lp += (s * 0.25 - lp) * 0.07; lp2 += (lp - lp2) * 0.09; o[i] = lp2 * Math.min(1, t / 0.7) * Math.min(1, (3.4 - t) / 1.1); } }, 0.6),
  kick: seconds(0.3, (o, sr) => { body(o, sr, 190, 46, 0.022, 1, 0.085); hiss(o, sr, 1500, 6000, 0.25, 0.004); }),
  snare: seconds(0.22, (o, sr) => { hiss(o, sr, 1100, 8500, 1, 0.045); body(o, sr, 250, 170, 0.02, 0.55, 0.035); }),
  hat: seconds(0.07, (o, sr) => hiss(o, sr, 6500, 15000, 1, 0.012), 0.6),
  tom: seconds(0.4, (o, sr) => { body(o, sr, 170, 78, 0.05, 1, 0.12); hiss(o, sr, 200, 1400, 0.4, 0.02); })
};

/** Renders one recipe: centred, normalised, with a clean tail so nothing clicks. */
export function renderRecipe(name, sr) {
  const { d, paint, peak } = RECIPES[name];
  const o = new Float32Array(Math.ceil(d * sr));
  paint(o, sr);
  let mean = 0, max = 0;
  for (let i = 0; i < o.length; i++) mean += o[i];
  mean /= o.length;
  const tail = Math.min(o.length, Math.floor(sr * 0.012));
  for (let i = 0; i < o.length; i++) {
    let v = (o[i] - mean) * Math.min(1, i / 12);
    const left = o.length - 1 - i;
    if (left < tail) v *= left / tail;
    o[i] = v; if (Math.abs(v) > max) max = Math.abs(v);
  }
  const g = max > 0 ? peak / max : 0;
  for (let i = 0; i < o.length; i++) o[i] *= g;
  return o;
}
