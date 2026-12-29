#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
app="$root/dist/探源Hub安装助手.app"
[[ ! -e "$app" ]] || { echo '请使用干净的 dist 目录';exit 1; }
mkdir -p "$app/Contents/"{MacOS,Resources}
res="$app/Contents/Resources"
cp installer/{install.sh,patch.cjs} Explore.icns LICENSE "$res/"
mkdir "$res/explore"
cp explore/*.{js,cjs,css,html,json,py} explore/{leo-feibai.png,GUIDE.md,NOTICE.txt,dict-LICENSE,LICENSE,desktop-MIT.txt} "$res/explore/"
swiftc -O -target arm64-apple-macosx13.0 installer/main.swift -o "$app/Contents/MacOS/Installer"
cat >"$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Installer</string>
<key>CFBundleName</key><string>探源Hub安装助手</string>
<key>CFBundleIdentifier</key><string>io.github.leoleung89.yuantan.installer</string>
<key>CFBundleIconFile</key><string>Explore.icns</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>5</string>
<key>CFBundleShortVersionString</key><string>0.1.4</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
