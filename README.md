# Site de la Compagnie Origami

- Le vrai site est à la racine, l'aperçu de travail dans `/apercu/` (toutes les versions, avec le sélecteur, non indexé par Google).
- Chaque envoi sur `main` met à jour **l'aperçu seulement**.
- Le vrai site reste figé sur l'état noté dans le fichier `PUBLIE`. Pour publier : `./publier.sh`, seulement quand Sévane dit « publie ».
- Textes et dates : `content.py`. Versions : `versions/<nom>/`. Version servie comme vrai site : `PUBLIC` dans `build.py`.
- Essai local : `python3 build.py public _site && python3 build.py apercu _site/apercu && python3 -m http.server -d _site`
