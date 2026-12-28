# SUNFORGE: Bastion Protocol (v2.0 Apex Edition)

An original, offline-first **Android & Web Tower Defense** game built with modular ES Modules, HTML5 2.5D Canvas, Vanilla CSS, and a procedural Web Audio synthesizer. Zero external network or CDN dependencies.

- **Play Live (Web / Mobile Browser):** https://forkbomb454.github.io/sunforge-bastion/
- **Direct Android APK Download (v2.0.0, ~143 KB, Offline):** https://forkbomb454.github.io/sunforge-bastion/dist/sunforge-bastion-android.apk
- **GitHub Releases:** https://github.com/forkbomb454/sunforge-bastion/releases

---

## Features (v2.0.0 Apex Edition)
- **18 Original Towers × 3 Upgrade Paths × 5 Tiers = 270 Mechanical Upgrades** with strict `5-2-0` cross-path rules (plus *Dual Apex License* talent), including *Helios Sunweaver* (`U`) and *Bulwark Seismic Warden* (`I`).
- **10 Named Tower Synergies** (*Thermal Fracture*, *Prismatic Focus*, *Seismic Artillery*, *Kill-Zone Telemetry*, *Conductive Corrosion*, *Automated Logistics*, *Temporal Ward*, *Guild Monopoly*, *Aerial Supremacy*, *Execution Protocol*).
- **12 Bastion Relics** — roguelite draft offered after Wave 3 and every 10th wave (`W10`, `W20`, ...), persisted in mid-match saves.
- **8 Original Heroes (Levels 1–20)** with 24 active & passive abilities.
- **28 Enemy Variants & 5 Multi-Phase Bosses** (P1 → P2 → P3, slam rings, summons, stealth blink, elemental Aegis shifts).
- **12 Interactive Maps** across 4 difficulty tiers (*Beginner*, *Intermediate*, *Advanced*, *Expert*) with dynamic timber-and-brass bridges, destructible obstacles, high-ground pads, and active map mechanics.
- **8 Game Modes + Daily & Weekly Challenges** (*Standard*, *Hard*, *Endless*, *Boss Rush*, *Challenge*, *Randomized*, *Survival*, *Special Ops*).
- **Account Progression & Meta-Tree**: Account XP/levels, Star-Cores, 6-branch **30-Node Talent Tree** (with 100% refund reset), **26 Achievements** (4 secret), 5 cosmetic skins, match history, mid-match JSON save/load.
- **Tactical HUD & Juice**: Live **Enemy Inspector** with enemy portraits, **10-Wave Tactical Intel** modal (click `W#/##` or any wave chip), DPS breakdown meter, recoil & muzzle flashes, T5 golden halos, particles, micro screen-shake, and material-layered procedural SFX.

---

## Install on Android / OnePlus 15R & Controls

### English
- **Install APK:** Open the direct APK download link on your OnePlus 15R / Android phone, tap the downloaded `sunforge-bastion-android.apk`, allow **Install unknown apps** if asked, and open **SUNFORGE**. Works 100% offline with haptics and fullscreen immersion.
- **Play in Browser:** Open the live GitHub Pages link on phone or desktop.
- **Touch Controls:** Tap a tower card → drag on the map → tap **✓ Drop**. Tap any placed tower, hero, enemy, or boulder to inspect. Tap `W#/##` for 10-Wave Intel. Hardware **Back** closes modals or pauses.
- **Desktop Keys:**
  - `1–0`, `Q`, `W`, `E`, `R`, `T`, `Y`, `U`, `I` — Select tower
  - `Space` — Send next wave
  - `F` — Cycle speed (`1x` / `2x` / `3x`)
  - `P` or `Esc` — Pause / cancel placement / close modal

### بالعربي (سعودي مبسط)
- **تثبيت APK على OnePlus 15R أو أي جوال أندرويد:** افتح رابط تحميل الـ APK المباشر، واضغط على الملف `sunforge-bastion-android.apk`، وإذا طلب منك اسمح بتثبيت التطبيقات من مصدر غير معروف، بعدها افتح اللعبة **SUNFORGE**. تشتغل **أوفلاين 100%** بملء الشاشة ومع هزاز (Haptics).
- **أو العب مباشرة من المتصفح:** افتح رابط GitHub Pages.
- **التحكم باللمس:** اضغط على البرج → حرّكه على الخريطة → اضغط **✓ Drop**. اضغط على أي برج أو بطل أو عدو أو صخرة عشان تشوف تفاصيله وترقياته. اضغط على رقم الموجة `W#/##` عشان تشوف الـ 10 موجات الجاية. زر الرجوع في الجوال يقفل القوائم أو يوقف اللعبة مؤقتاً.
- **أزرار الكمبيوتر:**
  - `1–0` و `Q/W/E/R/T/Y/U/I` لاختيار الأبراج
  - `Space` لإرسال الموجة التالية
  - `F` لتغيير السرعة (`1x` / `2x` / `3x`)
  - `P` أو `Esc` لإيقاف مؤقت أو إلغاء التثبيت

---

## Development & Verification Commands
```bash
# 9-suite deterministic simulation + 500-enemy stress test
node tests/verify_systems.mjs

# Headless Chromium end-to-end QA (Desktop 1280×720, Android 844×390 & 390×844)
python3 tests/verify_browser_qa.py

# Build & sign offline Android APK (v2 + v3 schemes)
bash tools/build_apk.sh
```
See [`docs/ARCHITECTURE_AND_DESIGN.md`](docs/ARCHITECTURE_AND_DESIGN.md) for architecture details and benchmarks.
