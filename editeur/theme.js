/* Origami Atelier : le thème du site. Des couleurs et des styles de texte communs à toutes les pages d'une version.
   Il est rangé dans la fiche du site : pages["<version>/*"].page.theme = { couleurs: [{ id, nom, v }], textes: [{ id, nom, font, fs, fst, fsm,
   gras, ital, maj, ls, lsm, lh, color }], css }. « css » en est la traduction, que mep.py pose telle quelle dans chaque page de la version :
   rien que des variables (--mep-c1 ; --mep-t1-f, -s, -g, -i, -m, -e, -l, -c pour la police, la taille, la graisse, l'italique, la casse,
   l'écart entre les lettres, l'interligne et la couleur d'un style).
   Un objet qui prend une couleur du thème note « var(--mep-c3,#9781ff) » (la couleur du moment en secours) ; un texte qui prend un style
   note c.st = "t1" (voir declCommun dans moteur.js). fst, la taille sur tablette, et lsm, l'écart entre les lettres sur
   téléphone, sont facultatifs : sans eux, c'est comme sur l'ordinateur. Changer le thème ne retouche donc aucune page : les variables changent, tout suit. */
"use strict";
const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
const LIEE = /^(?:color-mix\(in srgb,)?var\(--mep-(c\d+),(#[0-9a-f]{6})\)(?: (\d+(?:\.\d+)?)%,transparent\))?$/i;
const GRAISSES_TEXTE = [["100", "Ultra-fin"], ["200", "Très fin"], ["300", "Fin"], ["400", "Normal"], ["500", "Moyen"], ["600", "Demi-gras"], ["700", "Gras"], ["800", "Très gras"], ["900", "Noir"]];
const CASSES = [["none", "Telle qu'écrite"], ["uppercase", "Tout en majuscules"], ["lowercase", "Tout en minuscules"], ["capitalize", "Initiales en majuscules"]];
const POLICES_SURES = [["Georgia,serif", "Georgia"], ["'Times New Roman',serif", "Times"], ["'Helvetica Neue',Arial,sans-serif", "Helvetica"], ["'Courier New',monospace", "Courier"], ["Impact,sans-serif", "Impact"]];

/* ---------- les couleurs liées au thème ---------- */
function couleurLiee(v) {             // « var(--mep-c3,#9781ff) », ou la même en partie transparente : { id, hex, a }
  const m = LIEE.exec(v || "");
  return m ? { id: m[1], hex: m[2].toLowerCase(), a: m[3] == null ? null : +m[3] } : null;
}
const ecritLiee = (id, hex, a) => a == null || a >= 100 ? `var(--mep-${id},${hex})` : `color-mix(in srgb,var(--mep-${id},${hex}) ${Math.max(0, Math.round(a))}%,transparent)`;
function hexCouleur(v) {              // la couleur à montrer dans une case : celle que le thème donne aujourd'hui à une couleur liée
  const l = couleurLiee(v);
  if (l) { const c = themeCourant().couleurs.find(x => x.id === l.id); return (c ? c.v : l.hex).slice(0, 7); }
  return /^#[0-9a-f]{6}/i.test(v || "") ? v.slice(0, 7) : null;
}
function alphaCouleur(v) {            // son opacité en %, ou "" si elle est pleine
  const l = couleurLiee(v);
  if (l) return l.a == null ? "" : l.a;
  return /^#[0-9a-f]{8}$/i.test(v || "") ? Math.round(parseInt(v.slice(7), 16) / 2.55) : "";
}
function avecAlpha(v, a) {            // la même couleur avec une autre opacité (a en %, 100 : pleine) ; rien si ce n'est pas une couleur connue
  const l = couleurLiee(v);
  if (l) return ecritLiee(l.id, l.hex, a);
  if (!/^#[0-9a-f]{6}/i.test(v || "")) return null;
  return v.slice(0, 7) + (a < 100 ? Math.round(a * 2.55).toString(16).padStart(2, "0") : "");
}

/* ---------- le thème : celui du site, ou celui que l'appli propose tant qu'il n'y en a pas ---------- */
const themeSite = () => { const t = ((store.pages[clePartout()] || {}).page || {}).theme; return t && Array.isArray(t.couleurs) && Array.isArray(t.textes) ? t : null; };
const hexRgb = v => { const m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/.exec(v || ""); return m && m[4] !== "0" ? "#" + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, "0")).join("") : null; };
const sainePolice = f => String(f || "").replace(/[^\w\s\-"',.]/g, "").trim();
let themePropose = null;
function themeDefaut() {              // d'après la page ouverte : son fond, la couleur et les polices de ses textes
  const cs = doc && doc.body ? win.getComputedStyle(doc.body) : null, fond = (cs && (hexRgb(cs.backgroundColor) || hexRgb(win.getComputedStyle(doc.documentElement).backgroundColor))) || "#0b0a10", texte = (cs && hexRgb(cs.color)) || "#ffffff";
  const titres = sainePolice(doc && policeDe("h1,h2")) || '"Bodoni Moda",serif', textes = sainePolice(doc && policeDe("main p,p")) || (cs && sainePolice(cs.fontFamily)) || "Barlow,sans-serif";
  const lie = `var(--mep-c2,${texte})`;
  const st = (id, nom, font, fs, fsm, gras, lh) => ({ id, nom, font, fs, fsm, gras, ital: "normal", maj: "none", ls: 0, lh, color: lie });
  return {
    couleurs: [{ id: "c1", nom: "Fond", v: fond }, { id: "c2", nom: "Texte", v: texte }, { id: "c3", nom: "Lavande", v: "#9781ff" }, { id: "c4", nom: "Violet", v: "#281467" }, { id: "c5", nom: "Rose vif", v: "#ed11ff" }],
    textes: [st("t1", "Titre 1", titres, 76, 40, "700", 1.08), st("t2", "Titre 2", titres, 44, 30, "700", 1.15), st("t3", "Titre 3", titres, 27, 21, "700", 1.3),
      st("t4", "Chapô", textes, 22, 17, "400", 1.45), st("t5", "Paragraphe", textes, 18, 16, "400", 1.6)],
  };
}
function themeCourant() {             // celui du site ; sinon celui que l'appli propose pour cette version (il ne devient celui du site qu'au premier usage)
  const t = themeSite(); if (t) return t;
  if (!themePropose || themePropose.pour !== version || (!themePropose.vu && doc)) themePropose = { pour: version, vu: !!doc, t: themeDefaut() };
  return themePropose.t;
}
function cssTheme(t) {                // la traduction du thème : des variables, et la taille des textes sur tablette et sur téléphone (mep.py, THEME, n'accepte que cette forme)
  if (!t) return "";
  const coul = v => HEX.test(v || "") || couleurLiee(v) ? v : "currentColor", grand = [], moyen = [], petit = [];
  (t.couleurs || []).forEach(c => { if (/^c\d+$/.test(c.id) && HEX.test(c.v || "")) grand.push(`--mep-${c.id}:${c.v}`); });
  (t.textes || []).forEach(s => {
    if (!/^t\d+$/.test(s.id)) return;
    const p = `--mep-${s.id}-`;
    grand.push(`${p}f:${sainePolice(s.font) || "inherit"}`, `${p}s:${+s.fs || 18}px`, `${p}g:${/^[1-9]00$/.test(s.gras) ? s.gras : 400}`, `${p}i:${s.ital === "italic" ? "italic" : "normal"}`,
      `${p}m:${CASSES.some(x => x[0] === s.maj) ? s.maj : "none"}`, `${p}e:${+s.ls || 0}px`, `${p}l:${+s.lh || 1.4}`, `${p}c:${coul(s.color)}`);
    if (+s.fst > 0) moyen.push(`${p}s:${+s.fst}px`);
    petit.push(`${p}s:${+s.fsm || +s.fs || 16}px`);
    if (s.lsm != null && s.lsm !== "") petit.push(`${p}e:${+s.lsm || 0}px`);
  });
  grand.push(...Teintes.vars(t));      // les couleurs et les polices du site lui-même (teintes.js)
  grand.push(...varsBoutonPage(t, coul));      // le style de bouton du site et l'allure des pages vierges (modeles-ambiances.js)
  return `:root{${grand.join(";")}}` + (moyen.length ? `@media ${TAB_ICI}{:root{${moyen.join(";")}}}` : "") + (petit.length ? `@media (max-width:760px){:root{${petit.join(";")}}}` : "");
}
function poseTheme() {                // le thème arrive dans la page ouverte (sur le site, c'est mep.py qui pose la même feuille)
  if (!doc) return;
  const t = themeSite(), css = t ? cssTheme(t) : "";
  let st = doc.querySelector("style[data-mep-theme]");
  if (!css) { if (st) st.remove(); return; }
  if (!st) { st = doc.createElement("style"); st.setAttribute("data-mep-theme", ""); doc.head.appendChild(st); }
  ecritFeuille(st, css);
}
function fixeTheme() {                // le thème proposé devient celui du site (premier usage d'une couleur ou d'un style, premier réglage)
  const k = clePartout(), p = ficheDe(k, true);
  if (!themeSite()) { p.theme = JSON.parse(JSON.stringify(themeCourant())); p.theme.css = cssTheme(p.theme); marque(k); poseTheme(); }
  return p.theme;
}
function changeTheme(fn) {            // un réglage du thème : tout ce qui s'en sert suit, sur la page ouverte tout de suite, sur les autres à l'enregistrement
  const t = fixeTheme(); fn(t);
  t.textes.forEach(s => { const l = couleurLiee(s.color), c = l && t.couleurs.find(x => x.id === l.id); if (c) s.color = ecritLiee(l.id, c.v.slice(0, 7), l.a); });      // la couleur de secours d'un style : celle du moment
  t.css = cssTheme(t); marque(clePartout()); poseTheme(); Degrades.themeChange();
}
function idNeuf(t, lettre) {         // un numéro jamais repris : un objet d'une page (ou d'un « Annuler ») peut encore porter celui d'une couleur ou d'un style supprimé
  const n = Math.max(+(t.n || {})[lettre] || 0, ...(lettre === "c" ? t.couleurs : t.textes).map(x => +String(x.id).slice(1) || 0)) + 1;
  (t.n = t.n || {})[lettre] = n;
  return lettre + n;
}
/* Une couleur ou un style retiré du thème alors qu'il sert encore n'est plus proposé, mais ses variables restent dans la feuille : ce qui
   s'en sert, sur n'importe quelle page, garde exactement son allure, et la fenêtre « Thème » propose de le remettre. Il s'en va pour de
   bon quand plus rien ne s'en sert. */
const couleursTheme = () => themeCourant().couleurs.filter(c => !c.retire);
const stylesTheme = () => themeCourant().textes.filter(s => !s.retire);
function sertTheme(id) {              // cette couleur ou ce style sert-il encore : dans une page de cette version (enregistrée ou en brouillon), ou dans un style du thème ?
  const re = id[0] === "c" ? new RegExp("var\\(--mep-" + id + ",") : new RegExp('"st":"' + id + '"');
  if (id[0] === "c" && themeCourant().textes.some(s => (couleurLiee(s.color) || {}).id === id)) return true;
  return Object.keys(store.pages).some(k => k.startsWith(version + "/") && re.test(JSON.stringify([store.pages[k].el, store.pages[k].aj, store.pages[k].sec])));
}
function oublieTheme(t, x) {          // supprime pour de bon une couleur ou un style du thème t ; son numéro ne sera pas redonné
  const l = x.id[0] === "c" ? t.couleurs : t.textes;
  (t.n = t.n || {})[x.id[0]] = Math.max(+t.n[x.id[0]] || 0, +x.id.slice(1) || 0);
  l.splice(l.indexOf(x), 1);
}
function purgeTheme() {               // ce qui a été retiré du thème et ne sert plus nulle part s'en va pour de bon (les styles d'abord : ils tiennent des couleurs)
  const t = themeSite(); if (!t) return;
  const n = t.couleurs.length + t.textes.length;
  t.textes.filter(x => x.retire && !sertTheme(x.id)).forEach(x => oublieTheme(t, x));
  t.couleurs.filter(x => x.retire && !sertTheme(x.id)).forEach(x => oublieTheme(t, x));
  if (t.couleurs.length + t.textes.length !== n) changeTheme(() => {});
}

/* ---------- ce qu'on ajoute suit le thème ---------- */
/* Quand le site a un thème, la lavande, le violet et le rose des objets tout prêts deviennent ses couleurs 3, 4 et 5 (si elles y sont encore)
   et suivront ses changements. Le blanc et le noir dépendent de ce qu'il y a dessous (un texte sur une bande de couleur) : ils restent
   tels quels, sauf pour les textes qui portent un style du thème. */
const ACCENTS = { "#9781ff": "c3", "#281467": "c4", "#ed11ff": "c5" };
function accentsTheme(o) {            // dans les réglages d'un nouvel objet (o, modifié sur place)
  if (!o || typeof o !== "object" || !themeSite()) return o;
  const c = couleursTheme();
  for (const k in o) {
    const v = o[k];
    if (v && typeof v === "object") accentsTheme(v);
    else if (typeof v === "string" && HEX.test(v)) {
      const id = ACCENTS[v.slice(0, 7).toLowerCase()], x = id && c.find(y => y.id === id);
      if (x) o[k] = ecritLiee(id, x.v.slice(0, 7), v.length > 7 ? Math.round(parseInt(v.slice(7), 16) / 2.55) : null);
    }
  }
  return o;
}
function texteDuTheme(id) {           // un nouveau texte qui porte un style du thème (catalogue « Ajouter »)
  const s = stylesTheme().find(x => x.id === id); if (!s || !doc) return;
  fixeTheme();
  const fs = +s.fs || 18, titre = fs >= 26;
  ajoute("texte", { html: titre ? esc(s.nom || "Titre") : "Nouveau texte. Double-clic pour l'écrire." }, fs >= 60 ? 760 : titre ? 560 : 420, Math.round(fs * (+s.lh || 1.3) * (titre ? 1 : 2)), { nom: s.nom || "Texte", c: { st: id } });
}
function peintTextesTheme() {         // dans le catalogue « Ajouter » : un texte tout prêt par style du thème
  const s = voletAjouter.querySelector("[data-textes-theme]"); if (!s) return;
  const st = stylesTheme(), mots = x => ("texte textes du theme style " + (x.nom || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  s.dataset.fam = "Textes du thème"; s.classList.toggle("plie", !familleOuverte("Textes du thème"));      // une famille dépliante du catalogue, comme les autres (calques.js)
  s.innerHTML = `<h2 title="Déplier ou replier cette famille">Textes du thème</h2><div class="cat">${st.map(x => `<button data-n="st:${x.id}" data-mots="${esc(mots(x))}" title="Ajouter un texte dans le style « ${esc(x.nom || x.id)} » du thème : il suivra ses changements"><b class="pt" style="font-family:${esc(sainePolice(x.font))};font-weight:${esc(x.gras)};font-style:${esc(x.ital)};text-transform:${esc(x.maj)};font-size:${Math.max(10, Math.min(20, Math.round(10 + 5.2 * Math.log2((+x.fs || 18) / 16))))}px">${esc(x.nom || x.id)}</b><span>${+x.fs || 18} px</span></button>`).join("")}</div>`;
  s.hidden = !st.length;
  s.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { if (!doc) return; if (mode !== "edit") { dit("Repasser sur « Éditer » pour ajouter un objet"); return; } texteDuTheme(b.dataset.n.slice(3)); });
  const c = $("#cherche"); if (c && c.value) c.dispatchEvent(new Event("input"));
}
function policesAppli() {             // les polices de la page arrivent aussi dans l'appli : les aperçus (fenêtre « Thème », catalogue) sont écrits avec
  if (!doc) return;
  doc.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"],link[rel="stylesheet"][href*="/polices/"]:not([data-mep-police])').forEach(l => {
    if ([].some.call(document.querySelectorAll("link[data-police-page]"), x => x.href === l.href)) return;
    const n = document.createElement("link"); n.rel = "stylesheet"; n.href = l.href; n.setAttribute("data-police-page", ""); document.head.appendChild(n);
  });
}

/* ---------- un style de texte donné à l'objet choisi ---------- */
const styleDe = s => ((P.el[s] || {}).c || {}).st || "";
function appliqueStyle(id) {          // le style remplace les réglages faits à la main qu'il couvre ; on peut ensuite en retoucher un à part
  const cibles = (sels.length ? sels : [sel]).filter(Boolean); if (!cibles.length) return;
  if (id) fixeTheme();
  cibles.forEach(s => {
    const it = P.el[s] = P.el[s] || {}; it.c = it.c || {};
    if (!id) { delete it.c.st; return; }
    it.c.st = id;
    ["font", "gras", "ital", "maj", "ls", "color"].forEach(k => delete it.c[k]);
    chaqueGeo(it, g => { delete g.fs; delete g.lh; });
  });
  rendu(); valide(); peint();
}

/* ---------- la fenêtre « Thème » ---------- */
const policesPage = () => doc ? [...new Set([...doc.fonts].map(f => f.family.replace(/["']/g, "")))].sort() : [];
function fenetreTheme(ouvert) {
  finTexte(); if (doc) range();
  if (!dlg.hasAttribute("open")) Fil.muet(purgeTheme);
  const tous = themeCourant(), partis = tous.couleurs.filter(c => c.retire).concat(tous.textes.filter(x => x.retire));
  const du = !!themeSite(), v = versionOuverte(), pol = policesPage(), couleurs = couleursTheme(), textes = stylesTheme();
  const optsPolice = s => { const l = pol.map(p => [`"${p}"`, p]).concat(POLICES_SURES); if (s.font && !l.some(x => x[0] === s.font)) l.unshift([s.font, s.font.replace(/["']/g, "").split(",")[0]]); return l.map(x => `<option value="${esc(x[0])}"${x[0] === s.font ? " selected" : ""}>${esc(x[1])}</option>`).join(""); };
  const optsCouleur = s => { const l = couleurLiee(s.color); return couleurs.map(c => `<option value="${c.id}"${l && l.id === c.id ? " selected" : ""}>${esc(c.nom || c.id)}</option>`).join("") + `<option value=""${l && couleurs.some(c => c.id === l.id) ? "" : " selected"}>Une autre couleur…</option>`; };
  const ligne = (label, corps) => `<div class="rang"><label>${label}</label><div class="duo">${corps}</div></div>`;
  dlg.innerHTML = `<h3>Thème · ${esc(v.titre || version)}</h3>
    <p class="petit">${du ? "Les couleurs et les styles de texte du site. En changer un ici le change partout où il sert, sur toutes les pages." : "Ce site n'a pas encore de thème : voici celui que l'appli propose, d'après cette page. Il devient celui du site au premier réglage fait ici, ou dès qu'une de ses couleurs ou un de ses styles sert dans une page."}</p>
    <h3>Couleurs</h3>
    <div class="theme-couleurs">${couleurs.map(c => `<div class="tc" data-id="${c.id}"><input type="color" value="${c.v.slice(0, 7)}" title="Changer cette couleur partout où elle sert"><input type="text" value="${esc(c.nom || "")}" placeholder="Nom" title="Le nom de la couleur"><button data-sansc title="Retirer cette couleur du thème : ce qui s'en sert garde sa couleur">✕</button></div>`).join("")}</div>
    <div class="outils"><button data-plusc>＋ Couleur</button></div>
    <p class="petit">Dans le volet de droite, elles viennent en tête des pastilles de chaque couleur, cerclées de blanc.</p>
    ${htmlFondTheme()}${Teintes.html()}
    <h3>Styles de texte</h3>
    <div class="theme-textes">${textes.map(s => `<details class="ts" data-id="${s.id}"${ouvert === s.id ? " open" : ""}><summary><span class="apercu" style="font-family:${esc(sainePolice(s.font))};font-weight:${esc(s.gras)};font-style:${esc(s.ital)};text-transform:${esc(s.maj)};letter-spacing:${+s.ls || 0}px;color:${esc(hexCouleur(s.color) || "#ffffff")}">${esc(s.nom || s.id)}</span><small>${+s.fs} px · ${+s.fst ? +s.fst + " px sur tablette · " : ""}${+s.fsm} px sur téléphone</small></summary>
      ${ligne("Nom", `<input type="text" data-s="nom" value="${esc(s.nom || "")}">`)}
      ${ligne("Police", `<select data-s="font">${optsPolice(s)}</select><button data-polices title="Toutes les polices, chacune écrite avec ses lettres">Toutes…</button>`)}
      ${ligne("Taille", `<input type="number" data-s="fs" data-n="1" min="6" max="300" value="${+s.fs}" title="Sur ordinateur"><span class="u">px</span><input type="number" data-s="fst" data-n="1" min="6" max="300" value="${+s.fst || ""}" placeholder="${+s.fs}" title="Sur tablette. Vide : comme sur ordinateur"><span class="u">px tab.</span><input type="number" data-s="fsm" data-n="1" min="6" max="200" value="${+s.fsm}" title="Sur téléphone"><span class="u">px tél.</span>`)}
      ${ligne("Graisse", `<select data-s="gras">${GRAISSES_TEXTE.map(x => `<option value="${x[0]}"${x[0] === String(s.gras) ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
      ${ligne("Italique", `<select data-s="ital"><option value="normal">Droit</option><option value="italic"${s.ital === "italic" ? " selected" : ""}>Italique</option></select>`)}
      ${ligne("Casse", `<select data-s="maj">${CASSES.map(x => `<option value="${x[0]}"${x[0] === s.maj ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
      ${ligne("Interligne", `<input type="number" data-s="lh" data-n="1" min="0.7" max="3" step="0.05" value="${+s.lh}">`)}
      ${ligne("Entre les lettres", `<input type="number" data-s="ls" data-n="1" min="-20" max="40" step="0.1" value="${+s.ls || 0}" title="Sur ordinateur"><span class="u">px</span><input type="number" data-s="lsm" data-n="1" min="-20" max="40" step="0.1" value="${s.lsm == null ? "" : +s.lsm}" placeholder="${+s.ls || 0}" title="Sur téléphone. Vide : comme sur ordinateur"><span class="u">px tél.</span>`)}
      ${ligne("Couleur", `<select data-s="lien">${optsCouleur(s)}</select>${couleurLiee(s.color) && couleurs.some(c => c.id === couleurLiee(s.color).id) ? "" : `<input type="color" data-s="color" value="${hexCouleur(s.color) || "#ffffff"}">`}`)}
      <div class="outils"><button data-sanss title="Retirer ce style du thème : les textes qui le portent gardent leur allure">Retirer ce style</button></div></details>`).join("")}</div>
    <div class="outils"><button data-pluss>＋ Style de texte</button></div>
    <p class="petit">Pour donner un style à un texte : le choisir dans la page, puis « Style du site » dans le volet de droite. Le volet « Ajouter » propose aussi un texte tout prêt par style.</p>
    ${htmlBoutonTheme(couleurs, textes)}
    <p class="petit">Des ambiances toutes prêtes (couleurs, polices et boutons assortis, en un clic) sont dans le volet « Ajouter », famille « Ambiances ». Tout ce qui se règle ici s'annule avec ⌘Z.</p>
    ${partis.length ? `<h3>Retirés, mais encore utilisés</h3><p class="petit">Des objets du site s'en servent encore et gardent leur allure. Ils disparaîtront d'ici quand plus rien ne s'en servira.</p>
    <div class="fil">${partis.map(x => `<button data-remet="${x.id}" title="Remettre dans le thème">${x.v ? `<i class="pastille" style="background:${esc(x.v.slice(0, 7))}"></i>` : ""}${esc(x.nom || x.id)} · remettre</button>`).join("")}</div>` : ""}
    <div class="pied"><button data-x class="fort">Fermer</button></div>`;
  $("[data-x]", dlg).onclick = () => { fermeDlg(); peint(); };
  const refait = ouvre => { rendu(); fenetreTheme(ouvre); peint(); peintTextesTheme(); };
  const retire = (liste, id) => changeTheme(th => { const x = de(th[liste], id); if (sertTheme(id)) x.retire = 1; else oublieTheme(th, x); });
  dlg.querySelectorAll("[data-remet]").forEach(b => b.onclick = () => { const id = b.dataset.remet; changeTheme(th => { delete de(id[0] === "c" ? th.couleurs : th.textes, id).retire; }); refait(); });
  const de = (liste, id) => liste.find(x => x.id === id);
  dlg.querySelectorAll(".tc").forEach(r => {
    const id = r.dataset.id, [c, n] = r.querySelectorAll("input");
    const teint = fini => Fil.tient("theme-" + id, () => changeTheme(th => { de(th.couleurs, id).v = c.value; }), fini);      // la page suit pendant qu'on choisit ; une seule action pour « Annuler »
    c.oninput = () => teint(false); c.onchange = () => { teint(true); refait(); };
    n.onchange = () => { changeTheme(th => { de(th.couleurs, id).nom = n.value.trim().slice(0, 40); }); refait(); };
    $("[data-sansc]", r).onclick = () => { retire("couleurs", id); refait(); };
  });
  brancheFondTheme(dlg);              // le fond de toutes les pages (portee.js)
  dlg.querySelectorAll("[data-teintes]").forEach(b => b.onclick = () => { fermeDlg(); peint(); Teintes.ouvre(); });
  $("[data-plusc]", dlg).onclick = () => { changeTheme(th => { th.couleurs.push({ id: idNeuf(th, "c"), nom: "Couleur " + (th.couleurs.filter(x => !x.retire).length + 1), v: "#9781ff" }); }); refait(); };
  dlg.querySelectorAll(".ts").forEach(d => {
    const id = d.dataset.id;
    $("[data-polices]", d).onclick = () => { fermeDlg(); peint(); fenetrePolices({ style: id }); };
    d.querySelectorAll("[data-s]").forEach(x => {
      const k = x.dataset.s;
      const pose = () => changeTheme(th => {
        const s = de(th.textes, id);
        if (k === "lien") { const c = de(th.couleurs, x.value); s.color = c ? ecritLiee(c.id, c.v.slice(0, 7)) : hexCouleur(s.color) || "#ffffff"; }
        else if (x.dataset.n) { const n = parseFloat(x.value); if (isFinite(n)) s[k] = n; else if (k === "fst" || k === "lsm") delete s[k]; }
        else s[k] = k === "nom" ? x.value.trim().slice(0, 40) : x.value;
      });
      if (x.type === "color") x.oninput = () => Fil.tient(`theme-${id}-${k}`, pose);
      x.onchange = () => { Fil.tient(`theme-${id}-${k}`, pose, true); refait(id); };
    });
    $("[data-sanss]", d).onclick = () => { retire("textes", id); refait(); };
  });
  $("[data-pluss]", dlg).onclick = () => {
    let id; changeTheme(th => { const m = th.textes.filter(x => !x.retire).pop() || themeDefaut().textes[4]; id = idNeuf(th, "t"); th.textes.push(Object.assign({}, m, { id, nom: "Style " + (th.textes.filter(x => !x.retire).length + 1) })); delete th.textes[th.textes.length - 1].retire; });
    refait(id);
  };
  brancheBoutonTheme(dlg, () => refait());      // le style de bouton du site (modeles-ambiances.js)
  filDlg(() => fenetreTheme(($(".ts[open]", dlg) || { dataset: {} }).dataset.id));      // ⌘Z dans cette fenêtre (editeur.js)
  if (!dlg.hasAttribute("open")) ouvreDlg();
}
