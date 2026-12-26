/* Origami Atelier : les banques d'images libres de droits, cherchées toutes ensemble depuis l'explorateur (explorateur.js).
   Chaque banque sait chercher et rend ses trouvailles sous la même forme : { banque, id, sorte (image, video, son), titre, auteur, page,
   licence, lienLicence, citer (auteur à citer), mini, moyen, film, survol (la vidéo, et sa petite version), fichiers: [adresses à copier,
   la meilleure d'abord], w, h (ou ratio, si seule la vignette le donne), duree, poids }.
   Ne sont demandées que des œuvres qu'on a le droit de modifier et d'employer pour une compagnie qui vend ses spectacles ; les images
   signalées comme faites par une IA sont écartées. Une trouvaille ne va sur le site qu'en copie (rapatrie), jamais par un lien vers la banque.
   Pour ajouter une banque : une entrée de BANQUES, rien d'autre.
   Les clés d'accès restent sur cet ordinateur (localStorage "mep-banques"), jamais dans le site ni dans le dépôt. */
"use strict";
const xpBanques = (() => {
  const REGLAGES = "mep-banques", JOUR = 864e5, LOURD = 38e6;      // LOURD : une vidéo ou un son de plus ne partirait pas vers le site
  let regl = (() => { try { return JSON.parse(localStorage.getItem(REGLAGES)) || {}; } catch (e) { return {}; } })();
  const garde = () => { try { localStorage.setItem(REGLAGES, JSON.stringify(regl)); } catch (e) {} };
  const sain = u => { u = String(u || "").trim().replace(/^http:/i, "https:"); return /^https:\/\/[^\s"'<>\\]+$/i.test(u) ? u : ""; };      // tout ce qui vient d'une banque est suspect : seulement des adresses https entières
  const texte = h => { const t = document.createElement("template"); t.innerHTML = String(h == null ? "" : h); t.content.querySelectorAll("style,script").forEach(e => e.remove()); return t.content.textContent.replace(/\s+/g, " ").trim().slice(0, 400); };      // sans balises
  const IA = /\b(ai|ia|artificial intelligence)[\s_-]*(generated|art|artwork|images?|photos?|creations?)\b|\b(generated|created|made|images?|art) (by|with|using|from) (an? )?(ai|artificial intelligence|generative)\b(?! weiwei)|(intelligence artificielle|\bpar (une )?ia\b)|\b(midjourney|dall[\s·_-]?e|stable[\s_-]?diffusion|text[\s-]to[\s-]image|generative[\s_-]ai|aiart|adobe firefly|craiyon)\b/i;
  const RESERVE = /©|\bcopyright|\ball rights reserved|\bused (with|by) permission|\blicen[sc]ed (to|from|by|and)\b/i;      // une œuvre de quelqu'un d'autre, glissée dans un fonds public
  const nu = xpMedias.nu;

  /* ---------- les réponses gardées une journée : revenir sur une recherche ne la redemande pas (Pixabay l'exige, Openverse compte chaque demande) ---------- */
  let coffre = null;
  const ouvre_ = () => coffre || (coffre = new Promise(ok => {
    try {
      const r = indexedDB.open("atelier-banques", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("r");
      r.onsuccess = () => { const b = r.result; try { const s = b.transaction("r", "readwrite").objectStore("r"), c = s.openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return; if (Date.now() - x.value.t > JOUR) x.delete(); x.continue(); }; } catch (e) {} ok(b); };
      r.onerror = r.onblocked = () => ok(null);
    } catch (e) { ok(null); }
  }));
  const dansCoffre = (mode, fn) => ouvre_().then(b => b && new Promise(ok => { try { const q = fn(b.transaction("r", mode).objectStore("r")); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch (e) { ok(null); } }));

  const arret = () => Object.assign(new Error("arrêté"), { arret: true });
  const refus = n => n === 429 ? "trop de demandes en peu de temps, réessayer dans une minute" : n >= 500 ? `en panne pour le moment, réessayer plus tard (erreur ${n})` : `demande refusée (erreur ${n})`;
  async function demande(url, o) {    // une question à une banque ; o.garde : la réponse vaut une journée ; o.attend, o.presse : voir aSonTour
    o = o || {};
    if (o.garde) { const x = await dansCoffre("readonly", s => s.get(o.garde)); if (x && Date.now() - x.t < JOUR) return x.v; }
    return WIKI.test(url) && navigator.onLine !== false ? aSonTour(url, o) : question(url, o);
  }
  async function question(url, o) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    if (o.signal) { if (o.signal.aborted) c.abort(); else o.signal.addEventListener("abort", () => c.abort()); }
    let r;
    try { r = await fetch(url, { method: o.method, body: o.body, headers: o.headers, signal: c.signal, credentials: "omit" }); if (!r.ok) throw Object.assign(new Error(refus(r.status)), { code: r.status, apres: r.headers.get("Retry-After"), corps: await r.text().catch(() => "") }); const v = await r.json(); if (o.garde) dansCoffre("readwrite", s => s.put({ t: Date.now(), v }, o.garde)); return v; }
    catch (e) { if (o.signal && o.signal.aborted) throw arret(); throw e.code ? e : new Error("ne répond pas"); }
    finally { clearTimeout(t); }
  }

  /* ---------- Wikimedia (Commons, et Wikipédia qui traduit un mot) compte les demandes d'une connexion, tous ses sites ensemble : 200 par minute pour un navigateur,
     10 pour une appli qu'il ne reconnaît pas (www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits). Au-delà, il répond 429 et demande une pause. Chaque demande attend donc son
     tour, jamais plus de PAR_MINUTE ; une pause se respecte, même l'appli relancée ; une courte s'attend, et la demande repart seule. Abandonnée avant son tour, elle ne part pas. ---------- */
  const WIKI = /^https:\/\/[\w.-]+\.(wikimedia|wikipedia)\.org\//, PAR_MINUTE = window.ATELIER_MAC ? 8 : 60, PATIENCE = 90000;
  let parties = [], enRoute = 0, refusees = 0;
  function tourWiki() {               // l'heure à laquelle une demande peut partir ; 0 : tout de suite
    const n = Date.now(); parties = parties.filter(t => n - t < 60000);
    return Math.max(regl.pauseW > n ? regl.pauseW : 0, parties.length < PAR_MINUTE ? 0 : parties[parties.length - PAR_MINUTE] + 60000);
  }
  const placeWiki = () => tourWiki() ? 0 : PAR_MINUTE - parties.length;      // combien peuvent partir maintenant
  const dors = (ms, signal) => new Promise((ok, non) => { const t = setTimeout(ok, ms); if (signal) signal.addEventListener("abort", () => { clearTimeout(t); non(arret()); }, { once: true }); });
  const pauseDite = q => Object.assign(new Error("trop de recherches en peu de temps, une pause est demandée"), { jusque: q });
  async function aSonTour(url, o) {   // o.attend(heure) : appelé tant qu'on attend ; o.presse : tout de suite ou pas du tout
    for (let essais = 0; ;) {
      if (o.signal && o.signal.aborted) throw arret();
      const q = tourWiki();
      if (q && (o.presse || q - Date.now() > PATIENCE)) throw pauseDite(q);
      if (q || enRoute > 1) { if (q && o.attend) o.attend(q); await dors(q ? Math.max(50, Math.min(1000, q - Date.now())) : 100, o.signal); continue; }
      parties.push(Date.now()); enRoute++;
      try { const v = await question(url, o); refusees = 0; return v; }
      catch (e) {
        if (e.code !== 429 && e.code !== 503) throw e;
        const n = +e.apres > 0 ? +e.apres * 1000 : Date.parse(e.apres || "") - Date.now();      // des secondes, ou une date ; l'en-tête n'est pas toujours lisible d'ici
        regl.pauseW = Date.now() + Math.min(864e5, n > 0 ? n : (e.code === 429 ? 60000 : 10000) * 2 ** Math.min(4, refusees)) + 500; refusees++; garde();
        if (++essais > 2) throw pauseDite(regl.pauseW);
      } finally { enRoute--; }
    }
  }
  const licenceCC = (l, v) => l === "cc0" ? "CC0" : l === "pdm" ? "Domaine public" : "CC " + l.toUpperCase() + (v ? " " + v : "");
  const mots = q => String(q || "").replace(/[|()"~*+\\/:<>[\]{}!^]+/g, " ").replace(/(^|\s)-+/g, "$1").replace(/\s+/g, " ").trim().slice(0, 90);      // ce qu'on tape, sans les signes qui ont un sens pour les moteurs
  const enUrl = u => { try { return encodeURI(decodeURI(u)).replace(/'/g, "%27"); } catch (e) { return u; } };
  const sens = (w, h) => !w || !h ? "" : w > h * 1.15 ? "paysage" : h > w * 1.15 ? "portrait" : "carre";

  /* ---------- Openverse ---------- */
  async function accesOpenverse(frais) {      // un accès personnel, s'il a été demandé (voir demandeOpenverse) : son jeton dure quelques heures
    const o = regl.openverse; if (!o || !o.id) return null;
    if (!frais && o.jeton && o.fin > Date.now() + 60000) return o.jeton;
    const j = await demande("https://api.openverse.org/v1/auth_tokens/token/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: o.id, client_secret: o.secret }).toString() });
    o.jeton = j.access_token; o.fin = Date.now() + (j.expires_in || 36000) * 1000; garde(); return o.jeton;
  }
  async function openverse(chemin, d) {
    if (regl.pauseO && regl.pauseO > Date.now()) throw Object.assign(new Error("limite du jour atteinte"), { jusque: regl.pauseO });
    const url = "https://api.openverse.org/v1/" + chemin, o = { signal: d.signal, garde: url };
    const cle = await accesOpenverse().catch(() => null);
    try { return await demande(url, Object.assign({}, o, cle ? { headers: { Authorization: "Bearer " + cle } } : {})); }
    catch (e) {
      if (e.code === 401 && cle) { const neuve = await accesOpenverse(true); return demande(url, Object.assign({}, o, { headers: { Authorization: "Bearer " + neuve } })); }
      if (e.code !== 429) throw e;
      const s = +((/available in (\d+) second/i.exec(e.corps) || [])[1] || 3600);
      if (s > 90) { regl.pauseO = Date.now() + s * 1000; garde(); throw Object.assign(new Error("limite du jour atteinte"), { jusque: regl.pauseO }); }
      throw new Error("trop de demandes d'un coup : réessayer dans une minute");
    }
  }

  const BANQUES = {
    pixabay: {
      nom: "Pixabay", mot: "Photos, dessins et vidéos, sans auteur à citer. Demande une clé gratuite.", site: "https://pixabay.com", genres: ["images", "photo", "dessin", "video"], cle: true,
      pret: () => !!regl.pixabay,
      async cherche(d) {
        const film = d.genre === "video", p = new URLSearchParams({ key: d.cle || regl.pixabay, q: mots(d.q).slice(0, 100), lang: "fr", safesearch: "true", per_page: "40", page: String(d.page || 1) });
        if (!film) p.set("image_type", d.genre === "photo" ? "photo" : d.genre === "dessin" ? "illustration" : "all");
        if (!film && d.sens === "paysage") p.set("orientation", "horizontal");
        if (!film && d.sens === "portrait") p.set("orientation", "vertical");
        const nue = new URLSearchParams(p); nue.delete("key");
        let j;
        try { j = await demande(`https://pixabay.com/api/${film ? "videos/" : ""}?${p}`, { signal: d.signal, garde: d.cle ? "" : "pixabay" + film + nue }); }
        catch (e) { if (e.code === 400 && /page/i.test(e.corps)) return { items: [], total: 0, suite: false }; if (e.code === 400 || e.message === "ne répond pas") throw Object.assign(new Error(e.code ? "la clé Pixabay ne marche pas" : "ne répond pas (la clé est-elle la bonne ?)"), { cle: true }); if (e.code === 429) throw new Error("trop de demandes d'un coup : réessayer dans une minute"); throw e; }
        const items = (j.hits || []).map(x => {
          const commun = { banque: "pixabay", id: String(x.id), auteur: texte(x.user), page: sain(x.pageURL), licence: "Licence Pixabay", lienLicence: "https://pixabay.com/service/license-summary/", citer: false, titre: titrePixabay(x), ia: x.isAiGenerated || IA.test(x.tags || "") };
          if (film) {
            const v = x.videos || {}, l = ["medium", "large", "small", "tiny"].map(k => v[k]).filter(y => y && y.url && (!y.size || y.size < LOURD)), g = l[0] || {}, petit = v.tiny && v.tiny.url ? v.tiny : v.small || g;
            return Object.assign(commun, { sorte: "video", mini: sain((v.small || g).thumbnail || (v.medium || g).thumbnail), moyen: sain((v.medium || g).thumbnail), film: sain((v.small && v.small.url ? v.small : g).url), survol: sain(petit.url), fichiers: l.map(y => sain(y.url)), w: g.width, h: g.height, poids: g.size, duree: x.duration });
          }
          const grande = sain(x.largeImageURL), apercu = sain(x.previewURL);
          return Object.assign(commun, { sorte: "image", mini: sain(x.webformatURL).replace(/_640(\.\w+)$/, "_340$1"), moyen: sain(x.webformatURL), fichiers: [grande, /_150\.jpg$/.test(apercu) ? apercu.replace(/_150\.jpg$/, "_1280.jpg") : "", sain(x.webformatURL)].filter(Boolean), w: x.imageWidth, h: x.imageHeight });
        });
        const vus = (d.page || 1) * 40;
        return { items, total: j.total || 0, suite: vus < Math.min(j.totalHits || 0, 500) };
      },
    },
    openverse: {
      nom: "Openverse", mot: "Photos, dessins et sons de Flickr, de musées et de dizaines d'autres fonds.", site: "https://openverse.org", genres: ["images", "photo", "dessin", "son"], compte: true,
      async cherche(d) {
        const son = d.genre === "son", q = mots(d.q), en = mots(d.en), p = new URLSearchParams({ q: en && nu(en) !== nu(q) ? `${/\s/.test(q) ? `(${q})` : q}|${/\s/.test(en) ? `(${en})` : en}` : q, page: String(d.page || 1), page_size: "20" });
        if (d.libre) p.set("license", "cc0,pdm"); else p.set("license_type", "commercial,modification");
        if (d.genre === "photo") p.set("category", "photograph");
        if (d.genre === "dessin") p.set("category", "illustration,digitized_artwork");
        if (!son && d.sens) p.set("aspect_ratio", { paysage: "wide", portrait: "tall", carre: "square" }[d.sens]);
        if (d.sans && d.sans.length) p.set("excluded_source", d.sans.join(","));
        const j = await openverse((son ? "audio/?" : "images/?") + p, d);
        const items = (j.results || []).map(x => {
          const lib = x.license === "cc0" || x.license === "pdm", tags = (x.tags || []).map(t => t && t.name).join(" ");
          const commun = { banque: "openverse", id: String(x.id), titre: texte(x.title) || "Sans titre", auteur: texte(x.creator), lienAuteur: sain(x.creator_url), page: sain(x.foreign_landing_url), source: texte(x.source), licence: licenceCC(String(x.license || ""), x.license_version), lienLicence: sain(x.license_url), citer: !lib, poids: x.filesize || 0, ia: IA.test([x.title, tags, x.creator].join(" ")) };
          if (son) return Object.assign(commun, { sorte: "son", duree: Math.round((x.duration || 0) / 1000), film: sain(x.url), mini: sain(x.thumbnail), fichiers: [sain(x.url)] });
          const v = sain(x.thumbnail);
          return Object.assign(commun, { sorte: "image", mini: v || sain(x.url), moyen: v || sain(x.url), fichiers: [v ? v + "?full_size=true" : "", sain(x.url)].filter(Boolean), w: x.width, h: x.height });
        });
        return { items, total: j.result_count || 0, suite: (d.page || 1) < Math.min(j.page_count || 0, 12) };
      },
    },
    commons: {
      nom: "Wikimedia Commons", mot: "Les images, les vidéos et les sons de Wikipédia.", site: "https://commons.wikimedia.org", genres: ["images", "photo", "dessin", "video", "son"],
      async cherche(d) {
        const q = mots(d.q), en = mots(d.en), film = d.genre === "video", son = d.genre === "son", N = 40;
        const quoi = !en || nu(en) === nu(q) ? q : /\s/.test(q) || /\s/.test(en) ? en : `(${q} OR ${en})`;
        const p = new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", generator: "search", gsrnamespace: "6", gsrlimit: String(N), gsroffset: String(((d.page || 1) - 1) * N),
          gsrsearch: `${d.genre === "vecteur" ? "filemime:svg+xml" : "filetype:" + (film ? "video" : son ? "audio" : d.genre === "photo" ? "bitmap" : d.genre === "dessin" ? "drawing" : "bitmap|drawing")} ${quoi} -incategory:"AI-generated images"`, prop: film || son ? "videoinfo" : "imageinfo" });
        const pre = film || son ? "vi" : "ii";
        p.set(pre + "prop", "url|size|mime|extmetadata" + (film || son ? "|derivatives" : "")); p.set(pre + "urlwidth", film ? "640" : "500");
        p.set(pre + "extmetadatafilter", "Artist|Credit|LicenseShortName|LicenseUrl|License|AttributionRequired|Categories|ObjectName|ImageDescription"); p.set(pre + "extmetadatalanguage", "fr");
        const url = "https://commons.wikimedia.org/w/api.php?" + p, j = await demande(url, { signal: d.signal, garde: url, attend: d.attend });
        const pages = ((j.query || {}).pages || []).slice().sort((a, b) => a.index - b.index), items = [];
        pages.forEach(x => {
          const i = (x.imageinfo || x.videoinfo || [])[0]; if (!i) return;
          const m = i.extmetadata || {}, v = k => texte((m[k] || {}).value), code = v("License").toLowerCase(), nom = v("LicenseShortName"), lib = /^(cc0|cc-zero|pd|publicdomain)/.test(code) || /public domain|domaine public|^cc0|no restrictions|sans restriction/i.test(nom);
          if (!nom || /fair use|non-commercial|\bnc\b|\bnd\b/i.test(nom + " " + code)) return;      // sans licence claire, on passe
          if (d.libre && !lib) return;
          const commun = { banque: "commons", id: String(x.pageid), titre: v("ObjectName") || String(x.title || "").replace(/^[^:]+:|\.\w+$/g, ""), auteur: v("Artist").slice(0, 120), page: sain(i.descriptionurl), licence: lib && !/^cc0/i.test(nom) ? "Domaine public" : nom, lienLicence: sain(v("LicenseUrl")), citer: !lib, w: i.width, h: i.height, poids: i.size, ia: IA.test([v("Categories").replace(/\|/g, " . "), x.title, v("Artist"), v("Credit")].join(" ")) };
          if (film || son) {
            const deriv = (i.derivatives || []).filter(y => y.src && y.transcodekey), prend = r => deriv.find(y => r.test(y.transcodekey)), url0 = sain(i.url);
            if (son) { const mp3 = prend(/mp3/), f = [mp3 && sain(mp3.src), url0].filter(Boolean); items.push(Object.assign(commun, { sorte: "son", film: f[0], fichiers: f, duree: Math.round(i.duration || 0), w: 0, h: 0 })); return; }
            const f = [prend(/^720p\.vp9/), prend(/^480p\.vp9/), prend(/^360p\.vp9/), prend(/^1080p\.vp9/)].filter(Boolean).map(y => sain(y.src)); if (/webm|mp4/.test(i.mime) && i.size < LOURD) f.push(url0);
            if (!f.length) return;
            const petit = prend(/^(360|240)p\.vp9/); items.push(Object.assign(commun, { sorte: "video", mini: sain(i.thumburl), moyen: sain(i.thumburl), film: f.find(u => /480p/.test(u)) || f[0], survol: petit ? sain(petit.src) : "", fichiers: f, duree: Math.round(i.duration || 0), poids: 0 })); return;
          }
          const orig = sain(i.url), t = sain(i.thumburl) || orig, lisible = /^image\/(jpeg|png|webp|gif)$/.test(i.mime), svg = /svg/.test(i.mime), a = w => t.replace(/\/500px-/, `/${w}px-`), coupe = /\/500px-/.test(t);      // Commons fabrique ses tailles à la demande : 500, 960, 1280, 1920
          if (!svg && (i.width < 500 || i.height < 300)) return;      // trop petite pour une page
          if (d.sens && sens(i.width, i.height) !== d.sens) return;
          items.push(Object.assign(commun, svg ? { svg: orig } : {}, { sorte: "image", mini: t, moyen: coupe && (svg || i.width > 960) ? a(960) : t, fichiers: [coupe && (svg || i.width > 1920) ? a(1920) : lisible ? orig : "", coupe && i.width > 1280 ? a(1280) : "", lisible ? orig : t].filter(Boolean) }));
        });
        return { items, total: 0, suite: !!j.continue && (d.page || 1) < 25 };
      },
    },
    nasa: {
      nom: "NASA", mot: "L'espace, la Terre vue d'en haut, les fusées et ceux qui les font voler.", site: "https://images.nasa.gov", genres: ["images", "photo", "video"],
      // Ses serveurs gardent leur première réponse pour tout le monde : une image déjà montrée quelque part revient sans l'autorisation d'être copiée. La même adresse
      // écrite autrement (~ ou %7E, c'est pareil) redemande l'image, et l'autorisation avec. On montre donc la première écriture et on copie par la seconde.
      copie: u => [u.replace(/~/g, "%7E"), u.replace(/~/g, "%7e"), u],
      async cherche(d) {
        const film = d.genre === "video", p = new URLSearchParams({ q: mots(d.en || d.q), media_type: film ? "video" : "image", page_size: "40", page: String(d.page || 1) }), url = "https://images-api.nasa.gov/search?" + p;
        const j = await demande(url, { signal: d.signal, garde: url }), c = j.collection || {}, items = [];
        (c.items || []).forEach(x => {
          const i = (x.data || [])[0] || {}, l = (x.links || []).filter(y => y.render === "image" && y.href).map(y => ({ u: sain(enUrl(y.href)), w: y.width || 0, h: y.height || 0, r: y.rel })).filter(y => y.u);
          if (!l.length || RESERVE.test([i.title, i.photographer, i.description].join(" "))) return;
          const vus = l.filter(y => y.r !== "preview" && /\.(jpe?g|png)$/i.test(y.u)).sort((a, b) => a.w - b.w), bon = vus.filter(y => y.w <= 2600).pop() || vus[0] || l[0], g = vus[vus.length - 1] || bon, moyen = vus.find(y => y.w >= 900) || bon;
          const commun = { banque: "nasa", id: String(i.nasa_id || ""), titre: texte(i.title), auteur: texte(i.photographer || i.secondary_creator) || "NASA" + (i.center ? " · " + texte(i.center) : ""), page: sain("https://images.nasa.gov/details/" + encodeURIComponent(i.nasa_id || "")), licence: "Domaine public", lienLicence: "https://www.nasa.gov/nasa-brand-center/images-and-media/", citer: false, conseil: "La NASA demande qu'on la cite, et que rien ne laisse croire qu'elle soutient le spectacle.",
            mini: (l.find(y => y.r === "preview") || l[0]).u, moyen: moyen.u, w: g.w, h: g.h, ia: IA.test([i.title, (i.keywords || []).join(" ")].join(" ")) };
          if (film) {       // ses films ont tous les mêmes tailles, à côté de leur vignette : medium (1280 × 720), small (640 × 360), preview (480 × 270) ; les plus vieux n'ont que orig et preview
            const base = /^https:\/\/images-assets\.nasa\.gov\/video\/[^~]+(?=~)/.exec(moyen.u), t = k => `${base[0]}~${k}.mp4`; if (!base) return;
            items.push(Object.assign(commun, { sorte: "video", w: 0, h: 0, ratio: g.w && g.h ? g.w / g.h : 0, film: t("medium"), survol: t("preview"), fichiers: ["medium", "small", "orig", "preview"].map(t) })); return;
          }
          if (d.sens && sens(g.w, g.h) !== d.sens) return;
          items.push(Object.assign(commun, { sorte: "image", fichiers: [bon.u].concat(vus.filter(y => y !== bon && y.w && y.w < bon.w).reverse().map(y => y.u)) }));
        });
        const t = ((c.metadata || {}).total_hits) || 0;
        return { items, total: t, suite: (d.page || 1) * 40 < Math.min(t, 10000) };
      },
    },
  };
  const titrePixabay = x => { const u = /\/([^/]+)-\d+\/?$/.exec(x.pageURL || ""), t = u && /[a-zà-ÿ]/i.test(u[1]) ? decodeURIComponent(u[1]).replace(/-/g, " ") : texte(x.tags); return t ? t[0].toUpperCase() + t.slice(1) : "Image Pixabay"; };

  /* ---------- le mot anglais : la plupart de ces fonds sont légendés en anglais ---------- */
  const LEXIQUE = {};
  ("cirque contemporain=contemporary circus|cirque=circus|corde lisse=aerial rope|corde volante=cloud swing|corde raide=tightrope|corde a linge=clothesline|corde=rope|tissu aerien=aerial silks|tissus aeriens=aerial silks|trapeze volant=flying trapeze|trapeze=trapeze|trapeziste=trapeze artist|mat chinois=chinese pole|fil de fer=tightrope|fil=wire|funambule=tightrope walker|funambules=tightrope walkers|fildeferiste=tightrope walker|acrobate=acrobat|acrobates=acrobats|acrobatie=acrobatics|acrobaties=acrobatics|main a main=hand to hand acrobatics|portes acrobatiques=partner acrobatics|equilibriste=balancing act|equilibre=balance|desequilibre=imbalance|contorsion=contortion|contorsionniste=contortionist|jonglage=juggling|jongleur=juggler|jongleuse=juggler|jongler=juggling|massues=juggling clubs|massue=juggling club|balles=balls|balle=ball|anneaux=rings|cerceau aerien=aerial hoop|cerceau=hoop|cerceaux=hoops|houla hoop=hula hoop|diabolo=diabolo|bolas=poi|clown=clown|clowns=clowns|nez rouge=red nose clown|magicien=magician|magicienne=magician|magie=magic|illusion=illusion|cartes a jouer=playing cards|marionnette=puppet|marionnettes=puppets|pantin=marionette|ombres chinoises=shadow puppets|chapiteau=circus tent|piste=circus ring|gradins=bleachers|roue cyr=cyr wheel|roue allemande=wheel gymnastics|bascule=teeterboard|trampoline=trampoline|cracheur de feu=fire breather|cracheuse de feu=fire breather|jongleur de feu=fire juggler|feu=fire|flammes=flames|flamme=flame|echasses=stilts|echassier=stilt walker|monocycle=unicycle|dompteur=animal tamer|fanfare=brass band|caravane=caravan|roulotte=gypsy wagon|fete foraine=funfair|foraine=funfair|manege=carousel|grande roue=ferris wheel|parade=parade|defile=parade|"
  + "danse contemporaine=contemporary dance|danse=dance|danseur=dancer|danseuse=dancer|danseurs=dancers|theatre de rue=street theatre|arts de la rue=street performance|artiste de rue=street performer|theatre=theatre|scene=stage|rideau rouge=red curtain|rideau=curtain|rideaux=curtains|coulisses=backstage|loge=dressing room|projecteur=spotlight|projecteurs=stage lights|lumiere=light|lumieres=lights|ombre=shadow|ombres=shadows|silhouette=silhouette|fumee=smoke|brouillard=fog|brume=mist|masque=mask|masques=masks|costume=costume|costumes=costumes|maquillage=makeup|spectacle=performance|spectacle de rue=street performance|public=audience|foule=crowd|fete=party|festival=festival|affiche ancienne=vintage poster|affiche=poster|affiches=posters|musique=music|musicien=musician|musiciens=musicians|musicienne=musician|chanteur=singer|chanteuse=singer|accordeon=accordion|violon=violin|violoncelle=cello|contrebasse=double bass|guitare=guitar|tambour=drum|batterie=drums|trompette=trumpet|piano=piano|orchestre=orchestra|"
  + "papier plie=folded paper|papier=paper|pliage=paper folding|pliages=folded paper|origami=origami|grue en papier=paper crane|grue=crane|avion en papier=paper plane|bateau en papier=paper boat|carton=cardboard|engrenage=gear|engrenages=gears|rouages=clockwork|horloge=clock|montre=watch|machine=machine|mecanique=mechanical|poubelle=trash can|poubelles=trash cans|dechets=garbage|ordures=garbage|jouet=toy|jouets=toys|poupee=doll|valise=suitcase|valises=suitcases|chaise=chair|chaises=chairs|table=table|fauteuil=armchair|lit=bed|lampe=lamp|ampoule=light bulb|bougie=candle|bougies=candles|miroir=mirror|escalier=stairs|echelle=ladder|porte=door|portes=doors|fenetre=window|fenetres=windows|cle=key|cles=keys|parapluie=umbrella|chapeau=hat|chaussure=shoe|chaussures=shoes|robe=dress|gants=gloves|ballon=balloon|ballons=balloons|bulle=bubble|bulles=bubbles|bulles de savon=soap bubbles|livre=book|livres=books|lettre=letter|telephone=telephone|television=television|velo=bicycle|voiture=car|train=train|bateau=boat|avion=airplane|cuisine=kitchen|pates=pasta|assiette=plate|"
  + "vache=cow|cheval=horse|chevaux=horses|oiseau=bird|oiseaux=birds|corbeau=crow|loup=wolf|ours=bear|renard=fox|chat=cat|chien=dog|poisson=fish|papillon=butterfly|araignee=spider|elephant=elephant|lion=lion|tigre=tiger|singe=monkey|serpent=snake|dragon=dragon|vouivre=wyvern|monstre=monster|fantome=ghost|sorciere=witch|fee=fairy|sirene=mermaid|squelette=skeleton|crane=skull|ange=angel|diable=devil|roi=king|reine=queen|"
  + "femme=woman|femmes=women|homme=man|hommes=men|fille=girl|petite fille=little girl|garcon=boy|enfant=child|enfants=children|bebe=baby|vieux=old|vieille=old|grand mere=grandmother|grand pere=grandfather|famille=family|groupe=group|amis=friends|couple=couple|main=hand|mains=hands|pied=foot|pieds=feet|oeil=eye|yeux=eyes|visage=face|portrait=portrait|corps=body|dos=back|cheveux=hair|sourire=smile|rire=laugh|larme=tear|colere=anger|peur=fear|joie=joy|tristesse=sadness|solitude=loneliness|reve=dream|cauchemar=nightmare|sommeil=sleep|saut=jump|chute=fall|vol=flight|course=run|marche=walk|"
  + "foret=forest|arbre=tree|arbres=trees|feuille=leaf|feuilles=leaves|fleur=flower|fleurs=flowers|herbe=grass|jardin=garden|champ=field|montagne=mountain|montagnes=mountains|mer=sea|ocean=ocean|plage=beach|lac=lake|riviere=river|eau=water|goutte=drop|pluie=rain|neige=snow|glace=ice|orage=thunderstorm|eclair=lightning|vent=wind|nuage=cloud|nuages=clouds|ciel etoile=starry sky|ciel=sky|etoile=star|etoiles=stars|lune=moon|pleine lune=full moon|soleil=sun|coucher de soleil=sunset|terre=earth|planete=planet|espace=outer space|fusee=rocket|galaxie=galaxy|nuit=night|jour=day|hiver=winter|ete=summer|automne=autumn|printemps=spring|ville=city|village=village|rue=street|rues=streets|place=square|toit=roof|toits=rooftops|immeuble=building|usine=factory|usine abandonnee=abandoned factory|gare=train station|pont=bridge|mur=wall|mur de briques=brick wall|briques=bricks|beton=concrete|bois=wood|metal=metal|rouille=rust|pierre=stone|sable=sand|verre=glass|tissu=fabric|dentelle=lace|plume=feather|plumes=feathers|peinture=paint|encre=ink|tache=stain|taches=stains|crayon=pencil|craie=chalk|graffiti=graffiti|dessin=drawing|dessins=drawings|gravure=engraving|gravure ancienne=old engraving|collage=collage|texture=texture|fond=background|motif=pattern|cadre=frame|"
  + "rouge=red|noir=black|noire=black|blanc=white|blanche=white|noir et blanc=black and white|bleu=blue|bleue=blue|jaune=yellow|vert=green|verte=green|violet=purple|violette=purple|rose=pink|orange=orange|gris=grey|dore=golden|or=gold|argent=silver|sombre=dark|clair=light|flou=blur|ancien=vintage|ancienne=vintage|anciens=vintage|abandonne=abandoned|abandonnee=abandoned|grand=big|grande=big|petit=small|petite=small|drole=funny|etrange=strange|bizarre=weird|magique=magical|geant=giant|geante=giant|casse=broken|cassee=broken|vide=empty|seul=alone|seule=alone")
    .split("|").forEach(x => { const [f, e] = x.split("="); LEXIQUE[f] = e; });
  const OUTILS = new Set("le la les l un une des du de d a au aux en et ou sur sous dans avec sans pour par son sa ses mon ma mes ce cette qui que".split(" "));
  async function enAnglais(q) {       // du français à l'anglais : le lexique d'abord (le cirque a ses mots à lui), puis Wikipédia ; rend "" si rien n'est sûr
    const propre = nu(mots(q)).replace(/['’]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim(); if (!propre) return "";
    const l = propre.split(" "), sortie = [], inconnus = [];
    for (let i = 0; i < l.length;) {
      let n = Math.min(4, l.length - i);
      for (; n > 0; n--) if (LEXIQUE[l.slice(i, i + n).join(" ")]) break;
      if (n) { sortie.push(LEXIQUE[l.slice(i, i + n).join(" ")]); i += n; continue; }
      if (!OUTILS.has(l[i])) { inconnus.push(sortie.length); sortie.push(l[i]); }
      i++;
    }
    if (!inconnus.length) return sortie.join(" ");
    try {
      const titres = [mots(q)].concat(l.length > 1 ? inconnus.slice(0, 4).map(k => mots(q).split(/[\s'’-]+/).find(m => nu(m) === sortie[k]) || sortie[k]) : []);
      const url = "https://fr.wikipedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", prop: "langlinks|pageprops", ppprop: "disambiguation", lllang: "en", lllimit: "20", redirects: "1", titles: titres.join("|") });
      const j = (await demande(url, { garde: url, presse: true })).query || {}, va = {}, de = {};
      (j.normalized || []).concat(j.redirects || []).forEach(x => { va[nu(x.from)] = x.to; });
      (j.pages || []).forEach(x => { const e = x.langlinks && x.langlinks[0]; if (e && !(x.pageprops && "disambiguation" in x.pageprops)) de[nu(x.title)] = String(e.title || "").replace(/\s*\(.*\)$/, ""); });
      const cherche_ = t => { let k = nu(t); for (let n = 0; n < 4; n++) { if (de[k]) return de[k]; if (!va[k]) return ""; k = nu(va[k]); } return ""; };
      const tout = cherche_(titres[0]); if (tout) return tout.toLowerCase();
      let sur = l.length > inconnus.length; inconnus.forEach((k, n) => { const e = titres[n + 1] && cherche_(titres[n + 1]); if (e) { sortie[k] = e.toLowerCase(); sur = true; } });
      return sur ? sortie.join(" ") : "";
    } catch (e) { return sortie.length > inconnus.length ? sortie.join(" ") : ""; }
  }

  /* ---------- chercher, copier ---------- */
  async function cherche(id, d) {
    const r = await BANQUES[id].cherche(d), avant = r.items.length;
    r.items = r.items.filter(x => !x.ia && x.fichiers.filter(Boolean).length); r.ecartees = avant - r.items.length;
    return r;
  }
  async function rapatrie(x, suivi) { // copie le fichier d'une trouvaille sur cet ordinateur : { fichier: File, fiche }
    const max = x.sorte === "image" ? 60e6 : LOURD, ecritures = BANQUES[x.banque].copie || (u => [u]); let der = null, lourd = 0;
    for (const f of x.fichiers.filter(Boolean)) for (const u of ecritures(f)) {
      const c = new AbortController(); let t = setTimeout(() => c.abort(), 30000);
      try {
        const r = await fetch(u, { signal: c.signal, credentials: "omit" }); if (!r.ok) throw Object.assign(new Error("erreur " + r.status), { suivant: true });
        const annonce = +r.headers.get("content-length") || 0, total = annonce || x.poids || 0, morceaux = [], type = (r.headers.get("content-type") || "").split(";")[0]; let lu = 0;
        if (/^(text|application\/(json|xml))/.test(type)) throw new Error("réponse inattendue");
        if (annonce > max) throw Object.assign(new Error("trop lourd"), { lourd: annonce });
        if (r.body && r.body.getReader) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; clearTimeout(t); t = setTimeout(() => c.abort(), 30000); morceaux.push(value); lu += value.length; if (lu > max) throw Object.assign(new Error("trop lourd"), { lourd: lu }); if (suivi && total) suivi(Math.min(1, lu / total)); } } else morceaux.push(await r.blob());
        const b = new Blob(morceaux, { type }), ext = (/\.(jpe?g|png|webp|gif|svg|mp4|webm|mov|mp3|ogg|oga|opus|wav|flac|m4a)(?:$|\?)/i.exec(u) || [])[1] || { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm", "audio/mpeg": "mp3", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/flac": "flac" }[type] || { image: "jpg", video: "mp4", son: "mp3" }[x.sorte];
        if (!b.size) throw new Error("fichier vide");
        return { fichier: new File([b], (x.titre || BANQUES[x.banque].nom).slice(0, 80).replace(/[\\/:]+/g, " ") + "." + ext.toLowerCase(), { type: type || "" }), fiche: { nom: (x.titre || "Image").slice(0, 120), credit: credit(x) } };
      } catch (e) { der = e; c.abort(); if (e.lourd) lourd = Math.min(lourd || Infinity, e.lourd); if (e.lourd || e.suivant) break; } finally { clearTimeout(t); }      // trop lourd ou absent : la taille d'en dessous
    }
    if (lourd) throw new Error(`${x.sorte === "image" ? "cette image" : x.sorte === "video" ? "cette vidéo" : "ce son"} pèse ${Math.round(lourd / 1e6)} Mo dans sa plus petite taille, et le site accepte 40 Mo par fichier`);
    throw Object.assign(new Error("cette banque ne laisse pas copier ce fichier d'ici"), { page: x.page, detail: der && der.message });
  }
  const credit = x => { const c = { titre: x.titre, auteur: x.auteur, lienAuteur: x.lienAuteur, licence: x.licence, lienLicence: x.lienLicence, page: x.page, banque: BANQUES[x.banque].nom + (x.source && !/openverse/i.test(x.source) ? ` (${x.source})` : ""), citer: x.citer || undefined }; for (const k in c) if (!c[k]) delete c[k]; return c; };
  const phrase = c => [c.titre ? `« ${c.titre} »` : "", c.auteur, c.licence, c.banque ? "via " + c.banque : ""].filter(Boolean).join(", ");      // le crédit, en texte
  const phraseHtml = c => {           // le même, avec ses liens (les licences Creative Commons demandent le lien vers l'œuvre et vers la licence)
    const lien = (t, u) => { u = sain(u); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t); };
    return [c.titre ? lien(`« ${c.titre} »`, c.page) : "", c.auteur ? lien(c.auteur, c.lienAuteur) : "", c.licence ? lien(c.licence, c.lienLicence) : "", c.banque ? "via " + esc(c.banque) : ""].filter(Boolean).join(", ");
  };

  /* ---------- les accès ---------- */
  async function reglePixabay(cle) {  // la clé est essayée avant d'être gardée ; vide : on l'oublie
    cle = String(cle || "").trim(); if (!cle) { delete regl.pixabay; garde(); return; }
    if (!/^\d{4,}-[0-9a-z]{10,}$/i.test(cle)) throw new Error("une clé Pixabay ressemble à 12345678-0a1b2c3d4e5f…");
    await BANQUES.pixabay.cherche({ q: "cirque", genre: "photo", cle }); regl.pixabay = cle; garde();
  }
  async function demandeOpenverse(mail) {      // l'accès gratuit d'Openverse : il écrit à cette adresse, il faut cliquer le lien du message
    const j = await demande("https://api.openverse.org/v1/auth_tokens/register/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Origami Atelier " + Math.random().toString(36).slice(2, 8), description: "Recherche d'images libres depuis l'éditeur du site d'une compagnie de cirque", email: mail }) });
    regl.openverse = { id: j.client_id, secret: j.client_secret }; delete regl.pauseO; garde();
  }
  return {
    BANQUES, cherche, rapatrie, enAnglais, credit, phrase, phraseHtml, reglePixabay, demandeOpenverse, outils: { demande, sain, texte },      // outils : pour les banques de symboles (symboles.js)
    placeWiki, pret: id => !BANQUES[id].pret || BANQUES[id].pret(), acces: id => id === "openverse" ? !!(regl.openverse && regl.openverse.id) : !!regl[id],
    pauseOpenverse: () => regl.pauseO > Date.now() ? regl.pauseO : 0, oublieOpenverse: () => { delete regl.openverse; garde(); },
  };
})();
