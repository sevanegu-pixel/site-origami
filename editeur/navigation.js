/* Origami Atelier : « Toute la page », rubrique « Navigation ». Le passage d'une page à l'autre (sa fenêtre : passages.js), le menu du haut en liens ou en
   ☰, le défilement, la barre de défilement, les liens dans les textes, le texte sélectionné : ces réglages valent d'office pour toutes les pages
   (PORTEE.nav, portee.js) et declNavigation (moteur.js) les traduit. Puis, pour la page ouverte seulement : la montrer sans son en-tête ou sans son
   pied de page.
   Dans c de body : mnu { q : « m », « t » ou « toujours », de et r : voir menuBascule } ; doux ; arret ; barr { l, c, f } ; lns { c, sv, u } ; selt { bg, c }. */
"use strict";
function groupesNavigation(c) {       // les groupes de cette rubrique, pour le volet de droite (peint, panneau.js)
  const b = c.barr || {}, Z = zonesDePage(), M = menuBascule();
  return groupe("passage", "Passage d'une page à l'autre", `<p class="petit">Ce qu'on voit quand on clique sur un lien vers une autre page du site. Sur tout le site : <b>${esc(Passages.mot("*"))}</b>.</p>
      <div class="outils"><button data-act="passageFenetre" data-v="*" class="long">Passages du site…</button></div><p class="petit">En arrivant sur cette page :</p>${Passages.groupeVolet(page)}`, true)
    + groupe("portenav", "Les réglages qui suivent", porteeRang("body", "nav"), true)
    + (M ? groupe("menuhaut", "Menu du haut", `${choix("Remplacer les liens par ☰", "c.mnu.q", [["", `Comme d'origine (sous ${M.de} px)`], ["m", "Sur téléphone"], ["t", "Sur téléphone et tablette"], ["toujours", "Toujours"]])}
      <p class="petit">Sur téléphone, c'est toujours ☰. Si tu gardes les liens sur tablette, regarde en vue Tablette s'ils ont la place.</p>`) : "")
    + groupe("defile", "Défilement", `${segs("Aller à un endroit de la page", "c.doux", [["1", "En douceur", "Un lien vers un endroit de la page y descend en douceur. Un second clic : comme avant"], ["0", "D'un coup", "Il y va d'un coup. Un second clic : comme avant"]])}
      ${num("S'arrêter avant, de", "c.arret", { min: 0, max: 300, u: "px", ph: 0, aide: "La place laissée au-dessus de l'endroit visé : utile quand l'en-tête reste en haut de l'écran et le cacherait" })}`)
    + groupe("barre", "Barre de défilement", `<div class="barre-vue" style="${styleBarre(c.barr)}" aria-hidden="true"><div></div></div>
      ${segs("Largeur", "c.barr.l", [["fine", "Fine"], ["non", "Cachée", "On défile toujours, à la souris, au doigt ou au clavier"]], true)}
      ${b.l === "non" ? "" : couleur("Le curseur", "c.barr.c") + couleur("Le fond", "c.barr.f")}<p class="petit">Sur Mac et sur téléphone, elle ne se montre souvent que pendant qu'on défile.</p>`)
    + groupe("lienstexte", "Liens dans les textes", `<p class="petit">Ceux des paragraphes et des textes ajoutés. Les menus, les boutons et un lien réglé à part gardent leur allure.</p>
      ${couleur("Couleur", "c.lns.c")}${couleur("Sous la souris", "c.lns.sv")}${segs("Souligné", "c.lns.u", [["oui", "Oui"], ["sv", "Sous la souris"], ["non", "Non"]])}`)
    + groupe("selection", "Texte sélectionné", `<p class="petit">Quand un visiteur passe la souris sur un texte, bouton appuyé.</p>${couleur("Fond", "c.selt.bg")}${couleur("Lettres", "c.selt.c")}
      <p class="sel-vue" style="${styleSelection(c.selt)}">Un texte <span>comme ceci</span>, choisi.</p>`)
    + (Z.length ? groupe("zonespage", "Sur cette page seulement", Z.map(z => `<div class="rang seul zone-page"><label><input type="checkbox" data-act="zonePage" data-v="${esc(z.s)}"${zoneCachee(z.s) ? "" : " checked"}> ${esc(z.nom)}</label>${bouton("zoneVa", "Régler…", ` data-v="${esc(z.s)}"`)}</div>`).join("")
      + `<p class="petit">Décoché : cette page s'affiche sans. Les autres pages ne changent pas.</p>`) : "");
}
const coulNav = v => { v = String(v || ""); const l = couleurLiee(v); return l ? (couleursTheme().find(x => x.id === l.id) || {}).v || l.hex || "" : /^[#\w(),.% -]+$/.test(v) ? v : ""; };
const styleBarre = b => { b = b || {}; return b.l === "non" ? "scrollbar-width:none" : (b.c || b.f ? `scrollbar-color:${esc(coulNav(b.c) || "#8a8a8a")} ${esc(coulNav(b.f) || "transparent")};` : "") + (b.l === "fine" ? "scrollbar-width:thin" : ""); };
const styleSelection = x => `--sb:${esc(coulNav((x || {}).bg) || "#9781ff")};--sc:${esc(coulNav((x || {}).c) || "#000000")}`;
function suitNavigation() {           // la petite barre et la petite phrase du volet suivent les couleurs qu'on choisit (rendu, editeur.js)
  if (sel !== "body") return; const c = (P.el.body || {}).c || {};
  [[".barre-vue", styleBarre(c.barr)], [".sel-vue", styleSelection(c.selt)]].forEach(([q, v]) => { const e = panneau.querySelector(q); if (e && e.getAttribute("style") !== v) e.setAttribute("style", v); });
}

/* ---------- le menu du haut : ses liens, ou son bouton ☰ ---------- */
let bascule = null;                   // { d : la page lue, M }
function menuBascule() {              // là où la feuille du gabarit cache les liens de l'en-tête et montre son bouton : { de : sous quelle largeur, r : [[ce qu'elle vise, ce qu'elle en fait alors, son affichage sinon]] } ; rien si le menu est toujours le même
  if (bascule && bascule.d === doc) return bascule.M;
  const B = {}, grand = {}; let M = null; bascule = { d: doc, M }; if (!doc) return M;
  const lit = L => { for (const x of L) { const m = x.media && /^\(max-width: ?(\d+)px\)$/.exec(x.media.mediaText); if (m) { if (m[1] > 600 && m[1] < 1500) (B[m[1]] = B[m[1]] || []).push(...x.cssRules); } else if (x.selectorText && x.style.display) coupeCss(x.selectorText, ",").forEach(s => { grand[s] = x.style.display; }); } };
  [...doc.styleSheets].forEach(f => { if (!/^mep/.test((f.ownerNode || {}).id || "")) try { lit(f.cssRules); } catch (e) {} });      // une feuille venue d'ailleurs (les polices) ne se laisse pas lire
  const tete = (s, f) => vise(doc, s).some(e => e.closest("header") && !e.closest("mep-a,mep-s") && f(e));
  Object.keys(B).sort((a, b) => b - a).some(de => {
    const r = {}; let liens = 0, rond = 0;
    B[de].forEach(x => { if (x.selectorText && x.style.display) coupeCss(x.selectorText, ",").forEach(s => {
      if (x.style.display === "none" ? tete(s, e => e.querySelectorAll("a").length > 1) && ++liens : tete(s, e => e.matches("button,details")) && ++rond) r[s] = [s, x.style.cssText, grand[s] || "revert"];
    }); });
    if (liens && rond) M = { de: +de, r: Object.values(r) }; return !!M;
  });
  return bascule.M = M;
}
const auMenu = e => { const M = menuBascule(); return !!M && M.r.some(([s]) => e.closest(s)); };      // les liens du menu du haut, ou son bouton

/* ---------- l'en-tête et le pied de page, sur cette page seulement ---------- */
function zonesDePage() {              // ce qui entoure le contenu et se répète d'une page à l'autre : [{ s, nom }]
  if (!doc || !doc.body) return [];
  const l = [...doc.body.children].filter(e => /^(HEADER|FOOTER)$/.test(e.tagName) || e.matches("a.pin-logo")).map(selecteur).concat((P.sec || []).filter(x => x.partout && !x.fen).map(cleSection));
  return [...new Set(l)].map(s => ({ s, e: trouve(s) })).filter(x => x.e).map(({ s, e }) => ({ s, nom: (P.el[s] || {}).alias || (e.matches("a") ? "Logo" : nomDe(e)) }));
}
const zoneCachee = s => { const it = P.el[s]; return !!(it && it.d && it.d.hide && it.m && it.m.hide); };
function zoneMontre(s, oui) {         // la montrer ou non sur la page ouverte : une exception à ce qui vaut pour toutes les pages (portee.js), qui s'efface quand elle ne dit plus rien
  if (porteeSait(s).commun) porteeVers(s, "", false);
  const it = itemDe(s, true); delete it.partout;
  ["d", "m"].concat(it.t ? "t" : []).forEach(q => { const g = it[q] = it[q] || {}; if (oui) delete g.hide; else g.hide = true; });
  const com = (P.com || {})[s]; if (com ? porteeDit(com) === porteeDit(it) : vide(it)) { if (com) porteeSuit(s); else delete P.el[s]; }
  rendu(); valide(); peint();
}
const FAITS_NAVIGATION = {
  menuQuand: () => { plisG.menuhaut = true; rubVoulue = "nav"; choisit(doc.body); const g = panneau.querySelector('[data-k="c.mnu.q"]'); if (g) g.scrollIntoView({ block: "center" }); },
  zonePage: ev => zoneMontre(ev.currentTarget.dataset.v, ev.currentTarget.checked),
  zoneVa: ev => { const e = trouve(ev.currentTarget.dataset.v); if (!e) return; if (zoneCachee(ev.currentTarget.dataset.v)) { dit("Elle est cachée sur cette page : la cocher d'abord."); return; } choisit(e, false, true); amene(e); },
};
