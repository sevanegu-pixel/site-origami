/* Origami Atelier : ce que le site cache tant qu'on ne clique pas, et ses états (lot 19).
   1. Ce qui est caché : le menu du téléphone (un <details> fermé), un sous-menu qui ne paraît qu'au survol de son lien (« Spectacles »),
      la visionneuse qui montre une image en grand (un élément [hidden]), un message caché d'un formulaire. En mode Éditer, rien de cela
      ne s'ouvre tout seul : choisir dans les calques ce qui est dedans l'ouvre (devoile), et le groupe « Caché tant qu'on ne clique pas »
      du volet ouvre ou ferme le tout depuis ce qui le déclenche (le bouton du menu, le lien du sous-menu, une image de galerie). Ce qui a
      été ouvert reste ouvert tant que la sélection est dedans ou sur ce qui l'ouvre, puis se referme. Rien de tout cela n'est enregistré :
      l'élément ouvert garde ses réglages ordinaires, qui valent aussi quand le visiteur l'ouvre.
      Un sous-menu au survol : les règles « :hover » et « :focus-within » des feuilles de la page qui font paraître un élément contenu
      (display, visibility, opacity…) sont recopiées pour l'attribut data-mep-ouvre, posé sur ce qui le contient (reglesOuvre).
   2. Les états : « Page en cours » (le lien du menu de la page où l'on est : aria-current, ou mepw-ici dans un menu ajouté) et « Après
      défilement » (l'en-tête quand la page a défilé : la classe « scrolled » que le script du gabarit lui donne). Ce sont deux variantes du
      mode Survol (survol.js) : le volet entier règle alors c.ici ou c.dfl au lieu de c.sv (svCle), avec les mêmes cases, les mêmes points
      et la même place en écart. moteur.js les écrit sous ETAT_CSS. Dans l'éditeur, l'état se montre par une classe sur <html>
      (mep-etat-ici, mep-etat-dfl), et par aria-current ou « scrolled » posés le temps du réglage (montreEtat). */
"use strict";
let devoiles = [];                     // ce qui a été ouvert : [{ e, par, quoi, defait }] (par : ce qui l'ouvre, s'il a été ouvert depuis lui ; quoi : « details », « cache » ou « survol », la façon dont c'était caché)
const ETATS = { ici: { nom: "Page en cours", dit: "le lien de la page où l'on est, dans un menu" }, dfl: { nom: "Après défilement", dit: "l'en-tête quand la page a défilé" } };
const REVELE_CSS = /(^|;)\s*(display|visibility|opacity|max-height|height|clip-path|transform|translate|pointer-events)\s*:/;
let ouvreCache = null;                // { doc, regles: [{ texte, cibles }] } : les règles qui font paraître un élément au survol de ce qui le contient
function reglesOuvre() {
  if (ouvreCache && ouvreCache.doc === doc) return ouvreCache.regles;
  const r = [], lit = (regles, avant, apres) => {
    for (const x of regles) {
      if (x.selectorText != null) {
        if (!/:(hover|focus-within)/.test(x.selectorText) || !REVELE_CSS.test(x.style.cssText)) continue;
        const parts = x.selectorText.split(",").map(p => p.trim()).filter(p => /:(hover|focus-within)[^\s>+~]*[\s>+~]+\S/.test(p));      // le survol d'un élément fait paraître ce qu'il contient
        if (!parts.length) continue;
        const cibles = parts.map(p => p.replace(/:(hover|focus-within)/g, "").replace(/html:not\(\.mep-edit\)/g, "html"));
        r.push({ texte: avant + parts.map(p => p.replace(/html:not\(\.mep-edit\)/g, "html.mep-edit").replace(/:(hover|focus-within)/g, "[data-mep-ouvre]")).join(",") + "{" + x.style.cssText + "}" + apres, cibles });
      }
      else if (x.cssRules && x.cssRules.length && !/^@(-webkit-)?keyframes/.test(x.cssText)) lit(x.cssRules, avant + x.cssText.slice(0, x.cssText.indexOf("{") + 1), "}" + apres);
    }
  };
  if (doc) [...doc.styleSheets].forEach(f => { if (f.ownerNode && /^mep-(ouvre|survol)$/.test(f.ownerNode.id)) return; try { lit(f.cssRules, "", ""); } catch (e) {} });
  ouvreCache = { doc, regles: r };
  return r;
}
const fermeLe = e => { for (let p = e; p; p = p.parentElement) { const d = enDetails(p); if (d && !d.open) return true; p = d || p; } return false; };      // dans un <details> fermé (le navigateur lui laisse une boîte)
const vu = e => !!e && e.getClientRects().length > 0 && win.getComputedStyle(e).visibility !== "hidden" && !fermeLe(e);
function auSurvol(e) {                // e paraît au survol de ce qui le contient
  if (!e || e.nodeType !== 1) return false;
  return reglesOuvre().some(x => x.cibles.some(c => { try { return e.matches(c); } catch (er) { return false; } }));
}
const enDetails = e => { const d = e && e.closest && e.closest("details"); return d && !(e === d || (e.closest("summary") && e.closest("summary").parentElement === d)) ? d : null; };      // le <details> dont e est le contenu (pas son bouton)
function devoilable(e) {              // un élément du site caché tant qu'on ne clique pas, qui s'ouvre dans l'éditeur (pour les calques)
  if (!e || e.nodeType !== 1 || e.tagName === "MEP-A" || e.tagName === "MEP-F" || e.tagName === "MEP-S") return false;
  if (e.hasAttribute("hidden") && !e.closest("mep-a,mep-f")) return true;
  return win.getComputedStyle(e).display === "none" && auSurvol(e);
}
function ouvreUn(e, par) {            // ouvre un élément caché ; rend vrai si quelque chose a changé
  if (!e || devoiles.some(x => x.e === e)) return false;
  if (e.tagName === "DETAILS") {
    if (e.open) return false;
    e.open = true; devoiles.push({ e, par, quoi: "details", defait: () => { e.open = false; } }); return true;
  }
  if (e.hasAttribute("hidden")) {
    e.removeAttribute("hidden");
    const im = e.querySelector("img"), vide = im && !im.getAttribute("src");      // la visionneuse attend l'image qu'on lui donnera : on lui en prête une
    if (vide) { const g = par && (par.closest("[data-full]") || par.querySelector("[data-full]")), src = g ? g.dataset.full : ((doc.querySelector("[data-full]") || {}).dataset || {}).full || ((doc.querySelector("main img") || {}).currentSrc || ""); if (src) im.setAttribute("src", src); }
    devoiles.push({ e, par, quoi: "cache", defait: () => { e.setAttribute("hidden", ""); if (vide && im) im.removeAttribute("src"); } }); return true;
  }
  if (win.getComputedStyle(e).display === "none" && auSurvol(e)) {
    const chaine = []; for (let p = e.parentElement; p && p !== doc.documentElement; p = p.parentElement) if (!p.hasAttribute("data-mep-ouvre")) { p.setAttribute("data-mep-ouvre", ""); chaine.push(p); }
    poseOuvre();
    if (win.getComputedStyle(e).display === "none") { chaine.forEach(p => p.removeAttribute("data-mep-ouvre")); poseOuvre(); return false; }
    devoiles.push({ e, par, quoi: "survol", defait: () => { chaine.forEach(p => p.removeAttribute("data-mep-ouvre")); } }); return true;
  }
  return false;
}
function poseOuvre() {                // la feuille qui recopie les règles de survol pour ce qui est ouvert
  let st = doc.getElementById("mep-ouvre");
  if (!doc.querySelector("[data-mep-ouvre]")) { if (st) st.remove(); return; }
  if (!st) { st = doc.createElement("style"); st.id = "mep-ouvre"; doc.head.appendChild(st); }
  ecritFeuille(st, reglesOuvre().map(x => x.texte).join("\n"));
}
function devoile(e) {                 // ouvre tout ce qui cache e : les <details>, les éléments cachés, les sous-menus qui le contiennent
  let n = 0;
  for (let p = e; p && p !== doc.body && p !== doc.documentElement; p = p.parentElement) {
    const d = enDetails(p); if (d && ouvreUn(d)) n++;
    if (p.hasAttribute("hidden") || (win.getComputedStyle(p).display === "none" && auSurvol(p))) { if (ouvreUn(p)) n++; }
  }
  return n;
}
function fermeDevoiles(garde) {       // referme ce qui a été ouvert, sauf ce que garde(x) retient
  if (!devoiles.length) return false;
  const reste = [], partis = [];
  devoiles.forEach(x => { if (x.e.ownerDocument === doc && garde && garde(x)) reste.push(x); else partis.push(x); });
  partis.reverse().forEach(x => { if (x.e.ownerDocument === doc) x.defait(); });
  devoiles = reste;
  if (doc) poseOuvre();
  return partis.length > 0;
}
function suitDevoile() {              // la sélection change (choisit, editeur.js)
  if (!doc) return;
  if (mode !== "edit") { fermeDevoiles(); return; }
  const e = sel && trouve(sel);
  fermeDevoiles(x => e && (x.e.contains(e) || (x.par && x.par.isConnected && (x.par === e || x.par.contains(e) || e.contains(x.par)))));
  if (e) Zones.devoile(e);            // dans un onglet, un volet fermé d'un module ajouté : il s'ouvre (zones.js)
  if (e && !vu(e)) devoile(e);
  if (etatEdite) montreEtat(etatEdite);
}
/* Le groupe « Caché tant qu'on ne clique pas » : ce que l'objet choisi ouvre (le menu du téléphone depuis son bouton, un sous-menu depuis
   son lien, la visionneuse depuis une image de galerie), et ses états. */
function cachesDe(e) {                // [{ quoi, nom, e }] : ce que e ouvre, ou ce qui le cache
  const r = [], vus = new Set(), ajoute = (quoi, nom, x) => { if (x && !vus.has(x)) { vus.add(x); r.push({ quoi, nom, e: x }); } };
  if (!e || e === doc.body) return r;
  const d = e.tagName === "DETAILS" ? e : e.closest("summary") ? e.closest("summary").parentElement : enDetails(e);
  if (d && d.tagName === "DETAILS" && !d.closest("mep-a")) ajoute("details", d.classList.contains("menu") || d.querySelector("nav") ? "le menu du téléphone" : "ce volet", d);
  const caches = [...e.querySelectorAll("*")].filter(x => win.getComputedStyle(x).display === "none" && auSurvol(x) && !x.closest("mep-a")).filter((x, i, l) => !l.some(y => y !== x && y.contains(x)));
  for (let p = e; p && p !== doc.body; p = p.parentElement) if (devoiles.some(o => o.e === p && o.quoi === "survol")) caches.push(p);
  caches.forEach(x => ajoute("survol", x.closest("nav,header") ? "le sous-menu" : "ce qui paraît au survol", x));
  const lb = doc.querySelector(".lightbox"), g = e.closest("[data-full]");
  if (lb && !lb.closest("mep-a") && (g || e === lb || lb.contains(e))) ajoute("cache", "la visionneuse (l'image en grand)", lb);
  for (let p = e; p && p !== doc.body; p = p.parentElement) if (p.hasAttribute("hidden") || devoiles.some(o => o.e === p && o.quoi === "cache")) ajoute("cache", "cet élément caché", p);
  return r;
}
const estOuvert = x => x.quoi === "details" ? x.e.open : devoiles.some(o => o.e === x.e);
function basesDfl() {                 // ce que le gabarit change quand la page a défilé (les éléments qui reçoivent la classe « scrolled »)
  if (!doc) return [];
  const sels = new Set(), lit = regles => { for (const x of regles) { if (x.selectorText) (x.selectorText.match(/[^\s>+~,()]*\.scrolled\b/g) || []).forEach(m => { const b = m.replace(/\.scrolled\b/, ""); if (b) sels.add(b); }); else if (x.cssRules) lit(x.cssRules); } };
  [...doc.styleSheets].forEach(f => { try { lit(f.cssRules); } catch (e) {} });
  const r = new Set(); sels.forEach(s => { try { doc.querySelectorAll(s).forEach(x => r.add(x)); } catch (e) {} });
  doc.querySelectorAll(".scrolled").forEach(x => r.add(x));
  return [...r];
}
const lienEtat = e => e && (e.closest("a") || e.querySelector("a"));
const aIci = e => !!(e && e.closest("nav,header,mep-a") && lienEtat(e));
const aDfl = e => !!e && basesDfl().some(b => b === e || b.contains(e));
function montreEtat(q) {              // l'état q se voit dans la page (rien : l'allure ordinaire)
  if (!doc) return;
  const H = doc.documentElement.classList; H.toggle("mep-etat-ici", q === "ici"); H.toggle("mep-etat-dfl", q === "dfl");
  doc.querySelectorAll("[data-mep-ici]").forEach(a => { a.removeAttribute("aria-current"); a.removeAttribute("data-mep-ici"); });
  doc.querySelectorAll("[data-mep-dfl]").forEach(x => { x.classList.remove("scrolled"); x.removeAttribute("data-mep-dfl"); });
  if (q === "ici") { const e = sel && trouve(sel), a = e && (e.closest("a") || (e.tagName !== "NAV" && e.querySelector("a"))); if (a && !a.hasAttribute("aria-current")) { a.setAttribute("aria-current", "page"); a.setAttribute("data-mep-ici", ""); } }
  if (q === "dfl") {
    basesDfl().forEach(x => { if (!x.classList.contains("scrolled")) { x.classList.add("scrolled"); x.setAttribute("data-mep-dfl", ""); } });
    if (!win.__mepDfl) { win.__mepDfl = 1; win.addEventListener("scroll", () => { if (etatEdite === "dfl") setTimeout(() => montreEtat("dfl"), 0); }, { passive: true }); }      // le script du gabarit l'enlève quand la page remonte
  }
}
function passeEtat(q) {               // « Régler l'allure… » : le mode Survol, pour cet état
  if (!q) { passeSurvol(false); return; }
  passeSurvol(true, "", q);
}
const bandeauEtat = q => `<div class="sv-bandeau sv-etat"><b>${ETATS[q].nom}</b><span>Les réglages ci-dessous ne valent que pour ${ETATS[q].dit}. Un point : différent du normal.</span>`
  + `${q === "ici" && sel && !aIci(trouve(sel)) ? `<span class="petit sv-aide">Cet objet n'est pas un lien de menu : cet état ne le changera que s'il est dans le lien de la page en cours.</span>` : ""}`
  + `${q === "dfl" && sel && !aDfl(trouve(sel)) ? `<span class="petit sv-aide">Le gabarit ne change pas cet objet quand la page défile : cet état ne le changera pas.</span>` : ""}`
  + `<div class="outils">${Object.keys(ETATS).filter(k => k !== q).map(k => `<button data-etat="${k}" title="Régler plutôt l'autre état">${ETATS[k].nom}</button>`).join("")}<button data-sv="fin" title="Revenir aux réglages normaux">Normal</button></div></div>`;
function brancheBandeauEtat(b) {
  b.querySelector('[data-sv="fin"]').onclick = () => passeSurvol(false);
  b.querySelectorAll("[data-etat]").forEach(x => { x.onclick = () => passeEtat(x.dataset.etat); });
}
function groupeCaches() {             // le groupe du volet (panneau.js)
  const e = sel && trouve(sel); if (!e || mode !== "edit") return "";
  const L = cachesDe(e), ici = aIci(e) && !enSurvol, dfl = aDfl(e) && !enSurvol;
  if (!L.length && !ici && !dfl) return "";
  const lignes = L.map((x, i) => `<div class="rang"><label>${esc(x.nom[0].toUpperCase() + x.nom.slice(1))}</label><div class="outils">${bouton("cacheBascule", estOuvert(x) ? "Fermer" : "Ouvrir", ` data-v="${i}" title="${estOuvert(x) ? "Le refermer dans l'éditeur (rien n'est enregistré)" : "L'ouvrir dans l'éditeur pour le régler : il reste ouvert tant que tu travailles dedans"}"`)}</div></div>`).join("");
  const etats = (ici ? `<div class="outils">${bouton("etatIci", "Régler l'allure « page en cours »", ' title="Tout le volet règle alors l\'allure de ce lien quand on est sur sa page (couleur, trait, fond…)"')}</div>` : "")
    + (dfl ? `<div class="outils">${bouton("etatDfl", "Régler l'allure « après défilement »", ' title="Tout le volet règle alors ce que devient cet objet quand la page a défilé (fond de l\'en-tête, taille, couleurs…)"')}</div>` : "");
  return groupe("caches", "Caché tant qu'on ne clique pas", (L.length ? lignes + `<p class="petit">Dans l'éditeur, rien ne s'ouvre tout seul. Ouvert ici, il se règle comme le reste ; ses réglages valent aussi quand le visiteur l'ouvre. Il se referme quand tu choisis autre chose.</p>` : "")
    + (etats ? (L.length ? sous("États") : "") + etats + `<p class="petit">${[ici ? "« Page en cours » : l'allure du lien quand le visiteur est sur sa page" : "", dfl ? "« Après défilement » : l'allure quand la page a défilé" : ""].filter(Boolean).join(". ")}.</p>` : ""), true);
}
const FAITS_ETATS = {
  cacheBascule: ev => {
    const e = sel && trouve(sel), x = cachesDe(e)[+ev.currentTarget.dataset.v]; if (!x) return;
    if (estOuvert(x)) fermeDevoiles(o => o.e !== x.e && !x.e.contains(o.e));
    else if (x.quoi === "details") { if (!ouvreUn(x.e, e)) x.e.open = true; }
    else ouvreUn(x.e, e);
    peint();
  },
  etatIci: () => { rubVoulue = "texte"; passeEtat("ici"); }, etatDfl: () => { rubVoulue = "fond"; passeEtat("dfl"); },      // la rubrique où sont ces boutons (Lien, Contenu) ne change pas dans un état : on ouvre celle qui sert
};
