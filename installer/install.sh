#!/bin/bash
set -euo pipefail
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
unset NODE_OPTIONS NODE_PATH ELECTRON_RUN_AS_NODE
umask 077
res="$(cd "$(dirname "$0")" && pwd)"
destination="$1"
mkdir -p "$destination"
target="$destination/探源Hub.app"
if [[ -e "$target" || -L "$target" ]];then echo "目标位置已有探源Hub，请选择其他文件夹。";exit 1;fi
tmp="$(mktemp -d "$destination/.yuantan.XXXXXXXX")"
trap 'rm -rf -- "$tmp"' EXIT
archive="$tmp/official.zip"
if [[ -n "${2:-}" ]];then cp "$2" "$archive"
else
 echo "正在下载 GitHub Desktop 4.0.1（约 556 MB）…"
 url='https://desktop.githubusercontent.com/releases/4.0.1-53be01da/GitHubDesktop-arm64.zip'
 expected=556370063
 for attempt in 1 2 3 4; do
  size=0
  if [[ -f "$archive" ]]; then size=$(stat -f %z "$archive"); fi
  if (( size == expected )); then break; fi
  if (( attempt > 1 )); then
   echo "正在重试下载（已收到 $((size/1000000)) MB，共 556 MB）…"
   sleep "$attempt"
  fi
  status=0
  curl -q --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --connect-timeout 25 --max-time 1800 --speed-limit 1024 --speed-time 60 --max-filesize 950000000 --continue-at - -o "$archive" "$url" || status=$?
  if [[ -f "$archive" ]] && [[ "$(stat -f %z "$archive")" == "$expected" ]]; then break; fi
  case "$status" in
   33|36) : > "$archive" ;; # Server could not resume. Start a fresh transfer.
   0|5|6|7|16|18|22|28|52|55|56|92) ;;
   *) echo "下载失败（$status），请检查网络和磁盘空间。"; exit 1 ;;
  esac
 done
 if [[ ! -f "$archive" ]] || [[ "$(stat -f %z "$archive")" != "$expected" ]]; then
  echo '官方安装包下载未完成。请确认能连接 GitHub 后重新安装。'
  exit 1
 fi
fi
echo '正在核对下载文件与 GitHub 开发者签名…'
openssl dgst -sha256 "$archive" | grep -q '4c1540be04b815376fafdb5680c2d3a6085b8ef469ee8050510b200db2a080ce$' || { echo '官方包校验不一致，已停止。';exit 1; }
ditto -x -k "$archive" "$tmp"
app="$tmp/GitHub Desktop.app"
codesign --verify --deep --strict "$app"
codesign --verify -R='identifier "com.github.GitHubClient" and anchor apple generic and certificate leaf[subject.OU] = "VEKTX9H2N7" and certificate leaf[field.1.2.840.113635.100.6.1.13] exists' "$app"
spctl --assess --type execute "$app"
echo '正在本机生成探源Hub，保留原始应用与现有仓库…'
original="$app"
app="$tmp/探源Hub.app"
ditto "$original" "$app"
resources="$app/Contents/Resources"
dir="$resources/app"
bin="$app/Contents/MacOS/GitHub Desktop"
plist="$app/Contents/Info.plist"
[[ "$(plutil -extract CFBundleShortVersionString raw "$plist")" = '4.0.1' ]]
[[ ! -e "$dir/explore" ]]
ditto "$res/explore" "$dir/explore"
cp "$res/Explore.icns" "$resources/"
/usr/bin/sips -s format png -z 256 256 "$resources/Explore.icns" --out "$dir/static/logo-64x64@2x.png" >/dev/null
for name in CFBundleDisplayName; do /usr/libexec/PlistBuddy -c "Set :$name 探源Hub" "$plist" || /usr/libexec/PlistBuddy -c "Add :$name string 探源Hub" "$plist";done
plutil -replace CFBundleIdentifier -string io.github.leoleung89.yuantan "$plist"
plutil -replace CFBundleIconFile -string Explore.icns "$plist"
if plutil -extract CFBundleIconName raw "$plist" >/dev/null 2>&1;then plutil -remove CFBundleIconName "$plist";fi
ELECTRON_RUN_AS_NODE=1 "$original/Contents/MacOS/GitHub Desktop" --expose-internals "$res/patch.cjs" "$dir"
codesign --force --sign - "$app"
codesign --verify --deep --strict "$app"
echo '正在测试启动…'
LEO_ZH_CHECK=work "$bin" >"$tmp/test.log" 2>&1 || { tail -c 900 "$tmp/test.log"; exit 1; }
grep -q WORK_OK "$tmp/test.log" || { echo '工作台启动验证未通过';exit 1; }
[[ ! -e "$target" && ! -L "$target" ]]
mv -n "$app" "$target"
[[ ! -e "$app" ]]
echo '安装完成'
