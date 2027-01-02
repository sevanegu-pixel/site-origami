/* De quoi écrire une recette de site en peu de mots (recettes/<id>.js). Joué dans l'éditeur par fabrique.js, après poser.js et recettes.js :
     recette("cirque", K => { const { C, M, T… } = K, k = K.couleurs([["c1", "Crème", "#fff3dc"], …]); return { nom, pour, idee, theme, passage, fond, entete, pied, pages }; });
   K a tout ce dont se servent les sections toutes faites (MSX, modeles-sections.js) : une place se dit C (depuis le milieu), G (bord gauche), D (bord droit),
   E et Em (d'un bord à l'autre), M(y) (la colonne de 330 px du téléphone) ; y: "+24" suit l'objet d'avant, « hb » et « hbm » donnent la marge du bas d'une
   section dont la hauteur se trouve toute seule (lisibles.js). En plus : T, qui ne prend que les styles du thème du modèle ; les couleurs k.c1, k.c2…
   (liées au thème) et k.a("c2", 60) (la même, à 60 %) ; P("nom") : une image du modèle ; st, menu, lien, fiche. */
"use strict";
window.CLE = (() => {
  const P = (n, w) => `../photos/${n}-${w || 900}.webp`, M = MSX;
  const T = (h, d, m, st, plus, nom) => ["texte", { html: M.insec(h) }, d, m, Object.assign({ st: st || "t5" }, plus), nom || "Texte"];
  const B = (l, href, d, m, c, nom) => ["bouton", { html: l, href }, d, m, c || {}, nom || "Bouton"];
  const I = (n, d, m, c, nom, alt) => ["image", { src: P(n, d.w > 700 ? 1800 : 900), alt: alt || "" }, d, m, c || {}, nom || "Image"];
  const st = (id, nom, font, fs, fsm, gras, lh, plus) => Object.assign({ id, nom, font, fs, fsm, gras: String(gras), lh }, plus || {});
  const menu = (items, plus) => Object.assign({ items: items.map(x => Array.isArray(x) ? Object.assign({ l: x[0], href: x[1] }, x[2]) : x), sens: "h", gap: 30, burger: "m", al: "d" }, plus || {});
  const reseaux = (l, plus) => Object.assign({ items: l.map(r => ({ r, href: { instagram: "https://www.instagram.com/", facebook: "https://www.facebook.com/", youtube: "https://www.youtube.com/", mail: "mailto:bonjour@exemple.ch", tiktok: "https://www.tiktok.com/", vimeo: "https://vimeo.com/", spotify: "https://open.spotify.com/", linkedin: "https://www.linkedin.com/" }[r] || "#" })), taille: 42, gap: 12 }, plus || {});
  function couleurs(l) { const k = { liste: l.map(([id, nom, v]) => ({ id, nom, v })) }; l.forEach(([id, , v]) => { k[id] = ecritLiee(id, v); k["_" + id] = v; }); k.a = (id, a) => ecritLiee(id, k["_" + id], a); return k; }
  /* Le bord d'un auvent : n festons en bas d'une bande (plat : où ils commencent, en %). À mettre dans une place : E(0, Object.assign({ h: 70 }, K.festons(16))) */
  function festons(n, plat) {
    const f = plat == null ? 45 : plat, q = f + (100 - f) * .62, r = x => Math.round(x * 100) / 100, p = [[0, 0], [100, 0], [100, f, "c", 100, f, 100, r(q)]];
    for (let i = 1; i <= n; i++) { const a = 100 - (i - 1) * 100 / n, b = 100 - i * 100 / n, m = (a + b) / 2, d = (a - b) * .27; p.push([r(m), 100, "c", r(m + d), 100, r(m - d), 100], [r(b), f, "c", r(b), r(q), r(b), i < n ? r(q) : f]); }
    return { forme: "perso", tr: { p } };
  }
  /* Plusieurs objets penchés ensemble, comme une seule carte : incline(cx, cy, degrés)(x, y, w, h, le reste) rend la place de chacun, tournée autour de (cx, cy). */
  const incline = (cx, cy, r, f) => (x, y, w, h, p) => { const a = r * Math.PI / 180, dx = x + w / 2 - cx, dy = y + h / 2 - cy, X = cx + dx * Math.cos(a) - dy * Math.sin(a), Y = cy + dx * Math.sin(a) + dy * Math.cos(a), n = v => Math.round(v * 10) / 10; return (f || secC)(n(X - w / 2), n(Y - h / 2), w, Object.assign({ h, rot: r }, p)); };
  const ombre = (y, f, a, x) => ({ omb: { x: x || 0, y: y == null ? 14 : y, f: f == null ? 34 : f, c: a || "#0000004d" } });
  /* Une page faite de sections du logiciel (MODELES « sec-… »), aux couleurs du modèle : K.faite("plan-de-la-salle", { "#9781ff": k.c3 }, { mots… }, { hb… }) */
  function faite(id, teintes, mots, plus) {
    let s = JSON.stringify(PagesModeles.decrit(PagesModeles.S(id, mots, plus))); Object.entries(teintes || {}).forEach(([a, b]) => { s = s.split(a.slice(0, 7)).join(b); });
    return JSON.parse(s);
  }
  return Object.assign({}, M, { P, T, B, I, st, menu, reseaux, couleurs, ombre, festons, incline, faite, U: M.T });
})();
window.recette = (id, f) => { RECETTES[id] = f(CLE); };
