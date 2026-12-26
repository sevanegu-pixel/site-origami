#!/usr/bin/env python3
"""Refait editeur/symboles/ : les symboles vectoriels livrés avec Origami Atelier, pour chercher et poser sans connexion.

    python3 -I outils/symboles.py            télécharge les collections (npm), et réécrit editeur/symboles/
    python3 -I outils/symboles.py --verifie  dit aussi quels mots de symboles-lexique.txt ne mènent à aucun symbole

Tout vient de paquets npm à version fixe : les collections d'Iconify (@iconify-json/…, dessins libres, licence dans chaque
paquet) et les noms des emojis et des pays d'Unicode (cldr-…, licence Unicode), qui servent de dictionnaire du
français vers les noms anglais des symboles. Les paquets restent dans le dossier temporaire « symboles-npm » d'une fois à l'autre.

Écrit :
  liste.json        les collections : nom, auteur, licence, page, sorte de dessin, nombre de symboles
  noms.json.gz      les noms des symboles de toutes les collections (de quoi chercher sans charger les dessins)
  mots.json.gz      le dictionnaire français → anglais
  <collection>.json.gz   les dessins, chargés quand on en montre un
"""
import base64, collections, glob, gzip, hashlib, io, json, os, re, sys, tarfile, tempfile, unicodedata, urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "..", "editeur", "symboles")
CACHE = os.path.join(tempfile.gettempdir(), "symboles-npm")

LIENS = {"MIT": "https://opensource.org/license/mit", "ISC": "https://opensource.org/license/isc-license-txt", "Apache-2.0": "https://www.apache.org/licenses/LICENSE-2.0",
         "CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/deed.fr", "CC-BY-3.0": "https://creativecommons.org/licenses/by/3.0/deed.fr", "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/deed.fr"}
TEINTES = r"-(light|medium-light|medium|medium-dark|dark)$"      # les emojis en cinq couleurs de peau : un seul reste, le neutre

# Une collection : son paquet, sa version, son nom, son auteur, sa licence, sa page ; sorte : le dessin de ses symboles (trait, plein, couleur),
# « sauf » : ceux dont le nom finit ainsi sont de l'autre sorte ; « laisse » : les noms qu'on ne prend pas ; « main » : dessiné à la main ; « logos » : des marques.
COLLECTIONS = [
    dict(id="game-icons", v="1.2.4", nom="Game Icons", auteur="Lorc, Delapouite et d'autres", licence="CC-BY-3.0", page="https://game-icons.net/", sorte="plein"),
    dict(id="fluent-emoji-flat", v="1.2.6", nom="Fluent Emoji", auteur="Microsoft", licence="MIT", page="https://github.com/microsoft/fluentui-emoji", sorte="couleur", laisse=TEINTES, emoji=True),
    dict(id="streamline-freehand", v="1.2.1", nom="Freehand", auteur="Streamline", licence="CC-BY-4.0", page="https://www.streamlinehq.com/icons/freehand", sorte="trait", main=True),
    dict(id="streamline-freehand-color", v="1.2.2", nom="Freehand en couleurs", auteur="Streamline", licence="CC-BY-4.0", page="https://www.streamlinehq.com/icons/freehand-duotone", sorte="couleur", main=True, trait="#020202"),
    dict(id="ph", v="1.2.2", nom="Phosphor", auteur="Phosphor Icons", licence="MIT", page="https://phosphoricons.com/", sorte="trait", sauf=("-fill", "plein"), laisse=r"-(thin|light|bold)$"),
    dict(id="tabler", v="1.2.54", nom="Tabler", auteur="Paweł Kuna", licence="MIT", page="https://tabler.io/icons", sorte="trait", sauf=("-filled", "plein")),
    dict(id="fluent-emoji-high-contrast", v="1.2.6", nom="Fluent Emoji, une couleur", auteur="Microsoft", licence="MIT", page="https://github.com/microsoft/fluentui-emoji", sorte="plein", laisse=TEINTES, emoji=True),
    dict(id="pinhead", v="1.2.49", nom="Pinhead", auteur="Quincy Morgan", licence="CC0-1.0", page="https://pinhead.ink/", sorte="plein"),
    dict(id="mdi", v="1.2.3", nom="Material Design Icons", auteur="Pictogrammers", licence="Apache-2.0", page="https://pictogrammers.com/library/mdi/", sorte="plein", sauf=("-outline", "trait")),
    dict(id="lucide", v="1.2.169", nom="Lucide", auteur="Lucide", licence="ISC", page="https://lucide.dev/", sorte="trait"),
    dict(id="iconoir", v="1.2.12", nom="Iconoir", auteur="Luca Burgio", licence="MIT", page="https://iconoir.com/", sorte="trait", sauf=("-solid", "plein")),
    dict(id="streamline-kameleon-color", v="1.2.3", nom="Kameleon", auteur="Streamline", licence="CC-BY-4.0", page="https://www.streamlinehq.com/icons/kameleon-colors", sorte="couleur"),
    dict(id="healthicons", v="1.2.19", nom="Health Icons", auteur="Resolve to Save Lives", licence="MIT", page="https://healthicons.org/", sorte="plein", sauf=("-outline", "trait"), laisse=r"-24px$"),
    dict(id="bi", v="1.2.7", nom="Bootstrap Icons", auteur="Bootstrap", licence="MIT", page="https://icons.getbootstrap.com/", sorte="trait", sauf=("-fill", "plein")),
    dict(id="icon-park-outline", v="1.2.4", nom="IconPark", auteur="ByteDance", licence="Apache-2.0", page="https://iconpark.oceanengine.com/", sorte="trait"),
    dict(id="icon-park-solid", v="1.2.4", nom="IconPark, plein", auteur="ByteDance", licence="Apache-2.0", page="https://iconpark.oceanengine.com/", sorte="plein"),
    dict(id="circle-flags", v="1.2.15", nom="Drapeaux ronds", auteur="HatScripts", licence="MIT", page="https://hatscripts.github.io/circle-flags/", sorte="couleur", drapeaux=True, laisse=r"^(lang-.*|us-confederate-battle)$"),
    dict(id="simple-icons", v="1.2.107", nom="Simple Icons", auteur="Simple Icons", licence="CC0-1.0", page="https://simpleicons.org/", sorte="plein", logos=True),
]
UNICODE = "49.1.0"


def paquet(nom, version):
    """Le dossier d'un paquet npm, téléchargé et vérifié (empreinte sha512 du registre) une seule fois."""
    ou = os.path.join(CACHE, nom.replace("/", "_") + "@" + version)
    if not os.path.isdir(ou):
        with urllib.request.urlopen(f"https://registry.npmjs.org/{nom.replace('/', '%2f')}/{version}") as r:
            fiche = json.load(r)["dist"]
        with urllib.request.urlopen(fiche["tarball"]) as r:
            octets = r.read()
        sorte, empreinte = fiche["integrity"].split("-", 1)
        if base64.b64encode(hashlib.new(sorte, octets).digest()).decode() != empreinte:
            sys.exit(f"{nom} {version} : le paquet reçu n'est pas celui du registre")
        with tarfile.open(fileobj=io.BytesIO(octets)) as t:
            t.extractall(ou + ".part", filter="data")
        os.rename(ou + ".part", ou)
        print("reçu", nom, version, f"{len(octets) / 1e6:.1f} Mo")
    return os.path.join(ou, "package") if os.path.isdir(os.path.join(ou, "package")) else glob.glob(ou + "/*")[0]


def lis(*chemin):
    with open(os.path.join(*chemin), encoding="utf8") as f:
        return json.load(f)


def ecrit(nom, objet):
    octets = json.dumps(objet, ensure_ascii=False, separators=(",", ":")).encode()
    if nom.endswith(".gz"):
        octets = gzip.compress(octets, 9, mtime=0)
    with open(os.path.join(SORTIE, nom), "wb") as f:
        f.write(octets)
    return len(octets)


def nu(s):
    """Sans accents, sans ponctuation, en minuscules : la même façon que symboles.js."""
    s = "".join(c for c in unicodedata.normalize("NFD", str(s).lower().replace("œ", "oe").replace("æ", "ae")) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


# ---------- les noms des emojis, en français et en anglais ----------
def emojis(langue):
    r = {}
    for p in ("cldr-annotations-full", "cldr-annotations-derived-full"):
        for f in glob.glob(os.path.join(paquet(p, UNICODE), "annotations*", langue, "annotations*.json")):
            for k, v in next(iter(lis(f).values()))["annotations"].items():
                if v.get("tts"):
                    r[k.replace("\ufe0f", "")] = (v["tts"][0], v.get("default", []))
    return r


FR, EN = emojis("fr"), emojis("en")
SLUG = {nu(t).replace(" ", "-"): k for k, (t, _) in EN.items() if ":" not in t}


def nom_emoji(nom):
    k = SLUG.get(nom)
    return FR[k][0] if k in FR else None


# ---------- les pays et les régions ----------
REGIONS = dict(x.split("=") for x in ("european-union=Union européenne|united-nations=Nations unies|earth=Terre|mars=Mars|pirate=Pirate|olympics=Jeux olympiques|checkered=Damier d'arrivée|lgbt=Arc-en-ciel, LGBT|lgbt-progress=Arc-en-ciel, LGBT progrès"
    "|lgbt-transgender=Transgenre|esperanto=Espéranto|occitania=Occitanie|fr-bre=Bretagne|gb-eng=Angleterre|gb-sct=Écosse|gb-wls=Pays de Galles|gb-nir=Irlande du Nord|gb-con=Cornouailles|gb-ork=Orcades|ch-gr=Grisons|ca-qc=Québec|ca-bc=Colombie-Britannique"
    "|es-ct=Catalogne|es-pv=Pays basque|es-ga=Galice|es-as=Asturies|es-ar=Aragon|es-cn=Canaries|es-ib=Baléares|es-vc=Communauté valencienne|es-ce=Ceuta|es-ml=Melilla|it-21=Piémont|it-23=Vallée d'Aoste|it-25=Lombardie|it-32=Trentin-Haut-Adige|it-34=Vénétie|it-36=Frioul-Vénétie julienne"
    "|it-42=Ligurie|it-45=Émilie-Romagne|it-52=Toscane|it-55=Ombrie|it-57=Marches|it-62=Latium|it-65=Abruzzes|it-67=Molise|it-72=Campanie|it-75=Pouilles|it-77=Basilicate|it-78=Calabre|it-82=Sicile|it-88=Sardaigne|pt-20=Açores|pt-30=Madère|nl-fr=Frise|sami=Sames, Laponie"
    "|iq-kr=Kurdistan|cn-xz=Tibet|soviet-union=Union soviétique|us-ca=Californie|us-tx=Texas|us-fl=Floride|us-hi=Hawaï|us-ak=Alaska|easter-island=Île de Pâques|au-aboriginal=Aborigènes d'Australie|wiphala=Wiphala, peuples des Andes|maori=Maoris|nato=OTAN|quechua=Quechuas").split("|"))


def noms_drapeaux():
    noms = {}
    base = os.path.join(paquet("cldr-localenames-full", UNICODE), "main", "fr")
    pays = next(iter(lis(base, "territories.json")["main"].values()))["localeDisplayNames"]["territories"]
    noms.update({k.lower(): v for k, v in pays.items() if len(k) == 2})
    noms.update(REGIONS)
    return noms


# ---------- les collections ----------
INTERDIT = re.compile(r"<(script|style|foreignObject|image|text|a|animate\w*|set|iframe)\b|\son\w+=|(href|url\()\W{0,2}(https?:|//|data:)", re.I)


def collection(c, pays):
    j = lis(paquet("@iconify-json/" + c["id"], c["v"]), "icons.json")
    w, h, laisse = j.get("width", 16), j.get("height", 16), re.compile(c["laisse"]) if c.get("laisse") else None
    dessins, libelles, suite = {}, {}, []
    for nom, i in j["icons"].items():
        if i.get("hidden") or (laisse and laisse.search(nom)) or INTERDIT.search(i["body"]):
            continue
        d = {"b": i["body"].replace(c["trait"], "currentColor") if c.get("trait") else i["body"]}      # trait : le noir d'un dessin à deux couleurs devient la couleur choisie (illisible sur un fond sombre)
        d.update({k: i[n] for k, n in (("w", "width"), ("h", "height"), ("l", "left"), ("t", "top")) if n in i})
        dessins[nom] = d
        l = pays.get(nom) if c.get("drapeaux") else nom_emoji(nom) if c.get("emoji") else None
        if l:
            libelles[nom] = l
    rang = {n: i for i, n in enumerate(dessins)}
    for a, i in j.get("aliases", {}).items():      # les autres noms d'un même symbole : seulement de quoi le trouver
        p = i["parent"]
        if p in rang and set(i) <= {"parent", "hidden"} and not (laisse and laisse.search(a)):
            suite.append(f"{a}={rang[p]}")
    n = ecrit(c["id"] + ".json.gz", {"w": w, "h": h, "i": dessins})
    noms = {"n": " ".join(dessins)}
    if suite:
        noms["a"] = " ".join(suite)
    if libelles:
        noms["f"] = libelles
    fiche = {k: c[k] for k in ("id", "nom", "auteur", "licence", "page", "sorte", "sauf", "main", "logos", "drapeaux") if k in c}
    fiche.update(licence=c["licence"].replace("CC0-1.0", "CC0").replace("CC-BY-", "CC BY ").replace("Apache-2.0", "Apache 2.0"), lienLicence=LIENS[c["licence"]], citer=c["licence"].startswith("CC-BY"), n=len(dessins))
    print(f"{c['id']:28} {len(dessins):6} symboles  {n / 1e6:5.2f} Mo")
    return fiche, noms


# ---------- le dictionnaire du français à l'anglais ----------
def dictionnaire(noms):
    mots, ecrits = collections.defaultdict(dict), {}      # français → { anglais: poids } ; ecrits : le mot avec ses accents, pour le montrer

    def ajoute(fr, en, poids):
        clef, en = nu(fr), nu(en)
        if en not in jetons and en.endswith("s") and en[:-1] in jetons:      # les symboles sont nommés au singulier
            en = en[:-1]
        if fr != clef:
            ecrits.setdefault(clef, fr)
        if clef and en and mots[clef].get(en, 0) < poids:
            mots[clef][en] = round(poids, 2)

    jetons = set()
    for n in noms.values():
        for x in (n["n"] + " " + re.sub(r"=\d+", "", n.get("a", ""))).split():
            t = x.split("-")
            jetons.update(t)
            jetons.update(" ".join(t[i:i + k]) for k in (2, 3, 4, 5) for i in range(len(t) - k + 1))
    connu = lambda e: e in jetons or e + "s" in jetons or (e.endswith("s") and e[:-1] in jetons)
    sourds = []
    with open(os.path.join(ICI, "symboles-lexique.txt"), encoding="utf8") as f:      # les mots écrits à la main, les plus justes
        for ligne in f:
            if "=" in ligne and not ligne.startswith("#"):
                fr, en = ligne.split("=", 1)
                en = [e.strip() for e in en.split(",") if e.strip()]
                sourds += [e for e in en if not connu(nu(e))]
                for m in fr.split(","):
                    for r, e in enumerate(en):
                        ajoute(m, e, max(.6, 1 - .07 * r))
    with open(os.path.join(ICI, "..", "editeur", "banques.js"), encoding="utf8") as f:      # le lexique des photos (le cirque et la scène y ont leurs mots)
        bloc = f.read().split("const LEXIQUE = {};", 1)[1].split('.split("|")', 1)[0]
    for x in "".join(re.findall(r'"([^"]*)"', bloc)).split("|"):
        fr, en = x.split("=")
        if connu(nu(en)):
            ajoute(fr, en, .65)
    # les emojis portent les mêmes dessins dans les deux langues : un mot français vaut les mots anglais qui désignent les mêmes emojis
    f, e = collections.defaultdict(set), collections.defaultdict(set)
    for table, sac in ((FR, f), (EN, e)):
        for k, (t, l) in table.items():
            if ":" not in t:
                for y in dict.fromkeys([t, *l]):
                    if nu(y):
                        sac[nu(y)].add(k)
                        if table is FR and nu(y) != y.lower():
                            ecrits.setdefault(nu(y), y.lower())
    inverse = collections.defaultdict(set)
    for x, s in e.items():
        for k in s:
            inverse[k].add(x)
    for x, s in f.items():
        compte = collections.Counter(m for k in s for m in inverse.get(k, ()))
        l = sorted(((n * n / (len(s) * len(e[m])), m) for m, n in compte.items() if connu(m)), reverse=True)
        for score, m in l[:3]:
            if score >= max(.35, .6 * l[0][0]):
                ajoute(x, m, .6 * score)
    for k in list(mots):                       # un pluriel sait aussi ce que sait son singulier
        for s in {re.sub(r"[sx]$", "", k), re.sub(r"aux$", "al", k)} - {k}:
            for en, poids in list(mots.get(s, {}).items()):
                if mots[k].get(en, 0) < poids * .95:
                    mots[k][en] = round(poids * .95, 2)
    return {k: sorted(v.items(), key=lambda x: (-x[1], x[0]))[:9] for k, v in sorted(mots.items())}, {k: v for k, v in sorted(ecrits.items()) if k in mots}, sourds


def main():
    os.makedirs(SORTIE, exist_ok=True)
    for f in glob.glob(os.path.join(SORTIE, "*.json*")):
        os.remove(f)
    pays, fiches, noms = noms_drapeaux(), [], {}
    for c in COLLECTIONS:
        fiche, noms[c["id"]] = collection(c, pays)
        fiches.append(fiche)
    mots, ecrits, sourds = dictionnaire(noms)
    ecrit("liste.json", fiches)
    print("noms", ecrit("noms.json.gz", noms), "octets ; mots", ecrit("mots.json.gz", {"mots": mots, "ecrits": ecrits}), "octets,", len(mots), "mots français")
    print(sum(f["n"] for f in fiches), "symboles,", round(sum(os.path.getsize(f) for f in glob.glob(SORTIE + "/*")) / 1e6, 1), "Mo")
    if "--verifie" in sys.argv:
        print("sans symbole :", ", ".join(sorted(set(sourds))))


main()
