/* Origami Atelier : les modèles — les boutons et les liens. Famille du catalogue : Boutons et liens.
   Le format est décrit en tête de modeles.js : ajouteModeles(famille, [{ id, nom, mots, mini, photos, fait }, …]).
   Chaque modèle est un bouton ordinaire (type « bouton », voir editeur.js : ajoute) avec son allure (c) et son allure au survol (c.sv,
   la même que celle que règle le mode « Survol », survol.js) : une fois posé, tout se change dans le volet de droite.
   Ici, un bouton : { nom, mots (pour la recherche), t (le texte), w, h (sa taille sur ordinateur), g (sa place : rotation, taille du texte,
   découpe des bords…), c (son allure) }. Les couleurs #9781ff, #281467 et #ed11ff sont celles du thème du site (accentsTheme, theme.js) :
   dans un site qui a un thème, elles deviennent ses couleurs 3, 4 et 5. Les polices sont celles du logiciel (polices/), donc là sans connexion ;
   le site prend celle d'un bouton posé dès qu'on le choisit (Polices.suit).
   Les dessins du catalogue sont les vrais boutons, réduits : declCommun et declSurvol (moteur.js) les écrivent comme dans la page, et
   le survol d'une case du catalogue montre tout de suite le survol du modèle (avant que l'aperçu de modeles.js le pose dans la page). */
"use strict";
const MB_A = "#9781ff", MB_V = "#281467", MB_R = "#ed11ff", MB_N = "#0b0a10", MB_B = "#ffffff";
const MODELES_BOUTONS = {
  pilule: { nom: "Pilule", mots: "rond arrondi plein capsule", t: "Découvrir", w: 200, h: 54,
    c: { bg: MB_A, color: MB_N, gras: "600", rayon: 999, sv: { dy: -3, omb: { x: 0, y: 10, f: 22, e: -6, c: MB_A + "99" }, duree: 220 } } },
  piluleContour: { nom: "Pilule contour", mots: "rond arrondi contour bord trait vide", t: "En savoir plus", w: 210, h: 54,
    c: { color: MB_A, gras: "600", rayon: 999, bd: { e: 2, c: MB_A }, sv: { bg: MB_A, color: MB_N, duree: 200 } } },
  net: { nom: "Net", mots: "carre droit majuscules sobre minimal", t: "Réserver", w: 200, h: 54,
    c: { bg: MB_B, color: MB_N, gras: "700", maj: "uppercase", ls: 2, rayon: 0, sv: { bg: MB_A, ls: 3, duree: 200 } } },
  fantome: { nom: "Fantôme", mots: "transparent leger discret contour fin", t: "Voir le programme", w: 230, h: 52,
    c: { color: MB_B, gras: "500", rayon: 6, bd: { e: 1, c: "#ffffff66" }, sv: { bg: "#ffffff14", bd: { c: MB_B }, duree: 250 } } },
  degrade: { nom: "Dégradé", mots: "degrade couleurs vif lumineux", t: "Commencer", w: 210, h: 56,
    c: { deg: { a: 90, c1: MB_A, c2: MB_R }, color: MB_B, gras: "700", rayon: 14, sv: { sc: 1.05, omb: { x: 0, y: 8, f: 26, c: MB_R + "80" }, duree: 220 } } },
  soleil: { nom: "Coucher de soleil", mots: "degrade orange chaud jaune", t: "Participer", w: 210, h: 56,
    c: { deg: { a: 120, c1: "#ff5f6d", c2: "#ffc371" }, color: "#2b0b0b", gras: "700", rayon: 999, sv: { deg: { a: 300, c1: "#ff5f6d", c2: "#ffc371" }, dy: -2, duree: 300 } } },
  brutal: { nom: "Ombre franche", mots: "brutaliste neo brutal ombre decalee jaune bd", t: "C'est parti", w: 210, h: 56,
    c: { bg: "#ffe14d", color: "#111111", gras: "800", rayon: 4, bd: { e: 2, c: "#111111" }, omb: { x: 5, y: 5, f: 0, c: "#111111" }, sv: { dx: 3, dy: 3, omb: { x: 2, y: 2 }, duree: 120 } } },
  brutalNoir: { nom: "Ombre colorée", mots: "brutaliste ombre decalee noir couleur", t: "Écrire", w: 200, h: 56,
    c: { bg: "#111111", color: MB_B, gras: "700", rayon: 0, bd: { e: 2, c: MB_B }, omb: { x: 6, y: 6, f: 0, c: MB_A }, sv: { dx: -2, dy: -2, omb: { x: 9, y: 9 }, duree: 150 } } },
  neon: { nom: "Néon", mots: "lumineux brillant fluo vert nuit", t: "Entrer", w: 190, h: 54,
    c: { color: "#39ff14", gras: "600", maj: "uppercase", ls: 3, rayon: 4, bd: { e: 2, c: "#39ff14" }, omb: { x: 0, y: 0, f: 14, c: "#39ff1466" }, ombt: { x: 0, y: 0, f: 8, c: "#39ff14aa" },
      sv: { bg: "#39ff14", color: MB_N, omb: { f: 30, c: "#39ff14aa" }, ombt: { f: 0 }, duree: 200 } } },
  verre: { nom: "Verre", mots: "givre flou transparent verre depoli glass", t: "Explorer", w: 200, h: 56,
    c: { bg: "#ffffff1f", color: MB_B, gras: "600", rayon: 16, bd: { e: 1, c: "#ffffff59" }, bflou: 12, sv: { bg: "#ffffff38", dy: -2, duree: 250 } } },
  enfonce: { nom: "Qui s'enfonce", mots: "relief creux appuye doux ombre interieure", t: "Valider", w: 190, h: 56,
    c: { bg: "#24212f", color: "#d8d4ea", gras: "600", rayon: 14, omb: { x: 0, y: 6, f: 14, c: "#00000099" }, sv: { omb: { x: 0, y: 3, f: 10, int: true, c: "#000000aa" }, color: MB_A, duree: 150 } } },
  relief: { nom: "Relief", mots: "3d epais touche jeu appuyer", t: "Jouer", w: 190, h: 56,
    c: { bg: MB_A, color: MB_N, gras: "800", rayon: 12, omb: { x: 0, y: 7, f: 0, c: MB_V }, sv: { dy: 5, omb: { y: 2 }, duree: 90 } } },
  souligne: { nom: "Trait dessous", mots: "souligne sobre texte trait bas", t: "Lire la suite", w: 190, h: 48,
    c: { color: MB_B, gras: "500", rayon: 0, bd: { e: 2, c: MB_A, h: false, d: false, g: false }, sv: { color: MB_A, dy: -2, duree: 200 } } },
  espace: { nom: "Lettres espacées", mots: "majuscules espace leger elegant fin", t: "Contact", w: 220, h: 50,
    c: { color: MB_B, gras: "400", maj: "uppercase", ls: 5, rayon: 0, bd: { e: 1, c: MB_B }, sv: { ls: 8, bg: MB_B, color: MB_N, duree: 300 } } },
  serif: { nom: "Élégant", mots: "serif empattement italique chic classique", t: "Nos actualités", w: 220, h: 54,
    g: { fs: 19 }, c: { font: '"Playfair Display"', ital: "italic", color: MB_B, rayon: 0, bd: { e: 1, c: "#ffffffaa" }, sv: { bg: MB_B, color: MB_N, duree: 300 } } },
  main: { nom: "Écrit à la main", mots: "manuscrit main dessine feutre penche bords", t: "Coucou !", w: 200, h: 60,
    g: { rot: -3, fs: 26, bords: { haut: { type: "main", amp: 5, n: 5, graine: 3 }, bas: { type: "main", amp: 6, n: 5, graine: 8 } } },
    c: { font: '"Caveat"', gras: "700", bg: MB_A, color: MB_N, sv: { rot: 2, sc: 1.06, duree: 250 } } },
  tampon: { nom: "Tampon", mots: "penche tirets pointilles timbre", t: "Gratuit", w: 170, h: 56,
    g: { rot: -6 }, c: { color: MB_R, gras: "800", maj: "uppercase", ls: 3, rayon: 6, bd: { e: 3, s: "dashed", c: MB_R }, sv: { rot: 6, sc: 1.08, duree: 250 } } },
  arcade: { nom: "Arcade", mots: "pixel jeu video retro rouge", t: "Start", w: 190, h: 56,
    g: { fs: 13 }, c: { font: '"Press Start 2P"', bg: "#ff3b3b", color: MB_B, rayon: 4, omb: { x: 0, y: 6, f: 0, c: "#8a0010" }, sv: { dy: 4, omb: { y: 2 }, bg: "#ff5a5a", duree: 80 } } },
  machine: { nom: "Machine à écrire", mots: "mono papier typewriter rétro", t: "Écrivez-nous", w: 220, h: 52,
    g: { fs: 15 }, c: { font: '"Space Mono"', bg: "#f4efe6", color: "#222222", rayon: 0, bd: { e: 1, c: "#222222" }, sv: { bg: "#222222", color: "#f4efe6", duree: 150 } } },
  affiche: { nom: "Affiche", mots: "grand gras condense titre display", t: "Billetterie", w: 230, h: 60,
    g: { fs: 28 }, c: { font: '"Bebas Neue"', ls: 2, bg: MB_B, color: MB_N, rayon: 0, sv: { bg: MB_R, color: MB_B, rot: -2, duree: 200 } } },
  creux: { nom: "Lettres creuses", mots: "contour texte vide trait lettres", t: "Agenda", w: 210, h: 60,
    g: { fs: 30 }, c: { font: '"Anton"', maj: "uppercase", ls: 2, color: "#ffffff00", contour: { e: 1, c: MB_B }, rayon: 0, sv: { color: MB_B, duree: 250 } } },
  feuille: { nom: "Feuille", mots: "coins arrondis asymetrique organique", t: "Rejoindre", w: 200, h: 56,
    c: { bg: MB_A, color: MB_N, gras: "700", rayon: 0, rayons: [26, 0, 26, 0], sv: { rayons: [0, 26, 0, 26], duree: 350 } } },
  papier: { nom: "Papier découpé", mots: "decoupe penche coupe bords biais papier", t: "Les dates", w: 200, h: 58,
    g: { rot: 2, bords: { haut: { type: "penche", inc: 8 }, bas: { type: "penche", inc: -6 } } },
    c: { bg: MB_B, color: MB_N, gras: "700", sv: { rot: -1, bg: MB_A, duree: 250 } } },
  pastel: { nom: "Pastel", mots: "doux rose clair tendre", t: "Offrir", w: 180, h: 52,
    c: { bg: "#ffd6e7", color: "#5a2a41", gras: "700", rayon: 999, sv: { bg: "#ffbcd8", sc: 1.04, duree: 200 } } },
  halo: { nom: "Halo", mots: "lueur anneau contour lumineux", t: "Écouter", w: 190, h: 54,
    c: { bg: MB_N, color: MB_B, gras: "600", rayon: 12, bd: { e: 1, c: MB_A }, omb: { x: 0, y: 0, f: 0, e: 4, c: MB_A + "40" }, sv: { omb: { e: 8, c: MB_A + "66" }, duree: 250 } } },
  vintage: { nom: "Vintage", mots: "ancien retro brique creme serif", t: "Programme", w: 210, h: 56,
    g: { fs: 19 }, c: { font: '"Fraunces"', gras: "600", bg: "#c8553d", color: "#f6e7cb", rayon: 4, bd: { e: 2, c: "#f6e7cb" }, omb: { x: 0, y: 0, f: 0, e: 4, c: "#c8553d" }, sv: { bg: "#a8432f", omb: { e: 6, c: "#a8432f" }, duree: 200 } } },
  grand: { nom: "Grand bouton", mots: "large gros appel action principal", t: "Je réserve ma place", w: 340, h: 74,
    g: { fs: 22 }, c: { bg: MB_A, color: MB_N, gras: "800", rayon: 18, omb: { x: 0, y: 14, f: 30, e: -10, c: "#00000080" }, sv: { sc: 1.03, bg: MB_R, color: MB_B, duree: 250 } } },
  petit: { nom: "Pastille", mots: "petit etiquette tag mot cle badge", t: "Nouveau", w: 110, h: 34,
    g: { fs: 13 }, c: { bg: "#ffffff1a", color: MB_B, gras: "600", rayon: 999, sv: { bg: MB_A, color: MB_N, duree: 150 } } },
  rond: { nom: "Rond flèche", mots: "cercle fleche icone suivant rond", t: "→", w: 64, h: 64,
    g: { fs: 26 }, c: { bg: MB_A, color: MB_N, rond: true, sv: { rot: -45, sc: 1.1, duree: 250 } } },
  rondContour: { nom: "Rond plus", mots: "cercle plus ajouter icone ouvrir", t: "+", w: 60, h: 60,
    g: { fs: 30 }, c: { color: MB_B, rond: true, bd: { e: 1, c: MB_B }, sv: { rot: 90, bg: MB_B, color: MB_N, duree: 300 } } },
  fleche: { nom: "Lien flèche", mots: "lien fleche texte suivant", t: "Voir tout →", w: 170, h: 40,
    c: { color: MB_A, gras: "700", sv: { dx: 6, duree: 200 } } },
  lienSouligne: { nom: "Lien souligné", mots: "lien souligne texte simple", t: "Mentions légales", w: 180, h: 36,
    g: { fs: 15 }, c: { color: "#ffffffcc", deco: "underline", sv: { color: MB_A, duree: 150 } } },
  lienMaj: { nom: "Lien discret", mots: "lien majuscules petit fin menu", t: "Retour en haut ↑", w: 190, h: 36,
    g: { fs: 12 }, c: { color: "#ffffff99", maj: "uppercase", ls: 3, sv: { color: MB_B, dy: -3, duree: 200 } } },
};

/* ---------- dans le catalogue ---------- */
const mbId = k => "bout-" + k.replace(/[A-Z]/g, x => "-" + x.toLowerCase());      // « piluleContour » → « bout-pilule-contour »
/* Le dessin d'une case : le bouton à sa vraie taille, réduit (zoom) pour tenir dans la case. Sa police vient du logiciel (polices/…/police.css). */
const MB_MINI_L = 66, MB_MINI_H = 30;
const MINIS_BOUTONS = {};
let mbFeuille = null;
function mbPolices() {                // les polices des modèles, dans le document de l'appli : pour que les cases montrent la vraie
  if (mbFeuille) return; mbFeuille = 1;
  const l = new Set(); Object.values(MODELES_BOUTONS).forEach(M => { const f = /^"([^"]+)"$/.exec(M.c.font || ""); if (f) l.add(f[1]); });
  l.forEach(n => { const e = document.createElement("link"); e.rel = "stylesheet"; e.href = `polices/${dossierPolice(n)}/police.css`; document.head.appendChild(e); });
}
function mbStyles() {                 // l'allure de chaque case, normale et survolée, écrite comme dans la page
  let css = "#ajouter .mb{display:block;position:relative;width:" + MB_MINI_L + "px;height:" + MB_MINI_H + "px}"
    + "#ajouter .mb>i{position:absolute;left:50%;top:50%;display:flex;align-items:center;justify-content:center;box-sizing:border-box;font:500 16px/1.2 system-ui,sans-serif;font-style:normal;white-space:nowrap;color:#fff;transform-origin:0 0}"
    + "";
  Object.keys(MODELES_BOUTONS).forEach(k => {
    const M = MODELES_BOUTONS[k], g = M.g || {}, c = M.c, z = Math.min(MB_MINI_L / (M.w + 14), MB_MINI_H / (M.h + 10), 0.6);
    const sv = c.sv || {}, t = (dx, dy, rot, sc) => `translate(-50%,-50%) translate(${dx || 0}px,${dy || 0}px) rotate(${rot || 0}deg) scale(${sc == null ? 1 : sc})`;
    const base = `width:${M.w}px;height:${M.h}px;${g.fs ? `font-size:${g.fs}px;` : ""}transform:scale(${z.toFixed(3)}) ${t(0, 0, g.rot)};${g.bords ? `clip-path:${mbBords(g.bords)};` : ""}`;
    css += `#ajouter .mb-${k}>i{${base}${declCommun(c)}}`;
    if (plein(sv)) css += `#ajouter button:hover .mb-${k}>i{${declSurvol(sv, c)}transform:scale(${z.toFixed(3)}) ${t(sv.dx, sv.dy, (g.rot || 0) + (sv.rot || 0), sv.sc)}!important}`;
    MINIS_BOUTONS[k] = `<span class="mb mb-${k}"><i>${esc(M.t)}</i></span>`;
  });
  const e = document.createElement("style"); e.id = "mb-css"; e.textContent = css; document.head.appendChild(e);
}
function mbBords(b) {                 // un aperçu simple de la découpe des bords (penchés ou tremblés) pour la case
  const h = b.haut || {}, bas = b.bas || {}, p = (x, ty) => ty.type === "penche" ? Math.max(0, Math.min(30, Math.abs(ty.inc || 0) * 1.5)) : ty.type === "main" ? 6 : 0;
  const hh = p(0, h), hb = p(0, bas);
  return `polygon(0 ${(h.inc || 0) > 0 ? hh : 0}%,100% ${(h.inc || 0) > 0 ? 0 : hh}%,100% ${100 - ((bas.inc || 0) > 0 ? hb : 0)}%,0 ${100 - ((bas.inc || 0) > 0 ? 0 : hb)}%)`;
}
function mbPolicesDe(cs) {            // les polices du logiciel que portent ces allures rejoignent celles du site (aussi pendant l'aperçu, que modeles.js défait)
  const cat = Polices.catalogue(); if (!cat) return;      // pas encore lu : Polices.suit les ajoutera quand l'objet sera choisi
  const l = new Set(); cs.forEach(c => { const f = /^"([^"]+)"$/.exec((c || {}).font || ""); if (f && cat.some(x => x.n === f[1])) l.add(f[1]); });
  const ns = [...l].filter(n => !policesSite().some(p => p.n === n) && !(doc && [...doc.fonts].some(f => f.family.replace(/["']/g, "") === n)));
  if (ns.length) policeSite(x => ns.forEach(n => x.push({ n })));
}
mbStyles(); mbPolices();
ajouteModeles("Boutons et liens", Object.keys(MODELES_BOUTONS).map(k => {
  const M = MODELES_BOUTONS[k];
  return { id: mbId(k), nom: M.nom, mots: "bouton " + M.mots, mini: MINIS_BOUTONS[k],
    fait: () => (mbPolicesDe([M.c]), { sorte: "objet", type: "bouton", data: { html: M.t, href: "#" }, w: M.w, h: M.h, nom: M.nom, g: copie(M.g || {}), c: copie(M.c) }) };
}));
