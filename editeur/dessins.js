/* Origami Atelier : les dessins du site, ces <svg> que le gabarit écrit dans la page (l'œil, les étoiles, le logo, les flèches, les pictogrammes).
   Le volet en montre une copie : un clic sur une pièce la règle toute seule, sinon les réglages valent pour tout le dessin. On y change ses
   couleurs, ses traits, un contour en plus ; on redessine une pièce point par point, ou on en ajoute (la fenêtre de formes-edit.js) ; on met
   un autre dessin à la place.
   Les réglages sont dans c.des, au survol dans c.sv.des (la liste : alluresDessin, moteur.js, qui en fait la feuille de style). Les pièces
   d'un dessin (des.q) sont notées avec le premier réglage : la page fabriquée n'a rien à mesurer. */
"use strict";
const Dessins = (() => {
  const NS = "http://www.w3.org/2000/svg", GEO_ = "path,circle,ellipse,rect,line,polyline,polygon,text,use", CACHES = "defs,mask,clipPath,pattern,marker,symbol", LOURD = 120000;
  const AILLEURS = ["sv", "svx", "ici", "dfl"];      // les autres allures d'un objet : survolé, au survol d'un autre, page en cours, après défilement
  const TRACES_ = ["html", "vb", "nom", "credit", "fixe", "base", "pc", "plus", "t"];      // de ses réglages, ceux qui disent son tracé, et non son allure
  const VIFS = ".pantin svg,.wire,.mwire,.fil svg,svg[data-anime]";      // les dessins qu'un script du site refait sans cesse (les pantins, les fils) ; data-anime : pour ceux à venir
  const estDessin = e => !!e && !!e.tagName && /^svg$/i.test(e.tagName) && !(e.parentElement && e.parentElement.closest("svg,mep-a,mep-f,mep-x"));
  const reglagesDe = s => ((P.el[s] || {}).c || {}).des || {};
  const estVif = S => !!S && S.matches(VIFS) && reglagesDe(selecteur(S)).html == null;

  /* ---------- lire un dessin sur la page ---------- */
  const cheminDe = (S, e) => { let r = ""; for (let x = e; x && x !== S; x = x.parentElement) r = `>:nth-child(${1 + [].indexOf.call(x.parentElement.children, x)})` + r; return r; };
  const elementsDe = S => [...S.querySelectorAll(GEO_ + ",stop")].filter(e => e.localName === "stop" || !e.closest(CACHES));      // ses pièces, dans l'ordre du dessin, et les couleurs de ses dégradés
  function peinture(v, cs) {           // une couleur calculée par le navigateur : #rrvvbb, #rrvvbbaa, url(#dégradé), ou rien
    v = String(v || "").trim(); if (/^currentcolor$/i.test(v)) v = cs.color;
    const u = /url\(["']?[^"')]*#([^"')]+)["']?\)/.exec(v); if (u) return `url(#${u[1]})`;
    const h = String(enHex(v) || "").toLowerCase(); return /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(h) && !/^#[0-9a-f]{6}00$/.test(h) ? h : "";
  }
  function sansSurface(e) {            // des traits droits, sans rien à remplir : le noir d'office de leur « fill » ne se voit pas, il n'est pas une couleur du dessin
    if (e.localName === "line") return true;
    if (/^poly/.test(e.localName)) return ((e.getAttribute("points") || "").match(/-?[\d.]+(?:e-?\d+)?/gi) || []).length < 6;
    if (e.localName !== "path") return false;
    return (e.getAttribute("d") || "").split(/(?=m)/i).every(t => !/[csqta]/i.test(t) && (t.match(/[mlhv][^mlhvz]*/gi) || []).reduce((n, c) => n + (c.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) || []).length / (/^[hv]/i.test(c) ? 1 : 2), 0) <= 2);
  }
  function cadreDe(S) {                // le cadre du dessin : { x, y, w, h } dans ses unités, { l, t } sa largeur et sa hauteur en pixels de la page
    const cs = win.getComputedStyle(S), r = S.getBoundingClientRect(), vb = S.viewBox && S.viewBox.baseVal, L = parseFloat(cs.width) || r.width || 100, H = parseFloat(cs.height) || r.height || 100, par = S.getAttribute("preserveAspectRatio") || "";
    if (!vb || !(vb.width > 0 && vb.height > 0)) return { x: 0, y: 0, w: L, h: H, l: L, t: H };
    const a = L / vb.width, b = H / vb.height, k = /slice/.test(par) ? Math.max(a, b) : Math.min(a, b), n = /^\s*none/.test(par); return { x: vb.x, y: vb.y, w: vb.width, h: vb.height, l: vb.width * (n ? a : k), t: vb.height * (n ? b : k) };
  }
  function lis(S) {                    // { q : ses pièces (voir moteur.js), u : unités du dessin dans un pixel }
    const C = cadreDe(S), u = Math.sqrt(C.w * C.h / (C.l * C.t)) || 1;
    const n3 = v => +(+v).toFixed(3);
    const q = elementsDe(S).map(e => {
      const c = win.getComputedStyle(e), n = cheminDe(S, e);
      if (e.localName === "stop") return [n, "", "", 0, peinture(c.stopColor, c) || "#000000"];
      const w = parseFloat(c.strokeWidth) || 0, f = sansSurface(e) ? "" : peinture(c.fill, c), s = w > 0 ? peinture(c.stroke, c) : "";
      let z = 1; try { const m = e.getCTM(); if (m) z = n3(Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) * u) || 1; } catch (x) {}
      if (c.vectorEffect === "non-scaling-stroke") z = n3(u);      // un trait qui garde son épaisseur à l'écran, quelle que soit la taille du dessin
      const p = [n, f, s, s ? n3(w) : 0, "", z, isNaN(+c.opacity) ? 1 : n3(c.opacity), isNaN(+c.fillOpacity) ? 1 : n3(c.fillOpacity)];
      while (p.length > 2 && (p[p.length - 1] === "" || p[p.length - 1] === (p.length === 4 ? 0 : 1))) p.pop();      // ce qui va de soi ne s'écrit pas
      return p;
    });
    return { q, u: +u.toFixed(4) || 1 };
  }
  const colle = (d, S) => { const l = elementsDe(S); return l.length === d.q.length && l.every((e, i) => cheminDe(S, e) === d.q[i][0]); };      // ces pièces notées sont-elles encore celles de la page ?
  function sansReglages(s, fn) {       // ce que fn lit sur la page pendant que l'objet est, un instant, sans ses réglages (comme origineDe)
    const it = P.el[s]; if (!it || !it.c || !AILLEURS.concat("des", "color", "css", "op").some(k => it.c[k])) return fn();
    const st = $("#mep-css", doc), css = st.textContent; P.el[s] = Object.assign({}, it, { c: {} });
    try { ecritFeuille(st, site.css + compile(P.el, P.aj, P.ord, P.sec).css + "*{transition:none!important}"); return fn(); } finally { P.el[s] = it; ecritFeuille(st, css); }
  }
  function nues(s) {                   // ses pièces telles que la page les dessine, sans les réglages de l'objet
    const S = trouve(s), d = reglagesDe(s); if (!S) return { q: [], u: 1 };
    return d.q && colle(d, S) ? d : sansReglages(s, () => lis(S));
  }
  const rangsGeo = d => d.q.map((x, i) => x[4] ? -1 : i).filter(i => i >= 0);      // sans les couleurs des dégradés
  function teintes(d) {                // ses couleurs, de la plus employée à la moins : [{ v, k, n }]
    const M = new Map(); d.q.forEach(x => [x[1], x[2], x[4]].forEach(v => { if (!/^#/.test(v || "")) return; const k = cleTeinte(v), t = M.get(k) || { v, k, n: 0 }; t.n++; M.set(k, t); }));
    return [...M.values()].sort((a, b) => b.n - a.n);
  }
  const signe = S => (S.getAttribute("viewBox") || "") + S.innerHTML.replace(/\s(?:id|class|style)="[^"]*"|url\([^)]*\)|\s+/g, " ");      // deux dessins pareils, posés à deux endroits
  const semblables_ = l => l.length < 2 || l.every(e => signe(e) === signe(l[0]));
  const pareils = S => { const t = signe(S), n = S.innerHTML.length; return [...doc.querySelectorAll("svg")].filter(x => estDessin(x) && Math.abs(x.innerHTML.length - n) < 400 && x.getClientRects().length && signe(x) === t); };

  /* ---------- après chaque réglage ---------- */
  function note(s) {                   // ses pièces sont notées avec lui ; le dernier réglage parti, il n'en reste rien. Rend vrai si elles viennent de l'être : la page est à reposer
    const it = P.el[s], c = it && it.c; if (!c) return false;
    let d = c.des || {}, neuf = false; const autres = AILLEURS.map(q => c[q] && c[q].des).filter(x => x && plein(x)), S = trouve(s);
    AILLEURS.forEach(q => { if (c[q] && c[q].des && !plein(c[q].des)) { delete c[q].des; if (!plein(c[q])) { delete c[q]; if (q === "svx") delete it.svx; } } });
    if (!autres.length && !Object.keys(d).some(k => k !== "q" && k !== "u" && plein(d[k]))) { delete c.des; return false; }
    if (!S || !estDessin(S)) return false;
    if (!d.q || !colle(d, S)) { const L = nues(s); d = c.des = Object.assign({}, d, { q: L.q, u: d.u || L.u }); neuf = true; }
    const T = new Set(teintes(d).map(t => t.k)), n = d.q.length;      // une couleur, une pièce que ce dessin n'a pas (réglées pour plusieurs dessins à la fois) : rien à en garder
    [d].concat(autres).forEach(x => { if (x.coul) { for (const k in x.coul) if (!T.has(k)) delete x.coul[k]; if (!plein(x.coul)) delete x.coul; } if (x.p) { for (const i in x.p) if (!(+i < n)) delete x.p[i]; if (!plein(x.p)) delete x.p; } });
    if (![d].concat(autres).some(x => Object.keys(x).some(k => k !== "q" && k !== "u" && plein(x[k])))) delete c.des;
    return neuf;
  }
  const menage = () => { let r = false; for (const s in P.el) { const c = (P.el[s] || {}).c; if (c && (c.des || AILLEURS.some(q => c[q] && c[q].des))) r = note(s) || r; } return r; };      // un réglage de survol retiré d'un coup laisse les pièces notées pour rien

  function style(c, ici, s) {          // le style d'un autre objet va se coller sur s (collerStyle, editeur.js). c : ce style ; ici : l'allure de s. Les couleurs et les traits passent d'un dessin à l'autre, les pièces seulement entre deux dessins pareils
    const S = trouve(s), ok = estDessin(S), meme = ok && c.des && c.des.q && colle(c.des, S), garde = ici.des || {};
    const A_LUI = ["q", "u"].concat(TRACES_, meme ? [] : "p"); [c].concat(AILLEURS.map(q => c[q])).forEach(x => { if (!x || !x.des) return; if (ok) A_LUI.forEach(k => delete x.des[k]); if (!ok || !plein(x.des)) delete x.des; });
    if (c.des) A_LUI.forEach(k => { if (garde[k] != null) c.des[k] = garde[k]; });
  }

  /* ---------- ce que règle le volet ---------- */
  let pieceDe = "", piece = -1, survolee = -1, teinte = "";
  const rang_ = () => pieceDe && pieceDe === sel ? piece : -1;      // la pièce choisie du dessin choisi, ou -1 : tout le dessin
  const choisis = () => { const l = (sels.length ? sels : [sel]).map(trouve); return l.length && l.every(estDessin) ? l : []; };
  function choisitPiece(i) { const l = rangsGeo(nues(sel)), ok = l.length > 1 && l.includes(i); pieceDe = ok ? sel : ""; piece = ok ? i : -1; survolee = -1; rubVoulue = "contenu"; signature = ""; peint(); }
  function sort() { if (rang_() < 0 || !choisis().length) return false; choisitPiece(-1); return true; }      // Échap : de la pièce à tout le dessin
  function vise(S, e) {                // double-clic sur un dessin de la page : la pièce qui est sous la souris
    if (!estDessin(S) || enTexte) return false;
    const g = e && e.closest ? e.closest(GEO_) : null, i = g ? elementsDe(S).indexOf(g) : -1; if (i >= 0 && rangsGeo(nues(sel)).length > 1) choisitPiece(i); return true;
  }
  const couleurDe = v => hexCouleur(v) || (/^#/.test(v || "") ? v.slice(0, 7) : null);
  function valeur(k) {                 // la valeur que la page donne à une case du dessin (valeurOrigine, origine.js)
    let m = /^c\.des\.coul\.x([0-9a-f]{6}(?:[0-9a-f]{2})?)$/.exec(k); if (m) return "#" + m[1];
    m = /^c\.des\.p\.(\d+)\.([fseo])$/.exec(k); if (!m || !estDessin(trouve(sel))) return undefined;
    const D = reglagesDe(sel), d = nues(sel), x = d.q[+m[1]], C = D.coul || {}; if (!x) return undefined;
    if (m[2] === "o") return x[6] == null ? 1 : x[6];
    if (m[2] === "e") return x[2] ? +(x[3] * (x[5] || 1) / d.u * (D.tr == null ? 1 : D.tr / 100)).toFixed(1) : 0;
    const v = x[m[2] === "f" ? 1 : 2], n = v && C[cleTeinte(v)]; return couleurDe(n) || (/^#/.test(v || "") ? v : undefined);
  }
  const teinteVue = k => { const v = lire("c.des.coul." + k), n = v == null ? lireIci("c.des.coul." + k) : v; return n === "none" ? "" : couleurDe(n) || "#" + k.slice(1); };
  const aucun = (k, dit) => segs("", k, [["none", "∅ " + dit, "Ne rien peindre ici. Un second clic : comme avant"]]);
  function volet() {
    const l = choisis(); if (!l.length) return "";
    const un = l.length === 1, D = reglagesDe(sel), d = nues(sel), geo_ = rangsGeo(d); if (rang_() >= 0 && !geo_.includes(piece)) { pieceDe = ""; piece = -1; }      // une pièce ajoutée, qu'« Annuler » vient de reprendre
    const i = rang_(), N = geo_.length, n = geo_.indexOf(i) + 1, memes = un ? pareils(l[0]) : [], semblables = semblables_(l);
    const T = un ? teintes(d) : [...new Map([].concat(...l.map(e => teintes(nues(selecteur(e))))).map(t => [t.k, t])).values()], regle = plein(D) || AILLEURS.some(q => plein((((P.el[sel] || {}).c || {})[q] || {}).des));
    const traits = d.q.some(x => x[2]), vu = svRegle() ? Object.assign({}, D, (((P.el[sel] || {}).c || {})[svCle()] || {}).des) : D;
    let h = groupe("w-dessin", "Dessin", `<div class="ds-apercu" data-ds></div>`
      + (N > 1 && semblables ? `<div class="ds-ou"><button data-act="dessinPiece" data-v="-1" title="La pièce d'avant">‹</button><b>${i < 0 ? "Tout le dessin" : `Pièce ${n} sur ${N}`}</b>${i < 0 ? `<small>${N} pièces</small>` : `<button data-act="dessinPiece" data-v="0">Tout le dessin</button>`}<button data-act="dessinPiece" data-v="1" title="La pièce d'après">›</button></div><p class="petit">${i < 0 ? "Un clic sur une pièce, ici ou d'un double-clic dans la page, la règle toute seule." : "Échap, ou « Tout le dessin » : revenir à l'ensemble."}</p>` : "")
      + `<div class="outils">${bouton("dessinChange", "Changer le dessin…", ' title="Mettre un symbole à la place, parmi ceux de l\'appli et des banques"')}${bouton("dessinFichier", "Un fichier SVG…", ' title="Mettre à la place un dessin enregistré dans l\'ordinateur"')}${semblables && N === 1 ? bouton("dessinPoints", "✎ Redessiner…", ' class="long" title="Ses points, ses courbes et ses arrondis, en grand"') : semblables && N && i < 0 ? bouton("dessinPoints", "✎ Redessiner ses pièces…", ' class="long" title="Les points, les courbes et les arrondis de chaque pièce, en grand"') : ""}${D.html != null || D.pc || D.plus ? bouton("dessinRetour", "↺ Le dessin du site", ' class="long" title="Reprendre le dessin que le site avait ici"') : ""}</div>${l.some(estVif) ? '<p class="petit">Le site fait bouger ce dessin. Ses couleurs et ses traits se règlent sans l\'arrêter ; redessiné ou remplacé, il reste immobile.</p>' : D.fixe ? '<p class="petit">Ce dessin, que le site faisait bouger, est arrêté dans la pose où il a été redessiné. « Le dessin du site » le remet en mouvement.</p>' : ""}`
      + (memes.length > 1 ? `<div class="outils">${bouton("dessinTous", `Choisir les ${memes.length} pareils`, ' class="long" title="Le même dessin sert plusieurs fois dans cette page : les régler tous ensemble"')}</div>` : "")
      + (D.credit && D.credit.licence ? `<p class="petit">${esc(D.nom || "Dessin")}${D.credit.auteur ? ", de " + esc(D.credit.auteur) : ""} · ${esc(D.credit.licence)}${D.credit.citer ? ". Auteur à citer : « Fichiers », bouton « Crédits »." : ""}</p>` : "")
      + (regle ? `<div class="outils">${bouton("dessinZero", svRegle() ? "↺ Comme d'ordinaire" : "↺ Tout comme à l'origine", ' class="long"')}</div>` : ""), true);
    if (i >= 0 && semblables) {        // une pièce toute seule
      const k = `c.des.p.${i}.`, x = d.q[i], droite = sansSurface(elementsDe(l[0])[i]);
      return h + groupe("w-dspiece", `Pièce ${n} sur ${N}`, (droite ? "" : couleur(x[1] ? "Remplissage" : "Remplissage (vide)", k + "f") + (x[1] ? aucun(k + "f", "Vide") : "") + (/^url/.test(x[1] || "") ? `<p class="petit">Elle est remplie d'un dégradé : une couleur le remplace.</p>` : "") + sous("Trait"))
        + couleur(x[2] ? "Couleur" : "Couleur (sans trait)", k + "s") + num("Épaisseur", k + "e", { min: 0, max: 30, pas: 0.5, u: "px" })
        + sous("Toute la pièce") + num("Opacité", k + "o", { min: 0, max: 1, pas: 0.05 }) + segs("Elle se voit", k + "hide", svRegle() ? [["non", "Oui"], ["oui", "Non"]] : [["oui", "◌ Masquer", "Cacher cette pièce. Un second clic : la revoir"]])
        + `<div class="outils">${/^(text|use)$/.test(elementsDe(l[0])[i].localName) ? "" : bouton("dessinPoints", "✎ Redessiner cette pièce…", ' class="long" title="Ses points, ses courbes et ses arrondis, en grand"')}${bouton("dessinPieceZero", "↺ Ses couleurs d'origine", ' class="long" title="La couleur, le trait et l\'opacité que cette pièce avait"')}</div>`, true);
    }
    const t = T.find(x => x.k === teinte) || T[0];
    if (t) h += groupe("w-dscoul", T.length > 1 ? `Couleurs du dessin (${T.length})` : "Couleur du dessin", (T.length > 1 ? `<p class="petit">Cliquer une couleur du dessin, puis choisir par quoi la remplacer.</p><div class="sy-teintes ds-teintes">${T.slice(0, 40).map(x => `<button data-act="dessinTeinte" data-v="${x.k}" style="background:${teinteVue(x.k) || "transparent"}" class="${x === t ? "on" : ""}" title="Couleur d'origine : ${x.v}, dans ${x.n} pièce${x.n > 1 ? "s" : ""}" aria-label="Couleur ${x.v}"></button>`).join("")}</div>` : "")
      + couleur(T.length > 1 ? "Remplacer par" : "Couleur", "c.des.coul." + t.k) + aucun("c.des.coul." + t.k, "Ne plus la peindre")
      + `<div class="outils">${bouton("dessinTeintes", svRegle() ? "↺ Les couleurs d'ordinaire" : "↺ Les couleurs d'origine", ' class="long"')}</div>`, true);
    h += groupe("w-dstrait", "Traits et contour", (traits ? num("Traits du dessin", "c.des.tr", { min: 0, max: 400, pas: 5, u: "%", ph: 100, aide: "100 % : l'épaisseur du dessin d'origine ; 200 % : deux fois plus épais" }) : "")
      + sous(traits ? "Contour des pièces qui n'en ont pas" : "Contour en plus") + num("Épaisseur", "c.des.te", { min: 0, max: 20, pas: 0.5, u: "px", ph: 0 }) + couleur("Couleur", "c.des.tc") + choix("Place", "c.des.tou", [["", "Sur le bord"], ["d", "Autour (la pièce garde sa taille)"]])
      + sous("Allure des traits") + choix("Trait", "c.des.st", [["", "Plein"]].concat(Object.keys(TRAITS).filter(k => k !== "perso").map(k => [k, TRAITS[k]])), true)
      + (vu.st ? (/^(points|carres)$/.test(vu.st) ? "" : num("Longueur", "c.des.tl", { min: 1, max: 80, u: "px", ph: "auto" })) + num("Écart", "c.des.tv", { min: 0, max: 80, u: "px", ph: "auto" }) : "")
      + choix("Bouts", "c.des.bt", [["", "D'origine"], ["round", "Ronds"], ["butt", "Coupés net"], ["square", "Carrés"]]) + choix("Angles", "c.des.jt", [["", "D'origine"], ["round", "Ronds"], ["miter", "Pointus"], ["bevel", "Coupés"]])
      + sous("Surfaces") + choix("Remplies", "c.des.cr", svRegle() ? [["", "Comme d'ordinaire"], ["plein", "Oui"], ["creux", "Non : seulement les contours"]] : [["", "Oui, comme dans le dessin"], ["creux", "Non : seulement les contours"]]) + num("Opacité", "c.des.fo", { min: 0, max: 1, pas: 0.05, ph: 1 }), true);
    return h;
  }

  /* ---------- la copie dans le volet ---------- */
  const COPIES = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "fill-opacity", "stroke-opacity", "opacity", "fill-rule", "clip-rule", "clip-path", "mask", "paint-order", "display", "visibility", "stop-color", "stop-opacity", "mix-blend-mode", "transform", "transform-origin", "transform-box", "vector-effect"];
  function copieVue(S) {               // une copie du dessin tel que la page le montre, à mettre dans le document de l'appli : son allure est écrite sur chaque pièce
    const C = document.importNode(S, true), A = [S].concat([...S.querySelectorAll("*")]), B = [C].concat([...C.querySelectorAll("*")]), geo_ = new Map(elementsDe(S).map((e, i) => [e, i])), id = v => v.replace(/url\(\s*["']?[^"')]*#([^"')]+)["']?\s*\)/g, "url(#ds-$1)");
    C.querySelectorAll("script,style,animate,animateTransform,animateMotion,set,foreignObject").forEach(e => e.remove());
    A.forEach((e, i) => {
      const b = B[i], cs = win.getComputedStyle(e); [...b.attributes].forEach(a => { if (/^(class|style)$|^on/i.test(a.name)) b.removeAttribute(a.name); else if (/^#./.test(a.value) && /href$/.test(a.name)) b.setAttribute(a.name, "#ds-" + a.value.slice(1)); else if (/url\(/.test(a.value)) b.setAttribute(a.name, id(a.value)); });
      if (b.id) b.id = "ds-" + b.id;
      COPIES.forEach(k => { const v = cs.getPropertyValue(k); if (!v || (!i && /^(transform|opacity|display|visibility|mix-blend|clip-path|mask)/.test(k)) || (k === "transform" && v === "none")) return; b.style.setProperty(k, id(v)); });
      if (geo_.has(e) && e.localName !== "stop") b.setAttribute("data-i", geo_.get(e));
    });
    ["width", "height", "id"].forEach(k => C.removeAttribute(k)); C.style.overflow = "visible"; C.setAttribute("aria-hidden", "true");
    if (!C.getAttribute("viewBox")) { const F = cadreDe(S); C.setAttribute("viewBox", `0 0 ${F.w} ${F.h}`); }
    return C;
  }
  function fondDe(S) {                 // la couleur que la page a derrière lui, ou rien (une image, un dégradé)
    for (let x = S; x && x !== doc.documentElement.parentNode; x = x.parentElement) { const cs = win.getComputedStyle(x); if (cs.backgroundImage !== "none") return ""; const h = peinture(cs.backgroundColor, cs); if (h) return h.length > 7 ? "" : h; }
    return "";
  }
  let du = 0;
  function peintApercu() {
    du = 0; const h = panneau.querySelector("[data-ds]"), S = trouve(sel); if (!h || !estDessin(S)) return;
    const C = copieVue(S), i = rang_(); h.textContent = ""; h.style.backgroundColor = fondDe(S); h.classList.toggle("damier", !h.style.backgroundColor); h.classList.toggle("une", i >= 0);
    if (i >= 0) { const e = C.querySelector(`[data-i="${i}"]`); if (e) e.classList.add("on"); } h.appendChild(C);
    panneau.querySelectorAll(".ds-teintes button").forEach(b => { b.style.background = teinteVue(b.dataset.v) || "transparent"; b.classList.toggle("vide", !teinteVue(b.dataset.v)); });
  }
  const rafraichit = () => { if (!du && doc && panneau.querySelector("[data-ds]")) du = requestAnimationFrame(peintApercu); };      // après chaque rendu : la copie suit les curseurs
  function suit() {                    // le volet vient d'être redessiné
    const h = panneau.querySelector("[data-ds]"); if (pieceDe && pieceDe !== sel) { pieceDe = ""; piece = survolee = -1; } if (!h) return;
    peintApercu();
    h.onclick = ev => { const e = ev.target.closest("[data-i]"); choisitPiece(e && +e.dataset.i !== rang_() ? +e.dataset.i : -1); };
    h.onmousemove = ev => { const e = ev.target.closest("[data-i]"), i = e ? +e.dataset.i : -1; if (i !== survolee) { survolee = i; signature = ""; } }; h.onmouseleave = () => { if (survolee >= 0) { survolee = -1; signature = ""; } };
  }
  function cadres() {                  // sur la page, le cadre fin de la pièce choisie et de celle qu'on survole dans le volet (calqueAJour, editeur.js) : [[gauche, haut, largeur, hauteur, classe]…]
    const S = sel && sels.length === 1 ? trouve(sel) : null, i = rang_(); if (!estDessin(S) || (i < 0 && survolee < 0)) return [];
    const L = elementsDe(S); return [[i, "ds-piece"], [survolee, "ds-piece vue"]].filter(x => x[0] >= 0 && L[x[0]]).map(([j, c]) => { const r = L[j].getBoundingClientRect(), a = versScene(r.left + win.scrollX, r.top + win.scrollY); return [Math.round(a.x), Math.round(a.y), Math.round(r.width * zoom), Math.round(r.height * zoom), c]; });
  }

  /* ---------- un autre dessin à la place ---------- */
  const HERITE = ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset", "fill-opacity", "stroke-opacity", "fill-rule", "clip-rule", "visibility"], PROPRE = ["opacity", "paint-order", "display", "mix-blend-mode", "vector-effect"];
  function fige(e, ici, courante) {    // l'allure dite par des attributs, ici ou plus haut, s'écrit en style sur chaque pièce : les règles du site (« .étoile path{fill:…} ») ne la repeignent pas
    const dit = k => (e.style && e.style.getPropertyValue(k)) || e.getAttribute(k) || "", t = v => v.replace(/^currentcolor$/i, courante), A = Object.assign({}, ici);
    HERITE.forEach(k => { const v = dit(k); if (v && v !== "inherit") A[k] = t(v); });
    if (e.localName === "stop") { const v = dit("stop-color"); if (v) e.style.setProperty("stop-color", t(v)); }
    else if (e.matches(GEO_)) { const s = Object.assign({ fill: "#000000", stroke: "none" }, A); HERITE.forEach(k => { if (s[k]) e.style.setProperty(k, s[k]); e.removeAttribute(k); }); PROPRE.forEach(k => { const v = dit(k); if (v) { e.style.setProperty(k, v); e.removeAttribute(k); } }); }
    [...e.children].forEach(x => fige(x, A, courante)); return e;
  }
  const principale = d => { const t = teintes(d)[0]; return t ? t.v.slice(0, 7) : "#000000"; };
  function empeche() { return !doc ? "La page n'est pas encore là" : jadis ? "Vous regardez une version d'avant : « Revenir à maintenant » d'abord" : mode !== "edit" ? "Repasser sur « Éditer » d'abord" : enSurvol ? "Le dessin lui-même ne change pas au survol : repasser en « Normal » d'abord" : ""; }
  const choisi = () => !!doc && !empeche() && choisis().length > 0;      // un dessin du site attend-il un remplaçant ? (la fenêtre des symboles le demande)
  function pose(html, vb, plus) {      // html : le nouveau contenu du svg ; plus : ce qui l'accompagne { nom, credit }
    (sels.length ? sels : [sel]).forEach(s => {
      const S = trouve(s), it = itemDe(s, true); if (!estDessin(S)) return; const D = it.c.des || {}, N = {};
      ["tr", "te", "tc", "tou", "st", "tl", "tv", "bt", "jt", "fo", "cr"].forEach(k => { if (D[k] != null) N[k] = D[k]; });
      const id = "ds" + [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36), t = doc.createElementNS(NS, "svg"); t.innerHTML = String(html).replace(/sy-ds-(\d+)/g, id + "-$1");
      N.html = t.innerHTML; N.base = elementsDe(t).length; if (vb) N.vb = vb; if (plus) ["nom", "credit"].forEach(k => { if (plus[k]) N[k] = copie({ v: plus[k] }).v; });
      it.c.des = N; AILLEURS.forEach(q => { const x = it.c[q] && it.c[q].des; if (x) { delete x.coul; delete x.p; } });
    });
    pieceDe = ""; piece = -1; rendu(); menage(); rendu(); valide(); peint();
  }
  function remplace(d) {               // d : un dessin nettoyé (symboles.nettoie) ou un symbole de l'appli : { corps, vb, titre, credit }
    const non = empeche(); if (non) { dit(non); return false; } if (!choisis().length) return false;
    const t = document.createElementNS(NS, "svg"); t.innerHTML = symboles.dessin(d, "ds"); [...t.children].forEach(e => fige(e, {}, principale(nues(sel))));
    if (t.innerHTML.length > LOURD) { dit(`Ce dessin est trop détaillé pour le site (${Math.round(t.innerHTML.length / 1e3)} Ko)`); return false; }
    const vb = /^-?[\d.]+( -?[\d.]+){3}$/.test(d.vb || "") ? d.vb : "0 0 24 24"; pose(t.innerHTML, vb, { nom: (d.titre || "Dessin").slice(0, 60), credit: d.credit }); dit(`« ${d.titre || "Dessin"} » a pris sa place` + (d.credit && d.credit.citer ? ". Son auteur est à citer : « Fichiers », bouton « Crédits »" : "")); return true;
  }
  function fichier() {
    const non = empeche(); if (non) return dit(non);
    const i = document.createElement("input"); i.type = "file"; i.accept = ".svg,image/svg+xml"; i.onchange = async () => { const f = i.files[0]; if (!f) return; try { depuisTexte(await f.text(), f.name.replace(/\.svg$/i, "")); } catch (e) { dit("Pas pris : " + e.message); } }; i.click();
  }
  const depuisTexte = (texte, nom) => remplace(Object.assign(symboles.nettoie(String(texte).replace(/<svg(?![^>]*\sxmlns=)/i, `<svg xmlns="${NS}"`)), { titre: nom }));
  function credits() {                 // les auteurs des dessins mis à la place de ceux du site, dans toutes les pages (symboles.aCiter)
    const r = []; Object.values(store.pages).concat(doc ? [P] : []).forEach(p => { for (const s in p.el || {}) { const c = ((p.el[s] || {}).c || {}).des; if (c && c.credit && c.credit.citer) r.push(c.credit); } }); return r;
  }

  /* ---------- redessiner une pièce : la fenêtre « Dessiner une forme » (formes-edit.js) ---------- */
  const GEOM = /^(d|x|y|width|height|rx|ry|cx|cy|r|points|x1|y1|x2|y2|pathLength)$/, DOFFICE = { "stroke-linecap": "butt", "stroke-linejoin": "miter", "stroke-miterlimit": "4", "stroke-dasharray": "none", "stroke-dashoffset": "0px", "fill-opacity": "1", "stroke-opacity": "1", "fill-rule": "nonzero", "clip-rule": "nonzero", visibility: "visible", opacity: "1", "paint-order": "normal", display: "inline", "mix-blend-mode": "normal", "vector-effect": "none" };
  function enTrace(e, allure) {        // un rond, un rectangle, une ligne… devient un tracé, avec tout ce qui n'est pas sa géométrie ; allure : ce que les règles du site donnaient à un rond et ne donneraient plus à un tracé
    const n = e.ownerDocument.createElementNS(NS, "path"); [...e.attributes].forEach(a => { if (!GEOM.test(a.name)) n.setAttribute(a.name, a.value); }); for (const k in allure || {}) n.style.setProperty(k, allure[k]); e.replaceWith(n); return n;
  }
  function allureDe(s, i) { return sansReglages(s, () => { const cs = win.getComputedStyle(elementsDe(trouve(s))[i]), r = {}; HERITE.concat(PROPRE).forEach(k => { const v = cs.getPropertyValue(k); if (v && v !== DOFFICE[k] && !(/^stroke-/.test(k) && cs.stroke === "none")) r[k] = v.replace(/url\(\s*["']?[^"')]*#([^"')]+)["']?\s*\)/, "url(#$1)"); }); return r; }); }
  const cle = i => sel + "·" + i + "·" + appareil;
  function voisine(i, d) { const l = rangsGeo(nues(sel)); return l.length ? l[(l.indexOf(i) + d + l.length) % l.length] : -1; }
  /* La pièce à redessiner. neuve : « plein » ou « trait », une pièce de plus ; avant : celle qu'on avait en main, si aucune n'est choisie. Rend
     { non : pourquoi c'est impossible } ou { i : son rang, n, N : sa place parmi les pièces, T : son tracé, comme une forme dessinée (moteur.js),
     dans le cadre du dessin, trait : rien n'y est rempli, ecrit : d'un point de T aux unités de la pièce, droit : une ligne droite, sans
     remplissage dit nulle part }. */
  function net(P, l, h) {              // un morceau lu dans un dessin : une tige repliée sur son point n'en est pas une, deux points confondus n'en font qu'un
    const G = FormesGeo, ici = (a, b, c, d) => Math.hypot((a - c) / 100 * l, (b - d) / 100 * h), e = Math.min(0.3, Math.max(l, h) * 0.0012), lie = P.ouvert ? P.length - 1 : P.length, garde = P.map(() => true), Q = P.map(p => p.slice());
    for (let i = 0; i < lie; i++) {
      const j = (i + 1) % P.length, a = Q[i], b = Q[j]; if (i === j || garde.filter(Boolean).length <= (P.ouvert ? 2 : 3) || !garde[i] || !garde[j] || ici(a[0], a[1], b[0], b[1]) > e) continue;
      const t = (p, k) => estCourbe(p) ? [p[k], p[k + 1]] : [p[0], p[1]], u = t(a, 3), v = t(b, 5), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(G.c2); if ([t(a, 5), t(b, 3)].some(z => ici(z[0], z[1], m[0], m[1]) > 4 * e)) continue;
      Q[j] = [m[0], m[1], "c", ...u, ...v]; garde[i] = false;
    }
    return G.marque(Q.filter((p, i) => garde[i]).map(p => estCourbe(p) && ici(p[0], p[1], p[3], p[4]) < e && ici(p[0], p[1], p[5], p[6]) < e ? [p[0], p[1]] : p), P.ouvert);
  }
  function trace(neuve, avant) {
    const raison = empeche(), S = sel && trouve(sel), l = choisis(); if (raison) return { non: raison };
    if (!l.length) return { non: "Choisir un dessin du site dans la page : l'œil, une étoile, une flèche…" }; if (!semblables_(l)) return { non: "Plusieurs dessins différents sont choisis : n'en garder qu'un" };
    const geo_ = rangsGeo(nues(sel)), L = elementsDe(S), F = cadreDe(S), G = FormesGeo, D = reglagesDe(sel), i = neuve ? L.length : geo_.includes(rang_()) ? rang_() : geo_.includes(avant) ? avant : geo_[0], r = { i, n: geo_.indexOf(i) + 1, N: geo_.length, neuve: !!neuve };
    if (i == null) return { non: "Ce dessin n'a pas de pièce à redessiner" };
    let m = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, v = m; const e = L[i];
    if (e) {
      if (e.localName === "text") return { non: "Cette pièce est un texte : elle n'a pas de points" }; if (e.localName === "use") return { non: "Cette pièce est la copie d'une autre : elle n'a pas de points à elle" };
      try { m = S.getScreenCTM().inverse().multiply(e.getScreenCTM()); v = m.inverse(); } catch (x) { return { non: "Cette pièce est cachée : la montrer d'abord" }; }
    }
    if (estVif(S)) r.pose = S.innerHTML;      // la pose qu'il a maintenant : c'est elle qu'on redessine
    const vers = (x, y) => [(m.a * x + m.c * y + m.e - F.x) / F.w * 100, (m.b * x + m.d * y + m.f - F.y) / F.h * 100].map(G.c2), dec = G.borne(Math.ceil(Math.log10(Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) * F.l / F.w * 200)) || 0, 0, 5), nb = z => String(+z.toFixed(dec));
    r.ecrit = p => { const x = F.x + p[0] / 100 * F.w, y = F.y + p[1] / 100 * F.h; return nb(v.a * x + v.c * y + v.e) + " " + nb(v.b * x + v.d * y + v.f); };
    if (!e) { r.trait = neuve === "trait"; r.T = { p: [], l: F.l, h: F.t }; return r; }
    const cs = win.getComputedStyle(e); r.droit = sansSurface(e); r.trait = r.droit || !peinture(cs.fill, cs);
    const memo = D.t && D.t[i]; if (memo) { r.T = Object.assign(copie(memo), { l: F.l, h: F.t }); return r; }
    const borde = parseFloat(cs.strokeWidth) > 0 && !!peinture(cs.stroke, cs); let M = G.traces(e).map(x => G.marque(G.change(x.P, vers), !x.ferme && (borde || r.trait))).filter(G.tient); if (!M.length) return { non: "Cette pièce n'a pas de tracé" };
    if (!r.trait && cs.fillRule !== "evenodd") {      // dans l'éditeur, ce que deux morceaux couvrent ensemble est vide ; si le dessin le remplissait, ses contours sont réunis
      const pleins = M.filter(P => !P.ouvert), aire = X => Math.abs(X.reduce((s, P) => s + G.aire(P), 0)); if (pleins.length) { const a = G.reunit([{ l: pleins, regle: "nonzero" }]), b = G.combine(pleins, [], "union"); if (a.length && Math.abs(aire(a) - aire(b)) > aire(a) * 0.004) M = G.changeTout(a, (x, y) => [G.c2(x), G.c2(y)]).concat(M.filter(P => P.ouvert)); }
    }
    M = M.map(P => net(P, F.l, F.t)); r.T = { p: M[0], l: F.l, h: F.t }; if (M.length > 1) r.T.m = M.slice(1); const ouverts = M.map((P, k) => P.ouvert ? k : -1).filter(k => k >= 0); if (ouverts.length) r.T.o = ouverts; return r;
  }
  const base = (S, D) => D.html != null ? D.base : elementsDe(S).length - (D.plus || []).length;      // combien de pièces il a sans celles qu'on lui a ajoutées (elles viennent à la fin)
  function changee(i) {                // une pièce que l'on a ajoutée (« neuve »), ou dont le tracé n'est plus celui du site (« change »)
    const S = sel && trouve(sel), D = reglagesDe(sel); return !estDessin(S) || !elementsDe(S)[i] ? "" : i >= base(S, D) ? "neuve" : D.pc && D.pc[i] ? "change" : "";
  }
  function etat_() {                   // ce qui change quand la pièce est à relire
    const S = sel && trouve(sel), h = S && !estVif(S) ? S.innerHTML : ""; let n = h.length; for (let k = 0; k < h.length; k++) n = (n * 31 + h.charCodeAt(k)) >>> 0; const F = estDessin(S) ? cadreDe(S) : null;
    return JSON.stringify([sel, sels.length, rang_(), appareil, empeche(), n, F && [F.x, F.y, F.w, F.h, Math.round(F.l), Math.round(F.t)], reglagesDe(sel).t]);
  }
  function styleNeuve(e, trait) {      // une pièce de plus : la couleur du dessin
    const d = nues(sel), c = principale(d); e.setAttribute("style", trait ? `fill:none;stroke:${c};stroke-width:${+(2 * d.u).toFixed(3)};stroke-linecap:round;stroke-linejoin:round` : `fill:${c};stroke:none`); return e;
  }
  function redessine(o, d, memo, trait) {      // la pièce prend ce tracé, dans tous les dessins choisis (ils sont pareils). memo : ses points, quand le tracé ne dit pas tout ; trait : la pièce neuve n'est faite que de traits ouverts
    const l = sels.length ? sels.slice() : [sel];
    l.forEach(s => {
      const S = trouve(s); if (!estDessin(S)) return; const it = itemDe(s, true), D = it.c.des = it.c.des || {}, vif = estVif(S); let B = null, e = elementsDe(S)[o.i]; if (!e && !o.neuve) return;
      if (vif || D.html != null) {     // tout le dessin est noté : c'en est un autre, ou le site le fait bouger et il s'arrête dans la pose qu'on redessine
        B = doc.createElementNS(NS, "svg"); B.innerHTML = vif ? o.pose || S.innerHTML : D.html; if (vif) { D.fixe = 1; D.base = elementsDe(B).length; } e = elementsDe(B)[o.i];
      } else { if (!D.q) Object.assign(D, nues(s)); if (e) e = e.cloneNode(true); }      // sinon, cette pièce seulement (son chemin est dans q)
      if (!e) { e = styleNeuve(doc.createElementNS(NS, "path"), trait || o.trait); if (B) B.appendChild(e); } else if (e.localName !== "path") e = enTrace(e, (o.allures = o.allures || {})[s] || (o.allures[s] = allureDe(s, o.i)));
      e.querySelectorAll("animate,set,animateMotion").forEach(a => { if (a.localName === "animateMotion" || GEOM.test(a.getAttribute("attributeName") || "")) a.remove(); });      // sinon il reprendrait son tracé aussitôt
      e.setAttribute("d", d); e.style.setProperty("fill-rule", "evenodd"); if (o.droit) e.style.setProperty("fill", "none"); if (!B) e.style.removeProperty("transform");
      if (B) D.html = B.innerHTML; else { const k = o.i - base(S, D); if (k >= 0) (D.plus = D.plus || [])[k] = e.outerHTML; else (D.pc = D.pc || {})[o.i] = e.outerHTML; }
      if (memo) (D.t = D.t || {})[o.i] = memo; else if (D.t) { delete D.t[o.i]; if (!plein(D.t)) delete D.t; }
    });
  }
  function origine(i) {                // la pièce reprend le tracé du site ; celle qu'on avait ajoutée s'en va
    chaque((D, s) => {
      const S = trouve(s), n = S ? base(S, D) : 0, c = P.el[s].c, ote = (o, k) => { if (o[k]) { delete o[k][i]; if (!plein(o[k])) delete o[k]; } }; if (!S) return;
      if (i < n) { ote(D, "pc"); ote(D, "t"); return; }
      if (D.html != null) { const B = doc.createElementNS(NS, "svg"); B.innerHTML = D.html; elementsDe(B)[i].remove(); D.html = B.innerHTML; } else { D.plus.splice(i - n, 1); if (!D.plus.length) delete D.plus; }
      if (D.q) { D.q.splice(i, 1); D.q.forEach((x, j) => { if (j >= i) x[0] = x[0].replace(/\d+/, k => k - 1); }); }      // celles d'après, ajoutées comme elle à la fin du dessin, avancent d'un rang
      [c].concat(AILLEURS.map(q => c[q])).forEach(x => ["p", "t"].forEach(k => { const o = x && x.des && x.des[k]; if (!o) return; x.des[k] = {}; for (const j in o) if (+j !== i) x.des[k][+j > i ? j - 1 : j] = o[j]; if (!plein(x.des[k])) delete x.des[k]; }));
    });
  }
  function copieDe(o) {                // pour la fenêtre : { svg : la copie du dessin, e : la pièce en main, prête à changer de tracé }
    const C = copieVue(trouve(sel)); let e = C.querySelector(`[data-i="${o.i}"]`); C.setAttribute("preserveAspectRatio", "none"); C.setAttribute("class", "fe-dessin");
    if (!e && o.neuve) { e = C.appendChild(styleNeuve(document.createElementNS(NS, "path"), o.trait)); e.setAttribute("data-i", o.i); } else if (e && e.localName !== "path") e = enTrace(e);
    if (e) { e.setAttribute("class", "on"); e.style.setProperty("fill-rule", "evenodd"); if (o.droit) e.style.setProperty("fill", "none"); } return { svg: C, e };
  }
  function pieceSous(C, a, b, sauf) {  // la pièce de cette copie qui est sous un point de son cadre (en %), celle de devant d'abord ; sauf : celle qu'on a déjà en main
    const F = cadreDe(trouve(sel)), A = C.getScreenCTM(), r = 4 * F.w / (C.getBoundingClientRect().width || 1), W_ = C.ownerDocument.defaultView; if (!A) return -1;
    const l = [...C.querySelectorAll("[data-i]")].reverse().filter(e => e.isPointInFill && +e.getAttribute("data-i") !== sauf).map(e => { try { return { e, cs: W_.getComputedStyle(e), m: A.inverse().multiply(e.getScreenCTM()).inverse() }; } catch (x) { return null; } }).filter(Boolean);
    for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const z of l) { let p = C.createSVGPoint(); p.x = F.x + a / 100 * F.w + dx; p.y = F.y + b / 100 * F.h + dy; p = p.matrixTransform(z.m); if ((z.cs.fill !== "none" && z.e.isPointInFill(p)) || (z.cs.stroke !== "none" && z.e.isPointInStroke(p))) return +z.e.getAttribute("data-i"); }
    return -1;
  }

  /* ---------- son nom dans les calques ---------- */
  const NOMS_D = [[/(^|[\s_-])(wheel|roue)/, "Roue"], [/eye|oeil/, "Œil"], [/star(?!t)|etoile/, "Étoile"], [/logo|brand|marque|(^|\s)lg(\s|$)/, "Logo"], [/arrow|fleche|chev|caret/, "Flèche"], [/gear|cog|engrenage/, "Engrenage"], [/burger|hamb/, "Bouton du menu"], [/scribble|gribou|squig/, "Gribouillis"], [/thread|(^|[\s_-])fil($|[\s_-])|wire|corde|rope/, "Fil"], [/pantin|puppet/, "Pantin"], [/crane|bird|oiseau|cocotte/, "Oiseau"], [/moon|lune/, "Lune"], [/sun|soleil/, "Soleil"], [/play/, "Lecture"], [/close|croix/, "Croix"], [/boat|bateau/, "Bateau"], [/(^|\s)loader(\s|$)/, "Dessin d'ouverture"]];
  const NOMS_A = { g: "Engrenage", rk: "Crémaillère", rod: "Bielle", pis: "Piston", spr: "Ressort", ffig: "Funambule", dvl: "Lignes du séparateur" };      // les classes courtes du gabarit, sur le dessin lui-même
  const NOMS_LIENS = [[/instagram\./, "Instagram"], [/facebook\.|fb\.com/, "Facebook"], [/youtube\.|youtu\.be/, "YouTube"], [/vimeo\./, "Vimeo"], [/tiktok\./, "TikTok"], [/linkedin\./, "LinkedIn"], [/whatsapp\.|wa\.me/, "WhatsApp"], [/^mailto:/, "Enveloppe"], [/^tel:/, "Téléphone"]];
  function nom(S) {                    // Œil, Étoile, Instagram… d'après sa classe, celle de la zone qui ne tient que lui, ou son lien ; celui du dessin mis à sa place
    const mis = S.__mepSel && reglagesDe(S.__mepSel); if (mis && mis.html != null && mis.nom) return mis.nom;
    const a = S.closest("a[href]"), h = a ? a.getAttribute("href") : "", l = h && a.querySelectorAll("svg").length === 1 && NOMS_LIENS.find(x => x[0].test(h)); if (l) return "Dessin " + l[1];
    for (const c of S.classList) if (NOMS_A[c]) return NOMS_A[c]; if (S.matches('.st[viewBox="-12 -12 24 24"]')) return "Étoile";
    for (let x = S, n = 0; x && n < 3 && (x === S || x.querySelectorAll("svg").length === 1); x = x.parentElement, n++) { const c = (x.getAttribute("class") || "").toLowerCase(), m = c && NOMS_D.find(y => y[0].test(c)); if (m) return m[1]; }
    return "Dessin";
  }

  const FAITS = {
    dessinPiece: ev => { const v = +ev.currentTarget.dataset.v, L = rangsGeo(nues(sel)), i = L.indexOf(rang_()); choisitPiece(!v ? -1 : i < 0 ? L[v > 0 ? 0 : L.length - 1] : L[i + v] == null ? -1 : L[i + v]); },
    dessinTeinte: ev => { teinte = ev.currentTarget.dataset.v; peint(); },
    dessinTeintes: () => vide_("coul"), dessinPieceZero: () => { const i = rang_(); chaque(d => { if (d.p) { delete d.p[i]; if (!plein(d.p)) delete d.p; } }); },
    dessinZero: () => { if (!svRegle()) (sels.length ? sels : [sel]).forEach(s => { const c = (P.el[s] || {}).c; if (c) AILLEURS.forEach(q => { if (c[q] && c[q].des) c[q].des = {}; }); }); chaque(d => { Object.keys(d).forEach(k => delete d[k]); }); },      // au survol : comme d'ordinaire ; sinon, toutes ses allures
    dessinRetour: () => { chaque(d => { TRACES_.concat("coul", "p", "q", "u").forEach(k => delete d[k]); }); },
    dessinChange: () => { const non = empeche(); if (non) return dit(non); symboles.ouvre({ change: true }); }, dessinFichier: fichier, dessinPoints: () => { const non = empeche(); if (non) return dit(non); FormesEdit.ouvre({ piece: true }); },
    dessinTous: () => { const l = pareils(trouve(sel)).map(selecteur), s = sel; choisit(null); sels = l.filter(x => trouve(x)); sel = sels.includes(s) ? s : sels[0]; rubVoulue = "contenu"; suitSurvol(); peint(); dit(`${sels.length} dessins choisis : les réglages valent pour tous`); },
  };
  const menu_ = () => choisis().length ? [{ l: "Redessiner…", k: "", f: () => FAITS.dessinPoints() }, { l: "Changer le dessin…", f: () => FAITS.dessinChange() }] : [];      // au clic droit
  function chaque(fn) {                // fn(ces réglages, leur objet) : les réglages du dessin, pour tous les dessins choisis, dans l'allure qu'on règle (ordinaire, survol…)
    const l = sels.length ? sels.slice() : [sel];
    l.forEach(s => { const c = (P.el[s] || {}).c, o = c && (svRegle(s) ? c[svCle(s)] : c); if (o && o.des) { fn(o.des, s); if (!plein(o.des)) delete o.des; } });
    rendu(); menage(); l.forEach(s => { if (P.el[s] && vide(P.el[s])) delete P.el[s]; }); rendu(); valide(); peint();      // d'abord la page (le dessin du site a pu revenir), puis ses pièces, notées d'après elle
  }
  const vide_ = k => chaque(d => { delete d[k]; });

  return { estDessin, estVif, lis, nues, note, menage, style, valeur, volet, suit, rafraichit, cadres, vise, sort, choisi, remplace, depuisTexte, pose, credits, nom, pareils, choisitPiece, piece: rang_, elementsDe, rangsGeo, teintes, fige, trace, changee, signe: etat_, cle, voisine, redessine, origine, copieDe, sous: pieceSous, menu: menu_, FAITS };
})();
window.Dessins = Dessins;
