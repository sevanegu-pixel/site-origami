/* Origami Atelier : les groupes, et tout ce qui se fait d'un bloc sur plusieurs objets choisis.
   Un groupe ne change rien à la page : ses objets restent où ils sont, chacun dans sa section ou dans sa boîte, et un visiteur n'en voit rien.
   Il ne vit que dans les réglages de ses objets :
     it.grp   leur chemin, du plus grand groupe au plus petit : « g1 », ou « g1/g2 » quand un groupe est dans un autre
     it.grn   { g1 : « Le titre » } : le nom donné au groupe
     g.ga     { g1 : 30 } : l'angle du groupe sur cet appareil, compté comme la rotation d'un objet, dans ce qui le porte
   Un clic choisit le groupe entier ; un second clic entre dedans et prend l'objet sous la souris ; Échap ressort d'un cran.
   Plusieurs objets choisis, groupés ou non, n'ont qu'un cadre : ses coins agrandissent tout du même pas (les écritures aussi, selon
   « Options »), ses côtés étirent dans un seul sens, sa poignée ronde fait tourner l'ensemble. Chaque mouvement se recalcule depuis le début
   du geste (prise), puis ce que la page en a fait est mesuré et rattrapé (applique) : ni les arrondis ni les accroches ne s'accumulent. */
"use strict";
const Groupes = (() => {
  const DEG = 180 / Math.PI;
  const enListe = v => v ? String(v).split("/").filter(Boolean) : [];
  const notes = s => enListe((P.el[s] || {}).grp);
  const norme = a => { const v = +(((a + 180) % 360 + 360) % 360 - 180).toFixed(3); return Math.abs(v) < 0.005 ? 0 : v; };      // un angle, de -180 à 180
  const dixieme = v => +v.toFixed(1);
  const met = (g, k, v) => { if (v) g[k] = v; else delete g[k]; };
  const estZone = e => e === doc.body || e.tagName === "MEP-S" || (e.tagName !== "MEP-A" && sectionDe(e) === e);      // une section tient déjà ensemble ce qu'elle contient : elle ne se groupe pas

  /* ---------- qui est avec qui ---------- */
  let I = null;                       // ce que disent les réglages, relu quand ils changent : el (repère → élément), par (élément → repère), g (groupe → ses objets), ch (repère → ses groupes)
  function index() {
    let t = ""; for (const s in P.el) if (P.el[s].grp) t += s + "\n" + P.el[s].grp + "\n";
    if (t) P.aj.forEach(a => { if (estAjout(a.dans)) t += a.id + ">" + a.dans + "\n"; });
    const n = t && doc ? doc.getElementsByTagName("*").length : 0;
    if (I && I.doc === doc && I.t === t && I.n === n && ![...I.el.values()].some(e => !e.isConnected)) return I;
    I = { doc, t, n, el: new Map(), par: new Map(), g: new Map(), ch: new Map() };
    if (!t || !doc || !doc.body) return I;
    const tous = new Map();
    for (const s in P.el) {
      const c = notes(s), e = c.length ? trouve(s) : null; if (!e || estZone(e) || I.par.has(e)) continue;
      I.el.set(s, e); I.par.set(e, s); c.forEach(id => { if (tous.has(id)) tous.get(id).push(s); else tous.set(id, [s]); });
    }
    const avant = (a, b) => I.el.get(a).compareDocumentPosition(I.el.get(b)) & 4 ? -1 : 1;
    tous.forEach((ss, id) => {        // seul sur cette page, un objet n'est pas un groupe ; celui qu'un autre du groupe contient déjà (dans sa boîte) n'en est pas un de plus
      const l = ss.filter(s => !ss.some(x => x !== s && I.el.get(x).contains(I.el.get(s)))); if (l.length > 1) I.g.set(id, l.sort(avant));
    });
    I.el.forEach((e, s) => I.ch.set(s, notes(s).filter(id => (I.g.get(id) || []).includes(s))));
    I.g.forEach((ss, id) => {         // un groupe dans un autre qui a les mêmes objets n'en fait pas un de plus
      const c = I.ch.get(ss[0]), h = c.slice(0, c.indexOf(id)).reverse().find(x => I.g.has(x)), p = h && I.g.get(h);
      if (p && p.length === ss.length && p.every(s => ss.includes(s))) I.g.delete(id);
    });
    I.ch.forEach((c, s) => I.ch.set(s, c.filter(id => I.g.has(id))));
    return I;
  }
  const membres = id => (index().g.get(id) || []).slice();
  const entier = (id, ss) => { const l = index().g.get(id); return !!l && l.every(s => ss.includes(s)); };
  function de(e) {                    // les groupes d'un élément, du plus grand au plus petit : les siens, et ceux de ce qui le contient
    const x = index(), r = []; if (!x.g.size) return r;
    for (let p = e; p && p !== doc.body; p = p.parentElement) { const s = x.par.get(p); if (s) r.unshift(...x.ch.get(s).filter(id => !r.includes(id))); }
    return r;
  }
  const pareils = (a, b) => { let k = 0; while (k < a.length && a[k] === b[k]) k++; return k; };
  const garde = { i: null, k: null, r: {} };      // ce qui se déduit de la sélection en cours, demandé à chaque image : recompté seulement quand elle change
  function deSels(quoi, f) { const i = index(), k = sels.join("\n"); if (garde.i !== i || garde.k !== k) { garde.i = i; garde.k = k; garde.r = {}; } return quoi in garde.r ? garde.r[quoi] : garde.r[quoi] = f(); }
  function contexte(ss) {             // dans quels groupes on est entré : ceux qui contiennent tout ce qui est choisi, sauf celui qui l'est en entier
    if (!ss) return deSels("contexte", () => contexte(sels)).slice();
    const l = index().g.size ? ss.map(trouve).filter(Boolean).map(de) : []; if (!l.length) return [];
    const c = l.reduce((a, b) => a.slice(0, pareils(a, b))); if (c.length && entier(c[c.length - 1], ss)) c.pop(); return c;
  }
  function unite(e, C) {              // ce qu'un clic sur cet élément prend, une fois entré dans les groupes C : le groupe entier où il est, ou lui seul
    const p = enSurvol ? [] : de(e), k = pareils(C, p); return k < p.length ? membres(p[k]) : [selecteur(e)];      // en mode Survol, chaque objet a son survol à lui : le clic le prend seul
  }
  const bloc = e => { const p = de(e); return p[pareils(contexte(), p)] || null; };      // le groupe qui bouge d'un bloc avec cet élément : le plus grand où l'on n'est pas entré
  const complete = (ss, C) => { const r = []; ss.forEach(s => { const e = trouve(s); if (e) unite(e, C || []).forEach(x => { if (!r.includes(x)) r.push(x); }); }); return r; };      // un objet pris amène son groupe
  const principal = (ss, e) => { const s = e && selecteur(e); return ss.includes(s) ? s : ss.find(x => { const n = trouve(x); return n && e && n.contains(e); }) || ss[ss.length - 1] || null; };      // l'objet dont le volet montre les réglages : celui qu'on a visé, ou celui qui le contient
  function exact(ss) {                // le groupe que forment ces objets, tout juste ; rien : il en manque, ou il y en a d'autres
    if (!ss) return deSels("exact", () => exact(sels));
    if (ss.length < 2 || !index().g.size) return null;
    const c = ss.map(trouve).filter(Boolean).map(de).reduce((a, b) => a.slice(0, pareils(a, b))), id = c[c.length - 1], l = id ? membres(id) : [];
    return l.length === ss.length && l.every(s => ss.includes(s)) ? id : null;
  }
  function paquets(ss, C) {           // ce qui est choisi, par paquets qui bougent d'un bloc : [{ id, ss }] ; id : le groupe, rien pour un objet seul
    const c = C || contexte(), r = [], vus = new Set();
    ss.forEach(s => {
      if (vus.has(s)) return; const e = trouve(s), p = e ? de(e) : [], id = p[pareils(c, p)], u = id ? membres(id).filter(x => ss.includes(x)) : [], l = u.includes(s) ? u : [s];
      l.forEach(x => vus.add(x)); r.push({ id: l === u ? id : null, ss: l });
    }); return r;
  }
  const dansSels = ids => { const r = new Set(); sels.forEach(s => { const e = trouve(s); if (e) de(e).forEach(id => { if (!r.has(id) && entier(id, sels)) r.add(id); }); }); return [...r].filter(id => !ids || ids.includes(id)); };      // les groupes, petits et grands, choisis en entier

  /* ---------- choisir ---------- */
  function prends(ss, e) {            // ces objets-là, et plus rien d'autre
    finTexte(); jalonSel = null; sels = ss.slice(); sel = principal(sels, e); suitSurvol(); suitDevoile(); cote = "haut"; peint(); surveilleOrigine();
  }
  function descend(t) {               // un clic net sur ce qui est déjà choisi : dans le groupe choisi, on entre d'un cran ; parmi plusieurs objets, celui-là seul
    const C = contexte(), u = unite(t, C), tout = u.length > 1 && u.length === sels.length && u.every(s => sels.includes(s)), p = de(t);
    prends(tout ? unite(t, p.slice(0, pareils(C, p) + 1)) : u, t);
  }
  const dessus = () => { const C = contexte(), id = C[C.length - 1], x = id && index(); return id && sels.length && sels.every(s => (x.ch.get(s) || []).includes(id)) ? id : null; };      // le groupe où l'on est entré, si ce sont bien ses objets qui sont choisis
  function remonte() { const id = dessus(); if (!id) return false; prends(membres(id), trouve(sel)); return true; }
  let vise_ = null;                   // le groupe qu'un clic prendrait, sous la souris : c'est lui qui s'encadre
  function vise(e) {
    vise_ = null; if (!e || !index().g.size || enSurvol) return;
    const C = contexte(), p = de(e), k = pareils(C, p); if (k >= p.length) return;
    const id = entier(p[k], sels) ? p[k + 1] : p[k]; if (id && !entier(id, sels)) vise_ = id;
  }
  const viseGroupe = id => { vise_ = id || null; };
  function choisitGroupe(id, plus) {  // depuis les calques : le groupe entier ; plus : il s'ajoute à ce qui est choisi, ou s'en retire
    const l = membres(id), reste = sels.filter(s => !l.includes(s)), tout = entier(id, sels); if (!l.length) return;
    prends(!plus ? l : tout ? reste : reste.concat(l), plus && tout ? null : trouve(l[0]));
  }

  /* ---------- son nom ---------- */
  const nomDonne = id => { for (const s of membres(id)) { const n = ((P.el[s] || {}).grn || {})[id]; if (n) return n; } return ""; };
  const nom = id => nomDonne(id) || "Groupe";
  function renomme(id, v) {
    membres(id).forEach(s => { const it = P.el[s], n = Object.assign({}, it.grn); if (v) n[id] = v; else delete n[id]; if (Object.keys(n).length) it.grn = n; else delete it.grn; });
  }

  /* ---------- grouper, dégrouper ---------- */
  function ote(s, id) {               // cet objet quitte ce groupe, avec ce qui n'était noté que pour lui
    const it = P.el[s], c = notes(s).filter(x => x !== id); if (!it) return;
    if (c.length) it.grp = c.join("/"); else delete it.grp;
    if (it.grn) { delete it.grn[id]; if (!Object.keys(it.grn).length) delete it.grn; }
    chaqueGeo(it, g => { if (g.ga) { delete g.ga[id]; if (!Object.keys(g.ga).length) delete g.ga; } });
  }
  const menage = ids => new Set(ids).forEach(id => { const l = Object.keys(P.el).filter(s => notes(s).includes(id)); if (l.length < 2) l.forEach(s => ote(s, id)); });      // il ne reste qu'un objet : ce n'est plus un groupe
  function grouper() {
    const es = sels.map(s => ({ s, e: trouve(s) })).filter(x => x.e), l0 = es.filter(x => !estZone(x.e)), l = l0.filter(x => !l0.some(y => y !== x && y.e !== x.e && y.e.contains(x.e))).map(x => x.s);
    if (l.length < 2) { if (es.length) dit(l0.length < es.length ? "Une section ne se groupe pas : elle tient déjà ensemble tout ce qu'elle contient." : "Pour faire un groupe : choisir au moins deux objets (Maj + clic), puis ⌘G."); return; }
    if (exact(l)) { dit("Ces objets forment déjà un groupe."); return; }
    const x = index(), C = contexte(l), id = "g" + nouvelId(), partis = [];
    const neufs = l.map(s => { const p = x.ch.get(s) || [], garde = p.filter(i => !C.includes(i) && entier(i, l)); partis.push(...p.filter(i => !C.includes(i) && !garde.includes(i))); return p.filter(i => C.includes(i)).concat(id, garde); });
    l.forEach((s, k) => { const it = itemDe(s, true); notes(s).filter(i => !neufs[k].includes(i)).forEach(i => ote(s, i)); it.grp = neufs[k].join("/"); });      // pris dans un groupe sans ses voisins, un objet le quitte
    menage(partis); sels = l; sel = l.includes(sel) ? sel : l[l.length - 1]; rassemble(l); rendu(); valide(); peint();
    dit("Groupés : un clic les prend tous, un second clic entre dans le groupe.");
  }
  function degrouper() {              // d'un cran : les groupes choisis en entier se défont (ceux qu'ils contiennent restent) ; sinon, ce qui est choisi sort de son groupe
    const l = paquets(sels).filter(u => u.id); if (!l.length) { sortDuGroupe(); return; }
    const libres = l.flatMap(u => { const m = membres(u.id); m.forEach(s => ote(s, u.id)); return m; }); raccroche(libres); valide(); peint();
    dit(paquets(sels).some(u => u.id) ? "Dégroupés d'un cran : les groupes qui étaient dedans restent." : "Dégroupés : chaque objet se choisit seul de nouveau.");
  }
  function sortDuGroupe() {
    const id = dessus(); if (!id) return;
    const m = membres(id); sels.forEach(s => ote(s, id)); menage([id]); raccroche(m); valide(); peint(); dit(sels.length > 1 ? "Sortis du groupe" : "Sorti du groupe");
  }

  /* ---------- le cadre autour de plusieurs objets ---------- */
  let vif = null;                     // pendant un geste, le cadre tel que la souris le tient : { x, y : son milieu dans la page, w, h, ang }
  const prenable = (s, e) => !(estZone(e) || estSepSite(e) || sepTendu(s) || mediaDeFond(e));      // un séparateur tient au bord de sa section, un fond à sa bande : le cadre les laisse où ils sont
  const versPage = (x, y) => { const o = versScene(0, 0); return [(x - o.x) / zoom, (y - o.y) / zoom]; };
  const loin90 = (a, b) => { const d = (((a - b) % 90) + 90) % 90; return Math.min(d, 90 - d); };
  function angleNote(id) {            // l'angle gardé avec le groupe, dans la page ; null : il n'en a pas
    for (const s of membres(id)) { const v = (geoVu(s).ga || {})[id]; if (v) { const e = trouve(s), B = portee(e) ? tourBoites(e) : { a: 0, sens: 1 }; return norme(B.a * DEG + B.sens * v); } }
    return null;
  }
  function angleCommun(l, id) {       // l'angle du cadre, en degrés : celui de tous ses objets s'ils ont le même (à un quart de tour près), sinon celui du groupe, sinon tout droit
    const as = l.map(x => x.p.ang * DEG), a = as[0], tous = as.every(b => loin90(a, b) < 0.2), n = id ? angleNote(id) : null;
    if (n != null && (!tous || loin90(n, a) < 0.2)) return n;
    if (!tous) return 0;
    const r = as.every(b => Math.abs(norme(a - b)) < 0.2) ? norme(a) : (((a + 45) % 90) + 90) % 90 - 45; return Math.abs(r) < 0.05 ? 0 : r;
  }
  function coins({ s, e, p }, A) {    // les quatre coins de ce qu'un objet montre, dans la scène ; une ligne : ceux de son tracé
    const a = ajoutDe(s), L = a && a.type === "ligne" ? boiteLigne(a.data) : null;
    if (L) return [[L[0], L[1]], [L[2], L[1]], [L[2], L[3]], [L[0], L[3]]].map(vueLigne(s).vers);
    if (!A) { const r = rectPage(e), u = versScene(r.l, r.t), v = versScene(r.r, r.b); return [[u.x, u.y], [v.x, v.y]]; }
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const q = pointDe(p, x, y); return [q.x, q.y]; });
  }
  function cadreDe(ss, id) {          // { id, l : ce qu'il entoure, p : lui, dit comme repere() } ; rien quand il n'y a pas deux objets à entourer
    const l = []; ss.forEach(s => { const e = trouve(s); if (!e || !prenable(s, e)) return; const p = repere(e); if (!p.rien && !p.coupe) l.push({ s, e, p }); });
    if (l.length < 2) return null;
    const A = angleCommun(l, id), c = Math.cos(A / DEG), n = Math.sin(A / DEG); let g = Infinity, h = Infinity, d = -Infinity, b = -Infinity;
    l.forEach(x => coins(x, A).forEach(([X, Y]) => { const u = X * c + Y * n, v = Y * c - X * n; g = Math.min(g, u); d = Math.max(d, u); h = Math.min(h, v); b = Math.max(b, v); }));
    const u = (g + d) / 2, v = (h + b) / 2;
    return { id, l, p: { cx: u * c - v * n, cy: u * n + v * c, w: (d - g) / zoom, h: (b - h) / zoom, ang: A / DEG, ech: 1, rien: false } };
  }
  const aPart = () => enSurvol || !!enTexte || outil === "pousser" || outil === "decouper";      // là, chaque objet garde son cadre
  function vue() {                    // ce que le calque de sélection dessine : { G : le cadre d'ensemble, autour : le groupe où l'on est entré, V : le groupe sous la souris }
    if (aPart()) return {};
    const id = exact(), G = sels.length > 1 ? cadreDe(sels, id) : null, C = contexte(), d = C[C.length - 1], autour = d ? cadreDe(membres(d), d) : null, V = vise_ && !(depart && depart.bouge) && bouclier.hidden ? cadreDe(membres(vise_), vise_) : null;
    if (G) {
      if (vif) { const q = versScene(vif.x, vif.y); Object.assign(G.p, { cx: q.x, cy: q.y, w: vif.w, h: vif.h, ang: vif.ang }); }
      G.ver = G.l.every(x => verrou(x.s)); G.nom = id ? nomDonne(id) || `Groupe · ${sels.length} objets` : `${sels.length} objets`;
    }
    if (autour) autour.nom = nom(d);
    if (V) V.nom = nom(vise_);
    return { G, autour, V };
  }
  const signe = ({ G, autour, V }) => [G, autour, V].map(x => x && [x.p, x.nom, x.ver]);
  function peintCadre(G) {            // le cadre d'ensemble et ses poignées
    const m = margeCadre(G.p, { type: "groupe" }), b = boite(G.p, "gr-ens" + (G.ver ? " verrou" : ""), (G.ver ? "🔒 " : "") + G.nom, m); if (G.ver) return;
    const pose = (c, x, y, titre, fn) => { const h = document.createElement("i"); h.className = "poignee " + c; if (x != null) { h.style.left = x + "%"; h.style.top = y + "%"; } h.title = titre; h.addEventListener("mousedown", ev => { if (!ev.button) fn(ev); }); b.appendChild(h); };
    POIGNEES.forEach(([c, hx, hy]) => { if ((hx && !hy && G.p.w < 1) || (hy && !hx && G.p.h < 1)) return; pose(c, (hx + 1) * 50, (hy + 1) * 50, hx && hy ? "Agrandir l'ensemble (Maj : sans garder les proportions)" : "Étirer l'ensemble dans ce sens", ev => tire(ev, G, hx, hy)); });
    pose("rot", null, null, "Tourner l'ensemble (Maj : par pas de 15°)", ev => tourne(ev, G));
    if (m) pose("depl", null, null, "Déplacer", deplacePoignee);
  }

  /* ---------- le début d'un geste ---------- */
  const SANS_ECRITURE = /^(IMG|VIDEO|SVG|CANVAS|PICTURE|IFRAME|INPUT|TEXTAREA|SELECT|HR|OBJECT|EMBED|AUDIO)$/i;
  function genreDe(e, a) {            // comment il grandit. texte : ses lettres, sa hauteur suit · bouton, cadre, boite : sa largeur et sa hauteur · galerie : sa largeur, sa hauteur suit · bloc : tout d'une pièce, par l'échelle
    if (a) return /^(texte|bouton|boite)$/.test(a.type) ? a.type : !hautAuto(a) ? "cadre" : a.type === "galerie" ? "galerie" : "bloc";
    return SANS_ECRITURE.test(e.tagName) ? "cadre" : texteDirect(e) ? "texte" : "bloc";
  }
  function releve(s) {                // un objet, tel qu'il est au début du geste
    const e = trouve(s), a = ajoutDe(s), g = geoDe(s, true); rebase(s);
    const cs = win.getComputedStyle(e), nb = k => parseFloat(cs[k]) || 0, juste = (k, v) => { const n = cs.boxSizing === "border-box" ? parseFloat(cs[k]) : NaN; return Math.abs(n - v) <= 1 ? n : v; };      // la vraie largeur, avec ses fractions de pixel (offsetWidth les arrondit)
    const ec = cs.scale && cs.scale !== "none" ? Math.abs(parseFloat(cs.scale)) || 1 : 1, x = { s, e, a, g, g0: copie(g), genre: genreDe(e, a), fs: nb("fontSize") || 16, sc: g.sc == null ? ec : g.sc, rot: g.rot != null ? g.rot : angleDe(cs.rotate) * DEG };
    x.lh = parseFloat(cs.lineHeight) / x.fs || 0; x.ligne = parseFloat(cs.lineHeight) || x.fs * 1.2;
    x.marges = ["Top", "Right", "Bottom", "Left"].map(k => nb("padding" + k));
    x.al = /right|end/.test(cs.textAlign) ? 1 : /center/.test(cs.textAlign) ? 0 : -1;
    x.taille = (w, h) => { x.w = juste("width", w); x.h = juste("height", h); x.mono = x.h - x.marges[0] - x.marges[2] < x.ligne * 1.6; };
    return x;
  }
  function prise(ss, F, ang) {        // F : le point qui ne bouge pas, dans la page ; ang : l'angle du cadre, en radians
    const T = { F, ang, neufs: ss.filter(s => !P.el[s]), dedans: [] };
    T.l = ss.map(s => {
      const x = releve(s), p = repere(x.e), B = portee(x.e) ? tourBoites(x.e) : { sens: 1 }; x.taille(p.w, p.h); [x.cx, x.cy] = versPage(p.cx, p.cy);
      Object.assign(x, { ang: p.ang, sens: B.sens, M: matPage(x.e), droit: !ang && Math.abs(p.ang) < 1e-4 && Math.abs(p.ech - 1) < 1e-4 && !portee(x.e) && !x.e.__mepLoupe });
      if (x.genre === "boite") dedans(T, x);
      return x;
    });
    sansTemoin(() => T.l.concat(T.dedans).forEach(x => { if (x.genre === "texte" && x.w) etudie(x); }));
    return T;
  }
  function essaie(e, f) {             // f(pose) : pose(propriété, valeur) essaie un style sur l'objet même ; tout est remis ensuite
    const st = e.getAttribute("style"); f((k, v) => e.style.setProperty(k, v, "important")); if (st == null) e.removeAttribute("style"); else e.setAttribute("style", st);
  }
  function sansTemoin(f) {            // ces essais ne sont pas des animations du gabarit : l'observateur d'elements-site.js ne les compte pas
    const o = doc.__mepScripts; if (o && o.takeRecords) noteScripts(o.takeRecords()); f(); if (o && o.takeRecords) o.takeRecords();
  }
  const seul = pose => { pose("min-height", "0"); pose("height", "auto"); pose("align-self", "start"); };      // la hauteur de ses lignes, et rien d'autre
  function etudie(x) {                // un texte : ses lettres suivent-elles toutes sa taille ? Sa hauteur suit-elle ses lignes, ou lui est-elle donnée (x.tenu : le réglage qui la tient) ?
    const e = x.e, l = [...e.querySelectorAll("*")].filter(n => MEDIA.test(n.tagName) || texteDirect(n)), taille = n => parseFloat(win.getComputedStyle(n)[MEDIA.test(n.tagName) ? "width" : "fontSize"]);
    essaie(e, pose => {
      if (l.length) { const t = l.map(taille); pose("font-size", x.fs * 2 + "px"); if (l.some((n, i) => t[i] && Math.abs(taille(n) / t[i] - 2) > 0.02)) { x.genre = "bloc"; return; } pose("font-size", x.fs + "px"); }      // un mot, un dessin à taille fixe dedans : tout grandit d'une pièce
      const h = e.offsetHeight, change = (k, v) => { pose(k, v); return Math.abs(e.offsetHeight - h) > 0.5; };
      x.tenu = change("min-height", "0") ? "minh" : change("height", "auto") ? "h" : ""; seul(pose); x.hn = e.offsetHeight;
    });
  }
  function dedans(T, hote) {          // ce qu'une boîte contient grandit avec elle : sa place se compte dans la boîte, depuis son bord intérieur
    const b = hote.e; hote.W = b.clientWidth; hote.H = b.clientHeight; hote.bw = b.offsetWidth - b.clientWidth; hote.bh = b.offsetHeight - b.clientHeight;
    enfantsBoite(hote.s).forEach(a => {
      const s = cleAjout(a), e = trouve(s); if (!e || !P.el[s]) return;
      const x = releve(s); x.hote = hote; x.vu = !!e.offsetWidth && !!hote.W;
      if (x.vu) { const q = placeEnBoite(e); x.taille(e.offsetWidth, e.offsetHeight); Object.assign(x, { cx: q.x, cy: q.y, M: matDe(e) }); x.droit = x.M.every((v, i) => Math.abs(v - (i % 3 ? 0 : 1)) < 1e-4); }
      T.dedans.push(x); if (a.type === "boite") dedans(T, x);
    });
  }
  const matPage = e => { const z = zoomDe(e); return fois(matBoites(e), matDe(e)).map(v => v * z); };      // ce que deviennent dans la page un pas à droite et un pas en bas dans l'objet
  const remise = x => { for (const k in x.g) delete x.g[k]; Object.assign(x.g, copie(x.g0)); };

  /* ---------- agrandir ---------- */
  const ancre = (x, f) => x.genre === "texte" ? [x.al, -1] : x.genre === "galerie" || (x.genre === "bloc" && !f) ? [-1, -1] : [0, 0];      // le point qui doit tomber juste : un texte tient par le haut et par le côté où il est aligné, le reste par son milieu
  function regle(x, w, h, kw, kh, f, txt) {      // la taille d'un objet. f : tout grandit d'autant (0 : l'ensemble s'étire dans un seul sens) ; txt : les écritures aussi
    const g = x.g, r = x.droit ? Math.round : dixieme, mini = x.a && x.a.type === "ligne" ? 1 : 4, au = v => Math.max(mini, r(v)), libre = !!(x.a && g.h != null) || x.tenu || /^(cadre|bouton|boite)$/.test(x.genre);
    if (x.genre === "bloc" && f) { g.sc = +(x.sc * f).toFixed(3); if (g.sc === 1) delete g.sc; return; }
    if (f && txt && /^(texte|bouton)$/.test(x.genre)) {
      g.fs = Math.max(1, dixieme(x.fs * f)); const k = g.fs / x.fs;
      if (g.lh == null && x.lh) g.lh = +x.lh.toFixed(3);      // l'interligne du gabarit, souvent en pixels, grandit avec les lettres
      if (g.pad != null) g.pad = dixieme(g.pad * k);
      ["pt", "pr", "pb", "pl"].forEach((m, i) => { if (g[m] != null || (g.pad == null && x.marges[i] > 0)) g[m] = dixieme(x.marges[i] * k); });
      if (x.genre === "texte") { g.w = x.mono ? Math.ceil(x.w * k - 0.05) : Math.ceil(x.w * k * 10 - 0.5) / 10; if (x.tenu) g[x.tenu] = r(x.h * k); ["h", "minh"].forEach(m => { if (x.g0[m] != null) g[m] = r(x.g0[m] * k); }); return; }      // la largeur suit les lettres au plus juste : les mots passent à la ligne aux mêmes endroits
    }
    if (Math.abs(kw - 1) > 1e-4) g.w = au(w);
    if (Math.abs(kh - 1) > 1e-4) { if (libre || g.h != null) g.h = au(h); if (g.minh != null) g.minh = r(g.minh * kh); }
    if (g.hp) { g.h = au(h); g.hl = g.w; }      // sa hauteur suit sa largeur : elle se note pour la largeur qu'il a maintenant
  }
  function memesLignes(x) {           // un arrondi des lettres ne doit ni faire descendre un mot, ni en faire remonter : la largeur s'ajuste de quelques pixels. Rend vrai s'il a changé un réglage
    if (x.genre !== "texte") return false;
    const e = x.e, k = x.g.fs / x.fs, w = x.g.w; let change = false;
    essaie(e, pose => {
      seul(pose); const ecart = d => { if (d != null) pose("width", w + d + "px"); return (e.offsetHeight - x.hn * k) / (x.ligne * k); }, e0 = ecart(), sens = e0 > 0 ? 1 : -1; if (Math.abs(e0) < 0.5) return;
      for (let d = 1, non = 0; d <= Math.max(4, w * (sens > 0 ? 0.15 : 0.04)); d *= 2) {
        const n = ecart(sens * d);
        if (Math.abs(n) < 0.5) { for (let i = 0; i < 3 && d - non > 1; i++) { const m = (d + non) / 2; if (Math.abs(ecart(sens * m)) < 0.5) d = m; else non = m; } x.g.w = dixieme(w + sens * d); change = true; return; }
        if (n * sens < 0) return; non = d;      // trop loin : il n'y a pas de bonne largeur
      }
    });
    if (x.mono && !x.a && !x.tenu && !change && Math.abs(e.offsetHeight - x.h * k) >= 1.5) { x.g.h = Math.round(x.h * k); change = true; }      // un bouton du site, aussi haut que sa rangée : sa hauteur se note
    return change;
  }
  function applique(T, fx, fy, txt) { // l'ensemble, fx fois plus large et fy fois plus haut que quand le geste a commencé
    const f = fx === fy ? fx : 0, c = Math.cos(T.ang), n = Math.sin(T.ang), [X0, Y0] = T.F, tous = T.l.concat(T.dedans);
    const va = (x, y) => { const u = ((x - X0) * c + (y - Y0) * n) * fx, v = ((y - Y0) * c - (x - X0) * n) * fy; return [X0 + u * c - v * n, Y0 + u * n + v * c]; };
    const coin = (w, h, [i, j], cx, cy, M) => [cx + M[0] * i * w / 2 + M[2] * j * h / 2, cy + M[1] * i * w / 2 + M[3] * j * h / 2], bord = ([g, h, d, b], [i, j]) => [i < 0 ? g : i ? d : (g + d) / 2, j < 0 ? h : j ? b : (h + b) / 2];
    tous.forEach(remise); if (fx === 1 && fy === 1) { rendu(); return; }
    T.l.forEach(x => {
      const a = x.ang - T.ang, ca = Math.cos(a), na = Math.sin(a), kw = f || Math.hypot(fx * ca, fy * na), kh = f || Math.hypot(fx * na, fy * ca), u = ancre(x, f);
      if (x.droit && !(x.genre === "bloc" && f)) {      // droit dans un cadre droit : ses bords avancent de pixels entiers, et ce qui se touchait se touche encore
        const de_ = (v, o, k) => v + Math.round((k - 1) * (v - o)), b = [de_(x.cx - x.w / 2, X0, fx), de_(x.cy - x.h / 2, Y0, fy), de_(x.cx + x.w / 2, X0, fx), de_(x.cy + x.h / 2, Y0, fy)];
        regle(x, b[2] - b[0], b[3] - b[1], kw, kh, f, txt); x.but = bord(b, u);
      } else {
        regle(x, x.w * kw, x.h * kh, kw, kh, f, txt); x.but = va(...coin(x.w, x.h, u, x.cx, x.cy, x.M));
        if (!f) { const r = norme(dixieme(x.rot + x.sens * (Math.atan2(fy * na, fx * ca) - a) * DEG)); if (Math.abs(norme(r - x.rot)) > 0.05) met(x.g, "rot", r); }      // penché, il se couche ou se redresse avec l'ensemble qu'on étire
      }
    });
    if (f) T.dedans.forEach(x => {    // les boîtes grandissent d'un même pas dans les deux sens : ce qu'elles contiennent aussi
      const H = x.hote, g = x.g, W1 = (H.g.w != null ? H.g.w : H.w * f) - H.bw, H1 = (H.g.h != null ? H.g.h : H.h * f) - H.bh, kx = W1 / (H.W || 1), ky = H1 / (H.H || 1), u = ancre(x, f);
      if (!x.vu) { ["x", "y", "w", "h", "fs", "wl", "hl", "minh"].forEach(k => { if (g[k] != null) g[k] = dixieme(g[k] * f); }); return; }      // masqué sur cet appareil : rien à mesurer
      if (x.droit && x.genre !== "bloc") { const b = [x.cx - x.w / 2, x.cy - x.h / 2, x.cx + x.w / 2, x.cy + x.h / 2].map((v, i) => Math.round(v * (i % 2 ? ky : kx))); regle(x, b[2] - b[0], b[3] - b[1], f, f, f, txt); x.but = bord(b, u); }
      else { regle(x, x.w * f, x.h * f, f, f, f, txt); const q = coin(x.w, x.h, u, x.cx, x.cy, x.M); x.but = [q[0] * kx, q[1] * ky]; }
      if (g.acc === "e" && g.wl != null) { g.wl = Math.round(W1); if (g.w == null) g.w = Math.round(x.w * f); }
    });
    const l = f ? tous.filter(x => !x.hote || x.vu) : T.l;
    l.forEach(x => {                  // où il doit être si sa taille devient bien celle qu'on lui donne : vrai du premier coup pour un objet ajouté
      const g = x.g, sc = x.genre === "bloc" && f, w = sc || g.w == null ? x.w : g.w, h = sc ? x.h : x.genre === "texte" ? (f && txt ? x.h * g.fs / x.fs : x.h) : g.h == null ? x.h : g.h, [i, j] = ancre(x, f), k = sc ? f : 1;
      const cx = x.but[0] - k * (x.M[0] * i * w + x.M[2] * j * h) / 2 - x.cx, cy = x.but[1] - k * (x.M[1] * i * w + x.M[3] * j * h) / 2 - x.cy, d = x.hote ? [cx, cy] : versPlace(x.e, cx, cy);
      place(x, d[0] - (w - x.w) / 2, d[1] - (h - x.h) / 2);
    });
    rendu(); let change = false;
    if (f && txt) sansTemoin(() => l.forEach(x => { if (memesLignes(x)) change = true; }));
    if (change) rendu();
    rattrapeTout(l, x => {
      const u = ancre(x, f), e = x.e;
      if (x.hote) { const o = placeEnBoite(e), q = coin(e.offsetWidth, e.offsetHeight, u, o.x, o.y, matDe(e)); return [x.but[0] - q[0], x.but[1] - q[1]]; }
      const p = repere(e), o = versPage(p.cx, p.cy), q = coin(p.w, p.h, u, o[0], o[1], matPage(e)); return versPlace(e, x.but[0] - q[0], x.but[1] - q[1]);
    });
  }
  const place = (x, dx, dy) => { const r = x.droit ? Math.round : dixieme; met(x.g, "x", r((x.g.x || 0) + dx)); met(x.g, "y", r((x.g.y || 0) + dy)); };
  function rattrapeTout(l, ecart) {      // un morceau du site suit ce qui l'entoure (il recentre, il pousse, il penche) : ce qui n'est pas tombé juste est mesuré, puis corrigé. ecart(x) : le chemin qui reste, dans ses unités à lui
    let avant = Infinity;
    for (let n = 0; n < 4; n++) {
      const ds = l.map(ecart), pire = Math.max(0, ...ds.map(d => Math.hypot(d[0], d[1])));
      if (pire <= 0.8 || pire >= avant * 0.7) return;
      l.forEach((x, i) => { if (Math.hypot(...ds[i]) > 0.55) place(x, ds[i][0], ds[i][1]); }); rendu(); avant = pire;
    }
  }
  const prises = l => l.filter(x => !verrou(x.s) && !l.some(y => y !== x && !verrou(y.s) && y.e !== x.e && y.e.contains(x.e))).map(x => x.s);      // ce que le geste emmène : ni ce qui est verrouillé, ni ce qu'un autre emmène déjà
  function finGeste(T, rien) {
    if (rien) { T.neufs.forEach(s => { if (P.el[s] && vide(P.el[s])) delete P.el[s]; }); return; }      // revenu au départ : un objet jamais réglé le reste
    let n = 0; T.l.forEach(x => { if (x.a && x.a.type === "ligne" && recadreLigne(x.s)) n++; }); if (n) rendu();
    if (accroches(T.l.map(x => x.s))) rendu();
  }
  function tire(ev, G, hx, hy) {      // une poignée du cadre. Un coin : tout du même pas (Maj : librement) ; un côté : dans ce sens seulement
    const p = G.p, w0 = p.w, h0 = p.h, A = p.ang, c = Math.cos(A), n = Math.sin(A), ss = prises(G.l), o = pointDe(p, -hx, -hy), F = versPage(o.x, o.y), M = versPage(p.cx, p.cy), L = M[0] - w0 / 2, H = M[1] - h0 / 2; let T = null, fx = 1, fy = 1;
    if (!ss.length) return;
    prepareAimants(G.l.map(x => x.e));
    geste(ev, (dx, dy, e) => {
      if (!T) { if (Math.hypot(dx, dy) < 2) return; T = prise(ss, F, A); }
      let lx = (dx * c + dy * n) / zoom, ly = (dy * c - dx * n) / zoom; const uni = hx && hy && !e.shiftKey, aim = !A && !(e.metaKey || e.ctrlKey); guides = [];
      const colle = (w, h) => aimante({ l: hx < 0 ? L + w0 - w : L, r: hx < 0 ? L + w0 : L + w, t: hy < 0 ? H + h0 - h : H, b: hy < 0 ? H + h0 : H + h }, { x: hx < 0 ? ["l"] : hx > 0 ? ["r"] : [], y: hy < 0 ? ["t"] : hy > 0 ? ["b"] : [] });
      if (uni) {                      // le coin suit la diagonale du cadre ; un seul des deux bords s'aimante, le plus proche de son repère
        let f = 1 + (hx * lx * w0 + hy * ly * h0) / (w0 * w0 + h0 * h0 || 1);
        if (aim) { const m = colle(w0 * f, h0 * f), X = m.lignes.filter(l => l.x != null), Y = m.lignes.filter(l => l.y != null), kx = X.length && w0 ? hx * m.dx / w0 : null, ky = Y.length && h0 ? hy * m.dy / h0 : null; if (kx != null && (ky == null || Math.abs(kx) <= Math.abs(ky))) { f += kx; guides = X; } else if (ky != null) { f += ky; guides = Y; } }
        fx = fy = Math.max(f, Math.min(1, 16 / Math.max(w0, h0)));
      } else {
        if (aim) { const m = colle(w0 + hx * lx, h0 + hy * ly); lx += m.dx; ly += m.dy; guides = m.lignes; }
        fx = hx ? Math.max(8, w0 + hx * lx) / w0 : 1; fy = hy ? Math.max(8, h0 + hy * ly) / h0 : 1; if (fx === fy && fx !== 1) fy += 1e-9;
      }
      applique(T, fx, fy, uni && OPT.txt !== "non");
      const w = w0 * fx, h = h0 * fy, u = hx * w / 2, v = hy * h / 2; vif = { x: F[0] + u * c - v * n, y: F[1] + u * n + v * c, w, h, ang: A }; champs();
      const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: `${Math.round(w)} × ${Math.round(h)}` };
    }, () => { vif = null; if (T) finGeste(T, fx === 1 && fy === 1); });
  }

  /* ---------- tourner ---------- */
  const anglesDe = ids => ids.map(id => { const c = cadreDe(membres(id), id); return [id, c ? c.p.ang * DEG : angleNote(id) || 0]; });      // où en est chaque groupe, avant de tourner
  function pivote(T, d, ids) {        // l'ensemble tourné de d degrés autour de T.F ; ids : [[groupe, son angle avant], …], pour que le cadre de chacun reste tourné avec lui
    const r = d / DEG, c = Math.cos(r), n = Math.sin(r); T.l.forEach(remise);
    if (norme(d)) T.l.forEach(x => {
      const X = x.cx - T.F[0], Y = x.cy - T.F[1], g = x.g; x.droit = false; x.but = [T.F[0] + X * c - Y * n, T.F[1] + X * n + Y * c];
      place(x, ...versPlace(x.e, x.but[0] - x.cx, x.but[1] - x.cy)); met(g, "rot", norme(dixieme(x.rot + x.sens * d)));
      const B = portee(x.e) ? tourBoites(x.e) : { a: 0, sens: 1 }, ga = {}; ids.forEach(([id, a]) => { if (notes(x.s).includes(id)) { const v = norme(dixieme(B.sens * (a + d - B.a * DEG))); if (v) ga[id] = v; } });
      if (Object.keys(ga).length || g.ga) { g.ga = Object.assign({}, g.ga, ga); ids.forEach(([id]) => { if (!ga[id]) delete g.ga[id]; }); if (!Object.keys(g.ga).length) delete g.ga; }
    });
    rendu(); if (norme(d)) rattrapeTout(T.l, x => { const p = repere(x.e), o = versPage(p.cx, p.cy); return versPlace(x.e, x.but[0] - o[0], x.but[1] - o[1]); });
  }
  function tourne(ev, G) {
    const s = scene.getBoundingClientRect(), p = G.p, A0 = p.ang * DEG, a0 = Math.atan2(ev.clientY - s.top - p.cy, ev.clientX - s.left - p.cx), F = versPage(p.cx, p.cy), ss = prises(G.l), ids = anglesDe(dansSels()); let T = null, A = A0; if (!ss.length) return;
    geste(ev, (dx, dy, e) => {
      if (!T) { if (Math.hypot(dx, dy) < 2) return; T = prise(ss, F, p.ang); }
      A = norme(A0 + (Math.atan2(e.clientY - s.top - p.cy, e.clientX - s.left - p.cx) - a0) * DEG);
      if (e.shiftKey) A = norme(Math.round(A / 15) * 15); else if (!(e.metaKey || e.ctrlKey)) { const pres = Math.round(A / 45) * 45; if (Math.abs(A - pres) < 3) A = norme(pres); }      // s'arrête sur l'horizontale, la verticale, les diagonales
      A = dixieme(A); pivote(T, A - A0, ids); vif = { x: F[0], y: F[1], w: p.w, h: p.h, ang: A / DEG }; champs();
      const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: A + "°" };
    }, () => { vif = null; if (T) finGeste(T, !norme(A - A0)); });
  }

  /* ---------- l'ensemble, dans le volet : ens.x, ens.y, ens.w, ens.h, ens.rot, ens.nom ---------- */
  function sol(e) {                   // d'où se compte la place d'un objet : le coin haut gauche de sa section, ou le bord intérieur de sa boîte, même penchée. de : de la page à là ; vers : l'inverse
    const z = zoomDe(e);
    if (portee(e)) { const M = matBoites(e), T = tourBoites(e), n = placeEnBoite(e), r = rectPage(e), q = defaitMat(M, (r.l + r.r) / 2 / z, (r.t + r.b) / 2 / z), dx = q[0] - n.x, dy = q[1] - n.y; return { de: (X, Y) => { const v = defaitMat(M, X / z, Y / z); return [v[0] - dx, v[1] - dy]; }, vers: (x, y) => vaMat(M, x + dx, y + dy).map(v => v * z), k: T.k * z, a: T.a, sens: T.sens }; }
    const S = zoneAccroche(selecteur(e)) || sectionDe(e) || doc.body, r = rectPage(S); return { de: (X, Y) => [(X - r.l) / z, (Y - r.t) / z], vers: (x, y) => [r.l + x * z, r.t + y * z], k: z, a: 0, sens: 1 };
  }
  function ens() {                    // la place, la taille et l'angle de ce qui est choisi, comme le volet les montre ; null : rien à montrer ensemble
    const G = sels.length > 1 && !aPart() ? cadreDe(sels, exact()) : null; if (!G) return null;
    const o = sol(G.l[0].e), c = o.de(...versPage(G.p.cx, G.p.cy)), w = G.p.w / o.k, h = G.p.h / o.k;
    return { G, o, x: c[0] - w / 2, y: c[1] - h / 2, w, h, rot: norme(o.sens * (G.p.ang - o.a) * DEG) };
  }
  function lis(k) { if (/^rg\./.test(k)) return Ranger.lis(k.slice(3)); if (k === "nom") { const id = exact(); return id ? nomDonne(id) : ""; } const q = ens(); return !q ? undefined : k === "rot" ? dixieme(q.rot) || undefined : Math.round(q[k]); }
  let socle = null;                   // d'où part la valeur qu'on change : pendant qu'on balaie une case, tout se recompte depuis là
  function ecris(k, v) {
    if (/^rg\./.test(k)) { Ranger.ecris(k.slice(3), v); return; }      // la figure où ils sont rangés (plus-ranger-volet.js)
    if (k === "nom") { const id = exact(); if (id) renomme(id, String(v || "").trim()); return; }
    if (v === undefined) { if (k !== "rot") return; v = 0; }
    const cle = [k, appareil, sels.join("\n")].join("|");
    if (!socle || socle.cle !== cle || socle.dernier !== dernier || socle.P !== P) {
      const q = ens(), ss = q ? prises(q.G.l) : []; if (!ss.length) return;
      const u = k === "rot" ? { x: q.G.p.cx, y: q.G.p.cy } : pointDe(q.G.p, -1, -1); socle = { cle, dernier, P, q, ids: anglesDe(dansSels()), T: prise(ss, versPage(u.x, u.y), q.G.p.ang) };      // la taille se change depuis le coin haut gauche, l'angle autour du milieu
    }
    const { q, T, ids } = socle;
    if (k === "x" || k === "y") {
      const c = [q.x, q.y], a = q.o.vers(...c); c[k === "x" ? 0 : 1] = v; const b = q.o.vers(...c); T.l.forEach(remise); T.l.forEach(x => place(x, ...versPlace(x.e, b[0] - a[0], b[1] - a[1]))); return;
    }
    if (k === "rot") { pivote(T, q.o.sens * (v - q.rot), ids); return; }
    const f = Math.max(8, v) / (q[k] || 1), tout = OPT.propEns !== 0; applique(T, tout || k === "w" ? f : 1, tout || k === "h" ? f : 1, tout && OPT.txt !== "non");
  }
  const motPlace = () => { const q = ens(); return q ? `${Math.round(q.x)} ; ${Math.round(q.y)}` : ""; };      // la place de l'ensemble, sous la souris
  function pose() { Ranger.pose(); const T = socle && socle.T; socle = null; if (T) finGeste(T); }      // la valeur est choisie
  function retourne(axe) {            // l'ensemble en miroir : x, de gauche à droite ; y, de haut en bas. Les écritures changent de place, pas de sens
    const q = ens(), ss = q ? prises(q.G.l) : []; if (!ss.length) return;
    const A = q.G.p.ang, T = prise(ss, versPage(q.G.p.cx, q.G.p.cy), A), c = Math.cos(A), n = Math.sin(A), m = axe === "x" ? "mh" : "mv";
    const bascule = g => { if (g[m]) delete g[m]; else g[m] = true; }, feuilles = B => enfantsBoite(B).forEach(a => { const s = cleAjout(a); if (a.type === "boite") feuilles(s); else if (P.el[s] && !SE_RETOURNE.test(a.type)) bascule(geoDe(s, true)); });
    T.l.forEach(x => {
      const X = x.cx - T.F[0], Y = x.cy - T.F[1], u = (X * c + Y * n) * (axe === "x" ? -1 : 1), v = (Y * c - X * n) * (axe === "x" ? 1 : -1); x.droit = false; x.but = [T.F[0] + u * c - v * n, T.F[1] + u * n + v * c];
      place(x, ...versPlace(x.e, x.but[0] - x.cx, x.but[1] - x.cy));
      const B = portee(x.e) ? tourBoites(x.e) : { a: 0, sens: 1 }, r = norme(dixieme(B.sens * (norme(2 * (A - x.ang) * DEG)) + x.rot)); if (Math.abs(r - x.rot) > 0.01) met(x.g, "rot", r);
      if (x.a ? SE_RETOURNE.test(x.a.type) : /^(IMG|VIDEO|SVG|PICTURE|CANVAS)$/i.test(x.e.tagName)) bascule(x.g); if (x.genre === "boite") feuilles(x.s);      // une boîte se retourne avec ce qu'elle contient, sauf ses écritures
    });
    rendu(); rattrapeTout(T.l, x => { const p = repere(x.e), o = versPage(p.cx, p.cy); return versPlace(x.e, x.but[0] - o[0], x.but[1] - o[1]); });
    finGeste(T); valide(); peint();
  }
  const SE_RETOURNE = /^(image|forme|ligne|symbole|film|boite|survol)$/;
  const titre = id => id ? nomDonne(id) || "Groupe" : `${sels.length} objets choisis`;
  function volet() {                  // plusieurs objets choisis : ce qui se règle d'un bloc
    const id = exact(), q = ens(), us = paquets(sels).length, B1 = boiteDe(sels[0]), ou = Zones.est(B1) ? Zones.son(B1) : B1 ? "sa boîte" : "";
    return groupe("plusieurs", id ? "Groupe" : "Tous ensemble", (id ? champ("Nom", "ens.nom", "Groupe") : "") + rangDansBoite()
      + `<div class="barre6">${[["g", "⇤", "à gauche"], ["c", "↔", "au centre"], ["d", "⇥", "à droite"], ["h", "⤒", "en haut"], ["m", "↕", "au milieu"], ["b", "⤓", "en bas"]].map(x => `<button data-act="aligne" data-v="${x[0]}" title="Aligner ${x[2]} ${us > 1 ? "de la sélection" : "de " + (ou || "sa zone")}">${x[1]}</button>`).join("")}</div>`
      + (q ? num("Position →", "ens.x", { u: "px", aide: `Le bord gauche de l'ensemble, depuis celui de ${ou || "sa section"}` }) + num("Position ↓", "ens.y", { u: "px", aide: `Le haut de l'ensemble, depuis celui de ${ou || "sa section"}` })
        + num("Largeur", "ens.w", { u: "px" }) + num("Hauteur", "ens.h", { u: "px" }) + cocheAct("propEns", OPT.propEns !== 0, "Garder les proportions, écritures comprises")
        + (sels.every(s => zoneAccroche(s)) ? reglagesAccroche() : "")
        + num("Rotation", "ens.rot", { min: -180, max: 180, pas: 0.5, u: "°" }) + actes("Retourner", "retourne", [["x", "↔", "En miroir, de gauche à droite. Les écritures changent de place, pas de sens"], ["y", "↕", "En miroir, de haut en bas. Les écritures changent de place, pas de sens"]]) : "")
      + actes("Plan", "plan", [["avant", "⤒", "Premier plan (⇧⌘↑)"], ["devant", "↑", "Avancer d'un cran (⌘↑)"], ["derriere", "↓", "Reculer d'un cran (⌘↓)"], ["arriere", "⤓", "Arrière-plan (⇧⌘↓)"]])
      + (us > 1 ? actes("Répartir", "repartit", [["x", "↔ en largeur", "Écarts égaux de gauche à droite"], ["y", "↕ en hauteur", "Écarts égaux de haut en bas"]]) + actes("Même taille", "meme", [["w", "Largeur"], ["h", "Hauteur"], ["wh", "Les deux"]]) : "") + Ranger.volet()
      + `<div class="outils">${id ? "" : bouton("grouper", "Grouper (⌘G)")}${dansSels().length ? bouton("degrouper", "Dégrouper") : dessus() ? bouton("degrouper", "Sortir du groupe") : ""}</div>`
      + `<p class="petit">${id ? "Un second clic sur un objet du groupe entre dedans et le choisit seul ; Échap revient au groupe." : "Groupés, ils se choisissent d'un clic et tiennent en un seul calque."}</p>`, true);
  }

  /* ---------- ranger, par paquets : un groupe entier compte pour un ---------- */
  const deplace = (ss, dx, dy) => ss.forEach(s => { const g = geoDe(s, true), r = ss.length > 1 ? dixieme : Math.round, [px, py] = versPlace(trouve(s), dx, dy); g.x = r((g.x || 0) + px); g.y = r((g.y || 0) + py); });
  const finRange = ss => { rendu(); if (accroches(ss)) rendu(); valide(); peint(); };
  function aligne_(quoi) {            // g c d (gauche, centre, droite) · h m b (haut, milieu, bas) ; un seul paquet : dans sa zone, ou dans sa boîte
    const l = cibles(), us = paquets(l).map(u => ({ ss: u.ss, es: u.ss.map(trouve) })); if (!us.length) return;
    const ecart = (r, R) => [quoi === "g" ? R.l - r.l : quoi === "c" ? (R.l + R.r - r.l - r.r) / 2 : quoi === "d" ? R.r - r.r : 0, quoi === "h" ? R.t - r.t : quoi === "m" ? (R.t + R.b - r.t - r.b) / 2 : quoi === "b" ? R.b - r.b : 0], e0 = us[0].es[0], b = e0.parentElement;
    if (us.length === 1 && enBoite(e0) && us[0].es.every(e => e.parentElement === b)) {      // dans une boîte : dans son cadre à elle, même tournée
      const d = ecart(union(us[0].es.map(placeEnBoite)), { l: 0, t: 0, r: b.clientWidth, b: b.clientHeight }), r = l.length > 1 ? dixieme : Math.round; l.forEach(s => { const g = geoDe(s, true); if (d[0]) g.x = r((g.x || 0) + d[0]); if (d[1]) g.y = r((g.y || 0) + d[1]); });
    } else { us.forEach(u => { u.r = union(u.es.map(rectPage)); }); const R = us.length > 1 ? union(us.map(u => u.r)) : rectPage(zoneDe(e0)); us.forEach(u => deplace(u.ss, ...ecart(u.r, R))); }
    finRange(l);
  }
  function repartit_(axe) {           // espaces égaux (x : en largeur, y : en hauteur)
    const l = cibles(), us = paquets(l).map(u => ({ ss: u.ss, r: union(u.ss.map(s => rectPage(trouve(s)))) })), a = axe === "x" ? "l" : "t", b = axe === "x" ? "r" : "b";
    if (us.length < 3) { dit("Choisir au moins trois objets (ou groupes) pour les répartir"); return; }
    us.sort((p, q) => p.r[a] - q.r[a]);
    const total = us[us.length - 1].r[b] - us[0].r[a], pris = us.reduce((n, x) => n + x.r[b] - x.r[a], 0), trou = (total - pris) / (us.length - 1); let pos = us[0].r[a];
    us.forEach(u => { const v = pos - u.r[a]; deplace(u.ss, axe === "x" ? v : 0, axe === "x" ? 0 : v); pos += u.r[b] - u.r[a] + trou; }); finRange(l);
  }
  function memeTaille_(quoi) {        // w, h ou wh : la taille de l'objet (ou du groupe) principal pour tous ; un groupe garde ses proportions quand une seule mesure change
    const l = cibles(), us = paquets(l), u0 = us.find(u => u.ss.includes(sel)), e0 = trouve(sel); if (!u0 || !e0) return;
    const G0 = u0.ss.length > 1 ? cadreDe(u0.ss, u0.id) : null, W = G0 ? G0.p.w : e0.offsetWidth * zoomDe(e0), H = G0 ? G0.p.h : e0.offsetHeight * zoomDe(e0);
    us.forEach(u => {
      if (u === u0) return; const G = u.ss.length > 1 ? cadreDe(u.ss, u.id) : null;
      if (G) { const o = pointDe(G.p, -1, -1), T = prise(prises(G.l), versPage(o.x, o.y), G.p.ang), fx = W / G.p.w, fy = H / G.p.h; if (quoi === "wh") applique(T, fx, fy === fx ? fy + 1e-9 : fy, false); else applique(T, quoi === "w" ? fx : fy, quoi === "w" ? fx : fy, OPT.txt !== "non"); finGeste(T); return; }
      const s = u.ss[0], g = geoDe(s, true), z = zoomSel(s); if (/w/.test(quoi)) { rebase(s); g.w = Math.round(W / z); } if (/h/.test(quoi)) g.h = Math.round(H / z);
    });
    finRange(l);
  }
  const touche = (x, y) => { const r = rectPage(x), q = rectPage(y); return q.r > r.l && q.l < r.r && q.b > r.t && q.t < r.b; };
  function piles(es) {                // des objets ajoutés, par piles : chacune du fond vers le devant
    const r = []; es.forEach(e => { const p = r.find(l => voisinsDePile(l[0]).includes(e)); if (p) p.push(e); else r.push([e]); }); r.forEach(l => l.sort(plusHaut)); return r;
  }
  function cranDe(es, sens) {         // toute une pile d'un cran, devant (1) ou derrière (-1) le plus proche des objets qu'elle touche. true ; null : il n'y en a plus de ce côté ; undefined : elle n'en touche aucun
    const c = voisinsDePile(es[0]).filter(x => !es.includes(x) && win.getComputedStyle(x).display !== "none" && es.some(e => touche(e, x))); if (!c.length) return undefined;
    const la = c.filter(x => es.some(e => touche(e, x) && plusHaut(x, e) * sens > 0)), b = sens > 0 ? la[0] : la[la.length - 1]; if (!b) return null;
    let d = b; (sens > 0 ? es.slice() : es.slice().reverse()).filter(e => plusHaut(b, e) * sens > 0).forEach(e => { posePile(e, d, sens > 0); d = e; }); return true;
  }
  /* sur un écran plus large ou plus étroit, un objet suit un bord ou le milieu de sa section (« Accroche ») : ceux d'un groupe suivent tous le même */
  const compagnons = s => { const id = (index().ch.get(s) || [])[0]; return id ? membres(id) : [s]; };
  const avecLesSiens = ss => { const r = ss.slice(); if (index().g.size) ss.forEach(s => compagnons(s).forEach(x => { if (!r.includes(x)) r.push(x); })); return r; };
  function cadreCommun(s, S, moi, mesure, plein) {      // le cadre dont se déduit son accroche : celui de tout son groupe (ce qui vit dans la même zone S) ; d'un bord à l'autre (plein), chacun suit sa règle à lui
    if (!index().g.size) return moi; const l = compagnons(s).filter(x => zoneAccroche(x) === S).map(trouve).filter(e => e && e.offsetWidth); if (l.length < 2) return moi;
    const u = union(l.map(mesure)); return plein(u) ? moi : u;
  }
  const partout = (l, f) => APPAREILS.filter(q => q !== "t" || l.some(s => P.el[s] && P.el[s].t)).forEach(q => surAppareil(q, f));      // sur l'ordinateur et le téléphone, et sur la tablette quand l'un d'eux y a sa place à lui
  const raccroche = ss => { const l = ss.filter(s => zoneAccroche(s)); if (l.length) partout(l, () => { if (accroches(l)) rendu(); }); };      // le groupe a changé : ses objets, et ceux qui en sortent, suivent de nouveau ce dont ils sont le plus près
  function rassemble(ss) {            // des objets qu'on groupe se suivent dans leur pile, juste sous le plus haut, quand un autre objet qu'ils touchent est pris entre eux ; et ils prennent la même accroche
    const l = ss.filter(s => ajoutDe(s)); if (l.length < 2) return;
    partout(l, () => {
      let n = 0; const es = l.map(trouve).filter(e => e && !FIXES[geoVu(selecteur(e)).fixe] && win.getComputedStyle(e).display !== "none");
      piles(es).forEach(p => { if (p.length < 2) return; const bas = p[0], haut = p[p.length - 1]; if (!voisinsDePile(bas).some(x => !p.includes(x) && plusHaut(x, bas) > 0 && plusHaut(haut, x) > 0 && p.some(e => touche(e, x)))) return; for (let i = p.length - 2; i >= 0; i--) posePile(p[i], p[i + 1], false); n++; });
      n += accroches(l); if (n) rendu();
    });
  }

  /* ---------- empiler, sur téléphone ---------- */
  const LISIBLE = 0.7, BORD = 16;     // plus petit que ça, un groupe ne se lit plus : il s'ouvre, et ses objets se suivent ; BORD : la marge autour d'eux, sur la forme qui leur sert de fond
  function rangs(l, W, n) {           // ce qui s'empile, dans l'ordre où il se lit sur ordinateur. l : [{ s, b }] (b : sa place sur ordinateur), W : la largeur offerte, n : combien de groupes sont déjà ouverts. Rend { s } (un objet), { l, k } (un groupe, k fois plus petit) ou { suite, fond } (un groupe ouvert)
    const r = [], x = index(), id = o => (x.ch.get(o.s) || [])[n], decor = o => DECOR_BOITE.test(ajoutDe(o.s).type), vus = new Set();
    l.forEach(o => {
      const g = id(o), m = g ? l.filter(q => id(q) === g) : [o]; if (g ? vus.has(g) : false) return; if (g) vus.add(g);
      if (!n && m.every(decor)) return;      // une bande, une ligne posée seule : elle reste où elle est
      if (m.length < 2) { r.push({ s: o.s, b: o.b }); return; }
      const b = union(m.map(q => q.b)), k = Math.min(1, W / (b.r - b.l || 1)); if (k >= LISIBLE) { r.push({ l: m, b, k }); return; }
      const fond = m.find(f => ajoutDe(f.s).type === "forme" && m.every(q => q.b.l >= f.b.l - 4 && q.b.r <= f.b.r + 4 && q.b.t >= f.b.t - 4 && q.b.b <= f.b.b + 4));
      r.push({ b, fond: fond && fond.s, suite: rangs(m.filter(q => q !== fond), W - (fond ? 2 * BORD : 0), n + 1) });
    });
    return ordreLecture(r.map(o => o.b)).map(i => r[i]);
  }
  function commeOrdi({ l, b }, mesure, milieu) {      // un groupe reprend sur téléphone la disposition qu'il a sur ordinateur
    l.forEach(o => {
      [o.s, ...contenuDe(o.s).map(cleAjout)].forEach(s => { const it = P.el[s], m = it.m || {}, g = it.m = copie(it.d || {}); delete g.hide; if (m.hide) g.hide = true; if (m.z != null) g.z = m.z; });
      const g = P.el[o.s].m; if ((g.acc === "e" || g.w == null) && o.b.w) g.w = o.b.w; ["wl", "accy", "accf", "pied"].forEach(k => delete g[k]);
      g.acc = "c"; g.x = Math.round((o.b.l + o.b.r - b.l - b.r - (g.w || 0)) / 2); g.y = Math.round(o.b.t - b.t);
    });
    rendu(); l.forEach(o => { const g = P.el[o.s].m, r = mesure(trouve(o.s)); g.x += Math.round((o.b.l + o.b.r - b.l - b.r) / 2 + milieu - (r.l + r.r) / 2); g.y += Math.round(o.b.t - b.t - r.t); }); rendu();
  }
  function empile(l, { W, large, y, trou, mesure, boite }) {      // des objets les uns sous les autres, au milieu de ce qui les porte (large : sa largeur ; mesure : la place d'un objet dedans). boite(s) : ranger aussi l'intérieur d'une boîte. Rend { bas : où finit la pile, ss : ce qu'elle contient }, ou rien
    const R = rangs(l, W, 0), glisse = (ss, dx, dy) => ss.forEach(s => { const g = P.el[s].m; g.x = (g.x || 0) + Math.round(dx); g.y = (g.y || 0) + Math.round(dy); }), seuls = [], blocs = []; if (!R.length) return null;
    const taille = (r, w) => r.forEach(o => {      // d'abord les largeurs : elles décident des hauteurs
      if (o.suite) { taille(o.suite, w - (o.fond ? 2 * BORD : 0)); if (o.fond) etroit(o.fond, w, w); } else if (o.l) blocs.push(o); else { seuls.push(o.s); etroit(o.s, w); }
    });
    const etroit = (s, max, juste) => {
      const g = P.el[s].m = P.el[s].m || {}, w0 = trouve(s).offsetWidth, w = juste || Math.min(w0, max); if (w < w0 && g.h != null) g.h = Math.round(g.h * w / w0); if (w !== w0) g.w = w;
      ["wl", "accy", "accf"].forEach(k => delete g[k]); g.acc = "c"; g.x = -Math.round(w / 2);
    };
    taille(R, W); rendu();
    blocs.forEach(o => { const ss = o.l.map(q => q.s); commeOrdi(o, mesure, large / 2); if (o.k === 1) return; const r = union(ss.map(s => rectPage(trouve(s)))); applique(prise(ss, [(r.l + r.r) / 2, r.t], 0), o.k, o.k, true); });
    seuls.filter(s => enfantsBoite(s).length).forEach(boite); rendu();
    const pose = (r, y0) => r.reduce((h, o, i) => {
      if (i) h += trou;
      if (o.suite) { const m = o.fond ? BORD : 0, bas = pose(o.suite, h + m) + m; if (o.fond) { const g = P.el[o.fond].m; g.y = h; g.h = bas - h; delete g.hp; delete g.hl; } return bas; }
      if (o.l) { const ss = o.l.map(q => q.s), u = union(ss.map(s => mesure(trouve(s)))); glisse(ss, large / 2 - (u.l + u.r) / 2, h - u.t); return h + Math.round(u.b - u.t); }
      P.el[o.s].m.y = h; return h + Math.round(trouve(o.s).offsetHeight);
    }, y0);
    const tous = r => r.flatMap(o => o.suite ? tous(o.suite).concat(o.fond || []) : o.l ? o.l.map(q => q.s) : o.s); return { bas: pose(R, y), ss: tous(R) };
  }

  /* ---------- les boîtes ---------- */
  function quitte(ss) {               // des objets viennent de changer de boîte : ils quittent les groupes dont les autres n'ont pas suivi
    const ids = []; ss.forEach(s => notes(s).forEach(id => { if (membres(id).some(x => x !== s && boiteDe(x) !== boiteDe(s))) ids.push([s, id]); })); const m = ids.flatMap(x => membres(x[1])); ids.forEach(([s, id]) => ote(s, id)); menage(ids.map(x => x[1])); if (m.length) raccroche([...new Set(m)]);
  }
  function transmet(it, s, ids) {     // s entre dans ces groupes de it (une boîte), avec leur nom et leur angle, avant ceux qu'il a déjà
    const v = P.el[s], c = notes(s).filter(id => !ids.includes(id)); if (!v || !ids.length) return; v.grp = ids.concat(c).join("/");
    ids.forEach(id => { if ((it.grn || {})[id]) v.grn = Object.assign({}, v.grn, { [id]: it.grn[id] }); }); APPAREILS.forEach(q => { const a = (it[q] || {}).ga, g = v[q]; if (a && g) ids.forEach(id => { if (a[id]) g.ga = Object.assign({}, g.ga, { [id]: a[id] }); }); });
  }
  function emboite(ss, B) {           // une boîte neuve autour d'eux : elle prend leur place dans les groupes où d'autres restent dehors ; les groupes entiers restent dedans
    const ids = []; ss.forEach(s => notes(s).forEach(id => { if (!ids.includes(id) && index().g.has(id) && !entier(id, ss)) ids.push(id); }));
    ids.forEach(id => { const s = ss.find(x => notes(x).includes(id)); transmet(P.el[s], B, notes(B).concat(id)); }); return () => ss.forEach(s => ids.forEach(id => ote(s, id)));
  }
  function entre(ss, ids, sorties) {  // rangés dans les calques : ils quittent ces groupes-là (sorties), et entrent dans ceux-ci (ids, du plus grand au plus petit)
    const autres = ids.length ? membres(ids[ids.length - 1]).filter(s => !ss.includes(s)) : [], l = new Set(ss.concat(...ids.concat(sorties).map(membres))); ss.forEach(s => { itemDe(s, true); sorties.forEach(id => ote(s, id)); if (autres.length) transmet(P.el[autres[0]], s, ids); });
    menage(sorties); raccroche([...l]);
  }
  /* ---------- pour ranger en figure, et répéter (plus-ranger-volet.js) ---------- */
  function unites() {                 // ce qui se range : les paquets choisis ; un groupe choisi en entier : ce qu'il contient, d'un cran
    const id = exact(), l = cibles().filter(s => { const e = trouve(s); return e && !verrou(s) && prenable(s, e); }); if (!id) return paquets(l).map(u => u.ss);
    const p = index().ch.get(l[0]) || []; return paquets(l, p.slice(0, p.indexOf(id) + 1)).map(u => u.ss);
  }
  function rejoint(modele, us) {      // des copies entrent dans les groupes où est leur modèle (ceux qui ne sont pas à lui seul)
    const ids = notes(modele[0]).filter(i => !entier(i, modele)); us.forEach(u => u.forEach(s => { const it = P.el[s], siens = notes(s).filter(i => !ids.includes(i)); it.grp = ids.concat(siens).join("/"); ids.forEach(i => { const n = nomDonne(i); if (n) it.grn = Object.assign({}, it.grn, { [i]: n }); }); }));
  }
  function reunit(us, nom) {          // ces paquets ne font plus qu'un groupe ; le premier garde sa place dans ceux où il était. Rend ses objets
    const id = "g" + nouvelId(), autour = notes(us[0][0]).filter(i => !entier(i, us[0]));
    us.forEach((u, k) => u.forEach(s => { const it = itemDe(s, true), siens = notes(s).filter(i => !autour.includes(i)); it.grp = autour.concat(id, siens).join("/"); it.grn = Object.assign({}, it.grn, { [id]: nom }); if (k) autour.forEach(i => { const n = nomDonne(i); if (n) it.grn[i] = n; }); })); return us.flat();
  }
  const outil_ = { prise, remise, place, rattrape: rattrapeTout, fin: T => finGeste(T), versPage };

  const herite = (ss, it) => ss.forEach(s => transmet(it, s, enListe(it.grp)));      // une boîte défaite : ce qu'elle contenait prend sa place dans ses groupes

  /* ---------- copier ---------- */
  let carte = null;                   // le temps d'une copie : les groupes d'origine → les nouveaux ; seuls : ceux qui sont copiés en entier
  const copies = ss => { const es = ss.map(trouve).filter(Boolean), pris = s => { const e = trouve(s), a = ajoutDe(s), h = a && trouve(a.dans); return es.some(x => x.contains(e) || (h && x.contains(h) && x !== doc.body)); }; return [...index().g.keys()].filter(id => membres(id).every(pris)); };
  function ensemble(f, seuls) { if (carte) return f(); carte = { m: {}, seuls }; try { return f(); } finally { carte = null; } }
  function suis(it) {                 // les réglages d'une copie : elle fait partie du groupe copié, pas de celui d'origine
    const k = carte || { m: {} }, ids = enListe(it.grp).filter(id => !k.seuls || k.seuls.includes(id)), n = id => k.m[id] = k.m[id] || "g" + nouvelId(), change = o => { const r = {}; ids.forEach(id => { if (o && o[id]) r[n(id)] = o[id]; }); return Object.keys(r).length ? r : null; };
    const v = ids.map(n).join("/"), noms = change(it.grn); if (v) it.grp = v; else delete it.grp; if (noms) it.grn = noms; else delete it.grn;
    chaqueGeo(it, g => { const a = change(g.ga); if (a) g.ga = a; else delete g.ga; }); return it;
  }
  function note(s, it) {              // une copie libre d'un texte ou d'une image du site : ses groupes viennent avec elle
    const v = P.el[s]; if (!v || !v.grp) return it; it.grp = v.grp; if (v.grn) it.grn = copie(v.grn); APPAREILS.forEach(q => { if (it[q] && (v[q] || {}).ga) it[q].ga = copie(v[q].ga); }); return it;
  }

  return { index, membres, entier, de, contexte, unite, bloc, complete, principal, exact, paquets, dansSels, prends, descend, dessus, remonte, vise, viseGroupe, choisitGroupe, entre, nom, nomDonne, renomme, ote, menage, grouper, degrouper, sortDuGroupe, cadreDe, vue, signe, peintCadre, prise, applique, pivote, finGeste, prises, anglesDe, notes, norme,
    ens, motPlace, lis, ecris, pose, retourne, titre, volet, aligne: aligne_, repartit: repartit_, memeTaille: memeTaille_, piles, cranDe, avecLesSiens, cadreCommun, empile, quitte, emboite, herite, copies, ensemble, suis, note, unites, rejoint, reunit, outil: outil_ };
})();
