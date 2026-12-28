# SUNFORGE: BASTION PROTOCOL — Studio Architecture & Design Document

**Original IP**: Wardens of Solaria defend the **Sunforge Core** against the **Hollow Swarm & Ironclad Titans**.  
**Target Platforms**: Android Native APK (offline WebView via intercepted local HTTPS origin + hardware acceleration + haptics) & Desktop/Mobile Web.  
**Stack**: Modular ES Modules (`src/**/*.js`), Vanilla CSS (`styles/*.css`), HTML5 2D Canvas with offscreen-cached 2.5D terrain, procedural Web Audio synthesizer. Zero external network dependencies.

## 1. Visual Identity & Aesthetic Direction
- **Palette**: Warm Solarian Brass (`hsl(38, 88%, 54%)`), Slate Iron (`hsl(216, 30%, 11%)`), Forge Charcoal (`hsl(218, 28%, 16%)`), Parchment Ivory (`hsl(44, 52%, 93%)`), Verdigris Teal (`hsl(174, 61%, 44%)`), Ember Coral (`hsl(14, 82%, 56%)`), Verdant Moss (`hsl(139, 53%, 43%)`), Glacial Cyan (`hsl(196, 80%, 56%)`).
- **Tactile Materiality**: Riveted brass borders, brushed slate plates, crisp serif-free geometric legibility, warm daylight-lit playfields contrasting strongly against dark-armored Hollow foes.

## 2. Module Topology
| Layer | Files | Responsibility |
|---|---|---|
| Config | `src/config/{balance,i18n}.js` | Damage type matrix, flat armor/shield math, 7 status stacking rules, economy/XP tables, offline bilingual (`EN / عربي`) labels |
| Data | `src/data/{towers,heroes,enemies,bosses,maps,modes,progression}.js` | 18 towers (270 upgrades, 10 synergies), 12 Bastion Relics, 8 heroes (Lv 1–20), 28 enemies, 5 multi-phase bosses, 12 maps, 8 modes + Daily/Weekly, 30 talents, 26 achievements |
| Storage | `src/storage/SaveManager.js` | Versioned `localStorage` persistence, profile XP/level, Star-Cores, unlocks, talents, match history, settings (`muted`, `lang`), mid-match JSON save/load (incl. Relics & Ascendancy) |
| Engine | `src/engine/{GameState,PathSystem,WaveDirector,CombatSystem,TowerSystem,HeroSystem,BossSystem,Simulation}.js` | Pure deterministic simulation with **Sunforge Ascendancy I–III**, smart placement spot finder, shared `getSellRefund()`, particles & micro screen-shake, Bastion Relic draft/effects |
| Render | `src/render/{TerrainRenderer,UnitRenderer,EffectsRenderer}.js` | Offscreen baked 2.5D biomes w/ shadowed timber-and-brass bridges, stone sills, brass bollards & lane chevrons, 18 towers w/ T3+ collars, T5 halos & Ascended solar sigils, 8 bespoke animated Heroes, 5 multi-part Bosses, elemental projectiles & live synergy preview ghost |
| Audio | `src/audio/SoundEngine.js` | Web Audio procedural synth: menu/combat/boss loops w/ bass downbeats & fifth harmonies, quick mute toggle, cached noise buffer, voice throttling, material-layered pops, Ascend chord, Master/Music/SFX sliders |
| UI | `src/ui/{MenuUI,HudUI}.js` | Key-diffed DOM updates, bilingual `EN / عربي` toggle, crisp SVG Quick Mute (`M`), Sell refund readout, Sunforge Ascendancy UI, Live Enemy Inspector w/ shared portraits, 10-Wave Tactical Intel, Relic Draft modal, Android touch Drop-and-Lock w/ pointer capture |
| Android | `android/` + `tools/build_apk.sh` | Offline WebView APK (`v3.0.0`, `versionCode=3`) with `shouldInterceptRequest` HTTPS asset origin, immersive fullscreen, haptic bridge, Back handler |

## 3. Core Combat & Economy Systems
- **6 Damage Types**: `kinetic`, `explosive`, `thermal`, `cryo`, `voltaic`, `arcane` (each with a distinct projectile shape).
- **Armor**: Flat reduction (min 1 unless immune). `explosive` and `arcane` ignore 50% flat armor. `poison` halves armor.
- **Shields**: Regenerating energy layer absorbing damage before hull HP (recharges after 3.5s without taking shield damage). `voltaic` deals `2.2x` to shields; EMP strips shields instantly.
- **7 Status Effects**: `slow` (max factor, cap 70% / 82% with cryo), `burn` (up to 5 stacks), `freeze` (halts non-boss, bosses get 35% chill; applies Brittle `+35%` kinetic/explosive), `poison` (up to 4 stacks, `-50%` armor, `-80%` regen), `stun` (2.5s post-stun immunity window), `weaken` (`+25%` / `+45%` incoming damage), `jammed` (enemy disrupts tower fire rate; cleansed by Medic / Warden / Orin / Ascended towers).
- **Crosspathing & Sunforge Ascendancy**: 3 paths × 5 tiers per tower (`5-2-0` lock; 2 with *Dual Apex License*). Any Tier-5 tower can ascend through **Ranks I–III** (`5,500 / 9,500 / 15,000g` scaled by mode & *Architect* relic): each rank grants `+40% DMG`, `+18% SPD`, `+10% RNG`, `min 25%–75%` Armor Pierce, Stealth Sight, and Anti-Jam immunity.
- **Bastion Relics (12 Relics)**: Offered after clearing Wave 3 and every 10th wave (`W10`, `W20`, ...). Pick 1 of 3 run-defining passives persisted in mid-match saves.

## 4. Development Phase Log (Verified — v3.0.0 Masterwork Edition)
- **Phases 1–6 (Core Engine, 18 Towers, 270 Upgrades, 10 Synergies, 12 Relics, 8 Heroes, 28 Enemies, 5 Bosses, 12 Maps, 8 Modes)** — **DONE & VERIFIED**.
- **Phase 7 (v3.0.0 Masterwork Upgrade)**:
  - **Sunforge Ascendancy I–III**, shared `getSellRefund()`, `findSmartPlacementSpot()` across all 12 maps, and full JSON save/load persistence (`GameState.js`, `TowerSystem.js`).
  - **Visual Overhaul**: 8 bespoke animated Hero models, 5 multi-part Boss models (*Kragmor*, *Zephyrax*, *Morvex*, *Null-Prime*, *Solaris Eclipse*), expressive enemy archetype geometry shared with portraits, T3+ armor collars & Ascended 8-point solar sigils (`UnitRenderer.js`), elemental projectiles & live synergy/aura placement preview (`EffectsRenderer.js`), shadowed timber bridges w/ stone sills, brass bollards & animated lane flow chevrons (`TerrainRenderer.js`).
  - **Audio, Ergonomics & i18n**: Offline `EN / عربي` toggle (`src/config/i18n.js`), crisp SVG Quick Mute (`M`), `Tab` target cycling, touch `setPointerCapture()`, Ascend chord SFX & fifth-harmony music layers, non-overlapping `.toast-banner` positioning.
- **Phase 8 (Native Android APK v3.0.0 & QA Benchmarks)**:
  - `node --check` on all **25 JS modules**: **`ALL 25 JS SYNTAX OK`**.
  - `node tests/verify_systems.mjs`: **`SUNFORGE SYSTEMS VERIFICATION PASS (10 suites, 0 failures)`** — incl. Suite 10 verifying smart placement across all 12 maps, Ascendancy I–III scaling/cap, sell refund, and Save/Load round-trip.
  - **Stress Test**: 500 enemies + 30 towers simultaneously = **`1.22 ms/tick`** (`kills=9, dmg=22420, particles=3`).
  - `python3 tests/verify_browser_qa.py` (Headless Chrome): **`PLAYWRIGHT v3.0 QA PASS (0 console errors)`** — verified `EN ↔ عربي` toggle, SVG Quick Mute (`data-state`/`aria-pressed`), Sell refund readout, live synergy preview (`07b_synergy_preview.png`), Tier 5 → Ascended I (`{"tiers": [5, 0, 0], "ascended": 1}`), save/reload (`swAscended: 1`), `Amber Riverbank` bridges/bollards/chevrons, `Clockwork Plaza` Boss Rush (*Malakor* + *Kragmor*), Android Landscape `844×390`, and Android Portrait `390×844`.
  - Signed APK (`versionCode=3`, `versionName=3.0.0`): **`Verified using v2 scheme: true`, `Verified using v3 scheme: true`, `Number of signers: 1`, `156K`**.

