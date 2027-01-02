#!/bin/sh
# L'appli remplacée sur le disque pendant qu'elle est ouverte (Version.swift) : elle doit l'annoncer, et « Rouvrir l'appli » doit la quitter, puis ouvrir la
# nouvelle sur le même site, sans rien perdre. Comme dans la vie : l'appli est dans un dossier du Bureau, et son contenu est échangé pendant qu'elle marche.
#   APPLI=<le programme> ATELIER_…=… sh essai-remplacee.sh <journal>
JOURNAL="$1"; ICI="$(cd "$(dirname "$0")" && pwd)"
LA="$HOME/Desktop/Essai d'une appli remplacée"; APP="$LA/Origami Atelier.app"; NEUVE="$LA/neuve.app"
rm -rf "$LA"; mkdir -p "$LA"
ditto "${APPLI%/Contents/MacOS/*}" "$APP"
ditto "$APP" "$NEUVE"
plutil -replace CFBundleShortVersionString -string 9.9 "$NEUVE/Contents/Info.plist"
codesign --force --sign - "$NEUVE" || exit 1
la() { ls "$ATELIER_SITES"/*/travail/"$1" 2>/dev/null; }

( N=0; until [ -n "$(la remplace-moi.txt)" ]; do sleep 0.5; N=$((N + 1)); [ $N -lt 400 ] || exit 1; done
  mv "$APP/Contents" "$LA/ancien" && mv "$NEUVE/Contents" "$APP/Contents" && echo "ESSAI : appli remplacée sur le disque" >> "$JOURNAL" ) & GUET=$!
trap 'kill $GUET 2>/dev/null' EXIT

E="$ICI/essai-remplacee.js"
APPLI="$APP/Contents/MacOS/Origami Atelier" ATELIER_ESSAI_JS="$E:$E:$E" ATELIER_ESSAI_LIMITE=180 sh "$ICI/essaie.sh" "$JOURNAL" 200 || exit $?

# L'ancienne s'est quittée d'elle-même. La nouvelle, que personne d'ici n'a lancée, laisse ce qu'elle a vu dans le dossier du site.
N=0; until [ -n "$(la rouverte.json)" ] || [ $N -ge 90 ]; do sleep 1; N=$((N + 1)); done
sleep 1
VU="$(cat "$(la rouverte.json)" 2>/dev/null)"; MARCHE="$(pgrep -f "appli remplac.*/Origami Atelier.app/Contents/MacOS/")"      # sans le « é » : le Mac l'écrit de deux façons
CODE=1
case "$VU" in
  *'"rate"'*) SUITE="le script a échoué : $VU" ;;
  *'"appli":"9.9"'*) if [ -n "$MARCHE" ]; then SUITE="réussi : $VU"; CODE=0; else SUITE="le script a échoué : l'appli rouverte s'est arrêtée"; fi ;;
  *) SUITE="le script a échoué : rien ne dit que l'appli s'est rouverte (programmes en marche : ${MARCHE:-aucun})"; ps -Ao pid,ppid,etime,command | grep "Origami Atelier" | grep -v grep | tee -a "$JOURNAL" ;;
esac
echo "ESSAI : $SUITE" | tee -a "$JOURNAL"
[ -z "$MARCHE" ] || { kill $MARCHE; sleep 1; }
rm -rf "$LA"
exit $CODE
