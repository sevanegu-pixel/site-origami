/* Origami Atelier : les images des mails. Beaucoup de messageries ne lisent pas les formats du site (webp, avif), ne savent ni recadrer ni teinter
   une image, et n'affichent que ce qui est en ligne. Chaque image d'un mail devient donc un fichier à elle : un jpeg (ou un png, si elle est
   ajourée) de 1200 px au plus, déjà recadré, coupé de travers, teinté… comme réglé dans le mail.
     im = { src, alt, u (où mène un clic), t: les retouches, fait: { n: le fichier, w, h } }
     t  = { r: "3:2" (proportions ; vide : d'origine), x, y (ce qui reste visible, en %), z (zoom, en %), c: [hg, hd, bd, bg] (les coins coupés, en % de la
            hauteur), rond, nb, lum, con, sat (en %), tc, tk (une teinte et sa force), tr (une trame de points, en pixels), play (un triangle de lecture), fd (un fond) }
   Tant qu'on travaille, l'image est montrée depuis la mémoire ; son fichier rejoint « fichiers/ » du site (mail-<empreinte>.jpg) quand on enregistre
   (MailsImages.range, appelé par avantSortie). Un fichier déjà fait ne change jamais et ne s'efface pas : des mails partis le montrent encore. */
"use strict";
const MailsImages = (() => {
  const MAX = 1200, sources = new Map(), faites = new Map(), encours = new Map(), ecoutes = new Set();      // sources : les images lues ; faites : nom du fichier → { u, w, h, b }
  const n_ = (v, d) => v == null || v === "" || !isFinite(v) ? d : +v, borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const VARIANTE = /-(500|900|1800)\.(webp|jpe?g|png)$/i;
  const toile = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function plusGrande(src) {          // la plus grande version d'une photo que le site garde en plusieurs largeurs
    const m = /^((?:\.\.\/)?photos\/)([^/?#]+)$/.exec(src || ""); if (!m) return src;
    const racine = m[2].replace(VARIANTE, "").replace(/\.\w+$/, ""), l = ((site || {}).photos || []).filter(x => x.replace(VARIANTE, "").replace(/\.\w+$/, "") === racine);
    const larg = x => { const v = VARIANTE.exec(x); return v ? +v[1] : 99999; };
    return l.length ? m[1] + l.sort((a, b) => larg(b) - larg(a))[0] : src;
  }
  const ici = src => { const m = /(?:^|\/)((?:photos|videos|fichiers)\/([^/?#]+))$/.exec(src || ""); return m && !/^https?:/i.test(src) ? imports[m[2]] || new URL("../" + m[1], location.href).href : src; };      // où l'appli la lit
  const anime = src => /\.gif(\?|$)/i.test(src || "");      // un gif peut bouger : il part tel quel
  const dehors = src => /^(https?:|\{\{)/i.test(src || "");

  /* ---------- lire ---------- */
  function lis(src) {
    const u = ici(plusGrande(src));
    if (!sources.has(u)) sources.set(u, (async () => {
      const r = await fetch(u); if (!r.ok) throw new Error("l'image ne se lit pas");
      const b = await r.blob(), svg = /svg/i.test(b.type) || /\.svg(\?|$)/i.test(u), i = new Image(), o = URL.createObjectURL(svg ? new Blob([mesure(await b.text())], { type: "image/svg+xml" }) : b);
      try { await new Promise((ok, non) => { i.onload = ok; i.onerror = () => non(new Error("l'image ne se lit pas")); i.src = o; }); } finally { setTimeout(() => URL.revokeObjectURL(o), 90000); }
      const w = i.naturalWidth || 1200, h = i.naturalHeight || 800, e = toile(40, 40), x = e.getContext("2d", { willReadFrequently: true }); let trous = false;
      if (svg || !/jpe?g/i.test(b.type)) { x.drawImage(i, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data; for (let k = 3; k < d.length && !trous; k += 4) trous = d[k] < 250; }
      return { i, w, h, svg, trous };
    })().catch(e => { sources.delete(u); throw e; }));
    return sources.get(u);
  }
  function mesure(t) {                // un dessin svg sans taille prend celle de son cadre
    const d = new DOMParser().parseFromString(t, "image/svg+xml"), s = d.documentElement, v = (s.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if (s.nodeName !== "svg" || v.length !== 4 || !(v[2] > 0 && v[3] > 0)) return t;
    const k = Math.max(1, 1200 / v[2]); s.setAttribute("width", v[2] * k); s.setAttribute("height", v[3] * k); return new XMLSerializer().serializeToString(d);
  }

  /* ---------- dessiner ---------- */
  const rapport = t => { const m = /^(\d+(?:\.\d+)?)[:/x](\d+(?:\.\d+)?)$/.exec((t && t.r) || ""); return m ? m[1] / m[2] : 0; };
  const coins = t => Array.isArray(t && t.c) && t.c.some(v => n_(v, 0)) ? t.c.map(v => borne(n_(v, 0), 0, 90)) : null;
  const decoupee = t => !!t && (!!coins(t) || !!t.rond);
  function mesures(s, t, larg) {      // la taille du fichier, et le morceau de l'image qu'il montre
    const q = rapport(t) || s.w / s.h, z = borne(n_(t && t.z, 100), 100, 800) / 100; let sw = s.w, sh = s.w / q; if (sh > s.h) { sh = s.h; sw = s.h * q; }
    sw /= z; sh /= z;
    const W = Math.round(Math.min(MAX, Math.max(larg * 2, 80), s.svg ? MAX : Math.max(sw, larg))), H = Math.max(1, Math.round(W / q));
    return { W, H, sx: (s.w - sw) * borne(n_(t && t.x, 50), 0, 100) / 100, sy: (s.h - sh) * borne(n_(t && t.y, 50), 0, 100) / 100, sw, sh };
  }
  const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function teinte(x, W, H, t, coul) { // noir et blanc, lumière, contraste, couleur, teinte : pixel par pixel (WebKit n'a pas toujours ctx.filter)
    const nb = borne(n_(t.nb, 0), 0, 100) / 100, sat = nb ? 1 - nb : 1 + borne(n_(t.sat, 0), -100, 100) / 100, lum = borne(n_(t.lum, 0), -100, 100) * 1.6, con = 1 + borne(n_(t.con, 0), -100, 100) / 100, k = t.tc ? borne(n_(t.tk, 60), 0, 100) / 100 : 0, c = k ? rvb(coul(t.tc) || "#9781ff") : null;
    if (sat === 1 && !lum && con === 1 && !k) return;
    const D = x.getImageData(0, 0, W, H), d = D.data, f = v => v < 0 ? 0 : v > 255 ? 255 : v;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2]; const l = 0.299 * r + 0.587 * g + 0.114 * b;
      if (sat !== 1) { r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat; }
      if (con !== 1 || lum) { r = (r - 128) * con + 128 + lum; g = (g - 128) * con + 128 + lum; b = (b - 128) * con + 128 + lum; }
      if (k) {                        // la teinte : les ombres vers le noir, les lumières vers le blanc, le reste vers la couleur
        const m = f((l - 128) * con + 128 + lum) / 255, u = m < 0.5 ? m * 2 : 1, v = m < 0.5 ? 0 : (m - 0.5) * 2;
        r += (c[0] * u * (1 - v) + 255 * v - r) * k; g += (c[1] * u * (1 - v) + 255 * v - g) * k; b += (c[2] * u * (1 - v) + 255 * v - b) * k;
      }
      d[i] = f(r); d[i + 1] = f(g); d[i + 2] = f(b);
    }
    x.putImageData(D, 0, 0);
  }
  function trame(x, W, H, pas, encre, papier) {      // des points plus ou moins gros, comme sur une affiche imprimée
    const d = x.getImageData(0, 0, W, H).data, l = (a, b) => { const i = (borne(Math.round(b), 0, H - 1) * W + borne(Math.round(a), 0, W - 1)) * 4; return (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; };
    x.fillStyle = papier; x.fillRect(0, 0, W, H); x.fillStyle = encre; x.beginPath();
    const a = Math.PI / 4, cos = Math.cos(a), sin = Math.sin(a), R = Math.hypot(W, H);      // en biais, comme une vraie trame
    for (let u = -R; u < R; u += pas) for (let v = -R; v < R; v += pas) {
      const px = W / 2 + u * cos - v * sin, py = H / 2 + u * sin + v * cos; if (px < -pas || py < -pas || px > W + pas || py > H + pas) continue;
      const r = Math.sqrt(1 - l(px, py)) * pas * 0.72; if (r > 0.3) { x.moveTo(px + r, py); x.arc(px, py, r, 0, 7); }
    }
    x.fill();
  }
  function trace(s, t, larg, fond, coul) {
    t = t || {}; const m = mesures(s, t, larg), c = toile(m.W, m.H), x = c.getContext("2d", { willReadFrequently: true }), W = c.width, H = c.height;
    const fd = coul(t.fd) || "", plat = fd || (decoupee(t) && !s.trous ? fond : s.trous ? "" : "#ffffff");
    x.imageSmoothingQuality = "high";
    x.drawImage(s.i, m.sx, m.sy, m.sw, m.sh, 0, 0, W, H);
    teinte(x, W, H, t, coul);
    if (n_(t.tr, 0) > 1) trame(x, W, H, n_(t.tr, 0) * W / 600, t.tc ? coul(t.tc) || "#111111" : "#111111", "#ffffff");
    const C = coins(t);
    if (C || t.rond) {
      x.globalCompositeOperation = "destination-in"; x.beginPath();
      if (t.rond) x.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 7); else { x.moveTo(0, H * C[0] / 100); x.lineTo(W, H * C[1] / 100); x.lineTo(W, H * (1 - C[2] / 100)); x.lineTo(0, H * (1 - C[3] / 100)); x.closePath(); }
      x.fill(); x.globalCompositeOperation = "source-over";
    }
    if (t.play) {                     // de quoi faire comprendre qu'un clic ouvre une vidéo
      const r = Math.min(W, H) * 0.13, a = coul(t.pc) || "#ffffff"; x.fillStyle = "rgba(0,0,0,.5)"; x.beginPath(); x.arc(W / 2, H / 2, r * 1.25, 0, 7); x.fill();
      x.strokeStyle = a; x.lineWidth = r * 0.12; x.beginPath(); x.arc(W / 2, H / 2, r * 1.25, 0, 7); x.stroke();
      x.fillStyle = a; x.beginPath(); x.moveTo(W / 2 - r * 0.38, H / 2 - r * 0.58); x.lineTo(W / 2 + r * 0.66, H / 2); x.lineTo(W / 2 - r * 0.38, H / 2 + r * 0.58); x.closePath(); x.fill();
    }
    if (plat) { x.globalCompositeOperation = "destination-over"; x.fillStyle = plat; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "source-over"; }
    return { c, plein: !!plat };
  }
  const enBlob = (c, type, q) => new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error("l'image ne s'écrit pas")), type, q));

  /* ---------- une séparation penchée, en vague, en dents… ---------- */
  const DECOUPES = { penche: "Penchée", "penche-g": "Penchée, de l'autre côté", vague: "Vague", "vague2": "Petites vagues", zigzag: "Zigzag", dents: "Dents de scie", pli: "Pli (toit)", creux: "Creux", "arc": "Arc", festons: "Festons", escalier: "Escalier", cassee: "Ligne cassée", double: "Deux bandes penchées", timbre: "Bord de timbre" };
  function profil(f, W, H) {          // la ligne qui sépare les deux couleurs, de gauche à droite : [[x, y], …], en pixels
    const P = [], par = (n, fn) => { for (let i = 0; i <= n; i++) P.push([W * i / n, H * fn(i / n, i)]); return P; };
    switch (f) {
      case "penche-g": return [[0, 0], [W, H]];
      case "vague": return par(80, t => 0.5 + 0.48 * Math.sin(t * Math.PI * 2));
      case "vague2": return par(160, t => 0.5 + 0.48 * Math.sin(t * Math.PI * 12));
      case "zigzag": return par(24, (t, i) => i % 2 ? 0 : 1);
      case "dents": for (let i = 0; i < 16; i++) P.push([W * i / 16, H], [W * (i + 1) / 16, 0]); P.push([W, H]); return P;
      case "pli": return [[0, H], [W / 2, 0], [W, H]];
      case "creux": return [[0, 0], [W / 2, H], [W, 0]];
      case "arc": return par(60, t => 1 - Math.sin(t * Math.PI));
      case "festons": return par(240, t => 1 - Math.abs(Math.sin(t * Math.PI * 12)));
      case "escalier": for (let i = 0; i < 8; i++) P.push([W * i / 8, H * (1 - i / 7)], [W * (i + 1) / 8, H * (1 - i / 7)]); return P;
      case "cassee": return [[0, H * 0.75], [W * 0.18, H * 0.2], [W * 0.34, H * 0.62], [W * 0.55, 0], [W * 0.7, H * 0.85], [W * 0.86, H * 0.35], [W, H]];
      default: return [[0, H], [W, 0]];
    }
  }
  function traceDecoupe(b, c1, c2) {  // au-dessus de la ligne, c1 (ce qui précède) ; au-dessous, c2
    const W = MAX, H = Math.round(borne(n_(b.h, 48), 4, 300) * 2), c = toile(W, H), x = c.getContext("2d"), pose = P => { x.beginPath(); x.moveTo(0, H + 2); P.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(W, H + 2); x.closePath(); x.fill(); };
    x.fillStyle = c1; x.fillRect(0, 0, W, H); x.fillStyle = c2;
    if (b.f === "timbre") { x.fillRect(0, H / 2, W, H / 2); const n = Math.round(W / (H * 1.1)), e = W / n; for (let i = 0; i < n; i++) { x.fillStyle = c1; x.beginPath(); x.arc(e * (i + 0.5), H / 2, e * 0.3, 0, 7); x.fill(); } }
    else if (b.f === "double") { x.globalAlpha = 0.45; pose([[0, H * 0.72], [W, 0]]); x.globalAlpha = 1; pose([[0, H], [W, H * 0.34]]); }
    else pose(profil(b.f, W, H));
    return c;
  }

  /* ---------- un nom pour chaque fichier : le même tant que l'image et ses retouches sont les mêmes ---------- */
  function empreinte(o) { let a = 0x811c9dc5, b = 0x9747b28c; for (const c of "1" + JSON.stringify(o)) { const x = c.codePointAt(0); a = Math.imul(a ^ x, 0x01000193); b = Math.imul(b ^ x, 0x5bd1e995) ^ (b >>> 13); } return [a, b].map(x => (x >>> 0).toString(16).padStart(8, "0")).join("").slice(0, 14); }
  const propre = t => { const r = {}; Object.keys(t || {}).sort().forEach(k => { const v = t[k]; if (v != null && v !== "" && v !== 0 && !(Array.isArray(v) && !v.some(x => n_(x, 0)))) r[k] = v; }); return r; };
  const palier = larg => Math.min(600, Math.ceil(larg / 100) * 100);      // quelques largeurs seulement : bouger un espace d'un pixel ne refait pas l'image
  function cle(im, larg, fond, coul) {
    const t = propre(im.t); ["tc", "fd", "pc"].forEach(k => { if (t[k]) t[k] = coul(t[k]); });
    return empreinte([plusGrande(im.src).replace(/^.*\//, ""), t, palier(larg), decoupee(im.t) ? fond : 0]);
  }
  const fait = (n, x) => { faites.set(n, x); ecoutes.forEach(f => { try { f(n); } catch (e) { console.warn(e); } }); return x; };
  function prepare(n, fabrique) {     // dessine une fois chaque image, même demandée dix fois
    if (faites.has(n)) return Promise.resolve(faites.get(n));
    if (!encours.has(n)) encours.set(n, fabrique().then(x => { encours.delete(n); return fait(n, x); }, e => { encours.delete(n); return fait(n, { mal: e.message || "illisible" }); }));
    return encours.get(n);
  }
  const auSite = n => ["jpg", "png"].map(x => `mail-${n}.${x}`).find(x => (site.fichiers || []).includes(x));
  function image(im, larg, fond, coul) {
    const n = cle(im, larg, fond, coul);
    return prepare(n, async () => {
      const s = await lis(im.src), r = trace(s, im.t, palier(larg), fond, coul), type = r.plein ? "image/jpeg" : "image/png", b = await enBlob(r.c, type, 0.84);
      return { n: `mail-${n}.${r.plein ? "jpg" : "png"}`, w: r.c.width, h: r.c.height, b, u: URL.createObjectURL(b) };
    });
  }
  const cleDecoupe = (b, c1, c2) => empreinte(["d", b.f || "penche", n_(b.h, 48), c1, c2]);
  function decoupe(b, c1, c2) {
    const n = cleDecoupe(b, c1, c2);
    return prepare(n, async () => { const c = traceDecoupe(b, c1, c2), t = await enBlob(c, "image/png"); return { n: `mail-${n}.png`, w: c.width, h: c.height, b: t, u: URL.createObjectURL(t) }; });
  }

  /* ---------- ce que le moteur des mails demande (o.image, o.decoupe) ---------- */
  /* pour montrer : l'image de la mémoire si elle est prête, sinon le fichier déjà fait, sinon la photo telle quelle en attendant (ecoute prévient quand c'est prêt) */
  function pourVoir(coul) {
    return {
      image(im, larg, fond) {
        const src = (im && im.src) || ""; if (!src) return null;
        if (dehors(src)) return { u: src, w: 0, h: 0 };
        if (anime(src)) return { u: ici(src), w: 0, h: 0 };
        const n = cle(im, larg, fond, coul), x = faites.get(n); if (x && x.u) return { u: x.u, w: x.w, h: x.h };
        if (!x) image(im, larg, fond, coul);
        return { u: ici(src), w: 0, h: 0, attend: !x, mal: x && x.mal };
      },
      decoupe(b, larg, c1, c2) { const x = faites.get(cleDecoupe(b, c1, c2)); if (!x) decoupe(b, c1, c2); return { u: x && x.u ? x.u : "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" }; },
    };
  }
  /* pour envoyer : base + le fichier (qui doit être en ligne) ; note, dans l'image, le nom de son fichier. manque reçoit ceux qui ne sont pas encore dans le site */
  function pourEnvoi(base, coul, manque) {
    base = String(base || "").replace(/\/*$/, "/");
    const de = (n, fabrique, note) => { const la = auSite(n), x = faites.get(n); if (!la && manque) manque.push({ n, fabrique, note }); return la || (x && x.n) || `mail-${n}.jpg`; };
    return {
      image(im, larg, fond) {
        const src = (im && im.src) || ""; if (!src) return null;
        if (dehors(src)) return { u: src, w: 0, h: 0 };
        if (anime(src)) return { u: base + src.replace(/^(\.\.\/)+/, ""), w: 0, h: 0 };
        const n = cle(im, larg, fond, coul), f = de(n, () => image(im, larg, fond, coul), x => { im.fait = { n: x.n, w: x.w, h: x.h }; }), x = faites.get(n), t = im.fait && im.fait.n === f ? im.fait : x || {};
        return { u: base + "fichiers/" + f, w: t.w || 0, h: t.h || 0 };
      },
      decoupe(b, larg, c1, c2) { const f = de(cleDecoupe(b, c1, c2), () => decoupe(b, c1, c2), x => { b.fait = { n: x.n }; }); return { u: base + "fichiers/" + f.replace(/\.jpg$/, ".png") }; },
    };
  }
  /* pour joindre : les images voyagent dans le mail lui-même (cid:), le site n'a pas besoin d'être en ligne. L reçoit les fichiers ; attend, ce qui n'est pas encore dessiné */
  function pourJoindre(coul, L, attend) {
    const note = (n, fabrique) => { const x = faites.get(n); if (!x) { attend.push(fabrique()); return null; } if (x.b) L.set(x.n, x); return x.b ? { u: "cid:" + x.n, w: x.w || 0, h: x.h || 0 } : null; };
    return {
      image(im, larg, fond) {
        const src = (im && im.src) || ""; if (!src) return null; if (dehors(src)) return { u: src, w: 0, h: 0 };
        if (anime(src)) { const n = "a" + empreinte([src]); return note(n, () => prepare(n, async () => { const r = await fetch(ici(src)), b = await r.blob(); return { n: n + ".gif", b, u: ici(src) }; })); }
        return note(cle(im, larg, fond, coul), () => image(im, larg, fond, coul));
      },
      decoupe: (b, larg, c1, c2) => note(cleDecoupe(b, c1, c2), () => decoupe(b, c1, c2)) || { u: "" },
    };
  }
  async function range(manque, seul) {      // les fichiers qui manquent rejoignent ceux du site ; rend ceux qui n'ont pas pu. seul : aucun enregistrement ne suit
    const rates = [], lot = [], vus = new Set();
    for (const m of manque) {
      const x = await m.fabrique(); if (x.mal) { rates.push(x.mal); continue; }
      m.note(x); if (vus.has(x.n) || (site.fichiers || []).includes(x.n)) continue;
      vus.add(x.n); lot.push({ fichier: new File([x.b], x.n, { type: x.b.type }), tel: true });
    }
    if (lot.length) { const r = await xpMedias.importe(lot, { suite: !seul }); r.rates.forEach(x => rates.push(x.raison)); }
    return rates;
  }
  return { image, decoupe, pourVoir, pourEnvoi, pourJoindre, range, lis, ici, plusGrande, anime, dehors, rapport, DECOUPES, profil, mesures, attente: () => encours.size, ecoute: f => { ecoutes.add(f); return () => ecoutes.delete(f); } };
})();
