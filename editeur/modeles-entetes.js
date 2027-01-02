/* Origami Atelier : les modèles d'en-têtes et de pieds de page, suite de ceux de modeles-elements.js. Écrits avec MSX (modeles-sections.js), comme les
   sections : chacun est une section commune à toutes les pages (partout, place), faite d'objets ordinaires.
   Le menu est celui du site (liensModele). nav() le fait tenir dans la largeur que le dessin lui laisse : ses lettres rétrécissent d'abord un peu, puis
   ses liens se rangent sous le ☰, à l'ordinateur aussi. Au téléphone, c'est toujours un ☰, et son volet prend l'allure de l'en-tête.
   « Nom du site » devient le nom du site au moment de poser (lisibles.js). */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const FAM = "En-têtes et pieds de page", annee = new Date().getFullYear(), JAUNE = "#ffd23f", PAPIER = "#f3ead7", OR = "#ffe2a0", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 };
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" }, im = (n, i, genre) => imagesModele(n, { i, genre });
  const ombre = (y, f, a) => ({ omb: { x: 0, y: y || 14, f: f || 34, c: a || "#0000004d" } }), HV = (...l) => ({ sv: Object.assign({ duree: 350 }, ...l) });
  const adresse = () => mailDuSite() || "contact@exemple.ch", lienMail = t => `<a href="mailto:${esc(adresse())}">${esc(t || adresse())}</a>`;
  const reseaux = (t, fond, couleur, plus) => Object.assign({ items: reseauxDuSite(), taille: t, gap: 10, fond, couleur }, plus), large = t => { const n = reseauxDuSite().length; return n * t + (n - 1) * 10; };
  const sansSous = l => l.map(x => ({ l: x.l, href: x.href })), liens = () => sansSous(liensModele()), mention = plus => `© ${annee} Nom du site · <a href="#">Mentions\u00a0légales</a>${plus || ""}`;
  const court = () => { const l = (nomDuSite() || "Nom du site").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-"); let t = l.shift(); while (l.length && (t + "-" + l[0]).length < 26) t += "-" + l.shift(); return t.slice(0, 30).replace(/-(des?|du|la|les?|d|l|et|a|au)$/, ""); };      // comme un nom de dossier

  /* ---------- le menu ---------- */
  const TEL = (y, p) => D(12, y == null ? -24 : y, 50, Object.assign(y == null ? { accy: "m" } : {}, { h: 48, fs: 17, lh: 1.3 }, p));      // le ☰ du téléphone
  const volet = (genre, vf, vc, va, plus) => Object.assign({ volet: genre, vf, vc, va, sf: vf, sc: vc, sr: 0, vt: 30, vg: 12, vj: "g", vq: "cascade" }, plus);
  /* k : la largeur d'une lettre, en parts de sa taille (une police étroite en demande moins) ; quoi : ce qu'on fait des liens du site. */
  function nav(d, m, data, al, k, quoi) {
    const a = al || {}, items = (quoi || (l => l))(liensModele()), q = Object.assign({ items, sens: "h", gap: 28, burger: "m", bt: 46 }, data), p = Object.assign({}, d), fs = d.fs || 16;
    const w = d.acc === "e" ? 1280 - (d.pl || 0) - (d.pr || 0) : d.w, mot = x => String(x.l || "").length * (fs * (k || .56) * (a.maj ? 1.2 : 1) + (+a.ls || 0));
    const large = q.eg ? items.length * (Math.max(...items.map(mot)) + 18) : items.reduce((t, x) => t + mot(x) + 2 * (q.px || 0), 0) + Math.max(0, items.length - 1) * (q.sep ? 2 * q.gap + fs * .5 : q.gap), f = w / Math.max(1, large);      // eg : des cases égales, à la taille du plus long
    if (f < .76 && q.burger) {         // trop de pages : le ☰, du côté où le menu s'alignait
      const l = 150, cy = d.accy === "m" ? null : d.y + (fs * 1.3 + 2 * (q.py == null ? 4 : q.py)) / 2, k = q.al === "c" ? .5 : q.al === "d" ? 1 : 0;
      q.burger = "toujours"; if (!q.bl) Object.assign(q, { bl: "Menu", blo: 1 });      // le mot à l'ordinateur seulement
      if (d.acc === "e") Object.assign(p, secC(-l / 2, d.y, l)); else p.x = Math.round(d.x + (w - l) * k);
      p.w = l; p.h = 48; p.fs = 16; p.y = cy == null ? -24 : Math.round(cy - 24); ["pl", "pr", "wl"].forEach(x => delete p[x]);
    } else if (f < 1) { p.fs = Math.round(fs * f * 10) / 10; q.gap = Math.round(q.gap * f); if (q.px) q.px = Math.round(q.px * f); }
    return X("menu", q, p, m, a, "Menu");
  }
  const avant = l => l.slice(0, Math.ceil(l.length / 2)), apres = l => l.slice(Math.ceil(l.length / 2));
  /* Le nom au milieu, ses liens de chaque côté : deux menus à l'ordinateur, un seul (☰) au téléphone. Trop de pages : le ☰ seul, à gauche. */
  function autour(g, d, tel, v, data, al) {
    const l = liensModele(), fs = g.fs || 16, tient = [avant(l), apres(l)].every(x => x.reduce((t, y) => t + String(y.l || "").length * fs * .6, 0) + (x.length - 1) * (data.gap || 28) < g.w * 1.1);
    const un = (place, cote, moitie) => X("menu", Object.assign({ items: moitie(l), sens: "h", al: cote }, data), place, CACHE, al, cote === "d" ? "Menu de gauche" : "Menu de droite");
    const seul = X("menu", Object.assign({ items: l, sens: "h", gap: 28, burger: "toujours", bt: 46, bl: tient ? "" : "Menu", blo: tient ? 0 : 1 }, v), tient ? CACHE : G(40, g.accy === "m" ? -24 : g.y - 12, 150, { h: 48, fs: 16, accy: g.accy }), tel, al, "Menu ☰");
    return tient ? [un(g, "d", avant), un(d, "g", apres), seul] : [seul];
  }
  const nom = (d, m, st, ...al) => T("Nom du site", d, m, st, c(...al), "Nom du site");
  const tete = (id, n, mots, f) => Object.assign(section(id, n, "en-tête header haut menu " + mots, () => Object.assign(f(), { partout: true, place: "haut", alias: "En-tête" })), { id: "tete-" + id });
  const pied = (id, n, mots, f) => Object.assign(section(id, n, "pied de page footer bas menu contact " + mots, () => Object.assign(f(), { partout: true, place: "bas", alias: "Pied de page" })), { id: "pied-" + id });

  /* =====================================================================================================================
     En-têtes
     ===================================================================================================================== */
  ajouteModeles(FAM, [
    tete("verre", "Barre de verre, toujours là", "verre givre flou reste collé transparent", () => ({ h: 84, hm: 68, c: { colle: 1, bg: "#281467cc", bflou: 16 }, objets: [
      nom(G(40, -18, 290, { accy: "m", lh: 1.4 }), G(18, -15, 250, { accy: "m", lh: 1.4 }), "t3"),
      nav(C(-320, -18, 640, { accy: "m" }), TEL(), c(volet("fondu", N + "cc", W, P3, { vfl: 18, vt: 40, vj: "c", vv: "m", vq: "flou", sr: 14 }), { al: "c", gap: 4, px: 16, py: 8, rayon: 30, fs: coulTexte(18), fa: coulTexte(18) })),
      B("Réserver", D(40, -23, 140, { accy: "m", h: 46 }), CACHE, Object.assign(BT_PLEIN(), { rayon: 30 })),
    ] })),

    tete("deux-menus", "Le nom au milieu", "centré liens de chaque côté symétrique bancal", () => ({ h: 116, hm: 76, objets: [
      F(["bancal", { f: 10, z: 5 }], C(-170, 14, 340, { h: 88 }), G(10, 10, 250, { h: 56 }), { bg: R }, "Papier"), nom(C(-150, -21, 300, { accy: "m", fs: 31, lh: 1.35 }), G(20, -16, 230, { accy: "m", fs: 23, lh: 1.4 }), "t2", mil, CL),
      ...autour(C(-620, -14, 420, { accy: "m", fs: 17 }), C(200, -14, 420, { accy: "m", fs: 17 }), TEL(), volet("rideau", V, W, P3, { vj: "c", vv: "m", vt: 40 }), { gap: 32, ef: "epais", ec: R }, {}),
    ] })),

    tete("trait", "Un trait à la main", "ligne dessinée crayon simple minimal tordu", () => ({ h: 118, hm: 82, objets: [
      nom(G(40, 26, 420, { fs: 34, lh: 1.2 }), G(18, 18, 260, { fs: 25, lh: 1.25 }), "t2"), nav(D(40, 32, 700, { fs: 17 }), TEL(12), c(volet("droite", V, W, P3, { vh: "vague", vl: 340 }), { al: "d", gap: 32, ef: "vague", ec: R })),
      L(E(70, { h: 44 }), Em(54, { h: 28 }), { pts: [[0, 62], [9, 55], [18, 64], [24, 30], [26.5, 6], [28, 36], [26, 82], [30, 92], [38, 58], [62, 50], [84, 60], [100, 48]], courbe: true, couleur: P3, ep: 3 }, "Trait"),
    ] })),

    tete("defilante", "Annonce qui défile", "bandeau actualité nouvelle défilant animé bouton", () => ({ h: 146, hm: 116, objets: [
      X("defilant", { texte: "Nouvelle date, samedi à 17 h\nLes réservations sont ouvertes\nIl reste des places au premier rang", sep: "✦", vitesse: 55, gap: 34 }, E(0, { h: 46, fs: 17, lh: 2.7 }), Em(0, { h: 40, fs: 15, lh: 2.66 }), { bg: R, color: W, gras: "600" }, "Annonce"),
      nom(G(40, 78, 330, { lh: 1.4 }), G(18, 62, 240, { lh: 1.4 }), "t3"), nav(D(220, 79, 640), TEL(54), c(volet("haut", R, W, N, { vd: "rangs", vr: 0, vt: 26 }), { al: "d", gap: 28, ef: "centre", ec: R })), B("Réserver", D(40, 72, 150, { h: 48 }), CACHE, { bg: R, color: W, gras: "600" }),
    ] })),

    tete("photo", "Grande photo, barre de verre", "image plein écran ouverture verre flottant", () => { const [a] = im(1); return { h: 620, hm: 460, c: { bg: N, bgi: a, bgs: "cover", voile: "#120a33a6" }, objets: [
      F("", C(-600, 24, 1200, { h: 76 }), C(-181, 14, 362, { h: 62 }), { bg: "#ffffff26", bflou: 16, rayon: 50, bd: { e: 1, c: "#ffffff45" } }, "Verre"), nom(C(-564, 44, 300, { lh: 1.4 }), C(-158, 30, 240, { lh: 1.4 }), "t3", CL),
      nav(C(-130, 42, 700), C(124, 21, 50, { h: 48, fs: 17 }), c(volet("fondu", N + "b3", W, P3, { vfl: 16, vt: 42, vj: "c", vv: "m" }), { al: "d", gap: 6, px: 16, py: 9, rayon: 30, fs: W, cs: N, fa: W, ca: N }), CL),
      T("Une phrase<br>qui dit tout", C(-560, 384, 900, { fs: 92, lh: 1 }), C(-165, 300, 330, { fs: 52, lh: 1.02 }), "t1", c(CL, entre("monte", { dur: 1 })), "Phrase"),
    ] }; }),
  ], "En-têtes simples");

  ajouteModeles(FAM, [
    tete("biais", "Deux bandes de travers", "biais diagonale penché couleurs", () => ({ h: 176, hm: 110, objets: [
      F("", E(0, { h: 176, bords: { bas: { type: "penche", inc: 60 } } }), Em(0, { h: 110, bords: { bas: { type: "penche", inc: 28 } } }), { bg: R }, "Bande du dessous"), F("", E(0, { h: 148, bords: { bas: { type: "penche", inc: -56 } } }), Em(0, { h: 92, bords: { bas: { type: "penche", inc: -24 } } }), { bg: V }, "Bande du dessus"),
      nom(G(44, 24, 480, { fs: 46, lh: 1.15, rot: -2.5 }), G(18, 15, 260, { fs: 29, lh: 1.2, rot: -2.5 }), "t1", CL), nav(D(44, 30, 660, { fs: 17 }), TEL(8), c(volet("diagonale", R, W, N, { vt: 48, vv: "m", vq: "tombe" }), { al: "d", gap: 30, ef: "epais", ec: R }), CL),
    ] })),

    tete("immense", "Nom immense, coupé en bas", "géant énorme typographie titre affiche", () => ({ h: 0, hb: -42, hm: 0, hbm: -10, c: { bg: R, dep: "hidden" }, objets: [
      nav(G(40, 24, 800, { fs: 18 }), TEL(10), c(volet("plein", N, W, R, { vt: 64, vg: 4, vh: "contour", vec: R }), { gap: 30, ef: "barre", ec: N, ee: 3 }), c(CL, { gras: "600" })), T(lienMail("Nous écrire"), D(40, 26, 220, { fs: 18 }), CACHE, "t5", c(CL, { align: "right", gras: "600" }), "Adresse"),
      nom(C(-640, 74, 1280, { fs: 330, lh: 1 }), C(-195, 62, 390, { fs: 104, lh: 1 }), "t1", mil, { font: pol("Anton"), gras: "400", maj: "uppercase", color: N, blanc: "nowrap", ls: 0 }),
    ] })),

    tete("grille", "Cases à gros traits", "brutaliste bordure noir blanc carré tableau", () => ({ h: 94, hm: 70, c: { bg: W }, objets: [
      F("", G(0, 0, 320, { h: 90 }), G(0, 0, 320, { h: 66 }), { bg: JAUNE }, "Case du nom"), nom(G(28, 27, 270, { fs: 25, lh: 1.4 }), G(18, 17, 280, { fs: 21, lh: 1.5 }), "t5", NOIR, { font: pol("Archivo Black") }),
      nav(E(-2, { h: 94, pl: 322, pr: 200, fs: 16 }), D(0, 0, 66, { h: 66, fs: 17 }), c(volet("haut", JAUNE, N, R, { vd: "rangs", vt: 30, vg: 0 }), { gap: 0, eg: 1, py: 35, lbe: 2, lbc: N, ef: "monte", ec: P3, cs: N, fa: P3, ca: N, bt: 66, bf: N, bc: W }), c(NOIR, { font: pol("Space Mono"), gras: "700" }), .6),
      B("Venir →", D(0, 0, 202, { h: 90 }), CACHE, c({ bg: R, color: W, font: pol("Space Mono"), gras: "700" }, HV({ bg: N }))), F("", G(318, 0, 4, { h: 90 }), CACHE, { bg: N }, "Trait debout 1"), F("", D(200, 0, 4, { h: 90 }), D(66, 0, 4, { h: 66 }), { bg: N }, "Trait debout 2"), F("", E(90, { h: 4 }), Em(66, { h: 4 }), { bg: N }, "Trait du bas"),
    ] })),

    tete("onglets", "Onglets de classeur", "dossier intercalaires rangement fiches", () => ({ h: 158, hm: 78, c: { bg: V }, objets: [
      nom(G(44, 22, 600, { fs: 36, lh: 1.25 }), G(18, 19, 260, { fs: 24, lh: 1.4 }), "t2", CL), T("Ouvrir un onglet, puis un autre", D(44, 32, 420, { fs: 17 }), CACHE, "t5", c(CL, { align: "right" }), "Phrase"),
      nav(G(36, 96, 1180, { fs: 17 }), TEL(14), c(volet("droite", P3, N, W, { vl: 340, vh: "point" }), { gap: 6, px: 26, py: 14, rayon: 14, lf: P3, c: N, fs: JAUNE, cs: N, fa: W, ca: N, ef: "souleve" }), { color: W, gras: "600" }), F("", E(140, { h: 18 }), Em(70, { h: 8 }), { bg: W }, "Chemise"),
    ] })),

    tete("medaillon", "Médaillon qui tourne", "rond cercle sceau tampon texte tournant", () => { const t = `Nom du site • cirque et théâtre • `, tour = r => Math.round(2 * Math.PI * r / (.6 * t.replace("Nom du site", nomDuSite() || "Nom du site").length) * 10) / 10, f = tour(77), fm = tour(45); return { h: 206, hm: 128, objets: [      // Space Mono : toutes ses lettres ont la même largeur, le tour tombe juste
      F("", E(0, { h: 104 }), Em(0, { h: 74 }), { bg: V }, "Bande"), F("ellipse", C(-100, 4, 200, { h: 200 }), G(14, 6, 118, { h: 118 }), c({ bg: R, bd: { e: 6, c: W } }, ombre(8, 22, "#00000055")), "Rond"),
      T(t, C(-82, 104 - Math.round(f * .6), 164, { fs: f, lh: 1.2 }), G(24, 65 - Math.round(fm * .6), 98, { fs: fm, lh: 1.2 }), "t5", c(mil, { color: W, font: pol("Space Mono"), gras: "700", maj: "uppercase", ls: 0, cb: { t: "cercle", u: true } }, sansfin("tourne", { dur: 26 })), "Texte qui tourne"),
      F("etoilebancale", C(-34, 70, 68, { h: 68 }), G(53, 45, 40, { h: 40 }), { bg: JAUNE }, "Étoile"),
      ...autour(C(-610, 36, 470, { fs: 17 }), C(140, 36, 470, { fs: 17 }), TEL(13), volet("cercle", R, W, V, { vj: "c", vv: "m", vt: 46 }), { gap: 34, ef: "double", ec: R }, CL),
    ] }; }),

    tete("coin", "Un coin de papier", "triangle angle plié origami tordu", () => ({ h: 176, hm: 116, objets: [
      F("", G(0, 0, 560, { h: 176, forme: "perso", tr: { p: [[0, 0], [100, 0], [63, 52], [24, 74], [0, 100]] } }), G(0, 0, 300, { h: 116, forme: "perso", tr: { p: [[0, 0], [100, 0], [64, 56], [24, 78], [0, 100]] } }), { bg: V }, "Ombre du pli"),
      F("", G(0, 0, 500, { h: 148, forme: "perso", tr: { p: [[0, 0], [100, 0], [66, 50], [20, 80], [0, 100]] } }), G(0, 0, 268, { h: 98, forme: "perso", tr: { p: [[0, 0], [100, 0], [66, 52], [20, 84], [0, 100]] } }), { bg: R }, "Papier"),
      nom(G(26, 18, 360, { fs: 34, lh: 1.2, rot: -7 }), G(14, 12, 190, { fs: 21, lh: 1.25, rot: -7 }), "t2", CL), nav(D(44, 40, 620, { fs: 17 }), TEL(14), c(volet("coin", R, W, V, { vt: 26, vl: 280 }), { al: "d", gap: 32, ef: "penche", cs: R })),
    ] })),

    tete("journal", "Une de journal", "presse gazette papier ancien gothique oreilles", () => ({ h: 246, hm: 128, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      ...[["Édition du soir", G(44, 14, 300), "left"], ["Se lit debout, se plie en quatre", C(-250, 14, 500), "center"], ["Prix : un sourire", D(44, 14, 300), "right"]].map(([t, d, a], i) => T(t, Object.assign(d, { fs: 15, lh: 1.4 }), CACHE, "t5", c(NOIR, { font: pol("Old Standard TT"), align: a, ital: i === 1 ? "italic" : undefined }), ["Édition", "Devise", "Prix"][i])), F("", E(44, { h: 1 }), CACHE, { bg: N }, "Filet du haut"),
      nom(C(-430, 52, 860, { fs: 102, lh: 1.15 }), G(18, 16, 290, { fs: 42, lh: 1.15 }), "t1", NOIR, { font: pol("UnifrakturCook"), gras: "700", maj: "none", ls: 0 }, { align: "center" }),
      ...[["<b>Le temps</b><br>Sec sous la toile, averses à la sortie", C(-600, 68, 158)], ["<b>Dernière heure</b><br>Il reste des places au premier rang", C(442, 68, 158)]].map(([t, d], i) => T(t, Object.assign(d, { fs: 15, lh: 1.25, pt: 9, pb: 10, pl: 9, pr: 9 }), CACHE, "t5", c(NOIR, mil, { font: pol("Old Standard TT"), bd: { e: 1.5, c: N } }), "Oreille " + (i + 1))),
      F("", E(184, { h: 4 }), Em(80, { h: 3 }), { bg: N }, "Filet épais"), F("", E(191, { h: 1 }), Em(86, { h: 1 }), { bg: N }, "Filet fin"), nav(C(-590, 198, 1180, { fs: 17 }), TEL(18), c(volet("plein", PAPIER, N, "#a3122a", { vt: 36, vg: 6, vd: "rangs", num: "I" }), { al: "c", gap: 26, sep: "·", ef: "double", ec: N, num: "" }), c(NOIR, { font: pol("Old Standard TT"), maj: "uppercase", ls: 1.5 }), .58), F("", E(244, { h: 2 }), Em(126, { h: 2 }), { bg: N }, "Filet du bas"),
      T("Édition du soir · Prix : un sourire", CACHE, M(95, { fs: 14, lh: 1.5 }), "t5", c(NOIR, mil, { font: pol("Old Standard TT") }), "Édition, au téléphone"),
    ] })),

    tete("terminal", "Terminal", "ordinateur code écran vert pixel mono", () => ({ h: 108, hm: 72, c: { bg: "#07090a", tex: [{ t: "lignes", f: 18 }] }, objets: [
      T(`<span style="opacity:.6">~/</span>${esc(court())} <span style="opacity:.6">$</span>`, G(40, 37, 420, { fs: 24, lh: 1.4 }), G(18, 22, 270, { fs: 18, lh: 1.5 }), "t5", { color: "#39ff14", font: pol("JetBrains Mono"), gras: "700", lt: { t: "neon", c: "#39ff14" }, blanc: "nowrap" }, "Nom du site"),
      nav(D(40, 40, 760, { fs: 17 }), TEL(12), c(volet("haut", "#07090a", "#39ff14", W, { vt: 26, vg: 8, vr: 0, vh: "crochets" }), { al: "d", gap: 22, pre: "--", ef: "ecrit", fs: "#39ff14", cs: "#07090a", px: 6, py: 2 }), { color: "#39ff14", font: pol("JetBrains Mono") }, .62), F("", E(106, { h: 2 }), Em(70, { h: 2 }), { bg: "#39ff14", op: .6 }, "Ligne"),
    ] })),

    tete("gare", "Panneau de gare", "départs voyage train affichage jaune tournée", () => ({ h: 220, hm: 128, c: { bg: "#14161c" }, objets: [
      ...[["Destination", G(44, 18, 300)], ["Départ", D(330, 18, 170)], ["Voie", D(240, 18, 70)], ["État", D(44, 18, 170)]].map(([t, d]) => T(t, Object.assign(d, { fs: 14, lh: 1.3 }), CACHE, "t5", { color: "#9fb0c9" }, "Colonne " + t)),
      F("", Object.assign(E(44, { h: 92 }), {}), Em(0, { h: 74 }), { bg: N }, "Panneau"), nom(G(44, 48, 660, { fs: 76, lh: 1.1 }), G(18, 14, 270, { fs: 42, lh: 1.1 }), "t1", { color: JAUNE, font: pol("VT323"), gras: "400", maj: "uppercase", ls: 2 }),
      ...[["17:00", D(330, 48, 170), W], ["B", D(240, 48, 70), W]].map(([t, d, co], i) => T(t, Object.assign(d, { fs: 76, lh: 1.1 }), CACHE, "t1", { color: co, font: pol("VT323"), gras: "400" }, ["Heure", "Voie"][i])), T("à l'heure", D(44, 62, 170, { fs: 44, lh: 1.3 }), CACHE, "t1", c({ color: "#58e08a", font: pol("VT323"), gras: "400", maj: "none" }, sansfin("clignote", { amp: 60, dur: 2.4 })), "État"), F("", E(89, { h: 2 }), Em(36, { h: 1 }), { bg: "#14161c" }, "Pli des lettres"),
      nav(G(40, 156, 1180, { fs: 27 }), TEL(12), c(volet("haut", "#14161c", JAUNE, W, { vt: 38, vg: 2, vd: "rangs", num: "01", nc: "#9fb0c9" }), { gap: 40, num: "01", nc: "#9fb0c9", ef: "roule" }), { color: JAUNE, font: pol("VT323"), maj: "uppercase", ls: 1 }, .42), T("Le prochain départ est le bon", CACHE, M(86, { fs: 22, lh: 1.3 }), "t5", { color: "#9fb0c9", font: pol("VT323") }, "Phrase, au téléphone"),
    ] })),

    tete("bd", "Bande dessinée", "comics bulle onomatopée points trame couleurs", () => ({ h: 194, hm: 122, c: { bg: JAUNE, dep: "hidden", dec: { t: "trame", cs: ["#ff9d2e", "#ff9d2e"], n: 70, v: 30, lis: 0 } }, objets: [
      F(["boum", {}], G(16, -14, 400, { h: 214 }), G(-16, -8, 260, { h: 132 }), { bg: N }, "Ombre"), F(["boum", {}], G(6, -24, 400, { h: 214 }), G(-22, -14, 260, { h: 132 }), { bg: R }, "Éclat"), nom(G(76, 58, 260, { fs: 42, lh: 1, rot: -6 }), G(18, 34, 176, { fs: 27, lh: 1, rot: -6 }), "t1", mil, { color: W, font: pol("Bangers"), gras: "400", maj: "uppercase", ls: 1.5, lt: { t: "dure", c: N } }),
      nav(D(40, 66, 780, { fs: 24 }), TEL(32, { w: 56, h: 52 }), c(volet("bas", W, N, R, { vt: 36, vg: 10, vh: "ombre", vec: JAUNE }), { al: "d", gap: 16, px: 18, py: 9, lf: W, c: N, cs: N, fs: P3, fa: W, lbe: 3, lbc: N, lom: "dure", lomc: N, tw: 2, ef: "enfonce", ec: N, bf: W, bc: N, bt: 50 }), { color: N, font: pol("Bangers"), ls: 1 }, .46), F("", E(188, { h: 6 }), Em(117, { h: 5 }), { bg: N }, "Bord de la case"),
    ] })),

    tete("cahier", "Cahier d'écolier", "école carreaux écriture main stylo encre", () => ({ h: 150, hm: 88, c: { bg: "#fffef8", tex: [{ t: "m-cahier", c: "#a9c4ee", f: 100, tl: 36 }] }, objets: [
      F("", G(86, 0, 2, { h: 150 }), G(12, 0, 2, { h: 88 }), { bg: "#f26b6b" }, "Marge"), nom(G(110, 30, 440, { fs: 60, lh: 1.1, rot: -1.5 }), G(26, 20, 260, { fs: 38, lh: 1.15, rot: -1.5 }), "t2", { color: "#24408e", font: pol("Caveat"), gras: "700", maj: "none" }),
      L(G(108, 88, 300, { h: 26 }), G(26, 58, 170, { h: 16 }), { pts: [[0, 50], [20, 20], [45, 55], [70, 25], [100, 45], [62, 70], [30, 82]], courbe: true, couleur: R, ep: 4 }, "Souligné"), nav(D(44, 50, 680, { fs: 30 }), TEL(18), c(volet("droite", "#fffef8", "#24408e", R, { vt: 38, vl: 320, vh: "vague", vec: R }), { al: "d", gap: 34, ef: "vague", ec: R, ee: 3, tw: 1.5 }), { color: "#24408e", font: pol("Caveat"), gras: "700" }, .42),
    ] })),

    tete("collage", "Papiers collés", "collage carton kraft scotch ciseaux bricolage", () => ({ h: 176, hm: 112, c: { bg: "#c79a63", tex: [{ t: "fibres", f: 16 }] }, objets: [
      F(["dechire", { f: 10, n: 16, z: 3 }], G(34, 26, 400, { h: 118, rot: -3 }), G(12, 18, 262, { h: 76, rot: -3 }), c({ bg: W, omb: { x: 0, y: 8, f: 12, c: "#00000059", forme: true } }), "Papier"), F("scotch", G(14, 14, 120, { h: 34, rot: -32 }), G(0, 12, 70, { h: 22, rot: -32 }), { bg: JAUNE, op: .85 }, "Scotch 1"), F("scotch", G(342, 112, 120, { h: 34, rot: -28 }), G(222, 76, 70, { h: 22, rot: -28 }), { bg: JAUNE, op: .85 }, "Scotch 2"),
      nom(G(62, 56, 344, { fs: 40, lh: 1.2, rot: -3 }), G(26, 38, 234, { fs: 26, lh: 1.25, rot: -3 }), "t1", mil, { color: N, font: pol("Permanent Marker"), gras: "400", maj: "none" }),
      nav(D(40, 54, 740, { fs: 20 }), TEL(30), c(volet("bandes", W, N, R, { vt: 52, vv: "m", vh: "epais", vec: JAUNE }), { al: "d", gap: 12, px: 22, py: 12, lf: W, c: N, cs: W, fs: R, dc: "dechire", tw: 2.5, twd: 8, bf: W, bc: N }), { color: N, font: pol("Permanent Marker") }, .56),
    ] })),

    tete("neon", "Néon sur briques", "enseigne nuit lumière mur bar club", () => ({ h: 220, hm: 124, c: { bg: "#2a1230", tex: [{ t: "m-briques", c: "#150819", f: 100, tl: 55 }] }, objets: [
      F("", E(0, { h: 220 }), Em(0, { h: 124 }), { deg: { a: 0, t: "rad", c1: "#ed11ff33", c2: "#00000080" } }, "Lueur"), nom(C(-500, 18, 1000, { fs: 92, lh: 1.25 }), G(18, 24, 270, { fs: 44, lh: 1.25 }), "t1", mil, { color: "#ffd9fb", font: pol("Neonderthaw"), gras: "400", maj: "none", ls: 0, lt: { t: "neon", c: R } }),
      nav(C(-560, 152, 1120, { fs: 19 }), TEL(38), c(volet("fondu", "#150819e6", "#ffd9fb", R, { vt: 40, vj: "c", vv: "m", vh: "lueur", vec: R }), { al: "c", gap: 42, ef: "lueur", ec: P3 }), c(CL, { ls: 1 })),
    ] })),
  ], "En-têtes de caractère");

  ajouteModeles(FAM, [
    tete("ampoules", "Guirlande d'ampoules", "guinguette bal cabaret lumières enseigne fête", () => ({ h: 264, hm: 150, c: { bg: "#4a0d1b" }, objets: [
      F("", E(0, { h: 110 }), Em(0, { h: 74 }), { dec: { t: "ampoules", cs: ["#ffd88a", "#ffb45e", "#fff1d0", "#1d0309"], n: 60 } }, "Guirlande"),
      nom(C(-560, 92, 1120, { fs: 84, lh: 1.15 }), G(18, 72, 280, { fs: 38, lh: 1.2 }), "t1", mil, { color: OR, font: pol("Limelight"), gras: "400", maj: "none" }), nav(C(-560, 204, 1120, { fs: 18 }), TEL(70), c(volet("rideau", "#4a0d1b", OR, W, { vj: "c", vv: "m", vt: 42, vh: "lueur", vec: "#ffb45e" }), { al: "c", gap: 36, ef: "lueur", ec: "#ffb45e" }), { color: OR }),
    ] })),

    tete("fanions", "Kermesse et fanions", "fête foraine guirlande tickets joyeux enfants", () => ({ h: 262, hm: 148, c: { bg: "#bfe9ff" }, objets: [
      F("", E(0, { h: 104 }), Em(0, { h: 70 }), { dec: { t: "fanions", cs: [R, V, JAUNE, "#ff7a3d"], n: 60 } }, "Fanions"),
      nom(C(-560, 104, 1120, { fs: 70, lh: 1.1 }), G(18, 78, 280, { fs: 32, lh: 1.2 }), "t1", mil, { color: V, font: pol("Chango"), gras: "400", maj: "none", ls: 0 }), nav(C(-580, 190, 1160, { fs: 17 }), TEL(74, { w: 54 }), c(volet("haut", JAUNE, N, R, { vd: "rangs", vt: 28 }), { al: "c", gap: 14, px: 24, py: 12, lf: R, c: W, cs: N, fs: JAUNE, fa: V, ca: W, dc: "ticket", tw: 2, ef: "souleve", bf: R, bc: W }), { color: W, gras: "700" }),
    ] })),

    tete("lambrequin", "Lambrequin de théâtre", "rideau scène velours festons rouge or", () => ({ h: 250, hm: 142, c: { bg: N }, objets: [
      F("", E(0, { h: 104 }), Em(0, { h: 66 }), { dec: { t: "lambrequin", cs: ["#c1123a", "#8d0c2a", JAUNE] } }, "Lambrequin"),
      nom(C(-560, 104, 1120, { fs: 62, lh: 1.15 }), G(18, 76, 280, { fs: 27, lh: 1.25 }), "t1", mil, { color: OR, font: pol("Cinzel Decorative"), gras: "700", maj: "none" }), nav(C(-560, 192, 1120, { fs: 16 }), TEL(70), c(volet("rideau", "#8d0c2a", W, JAUNE, { vj: "c", vv: "m", vt: 40, vh: "centre" }), { al: "c", gap: 36, ef: "centre", ec: JAUNE }), c(CL, { maj: "uppercase", ls: 3 })),
    ] })),

    tete("plie", "Papier plié", "origami facettes triangles vivant", () => ({ h: 170, hm: 104, c: { bg: V, dec: { t: "papier", cs: [P3, V, R], n: 90, e: 90, lis: 0 } }, objets: [
      F(["bancal", { f: 8, z: 4 }], G(26, 36, 520, { h: 98 }), G(8, 20, 270, { h: 64 }), { bg: N }, "Papier du nom"), nom(G(56, 54, 460, { fs: 50, lh: 1.15 }), G(20, 33, 246, { fs: 30, lh: 1.2 }), "t1", mil, CL), nav(D(44, 62, 680, { fs: 17 }), TEL(28), c(volet("diagonale", V, W, P3, { vt: 50, vv: "m" }), { al: "d", gap: 8, px: 20, py: 11, lf: N, c: W, fs: R, cs: W, fa: R, ca: W, dc: "biseaux", bf: N, bc: W }), c(CL, { gras: "600" })),
    ] })),

    tete("nuit", "Constellation", "ciel étoiles points fils réseau nuit", () => ({ h: 210, hm: 110, c: { deg: { a: 180, c1: "#0b0a1e", c2: "#2a1568" }, dec: { t: "constellation", cs: ["#9780ff", R, W], n: 110, lis: 85 } }, objets: [
      nom(C(-500, 52, 1000, { fs: 56, lh: 1.15 }), G(18, 32, 280, { fs: 32, lh: 1.25 }), "t1", mil, CL), nav(C(-560, 138, 1120, { fs: 16 }), TEL(30), c(volet("fondu", "#0b0a1ee6", W, P3, { vt: 42, vj: "c", vv: "m", vh: "point" }), { al: "c", gap: 40, ef: "point", ec: R }), CL),
    ] })),

    tete("bateaux", "Bateaux en papier", "mer vagues eau voyage bleu", () => ({ h: 280, hm: 180, c: { deg: { a: 180, c1: "#ffe3c2", c2: "#ffb6d5" }, dec: { t: "bateaux", cs: [P3, V, W], k: 80 } }, objets: [
      nom(G(44, 26, 480, { fs: 46, lh: 1.15 }), G(18, 16, 280, { fs: 32, lh: 1.2 }), "t1", { color: V }), nav(D(44, 38, 680, { fs: 17 }), TEL(12), c(volet("bas", V, W, P3, { vt: 30, vr: 26 }), { al: "d", gap: 30, ef: "vague", ec: R }), { color: V, gras: "600" }),
    ] })),

    tete("projecteurs", "Sous les projecteurs", "scène lumière faisceaux concert spectacle noir", () => ({ h: 250, hm: 128, c: { bg: N, dec: { t: "projecteurs", cs: [P3, R, W], n: 100 } }, objets: [
      nom(C(-580, 54, 1160, { fs: 96, lh: 1.05 }), G(18, 38, 280, { fs: 38, lh: 1.2 }), "t1", mil, CL), nav(C(-560, 184, 1120, { fs: 16 }), TEL(38), c(volet("cercle", W, N, R, { vj: "c", vv: "m", vt: 46, vh: "efface" }), { al: "c", gap: 38, ef: "efface" }), c(CL, { maj: "uppercase", ls: 2 })),
    ] })),

    tete("decoupes", "Papiers découpés", "ciseaux collage formes algues matisse couleurs", () => ({ h: 210, hm: 124, c: { bg: "#fff8ea", dec: { t: "decoupes", cs: [P3, R, JAUNE, "#2fae7a"], n: 150, k: 70, lis: 90 } }, objets: [
      nom(G(44, 62, 560, { fs: 66, lh: 1.1 }), G(18, 38, 280, { fs: 36, lh: 1.2 }), "t1", { color: N }), nav(D(44, 86, 640, { fs: 18 }), TEL(38), c(volet("plein", R, W, N, { vt: 52, vq: "tombe" }), { al: "d", gap: 30, ef: "pastille", ec: JAUNE, cs: N }), c(NOIR, { gras: "600" })),
    ] })),

    tete("degrade", "Dégradé vivant", "couleurs fondu doux mouvement gradient", () => ({ h: 150, hm: 92, c: { bg: V, dec: { t: "degrade", cs: [V, P3, R, N], lis: 80 } }, objets: [
      nom(G(44, 46, 460, { fs: 40, lh: 1.2 }), G(18, 26, 280, { fs: 30, lh: 1.25 }), "t2", CL, { ombt: { x: 0, y: 1, f: 14, c: "#0b0a1080" } }), nav(D(44, 52, 720, { fs: 16 }), TEL(22), c(volet("fondu", V + "cc", W, R, { vfl: 20, vt: 42, vj: "c", vv: "m", vq: "flou" }), { al: "d", gap: 8, px: 18, py: 10, rayon: 40, lf: "#0b0a1099", c: W, fs: W, cs: N, fa: W, ca: N }), c(CL, { gras: "600" })),
    ] })),
  ], "En-têtes animés");

  /* =====================================================================================================================
     Pieds de page
     ===================================================================================================================== */
  const MIN = (t, d, m, ...al) => T(t, d, m, "t5", c(...al), "Mentions"), fam = f => ({ font: pol(f) });
  const inscription = (style, k, plus) => Object.assign({ fx: 1, champs: [{ type: "email", l: "E-mail", ph: "ton@adresse.ch", req: true }], mail: mailDuSite(), objet: "Inscription aux nouvelles", bouton: "M'inscrire" }, FormuModeles.style(style, Object.assign({ sombre: false, coul: N, acc: P3 }, k)), plus);
  const menuPied = (d, m, data, ...al) => X("menu", Object.assign({ items: liens(), sens: "h", gap: 28 }, data), d, m, c(...al), "Menu");
  const rs = (t, d, m, fond, couleur, plus) => X("reseaux", reseaux(t, fond, couleur, plus), d, m, {}, "Réseaux");

  ajouteModeles(FAM, [
    pied("retour", "Tout petit, avec retour en haut", "simple fin minimal flèche remonter", () => ({ h: 104, hm: 150, objets: [
      L(E(4, { h: 22 }), Em(4, { h: 18 }), { pts: [[0, 50], [22, 62], [44, 40], [47, 6], [53, 6], [56, 42], [78, 58], [100, 46]], courbe: true, couleur: P3, ep: 2.5 }, "Trait"), MIN(mention(), G(40, 48, 480, { fs: 14.5 }), M(98, { fs: 13 }), {}),
      B("↑ Retour en haut", C(-95, 40, 190, { h: 44, fs: 16 }), C(-95, 38, 190, { h: 46, fs: 16 }), c({ bg: P3, color: N, gras: "600", rayon: 30 }, HV({ dy: -6, bg: R, color: W })), "Retour en haut"), rs(34, D(40, 44, large(34)), CACHE, "transparent", P3),
    ] })),

    pied("photos", "Six photos et une ligne", "images galerie bande instagram bord à bord", () => ({ h: 0, hb: 34, hm: 0, hbm: 30, objets: [
      X("galerie", { items: im(6).map(src => ({ src })), mode: "grille", cols: 6, colsm: 3, gap: 0, ratio: "1/1", fit: "cover", clic: "agrandir", survol: "zoom" }, E(0, { he: 214 }), Em(0, { he: 260 }), {}, "Photos"),
      nom(G(40, "+30", 330), M("+28"), "t3"), menuPied(C(-240, "+4", 600, { fs: 16, lh: 1.4, dans: "Nom du site" }), M("+14", { fs: 17, lh: 1.5 }), { al: "c", ef: "centre", ec: R }), rs(38, D(40, "-2", large(38), { dans: "Nom du site" }), M("+22", { w: large(38) }), P3, N), MIN(mention(), G(40, "+26", 800, { fs: 13.5, sous: ["Nom du site", "Menu"] }), M("+20", { fs: 12.5 }), {}),
    ] })),

    pied("plan", "Plan d'accès", "carte adresse venir lieu bus horaires", () => ({ h: 0, hb: 0, hm: 0, hbm: 34, c: { bg: N }, objets: [
      X("plan", { adresse: "", lat: 46.2044, lon: 6.1432, zoom: 14 }, { acc: "g", x: 0, y: 0, w: 640, h: 470, jusqua: "Mentions", pad: 60, bords: { droite: { type: "penche", inc: 110 } } }, Em(0, { h: 260, bords: { bas: { type: "penche", inc: 30 } } }), {}, "Plan"),
      T("On est là", C(60, 74, 520, { fs: 60, lh: 1.05 }), M(290, { fs: 46, lh: 1.05 }), "t1", CL, "Titre"), T("Rue et numéro<br>Code postal, ville", C(62, "+16", 250, { fs: 18 }), M("+12"), "t5", CL, "Adresse"), T("Bus 12, arrêt Place du Marché.<br>Le portail bleu, au fond de la cour.", C(330, "+0", 270, { fs: 18, dans: "Adresse" }), M("+12"), "t5", CL, "Accès"), B("Itinéraire", C(62, "+26", 160, { h: 50, sous: ["Adresse", "Accès"] }), M("+18", { w: 160, h: 50 }), c({ bg: P3, color: N, gras: "700" }, HV({ bg: W })), "Itinéraire"), T(lienMail(), C(244, "+12", 340, { fs: 18, dans: "Itinéraire" }), M("+16"), "t5", CL, "Mail"),
      menuPied(C(62, "+34", 540, { fs: 16, lh: 1.4, sous: "Itinéraire" }), M("+20", { fs: 17, lh: 1.5 }), { gap: 24, ef: "fleche", ec: P3 }, CL), MIN(mention(), C(62, "+18", 540, { fs: 13.5 }), M("+18", { fs: 12.5 }), CL),
    ] })),

    pied("carte", "Carte arrondie", "dégradé arrondi infolettre colonnes application", () => ({ h: 0, hb: 24, hm: 0, hbm: 20, objets: [
      F("", C(-610, 30, 1220, { h: 380, jusqua: ["Réseaux", "Menu", "Inscription"], pad: 52 }), C(-183, 20, 366, { h: 600, jusqua: "Réseaux", pad: 36 }), { deg: { a: 125, c1: V, c2: R }, rayon: 44 }, "Carte"), T("On se tient<br>au courant ?", C(-550, 84, 560, { fs: 64, lh: 1.02 }), C(-155, 58, 310, { fs: 42, lh: 1.04 }), "t1", CL, "Titre"),
      X("formulaire", inscription("simple", { fond: "#7a1fe0", hex: "#7a1fe0", sombre: true, coul: W, acc: W }, { cr: 30, br: 30, cf: W, cc: N, bf: N, bc: W }), C(-550, "+26", 440), C(-155, "+20", 310), c(CL, { st: "t5" }), "Inscription"),
      T("Pages", C(110, 92, 180, { fs: 15 }), C(-155, "+32", 150, { fs: 15 }), "t5", c(CL, { op: .8 }), "Titre des pages"), menuPied(C(110, "+10", 200, { fs: 19, lh: 1.4 }), C(-155, "+6", 150, { fs: 18, lh: 1.45 }), { sens: "v", gap: 6, ef: "fleche", ec: W }, CL, { gras: "600" }), T("Nous écrire", C(340, 92, 210, { fs: 15 }), C(10, "+0", 150, { fs: 15, dans: "Titre des pages" }), "t5", c(CL, { op: .8 }), "Titre du contact"), T(`${lienMail("Par mail")}<br>Rue et numéro<br>Code postal, ville`, C(340, "+10", 220, { fs: 18 }), C(10, "+6", 155, { fs: 16 }), "t5", CL, "Contact"),
      rs(44, C(340, "+22", large(44)), C(-155, "+30", large(44), { sous: ["Menu", "Contact"] }), W, V), MIN(mention(), C(-560, "+18", 1120, { fs: 13.5, sous: "Carte" }), M("+16", { fs: 12.5, sous: "Carte" }), mil),
    ] })),
  ], "Pieds de page simples");

  ajouteModeles(FAM, [
    pied("generique", "Générique de fin", "cinéma film crédits équipe noms noir", () => { const l = [["Mise en scène", "Camille et Sacha"], ["Au plateau", "Alix, Noa, Lou"], ["Lumière", "Charlie"], ["Son", "Dominique"], ["Costumes", "Claude"], ["Café", "tout le monde"]], f = fam("Oswald"); return { h: 0, hb: 44, hm: 0, hbm: 36, c: { bg: "#050507" }, objets: [
      T("C'était", C(-300, 70, 600, { fs: 20 }), M(50, { fs: 17 }), "t5", c(mil, f, { color: P3, ls: 2 }), "Avant le nom"), nom(C(-600, "+4", 1200, { fs: 76, lh: 1.1 }), M("+4", { fs: 46, lh: 1.1 }), "t1", mil, f, CL, { maj: "uppercase", gras: "500", ls: 4 }),
      T(l.map(x => x[0]).join("<br>"), C(-330, "+34", 310, { fs: 20, lh: 1.75 }), C(-165, "+26", 155, { fs: 16, lh: 1.75 }), "t5", c(f, { align: "right", color: P3 }), "Rôles"), T(l.map(x => x[1]).join("<br>"), C(20, "+0", 330, { fs: 20, lh: 1.75, dans: "Rôles" }), C(10, "+0", 170, { fs: 16, lh: 1.75, dans: "Rôles" }), "t5", c(f, CL, { gras: "500" }), "Noms"),
      menuPied(C(-500, "+40", 1000, { fs: 18, lh: 1.5, sous: "Rôles" }), M("+30", { fs: 17, lh: 1.6, sous: "Rôles" }), { al: "c", gap: 30, ef: "centre", ec: R }, f, CL, { maj: "uppercase", ls: 2 }), rs(40, C(-large(40) / 2, "+28", large(40)), C(-large(40) / 2, "+24", large(40)), "transparent", W), MIN(`Aucun chapiteau n'a été blessé pendant ce site. ${mention()}`, C(-500, "+22", 1000, { fs: 14 }), M("+20", { fs: 12.5 }), mil, CL),
    ] }; }),

    pied("journal", "Dernière page du journal", "presse gazette papier petites annonces sommaire colonnes", () => { const f = fam("Old Standard TT"), t = (x, d, m, n) => T(x, d, m, "t2", c(NOIR, { font: pol("UnifrakturCook"), gras: "700", maj: "none", ls: 0 }), n), x = [-590, -275, 40, 355], filet = i => F("", C(x[i] - 20, 66, 1, { h: 250, jusqua: ["Menu", "Annonces", "Ours", "Inscription"], pad: 0 }), CACHE, { bg: N }, "Filet " + i); return { h: 0, hb: 30, hm: 0, hbm: 30, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      F("", E(20, { h: 4 }), Em(16, { h: 3 }), { bg: N }, "Filet épais"), F("", E(27, { h: 1 }), Em(22, { h: 1 }), { bg: N }, "Filet fin"),
      t("Sommaire", C(x[0], 60, 270, { fs: 31, lh: 1.2 }), M(46, { fs: 30, lh: 1.2 }), "Titre 1"), menuPied(C(x[0], "+10", 270, { fs: 18, lh: 1.5 }), M("+6", { fs: 18, lh: 1.5 }), { sens: "v", gap: 3, num: "1", nc: "#a3122a", ef: "double", ec: N }, f, NOIR),
      t("Petites annonces", C(x[1], 60, 275, { fs: 31, lh: 1.2 }), M("+26", { fs: 30, lh: 1.2 }), "Titre 2"), T("<b>Cherche public,</b> tous les soirs à 20 h. Rire bienvenu.<br><br><b>Échange</b> monocycle contre trottinette, bon état, selle de travers.", C(x[1], "+10", 270, { fs: 17, lh: 1.4 }), M("+6", { fs: 17, lh: 1.4 }), "t5", c(f, NOIR), "Annonces"),
      t("L'ours", C(x[2], 60, 270, { fs: 31, lh: 1.2 }), M("+26", { fs: 30, lh: 1.2 }), "Titre 3"), T(`<b>Nom du site</b><br>Rue et numéro<br>Code postal, ville<br>${lienMail()}`, C(x[2], "+10", 270, { fs: 17, lh: 1.5 }), M("+6", { fs: 17, lh: 1.5 }), "t5", c(f, NOIR), "Ours"),
      t("S'abonner", C(x[3], 60, 235, { fs: 31, lh: 1.2 }), M("+26", { fs: 30, lh: 1.2 }), "Titre 4"), X("formulaire", inscription("fil", { fond: PAPIER, hex: PAPIER, coul: N, acc: N }, { bouton: "Recevoir le prochain numéro" }), C(x[3], "+10", 235), M("+6"), c(NOIR, { st: "t5" }), "Inscription"), filet(1), filet(2), filet(3),
      F("", E("+28", { h: 1, sous: ["Menu", "Annonces", "Ours", "Inscription"] }), Em("+28", { h: 1, sous: "Inscription" }), { bg: N }, "Filet du bas"), MIN(mention(" · Imprimé sur écran"), C(-590, "+12", 800, { fs: 15, sous: "Filet du bas" }), M("+12", { fs: 14, sous: "Filet du bas" }), f, NOIR), rs(32, C(590 - large(32), "-4", large(32), { dans: "Mentions" }), M("+16", { w: large(32) }), "transparent", N),
    ] }; }),

    pied("caisse", "Ticket de caisse", "reçu magasin papier code-barres total merci", () => { const f = c(NOIR, fam("Space Mono")), l = [["1 visite", "0.00"], ["3 sourires", "0.00"], ["1 envie de revenir", "0.00"]]; return { h: 0, hb: 46, hm: 0, hbm: 40, c: { bg: R }, objets: [
      T("Et avec<br>ceci ?", C(-560, 80, 560, { fs: 104, lh: .98 }), M(56, { fs: 66, lh: 1 }), "t1", CL, "Titre"), menuPied(C(-556, "+28", 560, { fs: 21, lh: 1.5 }), M("+18", { fs: 19, lh: 1.5 }), { gap: 26, ef: "barre", ec: N, ee: 3 }, CL, { gras: "600" }), rs(46, C(-556, "+28", large(46)), M("+20", { w: large(46) }), W, R), MIN(mention(), C(-556, "+28", 560, { fs: 14 }), M("+18", { fs: 13 }), CL),
      F(["cranterbas", { n: 18 }], C(110, 44, 400, { h: 420, jusqua: "Numéro", pad: 60, rot: 2 }), C(-160, "+34", 320, { h: 420, sous: "Mentions", jusqua: "Numéro", pad: 46, rot: 1 }), c({ bg: "#fffef8", omb: { x: 0, y: 14, f: 26, c: "#00000059", forme: true } }), "Ticket"),
      T("<b>Nom du site</b><br>Rue et numéro<br>Code postal, ville", C(140, 78, 340, { fs: 17, lh: 1.5, rot: 2 }), C(-135, "+26", 270, { fs: 15, lh: 1.5, dans: "Ticket", rot: 1 }), "t5", c(f, mil), "En-tête du ticket"),
      T(l.map(x => x[0]).join("<br>") + "<br><b>TOTAL</b>", C(140, "+20", 220, { fs: 17, lh: 1.8, rot: 2 }), C(-135, "+16", 180, { fs: 15, lh: 1.8, rot: 1 }), "t5", f, "Achats"), T(l.map(x => x[1]).join("<br>") + "<br><b>MERCI</b>", C(370, "+6", 110, { fs: 17, lh: 1.8, dans: "Achats", rot: 2 }), C(45, "+2", 90, { fs: 15, lh: 1.8, dans: "Achats", rot: 1 }), "t5", c(f, { align: "right" }), "Prix"),
      F(["bandesvert", { c: 34, e: 42 }], C(170, "+26", 280, { h: 62, sous: "Achats", rot: 2 }), C(-110, "+20", 220, { h: 50, sous: "Achats", rot: 1 }), { bg: N }, "Code-barres"), T("À garder : on se revoit bientôt", C(140, "+10", 340, { fs: 14, lh: 1.5, sous: "Code-barres", rot: 2 }), C(-135, "+8", 270, { fs: 12.5, lh: 1.5, sous: "Code-barres", rot: 1 }), "t5", c(f, mil), "Numéro"),
    ] }; }),

    pied("lettre", "Lettre signée", "écriture main papier courrier post-scriptum intime", () => { const f = c({ color: "#24408e" }, fam("Caveat")); return { h: 0, hb: 60, hm: 0, hbm: 40, c: { bg: "#d9c3a0", tex: [{ t: "fibres", f: 14 }] }, objets: [
      F("", C(-420, 56, 840, { h: 400, rot: -1, jusqua: "Mentions", pad: 40 }), C(-180, 34, 360, { h: 500, rot: -.6, jusqua: "Mentions", pad: 30 }), c({ bg: "#fffdf4", tex: [GRAIN] }, ombre(16, 36, "#0000003d")), "Feuille"),
      T("Voilà, c'est tout pour cette page. Merci d'être passé·e par ici. Si quelque chose t'a plu, dis-le nous ; si quelque chose manque, dis-le aussi.", C(-350, 104, 600, { fs: 34, lh: 1.25, rot: -1 }), C(-150, 62, 300, { fs: 27, lh: 1.25 }), "t5", f, "Lettre"), T("À bientôt,", C(40, "+16", 260, { fs: 34, lh: 1.2, rot: -1 }), C(-10, "+12", 160, { fs: 27, lh: 1.2 }), "t5", f, "Formule"), nom(C(-10, "+0", 370, { fs: 52, lh: 1.15, rot: -5 }), C(-60, "+0", 220, { fs: 40, lh: 1.15, rot: -5 }), "t5", f, { gras: "700", maj: "none" }),
      L(C(20, "+0", 280, { h: 22, sous: "Nom du site" }), C(-30, "+0", 190, { h: 16, sous: "Nom du site" }), { pts: [[0, 60], [30, 30], [70, 50], [100, 10], [60, 80], [20, 90]], courbe: true, couleur: "#24408e", ep: 3 }, "Paraphe"),
      T("P.-S. Le reste est ici :", C(-350, "+30", 300, { fs: 27, lh: 1.3, sous: "Paraphe" }), C(-150, "+26", 300, { fs: 24, lh: 1.3, sous: "Paraphe" }), "t5", f, "Post-scriptum"), menuPied(C(-350, "+2", 700, { fs: 27, lh: 1.4 }), C(-150, "+2", 300, { fs: 24, lh: 1.4 }), { gap: 22, ef: "vague", ec: R, ee: 3 }, f, { gras: "700" }),
      F("timbre", C(300, 84, 92, { h: 110, rot: 4 }), CACHE, { bg: R }, "Timbre"), F("coeurtordu", C(322, 114, 48, { h: 46, rot: 4 }), CACHE, { bg: W }, "Cœur"), MIN(`${lienMail()} · ${mention()}`, C(-350, "+22", 700, { fs: 14.5 }), C(-150, "+18", 300, { fs: 13 }), { color: "#24408e" }),
    ] }; }),

    pied("porte", "Pancarte ouvert, fermé", "horaires porte boutique heures accroché balance", () => ({ h: 470, hm: 0, hbm: 34, c: { bg: "#1f6f5c" }, objets: [
      F("ellipse", C(-378, 34, 16, { h: 16 }), C(-8, 26, 14, { h: 14 }), { bg: N }, "Clou"), L(C(-500, 42, 130, { h: 90 }), C(-100, 33, 100, { h: 62 }), { pts: [[100, 0], [0, 100]], couleur: N, ep: 3 }, "Ficelle 1"), L(C(-370, 42, 130, { h: 90 }), C(0, 33, 100, { h: 62 }), { pts: [[0, 0], [100, 100]], couleur: N, ep: 3 }, "Ficelle 2"),
      F(["bancal", { f: 4, z: 9 }], C(-560, 124, 380, { h: 200 }), C(-150, 92, 300, { h: 150 }), c({ bg: JAUNE }, ombre(12, 20, "#00000059")), "Pancarte"), T("Ouvert", C(-545, 146, 350, { fs: 92, lh: 1.05 }), C(-140, 104, 280, { fs: 70, lh: 1.05 }), "t1", c(NOIR, mil), "Ouvert"), T("même quand c'est fermé, sur ce site", C(-540, 250, 340, { fs: 18, lh: 1.35 }), C(-130, 186, 260, { fs: 15, lh: 1.35 }), "t5", c(NOIR, mil), "Petite phrase"),
      T("Mardi à vendredi<br>Samedi<br>Dimanche et lundi", C(-60, 118, 230, { fs: 20, lh: 1.9 }), C(-165, 274, 180, { fs: 17, lh: 1.9 }), "t5", CL, "Jours"), T("14 h à 18 h<br>10 h à 17 h<br>on dort", C(180, "+0", 180, { fs: 20, lh: 1.9, dans: "Jours" }), C(25, "+0", 140, { fs: 17, lh: 1.9, dans: "Jours" }), "t5", c(CL, { gras: "700" }), "Heures"), T(`Rue et numéro<br>Code postal, ville<br>${lienMail("Nous écrire")}`, C(390, "+0", 220, { fs: 20, lh: 1.9, dans: "Jours" }), M("+12", { fs: 17, lh: 1.7 }), "t5", CL, "Adresse"),
      menuPied(C(-60, "+30", 660, { fs: 18, lh: 1.5, sous: "Jours" }), M("+20", { fs: 18, lh: 1.5 }), { gap: 38, ef: "crochets", ec: JAUNE }, CL, { gras: "600" }), rs(42, C(-60, "+22", large(42)), M("+18", { w: large(42) }), JAUNE, N), MIN(mention(), C(-560, 412, 1120, { fs: 14 }), M("+18", { fs: 12.5 }), CL),
    ] })),

    pied("dechire", "Trois papiers déchirés", "collage déchiré couches couleurs contact", () => ({ h: 0, hb: 0, hm: 0, hbm: 0, objets: [
      F(["dechirehaut", { px: 62, n: 26, z: 4 }], E(10, { h: 400 }), Em(8, { h: 420, jusqua: "Mail", pad: 90 }), { bg: R }, "Papier 1"), T("Une question ?", C(-560, 70, 620, { fs: 64, lh: 1.05 }), M(58, { fs: 46, lh: 1.05 }), "t1", CL, "Titre 1"), T(lienMail(), C(80, 84, 480, { fs: 26, lh: 1.4 }), M("+8", { fs: 19, lh: 1.4 }), "t4", CL, "Mail"),
      F(["dechirehaut", { px: 54, n: 24, z: 7 }], E(190, { h: 300, jusqua: ["Titre 2", "Menu"], pad: 110 }), Em("+40", { h: 400, sous: "Mail", jusqua: "Menu", pad: 90 }), { bg: JAUNE }, "Papier 2"), T("Une envie ?", C(-560, 254, 520, { fs: 64, lh: 1.05 }), M("+52", { fs: 46, lh: 1.05, dans: "Papier 2" }), "t1", NOIR, "Titre 2"), menuPied(C(80, 262, 500, { fs: 24, lh: 1.45 }), M("+10", { fs: 20, lh: 1.5 }), { gap: 24, ef: "epais", ec: R }, NOIR, { gras: "600" }),
      F(["dechirehaut", { px: 38, n: 28, z: 2 }], E("+50", { h: 226, sous: ["Titre 2", "Menu"], jusqua: "Mentions", pad: 42 }), Em("+40", { h: 240, sous: "Menu", jusqua: "Mentions", pad: 36 }), { bg: N }, "Papier 3"), T("Alors à bientôt.", C(-560, "+66", 620, { fs: 64, lh: 1.05, dans: "Papier 3" }), M("+52", { fs: 46, lh: 1.05, dans: "Papier 3" }), "t1", CL, "Titre 3"), rs(46, C(80, "+76", large(46), { dans: "Papier 3" }), M("+18", { w: large(46) }), R, W), MIN(mention(), C(-556, "+38", 1100, { fs: 14, sous: "Titre 3" }), M("+20", { fs: 12.5 }), CL),
    ] })),

    pied("grille", "Cases à gros traits", "brutaliste bordure noir blanc carré tableau", () => { const k = liens().length, H = Math.max(388, 48 + k * 40), mi = Math.round(H / 2), f = c(NOIR, fam("Space Mono")), cas = (d, m, bg, n, h) => F("", d, m, c({ bg, bd: { e: 4, c: N } }, h ? HV({ bg: h }) : {}), n); return { h: H, hm: 0, hbm: 0, c: { bg: W, dep: "hidden" }, objets: [
      cas(E(-4, { h: H + 8 }), CACHE, W, "Cadre"), cas(G(-4, -4, 560, { h: mi + 6 }), Em(-4, { h: 130, jusqua: "Nom du site", pad: 26 }), JAUNE, "Case du nom"), nom(G(36, Math.round(mi / 2 - 33), 480, { fs: 56, lh: 1.05 }), C(-170, 34, 340, { fs: 38, lh: 1.1 }), "t1", NOIR, { font: pol("Archivo Black"), gras: "400", ls: 0 }),
      cas(G(-4, mi - 2, 560, { h: mi + 6 }), Em("+22", { h: 120, sous: "Nom du site", jusqua: "Adresse", pad: 26 }), P3, "Case de l'adresse", R), T(`${lienMail()}<br>Rue et numéro<br>Code postal, ville`, G(36, mi + 44, 480, { fs: 20, lh: 1.6 }), C(-170, "+28", 340, { fs: 17, lh: 1.6, dans: "Case de l'adresse" }), "t5", c(f, { gras: "700" }), "Adresse"),
      cas(CACHE, Em("+22", { h: 120, sous: "Adresse", jusqua: "Menu", pad: 22 }), W, "Case du menu"), X("menu", { items: liens(), sens: "v", gap: 0, px: 34, py: k > 6 ? 8 : 12, eg: 1, ef: "monte", ec: JAUNE, cs: N }, G(552, 24, 420, { fs: k > 6 ? 18 : 22, lh: 1.35 }), C(-195, "+18", 390, { fs: 20, lh: 1.35, dans: "Case du menu" }), c(f, { gras: "700" }), "Menu"),
      cas(D(-4, -4, 312, { h: mi + 6 }), Em("+18", { h: 120, sous: "Menu", jusqua: "Réseaux", pad: 26 }), R, "Case des réseaux"), rs(54, D(152 - large(54) / 2, Math.round(mi / 2 - 28), large(54)), C(-large(54) / 2, "+30", large(54), { dans: "Case des réseaux" }), W, N), cas(D(-4, mi - 2, 312, { h: mi + 6 }), Em("+22", { h: 90, sous: "Réseaux", jusqua: "Mentions", pad: 26 }), N, "Case des mentions"), MIN(`© ${annee} Nom du site<br><a href="#">Mentions\u00a0légales</a>`, D(36, mi + 68, 232, { fs: 15, lh: 1.6 }), C(-170, "+24", 340, { fs: 13.5, lh: 1.5, dans: "Case des mentions" }), f, CL),
    ] }; }),

    pied("terminal", "Terminal", "ordinateur code écran vert pixel mono commande", () => { const f = { color: "#39ff14", font: pol("JetBrains Mono") }, o = t => `<span style="opacity:.55">$</span> ${t}`; return { h: 0, hb: 72, hm: 0, hbm: 62, c: { bg: "#07090a", tex: [{ t: "lignes", f: 18 }] }, objets: [
      T(o("qui-suis-je"), C(-580, 50, 700, { fs: 18 }), M(36, { fs: 15.5 }), "t5", c(f), "Commande 1"), T(esc(court()), C(-580, "+6", 1160, { fs: 54, lh: 1.15 }), M("+4", { fs: 32, lh: 1.2 }), "t1", c(f, { gras: "700", maj: "none", ls: 0, lt: { t: "neon", c: "#39ff14" } }), "Nom du site"),
      T(o("ls pages/"), C(-580, "+26", 400, { fs: 18 }), M("+20", { fs: 15.5 }), "t5", c(f), "Commande 2"), menuPied(C(-580, "+6", 620, { fs: 20, lh: 1.5 }), M("+4", { fs: 17, lh: 1.5 }), { gap: 26, suf: "/", fs: "#39ff14", cs: "#07090a", px: 5, py: 1 }, f), T(o("contact --vite"), C(100, "+26", 480, { fs: 18, sous: "Nom du site" }), M("+20", { fs: 15.5 }), "t5", c(f), "Commande 3"), T(lienMail(), C(100, "+6", 480, { fs: 20, lh: 1.5 }), M("+4", { fs: 17, lh: 1.5 }), "t5", c(f), "Mail"),
      rs(40, C(100, "+14", large(40)), M("+14", { w: large(40) }), "transparent", "#39ff14"), T(o(`exit <span style="opacity:.55"># © ${annee}, mentions légales</span>`), C(-580, "+34", 800, { fs: 18, sous: ["Menu", "Réseaux"] }), M("+22", { fs: 14 }), "t5", c(f), "Mentions"), F("", C(-580, "+8", 12, { h: 24, sous: "Mentions" }), C(-165, "+6", 10, { h: 20, sous: "Mentions" }), c({ bg: "#39ff14" }, sansfin("clignote", { amp: 100, dur: 1.1 })), "Curseur"),
    ] }; }),

    pied("vrac", "Liens en vrac", "pastilles de travers étiquettes joyeux bazar couleurs", () => ({ h: 0, hb: 34, hm: 0, hbm: 30, c: { bg: JAUNE }, objets: [
      T("Et puis, il y a tout ça", C(-560, 64, 1120, { fs: 58, lh: 1.06 }), M(46, { fs: 42, lh: 1.06 }), "t1", c(NOIR, mil), "Titre"), menuPied(C(-520, "+44", 1040, { fs: 32, lh: 1.25 }), M("+30", { fs: 24, lh: 1.25 }), { al: "c", gap: 16, px: 30, py: 14, rayon: 60, lf: W, c: N, cs: W, fs: R, lbe: 3, lbc: N, tw: 5, twd: 16, ef: "souleve" }, { color: N, gras: "700" }),
      rs(52, C(-large(52) / 2, "+62", large(52)), C(-large(52) / 2, "+50", large(52)), N, JAUNE), T(lienMail(), C(-300, "+20", 600, { fs: 20 }), M("+16", { fs: 18 }), "t5", c(NOIR, mil), "Mail"), MIN(mention(), C(-400, "+26", 800, { fs: 14 }), M("+18", { fs: 12.5 }), NOIR, mil),
    ] })),

    pied("phrase", "Phrase géante qui défile", "bandeau défilant animé énorme typographie", () => ({ h: 0, hb: 30, hm: 0, hbm: 30, c: { bg: P3, dep: "hidden" }, objets: [
      X("defilant", { texte: "On se voit bientôt\nAmène quelqu'un\nPrends un pull", sep: "✺", vitesse: 90, gap: 50 }, E(34, { h: 210, fs: 168, lh: 1.25 }), Em(28, { h: 104, fs: 78, lh: 1.3 }), { st: "t1", color: N }, "Phrase"), F("", E("+16", { h: 3 , sous: "Phrase" }), Em("+12", { h: 2, sous: "Phrase" }), { bg: N }, "Trait"),
      menuPied(G(40, "+26", 560, { fs: 18, lh: 1.5, sous: "Trait" }), M("+20", { fs: 18, lh: 1.5, sous: "Trait" }), { gap: 26, ef: "barre", ec: N }, NOIR, { gras: "600" }), T(lienMail(), C(-20, "+0", 300, { fs: 18, lh: 1.5, dans: "Menu" }), M("+14", { fs: 18 }), "t5", NOIR, "Mail"), rs(42, D(40, "-6", large(42), { dans: "Menu" }), M("+16", { w: large(42) }), W, N), MIN(mention(), G(40, "+20", 700, { fs: 14, sous: "Menu" }), M("+18", { fs: 12.5 }), NOIR),
    ] })),

    pied("bd", "À suivre…", "bande dessinée comics bulle onomatopée trame points", () => ({ h: 0, hb: 0, hm: 0, hbm: 30, c: { bg: W, dep: "hidden" }, objets: [
      F("", { acc: "g", x: 0, y: 0, w: 700, h: 440, jusqua: "Mentions", pad: 42, bords: { droite: { type: "penche", inc: 90 } } }, Em(0, { h: 300, bords: { bas: { type: "penche", inc: 34 } } }), { bg: JAUNE, dec: { t: "trame", cs: ["#ff9d2e", "#ff9d2e"], v: 30 } }, "Case 1"), F(["boum", {}], C(-610, 36, 520, { h: 370 }), C(-190, 10, 360, { h: 268 }), { bg: N }, "Ombre"), F(["boum", {}], C(-624, 22, 520, { h: 370 }), C(-198, 0, 360, { h: 268 }), { bg: R }, "Éclat"), T("À suivre…", C(-560, 150, 400, { fs: 92, lh: 1, rot: -6 }), C(-150, 92, 264, { fs: 60, lh: 1, rot: -6 }), "t1", c(mil, { color: W, font: pol("Bangers"), gras: "400", maj: "none", ls: 1.5, lt: { t: "dure", c: N } }), "Titre"),
      F(["bulletordue", {}], C(120, 30, 440, { h: 150 }), C(-170, 322, 340, { h: 130 }), { bg: N }, "Bord de la bulle"), T("Et la prochaine fois, on met le feu aux tartines !", C(160, 56, 360, { fs: 25, lh: 1.2 }), C(-140, 342, 280, { fs: 21, lh: 1.2 }), "t5", c(mil, CL, fam("Bangers"), { ls: 1 }), "Bulle"),
      menuPied(C(110, 212, 470, { fs: 25, lh: 1.5 }), M(476, { fs: 23, lh: 1.5 }), { gap: 24, ef: "ombre", ec: R }, NOIR, fam("Bangers"), { ls: 1 }), T(lienMail(), C(110, "+14", 460, { fs: 19 }), M("+12"), "t5", NOIR, "Mail"), rs(46, C(110, "+18", large(46)), M("+18", { w: large(46) }), N, JAUNE), MIN(mention(), C(110, "+20", 470, { fs: 14 }), M("+18", { fs: 12.5 }), NOIR), F("", E("+34", { h: 8, sous: "Mentions" }), CACHE, { bg: N }, "Bord de la page"),
    ] })),
  ], "Pieds de page de caractère");

  ajouteModeles(FAM, [
    pied("public", "Le public applaudit", "spectateurs foule salle applaudissements théâtre", () => ({ h: 0, hb: 0, hm: 0, hbm: 0, c: { deg: { a: 180, c1: "#1a0c47", c2: R }, dep: "hidden" }, objets: [
      T("Merci d'être là", C(-600, 56, 1200, { fs: 92, lh: 1.05 }), M(48, { fs: 44, lh: 1.05 }), "t1", c(mil, CL), "Titre"),
      menuPied(C(-500, "+20", 1000, { fs: 18, lh: 1.5 }), M("+16", { fs: 18, lh: 1.5 }), { al: "c", gap: 32, ef: "centre", ec: JAUNE }, CL, { gras: "600" }), rs(42, C(-large(42) / 2, "+18", large(42)), C(-large(42) / 2, "+16", large(42)), W, V),
      F("", E("-10", { h: 310, sous: "Réseaux", jusqua: "Mentions", pad: 14 }), Em("+70", { h: 240, sous: "Réseaux", jusqua: "Mentions", pad: 14 }), { dec: { t: "public", cs: ["#3a1466", N], n: 100 } }, "Public"), MIN(mention(), C(-400, "+276", 800, { fs: 13.5, dans: "Public" }), M("+206", { fs: 12.5, dans: "Public" }), mil, CL),
    ] })),

    pied("velours", "Rideau de velours", "théâtre scène rouge fin fermeture", () => ({ h: 0, hb: 84, hm: 0, hbm: 120, c: { bg: "#6d0a22", dec: { t: "rideau", cs: ["#c41f35", "#3d0512", "#ff8f85", JAUNE], lis: 55 } }, objets: [
      T("Rideau.", C(-600, 64, 1200, { fs: 132, lh: 1 }), M(56, { fs: 76, lh: 1 }), "t1", c(mil, { color: OR }, { ombt: { x: 0, y: 4, f: 18, c: "#000000a6" } }), "Titre"), menuPied(C(-500, "+22", 1000, { fs: 19, lh: 1.5 }), M("+18", { fs: 19, lh: 1.5 }), { al: "c", gap: 34, ef: "centre", ec: JAUNE }, CL, { gras: "600" }), rs(44, C(-large(44) / 2, "+20", large(44)), C(-large(44) / 2, "+18", large(44)), OR, "#6d0a22"), MIN(mention(), C(-400, "+22", 800, { fs: 14 }), M("+18", { fs: 12.5 }), mil, CL),
    ] })),

    pied("grues", "Envol de grues", "origami oiseaux pliage ciel vol papier", () => ({ h: 480, hm: 560, c: { deg: { a: 200, c1: V, c2: "#ff6fb3" }, dec: { t: "grues", cs: [W, P3, JAUNE, R], lis: 70 } }, objets: [
      T("On s'envole", C(-560, 70, 800, { fs: 96, lh: 1.02 }), M(56, { fs: 60, lh: 1.02 }), "t1", CL, "Titre"), T(lienMail(), C(-554, "+14", 700, { fs: 26, lh: 1.4 }), M("+10", { fs: 20, lh: 1.4 }), "t4", CL, "Mail"), menuPied(C(-554, "+28", 800, { fs: 18, lh: 1.5 }), M("+22", { fs: 18, lh: 1.5 }), { gap: 28, ef: "souleve" }, CL, { gras: "600" }), rs(42, C(-554, "+22", large(42)), M("+20", { w: large(42) }), W, V), MIN(mention(), C(-554, "+22", 800, { fs: 14 }), M("+18", { fs: 12.5 }), CL),
    ] })),

    pied("plie", "Papier plié", "origami facettes miura pliage relief", () => ({ h: 0, hb: 54, hm: 0, hbm: 44, c: { bg: V, dec: { t: "miura", cs: [P3, V, R], lis: 0 } }, objets: [
      F(["bancal", { f: 6, z: 5 }], C(-420, 54, 840, { h: 372, jusqua: "Mentions", pad: 38 }), C(-178, 40, 356, { h: 400, jusqua: "Mentions", pad: 40 }), c({ bg: "#fffefa", omb: { x: 0, y: 14, f: 30, c: "#00000059", forme: true } }), "Feuille"), nom(C(-370, 92, 740, { fs: 62, lh: 1.08 }), C(-150, 76, 300, { fs: 42, lh: 1.08 }), "t1", mil, NOIR), T("Déplie-nous un message", C(-370, "+6", 740, { fs: 20 }), C(-150, "+6", 300, { fs: 17 }), "t5", c(mil, NOIR), "Phrase"), B(esc(adresse()), C(-170, "+20", 340, { h: 54 }), C(-145, "+18", 290, { h: 52, fs: 16 }), c({ bg: V, color: W, gras: "600" }, HV({ bg: R, rot: -1.5 })), "Mail"),
      menuPied(C(-370, "+26", 740, { fs: 18, lh: 1.5 }), C(-150, "+22", 300, { fs: 18, lh: 1.5 }), { al: "c", gap: 28, ef: "epais", ec: P3 }, NOIR), rs(40, C(-large(40) / 2, "+14", large(40)), C(-large(40) / 2, "+16", large(40)), N, W), MIN(mention(), C(-370, "+10", 740, { fs: 13.5 }), C(-150, "+14", 300, { fs: 12.5 }), mil, NOIR),
    ] })),

    pied("ciel", "Constellation", "nuit étoiles points fils réseau", () => ({ h: 0, hb: 66, hm: 0, hbm: 130, c: { deg: { a: 180, c1: "#2a1568", c2: "#0b0a1e" }, dec: { t: "constellation", cs: ["#9780ff", R, W], n: 130, lis: 85 } }, objets: [
      T("Garde le fil", C(-600, 78, 1200, { fs: 92, lh: 1.03 }), M(60, { fs: 58, lh: 1.03 }), "t1", c(mil, CL), "Titre"), T(lienMail(), C(-400, "+14", 800, { fs: 24, lh: 1.4 }), M("+10", { fs: 19, lh: 1.4 }), "t4", c(mil, { color: P3 }), "Mail"), menuPied(C(-500, "+30", 1000, { fs: 18, lh: 1.5 }), M("+24", { fs: 18, lh: 1.5 }), { al: "c", gap: 34, ef: "point", ec: R }, CL), rs(42, C(-large(42) / 2, "+24", large(42)), C(-large(42) / 2, "+20", large(42)), W, N), MIN(mention(), C(-400, "+26", 800, { fs: 13.5 }), M("+18", { fs: 12.5 }), mil, CL),
    ] })),

    pied("jardin", "Hautes herbes", "nature jardin prairie vent fleurs vert été", () => { const fl = [[-470, "-24", 74, R, 3.4], [-250, "+14", 58, JAUNE, 2.8], [330, "-12", 70, W, 3.8], [520, "+20", 54, R, 3]], flm = [[-160, "+18", 54], [-40, "+48", 44], [90, "+12", 56]], V1 = "#0f4f2c"; return { h: 0, hb: 0, hm: 0, hbm: 0, c: { deg: { a: 180, c1: "#bfe9ff", c2: "#f4ffd9" }, dep: "hidden" }, objets: [
      T("Prends l'air", C(-600, 56, 1200, { fs: 92, lh: 1.04 }), M(50, { fs: 56, lh: 1.04 }), "t1", c(mil, { color: V1 }), "Titre"), menuPied(C(-500, "+16", 1000, { fs: 19, lh: 1.5 }), M("+14", { fs: 18, lh: 1.5 }), { al: "c", gap: 32, ef: "vague", ec: R }, { color: V1, gras: "600" }), rs(42, C(-large(42) / 2, "+18", large(42)), C(-large(42) / 2, "+16", large(42)), "#14663a", W),
      F("", E("+30", { h: 186, sous: "Réseaux" }), Em("+90", { h: 186, sous: "Réseaux" }), { dec: { t: "herbes", cs: ["#2f9e5a", "#14663a", "#8fd06b"] } }, "Herbes"), F("", E("+185", { h: 49, dans: "Herbes", jusqua: "Mentions", pad: 16 }), Em("+185", { h: 49, dans: "Herbes", jusqua: "Mentions", pad: 16 }), { bg: V1 }, "Terre"),
      ...fl.map(([x, y, t, co, du], i) => F("marguerite", C(x, y, t, { h: t, dans: "Herbes" }), flm[i] ? C(flm[i][0], flm[i][1], flm[i][2], { h: flm[i][2], dans: "Herbes" }) : CACHE, c({ bg: co }, sansfin("balance", { amp: 12, dur: du })), "Fleur " + (i + 1))), MIN(mention(), C(-400, "+199", 800, { fs: 13.5, dans: "Herbes" }), M("+200", { fs: 12.5, dans: "Herbes" }), mil, CL),
    ] }; }),

    pied("guinguette", "Guinguette", "ampoules bal soir bar fête lumières été", () => ({ h: 0, hb: 42, hm: 0, hbm: 34, c: { deg: { a: 180, c1: "#2a1458", c2: "#e0563b" } }, objets: [
      F("", E(0, { h: 150 }), Em(0, { h: 92 }), { dec: { t: "ampoules", cs: ["#ffd88a", "#ffb45e", "#fff1d0", "#150a2e"] } }, "Guirlande"), T("Le bar reste ouvert", C(-600, 164, 1200, { fs: 80, lh: 1.08 }), M(106, { fs: 50, lh: 1.08 }), "t1", c(mil, { color: "#fff1d0", font: pol("Limelight"), gras: "400", maj: "none" }), "Titre"), T("Après le spectacle, jusqu'à ce que les ampoules fatiguent.", C(-400, "+8", 800, { fs: 20 }), M("+8"), "t5", c(mil, CL), "Phrase"),
      menuPied(C(-500, "+24", 1000, { fs: 18, lh: 1.5 }), M("+18", { fs: 18, lh: 1.5 }), { al: "c", gap: 32, ef: "lueur", ec: "#ffb45e" }, CL, { gras: "600" }), rs(42, C(-large(42) / 2, "+18", large(42)), C(-large(42) / 2, "+18", large(42)), "#fff1d0", "#2a1458"), MIN(mention(), C(-400, "+18", 800, { fs: 14 }), M("+18", { fs: 12.5 }), mil, CL),
    ] })),
  ], "Pieds de page animés");

  /* ---------- la famille : l'ordre de ses groupes, et les modèles d'avant rangés avec les autres ---------- */
  ORDRE_GROUPES[FAM] = ["En-têtes simples", "En-têtes de caractère", "En-têtes animés", "Pieds de page simples", "Pieds de page de caractère", "Pieds de page animés"];
  const mod = l => l.map(k => "mod:" + k);
  rangeCases("En-têtes simples", mod(["tete-centre", "tete-action", "tete-bandeau", "tete-minimal", "tete-capsule", "tete-deux-lignes", "sec-entete-centre", "sec-entete-bouton"]).concat("sec:entete"));
  rangeCases("Pieds de page simples", mod(["pied-complet", "pied-infolettre", "pied-centre", "pied-mini", "pied-grand", "sec-pied-colonnes"]).concat("sec:pied")); rangeCases("Pieds de page animés", mod(["sec-pied-vague"]));
})();
