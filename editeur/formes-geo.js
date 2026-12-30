/* Origami Atelier : la géométrie des formes, sans rien d'affiché. Elle sert à la banque de formes (formes.js) et à la fenêtre qui les édite
   (formes-edit.js).
   Un « morceau » est une liste de points, au même format que dans une forme dessinée (g.tr.p, voir moteur.js) : [x, y], [x, y, arrondi] ou
   [x, y, "c", tige d'avant, tige d'après]. Une forme est une liste de morceaux ; ce que deux morceaux couvrent ensemble est vide (règle
   « evenodd »). Ici, les points sont dans n'importe quelle unité ; enCadre() les ramène de 0 à 100 dans leur cadre.
   Un morceau marqué P.ouvert est un trait qui ne se referme pas : seulement dans une pièce d'un dessin du site (dessins.js). */
"use strict";
const FormesGeo = (() => {
  const c2 = v => { v = Math.round(v * 100) / 100; return v === 0 ? 0 : v; }, borne = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
  const pres = (a, b, e) => Math.abs(a[0] - b[0]) <= e && Math.abs(a[1] - b[1]) <= e;

  /* ---------- changer tous les points d'un coup ---------- */
  const marque = (P, o) => { if (o) P.ouvert = true; else delete P.ouvert; return P; };
  const change = (P, f) => marque(P.map(p => { const a = f(p[0], p[1]); return estCourbe(p) ? [a[0], a[1], "c", ...f(p[3], p[4]), ...f(p[5], p[6])] : typeof p[2] === "number" ? [a[0], a[1], p[2]] : [a[0], a[1]]; }), P.ouvert);
  const changeTout = (M, f) => M.map(P => change(P, f));
  const rebours = P => P.slice().reverse().map(p => estCourbe(p) ? [p[0], p[1], "c", p[5], p[6], p[3], p[4]] : p.slice());      // le même morceau, parcouru dans l'autre sens
  const deplace = (M, dx, dy) => changeTout(M, (x, y) => [x + dx, y + dy]);
  const tourne = (M, deg, cx, cy) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return changeTout(M, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
  const etire = (M, sx, sy, cx, cy) => changeTout(M, (x, y) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
  const penche = (M, ax, ay, cx, cy) => { const a = Math.tan(ax * RAD), b = Math.tan(ay * RAD); return changeTout(M, (x, y) => [x + (y - cy) * a, y + (x - cx) * b]); };

  /* ---------- mesurer ---------- */
  const cotes = P => { const r = P.map((p, i) => { const q = P[(i + 1) % P.length]; return [[p[0], p[1]], estCourbe(p) ? [p[5], p[6]] : [p[0], p[1]], estCourbe(q) ? [q[3], q[4]] : [q[0], q[1]], [q[0], q[1]]]; }); return P.ouvert ? r.slice(0, -1) : r; };      // sans les arrondis
  function cotesDe(tr, P) {            // les côtés d'un morceau, arrondis compris (cotesForme, moteur.js) ; un trait ouvert n'en a pas du dernier point au premier, et ses deux bouts ne s'arrondissent pas
    if (!P.ouvert) return cotesForme(tr, P); const z = P.length - 1; return cotesForme(tr, P.map((p, i) => (i && i < z) || estCourbe(p) ? p : [p[0], p[1], 0])).filter(c => c.coin || c.i !== z);
  }
  const droit = (k, e) => { e = e || 1e-6; const l = Math.hypot(k[3][0] - k[0][0], k[3][1] - k[0][1]) || 1, h = q => Math.abs((k[3][0] - k[0][0]) * (k[0][1] - q[1]) - (k[0][0] - q[0]) * (k[3][1] - k[0][1])) / l; return h(k[1]) <= e * l + 1e-9 && h(k[2]) <= e * l + 1e-9; };
  function boite(M) {                  // le cadre qui les tient tout juste : { x, y, l, h }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const voit = q => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); };
    M.forEach(P => cotes(P).forEach(k => {
      voit(k[0]); if (pres(k[0], k[1], 1e-9) && pres(k[2], k[3], 1e-9)) return;
      [0, 1].forEach(d => {            // là où la courbe cesse de monter, ou d'aller à droite
        const [a, b, c, e] = k.map(q => q[d]), A = -a + 3 * b - 3 * c + e, B = 2 * (a - 2 * b + c), C = b - a, D = B * B - 4 * A * C;
        (Math.abs(A) < 1e-9 ? (Math.abs(B) < 1e-9 ? [] : [-C / B]) : D < 0 ? [] : [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)]).forEach(t => { if (t > 0 && t < 1) voit(surCourbe(...k, t)); });
      });
    }));
    return x1 < x0 ? { x: 0, y: 0, l: 1, h: 1 } : { x: x0, y: y0, l: x1 - x0, h: y1 - y0 };
  }
  const enLigne = (P, pas) => (P.ouvert ? l => l.concat([P[P.length - 1].slice(0, 2)]) : l => l)([].concat(...cotes(P).map(k => { if (droit(k)) return [k[0]]; const l = [0, 1, 2].reduce((s, j) => s + Math.hypot(k[j + 1][0] - k[j][0], k[j + 1][1] - k[j][1]), 0), n = borne(Math.ceil(l / pas), 4, 40); return Array.from({ length: n }, (x, j) => surCourbe(...k, j / n)); })));      // en une suite de points serrés
  const aireLigne = l => { let s = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) s += l[j][0] * l[i][1] - l[i][0] * l[j][1]; return s / 2; };
  const aire = P => { const b = boite([P]); return aireLigne(enLigne(P, Math.max(b.l, b.h, 1e-6) / 40)); };
  function dansLigne(l, x, y) { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i], b = l[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
  const dedans = (M, x, y) => { let r = false; M.forEach(P => { const b = boite([P]); if (dansLigne(enLigne(P, Math.max(b.l, b.h) / 60), x, y)) r = !r; }); return r; };

  const tient = P => P.length > (P.ouvert ? 1 : 2);

  /* ---------- d'un cadre à l'autre ---------- */
  function enCadre(M, b) {             // une forme toute prête (points de 0 à 100) d'après des morceaux ; b : leur cadre, celui qui les tient tout juste d'office
    b = b || boite(M); const l = b.l || 1, h = b.h || 1, N = changeTout(M.filter(tient), (x, y) => [c2((x - b.x) / l * 100), c2((y - b.y) / h * 100)]);
    const r = { p: N[0] || [], l: c2(l), h: c2(h) }; if (N.length > 1) r.m = N.slice(1); return r;
  }
  const enPixels = tr => { const l = tr.l > 0 ? tr.l : 100, h = tr.h > 0 ? tr.h : 100; return changeTout(morceauxForme(tr), (x, y) => [x / 100 * l, y / 100 * h]); };      // les morceaux d'une forme, à la taille de son cadre
  const dePixels = (tr, M) => { const l = tr.l > 0 ? tr.l : 100, h = tr.h > 0 ? tr.h : 100, N = changeTout(M, (x, y) => [c2(x / l * 100), c2(y / h * 100)]), r = Object.assign({}, tr, { p: N[0] || [] }); if (N.length > 1) r.m = N.slice(1); else delete r.m; return r; };      // et retour, dans le même cadre
  function fige(tr) {                  // les morceaux à la taille du cadre, où les angles arrondis sont devenus de vraies courbes
    const l = tr.l > 0 ? tr.l : 100, h = tr.h > 0 ? tr.h : 100, px = q => [q[0] / 100 * l, q[1] / 100 * h];
    return morceauxForme(tr).filter(tient).map(P => { const K = cotesDe(tr, P).map(c => c.k.map(px)).filter((k, i, t) => t.length < 4 || !pres(k[0], k[3], 1e-6)); return P.ouvert ? noeudsOuverts(K) : noeuds(K); });
  }
  const noeuds = K => K.map((k, i) => { const a = K[(i || K.length) - 1][2], o = k[0], b = k[1], nul = 1e-6; return pres(a, o, nul) && pres(b, o, nul) ? [o[0], o[1]] : [o[0], o[1], "c", a[0], a[1], b[0], b[1]]; });      // des côtés, chacun avec ses tiges, aux points
  const noeudsOuverts = K => { const z = K[K.length - 1], n = noeuds(K.concat([[z[3], z[3], K[0][0], K[0][0]]])); return marque(n, true); };      // pareil, sans revenir au premier

  /* ---------- les dessins SVG ---------- */
  function chemin(tr, w, h) {          // une forme en tracé SVG, dans un cadre de w sur h (100 sur 100, d'office)
    w = w || 100; h = h || 100; const f = q => `${c2(q[0] / 100 * w)} ${c2(q[1] / 100 * h)}`;
    return morceauxForme(tr).map(P => { const l = tient(P) ? cotesDe(tr, P) : []; return l.length ? `M${f(l[0].k[0])}${l.map(c => c.droit ? `L${f(c.k[3])}` : `C${f(c.k[1])} ${f(c.k[2])} ${f(c.k[3])}`).join("")}${P.ouvert ? "" : "Z"}` : ""; }).join("");
  }
  function arcs(x0, y0, rx, ry, rot, grand, sens, x, y) {      // un arc d'ellipse SVG en courbes : [[tige, tige, arrivée], …]
    if (!rx || !ry || (x0 === x && y0 === y)) return [[[x0, y0], [x, y], [x, y]]];
    rx = Math.abs(rx); ry = Math.abs(ry); const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD), dx = (x0 - x) / 2, dy = (y0 - y) / 2, u = c * dx + s * dy, v = -s * dx + c * dy, L = u * u / (rx * rx) + v * v / (ry * ry);
    if (L > 1) { rx *= Math.sqrt(L); ry *= Math.sqrt(L); }
    const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * v * v - ry * ry * u * u) / (rx * rx * v * v + ry * ry * u * u))) * (grand === sens ? -1 : 1), cu = q * rx * v / ry, cv = -q * ry * u / rx, cx = c * cu - s * cv + (x0 + x) / 2, cy = s * cu + c * cv + (y0 + y) / 2;
    const a0 = Math.atan2((v - cv) / ry, (u - cu) / rx); let d = Math.atan2((-v - cv) / ry, (-u - cu) / rx) - a0; if (sens && d < 0) d += 2 * Math.PI; if (!sens && d > 0) d -= 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(d) / (Math.PI / 2) - 1e-6)), p = d / n, k = 4 / 3 * Math.tan(p / 4), pt = (a, dx_, dy_) => { const X = rx * (Math.cos(a) + dx_), Y = ry * (Math.sin(a) + dy_); return [cx + c * X - s * Y, cy + s * X + c * Y]; };
    return Array.from({ length: n }, (z, i) => { const a = a0 + i * p, b = a + p; return [pt(a, -k * Math.sin(a), k * Math.cos(a)), pt(b, k * Math.sin(b), -k * Math.cos(b)), i === n - 1 ? [x, y] : pt(b, 0, 0)]; });
  }
  function lisChemin(d) {              // un tracé SVG en morceaux : [{ P, ferme }]
    const T = String(d).match(/[a-df-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [], r = []; let i = 0, c = "", x = 0, y = 0, X = 0, Y = 0, tc = null, tq = null, N = null;
    const drapeaux = () => { let t = T[i]; if (/^[01]./.test(t) && !/^[01]\.?$/.test(t)) { T[i] = t.slice(1); return +t[0]; } i++; return +t; };      // « a1 1 0 011 1 » : les deux drapeaux d'un arc s'écrivent parfois collés
    const num = () => { const v = parseFloat(T[i++]); if (!isFinite(v)) throw new Error("tracé illisible"); return v; };
    const finit = ferme => {
      if (!N) return; let l = N; N = null; const a = l[0], z = l[l.length - 1];
      if (l.length > 1 && Math.hypot(a.x - z.x, a.y - z.y) < 1e-6) { a.a = z.a; l = l.slice(0, -1); ferme = true; }
      if (l.length < 2) return; const P = l.map(n => n.a || n.b ? [n.x, n.y, "c", ...(n.a || [n.x, n.y]), ...(n.b || [n.x, n.y])] : [n.x, n.y]);
      r.push({ ferme, P: ferme && P.length === 2 && P.some(estCourbe) ? coupeEnDeux(P) : P });      // deux courbes seulement (une feuille) : une forme a au moins trois points
    };
    const debut = () => { if (!N) { N = [{ x, y }]; X = x; Y = y; } }, va = (nx, ny, b, a) => { debut(); if (b) { N[N.length - 1].b = b; } N.push(a ? { x: nx, y: ny, a } : { x: nx, y: ny }); x = nx; y = ny; };
    while (i < T.length) {
      if (/[a-z]/i.test(T[i])) c = T[i++]; else if (!c) throw new Error("tracé illisible");
      const R = c === c.toLowerCase(), o = () => [num() + (R ? x : 0), num() + (R ? y : 0)]; let k = c.toLowerCase(), ntc = null, ntq = null;
      if (k === "z") { finit(true); x = X; y = Y; c = ""; if (i < T.length && !/[a-z]/i.test(T[i])) throw new Error("tracé illisible"); continue; }
      if (k === "m") { const q = o(); finit(false); [x, y] = q; X = x; Y = y; N = [{ x, y }]; c = R ? "l" : "L"; }
      else if (k === "l") va(...o());
      else if (k === "h") va(num() + (R ? x : 0), y);
      else if (k === "v") va(x, num() + (R ? y : 0));
      else if (k === "c" || k === "s") { const a = k === "c" ? o() : tc ? [2 * x - tc[0], 2 * y - tc[1]] : [x, y], b = o(), q = o(); ntc = b; va(q[0], q[1], a, b); }
      else if (k === "q" || k === "t") { const m = k === "q" ? o() : tq ? [2 * x - tq[0], 2 * y - tq[1]] : [x, y], q = o(); ntq = m; va(q[0], q[1], [x + (m[0] - x) * 2 / 3, y + (m[1] - y) * 2 / 3], [q[0] + (m[0] - q[0]) * 2 / 3, q[1] + (m[1] - q[1]) * 2 / 3]); }
      else if (k === "a") { const rx = num(), ry = num(), rot = num(), g = drapeaux(), s = drapeaux(), q = o(); arcs(x, y, rx, ry, rot, !!g, !!s, q[0], q[1]).forEach(b => va(b[2][0], b[2][1], b[0], b[1])); }
      else throw new Error("tracé illisible");
      tc = ntc; tq = ntq;
    }
    finit(false); return r;
  }
  const trace = d => lisChemin(d).map(x => x.P).filter(P => P.length > 1);      // pour écrire une forme en tracé SVG, dans la banque
  const rondSvg = (cx, cy, rx, ry) => { const u = rx * 0.5523, v = ry * 0.5523; return [[cx, cy - ry, "c", cx - u, cy - ry, cx + u, cy - ry], [cx + rx, cy, "c", cx + rx, cy - v, cx + rx, cy + v], [cx, cy + ry, "c", cx + u, cy + ry, cx - u, cy + ry], [cx - rx, cy, "c", cx - rx, cy + v, cx - rx, cy - v]]; };
  function lisMatrice(t) {             // un attribut « transform », en matrice [a, b, c, d, e, f]
    let m = [1, 0, 0, 1, 0, 0]; const par = (p, q) => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]];
    String(t || "").replace(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g, (z, n, v) => {
      const a = (v.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number), c = Math.cos((a[0] || 0) * RAD), s = Math.sin((a[0] || 0) * RAD);
      m = par(m, n === "matrix" && a.length === 6 ? a : n === "translate" ? [1, 0, 0, 1, a[0] || 0, a[1] || 0] : n === "scale" ? [a[0], 0, 0, a[1] == null ? a[0] : a[1], 0, 0] : n === "rotate" ? par(par([1, 0, 0, 1, a[1] || 0, a[2] || 0], [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -a[1] || 0, -a[2] || 0]) : n === "skewX" ? [1, 0, Math.tan((a[0] || 0) * RAD), 1, 0, 0] : n === "skewY" ? [1, Math.tan((a[0] || 0) * RAD), 0, 1, 0, 0] : [1, 0, 0, 1, 0, 0]);
    });
    return { m, par };
  }
  function traces(e) {                 // le tracé d'une pièce de dessin, dans ses propres unités : [{ P, ferme }] ; rien pour un texte ou une image
    const nb = k => parseFloat(e.getAttribute(k)) || 0, a = k => e.getAttribute(k), n = e.localName, un = (P, ferme) => [{ P, ferme }];
    if (n === "path") { try { return lisChemin(a("d") || ""); } catch (x) { return []; } }
    if (n === "rect") {
      const x = nb("x"), y = nb("y"), w = nb("width"), h = nb("height"); if (!(w > 0 && h > 0)) return []; let rx = a("rx") == null ? nb("ry") : nb("rx"), ry = a("ry") == null ? rx : nb("ry"); rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
      return rx > 0 && ry > 0 ? lisChemin(`M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`) : un([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
    }
    if (n === "circle") return nb("r") > 0 ? un(rondSvg(nb("cx"), nb("cy"), nb("r"), nb("r")), true) : [];
    if (n === "ellipse") return nb("rx") > 0 && nb("ry") > 0 ? un(rondSvg(nb("cx"), nb("cy"), nb("rx"), nb("ry")), true) : [];
    if (n === "line") return un([[nb("x1"), nb("y1")], [nb("x2"), nb("y2")]], false);
    if (/^poly(gon|line)$/.test(n)) { const v = (a("points") || "").match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [], P = []; for (let i = 0; i + 1 < v.length; i += 2) P.push([+v[i], +v[i + 1]]); return P.length > 1 ? un(P, n === "polygon") : []; }
    return [];
  }
  /* Ce qu'un dessin SVG peint, réuni en une seule forme. racine : l'élément <svg>, déjà nettoyé (symboles.nettoie). Un dessin fait de traits
     seulement (sans surface peinte) donne ses contours, remplis. */
  function deSvg(racine) {
    const plein = [], traits = [], nb = (e, k) => parseFloat(e.getAttribute(k)) || 0;
    const visite = (e, M, fond, trait, regle, vu) => {
      if (/^(defs|mask|clipPath|symbol|linearGradient|radialGradient|pattern|filter|text)$/.test(e.localName) && !vu) return;
      const { m, par } = lisMatrice(e.getAttribute && e.getAttribute("transform")), K = par(M, m), a = k => e.getAttribute && e.getAttribute(k);
      if (a("display") === "none" || a("visibility") === "hidden" || a("opacity") === "0") return;
      fond = a("fill") || fond; trait = a("stroke") || trait; regle = a("fill-rule") || regle; let l = null;
      if (e.localName !== "use" && e.localName !== "line") l = traces(e).map(x => x.P);
      else if (e.localName === "use" && !vu) { const c = racine.querySelector(`[id="${(a("href") || "").slice(1).replace(/["\\]/g, "")}"]`); if (c) visite(c, par(K, [1, 0, 0, 1, nb(e, "x"), nb(e, "y")]), fond, trait, regle, true); return; }
      if (l) { l = changeTout(l.filter(P => P.length > 2), (x, y) => [K[0] * x + K[2] * y + K[4], K[1] * x + K[3] * y + K[5]]); if (l.length) (fond === "none" ? traits : plein).push({ l, regle: regle === "evenodd" ? "evenodd" : "nonzero" }); }
      [...(e.children || [])].forEach(c => visite(c, K, fond, trait, regle, vu));
    };
    visite(racine, [1, 0, 0, 1, 0, 0], "", "none", "nonzero", false);
    const L = plein.length ? plein : traits; if (!L.length) return { M: [], traits: false };
    return { M: L.length === 1 && L[0].l.length === 1 ? L[0].l : reunit(L), traits: !plein.length };
  }

  /* ---------- réunir, soustraire, croiser ---------- */
  /* Les côtés de toutes les formes sont coupés en petits segments, qui se souviennent chacun de leur côté et de leur place dessus. On les coupe
     là où ils se croisent, on ne garde que ceux qui séparent le plein du vide dans la forme voulue, on les remet bout à bout, puis chaque suite
     venue d'un même côté redevient la courbe d'origine : les courbes restent des courbes.
     G : les formes, [{ l : morceaux, regle : "evenodd" | "nonzero" }] ; plein(dedans) : dans la forme voulue ou non, d'après ce que chacune couvre. */
  const ESSAIS = [[1, 2e-5], [0.83, 2e-6], [1.31, 2e-5], [0.61, 2e-7]];      // [la finesse des petits segments, à quelle distance deux bouts n'en font qu'un]
  function calcule(G, plein, essais) { // deux bords presque superposés peuvent laisser un tour ouvert : on recommence avec d'autres petits segments, ou l'œil plus fin
    let r = null; for (const [fin, soude] of essais || ESSAIS) { const x = calcule_(G, plein, fin, soude); if (!r || x.perdu < r.perdu) r = x; if (!r.perdu) break; }
    return r.l;
  }
  function calcule_(G, plein, fin, soude) {
    let perdu = 0; const b = boite([].concat(...G.map(g => g.l))), T = Math.max(b.l, b.h) || 1, EPS = T * Math.min(1e-7, soude / 10), SOUDE = T * soude, OEIL = 3 * SOUDE, S = [], E = [], total = G.reduce((s, g) => s + g.l.reduce((a, P) => a + P.length, 0), 0), pas = T / (total > 400 ? 40 : total > 120 ? 70 : 110) * fin;
    G.forEach((g, gi) => g.l.forEach(P => cotes(P).forEach(k => {
      if (pres(k[0], k[3], EPS) && pres(k[0], k[1], EPS) && pres(k[2], k[3], EPS)) return;
      const d = droit(k, 1e-5), s = S.push({ k, d }) - 1, l = [0, 1, 2].reduce((v, j) => v + Math.hypot(k[j + 1][0] - k[j][0], k[j + 1][1] - k[j][1]), 0), n = d ? 1 : borne(Math.ceil(l / pas), 6, 64); let a = k[0];
      for (let j = 1; j <= n; j++) { const z = j === n ? k[3] : surCourbe(...k, j / n); if (a[0] !== z[0] || a[1] !== z[1]) E.push({ g: gi, s, a, b: z, t0: (j - 1) / n, t1: j / n, c: [], x0: Math.min(a[0], z[0]), x1: Math.max(a[0], z[0]), y0: Math.min(a[1], z[1]), y1: Math.max(a[1], z[1]) }); a = z; }
    })));
    // les croisements
    const O = E.slice().sort((p, q) => p.x0 - q.x0);
    for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length && O[j].x0 <= O[i].x1 + SOUDE; j++) {
      const p = O[i], q = O[j]; if (q.y0 > p.y1 + SOUDE || q.y1 < p.y0 - SOUDE) continue;
      const ux = p.b[0] - p.a[0], uy = p.b[1] - p.a[1], vx = q.b[0] - q.a[0], vy = q.b[1] - q.a[1], D = ux * vy - uy * vx, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy), wx = q.a[0] - p.a[0], wy = q.a[1] - p.a[1];
      const sur = (e, l, dx, dy, z) => { const t = ((z[0] - e.a[0]) * dx + (z[1] - e.a[1]) * dy) / (l * l); return Math.abs((z[0] - e.a[0]) * dy - (z[1] - e.a[1]) * dx) / l <= SOUDE && t * l > SOUDE && (1 - t) * l > SOUDE ? t : null; };
      let t; if ((t = sur(p, lu, ux, uy, q.a)) != null) p.c.push([t, q.a]); if ((t = sur(p, lu, ux, uy, q.b)) != null) p.c.push([t, q.b]); if ((t = sur(q, lv, vx, vy, p.a)) != null) q.c.push([t, p.a]); if ((t = sur(q, lv, vx, vy, p.b)) != null) q.c.push([t, p.b]);
      if (Math.abs(D) < 1e-9 * lu * lv) continue;
      const a = (wx * vy - wy * vx) / D, c = (wx * uy - wy * ux) / D; if (a * lu <= SOUDE || (1 - a) * lu <= SOUDE || c * lv <= SOUDE || (1 - c) * lv <= SOUDE) continue;
      const z = [p.a[0] + ux * a, p.a[1] + uy * a]; p.c.push([a, z]); q.c.push([c, z]);
    }
    // les bouts, soudés quand ils se touchent
    const cases = new Map(), V = [], bout = z => { const x = Math.round(z[0] / SOUDE / 2), y = Math.round(z[1] / SOUDE / 2); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = cases.get((x + i) + "," + (y + j)); if (l) for (const n of l) if (Math.hypot(V[n][0] - z[0], V[n][1] - z[1]) <= SOUDE) return n; } const n = V.push(z) - 1, c = x + "," + y; if (cases.has(c)) cases.get(c).push(n); else cases.set(c, [n]); return n; };
    const vus = new Set(), F = [];
    E.forEach(e => {
      const l = [[0, e.a]].concat(e.c.sort((p, q) => p[0] - q[0]), [[1, e.b]]);
      for (let i = 1; i < l.length; i++) { const u = bout(l[i - 1][1]), v = bout(l[i][1]); if (u === v) continue; const c = u < v ? u + "," + v : v + "," + u; if (vus.has(c)) continue; vus.add(c); F.push({ s: e.s, u, v, t0: e.t0 + (e.t1 - e.t0) * l[i - 1][0], t1: e.t0 + (e.t1 - e.t0) * l[i][0] }); }
    });
    // le plein d'un côté, le vide de l'autre : ce segment est un bord
    const parG = G.map((g, gi) => E.filter(e => e.g === gi)), couvre = (x, y) => parG.map((l, gi) => { let n = 0, w = 0; for (const e of l) { if ((e.a[1] > y) === (e.b[1] > y)) continue; if (x < (e.b[0] - e.a[0]) * (y - e.a[1]) / (e.b[1] - e.a[1]) + e.a[0]) { n++; w += e.b[1] > e.a[1] ? 1 : -1; } } return G[gi].regle === "nonzero" ? w !== 0 : G[gi].regle === "positif" ? w > 0 : n % 2 === 1; });
    const bords = [];
    F.forEach(f => {
      const a = V[f.u], z = V[f.v], l = Math.hypot(z[0] - a[0], z[1] - a[1]), o = Math.min(OEIL, l * 0.2), nx = (z[1] - a[1]) / l * o, ny = -(z[0] - a[0]) / l * o, mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2, g = !!plein(couvre(mx + nx, my + ny)), d = !!plein(couvre(mx - nx, my - ny));
      if (g !== d) bords.push(g ? f : { s: f.s, u: f.v, v: f.u, t0: f.t1, t1: f.t0 });      // toujours le plein du même côté
    });
    // bout à bout
    const depuis = new Map(); bords.forEach(f => { if (depuis.has(f.u)) depuis.get(f.u).push(f); else depuis.set(f.u, [f]); });
    const angle = f => Math.atan2(V[f.v][1] - V[f.u][1], V[f.v][0] - V[f.u][0]), R = [];
    for (const f0 of bords) {
      if (f0.pris) continue; const l = [f0]; f0.pris = true; let f = f0;
      while (f.v !== f0.u) {
        const suite = (depuis.get(f.v) || []).filter(x => !x.pris); if (!suite.length) { perdu += l.length; l.length = 0; break; }
        const dos = angle(f) + Math.PI; let mieux = null, mi = Infinity; suite.forEach(x => { let a = (angle(x) - dos) % (2 * Math.PI); if (a <= 1e-9) a += 2 * Math.PI; if (a < mi) { mi = a; mieux = x; } });
        f = mieux; f.pris = true; l.push(f);
      }
      if (l.length > 2 || (l.length === 2 && !S[l[0].s].d)) R.push(l);
    }
    return { perdu, l: R.map(l => refait(l, S, V, T)).filter(P => P && Math.abs(aire(P)) > T * T * 2e-6) };
  }
  function refait(l, S, V, T) {        // une suite de segments : chaque côté d'origine redevient d'un seul tenant
    const suit = (a, b) => a.s === b.s && Math.abs(a.t1 - b.t0) < 1e-6 && (a.t1 - a.t0) * (b.t1 - b.t0) > 0; let g = [];
    l.forEach(f => { const z = g[g.length - 1]; if (z && suit(z, f)) { z.t1 = f.t1; z.v = f.v; } else g.push({ s: f.s, t0: f.t0, t1: f.t1, u: f.u, v: f.v }); });
    if (g.length > 1 && suit(g[g.length - 1], g[0])) { const z = g.pop(); g[0].t0 = z.t0; g[0].u = z.u; }
    let K = g.map(x => {
      const a = V[x.u], z = V[x.v], s = S[x.s]; if (s.d) return [a, a, z, z].map(q => q.slice());
      const inv = x.t0 > x.t1, t0 = Math.min(x.t0, x.t1), t1 = Math.max(x.t0, x.t1); let k = s.k; if (t1 < 1 - 1e-9) k = coupeCourbe(k, t1)[0]; if (t0 > 1e-9) k = coupeCourbe(k, t0 / t1)[1]; if (inv) k = k.slice().reverse();
      return [a.slice(), [k[1][0] + a[0] - k[0][0], k[1][1] + a[1] - k[0][1]], [k[2][0] + z[0] - k[3][0], k[2][1] + z[1] - k[3][1]], z.slice()];
    });
    const plat = k => pres(k[0], k[1], 1e-9) && pres(k[2], k[3], 1e-9);
    for (let i = 0; i < K.length && K.length > 2;) {      // deux côtés droits dans le même alignement n'en font qu'un
      const a = K[i], j = (i + 1) % K.length, b = K[j]; if (!plat(a) || !plat(b)) { i++; continue; }
      const l1 = Math.hypot(a[3][0] - a[0][0], a[3][1] - a[0][1]), l2 = Math.hypot(b[3][0] - b[0][0], b[3][1] - b[0][1]), x = ((a[3][0] - a[0][0]) * (b[3][1] - b[0][1]) - (a[3][1] - a[0][1]) * (b[3][0] - b[0][0])) / (l1 * l2 || 1), dt = (a[3][0] - a[0][0]) * (b[3][0] - b[0][0]) + (a[3][1] - a[0][1]) * (b[3][1] - b[0][1]);
      if (Math.abs(x) < 1e-4 && dt > 0) { K[i] = [a[0], a[0].slice(), b[3], b[3].slice()]; K.splice(j, 1); if (j < i) i--; } else i++;
    }
    if (K.length > 3) K = K.filter(k => Math.hypot(k[3][0] - k[0][0], k[3][1] - k[0][1]) > T * 4e-5 || !plat(k));
    const P = noeuds(K); return P.length > 2 ? P : P.length === 2 ? coupeEnDeux(P) : null;
  }
  const coupeEnDeux = P => { const H = cotes(P).map(k => coupeCourbe(k, 0.5)); return [].concat(...H.map(([a, b], i) => { const z = H[(i || H.length) - 1][1]; return [[...a[0], "c", ...z[2], ...a[1]], [...a[3], "c", ...a[2], ...b[1]]]; })); };      // une forme garde au moins trois points
  const OPS = { union: d => d.some(Boolean), moins: d => d[0] && !d.slice(1).some(Boolean), commun: d => d.every(Boolean), exclut: d => d.filter(Boolean).length % 2 === 1 };
  const combine = (A, B, op) => calcule([{ l: A, regle: "evenodd" }].concat((Array.isArray(B[0] && B[0][0] && B[0][0][0]) ? B : [B]).filter(l => l.length).map(l => ({ l, regle: "evenodd" }))), OPS[op]);      // A, B : des formes (listes de morceaux) ; B peut aussi être une liste de formes
  function decale(M, e) {              // la même forme, son contour poussé dehors (e > 0) ou rentré (e < 0) de |e| partout
    const A = calcule([{ l: M, regle: "evenodd" }], OPS.union); if (!e || !A.length) return A;
    const sens = aire(A.reduce((a, b) => Math.abs(aire(a)) >= Math.abs(aire(b)) ? a : b)); let courbes = false;      // le plus grand contour est un dehors : les trous tournent dans l'autre sens
    const brut = A.map(P0 => {
      const P = []; cotes(sens < 0 ? rebours(P0) : P0).forEach(k => {      // une courbe se suit par petits bouts droits, à un dixième de pixel près
        const d = droit(k, 1e-5), n = d ? 1 : borne(Math.ceil(Math.sqrt(7.5 * Math.max(Math.hypot(k[0][0] - 2 * k[1][0] + k[2][0], k[0][1] - 2 * k[1][1] + k[2][1]), Math.hypot(k[1][0] - 2 * k[2][0] + k[3][0], k[1][1] - 2 * k[2][1] + k[3][1])))), 3, 60); if (!d) courbes = true;
        for (let j = 0; j < n; j++) { const z = j ? surCourbe(...k, j / n) : k[0], a = P[P.length - 1]; if (!a || Math.hypot(a[0] - z[0], a[1] - z[1]) > 1e-2) P.push([z[0], z[1]]); }
      });
      while (P.length > 2 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-2) P.pop();
      const n = P.length, L = P.map((a, i) => { const b = P[(i + 1) % n]; return Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; }), N = P.map((a, i) => { const b = P[(i + 1) % n]; return [(b[1] - a[1]) / L[i], (a[0] - b[0]) / L[i]]; }), va = (p, u, k) => [p[0] + u[0] * k, p[1] + u[1] * k];
      return [].concat(...P.map((b, i) => {
        const h = (i || n) - 1, u = N[h], v = N[i], x = u[0] * v[1] - u[1] * v[0], c = u[0] * v[0] + u[1] * v[1], pointe = va(b, [u[0] + v[0], u[1] + v[1]], e / (1 + c || 1));
        if (x * e >= 0 ? 1 + c > 0.06 : 1 + c > 1e-3 && Math.abs(e * x) / (1 + c) < Math.min(L[h], L[i]) / 2) return [pointe];      // un coin vif reste vif, sauf une aiguille
        return x * e >= 0 ? [va(b, u, e), va(b, v, e)] : [va(b, u, e), b, va(b, v, e)];      // là où le contour se replie, il repasse par le point : ce tour-là, à l'envers, ne compte pas
      }));
    }).filter(P => P.length > 2);
    const N = calcule([{ l: brut, regle: "positif" }], OPS.union, [[1, 1e-6], [1, 1e-7], [1, 6e-6], [1, 2e-5]]); return courbes && N.length ? allege(N, 0.25, 20) : N;
  }
  const reunit = L => calcule(L, OPS.union);      // L : [{ l, regle }]
  function symetrie(M, axe, b) {       // garde la moitié (g, d, h ou b) d'une forme et la répète en miroir de l'autre côté ; b : le cadre
    const cx = b.x + b.l / 2, cy = b.y + b.h / 2, G = Math.max(b.l, b.h) * 20, z = { g: [cx - G, cy - G, cx, cy + G], d: [cx, cy - G, cx + G, cy + G], h: [cx - G, cy - G, cx + G, cy], b: [cx - G, cy, cx + G, cy + G] }[axe];
    const moitie = combine(M, [[[z[0], z[1]], [z[2], z[1]], [z[2], z[3]], [z[0], z[3]]]], "commun"); if (!moitie.length) return [];
    const miroir = changeTout(moitie, /[gd]/.test(axe) ? (x, y) => [2 * cx - x, y] : (x, y) => [x, 2 * cy - y]);
    return combine(moitie, miroir, "union");
  }

  /* ---------- d'un trait de crayon à des courbes ---------- */
  function ajuste(Q, tol, ferme) {     // Schneider, « An algorithm for automatically fitting digitized curves » : la plus courte suite de courbes qui passe à moins de tol des points Q ; rend [[départ, tige, tige, arrivée], …]
    const moins = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], un = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; }, R = [];
    const sens = (i, d) => { let j = i, l = 0; while (j + d >= 0 && j + d < Q.length && l < tol * 3) { l += Math.hypot(...moins(Q[j + d], Q[j])); j += d; } return un(moins(Q[j], Q[i])); };
    const fait = (a, z, ta, tz, u) => {
      let C = [[0, 0], [0, 0]], X = [0, 0]; const p0 = Q[a], p3 = Q[z];
      for (let i = a; i <= z; i++) { const t = u[i - a], v = 1 - t, b0 = v * v * v, b1 = 3 * t * v * v, b2 = 3 * t * t * v, b3 = t * t * t, A1 = [ta[0] * b1, ta[1] * b1], A2 = [tz[0] * b2, tz[1] * b2], r = [Q[i][0] - p0[0] * (b0 + b1) - p3[0] * (b2 + b3), Q[i][1] - p0[1] * (b0 + b1) - p3[1] * (b2 + b3)]; C[0][0] += dot(A1, A1); C[0][1] += dot(A1, A2); C[1][1] += dot(A2, A2); X[0] += dot(A1, r); X[1] += dot(A2, r); } C[1][0] = C[0][1];
      const D = C[0][0] * C[1][1] - C[1][0] * C[0][1], l = Math.hypot(...moins(p3, p0)); let al = D ? (X[0] * C[1][1] - X[1] * C[0][1]) / D : 0, ar = D ? (C[0][0] * X[1] - C[1][0] * X[0]) / D : 0;
      if (al < l * 1e-3 || ar < l * 1e-3 || al > l * 4 || ar > l * 4) al = ar = l / 3;
      return [p0, [p0[0] + ta[0] * al, p0[1] + ta[1] * al], [p3[0] + tz[0] * ar, p3[1] + tz[1] * ar], p3];
    };
    const loin = (k, a, z, u) => { let m = 0, j = (a + z) >> 1; for (let i = a + 1; i < z; i++) { const d = Math.hypot(...moins(surCourbe(...k, u[i - a]), Q[i])); if (d > m) { m = d; j = i; } } return [m, j]; };
    const cale = (k, a, z, u) => u.map((t, n) => { const q = surCourbe(...k, t), v = 1 - t, d1 = [0, 1].map(i => 3 * (v * v * (k[1][i] - k[0][i]) + 2 * v * t * (k[2][i] - k[1][i]) + t * t * (k[3][i] - k[2][i]))), d2 = [0, 1].map(i => 6 * (v * (k[2][i] - 2 * k[1][i] + k[0][i]) + t * (k[3][i] - 2 * k[2][i] + k[1][i]))), e = moins(q, Q[a + n]), nu = dot(e, d1), de = dot(d1, d1) + dot(e, d2); return de ? borne(t - nu / de, 0, 1) : t; });
    const passe = (a, z, ta, tz, n) => {
      if (z - a < 2) { const l = Math.hypot(...moins(Q[z], Q[a])) / 3; R.push([Q[a], [Q[a][0] + ta[0] * l, Q[a][1] + ta[1] * l], [Q[z][0] + tz[0] * l, Q[z][1] + tz[1] * l], Q[z]]); return; }
      let u = [0]; for (let i = a + 1; i <= z; i++) u.push(u[u.length - 1] + Math.hypot(...moins(Q[i], Q[i - 1]))); const L = u[u.length - 1] || 1; u = u.map(v => v / L);
      let k = fait(a, z, ta, tz, u), [m, j] = loin(k, a, z, u);
      for (let i = 0; i < 5 && m > tol && m < tol * 6; i++) { u = cale(k, a, z, u); k = fait(a, z, ta, tz, u); [m, j] = loin(k, a, z, u); }
      if (m <= tol || n > 24) { R.push(k); return; }
      j = borne(j, a + 1, z - 1); const c = un(moins(Q[Math.max(a, j - 2)], Q[Math.min(z, j + 2)])); passe(a, j, ta, c, n + 1); passe(j, z, [-c[0], -c[1]], tz, n + 1);
    };
    if (Q.length < 2) return [];
    let ta = sens(0, 1), tz = sens(Q.length - 1, -1); if (ferme) { const c = un(moins(ta, tz)); if (dot(ta, tz) < -0.5) { ta = c; tz = [-c[0], -c[1]]; } }      // un tour complet sans angle au départ : il s'y ferme en douceur
    passe(0, Q.length - 1, ta, tz, 0); return R;
  }
  function crayon(Q, tol, ouvert) {    // un tour à main levée, en morceau ; ouvert : un trait, qui ne se referme pas
    const l = [Q[0]]; Q.forEach(q => { const z = l[l.length - 1]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) > tol * 0.4) l.push(q); }); if (l.length < 4) return null;
    return allege([marque(l, ouvert)], tol, 55)[0] || null;
  }
  function allege(M, tol, coin) {      // les mêmes contours avec moins de points : les vrais angles restent, le reste devient de longues courbes ; coin : à partir de quel virage (°) c'est un angle
    coin = coin || 32;
    return M.map(P => {
      if (P.ouvert) return allegeTrait(P, tol, coin);
      const b = boite([P]), pas = Math.max(tol * 1.5, Math.max(b.l, b.h) / 90), B_ = enLigne(P, pas), L = []; if (B_.length < 5) return P.map(p => p.slice());
      B_.forEach((a, i) => { const z = B_[(i + 1) % B_.length], m = Math.floor(Math.hypot(z[0] - a[0], z[1] - a[1]) / pas / 1.5) + 1; for (let j = 0; j < m; j++) L.push(j ? [a[0] + (z[0] - a[0]) * j / m, a[1] + (z[1] - a[1]) * j / m] : a); });      // un côté droit a ses points lui aussi : sans eux, la courbe ferait ce qu'elle veut entre ses deux bouts
      const n = L.length;
      const long = [0]; for (let i = 1; i <= n; i++) long.push(long[i - 1] + Math.hypot(L[i % n][0] - L[i - 1][0], L[i % n][1] - L[i - 1][1])); const tour = long[n], bras = Math.max(tol * 4, tour / 140);
      const a_ = (i, d) => { let j = i, l = 0; while (l < bras) { const k = (j + d + n) % n; l += Math.hypot(L[k][0] - L[j][0], L[k][1] - L[j][1]); j = k; if (j === i) break; } return L[j]; };
      const vire = L.map((q, i) => { const a = a_(i, -1), c = a_(i, 1), u = Math.atan2(q[1] - a[1], q[0] - a[0]), v = Math.atan2(c[1] - q[1], c[0] - q[0]); let d = Math.abs(v - u) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return d / RAD; });
      const coins = []; vire.forEach((v, i) => { if (v < coin) return; for (let d = 1, l = 0; ; d++) { const j = (i + d) % n, k = (i - d + n) % n; l += Math.hypot(L[j][0] - L[(j - 1 + n) % n][0], L[j][1] - L[(j - 1 + n) % n][1]); if (l > bras || d > n / 2) { coins.push(i); return; } if (vire[j] > v || (vire[k] >= v && k !== i)) return; } });
      let K = [];
      if (coins.length < 1) K = ajuste(L.concat([L[0]]), tol, true);
      else coins.forEach((c, i) => { const z = coins[(i + 1) % coins.length], l = []; for (let j = c; ; j = (j + 1) % n) { l.push(L[j]); if (j === z && l.length > 1) break; } K.push(...ajuste(l, tol)); });
      K = K.map(k => droit(k, 0.004) || Math.max(...[1, 2].map(j => { const l = Math.hypot(k[3][0] - k[0][0], k[3][1] - k[0][1]) || 1; return Math.abs((k[3][0] - k[0][0]) * (k[0][1] - k[j][1]) - (k[0][0] - k[j][0]) * (k[3][1] - k[0][1])) / l; })) < tol * 0.6 ? [k[0], k[0], k[3], k[3]] : k);
      const N = noeuds(K); return N.length > 2 ? N : N.length === 2 && N.some(estCourbe) ? coupeEnDeux(N) : P.map(p => p.slice());
    });
  }
  function allegeTrait(P, tol, coin) { // la même chose pour un trait ouvert : d'un vrai angle au suivant, de longues courbes
    const b = boite([P]), pas = Math.max(tol * 1.5, Math.max(b.l, b.h) / 90), B_ = enLigne(P, pas), L = [B_[0]]; if (B_.length < 4) return marque(P.map(p => p.slice()), true);
    B_.slice(1).forEach((z, i) => { const a = B_[i], m = Math.floor(Math.hypot(z[0] - a[0], z[1] - a[1]) / pas / 1.5) + 1; for (let j = 1; j <= m; j++) L.push([a[0] + (z[0] - a[0]) * j / m, a[1] + (z[1] - a[1]) * j / m]); });
    const n = L.length, long = [0]; for (let i = 1; i < n; i++) long.push(long[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const bras = Math.max(tol * 4, long[n - 1] / 140);
    const loin = (i, d) => { let j = i; while (j + d >= 0 && j + d < n && Math.abs(long[j] - long[i]) < bras) j += d; return L[j]; };
    const vire = L.map((q, i) => { if (!i || i === n - 1) return 0; const a = loin(i, -1), c = loin(i, 1); let d = Math.abs(Math.atan2(c[1] - q[1], c[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0])) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return d / RAD; });
    const coins = [0].concat(vire.map((v, i) => i).filter(i => vire[i] >= coin && vire.every((v, j) => j === i || Math.abs(long[j] - long[i]) > bras || v < vire[i] || (v === vire[i] && j > i))), [n - 1]);
    const K = [].concat(...coins.slice(1).map((z, i) => ajuste(L.slice(coins[i], z + 1), tol))).map(k => droit(k, 0.004) ? [k[0], k[0], k[3], k[3]] : k); return K.length ? noeudsOuverts(K) : marque(P.map(p => p.slice()), true);
  }
  function lisse(P, force) {           // tous les points d'un morceau en courbes, qui passent par eux (force : 1, d'office)
    const n = P.length, f = force == null ? 1 : force;
    if (P.ouvert) return marque(P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy) || 1; return [p[0], p[1], "c", p[0] - ux / l * la / 3 * f, p[1] - uy / l * la / 3 * f, p[0] + ux / l * lb / 3 * f, p[1] + uy / l * lb / 3 * f]; }), true);
    return P.map((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy) || 1; return [p[0], p[1], "c", p[0] - ux / l * la / 3 * f, p[1] - uy / l * la / 3 * f, p[0] + ux / l * lb / 3 * f, p[1] + uy / l * lb / 3 * f]; });
  }
  return { c2, borne, marque, tient, cotesDe, traces, change, changeTout, rebours, deplace, tourne, etire, penche, cotes, droit, boite, enLigne, aire, dedans, enCadre, enPixels, dePixels, fige, noeuds, chemin, lisChemin, trace, rondSvg, deSvg, combine, reunit, decale, symetrie, ajuste, crayon, allege, lisse };
})();
