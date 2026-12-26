/* Origami Atelier : fabriquer une vidéo MP4 (H.264 et AAC) que tous les navigateurs lisent, avec l'encodeur vidéo de l'ordinateur (WebCodecs).
   La version web de FilmCraft ne sait pas sortir un mp4 : elle rend ses images dans un .mov (une photo par image) et son son dans un .m4a, relus ici boîte par boîte.
   mp4Lis(octets) → ses pistes ; mp4Encodeur({ largeur, hauteur, num, den, debit }) → { image(source), fin() → piste vidéo, arrete() } ;
   mp4Ecris(pistes) → le fichier (Blob), son sommaire au début : la vidéo se lance avant d'être entièrement arrivée. Rien ne s'affiche ici : voir ateliers.js. */
"use strict";
const { mp4Lis, mp4Ecris, mp4Encodeur } = (() => {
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
    const secondes = p => Math.max(0, Math.round((p.duree - (p.debut || 0)) / p.echelle * BASE)), duree = Math.max(...pistes.map(secondes));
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
  async function mp4Encodeur({ largeur, hauteur, num, den, debit }) {      // num / den : images par seconde (30000 / 1001 pour 29,97)
    if (typeof VideoEncoder === "undefined") throw new Error("cet ordinateur est trop ancien pour fabriquer une vidéo ici");
    const ips = num / den, carres = Math.ceil(largeur / 16) * Math.ceil(hauteur / 16), niveau = [[3600, 108000, "1f"], [5120, 216000, "20"], [8192, 245760, "28"], [8704, 522240, "2a"], [22080, 589824, "32"], [36864, 983040, "33"], [Infinity, Infinity, "34"]].find(n => carres <= n[0] && carres * ips <= n[1])[2];
    let conf = null;
    for (const profil of ["6400", "4d00", "42e0"]) {
      const c = { codec: "avc1." + profil + niveau, width: largeur, height: hauteur, bitrate: Math.round(debit), framerate: ips, avc: { format: "avc" }, latencyMode: "quality" };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { conf = c; break; } } catch (e) {}
    }
    if (!conf) throw new Error("cet ordinateur ne sait pas fabriquer une vidéo de cette taille");
    const pas = num >= 1000 ? den : den * 1000, echelle = num >= 1000 ? num : num * 1000, tous = [], repere = Math.max(1, Math.round(ips * 2)); let n = 0, fiche = null, panne = null;
    const temps = i => Math.round(i * 1e6 / ips), enc = new VideoEncoder({
      output: (m, info) => { if (info && info.decoderConfig && info.decoderConfig.description) fiche = fiche || info.decoderConfig; const o = new Uint8Array(m.byteLength); m.copyTo(o); tous.push({ o, i: Math.round(m.timestamp * ips / 1e6), cle: m.type === "key" }); },
      error: e => { panne = e; },
    });
    enc.configure(conf); const menteur = await ment(conf);
    const t = document.createElement("canvas"); t.width = largeur; t.height = hauteur;
    const x = t.getContext("2d", { alpha: false, willReadFrequently: true }), yuv = new Uint8Array(largeur * hauteur * 3 / 2); x.imageSmoothingQuality = "high";
    const verifie = () => { if (panne) throw new Error("l'encodeur vidéo de l'ordinateur s'est arrêté (" + panne.message + ")"); };
    return {
      async image(source) {           // une image de plus, dans l'ordre ; une image clé toutes les deux secondes, pour se déplacer dans la vidéo
        while (enc.encodeQueueSize > 8 && !panne) await new Promise(f => setTimeout(f, 3));
        verifie();
        x.drawImage(source, 0, 0, largeur, hauteur); enVideo(x.getImageData(0, 0, largeur, hauteur).data, largeur, hauteur, yuv);
        const f = trame(yuv, largeur, hauteur, temps(n), temps(1));
        try { enc.encode(f, { keyFrame: n % repere === 0 }); } finally { f.close(); }
        n++;
      },
      async fin() {
        verifie(); await enc.flush(); verifie(); enc.close();
        if (!fiche || tous.length !== n) throw new Error("l'encodeur vidéo de l'ordinateur n'a pas tout rendu");
        const retard = Math.max(0, ...tous.map((x, k) => k - x.i));      // des images peuvent sortir dans un autre ordre que celui où elles se voient
        return { sorte: "video", largeur, hauteur, echelle, entree: avc1(fiche, largeur, hauteur, menteur), debut: retard * pas, echantillons: tous.map((x, k) => ({ o: x.o, d: pas, c: (x.i - k + retard) * pas, cle: x.cle })) };
      },
      arrete() { try { enc.close(); } catch (e) {} },
    };
  }
  return { mp4Lis, mp4Ecris, mp4Encodeur };
})();
