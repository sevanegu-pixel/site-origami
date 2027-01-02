# -*- coding: utf-8 -*-
"""Fabrique toutes les versions du site de la Cie Origami, chacune dans son dossier.

    python3 build.py public _site          -> le vrai site (version PUBLIC), à la racine
    python3 build.py apercu _site/apercu   -> toutes les versions + un sélecteur sur chaque page

Chaque version a son générateur dans versions/<nom>/ (build.py + style.css).
Les textes et données sont communs : content.py.
Pour ajouter une version : copier un dossier de versions/, puis l'ajouter à VERSIONS.
Pour en supprimer une : retirer sa ligne de VERSIONS et son dossier.
"""
import importlib.util, os, shutil, sys, tempfile

from content import SITE, REDIRECTS, SHOWS
import medias
import mep
import teintes
mep.ADRESSE, mep.MAIL = SITE["url"], SITE["email"]    # pour l'image de partage des pages réglées dans l'éditeur ; l'adresse de contact que les gabarits écrivent

# (dossier, nom affiché)
VERSIONS = [
    ("bancal", "Bancal · oct. 2026"),
    ("street", "Street · oct. 2026"),
    ("artcontemporain", "Art contemporain · oct. 2026"),
    ("engrenages", "Engrenages au crayon · oct. 2026"),
    ("croquis", "Croquis de cirque · oct. 2026"),
    ("pliage", "Surprise · Pliage"),
    ("funambule", "Surprise · Funambule"),
    ("psyche", "Surprise · Psyché"),
    ("wix", "Copie du Wix · oct. 2026"),
    ("wixengrenages", "Engrenages · typos du Wix · oct. 2026"),
    ("wixtyposengrenages", "Copie du Wix · typos Engrenages · oct. 2026"),
    ("wixmono", "Copie du Wix · noir et blanc au trait · oct. 2026"),
    ("vierge", "Site vierge · à composer dans l'appli"),
]
PUBLIC = "wix"  # la version qui sert de vrai site
# False : le vrai site est caché de Google (pas de plan du site, « noindex » sur chaque page).
# Passé à True le 1er janvier 2027, quand compagnieorigami.com a été branché.
REFERENCE = True
ADRESSE_PROVISOIRE = "https://cie-origami.com"  # sert aux images de partage tant que REFERENCE = False

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, "dist")

BAR_CSS = """<style>
.vbar{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;align-items:center;gap:8px;
 background:#9781ff;color:#0b0a10;font:400 13px/1.2 "IBM Plex Mono",ui-monospace,Menlo,monospace;padding:6px 8px 6px 12px;
 border-radius:4px;transform:rotate(-1.5deg);box-shadow:0 6px 18px rgba(0,0,0,.45)}
.vbar label{white-space:nowrap}
.vbar select{font:inherit;background:#0b0a10;color:#fff;border:0;border-radius:3px;padding:4px 6px;cursor:pointer}
.vbar button{all:unset;cursor:pointer;padding:0 4px;font-size:15px}
.vbar.min label,.vbar.min select{display:none}
@media print{.vbar{display:none}}
</style>"""

BAR_JS = """<script>
(function(){var b=document.querySelector(".vbar"),s=b.querySelector("select"),t=b.querySelector("button");
 s.addEventListener("change",function(){var page=location.pathname.split("/").pop()||"index.html";location.href="../"+s.value+"/"+page;});
 try{if(localStorage.getItem("vbar-min"))b.classList.add("min")}catch(e){}
 t.addEventListener("click",function(){b.classList.toggle("min");try{b.classList.contains("min")?localStorage.setItem("vbar-min","1"):localStorage.removeItem("vbar-min")}catch(e){}});
})();
</script>"""


def bar(current):
    opts = "".join(f'<option value="{v}"{" selected" if v == current else ""}>{label}</option>' for v, label in VERSIONS)
    return (f'{BAR_CSS}<div class="vbar"><label for="vbar-s">Version</label><select id="vbar-s">{opts}</select>'
            f'<button type="button" aria-label="Réduire ou ouvrir le choix de version" title="Réduire">◐</button></div>{BAR_JS}')


def build_version(name, brutes):
    path = os.path.join(HERE, "versions", name, "build.py")
    spec = importlib.util.spec_from_file_location(f"version_{name}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.DIST = os.path.join(DIST, name)
    mod.build()
    teintes.passe(mod.DIST)      # ses couleurs et ses polices, à changer d'un seul endroit dans l'appli (fenêtre « Couleurs du site »)
    mep.garde_brutes(mod.DIST, os.path.join(brutes, name))    # les pages telles que le gabarit les fait, pour l'appli Mac
    mep.cree_pages(mod.DIST, name)    # les pages créées dans l'éditeur, et ses deux pages de départ
    mep.pose_dossier(mod.DIST, name)  # la mise en page faite dans l'éditeur
    for f in os.listdir(mod.DIST):
        if f.endswith(".html"):
            p = os.path.join(mod.DIST, f)
            s = open(p, encoding="utf-8").read()
            s = s.replace("</body>", bar(name) + "</body>", 1)
            open(p, "w", encoding="utf-8").write(s)
    # fichiers propres à la racine du site : gérés plus bas
    for f in ("_redirects", "sitemap.xml", "robots.txt"):
        fp = os.path.join(mod.DIST, f)
        if os.path.exists(fp):
            os.remove(fp)


NOINDEX, MEDIAS = mep.INVISIBLE, mep.MEDIAS
# Ce que ce site a de particulier quand il devient le vrai site (mep.a_la_racine). L'appli Mac s'en sert aussi, pour le refabriquer sans connexion (site.json).
FABRIQUE = {"nom": SITE["name"], "mail": SITE["email"], "envoi": SITE.get("envoi", ""), "adresse": SITE["url"], "provisoire": "" if REFERENCE else ADRESSE_PROVISOIRE, "anciennes": REDIRECTS, "court": True,
            "domaines": ["compagnieorigami.com", "cie-origami.com", "sevanegu-pixel.github.io"],
            # ce que content.py sait des spectacles : la fenêtre « Agenda » de l'éditeur peut en reprendre les dates, et c'est alors elle qui les tient (dates_agenda)
            "spectacles": [{"slug": s["slug"], "t": s["title"], "cat": s["genre"], "duree": s["duration"], "age": s["public"], "txt": s["teaser"], "img": medias.photo(s["card"], 1800),
                            "dates": [list(d) for d in s["dates"]]} for s in SHOWS]}


def dates_agenda():
    """Une fois les dates du site reprises dans l'agenda de l'éditeur, c'est lui qui les donne à toutes les versions, à la place de content.py
    (elles lisent toutes les mêmes listes)."""
    d = mep.dates_gabarit(mep.charge())
    if d is not None:
        for s in SHOWS:
            s["dates"][:] = d.get(s["slug"], [])


dates_agenda()


def edit(folder, fn):
    for f in os.listdir(folder):
        if f.endswith((".html", ".css")):
            p = os.path.join(folder, f)
            s = open(p, encoding="utf-8").read()
            open(p, "w", encoding="utf-8").write(fn(s, f))


def copy_medias(out):
    for d in MEDIAS:
        shutil.copytree(os.path.join(HERE, d), os.path.join(out, d))


def ecrit_agenda(out, r):
    """agenda.ics : les dates de l'agenda de l'éditeur, pour qui s'y abonne ; resa.json : celles qui se réservent sur le site, pour le script Google."""
    for nom, texte in (("agenda.ics", mep.fichier_agenda(mep.charge(), r)), ("resa.json", mep.fichier_resa(mep.charge(), r))):
        if texte:
            with open(os.path.join(out, nom), "w", encoding="utf-8", newline="") as f:
                f.write(texte)


def build_apercu(out):
    """Toutes les versions, avec le sélecteur, cachées des moteurs de recherche."""
    global DIST
    DIST = out
    os.makedirs(out)
    rs = mep.reglages_site(mep.charge(), FABRIQUE)
    formulaires = mep.formulaires(rs["mail"], rs.get("envoi", ""))
    with open(os.path.join(out, "formulaires.json"), "w", encoding="utf-8") as f:
        f.write(mep.adresses_formulaires(mep.charge(), rs))
    mep.ecrit_fichiers(out, mep.mails_du_site(mep.charge(), SITE["url"] + "/apercu/"))      # les mails automatiques, avec les images de l'aperçu
    ecrit_agenda(out, rs)
    with tempfile.TemporaryDirectory() as brutes:
        dossiers = []
        for name, _ in VERSIONS:
            build_version(name, brutes)

            def fix(s, f):
                if f.endswith(".html"):      # l'ouverture se joue une fois par visite et par version
                    s = s.replace("<head>", "<head>" + NOINDEX, 1).replace("</body>", formulaires + "</body>", 1).replace('"origami-vu"', f'"origami-vu-{name}"')
                return s
            for d in (os.path.join(out, name), os.path.join(brutes, name)):
                edit(d, fix)
                dossiers.append(d)
            edit(os.path.join(out, name), lambda s, f: mep.reservations(s, f, rs) if f.endswith(".html") and not f.startswith("_") else s)
        copy_medias(out)
        mep.polices_ici(dossiers)
        mep.copie_polices(out, [os.path.join(out, v) for v, _ in VERSIONS])
        mep.copie_composants(out, [os.path.join(out, v) for v, _ in VERSIONS])
        mep.copie_editeur(out, VERSIONS, PUBLIC, FABRIQUE)
        shutil.copytree(brutes, os.path.join(out, "editeur", "brut"))
    with open(os.path.join(out, "index.html"), "w", encoding="utf-8") as f:
        f.write(f'<!doctype html><html lang="fr"><head><meta charset="utf-8">{NOINDEX}<title>Aperçu · Compagnie Origami</title><meta http-equiv="refresh" content="0; url={PUBLIC}/"></head><body><a href="{PUBLIC}/">Aperçu</a></body></html>')
    mep.modele_neuf(out, lambda s: s.replace(formulaires, ""))
    mep.modeles_sites(out)
    mep.inventaire(out, SITE["name"])      # en dernier : la liste de tout ce qui précède


def build_public(out, base="/"):
    """Le vrai site : la version PUBLIC seule, à la racine, sans sélecteur."""
    path = os.path.join(HERE, "versions", PUBLIC, "build.py")
    spec = importlib.util.spec_from_file_location("version_public", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.DIST = out
    mod.build()
    teintes.passe(out)
    os.remove(os.path.join(out, "_redirects"))
    mep.cree_pages(out, PUBLIC, coques=False)
    mep.pose_dossier(out, PUBLIC)
    mep.retire_pages(out, PUBLIC)
    r = mep.renvois(out, mep.reglages_site(mep.charge(), FABRIQUE))
    edit(out, lambda s, f: mep.a_la_racine(s, f, r, base))
    with open(os.path.join(out, "formulaires.json"), "w", encoding="utf-8") as f:
        f.write(mep.adresses_formulaires(mep.charge(), r))
    mep.ecrit_fichiers(out, mep.mails_du_site(mep.charge(), SITE["url"]))
    ecrit_agenda(out, r)
    if not REFERENCE:
        os.remove(os.path.join(out, "sitemap.xml"))
        with open(os.path.join(out, "robots.txt"), "w") as f:
            f.write("User-agent: *\nAllow: /\n")  # Google doit pouvoir lire le « noindex » des pages
    copy_medias(out)
    mep.copie_polices(out, [out])
    mep.copie_composants(out, [out])


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("public", "apercu"):
        sys.exit("python3 build.py public|apercu DOSSIER [adresse de base]")
    if os.path.exists(sys.argv[2]):
        shutil.rmtree(sys.argv[2])
    if sys.argv[1] == "public":
        build_public(sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else "").rstrip("/") + "/")
    else:
        build_apercu(sys.argv[2])
