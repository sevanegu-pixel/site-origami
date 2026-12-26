/* Origami Atelier : la barre d'outils, entre le volet de gauche et la page. Un outil dit ce que fait la souris sur la page :
     Libre      choisir, déplacer, étirer, tourner (le geste ordinaire : editeur.js)
     Pousser    tout ce qui est sous la souris descend d'un bloc, et la page s'allonge (pousser.js)
     Texte      un clic dans un texte : on l'écrit ; un clic ailleurs : un nouveau texte commence là
     Découper   le contour de l'objet choisi, avec des points à tirer (decouper.js)
     Main       promener la page sans rien toucher (la barre d'espace tenue la prend le temps d'un geste)
     Naviguer   se promener dans le site comme un visiteur (c'est l'autre « mode » : plus rien ne s'édite)
   Chaque outil a sa lettre ; Échap, quand rien n'est choisi, revient à « Libre ». */
"use strict";
let outil = "libre";                  // libre · pousser · texte · decouper · main ; en « Naviguer » (mode = "nav"), aucun ne sert
let outilTenu = null;                 // la barre d'espace tenue : l'outil à reprendre quand on la lâche
let mainPrise = null;                 // la main tire la page : d'où elle est partie
let texteNeuf = null;                 // un texte que l'outil « Texte » vient de poser : { id, html }, tel qu'il était avant qu'on l'écrive
const TRACE_OUTIL = d => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const OUTILS = [                      // [data-v, nom, lettre, ce qu'il fait, dessin]
  ["edit", "Libre", "V", "Choisir, déplacer, étirer, tourner", '<path d="M5 2.5 15.5 11l-5 .6 2.8 5.2-2 1-2.7-5.3L5 16z"/>'],
  ["pousser", "Pousser", "P", "Tirer vers le bas : tout ce qui est dessous descend, et la page s'allonge. Vers le haut : tout remonte", '<path d="M3 3.5h14M3 7h14" /><path d="M10 10v7M6.8 14l3.2 3.2 3.2-3.2"/>'],
  ["texte", "Texte", "T", "Un clic dans un texte : l'écrire. Un clic ailleurs : un nouveau texte à cet endroit", '<path d="M4 6V4h12v2M10 4v12M7.5 16h5"/>'],
  ["decouper", "Découper", "C", "Dessiner la forme d'une image, d'une vidéo ou d'une zone, avec des points sur son contour", '<path d="M4 5.5 15 3l1.5 11L7 16.5z" stroke-dasharray="2.4 2.2"/><g fill="currentColor" stroke="none"><circle cx="4" cy="5.5" r="1.9"/><circle cx="15" cy="3" r="1.9"/><circle cx="16.5" cy="14" r="1.9"/><circle cx="7" cy="16.5" r="1.9"/></g>'],
  ["main", "Main", "H", "Promener la page sans rien toucher (ou tenir la barre d'espace)", '<path d="M6 10V5.2a1.2 1.2 0 0 1 2.4 0V9 3.7a1.2 1.2 0 0 1 2.4 0V9 4.6a1.2 1.2 0 0 1 2.4 0V10 6.6a1.2 1.2 0 0 1 2.3 0V12c0 3.3-2 5.5-5 5.5-2.4 0-3.7-1-4.8-3l-2-3.6c-.6-1.2 1-2.1 1.9-1z"/>'],
  ["nav", "Naviguer", "N", "Se promener dans le site comme un visiteur", '<path d="M6 3.5v13L16.5 10z"/>'],
];
const CSS_EDITION_OUTILS = 'html.mep-edit[data-outil="pousser"] *{cursor:ns-resize!important}html.mep-edit[data-outil="texte"] *{cursor:text!important}html.mep-edit[data-outil="main"] *{cursor:grab!important}html.mep-edit[data-outil="main"][data-tire] *{cursor:grabbing!important}html.mep-edit[data-outil="decouper"] *{cursor:crosshair!important}';

function monteOutils() {
  $("#mode").innerHTML = OUTILS.map(o => `${o[0] === "nav" ? "<hr>" : ""}<button data-v="${o[0]}" title="${esc(o[1] + " (" + o[2] + ") : " + o[3])}">${TRACE_OUTIL(o[4])}<span>${esc(o[1])}</span></button>`).join("");
  $("#mode").querySelectorAll("button").forEach(b => b.onclick = () => { b.blur(); prendOutil(b.dataset.v); });
  if (window.atelierCommande) OUTILS.forEach((o, i) => { if (!/^(edit|nav)$/.test(o[0])) atelierCommande({ menu: "Présentation", apres: i > 1 ? "outil-" + OUTILS[i - 1][0] : "editer", titre: "Outil " + o[1] + " (" + o[2] + ")", nom: "outil-" + o[0] }, () => prendOutil(o[0])); });
  $("#options").onclick = e => { e.currentTarget.blur(); Options.ouvre(); };
  if (window.atelierCommande) atelierCommande({ menu: "Présentation", apres: "outil-main", titre: "Options…", nom: "options" }, Options.ouvre);
  peintOutils();
}
const outilMontre = () => mode === "nav" ? "nav" : outil === "libre" ? "edit" : outil;
function peintOutils() {              // la barre montre l'outil en main ; la page prend sa souris
  const v = outilMontre();
  $("#mode").querySelectorAll("button").forEach(b => { b.disabled = !!jadis; b.classList.toggle("on", b.dataset.v === v); b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); });
  document.body.classList.toggle("decoupe", v === "decouper");
  if (doc) doc.documentElement.setAttribute("data-outil", mode === "nav" ? "" : outil);
  montreCadres(); peintBarreDec();
}
function prendOutil(v) {              // v : edit (« Libre »), nav, ou le nom d'un outil
  if (jadis) return;
  const m = v === "nav" ? "nav" : "edit";
  finTexte(); outilTenu = null; mainPrise = null; outil = m === "nav" || v === "edit" ? "libre" : v; survol = null; futur = null; ptForme = null; futurForme = null; ligneP = null; signature = "";
  if (outil !== "libre" && outil !== "texte") quitteSurvol("cet outil");      // Découper, Main… travaillent sur la version normale (survol.js)
  if (m !== mode) passeMode(m); else { cacheSurvol(); peint(); }
  peintOutils();
}

/* ---------- la souris sur la page ---------- */
function outilPresse(e) {             // un appui dans la page. Rend vrai quand l'outil en main s'en charge
  if (outil === "libre") return false;
  e.preventDefault();
  const ecrivait = !!enTexte; finTexte();
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (outil === "main") { mainPrise = { y: e.clientY, x: e.screenX, haut: win.scrollY, gauche: vue.scrollLeft }; doc.documentElement.setAttribute("data-tire", ""); return true; }
  if (outil === "libre") return true;      // on vient de finir un texte neuf : cet appui-là n'a servi qu'à en sortir
  if (outil === "pousser") { poussePresse(e); return true; }
  let t = cible(e);
  if (e.metaKey || e.ctrlKey) t = derriere(e, t);        // ⌘-clic : l'objet juste derrière
  const rien = t === doc.body || t === doc.documentElement;
  if (outil === "decouper") { choisitForme(rien ? null : t); return true; }
  if (!ecrivait) ecritIci(e, t);      // on écrivait : ce clic finit le texte, il n'en commence pas un autre
  return true;
}
function outilBouge(e) {              // la souris passe sur la page. Rend vrai quand l'outil en main s'en charge
  if (outil === "libre") return false;
  if (mainPrise) { win.scrollTo({ top: mainPrise.haut - (e.clientY - mainPrise.y), behavior: "instant" }); vue.scrollLeft = mainPrise.gauche - (e.screenX - mainPrise.x); return true; }
  if (outil === "pousser") { pousseBouge(e); return true; }
  survol = outil === "main" || enTexte ? null : cible(e);
  if (survol === doc.body || survol === doc.documentElement || (survol && outil === "texte" && !ecritDans(survol, e.target))) survol = null;
  if (survol && outil === "decouper") survol = objetForme(survol);
  return true;
}
function outilLache() { pousseLache(); if (!mainPrise) return; mainPrise = null; if (doc) doc.documentElement.removeAttribute("data-tire"); }

/* ---------- l'outil « Texte » ---------- */
const ecritDans = (t, vise) => { const a = t.tagName === "MEP-A" ? ajoutDe(selecteur(t)) : null; return a ? /^(texte|bouton)$/.test(a.type) || !!(vise && vise.nodeType === 1 && vise.closest("[data-e]") && t.contains(vise.closest("[data-e]"))) : !MEDIA.test(t.tagName) && texteDirect(t); };      // ce qu'un clic de l'outil « Texte » ouvre
function curseurLa(e) {               // le curseur d'écriture se met là où on a cliqué
  const r = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(e.clientX, e.clientY) : null, s = win.getSelection();
  if (r && enTexte && enTexte.contains(r.startContainer)) { s.removeAllRanges(); s.addRange(r); }
}
function ecritIci(e, t) {
  const vise = e.target.nodeType === 1 ? e.target : e.target.parentElement;
  if (t !== doc.body && t !== doc.documentElement && ecritDans(t, vise)) {
    if (verrou(selecteur(t))) { choisit(t, false, true); dit("Ce texte est verrouillé : ⌘L le déverrouille"); return; }
    choisit(t, false, true); texte(t, vise); curseurLa(e); return;
  }
  const S = dessousDe(e.clientX, e.clientY), fs = appareil === "m" ? 18 : 22;      // un texte neuf, posé dans la section qu'on voit là (jamais dans un menu qui tient à l'écran)
  ajoute("texte", { html: "Texte" }, 320, 34, { ici: { t: fenBoite() || S, x: e.clientX, y: e.clientY - fs * 0.75 }, g: { fs, lh: 1.4 }, c: { color: "#ffffff", font: policeDe("main p,p") } });
  const el = trouve(sel); if (!el) return;
  texteNeuf = { id: ajout().id, html: "Texte" }; texte(el);
  if (enTexte) win.getSelection().selectAllChildren(enTexte);      // ce qu'on tape remplace « Texte »
}
function texteFini(x) {               // on sort d'un texte ajouté ; rend vrai quand il s'en va (posé par l'outil « Texte », et laissé tel quel ou vide)
  const n = texteNeuf; if (!n || n.id !== x.id) return false;
  texteNeuf = null; if (!OPT.reste) { outil = "libre"; peintOutils(); }      // le texte est écrit : on revient au geste ordinaire, pour le placer (sauf option)
  if (x.data.html !== n.html && x.data.html.replace(/<[^>]*>|&nbsp;|\s/g, "")) return false;
  const s = cleAjout(x); P.aj.splice(P.aj.indexOf(x), 1); delete P.el[s]; sel = null; sels = [];
  rendu();
  if (pile[pile.length - 1] === JSON.stringify(P)) { dernier = pile.pop(); oublieOrigines(); range(); } else valide();      // comme s'il n'avait jamais été posé
  peint(); return true;
}

/* ---------- le clavier ---------- */
function toucheOutil(e, k, cmd) {     // rend vrai quand la touche a servi
  if (jadis || cmd || e.altKey || !doc) return false;
  if (e.key === " " && mode === "edit") {      // la barre d'espace tenue : la main, le temps d'un geste
    const b = document.activeElement; if (e.view === window && b && b.tagName === "BUTTON" && b.matches(":focus-visible")) return false;      // un bouton atteint au clavier : la barre d'espace l'enfonce
    e.preventDefault(); if (outilTenu == null && outil !== "main" && !depart && !poussee) { outilTenu = outil; outil = "main"; survol = null; peintOutils(); }
    return true;
  }
  if (mode === "edit" && outil === "pousser" && pousseClavier(e)) { e.preventDefault(); return true; }
  if (mode === "edit" && outil === "decouper" && toucheForme(e)) { e.preventDefault(); return true; }
  if (e.key === "Escape" && mode === "edit" && outil !== "libre" && !(sel && outil === "decouper")) { e.preventDefault(); prendOutil("edit"); return true; }
  const o = !e.shiftKey && !depart && !poussee && OUTILS.find(x => x[2].toLowerCase() === k); if (!o) return false;
  e.preventDefault(); if (outilMontre() !== o[0]) prendOutil(o[0]); return true;
}
function relache(e) {                 // la barre d'espace se relève (ou la fenêtre perd la main) : l'outil d'avant revient
  if (outilTenu == null || (e && e.key !== " ")) return;
  if (e) e.preventDefault();
  outil = outilTenu; outilTenu = null; outilLache(); signature = ""; peintOutils();
}
