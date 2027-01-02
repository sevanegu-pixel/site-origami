/* Origami Atelier : les réglages des menus et des repères de la page, dans le volet de droite (ce qu'ils savent faire : elements.js et elements-menu.js),
   l'essai d'un effet ou du volet ☰ sans quitter l'édition, et le choix d'un petit symbole, qui sert aussi ailleurs (champSymbole). */
"use strict";

/* ---------- des morceaux de volet : une liste rangée par familles, un symbole (les blocs repliés sont ceux de plus-texte.js : repli) ---------- */
const CLAVIER_SIGNES = ["✦", "✺", "☻", "♥", "♪", "☾", "☀", "✂", "✎", "➜", "◆", "●"];
/* k : le chemin du réglage (a.items.2.ic) ; v : sa valeur, un nom de PICTOS, un signe tapé, ou un dessin { vb, corps } venu de « Symboles » */
let grilleSymbole = "";               // le réglage dont la grille de symboles est dépliée
function champSymbole(label, k, v) {
  const cle = sel + "|" + k, ouverte = grilleSymbole === cle, vu = !v ? "" : typeof v === "string" && !PICTOS[v] ? `<b class="sg">${esc(v)}</b>` : picto(v, "pi");
  const r = rang(label, `<button class="sy-vu" data-act="symbolePetitOuvre" data-pour="${k}" title="${v ? "Changer de symbole" : "Choisir un symbole"}">${vu || "Choisir…"}</button>${v ? `<button data-act="symbolePetitPrend" data-pour="${k}" data-v="" title="Retirer le symbole">✕</button>` : ""}`);
  if (!ouverte) return r;
  const familles = {}; Object.keys(PICTOS).forEach(n => { const f = PICTOS[n][1]; (familles[f] = familles[f] || []).push(n); });
  const b = (n, d, t) => `<button data-act="symbolePetitPrend" data-pour="${k}" data-v="${esc(n)}" title="${esc(t)}" aria-label="${esc(t)}"${v === n ? ' class="on"' : ""}>${d}</button>`;
  return r + `<div class="sy-grille">${Object.keys(familles).map(f => `<h5>${esc(f)}</h5><div>${familles[f].map(n => b(n, picto(n, "pi"), PICTOS[n][0])).join("")}</div>`).join("")}<h5>Signes</h5><div>${CLAVIER_SIGNES.map(s => b(s, `<b class="sg">${s}</b>`, "Le signe " + s)).join("")}</div></div>
    <div class="outils">${bouton("symbolePetitAutre", "Autre symbole…", ` data-pour="${k}" title="Les milliers de dessins de « Symboles »"`)}${bouton("symbolePetitOuvre", "Refermer", ` data-pour="${k}"`)}</div>`
    + (typeof v === "string" || !v ? champ("Ou un signe", k, "une lettre, un chiffre, un émoji", null, true) : "");
}
const ecritSymbole = (k, v) => { ecrire(k, v || undefined); finListe(); };
/* Le symbole qui va à un mot du menu : pour en mettre un devant chaque lien d'un coup, et pour les modèles à symboles. */
const MOTS_SYMBOLES = [[/accueil|home|début/i, "maison"], [/agenda|dates?\b|calendrier|tourn[ée]e|représentation|programme|saison/i, "agenda"], [/billet|réserv|ticket|place/i, "billet"], [/contact|écri|mail/i, "mail"], [/spectacle|création|théâtre|pièce/i, "masques"], [/cirque|chapiteau/i, "chapiteau"],
  [/équipe|compagnie|artistes?|qui |collectif|membres/i, "equipe"], [/atelier|stage|cours|médiation|école/i, "puzzle"], [/photo|galerie|image|portfolio/i, "images"], [/vid[ée]o|film|teaser/i, "video"], [/musique|son\b|disque|album|concert/i, "musique"], [/presse|journal|revue|article/i, "journal"], [/pro\b|dossier|technique|document/i, "dossier"],
  [/boutique|magasin|achat|panier/i, "panier"], [/blog|actu|nouvelle|news/i, "plume"], [/don\b|soutien|soutenir|adh[ée]/i, "coeur"], [/lieu|accès|venir|plan/i, "lieu"], [/à propos|histoire|info/i, "info"], [/projet|réalisation|travaux|œuvre/i, "eclats"], [/question|faq|aide/i, "question"], [/menu|carte|restau|manger|cuisine/i, "couverts"], [/chambre|dormir|loge|nuit/i, "lit"], [/partenaire/i, "mains"], [/recherche/i, "recherche"], [/archive/i, "livre"]];
const symbolePour = (mot, i) => { const t = MOTS_SYMBOLES.find(x => x[0].test(mot || "")); return t ? t[1] : ["etoile", "eclats", "feuille", "soleil", "boussole", "drapeau", "cible", "globe"][(i || 0) % 8]; };
const choixG = (label, k, familles, re) => rang(label, `<select data-k="${k}"${re ? RE : ""}>${familles.map(f => f[0] ? `<optgroup label="${esc(f[0])}">${f[1].map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</optgroup>` : f[1].map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")).join("")}</select>`);
const famillesEffets = () => { const f = {}; Object.keys(MN_EFFETS).forEach(k => { const e = MN_EFFETS[k]; (f[e[1]] = f[e[1]] || []).push([k, e[0]]); }); return f; };

/* ---------- les effets au survol, chacun montré par un mot qui le fait : on passe dessus, on le voit ---------- */
function grilleEffets(k, v) {
  if (!document.getElementById("mn-effets-css")) { const s = document.createElement("style"); s.id = "mn-effets-css"; s.textContent = Object.keys(MN_EFFETS).map(e => cssEffet(e)).join(""); document.head.appendChild(s); }
  const mot = (t, ic) => `<li><a>${ic ? picto(ic, "mepw-ic") : ""}${t ? `<span class="mepw-x"><span class="mepw-t"><span data-t="${t}">${t}</span></span></span>` : ""}</a></li>`;
  const dessin = e => e === "dock" ? mot("", "maison") + mot("", "agenda") + mot("", "mail") : e === "symbole" ? mot("Menu", "etoile") : MN_EFFETS[e][1] === "Les autres liens" ? mot("un") + mot("deux") + mot("trois") : mot("Menu");
  const f = famillesEffets();
  return `<div class="mn-effets"><button class="rien${v ? "" : " la"}" data-act="menuEffet" data-pour="${k}" data-v=""><small>Aucun</small></button>${Object.keys(f).map(n => `<h5>${esc(n)}</h5>${f[n].map(x => `<button data-act="menuEffet" data-pour="${k}" data-v="${x[0]}"${v === x[0] ? ' class="on"' : ""}><mep-a><div class="mepw-menu" data-ef="${x[0]}"><ul class="mepw-liens">${dessin(x[0])}</ul></div></mep-a><small>${esc(x[1])}</small></button>`).join("")}`).join("")}</div>`;
}
["mouseover", "mouseout", "focusin", "focusout"].forEach(n => panneau.addEventListener(n, ev => {
  const b = ev.target.closest && ev.target.closest(".mn-effets button"); if (!b) return;
  const l = b.querySelectorAll("a"), a = l[l.length > 1 ? 1 : 0]; if (!a) return;
  if (/over|in/.test(n)) a.classList.add("mepw-sur"); else if (!b.contains(ev.relatedTarget)) a.classList.remove("mepw-sur");
}));
const grilleDecoupes = (k, v) => rang("Découpe", `<div class="mn-decoupes">${[["", "Aucune"]].concat(Object.keys(MN_DECOUPES).map(x => [x, MN_DECOUPES[x][0]])).map(x => `<button data-act="menuEffet" data-pour="${k}" data-v="${x[0]}" title="${esc(x[1])}" aria-label="${esc(x[1])}"${(v || "") === x[0] ? ` class="${x[0] ? "on" : "la"}"` : ""}><i${x[0] === "ticket" ? ' class="tk"' : x[0] ? ` style="clip-path:${MN_DECOUPES[x[0]][1]}"` : ""}></i></button>`).join("")}</div>`);
const TRAITS_BURGER = { "": "M3 6h18M3 12h18M3 18h18", deux: "M3 8.5h18M3 15.5h18", court: "M3 6h18M3 12h18M11 18h10", bancal: "M3 7.5l18-2M4 12l15 1.4M5 19l16-1.6", points: "M5 12h.01M12 12h.01M19 12h.01", grille: "M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01", plus: "M3 12h18M12 3v18" };
const grilleBurgers = v => rang("Dessin", `<div class="mn-burgers">${MN_BURGERS.map(x => `<button data-act="menuEffet" data-pour="a.bs" data-v="${x[0]}" title="${esc(x[1])}" aria-label="${esc(x[1])}"${(v || "") === x[0] ? ' class="on"' : ""}>${x[0] === "mot" ? "<b>Mot</b>" : `<svg viewBox="0 0 24 24"><path d="${TRAITS_BURGER[x[0]]}"${/^(points|grille)$/.test(x[0]) ? ' stroke-width="4"' : ""}/></svg>`}</button>`).join("")}</div>`);

/* ---------- montrer, pendant qu'on édite, ce qui ne se voit que chez le visiteur ---------- */
let enPasse = 0;
function passe(ms) {                  // pendant l'édition, rien ne bouge en douceur (editeur.js) : le temps de montrer un effet, si
  if (!doc) return; const h = doc.documentElement; h.classList.add("mep-passe"); clearTimeout(enPasse); enPasse = setTimeout(() => h.classList.remove("mep-passe"), ms);
}
/* Dans l'appli, rien ne se survole : ce que fait le survol d'un lien se voit sur .mepw-sur (les effets, eux, le prévoient dans leurs propres règles). */
const CSS_EDITION_MENU = ":where(html.mep-edit) mep-a .mepw-menu .mepw-liens>li>a.mepw-sur{color:var(--mw-cs,var(--mw-c,inherit));background:var(--mw-fs,var(--mw-lf,transparent))}:where(html.mep-edit) mep-a .mepw-menu[data-trait] .mepw-liens>li>a.mepw-sur::after{transform:scaleX(1)}";
function montreEffetMenu(e) {            // l'effet au survol passe sur les liens, l'un après l'autre
  const l = e ? [].filter.call(e.querySelectorAll(".mepw-liens>li>a"), a => a.getClientRects().length).slice(0, 8) : []; if (!l.length) return; const tour = e.__mnTour = (e.__mnTour || 0) + 1; let i = 0;
  passe(l.length * 620 + 900);
  const pas = () => { l.forEach(a => a.classList.remove("mepw-sur")); if (e.__mnTour !== tour || i >= l.length) return; l[i++].classList.add("mepw-sur"); setTimeout(pas, 620); };
  setTimeout(pas, 30);
}
/* Le volet ☰ ouvert dans l'appli : il le reste pendant qu'on le règle, et se referme au premier clic dans la page, ou en choisissant autre chose. */
const VoletVu = (() => {
  let pour = null, ferme = null, fait = "";
  const nav = () => { const e = pour && trouve(pour); return e && e.querySelector(".mepw-menu"); };
  const clos = () => { const f = ferme; pour = ferme = null; fait = ""; document.body.classList.remove("volet-vu"); if (doc) doc.removeEventListener("pointerdown", dehors, true); if (f) { passe(760); f(); } };
  const dehors = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); ["pointerup", "mousedown", "mouseup", "click"].forEach(n => { const avale = e => { e.preventDefault(); e.stopImmediatePropagation(); }; doc.addEventListener(n, avale, { capture: true, once: true }); setTimeout(() => doc.removeEventListener(n, avale, true), 500); }); clos(); peint(); };
  function ouvre(vite) {
    const n = nav(); if (!n || !n.__mwVolet) return false;
    doc.querySelectorAll("mep-o.mepw-volet").forEach(o => o.remove());
    if (!vite) passe(1500);
    ferme = n.__mwVolet(true); fait = n.outerHTML; document.body.classList.toggle("volet-vu", !!ferme);      // le cadre de sélection s'efface : il passerait par-dessus le volet
    doc.removeEventListener("pointerdown", dehors, true); doc.addEventListener("pointerdown", dehors, true);
    return !!ferme;
  }
  return {
    ouvert: () => !!pour,
    bascule() { if (pour) { clos(); peint(); return; } pour = sel; if (!ouvre()) { pour = null; dit("Ce menu n'a pas de bouton ☰ à cette taille d'écran : le choisir dans « Remplacer les liens par ☰ »"); } peint(); },
    suit() { if (!pour) return; if (sel !== pour || sels.length !== 1 || mode !== "edit") { clos(); return; } const n = nav(); if (!n) { clos(); return; } if (n.outerHTML.replace(/aria-expanded="\w+"/, "") !== fait.replace(/aria-expanded="\w+"/, "")) ouvre(true); },
    clos,
  };
})();

/* Dans l'aperçu d'un modèle de menu (modeles.js) : l'effet passe sur les liens, le sous-menu ou le volet ☰ s'ouvre. Rend de quoi refermer. */
function demoObjet(a) {
  if (a.type !== "menu") return null; const d = a.data;
  return e => {
    const n = e && e.querySelector(".mepw-menu"), b = n && n.querySelector(".mepw-burger"); if (!n) return null;
    if (b && b.getClientRects().length) { if (!n.__mwVolet) return null; passe(1500); const f = n.__mwVolet(true); return () => { if (f) f(); doc.querySelectorAll("mep-o.mepw-volet").forEach(o => o.remove()); }; }
    const p = d.sd && [].find.call(n.querySelectorAll(".mepw-liens>.mepw-parent"), x => x.getClientRects().length); if (p) { p.classList.add("mepw-ouvert"); if (n.__mwPlace) n.__mwPlace(); return null; }
    if (MN_EFFETS[d.ef] || d.pr || d.icp === "seul" || d.fs || d.cs || d.trait) montreEffetMenu(e);
    return null;
  };
}

/* ---------- le volet de droite d'un menu ---------- */
REGLAGES.menu = {
  neuf: c => c === "items" ? { l: "Nouveau lien", href: "#" } : { l: "Sous-lien", href: "#" },
  volet(d, a) {
    const items = d.items || (d.items = []), v = d.sens === "v", image_ = /^(cartes|bandes|rangs)$/.test(d.pr), un = f => items.some(x => x && f(x)), sous_ = un(x => (x.sous || []).length);
    const coupe = !a.libre && !v && sous_, syms = un(x => x.ic || (x.sous || []).some(y => y && y.ic)), phrases = un(x => x.p || (x.sous || []).some(y => y && y.p)), boutons = un(x => x.bt), E = MN_EFFETS[d.ef], colle = d.ef && /^(monte|glisse|pastille)$/.test(d.ef);
    const voitImages = image_ || d.burger && /^(images|cartes)$/.test(d.vd);
    const plusDeLien = (b, x, sousLien) => champSymbole("Symbole", b + ".ic", x.ic) + champ("Petite phrase", b + ".p", "sous le mot, facultative", null, true) + image("Image", b + ".img", x.img)
      + (x.img && !sousLien && !voitImages ? `<p class="petit">L'image se voit quand le menu est en images (« Menu en images », plus bas), ou dans un volet ☰ en images.</p>` : x.img && sousLien && !d.sd ? `<p class="petit">L'image se voit quand le sous-menu est un grand panneau (« Sous-menus », plus bas).</p>` : "");
    return groupe("w-liens", `Liens (${items.length})`, (coupe ? alerte("Ce menu est rangé dans sa section : un sous-menu qui en dépasse serait coupé. Pour l'éviter, cocher « Peut dépasser de sa section » dans le groupe « Affichage ».") : "") + liste("items", items, {
        nom: x => x.l || x.href, vignette: x => x.img,
        corps: (b, x, i) => champ("Texte", b + ".l", "Accueil", null, true) + champ("Adresse", b + ".href", "page.html, #ancre ou https://…", "mep-pages") + coche(b + ".cible", "Ouvrir dans un nouvel onglet")
          + repli("mn-lien", "Symbole, phrase, image, bouton", plusDeLien(b, x) + coche(b + ".bt", "Le montrer en bouton", false, true) + coche(b + ".dr", v ? "Le pousser tout en bas, avec ceux qui suivent" : "Le pousser au bout du menu, avec ceux qui suivent", false, true), !!(x.ic || x.p || x.img || x.bt || x.dr))
          + repli("mn-souslien", `Sous-menu (${(x.sous || []).length})`, liste(`items.${i}.sous`, x.sous || [], { nom: y => (y.tt ? "▪ " : "") + (y.l || y.href), vignette: y => y.img,
            corps: (c, y) => champ("Texte", c + ".l", "", null, true) + coche(c + ".tt", "C'est le titre d'une colonne", false, true) + (y.tt ? "" : champ("Adresse", c + ".href", "page.html", "mep-pages") + coche(c + ".cible", "Ouvrir dans un nouvel onglet") + plusDeLien(c, y, true)), plus: "Ajouter un sous-lien" }), true),
        plus: "Ajouter un lien", autres: bouton("menuPages", "Reprendre le menu du site", ' title="Remplace ces liens par ceux du menu de la page"') }), true)
      + groupe("w-menu", "Présentation", `${Habille.ligne("menu")}${segs("Sens", "a.sens", [["h", "↔ En ligne"], ["v", "↕ En colonne"]], true)}
        ${choix("Menu en images", "a.pr", [["", "Non : des mots"], ["cartes", "Des cartes"], ["bandes", "Des bandes qui s'ouvrent au passage"], ["rangs", "Des rangs : l'image sort au passage"]], true)}
        ${image_ && !un(x => x.img) ? alerte("Donner une image à chaque lien : le déplier dans la liste « Liens », puis « Symbole, phrase, image, bouton ».") : ""}
        ${d.pr === "cartes" ? num("Colonnes", "a.pn", { min: 1, max: 8, ph: 4 }) + num("Colonnes, téléphone", "a.pnm", { min: 1, max: 4, ph: 2 }) + segs("Le nom", "a.pri", [["", "Sur l'image"], ["dessous", "Dessous"]], true) : ""}
        ${image_ && d.pr !== "bandes" ? choix("Format des images", "a.prr", [["", "Paysage 4:3"], ["1", "Carré"], ["3/4", "Debout 3:4"], ["2/3", "Affiche 2:3"], ["3/2", "Photo 3:2"], ["16/9", "Cinéma 16:9"], ["21/9", "Bandeau 21:9"]]) : ""}
        ${d.pr === "rangs" ? num("Largeur de l'image", "a.prl", { min: 80, max: 600, u: "px", ph: 240 }) : ""}${d.pr === "bandes" ? num("Bandes penchées de", "a.pra", { min: -20, max: 20, u: "°" }) : ""}${d.pr === "bandes" || d.pr === "cartes" && d.pri !== "dessous" ? couleur("Voile sous le nom", "a.prv") : ""}
        ${image_ ? "" : segs("Alignement", "a.al", TROIS.concat(v ? [] : [["e", "⇹", "Répartis sur toute la largeur"]]))}
        ${d.pr === "rangs" ? "" : num(d.pr ? "Écart" : "Écart entre les liens", "a.gap", { min: 0, max: 120, u: "px" })}${v || image_ ? "" : num("Écart entre les lignes", "a.gapv", { min: 0, max: 60, u: "px" }) + champ("Séparateur", "a.sep", "aucun ( | · / ✦ )")}
        ${num("Marge ↔ d'un lien", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕ d'un lien", "a.py", { min: 0, max: 40, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 40, u: "px" })}${couleur("Couleur des liens", "a.c")}
        ${repli("mn-forme", "Fond, bordure, découpe de chaque lien", `${couleur("Fond", "a.lf")}${d.pr === "rangs" ? num("Épaisseur des traits", "a.lbe", { min: 0, max: 12, u: "px", ph: 1 }) + couleur("Couleur des traits", "a.lbc") : num("Bordure", "a.lbe", { min: 0, max: 12, u: "px", re: true }) + (d.lbe ? choix("Trait", "a.lbs", [["", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"]]) + couleur("Couleur de la bordure", "a.lbc") : "")}
          ${segs("Ombre", "a.lom", [["", "Aucune"], ["douce", "Douce"], ["dure", "Dure"]], true)}${d.lom ? couleur("Couleur de l'ombre", "a.lomc") : ""}${grilleDecoupes("a.dc", d.dc)}
          ${num("De travers", "a.tw", { min: -15, max: 15, pas: 0.5, u: "°" })}${num("Un lien sur deux décalé de", "a.twd", { min: -40, max: 40, u: "px" })}${image_ ? "" : coche("a.eg", "Tous les liens de la même largeur", false, true) + segs("Texte debout", "a.tv", [["", "Non"], ["g", "⇡ Vers le haut"], ["d", "⇣ Vers le bas"]], true)}`, !!(d.lf || d.lbe || d.lom || d.dc || d.tw || d.twd || d.eg || d.tv))}
        ${repli("mn-num", "Numéros, signes autour des mots", `${choix("Numéros", "a.num", MN_NUMEROS, true)}${d.num ? couleur("Couleur des numéros", "a.nc") : ""}${champ("Avant chaque mot", "a.pre", "[ ou ~/ ou → ")}${champ("Après chaque mot", "a.suf", "]")}`, !!(d.num || d.pre || d.suf))}
        ${repli("mn-sym", "Symboles et petites phrases", `${syms ? segs("Place", "a.icp", [["", "Devant"], ["h", "Dessus"], ["d", "Après"], ["seul", "Seul", "Le nom se lit au passage de la souris"]], true) + (d.icp === "seul" ? segs("Le nom s'ouvre", "a.icb", [["g", "⇤"], ["d", "⇥"], ["h", "⤒"], ["b", "⤓"]]) : "") + num("Taille", "a.ict", { min: 8, max: 120, u: "px" }) + couleur("Couleur", "a.icc") : ""}
          ${phrases ? num("Taille des phrases", "a.pt", { min: 30, max: 120, u: "% du mot", ph: 74 }) : ""}<div class="outils">${bouton("menuSymboles", syms ? "Un symbole à ceux qui n'en ont pas" : "Mettre un symbole à chaque lien", ' title="Choisi d\'après le mot : maison, agenda, billet, enveloppe… À changer lien par lien, dans la liste"')}${syms ? bouton("menuSansSymboles", "Retirer les symboles") : ""}</div>`, syms || phrases)}
        ${boutons ? repli("mn-btn", "Liens en bouton", `${couleur("Fond", "a.lkf")}${couleur("Couleur", "a.lkc")}${num("Coins arrondis", "a.lkr", { min: 0, max: 60, u: "px", ph: 99 })}${num("Contour", "a.lke", { min: 0, max: 8, u: "px" })}${couleur("Couleur du contour", "a.lkb")}${num("Relevé de", "a.lkh", { min: -20, max: 60, u: "px" })}${couleur("Fond au survol", "a.lkfs")}${couleur("Couleur au survol", "a.lkcs")}`, true) : ""}
        ${sous("Au survol")}${boutonSurvol()}${repli("mn-effet", `Effet : ${E ? E[0].toLowerCase() : "aucun"}`, grilleEffets("a.ef", d.ef))}
        ${E ? `<div class="outils">${bouton("menuVoirEffet", "▶ Voir l'effet")}</div>${couleur("Couleur de l'effet", "a.ec")}${num("Durée", "a.ed", { min: 0.05, max: 2, pas: 0.05, u: "s", ph: 0.3 })}${/^(centre|double|cadre|barre|vague)$/.test(d.ef) ? num("Épaisseur du trait", "a.ee", { min: 1, max: 12, u: "px", ph: 2 }) : ""}` : ""}
        ${couleur(colle ? "Couleur du mot" : "Couleur", "a.cs")}${couleur("Fond", "a.fs")}
        ${sous("Page en cours")}${couleur("Couleur", "a.ca")}${couleur("Fond", "a.fa")}${choix("Graisse", "a.ga", [["", "Inchangée"], ["400", "Normale"], ["600", "Demi-grasse"], ["700", "Grasse"]])}
        ${E ? "" : sous("Trait animé") + coche("a.trait", "Souligner au survol et sur la page en cours", false, true) + (d.trait ? num("Épaisseur", "a.te", { min: 1, max: 12, u: "px" }) + couleur("Couleur", "a.tc") : "")}
        ${sous("Sous-menus")}${couleur("Fond", "a.sf")}${couleur("Couleur", "a.sc")}${num("Coins arrondis", "a.sr", { min: 0, max: 30, u: "px" })}${v && !image_ && d.icp !== "seul" && !d.tv ? segs("Ils se montrent", "a.sv", [["", "Dessous"], ["1", "À côté, au passage"]], true) : ""}${v && !sousACote(d) ? "" : segs("S'ouvrent", "a.sa", [["g", "⇤ Vers la droite"], ["d", "Vers la gauche ⇥"]])}
        ${repli("mn-sous", "Grands panneaux, flèche, ouverture", `${v ? "" : choix("Forme", "a.sd", MN_SOUS, true)}${d.sd && !v ? num("Largeur", "a.sl", { min: 200, max: 1400, u: "px", ph: 560 }) + num("Colonnes", "a.sn", { min: 1, max: 6, ph: 3 }) + num("Marge intérieure", "a.sp", { min: 0, max: 60, u: "px", ph: 18 }) + num("Écart", "a.sg", { min: 0, max: 60, u: "px", ph: 8 }) + `<p class="petit">Pour des colonnes titrées, cocher « C'est le titre d'une colonne » sur un sous-lien : ceux qui suivent se rangent dessous.</p>` : ""}
          ${num("Taille du texte", "a.stt", { min: 9, max: 40, u: "px" })}${v ? "" : choix("Ouverture", "a.sq", MN_OUVRE)}${num("Bordure", "a.sbe", { min: 0, max: 8, u: "px", re: true })}${d.sbe ? couleur("Couleur de la bordure", "a.sbc") : ""}${segs("Signe du lien", "a.fl", [["", "Aucun"], ["chevron", "⌄"], ["plus", "+"], ["triangle", "▾"]])}`, !!(d.sd || d.sq || d.sbe || d.fl || d.stt))}
        <p class="petit">Police et taille : groupe « Texte ». Un sous-menu se montre ici quand on déplie son lien dans la liste ; la page en cours se voit en mode « Naviguer ».</p>`, true)
      + groupe("w-burger", "Bouton ☰ et son volet", `${choix("Remplacer les liens par ☰", "a.burger", [["", "Jamais"], ["m", "Sur téléphone"], ["t", "Sur tablette et téléphone"], ["toujours", "Toujours"]], true)}
        ${v && !image_ && d.burger !== "m" && d.burger !== "t" && d.burger !== "toujours" ? coche("a.th", "Au téléphone, mettre les liens en ligne (une barre)", false, true) : ""}
        ${!d.burger && !v && !image_ ? coche("a.def", "Au téléphone, garder les liens sur une ligne qui défile du doigt") : ""}
        ${d.burger ? `${grilleBurgers(d.bs)}${num("Taille du bouton", "a.bt", { min: 24, max: 100, u: "px" })}${d.bs === "mot" ? "" : num("Épaisseur des traits", "a.be", { min: 1, max: 10, u: "px" })}${couleur("Couleur", "a.bc")}${couleur("Fond", "a.bf")}${num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" })}${champ(d.bs === "mot" ? "Mot" : "Mot à côté", "a.bl", d.bs === "mot" ? "Menu" : "aucun (Menu)", null, true)}${d.bl && d.bs !== "mot" ? coche("a.blg", "Le mot avant le dessin") + coche("a.blo", "Pas de mot au téléphone") : ""}
          ${sous("Volet qui s'ouvre")}<div class="outils"><button data-act="menuVolet"${VoletVu.ouvert() ? ' class="on"' : ""} title="L'ouvre dans la page pendant qu'on le règle">${VoletVu.ouvert() ? "✕ Refermer le volet" : "▶ Voir le volet"}</button></div>
          ${choix("Arrive", "a.volet", [["", "Par la droite"], ["gauche", "Par la gauche"], ["plein", "Sur tout l'écran"]].concat(Object.keys(MN_VOLETS).map(k => [k, MN_VOLETS[k]])), true)}${/^(|gauche|coin)$/.test(d.volet || "") ? num("Largeur", "a.vl", { min: 200, max: 700, u: "px" }) : ""}
          ${choix("Rangement", "a.vd", MN_DISPOS, true)}${/^(images|cartes)$/.test(d.vd) && !un(x => x.img) ? alerte("Donner une image à chaque lien : le déplier dans la liste « Liens », puis « Symbole, phrase, image, bouton ».") : ""}${choix("Les liens arrivent", "a.vq", MN_ARRIVEES)}${choixG("Effet au survol", "a.vh", [["", [["", "Aucun"]]]].concat(Object.entries(famillesEffets())), true)}${d.vh ? couleur("Couleur de l'effet", "a.vec") : ""}
          ${segs("Alignement", "a.vj", [["g", "⇤"], ["c", "↔"], ["d", "⇥"]])}${segs("En hauteur", "a.vv", [["h", "⤒ Haut"], ["m", "↕ Milieu"], ["b", "⤓ Bas"]])}${sous_ && d.vd !== "cartes" ? coche("a.vs", "Replier les sous-menus : un « + » les ouvre") : ""}
          ${couleur("Fond", "a.vf")}${couleur("Couleur des liens", "a.vc")}${couleur("Page en cours", "a.va")}${num("Taille des liens", "a.vt", { min: 12, max: 120, u: "px" })}${num("Écart", "a.vg", { min: 0, max: 60, u: "px" })}${num("Marge intérieure", "a.vm", { min: 0, max: 160, u: "px", ph: 64 })}${d.volet === "coin" || d.volet === "bas" || d.volet === "haut" ? num("Coins arrondis", "a.vr", { min: 0, max: 60, u: "px" }) : ""}${/^(|gauche|haut|bas)$/.test(d.volet || "") ? couleur("Voile sur la page", "a.vo") : ""}${d.volet === "fondu" ? num("Flou de la page", "a.vfl", { min: 0, max: 40, u: "px" }) + `<p class="petit">Le flou se voit à travers un fond transparent (le second chiffre de « Fond »).</p>` : ""}
          ${repli("mn-volet", "Titre, texte du bas, image de fond", `${champ("Petit titre", "a.vtl", "facultatif")}${zone("Texte du bas", "a.vp", { rangs: 3, ph: "Adresse, téléphone, mail : ils deviennent des liens." })}${image("Image de fond", "a.vbi", d.vbi)}${d.vbi ? num("Force de l'image", "a.vbo", { min: 0.05, max: 1, pas: 0.05, ph: 0.35 }) : ""}`, !!(d.vtl || d.vp || d.vbi))}
          <p class="petit">Chez le visiteur, le volet s'ouvre en cliquant sur ☰ : mode « Naviguer »${d.burger === "m" ? ", vue téléphone" : d.burger === "t" ? ", vue téléphone ou tablette" : ""}.</p>` : ""}`, !!d.burger);
  },
};
REGLAGES.reperes = {
  volet(d) {
    const barre = d.sorte === "barre";
    return groupe("w-reperes", "Repères de la page", `${choix("Forme", "a.sorte", [["", "Des points"], ["traits", "Des traits"], ["numeros", "Des numéros"], ["titres", "Les titres des parties"], ["barre", "Une barre de lecture"]], true)}
      ${barre ? couleur("Couleur", "a.ca") + couleur("Fond", "a.c") + `<p class="petit">La barre se remplit à mesure qu'on descend dans la page. L'épingler en haut de l'écran : groupe « Place ».</p>`
        : `${segs("Sens", "a.sens", [["", "↕ En colonne"], ["h", "↔ En ligne"]], true)}${d.sorte === "titres" ? "" : segs("Noms", "a.etiq", [["", "Au passage"], ["toujours", "Toujours"], ["non", "Jamais"]], true)}${d.sens === "h" || d.sorte === "titres" && !d.cote ? "" : segs("Côté du nom", "a.cote", [["", "⇤ À gauche"], ["d", "À droite ⇥"]])}
          ${num("Taille", "a.t", { min: 4, max: 60, u: "px" })}${num("Écart", "a.gap", { min: 0, max: 60, u: "px" })}${couleur("Couleur", "a.c")}${couleur("Partie en cours", "a.ca")}${d.etiq === "non" || d.sorte === "titres" ? "" : couleur("Fond des noms", "a.ef") + couleur("Couleur des noms", "a.ecl")}
          ${zone("Noms à montrer (un par ligne)", "a.noms", { rangs: 4, ph: "Vide : le titre de chaque partie.\nUn tiret seul : cette partie n'a pas de repère." })}
          <p class="petit">Les parties de la page se trouvent toutes seules : une section de plus, un repère de plus. Un clic y descend, et le repère de la partie qu'on lit s'allume.</p>`}`, true);
  },
};

Object.assign(FAITS_ELEMENTS, {
  symbolePetitOuvre: ev => { const c = sel + "|" + ev.currentTarget.dataset.pour; grilleSymbole = grilleSymbole === c ? "" : c; peint(); },
  symbolePetitPrend: ev => { const b = ev.currentTarget.dataset; if (b.v) grilleSymbole = ""; ecritSymbole(b.pour, b.v); },
  symbolePetitAutre: ev => { const k = ev.currentTarget.dataset.pour, pour = sel; symboles.ouvre({ pour: { texte: "Le prendre pour ce réglage", fait: d => { if (sel !== pour || (/^a\./.test(k) && !ajout())) { dit("L'objet n'est plus choisi : le rechoisir, puis reprendre le symbole"); return false; } grilleSymbole = ""; ecritSymbole(k, { vb: d.vb, corps: d.corps, credit: d.credit && d.credit.citer ? d.credit : undefined }); dit(`« ${d.titre || "Symbole"} » est en place`); return true; } } }); },
  menuEffet: ev => { const b = ev.currentTarget.dataset; ecrire(b.pour, b.v || undefined); finListe(); if (b.pour === "a.ef" && b.v) setTimeout(() => montreEffetMenu(trouve(sel)), 60); },
  menuVoirEffet: () => montreEffetMenu(trouve(sel)),
  menuVolet: () => VoletVu.bascule(),
  menuSymboles: () => { (ajout().data.items || []).forEach((x, i) => { if (!x.ic) x.ic = symbolePour(x.l, i); }); finListe(); },
  menuSansSymboles: () => { (ajout().data.items || []).forEach(x => { delete x.ic; (x.sous || []).forEach(y => { delete y.ic; }); }); if (ajout().data.icp === "seul") delete ajout().data.icp; finListe(); },
});
