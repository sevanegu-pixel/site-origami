/* Origami Atelier : ce qui vaut pour toutes les pages, et ce qu'une page a à elle.
   Deux entrées de mise-en-page.json s'ajoutent sur chaque page : « <version>/* », commune à toutes, et la sienne. Quand la page a son propre
   réglage, c'est une exception : il remplace le commun, sur elle seulement.
     un élément du site   (l'en-tête, un menu, le pied de page…) : l'exception remplace le réglage commun en entier
     « Toute la page »    (body) : rubrique par rubrique (PORTEE). Une page peut avoir son propre fond et suivre le texte commun
   Sur la page ouverte, P.el garde ce qui vaut pour elle. Ce qui est commun y porte « partout » (pour body : « tp », rubrique par rubrique).
   P.com garde ce que la page cache du commun en ayant le sien : l'entrée commune s'écrit toujours entière, et la page peut le reprendre.
   « px » note une exception qui ne contient rien (comme dans le gabarit) : { rubrique: 1 } pour body, 1 pour un autre élément.
   « cache » note une exception qui ne dit qu'une chose : ici, cet élément commun est caché (une page sans en-tête, entetes.js). Le fichier ne garde
   que ça. Ouverte, la page a le réglage commun entier, caché : le montrer de nouveau la remet sur le commun, même s'il a changé entre-temps.
   Les pages fabriquées reçoivent (sortieCommune, lue par pose() dans mep.py) out.corps, une part par rubrique de body, et out.apart, les
   éléments qu'une page au moins règle à part ; l'entrée d'une page dit dans out.propres les rubriques de body qui sont à elle. */
"use strict";
const PORTEE = {                      // les rubriques de « Toute la page » : leurs réglages, et les mots pour les dire (son : une page ; leur : plusieurs)
  fond: { k: /^(bg|deg|bgi|bgs|bgsv|bgz|bgn|bgx|bgy|bgr|bga|dia|voile|tex|texd|texq|texpos|bgtexte|av|ap|zon|dec)$/, nom: "Fond", son: "son propre fond", leur: "leur propre fond", commun: "le fond commun", ce: "Ce fond" },
  texte: { k: /^(st|font|gras|ital|deco|dt|maj|align|alignf|ls|ws|retrait|color|ombt|contour|lt|cap|chif|lig|mots|equi|cols|colst|colsm|colg|blanc|fs|lh|al)$/, nom: "Texte", son: "ses propres réglages de texte", leur: "leurs propres réglages de texte", commun: "le texte commun", ce: "Ce texte" },
  bordure: { k: /^(bd|rayon|rayons|rond|filet|orne)$/, nom: "Bordure", son: "sa propre bordure", leur: "leur propre bordure", commun: "la bordure commune", ce: "Cette bordure" },
  effets: { k: /^(omb|ombs|refl|op|opf|mel|sansmasque|fil|bflou|fx|fxo|fxq|fxpos|fxau|fxf|fxr)$/, nom: "Effets", son: "ses propres effets", leur: "leurs propres effets", commun: "les effets communs", ce: "Ces effets" },
  nav: { k: /^(mnu|doux|snap|arret|prot|barr|lns|selt)$/, nom: "Navigation", son: "ses propres réglages de navigation", leur: "leurs propres réglages de navigation", commun: "les réglages communs", ce: "Ces réglages", tous: true },      // tous : d'office pour toutes les pages (navigation.js)
  souris: { k: /^(cur|lum)$/, nom: "Souris", son: "ses propres effets de souris", leur: "leurs propres effets de souris", commun: "la souris commune", ce: "Ces effets de souris", tous: true },      // anime-souris-volet.js
  filp: { k: /^filp$/, nom: "Fil de la page", son: "son propre fil", leur: "leur propre fil", commun: "le fil commun", ce: "Ce fil" },      // anime-fils.js
  plus: { k: /./, nom: "Plus", son: "ses propres réglages", leur: "leurs propres réglages", commun: "les réglages communs", ce: "Ces réglages" },
};
const PORTEE_ELEMENT = { nom: "Réglages", son: "ses propres réglages pour cet élément", leur: "leurs propres réglages pour cet élément", commun: "les réglages communs", ce: "Ces réglages" };
const PORTEE_PLACES = ["d", "m", "t", "c"];
const porteeRub = k => Object.keys(PORTEE).find(p => PORTEE[p].k.test(k));
const porteeMots = p => PORTEE[p] || PORTEE_ELEMENT;

/* ---------- « Toute la page » : ses rubriques, prises et recollées ---------- */
function porteePleines(it) {          // les rubriques où cet élément a un réglage
  const r = new Set(); PORTEE_PLACES.forEach(z => { for (const k in (it && it[z]) || {}) if (k !== "ancre" && plein(it[z][k])) r.add(porteeRub(k)); });
  return Object.keys(PORTEE).filter(p => r.has(p));
}
function porteeRubs(it) {             // celles-là, et celles où il a une exception vide
  const px = (it && typeof it.px === "object" && it.px) || {}, r = porteePleines(it); return Object.keys(PORTEE).filter(p => px[p] || r.includes(p));
}
const porteeReste = it => Object.keys(it || {}).filter(k => it[k] != null && !PORTEE_PLACES.includes(k) && !/^(px|tp|partout)$/.test(k));      // ce qui décrit l'élément sans le régler (son nom, ce que le gabarit lui donne) : drapeaux, editeur.js
function porteePrend(it, garde) {     // les mêmes réglages, pour les rubriques que garde() accepte
  const r = { d: {}, m: {}, c: {} };
  PORTEE_PLACES.forEach(z => { for (const k in (it && it[z]) || {}) if (garde(porteeRub(k))) (r[z] = r[z] || {})[k] = it[z][k]; });
  const px = {}; if (it && typeof it.px === "object") for (const p in it.px) if (garde(p)) px[p] = 1;
  if (Object.keys(px).length) r.px = px;
  porteeReste(it).forEach(k => { r[k] = it[k]; });
  return copie(r);
}
function porteeMele(a, b) {           // deux parts d'un même élément, réunies (b passe devant)
  const r = copie(a);
  PORTEE_PLACES.forEach(z => { if (b && b[z]) r[z] = Object.assign(r[z] || {}, copie(b[z])); });
  if (b && b.px) r.px = Object.assign(typeof r.px === "object" ? r.px : {}, b.px);
  porteeReste(b).forEach(k => { if (r[k] == null) r[k] = copie({ x: b[k] }).x; });
  return r;
}
const porteeRien = it => !it || (!it.px && vide(it));
function porteeOuvreCorps(A, B) {     // A : « Toute la page » de cette page ; B : celle de toutes les pages. Rend ce qui vaut ici (it) et ce que la page cache du commun (com)
  const moi = porteeRubs(A), it = porteeMele(porteePrend(A, () => true), porteePrend(B, p => !moi.includes(p))), com = porteePrend(B, p => moi.includes(p)), tp = {};
  porteeRubs(B).forEach(p => { if (!moi.includes(p)) tp[p] = 1; });
  if (Object.keys(tp).length) it.tp = tp;
  return { it, com: porteeRien(com) ? null : com };
}
function porteeFermeCorps(it, com) {  // l'inverse : ce qui est à cette page (A) et ce qui est commun (B) ; rien quand il n'y a rien à noter
  const tp = (it && it.tp) || {}, px = {}, a = porteePleines(it), c = porteePleines(com);
  const A = porteePrend(it, p => !tp[p] && a.includes(p)), B = porteeMele(porteePrend(com, p => !tp[p] && c.includes(p)), porteePrend(it, p => tp[p] && a.includes(p)));
  delete A.px; delete B.px;
  Object.keys(PORTEE).forEach(p => { if (!tp[p] && !a.includes(p) && (((it || {}).px || {})[p] || c.includes(p))) px[p] = 1; });
  if (Object.keys(px).length) A.px = px;
  return { A: porteeRien(A) ? null : A, B: porteeRien(B) ? null : B };
}

/* ---------- entre la page ouverte et ses deux entrées ---------- */
const porteeMasque = (it, oui) => { ["d", "m"].concat(it.t ? "t" : []).forEach(q => { const g = it[q] = it[q] || {}; if (oui) g.hide = true; else delete g.hide; }); return it; };      // caché, ou montré, sur tous les écrans
const porteeMasquee = it => !!it && ["d", "m"].concat(it.t ? "t" : []).every(q => it[q] && it[q].hide);
const porteeAucun = nom => porteeMasque(Object.assign({ d: {}, m: {}, c: {} }, nom ? { nom } : {}, { cache: 1 }), true);      // l'exception « cachée ici », telle que le fichier la garde
const porteeVue = it => porteeDit(porteeMasque(copie(it), false));      // ses réglages, qu'il se montre ou non
function porteeOuvre(A, B) {          // à l'ouverture d'une page (ouvre, editeur.js) : A, ses réglages à elle ; B, ceux de toutes les pages
  const el = {}, com = {};
  for (const s in B) if (s !== "body") { if (s in A) com[s] = copie(B[s]); else el[s] = Object.assign(copie(B[s]), { partout: true }); }
  const C = A.body || B.body ? porteeOuvreCorps(A.body, B.body) : null; if (C && C.com) com.body = C.com;
  if (C && !A.body) el.body = C.it;
  for (const s in A) el[s] = s === "body" ? C.it : A[s].cache && B[s] ? Object.assign(porteeMasque(copie(B[s]), true), { cache: 1 }) : copie(A[s]);
  const c = (el.body || {}).c; zonesSans = aFondPage(c) && c.zon == null;
  return { el, com };
}
function porteeRange(moi, tous) {     // au moment d'écrire (range, editeur.js) : « Toute la page » partagée entre ses deux entrées, et ce que la page cache du commun
  const com = P.com || {}, C = P.el.body || com.body ? porteeFermeCorps(P.el.body, com.body) : null, el = {};
  for (const s in moi.el) if (moi.el[s].cache) moi.el[s] = porteeAucun(moi.el[s].nom);
  if (C && C.A) { for (const s in P.el) if (s === "body") el.body = porteeTelle(cle(), C.A); else if (s in moi.el) el[s] = moi.el[s]; moi.el = el; }
  if (C && C.B) { tous.el.body = porteeTelle(clePartout(), C.B); porteeAnciennes(); }
  for (const s in com) if (s !== "body" && !(P.el[s] && P.el[s].partout)) tous.el[s] = copie(com[s]);
  const rang = Object.keys(porteeLue(clePartout())), ordre = {};      // dans l'ordre où ils sont enregistrés : faire une exception et y renoncer ne laisse rien à enregistrer
  rang.concat(Object.keys(tous.el)).forEach(s => { if (s in tous.el) ordre[s] = tous.el[s]; });
  tous.el = ordre;
}
function porteeAnciennes() {          // une page réglée à part avant ce partage ne dit pas encore quelles rubriques sont à elle (out.propres) : on l'ajoute dès qu'il y a un commun à lui cacher
  Object.keys(store.pages).forEach(k => {
    const e = store.pages[k]; if (k.indexOf(version + "/") || k === cle() || k === clePartout() || (e.out || {}).propres || !porteeRubs((e.el || {}).body).length) return;
    e.out = sortie(k, e); marque(k);
  });
}
function porteeRend() {               // à la fin d'un geste : un réglage propre à la page vient d'être retiré d'un coup, le commun qu'il cachait revient. Rend « oui » si la page est à reposer
  let n = 0; const com = P.com || {};
  for (const s in P.el) {             // « cachée ici » : dès qu'elle se montre ou se règle autrement, c'est une exception comme une autre, ou plus rien
    const it = P.el[s]; if (!it.cache) continue;
    if (it.partout || !porteeMasquee(it) || porteeVue(it) !== porteeVue(com[s])) delete it.cache;
    if (!it.cache && !it.partout && porteeDit(it) === porteeDit(com[s])) delete P.el[s];
  }
  for (const s in com) {
    if (P.el[s]) { if (s !== "body" && P.el[s].partout) delete com[s]; continue; }
    P.el[s] = s === "body" ? porteeOuvreCorps(null, com[s]).it : Object.assign(copie(com[s]), { partout: true });
    delete com[s]; n++;
  }
  return n > 0;
}
/* Le partage de « Toute la page » entre ses deux entrées change l'ordre des réglages, pas les réglages. Ce qui dit la même chose que ce qui est
   enregistré garde donc sa forme enregistrée : sans ça, ouvrir une page suffirait à la dire « À enregistrer ». */
const porteeTrie = x => Array.isArray(x) ? "[" + x.map(porteeTrie).join() + "]" : x && typeof x === "object" ? "{" + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => k + ":" + porteeTrie(x[k])).join() + "}" : JSON.stringify(x);
const porteeDit = it => porteeTrie(Object.fromEntries(PORTEE_PLACES.concat("px").map(z => [z, (it || {})[z]]).filter(([z, v]) => v && Object.keys(v).length)));
const porteeLues = {};                // par entrée : ce qui y est enregistré (base, editeur.js), relu une fois pour toutes
function porteeLue(k) {
  const j = base[k] || "null"; if (!porteeLues[k] || porteeLues[k].j !== j) porteeLues[k] = { j, el: (JSON.parse(j) || {}).el || {} };
  return porteeLues[k].el;
}
const porteeTelle = (k, it) => { const lu = porteeLue(k).body; return lu && it && porteeDit(lu) === porteeDit(it) ? copie(lu) : it; };
const porteeUnique = k => k.slice(-2) !== "/*";
function sortieCommune(k, e) {        // l'entrée commune d'une version, traduite : body à part, rubrique par rubrique, et ce qu'une page règle à part, pour que pose() (mep.py) ne le lui donne pas
  const el = e.el || {}, v = k.slice(0, -1), apart = {};
  Object.keys(store.pages).forEach(q => { if (q !== k && !q.indexOf(v)) for (const s in (store.pages[q] || {}).el || {}) if (s !== "body" && s in el) apart[s] = 1; });
  const out = compile(el, e.aj || [], e.ord, e.sec, e.cop, s => s !== "body" && !apart[s]), leger = o => { const r = {}; for (const x in o) if (o[x] && (typeof o[x] !== "object" || Object.keys(o[x]).length)) r[x] = o[x]; return r; };
  const corps = {}; porteeRubs(el.body).forEach(p => { const o = leger(compile({ body: porteePrend(el.body, q => q === p) }, [])); if (Object.keys(o).length) corps[p] = o; });
  if (Object.keys(corps).length) out.corps = corps;
  if (Object.keys(apart).length) { out.apart = {}; Object.keys(apart).forEach(s => { out.apart[s] = leger(compile(el, [], {}, [], [], x => x === s)); }); }
  return out;
}

/* ---------- changer ce pour quoi un réglage vaut ---------- */
function porteeSait(s, p) {           // où en est ce réglage : commun (cette page le suit), cache (il y en a un commun, et la page a le sien), propre (elle en a un), sauf (les autres pages qui ont le leur)
  const it = P.el[s], com = (P.com || {})[s];
  if (s === "body") { const tp = !!(it && it.tp && it.tp[p]) || porteeLibre(it, p); return { commun: tp, cache: !tp && porteePleines(com).includes(p), propre: !tp && porteeRubs(it).includes(p), plein: porteePleines(it).includes(p), sauf: porteeSauf(s, p) }; }
  const commun = Entetes.aPart(trouve(s)) ? false : it ? !!it.partout : Pareils.est(s) || communAuSite(trouve(s));
  return { commun, cache: !commun && !!com, propre: !commun && !!it && (!vide(it) || !!com), plein: !!it && !vide(it), sauf: porteeSauf(s) };
}
function porteeSauf(s, p) {           // les autres pages de la version qui ont leur propre réglage
  return pagesVersion().filter(f => f !== page && porteeAUne(f, s, p));
}
const porteeAUne = (f, s, p) => { const x = ((store.pages[`${version}/${f}`] || {}).el || {})[s]; return !!x && (s !== "body" || porteeRubs(x).includes(p)); };
/* Une rubrique peut valoir d'office pour toutes les pages (PORTEE, « tous »). Tant que rien n'y est réglé, ni ici ni en commun, et que la page n'a pas
   choisi d'être à part (px), son premier réglage ira à toutes : itemDe (editeur.js) le note avant qu'il s'écrive. */
const porteeLibre = (it, p) => !!PORTEE[p] && !!PORTEE[p].tous && !porteeRubs(it).includes(p) && !porteePleines((P.com || {}).body).includes(p);
const porteeDoffice = it => Object.keys(PORTEE).forEach(p => { if (porteeLibre(it, p)) (it.tp = it.tp || {})[p] = 1; });
function porteeVers(s, p, tous) {     // « Vaut pour : toutes les pages » : ce qu'on voit devient le réglage commun ; « cette page » : elle en garde une copie à elle, les autres gardent le commun
  const it = itemDe(s, true), com = P.com = P.com || {};
  if (s === "body") {
    const { A, B } = porteeFermeCorps(it, com.body), vu = porteePrend(it, q => q === p); delete vu.px;
    const C = tous ? porteeOuvreCorps(porteePrend(A, q => q !== p), porteeMele(porteePrend(B, q => q !== p), vu))
      : porteeOuvreCorps(porteeMele(porteePrend(A, q => q !== p), vu), B);
    C.it.nom = C.it.nom || it.nom; P.el.body = C.it; if (C.com) com.body = C.com; else delete com.body;
    if (tous) (C.it.tp = C.it.tp || {})[p] = 1; else if (C.it.tp) { delete C.it.tp[p]; if (!Object.keys(C.it.tp).length) delete C.it.tp; }      // rien de choisi encore : le premier réglage ira là
    if (C.it.px) { delete C.it.px[p]; if (!Object.keys(C.it.px).length) delete C.it.px; }
    if (!tous && PORTEE[p].tous && !porteePleines(C.it).includes(p)) (C.it.px = C.it.px || {})[p] = 1;      // à part avant d'avoir rien réglé : sans cette marque, son premier réglage irait à toutes les pages
  } else if (tous) { it.partout = true; delete it.px; delete it.cache; delete com[s]; }
  else { if (it.partout && !vide(it)) { com[s] = copie(it); delete com[s].partout; } delete it.partout; }
}
function porteeSuit(s, p) {           // cette page laisse son propre réglage et suit de nouveau le commun
  const com = P.com = P.com || {}; if (!com[s]) return false;
  if (s === "body") {
    const { A, B } = porteeFermeCorps(P.el.body, com.body), C = porteeOuvreCorps(porteePrend(A, q => q !== p), B);
    P.el.body = C.it; if (C.com) com.body = C.com; else delete com.body;
  } else { P.el[s] = Object.assign(copie(com[s]), { partout: true }); delete com[s]; }
  return true;
}
function porteeOublie(s) {            // « Remettre d'origine » : ce que cette page avait à elle, d'abord ; puis, si elle suit le commun, le commun lui-même
  const it = P.el[s], com = (P.com || {})[s];
  if (s === "body" && it && it.tp && porteeRubs(it).some(p => !it.tp[p])) { const { B } = porteeFermeCorps(it, com); delete P.com.body; P.el.body = porteeOuvreCorps(null, B).it; }
  else delete P.el[s];
  if (com) dit("Cette page n'a plus de réglage à elle ici : elle suit de nouveau celui de toutes les pages.");
}
function porteeAutre(f, s, change) {  // une autre page que celle ouverte : change(son réglage à elle, ou rien) rend le nouveau (rien : elle suit le commun)
  const k = `${version}/${f}`, e = store.pages[k] = store.pages[k] || { el: {}, aj: [] }, neuf = change(copie((e.el = e.el || {})[s] || null));
  if (neuf && (s !== "body" ? true : !porteeRien(neuf))) e.el[s] = neuf; else delete e.el[s];
  e.aj = e.aj || []; nettoie(k); if (store.pages[k]) e.out = sortie(k, e); marque(k);
  const c = clePartout(), x = store.pages[c]; if (x) { x.out = sortie(c, x); marque(c); }      // l'entrée commune sait quelles pages règlent quoi à part
}

/* ---------- dans le volet de droite ---------- */
const porteeLiens = l => {            // les pages nommées, chacune cliquable ; au-delà de quatre, les trois premières et le nombre des autres
  const n = l.map(f => `<button class="lien-page" data-lien-page="${esc(f)}" title="Ouvrir cette page">${esc(nomPage(f))}</button>`);
  return n.length > 4 ? n.slice(0, 3).join(", ") + ` et ${n.length - 3} autres pages` : n.length > 1 ? n.slice(0, -1).join(", ") + " et " + n[n.length - 1] : n[0];
};
function porteeMot(s, p) {            // la phrase sous « Vaut pour »
  const S = porteeSait(s, p), M = porteeMots(p), des = /^Ces/.test(M.ce), n = S.sauf.length, sauf = n ? ` ${porteeLiens(S.sauf)} ${n > 1 ? "ont " + M.leur : "a " + M.son}.` : "";
  return S.commun ? (S.plein ? `${M.ce} ${des ? "valent" : "vaut"} pour toutes les pages.` : "Ce qui se règle ici vaudra pour toutes les pages.") + sauf
    : S.cache ? `Cette page a ${M.son} ; les autres gardent ${M.commun}.` : S.propre ? `${M.ce} ${des ? "ne valent" : "ne vaut"} que pour cette page.${sauf}` : sauf.trim();
}
function porteeRang(s, p) {           // « Vaut pour : Toutes les pages / Cette page » ; p : la rubrique de « Toute la page » (rien pour un autre élément)
  const M = porteeMots(p), bt = (v, t, aide) => `<button data-act="portee" data-p="${p || ""}" data-v="${v}" title="${esc(aide)}">${t}</button>`;
  return `<div class="portee" data-de="${p || ""}">${rang("Vaut pour", `<div class="segs">${bt("tous", "Toutes les pages", "Ce qu'on voit et ce qu'on règle ici vaut pour toutes les pages, sauf celles qui ont le leur")}${bt("ici", "Cette page", "Un réglage fait ici ne change que cette page ; les autres ne bougent pas")}</div>`)}<p class="petit"></p>`
    + `<div class="outils">${bouton("porteeSuit", `↺ Suivre ${M.commun}`, ` data-p="${p || ""}" title="Oublier ce que cette page a à elle : elle suit de nouveau les autres"`)}${p === "fond" ? bouton("porteeFonds", "Page par page…", ' title="Le fond de toutes les pages, et celui des pages qui ont le leur"') : ""}</div></div>`;
}
function porteeAJour() {              // les cases de « Vaut pour » disent où en est l'objet choisi. Retouchées sur place : un bouton remplacé entre l'appui et le relâchement de la souris perdrait son clic
  if (sel && !jadis) panneau.querySelectorAll(".portee").forEach(d => {
    const p = d.dataset.de, S = porteeSait(sel, p), t = d.querySelector("p"), mot = porteeMot(sel, p), suivre = d.querySelector('[data-act="porteeSuit"]');
    d.querySelectorAll('[data-act="portee"]').forEach(b => { const oui = (b.dataset.v === "tous") === S.commun; b.classList.toggle("on", oui); b.setAttribute("aria-pressed", oui ? "true" : "false"); });
    if (t.__mot !== mot) { t.__mot = mot; t.innerHTML = mot; } t.hidden = !mot;
    suivre.hidden = !S.cache; suivre.parentElement.hidden = !S.cache && p !== "fond";
  });
}
const FAITS_PORTEE = {
  portee: ev => {
    const b = ev.currentTarget, p = b.dataset.p, tous = b.dataset.v === "tous", M = porteeMots(p), S = porteeSait(sel, p); if (tous === S.commun) return;
    if (tous && S.cache && !S.plein) { FAITS_PORTEE.porteeSuit(ev); return; }      // rien à elle que l'absence de réglage : elle suit les autres, elle ne les efface pas
    porteeVers(sel, p, tous); rendu(); valide(); peint();
    if (tous && S.cache) dit(`${M.ce} ${/^Ces/.test(M.ce) ? "remplacent" : "remplace"} maintenant ${M.commun}, sur toutes les pages. ⌘Z l'annule.`, 7000);
    else if (!tous && S.plein) dit(`Cette page se règle maintenant à part. Les autres gardent ${M.commun}.`, 7000);
  },
  porteeSuit: ev => { const p = ev.currentTarget.dataset.p; if (!porteeSuit(sel, p)) return; rendu(); valide(); peint(); dit(`Cette page suit de nouveau ${porteeMots(p).commun}.`); },
  porteeFonds: () => fenetreFonds(),
  porteeZones: ev => { itemDe("body", true).c.zon = ev.target.checked ? 1 : 0; rendu(); valide(); peint(); },
};
let porteeRevient = null;             // la page qu'on ouvre depuis « Vaut pour » : le même élément s'y choisit, sous la même rubrique
function porteeVa(f, s, rub) { if (!pagesVersion().includes(f)) return; porteeRevient = { s, r: rub || rubChoisie[genreVu] }; ouvrePage(f); }
panneau.addEventListener("click", ev => { const b = ev.target.closest("[data-lien-page]"); if (b) porteeVa(b.dataset.lienPage, sel); });
function porteeArrive() {             // une page vient de s'afficher (brancheCadre, editeur.js)
  const r = porteeRevient; porteeRevient = null; if (!r) return;
  const e = r.s === "body" ? doc.body : trouve(r.s), tous = porteeVers.apres; porteeVers.apres = ""; if (!e) return;
  if (tous && r.s === "body" && !porteeSait("body", "fond").commun) porteeVers("body", "fond", true);      // on vient régler le fond commun : c'est lui que cette page règle
  rubVoulue = r.r || ""; choisit(e, false, true);
}

/* ---------- le fond de la page, et ce qui a sa couleur ---------- */
/* Dans plusieurs versions du site, l'en-tête, le pied de page et des sections ont leur propre fond, de la couleur de la page : sans eux, changer le fond
   de la page ne se verrait presque pas. Leurs feuilles de style écrivent donc cette couleur var(--mep-fp,#000) dans le cours de la page, et
   var(--mep-fo,#000) pour ce qui passe par-dessus (un menu ouvert), qui doit rester plein. « zon » (1 : oui, 0 : non) dit s'ils suivent le fond de la
   page : oui dès qu'un fond est choisi dans l'appli, sauf si on décoche la case. Traduit par declZones (moteur.js). */
const aFondPage = c => !!c && (plein(c.bg) || plein(c.bgi) || plein(c.deg) || plein(c.tex) || plein(c.dec));
let zonesSans = false;                // un fond choisi avant que ce réglage existe : on n'y ajoute rien
function porteeZones() {              // avant chaque rendu : le premier fond choisi emmène les zones de sa couleur ; un fond retiré n'en laisse pas la trace
  const it = P.el.body, c = it && it.c; if (!c) { zonesSans = false; return; }
  if (!aFondPage(c)) { delete c.zon; zonesSans = false; } else if (c.zon == null && !zonesSans) c.zon = 1;
}
let zonesVues = null;                 // { doc, oui } : la feuille de style de cette version a-t-elle des zones de la couleur de la page ?
function aZones() {
  if (!doc) return false;
  if (!zonesVues || zonesVues.doc !== doc) zonesVues = { doc, oui: [...doc.styleSheets].some(f => { try { return f.ownerNode && f.ownerNode.id !== "mep-css" && [...f.cssRules].some(r => r.cssText.includes("--mep-fp")); } catch (e) { return false; } }) };
  return zonesVues.oui;
}
const MOT_ZONES = "Changer aussi l'en-tête, le pied de page et les sections qui ont la couleur de la page";
const cocheZones = c => aZones() && aFondPage(c) ? cocheAct("porteeZones", c.zon, MOT_ZONES) : "";

/* ---------- la fenêtre « Fond des pages » : le fond commun, puis chaque page ---------- */
const FOND_IMAGE = ["bgi", "bgs", "bgsv", "bgz", "bgn", "bgx", "bgy", "bgr", "bga", "voile", "dia"];
const porteeFondDe = it => { const c = (porteePrend(it, p => p === "fond") || {}).c; return aFondPage(c) ? c : null; };
const fondCommun = () => porteeFondDe(porteeFermeCorps(P.el.body, (P.com || {}).body).B);
const fondVue = c => c ? declFond(Object.assign({}, c, { bga: "", bgtexte: null })).replace(/!important/g, "") : "";      // un carré qui montre ce fond
const fondDit = c => !c ? "" : c.bgi ? "une image" : plein(c.deg) ? "un dégradé" : c.bg ? (plein(c.tex) ? "une couleur et une texture" : "une couleur") : plein(c.tex) ? "une texture" : "un décor animé";
function fondColore(c, v) {           // une couleur seule à la place de ce fond
  FOND_IMAGE.concat("deg", "tex", "bgtexte").forEach(k => delete c[k]); if (v) { c.bg = v; if (c.zon == null) c.zon = 1; } else { delete c.bg; delete c.zon; }
}
function porteeRegleCommun(change) {  // les réglages communs de « Toute la page », que la page ouverte les suive ou non : change(c)
  const com = P.com = P.com || {}, { A, B } = porteeFermeCorps(P.el.body, com.body), N = porteeMele({ d: {}, m: {}, c: {}, nom: NOMS.BODY }, B);
  change(N.c); const C = porteeOuvreCorps(A, N);
  if (porteeRien(C.it)) delete P.el.body; else P.el.body = C.it;
  if (C.com) com.body = C.com; else delete com.body;
}
function fondPage(f, change) {        // le fond d'une page à elle seule : change(c) ; rien : elle suit le fond commun
  const neuf = A => { const x = porteePrend(A, p => p !== "fond"), y = change ? porteePrend(A, p => p === "fond") : null; if (y) { delete y.px; change(y.c); if (!aFondPage(y.c)) { y.c = {}; y.px = { fond: 1 }; } } const r = porteeMele(x, y); r.nom = r.nom || NOMS.BODY; return porteeRien(r) ? null : r; };
  if (f !== page) { porteeAutre(f, "body", neuf); return; }
  const com = P.com = P.com || {}, { A, B } = porteeFermeCorps(P.el.body, com.body), C = porteeOuvreCorps(neuf(A), B);
  if (porteeRien(C.it)) delete P.el.body; else P.el.body = C.it;
  if (C.com) com.body = C.com; else delete com.body;
  if (C.it.px) P.el.body = C.it;
}
const fondPropre = f => { if (f !== page) return porteeAUne(f, "body", "fond") ? ((store.pages[`${version}/${f}`] || {}).el || {}).body : null; const S = porteeSait("body", "fond"); return S.propre || S.cache ? P.el.body : null; };
/* La ligne « Toutes les pages » : le fond commun, dans cette fenêtre et dans la fenêtre « Thème » (theme.js). Elle se retouche sur place : rien n'est remplacé sous la souris. */
const fondVars = () => themeCourant().couleurs.filter(c => HEX.test(c.v || "")).map(c => `--mep-${c.id}:${c.v}`).join(";");      // les couleurs du thème, pour qu'un fond qui en prend une se montre ici aussi
const fondCarre = (n, aide) => `<label class="fpg-vue" title="${esc(aide)}"><input type="color" data-${n}></label>`;
const fondLigne = boutons => `<div class="fpg commun">${fondCarre("commun", "Choisir la couleur de toutes les pages")}<div><b>Toutes les pages</b><small></small></div>${boutons}</div>`;
const fondHex = c => (c && !c.bgi && !plein(c.deg) && hexCouleur(c.bg)) || "";
function fondMontre(r, c, mot) { const vue = $(".fpg-vue", r); vue.style.cssText = fondVue(c); vue.classList.toggle("rien", !c); $("input", vue).value = fondHex(c) || "#000000"; $("small", r).textContent = mot; }
function fondLigneSuit(r) {
  const C = fondCommun(), n = pagesVersion().filter(fondPropre).length;
  fondMontre(r, C, C ? fondDit(C) + (n ? `, sauf ${n > 1 ? `${n} pages` : "une page"}` : "") : "aucun fond commun : chaque page garde celui du gabarit"); return C;
}
function fondPoseCommun(v, fini) { porteeRegleCommun(c => fondColore(c, v)); rendu(); if (fini) { valide(); peint(); } }
const htmlFondTheme = () => `<h3>Fond des pages</h3><div class="fonds-pages" style="${fondVars()}">${fondLigne(`<button data-fonds title="Le fond de toutes les pages, et celui des pages qui ont le leur">Page par page…</button>`)}</div>`;
function brancheFondTheme(F) {
  const r = $(".fpg.commun", F), i = $("[data-commun]", r);
  i.oninput = () => { fondPoseCommun(i.value); fondLigneSuit(r); }; i.onchange = () => { fondPoseCommun(i.value, true); fondLigneSuit(r); };
  $("[data-fonds]", r).onclick = fenetreFonds; fondLigneSuit(r);
}
function fenetreFonds() {
  finTexte(); if (doc) range();
  const v = versionOuverte();
  dlg.innerHTML = `<h3>Fond des pages · ${esc(v.titre || version)}</h3>
    <p class="petit">Ce qu'on voit derrière tout le contenu. Un fond choisi pour toutes les pages vaut partout, sauf sur les pages qui ont le leur.</p>
    <div class="fonds-pages" style="${fondVars()}">
      ${fondLigne(`<button data-sans title="Plus de fond commun : ces pages reprennent celui du gabarit">Retirer</button><button data-regle title="Dégradé, image, textures : dans le volet de droite">Régler…</button>`)}
      <div class="pastilles">${couleursTheme().map(c => `<i class="liee" data-c="${esc(ecritLiee(c.id, c.v.slice(0, 7)))}" style="background:${esc(c.v)}" title="Thème : ${esc(c.nom || c.id)} (suit le thème du site)"></i>`).join("")}${COULEURS.map(c => `<i data-c="${c}" style="background:${c}" title="${c}"></i>`).join("")}</div>
      ${aZones() ? `<div class="rang seul"><label><input type="checkbox" data-zones> ${MOT_ZONES}</label></div>` : ""}
      <h3>Page par page</h3>
      <div class="fpg-liste">${pagesVersion().map(f => `<div class="fpg" data-f="${esc(f)}">${fondCarre("page", "Donner une couleur à cette page")}<div><b>${esc(nomPage(f))}</b><small></small></div><button data-suit title="Oublier le fond de cette page : elle suit de nouveau les autres">↺ Suivre les autres</button><button data-regle title="Ouvrir cette page, et régler son fond dans le volet de droite">Régler…</button></div>`).join("")}</div>
    </div>
    <p class="petit">⌘Z annule ce qu'on y change. « Suivre les autres » rend une page au fond commun.</p>
    <div class="pied"><button data-x class="fort">Fermer</button></div>`;
  const R = $(".fonds-pages", dlg), haut = $(".fpg.commun", R);
  const suit = () => {
    const C = fondLigneSuit(haut); $("[data-sans]", haut).hidden = !C;
    R.querySelectorAll("[data-f]").forEach(r => { const x = fondPropre(r.dataset.f), c = x && porteeFondDe(x); fondMontre(r, x ? c : C, x ? (c ? "à elle : " + fondDit(c) : "à elle : celui du gabarit") : C ? "suit le fond commun" : "celui du gabarit"); r.classList.toggle("propre", !!x); $("[data-suit]", r).hidden = !x; });
    const z = $("[data-zones]", R); if (z) { z.checked = !!(C && C.zon); z.disabled = !C; z.closest(".rang").hidden = !C; }
    const l = C && couleurLiee(C.bg); R.querySelectorAll(".pastilles i").forEach(i => i.classList.toggle("on", !!fondHex(C) && (l ? (couleurLiee(i.dataset.c) || {}).id === l.id : i.dataset.c === C.bg)));
  };
  const commun = (v, fini) => { fondPoseCommun(v, fini); suit(); };
  $("[data-commun]", haut).oninput = ev => commun(ev.target.value); $("[data-commun]", haut).onchange = ev => commun(ev.target.value, true);
  R.querySelectorAll(".pastilles i").forEach(i => i.onclick = () => { if (i.classList.contains("liee")) fixeTheme(); commun(i.dataset.c, true); });
  $("[data-sans]", haut).onclick = () => commun("", true);
  $("[data-regle]", haut).onclick = () => { fermeDlg(); porteeRegleFond(""); };
  const z = $("[data-zones]", R); if (z) z.onchange = () => { porteeRegleCommun(c => { c.zon = z.checked ? 1 : 0; }); rendu(); valide(); suit(); peint(); };
  R.querySelectorAll("[data-f]").forEach(r => {
    const f = r.dataset.f, i = $("[data-page]", r), vue = $(".fpg-vue", r);
    const pose = (change, fini) => { fondPage(f, change); if (f === page) { rendu(); if (fini) { valide(); peint(); } } suit(); };
    i.oninput = () => { if (f === page) pose(c => fondColore(c, i.value)); else { vue.style.cssText = "background:" + i.value; vue.classList.remove("rien"); } };
    i.onchange = () => { const x = fondPropre(f), c = x && porteeFondDe(x); if (f !== page && c && (c.bgi || plein(c.deg)) && !confirm(`La page « ${nomPage(f)} » a ${fondDit(c)} de fond. Mettre cette couleur à la place ?`)) { suit(); return; } pose(c => fondColore(c, i.value), true); };
    $("[data-suit]", r).onclick = () => pose(null, true);
    $("[data-regle]", r).onclick = () => { fermeDlg(); porteeRegleFond(f); };
  });
  $("[data-x]", dlg).onclick = () => { fermeDlg(); peint(); };
  suit(); filDlg(fenetreFonds); if (!dlg.hasAttribute("open")) ouvreDlg();
}
function porteeRegleFond(f) {               // le fond en détail, dans le volet de droite : celui de la page f, ou (rien) celui de toutes les pages, sur une page qui le suit
  const la = f || (!fondPropre(page) ? page : pagesVersion().find(x => !fondPropre(x)));
  if (!la) { dit("Toutes les pages ont leur propre fond. « Suivre les autres », dans cette fenêtre, en rend une au fond commun.", 9000); fenetreFonds(); return; }
  if (la !== page) { porteeVers.apres = f ? "" : "tous"; porteeVa(la, "body", "fond"); return; }
  if (!f && !porteeSait("body", "fond").commun) { porteeVers("body", "fond", true); rendu(); valide(); }
  rubVoulue = "fond"; choisit(doc.body);
}
