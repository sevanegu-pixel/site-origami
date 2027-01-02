# PhotoCraft et FilmCraft, dans Origami Atelier

L'appli ouvre deux logiciels libres tout faits : **PhotoCraft** pour aller plus loin que le Studio photo (calques, texte, pinceaux, photos brutes), **FilmCraft** pour les vidéos que le Studio vidéo ne sait pas lire. Ils sont ici dans leur paquet web officiel, sans une ligne changée, et servis avec l'éditeur : rien n'est chargé du web, ils marchent sans connexion. Les visiteurs du site ne les reçoivent jamais.

- Auteurs : Storytold (projet ArtCraft). Licence, au choix : MIT ou Apache 2.0. Leurs textes (`LICENSE-MIT`, `LICENSE-APACHE`, `NOTICE`, `ATTRIBUTION.md`, licences des polices) restent dans les paquets et sont servis avec eux.
- Leurs noms et leurs logos sont des marques : on peut les garder tant que le paquet est l'officiel. Une version modifiée devrait les retirer.
- `programmes.json` note la version, l'adresse et l'empreinte de chaque paquet. `mep.py` (`deballe_ateliers`) vérifie l'empreinte et les déballe dans `editeur/ateliers/` à la fabrication ; il s'arrête si elle ne correspond pas.
- `atelier.html`, à côté de leur `index.html`, en est la copie plus deux lignes d'hébergement : l'une interdit au programme de rien charger ni envoyer ailleurs, l'autre lui annonce un ordinateur en français.
- « double » : un dossier que le paquet range à un endroit et cherche à un autre. PhotoCraft 0.24.6 reste sur « Loading » sans cela.

## Prendre une nouvelle version

1. Télécharger le zip « web » de la page des versions (adresse dans `programmes.json`) et remplacer l'ancien.
2. Mettre à jour `version`, `zip`, `sha256` et `source`.
3. Essayer dans l'appli : ouvrir une image, la rogner, l'enregistrer ; ouvrir deux vidéos, couper, enregistrer. `editeur/ateliers.js` s'appuie sur leurs raccourcis (PhotoCraft) et sur leurs commandes (FilmCraft).
4. Pousser `essai.js` (une ligne changée suffit) : le workflow « Essai des ateliers » les ouvre dans l'appli Mac, sur un Mac Apple Silicon, retouche et rogne une image, monte une vidéo, la sort en mp4 et compare ses couleurs à celles de l'original. Le résultat s'écrit en annotations, sous le titre « ateliers ».

## La carte graphique

Les deux dessinent leur fenêtre avec la carte graphique, par WebGPU, sinon par WebGL 2. Sans elle (certaines machines virtuelles, dont les Mac Intel de GitHub), ils s'arrêtent en démarrant : l'appli dit alors pourquoi. Quand WebGPU les arrête, l'appli les relance par WebGL (`?webgl`) et garde ce choix un mois.

## Ce que ces versions ne savent pas faire

- PhotoCraft 0.24.6 ouvre deux fois une image qu'on glisse dessus : l'appli passe par « Fichier > Ouvrir ». Il n'exporte rien tant qu'un recadrage n'est pas validé : l'appli le valide.
- FilmCraft 0.21.1, dans un navigateur, refuse de sortir un mp4 (« cannot build the 1-thread pool »). Il rend donc les images et le son, et `editeur/mp4.js` fabrique la vidéo avec l'encodeur de l'ordinateur.
