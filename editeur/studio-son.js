/* Origami Atelier : le son du Studio vidéo. Lu par morceaux, étiré, mélangé ici même, en calcul : ce qu'on entend en regardant est exactement ce qui part dans la vidéo.
   StudioSon.ouvre(S) → le son d'une source (studio-film.js), ou rien : { taux, voies, duree, lis(a, b) → [gauche, droite], entre deux instants comptés à son propre taux ; cretes(surMorceau) → le dessin de l'onde }
   StudioSon.melangeur(voix, t, o) → { suite(n) → [gauche, droite] } : les n instants suivants du film, 48 000 par seconde. Une voix :
     { son, de, a (dans le film, en secondes), s0, s1 (dans la source), v: vitesse, carte: u → où l'on en est dans la source, u secondes après le début de la voix, quand la vitesse change en route, inv: à l'envers, ton: 1 garde la hauteur quand la vitesse change, boucle: 1,
       vol: 0 à 200, pts: [[instant de la voix, volume]…], fe, fs: fondus en secondes, xe, xs : la même chose pendant un passage, monte, descend: [de, a] dans le film (la boucle sans couture), bal: -100 à 100, grave, aigu: -100 à 100, coupe: 1 enlève les grondements, voix: 1 ramène les mots en avant, bas: 0 à 100 se baisse quand le film parle, film: 1 le son d'une vidéo }
   StudioSon.ecoute() → { joue(voix, t, o), arrete(), temps() } : pour entendre, à l'heure près. */
"use strict";
const StudioSon = (() => {
  const TAUX = 48000, borne = (v, a, b) => Math.max(a, Math.min(b, v)), C = [44100, 48000, 32000, 0];

  /* ---------- lire ---------- */
  const decodeurs = new Map();
  function decode(octets, taux, voies) { const c = taux + "/" + voies; let x = decodeurs.get(c); if (!x) { x = new OfflineAudioContext(voies, 1, taux); decodeurs.set(c, x); } return x.decodeAudioData(octets); }
  const stereo = l => {               // ce qu'il y a dans le fichier → gauche et droite
    if (l.length < 3) return [l[0], l[1] || l[0]]; const [g, d, c, , ag, ad] = l, n = g.length, G = new Float32Array(n), D = new Float32Array(n), k = .7071, t = 1 / (1 + (l.length > 3 ? 2 * k : k)) * 1.3;      // en 5.1, le milieu et l'arrière reviennent devant
    for (let i = 0; i < n; i++) { G[i] = (g[i] + (c ? c[i] * k : 0) + (ag ? ag[i] * k : 0)) * t; D[i] = (d[i] + (c ? c[i] * k : 0) + (ad ? ad[i] * k : 0)) * t; } return [G, D];
  };
  function parBlocs(son, bloc, bornes) {      // bloc(i) → { n, g: [gauche, droite] } : où il commence, et ce qu'il contient ; bornes(a) → le bloc où tombe l'instant a
    const garde = new Map(), prend = i => { let p = garde.get(i); garde.delete(i); if (!p) { p = bloc(i); p.catch(() => garde.delete(i)); } garde.set(i, p); while (garde.size > 18) garde.delete(garde.keys().next().value); return p; };
    son.lis = async (a, b) => {
      const G = new Float32Array(Math.max(0, b - a)), D = new Float32Array(G.length); if (b <= a || b <= 0) return [G, D];
      for (let i = bornes(Math.max(0, a)); i < son.blocs; i++) { const x = await prend(i), l = x.g[0].length, de = Math.max(a, x.n), fin = Math.min(b, x.n + l); if (x.n >= b) break; if (fin > de) { G.set(x.g[0].subarray(de - x.n, fin - x.n), de - a); D.set(x.g[1].subarray(de - x.n, fin - x.n), de - a); } if (x.n + l >= b) break; }
      return [G, D];
    };
    son.prepare = i => { if (i < son.blocs && !garde.has(i)) prend(i).catch(() => {}); }; son.blocDe = bornes; return son;
  }
  const MUET = { 1: [0, 200, 0, 128, 35, 128], 2: [33, 0, 73, 144, 2, 25, 0, 35, 128] };      // un paquet d'aac où il n'y a rien à entendre
  function parPaquets(S, p, mp3) {    // un son compressé : quelques secondes à la fois, remises dans un petit fichier que le navigateur sait décoder
    const T = p.taux, M = 6, voies = Math.min(p.voies || 2, 8), l9 = Array.from(p.d.slice(0, 99)).sort((a, b) => a - b), m = l9[l9.length >> 1] * T, pas = [576, 960, 1024, 1152, 1536, 2048, 4096].find(x => Math.abs(x / m - 1) < .03) || m, B = Math.max(1, Math.round(4 * T / pas)), deb = [], ou = [];
    for (let k = 0, k0 = 0, n0 = 0; k < p.n; k++) { const v = n0 + (k - k0) * pas; if (!k || Math.abs(p.pts[k] * T - v) > .006 * T) { k0 = k; n0 = Math.round(p.pts[k] * T); deb.push(k); ou.push(n0); } else if (k - deb[deb.length - 1] >= B) { deb.push(k); ou.push(Math.round(v)); } }      // un trou dans le son commence un autre bloc, à sa place
    const vide = !mp3 && p.codec === "mp4a.40.2" && MUET[p.voies] ? Uint8Array.from(MUET[p.voies]) : null, son = { taux: T, voies, duree: p.duree, blocs: deb.length };
    return parBlocs(son, async b => {
      const de = deb[b], fin = b + 1 < deb.length ? deb[b + 1] : p.n, l = []; for (let k = de - M; k < Math.min(p.n, fin + 2); k++) { const j = Math.max(0, k); l.push(k < 0 && vide ? vide : (await S.lec.lis(p.o[j], p.o[j] + p.t[j])).slice()); }      // quelques paquets avant : le décodeur a besoin d'élan
      const f = mp3 ? new Blob(l) : mp4Ecris([{ sorte: "son", echelle: T, entree: p.entree, debut: 0, echantillons: l.map(o => ({ o, d: pas })) }]), x = await decode(await f.arrayBuffer(), T, voies);
      const perdu = Math.max(0, Math.round(l.length * pas) - x.length), a = Math.max(0, Math.round(M * pas) - perdu), n = Math.round((fin - de) * pas), v = []; for (let c = 0; c < x.numberOfChannels; c++) v.push(x.getChannelData(c).slice(a, a + n));      // certains navigateurs avalent le début (« priming ») : ce qui manque le dit
      return { n: ou[b], g: stereo(v) };
    }, a => { let x = 0, z = ou.length - 1; while (x < z) { const m = (x + z + 1) >> 1; if (ou[m] <= a) x = m; else z = m - 1; } return x; });
  }
  function brut(S, p) {               // un son non compressé : il suffit de lire
    const T = p.taux, { flottant, grand, sansSigne } = p.brut, oct = p.bits / 8, N = Math.round(4 * T), deb = []; let tot = 0; for (let i = 0; i < p.n; i++) { deb.push(tot); tot += p.t[i] / p.trame; }
    const t0 = Math.round(p.pts[0] * T), son = { taux: T, voies: p.voies, duree: p.duree, blocs: Math.max(1, Math.ceil(tot / N)) };
    return parBlocs(son, async b => {
      const de = b * N, n = Math.min(N, tot - de), v = Array.from({ length: Math.min(p.voies, 8) }, () => new Float32Array(n)); let a = 0, z = deb.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (deb[m] <= de) a = m; else z = m - 1; }
      for (let f = 0, i = a; f < n && i < p.n; i++) {
        const s = de + f - deb[i], k = Math.min(n - f, p.t[i] / p.trame - s); if (k <= 0) continue; const u = await S.lec.lis(p.o[i] + s * p.trame, p.o[i] + (s + k) * p.trame), w = new DataView(u.buffer, u.byteOffset, u.byteLength), fait = Math.floor(u.length / p.trame);
        for (let c = 0; c < v.length; c++) { const o = v[c]; let q = c * oct; for (let j = 0; j < fait; j++, q += p.trame) o[f + j] = flottant ? (oct === 8 ? w.getFloat64(q, !grand) : w.getFloat32(q, !grand)) : oct === 2 ? w.getInt16(q, !grand) / 32768 : oct === 3 ? ((grand ? w.getInt8(q) << 16 | u[q + 1] << 8 | u[q + 2] : w.getInt8(q + 2) << 16 | u[q + 1] << 8 | u[q]) / 8388608) : oct === 4 ? w.getInt32(q, !grand) / 2147483648 : sansSigne ? (u[q] - 128) / 128 : w.getInt8(q) / 128; }
        f += k;
      }
      return { n: de + t0, g: stereo(v) };
    }, a => borne(Math.floor((a - t0) / N), 0, son.blocs - 1));
  }
  async function wav(lec) {           // où commence le son d'un fichier wav ou aiff, et comment il est rangé
    const t = await lec.lis(0, 12), grand = t[0] === 70, mot = (u, a) => String.fromCharCode(...u.subarray(a, a + 4)); let p = 12, f = null;
    while (p + 8 < lec.taille) {
      const u = await lec.lis(p, p + 64), v = new DataView(u.buffer, u.byteOffset, u.byteLength), n = mot(u, 0), l = v.getUint32(4, !grand);
      if (n === "fmt ") { const k = v.getUint16(8, true), e = k === 0xfffe ? v.getUint16(32, true) : k; f = { voies: v.getUint16(10, true), taux: v.getUint32(12, true), bits: v.getUint16(22, true), brut: { flottant: e === 3, grand: false, sansSigne: v.getUint16(22, true) === 8 } }; if (e !== 1 && e !== 3) return null; }
      if (n === "COMM") { const e = v.getUint16(16) & 0x7fff, m = v.getUint32(18), c = t[11] === 67 ? mot(u, 26) : "NONE"; f = { voies: v.getUint16(8), bits: Math.ceil(v.getUint16(14) / 8) * 8, taux: Math.round(m * 2 ** (e - 16383 - 31)), brut: { flottant: /^fl32$/i.test(c), grand: c !== "sowt", sansSigne: false } }; if (!/^(NONE|sowt|twos|fl32|FL32)$/.test(c)) return null; }
      if ((n === "data" || n === "SSND") && f) { const a = p + 8 + (n === "SSND" ? 8 : 0), b = Math.min(lec.taille, l ? p + 8 + l : lec.taille), tr = f.voies * f.bits / 8, N = Math.floor((b - a) / tr) * tr; return Object.assign(f, { trame: tr, n: 1, o: [a], t: [N], pts: [0], duree: N / tr / f.taux }); }
      p += 8 + l + (l & 1);
    }
    return null;
  }
  async function mp3(lec) {           // la liste des trames d'un mp3 : chacune dit sa longueur
    const DEBITS = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]], o = [], t = []; let p = 0, taux = 0, voies = 2, court = 1152, u = await lec.lis(0, 10), rates = 0;
    if (u[0] === 73 && u[1] === 68 && u[2] === 51) p = 10 + ((u[6] & 127) << 21 | (u[7] & 127) << 14 | (u[8] & 127) << 7 | u[9] & 127) + (u[5] & 16 ? 10 : 0);      // « ID3 » : le titre, la pochette
    let a = p; u = await lec.lis(a, a + PAGE);
    while (p + 4 <= lec.taille) {
      if (p + 4 > a + u.length || p < a) { a = p; u = await lec.lis(a, a + PAGE); if (u.length < 4) break; } const q = p - a, b1 = u[q + 1], b2 = u[q + 2];
      const ver = b1 >> 3 & 3, k = C[b2 >> 2 & 3], br = DEBITS[ver === 3 ? 0 : 1][b2 >> 4]; if (u[q] !== 255 || b1 >> 5 !== 7 || (b1 >> 1 & 3) !== 1 || ver === 1 || !k || !br) { if (++rates > 65536 && !o.length || rates > 1 << 20) break; p++; continue; }
      const T = ver === 3 ? k : ver === 2 ? k / 2 : k / 4, n = ver === 3 ? 1152 : 576, l = Math.floor(n / 8 * br * 1000 / T) + (b2 >> 1 & 1); if (!o.length) { taux = T; court = n; voies = u[q + 3] >> 6 === 3 ? 1 : 2; const x = q + 4 + (ver === 3 ? (voies === 1 ? 17 : 32) : voies === 1 ? 9 : 17), m = String.fromCharCode(...u.subarray(x, x + 4)); if (m === "Xing" || m === "Info") { p += l; continue; } } else if (T !== taux) { p++; continue; }
      o.push(p); t.push(l); p += l;
    }
    if (o.length < 4) return null; const d = court / taux; return { n: o.length, o, t, d: [d, d], pts: Float64Array.from(o, (_, i) => i * d - 1105 / taux), taux, voies, duree: o.length * d - 1105 / taux };      // 1105 : ce que tout décodeur mp3 met en plus au début
  }
  const PAGE = 1 << 20;
  async function entier(S) {          // ogg, flac, webm… : tout le fichier d'un coup
    const u = await S.lec.lis(0, S.lec.taille), x = await decode(u.slice().buffer, TAUX, 2), v = []; for (let c = 0; c < x.numberOfChannels; c++) v.push(x.getChannelData(c)); const g = stereo(v), son = { taux: TAUX, voies: x.numberOfChannels, duree: x.duration, blocs: 1 }; return parBlocs(son, async () => ({ n: 0, g }), () => 0);
  }
  async function ouvre(S) {
    try {
      let son = null; const p = S.pisteSon;
      if (p && p.trame && p.brut) son = brut(S, p); else if (p && p.n) { son = parPaquets(S, p); try { await son.lis(0, 64); } catch (e) { son = null; } }
      if (!son && !p) { const u = await S.lec.lis(0, 12), m = String.fromCharCode(...u.subarray(0, 4)); if (m === "RIFF" || m === "FORM") { const w = await wav(S.lec); if (w) son = brut(S, w); } else if (m.startsWith("ID3") || u[0] === 255 && u[1] >> 5 === 7) { const q = await mp3(S.lec); if (q) { son = parPaquets(S, q, true); await son.lis(0, 64); } } }
      if (!son && S.lec.taille < 3e8 && !(S.piste && !p)) son = await entier(S); if (!son) return null;
      son.cretes = surMorceau => cretes(son, surMorceau); return son;
    } catch (e) { return null; }      // une vidéo muette, ou un son que l'ordinateur ne sait pas lire
  }
  /* le dessin de l'onde : le plus fort de chaque cinquantième de seconde, de 0 à 255. Se remplit petit à petit */
  const PAS = 50;
  function cretes(son, sur) {
    if (son.onde) { if (sur) { if (son.onde.fini) sur(son.onde); else son.onde.sur.push(sur); } return son.onde; } const o = son.onde = { pas: PAS, v: new Uint8Array(Math.ceil(son.duree * PAS) + 1), fait: 0, fini: false, sur: sur ? [sur] : [], stop: false, rms: new Float32Array(Math.ceil(son.duree * PAS) + 1) };
    (async () => {
      const n = Math.round(son.taux / PAS), parts = Math.ceil(o.v.length / 200);
      for (let k = 0; k < parts && !o.stop; k++) { const a = k * 200, l = Math.min(200, o.v.length - a), [g, d] = await son.lis(a * n, (a + l) * n).catch(() => [new Float32Array(l * n), new Float32Array(l * n)]);
        for (let i = 0; i < l; i++) { let m = 0, s = 0; for (let j = i * n, z = j + n; j < z; j++) { const x = Math.abs(g[j]), y = Math.abs(d[j]); if (x > m) m = x; if (y > m) m = y; s += g[j] * g[j] + d[j] * d[j]; } o.v[a + i] = Math.min(255, Math.round(m * 255)); o.rms[a + i] = s / n / 2; }
        o.fait = a + l; o.sur.forEach(f => f(o)); await new Promise(f => setTimeout(f, 0)); }
      o.fini = true; o.sur.forEach(f => f(o)); o.sur = [];
    })(); return o;
  }

  /* ---------- relire à une autre vitesse ---------- */
  const DEMI = 8, FIN = 512, noyau = (() => { const t = new Float32Array(DEMI * FIN + 2); for (let i = 0; i < t.length; i++) { const x = i / FIN, a = Math.PI * x, w = x >= DEMI ? 0 : .42 + .5 * Math.cos(a / DEMI) + .08 * Math.cos(2 * a / DEMI); t[i] = (x ? Math.sin(a) / a : 1) * w; } return t; })();      // entre deux échantillons : un sinus cardinal, sans rien ajouter qui n'y était pas
  function relit([g, d], base, pos, pas, n) {      // n instants, à partir de l'échantillon pos, un tous les « pas » (négatif : à l'envers) ; base : le rang du premier échantillon donné
    const G = new Float32Array(n), D = new Float32Array(n), N = g.length; if (pas === 1 && Number.isInteger(pos)) { const a = pos - base, x = Math.max(0, a), z = Math.min(N, a + n); if (z > x) { G.set(g.subarray(x, z), x - a); D.set(d.subarray(x, z), x - a); } return [G, D]; }
    const f = Math.min(1, 1 / Math.abs(pas)), W = DEMI / f, q = f * FIN;
    for (let i = 0; i < n; i++) { const c = pos + i * pas - base; let a = 0, b = 0; for (let k = Math.max(0, Math.ceil(c - W)), z = Math.min(N - 1, Math.floor(c + W)); k <= z; k++) { const x = Math.abs(k - c) * q, j = x | 0, w = noyau[j] + (noyau[j + 1] - noyau[j]) * (x - j); a += g[k] * w; b += d[k] * w; } G[i] = a * f; D[i] = b * f; }
    return [G, D];
  }
  async function prends(x, t, n, v) { // le son d'une voix, à partir de l'instant t de la voix (en secondes de source), à la vitesse v
    const T = x.son.taux, sens = x.inv ? -1 : 1, pas = sens * T / TAUX * v; let pos = (x.inv ? x.s1 - t : x.s0 + t) * T; if (Math.abs(pas) === 1) pos = Math.round(pos); const bout = pos + (n - 1) * pas, W = Math.ceil(DEMI * Math.max(1, Math.abs(pas))) + 2, a = Math.floor(Math.min(pos, bout)) - W, b = Math.ceil(Math.max(pos, bout)) + W;
    return relit(await x.son.lis(a, b), a, pos, pas, n);
  }
  async function suisCarte(x, t, n) { // la même chose quand la vitesse change en route : tous les 200e de seconde, où l'on en est
    const T = x.son.taux, B = 240, n0 = Math.round(t * TAUX), g0 = Math.floor(n0 / B), m = Math.ceil((n0 + n) / B) - g0, P = new Float64Array(m + 1); for (let i = 0; i <= m; i++) { const d = x.carte((g0 + i) * B / TAUX); P[i] = (x.inv ? x.s1 - d : x.s0 + d) * T; } let vite = 1; for (let i = 0; i < m; i++) vite = Math.max(vite, Math.abs(P[i + 1] - P[i]) / B);
    const W = Math.ceil(DEMI * vite) + 2, a = Math.floor(Math.min(P[0], P[m])) - W, src = await x.son.lis(a, Math.ceil(Math.max(P[0], P[m])) + W), G = new Float32Array(n), D = new Float32Array(n); for (let i = 0; i < m; i++) { const de = Math.max(n0, (g0 + i) * B), q = Math.min(n0 + n, (g0 + i + 1) * B) - de, pas = (P[i + 1] - P[i]) / B, r = relit(src, a, P[i] + (de - (g0 + i) * B) * pas, pas, q); G.set(r[0], de - n0); D.set(r[1], de - n0); } return [G, D];
  }
  /* changer la vitesse sans changer la hauteur (« WSOLA ») : le son est découpé en grains de 40 ms, chacun posé là où il prolonge le mieux le précédent */
  const GRAIN = 1920, SAUT = 960, JEU = 600, HANN = Float32Array.from({ length: GRAIN }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / GRAIN));
  function etireur(x, t) {            // t : où la voix commence, en secondes de film depuis son début
    let sorti = Math.max(0, Math.round(t * TAUX)), k = Math.floor(sorti / SAUT) - 1, avant = null; const reste = [new Float32Array(GRAIN), new Float32Array(GRAIN)]; let prets = [new Float32Array(0), new Float32Array(0)], ou = (k + 1) * SAUT;
    async function grain() {
      const la = Math.round(x.carte ? x.carte(k * SAUT / TAUX) * TAUX : k * SAUT * x.v), de = la - JEU, [g, d] = await prends(x, de / TAUX, GRAIN + 2 * JEU, 1); let o = JEU;
      if (avant) {                    // le grain qui ressemble le plus à la suite du précédent
        const n = SAUT, M = avant; let mieux = -1e9; const note = (dec, pas) => { let s = 0, e = 1e-6; for (let i = 0; i < n; i += pas) { const y = g[dec + i] + d[dec + i]; s += y * M[i]; e += y * y; } return s / Math.sqrt(e); };
        for (let j = 0; j <= 2 * JEU; j += 6) { const s = note(j, 6); if (s > mieux) { mieux = s; o = j; } } let p = o; mieux = -1e9; for (let j = Math.max(0, p - 6); j <= Math.min(2 * JEU, p + 6); j++) { const s = note(j, 2); if (s > mieux) { mieux = s; o = j; } }
      }
      for (let i = 0; i < GRAIN; i++) { reste[0][i] += g[o + i] * HANN[i]; reste[1][i] += d[o + i] * HANN[i]; }
      const suite = await prends(x, (de + o + SAUT) / TAUX, SAUT, 1); avant = new Float32Array(SAUT); for (let i = 0; i < SAUT; i++) avant[i] = suite[0][i] + suite[1][i]; k++;
      const fait = reste.map(r => { const a = r.slice(0, SAUT); r.copyWithin(0, SAUT); r.fill(0, GRAIN - SAUT); return a; }); return fait;
    }
    return async n => {               // les n instants suivants
      const G = new Float32Array(n), D = new Float32Array(n); let f = 0;
      while (f < n) {
        if (sorti >= ou + prets[0].length) { const pos = k * SAUT; prets = await grain(); ou = pos; continue; } if (sorti < ou) { sorti = ou; }
        const a = sorti - ou, q = Math.min(n - f, prets[0].length - a); G.set(prets[0].subarray(a, a + q), f); D.set(prets[1].subarray(a, a + q), f); f += q; sorti += q;
      }
      return [G, D];
    };
  }

  /* ---------- régler ---------- */
  function filtre(b0, b1, b2, a0, a1, a2) { const q = [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0], e = [[0, 0], [0, 0]]; return l => { l.forEach((t, c) => { let [x, y] = e[c]; for (let i = 0; i < t.length; i++) { const v = t[i], s = q[0] * v + x; x = q[1] * v - q[3] * s + y; y = q[2] * v - q[4] * s; t[i] = s; } e[c] = [Math.abs(x) < 1e-20 ? 0 : x, Math.abs(y) < 1e-20 ? 0 : y]; }); }; }
  const angle = f => { const w = 2 * Math.PI * f / TAUX; return [Math.cos(w), Math.sin(w)]; };
  const coupeBas = (f, Q) => { const [c, s] = angle(f), a = s / 2 / Q; return filtre((1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a); };
  const bosse = (f, Q, db) => { const [c, s] = angle(f), A = 10 ** (db / 40), a = s / 2 / Q; return filtre(1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A); };
  const plateau = (f, db, haut) => { const [c0, s] = angle(f), A = 10 ** (db / 40), c = haut ? -c0 : c0, b = 2 * Math.sqrt(A) * s / 2 * Math.SQRT2, u = haut ? -1 : 1; return filtre(A * (A + 1 - (A - 1) * c + b), u * 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - b), A + 1 + (A - 1) * c + b, u * -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - b); };
  function serre(seuil, rapport, plus) {      // les mots murmurés remontent, les éclats redescendent
    let e = 0; const a = Math.exp(-1 / (.008 * TAUX)), z = Math.exp(-1 / (.16 * TAUX)); return ([g, d]) => { for (let i = 0; i < g.length; i++) { const x = Math.max(Math.abs(g[i]), Math.abs(d[i])), k = x > e ? a : z; e = k * e + (1 - k) * x; const q = (e > seuil ? (e / seuil) ** (1 / rapport - 1) : 1) * plus; g[i] *= q; d[i] *= q; } };
  }
  const doux = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), egal = x => x <= 0 ? 0 : x >= 1 ? 1 : Math.sin(x * Math.PI / 2);
  function gain(x, t) {               // le volume d'une voix à l'instant t de la voix
    const L = x.a - x.de; let v = (x.vol == null ? 100 : x.vol) / 100; if (x.pts && x.pts.length) { const p = x.pts; let i = 0; while (i < p.length && p[i][0] <= t) i++; v *= (i === 0 ? p[0][1] : i === p.length ? p[i - 1][1] : p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / Math.max(1e-6, p[i][0] - p[i - 1][0])) / 100; }
    if (x.fe) v *= doux(t / x.fe); if (x.fs) v *= doux((L - t) / x.fs); if (x.xe) v *= egal(t / x.xe); if (x.xs) v *= egal((L - t) / x.xs); const f = t + x.de; if (x.monte && f < x.monte[1]) v *= egal((f - x.monte[0]) / (x.monte[1] - x.monte[0])); if (x.descend) v *= egal((x.descend[1] - f) / (x.descend[1] - x.descend[0])); return v;
  }

  /* ---------- mélanger ---------- */
  function melangeur(voix, t, o) {
    o = o || {}; let n = Math.round(t * TAUX), m = n, queue = null, serrage = 1, parle = 0; const AVANCE = 240, PLAFOND = .97, MIET = 64;
    const V = voix.filter(x => x.son && x.a > x.de && !(x.vol === 0)).sort((a, b) => (b.film || 0) - (a.film || 0)).map(x => {
      const f = []; if (x.voix) f.push(coupeBas(110, .7), bosse(350, 1, -3), bosse(3200, .9, 4), serre(.08, 2.6, 1.9)); if (x.coupe) f.push(coupeBas(90, .54), coupeBas(90, 1.31)); if (x.grave) f.push(plateau(220, x.grave * .12)); if (x.aigu) f.push(plateau(3800, x.aigu * .12, true)); return { x: Object.assign({ v: 1 }, x), f, etire: null };
    });
    async function voixDe(e, de, q) { // q instants de cette voix, à partir de l'instant « de » (en échantillons de film depuis son début)
      const x = e.x, L = (x.s1 - x.s0) / x.v, t = de / TAUX; if (x.ton && (x.carte || Math.abs(x.v - 1) > .004) && !x.boucle) { if (!e.etire || e.la !== de) e.etire = etireur(x, t); e.la = de + q; return e.etire(q); }
      if (!x.boucle || L < .05) return x.carte ? suisCarte(x, t, q) : prends(x, t * x.v, q, x.v);
      const l = Math.round(L * TAUX), R = [new Float32Array(q), new Float32Array(q)], F = Math.min(960, l >> 2); let f = 0;      // en boucle : la fin se fond dans le début
      while (f < q) { const p = (de + f) % l, k = Math.min(q - f, l - p), s = await prends(x, p / TAUX * x.v, k, x.v); for (let c = 0; c < 2; c++) for (let i = 0; i < k; i++) R[c][f + i] += s[c][i] * (de + f >= l && p + i < F ? (p + i) / F : 1);
        if (de + f >= l && p < F) { const u = Math.min(k, F - p), y = await prends(x, L * x.v + p / TAUX * x.v, u, x.v); for (let c = 0; c < 2; c++) for (let i = 0; i < u; i++) R[c][f + i] += y[c][i] * (1 - (p + i) / F); } f += k; }
      return R;
    }
    async function brut(q) {          // q instants de plus, toutes les voix ensemble
      const G = new Float32Array(q), D = new Float32Array(q), M = Math.ceil(q / 480), mots = new Float32Array(M + 1); let dit = false;
      for (const e of V) {
        const x = e.x, a = Math.round(x.de * TAUX), b = Math.round(x.a * TAUX), de = Math.max(m, a), fin = Math.min(m + q, b); if (!x.film && !dit) { dit = true; let p = parle; mots[0] = p; for (let j = 0; j < M; j++) { let s = 0, z = Math.min(q, (j + 1) * 480), i0 = j * 480; for (let i = i0; i < z; i += 2) s += G[i] * G[i] + D[i] * D[i]; const on = s / Math.max(1, z - i0) > 6e-5 ? 1 : 0; p += (on - p) * (on ? .09 : .012); mots[j + 1] = p; } parle = p; }
        if (fin <= de) continue; const s = await voixDe(e, de - a, fin - de); e.f.forEach(f => f(s)); const d = de - m, bal = (x.bal || 0) / 100, kg = Math.min(1, 1 - bal), kd = Math.min(1, 1 + bal), w = x.bas ? x.bas / 100 : 0;
        for (let i = 0, l = fin - de; i < l; i += MIET) { const z = Math.min(MIET, l - i), g0 = gain(x, (de - a + i) / TAUX), g1 = gain(x, (de - a + i + z) / TAUX), u = (d + i) / 480, j = u | 0, baisse = w ? 1 - w * (mots[j] + (mots[Math.min(M, j + 1)] - mots[j]) * (u - j)) : 1; for (let k = 0; k < z; k++) { const g = (g0 + (g1 - g0) * k / z) * baisse; G[d + i + k] += s[0][i + k] * g * kg; D[d + i + k] += s[1][i + k] * g * kd; } }
      }
      const vg = o.vol == null ? 1 : o.vol / 100; if (vg !== 1 || o.fe || o.fs) for (let i = 0; i < q; i += MIET) { const f = k => vg * (o.fe ? doux((m + k) / TAUX / o.fe) : 1) * (o.fs ? doux((o.duree - (m + k) / TAUX) / o.fs) : 1), z = Math.min(MIET, q - i), g0 = f(i), g1 = f(i + z); for (let k = 0; k < z; k++) { const g = g0 + (g1 - g0) * k / z; G[i + k] *= g; D[i + k] *= g; } }
      m += q; return [G, D];
    }
    return {
      async suite(q) {                // rien ne dépasse : juste avant un son trop fort, tout se baisse un peu (« limiteur »)
        const neuf = await brut(q + (queue ? 0 : AVANCE)), T = [0, 1].map(c => { const r = new Float32Array(q + AVANCE); if (queue) { r.set(queue[c]); r.set(neuf[c], AVANCE); } else r.set(neuf[c]); return r; }); queue = T.map(x => x.slice(q)); n += q;
        let haut = 0; for (let i = 0; i < T[0].length; i++) { const a = Math.abs(T[0][i]), b = Math.abs(T[1][i]); if (a > haut) haut = a; if (b > haut) haut = b; } if (haut <= PLAFOND && serrage > .9995) { serrage = 1; return T.map(x => x.subarray(0, q)); }
        const N = q + AVANCE, veut = new Float32Array(N), pile = new Int32Array(N); for (let i = 0; i < N; i++) { const p = Math.max(Math.abs(T[0][i]), Math.abs(T[1][i])); veut[i] = p > PLAFOND ? PLAFOND / p : 1; } let a = 0, z = 0, j = 0; const at = 1 - Math.exp(-6 / AVANCE), re = 1 - Math.exp(-1 / (.12 * TAUX));
        for (let i = 0; i < q; i++) { for (; j <= i + AVANCE - 1 && j < N; j++) { while (z > a && veut[pile[z - 1]] >= veut[j]) z--; pile[z++] = j; } while (pile[a] < i) a++; const v = veut[pile[a]]; serrage += (v - serrage) * (v < serrage ? at : re); T[0][i] = borne(T[0][i] * serrage, -1, 1); T[1][i] = borne(T[1][i] * serrage, -1, 1); }
        return T.map(x => x.subarray(0, q));
      },
      get t() { return n / TAUX; },
    };
  }

  /* ---------- écouter ---------- */
  function ecoute() {
    let ac = null, tour = 0, noeuds = [], etat = null; const maintenant = () => performance.now() / 1000;
    const coupe = (quand, l) => { l.forEach(x => { try { x.v.gain.setValueAtTime(1, quand); x.v.gain.linearRampToValueAtTime(0, quand + .012); x.n.stop(quand + .02); } catch (e) {} }); };
    async function joue(voix, t, o) { // rend l'instant où ça part ; la suite se prépare toute seule
      const moi = ++tour, vieux = noeuds, suivi = etat; noeuds = []; const mel = melangeur(voix, t, o), muet = !voix.length; let un = null;
      if (!muet) {
        if (!ac) ac = new AudioContext({ sampleRate: TAUX, latencyHint: "interactive" }); if (ac.state !== "running") await Promise.race([ac.resume().catch(() => {}), new Promise(f => setTimeout(f, 500))]);
        un = await mel.suite(12000); if (moi !== tour) return null;
      }
      if (muet || ac.state !== "running") { if (suivi && suivi.son) coupe(ac.currentTime, vieux); etat = { son: false, t, p0: maintenant() }; return t; }      // rien à entendre, ou le navigateur refuse le son : l'horloge de l'ordinateur suffit
      const t0 = ac.currentTime + .06; coupe(t0, vieux); etat = { son: true, t, t0, dec: null }; let quand = t0;
      const pose = l => { const b = ac.createBuffer(2, l[0].length, TAUX); b.copyToChannel(l[0], 0); b.copyToChannel(l[1], 1); const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.connect(v).connect(ac.destination); const r = ac.currentTime - quand; if (r > 0) s.start(0, r); else s.start(quand); const x = { n: s, v }; noeuds.push(x); s.onended = () => { noeuds = noeuds.filter(y => y !== x); }; quand += l[0].length / TAUX; }; pose(un);
      (async () => { while (moi === tour) { if (quand - ac.currentTime > .7) { await new Promise(f => setTimeout(f, 90)); continue; } const l = await mel.suite(12000); if (moi === tour) pose(l); } })();
      return t;
    }
    return {
      joue, arrete() { tour++; if (ac) coupe(ac.currentTime, noeuds); noeuds = []; etat = null; },
      temps() {                       // où en est le film, à l'oreille
        if (!etat) return null; if (!etat.son) return etat.t + maintenant() - etat.p0; const brut = ac.currentTime - etat.t0 - (ac.outputLatency || ac.baseLatency || 0), p = maintenant(); if (etat.dec == null || Math.abs(p - etat.dec - brut) > .06) etat.dec = p - brut; else etat.dec += (p - etat.dec - brut) * .04; return etat.t + Math.max(0, p - etat.dec);
      },
      ferme() { this.arrete(); if (ac) ac.close().catch(() => {}); ac = null; }, get sonne() { return !!(etat && etat.son); },
    };
  }
  return { ouvre, melangeur, ecoute, relit, TAUX };
})();
