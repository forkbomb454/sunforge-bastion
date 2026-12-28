# SUNFORGE: Bastion Protocol (v3.0.0 Masterwork Edition)

An original, offline-first **Android & Web Tower Defense** game built with modular ES Modules, HTML5 2.5D Canvas, Vanilla CSS, and a procedural Web Audio synthesizer. Zero external network or CDN dependencies.

- **Play Live (Web / Mobile Browser):** https://forkbomb454.github.io/sunforge-bastion/
- **Direct Android APK Download (v3.0.0, ~156 KB, Offline):** https://forkbomb454.github.io/sunforge-bastion/dist/sunforge-bastion-android.apk
- **GitHub Releases:** https://github.com/forkbomb454/sunforge-bastion/releases

---

## Features (v3.0.0 Masterwork Edition)
- **18 Original Towers × 3 Upgrade Paths × 5 Tiers = 270 Mechanical Upgrades** with strict `5-2-0` cross-path rules (plus *Dual Apex License* talent), T3+ riveted armor collars, and T5 rotating golden halos.
- **Sunforge Ascendancy (Ranks I–III)** — Endgame upgrade path for any Tier-5 tower (`+40% DMG`, `+18% SPD`, `+10% RNG`, `+25% Armor Pierce`, Stealth Sight, and Anti-Jam per rank), complete with counter-rotating 8-point golden solar star sigil and `☀I–III` badge.
- **10 Named Tower Synergies** with **Live Placement Synergy & Aura Preview** (dashed partner lines + `⚯ Synergy` badges before you drop!).
- **12 Bastion Relics** — roguelite draft offered after Wave 3 and every 10th wave (`W10`, `W20`, ...), persisted in mid-match saves.
- **8 Bespoke Animated Heroes (Levels 1–20, 24 abilities)** — distinct multi-part 2.5D silhouettes for *Vance*, *Lyra*, *Kaelith*, *Orin*, *Tinker-7*, *Vespera*, *Zephyr*, and *Malakor*.
- **28 Expressive Enemy Variants & 5 Multi-Part Bosses** (*Kragmor*, *Zephyrax*, *Morvex*, *Null-Prime*, *Solaris Eclipse*) sharing unified portrait/battlefield geometry across Codex, Enemy Inspector, and combat.
- **12 Interactive Maps** across 4 difficulty tiers with timber-and-brass bridges (drop shadows, stone bridgehead sills, gleaming brass bollards, water ripples underneath), drifting golden lane-flow chevrons, destructible obstacles, high-ground pads, and active map mechanics.
- **8 Game Modes + Daily & Weekly Challenges**, **30-Node Talent Tree** (100% refund reset), **26 Achievements** (4 secret), 5 cosmetic skins, mid-match JSON save/load (persisting Relics & Ascendancy).
- **Bilingual (`EN / عربي`) + Tactile Audio & Controls**: 1-tap English/Arabic toggle on Main Menu & Settings, crisp SVG Quick Mute (`M`), smart placement spot auto-finder, touch pointer capture, elemental projectiles, exact Sell refund readouts (`Sell (+Xg)`), Enemy Inspector, and 10-Wave Tactical Intel modal.

---

## Install on Android / OnePlus 15R & Controls

### English
- **Install APK:** Open the direct APK download link on your OnePlus 15R / Android phone, tap the downloaded `sunforge-bastion-android.apk`, allow **Install unknown apps** if asked, and open **SUNFORGE**. Runs 100% offline with haptics and fullscreen immersion.
- **Play in Browser:** Open the live GitHub Pages link on phone or desktop.
- **Touch Controls:** Tap a tower card (auto-starts on a valid spot!) → drag with thumb → tap **✓ Drop**. Tap any tower, hero, enemy, or boulder to inspect. Tap `W#/##` for 10-Wave Intel. Hardware **Back** closes modals or pauses.
- **Desktop Keys:**
  - `1–0`, `Q`, `W`, `E`, `R`, `T`, `Y`, `U`, `I` — Select tower (starts on smart green spot)
  - `Tab` — Cycle targeting mode on selected tower/hero
  - `M` — Toggle audio mute
  - `Space` — Send next wave
  - `F` — Cycle speed (`1x` / `2x` / `3x`)
  - `P` or `Esc` — Pause / cancel placement / close modal

### بالعربي (سعودي مبسط)
- **تثبيت APK على OnePlus 15R أو أي جوال أندرويد:** افتح رابط تحميل الـ APK المباشر، واضغط على الملف `sunforge-bastion-android.apk`، وإذا طلب منك اسمح بتثبيت التطبيقات من مصدر غير معروف، بعدها افتح لعبة **SUNFORGE**. تشتغل **أوفلاين 100%** بملء الشاشة ومع هزاز (Haptics).
- **اللغة:** تقدر تحوّل بين الإنجليزي والعربي بضغطة زر من القائمة الرئيسية (`🌐 عربي`) أو من الإعدادات.
- **التحكم باللمس:** اضغط على البرج (يبدأ مباشرة في مكان فاضي صالح) ← حرّكه بإصبعك ← اضغط **✓ Drop**. قبل ما تنزّله بتشوف خطوط التآزر مع الأبراج القريبة. اضغط على أي برج أو بطل أو عدو أو صخرة لفحصه أو ترقية **التسامي I–III**. زر الرجوع يقفل القوائم أو يوقف اللعبة مؤقتاً.
- **أزرار الكمبيوتر:** `1–0` و `Q/W/E/R/T/Y/U/I` لاختيار الأبراج • `Tab` لتغيير هدف البرج • `M` لكتم الصوت • `Space` لإرسال الموجة • `F` للسرعة • `P` / `Esc` للإيقاف أو الإلغاء.

---

## Development & Verification Commands
```bash
# 10-suite deterministic simulation + 500-enemy stress test
node tests/verify_systems.mjs

# Headless Chromium end-to-end QA (Desktop 1280×720, Android 844×390 & 390×844)
python3 tests/verify_browser_qa.py

# Build & sign offline Android APK (v2 + v3 schemes)
bash tools/build_apk.sh
```
See [`docs/ARCHITECTURE_AND_DESIGN.md`](docs/ARCHITECTURE_AND_DESIGN.md) for architecture details and benchmarks.
