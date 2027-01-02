/* Origami Atelier : fabriquer une vidéo MP4 (H.264 et AAC) que tous les navigateurs lisent, avec l'encodeur vidéo de l'ordinateur (WebCodecs).
   La version web de FilmCraft ne sait pas sortir un mp4 : elle rend ses images dans un .mov (une photo par image) et son son dans un .m4a, relus ici boîte par boîte.
   mp4Lis(octets) → ses pistes ; mp4Encodeur({ largeur, hauteur, num, den, debit, cles }) → { image(source), yuv(octets), fin() → piste vidéo, arrete() } ; mp4PisteSon(…) → une piste de son en aac ;
   mp4Ecris(pistes) → le fichier (Blob), son sommaire au début : la vidéo se lance avant d'être entièrement arrivée. Rien ne s'affiche ici : voir ateliers.js.
   mp4Ouvre(lecteur) → le sommaire d'un mp4 ou d'un mov, même de plusieurs Go : où est chaque image, à quel instant, et la fiche que le décodeur de l'ordinateur attend (voir studio-film.js). */
"use strict";
const { mp4Lis, mp4Ouvre, mp4Ecris, mp4Encodeur, mp4PisteSon } = (() => {
  /* ---------- lire ---------- */
  function mp4Lis(octets) {           // rend [{ sorte: "video" ou "son", echelle, entree, debut, echantillons: [{ o, d }] }]
    const u = octets instanceof Uint8Array ? octets : new Uint8Array(octets), v = new DataView(u.buffer, u.byteOffset, u.byteLength), gros = p => Number(v.getBigUint64(p));
    const boites = (a, b) => {
      const l = [];
      while (a + 8 <= b) {
        let t = v.getUint32(a), e = 8;
        if (t === 1) { t = gros(a + 8); e = 16; } else if (!t) t = b - a;
        if (t < e || a + t > b) break;
        l.push({ n: String.fromCharCode(...u.subarray(a + 4, a + 8)), a: a + e, b: a + t }); a += t;
      }
      return l;
    };
    const dans = (x, ...noms) => noms.reduce((y, n) => y && boites(y.a, y.b).find(z => z.n === n), x);
    const moov = boites(0, u.length).find(x => x.n === "moov");
    if (!moov) throw new Error("cette vidéo ne se lit pas");
    return boites(moov.a, moov.b).filter(x => x.n === "trak").map(t => {
      const mdia = dans(t, "mdia"), stbl = dans(mdia, "minf", "stbl"), tete = dans(mdia, "mdhd"), genre = dans(mdia, "hdlr"), elst = dans(t, "edts", "elst");
      const table = (n, pas, lis) => { const x = dans(stbl, n), l = []; if (x) for (let i = 0, nb = v.getUint32(x.a + 4); i < nb; i++) l.push(lis(x.a + 8 + i * pas)); return l; };
      const stsz = dans(stbl, "stsz"), meme = v.getUint32(stsz.a + 4), nb = v.getUint32(stsz.a + 8), entrees = dans(stbl, "stsd");
      const places = table("stco", 4, p => v.getUint32(p)).concat(table("co64", 8, gros)), parPlace = table("stsc", 12, p => [v.getUint32(p), v.getUint32(p + 4)]), durees = table("stts", 8, p => [v.getUint32(p), v.getUint32(p + 4)]);
      const echantillons = []; let i = 0, s = 0, d = 0, reste = durees.length ? durees[0][0] : 0;
      places.forEach((p, n) => {
        while (s + 1 < parPlace.length && parPlace[s + 1][0] <= n + 1) s++;
        for (let k = 0; k < parPlace[s][1] && i < nb; k++, i++) {
          while (!reste && d + 1 < durees.length) reste = durees[++d][0];
          const o = meme || v.getUint32(stsz.a + 12 + i * 4); echantillons.push({ o: u.subarray(p, p + o), d: durees[d][1] }); p += o; reste--;
        }
      });
      const sorte = { vide: "video", soun: "son" }[String.fromCharCode(...u.subarray(genre.a + 8, genre.a + 12))] || "";
      let debut = 0; if (elst) { const w = u[elst.a] === 1, n = v.getUint32(elst.a + 4); for (let k = 0; k < n; k++) { const x = w ? Number(v.getBigInt64(elst.a + 16 + k * 20)) : v.getInt32(elst.a + 12 + k * 12); if (x >= 0) { debut = x; break; } } }      // l'encodeur du son commence par un peu de silence, à sauter
      const taille = v.getUint32(entrees.a + 8);
      return { sorte, echelle: v.getUint32(tete.a + (u[tete.a] === 1 ? 20 : 12)), entree: u.slice(entrees.a + 8, entrees.a + 8 + taille), debut, echantillons };
    }).filter(p => p.sorte && p.echantillons.length);
  }

  /* ---------- le sommaire d'une longue vidéo ----------
     lecteur : { taille, lis(a, b) → les octets de a à b }. Rend { duree, pistes }, ou rien si ce n'est ni un mp4 ni un mov. Une piste :
     { sorte: "video" ou "son", format ("avc1", "hvc1", "mp4a", "sowt"…), codec et fiche (pour le décodeur), entree, echelle, duree,
       n, o, t (où est chaque échantillon, et combien d'octets), pts, d (son instant et sa durée, en secondes), cle (1 : image entière), ordre (les échantillons dans l'ordre où ils se voient),
       l, h (ce qui se voit, avant les quarts de tour), q (quarts de tour à faire), ips, hdr ; taux, voies, bits, trame (octets par instant, pour un son non compressé) } */
  const mot = (u, p) => String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]), vueDe = u => new DataView(u.buffer, u.byteOffset, u.byteLength), deux = n => n.toString(16).padStart(2, "0");
  function fichesVideo(f, u, l) {     // le nom du codec, tel que le décodeur le demande, et sa fiche ; l : les boîtes de l'entrée
    const c = n => { const x = l.find(y => y.n === n); return x && u.slice(x.a, x.b); }, a = c("avcC"), h = c("hvcC"), v1 = c("av1C"), v9 = c("vpcC");
    if (a) return { codec: `${f === "avc3" ? "avc3" : "avc1"}.${deux(a[1])}${deux(a[2])}${deux(a[3])}`, fiche: a };
    if (h) { let r = 0, x = vueDe(h).getUint32(2); for (let i = 0; i < 32; i++) { r = r * 2 + (x & 1); x >>>= 1; } const k = [...h.subarray(6, 12)]; while (k.length && !k[k.length - 1]) k.pop(); return { codec: `${f === "hev1" ? "hev1" : "hvc1"}.${["", "A", "B", "C"][h[1] >> 6]}${h[1] & 31}.${r.toString(16).toUpperCase()}.${h[1] >> 5 & 1 ? "H" : "L"}${h[12]}${k.map(o => "." + o.toString(16).toUpperCase()).join("")}`, fiche: h }; }
    if (v1) return { codec: `av01.${v1[1] >> 5}.${String(v1[1] & 31).padStart(2, "0")}${v1[2] >> 7 ? "H" : "M"}.${v1[2] >> 6 & 1 ? (v1[2] >> 5 & 1 ? 12 : 10) : "08"}` };
    if (v9) return { codec: `vp09.${[v9[4], v9[5], v9[6] >> 4].map(n => String(n).padStart(2, "0")).join(".")}` };
    return {};
  }
  function fichesSon(f, u, e, fin) {  // u : le sommaire ; e : où commence l'entrée
    const v = vueDe(u), ver = v.getUint16(e + 16), s = { voies: v.getUint16(e + 24), bits: v.getUint16(e + 26), taux: v.getUint32(e + 32) / 65536 }; let d = e + 36, flottant = f === "fl32" || f === "fl64", grand = f !== "sowt";
    if (ver === 1) d += 16; else if (ver === 2) { s.taux = v.getFloat64(e + 40); s.voies = v.getUint32(e + 48); s.bits = v.getUint32(e + 56); const k = v.getUint32(e + 60); flottant = !!(k & 1); grand = !!(k & 2); d = e + 72; }
    if (/^(sowt|twos|in24|in32|fl32|fl64|lpcm|raw )$/.test(f)) { s.bits = { in24: 24, in32: 32, fl32: 32, fl64: 64, "raw ": 8 }[f] || s.bits || 16; s.brut = { flottant, grand, sansSigne: f === "raw " }; s.trame = s.voies * s.bits / 8; for (let i = d; i + 14 <= fin; i++) if (mot(u, i) === "enda") { s.brut.grand = !v.getUint16(i + 4); break; } return s; }
    for (let i = d; i + 12 < fin; i++) if (mot(u, i) === "esds") {      // la fiche de l'aac est au fond d'une suite de petites boîtes
      const b = Math.min(fin, i - 4 + v.getUint32(i - 4)); let p = i + 8; const pas = () => { let n = 0, o; do { o = u[p++]; n = n * 128 + (o & 127); } while (o & 128 && p < b); return n; };
      while (p < b) { const t = u[p++], n = pas(); if (t === 3) { const k = u[p + 2]; p += 3 + (k & 128 ? 2 : 0) + (k & 64 ? 1 + u[p + 3] : 0) + (k & 32 ? 2 : 0); } else if (t === 4) { s.objet = u[p]; p += 13; } else { if (t === 5) s.fiche = u.slice(p, p + n); p += n; } }
      s.esds = u.slice(i - 4, b); break;
    }
    if (s.fiche && s.fiche.length > 1) { const k = s.fiche, x = ((k[0] & 7) << 1) | (k[1] >> 7), c = k[1] >> 3 & 15, T = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350]; if (k[0] >> 3 !== 31) { if (T[x]) s.taux = T[x]; if (c) s.voies = c === 7 ? 8 : c; } s.codec = "mp4a.40." + (k[0] >> 3); }
    return s;
  }
  async function mp4Ouvre(lec) {
    const T = lec.taille, grand = (v, p) => Number(v.getBigUint64(p)), moofs = []; let p = 0, moov = null, morcele = null;
    const liste = (u, a, b) => { const v = vueDe(u), l = []; while (a + 8 <= b) { let t = v.getUint32(a), e = 8; if (t === 1) { t = grand(v, a + 8); e = 16; } else if (!t) t = b - a; if (t < e) break; l.push({ n: mot(u, a + 4), a: a + e, b: Math.min(b, a + t) }); a += t; } return l; };
    while (p + 16 <= T && !(moov && !morcele)) {      // d'une boîte à l'autre : les images elles-mêmes ne se lisent pas
      const u = await lec.lis(p, p + 16), v = vueDe(u), n = mot(u, 4); let t = v.getUint32(0), e = 8; if (!p && !/^(ftyp|moov|mdat|free|skip|wide|pnot|styp|uuid)$/.test(n)) return null;
      if (t === 1) { t = grand(v, 8); e = 16; } else if (!t) t = T - p; if (t < e) break; const fin = Math.min(T, p + t);
      if (n === "moov") { moov = await lec.lis(p + e, fin); morcele = liste(moov, 0, moov.length).find(x => x.n === "mvex"); } else if (n === "moof") moofs.push([p, await lec.lis(p, fin)]);
      p += t;
    }
    if (!moov) throw new Error("cette vidéo n'est pas entière : son sommaire manque");
    const u = moov, v = vueDe(u), L = liste(u, 0, u.length), dans = (x, ...noms) => noms.reduce((y, n) => y && liste(u, y.a, y.b).find(z => z.n === n), x), mvhd = L.find(x => x.n === "mvhd"), tempo = mvhd ? v.getUint32(mvhd.a + (u[mvhd.a] === 1 ? 20 : 12)) : 1000;
    const parDefaut = {}; if (morcele) liste(u, morcele.a, morcele.b).forEach(x => { if (x.n === "trex") parDefaut[v.getUint32(x.a + 4)] = { d: v.getUint32(x.a + 12), t: v.getUint32(x.a + 16), f: v.getUint32(x.a + 20) }; });
    const pistes = L.filter(x => x.n === "trak").map(trak => {
      const tkhd = dans(trak, "tkhd"), mdia = dans(trak, "mdia"), mdhd = dans(mdia, "mdhd"), hdlr = dans(mdia, "hdlr"), stbl = dans(mdia, "minf", "stbl"), stsd = dans(stbl, "stsd"); if (!tkhd || !mdhd || !hdlr || !stsd || !v.getUint32(stsd.a + 4)) return null;
      const sorte = { vide: "video", soun: "son" }[mot(u, hdlr.a + 8)]; if (!sorte) return null; const long = u[tkhd.a] === 1, id = v.getUint32(tkhd.a + (long ? 20 : 12)), echelle = v.getUint32(mdhd.a + (u[mdhd.a] === 1 ? 20 : 12)) || 1;
      const e = stsd.a + 8, fe = e + v.getUint32(e), format = mot(u, e + 4), P = { sorte, id, format, echelle, entree: u.slice(e, fe) };
      if (sorte === "video") {
        const l = liste(u, e + 86, fe), m = tkhd.a + (long ? 52 : 40), a = v.getInt32(m) / 65536, b = v.getInt32(m + 4) / 65536, c = l.find(x => x.n === "colr" && /^ncl[xc]$/.test(mot(u, x.a))); P.cl = v.getUint16(e + 32); P.ch = v.getUint16(e + 34); P.l = v.getUint32(m + 36) / 65536 || P.cl; P.h = v.getUint32(m + 40) / 65536 || P.ch;
        P.q = Math.abs(a) >= Math.abs(b) ? (a < 0 ? 2 : 0) : b > 0 ? 1 : 3; P.hdr = !!c && [16, 18].includes(v.getUint16(c.a + 6)); Object.assign(P, fichesVideo(format, u, l));
      } else Object.assign(P, fichesSon(format, u, e, fe));
      /* où est chaque échantillon, et quand */
      const nb = x => x ? v.getUint32(x.a + 4) : 0, z = dans(stbl, "stsz"), co = dans(stbl, "stco"), c8 = dans(stbl, "co64"), sc = dans(stbl, "stsc"), nsc = nb(sc), nbp = nb(co || c8), meme = z ? v.getUint32(z.a + 4) : 0, place = k => co ? v.getUint32(co.a + 8 + k * 4) : grand(v, c8.a + 8 + k * 8), par = s => v.getUint32(sc.a + 12 + s * 12);
      const brut = P.trame, n = !z ? 0 : brut ? nbp : v.getUint32(z.a + 8); let o = new Float64Array(n), t = new Uint32Array(n), dts = new Float64Array(n), du = new Float64Array(n), cts = null, cle = new Uint8Array(n), i = 0, s = 0, q = 0;
      for (let k = 0; k < nbp && i < n; k++) { while (s + 1 < nsc && v.getUint32(sc.a + 8 + (s + 1) * 12) <= k + 1) s++; let a = place(k), j = par(s); if (brut) { o[i] = a; du[i] = j; t[i++] = j * brut; continue; } for (; j-- && i < n; i++) { t[i] = meme || v.getUint32(z.a + 12 + i * 4); o[i] = a; a += t[i]; } }      // un son non compressé : un morceau entier à la fois
      const faits = i, tts = dans(stbl, "stts"), ctt = dans(stbl, "ctts"), sts = dans(stbl, "stss"); if (!brut) for (let k = 0, j = 0; k < nb(tts) && j < n; k++) { const d = v.getUint32(tts.a + 12 + k * 8); for (let c = v.getUint32(tts.a + 8 + k * 8); c-- && j < n; j++) du[j] = d; }
      for (let j = 0; j < n; j++) { dts[j] = q; q += du[j]; } if (ctt) { cts = new Float64Array(n); for (let k = 0, j = 0; k < nb(ctt) && j < n; k++) { const d = v.getInt32(ctt.a + 12 + k * 8); for (let c = v.getUint32(ctt.a + 8 + k * 8); c-- && j < n; j++) cts[j] = d; } }
      if (sts) for (let k = 0; k < nb(sts); k++) { const j = v.getUint32(sts.a + 8 + k * 4) - 1; if (j < n) cle[j] = 1; } else cle.fill(1);
      if (morcele) {                  // en fragments : chacun dit ses échantillons
        const A = { o: [...o.subarray(0, faits)], t: [...t.subarray(0, faits)], dts: [...dts.subarray(0, faits)], du: [...du.subarray(0, faits)], c: cts ? [...cts.subarray(0, faits)] : new Array(faits).fill(0), cle: [...cle.subarray(0, faits)] };
        for (const [ou, f] of moofs) for (const x of liste(f, 8, f.length)) if (x.n === "traf") {
          const w = vueDe(f), l = liste(f, x.a, x.b), h = l.find(y => y.n === "tfhd"), dt = l.find(y => y.n === "tfdt"); if (!h || w.getUint32(h.a + 4) !== id) continue;
          const k = w.getUint32(h.a) & 0xffffff, D = Object.assign({ d: 0, t: 0, f: 0 }, parDefaut[id]); let y = h.a + 8, base = ou; if (k & 1) { base = grand(w, y); y += 8; } if (k & 2) y += 4; if (k & 8) { D.d = w.getUint32(y); y += 4; } if (k & 16) { D.t = w.getUint32(y); y += 4; } if (k & 32) D.f = w.getUint32(y);
          let quand = dt ? (f[dt.a] === 1 ? grand(w, dt.a + 4) : w.getUint32(dt.a + 4)) : A.dts.length ? A.dts[A.dts.length - 1] + A.du[A.du.length - 1] : 0, a = base;
          for (const r of l) if (r.n === "trun") {
            const g = w.getUint32(r.a) & 0xffffff, c = w.getUint32(r.a + 4); let z = r.a + 8, un = null; if (g & 1) { a = base + w.getInt32(z); z += 4; } if (g & 4) { un = w.getUint32(z); z += 4; }
            for (let j = 0; j < c; j++) { let d = D.d, m = D.t, b = j || un == null ? D.f : un, e = 0; if (g & 256) { d = w.getUint32(z); z += 4; } if (g & 512) { m = w.getUint32(z); z += 4; } if (g & 1024) { b = w.getUint32(z); z += 4; } if (g & 2048) { e = w.getInt32(z); z += 4; } A.o.push(a); A.t.push(m); A.dts.push(quand); A.du.push(d); A.c.push(e); A.cle.push(b & 0x10000 ? 0 : 1); a += m; quand += d; }
          }
        }
        o = Float64Array.from(A.o); t = Uint32Array.from(A.t); dts = Float64Array.from(A.dts); du = Float64Array.from(A.du); cts = Float64Array.from(A.c); cle = Uint8Array.from(A.cle);
      }
      const N = morcele ? o.length : faits; if (!N) return null; if (N < o.length) { o = o.subarray(0, N); t = t.subarray(0, N); dts = dts.subarray(0, N); du = du.subarray(0, N); cle = cle.subarray(0, N); }
      let debut = 0, vide = 0, bout = Infinity; const el = dans(trak, "edts", "elst"); if (el) { const w = u[el.a] === 1; for (let k = 0; k < nb(el); k++) { const a = el.a + 8 + k * (w ? 20 : 12), d = w ? grand(v, a) : v.getUint32(a), m = w ? Number(v.getBigInt64(a + 8)) : v.getInt32(a + 4); if (m < 0) { vide += d / tempo; continue; } debut = m; if (d && !morcele) bout = vide + d / tempo; break; } }      // la liste de montage : un départ en retard, un début à sauter
      const pts = new Float64Array(N), d = new Float64Array(N); let fin = 0; for (let j = 0; j < N; j++) { pts[j] = (dts[j] + (cts ? cts[j] : 0) - debut) / echelle + vide; d[j] = du[j] / echelle; fin = Math.max(fin, pts[j] + d[j]); }
      const ordre = Uint32Array.from({ length: N }, (_, j) => j); if (cts) ordre.sort((a, b) => pts[a] - pts[b]);
      if (sorte === "video") { const m = Array.from(d).sort((a, b) => a - b)[N >> 1], x = N > 1 && m ? 1 / m : 25, C = [24000 / 1001, 24, 25, 30000 / 1001, 30, 48, 50, 60000 / 1001, 60, 100, 120, 240]; P.ips = C.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); if (Math.abs(P.ips / x - 1) > .02) P.ips = x; }
      return Object.assign(P, { n: N, o, t, pts, d, cle, ordre, duree: Math.min(bout, fin), debut, retard: vide });
    }).filter(Boolean);
    return { pistes, duree: Math.max(0, ...pistes.map(x => x.duree)) };
  }

  /* ---------- écrire ---------- */
  const o16 = n => [n >>> 8 & 255, n & 255], o32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], lettres = s => [...s].map(c => c.charCodeAt(0));
  const colle = l => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let p = 0; l.forEach(x => { r.set(x, p); p += x.length; }); return r; };
  const boite = (nom, ...l) => { const c = colle(l.map(x => x instanceof Uint8Array ? x : Uint8Array.from(x))); return colle([o32(c.length + 8), lettres(nom), c]); };
  const table = l => { const r = new Uint8Array(l.length * 4), v = new DataView(r.buffer); l.forEach((x, i) => v.setUint32(i * 4, x)); return r; };
  const suites = l => { const r = []; l.forEach(x => { const d = r[r.length - 1]; if (d && d[1] === x) d[0]++; else r.push([1, x]); }); return r; };      // [1, 1, 1, 4] → [[3, 1], [1, 4]]
  const MATRICE = [].concat(o32(0x10000), o32(0), o32(0), o32(0), o32(0x10000), o32(0), o32(0), o32(0), o32(0x40000000)), BASE = 90000;      // BASE : l'horloge du film, en battements par seconde

  function mp4Ecris(pistes) {
    pistes = pistes.filter(p => p && p.echantillons.length);
    const morceaux = [];              // images et sons alternés toutes les demi-secondes : la lecture n'attend ni l'un ni l'autre
    pistes.forEach((p, n) => {
      let de = 0, t = 0, t0 = 0;
      p.echantillons.forEach((e, i) => { t += e.d; if (t - t0 >= p.echelle / 2 || i === p.echantillons.length - 1) { morceaux.push({ n, de, a: i + 1, t: t0 / p.echelle }); de = i + 1; t0 = t; } });
      p.duree = t;
    });
    morceaux.sort((a, b) => a.t - b.t || a.n - b.n);
    const ftyp = boite("ftyp", lettres("isom"), o32(512), lettres("isomiso2avc1mp41"));
    const secondes = p => Math.max(0, Math.round((p.utile == null ? p.duree - (p.debut || 0) : p.utile) / p.echelle * BASE)), duree = Math.max(...pistes.map(secondes));
    const sommaire = places => boite("moov",
      boite("mvhd", o32(0), o32(0), o32(0), o32(BASE), o32(duree), o32(0x10000), o16(0x100), o16(0), o32(0), o32(0), MATRICE, o32(0), o32(0), o32(0), o32(0), o32(0), o32(0), o32(pistes.length + 1)),
      ...pistes.map((p, n) => {
        const son = p.sorte === "son", miens = morceaux.filter(m => m.n === n), cles = son ? [] : p.echantillons.map((e, i) => e.cle ? i + 1 : 0).filter(Boolean), decale = p.echantillons.some(e => e.c), fixe = suites(p.echantillons.map(e => e.d)), par = [];
        miens.forEach((m, i) => { const k = m.a - m.de; if (!par.length || par[par.length - 1][1] !== k) par.push([i + 1, k, 1]); });
        return boite("trak",
          boite("tkhd", o32(3), o32(0), o32(0), o32(n + 1), o32(0), o32(secondes(p)), o32(0), o32(0), o16(0), o16(0), o16(son ? 0x100 : 0), o16(0), MATRICE, o16(p.largeur || 0), o16(0), o16(p.hauteur || 0), o16(0)),
          boite("edts", boite("elst", o32(0), o32(1), o32(secondes(p)), o32(p.debut || 0), o32(0x10000))),
          boite("mdia",
            boite("mdhd", o32(0), o32(0), o32(0), o32(p.echelle), o32(p.duree), o16(0x55c4), o16(0)),
            boite("hdlr", o32(0), o32(0), lettres(son ? "soun" : "vide"), o32(0), o32(0), o32(0), lettres(son ? "Son" : "Image"), [0]),
            boite("minf",
              son ? boite("smhd", o32(0), o32(0)) : boite("vmhd", o32(1), o32(0), o32(0)),
              boite("dinf", boite("dref", o32(0), o32(1), boite("url ", o32(1)))),
              boite("stbl",
                boite("stsd", o32(0), o32(1), p.entree),
                boite("stts", o32(0), o32(fixe.length), table(fixe.flat())),
                ...(decale ? [suites(p.echantillons.map(e => e.c || 0))].map(l => boite("ctts", o32(0), o32(l.length), table(l.flat()))) : []),
                ...(son || cles.length === p.echantillons.length ? [] : [boite("stss", o32(0), o32(cles.length), table(cles))]),
                boite("stsc", o32(0), o32(par.length), table(par.flat())),
                boite("stsz", o32(0), o32(0), o32(p.echantillons.length), table(p.echantillons.map(e => e.o.length))),
                boite("stco", o32(0), o32(miens.length), table(miens.map(m => places.get(m) || 0)))))));
      }));
    const places = new Map(), corps = []; let p = ftyp.length + sommaire(places).length + 8, total = 8;
    morceaux.forEach(m => { places.set(m, p); for (let i = m.de; i < m.a; i++) { const o = pistes[m.n].echantillons[i].o; corps.push(o); p += o.length; total += o.length; } });
    if (p > 4e9) throw new Error("cette vidéo est trop longue");
    return new Blob([ftyp, sommaire(places), Uint8Array.from(o32(total).concat(lettres("mdat"))), ...corps], { type: "video/mp4" });
  }

  /* ---------- encoder les images ---------- */
  const COULEURS = { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false };      // celles des images données à l'encodeur
  function fiche709(fiche, menteur) { // la fiche H.264 (« avcC ») et ce qu'elle dit des couleurs : BT.709, et la plage « télé » quand l'encodeur annonce l'autre à tort ; rend { fiche, plein }
    const n = fiche[6] << 8 | fiche[7], nu = [], sort = []; let z = 0, p = 8;
    for (const o of fiche.subarray(8, 8 + n)) { if (z > 1 && o === 3) { z = 0; continue; } nu.push(o); z = o ? 0 : z + 1; }      // un 3 glissé après deux zéros ne compte pas
    const bit = () => nu[p >> 3] >> 7 - (p++ & 7) & 1, b = k => { let x = 0; while (k--) x = x * 2 + bit(); return x; }, ue = () => { let k = 0; while (k < 32 && !bit()) k++; return 2 ** k - 1 + b(k); }, se = () => { const x = ue(); return x & 1 ? (x + 1) / 2 : -x / 2; };
    const met = (k, v) => { while (k--) { const m = 128 >> (p & 7); nu[p >> 3] = v >> k & 1 ? nu[p >> 3] | m : nu[p >> 3] & ~m; p++; } };
    const profil = b(8); b(16); ue();
    if ([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134, 135].includes(profil)) {
      const c = ue(); if (c === 3) bit(); ue(); ue(); bit();
      if (bit()) for (let i = 0; i < (c === 3 ? 12 : 8); i++) if (bit()) for (let j = 0, a = 8, s = 8; j < (i < 6 ? 16 : 64); j++) { if (s) s = (a + se() + 256) % 256; a = s || a; }
    }
    ue(); const ordre = ue(); if (!ordre) ue(); else if (ordre === 1) { bit(); se(); se(); for (let k = ue(); k--;) se(); }
    ue(); bit(); ue(); ue(); if (!bit()) bit(); bit(); if (bit()) for (let k = 4; k--;) ue();
    if (!bit()) return { fiche, plein: false };
    if (bit() && b(8) === 255) b(32); if (bit()) bit();
    if (!bit()) return { fiche, plein: false };
    b(3); const plein = !!bit() && !menteur; p--; met(1, +plein); if (bit()) met(24, 0x010101);
    z = 0; for (const o of nu) { if (z > 1 && o < 4) { sort.push(3); z = 0; } sort.push(o); z = o ? 0 : z + 1; }
    return { fiche: colle([fiche.subarray(0, 6), o16(sort.length), sort, fiche.subarray(8 + n)]), plein };
  }
  function avc1(conf, l, h, menteur) {      // la fiche de la piste : taille, réglages du décodeur, couleurs
    const d = conf.description, c = fiche709(new Uint8Array(d.buffer || d, d.byteOffset || 0, d.byteLength), menteur);
    return boite("avc1", o32(0), o16(0), o16(1), o32(0), o32(0), o32(0), o32(0), o16(l), o16(h), o32(0x480000), o32(0x480000), o32(0), o16(1), new Uint8Array(32), o16(24), o16(0xffff), boite("avcC", c.fiche), boite("colr", lettres("nclx"), o16(1), o16(1), o16(1), [c.plein ? 128 : 0]));
  }
  const trame = (yuv, l, h, t, d) => new VideoFrame(yuv, { format: "I420", codedWidth: l, codedHeight: h, timestamp: t, duration: d, colorSpace: COULEURS });
  async function ment(conf) {         // l'encodeur de Safari range nos images telles quelles, mais les annonce en « plage entière » : la vidéo sortirait terne. Une image noire et blanche, encodée puis relue, le dit : le noir n'y est plus noir
    const l = conf.width, h = conf.height, u = new Uint8Array(l * h * 3 / 2).fill(128); for (let y = 0; y < h; y++) u.fill(16, y * l, y * l + l / 2).fill(235, y * l + l / 2, y * l + l);
    let o = null, fiche = null, vue = null, enc = null, dec = null;
    try {
      enc = new VideoEncoder({ output: (m, i) => { if (o) return; o = new Uint8Array(m.byteLength); m.copyTo(o); fiche = i.decoderConfig.description; }, error() {} }); enc.configure(conf);
      const f = trame(u, l, h, 0, 40000); enc.encode(f, { keyFrame: true }); f.close(); await enc.flush();
      dec = new VideoDecoder({ output: x => { if (vue) x.close(); else vue = x; }, error() {} }); dec.configure({ codec: conf.codec, description: fiche }); dec.decode(new EncodedVideoChunk({ type: "key", timestamp: 0, data: o })); await dec.flush();
      const lu = new Uint8Array(vue.allocationSize()), p = (await vue.copyTo(lu))[0], rouge = /^(RGB|BGR)/.test(vue.format);
      return (rouge || vue.colorSpace.fullRange) && lu[p.offset + (h >> 1) * p.stride + (l >> 2) * (rouge ? 4 : 1)] > 8;
    } catch (e) { return true; } finally { [enc, dec, vue].forEach(x => { try { x.close(); } catch (e) {} }); }
  }
  function enVideo(d, l, h, r) {      // les couleurs de l'écran (rouge, vert, bleu) deviennent celles de la vidéo (BT.709, plage « télé »). Fait ici plutôt que par l'encodeur : chaque navigateur a sa façon, et la vidéo sortirait plus claire que l'original
    const L = l / 2, U = l * h, V = U + L * h / 2;
    for (let y = 0, p = 0, c = 0; y < h; y += 2) for (let x = 0, q = p + l * 4, k = y * l, m = k + l; x < l; x += 2, p += 8, q += 8, c++) {
      if (!x && y) { p = y * l * 4; q = p + l * 4; }
      const r0 = d[p], v0 = d[p + 1], b0 = d[p + 2], r1 = d[p + 4], v1 = d[p + 5], b1 = d[p + 6], r2 = d[q], v2 = d[q + 1], b2 = d[q + 2], r3 = d[q + 4], v3 = d[q + 5], b3 = d[q + 6];
      r[k++] = 11966 * r0 + 40254 * v0 + 4064 * b0 + 1081344 >> 16; r[k++] = 11966 * r1 + 40254 * v1 + 4064 * b1 + 1081344 >> 16;
      r[m++] = 11966 * r2 + 40254 * v2 + 4064 * b2 + 1081344 >> 16; r[m++] = 11966 * r3 + 40254 * v3 + 4064 * b3 + 1081344 >> 16;
      const R = r0 + r1 + r2 + r3, G = v0 + v1 + v2 + v3, B = b0 + b1 + b2 + b3;
      r[U + c] = 28784 * B - 6596 * R - 22188 * G + 33685504 >> 18; r[V + c] = 28784 * R - 26145 * G - 2639 * B + 33685504 >> 18;
    }
    return r;
  }
  async function mp4Encodeur({ largeur, hauteur, num, den, debit, cles }) {      // num / den : images par seconde (30000 / 1001 pour 29,97) ; cles : une image entière toutes les tant d'images (deux secondes, sauf avis contraire)
    if (typeof VideoEncoder === "undefined") throw new Error("cet ordinateur est trop ancien pour fabriquer une vidéo ici");
    const ips = num / den, carres = Math.ceil(largeur / 16) * Math.ceil(hauteur / 16), niveau = [[3600, 108000, "1f"], [5120, 216000, "20"], [8192, 245760, "28"], [8704, 522240, "2a"], [22080, 589824, "32"], [36864, 983040, "33"], [Infinity, Infinity, "34"]].find(n => carres <= n[0] && carres * ips <= n[1])[2];
    let conf = null;
    for (const profil of ["6400", "4d00", "42e0"]) {
      const c = { codec: "avc1." + profil + niveau, width: largeur, height: hauteur, bitrate: Math.round(debit), framerate: ips, avc: { format: "avc" }, latencyMode: "quality" };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { conf = c; break; } } catch (e) {}
    }
    if (!conf) throw new Error("cet ordinateur ne sait pas fabriquer une vidéo de cette taille");
    const pas = num >= 1000 ? den : den * 1000, echelle = num >= 1000 ? num : num * 1000, tous = [], repere = cles || Math.max(1, Math.round(ips * 2)); let n = 0, fiche = null, panne = null;
    const temps = i => Math.round(i * 1e6 / ips), enc = new VideoEncoder({
      output: (m, info) => { if (info && info.decoderConfig && info.decoderConfig.description) fiche = fiche || info.decoderConfig; const o = new Uint8Array(m.byteLength); m.copyTo(o); tous.push({ o, i: Math.round(m.timestamp * ips / 1e6), cle: m.type === "key" }); },
      error: e => { panne = e; },
    });
    enc.configure(conf); const menteur = await ment(conf);
    let x = null, place = null;
    const verifie = () => { if (panne) throw new Error("l'encodeur vidéo de l'ordinateur s'est arrêté (" + panne.message + ")"); };
    const libre = async () => { while (enc.encodeQueueSize > 8 && !panne) await new Promise(f => setTimeout(f, 3)); verifie(); };
    const pousse = o => { const f = trame(o, largeur, hauteur, temps(n), temps(1)); try { enc.encode(f, { keyFrame: n % repere === 0 }); } finally { f.close(); } n++; };
    return {
      async image(source) {           // une image de plus, dans l'ordre ; une image clé toutes les deux secondes, pour se déplacer dans la vidéo
        await libre();
        if (!x) { const t = document.createElement("canvas"); t.width = largeur; t.height = hauteur; x = t.getContext("2d", { alpha: false, willReadFrequently: true }); x.imageSmoothingQuality = "high"; place = new Uint8Array(largeur * hauteur * 3 / 2); }
        x.drawImage(source, 0, 0, largeur, hauteur); pousse(enVideo(x.getImageData(0, 0, largeur, hauteur).data, largeur, hauteur, place));
      },
      async yuv(octets) { await libre(); pousse(octets); },      // pareil, avec les couleurs déjà en YUV (I420, BT.709, plage « télé ») : la carte graphique fait le calcul bien plus vite (voir studio-film.js)
      async fin() {
        verifie(); await enc.flush(); verifie(); enc.close();
        if (!fiche || tous.length !== n) throw new Error("l'encodeur vidéo de l'ordinateur n'a pas tout rendu");
        const retard = Math.max(0, ...tous.map((x, k) => k - x.i));      // des images peuvent sortir dans un autre ordre que celui où elles se voient
        return { sorte: "video", largeur, hauteur, echelle, entree: avc1(fiche, largeur, hauteur, menteur), debut: retard * pas, echantillons: tous.map((x, k) => ({ o: x.o, d: pas, c: (x.i - k + retard) * pas, cle: x.cle })) };
      },
      arrete() { try { enc.close(); } catch (e) {} },
    };
  }
  function mp4PisteSon({ taux, voies, fiche, paquets, debut, debit, n }) {      // paquets : les sons aac, 1024 instants chacun ; fiche : l'« AudioSpecificConfig » (deux à cinq octets) ; debut : les instants à sauter au début ; n : combien en jouer ensuite
    const bloc = (t, ...l) => { const c = colle(l.map(x => x instanceof Uint8Array ? x : Uint8Array.from(x))); return colle([[t, 128 | c.length >> 21 & 127, 128 | c.length >> 14 & 127, 128 | c.length >> 7 & 127, c.length & 127], c]); }, gros = Math.max(...paquets.map(p => p.length));
    const esds = boite("esds", o32(0), bloc(3, o16(0), [0], bloc(4, [0x40, 0x15], o32(gros).slice(1), o32(debit), o32(debit), bloc(5, fiche)), bloc(6, [2])));
    return { sorte: "son", echelle: taux, debut, utile: n, echantillons: paquets.map(o => ({ o, d: 1024, c: 0, cle: true })), entree: boite("mp4a", o32(0), o16(0), o16(1), o32(0), o32(0), o16(voies), o16(16), o32(0), o16(taux), o16(0), esds) };
  }
  return { mp4Lis, mp4Ouvre, mp4Ecris, mp4Encodeur, mp4PisteSon };
})();
