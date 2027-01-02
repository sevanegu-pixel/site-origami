/* Origami Atelier : un modèle reste lisible quelles que soient les couleurs du site. Les modèles sont dessinés avec un violet profond, une lavande
   et un rose, qui deviennent les couleurs 4, 3 et 5 du thème (accentsTheme, theme.js). Quand le thème en fait tout autre chose (une couleur 4 très
   claire, un accent noir), un texte blanc pensé pour le violet ne se lit plus : au moment de poser, ce qui se lisait dans le dessin d'origine et ne
   se lit plus ici passe à l'encre ou au blanc, selon ce qu'il y a dessous. Le reste ne change pas, et un texte posé sur une photo non plus.
     Lisible.section(f)            une section décrite par fait() (modeles.js, sections.js) ; rend une copie à poser
     Lisible.place(f)              la même, chaque chose à sa place dans la police du site (à faire avant Lisible.section)
     Lisible.replace(f, faits, s)  la même, une fois les polices du modèle arrivées (ou replace([[f, faits, s], …]), pour une page entière)
     Lisible.objet(type, data, c, s)   un objet déjà dans la page (s, son repère) : ses données et son allure, corrigées sur place
     Lisible.ici(s)                un objet qu'on vient de poser tout seul (un bouton, un menu), là où il tombe ; sous(s) dit ce qu'il y a dessous, à donner à section() pour un groupe d'objets
   Un élément peut dire lui-même ce qui doit se lire : ELEMENTS.<type>.lisible(d, c, L), où L.corrige(o, clé, fond, min) fait le travail. */
"use strict";
/* Le nom du site, s'il est connu : celui de « Réglages du site », sinon celui que sait la fabrication, sinon celui du dossier (l'appli Mac). Vide : les modèles disent « Nom du site »
   (MODELES_NEUTRES : les outils qui font leurs images le veulent toujours ainsi). */
const nomDuSite = () => window.MODELES_NEUTRES ? "" : reglagesSite().nom || (site && fabriqueSite().nom) || ((window.ATELIER_MAC || {}).site || {}).nom || "";
const Lisible = (() => {
  const ENCRE = "#0b0a10", CLAIR = "#ffffff", rvb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  /* Une couleur d'un modèle, en [r, v, b, opacité] : telle qu'elle est dessinée (pur), ou telle que le thème la rend. */
  function lit(v, pur) {
    if (Array.isArray(v)) return v; v = String(v || ""); let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(v);
    const th = id => { const x = themeSite() && couleursTheme().find(y => y.id === id); return x && HEX.test(x.v || "") ? x.v.slice(0, 7) : null; };
    if (m) { const id = !pur && ACCENTS[v.slice(0, 7).toLowerCase()]; return rvb((id && th(id)) || v).concat(m[2] ? parseInt(m[2], 16) / 255 : 1); }
    m = LIEE.exec(v); if (!m) return null;
    return rvb(pur ? COULEURS_NEUTRES[m[1]] || m[2] : th(m[1]) || m[2]).concat(m[3] ? m[3] / 100 : 1);
  }
  const sur = (c, f) => !c || !f ? null : [0, 1, 2].map(i => c[i] * c[3] + f[i] * (1 - c[3])).concat(1), mele = (a, b, t) => a && b ? a.map((v, i) => v + (b[i] - v) * t) : a || b;
  const lum = c => c.slice(0, 3).reduce((s, v, i) => { v /= 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0);
  const rapport = (a, b) => { const x = lum(a) + .05, y = lum(b) + .05; return x > y ? x / y : y / x; };
  const encre = f => rapport(rvb(ENCRE), f) >= rapport(rvb(CLAIR), f) ? ENCRE : CLAIR;
  const dessous = (v, f) => { if (v === "transparent") return f; const a = lit(v, true), b = lit(v); return f ? { pur: sur(a, f.pur), vrai: sur(b, f.vrai) } : a && b && a[3] > .85 && b[3] > .85 ? { pur: a, vrai: b } : null; };      // un fond posé sur un autre ; un fond : { pur, vrai } ; rien dessous de connu (une photo) : seul un aplat compte
  /* Ce qui se lisait dans le dessin et ne se lit plus : vrai s'il faut changer. */
  const neutre = c => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 24;      // de l'encre ou du blanc : rien à perdre à passer de l'un à l'autre, on est donc plus exigeant
  function perdu(v, f, min) { if (!f || !f.pur || !f.vrai) return false; const a = lit(v, true), b = lit(v); if (!a || !b || b[3] < .3) return false; const r = rapport(sur(b, f.vrai), f.vrai), m = min || 3; return r < (m >= 3 && neutre(b) ? Math.max(m, 4) : m) && r < rapport(sur(a, f.pur), f.pur) * .8; }
  function corrige(o, k, f, min, choix) {        // choix : d'autres couleurs à essayer d'abord (un accent reste une couleur, s'il y en a une qui se lit)
    if (!o || !perdu(o[k], f, min)) return false; const a = (lit(o[k]) || [])[3];
    const v = (choix || []).find(c => rapport(lit(c), f.vrai) >= (min || 3)) || encre(f.vrai); o[k] = a < 1 ? avecAlpha(v, Math.round(a * 100)) : v; return true;
  }
  const page = () => { const c = themeSite() && couleursTheme().find(x => x.id === "c1"), b = doc && win.getComputedStyle(doc.body).backgroundColor, h = (b && !/rgba\(.*, 0\)|transparent/.test(b) && hexRgb(b)) || (c && c.v) || ENCRE; return { pur: lit(COULEURS_NEUTRES.c1, true), vrai: lit(h.slice(0, 7), true) }; };
  const GRISE = { pur: [96, 96, 96, 1], vrai: [96, 96, 96, 1] };      // une photo, vue de loin
  function fondDe(c, f, t, u, k) {    // le fond d'une section, d'une forme, d'une boîte, posé sur f ; t, u : où l'on regarde, de haut en bas et de gauche à droite (0 à 1) ; k : sa largeur pour une hauteur de 1. null : une photo, on ne sait pas
    if (!c) return f; const M = Array.isArray(c.tex) && c.tex.find(x => x && x.cf && (lit(x.cf) || [])[3] > .85); if (M) return dessous(M.cf, f);      // un motif a sa couleur de fond
    if (c.bgi) { const v = typeof c.voile === "string" && lit(c.voile); return v && v[3] >= .6 ? dessous(c.voile, GRISE) : null; }      // sous un voile épais, c'est lui qui compte
    if (c.deg && c.deg.c1) {
      const l = arretsDeg(c.deg), a = (+c.deg.a || 0) * Math.PI / 180, x = Math.sin(a) * (k || 1), y = -Math.cos(a), s = c.deg.t ? 50 : 50 + 100 * (((u == null ? .5 : u) - .5) * x + (t - .5) * y) / (Math.abs(x) + Math.abs(y));
      const i = l.findIndex(z => +z[1] > s), n = i < 0 ? l.length - 1 : i, g = l[Math.max(0, n - 1)], d = l[n];      // entre les deux couleurs qui entourent ce point
      return i <= 0 ? dessous(d[0], f) : mixte(g[0], d[0], f, (s - g[1]) / Math.max(.01, d[1] - g[1]));
    }
    return c.bg && lit(c.bg) ? dessous(c.bg, f) : f;
  }
  const mixte = (c1, c2, f, t) => { const a = dessous(c1, f), b = dessous(c2, f); return a && b ? { pur: mele(a.pur, b.pur, t), vrai: mele(a.vrai, b.vrai, t) } : a || b; };
  const voile = (f, g, op) => op == null || op === "" || op >= 1 || !f || !g ? g : { pur: mele(f.pur, g.pur, +op), vrai: mele(f.vrai, g.vrai, +op) };      // une forme à demi transparente laisse voir ce qu'il y a dessous
  const sousForme = (p, f, t) => { const a = voile(f, fondDe(p.c0, f, t), p.c0.op), b = voile(f, fondDe(p.c, f, t), p.c.op); return a && b && { pur: a.pur, vrai: b.vrai }; };      // c0 : la forme telle qu'elle est dessinée
  const PHOTOS = /^(image|film|galerie|diaporama)$/;
  const cadre = (p, L, H) => { const w = +p.w || 0, x = (p.acc === "c" ? L / 2 : p.acc === "d" ? L : 0) + (+p.x || 0), y = (p.accy === "m" ? H / 2 : p.accy === "b" ? H : 0) + (+p.y || 0), b = y + (+p.h || 0); return p.acc === "e" ? [0, y, L, b] : [x, y, x + w, b]; };
  const couleurStyle = id => { const s = stylesTheme().find(x => x.id === id); return (s && s.color) || "var(--mep-c2,#ffffff)"; };

  /* Les couleurs d'écriture que les éléments rangent dans leurs données : [écriture, fond, écriture d'office, fond d'office]. */
  const PAIRES = { formulaire: [["bc", "bf", ENCRE, "#9781ff"], ["cc", "cf", ENCRE, CLAIR]], onglets: [["tc", "tf"], ["ac", "af"], ["cc", "cf"]], accordeon: [["tc", "tf"], ["sc", "tf"], ["cc", "cf"]], tableau: [["tc", "tf"]], rebours: [["cc", "cf"], ["lc", "cf"]], son: [["tc", ""]],
    reseaux: [["couleur", "fond"]], partage: [["couleur", "fond"]], blocs: [["couleur", "fond"], ["tc", "fond"], ["bco", "bf", ENCRE, "#9781ff"]] };
  const BOUTONS = { film: [["pc", "pf"]], galerie: [["fc", "ff"], ["lc", "lf"]], "cp-avantapres": [["ec", "ef"]] };      // le triangle d'une vidéo, les flèches et les légendes d'une galerie, les mots d'un avant / après, quand le modèle dit leurs deux couleurs
  /* Un menu : ses liens au repos, au survol et de la page en cours, ses sous-menus, son ☰, ses boutons et son volet ont chacun leur fond. */
  function menu(d, c, f, tel) {                 // tel : ce qu'il y a dessous au téléphone, où le menu devient un ☰
    const P = page(), F = f || P, sur1 = (v, g) => v ? dessous(v, g) : g, T = (k, g, dit, choix) => { const o = { t: d[k] || dit }; if (o.t && corrige(o, "t", g, 3, choix)) d[k] = o.t; };
    const repos = sur1(d.lf, F), mots = d.c || c.color || couleurStyle(c.st || "t5"), plein = /^(monte|glisse|pastille)$/.test(d.ef) && (d.ec || LAVANDE), vus = f || d.lf;
    if (!d.pr || !(d.items || []).some(x => x && x.img)) {        // en images, les mots sont sur les photos
      if (d.c || d.lf) { if (vus) T("c", repos, mots); } else if (f) { const v = { c: mots }; if (corrige(v, "c", f, 3)) c.color = v.c; }
      const lien = d.c || c.color || mots; [["cs", d.fs], ["ca", d.fa]].forEach(([k, b]) => { if (vus || b || plein) T(k, plein ? sur1(plein, repos) : b ? sur1(b, F) : repos, plein ? ENCRE : lien); });
      if (d.pr === "cartes" && d.lf && (d.items || []).some(x => x && x.ic)) T("icc", repos, CLAIR);      // les symboles d'une tuile sont blancs d'office
      if (vus && d.ec && !plein && (MN_EFFETS[d.ef] || [])[1] === "Traits") corrige(d, "ec", repos, 1.5, [ROSE, VIOLET, LAVANDE]);
    }
    if (d.sf || d.sc) T("sc", sur1(d.sf || ENCRE, P), CLAIR);
    if (d.burger) { if (tel || d.bf) T("bc", sur1(d.bf, tel || P), c.color || couleurStyle(c.st || "t5")); const g = sur1(d.vf || ENCRE, P); T("vc", g, CLAIR); T("va", g, null, [ROSE, LAVANDE, VIOLET]); }
    if (d.lkf || d.lkc || (d.items || []).some(x => x && x.bt)) T("lkc", sur1(d.lkf || LAVANDE, F), ENCRE); if (d.lkfs || d.lkcs) T("lkcs", sur1(d.lkfs || d.lkf || LAVANDE, F), d.lkc || ENCRE);
  }
  function unObjet(type, data, c, f, tel) {     // f : ce qu'il y a dessous ; tel : au téléphone
    const E = ELEMENTS[type]; if (E && E.lisible) { E.lisible(data, c, { f, page: page(), corrige, perdu, encre, lit, dessous, rapport }); return; }
    if (c.mel === "difference") return;          // ses lettres prennent d'elles-mêmes le contraire de ce qu'il y a dessous
    if (type === "menu") { const g = fondDe(c, f, .5); menu(data, c, g, tel === undefined ? g : fondDe(c, tel, .5)); return; }
    (BOUTONS[type] || []).forEach(([t, b]) => { if (data[t] && data[b]) corrige(data, t, dessous(data[b], f || page()), 3); });
    if (!f) { if (c.bg) corrige(c, "color", dessous(c.bg, page()), 3); return; }
    if (type === "ligne" || type === "separateur") { corrige(data, "couleur", f, 1.5); return; }
    const portee = c.omb && !c.omb.int && (lit(c.omb.c || "#00000066") || [])[3] >= .2;      // une feuille claire sur un fond clair se voit à son ombre : elle garde sa couleur
    if (type === "forme" && c.bg && !(c.op < .5) && !c.mel && !portee) corrige(c, "bg", f, 1.35, [ROSE, VIOLET, LAVANDE].filter(v => rapport(lit(v), f.vrai) > 1.8));      // un signe ou un panneau qui se fondrait dans ce qu'il y a dessous
    if (/^(forme|image|film|galerie|boite)$/.test(type)) { if (c.bd) corrige(c.bd, "c", f, 1.5); return; }
    (PAIRES[type] || []).forEach(([t, b, t0, b0]) => {
      const g = dessous(data[b] || b0 || "#ffffff00", type === "formulaire" || !data.fond || b === "fond" ? f : dessous(data.fond, f)), o = { t: data[t] || t0 || c.color || couleurStyle("t5") };
      if (corrige(o, "t", g, 3)) data[t] = o.t;
    });
    const seul = c.bg && lit(c.bg) && lit(c.bg)[3] > .5, survol = g => { const v = c.sv, o = { t: v && (v.color || (v.bg && c.color)) }; if (o.t && corrige(o, "t", v.bg ? dessous(v.bg, f) : g, 3)) v.color = o.t; };      // au passage de la souris aussi
    if (seul) { if (type === "bouton") corrige(c, "bg", f, 1.4); corrige(c, "color", dessous(c.bg, f), 3); if (type === "bouton" && rapport(lit(c.color || CLAIR), lit(c.bg)) < 2.5) c.color = encre(lit(c.bg)); survol(dessous(c.bg, f)); return; }
    if (c.contour) corrige(c.contour, "c", f, 2); const propre = fondDe(c, f, .5); if (propre !== f) { corrige(c, "color", propre, 3); survol(propre); return; }      // un dégradé, un motif
    if (c.color) corrige(c, "color", f, 3); else if (type === "texte" || type === "bouton") { const v = { c: couleurStyle(c.st) }; if (corrige(v, "c", f, 3)) c.color = v.c; }
    if (c.bd) corrige(c.bd, "c", f, 1.5); survol(f);
  }
  /* Une forme n'est sous un texte que là où elle est pleine : un cadre, un anneau, une étoile laissent voir le fond. On regarde cinq points le long de sa première ligne. */
  const TOILE = document.createElement("canvas").getContext("2d");
  function couvre(g, z, q, y) {          // g : la place de la forme ; z, q : son cadre et celui de ce qu'on pose dessus
    const l = z[2] - z[0], h = z[3] - z[1], x = (q[0] + q[2]) / 2; if (y < z[1] || y > z[3] || (g && (l < 12 || h < 12))) return false;      // un trait, une aiguille : rien ne s'y lit
    const d = g && g.forme && l > 0 && h > 0 ? cheminDecoupe(g, l, h) : ""; if (!d) return x >= z[0] && x <= z[2];
    const C = new Path2D(d); return [.1, .3, .5, .7, .9].filter(k => TOILE.isPointInPath(C, (q[0] + (q[2] - q[0]) * k - z[0]) / l * 100, (y - z[1]) / h * 100, "evenodd")).length > 2;
  }
  function section(f, sol0) {            // sol0 : ce qu'il y a dessous, si on le sait mieux (un groupe d'objets posé dans une section)
    if (!f || !f.objets || !themeSite()) return f;
    const r = Object.assign({}, f, { c: copie(f.c || {}), objets: f.objets.map(copie) }), fen = f.sorte === "fenetre" && (f.fen || {}), H = f.h || 600, HM = f.hm || H, poses = [];
    const L = f.sorte !== "section" && f.w || 1280, LM = f.sorte !== "section" && (f.wm || f.sorte === "objets" && f.w) || 390, P0 = sol0 !== undefined ? sol0 : fen && !fen.libre ? dessous(fen.fond || FEN_VOILE, page()) : page();      // sous une fenêtre, il y a son voile
    const sol = (q, H, k) => {         // ce qu'il y a sous une place ; k : "q" à l'ordinateur, "m" au téléphone
      const y = Math.min(H, q[1] + Math.min(20, ((q[3] - q[1]) || 40) / 2)); const l = k === "q" ? L : LM; let g = fondDe(r.c, P0, Math.max(0, Math.min(1, y / H)), Math.max(0, Math.min(1, (q[0] + q[2]) / 2 / l)), l / H);
      poses.forEach(p => { const z = p[k]; if (couvre(p[k + "g"], z, q, y) && !(p.bas && y < z[3] - p.bas * (z[3] - z[1]))) g = p.photo ? null : sousForme(p, g, (y - z[1]) / Math.max(1, z[3] - z[1])); }); return g;
    };
    r.objets.forEach(o => {
      const [type, data, d, tel] = o, c = o[4] = o[4] || {}, q = cadre(d || {}, L, H), m = cadre(tel || d || {}, tel ? LM : L, HM), g = sol(q, H, "q");
      const c0 = copie(c), g0 = g || (c.cb && c.cb.t === "cercle" ? fondDe(r.c, P0, .5) : null); try { unObjet(type, data || {}, c, g0, type === "menu" && tel ? sol(m, HM, "m") : undefined); } catch (e) { console.error(e); }
      if (type === "texte" && g === null && !c.contour && [.1, .3, .5, .7, .9].some(k => { const x = q[0] + (q[2] - q[0]) * k, y = q[1] + 20; return !poses.some(p => p.photo && x >= p.q[0] && x <= p.q[2] && y >= p.q[1] && y <= p.q[3]); }) && perdu(c.color || couleurStyle(c.st), fondDe(r.c, P0, .5), 3)) c.contour = { e: Math.max(1, Math.round((+(d || {}).fs || 20) / 32)), c: ENCRE };      // à cheval sur le bord d'une photo : un contour le montre des deux côtés
      const places = { q, m, qg: d, mg: tel || d }, foule = c.dec && c.dec.t === "public" && (c.dec.cs || [])[1];
      if (PHOTOS.test(type)) poses.push(Object.assign(places, { photo: true })); else if (foule) poses.push(Object.assign(places, { c: { bg: foule }, c0: { bg: foule }, bas: .4 })); else if (/^(forme|boite)$/.test(type) && (c.bg || c.deg) && q[3] > q[1]) poses.push(Object.assign(places, { c, c0 }));
    });
    if (fen && fen.croix !== false) {     // la croix d'une fenêtre, blanche d'office : sur sa pastille, sur la fenêtre, ou sur le voile quand elle en sort
      const t = +fen.xt || 36, x = fen.xp === "g" ? 8 : L - 8 - t, o = { t: fen.xc || CLAIR };
      if (corrige(o, "t", fen.xf ? dessous(fen.xf, P0) : /^(coin|dehors)$/.test(fen.xp) ? P0 : sol([x, 8, x + t, 8 + t], H, "q"), 3)) r.fen = Object.assign({}, fen, { xc: o.t });
    }
    return r;
  }
  /* La place de chaque objet, d'après la police du site, à l'ordinateur et au téléphone. On mesure les textes dans la page elle-même.
     1. Un titre pensé pour deux lignes en prend trois dans une police plus large, et passe sur le texte d'après : sa taille baisse jusqu'à ce qu'il tienne.
     2. Un modèle peut dire ses places les unes d'après les autres, et suit alors la hauteur vraie de chaque texte :
          y: "+24"                    24 px sous l'objet d'avant (les formes et les lignes ne comptent pas)
          y: "+24", sous: "Titre"     24 px sous l'objet de ce nom (ou sous le plus bas de ceux d'une liste)
          y: "+24", dans: "Carte 1"   24 px sous le haut de l'objet de ce nom
          jusqua: "Texte 1", pad: 30  (une forme, une boîte) descend jusqu'à 30 px sous l'objet de ce nom (ou le plus bas d'une liste)
          he: 240                     la hauteur à compter pour un élément qui prend celle de son contenu (un accordéon, un agenda…)
          fb: ["rideau", { n: 5 }]    la forme de la banque (formes-banque.js) qui le découpe, avec ses réglages
        et la section : hb, hbm (ce qui reste sous le plus bas de ses objets, ordinateur et téléphone), h et hm étant alors des hauteurs minimales. */
  const DECOR = /^(forme|ligne|separateur)$/;
  function banc() {                    // de quoi mesurer un texte, hors de vue, avec les règles qu'il aura
    const e = doc.createElement("mep-a"); e.setAttribute("aria-hidden", "true"); doc.body.append(e);
    const met = (k, v) => e.style.setProperty(k, v, "important");
    let st = null; const regles = t => { if (!st) { st = doc.createElement("style"); doc.head.append(st); } st.textContent = t; };
    return { e, regles, marges: p => [["pt", "top"], ["pb", "bottom"], ["pl", "left"], ["pr", "right"]].forEach(([k, v]) => { const x = p[k] != null ? p[k] : p.pad; if (x) met("padding-" + v, x + "px"); }), retire: () => { e.remove(); if (st) st.remove(); }, pose(o, w, lh, S) {
      const c = o[4] || {}; e.style.cssText = ""; Object.entries({ position: "absolute", left: "0", top: "0", right: "auto", bottom: "auto", visibility: "hidden", "pointer-events": "none", "box-sizing": "border-box", margin: "0", padding: "0", height: "auto", transform: "none", width: w + "px",
        "font-family": sainePolice(c.font || S.font) || "inherit", "font-weight": c.gras || S.gras || 400, "font-style": c.ital || S.ital || "normal", "text-transform": c.maj || S.maj || "none", "letter-spacing": (+(c.ls == null ? S.ls : c.ls) || 0) + "px", "line-height": lh,
        "white-space": c.blanc || "normal", "column-count": c.cols || "auto", "column-gap": c.colg != null ? c.colg + "px" : "normal" }).forEach(([k, v]) => met(k, v)); e.innerHTML = `<div>${o[1].html || ""}</div>`; }, taille(t) { met("font-size", t + "px"); return e; } };
  }
  /* La hauteur d'un élément qui prend celle de son contenu (un accordéon, des blocs, des mots soulignés…) : on l'écrit pour de bon dans le banc, avec ses règles. Les images
     n'y sont pas encore et les réglages du téléphone ne s'y voient pas : « he » dit alors la hauteur à compter, que hauteurs.js corrige au premier dessin (data.suit). */
  function haute(B, o, w, lh, S, fs, n) {
    const E = ELEMENTS[o[0]], d = o[1] || {}; if (!E || !E.html) return 0; B.pose([o[0], {}, 0, 0, o[4]], w, lh, S); B.taille(fs);
    try { const g = { x: 0, y: 0, w, fs }, a = { id: "mesure", type: o[0], data: d }; B.e.setAttribute("data-id", a.id); B.regles(cssElements([a])); B.e.innerHTML = E.html(d, a, { d: g, m: g }); return B.e.offsetHeight; } catch (x) { console.error(x); return 0; }
  }
  const styleDe = c => stylesTheme().find(x => x.id === (c || {}).st) || {}, corps = (o, p, n) => { let S = styleDe(o[4]); if (n !== 2 && S.lsm != null) S = Object.assign({}, S, { ls: S.lsm }); return [+p.fs || +S[n === 2 ? "fs" : "fsm"] || +S.fs || 17, +p.lh || +S.lh || 1.3, S]; };
  /* fonts.check() dit « oui » d'une police qui arrive encore : on lit donc l'état de ses dessins, ceux des lettres ordinaires, au style et à la graisse demandés. */
  function arrivee(x) {
    const m = /^(?:(\S+) )?(\S+) 20px (.+)$/.exec(x); if (!m) return true; const n = m[3].split(",")[0].replace(/["']/g, "").trim().toLowerCase(), g = +m[2] || (m[2] === "bold" ? 700 : 400), ecart = f => { const [a, b] = String(f.weight).split(" ").map(v => +v || (v === "bold" ? 700 : 400)), z = b || a; return g < a ? a - g : g > z ? g - z : 0; };
    let l = [...doc.fonts].filter(f => f.family.replace(/["']/g, "").trim().toLowerCase() === n && /(^|[ ,])U\+0+-/i.test(f.unicodeRange)); if (!l.length) return doc.fonts.check(x);
    const s = l.filter(f => (f.style === "normal") === ((m[1] || "normal") === "normal")); l = s.length ? s : l; const e = Math.min(...l.map(ecart)); return l.filter(f => ecart(f) === e).every(f => /^(loaded|error)$/.test(f.status));
  }
  function manque(f) {                 // les polices de ce modèle qui ne sont pas encore arrivées dans la page
    const l = new Set(); (f.objets || []).forEach(o => { if (o[0] === "formulaire") FormuModeles.polices(o[1]).forEach(n => l.add(`400 20px "${n}"`)); if (o[0] !== "texte" && !(o[4] || {}).font) return; const c = o[4] || {}, S = styleDe(c), p = sainePolice(c.font || S.font); if (p) l.add(`${c.ital || S.ital || "normal"} ${c.gras || S.gras || 400} 20px ${p}`); });
    return [...l].filter(x => { try { return !arrivee(x); } catch (e) { return false; } });
  }
  function place(f) {
    if (!f || !f.objets || !doc || !doc.body) return f; const r = Object.assign({}, f, { objets: f.objets.map(copie) }), B = banc(), e = B.e;
    const vrai = esc(nomDuSite()), nommes = new Set();      // 0. « Nom du site » : le sien, s'il est connu
    if (vrai) r.objets.forEach((o, i) => { const d = o[1]; if (d && /Nom du site/.test(d.html || "")) { d.html = d.html.replace(/Nom du site/g, () => vrai); nommes.add(i); if (o[0] === "texte" && o[5] === "Nom du site" && !(o[4] || {}).blanc) o[4] = Object.assign({ equi: "balance" }, o[4]); } });
    try {
      [[2, f.sorte !== "section" && f.w || 1280, "h", "hb"], [3, f.sorte !== "section" && (f.wm || f.sorte === "objets" && f.w) || 390, "hm", "hbm"]].forEach(([n, W, kh, kb]) => {
        const q = g => { const w = +g.w || 0, x = (g.acc === "c" ? W / 2 : g.acc === "d" ? W : 0) + (+g.x || 0); return g.acc === "e" ? [0, W] : [x, x + w]; };
        let part = 1; r.objets.forEach((o0, i) => {  // 1. les titres, et les chiffres qui montent (sur une seule ligne)
          const nb = o0[0] === "cp-compteur" && o0[1] || null, o = nb ? ["texte", { html: [nb.avant, String(nb.a).replace(/\B(?=(\d{3})+$)/g, "\u00a0"), nb.apres].join("") }, o0[2], o0[3], Object.assign({}, o0[4], { blanc: "nowrap" })] : o0;
          const p = o[n], c = o[4] || {}, nom = o[5] === "Nom du site" && !c.cb;      // un vrai nom plus long que « Nom du site » : il rétrécit pour garder ses lignes
          if (o[0] !== "texte" || !p || !p.w || p.hide || Math.abs(p.rot || 0) > 12 || (p.accy && !nom) || String(o[1].html || "").replace(/<[^>]*>/g, "").length < 3) return;
          const [fs, lh, S] = corps(o, p, n); if (fs < (n === 2 ? 26 : 20) && !nom) return; const [a, b] = q(p);
          const suite = nb || p.rot || typeof p.y === "string" ? [] : r.objets.filter((k, j) => j !== i && k[n] && !k[n].hide && k[0] !== "forme" && k[0] !== "boite" && typeof k[n].y === "number" && (k[n].acct || "h") === (p.acct || "h") && k[n].y >= p.y + fs * lh * .8).filter(k => { const [x, y] = q(k[n]); return x < b - 4 && y > a + 4; }).map(k => k[n].y);
          const place = suite.length ? Math.min(...suite) - p.y + fs * lh * .16 : Infinity; B.pose(o, p.w * .98, lh, S);
          const br = (String(o[1].html).match(/<br/g) || []).length + 1, deborde = (t, lignes) => { B.taille(t); return e.offsetHeight > (lignes ? br * t * lh + 2 : place + 2) || e.scrollWidth > p.w; };
          const jusqua = (lignes, min) => { let t = fs; while (t > fs * min && deborde(t, lignes)) t = Math.round(t * .96 * 10) / 10; return deborde(t, lignes) ? 0 : t; };
          let t = ((br > 1 || nom) && jusqua(true, nom ? (c.blanc ? .12 : .25) : .68)) || jusqua(false, .5) || fs;       // d'abord les lignes voulues par le dessin, sinon la place qu'il y a
          const H = +f[kh] || 0, y0 = (p.accy === "m" ? H / 2 : 0) + p.y, mi = y0 + fs * lh * br / 2; let lt = lh, n2 = br;       // un nom qui rétrécit reste au milieu de la place qu'il avait ; trop long pour se lire sur une ligne, il en prend deux
          if (nom && t < fs * .7 && br === 1 && !c.blanc) {
            const murs = r.objets.filter((k, j) => j !== i && k[n] && !k[n].hide && k[0] !== "forme" && k[0] !== "boite" && typeof k[n].y === "number").filter(k => { const [x, y] = q(k[n]); return x < b - 4 && y > a + 4; }).map(k => { const g = k[n], y = (g.accy === "m" ? H / 2 : 0) + g.y, h = +g.h || (+g.fs || 18) * 1.3; return y >= mi ? y - mi : mi - y - h; });
            const libre = H ? 2 * Math.min(mi, H - mi, ...murs) - 14 : p.accy ? 0 : Math.min(place, fs * lh * 1.7); let u = Math.min(fs * .88, libre / 2.3); B.pose(o, p.w * .98, 1.15, S);
            while (u > t * 1.14 && (B.taille(u), e.offsetHeight > u * 2.3 + 2 || e.scrollWidth > p.w)) u *= .97; if (u > t * 1.14) { t = u; lt = 1.15; n2 = 2; }
          }
          if (t < fs) { p.fs = Math.round(t); if (!p.lh && S.lh || n2 !== br) p.lh = lt; if (nom) part = p.fs / fs; if (nom && H && typeof p.y === "number") p.y = Math.round(p.y + (fs * lh * br - p.fs * lt * n2) / 2); }
        });
        const vus = {}; let prec = 0, bas = 0; const liste = x => [].concat(x).map(k => vus[k]).filter(Boolean);      // 2. les places qui se suivent
        const finit = v => { if (v.jusqua) { const l = liste(v.jusqua); if (l.length) v.p.h = Math.max(1, Math.round(Math.max(...l.map(finit)) + v.pad - v.p.y)); v.bas = v.p.y + v.p.h; } return v.bas; };
        r.objets.forEach(o => {
          const p = o[n]; if (!p || p.hide) return; const v = { p, jusqua: p.jusqua, pad: +p.pad || 0 };
          if (typeof p.y === "string") { const l = liste(p.sous || p.dans || []); p.y = Math.round((p.dans ? (l[0] ? l[0].p.y : 0) : l.length ? Math.max(...l.map(finit)) : prec) + (+p.y || 0)); }
          let h = +p.h || +p.he || 0; if (o[0] === "texte") { const [fs, lh, S] = corps(o, p, n); B.pose(o, p.w || W, lh, S); B.taille(fs); B.marges(p); h = e.offsetHeight; }
          else if (hautAuto({ type: o[0], data: o[1] }) || (o[0] === "menu" && !p.h)) { if (!p.he) { const [fs, lh, S] = corps(o, p, n); h = haute(B, o, p.w || W, lh, S, fs, n) || h; } if (h > 20 && (o[1] || {}).suit === true) p.ha = Math.round(h); }
          v.bas = (+p.y || 0) + h; if (o[5]) vus[o[5]] = v; if (!DECOR.test(o[0]) && !p.accy) { prec = v.bas; if (!p.hors) bas = Math.max(bas, v.bas); }
          ["jusqua", "pad", "sous", "dans", "he", "hors"].forEach(k => delete p[k]); if (v.jusqua) (r.finir = r.finir || []).push(() => { bas = Math.max(bas, finit(v)); });
        });
        (r.finir || []).forEach(g => g()); delete r.finir; if (f[kb] != null) r[kh] = Math.round(Math.max(+f[kh] || 0, bas + f[kb] * (f[kb] < 0 ? part : 1))); delete r[kb];
        r.objets.forEach(o => { const p = o[n]; if (!p || !p.fb) return; const [cle, v0] = p.fb, H = p.h || p.w || 200, v = v0 && v0.px ? Object.assign({}, v0, { f: Math.round(1000 * v0.px / H) / 10 }) : v0; p.forme = "perso"; p.tr = FormesBanque.forme(cle, v, [p.w || W, H]); delete p.fb; });      // 3. les formes de la banque, à la taille trouvée ; px : des dents d'une hauteur fixe, quelle que soit celle de la forme
      });
    } catch (x) { console.error(x); }
    B.retire(); return r;
  }
  const NOTES = new Set(["pa", "tb", "gf", "rx", "nat", "rg"]);      // ce que l'éditeur note tout seul d'un objet dès qu'on le choisit (noteCalques, itemDe) : rien n'a bougé pour autant
  const vaines = new WeakSet();        // les feuilles de police qui ne viendront pas (hors connexion) : on ne les attend qu'une fois
  /* Les polices d'un modèle arrivent parfois après lui : il se replace alors tout seul, tant que rien d'autre n'a bougé, sans pas de plus dans « Annuler ». */
  function replace(f, faits, s, z) {   // f : le modèle tel qu'il a été décrit ; faits : les repères de ses objets, dans l'ordre ; s : sa section ; z : de combien on l'a rapetissé, par appareil (dans un onglet). Ou une liste de [f, faits, s] (une page entière)
    const L = Array.isArray(f) ? f : [[f, faits, s, z]], manquent = () => [...new Set(L.flatMap(x => manque(x[0])))];
    const D = doc, neuf = !Polices.catalogue();    // tant que la feuille d'une police n'est pas là, le navigateur ne sait pas qu'il attend cette police : on attend d'abord la liste, puis les feuilles
    const feuilles = () => [...D.querySelectorAll("link[data-mep-police]")].filter(x => !x.sheet && !vaines.has(x)).map(x => new Promise(va => { const fini = () => { if (!x.sheet) vaines.add(x); va(); }; ["load", "error"].forEach(n => x.addEventListener(n, fini, { once: true })); setTimeout(fini, 3000); }));
    const etat = () => JSON.stringify(P, (k, v) => NOTES.has(k) ? undefined : v);
    if (!neuf && !feuilles().length && !manquent().length) return; const tel = etat(); hautAttend++;      // hauteurs.js attend aussi les polices
    (neuf ? Polices.charge().then(Polices.poseTout) : Promise.resolve()).then(() => Promise.all(feuilles())).then(() => Promise.all(manquent().map(x => D.fonts.load(x).catch(() => {})))).then(() => {
      if (doc !== D || etat() !== tel || enTexte) return; let change = false;
      const met = (g, k, v) => { if (g && v != null && g[k] !== v && !(g[k] == null && k === "fs")) { g[k] = v; change = true; } };
      L.forEach(([f, faits, s, z]) => {
        const r = place(f), S = P.el[s], k = (q, v) => z && z[q] && z[q] !== 1 && typeof v === "number" ? Math.round(v * z[q]) : v; if (!S) return;
        r.objets.forEach((o, i) => { const it = P.el[faits[i]]; if (!it) return; [["d", 2], ["m", 3]].forEach(([q, n]) => { const p = o[n]; if (!p || !it[q]) return; met(it[q], "y", k(q, p.y)); if (it[q].h != null) met(it[q], "h", k(q, p.h)); if (p.ha) met(it[q], "ha", p.ha); if (p.fs != null && it[q].fs !== k(q, p.fs)) { it[q].fs = k(q, p.fs); change = true; } if (p.lh != null) met(it[q], "lh", p.lh); }); });
        if (f.sorte !== "fenetre") { met(S.d, "h", k("d", r.h)); met(S.m, "h", k("m", r.hm)); } else { if (f.hb != null && S.d.hv == null) met(S.d, "h", r.h); if (f.hbm != null && S.m.hv == null) met(S.m, "h", r.hm); }      // une fenêtre garde la hauteur qu'elle dit, sauf si elle suit son contenu
      });
      if (!change) return;
      rendu(); if (!enApercu && !apercuEnCours) Fil.redit(); calqueAJour();
    }).finally(() => { hautAttend--; hauteursAJour(); });
  }
  function objet(type, data, c, s) {             // un objet de la page : ce qu'il y a dessous est sa section (ou la boîte qui le tient)
    if (!themeSite()) return; const a = ajoutDe(s), h = a && a.dans, it = h && P.el[h];
    try { unObjet(type, data, c, fondDe(it && it.c, page(), .3)); } catch (e) { console.error(e); }
  }
  /* Ce qu'il y a sous un objet posé : la première couleur pleine qu'on voit dessous. Les modèles, eux, sont dessinés sur la nuit. null : une photo, une vidéo. */
  function sous(s) {
    const e = trouve(s), b = e && e.getBoundingClientRect(), P1 = page(); if (!e) return P1; let l = [];
    if (b.width && b.height) l = doc.elementsFromPoint(Math.max(1, Math.min(win.innerWidth - 1, b.left + b.width / 2)), Math.max(1, Math.min(win.innerHeight - 1, b.top + Math.min(20, b.height / 2)))).filter(k => !e.contains(k));
    if (!l.length) for (let k = e.parentElement; k; k = k.parentElement) l.push(k); const c = [], teinte = v => { const m = /^(rgba?|color)\((?:srgb )?([^)]+)\)$/.exec(v || ""), n = m && m[2].split(/[\s,/]+/).map(Number); return n ? n.slice(0, 3).map(x => m[1] === "color" ? x * 255 : x).concat(n[3] == null ? 1 : n[3]) : [0, 0, 0, 0]; };
    for (const k of l) {
      const g = win.getComputedStyle(k), i = g.backgroundImage; if (/^(IMG|VIDEO|CANVAS|IFRAME)$/.test(k.tagName) || /url\((?!"?data:image\/svg)/.test(i)) return null;
      const d = (/gradient\(/.test(i) && i.match(/(rgba?|color)\([^)]+\)/g) || []).map(teinte); if (d.length) c.push([0, 1, 2, 3].map(n => d.reduce((a, x) => a + x[n], 0) / d.length)); const v = teinte(g.backgroundColor); if (v[3] > .02) c.push(v); if (c.some(x => x[3] > .95)) break;
    }
    return { pur: lit(COULEURS_NEUTRES.c1, true), vrai: c.reduceRight((f, v) => sur(v, f), P1.vrai) };
  }
  function ici(s) {
    const a = ajoutDe(s), it = P.el[s]; if (!themeSite() || !a || !it) return; const c = it.c || {}; try { unObjet(a.type, a.data || {}, c, sous(s)); } catch (e) { console.error(e); } if (Object.keys(c).length) it.c = c;
  }
  return { section, place, replace, objet, ici, sous, lit, rapport, encre };
})();
