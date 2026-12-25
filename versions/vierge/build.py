# -*- coding: utf-8 -*-
"""Version « vierge » : un site à composer entièrement dans l'éditeur (Origami Atelier).

Elle ne fabrique qu'une page d'accueil vide. Les sections, les objets et les autres pages sont créés dans l'éditeur,
rangés dans mise-en-page.json et posés par mep.py (les pages par mep.cree_pages, leur contenu par mep.pose).
"""
import os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, ROOT)
import mep
from content import SITE, REDIRECTS
DIST = os.path.join(HERE, "dist")


def page(titre, desc=""):
    return mep.regle_page(mep.coque(DIST), [{"titre": titre, "desc": desc}])


def build():
    if os.path.exists(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)
    shutil.copy(os.path.join(ROOT, "logo.svg"), DIST)
    with open(os.path.join(DIST, "favicon.svg"), "w", encoding="utf-8") as f:      # l'icône d'onglet du site, la même que dans les autres versions
        f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="6" fill="#281467"/><path d="M20 5C21 14 26 19 35 20C26 21 21 26 20 35C19 26 14 21 5 20C14 19 19 14 20 5Z" fill="#fff"/></svg>')
    with open(os.path.join(DIST, "index.html"), "w", encoding="utf-8") as f:
        f.write(page("Compagnie Origami | Cirque", SITE.get("description", "")))
    with open(os.path.join(DIST, "404.html"), "w", encoding="utf-8") as f:
        f.write(page("Page introuvable").replace('<main id="mep-page"></main>',
                '<main id="mep-page"><p style="margin:0;padding:22vh 24px;text-align:center">Cette page n\'existe pas. <a href="index.html">Retour à l\'accueil</a></p></main>', 1))
    # les fichiers que la fabrication du vrai site attend de chaque version
    with open(os.path.join(DIST, "_redirects"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{a}  {b}  301" for a, b in REDIRECTS.items()) + "\n")
    with open(os.path.join(DIST, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{SITE["url"]}/</loc></url></urlset>')
    with open(os.path.join(DIST, "robots.txt"), "w", encoding="utf-8") as f:
        f.write(f"User-agent: *\nAllow: /\nSitemap: {SITE['url']}/sitemap.xml\n")


if __name__ == "__main__":
    build()
