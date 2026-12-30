/* Origami Atelier : les modèles — les ambiances de site, les animations et survols, les fonds et les séparateurs tout prêts.
   Familles du catalogue : « Ambiances », « Animations », « Survols », « Fonds », et quelques séparateurs composés dans « Séparateurs ».
   Le format est décrit en tête de modeles.js : ajouteModeles(famille, [{ id, nom, mots, mini, photos, fait }, …]).

   Une ambiance change tout le thème du site d'un coup (theme.js) : ses cinq couleurs (Fond, Texte, Accent, Accent doux, Accent vif), la
   police, la taille et l'allure de ses cinq styles de texte, le style de bouton du site (t.bouton) et, sur les pages vierges, le fond, la
   couleur et la police de la page (t.page). Ce qui prend une couleur ou un style du thème suit ; le reste ne bouge pas. Les polices viennent
   du catalogue du logiciel : elles marchent hors connexion. Le thème n'est pas dans la page (P) : pour que « Annuler » défasse une ambiance,
   P garde l'état du thème avant et après (P.thmAvant, P.thm), et recule (editeur.js) le remet par reculeTheme.

   Le style de bouton du site : t.bouton = { bg, co, bdc (une couleur du thème « c3 » ou #rrggbb ; bg vide : transparent), r (coins, 999 : tout
   rond), bd (épaisseur de bordure), g (graisse), m (casse), e (écart des lettres), f (le style de texte dont il prend la police), o (ombre :
   "", "douce", "dure", "lueur") }. cssTheme en fait des variables --mep-b-… ; un bouton qui porte c.sb les prend (declCommun, moteur.js),
   ce qu'on règle à la main sur lui passe devant.

   Les animations, les survols et les fonds se posent sur l'objet choisi (les fonds, sans rien de choisi, sur la section qu'on regarde) ;
   un séparateur composé se colle au bord de la section visible, comme ceux du catalogue. Dans un modèle, « @c3 » veut dire : la couleur 3 du
   thème, liée (elle suivra ses changements). */
"use strict";

/* ---------- les couleurs du thème dans un modèle ---------- */
const COULEURS_NEUTRES = { c1: "#0b0a10", c2: "#ffffff", c3: "#9781ff", c4: "#281467", c5: "#ed11ff" };      // pour les petits dessins du catalogue
function couleurPret(v, dessin) {     // « @c3 » → la couleur du thème liée (ou son hexa, pour un dessin) ; le reste tel quel
  const m = /^@(c\d+)$/.exec(v || ""); if (!m) return v;
  const id = m[1];
  if (dessin) return COULEURS_NEUTRES[id] || "#9781ff";
  const c = (typeof doc !== "undefined" && doc ? themeCourant().couleurs : []).find(x => x.id === id), hex = c ? c.v.slice(0, 7) : COULEURS_NEUTRES[id] || "#9781ff";
  return themeSite() ? ecritLiee(id, hex) : hex;
}
function couleursPret(o, dessin) {    // toutes les couleurs « @c… » d'un réglage, résolues (sur une copie)
  if (Array.isArray(o)) return o.map(x => couleursPret(x, dessin));
  if (o && typeof o === "object") { const r = {}; for (const k in o) r[k] = couleursPret(o[k], dessin); return r; }
  return typeof o === "string" ? couleurPret(o, dessin) : o;
}

/* ---------- le style de bouton et l'allure des pages, dans la feuille du thème (cssTheme, theme.js) ---------- */
const OMBRES_BOUTON = [["", "Aucune"], ["douce", "Douce, en dessous"], ["dure", "Dure, décalée"], ["lueur", "Lueur de sa couleur"]];
function varsBoutonPage(t) {
  const r = [], couleurs = t.couleurs || [], textes = t.textes || [];
  const col = v => { if (/^c\d+$/.test(v || "")) { const c = couleurs.find(x => x.id === v); return c && HEX.test(c.v || "") ? `var(--mep-${v},${c.v.slice(0, 7)})` : null; } return HEX.test(v || "") ? v : null; };
  const b = t.bouton;
  if (b && typeof b === "object") {
    const p = "--mep-b-", bg = col(b.bg), r_ = +b.r >= 999 ? "999px" : Math.max(0, Math.min(200, +b.r || 0)) + "px";
    const ombre = b.o === "douce" ? "0 10px 24px -8px #00000073" : b.o === "dure" ? `4px 4px 0 ${col(b.bdc) || col("c2") || "#000000"}` : b.o === "lueur" ? `0 0 22px ${bg || col("c3") || "#9781ff"}` : "none";
    r.push(`${p}bg:${bg || "transparent"}`, `${p}co:${col(b.co) || "currentColor"}`, `${p}r:${r_}`, `${p}bd:${+b.bd > 0 ? `${Math.min(20, +b.bd)}px solid ${col(b.bdc) || "currentColor"}` : "0 solid transparent"}`,
      `${p}o:${ombre}`, `${p}f:${/^t\d+$/.test(b.f || "") && textes.some(s => s.id === b.f) ? `var(--mep-${b.f}-f)` : "inherit"}`, `${p}g:${/^[1-9]00$/.test(b.g || "") ? b.g : 600}`,
      `${p}m:${CASSES.some(x => x[0] === b.m) ? b.m : "none"}`, `${p}e:${+b.e || 0}px`);
  }
  if (t.page) {                        // les pages vierges : leur fond, leur texte et leur police (COQUE, mep.py)
    const f = col("c1"), x = col("c2");
    if (f) r.push(`--mep-pf:${f}`); if (x) r.push(`--mep-pt:${x}`);
    if (textes.some(s => s.id === "t5" && !s.retire)) r.push("--mep-pp:var(--mep-t5-f)");
  }
  return r;
}

/* ---------- « Annuler » une ambiance ---------- */
const instantTheme = () => { const p = (store.pages[clePartout()] || {}).page || {}; return JSON.stringify({ t: p.theme || null, p: p.polices || null }); };
function remetTheme(j) {              // le thème et les polices du site, tels qu'un instant les a gardés
  const x = JSON.parse(j), k = clePartout(), p = ficheDe(k, true);
  if (x.t) p.theme = x.t; else delete p.theme;
  if (x.p) p.polices = x.p; else delete p.polices;
  nettoie(k); marque(k); poseTheme(); posePolices();
  if (typeof Degrades !== "undefined" && Degrades.themeChange) Degrades.themeChange();
  peintTextesTheme();
}
function reculeTheme(quitte, arriere) {      // recule (editeur.js) vient de remettre P : quitte est l'état qu'on vient de quitter ; arriere : on annule
  let L = {}; try { L = JSON.parse(quitte || "{}") || {}; } catch (e) {}
  if ((P.thm || null) === (L.thm || null)) return;      // pas d'ambiance entre les deux états
  const voulu = arriere ? L.thmAvant || P.thm : P.thm || L.thmAvant;      // en annulant : le thème juste avant l'ambiance quittée, avec ce qu'on y avait changé à la main depuis celle d'avant
  if (voulu && voulu !== instantTheme()) remetTheme(voulu);
}

/* ---------- les ambiances ---------- */
// couleurs : [fond, texte, accent, accent doux, accent vif] ; T et X : la police des titres et des textes { n, g (famille de secours), gras, maj, ls, ital } ;
// k et kt : l'échelle des titres et des textes ; tc : la couleur des titres ; b : le style de bouton
const AMBIANCES = [
  { id: "amb-galerie", nom: "Galerie blanche", mots: "blanc clair minimal musee epure", couleurs: ["#ffffff", "#141414", "#141414", "#efece6", "#d2402f"],
    T: { n: "Instrument Serif", g: "serif", gras: "400" }, X: { n: "Inter", g: "sans-serif" }, k: 1.12, b: { bg: "", co: "c2", bd: 1.5, bdc: "c2", r: 0, g: "500", m: "uppercase", e: 1.5 } },
  { id: "amb-electrique", nom: "Nuit électrique", mots: "sombre neon fluo nuit techno club", couleurs: ["#0a0a14", "#f3f3fa", "#7cf7ff", "#1d1b3c", "#ff3df2"],
    T: { n: "Unbounded", g: "sans-serif", gras: "700", maj: "uppercase", ls: 0.5 }, X: { n: "Space Grotesk", g: "sans-serif" }, k: 0.82, tc: "c3", b: { bg: "c3", co: "c1", r: 999, g: "700", m: "uppercase", e: 1, o: "lueur" } },
  { id: "amb-kraft", nom: "Papier kraft", mots: "beige artisanal chaud brun papier", couleurs: ["#efe5d3", "#2b2118", "#b4532a", "#dccaa8", "#3d5a40"],
    T: { n: "Fraunces", g: "serif", gras: "700" }, X: { n: "Lora", g: "serif" }, b: { bg: "c3", co: "c1", r: 4, g: "600" } },
  { id: "amb-brutal", nom: "Brutal", mots: "brutaliste jaune noir contraste graphique", couleurs: ["#f4f1ea", "#000000", "#ffde00", "#000000", "#ff3b00"],
    T: { n: "Archivo Black", g: "sans-serif", gras: "400", maj: "uppercase", ls: -0.5 }, X: { n: "Space Mono", g: "monospace" }, k: 0.92, kt: 0.95, b: { bg: "c3", co: "c2", bd: 3, bdc: "c2", r: 0, g: "700", m: "uppercase", o: "dure" } },
  { id: "amb-foret", nom: "Forêt", mots: "vert nature sombre bois", couleurs: ["#13251c", "#eef0e6", "#c9d77a", "#2e4a3a", "#e3a857"],
    T: { n: "DM Serif Display", g: "serif", gras: "400" }, X: { n: "DM Sans", g: "sans-serif" }, b: { bg: "c3", co: "c1", r: 999, g: "600" } },
  { id: "amb-mer", nom: "Bord de mer", mots: "bleu clair ocean plage frais", couleurs: ["#f3f8fb", "#0e2a3b", "#1f7a9e", "#cfe6ef", "#f2a65a"],
    T: { n: "Josefin Sans", g: "sans-serif", gras: "700", maj: "uppercase", ls: 2 }, X: { n: "Nunito", g: "sans-serif" }, k: 0.84, tc: "c3", b: { bg: "c3", co: "#ffffff", r: 999, g: "700", m: "uppercase", e: 1 } },
  { id: "amb-cabaret", nom: "Cabaret", mots: "or rouge sombre theatre luxe velours", couleurs: ["#1a0b0e", "#f6e7d0", "#d4a84b", "#5c1220", "#e8434f"],
    T: { n: "Abril Fatface", g: "serif", gras: "400" }, X: { n: "Cormorant Garamond", g: "serif", gras: "500" }, kt: 1.12, tc: "c3", b: { bg: "", co: "c3", bd: 1.5, bdc: "c3", r: 0, g: "600", m: "uppercase", e: 3 } },
  { id: "amb-pastel", nom: "Pastel", mots: "doux rose clair enfant tendre", couleurs: ["#fff6f0", "#3b2f4a", "#ff8fab", "#e4d4ef", "#7fb8f0"],
    T: { n: "Fredoka", g: "sans-serif", gras: "600" }, X: { n: "Quicksand", g: "sans-serif", gras: "500" }, b: { bg: "c3", co: "#ffffff", r: 999, g: "600", o: "douce" } },
  { id: "amb-retro", nom: "Rétro 70", mots: "vintage orange seventies chaud", couleurs: ["#f3e3c3", "#3a1f0f", "#e2711d", "#e9c891", "#6b8f71"],
    T: { n: "Shrikhand", g: "serif", gras: "400" }, X: { n: "Karla", g: "sans-serif" }, k: 0.9, tc: "c3", b: { bg: "c3", co: "c1", r: 999, g: "700", bdc: "c2", o: "dure" } },
  { id: "amb-encre", nom: "Encre et papier", mots: "litteraire classique edition livre bleu", couleurs: ["#fbfaf7", "#1b1b1b", "#2f3fbf", "#ece9e1", "#b3261e"],
    T: { n: "Cormorant Garamond", g: "serif", gras: "600" }, X: { n: "EB Garamond", g: "serif" }, k: 1.08, kt: 1.06, b: { bg: "c3", co: "c1", r: 2, g: "500" } },
  { id: "amb-terre", nom: "Terre cuite", mots: "argile ocre chaud mediterraneen", couleurs: ["#f6efe7", "#4a2a20", "#c4572f", "#ead6c4", "#7a8b5a"],
    T: { n: "Gloock", g: "serif", gras: "400" }, X: { n: "Work Sans", g: "sans-serif" }, b: { bg: "c3", co: "c1", r: 0, g: "600" } },
  { id: "amb-cinema", nom: "Cinéma", mots: "noir affiche film jaune grand titre", couleurs: ["#050505", "#ffffff", "#f5c518", "#1b1a22", "#e63946"],
    T: { n: "Bebas Neue", g: "sans-serif", gras: "400", ls: 2 }, X: { n: "Barlow", g: "sans-serif" }, k: 1.22, b: { bg: "c3", co: "c1", r: 0, g: "700", m: "uppercase", e: 2 } },
  { id: "amb-carnet", nom: "Carnet dessiné", mots: "main manuscrit dessin croquis enfant joyeux", couleurs: ["#fffdf6", "#26323f", "#e4572e", "#ffe9a8", "#29a19c"],
    T: { n: "Caveat", g: "cursive", gras: "700" }, X: { n: "Patrick Hand", g: "cursive" }, k: 1.15, kt: 1.08, b: { bg: "c3", co: "#ffffff", r: 14, g: "700", bdc: "c2", o: "dure" } },
  { id: "amb-terminal", nom: "Terminal", mots: "code machine ecran vert informatique", couleurs: ["#05070a", "#d6ffe1", "#39ff88", "#0e1a14", "#00b3ff"],
    T: { n: "VT323", g: "monospace", gras: "400", maj: "uppercase" }, X: { n: "IBM Plex Mono", g: "monospace" }, k: 1.2, kt: 0.92, tc: "c3", b: { bg: "", co: "c3", bd: 1, bdc: "c3", r: 0, g: "500", m: "uppercase", e: 1 } },
  { id: "amb-sable", nom: "Sable et lin", mots: "calme beige naturel doux elegant", couleurs: ["#f7f3ec", "#2e2a25", "#8c6d4f", "#e8e0d3", "#3f5e5a"],
    T: { n: "Playfair Display", g: "serif", gras: "500" }, X: { n: "Manrope", g: "sans-serif" }, b: { bg: "c2", co: "c1", r: 999, g: "600" } },
  { id: "amb-violet", nom: "Nuit violette", mots: "sombre violet lavande rose", couleurs: ["#0b0a10", "#ffffff", "#9781ff", "#281467", "#ed11ff"],
    T: { n: "Syne", g: "sans-serif", gras: "800" }, X: { n: "DM Sans", g: "sans-serif" }, k: 0.9, b: { bg: "c3", co: "c1", r: 0, g: "700" } },
];
const NOMS_COULEURS_AMB = ["Fond", "Texte", "Accent", "Accent doux", "Accent vif"];
const TAILLES_AMB = [[76, 40, 1.08], [44, 30, 1.15], [27, 21, 1.3], [22, 17, 1.45], [18, 16, 1.6]];      // t1 à t5 : ordinateur, téléphone, interligne
const NOMS_STYLES_AMB = ["Titre 1", "Titre 2", "Titre 3", "Chapô", "Paragraphe"];
const policeAmb = p => `"${p.n}",${p.g || "sans-serif"}`;
function poseAmbiance(A) {
  const avant = instantTheme();
  fixeTheme();
  policeSite(l => [A.T.n, A.X.n].forEach(n => { if (!l.some(x => x.n === n)) l.push({ n }); }));      // du catalogue du logiciel : copiées avec le site, hors connexion
  changeTheme(t => {
    A.couleurs.forEach((v, i) => {
      const id = "c" + (i + 1); let c = t.couleurs.find(x => x.id === id);
      if (!c) { c = { id }; t.couleurs.splice(i, 0, c); }
      c.v = v; c.nom = NOMS_COULEURS_AMB[i]; delete c.retire;
    });
    TAILLES_AMB.forEach((z, i) => {
      const id = "t" + (i + 1), titre = i < 3, P_ = titre ? A.T : A.X, k = (titre ? A.k : A.kt) || 1, tc = titre && A.tc ? A.tc : "c2";
      let s = t.textes.find(x => x.id === id);
      if (!s) { s = { id }; t.textes.splice(i, 0, s); }
      const coul = t.couleurs.find(x => x.id === tc);
      Object.assign(s, { nom: s.nom || NOMS_STYLES_AMB[i], font: policeAmb(P_), fs: Math.round(z[0] * k), fsm: Math.round(z[1] * k), gras: P_.gras || (titre ? "700" : "400"), ital: P_.ital || "normal",
        maj: titre ? P_.maj || "none" : "none", ls: titre ? P_.ls || 0 : 0, lh: z[2], color: ecritLiee(tc, (coul ? coul.v : A.couleurs[1]).slice(0, 7)) });
      delete s.retire;
    });
    t.bouton = Object.assign({ bg: "c3", co: "c1", bdc: "c3", r: 0, bd: 0, g: "600", m: "none", e: 0, f: "t5", o: "" }, A.b);
    t.page = 1; t.amb = A.id;
  });
  P.thmAvant = avant; P.thm = instantTheme();      // de quoi l'annuler
  const F = fondCommun(), suit = !!fondHex(F) && !couleurLiee(F.bg);      // le fond de toutes les pages (portee.js), quand c'est une couleur choisie à la main : il prend celle de l'ambiance, sinon on ne la verrait pas, et leur couleur de texte avec lui. Une image, un dégradé ou une couleur du thème restent
  if (suit) porteeRegleCommun(c => { c.bg = ecritLiee("c1", A.couleurs[0]); if (c.color && !couleurLiee(c.color)) c.color = ecritLiee("c2", A.couleurs[1]); });
  peintTextesTheme();
  dit(`Ambiance « ${A.nom} » : les couleurs, les styles de texte et les boutons du thème ont changé${suit ? ", et le fond de toutes les pages avec" : ""}. « Annuler » revient à l'ambiance d'avant.`, 7000);
}
function miniAmbiance(A) {
  const [f, x, a, d, v] = A.couleurs, b = Object.assign({ bg: "c3", co: "c1", r: 0, bd: 0, bdc: "c3" }, A.b), col = k => /^c\d$/.test(k || "") ? A.couleurs[+k[1] - 1] : k || "transparent";
  return `<span class="amb-mini" style="background:${f};color:${x}"><b style="font-family:${esc(policeAmb(A.T))};font-weight:${A.T.gras || 700};text-transform:${A.T.maj || "none"};color:${col(A.tc || "c2")}">Aa</b>`
    + `<i class="amb-bt" style="background:${col(b.bg)};border:${b.bd ? Math.min(2, b.bd) : 0}px solid ${col(b.bdc)};border-radius:${b.r >= 999 ? 8 : Math.min(4, b.r)}px"></i><i class="amb-pts"><i style="background:${a}"></i><i style="background:${d}"></i><i style="background:${v}"></i></i></span>`;
}

/* ---------- le style de bouton du site sur les boutons ---------- */
const CLES_BOUTON_SITE = ["bg", "deg", "color", "rayon", "rayons", "rond", "bd", "gras", "maj", "ls", "font", "omb"];      // ce que le style de bouton du site règle : un réglage à la main le cacherait
function prendBoutonSite(c) { c.sb = 1; CLES_BOUTON_SITE.forEach(k => delete c[k]); }
function boutonsDuSite(seulement) {   // seulement : des repères ; sinon tous les boutons ajoutés de la page
  fixeTheme();
  const L = seulement || P.aj.filter(a => a.type === "bouton").map(cleAjout);
  L.forEach(s => { const it = itemDe(s, true); if (it) prendBoutonSite(it.c); });
  if (!themeCourant().bouton) changeTheme(t => { t.bouton = { bg: "c3", co: "c1", bdc: "c3", r: 0, bd: 0, g: "600", m: "none", e: 0, f: "t5", o: "" }; });
  return L.length;
}
function rangBoutonSite(it) {         // dans le volet d'un bouton ajouté (groupe « Lien », panneau.js)
  const oui = !!(it && it.c && it.c.sb);
  return `<div class="outils">${oui ? `<button data-act="boutonSiteNon" title="Il garde l'allure de maintenant, à régler ensuite à la main">Ne plus suivre le style de bouton du site</button>` : `<button data-act="boutonSite" title="Ses couleurs, ses coins, sa bordure et sa police viennent du thème (fenêtre « Thème », « Bouton du site ») et en suivront les changements">Prendre le style de bouton du site</button>`}</div>`
    + (oui ? `<p class="petit">Il suit le style de bouton du site (fenêtre « Thème »). Une couleur ou un coin réglés ici passent devant.</p>` : "");
}
function figeBoutonSite(c) {          // le bouton quitte le style du site : il en garde l'allure, en réglages à lui
  const b = themeCourant().bouton || {}, lie = v => { const x = /^c\d+$/.test(v || "") && couleursTheme().find(y => y.id === v); return x ? ecritLiee(x.id, x.v.slice(0, 7)) : HEX.test(v || "") ? v : null; };
  delete c.sb;
  if (c.bg == null && lie(b.bg)) c.bg = lie(b.bg);
  if (c.color == null && lie(b.co)) c.color = lie(b.co);
  if (c.rayon == null && +b.r) c.rayon = Math.min(200, +b.r);
  if (c.bd == null && +b.bd > 0) c.bd = { e: +b.bd, c: lie(b.bdc) || "#ffffff" };
  if (c.gras == null && b.g) c.gras = b.g;
  if (c.maj == null && b.m && b.m !== "none") c.maj = b.m;
  if (c.ls == null && +b.e) c.ls = +b.e;
}
const FAITS_MODELES_AMB = {
  boutonSite: () => { boutonsDuSite((sels.length ? sels : [sel]).filter(s => (ajoutDe(s) || {}).type === "bouton")); rendu(); valide(); peint(); },
  boutonSiteNon: () => { (sels.length ? sels : [sel]).forEach(s => { const it = P.el[s]; if (it && it.c && it.c.sb) figeBoutonSite(it.c); }); rendu(); valide(); peint(); },
};

/* ---------- le bouton du site dans la fenêtre « Thème » ---------- */
function htmlBoutonTheme(couleurs, textes) {
  const t = themeCourant(), b = t.bouton || {}, ligne = (label, corps) => `<div class="rang"><label>${label}</label><div class="duo">${corps}</div></div>`;
  const optsC = (v, vide) => (vide ? `<option value=""${v ? "" : " selected"}>${vide}</option>` : "") + couleurs.map(c => `<option value="${c.id}"${v === c.id ? " selected" : ""}>${esc(c.nom || c.id)}</option>`).join("") + (HEX.test(v || "") ? `<option value="${v}" selected>${v}</option>` : "");
  const apercu = `background:${b.bg ? hexCouleur(`var(--mep-${b.bg},#000000)`) || b.bg : "transparent"};color:${hexCouleur(`var(--mep-${b.co},#000000)`) || b.co || "#ffffff"};border-radius:${+b.r >= 999 ? 999 : +b.r || 0}px;border:${+b.bd || 0}px solid ${hexCouleur(`var(--mep-${b.bdc},#000000)`) || b.bdc || "#ffffff"};font-weight:${b.g || 600};text-transform:${b.m || "none"};letter-spacing:${+b.e || 0}px;font-family:${esc(sainePolice((textes.find(s => s.id === b.f) || {}).font || "inherit"))}`;
  return `<h3>Bouton du site</h3>
    <p class="petit">${t.bouton ? "L'allure des boutons qui suivent le style du site (« Prendre le style de bouton du site » dans le volet d'un bouton, ou « Bouton du site » dans « Ajouter »)." : "Pas encore de style de bouton : une ambiance (« Ajouter », famille « Ambiances ») en donne un, ou le premier réglage fait ici."}</p>
    <div class="theme-bouton"><span class="tb-apercu" style="${esc(apercu)}">Bouton</span></div>
    ${ligne("Fond", `<select data-b="bg">${optsC(b.bg, "Transparent")}</select>`)}${ligne("Texte", `<select data-b="co">${optsC(b.co)}</select>`)}
    ${ligne("Coins", `<input type="number" data-b="r" data-n="1" min="0" max="200" value="${+b.r >= 999 ? "" : +b.r || 0}"${+b.r >= 999 ? " disabled" : ""}><span class="u">px</span><label><input type="checkbox" data-b="rond"${+b.r >= 999 ? " checked" : ""}> tout rond</label>`)}
    ${ligne("Bordure", `<input type="number" data-b="bd" data-n="1" min="0" max="20" step="0.5" value="${+b.bd || 0}"><span class="u">px</span><select data-b="bdc">${optsC(b.bdc)}</select>`)}
    ${ligne("Police", `<select data-b="f">${textes.map(s => `<option value="${s.id}"${b.f === s.id ? " selected" : ""}>Celle de « ${esc(s.nom || s.id)} »</option>`).join("")}</select>`)}
    ${ligne("Graisse", `<select data-b="g">${GRAISSES_TEXTE.map(x => `<option value="${x[0]}"${x[0] === String(b.g || "600") ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
    ${ligne("Casse", `<select data-b="m">${CASSES.map(x => `<option value="${x[0]}"${x[0] === (b.m || "none") ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
    ${ligne("Entre les lettres", `<input type="number" data-b="e" data-n="1" min="-5" max="20" step="0.1" value="${+b.e || 0}"><span class="u">px</span>`)}
    ${ligne("Ombre", `<select data-b="o">${OMBRES_BOUTON.map(x => `<option value="${x[0]}"${x[0] === (b.o || "") ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
    <div class="rang seul"><label><input type="checkbox" data-pagevierge${t.page ? " checked" : ""}> Les pages vierges prennent le fond, le texte et la police du thème</label></div>`;
}
function brancheBoutonTheme(racine, refait) {
  racine.querySelectorAll("[data-b]").forEach(x => {
    const k = x.dataset.b;
    x.onchange = () => {
      changeTheme(t => {
        const b = t.bouton = t.bouton || { bg: "c3", co: "c1", bdc: "c3", r: 0, bd: 0, g: "600", m: "none", e: 0, f: "t5", o: "" };
        if (k === "rond") b.r = x.checked ? 999 : 8;
        else if (x.dataset.n) { const n = parseFloat(x.value); if (isFinite(n)) b[k] = n; }
        else b[k] = x.value;
      });
      rendu(); refait();
    };
  });
  const pv = racine.querySelector("[data-pagevierge]");
  if (pv) pv.onchange = () => { changeTheme(t => { if (pv.checked) t.page = 1; else delete t.page; }); rendu(); refait(); };
}

/* ---------- les animations toutes prêtes ---------- */
// an : ce qui est posé dans c.an ; seules ses parties (e : apparition, b : boucle, s : défilement) remplacent celles de l'objet. vide : retire tout.
const ANIMS_PRETES = [
  ["anim-entree-douce", "Arrive en douceur", { e: { t: "monte", dy: 40, dur: 0.9 } }, "monte"],
  ["anim-fondu-lent", "Fondu lent", { e: { t: "fondu", dur: 1.6 } }, "fondu"],
  ["anim-zoom", "Grandit en arrivant", { e: { t: "grandit", k: 85, dur: 1 } }, "grandit"],
  ["anim-flou", "Sort du flou", { e: { t: "flou", flou: 18, dur: 1.1 } }, "flou"],
  ["anim-gauche", "Glisse de côté", { e: { t: "versDroite", dx: -120, dur: 1 } }, "cote"],
  ["anim-rideau", "Rideau qui s'ouvre", { e: { t: "rideau", dur: 1.1 } }, "rideau"],
  ["anim-tombe", "Tombe et rebondit", { e: { t: "tombe" } }, "tombe"],
  ["anim-porte", "S'ouvre comme une porte", { e: { t: "porte" } }, "porte"],
  ["anim-tourbillon", "Tourbillon", { e: { t: "tourne", a: -90, k: 60, ease: "elastique", dur: 1.1 } }, "tourbillon"],
  ["anim-flotte", "Flotte sans fin", { b: { t: "flotte" } }, "flotte"],
  ["anim-respire", "Respire", { b: { t: "pulse", amp: 4, dur: 4 } }, "respire"],
  ["anim-coeur", "Bat comme un cœur", { b: { t: "coeur" } }, "coeur"],
  ["anim-balance", "Se balance", { b: { t: "balance", amp: 3 } }, "balance"],
  ["anim-glitch", "Glitch", { b: { t: "glitch" } }, "glitch"],
  ["anim-rotation", "Tourne lentement", { b: { t: "tourne", dur: 24 } }, "rotation"],
  ["anim-sautille", "Sautille au survol", { b: { t: "rebond", survol: true } }, "sautille"],
  ["anim-arrive-flotte", "Arrive puis flotte", { e: { t: "monte", dy: 50, dur: 1 }, b: { t: "flotte", amp: 8, del: 1 } }, "monte"],
  ["anim-parallaxe", "Traîne au défilement", { s: { py: 120 } }, "parallaxe"],
  ["anim-parallaxe-vive", "Monte vite au défilement", { s: { py: -180 } }, "parallaxe"],
  ["anim-revele", "Se révèle au défilement", { s: { k: 80, op: 0, zone: 40 } }, "grandit"],
  ["anim-tourne-defile", "Tourne au défilement", { s: { rot: 120 } }, "rotation"],
  ["anim-aucune", "Sans animation", null, ""],
];
function ciblesChoisies(quoi) {       // ce qui est choisi, ou rien (avec un mot)
  const l = (sels.length ? sels : [sel]).filter(s => s && trouve(s));
  if (!l.length) dit(`Choisir d'abord un objet sur la page : ${quoi} se pose sur lui.`, 6000);
  return l;
}
function poseAnimPrete(an) {
  const l = ciblesChoisies("l'animation"); if (!l.length) return;
  l.forEach(s => {
    const it = itemDe(s, true); if (!it) return;
    if (!an) { delete it.c.an; return; }
    const a = it.c.an = it.c.an || {};
    ["e", "b", "s"].forEach(k => { if (an[k]) a[k] = copie(an[k]); });
  });
  if (an) setTimeout(() => { if (typeof voirAnim === "function" && sel && trouve(sel)) voirAnim(); }, 30);      // on la voit tout de suite, aussi pendant l'aperçu
}

/* ---------- les survols tout prêts ---------- */
const SURVOLS_PRETS = [
  ["sv-grossit", "Grossit un peu", { sc: 1.06, duree: 250 }],
  ["sv-souleve", "Se soulève", { dy: -6, omb: { y: 14, f: 28, c: "#00000066" }, duree: 250 }],
  ["sv-penche", "Se penche", { rot: -3, sc: 1.03, duree: 250, courbe: "cubic-bezier(.34,1.56,.64,1)" }],
  ["sv-rebond", "Rebondit", { sc: 1.1, duree: 350, courbe: "cubic-bezier(.34,1.56,.64,1)" }],
  ["sv-glisse", "Glisse à droite", { dx: 8, duree: 200 }],
  ["sv-eclaire", "S'éclaire", { lum: 125, duree: 300 }],
  ["sv-assombrit", "S'assombrit", { lum: 70, duree: 300 }],
  ["sv-estompe", "S'estompe", { op: 0.65, duree: 300 }],
  ["sv-accent", "Prend l'accent", { bg: "@c3", color: "@c1", duree: 200 }],
  ["sv-inverse", "S'inverse", { bg: "@c2", color: "@c1", duree: 200 }],
  ["sv-vif", "Accent vif", { bg: "@c5", color: "#ffffff", sc: 1.03, duree: 220 }],
  ["sv-souligne", "Se souligne", { deco: "underline", duree: 150 }],
  ["sv-lent", "Grossit lentement", { sc: 1.12, duree: 900, courbe: "ease-out" }],
  ["sv-aucun", "Sans survol", null],
];
function poseSurvolPret(sv) {
  const l = ciblesChoisies("le survol"); if (!l.length) return;
  l.forEach(s => { const it = itemDe(s, true); if (!it) return; if (sv) it.c.sv = couleursPret(sv); else delete it.c.sv; });
  if (sv) setTimeout(() => { if (typeof montreSurvol === "function" && sel && trouve(sel)) { cacheSurvolVite(); montreSurvol(sel); } }, 30);      // l'objet se montre survolé
}

/* ---------- les fonds tout prêts ---------- */
// c : l'allure posée ; garde : seulement des textures, posées par-dessus le fond qui est là
const FONDS_PRETS = [
  ["fond-theme", "Dégradé du thème", { deg: { t: "", a: 135, c1: "@c4", p1: 0, c2: "@c3", p2: 100 } }],
  ["fond-halo", "Halo", { bg: "@c1", deg: { t: "rad", x: 50, y: 40, c1: "@c3", p1: 0, c2: "@c1", p2: 70 } }],
  ["fond-aurore", "Aurore", { deg: { t: "", a: 160, c1: "@c4", p1: 0, c2: "@c3", p2: 55, c3: "@c5", p3: 100 } }],
  ["fond-eventail", "Éventail", { deg: { t: "con", a: 200, x: 50, y: 50, c1: "@c3", p1: 0, c2: "@c5", p2: 50, c3: "@c3", p3: 100 } }],
  ["fond-grain-theme", "Accent doux et grain", { bg: "@c4", tex: [{ t: "grain", f: 30 }] }],
  ["fond-soleil", "Coucher de soleil", { deg: { t: "", a: 180, c1: "#ff7e5f", p1: 0, c2: "#feb47b", p2: 100 } }],
  ["fond-ocean", "Océan profond", { deg: { t: "", a: 180, c1: "#0f2027", p1: 0, c2: "#203a43", p2: 50, c3: "#2c5364", p3: 100 } }],
  ["fond-peche", "Pêche", { deg: { t: "", a: 120, c1: "#ffecd2", p1: 0, c2: "#fcb69f", p2: 100 } }],
  ["fond-menthe", "Menthe", { deg: { t: "", a: 120, c1: "#d4fc79", p1: 0, c2: "#96e6a1", p2: 100 } }],
  ["fond-lavande", "Lavande douce", { deg: { t: "", a: 160, c1: "#efeaff", p1: 0, c2: "#c7b8ff", p2: 100 } }],
  ["fond-minuit", "Minuit étoilé", { deg: { t: "rad", x: 50, y: 0, c1: "#1b1f4a", p1: 0, c2: "#05060f", p2: 80 }, tex: [{ t: "poussiere", f: 45 }] }],
  ["fond-papier", "Papier ancien", { bg: "#f1e4c8", tex: [{ t: "papier", f: 60 }, { t: "vignette", f: 35, c: "#5a3b1a" }] }],
  ["fond-pellicule", "Pellicule", { bg: "#1a1714", tex: [{ t: "argentique", f: 55 }, { t: "vignette", f: 45 }] }],
  ["fond-riso", "Risographie rose", { bg: "#ffb3c7", tex: [{ t: "trame", f: 30, tl: 5 }, { t: "grain", f: 25 }] }],
  ["fond-ecran", "Écran ancien", { bg: "#0b2b1a", tex: [{ t: "lignes", f: 25, tl: 3 }, { t: "vignette", f: 40 }] }],
  ["fond-toile", "Toile", { bg: "#e9e2d3", tex: [{ t: "fibres", f: 45, sens: "x" }] }],
  ["fond-plus-grain", "Grain par-dessus", { tex: [{ t: "grain", f: 35 }] }, true],
  ["fond-plus-film", "Grain de film par-dessus", { tex: [{ t: "argentique", f: 45 }, { t: "poussiere", f: 40, q: 25, ray: 20 }] }, true],
  ["fond-plus-vignette", "Bords assombris", { tex: [{ t: "vignette", f: 45 }] }, true],
];
const CLES_FOND = ["bg", "deg", "bgi", "bgs", "bgsv", "bgx", "bgy", "bgz", "bgn", "bgr", "bga", "voile", "tex"];
function ciblesFond() {               // ce qui est choisi ; sinon la section qu'on regarde
  const l = (sels.length ? sels : [sel]).filter(s => s && trouve(s));
  if (l.length) return l;
  let S = section();
  if (S && (S === doc.body || S.id === "mep-page")) S = [...doc.querySelectorAll("#mep-page > mep-s")].filter(x => x.offsetHeight && x.getBoundingClientRect().top < win.innerHeight).pop() || null;      // page composée ici : le vide sous la dernière section, c'est encore elle
  const s = S && S !== doc.body && S.id !== "mep-page" ? selecteur(S) : null;
  if (!s) dit("Ajouter d'abord une section : le fond s'y pose.", 6000);
  return s ? [s] : [];
}
function poseFondPret(c, garde) {
  ciblesFond().forEach(s => {
    const it = itemDe(s, true); if (!it) return;
    const x = couleursPret(c);
    if (garde) { it.c.tex = (x.tex || []).concat(Array.isArray(it.c.tex) ? it.c.tex.filter(t => !x.tex.some(y => y.t === t.t)) : []); return; }
    CLES_FOND.forEach(k => delete it.c[k]);
    Object.assign(it.c, x);
  });
}
function styleFondPret(c) {           // le petit dessin d'un fond (dans le catalogue)
  const x = couleursPret(c, true), base = x.deg ? degrade(x.deg) : "", fond = x.bg || (x.deg ? "" : "#2a1d55");
  const l = x.tex ? couchesTextures({ tex: x.tex }) : [], im = l.map(k => k.i).concat(base ? [base] : []);
  return `background-color:${fond || "transparent"};` + (im.length ? `background-image:${im.join(",")};background-size:${l.map(k => k.s).concat(base ? ["auto"] : []).join(",")};background-position:${l.map(k => k.p).concat(base ? ["0 0"] : []).join(",")};background-repeat:${l.map(k => k.r).concat(base ? ["no-repeat"] : []).join(",")};background-blend-mode:${l.map(k => k.m).concat(base ? ["normal"] : []).join(",")}` : "");
}

/* ---------- les séparateurs composés ---------- */
const SEPS_COMPOSES = [
  ["sep-vagues-brume", "Vagues en brume", "vague", { couleur: "@c3", couches: 3, ecart: 15, n: 2 }],
  ["sep-montagnes", "Montagnes au loin", "montagnes", { couleur: "@c4", couches: 4, ecart: 14, n: 5 }],
  ["sep-angle-degrade", "Biais en dégradé", "angle", { couleur: "@c3" }, { deg: { t: "", a: 90, c1: "@c3", p1: 0, c2: "@c5", p2: 100 } }],
  ["sep-nuages", "Nuages", "nuages", { couleur: "#ffffff", couches: 2, ecart: 18, n: 6 }],
  ["sep-dents-fines", "Dents fines", "dents", { couleur: "@c3", n: 36 }],
  ["sep-courbe-grain", "Courbe granuleuse", "courbe", { couleur: "@c3" }, { tex: [{ t: "grain", f: 40 }] }],
  ["sep-escalier", "Escalier double", "escalier", { couleur: "@c3", n: 8, couches: 2, ecart: 20 }],
  ["sep-fleche", "Flèche au centre", "fleche", { couleur: "@c3", large: 8 }],
  ["sep-pente-glisse", "Pentes qui glissent", "pente", { couleur: "@c3", couches: 3, ecart: 14, decal: 12 }],
  ["sep-main-papier", "Déchirure de papier", "main", { couleur: "#f1e4c8", n: 14 }, { tex: [{ t: "papier", f: 55 }] }],
  ["sep-creneaux", "Créneaux", "creneaux", { couleur: "@c5", n: 14 }],
  ["sep-arrondi-double", "Arrondi en deux tons", "arrondi", { couleur: "@c3", couches: 2, ecart: 25, leger: 1 }],
];
const miniSep = (forme, data) => `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" width="74" height="30" style="border-bottom:1.5px solid #9781ff">${traceSeparateur(Object.assign({ forme, bord: "b" }, couleursPret(data, true)))}</svg>`;

/* ---------- les petits dessins des animations et des survols ---------- */
const CSS_MINIS_AMB = `.amb-mini{display:flex;align-items:center;gap:4px;width:64px;height:30px;padding:0 5px;box-sizing:border-box;border-radius:4px;box-shadow:0 0 0 1px #ffffff26;overflow:hidden}
.amb-mini>b{font-size:15px;line-height:1;flex:none}.amb-mini .amb-bt{display:block;width:16px;height:9px;flex:none;box-sizing:border-box}
.amb-mini .amb-pts{display:flex;flex-direction:column;gap:2px;margin-left:auto}.amb-mini .amb-pts i{display:block;width:7px;height:5px;border-radius:2px}
.pret-mini{display:flex;align-items:center;justify-content:center;width:74px;height:32px;border-radius:4px;box-shadow:inset 0 0 0 1px #ffffff1f;overflow:hidden}
.pret-mini>b{display:block;width:18px;height:14px;border-radius:3px;background:#9781ff}
.fond-mini{display:block;width:74px;height:32px;border-radius:4px;box-shadow:0 0 0 1px #ffffff26}
.sv-mini{display:flex;align-items:center;justify-content:center;width:74px;height:32px}.sv-mini>b{display:block;padding:3px 9px;border-radius:3px;background:#9781ff;color:#0b0a10;font:600 10px/1.2 system-ui,sans-serif;transition:all .25s}
@keyframes pm-monte{0%,15%{opacity:0;translate:0 10px}55%,100%{opacity:1;translate:0 0}}@keyframes pm-fondu{0%,10%{opacity:0}70%,100%{opacity:1}}
@keyframes pm-grandit{0%,10%{opacity:0;scale:.5}60%,100%{opacity:1;scale:1}}@keyframes pm-flou{0%,10%{opacity:0;filter:blur(5px)}60%,100%{opacity:1;filter:none}}
@keyframes pm-cote{0%,10%{opacity:0;translate:-22px 0}60%,100%{opacity:1;translate:0 0}}@keyframes pm-rideau{0%,10%{clip-path:inset(0 100% 0 0)}60%,100%{clip-path:inset(0 0 0 0)}}
@keyframes pm-tombe{0%{translate:0 -24px}40%{translate:0 0}55%{translate:0 -6px}70%,100%{translate:0 0}}@keyframes pm-porte{0%,10%{transform:perspective(60px) rotateY(-80deg)}60%,100%{transform:none}}
@keyframes pm-tourbillon{0%,10%{opacity:0;rotate:-90deg;scale:.5}60%,100%{opacity:1;rotate:0deg;scale:1}}@keyframes pm-flotte{0%,100%{translate:0 3px}50%{translate:0 -4px}}
@keyframes pm-respire{0%,100%{scale:1}50%{scale:1.15}}@keyframes pm-coeur{0%,28%,70%,100%{scale:1}14%{scale:1.25}42%{scale:1.15}}
@keyframes pm-balance{0%,100%{rotate:0deg}25%{rotate:12deg}75%{rotate:-12deg}}@keyframes pm-glitch{0%,10%,100%{translate:0 0}3%{translate:-3px 1px}6%{translate:3px -1px}}
@keyframes pm-rotation{to{rotate:360deg}}@keyframes pm-sautille{0%,60%,100%{translate:0 0}20%{translate:0 -7px}40%{translate:0 -2px}}
@keyframes pm-parallaxe{0%,100%{translate:0 9px}50%{translate:0 -9px}}
@media (prefers-reduced-motion:reduce){.pret-mini>b{animation:none!important}}`;
const DUREES_MINI = { rotation: "6s linear", glitch: "2.4s linear", coeur: "1.4s", balance: "2s", flotte: "2.4s ease-in-out", respire: "2.4s ease-in-out", parallaxe: "3s ease-in-out", sautille: "1.4s" };
const miniAnim = n => n ? `<span class="pret-mini"><b style="animation:pm-${n} ${DUREES_MINI[n] || "2.2s ease-out"} infinite"></b></span>` : `<span class="pret-mini"><b style="opacity:.35"></b></span>`;
function cssSurvolMini(id, sv) {      // le petit bouton change quand la souris passe sur la case
  if (!sv) return "";
  const x = couleursPret(sv, true), t = [];
  if (x.sc || x.dx || x.dy || x.rot) t.push(`transform:translate(${x.dx || 0}px,${x.dy || 0}px) rotate(${x.rot || 0}deg) scale(${x.sc || 1})`);
  if (x.bg) t.push(`background:${x.bg}`); if (x.color) t.push(`color:${x.color}`); if (x.op != null) t.push(`opacity:${x.op}`);
  if (x.lum) t.push(`filter:brightness(${x.lum}%)`); if (x.deco) t.push(`text-decoration:${x.deco}`); if (x.omb) t.push(`box-shadow:0 ${x.omb.y / 2}px ${x.omb.f / 2}px ${x.omb.c}`);
  return `[data-n="mod:${id}"]:hover .sv-mini>b{${t.join(";")};transition-duration:${x.duree || 250}ms${x.courbe ? `;transition-timing-function:${x.courbe}` : ""}}`;
}

/* ---------- l'inscription au catalogue ---------- */
(() => {
  const st = document.createElement("style"); st.id = "css-modeles-ambiances";
  st.textContent = CSS_MINIS_AMB + SURVOLS_PRETS.map(x => cssSurvolMini(x[0], x[2])).join("");
  document.head.appendChild(st);
  if (typeof Polices !== "undefined") Polices.charge().then(() => AMBIANCES.forEach(A => [A.T.n, A.X.n].forEach(n => Polices.dans(document, n)))).catch(() => {});      // les minis des ambiances sont écrits avec leurs polices
  ajouteModeles("Ambiances", AMBIANCES.map(A => ({ id: A.id, nom: A.nom, mots: "ambiance theme couleurs polices look style " + A.mots, mini: miniAmbiance(A), fait: () => ({ sorte: "geste", fais: () => poseAmbiance(A) }) }))
    .concat([{ id: "amb-boutons-page", nom: "Boutons de la page au style du site", mots: "ambiance boutons style theme uniformiser",
      mini: `<span class="sv-mini"><b>Bouton</b></span>`, fait: () => ({ sorte: "geste", fais: () => { const n = boutonsDuSite(); dit(n ? `${n} bouton${n > 1 ? "s" : ""} de la page suivent le style de bouton du site.` : "Cette page n'a pas encore de bouton ajouté."); } }) }]));
  ajouteModeles("Boutons et liens", [{ id: "bout-du-site", nom: "Bouton du site", mots: "bouton theme ambiance style du site",
    mini: `<span class="sv-mini"><b style="border-radius:999px">Bouton</b></span>`, fait: () => ({ sorte: "objet", type: "bouton", data: { html: "Nouveau bouton", href: "#" }, w: 220, h: 54, nom: "Bouton du site", c: { sb: 1 } }) }]);
  ajouteModeles("Animations", ANIMS_PRETES.map(x => ({ id: x[0], nom: x[1], mots: "animation mouvement apparition boucle defilement " + x[3], mini: miniAnim(x[3]), fait: () => ({ sorte: "geste", fais: () => poseAnimPrete(x[2]) }) })));
  ajouteModeles("Survols", SURVOLS_PRETS.map(x => ({ id: x[0], nom: x[1], mots: "survol souris hover effet", mini: `<span class="sv-mini"><b>Survol</b></span>`, fait: () => ({ sorte: "geste", fais: () => poseSurvolPret(x[2]) }) })));
  ajouteModeles("Fonds", FONDS_PRETS.map(x => ({ id: x[0], nom: x[1], mots: "fond degrade texture arriere-plan " + (x[3] ? "par-dessus" : ""), mini: `<i class="fond-mini" style="${esc(styleFondPret(x[2]))}"></i>`, fait: () => ({ sorte: "geste", fais: () => poseFondPret(x[2], x[3]) }) })));
  ajouteModeles("Séparateurs", SEPS_COMPOSES.map(x => ({ id: x[0], nom: x[1], mots: "separateur compose bord section " + x[2], mini: miniSep(x[2], x[3]), fait: () => ({ sorte: "geste", fais: () => ajouteSeparateur(x[2], { data: couleursPret(x[3]), c: couleursPret(x[4] || {}) }) }) })));
})();
