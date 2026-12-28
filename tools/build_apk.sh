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

# 1. Generate crisp mipmap icons if missing
python3 - <<PY
import os
from PIL import Image, ImageDraw
base = "$ROOT/android/res"
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for d, sz in sizes.items():
    out_dir = os.path.join(base, f"mipmap-{d}")
    os.makedirs(out_dir, exist_ok=True)
    img = Image.new("RGBA", (sz, sz), (12, 19, 29, 255))
    dr = ImageDraw.Draw(img)
    pad = int(sz * 0.09)
    # Outer brass ring
    dr.rounded_rectangle([pad, pad, sz - pad, sz - pad], radius=int(sz * 0.22), fill=(26, 36, 52, 255), outline=(242, 184, 48, 255), width=max(2, sz // 22))
    cx, cy = sz / 2, sz / 2
    # Bastion pentagon shield
    pts = [
        (cx, sz * 0.19),
        (sz * 0.80, sz * 0.39),
        (sz * 0.69, sz * 0.79),
        (sz * 0.31, sz * 0.79),
        (sz * 0.20, sz * 0.39)
    ]
    dr.polygon(pts, fill=(217, 142, 43, 255), outline=(255, 229, 138, 255))
    r = sz * 0.17
    dr.ellipse([cx - r, cy - r + sz * 0.02, cx + r, cy + r + sz * 0.02], fill=(63, 212, 194, 255), outline=(255, 250, 230, 255), width=max(1, sz // 36))
    img.save(os.path.join(out_dir, "ic_launcher.png"))
print("Generated launcher icons for all densities.")
PY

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
KS="$ROOT/android/sunforge.keystore"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -v -keystore "$KS" -storepass sunforge123 -keypass sunforge123 \
    -alias sunforge -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Sunforge Bastion, OU=GameStudio, O=Solaria, C=SA" >/dev/null 2>&1
fi

OUT_APK="$DIST/sunforge-bastion-android.apk"
"$BT/apksigner" sign \
  --ks "$KS" \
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
