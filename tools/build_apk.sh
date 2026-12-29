#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${ANDROID_SDK_ROOT:-/opt/android-sdk}"
BT="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"
BUILD="$ROOT/build"
DIST="$ROOT/dist"

rm -rf "$BUILD"
mkdir -p "$BUILD/assets/www" "$BUILD/gen" "$BUILD/obj" "$BUILD/dex" "$DIST"

# 1. The launcher icons are plain files in android/res (vector for Android 8+, PNG for Android 7)
for need in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$PLATFORM" "$ROOT/android/res/mipmap-anydpi-v26/ic_launcher.xml"; do
  [ -e "$need" ] || { echo "Missing: $need (needs build-tools;35.0.0 and platforms;android-35)" >&2; exit 1; }
done

# 2. Copy offline web assets cleanly into APK assets/www/
cp "$ROOT/index.html" "$BUILD/assets/www/"
cp -r "$ROOT/styles" "$BUILD/assets/www/"
cp -r "$ROOT/src" "$BUILD/assets/www/"

# 3. Compile Android resources with aapt2
"$BT/aapt2" compile --dir "$ROOT/android/res" -o "$BUILD/res.zip"
"$BT/aapt2" link \
  -o "$BUILD/unaligned.apk" \
  -I "$PLATFORM" \
  --manifest "$ROOT/android/AndroidManifest.xml" \
  -R "$BUILD/res.zip" \
  --auto-add-overlay \
  -A "$BUILD/assets" \
  --java "$BUILD/gen"

# 4. Compile Java sources targeting Java 11 bytecode
find "$ROOT/android/java" "$BUILD/gen" -name "*.java" > "$BUILD/sources.txt"
javac --release 11 -cp "$PLATFORM" -d "$BUILD/obj" @"$BUILD/sources.txt"

# 5. Convert bytecode to DEX
"$BT/d8" --lib "$PLATFORM" --output "$BUILD/dex" $(find "$BUILD/obj" -name "*.class")

# 6. Inject classes.dex into APK
(cd "$BUILD/dex" && zip -qj "$BUILD/unaligned.apk" classes.dex)

# 7. Zipalign (4-byte aligned)
"$BT/zipalign" -f -p 4 "$BUILD/unaligned.apk" "$BUILD/aligned.apk"

# 8. Create release keystore once & sign APK (v1+v2+v3)
# Android only installs an update over an app signed with the SAME key, so keep this file safe (it is never committed).
KS="${SUNFORGE_KEYSTORE:-$ROOT/android/sunforge.keystore}"
if [ ! -f "$KS" ]; then
  echo "NOTE: no signing key at $KS - creating a new one."
  echo "      Phones that have a build signed with another key must uninstall it before installing this one."
  keytool -genkeypair -v -keystore "$KS" -storepass sunforge123 -keypass sunforge123 \
    -alias sunforge -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Sunforge Bastion, OU=GameStudio, O=Solaria, C=SA" >/dev/null 2>&1
fi

OUT_APK="$DIST/sunforge-bastion-android.apk"
"$BT/apksigner" sign \
  --ks "$KS" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --ks-pass pass:sunforge123 \
  --key-pass pass:sunforge123 \
  --ks-key-alias sunforge \
  --out "$OUT_APK" \
  "$BUILD/aligned.apk"

# 9. Verify signature & contents
"$BT/apksigner" verify --verbose "$OUT_APK"
ls -lh "$OUT_APK"
echo "APK CONTENTS (www sample):"
unzip -l "$OUT_APK" | grep "assets/www/" | head -n 30
