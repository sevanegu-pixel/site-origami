/* Origami Atelier : les dégradés, réglés à la souris. La fenêtre « Dégradé » (ATELIER_FENETRE, flottant.js) montre un grand aperçu, aux proportions de
   l'objet, où l'on tire la direction, le centre ou les points de couleur, puis trois volets : les couleurs (une bande, ou la liste des points d'un
   dégradé libre), les déformations (étirer à la souris, ondes, tourbillon, liquide) et le motif (ovale, répétitions, passages). Le volet de droite n'en
   garde qu'un aperçu (Degrades.bande).
   Un dégradé est rangé ainsi : { t : "" en ligne, "rad" en rond, "con" en éventail, "lib" libre ; a : l'angle ; x, y : le centre ; c1, p1, c2, p2, c3, p3 }.
   À partir de quatre couleurs s'y ajoute s : [[couleur, place], …], qui passe devant c1, c2, c3 (voir degrade() dans moteur.js). Les points libres, les
   déformations et le reste (PLUS) sont décrits et dessinés dans degrades-css.js. Un dégradé libre garde aussi ses couleurs de bande : changer de sorte
   et revenir ne perd rien.
   Degrades.fenetre(source) sert à d'autres réglages que le fond : source = { titre, lit() → le dégradé ou rien, ecrit(le dégradé) }. */
"use strict";
const Degrades = (() => {
  let R = null, src = null, D = null, i = 0, suivie = "", volet = "coul", tenu = 0, dernier = [];      // D : le dégradé montré { t, a, x, y, s } et ses réglages en plus ; i : la couleur choisie (dans un dégradé libre, le point ; -1 : le fond) ; tenu : l'étirement choisi ; dernier : le dernier appui sur une prise
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), rond = v => Math.round(v * 10) / 10, HAUT = { "": "En ligne", rad: "En rond", con: "En éventail", lib: "Libre" }, PLUS = ["e", "n", "mi", "tr", "o", "def", "pts", "b"], VOLETS = { coul: "Couleurs", def: "Déformer", mot: "Motif" };
  const lib = () => D.t === "lib", couleur_ = () => lib() ? i < 0 ? D.b : D.pts[i].c : D.s[i][0], teint = v => { if (!lib()) D.s[i][0] = v; else if (i < 0) D.b = v; else D.pts[i].c = v; };
  /* ---------- couleurs ---------- */
  const alpha = v => { const a = alphaCouleur(v); return a === "" ? 100 : a; };
  const montre = v => { const h = hexCouleur(v) || "#9781ff", a = alpha(v); return a >= 100 ? h : h + Math.round(a * 2.55).toString(16).padStart(2, "0"); };      // la couleur du moment, sans variable du thème (l'appli ne les a pas)
  const pleine = v => HEX.test(v || "") || couleurLiee(v) ? v : hexRgb(v) || "#9781ff";
  function melange(p, q, k) {         // la couleur entre deux autres, comme le navigateur la peint
    const f = v => { const h = hexCouleur(v) || "#000000", a = alpha(v) / 100; return [1, 3, 5].map(n => parseInt(h.slice(n, n + 2), 16)).concat(a); };
    const a = f(p), b = f(q), o = a[3] + (b[3] - a[3]) * k, c = [0, 1, 2].map(n => o ? Math.round((a[n] * a[3] * (1 - k) + b[n] * b[3] * k) / o) : a[n]);
    return "#" + c.map(n => borne(n, 0, 255).toString(16).padStart(2, "0")).join("") + (o < 0.995 ? Math.round(o * 255).toString(16).padStart(2, "0") : "");
  }
  /* ---------- du réglage à la fenêtre, et retour ---------- */
  function ouvreD(d) {
    const s = (Array.isArray(d.s) && d.s.length > 1 ? d.s : d.c3 ? [[d.c1, d.p1], [d.c2, d.p2 == null ? 50 : d.p2], [d.c3, d.p3]] : [[d.c1, d.p1], [d.c2, d.p2]]).map((x, n, l) => [pleine(x[0]), x[1] == null ? (n === l.length - 1 ? 100 : 0) : +x[1]]);
    for (let n = 1; n < s.length; n++) s[n][1] = Math.max(s[n][1], s[n - 1][1]);      // une place plus petite que celle d'avant compte pour celle d'avant
    const D_ = { t: d.t || "", a: d.a, x: d.x, y: d.y, s }; PLUS.forEach(k => { if (d[k] != null) D_[k] = copie({ v: d[k] }).v; });
    if (D_.t === "lib" && !(D_.pts && D_.pts.length)) enLibre(D_);
    return D_;
  }
  function fermeD(D_) {
    const d = {}; if (D_.t) d.t = D_.t; ["a", "x", "y"].forEach(k => { if (D_[k] != null) d[k] = D_[k]; });
    PLUS.forEach(k => { if (D_[k] != null && D_[k] !== false && D_[k] !== "" && !(k === "e" && D_[k] === 100) && !(k === "n" && D_[k] <= 1)) d[k] = copie({ v: D_[k] }).v; });
    if (d.def) { Object.keys(d.def).forEach(k => { if (k === "p" ? !d.def.p.length : !d.def[k].f) delete d.def[k]; }); if (!Object.keys(d.def).length) delete d.def; }
    if (d.pts || d.o || d.def) d.r = D_.r || 1.6;
    const s = D_.s;
    if (s.length <= 3) s.forEach((x, n) => { d["c" + (n + 1)] = x[0]; d["p" + (n + 1)] = rond(x[1]); });
    else { d.c1 = s[0][0]; d.c2 = s[s.length - 1][0]; d.s = s.map(x => [x[0], rond(x[1])]); }
    return d;
  }
  const vu = D_ => Object.assign({}, D_, { s: D_.s.map(x => [montre(x[0]), rond(x[1])]) }, D_.pts ? { pts: D_.pts.map(p => Object.assign({}, p, { c: montre(p.c) })), b: D_.b ? montre(D_.b) : D_.b } : {});
  const enCss = (D_, points) => degradeImages(vu(D_), points).join(","), peint_ = (e, D_, points) => { e.style.backgroundImage = enCss(D_, points); e.style.backgroundSize = "100% 100%"; };
  const enLigne = D_ => degrade({ a: 90, s: vu(D_).s });
  const angle = () => D.a == null ? (D.t === "con" ? 0 : 180) : D.a, cx = () => D.x == null ? 50 : D.x, cy = () => D.y == null ? 50 : D.y;

  /* ---------- le dégradé libre ---------- */
  const PLACES = [[22, 26], [80, 20], [68, 82], [16, 84], [48, 50], [92, 58]];
  function enLibre(D_) {              // des points d'après les couleurs qu'avait le dégradé
    const c = D_.s.map(x => x[0]), roue = D_.t === "rad" ? c.slice().reverse() : c, n = borne(c.length, 3, 6); D_.b = roue[0];
    D_.pts = PLACES.slice(0, n).map((p, k) => ({ x: p[0], y: p[1], c: roue[(k + 1) % roue.length], w: 62, h: 70, r: 0, f: 0 }));
  }
  const auHasard = (a, b) => Math.round(a + Math.random() * (b - a));
  function pointNeuf(x, y) {          // une couleur du dégradé qui sert moins que les autres
    const sert = v => D.pts.filter(p => p.c === v).length + (D.b === v ? 1 : 0), c = [...new Set(D.s.map(q => q[0]).concat(D.pts.map(p => p.c)))].sort((a, b) => sert(a) - sert(b))[0];
    D.pts.push({ x: Math.round(x), y: Math.round(y), c, w: 40, h: 45, r: 0, f: 0 }); i = D.pts.length - 1;
  }
  const def = (k, plein) => { const f = D.def = D.def || {}; return f[k] = f[k] || plein; };

  const FOND = {                      // le fond des objets choisis
    titre: "Dégradé",
    lit: () => { const c = (P.el[sel] || {}).c; return c && c.deg && c.deg.c1 && c.deg.c2 ? c.deg : null; },
    ecrit: d => { (sels.length ? sels : [sel]).forEach(s => { if (s) itemDe(s, true).c.deg = copie(d); }); },
  };
  function pose(fini) {               // la page suit pendant le geste ; un geste entier ne fait qu'un pas dans « Annuler »
    if (jadis || !D) return;
    if (D.s.some(x => couleurLiee(x[0]))) fixeTheme();
    src.ecrit(fermeD(D)); rendu();
    if (fini) { valide(); peint(); note(); }
  }
  const note = () => { suivie = JSON.stringify([sels, src && src.lit()]); };

  /* ---------- la fenêtre ---------- */
  async function fenetre(source) {
    if (!source && !FOND.lit()) return;
    const r = await window.ATELIER_FENETRE("degrade", (source || FOND).titre || "Dégradé", 350, 660);
    if (!r) return;
    src = source || FOND;
    if (R !== r) {
      R = r; r.classList.add("deg"); branche(r); ecarteFenetre(r, "degrade");
      r.addEventListener("atelier-ferme", () => { if (R === r) R = src = D = null; }, { once: true });
    }
    relit(true);
  }
  function relit(neuf) {
    const d = src.lit(); D = d ? ouvreD(d) : null;
    if (neuf || !D) i = tenu = 0; else { i = Math.min(i, (lib() ? D.pts : D.s).length - 1); if (!lib()) i = Math.max(0, i); }
    if (D) { const e = src.boite ? src.boite() : typeof sel === "string" && sel && trouve(sel), b = e && (estSepSite(e) ? cadreSep(e) : e.getBoundingClientRect()); D.r = b && b.width > 1 && b.height > 1 ? borne(Math.round(b.width / b.height * 100) / 100, 0.1, 12) : d.r || 1.6; }
    note(); dessine();
  }
  function suit() {                   // à chaque dessin du volet : un autre objet choisi, un « Annuler »
    if (!R) return;
    const s = JSON.stringify([sels, src.lit()]); if (s === suivie) return;
    relit(JSON.stringify(JSON.parse(suivie || "[[]]")[0]) !== JSON.stringify(sels));
  }
  const tousFaits = () => {
    const c = couleursTheme().map(x => ecritLiee(x.id, x.v.slice(0, 7))), l = [];
    for (let a = 0; a < c.length && l.length < 4; a++) for (let b = a + 1; b < c.length && l.length < 4; b++) if (a > 1 || b > 2) l.push([[c[a], 0], [c[b], 100]]);
    return l.concat([["#9781ff", "#ed11ff"], ["#281467", "#9781ff", "#ffd6f5"], ["#0b0a10", "#281467"], ["#ff5f6d", "#ffc371"], ["#f83600", "#f9d423"], ["#fc466b", "#3f5efb"], ["#00c6ff", "#0072ff"], ["#11998e", "#38ef7d"],
      ["#134e5e", "#71b280"], ["#0f2027", "#203a43", "#2c5364"], ["#fdfbfb", "#d7d2cc"], ["#833ab4", "#fd1d1d", "#fcb045"], ["#ff0040", "#ff9900", "#ffee00", "#22cc66", "#2277ff", "#9933ff"], ["#000000", "#00000000"], ["#ffffff", "#ffffff00"], ["#9781ff", "#9781ff00"]].map(x => x.map((k, n) => [k, Math.round(n * 100 / (x.length - 1))])));
  };
  let faits = [];
  function dessine() {
    if (!R) return;
    if (!D) { R.innerHTML = `<p class="petit">${sel && src === FOND ? "L'objet choisi n'a pas de dégradé." : "Choisir dans la page un objet qui a un dégradé."}</p>${sel && panneau.querySelector('[data-act="degrade"]') ? `<div class="outils"><button data-neuf class="fort">Lui en donner un</button></div>` : ""}`; return; }
    faits = tousFaits();
    R.innerHTML = `<div class="deg-haut"><div class="segs deg-sorte">${Object.keys(HAUT).map(t => `<button data-t="${t}">${HAUT[t]}</button>`).join("")}</div>
      <div class="deg-vue damier" style="height:${Math.round(borne(320 / D.r, 130, 250))}px"><i class="deg-peint"></i><svg></svg><div class="deg-prises"></div></div>
      <div class="segs deg-volets">${Object.keys(VOLETS).map(k => `<button data-volet="${k}">${VOLETS[k]}</button>`).join("")}</div></div>
      <div class="deg-pan"></div>`;
    pan();
  }
  /* ---------- les trois volets ---------- */
  function pan() {
    if (volet === "mot" && lib()) volet = "coul";      // un dégradé libre n'a pas de motif
    R.querySelectorAll("[data-volet]").forEach(b => { b.classList.toggle("on", b.dataset.volet === volet); b.hidden = b.dataset.volet === "mot" && lib(); });
    R.querySelector(".deg-pan").innerHTML = { coul: panCouleurs, def: panDeforme, mot: panMotif }[volet]();
    if (volet === "coul") { nombres(); arrets(); teinte(); peintFaits(".deg-faits i", faits.map(s => avecCouleurs(s))); }
    if (volet === "def") peintFaits(".deg-faits i", DEFAITS.map(x => Object.assign({}, D, { def: x[1] })));
    peintVue();
  }
  const peintFaits = (q, l) => R.querySelectorAll(q).forEach((e, n) => peint_(e, l[n], 1800));
  const avecCouleurs = s => lib() ? Object.assign({}, D, { s, b: s[0][0], pts: D.pts.map((p, n) => Object.assign({}, p, { c: s[(n + 1) % s.length][0] })) }) : { t: "", a: 90, s };
  const glisse = (nom, k, v, min, max, pas, u, titre) => `<div class="deg-gl"${titre ? ` title="${esc(titre)}"` : ""}><label>${nom}</label><input type="range" data-g="${k}" min="${min}" max="${max}" step="${pas}" value="${v}"><input type="number" data-g="${k}" min="${min}" max="${max}" step="${pas}" value="${v}"><span class="petit">${u || ""}</span></div>`;
  const tuiles = l => `<div class="deg-faits">${l.map((x, n) => `<button data-fait="${n}" class="damier" title="${esc(x)}"><i></i></button>`).join("")}</div>`;
  const panCouleurs = () => `<div class="deg-nombres"></div>
      ${lib() ? `<div class="deg-points"></div><p class="petit">Un clic dans l'aperçu pose un point de couleur. Tirer un point le déplace ; ses deux petites poignées l'étirent et le tournent.</p>`
    : `<div class="deg-bande damier" title="Un clic ajoute une couleur"><i></i><div class="deg-arrets"></div></div><p class="petit">Glisser une couleur la déplace, un clic sur la bande en ajoute une, la tirer vers le bas la retire.</p>`}
      <div class="deg-couleur"></div>
      <div class="outils">${lib() ? `<button data-f="hasard" title="D'autres places et d'autres tailles, avec les mêmes couleurs">🎲 Au hasard</button><button data-f="devant" title="Passer ce point devant les autres">Mettre devant</button>` : `<button data-f="inverse">⇄ Inverser</button><button data-f="egal">Espacer également</button>`}</div>
      <h4>Tout faits</h4>${tuiles(faits.map(() => "Prendre ces couleurs"))}`;
  const DEFAITS = [["Vagues", { o: { f: 9, n: 2.5, a: 0, d: 0 } }], ["Rideau", { o: { f: 16, n: 5, a: 90, d: 20 } }], ["Tourbillon", { t: { f: 300, r: 90, x: 50, y: 50 } }], ["Soie", { l: { f: 26, n: 1.4, g: 4 } }], ["Marbre", { l: { f: 45, n: 2.6, g: 9 }, o: { f: 6, n: 2, a: 30, d: 0 } }],
    ["Flamme", { p: [[50, 60, 50, 15, 45], [25, 70, 32, 38, 30], [76, 72, 68, 42, 30]] }], ["Pli", { p: [[25, 25, 60, 55, 50], [78, 80, 45, 50, 45]] }], ["Encre", { l: { f: 34, n: 3.4, g: 21 }, t: { f: 160, r: 100, x: 45, y: 55 } }], ["Goutte", { t: { f: 90, r: 70, x: 65, y: 35 }, p: [[65, 35, 65, 75, 40]] }], ["Aucune déformation", {}]];
  function panDeforme() {
    const f = D.def || {}, o = f.o || {}, t = f.t || {}, l = f.l || {}, p = f.p || [], q = p[tenu];
    return `<p class="petit">Tirer dans l'aperçu étire les couleurs à cet endroit, autant de fois qu'on veut.</p>
      ${p.length ? glisse("Largeur", "p.4", q ? q[4] : 35, 8, 100, 1, "%", "L'étendue touchée par l'étirement choisi") + `<div class="outils"><button data-f="depince">Retirer cet étirement</button><button data-f="lisse">Les retirer tous</button></div>` : ""}
      <h4>Ondes</h4>${glisse("Force", "o.f", o.f || 0, 0, 40, 1, "%")}${o.f ? glisse("Nombre", "o.n", o.n || 3, 0.5, 15, 0.5) + glisse("Angle", "o.a", o.a || 0, 0, 360, 5, "°") + glisse("Décalage", "o.d", o.d || 0, 0, 100, 1, "%") : ""}
      <h4>Tourbillon</h4>${glisse("Force", "t.f", t.f || 0, -720, 720, 10, "°", "Vers la gauche ou vers la droite")}${t.f ? glisse("Étendue", "t.r", t.r || 60, 10, 200, 5, "%") + `<p class="petit">Le rond blanc de l'aperçu déplace son centre.</p>` : ""}
      <h4>Liquide</h4>${glisse("Force", "l.f", l.f || 0, 0, 80, 1, "%")}${l.f ? glisse("Finesse", "l.n", l.n || 2, 0.5, 8, 0.1) + `<div class="outils"><button data-f="autre">🎲 Un autre dessin</button></div>` : ""}
      <h4>Toutes faites</h4>${tuiles(DEFAITS.map(x => x[0]))}`;
  }
  const panMotif = () => `${D.t === "rad" ? `<div class="deg-gl"><label>Forme</label><div class="segs"><button data-ovale="0"${D.o ? "" : ' class="on"'}>Cercle</button><button data-ovale="1"${D.o ? ' class="on"' : ""}>Ovale</button></div></div>${D.o ? glisse("Largeur", "ov.0", Math.round(D.o[0]), 2, 200, 1, "%") + glisse("Hauteur", "ov.1", Math.round(D.o[1]), 2, 200, 1, "%") + glisse("Angle", "ov.2", Math.round(D.o[2] || 0), -180, 180, 5, "°") : glisse("Taille", "e", D.e || 100, 5, 300, 5, "%")}` : ""}
      ${glisse("Répéter", "n", D.n || 1, 1, 30, 1, "×")}<label class="deg-case"><input type="checkbox" data-mi${D.mi ? " checked" : ""}> Aller-retour, sans coupure entre deux répétitions</label>
      <div class="deg-gl"><label>Passages</label><div class="segs">${[["", "Fondus"], ["doux", "Doux"], ["net", "Nets"]].map(x => `<button data-tr="${x[0]}"${(D.tr || "") === x[0] ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div></div>`;
  /* ---------- l'aperçu et ses prises ---------- */
  const S = () => Math.sqrt(D.r), bout = (x, y, w, h, r, k) => { const a = (r || 0) * Math.PI / 180, u = Math.cos(k) * w / 100 * S(), v = Math.sin(k) * h / 100 / S(); return [x + (u * Math.cos(a) - v * Math.sin(a)) / S() * 100, y + (u * Math.sin(a) + v * Math.cos(a)) * S() * 100]; };      // un point du bord d'un ovale, en % de l'objet
  let cote = null;                    // pendant qu'on tire une poignée d'ovale, le côté où elle est
  function poignee(O, nom) {          // une poignée sort de l'aperçu : celle d'en face fait le même travail
    const k0 = nom === "w" ? 0 : Math.PI / 2, a = bout(O.x, O.y, O.w, O.h, O.r, k0), b = bout(O.x, O.y, O.w, O.h, O.r, k0 + Math.PI), vue = p => p.every(v => v >= 1 && v <= 99);
    const autre = cote && cote[0] === nom ? cote[1] : !vue(a) && vue(b); return { p: autre ? b : a, autre };
  }
  const ovale = () => lib() ? i >= 0 && D.pts[i] : D.t === "rad" && D.o ? { x: cx(), y: cy(), w: D.o[0], h: D.o[1], r: D.o[2] || 0 } : null;
  const poseOvale = o => { if (lib()) Object.assign(D.pts[i], o); else D.o = [o.w == null ? D.o[0] : o.w, o.h == null ? D.o[1] : o.h, o.r == null ? D.o[2] || 0 : o.r]; };
  function prises() {                 // ce qui s'attrape dans l'aperçu : [nom, x %, y %, classe, titre]
    const l = [], O = ovale();
    if (volet === "def") {
      ((D.def || {}).p || []).forEach((p, n) => l.push(["a" + n, p[0], p[1], "deg-depart", "D'où part l'étirement"], ["b" + n, p[2], p[3], "deg-pince" + (n === tenu ? " on" : ""), "Tirer : jusqu'où vont les couleurs (double-clic : retirer)"]));
      const t = (D.def || {}).t; if (t && t.f) l.push(["t", t.x == null ? 50 : t.x, t.y == null ? 50 : t.y, "deg-centre", "Le centre du tourbillon"]);
      return l;
    }
    if (lib()) D.pts.forEach((p, n) => l.push(["p" + n, p.x, p.y, "deg-point" + (n === i ? " on" : ""), "Tirer : le déplacer (double-clic : le retirer)"]));
    else if (D.t) l.push(["c", cx(), cy(), "deg-centre", "Glisser : le centre du dégradé"]);
    if (O) l.push(["w", ...poignee(O, "w").p, "deg-mini", "Tirer : sa largeur et son angle"], ["h", ...poignee(O, "h").p, "deg-mini", "Tirer : sa hauteur"]);
    if (!lib() && D.t !== "rad") l.push(["d", 0, 0, "deg-bout", "Glisser : la direction (Maj : de 15° en 15°)"]);
    return l;
  }
  let signe = "";
  function peintVue() {               // ce qui bouge pendant un geste : l'aperçu, les prises, les nombres
    const V = R.querySelector(".deg-vue"), W = V.clientWidth, H = V.clientHeight, a = angle() * Math.PI / 180, t = D.t, l = prises(), P = V.querySelector(".deg-prises"), svg = V.querySelector("svg");
    peint_(V.querySelector(".deg-peint"), D);
    R.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === t));
    const s = l.map(p => p[0]).join(); if (s !== signe || P.children.length !== l.length) { signe = s; P.innerHTML = l.map(p => `<b data-p="${p[0]}" tabindex="0" title="${esc(p[4])}">${p[0][0] === "p" ? "<i></i>" : ""}</b>`).join(""); }
    let dessin = "";
    const trait = (x1, y1, x2, y2) => { dessin += `<line x1="${rond(x1)}" y1="${rond(y1)}" x2="${rond(x2)}" y2="${rond(y2)}"/>`; };
    l.forEach((p, n) => {
      const e = P.children[n]; let x = p[1] * W / 100, y = p[2] * H / 100;
      if (p[0] === "d") { const X = t ? cx() * W / 100 : W / 2, Y = t ? cy() * H / 100 : H / 2, r = Math.min(W, H) * 0.38, dx = Math.sin(a) * r, dy = -Math.cos(a) * r; x = X + dx; y = Y + dy; trait(t ? X : X - dx, t ? Y : Y - dy, borne(x, 9, W - 9), borne(y, 9, H - 9)); }
      e.className = p[3]; e.style.left = borne(x, 7, W - 7) + "px"; e.style.top = borne(y, 7, H - 7) + "px";
      if (p[0][0] === "p") e.firstChild.style.background = montre(D.pts[n].c);
      if (p[0][0] === "b") trait(l[n - 1][1] * W / 100, l[n - 1][2] * H / 100, x, y);
    });
    const O = volet !== "def" && ovale();
    if (O) { const tour = []; for (let k = 0; k <= 48; k++) { const q = bout(O.x, O.y, O.w, O.h, O.r, k / 24 * Math.PI); tour.push(rond(q[0] * W / 100) + "," + rond(q[1] * H / 100)); } dessin += `<polyline points="${tour.join(" ")}"/>`; }
    svg.innerHTML = dessin;
    const B = R.querySelector(".deg-bande>i"); if (B) B.style.background = enLigne(D);
    const N = Object.assign({ a: angle(), x: cx(), y: cy() }, lib() && i >= 0 ? D.pts[i] : {});
    R.querySelectorAll(".deg-nombres input").forEach(n => { if (n !== n.ownerDocument.activeElement) n.value = Math.round(N[n.dataset.n]); });
    R.querySelectorAll(".deg-arrets b").forEach((b, n) => { b.style.left = D.s[n][1] + "%"; b.querySelector("i").style.background = montre(D.s[n][0]); b.classList.toggle("on", n === i); });
    R.querySelectorAll(".deg-points [data-i]").forEach(b => { const n = +b.dataset.i; b.classList.toggle("on", n === i); b.querySelector("i").style.background = montre(n < 0 ? D.b : D.pts[n].c); });
    const p = R.querySelector("[data-place]"); if (p && p !== p.ownerDocument.activeElement) p.value = rond(D.s[i][1]);
  }
  const case_ = (nom, k, min, max, u) => `<label>${nom} <input type="number" data-n="${k}" min="${min}" max="${max}"><span class="petit">${u}</span></label>`;
  function nombres() {
    const N = R.querySelector(".deg-nombres"); if (!N) return;
    N.innerHTML = lib() ? i < 0 ? `<span class="petit">La couleur du fond, sous les points.</span>` : case_("↔", "x", -50, 150, "%") + case_("↕", "y", -50, 150, "%") + case_("Angle", "r", -180, 180, "°") + case_("Largeur", "w", 2, 200, "%") + case_("Hauteur", "h", 2, 200, "%")
      : (D.t === "rad" ? "" : case_("Angle", "a", 0, 360, "°")) + (D.t ? case_("Centre ↔", "x", 0, 100, "%") + case_("↕", "y", 0, 100, "%") : `<div class="segs">${[[0, "↑"], [45, "↗"], [90, "→"], [135, "↘"], [180, "↓"], [225, "↙"], [270, "←"], [315, "↖"]].map(x => `<button data-angle="${x[0]}" title="${x[0]}°">${x[1]}</button>`).join("")}</div>`);
  }
  function arrets() {
    const A = R.querySelector(".deg-arrets"), P = R.querySelector(".deg-points");
    if (A) A.innerHTML = D.s.map((x, n) => `<b tabindex="0" data-i="${n}" role="slider" aria-label="Couleur ${n + 1}" class="damier"><i></i></b>`).join("");
    if (P) P.innerHTML = D.pts.map((p, n) => `<button data-i="${n}" class="damier" title="Point ${n + 1}"><i></i></button>`).join("") + `<button data-f="point" title="Ajouter un point">＋</button><span class="petit">Fond</span><button data-i="-1" class="damier" title="La couleur du fond"><i></i></button>`;
  }
  function teinte() {
    const C = R.querySelector(".deg-couleur"); if (!C) return;
    const v = couleur_(), l = couleurLiee(v), past = (c, val, plus) => `<i class="${plus}${(l ? val === ecritLiee(l.id, l.hex) || (couleurLiee(val) || {}).id === l.id : !couleurLiee(val) && val.toLowerCase() === (hexCouleur(v) || "")) ? " on" : ""}" style="background:${c}" data-c="${esc(val)}"></i>`;
    const droite = lib() ? i < 0 ? "" : `<label title="0 : un halo tout doux ; 100 : un bord net">Netteté <input type="number" data-n="f" min="0" max="100" step="5" value="${Math.round(D.pts[i].f || 0)}"><span class="petit">%</span></label><button data-f="retire" title="Retirer ce point"${D.pts.length < 2 ? " disabled" : ""}>🗑</button>`
      : `<label>Place <input type="number" data-place min="0" max="100" value="${rond(D.s[i][1])}"><span class="petit">%</span></label><button data-f="retire" title="Retirer cette couleur"${D.s.length < 3 ? " disabled" : ""}>🗑</button>`;
    C.innerHTML = `<div class="deg-rang"><input type="color" data-couleur value="${hexCouleur(v) || "#9781ff"}" title="La couleur choisie"><label>Opacité <input type="number" data-alpha-deg min="0" max="100" step="5" value="${alpha(v)}"><span class="petit">%</span></label>${droite}</div>
      <div class="pastilles">${couleursTheme().map(c => past(c.v, ecritLiee(c.id, c.v.slice(0, 7)), "liee")).join("")}${COULEURS.map(c => past(c, c, "")).join("")}</div>`;
  }
  const choisit_ = n => { i = n; if (lib()) nombres(); teinte(); peintVue(); };
  function retire(n) { const l = lib() ? D.pts : D.s; if (n < 0 || l.length < (lib() ? 2 : 3)) return false; l.splice(n, 1); i = Math.min(n, l.length - 1); if (lib()) nombres(); arrets(); teinte(); peintVue(); return true; }
  function depince(n) { const p = (D.def || {}).p; if (!p || !p[n]) return false; p.splice(n, 1); tenu = Math.max(0, Math.min(tenu, p.length - 1)); pan(); return true; }
  function range_() { const x = D.s[i]; D.s.sort((a, b) => a[1] - b[1]); i = D.s.indexOf(x); }
  function ajoute(p) {
    const s = D.s, n = s.findIndex(x => x[1] > p), a = n < 0 ? s[s.length - 1] : s[Math.max(0, n - 1)], b = n < 0 ? a : s[n], k = b[1] > a[1] ? borne((p - a[1]) / (b[1] - a[1]), 0, 1) : 0;
    const x = [melange(a[0], b[0], k), rond(p)]; s.splice(n < 0 ? s.length : n, 0, x); i = s.indexOf(x); arrets(); teinte(); peintVue();
  }

  /* ---------- les gestes ---------- */
  function tire(ev, bouge, fin) {     // un écran par-dessus tout, le temps du geste : sans lui, la page (un cadre à part) garde les mouvements
    const W = R.ownerDocument.defaultView, e = R.ownerDocument.createElement("div"); e.className = "flot-ecran"; e.style.cursor = "grabbing"; R.ownerDocument.body.appendChild(e);
    let image = 0, der = null; const passe = () => { image = 0; if (R && D && der) bouge(der); };
    const b = x => { der = x; if (!image) image = W.requestAnimationFrame(passe); }, f = () => { ["pointermove", "pointerup", "pointercancel", "blur"].forEach(n => W.removeEventListener(n, n === "pointermove" ? b : f, true)); if (image) { W.cancelAnimationFrame(image); passe(); } e.remove(); if (R && D) { if (fin) fin(); pose(true); } };
    W.addEventListener("pointermove", b, true); W.addEventListener("pointerup", f, true); W.addEventListener("pointercancel", f, true); W.addEventListener("blur", f, true);
  }
  function regle(k, v) {              // un curseur : « e », « n », « g », « ov.0 » (l'ovale), « p.4 » (l'étirement choisi), « o.f » (une déformation)
    const [a, b] = k.split(".");
    if (b == null) D[a] = v; else if (a === "ov") D.o[+b] = v; else if (a === "p") { const p = (D.def || {}).p; if (p && p[tenu]) p[tenu][4] = v; } else def(a, a === "l" ? { g: 1 } : {})[b] = v;
  }
  function branche(r) {
    r.addEventListener("pointerdown", ev => {
      if (ev.button || !D) return;
      const t = ev.target, V = t.closest(".deg-vue"), A = t.closest(".deg-arrets b"), B = t.closest(".deg-bande");
      const nom = A ? "s" + A.dataset.i : (t.closest("[data-p]") || { dataset: {} }).dataset.p || "", encore = nom && dernier[0] === nom && ev.timeStamp - dernier[1] < 400 && Math.hypot(ev.clientX - dernier[2], ev.clientY - dernier[3]) < 5;
      dernier = [nom, ev.timeStamp, ev.clientX, ev.clientY];      // le double-clic se compte ici : l'écran posé pendant un geste prend le relâchement, le navigateur n'en voit pas un
      if (encore && (A ? retire(+A.dataset.i) : nom[0] === "p" ? retire(+nom.slice(1)) : nom[0] === "b" && depince(+nom.slice(1)))) { ev.preventDefault(); dernier = []; pose(true); return; }
      if (V) {
        ev.preventDefault();
        const q = V.getBoundingClientRect(), ou = e => [(e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100], cran = (v, e) => { v = borne(Math.round(v), 0, 100); return !e.altKey && Math.abs(v - 50) < 3 ? 50 : v; };      // le milieu attire
        const e0 = t.closest("[data-p]"), [x0, y0] = ou(ev); let k = e0 ? e0.dataset.p : "", va = null, apres = null;
        if (volet === "def") {
          if (!k) { const l = def("p", []); l.push([rond(x0), rond(y0), rond(x0), rond(y0), l[tenu] ? l[tenu][4] : 35]); tenu = l.length - 1; k = "b" + tenu; apres = () => { const p = D.def.p[tenu]; if (p && Math.hypot(p[2] - p[0], p[3] - p[1]) < 2) D.def.p.splice(tenu, 1); tenu = Math.max(0, Math.min(tenu, D.def.p.length - 1)); pan(); }; }      // un simple clic ne laisse rien
          else if (k !== "t") { if (+k.slice(1) !== tenu) { tenu = +k.slice(1); pan(); } }
          va = e => { const [x, y] = ou(e); if (k === "t") { D.def.t.x = cran(x, e); D.def.t.y = cran(y, e); } else { const p = D.def.p[tenu], n = k[0] === "a" ? 0 : 2; p[n] = rond(borne(x, 0, 100)); p[n + 1] = rond(borne(y, 0, 100)); } };
        } else if (k === "w" || k === "h") {
          const O = ovale(); cote = [k, poignee(O, k).autre]; const demi = cote[1] ? 180 : 0; apres = () => { cote = null; peintVue(); };
          va = e => {
            const [x, y] = ou(e), X = (x - O.x) / 100 * S(), Y = (y - O.y) / 100 / S(); if (Math.hypot(X, Y) < 0.01) return;
            if (k === "h") { const a = O.r * Math.PI / 180; poseOvale({ h: borne(Math.round(Math.abs(Y * Math.cos(a) - X * Math.sin(a)) * S() * 100), 2, 200) }); O.h = ovale().h; return; }
            let a = Math.atan2(Y, X) * 180 / Math.PI - demi; if (a <= -180) a += 360; const pas = e.shiftKey ? 15 : 1; a = Math.round(a / pas) * pas; if (!e.altKey) { const d = Math.round(a / 90) * 90; if (Math.abs(a - d) < 5) a = d; }      // l'horizontale et la verticale attirent
            poseOvale({ w: borne(Math.round(Math.hypot(X, Y) / S() * 100), 2, 200), r: a }); O.r = a;
          };
        } else if (lib()) {
          if (!k) { if (D.pts.length >= 12) return; pointNeuf(x0, y0); nombres(); arrets(); teinte(); } else if (+k.slice(1) !== i) choisit_(+k.slice(1));
          const p = D.pts[i], dx = p.x - x0, dy = p.y - y0; va = e => { const [x, y] = ou(e); p.x = cran(x + dx, e); p.y = cran(y + dy, e); };
        } else if (D.t === "rad" || k === "c") va = e => { const [x, y] = ou(e); D.x = cran(x, e); D.y = cran(y, e); };
        else va = e => { const x = e.clientX - q.left, y = e.clientY - q.top, X = D.t ? cx() * q.width / 100 : q.width / 2, Y = D.t ? cy() * q.height / 100 : q.height / 2; if (Math.hypot(x - X, y - Y) < 4) return; let a = Math.atan2(x - X, Y - y) * 180 / Math.PI; const pas = e.shiftKey ? 15 : 1; a = (Math.round(a / pas) * pas + 360) % 360; if (!e.shiftKey && !e.altKey) { const d = Math.round(a / 45) * 45; if (Math.abs(a - d) < 3) a = d % 360; } D.a = a; };
        const suitG = e => { va(e); peintVue(); pose(); };
        if (!e0 || k === "d" || k === "c") suitG(ev); else peintVue();
        const g = r.querySelector(`[data-p="${k || "p" + i}"]`); if (g) g.focus({ preventScroll: true });
        tire(ev, suitG, apres);
      } else if (B) {
        ev.preventDefault();
        const q = B.getBoundingClientRect(), ou = e => borne((e.clientX - q.left) / q.width * 100, 0, 100);
        if (A) choisit_(+A.dataset.i); else { ajoute(ou(ev)); pose(); }
        const b0 = r.querySelectorAll(".deg-arrets b")[i]; b0.focus({ preventScroll: true });
        const x = D.s[i], ecart = A ? x[1] - ou(ev) : 0, x0 = ev.clientX; let parti = false, hors = false;
        tire(ev, e => {
          if (!parti && Math.hypot(e.clientX - x0, e.clientY - ev.clientY) < 3) return; parti = true;
          hors = D.s.length > 2 && (e.clientY > q.bottom + 45 || e.clientY < q.top - 45);
          x[1] = rond(borne(ou(e) + ecart, 0, 100)); const avant = i; range_(); if (avant !== i) arrets();
          peintVue(); const el = r.querySelectorAll(".deg-arrets b")[i]; if (el) el.classList.toggle("part", hors); pose();
        }, () => { if (hors) retire(i); else teinte(); });
      }
    });
    r.addEventListener("dragstart", ev => ev.preventDefault());
    r.addEventListener("input", ev => {
      const e = ev.target, v = e.value === "" ? null : +e.value; if (!D) return;
      if (e.matches("[data-couleur]")) { const a = alpha(couleur_()); teint(a < 100 ? avecAlpha(e.value, a) : e.value); }
      else if (e.matches("[data-alpha-deg]")) teint(avecAlpha(pleine(couleur_()), borne(v == null ? 100 : v, 0, 100)));
      else if (e.matches("[data-place]")) { if (v == null) return; D.s[i][1] = borne(v, 0, 100); const avant = i; range_(); if (avant !== i) arrets(); }
      else if (e.matches("[data-mi]")) D.mi = e.checked ? 1 : undefined;
      else if (e.dataset.g) { if (v == null) return; regle(e.dataset.g, borne(v, +e.min, +e.max)); r.querySelectorAll(`[data-g="${e.dataset.g}"]`).forEach(x => { if (x !== e) x.value = v; }); }
      else if (e.dataset.n && lib()) { if (v == null || i < 0) return; D.pts[i][e.dataset.n] = borne(v, +e.min, +e.max); }
      else if (e.dataset.n) D[e.dataset.n] = v == null ? undefined : e.dataset.n === "a" ? ((v % 360) + 360) % 360 : borne(v, 0, 100);
      else return;
      peintVue(); pose();
    });
    r.addEventListener("change", ev => { if (D && ev.target.matches("input")) { pose(true); if (D && ev.target.dataset.g && volet === "def") pan(); else if (D) teinte(); } });
    r.addEventListener("click", ev => {
      const b = ev.target.closest("button,.pastilles i"); if (!b) return;
      if (b.hasAttribute("data-neuf")) { const n = panneau.querySelector('[data-act="degrade"]'); if (n) n.click(); return; }
      if (!D) return;
      if (b.dataset.volet) { volet = b.dataset.volet; pan(); return; }
      if (b.dataset.t != null) { const avant = lib(); D.t = b.dataset.t; if (lib() && !(D.pts && D.pts.length)) { D.t = ""; enLibre(D); D.t = "lib"; } if (avant !== lib()) i = 0; pan(); }
      else if (b.dataset.i != null) { choisit_(+b.dataset.i); return; }
      else if (b.dataset.tr != null) { D.tr = b.dataset.tr || undefined; pan(); }
      else if (b.dataset.ovale) { D.o = +b.dataset.ovale ? D.o || [60, 40, 0] : undefined; pan(); }
      else if (b.dataset.f === "point") { const p = PLACES[D.pts.length % PLACES.length]; if (D.pts.length >= 12) return; pointNeuf(p[0], p[1]); nombres(); arrets(); teinte(); }
      else if (b.dataset.f === "hasard") { D.pts.forEach(p => { p.x = auHasard(2, 98); p.y = auHasard(2, 98); p.w = auHasard(30, 85); p.h = auHasard(35, 95); p.r = auHasard(-6, 6) * 15; }); nombres(); }
      else if (b.dataset.f === "devant") { if (i < 0) return; D.pts.push(D.pts.splice(i, 1)[0]); i = D.pts.length - 1; arrets(); }
      else if (b.dataset.f === "depince") { if (!depince(tenu)) return; }
      else if (b.dataset.f === "lisse") { D.def.p = []; tenu = 0; pan(); }
      else if (b.dataset.f === "autre") { def("l", {}).g = auHasard(1, 9999); pan(); }
      else if (b.dataset.fait && volet === "def") { D.def = copie(DEFAITS[+b.dataset.fait][1]); tenu = 0; pan(); }
      else if (b.dataset.fait && lib()) { const x = copie(avecCouleurs(faits[+b.dataset.fait])); D.s = x.s; D.b = x.b; D.pts = x.pts; arrets(); teinte(); }
      else if (b.dataset.angle) D.a = +b.dataset.angle;
      else if (b.dataset.fait) { D.s = copie({ s: faits[+b.dataset.fait] }).s; i = 0; arrets(); teinte(); }
      else if (b.dataset.f === "inverse") { D.s = D.s.map(x => [x[0], rond(100 - x[1])]).reverse(); i = D.s.length - 1 - i; teinte(); }
      else if (b.dataset.f === "egal") D.s.forEach((x, n) => { x[1] = rond(n * 100 / (D.s.length - 1)); });
      else if (b.dataset.f === "retire") { if (!retire(i)) return; }
      else if (b.dataset.c) { const a = alpha(couleur_()); teint(a < 100 ? avecAlpha(b.dataset.c, a) : b.dataset.c); teinte(); }
      else return;
      peintVue(); pose(true);
    });
    r.addEventListener("keydown", ev => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "z" && !ev.target.matches("input[type=number]")) { ev.preventDefault(); if (ev.shiftKey) recule(avenir, pile); else recule(pile, avenir); return; }
      const G = D && ev.target.closest && ev.target.closest("[data-p]");
      if (G) {                        // une prise de l'aperçu, au clavier : les flèches la déplacent, Suppr la retire
        const K = G.dataset.p, n = +K.slice(1), m = (ev.shiftKey ? 10 : 1), dx = ev.key === "ArrowLeft" ? -m : ev.key === "ArrowRight" ? m : 0, dy = ev.key === "ArrowUp" ? -m : ev.key === "ArrowDown" ? m : 0;
        if (ev.key === "Delete" || ev.key === "Backspace") { if (!(K[0] === "p" ? retire(n) : K[0] === "b" && depince(n))) return; }
        else if (!dx && !dy) return;
        else if (K[0] === "p") { const p = D.pts[n]; if (n !== i) choisit_(n); p.x = borne(p.x + dx, 0, 100); p.y = borne(p.y + dy, 0, 100); }
        else if (K === "c" || K === "t") { const o = K === "t" ? D.def.t : D; o.x = borne((o.x == null ? 50 : o.x) + dx, 0, 100); o.y = borne((o.y == null ? 50 : o.y) + dy, 0, 100); }
        else if (K[0] === "a" || K[0] === "b") { const p = D.def.p[n], q = K[0] === "a" ? 0 : 2; p[q] = borne(p[q] + dx, 0, 100); p[q + 1] = borne(p[q + 1] + dy, 0, 100); }
        else if (K === "d") D.a = (angle() + (dx || dy) + 360) % 360;
        else return;
        ev.preventDefault(); peintVue(); pose(true); const g = R && R.querySelector(`[data-p="${K}"]`); if (g) g.focus(); return;
      }
      const A = D && ev.target.closest && ev.target.closest(".deg-arrets b"); if (!A) return;
      const k = ev.key, d = (ev.shiftKey ? 10 : 1) * (/^Arrow(Left|Down)$/.test(k) ? -1 : /^Arrow(Right|Up)$/.test(k) ? 1 : 0);
      if (+A.dataset.i !== i) choisit_(+A.dataset.i);
      if (d) { D.s[i][1] = rond(borne(D.s[i][1] + d, 0, 100)); range_(); } else if (k === "Delete" || k === "Backspace") { if (!retire(i)) return; } else return;
      ev.preventDefault(); peintVue(); pose(true); r.querySelectorAll(".deg-arrets b")[i].focus();
    });
    if (r.ownerDocument.defaultView.ResizeObserver) new (r.ownerDocument.defaultView.ResizeObserver)(() => { if (R === r && D && r.querySelector(".deg-vue")) peintVue(); }).observe(r);
  }
  const bande = d => `<button class="deg-apercu damier" data-act="degradeOuvre" title="Ouvrir la fenêtre « Dégradé »"><i style="background-image:${esc(enCss(ouvreD(d), 4000))};background-size:100% 100%"></i></button>`;      // le dégradé, en petit, dans le volet de droite
  /* le thème change une couleur : ce qui est peint en image la porte en dur et se repeint (un dégradé déformé, celui d'une bordure ou d'un cadre, un motif).
     La page ouverte tout de suite, les autres pages aussi */
  let attente = 0;
  function themeChange() {
    clearTimeout(attente);
    attente = setTimeout(() => {
      const liee = v => /--mep-c/.test(JSON.stringify(v)), peints = o => { let oui = false; JSON.stringify(o, (k, v) => { if (v && typeof v === "object" && ((k === "deg" && v.c1 && liee(v) && degPeint(v)) || (/^(bd|orne)$/.test(k) && v.deg && liee(v.deg)) || (k === "tex" && Object.values(v).some(x => estMotif(x) && (!x.c || liee(x)))) || (k === "fx" && Object.values(v).some(x => x && /^(lisere|lueur)$/.test(x.t) && liee(x))))) oui = true; return v; }); return oui; };
      if (doc && (peints(P.el) || peints(P.aj) || peints(P.sec))) rendu();
      Object.keys(store.pages).forEach(k => { const e = store.pages[k]; if (e && e.out && (peints(e.el || {}) || peints(e.aj || []) || peints(e.sec || {}))) { e.out = sortie(k, e); marque(k); } });
    }, 60);
  }
  return { fenetre, suit, bande, themeChange };
})();
