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
| Config | `src/config/{balance,i18n}.js` | Damage type matrix, flat armor/shield math, status stacking and push-back rules, economy/XP tables, offline bilingual (`EN / عربي`) labels and dialog dictionary |
| Data | `src/data/{towers,heroes,enemies,bosses,maps,modes,progression}.js` | 18 towers (270 upgrades, 10 synergies), 12 Bastion Relics, 8 heroes (Lv 1–20), 28 enemies with their inner layers, 5 multi-phase bosses, 12 maps, 8 modes + Daily/Weekly, 30 talents, 26 achievements |
| Storage | `src/storage/SaveManager.js` | Versioned `localStorage` persistence, profile XP/level, Star-Cores, unlocks, talents, match history, settings, mid-match JSON save/load (incl. Relics, open Relic offers & Ascendancy) |
| Engine | `src/engine/{GameState,PathSystem,WaveDirector,CombatSystem,TowerSystem,HeroSystem,BossSystem,Simulation}.js` | Simulation without any drawing code, 60 fixed steps per second: layered enemies with overkill carry-over, Ascendancy, smart placement, Relics. It only *describes* effects (`fx`, `particles`, `events`); drawing, sound and vibration read them |
| Render | `src/render/Stage.js` | One battlefield view: sharp backing store with a pixel budget, interpolation between simulation steps, camera shake without edge smearing, automatic detail governor |
| | `src/render/{SpriteKit,TowerArt,EnemyArt,BossArt}.js` | Code-drawn sprites baked once per look at 2.5 px/unit and reused: 18 crews × tiers × paths, heroes, 28 enemies, 5 bosses with 3 phases |
| | `src/render/{TerrainRenderer,UnitRenderer,EffectsRenderer}.js` | 12 baked biomes with living light, weather, water, lava and machinery; units with recoil, charge-up and layer bursts; elemental impacts, trails, beams, damage numbers, placement preview |
| | `src/render/{Portraits,Backdrop}.js` | Every small picture in the menus, and the real battle that plays behind the main menu (never given the save manager) |
| Audio | `src/audio/{synth,SoundEngine}.js` | `synth.js` renders 43 original sound recipes from maths into buffers; `SoundEngine.js` mixes them with voice limits, stereo position and ducking, and conducts an adaptive score booked ahead on the audio clock |
| UI | `src/ui/{MenuUI,HudUI,dom}.js` | Menus and HUD patched in place (`morph`) so nothing flickers or loses a tap, own SVG icons, bilingual, Enemy Inspector with layers, 10-Wave Intel, Relic Draft |
| | `src/ui/{DragPlace,Haptics}.js` | Shop-to-field dragging with finger offset for touch, mouse and pen; 15 vibration cues with spacing rules |
| Android | `android/` + `tools/build_apk.sh` | Offline WebView APK (`v3.1.0`, `versionCode=4`): local HTTPS asset origin, immersive full screen, and the bridge below |

### Android bridge (`window.AndroidBridge`, all calls optional for the game)
| Call | Purpose |
|---|---|
| `insets()` → `"top,right,bottom,left,corner"` (CSS px) | Punch-hole and rounded corners, applied as `--cut-*` and `--edge`; `window.__onAndroidInsets` is called when they change |
| `vibratePattern(timingsCsv, strengthsCsv)`, `vibrate(ms)` | Shaped vibration, with an on/off version for simple motors |
| `guardEdges("left,top,right,bottom")` | Swipes that start on the shop drag a tower; every other edge keeps the system Back gesture |
| `setRefreshLimit(60 / 120)` | Android 15+ holds apps declared as games at 60 Hz, so the manifest declares no game category and the app asks for up to 120 Hz itself |
| `setOrientation("auto" / "landscape" / "portrait")` | Rotation lock from Settings |

The app calls `__onAndroidPause` (saves and pauses), `__onAndroidResume` and `__onAndroidBack` (returns `true` when the game handled it). If Android reclaims the page's process, the activity restarts and *Continue* brings the match back.

## 3. Core Combat & Economy Systems
- **6 Damage Types**: `kinetic`, `explosive`, `thermal`, `cryo`, `voltaic`, `arcane` (each with a distinct projectile shape).
- **Armor**: Flat reduction (min 1 unless immune). `explosive` and `arcane` ignore 50% flat armor. `poison` halves armor.
- **Shields**: Regenerating energy layer absorbing damage before hull HP (recharges after 3.5s without taking shield damage). `voltaic` deals `2.2x` to shields; EMP strips shields instantly.
- **7 Status Effects**: `slow` (max factor, cap 70% / 82% with cryo), `burn` (up to 5 stacks), `freeze` (halts non-boss, bosses get 35% chill; applies Brittle `+35%` kinetic/explosive), `poison` (up to 4 stacks, `-50%` armor, `-80%` regen), `stun` (2.5s post-stun immunity window), `weaken` (`+25%` / `+45%` incoming damage), `jammed` (enemy disrupts tower fire rate; cleansed by Medic / Warden / Orin / Ascended towers).
- **Crosspathing & Sunforge Ascendancy**: 3 paths × 5 tiers per tower (`5-2-0` lock; 2 with *Dual Apex License*). Any Tier-5 tower can ascend through **Ranks I–III** (`5,500 / 9,500 / 15,000g` scaled by mode & *Architect* relic): each rank grants `+40% DMG`, `+18% SPD`, `+10% RNG`, `min 25%–75%` Armor Pierce, Stealth Sight, and Anti-Jam immunity.
- **Bastion Relics (12 Relics)**: Offered after clearing Wave 3 and every 10th wave (`W10`, `W20`, ...). Pick 1 of 3 run-defining passives persisted in mid-match saves.

## 4. Layers, Push-back & Presentation Rules (v3.1)
- **Layers**: `splitInto` lists what a shell releases. Released layers move 12% faster and carry 22% more health than the same enemy arriving alone; overkill damage carries through the stack. `getLayerTotals(id)` sums a whole stack, and the systems test pins those totals so new layers never change the balance by accident.
- **One blast, one hit**: abilities and death blasts strike the enemies present at that moment, not the layers they set free (overkill still carries over).
- **Push-back** spends an enemy's *footing* (170 units), which returns at half its walking pace. Strong shoves land in full, but no crew can pin a wave at the gate for ever.
- **Hit-stop and slow motion** scale accumulated time in the main loop; the simulation always advances in fixed steps, so the screen's frame rate never changes how a battle plays out.
- **Floating labels** never print over each other: a new one takes the nearest free place and keeps it. Damage landing close together adds up into one growing number, and when that number reaches a smaller one, the smaller one goes.
- **Accessibility**: reduced-motion preference switches off shake, slow motion and the moving menu; *Graphics & Effects* offers three levels and a governor lowers detail by itself when frames run long.

## 5. Development Phase Log
- **Phases 1–6 (Core Engine, 18 Towers, 270 Upgrades, 10 Synergies, 12 Relics, 8 Heroes, 28 Enemies, 5 Bosses, 12 Maps, 8 Modes)** — done.
- **Phases 7–8 (v3.0.0)**: Sunforge Ascendancy I–III, smart placement, bilingual UI, native Android APK — done.
- **Phase 9 (v3.1.0)**: layered enemies, new art and living maps, effects, sound, vibration, drag-to-place, phone layouts, 120 Hz, menu battle, safer saves — done.

### Verification (v3.1.0)
- `node tests/verify_systems.mjs` — 17 suites. Besides content, upgrades, bosses, maps and saves it covers layer totals, overkill, push-back, mid-wave saves, sound recipes, vibration patterns, finger offset and the menu battles. Stress test: 500 enemies + 30 towers, limit 12 ms per tick.
- `python3 tests/verify_browser_qa.py` — headless Chromium, 8 sections: the full desktop flow, Android 844×390 / 390×844, a OnePlus 15R sized phone (933×424 / 424×933 with punch-hole) driven by real touches through a stand-in for the app bridge, and battles on all 12 maps in both orientations that watch for blank or flickering frames, labels printed over each other, broken numbers, effects that never fade, overlapping controls and console errors.
- `bash tools/build_apk.sh` — builds and signs the APK and prints the signature check (v2 and v3 must be `true`).
- Not covered by these checks: how it sounds and feels in the hand, and frame times on a physical phone.
