/* Origami Atelier : le moteur de film du Studio vidéo. Il lit les vidéos image par image et leur son par morceaux, sans jamais charger un long fichier en entier. Rien ne vient du web, rien n'y part.
   StudioFilm.source({ url ou fichier, nom }) → S, une vidéo, un son ou une image :
     { sorte: "video", "son" ou "image", nom, l, h (telle qu'on la voit), duree, ips, n (combien d'images), rangDe(t) → le rang de l'image qu'on voit à cet instant, quandDe(rang) → son instant, son: ce qui lit son son, ou rien }
   StudioFilm.flux(S) → un fil d'images décodées : f.image(rang, { avance, arriere, joue, vitesse }) → { r, f: l'image } ou rien si une autre a été demandée entre-temps ; f.ferme()
     L'image rendue reste au flux : la copier (ou la donner à la carte graphique) avant d'en demander une autre.
   StudioFilm.plan(P) → où tombe chaque morceau du projet P dans le film : { l: [{ c: le morceau, i, de, a, d, te, ts (durées des passages avant et après) }], duree }
     P = { f: le film { r: sa forme (largeur / hauteur ; 0 : celle du premier morceau), ips, fe, fs: fondus du début et de la fin, fc: leur couleur, boucle: secondes fondues de la fin vers le début },
           c: [les morceaux : { id, s: la source, g: "video", "image" ou "fige", a, b (dans la source, en secondes), d (durée d'une image), v: vitesse, vc, vk, va : la vitesse qui change (studio-vitesse.js), inv: à l'envers, r: recette (studio-moteur.js), mv: le cadre qui bouge, p: passage vers le suivant, … }], t: [textes et images par-dessus], s: [sons] }
   StudioFilm.film(m, source) → F, qui dessine : m, le moteur (studio-moteur.js) ; source(id) → S.
     await F.prepare(plan, t, { joue, avance }) → la scène de cet instant, toutes ses images décodées ; F.compose(scene, L, H, o) → la surface finie ; F.montre(surface) → m.toile ; F.yuv(surface) → les octets pour l'encodeur (F.rgba(surface) : les points, pour un gif) ; F.prevois(plan, t) ouvre d'avance le morceau d'après
     Un morceau détouré (voir studio-vif.js) : F.vise() = le morceau qu'on est en train de détourer ; F.detoureTout(plan, ips) cherche d'avance la forme du sujet sur toutes les images du film, F.VF.etat() dit où il en est
   StudioFilm.voix(plan, source) → tout ce qui s'entend, pour StudioSon ; StudioFilm.son(plan, source, { debit, arret }) → la piste de son du fichier ; StudioFilm.sors(F, plan, o) → le mp4 ; StudioFilm.gif(F, plan, o) → l'image animée (gif.js)
   StudioFilm.bouge(morceau, u, cadre, image) → le cadre, u secondes après le début du morceau, quand il avance, recule ou suit quelqu'un (c.mv ; pour « Suivre quelqu'un », voir studio-suivi.js)
   Le sommaire des fichiers est lu par mp4Ouvre (mp4.js) ; ce que l'ordinateur ne sait pas décoder image par image passe par une balise <video>, plus lente. */
"use strict";
const StudioFilm = (() => {
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), attends = ms => new Promise(f => setTimeout(f, ms));

  /* ---------- un fichier, lu par morceaux ---------- */
  const PAGE = 1 << 20;
  async function lecteur(quoi) {      // un fichier, ou une adresse qui répond par morceaux ; si elle ne sait pas, tout d'un coup
    const pages = new Map(); let taille, lit, avant = -1;
    if (quoi instanceof Blob) { taille = quoi.size; lit = async (a, b) => new Uint8Array(await quoi.slice(a, b).arrayBuffer()); }
    else {
      const r = await fetch(quoi, { headers: { Range: "bytes=0-" + (PAGE - 1) } }), m = /\/(\d+)$/.exec(r.headers.get("Content-Range") || ""); if (!r.ok) throw new Error("ce fichier n'est plus là");
      if (r.status !== 206 || !m) return lecteur(await r.blob());
      taille = +m[1]; pages.set(0, Promise.resolve(new Uint8Array(await r.arrayBuffer())));
      lit = async (a, b) => { const x = await fetch(quoi, { headers: { Range: `bytes=${a}-${b - 1}` } }); if (x.status !== 206) throw new Error("la lecture du fichier s'est arrêtée"); return new Uint8Array(await x.arrayBuffer()); };
    }
    const page = n => { let p = pages.get(n); pages.delete(n); if (!p) { p = lit(n * PAGE, Math.min(taille, (n + 1) * PAGE)); p.catch(() => pages.delete(n)); } pages.set(n, p); while (pages.size > 16) pages.delete(pages.keys().next().value); return p; };
    return {
      taille, blob: quoi instanceof Blob ? quoi : null,
      async lis(a, b) {
        b = Math.min(b, taille); if (b <= a) return new Uint8Array(0); if (b - a > 6 * PAGE) return lit(a, b);
        const n = Math.floor(a / PAGE), k = Math.floor((b - 1) / PAGE), q = await page(n); if (n === avant + 1 && (k + 1) * PAGE < taille) page(k + 1); avant = n;      // à la suite : le morceau d'après se prépare
        if (n === k) return q.subarray(a - n * PAGE, b - n * PAGE);
        const r = new Uint8Array(b - a); for (let i = n; i <= k; i++) { const x = await page(i), d = i * PAGE; r.set(x.subarray(Math.max(0, a - d), b - d), Math.max(0, d - a)); } return r;
      },
    };
  }

  /* ---------- ouvrir une vidéo, un son ---------- */
  const sait = async c => { try { return typeof VideoDecoder !== "undefined" && (await VideoDecoder.isConfigSupported(c)).supported; } catch (e) { return false; } };
  async function source(q) {
    const lec = await lecteur(q.fichier || q.url), S = { nom: q.nom || "", lec, adresse: q.url || URL.createObjectURL(q.fichier), libere: !q.url, k: q.k, ouvreSon: () => S.ecoute || (S.ecoute = StudioSon.ouvre(S).then(x => S.son = x)) }, tete = await lec.lis(0, 16); let F = null;
    const debut = String.fromCharCode(...tete); if (IMAGE.test(debut) || /svg/i.test((q.fichier || {}).type) || /\.svg$/i.test(S.nom)) return parImage(S, q); if (/^(RIFF....WAVE|FORM....AIF|ID3|fLaC|OggS)/s.test(debut) || tete[0] === 255 && tete[1] >> 5 === 7) { S.sorte = "son"; const s = await S.ouvreSon(); if (s) { S.duree = s.duree; return S; } if (!debut.startsWith("OggS")) throw new Error("l'ordinateur ne sait pas lire ce son"); }
    if (/^(ftyp|moov|mdat|free|skip|wide|pnot|styp)$/.test(String.fromCharCode(...tete.subarray(4, 8)))) F = await mp4Ouvre(lec).catch(e => { S.souci = e.message; return null; });
    const p = F && F.pistes.filter(x => x.sorte === "video" && x.codec && x.n > 0).sort((a, b) => b.l * b.h * Math.min(b.n, 2) - a.l * a.h * Math.min(a.n, 2))[0], sons = F ? F.pistes.filter(x => x.sorte === "son") : [];
    if (F) S.pisteSon = sons[0] || null;
    if (p) {
      const conf = { codec: p.codec, codedWidth: p.cl, codedHeight: p.ch }; if (p.fiche) conf.description = p.fiche;
      S.sorte = "video"; S.piste = p; S.conf = conf; S.q = p.q; S.hdr = p.hdr; [S.l, S.h] = (p.q & 1 ? [p.h, p.l] : [p.l, p.h]).map(Math.round); S.ips = p.ips;
      const n = p.n, rang = S.rang = new Uint32Array(n), quand = S.quand = new Float64Array(n); for (let r = 0; r < n; r++) { rang[p.ordre[r]] = r; quand[r] = p.pts[p.ordre[r]]; }
      const jeu = S.jeu = Math.min(.002, .12 / p.ips); let a = 0, b = n - 1; while (a < n - 1 && quand[a + 1] <= jeu) a++; while (b > a && quand[b] >= p.duree - jeu) b--; S.premier = a; S.dernier = b; S.n = b - a + 1; S.duree = p.duree;
      S.rangDe = t => { t += jeu; let g = a, d = b; while (g < d) { const m = (g + d + 1) >> 1; if (quand[m] <= t) g = m; else d = m - 1; } return g; }; S.quandDe = r => Math.max(0, quand[borne(r, a, b)]);
      S.cleDe = r => { let k = p.ordre[r]; while (k > 0 && !(p.cle[k] && rang[k] <= r)) k--; return k; };      // l'image entière par où commencer pour voir celle-ci
      if (await sait(conf)) return S;
      S.souci = "codec";
    } else if (sons[0] && !F.pistes.some(x => x.sorte === "video")) { S.sorte = "son"; S.duree = sons[0].duree; return S; }
    return parBalise(S);
  }
  const IMAGE = /^(\xff\xd8\xff|\x89PNG|GIF8|BM|II\*\0|MM\0\*|RIFF....WEBP|....ftyp(heic|heix|heim|heis|hevc|hevx|mif1|msf1|avif|avis))/s;
  async function parImage(S, q) {     // une photo, un dessin : lue en grand, mais pas plus que le film ne saurait en montrer ; le fichier se relit quand la carte graphique a fait de la place
    let f = q.fichier || null; S.charge = async () => { f = f || await S.lec.lis(0, S.lec.taille).then(u => new File([u], S.nom || "image", { type: /\.svg$/i.test(S.nom) ? "image/svg+xml" : "" })); return StudioMoteur.lisImage(f, 3840, 1e7); };
    S.image = await S.charge(); S.sorte = "image"; S.l = S.image.width; S.h = S.image.height; S.duree = 0; return S;
  }
  function parBalise(S) {             // ce que l'ordinateur ne décode pas image par image : une balise <video> s'en charge, si elle sait
    return new Promise((oui, non) => {
      const v = document.createElement("video"), fin = e => { clearTimeout(t); v.onloadeddata = v.onerror = null; if (e) { v.removeAttribute("src"); v.load(); non(e); } else oui(S); }, t = setTimeout(() => fin(new Error("cette vidéo ne s'ouvre pas")), 20000);
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.onerror = () => fin(new Error(S.piste ? "cet ordinateur ne sait pas lire cette vidéo" : S.souci || "ce fichier n'est ni une vidéo ni un son que l'ordinateur sait lire"));
      v.onloadeddata = async () => {
        if (!isFinite(v.duration)) { v.currentTime = 1e7; await new Promise(f => { v.ondurationchange = () => { if (isFinite(v.duration)) f(); }; v.onseeked = f; }); v.ondurationchange = v.onseeked = null; }      // une vidéo filmée dans un navigateur ne dit pas sa durée
        const a = S.piste && S.ips, d = isFinite(v.duration) ? v.duration : S.duree || 0; if (!v.videoWidth) { S.sorte = "son"; S.duree = d; v.removeAttribute("src"); v.load(); return fin(); }
        S.sorte = "video"; S.lent = true; S.l = v.videoWidth; S.h = v.videoHeight; S.q = 0; S.ips = a || await cadence(v) || 30; S.duree = d; S.n = Math.max(1, Math.round(d * S.ips)); S.premier = 0; S.dernier = S.n - 1; S.jeu = .002;
        S.rangDe = t => borne(Math.floor((t + S.jeu) * S.ips), 0, S.n - 1); S.quandDe = r => borne(r, 0, S.n - 1) / S.ips; S.balise = v; fin();
      };
      v.src = S.adresse;
    });
  }
  async function cadence(v) {         // combien d'images par seconde : on la laisse tourner un instant, et on regarde
    if (!v.requestVideoFrameCallback) return 0; const l = []; v.currentTime = 0;
    await new Promise(f => { const t = setTimeout(f, 1200), vu = (x, m) => { l.push(m.mediaTime); if (l.length > 14) { clearTimeout(t); f(); } else v.requestVideoFrameCallback(vu); }; v.requestVideoFrameCallback(vu); v.play().catch(f); }); v.pause();
    const d = l.slice(1).map((x, i) => x - l[i]).filter(x => x > .001).sort((a, b) => a - b), x = d.length > 4 ? 1 / d[d.length >> 1] : 0, C = [24000 / 1001, 24, 25, 30000 / 1001, 30, 48, 50, 60000 / 1001, 60]; return x ? C.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a) : 0;
  }
  function ferme(S) { if (S.libere) URL.revokeObjectURL(S.adresse); if (S.balise) { S.balise.removeAttribute("src"); S.balise.load(); S.balise = null; } }

  /* ---------- un fil d'images ---------- */
  function flux(S) { return S.lent ? fluxLent(S) : fluxVif(S); }
  function fluxVif(S) {
    const p = S.piste, file = [], LIMITE = borne(Math.ceil(184320 / Math.max(1, Math.ceil(p.cl / 16) * Math.ceil(p.ch / 16))), 5, 16) + 4;      // LIMITE : combien d'images peuvent attendre dans le décodeur avant d'en sortir
    let dec = null, i = 0, tour = 0, garde = 0, saut = 0, haut = -1, donnes = 0, rendus = 0, vide = false, bout = false, marche = false, fini = false, pannes = 0, voulu = -1, avance = 0, attend = null, reveil = null, sortie = 0;
    const jette = q => { for (let k = file.length; k--;) if (q(file[k])) file.splice(k, 1)[0].f.close(); }, debout = () => { if (reveil) { const f = reveil; reveil = null; f(); } };
    const neuf = () => { dec = new VideoDecoder({
      output: f => { const r = Math.floor(f.timestamp / 1000); if (f.timestamp % 1000 !== tour % 1000 || fini) { f.close(); return; } rendus++; sortie = performance.now(); haut = Math.max(haut, r); if (r < garde) f.close(); else file.push({ r, f }); donne(); debout(); pompe(); },
      error: panne,
    }); dec.ondequeue = debout; };
    function panne(e) {               // le décodeur s'est arrêté : on repart d'une image entière plus tôt ; à la troisième fois, la balise <video> prend le relais
      if (fini) return; pannes++; const a = attend; if (!a) { tour++; jette(() => true); garde = Infinity; return; }
      if (pannes > 2) { attend = null; a.non(e); return; }
      let k = S.cleDe(a.r); for (let j = 1; j < pannes && k > 0; j++) { k--; while (k > 0 && !p.cle[k]) k--; } repart(k, a.r); pompe();
    }
    function repart(k, g) { jette(() => true); tour++; garde = g; haut = -1; donnes = rendus = 0; vide = bout = false; i = k; saut = S.rang[k]; if (!dec || dec.state === "closed") neuf(); else dec.reset(); dec.configure(S.conf); }
    function donne() {                // l'image attendue est là ? sinon, et si elle ne viendra plus, la plus proche
      if (!attend) return; const r = attend.r; let x = file.find(y => y.r === r); if (!x && (bout || haut > r)) x = file.reduce((a, y) => !a || Math.abs(y.r - r) < Math.abs(a.r - r) ? y : a, null); if (!x && !bout) return;
      const a = attend; attend = null; pannes = 0; a.oui(x || null);
    }
    async function pompe() {
      if (marche) return; marche = true;
      try {
        while (!fini && dec && dec.state === "configured") {
          donne(); if (!attend && haut >= voulu + avance) break;
          if (i >= p.n) { if (!vide) { vide = true; const n = tour; dec.flush().then(() => { if (n === tour) { bout = true; donne(); } }, () => {}); } break; }
          if (dec.decodeQueueSize > 5 || donnes - rendus >= LIMITE + (attend ? 8 : 0)) {
            await new Promise(f => { reveil = f; setTimeout(f, 12); }); if (attend && file.length > 2 && performance.now() - sortie > 900) { sortie = performance.now(); jette(x => x.r < voulu); } continue;      // certains décodeurs n'avancent plus tant qu'on garde leurs images
          }
          const j = i, n = tour, u = await S.lec.lis(p.o[j], p.o[j] + p.t[j]); if (n !== tour || fini || dec.state !== "configured") continue; i = j + 1; if (S.rang[j] < saut) continue;      // avant l'image entière par où on a commencé : il lui manque de quoi se dessiner
          donnes++; dec.decode(new EncodedVideoChunk({ type: p.cle[j] ? "key" : "delta", timestamp: S.rang[j] * 1000 + tour % 1000, duration: 1000, data: u }));
        }
      } catch (e) { marche = false; panne(e); return; }
      marche = false;
    }
    return {
      S, image(r, o) {
        o = o || {}; r = borne(r, S.premier, S.dernier); if (attend) { const a = attend; attend = null; a.oui(null); }
        const recule = r < voulu, marge = o.arriere || (recule ? 10 : 1); voulu = r; avance = Math.min(o.avance || 0, S.dernier - r);
        const x = file.find(y => y.r === r); jette(y => y.r < r - marge || y.r > r + Math.max(avance, 12) + LIMITE); if (garde !== Infinity) garde = Math.max(garde, r - marge);
        if (x) { pompe(); return Promise.resolve(x); }
        const k = S.cleDe(r); if (!dec || dec.state !== "configured" || vide && !(haut < r && !bout) || r < garde || haut >= r || k > i + 12) repart(k, recule || o.arriere ? Math.max(S.rang[k], r - marge) : r);
        return new Promise((oui, non) => { attend = { r, oui, non }; pompe(); });
      },
      ferme() { fini = true; tour++; jette(() => true); if (attend) { attend.oui(null); attend = null; } debout(); if (dec && dec.state !== "closed") dec.close(); dec = null; }, get ouvert() { return !!dec; }, etat: () => ({ i, garde, haut, donnes, rendus, file: file.map(x => x.r), voulu, tour, vide, bout }),
    };
  }
  function fluxLent(S) {              // la balise <video> : on lui demande un instant, et on attend qu'elle le montre
    const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = S.adresse; let n = 0, la = -1, fini = false;
    const quand = (nom, ms) => new Promise(f => { const t = setTimeout(f, ms), g = () => { clearTimeout(t); v.removeEventListener(nom, g); f(); }; v.addEventListener(nom, g); });
    return {
      S, async image(r, o) {
        o = o || {}; const moi = ++n, t = (r + .5) / S.ips; if (v.readyState < 2) { await quand("loadeddata", 8000); if (moi !== n) return null; }
        if (o.joue) { v.playbackRate = borne(o.vitesse || 1, .1, 8); if (v.paused) v.play().catch(() => {}); if (Math.abs(v.currentTime - t) > .25 && !v.seeking) v.currentTime = t; la = -1; return { r, f: v }; }
        if (!v.paused) { v.pause(); la = -1; } if (la === r) return { r, f: v };
        const vue = v.requestVideoFrameCallback ? new Promise(f => { v.requestVideoFrameCallback(f); setTimeout(f, 250); }) : null, fait = quand("seeked", 4000); v.currentTime = Math.min(t, Math.max(0, S.duree - .001)); await fait; if (vue) await vue; if (fini || moi !== n) return null; la = r; return { r, f: v };
      },
      ferme() { fini = true; n++; v.removeAttribute("src"); v.load(); }, ouvert: true, etat: () => ({ lent: true, la }),
    };
  }
  /* ---------- le film : où tombe chaque morceau ---------- */
  const dureeDe = c => c.g === "video" ? Math.max(.02, StudioVitesse.duree(c)) : Math.max(.04, c.d || 4);
  function plan(P) {
    const l = []; let t = 0; P.c.forEach((c, i) => { const d = dureeDe(c), n = P.c[i + 1], ts = n && c.p && c.p.t ? Math.min(c.p.d || .6, d / 2, dureeDe(n) / 2) : 0; l.push({ c, i, de: t, a: t + d, d, te: i ? l[i - 1].ts : 0, ts }); t += d - ts; });
    const tout = l.length ? l[l.length - 1].a : 0, b = P.f && P.f.boucle ? Math.min(P.f.boucle, tout / 2) : 0; return { P, l, duree: tout - b, boucle: b, tout };
  }
  function morceaux(pl, t) {          // ce qu'on voit à cet instant : un morceau, ou deux pendant un passage
    const l = pl.l; if (!l.length) return []; let i = l.findIndex(x => t < x.a - 1e-6); if (i < 0) i = l.length - 1; const x = l[i], n = l[i + 1]; if (n && x.ts && t >= n.de - 1e-6) return [x, n]; return [x];
  }
  function instant(x, t, S) {         // l'instant de la source, t secondes après le début du film
    const c = x.c, u = borne(t - x.de, 0, x.d); if (c.g === "fige") return c.a || 0; if (c.g !== "video") return 0; const un = S ? 1 / S.ips : .04, s = StudioVitesse.quand(c, u); return c.inv ? Math.max(c.a, s - un) : Math.min(s, Math.max(c.a, c.b - un * .5));
  }

  /* ---------- le cadre qui bouge ---------- */
  const MOUVEMENTS = [["", "Fixe"], ["avance", "Avance"], ["recule", "Recule"], ["gauche", "Vers la gauche"], ["droite", "Vers la droite"], ["haut", "Vers le haut"], ["bas", "Vers le bas"], ["suit", "Suivre quelqu'un"], ["points", "Suivre, point par point"]];
  function courbe(l, t) {             // une valeur qui passe par des points [instant, valeur], sans à-coups et sans dépasser
    const n = l.length; if (!n) return 0; if (n === 1 || t <= l[0][0]) return l[0][1]; if (t >= l[n - 1][0]) return l[n - 1][1]; let i = 0; while (t > l[i + 1][0]) i++;
    const h = j => l[j + 1][0] - l[j][0], p = j => (l[j + 1][1] - l[j][1]) / Math.max(1e-6, h(j)), pente = j => { if (j < 1 || j > n - 2) return 0; const a = p(j - 1), b = p(j); if (a * b <= 0) return 0; const u = 2 * h(j) + h(j - 1), v = h(j) + 2 * h(j - 1); return (u + v) / (u / a + v / b); };
    const H = h(i), x = (t - l[i][0]) / H, x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * l[i][1] + (x3 - 2 * x2 + x) * H * pente(i) + (3 * x2 - 2 * x3) * l[i + 1][1] + (x3 - x2) * H * pente(i + 1);
  }
  const instantMv = (c, u) => c.g === "video" ? StudioVitesse.quand(c, u) : u;      // les points d'une vidéo se notent à l'heure de la vidéo : ils restent sur ce qu'ils suivent quand on la coupe
  function bouge(c, u, cadre, img) {  // p0, p1 : la part du mouvement que fait ce morceau, quand on l'a coupé en deux
    const v = c.mv, C = StudioGeo.complet(cadre); if (!v || !v.t) return cadre; const d = Math.max(.01, dureeDe(c)), f = (v.f == null ? 30 : v.f) / 100;
    if (v.t === "points") { const P = v.pts || []; if (!P.length) return cadre; const t = instantMv(c, u), de = i => courbe(P.map(p => [p[0], p[i]]), t), l = Math.exp(courbe(P.map(p => [p[0], Math.log(p[3])]), t)), n = Object.assign({}, C, { x: de(1), y: de(2), l, h: l * C.h / C.l }); return img && !n.vide ? StudioGeo.rentre(img.l, img.h, n) : n; }
    if (v.t === "suit") return img ? StudioSuivi.cadre(c, instantMv(c, u), C, img) : cadre;
    const a0 = v.p0 || 0, p = StudioPassages.allure(v.al || "egal", a0 + ((v.p1 == null ? 1 : v.p1) - a0) * u / d); if (v.t === "avance" || v.t === "recule") { const s = Math.pow(1 + f * 1.5, -(v.t === "avance" ? p : 1 - p)), px = C.x + ((v.x == null ? .5 : v.x) - .5) * C.l, py = C.y + ((v.y == null ? .5 : v.y) - .5) * C.h; return Object.assign({}, C, { x: px + (C.x - px) * s, y: py + (C.y - py) * s, l: C.l * s, h: C.h * s }); }      // vers un point qui reste à sa place
    const couche = v.t === "gauche" || v.t === "droite", droit = !C.a && !C.pv && !C.ph && !C.lent && !C.vide, [m, e] = couche ? ["x", "l"] : ["y", "h"], Z = droit ? 1 : C[e], z = droit ? 0 : C[m], L = Math.min(C[e], Z / (1 + .5 * f)), k = L / C[e], T = f * (Z - L) * .999, c0 = borne(C[m], z - (Z - L) / 2 + T / 2, z + (Z - L) / 2 - T / 2), sens = v.t === "gauche" || v.t === "haut" ? -1 : 1;
    return Object.assign({}, C, { l: C.l * k, h: C.h * k, [m]: c0 + sens * (p - .5) * T });      // d'un bord à l'autre ; s'il n'y a pas la place, le cadre se resserre un peu
  }

  /* ---------- le film : ce qu'on entend ---------- */
  const TIC = .004;                   // à chaque coupe franche, quelques millièmes de fondu : pas de « clac »
  function voix(pl, source) {
    const VI = StudioVitesse, V = [], P = pl.P, b = pl.boucle, fin = pl.duree + b, regle = c => ({ id: c.id, vol: c.vol, pts: c.vpts, fe: c.fe, fs: c.fs, bal: c.bal, grave: c.grave, aigu: c.aigu, coupe: c.coupe, voix: c.voix, ton: c.ton == null ? 1 : c.ton, v: c.v || 1, inv: c.inv, s0: c.a, s1: c.b, carte: VI.varie(c) ? u => c.inv ? c.b - VI.quand(c, u) : VI.quand(c, u) - (c.a || 0) : null }), sonDe = c => { const S = !c.muet && c.vol !== 0 && source(c.s); return S && S.son || null; };
    const pose = x => { V.push(x); if (!b) return; x.monte = [0, b]; if (x.a > pl.duree) V.push(Object.assign({}, x, { de: x.de - pl.duree, a: x.a - pl.duree, monte: null, descend: [0, b] })); };      // la boucle sans couture : la fin s'éteint pendant que le début s'allume
    if (P.f && P.f.muet) return V;
    pl.l.forEach((x, i) => { const c = x.c, son = c.g === "video" && sonDe(c), suit = (a, b) => a && b && a.c.g === "video" && a.c.s === b.c.s && !a.c.inv && !b.c.inv && VI.cle(a.c) === VI.cle(b.c) && Math.abs(a.c.b - b.c.a) < .002; if (son) pose(Object.assign(regle(c), { son, de: x.de, a: x.a, xe: x.te || (suit(pl.l[i - 1], x) ? 0 : TIC), xs: x.ts || (suit(x, pl.l[i + 1]) ? 0 : TIC), film: 1 })); });
    for (const c of P.t || []) { const son = c.g === "video" && !c.off && sonDe(c); if (son) { const L = Math.min(c.d, VI.duree(c), fin - c.de); if (L > 0) pose(Object.assign(regle(c), { son, de: c.de, a: c.de + L, xe: TIC, xs: TIC, film: 1 }, c.inv ? { s0: VI.quand(c, L) } : { s1: VI.quand(c, L) })); } }
    for (const c of P.s || []) { const son = !c.off && sonDe(c), L = Math.min(c.boucle ? c.d || 1e9 : VI.duree(c), fin - c.de); if (son && L > 0) pose(Object.assign(regle(c), { son, de: c.de, a: c.de + L, xe: TIC, xs: TIC, bas: c.bas }, c.boucle ? { boucle: 1 } : c.inv ? { s0: VI.quand(c, L) } : { s1: VI.quand(c, L) })); }
    return V;
  }
  const reglages = pl => { const f = pl.P.f || {}; return { vol: f.vol, fe: f.fe, fs: f.fs, duree: pl.duree }; };      // le son s'allume et s'éteint avec l'image
  async function ouvreSons(pl, source) { const P = pl.P, l = new Set([...P.c, ...(P.t || []), ...(P.s || [])].filter(c => c.s != null && c.g !== "image" && c.g !== "fige").map(c => source(c.s))); await Promise.all([...l].map(S => S && S.ouvreSon && S.ouvreSon())); }
  async function son(pl, source, o) { // le son du film entier, encodé ; rien, si rien ne s'entend
    o = o || {}; await ouvreSons(pl, source); const V = voix(pl, source); if (!V.length) return null; const T = StudioSon.TAUX, N = Math.round(pl.duree * T), mel = StudioSon.melangeur(V, 0, reglages(pl)), enc = aacEncodeur({ taux: T, voies: 2, debit: o.debit || 192000 });
    for (let k = 0; k < N;) { if (o.arret && o.arret()) return null; const q = Math.min(12000, N - k); enc.ajoute(await mel.suite(q)); k += q; if (o.avance) o.avance(k / N); await attends(0); } return mp4PisteSon(enc.fin());
  }

  /* ---------- le film : ses images ---------- */
  const DROIT = `uniform int q; void main(){ vec2 u = q == 1 ? vec2(uv.y, 1. - uv.x) : q == 2 ? 1. - uv : q == 3 ? vec2(1. - uv.y, uv.x) : uv; sort = vec4(texture(T, u).rgb, 1.); }`;      // une vidéo filmée debout : les quarts de tour à faire pour la voir droite
  const FINI = `uniform float fondu, trame; uniform vec3 co; void main(){ vec3 c = mix(texture(T, uv).rgb, co, fondu); sort = vec4(clamp(c + (hasard(gl_FragCoord.xy) + hasard(gl_FragCoord.xy + 71.7) - 1.) / 255. * trame, 0., 1.), 1.); }`;
  const YUV = `uniform vec2 dim; uniform float large; uniform sampler2D Z;
    vec3 c(ivec2 p){ p = clamp(p, ivec2(0), ivec2(dim) - 1); return clamp(texelFetch(T, p, 0).rgb, 0., 1.); }
    float y(ivec2 p){ return (16. + 219. * dot(c(p), vec3(.2126, .7152, .0722))) / 255.; }
    float uvde(ivec2 p, bool r){ vec3 s = (c(p) + c(p + ivec2(1, 0)) + c(p + ivec2(0, 1)) + c(p + ivec2(1, 1))) * .25; float l = dot(s, vec3(.2126, .7152, .0722)); return (128. + 224. * (r ? (s.r - l) / 1.5748 : (s.b - l) / 1.8556)) / 255.; }
    void main(){ ivec2 f = ivec2(gl_FragCoord.xy); int L = int(large), H = int(dim.y);
      if (f.y < H) { int x = f.x * 4; sort = vec4(y(ivec2(x, f.y)), y(ivec2(x + 1, f.y)), y(ivec2(x + 2, f.y)), y(ivec2(x + 3, f.y))); return; }
      int k = (f.y - H) * L + f.x * 4, demi = L / 2, q = demi * (H / 2); bool r = k >= q; if (r) k -= q; ivec2 p = ivec2(k % demi, k / demi) * 2; sort = vec4(uvde(p, r), uvde(p + ivec2(2, 0), r), uvde(p + ivec2(4, 0), r), uvde(p + ivec2(6, 0), r)); }`;      // quatre octets par point : d'abord la clarté, puis les deux couleurs, moitié moins fines
  const teinte = h => [1, 3, 5].map(i => parseInt((h || "#000000").substr(i, 2), 16) / 255);

  function film(m, source) {
    const fils = new Map(), fixes = new Map(), VF = StudioVif.ouvre(m); let tour = 0, compte = 0, octets = null;
    const jette = (id, f) => { fils.delete(id); f.flux.ferme(); for (const y of [f, f.bis]) if (y) { m.oublie(y.droit); m.oublie(y.brut); } };
    function fil(c, S, r, pris) {     // le fil d'images d'un morceau ; coupé en deux, un morceau continue sur le même fil
      let f = fils.get(c.id); if (f && f.S !== S) { jette(c.id, f); f = null; }
      if (!f) for (const [id, g] of fils) if (g.S === S && !pris.includes(id) && g.r >= 0 && r >= g.r && r - g.r < 24) { fils.delete(id); fils.set(c.id, g); f = g; break; }
      if (!f) { f = { S, flux: flux(S), r: -1, brut: null, droit: null }; fils.set(c.id, f); }
      f.vu = ++compte; while (fils.size > 5) { let vieux = null; for (const [id, g] of fils) if (!pris.includes(id) && (!vieux || g.vu < vieux[1].vu)) vieux = [id, g]; if (!vieux || vieux[1] === f) break; jette(...vieux); } return f;
    }
    function monte(f, y, double) {    // une image décodée, donnée à la carte graphique, droite ; double : celle qu'on regarde attend, intacte, que la suivante soit détourée
      if (f.r === y.r && f.brut && !f.S.lent) return; if (double && f.vue && f.vue === (f.droit || f.brut)) { const a = f.bis || {}; f.bis = { brut: f.brut, droit: f.droit, r: f.r }; f.brut = a.brut || null; f.droit = a.droit || null; } const S = f.S, q = S.q || 0, [l, h] = q & 1 ? [S.h, S.l] : [S.l, S.h]; if (f.brut) m.change(f.brut, y.f); else f.brut = m.image(y.f, l, h, { video: 1 });
      if (q) { if (!f.droit) { const k = Math.min(1, m.max / Math.max(l, h)); f.droit = m.surface(Math.round(S.l * k), Math.round(S.h * k)); } m.passe("droit", f.droit, { T: f.brut, q }, DROIT); } f.r = y.r; StudioSujet.autre(f.droit || f.brut);
    }
    function fixe(S, pris) {          // une photo chez la carte graphique ; les huit dernières y restent
      let x = fixes.get(S); if (!x) { x = { i: null, p: null }; fixes.set(S, x); x.p = (async () => { const c = S.image || await S.charge(); if (fixes.get(S) !== x) return null; x.i = m.image(c); if (S.charge) S.image = null; return x.i; })(); x.p.catch(() => { if (fixes.get(S) === x) fixes.delete(S); }); }
      x.vu = ++compte; while (fixes.size > 8) { let v = null; for (const [T, y] of fixes) if (T !== S && !(pris && pris.has(T)) && (!v || y.vu < v[1].vu)) v = [T, y]; if (!v) break; fixes.delete(v[0]); m.oublie(v[1].i); } return x.i || x.p;
    }
    /* ---------- le sujet de chaque image : un fond, un contour, un texte derrière lui… ---------- */
    const surSujet = r => !!r && (StudioSujet.change(r.suj) || (r.loc || []).some(l => !l.off && l.r && l.z && l.z.g === "sujet") || (r.fx || []).some(e => !e.off && e.z && e.z.g === "sujet")), aSujet = c => c.g === "video" ? (c.su || []).some(s => s.l && !s.off) : !!(c.r && c.r.suj && ((c.r.suj.p || []).length || (c.r.suj.t || []).length));
    const derriere = (pl, t) => (pl.P.t || []).some(i => i.der && !i.off && t >= i.de - 1e-6 && t < i.de + i.d - 1e-6), veut = (pl, x, t) => aSujet(x.c) && (surSujet(x.c.r) || F.vise() === x.c.id || x.i != null && derriere(pl, t)), montreS = e => !!e.img && (e.img.vif ? !!e.img.vif.l : e.x.c.g !== "video" && aSujet(e.x.c));
    async function habille(pl, t, x, u, S, img, f, pris, fixees) {     // ce qu'il faut à cette image avant de se montrer : son autre fond, et la forme de son sujet
      const c = x.c, s = c.r && c.r.suj, b = s && !s.off && s.fond && s.fond.g === "image" && s.fond.s ? source(s.fond.s) : null; let fond = null;
      if (b && b.sorte === "image") fond = await fixe(b, fixees); else if (b && b.sorte === "video") { const r = b.rangDe(borne(u - x.de, 0, x.d) % Math.max(.04, b.duree)), g = fil("fond " + c.id, b, r, pris); if (g.r !== r || !g.brut) { const y = await g.flux.image(r, { avance: 3 }); if (!y) return false; monte(g, y, true); } fond = g.droit || g.brut; g.vue = fond; } img.fond = fond;
      if (!veut(pl, x, t)) { img.vif = null; return true; } if (c.g !== "video") { img.vif = null; if (s) await StudioSujet.prepare(m, img, s).catch(e => { console.warn("détourer", e); }); return true; } const r = f.r; return VF.pose(img, { c, S, r }, () => !!img.t && f.r === r && (f.droit || f.brut) === img);
    }
    async function prepare(pl, t, o) { // rend la scène, ou rien si une autre a été demandée entre-temps
      o = o || {}; const moi = ++tour, scenes = [[morceaux(pl, t), t]]; if (pl.boucle && t < pl.boucle) scenes.push([morceaux(pl, pl.duree + t), pl.duree + t]);
      const sur = (pl.P.t || []).filter(c => (c.g === "video" || c.g === "image") && !c.off && t >= c.de - 1e-6 && t < c.de + c.d - 1e-6).map(c => [{ c, de: c.de, a: c.de + c.d, d: c.d }, t]), tous = scenes.flatMap(([l, u]) => l.map(x => [x, u])).concat(sur), pris = tous.flatMap(([x]) => [x.c.id, "fond " + x.c.id]), fixees = new Set(tous.flatMap(([x]) => [source(x.c.s), x.c.r && x.c.r.suj && x.c.r.suj.fond && source(x.c.r.suj.fond.s)]).filter(S => S && S.sorte === "image"));      // sur : les images et les vidéos posées par-dessus
      const faits = await Promise.all(tous.map(async ([x, u]) => {
        const S = source(x.c.s); if (!S || S.sorte === "son") return { x, u, img: null }; if (S.sorte === "image") { const img = await fixe(S, fixees); return img && await habille(pl, t, x, u, S, img, null, pris, fixees) ? { x, u, img } : null; }
        const r = S.rangDe(instant(x, u, S)), f = fil(x.c, S, r, pris); f.pris = moi; const pret = async q => { const img = f.droit || f.brut; return await habille(pl, t, x, u, S, img, f, pris, fixees) ? Object.assign({ x, u, img, f }, q) : null; }; if (f.r === r && f.brut && !S.lent && !o.joue) return pret();
        const y = await f.flux.image(r, { avance: x.c.inv || x.c.g === "fige" ? 0 : o.avance == null ? (o.joue ? 5 : 1) : o.avance, arriere: x.c.inv ? 12 : 0, joue: o.joue, vitesse: x.c.g === "video" ? StudioVitesse.a(x.c, StudioVitesse.quand(x.c, u - x.de)) : 1 }); if (!y) return moi === tour && f.brut ? pret() : null;
        try { monte(f, y, veut(pl, x, t)); } catch (e) { return null; } return pret({ r: y.r });
      }));
      if (moi !== tour || faits.some(x => !x)) return null; faits.forEach(e => { if (e.f) { e.f.vue = e.img; delete e.f; } }); const n = scenes[0][0].length, z = faits.length - sur.length; return { pl, t, l: faits.slice(0, n), fin: faits.slice(n, z), sur: faits.slice(z) };
    }
    const recette = (x, u, img) => { const c = x.c, r = c.r || {}; return c.mv && c.mv.t ? Object.assign({}, r, { cadre: bouge(c, borne(u - x.de, 0, x.d), r.cadre, img) }) : r; };
    function un(e, L, H, o, s) {      // s : la scène, quand un texte y passe derrière le sujet : il se dessine alors avec chaque morceau, puis le sujet repasse devant
      const c = m.cible(L, H), D = s && montreS(e) ? {} : null; if (!e.img) m.passe("uni", c, {}, `void main(){ sort = vec4(0., 0., 0., 1.); }`);
      else { const r = o.essai && o.essai.id === e.x.c.id ? o.essai.r : recette(e.x, e.u, e.img); m.rendre(e.img, o.nu ? { cadre: r.cadre, bord: r.bord } : r, { dim: [L, H], vers: c, nu: o.nu ? 1 : 0, t: e.u, alerte: o.alerte, veut: D }); }
      if (!s) return c; const n = StudioTextes.pose(m, c, s, L, H, Object.assign({}, o, { der: 1 })); if (n === c || !D || !D.S) { if (n !== c) m.rends(c); if (D) m.rends(D.S); return n; } const y = StudioSujet.devant(m, c, n, D.S, D.bo); [c, n, D.S].forEach(m.rends); return y;
    }
    function bande(l, L, H, o, s) {   // un morceau, ou deux et leur passage
      const a = un(l[0], L, H, o, s); if (l.length < 2) return a; const b = un(l[1], L, H, o, s), x = l[0].x, p = borne((l[1].u - l[1].x.de) / x.ts, 0, 1), z = StudioPassages.pose(m, a, b, x.c.p, p, l[1].u); m.rends(a); m.rends(b); return z;
    }
    function compose(s, L, H, o) {
      o = o || {}; const e = o.essai && o.essai.t, tx = !o.nu && !o.seul && typeof StudioTextes !== "undefined" && (e || s.pl.P.t && s.pl.P.t.length), der = tx && (e && e.der || derriere(s.pl, s.t)) && s.l.some(montreS) ? s : null;
      let c = bande(s.l, L, H, o, der); if (s.fin.length) { const a = bande(s.fin, L, H, o, der), b = StudioPassages.pose(m, a, c, { t: "fondu" }, s.t / s.pl.boucle, s.t); m.rends(a); m.rends(c); c = b; }
      if (tx) { const n = StudioTextes.pose(m, c, s, L, H, der ? Object.assign({}, o, { der: 0 }) : o); if (n !== c) { m.rends(c); c = n; } } return c;
    }
    function voile(s) { const f = s.pl.P.f || {}, d = s.pl.duree; return { fondu: Math.max(f.fe ? 1 - borne(s.t / f.fe, 0, 1) : 0, f.fs ? 1 - borne((d - s.t) / f.fs, 0, 1) : 0), co: teinte(f.fc) }; }
    function aDetourer(pl, ips, T, de, a) {  // les images qu'il faudra détourer, telles que le film les montrera ; d'abord celles qui suivent l'instant T ; de, a : seulement ce passage
      const R = [], voit = (x, S) => { const l = new Set(), av = new Set(); for (let i = Math.ceil(x.de * ips - 1e-6); i / ips < x.a - 1e-6 && i / ips < pl.tout; i++) { const t = i / ips + 1e-4; if ((de == null || t > de - .3 && t < a + .3) && veutPour(pl, x, t)) (t < T - .2 ? av : l).add(S.rangDe(instant(x, t, S))); } if (l.size || av.size) R.push({ c: x.c, S, rangs: [...new Set([...l, ...av])], loin: l.size ? x.de : 1e6 + x.de }); };
      for (const x of pl.l.concat((pl.P.t || []).filter(c => c.g === "video" && !c.off).map(c => ({ c, de: c.de, a: c.de + c.d, d: c.d })))) { const S = x.c.g === "video" && aSujet(x.c) ? source(x.c.s) : null; if (S && S.sorte === "video") voit(x, S); } return R.sort((a, b) => a.loin - b.loin);
    }
    const veutPour = (pl, x, t) => surSujet(x.c.r) || F.vise() === x.c.id || x.i != null && derriere(pl, t);
    const F = {
      VF, vise: () => null, prepare, compose, rends: c => m.rends(c), vifs: pl => pl.l.some(x => x.c.g === "video" && aSujet(x.c) && (surSujet(x.c.r) || (pl.P.t || []).some(i => i.der && !i.off))) || (pl.P.t || []).some(c => c.g === "video" && !c.off && aSujet(c) && surSujet(c.r)),
      detoureTout: (pl, ips, T, de, a) => VF.prevois(aDetourer(pl, ips, T || 0, de, a)),
      montre(s, c, o) { const t = m.toile; if (t.width !== c.l || t.height !== c.h) { t.width = c.l; t.height = c.h; } m.passe("filmfin", null, Object.assign({ T: c, trame: 1 }, o && o.nu ? null : voile(s)), FINI); return t; },
      rgba(s, c, o) {                 // les points tels qu'on les voit, du haut vers le bas, pour une image animée
        const L = c.l, H = c.h; if (!F.points || F.points.l !== L || F.points.h !== H) { if (F.points) m.oublie(F.points); F.points = m.surface(L, H); } m.passe("filmfin", F.points, Object.assign({ T: c, trame: 0 }, voile(s)), FINI); return m.lisDe(F.points, o || new Uint8Array(L * H * 4));
      },
      yuv(s, c) {                     // de la carte graphique à l'encodeur : clarté et couleurs, BT.709, plage « télé »
        const L = c.l, H = c.h, W = Math.ceil(L / 8) * 8, K = H * 3 / 2, f = m.cible(L, H); m.passe("filmfin", f, Object.assign({ T: c, trame: 1 }, voile(s)), FINI); if (!F.sortie || F.sortie.l !== W / 4 || F.sortie.h !== K) { if (F.sortie) m.oublie(F.sortie); F.sortie = m.surface(W / 4, K); octets = new Uint8Array(W * K); }
        m.passe("filmyuv", F.sortie, { T: f, dim: [L, H], large: W }, YUV); m.rends(f); m.lisDe(F.sortie, octets); if (W === L) return octets;
        const r = new Uint8Array(L * K), d = W / 2, e = L / 2; for (let y = 0; y < H; y++) r.set(octets.subarray(y * W, y * W + L), y * L); for (let y = 0; y < H; y++) r.set(octets.subarray(W * H + y * d, W * H + y * d + e), L * H + y * e); return r;      // une largeur que la carte graphique ne range pas telle quelle
      },
      prevois(pl, t, avant) {         // le morceau qui vient s'ouvre un peu avant qu'on l'attende
        const ici = morceaux(pl, t), x = ici[ici.length - 1], n = x && pl.l[x.i + 1]; if (!n || n.de - t > (avant || 1.2)) return; const S = source(n.c.s); if (!S) return; if (S.sorte === "image") { const p = fixe(S); if (p && p.catch) p.catch(() => {}); return; } if (S.sorte !== "video") return; if (fils.has(n.c.id)) return;
        const r = S.rangDe(instant(n, n.de, S)), T = source(x.c.s); if (T === S && !x.c.inv && !x.ts && r - S.rangDe(instant(x, x.a, S)) < 3 && r >= S.rangDe(instant(x, x.a, S))) return; const f = fil(n.c, S, r, ici.map(y => y.c.id)); f.flux.image(r, { avance: 3 }).catch(() => {});
      },
      oublie(id) { const f = fils.get(id); if (f) jette(id, f); }, oublieSource(S) { for (const [id, f] of fils) if (f.S === S) jette(id, f); VF.oublie(S); const i = fixes.get(S); if (i) { m.oublie(i.i); fixes.delete(S); } },
      arrete() { tour++; }, ferme() { tour++; VF.ferme(); for (const [id, f] of fils) jette(id, f); fixes.forEach(x => m.oublie(x.i)); fixes.clear(); if (F.sortie) m.oublie(F.sortie); F.sortie = null; if (F.points) m.oublie(F.points); F.points = null; }, etat: () => [...fils].map(([id, f]) => [id, f.r, f.flux.etat()]),
    };
    return F;
  }
  /* ---------- la sortie : un mp4 ---------- */
  const BATTEMENTS = { 23.976: [24000, 1001], 29.97: [30000, 1001], 59.94: [60000, 1001] }, rythme = ips => BATTEMENTS[Math.round(ips * 1000) / 1000] || [Math.round(ips * 1000), 1000];
  async function sors(F, pl, o) {     // o : { l, h, ips, debit, son: la piste de son ou rien (une promesse), avance(part), arret() } → le fichier
    const [num, den] = rythme(o.ips), ips = num / den, n = Math.max(1, Math.round(pl.duree * ips)), enc = await mp4Encodeur({ largeur: o.l, hauteur: o.h, num, den, debit: o.debit }); if (o.son) o.son.catch(() => {});
    try {
      for (let i = 0; i < n; i++) {
        if (o.arret && o.arret()) { enc.arrete(); return null; } const t = Math.min(i / ips + 1e-4, pl.duree - 1e-4); let s = null; for (let k = 0; k < 4 && !s; k++) s = await F.prepare(pl, t, { avance: 6 }); if (!s) throw new Error("une image du film ne vient pas"); F.prevois(pl, t, .5);
        const c = F.compose(s, o.l, o.h, {}); const y = F.yuv(s, c); F.rends(c); await enc.yuv(y); if (o.avance) o.avance((i + 1) / n);
      }
      const v = await enc.fin(), a = o.son ? await o.son : null; return o.arret && o.arret() ? null : mp4Ecris([v, a]);
    } catch (e) { enc.arrete(); throw e; }
  }
  async function gif(F, pl, o) {      // o : { l, h, ips, couleurs (255 au plus), trame, leger, boucle, de, a: le passage, avance(part, poids), arret() } → le fichier ; un film court tient en mémoire et ne se lit qu'une fois
    const de = o.de || 0, a = o.a == null ? pl.duree : Math.min(pl.duree, o.a), n = Math.max(1, Math.round((a - de) * o.ips)), tout = n * o.l * o.h * 4 <= (o.memoire || 24e7), gardees = tout ? [] : null, pris = tout ? n : Math.min(n, 40), pal = gifPalette(o.couleurs);
    let pas = Math.max(1, Math.round(pris * o.l * o.h / 4e6)) | 1, fait = 0; while (pas > 1 && o.l % pas === 0) pas += 2; const dis = poids => { if (o.avance) o.avance(++fait / (pris + n), poids); }, stop = () => o.arret && o.arret();
    const image = async (i, oct) => { const t = Math.min(de + i / o.ips + 1e-4, pl.duree - 1e-4); let s = null; for (let k = 0; k < 4 && !s; k++) s = await F.prepare(pl, t, { avance: 6 }); if (!s) throw new Error("une image du film ne vient pas"); F.prevois(pl, t, .5); const c = F.compose(s, o.l, o.h, {}), r = F.rgba(s, c, oct); F.rends(c); return r; };
    for (let j = 0; j < pris; j++) { if (stop()) return null; const r = await image(tout ? j : Math.round(j * (n - 1) / Math.max(1, pris - 1))); pal.voit(r, pas); if (gardees) gardees.push(r); dis(0); }      // d'abord les couleurs de tout le film : une seule palette, rien ne clignote
    const enc = gifEncodeur({ largeur: o.l, hauteur: o.h, ips: o.ips, palette: pal.fin(), trame: o.trame, leger: o.leger, boucle: o.boucle }), oct = tout ? null : new Uint8Array(o.l * o.h * 4);
    for (let i = 0; i < n; i++) { if (stop()) return null; enc.image(gardees ? gardees[i] : await image(i, oct)); if (gardees) { gardees[i] = null; if (i % 3 === 2) await attends(0); } dis(enc.poids); }
    return stop() ? null : enc.fin();
  }
  return { DROIT, lecteur, source, flux, ferme, plan, morceaux, instant, dureeDe, MOUVEMENTS, courbe, instantMv, bouge, voix, reglages, ouvreSons, son, film, sors, gif };
})();
