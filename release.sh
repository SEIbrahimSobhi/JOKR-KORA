#!/usr/bin/env bash
set -e

RAW_INPUT="${1:-}"

read -r CLEAN_VER NEXT_CODE < <(node -e '
const fs = require("fs");
const input = (process.argv[1] || "").replace(/^v/i, "").trim();
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));

let ver = input;
if (!ver) {
  const parts = String(pkg.version || "1.5.1").split(".").map(n => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[parts.length - 1] += 1;
  ver = parts.join(".");
}

pkg.version = ver;
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");

const gradlePath = "android/app/build.gradle";
let gradle = fs.readFileSync(gradlePath, "utf8");
const codeMatch = gradle.match(/versionCode\s+(\d+)/);
const nextCode = codeMatch ? parseInt(codeMatch[1], 10) + 1 : 29;
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${nextCode}`);
gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${ver}"`);
fs.writeFileSync(gradlePath, gradle);

const ucPath = "app/UpdateChecker.tsx";
let uc = fs.readFileSync(ucPath, "utf8");
uc = uc.replace(/export const CURRENT_APP_VERSION = "[^"]+";/, `export const CURRENT_APP_VERSION = "${ver}";`);
uc = uc.replace(/export const CURRENT_APP_BUILD = "[^"]+";/, `export const CURRENT_APP_BUILD = "${nextCode}";`);
fs.writeFileSync(ucPath, uc);

console.log(`${ver} ${nextCode}`);
' "$RAW_INPUT")

echo "==> 1. تحديث الإصدار إلى v${CLEAN_VER} (Build #${NEXT_CODE})"
npx tsc --noEmit
npm run build
npx cap sync android

echo "==> 2. بناء ملف APK..."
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
  "$APKSIGNER" verify --verbose "$DEST_RELEASE"
fi

echo "==> تم بنجاح! ملف الرفع جاهز على سطح المكتب:"
echo "    $DEST_RELEASE"
