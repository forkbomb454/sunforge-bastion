// SUNFORGE: BASTION PROTOCOL — Multi-Layered Procedural Pop, Weapon & Adaptive Music Synthesizer

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.masterVol = 0.80;
    this.musicVol = 0.42;
    this.sfxVol = 0.78;
    this.muted = false;
    this.musicTimer = null;
    this.musicMode = 'none'; // none | menu | combat | boss
    this.beat = 0;
    this.lastShotAt = 0;
    this.voiceWindowStart = 0;
    this.voiceCount = 0;
  }

  applySettings(s) {
    if (!s) return;
    this.masterVol = s.masterVol ?? 0.8;
    this.musicVol = s.musicVol ?? 0.42;
    this.sfxVol = s.sfxVol ?? 0.78;
    this.muted = !!s.muted;
  }

  setMuted(flag) {
    this.muted = !!flag;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.buildNoiseBuffer();
      } catch (_) { return; }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  buildNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.25);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  canSpawnVoice() {
    const now = performance.now();
    if (now - this.voiceWindowStart > 100) {
      this.voiceWindowStart = now;
      this.voiceCount = 0;
    }
    if (this.voiceCount >= 20) return false;
    this.voiceCount++;
    return true;
  }

  playTone(freq, dur = 0.08, type = 'triangle', vol = 0.14, freqEnd = null) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.canSpawnVoice()) return;
    const gainVal = this.masterVol * this.sfxVol * vol;
    if (gainVal < 0.002) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  playNoiseBurst(dur = 0.04, filterFreq = 1400, filterType = 'bandpass', vol = 0.14) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer || !this.canSpawnVoice()) return;
    const gainVal = this.masterVol * this.sfxVol * vol;
    if (gainVal < 0.002) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(filterFreq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  handleEvents(events) {
    if (!events || !events.length) return;
    const now = performance.now();
    for (const ev of events) {
      switch (ev.type) {
        case 'shoot':
          if (now - this.lastShotAt < 65) break;
          this.lastShotAt = now;
          if (ev.cat === 'explosive') {
            this.playTone(140, 0.13, 'sawtooth', 0.14, 46);
            this.playNoiseBurst(0.07, 420, 'lowpass', 0.10);
          } else if (ev.cat === 'voltaic') {
            this.playTone(680, 0.065, 'square', 0.07, 320);
          } else if (ev.cat === 'cryo') {
            this.playTone(940, 0.08, 'sine', 0.09, 540);
          } else if (ev.cat === 'thermal') {
            this.playNoiseBurst(0.07, 680, 'bandpass', 0.09);
            this.playTone(260, 0.08, 'sawtooth', 0.05, 140);
          } else {
            this.playTone(510, 0.045, 'triangle', 0.08, 210);
          }
          break;
        case 'kill': {
          const mat = ev.mat || 'soft';
          if (mat === 'cryo') {
            this.playTone(1450, 0.06, 'sine', 0.09, 1020);
            this.playTone(1920, 0.07, 'sine', 0.07, 1340);
            this.playNoiseBurst(0.04, 2400, 'highpass', 0.08);
          } else if (mat === 'armored') {
            this.playTone(1100, 0.06, 'triangle', 0.10, 560);
            this.playNoiseBurst(0.05, 900, 'highpass', 0.10);
          } else if (mat === 'shield') {
            this.playTone(760, 0.08, 'square', 0.09, 240);
          } else {
            // Crisp pneumatic POP!
            this.playTone(680 + Math.random() * 120, 0.045, 'sine', 0.14, 190);
            this.playNoiseBurst(0.028, 1400, 'bandpass', 0.12);
          }
          break;
        }
        case 'place':
          this.playTone(320, 0.08, 'triangle', 0.18, 480);
          setTimeout(() => this.playTone(520, 0.09, 'triangle', 0.16), 45);
          break;
        case 'upgrade':
          this.playTone(440, 0.09, 'triangle', 0.2, 660);
          setTimeout(() => this.playTone(660, 0.12, 'triangle', 0.2, 880), 65);
          break;
        case 'ascend':
          this.playTone(523.25, 0.26, 'triangle', 0.24);
          this.playTone(783.99, 0.30, 'triangle', 0.22);
          setTimeout(() => {
            this.playTone(1046.5, 0.40, 'triangle', 0.24);
            this.playTone(1567.98, 0.34, 'sine', 0.10);
          }, 95);
          break;
        case 'ability':
        case 'map_mech':
          this.playTone(300, 0.18, 'sawtooth', 0.18, 600);
          this.playNoiseBurst(0.10, 1200, 'bandpass', 0.12);
          setTimeout(() => this.playTone(740, 0.22, 'sine', 0.18, 920), 90);
          break;
        case 'boss_phase':
        case 'boss_slam':
          this.playTone(110, 0.35, 'sawtooth', 0.24, 52);
          this.playNoiseBurst(0.18, 280, 'lowpass', 0.18);
          break;
        case 'boss_kill':
          this.playTone(95, 0.38, 'sawtooth', 0.26, 40);
          this.playTone(392, 0.22, 'triangle', 0.24);
          setTimeout(() => this.playTone(523, 0.22, 'triangle', 0.24), 120);
          setTimeout(() => this.playTone(784, 0.36, 'triangle', 0.24), 240);
          break;
        case 'hero_level':
          this.playTone(523, 0.12, 'triangle', 0.2);
          setTimeout(() => this.playTone(659, 0.12, 'triangle', 0.2), 70);
          setTimeout(() => this.playTone(784, 0.18, 'triangle', 0.2), 140);
          break;
        case 'leak':
          this.playTone(180, 0.22, 'sawtooth', 0.2, 75);
          break;
        case 'wave_clear':
          this.playTone(440, 0.14, 'triangle', 0.18);
          setTimeout(() => this.playTone(587, 0.18, 'triangle', 0.18), 90);
          break;
        case 'relic_offer':
          this.playTone(523, 0.12, 'sine', 0.2);
          setTimeout(() => this.playTone(659, 0.14, 'sine', 0.2), 80);
          setTimeout(() => this.playTone(1046, 0.24, 'triangle', 0.2), 170);
          break;
        case 'sell':
        case 'gold':
          this.playTone(780, 0.08, 'sine', 0.14, 1080);
          break;
        case 'achievement':
          this.playTone(587, 0.12, 'triangle', 0.2);
          setTimeout(() => this.playTone(880, 0.2, 'triangle', 0.2), 90);
          break;
        default:
          break;
      }
      if (ev.type === 'ui') this.playTone(520, 0.04, 'sine', 0.08, 620);
    }
    events.length = 0;
  }

  click() {
    this.unlock();
    this.playTone(520, 0.04, 'sine', 0.08, 640);
  }

  victory() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 0.24, 'triangle', 0.22), i * 110));
  }

  defeat() {
    [330, 293, 246, 196].forEach((f, i) => setTimeout(() => this.playTone(f, 0.28, 'sawtooth', 0.18), i * 130));
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    if (mode === 'none' || typeof window === 'undefined') return;
    const tempo = mode === 'boss' ? 300 : (mode === 'combat' ? 420 : 620);
    const scales = {
      menu: [220, 261.6, 329.6, 293.6, 220, 246.9, 329.6, 392],
      combat: [196, 233, 293.6, 261.6, 196, 220, 261.6, 349.2],
      boss: [146.8, 174.6, 164.8, 130.8, 146.8, 220, 174.6, 155.6]
    };
    const notes = scales[mode] || scales.menu;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const g = this.masterVol * this.musicVol * 0.055;
      if (g < 0.002) return;
      const idx = this.beat % notes.length;
      const freq = notes[idx];
      this.beat++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = mode === 'boss' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(g, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + (tempo / 1000) * 0.85);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + tempo / 1000);

      // Gentle fifth harmony on alternating beats for menu & combat loops
      if (mode !== 'boss' && idx % 2 === 1) {
        const harm = this.ctx.createOscillator();
        const hg = this.ctx.createGain();
        harm.type = 'sine';
        harm.frequency.setValueAtTime(freq * 1.498, now);
        hg.gain.setValueAtTime(g * 0.42, now);
        hg.gain.exponentialRampToValueAtTime(0.0005, now + (tempo / 1000) * 0.9);
        harm.connect(hg); hg.connect(this.ctx.destination);
        harm.start(now); harm.stop(now + tempo / 1000);
      }

      // Subtle warm bass root note on downbeats
      if (idx % 4 === 0) {
        const bass = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(freq * 0.5, now);
        bg.gain.setValueAtTime(g * 0.85, now);
        bg.gain.exponentialRampToValueAtTime(0.0005, now + (tempo / 1000) * 2.2);
        bass.connect(bg); bg.connect(this.ctx.destination);
        bass.start(now); bass.stop(now + (tempo / 1000) * 2.25);
      }
    }, tempo);
  }
}
