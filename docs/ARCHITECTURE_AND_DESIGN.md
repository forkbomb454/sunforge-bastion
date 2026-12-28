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
| Config | `src/config/balance.js` | Damage type matrix, flat armor/shield math, 7 status stacking rules, economy & XP tables |
| Data | `src/data/{towers,heroes,enemies,bosses,maps,modes,progression}.js` | 18 towers (270 upgrades, 10 synergies), 12 Bastion Relics, 8 heroes (Lv 1–20), 28 enemies, 5 multi-phase bosses, 12 maps, 8 modes + Daily/Weekly, 30 talents, 26 achievements |
| Storage | `src/storage/SaveManager.js` | Versioned `localStorage` persistence, profile XP/level, Star-Cores, unlocks, talents, match history, mid-match JSON save/load (including equipped Relics) |
| Engine | `src/engine/{GameState,PathSystem,WaveDirector,CombatSystem,TowerSystem,HeroSystem,BossSystem,Simulation}.js` | Pure deterministic simulation with particles & micro screen-shake, Bastion Relic draft/effects, decoupled from DOM/Canvas so Node tests run identically to the browser |
| Render | `src/render/{TerrainRenderer,UnitRenderer,EffectsRenderer}.js` | Offscreen baked 2.5D biomes with automatic timber-and-brass bridges (water ripples pass underneath), Rift Portals, Sunforge Core Reactor, 18 distinct animated tower silhouettes w/ T5 halos & recoil, `paintEnemyPortrait()`, flame puffs, dual-layer sunbeams & particles |
| Audio | `src/audio/SoundEngine.js` | Web Audio procedural synth: menu/combat/boss loops w/ bass downbeats, cached noise buffer, voice throttling, material-layered pops, weapon foley, relic chimes, Master/Music/SFX sliders |
| UI | `src/ui/{MenuUI,HudUI}.js` | Key-diffed DOM updates, Live Enemy Inspector w/ portraits, 10-Wave Tactical Intel modal, Bastion Relic Draft modal, direct web APK download link, Android touch Drop-and-Lock, responsive portrait & landscape |
| Android | `android/` + `tools/build_apk.sh` | Offline WebView APK (`v2.0.0`, `versionCode=2`) with `shouldInterceptRequest` HTTPS asset origin, immersive fullscreen, haptic bridge, Back handler |

## 3. Core Combat & Economy Systems
- **6 Damage Types**: `kinetic`, `explosive`, `thermal`, `cryo`, `voltaic`, `arcane`.
- **Armor**: Flat reduction (min 1 unless immune). `explosive` and `arcane` ignore 50% flat armor. `poison` halves armor.
- **Shields**: Regenerating energy layer absorbing damage before hull HP (recharges after 3.5s without taking shield damage). `voltaic` deals `2.2x` to shields; EMP strips shields instantly.
- **7 Status Effects**: `slow` (max factor, cap 70% / 82% with cryo), `burn` (up to 5 stacks), `freeze` (halts non-boss, bosses get 35% chill; applies Brittle `+35%` kinetic/explosive), `poison` (up to 4 stacks, `-50%` armor, `-80%` regen), `stun` (2.5s post-stun immunity window), `weaken` (`+25%` / `+45%` incoming damage), `jammed` (enemy disrupts tower fire rate; cleansed by Medic / Warden / Orin).
- **Crosspathing**: 3 paths × 5 tiers per tower. Choosing a 2nd path locks the 3rd. Exceeding Tier 2 on any path caps the secondary path at Tier 2 (`5-2-0`). Tier-5 limit is 1 per specific identity (2 with *Dual Apex License*).
- **Bastion Relics (12 Relics)**: Offered after clearing Wave 3 and every 10th wave (`W10`, `W20`, ...). Pick 1 of 3 run-defining passives persisted in mid-match saves.

## 4. Development Phase Log (Verified — v2.0.0 Apex Edition)
- **Phase 1 (Foundation & Storage)**: CSS tokens (`styles/{tokens,layout,components}.css`), balance matrix (`src/config/balance.js`), `SaveManager` persistence — **DONE & VERIFIED**.
- **Phase 2 (Content Data)**: 18 original towers × 3 paths × 5 tiers (**270 mechanical upgrades**), **10 named synergies** (incl. *Prismatic Focus* & *Seismic Artillery*), **12 Bastion Relics**, 8 heroes (Lv 1–20, 24 abilities), 28 enemy variants, 5 multi-phase bosses, 12 interactive maps, 8 modes + Daily/Weekly, 6-branch talent tree (30 nodes), 26 achievements (4 secret), 5 cosmetic skins — **DONE & VERIFIED**.
- **Phase 3 (Core Simulation Engine)**: `PathSystem`, `GameState` (full JSON save/load incl. Relics), `WaveDirector`, `CombatSystem` (64px spatial hash grid, particles, screen-shake), `TowerSystem` (5-2-0 crosspaths + Dual Apex License, escalating sunbeams, expanding flame puffs, 6 targeting modes), `HeroSystem`, `BossSystem`, `Simulation` — **DONE & VERIFIED**.
- **Phase 4 (Renderers & Audio)**: Offscreen-cached 2.5D biome renderer w/ timber-and-brass bridges layered over animated water shimmer (`TerrainRenderer`), 18 distinct animated silhouettes, recoil/muzzle flash, T5 golden halos & enemy portraits (`UnitRenderer`), VFX/pools/synergy links/particles (`EffectsRenderer`), multi-layered throttled Web Audio synth (`SoundEngine`) — **DONE & VERIFIED**.
- **Phase 5 (UI & App Shell)**: `MenuUI` (v2.0 Apex copy, direct APK download button, 18-tower / 28-enemy Codex), key-diffed non-thrashing `HudUI` (Enemy Inspector, 10-Wave Tactical Intel, Relic Draft modal, Shop, 3-Path Inspector, Ability Dock, Android Touch Drop-and-Lock), `main.js`, `index.html` — **DONE & VERIFIED**.
- **Phase 6 (Native Android APK v2.0.0)**: Offline WebView wrapper (`MainActivity.java` serving `https://game.sunforgebastion.local/`), mipmap launcher icons (`mdpi`–`xxxhdpi`), immersive edge-to-edge fullscreen, hardware Back handler, haptic vibration bridge. Compiled with `aapt2` + `javac --release 11` + `d8` + `zipalign` + `apksigner` (**v2 + v3 signature verified**, **143 KB**) — **DONE & VERIFIED**.
- **Phase 7 (QA & Benchmarks)**:
  - `node tests/verify_systems.mjs`: **9/9 suites passed (0 failures)** — all 270 upgrades, 10 synergies, 12 Relics, 5-2-0 crosspath locks, 8 heroes Lv 1→20 + 24 abilities, 5 bosses P1→P2→P3, 12 maps + mechanics + obstacles + 8 modes, JSON save/load round-trip.
  - **Stress Test**: 500 enemies + 30 towers simultaneously = **1.22 ms/tick** (~7% of 60fps frame budget; `kills=9, dmg=22195, particles=3`).
  - `python3 tests/verify_browser_qa.py` (Headless Chrome): Desktop `1280×720` (Menu, Talents, Heroes, Codex 18/28, Sunlit Gate Combat w/ 3 synergies + Relic, 10-Wave Intel, Relic Draft, Live Enemy Inspector, Save/Reload, Amber Riverbank bridges), Android Landscape `844×390`, Android Portrait `390×844` — **0 console/page errors**, visually verified.
