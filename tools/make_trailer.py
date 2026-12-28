"""SUNFORGE: BASTION PROTOCOL v2.0 — HD 1280x720 Gameplay Showcase Trailer Generator.

Captures real Headless Chromium gameplay frames across 4 scenes, synthesizes matching
Solarian Brass music + pop/beam/boss SFX WAV audio, and encodes a fast-start H.264/AAC MP4.
"""

import os
import math
import wave
import shutil
import struct
import random
import subprocess
from playwright.sync_api import sync_playwright

URL = "http://localhost:8790/"
FRAMES_DIR = "/tmp/sunforge_trailer_frames"
WAV_PATH = "/tmp/sunforge_trailer.wav"
OUT_MP4 = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/1f600c9d-ff28-418a-a420-a52370dd3d1b/sunforge_bastion_trailer.mp4"

FPS_CAPTURE = 20
FPS_OUT = 30
DURATION_SEC = 24.0


def synthesize_audio(wav_path: str, duration: float):
    sr = 44100
    n_samples = int(sr * duration)
    rng = random.Random(42)

    # D minor / Dorian heroic Solarian Brass progression (Hz)
    chords = [
        [146.83, 220.00, 293.66, 349.23],  # Dm
        [174.61, 220.00, 261.63, 349.23],  # F
        [196.00, 246.94, 293.66, 392.00],  # G (Dorian)
        [164.81, 220.00, 261.63, 329.63],  # Am/E feel
    ]
    arp = [293.66, 349.23, 440.00, 523.25, 440.00, 392.00, 349.23, 329.63]
    boss_arp = [146.83, 146.83, 174.61, 164.81, 146.83, 220.00, 207.65, 196.00]

    # Pre-schedule satisfying pop & impact events matching action scenes (4-24s)
    pop_times = []
    t = 4.6
    while t < 11.0:
        pop_times.append((t, rng.uniform(0.6, 1.0), rng.choice(["pop", "pop", "cryo", "zap"])))
        t += rng.uniform(0.18, 0.34)
    t = 11.5
    while t < 16.5:
        pop_times.append((t, rng.uniform(0.6, 0.9), rng.choice(["pop", "zap", "chime"])))
        t += rng.uniform(0.24, 0.42)
    t = 17.5
    while t < 23.6:
        pop_times.append((t, rng.uniform(0.75, 1.1), rng.choice(["pop", "boom", "zap", "cryo"])))
        t += rng.uniform(0.16, 0.32)

    buf_l = [0.0] * n_samples
    buf_r = [0.0] * n_samples

    # 1. Warm brass pad + driving bass + heroic arpeggio + boss shift at 17s
    bpm = 128.0
    beat_sec = 60.0 / bpm
    for i in range(n_samples):
        sec = i / sr
        boss_mode = sec >= 17.0
        beat_idx = int(sec / beat_sec)
        beat_pos = (sec % beat_sec) / beat_sec
        bar_idx = (beat_idx // 4) % len(chords)
        chord = chords[bar_idx]

        # Pad swell
        env = 1.0
        if sec < 0.8:
            env = sec / 0.8
        elif sec > duration - 1.2:
            env = max(0.0, (duration - sec) / 1.2)

        pad = 0.0
        for ci, freq in enumerate(chord):
            det = 1.0 + (0.0025 if ci % 2 == 0 else -0.0025)
            pad += math.sin(2.0 * math.pi * freq * det * sec) * 0.055
            pad += math.sin(2.0 * math.pi * freq * 2.0 * sec) * 0.015

        # Bass root pulse
        bass_f = chord[0] * (0.5 if not boss_mode else 0.5)
        bass_env = math.exp(-beat_pos * (5.2 if boss_mode else 3.6))
        bass = (
            math.sin(2.0 * math.pi * bass_f * sec) * 0.24
            + math.sin(2.0 * math.pi * bass_f * 2.0 * sec) * 0.07
        ) * bass_env

        # Arpeggio lead
        sub_idx = int(sec / (beat_sec * 0.5))
        sub_pos = (sec % (beat_sec * 0.5)) / (beat_sec * 0.5)
        note = boss_arp[sub_idx % len(boss_arp)] * 2.0 if boss_mode else arp[sub_idx % len(arp)]
        lead_env = math.exp(-sub_pos * (5.0 if boss_mode else 4.2))
        lead_amp = 0.095 if sec >= 4.0 else 0.065
        lead = (
            math.sin(2.0 * math.pi * note * sec)
            + 0.35 * math.sin(2.0 * math.pi * note * 2.0 * sec)
        ) * lead_env * lead_amp

        # Subtle percussion kick on downbeats during combat
        kick = 0.0
        if sec >= 4.0 and (beat_idx % (1 if boss_mode else 2) == 0):
            k_f = 135.0 * math.exp(-beat_pos * 18.0) + 42.0
            kick = math.sin(2.0 * math.pi * k_f * (beat_pos * beat_sec)) * math.exp(-beat_pos * 11.0) * (0.20 if boss_mode else 0.12)

        pan = math.sin(sec * 0.9) * 0.12
        base = (pad + bass + kick) * env
        buf_l[i] += base + lead * (1.0 - pan) * env
        buf_r[i] += base + lead * (1.0 + pan) * env

    # 2. Layer crisp pneumatic pops, cryo shatters, voltaic zaps, relic chimes, and boss booms
    for ev_t, gain, kind in pop_times:
        start = int(ev_t * sr)
        if kind == "pop":
            length = int(0.065 * sr)
            f0 = rng.uniform(520.0, 760.0)
            for k in range(min(length, n_samples - start)):
                dt = k / sr
                p_env = math.exp(-dt * 55.0)
                sig = (math.sin(2.0 * math.pi * (f0 * math.exp(-dt * 12.0)) * dt) * 0.22
                       + (rng.random() * 2 - 1) * 0.08 * math.exp(-dt * 90.0)) * p_env * gain
                buf_l[start + k] += sig * 0.9
                buf_r[start + k] += sig * 1.0
        elif kind == "cryo":
            length = int(0.09 * sr)
            for k in range(min(length, n_samples - start)):
                dt = k / sr
                c_env = math.exp(-dt * 38.0)
                sig = (math.sin(2.0 * math.pi * 1950.0 * dt) * 0.08
                       + math.sin(2.0 * math.pi * 2840.0 * dt) * 0.06
                       + (rng.random() * 2 - 1) * 0.05) * c_env * gain
                buf_l[start + k] += sig * 1.0
                buf_r[start + k] += sig * 0.78
        elif kind == "zap":
            length = int(0.08 * sr)
            for k in range(min(length, n_samples - start)):
                dt = k / sr
                z_env = math.exp(-dt * 42.0)
                f = 920.0 - 520.0 * (dt / 0.08)
                sq = 1.0 if math.sin(2.0 * math.pi * f * dt) >= 0 else -1.0
                sig = sq * 0.045 * z_env * gain
                buf_l[start + k] += sig * 0.8
                buf_r[start + k] += sig * 1.0
        elif kind == "chime":
            length = int(0.32 * sr)
            for k in range(min(length, n_samples - start)):
                dt = k / sr
                ch_env = math.exp(-dt * 9.0)
                sig = (math.sin(2.0 * math.pi * 587.33 * dt) * 0.08
                       + math.sin(2.0 * math.pi * 880.0 * dt) * 0.06) * ch_env * gain
                buf_l[start + k] += sig
                buf_r[start + k] += sig
        elif kind == "boom":
            length = int(0.24 * sr)
            for k in range(min(length, n_samples - start)):
                dt = k / sr
                b_env = math.exp(-dt * 12.0)
                sig = (math.sin(2.0 * math.pi * (95.0 * math.exp(-dt * 7.0) + 34.0) * dt) * 0.24
                       + (rng.random() * 2 - 1) * 0.09 * math.exp(-dt * 20.0)) * b_env * gain
                buf_l[start + k] += sig
                buf_r[start + k] += sig

    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(n_samples):
            l = max(-0.96, min(0.96, buf_l[i]))
            r = max(-0.96, min(0.96, buf_r[i]))
            frames += struct.pack("<hh", int(l * 32767), int(r * 32767))
        wf.writeframes(frames)


class Recorder:
    def __init__(self, page):
        self.page = page
        self.idx = 0

    def capture(self, count: int, wait_ms: int = 50):
        for _ in range(count):
            self.page.screenshot(path=f"{FRAMES_DIR}/frame_{self.idx:04d}.png")
            self.idx += 1
            if wait_ms > 0:
                self.page.wait_for_timeout(wait_ms)


def run():
    if os.path.exists(FRAMES_DIR):
        shutil.rmtree(FRAMES_DIR)
    os.makedirs(FRAMES_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)

    print("Synthesizing 24s stereo audio soundtrack...")
    synthesize_audio(WAV_PATH, DURATION_SEC)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector('[data-testid="main-menu"]')

        # Enable all towers/maps for full showcase
        page.click('[data-testid="btn-settings"]')
        page.wait_for_selector('[data-testid="chk-unlock-all"]')
        page.check('[data-testid="chk-unlock-all"]')
        page.click('[data-testid="btn-modal-close"]')
        page.wait_for_timeout(200)

        rec = Recorder(page)

        # ---- SCENE 1 (4.0s = 80 frames): Main Menu -> Play Select ----
        rec.capture(38, 40)
        page.click('[data-testid="btn-play"]')
        page.wait_for_selector('[data-testid="modal-play"]')
        rec.capture(42, 40)

        # ---- SCENE 2 (7.0s = 140 frames): Sunlit Gate Elemental Crossfire ----
        page.click('[data-hero="kaelith"]')
        page.click('[data-testid="btn-launch-match"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(250)
        page.evaluate("""async () => {
            const ts = await import('/src/engine/TowerSystem.js');
            const hs = await import('/src/engine/HeroSystem.js');
            const s = window.__SUNFORGE__.getState();
            const sm = { profile: window.__SUNFORGE__.getProfile(), isTowerUnlocked: () => true };
            s.gold = 165000;
            const put = (id, x, y) => { const r = ts.placeTower(s, id, x, y, sm); return r && r.ok ? r.tower : null; };
            const t1 = put('marksman', 355, 195);
            const t2 = put('cryomancer', 520, 380);
            const t3 = put('pyromancer', 580, 380);
            const t4 = put('sunweaver', 550, 430);
            const t5 = put('warden', 675, 205);
            const t6 = put('artillery', 740, 205);
            const up = (t, p, n) => { for (let i = 0; i < n; i++) if (t && t.tiers) ts.upgradeTower(s, t, p, sm); };
            up(t1, 0, 4); up(t1, 1, 2);
            up(t2, 0, 3); up(t2, 1, 2);
            up(t3, 0, 5); up(t3, 1, 2);
            up(t4, 0, 5); up(t4, 1, 2);
            if (t4) ts.ascendTower(s, t4, sm);
            up(t5, 0, 4); up(t5, 2, 2);
            up(t6, 0, 4); up(t6, 1, 2);
            const hsSpot = ts.findSmartPlacementSpot(s, s.heroId, true);
            hs.deployHero(s, hsSpot.x, hsSpot.y, sm);
            s.wave = 7;
            s.speed = 2;
        }""")
        page.click('[data-testid="btn-send-wave"]')
        page.wait_for_timeout(700)
        rec.capture(100, 45)
        page.click('[data-testid="tab-stats"]')
        rec.capture(40, 45)

        # ---- SCENE 3 (6.0s = 120 frames): Amber Riverbank Bridges & Relic Draft ----
        page.goto(URL, wait_until="networkidle")
        page.click('[data-testid="btn-play"]')
        page.wait_for_selector('[data-testid="map-card-amber_bridge"]')
        page.click('[data-testid="map-card-amber_bridge"]')
        page.click('[data-testid="btn-launch-match"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(200)
        page.evaluate("""async () => {
            const ts = await import('/src/engine/TowerSystem.js');
            const s = window.__SUNFORGE__.getState();
            const sm = { profile: window.__SUNFORGE__.getProfile(), isTowerUnlocked: () => true };
            s.gold = 95000;
            const put = (id, x, y) => { const r = ts.placeTower(s, id, x, y, sm); return r && r.ok ? r.tower : null; };
            const t1 = put('sunweaver', 185, 245);
            const t2 = put('tesla', 760, 300);
            const t3 = put('alchemist', 760, 215);
            const t4 = put('cryomancer', 330, 305);
            const up = (t, p, n) => { for (let i = 0; i < n; i++) if (t && t.tiers) ts.upgradeTower(s, t, p, sm); };
            up(t1, 1, 4);
            up(t2, 0, 5);
            up(t3, 0, 4);
            up(t4, 0, 4);
            s.wave = 5;
            s.speed = 2;
        }""")
        page.click('[data-testid="btn-send-wave"]')
        page.wait_for_timeout(650)
        rec.capture(70, 45)
        page.evaluate("() => window.__SUNFORGE__.offerRelicDraft()")
        page.wait_for_selector('[data-testid="btn-relic-draft"]:not(.hidden)')
        page.click('[data-testid="btn-relic-draft"]')
        page.wait_for_selector('[data-testid="relic-draft-modal"]')
        rec.capture(34, 45)
        page.locator('[data-pick-relic]').first.click()
        rec.capture(16, 45)

        # ---- SCENE 4 (7.0s = 140 frames): Clockwork Plaza Boss Rush Showdown ----
        page.goto(URL, wait_until="networkidle")
        page.click('[data-testid="btn-play"]')
        page.wait_for_selector('[data-testid="map-card-clockwork_plaza"]')
        page.click('[data-testid="map-card-clockwork_plaza"]')
        page.click('[data-testid="mode-card-boss_rush"]')
        page.click('[data-hero="malakor"]')
        page.click('[data-testid="btn-launch-match"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(200)
        page.evaluate("""async () => {
            const ts = await import('/src/engine/TowerSystem.js');
            const hs = await import('/src/engine/HeroSystem.js');
            const s = window.__SUNFORGE__.getState();
            const sm = { profile: window.__SUNFORGE__.getProfile(), isTowerUnlocked: () => true };
            s.gold = 240000;
            hs.deployHero(s, 335, 240, sm);
            const list = [
                ['sunweaver', 625, 240, 0, 5, 1, 2, 2],
                ['cryomancer', 335, 440, 0, 4, 2, 2, 0],
                ['pyromancer', 480, 175, 0, 5, 1, 2, 0],
                ['assassin', 335, 175, 0, 5, 1, 2, 0],
                ['warden', 625, 175, 0, 5, 1, 2, 1],
            ];
            for (const [id, x, y, p1, n1, p2, n2, asc] of list) {
                const r = ts.placeTower(s, id, x, y, sm);
                const t = r && r.ok ? r.tower : null;
                if (t && t.tiers) {
                    for (let i = 0; i < n1; i++) ts.upgradeTower(s, t, p1, sm);
                    for (let i = 0; i < n2; i++) ts.upgradeTower(s, t, p2, sm);
                    for (let i = 0; i < asc; i++) ts.ascendTower(s, t, sm);
                }
            }
            s.speed = 2;
        }""")
        page.click('[data-testid="btn-send-wave"]')
        page.wait_for_timeout(600)
        rec.capture(140, 45)

        browser.close()

    print(f"Captured {rec.idx} frames. Encoding MP4 via ffmpeg...")
    cmd = [
        "ffmpeg", "-y",
        "-framerate", str(FPS_CAPTURE),
        "-i", f"{FRAMES_DIR}/frame_%04d.png",
        "-i", WAV_PATH,
        "-vf", f"fps={FPS_OUT},format=yuv420p",
        "-c:v", "libx264", "-preset", "fast", "-crf", "21",
        "-movflags", "+faststart",
        "-c:a", "aac", "-b:a", "160k",
        "-shortest",
        OUT_MP4,
    ]
    subprocess.run(cmd, check=True)
    shutil.rmtree(FRAMES_DIR, ignore_errors=True)
    if os.path.exists(WAV_PATH):
        os.remove(WAV_PATH)
    print(f"Trailer saved to {OUT_MP4}")


if __name__ == "__main__":
    run()
