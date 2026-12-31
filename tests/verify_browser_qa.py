"""Plays the game in a real browser and fails on anything broken.

Desktop end-to-end flow, Android Landscape & Portrait, a OnePlus 15R sized phone driven by real touches,
the Android app bridge, and a battle on every one of the 12 maps in both orientations.

    pip install playwright && playwright install chromium
    python3 tests/verify_browser_qa.py            # everything, sections side by side
    python3 tests/verify_browser_qa.py desktop    # one section

It serves the game itself, needs no internet, and leaves screenshots in qa_shots/ (or $SUNFORGE_QA_OUT).
Set CHROME_PATH to use a specific browser.
"""

import functools
import http.server
import json
import re
import os
import sys
import threading
import time
import traceback
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get("SUNFORGE_QA_OUT") or ROOT / "qa_shots")

# CSS sizes. The OnePlus 15R (2800x1272) is about 933x424 at its default display size.
PHONE = {"land": (933, 424), "port": (424, 933)}
MAP_IDS = [
    "sunlit_gate", "amber_bridge", "whisper_orchard", "quarry_switch", "frost_canyon", "clockwork_plaza",
    "verdant_bayou", "sunken_ruins", "obsidian_caldera", "tri_bastion", "aether_circuit", "crown_eclipse",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def log_message(self, *args):
        pass


def serve():
    """Serves the repository on a free local port."""
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/"


def launch(p):
    args = ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]
    tried = []
    for path in (os.environ.get("CHROME_PATH"), "", "/usr/bin/google-chrome", "/usr/bin/chromium", "/opt/pw-browsers/chromium"):
        if path is None or (path and not os.path.exists(path)):
            continue
        try:
            return p.chromium.launch(args=args, **({"executable_path": path} if path else {}))
        except Exception as e:  # noqa: BLE001 - try the next browser
            tried.append(f"{path or 'Playwright browser'}: {str(e).splitlines()[0]}")
    raise RuntimeError("No Chromium found. Run 'playwright install chromium' or set CHROME_PATH.\n" + "\n".join(tried))


def watch(page, errors, tag):
    page.on("console", lambda m: errors.append(f"{tag}.{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"{tag}.pageerror: {e}"))


# Controls that leave the screen, cover each other, or a battlefield squeezed too small. Returns a list of problems.
LAYOUT = """() => {
  const out = [], W = innerWidth, H = innerHeight;
  const box = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  const name = (e) => e.dataset.testid || e.id || e.className;
  for (const e of document.querySelectorAll('#hudRoot button, #hudRoot .readout, #hudRoot .boss-card')) {
    const r = box(e);
    if (!r || e.closest('.sidebar-scroll, .ability-dock, .choices, .unit-panel')) continue;
    if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) out.push(`off screen: ${name(e)}`);
  }
  const bar = [...document.querySelectorAll('.side-top > *, .hud-stats > *')].map((e) => [name(e), box(e)]).filter((x) => x[1]);
  bar.forEach(([a, p], i) => bar.slice(i + 1).forEach(([b, q]) => {
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(`${a} covers ${b}`);
  }));
  const field = document.querySelector('.field').getBoundingClientRect();
  if (field.width < 300) out.push(`battlefield only ${Math.round(field.width)}px wide`);
  for (const e of document.querySelectorAll('.ability-btn')) {
    const r = box(e);
    if (r && Math.min(r.right, field.right) - Math.max(r.left, field.left) > 1 && Math.min(r.bottom, field.bottom) - Math.max(r.top, field.top) > 1) out.push(`${name(e)} covers the battlefield`);
  }
  return out;
}"""

# Buttons whose real touch area (by hit-testing, not by looks) is under 44x44. Half-scrolled ones are skipped.
THUMBS = """(root) => {
  const out = [];
  for (const e of document.querySelectorAll(`${root} button, ${root} a, ${root} select, ${root} input`)) {
    const b = e.getBoundingClientRect();
    if (!b.width || e.disabled) continue;
    let port = e.parentElement, cut = false;
    for (; port && port !== document.body; port = port.parentElement) {
      if (!/auto|scroll|hidden/.test(getComputedStyle(port).overflowY)) continue;
      const p = port.getBoundingClientRect();
      if (b.top < p.top - 1 || b.bottom > p.bottom + 1 || b.left < p.left - 1 || b.right > p.right + 1) cut = true;
    }
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const mine = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || (t.closest('label') || {}).control === e); };
    if (cut || !mine(cx, cy)) continue;
    const reach = (dx, dy) => { let n = 0; while (n < 22 && mine(cx + dx * (n + 1), cy + dy * (n + 1))) n++; return n; };
    const w = reach(-1, 0) + reach(1, 0) + 1, h = reach(0, -1) + reach(0, 1) + 1;
    if (w < 43 || h < 43) out.push(`${e.dataset.testid || e.id || e.className}: ${w}x${h}`);
  }
  return out;
}"""

# Stands in for the Java side of the Android app and records every call.
FAKE_BRIDGE = """(() => {
  const calls = window.__calls = [];
  const log = (name) => (...args) => { calls.push([name, ...args]); };
  window.AndroidBridge = {
    isAndroidApp: () => true, insets: () => (innerWidth > innerHeight ? '0,0,0,38,34' : '38,0,0,0,34'),
    vibrate: log('vibrate'), vibratePattern: log('vibratePattern'), guardEdges: log('guardEdges'),
    setRefreshLimit: log('setRefreshLimit'), setOrientation: log('setOrientation')
  };
})()"""

AIM = """async ([wx, wy]) => {
  // Where must the finger be for the tower to hover over this spot?
  const { toWorld } = await import('/src/ui/DragPlace.js');
  const c = document.getElementById('gameCanvas'), r = c.getBoundingClientRect(), x = r.left + wx / 960 * r.width;
  let best = r.top, gap = 1e9;
  for (let y = r.top; y <= r.bottom; y += 0.5) { const d = Math.abs(toWorld(c, x, y, true).y - wy); if (d < gap) { gap = d; best = y; } }
  return [x, best, toWorld(c, x, best, false).y];
}"""


# Emoji look different on every phone, so the game draws its own pictures. Its two typefaces ship with it.
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F]")


def plain(page, where):
    text = page.evaluate("() => document.body.innerText + [...document.querySelectorAll('[aria-label],[title]')].map(e => (e.getAttribute('aria-label') || '') + (e.title || '')).join(' ')")
    assert not EMOJI.search(text), f"Emoji on the {where}: {EMOJI.findall(text)}"
    assert not re.search(r"undefined|NaN|\[object", text), f"Broken text on the {where}: {text[:300]}"
    missing = page.evaluate("async () => { await document.fonts.ready; return ['400 20px Lalezar', '500 16px \"Baloo Bhaijaan 2\"'].filter(f => !document.fonts.check(f)); }")
    assert not missing, f"Typefaces not loaded on the {where}: {missing}"


def desktop(URL, errors):
    """The whole game with a mouse at 1280x720."""
    with sync_playwright() as p:
        browser = launch(p)

        # ---- Desktop, 1280x720 ----
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        watch(page, errors, "desktop")

        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector('[data-testid="main-menu"]')
        assert page.locator("h1").count() == 1, "Must have single h1"
        plain(page, "title screen")
        apk_btn = page.locator('[data-testid="btn-download-apk"]')
        assert apk_btn.is_visible(), "APK download button must be visible on web browser"
        assert apk_btn.get_attribute("href") == "./dist/sunforge-bastion-android.apk", "APK href mismatch"

        # Test EN <-> Arabic toggle on Main Menu
        page.click('[data-testid="btn-lang"]')
        page.wait_for_timeout(120)
        ar_text = page.locator('[data-testid="main-menu"]').inner_text()
        assert "العب" in ar_text and "الورشة" in ar_text, f"Arabic toggle did not switch menu text: {ar_text}"
        page.click('[data-testid="btn-lang"]')
        page.wait_for_timeout(120)
        en_text = page.locator('[data-testid="main-menu"]').inner_text()
        assert "Play" in en_text and "Workshop" in en_text, f"English toggle did not restore menu text: {en_text}"
        page.screenshot(path=f"{OUT}/01_desktop_menu.png")

        # Test Talent Tree buy & 100% reset
        page.click('[data-testid="btn-talents"]')
        page.wait_for_selector('[data-testid="modal-talents"]')
        rank = lambda: page.evaluate("() => window.__SUNFORGE__.getProfile().talents.off_edge || 0")
        cores = lambda: page.evaluate("() => window.__SUNFORGE__.getProfile().starCores")
        before = cores()
        page.click('[data-testid="talent-off_edge"]')
        assert rank() == 0 and cores() == before, "Looking at a talent must not buy it"
        page.click('[data-testid="btn-learn"]')
        assert rank() == 1 and cores() < before, f"Learn should add one rank and cost cores: rank {rank()}, cores {before} -> {cores()}"
        page.click('[data-testid="btn-reset-talents"]')
        assert rank() == 0 and cores() == before, f"Reset must give every core back: rank {rank()}, cores {before} -> {cores()}"
        page.click('[data-testid="btn-modal-close"]')

        # Test Hero Hall & Codex (verify 21 towers + 28 enemy portraits)
        page.click('[data-testid="btn-heroes"]')
        page.wait_for_selector('[data-testid="modal-heroes"]')
        page.screenshot(path=f"{OUT}/02_desktop_heroes.png")
        page.click('[data-testid="btn-modal-close"]')

        page.click('[data-testid="btn-codex"]')
        page.wait_for_selector('[data-testid="modal-codex"]')
        tower_ports = page.locator('[data-codex-port]').count()
        assert tower_ports == 21, f"Expected 21 codex tower portraits, got {tower_ports}"
        page.click('[data-ct="enemies"]')
        page.wait_for_timeout(100)
        enemy_ports = page.locator('[data-enemy-port]').count()
        assert enemy_ports == 28, f"Expected 28 codex enemy portraits, got {enemy_ports}"
        page.click('[data-testid="btn-modal-close"]')

        # Test Unlock-All Sandbox toggle
        page.click('[data-testid="btn-settings"]')
        page.wait_for_selector('[data-testid="modal-settings"]')
        page.check('[data-testid="chk-unlock-all"]')
        page.click('[data-testid="btn-modal-close"]')

        # Launch campaign match on Sunlit Gate (Standard)
        page.click('[data-testid="btn-play"]')
        page.wait_for_selector('[data-testid="modal-play"]')
        page.screenshot(path=f"{OUT}/03_desktop_map_select.png")
        page.click('[data-testid="btn-launch-match"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(400)

        # Sound switch in the pause menu
        page.click('[data-testid="btn-pause"]')
        for pressed in ("true", "false"):
            page.click('[data-testid="btn-mute"]')
            assert page.get_attribute('[data-testid="btn-mute"]', "aria-pressed") == pressed, f"Expected muted={pressed}"
            assert page.evaluate("() => String(window.__SUNFORGE__.getProfile().settings.muted)") == pressed, "The sound switch must reach the settings"
        plain(page, "pause menu")
        page.click('[data-testid="btn-guide"]')
        page.wait_for_selector('[data-testid="guide-board"]')
        plain(page, "guide")
        page.click('[data-testid="btn-close-reader"]')
        page.click("#pzResume")

        # The shop holds all 21 towers and the hero
        cards = page.locator('[data-testid^="shop-tower-"]').count()
        assert cards == 21, f"Expected 21 towers in the shop, got {cards}"
        plain(page, "shop")
        assert page.locator('[data-testid="shop-tower-sunweaver"]').is_visible(), "Sunweaver card missing"
        assert page.locator('[data-testid="shop-tower-warden"]').is_visible(), "Warden card missing"

        # Place Marksman via shop + drop button (tests Smart Placement + Touch-safe Drop-and-Lock)
        page.click('[data-testid="shop-tower-marksman"]')
        page.wait_for_selector('[data-testid="btn-drop"]')
        box = page.locator("#gameCanvas").bounding_box()
        px = box["x"] + (355 / 960.0) * box["width"]
        py = box["y"] + (195 / 600.0) * box["height"]
        page.mouse.move(px, py)
        page.wait_for_timeout(120)
        page.click('[data-testid="btn-drop"]')
        page.wait_for_selector('[data-testid="tower-inspector"]')

        # Verify Sell refund readout format
        sell_txt = page.locator('[data-testid="btn-sell-tower"]').inner_text()
        assert re.search(r"\+\d+", sell_txt), f"Sell button missing refund amount: {sell_txt}"

        # Upgrade Path 0 Tier 1 & switch targeting mode to Strongest
        page.click('[data-testid="upg-path-0"]')
        page.click('[data-testid="tgt-next"]')
        page.click('[data-testid="tgt-next"]')
        assert page.evaluate("() => window.__SUNFORGE__.getState().towers.at(-1).targetMode") == "Strongest", "The aim arrows must step through the choices"
        page.wait_for_timeout(150)

        # Grant gold & place Cryomancer + Pyromancer + Warden + Artillery (hold off Sunweaver to screenshot Live Synergy Preview!)
        placed = page.evaluate("""() => {
            const s = window.__SUNFORGE__.getState();
            s.gold = 65000;
            return [
                !!window.__SUNFORGE__.placeTestTower('cryomancer', 520, 380),
                !!window.__SUNFORGE__.placeTestTower('pyromancer', 580, 380),
                !!window.__SUNFORGE__.placeTestTower('warden', 675, 205),
                !!window.__SUNFORGE__.placeTestTower('artillery', 740, 205),
            ];
        }""")
        assert all(placed), f"Some test towers failed to place: {placed}"

        # Live Synergy Preview Screenshot: hover Sunweaver near Cryomancer (520, 380) at (550, 430)
        page.wait_for_selector('[data-testid="shop-tower-sunweaver"]')
        page.click('[data-testid="shop-tower-sunweaver"]')
        page.wait_for_selector('[data-testid="btn-drop"]')
        box = page.locator("#gameCanvas").bounding_box()
        sx = box["x"] + (550 / 960.0) * box["width"]
        sy = box["y"] + (430 / 600.0) * box["height"]
        page.mouse.move(sx, sy)
        page.wait_for_timeout(180)
        page.screenshot(path=f"{OUT}/07b_synergy_preview.png")
        page.click('[data-testid="btn-drop"]')
        page.wait_for_selector('[data-testid="tower-inspector"]')

        # Upgrade Sunweaver to Tier 5 via UI and trigger Sunforge Ascendancy I!
        for _ in range(5):
            page.click('[data-testid="upg-path-0"]')
            page.wait_for_timeout(60)
        page.wait_for_selector('[data-testid="btn-ascend-tower"]')
        page.click('[data-testid="btn-ascend-tower"]')
        page.wait_for_timeout(150)
        asc_check = page.evaluate("""() => {
            const s = window.__SUNFORGE__.getState();
            const sw = s.towers.find(t => t.defId === 'sunweaver');
            return sw ? { tiers: sw.tiers, ascended: sw.ascended } : null;
        }""")
        print("Ascended Sunweaver:", json.dumps(asc_check))
        assert asc_check and asc_check["ascended"] == 1, f"Expected Sunweaver ascended=1: {asc_check}"
        assert "Ascended I" in page.locator('[data-testid="tower-inspector"]').inner_text()

        # 10-Wave Tactical Intel Modal
        page.click('[data-testid="btn-wave-intel"]')
        page.wait_for_selector('[data-testid="wave-intel-modal"]')
        page.wait_for_timeout(120)
        page.screenshot(path=f"{OUT}/07_wave_intel_modal.png")
        page.click('[data-testid="btn-close-intel"]')
        page.wait_for_timeout(100)

        # Bastion Relic Draft Modal
        page.evaluate("() => window.__SUNFORGE__.offerRelicDraft()")
        page.wait_for_selector('[data-testid="btn-relic-draft"]:not(.hidden)')
        page.click('[data-testid="btn-relic-draft"]')
        page.wait_for_selector('[data-testid="relic-draft-modal"]')
        page.wait_for_timeout(120)
        page.screenshot(path=f"{OUT}/08_relic_draft_modal.png")
        page.locator('[data-pick-relic]').first.click()
        page.wait_for_timeout(150)
        relic_cnt = page.evaluate("() => window.__SUNFORGE__.getState().relics.length")
        assert relic_cnt == 1, f"Expected 1 relic after draft pick, got {relic_cnt}"

        # Activate Map Mechanic, set speed 3x, send Wave 1
        page.click('[data-testid="btn-map-mech"]')
        page.click('[data-testid="btn-send-wave"]')
        page.click('[data-testid="btn-speed"]')  # 2x
        page.click('[data-testid="btn-speed"]')  # 3x
        assert page.evaluate("() => window.__SUNFORGE__.getState().speed") == 3, "The play button must set the speed during a round"
        page.wait_for_timeout(1200)

        # Live Enemy Inspector (pause right on selection so Wave 1 Ash isn't 1-shot before screenshot)
        first_enemy_id = page.evaluate("""() => {
            const s = window.__SUNFORGE__.getState();
            const en = s.enemies.find(e => !e.dead);
            if (en) {
                s.paused = true;
                window.__SUNFORGE__.selectEnemy(en.id);
            }
            return en ? en.id : null;
        }""")
        assert first_enemy_id is not None, "Expected at least 1 live enemy on Wave 1"
        page.wait_for_selector('[data-testid="enemy-inspector"]')
        page.wait_for_timeout(150)
        page.screenshot(path=f"{OUT}/09_enemy_inspector.png")
        page.evaluate("() => { window.__SUNFORGE__.getState().paused = false; }")

        # Continue combat for beams/flames/particles, then screenshot DPS tab
        page.wait_for_timeout(1400)
        page.click('[data-testid="btn-pause"]')
        page.click('[data-testid="btn-stats"]')
        page.wait_for_selector('[data-testid="dps-meter"]')
        page.wait_for_timeout(100)
        page.screenshot(path=f"{OUT}/04_desktop_combat.png")

        st = page.evaluate("""() => {
            const s = window.__SUNFORGE__.getState();
            return {
                wave: s.wave,
                kills: s.kills,
                dmg: Math.round(s.totalDamage),
                towers: s.towers.length,
                syns: s.activeSynergies,
                relics: s.relics.length
            };
        }""")
        print("Desktop combat state:", json.dumps(st))
        assert st["wave"] >= 1 and st["towers"] == 6, f"Expected 6 towers: {st}"
        for req_syn in ("thermal_fracture", "prismatic_focus", "seismic_artillery"):
            assert req_syn in st["syns"], f"Missing synergy {req_syn}: {st['syns']}"
        assert st["relics"] == 1, f"Expected 1 relic: {st}"
        assert st["dmg"] > 0, f"Expected positive combat damage: {st}"

        # Save from the pause menu, reload, verify Continue restores towers, ascended rank & relics
        page.click('[data-testid="btn-close-reader"]')
        page.wait_for_selector('[data-testid="pause-menu"]')
        page.click('[data-testid="btn-save-match"]')
        page.reload(wait_until="networkidle")
        page.wait_for_selector('[data-testid="btn-continue"]')
        page.click('[data-testid="btn-continue"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(200)
        restored = page.evaluate("""() => {
            const s = window.__SUNFORGE__.getState();
            const sw = s.towers.find(t => t.defId === 'sunweaver');
            return { towers: s.towers.length, relics: s.relics.length, swAscended: sw ? sw.ascended : 0 };
        }""")
        print("Restored save state:", json.dumps(restored))
        assert restored["towers"] >= 5 and restored["relics"] == 1 and restored["swAscended"] == 1, f"Continue restored {restored}"

        # ---- Amber Riverbank biome shot (bridge shadows, stone sills, brass bollards, chevrons) ----
        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector('[data-testid="btn-play"]')
        page.click('[data-testid="btn-play"]')
        page.wait_for_selector('[data-testid="map-card-amber_bridge"]')
        page.click('[data-testid="map-card-amber_bridge"]')
        page.click('[data-testid="btn-launch-match"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(300)
        amber_placed = page.evaluate("""() => {
            const s = window.__SUNFORGE__.getState();
            s.gold = 10000;
            return [
                !!window.__SUNFORGE__.placeTestTower('sunweaver', 185, 245),
                !!window.__SUNFORGE__.placeTestTower('tesla', 760, 300),
            ];
        }""")
        assert all(amber_placed), f"Amber bridge towers failed: {amber_placed}"
        page.click('[data-testid="btn-send-wave"]')
        page.click('[data-testid="btn-speed"]')
        page.click('[data-testid="btn-speed"]')
        page.wait_for_timeout(900)
        page.screenshot(path=f"{OUT}/10_biome_amber_bridge.png")

        # ---- Clockwork Plaza Boss Rush with bespoke Hero Malakor + Kragmor Boss model ----
        page.goto(URL, wait_until="networkidle")
        page.click('[data-testid="btn-play"]')
        page.wait_for_selector('[data-testid="map-card-clockwork_plaza"]')
        page.click('[data-testid="map-card-clockwork_plaza"]')
        page.click('[data-testid="mode-card-boss_rush"]')
        page.click('[data-hero="malakor"]')
        page.click('[data-testid="btn-launch-match"]')
        page.wait_for_selector('#gameCanvas')
        page.wait_for_timeout(250)
        page.evaluate("""async () => {
            const hs = await import('/src/engine/HeroSystem.js');
            const ts = await import('/src/engine/TowerSystem.js');
            const s = window.__SUNFORGE__.getState();
            const sm = { profile: window.__SUNFORGE__.getProfile(), isTowerUnlocked: () => true };
            s.gold = 65000;
            hs.deployHero(s, 335, 240, sm);
            const r1 = ts.placeTower(s, 'sunweaver', 625, 240, sm);
            if (r1.ok) { for (let i = 0; i < 5; i++) ts.upgradeTower(s, r1.tower, 0, sm); ts.ascendTower(s, r1.tower, sm); }
            const r2 = ts.placeTower(s, 'cryomancer', 335, 440, sm);
            if (r2.ok) { for (let i = 0; i < 3; i++) ts.upgradeTower(s, r2.tower, 0, sm); }
            const r3 = ts.placeTower(s, 'artillery', 480, 175, sm);
            if (r3.ok) { for (let i = 0; i < 3; i++) ts.upgradeTower(s, r3.tower, 0, sm); }
        }""")
        page.click('[data-testid="btn-send-wave"]')
        page.click('[data-testid="btn-speed"]')
        page.wait_for_timeout(2200)
        page.screenshot(path=f"{OUT}/11_boss_hero_models.png")
        ctx.close()

        browser.close()


def small_phones(URL, errors):
    """The original quick checks at 844x390 and 390x844."""
    with sync_playwright() as p:
        browser = launch(p)
        for tag, (w, h), shot in (("land", (844, 390), "05_android_landscape"), ("port", (390, 844), "06_android_portrait")):
            ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=True, is_mobile=True)
            page = ctx.new_page()
            watch(page, errors, tag)
            page.goto(URL, wait_until="networkidle")
            page.click('[data-testid="btn-play"]')
            page.click('[data-testid="btn-launch-match"]')
            page.wait_for_selector('#gameCanvas')
            page.wait_for_timeout(350)
            page.evaluate("() => { window.__SUNFORGE__.placeTestTower('marksman', 355, 195); }")
            page.click('[data-testid="btn-send-wave"]')
            page.wait_for_timeout(550)
            page.screenshot(path=f"{OUT}/{shot}.png")
            assert not (bad := page.evaluate(LAYOUT)), f"{tag} {w}x{h} layout: {bad}"
            ctx.close()
        browser.close()


def phone(URL, errors, side):
    """OnePlus 15R size with a punch-hole and round corners, driven by real touch events through the app bridge."""
    w, h = PHONE[side]
    with sync_playwright() as p:
        browser = launch(p)
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=True, is_mobile=True)
        page = ctx.new_page()
        page.set_default_timeout(15000)
        watch(page, errors, f"phone-{side}")
        page.add_init_script(FAKE_BRIDGE)
        page.goto(URL, wait_until="networkidle")
        state = lambda js: page.evaluate("() => { const G = window.__SUNFORGE__, s = G.getState(); return (%s); }" % js)  # noqa: E731
        calls = lambda name: page.evaluate("(n) => window.__calls.filter((c) => c[0] === n).map((c) => c.slice(1))", name)  # noqa: E731
        cdp = ctx.new_cdp_session(page)
        touch = lambda kind, pts: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y} for x, y in pts]})  # noqa: E731

        # Main menu: the battle behind it runs on its own and never touches the profile
        assert page.locator('[data-testid="btn-download-apk"]').count() == 0, "The app must not offer to download itself"
        before = page.evaluate("() => JSON.stringify(window.__SUNFORGE__.getProfile())")
        page.wait_for_function("() => window.__SUNFORGE__.getBackdrop().state?.towers.length > 0")
        page.wait_for_timeout(900)
        assert page.evaluate("() => JSON.stringify(window.__SUNFORGE__.getProfile())") == before, "The menu battle changed the player's profile"
        assert not (bad := page.evaluate(THUMBS, "#menuRoot")), f"Menu buttons too small: {bad}"
        page.screenshot(path=f"{OUT}/12_phone_{side}_menu.png")
        page.tap('[data-testid="btn-settings"]')
        page.select_option('[data-testid="sel-screen"]', "landscape")
        page.select_option('[data-testid="sel-screen"]', "auto")
        assert [c[0] for c in calls("setOrientation")][-2:] == ["landscape", "auto"], "Rotation setting does not reach the app"
        assert calls("setRefreshLimit")[0] == [120], "The app must ask for a smooth screen"
        page.tap('[data-testid="btn-modal-close"]')

        page.tap('[data-testid="btn-play"]')
        page.tap('[data-testid="btn-launch-match"]')
        page.wait_for_selector('[data-testid="shop-tower-marksman"]')
        page.wait_for_timeout(300)
        assert page.evaluate("() => window.__SUNFORGE__.getBackdrop().state === null"), "The menu battle must stop during a match"
        edge = page.locator("[data-testid=btn-map-mech]" if side == "land" else "#hudLives").first.bounding_box()
        assert (edge["x"] if side == "land" else edge["y"]) >= 38, f"Controls sit under the punch-hole: {edge}"
        guard = [float(v) for v in calls("guardEdges")[-1][0].split(",")]
        shop = page.locator("#sidebarBody").bounding_box()
        assert abs(guard[0] - shop["x"]) < 2 and abs(guard[1] - shop["y"]) < 2, f"Edge guard {guard} does not match the shop {shop}"

        if side == "port":
            over = page.evaluate("() => { const s = document.querySelector('#sidebarBody'); return s.scrollHeight - s.clientHeight; }")
            assert over <= 0, f"Upright, the whole shop must fit, or a quick drag scrolls it instead: {over} px too tall"

        # Drag a tower from the shop: it floats above the finger, and letting go builds it once
        spot = page.evaluate("() => { const q = window.__SUNFORGE__.findSmartSpot('marksman'); return [q.x, q.y]; }")
        fx, fy, under = page.evaluate(AIM, spot)
        card = page.locator('[data-testid="shop-tower-marksman"]').bounding_box()
        sx, sy = card["x"] + card["width"] / 2, card["y"] + card["height"] / 2
        touch("touchStart", [(sx, sy)])
        for i in range(1, 13):
            touch("touchMove", [(sx + (fx - sx) * i / 12, sy + (fy - sy) * i / 12)])
            page.wait_for_timeout(12)
        page.wait_for_timeout(80)
        ghost = state("G.getPlacement()")
        assert ghost["dragging"] and abs(ghost["x"] - spot[0]) < 8 and under - ghost["y"] > 40, f"Ghost must hover above the finger: {ghost} finger at {under}"
        page.screenshot(path=f"{OUT}/13_phone_{side}_drag.png")
        gold = state("s.gold")
        touch("touchEnd", [])
        page.wait_for_function("() => window.__SUNFORGE__.getState().towers.length === 1")
        assert state("s.gold") == gold - 180, "A drag must pay for exactly one tower"
        page.wait_for_timeout(120)
        assert calls("vibratePattern"), "Building a tower must be felt"

        # Tap flow: card, then Drop; then tap the tower itself and upgrade it
        page.tap('[data-testid="shop-tower-marksman"]')
        page.wait_for_selector('[data-testid="btn-drop"]')
        page.wait_for_timeout(120)
        assert not (bad := page.evaluate(LAYOUT)), f"Layout while placing: {bad}"
        page.tap('[data-testid="btn-drop"]')
        page.wait_for_selector('[data-testid="tower-inspector"]')
        page.evaluate("() => { window.__SUNFORGE__.getState().gold = 5000; }")
        page.tap('[data-testid="btn-close-panel"]')
        page.wait_for_timeout(250)
        c = page.locator("#gameCanvas").bounding_box()
        page.touchscreen.tap(c["x"] + spot[0] / 960 * c["width"], c["y"] + spot[1] / 600 * c["height"])
        # A new player's tower first needs XP; opening the upgrade spends it, and only then gold buys the tier
        page.wait_for_selector('[data-testid="upg-path-0"][disabled]')
        page.evaluate("() => { window.__SUNFORGE__.getProfile().towerXp.marksman = 25; }")
        page.tap('[data-testid="upg-path-0"][data-act="open"]')
        page.tap('[data-testid="upg-path-0"][data-act="upgrade"]')
        page.wait_for_function("() => window.__SUNFORGE__.getState().towers[0].tiers[0] === 1")
        assert page.evaluate("() => window.__SUNFORGE__.getProfile().towerXp.marksman") == 5, "Opening tier 1 costs 20 XP"
        assert not (bad := page.evaluate(THUMBS, "#hudRoot")), f"Inspector buttons too small: {bad}"
        page.tap('[data-testid="btn-details"]')
        page.wait_for_timeout(120)
        assert not (bad := page.evaluate(THUMBS, "#hudRoot")), f"Details buttons too small: {bad}"
        assert page.evaluate("() => window.__onAndroidBack()") is True and not state("s.paused"), "Back must close the upgrades first"
        page.wait_for_selector("#unitPanel:not(.open)", state="hidden")
        page.wait_for_timeout(120)
        assert not (bad := page.evaluate(THUMBS, "#hudRoot")), f"Shop buttons too small: {bad}"

        # The widest numbers a long run can show, with a boss on the field
        page.tap('[data-testid="btn-send-wave"]')
        page.evaluate("""async () => {
            const { spawnEnemy } = await import('/src/engine/CombatSystem.js');
            const s = window.__SUNFORGE__.getState();
            Object.assign(s, { lives: 1250, maxLives: 1250, maxWard: 40, wardShield: 34, gold: 1984500, wave: 118, targetWave: 9999 });
            spawnEnemy(s, 'solaris_eclipse', 0, true, 320);
        }""")
        page.wait_for_selector('[data-testid="boss-bar"]')
        page.wait_for_timeout(500)
        assert not (bad := page.evaluate(LAYOUT)), f"Layout with a boss and long numbers: {bad}"
        page.screenshot(path=f"{OUT}/14_phone_{side}_boss.png")

        # Back button, app switch and turning the phone
        assert page.evaluate("() => window.__onAndroidBack()") is True and state("s.paused"), "Back must pause the battle"
        page.wait_for_selector('[data-testid="pause-menu"]')
        assert calls("guardEdges")[-1] == [""], "Back must work from every edge while paused"
        assert page.evaluate("() => window.__onAndroidBack()") is True and not state("s.paused"), "Back must resume the battle"
        page.evaluate("() => { localStorage.removeItem('sunforge_bastion_match_v1'); window.__onAndroidPause(); }")
        assert state("s.paused") and page.evaluate("() => !!localStorage.getItem('sunforge_bastion_match_v1')"), "Leaving the app must save and pause"
        page.evaluate("() => { window.__onAndroidResume(); window.__onAndroidBack(); }")
        page.set_viewport_size({"width": h, "height": w})
        page.wait_for_timeout(350)
        assert not (bad := page.evaluate(LAYOUT)), f"Layout after turning the phone: {bad}"
        page.set_viewport_size({"width": w, "height": h})
        page.wait_for_timeout(250)
        assert not (bad := page.evaluate(LAYOUT)), f"Layout after turning it back: {bad}"
        browser.close()


# A well-armed crew per map; across the 24 battles every tower, all 15 upgrade tracks and every hero take the field.
BATTLE_SETUP = """async ([n, extra]) => {
  const T = await import('/src/engine/TowerSystem.js'), H = await import('/src/engine/HeroSystem.js'), D = await import('/src/data/towers.js');
  const G = window.__SUNFORGE__, s = G.getState();
  const sm = window.__sm = { profile: JSON.parse(JSON.stringify(G.getProfile())), isTowerUnlocked: () => true, saveProfile() {}, addStarCores() {} };
  s.gold = 1e8;
  const h = T.findSmartPlacementSpot(s, s.heroId, true);
  H.deployHero(s, h.x, h.y, sm); H.grantHeroXP(s, n % 2 ? 99999 : 3000, sm);
  D.TOWER_LIST.filter((_, k) => (k + n + extra) % 2 === 0).forEach(({ id }, k) => {
    const q = T.findSmartPlacementSpot(s, id, false), t = T.placeTower(s, id, q.x, q.y, sm);
    if (!t.ok) return;
    const a = (k + n) % 3, b = (a + 1 + (k % 2)) % 3, top = [5, 4, 5, 3][(k + n) % 4];
    for (let i = 0; i < top; i++) T.upgradeTower(s, t.tower, a, sm);
    for (let i = 0; i < 2; i++) T.upgradeTower(s, t.tower, b, sm);
    if (top === 5 && k % 2) for (let i = 0; i <= n % 3; i++) T.ascendTower(s, t.tower, sm);
  });
  Object.assign(s, { gold: 48210, wave: 19, autoWave: true, speed: 3 }); // straight into the first boss wave
  window.__T = T; window.__H = H; window.__heroDef = (await import('/src/data/heroes.js')).HERO_DEFS[s.heroId];
  return s.towers.length;
}"""

# Fast-forwards the fight between frames while watching the picture itself for blanks and flicker.
BATTLE = """async ([battleSeconds, bossWave]) => {
  const G = window.__SUNFORGE__, s = G.getState(), sim = G.getSim(), canvas = document.getElementById('gameCanvas'), bad = new Set(), bosses = new Set();
  const tiny = document.createElement('canvas'); tiny.width = 48; tiny.height = 30;
  const g = tiny.getContext('2d', { willReadFrequently: true });
  let last = null, frames = 0, steps = 0, late = false;
  // Every readable label drawn in a frame, to prove that none is printed over another
  const pen = canvas.getContext('2d'), fillText = pen.fillText, stage = G.getStage(), draw = stage.draw;
  let labels = [];
  pen.fillText = function (text, x, y) {
    if (this.globalAlpha > 0.4 && this.font.startsWith('900')) labels.push({ text, x, y, w: this.measureText(text).width, h: parseFloat(this.font.slice(4)) * 0.74 });
    return fillText.apply(this, arguments);
  };
  stage.draw = function () {
    labels = [];
    draw.apply(this, arguments);
    labels.forEach((l, i) => { for (const o of labels.slice(0, i)) if (Math.abs(l.x - o.x) < (l.w + o.w) / 2 - 2 && Math.abs(l.y - o.y) < (l.h + o.h) / 2 - 2) bad.add(`"${l.text}" printed over "${o.text}"`); });
  };
  const goal = battleSeconds * 60, giveUp = performance.now() + 25000;
  while (steps < goal) {
    if (performance.now() > giveUp) { bad.add(`only ${Math.round(steps / 60)}s of battle in 25s: far too slow`); break; }
    await new Promise((r) => requestAnimationFrame(r)); frames++;
    g.drawImage(canvas, 0, 0, 48, 30);
    const px = g.getImageData(0, 0, 48, 30).data, now = new Float32Array(1440);
    let sum = 0, jumped = 0;
    for (let i = 0; i < 1440; i++) { now[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11; sum += now[i]; if (last && Math.abs(now[i] - last[i]) > 60) jumped++; }
    if (sum / 1440 < 6) bad.add('blank frame');
    if (jumped > 1440 * 0.45) bad.add(`flicker: ${Math.round(jumped / 14.4)}% of the picture jumped`);
    last = now;
    for (const list of ['enemies', 'projectiles', 'towers', 'summons', 'particles', 'pools', 'mines']) for (const o of s[list])
      if (!Number.isFinite(o.x) || !Number.isFinite(o.y) || (list === 'enemies' && !Number.isFinite(o.hp))) bad.add(`broken number in ${list} (${o.defId || o.kind || '?'})`);
    s.lives = s.maxLives; s.pendingRelicChoices = null;
    if (s.gameOver) { bad.add('the endless battle ended'); break; }
    if (frames % 9 === 0) {
      sim.activateMapMechanic();
      for (const a of window.__heroDef.abilities) window.__H.triggerHeroAbility(s, a.id, window.__sm);
      for (const t of s.towers) if (t.abilityId) window.__T.triggerTowerAbility(s, t, window.__sm);
    }
    // Looks at every step: a strong crew can finish a boss between two frames
    for (let i = 0; i < 40; i++) { sim.step(1 / 60); steps++; for (const e of s.enemies) if (e.isBoss) bosses.add(e.defId); }
    if (!late && steps >= goal * 0.5) { late = true; s.enemies.length = s.spawnQueue.length = 0; s.waveActive = false; s.wave = bossWave - 1; }
  }
  stage.draw = draw; delete pen.fillText;
  return { frames, seconds: Math.round(steps / 60), wave: s.wave, bosses: [...bosses], bad: [...bad].slice(0, 12) };
}"""

# Once the field is empty every effect must fade out by itself and the canvas must be in its default state.
AFTERMATH = """async () => {
  const G = window.__SUNFORGE__, s = G.getState(), sim = G.getSim(), bad = [];
  s.autoWave = false; s.waveActive = false; s.enemies.length = s.spawnQueue.length = 0;
  for (let i = 0; i < 540; i++) { sim.step(1 / 60); s.enemies.length = 0; }
  await new Promise((r) => setTimeout(r, 120));
  for (const list of ['projectiles', 'particles', 'fx', 'beams', 'rings', 'floatingTexts']) if (s[list].length) bad.push(`${s[list].length} ${list} never faded`);
  if (s.screenShake) bad.push('the screen never stopped shaking');
  const c = document.getElementById('gameCanvas').getContext('2d');
  if (c.globalAlpha !== 1 || c.globalCompositeOperation !== 'source-over' || c.filter !== 'none' || c.getLineDash().length) bad.push('a renderer left the canvas in a changed state');
  return bad;
}"""


def battles(URL, errors, side, first):
    """Six maps in a row in one session: bosses, abilities, map mechanics, turning the phone, back to the menu."""
    w, h = PHONE[side]
    with sync_playwright() as p:
        browser = launch(p)
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=True, is_mobile=True)
        page = ctx.new_page()
        page.set_default_timeout(15000)
        watch(page, errors, f"battles-{side}")
        page.goto(URL, wait_until="networkidle")
        page.evaluate("() => { window.__SUNFORGE__.getProfile().settings.unlockAll = true; }")
        heroes = page.evaluate("async () => (await import('/src/data/heroes.js')).HERO_LIST.map((h) => h.id)")
        extra = 0 if side == "land" else 1
        for n in range(first, first + 6):
            where = f"{MAP_IDS[n]} ({side})"
            page.click('[data-testid="btn-play"]')
            page.click(f'[data-testid="map-card-{MAP_IDS[n]}"]')
            page.click('[data-testid="mode-card-endless"]')
            page.click(f'[data-hero="{heroes[(n + extra * 3) % 8]}"]')
            page.click('[data-testid="btn-launch-match"]')
            page.wait_for_selector("#gameCanvas")
            assert page.evaluate(BATTLE_SETUP, [n, extra]) >= 7, f"{where}: crew could not be placed"
            res = page.evaluate(BATTLE, [110, (40, 60, 80, 100)[n % 4]])
            print(f"  {where}: {res['seconds']}s of battle, wave {res['wave']}, bosses {', '.join(res['bosses']) or '-'}", flush=True)
            assert not res["bad"], f"{where}: {res['bad']}"
            assert len(res["bosses"]) == 2, f"{where}: expected two bosses, saw {res['bosses']}"
            page.screenshot(path=f"{OUT}/20_{side}_{n + 1:02d}_{MAP_IDS[n]}.png")
            assert not (bad := page.evaluate(LAYOUT)), f"{where} layout: {bad}"
            assert not (bad := page.evaluate(AFTERMATH)), f"{where}: {bad}"
            page.click('[data-testid="btn-pause"]')
            page.click("#pzQuit")
            page.wait_for_selector('[data-testid="btn-play"]')
        browser.close()


SECTIONS = {
    "desktop": (desktop,),
    "phone-land": (phone, "land"),
    "phone-port": (phone, "port"),
    "small-phones": (small_phones,),
    "battles-land-1": (battles, "land", 0),
    "battles-land-2": (battles, "land", 6),
    "battles-port-1": (battles, "port", 0),
    "battles-port-2": (battles, "port", 6),
}


def run_section(name, url):
    errors, failure, began = [], None, time.time()
    fn, *args = SECTIONS[name]
    try:
        fn(url, errors, *args)
    except Exception:  # noqa: BLE001 - reported by the parent
        failure = traceback.format_exc(limit=-3)
    return name, time.time() - began, errors, failure


def main():
    names = sys.argv[1:] or list(SECTIONS)
    if unknown := [n for n in names if n not in SECTIONS]:
        raise SystemExit(f"Unknown section {unknown}. Choose from: {', '.join(SECTIONS)}")
    OUT.mkdir(parents=True, exist_ok=True)
    server, url = serve()
    broken = 0
    with ProcessPoolExecutor(max_workers=max(1, min(4, os.cpu_count() or 2))) as pool:
        for job in [pool.submit(run_section, n, url) for n in names]:
            name, took, errors, failure = job.result()
            print(f"{'FAIL' if errors or failure else 'ok  '} {name} ({took:.0f}s)", flush=True)
            for e in errors:
                print("   browser error:", e)
            if failure:
                print(failure)
            broken += bool(errors or failure)
    server.shutdown()
    if broken:
        raise SystemExit(f"BROWSER QA FAILED in {broken} of {len(names)} sections")
    print(f"BROWSER QA PASS ({len(names)} sections, 0 console errors: desktop flow, i18n, touch, app bridge, layouts and battles). Screenshots: {OUT}")


if __name__ == "__main__":
    main()
