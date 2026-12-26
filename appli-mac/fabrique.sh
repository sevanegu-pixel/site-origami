#!/bin/sh
# Fabrique « Origami Atelier.app » sur un Mac (il faut les outils de ligne de commande d'Apple).
#   sh fabrique.sh [dossier de sortie]      -> <dossier>/Origami Atelier.app
set -e
cd "$(dirname "$0")"
NOM="Origami Atelier"
SORTIE="${1:-build}"
APP="$SORTIE/$NOM.app"
rm -rf "$SORTIE"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/fr.lproj"

# le programme, pour les Mac Apple Silicon et Intel, les deux à la fois
fabrique() { swiftc -O -parse-as-library -target "$1-apple-macos11.0" -framework Cocoa -framework WebKit *.swift -o "$SORTIE/atelier-$1"; }
fabrique arm64 & ARM=$!
fabrique x86_64
wait $ARM
lipo -create "$SORTIE/atelier-arm64" "$SORTIE/atelier-x86_64" -output "$APP/Contents/MacOS/$NOM"
rm "$SORTIE"/atelier-*

cp Info.plist "$APP/Contents/Info.plist"
printf 'APPL????' > "$APP/Contents/PkgInfo"
printf 'CFBundleDisplayName = "Origami Atelier";\nCFBundleName = "Origami Atelier";\n' > "$APP/Contents/Resources/fr.lproj/InfoPlist.strings"

# l'icône, dans toutes les tailles que demande macOS
ICONES="$SORTIE/AppIcon.iconset"
mkdir "$ICONES"
for T in 16 32 128 256 512; do
  sips -z "$T" "$T" icone-1024.png --out "$ICONES/icon_${T}x${T}.png" >/dev/null
  D=$((T * 2))
  sips -z "$D" "$D" icone-1024.png --out "$ICONES/icon_${T}x${T}@2x.png" >/dev/null
done
iconutil -c icns "$ICONES" -o "$APP/Contents/Resources/AppIcon.icns"
rm -rf "$ICONES"

# signature locale (sans compte développeur Apple) : obligatoire sur les Mac Apple Silicon
codesign --force --sign - "$APP"
codesign --verify --strict "$APP"
echo "Fabriqué : $APP"
