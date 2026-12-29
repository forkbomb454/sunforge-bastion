// SUNFORGE: BASTION PROTOCOL — Distinct phone vibration cues (Android bridge first, browser vibration as fallback)

/**
 * timings alternate wait/buzz in ms, strengths are 0-255 for each entry.
 * gap is the minimum time before the same cue may fire again.
 */
const CUES = {
  tap:      { timings: [0, 10],                          strengths: [0, 70],                    gap: 40 },
  snap:     { timings: [0, 7],                           strengths: [0, 55],                    gap: 60 },
  pickup:   { timings: [0, 14],                          strengths: [0, 110],                   gap: 80 },
  place:    { timings: [0, 24],                          strengths: [0, 190],                   gap: 60 },
  deny:     { timings: [0, 16, 45, 16],                  strengths: [0, 130, 0, 130],           gap: 250 },
  upgrade:  { timings: [0, 14, 35, 24],                  strengths: [0, 110, 0, 190],           gap: 80 },
  apex:     { timings: [0, 20, 40, 30, 40, 60],          strengths: [0, 120, 0, 180, 0, 255],   gap: 200 },
  ability:  { timings: [0, 18, 30, 42],                  strengths: [0, 150, 0, 230],           gap: 120 },
  heavyPop: { timings: [0, 16],                          strengths: [0, 120],                   gap: 260 },
  leak:     { timings: [0, 55, 50, 55],                  strengths: [0, 255, 0, 200],           gap: 450 },
  boss:     { timings: [0, 90, 110, 90, 110, 170],       strengths: [0, 150, 0, 200, 0, 255],   gap: 1500 },
  phase:    { timings: [0, 45, 45, 110],                 strengths: [0, 180, 0, 255],           gap: 800 },
  bossKill: { timings: [0, 60, 60, 45, 60, 240],         strengths: [0, 255, 0, 200, 0, 255],   gap: 1500 },
  victory:  { timings: [0, 30, 60, 30, 60, 30, 60, 140], strengths: [0, 150, 0, 180, 0, 210, 0, 255], gap: 2000 },
  defeat:   { timings: [0, 200, 120, 260],               strengths: [0, 200, 0, 120],           gap: 2000 }
};
export const HAPTIC_CUES = Object.keys(CUES);

export class Haptics {
  constructor(isEnabled) {
    this.isEnabled = isEnabled;
    this.last = {};
    this.quietUntil = 0;
  }

  play(name) {
    const cue = CUES[name];
    if (!cue || !this.isEnabled()) return false;
    const now = performance.now();
    if (now - (this.last[name] ?? -1e9) < cue.gap) return false;
    // A long cue (boss, leak) is not cut short by the small pops that follow it
    const total = cue.timings.reduce((a, b) => a + b, 0);
    if (now < this.quietUntil && total < 60) return false;
    this.last[name] = now;
    if (total >= 150) this.quietUntil = now + total;
    try {
      const app = window.AndroidBridge;
      if (app?.vibratePattern) app.vibratePattern(cue.timings.join(','), cue.strengths.join(','));
      else if (app?.vibrate) app.vibrate(Math.min(120, total));
      // The first entry is a wait, which the web API expresses by leaving it out
      else if (navigator.vibrate) navigator.vibrate(cue.timings.slice(1));
    } catch (_) { /* no motor, or vibration blocked by the browser */ }
    return true;
  }

  /** Match events that deserve to be felt. */
  feel(events) {
    for (const ev of events) {
      switch (ev.type) {
        case 'place': this.play('place'); break;
        case 'upgrade': this.play(ev.tier >= 5 ? 'apex' : 'upgrade'); break;
        case 'ascend': this.play('apex'); break;
        case 'ability': case 'map_mech': this.play('ability'); break;
        case 'hero_level': this.play('snap'); break;
        case 'kill': if (ev.size >= 17) this.play('heavyPop'); break;
        case 'leak': this.play('leak'); break;
        case 'boss_spawn': this.play('boss'); break;
        case 'boss_phase': this.play('phase'); break;
        case 'boss_slam': this.play('heavyPop'); break;
        case 'boss_kill': this.play('bossKill'); break;
        case 'sell': case 'gold': this.play('tap'); break;
        default: break;
      }
    }
  }
}
