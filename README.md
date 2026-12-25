# Site de la Compagnie Origami

- Le vrai site est à la racine, l'aperçu de travail dans `/apercu/` (toutes les versions, avec le sélecteur, non indexé par Google).
- Chaque envoi sur `main` met à jour **l'aperçu seulement**.
- Le vrai site reste figé sur l'état noté dans le fichier `PUBLIE`. Pour publier : `./publier.sh`, seulement quand Sévane dit « publie ».
- Textes et dates : `content.py`. Versions : `versions/<nom>/`. Version servie comme vrai site : `PUBLIC` dans `build.py`.
- Essai local : `python3 build.py public _site && python3 build.py apercu _site/apercu && python3 -m http.server -d _site`

## Éditeur de mise en page (Origami Atelier)

- L'appli est dans `editeur/`, servie à `/apercu/editeur/`. Sévane y choisit un élément de n'importe quelle page, le déplace, le redimensionne, le tourne, réécrit les textes, change les images, tord les bords des zones, ajoute textes, boutons, images, bandes et lignes tordues. Réglages séparés pour ordinateur et téléphone (bascule à 760 px).
- Tout est enregistré dans `mise-en-page.json` (par l'appli, avec la clé GitHub de Sévane). `mep.py` pose ces réglages sur les pages au moment de la fabrication ; les gabarits des versions ne sont pas touchés.
- Les éléments sont repérés par leur place dans la page (sélecteurs CSS). Quand on modifie un gabarit, garder autant que possible l'ordre et les premières classes des éléments déjà réglés, sinon leurs réglages apparaissent dans l'appli comme « Réglages perdus ».
- Un texte réécrit dans l'appli passe devant celui de `content.py` : pour le changer ensuite, le faire dans l'appli ou retirer son entrée de `mise-en-page.json`.
- « Publier » dans l'appli fait la même chose que `./publier.sh`.
- Les ajouts qui « peuvent dépasser » (bandes, lignes tordues) vivent dans un calque de la page (`<mep-c>`) et sont calés sur leur section par `editeur/applique.js` : ils passent par-dessus les sections voisines sans être coupés.
- L'appli Mac (`appli-mac/`) est une fenêtre native autour de cet éditeur en ligne : l'éditeur se met à jour sans refabriquer l'appli. Un push qui touche `appli-mac/` la refabrique et l'essaie sur un Mac de GitHub (workflow « Appli Mac ») ; elle sort en zip et en image disque dans un brouillon de version du dépôt.
