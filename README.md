# Sunforge: Bastion Protocol

A tower defense game with a crew of cats, for Android phones and computers. It runs fully offline: all art is drawn in code and all sound is synthesised, so there is nothing to download while you play.

**[Play in the browser](https://forkbomb454.github.io/sunforge-bastion/)** · **[Get the Android app](https://forkbomb454.github.io/sunforge-bastion/dist/sunforge-bastion-android.apk)** (3.4.0, under 1 MB) · **[Get the computer version](https://forkbomb454.github.io/sunforge-bastion/dist/sunforge-bastion-pc.html)** (one file)

![A battle in Sunlit Gate](docs/screens/battle.jpg)

## How to play

Enemies walk the road to your core. Each one that gets through costs you lives.

1. **Build.** Drag a tower onto the field and let go. It floats above your finger so you can see where it lands.
2. **Start the round.** Kills and finished rounds pay gold.
3. **Upgrade.** Every tower has three paths of five tiers. One path can go all the way, a second only to tier 2, and the third stays closed. A finished tower can ascend three more times.
4. **Level up.** Finished rounds earn XP. Your own level brings new cats. Each cat's XP opens its upgrades on the Towers screen, and an opened upgrade stays open.
5. **Look ahead.** Tap the round number to see the next ten rounds. A round that brings something new says so before it starts. Explosives and poison deal with armor, the Storm Cat with shields, and stealth needs someone who can see it.
6. **Use everything.** Your hero has three abilities, and every map has a device of its own, such as an avalanche or a bell.

Enemies come in layers. Break a shell and the faster ones inside spill out; a big enough hit goes straight through to the next layer.

There are 21 cats with 315 upgrades, 8 heroes (cats too), 28 enemies, 5 bosses, 12 maps and 8 sets of rules, plus a new challenge every day and every week.

![Choosing a battle](docs/screens/play.jpg)

## Installing on Android

Open the app link on your phone, tap the downloaded file and allow installs from your browser if Android asks. It needs Android 7 or newer.

If you still have version 3.0.0, uninstall it first. Later versions are signed with a different key, so Android will not update it in place. Uninstalling removes the save on that phone.

In the app's settings you can lock the rotation and switch the 120 Hz display off to save battery.

## Playing on a computer

Download the computer version and double-click it. It opens in your browser, works without internet and keeps its own save. The save belongs to that browser, so use the same one each time.

### Keyboard

| Key | |
|---|---|
| Number and letter on each card | Pick a tower |
| `Space` | Start the round |
| `F` | Change speed |
| `Tab` | Change what the selected tower aims at |
| `M` | Mute |
| `P`, `Esc` | Pause, or cancel |

## بالعربي

لعبة دفاع أبراج لأندرويد والمتصفح، وتشتغل بدون إنترنت.

- **التثبيت:** افتح رابط التطبيق من جوالك، اضغط على الملف بعد التحميل، واسمح بالتثبيت إذا طلب منك. يحتاج أندرويد 7 أو أحدث. إذا عندك النسخة 3.0.0 احذفها أول، وهذا يمسح حفظها.
- **اللعب:** اسحب البرج إلى الساحة وارفع إصبعك عشان تبنيه، بعدها ابدأ الجولة. اضغط على أي برج أو بطل أو عدو عشان تشوف تفاصيله.
- **الكمبيوتر:** حمّل نسخة الكمبيوتر، ملف واحد تفتحه بالمتصفح وتشتغل بدون إنترنت.
- **اللغة:** زر «عربي» في الشاشة الرئيسية.

## Working on it

There is no build step for the web version. Serve the folder and open it.

```bash
python3 -m http.server 8000
```

Simulation tests, including a stress test with 500 enemies:

```bash
node tests/verify_systems.mjs
```

Browser tests: the full game with a mouse, a phone driven by touch, and battles on all 12 maps in both orientations. Once, run `pip install playwright && playwright install chromium`.

```bash
python3 tests/verify_browser_qa.py
```

The Android app, which needs JDK 17 or newer, `build-tools;35.0.0` and `platforms;android-35`:

```bash
bash tools/build_apk.sh
```

The computer version, one HTML file:

```bash
python3 tools/build_pc.py
```

The app signs with `android/sunforge.keystore` or `$SUNFORGE_KEYSTORE`. That file is not in the repository. Keep a copy somewhere safe, because Android only accepts updates signed with the same key.

[docs/ARCHITECTURE_AND_DESIGN.md](docs/ARCHITECTURE_AND_DESIGN.md) explains how the code fits together. The typefaces are Lalezar and Baloo Bhaijaan 2, both under the SIL Open Font License (see `styles/fonts/`).
