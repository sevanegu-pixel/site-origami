/* Origami Atelier : les réglages du site, ceux qui valent pour toutes ses pages et toutes ses versions : son nom, sa langue, son adresse, l'icône de
   l'onglet, ce que disent Google et les partages, l'adresse de contact, les anciennes adresses qui renvoient vers les pages d'aujourd'hui, la connexion
   au site en ligne. Ils se règlent dans une fenêtre qu'on garde de côté (fenetreSite ; flottant.js) et valent tout de suite, sans « Valider » ;
   ⌘Z les annule comme le reste (fil.js). « Enregistrer » les garde avec le reste.
   Ils sont rangés dans pages["*\/*"].page.site, où n'est noté que ce qui change du gabarit :
     { nom, desc, image, langue, teinte, cache, verif, mail, adresse, anciennes: [{ de: "/ancienne", vers: "page.html" }], icone: { s, u, t, … } }
   mep.py les vérifie (reglages_site) et les pose dans les pages fabriquées (pose_site, a_la_racine, annexes).
   icone.s : "image" (src, fit, z, x, y, marge) ou "lettres" (l, font, gras, ital, color, taille, x, y), sur un fond (fond, r : coins, en %). Le site
   prend deux fichiers png que l'appli en fabrique : icone.u (l'onglet) et icone.t (l'écran d'accueil d'un téléphone), refaits par avantSortie() avant
   que le site s'enregistre, se montre dans le navigateur ou s'exporte. */
"use strict";
const CLE_SITE = "*/*";
const reglagesSite = () => ((store.pages[CLE_SITE] || {}).page || {}).site || {};
const fabriqueSite = () => site.fabrique || {};      // ce que la fabrication sait déjà du site (FABRIQUE dans build.py) : son adresse de contact, la sienne, ses anciennes adresses
const DEPOT_SITE = /^(fichiers|photos|videos)\/[\w.-]+$/;      // un fichier du site, comme destination d'une ancienne adresse
const cibleAncienne = v => { if (/^https?:/i.test(v)) return v; v = String(v).replace(/^\/+|\/+$/g, ""); return !v ? "index.html" : /\.html(#|$)/.test(v) || DEPOT_SITE.test(v) ? v : v + ".html"; };
const anciennesFabrique = () => Object.entries(fabriqueSite().anciennes || {}).map(([de, vers]) => ({ de, vers: cibleAncienne(vers) }));
const anciennesSite = () => reglagesSite().anciennes || anciennesFabrique();
const mailSite = () => reglagesSite().mail || fabriqueSite().mail || "";
const envoiSite = () => reglagesSite().envoi || fabriqueSite().envoi || "";      // l'adresse du script Google qui fait arriver les formulaires par mail (envoi-formulaires.js)
function regleSite(fn) {              // change les réglages du site ; rend faux si on ne peut pas y toucher
  if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour toucher aux réglages du site."); return false; }
  const s = copie(reglagesSite()), l = x => JSON.stringify(x || []);
  fn(s);
  if (s.anciennes && l(s.anciennes) === l(anciennesFabrique())) delete s.anciennes;      // une liste vide reste notée si le gabarit en avait : on les a toutes retirées
  for (const c in s) if (c !== "anciennes" && !plein(s[c])) delete s[c];
  const e = store.pages[CLE_SITE] || {}, p = Object.assign({}, e.page, { site: s }); if (!Object.keys(s).length) delete p.site;
  if (Object.keys(p).length) store.pages[CLE_SITE] = Object.assign({}, e, { page: p }); else delete store.pages[CLE_SITE];      // à côté de « site » : les mails du site (mails-modeles.js)
  marque(CLE_SITE);
  return true;
}

/* ---------- l'adresse de contact ---------- */
const motifMail = a => new RegExp("(^|[^\\w.+-])" + a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\w-]|\\.\\w)", "g");      // l'adresse entière, jamais un bout d'une autre
function changeTextes(o, f) {         // f sur toutes les chaînes de o, sur place ; sur ses clés aussi (le repère d'un lien de menu porte son adresse)
  const c = Object.keys(o), n = Array.isArray(o) ? c : c.map(f);
  c.forEach(k => { const v = o[k]; if (typeof v === "string") o[k] = f(v); else if (v && typeof v === "object") changeTextes(v, f); });
  if (n.some((k, i) => k !== c[i])) { const v = c.map(k => o[k]); c.forEach(k => delete o[k]); n.forEach((k, i) => { o[k] = v[i]; }); }      // chaque clé garde sa place
  return o;
}
function poseMail() {                 // le gabarit écrit son adresse à lui dans ses pages : la page ouverte montre celle des réglages (sur le site, c'est mep.py)
  if (!doc) return;
  const neuf = mailSite(); let S = doc.querySelector("script[data-formulaires]");
  const vieux = [...new Set([fabriqueSite().mail, S && S.getAttribute("data-mail"), doc.__mepMail])].filter(a => a && a !== neuf);
  if (!S && neuf) { S = doc.createElement("script"); S.type = "text/plain"; S.setAttribute("data-formulaires", ""); doc.head.appendChild(S); }      // un formulaire sans adresse à lui la lit ici (vivant.js)
  if (S) { S.setAttribute("data-mail", neuf); if (envoiSite()) S.setAttribute("data-envoi", envoiSite()); else S.removeAttribute("data-envoi"); }
  doc.__mepMail = neuf;
  if (!neuf || !vieux.length) return;
  const re = vieux.map(motifMail), la = t => vieux.some(a => t.includes(a)), f = t => la(t) ? re.reduce((x, m) => x.replace(m, (tout, avant) => avant + neuf), t) : t;
  const W = doc.createTreeWalker(doc.documentElement, 4), textes = []; while (W.nextNode()) textes.push(W.currentNode);
  textes.forEach(n => { if (la(n.data) && !/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)) n.data = f(n.data); });
  doc.querySelectorAll("*").forEach(e => {
    if (e !== S) [...e.attributes].forEach(a => { if (la(a.value)) a.value = f(a.value); });
    if (e.__mepOrig) e.__mepOrig = f(e.__mepOrig);      // ce que l'élément disait avant qu'on le change (rendu, dans editeur.js)
    if (e.__mepAttrs) changeTextes(e.__mepAttrs, f);
  });
}
function suisMail(avant) {            // l'adresse du site n'est plus « avant » : tout ce qu'on a posé et qui la portait prend la nouvelle, dans toutes les pages
  const neuf = mailSite(); if (!avant || !neuf || neuf === avant) return;
  const m = motifMail(avant), la = t => t.includes(avant), f = t => la(t) ? t.replace(m, (tout, a) => a + neuf) : t;
  const parts = ["el", "aj", "sec", "cop", "ord", "page"];
  Object.keys(store.pages).forEach(k => {
    const e = store.pages[k]; if (k === CLE_SITE || !la(JSON.stringify(parts.map(q => e[q])))) return;
    parts.forEach(q => { if (e[q]) changeTextes(e[q], f); });
    if (k === CLE_AGD) Agd.relit(); else e.out = sortie(k, e);
    marque(k);
  });
  changeTextes(P, f); srcCopies.clear(); dernier = JSON.stringify(P); sels = sels.map(f); sel = sel && f(sel);
}
function changeMail(v) {              // v : la nouvelle adresse (vide : celle du gabarit)
  finTexte(); if (doc) range();
  const avant = mailSite();
  return Fil.geste("Adresse de contact", () => {
    if (!regleSite(s => { s.mail = v === fabriqueSite().mail ? "" : v; })) return false;
    if (mailSite() === avant) return true;
    suisMail(avant); if (doc) { poseMail(); rendu(); range(); peint(); }
    return true;
  }, { reste: true });
}

/* ---------- les anciennes adresses ---------- */
const cheminAncien = t => {           // ce qu'on tape ou colle (« https://www.monsite.ch/Nos-Spectacles/ », « nos spectacles ») devient « /Nos-Spectacles » : ce que dira le navigateur du visiteur
  t = String(t || "").trim(); if (!t) return "";
  if (!/^[a-z]+:\/\//i.test(t)) t = /^www\.|^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\//i.test(t) ? "https://" + t : "https://x.y/" + t.replace(/^\/+/, "");
  let p; try { p = new URL(t).pathname; } catch (e) { return ""; }
  return p.replace(/\/{2,}/g, "/").replace(/["<>\\]/g, "").replace(/\/index\.html?$/i, "/").replace(/\.html?$/i, "").replace(/\/+$/, "") || "/";
};
function redirigeAncienne(f, g, connue) {      // la page f du vrai site s'appelle maintenant g ; connue : elle a déjà été enregistrée, des liens y mènent peut-être
  if (version !== site.public) return;
  const nue = x => "/" + x.replace(/\.html$/, ""), l = anciennesSite();
  const r = l.map(x => ({ de: x.de, vers: x.vers.replace(/^[^#]*/, v => v === f ? g : v) })).filter(x => x.de !== nue(g) && x.de !== nue(f));
  if (connue) r.push({ de: nue(f), vers: g });
  if (JSON.stringify(r) === JSON.stringify(l)) return;
  regleSite(s => { s.anciennes = r; });
  if (connue) dit(`Qui suivra un lien vers l'ancienne adresse (${nue(f)}) arrivera sur la page. Cela se règle dans « Réglages du site », Anciennes adresses.`, 9000);
}

/* ---------- la fenêtre ---------- */
const ReglagesSite = (() => {
  const RUBRIQUES = [["site", "Le site", "M2.5 7.6 8 3l5.5 4.6v5.9h-4V10h-3v3.5h-4z"], ["icone", "Icône", "M5.5 2.5h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM8 5.2 8.9 7l1.9.9-1.9.9L8 10.7l-.9-1.9L5.2 8l1.9-.9z"],
    ["google", "Google et partages", "M11.3 7a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 0 1 8.6 0zM10.2 10.2l3.4 3.4"], ["contact", "Contact", "M2 3.7h12v8.6H2zM2.4 4.2 8 8.8l5.6-4.6"],
    ["anciennes", "Anciennes adresses", "M3 3.5v3.7a2.4 2.4 0 0 0 2.4 2.4H13M10 6.4l3.1 3.2L10 12.8"], ["connexion", "Connexion", "M5 12.8V3.4M2.6 5.8 5 3.4l2.4 2.4M11 3.2v9.4M8.6 10.2l2.4 2.4 2.4-2.4"]];
  const LANGUES = [["fr", "Français"], ["fr-CH", "Français de Suisse"], ["de", "Allemand"], ["de-CH", "Allemand de Suisse"], ["it", "Italien"], ["it-CH", "Italien de Suisse"], ["rm", "Romanche"], ["en", "Anglais"], ["es", "Espagnol"], ["ca", "Catalan"], ["pt", "Portugais"], ["nl", "Néerlandais"], ["hy", "Arménien"], ["ar", "Arabe"], ["uk", "Ukrainien"]];
  const COURRIEL = /^[^\s@"'<>&\\]+@[^\s@"'<>&\\]+\.[^\s@"'<>&\\]{2,}$/, ADRESSE = /^https?:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[A-Za-z0-9._~-]+)*$/, LIEN = /^https?:\/\/[^\s"'<>\\]+$/, VERIF = /^[A-Za-z0-9_-]{10,120}$/;      // les mêmes formes que dans mep.py
  let R = null, rub = "site", tour = 0, horloge = 0, souci = {}, appui = false, attendue = false;      // souci : ce qui ne va pas dans une case, par case ; appui : un bouton est enfoncé ; attendue : la fenêtre se repeindra quand on le lâchera
  let vif = null, tenues = {};        // l'icône pendant qu'on la règle ; celles des autres sortes, qu'on retrouve en revenant en arrière
  let lignes = [], libre = -1;        // les anciennes adresses telles qu'on les remplit (une ligne incomplète n'est pas encore un réglage) ; celle dont on tape la destination
  const gab = {};                     // ce que le gabarit écrit de lui-même dans ses pages, par page

  /* ---------- ce que le site montrera ---------- */
  const accueil = () => (store.pages[site.public + "/index.html"] || {}).page || {};
  const gabarit = (f, v) => gab[`${v || site.public}/${f}`] || {};
  const versionPublique = fn => { const v = version; version = site.public; try { return fn(); } finally { version = v; } };      // pages.js parle de la version ouverte : le temps de fn, c'est celle du vrai site
  const pagesSite = () => versionPublique(() => pagesVersion().filter(f => f !== ERREUR).map(f => [f, nomPage(f)]));
  const autrePage = () => { const l = pagesSite().map(x => x[0]); return l.includes("contact.html") ? "contact.html" : l.find(f => f !== "index.html") || ""; };
  async function lisGabarit(f, v) {
    const k = `${v || site.public}/${f}`; if (!f || gab[k]) return;
    for (const u of window.ATELIER_DISQUE ? [`../${k}`] : [`brut/${k}`, `../${k}`]) {      // en ligne, l'aperçu montre déjà les réglages : le gabarit tout nu est à part
      let t = ""; try { const r = await fetch(u); if (r.ok) t = await r.text(); } catch (e) {}
      if (!t) continue;
      const d = new DOMParser().parseFromString(t, "text/html"), m = (a, n) => ((d.querySelector(`meta[${a}="${n}"]`) || {}).content || "").trim();
      gab[k] = { titre: d.title.trim(), nom: m("property", "og:site_name"), desc: m("name", "description") || m("property", "og:description"), image: m("property", "og:image"), langue: d.documentElement.lang, teinte: m("name", "theme-color") };
      return;
    }
    gab[k] = {};
  }
  function titreEnLigne(f, v, sans) { // le titre d'une page une fois fabriquée : la même règle que mep.py (regle_page, puis pose_site) ; sans : celui qu'elle aurait sans le sien
    const g = gabarit(f, v), p = Object.assign({}, (store.pages[`${v || site.public}/${f}`] || {}).page, sans ? { titre: "" } : null), nom = reglagesSite().nom, t = p.titre || (p.cree && p.nom) || g.titre || "";
    if (!nom) return t;
    if (f === "index.html" && (!t || t === "Nouvelle page")) return nom;
    if (p.titre) return t;
    const debut = g.nom && t.endsWith(g.nom) ? t.slice(0, -g.nom.length) : "";
    return /\S\s+[|·–—-]\s+$/.test(debut) ? debut + nom : p.cree || t === "Page introuvable" ? `${t} · ${nom}` : t;
  }
  const nomMontre = () => reglagesSite().nom || gabarit("index.html").nom || "";
  const descMontree = () => accueil().desc || reglagesSite().desc || gabarit("index.html").desc || "";
  const imageMontree = () => accueil().image || reglagesSite().image || gabarit("index.html").image || "";
  const adresseMontree = () => fabriqueSite().adresse || reglagesSite().adresse || "";
  const nomIci = () => ((window.ATELIER_MAC || {}).site || {}).nom || "";      // dans l'appli Mac, le nom du dossier du site : à défaut de mieux
  const hote = u => String(u || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const adresseFichier = u => {       // où l'appli trouve un fichier du site, même tout juste ajouté ; l'image de partage du gabarit porte l'adresse du vrai site
    const m = /(?:^|\/)((?:photos|fichiers)\/[^/?#]+)$/.exec(u || ""), ici = m && (/^\.\.\//.test(u) || hote(u).startsWith(hote(fabriqueSite().adresse) + "/"));
    return ici ? imports[m[1].split("/")[1]] || new URL("../" + m[1], location.href).href : new URL(u, location.href).href;
  };

  /* ---------- l'icône : la dessiner ---------- */
  const toile = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h || w; return c; };
  function svgMesure(t) {             // un dessin svg qui ne dit pas sa taille prend celle de son cadre (viewBox) : sans elle, tous les navigateurs ne le montrent pas pareil
    const d = new DOMParser().parseFromString(t, "image/svg+xml"), s = d.documentElement, v = (s.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if (s.nodeName !== "svg" || v.length !== 4 || !(v[2] > 0 && v[3] > 0)) return t;
    s.setAttribute("width", v[2]); s.setAttribute("height", v[3]); return new XMLSerializer().serializeToString(d);
  }
  const dessins = {}, pretes = new Set();      // les images déjà lues, par adresse : { img, w, h, tailles } ; les lettres dont la police est là
  function image(u) {
    return dessins[u] || (dessins[u] = (async () => {
      const r = await fetch(u); if (!r.ok) throw new Error("l'image ne se lit pas");
      const svg = /\.svg(\?|$)/i.test(u), i = new Image(), o = URL.createObjectURL(svg ? new Blob([svgMesure(await r.text())], { type: "image/svg+xml" }) : await r.blob());
      try { await new Promise((ok, non) => { i.onload = ok; i.onerror = () => non(new Error("l'image ne se lit pas")); i.src = o; }); }
      finally { setTimeout(() => URL.revokeObjectURL(o), 60000); }
      const w = i.naturalWidth || 512, h = i.naturalHeight || 512, x = { img: i, w, h, svg, tailles: [] };
      if (!svg) { x.tailles.push(i); for (let t = i, l = w, m = h; l > 48 && m > 48;) { const c = toile(l = Math.ceil(l / 2), m = Math.ceil(m / 2)), q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(t, 0, 0, l, m); x.tailles.push(t = c); } }      // l'image de moitié en moitié : réduite d'un coup, ses détails scintilleraient
      return x;
    })().catch(e => { delete dessins[u]; throw e; }));
  }
  function dansCarre(c, x, n, r) {    // un carré de côté n posé en x, aux coins arrondis (r en % : à 50, un rond)
    const a = Math.min(n / 2, n * r / 100), b = x + n;
    c.beginPath(); c.moveTo(x + a, x); c.arcTo(b, x, b, b, a); c.arcTo(b, b, x, b, a); c.arcTo(x, b, x, x, a); c.arcTo(x, x, b, x, a); c.closePath(); c.clip();
  }
  const nombre = (v, d) => v == null || v === "" || !isFinite(v) ? d : +v;
  function contenu(c, n, i, m) {      // l'image (m) ou les lettres, dans un carré de n pixels
    const dx = n * nombre(i.x, 0) / 100, dy = n * nombre(i.y, 0) / 100;
    if (i.s === "lettres") {
      const t = [...String(i.l || "")].slice(0, 8).join(""), ecris = px => { c.font = `${i.ital ? "italic " : ""}${i.gras || 700} ${px}px ${i.font || '"Bodoni Moda"'},serif`; return c.measureText(t); };
      let px = n * nombre(i.taille, 62) / 100, q = ecris(px); const l = q.actualBoundingBoxLeft + q.actualBoundingBoxRight;
      if (l > n * 0.94) q = ecris(px *= n * 0.94 / l);      // trop de lettres pour la taille voulue : elles tiennent quand même
      c.fillStyle = i.color || "#0b0a10";
      c.fillText(t, n / 2 - (q.actualBoundingBoxRight - q.actualBoundingBoxLeft) / 2 + dx, n / 2 + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2 + dy);      // centrées d'après leur dessin, pas d'après leur ligne
      return;
    }
    if (!m) return;
    const marge = n * nombre(i.marge, 0) / 100, l = n - 2 * marge, k = (i.fit === "contain" ? Math.min : Math.max)(l / m.w, l / m.h) * nombre(i.z, 100) / 100, w = m.w * k, h = m.h * k;
    if (marge) dansCarre(c, marge, l, nombre(i.r, 0));
    c.imageSmoothingQuality = "high";
    c.drawImage(m.svg ? m.img : m.tailles.filter((t, j) => m.w / 2 ** j >= w).pop() || m.img, n / 2 - w / 2 + dx, n / 2 - h / 2 + dy, w, h);
  }
  function clair(i, m) {              // ce qu'elle dessine est-il plutôt clair ? (pour choisir un fond qui le laisse voir)
    const c = toile(48).getContext("2d", { willReadFrequently: true }); contenu(c, 48, i, m);
    const d = c.getImageData(0, 0, 48, 48).data; let s = 0, p = 0;
    for (let j = 0; j < d.length; j += 4) { const a = d[j + 3]; s += (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11) * a; p += a; }
    return p > 0 && s / p > 150;
  }
  function trace(n, i, m, tel) {      // l'icône en n pixels ; tel : pour l'écran d'accueil d'un téléphone, qui arrondit lui-même les coins et remplit le vide de noir : un carré plein
    const t = toile(n), c = t.getContext("2d"), fond = i.fond || (tel ? (clair(i, m) ? "#0b0a10" : "#ffffff") : "");
    dansCarre(c, 0, n, tel ? 0 : nombre(i.r, 0));
    if (fond) { c.fillStyle = fond; c.fillRect(0, 0, n, n); }
    contenu(c, n, i, m);
    return t;
  }
  const nomFonte = f => String(f || '"Bodoni Moda"').split(",")[0].replace(/["']/g, "").trim();
  const faite = i => !!i && (i.s === "lettres" ? !!String(i.l || "").trim() : i.s === "image" && !!i.src);
  async function matiere(i) {         // ce qu'il faut pour la dessiner : l'image lue, ou la police prête
    if (i.s === "lettres") {
      const p = [nomFonte(i.font), `${i.ital ? "italic " : ""}${i.gras || 700}`, i.l], k = p.join("|"); if (!pretes.has(k)) { await Polices.montre(...p); pretes.add(k); }
      return null;
    }
    return image(adresseFichier(i.src));
  }
  const enPng = t => new Promise((ok, non) => t.toBlob(b => b ? ok(b) : non(new Error("l'icône ne s'écrit pas")), "image/png"));
  function empreinte(i) {             // un nom pour ses fichiers : le même tant qu'elle est la même
    const o = {}; Object.keys(i).filter(k => k !== "u" && k !== "t" && plein(i[k])).sort().forEach(k => { o[k] = i[k]; });
    let a = 0x811c9dc5, b = 0x9747b28c; for (const c of "1" + JSON.stringify(o)) { const x = c.codePointAt(0); a = Math.imul(a ^ x, 0x01000193); b = Math.imul(b ^ x, 0x5bd1e995) ^ (b >>> 13); }
    return [a, b].map(x => (x >>> 0).toString(16).padStart(8, "0")).join("").slice(0, 12);
  }
  async function iconeAJour() {       // ses deux fichiers sont ceux de ses réglages d'aujourd'hui
    garde();
    const i = reglagesSite().icone; if (jadis || !i) return;
    if (!faite(i)) { if (i.u || i.t) Fil.muet(() => regleSite(s => { delete s.icone.u; delete s.icone.t; })); return; }      // plus d'image, plus de lettres : celle du gabarit
    const n = "icone-" + empreinte(i), f = [n + ".png", n + "-tel.png"], u = "../fichiers/" + f[0], t = "../fichiers/" + f[1];
    if (!f.every(x => (site.fichiers || []).includes(x))) {
      const m = await matiere(i), b = [await enPng(trace(192, i, m)), await enPng(trace(180, i, m, true))];
      const r = await xpMedias.importe(b.map((x, j) => ({ fichier: new File([x], f[j], { type: "image/png" }), tel: true })), { suite: true });
      if (r.rates.length) throw new Error(r.rates[0].raison);
    }
    if (i.u !== u || i.t !== t) Fil.muet(() => regleSite(s => { if (s.icone) { s.icone.u = u; s.icone.t = t; } }));      // de l'intendance : rien à annuler
  }

  /* ---------- les morceaux de la fenêtre ---------- */
  const rang = (l, h, c) => `<div class="rang${c ? " " + c : ""}"><label>${l}</label><div class="duo">${h}</div></div>`;
  const mot = (t, c) => `<p class="petit"${c || ""}>${t}</p>`;
  const texte = (c, v, ph, plus) => `<input type="text" data-c="${c}" value="${esc(v || "")}" placeholder="${esc(ph || "")}"${plus || ""}>` + (souci[c] ? `<p class="rgs-souci">${esc(souci[c])}</p>` : "");
  const num = (l, k, d, min, max) => { const v = ic()[k]; return rang(l, `<input type="range" data-k="${k}" min="${min}" max="${max}" value="${nombre(v, d)}"><input type="number" data-k="${k}" min="${min}" max="${max}" value="${v == null ? "" : v}" placeholder="${d}"><span class="petit">%</span>`); };
  const teintes = () => [...new Set(couleursTheme().map(c => c.v.slice(0, 7).toLowerCase()).concat("#ffffff", "#000000"))].slice(0, 9);
  const couleur = (l, c, v, depart, sans) => rang(l, `<input type="color" data-coul="${c}" value="${v || depart || "#9781ff"}">${sans ? `<button data-coul-sans="${c}"${v ? "" : ' class="on"'}>${sans}</button>` : ""}<div class="pastilles">${teintes().map(t => `<i style="background:${t}" data-teinte="${t}" data-pour="${c}" title="${t}"></i>`).join("")}</div>`);
  const vue = (n, plus) => `<canvas data-vue="${n}" width="${n * 2}" height="${n * 2}" style="width:${n}px;height:${n}px"${plus || ""}></canvas>`;
  const onglet = (f, c) => f ? `<div class="rgs-onglet${c ? " clair" : ""}">${vue(16)}<span data-titre="${esc(f)}"></span><i>×</i></div>` : "";
  const segs = (nom, l, v) => `<div class="segs">${l.map(x => `<button data-${nom}="${x[0]}"${x[0] === (v || "") ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div>`;
  const ic = () => vif || reglagesSite().icone || { s: "" };
  const nomLangue = c => (LANGUES.find(x => x[0] === c) || LANGUES.find(x => x[0] === String(c).split("-")[0]) || [0, c])[1];

  /* ---------- l'envoi direct des formulaires (envoi-formulaires.js) : le guide qui fait installer le script Google, ce que le script répond ---------- */
  let guide = 0, guideMaj = false, copieFaite = false, collee = "", repScript = null, repEssai = null;      // guide : l'étape montrée (0 : fermé) ; guideMaj : on met à jour un script déjà en place ; collee : l'adresse collée, pas encore gardée ; repScript, repEssai : les dernières réponses du script
  const sitesConnus = () => {         // les adresses du site publié : le script y lit la liste des adresses qui peuvent recevoir les messages
    const F = fabriqueSite(), s = reglagesSite();
    return [...new Set([F.adresse, s.adresse, F.provisoire].concat((F.domaines || []).map(d => "https://" + d))
      .map(u => String(u || "").trim().replace(/\/+$/, "").replace(/^http:\/\//i, "https://")).filter(u => ADRESSE.test(u)))];
  };
  const codeActuel = () => EnvoiFormulaires.code(sitesConnus(), nomMontre() || nomIci());
  const tientResa = () => typeof ResaRelie === "object" && ResaRelie.sert(), sansResa = v => tientResa() && (+v.resa || 0) < RESA_V;      // le script sert aussi aux réservations (resa-script.js) ; celui qui répond ne sait pas encore les tenir
  const etatBon = () => !!repScript && /^(ok|ancien|sites)$/.test(repScript.etat);      // le script répond : les formulaires peuvent s'en servir
  async function copieTexte(t) {      // dans l'appli Mac, la fenêtre est un document à part : c'est le sien qui copie
    const d = R ? R.ownerDocument : document, w = d.defaultView || window;
    try { await w.navigator.clipboard.writeText(t); return true; } catch (e) {}
    const a = d.createElement("textarea"); a.value = t; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;width:2px;height:2px;opacity:0";
    d.body.appendChild(a); a.select(); let ok = false; try { ok = d.execCommand("copy"); } catch (e) {} a.remove(); return ok;
  }
  const champColle = () => { const i = R && R.querySelector('[data-c="envoi-colle"]'); if (i) collee = i.value.trim(); return collee; };
  async function verifieEnvoi(u) {
    u = String(u || "").trim(); if (repScript && repScript.etat === "attente") return;
    if (!EnvoiFormulaires.FORME.test(u)) { repScript = { etat: "forme", u }; repeint(); return; }
    repScript = { etat: "attente", u }; repEssai = null; repeint();
    const r = Object.assign(await EnvoiFormulaires.verifie(u, sitesConnus()), { u });
    repScript = r;
    if (etatBon() && envoiSite() !== u && regleSite(s => { s.envoi = u; })) poseMail();      // il répond : les formulaires de la page s'en servent dès maintenant
    if (etatBon() && !sansResa(r) && tientResa()) ResaRelie.verifie();
    repeint();
  }
  async function essaieEnvoi() {
    const u = envoiSite(); if (!u || (repEssai && repEssai.etat === "attente")) return;
    repEssai = { etat: "attente" }; repeint();
    repEssai = Object.assign(await EnvoiFormulaires.essai(u, mailSite()), { a: mailSite() }); repeint();
  }
  const auContact = () => { if (rub === "contact" && envoiSite() && !repScript && navigator.onLine !== false) verifieEnvoi(envoiSite()); };      // une fois par séance : le script répond-il, est-il à jour ?
  function ouvreGuide(maj) { guide = 1; guideMaj = !!maj; copieFaite = false; repEssai = null; if (!maj) { collee = ""; repScript = null; } repeint(); }
  const versGoogle = (l, t) => `<p class="rgs-va"><a href="${l}" target="_blank" rel="noopener">${t} ↗</a></p>`;
  function etatEnvoi() {
    const v = repScript; if (!v) return "";
    const maj = `<button class="lien" data-a="envoi-maj">mettre le script à jour</button>`, ou = (v.manque || []).map(x => esc(hote(x))).join(", ");
    const t = {
      attente: ["", "Vérification…"],
      ok: sansResa(v) ? ["mal", `Le script répond et les formulaires marchent, mais il ne tient pas encore les réservations : ${maj}.`] : ["ok", tientResa() ? "Le script répond : les messages du site arrivent par mail, et les réservations dans la fenêtre « Réservations »." : "Le script répond : les formulaires du site envoient leurs messages par mail."],
      garde: ["", "Adresse gardée sans vérification : « Vérifier » une fois en ligne."],
      forme: ["mal", "Ce n'est pas l'adresse d'un script Google : elle commence par https://script.google.com et finit par /exec."],
      hors: ["mal", "Pas de connexion à internet : la vérification se fera une fois en ligne."],
      lent: ["mal", "Google met trop de temps à répondre : réessayer dans un moment."],
      muet: ["mal", "Google ne répond pas comme prévu. Dans « Déployer » › « Gérer les déploiements », vérifier que « Qui a accès » est sur « Tout le monde » (pas le choix qui demande un compte Google), et que l'adresse collée est bien l'« URL de l'application Web » (elle finit par /exec)."],
      autre: ["mal", "Cette adresse répond, mais ce n'est pas le script des formulaires : vérifier que le code copié depuis l'appli est bien celui du projet."],
      ancien: ["mal", `Le script répond, mais c'est une version plus ancienne, qui ne sait pas envoyer les fichiers joints ni répondre au visiteur : ${maj}.`],
      sites: ["mal", `Le script répond, mais il ne connaît pas encore ${ou} : en attendant, les messages arrivent tous dans la boîte du compte Google. Pour qu'il la connaisse, ${maj}.`],
    }[v.etat] || ["mal", "Réponse inattendue du script."];
    return `<p class="rgs-etat ${t[0]}">${t[1]}</p>`;
  }
  function etatEssai() {
    const e = repEssai; if (!e) return "";
    const a = e.a ? esc(e.a) : "";
    const t = e.etat === "attente" ? ["", "Envoi du mail d'essai…"]
      : e.etat === "ok" ? ["ok", e.vers === "demandee" && a ? `Mail d'essai parti à ${a}. Il arrive en général en moins d'une minute : regarder aussi dans les indésirables.`
        : `Mail d'essai parti, dans la boîte du compte Google qui a installé le script${a ? ` : ${a} n'est pas encore sur le site publié, elle recevra les messages une fois le site publié` : ""}.`]
      : e.etat === "trop" ? ["mal", "Le script a reçu trop de messages cette heure-ci : réessayer plus tard."]
      : ["mal", "Le mail d'essai n'est pas parti : le script n'a pas répondu. « Vérifier », puis réessayer."];
    return `<p class="rgs-etat ${t[0]}">${t[1]}</p>`;
  }
  const boutonEssai = () => `<div class="fil"><button data-a="envoi-essai"${repEssai && repEssai.etat === "attente" ? " disabled" : ""}>Envoyer un mail d'essai</button></div>${etatEssai()}`;
  const envoiAbsent = () => `${mot("Pour l'instant, un formulaire du site ouvre la messagerie du visiteur avec le message déjà écrit : il lui reste à l'envoyer, et rien ne part s'il n'en a pas de réglée. Avec l'envoi direct, le message part dès qu'on clique sur « Envoyer », et il arrive par mail.")}
    <div class="fil"><button class="fort" data-a="envoi-guide">Mettre en place l'envoi direct…</button></div>
    ${mot("Il faut un compte Google, gratuit. Cinq étapes guidées, une seule fois, environ cinq minutes.")}`;
  function envoiEnPlace() {
    const s = reglagesSite(), F = fabriqueSite();
    return `${rang("Adresse du script", texte("envoi", s.envoi, F.envoi || "https://script.google.com/macros/s/…/exec", ' autocomplete="off" spellcheck="false"'))}
      ${etatEnvoi()}
      <div class="fil"><button data-a="envoi-verifie"${repScript && repScript.etat === "attente" ? " disabled" : ""}>Vérifier</button><button data-a="envoi-essai"${repEssai && repEssai.etat === "attente" ? " disabled" : ""}>Envoyer un mail d'essai</button><button data-a="envoi-maj">Mettre le script à jour…</button></div>
      ${etatEssai()}
      ${mot("Le message part dès qu'on clique sur « Envoyer », et il arrive par mail : à l'adresse ci-dessus, ou à celle donnée à un formulaire, quand le site publié la montre ; sinon dans la boîte du compte Google qui a installé le script. Adresse du script effacée : les formulaires ouvrent de nouveau la messagerie du visiteur.")}`;
  }
  const ETAPES = [
    ["Ce qu'il faut", () => { const a = mailSite(); return `<p>Le site n'a pas de serveur : il ne peut pas envoyer de mail lui-même. Un petit programme gratuit, un « script Google », le fait à sa place, depuis ton compte Google. Tu le crées une fois, en collant le code que l'appli prépare ; ensuite, tout se fait tout seul.</p>
      <ul><li>Il faut un compte Google : une adresse Gmail, ou un compte Google ouvert avec une autre adresse.</li>
      <li>Les messages arrivent ${a ? `à ${esc(a)} (l'adresse ci-dessus)` : "à l'adresse de contact du site"}, ou à celle donnée à un formulaire, dès que le site publié la montre ; sinon dans la boîte du compte Google.</li>
      <li>C'est gratuit, et ${tientResa() ? "les messages des formulaires ne se gardent" : "rien n'est gardé"} ailleurs que dans les mails. Avec un compte gratuit, Google permet environ 100 mails par jour.</li>
      ${tientResa() ? `<li>Les réservations se gardent dans une feuille de calcul Google que le script crée dans ton Drive, et dans l'appli. Jamais sur le site.</li>
      <li>Google demandera ton accord pour que le script envoie des mails, tienne cette feuille et travaille à heure fixe (le rappel de la veille) : c'est normal, il est à toi.</li>` : `<li>Google demandera ton accord pour que le script envoie des mails : c'est normal, il est à toi.</li>`}</ul>
      ${sitesConnus().length ? "" : `<p class="rgs-souci">Le site n'a pas encore d'adresse (rubrique « Le site ») : en attendant, tous les messages arriveront dans la boîte du compte Google. Une fois l'adresse donnée, « Mettre le script à jour » la lui apprendra.</p>`}`; }],
    ["Copier le code", () => etapeCopie()],
    ["Créer le script", () => `${versGoogle("https://script.google.com/home", "Ouvrir Google Apps Script")}
      <ol><li>Connecte-toi avec le compte Google qui recevra les messages.</li>
      <li>Clique sur « Nouveau projet ».</li>
      <li>En haut à gauche, clique sur « Projet sans titre » et appelle-le « Formulaires du site ».</li>
      <li>Dans le code déjà écrit, sélectionne tout (⌘A) et colle le code copié à la place (⌘V).</li>
      <li>Enregistre : ⌘S, ou l'icône de disquette.</li></ol>`],
    ["Le mettre en ligne", () => `<ol><li>En haut à droite, clique sur « Déployer », puis sur « Nouveau déploiement ».</li>
      <li>À côté de « Sélectionner le type », clique sur la roue dentée (« Activer les types de déploiement ») et choisis « Application Web ».</li>
      <li>« Exécuter en tant que » : <b>Moi</b>. « Qui a accès » : <b>Tout le monde</b>, le choix qui ne demande aucun compte. Celui qui demande un compte Google ne convient pas : les visiteurs du site ne pourraient rien envoyer.</li>
      <li>Clique sur « Déployer ». Google demande ton accord : « Autoriser l'accès », puis choisis ton compte.</li>
      <li>Si Google prévient qu'il n'a pas validé cette application : c'est normal, c'est ton propre script. Clique sur « Paramètres avancés », puis sur « Accéder à Formulaires du site », puis sur « Autoriser » (coche les cases s'il y en a).</li>
      <li>Copie l'« URL de l'application Web » : elle commence par https://script.google.com et finit par /exec.</li></ol>`],
    ["Coller son adresse", () => `${rang("Adresse du script", `<input type="text" data-c="envoi-colle" value="${esc(collee || envoiSite())}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false">`)}
      <div class="fil"><button class="fort" data-a="envoi-verifie"${repScript && repScript.etat === "attente" ? " disabled" : ""}>Vérifier</button>${repScript && /^(hors|lent)$/.test(repScript.etat) && EnvoiFormulaires.FORME.test(repScript.u || "") ? `<button data-a="envoi-garde">La garder sans vérifier</button>` : ""}</div>
      ${etatEnvoi()}
      ${envoiSite() && etatBon() ? boutonEssai() : ""}
      ${repScript && repScript.etat === "ok" ? mot("C'est en place. Le site publié s'en servira dès sa prochaine publication.") : ""}`],
  ];
  const etapesMaj = () => [
    ["Copier le code", () => etapeCopie(true)],
    ["Le coller chez Google", () => `${versGoogle("https://script.google.com/home", "Ouvrir Google Apps Script")}
      <ol><li>Ouvre le projet « Formulaires du site », avec le compte Google qui l'a créé.</li>
      <li>Dans son code, sélectionne tout (⌘A) et colle le nouveau code à la place (⌘V).</li>
      <li>Enregistre : ⌘S, ou l'icône de disquette.</li></ol>`],
    ...(tientResa() ? [["Donner son accord", () => `<p>Pour tenir les réservations, le script a besoin de deux accords de plus : créer et remplir sa feuille de calcul, et travailler à heure fixe (le rappel de la veille). Google les demande quand on exécute le script une fois à la main.</p>
      <ol><li>Recharge la page du script (⌘R), pour que Google lise le nouveau code.</li>
      <li>Au-dessus du code, à côté de « Exécuter », ouvre la liste des fonctions et choisis <b>autoriser</b>.</li>
      <li>Clique sur « Exécuter ». Google demande ton accord, comme la première fois : accepte tout (coche toutes les cases s'il y en a).</li>
      <li>En bas, le journal écrit « C'est bon ».</li></ol>
      ${mot("À faire avant l'étape suivante : sans cet accord, la nouvelle version ne répondrait plus, même aux formulaires.")}`]] : []),
    ["Nouvelle version", () => `<ol><li>En haut à droite, clique sur « Déployer », puis sur « Gérer les déploiements ».</li>
      <li>Clique sur le crayon (« Modifier »).</li>
      <li>Dans « Version », choisis « Nouvelle version », puis clique sur « Déployer ».</li>
      <li>Si Google redemande ton accord, fais comme la première fois.</li></ol>
      ${mot("L'adresse du script ne change pas : rien à recoller dans l'appli.")}`],
    ["Vérifier", () => `<div class="fil"><button class="fort" data-a="envoi-verifie"${repScript && repScript.etat === "attente" ? " disabled" : ""}>Vérifier</button></div>${etatEnvoi()}${etatBon() ? boutonEssai() : ""}`],
  ];
  function etapeCopie(maj) {
    const l = sitesConnus();
    return `<p>${maj ? "Le code du script a changé, ou le site a une nouvelle adresse : l'appli a préparé le nouveau code" : "L'appli a préparé le code du script"}${l.length ? `, avec l'adresse du site (${l.map(x => esc(hote(x))).join(", ")})` : ""}.</p>
      <div class="fil"><button class="fort" data-a="envoi-copie">Copier le code</button>${copieFaite ? `<span class="rgs-copie">Copié</span>` : ""}</div>
      <details class="rgs-code"><summary>Voir le code</summary><textarea readonly rows="9" spellcheck="false">${esc(codeActuel())}</textarea></details>
      ${mot("Si « Copier le code » ne marche pas : ouvrir « Voir le code », cliquer dans le texte, tout sélectionner (⌘A) et copier (⌘C).")}`;
  }
  function guideEnvoi() {
    const E = guideMaj ? etapesMaj() : ETAPES, n = Math.max(1, Math.min(E.length, guide)), fini = n === E.length && repScript && repScript.etat === "ok";
    return `<div class="rgs-guide"><p class="rgs-guide-t">${guideMaj ? "Mettre le script à jour" : "Mettre en place l'envoi direct"} · étape ${n} sur ${E.length}</p>
      <ol class="rgs-etapes">${E.map((x, i) => `<li><button data-a="envoi-etape" data-n="${i + 1}"${i + 1 === n ? ' class="on"' : i + 1 < n ? ' class="fait"' : ""}>${i + 1}. ${x[0]}</button></li>`).join("")}</ol>
      <div class="rgs-etape">${E[n - 1][1]()}</div>
      <div class="fil rgs-pas">${n > 1 ? `<button data-a="envoi-avant">Précédent</button>` : ""}<button data-a="envoi-ferme"${fini ? ' class="fort"' : ""}>${fini ? "Terminer" : "Fermer le guide"}</button>${n < E.length ? `<button class="fort" data-a="envoi-apres">Suivant</button>` : ""}</div></div>`;
  }

  const CORPS = {
    site() {
      const s = reglagesSite(), g = gabarit("index.html"), F = fabriqueSite();
      return `<h3>Le site</h3>
        ${rang("Nom du site", texte("nom", s.nom, g.nom || nomIci() || "Le nom du site"))}
        ${mot("Il finit le titre des pages, dans l'onglet du navigateur et dans Google, et signe les partages.")}
        <div class="rgs-onglets">${onglet("index.html")}${onglet(autrePage())}</div>
        ${mot(`Le titre de l'accueil se règle à part : <button class="lien" data-rub="google">Google et partages</button>.`)}
        ${rang("Langue", `<select data-c="langue"><option value="">${g.langue ? esc(nomLangue(g.langue)) + " (gabarit)" : "Celle du gabarit"}</option>${LANGUES.concat(s.langue && !LANGUES.some(x => x[0] === s.langue) ? [[s.langue, s.langue]] : []).map(x => `<option value="${x[0]}"${x[0] === s.langue ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
        ${mot("Celle dans laquelle les lecteurs d'écran prononcent les textes, et depuis laquelle les navigateurs proposent de traduire.")}
        ${F.adresse ? rang("Adresse", `<span class="rgs-dit">${F.provisoire ? `<b>${esc(hote(F.provisoire))}</b>, en attendant <b>${esc(hote(F.adresse))}</b>` : `<b>${esc(hote(F.adresse))}</b>`}</span>`) + mot("Elle dépend du nom de domaine du site : la changer se demande à Claude.")
          : rang("Adresse", texte("adresse", s.adresse, "https://www.mon-site.ch")) + mot("Celle où le site sera mis en ligne une fois exporté. Google et les images de partage en ont besoin.")}
        ${couleur("Barre du navigateur", "teinte", s.teinte, /^#[0-9a-f]{6}$/i.test(g.teinte) ? g.teinte : "#0b0a10", g.teinte ? "Celle du gabarit" : "Aucune")}
        ${mot("La couleur que certains navigateurs, surtout sur téléphone, donnent à leur barre pendant la visite.")}`;
    },
    icone() {
      const i = ic(), s = i.s || "";
      return `<h3>Icône</h3>${mot("Le petit dessin de l'onglet, des favoris et de Google. Sur un téléphone, celui du site ajouté à l'écran d'accueil.")}
        ${segs("sorte", [["", "Celle du gabarit"], ["image", "Une image"], ["lettres", "Des lettres"]], s)}
        <div class="rgs-icone">${s === "image" && !i.src ? `<button class="rgs-scene" data-a="image">Choisir l'image…</button>` : `<div class="rgs-scene damier${s ? " vive" : ""}"${s ? ` title="Glisser pour la déplacer ; la molette change sa taille"` : ""}><canvas data-scene width="360" height="360"></canvas></div>`}
          <div class="rgs-vues">${onglet("index.html")}${onglet("index.html", true)}<div class="rgs-duo"><figure><span class="rgs-rond">${vue(18)}</span><figcaption>Google</figcaption></figure><figure>${s ? vue(60, ' class="rgs-tel" data-tel') : `<span class="rgs-tel sans">?</span>`}<figcaption>Téléphone</figcaption></figure></div></div></div>
        <p class="rgs-souci" data-souci="icone" hidden></p>
        ${!s ? mot("Elle ne sert qu'à l'onglet et à Google : un téléphone prend à la place une vue de la page, ou une lettre.") : s === "image" ? `
          ${rang("Image", `<button data-a="image">${i.src ? "Changer…" : "Choisir…"}</button>${i.src ? `<span class="petit rgs-nom">${esc(((xpMedias.deSrc(i.src) || {}).titre) || i.src.split("/").pop())}</span>` : ""}`)}
          ${rang("Cadrage", segs("fit", [["", "Remplit le carré"], ["contain", "Entière"]], i.fit === "contain" ? "contain" : ""))}
          ${num("Zoom", "z", 100, 10, 500)}${num("Marge", "marge", 0, 0, 45)}` : `
          ${rang("Lettres", `<input type="text" data-c="icone.l" value="${esc(i.l || "")}" maxlength="8" placeholder="O">`)}
          ${rang("Police", `<button data-a="police" class="rgs-police" title="Choisir parmi toutes les polices"><b style="font-family:${esc(i.font || '"Bodoni Moda"')},serif">${esc(nomFonte(i.font))}</b></button><select data-c="icone.gras" title="Graisse">${GRAISSES_TEXTE.map(x => `<option value="${x[0]}"${x[0] === String(i.gras || 700) ? " selected" : ""}>${x[1]}</option>`).join("")}</select><button data-a="ital" class="${i.ital ? "on" : ""}" title="Italique"><i>I</i></button>`)}
          ${couleur("Couleur", "icone.color", i.color, "#0b0a10")}${num("Taille", "taille", 62, 10, 150)}`}
        ${s ? couleur("Fond", "icone.fond", i.fond, "#9781ff", "Transparent") + num("Coins arrondis", "r", 0, 0, 50) + `<div class="fil"><button data-a="centre">Recentrer</button></div>` : ""}`;
    },
    google() {
      const s = reglagesSite(), g = gabarit("index.html"), A = accueil(), F = fabriqueSite(), im = imageMontree();
      return `<h3>Google et partages</h3>
        ${F.provisoire ? `<div class="avis"><span>Le site est caché à Google tant qu'il est à son adresse provisoire. Ce qui se règle ici servira dès qu'il se montrera.</span></div>` : ""}
        ${rang("Titre de l'accueil", texte("accueil.titre", A.titre, titreEnLigne("index.html", "", true) || "Le nom du site, et ce qu'il est"))}
        ${version !== site.public ? mot(`C'est l'accueil de la version « ${esc(titreVersion(site.public))} », celle du vrai site.`) : ""}
        ${rang("Description", `<textarea data-c="desc" rows="3" placeholder="${esc(g.desc || "Une ou deux phrases qui disent ce qu'est le site.")}">${esc(s.desc || "")}</textarea>`, "haut")}
        ${mot("", " data-compte")}
        ${A.desc ? `<div class="avis"><span>L'accueil a une description à lui, réglée dans « Pages » : c'est elle que Google montre.</span><button data-a="sans-desc">La retirer</button></div>` : ""}
        ${rang("Image de partage", `<button data-a="partage">${s.image ? "Changer…" : "Choisir…"}</button>${s.image ? `<button data-a="sans-partage">Retirer</button>` : `<span class="petit">${g.image ? "celle du gabarit" : "aucune"}</span>`}`)}
        ${mot("Celle que montrent WhatsApp, Facebook et les autres. Une page qui a la sienne la garde. Bonne taille : 1200 × 630.")}
        ${adresseMontree() ? "" : mot("Il manque l'adresse du site (« Le site ») : sans elle, les réseaux ne trouvent pas l'image.")}
        <h4>Dans Google</h4>
        <div class="rgs-google"><div><span class="rgs-rond">${vue(18)}</span><p><b data-nom></b><small>${esc(hote(adresseMontree()) || "www.mon-site.ch")}</small></p></div><h5 data-titre="index.html"></h5><p data-desc></p></div>
        <h4>Dans un partage</h4>
        <div class="rgs-partage">${im ? `<img alt="" src="${esc(adresseFichier(im))}">` : `<div class="rgs-vide">Pas d'image</div>`}<p><small>${esc(hote(adresseMontree()) || "www.mon-site.ch")}</small><b data-titre="index.html"></b><span data-desc></span></p></div>
        <h4>Pour les moteurs de recherche</h4>
        <label class="rgs-coche"><input type="checkbox" data-c="cache"${s.cache ? " checked" : ""}> Cacher tout le site à Google</label>
        ${rang("Code de Google", texte("verif", s.verif, "google-site-verification"))}
        ${mot("Celui que donne la Search Console pour prouver que le site est à soi (méthode « Balise HTML »). La balise entière se colle telle quelle.")}`;
    },
    contact() {
      const s = reglagesSite(), F = fabriqueSite();
      return `<h3>Contact</h3>
        ${rang("Adresse e-mail", texte("mail", s.mail, F.mail || "contact@mon-site.ch", ' inputmode="email" autocomplete="off" spellcheck="false"'))}
        ${mot("Elle reçoit les messages des formulaires du site. Quand elle change, elle remplace l'ancienne partout où elle est écrite : textes, liens, boutons, sur toutes les pages.")}
        ${s.mail && F.mail ? `<div class="fil"><button data-a="mail-gabarit">Revenir à ${esc(F.mail)}</button></div>` : ""}
        <h4>Recevoir les messages par mail</h4>
        ${guide ? guideEnvoi() : envoiSite() ? envoiEnPlace() : envoiAbsent()}`;
    },
    anciennes() {
      const l = pagesSite(), F = anciennesFabrique(), noms = new Set(l.map(x => x[0]));
      const ligne = (x, i) => {
        const f = x.vers.split("#")[0], fichier = DEPOT_SITE.test(x.vers), page_ = noms.has(f) && f === x.vers, nue = x.de.replace(/^\//, "") || "index";
        const probleme = x.de === "/" ? "C'est l'adresse de l'accueil : elle le montre déjà." : x.de && lignes.findIndex(y => y.de === x.de) < i ? "Cette adresse est déjà plus haut dans la liste."
          : x.de && noms.has(nue + ".html") ? `C'est l'adresse d'une page d'aujourd'hui (${esc((l.find(y => y[0] === nue + ".html") || [])[1] || "")}) : elle se montre, le renvoi ne sert pas.`
          : x.vers && !fichier && !LIEN.test(x.vers) && !noms.has(f) ? "La page d'arrivée n'existe plus : en choisir une autre." : "";
        return `<div class="rgs-l" data-i="${i}"><input type="text" data-de value="${esc(lisible(x.de))}" placeholder="/ancienne-page" spellcheck="false"><span>→</span>
          ${libre === i ? `<input type="text" data-vers value="${esc(x.vers)}" placeholder="https://…" spellcheck="false">` : `<select data-vers><option value=""${x.vers ? "" : " selected"}>Choisir…</option>${l.map(y => `<option value="${esc(y[0])}"${page_ && y[0] === f ? " selected" : ""}>${esc(y[1])}</option>`).join("")}${x.vers && !page_ ? `<option value="${esc(x.vers)}" selected>${esc(fichier ? "Fichier : " + ((xpMedias.deSrc("../" + x.vers) || {}).titre || x.vers.split("/").pop()) : hote(x.vers))}</option>` : ""}<option value="?fichier">Un fichier du site…</option><option value="?autre">Une autre adresse…</option></select>`}
          <button data-a="ote" title="Retirer cette ligne" aria-label="Retirer">✕</button>${probleme ? `<p class="rgs-souci">${probleme}</p>` : ""}</div>`;
      };
      return `<h3>Anciennes adresses</h3>
        ${mot("Des liens vers l'ancien site traînent dans des mails, sur d'autres sites, dans Google. Ici, on dit vers quelle page d'aujourd'hui mène chacun d'eux.")}
        <div class="rgs-liste">${lignes.map(ligne).join("") || mot("Aucune pour l'instant.")}</div>
        <div class="fil"><button data-a="plus">＋ Ancienne adresse</button>${reglagesSite().anciennes && F.length ? `<button data-a="origine">Revenir à celles d'origine</button>` : ""}</div>
        ${mot("L'adresse se colle entière, ou seulement ce qui suit le nom du site. Plusieurs lignes collées d'un coup font autant de renvois. Une page qui change d'adresse dans l'appli y ajoute la sienne toute seule.")}`;
    },
    connexion() {
      const M = (window.ATELIER_MAC || {}).site, cle_ = `<button data-a="relier"${jeton ? "" : ' class="fort"'}>${jeton ? "Changer la clé…" : "Relier l'appli au site…"}</button>`;
      return `<h3>Connexion</h3>
        ${site.depot ? `${rang("Site en ligne", `<span class="rgs-dit"><b>${esc(site.depot)}</b><br>${jeton ? "relié par une clé gardée sur cet ordinateur" : "pas relié : rien ne part en ligne"}</span>`)}
          ${synchro ? mot(esc(synchro.mot()[1])) : mot(jeton ? "« Enregistrer » écrit dans le site ; « Publier » le passe sur le vrai site." : "Pour enregistrer dans le site, l'appli a besoin d'une clé GitHub, à créer une fois par an.")}
          <div class="fil">${synchro && jeton ? `<button class="fort" data-a="envoyer">Envoyer en ligne maintenant</button>` : ""}${cle_}</div>` : mot("Ce site vit seulement sur cet ordinateur : il n'est relié à aucune adresse en ligne. « Exporter » en fait un dossier à mettre chez un hébergeur.")}
        ${M ? `<h4>Sur cet ordinateur</h4>${rang("Dossier", `<span class="rgs-dit"><b>${esc(String(M.dossier || M.nom || "").replace(/^\/Users\/[^/]+/, "~"))}</b></span>`)}
          <div class="fil"><button data-a="finder">Montrer dans le Finder</button><button data-a="voir">Voir le site dans le navigateur</button><button data-a="exporter">Exporter le site…</button></div>` : ""}`;
    },
  };
  const lisible = p => { try { return decodeURI(p); } catch (e) { return p; } };      // « /été » plutôt que « /%C3%A9t%C3%A9 »

  /* ---------- peindre ---------- */
  const champsDe = C => [...C.querySelectorAll("input,select,textarea")];
  function litLignes() {              // la liste suit les réglages, sans perdre une ligne qu'on est en train de remplir
    const s = anciennesSite(); if (JSON.stringify(lignes.filter(x => x.de && x.vers)) !== JSON.stringify(s)) { lignes = copie({ l: s }).l; libre = -1; }
  }
  const html = () => { if (rub === "anciennes") litLignes(); return (jadis ? `<div class="avis"><span>On regarde un enregistrement d'avant : ce sont ses réglages, ils ne se changent pas.</span></div>` : "") + CORPS[rub](); };
  const corps = () => R && R.querySelector(".rgs-corps");
  function repeint() {
    const C = corps(); if (!C || !site) return;
    if (appui) { attendue = true; return; }      // un bouton remplacé entre l'appui et le relâchement de la souris perdrait son clic
    if (rub !== "icone" || ic().s !== "lettres") Polices.quitte(FONTE);
    R.querySelectorAll(".rgs-menu [data-rub]").forEach(b => b.classList.toggle("on", b.dataset.rub === rub));
    const h = html(); C.inert = !!jadis;
    if (C.__html !== h) {
      const meme = C.__rub === rub, a = R.ownerDocument.activeElement, n = meme ? champsDe(C).indexOf(a) : -1, ecrit = n >= 0 && /^(text|textarea)$/.test(a.type), ou = ecrit ? [a.selectionStart, a.selectionEnd] : null, haut = meme ? C.scrollTop : 0;
      C.innerHTML = h; C.__html = h; C.__rub = rub; C.scrollTop = haut;
      const b = n >= 0 && champsDe(C)[n]; if (b) { b.focus({ preventScroll: true }); if (ou && b.type === a.type) b.setSelectionRange(...ou); }      // une case en cours de frappe garde la main
    }
    apercus();
  }
  const tantot = () => setTimeout(repeint);      // après une case quittée : le temps que la suivante ait la main
  function note() { const C = corps(); if (C) C.__html = html(); apercus(); }      // les cases disent déjà ce qu'on vient de régler : seuls les aperçus changent
  function apercus() {
    const C = corps(); if (!C) return;
    const ecris = (q, f) => C.querySelectorAll(`[data-${q}]`).forEach(e => { const t = f(e.dataset[q]); if (e.textContent !== t) e.textContent = t; });
    const d = descMontree(), n = d.length;
    ecris("titre", f => titreEnLigne(f) || "Sans titre"); ecris("nom", () => nomMontre() || hote(adresseMontree()) || "Nom du site"); ecris("desc", () => d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, "") + " …" : d || "Sans description, Google prend un bout de la page.");
    ecris("compte", () => `${n} signe${n > 1 ? "s" : ""}${n > 160 ? " : Google en coupe la fin (il en montre environ 155)" : n && n < 50 ? " : un peu court, il y a de la place pour environ 155" : " ; Google en montre environ 155"}. L'accueil la prend, et les partages des pages qui n'ont pas la leur.`);
    dessineVues();
  }
  async function dessineVues() {
    const C = corps(), t = ++tour; if (!C || !C.querySelector("canvas")) return;
    const voulue = ic(), i = faite(voulue) ? voulue : { s: "image", src: `../${site.public}/favicon.svg`, fit: "contain" }; let m = null, mal = "";
    try { m = i === voulue ? await matiere(i) : await image(new URL(i.src, location.href).href); } catch (e) { mal = i === voulue ? e.message : ""; }
    if (t !== tour || corps() !== C) return;
    if (i.s === "lettres" && !mal) Polices.dans(C.ownerDocument, nomFonte(i.font));      // dans l'appli Mac, cette fenêtre est un document à part : le bouton « Police » y a besoin de la police lui aussi
    const s = C.querySelector('[data-souci="icone"]'); if (s) { s.hidden = !mal; s.textContent = mal ? "Cette icône ne se dessine pas : " + mal + "." : ""; }
    if (i.s === "image" && !m) return;
    C.querySelectorAll("canvas").forEach(c => { const q = c.getContext("2d"); q.clearRect(0, 0, c.width, c.height); q.drawImage(trace(c.width, i, m, c.hasAttribute("data-tel")), 0, 0); });
  }

  /* ---------- régler ---------- */
  function essaie(fn) { vif = vif || copie(ic()); fn(vif); dessineVues(); }      // pendant un geste : on voit, sans rien noter
  function garde() { if (!vif) return; const v = vif; vif = null; regleSite(s => { s.icone = v.s ? v : null; }); }
  function regleIcone(fn) { essaie(fn); garde(); repeint(); }
  function regleAccueil(c, v) {       // une valeur de la fiche de la page d'accueil du vrai site (pages.js)
    if (jadis) return; const k = site.public + "/index.html", p = ficheDe(k, true);
    if (v) p[c] = v; else delete p[c]; nettoie(k); marque(k);
  }
  function sorte(s) {
    const a = ic(); if (a.s) tenues[a.s] = a;
    const nom = (nomMontre() || nomIci()).replace(/^(la\s+)?(cie|compagnie)\s+/i, ""), l = (/[\p{L}\p{N}]/u.exec(nom) || ["O"])[0].toUpperCase();
    regleIcone(() => { vif = s ? copie(tenues[s] || (s === "lettres" ? { s, l, font: '"Bodoni Moda"', gras: "700", color: "#0b0a10", fond: "#9781ff", r: 22 } : { s })) : { s: "" }; });
    if (s === "image" && !ic().src) choisitImage();
  }
  function choisitImage() {
    choisirPhoto(async src => {
      let entiere = false;
      try { const m = await image(adresseFichier(src)); entiere = m.svg || (Math.abs(m.w / m.h - 1) > 0.02 && ajouree(m)); } catch (e) {}
      regleIcone(i => { Object.assign(i, { s: "image", src, fit: entiere ? "contain" : "" }); ["z", "x", "y"].forEach(k => delete i[k]); });
    });
  }
  function ajouree(m) { const c = toile(32).getContext("2d", { willReadFrequently: true }); c.drawImage(m.tailles[m.tailles.length - 1] || m.img, 0, 0, 32, 32); const d = c.getImageData(0, 0, 32, 32).data; for (let j = 3; j < d.length; j += 4) if (d[j] < 250) return true; return false; }      // un logo détouré se montre entier, une photo remplit le carré
  const FONTE = {                     // la fenêtre « Polices », pour les lettres de l'icône : le site n'a pas besoin de la police, seulement du dessin
    nom: "l'icône du site", hors: true, get actuelle() { return ic().font || '"Bodoni Moda"'; }, get texte() { return ic().l || ""; },
    met: f => { if (ic().s === "lettres") regleIcone(i => { i.font = f; }); },
  };
  function gardeLignes() { regleSite(s => { s.anciennes = lignes.filter(x => x.de && x.vers).map(x => ({ de: x.de, vers: x.vers })); }); tantot(); }
  function colle(t, i) {              // plusieurs lignes d'un coup : « ancienne », ou « ancienne  nouvelle » séparées par une tabulation, une virgule, un point-virgule ou un espace
    const noms = pagesSite().map(x => x[0]), d = hote(adresseMontree()).replace(/^www\./, "");
    const vers = v => { if (!v) return ""; if (/^https?:/i.test(v) && hote(v).replace(/^www\./, "").split("/")[0] !== d) return LIEN.test(v) ? v : ""; const f = cibleAncienne(cheminAncien(v)); return noms.includes(f) ? f : ""; };
    const n = t.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const [a, b] = l.split(/\s*[\t;,]\s*|\s+(?=\/|https?:)/); return { de: cheminAncien(a), vers: vers(b) }; }).filter(x => x.de && x.de !== "/");
    const prise = !!(lignes[i] && lignes[i].de);
    lignes.splice(prise ? i + 1 : i, prise ? 0 : 1, ...n.filter((x, j) => !lignes.some(y => y.de === x.de) && n.findIndex(y => y.de === x.de) === j));
    gardeLignes(); if (!lignes.some(x => x.de && !x.vers)) return;
    dit("Choisir maintenant où mène chaque ancienne adresse.");
  }
  async function choisitPolice() {
    await fenetrePolices({ cible: FONTE });
    const F = R && R.closest(".flot"), G = window.ATELIER_FENETRE.ouverte("polices"), f = G && G.closest(".flot"); if (!F || !f) return;      // dans l'appli Mac, ce sont de vraies fenêtres
    const a = F.getBoundingClientRect(), b = f.getBoundingClientRect(), w = b.width + 8;
    if (b.left < a.right && b.right > a.left) f.style.left = Math.round(a.left >= w ? a.left - w : a.right + w <= innerWidth ? a.right + 8 : a.left > innerWidth - a.right ? 0 : innerWidth - w) + "px";      // à côté de celle-ci, pas dessus
  }
  const GESTES = {
    image: choisitImage, police: choisitPolice, ital: () => regleIcone(i => { i.ital = !i.ital; }), centre: () => regleIcone(i => { delete i.x; delete i.y; }),
    partage: () => choisirPhoto(src => { regleSite(s => { s.image = src; }); repeint(); }), "sans-partage": () => { regleSite(s => { delete s.image; }); repeint(); }, "sans-desc": () => { regleAccueil("desc", ""); repeint(); },
    "mail-gabarit": () => { souci.mail = ""; changeMail(""); repeint(); },
    "envoi-guide": () => ouvreGuide(false), "envoi-maj": () => ouvreGuide(true), "envoi-ferme": () => { guide = 0; repeint(); },
    "envoi-etape": b => { champColle(); guide = +b.dataset.n || 1; repeint(); }, "envoi-apres": () => { champColle(); guide++; repeint(); }, "envoi-avant": () => { champColle(); guide--; repeint(); },
    "envoi-copie": async () => { copieFaite = await copieTexte(codeActuel()); if (!copieFaite) dit("Le code n'a pas pu être copié : l'ouvrir dans « Voir le code » et le copier à la main.", 7000); repeint(); },
    "envoi-verifie": () => verifieEnvoi(guide && !guideMaj ? champColle() : envoiSite()),
    "envoi-garde": () => { const u = repScript && repScript.u; if (u && EnvoiFormulaires.FORME.test(u) && regleSite(s => { s.envoi = u; })) { poseMail(); repScript = { etat: "garde", u }; } repeint(); },
    "envoi-essai": () => essaieEnvoi(),
    plus: () => { lignes.push({ de: "", vers: "" }); repeint(); const c = [...corps().querySelectorAll("[data-de]")].pop(); if (c) c.focus(); },
    ote: b => { lignes.splice(+b.closest("[data-i]").dataset.i, 1); libre = -1; gardeLignes(); }, origine: () => { lignes = []; regleSite(s => { delete s.anciennes; }); repeint(); },
    relier: () => relier(false), envoyer: () => synchro.passe({ insiste: true }), finder: () => window.ATELIER_DISQUE.montre(""), voir: () => fabrique.voir(), exporter: () => fabrique.exporter(),
  };
  function entre(c, v, fini) {        // une case : v est ce qu'on y lit ; fini : on l'a quittée (avant, on voit seulement ce que cela donne)
    v = c === "desc" ? v.replace(/\s+/g, " ") : v; const net = v.trim(), S = (k, x) => regleSite(s => { s[k] = x; });
    const forme = (k, x, bon, mal) => { const oui = !x || bon.test(x); if (fini || oui) souci[k] = oui ? "" : mal; if (oui && fini) S(k, x); if (fini) tantot(); };      // rien ne se note tant que la valeur n'est pas entière
    if (c === "nom" || c === "desc") S(c, net);
    else if (c === "accueil.titre") regleAccueil("titre", net);
    else if (c === "langue") S(c, v);
    else if (c === "adresse") return forme(c, net && (/^https?:\/\//i.test(net) ? net : "https://" + net).replace(/\/+$/, ""), ADRESSE, "Une adresse de site commence par https:// et n'a ni espace ni accent.");
    else if (c === "envoi") {         // l'adresse du script, une fois en place : changée, elle se vérifie ; effacée, les formulaires ouvrent de nouveau la messagerie du visiteur
      if (!fini) return;
      souci.envoi = !net || EnvoiFormulaires.FORME.test(net) ? "" : "Ce n'est pas l'adresse d'un script Google : elle commence par https://script.google.com et finit par /exec.";
      if (!souci.envoi && net !== envoiSite() && regleSite(s => { s.envoi = net; })) { poseMail(); repScript = null; repEssai = null; if (net) verifieEnvoi(net); }
      return tantot();
    }
    else if (c === "envoi-colle") { collee = net; if (fini && repScript && repScript.u !== net) { repScript = null; tantot(); } return; }
    else if (c === "verif") return forme(c, (/content\s*=\s*["']?([\w-]+)/i.exec(net) || [0, net.replace(/^google-site-verification\s*[=:]\s*/i, "")])[1], VERIF, "Ce n'est pas un code de vérification de Google.");
    else if (c === "mail") { if (!fini) return; souci.mail = !net || COURRIEL.test(net) ? "" : "Ce n'est pas une adresse e-mail."; if (!souci.mail) changeMail(net); return tantot(); }
    else if (c === "icone.l" || c === "icone.gras") { essaie(i => { i[c.slice(6)] = v; }); garde(); }
    note();
  }
  function teinte(c, v, fini) {       // une couleur : celle de l'icône (icone.color, icone.fond) ou de la barre du navigateur
    if (c === "teinte") regleSite(s => { s.teinte = v; }); else { essaie(i => { if (v) i[c.slice(6)] = v; else delete i[c.slice(6)]; }); if (fini) garde(); }
    if (fini) repeint();
  }
  function branche(r) {
    r.addEventListener("click", ev => {
      const b = ev.target.closest("button,[data-teinte]"); if (!b || !r.contains(b) || b.disabled) return;
      const d = b.dataset;
      if (d.rub) { garde(); rub = d.rub; souci = {}; repeint(); auContact(); }
      else if (d.teinte) teinte(d.pour, d.teinte, true);
      else if (d.coulSans) teinte(d.coulSans, "", true);
      else if (d.sorte != null) sorte(d.sorte);
      else if (d.fit != null) regleIcone(i => { i.fit = d.fit; });
      else if (GESTES[d.a]) GESTES[d.a](b);
    });
    const change = fini => ev => { const d = ev.target.dataset; Fil.tient("site-" + (d.c || d.coul || ""), () => regle(ev, fini), fini); };      // tant qu'on n'a pas quitté la case : une seule action pour « Annuler »
    const regle = (ev, fini) => {
      const e = ev.target, d = e.dataset;
      if (d.k) {                      // une valeur de l'icône : son curseur et sa case disent la même chose
        essaie(i => { if (e.value === "") delete i[d.k]; else i[d.k] = Math.max(+e.min, Math.min(+e.max, +e.value)); });
        r.querySelectorAll(`[data-k="${d.k}"]`).forEach(x => { if (x !== e) x.value = e.value === "" && x.type === "range" ? e.placeholder : e.value; });
        if (fini) { garde(); tantot(); }
      } else if (d.coul) teinte(d.coul, e.value, fini);
      else if (d.c) { if (e.type === "checkbox") { if (fini) { regleSite(s => { s[d.c] = e.checked; }); note(); } } else entre(d.c, e.value, fini); }
      else if (fini && (d.de != null || d.vers != null)) {
        const x = lignes[+e.closest("[data-i]").dataset.i]; if (!x) return;
        if (d.de != null) x.de = cheminAncien(e.value);
        else if (e.value === "?autre") { libre = lignes.indexOf(x); if (!LIEN.test(x.vers)) x.vers = ""; repeint(); const n = corps().querySelector("input[data-vers]"); if (n) n.focus(); return; }
        else if (e.value === "?fichier") { repeint(); e.value = x.vers; choisirFichier(src => { x.vers = src.replace(/^\.\.\//, ""); gardeLignes(); }); return; }
        else { const v = e.value.trim(), f = v && !LIEN.test(v) ? cibleAncienne(cheminAncien(v)) : ""; x.vers = LIEN.test(v) || !v ? v : pagesSite().some(y => y[0] === f) ? f : LIEN.test("https://" + v) && /\.[a-z]{2,}(\/|$)/i.test(v) ? "https://" + v : ""; libre = -1; }
        gardeLignes();
      }
    };
    r.addEventListener("input", change(false)); r.addEventListener("change", change(true));
    const lache = () => { appui = false; if (attendue) { attendue = false; tantot(); } }, W = r.ownerDocument.defaultView;
    r.addEventListener("pointerdown", ev => { appui = !!ev.target.closest("button,[data-teinte]"); }, true);
    ["pointerup", "pointercancel"].forEach(n => W.addEventListener(n, lache, true)); W.addEventListener("blur", ev => { if (ev.target === W) lache(); }, true);      // celui de la fenêtre : quitter une case ne lâche pas le bouton qu'on presse
    r.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.tagName === "INPUT" && /^(text|number)$/.test(ev.target.type)) { ev.preventDefault(); ev.target.blur(); } });
    r.addEventListener("paste", ev => { const e = ev.target, t = ev.clipboardData ? ev.clipboardData.getData("text/plain") : ""; if (!e.matches || !e.matches("[data-de]") || !/\S\s*\r?\n\s*\S/.test(t)) return; ev.preventDefault(); colle(t, +e.closest("[data-i]").dataset.i); });
    /* l'icône à la souris : la glisser, la grossir à la molette */
    let g = null, repos = 0;
    r.addEventListener("pointerdown", ev => { const s = ev.target.closest(".rgs-scene.vive"); if (!s || ev.button || jadis) return; ev.preventDefault(); g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, l: s.clientWidth || 180, x0: nombre(ic().x, 0), y0: nombre(ic().y, 0) }; s.setPointerCapture(ev.pointerId); });
    r.addEventListener("pointermove", ev => {
      if (!g || ev.pointerId !== g.id) return;
      const cran = v => { const w = Math.max(-150, Math.min(150, Math.round(v * 10) / 10)); return Math.abs(w) < 1.5 ? 0 : w; };      // près du milieu, elle s'y pose
      essaie(i => { i.x = cran(g.x0 + (ev.clientX - g.x) / g.l * 100); i.y = cran(g.y0 + (ev.clientY - g.y) / g.l * 100); });
    });
    ["pointerup", "pointercancel"].forEach(n => r.addEventListener(n, ev => { if (!g || ev.pointerId !== g.id) return; g = null; garde(); note(); }));
    r.addEventListener("wheel", ev => {
      if (jadis || !ev.target.closest(".rgs-scene.vive")) return; ev.preventDefault();
      const l = ic().s === "lettres", k = l ? "taille" : "z", v = nombre(ic()[k], l ? 62 : 100);
      essaie(i => { i[k] = Math.max(10, Math.min(l ? 150 : 500, Math.round(v * Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.003))) || 10)); });
      r.querySelectorAll(`[data-k="${k}"]`).forEach(x => { x.value = ic()[k]; });
      clearTimeout(repos); repos = setTimeout(() => { garde(); note(); }, 350);
    }, { passive: false });
  }

  async function fenetre(vers, pas) {      // pas : « neuf » ou « maj », le guide du script Google s'ouvre à sa première étape
    finTexte(); if (doc) range();
    if (RUBRIQUES.some(x => x[0] === vers)) { garde(); rub = vers; }
    const r = await window.ATELIER_FENETRE("site", "Réglages du site", 660, 610);
    if (!r) return;
    if (R !== r) {
      R = r; souci = {}; r.classList.add("rgs");
      r.innerHTML = `<div class="rgs-tout"><nav class="rgs-menu">${RUBRIQUES.map(x => `<button data-rub="${x[0]}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${x[2]}"/></svg>${x[1]}</button>`).join("")}</nav><div class="rgs-corps"></div></div>`;
      branche(r);
      clearInterval(horloge); horloge = setInterval(() => { if (rub === "connexion") repeint(); }, 1500);      // l'envoi avance, une clé arrive : la fenêtre le dit
      r.addEventListener("atelier-ferme", () => {
        if (R !== r) return;
        const a = r.ownerDocument.activeElement; if (a && r.contains(a) && a.dataset.c && /^(text|textarea)$/.test(a.type)) entre(a.dataset.c, a.value, true);      // fermée par son bouton rouge, une fenêtre du Mac ne fait pas quitter la case qu'on remplit
        garde(); R = null; appui = false; clearInterval(horloge); Polices.quitte(FONTE);
      }, { once: true });
    }
    if (pas && !guide) ouvreGuide(pas === "maj"); else repeint(); auContact();
    await Promise.all([lisGabarit("index.html"), lisGabarit(autrePage())]);
    if (R === r) repeint();
  }
  const titreSansLeSien = async (f, v) => { await lisGabarit(f, v); return titreEnLigne(f, v, true); };      // pour la fiche d'une page (pages.js)
  const identite = async () => { await lisGabarit("index.html"); return { nom: nomMontre() || nomIci(), desc: descMontree(), image: imageMontree(), adresse: adresseMontree(), mail: mailSite() }; };      // pour les mails (mails-modeles.js)
  return { fenetre, repeint, iconeAJour, titreSansLeSien, identite, pages: pagesSite, sites: sitesConnus, LANGUES, hote, adresseFichier, adresseMontree, imageMontree, nomSite: () => nomMontre() || nomIci(), gabaritDe: f => gabarit(f) };      // de LANGUES à gabaritDe : pour la fiche d'une page (plus-page.js)
})();
function fenetreSite(rubrique, pas) { return ReglagesSite.fenetre(rubrique, pas); }
const peintSite = () => ReglagesSite.repeint();
async function avantSortie() {        // ce qui doit être dans les fichiers du site avant qu'il s'enregistre, se montre dans le navigateur ou s'exporte
  Agd.refaitPages();
  await ReglagesSite.iconeAJour().catch(e => { console.warn(e); dit("L'icône du site n'a pas pu être faite : " + e.message, 9000); });
  await Polices.rapatrie();
  await MailsModeles.avantSortie().catch(e => { console.warn(e); dit("Les mails du site n'ont pas pu être préparés : " + e.message, 9000); });
}
