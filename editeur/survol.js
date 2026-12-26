/* Origami Atelier : montrer le survol pendant qu'on édite (volet de droite, « Montrer le survol »).
   Un vrai survol ne se garde pas : la souris est au volet, pas sur l'objet. Les règles « :hover » de la page (celles des réglages comme
   celles du gabarit) sont donc recopiées dans une feuille à part, écrites pour un attribut que l'objet montré porte (et les zones qui le
   contiennent : une zone est survolée quand ce qu'elle contient l'est). Rien de tout cela n'est enregistré, ni fabriqué. */
"use strict";
let survolMontre = null;              // l'objet dont on montre le survol
const DANS_SURVOL = ".mepw-cadre,.mepw-liens>li>a,.mepw-bt,.mepw-res a,.mepw-res button,summary,.mepw-bloc,.mepw-film-f,.mepw-def";      // dans un élément tout fait : ce qui répond à la souris (images d'une galerie, liens d'un menu, boutons…)
const boutonSurvol = () => `<div class="outils"><button data-act="montreSurvol" class="survole${survolMontre && survolMontre === sel ? " on" : ""}" title="Voir l'objet comme quand la souris passe dessus, sans quitter ce volet">👁 ${survolMontre && survolMontre === sel ? "Cacher le survol" : "Montrer le survol"}</button></div>`;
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
}
let passeSurvol = 0;
function montreSurvol(s) {            // s : l'objet, ou null pour cacher ; le passage d'un état à l'autre se joue, à la durée réglée
  if (!doc || (s || null) === survolMontre) return;
  const H = doc.documentElement.classList; H.add("mep-passe"); void doc.body.offsetWidth;
  const sv = ((P.el[s || survolMontre] || {}).c || {}).sv || {};
  survolMontre = s || null; survolAJour(); signature = "";
  clearTimeout(passeSurvol); passeSurvol = setTimeout(() => H.remove("mep-passe"), Math.max(1200, (sv.duree || 0) + 200));      // un passage lent va jusqu'au bout
}
function cacheSurvol() {              // un geste commence, un autre objet est choisi : l'objet reprend son allure ordinaire, d'un coup
  if (!survolMontre) return;
  survolMontre = null; clearTimeout(passeSurvol); if (doc) doc.documentElement.classList.remove("mep-passe"); survolAJour(); signature = "";
  panneau.querySelectorAll('[data-act="montreSurvol"]').forEach(b => { b.classList.remove("on"); b.textContent = "👁 Montrer le survol"; });
}
const FAITS_SURVOL = { montreSurvol: () => { montreSurvol(survolMontre === sel ? null : sel); peint(); } };
