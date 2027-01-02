/* Origami Atelier : ranger en figure ce qui est choisi, et répéter un objet en figure (plus-ranger.js calcule les places). La figure reste réglable : elle se lit sur ses
   objets (g.rg), donc elle se retrouve quand on les rechoisit, page rouverte comprise. Les cases du volet sont « ens.rg.… » : elles passent par Groupes.lis et Groupes.ecris. */
"use strict";
const Ranger = (() => {
  const TEINTES = { forme: "bg", boite: "bg", bouton: "bg", texte: "color", symbole: "color" };      // la couleur que « Couleur du dernier » fait glisser, selon l'objet
  const d1 = v => +v.toFixed(1), d3 = v => +v.toFixed(3), tourne = a => { const v = d1(((a + 180) % 360 + 360) % 360 - 180); return Math.abs(v) < 0.05 ? 0 : v; };
  const rgDe = s => (geoVu(s) || {}).rg || null, loin = (a, b) => Math.abs(tourne(a - b)) > 0.06;
  let S = null;                       // la figure en train d'être réglée : tout se recompte depuis le début du geste
  let trait0 = null;                  // le trait choisi avec les objets

  /* ---------- le trait à suivre ---------- */
  function guide(s) {                 // ce qu'un objet offre à suivre : une ligne, le tour d'une forme, le tracé d'un dessin → { en(t) → { x, y, a } dans la page, ferme } ; rien : pas de tracé
    const e = trouve(s), a = ajoutDe(s), p = e && repere(e); if (!e || !p || p.rien) return null;
    const cv = Groupes.outil.versPage(p.cx, p.cy), svg = e.tagName.toLowerCase() === "svg" ? e : e.querySelector("svg"); let T = [], ferme = false;
    const lit = (g, M) => { const L = g.getTotalLength(), n = Math.max(24, Math.min(600, Math.round(L / 4))); const r = []; for (let i = 0; i <= n; i++) { const q = g.getPointAtLength(L * i / n); r.push(M(q.x, q.y)); } return r; };
    if (a && a.type === "forme" || (!svg && a && /^(boite|image|bouton|texte)$/.test(a.type)) || e.tagName === "IMG") {      // le tour de la forme, ou de la boîte
      const d = cheminDecoupe(geoVu(s), p.w, p.h) || "M0 0L100 0L100 100L0 100Z", o = doc.createElementNS("http://www.w3.org/2000/svg", "path"); o.setAttribute("d", d.replace(/(Z)\s*M[\s\S]*$/i, "$1"));
      const c = Math.cos(p.ang) * p.ech, n = Math.sin(p.ang) * p.ech, M = (x, y) => { const u = (x / 100 - 0.5) * p.w, v = (y / 100 - 0.5) * p.h; return [cv[0] + u * c - v * n, cv[1] + u * n + v * c]; }; T = lit(o, M); ferme = true;
    } else if (svg) {                 // le plus long de ses traits
      let m = null, max = 0; svg.querySelectorAll("path,line,polyline,polygon,circle,ellipse,rect").forEach(g => { if (g.closest("defs,marker,clipPath,mask")) return; let L = 0; try { L = g.getTotalLength(); } catch (x) { } if (L > max) { max = L; m = g; } });
      const k = m && m.getScreenCTM(); if (!k) return null; T = lit(m, (x, y) => [k.a * x + k.c * y + k.e + win.scrollX, k.b * x + k.d * y + k.f + win.scrollY]);
    }
    if (T.length < 2) return null; const a0 = T[0], b0 = T[T.length - 1]; if (Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) < 1.5) ferme = true;
    const aire = ferme ? T.reduce((n, q, i) => { const r = T[(i + 1) % T.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0) : 0; if (ferme ? aire < 0 : b0[0] < a0[0]) T.reverse();      // de gauche à droite, ou dans le sens des aiguilles : les objets y sont à l'endroit
    const D = [0]; for (let i = 1; i < T.length; i++) D.push(D[i - 1] + Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1])); const L = D[D.length - 1]; if (L < 2) return null;
    const au = d => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const k = (d - D[i - 1]) / ((D[i] - D[i - 1]) || 1); return [T[i - 1][0] + (T[i][0] - T[i - 1][0]) * k, T[i - 1][1] + (T[i][1] - T[i - 1][1]) * k]; };
    return { ferme, l: L, en: t => { const d = Math.max(0, Math.min(1, t)) * L, e = Math.min(6, L / 40), q = au(d), u = au(Math.max(0, d - e)), v = au(Math.min(L, d + e)); return { x: q[0], y: q[1], a: Math.atan2(v[1] - u[1], v[0] - u[0]) }; } };
  }
  const suivable = s => { const e = trouve(s), a = ajoutDe(s); return !!e && (a ? a.type === "ligne" ? 3 : a.type === "forme" ? 2 : 0 : /^svg$/i.test(e.tagName) ? 1 : 0); };
  function traitDans(us) {            // parmi ce qui est choisi, le trait : une ligne d'abord, sinon une forme, sinon un dessin du site, s'il est seul de son espèce
    const l = us.filter(u => u.length === 1 && suivable(u[0])).map(u => [suivable(u[0]), u[0]]).sort((a, b) => b[0] - a[0]); return l.length && (l.length === 1 || l[1][0] < l[0][0]) && us.length > 1 ? l[0][1] : null;
  }

  /* ---------- ce qui est choisi ---------- */
  const unites = () => Groupes.unites();
  const figure = us => { for (const u of us || unites()) for (const s of u) { const r = rgDe(s); if (r && r.p) return (us || unites()).filter(x => { const q = rgDe(x[0]); return q && q.id === r.id; }).length > 1 ? Object.assign({ id: r.id }, r.p) : null; } return null; };      // la figure que forment déjà ces objets ; un seul d'entre eux n'en est pas une
  const cleS = () => [appareil, sels.join("\n")].join("|");
  function zone(s, e, K) {            // la place offerte : la section de l'objet, ou sa boîte, même penchée
    if (!enBoite(e)) return rectPage(zoneAccroche(s) || sectionDe(e) || doc.body);
    const p = repere(e.parentElement), c = K.va(...Groupes.outil.versPage(p.cx, p.cy)), w = p.w * p.ech / 2, h = p.h * p.ech / 2; return { l: c[0] - w, r: c[0] + w, t: c[1] - h, b: c[1] + h };
  }
  function repereDe(e) {              // dans une boîte ou une section penchée, la figure penche avec elle : tout se compte dans son sens à elle. va : de la page à là ; vient : l'inverse
    const A = portee(e) ? tourBoites(e).a : 0, c = Math.cos(A), n = Math.sin(A); return { A, va: (x, y) => [x * c + y * n, y * c - x * n], vient: (x, y) => [x * c - y * n, x * n + y * c] };
  }
  function commence(sauf) {           // mesure ce qui est choisi, tel qu'il serait sans la figure. sauf : le trait, qui reste où il est
    let us = unites(); const p0 = figure(us); us = us.filter(u => !(sauf && u.includes(sauf)) && u.every(s => trouve(s).getClientRects().length)); if (us.length < 2) return null;
    const O = Groupes.outil, T = O.prise(us.flat(), [0, 0], 0), par = new Map(T.l.map(x => [x.s, x])), id = p0 ? p0.id : "", tous = !!p0 && T.l.every(x => x.g0.rg && x.g0.rg.id === id);
    const tours = tous ? T.l.map(x => tourne(x.rot - (x.g0.rg.rr == null ? x.g0.rg.r || 0 : x.g0.rg.rr))) : [], pivot = tours.length && Math.abs(tours[0]) > 0.06 && tours.every(a => !loin(a, tours[0])) ? tours[0] : 0;      // tout l'ensemble a été tourné d'un bloc : c'est la figure qui penche, pas chaque objet
    const K = repereDe(T.l[0].e); T.l.forEach(x => { [x.qx, x.qy] = K.va(x.cx, x.cy); });
    const U = us.map(ss => {
      const l = ss.map(s => par.get(s)).filter(Boolean); if (!l.length) return null;
      l.forEach(x => {                // avant la figure : ce qu'elle a noté, sauf si l'objet a été repris à la main depuis
        const r = x.g0.rg, q = r ? { r: r.r || 0, k: r.k || 1, rr: r.rr == null ? r.r || 0 : r.rr, kk: r.kk || r.k || 1 } : null;
        x.br = !q ? x.rot : pivot ? q.r : loin(x.rot, q.rr) ? tourne(x.rot - (q.rr - q.r)) : q.r; x.bk = !q ? x.sc : Math.abs(x.sc - q.kk) > 0.0015 ? x.sc * q.k / q.kk : q.k; x.i = r && r.id === id ? r.i : null;
      });
      const x0 = l[0], dr = tourne(x0.rot - x0.br) * x0.sens, dk = x0.sc / x0.bk || 1, c = Math.cos(-dr * SOUS_RANG), n = Math.sin(-dr * SOUS_RANG), m = [0, 1].map(j => l.reduce((v, x) => v + [x.qx, x.qy][j], 0) / l.length);
      let g = Infinity, h = Infinity, d = -Infinity, b = -Infinity;
      l.forEach(x => {
        const X = (x.qx - m[0]) / dk, Y = (x.qy - m[1]) / dk; x.rel = [X * c - Y * n, X * n + Y * c];
        const [w, H] = cadreTourne(Math.hypot(x.M[0], x.M[1]) * x.w / dk, Math.hypot(x.M[2], x.M[3]) * x.h / dk, x.ang - K.A - dr * SOUS_RANG);
        g = Math.min(g, x.rel[0] - w / 2); d = Math.max(d, x.rel[0] + w / 2); h = Math.min(h, x.rel[1] - H / 2); b = Math.max(b, x.rel[1] + H / 2);
      });
      const o = [(g + d) / 2, (h + b) / 2], C = Math.cos(dr * SOUS_RANG) * dk, N = Math.sin(dr * SOUS_RANG) * dk, [lw, lh] = cadreTourne((d - g) * dk, (b - h) * dk, dr * SOUS_RANG), cx = m[0] + o[0] * C - o[1] * N, cy = m[1] + o[0] * N + o[1] * C;
      return { l, o, w: Math.max(1, d - g), h: Math.max(1, b - h), cx, cy, lw, lh, i: x0.i };      // w, h : sa boîte avant la figure ; lw, lh : la place qu'il prend aujourd'hui
    }).filter(Boolean);
    if (U.length < 2) return null; const H = U.reduce((n, u) => n + u.lh, 0) / U.length;
    const lu = (a, b) => Math.abs(a.cy - b.cy) < H * 0.5 ? a.cx - b.cx : a.cy - b.cy; U.sort((a, b) => a.i != null && b.i != null ? a.i - b.i : a.i != null ? -1 : b.i != null ? 1 : lu(a, b));      // dans l'ordre où on les lit, puis toujours le même
    const X = [Math.min(...U.map(u => u.cx - u.lw / 2)), Math.max(...U.map(u => u.cx + u.lw / 2))], Y = [Math.min(...U.map(u => u.cy - u.lh / 2)), Math.max(...U.map(u => u.cy + u.lh / 2))];
    if (p0 && pivot) p0.gr = tourne((p0.gr || 0) + pivot * T.l[0].sens); if (tous) recale(U, p0);
    return { cle: cleS(), dernier, P, T, U, p: p0, C: [(X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2], K, Z: zone(U[0].l[0].s, U[0].l[0].e, K) };
  }
  function recale(U, p) {             // l'ensemble a été agrandi par son cadre : ses distances (le rayon, l'écart…) suivent, si c'est bien tout ce qui a changé
    const F = FIGURES_RANG[p.f], ks = F.r.filter(r => r[4] === "px" && p[r[0]]).map(r => r[0]).concat(p.dp ? ["dp"] : []); if (F.fixe || !ks.length || U.some(u => u.i == null)) return;
    const moy = (l, x, y) => { const X = l.reduce((n, o) => n + o[x], 0) / l.length, Y = l.reduce((n, o) => n + o[y], 0) / l.length; return [X, Y, Math.sqrt(l.reduce((n, o) => n + (o[x] - X) ** 2 + (o[y] - Y) ** 2, 0) / l.length)]; };
    const A = moy(U, "cx", "cy"), essai = k => { const q = Object.assign({}, p); ks.forEach(c => { q[c] = p[c] * k; }); const l = figureRang(U, q).l; return { q, l, m: moy(l, "x", "y") }; }; let e = essai(1); if (!A[2] || Math.abs(e.m[2] / A[2] - 1) < 0.015) return;
    let a = 0.02, b = 50; for (let i = 0; i < 26; i++) { const k = Math.sqrt(a * b); e = essai(k); if (e.m[2] < A[2]) a = k; else b = k; }
    if (e.l.every(o => { const u = U[o.rang]; return Math.hypot(u.cx - A[0] - o.x + e.m[0], u.cy - A[1] - o.y + e.m[1]) < Math.max(3, A[2] * 0.03); })) ks.forEach(c => { p[c] = c === "dp" ? d1(e.q[c]) : Math.round(e.q[c]); });
  }
  const vive = () => S && S.cle === cleS() && S.dernier === dernier && S.P === P ? S : null;
  function session() { if (vive()) return S; const p = figure(); S = p ? commence(p.s) : null; if (S) S.p = Object.assign({}, S.p, { id: p.id }); return S; }

  /* ---------- poser ---------- */
  function applique(s) {              // s : la session, sa figure dans s.p
    const O = Groupes.outil, p = s.p, K = s.K, F = FIGURES_RANG[p.f], g0 = F.fixe ? guide(p.s) : null, G = g0 && { ferme: g0.ferme, en: t => { const o = g0.en(t), q = K.va(o.x, o.y); return { x: q[0], y: q[1], a: o.a - K.A }; } }; if (F.fixe && !G) return false;
    const R = figureRang(s.U, p, G); let [X, Y] = F.fixe ? [0, 0] : s.C; s.T.l.forEach(O.remise); const id = p.id || (p.id = nouvelId());
    if (s.neuve && !F.fixe) { const z = s.Z; if (R.w <= z.r - z.l) X = Math.max(z.l + R.w / 2, Math.min(z.r - R.w / 2, X)); if (R.h <= z.b - z.t) Y = Math.max(z.t + R.h / 2, Math.min(z.b - R.h / 2, Y)); else Y = Math.max(Y, z.t + R.h / 2); s.C = [X, Y]; s.neuve = 0; }      // une figure nouvelle se pose dans sa section, pas à cheval sur la voisine
    const garde = Object.assign({}, p); delete garde.id;
    R.l.forEach(o => {
      const u = s.U[o.rang], c = Math.cos(o.a * SOUS_RANG) * o.k, n = Math.sin(o.a * SOUS_RANG) * o.k;
      u.t = o.t;
      u.l.forEach((x, j) => {
        const dx = x.rel[0] - u.o[0], dy = x.rel[1] - u.o[1], g = x.g, rr = tourne(x.br + x.sens * o.a), kk = d3(x.bk * o.k) || 0.01, r = { id, i: o.rang };
        x.but = K.vient(X + o.x + dx * c - dy * n, Y + o.y + dx * n + dy * c); x.droit = false;
        if (rr) g.rot = rr; else if (x.a) delete g.rot; else g.rot = 0; if (kk !== 1) g.sc = kk; else delete g.sc; if (rr) r.rr = rr; if (x.br) r.r = d1(x.br); if (kk !== 1) r.kk = kk; if (x.bk !== 1) r.k = d3(x.bk); if (!rr && x.br) r.rr = 0;
        if (!o.rang && !j) r.p = garde; g.rg = r;
        O.place(x, ...versPlace(x.e, x.but[0] - x.cx, x.but[1] - x.cy));
      });
    });
    teintes(s); rendu(); O.rattrape(s.T.l, x => { const q = repere(x.e), v = O.versPage(q.cx, q.cy); return versPlace(x.e, x.but[0] - v[0], x.but[1] - v[1]); });
    return true;
  }
  const lueur = v => { const i = doc.createElement("i"); i.style.color = v; doc.body.appendChild(i); const c = enHex(win.getComputedStyle(i).color); i.remove(); return c; };
  const fond = (a, b, t) => { const n = h => [1, 3, 5, 7].map(i => h.length > i ? parseInt(h.slice(i, i + 2), 16) : 255), x = n(a), y = n(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).slice(0, a.length > 7 || b.length > 7 ? 4 : 3).join(""); };
  function teintes(s) {               // l'opacité et la couleur, du premier au dernier : elles valent pour tous les écrans, et se recomptent depuis celles d'avant (it.rgc)
    const q = s.p2 || {}, po = q.po == null ? 100 : q.po, pc = q.pc ? lueur(q.pc) : "";
    s.U.forEach(u => u.l.forEach((x, j) => {
      const it = itemDe(x.s, true), c = it.c = it.c || {}, k = TEINTES[x.a ? x.a.type : x.genre], r = Object.assign({}, it.rgc); delete r.p;
      if (po !== 100) { if (r.o === undefined) r.o = c.op == null ? 1 : c.op; c.op = +(r.o * (1 + (po / 100 - 1) * u.t)).toFixed(2); } else if (r.o !== undefined) { if (r.o === 1) delete c.op; else c.op = r.o; delete r.o; }
      if (pc && k && !(k === "bg" && (c.deg || c.bgi))) {
        if (r.c === undefined) { r.c = c[k] || ""; const v = enHex(win.getComputedStyle(k === "color" ? x.e.querySelector(".mep-t") || x.e : x.e)[k === "color" ? "color" : "backgroundColor"]); r.v = c[k] ? lueur(c[k]) : /^#/.test(v) ? v : "#ffffff"; }
        c[k] = fond(r.v, pc, u.t);
      } else if (r.c !== undefined && k) { if (r.c) c[k] = r.c; else delete c[k]; delete r.c; delete r.v; }
      if (!j && u === s.U[0] && (po !== 100 || pc)) r.p = q; if (Object.keys(r).length) it.rgc = r; else delete it.rgc;
    }));
  }
  const lueurs = us => { for (const u of us || unites()) for (const s of u) { const r = (P.el[s] || {}).rgc; if (r && r.p) return r.p; } return null; };
  function finit(s) { Groupes.outil.fin(s.T); }

  /* ---------- les cases du volet : ens.rg.… ---------- */
  function lis(k) {
    const p = vive() ? S.p : figure(); if (!p) return undefined; if (k === "n") return S && S.n || p.n;
    if (k === "po" || k === "pc") { const q = (vive() && S.p2) || lueurs() || {}; return q[k] == null ? k === "po" ? 100 : undefined : q[k]; }
    if (k === "t") return p.t == null ? !!FIGURES_RANG[p.f].tourne : !!p.t; if (k === "q") return p.q ? "1" : "";
    return p[k] == null ? k === "z" || k === "pk" ? 100 : /^(pr|dp|da|dk|gr)$/.test(k) ? 0 : undefined : p[k];
  }
  function ecris(k, v) {
    const s = session(); if (!s) return; if (k === "n") { s.n = v == null ? s.p.n : Math.max(2, Math.min(80, Math.round(v))); return; }
    if (!s.p2) s.p2 = Object.assign({}, lueurs(s.U.map(u => u.l.map(x => x.s))));
    if (k === "po" || k === "pc") { if (v == null || (k === "po" && v === 100)) delete s.p2[k]; else s.p2[k] = v; }
    else { if (k === "t") v = v ? 1 : 0; if (v === "" || v == null) delete s.p[k]; else s.p[k] = v; if (k === "o" && v === "mel" && !s.p.g) s.p.g = 1; }
    applique(s);
  }
  function pose() { const s = S; S = null; if (!s) return; if (s.n && s.n !== s.p.n) { nombre(s.n); return; } finit(s); }

  /* ---------- ranger ---------- */
  function choisit(f) {               // une vignette : ce qui est choisi prend cette figure ; la même encore : rien ne change, sauf pour un vrac (un autre tirage)
    if (Pareils.refuse("Ranger")) return; const us = unites(), p0 = figure(us), F = FIGURES_RANG[f]; let s0 = null;
    if (p0 && p0.f === f) { if (F.hasard) retire(); return; }
    if (F.fixe) { s0 = (p0 && p0.s && trouve(p0.s) ? p0.s : null) || traitDans(us); if (!s0 || !guide(s0)) { dit("Choisis aussi le trait à suivre (Maj + clic) : une ligne dessinée, ou une forme dont les objets feront le tour.", 7000); return; } }
    const s = commence(s0); if (!s) { dit(us.length < 2 ? "Choisir au moins deux objets" : "Ces objets ne se rangent pas : ils sont verrouillés, ou tiennent à leur place."); return; }
    S = s; s.neuve = !p0; s.p2 = lueurs(us); const p = departRang(f, s.U, s.Z.r - s.Z.l, F.hasard ? 1 : 0); if (F.tourne === 1) p.t = 1; if (s0) p.s = s0;
    if (p0) ["o", "pr", "pk", "dp", "dk", "n", "g", "gr"].forEach(k => { if (p0[k] != null && p[k] == null) p[k] = p0[k]; }); if (p0) p.id = p0.id; s.p = p;      // ce qui ne tient pas à la figure reste
    if (!applique(s)) { S = null; return; } finit(s); S = null; REPLIS.ranger = true; valide(); peint();
  }
  function retire() { const s = session(); if (!s) return; s.p.g = (s.p.g || 1) % 9973 + 1; if (!s.p2) s.p2 = lueurs(); applique(s); finit(s); S = null; valide(); peint(); }      // un autre tirage

  /* ---------- répéter ---------- */
  const fiches = ss => {              // de quoi refaire ces objets : sur chaque appareil, leur place à eux
    const f = ss.map(fiche); if (f.some(x => !x || x.sec || !x.a || x.a.type === "separateur")) return null;
    if (ss.some(s => !ajoutDe(s))) APPAREILS.filter(q => q !== "t" && q !== appareil).forEach(q => surAppareil(q, () => ss.forEach((s, i) => { if (ajoutDe(s) || !trouve(s).offsetWidth) return; const x = fiche(s); if (x && x.it) f[i].it[q] = x.it[q]; })));
    return f;
  };
  function copies(ss, fs, n, i0) {    // n fois ces objets, à la même place, sans toucher à ce qui est choisi. Rend les copies, paquet par paquet ; i0 : leur rang dans la figure, à partir de là
    const r = [], grs = Groupes.copies(ss);
    for (let j = 0; j < n; j++) Groupes.ensemble(() => {
      const noms = {}, l = fs.map(f => {
        const id = nouvelId(), a = Object.assign(copie(f.a), { id }), s = cleAjout(a), it = copie(f.it); ["partout", "ver"].forEach(k => delete it[k]); delete a.partout; Groupes.suis(it);
        chaqueGeo(it, g => { if (!g.rg) return; if (i0 == null) delete g.rg; else { delete g.rg.p; g.rg.i = i0 + j; } }); if (it.rgc) { delete it.rgc.p; if (i0 == null) delete it.rgc; }
        P.aj.push(a); P.el[s] = it; noms[cleAjout(f.a)] = s; if (f.contenu) poseContenu(f.contenu, noms); suitPartage(s); return s;
      });
      ancreNoms(Object.values(noms), noms); r.push(l);
    }, grs);
    return r;
  }
  const appareils = ss => [appareil].concat(APPAREILS.filter(q => q !== appareil && (q !== "t" || ss.some(s => (P.el[s] || {}).t))));
  function repete(f) {                // l'objet choisi (ou le groupe), en six exemplaires rangés en figure, sur l'ordinateur comme sur le téléphone. Un seul pas pour « Annuler »
    if (Pareils.refuse("Répéter")) return; const ss = sansContenu(sels), fs = fiches(ss), F = FIGURES_RANG[f];
    if (!fs) { dit(ss.some(s => estSection(s)) ? "Une section ne se répète pas ainsi : « Dupliquer » (⌘D) en pose une copie dessous." : "Cet objet ne se répète pas : il tient au gabarit de la page. ⌘D en pose une copie.", 7000); return; }
    ss.forEach(s => { const it = itemDe(s, true); chaqueGeo(it, g => { delete g.rg; }); delete it.rgc; });
    const n = { grille: 6, mur: 6, pyramide: 6, cercle: 8, spirale: 12, tournesol: 21, tas: 9 }[f] || 5, us = [ss].concat(copies(ss, fs, n - 1)), sel0 = sel;
    sels = Groupes.reunit(us, "Répétition"); sel = sels.includes(sel0) ? sel0 : sels[0]; rendu(); const id = nouvelId();
    appareils(sels).forEach(q => surAppareil(q, () => {
      const s = commence(null); if (!s) return; s.neuve = 1; s.p = Object.assign(departRang(f, s.U, s.Z.r - s.Z.l, F.hasard ? 1 : 0), { n, id }, F.tourne === 1 ? { t: 1 } : {}); applique(s); finit(s);
    }));
    S = null; REPLIS.ranger = true; valide(); peint(); dit(`${n} exemplaires, groupés : « Combien », la figure et le reste se règlent dans « Place », à droite. ⌘Z les retire.`, 7000);
  }
  function nombre(n) {                // plus, ou moins, d'exemplaires dans une répétition déjà là
    const us = unites().filter(u => rgDe(u[0])).sort((a, b) => rgDe(a[0]).i - rgDe(b[0]).i), p = figure(us); if (!p || us.length < 2) return; const m = us.length, grp = Groupes.exact(sels);
    if (n > m) { const mod = us.slice().reverse().find(u => u.every(s => ajoutDe(s))), fs = mod && fiches(mod); if (!fs) return; const neufs = copies(mod, fs, n - m, m); Groupes.rejoint(us[0], neufs); sels = sels.concat(...neufs); }
    else if (n < m) { const l = us.slice(n).flat().filter(s => ajoutDe(s)); l.forEach(s => { P.aj.splice(P.aj.indexOf(ajoutDe(s)), 1); delete P.el[s]; }); nettoieBoites(); sels = sels.filter(s => !l.includes(s)); if (!sels.includes(sel)) sel = sels[0]; Groupes.menage(grp ? [grp] : []); }
    rendu(); const q2 = lueurs();
    appareils(sels).forEach(q => surAppareil(q, () => { const s = commence(null), a = figure(); if (!s || !a) return; s.p = Object.assign({}, a, { n }); s.p2 = q2; applique(s); finit(s); }));
    S = null;
  }

  /* ---------- le volet ---------- */
  const DESSINS = {};
  function dessin(f) {                // la vignette : la vraie figure, avec de petits rectangles
    if (DESSINS[f]) return DESSINS[f]; const F = FIGURES_RANG[f], n = { tournesol: 24, tas: 9, spirale: 13, cercle: 9, pyramide: 10, mur: 9, grille: 9, vague: 9, zigzag: 7, trait: 7 }[f] || 6;
    const u = Array.from({ length: n }, (x, i) => f === "mur" ? { w: 26, h: [18, 34, 24, 30, 16, 28, 22, 30, 18][i] } : f === "tournesol" ? { w: 10, h: 10 } : f === "eventail" ? { w: 26, h: 42 } : { w: 22, h: 16 }), arc = t => { const a = t * Math.PI * 2; return { x: t * 150 - 75, y: -Math.sin(a) * 26, a: Math.atan2(-Math.cos(a) * 26 * Math.PI * 2, 150) }; };
    const p = Object.assign(departRang(f, u, 400, 4), F.tourne ? { t: 1 } : f === "cercle" ? { r: 48 } : {}, f === "ligne" ? { e: 8 } : f === "vague" ? { e: 2, v: 40 } : f === "grille" ? { c: 3, e: 8, v: 8 } : f === "mur" ? { c: 3, e: 6, v: 6 } : f === "tas" ? { w: 90, h: 50 } : f === "pyramide" ? { e: 6, v: 6 } : {});
    const R = figureRang(u, p, { ferme: false, en: arc }), W = Math.max(R.w, R.h * 1.5, 60) * 1.12, H = W / 1.5;
    return DESSINS[f] = `<b><svg viewBox="${d1(-W / 2)} ${d1(-H / 2)} ${d1(W)} ${d1(H)}" width="60" height="40">${f === "trait" ? `<path d="M${Array.from({ length: 30 }, (x, i) => { const q = arc(i / 29); return d1(q.x) + " " + d1(q.y); }).join("L")}" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/>` : ""}${R.l.map(o => `<rect x="${d1(-o.b.w / 2)}" y="${d1(-o.b.h / 2)}" width="${o.b.w}" height="${o.b.h}" rx="2" transform="translate(${d1(o.x)} ${d1(o.y)}) rotate(${d1(o.a)}) scale(${d3(o.k)})" fill="currentColor" fill-opacity="${f === "eventail" || f === "tas" ? 0.75 : 1}" stroke="#0b0a10" stroke-width="${f === "eventail" || f === "tas" ? 2 : 0}"/>`).join("")}</svg></b>`;
  }
  const vignettes = (act, l, on) => `<div class="rg-choix">${Allure.tuiles(act, l.map(f => [f, FIGURES_RANG[f].nom, dessin(f), FIGURES_RANG[f].aide]), on)}</div>`;
  function reglages(p) {
    const F = FIGURES_RANG[p.f], plat = /^(grille|mur|pyramide|tas)$/.test(p.f), k = x => "ens.rg." + x, h = [];
    if (p.n) h.push(num("Combien", k("n"), { min: 2, max: 40, re: 1, aide: "Le nombre d'exemplaires, sur tous les écrans" }));
    F.r.forEach(r => h.push(typeof r[2] === "object" ? choix(r[1], k(r[0]), Object.entries(r[2])) : num(r[1], k(r[0]), { min: r[2], max: r[3], u: r[4], pas: r[0] === "b" && !r[4] ? 0.25 : 1, aide: r[5] })));
    h.push(num("Taille de tout", k("z"), { min: 10, max: 300, u: "%" }) + (F.fixe ? "" : num("Penchée de", k("gr"), { min: -180, max: 180, u: "°", aide: "Toute la figure, et ses objets avec" }))); if (!plat && F.tourne !== 2) h.push(coche(k("t"), "Chacun tourne avec la figure"));
    h.push(choix("Ordre", k("o"), [["", "De leur lecture"], ["inv", "À l'envers"], ["mel", "Mélangé"]]));
    h.push(sous("Du premier au dernier") + num("Tourné de", k("pr"), { min: -360, max: 360, u: "°" }) + num("Taille", k("pk"), { min: 5, max: 300, u: "%", aide: "La taille du dernier ; les autres y vont peu à peu" }) + num("Opacité", k("po"), { min: 0, max: 100, u: "%" }) + couleur("Couleur", k("pc")));
    h.push(sous("Un peu de désordre") + num("Places", k("dp"), { min: 0, max: 200, u: "px" }) + num("Angles", k("da"), { min: 0, max: 180, u: "°" }) + num("Tailles", k("dk"), { min: 0, max: 90, u: "%" }));
    if (F.hasard || p.dp || p.da || p.dk || p.o === "mel") h.push(`<div class="outils">${bouton("rgTirage", "Un autre tirage")}</div>`);
    return h.join("");
  }
  const peut = () => !enSurvol && !enTexte && sels.every(s => s !== "body" && !estSection(s) && trouve(s) && !estSepSite(trouve(s)) && !verrou(s));
  function volet() {                  // dans « Place » : ranger ce qui est choisi ensemble ; répéter l'objet, ou le groupe
    if (!sel || !peut()) return ""; const us = unites(), un = sels.length === 1 || !!Groupes.exact(sels), p = us.length > 1 ? figure(us) : null, a = ajoutDe(sel), L = Object.keys(FIGURES_RANG); let h = "";
    if (us.length > 1) h += repli("ranger", p && p.n ? "La répétition" : "Ranger en figure", vignettes("rgFigure", L, p ? p.f : "") + (p ? reglages(p) : `<p class="petit">Un clic pose ce qui est choisi dans cette figure ; elle se règle ensuite ici. « Sur un trait » suit une ligne ou une forme choisie avec eux.</p>`), !!p);
    if (un && !(p && p.n) && !(sels.length === 1 && (fenDe(sel) || (a && /^(separateur|ligne)$/.test(a.type) && a.type !== "ligne") || (!a && !duSiteCopiable(sel))))) h += repli("repeter", sels.length > 1 ? "Répéter le groupe" : "Répéter cet objet", vignettes("rgRepete", L.filter(f => f !== "trait" && f !== "mur"), "") + `<p class="petit">${sels.length > 1 ? "Le groupe" : "L'objet"} en plusieurs exemplaires, rangés en figure. Leur nombre, l'écart, la taille, l'angle ou la couleur du dernier se règlent ensuite.</p>`, false);
    return h;
  }
  const duSiteCopiable = s => { const e = trouve(s); return !!e && !estSection(s) && !estSepSite(e) && (e.tagName === "IMG" || (!MEDIA.test(e.tagName) && texteDirect(e))); };      // un texte, une image ou un bouton du site se copie en objet libre
  const FAITS = { rgFigure: ev => choisit(ev.currentTarget.dataset.v), rgRepete: ev => repete(ev.currentTarget.dataset.v), rgTirage: () => retire() };
  return { lis, ecris, pose, volet, choisit, repete, nombre, figure, retire, FAITS };
})();
