#!/bin/sh
# Remplace le vrai site déjà fabriqué dans le dossier $1 par l'écran « en construction »,
# tant que PENDANT note le même commit que PUBLIE. Publier change PUBLIE : l'écran s'en va tout seul.
set -e
cd "$(dirname "$0")"
[ -n "$1" ] && [ -d "$1" ] || { echo "pose.sh DOSSIER_DU_SITE"; exit 1; }
[ -f PENDANT ] && [ "$(cat PENDANT)" = "$(cat ../PUBLIE)" ] || { echo "Vrai site complet."; exit 0; }
rm -rf "$1"
mkdir -p "$1/en-construction"
cp index.html "$1/index.html"
cp index.html "$1/404.html"      # les autres adresses du site montrent le même écran
cp logo.svg favicon.svg dessin.webp "$1/en-construction/"
printf 'User-agent: *\nAllow: /\n' > "$1/robots.txt"   # Google doit pouvoir lire le « noindex »
echo "Écran « en construction »."
