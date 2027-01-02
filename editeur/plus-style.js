/* Origami Atelier : coller seulement une partie du style (⇧⌥⌘V, ou « Coller une partie du style… » au clic droit). « Copier le style » garde les réglages de l'objet (c, g)
   et ce que son gabarit dessine (o, origine.js) : une partie jamais réglée se colle aussi, telle qu'on la voit. */
"use strict";
const StylePart = (() => {
  const pris = (x, re) => { const r = {}; Object.keys(x || {}).forEach(k => { if (re.test(k) && x[k] != null) r[k] = copie({ v: x[k] }).v; }); return r; }, n = x => Object.keys(x || {}).length > 0;
  const choisi = (o, l) => { const r = {}; l.forEach(k => { if (o[k] != null) r[k] = copie({ v: o[k] }).v; }); return r; };
  /* nom, les réglages d'allure, ceux de géométrie, et ce que le gabarit dessine quand rien n'est réglé (o : litOrigine) */
  const PARTS = {
    couleurs: ["Couleurs", /^(color|bg|deg|des)$/, null, o => ({ c: choisi(o, ["color", "bg"]) })],
    texte: ["Écriture", /^(st|font|gras|ital|deco|dt|maj|alignf?|ls|ws|retrait|ombt|contour|lt|cap|chif|lig|mots|equi|cols|colst|colsm|colg|blanc|lett|puce|cb|sensx|bgtexte|tf)$/, /^(fs|lh|al)$/, o => ({ c: Object.assign(choisi(o, ["gras", "ital", "deco", "maj", "align", "ls", "ombt", "contour"]), o.font ? { font: `"${o.font}"` } : {}), g: choisi(o, ["fs", "lh"]) })],
    fond: ["Fond", /^(bg|deg|bgi|bgs|bgsv|bgz|bgn|bgx|bgy|bgr|bga|dia|voile|tex|texd|texq|texpos|av|ap|zon|bflou|dec)$/, null, o => ({ c: choisi(o, ["bg", "bflou"]) })],
    bordure: ["Bordure et coins", /^(bd|bordv|filet|orne|rayons?|rond|fd)$/, null, o => ({ c: choisi(o, ["bd", "rayon", "rayons", "rond"]) })],
    forme: ["Forme et découpe", null, /^(forme|tr|bords|cn)$/],
    ombre: ["Ombre et reflet", /^(ombs?|refl)$/, null, o => ({ c: choisi(o, ["omb"]) })],
    effets: ["Effets et filtres", /^(fil|fx\w*|opf?|mel)$/, null, o => ({ c: choisi(o, ["fil", "op", "mel"]) })],
    place: ["Angle et volume", null, /^(rot|inc[xy]|r3\w)$/],
    survol: ["Survol", /^(sv|gs)$/, null], anim: ["Animation", /^(an|defil|kb|lum|cur)$/, null], bulle: ["Bulle au survol", /^inf$/, null],
    marges: ["Marges intérieures", null, /^(pad|p[tblr])$/], taille: ["Largeur et hauteur", null, /^(w|h|sc|m[nx][wh])$/],
  };
  const PAS_COPIES = ["html", "src", "href", "alt", "bulle", "cible", "mid", "qd", "inf", "lien", "lienc", "lgt", "im2", "imph", "vd", "imt"];      // ce qui est à l'objet, pas à son style
  const copieDe = s => { const it = P.el[s]; return { c: copie(it && it.c), g: copie(it && geoDe(s)), o: copie(origineDe(s) || null), nom: nomDe(trouve(s)) }; };
  function part(p, st) {               // ce que la partie p a à coller : { c, g } ; rien : null
    const D = PARTS[p], c = D[1] ? pris(st.c, D[1]) : {}, g = D[2] ? pris(st.g, D[2]) : {};
    if (D[3] && st.o) { const o = D[3](st.o), rc = o.c || {}, rg = o.g || {}; if (p === "fond" || p === "bordure" || p === "ombre" || p === "effets") { if (!n(c)) Object.assign(c, rc); } else { Object.keys(rc).forEach(k => { if (c[k] == null && !(c.st && p === "texte")) c[k] = rc[k]; }); Object.keys(rg).forEach(k => { if (g[k] == null && !c.st) g[k] = rg[k]; }); } }
    return n(c) || n(g) ? { c, g } : null;
  }
  const lesquelles = st => Object.keys(PARTS).filter(p => part(p, st));
  function colle(p, l) {               // sur chaque objet choisi : la partie p prend la place de la sienne
    const st = presse && presse.style, x = st && part(p, st), D = PARTS[p]; if (!x) return 0; let k = 0;
    (l || sels).forEach(s => {
      const it = itemDe(s, true), c = copie(x.c), sens = it.c.sensx; if (c.des) Dessins.style(c, it.c, s);
      if (D[1]) Object.keys(it.c).forEach(q => { if (D[1].test(q) && q !== "des") delete it.c[q]; }); if (c.des == null) delete c.des; Object.assign(it.c, c); if (it.c.sensx !== sens) Ecriture.ecrit(s, "c.sensx", it.c, it.c.sensx, sens);
      if (D[2] && (n(x.g) || p !== "texte")) { const ici = geoDe(s, true); Object.keys(ici).forEach(q => { if (D[2].test(q) && p !== "taille") delete ici[q]; }); Object.assign(ici, copie(x.g)); } k++;
    });
    return k;
  }
  let faits = [];
  function ouvre(x, y, suite) {        // la liste des parties ; elle reste ouverte, pour en coller plusieurs
    const st = presse && presse.style; if (!st || !sel) { dit("Aucun style copié : d'abord « Copier le style » (⌥⌘C) sur un autre objet."); return; }
    if (!suite) faits = []; const l = lesquelles(st); if (!l.length) { dit("Ce style n'a aucun réglage à coller."); return; }
    if (x == null) { const e = trouve(sel), r = e.getBoundingClientRect(), f = frame.getBoundingClientRect(); x = Math.max(f.left + 8, Math.min(f.left + r.right * zoom + 8, f.right - 240)); y = Math.max(f.top + 8, Math.min(f.top + r.top * zoom, f.bottom - 360)); }
    ouvreMenu(x, y, [{ t: "Coller seulement" + (st.nom ? ", de « " + st.nom + " »" : "") }].concat(l.map(p => ({ l: PARTS[p][0], k: faits.includes(p) ? "✓" : "", f: () => { if (colle(p)) { faits.push(p); rendu(); valide(); peint(); } ouvre(x, y, true); } })), "-", { l: faits.length ? "Terminé" : "Tout le style", k: faits.length ? "Échap" : "⌥⌘V", f: () => { if (!faits.length) collerStyle(); } }));
  }
  return { PARTS, PAS_COPIES, copieDe, part, lesquelles, colle, ouvre };
})();
