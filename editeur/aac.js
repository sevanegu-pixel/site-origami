/* Le son en aac, écrit par le logiciel lui-même (profil LC, norme ISO/IEC 14496-3) : tous les navigateurs savent le lire, aucun n'est sûr de savoir l'écrire.
   aacEncodeur({ taux: 48000 ou 44100, voies: 1 ou 2, debit }) → { ajoute([gauche, droite]), fin() → { fiche, paquets, debut, taux, voies, debit } }, ce que mp4PisteSon (mp4.js) attend.
   Chaque paquet porte 1024 instants ; les deux premiers ne servent qu'à lancer le décodeur (debut : 2112 instants à sauter, comme les encodeurs d'Apple : ses lecteurs les sautent sans regarder la fiche).
   Le chemin d'un paquet : 2048 instants passent en fréquences (MDCT, ou huit petites quand un son éclate, pour que le bruit ne le précède pas) ; un modèle de l'oreille dit quel bruit chaque bande peut porter
   sans qu'on l'entende ; gauche et droite deviennent « milieu et côtés » là où c'est plus court ; les bandes sont arrondies à la finesse permise, puis rangées avec les douze codes de la norme. */
const aacEncodeur = (() => {
  /* ---------- les douze codes de la norme : combien de mots par longueur, puis les valeurs dans l'ordre ---------- */
  const LIVRES = "0100000008000o000o080g0000000000000000 141v0d131d1511170v1m0m121a0y162410040s1s1c0g181y0w1g1e0a1w0c1u0e0u210j1p1f1b0z0x1j1t190p0f070t1n1l0l010r1h1x250n270509231r0b030h1z1o0k0o1k2808200600221q0q0i021i26|00000101070o0f0j0e00000000000000000000 141v0d1511130v171d0y0m1a161c120c1m1s04101y1w0w0g1e0s0e0u0a241g181u1b1t0j0x1p231z0p0t270f010b1j211n0l070h05030r1x1r191h0n091f1l0z251o0k1k000o0q28061q0i08201i022226|01000004020603050f0f080903030502000000 000r01090310040c0a0u0d0s13140v111i02051r1c070g190e1u060l0f0i0b1l1d0m16171a0x0y0j1v151s0w080h231f0t1j0p201g121m18240o0n0z211x260q271y1e1h0k1o1b1p1w1t28251z1n1k221q|0000000a0600090l080e0b0200000000000000 140d11130v0r1000040u0s0c010a03091v171d151u1s1c1m0g0e160m0w1a120y1r1l191j0b0l050f0j0t070x1i020i061g241y181e1w1f231x0p0h210n1p0z271b1n1t1h1z250o20081o0k1k280q26221q|010000040400040c0c0c0i0a04000000000000 140v1d15131c0w0u1e0m161m120l1n0t1f0n1l0x1b0d1v11170c1g1w0s0e1u1a0y0o1o0k1k0b1t0p1j1x1p0f0j100425240318230r1h0z05191s0a0g0q02261i1q1y060i221r01071z0h27210920082800|00000009000g0d080n08040000000000000000 141d13150v1e0w1c0u1l1n0n0l0m0x1m1b1f120t161k0o0k1o0e1w1u0y0c1g1a0s1v0d11171x0b0p1p1t1j0j0f1y1s0a0g190r2505031h230z1006021q0i0426220q241i18090h1r211z27070128080020|010002010004050a0e0f080400000000000000 000801090h0a0g020p0b0i0o030j0q0c0x0d150r0k040w0y0l16051d140e0z0t0s170m1e0f0u061c101l111m181f0n1n1g19120v1k071h1a1o131b1p1q1i1j1r|00000105070a0e0f0804000000000000000000 090h080a010i000g020p0b0q0j0r0x0c0y0k0o030z0s16150l0d170t101804110w0m1e1d0e0u1f19141g05121l1m0n1h1n0f1a0v1i1o1c13061p1q1j1b1k071r|01000201000403080b0k0v120w0e0400000000 000d010e0r0f0q02140s0g13030t150h1h0u0i1i16041g1u0v0j171v271j050w1t0k180l2x1k1w282k062y0y190x1l3a0m2l261x292z073b1b1m1a083n2a0z1y2w2j2m3o3c300n2n2b1z1o1n1c402139313p1009413d2c4d1p320o3e3q202o110p4e421d222d33430a2p4f3m3r1q2e123f3g1r3z2f1e23342r4h1f442q4g453s1s2s240b4i2g4c3t252t3h0c46353i3u2u4j2h37472v2i363v383j3k3l3x4l3w484k494m4n3y4a4b4o|00000003080e0h0p0v150m0800000000000000 0e0f0r0s0d010g15140t160q020u1i0h1h001j1713031k0v1v0i1u1w181x1l280w291g27040j191y2a1m2b2l1a0x1z2y2m1t2k052x0k2z2n1n0y2c2o0l1b301o2031212p2d3b262e3c1c3a0z06323d1p3o0m2q333e2r3p223q103n1d3f2f2w1q2j412s423s0n403g07343r1e2335440843112t2g3t1r0o4e3h4f45244g464h1f2h393u3m4d091s3i4i12363j0p474j2u252i3v374k0a2v3z3w48490b4a3k3x4c384l3y3l4b4n0c4m4o|0000000206070g1n1j2n170600000000000000 000i800h010z0j100k1g1h0y11021i1x0l1y121z1j1f032e2f13200m2g1k2h212w142v2x1l0n2c1v7p7n7o2y7q1w22041e2i2t7r7m7s153d1m2z2j3a7u3e3c7t3r0x0o237v3f7w487l304p162k567x3v3u1n2d7y5n3g24313h053w7z640p3t722l6l1o3x3i173y4b4c7j25322u4d2m3z3j0q4t064s4a4e26184f1p334u404v4g5a0r3b4w3k1q2n4r2759673468197k2o5c5b4h3l410g29071s5d66695r1b6a42354y4x6o5s0s28581r0u5q3m1t2p2q6q2a5e6p5t6b5u3s5f1a4i6r375075434j6s4z2r5g6n1c360t6d086c3n5v3o765p381d78770v4k2b6t456e442s1u515h5w797a46743p49094m4l5x6u536v5y393q4n7b5i5l0w52546g6f5k5j476x6h617c6w4q5z4o0a605762556i0d6y7d7e5m6z650b6j7f7g636m706k5o710e0c7h730f7i|0100010302040305040606060508040703071a 1o1n1p1m1q1l1r1k1s1j1t1u1i1v1h1w1g1x1f1y1e1d1z201c211b221a24232526191718271615281429132a122b110z2d0x100y2c0w2f2h0u0v2e0t0q0r0s0o2g0p0m0n2i0l0j030102002q2r2s2t2u392p2j2k2l2m2n2o2w333435363738322x2y2z30313a0608090a052v3c3b04070f0g0i0k0h0b0c0e0d".split("|").map(t => {
    const [a, b] = t.split(" ").map(x => x.match(/../g).map(y => parseInt(y, 36))), long = new Uint8Array(b.length), mot = new Uint32Array(b.length); let c = 0, avant = 0, k = 0;
    a.forEach((n, i) => { for (let j = 0; j < n; j++, k++) { if (k) c = (c + 1) << (i + 1 - avant); avant = i + 1; long[b[k]] = i + 1; mot[b[k]] = c; } }); return { long, mot };
  }), ECHELLES = LIVRES[11];
  /* ce qu'un mot coûte en tout : dans les livres sans signe, le signe de chaque valeur s'écrit après lui */
  const COUT = LIVRES.slice(0, 11).map(({ long }, i) => { const c = Uint8Array.from(long), b = [0, 0, 3, 3, 0, 0, 8, 8, 13, 13, 17][i]; if (b) for (let k = 0; k < c.length; k++) for (let v = k; v; v = Math.floor(v / b)) if (v % b) c[k]++; return c; });
  const LONGUES = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 88, 96, 108, 120, 132, 144, 160, 176, 196, 216, 240, 264, 292, 320, 352, 384, 416, 448, 480, 512, 544, 576, 608, 640, 672, 704, 736, 768, 800, 832, 864, 896, 928, 1024], COURTES = [0, 4, 8, 12, 16, 20, 28, 36, 44, 56, 68, 80, 96, 112, 128];
  const P43 = Float64Array.from({ length: 8193 }, (_, n) => n * Math.cbrt(n));
  /* ---------- les fréquences ---------- */
  function mdct(N) {                  // N instants → N / 2 fréquences, à l'échelle de la norme (sons de 16 bits)
    const M = N >> 2, H = N >> 1, re = new Float64Array(M), im = new Float64Array(M), tc = new Float64Array(M), ts = new Float64Array(M), rot = new Float64Array(N), rang = new Uint16Array(M), wc = new Float64Array(M >> 1), ws = new Float64Array(M >> 1), g = 65536; let b = 0; while (1 << b < M) b++;
    for (let i = 0; i < M; i++) { const a = -2 * Math.PI * (i + 1 / 8) / N; tc[i] = Math.cos(a); ts[i] = Math.sin(a); let r = 0; for (let j = 0; j < b; j++) if (i >> j & 1) r |= 1 << b - 1 - j; rang[i] = r; } for (let i = 0; i < M >> 1; i++) { wc[i] = Math.cos(2 * Math.PI * i / M); ws[i] = -Math.sin(2 * Math.PI * i / M); }
    return (x, X, d) => {             // x : N instants déjà fenêtrés ; X : où écrire, à partir de d
      for (let i = 0; i < M; i++) rot[i] = -x[i + 3 * M]; for (let i = M; i < N; i++) rot[i] = x[i - M];
      for (let i = 0; i < M; i++) { const a = rot[2 * i] - rot[N - 1 - 2 * i], c = rot[H - 1 - 2 * i] - rot[H + 2 * i], k = rang[i]; re[k] = a * tc[i] - c * ts[i]; im[k] = a * ts[i] + c * tc[i]; }
      for (let t = 2; t <= M; t <<= 1) { const h = t >> 1, p = M / t; for (let u0 = 0; u0 < M; u0 += t) for (let j = 0, w = 0; j < h; j++, w += p) { const u = u0 + j, v = u + h, xr = re[v] * wc[w] - im[v] * ws[w], xi = re[v] * ws[w] + im[v] * wc[w]; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; } }
      for (let k = 0; k < M; k++) { X[d + 2 * k] = g * (re[k] * tc[k] - im[k] * ts[k]); X[d + H - 1 - 2 * k] = -g * (re[k] * ts[k] + im[k] * tc[k]); }
    };
  }
  const sinus = n => Float64Array.from({ length: n }, (_, i) => Math.sin(Math.PI / (2 * n) * (i + .5)));       // la montée d'une fenêtre
  const MLONG = mdct(2048), MCOURT = mdct(256), SL = sinus(1024), SC = sinus(128), F = new Float64Array(2048), Fc = new Float64Array(256), LONG = 0, DEBUT = 1, COURT = 2, FIN = 3, DEBUT_ = 2112;
  function frequences(x, d, sorte, X) {          // x, à partir de d : 2048 instants ; X : 1024 fréquences, ou huit fois 128
    if (sorte === COURT) { for (let w = 0; w < 8; w++) { const o = d + 448 + 128 * w; for (let i = 0; i < 128; i++) { Fc[i] = x[o + i] * SC[i]; Fc[255 - i] = x[o + 255 - i] * SC[i]; } MCOURT(Fc, X, 128 * w); } return; }
    if (sorte === FIN) for (let i = 0; i < 1024; i++) F[i] = i < 448 ? 0 : i < 576 ? x[d + i] * SC[i - 448] : x[d + i]; else for (let i = 0; i < 1024; i++) F[i] = x[d + i] * SL[i];
    if (sorte === DEBUT) for (let i = 0; i < 1024; i++) F[2047 - i] = i < 448 ? 0 : i < 576 ? x[d + 2047 - i] * SC[i - 448] : x[d + 2047 - i]; else for (let i = 0; i < 1024; i++) F[2047 - i] = x[d + 2047 - i] * SL[i];
    MLONG(F, X, 0);
  }
  /* ---------- l'oreille ---------- */
  const bark = f => 13 * Math.atan(.00076 * f) + 3.5 * Math.atan((f / 7500) ** 2), silence = f => { const k = Math.max(f, 50) / 1000; return 3.64 * k ** -.8 - 6.5 * Math.exp(-.6 * (k - 3.3) ** 2) + .001 * k ** 4; };
  function bandes(T, lignes, taux, limite) {     // pour chaque bande : ce qu'elle reçoit du masque de ses voisines, et le bruit qu'on n'entend pas même dans le silence
    const hz = taux / 2 / lignes, n = T.length - 1, monte = new Float64Array(n), descend = new Float64Array(n), seuil = new Float64Array(n), b = T.slice(0, n).map((a, i) => (bark(a * hz) + bark(T[i + 1] * hz)) / 2); let garde = 0;
    for (let i = 0; i < n; i++) { if (i) monte[i] = 10 ** (-1.5 * (b[i] - b[i - 1])); if (i < n - 1) descend[i] = 10 ** (-3 * (b[i + 1] - b[i])); let s = 1e9; for (let k = T[i]; k <= T[i + 1]; k++) s = Math.min(s, silence(k * hz)); seuil[i] = 1.126e15 * (lignes / 1024) ** 2 * 10 ** ((Math.min(s, 70) - 100) / 10); if (T[i] * hz < limite) garde = i + 1; }
    return { T, n: garde, monte, descend, seuil };
  }
  const C2 = Math.log2(2.5), C3 = 1 - C2 / 3;
  /* ---------- les bits ---------- */
  function ecrivain() {
    let t = new Uint8Array(4096), n = 0, acc = 0, k = 0;
    const b = (v, l) => { if (l > 16) { b(v >>> 16, l - 16); v &= 65535; l = 16; } acc = acc << l | v; k += l; while (k >= 8) { t[n++] = acc >>> k - 8 & 255; k -= 8; } acc &= (1 << k) - 1; };
    return { b, fin() { if (k) b(0, 8 - k); const r = t.slice(0, n); n = 0; return r; } };
  }
  /* ---------- une voie d'un paquet ---------- */
  function neuve(B, groupes) {       // ses bandes, à la suite : dans les courtes, celles d'un groupe de fenêtres sont rangées ensemble, comme la norme les écrit
    const par = B.n, nb = par * groupes.length, v = { X: new Float64Array(1024), X34: new Float64Array(1024), q: new Int32Array(1024), par, nb, G: groupes.length, de: new Uint16Array(nb), a: new Uint16Array(nb), max: new Int32Array(nb), pas: new Int32Array(nb), livre: new Uint8Array(nb), gain: 0 }; for (const k of ["en", "thr", "ff", "pic", "nl", "r4"]) v[k] = new Float64Array(nb);
    let d = 0; groupes.forEach((g, j) => { for (let i = 0; i < par; i++) { const l = (B.T[i + 1] - B.T[i]) * g; v.de[j * par + i] = d; v.a[j * par + i] = d += l; } }); return v;
  }
  function mesure(v, i) { const { X, X34 } = v; let e = 0, f = 0, p = 0; for (let k = v.de[i], z = v.a[i]; k < z; k++) { const a = Math.abs(X[k]), r = Math.sqrt(a); e += a * a; f += r; if (a > p) p = a; X34[k] = Math.sqrt(a * r); } v.en[i] = e; v.ff[i] = f; v.pic[i] = p; }
  function arrondit(v, i) {          // la bande i à la finesse v.pas[i] → le bruit que ça fait
    const { X, X34, q } = v, z = v.a[i], g = 2 ** (-3 / 16 * v.pas[i]), h = 2 ** (v.pas[i] / 4); let d = 0, m = 0; for (let k = v.de[i]; k < z; k++) { const n = X34[k] * g + .4054 | 0, e = Math.abs(X[k]) - P43[n] * h; if (n > m) m = n; d += e * e; q[k] = X[k] < 0 ? -n : n; } v.max[i] = m; return d;
  }
  function quantifie(v, thr) {       // chaque bande à la finesse que son bruit permis demande
    const serre = () => { let s = null; const vois = i => { if (!v.max[i]) return; if (s != null && v.pas[i] > s + 60) { v.pas[i] = s + 60; arrondit(v, i); } s = v.pas[i]; }; for (let i = v.nb - 1; i >= 0; i--) vois(i); s = null; for (let i = 0; i < v.nb; i++) vois(i); };
    for (let i = 0; i < v.nb; i++) {
      const T = thr[i]; if (v.en[i] <= T) { v.max[i] = 0; v.q.fill(0, v.de[i], v.a[i]); continue; }
      const bas = Math.ceil(4 * Math.log2(v.pic[i] / 165000)); let p = v.pas[i] = Math.max(bas, Math.floor(8 / 3 * Math.log2(6.75 * T / v.ff[i]))), d = arrondit(v, i);
      if (d > 1.2 * T) for (let k = 0; k < 5 && d > 1.1 * T && p > bas; k++) { v.pas[i] = --p; d = arrondit(v, i); }
      else if (d < .8 * T) for (let k = 0; k < 5; k++) { v.pas[i] = p + 1; d = arrondit(v, i); if (d > T) { v.pas[i] = p; arrondit(v, i); break; } p++; if (d > .8 * T) break; }
    }
    serre();                         // d'une bande à la suivante, la finesse ne saute pas de plus de 60 crans
  }
  function prix(v, i, B) {           // ce que coûte une bande dans chaque livre où elle tient
    const q = v.q, a = v.de[i], z = v.a[i], m = v.max[i], un = m < 2; B.fill(1e9); if (!m) B[0] = 0; let b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, b7 = 0, b8 = 0, b9 = 0, b10 = 0, b11 = m ? 0 : 1; const plus = b11;       // une bande vide rangée avec ses voisines répète leur finesse : un bit
    if (m < 3) { for (let k = a; k < z; k += 4) { const w = q[k], x = q[k + 1], y = q[k + 2], t = q[k + 3]; if (un) { const j = 27 * w + 9 * x + 3 * y + t + 40; b1 += COUT[0][j]; b2 += COUT[1][j]; } const j = 27 * Math.abs(w) + 9 * Math.abs(x) + 3 * Math.abs(y) + Math.abs(t); b3 += COUT[2][j]; b4 += COUT[3][j]; } if (un) { B[1] = b1 + plus; B[2] = b2 + plus; } B[3] = b3 + plus; B[4] = b4 + plus; }
    for (let k = a; k < z; k += 2) {
      const y = q[k], t = q[k + 1], u = Math.abs(y), w = Math.abs(t); if (m < 5) { const j = 9 * y + t + 40; b5 += COUT[4][j]; b6 += COUT[5][j]; } if (m < 8) { const j = 8 * u + w; b7 += COUT[6][j]; b8 += COUT[7][j]; } if (m < 13) { const j = 13 * u + w; b9 += COUT[8][j]; b10 += COUT[9][j]; }
      b11 += COUT[10][17 * (u > 16 ? 16 : u) + (w > 16 ? 16 : w)]; if (u > 15) b11 += 2 * (31 - Math.clz32(u)) - 3; if (w > 15) b11 += 2 * (31 - Math.clz32(w)) - 3;
    }
    if (m < 5) { B[5] = b5 + plus; B[6] = b6 + plus; } if (m < 8) { B[7] = b7 + plus; B[8] = b8 + plus; } if (m < 13) { B[9] = b9 + plus; B[10] = b10 + plus; } B[11] = b11;
  }
  const Bp = new Float64Array(12), Ca = new Float64Array(12), Cb = new Float64Array(12), D = Array.from({ length: 52 }, () => new Uint8Array(12));
  function range(v, mb, court) {     // le livre de chaque bande, au plus court (une section de plus coûte 9 bits, 7 dans les courtes) → les bits de la voie
    const tete = court ? 7 : 9, { par, G } = v; v.livre.fill(0); let total = 11;
    for (let g = 0; g < G && mb; g++) {
      let C = Ca, N = Cb; for (let b = 0; b < mb; b++) { prix(v, g * par + b, Bp); let m = 0; if (b) for (let c = 1; c < 12; c++) if (C[c] < C[m]) m = c; const d = D[b]; for (let c = 0; c < 12; c++) if (!b) { N[c] = tete + Bp[c]; d[c] = c; } else if (C[c] <= C[m] + tete) { N[c] = C[c] + Bp[c]; d[c] = c; } else { N[c] = C[m] + tete + Bp[c]; d[c] = m; } const t = C; C = N; N = t; }
      let c = 0; for (let k = 1; k < 12; k++) if (C[k] < C[c]) c = k; total += C[c]; for (let b = mb - 1; b >= 0; b--) { v.livre[g * par + b] = c; c = D[b][c]; }
    }
    let s = null; for (let i = 0; i < v.nb; i++) if (v.livre[i] && v.max[i]) { s = v.pas[i]; break; } v.gain = s == null ? 0 : s; if (s != null) for (let i = 0; i < v.nb; i++) if (v.livre[i]) { if (!v.max[i]) v.pas[i] = s; else total += ECHELLES.long[v.pas[i] - s + 60]; s = v.pas[i]; } return total;
  }
  function ecris(W, v, mb, court, info) {        // une voie dans le paquet
    const { par, G, q } = v, l = court ? 3 : 5, plein = (1 << l) - 1, W1 = W.b; W1(v.gain + 100, 8); if (info) info();
    for (let g = 0; g < G; g++) for (let b = 0; b < mb;) { const c = v.livre[g * par + b]; let n = 1; while (b + n < mb && v.livre[g * par + b + n] === c) n++; b += n; W1(c, 4); while (n >= plein) { W1(plein, l); n -= plein; } W1(n, l); }
    let s = v.gain; for (let i = 0; i < v.nb; i++) if (v.livre[i]) { const e = v.pas[i] - s + 60; W1(ECHELLES.mot[e], ECHELLES.long[e]); s = v.pas[i]; }
    W1(0, 3);                        // ni impulsions, ni TNS, ni gain
    for (let i = 0; i < v.nb; i++) {
      const c = v.livre[i], z = v.a[i]; if (!c) continue; const { mot, long } = LIVRES[c - 1];
      if (c < 5) for (let k = v.de[i]; k < z; k += 4) { const w = q[k], x = q[k + 1], y = q[k + 2], t = q[k + 3], n = c < 3 ? 27 * w + 9 * x + 3 * y + t + 40 : 27 * Math.abs(w) + 9 * Math.abs(x) + 3 * Math.abs(y) + Math.abs(t); W1(mot[n], long[n]); if (c > 2) for (let j = 0; j < 4; j++) if (q[k + j]) W1(q[k + j] < 0 ? 1 : 0, 1); }
      else for (let k = v.de[i]; k < z; k += 2) {
        const y = q[k], t = q[k + 1], u = Math.abs(y), w = Math.abs(t), n = c < 7 ? 9 * y + t + 40 : c < 9 ? 8 * u + w : c < 11 ? 13 * u + w : 17 * Math.min(u, 16) + Math.min(w, 16); W1(mot[n], long[n]); if (c < 7) continue; if (y) W1(y < 0 ? 1 : 0, 1); if (t) W1(t < 0 ? 1 : 0, 1);
        if (c === 11) for (const e of [u, w]) if (e > 15) { const p = 31 - Math.clz32(e); W1((1 << p - 3) - 2, p - 3); W1(e - (1 << p), p); }      // au-delà de 15 : p - 4 uns, un zéro, puis p bits
      }
    }
  }
  /* ---------- l'encodeur ---------- */
  return ({ taux = 48000, voies = 2, debit = 192000 }) => {
    const rangTaux = { 48000: 3, 44100: 4 }[taux]; if (!rangTaux) throw new Error("le son doit être à 48 000 ou 44 100 instants par seconde");
    const k1 = debit / voies / 1000, limite = Math.min(20200, k1 < 48 ? 9000 + k1 * 130 : 12600 + k1 * 95), BL = bandes(LONGUES, 1024, taux, limite), BC = bandes(COURTES, 128, taux, limite), moyen = debit * 1024 / taux, trop = 6144 * voies - 64, W = ecrivain(), paquets = [], brut = new Float64Array(1024);
    const V = Array.from({ length: voies }, () => ({ x: new Float32Array(8192), h: 0, y: 0, acc: 0, thr: null })); let plein = DEBUT_, lus = 0, faits = 0, avant = LONG, ici = -2, bord = false, solde = 0, peMoy = 0, ratio = .85;
    function eclat(d) {              // un son éclate dans les 1024 instants qui suivent d ? → dans quel huitième, ou -1
      let r = -1; for (const v of V) for (let w = 0; w < 8; w++) { let e = 0; for (let k = d + 128 * w, z = k + 128; k < z; k++) { const a = v.x[k] * 32768, y = .7548 * (a - v.h) + .5095 * v.y; v.h = a; v.y = y; e += y * y; } if (e > 10 * v.acc && e > 1e6 && (r < 0 || w < r)) r = w; v.acc = .7 * v.acc + .3 * e; }
      const b = bord; bord = r === 7; return r === 0 && b ? -1 : r;
    }
    function paquet() {
      if (ici === -2) ici = eclat(576); const suite = eclat(1600), court = ici >= 0 || avant === DEBUT || avant === COURT && suite >= 0, sorte = court ? COURT : suite >= 0 ? DEBUT : avant === COURT ? FIN : LONG;
      let groupes = [1]; if (court) { const w = ici; if (w < 0) groupes = [4, 4]; else { groupes = w ? [w, 1] : [1]; let r = 7 - w; if (r) { groupes.push(Math.min(2, r)); r -= 2; if (r > 0) groupes.push(r); } } }
      const B = court ? BC : BL, L = V.map(o => {
        const v = neuve(B, groupes); frequences(o.x, 0, sorte, court ? brut : v.X); if (court) { let k = 0, w0 = 0; for (const g of groupes) { for (let b = 0; b < B.n; b++) for (let w = 0; w < g; w++) for (let i = B.T[b]; i < B.T[b + 1]; i++) v.X[k++] = brut[(w0 + w) * 128 + i]; w0 += g; } }
        for (let g = 0; g < v.G; g++) { const d = g * v.par; for (let i = 0; i < v.par; i++) { mesure(v, d + i); v.thr[d + i] = v.en[d + i] * .00126; } for (let i = 1; i < v.par; i++) v.thr[d + i] = Math.max(v.thr[d + i], B.monte[i] * v.thr[d + i - 1]); for (let i = v.par - 2; i >= 0; i--) v.thr[d + i] = Math.max(v.thr[d + i], B.descend[i] * v.thr[d + i + 1]); for (let i = 0; i < v.par; i++) v.thr[d + i] = Math.max(v.thr[d + i], B.seuil[i] * groupes[g]); }
        if (!court) { const t = Float64Array.from(v.thr); if (o.thr) for (let i = 0; i < v.nb; i++) v.thr[i] = Math.max(.01 * t[i], Math.min(t[i], 2 * o.thr[i]), B.seuil[i]); o.thr = t; } else o.thr = null; return v;       // le bruit ne monte pas plus vite que le son : il s'entendrait avant lui
      }), ms = new Uint8Array(L[0].nb);
      if (voies === 2) { const [g, d] = L; for (let i = 0; i < g.nb; i++) {        // milieu et côtés, là où c'est plus court
        let em = 0, es = 0; for (let k = g.de[i]; k < g.a[i]; k++) { const m = (g.X[k] + d.X[k]) / 2, s = (g.X[k] - d.X[k]) / 2; em += m * m; es += s * s; } const t = Math.min(g.thr[i], d.thr[i]) / 2, l = g.thr[i] / Math.max(g.en[i], g.thr[i]) * (d.thr[i] / Math.max(d.en[i], d.thr[i])), m = t / Math.max(em, t) * (t / Math.max(es, t));
        if (m > l) { ms[i] = 1; for (let k = g.de[i]; k < g.a[i]; k++) { const a = g.X[k], b = d.X[k]; g.X[k] = (a + b) / 2; d.X[k] = (a - b) / 2; } for (const v of L) { mesure(v, i); v.thr[i] = t; } }
      } }
      /* ce que le paquet demande, ce qu'on lui donne : s'il demande trop, le bruit permis monte partout de la même façon pour l'oreille (r > 0) ; s'il reste de la place, il baisse (r < 0, jusqu'à 18 dB) */
      for (const v of L) for (let i = 0; i < v.nb; i++) { v.nl[i] = v.en[i] > v.thr[i] ? v.ff[i] / (v.en[i] / (v.a[i] - v.de[i])) ** .25 : 0; v.r4[i] = v.thr[i] ** .25; }
      const permis = (v, i, r) => { if (r <= 0) return v.thr[i] * 2 ** r; const t = v.r4[i] + r, u = t * t * t * t; return Math.max(v.thr[i], Math.min(u, .5 * v.en[i])); }, demande = r => { let p = 0; for (const v of L) for (let i = 0; i < v.nb; i++) if (v.nl[i]) { const l = Math.log2(v.en[i] / permis(v, i, r)); p += v.nl[i] * (l >= 3 ? l : C2 + C3 * l); } return p; };
      const pe0 = demande(0); peMoy = peMoy ? peMoy + .04 * (pe0 - peMoy) : pe0; let cible = Math.min(trop * .95, Math.max(moyen * .3, moyen * Math.min(2, Math.max(.5, peMoy ? pe0 / peMoy : 1)) + solde * .08)), bits = 0, mb = 0, pe = 0; const T = L.map(v => new Float64Array(v.nb));
      for (let tour = 0; tour < 12; tour++) {
        let r = 0; pe = pe0; if (pe0 * ratio > cible) { let h = 1, a = 0; while (h < 1e5 && demande(h) * ratio > cible) { a = h; h *= 2; } for (let k = 0; k < 9; k++) { const m = (a + h) / 2; if (demande(m) * ratio > cible) a = m; else h = m; } r = h; pe = demande(r); } else if (pe0 * ratio < .85 * cible) { let a = -6, h = 0; for (let k = 0; k < 6; k++) { const m = (a + h) / 2; if (demande(m) * ratio > .85 * cible) a = m; else h = m; } r = h; pe = demande(r); }
        L.forEach((v, j) => { for (let i = 0; i < v.nb; i++) T[j][i] = permis(v, i, r) * (tour > 5 ? 4 ** (tour - 5) : 1); quantifie(v, T[j]); }); mb = 0; for (const v of L) for (let i = 0; i < v.nb; i++) if (v.max[i]) mb = Math.max(mb, i % v.par + 1);
        bits = 24 + (voies === 2 ? 2 + mb * groupes.length : 0); for (const v of L) bits += range(v, mb, court); if (bits <= trop) break; cible = Math.min(cible, trop) * Math.min(.9, trop / bits);
      }
      if (pe > 200) ratio += .05 * (Math.min(1.3, Math.max(.5, bits / pe)) - ratio); solde = Math.max(-20 * moyen, Math.min(20 * moyen, solde + moyen - bits));
      const b = W.b, info = () => { b(0, 1); b(sorte, 2); b(0, 1); if (court) { b(mb, 4); let m = 0; groupes.forEach((g, j) => { for (let w = 0; w < g; w++) if (w || j) m = m << 1 | (w ? 1 : 0); }); b(m, 7); } else { b(mb, 6); b(0, 1); } };
      if (voies === 2) { b(1, 3); b(0, 4); b(1, 1); info(); let n = 0; for (let i = 0; i < ms.length; i++) if (i % L[0].par < mb) n += ms[i]; const tout = n === mb * groupes.length && n; b(!n ? 0 : tout ? 2 : 1, 2); if (n && !tout) for (let i = 0; i < ms.length; i++) if (i % L[0].par < mb) b(ms[i], 1); for (const v of L) ecris(W, v, mb, court, null); } else { b(0, 3); b(0, 4); ecris(W, L[0], mb, court, info); }
      b(7, 3); paquets.push(W.fin()); avant = sorte; ici = suite; for (const v of V) v.x.copyWithin(0, 1024, plein); plein -= 1024; faits++;
    }
    return {
      ajoute(sons) { const n = sons[0].length; for (let a = 0; a < n;) { const m = Math.min(n - a, 8192 - plein); V.forEach((v, i) => v.x.set((sons[i] || sons[0]).subarray(a, a + m), plein)); plein += m; lus += m; a += m; while (plein >= 3072) paquet(); } },
      fin() { const veut = Math.ceil((lus + DEBUT_) / 1024); while (faits < veut) { if (plein < 3072) { for (const v of V) v.x.fill(0, plein, 3072); plein = 3072; } paquet(); } return { fiche: Uint8Array.from([2 << 3 | rangTaux >> 1, (rangTaux & 1) << 7 | voies << 3]), paquets, debut: DEBUT_, taux, voies, debit, n: lus }; },
    };
  };
})();
