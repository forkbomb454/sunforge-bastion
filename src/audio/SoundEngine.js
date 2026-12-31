// Plays sounds and music, mixed for phone speakers.

import { RECIPES, renderRecipe } from './synth.js';

const POP_BY_MATERIAL = { ceramic: 'ceramic', armored: 'metal', cryo: 'ice', shield: 'shield', spore: 'splat', boss: 'metal' };
const SHOT = {
  kinetic: ['bolt', 0.2], explosive: ['cannon', 0.34], thermal: ['flame', 0.2], cryo: ['frost', 0.2], voltaic: ['zap', 0.2], arcane: ['arcane', 0.18]
};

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
    src.onended = () => { src.disconnect(); g.disconnect(); if (tail !== g) tail.disconnect(); };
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

  handleEvents(events) {
    if (!events || !events.length) return;
    if (this.live) for (const ev of events) this.voice(ev);
    events.length = 0;
  }

  voice(ev) {
    switch (ev.type) {
      case 'shoot': {
        const [name, vol] = SHOT[ev.cat] || SHOT.kinetic;
        // Weapons share a floor so a wall of towers reads as rhythm, not noise
        if (this.play(name, vol, { rate: 0.92 + Math.random() * 0.16, x: ev.x, gap: 85, key: `shot:${name}` })) this.last.shot = performance.now();
        break;
      }
      case 'kill': this.pop(ev); break;
      case 'crack': this.play('crack', 0.34, { rate: ev.mat === 'cryo' ? 1.3 : 0.9 + ev.stage * 0.12, x: ev.x, gap: 55 }); break;
      case 'impact': this.play(ev.kind === 'cryo' ? 'ice' : ev.kind === 'arcane' ? 'splat' : ev.kind === 'voltaic' ? 'zap' : 'boom', ev.kind === 'boom' ? 0.36 : 0.26, { rate: Math.max(0.75, Math.min(1.5, 1.7 - ev.r * 0.009)) + Math.random() * 0.1, x: ev.x, gap: 95, key: `hit:${ev.kind}` }); break;
      case 'explosion': this.play('boom', 0.6, { x: ev.x }); break;
      case 'special': this.play('slam', 0.26, { x: ev.x, rate: 1.25, gap: 160 }); break;
      case 'signature': this.play('ability', 0.3, { x: ev.x, rate: 1.2, gap: 220 }); break;
      case 'tonic': this.play('splat', 0.22, { x: ev.x, rate: 1.35, gap: 200 }); break;
      case 'jam': this.play('jam', 0.34, { x: ev.x, gap: 300 }); break;
      case 'place': this.play('place', 0.7, { x: ev.x }); break;
      case 'upgrade': this.play('upgrade', 0.55, { rate: 0.9 + (ev.tier || 1) * 0.055 }); if (ev.tier >= 5) this.play('ascend', 0.42, { rate: 1.12 }); break;
      case 'ascend': this.play('ascend', 0.75); this.play('boom', 0.35, { rate: 0.8 }); break;
      case 'ability': case 'map_mech': this.play('ability', 0.6, { gap: 80 }); break;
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
