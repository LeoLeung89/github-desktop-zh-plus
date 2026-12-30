#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
app="dist/探源Hub 轻量版.app"
if [[ -e "$app" ]];then echo '请先移走 dist 中的旧轻量版';exit 1;fi
mkdir -p "$app/Contents/"{MacOS,Resources}
cp lite/topics.json lite/Leo-Watermark-Black.png lite/GUIDE.md Explore.icns LICENSE explore/{catalog.json,games.json,ai.py} "$app/Contents/Resources/"
cp lite/Info.plist "$app/Contents/"
xcrun swiftc -swift-version 5 -Osize -target arm64-apple-macosx13.0 lite/{Hub,Discovery,Copilot,AssistantView,App}.swift -o "$app/Contents/MacOS/TanyuanLite"
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
