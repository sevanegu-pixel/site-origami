/* Origami Atelier : les modèles — les autres éléments (galeries, formulaires, contenus…). Famille du catalogue : (chaque famille du catalogue).
   Le format est décrit en tête de modeles.js : ajouteModeles(famille, [{ id, nom, mots, mini, photos, fait }, …]).
   Ici : les en-têtes et pieds de page complets, les formulaires, les styles de texte, les cartes et listes (agenda, équipe, tarifs,
   témoignages, questions, partenaires…), et des variantes des galeries, vidéos et sons, contenus, réseaux et éléments animés.
   Tout est fait d'objets ordinaires de l'appli : une fois posé, chaque pièce se déplace et se règle comme ailleurs.
   Textes d'exemple neutres (l'appli sert à tous) ; couleurs lavande et violet : celles du thème du site (accentsTheme) ;
   textes : un style du thème (styleSec "t1" grand titre … "t5" texte courant).
   Places : secG (depuis le bord gauche), secC (depuis le milieu), secD (depuis le bord droit) ; accy "m" : y compté depuis le milieu. */
"use strict";
(() => {
  /* ---------- outils ---------- */
  const ROSE = "#ff7ab6";
  const objet = (type, data, w, h, plus) => () => Object.assign({ sorte: "objet", type, data: typeof data === "function" ? data() : copie(data), w, h }, typeof plus === "function" ? plus() : copie(plus || {}));      // data, plus : un objet, ou une fonction lue au moment de poser (adresse du site, dates…)
  const cadre = "border:1.5px solid var(--lav);background:none";
  const mt = (t, css) => `<b class="pmt" style="${css || ""}">${t}</b>`;      // un petit texte dans une case
  const LIGNES_TXT = "Quelques lignes pour présenter ce qui compte : ce que vous faites, pour qui, et pourquoi. Double-clic pour écrire.";
  const ajd = new Date(), annee = ajd.getFullYear();
  const jour = n => { const d = new Date(ajd.getTime() + n * 864e5); return `${d.getDate()} ${["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"][d.getMonth()]}`; };

  /* =====================================================================================================================
     En-têtes et pieds de page : des sections communes à toutes les pages (en haut ou en bas)
     ===================================================================================================================== */
  const nomSite = () => "Nom du site";
  const enTete = (alias, h, hm, objets, c) => () => ({ sorte: "section", h, hm, alias, partout: true, place: "haut", c, objets: objets() });
  const piedPage = (alias, h, hm, objets, c) => () => ({ sorte: "section", h, hm, alias, partout: true, place: "bas", c, objets: objets() });
  const menuDe = d => Object.assign({ items: liensModele(), sens: "h", gap: 28, burger: "m" }, d);      // liensModele (modeles-menus.js) : les pages du site, complétées d'exemples sur un site d'une page
  const liensPied = () => liensModele().map(x => ({ l: x.l, href: x.href }));      // dans un pied de page, les liens sans leurs sous-menus, qui s'ouvriraient hors de la page
  const burgerTel = () => secD(12, -24, 56, { accy: "m", fs: 17, lh: 1.3 });      // au téléphone, le menu devient un bouton ☰ à droite
  const nomTel = () => secG(18, -15, 230, { accy: "m", lh: 1.4 });
  const pastilles = (taille, plus) => Object.assign({ items: reseauxDuSite(), taille, gap: 10, fond: LAVANDE, couleur: NUIT }, plus);
  const largePastilles = (n, t, g) => n * t + (n - 1) * (g == null ? 10 : g);
  const mention = () => `© ${annee} ${nomSite()}`;
  ajouteModeles("En-têtes et pieds de page", [
    { id: "tete-centre", nom: "En-tête centré", mots: "header logo milieu menu dessous", mini: ps([[27, 4, 20, 5], [12, 14, 10, 2], [26, 14, 10, 2], [40, 14, 10, 2], [54, 14, 10, 2], [0, 22, 74, 1, "opacity:.5"]]),
      fait: enTete("En-tête", 150, 70, () => [
        ["texte", { html: nomSite() }, secC(-300, -28, 600, { accy: "m", lh: 1.3 }), nomTel(), styleSec("t2", { align: "center" }), "Nom du site"],
        ["menu", menuDe({ al: "c", sep: "·", gap: 36 }), secC(-450, 26, 900, { accy: "m", fs: 15, lh: 1.3 }), burgerTel(), { maj: "uppercase", ls: 2 }, null],
      ]) },
    { id: "tete-action", nom: "En-tête et bouton", mots: "header bouton réserver action appel", mini: ps([[4, 10, 14, 5], [26, 11, 7, 2], [36, 11, 7, 2], [46, 11, 7, 2], [58, 8, 14, 8, "border-radius:4px"]]),
      fait: enTete("En-tête", 96, 70, () => [
        ["texte", { html: nomSite() }, secG(40, -17, 280, { accy: "m", lh: 1.4 }), nomTel(), styleSec("t3"), "Nom du site"],
        ["menu", menuDe({ al: "c", trait: true }), secC(-280, -15, 560, { accy: "m", fs: 16, lh: 1.3 }), burgerTel(), {}, null],
        ["bouton", { html: "Nous écrire", href: "#" }, secD(40, -24, 170, { accy: "m", h: 48 }), secD(80, -22, 120, { accy: "m", h: 44, hide: true }), Object.assign(boutonSec(), { rayon: 30 }), "Bouton"],
      ]) },
    { id: "tete-bandeau", nom: "En-tête avec bandeau", mots: "header bande haut adresse mail téléphone réseaux info", mini: ps([[0, 0, 74, 6, "opacity:.6"], [4, 13, 14, 5], [38, 14, 8, 2], [49, 14, 8, 2], [60, 14, 8, 2]]),
      fait: () => { const mail = mailDuSite() || "contact@exemple.ch", n = reseauxDuSite().length;
        return { sorte: "section", h: 130, hm: 110, alias: "En-tête", partout: true, place: "haut", c: { bg: "#ffffff08" }, objets: [
          ["forme", {}, secC(-2000, 0, 4000, { h: 38 }), secC(-1000, 0, 2000, { h: 34 }), { bg: LAVANDE }, "Bandeau"],
          ["texte", { html: `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` }, secG(40, 9, 400, { fs: 14, lh: 1.4 }), secG(18, 8, 240, { fs: 13, lh: 1.4 }), { color: NUIT, font: policeDe("main p,p") }, "Adresse"],
          ["reseaux", pastilles(26, { fond: NUIT, couleur: LAVANDE, gap: 6 }), secD(40, 6, largePastilles(n, 26, 6)), secD(12, 4, largePastilles(n, 26, 6)), {}, null],
          ["texte", { html: nomSite() }, secG(40, 62, 300, { lh: 1.4 }), secG(18, 56, 230, { lh: 1.4 }), styleSec("t3"), "Nom du site"],
          ["menu", menuDe({ al: "d", trait: true }), secD(40, 64, 640, { fs: 16, lh: 1.3 }), secD(12, 52, 56, { fs: 17, lh: 1.3 }), {}, null],
        ] }; } },
    { id: "tete-minimal", nom: "En-tête ☰ seul", mots: "header minimal burger hamburger plein écran", mini: ps([[4, 12, 16, 5], [60, 9, 10, 2], [60, 13, 10, 2], [60, 17, 10, 2]]),
      fait: enTete("En-tête", 90, 70, () => [
        ["texte", { html: nomSite() }, secG(40, -17, 320, { accy: "m", lh: 1.4 }), nomTel(), styleSec("t3"), "Nom du site"],
        ["menu", menuDe({ burger: "toujours", bt: 48, bl: "Menu", volet: "plein", vt: 40, vg: 22, vf: NUIT, va: LAVANDE }), secD(40, -24, 130, { accy: "m", fs: 14, lh: 1.3 }), secD(12, -24, 112, { accy: "m", fs: 13, lh: 1.3 }), { maj: "uppercase", ls: 2 }, null],
      ]) },
    { id: "tete-capsule", nom: "En-tête capsule", mots: "header pilule flottant arrondi centré", mini: ps([[4, 12, 12, 5], [22, 9, 40, 12, "opacity:.35;border-radius:8px"], [27, 14, 7, 2], [38, 14, 7, 2], [49, 14, 7, 2]]),
      fait: enTete("En-tête", 100, 70, () => [
        ["texte", { html: nomSite() }, secG(40, -17, 260, { accy: "m", lh: 1.4 }), nomTel(), styleSec("t3"), "Nom du site"],
        ["menu", menuDe({ al: "c", gap: 4, px: 16, py: 9, rayon: 40, fs: "#ffffff1a", fa: BLANC, ca: NUIT }), secC(-290, -28, 580, { accy: "m", fs: 15, lh: 1.3, pad: 6 }), burgerTel(), { bg: "#ffffff14", rayon: 40 }, null],
      ]) },
    { id: "tete-deux-lignes", nom: "En-tête en deux lignes", mots: "header grand nom slogan menu dessous trait", mini: ps([[4, 4, 26, 6], [4, 12, 18, 2, "opacity:.6"], [0, 19, 74, 1, "opacity:.5"], [4, 23, 8, 2], [16, 23, 8, 2], [28, 23, 8, 2]]),
      fait: enTete("En-tête", 200, 90, () => [
        ["texte", { html: nomSite() }, secG(40, 30, 700, { fs: 54, lh: 1.1 }), secG(18, 24, 260, { fs: 30, lh: 1.2 }), styleSec("t1"), "Nom du site"],
        ["texte", { html: "Une phrase qui dit qui vous êtes" }, secG(40, 100, 700, { fs: 18, lh: 1.4 }), secG(18, 62, 260, { fs: 14, lh: 1.4, hide: true }), styleSec("t4", { color: coulTexte(70) }), "Phrase"],
        ["forme", {}, secC(-2000, 148, 4000, { h: 1 }), secC(-1000, 89, 2000, { h: 1 }), { bg: coulTexte(25) }, "Trait"],
        ["menu", menuDe({ trait: true, gap: 34 }), secG(40, 160, 900, { fs: 15, lh: 1.3 }), secD(12, 20, 56, { fs: 17, lh: 1.3 }), { maj: "uppercase", ls: 2 }, null],
      ]) },
    { id: "pied-complet", nom: "Pied de page complet", mots: "footer colonnes menu contact réseaux mentions plan du site", mini: ps([[4, 4, 16, 4], [4, 11, 18, 2, "opacity:.6"], [30, 4, 10, 2], [30, 8, 10, 2], [30, 12, 10, 2], [52, 4, 16, 2], [52, 10, 4, 4, "border-radius:50%"], [58, 10, 4, 4, "border-radius:50%"], [0, 22, 74, 1, "opacity:.4"], [4, 25, 22, 2, "opacity:.6"]]),
      fait: () => { const mail = mailDuSite() || "contact@exemple.ch", n = reseauxDuSite().length, liens = liensPied();
        const bas = Math.max(0, liens.length * 40 - 172), basM = Math.max(0, liens.length * 40 - 180);      // un long plan du site repousse le trait et les mentions (ordinateur), le contact (téléphone)
        return { sorte: "section", h: 380 + bas, hm: 640 + basM, alias: "Pied de page", partout: true, place: "bas", c: { bg: "#00000033" }, objets: [
          ["texte", { html: nomSite() }, secC(-520, 70, 320), secC(-165, 40, 330), styleSec("t3"), "Nom du site"],
          ["texte", { html: "Une phrase pour dire ce que vous faites, et où." }, secC(-520, 116, 300), secC(-165, 84, 330), styleSec("t5", { color: coulTexte(70) }), "Phrase"],
          ["texte", { html: "Plan du site" }, secC(-120, 70, 200, { fs: 13 }), secC(-165, 150, 330, { fs: 13 }), styleSec("t5", { maj: "uppercase", ls: 2, color: LAVANDE }), "Titre"],
          ["menu", { items: liens, sens: "v", gap: 8 }, secC(-120, 104, 200, { fs: 15, lh: 1.3 }), secC(-165, 180, 330, { fs: 15, lh: 1.3 }), {}, null],
          ["texte", { html: "Contact" }, secC(200, 70, 320, { fs: 13 }), secC(-165, 380 + basM, 330, { fs: 13 }), styleSec("t5", { maj: "uppercase", ls: 2, color: LAVANDE }), "Titre"],
          ["texte", { html: `<a href="mailto:${esc(mail)}">${esc(mail)}</a><br>Rue et numéro<br>Code postal, ville` }, secC(200, 104, 320, { fs: 15 }), secC(-165, 410 + basM, 330, { fs: 15 }), styleSec("t5"), "Coordonnées"],
          ["reseaux", pastilles(36), secC(200, 210, largePastilles(n, 36)), secC(-165, 500 + basM, largePastilles(n, 36)), {}, null],
          ["forme", {}, secC(-520, 300 + bas, 1040, { h: 1 }), secC(-165, 570 + basM, 330, { h: 1 }), { bg: coulTexte(20) }, "Trait"],
          ["texte", { html: mention() + " · <a href=\"#\">Mentions légales</a> · <a href=\"#\">Confidentialité</a>" }, secC(-520, 322 + bas, 1040, { fs: 13 }), secC(-165, 586 + basM, 330, { fs: 12 }), styleSec("t5", { color: coulTexte(60) }), "Mentions"],
        ] }; } },
    { id: "pied-infolettre", nom: "Pied avec infolettre", mots: "footer newsletter inscription nouvelles mail", mini: ps([[20, 4, 34, 4], [14, 11, 34, 6, "opacity:.5"], [50, 11, 10, 6, "border-radius:3px"], [28, 22, 4, 4, "border-radius:50%"], [35, 22, 4, 4, "border-radius:50%"], [42, 22, 4, 4, "border-radius:50%"]]),
      fait: () => { const n = reseauxDuSite().length;
        return { sorte: "section", h: 360, hm: 420, alias: "Pied de page", partout: true, place: "bas", c: { bg: "#281467" }, objets: [
          ["texte", { html: "Recevoir les nouvelles" }, secC(-360, 60, 720), secC(-165, 40, 330), styleSec("t2", { align: "center", color: BLANC }), "Titre"],
          ["texte", { html: "Une lettre de temps en temps, rien de plus." }, secC(-360, 124, 720), secC(-165, 96, 330), styleSec("t5", { align: "center", color: avecAlpha(BLANC, 75) }), "Phrase"],
          ["formulaire", { champs: [{ l: "", ph: "Votre adresse e-mail", type: "email", req: true }], mail: mailDuSite(), objet: "Inscription aux nouvelles", bouton: "S'inscrire", cols: 1, gap: 10, cr: 30, br: 30, bal: "c", cf: "#ffffff", cc: NUIT, bf: LAVANDE, bc: NUIT }, secC(-200, 170, 400), secC(-150, 140, 300), texteSec(), "Infolettre"],
          ["reseaux", pastilles(36, { fond: "#ffffff1f", couleur: BLANC }), secC(-largePastilles(n, 36) / 2, 278, largePastilles(n, 36)), secC(-largePastilles(n, 36) / 2, 300, largePastilles(n, 36)), {}, null],
          ["texte", { html: mention() }, secC(-300, 326, 600, { fs: 12 }), secC(-165, 370, 330, { fs: 12 }), styleSec("t5", { align: "center", color: avecAlpha(BLANC, 60) }), "Mention"],
        ] }; } },
    { id: "pied-centre", nom: "Pied de page centré", mots: "footer milieu menu réseaux simple", mini: ps([[27, 4, 20, 4], [12, 12, 10, 2], [26, 12, 10, 2], [40, 12, 10, 2], [54, 12, 10, 2], [30, 19, 4, 4, "border-radius:50%"], [36, 19, 4, 4, "border-radius:50%"], [42, 19, 4, 4, "border-radius:50%"], [24, 26, 26, 1, "opacity:.6"]]),
      fait: () => { const n = reseauxDuSite().length, l = largePastilles(n, 34);
        return { sorte: "section", h: 260, hm: 340, alias: "Pied de page", partout: true, place: "bas", objets: [
          ["texte", { html: nomSite() }, secC(-300, 44, 600), secC(-165, 34, 330), styleSec("t3", { align: "center" }), "Nom du site"],
          ["menu", { items: liensPied(), sens: "h", al: "c", sep: "·", gap: 32 }, secC(-450, 100, 900, { fs: 14, lh: 1.3 }), secC(-165, 84, 330, { fs: 14, lh: 1.6 }), {}, null],
          ["reseaux", pastilles(34, { fond: "transparent", couleur: LAVANDE, be: 1.5, bc: LAVANDE }), secC(-l / 2, 150, l), secC(-l / 2, 220, l), {}, null],
          ["texte", { html: mention() }, secC(-300, 210, 600, { fs: 12 }), secC(-165, 290, 330, { fs: 12 }), styleSec("t5", { align: "center", color: coulTexte(55) }), "Mention"],
        ] }; } },
    { id: "pied-mini", nom: "Pied de page fin", mots: "footer petit mentions légales confidentialité ligne", mini: ps([[0, 12, 74, 1, "opacity:.5"], [4, 18, 22, 2, "opacity:.7"], [44, 18, 26, 2, "opacity:.7"]]),
      fait: piedPage("Pied de page", 80, 120, () => [
        ["texte", { html: mention() }, secG(40, -10, 400, { accy: "m", fs: 13, lh: 1.5 }), secC(-165, 26, 330, { fs: 12, lh: 1.5 }), styleSec("t5", { color: coulTexte(60) }), "Mention"],
        ["texte", { html: "<a href=\"#\">Mentions légales</a> · <a href=\"#\">Confidentialité</a> · <a href=\"#\">Contact</a>" }, secD(40, -10, 420, { accy: "m", fs: 13, lh: 1.5 }), secC(-165, 62, 330, { fs: 12, lh: 1.5 }), styleSec("t5", { align: "right", color: coulTexte(60) }), "Liens"],
      ]) },
    { id: "pied-grand", nom: "Pied de page géant", mots: "footer grand mail énorme affiche contact", mini: ps([[4, 4, 50, 8], [4, 16, 34, 3, "opacity:.7"], [56, 22, 4, 4, "border-radius:50%"], [62, 22, 4, 4, "border-radius:50%"], [68, 22, 4, 4, "border-radius:50%"]]),
      fait: () => { const mail = mailDuSite() || "contact@exemple.ch", n = reseauxDuSite().length, l = largePastilles(n, 44);
        return { sorte: "section", h: 460, hm: 420, alias: "Pied de page", partout: true, place: "bas", c: { bg: LAVANDE }, objets: [
          ["texte", { html: "Écrivez-nous" }, secG(40, 60, 1000, { fs: 110, lh: 1 }), secG(18, 40, 330, { fs: 52, lh: 1 }), styleSec("t1", { color: NUIT }), "Titre"],
          ["texte", { html: `<a href="mailto:${esc(mail)}">${esc(mail)}</a>` }, secG(40, 210, 900, { fs: 34, lh: 1.2 }), secG(18, 130, 330, { fs: 20, lh: 1.3 }), styleSec("t4", { color: NUIT }), "Adresse"],
          ["reseaux", pastilles(44, { fond: NUIT, couleur: LAVANDE }), secD(40, 300, l), secG(18, 220, l), {}, null],
          ["texte", { html: mention() }, secG(40, 400, 500, { fs: 13 }), secG(18, 360, 330, { fs: 12 }), styleSec("t5", { color: NUIT }), "Mention"],
        ] }; } },
  ]);

  /* =====================================================================================================================
     Formulaires : les champs tout prêts pour une demande précise ; ils partent comme tout formulaire du site (groupe « Envoi »)
     ===================================================================================================================== */
  const form = (objet, champs, plus) => { const d = Object.assign({ champs, mail: mailDuSite(), objet, bouton: "Envoyer", cols: 1, gap: 14 }, plus); return champs.some(c => Formu.EST_DATE.test(c.type)) ? Formu.prepare(d) : d; };      // une date : les façons de la choisir du créateur (formulaires.js), plutôt que celle du navigateur
  const doux = { cf: "#ffffff0f", cc: BLANC, cb: "#ffffff30", ce: 1, cr: 10, cx: LAVANDE, bf: LAVANDE, bc: NUIT, br: 30, bp: 14 };
  const miniForm = (n, deux) => ps([].concat(...Array.from({ length: n }, (_, i) => deux && i < 2 ? [[8 + i * 30, 3 + 0 * 7, 28, 5, "opacity:.45"]] : [[8, 3 + (deux ? i - 1 : i) * 7, 58, 5, "opacity:.45"]]), [[8, 3 + (deux ? n - 1 : n) * 7, 20, 5, "border-radius:3px"]]));
  ajouteModeles("Formulaires", [
    { id: "form-contact", nom: "Contact", mots: "formulaire message écrire nom mail", mini: miniForm(3),
      fait: objet("formulaire", () => form("Message depuis le site", [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Sujet", type: "texte" }, { l: "Message", type: "zone", req: true, rows: 6 }], doux), 480, 470, () => ({ nom: "Formulaire de contact", c: texteSec() })) },
    { id: "form-contact-deux", nom: "Contact en deux colonnes", mots: "formulaire message large colonnes", mini: miniForm(4, true),
      fait: objet("formulaire", () => form("Message depuis le site", [{ l: "Prénom", type: "texte", req: true }, { l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Téléphone", type: "tel" }, { l: "Message", type: "zone", req: true, large: true, rows: 6 }], Object.assign({}, doux, { cols: 2, bal: "d" })), 760, 420, () => ({ nom: "Formulaire de contact", c: texteSec() })) },
    { id: "form-reservation", nom: "Réservation", mots: "formulaire réserver places date billet spectacle table", mini: miniForm(5),
      fait: objet("formulaire", () => form("Demande de réservation", [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Téléphone", type: "tel" }, { l: "Date souhaitée", type: "date", req: true, large: false }, { l: "Nombre de places", type: "nombre", req: true, ph: "2" }, { l: "Remarque", type: "zone", rows: 3, large: true }],
        Object.assign({}, doux, { cols: 2, bouton: "Réserver", merci: "Merci, votre demande est notée : vous recevrez une confirmation." })), 680, 480, () => ({ nom: "Formulaire de réservation", c: texteSec() })) },
    { id: "form-devis", nom: "Demande de devis", mots: "formulaire devis prix offre budget projet professionnel", mini: miniForm(6, true),
      fait: objet("formulaire", () => form("Demande de devis", [{ l: "Votre demande", type: "titre" }, { l: "Nom", type: "texte", req: true }, { l: "Structure ou entreprise", type: "texte" }, { l: "E-mail", type: "email", req: true }, { l: "Téléphone", type: "tel" },
        { l: "Type de demande", type: "choix", opts: "Prestation\nAtelier\nLocation\nAutre", req: true }, { l: "Date envisagée", type: "date" }, { l: "Budget", type: "radio", opts: "Moins de 1 000\n1 000 à 5 000\nPlus de 5 000\nÀ définir", large: true }, { l: "Décrivez votre projet", type: "zone", req: true, rows: 5, large: true }],
        Object.assign({}, doux, { cols: 2, bouton: "Demander un devis", cr: 4, br: 4 })), 760, 700, () => ({ nom: "Demande de devis", c: texteSec() })) },
    { id: "form-inscription", nom: "Inscription", mots: "formulaire inscrire atelier cours stage participant", mini: miniForm(5),
      fait: objet("formulaire", () => form("Inscription", [{ l: "Prénom et nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Date de naissance", type: "date" },
        { l: "Je m'inscris à", type: "radio", opts: "Premier choix\nDeuxième choix\nTroisième choix", req: true }, { l: "Niveau", type: "choix", opts: "Débutant\nIntermédiaire\nAvancé" }, { l: "J'accepte les conditions d'inscription", type: "coche", req: true }],
        Object.assign({}, doux, { bouton: "M'inscrire", bal: "e" })), 480, 620, () => ({ nom: "Formulaire d'inscription", c: texteSec() })) },
    { id: "form-avis", nom: "Avis", mots: "formulaire avis note étoiles témoignage retour satisfaction", mini: ps([[8, 3, 30, 3, "opacity:.7"], [8, 9, 6, 5], [16, 9, 6, 5], [24, 9, 6, 5], [32, 9, 6, 5, "opacity:.4"], [8, 17, 58, 7, "opacity:.45"], [8, 26, 20, 4, "border-radius:3px"]]),
      fait: objet("formulaire", () => form("Un avis depuis le site", [{ l: "Votre note", type: "radio", opts: "★★★★★\n★★★★\n★★★\n★★\n★", req: true }, { l: "Votre avis", type: "zone", req: true, rows: 5 }, { l: "Votre prénom", type: "texte" }, { l: "J'accepte que mon avis soit publié sur le site", type: "coche" }],
        Object.assign({}, doux, { bouton: "Donner mon avis" })), 480, 560, () => ({ nom: "Formulaire d'avis", c: texteSec() })) },
    { id: "form-leger", nom: "Champs légers", mots: "formulaire minimal transparent sobre élégant contact", mini: ps([[8, 3, 58, 5, cadre], [8, 11, 58, 5, cadre], [8, 19, 58, 7, cadre]]),
      fait: objet("formulaire", () => form("Message depuis le site", [{ l: "", ph: "Nom", type: "texte", req: true }, { l: "", ph: "E-mail", type: "email", req: true }, { l: "", ph: "Message", type: "zone", req: true, rows: 4 }],
        { cf: "transparent", cc: BLANC, cb: "#ffffff55", ce: 1, cr: 0, cp: 12, cx: LAVANDE, bf: "transparent", bc: LAVANDE, br: 0, bal: "g", gap: 22 }), 460, 380, () => ({ nom: "Formulaire de contact", c: texteSec() })) },
    { id: "form-infolettre", nom: "Infolettre en carte", mots: "formulaire newsletter nouvelles inscription mail carte", mini: ps([[6, 2, 62, 28, "opacity:.3;border-radius:4px"], [14, 7, 46, 4], [14, 15, 46, 5, "opacity:.6"], [27, 23, 20, 4, "border-radius:3px"]]),
      fait: () => ({ sorte: "objets", w: 460, h: 300, wm: 330, hm: 320, nom: "Infolettre", c: { bg: "#ffffff0f", rayon: 18 }, objets: [
        ["texte", { html: "Recevoir les nouvelles" }, secG(36, 34, 388), secG(22, 28, 286), styleSec("t3", { align: "center" }), "Titre"],
        ["texte", { html: "Une lettre de temps en temps : dates, nouveautés, coulisses." }, secG(36, 84, 388), secG(22, 76, 286), styleSec("t5", { align: "center", color: coulTexte(70) }), "Phrase"],
        ["formulaire", form("Inscription aux nouvelles", [{ l: "", ph: "Votre adresse e-mail", type: "email", req: true }], Object.assign({}, doux, { bouton: "S'inscrire", gap: 10, bal: "e" })), secG(36, 150, 388), secG(22, 160, 286), texteSec(), "Infolettre"],
      ] }) },
  ]);

  /* =====================================================================================================================
     Styles de texte : duos titre et paragraphe, citations, chiffres clés, titres avec effet
     ===================================================================================================================== */
  const boite = (w, h, wm, hm, nom, objets, c) => () => ({ sorte: "objets", w, h, wm, hm, nom, c, objets: objets() });
  ajouteModeles("Texte", [
    { id: "txt-duo", nom: "Titre et texte", mots: "duo paragraphe présentation", mini: ps([[10, 5, 34, 5], [10, 14, 54, 2, "opacity:.7"], [10, 19, 54, 2, "opacity:.7"], [10, 24, 36, 2, "opacity:.7"]]),
      fait: boite(620, 220, 330, 260, "Titre et texte", () => [
        ["texte", { html: "Un titre clair" }, secG(0, 0, 620), secG(0, 0, 330), styleSec("t2"), "Titre"],
        ["texte", { html: LIGNES_TXT }, secG(0, 84, 620), secG(0, 64, 330), styleSec("t5"), "Texte"]]) },
    { id: "txt-surtitre", nom: "Surtitre, titre, texte", mots: "duo kicker petit titre au-dessus capitales", mini: ps([[10, 3, 18, 2, "opacity:.9"], [10, 8, 44, 6], [10, 18, 54, 2, "opacity:.7"], [10, 23, 40, 2, "opacity:.7"]]),
      fait: boite(640, 270, 330, 280, "Surtitre, titre et texte", () => [
        ["texte", { html: "Un petit surtitre" }, secG(0, 0, 640, { fs: 13 }), secG(0, 0, 330, { fs: 12 }), styleSec("t5", { maj: "uppercase", ls: 3, gras: "600", color: LAVANDE }), "Surtitre"],
        ["texte", { html: "Un grand titre qui accroche" }, secG(0, 32, 640, { fs: 50, lh: 1.1 }), secG(0, 26, 330, { fs: 32, lh: 1.15 }), styleSec("t1"), "Titre"],
        ["texte", { html: LIGNES_TXT }, secG(0, 176, 640), secG(0, 116, 330), styleSec("t5"), "Texte"]]) },
    { id: "txt-centre", nom: "Titre centré et trait", mots: "duo centré milieu trait ligne séparateur", mini: ps([[17, 4, 40, 5], [32, 13, 10, 2], [12, 19, 50, 2, "opacity:.7"], [18, 24, 38, 2, "opacity:.7"]]),
      fait: boite(640, 240, 330, 280, "Titre centré", () => [
        ["texte", { html: "Un titre au milieu" }, secG(0, 0, 640), secG(0, 0, 330), styleSec("t2", { align: "center" }), "Titre"],
        ["forme", {}, secG(290, 80, 60, { h: 3 }), secG(135, 64, 60, { h: 3 }), { bg: LAVANDE }, "Trait"],
        ["texte", { html: LIGNES_TXT }, secG(40, 106, 560), secG(0, 86, 330), styleSec("t5", { align: "center" }), "Texte"]]) },
    { id: "txt-cote", nom: "Titre à côté du texte", mots: "duo deux colonnes gauche droite magazine", mini: ps([[6, 6, 24, 5], [6, 14, 18, 5], [38, 6, 30, 2, "opacity:.7"], [38, 11, 30, 2, "opacity:.7"], [38, 16, 30, 2, "opacity:.7"], [38, 21, 22, 2, "opacity:.7"]]),
      fait: boite(960, 200, 330, 300, "Titre et texte côte à côte", () => [
        ["texte", { html: "Un titre posé à gauche" }, secG(0, 0, 400), secG(0, 0, 330), styleSec("t2"), "Titre"],
        ["texte", { html: LIGNES_TXT + " " + LIGNES_TXT }, secG(460, 6, 500), secG(0, 110, 330), styleSec("t5"), "Texte"]]) },
    { id: "txt-chapo", nom: "Chapô", mots: "introduction lead accroche grand paragraphe", mini: ps([[8, 7, 58, 4, "opacity:.85"], [8, 14, 58, 4, "opacity:.85"], [8, 21, 40, 4, "opacity:.85"]]),
      fait: objet("texte", { html: "Une introduction plus grande que le texte courant, pour donner envie de lire la suite." }, 640, 110, () => ({ nom: "Chapô", c: styleSec("t4") })) },
    { id: "txt-colonnes", nom: "Texte en deux colonnes", mots: "colonnes journal article long", mini: ps([[6, 6, 28, 2, "opacity:.7"], [6, 11, 28, 2, "opacity:.7"], [6, 16, 28, 2, "opacity:.7"], [6, 21, 20, 2, "opacity:.7"], [40, 6, 28, 2, "opacity:.7"], [40, 11, 28, 2, "opacity:.7"], [40, 16, 28, 2, "opacity:.7"]]),
      fait: boite(840, 170, 330, 380, "Texte en deux colonnes", () => [
        ["texte", { html: LIGNES_TXT + " " + LIGNES_TXT }, secG(0, 0, 396), secG(0, 0, 330), styleSec("t5"), "Colonne 1"],
        ["texte", { html: LIGNES_TXT + " " + LIGNES_TXT }, secG(444, 0, 396), secG(0, 190, 330), styleSec("t5"), "Colonne 2"]]) },
    { id: "txt-citation-grande", nom: "Grande citation", mots: "citation guillemets phrase auteur centré", mini: mt("❝ ❞", "font:400 22px Georgia,serif;color:var(--lav)"),
      fait: boite(760, 200, 330, 190, "Citation", () => [
        ["texte", { html: "« Une phrase forte, à garder en tête après la visite. »" }, secG(0, 0, 760, { fs: 40, lh: 1.25 }), secG(0, 0, 330, { fs: 24, lh: 1.3 }), styleSec("t1", { align: "center", ital: "italic" }), "Citation"],
        ["texte", { html: "— Prénom Nom" }, secG(0, 150, 760, { fs: 15 }), secG(0, 150, 330, { fs: 13 }), styleSec("t5", { align: "center", maj: "uppercase", ls: 2, color: LAVANDE }), "Auteur"]]) },
    { id: "txt-citation-trait", nom: "Citation à trait", mots: "citation bordure gauche auteur", mini: ps([[10, 5, 2, 22], [16, 7, 46, 3, "opacity:.85"], [16, 13, 40, 3, "opacity:.85"], [16, 21, 18, 2, "opacity:.6"]]),
      fait: boite(560, 170, 330, 200, "Citation", () => [
        ["texte", { html: "« Une phrase à mettre en avant, dite par quelqu'un qui compte. »" }, secG(0, 0, 560, { pl: 24 }), secG(0, 0, 330, { pl: 18 }), styleSec("t4", { ital: "italic", bd: { e: 3, c: LAVANDE, h: false, d: false, b: false } }), "Citation"],
        ["texte", { html: "Prénom Nom, fonction" }, secG(24, 120, 536, { fs: 14 }), secG(18, 150, 312, { fs: 13 }), styleSec("t5", { color: coulTexte(65) }), "Auteur"]]) },
    { id: "txt-chiffres", nom: "Chiffres clés", mots: "nombres statistiques compteurs résultats", mini: mt("12 · 340 · 8", "font:700 13px system-ui;color:var(--lav)"),
      fait: boite(900, 150, 330, 380, "Chiffres clés", () => [["12", "années d'existence"], ["340", "personnes accueillies"], ["8", "projets en cours"]].flatMap(([n, l], i) => [
        ["texte", { html: n }, secG(i * 310, 0, 280, { fs: 72, lh: 1 }), secG(0, i * 128, 330, { fs: 56, lh: 1 }), styleSec("t1", { align: "center", color: LAVANDE }), "Chiffre"],
        ["texte", { html: l }, secG(i * 310, 86, 280, { fs: 16 }), secG(0, i * 128 + 66, 330, { fs: 15 }), styleSec("t5", { align: "center", maj: "uppercase", ls: 1.5 }), "Légende"]])) },
    { id: "txt-contour", nom: "Titre en contour", mots: "titre effet contour creux trait vide outline", mini: mt("Titre", "font:800 20px system-ui;color:transparent;-webkit-text-stroke:1px var(--lav)"),
      fait: objet("texte", { html: "Titre en contour" }, 760, 110, () => ({ nom: "Titre en contour", g: { fs: 84, lh: 1.05 }, c: styleSec("t1", { color: "transparent", contour: { e: 1.5, c: LAVANDE }, gras: "800" }) })) },
    { id: "txt-degrade", nom: "Titre en dégradé", mots: "titre effet dégradé couleurs gradient", mini: mt("Titre", `font:800 20px system-ui;background:linear-gradient(90deg,#9781ff,${ROSE});-webkit-background-clip:text;color:transparent`),
      fait: objet("texte", { html: "Titre en dégradé" }, 760, 110, () => ({ nom: "Titre en dégradé", g: { fs: 84, lh: 1.05 }, c: styleSec("t1", { deg: { c1: LAVANDE, c2: ROSE, a: 90 }, bgtexte: true, gras: "800" }) })) },
    { id: "txt-ombre", nom: "Titre à ombre décalée", mots: "titre effet ombre relief décalé rétro", mini: mt("Titre", "font:800 20px system-ui;text-shadow:2px 2px 0 var(--lav)"),
      fait: objet("texte", { html: "Titre à ombre" }, 700, 110, () => ({ nom: "Titre à ombre", g: { fs: 80, lh: 1.05 }, c: styleSec("t1", { ombt: { x: 5, y: 5, f: 0, c: LAVANDE }, gras: "800" }) })) },
    { id: "txt-etiquette", nom: "Titre en étiquette", mots: "titre effet fond bandeau penché étiquette", mini: mt("Titre", "font:800 14px system-ui;background:var(--lav);color:#0b0a10;padding:2px 6px;rotate:-3deg"),
      fait: objet("texte", { html: "Titre étiquette" }, 520, 90, () => ({ nom: "Titre étiquette", g: { fs: 54, lh: 1.1, pl: 18, pr: 18, pt: 6, pb: 6, rot: -2 }, c: styleSec("t1", { bg: LAVANDE, color: NUIT, align: "center" }) })) },
    { id: "txt-espace", nom: "Titre très espacé", mots: "titre capitales espacement lettres élégant", mini: mt("T I T R E", "font:600 11px system-ui;letter-spacing:2px"),
      fait: objet("texte", { html: "Titre espacé" }, 760, 80, () => ({ nom: "Titre espacé", g: { fs: 40, lh: 1.2 }, c: styleSec("t2", { maj: "uppercase", ls: 14, align: "center", gras: "300" }) })) },
  ]);

  /* =====================================================================================================================
     Cartes et listes : agenda, équipe, tarifs, témoignages, questions fréquentes, partenaires, étapes…
     ===================================================================================================================== */
  const blocs = (items, plus) => Object.assign({ items, cols: 3, colsm: 1, gap: 20, pad: 22, fond: "#ffffff0f", rayon: 14 }, plus);
  const miniBlocs = (n, plus) => ps(Array.from({ length: n }, (_, i) => [4 + i * (66 / n + 2), 5, 66 / n - 2, 22, "opacity:.5;" + (plus || "")]));
  ajouteModeles("Cartes et listes", [
    { id: "carte-agenda", nom: "Agenda", mots: "dates événements programme calendrier spectacles réserver", mini: ps([[4, 4, 12, 7], [20, 5, 32, 2], [20, 9, 22, 2, "opacity:.6"], [56, 5, 14, 5, "border-radius:3px"], [4, 16, 12, 7], [20, 17, 32, 2], [20, 21, 22, 2, "opacity:.6"], [56, 17, 14, 5, "border-radius:3px"]]),
      fait: objet("blocs", () => blocs([jour(10), jour(24), jour(38)].map((d, i) => ({ t: d + " · 20h", texte: `<b>Titre de l'événement ${i + 1}</b><br>Lieu, ville`, bl: "Réserver", href: "#" })),
        { cols: 1, colsm: 1, gap: 10, pad: 20, al: "left", tt: 15, tc: LAVANDE, bf: LAVANDE, bco: NUIT, br: 30, bal: "d" }), 760, 360, { nom: "Agenda" }) },
    { id: "carte-agenda-tableau", nom: "Agenda en tableau", mots: "dates tableau lieux heures programme tournée", mini: ps([[4, 4, 66, 5, "opacity:.9"], [4, 12, 66, 1, "opacity:.5"], [4, 18, 66, 1, "opacity:.5"], [4, 24, 66, 1, "opacity:.5"]]),
      fait: objet("tableau", () => ({ lignes: `Date | Événement | Lieu\n${jour(10)}, 20h | Titre de l'événement | Lieu, ville\n${jour(17)}, 19h | Titre de l'événement | Lieu, ville\n${jour(31)}, 18h30 | Titre de l'événement | Lieu, ville`, entete: true, traits: "h", be: 1, bc: "#ffffff30", tf: LAVANDE, tc: NUIT, py: 12, px: 14 }), 820, 200, () => ({ nom: "Agenda", c: texteSec() })) },
    { id: "carte-equipe", nom: "Équipe", mots: "personnes portraits membres trombinoscope photos noms rôles", photos: "plusieurs", mini: ps([[6, 3, 18, 16, "opacity:.6;border-radius:50%"], [28, 3, 18, 16, "opacity:.6;border-radius:50%"], [50, 3, 18, 16, "opacity:.6;border-radius:50%"], [8, 22, 14, 2], [30, 22, 14, 2], [52, 22, 14, 2]]),
      fait: srcs => ({ sorte: "objet", type: "blocs", w: 900, h: 420, nom: "Équipe", data: blocs((srcs || []).slice(0, 8).map((src, i) => ({ img: src, t: "Prénom Nom", texte: ["Rôle ou fonction", "Une autre fonction", "Encore un rôle", "Un dernier rôle"][i % 4] })),
        { cols: colonnesPour((srcs || []).length, 4), colsm: 2, fond: "transparent", pad: 8, al: "center", ratio: "3/4", rayon: 12, tt: 18, xt: 14, zoom: true }) }) },
    { id: "carte-tarifs", nom: "Tarifs", mots: "prix formules abonnement offres comparatif", mini: ps([[4, 4, 20, 24, "opacity:.45;border-radius:3px"], [27, 2, 20, 28, "border-radius:3px"], [50, 4, 20, 24, "opacity:.45;border-radius:3px"]]),
      fait: objet("blocs", blocs([["Réduit", "15"], ["Plein", "25"], ["Soutien", "40"]].map(([t, p]) => ({ t, texte: `<p style="font-size:2.4em;font-weight:700;margin:.2em 0">${p} CHF</p><p>Ce qui est compris dans cette formule, en une ou deux lignes.</p>`, bl: "Choisir", href: "#" })),
        { al: "center", pad: 30, tt: 16, tc: LAVANDE, bf: LAVANDE, bco: NUIT, br: 30, bal: "e", be: 1, bc: "#ffffff26" }), 900, 380, { nom: "Tarifs" }) },
    { id: "carte-temoignages", nom: "Témoignages", mots: "avis citations clients public retours", mini: miniBlocs(3),
      fait: objet("blocs", blocs([1, 2, 3].map(i => ({ t: "★★★★★", texte: `<p style="font-size:1.15em;font-style:italic">« Une phrase de quelqu'un qui a aimé : ce qui l'a touché, en quelques mots. »</p><p style="opacity:.7">Prénom N.</p>` })),
        { al: "left", pad: 28, tt: 14, tc: LAVANDE, rayon: 0, fond: "transparent", be: 1, bc: "#ffffff26" }), 900, 260, { nom: "Témoignages" }) },
    { id: "carte-questions", nom: "Questions fréquentes", mots: "faq questions réponses accordéon aide", mini: ps([[6, 4, 62, 6, "opacity:.6;border-radius:3px"], [6, 12, 62, 6, "opacity:.6;border-radius:3px"], [6, 20, 62, 6, "opacity:.6;border-radius:3px"]]),
      fait: objet("accordeon", { items: [["Comment réserver ?", "Par le formulaire du site, ou en écrivant directement : la réponse arrive vite."], ["Où cela se passe-t-il ?", "L'adresse et l'accès sont sur la page Contact."], ["Est-ce accessible à tous ?", "Oui : dites-nous ce dont vous avez besoin, nous trouverons une solution."], ["Peut-on venir avec des enfants ?", "Bien sûr. L'âge conseillé est indiqué pour chaque date."]].map(([t, texte], i) => ({ t, texte, ouvert: !i })),
        un: true, gap: 10, be: 0, rayon: 12, px: 20, py: 16, tf: "#ffffff0f", ts: "#ffffff1a", cf: "#ffffff08", signe: "chevron", cote: "d", sc: LAVANDE }, 640, 320, { nom: "Questions fréquentes" }) },
    { id: "carte-etapes", nom: "Étapes", mots: "étapes processus numéros déroulé comment ça marche", mini: ps([[4, 4, 8, 8, "border-radius:50%"], [27, 4, 8, 8, "border-radius:50%"], [50, 4, 8, 8, "border-radius:50%"], [4, 16, 18, 2, "opacity:.7"], [27, 16, 18, 2, "opacity:.7"], [50, 16, 18, 2, "opacity:.7"]]),
      fait: objet("blocs", blocs([["1", "Vous écrivez"], ["2", "Nous en parlons"], ["3", "Ça commence"]].map(([n, t]) => ({ t: n + " · " + t, texte: "Ce qui se passe à cette étape, en une ou deux phrases." })),
        { al: "left", fond: "transparent", pad: 4, tt: 22, tc: LAVANDE, rayon: 0 }), 900, 200, { nom: "Étapes" }) },
    { id: "carte-services", nom: "Services avec images", mots: "cartes images offres activités prestations", photos: "plusieurs", mini: ps([[4, 3, 20, 13, "opacity:.6"], [27, 3, 20, 13, "opacity:.6"], [50, 3, 20, 13, "opacity:.6"], [4, 19, 16, 2], [27, 19, 16, 2], [50, 19, 16, 2], [4, 24, 10, 3, "border-radius:2px"], [27, 24, 10, 3, "border-radius:2px"], [50, 24, 10, 3, "border-radius:2px"]]),
      fait: srcs => ({ sorte: "objet", type: "blocs", w: 900, h: 480, nom: "Cartes", data: blocs((srcs || []).slice(0, 6).map((src, i) => ({ img: src, t: "Titre " + (i + 1), texte: "Quelques lignes pour présenter.", bl: "En savoir plus", href: "#" })),
        { cols: colonnesPour((srcs || []).length, 3), colsm: 1, pad: 20, ratio: "3/2", rayon: 16, zoom: true, tout: true, bf: "transparent", bco: LAVANDE, bal: "g", bp: 0 }) }) },
    { id: "carte-partenaires", nom: "Partenaires", mots: "logos soutiens sponsors mécènes", photos: "plusieurs", mini: ps([[4, 10, 12, 10, "opacity:.5"], [19, 10, 12, 10, "opacity:.5"], [34, 10, 12, 10, "opacity:.5"], [49, 10, 12, 10, "opacity:.5"]]),
      fait: srcs => ({ sorte: "objets", w: 900, h: 220, wm: 330, hm: 300, nom: "Partenaires", objets: [
        ["texte", { html: "Avec le soutien de" }, secG(0, 0, 900, { fs: 13 }), secG(0, 0, 330, { fs: 12 }), styleSec("t5", { align: "center", maj: "uppercase", ls: 3, color: coulTexte(65) }), "Titre"],
        ["galerie", { items: (srcs || []).map(src => ({ src })), mode: "grille", cols: Math.min(6, Math.max(3, (srcs || []).length)), colsm: 3, gap: 28, ratio: "3/2", fit: "contain", clic: "", survol: "" }, secG(0, 50, 900), secG(0, 40, 330), { fil: { gris: 100 }, op: 0.85 }, null],
      ] }) },
    { id: "carte-horaires", nom: "Horaires", mots: "heures ouverture jours semaine", mini: ps([[8, 5, 24, 2], [44, 5, 22, 2, "opacity:.7"], [8, 12, 24, 2], [44, 12, 22, 2, "opacity:.7"], [8, 19, 24, 2], [44, 19, 22, 2, "opacity:.7"]]),
      fait: objet("tableau", { lignes: "Lundi | Fermé\nMardi à vendredi | 10h – 18h\nSamedi | 10h – 16h\nDimanche | Sur rendez-vous", entete: false, col1: true, traits: "h", be: 1, bc: "#ffffff26", py: 10, px: 4 }, 420, 180, () => ({ nom: "Horaires", c: texteSec() })) },
    { id: "carte-coches", nom: "Liste à coches", mots: "liste avantages points coche inclus", mini: mt("✓ —<br>✓ —<br>✓ —", "font:600 9px/1.3 system-ui;color:var(--lav);text-align:left"),
      fait: objet("texte", { html: "✓ Un premier avantage<br>✓ Un deuxième avantage<br>✓ Un troisième avantage<br>✓ Et un dernier" }, 380, 150, () => ({ nom: "Liste à coches", g: { fs: 18, lh: 1.7 }, c: styleSec("t5") })) },
  ]);

  /* =====================================================================================================================
     Galeries et images
     ===================================================================================================================== */
  const colonnesPour = (n, max) => [max, max - 1, max + 1, 3].find(c => c >= 2 && c <= Math.max(2, max + 1) && n % c === 0) || Math.min(max, Math.max(2, n));      // des rangs complets quand c'est possible
  const gal = (plus, w, h, nom) => srcs => ({ sorte: "objet", type: "galerie", w, h, nom, data: Object.assign({ items: (srcs || []).map(src => ({ src })), mode: "grille", cols: 3, colsm: 2, gap: 8, ratio: "1/1", fit: "cover", clic: "agrandir", survol: "zoom" }, plus) });
  ajouteModeles("Galeries et images", [
    { id: "gal-serree", nom: "Grille serrée", mots: "galerie grille photos collées", photos: "plusieurs", mini: ps([[8, 3, 19, 13], [28, 3, 19, 13], [48, 3, 19, 13], [8, 17, 19, 13], [28, 17, 19, 13], [48, 17, 19, 13]].map(b => b.concat("opacity:.8"))),
      fait: srcs => gal({ cols: colonnesPour((srcs || []).length, 4), gap: 2, survol: "clair" }, 860, 430, "Galerie")(srcs) },
    { id: "gal-legendes", nom: "Grille et légendes", mots: "galerie légendes titres dessous", photos: "plusieurs", mini: ps([[6, 3, 19, 14, "opacity:.8"], [28, 3, 19, 14, "opacity:.8"], [50, 3, 19, 14, "opacity:.8"], [6, 20, 14, 2], [28, 20, 14, 2], [50, 20, 14, 2]]),
      fait: srcs => { const f = gal({ cols: 3, gap: 24, ratio: "4/3", legendes: "dessous", rayon: 6 }, 900, 480, "Galerie")(srcs); f.data.items.forEach((x, i) => { x.legende = "Légende " + (i + 1); }); return f; } },
    { id: "gal-ronds", nom: "Ronds", mots: "galerie cercles ronds portraits", photos: "plusieurs", mini: ps([[6, 6, 18, 18, "border-radius:50%;opacity:.8"], [28, 6, 18, 18, "border-radius:50%;opacity:.8"], [50, 6, 18, 18, "border-radius:50%;opacity:.8"]]),
      fait: srcs => gal({ cols: colonnesPour((srcs || []).length, 4), gap: 24, rayon: 999 }, 860, 230, "Galerie ronde")(srcs) },
    { id: "gal-diapo-vignettes", nom: "Diaporama et vignettes", mots: "galerie diaporama miniatures vignettes slider", photos: "plusieurs", mini: ps([[10, 2, 54, 20, "opacity:.8"], [10, 24, 10, 6, "opacity:.6"], [22, 24, 10, 6, "opacity:.6"], [34, 24, 10, 6, "opacity:.6"], [46, 24, 10, 6, "opacity:.6"]]),
      fait: gal({ mode: "diapo", clic: "", survol: "", auto: true, duree: 5, fleches: true, points: false, vig: "b", vigt: 70, vigg: 8 }, 760, 540, "Diaporama") },
    { id: "gal-diapo-fondu", nom: "Fondu plein cadre", mots: "galerie diaporama fondu enchaîné automatique", photos: "plusieurs", mini: ps([[4, 2, 66, 26, "opacity:.8"], [30, 24, 3, 3, "border-radius:50%;background:#0b0a10"], [36, 24, 3, 3, "border-radius:50%;background:#0b0a10"], [42, 24, 3, 3, "border-radius:50%;background:#0b0a10"]]),
      fait: gal({ mode: "diapo", effet: "fondu", fd: 1.2, clic: "", survol: "", auto: true, duree: 4, fleches: false, points: true }, 960, 520, "Diaporama en fondu") },
    { id: "gal-bande-large", nom: "Bande de vignettes", mots: "galerie bande défilante carrousel", photos: "plusieurs", mini: ps([[2, 8, 16, 14, "opacity:.8"], [20, 8, 16, 14, "opacity:.8"], [38, 8, 16, 14, "opacity:.8"], [56, 8, 16, 14, "opacity:.8"]]),
      fait: gal({ mode: "bande", vis: 4, vism: 2, gap: 12, survol: "", auto: true, duree: 3, fleches: true, points: false, ratio: "", rayon: 10 }, 1000, 240, "Bande d'images") },
  ]);

  /* =====================================================================================================================
     Vidéo et son : avec leur titre ; l'adresse ou le fichier se donne ensuite dans le volet de droite
     ===================================================================================================================== */
  ajouteModeles("Vidéo et son", [
    { id: "film-titre", nom: "Vidéo et titre", mots: "vidéo youtube vimeo titre légende bande-annonce", mini: ps([[8, 2, 58, 4], [8, 9, 58, 20, "opacity:.6"]]),
      fait: boite(760, 520, 330, 270, "Vidéo et titre", () => [
        ["texte", { html: "Le titre de la vidéo" }, secG(0, 0, 760), secG(0, 0, 330), styleSec("t3"), "Titre"],
        ["film", { source: "youtube", url: "", commandes: true, auclic: true }, secG(0, 60, 760, { h: 428 }), secG(0, 46, 330, { h: 186 }), { rayon: 14 }, null],
        ["texte", { html: "Une ligne pour dire ce qu'on va voir." }, secG(0, 496, 760, { fs: 14 }), secG(0, 238, 330, { fs: 13 }), styleSec("t5", { color: coulTexte(65) }), "Légende"]]) },
    { id: "film-arrondi", nom: "Vidéo arrondie", mots: "vidéo youtube coins arrondis ombre", mini: ps([[8, 3, 58, 25, "opacity:.6;border-radius:6px"]]),
      fait: objet("film", { source: "youtube", url: "", commandes: true, auclic: true }, 760, 428, { nom: "Vidéo", c: { rayon: 22, omb: { x: 0, y: 18, f: 40, e: 0, c: "#00000080" } } }) },
    { id: "son-carte", nom: "Son en carte", mots: "son audio podcast musique extrait lecteur carte", mini: ps([[6, 4, 62, 24, "opacity:.3;border-radius:4px"], [12, 8, 26, 3], [12, 17, 50, 5, "opacity:.7;border-radius:3px"]]),
      fait: objet("son", { src: "", titre: "Titre de l'extrait", tt: 18, tc: LAVANDE }, 440, 110, { nom: "Son", g: { pad: 18 }, c: { bg: "#ffffff0f", rayon: 16 } }) },
  ]);

  /* =====================================================================================================================
     Contenus : accordéons, onglets, tableaux, blocs
     ===================================================================================================================== */
  const ong = [["Premier onglet", "Le texte du premier onglet : double-clic pour l'écrire."], ["Deuxième", "Le texte du deuxième onglet."], ["Troisième", "Le texte du troisième onglet."]].map(([t, texte]) => ({ t, texte }));
  ajouteModeles("Contenus", [
    { id: "cont-accordeon-cartes", nom: "Accordéon en cartes", mots: "accordéon volets arrondis cartes", mini: ps([[6, 3, 62, 7, "opacity:.6;border-radius:4px"], [6, 12, 62, 7, "opacity:.6;border-radius:4px"], [6, 21, 62, 7, "opacity:.6;border-radius:4px"]]),
      fait: objet("accordeon", { items: [["Premier volet", "Le texte s'écrit ici : double-clic."], ["Deuxième volet", "Un autre texte."], ["Troisième volet", "Encore un texte."]].map(([t, texte], i) => ({ t, texte, ouvert: !i })), un: true, gap: 12, be: 0, rayon: 14, px: 22, py: 16, tf: "#ffffff12", ts: "#ffffff1f", cf: "#ffffff08", signe: "fleche", cote: "d", sc: LAVANDE }, 600, 280, { nom: "Accordéon" }) },
    { id: "cont-accordeon-traits", nom: "Accordéon à traits", mots: "accordéon volets lignes sobre plus moins", mini: ps([[6, 6, 50, 2], [62, 5, 4, 4], [6, 10, 62, 1, "opacity:.5"], [6, 16, 50, 2], [62, 15, 4, 4], [6, 20, 62, 1, "opacity:.5"]]),
      fait: objet("accordeon", { items: [["Premier volet", "Le texte s'écrit ici : double-clic."], ["Deuxième volet", "Un autre texte."], ["Troisième volet", "Encore un texte."]].map(([t, texte]) => ({ t, texte })), un: false, gap: 0, be: 1, bc: "#ffffff40", traits: true, py: 18, px: 0, tt: 20, signe: "", cote: "d", sc: LAVANDE }, 600, 240, { nom: "Accordéon" }) },
    { id: "cont-onglets-pilules", nom: "Onglets pilules", mots: "onglets arrondis boutons pastilles", mini: ps([[6, 4, 18, 6, "border-radius:6px"], [27, 4, 18, 6, "opacity:.4;border-radius:6px"], [48, 4, 18, 6, "opacity:.4;border-radius:6px"], [6, 14, 60, 2, "opacity:.7"], [6, 19, 44, 2, "opacity:.7"]]),
      fait: objet("onglets", { items: copie(ong), al: "c", gap: 8, px: 18, py: 8, rayon: 30, tf: "#ffffff12", af: LAVANDE, ac: NUIT, ae: 0, le: 0, cp: 22 }, 640, 240, { nom: "Onglets" }) },
    { id: "cont-onglets-cote", nom: "Onglets sur le côté", mots: "onglets vertical gauche colonne", mini: ps([[4, 4, 18, 5], [4, 12, 18, 5, "opacity:.4"], [4, 20, 18, 5, "opacity:.4"], [28, 4, 1, 22, "opacity:.5"], [34, 6, 34, 2, "opacity:.7"], [34, 11, 30, 2, "opacity:.7"]]),
      fait: objet("onglets", { items: copie(ong), pos: "g", ll: 200, gap: 4, px: 16, py: 12, tf: "transparent", af: "#ffffff12", ac: LAVANDE, at: LAVANDE, ae: 3, le: 1, lc: "#ffffff26", cp: 26 }, 760, 260, { nom: "Onglets" }) },
    { id: "cont-tableau-raye", nom: "Tableau rayé", mots: "tableau lignes alternées données liste", mini: ps([[4, 4, 66, 5], [4, 10, 66, 5, "opacity:.25"], [4, 16, 66, 5, "opacity:.1"], [4, 22, 66, 5, "opacity:.25"]]),
      fait: objet("tableau", { lignes: "Élément | Détail | Valeur\nPremier | Une précision | 10\nDeuxième | Une précision | 20\nTroisième | Une précision | 30\nQuatrième | Une précision | 40", entete: true, traits: "aucun", raies: true, rf: "#ffffff0f", tf: LAVANDE, tc: NUIT, px: 16, py: 12 }, 640, 240, () => ({ nom: "Tableau", c: Object.assign(texteSec(), { rayon: 12 }) })) },
    { id: "cont-blocs-icones", nom: "Blocs à symboles", mots: "blocs icônes symboles colonnes atouts", mini: mt("★ ✦ ♥", "font:400 16px system-ui;color:var(--lav);letter-spacing:6px"),
      fait: objet("blocs", blocs([["★", "Un atout"], ["✦", "Un autre"], ["♥", "Le dernier"]].map(([s, t]) => ({ t, texte: `<p style="font-size:2.4em;line-height:1;margin:0 0 .3em;color:${LAVANDE}">${s}\uFE0E</p><p>Une ou deux lignes pour l'expliquer.</p>` })), { al: "center", pad: 26 }), 900, 260, { nom: "Blocs" }) },
  ]);

  /* =====================================================================================================================
     Contact et partage : réseaux, partage
     ===================================================================================================================== */
  ajouteModeles("Contact et partage", [
    { id: "res-noms", nom: "Réseaux en noms", mots: "réseaux liens noms boutons arrondis", mini: mt("Insta · YouTube", "font:600 9px system-ui;border:1px solid var(--lav);border-radius:8px;padding:2px 5px"),
      fait: () => ({ sorte: "objet", type: "reseaux", w: 420, h: 40, nom: "Réseaux", data: { items: reseauxDuSite(), aff: "nom", forme: "libre", rayon: 30, taille: 40, gap: 10, k: 0.36, fond: "transparent", couleur: LAVANDE, be: 1.5, bc: LAVANDE, fonds: LAVANDE, couleurs: NUIT } }) },
    { id: "res-colonne", nom: "Réseaux en colonne", mots: "réseaux liste verticale noms", mini: mt("● Insta<br>● YouTube", "font:600 9px/1.5 system-ui;text-align:left"),
      fait: () => ({ sorte: "objet", type: "reseaux", w: 200, h: 150, nom: "Réseaux", data: { items: reseauxDuSite(), aff: "nom", sens: "v", forme: "carre", taille: 36, gap: 6, k: 0.4, fond: "transparent", couleur: coulTexte(), fonds: "transparent", couleurs: LAVANDE } }) },
    { id: "res-carres", nom: "Réseaux carrés", mots: "réseaux pastilles carrées contour", mini: ps([[14, 9, 12, 12, cadre], [31, 9, 12, 12, cadre], [48, 9, 12, 12, cadre]]),
      fait: () => ({ sorte: "objet", type: "reseaux", w: 180, h: 48, nom: "Réseaux", data: { items: reseauxDuSite(), forme: "carre", taille: 48, gap: 8, fond: "transparent", couleur: coulTexte(), be: 1, bc: coulTexte(40), fonds: LAVANDE, couleurs: NUIT } }) },
    { id: "partage-noms", nom: "Partager en boutons", mots: "partage partager boutons noms", mini: mt("Partager ↗", "font:600 10px system-ui;background:var(--lav);color:#0b0a10;border-radius:8px;padding:3px 7px"),
      fait: objet("partage", { sur: { facebook: true, whatsapp: true, mail: true, copier: true }, aff: "nom", forme: "libre", rayon: 30, taille: 38, gap: 8, k: 0.34, fond: LAVANDE, couleur: NUIT, fonds: BLANC }, 520, 38, { nom: "Partage" }) },
  ]);

  /* =====================================================================================================================
     Animé : comptes à rebours et bandeaux défilants
     ===================================================================================================================== */
  ajouteModeles("Animé", [
    { id: "anim-rebours-cases", nom: "Rebours en cases", mots: "compte à rebours cases date événement", mini: ps([[6, 6, 14, 18, "opacity:.6;border-radius:3px"], [23, 6, 14, 18, "opacity:.6;border-radius:3px"], [40, 6, 14, 18, "opacity:.6;border-radius:3px"], [57, 6, 12, 18, "opacity:.6;border-radius:3px"]]),
      fait: () => ({ sorte: "objet", type: "rebours", w: 560, h: 150, nom: "Compte à rebours", data: { date: dansUnMois(), ct: 56, gap: 12, sep: "", cf: "#ffffff12", cp: 18, cl: 110, rayon: 14, lt: 12, lc: LAVANDE } }) },
    { id: "anim-rebours-fin", nom: "Rebours fin", mots: "compte à rebours chiffres fins élégant", mini: mt("12:04:33", "font:200 15px system-ui;letter-spacing:1px"),
      fait: () => ({ sorte: "objet", type: "rebours", w: 720, h: 130, nom: "Compte à rebours", data: { date: dansUnMois(), ct: 64, ctm: 28, cg: "300", gap: 12, gapm: 4, sep: ":", lt: 10, lc: coulTexte(60) } }) },
    { id: "anim-bandeau-contour", nom: "Bandeau en contour", mots: "bandeau défilant texte contour creux", mini: mt("ABC ✦ ABC", "font:800 13px system-ui;color:transparent;-webkit-text-stroke:.8px var(--lav)"),
      fait: objet("defilant", { texte: "Votre phrase défile ici", sep: "✦", sc: LAVANDE, vitesse: 50, gap: 50 }, 1200, 110, { libre: true, nom: "Bandeau défilant", g: { fs: 72, pt: 10, pb: 10 }, c: { color: "transparent", contour: { e: 1.5, c: LAVANDE }, gras: "800" } }) },
    { id: "anim-bandeau-penche", nom: "Bandeau penché", mots: "bandeau défilant incliné ruban diagonale", mini: mt("ABC ✦ ABC", "font:800 10px system-ui;background:var(--lav);color:#0b0a10;padding:2px 5px;rotate:-5deg"),
      fait: objet("defilant", { texte: "Une nouvelle à annoncer\nUne autre phrase", sep: "★", vitesse: 70, gap: 40 }, 1400, 64, { libre: true, nom: "Bandeau défilant", g: { fs: 26, pt: 12, pb: 12, rot: -3 }, c: { bg: LAVANDE, color: NUIT, gras: "700", maj: "uppercase", ls: 1 } }) },
    { id: "anim-bandeau-double", nom: "Deux bandeaux croisés", mots: "bandeau défilant double croisé sens opposés", mini: ps([[0, 6, 74, 7, "rotate:-6deg"], [0, 17, 74, 7, "rotate:5deg;opacity:.6"]]),
      fait: () => ({ sorte: "objets", w: 1400, h: 170, wm: 360, hm: 120, nom: "Bandeaux croisés", objets: [
        ["defilant", { texte: "Une première phrase", sep: "✦", vitesse: 60, gap: 40 }, secG(0, 40, 1400, { fs: 26, pt: 12, pb: 12, rot: -3 }), secG(-20, 24, 400, { fs: 18, pt: 8, pb: 8, rot: -3 }), { bg: LAVANDE, color: NUIT, gras: "700", maj: "uppercase" }, "Bandeau"],
        ["defilant", { texte: "Une deuxième phrase", sep: "✦", vitesse: 60, gap: 40, sens: "d" }, secG(0, 70, 1400, { fs: 26, pt: 12, pb: 12, rot: 3 }), secG(-20, 50, 400, { fs: 18, pt: 8, pb: 8, rot: 3 }), { bg: NUIT, color: LAVANDE, gras: "700", maj: "uppercase", bd: { e: 1, c: LAVANDE } }, "Bandeau"],
      ] }) },
  ]);
})();
