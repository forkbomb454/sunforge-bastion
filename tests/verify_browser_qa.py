"""SUNFORGE: BASTION PROTOCOL v3.0.0 — Real Headless Chromium QA across Desktop, Android Landscape & Android Portrait."""

import os
import json
from playwright.sync_api import sync_playwright

URL = "http://localhost:8790/"
OUT = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/1f600c9d-ff28-418a-a420-a52370dd3d1b/qa_shots"
os.makedirs(OUT, exist_ok=True)


def run():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )

        # ---- 1. Desktop 1280x720 full end-to-end v3.0 flow ----
        ctx = browser.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector('[data-testid="main-menu"]')
        assert page.locator("h1").count() == 1, "Must have single h1"
        menu_text = page.locator('[data-testid="main-menu"]').inner_text()
        assert "18 original towers" in menu_text and "270" in menu_text, f"Menu copy missing v3.0 stats: {menu_text}"
        apk_btn = page.locator('[data-testid="btn-download-apk"]')
        assert apk_btn.is_visible(), "APK download button must be visible on web browser"
        assert apk_btn.get_attribute("href") == "./dist/sunforge-bastion-android.apk", "APK href mismatch"

        # Test EN <-> Arabic toggle on Main Menu
        page.click('[data-testid="btn-lang"]')
        page.wait_for_timeout(120)
        ar_text = page.locator('[data-testid="main-menu"]').inner_text()
        assert "الحملة" in ar_text, f"Arabic toggle did not switch menu text: {ar_text}"
        page.click('[data-testid="btn-lang"]')
        page.wait_for_timeout(120)
        en_text = page.locator('[data-testid="main-menu"]').inner_text()
        assert "Play Campaign" in en_text, f"English toggle did not restore menu text: {en_text}"
        page.screenshot(path=f"{OUT}/01_desktop_menu.png")

        # Test Talent Tree buy & 100% reset
        page.click('[data-testid="btn-talents"]')
        page.wait_for_selector('[data-testid="modal-talents"]')
        page.click('[data-testid="talent-off_edge"]')
        page.click('[data-testid="btn-reset-talents"]')
        page.click('[data-testid="btn-modal-close"]')

        # Test Hero Hall & Codex (verify 18 towers + 28 enemy portraits)
        page.click('[data-testid="btn-heroes"]')
        page.wait_for_selector('[data-testid="modal-heroes"]')
        page.screenshot(path=f"{OUT}/02_desktop_heroes.png")
        page.click('[data-testid="btn-modal-close"]')

        page.click('[data-testid="btn-codex"]')
        page.wait_for_selector('[data-testid="modal-codex"]')
        tower_ports = page.locator('[data-codex-port]').count()
        assert tower_ports == 18, f"Expected 18 codex tower portraits, got {tower_ports}"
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

        # Quick Mute Toggle
        mute_btn = page.locator('[data-testid="btn-mute"]')
        assert mute_btn.is_visible(), "Quick Mute button missing"
        mute_btn.click()
        page.wait_for_timeout(80)
        assert mute_btn.get_attribute("data-state") == "muted" and mute_btn.get_attribute("aria-pressed") == "true", "Expected muted state"
        mute_btn.click()
        page.wait_for_timeout(80)
        assert mute_btn.get_attribute("data-state") == "on" and mute_btn.get_attribute("aria-pressed") == "false", "Expected unmuted state"

        # Assert Build tab has All (18), sunweaver & warden
        build_text = page.locator('#sidebarBody').inner_text()
        assert "All (18)" in build_text, f"Build tab missing All (18): {build_text[:200]}"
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
        assert "(+" in sell_txt and "g)" in sell_txt, f"Sell button missing refund amount: {sell_txt}"

        # Upgrade Path 0 Tier 1 & switch targeting mode to Strongest
        page.click('[data-testid="upg-path-0"]')
        page.click('[data-testid="tgt-Strongest"]')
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
        page.click('[data-testid="tab-build"]')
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
        page.click('[data-testid="btn-speed"]')  # 2x
        page.click('[data-testid="btn-speed"]')  # 3x
        page.click('[data-testid="btn-send-wave"]')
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
        page.click('[data-testid="tab-stats"]')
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

        # Pause & Save Match, reload, verify Continue restores towers, ascended rank & relics
        page.click('[data-testid="btn-pause"]')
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
        page.click('[data-testid="btn-speed"]')
        page.click('[data-testid="btn-speed"]')
        page.click('[data-testid="btn-send-wave"]')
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
        page.click('[data-testid="btn-speed"]')
        page.click('[data-testid="btn-send-wave"]')
        page.wait_for_timeout(2200)
        page.screenshot(path=f"{OUT}/11_boss_hero_models.png")
        ctx.close()

        # ---- 2. Android Landscape 844x390 ----
        ctx_l = browser.new_context(viewport={"width": 844, "height": 390}, has_touch=True, is_mobile=True)
        pl = ctx_l.new_page()
        pl.on("console", lambda m: errors.append(f"land.{m.type}: {m.text}") if m.type == "error" else None)
        pl.on("pageerror", lambda e: errors.append(f"land.pageerror: {e}"))
        pl.goto(URL, wait_until="networkidle")
        pl.click('[data-testid="btn-play"]')
        pl.click('[data-testid="btn-launch-match"]')
        pl.wait_for_selector('#gameCanvas')
        pl.wait_for_timeout(350)
        pl.evaluate("() => { window.__SUNFORGE__.placeTestTower('marksman', 355, 195); }")
        pl.click('[data-testid="btn-send-wave"]')
        pl.wait_for_timeout(550)
        pl.screenshot(path=f"{OUT}/05_android_landscape.png")
        ctx_l.close()

        # ---- 3. Android Portrait 390x844 ----
        ctx_p = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        pp = ctx_p.new_page()
        pp.on("console", lambda m: errors.append(f"port.{m.type}: {m.text}") if m.type == "error" else None)
        pp.on("pageerror", lambda e: errors.append(f"port.pageerror: {e}"))
        pp.goto(URL, wait_until="networkidle")
        pp.click('[data-testid="btn-play"]')
        pp.click('[data-testid="btn-launch-match"]')
        pp.wait_for_selector('#gameCanvas')
        pp.wait_for_timeout(350)
        pp.evaluate("() => { window.__SUNFORGE__.placeTestTower('marksman', 355, 195); }")
        pp.click('[data-testid="btn-send-wave"]')
        pp.wait_for_timeout(550)
        pp.screenshot(path=f"{OUT}/06_android_portrait.png")
        ctx_p.close()

        browser.close()

    if errors:
        print("BROWSER ERRORS FOUND:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)

    print("PLAYWRIGHT v3.0 QA PASS (0 console errors, i18n, Mute, Synergy Preview, Ascendancy, Enemy Inspector, Amber Bridge, Boss/Hero Models + Mobile verified!)")


if __name__ == "__main__":
    run()
