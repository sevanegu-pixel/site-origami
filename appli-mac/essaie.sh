#!/bin/sh
# Lance l'appli pour un essai (voir .github/workflows/appli-mac.yml), montre ce qu'elle dit à mesure et le garde. Si elle ne finit pas, l'arrête ;
# si elle plante, montre où, d'après le rapport qu'en fait macOS.
#   APPLI=<le programme> ATELIER_…=… sh essaie.sh <journal> [secondes au plus]
JOURNAL="$1"; LIMITE="${2:-1560}"
export ATELIER_ESSAI_LIMITE="${ATELIER_ESSAI_LIMITE:-1500}"      # au bout de tant de secondes, l'appli s'arrête d'elle-même (Atelier.swift)
: > "$JOURNAL"
tail -n +1 -f "$JOURNAL" & SUITE=$!
"$APPLI" >> "$JOURNAL" 2>&1 &
P=$!
( N=0; while [ $N -lt "$LIMITE" ]; do sleep 1; N=$((N + 1)); kill -0 $P 2>/dev/null || exit 0; done
  echo "ESSAI : trop long, l'appli ne finit pas" >> "$JOURNAL"; kill -9 $P ) &
wait $P
CODE=$?
if [ $CODE -gt 128 ]; then
  echo "ESSAI : l'appli a planté (code $CODE)" >> "$JOURNAL"
  python3 - "$P" >> "$JOURNAL" 2>&1 <<'PY'
import glob, json, os, sys, time
for _ in range(20):      # macOS écrit le rapport quelques secondes après
    for f in sorted(glob.glob(os.path.expanduser("~/Library/Logs/DiagnosticReports/Origami Atelier*.ips")), key=os.path.getmtime, reverse=True):
        d = json.loads(open(f).read().split("\n", 1)[1])
        if str(d.get("pid")) != sys.argv[1]:
            continue
        print("  ", d.get("exception"), d.get("termination"), d.get("asi"), sep="\n   ")
        fil = d["threads"][d["faultingThread"]]
        print("   fil :", fil.get("queue") or fil.get("name") or d["faultingThread"], "·", len(fil["frames"]), "étages")
        for x in fil["frames"][:45]:
            print("   ", d["usedImages"][x["imageIndex"]].get("name"), x.get("symbol", hex(x["imageOffset"])), x.get("sourceLine", ""))
        sys.exit()
    time.sleep(1)
print("   pas de rapport")
PY
fi
sleep 1
kill $SUITE
exit $CODE
