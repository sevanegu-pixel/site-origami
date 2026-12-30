"""Refait editeur/composants/ : les composants libres d'Origami Atelier, pris tels quels dans leur paquet officiel (npm), à la version notée ici.

Chaque paquet est vérifié par l'empreinte que publie le registre npm (« integrity ») avant d'être ouvert ; seuls les fichiers nommés en sortent,
avec la licence du composant. Une licence absente du paquet vient du dépôt du composant, au commit d'où le paquet a été fait (gitHead).
Lancer depuis la racine du dépôt :  python3 editeur/composants/fabrique.py
Pour changer de version : la changer ici, relancer, puis essayer le composant dans l'éditeur et sur une page fabriquée.
La liste des fichiers que charge une page est dans COMPOSANTS (editeur/composants.js) : les deux doivent dire les mêmes noms."""
import base64, hashlib, io, json, os, tarfile, urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))

# id (dossier) : paquet, version, { fichier du paquet : nom gardé }, la licence (dans le paquet, sinon dans son dépôt)
LISTE = {
    "glitch":     ("powerglitch", "2.5.0", {"dist/powerglitch.min.js": "powerglitch.min.js"}, "LICENSE"),
    "avantapres": ("img-comparison-slider", "8.0.7", {"dist/index.js": "img-comparison-slider.js"}, "LICENSE"),
    "panorama":   ("pannellum", "2.5.7", {"build/pannellum.js": "pannellum.js", "build/pannellum.css": "pannellum.css"}, "COPYING"),
    "onde":       ("wavesurfer.js", "7.12.1", {"dist/wavesurfer.min.js": "wavesurfer.min.js"}, "LICENSE"),
    "lottie":     ("lottie-web", "5.13.0", {"build/player/lottie_light.min.js": "lottie_light.min.js"}, "LICENSE.md"),
    "annote":     ("rough-notation", "0.5.1", {"lib/rough-notation.iife.js": "rough-notation.iife.js"}, "LICENSE"),
    "machine":    ("typed.js", "2.1.0", {"dist/typed.umd.js": "typed.umd.js"}, "LICENSE.txt"),
    "compteur":   ("countup.js", "2.10.1", {"dist/countUp.umd.js": "countUp.umd.js"}, "LICENSE.md"),
    "confettis":  ("canvas-confetti", "1.9.4", {"dist/confetti.browser.js": "confetti.browser.js"}, "LICENSE"),
    "penche":     ("vanilla-tilt", "1.8.1", {"dist/vanilla-tilt.min.js": "vanilla-tilt.min.js"}, "LICENSE"),
    "livre":      ("page-flip", "2.0.7", {"dist/js/page-flip.browser.js": "page-flip.browser.js"}, "LICENSE"),
    "objet3d":    ("@google/model-viewer", "4.4.0", {"dist/model-viewer-umd.min.js": "model-viewer-umd.min.js"}, "LICENSE"),
    "brouille":   ("baffle", "0.3.6", {"dist/baffle.min.js": "baffle.min.js"}, "LICENSE"),
    "qrcode":     ("qrcode-generator", "2.0.4", {"dist/qrcode.js": "qrcode.js"}, "LICENSE"),
}


def lit(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()


def depot(meta):          # « owner/nom » du dépôt GitHub du paquet
    u = (meta.get("repository") or {}).get("url", "") if isinstance(meta.get("repository"), dict) else meta.get("repository") or ""
    u = u.replace("git+", "").replace("git://", "https://").replace("ssh://git@", "https://").replace(".git", "")
    return u.split("github.com/")[-1].strip("/") if "github.com" in u else ""


def fait(id_, paquet, version, fichiers, licence):
    meta = json.loads(lit(f"https://registry.npmjs.org/{paquet.replace('/', '%2F')}/{version}"))
    tgz, integ = lit(meta["dist"]["tarball"]), meta["dist"]["integrity"]
    algo, attendu = integ.split("-", 1)
    if base64.b64encode(hashlib.new(algo, tgz).digest()).decode() != attendu:
        raise SystemExit(f"{paquet}@{version} : le paquet reçu n'est pas celui que publie npm")
    dest = os.path.join(ICI, id_)
    os.makedirs(dest, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(tgz)) as t:
        noms = {m.name.partition("/")[2]: m for m in t.getmembers() if m.isfile()}
        for de, vers in fichiers.items():
            open(os.path.join(dest, vers), "wb").write(t.extractfile(noms[de]).read())
        if licence in noms:
            texte = t.extractfile(noms[licence]).read()
        else:
            d, ref = depot(meta), meta.get("gitHead") or "HEAD"
            texte = None
            for r in (ref, "HEAD"):
                try:
                    texte = lit(f"https://raw.githubusercontent.com/{d}/{r}/{licence}")
                    break
                except OSError:
                    pass
            if texte is None:
                raise SystemExit(f"{paquet} : licence introuvable")
    open(os.path.join(dest, "LICENCE"), "wb").write(texte)
    open(os.path.join(dest, "SOURCE"), "w", encoding="utf-8").write(
        f"{paquet} {version} (licence {meta.get('license') or 'MIT, voir LICENCE'}), paquet npm officiel vérifié par son empreinte {integ}\n"
        f"Fichiers gardés : {', '.join(f'{de} → {vers}' for de, vers in fichiers.items())}\n")
    print(f"{id_} : {paquet} {version}, {meta.get('license')}")


if __name__ == "__main__":
    for k, v in LISTE.items():
        fait(k, *v)
