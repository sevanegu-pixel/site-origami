/* Origami Atelier : le mode « Survol » (bouton « Normal / Survol » de la barre du haut, touche S).
   En mode Survol, l'objet choisi se montre comme quand la souris passe dessus, et tout le volet de droite règle cette version-là :
   les cases d'allure (couleurs, fond, dégradé, police, bordure, coins, ombre, filtres…) écrivent dans c.sv au lieu de c (lire et
   ecrire, panneau.js). Une case sans réglage de survol montre la valeur normale, en pâle ; un point marque chaque réglage qui diffère
   du normal, un clic sur le point l'annule. La place et la taille survolées se règlent aussi, dans « Place et taille » et avec les poignées,
   le glisser et les flèches (geoSurvol) ; la page fabriquée garde alors une zone invisible à la place normale, pour que l'objet ne
   clignote pas (zoneSurvol, moteur.js). Ce qui ne change pas au survol (le texte, le lien, aligner, le plan) est grisé. Le mode revient en
   « Normal » quand on change de page, quand on passe en « Naviguer », et pour les outils qui règlent la version normale (Découper…).
   Un vrai survol ne se garde pas : la souris est au volet, pas sur l'objet. Les règles « :hover » de la page (celles des réglages comme
   celles du gabarit) sont donc recopiées dans une feuille à part, écrites pour un attribut que l'objet montré porte (et les zones qui le
   contiennent : une zone est survolée quand ce qu'elle contient l'est). Rien de tout cela n'est enregistré, ni fabriqué. */
"use strict";
let survolMontre = null;              // l'objet dont on montre le survol
let etatEdite = "";                   // le mode Survol règle un état au lieu du survol : "ici" (page en cours) ou "dfl" (après défilement) ; voir etats.js
let enSurvol = false;                 // le mode « Survol » : le volet règle la version survolée
const estRevele = s => !!(s && P.el[s] && P.el[s].svpar && P.el[s].svpar !== s);      // un objet qui n'apparaît qu'au survol d'un autre (voir plus bas)
const svRegle = s => enSurvol && !estRevele(s === undefined ? sel : s);      // en mode Survol, ce qu'on règle est la version survolée ; un objet qui n'apparaît qu'au survol se règle, lui, tel qu'il apparaît
const montreQui = s => estRevele(s) && trouve(P.el[s].svpar) ? P.el[s].svpar : s;      // ce qu'on montre survolé pour le voir : un objet qui n'apparaît qu'au survol, par son déclencheur
/* Le survol d'un objet peut changer les autres. En mode Survol, le premier objet choisi reste « épinglé » (svPin) : il est montré survolé, et
   choisir ensuite un autre objet règle ce que celui-ci devient au survol de l'épinglé (P.el[s].svx : le sélecteur de l'épinglé, P.el[s].c.svx :
   les réglages, comme c.sv ; un seul déclencheur par objet). Un bouton du bandeau règle plutôt le survol de l'objet lui-même (il devient l'épinglé). */
let svPin = null;
const estTouche = s => !!(enSurvol && !etatEdite && svPin && s && s !== svPin && !estRevele(s) && trouve(svPin));      // s change au survol de l'épinglé
const svCle = s => etatEdite || (estTouche(s === undefined ? sel : s) ? "svx" : "sv");      // où vont ses réglages de survol
function lieSvx(s) {                  // après un réglage : ses réglages au survol de l'épinglé lui sont attachés ; vides, ils s'en vont
  const it = P.el[s]; if (!it || !it.c) return;
  if (it.c.svx && plein(it.c.svx)) { if (svPin && estTouche(s)) it.svx = svPin; }
  else { delete it.c.svx; delete it.svx; }
}
const DANS_SURVOL = ".mepw-cadre,.mepw-liens>li>a,.mepw-bt,.mepw-res a,.mepw-res button,summary,.mepw-bloc,.mepw-film-f,.mepw-def";      // dans un élément tout fait : ce qui répond à la souris (images d'une galerie, liens d'un menu, boutons…)
/* Les réglages qui ont une version survolée : leur chemin en mode Survol. Ceux d'allure passent sous c.sv ; la taille du texte et l'interligne
   (réglés par appareil en temps normal) y passent aussi, communs aux deux appareils ; les réglages « Au survol » d'un élément tout fait
   (galerie, menu, pastilles…) restent les leurs. */
const SV_C = /^c\.(color|bg|deg|bgi|bgs|bgsv|bgx|bgy|bgz|bgr|voile|bgtexte|font|gras|ital|deco|maj|ls|ws|ombt|contour|lt|dt|cap|op|rayon|rayons|rond|bd|filet|orne\.c|omb|ombs|refl|fil|fd|bflou|mel|curseur|des)(\.|$)/;
const SV_G = { "g.fs": "c.sv.fs", "g.lh": "c.sv.lh" };
const SV_A = /^a\.(fonds|couleurs|survol|cs|fs|ts|zoom|trait|te)$/;
const SV_ANCIENS = { "c.sv.bd.c": "c.sv.bdc", "c.sv.fil.lum": "c.sv.lum" };      // deux réglages d'avant ce mode, gardés tels quels : la couleur de bordure et la luminosité au survol
/* La place et la taille au survol : des écarts avec la place normale, communs aux appareils (c.sv.dx, dy, rot, sc, et dw, dh pour la largeur
   et la hauteur, en pixels). En mode Survol, les cases « Place et taille » et les poignées montrent et règlent la place survolée elle-même
   (lireGeoSv, ecrireGeoSv, geoSurvol) ; les objets autour ne bougent pas. */
const SV_GEO = { "g.x": "dx", "g.y": "dy", "g.w": "dw", "g.h": "dh", "g.rot": "rot", "g.sc": "sc" };
function cheminSv(k) {                // le chemin que règle la case k en mode Survol ; "" : elle ne change pas au survol
  if (SV_GEO[k]) return "sv:" + k;      // lu et écrit à part : lireGeoSv, ecrireGeoSv
  if (/^c\.svx?\./.test(k) || SV_A.test(k)) return k;
  if (SV_C.test(k)) return `c.${svCle()}.` + k.slice(2);
  return SV_G[k] ? SV_G[k].replace("c.sv.", `c.${svCle()}.`) : "";
}
function lireGeoSv(k, s) {            // la place survolée ; rien tant qu'elle ne diffère pas de la normale
  const it = P.el[s]; if (!it) return undefined;
  const sv = (it.c || {})[svCle(s)] || {}, d = SV_GEO[k], v = sv[d]; if (v == null) return undefined;
  const b = lireIci(k, s);
  if (d === "sc") return +((b == null ? 1 : b) * v).toFixed(3);
  if (d === "dw" || d === "dh") return b == null ? undefined : b + v;
  return (b || 0) + v;
}
function ecrireGeoSv(k, v, s) {       // v : la valeur survolée voulue (undefined : comme la normale)
  const it = itemDe(s, true), d = SV_GEO[k], q = svCle(s); it.c = it.c || {}; const sv = it.c[q] = it.c[q] || {};
  if (v == null || isNaN(v)) delete sv[d];
  else if (d === "sc") { const b = lireIci(k, s); sv[d] = +(v / (b || 1)).toFixed(3); if (sv[d] === 1) delete sv[d]; }
  else if (d === "dw" || d === "dh") {
    const g = geoDe(s, true), n = d === "dw" ? "w" : "h", e = trouve(s);
    if (d === "dh" && g.hp) return;      // une hauteur qui suit la largeur : elle suit aussi au survol
    if (g[n] == null) { if (!e) return; g[n] = Math.round((d === "dw" ? e.offsetWidth : e.offsetHeight) - (sv[d] || 0)); }      // une taille qui suivait le gabarit : elle se note telle qu'on la voit, pour que le survol parte d'elle
    sv[d] = Math.round(v - lireIci(k, s)); if (!sv[d]) delete sv[d];
  }
  else { const b = lireIci(k, s) || 0; sv[d] = +(v - b).toFixed(1); if (!sv[d]) delete sv[d]; }
  if (!Object.keys(sv).length) delete it.c[q];
  if (q === "svx") lieSvx(s);
}
function geoSurvol(s) {               // pour les gestes (poignées, glisser, flèches) : la place de l'appareil, vue et réglée au survol
  const g = geoDe(s, true), cle = k => "g." + k, q = svCle(s), a = { fs: `c.${q}.fs`, lh: `c.${q}.lh` };
  return new Proxy(g, {
    get: (o, k) => SV_GEO[cle(k)] ? (P.el[s] && (P.el[s].c || {})[q] && P.el[s].c[q][SV_GEO[cle(k)]] != null ? (k === "x" || k === "y" ? lireGeoSv(cle(k), s) - (decalAccroche(s)[k === "x" ? 0 : 1] || 0) : lireGeoSv(cle(k), s)) : o[k])
      : a[k] ? (lireIci(a[k], s) != null ? lireIci(a[k], s) : o[k]) : o[k],
    set: (o, k, v) => {
      if (SV_GEO[cle(k)]) ecrireGeoSv(cle(k), k === "x" || k === "y" ? v + (decalAccroche(s)[k === "x" ? 0 : 1] || 0) : v, s);
      else if (a[k]) { const it = itemDe(s, true); it.c = it.c || {}; it.c[q] = it.c[q] || {}; it.c[q][k] = v; if (q === "svx") lieSvx(s); }
      return true;      // le reste (accroche, hauteur qui suit la largeur…) appartient à la place normale : un geste au survol n'y touche pas
    },
    deleteProperty: (o, k) => { if (SV_GEO[cle(k)]) ecrireGeoSv(cle(k), undefined, s); else if (a[k] && P.el[s] && P.el[s].c && P.el[s].c[q]) { delete P.el[s].c[q][k]; if (q === "svx") lieSvx(s); } return true; }
  });
}
function vueSurvol(c) {               // l'allure de l'objet telle qu'on la voit au survol (pour le volet : le dégradé montré, l'image de fond…)
  const q = svCle(); if (!svRegle() || !c || !c[q]) return c;
  const v = {}; for (const k in c[q]) if (SV_C.test("c." + k)) v[k] = c[q][k];
  return Object.assign({}, c, v);
}
const boutonSurvol = () => `<div class="outils">${enSurvol ? `<button data-act="voirSurvol" title="Rejouer le passage de l'allure normale à l'allure survolée, à la durée réglée">▶ Voir le passage</button>`
  : `<button data-act="passeSurvol" class="survole" title="Tout le volet règle alors ce qui change quand la souris passe sur l'objet (bouton « Survol » en haut, touche S)">Régler le survol</button>`}</div>`;
function reglesSurvol() {             // les règles « :hover » de toutes les feuilles de la page, récrites
  const r = [], lit = (regles, avant, apres) => {
    for (const x of regles) {
      if (x.selectorText != null) { if (x.selectorText.includes(":hover")) r.push(avant + x.selectorText.replace(/html:not\(\.mep-edit\)/g, "html.mep-edit").replace(/:hover/g, "[data-mep-survol]") + "{" + x.style.cssText + "}" + apres); }
      else if (x.cssRules && x.cssRules.length && !/^@(-webkit-)?keyframes/.test(x.cssText)) lit(x.cssRules, avant + x.cssText.slice(0, x.cssText.indexOf("{") + 1), "}" + apres);
    }
  };
  [...doc.styleSheets].forEach(f => { if (f.ownerNode && f.ownerNode.id === "mep-survol") return; try { lit(f.cssRules, "", ""); } catch (e) {} });      // une feuille venue d'un autre site (les polices) ne se lit pas
  return r.join("\n");
}
function survolAJour() {              // après chaque réglage : l'objet a pu être refait, ses règles ont pu changer
  if (!doc) return;
  if (enSurvol && mode !== "edit") { passeSurvol(false); return; }      // en « Naviguer », la souris montre le vrai survol
  let st = doc.getElementById("mep-survol"); const e = survolMontre && mode === "edit" ? trouve(survolMontre) : null, porte = new Set();
  if (e) {
    for (let p = e; p && p !== doc.documentElement; p = p.parentElement) porte.add(p);
    if (e.tagName === "MEP-A") { e.querySelectorAll(DANS_SURVOL).forEach(x => { if (x.closest("mep-a") === e || estBoite(survolMontre)) porte.add(x); }); [].forEach.call(e.children, x => { if (x.tagName === "A") porte.add(x); }); }
  }
  doc.querySelectorAll("[data-mep-survol]").forEach(x => { if (!porte.has(x)) x.removeAttribute("data-mep-survol"); });
  porte.forEach(x => { if (!x.hasAttribute("data-mep-survol")) x.setAttribute("data-mep-survol", ""); });
  if (!e) { survolMontre = null; if (st) st.remove(); return; }
  if (!st) { st = doc.createElement("style"); st.id = "mep-survol"; doc.head.appendChild(st); }
  ecritFeuille(st, reglesSurvol());
  pointsSurvol();                      // un réglage vient peut-être de changer : les points du volet suivent
}
let passeMinute = 0, voirMinute = 0;
const dureeSurvol = s => {             // le temps du passage, retard compris : le sien, sinon celui de l'objet dont le survol le fait apparaître ou changer
  const it = P.el[s] || {}, c = (it.c || {})[svCle(s)] || {}, par = estRevele(s) ? it.svpar : estTouche(s) ? svPin : null, t = par ? (((P.el[par] || {}).c || {}).sv || {}) : {};
  return Math.max(0, +(c.duree != null ? c.duree : t.duree != null ? t.duree : 200) || 0) + Math.max(0, +(c.retard != null ? c.retard : t.retard) || 0);
};
function joue(s, ms) {                // le passage d'un état à l'autre se joue, à la durée réglée (la page d'édition coupe sinon les transitions)
  const H = doc.documentElement.classList; H.add("mep-passe"); void doc.body.offsetWidth;
  survolMontre = s || null; survolAJour(); signature = "";
  clearTimeout(passeMinute); passeMinute = setTimeout(() => H.remove("mep-passe"), Math.max(ms || 0, 400) + 400);
}
function montreSurvol(s) {            // s : l'objet, ou null pour cacher
  if (!doc || (s || null) === survolMontre) return;
  joue(s, dureeSurvol(s || survolMontre));
}
function cacheSurvolVite() { survolMontre = null; clearTimeout(passeMinute); if (doc) doc.documentElement.classList.remove("mep-passe"); survolAJour(); signature = ""; }
function cacheSurvol() {              // un geste commence, on écrit un texte : l'objet reprend son allure ordinaire, d'un coup (en mode Survol, il la garde)
  if (enSurvol) return;
  clearTimeout(voirMinute);
  if (!survolMontre) return;
  survolMontre = null; clearTimeout(passeMinute); if (doc) doc.documentElement.classList.remove("mep-passe"); survolAJour(); signature = "";
}
function suitSurvol() {               // un autre objet est choisi : en mode Survol, l'épinglé reste montré survolé (le premier choisi ; un objet qui apparaît amène son déclencheur)
  if (enSurvol && etatEdite) { montreEtat(etatEdite); marqueVus(); return; }      // un état se règle sur l'objet choisi, sans épingle
  if (enSurvol) {
    clearTimeout(voirMinute);
    if (sel && estRevele(sel)) svPin = montreQui(sel);
    else if (!svPin || !trouve(svPin)) svPin = sel ? montreQui(sel) : null;
    const m = svPin || null; if (survolMontre !== m) { if (doc) doc.documentElement.classList.remove("mep-passe"); survolMontre = m; survolAJour(); signature = ""; } }
  else if (survolMontre && survolMontre !== sel) cacheSurvol();
  marqueVus();
}
function peintBoutonSurvol() {
  const g = document.getElementById("etat-survol"); document.body.classList.toggle("en-survol", enSurvol);
  if (g) g.querySelectorAll("button").forEach(b => { const on = (b.dataset.v === "sv") === (enSurvol && !etatEdite); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
}
function passeSurvol(on, pourquoi, etat) {  // on : vrai pour le mode Survol ; pourquoi : un mot dit en revenant en Normal tout seul ; etat : un état à régler (etats.js)
  on = !!on; etat = on ? etat || "" : "";
  if (on && enSurvol && etat !== etatEdite && mode === "edit" && doc && !jadis) {      // d'un état au survol, ou l'inverse
    etatEdite = etat; montreEtat(etat); clearTimeout(voirMinute);
    svPin = !etat && sel ? montreQui(sel) : null; if (etat) cacheSurvolVite(); else montreSurvol(svPin);
    peintBoutonSurvol(); marqueVus(); if (typeof peint === "function") peint(); return;
  }
  if (on && (mode !== "edit" || !doc || jadis)) { if (on !== enSurvol) dit(jadis ? "Un enregistrement d'avant se regarde sans se régler" : "Le survol se règle en mode « Éditer »"); peintBoutonSurvol(); return; }
  if (on === enSurvol) { peintBoutonSurvol(); return; }
  if (on && typeof outil !== "undefined" && outil !== "libre" && outil !== "texte") prendOutil("edit");      // Pousser, Découper… règlent la version normale : on reprend « Libre »
  const ecrit = panneau.ownerDocument.activeElement; if (ecrit && ecrit !== panneau && panneau.contains(ecrit)) ecrit.blur();      // un chiffre en cours de frappe va à l'état où il a été tapé, pas au suivant
  enSurvol = on; etatEdite = etat; montreEtat(etat); peintBoutonSurvol(); clearTimeout(voirMinute);
  svPin = on && sel && !etat ? montreQui(sel) : null;      // le premier objet choisi est le déclencheur épinglé (un état n'en a pas)
  if (doc) { if (pourquoi) cacheSurvol(); else montreSurvol(svPin); marqueVus(); }
  if (pourquoi) dit(pourquoi);
  if (typeof peint === "function") peint();
}
const quitteSurvol = quoi => { if (enSurvol) passeSurvol(false, `Retour en « Normal » : ${quoi} change la version normale`); };      // un geste qui déplace, étire ou découpe
function epingleSurvol(s) {              // « Son survol à lui » : l'objet choisi devient le déclencheur épinglé
  if (!enSurvol || !s) return;
  svPin = s; survolMontre = null; suitSurvol(); peint();
}
function voirPassage() {              // « ▶ Voir » : l'allure normale un instant, puis le passage vers le survol, à la durée réglée
  if (!doc || !sel) return;
  const s = sel; clearTimeout(voirMinute); clearTimeout(passeMinute); doc.documentElement.classList.remove("mep-passe"); survolMontre = null; survolAJour(); signature = "";
  voirMinute = setTimeout(() => { if (sel === s && enSurvol) joue(svPin || montreQui(s), dureeSurvol(s)); }, 650);      // un objet qui apparaît : son déclencheur passe au survol, il apparaît
}
/* Le volet en mode Survol : ce qui ne change pas au survol est grisé, chaque réglage qui diffère du normal porte un point. */
function marqueSurvol() {             // après chaque dessin du volet (peint, panneau.js)
  panneau.classList.toggle("en-survol", enSurvol);
  if (!enSurvol || !sel) return;
  const tete = panneau.querySelector(".entete");
  const tq = estTouche(sel), pin = tq ? esc(nomPar(svPin)) : "", tsv = tq ? (((P.el[svPin] || {}).c || {}).sv || {}) : {};
  if (etatEdite && tete && !panneau.querySelector(".sv-bandeau")) tete.insertAdjacentHTML("afterend", bandeauEtat(etatEdite));      // un état : son bandeau, et le reste du volet grisé comme au survol (etats.js)
  if (!etatEdite && tete && !panneau.querySelector(".sv-bandeau")) tete.insertAdjacentHTML("afterend", `<div class="sv-bandeau${tq ? " sv-autre" : ""}"><b>${tq ? `Survol de « ${pin} »` : "Survol"}</b><span${tq ? ' class="sv-par"' : ""}>${tq ? `Ce que devient cet objet quand la souris passe sur « ${pin} ». Un point : différent du normal.` : "Les réglages ci-dessous ne valent que quand la souris passe sur l'objet. Un point : différent du normal."}</span>${!tq && !estRevele(sel) && sel === svPin ? `<span class="petit sv-aide">Clique un autre objet pour régler ce qu'il devient au survol de celui-ci.</span>` : ""}<div class="outils"><button data-sv="voir" title="Rejouer le passage de l'allure normale à l'allure survolée">▶ Voir</button><button data-sv="fin" title="Revenir aux réglages normaux (touche S)">Normal</button>${tq ? `<button data-sv="lui" title="Régler plutôt ce qui change quand la souris passe sur cet objet lui-même">Son survol à lui</button>` : ""}</div>${estRevele(sel) ? casesApparition() : tq ? casesPassage("svx", tsv) : casesPassage()}</div>`);      // le temps du passage (ou de l'apparition) : les mêmes cases que dans « Animation »
  const b = panneau.querySelector(".sv-bandeau"); if (b && etatEdite) brancheBandeauEtat(b);
  else if (b) { b.querySelector('[data-sv="voir"]').onclick = voirPassage; b.querySelector('[data-sv="fin"]').onclick = () => passeSurvol(false); const l = b.querySelector('[data-sv="lui"]'); if (l) l.onclick = () => epingleSurvol(sel); }
  if (tq) { const g = panneau.querySelector('.grp[data-g="survol"]'); if (g) g.remove(); }      // « Au survol de la souris » : son survol à lui, pas celui de l'épinglé
  panneau.querySelectorAll("[data-act=passeSurvol]").forEach(x => x.closest(".outils").remove());
  if (etatEdite) panneau.querySelectorAll('.grp[data-g="caches"],.grp[data-g="survol"],.grp[data-g="revele"]').forEach(g => g.remove());      // en réglant un état : ni son survol, ni ce qu'il ouvre
  const neChangePas = etatEdite ? "ne change pas dans cet état" : "ne change pas au survol", NeChangePas = etatEdite ? "Ne change pas dans cet état" : "Ne change pas au survol";
  if (!etatEdite && estRevele(sel)) {      // un objet qui n'apparaît qu'au survol : rien n'est grisé, tout le volet le règle tel qu'il apparaît ; la durée et l'allure sont celles de son apparition
    const par = P.el[sel].svpar, t = b && b.querySelector("span");
    if (t && !b.querySelector(".sv-par")) { t.innerHTML = `Cet objet n'apparaît qu'au survol de « ${esc(nomPar(par))} » : ici, tu le règles tel qu'il apparaît (place, taille, allure).`; t.classList.add("sv-par"); b.querySelector('[data-sv="voir"]').title = "Rejouer son apparition"; }
    return;
  }
  panneau.querySelectorAll(".grp").forEach(g => {
    if (g.dataset.g === "revele") return;      // s'attacher à un autre objet : se règle aussi en mode Survol
    if (g.dataset.g === "w-dessin") { g.querySelectorAll('[data-act="dessinChange"],[data-act="dessinFichier"],[data-act="dessinRetour"],[data-act="dessinPoints"]').forEach(b => { b.disabled = true; b.title = NeChangePas; }); return; }      // la copie d'un dessin : ses pièces se choisissent aussi au survol, ses couleurs y changent (dessins.js)
    const ks = [...g.querySelectorAll("[data-k]")];
    if (ks.some(i => cheminSv(i.dataset.k))) return;
    g.classList.add("sv-non"); g.inert = true;      // rien là-dedans ne change au survol : le texte, le lien, la place, les marges…
    const t = g.querySelector("h2"); if (t && !t.querySelector(".sv-dit")) t.insertAdjacentHTML("beforeend", `<small class="sv-dit">${neChangePas}</small>`);
  });
  const pl = panneau.querySelector('.grp[data-g="place"]');
  if (pl) {      // la place survolée : les cases et les poignées de l'objet la règlent ; aligner, le plan, l'ordre restent ceux de la version normale
    pl.querySelectorAll("[data-act]").forEach(b => { b.disabled = true; b.title = NeChangePas; });
    const t = pl.querySelector("h2"); if (t && !pl.querySelector(".sv-ou")) t.insertAdjacentHTML("afterend", `<p class="petit sv-ou">${etatEdite ? `Sa place et sa taille ${etatEdite === "ici" ? "quand on est sur sa page" : "quand la page a défilé"}` : tq ? `Sa place et sa taille pendant le survol de « ${pin} »` : "La place et la taille quand la souris passe dessus"} : ces cases, ou les poignées de l'objet sur la page. Les objets autour ne bougent pas.</p>`);
  }
  panneau.querySelectorAll("[data-k]").forEach(i => {
    if (cheminSv(i.dataset.k)) return;
    i.disabled = true; const r = i.closest(".rang"); if (r) { r.classList.add("sv-non"); r.title = NeChangePas; }
  });
  panneau.querySelectorAll(".rang").forEach(r => {      // de quoi annuler un réglage de survol, d'un clic sur son point
    const ks = [...r.querySelectorAll("[data-k]")].map(i => i.dataset.k).filter((k, n, l) => l.indexOf(k) === n && cheminSv(k) && !SV_A.test(k));
    if (!ks.length || r.querySelector(".sv-pt")) return;
    const l = r.querySelector("label"); if (!l) return;
    const p = document.createElement("button"); p.className = "sv-pt"; p.type = "button"; p.textContent = "●"; p.title = "Différent du normal : un clic pour revenir au normal";
    p.dataset.ks = ks.join(" ");
    p.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); ks.forEach(k => ecrire(k, undefined)); rendu(); valide(); peint(); };
    l.prepend(p);
  });
}
/* Les lignes directrices du mode Survol, sur le calque, autour de l'objet montré survolé (l'épinglé) : sa place normale (un cadre en tirets) et
   une flèche jusqu'à sa place survolée ; un trait pointillé jaune vers chaque objet qu'il fait apparaître ; un trait d'une autre couleur vers
   chaque objet que son survol change, avec la place normale et la flèche de celui-ci, de la même couleur. Une place normale se calcule
   (déplacement, taille en plus comptée depuis le coin haut gauche, rotation, échelle) : la mesurer obligerait à défaire le survol à chaque image. */
const COULEURS_SV = ["#5be7c4", "#ff8bd1", "#7cc7ff", "#ffa94d", "#b7f171", "#c9a7ff"];
function liensSurvol() {              // { traits: [{ x1, y1, x2, y2, sorte, coul }], fantomes: [{ cx, cy, w, h, ang, ech, coul }] } dans la scène, ou rien
  const A = survolMontre;
  if (!enSurvol || !A || !doc || mode !== "edit") return null;
  const R = s => { const e = s && trouve(s); if (!e) return null; const p = repere(e); return p.rien ? null : p; }, r = n => Math.round(n * 10) / 10, out = { traits: [], fantomes: [] };
  const fantome = (s, v, coul) => {
    const p = R(s); if (!p || !v) return;
    const dx = v.dx || 0, dy = v.dy || 0, dw = v.dw || 0, dh = v.dh || 0, rot = v.rot || 0, sc = v.sc == null ? 1 : +v.sc || 1;
    if (!(dx || dy || dw || dh || rot || sc !== 1)) return;
    const a0 = p.ang - rot * Math.PI / 180, e0 = p.ech / sc, ca = Math.cos(a0), sa = Math.sin(a0), mx = dw / 2 * e0, my = dh / 2 * e0;
    const cx = p.cx - (dx + mx * ca - my * sa) * zoom, cy = p.cy - (dy + mx * sa + my * ca) * zoom;
    out.fantomes.push({ cx: r(cx), cy: r(cy), w: r(p.w - dw), h: r(p.h - dh), ang: a0, ech: e0, coul });
    if (Math.hypot(p.cx - cx, p.cy - cy) > 3) out.traits.push({ x1: r(cx), y1: r(cy), x2: r(p.cx), y2: r(p.cy), sorte: "va", coul });
  };
  const lie = (b, sorte, coul) => { const P_ = R(A), B = R(b); if (P_ && B) out.traits.push({ x1: Math.round(P_.cx), y1: Math.round(P_.cy), x2: Math.round(B.cx), y2: Math.round(B.cy), sorte, coul }); };
  fantome(A, ((P.el[A] || {}).c || {}).sv, "#ffd84a");
  let n = 0;
  for (const s in P.el) {
    const it = P.el[s]; if (!it || s === A) continue;
    if (it.svpar === A) lie(s, "apparait", "#ffd84a");
    else if (it.svx === A && it.c && it.c.svx) { const coul = COULEURS_SV[n++ % COULEURS_SV.length]; lie(s, "change", coul); fantome(s, it.c.svx, coul); }
  }
  return out.fantomes.length || out.traits.length ? out : null;
}
function peintLiensSurvol(L) {        // (calqueAJour, editeur.js)
  if (!L) return;
  L.fantomes.forEach(f => { const b = boite(f, "sv-fantome", "place normale"); b.style.borderColor = f.coul; b.style.background = f.coul + "14"; const t = b.querySelector(".nom"); if (t) t.style.color = f.coul; });
  if (!L.traits.length) return;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), cs = [...new Set(L.traits.map(t => t.coul))], id = c => "sv-fleche-" + c.slice(1);
  svg.setAttribute("class", "sv-liens");
  svg.innerHTML = `<defs>${cs.map(c => `<marker id="${id(c)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join("")}</defs>`
    + L.traits.map(t => `<line class="${t.sorte}" x1="${t.x1}" y1="${t.y1}" x2="${t.x2}" y2="${t.y2}" stroke="${t.coul}"${t.sorte === "va" ? ` marker-end="url(#${id(t.coul)})"` : ""}/>${t.sorte !== "va" ? `<circle cx="${t.x1}" cy="${t.y1}" r="3.5" fill="${t.coul}"/>` : ""}`).join("");
  calque.appendChild(svg);
}
function pointsSurvol() {             // les points : un réglage de survol existe pour cette case (champs, panneau.js)
  if (!svRegle()) return;
  panneau.querySelectorAll(".sv-pt").forEach(p => { const oui = p.dataset.ks.split(" ").some(k => lire(k) != null); p.hidden = !oui; p.closest(".rang").classList.toggle("sv-mod", oui); });
  panneau.querySelectorAll(".rubriques [data-rub]").forEach(b => {      // une rubrique qui contient un réglage de survol : un point sur son icône
    const r = b.dataset.rub, oui = r !== "tout" && [...panneau.querySelectorAll(`.grp[data-r="${r}"] .sv-pt`)].some(p => !p.hidden);
    b.classList.toggle("sv-mod", oui);
  });
}
(() => {                              // le bouton de la barre du haut
  const g = document.getElementById("etat-survol"); if (!g) return;
  g.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { b.blur(); passeSurvol(b.dataset.v === "sv"); }));
  if (window.atelierCommande) atelierCommande({ menu: "Présentation", apres: "telephone", titre: "Mode Survol (S)", nom: "survol" }, () => passeSurvol(!enSurvol));
})();
/* La fenêtre « Dégradé » du fond (degrades.js) : en mode Survol, elle lit et écrit le dégradé au survol ; en Normal, l'ordinaire. */
const DEGRADE_FOND = {
  titre: "Dégradé",
  lit: () => { const c = vueSurvol((P.el[sel] || {}).c); return c && c.deg && c.deg.c1 && c.deg.c2 ? c.deg : null; },
  ecrit: d => { (sels.length ? sels : [sel]).forEach(s => { if (!s) return; const c = itemDe(s, true).c; if (svRegle(s)) { const q = svCle(s); (c[q] = c[q] || {}).deg = copie(d); if (q === "svx") lieSvx(s); } else c.deg = copie(d); }); },
};
/* Un objet qui n'apparaît qu'au survol d'un autre (P.el[s].svpar : le sélecteur de cet autre objet, son « déclencheur ») : caché d'ordinaire,
   il se montre quand la souris passe sur le déclencheur, à la durée et à l'allure de son passage, et reste là tant que la souris est sur lui
   (revele, moteur.js). Ajouté en mode Survol, un objet s'attache à l'objet choisi ; rien de choisi : l'appli demande lequel (choixPar).
   Dans l'éditeur, il se voit quand son déclencheur est montré survolé, ou quand on le choisit (en pâle en mode Normal : marqueVus). Choisi en
   mode Survol, il se règle tel qu'il apparaît : son déclencheur est montré survolé (montreQui), et le volet, les poignées et les gestes règlent
   ses réglages ordinaires (svRegle) ; il n'a pas de survol à lui, son c.sv ne dit que le temps de son apparition. */
let choixPar = null;                  // l'objet qui attend qu'on clique sur son déclencheur
function marqueVus() {                // l'objet choisi qui n'apparaît qu'au survol : on le voit quand même, en pâle, pour le régler
  if (!doc) return;
  const e = sel && P.el[sel] && P.el[sel].svpar && !enSurvol ? trouve(sel) : null;
  doc.querySelectorAll("[data-mep-vu]").forEach(x => { if (x !== e) x.removeAttribute("data-mep-vu"); });
  if (e && !e.hasAttribute("data-mep-vu")) e.setAttribute("data-mep-vu", "");
}
const casesPassage = (q, t) => { q = q || "sv"; t = t || {}; return `${num("Durée", `c.${q}.duree`, { min: 0, max: 2000, pas: 10, u: "ms", ph: t.duree != null ? t.duree : 200 })}${num("Retard", `c.${q}.retard`, { min: 0, max: 2000, pas: 10, u: "ms", ph: t.retard || 0 })}${choix("Allure", `c.${q}.courbe`, COURBES_SURVOL)}`; };      // le passage au survol : sa durée, l'attente avant qu'il commence, son allure (t : ceux qu'il prend sinon)
const APPARITIONS = [["", "Fondu"], ["bas", "Monte"], ["haut", "Descend"], ["droite", "Arrive de la droite"], ["gauche", "Arrive de la gauche"], ["grandit", "Grandit"], ["retrecit", "Rétrécit"]];      // voir APPARAIT, moteur.js
const casesApparition = () => {       // l'apparition d'un objet qui n'apparaît qu'au survol : son effet, et son temps (vide : celui du passage de son déclencheur)
  const t = ((P.el[(P.el[sel] || {}).svpar] || {}).c || {}).sv || {};
  return `${choix("Apparition", "c.sv.ap", APPARITIONS)}${num("Durée", "c.sv.duree", { min: 0, max: 2000, pas: 10, u: "ms", ph: t.duree != null ? t.duree : 200 })}${num("Retard", "c.sv.retard", { min: 0, max: 2000, pas: 10, u: "ms", ph: t.retard || 0 })}${choix("Allure", "c.sv.courbe", COURBES_SURVOL)}`;
};
const nomPar = s => { const e = s && trouve(s); return e ? ((P.el[s] || {}).alias || nomDe(e)) : "un objet retiré"; };
function attachePar(s, par) {         // par : le sélecteur du déclencheur ; rien : l'objet redevient toujours visible
  const it = itemDe(s, true); if (!it) return;
  if (par && par !== s) it.svpar = par; else delete it.svpar;
}
function demandePar(s) {              // la prochaine fois qu'on clique un objet sur la page, il devient le déclencheur de s
  choixPar = s; document.body.classList.add("choix-par");
  dit("Clique sur l'objet qui doit le faire apparaître au survol. Échap : il reste toujours visible.", 15000);
}
function finChoixPar(t) {             // t : l'élément cliqué (rien : on annule)
  const s = choixPar; choixPar = null; document.body.classList.remove("choix-par"); if (typeof s === "function") { s(t); return; }      // un autre réglage demande un objet de la page (Clics.designe)
  if (!s || !t) { if (s) dit("Il reste toujours visible."); return; }
  const T = selecteur(t), e = trouve(s);
  if (!T || T === s || t === doc.body || t === doc.documentElement || (e && (e.contains(t) || (t.contains(e) && !estBoite(T) && !enfantsBoite(T).length)))) { dit("Cet objet ne peut pas le faire apparaître : il reste toujours visible."); return; }
  attachePar(s, T); rendu(); valide(); choisit(e, false, true); peint();
  dit(`Il apparaît maintenant au survol de « ${nomPar(T)} ».`);
}
function attacheNeuf(s, par) {        // un objet ajouté en mode Survol (ajoute, editeur.js)
  if (par && par !== s && trouve(par)) { attachePar(s, par); rendu(); dit(`Ajouté : il n'apparaîtra qu'au survol de « ${nomPar(par)} ».`, 7000); }
  else demandePar(s);
}
function groupeRevele() {             // la rubrique « Animation » d'un objet : apparaître seulement au survol d'un autre
  const it = P.el[sel] || {}, par = it.svpar;
  return groupe("revele", "Apparaît au survol d'un autre objet", par
    ? `<p class="petit">Caché d'ordinaire, il apparaît quand la souris passe sur « ${esc(nomPar(par))} », et reste là tant que la souris est sur lui. Au toucher, un appui sur « ${esc(nomPar(par))} » le montre. Sans durée réglée ici, il prend celle du passage de « ${esc(nomPar(par))} ».</p>${casesApparition()}<div class="outils"><button data-act="parVoir" title="Choisir l'objet qui le fait apparaître">Aller à « ${esc(nomPar(par))} »</button><button data-act="parChoix" title="Cliquer ensuite sur un autre objet de la page">Changer d'objet</button><button data-act="parRetire" title="Il ne se cache plus">Toujours visible</button></div>`
    : `<p class="petit">Toujours visible. Il peut aussi rester caché et n'apparaître que quand la souris passe sur un autre objet.</p><div class="outils"><button data-act="parChoix" title="Cliquer ensuite sur l'objet de la page qui doit le faire apparaître">Seulement au survol d'un objet…</button>${boiteDe(sel) ? bouton("parBoite", "Seulement au survol de sa boîte") : ""}</div>`, !!par);
}
const FAITS_SURVOL = { passeSurvol: () => passeSurvol(true), voirSurvol: voirPassage,
  parChoix: () => { if (sel) demandePar(sel); },
  parRetire: () => { if (sel) { attachePar(sel, null); rendu(); valide(); peint(); } },
  parVoir: () => { const T = sel && P.el[sel] && P.el[sel].svpar, e = T && trouve(T); if (e) { choisit(e, false, true); peint(); } },
};
