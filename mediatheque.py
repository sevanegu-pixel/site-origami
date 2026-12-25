# -*- coding: utf-8 -*-
"""Ce que l'explorateur de fichiers de l'éditeur (editeur/explorateur.js) sait des médias du site.

Les photos, vidéos et documents vivent à plat dans photos/, videos/ et fichiers/ : leur adresse ne change jamais.
Leur rangement (dossiers, noms, mots-clés, crédits, corbeille) est à part, dans mediatheque.json, écrit par l'éditeur :
    { "dossiers": { id: { "nom", "dans" } }, "fiches": { "photos/nom.jpg": { "nom", "dossier", "mots", "alt", "credit", … } } }
Une photo gardée en plusieurs largeurs (nom-500.webp, nom-900.webp, nom-1800.webp) est un seul média : « photos/nom.webp ».

ecrit() dépose à côté de l'éditeur un fichier medias.json : ce rangement, et pour chaque média son poids (o), les pages de
l'aperçu qui s'en servent (u) et un nom lisible tiré de ces pages (n : la description de la photo, le texte du lien d'un document).
"""
import collections, html, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
FICHIER = os.path.join(HERE, "mediatheque.json")
DOSSIERS = ("photos", "videos", "fichiers")
LARGEURS = re.compile(r"-(?:500|900|1800)(\.(?:webp|jpe?g|png))$")
CHEMIN = re.compile(r"\b(photos|videos|fichiers)/([\w.~-]+\.\w+)")


def charge():
    try:
        d = json.load(open(FICHIER, encoding="utf-8"))
    except (OSError, ValueError):
        d = {}
    return {"dossiers": d.get("dossiers") or {}, "fiches": d.get("fiches") or {}}


def media(dossier, nom):
    """Le média auquel appartient un fichier : les trois largeurs d'une photo n'en font qu'un."""
    return dossier + "/" + (LARGEURS.sub(r"\1", nom) if dossier == "photos" else nom)


def _texte(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]*>", " ", s or ""))).strip()


def ecrit(dest, out, versions):
    fiches, noms, pages = {}, collections.defaultdict(collections.Counter), {}
    for d in DOSSIERS:
        base = os.path.join(HERE, d)
        for n in sorted(os.listdir(base)) if os.path.isdir(base) else []:
            f = fiches.setdefault(media(d, n), {"o": 0, "u": set()})
            f["o"] = max(f["o"], os.path.getsize(os.path.join(base, n)))
    for v, _ in versions:
        for p in sorted(os.listdir(os.path.join(out, v))):
            if not p.endswith((".html", ".css")) or p.startswith("_"):
                continue
            s = open(os.path.join(out, v, p), encoding="utf-8").read()
            ici = f"{v}/{p}"
            t = re.search(r"<title>(.*?)</title>", s, re.S) if p.endswith(".html") else None
            if t:
                pages[ici] = "Accueil" if p == "index.html" else re.split(r"\s+[·|–—]\s+", _texte(t.group(1)))[0]      # comme dans l'éditeur
            for m in CHEMIN.finditer(s):
                k = media(*m.groups())
                if k in fiches:
                    fiches[k]["u"].add(ici)
            for img in re.findall(r"<img\b[^>]*>", s):      # la description d'une photo lui sert de nom
                a, m = re.search(r'\balt="([^"]*)"', img), CHEMIN.search(img)
                if a and m and _texte(a.group(1)):
                    noms[media(*m.groups())][_texte(a.group(1))] += 1
            for m, dans in re.findall(r'<a\b[^>]*\bhref="[^"]*?((?:photos|videos|fichiers)/[\w.~-]+\.\w+)"[^>]*>(.*?)</a>', s, re.S):      # le texte d'un lien, au document qu'il ouvre
                if _texte(dans) and pages.get(ici):
                    noms[media(*m.split("/", 1))][f"{_texte(dans)[:60]} · {pages[ici]}"] += 1
    for k, f in fiches.items():
        f["u"] = sorted(f["u"])
        if noms[k]:
            f["n"] = max(noms[k].items(), key=lambda x: (x[1], len(x[0])))[0]
    json.dump({"rangement": charge(), "medias": fiches, "pages": pages}, open(os.path.join(dest, "medias.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
