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
            "mep-a>a{display:flex;align-items:center;justify-content:center;text-decoration:none!important;color:inherit!important;font:inherit}"
            'mep-a[data-type="texte"] a{color:inherit;text-decoration:underline}'
            'mep-a[data-type="texte"] ul{list-style:disc;margin:.3em 0;padding-left:1.3em}mep-a[data-type="texte"] ol{list-style:decimal;margin:.3em 0;padding-left:1.5em}'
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
    data = {"textes": {}, "attrs": {}, "ajouts": [], "anim": []}
    for o in outs:
        data["textes"].update(o.get("textes", {}))
        data["attrs"].update(o.get("attrs", {}))
        data["ajouts"] += o.get("ajouts", [])
        data["anim"] += o.get("anim", [])
        if o.get("ordre"):
            data.setdefault("ordre", {}).update(o["ordre"])
    attente = media = ""
    if data.get("ordre"):
        # L'ordre des sections a été changé : c'est le script de la page qui les déplace, et les réglages sont notés dans cet ordre-là.
        # La page ne se montre donc qu'une fois remise en ordre ; sans JavaScript, elle s'affiche telle que le gabarit l'a faite.
        media = ' media="not all"'
        attente = ('<script>document.documentElement.classList.add("mep-ordre");document.getElementById("mep-css").media="all"</script>'
                   "<style>html.mep-ordre body{visibility:hidden;animation:mep-vu 0s 2s forwards}@keyframes mep-vu{to{visibility:visible}}</style>")
    if any(a.get("e") for a in data["anim"]):
        # Des objets qui apparaissent en arrivant à l'écran : ils attendent dans leur état de départ dès le premier affichage.
        # Sans JavaScript ils sont simplement là ; si le script de la page ne démarre pas, ils se montrent au bout de 4 secondes.
        attente += ('<script>document.documentElement.classList.add("mep-anim");'
                    'setTimeout(function(){if(!window.__mepAnim)document.documentElement.classList.remove("mep-anim")},4000)</script>')
    js = open(os.path.join(HERE, "editeur", "applique.js"), encoding="utf-8").read()
    if data["anim"] or any('class="mepw' in a.get("html", "") for a in data["ajouts"]):
        # Des éléments qui vivent (diaporama, menu, onglets, formulaire…) ou des animations : leur script vient avant, applique.js l'appelle.
        js = open(os.path.join(HERE, "editeur", "vivant.js"), encoding="utf-8").read() + js
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    html = html.replace("</head>", f'<style id="mep-css"{media}>{css}</style>{attente}</head>', 1)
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
        "videos": sorted(os.listdir(os.path.join(HERE, "videos"))) if os.path.isdir(os.path.join(HERE, "videos")) else [],
        "fichiers": sorted(os.listdir(os.path.join(HERE, "fichiers"))) if os.path.isdir(os.path.join(HERE, "fichiers")) else [],
    }
    # Chaque fichier de l'éditeur porte son empreinte dans son adresse : après une mise à jour,
    # l'appli ne mélange jamais une nouvelle page avec d'anciens scripts gardés en mémoire.
    import hashlib, re
    page = os.path.join(dest, "index.html")
    html = open(page, encoding="utf-8").read()
    def empreinte(m):
        f = os.path.join(dest, m.group(2))
        if not os.path.isfile(f):
            return m.group(0)
        return f'{m.group(1)}="{m.group(2)}?v={hashlib.sha1(open(f, "rb").read()).hexdigest()[:10]}"'
    open(page, "w", encoding="utf-8").write(re.sub(r'(src|href)="([\w.-]+\.(?:js|css))"', empreinte, html))
    json.dump(site, open(os.path.join(dest, "site.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump({"pages": charge()}, open(os.path.join(dest, "mise-en-page.json"), "w", encoding="utf-8"), ensure_ascii=False)
