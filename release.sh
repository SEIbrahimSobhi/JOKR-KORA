#!/usr/bin/env bash
set -e

VERSION="${1:-1.3.1}"
CLEAN_VER="${VERSION#v}"

echo "==> 1. تحديث رقم الإصدار إلى v${CLEAN_VER} في package.json و build.gradle..."
node -e '
const fs = require("fs");
const ver = process.argv[1];

// تحديث package.json
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.version = ver;
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");

// تحديث versionCode و versionName في android/app/build.gradle
const gradlePath = "android/app/build.gradle";
let gradle = fs.readFileSync(gradlePath, "utf8");
const codeMatch = gradle.match(/versionCode\s+(\d+)/);
const nextCode = codeMatch ? parseInt(codeMatch[1], 10) + 1 : 4;
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${nextCode}`);
gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${ver}"`);
fs.writeFileSync(gradlePath, gradle);
console.log(`Updated Android versionCode=${nextCode}, versionName="${ver}"`);
' "$CLEAN_VER"

echo "==> 2. بناء واجهة الويب ومزامنة Capacitor..."
npm run build
npx cap sync android

echo "==> 3. بناء ملف APK نظيف وموقّع (assembleDebug)..."
cd android
./gradlew clean assembleDebug
cd ..

SOURCE_APK="android/app/build/outputs/apk/debug/app-debug.apk"
DEST_DESKTOP="$HOME/Desktop/JOKR-KORA-v${CLEAN_VER}.apk"
DEST_RELEASE="$HOME/Desktop/app-debug.apk"

cp "$SOURCE_APK" "$DEST_DESKTOP"
cp "$SOURCE_APK" "$DEST_RELEASE"

APKSIGNER=$(find "$HOME/Android/Sdk/build-tools" -name "apksigner" 2>/dev/null | sort -V | tail -n 1)
if [ -n "$APKSIGNER" ]; then
  echo "==> 4. فحص توقيع وصلاحية الحزمة..."
  "$APKSIGNER" verify --verbose "$DEST_RELEASE"
fi

echo "==> تم بنجاح! ارفع الملف التالي على GitHub Releases:"
echo "    $DEST_RELEASE"
