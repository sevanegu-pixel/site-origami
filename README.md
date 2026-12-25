# Site de la Compagnie Origami

- Le vrai site est à la racine, l'aperçu de travail dans `/apercu/` (toutes les versions, avec le sélecteur, non indexé par Google).
- Chaque envoi sur `main` met à jour **l'aperçu seulement**.
- Le vrai site reste figé sur l'état noté dans le fichier `PUBLIE`. Pour publier : `./publier.sh`, seulement quand Sévane dit « publie ».
- Textes et dates : `content.py`. Versions : `versions/<nom>/`. Version servie comme vrai site : `PUBLIC` dans `build.py`.
- Essai local : `python3 build.py public _site && python3 build.py apercu _site/apercu && python3 -m http.server -d _site`

## Éditeur de mise en page (Origami Atelier)

- L'appli est dans `editeur/`, servie à `/apercu/editeur/`. Elle se manie comme Canva : calques à gauche (classés par section, fonds compris), page au milieu, réglages de l'objet choisi à droite. Sévane y choisit n'importe quel élément de n'importe quelle page, le déplace (repères automatiques), le redimensionne, le tourne, réécrit les textes, change images et vidéos, tord les bords des zones, change l'ordre des sections, ajoute textes, boutons, images, formes, bandes et lignes. Réglages séparés pour ordinateur et téléphone (bascule à 760 px).
- Tout est enregistré dans `mise-en-page.json` (par l'appli, avec la clé GitHub de Sévane). `mep.py` pose ces réglages sur les pages au moment de la fabrication ; les gabarits des versions ne sont pas touchés.
- Les éléments sont repérés par leur place dans la page (sélecteurs CSS). Quand on modifie un gabarit, garder autant que possible l'ordre et les premières classes des éléments déjà réglés, sinon leurs réglages apparaissent dans l'appli comme « Réglages perdus ».
- Un texte réécrit dans l'appli passe devant celui de `content.py` : pour le changer ensuite, le faire dans l'appli ou retirer son entrée de `mise-en-page.json`.
- « Publier » dans l'appli fait la même chose que `./publier.sh`.
- Les ajouts qui « peuvent dépasser » (bandes, lignes tordues) vivent dans un calque de la page (`<mep-c>`) et sont calés sur leur section par `editeur/applique.js` : ils passent par-dessus les sections voisines sans être coupés.
- L'appli Mac (`appli-mac/`) est une fenêtre native autour de cet éditeur en ligne : l'éditeur se met à jour sans refabriquer l'appli. Un push qui touche `appli-mac/` la refabrique et lance `appli-mac/essai.js` (l'essai de l'éditeur dans WebKit) sur un Mac de GitHub, workflow « Appli Mac » ; le résultat de l'essai se lit dans les annotations de la fabrication. L'appli ne sort en zip et en image disque, dans un brouillon de version du dépôt, que si ses propres sources ont changé.

### Pour qui touche au code de l'éditeur

- `applique.js` : ce qui tourne sur les pages du site (textes, images, liens, ajouts, ordre des sections) ; sert aussi à l'éditeur. `moteur.js` : traduit les réglages en CSS et en HTML (`compile`). `editeur.js` : le cœur (page ouverte, sélection, gestes, copier-coller, enregistrement). `guides.js` : repères et aimantation. `calques.js` : volet de gauche et catalogue « Ajouter ». `panneau.js` : volet de droite (c'est lui qui lance l'appli, en dernière ligne).
- `mise-en-page.json` : `pages["<version>/<page>"]` et `pages["<version>/*"]` (toutes les pages) = `{ el, aj, ord, out }`. `el` : réglages par élément (`d` ordinateur, `m` téléphone, `c` allure commune, `ver` verrouillé, `alias` nom du calque, `grp` groupe). `aj` : objets ajoutés. `ord` : ordre changé d'éléments voisins, `{ repère du parent : [rangs d'origine dans l'ordre voulu] }`. `out` : la traduction prête à poser ; c'est la seule partie que lit `mep.py`.
- Ordre des sections : c'est le script de la page qui déplace les éléments, et les repères des réglages sont notés dans cet ordre-là. Si un gabarit gagne ou perd une section sur une page dont l'ordre a été changé, la page garde l'ordre du gabarit et les réglages de ses sections sont à revoir dans l'appli.
- Les fichiers de l'éditeur sont servis avec leur empreinte dans l'adresse (`?v=…`, posée par `mep.copie_editeur`) : rien à faire pour vider les caches.
- Essai local : fabriquer (ligne « Essai local » plus haut), ouvrir `/apercu/editeur/` dans un navigateur ; `appli-mac/essai.js` est le corps d'une fonction asynchrone qu'on peut lancer tel quel dans la console de l'éditeur ou avec Playwright (`page.evaluate`).
