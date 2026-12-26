# -*- coding: utf-8 -*-
"""Refait le dossier editeur/polices/ : python3 -I editeur/polices/fabrique.py [noms à ajouter…]

Les polices proposées par l'éditeur (fenêtre « Polices »), toutes libres de droit, prises dans les paquets npm de Fontsource
(@fontsource-variable/<nom>, sinon @fontsource/<nom>), eux-mêmes tirés de Google Fonts. Elles sont gardées ici, avec le logiciel,
pour que n'importe quel site s'en serve hors connexion, sans rien demander à Google.

catalogue.json : [{ n : le nom, s : son dossier, f : sa famille, w : ses graisses (« 100-900 » si elle les a toutes), i : 1 si elle a
des italiques }]. <dossier>/ : police.css (les @font-face), les fichiers .woff2, LICENCE.txt.
Sans nom en plus, refait celles du catalogue. À lancer à la main ; la fabrication du site (mep.py) ne fait que copier celles dont
le site se sert."""
import io, json, os, re, shutil, sys, tarfile, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

ICI = os.path.dirname(os.path.abspath(__file__))
NPM = "https://registry.npmjs.org/"
GRAISSES = ("300", "400", "500", "600", "700", "900")      # d'une police à fichiers séparés : au-delà, le poids monte pour presque rien
FAMILLES = {"display": "titre", "sans-serif": "sans", "serif": "serif", "handwriting": "main", "monospace": "machine"}


def lit(adresse):
    for essai in range(4):
        try:
            return urllib.request.urlopen(adresse, timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
        except OSError:
            pass
    raise SystemExit("ne répond pas : " + adresse)


def paquet(nom):
    d = lit(NPM + nom.replace("/", "%2f") + "/latest")
    return tarfile.open(fileobj=io.BytesIO(lit(json.loads(d)["dist"]["tarball"]))) if d else None


def police(nom, infos):
    s = re.sub(r"\s+", "-", nom.lower())
    i = infos.get(s)
    if not i:
        return None
    for var in (True, False):
        t = paquet(("@fontsource-variable/" if var else "@fontsource/") + s)
        if not t:
            continue
        motif = re.compile(re.escape(s) + r"-(latin(?:-ext)?)-(wght|\d00)-(normal|italic)\.woff2")
        fichiers, licence = {}, b""
        for m in t.getmembers():
            base = m.name.split("/")[-1]
            r = motif.fullmatch(base)
            if base == "LICENSE":
                licence = t.extractfile(m).read()
            elif r and (r.group(2) in GRAISSES or r.group(2) == "wght"):
                fichiers[r.groups()] = t.extractfile(m).read()
        if not var and not fichiers:      # une police qui n'existe que dans une graisse rare
            for m in t.getmembers():
                r = motif.fullmatch(m.name.split("/")[-1])
                if r:
                    fichiers[r.groups()] = t.extractfile(m).read()
        if var:
            fichiers = {k: v for k, v in fichiers.items() if k[1] == "wght"}
        if not fichiers:
            continue
        axe = next((a["wght"] for a in [infos["_axes"].get(s, {}).get("axes", {})] if "wght" in a), None) if var else None
        if var and not axe:
            continue
        dossier = os.path.join(ICI, s)
        shutil.rmtree(dossier, ignore_errors=True)
        os.makedirs(dossier)
        css = ""
        for (sous, g, style), corps in sorted(fichiers.items(), key=lambda x: (x[0][2] == "italic", x[0][1], x[0][0] == "latin")):
            f = f"{sous}{'' if var else '-' + g}{'i' if style == 'italic' else ''}.woff2"
            open(os.path.join(dossier, f), "wb").write(corps)
            css += (f'@font-face{{font-family:"{nom}";font-style:{style};font-weight:{axe["min"] + " " + axe["max"] if var else g};font-display:swap;'
                    f'src:url({f}) format("woff2");unicode-range:{i["unicodeRange"].get(sous) or infos["poppins"]["unicodeRange"][sous]}}}\n')
        open(os.path.join(dossier, "police.css"), "w").write(css)
        open(os.path.join(dossier, "LICENCE.txt"), "wb").write(licence)
        ws = f'{axe["min"]}-{axe["max"]}' if var else " ".join(sorted({k[1] for k in fichiers}))
        r = {"n": nom, "s": s, "f": FAMILLES[i["category"]], "w": ws}
        if any(k[2] == "italic" for k in fichiers):
            r["i"] = 1
        return r
    return None


if __name__ == "__main__":
    cat = os.path.join(ICI, "catalogue.json")
    noms = {x["n"] for x in json.load(open(cat, encoding="utf-8"))} if os.path.exists(cat) else set()
    noms |= set(sys.argv[1:])
    t = paquet("google-font-metadata")
    donnees = {m.name.split("/")[-1]: m for m in t.getmembers()}
    infos = json.load(t.extractfile(donnees["google-fonts-v2.json"]))
    infos["_axes"] = json.load(t.extractfile(donnees["variable.json"]))
    with ThreadPoolExecutor(12) as e:
        faites = list(e.map(lambda n: (n, police(n, infos)), sorted(noms)))
    ratees = [n for n, r in faites if not r]
    l = sorted((r for _, r in faites if r), key=lambda x: x["n"].lower())
    open(cat, "w", encoding="utf-8").write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in l) + "\n]\n")
    print(len(l), "polices", ("; introuvables : " + ", ".join(ratees)) if ratees else "")
