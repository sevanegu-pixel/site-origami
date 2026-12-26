"""Rapatrie les polices que les gabarits du site (versions/) demandent à Google Fonts, pour que l'appli Mac les montre sans connexion.
Pour chaque adresse « https://fonts.googleapis.com/css2?… » trouvée dans l'aperçu fabriqué, écrit editeur/polices/pages/<empreinte>.css et ses
fichiers .woff2 : les mêmes que ceux de Google, à la graisse près. mep.polices_ici s'en sert à la fabrication de l'aperçu. À relancer quand un
gabarit change de polices (la fabrication le dit) :

    python3 build.py apercu /tmp/apercu && python3 outils/polices_pages.py /tmp/apercu"""
import glob
import hashlib
import os
import re
import sys
import urllib.request

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ICI)
import mep

ALPHABETS = ("latin", "latin-ext")      # le site est en français ; les autres alphabets ne serviraient à rien
NAVIGATEUR = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"      # Google choisit le format d'après lui : woff2


def lit(adresse):
    with urllib.request.urlopen(urllib.request.Request(adresse, headers={"User-Agent": NAVIGATEUR}), timeout=60) as r:
        return r.read()


def main(apercu):
    os.makedirs(mep.POLICES_PAGES, exist_ok=True)
    adresses = set()
    for f in glob.glob(os.path.join(apercu, "*", "*.html")):
        adresses.update(mep.adresses_google(open(f, encoding="utf-8").read()))
    voulus = set()
    for a in sorted(adresses):
        feuille = ""
        for alphabet, face in re.findall(r"/\* ([a-z-]+) \*/\s*(@font-face \{.*?\})", lit(a).decode("utf-8"), re.S):
            if alphabet not in ALPHABETS:
                continue
            url = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)", face).group(1)
            nom = url.split("/")[4] + "-" + hashlib.sha256(url.encode()).hexdigest()[:10] + ".woff2"
            chemin = os.path.join(mep.POLICES_PAGES, nom)
            if not os.path.isfile(chemin):
                with open(chemin, "wb") as s:
                    s.write(lit(url))
            voulus.add(nom)
            feuille += re.sub(r"\s+", " ", face.replace(url, nom)) + "\n"
        nom = os.path.basename(mep.police_page(a))
        with open(os.path.join(mep.POLICES_PAGES, nom), "w", encoding="utf-8") as s:
            s.write(f"/* {a} */\n{feuille}")
        voulus.add(nom)
        print(nom, feuille.count("@font-face"), "faces", a[:90])
    for f in os.listdir(mep.POLICES_PAGES):      # ce qu'aucun gabarit ne demande plus
        if f not in voulus:
            os.remove(os.path.join(mep.POLICES_PAGES, f))
    print(sum(os.path.getsize(os.path.join(mep.POLICES_PAGES, f)) for f in voulus) // 1024, "Ko")


if __name__ == "__main__":
    main(sys.argv[1])
