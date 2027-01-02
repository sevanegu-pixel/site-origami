/* Origami Atelier : ce qui se pose par-dessus un film du Studio vidéo : textes, formes, images, vidéos incrustées, et leurs animations. Dessiné ici même ; rien ne vient d'ailleurs.
   Un objet posé : { id, g: "texte", "forme", "image" ou "video", de, d (quand il apparaît, combien de temps, en secondes), x, y (son milieu, en parts du film), l (sa largeur, en parts de celle du film), a (angle), op (opacité, 0 à 100), m (mélange, voir studio-effets.js),
     in, out: { t: une animation (ANIMS), d: durée, al: allure }, bo: { t: un mouvement qui dure (BOUCLES), v: vitesse, f: force } } ; son milieu, pas son coin : il reste à sa place quand son contenu change.
     Un texte a en plus : texte, taille (hauteur d'une lettre, en centièmes du petit côté du film), police, poids, ital, maj, al ("g", "c", "d"), interl, esp, coul, deg (dégradé), creux, cont, contc, omb…, halo…, fond…, arc, et suite : ce qui change à partir de la deuxième ligne.
     Une image, une vidéo : s (la source), r (une recette de studio-moteur.js : cadre, couleurs, bords), a, b, v… comme un morceau du film.
   StudioTextes.pose(m, film, scene, L, H, o) → le film avec tout ce qui est posé dessus à cet instant ; boite(i, L, H, img) → où est un objet : { x, y (milieu), l, h, a }, en points du film ; polices(P) attend les polices ; neuf(modele) → un objet tout fait ;
     tire(b, i, o, L) : la souris étire, glisse ou tourne l'objet i, qui était b au début du geste ; colle(i, x, y, L, H, img) : le mettre à un bord, à un coin, au milieu ; vignette(m, c, i, forme) le peint sur la petite toile c.
   Les mêmes objets, sans rien qui dure, se posent sur une photo (studio-dessus.js). */
"use strict";
const StudioTextes = (() => {
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), rad = d => d * Math.PI / 180, TAU = 2 * Math.PI;
  const DEPART = { x: .5, y: .5, l: .84, a: 0, op: 100, taille: 9, police: "Bodoni Moda", poids: 700, al: "c", interl: 110, esp: 0, coul: "#ffffff", cont: 0, contc: "#000000", omb: 0, ombf: 30, ombd: 30, omba: 45, ombc: "#000000", halo: 0, haloc: "#9781ff", fondc: "#0b0a10", fondo: 100, fondm: 40, fondr: 0, arc: 0, pli: 30 };
  const val = (i, k) => i[k] == null ? DEPART[k] : i[k], alea = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- les animations ----------
     p va de 0 (pas encore là) à 1 (à sa place) ; à la sortie, de 1 à 0, et s vaut -1 : ce qui montait en entrant continue de monter en sortant.
     e(p, s, K) agit sur l'objet entier : dx, dy (en parts du petit côté du film), k (échelle), a (degrés), op, fl (flou), rx, ry (bascule, en degrés), dv: [sorte, avancée, douceur], gl (glitch), pix (pavés), ban (bandes), enc (encre), gx, gy (glisse dans sa fenêtre)
     u(q, i, n, s) agit sur une lettre, un mot ou une ligne : q son avancée à elle, i son rang ; rend dx, dy (en hauteurs de lettre), k, a, op, car ; et : comment les unités se suivent (k : plus c'est grand, plus elles se suivent de loin) */
  const rebond = p => { const a = 7.5625, d = 2.75; return p < 1 / d ? a * p * p : p < 2 / d ? a * (p -= 1.5 / d) * p + .75 : p < 2.5 / d ? a * (p -= 2.25 / d) * p + .9375 : a * (p -= 2.625 / d) * p + .984375; };
  const ressort = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(2, -9 * p) * Math.cos(p * TAU * 1.6);
  const tot = p => borne(p * 2.2, 0, 1);      // l'opacité arrive avant la fin du geste
  const ANIMS = {
    fondu: { nom: "Fondu", fam: "simple", e: p => ({ op: p }) },
    monte: { nom: "Monte", fam: "simple", e: (p, s) => ({ dy: (1 - p) * .14 * s, op: tot(p) }) },
    descend: { nom: "Descend", fam: "simple", e: (p, s) => ({ dy: -(1 - p) * .14 * s, op: tot(p) }) },
    gauche: { nom: "De la gauche", fam: "simple", e: (p, s) => ({ dx: -(1 - p) * .22 * s, op: tot(p) }) },
    droite: { nom: "De la droite", fam: "simple", e: (p, s) => ({ dx: (1 - p) * .22 * s, op: tot(p) }) },
    grandit: { nom: "Grandit", fam: "simple", e: p => ({ k: .4 + .6 * p, op: tot(p) }) },
    pose: { nom: "Se pose", fam: "simple", e: p => ({ k: 1 + (1 - p) * 1.1, op: tot(p), fl: (1 - p) * .02 }) },
    flou: { nom: "Flou", fam: "simple", e: p => ({ fl: (1 - p) * .05, op: p }) },
    devoile: { nom: "Se dévoile", fam: "devoile", e: (p, s) => ({ dv: [s > 0 ? 1 : 2, p, .06] }) },
    milieu: { nom: "S'ouvre du milieu", fam: "devoile", e: p => ({ dv: [5, p, .04] }) },
    terre: { nom: "Sort de terre", fam: "devoile", e: (p, s) => ({ gy: (1 - p) * s }) },
    plafond: { nom: "Tombe du plafond", fam: "devoile", e: (p, s) => ({ gy: -(1 - p) * s }) },
    cote: { nom: "Sort du côté", fam: "devoile", e: (p, s) => ({ gx: -(1 - p) * s }) },
    biais: { nom: "En biais", fam: "devoile", e: (p, s) => ({ dv: [s > 0 ? 8 : 9, p, .1] }) },
    rond: { nom: "Par un rond", fam: "devoile", e: p => ({ dv: [7, p, .05] }) },
    encre: { nom: "Encre", fam: "devoile", e: p => ({ enc: 1 - p }) },
    bandes: { nom: "Bandes", fam: "devoile", e: p => ({ ban: 1 - p, op: tot(p) }) },
    pixels: { nom: "Pixels", fam: "devoile", e: p => ({ pix: (1 - p) * .09, op: tot(p) }) },
    bordg: { nom: "Traverse, de la gauche", fam: "vif", e: (p, s, K) => ({ dx: -(1 - p) * K.g * s }) },
    bordd: { nom: "Traverse, de la droite", fam: "vif", e: (p, s, K) => ({ dx: (1 - p) * K.d * s }) },
    bordh: { nom: "Du haut de l'écran", fam: "vif", e: (p, s, K) => ({ dy: -(1 - p) * K.h * s }) },
    bordb: { nom: "Du bas de l'écran", fam: "vif", e: (p, s, K) => ({ dy: (1 - p) * K.b * s }) },
    chute: { nom: "Tombe et rebondit", fam: "vif", al: "egal", e: (p, s, K) => ({ dy: -(1 - rebond(p)) * K.h }) },
    ressort: { nom: "Élastique", fam: "vif", al: "egal", e: p => ({ k: ressort(p), op: borne(p * 8, 0, 1) }) },
    tourne: { nom: "Tourne", fam: "vif", e: (p, s) => ({ a: -(1 - p) * 70 * s, k: .5 + .5 * p, op: tot(p) }) },
    vrille: { nom: "Vrille", fam: "vif", e: (p, s) => ({ a: -(1 - p) * 360 * s, k: p, op: tot(p) }) },
    bascule: { nom: "Bascule", fam: "vif", e: (p, s) => ({ rx: (1 - p) * 95 * s, op: borne(p * 5, 0, 1) }) },
    pivote: { nom: "Pivote", fam: "vif", e: (p, s) => ({ ry: -(1 - p) * 95 * s, op: borne(p * 5, 0, 1) }) },
    glitch: { nom: "Glitch", fam: "vif", al: "egal", e: p => ({ gl: 1 - p, op: borne(p * 9, 0, 1) }) },
    neon: { nom: "Néon qui s'allume", fam: "vif", al: "egal", e: p => ({ op: p >= 1 ? 1 : p < .12 ? 0 : alea(Math.floor(p * 16)) < p * 1.15 ? 1 : .12 }) },
    machine: { nom: "Machine à écrire", fam: "lettres", al: "egal", par: "lettre", curseur: 1, et: 1e3, u: q => ({ op: q > 0 ? 1 : 0 }) },
    lettres: { nom: "Lettre à lettre", fam: "lettres", par: "lettre", et: 3, u: q => ({ op: q }) },
    lmonte: { nom: "Lettres qui montent", fam: "lettres", par: "lettre", et: 2.5, u: (q, i, n, s) => ({ dy: (1 - q) * .9 * s, op: tot(q) }) },
    lchute: { nom: "Lettres qui tombent", fam: "lettres", al: "egal", par: "lettre", et: 2, u: q => ({ dy: -(1 - rebond(q)) * 1.3, op: borne(q * 6, 0, 1) }) },
    lressort: { nom: "Lettres élastiques", fam: "lettres", al: "egal", par: "lettre", et: 2.5, u: q => ({ k: ressort(q), op: borne(q * 8, 0, 1) }) },
    ltourne: { nom: "Lettres qui tournent", fam: "lettres", par: "lettre", et: 2.5, u: (q, i, n, s) => ({ a: -(1 - q) * 120 * s, k: .2 + .8 * q, op: tot(q) }) },
    lhasard: { nom: "Lettres au hasard", fam: "lettres", par: "lettre", et: 4, melange: 1, u: q => ({ op: q }) },
    disperse: { nom: "Se rassemblent", fam: "lettres", par: "lettre", et: .8, melange: 1, u: (q, i) => ({ dx: (1 - q) * (alea(i + 3) - .5) * 5, dy: (1 - q) * (alea(i + 41) - .5) * 4, a: (1 - q) * (alea(i + 17) - .5) * 300, k: .3 + .7 * q, op: tot(q) }) },
    decode: { nom: "Décodage", fam: "lettres", al: "egal", par: "lettre", et: 2, u: (q, i, n, s, t) => ({ op: q > 0 ? 1 : 0, car: q > 0 && q < 1 ? "ABCDEFGHJKLMNPRSTUVXYZ0123456789#%&?@/+=".charAt(Math.floor(alea(i * 7 + Math.floor(t * 18)) * 40)) : "" }) },
    resserre: { nom: "Se resserre", fam: "lettres", e: p => ({ esp: (1 - p) * 90, op: p }) },
    trace: { nom: "Se trace", fam: "lettres", al: "doux", par: "lettre", et: 1, u: q => ({ tr: q }) },
    mots: { nom: "Mot à mot", fam: "mots", par: "mot", et: 3, u: q => ({ op: q }) },
    mmonte: { nom: "Mots qui montent", fam: "mots", par: "mot", et: 2.2, u: (q, i, n, s) => ({ dy: (1 - q) * .8 * s, op: tot(q) }) },
    mgrandit: { nom: "Mots qui surgissent", fam: "mots", al: "egal", par: "mot", et: 2.5, u: q => ({ k: ressort(q), op: borne(q * 8, 0, 1) }) },
    lignes: { nom: "Ligne à ligne", fam: "mots", par: "ligne", et: 2, u: (q, i, n, s) => ({ dx: -(1 - q) * .8 * s, op: q }) },
    compteur: { nom: "Chiffres qui défilent", fam: "mots", al: "vif", nombres: 1, e: p => ({ op: borne(p * 6, 0, 1) }) },
  };
  const FAM_ANIMS = [["simple", "Simples"], ["devoile", "Se dévoile"], ["vif", "Vives"], ["lettres", "Lettre par lettre"], ["mots", "Mots et chiffres"]];
  /* ce qui dure tant que l'objet est là ; t en secondes, déjà multiplié par la vitesse ; f de 0 à 1 */
  const BOUCLES = {
    respire: { nom: "Respire", e: (t, f) => ({ k: 1 + .12 * f * Math.sin(t * 2.2) }) },
    flotte: { nom: "Flotte", e: (t, f) => ({ dy: .03 * f * Math.sin(t * 1.9), a: 2 * f * Math.sin(t * 1.3 + 1) }) },
    balance: { nom: "Se balance", e: (t, f) => ({ a: 14 * f * Math.sin(t * 2.4) }) },
    tremble: { nom: "Tremble", e: (t, f) => { const n = Math.floor(t * 22); return { dx: (alea(n) - .5) * .03 * f, dy: (alea(n + 50) - .5) * .03 * f, a: (alea(n + 90) - .5) * 4 * f }; } },
    tourne: { nom: "Tourne", e: t => ({ a: t * 40 }) },
    clignote: { nom: "Clignote", e: (t, f) => ({ op: t % 1 < .5 ? 1 : 1 - f }) },
    fatigue: { nom: "Néon fatigué", e: (t, f) => { const n = Math.floor(t * 14); return { op: alea(n) < .12 * f + .02 || alea(Math.floor(t * 1.7)) < .2 * f && alea(n + 9) < .5 ? .25 : 1 }; } },
    glitch: { nom: "Glitch par moments", e: (t, f) => ({ gl: alea(Math.floor(t * 2.5)) < .35 ? f * (.3 + .7 * alea(Math.floor(t * 9))) : 0 }) },
    vague: { nom: "Vague", u: (t, f, i) => ({ dy: -.28 * f * Math.sin(t * 3.4 - i * .55) }) },
    danse: { nom: "Lettres qui dansent", u: (t, f, i) => ({ a: 16 * f * Math.sin(t * 4.2 + i * 1.9), dy: -.12 * f * Math.abs(Math.sin(t * 4.2 + i * 1.3)) }) },
    main: { nom: "Dessiné à la main", pas: 8, u: (t, f, i) => { const n = Math.floor(t * 8) * 31 + i; return { dx: (alea(n) - .5) * .09 * f, dy: (alea(n + 7) - .5) * .09 * f, a: (alea(n + 13) - .5) * 9 * f }; } },
    arcenciel: { nom: "Arc-en-ciel", u: (t, f, i) => ({ teinte: (t * 110 + i * 24) % 360 }) },
    avance: { nom: "Avance doucement", long: 1, e: (p, f) => ({ k: 1 + .3 * f * p }) },
    generique: { nom: "Générique de fin", long: 1, sansPlace: 1, e: (p, f, K) => ({ dy: K.b - (K.b + K.h) * p }) },
    bandeau: { nom: "Bandeau qui défile", long: 1, sansPlace: 1, e: (p, f, K) => ({ dx: K.d - (K.d + K.g) * p }) },
  };

  /* ---------- écrire ---------- */
  const mesure = document.createElement("canvas").getContext("2d"), decoupe = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("fr", { granularity: "grapheme" }) : null, signes = t => decoupe ? [...decoupe.segment(t)].map(x => x.segment) : [...t];
  const police = s => `${s.ital ? "italic " : ""}${s.poids} ${s.px}px "${s.police}", "Barlow", sans-serif`;
  function styles(i, R) {             // l'allure de la première ligne, et celle des suivantes
    const un = o => ({ px: Math.max(4, o.taille / 100 * R), police: o.police, poids: o.poids, ital: o.ital, maj: o.maj, esp: o.esp, coul: o.coul }), b = {}; for (const k of ["taille", "police", "poids", "ital", "maj", "esp", "coul"]) b[k] = val(i, k); const a = un(b), s = i.suite; if (!s) return [a, a];
    const c = Object.assign({}, b); for (const k of ["police", "poids", "ital", "maj", "esp", "coul"]) if (s[k] != null) c[k] = s[k]; c.taille = b.taille * (s.k == null ? 50 : s.k) / 100; return [a, un(c)];
  }
  function mise(i, R, L, texte, plusEsp) {      // où tombe chaque lettre : { l: [lignes], h, x0, x1 (ce qui est écrit), larg }
    const S = styles(i, R), larg = Math.max(8, val(i, "l") * L), l = [], al = val(i, "al"), inter = val(i, "interl") / 100; let y = 0, mot = 0, lettre = 0;
    String(texte == null ? i.texte || "" : texte).split("\n").forEach((par, n) => {
      const s = S[n ? 1 : 0], t = s.maj ? par.toLocaleUpperCase("fr") : par; mesure.font = police(s); const esp = (s.esp + (plusEsp || 0)) / 100 * s.px, large = x => mesure.measureText(x).width + Math.max(0, signes(x).length - 1) * s.esp / 100 * s.px, F = mesure.measureText("Hg"), as = F.fontBoundingBoxAscent || s.px * .9, de = F.fontBoundingBoxDescent || s.px * .25, ht = s.px * inter; let c = "";
      const pose = x => { const g = []; let u = 0, avant = 0; const S_ = signes(x); S_.forEach((k, j) => { const w = mesure.measureText(S_.slice(0, j + 1).join("")).width; if (k === " " || k === "\u00a0") mot++; g.push({ c: k, x: avant + j * esp, l: w - avant, m: mot, i: k.trim() ? lettre++ : -1 }); avant = w; u = w + j * esp; }); mot++; l.push({ g, l: S_.length ? u : 0, px: s.px, s, y: y + (ht - as - de) / 2 + as, haut: y, h: ht, as, de }); y += ht; };
      if (!i.arc && !i.d1) for (const w of t.split(/( +)/)) { if (c && large(c + w) > larg && w.trim()) { pose(c.replace(/ +$/, "")); c = w; } else c += w; } else c = t; pose(c.replace(/ +$/, ""));
    });
    let x0 = 1e9, x1 = -1e9; l.forEach(k => { k.x = al === "g" ? 0 : al === "d" ? larg - k.l : (larg - k.l) / 2; if (k.l) { x0 = Math.min(x0, k.x); x1 = Math.max(x1, k.x + k.l); } }); if (x1 < x0) { x0 = larg / 2 - 4; x1 = larg / 2 + 4; } return { l, h: y, larg, x0, x1, S, mots: mot, lettres: lettre };
  }
  function arcDe(i, M) {              // un texte en arc : son cercle, et la place que prend l'écriture
    const a = val(i, "arc"); if (Math.abs(a) < 1) return null; const d = Math.abs(a) / 100 * Math.PI * .98, R = Math.max(1, M.x1 - M.x0) / 2 / d, k = M.l[0], z = M.l[M.l.length - 1], e = z.y - k.y, c = Math.cos(d), haut = a > 0, yc = haut ? z.y + R : k.y - R, r0 = R + e + (haut ? k.px * .76 : z.px * .22), r1 = Math.max(0, R - (haut ? z.px * .2 : k.px * .74)), dem = (d > Math.PI / 2 ? 1 : Math.sin(d)) * r0 + k.px * .1, loin = c > 0 ? c * r1 : c * r0;
    return { haut, R, e, yc, d, x0: M.larg / 2 - dem, x1: M.larg / 2 + dem, y0: haut ? yc - r0 : yc + loin - k.px * .05, y1: haut ? yc - loin + k.px * .05 : yc + r0 };
  }
  function carre(x, a, b, l, h, r) { r = Math.min(r, l / 2, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + l, b, a + l, b + h, r); x.arcTo(a + l, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + l, b, r); x.closePath(); }
  const avecOp = (h, o) => h + Math.round(borne(o, 0, 1) * 255).toString(16).padStart(2, "0");
  const peinture = (x, i, c, a, b, l, h) => { const g = i.deg; if (!g || !g.c || g.c.length < 2) return c; const t = rad(g.a || 0), w = Math.abs(Math.cos(t)) * l / 2 + Math.abs(Math.sin(t)) * h / 2, mx = a + l / 2, my = b + h / 2, d = x.createLinearGradient(mx - Math.cos(t) * w, my - Math.sin(t) * w, mx + Math.cos(t) * w, my + Math.sin(t) * w); g.c.forEach((k, j) => d.addColorStop(j / (g.c.length - 1), k)); return d; };
  const toile = (l, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(l)); c.height = Math.max(1, Math.ceil(h)); return c; };
  /* le texte sur une toile ; U : ce que fait l'animation à chaque lettre ; rend { c: la toile, mx, my: le milieu de l'objet dessus, k: sa finesse, M } */
  function ecrit(i, R, L, U, max) {
    const M = mise(i, R, L, U && U.texte, U && U.esp), px = M.S[0].px, cont = val(i, "cont") / 100 * px * .25, omb = val(i, "omb") / 100, halo = val(i, "halo") / 100, ombd = val(i, "ombd") / 100 * px * .5, ombf = val(i, "ombf") / 100 * px * .6, fm = i.fond ? val(i, "fondm") / 100 * px : 0, arc = arcDe(i, M);
    const bouge = U && U.u ? px * 1.5 : 0, marge = Math.ceil(Math.max(cont + (omb ? ombd + ombf * 1.2 : 0), halo ? px * .9 : 0, fm * 1.5) + bouge + px * .3 + 4); const bx0 = arc ? arc.x0 : M.x0, bx1 = arc ? arc.x1 : M.x1, by0 = arc ? arc.y0 : 0, by1 = arc ? arc.y1 : M.h;
    const bande = i.fond === "bande", X0 = bande ? Math.min(bx0, M.larg / 2 - L * .75) : bx0, X1 = bande ? Math.max(bx1, M.larg / 2 + L * .75) : bx1, l = X1 - X0 + 2 * marge, h = by1 - by0 + 2 * marge, q = Math.min(1, (max || 4096) / Math.max(l, h)), A = toile(l * q, h * q), x = A.getContext("2d"), ox = marge - X0, oy = marge - by0; x.scale(q, q); x.translate(ox, oy); x.textBaseline = "alphabetic"; x.lineJoin = "round";
    const pose = (f, seul) => M.l.forEach((k, n) => {
      x.font = police(k.s); const p = Math.min(1, k.g.length); if (!p) return; const c0 = peinture(x, i, k.s.coul, M.x0, 0, M.x1 - M.x0, M.h);
      if (seul) { f(k.g.map(a => a.c).join(""), k.x, k.y, c0, k, 1); return; }      // d'un seul tenant : les lettres se lient comme la police le veut
      k.g.forEach(a => {
        if (a.i < 0) return; const e = U && U.u ? U.u(a, n) : null; if (e && !(e.op > 0) && e.tr == null) return; const mx = k.x + a.x + a.l / 2; x.save();
        if (arc) { const s = arc.haut ? 1 : -1, t = (mx - (M.x0 + M.x1) / 2) / arc.R * s, r = arc.R + (arc.haut ? M.l[M.l.length - 1].y - k.y : k.y - M.l[0].y); x.translate(M.larg / 2 + Math.sin(t) * r * s, arc.yc - s * Math.cos(t) * r); x.rotate(t); } else x.translate(mx, k.y);
        const mi = k.px * .35; if (e) { x.globalAlpha = borne(e.op == null ? 1 : e.op, 0, 1); x.translate((e.dx || 0) * k.px, (e.dy || 0) * k.px - mi); if (e.a) x.rotate(rad(e.a)); if (e.k != null && e.k !== 1) x.scale(Math.max(.001, e.k), Math.max(.001, e.k)); x.translate(0, mi); }
        const c = e && e.car ? e.car : a.c, w = e && e.car ? mesureDe(k.s, c) : a.l; let coul = c0; if (e && e.teinte != null) coul = `hsl(${e.teinte} 90% 65%)`; else if (i.deg && typeof c0 !== "string") { x.translate(-mx, -k.y); f(c, mx - w / 2, k.y, c0, k, e && e.tr); x.restore(); return; } f(c, -w / 2, 0, coul, k, e && e.tr); x.restore();
      });
    });
    const seul = !arc && !(U && U.u) && !M.l.some(k => k.s.esp) && !(U && U.esp), creux = !!i.creux, ep = k => creux ? Math.max(1, cont || k.px * .03) : cont * 2;
    if (cont && !creux) pose((c, a, b, p, k, tr) => { x.lineWidth = ep(k); x.strokeStyle = val(i, "contc"); if (tr != null && tr < 1 && tr !== true && !(tr === 1)) return; x.strokeText(c, a, b); }, seul);
    pose((c, a, b, p, k, tr) => {
      if (creux) { x.lineWidth = ep(k); x.strokeStyle = p; x.strokeText(c, a, b); return; }
      if (U && U.trace && tr != null) { const t = borne(tr, 0, 1); if (t <= 0) return; if (t < 1) { const d = k.px * 7; x.setLineDash([d * t, d]); x.lineWidth = Math.max(1, k.px * .025); x.strokeStyle = p; x.strokeText(c, a, b); x.setLineDash([]); } x.globalAlpha *= borne((t - .6) / .4, 0, 1); }
      x.fillStyle = p; x.fillText(c, a, b);
    }, seul);
    if (U && U.curseur != null) { let d = null; M.l.forEach(k => k.g.forEach(a => { if (a.i >= 0 && a.i < U.curseur) d = [k, a]; })); const k = d ? d[0] : M.l[0], a = d ? k.x + d[1].x + d[1].l : k.x; x.globalAlpha = U.clin ? 1 : 0; x.fillStyle = k.s.coul; x.fillRect(a + k.px * .06, k.y - k.px * .78, Math.max(2, k.px * .06), k.px * .98); x.globalAlpha = 1; }
    let C = A; if (i.fond || omb || halo) {
      C = toile(A.width, A.height); const y = C.getContext("2d"); if (i.fond) { y.save(); y.scale(q, q); y.translate(ox, oy); fond(y, i, M, px, fm, L); y.restore(); }
      const sous = (coul, fl, d, n) => { y.shadowColor = coul; y.shadowBlur = fl * q; y.shadowOffsetX = Math.cos(rad(val(i, "omba"))) * d * q + C.width * 2; y.shadowOffsetY = Math.sin(rad(val(i, "omba"))) * d * q; for (let j = 0; j < n; j++) y.drawImage(A, -C.width * 2, 0); y.shadowColor = "transparent"; };      // l'ombre seule : ce qui la fait est dessiné hors de la toile
      if (halo) { sous(avecOp(val(i, "haloc"), Math.min(1, halo * 1.3)), px * .75, 0, 1 + Math.round(halo * 2)); sous(avecOp(val(i, "haloc"), halo), px * .18, 0, 2); } if (omb) sous(avecOp(val(i, "ombc"), Math.min(1, omb)), ombf, ombd, 1); y.drawImage(A, 0, 0);
    }
    return { c: C, mx: (ox + M.larg / 2) * q, my: (oy + (arc ? (by0 + by1) / 2 : M.h / 2)) * q, k: q, M, l: M.larg, h: arc ? by1 - by0 : M.h, t0: M.x1 - M.x0 };
  }
  const mesureDe = (s, c) => { mesure.font = police(s); return mesure.measureText(c).width; };
  function fond(y, i, M, px, fm, L) { // ce qu'il y a derrière les lettres
    y.fillStyle = avecOp(val(i, "fondc"), val(i, "fondo") / 100); const r = val(i, "fondr") / 100, a = M.x0 - fm, b = -fm * .6, l = M.x1 - M.x0 + 2 * fm, h = M.h + 1.2 * fm;
    if (i.fond === "bloc") { carre(y, a, b, l, h, r * Math.min(l, h) / 2); y.fill(); }
    else if (i.fond === "bande") y.fillRect(M.larg / 2 - L * .8, b, L * 1.6, h);
    else if (i.fond === "tordu") { const t = (i.tir || 1) * 13, p = val(i, "pli") / 100, e = n => (alea(t + n) - .5) * p; y.beginPath(); y.moveTo(a + e(1) * px * 1.4, b + e(2) * h * .9); y.lineTo(a + l + e(3) * px * 1.4, b + e(4) * h * .9); y.lineTo(a + l + e(5) * px * 1.4, b + h + e(6) * h * .9); y.lineTo(a + e(7) * px * 1.4, b + h + e(8) * h * .9); y.fill(); }
    else if (i.fond === "lignes") M.l.forEach(k => { if (!k.l) return; const m = fm * .7, hh = k.px * .98 + m * .8; carre(y, k.x - m, k.y - k.px * .8 - m * .4, k.l + 2 * m, hh, r * hh / 2); y.fill(); });
    else if (i.fond === "trait") M.l.forEach((k, n) => { if (!k.l) return; const m = fm * .35, t = n * 5 + (i.tir || 1); y.beginPath(); y.moveTo(k.x - m, k.y - k.px * (.22 + .05 * alea(t))); y.lineTo(k.x + k.l + m * 1.3, k.y - k.px * (.26 + .06 * alea(t + 1))); y.lineTo(k.x + k.l + m, k.y + k.px * (.1 + .05 * alea(t + 2))); y.lineTo(k.x - m * 1.2, k.y + k.px * (.08 + .06 * alea(t + 3))); y.fill(); });
    else if (i.fond === "barre") y.fillRect(val(i, "al") === "d" ? M.x1 + fm * .5 : M.x0 - fm * .5 - px * .12, 0, px * .12, M.h);
  }

  /* ---------- les formes ---------- */
  const poly = (n, r, d) => (x, l, h) => { for (let j = 0; j < n * (r ? 2 : 1); j++) { const t = (d || 0) + j * Math.PI / n * (r ? 1 : 2) - Math.PI / 2, k = r && j & 1 ? r : 1; x[j ? "lineTo" : "moveTo"](l / 2 + Math.cos(t) * l / 2 * k, h / 2 + Math.sin(t) * h / 2 * k); } x.closePath(); };
  const FORMES = {
    bloc: ["Rectangle", 1.6, (x, l, h, i) => { const r = val(i, "fondr") / 100 * Math.min(l, h) / 2; x.moveTo(r, 0); x.arcTo(l, 0, l, h, r); x.arcTo(l, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, l, 0, r); x.closePath(); }],
    tordu: ["Rectangle tordu", 2, (x, l, h, i) => { const t = (i.tir || 1) * 13, p = val(i, "pli") / 100, e = n => alea(t + n) * p * .7; x.moveTo(e(1) * l * .3, e(2) * h); x.lineTo(l - e(3) * l * .3, e(4) * h); x.lineTo(l - e(5) * l * .3, h - e(6) * h); x.lineTo(e(7) * l * .3, h - e(8) * h); x.closePath(); }],
    rond: ["Rond", 1, (x, l, h) => x.ellipse(l / 2, h / 2, l / 2, h / 2, 0, 0, TAU)], triangle: ["Triangle", 1.15, (x, l, h) => { x.moveTo(l / 2, 0); x.lineTo(l, h); x.lineTo(0, h); x.closePath(); }], losange: ["Losange", 1, poly(4)], hexagone: ["Hexagone", 1, poly(6)], etoile: ["Étoile", 1, poly(5, .42)], eclat: ["Éclat", 1, poly(14, .76)],
    trait: ["Trait", 12, (x, l, h) => x.rect(0, 0, l, h)], pinceau: ["Coup de pinceau", 5, (x, l, h, i) => { const t = (i.tir || 1) * 7, n = 26; x.moveTo(0, h * .5); for (let j = 0; j <= n; j++) x.lineTo(j / n * l, h * (.16 * alea(t + j) + .1 * Math.sin(j / n * 3))); for (let j = n; j >= 0; j--) x.lineTo(Math.min(l, j / n * l + l * .03 * alea(t + j + 60)), h * (1 - .2 * alea(t + j + 30))); x.closePath(); }],
    fleche: ["Flèche", 2.4, (x, l, h) => { const e = h * .3; x.moveTo(0, h / 2 - e / 2); x.lineTo(l - h * .6, h / 2 - e / 2); x.lineTo(l - h * .6, 0); x.lineTo(l, h / 2); x.lineTo(l - h * .6, h); x.lineTo(l - h * .6, h / 2 + e / 2); x.lineTo(0, h / 2 + e / 2); x.closePath(); }],
    bulle: ["Bulle", 1.5, (x, l, h) => { const H = h * .8, r = H * .28; x.moveTo(r, 0); x.arcTo(l, 0, l, H, r); x.arcTo(l, H, 0, H, r); x.lineTo(l * .42, H); x.lineTo(l * .2, h); x.lineTo(l * .24, H); x.arcTo(0, H, 0, 0, r); x.arcTo(0, 0, l, 0, r); x.closePath(); }], coeur: ["Cœur", 1.1, (x, l, h) => { x.moveTo(l / 2, h); x.bezierCurveTo(-l * .35, h * .42, l * .08, -h * .28, l / 2, h * .24); x.bezierCurveTo(l * .92, -h * .28, l * 1.35, h * .42, l / 2, h); x.closePath(); }], anneau: ["Anneau", 1, (x, l, h) => { x.ellipse(l / 2, h / 2, l / 2, h / 2, 0, 0, TAU); x.ellipse(l / 2, h / 2, l * .36, h * .36, 0, 0, TAU, true); }],
  };
  function forme(i, R, L, max) {           // une forme sur une toile, comme un texte
    const F = FORMES[i.f] || FORMES.bloc, l = Math.max(2, val(i, "l") * L), h = Math.max(2, l / (i.ra || F[1])), cont = val(i, "cont") / 100 * R * .05, omb = val(i, "omb") / 100, halo = val(i, "halo") / 100, ombd = val(i, "ombd") / 100 * R * .05, ombf = val(i, "ombf") / 100 * R * .08, g = Math.ceil(Math.max(cont + (omb ? ombd + ombf * 1.2 : 0), halo ? R * .08 : 0) + 4), q = Math.min(1, (max || 4096) / Math.max(l + 2 * g, h + 2 * g)), C = toile((l + 2 * g) * q, (h + 2 * g) * q), x = C.getContext("2d"); x.scale(q, q); x.translate(g, g); x.lineJoin = "round";
    const trace = () => { x.beginPath(); F[2](x, l, h, i); }, plein = () => { trace(); if (!i.creux) { x.fillStyle = peinture(x, i, val(i, "coul"), 0, 0, l, h); x.fill("evenodd"); } if (cont || i.creux) { x.lineWidth = cont || R * .006; x.strokeStyle = i.creux ? val(i, "coul") : val(i, "contc"); x.stroke(); } };
    const sous = (c, fl, d) => { x.shadowColor = c; x.shadowBlur = fl * q; x.shadowOffsetX = Math.cos(rad(val(i, "omba"))) * d * q; x.shadowOffsetY = Math.sin(rad(val(i, "omba"))) * d * q; plein(); x.shadowColor = "transparent"; }; if (halo) sous(avecOp(val(i, "haloc"), halo), R * .07, 0); if (omb) sous(avecOp(val(i, "ombc"), omb), ombf, ombd); plein(); return { c: C, mx: C.width / 2, my: C.height / 2, k: q, l, h, t0: l };
  }

  /* ---------- poser sur le film ---------- */
  const CALQUE = `uniform sampler2D Q; uniform mat3 inv; uniform float op, mel, gl, pix, ban, enc, tps; uniform vec3 dv; uniform vec2 dimq, gx; uniform vec4 fen;
    vec3 mele(vec3 b, vec3 s){ int k = int(mel + .5); if (k == 1) return b * s; if (k == 2) return 1. - (1. - b) * (1. - s); if (k == 3) return mix(2. * b * s, 1. - 2. * (1. - b) * (1. - s), step(.5, b)); if (k == 4) return mix(b - (1. - 2. * s) * b * (1. - b), b + (2. * s - 1.) * (mix(((16. * b - 12.) * b + 4.) * b, sqrt(b), step(.25, b)) - b), step(.5, s)); if (k == 5) return max(b, s); if (k == 6) return min(b, s); if (k == 7) return abs(b - s); if (k == 8) { vec3 p = versLab(versLin(b)), q = versLab(versLin(s)); return versEcran(rentreCouleur(deLab(vec3(p.x, q.yz)))); } if (k == 9) { vec3 p = versLab(versLin(b)), q = versLab(versLin(s)); return versEcran(rentreCouleur(deLab(vec3(q.x, p.yz)))); } return s; }
    vec4 lis(vec2 p){ vec2 e = min(p, 1. - p) * dimq + .5; return texture(Q, p) * clamp(min(e.x, e.y), 0., 1.); }
    void main(){ vec4 o = texture(T, uv); vec3 t = inv * vec3(uv, 1.); if (t.z <= 0.) { sort = o; return; } vec2 q = t.xy / t.z, f = (q - fen.xy) / fen.zw;      // f : la place dans l'objet, sans ses marges
      if (q.x < -.5 || q.y < -.5 || q.x > 1.5 || q.y > 1.5) { sort = o; return; }
      if (pix > 0.) q = (floor(q * dimq / pix) + .5) * pix / dimq;
      if (ban > 0.) q.x += (mod(floor(f.y * 7.), 2.) < .5 ? 1. : -1.) * ban * 1.1;
      float k = op; if (gx != vec2(0.)) { q -= gx * fen.zw; vec2 b = min(f, 1. - f) * fen.zw * dimq + .5; k *= clamp(gx.x != 0. ? b.x : b.y, 0., 1.); }
      vec4 n; if (gl > 0.) { float b = floor(f.y * 13.), c = floor(tps * 17.); q.x += (hasard(vec2(b, c)) - .5) * gl * .3 * step(.5, hasard(vec2(b + 31., c))); vec2 d = vec2(.016 * gl, 0.); vec4 r = lis(q + d), v = lis(q), u = lis(q - d); n = vec4(r.r, v.g, u.b, max(v.a, max(r.a, u.a) * .7)); } else n = lis(q);
      if (dv.x > 0.) { int s = int(dv.x + .5); float a = s == 1 ? f.x : s == 2 ? 1. - f.x : s == 3 ? f.y : s == 4 ? 1. - f.y : s == 5 ? abs(f.x - .5) * 2. : s == 6 ? abs(f.y - .5) * 2. : s == 7 ? length((f - .5) * vec2(fen.z * dimq.x, fen.w * dimq.y)) / length(vec2(fen.z * dimq.x, fen.w * dimq.y)) * 2. : s == 8 ? (f.x + f.y * .25) / 1.25 : 1. - (f.x + f.y * .25) / 1.25; k *= smoothstep(0., dv.z, dv.y * (1.16 + dv.z) - .08 - a); }
      if (enc > 0.) { float a = nuages(q * dimq / 46.) * .75 + hasard(floor(q * dimq / 2.)) * .12; k *= smoothstep(enc * .85 - .07, enc * .85 + .01, a + .08) * smoothstep(1., .96, enc); }
      n *= k; float a = n.a + o.a * (1. - n.a); if (mel < .5) { sort = vec4(n.rgb + o.rgb * (1. - n.a), a); return; } vec3 b = clamp(nu(o), 0., 1.); sort = vec4(n.rgb * (1. - o.a) + o.rgb * (1. - n.a) + clamp(mele(b, clamp(nu(n), 0., 1.)), 0., 1.) * n.a * o.a, a); }`;      // là où le dessous est transparent (une photo sans fond), l'objet se pose tel quel
  const fois = (...l) => l.reduce((a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; });
  const inverse = M => { const [a, b, c, d, e, f, g, h, i] = M, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D); };
  const neutre = () => ({ dx: 0, dy: 0, k: 1, a: 0, op: 1, fl: 0, rx: 0, ry: 0, dv: null, gl: 0, pix: 0, ban: 0, enc: 0, gx: 0, gy: 0, esp: 0 });
  const ajoute = (e, x) => { if (!x) return e; for (const k in x) { const v = x[k]; if (k === "k" || k === "op") e[k] *= v; else if (k === "dv") e.dv = v; else e[k] = (e[k] || 0) + v; } return e; };
  function temps(i, u) {              // où en sont l'arrivée et le départ : [avancée de 0 à 1, sens]
    const a = i.in && ANIMS[i.in.t], b = i.out && ANIMS[i.out.t]; let da = a ? i.in.d || .6 : 0, db = b ? i.out.d || .6 : 0; if (da + db > i.d) { const k = i.d / (da + db); da *= k; db *= k; }
    const al = (o, A, p) => StudioPassages.allure(o.al || A.al || "vif", p); return { a: a && u < da ? { A: a, p: al(i.in, a, borne(u / da, 0, 1)), b: borne(u / da, 0, 1), s: 1 } : null, b: b && u > i.d - db ? { A: b, p: al(i.out, b, borne((i.d - u) / db, 0, 1)), b: borne((i.d - u) / db, 0, 1), s: -1 } : null };
  }
  const nombres = (t, p) => t.replace(/\d[\d\s\u00a0\u202f'’]*(?:[.,]\d+)?/g, n => { const d = (/[.,](\d+)$/.exec(n) || ["", ""])[1].length, v = parseFloat(n.replace(/[\s\u00a0\u202f'’]/g, "").replace(",", ".")) * p, s = (/\d([\s\u00a0\u202f'’])\d{3}/.exec(n) || [])[1] || "", f = v.toFixed(d), [e, r] = f.split("."); return (s ? e.replace(/\B(?=(\d{3})+(?!\d))/g, s) : e) + (d ? (n.includes(",") ? "," : ".") + r : "") + (/\s$/.test(n) ? n.slice(-1) : ""); });

  const SALLES = new WeakMap();       // par moteur : ce qui est déjà dessiné
  const sale = m => { let s = SALLES.get(m); if (!s) { s = { t: new Map(), n: 0 }; SALLES.set(m, s); } return s; };
  let version = 0;                    // une police vient d'arriver : tout se redessine
  function objet(m, i, L, H, u, E, max) {     // la texture de cet objet, et où est son milieu dessus
    const R = Math.min(L, H), G = sale(m), T = temps(i, u), B = i.bo && BOUCLES[i.bo.t], un = [T.a, T.b].filter(x => x && x.A.u), nb = [T.a, T.b].find(x => x && x.A.nombres), bu = B && B.u, tb = B ? u * (i.bo.v == null ? 1 : i.bo.v) : 0, fb = B ? (i.bo.f == null ? 50 : i.bo.f) / 50 : 0; let U = null;
    if (i.g === "texte" && (un.length || bu || nb || E.esp)) {
      U = { texte: nb ? nombres(i.texte || "", nb.p) : null, esp: E.esp || 0 }; const x0 = un.find(x => x.A.curseur); if (un.some(x => x.A.par === "lettre" && x.A === ANIMS.trace)) U.trace = 1;
      if (un.length || bu) { let M = null; U.u = (a, n) => { const e = { dx: 0, dy: 0, k: 1, a: 0, op: 1 }; M = M || mise(i, R, L, U.texte, U.esp); for (const x of un) { const par = x.A.par, N = par === "lettre" ? M.lettres : par === "mot" ? M.mots : M.l.length; let r = par === "lettre" ? a.i : par === "mot" ? a.m : n; if (x.s < 0) r = N - 1 - r; if (x.A.melange) r = rangs(N)[r]; const z = x.A.et, q = z > 99 ? (x.b * N > r ? 1 : 0) : StudioPassages.allure(x.A.al || (x.s > 0 ? i.in : i.out).al || "vif", borne(x.b * (1 + z) - z * (N > 1 ? r / (N - 1) : 0), 0, 1)), y = x.A.u(q, a.i, N, x.s, u); if (y.car != null) e.car = y.car; if (y.tr != null) e.tr = y.tr; if (y.dx) e.dx += y.dx; if (y.dy) e.dy += y.dy; if (y.a) e.a += y.a; if (y.k != null) e.k *= y.k; if (y.op != null) e.op *= y.op; } if (bu) { const y = B.u(tb, fb, a.i); e.dx += y.dx || 0; e.dy += y.dy || 0; e.a += y.a || 0; if (y.teinte != null) e.teinte = y.teinte; } return e; }; if (x0) { const M1 = mise(i, R, L); U.curseur = Math.ceil(x0.b * M1.lettres - .001); U.clin = 1; } }
    } else if (i.g === "texte" && i.in && i.in.t === "machine" && u - (i.in.d || .6) < 1.6) { const M1 = mise(i, R, L); U = { curseur: M1.lettres, clin: Math.floor((u - (i.in.d || .6)) / .4) % 2 }; }      // le curseur clignote encore un instant
    const cle = JSON.stringify([i, L, H, version, U ? [U.texte, U.esp, U.curseur, U.clin, U.u ? (bu && B.pas && !un.length ? Math.floor(tb * B.pas) : u.toFixed(3)) : 0] : 0], (k, v) => ["x", "y", "a", "op", "de", "d", "in", "out", "bo", "m", "id", "off"].includes(k) && !(k === "a" && typeof v === "object") ? undefined : v);
    let o = G.t.get(i.id); if (o && o.cle === cle) { o.n = ++G.n; return o; } const d = i.g === "forme" ? forme(i, R, L, max) : ecrit(i, R, L, U, max), f = { cle, mx: d.mx, my: d.my, k: d.k, l: d.l, h: d.h, t0: d.t0, M: d.M, n: ++G.n };
    if (o && o.i.l === d.c.width && o.i.h === d.c.height) { m.change(o.i, d.c); f.i = o.i; } else { if (o) m.oublie(o.i); f.i = m.image(d.c, d.c.width, d.c.height, { video: 1 }); } G.t.set(i.id, f); while (G.t.size > 40) { let v = null; for (const [k, y] of G.t) if (!v || y.n < v[1].n) v = [k, y]; m.oublie(v[1].i); G.t.delete(v[0]); } return f;
  }
  const RANGS = new Map(), rangs = n => { let r = RANGS.get(n); if (!r) { const o = Array.from({ length: n }, (_, j) => j).sort((a, b) => alea(a + 5) - alea(b + 5)); r = new Array(n); o.forEach((v, j) => { r[v] = j; }); RANGS.set(n, r); } return r; };
  function tailleImage(i, L, img) {   // une image posée : sa largeur, et la hauteur qui va avec
    const c = StudioGeo.complet(i.r && i.r.cadre), [l0, h0] = StudioGeo.taille(img.l, img.h, c), D = i.r && i.r.bord ? { l: 0, h: 0 } : null, l = Math.max(2, val(i, "l") * L); return { l, h: l * h0 / l0, l0, h0, D };
  }
  function un(m, film, i, u, img, L, H, o) {
    const R = Math.min(L, H), E = neutre(), T = temps(i, u), B = i.bo && BOUCLES[i.bo.t], tb = B ? (B.long ? borne(u / i.d, 0, 1) : u * (i.bo.v == null ? 1 : i.bo.v)) : 0, fb = B ? (i.bo.f == null ? 50 : i.bo.f) / 50 : 0;
    let Q = null, mx, my, k = 1, l, h, libre = null, t0; const pre = [T.a, T.b].filter(x => x && x.A.e && x.A === ANIMS.resserre); for (const x of pre) E.esp += x.A.e(x.p, x.s).esp;
    if (i.g === "image" || i.g === "video") {
      if (!img) return film; const t = tailleImage(i, L, img), b = i.r && i.r.bord, D = m.dims(t.l0, t.h0, b || null), q = t.l / t.l0, z = Math.min(1, (o && o.max || 4096) / Math.max(D.l * q, D.h * q)), L2 = Math.max(1, Math.round(D.l * q * z)), H2 = Math.max(1, Math.round(D.h * q * z)); libre = Q = m.cible(L2, H2); m.rendre(img, i.r || {}, { l: Math.max(1, Math.round(t.l * z)), vers: Q, t: u }); k = z; mx = Q.l / 2; my = Q.h / 2; l = Q.l / z; h = Q.h / z; t0 = l;
    } else { const t = objet(m, i, L, H, u, E, o && o.max); Q = t.i; mx = t.mx; my = t.my; k = t.k; l = t.l; h = t.h; t0 = t.t0; }
    const x0 = val(i, "x") * L, y0 = val(i, "y") * H, dl = (i.g === "texte" && Math.abs(val(i, "arc")) < 1 ? t0 : l) / 2, K = { g: (x0 + dl + R * .06) / R, d: (L - x0 + dl + R * .06) / R, h: (y0 + h / 2 + R * .06) / R, b: (H - y0 + h / 2 + R * .06) / R };      // de quoi sortir tout à fait de l'écran, de chaque côté
    for (const x of [T.a, T.b]) if (x && x.A.e) { const y = x.A.e(x.p, x.s, K); delete y.esp; ajoute(E, y); } if (B && B.e) ajoute(E, B.e(tb, fb, K)); const op = val(i, "op") / 100 * E.op; if (!(op > .002) || !(E.k > .001)) { m.rends(libre); return film; }
    let fl = null; if (E.fl > 0 && E.fl * R * k > .3) { fl = m.flou(Q, E.fl * R * k); } const w = Q.l / k, e = Q.h / k, t = rad(val(i, "a") + E.a), co = Math.cos(t) * E.k, si = Math.sin(t) * E.k, D = 2.2 * Math.max(l, h * 2, R * .5), cx = Math.cos(rad(E.rx)), sx = Math.sin(rad(E.rx)), cy = Math.cos(rad(E.ry)), sy = Math.sin(rad(E.ry));
    const M = fois([1 / L, 0, (x0 + E.dx * R) / L, 0, 1 / H, (y0 + E.dy * R) / H, 0, 0, 1], [co, -si, 0, si, co, 0, 0, 0, 1], [1, 0, 0, 0, cx, 0, 0, sx / D, 1], [cy, 0, 0, 0, 1, 0, sy / D, 0, 1], [w, 0, -mx / k, 0, e, -my / k, 0, 0, 1]), S = m.cible(L, H), tw = Math.max(1, i.g === "texte" && !i.fond ? t0 : l + (i.fond ? val(i, "fondm") / 50 * val(i, "taille") / 100 * R : 0));
    const fen = [(mx / k - tw / 2) / w, (my / k - h / 2) / e, tw / w, h / e]; if (i.g === "texte" && val(i, "al") !== "c" && i.fond !== "bande") { const d = (l - t0) / 2 * (val(i, "al") === "g" ? -1 : 1); fen[0] += d / w; }
    m.passe("calque", S, { T: film, Q: fl || Q, inv: inverse(M), op, mel: Math.max(0, StudioEffets.MELANGES.findIndex(c => c[0] === (i.m || ""))), gl: E.gl, pix: E.pix * R * k, ban: E.ban, enc: E.enc, tps: u, dv: E.dv || [0, 0, 0], dimq: [Q.l, Q.h], gx: [E.gx, E.gy], fen }, CALQUE);
    m.rends(fl); m.rends(libre); return S;
  }
  function pose(m, film, s, L, H, o) {
    o = o || {}; const P = s.pl.P, e = o.essai && o.essai.t; let c = film; let l = (P.t || []).filter(i => !i.off).map(i => e && e.id === i.id ? e : i); if (e && !l.includes(e)) l.push(e); if (o.der != null) l = l.filter(i => !!i.der === !!o.der);      // der : ceux qui passent derrière le sujet se dessinent à part (voir studio-film.js)
   
    for (const i of l) { const force = e === i && o.essai.u != null; if (!force && (s.t < i.de - 1e-6 || s.t >= i.de + i.d - 1e-6)) continue; const x = (s.sur || []).find(y => y.x.c.id === i.id), n = un(m, c, i, force ? o.essai.u : Math.max(0, s.t - i.de), x && x.img, L, H, o); if (n !== c) { if (c !== film) m.rends(c); c = n; } } return c;
  }
  function boite(i, L, H, img) {      // sans les marges de l'ombre ou du halo
    const R = Math.min(L, H), x = val(i, "x") * L, y = val(i, "y") * H, a = val(i, "a"); if (i.g === "texte") { const M = mise(i, R, L), c = arcDe(i, M); return c ? { x, y, l: c.x1 - c.x0, h: c.y1 - c.y0, a, t0: M.x1 - M.x0 } : { x, y, l: M.larg, h: M.h, a, t0: M.x1 - M.x0 }; }
    if (i.g === "forme") { const l = val(i, "l") * L; return { x, y, l, h: l / (i.ra || (FORMES[i.f] || FORMES.bloc)[1]), a }; } if (!img) return { x, y, l: val(i, "l") * L, h: val(i, "l") * L * .5625, a }; const t = tailleImage(i, L, img); return { x, y, l: t.l, h: t.h, a };
  }
  const r4 = x => Math.round(x * 1e4) / 1e4;
  function tire(b, i, o, L) {         // o : ce que dit la souris (voir studio-vue.js), en parts du film ou de la photo ; rend le nom du geste
    const l0 = val(b, "l"); if (o.x != null) i.x = r4(o.x); if (o.y != null) i.y = r4(o.y); if (o.a != null) { if (o.a) i.a = o.a; else delete i.a; } if (o.k != null) { i.l = r4(borne(l0 * o.k, .01, 8)); if (b.g === "texte") i.taille = Math.round(borne(val(b, "taille") * o.k, .8, 120) * 100) / 100; }
    if (o.l != null) { i.l = r4(o.l); if (b.g === "forme") i.ra = r4(o.l / l0 * (b.ra || (FORMES[b.f] || FORMES.bloc)[1])); } if (o.h != null && b.g === "forme") i.ra = r4(l0 * L / Math.max(2, o.h)); return o.a != null ? "Tourner" : o.k != null || o.l != null || o.h != null ? "Agrandir" : "Déplacer";
  }
  function colle(i, x, y, L, H, img) {
    if (i.g === "texte") i.al = x < .3 ? "g" : x > .7 ? "d" : "c"; const b = boite(i, L, H, img), l = b.l / L / 2, h = b.h / H / 2, mg = .05, mh = .05 * Math.max(1, Math.min(2, L / H)); i.x = r4(x < .3 ? Math.min(.5, mg + l) : x > .7 ? Math.max(.5, 1 - mg - l) : .5); i.y = r4(y < .3 ? Math.min(.5, mh + h) : y > .7 ? Math.max(.5, 1 - mh - h) : .5);
  }
  function vignette(m, c, i, forme_) {
    const peint = () => { if (!c.isConnected || m.perdu) return; const L = 320, H = forme_ ? 320 : 180, f = m.cible(L, H); m.passe("fondtuile", f, {}, `void main(){ sort = vec4(mix(vec3(.17, .14, .27), vec3(.075, .065, .12), length(uv - vec2(.3, .2))), 1.); }`); const de = i.in ? i.in.d || .6 : 0, s = pose(m, f, { pl: { P: { t: [] } }, t: 0, sur: [] }, L, H, { essai: { t: i, u: Math.min((i.d || 4) - .01, de + .4) } }), T = m.toile; if (T.width !== L || T.height !== H) { T.width = L; T.height = H; } m.passe("copie", null, { T: s }); c.width = L; c.height = H; c.getContext("2d").drawImage(T, 0, 0); if (s !== f) m.rends(s); m.rends(f); };
    peint(); if (i.g === "texte") polices([i]).then(peint, () => {});
  }
  const oublie = m => { const s = SALLES.get(m); if (s) { s.t.forEach(o => m.oublie(o.i)); s.t.clear(); } };
  const attendues = new Map();
  async function polices(l, surArrivee) {   // les polices des textes de cette liste ; rend vrai si l'une d'elles vient d'arriver
    if (typeof Polices === "undefined") return false; let neuve = false;
    await Promise.all(l.filter(i => i.g === "texte").flatMap(i => styles(i, 1000).slice(0, i.suite ? 2 : 1).map(async s => { const t = [...new Set(s.maj ? (i.texte || "").toLocaleUpperCase("fr") + (i.texte || "") : i.texte || "")].join("") || "A", c = [s.police, s.poids, !!s.ital, t].join("|"); if (attendues.has(c)) return attendues.get(c); const p = Polices.montre(s.police, `${s.ital ? "italic " : ""}${s.poids}`, t).then(() => { neuve = true; }, () => {}); attendues.set(c, p); await p; })));
    if (neuve) { version++; if (surArrivee) surArrivee(); } return neuve;
  }

  /* ---------- des textes tout faits ---------- */
  const A = (t, d, al) => Object.assign({ t, d: d || .6 }, al ? { al } : null);
  const MODELES = [
    ["titre", "Grand titre", "titres", { texte: "Grand titre", taille: 15, in: A("lmonte", .9), out: A("fondu", .5) }],
    ["cinema", "Cinéma", "titres", { texte: "UN FILM DE CIRQUE", police: "Cormorant Garamond", poids: 500, taille: 7, esp: 34, in: A("resserre", 2, "vif"), out: A("fondu", .8) }],
    ["affiche", "Affiche", "titres", { texte: "Ce soir", police: "Anton", poids: 400, maj: 1, taille: 24, interl: 100, in: A("pose", .45), out: A("grandit", .3) }],
    ["tordu", "Bande tordue", "titres", { texte: "Compagnie Origami", police: "Barlow Condensed", poids: 800, maj: 1, taille: 11, fond: "tordu", fondc: "#9781ff", coul: "#0b0a10", pli: 45, a: -3, in: A("devoile", .6), out: A("devoile", .4) }],
    ["main", "À la main", "titres", { texte: "il était une fois", police: "Amatic SC", poids: 700, taille: 17, in: A("lettres", 1.2), bo: { t: "main", f: 40 }, out: A("fondu", .5) }],
    ["double", "Titre et date", "titres", { texte: "Le grand saut\n14 mars, 20 h", taille: 14, interl: 105, suite: { k: 42, police: "Barlow", poids: 500, coul: "#c9bfff", esp: 6 }, in: A("mmonte", .9), out: A("fondu", .5) }],
    ["neon", "Néon", "titres", { texte: "Cabaret", police: "Pacifico", poids: 400, taille: 15, coul: "#fff4fb", halo: 85, haloc: "#ff3fa4", in: A("neon", 1), bo: { t: "fatigue", f: 40 }, out: A("fondu", .3) }],
    ["retro", "Ombre dure", "titres", { texte: "Roulez !", police: "Shrikhand", poids: 400, taille: 17, coul: "#ffd23f", omb: 100, ombf: 0, ombd: 22, ombc: "#d8315b", in: A("ressort", 1), out: A("grandit", .3) }],
    ["creux", "Contour", "titres", { texte: "VERTIGE", police: "Archivo Black", poids: 400, taille: 18, creux: 1, cont: 12, in: A("trace", 1.6), out: A("fondu", .5) }],
    ["degrade", "Dégradé", "titres", { texte: "Lumière", police: "Syne", poids: 800, taille: 17, deg: { c: ["#9781ff", "#ff7ac6", "#ffd27a"], a: 20 }, in: A("devoile", .9), out: A("fondu", .5) }],
    ["glitch", "Glitch", "titres", { texte: "ERREUR 404", police: "Space Mono", poids: 700, taille: 13, in: A("glitch", .6), bo: { t: "glitch", f: 60 }, out: A("glitch", .4) }],
    ["tombe", "Lettres qui tombent", "titres", { texte: "Patatras", police: "Bangers", poids: 400, taille: 19, coul: "#ffffff", cont: 16, in: A("lchute", 1.4), out: A("bordb", .4) }],
    ["bas", "Nom et rôle", "infos", { texte: "Prénom Nom\nvoltige, portés", taille: 6.5, x: .32, y: .82, l: .5, al: "g", interl: 112, police: "Barlow", poids: 700, suite: { k: 62, poids: 400, coul: "#c9bfff" }, fond: "barre", fondc: "#9781ff", in: A("lignes", .6), out: A("fondu", .4) }],
    ["bandeau", "Bandeau", "infos", { texte: "Prochaine date : le 14 mars à Genève", taille: 5.5, y: .9, l: .96, police: "Barlow", poids: 600, fond: "bande", fondc: "#281467", fondm: 50, in: A("bordb", .5), out: A("bordb", .4) }],
    ["legende", "Légende", "infos", { texte: "Une phrase qui raconte ce qu'on voit", taille: 5, y: .88, police: "Barlow", poids: 500, fond: "lignes", fondo: 72, fondr: 25, fondm: 35, in: A("fondu", .25), out: A("fondu", .25) }],
    ["surligne", "Surligné", "infos", { texte: "Le mot important", police: "Barlow", poids: 800, taille: 9, coul: "#0b0a10", fond: "lignes", fondc: "#ffe14d", in: A("devoile", .6), out: A("fondu", .3) }],
    ["souligne", "Souligné", "infos", { texte: "à retenir", police: "Playfair Display", poids: 700, ital: 1, taille: 12, fond: "trait", fondc: "#9781ff", in: A("devoile", .7), out: A("fondu", .3) }],
    ["lieu", "Lieu et date", "infos", { texte: "Genève, le 2 janvier", police: "Special Elite", poids: 400, taille: 6, x: .3, y: .12, l: .5, al: "g", in: A("machine", 1.4), out: A("fondu", .4) }],
    ["chiffre", "Un chiffre", "infos", { texte: "1 250\nspectateurs", police: "Barlow Condensed", poids: 800, taille: 24, interl: 92, suite: { k: 30, poids: 500, esp: 10 }, in: A("compteur", 1.6), out: A("fondu", .4) }],
    ["citation", "Citation", "infos", { texte: "« On ne tombe jamais, on atterrit ailleurs. »", police: "Playfair Display", poids: 500, ital: 1, taille: 8, l: .7, interl: 122, in: A("mots", 1.6), out: A("fondu", .6) }],
    ["bulle", "Une étiquette", "infos", { texte: "Nouveau", police: "Poppins", poids: 700, taille: 6, fond: "bloc", fondr: 100, fondc: "#ff5a7a", fondm: 55, a: -6, in: A("ressort", .9), bo: { t: "flotte" }, out: A("grandit", .3) }],
    ["filigrane", "Signature, filigrane", "infos", { texte: "© Votre nom", police: "Barlow", poids: 600, taille: 4, x: .76, y: .94, l: .4, al: "d", op: 60, omb: 35, ombf: 40, ombd: 10 }],
    ["generique", "Générique de fin", "infos", { texte: "Avec\nPrénom Nom\nPrénom Nom\n\nMise en scène\nPrénom Nom\n\nMerci", police: "Barlow", poids: 500, taille: 6, interl: 150, bo: { t: "generique" }, dur: 9 }],
    ["defile", "Texte qui défile", "infos", { texte: "Spectacle, stages, ateliers pour enfants et adultes, tout l'été", police: "Barlow Condensed", poids: 700, maj: 1, taille: 8, l: 4, d1: 1, y: .9, bo: { t: "bandeau" }, dur: 9 }],
  ];
  const FAM_MODELES = [["titres", "Titres"], ["infos", "Informations"]];
  let compte = 0; const idNeuf = () => "o" + Date.now().toString(36) + (compte++).toString(36);
  function neuf(nom, de, d) { const x = MODELES.find(q => q[0] === nom) || MODELES[0], o = JSON.parse(JSON.stringify(x[3])), dur = o.dur; delete o.dur; return Object.assign({ id: idNeuf(), g: "texte", de: de || 0, d: d || dur || 4, mod: x[0] }, o); }
  const formeNeuve = (f, de, d) => ({ id: idNeuf(), g: "forme", f, de: de || 0, d: d || 4, l: f === "trait" || f === "pinceau" ? .5 : .24, coul: "#9781ff", in: A("grandit", .4), out: A("fondu", .3) });
  return { pose, boite, tire, colle, vignette, mise, neuf, formeNeuve, polices, oublie, val, temps, idNeuf, DEPART, ANIMS, FAM_ANIMS, BOUCLES, FORMES, MODELES, FAM_MODELES };
})();
