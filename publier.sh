#!/bin/sh
# Passe l'état actuel de l'aperçu (dernier commit) sur le vrai site.
set -e
cd "$(dirname "$0")"
git diff --quiet HEAD || { echo "Des modifications ne sont pas encore enregistrées."; exit 1; }
git rev-parse HEAD > PUBLIE
git add PUBLIE
git commit -m "Publie le site"
git push origin main
