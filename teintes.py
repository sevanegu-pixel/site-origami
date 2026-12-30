"""Les couleurs et les polices des versions du site, à changer d'un seul endroit (« Couleurs du site… » dans Origami Atelier, editeur/teintes.js).

Une fois une version fabriquée, passe() récrit ses feuilles de style et les attributs style de ses pages : chaque couleur y devient
une variable qui garde la couleur d'origine en secours, var(--g-281467,#281467), et rgba(var(--g-281467-v,40,20,103),.8) là où elle
est en partie transparente ; chaque police, var(--g-p-amatic-sc,"Amatic SC",cursive). Tant que l'appli ne donne pas de valeur à ces
variables (dans la feuille du thème), rien ne change : le site est au pixel près celui du gabarit.

Les attributs des dessins (fill="#281467") ne savent pas lire une variable : une règle sans aucun poids, :where([fill="#281467" i]),
au début de la feuille, dit la même chose et les fait suivre. Un dessin écrit dans la feuille, url("data:image/svg+xml,…%23281467…"),
devient var(--g-u-1a2b3c4d,url("…")) : l'appli le récrit en entier avec les nouvelles couleurs.

Restent telles quelles : les ombres noires (elles sont faites pour assombrir), les masques (seule leur transparence compte), les
images et les dessins rangés dans des fichiers. releve() compte ce qui a été récrit, pour que l'appli sache quoi proposer."""
import glob
import hashlib
import os
import re

HEX = r"#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b"
COULEUR = re.compile(rf"({HEX})|rgba?\(\s*(\d{{1,3}})\s*,\s*(\d{{1,3}})\s*,\s*(\d{{1,3}})\s*(?:,\s*([\d.]+%?)\s*)?\)", re.I)
GENERIQUES = r"serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-serif|ui-sans-serif|ui-monospace"
POLICES = re.compile(rf"""((?:"[^"]+"|'[^']+'|[A-Z][\w-]*(?:\s[A-Z][\w-]*)*)(?:\s*,\s*(?:"[^"]+"|'[^']+'|[\w-]+(?:\s[\w-]+)*))*\s*,\s*(?:{GENERIQUES}))(\s*(?:!important)?\s*)$""")
OMBRES = re.compile(r"shadow|^-?(webkit-)?(backdrop-)?filter$|omb", re.I)
SANS = re.compile(r"mask|^content$|^initial-value$|^src$|^unicode-range$|^grid-template", re.I)
ATTRIBUTS = ("fill", "stroke", "stop-color", "flood-color", "lighting-color")
OPAQUES = re.compile(r"""/\*.*?\*/|url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'""", re.S)
DESSIN = re.compile(r"""url\(\s*(["'])(data:image/svg\+xml,(?:(?!\1).)*%23(?:[0-9a-fA-F]{3}){1,2}\b(?:(?!\1)[^;{}<>\\])*)\1\s*\)""")


def lit(m):
    """Une couleur trouvée par COULEUR : (ses six chiffres, ses trois nombres tels qu'écrits, son opacité, ou rien si elle est pleine)."""
    if m.group(1):
        h = m.group(1)[1:].lower()
        if len(h) in (3, 4):
            h = "".join(x * 2 for x in h)
        a = None if len(h) == 6 else "%g" % round(int(h[6:], 16) / 255, 3)
        h = h[:6]
        return h, ",".join(str(int(h[i:i + 2], 16)) for i in (0, 2, 4)), a
    return "%02x%02x%02x" % tuple(min(255, int(m.group(i))) for i in (2, 3, 4)), m.group(0)[m.start(2) - m.start():m.end(4) - m.start()], m.group(5)


def nom_police(liste):
    """Le nom de variable d'une liste de polices : celui de la première."""
    p = re.match(r"""\s*(?:"([^"]+)"|'([^']+)'|([\w -]+))""", liste)
    return re.sub(r"[^a-z0-9]+", "-", (p.group(1) or p.group(2) or p.group(3)).lower()).strip("-")


def valeur(prop, v):
    """La valeur d'une déclaration, ses couleurs et ses polices en variables. prop : le nom de la propriété."""
    prop = prop.strip().lower()
    if SANS.search(prop) or not v.strip():
        return v
    if prop in ("font", "font-family") or prop.startswith("--"):
        m = POLICES.search(v)
        if m and (prop == "font" or not v[:m.start()].strip()) and "url(" not in v:
            return v[:m.start()] + f"var(--g-p-{nom_police(m.group(1))},{m.group(1)})" + m.group(2)
    garde, ombre = [], bool(OMBRES.search(prop))

    def cache(m):
        garde.append(m.group(0))
        return "\x00%d\x00" % (len(garde) - 1)

    def pose(m):
        h, n, a = lit(m)
        if (ombre and h == "000000") or (a and not float(a.rstrip("%"))):      # une ombre noire reste noire ; tout à fait transparent, il n'y a rien à changer
            return m.group(0)
        return f"rgba(var(--g-{h}-v,{n}),{a})" if a else f"var(--g-{h},{m.group(0)})"
    v = DESSIN.sub(lambda m: f"var(--g-u-{hashlib.sha1(m.group(2).encode()).hexdigest()[:8]},{m.group(0)})", v)
    r = COULEUR.sub(pose, OPAQUES.sub(cache, v))
    return re.sub("\x00(\\d+)\x00", lambda m: garde[int(m.group(1))], r)


def declarations(t):
    """Des déclarations qui se suivent (un attribut style, l'intérieur d'une règle)."""
    r, garde = [], []

    def cache(m):
        garde.append(m.group(0))
        return "\x01%d\x01" % (len(garde) - 1)
    rend = lambda x: re.sub("\x01(\\d+)\x01", lambda m: garde[int(m.group(1))], x)
    for d in OPAQUES.sub(cache, t).split(";"):
        p, deux, v = d.partition(":")
        r.append(p + deux + valeur(re.sub("\x01\\d+\x01", "", p), rend(v)) if deux else d)
    return rend(";".join(r))


def feuille(css):
    """Une feuille de style entière. Les sélecteurs et les conditions (@media, @supports) ne bougent pas."""
    garde = []

    def cache(m):
        garde.append(m.group(0))
        return "\x02%d\x02" % (len(garde) - 1)
    rend = lambda x: re.sub("\x02(\\d+)\x02", lambda m: garde[int(m.group(1))], x)
    t, r, i, tetes = OPAQUES.sub(cache, css), [], 0, []
    for m in re.finditer(r"[{}]", t):
        bout, i = t[i:m.start()], m.end()
        if m.group(0) == "{":      # avant une accolade ouvrante : un sélecteur ou une condition, parfois après des déclarations (règles imbriquées)
            j = bout.rfind(";") + 1 if tetes and not tetes[-1].startswith("@") else 0
            r.append(declarations(rend(bout[:j])) if j else "")
            r.append(rend(bout[j:]) + "{")
            tetes.append(re.sub(r"\x02\d+\x02", "", bout[j:]).strip().lower())
        else:
            tete = tetes.pop() if tetes else ""
            r.append((rend(bout) if re.match(r"@(property|font-face|counter-style|font-feature-values)", tete) else declarations(rend(bout))) + "}")
    return "".join(r) + rend(t[i:])


def attributs(textes):
    """Les couleurs que des dessins portent dans leurs attributs : { (attribut, couleur) }, et la feuille sans poids qui les fait suivre."""
    vus = {}
    for t in textes:
        for m in re.finditer(r'(?<![\w-])(%s)=\\?"(%s)\\?"' % ("|".join(ATTRIBUTS), HEX), t, re.I):
            h, _, a = lit(COULEUR.match(m.group(2)))
            if not a:
                vus[(m.group(1).lower(), m.group(2).lower())] = h
    return "".join(f':where([{k}="{c}" i]){{{k}:var(--g-{h},{c})}}' for (k, c), h in sorted(vus.items()))


def passe(dossier):
    """Récrit une version fabriquée (ses feuilles .css et ses pages .html), sur place."""
    feuilles = sorted(glob.glob(os.path.join(dossier, "*.css")))
    if not feuilles:
        return                  # la version vierge n'a pas de gabarit
    lis = lambda f: open(f, encoding="utf-8").read()

    def ecris(f, s):
        with open(f, "w", encoding="utf-8") as g:
            g.write(s)
    pages = {f: lis(f) for f in sorted(glob.glob(os.path.join(dossier, "*.html")))}
    scripts = [lis(f) for f in sorted(glob.glob(os.path.join(dossier, "*.js")))]
    dessins = attributs(list(pages.values()) + scripts)
    for f in feuilles:
        s = feuille(lis(f))
        if os.path.basename(f) == "style.css" and dessins:
            n = re.match(r"(?:\s|/\*.*?\*/|@charset[^;]*;|@import[^;]*;)*", s, re.S).end()      # après les @import, qui doivent rester les premiers
            s = s[:n] + "/* les couleurs des dessins (teintes.py) */\n" + dessins + "\n" + s[n:]
        ecris(f, s)
    for f, s in pages.items():
        n = re.sub(r'(<[a-zA-Z][^<>]*?\sstyle=")([^"]*)(")', lambda m: m.group(1) + declarations(m.group(2).replace("&quot;", '"')).replace('"', "&quot;") + m.group(3), s)
        if n != s:
            ecris(f, n)


def releve(dossier):
    """Ce que cette version donne à changer : { couleurs: [[six chiffres, nombre d'endroits]], polices: [[nom, liste, nombre]], dessins: [[nom, adresse]] },
    le plus employé d'abord."""
    couleurs, polices, dessins = {}, {}, {}
    for f in sorted(glob.glob(os.path.join(dossier, "*.css")) + glob.glob(os.path.join(dossier, "*.html"))):
        t = open(f, encoding="utf-8").read()
        for h in re.findall(r"var\(--g-([0-9a-f]{6})(?:-v)?,", t):
            couleurs[h] = couleurs.get(h, 0) + 1
        for n, l in re.findall(r"var\(--g-p-([a-z0-9-]+),((?:[^()]|\([^()]*\))*)\)", t):
            polices.setdefault(n, [l.replace("&quot;", '"'), 0])[1] += 1
        for n, a in re.findall(r"""var\(--g-u-([0-9a-f]{8}),url\(\s*["'](data:[^"]*?)["']\s*\)\)""", t):
            dessins[n] = a
            for x in re.findall(r"%23([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b", a):
                h = (x if len(x) == 6 else "".join(y * 2 for y in x)).lower()
                couleurs[h] = couleurs.get(h, 0) + 1
    return {"couleurs": sorted(([h, n] for h, n in couleurs.items()), key=lambda x: (-x[1], x[0])),
            "polices": sorted(([k, l, n] for k, (l, n) in polices.items()), key=lambda x: (-x[2], x[0])),
            "dessins": sorted([k, a] for k, a in dessins.items())}
