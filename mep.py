# -*- coding: utf-8 -*-
"""Pose sur les pages la mise en page faite dans l'éditeur (dossier editeur/).

L'éditeur enregistre tout dans mise-en-page.json : pour chaque page d'une version, les réglages
(« el », « aj ») et leur traduction prête à poser (« out » : CSS, textes, images, ajouts).
La clé « <version>/* » vaut pour toutes les pages de la version (menu, pied de page…).
Les ajouts (textes, boutons, images, bandes, lignes) sont des balises <mep-a>, posées par
editeur/applique.js soit dans leur section, soit dans un calque <mep-c> par-dessus la page.
Les éléments sont repérés par leur place dans la page : si un gabarit change, les réglages
qui ne retrouvent plus leur élément sont listés dans l'éditeur (« Réglages perdus »).
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
FICHIER = os.path.join(HERE, "mise-en-page.json")
BASE_CSS = ("mep-a{position:absolute;left:0;top:0;display:block;box-sizing:border-box;z-index:5;visibility:hidden}"
            "mep-a>*{display:block;width:100%;height:100%;box-sizing:border-box}"
            "mep-a svg{overflow:visible}mep-a img{object-fit:cover}"
            "mep-a a{display:flex;align-items:center;justify-content:center;text-decoration:none!important;color:inherit!important;font:inherit}"
            'mep-a[data-type="forme"],mep-a[data-type="ligne"]{pointer-events:none}'
            "mep-c{position:absolute;left:0;top:0;width:100%;height:0;display:block;overflow-x:clip}")


def charge():
    if not os.path.exists(FICHIER):
        return {}
    return json.load(open(FICHIER, encoding="utf-8")).get("pages", {})


def pose(html, version, page, pages=None):
    """Rend la page avec sa mise en page (ou telle quelle s'il n'y en a pas)."""
    pages = charge() if pages is None else pages
    outs = [p["out"] for p in (pages.get(f"{version}/*"), pages.get(f"{version}/{page}")) if p and p.get("out")]
    if not outs:
        return html
    css = BASE_CSS + "".join(o.get("css", "") for o in outs)
    data = {"textes": {}, "attrs": {}, "ajouts": []}
    for o in outs:
        data["textes"].update(o.get("textes", {}))
        data["attrs"].update(o.get("attrs", {}))
        data["ajouts"] += o.get("ajouts", [])
    js = open(os.path.join(HERE, "editeur", "applique.js"), encoding="utf-8").read()
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    html = html.replace("</head>", f'<style id="mep-css">{css}</style></head>', 1)
    return html.replace("</body>", f'<script id="mep-data" type="application/json">{blob}</script><script>{js}</script></body>', 1)


def pose_dossier(dossier, version, pages=None):
    pages = charge() if pages is None else pages
    for f in os.listdir(dossier):
        if f.endswith(".html"):
            p = os.path.join(dossier, f)
            s = open(p, encoding="utf-8").read()
            open(p, "w", encoding="utf-8").write(pose(s, version, f, pages))


def copie_editeur(out, versions, public, depot="sevanegu-pixel/site-origami", branche="main"):
    """L'éditeur, servi à côté de l'aperçu (même adresse, pour qu'il puisse toucher aux pages)."""
    import shutil
    dest = os.path.join(out, "editeur")
    shutil.copytree(os.path.join(HERE, "editeur"), dest)
    site = {
        "depot": depot, "branche": branche, "public": public, "css": BASE_CSS,
        "versions": [{"nom": v, "titre": t, "pages": sorted(f for f in os.listdir(os.path.join(out, v)) if f.endswith(".html"))} for v, t in versions],
        "photos": sorted(os.listdir(os.path.join(HERE, "photos"))),
    }
    json.dump(site, open(os.path.join(dest, "site.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump({"pages": charge()}, open(os.path.join(dest, "mise-en-page.json"), "w", encoding="utf-8"), ensure_ascii=False)
