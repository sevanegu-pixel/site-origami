/* Origami Atelier : fabriquer une image animée GIF, ici même, sans rien d'autre. Un gif n'a que 256 couleurs : une seule palette sert à tout le film, choisie sur des images prises tout du long, pour que rien ne clignote ;
   et ce qui ne change pas d'une image à la suivante n'est pas récrit, ce qui l'allège beaucoup.
   gifPalette(n) → { voit(points rgba), fin() → la palette, n couleurs au plus (255 au plus), trois octets chacune }
   gifEncodeur({ largeur, hauteur, ips, palette, trame: "diffuse" (des points, pour les dégradés), "motif" (une trame régulière) ou "" (à plat), leger: l'écart qu'on laisse passer sans récrire un point (0 à 30), boucle: vrai pour tourner sans fin })
     → { image(points rgba), fin() → le fichier (Blob), n: les images données } */
"use strict";
const { gifPalette, gifEncodeur } = (() => {
  const PR = 3, PV = 6, PB = 1;         // l'œil voit mieux le vert que le rouge, et le rouge que le bleu
  function gifPalette(K) {
    K = Math.max(2, Math.min(255, K | 0)); const N = 32768, n = new Float64Array(N), R = new Float64Array(N), V = new Float64Array(N), B = new Float64Array(N);
    return {
      voit(d, pas) { const p = 4 * (pas || 1); for (let i = 0; i < d.length; i += p) { const k = d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3; n[k]++; R[k] += d[i]; V[k] += d[i + 1]; B[k] += d[i + 2]; } },
      fin() {
        const pts = []; for (let k = 0; k < N; k++) if (n[k]) pts.push([R[k] / n[k], V[k] / n[k], B[k] / n[k], Math.sqrt(n[k])]);      // la racine : une couleur rare (un costume rouge dans une salle noire) garde sa place
        if (!pts.length) pts.push([0, 0, 0, 1]); const P3 = [PR, PV, PB], mesure = b => { const s = [0, 0, 0], q = [0, 0, 0]; let w = 0, m = -1, axe = 0, note = 0; for (const p of b) { w += p[3]; for (let a = 0; a < 3; a++) { s[a] += p[a] * p[3]; q[a] += p[a] * p[a] * p[3]; } } for (let a = 0; a < 3; a++) { const e = (q[a] - s[a] * s[a] / w) * P3[a]; note += e; if (e > m) { m = e; axe = a; } } return { b, axe, w, s: s[axe], note: b.length > 1 ? note : -1 }; };
        const garde = K > 7 ? Math.max(1, Math.round(K / 10)) : 0; let l = [mesure(pts)]; while (l.length < K - garde && pts.length > K) {      // on coupe en deux la boîte dont les couleurs s'écartent le plus, là où les deux moitiés se ressemblent le moins : une couleur à part (un costume rouge) a vite sa boîte
          let i = -1, m = 1e-9; l.forEach((x, j) => { if (x.note > m) { m = x.note; i = j; } }); if (i < 0) break; const x = l[i], a = x.axe, b = x.b.sort((p, q) => p[a] - q[a]); let w = 0, s = 0, c = 1, mieux = -1; for (let j = 0; j < b.length - 1; j++) { w += b[j][3]; s += b[j][a] * b[j][3]; if (b[j + 1][a] === b[j][a]) continue; const e = s / w - (x.s - s) / (x.w - w), v = w * (x.w - w) * e * e; if (v > mieux) { mieux = v; c = j + 1; } } l.splice(i, 1, mesure(b.slice(0, c)), mesure(b.slice(c)));
        }
        let C = pts.length > K ? l.map(x => { let r = 0, v = 0, b = 0; for (const p of x.b) { r += p[0] * p[3]; v += p[1] * p[3]; b += p[2] * p[3]; } return [r / x.w, v / x.w, b / x.w]; }) : pts.map(p => p.slice(0, 3));      // assez de place pour toutes : chacune est gardée telle quelle
        if (garde && pts.length > K) {      // quelques places restent pour les couleurs les plus loin de toutes les autres : un petit détail vif ne se perd pas dans le reste
          const D = new Float64Array(pts.length).fill(1e18), vers = c => { for (let i = 0; i < pts.length; i++) { const p = pts[i], dr = p[0] - c[0], dv = p[1] - c[1], db = p[2] - c[2], d = PR * dr * dr + PV * dv * dv + PB * db * db; if (d < D[i]) D[i] = d; } }; C.forEach(vers);
          while (C.length < K) { let m = 0, q = -1; for (let i = 0; i < pts.length; i++) { const s = D[i] * pts[i][3]; if (s > m) { m = s; q = i; } } if (q < 0) break; const c = pts[q].slice(0, 3); C.push(c); vers(c); }
        }
        for (let tour = 0; tour < 4 && pts.length > K; tour++) {      // puis chaque couleur va au milieu de celles qu'elle remplace
          const S = C.map(() => [0, 0, 0, 0]); for (const p of pts) { let m = 1e18, j = 0; for (let k = 0; k < C.length; k++) { const c = C[k], dr = p[0] - c[0], dv = p[1] - c[1], db = p[2] - c[2], d = PR * dr * dr + PV * dv * dv + PB * db * db; if (d < m) { m = d; j = k; } } const s = S[j]; s[0] += p[0] * p[3]; s[1] += p[1] * p[3]; s[2] += p[2] * p[3]; s[3] += p[3]; }
          C = C.map((c, k) => S[k][3] ? [S[k][0] / S[k][3], S[k][1] / S[k][3], S[k][2] / S[k][3]] : c);
        }
        C.sort((a, b) => (a[0] * PR + a[1] * PV + a[2] * PB) - (b[0] * PR + b[1] * PV + b[2] * PB)); const P = new Uint8Array(C.length * 3); C.forEach((c, k) => { P[k * 3] = Math.round(c[0]); P[k * 3 + 1] = Math.round(c[1]); P[k * 3 + 2] = Math.round(c[2]); }); return P;
      },
    };
  }
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const table = new Uint32Array(1 << 20); let generation = 0;      // les suites déjà vues : (suite d'avant, point) → son numéro, avec le tour où il a été donné
  function ecrivain() { let b = new Uint8Array(1 << 18), n = 0; const place = k => { if (n + k > b.length) { const c = new Uint8Array(Math.max(b.length * 2, n + k)); c.set(b.subarray(0, n)); b = c; } }; return { u8(v) { place(1); b[n++] = v; }, u16(v) { place(2); b[n++] = v & 255; b[n++] = v >> 8 & 255; }, octets(a, k) { k = k == null ? a.length : k; place(k); b.set(k === a.length ? a : a.subarray(0, k), n); n += k; }, lis16: p => b[p] | b[p + 1] << 8, ecris16(p, v) { b[p] = v & 255; b[p + 1] = v >> 8 & 255; }, ou: () => n, fin: () => b.slice(0, n) }; }
  function serre(W, idx, L, x0, y0, w, h, min) {      // la compression du gif (LZW) : chaque suite de points déjà vue ne s'écrit plus que par son numéro
    const RAZ = 1 << min, FIN = RAZ + 1, bloc = new Uint8Array(255); let taille = min + 1, suivant = FIN + 1, acc = 0, nb = 0, nbl = 0; if (++generation >= 1 << 20) { table.fill(0); generation = 1; } let gen = generation;
    const octet = v => { bloc[nbl++] = v; if (nbl === 255) { W.u8(255); W.octets(bloc); nbl = 0; } }, code = c => { acc |= c << nb; nb += taille; while (nb >= 8) { octet(acc & 255); acc >>>= 8; nb -= 8; } };
    W.u8(min); code(RAZ); let pre = idx[y0 * L + x0];
    for (let y = 0; y < h; y++) {
      const l = (y0 + y) * L + x0; for (let x = y ? 0 : 1; x < w; x++) {
        const k = idx[l + x], cle = pre << 8 | k, v = table[cle]; if (v >>> 12 === gen) { pre = v & 4095; continue; } code(pre);
        if (suivant === 4096) { code(RAZ); taille = min + 1; suivant = FIN + 1; if (++generation >= 1 << 20) { table.fill(0); generation = 1; } gen = generation; } else { if (suivant >= 1 << taille) taille++; table[cle] = (gen << 12 | suivant++) >>> 0; }
        pre = k;
      }
    }
    code(pre); code(FIN); if (nb > 0) octet(acc & 255); if (nbl) { W.u8(nbl); W.octets(bloc, nbl); } W.u8(0);
  }
  function gifEncodeur(o) {
    const L = o.largeur, H = o.hauteur, pal = o.palette, K = pal.length / 3, bits = Math.max(2, Math.ceil(Math.log2(K + 1))), VIDE = K, trame = o.trame || "", seuil = o.leger == null ? 5 : o.leger, ips = o.ips || 10, W = ecrivain(), force = 255 / Math.cbrt(K) * .5;
    "GIF89a".split("").forEach(c => W.u8(c.charCodeAt(0))); W.u16(L); W.u16(H); W.u8(0x80 | 7 << 4 | bits - 1); W.u8(0); W.u8(0); const P = new Uint8Array(3 << bits); P.set(pal); W.octets(P);
    if (o.boucle !== false) { W.u8(0x21); W.u8(0xff); W.u8(11); "NETSCAPE2.0".split("").forEach(c => W.u8(c.charCodeAt(0))); W.u8(3); W.u8(1); W.u16(0); W.u8(0); }
    const cache = new Int32Array(262144).fill(-1), listes = [], dist = new Float64Array(K), RAYON = 2 * Math.sqrt((PR + PV + PB) * 4), proche = (r, v, b) => {      // la couleur de la palette la plus voisine ; on retient, par petite case de couleurs, celles qui peuvent l'être
      const k = r >> 2 << 12 | v >> 2 << 6 | b >> 2; let i = cache[k]; if (i >= 0) return i;
      if (i === -1) { const cr = (r & 252) + 2, cv = (v & 252) + 2, cb = (b & 252) + 2; let m = 1e18; for (let j = 0; j < K; j++) { const dr = cr - pal[j * 3], dv = cv - pal[j * 3 + 1], db = cb - pal[j * 3 + 2], d = dist[j] = Math.sqrt(PR * dr * dr + PV * dv * dv + PB * db * db); if (d < m) { m = d; i = j; } } const l = []; for (let j = 0; j < K; j++) if (dist[j] <= m + RAYON) l.push(j); if (l.length === 1) return cache[k] = i; listes.push(l); i = cache[k] = -1 - listes.length; }
      const l = listes[-2 - i]; let m = 1e18, q = 0; for (let n = 0; n < l.length; n++) { const j = l[n], dr = r - pal[j * 3], dv = v - pal[j * 3 + 1], db = b - pal[j * 3 + 2], d = PR * dr * dr + PV * dv * dv + PB * db * db; if (d < m) { m = d; q = j; } } return q;
    };
    const ref = new Uint8Array(L * H * 3), idx = new Uint8Array(L * H), vu = new Uint8Array(L * H), COURT = 4, E = trame === "diffuse" ? [new Float32Array((L + 2) * 3), new Float32Array((L + 2) * 3)] : null; let n = 0, delai = 0;
    return {
      image(d) {
        const premier = !n, fin = Math.round((n + 1) * 100 / ips), dt = Math.max(1, fin - Math.round(n * 100 / ips)); let x0 = L, y0 = H, x1 = -1, y1 = -1; n++; if (E) { E[0].fill(0); E[1].fill(0); }
        for (let y = 0; y < H; y++) {
          const sens = E && y & 1 ? -1 : 1, e0 = E && E[y & 1], e1 = E && E[y + 1 & 1]; if (E) e1.fill(0);
          for (let q = 0; q < L; q++) {
            const x = sens > 0 ? q : L - 1 - q, p = y * L + x, i4 = p * 4, i3 = p * 3; let r = d[i4], v = d[i4 + 1], b = d[i4 + 2];
            if (!premier && Math.abs(r - ref[i3]) <= seuil && Math.abs(v - ref[i3 + 1]) <= seuil && Math.abs(b - ref[i3 + 2]) <= seuil) { idx[p] = VIDE; continue; }      // comme à la dernière fois qu'on l'a écrit : on voit au travers
            ref[i3] = r; ref[i3 + 1] = v; ref[i3 + 2] = b; const j = (x + 1) * 3; if (E) { r += e0[j]; v += e0[j + 1]; b += e0[j + 2]; } else if (trame) { const t = (BAYER[(y & 7) << 3 | x & 7] / 64 - .5) * force; r += t; v += t; b += t; }
            const i = proche(r < 0 ? 0 : r > 255 ? 255 : r | 0, v < 0 ? 0 : v > 255 ? 255 : v | 0, b < 0 ? 0 : b > 255 ? 255 : b | 0);
            if (E) { const er = (r - pal[i * 3]) * .88, ev = (v - pal[i * 3 + 1]) * .88, eb = (b - pal[i * 3 + 2]) * .88, a = j + 3 * sens, c = j - 3 * sens; e0[a] += er * .4375; e0[a + 1] += ev * .4375; e0[a + 2] += eb * .4375; e1[c] += er * .1875; e1[c + 1] += ev * .1875; e1[c + 2] += eb * .1875; e1[j] += er * .3125; e1[j + 1] += ev * .3125; e1[j + 2] += eb * .3125; e1[a] += er * .0625; e1[a + 1] += ev * .0625; e1[a + 2] += eb * .0625; }      // l'écart va aux points voisins pas encore écrits
            if (!premier && i === vu[p]) { idx[p] = VIDE; continue; } idx[p] = vu[p] = i;      // la couleur déjà à l'écran : rien à récrire
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
        }
        if (x1 < 0) { if (delai) W.ecris16(delai, Math.min(65535, W.lis16(delai) + dt)); return; }      // rien n'a changé : l'image d'avant reste plus longtemps
        if (!premier) for (let y = y0; y <= y1; y++) { let debut = -1; for (let x = x0, p = y * L + x0; x <= x1 + 1; x++, p++) { if (x <= x1 && idx[p] === VIDE) { if (debut < 0) debut = p; } else if (debut >= 0) { if (p - debut < COURT) for (let k = debut; k < p; k++) idx[k] = vu[k]; debut = -1; } } }      // un trou de quelques points au milieu de ce qu'on récrit coûte plus qu'il ne rapporte : on le récrit aussi
        W.u8(0x21); W.u8(0xf9); W.u8(4); W.u8(1 << 2 | (premier ? 0 : 1)); delai = W.ou(); W.u16(dt); W.u8(premier ? 0 : VIDE); W.u8(0);
        W.u8(0x2c); W.u16(x0); W.u16(y0); W.u16(x1 - x0 + 1); W.u16(y1 - y0 + 1); W.u8(0); serre(W, idx, L, x0, y0, x1 - x0 + 1, y1 - y0 + 1, bits);
      },
      fin() { W.u8(0x3b); return new Blob([W.fin()], { type: "image/gif" }); }, get n() { return n; }, get poids() { return W.ou(); },
    };
  }
  return { gifPalette, gifEncodeur };
})();
