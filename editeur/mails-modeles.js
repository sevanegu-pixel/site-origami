/* Origami Atelier : les modèles de mail. Les allures, les modèles de départ, les morceaux tout faits, les variables de chaque sorte de mail, et où tout cela se garde.
   - Les mails que le site envoie tout seul (réservations, formulaires) font partie du site : pages["*\/*"].page.mails = { id: modèle }. À l'enregistrement, chacun
     y garde aussi son résultat (fait : { objet, html, texte }, variables en place) ; mep.py en fait mails/<id>.json, à côté de formulaires.json, et les scripts
     Google du site les lisent là. L'adresse des images et des polices y est un mot convenu (BASE), que mep.py remplace par celle du site qu'il fabrique.
   - « Mes modèles » restent dans cet ordinateur (commun/mails.json dans l'appli Mac, sinon la mémoire du navigateur) : rien n'en part avec le site.
   Ce que les autres parties de l'appli appellent (réservations, formulaires) : mailsPrend, mailsModeles, mailsFait, mailsRempli, à la fin de ce fichier ;
   mailsChoisit et mailsOuvre, dans mails.js. L'événement « mails-change » ({ detail: { id } }) dit qu'un modèle du site a changé. */
"use strict";
const MailsModeles = (() => {
  const M = MailsMoteur, BASE = "https://mails.invalid/";

  /* ---------- les variables de chaque sorte de mail : [nom, ce qu'on lit, un exemple, une précision] ---------- */
  const V_PERSONNE = [["prenom", "Prénom", "Camille"], ["nom", "Nom", "Dupont"]];
  const V_SITE = [["site", "Nom du site", ""], ["lien_site", "Adresse du site", ""]];
  const VARIABLES = {
    resa: V_PERSONNE.concat([["titre", "Titre", "Le Bal des absents"], ["date", "Date entière", "samedi 12 décembre 2026"], ["heure", "Heure", "20\u00a0h"], ["lieu", "Lieu", "Théâtre du Loup, Genève"], ["adresse", "Adresse", "Chemin de la Gravière 10, 1227 Genève"], ["places", "Nombre de places", "2"], ["tarif", "Tarif", "Plein tarif, 25\u00a0CHF"], ["total", "Total", "50\u00a0CHF"], ["numero", "Numéro", "R-7F3K2"],
      ["options", "Options choisies", "Repas végétarien"], ["message", "Son message", "On vient avec une poussette."], ["mot", "Le mot de l'équipe", "La salle a pris l'eau cette nuit. On cherche une autre date, et on vous tient au courant.", "ce qu'on ajoute en annulant ou en changeant une date"], ["jour_semaine", "Jour de la semaine", "samedi"], ["jour", "Jour (chiffre)", "12"], ["mois", "Mois", "décembre"], ["annee", "Année", "2026"], ["duree", "Durée", "1\u00a0h\u00a010"], ["age", "Âge conseillé", "dès 8 ans"], ["infos", "Infos pratiques", "Entrée par la cour. Bar sur place."], ["avant", "Dans combien de temps", "demain", "« demain », « dans 3 jours »"],
      ["rang", "Rang sur la liste d'attente", "3"], ["delai", "Temps pour confirmer", "24\u00a0heures"], ["lien_confirmer", "Lien pour confirmer", "https://exemple.ch/confirmer"], ["lien_annuler", "Lien pour annuler", "https://exemple.ch/annuler"], ["lien_agenda", "Lien « Ajouter à mon agenda »", "https://exemple.ch/agenda"], ["image", "Image du spectacle", ""]], V_SITE),
    form: V_PERSONNE.concat([["formulaire", "Nom du formulaire", "Contact"], ["reponses", "Toutes les réponses", "", "une ligne par champ rempli"]], V_SITE),
    libre: V_PERSONNE.concat([["structure", "Structure", "Théâtre du Loup"], ["ville", "Ville", "Genève"], ["spectacle", "Spectacle", "Le Bal des absents"], ["date", "Date", "samedi 12 décembre 2026"]], V_SITE),
  };
  const LISTE_EXEMPLE = [{ champ: "Nom", valeur: "Camille Dupont" }, { champ: "E-mail", valeur: "camille@exemple.ch" }, { champ: "Message", valeur: "Bonjour,\nà quelle heure ouvrent les portes ?" }];
  const POURS = { resa: "Réservations", form: "Formulaires", libre: "À envoyer soi-même" };
  const ENPLUS = {};                  // celles que celui qui ouvre la fenêtre ajoute : les champs d'un formulaire, par exemple
  const variables = pour => (VARIABLES[pour] || VARIABLES.libre).concat(ENPLUS[pour] || []);
  const plusDeVariables = (pour, l) => { const connues = (VARIABLES[pour] || VARIABLES.libre).map(v => v[0]); ENPLUS[pour] = (l || []).map(v => Array.isArray(v) ? v : typeof v === "string" ? [v, v, ""] : [v.cle || v.nom, v.nom || v.cle, v.exemple || ""]).filter(v => v[0] && !connues.includes(v[0])); };
  let identite = { nom: "", adresse: "", mail: "", desc: "" };      // ce que le site dit de lui-même (reglages-site.js), lu à la première ouverture
  const lisIdentite = async () => { try { identite = Object.assign(identite, await ReglagesSite.identite()); } catch (e) { console.warn(e); } return identite; };
  function exemple(pour) {            // de quoi remplir un aperçu
    const r = {}; variables(pour).forEach(v => { r[v[0]] = v[2]; });
    r.site = identite.nom || "Le site"; r.lien_site = identite.adresse || "https://exemple.ch"; if (pour === "form") r.reponses = LISTE_EXEMPLE;
    return r;
  }

  /* ---------- les allures ---------- */
  /* Une allure ne dit que ce qu'elle change (MailsMoteur.ALLURE a tout le reste). a.pr est son nom ; ce que la personne change passe par-dessus. */
  const ALLURES = [
    ["site", "Comme le site", "Ses couleurs et ses polices : elles suivent le thème"],
    ["site-clair", "Comme le site, sur papier", "Les polices et la couleur du site, sur fond blanc"],
    ["sobre", "Tout simple", "Comme un mail tapé à la main", { fond: "#ffffff", carte: "", txt: "#202124", accent: "#1a56c4", pol: "Arial,sans-serif", fs: 15, lh: 1.6, mx: 24, haut: 8, bas: 20, kt: 0.72, bra: 4 }],
    ["lettre", "Lettre", "Une colonne étroite, une écriture de livre", { fond: "#fbfaf7", carte: "", txt: "#26231f", accent: "#7a3b2e", pol: '"Lora",Georgia,serif', fs: 18, lh: 1.7, par: 18, larg: 540, mx: 20, kt: 0.9, gt: 600, bst: "lien" }],
    ["papier", "Papier", "Une feuille blanche posée sur du lin", { fond: "#ece8df", carte: "#fffefb", txt: "#2a2622", accent: "#9c4a2f", pol: '"Work Sans",Arial,sans-serif', polt: '"DM Serif Display",Georgia,serif', gt: 400, kt: 1.08, haut: 34, bas: 34, ra: 3 }],
    ["carnet", "Carnet", "Écrit à la main, encre rouge", { cotem: 10, fond: "#efe5cf", carte: "#fbf5e6", txt: "#2d2a26", accent: "#c8432b", pol: '"Karla",Arial,sans-serif', polt: '"Amatic SC",cursive', kt: 1.5, gt: 700, lst: 1, bo: 2, bc: "#2d2a26", om: 7, omc: "#c8432b", bra: 0 }],
    ["affiche", "Affiche", "Jaune, noir, des lettres énormes", { fond: "#111111", carte: "#ffd60a", txt: "#111111", accent: "#111111", bc_: "#ffd60a", pol: '"Archivo",Arial,sans-serif', polt: '"Anton",Impact,sans-serif', kt: 1.55, gt: 400, majt: 1, lst: 0.5, bra: 0, bmaj: 1, bls: 1, bom: 5, bomc: "#ffffff", mx: 36 }],
    ["neon", "Néon", "Une nuit rose", { cotem: 8, fond: "#05040a", carte: "#0f0c1a", txt: "#f6eefc", titre: "#ff3fb4", accent: "#ff3fb4", pol: '"Space Grotesk",Arial,sans-serif', polt: '"Syne",Arial,sans-serif', gt: 800, kt: 1.1, bo: 2, bc: "#ff3fb4", bra: 30, bst: "contour", ra: 6 }],
    ["nuit", "Nuit", "Sombre et calme", { cotem: 8, fond: "#0c0d12", carte: "#171922", txt: "#eceef5", accent: "#8ab4ff", pol: '"Inter",Arial,sans-serif', gt: 600, ra: 14, bra: 10 }],
    ["piste", "Piste", "Rouge et or, comme sous un chapiteau", { cotem: 8, fond: "#7c1420", carte: "#fff8ec", txt: "#2b1512", titre: "#7c1420", accent: "#b3202a", pol: '"Nunito",Arial,sans-serif', polt: '"Abril Fatface",Georgia,serif', gt: 400, kt: 1.12, bo: 4, bc: "#d9a441", bra: 30, haut: 30, bas: 30 }],
    ["fanzine", "Fanzine", "Machine à écrire et photocopie", { cotem: 10, fond: "#d9d9d9", carte: "#ffffff", txt: "#111111", accent: "#111111", pol: '"Courier Prime","Courier New",monospace', polt: '"Archivo Black","Arial Black",sans-serif', gt: 400, kt: 1.1, fs: 15, bo: 3, bc: "#111111", bra: 0, bst: "contour", bbo: 3 }],
    ["revue", "Revue", "Beaucoup de blanc, de grands titres", { fond: "#ffffff", carte: "", txt: "#151515", accent: "#151515", pol: '"Inter",Arial,sans-serif', polt: '"Playfair Display",Georgia,serif', kt: 1.4, gt: 500, fs: 16, lh: 1.65, mx: 24, bra: 0, haut: 20 }],
    ["pastel", "Pastel", "Doux, arrondi", { cotem: 10, fond: "#f5e9ef", carte: "#ffffff", txt: "#3a2b35", accent: "#b04a7a", pol: '"Nunito",Arial,sans-serif', gt: 800, ra: 22, bra: 26, haut: 32, bas: 32 }],
    ["foret", "Forêt", "Vert et crème", { fond: "#dfe7dc", carte: "#fbfcf7", txt: "#1f2b22", accent: "#2f6b45", pol: '"Work Sans",Arial,sans-serif', polt: '"Fraunces",Georgia,serif', gt: 600, kt: 1.06, ra: 8, bra: 6 }],
    ["mer", "Grand large", "Bleu profond, accents orange", { fond: "#0f2a43", carte: "#ffffff", txt: "#12263a", titre: "#0f2a43", accent: "#d9541e", pol: '"Work Sans",Arial,sans-serif', polt: '"Oswald",Arial,sans-serif', gt: 600, majt: 1, lst: 0.5, bra: 3, haut: 32, bas: 32 }],
  ].map(([id, nom, dit, a]) => ({ id, nom, dit, a }));
  /* Les allures de l'appli Boîte mail, telles que son programme les écrit : un modèle repris de là-bas (mails-reprise.js) garde la sienne, qui se montre alors parmi les autres. */
  const REPRISES = (() => {
    const A = "Arial,sans-serif", G = "Georgia,serif", V = "Verdana,sans-serif", T = "'Trebuchet MS',sans-serif", C = "'Courier New',monospace", N = "'Arial Black',Arial,sans-serif";
    return [      // fond, carte, texte, accent, police, police des titres, coins, marge autour, contour (épaisseur, couleur, trait)
      ["epure", "Épure", "#ffffff", "", "#222222", "#7d3c5e", A, "", 0, 0], ["affiche", "Affiche", "#1d1d1b", "#fffaf0", "#1d1d1b", "#c0392b", G, N, 0, 24], ["carnet", "Carnet", "#efe7da", "#fffdf8", "#3b3024", "#8a5a2b", G, C, 6, 24, 1, "#cbb89a", "dashed"],
      ["programme", "Programme", "#f4f1ec", "#ffffff", "#2a2a2a", "#7d3c5e", G, "", 0, 28, 1, "#d9d2c5"], ["minimal", "Minimal", "#ffffff", "", "#111111", "#111111", "Helvetica,Arial,sans-serif", "", 0, 0], ["pastel", "Pastel", "#f6f0fa", "#ffffff", "#3a3346", "#9b7bc8", V, "", 14, 24],
      ["contraste", "Contraste", "#000000", "#ffffff", "#000000", "#e4002b", A, N, 0, 20, 3, "#000000"], ["kraft", "Kraft", "#c8a97e", "#f3e6d0", "#3d2b1f", "#7a3e1d", G, T, 4, 24], ["neon", "Néon", "#0d0b1a", "#17142b", "#e9e6ff", "#ff3fb4", V, T, 10, 24],
      ["classique", "Classique", "#f7f5f2", "#ffffff", "#2b2b2b", "#7d3c5e", G, "", 2, 32, 1, "#e6e0d8"], ["lettre", "Lettre", "#e9e3d6", "#fffdf6", "#2b2620", "#5a3e2b", G, "", 2, 36, 1, "#ddd3c0"], ["papier", "Papier", "#e4dac4", "#fbf5e6", "#3a3226", "#7b4b2a", G, C, 4, 28, 1, "#d6c6a3"],
      ["carton", "Carton", "#8c7c66", "#d6c7ab", "#2a2219", "#3d2b1f", T, "Impact,'Arial Narrow',sans-serif", 0, 24, 2, "#6f604c"],
    ].map(([id, nom, fond, carte, txt, accent, pol, polt, ra, marge, bo, bc, bs]) => ({ id: "bm-" + id, nom, dit: "Celle de Boîte mail", a: Object.assign({ fond, carte, txt, accent, pol, fs: 15, ra, bra: 6, bpx: 24, bpy: 13, cotem: marge ? 8 : 0 }, autour(marge), polt && { polt }, bo && { bo, bc }, bs && { bs }) }));
  })();
  function autour(m) { const d = Math.max(18, m); return { haut: m, bas: m, mx: d, hautc: d - 8, basc: d - 6 }; }      // sa marge, dehors et dedans
  const vive = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
  function allureSite(clair) {        // d'après le thème du site ; les couleurs y restent liées
    const t = themeCourant(), C = couleursTheme(), S = stylesTheme(), lie = c => ecritLiee(c.id, c.v.slice(0, 7)), hex = c => c.v.slice(0, 7).toLowerCase();
    const fond = C.find(c => /fond|background/i.test(c.nom)) || C[0] || { id: "", v: "#ffffff" }, txt = C.find(c => /texte|text/i.test(c.nom)) || C[1] || { id: "", v: "#1d1a27" };
    const dessous = clair ? "#ffffff" : hex(fond), autres = C.filter(c => c !== fond && c !== txt && vive(hex(c)) > 24), accent = autres.find(c => M.contraste(hex(c), dessous) >= (clair ? 4.5 : 3)) || autres.sort((a, b) => M.contraste(hex(b), dessous) - M.contraste(hex(a), dessous))[0] || txt;
    const h1 = S.find(s => s.id === "t1") || S[0] || {}, p = S.find(s => s.id === "t5") || S[S.length - 1] || {}, r = { pol: p.font || "Arial,sans-serif", polt: h1.font || "", gt: +h1.gras || 700, majt: h1.maj === "uppercase" ? 1 : 0, accent: lie(accent) };
    const b = t.bouton || {}; if (b.ra != null) r.bra = Math.min(40, +b.ra || 0);
    return Object.assign(r, clair ? { fond: M.melange("#ffffff", hex(accent), 0.09), carte: "#ffffff", txt: "#1d1a27" } : { fond: lie(fond), carte: "", txt: lie(txt), kt: 1.08 });
  }
  const allure = pr => pr === "site" || !pr ? allureSite() : pr === "site-clair" ? allureSite(true) : (ALLURES.concat(REPRISES).find(x => x.id === pr) || {}).a || {};
  const entier = m => Object.assign({}, m, { a: Object.assign({}, allure((m.a || {}).pr), m.a) });      // le modèle avec toute son allure, prêt pour MailsMoteur.compile

  /* ---------- les modèles de départ ---------- */
  /* Chacun se fabrique à la demande : fait(S, t) → { objet, avant, b }, où S est l'identité du site et t(vous, tu) choisit selon qu'on dit « vous » ou « tu ». */
  const B = (t, p) => Object.assign({ id: M.idBloc(), t }, M.BLOCS[t].neuf(), p), copieP = h => "<p>" + [].concat(h).join("</p><p>") + "</p>";
  const titre = (h, n, p) => B("titre", Object.assign({ h, n: n || 1 }, p)), texte = (h, p) => B("texte", Object.assign({ h: copieP(h) }, p)), bouton = (t, u, p) => B("bouton", Object.assign({ l: [{ t, u }] }, p)), photo = p => B("image", Object.assign({ im: { src: "", alt: "" } }, p));
  const cols = (c, p) => B("colonnes", Object.assign({ c: c.map(x => Array.isArray(x) ? { b: x } : x) }, p)), si = (v, b) => Object.assign(b, { si: { v } });
  const enseigne = (S, p) => B("texte", Object.assign({ h: `<p><a href="index.html">${esc(S.nom || "Le nom du site")}</a></p>`, fs: 14, g: 700, maj: 1, ls: 2, pb: 2, lnu: 1, c: "accent" }, p));
  const pied = (S, p) => [B("ligne", { pt: 26 }), B("texte", Object.assign({ h: copieP(`${esc(S.nom || "Le nom du site")}<br><a href="index.html">${esc((S.adresse || "www.mon-site.ch").replace(/^https?:\/\//, ""))}</a>${S.mail ? ` · <a href="mailto:${esc(S.mail)}">${esc(S.mail)}</a>` : ""}`), fs: 13, doux: 1, al: "center", par: 6 }, p))];
  const sortirListe = t => B("texte", { h: copieP(t("Vous recevez ce mail parce que vous êtes inscrit·e à notre infolettre. Pour ne plus la recevoir, répondez « stop ».", "Tu reçois ce mail parce que tu es inscrit·e à notre infolettre. Pour ne plus la recevoir, réponds « stop ».")), fs: 12, doux: 1, al: "center", pt: 0 });
  const DEPARTS = [
    /* ---- les réservations ---- */
    { id: "resa-confirmation", pour: "resa", nom: "Réservation confirmée", dit: "Part dès qu'une réservation est prise, avec le billet",
      fait: (S, t) => ({ objet: t("Votre réservation : {{titre}}, {{date}}", "Ta réservation : {{titre}}, {{date}}"), avant: t("C'est réservé. Votre billet est dans ce mail.", "C'est réservé. Ton billet est dans ce mail."), b: [
        enseigne(S), titre("C'est réservé, {{prenom}} !"), texte(t("Votre réservation est confirmée. Voici votre billet : gardez ce mail et montrez-le à l'entrée.", "Ta réservation est confirmée. Voici ton billet : garde ce mail et montre-le à l'entrée.")),
        B("billet"), si("lien_agenda", bouton("Ajouter à mon agenda", "{{lien_agenda}}")),
        titre("Pour venir", 3, { pt: 22 }), B("infos", { s: "dessus", l: [{ k: "Adresse", v: "{{adresse}}" }, { k: "Tarif", v: "{{tarif}}" }, { k: "À régler", v: "{{total}}" }, { k: "Options", v: "{{options}}" }, { k: "Durée", v: "{{duree}}" }, { k: "Âge", v: "{{age}}" }] }),
        si("infos", texte("{{infos}}")), si("message", B("avis", { h: copieP(t("Votre message : {{message}}", "Ton message : {{message}}")), g: "accent", ic: "✎" })),
        si("lien_annuler", texte(t("Un empêchement ? <a href=\"{{lien_annuler}}\">Annulez votre réservation</a> : vos places serviront à quelqu'un d'autre.", "Un empêchement ? <a href=\"{{lien_annuler}}\">Annule ta réservation</a> : tes places serviront à quelqu'un d'autre."), { doux: 1, fs: 14 })),
      ].concat(pied(S)) }) },
    { id: "resa-attente", pour: "resa", nom: "Liste d'attente", dit: "C'est complet : la personne est notée en attente",
      fait: (S, t) => ({ objet: "Liste d'attente : {{titre}}, {{date}}", avant: t("C'est complet pour l'instant, mais vous êtes sur la liste.", "C'est complet pour l'instant, mais tu es sur la liste."), b: [
        enseigne(S), titre(t("Vous êtes sur la liste d'attente", "Tu es sur la liste d'attente")), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("<strong>{{titre}}</strong> est complet pour l'instant. Votre demande est bien notée, et nous vous écrirons dès qu'une place se libère.", "<strong>{{titre}}</strong> est complet pour l'instant. Ta demande est bien notée, et on t'écrit dès qu'une place se libère.")]),
        si("rang", B("numero", { s: "plein", k: t("Votre place sur la liste", "Ta place sur la liste"), v: "{{rang}}" })), B("infos", { l: [{ k: "Date", v: "{{date}}" }, { k: "Heure", v: "{{heure}}" }, { k: "Lieu", v: "{{lieu}}" }, { k: "Places", v: "{{places}}" }] }),
        B("avis", { h: copieP(t("Ce mail n'est pas un billet : il ne garantit pas l'entrée.", "Ce mail n'est pas un billet : il ne garantit pas l'entrée.")), g: "attention" }), si("lien_annuler", texte(t("Plus envie, plus disponible ? <a href=\"{{lien_annuler}}\">Quittez la liste</a>.", "Plus envie, plus dispo ? <a href=\"{{lien_annuler}}\">Quitte la liste</a>."), { doux: 1, fs: 14 })),
      ].concat(pied(S)) }) },
    { id: "resa-liberee", pour: "resa", nom: "Une place s'est libérée", dit: "À la première personne de la liste d'attente",
      fait: (S, t) => ({ objet: "Une place s'est libérée : {{titre}}, {{date}}", avant: t("Confirmez vite : la suivante attend.", "Confirme vite : la personne suivante attend."), b: [
        enseigne(S), titre("Bonne nouvelle, {{prenom}} !"), texte(t("Une place s'est libérée pour <strong>{{titre}}</strong>. Elle est à vous{{#si delai}} si vous la confirmez dans les {{delai}}{{/si}}.", "Une place s'est libérée pour <strong>{{titre}}</strong>. Elle est à toi{{#si delai}} si tu la confirmes dans les {{delai}}{{/si}}.")),
        B("date", { s: "feuillet", iso: "", tt: "{{titre}}", ou: "{{lieu}}" }), bouton(t("Je confirme ma venue", "Je confirme ma venue"), "{{lien_confirmer}}", { large: 1, om: 5 }),
        si("lien_annuler", texte(t("Vous ne pouvez plus venir ? <a href=\"{{lien_annuler}}\">Laissez la place</a>, la personne suivante sera prévenue.", "Tu ne peux plus venir ? <a href=\"{{lien_annuler}}\">Laisse la place</a>, la personne suivante sera prévenue."), { doux: 1, fs: 14 })),
      ].concat(pied(S)) }) },
    { id: "resa-rappel", pour: "resa", nom: "Rappel avant le spectacle", dit: "La veille, ou quelques jours avant",
      fait: (S, t) => ({ objet: t("{{titre}} : on vous attend {{avant|bientôt}}", "{{titre}} : on t'attend {{avant|bientôt}}"), avant: "{{date}}, {{heure}}, {{lieu}}", b: [
        enseigne(S), titre(t("On vous attend {{avant|bientôt}} !", "On t'attend {{avant|bientôt}} !")), B("date", { s: "ruban", iso: "", tt: "{{titre}}", ou: "{{lieu}}" }), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Petit rappel : vous avez {{#si places = 1}}une place réservée{{/si}}{{#sinon places = 1}}{{places}} places réservées{{/sinon}}. Arrivez un quart d'heure avant, le temps de s'installer.", "Petit rappel : tu as {{#si places = 1}}une place réservée{{/si}}{{#sinon places = 1}}{{places}} places réservées{{/sinon}}. Arrive un quart d'heure avant, le temps de s'installer.")]),
        B("infos", { l: [{ k: "Heure", v: "{{heure}}" }, { k: "Adresse", v: "{{adresse}}" }, { k: "Durée", v: "{{duree}}" }, { k: "Numéro", v: "{{numero}}" }, { k: "À régler", v: "{{total}}" }] }), si("infos", texte("{{infos}}")),
        si("lien_annuler", B("avis", { h: copieP(t("Un empêchement de dernière minute ? <a href=\"{{lien_annuler}}\">Libérez vos places</a> : d'autres attendent.", "Un empêchement de dernière minute ? <a href=\"{{lien_annuler}}\">Libère tes places</a> : d'autres attendent.")), g: "info" })),
      ].concat(pied(S)) }) },
    { id: "resa-annulation", pour: "resa", nom: "Annulation faite", dit: "Confirme à la personne qu'elle a bien annulé",
      fait: (S, t) => ({ objet: "Réservation annulée : {{titre}}, {{date}}", avant: t("Vos places sont de nouveau libres.", "Tes places sont de nouveau libres."), b: [
        enseigne(S), titre(t("C'est annulé", "C'est annulé")), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Votre réservation pour <strong>{{titre}}</strong>, le {{date}} à {{heure}}, est annulée. Merci d'avoir prévenu : les places serviront à d'autres.", "Ta réservation pour <strong>{{titre}}</strong>, le {{date}} à {{heure}}, est annulée. Merci d'avoir prévenu : les places serviront à d'autres.")]),
        bouton("Voir les autres dates", "{{lien_site}}", { s: "contour" }),
      ].concat(pied(S)) }) },
    { id: "resa-annule", pour: "resa", nom: "Spectacle annulé", dit: "La représentation n'aura pas lieu",
      fait: (S, t) => ({ objet: "Annulé : {{titre}}, {{date}}", avant: "La représentation n'aura pas lieu.", b: [
        enseigne(S), B("avis", { h: copieP("<strong>La représentation du {{date}} est annulée.</strong>"), g: "alerte", s: "plein" }), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Nous sommes désolés : <strong>{{titre}}</strong>, prévu le {{date}} à {{heure}} ({{lieu}}), n'aura pas lieu. Votre réservation est annulée, vous n'avez rien à faire.", "On est désolés : <strong>{{titre}}</strong>, prévu le {{date}} à {{heure}} ({{lieu}}), n'aura pas lieu. Ta réservation est annulée, tu n'as rien à faire.")]), si("mot", texte("{{mot}}")),
        bouton("Voir les autres dates", "{{lien_site}}"), texte(t("Une question ? Répondez simplement à ce mail.", "Une question ? Réponds simplement à ce mail."), { doux: 1 }),
      ].concat(pied(S)) }) },
    { id: "resa-change", pour: "resa", nom: "Changement de date ou de lieu", dit: "Ce qui a changé, et de quoi annuler",
      fait: (S, t) => ({ objet: "Du changement : {{titre}}", avant: "{{date}}, {{heure}}, {{lieu}}", b: [
        enseigne(S), titre("Du changement pour {{titre}}"), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("La représentation pour laquelle vous avez réservé a changé. Voici les bonnes informations :", "La représentation pour laquelle tu as réservé a changé. Voici les bonnes informations :")]),
        B("date", { s: "feuillet", iso: "", tt: "{{titre}}", ou: "{{lieu}}" }), B("infos", { l: [{ k: "Heure", v: "{{heure}}" }, { k: "Adresse", v: "{{adresse}}" }, { k: "Places", v: "{{places}}" }, { k: "Numéro", v: "{{numero}}" }] }), si("mot", texte("{{mot}}")),
        texte(t("Votre réservation reste valable. Si cela ne vous convient plus, <a href=\"{{lien_annuler}}\">annulez-la</a> en un clic.", "Ta réservation reste valable. Si ça ne te va plus, <a href=\"{{lien_annuler}}\">annule-la</a> en un clic.")), si("lien_agenda", bouton("Mettre à jour mon agenda", "{{lien_agenda}}", { s: "contour" })),
      ].concat(pied(S)) }) },
    { id: "resa-merci", pour: "resa", nom: "Merci d'être venu", dit: "Le lendemain : un mot, des photos, la suite",
      fait: (S, t) => ({ objet: t("Merci d'avoir été là", "Merci d'avoir été là"), avant: "Et après ?", b: [
        enseigne(S), photo({ bord: 1 }), titre("Merci, {{prenom}} !"), texte([t("Merci d'avoir été avec nous pour <strong>{{titre}}</strong>. Un spectacle existe grâce à celles et ceux qui viennent le voir.", "Merci d'avoir été avec nous pour <strong>{{titre}}</strong>. Un spectacle existe grâce à celles et ceux qui viennent le voir."), t("Un mot, une photo, une critique ? Répondez à ce mail, on lit tout. Et si vous avez aimé, parlez-en autour de vous : c'est la meilleure publicité.", "Un mot, une photo, une critique ? Réponds à ce mail, on lit tout. Et si tu as aimé, parles-en autour de toi : c'est la meilleure publicité.")]),
        bouton("Voir les prochaines dates", "{{lien_site}}"),
      ].concat(pied(S)) }) },
    /* ---- les formulaires ---- */
    { id: "form-reponse", pour: "form", nom: "Bien reçu", dit: "La réponse automatique à qui remplit un formulaire",
      fait: (S, t) => ({ objet: t("Votre message est bien arrivé", "Ton message est bien arrivé"), avant: t("Nous vous répondons vite.", "On te répond vite."), b: [
        enseigne(S), titre("Merci{{#si prenom}}, {{prenom}}{{/si}} !"), texte(t("Votre message est bien arrivé. Nous le lisons et nous vous répondons dès que possible.", "Ton message est bien arrivé. On le lit et on te répond dès que possible.")), bouton(t("Retourner sur le site", "Retourner sur le site"), "index.html", { s: "contour" }),
      ].concat(pied(S)) }) },
    { id: "form-recu", pour: "form", nom: "Un message du site", dit: "Le mail que toi, tu reçois quand quelqu'un écrit",
      fait: () => ({ objet: "{{formulaire}} : {{nom}}", avant: "", b: [
        texte("Formulaire : {{formulaire}}", { doux: 1, fs: 13, pb: 0 }), titre("{{prenom}} {{nom|Un visiteur}} a écrit", 2), B("reponses"), texte("Pour répondre, il suffit de répondre à ce mail.", { doux: 1, fs: 13 }),
      ] }) },
    { id: "infolettre-bienvenue", pour: "form", nom: "Bienvenue dans l'infolettre", dit: "Juste après une inscription",
      fait: (S, t) => ({ objet: "Bienvenue !", avant: t("Votre inscription est bien prise en compte.", "Ton inscription est bien prise en compte."), b: [
        enseigne(S), titre("Bienvenue{{#si prenom}}, {{prenom}}{{/si}} !"), texte([t("Votre inscription est bien prise en compte. Nous écrivons peu, et seulement quand il se passe quelque chose : une création, une tournée, un atelier.", "Ton inscription est bien prise en compte. On écrit peu, et seulement quand il se passe quelque chose : une création, une tournée, un atelier."), t("D'ici là, tout est sur le site.", "D'ici là, tout est sur le site.")]), bouton("Voir le site", "index.html"),
      ].concat(pied(S), sortirListe(t)) }) },
    /* ---- ceux qu'on envoie soi-même ---- */
    { id: "mot", pour: "libre", nom: "Un mot", dit: "Un mail simple, bien présenté",
      fait: (S, t) => ({ objet: "", avant: "", a: "sobre", b: [texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), "Écrire ici.", t("Bien à vous,", "À bientôt,")]), B("texte", { h: copieP(`<strong>Prénom Nom</strong><br>${esc(S.nom || "")}<br><a href="index.html">${esc((S.adresse || "").replace(/^https?:\/\//, ""))}</a>`), fs: 14, par: 4 })] }) },
    { id: "annonce", pour: "libre", nom: "Annonce de spectacle", dit: "Une grande image, la date, un bouton",
      fait: (S, t) => ({ objet: "Le titre du spectacle, le 12 mars", avant: "Une phrase qui donne envie d'ouvrir.", b: [
        photo({ bord: 1 }), enseigne(S, { al: "center", pt: 24 }), titre("Le titre du spectacle", 1, { al: "center", fs: 46 }), B("date", { s: "ruban", iso: "2027-03-12T20:00", tt: "", ou: "Le lieu, la ville" }), texte("Deux ou trois phrases pour dire ce qu'on va voir, et pourquoi il faut venir. Court, concret, avec une image forte.", { al: "center", fs: 18 }),
        bouton("Réserver", "index.html", { al: "center", om: 5, px: 40, py: 18, fs: 18 }), B("citation", { s: "guillemets", al: "center", h: "Une phrase de la presse, qui claque.", qui: "Le nom du journal" }),
        cols([[B("infos", { s: "dessus", l: [{ k: "Durée", v: "1 h 10" }, { k: "Dès", v: "8 ans" }] })], [B("infos", { s: "dessus", l: [{ k: "Tarif", v: "Prix libre" }, { k: "Adresse", v: "Rue, numéro, ville" }] })]]),
      ].concat(pied(S)) }) },
    { id: "infolettre", pour: "libre", nom: "Infolettre", dit: "Un mot d'entrée, trois nouvelles, les dates",
      fait: (S, t) => ({ objet: "Les nouvelles de mars", avant: "Une création, une tournée, un atelier.", b: [
        enseigne(S, { al: "center" }), titre("Les nouvelles de mars", 1, { al: "center" }), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), "Trois lignes pour dire ce qui nous occupe en ce moment."], { al: "center" }),
        photo({ pt: 18 }), titre("La grande nouvelle", 2), texte("Ce qui se passe, en un paragraphe. Le reste se lit sur le site."), bouton("Lire la suite", "index.html"), B("ligne"),
        cols([[photo()], [titre("Une deuxième nouvelle", 3), texte("Deux phrases suffisent."), bouton("En savoir plus →", "index.html", { s: "lien" })]]), cols([[photo()], [titre("Une troisième nouvelle", 3), texte("Deux phrases suffisent."), bouton("En savoir plus →", "index.html", { s: "lien" })]], { inv: 1 }), B("ligne"),
        titre("Où nous voir", 2), B("agenda", { l: [{ iso: "2027-03-12T20:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }, { iso: "2027-03-20T19:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }, { iso: "2027-04-02T18:30", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }] }),
        B("reseaux", { al: "center", pt: 26 }),
      ].concat(pied(S), sortirListe(t)) }) },
    { id: "dates", pour: "libre", nom: "Prochaines dates", dit: "La tournée d'un coup d'œil",
      fait: (S, t) => ({ objet: "Où nous voir ce printemps", avant: "Trois dates, trois villes.", b: [
        enseigne(S), titre("En tournée"), texte("Une phrase sur la tournée, et la liste des dates."), B("agenda", { s: "gros", l: [{ iso: "2027-03-12T20:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }, { iso: "2027-03-20T19:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }, { iso: "2027-04-02T18:30", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }] }),
        bouton("Toutes les dates", "index.html", { s: "contour" }),
      ].concat(pied(S)) }) },
    { id: "invitation", pour: "libre", nom: "Invitation (presse, pros)", dit: "Une représentation, et de quoi répondre",
      fait: (S, t) => ({ objet: "Invitation : Le titre du spectacle, le 12 mars", avant: t("Une place vous attend.", "Une place t'attend."), b: [
        enseigne(S), titre("Invitation"), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Nous serions heureux de vous accueillir à la représentation de <strong>Titre du spectacle</strong>, notre dernière création.", "On serait heureux de t'accueillir à la représentation de <strong>Titre du spectacle</strong>, notre dernière création.")]),
        B("date", { s: "grand", iso: "2027-03-12T20:00", ou: "Le lieu, la ville" }), cols([[photo()], [texte("En deux phrases : de quoi ça parle, avec qui, quelle forme.")]]),
        bouton(t("Je viens", "Je viens"), `mailto:${S.mail || "contact@exemple.ch"}?subject=Je viens le 12 mars`, { l: [{ t: "Je viens", u: `mailto:${S.mail || "contact@exemple.ch"}?subject=Je%20viens%20le%2012%20mars` }, { t: "Recevoir le dossier", u: "index.html", s: "contour" }] }),
        texte(t("Deux places sont à votre nom jusqu'au 5 mars.", "Deux places sont à ton nom jusqu'au 5 mars."), { doux: 1 }),
      ].concat(pied(S)) }) },
    { id: "presentation", pour: "libre", nom: "Présenter un spectacle à un lieu", dit: "Un premier mail de diffusion, court",
      fait: (S, t) => ({ objet: "{{spectacle}} : une proposition pour {{structure|votre saison}}", avant: "Un spectacle pour la rue et la salle, 50 minutes.", a: "sobre", b: [
        texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Je vous écris de la part de " + esc(S.nom || "notre compagnie") + ". Nous créons <strong>{{spectacle}}</strong>, un spectacle qui aurait toute sa place dans votre programmation.", "Je t'écris de la part de " + esc(S.nom || "notre compagnie") + ". On crée <strong>{{spectacle}}</strong>, un spectacle qui aurait toute sa place dans ta programmation.")]),
        photo({ w: 100 }), B("liste", { m: "→", l: [{ h: "En une phrase : ce qu'on y voit." }, { h: "La durée, le public, l'espace qu'il faut." }, { h: "Les prochaines dates où le voir." }] }), bouton("Voir la vidéo", "index.html", { l: [{ t: "Voir la vidéo", u: "index.html" }, { t: "Le dossier", u: "index.html", s: "contour" }] }),
        texte([t("Auriez-vous dix minutes cette semaine pour en parler ?", "Tu aurais dix minutes cette semaine pour en parler ?"), t("Bien à vous,", "À bientôt,")]), B("texte", { h: copieP(`<strong>Prénom Nom</strong><br>${esc(S.nom || "")}<br><a href="index.html">${esc((S.adresse || "").replace(/^https?:\/\//, ""))}</a>`), fs: 14, par: 4 }),
      ] }) },
    { id: "relance", pour: "libre", nom: "Relance", dit: "Quelques lignes, une semaine après",
      fait: (S, t) => ({ objet: t("{{spectacle}} : avez-vous pu regarder ?", "{{spectacle}} : tu as pu regarder ?"), avant: t("Avez-vous eu le temps de regarder ?", "Tu as eu le temps de regarder ?"), a: "sobre", b: [texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Je me permets de revenir vers vous au sujet de <strong>{{spectacle}}</strong>. Avez-vous eu le temps de regarder la vidéo ?", "Je reviens vers toi au sujet de <strong>{{spectacle}}</strong>. Tu as eu le temps de regarder la vidéo ?"), t("Si ce n'est pas le bon moment, dites-le-moi simplement, je vous recontacterai plus tard.", "Si ce n'est pas le bon moment, dis-le-moi simplement, je te recontacterai plus tard."), t("Bien à vous,", "À bientôt,")]), B("texte", { h: copieP(`<strong>Prénom Nom</strong><br>${esc(S.nom || "")}`), fs: 14, par: 4 })] }) },
    { id: "presse", pour: "libre", nom: "Communiqué de presse", dit: "L'essentiel, les photos, un contact",
      fait: (S, t) => ({ objet: "Communiqué : Le titre du spectacle, du 12 au 20 mars", avant: "Première à Genève le 12 mars.", a: "revue", b: [
        texte("COMMUNIQUÉ DE PRESSE · le 1er mars 2027", { fs: 12, ls: 1.5, doux: 1 }), titre("Le titre du spectacle", 1), titre("Une phrase qui résume : quoi, où, quand.", 3, { g: 400, pt: 2 }), B("ligne"), photo(), texte(["<strong>Genève, le 12 mars.</strong> Le premier paragraphe dit tout : qui, quoi, où, quand, pourquoi.", "Le deuxième donne du relief : d'où vient le spectacle, ce qu'il a d'unique.", "Le troisième présente la compagnie."]),
        B("citation", { s: "trait", h: "Une phrase de l'artiste, à citer telle quelle.", qui: "Prénom Nom, mise en scène" }), titre("En pratique", 3), B("infos", { l: [{ k: "Dates", v: "Du 12 au 20 mars 2027" }, { k: "Lieu", v: "Le lieu, la ville" }, { k: "Durée", v: "1 h 10" }, { k: "Réservations", v: (S.adresse || "www.mon-site.ch").replace(/^https?:\/\//, "") }] }),
        bouton("Photos en haute définition", "index.html", { l: [{ t: "Photos en haute définition", u: "index.html" }, { t: "Dossier de presse", u: "index.html", s: "contour" }] }), B("avis", { h: copieP(`<strong>Contact presse</strong><br>Prénom Nom${S.mail ? ` · <a href="mailto:${esc(S.mail)}">${esc(S.mail)}</a>` : ""}`), g: "accent", ic: "", s: "contour" }),
      ] }) },
    { id: "atelier", pour: "libre", nom: "Stage ou atelier", dit: "Pour qui, quand, combien, comment s'inscrire",
      fait: (S, t) => ({ objet: "Atelier de cirque : il reste des places", avant: "Du 5 au 9 avril, dès 8 ans.", b: [
        enseigne(S), photo(), titre("Atelier de cirque"), texte("Ce qu'on y fait, avec qui, dans quel esprit."), B("infos", { s: "zebre", l: [{ k: "Quand", v: "Du 5 au 9 avril 2027" }, { k: "Où", v: "Le lieu, la ville" }, { k: "Pour qui", v: "Dès 8 ans" }, { k: "Prix", v: "150 CHF" }] }),
        titre("Au programme", 3), B("liste", { m: "1", ms: "rond", l: [{ h: "Jonglage et équilibre" }, { h: "Acrobatie" }, { h: "Une petite représentation le dernier jour" }] }), bouton("S'inscrire", "contact.html", { large: 1 }),
      ].concat(pied(S)) }) },
    { id: "benevoles", pour: "libre", nom: "Appel à coups de main", dit: "Bénévoles, matériel, logement",
      fait: (S, t) => ({ objet: t("On a besoin de vous", "On a besoin de toi"), avant: "Une soirée, deux heures, un repas offert.", b: [
        enseigne(S), titre(t("On a besoin de vous", "On a besoin de toi")), texte([t("Bonjour {{prenom}},", "Salut {{prenom}},"), t("Nous préparons la suite, et nous cherchons du monde. Une seule soirée, c'est déjà beaucoup.", "On prépare la suite, et on cherche du monde. Une seule soirée, c'est déjà beaucoup.")]),
        cols([{ b: [titre("Accueil", 3), texte("Deux heures, avant le spectacle.")], bg: "", bo: 2 }, { b: [titre("Bar", 3), texte("De 18 h à 22 h, à deux.")], bo: 2 }, { b: [titre("Montage", 3), texte("Le matin, avec des gants.")], bo: 2 }], { e: 14 }), bouton(t("Je donne un coup de main", "Je donne un coup de main"), `mailto:${S.mail || "contact@exemple.ch"}`), texte("Repas et entrée offerts, bonne ambiance garantie.", { doux: 1 }),
      ].concat(pied(S)) }) },
    { id: "reservez", pour: "libre", nom: "Bloquez la date", dit: "Presque rien : une date, en énorme",
      fait: (S, t) => ({ objet: t("Notez la date : 12 mars", "Note la date : 12 mars"), avant: "La suite bientôt.", a: "affiche", b: [
        titre(t("Notez la date", "Note la date"), 2, { al: "center", pt: 30 }), titre("12.03", 1, { al: "center", fs: 130, lh: 1, pt: 6 }), texte("20 h, quelque part à Genève. La suite bientôt.", { al: "center", fs: 20, g: 700 }), bouton("Ajouter à mon agenda", "index.html", { al: "center", pb: 34 }),
      ] }) },
    { id: "merci", pour: "libre", nom: "Remerciements", dit: "Après une tournée, un festival, une collecte",
      fait: (S, t) => ({ objet: "Merci", avant: "On n'y serait pas arrivés sans toi.".replace("sans toi", t("sans vous", "sans toi")), b: [
        enseigne(S, { al: "center" }), titre("Merci.", 1, { al: "center", fs: 60 }), texte(t("Douze dates, trois pays, et vous à chaque fois. Voici quelques images, pour le souvenir.", "Douze dates, trois pays, et toi à chaque fois. Voici quelques images, pour le souvenir."), { al: "center" }), B("galerie", { n: 2, l: [{ src: "", alt: "" }, { src: "", alt: "" }, { src: "", alt: "" }, { src: "", alt: "" }] }),
        cols([[B("numero", { k: "Représentations", v: "12", s: "nu" })], [B("numero", { k: "Personnes venues", v: "1800", s: "nu" })], [B("numero", { k: "Kilomètres", v: "4200", s: "nu" })]], { e: 12 }),
      ].concat(pied(S)) }) },
    { id: "voeux", pour: "libre", nom: "Vœux", dit: "Une image, une phrase",
      fait: (S, t) => ({ objet: "Belle année", avant: "De la part de toute l'équipe.", b: [photo({ bord: 1, im: { src: "", alt: "", t: { r: "3:2", c: [0, 0, 0, 16] } } }), titre("Belle année.", 1, { al: "center", fs: 54, pt: 16 }), texte(t("De la lumière, des rencontres, et des spectacles. À très vite, sur scène ou ailleurs.", "De la lumière, des rencontres, et des spectacles. À très vite, sur scène ou ailleurs."), { al: "center", fs: 18 })].concat(pied(S)) }) },
    { id: "video", pour: "libre", nom: "Nouvelle vidéo", dit: "Une image avec un bouton de lecture",
      fait: (S, t) => ({ objet: "La bande-annonce est là", avant: "Une minute trente.", b: [enseigne(S), titre("La bande-annonce est là"), texte("Une minute trente pour se faire une idée."), photo({ im: { src: "", alt: "Voir la vidéo", u: "index.html", t: { r: "16:9", play: 1 } } }), bouton("Regarder", "index.html"), B("agenda", { s: "lignes", l: [{ iso: "2027-03-12T20:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }] })].concat(pied(S)) }) },
    { id: "vide", pour: "libre", nom: "Page blanche", dit: "Partir de rien", fait: () => ({ objet: "", avant: "", b: [] }) },
  ];

  /* ---------- des morceaux tout faits, pour le volet « Ajouter » du créateur ---------- */
  const MORCEAUX = [
    ["entete-nom", "En-tête : le nom", S => [enseigne(S)]],
    ["entete-bande", "En-tête : une bande", S => [B("texte", { h: `<p><a href="index.html">${esc(S.nom || "Le nom du site")}</a></p>`, g: 700, maj: 1, ls: 2, al: "center", bg: "accent", pt: 20, pb: 20, lnu: 1 })]],
    ["entete-logo", "En-tête : le logo", () => [photo({ im: { src: ((reglagesSite().icone || {}).t) || "", alt: "Logo" }, w: 16, al: "center", pt: 18 })]],
    ["ouverture", "Grande image et titre", () => [photo({ bord: 1 }), titre("Le titre", 1, { al: "center", fs: 44 }), texte("Une phrase qui donne envie.", { al: "center", fs: 18 })]],
    ["spectacle", "Un spectacle", () => [cols([[photo({ im: { src: "", alt: "", t: { r: "4:5" } } })], [titre("Titre du spectacle", 2), texte("Deux phrases."), B("date", { s: "ligne", iso: "2027-03-12T20:00", tt: "", ou: "Le lieu, la ville" }), bouton("Réserver", "index.html")]])]],
    ["trois", "Trois colonnes", () => [cols([1, 2, 3].map(() => [photo({ im: { src: "", alt: "", t: { r: "1:1" } } }), titre("Un titre", 3), texte("Une phrase.")]), { e: 18 })]],
    ["cartes", "Deux cartes", () => [cols([1, 2].map(() => ({ bo: 1, px: 16, py: 16, ra: 8, b: [titre("Un titre", 3), texte("Deux phrases."), bouton("Voir →", "index.html", { s: "lien" })] })), { e: 16 })]],
    ["photo-texte", "Texte sur une photo", () => [B("boite", { al: "center", cadre: { bg: "#1d1a27", c: "#ffffff", px: 30, py: 70, im: { src: "", alt: "", t: { lum: -35 } } }, b: [titre("Un titre sur la photo"), texte("Une phrase."), bouton("Un bouton", "index.html")] })]],
    ["presse", "Ce qu'en dit la presse", () => [B("citation", { s: "guillemets", h: "Une phrase qui donne envie de venir.", qui: "Le nom du journal" }), B("citation", { s: "guillemets", h: "Une autre, plus courte.", qui: "Un autre journal" })]],
    ["signature", "Signature", S => [B("texte", { h: copieP(`<strong>Prénom Nom</strong><br>${esc(S.nom || "")}<br>${S.mail ? `<a href="mailto:${esc(S.mail)}">${esc(S.mail)}</a>` : ""}`), fs: 14, par: 4 })]],
    ["pied", "Pied de page", S => pied(S)],
    ["pied-reseaux", "Pied avec les réseaux", S => [B("reseaux", { al: "center", pt: 24 })].concat(pied(S).slice(1))],
  ].map(([id, nom, fait]) => ({ id, nom, fait }));

  /* ---------- faire un modèle neuf ---------- */
  const ton = tu => (vous, toi) => tu ? toi : vous;
  const sansVides = m => { M.chaque(m.b, b => { ["pt", "pb"].forEach(k => { if (b[k] === undefined) delete b[k]; }); }); return m; };
  function neuf(depart, o) {          // o : { tu, allure, photos : de vraies photos du site à la place des cases vides }
    o = o || {}; const d = DEPARTS.find(x => x.id === depart) || DEPARTS.find(x => x.id === "vide"), x = d.fait(identite, ton(o.tu));
    const m = sansVides({ id: d.id, nom: d.nom === "Page blanche" ? "Nouveau mail" : d.nom, pour: d.pour, objet: x.objet, avant: x.avant, a: { pr: o.allure || x.a || "site" }, b: x.b }); if (o.tu) m.tu = 1;
    if (o.photos) poseImages(m);
    return m;
  }
  /* Les photos du site qui font un beau mail : les vraies photos d'abord (un dessin au trait a peu de couleurs), couchées plutôt que debout. Lues une fois, en petit. */
  let belles = null, lecture = null;
  const RACINE = n => n.replace(/-(500|900|1800)\.(webp|jpe?g|png)$/i, "").replace(/\.\w+$/, "");
  function choisitPhotos() {
    return lecture || (lecture = (async () => {
      const F = new Map(); ((site && site.photos) || []).filter(n => /\.(jpe?g|png|webp|avif)$/i.test(n)).forEach(n => { const k = RACINE(n); F.set(k, (F.get(k) || []).concat(n)); });
      const l = [...F.values()], pas = Math.max(1, l.length / 48), c = document.createElement("canvas"); c.width = c.height = 20; const x = c.getContext("2d", { willReadFrequently: true });
      const V = await Promise.all(Array.from({ length: Math.min(48, l.length) }, (_, i) => l[Math.floor(i * pas)]).map(v => new Promise(ok => {
        const i = new Image(), petite = v.find(n => /-500\./.test(n)) || v[0], fin = r => { clearTimeout(t); ok(r); }, t = setTimeout(() => ok(null), 4000); i.onerror = () => fin(null);
        i.onload = () => { x.clearRect(0, 0, 20, 20); x.drawImage(i, 0, 0, 20, 20); const d = x.getImageData(0, 0, 20, 20).data, S = new Set(); let trous = 0, clair = 0; for (let k = 0; k < d.length; k += 4) { if (d[k + 3] < 250) trous++; if (d[k] > 235 && d[k + 1] > 235 && d[k + 2] > 235) clair++; S.add((d[k] >> 4) * 256 + (d[k + 1] >> 4) * 16 + (d[k + 2] >> 4)); } fin(trous > 20 || S.size < 40 || clair > 200 ? null : { src: "../photos/" + v[0], q: i.naturalWidth / i.naturalHeight, n: S.size }); };
        i.src = MailsImages.ici("../photos/" + petite);
      })));
      belles = V.filter(Boolean); if (!belles.length) belles = null;
    })().catch(e => console.warn(e)));
  }
  function photosPour(voulues) {      // une photo par place, la plus proche des proportions demandées, sans prendre deux fois la même
    if (!belles) return photosPourApercu(voulues.length);
    let libres = belles.slice();
    return voulues.map(q => { if (!libres.length) libres = belles.slice(); const x = libres.reduce((a, b) => Math.abs(Math.log(b.q / q)) + (1 - Math.min(1, b.n / 150)) * 0.5 < Math.abs(Math.log(a.q / q)) + (1 - Math.min(1, a.n / 150)) * 0.5 - 0.02 ? b : a); libres.splice(libres.indexOf(x), 1); return x.src; });
  }
  function altDe(src) {               // ce que montre une image, si le site le dit déjà : sa fiche dans les fichiers, ou la page ouverte
    let f = null; try { f = xpMedias.deSrc(src); } catch (e) {} if (f && f.f && f.f.alt) return f.f.alt;
    const n = u => RACINE(decodeURIComponent(String(u || "").split(/[?#]/)[0].split("/").pop())), i = doc && [...doc.images].find(x => x.alt && n(x.getAttribute("src")) === n(src)); return i ? i.alt : "";
  }
  function poseImages(m, gardees) {   // une image vide prend une photo du site, à changer ou à garder (im.auto) : on voit tout de suite un vrai mail
    const vides = [], note = (im, r) => { if (!im || im.src) return; if (r && !(im.t || {}).r) im.t = Object.assign({ r }, im.t); vides.push(im); };
    M.chaque(m.b, (b, l, i, parent) => { if (b.t === "image") note(b.im, parent && parent.t === "colonnes" ? "4:3" : "3:2"); if (b.t === "galerie") b.l.forEach(x => note(x, "1:1")); if (b.cadre) note(b.cadre.im, "3:2"); });
    if (vides.length) { const l = photosPour(vides.map(im => MailsImages.rapport(im.t) || 1.5)); vides.forEach((im, i) => { im.src = l[i]; if (!gardees) im.auto = 1; if (!im.alt) im.alt = altDe(l[i] || ""); }); }
    return m;
  }

  /* ---------- ce dont le moteur a besoin : les couleurs, les polices, les images, les adresses ---------- */
  const couleur = v => v === "accent" ? null : hexCouleur(v) || (/^#[0-9a-f]{6}/i.test(v || "") ? v.slice(0, 7) : "");
  const aToi = n => Polices.miennes().find(p => p.n === n);
  const fiche = n => (Polices.catalogue() || []).find(x => x.n === n);
  const genre = n => { const f = (fiche(n) || {}).f; return f === "titre" ? "serif" : f; };
  const police = base => n => { const p = aToi(n); if (p) return { css: facesPolice(p, u => base ? base + "fichiers/" + u.split("/").pop() : imports[u.split("/").pop()] || new URL(u, location.href).href) }; return fiche(n) ? { lien: (base || new URL("./", location.href).href) + `polices/${dossierPolice(n)}/police.css` } : null; };
  const lienSite = () => String(identite.adresse || "").replace(/\/*$/, "");
  const baseImages = () => { const a = lienSite(); return a ? a + (site.depot ? "/apercu/" : "/") : ""; };      // l'aperçu en ligne a toujours les derniers fichiers enregistrés ; le vrai site, seulement ceux d'avant la dernière publication
  const coulDe = m => { const a = M.allureDe(entier(m).a, { couleur }); return v => v === "accent" ? a.accent : couleur(v); };      // « accent » : la couleur des boutons de ce mail
  const contexte = m => ({ base: lienSite() ? lienSite() + "/" : "", court: !!(site.fabrique || {}).court, couleur: coulDe(m), genre, langue: reglagesSite().langue || "fr" });
  function compile(m, o) {            // o.but : « voir » (images de la mémoire, polices de l'appli), sinon « envoi » (tout en ligne) ; o.edition : avec les repères du créateur
    o = o || {}; const c = contexte(m), voir = o.but === "voir", b = o.base || baseImages(), im = voir ? MailsImages.pourVoir(c.couleur) : MailsImages.pourEnvoi(b, c.couleur, o.manque);
    return M.compile(entier(m), Object.assign(c, im, { police: police(voir ? "" : b), edition: o.edition }));
  }
  async function compileJoint(m) {    // le mail avec ses images dedans : { objet, html, texte, images: [{ n, b }] }
    for (let i = 0; ; i++) { const L = new Map(), attend = [], c = M.compile(entier(m), Object.assign(contexte(m), MailsImages.pourJoindre(coulDe(m), L, attend), { police: police(baseImages()) })); if (!attend.length || i > 2) return Object.assign(c, { images: [...L.values()] }); await Promise.all(attend); }
  }
  const RESTE = /(?:le )?titre du spectacle|le lieu, la ville|écrire ici|prénom nom|le nom du journal|(?:deux ou trois|en deux|deux|trois) (?:phrases?|lignes?)(?: suffisent| pour dire| ?:|\.)|une phrase (?:qui (?:donne|résume)|sur la tournée)[^.<]*|^une phrase\.|ce qui se passe, en un paragraphe|ce qu'on y fait, avec qui|le (?:deuxième donne|troisième présente)[^.<]*|la durée, le public, l'espace qu'il faut|les prochaines dates où le voir|une (?:deuxième|troisième) nouvelle|la grande nouvelle|un titre(?: sur la photo)?$|^le titre$/i;      // ce que les modèles de départ écrivent en attendant les vrais mots
  function resteDe(m) {               // le texte d'exemple qu'on a oublié de remplacer : [{ m, b }]
    const r = [], vu = new Set(), lit = (s, b) => { const x = RESTE.exec(M.enTexte(String(s || "")).trim()); if (x && !vu.has(x[0].toLowerCase())) { vu.add(x[0].toLowerCase()); r.push({ mot: x[0].trim(), b }); } };
    const va = (o, b) => { Object.entries(o).forEach(([k, v]) => { if (typeof v === "string") { if (/^(h|t|tt|ou|k|v|de|objet|avant)$/.test(k)) lit(v, b); } else if (v && typeof v === "object" && !(k === "im" || k === "cadre" || k === "src")) va(v, b); }); };
    lit(m.objet); lit(m.avant); M.chaque(m.b, b => va(b.t === "colonnes" || b.t === "boite" ? {} : b, b)); return r;
  }
  const controle = m => resteDe(m).map(x => ({ g: "mal", m: "Il reste du texte d'exemple, à remplacer.", b: x.b && x.b.id, reste: x.mot })).concat(M.controle(entier(m), Object.assign(contexte(m), MailsImages.pourVoir(coulDe(m)), { police: () => null }), m.pour === "resa" ? variables("resa").map(v => v[0]) : null));      // un formulaire donne aussi ses champs, et un mail qu'on envoie soi-même, ce qu'on veut
  const remplit = (c, valeurs) => mailsRemplir_(c, valeurs);

  /* ---------- ceux du site ---------- */
  const duSite = () => ((store.pages[CLE_SITE] || {}).page || {}).mails || {};
  const prevoit = id => window.dispatchEvent(new CustomEvent("mails-change", { detail: { id } }));
  function ecritSite(fn) {            // change les mails du site ; rend faux si on ne peut pas y toucher
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour toucher aux mails du site."); return false; }
    const e = store.pages[CLE_SITE] || {}, p = Object.assign({}, e.page), l = copie(p.mails || {});
    fn(l); if (Object.keys(l).length) p.mails = l; else delete p.mails;
    if (Object.keys(p).length) store.pages[CLE_SITE] = Object.assign({}, e, { page: p }); else delete store.pages[CLE_SITE];
    marque(CLE_SITE); return true;
  }
  const sansFait = m => { const r = copie(m); delete r.fait; return r; };
  const leve = m => { m = sansFait(m); delete m.fait; return m; };
  function gardeSite(m) { const ok = ecritSite(l => { const avant = l[m.id]; l[m.id] = Object.assign(leve(m), avant && avant.fait ? { fait: avant.fait } : {}); }); if (ok) prevoit(m.id); return ok; }
  function retireSite(id) { const ok = ecritSite(l => { delete l[id]; }); if (ok) prevoit(id); return ok; }
  const garnit = m => { const manque = [], c = compile(m, { base: BASE, manque }); return { c, manque }; };
  async function avantSortie() {      // avant d'enregistrer : les images des mails du site rejoignent ses fichiers, et chaque mail garde son résultat
    const l = duSite(), ids = Object.keys(l); if (!ids.length || jadis) return;
    await Promise.all([lisIdentite(), Polices.charge()]);
    const neufs = {}, soucis = [];
    for (const id of ids) {
      const m = copie(l[id]), manque = garnit(m).manque;
      if (manque.length) soucis.push(...(await MailsImages.range(manque).catch(e => [e.message])).map(x => `« ${m.nom} » : ${x}`));
      const c = garnit(m).c; m.fait = { objet: c.objet, html: c.html, texte: c.texte };
      if (JSON.stringify(m) !== JSON.stringify(l[id])) neufs[id] = m;
    }
    if (Object.keys(neufs).length) Fil.muet(() => ecritSite(x => Object.assign(x, neufs)));
    if (soucis.length) dit("Une image des mails n'a pas pu être préparée : " + soucis[0], 9000);
  }

  Fil.ecoute(cles => { if (cles.has(CLE_SITE)) prevoit(""); });      // « Annuler », « Rétablir » : ce qui montre les mails du site se refait

  /* ---------- les miens ---------- */
  const DISQUE = window.ATELIER_DISQUE, ICI = "mep-mes-mails", COMMUN = "commun/mails.json", RESERVE = "commun/mails/medias/";
  let miens = [], dossiers = [], blocs = [], phrases_ = [], lus = null;
  const nomPropre = (n, d) => String(n == null ? "" : n).replace(/\s+/g, " ").trim().slice(0, 80) || d;
  const propre = m => m && Array.isArray(m.b) ? Object.assign({}, m, { id: String(m.id || "").replace(/[^\w-]/g, "") || nouvelId(), nom: nomPropre(m.nom, "Mon mail"), pour: POURS[m.pour] ? m.pour : "libre", dossier: m.dossier ? nomPropre(m.dossier, "") : "" }) : null;
  async function lis() {
    try {
      const j = JSON.parse((DISQUE ? await DISQUE.texte(COMMUN) : localStorage.getItem(ICI)) || "{}"), l = (j.modeles || []).map(propre).filter(Boolean);
      return { l, d: [...new Set((j.dossiers || []).map(x => nomPropre(x, "")).concat(l.map(m => m.dossier)).filter(Boolean))], b: (j.blocs || []).filter(x => x && Array.isArray(x.b)), p: (j.phrases || []).filter(x => x && x.id && typeof x.h === "string") };
    } catch (e) { return { l: [], d: [], b: [], p: [] }; }
  }
  const avise = () => window.dispatchEvent(new CustomEvent("mes-mails"));
  const charge = encore => (!lus || encore ? lus = lis().then(x => { miens = x.l; dossiers = x.d; blocs = x.b; phrases_ = x.p; avise(); }) : lus);
  let file = Promise.resolve();
  function ecrit(fn) {                // relu juste avant : une autre fenêtre a pu en garder un entre-temps ; une écriture après l'autre
    const p = file.then(async () => {
      const x = await lis(); fn(x.l, x.d, x.b, x.p); miens = x.l; dossiers = x.d; blocs = x.b; phrases_ = x.p;
      const t = JSON.stringify({ dossiers, blocs, phrases: phrases_, modeles: miens }) + "\n";
      try { if (DISQUE) await DISQUE.ecrit(COMMUN, t); else localStorage.setItem(ICI, t); } catch (e) { dit("Pas gardé : " + (DISQUE ? e.message : "la mémoire de ce navigateur est pleine")); return false; }
      avise(); return true;
    });
    file = p.catch(() => {}); return p;
  }
  const garde = m => ecrit((l, d) => { const i = l.findIndex(x => x.id === m.id), n = Object.assign(leve(m), { quand: new Date().toISOString().slice(0, 10) }); if (i < 0) l.unshift(n); else l[i] = n; if (n.dossier && !d.includes(n.dossier)) d.push(n.dossier); }).then(ok => { if (ok) emporte(m).catch(e => console.warn(e)); return ok; });
  const retire = ids => ecrit(l => { ids = [].concat(ids); for (let i = l.length - 1; i >= 0; i--) if (ids.includes(l[i].id)) l.splice(i, 1); });
  const range = (ids, d) => ecrit((l, D) => { ids = [].concat(ids); l.forEach(x => { if (ids.includes(x.id)) x.dossier = d || ""; }); if (d && !D.includes(d)) D.push(d); });
  const dossierNeuf = n => ecrit((l, d) => { n = nomPropre(n, ""); if (n && !d.includes(n)) d.push(n); });
  const dossierRenomme = (a, n) => ecrit((l, d) => { n = nomPropre(n, a); l.forEach(x => { if (x.dossier === a) x.dossier = n; }); const i = d.indexOf(a); if (i >= 0) d.splice(i, 1); if (!d.includes(n)) d.push(n); });
  const dossierRetire = a => ecrit((l, d) => { l.forEach(x => { if (x.dossier === a) x.dossier = ""; }); const i = d.indexOf(a); if (i >= 0) d.splice(i, 1); });
  const gardeBloc = (nom, b) => ecrit((l, d, B_) => { B_.unshift({ id: nouvelId(), nom: nomPropre(nom, "Mon morceau"), b: [].concat(b).map(x => M.copieDe(x)) }); });
  const retireBloc = id => ecrit((l, d, B_) => { const i = B_.findIndex(x => x.id === id); if (i >= 0) B_.splice(i, 1); });
  const renommeBloc = (id, nom) => ecrit((l, d, B_) => { const x = B_.find(y => y.id === id); if (x) x.nom = nomPropre(nom, x.nom); });
  const gardePhrase = p => ecrit((l, d, B_, P_) => { const i = P_.findIndex(x => x.id === p.id); if (i < 0) P_.unshift(p); else P_[i] = p; }), retirePhrase = id => ecrit((l, d, B_, P_) => { const i = P_.findIndex(x => x.id === id); if (i >= 0) P_.splice(i, 1); });      // mails-phrases.js
  /* Dans l'appli Mac, les photos d'un modèle à soi partent avec lui : ouvert depuis un autre site, il les y apporte. */
  const photosDe = m => { const s = new Set(); M.chaque(m.b, b => M.imagesDe(b).forEach(im => { const x = /^\.\.\/((?:photos|fichiers)\/[^/?#]+)$/.exec(im.src); if (x) s.add(MailsImages.plusGrande(im.src).replace(/^\.\.\//, "")); })); return [...s]; };
  async function emporte(m) { if (!DISQUE) return; for (const c of photosDe(m)) { const la = await DISQUE.lit(RESERVE + c); if (la) continue; const b = await DISQUE.lit(c); if (b) await DISQUE.ecrit(RESERVE + c, b); } }
  async function rapporte(m) { if (!DISQUE) return; for (const c of photosDe(m)) { const [d, n] = c.split("/"); if ((site[d] || []).includes(n)) continue; const b = await DISQUE.lit(RESERVE + c); if (b) { await DISQUE.ecrit(c, b); (site[d] = site[d] || []).push(n); } } }
  if (DISQUE) window.addEventListener("atelier-disque", ev => { if (((ev.detail || {}).chemins || []).some(c => c === COMMUN)) charge(true); });

  /* ---------- échanger ---------- */
  const enDonnee = b => new Promise((ok, non) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => non(r.error); r.readAsDataURL(b); });
  async function paquet(l) {          // des modèles dans un fichier, avec leurs images
    const medias = {};
    for (const m of l) for (const c of photosDe(m)) if (!medias[c]) try { const r = await fetch(MailsImages.ici("../" + c)), b = r.ok ? await r.blob() : null; if (b && b.size < 15e6) medias[c] = await enDonnee(b); } catch (e) { console.warn(e); }
    return JSON.stringify({ origami: "mails", version: 1, quand: new Date().toISOString().slice(0, 10), modeles: l.map(leve), medias });
  }
  async function importe(texte_, dossier) {      // rend les modèles arrivés dans « Mes modèles »
    let j; try { j = JSON.parse(texte_); } catch (e) { throw new Error("ce fichier n'est pas un fichier de mails"); }
    const l = (Array.isArray(j) ? j : j && j.modeles || [j]).map(propre).filter(Boolean); if (!l.length) throw new Error("ce fichier ne contient aucun modèle de mail");
    await poseMedias(j.medias, l);
    l.forEach(m => { m.id = nouvelId(); M.renumerote(m.b); delete m.fait; if (dossier != null) m.dossier = dossier; });
    return (await ecrit((L, d) => { L.unshift(...l); l.forEach(m => { if (m.dossier && !d.includes(m.dossier)) d.push(m.dossier); }); })) ? l : [];
  }
  async function poseMedias(medias, l) {         // les images d'un fichier, mises dans le site ; l : ce qui s'en sert ({ b }), dont les adresses suivent
    const lot = [], noms = [];
    for (const c in medias || {}) { const m = /^(photos|fichiers)\/([^/\\]+)$/.exec(c), u = medias[c]; if (!m || !/^data:/.test(u || "") || (site[m[1]] || []).includes(m[2])) continue; const b = await (await fetch(u)).blob(); if (DISQUE) { await DISQUE.ecrit(c, b); (site[m[1]] = site[m[1]] || []).push(m[2]); } else { lot.push({ fichier: new File([b], m[2], { type: b.type }) }); noms.push("../" + c); } }
    if (!lot.length) return; const r = peutImages() ? await xpMedias.importe(lot, { suite: true }) : { par: [] };      // une image qui n'a pas pu venir laisse sa place vide : elle se choisit dans le créateur
    noms.forEach((n, i) => l.forEach(m => M.chaque(m.b, b => M.imagesDe(b).forEach(im => { if (im.src === n) im.src = r.par[i] ? "../" + r.par[i] : ""; }))));
  }
  const peutImages = () => !!DISQUE || xpMedias.peut();
  async function reprend(x, dossier) {           // ce qui vient de Boîte mail (mails-reprise.js) : des modèles, des morceaux, des phrases, leurs images ; rend ce qui est arrivé
    const l = x.modeles.map(propre).filter(Boolean), b = x.blocs.map(y => ({ id: nouvelId(), nom: nomPropre(y.nom, "Mon morceau"), b: M.renumerote(y.b.map(z => M.copieDe(z))), bm: y.bm })), sert = new Set(l.concat(b).flatMap(y => photosDe(y))), medias = {}; Object.keys(x.medias || {}).forEach(c => { if (sert.has(c)) medias[c] = x.medias[c]; });
    await poseMedias(medias, l.concat(b)); l.forEach(m => { m.id = nouvelId(); M.renumerote(m.b); m.dossier = dossier; });
    return (await ecrit((L, d, B_, P_) => { L.unshift(...l); if (l.length && !d.includes(dossier)) d.push(dossier); B_.unshift(...b); x.phrases.forEach(p => { const i = P_.findIndex(y => y.id === p.id); if (p.rac && P_.some(y => y.rac === p.rac && y.id !== p.id)) { let n = 2; while (P_.some(y => y.rac === p.rac + n)) n++; p = Object.assign({}, p, { rac: p.rac + n }); } if (i < 0) P_.push(p); else P_[i] = p; }); })) ? { modeles: l, blocs: b, phrases: x.phrases } : null;
  }

  /* ---------- retrouver un modèle, où qu'il soit ---------- */
  const lit = id => { const m = duSite()[id] || miens.find(x => x.id === id); return m ? sansFait(m) : null; };
  const estDuSite = id => !!duSite()[id];
  const FAMILLES = [["resa", "Réservations", d => d.pour === "resa"], ["form", "Formulaires", d => d.pour === "form"], ["annonce", "Annoncer", ["annonce", "infolettre", "dates", "invitation", "reservez", "video"]], ["diffusion", "Diffuser un spectacle", ["presentation", "relance", "presse"]], ["equipe", "Écrire aux gens", ["mot", "atelier", "benevoles", "merci", "voeux", "vide"]]].map(([id, nom, l]) => ({ id, nom, a: Array.isArray(l) ? d => l.includes(d.id) : l }));
  return { phrases: () => phrases_, gardePhrase, retirePhrase, BASE, VARIABLES, POURS, ALLURES, REPRISES, autour, DEPARTS, FAMILLES, MORCEAUX, variables, plusDeVariables, exemple, lisIdentite, identite: () => identite, allure, allureSite, entier, neuf, altDe, poseImages, choisitPhotos, compile, compileJoint, controle, remplit, contexte, couleur, coulDe, police, baseImages, garnit,
    duSite, lit, estDuSite, gardeSite, retireSite, avantSortie, charge, miens: () => miens, dossiers: () => dossiers, blocs: () => blocs, garde, retire, range, dossierNeuf, dossierRenomme, dossierRetire, gardeBloc, retireBloc, renommeBloc, rapporte, paquet, importe, reprend, peutImages, photosDe };
})();

/* ---------- ce qu'appellent les réservations et les formulaires ---------- */
function mailsPrend(depart) {         // met le modèle de départ dans le site s'il n'y est pas ; rend son numéro
  if (!MailsModeles.duSite()[depart]) { const d = MailsModeles.DEPARTS.find(x => x.id === depart); if (!d) return null; if (!MailsModeles.gardeSite(MailsModeles.neuf(depart))) return null; }
  return depart;
}
const mailsModeles = pour => Object.values(MailsModeles.duSite()).filter(m => !pour || m.pour === pour).map(m => ({ id: m.id, nom: m.nom, pour: m.pour }));
function mailsFait(id) {              // { objet, html, texte }, variables en place, images à leur adresse en ligne
  const m = MailsModeles.lit(id); if (!m) return null;
  const c = MailsModeles.compile(m); return { objet: c.objet, html: c.html, texte: c.texte };
}
function mailsRempli(id, valeurs) {   // le même, rempli : pour un aperçu
  const m = MailsModeles.lit(id); if (!m) return null;
  const c = MailsModeles.compile(m, { but: "voir" }); return mailsRemplir_(c, Object.assign(MailsModeles.exemple(m.pour), valeurs));
}
