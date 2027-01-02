/* Origami Atelier : les pages toutes faites. Une page entière est une suite de sections toutes faites (modeles-sections*.js, modeles-agendas.js), avec ses mots à elle :
   posée dans le site, elle en prend les couleurs et les polices, ses photos sont celles du site (sinon des dessins d'exemple), et chaque section se règle ensuite
   comme les autres. Elles se choisissent dans « Nouvelle page » (modeles-sites.js, pages.js) et dans « Ajouter » › « Pages entières », où elles arrivent à la suite de ce
   qu'on regarde. Leurs images (vignettes/page-<id>.webp) sont faites par node outils/modeles/vignettes-pages.js.
     page(id, nom, mots, idee, () => [S("fiche-du-spectacle", { Titre: "Le grand départ" }), …])
     S(section, mots, plus)   section : l'id d'un modèle de section, sans « sec- » ; ou « agenda-… ». plus : { c (ajouté à son allure), bords, alias, h, hm, hb, hbm }
                              mots : { nom d'un calque : ce qui change } ; deux calques du même nom : « bouton », « bouton 2 »…
                                un texte : son HTML (ou [html, allure]) ; des données : { … } ajoutées à celles de l'élément ; null : sans cet objet */
"use strict";
const PagesModeles = (() => {
  const FAMILLE = "Pages entières";
  const S = (id, mots, plus) => ({ id, mots: mots || {}, plus });
  function decrit(x) {                 // la section x, ses mots changés : ce que rend fait(), sans rien poser
    const M = MODELES["sec-" + x.id] || MODELES[x.id]; if (!M) { console.warn("page toute faite : section inconnue", x.id); return null; }
    const f = M.fait(M.photos ? imagesModele(M.photos === "plusieurs" ? 6 : 1, { i: M.ex || 0 }) : undefined), vus = {}, pris = new Set(), p = x.plus || {};
    const objets = f.objets.map(o => {
      const n0 = o[5] || o[0], k = vus[n0] = (vus[n0] || 0) + 1, n = k > 1 ? n0 + " " + k : n0; if (!(n in x.mots)) return o; pris.add(n);
      const v = x.mots[n]; if (v === null) return null; const r = o.slice(), met = d => { r[1] = Object.assign({}, o[1], typeof d === "string" ? { html: MSX.insec(d) } : d); };
      if (Array.isArray(v)) { met(v[0]); r[4] = Object.assign({}, o[4], v[1]); } else met(v); return r;
    }).filter(Boolean);
    Object.keys(x.mots).forEach(n => { if (!pris.has(n)) console.warn(`page toute faite : pas de « ${n} » dans ${x.id}`); });
    const r = Object.assign({}, f, p, { objets, c: Object.assign({}, f.c, p.c) }); ["partout", "place"].forEach(k => delete r[k]); return r;
  }
  function pose(f) {                   // f : { nom, sections } ; à la suite de ce qu'on regarde, en un seul pas pour « Annuler »
    fixeTheme(); const faites = []; let ref = null;
    f.sections.forEach(x => { const d = decrit(x), r = d && poseNue(d, ref); if (!r) return; faites.push([d, r.faits, r.s]); ref = trouve(r.s); });
    if (!faites.length) { dit("La page n'a pas pu être posée ici"); return null; }
    const s = faites[0][2]; sel = s; sels = [s]; rendu(); valide(); peint(); montre(trouve(s)); Lisible.replace(faites);
    dit(`« ${f.nom} » : ${faites.length} sections ajoutées. Chacune se déplace, se règle ou se supprime comme les autres.`, 6000);
    return faites.map(x => x[2]);
  }

  /* ---------- une page neuve faite d'après l'une d'elles : elle se pose une fois la page affichée ---------- */
  let attendue = null;
  const attend = (f, id) => new Promise(fin => { attendue = { f, id, fin }; setTimeout(fin, 15000); });      // rend la main une fois posée (ou si la page ne vient pas)
  function arrive() {                  // la page vient de s'afficher (editeur.js)
    const a = attendue; if (!a || !doc || page !== a.f) return; attendue = null; const M = MODELES[a.id]; if (!M) return a.fin();
    try { pose(M.fait()); win.scrollTo({ top: 0, behavior: "instant" }); choisit(null); } finally { a.fin(); }
  }

  let G = "";
  const liste = () => Object.values(MODELES).filter(m => m.famille === FAMILLE);
  const page_ = (id, nom, mots, idee, f) => ajouteModeles(FAMILLE, [{ id: "page-" + id, nom, mots: "page entière toute faite " + mots, idee, apercu: "image", fait: () => ({ sorte: "page", nom, sections: f() }) }], G);
  const groupe = (g, f) => { G = g; (ORDRE_GROUPES[FAMILLE] = ORDRE_GROUPES[FAMILLE] || []).push(g); f(page_); };
  return { S, decrit, pose, attend, arrive, liste, groupe, FAMILLE };
})();

(() => {
  const { S, groupe } = PagesModeles, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC, JAUNE = "#ffd23f", PAPIER = "#f3ead7";
  const A = t => `<a href="#">${t}</a>`, depart = (id, k) => Object.assign(FormuModeles.DEPARTS.find(x => x.id === id).fait(k), { mail: mailDuSite() }), K = (hex, sombre, acc) => ({ fond: hex, hex, sombre: !!sombre, coul: sombre ? W : N, acc });
  const chemin = (...l) => `<a href="index.html">Accueil</a> &nbsp;/&nbsp; ${l.slice(0, -1).map(x => A(x) + " &nbsp;/&nbsp; ").join("")}${l[l.length - 1]}`;

  groupe("Spectacle", page => {
    page("spectacle", "Un spectacle", "spectacle fiche résumé distribution dates presse", "La fiche, l'histoire, les photos, la distribution, les dates, ce qu'on en dit.", () => [
      S("fiche-du-spectacle", { Titre: "Le train qui ne vient pas" }), S("resume-et-carton"), S("une-grande-quatre", { Titre: "En images" }), S("distribution"), S("agenda-lignes", { Titre: "Où le voir" }), S("presse-geante"), S("autres-spectacles", { Titre: "Nos autres spectacles" })]);
    page("spectacle-affiche", "Comme une affiche", "spectacle affiche grand titre graphique couleurs", "De très grands mots, peu de texte, et un bouton qu'on ne peut pas rater.", () => [
      S("affiche-geante"), S("phrase-surlignee"), S("photos-en-biais", { Titre: "En piste" }), S("etoiles"), S("agenda-tournee"), S("bouton-enorme")]);
    page("spectacle-enfants", "Pour les enfants", "spectacle enfants jeune public famille joyeux couleurs", "Un chapiteau, des photos sur une corde à linge, des bulles, des billets.", () => [
      S("grand-chapiteau"), S("trois-idees"), S("photos-sur-un-fil", { Titre: "Ils y étaient" }), S("bulles-du-public"), S("agenda-couleurs", { Titre: "Quand on joue" }), S("trois-billets")]);
    page("spectacle-de-nuit", "De nuit", "spectacle nuit sombre projecteurs cinéma néon", "Tout en noir : des projecteurs, un écran, une planche-contact, un tableau des départs.", () => [
      S("projecteurs"), S("grand-texte", {}, { c: { bg: N } }), S("cinema"), S("planche-contact"), S("distribution"), S("agenda-departs"), S("dernieres-places")]);
    page("spectacle-en-creation", "En création", "spectacle création bientôt répétitions résidence calendrier carnet", "Pour un spectacle qui n'existe pas encore : l'intention, le calendrier, le carnet.", () => [
      S("titre-en-biais", { Titre: "En création", Texte: "Sortie prévue à l'automne, si le décor arrive" }), S("note-d-intention"), S("calendrier-creation"), S("carnet-de-bord"), S("partenaires-mur", { Titre: "Ils nous font confiance" }), S("infolettre-enveloppe")]);
    page("piece-de-theatre", "Une pièce de théâtre", "spectacle théâtre pièce texte extrait rideau rôles réserver", "Le rideau s'ouvre, on lit un extrait, on voit les rôles, on réserve.", () => [
      S("lever-de-rideau"), S("extrait-de-la-piece"), S("distribution"), S("coupures-de-presse"), S("reserver-ses-places")]);
  });

  groupe("Tournée", page => {
    page("toutes-les-dates", "Toutes les dates", "tournée agenda dates tri recherche liste", "Un agenda qu'on trie par ville et par genre, la route, et de quoi rester au courant.", () => [
      S("titre-qui-court"), S("agenda-trier"), S("route-des-villes"), S("infolettre-fine")]);
    page("villes-en-grand", "Les villes en grand", "tournée villes typographie compte à rebours", "La prochaine date d'abord, puis les villes en lettres immenses.", () => [
      S("prochaine-date"), S("villes-geantes"), S("agenda-images", { Titre: "Et après ?" }), S("deux-chemins")]);
    page("carnet-de-route", "Carnet de route", "tournée voyage route carnet photos billets souvenirs", "La route dessinée, le journal de bord, les photos, les billets de train.", () => [
      S("route-des-villes"), S("carnet-de-bord"), S("pellicule", { Titre: "Par la fenêtre" }), S("billets-de-train")]);
    page("tournee-rock", "Tournée, version concert", "tournée concert rock musique groupe affiche vidéo", "Une affiche de tournée, des bandes qui se croisent, une vidéo, un t-shirt.", () => [
      S("agenda-tournee"), S("bandes-croisees"), S("video-fond-titre"), S("boutique-vedette"), S("infolettre-neon")]);
  });

  groupe("Espace pro et presse", page => {
    page("espace-pro", "Espace pro", "pro programmateurs diffusion technique téléchargements contact", "Ce que demande un lieu : les fichiers, la technique, l'accueil, à qui parler.", () => [
      S("titre-tamponne", { Titre: "Pros" }), S("a-telecharger"), S("fiche-technique"), S("conditions-d-accueil"), S("carte-de-visite")]);
    page("proposer-un-spectacle", "Proposer un spectacle", "pro vendre diffusion programmation cession vidéo chiffres", "Une page à envoyer à un lieu : l'image, l'histoire, la captation, la presse, la technique.", () => [
      S("plein-cadre"), S("resume-et-carton"), S("chiffres-bande"), S("video-et-liste"), S("coupures-de-presse"), S("fiche-technique"), S("carte-de-visite")]);
    page("dossier-artistique", "Dossier artistique", "pro dossier intention parcours chiffres partenaires", "Le dossier en une page, et le PDF à côté.", () => [
      S("dossier-a-telecharger"), S("note-d-intention"), S("equipe-liste"), S("frise-annees"), S("chiffres-recette"), S("partenaires-badges")]);
    page("la-presse-en-parle", "La presse en parle", "presse articles critiques revue citations étoiles", "Une grande phrase, puis tous les articles.", () => [
      S("presse-geante"), S("revue-de-presse"), S("coupures-de-presse"), S("etoiles"), S("presse-defilante")]);
    page("kit-presse", "Kit presse", "presse journalistes photos haute définition communiqué contact", "Des photos à télécharger, les textes prêts à copier, un numéro qui répond.", () => [
      S("titre-tamponne", { Titre: "Presse" }), S("photos-pour-la-presse"), S("colonnes", { Surtitre: "À copier tel quel", Titre: "La compagnie en deux paragraphes" }), S("a-telecharger"), S("carte-de-visite")]);
  });

  groupe("Ateliers et stages", page => {
    page("les-ateliers", "Les ateliers", "ateliers cours école âges horaires tarifs inscription", "Les âges, la semaine, les prix, les questions, l'inscription.", () => [
      S("titre-en-biais"), S("trois-ages"), S("emploi-du-temps"), S("tableau-des-prix"), S("questions-fiches"), S("inscription-atelier")]);
    page("un-atelier", "Un atelier", "atelier cours fiche affaires photos inscription", "Une page par atelier : ce qu'on y fait, quand, et quoi mettre dans le sac.", () => [
      S("fiche-d-atelier"), S("a-apporter"), S("photos-decoupees", { Titre: "L'an dernier" }), S("questions-bulles"), S("inscription-atelier")]);
    page("stage-de-vacances", "Stage de vacances", "stage vacances été semaine enfants programme journée", "Une semaine heure par heure, et le sac à préparer.", () => [
      S("mots-empiles"), S("journee-type"), S("emploi-du-temps"), S("a-apporter"), S("inscription-atelier", { Titre: "Je viens !" })]);
    page("pour-les-ecoles", "Pour les écoles", "écoles classe médiation scolaire professeurs enseignants", "Comment ça se passe avec une classe, du premier appel au spectacle.", () => [
      S("titre-et-ronds", { Titre: "Avec<br>les classes", Texte: "De la maternelle au lycée, dans l'école ou chez nous." }), S("chemin-tordu"), S("mode-d-emploi"), S("chiffre-geant"), S("bulles-du-public", { Titre: "Ils l'ont dit" }), S("contact-papier")]);
  });

  groupe("Équipe et histoire", page => {
    page("l-equipe", "L'équipe", "équipe compagnie portraits rôles", "Qui fait quoi, avec des portraits de toutes les formes.", () => [
      S("titre-au-pinceau"), S("equipe-formes", { Titre: "En piste" }), S("equipe-liste", { Surtitre: "Et autour" }), S("equipe-bd"), S("petite-annonce")]);
    page("un-portrait", "Un portrait", "portrait artiste biographie parcours cv", "Une personne en très grand, son parcours, ses mots.", () => [
      S("portrait-geant"), S("parcours-en-lignes"), S("portrait-et-bulle"), S("images-decalees", { Surtitre: "En ce moment", Titre: "Ce qu'elle prépare" }), S("contact-geant")]);
    page("notre-histoire", "Notre histoire", "histoire compagnie années frise chiffres à propos", "Les années, les chiffres, les têtes, ceux qui aident.", () => [
      S("grande-diagonale"), S("frise-annees"), S("chiffres-ballons"), S("equipe-trombinoscope"), S("partenaires-defilent")]);
    page("equipe-en-cartes", "L'équipe en cartes", "équipe tarot cartes mystère orbite original", "Des cartes de tarot, des planètes, et un livre d'or.", () => [
      S("titre-geant-coupe", { Titre: "Destins", Texte: "Tire une carte, n'importe laquelle." }), S("equipe-cartes-tarot"), S("equipe-orbite"), S("livre-d-or")]);
  });

  groupe("Boutique", page => {
    page("la-boutique", "La boutique", "boutique vente objets affiches livres commander", "Six objets, le coup de cœur, comment on les reçoit, le bon de commande.", () => [
      S("titre-en-etiquettes"), S("boutique-six-objets"), S("boutique-vedette"), S("boutique-rassure"), S("boutique-commande")]);
    page("un-objet", "Un objet", "boutique fiche produit détail acheter", "La page d'un seul objet, et les autres en dessous.", () => [
      S("titre-fil-d-ariane", { Chemin: chemin("Boutique", "Le livre de bord"), Titre: "À lire dans le camion", Nombre: "01" }), S("boutique-fiche"), S("boutique-rassure"), S("boutique-six-objets")]);
    page("les-etageres", "Les étagères", "boutique dessin étagères affiches bon cadeau", "Un magasin dessiné, un mur d'affiches, un bon à offrir.", () => [
      S("boutique-etageres"), S("boutique-affiches"), S("bon-cadeau"), S("boutique-commande")]);
    page("offrir-des-places", "Offrir des places", "boutique cadeau bon noël anniversaire offrir", "Un bon cadeau, comment il marche, comment le commander.", () => [
      S("bon-cadeau"), S("escalier-etapes"), S("questions-bulles"), S("boutique-commande", { Titre: "J'offre" })]);
  });

  groupe("Journal", page => {
    page("le-journal", "Le journal", "blog actualités articles nouvelles liste", "L'article du moment, les trois derniers, puis tous les autres.", () => [
      S("titre-fil-tordu", { Surtitre: "Des nouvelles", Titre: "Le journal", Texte: "Ce qui se passe entre deux spectacles, raconté par ceux qui étaient là." }), S("article-a-la-une"), S("articles-trois", { Titre: "Ces jours-ci" }), S("articles-en-liste"), S("infolettre-fine")]);
    page("un-article", "Un article", "blog article lire texte photos citation partager", "Une ouverture, un texte confortable à lire, des photos, une phrase en grand.", () => [
      S("ouverture-d-article"), S("texte-d-article"), S("citation-d-article"), S("photos-d-article"), S("signature-d-article"), S("article-suivant")]);
    page("le-magazine", "Le magazine", "blog magazine journal une mosaïque", "Une première page de journal, puis une mosaïque de sujets.", () => [
      S("une-de-journal"), S("articles-en-mosaique"), S("citation-d-article"), S("articles-trois"), S("infolettre-enveloppe")]);
    page("carnet-de-creation", "Carnet de création", "blog carnet création répétitions notes planche-contact", "Les notes, les ratés, les photos entourées au feutre.", () => [
      S("page-de-carnet"), S("carnet-de-bord"), S("planche-contact"), S("calendrier-creation")]);
  });

  groupe("Billetterie et venue", page => {
    page("reserver", "Réserver", "billetterie réservation places salle plan", "Le formulaire, la salle, les réponses aux questions, le chemin.", () => [
      S("reserver-ses-places"), S("plan-de-la-salle"), S("questions-fiches"), S("venir-comment")]);
    page("tarifs", "Tarifs et abonnements", "billetterie tarifs prix abonnement prix libre", "Un grand billet, les prix, le prix libre, les questions.", () => [
      S("grand-billet"), S("trois-billets"), S("tableau-des-prix"), S("prix-libre"), S("questions-onglets")]);
    page("venir", "Venir", "accès plan transports accessibilité adresse", "Le plan, les transports, et tout pour que chacun puisse entrer.", () => [
      S("titre-sur-photo", { Surtitre: "Infos pratiques", Titre: "Comment nous trouver" }), S("plan-de-travers"), S("venir-comment", { Titre: "Par où passer" }), S("pour-tout-le-monde"), S("questions-geantes")]);
  });

  groupe("Fêtes et festivals", page => {
    page("invitation", "Invitation", "fête mariage anniversaire vernissage faire-part réponse", "Un carton, le programme de la journée, le chemin, et « Tu viens ? ».", () => [
      S("carton-d-invitation"), S("programme-du-jour"), S("venir-comment"), S("tu-viens")]);
    page("festival", "Un festival", "festival programme jours scènes billets", "Trois jours en trois couleurs, le détail, les billets, la route.", () => [
      S("sur-un-fil"), S("programme-en-trois-jours"), S("agenda-festival"), S("trois-billets"), S("venir-comment"), S("pour-tout-le-monde")]);
    page("bientot", "Bientôt", "attente ouverture compte à rebours construction lancement", "Une enseigne, un compte à rebours, une adresse à laisser.", () => [
      S("enseigne-neon"), S("rebours", {}, { c: { bg: N } }), S("infolettre-neon")]);
  });

  groupe("Images et sons", page => {
    page("galerie", "Galerie photo", "galerie photos images album", "Quatre façons de montrer des photos, l'une après l'autre.", () => [
      S("titre-fil-tordu", { Surtitre: "En images", Titre: "La galerie", Texte: "Un clic sur une photo l'ouvre en grand." }), S("galerie-mosaique"), S("photos-en-biais"), S("livre-photo"), S("hublots")]);
    page("exposition", "Une exposition", "exposition musée accrochage oeuvres galerie sobre", "Presque rien, puis un mur de tableaux avec leurs cartels.", () => [
      S("presque-rien"), S("accrochage"), S("colonnes", { Surtitre: "L'exposition", Titre: "Des choses vues de très près" }), S("plan-de-travers")]);
    page("videos", "Vidéos", "vidéos films captation bande-annonce cinéma télévision", "Un cinéma, une liste de films, une vieille télé.", () => [
      S("cinema"), S("video-et-liste"), S("vieille-tele"), S("reseaux-geants")]);
    page("ecouter", "À écouter", "musique disque sons podcast album concert", "Une cassette, le disque, les dates de concert.", () => [
      S("cassette"), S("mots-de-travers", { Texte: "Enregistré en trois nuits, portes fermées, téléphones dehors." }), S("boutique-vedette", { Photo: { src: exemple(13) }, Titre: "Le disque,<br>en vrai", Texte: "Douze titres gravés sur du vinyle violet, avec les paroles et une recette." }), S("agenda-tournee", { Titre: "En concert" })]);
    page("portfolio", "Portfolio", "portfolio travaux photographe graphiste projets cv", "Des images d'abord, un parcours ensuite, une adresse à la fin.", () => [
      S("marches"), S("photos-decoupees", { Titre: "Des choses faites" }), S("avant-apres"), S("parcours-en-lignes"), S("contact-geant")]);
  });

  groupe("Contact et le reste", page => {
    page("contact", "Contact", "contact adresse formulaire plan écrire", "Un formulaire, une adresse, un plan de travers.", () => [
      S("contact-bancal"), S("plan-de-travers"), S("questions-bulles")]);
    page("contact-postal", "Contact, carte postale", "contact carte postale sonnettes réseaux original", "Une carte postale, les sonnettes de chacun, les réseaux en grand.", () => [
      S("carte-postale"), S("sonnettes"), S("reseaux-geants")]);
    page("tous-les-liens", "Tous les liens", "liens bio instagram réseaux pile téléphone", "La page à mettre dans une bio : quelques gros boutons, et c'est tout.", () => [S("liens-en-pile")]);
    page("nous-soutenir", "Nous soutenir", "soutien don adhésion mécénat partenaires", "Un coup de pouce, à quoi il sert, et qui aide déjà.", () => [
      S("coup-de-pouce"), S("chiffres-recette"), S("chiffre-geant"), S("prix-libre", { Titre: "Une fois, ou chaque mois" }), S("partenaires-mur", { Titre: "Ils aident déjà" })]);
    page("questions", "Questions fréquentes", "questions réponses aide faq", "Les questions rangées par sujet, et une porte de sortie pour les autres.", () => [
      S("titre-geant-coupe", { Titre: "Alors ?", Texte: "Les questions qu'on nous pose, et celles qu'on n'ose pas." }), S("questions-onglets"), S("questions-geantes"), S("contact-centre", { Titre: "Une autre question ?" })]);
    page("livre-d-or", "Livre d'or", "livre d'or avis messages public laisser un mot", "Ce que le public écrit, et de quoi laisser un mot.", () => [
      S("livre-d-or"), S("petits-mots"), S("contact-papier", { Titre: "À ton tour", Formulaire: depart("livredor", K(PAPIER, 0, R)) })]);
    page("la-carte", "La carte", "restaurant café bar menu carte prix manger", "L'ardoise, la maison, le chemin.", () => [
      S("ardoise-tarifs", { "Plat 1": "La soupe du jour", "Prix 1": "9.–", "Plat 2": "Le plat, un seul", "Prix 2": "19.–", "Plat 3": "Le fromage du voisin", "Prix 3": "8.–", "Plat 4": "La tarte", "Prix 4": "6.–", Mention: "Midi et soir, du mercredi au samedi. Le pain est compris." }), S("image-en-arche", { Surtitre: "La maison", Titre: "On cuisine ce qu'on trouve", Texte: "Le marché est à deux rues. Ce qu'on y trouve le matin est dans l'assiette à midi, et fini à trois heures." }), S("venir-comment"), S("contact-centre", { Titre: "Garder une table" })]);
    page("activite", "Présenter une activité", "entreprise association artisan services accueil vitrine", "Pour un métier, une association, un atelier : ce qu'on fait, pour qui, et comment nous joindre.", () => [
      S("image-qui-depasse"), S("ce-qu-on-fait"), S("avant-apres"), S("temoignages"), S("tarifs"), S("contact-bancal")]);
    page("accueil", "Une page d'accueil", "accueil compagnie première page tout", "De tout un peu : la prochaine date, les spectacles, la presse, les nouvelles.", () => [
      S("trois-biais"), S("prochaine-date"), S("autres-spectacles"), S("presse-geante"), S("articles-trois"), S("infolettre-enveloppe")]);
    page("merci", "Merci", "merci confirmation formulaire envoyé reçu", "La page qui s'affiche après un envoi, une commande ou un don.", () => [S("merci-beaucoup"), S("deux-chemins")]);
  });
})();
