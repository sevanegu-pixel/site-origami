/* Origami Atelier : le mode « Survol » (bouton « Normal / Survol » de la barre du haut, touche S).
   En mode Survol, l'objet choisi se montre comme quand la souris passe dessus, et tout le volet de droite règle cette version-là :
   les cases d'allure (couleurs, fond, dégradé, police, bordure, coins, ombre, filtres…) écrivent dans c.sv au lieu de c (lire et
   ecrire, panneau.js). Une case sans réglage de survol montre la valeur normale, en pâle ; un point marque chaque réglage qui diffère
   du normal, un clic sur le point l'annule. Ce qui ne doit pas changer au survol (le texte, le lien, la place, la taille) est grisé :
   un objet qui bouge trop échappe à la souris et clignote. Le mode revient en « Normal » quand on change de page, quand on passe en
   « Naviguer » et quand un geste déplace ou découpe un objet.
   Un vrai survol ne se garde pas : la souris est au volet, pas sur l'objet. Les règles « :hover » de la page (celles des réglages comme
   celles du gabarit) sont donc recopiées dans une feuille à part, écrites pour un attribut que l'objet montré porte (et les zones qui le
   contiennent : une zone est survolée quand ce qu'elle contient l'est). Rien de tout cela n'est enregistré, ni fabriqué. */
"use strict";
let survolMontre = null;              // l'objet dont on montre le survol
let enSurvol = false;                 // le mode « Survol » : le volet règle la version survolée
const DANS_SURVOL = ".mepw-cadre,.mepw-liens>li>a,.mepw-bt,.mepw-res a,.mepw-res button,summary,.mepw-bloc,.mepw-film-f,.mepw-def";      // dans un élément tout fait : ce qui répond à la souris (images d'une galerie, liens d'un menu, boutons…)
/* Les réglages qui ont une version survolée : leur chemin en mode Survol. Ceux d'allure passent sous c.sv ; la taille du texte et l'interligne
   (réglés par appareil en temps normal) y passent aussi, communs aux deux appareils ; les réglages « Au survol » d'un élément tout fait
   (galerie, menu, pastilles…) restent les leurs. */
const SV_C = /^c\.(color|bg|deg|bgi|bgs|bgsv|bgx|bgy|bgr|voile|bgtexte|font|gras|ital|deco|maj|ls|ws|ombt|contour|op|rayon|rayons|rond|bd|omb|fil|bflou|mel|curseur)(\.|$)/;
const SV_G = { "g.fs": "c.sv.fs", "g.lh": "c.sv.lh" };
const SV_A = /^a\.(fonds|couleurs|survol|cs|fs|ts|zoom|trait|te)$/;
const SV_ANCIENS = { "c.sv.bd.c": "c.sv.bdc", "c.sv.fil.lum": "c.sv.lum" };      // deux réglages d'avant ce mode, gardés tels quels : la couleur de bordure et la luminosité au survol
function cheminSv(k) {                // le chemin que règle la case k en mode Survol ; "" : elle ne change pas au survol
  if (/^c\.sv\./.test(k) || SV_A.test(k)) return k;
  if (SV_C.test(k)) return "c.sv." + k.slice(2);
  return SV_G[k] || "";
}
function vueSurvol(c) {               // l'allure de l'objet telle qu'on la voit au survol (pour le volet : le dégradé montré, l'image de fond…)
  if (!enSurvol || !c || !c.sv) return c;
  const v = {}; for (const k in c.sv) if (SV_C.test("c." + k)) v[k] = c.sv[k];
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
    if (e.tagName === "MEP-A") { e.querySelectorAll(DANS_SURVOL).forEach(x => porte.add(x)); [].forEach.call(e.children, x => { if (x.tagName === "A") porte.add(x); }); }
  }
  doc.querySelectorAll("[data-mep-survol]").forEach(x => { if (!porte.has(x)) x.removeAttribute("data-mep-survol"); });
  porte.forEach(x => { if (!x.hasAttribute("data-mep-survol")) x.setAttribute("data-mep-survol", ""); });
  if (!e) { survolMontre = null; if (st) st.remove(); return; }
  if (!st) { st = doc.createElement("style"); st.id = "mep-survol"; doc.head.appendChild(st); }
  const t = reglesSurvol(); if (st.textContent !== t) st.textContent = t;
  pointsSurvol();                      // un réglage vient peut-être de changer : les points du volet suivent
}
let passeMinute = 0, voirMinute = 0;
const dureeSurvol = s => { const c = ((P.el[s] || {}).c || {}).sv || {}; return Math.max(0, +(c.duree == null ? 200 : c.duree) || 0); };
function joue(s, ms) {                // le passage d'un état à l'autre se joue, à la durée réglée (la page d'édition coupe sinon les transitions)
  const H = doc.documentElement.classList; H.add("mep-passe"); void doc.body.offsetWidth;
  survolMontre = s || null; survolAJour(); signature = "";
  clearTimeout(passeMinute); passeMinute = setTimeout(() => H.remove("mep-passe"), Math.max(ms || 0, 400) + 400);
}
function montreSurvol(s) {            // s : l'objet, ou null pour cacher
  if (!doc || (s || null) === survolMontre) return;
  joue(s, dureeSurvol(s || survolMontre));
}
function cacheSurvol() {              // un geste commence, on écrit un texte : l'objet reprend son allure ordinaire, d'un coup (en mode Survol, il la garde)
  if (enSurvol) return;
  clearTimeout(voirMinute);
  if (!survolMontre) return;
  survolMontre = null; clearTimeout(passeMinute); if (doc) doc.documentElement.classList.remove("mep-passe"); survolAJour(); signature = "";
}
function suitSurvol() {               // un autre objet est choisi : en mode Survol, c'est lui qu'on montre survolé
  if (enSurvol) { clearTimeout(voirMinute); if (survolMontre !== sel) { if (doc) doc.documentElement.classList.remove("mep-passe"); survolMontre = sel || null; survolAJour(); signature = ""; } }
  else if (survolMontre && survolMontre !== sel) cacheSurvol();
}
function peintBoutonSurvol() {
  const g = document.getElementById("etat-survol"); document.body.classList.toggle("en-survol", enSurvol);
  if (g) g.querySelectorAll("button").forEach(b => { const on = (b.dataset.v === "sv") === enSurvol; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
}
function passeSurvol(on, pourquoi) {  // on : vrai pour le mode Survol ; pourquoi : un mot dit en revenant en Normal tout seul
  on = !!on;
  if (on && (mode !== "edit" || !doc || jadis)) { if (on !== enSurvol) dit(jadis ? "Un enregistrement d'avant se regarde sans se régler" : "Le survol se règle en mode « Éditer »"); peintBoutonSurvol(); return; }
  if (on === enSurvol) { peintBoutonSurvol(); return; }
  enSurvol = on; peintBoutonSurvol(); clearTimeout(voirMinute);
  if (doc) { if (pourquoi) cacheSurvol(); else montreSurvol(on ? sel : null); }
  if (pourquoi) dit(pourquoi);
  if (typeof peint === "function") peint();
}
const quitteSurvol = quoi => { if (enSurvol) passeSurvol(false, `Retour en « Normal » : ${quoi} change la version normale`); };      // un geste qui déplace, étire ou découpe
function voirPassage() {              // « ▶ Voir » : l'allure normale un instant, puis le passage vers le survol, à la durée réglée
  if (!doc || !sel) return;
  const s = sel; clearTimeout(voirMinute); clearTimeout(passeMinute); doc.documentElement.classList.remove("mep-passe"); survolMontre = null; survolAJour(); signature = "";
  voirMinute = setTimeout(() => { if (sel === s && enSurvol) joue(s, dureeSurvol(s)); }, 650);
}
/* Le volet en mode Survol : ce qui ne change pas au survol est grisé, chaque réglage qui diffère du normal porte un point. */
function marqueSurvol() {             // après chaque dessin du volet (peint, panneau.js)
  panneau.classList.toggle("en-survol", enSurvol);
  if (!enSurvol || !sel) return;
  const tete = panneau.querySelector(".entete");
  if (tete && !panneau.querySelector(".sv-bandeau")) tete.insertAdjacentHTML("afterend", `<div class="sv-bandeau"><b>Survol</b><span>Les réglages ci-dessous ne valent que quand la souris passe sur l'objet. Un point : différent du normal.</span><div class="outils"><button data-sv="voir" title="Rejouer le passage de l'allure normale à l'allure survolée">▶ Voir</button><button data-sv="fin" title="Revenir aux réglages normaux (touche S)">Normal</button></div></div>`);
  const b = panneau.querySelector(".sv-bandeau"); if (b) { b.querySelector('[data-sv="voir"]').onclick = voirPassage; b.querySelector('[data-sv="fin"]').onclick = () => passeSurvol(false); }
  panneau.querySelectorAll("[data-act=passeSurvol]").forEach(x => x.closest(".outils").remove());
  panneau.querySelectorAll(".grp").forEach(g => {
    const ks = [...g.querySelectorAll("[data-k]")];
    if (ks.some(i => cheminSv(i.dataset.k))) return;
    g.classList.add("sv-non"); g.inert = true;      // rien là-dedans ne change au survol : le texte, le lien, la place, les marges…
    const t = g.querySelector("h2"); if (t && !t.querySelector(".sv-dit")) t.insertAdjacentHTML("beforeend", `<small class="sv-dit">ne change pas au survol</small>`);
    if (g.dataset.g === "place" && t) t.insertAdjacentHTML("afterend", `<p class="petit sv-ou">Glisser, tourner ou grossir au survol : rubrique « Animation », « Au survol de la souris ».</p>`);
  });
  panneau.querySelectorAll("[data-k]").forEach(i => {
    if (cheminSv(i.dataset.k)) return;
    i.disabled = true; const r = i.closest(".rang"); if (r) { r.classList.add("sv-non"); r.title = "Ne change pas au survol"; }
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
function pointsSurvol() {             // les points : un réglage de survol existe pour cette case (champs, panneau.js)
  if (!enSurvol) return;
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
  ecrit: d => { (sels.length ? sels : [sel]).forEach(s => { if (!s) return; const c = itemDe(s, true).c; if (enSurvol) (c.sv = c.sv || {}).deg = copie(d); else c.deg = copie(d); }); },
};
const FAITS_SURVOL = { passeSurvol: () => passeSurvol(true), voirSurvol: voirPassage };
