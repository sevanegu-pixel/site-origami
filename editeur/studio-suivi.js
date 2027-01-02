/* Origami Atelier : suivre quelqu'un dans une vidéo. On le montre une fois, l'appli le retrouve sur toutes les images d'avant et d'après, jusqu'à ce que le plan change ou qu'il sorte. Tout se calcule dans cet ordinateur.
   Ce qui le reconnaît est le réseau du Studio photo (studio-sujet.js) : huit fois par seconde, on lui montre le morceau d'image où la personne devrait être, et un point là où elle devrait se trouver ; ses couleurs, sa taille et sa place disent si c'est bien elle.
   Le suivi se garde dans le morceau du film, à l'heure de la vidéo d'origine (il tient donc quand on coupe, accélère ou retourne le morceau) :
     c.su = [{ p: [[ms, x, y]], les endroits montrés ; l: "ms,cx,cy,gx,gy,x0,y0,x1,y1;…", huit fois par seconde, en dix-millièmes de l'image : le creux de sa silhouette, son milieu, le rectangle qui la contient ;
               f: [avant, apres] pourquoi il s'arrête de chaque côté : "" le bout demandé, "plan" un autre plan, "perdu" }]
   StudioSuivi.suis(m, S, o) → ce suivi ; o : { de: [t, x, y] où on l'a montré, a, b: jusqu'où chercher, su: ce qu'on avait déjà, avance(part), arret(), voit(surface, t, rectangle) }
   StudioSuivi.trouve(m, S, t) → le point à montrer, trouvé tout seul
   StudioSuivi.etat(s, t) → où il est à cet instant : { c, g, b }, ou rien
   StudioSuivi.cadre(c, t, C, img) → le cadre qui le suit ; c.mv = { t: "suit", so: souplesse, zo: ce qu'il faut bouger pour que le cadre bouge, f: serré, g: "" ou "pres" (toujours aussi grand), m: la marge autour, x, y: sa place dans le cadre, ax: "" "x" ou "y" }
   StudioSuivi.place(c, C, img) → de combien on peut serrer le cadre sans couper la personne
   StudioSuivi.enPoints(c, C, img) → le même chemin, en points à déplacer ; StudioSuivi.plans(m, S, a, b, o) → les instants où le plan change. */
"use strict";
const StudioSuivi = (() => {
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), VU = 128, BAS = 32, PAS = 8, COTE = 960, TROU = .6;

  /* ---------- les images de la vidéo, droites et réduites ---------- */
  function lecteur(m, S) {
    const f = StudioFilm.flux(S), [l, h] = S.q & 1 ? [S.h, S.l] : [S.l, S.h], k = Math.min(1, COTE / Math.max(S.l, S.h)), L = Math.max(2, Math.round(S.l * k)), H = Math.max(2, Math.round(S.h * k)); let brut = null;
    return {
      L, H, async lis(r, avance) {    // une surface à rendre par m.oublie
        let y = null; for (let i = 0; i < 4 && !y; i++) y = await f.image(r, { avance: avance == null ? 5 : avance }); if (!y) throw new Error("une image de la vidéo ne vient pas"); if (m.perdu) return null;
        if (brut) m.change(brut, y.f); else brut = m.image(y.f, l, h, { video: 1 }); let t = brut; if (S.q) { t = m.cible(S.l, S.h); m.passe("droit", t, { T: brut, q: S.q }, StudioFilm.DROIT); } const p = m.reduit(t, L, H), s = m.surface(L, H); m.passe("copie", s, { T: p }); m.rends(p); if (t !== brut) m.rends(t); return s;
      },
      ferme() { f.ferme(); if (brut) m.oublie(brut); brut = null; },
    };
  }

  /* ---------- un regard ---------- */
  const COUP = `uniform sampler2D I; uniform vec4 r; vec3 coul(vec2 p, vec2 e){ return (nu(texture(I, p + vec2(-e.x, -e.y))) + nu(texture(I, p + vec2(e.x, -e.y))) + nu(texture(I, p + vec2(-e.x, e.y))) + nu(texture(I, p + e))) * .25; }
    void main(){ vec2 p = gl_FragCoord.xy; if (p.y < 128.) { vec2 q = p / 128.; float e = .002, a = (texture(T, q + vec2(-e, -e)).r + texture(T, q + vec2(e, -e)).r + texture(T, q + vec2(-e, e)).r + texture(T, q + vec2(e, e)).r) * .25; sort = vec4(coul(r.xy + q * r.zw, r.zw / 512.), a); } else sort = vec4(coul(vec2(p.x / 128., (p.y - 128.) / 32.), vec2(1. / 512., 1. / 128.)), 1.); }`;      // en haut, ce que le réseau voit, et ses couleurs ; en bas, toute l'image en tout petit
  async function coup(m, N, petit, s, r, p) {      // r : le morceau d'image à regarder, p : le point, en parts de l'image
    const A = N.cherche(s, [r[0] * s.l, r[1] * s.h, r[2] * s.l, r[3] * s.h], [p]); m.passe("su-coup", petit, { T: A, I: s, r }, COUP); m.oublie(A); await StudioSujet.fini(m); return m.perdu ? null : m.lisDe(petit, new Uint8Array(VU * (VU + BAS) * 4));
  }
  const pareil = (a, b) => { let s = 0; for (let i = 0; i < 64; i++) s += Math.sqrt(a[i] * b[i]); return s; };
  function lit(v, r, p) {             // de ce regard : où il est, comme quoi il est
    const n = VU * VU, de = new Int32Array(n), t = [0], pile = [], a = i => v[i * 4 + 3], px = borne(Math.floor((p[0] - r[0]) / r[2] * VU), 0, VU - 1), py = borne(Math.floor((p[1] - r[1]) / r[3] * VU), 0, VU - 1); let nb = 0;
    for (let i = 0; i < n; i++) { if (de[i] || a(i) < 102) continue; de[i] = ++nb; t[nb] = 0; pile.push(i); while (pile.length) { const k = pile.pop(), x = k % VU; t[nb]++; for (const q of [k - VU, k + VU, x ? k - 1 : -1, x < VU - 1 ? k + 1 : -1]) if (q >= 0 && q < n && !de[q] && a(q) >= 102) { de[q] = nb; pile.push(q); } } }
    if (!nb) return null; let la = 0; for (let d = 0; d < 4 && !la; d++) for (let y = Math.max(0, py - d); y <= Math.min(VU - 1, py + d) && !la; y++) for (let x = Math.max(0, px - d); x <= Math.min(VU - 1, px + d) && !la; x++) la = de[y * VU + x]; if (!la) la = t.indexOf(Math.max(...t));
    const garde = t.map((k, i) => i && (i === la || k > t[la] * .15)), oui = new Uint8Array(n), h = new Float32Array(64); let x0 = VU, y0 = VU, x1 = -1, y1 = -1, sx = 0, sy = 0, nn = 0, sur = 0;
    for (let i = 0; i < n; i++) { if (a(i) < 128 || !garde[de[i]]) continue; const x = i % VU, y = (i - x) / VU, j = i * 4; oui[i] = 1; nn++; sur += a(i); sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; h[(v[j] >> 6) * 16 + (v[j + 1] >> 6) * 4 + (v[j + 2] >> 6)] += a(i); }
    if (nn < 12) return null; for (let i = 0; i < 64; i++) h[i] /= sur; sx /= nn; sy /= nn;
    const d = new Float32Array(n), w = 1.414; for (let y = 0; y < VU; y++) for (let x = 0; x < VU; x++) { const i = y * VU + x; d[i] = !oui[i] ? 0 : !x || !y || x === VU - 1 || y === VU - 1 ? 1 : Math.min(d[i - 1] + 1, d[i - VU] + 1, d[i - VU - 1] + w, d[i - VU + 1] + w); } for (let y = VU - 2; y > 0; y--) for (let x = VU - 2; x > 0; x--) { const i = y * VU + x; if (oui[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + VU] + 1, d[i + VU + 1] + w, d[i + VU - 1] + w); }
    let mieux = -1e9, c = 0; for (let i = 0; i < n; i++) { if (!oui[i]) continue; const x = i % VU, y = (i - x) / VU, s = Math.min(d[i], VU * .06) - Math.hypot(x - sx, y - sy) * .06 - Math.hypot(x - px, y - py) * .02; if (s > mieux) { mieux = s; c = i; } }      // le creux de sa silhouette : là, le réseau ne se trompe pas de personne
    const X = x => r[0] + x / VU * r[2], Y = y => r[1] + y / VU * r[3]; return { c: [X(c % VU + .5), Y(Math.floor(c / VU) + .5)], g: [X(sx + .5), Y(sy + .5)], b: [X(x0), Y(y0), X(x1 + 1), Y(y1 + 1)], a: nn / n * r[2] * r[3], h, sur: sur / nn / 255 };
  }
  const aire = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]), commun = (a, b) => { const i = aire([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]); return i / Math.max(1e-9, aire(a) + aire(b) - i); };
  function autour(b, asp, k) {        // un morceau d'image autour de cette boîte, pas trop étroit
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; let l = (b[2] - b[0]) * k, h = (b[3] - b[1]) * k; const c = Math.max(l, h / asp, .16); l = Math.min(1, Math.max(l, c * .75)); h = Math.min(1, Math.max(h, c * .75 * asp)); return [borne(cx - l / 2, 0, 1 - l), borne(cy - h / 2, 0, 1 - h), l, h];
  }

  /* ---------- deux images sont-elles du même plan ? ---------- */
  function vignette(v, o, L, H) {     // de quoi comparer : ses couleurs, et ses clartés en gros
    const h = new Float32Array(48), g = new Float32Array(32 * 16), fx = L / 32, fy = H / 16; for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const j = o(x, y), r = v[j], b = v[j + 1], c = v[j + 2]; h[r >> 4]++; h[16 + (b >> 4)]++; h[32 + (c >> 4)]++; g[Math.floor(y / fy) * 32 + Math.floor(x / fx)] += r * .3 + b * .59 + c * .11; } for (let i = 0; i < 48; i++) h[i] /= L * H; for (let i = 0; i < 512; i++) g[i] /= fx * fy; return { h, g };
  }
  function ecart(a, b) {              // [leurs couleurs, leurs clartés, à quel point leurs dessins se ressemblent (-1 à 1) quelle que soit la lumière, à quel point tout y est plus clair ou plus sombre (0 à 1)]
    let h = 0, g = 0, u = 0, v = 0, xy = 0, xx = 0, yy = 0; for (let i = 0; i < 48; i++) h += Math.abs(a.h[i] - b.h[i]); for (let i = 0; i < 512; i++) { g += Math.abs(a.g[i] - b.g[i]); u += a.g[i]; v += b.g[i]; } u /= 512; v /= 512; for (let i = 0; i < 512; i++) { const x = a.g[i] - u, y = b.g[i] - v; xy += x * y; xx += x * x; yy += y * y; } return [h / 6, g / 512, xy / (Math.sqrt(xx * yy) + 1e-3), Math.abs(u - v) * 512 / (g + 1e-3)];
  }
  const rupture = ([h, g, n, k]) => Math.max(Math.min(h / .08, (1 - n) / .53), Math.max(Math.min(h / .145, g / 25), h / .4) * (k > .75 && n > .5 ? .4 : 1)), autrePlan = e => rupture(e) >= 1;      // 1 et plus : un autre plan (mesuré sur les coupes des vidéos de la compagnie, sombres ou claires)
  const petite = v => vignette(v, (x, y) => ((VU + y) * VU + x) * 4, VU, BAS);

  /* ---------- le suivi, écrit en une ligne ---------- */
  const lus = new Map(), ecris = l => l.map(e => [Math.round(e.t * 1e3), ...[...e.c, ...e.g, ...e.b].map(x => Math.round(x * 1e4))].join()).join(";");
  function lis(s) { if (!s || !s.l) return []; let l = lus.get(s.l); if (!l) { l = s.l.split(";").map(x => { const n = x.split(",").map(Number), v = n.slice(1).map(y => y / 1e4); return { t: n[0] / 1e3, c: v.slice(0, 2), g: v.slice(2, 4), b: v.slice(4, 8) }; }); lus.set(s.l, l); if (lus.size > 40) lus.delete(lus.keys().next().value); } return l; }
  function etat(s, t, colle) {        // colle : hors de ce qu'on a suivi, sa dernière place
    const l = lis(s), n = l.length; if (!n) return null; if (t <= l[0].t) return colle || l[0].t - t < .13 ? l[0] : null; if (t >= l[n - 1].t) return colle || t - l[n - 1].t < .13 ? l[n - 1] : null; let a = 0, b = n - 1; while (b - a > 1) { const k = a + b >> 1; if (l[k].t <= t) a = k; else b = k; } const x = l[a], y = l[b]; if (!colle && y.t - x.t > TROU) return t - x.t < .07 ? x : y.t - t < .07 ? y : null;
    const k = (t - x.t) / Math.max(1e-6, y.t - x.t), m = (u, v) => u.map((w, i) => w + (v[i] - w) * k); return { t, c: m(x.c, y.c), g: m(x.g, y.g), b: m(x.b, y.b) };
  }

  /* ---------- suivre ---------- */
  async function suis(m, S, o) {
    const N = await StudioSujet.reseau(m), R = lecteur(m, S), petit = m.surface(VU, VU + BAS), asp = R.L / R.H, [t0, x, y] = o.de, r0 = S.rangDe(t0), a = borne(o.a == null ? 0 : o.a, 0, t0), b = borne(o.b == null ? S.duree : o.b, t0, S.duree), ici = S.quandDe(r0), vieux = lis(o.su), fin = ["", ""], jette = [];
    const arret = () => m.perdu || o.arret && o.arret(), rangs = sens => { const l = []; let q = r0; const bout = S.rangDe(sens > 0 ? b - .5 / S.ips : a), pose = r => { if (r !== q && (sens > 0 ? r > q && r <= bout : r < q && r >= bout)) { l.push(r); q = r; } }; for (let i = sens > 0 ? Math.floor(t0 * PAS) + 1 : Math.ceil(t0 * PAS) - 1; sens > 0 ? i <= b * PAS : i >= a * PAS; i += sens) pose(S.rangDe(i / PAS)); pose(bout); return l; };
    const apres = rangs(1), avant = rangs(-1), tout = apres.length + avant.length + 1; let faits = 0; const dit = s => { faits++; if (o.avance) o.avance(Math.min(1, faits / tout)); void s; };
    try {
      const s0 = await R.lis(r0); if (!s0 || arret()) return null; jette.push(s0); const p0 = [borne(x, .001, .999), borne(y, .001, .999)]; let v = await coup(m, N, petit, s0, [0, 0, 1, 1], p0); if (!v) return null; let e0 = lit(v, [0, 0, 1, 1], p0); if (!e0) throw new Error("rien ne se distingue à cet endroit"); const plan0 = petite(v);
      { const r = autour(e0.b, asp, 1.7); v = await coup(m, N, petit, s0, r, p0); const e = v && lit(v, r, p0); if (e && (commun(e.b, e0.b) > .3 || e0.sur < .7)) e0 = e; } e0.t = ici; if (o.voit) o.voit(s0, ici, e0.b); dit();
      const marche = async (l, sens) => {     // dans un sens, image après image
        const trouve = []; let ref = e0.h.slice(), av = e0, plan = plan0, vx = 0, vy = 0, perdu = 0, entend = 0, lot = [];
        const suivante = async i => {  // en arrière, une vidéo se lit quand même vers l'avant : par lots
          if (sens > 0) return R.lis(l[i]); if (!lot.length) { const k = l.slice(i, i + 16); for (const r of k.slice().reverse()) { const s = await R.lis(r); if (!s) return null; lot.push(s); jette.push(s); if (arret()) return null; } } return lot.pop();
        };
        for (let i = 0; i < l.length; i++) {
          if (arret()) return null; const s = await suivante(i); if (!s) return null; const t = S.quandDe(l[i]); try {
            const k = 1 + perdu, d = perdu < 3 ? [vx * k, vy * k] : [0, 0], bb = av.b.map((z, j) => z + d[j % 2]), r = autour(bb, asp, 1.7 + .35 * perdu); let coupe = false;
            const essaie = async q => {
              const p = [borne(q[0], r[0] + .01, r[0] + r[2] - .01), borne(q[1], r[1] + .01, r[1] + r[3] - .01)], w = await coup(m, N, petit, s, r, p); if (!w) return null; if (!plan.vu) { const n = petite(w); coupe = autrePlan(ecart(plan, n)); plan = n; plan.vu = true; if (coupe) return null; } const e = lit(w, r, p); if (!e) return null;
              const u = commun(e.b, bb), c = .5 * pareil(e.h, ref) + .5 * pareil(e.h, av.h), A = Math.min(e.a, av.a) / Math.max(e.a, av.a); e.note = c * Math.pow(A, .35) * (.35 + .65 * Math.sqrt(u)) * Math.min(1, e.sur * 1.15); return e;
            };
            plan.vu = false; let e = await essaie([av.c[0] + d[0], av.c[1] + d[1]]); if (coupe) { fin[sens > 0 ? 1 : 0] = "plan"; break; } if (arret()) return null;
            if (!e || e.note < .62) for (const q of [av.c, av.g, [(bb[0] + bb[2]) / 2, bb[1] * .65 + bb[3] * .35], [(bb[0] + bb[2]) / 2, bb[1] * .35 + bb[3] * .65], [bb[0] * .7 + bb[2] * .3, (bb[1] + bb[3]) / 2], [bb[0] * .3 + bb[2] * .7, (bb[1] + bb[3]) / 2]]) { const f = await essaie(q); if (arret()) return null; if (f && (!e || f.note > e.note)) e = f; if (e && e.note > .72) break; }      // il n'est plus tout à fait où on l'attendait : on cherche autour
            dit(); if (!e || e.note < .4) { if (++perdu > PAS * 1.5) { fin[sens > 0 ? 1 : 0] = "perdu"; break; } continue; }
            vx = .5 * vx + .5 * (e.g[0] - av.g[0]) / (1 + perdu); vy = .5 * vy + .5 * (e.g[1] - av.g[1]) / (1 + perdu); perdu = 0; for (let j = 0; j < 64; j++) ref[j] = .95 * ref[j] + .05 * e.h[j]; e.t = t; av = e; trouve.push(e); if (o.voit) o.voit(s, t, e.b);
            if (vieux.length) { const q = etat(o.su, t); entend = q && commun(q.b, e.b) > .85 ? entend + 1 : 0; if (entend > 3) { fin[sens > 0 ? 1 : 0] = null; break; } }      // on retombe sur ce qu'on avait déjà : la suite était bonne
          } finally { const j = jette.indexOf(s); if (j >= 0) jette.splice(j, 1); m.oublie(s); }
        } if (perdu && fin[sens > 0 ? 1 : 0] === "") fin[sens > 0 ? 1 : 0] = "perdu"; return trouve;
      };
      const A = await marche(apres, 1); if (!A) return null; const B = await marche(avant, -1); if (!B) return null; let l = B.reverse().concat(e0, A); const bouts = [l[0].t, l[l.length - 1].t], f = o.su && o.su.f || ["", ""], montres = o.su && o.su.p || [];
      if (vieux.length) for (const k of [0, 1]) {      // ce qu'on vient de trouver remplace l'ancien suivi là où il passe ; là où le nouveau s'arrête, l'ancien qui continuait sans lui suivait quelqu'un d'autre : il s'en va, jusqu'au prochain endroit montré
        const sens = k ? 1 : -1, r = vieux.filter(e => (e.t - bouts[k]) * sens > .02); if (!k) r.reverse(); if (fin[k] === "perdu" || fin[k] === "") { let la = bouts[k]; while (r.length && Math.abs(r[0].t - la) <= TROU && !montres.some(q => (q[0] / 1e3 - la) * sens > .01 && (r[0].t - q[0] / 1e3) * sens > -.01)) la = r.shift().t; if (fin[k] === "") while (r.length && (k ? r[0].t <= b : r[0].t >= a)) r.shift(); } if (r.length || fin[k] === null) fin[k] = f[k]; l = k ? l.concat(r) : r.reverse().concat(l);
      }
      const r4 = z => Math.round(z * 1e4) / 1e4, su = { p: [], l: ecris(l), f: fin.map(z => z || "") }; su.p = montres.filter(q => Math.abs(q[0] / 1e3 - ici) > .2 && l.some(e => Math.abs(e.t - q[0] / 1e3) < .2)).concat([[Math.round(ici * 1e3), r4(p0[0]), r4(p0[1])]]).sort((u, w) => u[0] - w[0]); return su;
    } finally { R.ferme(); m.oublie(petit); jette.forEach(s => m.oublie(s)); }
  }
  async function trouve(m, S, t, dit) { const R = lecteur(m, S); try { const s = await R.lis(S.rangDe(t), 0); if (!s) return null; try { const p = await StudioSujet.auto(m, s, dit); return p && p[0] || null; } finally { m.oublie(s); } } finally { R.ferme(); } }

  /* ---------- le chemin du cadre ---------- */
  const IPS = 20, chemins = new WeakMap();
  function lisse(v, s) {              // une moyenne en cloche, de s pas ; aux bouts, elle se contente de ce qu'il y a
    if (s < .3) return v.slice(); const R = Math.ceil(s * 3), w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), n = v.length, r = new Float64Array(n); for (let i = 0; i < n; i++) { let a = 0, k = 0; for (let j = Math.max(-R, -i); j <= R && i + j < n; j++) { const q = w[j + R]; a += v[i + j] * q; k += q; } r[i] = a / k; } return r;
  }
  function chemin(c, C, img) {
    const v = c.mv, su = (c.su || []).filter(s => s.l && !s.off), L = img.l, H = img.h, cle = JSON.stringify([C, L, H]), vu = chemins.get(c); if (vu && vu.cle === cle) return vu.r; let r = null;
    if (su.length) {
      const t0 = Math.min(...su.map(s => lis(s)[0].t)), t1 = Math.max(...su.map(s => lis(s)[lis(s).length - 1].t)), n = Math.max(1, Math.round((t1 - t0) * IPS)) + 1, E = StudioGeo.complet(Object.assign({}, C, { x: 0, y: 0, l: 1, h: 1, vide: 1 })), ou = (x, y) => StudioGeo.ou(L, H, E, x * 2 - 1, y * 2 - 1).map(z => z - .5);      // dans le repère du cadre : depuis le milieu de l'image, penchée et tournée comme lui
      const T = [0, 1, 2, 3, 4, 5].map(() => new Float64Array(n)); for (let i = 0; i < n; i++) {
        const t = t0 + i / IPS; let l = su.map(s => etat(s, t)).filter(Boolean); if (!l.length) l = su.map(s => [etat(s, t, 1), Math.min(...lis(s).map(e => Math.abs(e.t - t)))]).sort((a, b) => a[1] - b[1]).slice(0, 1).map(e => e[0]);
        const co = l.flatMap(e => [[e.b[0], e.b[1]], [e.b[2], e.b[1]], [e.b[0], e.b[3]], [e.b[2], e.b[3]]].map(p => ou(...p))), X = co.map(p => p[0]), Y = co.map(p => p[1]), b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], g = l.map(e => ou(...e.g)).reduce((a, p) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]); [g[0] * .6 + (b[0] + b[2]) * .2, g[1] * .6 + (b[1] + b[3]) * .2, ...b].forEach((z, k) => { T[k][i] = z; });      // visé : plutôt le milieu de son corps que celui de ses bras tendus
      }
      const so = (v.so == null ? 45 : v.so) / 100, sig = (.04 + Math.pow(so, 1.7) * 2.4) * IPS, marge = 1 + (v.m == null ? 25 : v.m) / 100 * 2, ra = C.h / C.l, G = StudioGeo.plusGrand(L, H, Object.assign({}, C, { v: undefined }), (C.l * StudioGeo.tourne(L, H, C)[0]) / (C.h * StudioGeo.tourne(L, H, C)[1])), lMax = Math.max(C.l, G.l), droit = !C.a && !C.pv && !C.ph && !C.lent && !C.vide; let Lg = new Float64Array(n);
      if (v.g === "pres") { const q = new Float64Array(n); for (let i = 0; i < n; i++) q[i] = Math.log(borne(Math.max((T[4][i] - T[2][i]) * marge, (T[5][i] - T[3][i]) * marge / ra), lMax * .12, lMax)); const u = lisse(q, sig * 1.4 + 3); for (let i = 0; i < n; i++) Lg[i] = Math.exp(u[i]); } else Lg.fill(C.l / (1 + (v.f || 0) / 100 * 2));
      const axe = (k, place, x0, Z) => {      // k : 0 en largeur, 1 en hauteur ; Z(i) : la taille du cadre dans ce sens
        if (v.ax && v.ax !== "xy"[k]) return Float64Array.from({ length: n }, (_, i) => droit ? borne(x0, -(1 - Z(i)) / 2, (1 - Z(i)) / 2) : x0);
        const bord = i => Math.max(0, (1 - Z(i)) / 2), a = T[2 + k], b = T[4 + k]; let q = Float64Array.from(T[k], (z, i) => z - (place - .5) * Z(i)); const zo = (v.zo || 0) / 100 * .4; if (zo) { let c_ = q[0]; for (let i = 0; i < n; i++) { const w = zo * Z(i); c_ = borne(c_, q[i] - w, q[i] + w); q[i] = c_; } }      // une zone où il bouge sans que le cadre le suive
        if (droit) q = q.map((z, i) => borne(z, -bord(i), bord(i))); let r_ = lisse(q, sig); for (let tour = 0; tour < 4; tour++) {      // il doit rester dans le cadre, même quand la souplesse traîne
          let sort = 0; const w = Float64Array.from(r_, (z, i) => { const l = Z(i), p = l * .04, large = b[i] - a[i] + 2 * p; let lo, hi; if (large <= l) { lo = b[i] + p - l / 2; hi = a[i] - p + l / 2; } else { lo = T[k][i] - l * .18; hi = T[k][i] + l * .18; } const y = borne(z, lo, hi); sort = Math.max(sort, Math.abs(y - z)); return y; }); if (sort < 1e-4) break; r_ = tour < 3 ? lisse(w, Math.min(sig, IPS * .35) / (tour + 1)) : w; }
        return droit ? r_.map((z, i) => borne(z, -bord(i), bord(i))) : r_;
      };
      const X = axe(0, v.x == null ? .5 : v.x, C.x, i => Lg[i]), Y = axe(1, v.y == null ? .5 : v.y, C.y, i => Lg[i] * ra); r = { t0, n, X, Y, L: Lg, ra, grand: Float64Array.from({ length: n }, (_, i) => Math.max(T[4][i] - T[2][i], (T[5][i] - T[3][i]) / ra)) };
    }
    chemins.set(c, { cle, r }); return r;
  }
  function place(c, C, img) {         // de combien on peut se serrer sans couper la personne (le réglage « Serrer ») : presque tout le temps, elle doit tenir dans le cadre
    const k = chemin(Object.assign({}, c, { mv: { t: "suit" } }), C, img); if (!k) return 0; const l = [...k.grand].sort((a, b) => a - b), g = l[Math.floor((l.length - 1) * .9)] * 1.08; return borne(Math.floor((C.l / g - 1) * 50), 0, 100);
  }
  function cadre(c, t, C, img) {
    const k = img && chemin(c, C, img); if (!k) return C; const u = borne((t - k.t0) * IPS, 0, k.n - 1), i = Math.min(k.n - 1, Math.floor(u)), j = Math.min(k.n - 1, i + 1), f = u - i, e = A => A[i] + (A[j] - A[i]) * f, l = e(k.L), n = Object.assign({}, C, { x: e(k.X), y: e(k.Y), l, h: l * k.ra }); delete n.auto; return n.vide ? n : StudioGeo.rentre(img.l, img.h, n);
  }
  function enPoints(c, C, img, a, b) {        // assez de points pour refaire le même chemin, pas plus
    const k = chemin(c, C, img); if (!k) return []; const t1 = k.t0 + (k.n - 1) / IPS, de = borne(a == null ? k.t0 : a, k.t0, t1), fin = borne(b == null ? t1 : b, de, t1), n = Math.max(1, Math.round((fin - de) * 10)), l = Array.from({ length: n + 1 }, (_, i) => { const t = de + (fin - de) * i / n, q = cadre(c, t, C, img); return [t, q.x, q.y, q.l]; }), garde = new Set([0, n]), pile = [[0, n]];
    while (pile.length) { const [i, j] = pile.pop(); let pire = 0, ou = 0; for (let x = i + 1; x < j; x++) { const f = (l[x][0] - l[i][0]) / (l[j][0] - l[i][0]), e = Math.max(...[1, 2, 3].map(z => Math.abs(l[x][z] - l[i][z] - (l[j][z] - l[i][z]) * f))); if (e > pire) { pire = e; ou = x; } } if (pire > .006) { garde.add(ou); pile.push([i, ou], [ou, j]); } } const r5 = z => Math.round(z * 1e5) / 1e5; return [...garde].sort((x, y) => x - y).map(i => l[i].map(r5));
  }

  /* ---------- où le plan change ---------- */
  const TUILE = [64, 32], ATLAS = [16, 16];
  async function plans(m, S, a, b, o) {       // toutes les images défilent, en tout petit, rangées par planches de 256
    o = o || {}; const [tl, th] = TUILE, [ax, ay] = ATLAS, f = StudioFilm.flux(S), P = m.surface(tl * ax, th * ay), v = new Uint8Array(P.l * P.h * 4), r0 = S.rangDe(a), r1 = S.rangDe(b - .5 / S.ips), l = [], [bl, bh] = S.q & 1 ? [S.h, S.l] : [S.l, S.h]; let brut = null, n = 0, lus_ = [];
    const vide = async () => { if (!lus_.length) return; await StudioSujet.fini(m); m.lisDe(P, v); lus_.forEach((r, i) => { const x0 = i % ax * tl, y0 = Math.floor(i / ax) * th; l.push(Object.assign({ r }, vignette(v, (x, y) => ((y0 + y) * P.l + x0 + x) * 4, tl, th))); }); lus_ = []; };
    try {
      for (let r = r0; r <= r1; r++) {
        if (m.perdu || o.arret && o.arret()) return null; const y = await f.image(r, { avance: 8 }); if (!y) continue; if (brut) m.change(brut, y.f); else brut = m.image(y.f, bl, bh, { video: 1 }); const i = lus_.length, p = m.reduit(brut, tl * 2, th * 2); m.passe("su-tuile", P, { T: p, ou: [i % ax * tl, Math.floor(i / ax) * th], d: [tl, th] }, `uniform vec2 ou, d; void main(){ sort = vec4(texture(T, (gl_FragCoord.xy - ou) / d).rgb, 1.); }`, { dans: [i % ax * tl, Math.floor(i / ax) * th, tl, th] }); m.rends(p); lus_.push(r); n++; if (lus_.length === ax * ay) await vide(); if (o.avance && !(n % 12)) o.avance(n / (r1 - r0 + 1));
      } await vide();
    } finally { f.ferme(); if (brut) m.oublie(brut); m.oublie(P); }
    return tranche(l).map(i => S.quandDe(l[i].r));
  }
  function tranche(l) {               // une coupe : deux images qui se suivent et n'ont rien à voir, entre des images qui se ressemblent ; un éclair ou une lampe qui s'allume n'en est pas une
    const e = (i, j) => rupture(ecart(l[i], l[j])), n = l.length, D = l.map((_, i) => i ? e(i - 1, i) : 0), r = [];
    for (let i = 1; i < n; i++) {
      if (D[i] < 1) continue; const pres = []; let max = 0; for (let j = Math.max(1, i - 6); j <= Math.min(n - 1, i + 6); j++) if (j !== i) { pres.push(D[j]); if (Math.abs(j - i) < 3) max = Math.max(max, D[j]); } pres.sort((a, b) => a - b); if (D[i] < 2.5 * (pres[pres.length >> 1] || 0) || D[i] < max) continue;
      if (e(Math.max(0, i - 3), Math.min(n - 1, i + 2)) < .8 || r.length && i - r[r.length - 1] < 4) continue; r.push(i);
    } return r;
  }
  return { suis, trouve, etat, lis, cadre, place, enPoints, plans, tranche, vignette, ecart, autour, commun, PAS };
})();
