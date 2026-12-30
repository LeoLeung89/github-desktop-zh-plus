#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
ditto "dist/探源Hub 轻量版.app" "$tmp/Check.app"
xcrun swiftc -swift-version 5 -target arm64-apple-macosx13.0 lite/Hub.swift lite/Discovery.swift lite/Copilot.swift lite/Test.swift -o "$tmp/Check.app/Contents/MacOS/TanyuanLite"
codesign -f -s - "$tmp/Check.app"
"$tmp/Check.app/Contents/MacOS/TanyuanLite" "$@"
