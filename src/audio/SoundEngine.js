// Plays sounds and music, mixed for phone speakers.

import { RECIPES, renderRecipe } from './synth.js';

const POP_BY_MATERIAL = { ceramic: 'ceramic', armored: 'metal', cryo: 'ice', shield: 'shield', spore: 'splat', boss: 'metal' };
const SHOT = {
  kinetic: ['bolt', 0.2], explosive: ['cannon', 0.34], thermal: ['flame', 0.2], cryo: ['frost', 0.2], voltaic: ['zap', 0.2], arcane: ['arcane', 0.18]
};

/** Loudness of each fighter's own voice. The deep and dry ones carry further, so they are kept lower. */
const VOICE = {
  marksman: 0.24, hedgehog: 0.17, artillery: 0.36, cryomancer: 0.2, sniper: 0.3, engineer: 0.2, pyromancer: 0.19, tesla: 0.17, gunboat: 0.27, alchemist: 0.24, pilot: 0.18, ranger: 0.26, trapper: 0.24, assassin: 0.2,
  medic: 0.16, warden: 0.36, sunweaver: 0.14, summoner: 0.17, chronomancer: 0.2, vance: 0.3, lyra: 0.18, kaelith: 0.26, orin: 0.2, tinker7: 0.18, vespera: 0.26, zephyr: 0.28, malakor: 0.26
};
/** Seconds of shots the ear can follow: this many a second, and a few more when it was quiet before. */
const SHOTS_PER_SECOND = 13, SHOT_BURST = 5, MAX_VOICES = 34;

/** Every ability: its ground note, the speed of it, and whose voice speaks over it how many times. */
const CALLS = {
  volley_surge: ['call_surge', 1.1, 'marksman', 3], quill_storm: ['call_surge', 1.32, 'hedgehog', 4], strafe_run: ['call_surge', 0.86, 'pilot', 4], overclock: ['call_surge', 0.98, 'engineer', 3], chain_surge: ['call_storm', 1.16, 'tesla', 3],
  carpet_barrage: ['call_launch', 0.92, 'artillery', 3], bomb_run: ['call_launch', 0.74, 'pilot', 2], meteor_shower: ['call_launch', 0.62, 'pyromancer', 3], broadside: ['call_launch', 0.82, 'gunboat', 4], arrow_rain: ['call_launch', 1.3, 'ranger', 3],
  frost_nova: ['call_freeze', 1, 'cryomancer', 2], acid_surge: ['call_quake', 1.5, 'alchemist', 4], rally_call: ['horn', 1.12, 'commander', 0], supply_drop: ['call_cash', 0.9, 'sniper', 1], bank_payout: ['call_cash', 1.12, 'refinery', 0],
  shadow_mark: ['lance', 0.7, 'assassin', 2], aegis_restore: ['call_bless', 1, 'medic', 2], summon_titan: ['call_quake', 0.86, 'summoner', 3], mine_field: ['call_launch', 1.5, 'trapper', 4], chrono_freeze: ['call_time', 1, 'chronomancer', 1],
  solar_flare: ['call_bless', 1.34, 'sunweaver', 3], seismic_shock: ['call_quake', 1, 'warden', 2],
  vance_volley: ['call_surge', 1.2, 'vance', 3], vance_barrage: ['call_launch', 0.88, 'vance', 2], vance_ult: ['horn', 0.9, 'vance', 4], lyra_lance: ['lance', 1.25, 'lyra', 2], lyra_nova: ['call_freeze', 1.15, 'lyra', 2], lyra_ult: ['call_freeze', 0.78, 'lyra', 4],
  kaelith_flare: ['call_storm', 1.4, 'kaelith', 2], kaelith_meteor: ['call_launch', 0.56, 'kaelith', 3], kaelith_ult: ['call_quake', 1.2, 'kaelith', 4], orin_mint: ['call_cash', 1.02, 'orin', 1], orin_triage: ['call_bless', 0.84, 'orin', 1], orin_ult: ['call_cash', 0.78, 'orin', 4],
  tinker_bot: ['call_surge', 1.45, 'tinker7', 2], tinker_over: ['call_surge', 1.05, 'tinker7', 4], tinker_ult: ['call_quake', 1.1, 'tinker7', 3], vespera_mark: ['lance', 0.58, 'vespera', 1], vespera_blink: ['lance', 1.05, 'vespera', 4], vespera_ult: ['lance', 0.82, 'vespera', 2],
  zephyr_arc: ['call_storm', 1.28, 'zephyr', 2], zephyr_vortex: ['call_freeze', 0.62, 'zephyr', 2], zephyr_ult: ['call_storm', 0.82, 'zephyr', 4], malakor_haste: ['call_time', 1.4, 'malakor', 1], malakor_rewind: ['call_time', 1.2, 'malakor', 2], malakor_ult: ['call_time', 0.8, 'malakor', 3]
};
/** The shot that comes every few times, and the blow heroes learn at level 5: [sample, volume, speed]. */
const SPECIALS = { fan: ['shot_assassin', 0.3, 0.78], burst: ['shot_pilot', 0.32, 0.8], spines: ['lance', 0.26, 1.3], shell: ['cannon', 0.34, 0.86], lance: ['lance', 0.32, 1], stun: ['call_time', 0.22, 1.7], spikes: ['ice', 0.3, 0.8] };
const SIGNATURES = { vance: ['lance', 0.34, 0.9], lyra: ['call_freeze', 0.28, 1.5], kaelith: ['flame', 0.42, 0.7], orin: ['call_cash', 0.26, 1.3], tinker7: ['zap', 0.34, 0.8], vespera: ['shot_vespera', 0.4, 0.76], zephyr: ['call_storm', 0.3, 1.35], malakor: ['slam', 0.34, 0.8] };
export const SOUND_MAP = { VOICE, CALLS, SPECIALS, SIGNATURES };

/** Chords are semitone offsets from A; arp is a pattern of chord-tone indexes (-1 = rest). */
const SCORES = {
  menu:   { bpm: 84,  chords: [[-7, 0, 5, 9], [-10, 2, 5, 9], [-14, 3, 5, 10], [-12, 0, 4, 7]], arp: [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 3, 1, 2, 3, 1, -1], drums: 0, bass: [0], pad: 0.5 },
  combat: { bpm: 112, chords: [[-7, 0, 5, 8], [-14, -2, 3, 7], [-12, 0, 3, 7], [-9, 3, 7, 10]], arp: [0, -1, 2, 1, -1, 3, 2, -1, 0, 2, -1, 1, 3, -1, 2, 1], drums: 1, bass: [0, 6, 8, 14], pad: 0.32 },
  boss:   { bpm: 138, chords: [[-9, 3, 6, 10], [-13, -1, 3, 6], [-16, -4, 0, 3], [-14, -2, 2, 5]], arp: [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 3, 2, 3, 1, 2], drums: 2, bass: [0, 2, 4, 6, 8, 10, 12, 14], pad: 0.4 }
};

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.masterVol = 0.80;
    this.musicVol = 0.42;
    this.sfxVol = 0.78;
    this.muted = false;
    this.musicMode = 'none'; // none | menu | combat | boss
    this.intensity = 0;
    this.ducked = false;
    this.asleep = false;
    this.last = {};
    this.voices = 0;
    this.shotCredit = SHOT_BURST;
    this.shotAt = 0;
    this.rush = 0; // small sounds in the last moments
    this.rushAt = 0;
    this.combo = 0;
    this.comboAt = 0;
    this.step = 0;
    this.nextStepAt = 0;
    this.musicTimer = null;
  }

  applySettings(s) {
    if (!s) return;
    this.masterVol = s.masterVol ?? 0.8;
    this.musicVol = s.musicVol ?? 0.42;
    this.sfxVol = s.sfxVol ?? 0.78;
    this.muted = !!s.muted;
    this.applyMix();
  }

  setMuted(flag) { this.muted = !!flag; this.applyMix(); }

  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  /** Must run inside a tap: phones keep audio locked until then. */
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (_) { this.ctx = null; return; }
      this.buildGraph();
      this.renderBuffers();
    }
    if (!this.asleep && this.ctx.state !== 'running') this.ctx.resume?.().catch(() => {});
  }

  buildGraph() {
    const c = this.ctx;
    this.master = c.createGain();
    // Gentle limiter: dozens of pops at once stay loud but never crackle
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -9; this.limiter.knee.value = 6; this.limiter.ratio.value = 14;
    this.limiter.attack.value = 0.002; this.limiter.release.value = 0.12;
    this.sfx = c.createGain();
    this.music = c.createGain();
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass'; this.tone.frequency.value = 9000;
    this.music.connect(this.tone);
    this.tone.connect(this.limiter);
    this.sfx.connect(this.limiter);
    this.limiter.connect(this.master);
    this.master.connect(c.destination);
    this.applyMix();
  }

  applyMix() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, t, 0.02);
    this.sfx.gain.setTargetAtTime(this.sfxVol, t, 0.02);
    this.music.gain.setTargetAtTime(this.musicVol * (this.ducked ? 0.45 : 1), t, 0.12);
    this.tone.frequency.setTargetAtTime(this.ducked ? 700 : 9000, t, 0.12);
  }

  /** Samples are rendered a few at a time so the first tap never stutters. Pops and clicks come first. */
  renderBuffers() {
    const first = ['click', 'pop0', 'pop1', 'pop2', 'place', 'bolt'];
    const queue = [...first, ...Object.keys(RECIPES).filter(n => !first.includes(n))];
    const work = () => {
      const until = performance.now() + 5;
      while (queue.length && performance.now() < until) {
        const name = queue.shift();
        const data = renderRecipe(name, this.ctx.sampleRate);
        const buf = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
        buf.getChannelData(0).set(data);
        this.buffers[name] = buf;
      }
      if (queue.length) setTimeout(work, 12);
    };
    work();
  }

  get live() { return !!this.ctx && !this.muted && this.ctx.state === 'running'; }

  /** Plays a sample. x (0-960) places it left/right. gap in ms limits repeats of the same key. */
  play(name, vol = 0.5, { rate = 1, x = null, gap = 0, key = name, when = 0, bus = this.sfx } = {}) {
    const buf = this.buffers[name];
    if (!this.live || !buf) return false;
    // A full field: small sounds step back, big moments and the music always get through
    if (bus === this.sfx && this.voices >= MAX_VOICES && vol < 0.5) return false;
    // The busier the field, the longer the same sound rests, so a late round keeps its rhythm
    const small = bus === this.sfx && vol <= 0.5, clock = performance.now();
    if (small) { this.rush *= Math.exp((this.rushAt - clock) / 700); this.rushAt = clock; if (gap) gap *= 1 + Math.max(0, Math.min(3, (this.rush - 9) / 6)); }
    if (gap) {
      const now = performance.now();
      if (now - (this.last[key] ?? -1e9) < gap) return false;
      this.last[key] = now;
    }
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.playbackRate.value = rate; g.gain.value = vol;
    src.connect(g);
    let tail = g;
    if (x !== null && c.createStereoPanner) {
      tail = c.createStereoPanner();
      tail.pan.value = Math.max(-0.75, Math.min(0.75, (x / 960 - 0.5) * 1.4));
      g.connect(tail);
    }
    tail.connect(bus);
    if (bus === this.sfx) this.voices++;
    if (small) this.rush++;
    src.onended = () => { if (bus === this.sfx) this.voices--; src.disconnect(); g.disconnect(); if (tail !== g) tail.disconnect(); };
    src.start(when || 0);
    return true;
  }

  /** Quick chains of pops climb in pitch, then settle back. */
  pop(ev) {
    const now = performance.now();
    this.combo = now - this.comboAt < 520 ? Math.min(24, this.combo + 1) : 0;
    this.comboAt = now;
    const size = Math.max(0.8, Math.min(1.35, 1.32 - (ev.size || 12) * 0.022));
    const rate = size * (0.94 + this.combo * 0.012 + Math.random() * 0.1);
    // The snap is always there; harder shells add their own material on top
    this.play(`pop${Math.floor(Math.random() * 3)}`, 0.5, { rate, x: ev.x, gap: 26, key: 'pop' });
    const shell = POP_BY_MATERIAL[ev.mat];
    if (shell) this.play(shell, shell === 'metal' ? 0.36 : 0.42, { rate: 0.93 + Math.random() * 0.14 + (size - 1) * 0.4, x: ev.x, gap: 62, key: `mat:${shell}` });
    if (ev.size >= 17) this.play('boom', 0.3, { rate: 1.25, x: ev.x, gap: 160, key: 'bigpop' });
  }

  /**
   * Each fighter has its own voice, deeper as it grows. Many of them at once share a budget and grow softer,
   * so a wall of towers reads as rhythm and never as noise. Without defId only the kind of damage is known.
   */
  shot(ev) {
    const now = performance.now();
    this.shotCredit = Math.min(SHOT_BURST, this.shotCredit + (now - this.shotAt) / 1000 * SHOTS_PER_SECOND);
    this.shotAt = now;
    if (this.shotCredit < 1) return;
    const own = VOICE[ev.defId], [name, vol] = own ? [`shot_${ev.defId}`, own] : SHOT[ev.cat] || SHOT.kinetic, tier = ev.tier || 0;
    const calm = 0.62 + 0.38 * this.shotCredit / SHOT_BURST, rate = (tier >= 5 ? 0.88 : tier >= 3 ? 0.95 : 1.03) * (0.96 + Math.random() * 0.08);
    if (!this.play(name, vol * calm * (tier >= 5 ? 1.15 : 1), { rate, x: ev.x, gap: own ? 120 + 130 * (1 - this.shotCredit / SHOT_BURST) : 85, key: name })) return;
    this.shotCredit -= 1; this.last.shot = now;
    if (tier >= 5) this.play('punch', 0.16 * calm, { x: ev.x, gap: 170 });
  }

  /** An ability: its ground note first, then the animal itself, a few times in quick succession. */
  call(id) {
    const c = CALLS[id];
    if (!c) { this.play('ability', 0.6, { gap: 80 }); return; }
    const [ground, speed, who, times] = c, at = this.ctx ? this.ctx.currentTime : 0;
    if (!this.play(ground, 0.58, { rate: speed, gap: 80, key: `call:${id}` })) return;
    for (let i = 0; i < times; i++) this.play(`shot_${who}`, (VOICE[who] || 0.2) * 1.25, { rate: 0.86 + i * 0.07, when: at + 0.08 + i * 0.085 });
  }

  handleEvents(events) {
    if (!events || !events.length) return;
    if (this.live) for (const ev of events) this.voice(ev);
    events.length = 0;
  }

  voice(ev) {
    switch (ev.type) {
      case 'shoot': this.shot(ev); break;
      case 'kill': this.pop(ev); break;
      case 'crack': this.play('crack', 0.34, { rate: ev.mat === 'cryo' ? 1.3 : 0.9 + ev.stage * 0.12, x: ev.x, gap: 55 }); break;
      case 'impact': this.play(ev.kind === 'cryo' ? 'ice' : ev.kind === 'arcane' ? 'splat' : ev.kind === 'voltaic' ? 'zap' : 'boom', ev.kind === 'boom' ? 0.36 : 0.26, { rate: Math.max(0.75, Math.min(1.5, 1.7 - ev.r * 0.009)) + Math.random() * 0.1, x: ev.x, gap: 95, key: `hit:${ev.kind}` }); break;
      case 'explosion': this.play('boom', 0.6, { x: ev.x }); break;
      case 'special': { const [n, v, r] = SPECIALS[ev.kind] || ['slam', 0.26, 1.25]; this.play(n, v, { x: ev.x, rate: r * (0.97 + Math.random() * 0.06), gap: 260, key: `special:${ev.kind}` }); break; }
      case 'signature': { const [n, v, r] = SIGNATURES[ev.heroId] || ['ability', 0.3, 1.2]; this.play(n, v, { x: ev.x, rate: r, gap: 300, key: 'signature' }); break; }
      case 'tonic': this.play('splat', 0.22, { x: ev.x, rate: 1.35, gap: 200 }); break;
      case 'jam': this.play('jam', 0.34, { x: ev.x, gap: 300 }); break;
      case 'place': this.play('place', 0.7, { x: ev.x }); break;
      case 'upgrade': this.play('upgrade', 0.55, { rate: 0.9 + (ev.tier || 1) * 0.055 }); if (ev.tier >= 5) this.play('ascend', 0.42, { rate: 1.12 }); break;
      case 'ascend': this.play('ascend', 0.75); this.play('boom', 0.35, { rate: 0.8 }); break;
      case 'ability': this.call(ev.id); break;
      case 'map_mech': this.play('ability', 0.6, { gap: 80 }); break;
      case 'boss_spawn': this.play('roar', 0.85); this.play('slam', 0.6, { when: this.ctx.currentTime + 0.35 }); break;
      case 'boss_phase': this.play('phase', 0.8); break;
      case 'boss_slam': this.play('slam', 0.6, { gap: 250, x: ev.x }); break;
      case 'boss_kill': this.play('megaboom', 0.95); this.play('level', 0.55, { when: this.ctx.currentTime + 0.75 }); break;
      case 'hero_level': this.play('level', 0.5); break;
      case 'leak': this.play('leak', 0.6, { gap: 220 }); break;
      case 'wave_start': this.play('horn', 0.4); break;
      case 'wave_clear': this.play('clear', 0.5); this.play('coin', 0.35, { when: this.ctx.currentTime + 0.3 }); break;
      case 'relic_offer': this.play('relic', 0.5); break;
      case 'achievement': this.play('relic', 0.45, { rate: 1.12 }); break;
      case 'sell': case 'gold': this.play('coin', 0.5, { rate: 0.96 + Math.random() * 0.1, gap: 40 }); break;
      case 'ui': this.play('click', 0.35); break;
      default: break;
    }
  }

  click() { this.unlock(); this.play('click', 0.38); }
  deny() { this.play('deny', 0.4, { gap: 180 }); }
  victory() { this.play('victory', 0.8); }
  defeat() { this.play('defeat', 0.7); }

  /** Muffles the score behind the pause menu. */
  setDucked(flag) { if (this.ducked !== flag) { this.ducked = flag; this.applyMix(); } }

  /** 0 = calm between waves, 1 = field full of enemies. */
  setIntensity(v) { this.intensity += (v - this.intensity) * 0.04; }

  /** App in the background: stop everything, not just turn it down. */
  suspend() {
    this.asleep = true;
    this.ctx?.suspend?.().catch(() => {});
  }

  resume() {
    this.asleep = false;
    this.nextStepAt = 0;
    this.ctx?.resume?.().catch(() => {});
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    const urgent = mode === 'boss' || this.musicMode === 'none';
    this.musicMode = mode;
    this.step = 0;
    if (urgent) this.nextStepAt = 0;
    if (typeof window === 'undefined') return;
    if (mode === 'none') { clearInterval(this.musicTimer); this.musicTimer = null; return; }
    // Notes are booked ahead on the audio clock, so a busy frame cannot make the beat stumble
    if (!this.musicTimer) this.musicTimer = setInterval(() => this.schedule(), 60);
  }

  schedule() {
    if (!this.live || !this.buffers.tom) return;
    const now = this.ctx.currentTime;
    if (this.nextStepAt < now) this.nextStepAt = now + 0.05;
    while (this.nextStepAt < now + 0.18) {
      const score = SCORES[this.musicMode];
      if (!score) return;
      this.playStep(score, this.step, this.nextStepAt);
      this.nextStepAt += 60 / score.bpm / 4;
      this.step = (this.step + 1) % 256;
    }
  }

  playStep(score, step, when) {
    const s = step % 16, bar = Math.floor(step / 16), chord = score.chords[bar % score.chords.length];
    const bus = this.music, hit = (name, vol, semi = 0) => this.play(name, vol, { rate: Math.pow(2, semi / 12), when, bus });
    const heat = this.intensity, phrase = Math.floor(bar / 4) % 4;

    if (s === 0) for (let i = 1; i < chord.length; i++) hit('pad', score.pad * 0.2, chord[i]);
    if (score.bass.includes(s)) hit('bass', score.drums ? 0.42 : 0.26, chord[0] + (chord[0] < -12 ? 24 : 12) + (s === 14 ? 7 : 0));

    // The lead rests every fourth phrase so the loop can breathe
    const a = score.arp[(s + phrase * 3) % 16];
    if (a >= 0 && !(phrase === 3 && s % 4)) hit(this.musicMode === 'menu' ? 'bell' : 'pluck', (this.musicMode === 'menu' ? 0.13 : 0.2) * (s % 4 === 0 ? 1 : 0.74), chord[a % chord.length] + (phrase === 2 ? 12 : 0) - (this.musicMode === 'menu' ? 0 : 0));

    if (score.drums === 1) {
      if (s === 0 || s === 8 || (heat > 0.55 && s === 6)) hit('kick', 0.2 + heat * 0.32);
      if (heat > 0.15 && (s === 4 || s === 12)) hit('snare', 0.1 + heat * 0.18);
      if (heat > 0.05 && s % 2 === 0) hit('hat', 0.05 + heat * 0.09);
      if (heat > 0.75 && bar % 4 === 3 && s > 11) hit('tom', 0.26, (15 - s) * 3);
    } else if (score.drums === 2) {
      if (s % 4 === 0 || s === 14) hit('kick', 0.52);
      if (s === 4 || s === 12) hit('snare', 0.27);
      hit('hat', s % 2 ? 0.06 : 0.12);
      if (bar % 2 === 1 && s > 9 && s % 2 === 0) hit('tom', 0.36, (14 - s) * 1.5);
    }
  }
}
