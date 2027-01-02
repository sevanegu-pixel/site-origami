# -*- coding: utf-8 -*-
"""Le vrai site, refabriqué sur l'ordinateur, sans connexion : le travail de build_public (build.py) avec le même mep.py, à partir des pages brutes
que garde l'appli Mac (mep.garde_brutes). Dans l'appli, c'est Pyodide (Python pour navigateur) qui l'exécute, dans un fil à part : voir ouvrier.mjs."""
import json, os, re, shutil

import mep

ICI = os.path.dirname(os.path.abspath(__file__))
FORMULAIRES = re.compile(r"<script data-formulaires[^>]*>.*?</script>", re.S)


def nettoie(s, version):
    """Une page brute sans ce que l'aperçu y ajoute (build_apercu) : cachée de Google, ouverture à elle, script des formulaires."""
    return FORMULAIRES.sub("", s.replace("<head>" + mep.INVISIBLE, "<head>", 1)).replace(f'"origami-vu-{version}"', '"origami-vu"')


def refait(dossier, version, pages, r, ici=False):
    """Change sur place les pages brutes et les feuilles de style d'une version en celles du vrai site ; rend les polices et les composants libres
    dont elles se servent (les uns et les autres viennent du logiciel : c'est l'éditeur qui les copie, voir fabrique.js).
    pages : celles de mise-en-page.json. r : ce que ce site a de particulier (site.json, « fabrique » ; voir mep.reglages_site).
    ici : pour les voir dans le navigateur. Leurs liens vers le site en ligne mènent alors à cette copie, et elles disent d'où elles viennent.
    Sinon (exportation), s'y ajoutent les fichiers qu'attend un hébergeur (mep.annexes)."""
    mep.MAIL = r.get("mail") or ""
    r = mep.reglages_site(pages, r)
    mep.ADRESSE = r.get("adresse") or ""

    def change(geste):
        for f in sorted(os.listdir(dossier)):
            if f.endswith((".html", ".css")):
                p = os.path.join(dossier, f)
                with open(p, encoding="utf-8") as e:
                    s = e.read()
                with open(p, "w", encoding="utf-8") as e:
                    e.write(geste(s, f))
    for f in (mep.VIERGE, mep.GABARIT):      # les pages de départ de l'éditeur ne sont pas du site
        if os.path.exists(os.path.join(dossier, f)):
            os.remove(os.path.join(dossier, f))
    change(lambda s, f: nettoie(s, version) if f.endswith(".html") else s)
    mep.cree_pages(dossier, version, pages, coques=False)
    mep.pose_dossier(dossier, version, pages)
    mep.retire_pages(dossier, version, pages)
    r = mep.renvois(dossier, r)
    polices, composants = set(), set()
    with open(os.path.join(ICI, "ici.js"), encoding="utf-8") as e:
        copie = "<script>" + e.read().replace("[/* domaines */]", json.dumps(r.get("domaines") or [])) + "</script>"

    def finit(s, f):
        s = mep.a_la_racine(s, f, r).replace("../editeur/polices/", "polices/")      # les polices des gabarits viennent du logiciel (mep.polices_ici)
        polices.update(re.findall(r'href="polices/([a-z0-9/-]+\.css)"', s))
        composants.update(mep.composants_de(s))
        return s.replace("<head>", "<head>" + copie, 1) if ici and f.endswith(".html") else s
    change(finit)
    a_cote = {} if ici else mep.annexes(dossier, version, pages, r)
    mep.ecrit_fichiers(dossier, a_cote)
    for f, texte in a_cote.items():
        if f.startswith("mails/"):
            polices.update(d + "/police.css" for d in mep.POLICE_MAIL.findall(json.loads(texte)["html"]))
    return sorted(polices), sorted(composants)


def repond(demande):
    """Ce que l'éditeur demande, et ce qu'il reçoit : du JSON { version, pages, reglages, ici, fichiers: { nom: texte } } → { fichiers, polices, composants }."""
    d = json.loads(demande)
    dossier = os.path.join(ICI, "site")
    shutil.rmtree(dossier, ignore_errors=True)
    os.makedirs(dossier)
    for nom, texte in d["fichiers"].items():
        if re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.-]*\.(html|css)", nom):
            with open(os.path.join(dossier, nom), "w", encoding="utf-8") as e:
                e.write(texte)
    polices, composants = refait(dossier, d["version"], d["pages"], d.get("reglages") or {}, bool(d.get("ici")))
    rend = {}
    for d_, _, fichiers in sorted(os.walk(dossier)):
        for f in sorted(fichiers):
            p = os.path.join(d_, f)
            with open(p, encoding="utf-8") as e:
                rend[os.path.relpath(p, dossier).replace(os.sep, "/")] = e.read()
    return json.dumps({"fichiers": rend, "polices": polices, "composants": composants}, ensure_ascii=False)
