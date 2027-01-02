/* Origami Atelier : les tablettes, le troisième appareil.
   Rien n'est à faire : tant qu'un objet n'a pas de réglage à lui sur tablette (it.t), le site le range tout seul d'après l'ordinateur (it.d).
     un objet ajouté   garde sa place dans sa section. Quand la composition d'une section ne tient plus dans la largeur, la section (ses objets
                       seulement, dans une section du gabarit) est réduite juste de quoi tenir : « zoom » et --mep-z, par paliers (reductions)
     un élément du site déplacé ou redimensionné sur ordinateur suit la largeur de l'écran. Si le gabarit range la page autrement (deux colonnes
                       qui passent l'une sous l'autre), il reprend sa place naturelle (autoTablette ; mepTablette, dans applique.js, fait le choix)
   Au premier réglage fait en vue « Tablette », l'objet prend la place qu'il a à ce moment-là (it.t), et n'en bouge plus : l'ordinateur ne la
   change plus. Remis comme au départ, ou par « Revenir à l'automatique », il redevient automatique.
   Les mesures de la vue « Tablette » sont celles de l'ordinateur : dans une section réduite, 100 px en font moins à l'écran (zoomDe). */
"use strict";
const TAB = { de: 761, a: 1100, large: 820 };      // les écrans dont c'est la mise en page (tenus debout, ou petits), et la largeur de travail dans l'éditeur
const TAB_ICI = `(min-width:${TAB.de}px) and (max-width:${TAB.a}px)`, TAB_AU_DELA = `(min-width:${TAB.a + 1}px)`;
const NOMS_APPAREIL = { d: "ordinateur", t: "tablette", m: "téléphone" };
const APPAREILS = Object.keys(NOMS_APPAREIL);
const ailleursQue = q => q === "m" ? "pour l'ordinateur" : q === "t" ? "pour l'ordinateur et le téléphone" : "pour le téléphone, et si besoin pour la tablette";
const chaqueGeo = (it, f) => APPAREILS.forEach(q => { if (it && it[q]) f(it[q], q); });      // les places qu'un objet a : toujours l'ordinateur et le téléphone, la tablette quand elle est réglée à part

const placesDe = it => APPAREILS.filter(q => q !== "t" || (it && it.t));      // les appareils dont la place est à écrire pour que tous suivent

/* ---------- l'automatique ---------- */
const PALIERS = [TAB.de].concat(Array.from({ length: 12 }, (_, i) => 800 + i * 40)), K_TAB = TAB.large / 1280;
const boiteTournee = g => {           // la largeur qu'il prend vraiment, tourné ou agrandi, et son bord gauche
  const w = +g.w || 0, h = +g.h || 0, a = (g.rot || 0) * Math.PI / 180, k = Math.abs(g.sc == null ? 1 : +g.sc || 0), l = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) * k;
  return { x: (+g.x || 0) + (w - l) / 2, w: l, y: +g.y || 0, h: h * k };
};
function largeurUtile(gs, E = 1280, marge) {      // la largeur en dessous de laquelle ces objets, posés ensemble dans une section, ne tiendraient plus : l'un sortirait de l'écran, ou deux d'entre eux se couvriraient
  const l = gs.map(g => {
    const b = boiteTournee(g), a = g.acc === "c" ? 0.5 : g.acc === "d" ? 1 : 0;
    let x = b.x, w = b.w; const de = a * E + x, dep = Math.max(0, -de), pas = Math.max(0, de + w - E), vu = w - dep - pas;
    if (vu <= 0 || (dep && pas)) return null;      // hors de l'écran, ou plus large que lui : il ne demande rien
    if (dep) { x += dep + vu / 2; w = vu / 2; } else if (pas) w = vu / 2;      // il sort déjà par un bord sur ordinateur : la moitié de ce qu'on en voit doit rester
    return { a, x, w, y: b.y, h: b.h, v: g.accy || "h" };
  }).filter(Boolean);
  let L = 0;
  l.forEach(o => {
    const g = o.a * E + o.x, d = E - g - o.w;
    if (o.a > 0) L = Math.max(L, (Math.min(16, g) - o.x) / o.a);
    if (o.a < 1) L = Math.max(L, (o.x + o.w + Math.min(16, d)) / (1 - o.a));
    l.forEach(p => {
      if (p.a <= o.a || (p.v === o.v && o.h && p.h && (p.y >= o.y + o.h || o.y >= p.y + p.h))) return;      // accrochés pareil, ils bougent ensemble ; l'un au-dessus de l'autre, ils ne se gênent pas
      const vide_ = p.a * E + p.x - g - o.w; if (vide_ >= 0) L = Math.max(L, (o.x + o.w - p.x + Math.min(8, vide_)) / (p.a - o.a));
    });
  });
  if (marge && marge.reduite) L += 2 * marge.x;      // une section ajoutée, avec marge : sa marge se réduit avec elle
  else L *= TAB.de / Math.max(200, TAB.de - (marge ? 2 * marge.x : 1280 - E));      // sa section laisse des marges de chaque côté : elles restent, c'est elle qui rétrécit d'autant plus vite
  return Math.min(1280, Math.ceil(L / 10) * 10);
}
const ZONE_LARGE = 960;                // à partir de là, une zone du gabarit (la largeur de la page, moins ses marges) se range comme la page entière
function reductions(el, aj, sec) {    // la feuille de style qui réduit juste ce qu'il faut, entre le téléphone et l'ordinateur
  const hotes = {}, fens = {}, par = {}, seuls = []; (sec || []).forEach(x => { if (x.fen) fens[cleSection(x)] = 1; else hotes[cleSection(x)] = { gs: [], ks: [], t: 0 }; });
  const parCle = {}, dedans = {}; aj.forEach(a => { parCle[cleAjout(a)] = a; if (estAjout(a.dans)) (dedans[a.dans] = dedans[a.dans] || []).push(a); });
  const margeHote = h => { const m = mgsDe((el[h] || {}).c); return m ? Object.assign({ reduite: estSection(h) }, mesuresMgs(m, "d")) : {}; };      // la marge de chaque côté de cette section, sa largeur maximum (plus-place.js)
  const aPart = a => { const t = (el[cleAjout(a)] || {}).t; return (t && !t.hide) || (dedans[cleAjout(a)] || []).some(aPart); };      // réglé à part sur tablette, lui ou un objet de sa boîte
  aj.forEach(a => {
    if (parCle[a.dans]) return;         // dans une boîte : il rétrécit avec elle
    const s = cleAjout(a), it = Object.assign({}, el[s]), g = it.d || {}, h = (a.libre && g.ancre) || a.dans; if (fens[h]) return;
    if (!it.t && aPart(a)) it.t = {};
    const H = hotes[h] = hotes[h] || { gs: [], ks: [], t: 0 }, mg = H.mg = H.mg || margeHote(h), tenu = a.type === "separateur" || FIXES[g.fixe] || etire(g), petite = !mg.x && !mg.l && it.zl < ZONE_LARGE, suit = tenu || petite;      // ce qui s'étire avec sa section, tient à l'écran, ou vit dans une zone bien moins large que la page (une colonne), n'a pas besoin d'aide
    if (!suit && (a.libre || !estSection(a.dans))) H.ks.push(s);
    if (!suit && !g.hide) { H.gs.push(g); if (mg.x || mg.l) H.l = Math.min(mg.l || 1280, 1280 - 2 * mg.x); else if (it.zl) H.l = it.zl; }
    if (dedans[s] && etire(g) && !petite && !g.hide) {      // une boîte étirée d'un bord à l'autre rétrécit avec sa section : ce sont ses objets qui doivent tenir ensemble
      const G = +g.x || 0, D = g.wl - G - g.w, l = dedans[s].map(b => (el[cleAjout(b)] || {}).d).filter(b => b && !b.hide && !etire(b));
      l.forEach(b => { const v = (g.accy || "h") + (b.accy || "h"); H.gs.push(Object.assign({}, b, { x: (+b.x || 0) + (b.acc === "c" ? (G - D) / 2 : b.acc === "d" ? -D : G), y: (+g.y || 0) + (+b.y || 0), accy: v === "hh" ? "h" : v })); });
      if (l.length && (a.libre || !estSection(a.dans))) H.ks.push(s);
    }
    if (petite && !tenu && it.t && !it.t.hide && (a.libre || !estSection(a.dans))) seuls.push(s); else if (it.t && !it.t.hide) H.t = 1;      // une place à part, choisie sur un écran de 820 px : sur un écran un peu plus étroit, elle doit tenir aussi
  });
  Object.keys(hotes).forEach(h => { const H = hotes[h], L = largeurUtile(H.gs, H.l, H.mg && (H.mg.x || H.mg.l) ? H.mg : null), ks = (estSection(h) ? [h] : []).concat(H.ks); if (ks.length && !(L >= 1280 && !H.ks.length && !H.t)) (par[L + "|" + H.t] = par[L + "|" + H.t] || []).push(...ks); });
  if (seuls.length) par["0|1"] = (par["0|1"] || []).concat(seuls);
  return Object.keys(par).map(cle => {
    const L = parseInt(cle, 10), t = /1$/.test(cle), z0 = p => p < L ? p / L : 1, pas = t ? PALIERS.concat(TAB.large).sort((a, b) => a - b) : PALIERS, ici = z0(PALIERS[1]);      // « ici » : la réduction sur l'écran de 820 px, où les places à part ont été choisies ; en dessous, elles rétrécissent avec l'écran
    const cles = par[cle].join(","), sections = par[cle].filter(estSection).join(","); let r = sections ? `@media (min-width:${TAB.de}px) and (max-width:1279.98px){${sections}{zoom:1;--mep-z:1}}` : "";
    pas.forEach((p, i) => { const z = Math.floor((!t || p > TAB.large ? z0(p) : ici * p / TAB.large) * 10000) / 10000; if (z < 1) r += `@media (min-width:${p}px) and (max-width:${(pas[i + 1] || 1280) - 0.02}px){${cles}{zoom:${z};--mep-z:${z}}}`; });
    return r;
  }).join("");
}
/* La place d'un élément du site sur tablette, d'après celle de l'ordinateur. etat : "" la page est rangée comme sur ordinateur, il suit la
   largeur de l'écran ; "p" : pareil, et il garde sa taille (un bouton, un logo) ; "n" : la page est rangée autrement, il reprend sa place. */
const PLACE_SITE = ["x", "y", "w", "h", "hp", "hl", "minh", "ml", "mr"];
const placeAuto = (s, it) => !estAjout(s) && !estSection(s) && !Parties.est(s) && !!it.d && !it.d.hide && !FIXES[it.d.fixe] && PLACE_SITE.some(k => it.d[k] != null);
const estMediaCle = (s, it) => it.nat ? !!it.nat[3] : /(^|[ >])(img|video|picture)[^ >]*$/i.test(s);
function autoTablette(s, it, etat) {
  const g = copie(it.d); if (!placeAuto(s, it)) return g;
  const o = Object.assign({}, g), k = v => Math.round(v * K_TAB); PLACE_SITE.forEach(n => { delete o[n]; });
  if (etat === "n") return o;
  if (g.x) o.x = k(g.x);
  ["y", "minh"].forEach(n => { if (g[n]) o[n] = g[n]; });
  ["ml", "mr"].forEach(n => { if (g[n] != null) o[n] = k(g[n]); });
  const kt = etat === "p" ? v => v : k;
  if (g.w != null) o.w = kt(g.w);
  if (g.h != null) { if (estMediaCle(s, it)) { o.h = g.w != null || g.hp ? kt(g.h) : g.h; if (g.hp) { o.hp = g.hp; o.hl = kt(g.hl || g.w || 0) || undefined; } } else o.minh = Math.max(g.h, g.minh || 0); }      // une zone ou un texte : une hauteur minimale, le contenu n'est jamais coupé
  if (o.hl === undefined) delete o.hl;
  return o;
}
function placesTablette(s, it) {      // pour compile() : [{ g, sel }], ce qui vaut sur tablette ; rien quand l'ordinateur y vaut tel quel
  if (it.t) return [{ g: it.t, sel: "" }];
  if (!placeAuto(s, it)) return null;
  if (animeObjet(it) || !it.nat) return [{ g: autoTablette(s, it, ""), sel: "" }];
  return [{ g: autoTablette(s, it, ""), sel: ":not([data-mep-nat])" }, { g: autoTablette(s, it, "p"), sel: '[data-mep-nat="p"]' }, { g: autoTablette(s, it, "n"), sel: '[data-mep-nat="n"]' }];
}
const natures = el => { let r = null; for (const s in el) { const it = el[s]; if (!it.t && it.nat && placeAuto(s, it) && !animeObjet(it)) (r = r || {})[s] = it.nat.slice(0, 3); } return r; };      // ce que mepTablette compare à la page : le milieu et la largeur de l'élément sur ordinateur

/* ---------- dans l'éditeur ---------- */
const zoomDe = e => appareil !== "d" && e ? +win.getComputedStyle(e).getPropertyValue("--mep-z") || 1 : 1;      // de combien cet objet est réduit dans la page
const zoomSel = s => zoomDe(trouve(s));
const geoVu = s => { const it = P.el[s]; return (it && (appareil === "t" ? it.t || it.d : it[appareil])) || {}; };      // ce qui ne dépend pas de la largeur de l'écran (masqué, accroche, section, plan), sans rien calculer
function natureDe(e, it) {            // le milieu et la largeur d'un élément sur ordinateur, avant qu'on le déplace
  if (appareil !== "d" || !doc || !e || estAjout(selecteur(e) || "")) return null;
  const r = e.getBoundingClientRect(), W = doc.documentElement.clientWidth, x = (it && it.d && +it.d.x) || 0; if (!r.width || !W) return null;
  return [+((r.left + r.width / 2 - x + win.scrollX) / W * 100).toFixed(1), +(r.width / W * 100).toFixed(1), Math.round(r.width), MEDIA.test(e.tagName) ? 1 : 0];
}
function noteNatures() {              // seulement pour les éléments déplacés ou redimensionnés, y compris ceux qui l'ont été avant que l'appli ne note leur place naturelle
  for (const s in P.el) { if (Pareils.est(s)) continue; const it = P.el[s], utile = placeAuto(s, it); if (it.nat && !utile) delete it.nat; if (it.nat || !utile || appareil !== "d" || !doc) continue; const n = natureDe(trouve(s), it); if (n) it.nat = n; }
}
let tabNes = {};                      // ce que l'automatique donnait à un objet quand on a commencé à y toucher ({ g : ses réglages, p : son milieu dans sa section }) : revenu à cela, il redevient automatique
const milieuDans = s => { const S = zoneAccroche(s); if (!S || !trouve(s)) return null; const m = milieuEcran(s), r = S.getBoundingClientRect(); return [m[0] - r.left, m[1] - r.top]; };
const sansPlace = g => { const o = Object.assign({}, g); ["x", "y", "acc", "accy", "wl"].forEach(k => delete o[k]); return o; };
const memeGeo = (a, b) => { const c = o => JSON.stringify(Object.keys(o || {}).filter(k => plein(o[k]) || o[k] === 0).sort().map(k => [k, o[k]])); return c(a) === c(b); };
function geoTablette(s, it, creer) {
  if (it.t) return it.t;
  const e = trouve(s), g = autoTablette(s, it, (e && e.getAttribute("data-mep-nat")) || "");
  if (creer) { tabNes[s] = { g: copie(g), p: milieuDans(s) }; it.t = g; }
  return g;
}
function oublieTablettes() {          // à la fin d'une modification : un objet auquel rien n'a changé sur tablette reste automatique
  for (const s in tabNes) {
    const it = P.el[s], n = tabNes[s]; if (!it || !it.t) continue;
    let pareil = memeGeo(it.t, n.g);
    if (!pareil && appareil === "t" && n.p && ((it.t.acc || "g") !== (n.g.acc || "g") || (it.t.accy || "h") !== (n.g.accy || "h")) && memeGeo(sansPlace(it.t), sansPlace(n.g))) { const p = milieuDans(s); pareil = !!p && Math.hypot(p[0] - n.p[0], p[1] - n.p[1]) < 0.55; }      // son accroche a changé en route : c'est l'endroit qui compte
    if (pareil) { delete it.t; delete tabNes[s]; }
  }
}
const REGLES_TAB = { colst: "colonnes", vist: "images visibles", ctt: "taille", gapt: "écart" };      // ce qui se règle à part sur tablette sans être une place : dans le contenu d'un ajout (elements.js), ou l'allure d'un texte (c.colst). Vide : comme sur ordinateur
const reglesA = s => { const d = (ajoutDe(s) || {}).data || {}, c = (P.el[s] || {}).c || {}; return Object.keys(REGLES_TAB).filter(k => d[k] != null || (k === "colst" && c[k] != null)); };
const reglesTablette = () => Object.keys(P.el).filter(s => (P.el[s].t || reglesA(s).length) && trouve(s));
function versAuto(ss) {               // « Revenir à l'automatique »
  finTexte(); ss.forEach(s => {
    const it = P.el[s]; if (!it || verrou(s)) return;
    reglesA(s).forEach(k => [(ajoutDe(s) || {}).data, it.c].forEach(o => { if (o) delete o[k]; })); delete it.t; delete tabNes[s];
  });
  rendu(); valide(); peint();
}
function voletTablette(ss) {          // en haut du volet, en vue « Tablette » : automatique, ou réglé à part
  if (appareil !== "t") return "";
  const n = ss.filter(s => (P.el[s] || {}).t).length, sauf = Object.keys(REGLES_TAB).filter(k => ss.some(s => reglesA(s).includes(k))).map(k => REGLES_TAB[k]).join(", "), z = ss.length ? zoomSel(ss[0]) : 1, tous = ss.length ? 0 : reglesTablette().length;
  const mot = ss.length ? n ? `<b>Réglé à part sur tablette.</b> Ce que tu changes sur ordinateur ne le bouge plus ici.` : sauf ? `<b>Automatique, sauf : ${sauf}.</b> Le reste suit l'ordinateur.` : `<b>Automatique.</b> ${ss.length > 1 ? "Ils suivent" : "Il suit"} l'ordinateur ; déplacer ou régler quelque chose ici lui donne sa place à lui, sur tablette seulement.`
    : tous ? `<b>${tous} objet${tous > 1 ? "s" : ""} réglé${tous > 1 ? "s" : ""} à part sur tablette.</b> Le reste suit l'ordinateur tout seul.` : "<b>Tout est automatique.</b> La page se range seule d'après l'ordinateur ; un objet déplacé ici garde sa place à lui, sur tablette seulement.";
  return `<div class="tab-etat${n || sauf || tous ? " a-part" : ""}"><p>${mot}${z < 0.995 ? ` Ici, ${ss.length > 1 ? "ils sont montrés" : "il est montré"} à ${Math.round(z * 100)} % pour que sa section tienne dans l'écran.` : ""}</p>${n || sauf ? bouton("tabAuto", "Revenir à l'automatique") : tous ? bouton("tabToutAuto", "Tout remettre en automatique") : ""}</div>`;
}
if (window.atelierCommande) atelierCommande({ menu: "Présentation", apres: "ordinateur", titre: "Tablette", nom: "tablette", touche: "3" }, () => $('#appareil [data-v="t"]').click());
