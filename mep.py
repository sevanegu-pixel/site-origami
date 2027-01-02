# -*- coding: utf-8 -*-
"""Pose sur les pages la mise en page faite dans l'éditeur (dossier editeur/).

L'éditeur enregistre tout dans mise-en-page.json : pour chaque page d'une version, les réglages
(« el », « aj ») et leur traduction prête à poser (« out » : CSS, textes, images, ajouts).
La clé « <version>/* » vaut pour toutes les pages de la version (menu, pied de page…).
Les ajouts (textes, boutons, images, bandes, lignes) sont des balises <mep-a>, posées par
editeur/applique.js soit dans leur section, soit dans un calque <mep-c> par-dessus la page.
Les éléments sont repérés par leur place dans la page : si un gabarit change, les réglages
qui ne retrouvent plus leur élément sont listés dans l'éditeur (« Réglages perdus »).

Créer un site depuis zéro : l'éditeur ajoute des sections (<mep-s>) et des pages. Une page créée dans l'éditeur
porte « page » : { cree, nom, titre, desc, image, cache } dans son entrée ; cree_pages() écrit son fichier, soit vierge
(COQUE), soit avec l'en-tête et le pied de page de sa version (la page d'accueil de la version, vidée de son contenu).
Une page du gabarit peut porter la même fiche, sans « cree » ni « nom » ; regle_page() pose le tout dans l'en-tête de la page.
Sur une page vierge, les sections ajoutées et leurs objets sont écrits dans le fichier (ecrit_sections) :
la page se lit sans script. Ailleurs, c'est editeur/applique.js qui les pose au chargement.
Une fenêtre surgissante est une section ajoutée marquée « fen » : sa boîte <mep-s> vit dans un voile <mep-f>, posé par
editeur/applique.js et ouvert par editeur/vivant.js (elle n'existe donc qu'avec JavaScript).

Le plan du site (fenêtre « Pages » de l'éditeur) : l'ordre des pages, les sous-pages, celles qu'on cache du menu. Tant qu'il n'a pas
changé, les menus restent ceux du gabarit (menu_version() les lit pour l'éditeur). Dès qu'il change, l'entrée « <version>/* » porte
« out.menu » et editeur/applique.js (mepMenu) range les menus de chaque page au chargement ; sans JavaScript, ils restent ceux du gabarit.
Une page du gabarit supprimée dans l'éditeur porte « retiree » dans sa fiche : son fichier reste dans l'aperçu (on peut la rétablir),
il est ôté du vrai site (retire_pages).
"""
import datetime, html as _html, json, os, re
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
FICHIER = os.path.join(HERE, "mise-en-page.json")
ADRESSE = ""        # l'adresse du site (https://…), donnée par build.py : pour l'image de partage d'une page
MAIL = ""           # l'adresse de contact que les gabarits écrivent dans leurs pages, donnée par build.py : « Réglages du site » peut en mettre une autre
CLE_SITE = "*/*"    # l'entrée des réglages du site, communs à toutes ses versions : pages["*/*"].page.site (editeur/reglages-site.js)
CLE_AGENDA = "*/agenda"    # celle de l'agenda : pages["*/agenda"].page.agenda (editeur/agenda.js dit sa forme)
BASE_CSS = ("mep-a{position:absolute;left:0;top:0;display:block;box-sizing:border-box;z-index:5;visibility:hidden}"
            "mep-a>*{display:block;width:100%;height:100%;box-sizing:border-box}"
            "mep-a>mep-a{width:auto;height:auto;visibility:inherit;pointer-events:auto}"      # un objet dans une boîte conteneur
            'mep-a[data-type="boite"]{overflow:hidden}'
            "mep-a>a.mepb-lien{position:absolute;left:0;top:0;z-index:0}mep-a>a.mepb-lien~mep-a{pointer-events:none}"      # le lien de toute la boîte passe derrière ses objets, qui laissent venir le clic jusqu'à lui, sauf ce qui se clique
            "mep-a>a.mepb-lien~mep-a :is(a,button,input,textarea,select,label,summary,video,audio,iframe){pointer-events:auto}"
            "mep-a svg{overflow:visible}mep-a img{object-fit:cover}"
            "mep-a>a{display:flex;align-items:center;justify-content:center;text-decoration:none!important;color:inherit!important;font:inherit}"
            'mep-a[data-type="texte"] a{color:inherit;text-decoration:underline}'
            'mep-a[data-type="texte"] ul{list-style:disc;margin:.3em 0;padding-left:1.3em}mep-a[data-type="texte"] ol{list-style:decimal;margin:.3em 0;padding-left:1.5em}'
            'mep-a[data-type="forme"],mep-a[data-type="ligne"]{pointer-events:none}'
            "mep-c{position:absolute;left:0;top:0;width:100%;height:0;display:block;overflow-x:clip}"
            "mep-s{display:block;position:relative;box-sizing:border-box;width:100%;min-height:40px;overflow-x:clip}mep-s>mep-a{visibility:visible}")


def _reduit():
    """Une section ajoutée est dessinée dans l'éditeur pour un écran de 1280 px (ordinateur) ou de 390 px (téléphone). Sur un écran entre les
    deux (tablette, petit portable : 761 à 1279 px), elle se montre comme sur ordinateur, réduite pour tenir dans la largeur, par paliers de
    40 px ; pareil sur un téléphone de moins de 360 px. « --mep-z » dit la réduction à ce qui se compte en hauteur d'écran (voir declGeo)."""
    bornes = [761] + list(range(800, 1280, 40))
    r = ""
    for i, b in enumerate(bornes):
        fin = bornes[i + 1] - 0.02 if i + 1 < len(bornes) else 1279.98
        z = int(b / 1280 * 10000) / 10000      # arrondi vers le bas : la section garde au moins ses 1280 px
        r += f"@media (min-width:{b}px) and (max-width:{fin}px){{mep-s{{zoom:{z};--mep-z:{z}}}}}"
    return r + "@media (max-width:359.98px){mep-s{zoom:.8889;--mep-z:.8889}}"


BASE_CSS += _reduit()


# La page vierge : rien que le nécessaire. Fond noir et polices de la compagnie par défaut ; tout se change dans l'éditeur. Une ambiance du thème
# (modeles-ambiances.js) donne au fond, au texte et à la police de la page les variables --mep-pf, --mep-pt, --mep-pp.
POLICES_COQUE = ("Amatic SC", "Barlow", "Bodoni Moda")
COQUE = ("""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Nouvelle page</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
POLICES_COQUE
<style>html{-webkit-text-size-adjust:100%}*,*::before,*::after{box-sizing:border-box}
body{margin:0;background:var(--mep-pf,#0b0a10);color:var(--mep-pt,#fff);font:400 18px/1.5 var(--mep-pp,Barlow,system-ui,sans-serif)}
img,video{max-width:100%}a{color:inherit}#mep-page{display:block;min-height:100vh}</style>
</head><body><main id="mep-page"></main></body></html>
""").replace("POLICES_COQUE", "".join(f'<link rel="stylesheet" href="../polices/{n.lower().replace(" ", "-")}/police.css">' for n in POLICES_COQUE))
VIERGE, GABARIT = "_vierge.html", "_gabarit.html"      # les deux pages de départ que l'éditeur ouvre pour une page pas encore fabriquée


def E(s):
    return _html.escape(str(s or ""), quote=True)


def charge():
    if not os.path.exists(FICHIER):
        return {}
    return json.load(open(FICHIER, encoding="utf-8")).get("pages", {})


def agenda(pages):
    """L'agenda du site, tel que le garde la fenêtre « Agenda » de l'éditeur ; vide s'il n'y en a pas."""
    a = ((pages.get(CLE_AGENDA) or {}).get("page") or {}).get("agenda")
    return a if isinstance(a, dict) else {}


def dates_gabarit(pages):
    """Les dates à écrire dans les pages que font les gabarits, quand l'agenda les a reprises : { spectacle: [(jour, libellé, lieu), …] }, les plus
    récentes d'abord. None tant qu'il ne les a pas : les gabarits gardent alors les leurs (content.py)."""
    g = agenda(pages).get("gab")
    if not isinstance(g, dict):
        return None
    return {k: [(str(x[0]), str(x[1]), str(x[2])) for x in v if isinstance(x, list) and len(x) == 3 and re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(x[0]))]
            for k, v in g.items() if isinstance(v, list)}


def coque(dossier):
    """La page vierge d'une version, avec son icône d'onglet si la version en a une."""
    if os.path.exists(os.path.join(dossier, "favicon.svg")):
        return COQUE.replace("<title>", '<link rel="icon" href="favicon.svg" type="image/svg+xml"><title>', 1)
    return COQUE


def gabarit(accueil):
    """La page d'accueil d'une version, vidée de son contenu : l'en-tête et le pied de page restent. Rien si la page n'a pas de <main>."""
    m = re.search(r"<main\b([^>]*)>.*</main>", accueil, flags=re.S)
    if not m:
        return None
    page = accueil[:m.start()] + '<main id="mep-page"></main>' + accueil[m.end():]      # la zone où l'éditeur pose les sections de la page
    page = re.sub(r'<link rel="canonical"[^>]*>\n?', "", page)      # l'adresse de l'accueil n'est pas celle de la nouvelle page
    page = page.replace(' aria-current="page"', "")      # ni son lien « Accueil » celui de la page en cours
    return re.sub(r"<title>.*?</title>", "<title>Nouvelle page</title>", page, count=1, flags=re.S)


def cree_pages(dossier, version, pages=None, coques=True):
    """Écrit les pages créées dans l'éditeur (vierges, avec l'en-tête et le pied de page de la version, ou copies d'une page du gabarit),
    et (coques) les deux pages de départ dont l'éditeur se sert. Rend la liste des pages créées."""
    pages = charge() if pages is None else pages
    accueil = os.path.join(dossier, "index.html")
    avec = gabarit(open(accueil, encoding="utf-8").read()) if os.path.exists(accueil) else None
    if avec and '<main id="mep-page"></main>' in open(accueil, encoding="utf-8").read():
        avec = None      # une version vierge : sa page d'accueil est déjà la page vierge
    vide = coque(dossier)
    if coques:
        open(os.path.join(dossier, VIERGE), "w", encoding="utf-8").write(vide)
        if avec:
            open(os.path.join(dossier, GABARIT), "w", encoding="utf-8").write(avec)
    faites = []
    for cle in sorted(pages):
        v, _, f = cle.partition("/")
        fiche = (pages[cle] or {}).get("page") or {}
        if v != version or not fiche.get("cree") or not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,60}\.html", f):
            continue
        chemin = os.path.join(dossier, f)
        if os.path.exists(chemin):      # une page du gabarit porte déjà ce nom : on n'y touche pas
            continue
        source, depart = fiche.get("de") or "", None
        if (fiche["cree"] == "copie" and source != f and re.fullmatch(r"[a-z0-9][a-z0-9-]{0,60}\.html", source)
                and not ((pages.get(f"{version}/{source}") or {}).get("page") or {}).get("cree") and os.path.exists(os.path.join(dossier, source))):
            # la copie d'une page du gabarit : la page telle que le gabarit l'a faite (ses réglages viennent ensuite, avec ceux de la copie)
            depart = open(os.path.join(dossier, source), encoding="utf-8").read().replace(' aria-current="page"', "")
            depart = re.sub(r'<link rel="canonical"[^>]*>\n?', "", depart)      # l'adresse de la page copiée n'est pas celle de la copie
        open(chemin, "w", encoding="utf-8").write(depart or (avec if fiche["cree"] == "gabarit" and avec else vide))
        faites.append(f)
    cachees = {c.partition("/")[2] for c in pages if c.startswith(version + "/")
               and (((pages[c] or {}).get("page") or {}).get("cache") or ((pages[c] or {}).get("page") or {}).get("retiree") or ((pages[c] or {}).get("page") or {}).get("renvoi"))}
    plan = os.path.join(dossier, "sitemap.xml")
    if (faites or cachees) and os.path.exists(plan):      # le plan du site : les pages créées y entrent, celles qu'on ne montre pas à Google en sortent
        x = open(plan, encoding="utf-8").read()
        m = re.search(r"<loc>(https?://[^/<]+)", x)
        if m:
            for f in cachees:
                x = re.sub(r"<url><loc>%s/%s(\.html)?</loc>.*?</url>" % (re.escape(m.group(1)), re.escape("" if f == "index.html" else f[:-5])), "", x, flags=re.S)
            x = x.replace("</urlset>", "".join(f"<url><loc>{m.group(1)}/{f[:-5]}</loc></url>" for f in faites if f not in cachees) + "</urlset>")
            open(plan, "w", encoding="utf-8").write(x)
    return faites


def garde_brutes(dossier, brutes):
    """Les pages d'une version telles que le gabarit vient de les faire, sans aucun réglage de l'éditeur, avec ses deux pages de départ : ce sont
    celles que l'appli Mac garde sur l'ordinateur. L'éditeur y pose les réglages du dossier, et le site s'y refabrique sans connexion."""
    import shutil
    cree_pages(dossier, "", {})
    os.makedirs(brutes)
    for f in os.listdir(dossier):
        if f.endswith(".html"):
            shutil.copyfile(os.path.join(dossier, f), os.path.join(brutes, f))


MEDIAS = ("photos", "videos", "fichiers")      # communs à toutes les versions (voir medias.py)
INVISIBLE = '<meta name="robots" content="noindex, nofollow">'


def formulaires(mail, envoi=""):
    """Le script des formulaires du gabarit (contact, infolettre). Le site n'a pas de serveur (GitHub Pages) : avec « envoi » (l'adresse du
    script Google des formulaires, que fait installer « Réglages du site », Contact ; editeur/envoi-formulaires.js), le message y part et arrive
    par mail à « mail » (ou à l'adresse donnée au formulaire, data-mep-dest) ; sans, le formulaire ouvre la messagerie du visiteur avec le message
    déjà écrit. Les formulaires faits dans l'éditeur lisent aussi data-mail et data-envoi (vivant.js)."""
    return """<script data-formulaires data-mail="%s"%s>
(function(){var S=document.currentScript;
document.addEventListener("submit",function(e){var f=e.target;if(!f.hasAttribute("data-netlify"))return;
 e.preventDefault();e.stopImmediatePropagation();var d=new FormData(f),l=[],c=[],n=f.getAttribute("name");
 if(f.querySelector("[name=bot-field]")&&f.querySelector("[name=bot-field]").value)return;
 d.forEach(function(v,k){if(typeof v==="string"&&v.trim()&&k!=="form-name"&&k!=="bot-field"){l.push(k==="message"?"\\n"+v:k+" : "+v);c.push([k,v])}});
 var a=f.getAttribute("data-mep-dest")||S.getAttribute("data-mail"),o=f.getAttribute("data-mep-objet")||(n==="newsletter"?"Inscription à l'infolettre":"Message depuis le site"),
 p=f.querySelector(".form-note"),dit=function(t){if(p){p.hidden=false;p.textContent=t}},u=S.getAttribute("data-envoi"),b=f.querySelector("[type=submit]");
 if(!u){location.href="mailto:"+a+"?subject="+encodeURIComponent(o)+"&body="+encodeURIComponent(l.join("\\n"));
  dit(f.getAttribute("data-mep-merci")||"Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer.");return}
 if(b)b.disabled=true;dit("Envoi en cours…");
 fetch(u,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({formulaire:n,objet:o,a:a,page:location.href,champs:c})})
 .then(function(r){return r.json()}).then(function(r){if(!r.ok)throw 0;f.reset();dit(f.getAttribute("data-mep-merci")||(n==="newsletter"?"Merci, votre inscription est bien arrivée.":"Merci, votre message est bien parti."))})
 .catch(function(){dit("Le message n'a pas pu partir. Merci de réessayer"+(a?", ou d'écrire à "+a:" un peu plus tard")+".")})
 .then(function(){if(b)b.disabled=false});
},true)})();
</script>""" % (E(mail), ' data-envoi="%s"' % E(envoi) if envoi else "")


def adresses_formulaires(pages, r):
    """formulaires.json, à la racine du site : les adresses auxquelles le script des formulaires accepte d'envoyer (celle du site, et toutes
    celles qu'écrivent ses pages et ses réglages, donc celles données aux formulaires). Le script la relit sur le site en ligne : un visiteur ne
    peut pas faire partir de mail vers une adresse que le site ne montre pas. Les modèles de mails, eux, ne sont pas dans les pages."""
    def sans_mails(k, e):
        return dict(e, page={c: x for c, x in e["page"].items() if c != "mails"}) if k == CLE_SITE and isinstance(e, dict) and isinstance(e.get("page"), dict) else e
    vues = set(re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}", json.dumps({k: sans_mails(k, e) for k, e in pages.items()}, ensure_ascii=False)))
    if r.get("mail"):
        vues.add(r["mail"])
    fiches = fiches_formulaires(pages)
    return json.dumps(dict({"adresses": sorted(a.lower() for a in vues)}, **({"formulaires": fiches} if fiches else {})), ensure_ascii=False)


def _dit(t):
    """Un intitulé sans ses signes de mise en forme : [mots](adresse), **gras** (nuM, dans formulaires.js)."""
    return re.sub(r"\[([^\]\n]+)\]\([^)\s]+\)", r"\1", str(t or "")).replace("**", "")


def fiches_formulaires(pages):
    """Les formulaires faits dans le créateur qui répondent au visiteur par mail (b.ar), ou dont les mails ont un modèle (b.rem, b.arm) :
    { id : { nom, ar, objet, texte, choix, modele, recu, champs } }, que le script relit sur le site publié (fiche_, sures_, dans
    envoi-formulaires.js). La réponse part à une adresse que n'importe qui peut écrire : ses mots viennent donc d'ici, jamais de la requête.
    champs, les seules réponses qu'elle peut reprendre : [nom, ce que le formulaire propose], ou [nom, "n" nombre | "d" date | "o" oui, unité, décimales]."""
    rend = {}

    def champ(c):
        t, nom = c.get("type"), re.sub(r'[\[\]"<>{}]', "", _dit(c.get("nomm") or c.get("l") or c.get("ph"))).strip()
        if not nom:
            return None
        if t in ("choix", "radio", "cases", "images"):
            l = [x.strip() for x in str(c.get("opts") or "").split("\n") if x.strip()]
            return [nom, [_dit(x) for x in l if t == "images" or not x.startswith("#")] + ([str(c["autre"])] if c.get("autre") else [])]
        if t in ("note", "echelle", "nombre", "compteur", "curseur", "total"):
            unite = "/ %s" % (c.get("mx") or 5) if t == "note" else "" if t == "echelle" else str(c.get("u", "CHF") if t == "total" else c.get("u") or "")
            return [nom, "n", unite] + ([c["dec"]] if t == "total" and c.get("dec") not in (None, "") else [])
        return [nom, "d"] if t in ("date", "dateheure", "heure", "periode") else [nom, "o"] if t in ("coche", "inter") else None

    def cherche(x):
        if isinstance(x, dict):
            d = x.get("data")
            b = (d.get("b") or {}) if x.get("type") == "formulaire" and isinstance(d, dict) and d.get("fx") else {}
            if b.get("ar") or b.get("rem"):
                f = {"nom": str(d.get("nom") or "")[:80], "recu": b.get("rem")}
                if b.get("ar"):
                    vus = {re.sub(r"[^\w-]", "", str(c.get("id") or "r%d" % i), flags=re.A): champ(c) for i, c in enumerate(d.get("champs") or []) if isinstance(c, dict)}
                    f.update(ar=1, objet=b.get("aro"), texte=b.get("art"), choix=b.get("arr"), modele=b.get("arm"), champs={k: v for k, v in vus.items() if v})
                rend.setdefault(re.sub(r"[^\w-]", "", str(x.get("id") or ""), flags=re.A), {k: v for k, v in f.items() if v})
            for v in x.values():
                cherche(v)
        elif isinstance(x, list):
            for v in x:
                cherche(v)
    cherche(pages)
    return rend


ADRESSE_MAILS = "https://mails.invalid/"      # MailsModeles.BASE (editeur/mails-modeles.js) : l'adresse convenue des images et des polices d'un mail


def mails_du_site(pages, base):
    """Les mails automatiques du site (fenêtre « Mails » de l'éditeur), prêts à remplir : { "mails/<numéro>.json": { objet, html, texte } }. Les scripts
    Google du site (formulaires, réservations) les lisent là. base : l'adresse du site en ligne ; sans elle, rien : les images d'un mail en ont besoin."""
    if not base:
        return {}
    base, rend = base.rstrip("/") + "/", {}
    mails = ((pages.get(CLE_SITE) or {}).get("page") or {}).get("mails")
    for k, m in sorted(mails.items() if isinstance(mails, dict) else ()):
        fait = m.get("fait") if isinstance(m, dict) else None
        if re.fullmatch(r"[A-Za-z0-9_-]{1,60}", k) and isinstance(fait, dict):
            rend[f"mails/{k}.json"] = json.dumps({c: str(fait.get(c) or "").replace(ADRESSE_MAILS, base) for c in ("objet", "html", "texte")}, ensure_ascii=False)
    return rend


def ecrit_fichiers(out, fichiers):
    for f, texte in fichiers.items():
        p = os.path.join(out, *f.split("/"))
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as e:
            e.write(texte)


def figeScript(vises):
    """Le script qui coupe les animations faites par le script du gabarit sur ces éléments, [[repère, classes à garder]] : chaque fois qu'un
    script change leur classe ou leur style, il remet ce que la page avait au départ (gardant ce que l'appli elle-même pose : classes « mep… »,
    variables --mw-… et --mep-…). « Classes à garder » : celles qui montrent un élément que la page d'origine cache ; il les pose dès que
    l'élément arrive, avant le premier affichage, donc sans le mouvement. Tant que l'ordre de la page n'est pas remis (html.mep-ordre), les
    repères ne sont pas encore les bons : il note ce qui change et agit une fois l'ordre remis."""
    return """<script>(function(){var F=%s,H=document.documentElement;if(!window.MutationObserver)return;
function mots(v){return (v||'').split(/\\s+/).filter(Boolean)}
function classes(e,v){var a=mots(v);[].slice.call(e.classList).forEach(function(c){if(a.indexOf(c)<0&&!/^mep/.test(c))e.classList.remove(c)});a.forEach(function(c){if(!e.classList.contains(c))e.classList.add(c)})}
function style(e,v){var d=document.createElement('i').style,s=e.style,i,k;d.cssText=v||'';for(i=s.length-1;i>=0;i--){k=s[i];if(!/^--(mw|mep)/.test(k)&&!d.getPropertyValue(k))s.removeProperty(k)}
for(i=0;i<d.length;i++){k=d[i];if(!/^--(mw|mep)/.test(k)&&s.getPropertyValue(k)!==d.getPropertyValue(k))s.setProperty(k,d.getPropertyValue(k),d.getPropertyPriority(k))}}
function tient(e,f){var o=e.__mepFige||{};if('class' in o||f[1])classes(e,('class' in o?o['class']||'':e.getAttribute('class')||'')+' '+f[1]);if('style' in o)style(e,o.style)}
function tout(){F.forEach(function(f){try{[].forEach.call(document.querySelectorAll(f[0]),function(e){tient(e,f)})}catch(x){}})}
new MutationObserver(function(l){var attend=H.classList.contains('mep-ordre'),neuf=false;l.forEach(function(m){var e=m.target;
if(m.type==='childList'||e===H){neuf=true;return}
var o=e.__mepFige||(e.__mepFige={});if(!(m.attributeName in o))o[m.attributeName]=m.oldValue;
if(!attend)F.forEach(function(f){try{if(e.matches(f[0]))tient(e,f)}catch(x){}})});
if(neuf&&!attend)tout()}).observe(H,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style'],attributeOldValue:true})})()</script>""" % (
        json.dumps(vises, ensure_ascii=False).replace("</", "<\\/"))


def adresse_page(f, r):
    """L'adresse entière d'une page en ligne. « court » : l'hébergeur sert les pages sans leur « .html » (GitHub Pages)."""
    return r["adresse"].rstrip("/") + "/" + ("" if f == "index.html" else f[:-5] if r.get("court") else f)


def a_la_racine(s, f, r, base="/"):
    """Une page (ou une feuille de style) comme le vrai site la sert : tout y est à la racine, « ../photos/ » devient « photos/ ».
    r, ce que ce site a de particulier : mail (celui de ses formulaires), adresse (celle écrite dans ses pages), provisoire (celle à mettre à la place
    tant que le site se cache de Google ; vide ensuite), anciennes (adresses d'avant → page, renvoyées par la page 404)."""
    if f.endswith(".html"):
        s = reservations(s, f, r)
    for d in MEDIAS + ("polices", "composants"):
        s = s.replace(f"../{d}/", f"{d}/")
    if f.endswith(".html"):
        s = donnees_agenda(s, f, r).replace("../agenda.ics", "agenda.ics") if f != "404.html" else s
        if r.get("mail") or r.get("envoi"):
            s = s.replace("</body>", formulaires(r.get("mail") or "", r.get("envoi", "")) + "</body>", 1)
        if r.get("provisoire") and f != "404.html":
            s = re.sub(r'<link rel="canonical"[^>]*>\n?', "", s.replace("<head>", "<head>" + INVISIBLE, 1))
            s = s.replace(r["adresse"], r["provisoire"])
        elif r.get("adresse") and f != "404.html" and 'rel="canonical"' not in s:      # une page que le gabarit n'a pas faite : son adresse à elle, pour Google
            s = s.replace("</title>", f'</title><link rel="canonical" href="{E(adresse_page(f, r))}">', 1)
    if f == "404.html":  # servie à n'importe quelle adresse ; renvoie aussi les anciennes
        old = json.dumps({re.sub(r"\.html?$", "", a): "" if b == "index.html" else b.strip("/") for a, b in (r.get("anciennes") or {}).items()}).replace("<", "\\u003c")
        s = s.replace("<head>", f'<head><base href="{base}">{INVISIBLE}<script>(function(){{var r={old},b="{base}",p="/"+location.pathname.slice(b.length).replace(/(\\.html?)?\\/?$/,"");if(r.hasOwnProperty(p))location.replace(/^https?:/.test(r[p])?r[p]:b+r[p])}})()</script>', 1)
    return s


# ---------- l'agenda du site (fenêtre « Agenda » de l'éditeur) : ce qu'en lisent Google et les agendas des visiteurs ----------
MIDI_MINUIT = re.compile(r"([01]\d|2[0-3]):[0-5]\d")
# Les fuseaux à l'heure de Genève et Paris : d'été du dernier dimanche de mars au dernier d'octobre. (L'appli Mac refabrique le site dans un Python qui n'a pas la liste des fuseaux.)
CENTRE = re.compile(r"Europe/(Zurich|Paris|Brussels|Berlin|Rome|Madrid|Amsterdam|Vienna|Luxembourg|Monaco|Prague|Copenhagen|Stockholm|Oslo|Warsaw|Budapest|Ljubljana|Zagreb|Belgrade|Malta|Andorra|Vaduz|San_Marino|Vatican)")


def dates_agenda(pages):
    """Toutes les dates montrées de l'agenda (pas les brouillons), dans l'ordre du temps, chacune avec ce que son événement et son lieu en disent :
    ce que fait Agd.tout() dans editeur/agenda.js."""
    a, rend = agenda(pages), []
    lieux = {x.get("id"): x for x in a.get("lieux") or [] if isinstance(x, dict)}

    def heure(v):
        return v if isinstance(v, str) and MIDI_MINUIT.fullmatch(v) else ""
    for e in a.get("evs") or []:
        if not isinstance(e, dict) or e.get("cache"):
            continue
        for x in e.get("dates") or []:
            if not isinstance(x, dict) or x.get("cache") or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(x.get("d") or "")):
                continue
            o = {k: e.get(k) or "" for k in ("t", "st", "txt", "cat", "cie", "img", "alt", "href", "slug", "duree", "age")}
            l = lieux.get(x.get("l") or e.get("l")) or {}
            o.update({"id": str(x.get("id") or ""), "d": x["d"], "d2": x["d2"] if str(x.get("d2") or "") > x["d"] else "", "h": heure(x.get("h")), "h2": heure(x.get("h2")), "etat": x.get("etat") or "",
                      "cadre": x.get("cadre") or "", "note": x.get("note") or "", "prix": x.get("prix") or e.get("prix") or "", "lieu": l.get("nom") or "", "ville": l.get("ville") or "", "adr": l.get("adr") or "", "pays": l.get("pays") or ""})
            r, s = e.get("resa") or {}, x.get("resa") or {}
            r = s if s.get("m") and s.get("m") != r.get("m") else dict(r, **s)
            o["resa"] = r.get("u") or "" if r.get("m") == "lien" and re.match(r"https?://\S+$", str(r.get("u") or "")) else "site" if r.get("m") == "site" else ""
            if o["h"] and not o["h2"] and not o["d2"] and isinstance(o["duree"], (int, float)) and o["duree"] > 0:
                m = (int(o["h"][:2]) * 60 + int(o["h"][3:]) + int(o["duree"])) % 1440
                o["h2"] = f"{m // 60:02d}:{m % 60:02d}"
            rend.append(o)
    return sorted(rend, key=lambda o: (o["d"], o["h"]))


def _lendemain(j, n=1):
    return (datetime.date.fromisoformat(j) + datetime.timedelta(days=n)).isoformat()


def _decalage(j, tz):
    """« +01:00 » ou « +02:00 » ce jour-là ; rien pour un fuseau qu'on ne sait pas calculer (l'heure est alors celle du lieu, sans plus de précision)."""
    if CENTRE.fullmatch(tz or ""):
        d, dernier = datetime.date.fromisoformat(j), lambda m: max(datetime.date(int(j[:4]), m, x) for x in range(25, 32) if datetime.date(int(j[:4]), m, x).weekday() == 6)
        return "+02:00" if dernier(3) <= d < dernier(10) else "+01:00"
    try:
        from zoneinfo import ZoneInfo
        z = datetime.datetime.fromisoformat(j + "T12:00").replace(tzinfo=ZoneInfo(tz)).strftime("%z")
        return z[:3] + ":" + z[3:5]
    except Exception:
        return ""


def _fin(o):
    """(jour, heure) de la fin d'une date qui a une heure de fin : après minuit, c'est le lendemain."""
    return (o["d2"] or (_lendemain(o["d"]) if o["h2"] <= o["h"] else o["d"]), o["h2"]) if o["h"] and o["h2"] else None


def _page_de(o, r):
    """L'adresse entière de la page d'un événement ; rien s'il n'en a pas."""
    h = str(o["href"] or "")
    return h if re.match(r"https?://", h) else adresse_page(h, r) if r.get("adresse") and re.fullmatch(r"[a-z0-9][a-z0-9-]*\.html", h) else ""


CANTONS = "AG AI AR BE BL BS FR GE GL GR JU LU NE NW OW SG SH SO SZ TG TI UR VD VS ZG ZH".split()
PAYS = {"suisse": "CH", "france": "FR", "belgique": "BE", "italie": "IT", "allemagne": "DE", "espagne": "ES", "luxembourg": "LU", "autriche": "AT", "portugal": "PT", "pays-bas": "NL", "royaume-uni": "GB", "canada": "CA", "québec": "CA", "argentine": "AR"}


def _pays(o):
    """Le code du pays d'une date, d'après son lieu (« Suisse », « Chêne-Bourg (GE) », « Nantes (France) ») ; rien si on ne le devine pas."""
    m = re.search(r"\(([^)]+)\)\s*$", str(o["ville"])) or re.search(r"\(([^)]+)\)\s*$", str(o["lieu"]))
    return PAYS.get(str(o["pays"]).strip().lower()) or (m and (PAYS.get(m.group(1).strip().lower()) or ("CH" if m.group(1) in CANTONS else ""))) or ""


def _adresse(o):
    sans = lambda v: re.sub(r"\W+", " ", str(v).lower())
    return ", ".join(x for x in (o["lieu"], o["adr"], "" if o["adr"] and o["ville"] and sans(o["ville"]) in sans(o["adr"]) else o["ville"], o["pays"]) if x)


def fichier_agenda(pages, r):
    """agenda.ics, à la racine du site : les dates de l'agenda, pour qui s'y abonne depuis son propre agenda (Google, Apple, Outlook). Vide sans agenda."""
    dates = dates_agenda(pages)
    depuis = (datetime.date.today() - datetime.timedelta(days=400)).isoformat()
    dates = [o for o in dates if (o["d2"] or o["d"]) >= depuis]
    if not dates:
        return ""
    tz = agenda(pages).get("tz") or "Europe/Zurich"
    tz = tz if re.fullmatch(r"[A-Za-z_]+(/[A-Za-z0-9_+-]+)*", tz) else "Europe/Zurich"
    maintenant = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")

    def z(v):
        return re.sub(r"([,;])", r"\\\1", str(v).replace("\\", "\\\\").replace("\r\n", "\n").replace("\n", "\\n"))

    def pli(l):      # 75 octets par ligne au plus, sans couper une lettre
        rend, c, n = [], "", 0
        for x in l:
            k = len(x.encode("utf-8"))
            if n + k > 73:
                rend.append(c)
                c, n = " ", 1
            c, n = c + x, n + k
        return "\r\n".join(rend + [c])
    nom = (r.get("site") or {}).get("nom") or r.get("nom") or "Agenda"
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Origami Atelier//Agenda//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + z(nom), "X-WR-TIMEZONE:" + tz, "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H"]
    if CENTRE.fullmatch(tz):
        L += ["BEGIN:VTIMEZONE", "TZID:" + tz, "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
              "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD", "END:VTIMEZONE"]
    for o in dates:
        j, f = (lambda v: v.replace("-", "")), _fin(o)
        L += ["BEGIN:VEVENT", f"UID:{z(o['id'])}@origami-atelier", "DTSTAMP:" + maintenant, f"DTSTART;TZID={tz}:{j(o['d'])}T{o['h'].replace(':', '')}00" if o["h"] else "DTSTART;VALUE=DATE:" + j(o["d"])]
        if f:
            L.append(f"DTEND;TZID={tz}:{j(f[0])}T{f[1].replace(':', '')}00")
        elif not o["h"]:
            L.append("DTEND;VALUE=DATE:" + j(_lendemain(o["d2"] or o["d"])))
        elif o["d2"]:
            L.append(f"DTEND;TZID={tz}:{j(o['d2'])}T235900")
        L.append("SUMMARY:" + z({"annule": "Annulé : ", "reporte": "Reporté : "}.get(o["etat"], "") + str(o["t"])))
        dit = "\n".join(str(o[k]) for k in ("st", "cadre", "txt", "note", "prix") if o[k])
        L += ["LOCATION:" + z(_adresse(o))] if _adresse(o) else []
        L += ["DESCRIPTION:" + z(dit)] if dit else []
        L += ["URL:" + _page_de(o, r)] if _page_de(o, r) else []
        L += ["CATEGORIES:" + z(o["cat"])] if o["cat"] else []
        L += ["STATUS:CANCELLED"] if o["etat"] == "annule" else []
        L.append("END:VEVENT")
    return "\r\n".join(pli(x) for x in L + ["END:VCALENDAR"]) + "\r\n"


# ---------- réserver sur le site (fenêtre « Réservations » de l'éditeur) ----------
RESA_COMMUNS = ("att", "tel", "msg", "max", "f", "qs", "inf", "pay")      # ce qui vaut pour toutes les dates (agenda.resa), sauf celles qui ont leur propre réglage


def _monnaie(t):
    return "EUR" if re.search(r"€|\beur\b|euros?", str(t or ""), re.I) else "GBP" if re.search(r"£|\bgbp\b", str(t or ""), re.I) else "CHF"


def dates_resa(pages, r=None):
    """Les dates qu'on réserve sur le site, dans l'ordre du temps, avec tout ce que doivent en savoir la fenêtre des visiteurs (editeur/resa-vit.js) et
    le script Google (editeur/resa-script.js) : le jumeau de ResaLiens.donnees() (editeur/resa-liens.js). Un réglage se prend sur la date, sinon sur son
    événement, sinon dans ceux du site."""
    a, rend = agenda(pages), []
    com, lieux = a.get("resa") if isinstance(a.get("resa"), dict) else {}, {x.get("id"): x for x in a.get("lieux") or [] if isinstance(x, dict)}
    brut = {str(x.get("id")): (e, x) for e in a.get("evs") or [] if isinstance(e, dict) for x in e.get("dates") or [] if isinstance(x, dict)}

    def n(v, sinon=0):
        try:
            v = float(str(v).replace(",", "."))
            return int(v) if v == int(v) else v
        except (TypeError, ValueError, OverflowError):
            return sinon
    for o in dates_agenda(pages):
        if o["resa"] != "site":
            continue
        e, x = brut[o["id"]]
        s1, s2 = e.get("resa") or {}, x.get("resa") or {}
        q = s2 if s2.get("m") and s2.get("m") != s1.get("m") else dict(s1, **s2)
        c = lambda k: q[k] if q.get(k) not in (None, "", []) else com.get(k)
        cap = q["cap"] if q.get("cap") not in (None, "") else (lieux.get(x.get("l") or e.get("l")) or {}).get("cap")
        d = {"i": o["id"], "ev": str(e.get("id") or ""), "t": str(o["t"]) or "Sans titre", "d": o["d"], "d2": o["d2"], "h": o["h"], "h2": o["h2"], "l": o["lieu"], "a": o["adr"], "v": o["ville"], "e": o["etat"],
             "cap": n(cap) if cap not in (None, "") else "", "g": n(q.get("g")) or "", "tf": [[str(t[0] or "Entrée"), n(t[1])] for t in q.get("tf") or [] if isinstance(t, list) and len(t) > 1 and (t[0] or t[1])], "op": [str(t) for t in q.get("op") or [] if str(t).strip()],
             "qs": [{k: v for k, v in (("l", str(t["l"]).strip()), ("t", t.get("t") or ""), ("o", [str(y).strip() for y in t.get("o") or [] if str(y).strip()]), ("ob", 1 if t.get("ob") else 0)) if v} for t in c("qs") or [] if isinstance(t, dict) and str(t.get("l") or "").strip()],
             "ch": q.get("ch") or ("" if _monnaie(o["prix"]) == "CHF" else _monnaie(o["prix"])), "p": o["prix"], "img": o["img"], "alt": o["alt"], "du": _duree(o["duree"]), "ag": o["age"],
             "att": 0 if c("att") == "non" else 1, "tel": {"non": 0, "oui": 2}.get(c("tel"), 1), "msg": 1 if c("msg") == "oui" else 0, "max": n(c("max")) or 10, "f": n(c("f"), 60) if c("f") not in (None, "") else 60,
             "o": str(q.get("o") or ""), "inf": str(c("inf") or ""), "pay": str(c("pay") or "") if re.match(r"https?://\S+$", str(c("pay") or "")) else "", "u": _page_de(o, r) if r else "", "tz": a.get("tz") or "Europe/Zurich", "site": 1}
        rend.append({k: v for k, v in d.items() if v not in ("", [], None) and not (v == 0 and k in ("att", "tel", "msg"))})
    return rend


def _duree(v):
    if not isinstance(v, (int, float)) or v <= 0:
        return ""
    v = int(v)
    return f"{v} min" if v < 60 else f"{v // 60}h" + (f"{v % 60:02d}" if v % 60 else "")


def fichier_resa(pages, r):
    """resa.json, à la racine du site : les dates à réserver, pour le script Google, qui y trouve celles que l'appli ne lui a pas encore données. Pas un nom ici."""
    hier = (datetime.date.today() - datetime.timedelta(days=2)).isoformat()
    l = [x for x in dates_resa(pages, r) if (x.get("d2") or x["d"]) >= hier]
    return json.dumps({"l": l}, ensure_ascii=False, separators=(",", ":")) if l else ""


def reservations(s, f, r):
    """Pose la fenêtre où l'on réserve (editeur/resa-vit.js) sur les pages qui ont de quoi l'ouvrir (« data-resa », ou un lien « #resa… »), et sur
    l'accueil, où mènent les mails pour changer ou annuler sa réservation. Elle a ses données avec elle : ce que les dates d'un même événement ont de
    commun n'est écrit qu'une fois, et de ses mots ne restent que le français et la langue de la page."""
    pages = r.get("agenda")
    if not pages or f == "404.html" or 'id="mep-resa"' in s:
        return s
    ids, libre = set(re.findall(r"""data-resa=\\?["']([\w-]+)""", s)) | set(re.findall(r"#resa-([\w-]+)", s)), re.search(r"""#resa\\?["']""", s)
    if not ids and not libre and f != "index.html":
        return s
    hier = (datetime.date.today() - datetime.timedelta(days=2)).isoformat()
    tout = [x for x in dates_resa(pages, r) if (x.get("d2") or x["d"]) >= hier]
    if not tout:
        return s
    evs = {x["ev"] for x in tout if x["i"] in ids or x["ev"] in ids}
    l, memes = [dict(x) for x in tout if libre or x["ev"] in evs], {}
    for ev in dict.fromkeys(x["ev"] for x in l):
        siennes = [x for x in l if x["ev"] == ev]
        for x in siennes:
            for k in ("cap", "g", "site", "u"):
                x.pop(k, None)
        memes[ev] = {k: v for k, v in siennes[0].items() if k not in ("i", "ev", "d", "h") and all(k in y and y[k] == v for y in siennes)}
        for x in siennes:
            for k in memes[ev]:
                del x[k]
    a = agenda(pages)
    com = a.get("resa") if isinstance(a.get("resa"), dict) else {}
    lg = str(com.get("lg") or (re.search(r'<html[^>]*\blang="([a-z]{2})', s) or [0, "fr"])[1])
    d = {"u": r.get("envoi") or "", "mail": r.get("mail") or "", "nom": (r.get("site") or {}).get("nom") or r.get("nom") or "", "tz": a.get("tz") or "Europe/Zurich", "c": {k: com[k] for k in ("lg", "al", "m") if com.get(k)}, "e": memes, "l": l}
    js = open(os.path.join(HERE, "editeur", "resa-vit.js"), encoding="utf-8").read()
    js = re.sub(r"^    (en|de|it|es): \{ reserver:.*?\},?\n(?=    \w\w: \{ reserver:|  \};)", lambda m: m.group(0) if m.group(1) == lg else "", js, flags=re.S | re.M)
    blob = json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return s.replace("</body>", f'<script id="mep-resa" type="application/json">{blob}</script><script>{js}</script></body>', 1)


def donnees_agenda(s, f, r):
    """Les dates à venir qu'une page montre, dites à Google (schema.org/Event), pour qu'il les présente dans ses résultats. Une page les montre si un
    agenda relié y est posé (« data-agd » sur chaque date), ou si c'est une page de spectacle ou d'agenda que le gabarit écrit d'après l'agenda."""
    pages = r.get("agenda")
    if not pages or not r.get("adresse") or (r.get("site") or {}).get("cache") or '"@type":"Event"' in s:
        return s
    a, ids, auj, rend = agenda(pages), set(re.findall(r"""data-agd=\\?["']([\w-]+)""", s)), datetime.date.today().isoformat(), []
    tz, nom = a.get("tz") or "Europe/Zurich", (r.get("site") or {}).get("nom") or r.get("nom") or ""
    gab = dates_gabarit(pages) or {}
    for o in dates_agenda(pages):
        la = o["id"] in ids or (o["slug"] and f in (o["slug"] + ".html", "agenda.html") and any(x[0] == o["d"] and _html.escape(str(x[1])) in s for x in gab.get(o["slug"]) or []))      # la page l'écrit-elle vraiment ? le gabarit peut garder ses dates à venir pour lui
        if not la or (o["d2"] or o["d"]) < auj or not (o["lieu"] or o["ville"]) or len(rend) > 99:      # sans lieu, Google n'en veut pas
            continue
        fin = _fin(o)
        adresse = {k: v for k, v in (("@type", "PostalAddress"), ("streetAddress", o["adr"]), ("addressLocality", re.sub(r"\s*\([^)]*\)$", "", str(o["ville"]))), ("addressCountry", _pays(o))) if v}
        e = {"@context": "https://schema.org", "@type": "Event", "name": str(o["t"]), "startDate": o["d"] + (f"T{o['h']}:00" + _decalage(o["d"], tz) if o["h"] else ""),
             "endDate": fin[0] + f"T{fin[1]}:00" + _decalage(fin[0], tz) if fin else o["d2"], "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
             "eventStatus": "https://schema.org/Event" + {"annule": "Cancelled", "reporte": "Postponed"}.get(o["etat"], "Scheduled"),
             "location": {"@type": "Place", "name": str(o["lieu"] or o["ville"]), "address": adresse if len(adresse) > 1 else _adresse(o)},
             "description": str(o["txt"] or o["st"]), "url": _page_de(o, r) or adresse_page(f, r)}
        if str(o["img"]).startswith("../"):
            e["image"] = [r["adresse"].rstrip("/") + "/" + str(o["img"])[3:]]
        elif re.match(r"https://", str(o["img"])):
            e["image"] = [o["img"]]
        if o["cie"] or nom:
            e["performer"] = {"@type": "PerformingGroup", "name": str(o["cie"] or nom)}
        if nom:
            e["organizer"] = {"@type": "Organization", "name": nom, "url": r["adresse"]}
        p = re.match(r"\s*(\d+(?:[.,]\d{1,2})?)(?:\s*[/–-]\s*\d+(?:[.,]\d{1,2})?)*\s*(CHF|fr|€|eur)", str(o["prix"]), re.I)
        if o["etat"] == "gratuit":
            e["isAccessibleForFree"] = True
        if o["resa"] or p:
            e["offers"] = {k: v for k, v in (("@type", "Offer"), ("url", o["resa"] if o["resa"].startswith("http") else e["url"]), ("price", p and p.group(1).replace(",", ".")), ("priceCurrency", p and ("EUR" if p.group(2).lower() in ("€", "eur") else "CHF")),
                                             ("availability", "https://schema.org/" + {"complet": "SoldOut", "attente": "SoldOut", "dernieres": "LimitedAvailability", "bientot": "PreOrder", "annule": "Discontinued"}.get(o["etat"], "InStock"))) if v}
        rend.append({k: v for k, v in e.items() if v != "" and v is not None})
    if not rend:
        return s
    texte = json.dumps(rend if len(rend) > 1 else rend[0], ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return s.replace("</head>", f'<script type="application/ld+json">{texte}</script></head>', 1)


# ---------- les réglages du site (fenêtre « Réglages du site » de l'éditeur) ----------
COURRIEL = r"[^\s@\"'<>&\\]+@[^\s@\"'<>&\\]+\.[^\s@\"'<>&\\]{2,}"
ENVOI = r"https://script\.google\.com/(a/macros/[A-Za-z0-9.-]+/|macros/)s/[A-Za-z0-9_-]{20,}/exec"      # le script Google des formulaires (son code et son guide : editeur/envoi-formulaires.js)
ANCIENNE = r"/[^\s\"<>\\]+"                                      # une ancienne adresse, comme le navigateur la dit : « /spectacles/le-bal »
ICONE = r"\.\./fichiers/[A-Za-z0-9._-]+\.png"                      # fabriquée par l'éditeur (reglages-site.js) : « u » pour l'onglet, « t » pour l'écran d'accueil d'un téléphone
FICHIER_SITE = r"(?:%s)/[A-Za-z0-9._-]+" % "|".join(MEDIAS)
CIBLE = r"[a-z0-9][a-z0-9-]*\.html(#[\w-]+)?|%s|https?://[^\s\"'<>\\]+" % FICHIER_SITE      # où elle mène : une page du site, un de ses fichiers, ou une adresse entière


def reglages_site(pages, r=None):
    """Ce que ce site a de particulier : r (FABRIQUE dans build.py, « fabrique » dans site.json), avec par-dessus ce que « Réglages du site » en change.
    « site » : les réglages qui se posent page par page (pose_site), vérifiés : une valeur qui n'a pas la forme attendue est ignorée."""
    e = ((pages.get(CLE_SITE) or {}).get("page") or {}).get("site")
    e = e if isinstance(e, dict) else {}
    icone = e["icone"] if isinstance(e.get("icone"), dict) else {}

    def bon(valeur, forme):
        v = str(valeur or "").strip()
        return v if re.fullmatch(forme, v) else ""
    s = {
        "nom": re.sub(r"\s+", " ", str(e.get("nom") or "")).strip(),
        "desc": re.sub(r"\s+", " ", str(e.get("desc") or "")).strip(),
        "image": bon(e.get("image"), r"(\.\./photos/|https?://)[^\s\"'<>]+"),
        "langue": bon(e.get("langue"), r"[a-z]{2,3}(-[A-Z]{2})?"),
        "mail": bon(e.get("mail"), COURRIEL),
        "envoi": bon(e.get("envoi"), ENVOI),
        "icone": bon(icone.get("u"), ICONE),
        "tel": bon(icone.get("t"), ICONE) or bon(icone.get("u"), ICONE),
        "verif": bon(e.get("verif"), r"[A-Za-z0-9_-]{10,120}"),
        "teinte": bon(e.get("teinte"), r"#[0-9A-Fa-f]{6}"),
        "cache": bool(e.get("cache")),
    }
    r = dict(r or {}, site=s)
    if agenda(pages):
        r["agenda"] = {CLE_AGENDA: pages[CLE_AGENDA]}      # pour dire ses dates à Google (donnees_agenda)
    if s["mail"]:
        r["mail"] = s["mail"]
    envoi = bon(e.get("envoi"), ENVOI)
    if envoi:
        r["envoi"] = envoi
    elif not re.fullmatch(ENVOI, str(r.get("envoi") or "")):
        r.pop("envoi", None)
    if isinstance(e.get("anciennes"), list):
        r["anciennes"] = {x["de"]: x["vers"] for x in e["anciennes"] if isinstance(x, dict) and bon(x.get("de"), ANCIENNE) and bon(x.get("vers"), CIBLE)}
    adresse = bon(e.get("adresse"), r"https?://[A-Za-z0-9.-]+(:[0-9]+)?(/[A-Za-z0-9._~-]+)*/?").rstrip("/")
    if adresse and not r.get("adresse"):      # celle du site de la compagnie ne se change pas ici : elle dépend de son domaine (content.py)
        r["adresse"] = adresse
        r["domaines"] = [re.sub(r"^www\.", "", re.sub(r"^https?://|[:/].*$", "", re.sub(r"^https?://", "", adresse)).lower())]
    return r


def renvois(dossier, r):
    """Ôte de r les anciennes adresses qui ne serviraient à rien : celles qui mèneraient à une page que ce dossier n'a pas (mieux vaut la page
    d'erreur qu'un renvoi vers rien), et celles qui sont l'adresse d'une page d'aujourd'hui (elle se montre, tout simplement)."""
    def la(vers):
        f = vers.split("#")[0].strip("/")
        return re.match(r"https?://", vers) or not f or re.fullmatch(FICHIER_SITE, f) or os.path.exists(os.path.join(dossier, f if f.endswith(".html") else f + ".html"))
    return dict(r, anciennes={de: vers for de, vers in (r.get("anciennes") or {}).items() if la(vers) and not os.path.exists(os.path.join(dossier, re.sub(r"\.html?$", "", de.strip("/")) + ".html"))})


def _lit(html, attr, nom):
    """Ce que dit <meta attr="nom" content="…"> dans l'en-tête de la page (rien si elle n'y est pas)."""
    m = re.search(r'<meta %s="%s" content="([^"]*)"' % (attr, re.escape(nom)), html)
    return _html.unescape(m.group(1)) if m else ""


def _partage(html, image):
    """L'image que montrent les réseaux quand on partage la page."""
    if not re.match(r"https?://", image):      # une image du site : son adresse complète, comme l'attendent les réseaux
        image = ADRESSE.rstrip("/") + "/" + re.sub(r"^(\.\./|/)+", "", image)
    html = _meta(html, "property", "og:image", image)
    return html if 'name="twitter:card"' in html else _meta(html, "name", "twitter:card", "summary_large_image")


def pose_site(html, page, fiche, s, commune=""):
    """Pose dans une page ce que « Réglages du site » dit de toutes (s : reglages_site()["site"]). Ce qu'on a réglé pour la page elle-même (fiche)
    l'emporte. commune : l'image de partage que le gabarit donne aux pages qui n'ont pas la leur (celle de son accueil)."""
    if s["langue"]:
        html = re.sub(r'(<html\b[^>]*?\blang=")[^"]*', lambda m: m.group(1) + s["langue"], html, count=1)
    if s["icone"]:
        html = re.sub(r'<link rel="(?:shortcut icon|icon|apple-touch-icon)"[^>]*>\n?', "", html)
        html = html.replace("</title>", f'</title><link rel="icon" href="{s["icone"]}" type="image/png"><link rel="apple-touch-icon" href="{s["tel"]}">', 1)
    if s["nom"]:
        m, avant = re.search(r"<title>(.*?)</title>", html, flags=re.S), _lit(html, "property", "og:site_name")
        ici, titre = _html.unescape(m.group(1)).strip() if m else "", ""
        fin = re.fullmatch(r"(.*\S\s+[|·–—-]\s+)" + re.escape(avant), ici, flags=re.S) if avant else None
        if page == "index.html" and ici in ("", "Nouvelle page"):
            titre = s["nom"]
        elif not fiche.get("titre") and fin:      # « Contact | Cie Origami » : la page, puis le nom que le gabarit donne au site
            titre = fin.group(1) + s["nom"]
        elif not fiche.get("titre") and (fiche.get("cree") or ici == "Page introuvable"):
            titre = f"{ici} · {s['nom']}"
        if titre:
            html = re.sub(r"<title>.*?</title>", lambda m: f"<title>{E(titre)}</title>", html, count=1, flags=re.S)
            html = _meta(html if 'property="og:type"' in html else _meta(html, "property", "og:type", "website"), "property", "og:title", titre)
        html = _meta(html, "property", "og:site_name", s["nom"])
    if s["desc"] and page == "index.html" and not fiche.get("desc"):
        html = _meta(_meta(html, "property", "og:description", s["desc"]), "name", "description", s["desc"])
    elif s["desc"] and not _lit(html, "property", "og:description"):      # seulement pour les partages : la même description sur toutes les pages, Google n'en voudrait pas
        html = _meta(html, "property", "og:description", s["desc"])
    if s["image"] and not fiche.get("image") and _lit(html, "property", "og:image") in ("", commune):      # une page du gabarit qui a son image à elle (un spectacle) la garde
        html = _partage(html, s["image"])
    if s["teinte"]:
        html = _meta(html, "name", "theme-color", s["teinte"])
    if s["verif"] and page == "index.html":
        html = _meta(html, "name", "google-site-verification", s["verif"])
    return _meta(html, "name", "robots", "noindex") if s["cache"] else html


def annexes(dossier, version, pages, r):
    """Ce qu'un hébergeur attend à côté des pages quand le site s'exporte : { nom du fichier: son contenu }. Pour le vrai site, GitHub Pages n'a besoin
    de rien de plus que build_public ; ailleurs, ces fichiers font marcher la page d'erreur, les anciennes adresses et les adresses sans « .html »."""
    import urllib.parse
    s, bons = r["site"], (r.get("anciennes") or {})
    vers = {de: v if re.match(r"https?://", v) else "/" + ("" if v == "index.html" else v if ".html" in v or re.fullmatch(FICHIER_SITE, v) else v.strip("/") + ".html") for de, v in bons.items()}
    regles = []
    for de, v in vers.items():
        brut = urllib.parse.unquote(de.lstrip("/"))
        if not re.search(r'["\r\n]', brut):
            regles.append(f'RewriteRule "^{re.escape(brut).replace(chr(92) + " ", " ")}(\\.html?)?/?$" "{v.replace("%", chr(92) + "%")}" [R=301,NE,L]')
    rend = {
        "robots.txt": "User-agent: *\nAllow: /\n",      # même un site caché à Google se laisse lire : c'est dans ses pages que c'est écrit
        "_redirects": "".join(f"{de}  {v}  301\n" for de, v in vers.items()),
        ".htaccess": "# Origami Atelier : pour un serveur Apache (Infomaniak, OVH…). La page d'erreur, les anciennes adresses, les adresses sans « .html ».\n"
                     "ErrorDocument 404 /404.html\n<IfModule mod_rewrite.c>\nRewriteEngine On\n" + "".join(x + "\n" for x in regles)
                     + "RewriteCond %{REQUEST_FILENAME} !-d\nRewriteCond %{REQUEST_FILENAME}.html -f\nRewriteRule ^(.+?)/?$ $1.html [L]\n</IfModule>\n",
    }
    if r.get("adresse") and not r.get("provisoire") and not s["cache"]:
        fiche = lambda f: (pages.get(f"{version}/{f}") or {}).get("page") or {}
        montrees = [f for f in sorted(os.listdir(dossier)) if f.endswith(".html") and f != "404.html" and not fiche(f).get("cache") and not fiche(f).get("renvoi")]
        adresses = "".join(f"<url><loc>{E(adresse_page(f, r))}</loc></url>" for f in montrees)
        rend["sitemap.xml"] = f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{adresses}</urlset>\n'
        rend["robots.txt"] += f"Sitemap: {r['adresse']}/sitemap.xml\n"
    if r.get("envoi"):      # le script des formulaires y lit les adresses auxquelles il peut écrire (editeur/envoi-formulaires.js)
        rend["formulaires.json"] = adresses_formulaires(pages, r)
    if not r.get("provisoire"):
        rend.update(mails_du_site(pages, r.get("adresse")))
    rend["agenda.ics"] = fichier_agenda(pages, r)
    rend["resa.json"] = fichier_resa(pages, r)
    return {f: x for f, x in rend.items() if x}


def retire_pages(dossier, version, pages=None):
    """Ôte du vrai site les pages du gabarit supprimées dans l'éditeur (fiche « retiree »). L'accueil et la page d'erreur restent toujours."""
    pages = charge() if pages is None else pages
    otees = []
    for cle in sorted(pages):
        v, _, f = cle.partition("/")
        fiche = (pages[cle] or {}).get("page") or {}
        if v != version or not fiche.get("retiree") or f in ("index.html", "404.html") or not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,60}\.html", f):
            continue
        chemin = os.path.join(dossier, f)
        if os.path.exists(chemin):
            os.remove(chemin)
            otees.append(f)
    return otees


_VIDES = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class _Menu(HTMLParser):
    """Lit les menus d'une page (<nav> hors de son contenu) : leurs liens et, s'ils ont des sous-menus (listes imbriquées), les leurs."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.pile = []          # les balises ouvertes
        self.nav = None         # la profondeur du menu qu'on lit
        self.fini = False
        self.listes = 0         # les listes ouvertes dans le menu
        self.lien = None        # le lien en cours : [adresse, niveau, pile de textes]
        self.items = []
        self.menus = []         # les menus lus, dans l'ordre de la page

    def handle_starttag(self, tag, attrs):
        if tag in _VIDES:
            return
        a = dict(attrs)
        self.pile.append(tag)
        if self.fini:
            return
        if self.nav is None:
            if tag == "nav" and "main" not in self.pile and "mep-a" not in self.pile:
                self.nav = len(self.pile)
            return
        if self.lien is not None:
            self.lien[2].append([len(self.pile), "", a.get("aria-hidden") == "true"])
        elif tag in ("ul", "ol"):
            self.listes += 1
        elif tag == "a" and a.get("href") is not None:
            self.lien = [a["href"], 1 if self.listes > 1 else 0, [[len(self.pile), "", False]]]

    def handle_endtag(self, tag):
        if tag in _VIDES or tag not in self.pile:
            return
        while self.pile[-1] != tag:      # une balise restée ouverte
            self._ferme()
        self._ferme()

    def _ferme(self):
        n = len(self.pile)
        tag = self.pile.pop()
        if self.fini or self.nav is None:
            return
        if self.lien is not None and self.lien[2] and self.lien[2][-1][0] == n:
            _, texte, cache = self.lien[2].pop()
            if self.lien[2]:
                if not cache and not re.fullmatch(r"\s*\d+\s*[.)]?\s*", texte):      # ni les lettres doublées pour une animation, ni un numéro posé devant
                    self.lien[2][-1][1] += texte
            else:
                nom = re.sub(r"\s+", " ", texte).strip()
                if nom:
                    self.items.append((self.lien[0], self.lien[1], nom))
                self.lien = None
        elif tag in ("ul", "ol") and self.lien is None:
            self.listes -= 1
        if n == self.nav:           # le menu se ferme : on lit le suivant
            if self.items:
                self.menus.append(self.items)
            self.items, self.nav, self.listes, self.lien = [], None, 0, None

    def handle_data(self, data):
        if self.lien is not None and not self.fini and self.lien[2]:
            self.lien[2][-1][1] += data


def menu_version(dossier):
    """Le menu principal d'une version, tel que son gabarit l'a fait : [{ f (la page) ou href, l (le texte du lien), sous: [pareil] }].
    L'éditeur en tire le plan du site tant qu'on ne l'a pas changé (pages.js, planSite)."""
    accueil = os.path.join(dossier, "index.html")
    if not os.path.exists(accueil):
        return []
    lecteur = _Menu()
    try:
        lecteur.feed(open(accueil, encoding="utf-8").read())
    except Exception:
        return []
    meilleur, plus = [], 0
    for items in lecteur.menus:      # le menu du site est celui qui mène au plus de pages (le premier, à égalité) : même règle que mepMenu, dans applique.js
        menu, vus = [], set()
        for adresse, niveau, nom in items:
            f = adresse.split("#")[0].split("?")[0]
            f = "index.html" if f in ("", "./") else f[2:] if f.startswith("./") else f
            x = {"f": f, "l": nom} if re.fullmatch(r"[a-z0-9][a-z0-9-]{0,60}\.html", f) and not adresse.startswith("#") else {"href": adresse, "l": nom}
            if x.get("f"):
                if x["f"] in vus:
                    continue
                vus.add(x["f"])
            if niveau and menu:
                menu[-1].setdefault("sous", []).append(x)
            else:
                menu.append(x)
        if len(vus) > plus:
            meilleur, plus = menu, len(vus)
    return meilleur


def _meta(html, attr, nom, valeur):
    """Pose ou remplace <meta attr="nom" content="valeur"> dans l'en-tête de la page."""
    balise = f'<meta {attr}="{nom}" content="{E(valeur)}">'
    motif = re.compile(r'<meta %s="%s" content="[^"]*"\s*/?>' % (attr, re.escape(nom)))
    if motif.search(html):
        return motif.sub(lambda m: balise, html, count=1)
    return html.replace("</title>", "</title>" + balise, 1)


_VARS = r"\{(?:--(?:mep|g)-[a-z0-9-]+:[^;{}<>\\]*(?:;|(?=\})))*\}"
THEME = re.compile(r":root%s(?:@media \(min-width:761px\) and \(max-width:1100px\)\{:root%s\})?(?:@media \(max-width:760px\)\{:root%s\})?" % (_VARS, _VARS, _VARS))      # la seule forme acceptée pour la feuille d'un thème (cssTheme, dans theme.js)


def page_propre(html, fiche, la=None):
    """Ce que la fiche d'une page règle en plus (editeur/plus-page.js) : son titre et sa description dans un partage, sa langue, la couleur de la barre du
    navigateur, et l'adresse où elle envoie ses visiteurs. Passe après pose_site : la page l'emporte. la : les pages du dossier, pour ne pas envoyer vers une
    page qui n'y est plus (la page se montre alors). L'éditeur montre les pages dans un cadre : elles n'y envoient nulle part (self===top)."""
    dit = lambda c, forme: fiche[c] if isinstance(fiche.get(c), str) and re.fullmatch(forme, fiche[c], flags=re.S) else ""
    titre, desc, langue, teinte, vers = dit("ptitre", r".*\S.*"), dit("pdesc", r".*\S.*"), dit("langue", r"[a-z]{2,3}(-[A-Z]{2})?"), dit("teinte", r"#[0-9a-fA-F]{6}"), dit("renvoi", CIBLE)
    if titre:
        html = _meta(html if 'property="og:type"' in html else _meta(html, "property", "og:type", "website"), "property", "og:title", titre)
    if desc:
        html = _meta(html, "property", "og:description", desc)
    if langue:
        html = re.sub(r'(<html\b[^>]*?\blang=")[^"]*', lambda m: m.group(1) + langue, html, count=1)
    if teinte:
        html = _meta(html, "name", "theme-color", teinte)
    if vers and not vers.startswith("http"):
        page = vers.split("#")[0]
        vers = "../" + vers if not page.endswith(".html") else vers if la is None or page in la else ""
    if vers:
        ou = json.dumps(vers).replace("<", "\\u003c")
        html = html.replace("<head>", f'<head><script>if(self===top){{document.documentElement.style.visibility="hidden";setTimeout(function(){{document.documentElement.style.visibility=""}},4000);location.replace({ou})}}</script>'
                                      f'<noscript><meta http-equiv="refresh" content="0; url={E(vers)}"></noscript>', 1)
    return html


def regle_page(html, fiches):
    """Ce que l'éditeur règle pour la page elle-même (fiches : celle de toutes les pages, puis celle de la page) : son titre, sa description,
    son image de partage, « ne pas montrer dans Google », les polices ajoutées au site et son thème (couleurs et styles de texte)."""
    titre = desc = image = None
    cache = False
    polices = []
    theme = ""
    for f in fiches:
        if not f:
            continue
        theme = (f.get("theme") or {}).get("css") or theme
        titre = f.get("titre") or (f.get("nom") if f.get("cree") else None) or titre
        desc = f.get("desc") or desc
        image = f.get("image") or image
        cache = cache or bool(f.get("cache"))
        polices += [p for p in f.get("polices") or [] if p.get("n")]
    if titre:
        html = re.sub(r"<title>.*?</title>", lambda m: f"<title>{E(titre)}</title>", html, count=1, flags=re.S)
        if 'property="og:type"' not in html:
            html = _meta(html, "property", "og:type", "website")
        html = _meta(html, "property", "og:title", titre)
    if desc:
        html = _meta(_meta(html, "property", "og:description", desc), "name", "description", desc)
    if image:
        html = _partage(html, image)
    if cache:
        html = _meta(html, "name", "robots", "noindex")
    liens = "".join(balise_police(p) for p in polices)      # une balise par police : une police qui manque ne prive pas des autres
    if theme and THEME.fullmatch(theme):       # le thème du site : rien que des variables (couleurs, styles de texte), écrites par l'éditeur (cssTheme dans theme.js)
        liens += "<style data-mep-theme>" + theme + "</style>"
    elif theme:
        print("  thème ignoré : sa feuille n'a pas la forme attendue (des variables --mep-… dans :root)")
    return html.replace("</head>", liens + "</head>", 1) if liens else html


POLICES = os.path.join(HERE, "editeur", "polices")      # les polices du logiciel (voir editeur/polices.js)


def balise_police(p):
    """Une police ajoutée au site dans l'éditeur : { n } (du logiciel ; son dossier est copié par copie_polices), { n, f : [fichiers] } (à soi,
    dans fichiers/), ou une ancienne entrée { n, q } absente du logiciel : Google Fonts, avec ses graisses (« ital,wght@… »)."""
    nom = re.sub(r"[^A-Za-z0-9 _-]", "", p["n"]).strip()
    if p.get("f"):
        faces = "".join(f'@font-face{{font-family:"{nom}";font-style:{"italic" if x.get("i") else "normal"};font-weight:{x["w"] if re.fullmatch(r"[0-9]{1,4}( [0-9]{1,4})?", str(x.get("w"))) else "400"};'
                        f'font-display:swap;src:url("{x["u"]}")}}' for x in p["f"] if re.fullmatch(r"\.\./fichiers/[A-Za-z0-9._-]+", str(x.get("u"))))
        return f"<style data-mep-police>{faces}</style>" if faces else ""
    dossier = re.sub(r"\s+", "-", nom.lower())
    if os.path.isfile(os.path.join(POLICES, dossier, "police.css")):
        adresse = f"../polices/{dossier}/police.css"
    else:
        q = re.sub(r"[^a-z0-9,;@.]", "", p.get("q") or "")
        adresse = f"https://fonts.googleapis.com/css2?family={nom.replace(' ', '+')}{':' + q if q else ''}&display=swap"
    return f'<link rel="stylesheet" href="{E(adresse)}" data-mep-police>'


POLICES_PAGES = os.path.join(POLICES, "pages")      # celles que les gabarits demandent à Google, rapatriées par outils/polices_pages.py
PRECONNECT = re.compile(r'<link rel="preconnect" href="https://fonts\.(?:googleapis|gstatic)\.com"[^>]*>\n?')
LIEN_GOOGLE = re.compile(r'<link\b[^>]*href="(https://fonts\.googleapis\.com/css2\?[^"]+)"[^>]*>')


def adresses_google(html):
    return [a.replace("&amp;", "&") for a in LIEN_GOOGLE.findall(html)]


def police_page(adresse):
    import hashlib
    return os.path.join(POLICES_PAGES, hashlib.sha256(adresse.encode()).hexdigest()[:12] + ".css")


def polices_ici(dossiers):
    """Dans l'aperçu, que l'appli Mac garde sur l'ordinateur : les polices des gabarits viennent du logiciel et non de Google, pour s'afficher sans connexion."""
    manque = set()

    def lien(m):
        a = m.group(1).replace("&amp;", "&")
        f = police_page(a)
        if os.path.isfile(f):
            return f'<link rel="stylesheet" href="../editeur/polices/pages/{os.path.basename(f)}">'
        manque.add(a)
        return m.group(0)
    for d in dossiers:
        for f in os.listdir(d):
            if f.endswith(".html"):
                p = os.path.join(d, f)
                html = open(p, encoding="utf-8").read()
                neuf = LIEN_GOOGLE.sub(lien, html)
                if not adresses_google(neuf):      # plus rien à demander à Google : la page ne s'annonce pas chez lui non plus
                    neuf = PRECONNECT.sub("", neuf)
                if neuf != html:
                    with open(p, "w", encoding="utf-8") as s:
                        s.write(neuf)
    for a in sorted(manque):
        print("Police pas encore rapatriée (outils/polices_pages.py) :", a)


POLICE_MAIL = re.compile(r'url\("https?://[^"]*/polices/([a-z0-9-]+)/police\.css"\)')      # comme l'écrit MailsMoteur.compile


def copie_polices(out, dossiers):
    """Copie dans out/polices/ les polices du logiciel dont se servent les pages de ces dossiers et les mails du site, et elles seules."""
    import glob, shutil
    vues = set()
    for p in glob.glob(os.path.join(glob.escape(out), "mails", "*.json")):
        vues.update(POLICE_MAIL.findall(json.load(open(p, encoding="utf-8"))["html"]))
    for d in dossiers:
        for f in os.listdir(d):
            if f.endswith(".html"):
                vues.update(re.findall(r'href="(?:\.\./)?polices/([a-z0-9-]+)/police\.css"', open(os.path.join(d, f), encoding="utf-8").read()))
    for v in sorted(vues):
        if os.path.isdir(os.path.join(POLICES, v)):
            shutil.copytree(os.path.join(POLICES, v), os.path.join(out, "polices", v), dirs_exist_ok=True)


COMPOSANTS = os.path.join(HERE, "editeur", "composants")      # les composants libres, rangés avec le logiciel (voir editeur/composants.js)
COMPOSANT_PRIS = re.compile(r'data-cp=\\?"([a-z0-9]+)\\?" data-f=')      # une boîte qui charge des fichiers (écrite par cpBoite), dans la page ou dans son JSON


def composants_de(texte):
    """Les composants libres dont une page (ou une feuille) se sert : leurs noms de dossier."""
    return set(COMPOSANT_PRIS.findall(texte))


def copie_composants(out, dossiers):
    """Copie dans out/composants/ les composants libres dont se servent les pages de ces dossiers (avec leur licence), et eux seuls."""
    import shutil
    vus = set()
    for d in dossiers:
        for f in os.listdir(d):
            if f.endswith(".html"):
                vus |= composants_de(open(os.path.join(d, f), encoding="utf-8").read())
    for c in sorted(vus):
        if os.path.isdir(os.path.join(COMPOSANTS, c)):
            shutil.copytree(os.path.join(COMPOSANTS, c), os.path.join(out, "composants", c), dirs_exist_ok=True)


# Les filtres de la chaîne des retouches, tels que l'éditeur les écrit (filtreChaine dans editeur/moteur.js) : rien d'autre ne passe.
FILTRES = re.compile(r"(?:<filter id='mep-fx-[a-z0-9]+'(?: [a-zA-Z-]+='[^'<>]*')*>(?:<(?:/fe[A-Za-z]+|fe[A-Za-z]+(?: [a-zA-Z0-9-]+='[^'<>]*')*/?)>)*</filter>)+")
FILTRE_INTERDIT = re.compile(r"\s(?:on[a-z]+|href|xlink:href|style)=|feImage", re.I)


_BALISE = re.compile(r"<!--.*?-->|<![^>]*>|<(/?)([a-zA-Z][^\s/>]*)((?:[^>\"']|\"[^\"]*\"|'[^']*')*)>", re.S)
_ATTR = re.compile(r"""([^\s=\"'/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?""")
_BRUTES = {"script", "style", "textarea", "title"}                    # leur contenu n'est pas du HTML
_BLOCS = set("address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr main menu nav ol p pre section table ul".split())
_FERME = {"li": ({"li"}, {"ul", "ol", "menu"}), "dt": ({"dt", "dd"}, {"dl"}), "dd": ({"dt", "dd"}, {"dl"}), "option": ({"option"}, {"select", "datalist"}),
          "tr": ({"tr", "td", "th"}, {"table", "tbody", "thead", "tfoot"}), "td": ({"td", "th"}, {"tr"}), "th": ({"td", "th"}, {"tr"})}      # les balises que la suivante ferme, jusqu'où


_LIEU = re.compile(r"c:[\w-]+|(?:(?:c:[\w-]+|j:\d{4}-\d\d-\d\d[T\d:.Z+~-]*)>)?(?:[a-z][\w-]*:\d+>)*[a-z][\w-]*:\d+")      # un chemin : voir copies.js


class _Element:
    """Un élément d'une page, avec sa place dans le texte du fichier : [debut, dedans[ sa balise, [dedans, fond[ son contenu, [fond, fin[ sa fermeture."""
    __slots__ = ("tag", "brut", "parent", "enfants", "debut", "dedans", "fond", "fin", "jour")

    def __init__(self, tag, brut, parent, debut, dedans):
        self.tag, self.brut, self.parent, self.debut, self.dedans = tag, brut, parent, debut, dedans
        self.enfants, self.fond, self.fin, self.jour = [], dedans, dedans, ""
        if parent:
            parent.enfants.append(self)

    def lit(self, nom):
        for m in _ATTR.finditer(self.brut):
            if m.group(1).lower() == nom:
                return _html.unescape(next((x for x in m.groups()[1:] if x is not None), ""))
        return None

    def tous(self):
        for e in self.enfants:
            yield e
            yield from e.tous()

    def mots(self, html):
        """Ce qu'il dit, sans ses balises (ni les scripts)."""
        r, i = [], self.dedans
        for e in self.enfants:
            r.append(_html.unescape(re.sub(r"<!--.*?-->", "", html[i:e.debut], flags=re.S)))
            if e.tag not in ("script", "style") and not e.tag.startswith("mep-"):
                r.append(e.mots(html))
            i = e.fin
        r.append(_html.unescape(re.sub(r"<!--.*?-->", "", html[i:self.fond], flags=re.S)))
        return "".join(r)


def _arbre(html):
    """Lit une page (ou un morceau) comme le navigateur le ferait : la racine, dont les enfants sont les éléments du plus haut niveau."""
    racine = haut = _Element("", "", None, 0, 0)
    racine.fond = racine.fin = len(html)
    i = 0

    def ferme(jusqua, fond, fin):
        nonlocal haut
        while haut is not racine:
            e, haut = haut, haut.parent
            e.fond, e.fin = fond, fin if e is jusqua else fond
            if e is jusqua:
                return

    while True:
        m = _BALISE.search(html, i)
        if not m:
            break
        i = m.end()
        tag = (m.group(2) or "").lower()
        if not tag:
            continue
        if m.group(1):                # une fermeture : la plus proche balise ouverte du même nom
            e = haut
            while e is not racine and e.tag != tag:
                e = e.parent
            if e is not racine:
                ferme(e, m.start(), m.end())
            continue
        dessin = haut
        while dessin is not racine and dessin.tag not in ("svg", "math", "foreignobject"):
            dessin = dessin.parent
        dessin = dessin.tag in ("svg", "math")
        if not dessin:
            if tag in _BLOCS:         # un paragraphe ouvert se ferme de lui-même
                e = haut
                while e is not racine and e.tag not in ("p", "button", "td", "th", "caption", "object"):
                    e = e.parent
                if e.tag == "p":
                    ferme(e, m.start(), m.start())
            if tag in _FERME:
                ici, borne = _FERME[tag]
                e, vu = haut, None
                while e is not racine and e.tag not in borne:
                    if e.tag in ici:
                        vu = e
                    e = e.parent
                if vu:
                    ferme(vu, m.start(), m.start())
        e = _Element(tag, m.group(3), haut, m.start(), m.end())
        if (dessin and m.group(3).rstrip().endswith("/")) or (not dessin and tag in _VIDES):
            continue
        if not dessin and tag in _BRUTES:
            f = re.compile(r"</%s\s*>" % tag, re.I).search(html, i)
            e.fond, e.fin = (f.start(), f.end()) if f else (len(html), len(html))
            i = e.fin
            continue
        haut = e
    ferme(None, len(html), len(html))
    return racine


def _corps(racine):
    return next((e for e in racine.tous() if e.tag == "body"), racine)


def _nomme_dates(racine):
    """Le nom de chaque date d'une liste : son jour, et son rang parmi celles du même jour (nommeDates, dans copies.js)."""
    vus = {}

    def va(e, nav):
        for x in e.enfants:
            dedans = nav or x.tag == "nav" or x.tag.startswith("mep-") or x.lit("data-mep-c") is not None
            if x.tag == "li" and not dedans:
                suite = list(x.tous())
                quand = [t.lit("datetime") for t in suite if t.tag == "time" and t.lit("datetime") is not None]
                j = x.lit("data-iso") or (quand[0] if len(quand) == 1 else "")
                if re.fullmatch(r"\d{4}-\d{2}-\d{2}[T\d:.Z+-]*", j or "") and not any(t.tag == "li" for t in suite):
                    vus[j] = vus.get(j, 0) + 1
                    x.jour = f"{j}~{vus[j]}" if vus[j] > 1 else j
            va(x, dedans)
    va(racine, False)


def nomme_dates(html):
    """Écrit ces noms dans la page (data-mep-j) : les réglages des dates s'accrochent à eux, pas à un rang qui change quand une date passe."""
    racine = _arbre(html)
    _nomme_dates(racine)
    for e in sorted((e for e in racine.tous() if e.jour), key=lambda e: -e.debut):
        i = e.debut + 1 + len(e.tag)
        html = html[:i] + f' data-mep-j="{E(e.jour)}"' + html[i:]
    return html


def ecrit_copies(html, copies):
    """Écrit dans la page les copies d'éléments du site faites dans l'éditeur, chacune à côté de ce qu'elle suit. copies : voir P.cop dans
    copies.js, dont lieuDe fait le même calcul (partout en plus : une copie d'une zone commune à toutes les pages). Rend la page et, pour le
    script de la page (mepCopies, dans applique.js), les copies qu'elle contient : [{ id }]."""
    docs = {"": (html, _arbre(html))}                                 # la page, puis chaque copie : (son HTML, son arbre)
    _nomme_dates(docs[""][1])
    racines = {"": _corps(docs[""][1])}
    modeles, ajouts, zones = {}, {}, {}                               # ajouts : { (page ou copie, place dans son texte): [ce qui s'y écrit] }
    auj = datetime.date.today().isoformat()

    def pareils(e, tag):
        return [x for x in e.enfants if x.tag == tag]

    def element(ou, pas):
        e = racines[ou]
        if pas and pas[0].startswith("j:"):                           # à l'intérieur d'une date de l'agenda, où qu'elle soit maintenant
            e, pas = next((y for y in e.tous() if y.jour == pas[0][2:]), None), pas[1:]
        for p in pas if e else ():
            tag, k = p.split(":")
            l = pareils(e, tag)
            if not 0 < int(k) <= len(l):
                return None
            e = l[int(k) - 1]
        return e

    def bref(ou, e):
        return re.sub(r"[\s\ufeff]+", "", e.mots(docs[ou][0]))[:60]

    def avant_zone(ou, z):
        l = z.parent.enfants if z.parent else []
        i = l.index(z) if z in l else 0
        return bref(ou, l[i - 1]) if i > 0 else ""

    def telle(z, p):
        if p not in modeles:
            q = _arbre(p).enfants[0]
            modeles[p] = (q.tag, q.lit("class") or "")
        return bool(z) and z.tag == modeles[p][0] and (z.lit("class") or "") == modeles[p][1]

    def met(ou, place, quoi, tete=False):
        l = ajouts.setdefault((ou, place), [])
        l.insert(0, quoi) if tete else l.append(quoi)

    def jour_copie(id):
        r = racines[id]
        quand = [t.lit("datetime") for t in r.tous() if t.tag == "time" and t.lit("datetime") is not None]
        j = r.lit("data-iso") or (quand[0] if len(quand) == 1 else "")
        return j[:10] if re.match(r"\d{4}-\d{2}-\d{2}", j or "") else ""

    def dates(u):
        """Les dates d'une liste, dans l'ordre de la page : (jour, élément ou identifiant de copie)."""
        r, bouts = [], {e.debut: e for e in pareils(u, "li")}
        for place in sorted({p for e in bouts.values() for p in (e.debut, e.fin)} | {u.fond}):
            r += [(jour_copie(y[1]), y[1]) for y in ajouts.get(("", place), []) if y[0] == "copie" and racines[y[1]].tag == "li"]
            if place in bouts:
                r.append((bouts[place].jour[:10], bouts[place]))
        return [x for x in r if x[0]]

    def jour_passe(x):
        r = racines[x["id"]]
        j = jour_copie(x["id"]) if r.tag == "li" and r.lit("data-iso") is None else ""      # data-iso : un script du gabarit la retire lui-même
        return j if j and j < auj else ""

    def dates_passees(x, z):
        """La liste des dates passées où va une date ajoutée dont le jour est passé (de son année, s'il y en a une par année)."""
        j = jour_passe(x)
        jours = lambda u: [e.jour[:10] for e in pareils(u, "li") if e.jour]
        if not j or (z and (not jours(z) or min(jours(z)) < auj)):
            return None
        for u in racines[""].tous():
            if u is not z and telle(u, x["p"]) and jours(u) and max(jours(u)) < auj:
                titre = avant_zone("", u)
                if not re.fullmatch(r"\d{4}", titre) or titre == j[:4]:
                    return u
        return None

    def lieu(x, n=0):
        """Où elle va : (partie avec les dates passées, "copie", une autre copie, avant elle) ; (…, "texte", page ou copie, place, en tête de ce qui s'y
        écrit) ; (…, "zone", son chemin, page ou copie, place, en tête). Rien : elle n'a plus de place."""
        pas = x["v"].split(">")
        tag, k = pas.pop().split(":", 1)
        if tag == "c":                # juste après une autre copie. Si l'une des deux est partie avec les dates passées, à partir de ce que suivait l'autre
            y, la = toutes.get(k), k in posees
            l = lieu(dict(x, **{q: y.get(q) for q in ("v", "av", "j", "js")}), n + 1) if y and n < 900 and (not la or posees[k] or jour_passe(x)) else None
            return (False, "copie", k, False) if la and not posees[k] and not (l and l[0]) else l
        ou, dans = ("", pas)
        if dans and dans[0].startswith("c:"):
            ou, dans = dans[0][2:], dans[1:]
            if ou not in posees:
                return None
        z, h, a = element(ou, dans), None, None
        if x.get("p"):
            a = element(ou, dans[:-1])
            if not (telle(z, x["p"]) and (x.get("t") is None or avant_zone(ou, z) == x["t"])):
                l = a.enfants if a else []
                h = next((y for y in l if bref(ou, y) == x["t"]), None) if x.get("t") else None
                loin = next((y for y in racines[""].tous() if telle(y, x["p"]) and avant_zone("", y) == x["t"]), None) if not h and x.get("t") and not ou else None
                if h:
                    suit = l[l.index(h) + 1] if l.index(h) + 1 < len(l) else None
                    z = suit if telle(suit, x["p"]) else None
                elif loin:            # le même titre, ailleurs dans la page : les années de l'agenda, quand une autre s'y ajoute
                    z = loin
                elif not telle(z, x["p"]):
                    z = next((y for y in l if telle(y, x["p"])), None)
            u = dates_passees(x, z)
            if u:
                l, j = dates(u), jour_passe(x)
                g = [y for y in l if not isinstance(y[1], str)]
                monte = g[0][0] < g[-1][0]
                de = next((y[1] for y in l if (y[0] > j if monte else y[0] < j)), None)
                de, av = (de, True) if de else (l[-1][1], False)
                return (True, "copie", de, av) if isinstance(de, str) else (True, "texte", "", de.debut if av else de.fin, not av)
            if not z:                 # plus de zone pareille : elle est refaite
                if x.get("partout"):
                    return None
                haut = list(dans[:-1])
                while not a and haut:
                    haut.pop()
                    a = element(ou, haut)
                return (False, "zone", ">".join(pas), ou, h.fin if h else a.fond, bool(h)) if a else None
        if not z:
            if x.get("partout") or ou or (dans and dans[0].startswith("j:")):
                return None
            haut = list(dans)
            while not z and haut:
                haut.pop()
                z = element(ou, haut)
        l = pareils(z, tag)
        le = lambda j: next((y for y in l if y.jour == j), None) if j else None
        de, av = le(x.get("j")), bool(x.get("av"))
        if x.get("j") and not de and le(x.get("js")):
            de, av = le(x["js"]), True
        if not de and l and tag != "rien":
            de = l[min(int(k), len(l)) - 1]
        return (False, "texte", ou, de.debut if av else de.fin, not av) if de else (False, "texte", ou, z.fond, False)

    toutes, posees = {}, {}           # posees : { une copie déjà rangée : partie avec les dates passées }
    for x in copies:
        id, h, p = str(x.get("id") or ""), x.get("h") or "", x.get("p") or ""
        if id not in toutes and _LIEU.fullmatch(str(x.get("v"))) and re.fullmatch(r"[\w-]+", id) and f'data-mep-c="{id}"' in h:
            toutes[id] = dict(x, p=p if re.fullmatch(r"<([a-zA-Z][\w-]*)(?:[^>\"']|\"[^\"]*\"|'[^']*')*></\1>", p) else "")
            docs[id] = (h, _arbre(h))
            racines[id] = docs[id][1].enfants[0]
    for id, x in toutes.items():
        l = lieu(x)
        if not l:
            continue
        posees[id], quoi = l[0], ("copie", id)
        if l[1] == "texte":
            met(l[2], l[3], quoi, l[4])
        elif l[1] == "zone":
            if l[2] not in zones:
                zones[l[2]] = {"p": x["p"], "dedans": []}
                met(l[3], l[4], ("zone", l[2]), l[5])
            zones[l[2]]["dedans"].append(quoi)
        else:                         # juste après une copie, donc avant celles qui la suivaient ; ou juste avant
            suite = next(y for y in list(ajouts.values()) + [z["dedans"] for z in zones.values()] if ("copie", l[2]) in y)
            suite.insert(suite.index(("copie", l[2])) + (0 if l[3] else 1), quoi)
    poses = [{"id": id} for id in posees]

    def rend(ou):
        texte, r, i = docs[ou][0], [], 0
        for place in sorted(p for (o, p) in ajouts if o == ou):
            r += [texte[i:place]] + [bout(y) for y in ajouts[(ou, place)]]
            i = place
        return "".join(r + [texte[i:]])

    def bout(y):
        if y[0] == "copie":
            return rend(y[1])
        z = zones[y[1]]
        m = re.match(r"<([a-zA-Z][^\s/>]*)", z["p"])
        ouvre = z["p"][:_arbre(z["p"]).enfants[0].dedans]
        return ouvre[:m.end()] + f' data-mep-z="{E(y[1])}"' + ouvre[m.end():] + "".join(bout(q) for q in z["dedans"]) + f"</{m.group(1)}>"

    return rend(""), poses


_MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()
_JOURS = "lundi mardi mercredi jeudi vendredi samedi dimanche".split()


def _vif(mot, d, fr):
    """La valeur d'un mot entre accolades le jour de la mise en ligne, comme MepVif.valeur (editeur/plus-vif.js) ; None s'il n'en est pas un."""
    import datetime, unicodedata
    t = re.sub(r"[\u0300-\u036f]", "", unicodedata.normalize("NFD", mot.lower()))
    t = re.sub(r"\s+", " ", t).strip()
    m = re.fullmatch(r"(annee|saison) ?(?:([+-]) ?(\d{1,3}))?", t)
    if m:
        a = d.year + (int(m.group(2) + m.group(3)) if m.group(2) else 0)
        return str(a) if m.group(1) == "annee" else f"{a - (d.month < 8)}-{a - (d.month < 8) + 1}"
    court, rang = f"{d.day:02d}.{d.month:02d}.{d.year}", "1er" if d.day == 1 else str(d.day)
    simples = {"date": f"{rang} {_MOIS[d.month - 1]} {d.year}" if fr else court, "date longue": f"{_JOURS[d.weekday()]} {rang} {_MOIS[d.month - 1]} {d.year}" if fr else court,
               "date courte": court, "jour": _JOURS[d.weekday()] if fr else "", "mois": _MOIS[d.month - 1] if fr else str(d.month), "heure": "", "bonjour": "Bonjour" if fr else ""}
    if t in simples:
        return simples[t]
    m = re.fullmatch(r"(delai|jours avant|jours depuis|ans depuis) (?:le )?(.+)", t)
    q = m and (re.fullmatch(r"(\d{1,2})[./-](\d{1,2})[./-](\d{4})", m.group(2)) or re.fullmatch(r"(\d{4})(?:-(\d{1,2})-(\d{1,2}))?", m.group(2)))
    if not q:
        return None
    x = [int(v or 1) for v in q.groups()]
    try:
        x = datetime.date(*(x if len(q.group(1)) == 4 else x[::-1]))
    except ValueError:
        return None
    n = (x - d).days
    if m.group(1) == "delai":
        if not fr:
            return f"{x.day:02d}.{x.month:02d}.{x.year}"
        return {-2: "avant-hier", -1: "hier", 0: "aujourd'hui", 1: "demain", 2: "après-demain"}.get(n) or (f"dans {n} jours" if n > 0 else f"il y a {-n} jours")
    return str(max(0, n if m.group(1) == "jours avant" else -n if m.group(1) == "jours depuis" else d.year - x.year - ((d.month, d.day) < (x.month, x.day))))


def vivants(h, fr=True, jour=None):
    """Le HTML d'un objet, ses « {année} » remplacés par leur valeur du jour : ce que lisent Google et qui n'a pas JavaScript. Le script de la page les remet à jour chez le visiteur."""
    import datetime
    if "{" not in h:
        return h
    d = jour or datetime.date.today()

    def texte(t):
        vu = []

        def mot(m):
            v = _vif(m.group(1).replace("&nbsp;", " "), d, fr)
            if v is None:
                return m.group(0)
            vu.append(1)
            return E(v[:1].upper() + v[1:] if m.group(1).strip()[:1].isupper() else v)
        r = re.sub(r"\{([^{}<>\n]{2,60})\}", mot, t)
        return f'<mep-v data-v="{t.replace(chr(34), "&quot;")}">{r}</mep-v>' if vu else t

    r, i, sourd = [], 0, ""
    for m in _BALISE.finditer(h):
        r += [h[i:m.start()] if sourd else texte(h[i:m.start()]), m.group(0)]
        i, nom = m.end(), (m.group(2) or "").lower()
        if sourd and m.group(1) and nom == sourd:
            sourd = ""
        elif not sourd and not m.group(1) and nom in ("script", "style", "textarea", "option", "title"):
            sourd = nom
    return "".join(r) + (h[i:] if sourd else texte(h[i:]))


def ecrit_sections(html, data):
    """Sur une page vierge, écrit les sections ajoutées et leurs objets dans le fichier, dans l'ordre où mepOrdonne (applique.js) les rangerait.
    Leur place est en CSS (voir declAccroche dans moteur.js) : rien n'attend le script. Rend la page, ou None si elle ne s'y prête pas."""
    secs = [x for x in data["sections"] if not x.get("fen")]      # une fenêtre surgissante n'est pas dans le fil de la page : c'est le script de la page qui la pose
    debut = '<main id="mep-page">'
    if debut not in html or not secs or any(x.get("dans") != "#mep-page" for x in secs):
        return None
    ou, collees = html.index(debut), []      # collees : les morceaux du site copiés d'une autre page (ecrit_copies)
    if html[ou + len(debut):].startswith("</main>"):
        fin = ou + len(debut)
    else:
        page = next(e for e in _arbre(html).tous() if e.debut == ou)
        fin = page.fond
        if any(e.lit("data-mep-c") is None for e in page.enfants):
            return None
        collees = [{"id": "c:" + e.lit("data-mep-c"), "copie": html[e.debut:e.fin]} for e in page.enfants]
    par_id = {**{"s:" + x["id"]: x for x in secs}, **{x["id"]: x for x in collees}}
    milieu = []
    for v in (data.get("ordre") or {}).get("#mep-page") or []:
        x = par_id.get(v) if isinstance(v, str) else None
        if x and not x.get("place") and x not in milieu:
            milieu.append(x)
    milieu += [x for x in collees if x not in milieu]
    suite = ([x for x in secs if x.get("place") == "haut"] + milieu
             + [x for x in secs if not x.get("place") and x not in milieu] + [x for x in secs if x.get("place") == "bas"])
    poses = [a for a in data["ajouts"] if not a.get("libre")]
    vifs, fr = set(data.get("vifs") or []), not re.search(r'<html\b[^>]*\blang="(?!fr)[a-z]', html[:2000])

    def balise(a):                 # une boîte conteneur porte la balise de chacun de ses objets, après son lien ; un module (onglets, accordéon…), celle de ses zones, chacune dans la case qu'il lui garde (editeur/zones.js)
        siens, corps = [b for b in poses if b.get("dans") == f'mep-a[data-id="{a["id"]}"]'], a.get("html", "")
        if f'mep-a[data-id="{a["id"]}"]' in vifs:
            corps = vivants(corps, fr)
        corps = re.sub(r'^<div role="heading" aria-level="([1-3])">(.*)</div>$', r'<div><h\1 style="all:unset;display:contents">\2</h\1></div>', corps, flags=re.S)      # le rôle d'un texte ajouté : une vraie balise de titre, sans rien de son allure d'origine
        if a["type"] == "boite":
            corps += "".join(balise(b) for b in siens)
        for b in siens if a["type"] != "boite" else []:
            case = f'data-z="{E(b["id"])}">'
            corps = corps.replace(case, case + balise(b), 1)
        return f'<mep-a data-id="{E(a["id"])}" data-type="{E(a["type"])}" data-pose>{corps}</mep-a>'

    corps = ""
    for x in suite:
        if "copie" in x:
            corps += x["copie"]
            continue
        cle = f'mep-s[data-id="{x["id"]}"]'
        dedans = "".join(balise(a) for a in poses if a.get("dans") == cle)
        corps += f'<mep-s data-id="{E(x["id"])}">{dedans}</mep-s>'
    return html[:ou + len(debut)] + corps + html[fin:]


SOCLE = re.compile(r"/\*mepw-socle\*/.*?/\*mepw-socle-fin\*/", re.S)


def socle_une_fois(parts):
    """Le style des entrées de la page (le site, puis la page) : le socle des éléments tout faits (elements.js), que chaque entrée écrit,
    une seule fois et en tête. Répété plus loin, il passerait après les règles propres aux éléments de l'entrée du site et les défairait.
    Le plus long : celui d'une entrée dont un module a des zones épargne en plus les objets posés dedans (cssElements, dans elements.js)."""
    socle = max((m.group(0) for m in (SOCLE.search(p) for p in parts) if m), key=len, default="")
    return socle + "".join(SOCLE.sub("", p) for p in parts)


def besoins_blocs(js):
    """Les morceaux d'un script marqués « /*[nom]*/ … /*[/nom]*/ », et de quels autres chacun a besoin : « /*[nom autre…]*/ »."""
    return {n: b.split() for n, b in re.findall(r"/\*\[([\w-]+)((?: [\w-]+)*)\]\*/", js)}


def blocs(js, garde, tous=None):
    """Un script du site, allégé : les morceaux marqués dont le nom n'est pas dans garde n'y sont plus, sauf ceux dont les gardés ont besoin.
    tous : les besoins, quand les morceaux sont répartis en plusieurs fichiers."""
    besoins = besoins_blocs(js) if tous is None else tous
    garde, suite = set(), list(garde)
    while suite:
        n = suite.pop()
        if n not in garde:
            garde.add(n)
            suite += besoins.get(n, [])
    if tous is not None and not garde & set(besoins_blocs(js)):
        return ""      # rien de ce fichier ne sert ici
    return re.sub(r"/\*\[([\w-]+)((?: [\w-]+)*)\]\*/\n?(.*?)/\*\[/\1\]\*/\n?", lambda m: m.group(3) if m.group(1) in garde else "", js, flags=re.S)


# Les fichiers qui dessinent les décors et les dessins animés, dans l'ordre où ils se chargent (editeur/index.html, editeur/fabrique/ouvrier.mjs).
SCENES = ("anime-scenes.js", "anime-persos.js", "anime-pliages.js", "anime-objets.js", "anime-signes.js")


PASSAGES_RYTHMES = ("doux", "regulier", "vif", "lance", "ressort", "rebond", "saccade")
PASSAGE_AVANT = re.compile(r"@view-transition\{navigation:auto\}::view-transition.*?::view-transition-new\(\*\)\{animation:none!important\}\}", re.S)      # le CSS des passages réglés avant le 2027-01-02 (ils étaient dans « Toute la page »)


def passage_de(entree, connus):
    """Le passage d'une page à l'autre noté dans une entrée (editeur/passages.js) : (le passage, sûr : rien que des noms, des nombres et des couleurs
    connus ; ou rien), (est-ce qu'il y en a un de noté, « aucun » compris). Ceux d'avant la fenêtre « Passages » sont dans « Toute la page »."""
    e = entree or {}
    p = (e.get("page") or {}).get("passage") or ((((e.get("el") or {}).get("body") or {}).get("c") or {}).get("pas"))
    if not isinstance(p, dict):
        return None, False
    nombre = lambda v, a, b: max(a, min(b, round(float(v)))) if re.fullmatch(r"-?\d+(\.\d+)?", str(v)) else None
    r = {k: nombre(p.get(k), a, b) for k, a, b in (("d", 50, 6000), ("n", 1, 900), ("a", 0, 300), ("g", 0, 99999))}
    r["t"] = p.get("t") if p.get("t") in connus or p.get("t") == "hasard" else None
    r["s"] = p.get("s") if p.get("s") in ("g", "b", "h") else None
    r["r"] = p.get("r") if p.get("r") in PASSAGES_RYTHMES else None
    r["x"] = str(p["x"])[:80] if p.get("x") else None
    teintes_ = [c if isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c) else "" for c in (p.get("cs") or [p.get("c")])[:4]]
    r["cs"] = teintes_ if any(teintes_) else None
    if r["t"] == "hasard":
        r["l"] = [x for x in p.get("l") or [] if x in connus]
        r["t"] = "hasard" if r["l"] else None
    return ({k: v for k, v in r.items() if v is not None} if r["t"] else None), bool(p.get("t"))


def ouverture_de(entree, connus, passages):
    """L'ouverture notée dans une entrée (editeur/ouvertures.js) : (l'ouverture, sûre, ou rien), (est-ce qu'il y en a une de notée, « aucune » compris)."""
    p = ((entree or {}).get("page") or {}).get("ouverture")
    if not isinstance(p, dict):
        return None, False
    if p.get("t") not in connus:
        return None, bool(p.get("t"))
    nombre = lambda v, a, b: max(a, min(b, round(float(v)))) if re.fullmatch(r"-?\d+(\.\d+)?", str(v)) else None
    r = {k: nombre(p.get(k), a, b) for k, a, b in (("v", 25, 300), ("a", 0, 300), ("n", 1, 60), ("g", 0, 99999))}
    r.update(t=p["t"], q=p.get("q") if p.get("q") in ("jour", "une", "tous") else None, at=1 if p.get("at") else None)
    r["x"], r["e"] = (re.sub(r"\s+", " ", str(p.get(k) or "")).strip()[:n] or None for k, n in (("x", 120), ("e", 40)))
    r["f"] = p.get("f") if re.fullmatch(r"[\w .&'-]{1,60}", str(p.get("f") or "")) else None
    cs = [c if isinstance(c, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", c) else "" for c in (p.get("cs") or [])[:4]]
    r["cs"] = cs if any(cs) else None
    r["i"] = [u for u in p.get("i") or [] if isinstance(u, str) and re.fullmatch(r"(\.\./photos/|https?://)[^\s\"'<>\\\\]+", u)][:20] or None
    r["p"] = passage_de({"page": {"passage": p.get("p")}}, passages)[0]
    return {k: v for k, v in r.items() if v is not None}, True


def pose_passage(html, version, page, pages):
    """Comment une page du site laisse la place à la suivante : une « transition de vue » entre deux documents (Chrome 126, Safari 18.2 ; ailleurs la page
    change simplement). Dès qu'une page de la version a un passage, toutes le permettent, car il faut l'accord de celle qu'on quitte et de celle où l'on
    arrive ; c'est la page où l'on arrive qui dit lequel (editeur/passage.js, dans l'en-tête, avec les seuls passages dont elle a besoin)."""
    du_site = [e or {} for k, e in pages.items() if k.startswith(version + "/")]
    if not any((e.get("page") or {}).get("passage") or (e.get("page") or {}).get("ouverture") or "pas" in ((e.get("el") or {}).get("body") or {}).get("c", {}) for e in du_site):
        return html
    lis = lambda n: re.sub(r"^/\*.*?\*/\n", "", open(os.path.join(HERE, "editeur", n), encoding="utf-8").read(), count=1, flags=re.S)
    dit = lambda v: json.dumps(v, ensure_ascii=False).replace("<", "\\u003c")
    marques = lambda js: set(re.findall(r"/\*\[(\w+)\]\*/", js))
    js, js_o = lis("passage.js"), lis("ouverture.js")
    connus, scenes = marques(js) - {"site", "appli", "echange"}, marques(js_o) - {"site"}
    du_lot = lambda p: p["l"] if p and p["t"] == "hasard" else [p["t"]] if p else []
    site_, moi = pages.get(f"{version}/*"), pages.get(f"{version}/{page}")
    o, note_o = ouverture_de(moi, scenes, connus)
    o = o if note_o else ouverture_de(site_, scenes, connus)[0]
    passe = any(passage_de(e, connus)[0] for e in du_site)
    if not passe and not o:
        return html
    garde, tete, appels = set(), "", ""
    if passe:
        p, note = passage_de(moi, connus)
        p = p if note else passage_de(site_, connus)[0]
        tous = ((site_ or {}).get("page") or {}).get("passage") or {}
        S = {k: 1 for k in ("h", "ph") if tous.get(k)}
        if tous.get("q") == "menu":
            S["q"] = "menu"
        if tous.get("rv") == 0:
            S["rv"] = 0
        nom = ((moi or {}).get("page") or {}).get("nom")
        if nom:
            S["nom"] = str(nom)[:80]
        garde |= {"site"} | set(du_lot(p))
        appels += f"MepPassage.site({dit(p)},{dit(S)});"
        tete += "<style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>"
        if S.get("ph") and "</body>" in html:      # la photo d'arrivée doit être dans la page avant qu'elle se montre : elle attend d'être lue jusqu'au bout
            tete += '<link rel="expect" href="#mep-fin" blocking="render">'
            html = html.replace("</body>", '<i id="mep-fin" hidden></i></body>', 1)
    if o:
        if o.get("p"):
            garde |= {"echange"} | set(du_lot(o["p"]))
        appels += f"MepOuverture.site({dit(o)},{dit({'nom': nom_du_site(html, page, pages), **({'k': f'-{version}/{page[:-5]}', 's': '-' + version} if note_o else {'k': '-' + version})})});"
    corps = (blocs(js, garde) if garde else "") + (blocs(js_o, {"site", o["t"]}) if o else "")
    return html.replace("</head>", f"{tete}<script>{corps}{appels}</script></head>", 1)


def nom_du_site(html, page, pages):
    """Le nom que montre une ouverture sans texte à elle (le même que nomSite, editeur/ouvertures.js) : celui de « Tout le site », sinon celui que dit la page,
    sans ce qui le suit (« Cie X – Cirque »)."""
    bouts = lambda t: re.split(r"\s[|·–—-]\s", re.sub(r"\s+", " ", _html.unescape(t)).strip())
    m = re.search(r"<title>(.*?)</title>", html, flags=re.S)
    return (reglages_site(pages)["site"]["nom"] or bouts(_lit(html, "property", "og:site_name") or "")[0] or bouts(m.group(1) if m else "")[0 if page == "index.html" else -1] or "Bonjour").strip()[:120]


def pose(html, version, page, pages=None, commune="", la=None):
    """Rend la page avec sa mise en page (ou telle quelle s'il n'y en a pas). commune : voir pose_site ; la : voir page_propre."""
    pages = charge() if pages is None else pages
    entrees = [p for p in (pages.get(f"{version}/*"), pages.get(f"{version}/{page}")) if p]
    site = reglages_site(pages)["site"]
    mail = (lambda t: re.sub(r"(?<![\w.+-])%s(?![\w-]|\.\w)" % re.escape(MAIL), lambda m: site["mail"], t)) if MAIL and site["mail"] else (lambda t: t)      # l'adresse entière, jamais un bout d'une autre
    html = mail(html)         # avant les textes changés dans l'éditeur, qui portent déjà la bonne
    fiche = (pages.get(f"{version}/{page}") or {}).get("page") or {}
    html = page_propre(pose_site(regle_page(html, [p.get("page") for p in entrees]), page, fiche, site, commune), {} if page == "404.html" else fiche, la)
    html = pose_passage(html, version, page, pages)
    commun, moi = pages.get(f"{version}/*"), pages.get(f"{version}/{page}") or {}
    outs = []
    for p in entrees:
        if not p.get("out"):
            continue
        outs.append(p["out"])
        if p is commun:       # ce qui vaut pour toutes les pages, sauf ce que celle-ci a à elle : « Toute la page » rubrique par rubrique, et les éléments réglés à part (portee.js)
            miennes = (moi.get("out") or {}).get("propres") or []
            outs += [o for part, o in (p["out"].get("corps") or {}).items() if part not in miennes]
            outs += [o for s, o in (p["out"].get("apart") or {}).items() if s not in (moi.get("el") or {})]
    menu = next((o["menu"] for o in outs if o.get("menu")), None)      # le plan du site, quand il n'est plus celui du gabarit
    if not menu and not any(o.get(k) for o in outs for k in ("textes", "attrs", "dessins", "ajouts", "css", "anim", "sections", "copies", "ordre", "filtres", "tab", "fige", "decors", "souris", "photos", "filp", "suites", "prot")):
        return html         # rien à poser (seulement un titre, une description ou des polices) : la page n'a besoin ni de style ni de script
    css = BASE_CSS + socle_une_fois([o.get("css", "") for o in outs])
    css = PASSAGE_AVANT.sub("", css)
    css = css.replace("mep-a .mepw{position:relative;display:block;", ":where(mep-a) .mepw{position:relative;display:block;")      # le socle des éléments écrit avant le 2026-12-30 : voir CSS_ELEMENTS.base (elements.js)
    data = {"textes": {}, "attrs": {}, "ajouts": [], "anim": []}
    for o in outs:
        data["textes"].update(o.get("textes", {}))
        data["attrs"].update(o.get("attrs", {}))
        data["ajouts"] += o.get("ajouts", [])
        data["anim"] += o.get("anim", [])
        if o.get("dessins"):
            data.setdefault("dessins", {}).update(o["dessins"])      # les dessins du gabarit redessinés ou remplacés (mepDessin, dans applique.js)
        if o.get("fixes"):
            data.setdefault("fixes", []).extend(o["fixes"])      # les images de fond qui restent en place : le script pose leur calque (mepFixes, dans applique.js)
        if o.get("decors"):
            data.setdefault("decors", []).extend(o["decors"])      # les décors qui bougent (editeur/anime-decor.js)
        if o.get("souris"):
            data.setdefault("souris", []).extend(o["souris"])      # ce qui répond à la souris (editeur/anime-souris.js)
        if o.get("photos"):
            data.setdefault("photos", []).extend(o["photos"])      # les photos vivantes (editeur/anime-photo.js)
        if o.get("filp"):
            data["filp"] = o["filp"]      # le fil de la page (editeur/anime-fil.js) : un seul, celui de la page passe devant le commun
        if o.get("suites"):
            data.setdefault("suites", []).extend(o["suites"])      # d'une section à l'autre (editeur/anime-suite.js)
        if o.get("prot"):
            data["prot"] = 1      # les images ne s'enregistrent plus d'un clic droit (applique.js)
        if o.get("fonds"):
            data.setdefault("fonds", []).extend(o["fonds"])      # les images de fond zoomées : le script mesure leur cadre
        if o.get("quand"):
            data.setdefault("quand", {}).update(o["quand"])      # ce qui ne se montre qu'à certains moments : c'est le script qui regarde l'heure (mepPlus, dans plus-vivant.js)
        if o.get("plus"):
            data.setdefault("plus", {}).update(o["plus"])      # une bulle, « Lire la suite », un texte à la largeur de son cadre (mepObjets, dans plus-objets.js)
        if o.get("vifs"):
            data.setdefault("vifs", []).extend(o["vifs"])      # les textes qui se mettent à jour seuls : « {année} », « {délai 12.05.2027} » (MepVif, dans plus-vif.js)
        if o.get("courbes"):
            data.setdefault("courbes", {}).update(o["courbes"])      # les textes sur une courbe, les lettres posées une à une (plus-courbe.js)
        if o.get("tenus"):
            data.setdefault("tenus", []).extend(o["tenus"])      # ce qui tourne en 3D sous la souris (mepPlus)
        if o.get("sections"):
            data.setdefault("sections", []).extend(o["sections"])
        if o.get("ordre"):
            data.setdefault("ordre", {}).update(o["ordre"])
        if o.get("tab"):          # les éléments du gabarit déplacés : leur place sur tablette dépend de la façon dont la page s'y range (mepTablette, dans applique.js)
            data.setdefault("tab", {}).update(o["tab"])
    copies = [dict(x, h=mail(x.get("h") or ""), **({"partout": 1} if p is pages.get(f"{version}/*") else {})) for p in entrees for x in (p.get("out") or {}).get("copies") or []]
    if copies:                # les copies d'éléments du site s'écrivent dans la page même : les scripts du gabarit les trouvent comme le reste
        html, posees = ecrit_copies(html, copies)
        if posees:
            data["copies"] = posees
    if "data-mep-j=" in css.replace('\\"', '"') or "data-mep-j=" in json.dumps(outs, ensure_ascii=False).replace('\\"', '"'):
        html = nomme_dates(html)
    if data.get("sections") and '<main id="mep-page">' in html:      # une page composée ici : un en-tête, un pied de page communs vont dans sa zone, même posés depuis une page du gabarit (mepParent, applique.js, fait de même sur les autres)
        data["sections"] = [dict(x, dans="#mep-page") if x.get("place") and not x.get("fen") else x for x in data["sections"]]
    fil = [x for x in data.get("sections") or [] if not x.get("fen")]      # les sections du fil de la page (les fenêtres surgissantes restent cachées jusqu'à leur ouverture)
    ecrite = ecrit_sections(html, data) if fil else None
    if ecrite:
        html = ecrite
    attente = media = ""
    if (fil and not ecrite) or any(k != "#mep-page" or not ecrite for k in data.get("ordre") or {}):
        # L'ordre des sections a été changé, ou des sections ont été ajoutées parmi celles du gabarit : c'est le script de la page qui les
        # déplace et les pose, et les réglages sont notés dans cet ordre-là. La page ne se montre donc qu'une fois remise en ordre ;
        # sans JavaScript, elle s'affiche telle que le gabarit l'a faite.
        media = ' media="not all"'
        attente = ('<script>document.documentElement.classList.add("mep-ordre");document.getElementById("mep-css").media="all"</script>'
                   "<style>html.mep-ordre body{visibility:hidden;animation:mep-vu 0s 2s forwards}@keyframes mep-vu{to{visibility:visible}}</style>")
    if menu:
        # Les menus suivent le plan du site : le script de la page les range (mepMenu). Ils ne se montrent qu'une fois rangés ;
        # sans JavaScript, ils restent ceux du gabarit.
        data["menu"] = menu
        attente += ('<script>document.documentElement.classList.add("mep-menu")</script>'
                    "<style>html.mep-menu nav{visibility:hidden;animation:mep-vu 0s 2s forwards}@keyframes mep-vu{to{visibility:visible}}</style>")
    fige = [[s, ""] if isinstance(s, str) else s for o in outs for s in o.get("fige") or []
            if isinstance(s, str) or (isinstance(s, list) and len(s) == 2 and all(isinstance(x, str) for x in s))]
    if fige:
        # Des éléments dont l'animation faite par le script du gabarit est coupée (apparition au défilement, parallaxe, rotation, logo qui
        # se cache…) : dès l'en-tête, avant que ce script tourne, tout ce qu'il change à leurs classes et à leur style est défait.
        attente += figeScript(fige)
    if any(a.get("e") for a in data["anim"]):
        # Des objets qui apparaissent en arrivant à l'écran : ils attendent dans leur état de départ dès le premier affichage.
        # Sans JavaScript ils sont simplement là ; si le script de la page ne démarre pas, ils se montrent au bout de 4 secondes.
        attente += ('<script>document.documentElement.classList.add("mep-anim");'
                    'setTimeout(function(){if(!window.__mepAnim)document.documentElement.classList.remove("mep-anim")},4000)</script>')
    if any((a.get("l") or {}).get("e") for a in data["anim"]):
        # Des textes dont les lettres arrivent une à une : ils sont là, sans se voir, jusqu'à leur tour. Même filet de sécurité.
        attente += ('<script>document.documentElement.classList.add("mep-let");'
                    'setTimeout(function(){if(!window.__mepLet)document.documentElement.classList.remove("mep-let")},4000)</script>')
    if any('class="mepw mepw-cp ' in a.get("html", "") for a in data["ajouts"]):
        # Des composants libres (editeur/composants.js) : vivant.js charge leurs fichiers depuis ce dossier, que copie_composants remplit.
        data["cp"] = "../composants/"
    js = open(os.path.join(HERE, "editeur", "applique.js"), encoding="utf-8").read()
    if any('class="mepw mepw-agd"' in a.get("html", "") for a in data["ajouts"]):
        js = open(os.path.join(HERE, "editeur", "agenda-vit.js"), encoding="utf-8").read() + js      # un agenda : ses dates passées, ses filtres, son calendrier (vivant.js l'appelle)
    if data["anim"] or "@keyframes mepb" in css or data.get("fonds") or any(x.get("fen") for x in data.get("sections") or []) or any('class="mepw' in a.get("html", "") for a in data["ajouts"]) \
            or any(k.startswith("data-mep-") for a in data["attrs"].values() for k in a):
        # Des éléments qui vivent (diaporama, menu, onglets, formulaire…), des animations ou des fenêtres surgissantes : leur script vient avant, applique.js l'appelle.
        js = open(os.path.join(HERE, "editeur", "vivant.js"), encoding="utf-8").read() + js
        if any('class="mepw mepw-form mepw-fx"' in a.get("html", "") for a in data["ajouts"]):
            # Un formulaire du créateur de formulaires : ses conditions, ses étapes, ses vérifications. vivant.js l'appelle.
            js = open(os.path.join(HERE, "editeur", "formulaires-vit.js"), encoding="utf-8").read() + js
            if any(re.search(r' class="mepw-ch[^"]* mepw-dt[ "]', a.get("html", "")) for a in data["ajouts"]):
                # Ses dates se choisissent autrement que dans le calendrier du navigateur.
                js = open(os.path.join(HERE, "editeur", "formulaires-dates.js"), encoding="utf-8").read() + js
    sans_tete = lambda n: re.sub(r"\A/\*.*?\*/\s*", "", open(os.path.join(HERE, "editeur", n), encoding="utf-8").read(), flags=re.S)      # un script sans son en-tête, qui n'est écrit que pour nous
    if any(a.get("l") for a in data["anim"]):
        js = sans_tete("anime-texte.js") + js      # les textes animés, lettre par lettre
    if "data-mepst" in json.dumps([data["ajouts"], data["attrs"]]):
        js = open(os.path.join(HERE, "editeur", "plus-soustitres.js"), encoding="utf-8").read() + js      # les sous-titres d'une vidéo ; applique.js l'appelle
    if data.get("plus"):
        js = open(os.path.join(HERE, "editeur", "plus-objets.js"), encoding="utf-8").read() + js      # applique.js l'appelle
    if any(x.get("d") for x in data.get("fixes") or []):
        js = open(os.path.join(HERE, "editeur", "plus-diapo-vit.js"), encoding="utf-8").read() + js      # un fond fait de plusieurs images qui se suivent ; applique.js l'appelle
    if data.get("vifs"):
        js = open(os.path.join(HERE, "editeur", "plus-vif.js"), encoding="utf-8").read() + js      # l'année, la date, les jours restants ; applique.js l'appelle
    if data.get("courbes"):
        js = open(os.path.join(HERE, "editeur", "plus-courbe.js"), encoding="utf-8").read() + js      # les lettres posées une à une ; applique.js l'appelle
    if data.get("decors"):      # les décors qui bougent, avec les seules scènes que cette page montre
        scenes = [sans_tete(f) for f in SCENES]
        tous, montre = besoins_blocs("".join(scenes)), {str((d.get("d") or {}).get("t")) for d in data["decors"]}
        js = sans_tete("anime-decor.js") + "".join(blocs(s, montre, tous) for s in scenes) + js
    if data.get("souris"):      # les effets de souris, avec les seuls gestes, lumières et curseurs que cette page montre
        prend = {f"{q}-{(d.get(q) or {}).get('t')}" for d in data["souris"] for q in "ml"} | {f"{q}-{((d.get('c') or {}).get(q) or {}).get('t')}" for d in data["souris"] for q in "fqk"}
        js = blocs(sans_tete("anime-souris.js"), {"g" + n[1:] if n[0] == "m" else n for n in prend}) + js
    if data.get("photos"):      # les photos vivantes, avec les seuls effets que cette page montre
        js = blocs(sans_tete("anime-photo.js"), {str((d.get("d") or {}).get("t")) for d in data["photos"]}) + js
    if data.get("filp"):      # le fil de la page, avec son seul tracé, son seul trait et son seul compagnon
        js = blocs(sans_tete("anime-fil.js"), {str(data["filp"].get(k)) for k in "tsb"}) + js
    if data.get("suites"):      # d'une section à l'autre : les dessins des passages entre deux pages, sous un autre nom (la page peut avoir les siens dans l'en-tête), et la scène
        prend = {str((d.get("d") or {}).get("t")) for d in data["suites"]}
        js = blocs(sans_tete("passage.js"), prend).replace("var MepPassage = ", "var MepVolets = ", 1) + blocs(sans_tete("anime-suite.js"), prend) + js
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    if data.get("quand") or data.get("tenus") or "data-mepp-" in blob or re.search(r'#mep-(?:copie|adresse|partage|imprime|retour|plein|hasard|video|montre|va)\b', blob):
        # La vitesse, l'extrait, les boutons d'une vidéo, la seconde image, la loupe, les liens qui copient, partagent, impriment… applique.js l'appelle.
        js = open(os.path.join(HERE, "editeur", "plus-vivant.js"), encoding="utf-8").read() + js
    html = html.replace("</head>", f'<style id="mep-css"{media}>{css}</style>{attente}</head>', 1)
    filtres = "".join(dict.fromkeys(o["filtres"] for o in outs if FILTRES.fullmatch(o.get("filtres") or "") and not FILTRE_INTERDIT.search(o["filtres"])))
    if filtres:
        # La chaîne des retouches (rubrique « Effets ») : des filtres SVG appelés par url(#mep-fx-…) dans le CSS. Écrits dans la page même,
        # à la fin de <body> (rien ne change de rang avant eux) : WebKit n'accepte pas un filtre pris dans une adresse data:.
        html = html.replace("</body>", f'<mep-x aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><svg width="0" height="0" style="position:absolute">{filtres}</svg></mep-x></body>', 1)
    return html.replace("</body>", f'<script id="mep-data" type="application/json">{blob}</script><script>{js}</script></body>', 1)


def pose_dossier(dossier, version, pages=None):
    pages = charge() if pages is None else pages
    accueil = os.path.join(dossier, "index.html")
    commune = _lit(open(accueil, encoding="utf-8").read(), "property", "og:image") if os.path.exists(accueil) else ""
    la = {f for f in os.listdir(dossier) if f.endswith(".html") and not f.startswith("_")}      # les pages de départ de l'éditeur restent telles quelles
    for f in la:
        p = os.path.join(dossier, f)
        s = open(p, encoding="utf-8").read()
        open(p, "w", encoding="utf-8").write(pose(s, version, f, pages, commune, la))


# Ce que PhotoCraft et FilmCraft ont le droit de charger : leurs propres fichiers, et rien d'autre. Ils vivent à la même
# adresse que l'éditeur, qui garde la clé du site : même un défaut chez eux ne pourrait rien envoyer dehors.
ATELIER_CSP = ("default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; "
               "connect-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'")


def deballe_ateliers(dest):
    """PhotoCraft et FilmCraft, déballés à côté de l'éditeur tels qu'ils sortent de leur paquet officiel (voir ateliers/LISEZMOI.md)."""
    import hashlib, shutil, zipfile
    src = os.path.join(HERE, "ateliers")
    for p in json.load(open(os.path.join(src, "programmes.json"), encoding="utf-8")):
        paquet, racine = os.path.join(src, p["zip"]), os.path.join(dest, "ateliers", p["dossier"])
        if hashlib.sha256(open(paquet, "rb").read()).hexdigest() != p["sha256"]:
            raise SystemExit(f"ateliers/{p['zip']} n'est pas le paquet officiel noté dans programmes.json")
        with zipfile.ZipFile(paquet) as z:
            for i in z.infolist():
                nom = i.filename.partition("/")[2]      # sans le dossier du paquet
                if i.is_dir() or not nom or ".." in nom.split("/"):
                    continue
                f = os.path.join(racine, nom)
                os.makedirs(os.path.dirname(f), exist_ok=True)
                with z.open(i) as a, open(f, "wb") as b:
                    shutil.copyfileobj(a, b, 1 << 20)
        for de, vers in p.get("double", {}).items():
            shutil.copytree(os.path.join(racine, de), os.path.join(racine, vers), dirs_exist_ok=True)
        html = open(os.path.join(racine, "index.html"), encoding="utf-8").read()
        # La page de départ : index.html tel quel, plus ce qu'il a le droit de charger, et le français quelle que soit la langue de l'ordinateur.
        ligne = f'<!-- Origami Atelier : index.html tel quel, plus ces lignes d\'hébergement --><meta http-equiv="Content-Security-Policy" content="{ATELIER_CSP}">' \
                '<script>for (const [n, v] of [["language", "fr"], ["languages", ["fr"]]]) Object.defineProperty(navigator, n, { get: () => v });</script>'
        open(os.path.join(racine, "atelier.html"), "w", encoding="utf-8").write(html.replace("<head>", "<head>" + ligne, 1))


def deballe_python(dest):
    """Python pour navigateur (voir python/LISEZMOI.md), à côté de mep.py : de quoi refabriquer le vrai site dans l'appli Mac, sans connexion."""
    import hashlib, shutil, tarfile
    src, vers = os.path.join(HERE, "python"), os.path.join(dest, "fabrique")
    with open(os.path.join(src, "paquet.json"), encoding="utf-8") as f:
        p = json.load(f)
    paquet = os.path.join(src, p["paquet"])
    if hashlib.sha256(open(paquet, "rb").read()).hexdigest() != p["sha256"]:
        raise SystemExit(f"python/{p['paquet']} n'est pas le paquet officiel noté dans paquet.json")
    os.makedirs(os.path.join(vers, "pyodide"))
    with tarfile.open(paquet) as t:
        for nom in p["garde"]:
            with t.extractfile("package/" + nom) as a, open(os.path.join(vers, "pyodide", nom), "wb") as b:
                shutil.copyfileobj(a, b, 1 << 20)
    shutil.copyfile(os.path.join(HERE, "mep.py"), os.path.join(vers, "mep.py"))


def copie_editeur(out, versions, public, fabrique, depot="sevanegu-pixel/site-origami", branche="main"):
    """L'éditeur, servi à côté de l'aperçu (même adresse, pour qu'il puisse toucher aux pages). fabrique : voir a_la_racine."""
    import shutil
    import teintes      # les couleurs et les polices que chaque version donne à changer (fenêtre « Couleurs du site »)
    dest = os.path.join(out, "editeur")
    shutil.copytree(os.path.join(HERE, "editeur"), dest, ignore=shutil.ignore_patterns("fabrique.py"))
    deballe_ateliers(dest)
    deballe_python(dest)
    site = {
        "depot": depot, "branche": branche, "public": public, "css": BASE_CSS, "fabrique": fabrique,
        "versions": [{"nom": v, "titre": t, "pages": sorted(f for f in os.listdir(os.path.join(out, v)) if f.endswith(".html") and not f.startswith("_")),
                      "creees": sorted(k.split("/", 1)[1] for k, p in charge().items() if k.startswith(v + "/") and ((p or {}).get("page") or {}).get("cree")),
                      "gabarit": os.path.exists(os.path.join(out, v, GABARIT)), "menu": menu_version(os.path.join(out, v)), "teintes": teintes.releve(os.path.join(out, v))} for v, t in versions],
        "photos": sorted(os.listdir(os.path.join(HERE, "photos"))),
        "videos": sorted(os.listdir(os.path.join(HERE, "videos"))) if os.path.isdir(os.path.join(HERE, "videos")) else [],
        "fichiers": sorted(os.listdir(os.path.join(HERE, "fichiers"))) if os.path.isdir(os.path.join(HERE, "fichiers")) else [],
    }
    # Chaque fichier de l'éditeur porte son empreinte dans son adresse : après une mise à jour,
    # l'appli ne mélange jamais une nouvelle page avec d'anciens scripts gardés en mémoire.
    import hashlib, re
    def empreinte(m):
        f = os.path.join(dest, m.group(2))
        if not os.path.isfile(f):
            return m.group(0)
        return f'{m.group(1)}="{m.group(2)}?v={hashlib.sha1(open(f, "rb").read()).hexdigest()[:10]}"'
    for page in (os.path.join(dest, "index.html"), os.path.join(dest, "billetterie.html")):
        html = open(page, encoding="utf-8").read()
        open(page, "w", encoding="utf-8").write(re.sub(r'(src|href)="([\w.-]+\.(?:js|css))"', empreinte, html))
    json.dump(site, open(os.path.join(dest, "site.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump({"pages": charge()}, open(os.path.join(dest, "mise-en-page.json"), "w", encoding="utf-8"), ensure_ascii=False)
    import mediatheque      # les fichiers du site : leur nom lisible, les pages qui s'en servent, leur rangement (pour l'explorateur)
    mediatheque.ecrit(dest, out, versions)


def modele_neuf(out, nettoie):
    """Le site vierge que l'appli Mac recopie pour « Nouveau site… » (editeur/neuf/) : ses pages de départ, et ce que l'éditeur lit en s'ouvrant.
    nettoie(html) ôte de ses pages ce qui ne vaut que pour le site de la compagnie (l'adresse de ses formulaires)."""
    import shutil
    dest, neuf = os.path.join(out, "editeur"), os.path.join(out, "editeur", "neuf")
    pages, brutes = os.path.join(neuf, "pages", "vierge"), os.path.join(dest, "brut", "vierge")
    shutil.copytree(os.path.join(out, "vierge"), pages, ignore=shutil.ignore_patterns("*.html"))
    for f in os.listdir(brutes):
        s = coque_neuve(nettoie(open(os.path.join(brutes, f), encoding="utf-8").read()), "Page introuvable" if f == "404.html" else "")
        open(os.path.join(pages, f), "w", encoding="utf-8").write(s)
    os.remove(os.path.join(pages, "logo.svg"))      # ni le logo de la compagnie ni son icône d'onglet n'ont rien à faire dans un autre site
    with open(os.path.join(pages, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#1b1b22"/><circle cx="20" cy="20" r="9" fill="#fff"/></svg>')
    site = json.load(open(os.path.join(dest, "site.json"), encoding="utf-8"))
    vierge = next(v for v in site["versions"] if v["nom"] == "vierge")
    neuve = {"depot": "", "branche": "", "public": "vierge", "css": site["css"], "fabrique": {}, "photos": [], "videos": [], "fichiers": [],
             "versions": [dict(vierge, titre="Site", creees=[], pages=[p for p in vierge["pages"] if p not in vierge["creees"]])]}
    json.dump(neuve, open(os.path.join(neuf, "site.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump({"rangement": {"dossiers": {}, "fiches": {}}, "medias": {}, "pages": {}}, open(os.path.join(neuf, "medias.json"), "w", encoding="utf-8"))


def modeles_sites(out, source="modeles/sites"):
    """Les modèles de sites (modeles/sites/<id>/, faits par outils/modeles/fabrique.js) dans le logiciel : editeur/modeles/sites/,
    avec index.json, la liste que montrent « Nouveau site… » et « Nouvelle page »."""
    import shutil
    dest = os.path.join(out, "editeur", "modeles", "sites")
    if not os.path.isdir(source): return
    shutil.rmtree(dest, ignore_errors=True)
    liste = []
    for d in sorted(os.listdir(source)):
        m = os.path.join(source, d, "modele.json")
        if not os.path.isfile(m): continue
        shutil.copytree(os.path.join(source, d), os.path.join(dest, d), ignore=shutil.ignore_patterns(".*"))
        fiche = json.load(open(m, encoding="utf-8"))
        fiche["photos"] = sorted(os.listdir(os.path.join(source, d, "photos"))) if os.path.isdir(os.path.join(source, d, "photos")) else []
        liste.append(fiche)
    liste.sort(key=lambda f: (bool(f.get("special")), f.get("ordre", 99)))
    json.dump(liste, open(os.path.join(dest, "index.json"), "w", encoding="utf-8"), ensure_ascii=False)


def coque_neuve(html, titre):
    """Une page du site vierge, sans le nom ni la description de la compagnie."""
    html = re.sub(r"<title>.*?</title>", f"<title>{E(titre)}</title>", html, count=1, flags=re.S)
    return re.sub(r'<meta (?:name|property)="(?:description|og:[a-z_]+|twitter:[a-z]+)"[^>]*>', "", html)


def inventaire(out, nom, depot="sevanegu-pixel/site-origami"):
    """copie.json : tout ce que l'appli Mac copie sur l'ordinateur pour marcher sans connexion (appli-mac/Copie.swift), fichier par fichier,
    avec sa taille et son empreinte. « logiciel » : l'éditeur, ses polices, ses programmes ; « site » : les pages et les médias. Les pages sont
    les brutes (garde_brutes) : « ou » dit à quelle adresse les prendre."""
    import hashlib, subprocess
    logiciel, site, ou, BRUT, A_PART = {}, {}, {}, "editeur/brut/", ("editeur/site.json", "editeur/medias.json", "editeur/mise-en-page.json")
    for d, _, fichiers in os.walk(out):
        for f in fichiers:
            p = os.path.join(d, f)
            c = os.path.relpath(p, out).replace(os.sep, "/")
            if any(x.startswith(".") for x in c.split("/")):
                continue
            with open(p, "rb") as x:
                valeur = f"{os.path.getsize(p)}-{hashlib.file_digest(x, 'sha256').hexdigest()[:16]}"
            if c.startswith(BRUT):
                site[c[len(BRUT):]], ou[c[len(BRUT):]] = valeur, c
            elif c.startswith("editeur/") and c not in A_PART:
                logiciel[c] = valeur
            elif c.startswith("editeur/") or not (c.endswith(".html") and "/" in c or c.startswith("mails/")):      # une page de l'aperçu, avec ses réglages, ne sert qu'en ligne ; les mails prêts aussi
                site[c] = valeur
    commit = os.environ.get("GITHUB_SHA") or ""
    if not commit:
        try:
            commit = subprocess.run(["git", "-C", HERE, "rev-parse", "HEAD"], capture_output=True, text=True, timeout=20).stdout.strip()
        except (OSError, subprocess.SubprocessError):
            pass
    json.dump({"format": 1, "commit": commit, "nom": nom, "depot": depot, "logiciel": dict(sorted(logiciel.items())), "site": dict(sorted(site.items())), "ou": dict(sorted(ou.items()))},
              open(os.path.join(out, "copie.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
