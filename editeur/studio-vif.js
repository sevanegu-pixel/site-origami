/* Origami Atelier : détourer dans une vidéo. On a montré quelqu'un une fois et l'appli l'a suivi (studio-suivi.js) : ici, sa forme se cherche sur chaque image, et studio-sujet.js s'en sert comme d'un sujet montré sur une photo. Tout se calcule dans cet ordinateur.
   Une forme, c'est 512 × 512 points de gris : serrée, elle pèse quelques milliers d'octets. On les garde donc toutes : ce qui a été cherché une fois ne se cherche plus, ni en lisant, ni en sortant le film.
   StudioVif.ouvre(m) → V, pour une séance :
     await V.pose(img, { c: le morceau, S: sa source, r: le rang de l'image }, tient) → vrai quand img.vif est à jour ; tient() : l'image est-elle encore celle-là ?
       img.vif = { cle, l: [{ s: la forme (rouge), r: [x, y, l, h] où elle tombe, en points de l'image }], b: la boîte du sujet, en parts de l'image } ; l: [] quand il n'est pas là, l: rien quand on n'en sait rien (un autre plan)
     V.prevois([{ c, S, rangs }]) : ce que le film demandera ; V.avance() : chercher tout cela d'avance, quand rien ne presse (V.libre() le dit) ; V.etat() → { faits, tout, reste (en secondes, ou rien) } ; V.surAvance(état) est appelé à chaque pas
     V.ferme() */
"use strict";
const StudioVif = (() => {
  const VU = 128, LOURD = 9e7, borne = (v, a, b) => Math.max(a, Math.min(b, v)), r4 = x => Math.round(x * 1e4) / 1e4, attends = ms => new Promise(f => setTimeout(f, ms));

  /* ---------- une forme, serrée : 0 et 255 se comptent, le reste s'écrit ---------- */
  function serre(v) {
    let r = new Uint8Array(32768), n = 0; const met = x => { if (n === r.length) { const p = new Uint8Array(n * 2); p.set(r); r = p; } r[n++] = x; };
    for (let i = 0; i < v.length;) { const x = v[i]; met(x); if (x && x !== 255) { i++; continue; } let j = i + 1; while (j < v.length && v[j] === x) j++; let k = j - i; while (k > 127) { met(k & 127 | 128); k >>= 7; } met(k); i = j; } return r.slice(0, n);
  }
  function desserre(r, v) { let i = 0, n = 0; while (i < r.length) { const x = r[i++]; if (x && x !== 255) { v[n++] = x; continue; } let k = 0, d = 0, o; do { o = r[i++]; k |= (o & 127) << d; d += 7; } while (o & 128); v.fill(x, n, n + k); n += k; } return v; }

  /* ---------- où est-il, à cet instant ? ---------- */
  const mele = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function places(c, t, asp) {        // pour chaque personne suivie : p où montrer, q le morceau d'image à regarder, b où l'attendre ; rien : on ne sait pas
    const l = (c.su || []).filter(s => s.l && !s.off); if (!l.length) return null; const r = []; let dehors = 0;
    for (const [n_, s] of l.entries()) {
      const e = StudioSuivi.etat(s, t), k = StudioSuivi.lis(s); if (!e) { const d = t < k[0].t ? 0 : t > k[k.length - 1].t ? 1 : -1; if (d >= 0 && s.f[d] !== "perdu") dehors++; continue; }
      let i = 0; while (i < k.length - 1 && Math.abs(k[i + 1].t - t) <= Math.abs(k[i].t - t)) i++; const n = k[i], v = k[t >= n.t ? Math.min(k.length - 1, i + 1) : Math.max(0, i - 1)], va = x => x.c.map((z, j) => borne(z + e.g[j] - x.g[j], .002, .998)), pr = Math.abs(v.t - t) < .3 ? v : n;      // le creux de sa silhouette, tel qu'on l'a vu juste avant ou juste après, déplacé comme elle
      r.push({ n: n_, g: e.g, p: va(n), p2: pr === n ? null : va(pr), b: e.b, q: StudioSuivi.autour([Math.min(e.b[0], n.b[0], pr.b[0]), Math.min(e.b[1], n.b[1], pr.b[1]), Math.max(e.b[2], n.b[2], pr.b[2]), Math.max(e.b[3], n.b[3], pr.b[3])], asp, 1.42) });
    }
    return r.length || !dehors ? r : null;
  }
  function boite(c, t) {              // la boîte du sujet, calmée sur une petite seconde : ce qui s'appuie dessus (une ombre au sol, une place, une taille) ne tremble pas
    const l = []; for (const s of c.su || []) { if (!s.l || s.off) continue; let k = 0, b = [0, 0, 0, 0]; for (let d = -4; d <= 4; d++) { const e = StudioSuivi.etat(s, t + d * .09), w = e ? 1 - Math.abs(d) / 5 : 0; if (e) { k += w; b = b.map((x, i) => x + e.b[i] * w); } } if (k) l.push(b.map(x => x / k)); } return l.length ? [Math.min(...l.map(b => b[0])), Math.min(...l.map(b => b[1])), Math.max(...l.map(b => b[2])), Math.max(...l.map(b => b[3]))] : null;
  }

  function ouvre(m) {
    const numeros = new WeakMap(), formes = new Map(), route = new Map(), chezElle = new Map(); let numero = 0, poids = 0, octets = null, clair = null, liste = [], marche = false, fini = false, ms = 0, tour = 0;
    const num = S => { let n = numeros.get(S); if (!n) numeros.set(S, n = ++numero); return n; }, cleDe = (S, r, e) => [num(S), r, ...e.p.map(r4), ...e.q.map(r4)].join();
    const range = (k, f) => { const v = formes.get(k); if (v) { poids -= v.v.length; formes.delete(k); } formes.set(k, f); poids += f.v.length; for (const [c, x] of formes) { if (poids < LOURD || c === k) break; formes.delete(c); poids -= x.v.length; } return f; };
    const sait = k => { const f = formes.get(k); if (f) { formes.delete(k); formes.set(k, f); } return f; };      // ce qui vient de servir s'oublie en dernier

    async function regarde(N, img, q, p, tient) {      // un regard du réseau : la forme, sans ses miettes
      if (!tient()) return null; const A = N.cherche(img, [q[0] * img.l, q[1] * img.h, q[2] * img.l, q[3] * img.h], [p]); await StudioSujet.fini(m); if (m.perdu) return null; const n = A.l * A.h; if (!octets || octets.length !== n * 4) octets = new Uint8Array(n * 4); m.lisDe(A, octets); const L = A.l, H = A.h; m.oublie(A);
      const v = new Uint8Array(n), k = L / VU, d = new Uint8Array(VU * VU * 4); for (let i = 0; i < n; i++) { const x = octets[i * 4]; v[i] = x < 5 ? 0 : x > 250 ? 255 : x; }
      for (let y = 0; y < VU; y++) for (let x = 0; x < VU; x++) { let s = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) s += v[(y * k + b * k / 4 | 0) * L + (x * k + a * k / 4 | 0)]; d[(y * VU + x) * 4] = s >> 4; }
      const K = StudioSujet.seul(d, 0, [(p[0] - q[0]) / q[2], (p[1] - q[1]) / q[3]]); if (K) { for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) if (!K[((y / k | 0) * VU + (x / k | 0)) * 4]) v[y * L + x] = 0; for (let i = 0; i < VU * VU; i++) if (!K[i * 4]) d[i * 4] = 0; }
      const b = StudioSujet.boite(d, 0); const bord = [0, 0, 0, 0], F_ = (x, y) => v[y * L + x] > 127 ? 1 : 0; for (let i = 0; i < L; i++) { bord[0] += F_(0, i * H / L | 0); bord[1] += F_(i, 0); bord[2] += F_(L - 1, i * H / L | 0); bord[3] += F_(i, H - 1); } return { v: serre(v), L, H, r: q, bord: bord.map(x => x > L * .012), b: b && [q[0] + b[0] * q[2], q[1] + b[1] * q[3], q[0] + b[2] * q[2], q[1] + b[3] * q[3]] };
    }
    function forme(S, r, e, img, tient) {      // celle de cette personne, sur cette image ; une seule fois, même demandée de deux côtés
      const k = cleDe(S, r, e), f = sait(k); if (f) return f; if (route.has(k)) return route.get(k);
      const plusLarge = (q, s) => { const a = q[0] - (s[0] && q[0] > 0 ? q[2] * .4 : 0), b = q[1] - (s[1] && q[1] > 0 ? q[3] * .4 : 0), c = q[0] + q[2] + (s[2] ? q[2] * .4 : 0), d = q[1] + q[3] + (s[3] ? q[3] * .4 : 0), x = Math.max(0, a), y = Math.max(0, b); return [x, y, Math.min(1, c) - x, Math.min(1, d) - y]; };
      const p = (async () => { const N = await StudioSujet.reseau(m), t0 = performance.now(); let x = await regarde(N, img, e.q, e.p, tient), qui = e.p; if (!x) return null; const note = y => y && y.b ? StudioSuivi.commun(y.b, e.b) : 0; if (note(x) < .45) for (const z of [e.p2, [(e.b[0] + e.b[2]) / 2, (e.b[1] + e.b[3]) / 2]]) { if (!z || note(x) > .6) continue; const y = await regarde(N, img, e.q, z, tient); if (!y) return null; if (note(y) > note(x)) { x = y; qui = z; } }      // pas là où on l'attendait : on le montre un peu autrement
        for (let n = 0; n < 2; n++) { const q = x.r, s = x.bord.map((o, i) => o && (i === 0 ? q[0] > .001 : i === 1 ? q[1] > .001 : i === 2 ? q[0] + q[2] < .999 : q[1] + q[3] < .999)); if (!s.some(Boolean)) break; const y = await regarde(N, img, plusLarge(q, s), qui, tient); if (!y) return null; if (note(y) < note(x) * .6) break; x = y; }      // un bras tendu sort du morceau regardé : on regarde plus large
        const d = performance.now() - t0; ms = ms ? ms * .9 + d * .1 : d; return range(k, x); })();
      route.set(k, p); p.then(() => route.delete(k), () => route.delete(k)); return p;
    }
    function carte(k, f) {            // une forme, chez la carte graphique ; les vingt dernières y restent
      const g = m.g; let x = chezElle.get(k); if (x) { chezElle.delete(k); chezElle.set(k, x); return x; } if (!clair || clair.length !== f.L * f.H) clair = new Uint8Array(f.L * f.H); desserre(f.v, clair); if (chezElle.size >= 20) { const [q, y] = chezElle.entries().next().value; chezElle.delete(q); g.deleteTexture(y.t); }
      x = { t: g.createTexture(), l: f.L, h: f.H }; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, x.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, f.L, f.H, 0, g.RED, g.UNSIGNED_BYTE, clair); g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
      for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); chezElle.set(k, x); return x;
    }
    /* d'une image à l'autre, le réseau peut perdre une jambe, ou prendre une chaise : ce que les images d'avant et d'après ont toutes deux, celle-ci l'a aussi ; ce qu'aucune des deux n'a près de là s'en va */
    const CALME = `uniform sampler2D A1, A2, A3, B1, B2, B3; uniform vec4 r, ra[3], rb[3]; uniform int na, nb;
      vec2 un(sampler2D S, vec4 q){ vec2 p = (r.xy + uv * r.zw - q.xy) / q.zw; if (any(lessThan(p, vec2(0.))) || any(greaterThan(p, vec2(1.)))) return vec2(0., 1.); float v = texture(S, p).r; return vec2(smoothstep(.84, .98, v), smoothstep(.015, .12, v)); }
      void main(){ float v = texture(T, uv).r; vec2 a = vec2(0.), b = vec2(0.), c; float ha = 0., hb = 0.; c = un(A1, ra[0]); a = c; ha = c.y; c = un(B1, rb[0]); b = c; hb = c.y;
        if (na > 1) a.x = max(a.x, un(A2, ra[1]).x); if (na > 2) a.x = max(a.x, un(A3, ra[2]).x); if (nb > 1) b.x = max(b.x, un(B2, rb[1]).x); if (nb > 2) b.x = max(b.x, un(B3, rb[2]).x);
        v = max(v, min(a.x, b.x)); v = min(v, max(ha, hb)); sort = vec4(vec3(v), 1.); }`;
    function voisins(e, j, sens, n) { // les formes déjà trouvées juste avant, ou juste après, pour la même personne
      const R = [], pas = Math.max(1, Math.round(e.S.ips / 25)); for (let d = 1; d <= n + 1 && R.length < n; d++) { const r = e.r + sens * d * pas; if (r < e.S.premier || r > e.S.dernier) break; const t = e.S.quandDe(r) + 1e-4, l = places(e.c, t, e.S.l / e.S.h), x = l && l.find(y => y.n === j.n); if (!x) break; const k = cleDe(e.S, r, x), f = formes.get(k); if (f) R.push({ k, f, g: x.g }); } return R;
    }
    function versCarte(img, i, k, f, e, j) {      // la forme finie ; chaque image garde les siennes
      if (!img.vifs) { img.vifs = []; (img.suite || (img.suite = [])).push(() => { img.vifs.forEach(x => m.oublie(x.s)); img.vifs = img.vif = null; }); } const cal = ((e.c.r || {}).suj || {}).cal, n = cal == null ? 2 : Math.round(cal / 100 * 3 + .33), A = n ? voisins(e, j, -1, n) : [], B = n ? voisins(e, j, 1, n) : [], deux = A.length && B.length, sig = k + (deux ? "|" + A.concat(B).map(x => x.k).join(";") : "");
      let x = img.vifs[i]; if (x && x.sig === sig) return x; if (!x || x.s.l !== f.L || x.s.h !== f.H) { if (x) m.oublie(x.s); x = img.vifs[i] = { s: m.surface(f.L, f.H), sig: "" }; } if (!deux) m.passe("copie", x.s, { T: carte(k, f) });
      else {
        const u = { T: carte(k, f), r: f.r, na: A.length, nb: B.length }, jette = [], R = (l, nom) => { const q = new Float32Array(12); l.forEach((y, z) => { const p = m.reduit(carte(y.k, y.f), f.L / 4, f.H / 4), w = m.flou(p, f.L / 4 * .018); m.rends(p); jette.push(w); u[nom + (z + 1)] = w; q.set([y.f.r[0] + j.g[0] - y.g[0], y.f.r[1] + j.g[1] - y.g[1], y.f.r[2], y.f.r[3]], z * 4); }); return q; };
        u.ra = R(A, "A"); u.rb = R(B, "B"); m.passe("vf-calme", x.s, u, CALME); jette.forEach(m.rends);
      } x.sig = sig; return x;
    }
    const V = {
      libre: () => true, surAvance: null, places,
      async pose(img, e, tient) {
        tient = tient || (() => !!img.t); const t = e.S.quandDe(e.r) + 1e-4, l = places(e.c, t, img.l / img.h); if (!l) { img.vif = { cle: "", l: null, b: null }; return true; } const r = []; for (const q of l) { let x = null; for (let n = 0; n < 3 && !x; n++) { x = forme(e.S, e.r, q, img, tient); if (x && x.then) x = await x; if (!tient() || m.perdu) return false; } if (!x) return false; r.push([cleDe(e.S, e.r, q), x, q]); }
        const F = r.map(([k, x, q], i) => versCarte(img, i, k, x, e, q)); img.vif = { cle: F.map(x => x.sig).join("/") || "vide", b: boite(e.c, t), l: r.map(([, x], i) => ({ s: F[i].s, r: [x.r[0] * img.l, x.r[1] * img.h, x.r[2] * img.l, x.r[3] * img.h], b: x.b })) }; return true;
      },
      manque(c, S, r) { const l = places(c, S.quandDe(r) + 1e-4, S.l / S.h); return !!l && l.some(e => !formes.has(cleDe(S, r, e))); },
      prevois(l) { liste = l.map(j => Object.assign({}, j, { reste: j.rangs.filter(r => V.manque(j.c, j.S, r)) })); tour++; if (V.surAvance) V.surAvance(V.etat()); V.avance(); },
      etat() { const tout = liste.reduce((a, j) => a + j.rangs.length, 0), reste = liste.reduce((a, j) => a + j.reste.length, 0); return { tout, faits: tout - reste, reste: ms ? reste * (ms + 12) / 1e3 : null }; },
      async avance() {                // tout chercher d'avance, morceau après morceau, sans gêner celui qui travaille
        if (marche || fini) return; marche = true; let L = null, n = 0;
        try {
          while (!fini && !m.perdu) {
            const moi = tour, j = liste.find(x => x.reste.length); if (!j) break; if (!V.libre()) { await attends(160); continue; }
            const r = j.reste[0]; if (!V.manque(j.c, j.S, r)) { j.reste.shift(); if (!(++n % 200)) await attends(0); continue; } if (!L || L.S !== j.S) { if (L) L.ferme(); L = lecteur(j.S); }
            const img = await L.lis(r); if (fini) break; if (!img) { if (moi === tour) j.reste.shift(); continue; } for (const e of places(j.c, j.S.quandDe(r) + 1e-4, img.l / img.h) || []) await forme(j.S, r, e, img, () => !!img.t && !fini); if (moi === tour) j.reste.shift(); if (V.surAvance) V.surAvance(V.etat()); await attends(0);
          }
        } catch (e) { if (!fini && !m.perdu) console.warn("détourer d'avance", e); liste = []; } finally { if (L) L.ferme(); marche = false; if (V.surAvance && !fini) V.surAvance(V.etat()); }
      },
      oublie(S) { liste = liste.filter(j => j.S !== S); }, ferme() { fini = true; liste = []; formes.clear(); poids = 0; chezElle.forEach(x => m.g.deleteTexture(x.t)); chezElle.clear(); }, pese: () => [formes.size, poids, ms],
    };
    function lecteur(S) {             // ses propres images : celles que l'on regarde ne bougent pas
      const f = StudioFilm.flux(S), [l, h] = S.q & 1 ? [S.h, S.l] : [S.l, S.h]; let brut = null, droit = null;
      return { S, async lis(r) { let y = null; for (let i = 0; i < 4 && !y; i++) y = await f.image(r, { avance: 3 }); if (!y || m.perdu) return null; if (brut) m.change(brut, y.f); else brut = m.image(y.f, l, h, { video: 1 }); if (!S.q) return brut; const k = Math.min(1, m.max / Math.max(l, h)); if (!droit) droit = m.surface(Math.round(S.l * k), Math.round(S.h * k)); m.passe("droit", droit, { T: brut, q: S.q }, StudioFilm.DROIT); return droit; }, ferme() { f.ferme(); m.oublie(brut); m.oublie(droit); } };
    }
    return V;
  }
  return { ouvre, places, boite, serre, desserre };
})();
