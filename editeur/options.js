/* Origami Atelier : les options de travail, dans une fenêtre qu'on garde de côté (bouton « Options », au bas de la barre d'outils ; menu Présentation).
   Elles disent comment l'appli se comporte sous la main, et ne changent rien au site. Elles sont gardées sur cet ordinateur (OPT, editeur.js) ;
   celles de l'aimantation sont les mêmes que dans « Règles, repères et grille » (RG, regles.js).
   Une option de plus : une ligne dans OPTIONS_TRAVAIL, sa valeur de départ dans OPT, et OPT.<clé> là où elle joue. */
"use strict";
const OPTIONS_TRAVAIL = [             // [titre, lignes] ; ligne : [clé, texte, choix ou rien (une case) ou "px" (un nombre), aide]
  ["Agrandir", [
    ["txt", "Les écritures grandissent avec leur cadre", [["coins", "Par les coins", "Le coin d'un texte grossit ses lettres, comme dans Canva ; ses côtés ne changent que son cadre"], ["bords", "Par tous les bords", "Les coins et les côtés grossissent les lettres"], ["non", "Jamais", "Seul le cadre change : le texte s'y range autrement, ses lettres gardent leur taille"]], "Maj enfoncé : l'inverse, le temps d'un geste."],
    ["images", "Les images gardent leurs proportions par les coins", null, "Maj enfoncé : l'inverse, le temps d'un geste."],
    ["pousse", "Agrandir un objet par le bas pousse ce qui est dessous", null, "Comme avec l'outil « Pousser », sans avoir à le prendre."],
  ]],
  ["Déplacer", [
    ["rg:obj", "S'aimanter aux autres objets", null, "Leurs bords, leurs milieux, leurs écarts égaux. ⌘ enfoncé : sans aimant."],
    ["rg:rep", "S'aimanter aux repères, aux marges et à la grille"],
    ["boites", "Un objet glissé sur une boîte entre dedans", null, "Et il en sort quand on le glisse dehors. ⌘ enfoncé : il passe devant sans y entrer."],
    ["pas", "Une flèche du clavier déplace de", "px"],
    ["pas10", "Avec Maj, de", "px"],
  ]],
  ["Voir", [
    ["cadres", "Montrer le cadre de tous les objets", null, "Un fin pointillé autour de chaque texte, image et bouton, pour trouver ce qui ne se voit pas."],
    ["rg:on", "Montrer les règles et les repères"],
    ["rg:marges", "Montrer les marges du site", null, "Deux lignes en pointillés de chaque côté du milieu de la page (Maj+M). Leur largeur se règle dans le volet de droite, quand rien n'est choisi."],
    ["repli", "Replier les calques tout seuls", null, "La liste referme ce que la sélection avait ouvert quand on choisit ailleurs."],
    ["volet", "Volet de droite", [["", "Par icônes", "Une rubrique à la fois, sous son icône"], ["tout", "Tout d'un coup", "Tous les réglages à la suite"]]],
  ]],
  ["Écrire", [
    ["reste", "Garder l'outil « Texte » en main", null, "Une fois un texte écrit, un clic en commence un autre. Sinon, on revient à « Libre »."],
  ]],
];
const Options = (() => {
  let R = null, vu = "";
  const lit = k => k.startsWith("rg:") ? RG[k.slice(3)] : OPT[k], etat = () => JSON.stringify([OPT, RG.on, RG.obj, RG.rep, RG.marges]);
  function met(k, v) {
    if (k.startsWith("rg:")) { if (!!RG[k.slice(3)] !== !!v) basculeRegles(k.slice(3)); return; }
    regleOption(k, v);
    if (k === "cadres") montreCadres(); else if (k === "repli") peintCalques(); else if (k === "volet") peint();
  }
  function ligne([k, t, choix_, aide]) {
    const v = lit(k), a = aide ? `<p class="petit">${esc(aide)}</p>` : "";
    if (choix_ === "px") return `<div class="opt-l"><label>${esc(t)}</label><input type="number" data-on="${k}" min="1" max="200" value="${v}"><span class="petit">px</span></div>`;
    if (choix_) return `<div class="opt-c"><p>${esc(t)}</p><div class="segs">${choix_.map(c => `<button data-oc="${k}" data-v="${c[0]}" title="${esc(c[2])}" class="${(v || "") === c[0] ? "on" : ""}" aria-pressed="${(v || "") === c[0]}">${esc(c[1])}</button>`).join("")}</div>${a}</div>`;
    return `<div class="opt-c"><label><input type="checkbox" data-ob="${k}"${v ? " checked" : ""}> ${esc(t)}</label>${a}</div>`;
  }
  function dessine() {
    vu = etat();
    R.innerHTML = `<p class="petit">Comment l'appli se comporte sous ta main. Rien ici ne change le site.</p>` + OPTIONS_TRAVAIL.map(([t, L]) => `<h3>${t}</h3>${L.map(ligne).join("")}`).join("")
      + Correcteur.html()                 // le correcteur d'orthographe (correcteur.js) : ses réglages à lui, que « Remettre comme au départ » ne touche pas
      + `<div class="outils"><button data-od>Remettre comme au départ</button></div>`;
  }
  function branche(r) {
    Correcteur.branche(r);
    r.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.oc) { met(b.dataset.oc, b.dataset.v); dessine(); }
      else if ("od" in b.dataset) { Object.keys(OPT_DEPART).forEach(k => met(k, OPT_DEPART[k])); ["cadres", "volet", "pousse", "reste"].forEach(k => met(k, "")); ["obj", "rep"].forEach(k => met("rg:" + k, true)); dessine(); dit("Les options sont comme au départ"); }
    });
    r.addEventListener("change", e => {
      const i = e.target, v = Math.round(+i.value);
      if (i.dataset.ob) { met(i.dataset.ob, i.checked ? 1 : 0); vu = etat(); }
      if (i.dataset.on) { met(i.dataset.on, Math.max(1, Math.min(200, v || OPT_DEPART[i.dataset.on]))); i.value = OPT[i.dataset.on]; vu = etat(); }
    });
  }
  return {
    async ouvre() {
      const r = await window.ATELIER_FENETRE("options", "Options", 350, 640); if (!r) return;
      if (R !== r) { R = r; r.classList.add("opt"); branche(r); r.addEventListener("atelier-ferme", () => { if (R === r) R = null; }, { once: true }); }
      dessine();
    },
    suit() { if (R && etat() !== vu) dessine(); },      // une option changée ailleurs (📏, calques, volet) se voit ici aussi
  };
})();
function montreCadres() { if (doc) doc.documentElement.toggleAttribute("data-cadres", !!OPT.cadres); }
const CSS_EDITION_CADRES = "html.mep-edit[data-cadres] :is(mep-a,img,video,svg,h1,h2,h3,h4,h5,h6,p,li,a,button,blockquote,figure,form):not(mep-a *){outline:1px dashed rgba(151,129,255,.6);outline-offset:-1px}";
