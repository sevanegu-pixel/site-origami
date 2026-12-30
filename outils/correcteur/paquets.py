"""Dresse editeur/correcteur/paquets.json : les fichiers de LanguageTool que l'appli Mac télécharge pour corriger sans connexion
(Correcteur.swift), avec leur adresse sur Maven Central, leur poids et leur empreinte. À relancer après avoir changé la version dans pom.xml :
    python3 outils/correcteur/paquets.py            (il faut Maven et Java)
Puis essayer : python3 outils/correcteur/paquets.py --essai  (lance le serveur dans ce dossier et lui fait corriger une phrase)."""
import hashlib, json, os, re, subprocess, sys, tempfile, time, urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "..", "..", "editeur", "correcteur", "paquets.json")
DEPOT = os.path.expanduser("~/.m2/repository")
MAVEN = "https://repo1.maven.org/maven2/"


def liste():
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, "liste.txt")
        subprocess.run(["mvn", "-q", "-f", os.path.join(ICI, "pom.xml"), "dependency:list", "-DincludeScope=runtime",
                        "-DoutputAbsoluteArtifactFilename=true", "-DoutputFile=" + f], check=True)
        lignes = open(f, encoding="utf-8").read().splitlines()
    chemins = sorted({m.group(1) for l in lignes for m in [re.search(r"(/\S+\.jar)", l)] if m})
    paquets = []
    for c in chemins:
        rel = os.path.relpath(c, DEPOT)
        if rel.startswith(".."):
            sys.exit("pas dans le dépôt Maven de cet ordinateur : " + c)
        d = open(c, "rb").read()
        paquets.append({"f": os.path.basename(c), "u": MAVEN + rel.replace(os.sep, "/"), "t": len(d), "s": hashlib.sha256(d).hexdigest()})
    version = re.search(r"<lt>([^<]+)</lt>", open(os.path.join(ICI, "pom.xml"), encoding="utf-8").read()).group(1)
    return {"version": "LanguageTool " + version, "java": 21, "paquets": paquets}


def essai():
    """Le serveur avec les fichiers du dépôt Maven de cet ordinateur, comme l'appli le lance."""
    L = json.load(open(SORTIE, encoding="utf-8"))
    with tempfile.TemporaryDirectory() as t:
        lib = os.path.join(t, "lib"); os.mkdir(lib)
        for p in L["paquets"]:
            os.symlink(os.path.join(DEPOT, p["u"][len(MAVEN):]), os.path.join(lib, p["f"]))
        open(os.path.join(t, "reglages.properties"), "w").write("pipelineCaching=true\nmaxPipelinePoolSize=4\npipelineExpireTimeInSeconds=86400\n")      # comme Correcteur.swift
        s = subprocess.Popen(["java", "-Xmx1200m", "-cp", lib + "/*", "org.languagetool.server.HTTPServer", "--port", "8095",
                              "--config", os.path.join(t, "reglages.properties")], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
        try:
            corps = b"language=fr&text=" + "Les enfant sont aller a la plage.".encode().replace(b" ", b"+")
            for _ in range(120):
                try:
                    r = json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open("http://127.0.0.1:8095/v2/check", corps, timeout=60))
                    print([m["rule"]["id"] for m in r["matches"]]); return
                except OSError:
                    time.sleep(0.5)
            sys.exit("le serveur ne répond pas")
        finally:
            s.terminate()


if __name__ == "__main__":
    if "--essai" in sys.argv:
        essai()
    else:
        L = liste()
        os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
        with open(SORTIE, "w", encoding="utf-8") as f:
            f.write('{"version": %s, "java": %d, "paquets": [\n' % (json.dumps(L["version"]), L["java"]))
            f.write(",\n".join(json.dumps(p, ensure_ascii=False) for p in L["paquets"]) + "\n]}\n")
        print(len(L["paquets"]), "fichiers,", round(sum(p["t"] for p in L["paquets"]) / 1e6), "Mo →", os.path.relpath(SORTIE))
