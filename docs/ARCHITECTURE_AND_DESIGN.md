# How Sunforge fits together

Plain ES modules, plain CSS and a 2D canvas. No framework, no build step, no network requests after the page has loaded. The Android app is the same files inside a WebView.

## 1. Look

The interface is a workshop: timber boards, sheets of paper pinned to them, and painted buttons that sink when pressed.

- **Boards** (`--wood`, `styles/wood.svg`) hold things. **Paper** (`.paper`, `styles/paper.svg`) carries anything you read; the class switches text colours to ink.
- **Buttons** are flat paint with a 3 px dark outline and a thick lower edge. Green starts something, yellow is the main choice, red takes something away.
- **Type** is Lalezar for names, numbers and buttons, and Baloo Bhaijaan 2 for sentences. Both cover Latin and Arabic and are in `styles/fonts/`.
- **Pictures** come from `src/ui/Glyphs.js`. There are no emoji anywhere, because they look different on every phone. The browser test checks this.
- **Words** say what happens, with the number, in one sentence. No exclamation marks.

## 2. Modules
| Layer | Files | Responsibility |
|---|---|---|
| Config | `src/config/{balance,i18n}.js` | Damage type matrix, flat armor/shield math, status stacking and push-back rules, economy/XP tables, offline bilingual (`EN / عربي`) labels and dialog dictionary |
| Data | `src/data/{towers,heroes,enemies,bosses,maps,modes,progression}.js` | 21 towers (315 upgrades, 10 synergies), player levels and tower XP costs, 12 Bastion Relics, 8 heroes (Lv 1–20), 28 enemies with their inner layers, 5 multi-phase bosses, 12 maps, 8 modes + Daily/Weekly, 30 talents, 26 achievements |
| Storage | `src/storage/SaveManager.js` | Versioned `localStorage` persistence, profile XP/level, Star-Cores, unlocks, talents, match history, settings, mid-match JSON save/load (incl. Relics, open Relic offers & Ascendancy) |
| Engine | `src/engine/{GameState,PathSystem,WaveDirector,CombatSystem,TowerSystem,HeroSystem,BossSystem,Weapons,Simulation}.js` | Simulation without any drawing code, 60 fixed steps per second: layered enemies with overkill carry-over, Ascendancy, smart placement, Relics. It only *describes* effects (`fx`, `particles`, `events`); drawing, sound and vibration read them |
| Render | `src/render/Stage.js` | One battlefield view: sharp backing store with a pixel budget, interpolation between simulation steps, camera shake without edge smearing, automatic detail governor |
| | `src/render/{SpriteKit,AnimalArt,AnimalGear,TowerArt,EnemyArt,BossArt}.js` | Code-drawn sprites baked once per look at 2.5 px/unit and reused: 21 cats × tiers × paths. `CATS` in `AnimalArt.js` holds each coat, ear, eye and build, `CAST` in `TowerArt.js` the hats and weapons. `form()` in `SpriteKit.js` puts soft light and shade on every painted part, heroes, 28 enemies, 5 bosses with 3 phases |
| | `src/render/{TerrainRenderer,Scenery,UnitRenderer,EffectsRenderer}.js` | 12 baked biomes with living light, weather, water, lava and machinery; units with recoil, charge-up and layer bursts; elemental impacts, trails, beams, damage numbers, placement preview |
| | `src/render/{AttackArt,AttackFx,FxKit}.js` | The look of each fighter's muzzle, shot, trail and hit, by path and tier, and of abilities and states. Everything shrinks as the field fills |
| | `src/render/{Portraits,Backdrop}.js` | Every small picture in the menus, and the real battle that plays behind the main menu (never given the save manager) |
| Audio | `src/audio/{synth,SoundEngine}.js` | `synth.js` renders 43 original sound recipes from maths into buffers; `SoundEngine.js` mixes them with voice limits, stereo position and ducking, and conducts an adaptive score booked ahead on the audio clock |
| UI | `src/ui/{MenuUI,HudUI,dom,Glyphs}.js` | Menus and HUD patched in place (`morph`) so nothing flickers or loses a tap, its own drawn icons, English and Arabic, Enemy Inspector with layers, 10-Wave Intel, Relic Draft |
| | `src/ui/{DragPlace,Haptics}.js` | Shop-to-field dragging with finger offset for touch, mouse and pen; 15 vibration cues with spacing rules |
| Computer | `tools/build_pc.py` | Packs the page, styles, fonts and every module into one HTML file that runs from a double-click |
| Android | `android/` + `tools/build_apk.sh` | Offline WebView APK (`3.4.0`, `versionCode=7`): local HTTPS asset origin, immersive full screen, and the bridge below |

### Android bridge (`window.AndroidBridge`, all calls optional for the game)
| Call | Purpose |
|---|---|
| `insets()` → `"top,right,bottom,left,corner"` (CSS px) | Punch-hole and rounded corners, applied as `--cut-*` and `--edge`; `window.__onAndroidInsets` is called when they change |
| `vibratePattern(timingsCsv, strengthsCsv)`, `vibrate(ms)` | Shaped vibration, with an on/off version for simple motors |
| `guardEdges("left,top,right,bottom")` | Swipes that start on the shop drag a tower; every other edge keeps the system Back gesture |
| `setRefreshLimit(60 / 120)` | Android 15+ holds apps declared as games at 60 Hz, so the manifest declares no game category and the app asks for up to 120 Hz itself |
| `setOrientation("auto" / "landscape" / "portrait")` | Rotation lock from Settings |

The app calls `__onAndroidPause` (saves and pauses), `__onAndroidResume` and `__onAndroidBack` (returns `true` when the game handled it). If Android reclaims the page's process, the activity restarts and *Continue* brings the match back.

## 3. Combat and economy
- **6 Damage Types**: `kinetic`, `explosive`, `thermal`, `cryo`, `voltaic`, `arcane` (each with a distinct projectile shape).
- **Armor**: Flat reduction (min 1 unless immune). `explosive` and `arcane` ignore 50% flat armor. `poison` halves armor.
- **Shields**: Regenerating energy layer absorbing damage before hull HP (recharges after 3.5s without taking shield damage). `voltaic` deals `2.2x` to shields; EMP strips shields instantly.
- **7 Status Effects**: `slow` (max factor, cap 70% / 82% with cryo), `burn` (up to 5 stacks), `freeze` (halts non-boss, bosses get 35% chill; applies Brittle `+35%` kinetic/explosive), `poison` (up to 4 stacks, `-50%` armor, `-80%` regen), `stun` (2.5s post-stun immunity window), `weaken` (`+25%` / `+45%` incoming damage), `jammed` (enemy disrupts tower fire rate; cleared by the Medic Dog, the Beaver's second path, Orin and ascended towers).
- **Crosspathing & Sunforge Ascendancy**: 3 paths × 5 tiers per tower (`5-2-0` lock; 2 with *Dual Apex License*). Any Tier-5 tower can ascend through **Ranks I–III** (`5,500 / 9,500 / 15,000g` scaled by mode & *Architect* relic): each rank grants `+40% DMG`, `+18% SPD`, `+10% RNG`, `min 25%–75%` Armor Pierce, Stealth Sight, and Anti-Jam immunity.
- **Levels**: rounds pay player XP (levels open towers, `TOWER_LEVELS`) and tower XP, shared by the gold spent on each kind. `UPGRADE_XP` is the price of opening each tier for good; gold still buys it in the match.
- **Rounds**: `src/data/rounds.js` lists rounds 1 to 60 by hand (groups, gaps, roads, and a hint when something is new); later rounds are built by rule in `WaveDirector.js`. Health over the rounds is the `ENEMY_HEALTH` and `BOSS_HEALTH` curves in `balance.js`.
- **Water and air**: `waterOnly` towers need `mapHasWater`; `canPlaceWater` cats stand on an ice floe or a raft there; planes fight from `tower.flight`, not from where they stand.
- **Strikes** (`state.strikes`): bombs, rockets, meteors and cannonballs that land after a delay. The renderer draws the fall from `delay / total`.
- **Bastion Relics (12 Relics)**: Offered after clearing Wave 3 and every 10th wave (`W10`, `W20`, ...). Pick 1 of 3; saved with the match.

## 4. Layers, push-back and presentation
- **Layers**: `splitInto` lists what a shell releases. Released layers move 12% faster and carry 22% more health than the same enemy arriving alone; overkill damage carries through the stack. `getLayerTotals(id)` sums a whole stack, and the systems test pins those totals so new layers never change the balance by accident.
- **One blast, one hit**: abilities and death blasts strike the enemies present at that moment, not the layers they set free (overkill still carries over).
- **Push-back** spends an enemy's *footing* (170 units), which returns at half its walking pace. Strong shoves land in full, but no crew can pin a wave at the gate for ever.
- **Hit-stop and slow motion** scale accumulated time in the main loop; the simulation always advances in fixed steps, so the screen's frame rate never changes how a battle plays out.
- **Floating labels** never print over each other: a new one takes the nearest free place and keeps it. Damage landing close together adds up into one growing number, and when that number reaches a smaller one, the smaller one goes.
- **Accessibility**: reduced-motion preference switches off shake, slow motion and the moving menu; *Graphics* offers three levels and a governor lowers detail by itself when frames run long.

## 5. Tests
- `node tests/verify_systems.mjs` — 36 suites. One reads the numbers in all 315 upgrade texts and compares them with the code, one makes sure every fighter is a cat in name too. Besides content, upgrades, bosses, maps and saves it covers layer totals, overkill, push-back, mid-wave saves, sound recipes, vibration patterns, finger offset and the menu battles. Stress test: 500 enemies + 30 towers, limit 12 ms per tick.
- `python3 tests/verify_browser_qa.py` — headless Chromium, 8 sections: the full desktop flow, Android 844×390 / 390×844, a OnePlus 15R sized phone (933×424 / 424×933 with punch-hole) driven by real touches through a stand-in for the app bridge, and battles on all 12 maps in both orientations that watch for blank or flickering frames, labels printed over each other, broken numbers, effects that never fade, overlapping controls and console errors.
- `bash tools/build_apk.sh` — builds and signs the APK and prints the signature check (v2 and v3 must be `true`).
- Not covered by these checks: how it sounds and feels in the hand, and frame times on a physical phone.
