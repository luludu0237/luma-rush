#!/bin/bash
# Construit dist/Luma Rush.app : application Mac native (WebKit du système + fichiers du jeu), universelle Apple Silicon / Intel.
# Prérequis : outils en ligne de commande Xcode (swiftc, iconutil, codesign). Aucune dépendance téléchargée, aucun compte payant.
# La construction et la signature se font dans un dossier temporaire : le dossier Documents (synchronisé par iCloud Drive)
# ajoute des étiquettes aux fichiers qui font échouer la signature.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist"
BUILD="$(mktemp -d "${TMPDIR:-/tmp}/lumarush-build.XXXXXX")"
trap 'rm -rf "$BUILD"' EXIT
APP="$BUILD/Luma Rush.app"

mkdir -p "$OUT" "$APP/Contents/MacOS" "$APP/Contents/Resources/web"

for arch in arm64 x86_64; do
  swiftc -O -target "$arch-apple-macos12.0" -module-cache-path "$BUILD/cache" -o "$BUILD/LumaRush-$arch" "$ROOT/macos/main.swift"
done
lipo -create -output "$APP/Contents/MacOS/LumaRush" "$BUILD/LumaRush-arm64" "$BUILD/LumaRush-x86_64"

cp "$ROOT/macos/Info.plist" "$APP/Contents/Info.plist"
iconutil -c icns "$ROOT/macos/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
rsync -a --exclude 'splash-*' "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$ROOT/css" "$ROOT/js" "$ROOT/assets" "$ROOT/icons" "$APP/Contents/Resources/web/"

# Signature locale « ad hoc » (gratuite) : suffisante pour lancer l'app sur ce Mac.
xattr -cr "$APP"
codesign --force --deep --sign - "$APP"
codesign --verify --deep --strict "$APP"
ditto -c -k --keepParent --norsrc --noextattr "$APP" "$BUILD/LumaRush-mac.zip"

# Remplace uniquement les produits de ce script.
cp "$BUILD/LumaRush-mac.zip" "$OUT/LumaRush-mac.zip"
rm -rf "$OUT/Luma Rush.app" "$OUT/.build"
ditto --norsrc --noextattr "$APP" "$OUT/Luma Rush.app"
echo "Application construite : $OUT/Luma Rush.app"
echo "Archive signée à partager : $OUT/LumaRush-mac.zip"
