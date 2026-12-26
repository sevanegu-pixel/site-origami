# Python, dans l'appli

Sans connexion, « Voir le site dans le navigateur » et « Exporter le site… » refabriquent le vrai site sur l'ordinateur, avec le même programme que GitHub : `mep.py`. Il est écrit en Python, que macOS ne fournit pas. L'éditeur emporte donc **Pyodide**, qui est Python compilé pour les navigateurs (WebAssembly). Les visiteurs du site ne le reçoivent jamais.

- Auteurs : le projet Pyodide (https://github.com/pyodide/pyodide), licence MPL 2.0 ; il contient CPython (licence PSF). Il est ici dans son paquet officiel, sans une ligne changée ; son code source est à l'adresse ci-dessus, à l'étiquette de la version.
- `paquet.json` note la version, l'adresse et l'empreinte du paquet, et les fichiers à en garder. `mep.py` (`deballe_python`) vérifie l'empreinte et les déballe dans `editeur/fabrique/pyodide/`, à côté d'une copie de `mep.py`.
- `editeur/fabrique/ouvrier.mjs` le fait marcher dans un fil à part ; `editeur/fabrique/vrai_site.py` refait le travail de `build_public` (`build.py`).

## Prendre une nouvelle version

Télécharger le paquet npm (`npm view pyodide dist.tarball`), remplacer l'ancien, mettre à jour `paquet.json`, puis essayer « Voir le site dans le navigateur » : l'essai de l'appli Mac (`appli-mac/essai-mac.js`) le fait dans WebKit.
