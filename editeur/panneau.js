/* Origami Atelier : volet de droite. Il change selon l'objet choisi : chaque groupe de réglages
   ne paraît que s'il a un sens pour cet objet. Les cases portent data-k = le chemin du réglage
   (g. : place et taille de l'appareil · c. : allure · a. : contenu d'un ajout · b. : le bord tordu choisi ·
   s. : un séparateur du site ou la bande d'un fond, lus et écrits par separateurs.js). */
"use strict";
let perdus = [], masques = [], plage = null, fondsVus = [], dansZone = [];
const plisG = (() => { try { return JSON.parse(localStorage.getItem("mep-groupes") || "{}"); } catch (e) { return {}; } })();
const GEO = /^g\.(x|y|w|h|rot|sc|mh|mv|incx|incy)$/;      // réglages qui déplacent ou déforment : l'accroche d'un objet ajouté se choisit de nouveau après eux
const REPEINT = /^(b\.type|g\.hide|g\.forme|g\.tr\.(?:trm|ron|ond)|c\.bgs|c\.bga|c\.rond|c\.deg\.t|c\.an\.[eb]\.t|c\.fen\.vdeg|c\.sui\.(?:on|u)|c\.dia\.[df]|c\.inf\.cl)$/;      // réglages qui changent la liste des cases

function racine(ou, s, creer) {
  if (ou === "g") return geoDe(s, creer) || {};
  if (ou === "c") { const it = itemDe(s, creer); return it ? it.c : {}; }
  if (ou === "a") { const a = ajoutDe(s); return a ? a.data : {}; }
  if (ou === "b") { const g = geoDe(s, creer) || {}; if (!creer) return (g.bords || {})[cote] || {}; g.bords = g.bords || {}; return g.bords[cote] = g.bords[cote] || {}; }
  return {};
}
const ENS = /^ens\./;                  // ce qui se règle d'un bloc sur plusieurs objets choisis (groupes.js)
function lire(chemin, s) {             // en mode Survol, une case d'allure lit le réglage de survol (survol.js)
  if (ENS.test(chemin)) return Groupes.lis(chemin.slice(4));
  if (svRegle(s || sel) && SV_GEO[chemin]) return lireGeoSv(chemin, s || sel);      // la place survolée (survol.js)
  const m = svRegle(s || sel) ? cheminSv(chemin) : "";
  if (m && m !== chemin) { const v = lireIci(m, s); return v == null && SV_ANCIENS[m] ? lireIci(SV_ANCIENS[m], s) : v; }
  return lireIci(chemin, s);
}
function lireIci(chemin, s) {
  const p = chemin.split(".");
  if (p[0] === "s") return lireSep(p[1], s);
  let o = racine(p[0], s || sel, false);
  if (chemin === "g.h" && o.hp && o.h != null) { const e = trouve(s || sel); return e ? Math.round(e.offsetHeight) : o.h; }      // une hauteur qui suit la largeur : celle d'aujourd'hui
  if (chemin === "g.x" || chemin === "g.y") {      // un objet ajouté : sa place se lit depuis le coin haut gauche de sa section, quelle que soit son accroche
    const d = decalAccroche(s || sel)[chemin === "g.x" ? 0 : 1], v = o[p[1]];
    return d ? (v || 0) + d : v;
  }
  if (chemin === "g.w" && etire(o)) { const S = zoneAccroche(s || sel); return S ? o.w + S.clientWidth - o.wl : o.w; }      // étiré : sa largeur d'aujourd'hui
  for (let i = 1; i < p.length - 1 && o; i++) o = o[p[i]];
  return o ? o[p[p.length - 1]] : undefined;
}
function ecrire(chemin, v) {          // les réglages de place et d'allure valent pour tous les objets choisis
  if (v === "" || v == null || (typeof v === "number" && isNaN(v))) v = undefined;
  if (ENS.test(chemin)) { Groupes.ecris(chemin.slice(4), v); return; }
  if (svRegle() && SV_GEO[chemin]) { (sels.length ? sels : [sel]).forEach(s => { if (s) ecrireGeoSv(chemin, v, s); }); return; }      // la place survolée (survol.js)
  if (svRegle()) { const m = cheminSv(chemin); if (m && m !== chemin) { if (SV_ANCIENS[m]) ecrire(SV_ANCIENS[m], undefined); chemin = m; } }      // en mode Survol : le réglage de survol (survol.js) ; un réglage d'avant ce mode laisse sa place
  const p = chemin.split("."), k = p[p.length - 1];
  if (p[0] === "s") { ecritSep(k, v); return; }
  if (p[0] === "g" && p[1] === "tr") { (sels.length ? sels : [sel]).forEach(s => regleTrace(s, p.slice(2).join("."), v)); return; }      // une forme dessinée à la main : decouper.js
  if (p[0] === "c" && p.length === 3 && PRIS[p[1]]) { (sels.length ? sels : [sel]).forEach(s => { if (s) ecritPris(s, p, v); }); return; }      // bordure, ombre, filtres… : origine.js
  (p[0] === "g" || p[0] === "c" ? (sels.length ? sels : [sel]) : [sel]).forEach(s => {
    if (!s) return;
    let o = racine(p[0], s, true); const pile = [];
    if ((chemin === "g.h" || chemin === "g.hp") && (o.hp || chemin === "g.hp")) {      // une hauteur qui suit la largeur (un séparateur) : elle se note pour la largeur d'aujourd'hui
      const e = trouve(s);
      if (chemin === "g.h" && v === undefined) return;      // elle ne se vide pas : l'objet n'aurait plus de hauteur
      if (e && e.offsetWidth) { o.hl = Math.round(e.offsetWidth); if (chemin === "g.hp") o.h = Math.round(e.offsetHeight); }
      if (chemin === "g.hp" && v === undefined) delete o.hl;
    }
    if (chemin === "g.z" && v === undefined && (ajoutDe(s) || {}).type === "separateur") { o.z = 2; rendu(); regleNiveauSep(s, 1); return; }      // un séparateur sans niveau passerait devant le contenu du site : l'appli lui redonne le sien
    if (chemin === "g.x" || chemin === "g.y") { const d = decalAccroche(s)[chemin === "g.x" ? 0 : 1]; if (d) { o[k] = Math.round((v || 0) - d); if (!o[k]) delete o[k]; return; } }
    if (chemin === "g.w") rebase(s);
    if (chemin === "g.h" && estSection(s) && v !== undefined) delete o.hv;      // une hauteur en pixels reprend la main sur la part de l'écran
    for (let i = 1; i < p.length - 1; i++) { pile.push([o, p[i]]); o = o[p[i]] = o[p[i]] || (p[i] === "rayons" ? [null, null, null, null] : {}); }
    if (/^c\.an\.l\.[ebsd]\.t$/.test(chemin)) Object.keys(o).forEach(x => { if (v === undefined || !/^(par|del|fois|seuil|survol)$/.test(x)) delete o[x]; });      // un autre effet de lettres (anime-textes.js) : de même
    if (/^c\.an\.[eb]\.t$/.test(chemin)) Object.keys(o).forEach(x => { if (!/^(dur|del|fois|seuil|survol)$/.test(x)) delete o[x]; });      // un autre modèle d'animation : ses réglages repartent de ceux du modèle
    const avant = o[k];
    if (v === undefined) { if (Array.isArray(o)) o[k] = null; else delete o[k]; } else o[k] = v;
    if (/^g\.r3/.test(chemin)) Espace.suit(s, k, v, avant);      // en volume : tablette et téléphone suivent, tant qu'ils disent pareil
    if (/^g\.cn\./.test(chemin)) Bords.suit(s, chemin, v, avant);      // des coins travaillés : de même (plus-bords-volet.js)
    if (/^c\.(inf|sui|lgr)\./.test(chemin)) Objets.suit(s, chemin, v);      // une bulle, « Lire la suite »… (plus-objets-volet.js)
    if (/^c\.(tf|imt)\./.test(chemin)) Contour.suit(s, chemin, v);      // une image dans le texte, un texte dans une forme (plus-contour-volet.js)
    if (/^c\.cb\./.test(chemin)) Courbe.suit(s, chemin, v);      // les lettres posées une à une (plus-courbe-volet.js)
    if (p[0] === "c") Ecriture.ecrit(s, chemin, o, v, avant);      // un autre effet de lettres, un texte qui passe de côté (plus-texte.js)
    if (chemin === "c.align") { const e = trouve(s), b = e && win.getComputedStyle(e); if (v !== undefined && e && texteEnBoite(b, e)) o.alignf = o.alignf || (parseFloat(b.paddingLeft) < 6 ? 2 : 1); else delete o.alignf; }      // un bouton du site : c'est sa boîte qui place le texte ; 2 : il n'a pas de marge à lui
    if (/\.ga\.force$/.test(chemin)) {      // la force de l'animation du gabarit : ses images d'origine sont gardées avec elle, pour la refaire plus ou moins forte
      const O = origineDe(s) || {}, ga = p.length === 4 ? (O[p[1]] || {}).ga : O.ga;
      if (v !== undefined && v !== 100 && ga && ga.im) o.im = ga.im; else { delete o.force; delete o.im; }
    }
    if (chemin === "c.mnu.q") { const M = v && menuBascule(); if (M) Object.assign(o, M); else Object.keys(o).forEach(x => delete o[x]); }      // avec ce que le gabarit fait de son menu (navigation.js)
    if (chemin === "c.op") { const O = origineDe(s); if (v === 1 && O && O.op != null) o.opf = 1; else delete o.opf; }      // une opacité de 1 ne s'écrit que si le gabarit en donnait une plus faible
    if (p[0] === "a") {                 // le contenu d'un ajout : ses listes gardent tous leurs rangs, et l'élément ajuste sa taille s'il le faut
      const a = ajoutDe(s), E = a && ELEMENTS[a.type], e = trouve(s);
      if (E && E.regle) E.regle(a, itemDe(s, true), k);
      if (a && a.type === "ligne") regleLigne(s, a, k);
      if (e && k === "ouvert") delete e.__mwEtat;
      return;
    }
    for (let i = pile.length - 1; i >= 0; i--) if (!plein(pile[i][0][pile[i][1]])) delete pile[i][0][pile[i][1]];      // un groupe vidé disparaît
    if (p[0] === "c" && (p[1] === "des" || p[2] === "des")) Dessins.note(s);      // un dessin du site : ses pièces sont notées avec ses réglages (dessins.js)
    if (p[0] === "c" && p[1] === "svx") lieSvx(s);      // ce qu'il devient au survol d'un autre objet : attaché à cet objet (survol.js)
    if (p[0] === "b" && k === "type" && v === "libre" && !(o.pts && o.pts.length)) o.pts = [[0, 0], [0.3, 30], [0.65, 8], [1, 40]];
  });
}

/* ---------- les cases ---------- */
function rang(label, corps, aide) { return `<div class="rang"${aide ? ` title="${esc(aide)}"` : ""}><label>${label}</label><div class="duo">${corps}</div></div>`; }
const RE = ' data-re="1"';             // une case dont le changement fait apparaître ou disparaître d'autres cases : le volet se redessine
const AIDE_CASE = ' title="Glisser vers le haut ou le bas : la valeur monte ou descend (⇧ : plus vite, ⌥ : plus finement). Double-clic : valeur de départ."';
/* Un curseur en pixels n'est qu'un point de départ (data-etend) : la case accepte plus, et le curseur s'allonge dès que la valeur arrive au bout.
   Les pourcentages, les angles, les durées gardent leurs bornes. */
function etendCurseur(i, v) {          // i : le curseur ; v : la valeur du réglage
  if (!i.dataset.etend) return;
  const [a, b] = i.dataset.etend.split(",").map(Number), plus = x => { const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.ceil(x * 1.5 / p) * p; };
  i.max = v >= b ? plus(v) : b; if (a < 0) i.min = v <= a ? -plus(-v) : a;
}
/* o.suit : [un autre réglage, sa valeur de départ, un facteur] : laissée vide, la case vaut ce que vaut ce réglage-là, le montre, et le suit (suivent) */
const num = (label, k, o) => { o = o || {}; return rang(label, (o.min != null ? `<input type="range" data-k="${k}" data-n="1" min="${o.min}" max="${o.max}" step="${o.pas || 1}"${o.u === "px" && o.max > 0 ? ` data-etend="${o.min},${o.max}"` : ""}${o.re ? RE : ""}>` : "") + `<input type="number" data-k="${k}" data-n="1" step="${o.pas || 1}"${o.ph != null ? ` placeholder="${o.ph}"` : ""}${o.suit ? ` data-suit="${o.suit[0]}" data-suitd="${o.suit[1]}"${o.suit[2] ? ` data-suitk="${o.suit[2]}"` : ""}` : ""}${o.re ? RE : ""}${o.aide ? "" : AIDE_CASE}>` + (o.u ? `<span class="petit">${o.u}</span>` : ""), o.aide); };
const numTab = (label, k, ici, o) => num(label + ", tablette", k, Object.assign({ suit: ici, aide: "Vide : comme sur ordinateur" }, o));      // un réglage à part pour la tablette ; ici : [celui de l'ordinateur, sa valeur de départ]
const couleur = (label, k) => rang(label, `<input type="color" data-k="${k}"><input type="number" class="alpha" data-alpha="${k}" min="0" max="100" step="5" placeholder="100" title="Opacité de cette couleur, en %"><div class="pastilles">${couleursTheme().map(c => `<i class="liee" style="background:${c.v}" data-k="${k}" data-c="${ecritLiee(c.id, c.v.slice(0, 7))}" title="Thème : ${esc(c.nom || c.id)} (suit le thème du site)"></i>`).join("")}${COULEURS.map(c => `<i style="background:${c}" data-k="${k}" data-c="${c}" title="${c}"></i>`).join("")}<i data-k="${k}" data-c="" title="D'origine (retirer)" class="sans"></i></div>`);
const choix = (label, k, opts, re) => rang(label, `<select data-k="${k}"${re ? RE : ""}>${opts.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select>`);
const coche = (k, texte, faux, re) => `<div class="rang seul"><label><input type="checkbox" data-k="${k}"${faux ? ' data-faux="1"' : ""}${re ? RE : ""}> ${texte}</label></div>`;
const cocheAct = (act, oui, texte) => `<div class="rang seul"><label><input type="checkbox" data-act="${act}"${oui ? " checked" : ""}> ${texte}</label></div>`;
const champ = (label, k, ph, liste, re) => rang(label, `<input type="text" data-k="${k}" placeholder="${esc(ph || "")}"${liste ? ` list="${liste}"` : ""}${re ? RE : ""}>`);
const segs = (label, k, opts, re) => rang(label, `<div class="segs">${opts.map(o => `<button data-k="${k}" data-v="${esc(o[0])}" title="${esc(o[2] || "")}"${re ? RE : ""}>${o[1]}</button>`).join("")}</div>`);
/* L'alignement, dans la rubrique « Texte », pour les éléments qui ont le leur : c'est le même réglage que dans leur rubrique à eux.
   Un lecteur de son et un bandeau qui défile n'ont rien à aligner ; un formulaire sans étiquettes n'a que son bouton. */
const ALIGN_A_SOI = (() => {
  const cotes = () => segs("Alignement", "a.al", [["g", "⇤", "À gauche"], ["c", "↔", "Centré"], ["d", "⇥", "À droite"]]), texte = () => segs("Alignement", "a.al", [["left", "⇤", "À gauche"], ["center", "↔", "Centré"], ["right", "⇥", "À droite"]]), rien = () => "";
  return { menu: cotes, onglets: d => (d.pos === "g" ? "" : cotes()), reseaux: cotes, partage: cotes, rebours: cotes, blocs: texte, tableau: texte, formulaire: d => ((d.champs || []).some(x => x && x.l) ? null : segs("Alignement", "a.bal", [["g", "⇤", "À gauche"], ["c", "↔", "Centré"], ["d", "⇥", "À droite"]])), son: rien, defilant: rien };
})();
const alignASoi = a => (a && ALIGN_A_SOI[a.type] ? ALIGN_A_SOI[a.type](a.data || {}) : null);
const actes = (label, act, opts) => rang(label, `<div class="segs">${opts.map(o => `<button data-act="${act}" data-v="${esc(o[0])}" title="${esc(o[2] || "")}">${o[1]}</button>`).join("")}</div>`);
const quatre = (label, ks, ph) => rang(label, `<div class="quatre">${ks.map((k, i) => `<input type="number" data-k="${k}" data-n="1" title="${["Haut", "Droite", "Bas", "Gauche"][i]}" placeholder="${ph ? ph[i] : ""}">`).join("")}</div>`, "Haut, droite, bas, gauche");
const sous = t => `<h3>${t}</h3>`;
function mediasDe(Z) {                 // les images et vidéos d'une zone (pas les fonds de la section) ; au-delà de quatre, les calques s'y prêtent mieux
  const l = [].filter.call(Z.querySelectorAll("img,video,iframe"), x => !x.closest("mep-a") && x.getClientRects().length && win.getComputedStyle(x).visibility !== "hidden" && !mediaDeFond(x));
  return l.length > 4 ? [] : l;
}
function jeuCadrage() {               // une image qui remplit son cadre ne peut glisser que dans le sens où elle dépasse : dire pourquoi une case « Cadrage » ne fait rien
  const p = panneau.querySelector("[data-jeu]"), e = sel && trouve(sel); if (!p) return;
  const m = e && (e.tagName === "MEP-A" ? e.querySelector("img,video") : e), nw = m && (m.naturalWidth || m.videoWidth), nh = m && (m.naturalHeight || m.videoHeight), w = m && m.offsetWidth, h = m && m.offsetHeight;
  let t = "";
  if (nw && nh && w && h && (+lire("c.zoom") || 100) <= 100 && win.getComputedStyle(m).objectFit === "cover") {
    const k = Math.max(w / nw, h / nh), x = nw * k - w < 2, y = nh * k - h < 2, quoi = m.tagName === "VIDEO" ? "la vidéo" : "l'image";
    if (x || y) t = `Ici, ${quoi} tient juste ${x && y ? "dans son cadre" : x ? "en largeur" : "en hauteur"} : ${x && y ? "le cadrage agit" : x ? "« Cadrage ↔ » agit" : "« Cadrage ↕ » agit"} dès que « Zoom » dépasse 100 %.`;
  }
  p.textContent = t; p.hidden = !t;
}
function mesureFonds() {              // les dimensions des images de fond zoomées : la feuille de style en a besoin (tailleZoomee, moteur.js)
  for (const s in P.el) [P.el[s].c, (P.el[s].c || {}).sv].forEach(c => {
    if (!c || !c.bgi || !c.bgz) { if (c) delete c.bgn; return; }
    const src = c.bgi, pour = win; if ((c.bgn && c.bgn.s === src) || mesureFonds.va[src]) return;
    const fait = (w, h) => {
      if (!w || !h) return;      // image introuvable ou sans dimensions : elle garde sa taille, on ne la redemande pas
      delete mesureFonds.va[src]; if (win !== pour) return;
      for (const k in P.el) [P.el[k].c, (P.el[k].c || {}).sv].forEach(x => { if (x && x.bgz && x.bgi === src) x.bgn = { s: src, w, h }; });      // l'annulation a pu remplacer les réglages entre-temps : on les relit
      rendu();
    };
    const i = new win.Image(); mesureFonds.va[src] = 1;
    i.onload = () => fait(i.naturalWidth, i.naturalHeight); i.onerror = () => fait(0, 0); i.src = src;
  });
}
mesureFonds.va = {};
const aideFondFixe = () => `<div class="outils">${bouton("fondFixeVoir", "▶ Voir")}</div><p class="petit">L'image tient à l'écran et la section glisse dessus, comme une fenêtre. Elle remplit donc tout l'écran, pas seulement la section : « Zoom » et « Cadrage » la règlent.${doc.documentElement.scrollHeight <= win.innerHeight + 1 ? " <b>Ici, la page tient tout entière dans le cadre : rien ne défile, donc rien ne se voit encore. Ajouter une section dessous, ou cliquer sur « Voir ».</b>" : ""}</p>`;
const zoomFond = () => num("Zoom", "c.zoom", { min: 100, max: 400, pas: 5, u: "%", ph: 100, aide: "Grossit l'image dans son cadre, autour du point de cadrage. Les cases « Cadrage » la promènent ensuite dans les deux sens" }) + `<p class="petit" data-jeu hidden></p>`;
/* La forme d'une image ou d'une vidéo, en tête de ses réglages : ce sont les mêmes que sous « Bordure » (coins) et « Découpe » (formes),
   réunis là où on les cherche. Une forme choisie ici vaut pour tous les appareils. */
const formeDe = (e, c, g) => {
  if (g.forme && FORMES[g.forme]) return "autre"; if (g.forme === "perso") return "perso";
  if (c.rond || c.rayon != null || c.rayons) return c.rond ? "ronde" : aCoins(c) ? "arrondie" : "";
  const r = win.getComputedStyle(e).borderTopLeftRadius, v = parseFloat(r) || 0;      // rien de choisi : ce que le gabarit lui donne
  return !v ? "" : v >= (/%/.test(r) ? 50 : Math.min(e.offsetWidth, e.offsetHeight) / 2) ? "ronde" : "arrondie";
};
const boutonsFormes = () => bouton("formesBanque", "Toutes les formes…", ' title="Plus de 300 formes à régler, et les tiennes"') + bouton("formesPoints", "✎ En grand…", ' title="Dessiner cette forme dans une grande fenêtre : points, courbes, arrondis, trous"');      // les deux fenêtres des formes (formes.js, formes-edit.js)
function reglagesForme(e, c, g) {
  const f = formeDe(e, c, g), carre = Math.abs(e.offsetWidth - e.offsetHeight) < 2;
  return `<div class="rang haut"><label>Forme</label><div class="traits formes4">${[["", "▭", "Rectangle"], ["arrondie", "▢", "Coins arrondis"], ["ronde", "◯", "Ronde"], ["autre", "✦", "Autre forme"]].map(x => `<button data-act="formeImage" data-v="${x[0]}" class="${x[0] === f ? "on" : ""}"><i>${x[1]}</i> ${x[2]}</button>`).join("")}</div></div>`
    + (f === "arrondie" ? num("Arrondi", "c.rayon", { min: 0, max: 200, u: "px", ph: Math.round(parseFloat(win.getComputedStyle(e).borderTopLeftRadius)) || 0 }) + `<p class="petit">Un coin à la fois : rubrique « Bordure ».</p>` : "")
    + (f === "ronde" ? (carre ? `<p class="petit">Un cercle. Étirer le cadre d'un côté en fait un ovale.</p>` : `<div class="outils">${bouton("cercle", "En faire un cercle")}</div><p class="petit">Son cadre n'est pas carré : c'est un ovale.</p>`) : "")
    + (f === "autre" ? `<div class="formes-choix">${Object.keys(FORMES).map(k => `<button data-act="formeAutre" data-v="${k}" class="${k === g.forme ? "on" : ""}" title="${esc(FORMES[k][0])}" aria-label="${esc(FORMES[k][0])}"><i style="clip-path:${FORMES[k][1]}"></i></button>`).join("")}</div>` : "")
    + `<div class="outils">${bouton("dessineForme", "✎ Dessiner la forme", ` class="${f === "perso" ? "on" : ""}" title="Des points à tirer sur son contour, à partir de la forme qu'elle a maintenant"`)}${boutonsFormes()}</div>` + (f === "perso" ? reglagesTrace(g.tr || {}) : "");
}
const FAITS_FORME = {
  formeImage: ev => {
    const v = ev.currentTarget.dataset.v, tous = sels.length ? sels : [sel];
    tous.forEach(s => {
      const it = itemDe(s, true), c = it.c; chaqueGeo(it, g => { if (g.forme !== "sans") delete g.forme; });
      if (v !== "ronde") delete c.rond; if (v !== "arrondie") { delete c.rayon; delete c.rayons; }
      if (v === "ronde") c.rond = true; if (v === "arrondie" && !aCoins(c)) c.rayon = 24;
      if (v === "autre") placesDe(it).forEach(q => { (it[q] = it[q] || {}).forme = "losange"; });
    });
    rendu();
    if (!v) { const ronds = tous.filter(s => formeDe(trouve(s), itemDe(s).c || {}, {})); if (ronds.length) { ronds.forEach(s => { itemDe(s).c.rayon = 0; }); rendu(); } }      // le gabarit l'arrondissait : ses coins redeviennent droits
    valide(); peint();
  },
  formeAutre: ev => { const v = ev.currentTarget.dataset.v; (sels.length ? sels : [sel]).forEach(s => { const it = itemDe(s, true); placesDe(it).forEach(q => { (it[q] = it[q] || {}).forme = v; }); }); rendu(); valide(); peint(); },
  cercle: () => {                     // le plus petit côté pour les deux, le milieu ne bouge pas
    const e = trouve(sel), g = geo(true), w = e.offsetWidth, h = e.offsetHeight, n = Math.min(w, h); rebase(sel);
    if (ajout()) { g.x = Math.round((g.x || 0) + (w - n) / 2); g.y = Math.round((g.y || 0) + (h - n) / 2); }
    g.w = g.h = n; const c = item(true).c; if (!c.fit && win.getComputedStyle(e.tagName === "MEP-A" ? e.querySelector("img,video") || e : e).objectFit === "fill") c.fit = "cover";
    rendu(); if (accroches([sel])) rendu(); valide(); peint();
  },
};
const AIDES_FOND = {
  fixe: "Le fond tient à l'écran, sa bande est une fenêtre ouverte dessus : le cadrage se compte dans tout l'écran.",
  suit: "Le fond défile avec sa bande.", para: "Le fond traîne un peu derrière la page.", vite: "Le fond file un peu devant la page.", cote: "Le fond glisse dans sa bande pendant qu'elle traverse l'écran.",
};
function reglagesEffetFond(k, x) {    // un effet du fond : son modèle, puis ses valeurs aux trois moments de la traversée
  const E = EFFETS_FOND[k], M = x && E[7][x.t], n = "s.ef_" + k + "_", o = (ph, aide) => ({ min: E[3], max: E[4], pas: E[5], u: E[1], ph, aide });
  return choix(E[0], n + "t", [["", "Aucun effet"]].concat(Object.keys(E[7]).map(t => [t, E[7][t][0]])), true)
    + (M ? `<div class="effet-fond">${num("À l'arrivée", n + "a", o(M[1], "Quand la bande entre par le bas de l'écran"))}${num("Au milieu", n + "m", o(M[2], "Quand la bande est au milieu de l'écran : c'est aussi ce qu'on voit pendant qu'on édite"))}${num("Au départ", n + "b", o(M[3], "Quand la bande sort par le haut de l'écran"))}`
      + num("Étalé sur", n + "z", { min: 5, max: 50, pas: 5, u: "%", ph: E[6], aide: "La part de la traversée de l'écran que prend l'arrivée, et autant pour le départ. 50 % : le fond change tout le temps ; moins : il reste plus longtemps comme au milieu" }) + "</div>" : "");
}
function reglagesFond(e) {            // une image ou une vidéo de fond : ce qu'elle fait quand la page défile, ce qu'on voit derrière elle
  const m = modeFond(e), bande = bandeDe(e), ks = effetsFond(m), bouge = BOUGE_FOND[m.t];
  return sous("Quand la page défile")
    + choix("Le fond", "s.defil", [["fixe", "Reste fixe : la page défile par-dessus"], ["suit", "Suit la page"], ["para", "Parallaxe : défile plus lentement"], ["vite", "Parallaxe inversée : défile plus vite"], ["cote", "Glisse de côté ou en diagonale"]], true)
    + (m.t === "cote" ? choix("Sens", "s.defilv", Object.keys(SENS_FOND).map(k => [k, SENS_FOND[k]])) : "")
    + (bouge ? num("Force", "s.defilf", { min: 5, max: 60, pas: 5, u: "%", ph: 20, aide: "Le chemin que le fond parcourt dans sa bande pendant qu'elle traverse l'écran, en part de la bande. Le fond dépasse d'autant de chaque côté : il est donc un peu grossi" }) : "")
    + `<p class="petit">${AIDES_FOND[m.t]}${m.t !== m.de ? ` Dans le gabarit, ce fond ${m.de === "fixe" ? "reste fixe" : "suit la page"}.` : ""}</p>`
    + sous("Et en même temps") + Object.keys(EFFETS_FOND).map(k => reglagesEffetFond(k, m.ef && m.ef[k])).join("")
    + (bouge || ks.length || m.t !== m.de ? coche("s.defiltel", "Sur le téléphone aussi", true) : "")
    + (bouge || ks.length ? `<div class="outils">${bouton("fondVoir", "▶ Voir")}${ks.length ? bouton("fondSansEffet", "Retirer les effets") : ""}</div>` : "")
    + `<p class="petit">Ces effets s'ajoutent les uns aux autres. Rien ne bouge pendant qu'on édite : « Voir » les joue ici, le mode « Naviguer » les montre comme sur le site.</p>`
    + (bande ? sous("Derrière le fond") + couleur("Couleur", "s.derriere") + num("Opacité du fond", "c.op", { min: 0, max: 1, pas: 0.05 }) + `<p class="petit">Baisser l'opacité laisse voir cette couleur à travers le fond : c'est le voile de couleur de Wix.</p>` : "");
}
const bouton = (act, texte, plus) => `<button data-act="${act}"${plus || ""}>${texte}</button>`;
/* Les rubriques : chaque groupe de réglages est rangé sous une icône, en tête du volet ; un clic sur l'icône, et seule sa rubrique
   s'affiche dessous. L'icône « Tout » remet la liste entière, groupe après groupe (OPT.volet = "tout"). La rubrique choisie est
   retenue par sorte d'objet (un texte rouvre « Texte », une image « Image »…). */
const RUBRIQUES = [["place", "✥", "Place", "Place, taille, rotation, plan"], ["contenu", "✦", "Contenu", "Ce qui est propre à cet objet"], ["dessin", "✎", "Dessin", "Chaque partie de ce module, réglée comme un objet à elle seule"], ["texte", "T", "Texte", "Police, taille, couleur, alignement, ombre des lettres"],
  ["fond", "◧", "Fond", "Couleur, dégradé, image de fond, textures, décors du gabarit"], ["bordure", "▢", "Bordure", "Bordure et coins arrondis"], ["effets", "◐", "Effets", "Ombre, opacité, mélange, filtres tout faits, retouches"],
  ["anim", "✺", "Animation", "Apparition, effet au défilement, survol, gestes et lumières sous la souris, curseur"], ["forme", "◢", "Découpe", "Bords tordus et formes"], ["bouts", "▤", "Haut et bas", "L'en-tête et le pied de page de cette page (ceux du site, les siens, ou aucun), et le passage en y arrivant"], ["nav", "⇄", "Navigation", "Passage d'une page à l'autre, défilement, liens"], ["plus", "⋯", "Plus", "Marges, affichage, réglages avancés"]];
const blocDegrade = (c, mot) => sous("Dégradé") + (c.deg && c.deg.c1 ? `${Degrades.bande(c.deg)}<div class="outils">${bouton("degradeOuvre", "Modifier le dégradé…")}${bouton("degretire", "Retirer")}</div>${mot ? `<p class="petit">${mot}</p>` : ""}` : `<div class="outils">${bouton("degrade", "Ajouter un dégradé")}</div>`);      // c : l'allure de l'objet ; mot : une ligne d'explication
const RUBRIQUE_DE = { plusieurs: "place", section: "place", seclarge: "place", place: "place", fen: "place", ligne: "contenu", separateur: "contenu", boite: "contenu", sepsite: "contenu", image: "contenu", video: "contenu", lien: "contenu", fenouv: "contenu", fenferme: "contenu", texte: "texte", fond: "fond", fenvoile: "fond",
  bordure: "bordure", coins: "bordure", fondus: "bordure", infobulle: "anim", ombre: "effets", effets: "effets", decors: "fond", decoranime: "fond", dessinanime: "contenu", bouton: "contenu", caches: "contenu", cadresite: "contenu", formsite: "contenu", lienclic: "contenu", scriptanim: "anim", anim: "anim", survol: "anim", revele: "anim", fenanim: "anim", bords: "forme", lettres: "anim", gestes: "anim", lumsouris: "anim", photovive: "anim", cursouris: "anim", filpage: "anim", arrivee: "anim", marges: "plus", affichage: "plus", avance: "plus",
  passage: "nav", ouverture: "nav", passagepage: "bouts", portenav: "nav", menuhaut: "nav", defile: "nav", barre: "nav", lienstexte: "nav", selection: "nav", bouts: "bouts", boutici: "place", parties: "dessin", partie: "place", "w-styles": "dessin", "w-ong": "dessin", "w-ongt": "dessin", "w-ongc": "dessin", "w-ongp": "dessin", "w-acc": "dessin", "w-acct": "dessin", "w-blocs": "dessin", "w-blocst": "dessin", "w-blocsd": "dessin", "w-galerie": "dessin", "w-clic": "dessin", "w-defile": "dessin", "w-tabd": "dessin", "w-rebd": "dessin", "w-rebj": "dessin", "w-rebm": "dessin", "w-sonl": "dessin", "w-pland": "dessin", "w-plane": "dessin", "w-defd": "dessin", "w-res": "dessin" };
const rubriqueDe = id => RUBRIQUE_DE[id] || (/^w-/.test(id) ? "contenu" : "");      // les réglages d'un élément tout fait (galerie, menu, formulaire…) : sous « Contenu »
const rubChoisie = {};
let genreVu = "", rubVoulue = "", ecrivait = false, avantEcrire = null;
function groupe(id, titre, corps, ouvert) {
  if (Pareils.la() && !Pareils.regle(id)) return "";      // tous les pareils à la fois : leur allure seulement (pareils.js)
  const r = rubriqueDe(id), o = r && OPT.volet !== "tout" ? true : id in plisG ? plisG[id] : !!ouvert;      // sous une icône, la rubrique montrée est dépliée
  return `<section class="grp${o ? "" : " plie"}" data-g="${id}"${r ? ` data-r="${r}"` : ""}><h2 data-plieg>${titre}</h2><div class="bloc">${corps}</div></section>`;
}
function barreRubriques(h, contenu) { // les icônes des rubriques que ce volet contient (aucune barre s'il n'y en a qu'une)
  const vues = RUBRIQUES.filter(r => h.includes(` data-r="${r[0]}"`));
  if (vues.length < 2) return `<div class="tr-barre">${Trouve.champ()}</div>`;
  return `<div class="rubriques">${vues.map(r => { const x = r[0] === "contenu" && contenu ? [r[0], contenu[0], contenu[1], contenu[1] + " : ce qui est propre à cet objet"] : r; return `<button data-rub="${x[0]}" title="${esc(x[3])}"><i>${esc(x[1])}</i><span>${esc(x[2])}</span></button>`; }).join("")}`
    + `<button data-rub="tout" title="Tous les réglages à la suite, dans une seule liste à dérouler"><i>☰</i><span>Tout</span></button>${Trouve.champ()}</div>`;
}
function rangeRubriques(haut) {       // ne montre que la rubrique choisie ; « haut » : on vient de changer de rubrique, elle se lit depuis son début
  const barre = panneau.querySelector(".rubriques"), boutons = barre ? [...barre.querySelectorAll("[data-rub]")] : [], tout = OPT.volet === "tout";
  panneau.classList.toggle("par-rubrique", boutons.length > 0 && !tout);
  const dispo = boutons.map(b => b.dataset.rub).filter(r => r !== "tout");
  if (enTexte && !ecrivait && dispo.includes("texte")) { avantEcrire = { g: genreVu, r: rubChoisie[genreVu] }; rubChoisie[genreVu] = "texte"; }      // on se met à écrire : la mise en forme du passage est sous « Texte »…
  else if (!enTexte && avantEcrire) {      // … et, l'écriture finie, on retrouve la rubrique d'avant (sauf si on en a choisi une autre entre-temps)
    if (avantEcrire.r) rubChoisie[avantEcrire.g] = avantEcrire.r; else delete rubChoisie[avantEcrire.g];
    avantEcrire = null;
  }
  ecrivait = !!enTexte;
  if (!boutons.length) return;
  if (rubVoulue && dispo.includes(rubVoulue)) rubChoisie[genreVu] = rubVoulue;
  rubVoulue = "";
  let r = rubChoisie[genreVu];
  const propre = [...panneau.querySelectorAll('.grp[data-r="contenu"]')].some(g => !/^(caches|lienclic)$/.test(g.dataset.g));      // ce qu'un objet ouvre, ses états (etats.js) et son lien au clic (elements-site.js) ne sont pas ce qu'on vient régler d'abord
  if (!dispo.includes(r)) r = genreVu === "plusieurs" && dispo.includes("place") ? "place" : dispo.includes("contenu") && propre ? "contenu" : /^(texte|lien|bouton)$/.test(genreVu) && dispo.includes("texte") ? "texte" : /^(forme|page)$/.test(genreVu) && dispo.includes("fond") ? "fond" : dispo[0];
  boutons.forEach(b => { const oui = b.dataset.rub === (tout ? "tout" : r); b.classList.toggle("on", oui); b.setAttribute("aria-pressed", oui ? "true" : "false"); });
  panneau.querySelectorAll(".grp[data-r]").forEach(s => { s.hidden = !tout && s.dataset.r !== r; });
  if (haut) panneau.scrollTop = Math.min(panneau.scrollTop, barre.offsetTop);
}
function genre(e, a) {                // de quelle sorte d'objet s'agit-il ? (décide des groupes montrés)
  if (a) return a.type;
  if (e === doc.body) return "page";
  if (e.tagName === "IMG" || e.tagName === "PICTURE") return "image";
  if (e.tagName === "VIDEO") return "video";
  if (/^svg$/i.test(e.tagName)) return "dessin";
  if (estSepSite(e)) return "sepsite";
  if (e.tagName === "A" || e.tagName === "BUTTON") return "lien";
  if (texteDirect(e)) return "texte";
  return sectionDe(e) === e ? "section" : "zone";
}

const filDe = e => { const r = []; for (let x = e; x && x !== doc.documentElement && x.tagName !== "MEP-C"; x = x.parentElement) if (x.tagName !== "MEP-F" && !x.__mepZ && (x === e || x.tagName === "MEP-A" || !x.closest("mep-a"))) r.unshift(x); return r; };      // ce qui contient l'objet choisi, du plus grand au plus petit. Le voile d'une fenêtre surgissante ne se choisit pas : c'est sa fenêtre qu'on règle ; ni l'intérieur d'un module : c'est lui
const chezLui = () => { const B = boiteDe(sel); return !B ? "sa section" : Zones.est(B) ? Zones.son(B) : "sa boîte"; };
function reglagesAccroche() {         // un objet ajouté : ce qu'il suit quand l'écran est plus large ou plus étroit que celui-ci
  if (Zones.est(boiteDe(sel))) return segsAccroche(true).replace(/de sa section : il suit le contenu centré du site/g, `de ${chezLui()}`).replace(/sa section/g, chezLui());      // dans un onglet, un volet : de gauche à droite seulement, sa hauteur est celle de ce qu'il contient
  return boiteDe(sel) ? segsAccroche().replace(/sa section/g, "sa boîte").replace(/ : il suit le contenu centré du site| \(une section haute comme l&#39;écran\)| \(une section haute comme l'écran\)| : une séparation reste sur sa frontière/g, "").replace(/suit celle de l(&#39;|')écran/g, "suit celle de la boîte").replace(/quand l(&#39;|')écran est plus large ou plus étroit/g, "quand sa boîte est plus large ou plus étroite") : segsAccroche();
}
function segsAccroche(large) {
  const seg = (axe, opts) => `<div class="segs">${opts.map(o => `<button data-act="acc${axe}" data-acc="${axe}" data-v="${o[0]}" title="${esc(o[2])}">${o[1]}</button>`).join("")}</div>`;
  return rang("Accroche ↔", seg("x", [["", "Auto", "Choisie toute seule, selon l'endroit où l'objet est posé"], ["g", "⇤", "Le bord gauche de sa section"], ["c", "↔", "Le milieu de sa section : il suit le contenu centré du site"], ["d", "⇥", "Le bord droit de sa section"], ["e", "⟷", "Étiré : ses marges à gauche et à droite ne changent pas, sa largeur suit celle de l'écran"]]), "Ce que l'objet suit quand l'écran est plus large ou plus étroit")
    + (large ? "" : rang("Accroche ↕", seg("y", [["", "Auto", "Choisie toute seule, selon l'endroit où l'objet est posé"], ["h", "⤒", "Le haut de sa section"], ["m", "↕", "Le milieu de sa section (une section haute comme l'écran)"], ["b", "⤓", "Le bas de sa section : une séparation reste sur sa frontière"]]), "Ce que l'objet suit quand sa section est plus haute ou plus basse"))
    + `<p class="petit" data-accdit></p>`;
}
const DIT_ACC = { g: "garde sa distance au bord gauche de sa section", c: "suit le milieu de sa section, comme le contenu du site", d: "garde sa distance au bord droit de sa section", e: "s'étire : ses marges à gauche et à droite ne changent pas", h: "le haut", m: "le milieu", b: "le bas" };
function champsAccroche() {           // montre l'accroche de l'objet choisi : en plein, celle choisie à la main ; soulignée, celle que « Auto » a prise
  const g = zoneAccroche(sel) ? geo() : null;
  panneau.querySelectorAll("[data-acc]").forEach(b => {
    const axe = b.dataset.acc, main = g && (g.accf || "").includes(axe), ici = g ? (axe === "x" ? g.acc || "g" : g.accy || "h") : "";
    b.classList.toggle("on", !!g && (main ? b.dataset.v === ici : b.dataset.v === ""));
    b.classList.toggle("choisi", !!g && !main && b.dataset.v === ici);
  });
  const p = panneau.querySelector("[data-accdit]");
  const t = g ? `Sur un écran plus large ou plus étroit, il ${DIT_ACC[g.acc || "g"]}. De haut en bas, il suit ${DIT_ACC[g.accy || "h"]} de sa section.` : "", aj = ajout();
  if (p && Zones.est(boiteDe(sel))) { p.textContent = g ? `Quand ${chezLui()} est plus large ou plus étroit, il ${DIT_ACC[g.acc || "g"]}.`.replace(/sa section/g, chezLui()).replace(", comme le contenu du site", "") : ""; return; }
  if (p) p.textContent = boiteDe(sel) ? (g ? `Quand sa boîte change de taille, il ${DIT_ACC[g.acc || "g"]}. De haut en bas, il suit ${DIT_ACC[g.accy || "h"]} de sa boîte.`.replace(/sa section/g, "sa boîte").replace(", comme le contenu du site", "") : "") : aj && fenDe(aj.dans) ? t.replace(/sa section/g, "sa fenêtre").replace(", comme le contenu du site", "").replace("Sur un écran plus large ou plus étroit", "Quand sa fenêtre change de largeur") : t;      // dans une fenêtre surgissante
}

/* ---------- le volet ---------- */
function peint() {
  etat(); signature = "";
  queueMicrotask(() => { Polices.suit(); Teintes.suit(); Degrades.suit(); Options.suit(); Formes.suit(); FormesEdit.suit(); Dessins.suit(); FormStudio.suit(); Habille.suit(); Diapo.montre(); SousTitres.suit(); });      // le volet une fois redessiné, leurs fenêtres suivent l'objet choisi (polices.js, degrades.js, formes.js…)
  suitFen();                           // la fenêtre surgissante de l'objet choisi s'ouvre dans la page (fenetres.js)
  peintCalques(); sousMenus(); datesMontrees(); VoletVu.suit(); Zones.marque();
  if (!doc) { panneau.innerHTML = ""; return; }
  if (jadis) { peintJadis(); return; }      // un enregistrement d'avant : le volet dit lequel, ce qui diffère d'aujourd'hui, et propose de le reprendre (historique.js)
  const e = sel && trouve(sel), a = ajout(), ou = NOMS_APPAREIL[appareil], n = sels.length;
  masques = Object.keys(P.el).filter(s => geoVu(s).hide && s !== "#mep-page" && trouve(s));
  perdus = Object.keys(P.el).filter(s => !estAjout(s) && !estSection(s) && !Pareils.est(s) && !P.el[s].partout && !vide(P.el[s]) && !trouve(s));
  const caches = masques.length ? groupe("masques", `Masqués sur ${ou}`, `<div class="fil">${masques.map((s, i) => `<button data-masque="${i}">${esc(P.el[s].alias || P.el[s].nom || nomDe(trouve(s)))}</button>`).join("")}</div><p class="petit">Cliquer pour retrouver l'objet, puis décocher « Masquer ». L'œil des calques fait la même chose.</p>`, true) : "";
  const alerte = perdus.length ? groupe("perdus", "Réglages perdus", `<p>La page a changé : ces réglages ne retrouvent plus leur élément.</p>${perdus.map((s, i) => `<div class="perdu"><span title="${esc(s)}">${esc(P.el[s].nom || s)}</span><button data-rattache="${i}"${e && !a ? "" : " disabled"} title="Donner ces réglages à l'objet choisi">Rattacher</button><button data-oublie="${i}">Retirer</button></div>`).join("")}`, true) : "";
  if (!e && mode === "edit" && jalonChoisi()) { peintJalon(); return; }      // un repère posé est choisi : sa place, ce qu'il suit, le retirer (regles.js)
  if (!e) {
    panneau.innerHTML = `<div class="entete"><span class="ic">✎</span><div><b>Rien de choisi</b><small>Cliquer sur un objet de la page ou sur un calque</small></div></div><div class="tr-barre">${Trouve.champ()}</div>${voletTablette([])}
      <div class="bloc"><p><b>Choisir</b> : un clic. Maj-clic : plusieurs. Glisser sur une zone vide : un cadre de sélection. ⌘-clic : l'objet juste derrière. Clic droit : le menu.</p>
      <p><b>Outils</b> : la barre à gauche de la page. Libre pour placer, Pousser pour écarter tout ce qui est dessous, Texte pour écrire d'un clic, Découper pour dessiner une forme, Main pour promener la page. Tout en bas, les Options.</p>
      <p><b>Déplacer</b> : glisser. Une section choisie se range entre les autres (⌘ : elle se pose librement). Des traits roses montrent les alignements et les écarts égaux ; ⌘ enfoncé les ignore, Maj garde la ligne droite. Flèches du clavier : pas à pas (Maj : par 10).</p>
      <p><b>Règles et repères</b> : le bouton 📏, en haut, ou Maj+R. Un repère se tire d'une règle ; les objets s'y aimantent. Les marges du site, en option : Maj+M.</p>
      <p><b>Taille et rotation</b> : les 8 poignées blanches, la poignée ronde. Le coin d'un texte grossit le texte.</p>
      <p><b>Écrire</b> : double-clic sur un texte.</p>
      <p><b>Zones</b> : une zone qui contient d'autres objets se choisit d'un clic, puis se glisse. Échap remonte à la zone qui contient l'objet.</p>
      <p><b>Boîtes</b> : dans « Ajouter ». Ce qu'on glisse sur une boîte entre dedans et bouge avec elle ; le glisser dehors l'en sort.</p>
      <p><b>Fonds</b> : une image de fond se choisit d'un clic et se recadre en la glissant. Quand une section ou une zone est choisie, ses fonds (image, vidéo) sont proposés en haut de ce volet.</p>
      <p><b>Réglages</b> : les icônes en haut de ce volet rangent les réglages par rubrique ; « Tout » les montre à la suite.</p>
      <div class="outils">${bouton("corps", "Régler toute la page")}${bouton("porteeFonds", "Fond des pages…", ' title="Le fond de toutes les pages, et celui des pages qui ont le leur"')}${bouton("boutsPages", "En-têtes et pieds…", ' title="L\'en-tête et le pied de page de chaque page : celui du site, le sien, ou aucun"')}${Teintes.la() ? bouton("teintes", "Couleurs du site…", ' title="Les couleurs et les polices du site, changées sur toutes les pages"') : ""}${bouton("raccourcis", "Raccourcis clavier", Teintes.la() ? "" : ' class="long"')}</div></div>` + (mode === "edit" && !fenId ? Marges.groupe() + groupeRegles() : "") + caches + alerte;
    branchePanneau(); brancheRegles(); Marges.branche(); Trouve.suit(); return;
  }
  const cs = win.getComputedStyle(e), it = P.el[sel] || {}, G = genre(e, a), corps = e === doc.body, fil = filDe(e), un = n === 1, S = un ? secDe(sel) : null;      // S : une section ajoutée
  const lettres = /^(texte|lien|bouton)$/.test(G), contient = /^(zone|section|page)$/.test(G) || !!(a && ELEMENTS[a.type] && ELEMENTS[a.type].texte), bords = geo().bords || {}, b = bords[cote] || {}, c = vueSurvol(it.c || {}), g = geo();
  fondsVus = un && !a && !corps && /^(section|zone)$/.test(G) ? fondsDe(sectionDe(e)).filter(x => x !== e) : [];      // une section ou une zone est choisie : ses fonds (image, vidéo) s'atteignent d'ici
  dansZone = un && !a && !corps && G === "zone" ? mediasDe(e) : [];      // une zone est choisie : ses propres images et vidéos d'abord, pour ne pas les confondre avec le fond de toute la section
  sepsVus = un && !a && !corps && G === "section" && !(S && S.fen) ? sepsDe(e) : null;      // une section est choisie : ses séparateurs aussi, et de quoi en poser un
  const polices = [...new Set([...doc.fonts].map(f => f.family.replace(/["']/g, "")))].sort();
  const O = un ? origineDe(sel) : null, retour = (grp, quoi) => O && O[grp] ? `<div class="outils">${bouton("dorigine", "↺ " + quoi + " du gabarit", ` data-v="${grp}" title="Oublier ces réglages : retrouver ce que le gabarit dessine"`)}</div>` : "";      // O : ce que le gabarit dessine pour cet objet (origine.js)
  const pages = pagesVersion(), chez = un ? chezLui() : "sa section";
  let h = Pareils.la() ? Pareils.entete(e, ou) : `<div class="entete"><span class="ic">${un ? icone(e, sectionDe(e) === e ? 0 : 1) : "⧉"}</span><div><b>${esc(un ? it.alias || nomDe(e) : Groupes.titre(Groupes.exact()))}</b><small>${un ? esc(nomDe(e)) + " · " + (estCopie(e) ? "copie · " : "") : Groupes.exact() ? `groupe de ${n} objets · ` : ""}réglages pour ${ou}${un && !a && !S && !corps && !Entetes.aPart(e) && (it.partout || (!P.el[sel] && communAuSite(e))) ? ", sur toutes les pages" : un && !a && ((P.com || {})[sel] || Entetes.aPart(e)) && !corps ? ", sur cette page" : ""}</small></div></div>${voletTablette(sels)}
    <div class="bloc">${un ? `<div class="fil">${fil.slice(-5).map(x => `<button data-fil="${fil.indexOf(x)}" class="${x === e ? "on" : ""}">${esc(nomDe(x))}</button>`).join("›")}</div>` : ""}
    ${dansZone.length ? `<div class="fil fonds" title="Les images et vidéos de cette zone : un clic pour en choisir une et la régler"><span>Dans cette zone</span>${dansZone.map((x, i) => `<button data-danszone="${i}" title="${esc(etiquette(x))}">${icone(x, 1)} ${esc(nomDe(x))}</button>`).join("")}</div>` : ""}
    ${fondsVus.length ? `<div class="fil fonds" title="Les images et vidéos posées derrière tout le contenu de la section, sur toute sa largeur : un clic pour en choisir une et la régler"><span>${G === "zone" ? "Fond de toute la section" : "Fond de la section"}</span>${fondsVus.map((x, i) => `<button data-fond="${i}">${icone(x, 1)} ${esc(nomDe(x))}</button>`).join("")}</div>` : ""}
    ${rangSeps()}${rangListes(un ? e : null)}
    ${corps ? "" : `<div class="outils cinq">${bouton("dupliquer", "⧉", ' title="Dupliquer (⌘D)"')}${bouton("suppr", a || S || !un || motRetrait(e) ? "🗑" : "◌", ` title="${S ? `Supprimer la ${S.fen ? "fenêtre" : "section"} et ce qu'elle contient` : a || !un ? "Supprimer" : motRetrait(e) || "Masquer sur " + ou} (⌫)"`)}${bouton("verrou", sels.every(verrou) ? "🔒" : "🔓", ' title="Verrouiller : l\'objet ne bouge plus (⌘L)"')}${bouton("parent", "⤴", ' title="Choisir la zone qui le contient (Échap)"' + (!Groupes.dessus() && ((a && !boiteDe(sel)) || S || !un) ? " disabled" : ""))}${bouton("zero", "↺", ' title="Remettre d\'origine : oublier tous les réglages de cet objet"' + (a || S ? " disabled" : ""))}</div>`}${un && !a && !S && !corps ? Pareils.bouton(e) : ""}${corps ? "" : Marges.note()}</div><!--rubriques-->`;
  if (n > 1) h += Groupes.volet();     // la place, la taille, l'angle de l'ensemble (groupes.js)
  if (un && !a && !corps) h += Entetes.groupeIci();      // l'en-tête, le pied de page : ce que cette page en fait (entetes.js)
  if (S && S.fen) h += groupesFen(e, it, g, ou);      // une fenêtre surgissante : sa place dans l'écran, ce qui l'ouvre et la ferme, son voile (fenetres.js)
  else if (S) h += groupe("section", "Section", `${num("Hauteur", "g.h", { u: "px", ph: Math.round(e.offsetHeight || 0), re: 1, aide: "Se règle aussi en tirant la poignée du bas de la section" })}
    ${num("Part de l'écran", "g.hv", { min: 10, max: 100, pas: 5, u: "%", aide: "Vide : la hauteur en pixels ci-dessus. 100 : la section prend toute la hauteur de l'écran du visiteur" })}
    ${actes("Ordre dans la page", "ordre", [["-1", "▲ Monter", "Passer avant la section du dessus"], ["1", "▼ Descendre", "Passer après la section du dessous"]])}
    ${g.y || g.x ? `<div class="rang"><label>Décalage</label><span class="petit">${[g.y ? Math.abs(g.y) + " px vers le " + (g.y < 0 ? "haut" : "bas") : "", g.x ? Math.abs(g.x) + " px sur le côté" : ""].filter(Boolean).join(", ")}</span>${bouton("recolle", "Recoller", ' title="La section revient toucher ses voisines"')}</div>` : ""}
    ${cocheAct("partout", it.partout, "Commune à toutes les pages (en-tête, pied de page)")}
    ${actes("Place", "placeSection", (it.partout ? [] : [["", "Libre", "Parmi les autres sections de la page : elle se glisse où on veut"]]).concat([["haut", "En-tête", "Tout en haut, avant le reste"], ["bas", "Pied de page", "Tout en bas, après le reste"]]))}
    ${coche("c.colle", "Reste en haut de l'écran quand la page défile")}
    <div class="outils">${bouton("plusSection", "＋ Section après")}${appareil === "m" ? bouton("empile", "Empiler ses objets", ' title="Range les objets de la section les uns sous les autres, centrés, dans l\'ordre où ils se lisent sur ordinateur"') : ""}</div>
    <p class="petit">Sa hauteur se règle à part ${ailleursQue(appareil)}. Fond, dégradé, image, bords tordus : plus bas.</p>`, true);
  else if (Parties.la()) h += Parties.place(e, g);      // une partie d'un module (mod-parties.js)
  else if (!corps) h += groupe("place", un ? "Place et taille" : "Chaque objet", `${un ? `${rangDansBoite()}<div class="barre6">${[["g", "⇤", "à gauche"], ["c", "↔", "au centre"], ["d", "⇥", "à droite"], ["h", "⤒", "en haut"], ["m", "↕", "au milieu"], ["b", "⤓", "en bas"]].map(x => `<button data-act="aligne" data-v="${x[0]}" title="Aligner ${x[2]} de sa zone">${x[1]}</button>`).join("")}</div>
    ${num("Position →", "g.x", { u: "px", aide: a ? "Depuis le bord gauche de " + chez : "Décalage depuis sa place d'origine" })}${num("Position ↓", "g.y", { u: "px", aide: a ? "Depuis le haut de " + chez : "Décalage depuis sa place d'origine" })}` : ""}
    ${num("Largeur", "g.w", { u: "px", ph: Math.round(e.offsetWidth || 0) })}${num("Hauteur", "g.h", { u: "px", ph: Math.round(e.offsetHeight || 0) })}
    ${un && hautChoix(a) ? coche("a.suit", "Sa section s'allonge et raccourcit avec lui") : ""}
    ${un && a && zoneAccroche(sel) ? reglagesAccroche() : ""}
    ${num("Rotation", "g.rot", { min: -180, max: 180, pas: 0.5, u: "°" })}${num("Échelle", "g.sc", { min: 0.1, max: 4, pas: 0.01 })}
    <div class="rang"><label>Miroir</label><div class="duo"><label><input type="checkbox" data-k="g.mh"> ↔ gauche-droite</label><label><input type="checkbox" data-k="g.mv"> ↕ haut-bas</label></div></div>
    ${num("Inclinaison ↔", "g.incx", { min: -60, max: 60, u: "°" })}${num("Inclinaison ↕", "g.incy", { min: -60, max: 60, u: "°" })}
    ${Espace.enVolume(g, c)}${un ? Espace.taille(e, a, g, G) : ""}
    ${!un ? "" : actes("Plan", "plan", [["avant", "⤒", "Premier plan (⇧⌘↑)"], ["devant", "↑", "Avancer d'un cran (⌘↑)"], ["derriere", "↓", "Reculer d'un cran (⌘↓)"], ["arriere", "⤓", "Arrière-plan (⇧⌘↓)"]])}
    ${num("Niveau", "g.z", { ph: cs.zIndex === "auto" ? "auto" : cs.zIndex, aide: "Plus le nombre est grand, plus l'objet passe devant" })}
    ${!a && un ? actes("Ordre dans la page", "ordre", [["-1", "▲ Monter", "Passer avant son voisin du dessus"], ["1", "▼ Descendre", "Passer après son voisin du dessous"]]) : ""}
    ${un ? Ranger.volet() : ""}`, true);
  if (un) h += Marges.section(e, G, it.c || {});      // une section « pleine largeur, avec marge » (plus-marges.js)
  if (un && a && a.type === "boite") h += groupeBoite(a);      // une boîte conteneur : ce qu'elle contient, ce qui en dépasse, son lien (boites.js)
  if (a && a.type === "ligne") h += groupeLigne(a);      // les lignes : voir lignes.js
  if (a && a.type === "separateur") h += groupeSepAjout(a);      // les séparateurs : voir separateurs.js
  else if (G === "sepsite") h += groupeSepSite(e, ou);
  if (un && !a && !Parties.la()) h += groupeCadreSite(e) + groupeFormulaire(e);      // une vidéo intégrée, un formulaire du site (elements-site.js)
  if (un && a) h += Styles.volet(a);   // ses styles tout faits (mod-styles.js)
  h += voletElement(a);                // les réglages propres à un élément tout fait (galerie, menu, formulaire…)
  if (un && a) h += Parties.volet(a);  // ses parties, une à une (mod-parties.js)
  if (G === "dessin") h += Dessins.volet();      // un dessin du site : ses couleurs, ses traits, ses pièces (dessins.js)
  if (G === "image") h += groupe("image", "Image", `<div class="outils">${bouton("photo", "Changer l'image…")}${recadrable(sel) ? bouton("recadre", "⌗ Recadrer…", ' title="Glisser l\'image dans son cadre, la zoomer, la rogner (ou double-clic sur l\'image)"') : ""}${atelierBoutons()}</div>
    ${!a && mediaDeFond(e) ? "" : reglagesForme(e, c, g)}
    ${champ("Description", a ? "a.alt" : "c.alt", e.getAttribute("alt") || "pour les personnes malvoyantes et Google")}
    ${choix("Remplissage", "c.fit", [["", "D'origine"], ["cover", "Remplir le cadre (rogne)"], ["contain", "Entière dans le cadre"], ["fill", "Étirée"], ["none", "Taille réelle"]])}
    ${num("Cadrage ↔", "c.posx", { min: 0, max: 100, u: "%" })}${num("Cadrage ↕", "c.posy", { min: 0, max: 100, u: "%" })}${zoomFond()}
    ${!a && bandeDe(e) ? num("Hauteur de la bande", "s.bande", { u: "px", aide: "La hauteur de la section dont cette image est le fond. Se règle aussi en tirant le bas du cadre en pointillés, sur la page" }) : ""}
    ${!a && mediaDeFond(e) ? `<p class="petit">Image de fond : tant qu'elle est choisie, glisser sur sa bande la recadre (à côté du contenu, s'il y en a dessus).</p>` : ""}
    ${!a && mediaDeFond(e) ? reglagesFond(e) : ""}
    ${a ? choix("Au clic", "a.clic", [["", "Suivre le lien, s'il y en a un"], ["agrandir", "Agrandir l'image en plein écran"]], true)
      + (a.data.clic === "agrandir" ? champ("Légende en plein écran", "a.legende", "facultative") : Medias.lien("a.href", a.data.href, champ("Lien au clic", "a.href", "contact.html ou https://…", "mep-pages")) + choixLienFen("a.href") + Medias.onglet("a", a.data.href, "Ouvrir le lien dans un nouvel onglet")) : ""}${recadreGrand(e)}
    ${Medias.image(e, a, c)}${a ? Gestes.volet(e, a, c, true) : ""}${a && a.data.href ? Medias.pression(c) : ""}
    <p class="petit">Couleurs, flou, noir et blanc : rubrique « Effets ». Bords tordus : rubrique « Découpe ».</p>`, true);
  if (G === "video") h += groupe("video", "Vidéo", `<div class="outils">${bouton("video", "Changer la vidéo…")}${recadrable(sel) ? bouton("recadre", "⌗ Recadrer…", ' title="Glisser la vidéo dans son cadre, la zoomer, la rogner (ou double-clic dessus)"') : ""}${atelierBoutons()}</div>
    ${!a && mediaDeFond(e) ? "" : reglagesForme(e, c, g)}
    ${choix("Remplissage", "c.fit", [["", "D'origine"], ["cover", "Remplir le cadre (rogne)"], ["contain", "Entière dans le cadre"]])}
    ${!a && e.tagName === "VIDEO" ? reglagesVideoSite(e) : ""}
    ${num("Cadrage ↔", "c.posx", { min: 0, max: 100, u: "%" })}${num("Cadrage ↕", "c.posy", { min: 0, max: 100, u: "%" })}${zoomFond()}
    ${!a && bandeDe(e) ? num("Hauteur de la bande", "s.bande", { u: "px", aide: "La hauteur de la section dont cette vidéo est le fond. Se règle aussi en tirant le bas du cadre en pointillés, sur la page" }) : ""}
    ${!a && mediaDeFond(e) ? `<p class="petit">Vidéo de fond : tant qu'elle est choisie, glisser sur sa bande la recadre (à côté du contenu, s'il y en a dessus).</p>` : ""}
    ${!a && mediaDeFond(e) ? reglagesFond(e) : ""}${Medias.video(e, null, c)}`, true);
  if (G === "lien" || G === "bouton") h += groupe("lien", "Lien", `${a && a.type === "bouton" ? rangBoutonSite(it) : ""}${Medias.lien(a ? "a.href" : "c.href", a ? a.data.href : c.href == null ? e.getAttribute("href") : c.href, champ("Adresse", a ? "a.href" : "c.href", e.getAttribute("href") || "contact.html ou https://…", "mep-pages")
      + `<div class="outils">${bouton("lienFichierHref", "Choisir un fichier…", ' title="Un document, une image ou une vidéo du site (PDF d\'un dossier de presse…)"')}</div>`)}
    ${choixLienFen(a ? "a.href" : "c.href")}
    ${Medias.onglet(a ? "a" : "c", a ? a.data.href : c.href == null ? e.getAttribute("href") : c.href)}${a ? "" : aBulle(c) ? "" : champ("Étiquette du navigateur", "c.bulle", e.getAttribute("title") || "")}
    ${Medias.lisLien(a ? a.data.href : c.href == null ? e.getAttribute("href") : c.href).t === "adresse" ? `<p class="petit">Une page du site (contact.html), une adresse complète, ou un fichier du site.</p>` : ""}`, true) + groupe("bouton", "Le bouton", (a && a.type === "bouton" ? Habille.ligne("bouton") : "") + Medias.symbole(e, a, c) + Gestes.volet(e, a, c) + Medias.arrivee(c) + Medias.pression(c));
  if (un && !a && !Parties.la()) h += groupeLienClic(e, G) + groupeCaches();      // un objet du site rendu cliquable (elements-site.js) ; ce qu'il ouvre ou ce qui le cache, et ses états (etats.js)
  if (lettres || contient) h += groupe("texte", contient ? (a ? "Texte (tout l'objet)" : "Texte (tout ce que contient la zone)") : "Texte", (corps ? porteeRang("body", "texte") : "") + (enTexte ? `<div class="riche">
      <button data-riche="bold" title="Gras"><b>G</b></button><button data-riche="italic" title="Italique"><i>I</i></button><button data-riche="underline" title="Souligné"><u>S</u></button><button data-riche="strikeThrough" title="Barré"><s>B</s></button>
      <button data-riche="insertUnorderedList" title="Liste à puces">•</button><button data-riche="insertOrderedList" title="Liste numérotée">1.</button><button data-riche="superscript" title="Exposant">x²</button><button data-riche="subscript" title="Indice">x₂</button>
      <button data-riche="removeFormat" title="Retirer la mise en forme du passage">∅</button><input type="color" data-riche-couleur title="Couleur du passage choisi"><button data-riche-lien title="Faire un lien du passage choisi">🔗</button></div>${Ecriture.passage()}${Vif.volet()}
      <div class="riche-lien" hidden><input type="text" placeholder="Adresse du lien (vide : retirer le lien)" list="mep-pages"><button>OK</button></div>
      <p class="petit">Choisir un passage dans le texte, puis un bouton. Échap ou un clic ailleurs termine.</p>` : lettres && !Pareils.la() ? `<p class="petit">Double-clic sur le texte pour l'écrire ; la mise en forme d'un passage (gras, couleur, lien, liste) paraît alors ici, avec de quoi insérer l'année ou la date du jour.</p>${Vif.note(e)}` : "")
    + `${rang("Style du site", `<select data-style-site title="Un style de texte du thème du site (bouton « Thème… ») : le changer là-bas change tous les textes qui le portent">${[["", "Aucun"]].concat(stylesTheme().map(x => [x.id, x.nom || x.id]), styleDe(sel) && !stylesTheme().some(x => x.id === styleDe(sel)) ? [[styleDe(sel), "(style retiré du thème)"]] : []).map(o => `<option value="${esc(o[0])}"${o[0] === styleDe(sel) ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`)}
    ${un && a && a.type === "texte" ? choix("Son rôle", "a.niv", [["", "Un texte"], ["1", "Le titre de la page"], ["2", "Un titre"], ["3", "Un sous-titre"]]).replace("<select", `<select title="Ce que Google et les lecteurs d'écran en comprennent : son allure ne change pas"`) : ""}
    ${choix("Police", "c.font", [["", "D'origine"]].concat(polices.map(p => [`"${p}"`, p]), [["Georgia,serif", "Georgia"], ["'Times New Roman',serif", "Times"], ["'Helvetica Neue',Arial,sans-serif", "Helvetica"], ["'Courier New',monospace", "Courier"], ["Impact,sans-serif", "Impact"]]))}<div class="outils">${bouton("polices", "Toutes les polices…", ' title="Les polices du logiciel et les vôtres, chacune écrite avec ses lettres"')}</div>
    ${num("Taille", "g.fs", { min: 6, max: 220, u: "px", ph: Math.round(parseFloat(cs.fontSize)) })}
    ${choix("Graisse", "c.gras", [["", "D'origine"], ["100", "Ultra-fin"], ["200", "Très fin"], ["300", "Fin"], ["400", "Normal"], ["500", "Moyen"], ["600", "Demi-gras"], ["700", "Gras"], ["800", "Très gras"], ["900", "Noir"]])}
    ${segs("Style", "c.ital", [["italic", "<i>Italique</i>"], ["normal", "Droit"]])}
    ${segs("Trait", "c.deco", [["underline", "<u>S</u>", "Souligné"], ["line-through", "<s>B</s>", "Barré"], ["overline", "‾", "Trait au-dessus"], ["none", "∅", "Aucun trait"]], true)}${Ecriture.trait(c, O)}
    ${segs("Casse", "c.maj", [["uppercase", "AB", "Tout en majuscules"], ["lowercase", "ab", "Tout en minuscules"], ["capitalize", "Ab", "Initiales en majuscules"], ["none", "∅", "Telle qu'écrite"]])}
    ${alignASoi(a) ?? segs("Alignement", "c.align", [["left", "⇤", "À gauche"], ["center", "↔", "Centré"], ["right", "⇥", "À droite"], ["justify", "≡", "Justifié"]])}
    ${num("Interligne", "g.lh", { min: 0.7, max: 3, pas: 0.05 })}${num("Entre les lettres", "c.ls", { min: -5, max: 40, pas: 0.1, u: "px" })}${num("Entre les mots", "c.ws", { min: -5, max: 60, pas: 0.5, u: "px" })}
    ${num("Retrait 1re ligne", "c.retrait", { u: "px" })}${couleur("Couleur", "c.color")}${un && !a && !Parties.la() && !c.color ? Teintes.bouton(hexRgb(cs.color)) : ""}
    ${repli("lettres", "Effet des lettres", Ecriture.effets(c), true)}${lettres && !corps && !contient && !Pareils.la() && !svRegle() ? Courbe.volet(c, e, un) : ""}
    ${sous("Ombre du texte")}${num("Décalage →", "c.ombt.x", { min: -40, max: 40, u: "px" })}${num("Décalage ↓", "c.ombt.y", { min: -40, max: 40, u: "px" })}${num("Flou", "c.ombt.f", { min: 0, max: 60, u: "px" })}${couleur("Couleur", "c.ombt.c")}
    ${retour("ombt", "Ombre des lettres")}${sous("Contour des lettres")}${num("Épaisseur", "c.contour.e", { min: 0, max: 12, pas: 0.5, u: "px" })}${couleur("Couleur", "c.contour.c")}${retour("contour", "Contour")}
    ${sous("Mise en colonnes")}${num("Colonnes", "c.cols", { min: 1, max: 6 })}${numTab("Colonnes", "c.colst", ["c.cols", 1], { min: 1, max: 6 })}${num("Colonnes, téléphone", "c.colsm", { min: 1, max: 6, suit: ["c.cols", 1], aide: "Vide : comme sur ordinateur" })}${num("Entre colonnes", "c.colg", { u: "px" })}
    ${choix("Retour à la ligne", "c.blanc", [["", "D'origine"], ["normal", "Automatique"], ["nowrap", "Tout sur une ligne"], ["pre-line", "Garder mes retours"]])}
    ${Ecriture.suite({ e, a, G, c, cs, contient, corps })}`, lettres);
  const sepa = (a && a.type === "separateur") || G === "sepsite";      // un séparateur : son fond remplit sa forme
  const propre = svRegle() ? (it.c || {})[svCle()] || {} : c, degMontre = !!(propre.deg && propre.deg.c1);      // un dégradé remplace la couleur : sa case ne se montre pas (au survol, une couleur peut encore venir à la place du dégradé de tous les jours)
  const coulArrive = svRegle() && svCle() === "sv" && !/^(lien|bouton)$/.test(G) ? Medias.arrivee(c, true) : "";      // au survol, la couleur du fond peut arriver d'un côté (plus-medias.js)
  h += groupe("fond", "Fond", `${corps ? porteeRang("body", "fond") : ""}${sepa ? `<p class="petit">Une image ou des textures dans la forme du séparateur. Sa couleur et son dégradé : rubrique « Séparateur ».</p>${c.bg ? couleur("Couleur derrière, dans tout le cadre", "c.bg") : ""}` : degMontre ? "" : couleur("Couleur", "c.bg") + coulArrive + (un && !a && !corps && !Parties.la() && !c.bg ? Teintes.bouton(hexRgb(cs.backgroundColor)) : "")}
    ${!sepa && O && (O.bgi || O.bg) && !c.bg && !c.bgi && !(c.deg && c.deg.c1) ? `<p class="petit">Le gabarit pose ici ${O.bgi === "img" ? "une image de fond" : O.bgi ? "un dégradé" : "cette couleur"}. Une couleur, un dégradé ou une image choisis ici le remplacent.</p><div class="outils">${bouton("sansfond", "Retirer le fond du gabarit")}</div>` : ""}
    ${sepa ? "" : blocDegrade(c, degMontre ? "Il remplace la couleur, qui revient si on le retire. Là où il est transparent, on voit ce qui est derrière l'objet." : "")}
    ${sous("Image de fond")}<div class="outils">${bouton("bgphoto", c.bgi ? "Changer l'image…" : "Choisir une image…")}${c.bgi ? bouton("bgretire", "Retirer") + atelierBoutons("c.bgi") : ""}</div>
    ${c.bgi ? `${choix("Taille", "c.bgs", [["", "Remplir (rogne)"], ["contain", "Entière"], ["auto", "Taille réelle"], ["taille", "Largeur choisie"]])}${c.bgs === "taille" ? num("Largeur", "c.bgsv", { min: 5, max: 300, u: "%" }) : ""}
      ${c.bgs === "taille" ? "" : num("Zoom", "c.bgz", { min: 20, max: 400, pas: 5, u: "%", ph: 100, aide: "Grossit ou réduit l'image autour du point de cadrage. En dessous de 100 %, elle peut ne plus couvrir tout le fond : la couleur ou le dégradé paraît autour" })}
      ${num("Cadrage ↔", "c.bgx", { min: 0, max: 100, u: "%" })}${num("Cadrage ↕", "c.bgy", { min: 0, max: 100, u: "%" })}
      ${choix("Répétition", "c.bgr", [["", "Une seule fois"], ["repeat", "En mosaïque"], ["repeat-x", "En frise horizontale"], ["repeat-y", "En frise verticale"]])}
      ${choix("Quand la page défile", "c.bga", [["", "Suit la page"], ["fixed", "Reste en place"]])}${c.bga === "fixed" ? aideFondFixe() : ""}${couleur("Voile par-dessus", "c.voile")}<p class="petit">Le voile est une couleur posée sur l'image : régler son opacité (la petite case en %).</p>` : ""}
    ${!sepa && !enSurvol && !c.bgtexte && un && Diapo.va(e, a, corps) ? Diapo.volet(c, corps) : ""}
    ${groupeTextures(c, O)}
    ${corps ? cocheZones(c) : sepa ? "" : coche("c.bgtexte", "Fond visible seulement à travers les lettres")}`, contient || G === "forme" || G === "boite");
  if (!enSurvol && !sepa && sels.every(s => { const x = s && trouve(s); return x && decorVa(x, genre(x, ajoutDe(s))); })) h += G === "forme" && c.dec && estDessin(c.dec.t) ? groupe("dessinanime", "Dessin animé", groupeDecorAnime(c, corps, G), true) : groupe("decoranime", "Décor animé", groupeDecorAnime(c, corps, G), aDecor(c) || contient);      // anime-decors.js
  const BD = Allure.bordure({ corps, tour: !corps && !sepa && !(a && a.type === "ligne") }), OM = Allure.ombres();      // les bordures et les ombres toutes faites, et les réglages en plus (plus-volet.js)
  h += groupe("bordure", "Bordure", `${corps ? porteeRang("body", "bordure") : ""}${BD.haut}${num("Épaisseur", "c.bd.e", { min: 0, max: 40, u: "px" })}${choix("Trait", "c.bd.s", [["", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"], ["groove", "En creux"], ["ridge", "En relief"]])}${couleur("Couleur", "c.bd.c")}
    <div class="rang"><label>Côtés</label><div class="duo cotes4">${[["h", "Haut"], ["d", "Droite"], ["b", "Bas"], ["g", "Gauche"]].map(x => `<label><input type="checkbox" data-k="c.bd.${x[0]}" data-faux="1"> ${x[1]}</label>`).join("")}</div></div>
    ${O && O.bd ? `<p class="petit">Le gabarit dessine ici une bordure : épaisseur 0 l'enlève.</p>` : ""}${retour("bd", "Bordure")}${BD.bas}`);
  h += groupe("coins", "Coins", `${num("Arrondi", "c.rayon", { min: 0, max: 200, u: "px" })}${quatre("Coin par coin", ["c.rayons.0", "c.rayons.1", "c.rayons.2", "c.rayons.3"], ["↖", "↗", "↘", "↙"])}${coche("c.rond", "Tout rond (cercle ou ovale)")}${corps || enSurvol || sepa || (refusForme() && !Parties.la()) || (a && a.type === "ligne") ? "" : Bords.coins(g)}`);
  if (!corps && !(a && a.type === "ligne")) h += groupe("fondus", "Bords fondus", Bords.fondus());      // plus-bords-volet.js
  h += groupe("ombre", "Ombre", `${corps ? porteeRang("body", "effets") : ""}${OM.haut}${num("Décalage →", "c.omb.x", { min: -80, max: 80, u: "px" })}${num("Décalage ↓", "c.omb.y", { min: -80, max: 80, u: "px" })}${num("Flou", "c.omb.f", { min: 0, max: 120, u: "px" })}${num("Étendue", "c.omb.e", { min: -40, max: 80, u: "px" })}${couleur("Couleur", "c.omb.c")}
    ${coche("c.omb.int", "Ombre à l'intérieur")}${coche("c.omb.forme", "Suivre la découpe (bords tordus, formes, images détourées)")}
    ${O && O.omb ? `<p class="petit">Le gabarit dessine ici une ombre : tout à 0 l'enlève.</p>` : ""}${retour("omb", "Ombre")}${OM.bas}`);
  h += groupe("effets", "Effets", `${num("Opacité", "c.op", { min: 0, max: 1, pas: 0.05 })}
    ${choix("Mélange avec le dessous", "c.mel", [["", "Normal"]].concat(O && O.mel ? [["normal", "Normal (sans le mélange du gabarit)"]] : [], [["multiply", "Produit (fonce)"], ["screen", "Écran (éclaircit)"], ["overlay", "Incrustation"], ["darken", "Obscurcir"], ["lighten", "Éclaircir"], ["color-dodge", "Densité −"], ["color-burn", "Densité +"], ["hard-light", "Lumière crue"], ["soft-light", "Lumière douce"], ["difference", "Différence"], ["exclusion", "Exclusion"], ["hue", "Teinte"], ["saturation", "Saturation"], ["color", "Couleur"], ["luminosity", "Luminosité"]]))}
    ${O && O.masque ? coche("c.sansmasque", "Retirer le masque du gabarit (le fondu ou la découpe posés sur l'objet)") : ""}
    ${sous("Filtres")}${num("Luminosité", "c.fil.lum", { min: 0, max: 200, u: "%" })}${num("Contraste", "c.fil.con", { min: 0, max: 200, u: "%" })}${num("Saturation", "c.fil.sat", { min: 0, max: 300, u: "%" })}
    ${num("Noir et blanc", "c.fil.gris", { min: 0, max: 100, u: "%" })}${num("Sépia", "c.fil.sep", { min: 0, max: 100, u: "%" })}${num("Teinte décalée", "c.fil.teinte", { min: 0, max: 360, u: "°" })}${num("Négatif", "c.fil.inv", { min: 0, max: 100, u: "%" })}${num("Flou", "c.fil.flou", { min: 0, max: 40, pas: 0.5, u: "px" })}
    ${retour("fil", "Filtres")}${num("Flou de ce qui est derrière", "c.bflou", { min: 0, max: 40, u: "px", aide: "Effet verre dépoli : il faut un fond en partie transparent" })}
    ${corps ? "" : Allure.reflet()}
    ${groupeRetouches(c)}`, G === "image" || G === "video");
  h += groupeDecors(O);                // les décors que le gabarit ajoute à cet objet (origine.js)
  const anim = !corps && !(S && S.fen) ? groupe("anim", "Animation", groupeAnim(it, O)) : "";      // une fenêtre surgissante a sa propre apparition (groupe « Apparition »)
  if (lettres && lettresVa(e, a, G)) h += groupe("lettres", "Lettre par lettre", groupeLettres(it, e));      // ses lettres bougent une à une (anime-textes.js)
  if (un && !a && !corps && !Parties.la()) h += groupeScripts(e);      // l'animation que le script du gabarit lui donne : la couper (elements-site.js)
  if (O && O.anim) h += anim;          // un objet que le gabarit fait bouger : son animation d'abord
  if (!enSurvol && sels.every(s => { const x = s && trouve(s); return photoVa(x, x && genre(x, ajoutDe(s))); })) h += groupe("photovive", "Photo vivante", groupePhoto(c), aPhoto(c));      // l'image se plie, glitche, coule… (anime-photos.js)
  if (!corps && !enSurvol && !sepa && sels.every(s => { const x = s && trouve(s); return suiteVa(x, x && genre(x, ajoutDe(s))); })) h += groupe("arrivee", "L'arrivée de la section", groupeSuite(c), aArrivee(c));      // elle se déplie, s'ouvre, prend la place de celle d'avant (anime-suites.js)
  if (corps && !enSurvol) h += groupe("filpage", "Le fil de la page", porteeRang("body", "filp") + groupeFil(c), aFil(c));      // un fil se tend du haut en bas quand on défile (anime-fils.js)
  if (!enSurvol && !sepa) h += groupesSouris(c, corps, S);      // l'objet répond à la souris, une lumière la suit, le curseur change (anime-souris-volet.js)
  if (!corps && !(un && estRevele(sel))) h += groupe("survol", "Au survol de la souris", `${boutonSurvol()}<p class="petit">Ce qui change quand la souris passe sur l'objet.</p>${couleur("Couleur du texte", "c.sv.color")}${couleur("Fond", "c.sv.bg")}${couleur("Bordure", "c.sv.bdc")}
    ${num("Opacité", "c.sv.op", { min: 0, max: 1, pas: 0.05 })}${num("Grossit", "c.sv.sc", { min: 0.5, max: 2, pas: 0.01 })}${num("Glisse →", "c.sv.dx", { min: -60, max: 60, u: "px" })}${num("Glisse ↓", "c.sv.dy", { min: -60, max: 60, u: "px" })}${num("Tourne", "c.sv.rot", { min: -45, max: 45, u: "°" })}
    ${num("Luminosité", "c.sv.lum", { min: 0, max: 200, u: "%" })}${choix("Trait", "c.sv.deco", [["", "Inchangé"], ["underline", "Souligné"], ["none", "Aucun"]])}
    ${sous("Ombre au survol")}${num("Décalage ↓", "c.sv.omb.y", { min: -40, max: 60, u: "px" })}${num("Flou", "c.sv.omb.f", { min: 0, max: 80, u: "px" })}${couleur("Couleur", "c.sv.omb.c")}
    ${sous("Passage")}${casesPassage()}`);
  if (!corps && !S && un && !enSurvol) h += groupe("infobulle", "Bulle au survol", Objets.bulle(c));      // plus-objets-volet.js
  if (!corps && un && !estSection(sel) && !fenDe(sel)) h += groupeRevele();      // n'apparaître qu'au survol d'un autre objet (survol.js)
  if (!(O && O.anim)) h += anim;
  if (!corps) h += groupe("bords", "Bords tordus et forme", `${choix("Forme", "g.forme", [["", "Aucune (bords ci-dessous)"]].concat(O && O.decoupe && !/^inset\(0(px)?\)$/.test(O.decoupe) ? [["sans", "Sans découpe (retirer celle du gabarit)"]] : [], g.tr ? [["perso", Formes.deLaBanque(g.tr) ? "De la banque : " + Formes.deLaBanque(g.tr).nom : "Dessinée à la main"]] : [], Object.keys(FORMES).map(k => [k, FORMES[k][0]])))}
    ${g.forme === "sans" ? `<p class="petit">La découpe que le gabarit donnait à cet objet est retirée, sur ${ou}. Pour la retrouver, remettre « Aucune ».</p>` : g.forme ? (g.forme === "perso" ? reglagesTrace(g.tr || {}) : "") + `<p class="petit">La forme découpe l'objet entier. Pour tordre un bord à la main, remettre « Aucune ».</p>` : `<div class="cotes">${COTES.map(x => `<button data-cote="${x}" class="${x === cote ? "on" : ""} ${bords[x] && bords[x].type && bords[x].type !== "droit" ? "plein" : ""}">${x[0].toUpperCase() + x.slice(1)}</button>`).join("")}</div>
    ${choix("Tracé", "b.type", [["", "Droit"], ["penche", "Penché"], ["main", "À la main"], ["zigzag", "Zigzag"], ["vague", "Vague"], ["libre", "Libre (points à glisser)"]])}
    ${b.type && b.type !== "libre" ? num("Pente", "b.inc", { min: -200, max: 200, u: "px" }) : ""}
    ${/main|zigzag|vague/.test(b.type) ? num("Creux", "b.amp", { min: 0, max: 150, u: "px" }) + num("Nombre", "b.n", { min: 1, max: 30 }) : ""}
    ${b.type === "main" ? bouton("graine", "Autre tracé au hasard") : ""}
    ${b.type === "libre" ? bouton("point", "Ajouter un point") + `<p class="petit">Glisser les points jaunes sur la page. Double-clic sur un point pour le retirer.</p>` : ""}`}
    ${refusForme() ? "" : `<div class="outils">${bouton("dessineForme", g.forme === "perso" ? "✎ Reprendre ses points" : "✎ Dessiner la forme", ` title="Des points à tirer sur le contour de l'objet, à partir de la forme qu'il a maintenant (outil « Découper », C)"`)}${boutonsFormes()}${g.forme === "perso" ? bouton("retireForme", "Retirer la découpe") : ""}</div>`}`, G === "section" || G === "forme");
  if (!a && !corps) h += groupe("marges", "Marges", `${quatre("Autour (dehors)", ["g.mt", "g.mr", "g.mb", "g.ml"], [parseInt(cs.marginTop) || 0, parseInt(cs.marginRight) || 0, parseInt(cs.marginBottom) || 0, parseInt(cs.marginLeft) || 0])}
    ${quatre("Dedans", ["g.pt", "g.pr", "g.pb", "g.pl"], [parseInt(cs.paddingTop) || 0, parseInt(cs.paddingRight) || 0, parseInt(cs.paddingBottom) || 0, parseInt(cs.paddingLeft) || 0])}${num("Dedans, partout", "g.pad", { u: "px" })}
    ${num("Hauteur minimale", "g.minh", { u: "px" })}<p class="petit">En pixels : haut, droite, bas, gauche. Vide : la valeur d'origine (en gris).</p>`);
  else if (a) h += groupe("marges", "Marge intérieure", num("Dedans, partout", "g.pad", { u: "px" }) + quatre("Côté par côté", ["g.pt", "g.pr", "g.pb", "g.pl"]));
  if (corps) h += Entetes.groupePage() + groupesNavigation(c);      // entetes.js, navigation.js
  h += groupe("affichage", "Affichage", `${corps ? porteeRang("body", "plus") : ""}${corps || (tientTout(e) && !geo().hide) ? "" : un && !S && otee(e) ? `<div class="fil">${bouton("remet", "↺ Remettre dans la page", ' title="Cet objet a été retiré de la page, sur tous les écrans"')}</div>` : coche("g.hide", S && S.fen ? "Ne s'ouvre pas sur " + ou : "Masquer sur " + ou)}
    ${un && !a && !corps && !Parties.la() && auMenu(e) ? `<div class="outils">${bouton("menuQuand", "Liens ou ☰, selon l'écran…", ' title="Sur quels écrans le bouton ☰ remplace les liens de ce menu"')}</div>` : ""}
    ${a && !boiteDe(sel) && !fenDe(a.dans) ? cocheAct("libre", a.libre, "Peut dépasser de sa section et passer par-dessus") : ""}
    ${!un || S || corps || Parties.la() || boiteDe(sel) || copieAutour(e) ? "" : a ? cocheAct("partout", it.partout, "Valable sur toutes les pages") : Entetes.aPart(e) ? Entetes.note() : porteeRang(sel)}
    ${un && !corps && !Parties.la() ? reglagesFixe(g, ou) : ""}
    ${G === "boite" ? "" : choix("Ce qui dépasse", "c.dep", [["", "D'origine"], ["visible", "Reste visible"], ["hidden", "Est coupé"], ["auto", "Défile dans le cadre"]])}
    ${choix("Curseur", "c.curseur", [["", "D'origine"], ["pointer", "Main (cliquable)"], ["default", "Flèche"], ["zoom-in", "Loupe"], ["grab", "Main ouverte"], ["crosshair", "Croix"], ["not-allowed", "Interdit"]].concat(Espace.CURSEURS, [["none", "Aucun"]]))}${Espace.curseur(c)}${corps || (S && S.fen) ? "" : Espace.quand(c)}`);
  h += groupe("avance", "Avancé", `<div class="rang seul"><label>CSS libre pour cet objet</label></div><textarea data-k="c.css" rows="3" spellcheck="false" placeholder="letter-spacing: .2em; text-wrap: balance;"></textarea>
    <p class="petit">Pour Claude ou les curieux : n'importe quelle règle CSS, séparées par des points-virgules.</p><p class="petit repere" title="Le repère de cet objet dans la page">${esc(sel)}</p>`);
  h += `<datalist id="mep-pages">${pages.map(p => `<option value="${esc(p)}">`).join("")}${optionsLiensFen()}</datalist>` + caches + alerte;
  const E = a && ELEMENTS[a.type];
  h = h.replace("<!--rubriques-->", barreRubriques(h, S && S.fen ? ["❐", "Fenêtre"] : E ? [E.ic || "✦", E.nom] : G === "image" ? ["▣", "Image"] : G === "video" ? ["▶", "Vidéo"] : / data-g="(w-dessin|dessinanime)"/.test(h) ? ["✎", "Dessin"] : a && a.type === "ligne" ? ["〰", "Ligne"] : a && a.type === "boite" ? ["⊡", "Boîte"] : (a && a.type === "separateur") || G === "sepsite" ? ["◣", "Séparateur"] : nomContenu(un && !a ? e : null, h)));
  genreVu = n > 1 ? "plusieurs" : S && S.fen ? "fen" : G;
  const haut = panneau.scrollTop; panneau.innerHTML = h; rangeRubriques(); panneau.scrollTop = haut;
  marqueSurvol(); branchePanneau(); Parties.branche(); OngletsPlus.branche(); TableauPlus.branche(); Styles.branche(); champs(); Trouve.suit();      // le bandeau du mode Survol a ses cases : elles se branchent avec les autres
}
/* La valeur d'une case laissée vide (« d'origine ») quand ce n'est pas 0 : son curseur s'y range, un glissé sur la case en part (cases.js). */
const COURBES_SURVOL = [["", "Douce"], ["linear", "Régulière"], ["ease-in", "Démarre lentement"], ["ease-out", "Finit lentement"], ["cubic-bezier(.34,1.56,.64,1)", "Avec rebond"]];
const DEPART = { "c.zoom": 100, "g.sc": 1, "c.op": 1, "c.posx": 50, "c.posy": 50, "c.bgx": 50, "c.bgy": 50, "c.bgz": 100, "c.fil.lum": 100, "c.fil.con": 100, "c.fil.sat": 100, "c.fxf": 100, "c.sv.sc": 1, "c.sv.lum": 100, "c.sv.op": 1, "c.deg.a": 180, "c.deg.x": 50, "c.deg.y": 50, "c.deg.p3": 100, "c.sv.duree": 200, "a.vides": 1.4, "g.lh": 1.4 };
function departCase(i) {              // i : une case à chiffre du volet, ou son curseur
  const c = i.type === "range" ? i.nextElementSibling : i;
  if (c && c.dataset && c.dataset.or != null && !isNaN(+c.dataset.or)) return +c.dataset.or;      // la valeur que le gabarit donne à cet élément (origine.js)
  if (i.dataset.k in DEPART) return DEPART[i.dataset.k];
  return parseFloat(c && c.placeholder) || 0;
}
function suivent() {                  // les cases qui suivent un autre réglage tant qu'elles sont vides (celles de tablette suivent l'ordinateur) montrent sa valeur
  panneau.querySelectorAll("[data-suit]").forEach(i => {
    const v = lire(i.dataset.suit), c = panneau.querySelector(`input[type=number][data-k="${i.dataset.suit}"]`), d = c && c.dataset.or ? c.dataset.or : i.dataset.suitd;      // sans réglage : ce que le gabarit dessine (origine.js), sinon la valeur de départ de l'élément
    i.placeholder = +((v == null || v === "" ? +d : +v) * (+i.dataset.suitk || 1)).toFixed(1);
  });
}
function champs() {                   // remet les valeurs dans les cases sans reconstruire le volet
  poseOrigines();                      // d'abord ce que le gabarit dessine : les cases vides le montrent (origine.js)
  suivent();
  panneau.querySelectorAll("[data-k]").forEach(i => {
    if (i === document.activeElement) return;
    let v = lire(i.dataset.k);
    if (svRegle()) { const m = cheminSv(i.dataset.k), herite = v == null && !!m && m !== i.dataset.k; if (herite) v = lireIci(i.dataset.k); i.classList.toggle("sv-herite", herite && v != null); }      // sans réglage de survol : la valeur normale, en pâle
    if (i.tagName === "I") { if (i.classList.contains("liee")) { const l = couleurLiee(v), m = couleurLiee(i.dataset.c); i.classList.toggle("on", !!l && l.id === m.id); } return; }
    if (i.tagName === "BUTTON") i.classList.toggle("on", v != null && String(v) === i.dataset.v);
    else if (i.type === "checkbox") i.checked = i.dataset.faux ? (v == null && i.dataset.or != null ? i.dataset.or === "1" : v !== false) : !!v;
    else if (i.type === "color") i.value = hexCouleur(v) || (i.dataset.or || "").slice(0, 7) || "#9781ff";
    else if (i.type === "range") { const x = v == null ? departCase(i) : v; etendCurseur(i, x); i.value = x; }
    else if (i.type === "number" && typeof v === "number" && v % 1 && !(+i.step < 1)) i.value = +v.toFixed(Math.abs(v) >= 100 ? 0 : 1);      // une valeur posée à la souris garde sa finesse ; la case, étroite, en montre l'essentiel
    else i.value = v == null ? "" : i.dataset.html ? brut(v) : v;      // un texte mis en forme se montre ici sans ses balises
  });
  panneau.querySelectorAll("[data-alpha]").forEach(i => { if (i === document.activeElement) return; i.value = alphaCouleur(lire(i.dataset.alpha)); });
  champsAccroche(); jeuCadrage(); pointsSurvol(); pointsReplis();
  const S = secDe(sel);
  panneau.querySelectorAll('[data-act="placeSection"]').forEach(b => b.classList.toggle("on", !!S && (S.place || "") === b.dataset.v));
  if (!S && sel) panneau.querySelectorAll('input[data-act="partout"]').forEach(c => { c.checked = !!(P.el[sel] || {}).partout; });
  porteeAJour();                       // « Vaut pour » : toutes les pages, ou celle-ci (portee.js)
}
function changeMedia(src, garde, media) {      // une autre image ou une autre vidéo à la place de celle de l'objet choisi ; garde : le cadrage va encore (la même, retouchée) ; media : sa fiche, quand on l'a
  const a = ajout(), c = a ? a.data : item(true).c, e = mediaDe(trouve(sel)); c.src = src;
  if (e && e.tagName === "VIDEO") { if (media && media.affiche && c.poster) c.poster = "../" + media.affiche; }
  else { if (!a && grandeDuSite(e)) c.full = grandFichier(src); else delete c.full; if (!garde) delete c.cag; }      // une vignette du site : l'image ouverte en grand change avec elle ; un cadrage fait pour l'ancienne image ne va plus
  if (!garde) ["posx", "posy", "zoom"].forEach(k => delete item(true).c[k]); rendu(); valide(); peint();
}
function branchePanneau() {
  const q = s => panneau.querySelectorAll(s), pour = sel;      // une case de l'ancien volet qui se valide après coup (elle avait encore la main) ne règle pas le nouvel objet choisi
  q("[data-k]").forEach(i => {
    const k = i.dataset.k;
    if (i.tagName === "I") {
      i.onclick = () => {
        const lie = i.classList.contains("liee"), a = lie ? alphaCouleur(lire(k)) : "";      // une couleur du thème : elle suivra le thème ; l'opacité déjà choisie est gardée
        if (lie) fixeTheme();
        ecrire(k, lie && a !== "" ? avecAlpha(i.dataset.c, a) : i.dataset.c); rendu(); valide(); champs();
      };
      return;
    }
    if (i.tagName === "BUTTON") { i.onclick = () => { const v = lire(k); ecrire(k, v != null && String(v) === i.dataset.v ? undefined : i.dataset.v); rendu(); valide(); if (i.dataset.re) peint(); else champs(); }; return; }
    const valeur = () => {
      if (i.type === "checkbox") return i.dataset.faux ? (i.checked ? undefined : false) : i.checked || undefined;
      if (i.type === "color") { const v = lire(k) || i.dataset.or || "", l = couleurLiee(v); return l && l.a != null ? avecAlpha(i.value, l.a) : i.value + (/^#[0-9a-f]{8}$/i.test(v) ? v.slice(7) : ""); }   // garde l'opacité déjà choisie
      return i.dataset.n ? (i.value === "" ? undefined : parseFloat(i.value)) : i.dataset.html ? riche(i.value) : i.value;
    };
    const pose = () => { ecrire(k, valeur()); rendu(); };
    i.oninput = () => { if (sel !== pour) return; pose(); if (adopte) { adopte = false; champs(); } if (k === "c.zoom") jeuCadrage(); q(`[data-k="${k}"]`).forEach(j => { if (j !== i && /^(number|range|text)$/.test(j.type) && j.tagName === "INPUT") { const x = i.value === "" && j.type === "range" ? departCase(j) : i.value; if (j.type === "range") etendCurseur(j, +x); j.value = x; } }); if (ENS.test(k) || panneau.querySelector(`[data-suit="${k}"]`)) champs(); };
    i.onchange = () => { if (sel !== pour) return; pose(); if (ENS.test(k)) Groupes.pose(); else if (GEO.test(k) && accroches(sels.length ? sels : [sel])) rendu(); valide(); if (REPEINT.test(k) || i.dataset.re || k === "ens.nom") peint(); else if (GEO.test(k) || ENS.test(k) || adopte) champs();
      if (i.type === "range" && i.isConnected) { const x = +i.value; etendCurseur(i, x); i.value = x; }      // lâché au bout : la prochaine prise ira plus loin
      adopte = false; if (i.dataset.n && i.type === "number" && i.value === "") { const v = lire(k); if (v != null) i.value = v; } };      // une case vidée qui est revenue à la valeur du gabarit la montre
  });
  q("[data-alpha]").forEach(i => {     // l'opacité d'une couleur : deux chiffres de plus au bout de la couleur
    const k = i.dataset.alpha, pose = () => {
      const or = panneau.querySelector(`input[type=color][data-k="${k}"]`), neuf = avecAlpha(lire(k) || (or && or.dataset.or) || "", i.value === "" ? 100 : Math.max(0, Math.min(100, +i.value))); if (neuf == null) return;      // sans réglage encore : l'opacité se pose sur la couleur du gabarit
      ecrire(k, neuf); rendu();
    };
    i.oninput = () => { if (sel === pour) pose(); }; i.onchange = () => { if (sel === pour) { pose(); valide(); } };
  });
  q("[data-plieg]").forEach(t => t.onclick = () => {
    const s = t.parentElement, ferme = s.classList.toggle("plie");
    if (s.dataset.r && OPT.volet !== "tout") return;      // sous une icône : replié pour le moment seulement
    plisG[s.dataset.g] = !ferme; try { localStorage.setItem("mep-groupes", JSON.stringify(plisG)); } catch (e) {}
  });
  q("[data-rub]").forEach(b => b.onclick = () => {      // une icône de rubrique : seule cette rubrique s'affiche ; « Tout » : la liste entière
    const r = b.dataset.rub, etait = OPT.volet === "tout"; Trouve.vide(true);
    if (r === "tout") { if (!etait) { regleOption("volet", "tout"); peint(); } return; }
    rubChoisie[genreVu] = r; avantEcrire = null;
    if (etait) { regleOption("volet", ""); peint(); } else rangeRubriques(true);
  });
  q("[data-fil]").forEach(b => b.onclick = () => choisit(filDe(trouve(sel))[+b.dataset.fil], false, true));
  [["fond", fondsVus], ["danszone", dansZone]].forEach(([k, l]) => q(`[data-${k}]`).forEach(b => {      // le nom survolé, l'objet s'encadre dans la page : on voit lequel c'est avant de cliquer
    const x = l[+b.dataset[k]];
    b.onclick = () => { survol = null; if (x && x.isConnected) { choisit(x, false, true); montre(x); } };
    b.onmouseenter = () => { survol = x && x.isConnected && mode === "edit" ? x : null; }; b.onmouseleave = () => { survol = null; };
  }));
  q("[data-cote]").forEach(b => b.onclick = () => { cote = b.dataset.cote; peint(); });
  q("[data-masque]").forEach(b => b.onclick = () => { finTexte(); sel = masques[+b.dataset.masque]; sels = [sel]; cote = "haut"; plisG.affichage = true; rubVoulue = "plus"; peint(); });
  q("[data-oublie]").forEach(b => b.onclick = () => { delete P.el[perdus[+b.dataset.oublie]]; valide(); peint(); });
  q("[data-rattache]").forEach(b => b.onclick = () => {   // les réglages perdus passent à l'objet choisi
    const vieux = perdus[+b.dataset.rattache], it = P.el[vieux], e = trouve(sel);
    if (!it || !e) return;
    delete P.el[vieux]; delete P.el[sel]; rendu();          // l'objet retrouve d'abord son état d'origine, pour le mesurer
    drapeaux(it, e); delete it.rg; noteRangee(it, e); P.el[sel] = it; rendu(); valide(); peint();
  });
  const fait = {
    corps: () => choisit(doc.body), teintes: () => Teintes.ouvre(), teinte: ev => Teintes.ouvre(ev.currentTarget.dataset.v), raccourcis, dupliquer, suppr: supprimer, verrou: verrouille, grouper, degrouper,
    tabAuto: () => versAuto(sels), tabToutAuto: () => versAuto(reglesTablette()),
    parent: () => { if (Groupes.remonte()) return; const e = trouve(sel); if (e && e.parentElement && e.parentElement !== doc.documentElement) choisit(e.parentElement, false, true); },
    retourne: ev => Groupes.retourne(ev.currentTarget.dataset.v), propEns: ev => { regleOption("propEns", ev.currentTarget.checked ? undefined : 0); },
    recolle: () => { recolle(trouve(sel)); chaqueGeo(P.el[sel], g => { delete g.x; }); if (P.el[sel] && vide(P.el[sel])) delete P.el[sel]; rendu(); valide(); peint(); },
    zero: () => { porteeOublie(sel); rendu(); valide(); peint(); },
    aligne: ev => aligne(ev.currentTarget.dataset.v), plan: ev => plan(ev.currentTarget.dataset.v), ordre: ev => ordre(+ev.currentTarget.dataset.v),
    repartit: ev => repartit(ev.currentTarget.dataset.v), meme: ev => memeTaille(ev.currentTarget.dataset.v),
    accx: ev => regleAccroche("x", ev.currentTarget.dataset.v), accy: ev => regleAccroche("y", ev.currentTarget.dataset.v),
    partout: ev => {
      const it = item(true), a = ajout(), hote = a ? secDe(a.dans) : null;
      if (secDe(sel)) { Entetes.partage(sel, ev.target.checked); return; }
      if (hote && hote.fen) { ev.target.checked = !!it.partout; dit(hote.partout ? "Cet objet est dans une fenêtre commune à toutes les pages : il l'est avec elle." : "Cet objet est dans une fenêtre propre à cette page. Pour qu'elle s'ouvre partout : la choisir, « Sur toutes les pages du site »."); return; }
      if (hote) { ev.target.checked = !!it.partout; dit(hote.partout ? "Cet objet est dans une section commune à toutes les pages : il l'est avec elle." : "Cet objet est dans une section propre à cette page. Pour qu'il paraisse partout : rendre sa section commune à toutes les pages."); return; }
      if (ev.target.checked) { it.partout = true; if (a) a.partout = true; } else { delete it.partout; if (a) delete a.partout; }
      if (a) suitPartage(sel);          // une boîte emmène ce qu'elle contient
      valide(); peintCalques();
    },
    placeSection: ev => { const x = secDe(sel); if (!x) return; placeSection(x, ev.currentTarget.dataset.v); rendu(); valide(); peint(); const n = trouve(sel); if (n) montre(n); },
    plusSection: () => ajouteSection(), empile: () => empileSection(sel),
    libre: ev => {                      // passer du calque de la page à l'intérieur de la section, sans bouger
      const a = ajout(), it = item(true);
      if (ev.target.checked) { a.libre = true; chaqueGeo(it, g => { g.ancre = g.ancre || a.dans; }); }
      else { a.dans = geoVu(sel).ancre || a.dans; delete a.libre; chaqueGeo(it, g => { delete g.ancre; }); }
      rendu(); valide(); peint();
    },
    graine: () => { ecrire("b.graine", 1 + Math.floor(Math.random() * 9999)); rendu(); valide(); },
    point: () => { const b = geo(true).bords[cote], p = (b.pts = b.pts || []).slice().sort((x, y) => x[0] - y[0]); let m = 0, t = 0.5; for (let i = 1; i < p.length; i++) if (p[i][0] - p[i - 1][0] > m) { m = p[i][0] - p[i - 1][0]; t = (p[i][0] + p[i - 1][0]) / 2; } b.pts.push([+t.toFixed(3), 25]); rendu(); valide(); },
    photo: () => choisirPhoto(src => changeMedia(src)), video: () => choisirVideo(src => changeMedia(src)),
    bgphoto: () => choisirPhoto(src => { ecrire("c.bgi", src); rendu(); valide(); peint(); }),
    bgretire: () => { ["bgi", "bgs", "bgsv", "bgx", "bgy", "bgz", "bgn", "bgr", "bga", "voile", "dia"].forEach(k => ecrire("c." + k, undefined)); rendu(); valide(); peint(); },
    polices: () => fenetrePolices(), degradeOuvre: () => Degrades.fenetre(DEGRADE_FOND),
    degrade: () => { const c1 = estSep(trouve(sel)) && couleurSep() || "#9781ff", d = accentsTheme({ c1, c2: /^(#ed11ff|var\(--mep-c5\b.*)$/i.test(c1) ? "#9781ff" : "#ed11ff" }); ecrire("c.deg.c1", d.c1); ecrire("c.deg.c2", d.c2); rendu(); valide(); peint(); Degrades.fenetre(DEGRADE_FOND); },
    degretire: () => { sels.forEach(s => { const it = P.el[s], q = svCle(s), c = it && it.c && (svRegle(s) ? it.c[q] : it.c); if (c) delete c.deg; if (svRegle(s) && it && it.c && it.c[q] && !plein(it.c[q])) { delete it.c[q]; if (q === "svx") lieSvx(s); } }); rendu(); valide(); peint(); },
    sansfond: () => { ecrire("c.bg", "#00000000"); rendu(); valide(); peint(); },      // le fond que le gabarit dessinait (couleur, dégradé, image) s'en va
    dorigine: ev => { const g = ev.currentTarget.dataset.v; sels.forEach(s => { const it = P.el[s]; if (it && it.c) { delete it.c[g]; if (g === "omb") delete it.c.ombs; } }); rendu(); valide(); champs(); },      // la bordure, l'ombre, les filtres… du gabarit reviennent
  };
  Object.assign(fait, FAITS_ELEMENTS, FAITS_ANIM, FAITS_LETTRES, FAITS_FEN, FAITS_SEP, FAITS_LIGNE, FAITS_SURVOL, FAITS_FORME, FAITS_DECOUPE, Formes.FAITS, FAITS_RECADRE, FAITS_TEXTURES, FAITS_BOITE, FAITS_ETATS, FAITS_SITE, FAITS_LISTE, FAITS_PORTEE, FAITS_NAVIGATION, FAITS_ENTETES, FAITS_PASSAGES, FAITS_OUVERTURES, FAITS_DECORS, FAITS_SOURIS, FAITS_PHOTOS, FAITS_FIL, FAITS_SUITES, FAITS_PAREILS, Dessins.FAITS, FAITS_MODELES_AMB, Ecriture.FAITS, Allure.FAITS);
  Object.assign(fait, Zones.FAITS, Parties.FAITS, OngletsPlus.FAITS, AccordeonPlus.FAITS, BlocsPlus.FAITS, TableauPlus.FAITS, SonPlus.FAITS, DefilantPlus.FAITS, Marges.FAITS, Fonds.FAITS, Filtres.FAITS, Medias.FAITS, Espace.FAITS, Courbe.FAITS, Bords.FAITS, Clics.FAITS, Objets.FAITS, Diapo.FAITS, Contour.FAITS, Gestes.FAITS, Ranger.FAITS);
  brancheReplis(); Fonds.branche(); Filtres.branche(); Medias.branche(); Espace.branche(); Courbe.branche(); Bords.branche(); Objets.branche(); brancheFen(pour); brancheSep(); brancheBoite(); brancheListes();
  q("[data-act]").forEach(b => b[b.type === "checkbox" ? "onchange" : "onclick"] = ev => fait[b.dataset.act](ev));
  q("[data-style-site]").forEach(x => x.onchange = () => { if (sel === pour) appliqueStyle(x.value); });
  // mise en forme d'un passage du texte en cours d'écriture
  const garde = () => { const s = win.getSelection(); plage = s.rangeCount && enTexte && enTexte.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : plage; };
  const reprend = () => { if (!enTexte) return false; enTexte.focus(); if (plage) { const s = win.getSelection(); s.removeAllRanges(); s.addRange(plage); } return true; };
  q("[data-riche]").forEach(b => { b.onmousedown = ev => ev.preventDefault(); b.onclick = () => { if (reprendSiBesoin()) doc.execCommand(b.dataset.riche, false, null); }; });
  Ecriture.branche(garde, reprend); Vif.branche(garde, reprend);      // la police, la taille, le surligneur du passage (plus-texte.js)
  function reprendSiBesoin() { if (!enTexte) return false; if (doc.activeElement !== enTexte) return reprend(); return true; }
  const teinte = panneau.querySelector("[data-riche-couleur]"), lien = panneau.querySelector("[data-riche-lien]"), boite = panneau.querySelector(".riche-lien");
  if (teinte) { teinte.onmousedown = garde; teinte.onchange = () => { if (reprend()) { doc.execCommand("styleWithCSS", false, true); doc.execCommand("foreColor", false, teinte.value); } }; }
  if (lien && boite) {
    const champLien = boite.querySelector("input"), ok = boite.querySelector("button");
    lien.onmousedown = ev => { ev.preventDefault(); garde(); };
    lien.onclick = () => { boite.hidden = !boite.hidden; if (!boite.hidden) { const a = plage && (plage.commonAncestorContainer.nodeType === 1 ? plage.commonAncestorContainer : plage.commonAncestorContainer.parentElement).closest("a"); champLien.value = a ? a.getAttribute("href") || "" : ""; champLien.focus(); } };
    const pose = () => { if (reprend()) { if (champLien.value.trim()) doc.execCommand("createLink", false, champLien.value.trim()); else doc.execCommand("unlink", false, null); } boite.hidden = true; };
    ok.onclick = pose; champLien.onkeydown = ev => { ev.stopPropagation(); if (ev.key === "Enter") { ev.preventDefault(); pose(); } };
  }
}
// Tant qu'on se sert du volet de droite, le texte en cours d'écriture reste ouvert ; un clic ailleurs le termine.
document.addEventListener("mousedown", e => { tientTexte = panneau.contains(e.target) || !!(e.target.closest && e.target.closest("#mep-corr")); if (enTexte && !tientTexte) finTexte(); }, true);      // la bulle du correcteur aussi (correcteur.js)
function raccourcis() {
  const L = [["Outils : Libre, Pousser, Texte, Découper, Main, Naviguer", "V, P, T, C, H, N"], ["La main, le temps d'un geste", "Barre d'espace tenue"], ["Découper : un point tout droit, une tige de courbe seule", "Maj, ⌥ en glissant"], ["Découper : choisir plusieurs points, tous les points", "Maj + clic, ⌘A"], ["Découper : déplacer un côté droit en entier", "⌥ en glissant le côté"], ["Annuler, rétablir", "⌘Z, ⇧⌘Z"], ["Enregistrer", "⌘S"], ["Copier, couper, coller", "⌘C, ⌘X, ⌘V"], ["Copier, coller le style", "⌥⌘C, ⌥⌘V"], ["Coller une partie du style", "⇧⌥⌘V"], ["Dupliquer", "⌘D"], ["Supprimer ou masquer", "⌫"], ["Tout choisir dans la section", "⌘A"],
    ["Ajouter à la sélection", "Maj-clic"], ["Cadre de sélection", "Glisser sur une zone vide, ou Maj-glisser"], ["L'objet juste derrière", "⌘-clic"], ["Zone qui contient l'objet", "Échap"],
    ["Déplacer pas à pas", "Flèches (Maj : par 10)"], ["Déplacer tout droit", "Maj en glissant"], ["Sans aimant", "⌘ en glissant"], ["Pousser : laisser en place ce que la ligne traverse", "⌥ en glissant"], ["Tourner par pas de 15°", "Maj sur la poignée ronde"], ["Garder ou non les proportions", "Maj sur un coin"], ["Un texte : grossir ses lettres, ou son cadre seul", "Maj sur sa poignée : l'inverse de l'option"], ["Pousser : par dizaines, par-dessus ce qui est au-dessus", "Maj, ⌘ en glissant"],
    ["Grouper, dégrouper", "⌘G, ⇧⌘G"], ["Entrer dans un groupe, en ressortir", "Second clic, Échap"], ["Mettre dans une boîte", "⌥⌘G"], ["Passer sur une boîte sans y entrer", "⌘ en glissant"], ["Boîte qui contient l'objet", "Échap"], ["Verrouiller", "⌘L"], ["Avancer, reculer d'un cran", "⌘↑, ⌘↓"], ["Premier plan, arrière-plan", "⇧⌘↑, ⇧⌘↓"], ["Zoom", "⌘+, ⌘−, ⌘0 (ajusté)"], ["Écrire un texte", "Double-clic"],
    ["Trouver un réglage de l'objet choisi", "⌘F"], ["Monter, baisser une valeur du volet", "Glisser sur sa case vers le haut, vers le bas (⇧ : plus vite, ⌥ : plus finement)"], ["Valeur de départ", "Double-clic sur la case ou sur son curseur"],
    ["Dans l'appli Mac, les fenêtres Agenda, Fichiers, Pages, Polices, Symboles", "⌥⌘A, ⌥⌘F, ⌥⌘P, ⌥⌘T, ⌥⌘Y"], ["Règles et repères", "Maj+R"], ["Grille de colonnes", "Maj+G"], ["Marges du site", "Maj+M"], ["Repère choisi : le déplacer, le retirer", "Flèches (Maj : par 10), ⌫"]];
  dlg.innerHTML = `<h3>Raccourcis</h3><table class="touches">${L.map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join("")}</table><div class="pied"><button data-x>Fermer</button></div>`;
  $("[data-x]", dlg).onclick = fermeDlg; ouvreDlg();
}
demarre();
