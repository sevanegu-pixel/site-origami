#!/bin/sh
# Lance l'appli pour un essai (voir .github/workflows/appli-mac.yml), montre ce qu'elle dit à mesure et le garde. Si elle ne finit pas, l'arrête.
#   APPLI=<le programme> ATELIER_…=… sh essaie.sh <journal> [secondes au plus]
JOURNAL="$1"; LIMITE="${2:-460}"
: > "$JOURNAL"
tail -n +1 -f "$JOURNAL" & SUITE=$!
"$APPLI" >> "$JOURNAL" 2>&1 &
P=$!
( N=0; while [ $N -lt "$LIMITE" ]; do sleep 1; N=$((N + 1)); kill -0 $P 2>/dev/null || exit 0; done
  echo "ESSAI : trop long, l'appli ne finit pas" >> "$JOURNAL"; kill -9 $P ) &
wait $P
CODE=$?
sleep 1
kill $SUITE
exit $CODE
