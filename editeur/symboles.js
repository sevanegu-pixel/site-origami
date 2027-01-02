/* Origami Atelier : les symboles vectoriels. Près de 48 000 viennent avec l'appli (dossier symboles/, refait par outils/symboles.py) et se
   cherchent en français sans connexion ; Iconify et Wikimedia Commons s'ajoutent quand on est en ligne. Aucune clé, aucun compte.
   Un symbole posé sur la page est un objet « symbole » : son dessin est copié dans la mise en page, rien n'est demandé à une banque par le site.
     data : vb (le cadre du dessin), corps (le dessin, nettoyé), nom (collection:nom), credit (la même forme que pour les images : banques.js),
     coul (les couleurs changées : { x<hexa d'origine>: neuve }), tr (épaisseur des traits, en part de l'origine), miroir, etire, href, cible, desc.
   La couleur d'un symbole d'une seule couleur est celle de l'objet (c.color) : son dessin est en « currentColor ».
   symbolesOuvre() ouvre la fenêtre ; symbolesOuvre({ q }) y cherche tout de suite. */
"use strict";
const symboles = (() => {
  const K = xpBanques, O = K.outils, GARDE = "mep-symboles", COULEUR = "#9781ff", LOURD = 120e3;      // LOURD : au-delà, un dessin pèserait trop dans la page (en lettres)
  const nu = s => String(s == null ? "" : s).toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();      // la même façon que outils/symboles.py

  /* ---------- le dessin : le nettoyer, le peindre ---------- */
  const BALISES = new Set("g path circle ellipse rect line polyline polygon defs linearGradient radialGradient stop clipPath mask pattern symbol use text tspan filter feGaussianBlur feOffset feBlend feColorMatrix feComposite feFlood feMerge feMergeNode feMorphology".split(" "));
  const ALLURE = "fill fill-opacity fill-rule clip-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity opacity stop-color stop-opacity flood-color flood-opacity clip-path mask filter color display visibility font-family font-size font-weight font-style text-anchor letter-spacing paint-order mix-blend-mode".split(" ");
  const PLACE = "id d x y x1 y1 x2 y2 cx cy r rx ry fx fy dx dy width height points transform offset gradientUnits gradientTransform spreadMethod clipPathUnits maskUnits maskContentUnits patternUnits patternContentUnits patternTransform preserveAspectRatio viewBox href pathLength stdDeviation in in2 result mode operator k1 k2 k3 k4 values type radius filterUnits primitiveUnits".split(" ");
  const PERMIS = new Set(ALLURE.concat(PLACE)), TEINTES = /^(fill|stroke|stop-color|flood-color)$/;
  let toile = null;
  function hexa(v) {                   // une couleur écrite n'importe comment, en #rrvvbb ; tout le reste (none, url(#…), currentColor…) tel quel
    v = String(v).trim(); if (/^(none|currentcolor|inherit|transparent|context-|url\()/i.test(v)) return v.replace(/^currentcolor$/i, "currentColor");
    toile = toile || document.createElement("canvas").getContext("2d");
    toile.fillStyle = "#010203"; toile.fillStyle = v; return toile.fillStyle === "#010203" && !/^#?0?1/.test(v) ? "none" : toile.fillStyle;
  }
  /* Un svg venu d'ailleurs peut contenir du code, des adresses, des feuilles de style : on n'en garde que des formes et leur allure, à partir de
     listes de ce qui est permis. Rend { vb, corps }, ou lève une erreur dite en français. */
  function nettoie(texte) {
    const d = new DOMParser().parseFromString(texte, "image/svg+xml"), S = d.documentElement;
    if (!S || S.localName !== "svg" || d.querySelector("parsererror")) throw new Error("ce dessin est illisible");
    if (S.querySelector("animate,animateTransform,animateMotion,set")) throw new Error("ce dessin est animé");
    const nombre = v => { const n = parseFloat(v); return n > 0 && !/%/.test(v) ? n : 0; };
    let vb = (S.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || vb.some(isNaN) || !(vb[2] > 0 && vb[3] > 0)) vb = [0, 0, nombre(S.getAttribute("width")) || 100, nombre(S.getAttribute("height")) || 100];
    const regles = [];                 // les règles des feuilles de style deviennent des attributs : dans la page, elles toucheraient tout le reste
    S.querySelectorAll("style").forEach(e => { try { const f = new CSSStyleSheet(); f.replaceSync(e.textContent); [...f.cssRules].forEach(r => { if (r.selectorText && r.style) regles.push(r); }); } catch (x) {} });
    const allures = new Map(); const note = (e, style) => { const m = allures.get(e) || {}; ALLURE.forEach(k => { const v = style.getPropertyValue(k); if (v) m[k] = v.trim(); }); allures.set(e, m); };
    regles.forEach(r => { let l = []; try { l = [S].concat([...S.querySelectorAll("*")]).filter(e => e.matches(r.selectorText)); } catch (x) {} l.forEach(e => note(e, r.style)); });
    [S].concat([...S.querySelectorAll("[style]")]).forEach(e => { const s = e.getAttribute("style"); if (s) { const t = document.createElement("i"); t.style.cssText = s; note(e, t.style); s.split(";").forEach(x => { const i = x.indexOf(":"), k = x.slice(0, i).trim(); if (i > 0 && ALLURE.includes(k) && !t.style.getPropertyValue(k)) allures.get(e)[k] = x.slice(i + 1).trim(); }); } });
    [...S.querySelectorAll("*")].forEach(e => { if (!BALISES.has(e.localName) || (e.namespaceURI !== "http://www.w3.org/2000/svg")) { if (S.contains(e)) e.remove(); } });
    const NS = "http://www.w3.org/2000/svg", G = document.createElementNS(NS, "g"), ids = {};
    const copieDe = (e, racine) => {
      const n = document.createElementNS(NS, racine ? "g" : e.localName);
      const attributs = {}; [...e.attributes].forEach(a => { const k = a.localName; if (PERMIS.has(k) && !(racine && !ALLURE.includes(k))) attributs[k] = a.value; });
      Object.entries(Object.assign(attributs, allures.get(e))).forEach(([k, v]) => {      // on juge avant d'écrire : un <use> à qui on donne une adresse la demande aussitôt
        v = v.trim(); if (k === "href" ? !/^#[\w.:-]+$/.test(v) : /url\(/i.test(v) ? !/^url\(\s*["']?#[^"')\s]+["']?\s*\)$/i.test(v) : /javascript:|expression\(|\\/i.test(v)) return;
        n.setAttribute(k, TEINTES.test(k) || k === "color" ? /^url/i.test(v) ? v.replace(/["'\s]/g, "") : hexa(v) : v);
      });
      if (n.id) { ids[n.id] = ids[n.id] || "mep-id-" + Object.keys(ids).length; }
      e.childNodes.forEach(c => { if (c.nodeType === 1) n.appendChild(copieDe(c)); else if (c.nodeType === 3 && /^t(ext|span)$/.test(e.localName)) n.appendChild(document.createTextNode(c.data)); });
      return n;
    };
    let R = copieDe(S, true);
    R.querySelectorAll("*").forEach(e => { if (e.id) e.id = ids[e.id]; [...e.attributes].forEach(a => { const m = /^(url\()?#([^)]+)\)?$/.exec(a.value); if (m && (m[1] || a.name === "href")) { if (ids[m[2]]) e.setAttribute(a.name, m[1] ? `url(#${ids[m[2]]})` : "#" + ids[m[2]]); else e.removeAttribute(a.name); } }); });
    if (!R.querySelector("path,circle,ellipse,rect,line,polyline,polygon,text,use")) throw new Error("ce dessin est vide");
    // un dessin tout noir (ou sans couleur dite, donc noir) prend la couleur qu'on lui donne
    const dites = [R].concat([...R.querySelectorAll("*")]).filter(e => !e.closest("mask,clipPath")).flatMap(e => [...e.attributes].filter(a => TEINTES.test(a.name)).map(a => [e, a.name, a.value]));
    const noir = v => /^#(0[0-9a-f]|1[0-9a-f]){3}$/.test(v), teintes = dites.filter(x => !/^(none|transparent|inherit)$/i.test(x[2]));
    if (!teintes.length || teintes.every(x => noir(x[2]))) { teintes.forEach(x => x[0].setAttribute(x[1], "currentColor")); if (!R.hasAttribute("fill")) R.setAttribute("fill", "currentColor"); }
    G.appendChild(R); let corps = (R.attributes.length ? G : R).innerHTML;
    corps = corps.replace(/><\/(path|circle|ellipse|rect|line|polyline|polygon|stop|use|fe\w+)>/g, "/>").replace(/>\s+</g, "><").trim();
    return { vb: vb.map(v => +v.toFixed(3)).join(" "), corps };
  }
  const horsMasque = (corps, fn) => corps.split(/(<(?:mask|clipPath)\b[\s\S]*?<\/(?:mask|clipPath)>)/).map((x, i) => i % 2 ? x : fn(x)).join("");      // les couleurs d'un masque ne se voient pas : elles disent ce qu'il cache
  const RE_TEINTE = /\b(fill|stroke|stop-color|flood-color)="(#[0-9a-f]{6})"/gi;
  function couleursDe(corps) {         // les couleurs d'un dessin, de la plus employée à la moins
    const n = {}; horsMasque(corps || "", x => { x.replace(RE_TEINTE, (_, k, v) => { v = v.toLowerCase(); n[v] = (n[v] || 0) + 1; }); return x; });
    return Object.keys(n).sort((a, b) => n[b] - n[a]);
  }
  function dessin(d, id) {             // le corps d'un symbole avec ses réglages ; id : de quoi rendre ses repères internes uniques dans la page
    let c = String(d.corps || "");
    if (d.coul) c = horsMasque(c, x => x.replace(RE_TEINTE, (t, k, v) => { const n = d.coul["x" + v.slice(1).toLowerCase()]; return n ? (/^#[0-9a-f]{3,8}$/i.test(n) ? `${k}="${n}"` : `style="${k}:${sur(n)}"`) : t; }).replace(/(style="[^"]*)"([^<>]*?) style="([^"]*")/g, "$1;$3$2"));      // une couleur du thème s'écrit var(…) : dans un style, pas dans un attribut
    if (d.tr && d.tr !== 1) c = c.replace(/\bstroke-width="([\d.]+)"/g, (t, v) => `stroke-width="${+(v * d.tr).toFixed(3)}"`);
    return c.replace(/mep-id-(\d+)/g, `sy-${id || "x"}-$1`);
  }
  const vbDe = d => /^-?[\d.]+( -?[\d.]+){3}$/.test(d.vb || "") ? d.vb : "0 0 24 24";
  const ratio = d => { const v = vbDe(d).split(" "); return v[2] / v[3] || 1; };
  const enImage = (d, couleur) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbDe(d)}" color="${couleur || "#eceaf6"}">${dessin(d).replace(/var\(--[\w-]+,\s*(#[0-9a-f]+)\)/gi, "$1")}</svg>`);      // pour une vignette : une image ne peut rien exécuter

  /* ---------- l'objet posé sur la page ---------- */
  ELEMENTS.symbole = {
    nom: "Symbole", ic: "✦", css: ["symbole"],
    html(d, a) {
      if (!d.corps) return absent("Symbole : le choisir dans le volet de droite");
      const s = `<svg viewBox="${vbDe(d)}" fill="none"${d.etire ? ' preserveAspectRatio="none"' : ""}${d.miroir ? ' data-miroir=""' : ""}${d.desc ? ` role="img" aria-label="${esc(d.desc)}"` : ' aria-hidden="true"'} focusable="false">${dessin(d, a && a.id)}</svg>`;
      return d.href ? `<a href="${esc(adresse(d.href))}"${ailleurs(d)}${d.desc ? "" : attr("aria-label", d.titre)}>${s}</a>` : s;
    },
  };
  CSS_ELEMENTS.symbole = `mep-a[data-type="symbole"] svg{display:block;width:100%;height:100%;max-width:none;max-height:none;margin:0;overflow:visible}mep-a[data-type="symbole"] svg[data-miroir]{transform:scaleX(-1)}`;
  TYPES.symbole = "Symbole";
  let teinte = "";                     // la couleur du dessin que règle le volet
  const visee = l => l.includes(teinte) ? teinte : l[0], teinteDe = (d, v) => hexCouleur((d.coul || {})["x" + v.slice(1)]) || v;
  ["input", "change", "click"].forEach(n => panneau.addEventListener(n, ev => {      // la pastille prend sa nouvelle couleur sans que le volet se redessine (le nuancier du système reste ouvert)
    if (!/^a\.coul\./.test(ev.target.dataset && (ev.target.dataset.k || ev.target.dataset.alpha) || "")) return;
    const a = ajout(); if (a && a.type === "symbole") panneau.querySelectorAll(".sy-teintes button").forEach(b => { b.style.background = teinteDe(a.data, b.dataset.v); });
  }));
  REGLAGES.symbole = {
    volet(d) {
      const l = couleursDe(d.corps), une = /currentColor/.test(d.corps || ""), c = d.credit || {}, lien = (t, u) => { u = O.sain(u); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t); };
      return groupe("w-symbole", "Symbole", `<div class="sy-apercu">${d.corps ? `<img src="${enImage(d)}" alt="">` : ""}<div><b>${esc(d.titre || "Symbole")}</b><div class="outils">${bouton("symboleChange", d.corps ? "Changer de symbole…" : "Choisir un symbole…")}</div></div></div>
          ${une ? couleur("Couleur", "c.color") : ""}
          ${/\bstroke-width="/.test(d.corps || "") ? num("Épaisseur du trait", "a.tr", { min: 0.2, max: 4, pas: 0.1, ph: 1, aide: "1 : l'épaisseur du dessin d'origine ; 2 : deux fois plus épais" }) : ""}
          ${coche("a.miroir", "Retourner de gauche à droite")}${coche("a.etire", "Étirer pour remplir tout le cadre")}
          ${sous("Au clic")}${champ("Lien", "a.href", "page.html ou https://…", "mep-pages")}${coche("a.cible", "Ouvrir dans un nouvel onglet")}
          ${champ("Description", "a.desc", "vide : un simple décor")}<p class="petit">La description est lue aux personnes malvoyantes. À remplir si le symbole dit quelque chose, ou s'il a un lien.</p>`, true)
        + (l.length ? groupe("w-coul", l.length > 1 ? `Couleurs du dessin (${l.length})` : "Couleur du dessin", (l.length > 1 ? `<p class="petit">Cliquer une couleur du dessin, puis choisir par quoi la remplacer.</p><div class="sy-teintes">${l.map(v => `<button data-act="symboleTeinte" data-v="${v}" style="background:${teinteDe(d, v)}" class="${v === visee(l) ? "on" : ""}" title="Couleur d'origine : ${v}" aria-label="Couleur ${v}"></button>`).join("")}</div>` : "")
          + couleur("Remplacer par", "a.coul.x" + visee(l).slice(1)) + `<div class="outils">${bouton("symboleOrigine", "Remettre les couleurs d'origine")}</div>`, true) : "")
        + groupe("w-credit", "Auteur et licence", c.licence ? `<p class="petit">${[c.titre ? lien(c.titre, c.page) : "", c.auteur ? "de " + lien(c.auteur, c.lienAuteur) : "", lien(c.licence, c.lienLicence), c.banque ? esc(c.banque) : ""].filter(Boolean).join(" · ")}</p><p class="petit">${c.citer ? "L'auteur est à citer quelque part sur le site : ce symbole est compté dans « Fichiers », bouton « Crédits »." : "Rien à citer."}</p>${c.citer ? `<div class="outils">${bouton("symboleCredit", "Poser le crédit sur la page")}</div>` : ""}` : `<p class="petit">D'origine inconnue.</p>`);
    },
  };
  Object.assign(FAITS_ELEMENTS, {
    symboleChange: () => ouvre({ change: true }),
    symboleTeinte: ev => { teinte = ev.currentTarget.dataset.v; peint(); },
    symboleOrigine: () => { delete ajout().data.coul; finListe(); },
    symboleCredit: () => xpOuvre.poseCredit([creditGroupe(ajout().data)], sel),
  });
  const creditGroupe = d => { const c = d.credit || {}; return c.collection ? Object.assign({}, c, { titre: "Symboles " + c.banque, page: c.collection, banque: "" }) : c; };      // un crédit par collection suffit, quel que soit le nombre de ses symboles
  function aCiter() {                  // les auteurs à citer pour les symboles posés, dans toutes les pages enregistrées ou en cours
    const r = new Map();
    const note = c => { if (c && c.citer) { const g = creditGroupe({ credit: c }); r.set([g.titre, g.auteur, g.page].join("|"), g); } };
    Object.values(store.pages).concat(doc ? [P] : []).forEach(p => (p.aj || []).forEach(a => { if (a.type === "symbole" && a.data) note(a.data.credit); else if (a.type === "menu" && a.data) (a.data.items || []).forEach(x => [x].concat(x && x.sous || []).forEach(y => { if (y && y.ic && y.ic.credit) note(y.ic.credit); })); }));
    Dessins.credits().forEach(note);      // et ceux mis à la place d'un dessin du site (dessins.js)
    Fonds.credits().forEach(note);      // et ceux semés dans un motif (plus-fonds.js)
    return [...r.values()];
  }

  /* ---------- la collection livrée avec l'appli ---------- */
  async function lisGz(u) {            // un fichier .json.gz ; un serveur qui l'aurait déjà décompressé ne gêne pas
    const r = await fetch("symboles/" + u); if (!r.ok) throw new Error("erreur " + r.status);
    const b = new Uint8Array(await r.arrayBuffer());
    if (b[0] === 0x1f && b[1] === 0x8b) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
    return JSON.parse(new TextDecoder().decode(b));
  }
  const unefois = fn => { let p = null; return () => p || (p = fn().catch(e => { p = null; throw e; })); };
  let B = null;                        // { cols: [collections], col: { id: collection }, noms, de (collection de chaque symbole), txt (ses mots), coeur, fr, mots, cles }
  const base = unefois(async () => {
    const [cols, noms, mots] = await Promise.all([fetch("symboles/liste.json").then(r => { if (!r.ok) throw new Error("erreur " + r.status); return r.json(); }), lisGz("noms.json.gz"), lisGz("mots.json.gz")]);
    const b = { cols, col: {}, noms: [], de: [], txt: [], coeur: [], fr: [], mots: mots.mots, ecrits: mots.ecrits, cles: Object.keys(mots.mots), rang: new Map() };
    cols.forEach((c, ci) => {
      b.col[c.id] = c; c.debut = b.noms.length;
      const x = noms[c.id], l = x.n.split(" "), autres = {}; (x.a || "").split(" ").forEach(y => { const i = y.lastIndexOf("="); if (i > 0) (autres[y.slice(i + 1)] = autres[y.slice(i + 1)] || []).push(y.slice(0, i).replace(/-/g, " ")); });
      l.forEach((n, i) => {
        const m = n.replace(/-/g, " "), f = (x.f || {})[n] || "", k = b.noms.length;
        b.noms.push(n); b.de.push(ci); b.fr.push(f); b.rang.set(c.id + ":" + n, k);
        b.txt.push(` ${m} ${autres[i] ? "| " + autres[i].join(" | ") + " " : ""}`); b.coeur.push(m.replace(/ (fill|filled|outline|duotone|solid|logo)$/, ""));
      });
    });
    b.frnu = b.fr.map((f, i) => { const c = cols[b.de[i]]; return f || c.drapeaux ? ` ${nu(f)} ${c.drapeaux ? "drapeau flag " : ""}` : ""; });
    return B = b;
  });
  const paquets = {}, prets = {};
  const paquet = id => paquets[id] || (paquets[id] = lisGz(id + ".json.gz").then(j => prets[id] = j, e => { delete paquets[id]; throw e; }));      // les dessins d'une collection
  const cle = i => B.cols[B.de[i]].id + ":" + B.noms[i];
  const majuscule = t => t ? t[0].toUpperCase() + t.slice(1) : t;
  const nomDe = i => majuscule(B.fr[i] || B.noms[i].replace(/-/g, " "));
  const sorteDe = i => { const c = B.cols[B.de[i]]; return c.sauf && B.noms[i].endsWith(c.sauf[0]) ? c.sauf[1] : c.sorte; };
  const brutDe = (j, n) => { const x = j.i[n]; return x && `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x.l || 0} ${x.t || 0} ${x.w || j.w} ${x.h || j.h}">${x.b}</svg>`; };
  const vignette = i => { const j = prets[B.cols[B.de[i]].id]; return j ? "data:image/svg+xml," + encodeURIComponent(brutDe(j, B.noms[i]).replace("<svg ", '<svg color="#eceaf6" ')) : ""; };
  async function dataDe(i) {           // un symbole de la collection, prêt à poser
    const c = B.cols[B.de[i]], n = B.noms[i], d = nettoie(brutDe(await paquet(c.id), n));
    return Object.assign(d, { nom: c.id + ":" + n, titre: nomDe(i), credit: Object.assign({ titre: nomDe(i), auteur: c.auteur, licence: c.licence, lienLicence: c.lienLicence, page: c.page, banque: c.nom, collection: c.page }, c.citer ? { citer: true } : {}) });
  }

  /* ---------- chercher en français : chaque mot devient ses mots anglais, du plus juste au plus lointain ---------- */
  const OUTILS = new Set("le la les l un une des du de d a au aux en et ou sur sous dans avec sans pour par son sa ses".split(" "));
  const variantes = m => [m, m.replace(/s$/, ""), m.replace(/x$/, ""), m.replace(/aux$/, "al"), m.replace(/(s) /g, " ").replace(/s$/, ""), m.replace(/e?s?$/, "")];      // au singulier, au masculin
  const distance = (a, b, max) => {    // le nombre de lettres à changer pour passer de l'un à l'autre
    if (Math.abs(a.length - b.length) > max) return 9;
    let p = [...Array(b.length + 1).keys()], pp = null;
    for (let i = 1; i <= a.length; i++) { const l = [i]; let min = i; for (let j = 1; j <= b.length; j++) { l[j] = Math.min(p[j] + 1, l[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? pp[j - 2] + 1 : 9); if (l[j] < min) min = l[j]; } if (min > max) return 9; pp = p; p = l; }
    return p[b.length];
  };
  function sens(q) {                   // la demande, en groupes : { mot, l: [[anglais, poids]], corrige }
    const l = nu(q).split(" ").filter(Boolean), r = [];
    for (let i = 0; i < l.length;) {
      let n = Math.min(5, l.length - i), t = null; const vide = OUTILS.has(l[i]) && l.length > 1;      // « de », « la » : seulement au début d'une expression (« la croix rouge »)
      for (; n > (vide ? 1 : 0) && !t; n--) for (const v of variantes(l.slice(i, i + n).join(" "))) if (Object.prototype.hasOwnProperty.call(B.mots, v)) { t = { mot: l.slice(i, i + n).join(" "), l: B.mots[v], n, sur: true }; break; }
      if (t) { r.push(t); i += t.n; continue; }
      const m = l[i++]; if (vide) continue;
      const g = { mot: m, l: [] };
      if (m.length > 2) B.cles.filter(k => k.startsWith(m)).sort((a, b) => a.length - b.length).slice(0, 5).forEach((k, x) => B.mots[k].slice(0, 4).forEach(e => g.l.push([e[0], e[1] * (.9 - .08 * x)])));      // un mot pas fini de taper
      r.push(g);
    }
    return r;
  }
  function corrige(m) {                // un mot inconnu : le plus proche du dictionnaire, à une ou deux lettres près
    const max = m.length > 6 ? 2 : m.length > 3 ? 1 : 0; let mieux = null, ecart = max + 1;
    if (max) B.cles.forEach(k => { const d = distance(m, k, max); if (d < ecart || (d === ecart && mieux && k[0] === m[0] && mieux[0] !== m[0])) { ecart = d; mieux = k; } });
    return ecart <= max ? mieux : null;
  }
  function note(i, g) {                // à quel point le symbole i répond à un groupe : de 0 à 1
    const t = B.txt[i], f = B.frnu[i]; let s = 0;
    if (f && f.includes(" " + g.mot)) s = f.includes(` ${g.mot} `) ? (f.trim() === g.mot ? 1 : .9 - .03 * (f.split(" ").length - 3)) : g.sur ? .3 : .6;
    for (const [e, p] of g.l) {
      if (p <= s) continue;
      if (!t.includes(" " + e)) continue;
      const c = B.coeur[i], entier = t.includes(` ${e} `) || t.includes(` ${e}s `); if (!entier) continue;
      const k = c === e || c === e + "s" ? 1 : c.startsWith(e + " ") ? .88 : t.includes(`| ${e} `) ? .8 : .74, v = p * (k - Math.min(.2, .02 * Math.max(0, c.split(" ").length - e.split(" ").length - 1)));
      if (v > s) s = v;
    }
    if (s < .5 && g.mot.length > 1) { if (t.includes(` ${g.mot} `)) s = Math.max(s, g.sur ? .35 : B.coeur[i] === g.mot ? .95 : .7); else if (!g.sur && g.mot.length > 2 && t.includes(" " + g.mot)) s = Math.max(s, .45); }      // le mot lui-même, en anglais
    return s;
  }
  function cherche(q) {                // rend { l: [rangs], corrige: mot compris à la place, partiel }
    let g = sens(q); if (!g.length) return { l: [] };
    const essaie = g => {
      const r = [], demi = [];
      for (let i = 0; i < B.noms.length; i++) { let s = 0, n = 0; for (const x of g) { const v = note(i, x); if (v) { s += v; n++; } } if (n) { const c = B.cols[B.de[i]], v = s / g.length * (c.logos ? .55 : 1) - .003 * B.de[i]; (n === g.length ? r : demi).push([v, i]); } }
      return { r, demi };
    };
    let e = essaie(g), dit = "";
    const seuls = g.filter(x => !x.sur && (g.length === 1 ? !e.r.length : !essaie([x]).r.length));      // un mot qui ne trouve rien à lui seul : une faute de frappe, peut-être
    if (seuls.length) { let n = 0; g = g.map(x => { if (!seuls.includes(x)) return x; const k = corrige(x.mot); if (!k) return x; n++; dit = k; return { mot: k, l: B.mots[k], sur: true }; }); if (n) e = essaie(g); }
    const partiel = !e.r.length && e.demi.length > 0, l = (partiel ? e.demi : e.r).sort((a, b) => b[0] - a[0]).slice(0, 1500), vus = {};
    l.forEach(x => { const k = B.de[x[1]]; x[0] -= .015 * (vus[k] = (vus[k] || 0) + 1); });      // pas toute une collection avant la suivante
    return { l: l.sort((a, b) => b[0] - a[0]).map(x => x[1]), corrige: dit, partiel };
  }
  function enAnglais(q) {              // pour les banques en ligne : les deux meilleures traductions, ou le mot lui-même s'il est déjà anglais ; [] si un mot n'est pas au dictionnaire
    const g = sens(q).map(x => x.sur || !B.txt.some(t => t.includes(` ${x.mot} `)) ? x : { l: [[x.mot, 1]] }); if (!g.length || g.some(x => !x.l.length)) return [];
    return g.length === 1 ? g[0].l.slice(0, 3).map(x => x[0]) : [g.map(x => x.l[0][0]).join(" ")];
  }

  /* ---------- les familles, quand on ne cherche rien : des mots, ou des noms exacts ---------- */
  const FAMILLES = [
    ["cirque", "Cirque et scène", "chapiteau|jongleur|clown|monocycle|acrobate|funambule|trapeze|masque de theatre|magie|haut de forme|baguette magique|spectacle|rideau|projecteur|marionnette|ticket|danse|corde|cerceau|quille|torche|feu de camp|confetti|feu d artifice|fanion|megaphone|roulotte|fete foraine|grande roue|popcorn|couronne|des a jouer|carte a jouer|balancoire|yoga|artiste"],
    ["musique", "Musique et son", "note de musique|partition|clef de sol|micro|casque audio|piano|guitare|violon|accordeon|tambour|trompette|saxophone|flute|harpe|cloche|vinyle|radio|metronome|son"],
    ["papier", "Papier et origami", "origami|avion en papier|grue en papier|bateau en papier|moulinet|papier|ciseaux|livre|parchemin|enveloppe|cerf volant|plume|crayon|pinceau|colle"],
    ["formes", "Étoiles et formes", "etoile|etincelle|coeur|etoile filante|eclair|goutte|cercle|carre|triangle|losange|hexagone|spirale|vague|infini|cube|croix|soleil|lune|flocon|laurier|ruban|motif"],
    ["fleches", "Flèches et repères", "fleche|fleche droite|fleche gauche|fleche haut|fleche bas|fleche courbe|chevron|curseur|panneau|boussole|epingle|cible|marelle|actualiser|lien externe"],
    ["mains", "Mains et gestes", "main|main ouverte|poignee de main|applaudissement|doigt|poing|pouce|victoire|pied|empreinte|bras|marcher|courir|sauter|grimper|tomber|nager"],
    ["visages", "Visages et personnages", "visage|sourire|rire|clin d oeil|triste|larme|colere|surprise|oeil|bouche|nez|oreille|moustache|cheveux|roi|reine|chevalier|pirate|sorciere|sorcier|fee|sirene|ninja|robot|extraterrestre|fantome|monstre|ange|diable|squelette|femme|homme|enfant|famille"],
    ["animaux", "Animaux", "chat|chien|cheval|licorne|lion|tigre|ours|loup|renard|lapin|ecureuil|herisson|cerf|elephant|girafe|zebre|singe|vache|cochon|mouton|chevre|ane|oiseau|colombe|corbeau|hibou|aigle|canard|cygne|coq|paon|perroquet|flamant rose|pingouin|poisson|requin|baleine|dauphin|poulpe|crabe|meduse|hippocampe|tortue|grenouille|serpent|lezard|crocodile|dragon|dinosaure|papillon|abeille|coccinelle|araignee|fourmi|escargot|libellule|chauve souris|patte"],
    ["nature", "Nature et météo", "arbre|sapin|palmier|foret|feuille|fleur|rose|tulipe|marguerite|lotus|bouquet|trefle|cactus|champignon|plante|ble|montagne|volcan|ile|plage|mer|riviere|cascade|eau|soleil|lune|nuage|pluie|neige|orage|arc en ciel|vent|tornade|nuit|planete saturne|galaxie|comete|feu"],
    ["objets", "Objets et maison", "maison|porte|fenetre|escalier|echelle|chaise|fauteuil|canape|table|lit|lampe|lanterne|bougie|miroir|horloge|sablier|cle|cadenas|valise|sac a dos|parapluie|eventail|lunettes|chapeau|chaussure|robe|chaussette|cadeau|coffre|tonneau|bouteille|marmite|theiere|machine a coudre|aiguille|bouton de vetement|marteau|outil|engrenage|ancre|epee|jouet|peluche|telescope|jumelles|ampoule|television|telephone|machine a laver"],
    ["manger", "Manger et boire", "cafe|the|verre|vin|biere|cocktail|champagne|gateau|glace a manger|bonbon|chocolat|biscuit|croissant|pain|fromage|pizza|frites|pates|soupe|oeuf|pomme|poire|banane|cerise|fraise|raisin|citron|orange|pasteque|ananas|carotte|tomate|piment|ail|champignon|poisson|couverts|restaurant"],
    ["voyage", "Lieux et transports", "train|tram|bus|voiture|camion|caravane|velo|moto|trottinette|avion|montgolfiere|fusee|soucoupe volante|bateau|voilier|sous marin|parking|route|feu rouge|gare|theatre|musee|ecole|eglise|chateau|pont|phare|moulin|fontaine|tente|usine|immeuble|globe|carte|plan"],
    ["contact", "Contact et pratique", "enveloppe|telephone|epingle|calendrier|horloge|billet|panier|carte bancaire|don|benevole|accessibilite|langue des signes|aveugle|parking|information|question|attention|interdit|telecharger|partager|lien|recherche|menu|accueil|fermer|coche|plus|imprimer|photo|video|lecture|document|dossier|reglage|utilisateur|message|cadenas"],
    ["logos", "Réseaux et logos", "=simple-icons:instagram|=ph:instagram-logo|=ph:instagram-logo-fill|=tabler:brand-instagram|=simple-icons:facebook|=ph:facebook-logo|=ph:facebook-logo-fill|=tabler:brand-facebook|=simple-icons:youtube|=ph:youtube-logo|=ph:youtube-logo-fill|=tabler:brand-youtube|=simple-icons:vimeo|=bi:vimeo|=tabler:brand-vimeo|=simple-icons:tiktok|=ph:tiktok-logo|=ph:tiktok-logo-fill|=tabler:brand-tiktok|=simple-icons:whatsapp|=ph:whatsapp-logo|=ph:whatsapp-logo-fill|=tabler:brand-whatsapp|=simple-icons:telegram|=ph:telegram-logo|=tabler:brand-telegram|=simple-icons:signal|=bi:signal|=simple-icons:messenger|=ph:messenger-logo|=simple-icons:bluesky|=tabler:brand-bluesky|=simple-icons:mastodon|=ph:mastodon-logo|=tabler:brand-mastodon|=simple-icons:threads|=ph:threads-logo|=simple-icons:x|=ph:x-logo|=ph:linkedin-logo|=ph:linkedin-logo-fill|=tabler:brand-linkedin|=simple-icons:spotify|=ph:spotify-logo|=tabler:brand-spotify|=simple-icons:soundcloud|=ph:soundcloud-logo|=tabler:brand-soundcloud|=simple-icons:bandcamp|=tabler:brand-bandcamp|=simple-icons:deezer|=simple-icons:applemusic|=simple-icons:applepodcasts|=ph:apple-podcasts-logo|=simple-icons:twitch|=ph:twitch-logo|=simple-icons:discord|=ph:discord-logo|=simple-icons:pinterest|=ph:pinterest-logo|=simple-icons:patreon|=ph:patreon-logo|=simple-icons:kofi|=simple-icons:helloasso|=simple-icons:googlemaps|=simple-icons:openstreetmap|=simple-icons:googlecalendar|=simple-icons:gmail|=simple-icons:wikipedia|=simple-icons:creativecommons|=simple-icons:linktree"],
    ["drapeaux", "Drapeaux", "@circle-flags"],
    ["main", "Dessinés à la main", "@streamline-freehand|@streamline-freehand-color"],
  ];
  const famillesFaites = {};
  function famille(id) {               // chaque mot donne ses meilleurs symboles, à tour de rôle : la famille montre d'abord un de chaque
    if (famillesFaites[id]) return famillesFaites[id];
    const f = FAMILLES.find(x => x[0] === id), vus = new Set(), r = [], prend = i => { if (i != null && !vus.has(i)) { vus.add(i); r.push(i); } }, l = f[2].split("|");
    if (l[0][0] === "@") {
      const suites = l.map(x => { const c = B.col[x.slice(1)], t = [...Array(c.n).keys()].map(i => c.debut + i); return c.drapeaux ? t.sort((a, b) => nomDe(a).localeCompare(nomDe(b), "fr")) : t; });
      for (let i = 0; i < suites[0].length; i++) suites.forEach(s => prend(s[i]));
    } else if (l[0][0] === "=") l.forEach(x => prend(B.rang.get(x.slice(1))));
    else { const t = l.map(m => cherche(m).l); for (let i = 0; i < 12; i++) t.forEach(s => { for (let n = 0; n < 4; n++) { const x = s.find(y => !vus.has(y)); if (x == null) return; prend(x); if (sorteDe(x) !== "couleur" || n) return; return; } }); }
    return famillesFaites[id] = r;
  }

  /* ---------- les banques en ligne ---------- */
  const API = "https://api.iconify.design", REFUS = /NC|GPL|-SA|-ND|proprietary/i, ANIMES = /^(line-md|svg-spinners|meteocons|eos-icons|material-symbols-light|withicons)/;
  const enLigne = {
    iconify: {                         // 300 collections réunies ; la licence vient avec chacune
      nom: "Iconify", page: "https://icon-sets.iconify.design/",
      async cherche(mots, signal) {
        const vus = new Set(), r = [], suites = [];
        for (const m of mots.slice(0, 2)) {
          const u = `${API}/search?${new URLSearchParams({ query: m, limit: "200" })}`, j = await O.demande(u, { garde: u, signal }), l = [];
          (j.icons || []).forEach(x => { const [c, n] = x.split(":"), i = (j.collections || {})[c]; if (!i || B.col[c] || ANIMES.test(c) || vus.has(x) || !i.license || REFUS.test(i.license.spdx || i.license.title || "NC")) return; vus.add(x); l.push({ banque: "iconify", cle: x, col: c, n, titre: majuscule(n.replace(/-/g, " ")), info: i }); });
          suites.push(l);
        }
        for (let i = 0; suites.some(s => s[i]); i++) suites.forEach(s => { if (s[i]) r.push(s[i]); });
        return r;
      },
      async dessins(l, signal) {       // leurs dessins, demandés ensemble, collection par collection
        const par = {}; l.forEach(x => (par[x.col] = par[x.col] || []).push(x));
        await Promise.all(Object.keys(par).map(async c => {
          const u = `${API}/${c}.json?icons=${par[c].map(x => x.n).sort().join(",")}`;
          try { const j = await O.demande(u, { garde: u, signal }); par[c].forEach(x => { const a = (j.aliases || {})[x.n], i = (j.icons || {})[x.n] || (a && j.icons[a.parent]); x.svg = i ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[i.left || j.left || 0, i.top || j.top || 0, i.width || j.width || 16, i.height || j.height || 16].map(Number).join(" ")}">${i.body}</svg>` : ""; try { Object.assign(x, x.svg ? nettoie(x.svg) : { rate: 1 }); } catch (e) { x.rate = 1; } }); }
          catch (e) { if (e.arret) throw e; par[c].forEach(x => { x.rate = 1; }); }
        }));
      },
      async data(x) {
        if (!x.corps) await this.dessins([x]); if (!x.corps) throw new Error("ce dessin n'est pas arrivé");
        const i = x.info, li = i.license, a = i.author || {}, cc = /^CC-BY-(\d.*)$/.exec(li.spdx || "");
        return { vb: x.vb, corps: x.corps, nom: x.cle, titre: x.titre, credit: Object.assign({ titre: x.titre, auteur: O.texte(a.name), lienAuteur: O.sain(a.url), licence: cc ? "CC BY " + cc[1] : O.texte(li.title || li.spdx), lienLicence: O.sain(li.url), page: `https://icon-sets.iconify.design/${x.col}/`, banque: O.texte(i.name), collection: `https://icon-sets.iconify.design/${x.col}/` }, cc ? { citer: true } : {}) };
      },
    },
    commons: {                         // la même banque que dans « Fichiers », dessins vectoriels seulement, gardés en vectoriel
      nom: "Wikimedia Commons", page: "https://commons.wikimedia.org",
      async cherche(mots, signal, q, libre, page, attend) { const r = await K.cherche("commons", { q, en: mots[0] || "", genre: "vecteur", libre, page: page || 1, signal, attend }); this.suite = r.suite; return r.items.filter(x => x.svg).map(x => ({ banque: "commons", cle: "commons:" + x.id, titre: x.titre, mini: x.mini, r: x })); },
      async data(x) {
        if (x.corps) return x.fait;
        const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); let s;
        try { const r = await fetch(x.r.svg, { signal: c.signal, credentials: "omit" }); if (!r.ok) throw new Error(); s = await r.text(); } catch (e) { throw new Error("ce dessin n'est pas arrivé"); } finally { clearTimeout(t); }
        const d = nettoie(s); if (d.corps.length > LOURD) throw new Error(`ce dessin est trop détaillé pour rester en vectoriel (${Math.round(d.corps.length / 1e3)} Ko). « Fichiers », Wikimedia Commons, le donne en image`);
        Object.assign(x, d); return x.fait = Object.assign({ nom: x.cle, titre: x.titre.slice(0, 80), credit: K.credit(x.r) }, d);
      },
    },
  };

  /* ---------- ce qu'on garde d'une fois à l'autre : favoris, récents, filtres ---------- */
  const gouts = (() => { try { return Object.assign({ fav: [], rec: [], fam: "cirque", sorte: "", libre: false }, JSON.parse(localStorage.getItem(GARDE) || "{}")); } catch (e) { return { fav: [], rec: [], fam: "cirque", sorte: "", libre: false }; } })();
  const noteGouts = () => { try { localStorage.setItem(GARDE, JSON.stringify(gouts)); } catch (e) {} };
  const estFavori = c => gouts.fav.some(x => x.c === c);
  const enMemoire = (c, d) => Object.assign({ c }, B && B.rang.has(c) || !d || JSON.stringify(d).length > 2e4 ? {} : { d });      // un symbole venu d'une banque en ligne se garde avec son dessin : il servira aussi sans connexion

  /* ---------- poser, remplacer ---------- */
  const empeche = () => !doc ? "La page n'est pas encore là" : jadis ? "Vous regardez une version d'avant : « Revenir à maintenant » d'abord" : mode !== "edit" ? "Repasser sur « Éditer » pour ajouter un objet" : "";
  const choisiIci = () => { const a = doc && sel && sels.length < 2 && !empeche() && trouve(sel) ? ajout() : null; return a && a.type === "symbole" ? a : null; };
  function pose(d, ou) {               // ou : le point de la page où on l'a lâché ; sinon au milieu de ce qu'on voit
    const non = empeche(); if (non) { dit(non); return false; }
    finTexte();
    const r = ratio(d), T = 140, w = Math.round(r >= 1 ? T : Math.max(24, T * r)), h = Math.round(r >= 1 ? Math.max(24, T / r) : T);
    if (ou) choisit(null);
    ajoute("symbole", copie(d), w, h, { libre: true, nom: (d.titre || "Symbole").slice(0, 60), c: /currentColor/.test(d.corps) ? { color: COULEUR } : {} });
    if (ou) { const g = geoDe(sel, true); rattrape(sel, g, [ou.x, ou.y]); rangeParPlace(sel); reancre(); accroches([sel]); rendu(); valide(); peint(); }
    dit(`« ${d.titre} » est sur la page` + (d.credit && d.credit.citer ? ". Son auteur est à citer : « Fichiers », bouton « Crédits »" : "")); return true;
  }
  function remplace(d) {               // le symbole choisi change de dessin : sa place, sa taille, sa couleur, son lien restent
    if (Dessins.choisi()) return Dessins.remplace(d);      // un dessin du site est choisi (dessins.js)
    const a = choisiIci(); if (!a) return pose(d);
    const g = P.el[cleAjout(a)], avant = a.data;
    a.data = Object.assign(copie(d), ...["tr", "miroir", "etire", "href", "cible", "desc"].map(k => avant[k] === undefined ? {} : { [k]: avant[k] }));
    if (/currentColor/.test(d.corps) && g && !(g.c || {}).color) { (g.c = g.c || {}).color = COULEUR; accentsTheme(g.c); }
    if (g && avant.titre && (g.nom === avant.titre || g.alias === avant.titre)) { g.nom = d.titre; g.alias = d.titre; }      // le nom dans les calques suit, sauf si on l'a changé
    rendu(); valide(); peint(); dit(`« ${d.titre} » a pris sa place`); return true;
  }
  let porte = null;                    // le symbole qu'on glisse vers la page
  frame.addEventListener("load", () => {
    const d = frame.contentDocument; if (!d || d.__symboles) return; d.__symboles = 1;
    const suit = ev => { if (!porte) return; ev.preventDefault(); ev.stopImmediatePropagation(); ev.dataTransfer.dropEffect = "copy"; };
    d.addEventListener("dragenter", suit, true); d.addEventListener("dragover", suit, true);
    d.addEventListener("drop", async ev => { if (!porte) return; ev.preventDefault(); ev.stopImmediatePropagation(); const p = porte, ou = { x: ev.clientX, y: ev.clientY }; porte = null; try { const x = await p.data(); if (pose(x, ou)) p.fait(x); } catch (e) { dit("Pas posé : " + e.message); } }, true);
  });

  /* ---------- la fenêtre ---------- */
  let ici = null;                      // la fenêtre ouverte
  async function ouvre(o) {
    o = o || {};
    const R = await window.ATELIER_FENETRE("symboles", "Symboles", 860, 620); if (!R) return null;
    if (!ici || ici.R !== R) ici = fenetre(R);
    if (o.q != null) ici.cherche(o.q); else ici.vise(o.change, o.pour);      // pour : { texte, fait(dessin) }, quand le symbole va dans un réglage et non sur la page (menu-reglages.js)
    return ici;
  }
  function fenetre(R) {
    const D = R.ownerDocument, LOTS = 120; let fini = false;
    R.innerHTML = `<div class="sy"><header class="sy-haut"><label class="sy-cherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><input type="search" placeholder="Chercher un symbole : jongleur, étoile, flèche…" aria-label="Chercher un symbole" spellcheck="false"></label><div class="sy-ou" role="tablist"></div></header>`
      + `<div class="sy-filtres"></div><nav class="sy-fam" aria-label="Familles de symboles"></nav><div class="sy-liste" tabindex="0" role="listbox" aria-label="Symboles"></div><aside class="sy-fiche"></aside><footer class="sy-pied"></footer></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), saisie = q("input"), L = q(".sy-liste"), F = q(".sy-fiche"), pied = q(".sy-pied");
    let lieu = "appli", mots = "", res = { l: [] }, col = "", l = [], montres = 0, choisi = null, attente = 0, stop = null, fiche_ = 0; const ligne = {};      // l : ce que montre la liste ; ligne : l'état de chaque banque en ligne
    /* Un élément de la liste : { cle, titre, i (rang dans la collection livrée) } ou une trouvaille d'une banque ; mem : un dessin gardé en mémoire */
    const objet = i => ({ cle: cle(i), titre: nomDe(i), i });
    const deMemoire = x => B.rang.has(x.c) ? objet(B.rang.get(x.c)) : x.d ? { cle: x.c, titre: x.d.titre, mem: x.d } : null;
    const data = async x => x.mem ? copie(x.mem) : x.i != null ? dataDe(x.i) : enLigne[x.banque].data(x);
    const src = x => x.mem ? enImage(x.mem) : x.i != null ? vignette(x.i) : x.mini || (x.corps ? enImage(x) : "");
    const clair = (x, d) => { d = d || x.mem; return (d ? (d.credit || {}).banque === "Wikimedia Commons" && !/currentColor/.test(d.corps) : x.mini) ? " clair" : ""; };      // un dessin de Commons est souvent tracé en noir : il se montre sur fond clair
    const passe = i => (!gouts.sorte || (gouts.sorte === "main" ? B.cols[B.de[i]].main : sorteDe(i) === gouts.sorte)) && !(gouts.libre && B.cols[B.de[i]].citer);
    const nb_ = n => n.toLocaleString("fr");

    function peintOu() {
      const e = (id, nom, n) => `<button role="tab" data-ou="${id}" aria-selected="${lieu === id}">${nom}${n != null ? ` <i>${n}</i>` : ""}</button>`, n = id => { const x = ligne[id]; return !mots ? null : !x || x.etat === "dort" ? null : x.etat === "cherche" ? "…" : x.etat === "erreur" ? "!" : nb_(x.l.length) + (x.suite ? "+" : ""); };
      q(".sy-ou").innerHTML = e("appli", "Dans l'appli", mots ? nb_(res.l.filter(passe).length) : null) + e("iconify", "Iconify", n("iconify")) + e("commons", "Wikimedia Commons", n("commons"));
    }
    function peintFiltres() {
      const s = [["", "Tous"], ["trait", "Au trait"], ["plein", "Pleins"], ["couleur", "En couleurs"], ["main", "À la main"]];
      q(".sy-filtres").innerHTML = (lieu === "appli" ? `<div class="sy-segs">${s.map(x => `<button data-sorte="${x[0]}" class="${gouts.sorte === x[0] ? "on" : ""}">${x[1]}</button>`).join("")}</div>` : "") + `<label><input type="checkbox" data-libre${gouts.libre ? " checked" : ""}> Sans auteur à citer</label>`;
    }
    function peintFamilles() {
      const on = !mots && !col ? gouts.fam : "", b = (id, nom) => `<button data-fam="${id}" class="${on === id ? "on" : ""}">${nom}</button>`;
      q(".sy-fam").innerHTML = b("recents", "Récents") + b("favoris", "Favoris") + "<hr>" + FAMILLES.map(x => b(x[0], x[1])).join("");
    }
    /* ---------- la liste ---------- */
    function contenu() {
      if (lieu !== "appli") return mots && ligne[lieu] ? ligne[lieu].l.filter(x => !x.rate && !(gouts.libre && lieu === "iconify" && /BY/.test(x.info.license.spdx || ""))) : [];
      const tri = x => x.filter(passe).map(objet);
      if (col) return tri([...Array(B.col[col].n).keys()].map(i => B.col[col].debut + i));
      if (mots) return tri(res.l);
      if (gouts.fam === "recents" || gouts.fam === "favoris") return (gouts.fam === "recents" ? gouts.rec : gouts.fav).map(deMemoire).filter(Boolean);
      return tri(famille(gouts.fam));
    }
    const tuile = (x, n) => `<button class="sy-t${clair(x)}" role="option" data-n="${n}" draggable="true" title="${esc(x.titre)}" aria-label="${esc(x.titre)}" aria-selected="${!!choisi && choisi.cle === x.cle}">${src(x) ? `<img src="${esc(src(x))}" alt="" draggable="false" loading="lazy">` : "<i></i>"}</button>`;
    function peintListe(garde) {
      if (!B || fini) return;
      l = contenu(); montres = 0; L.innerHTML = ""; if (!garde) L.scrollTop = 0;
      if (l.length) suite(garde ? Math.max(LOTS, Math.ceil((L.scrollTop + L.clientHeight) / 78) * 12) : LOTS); else L.innerHTML = `<div class="sy-rien">${rien()}</div>`;
      peintPied();
    }
    const enBas = () => L.scrollHeight - L.scrollTop - L.clientHeight < 500;
    const delai = q => { const s = Math.max(1, Math.ceil((q - Date.now()) / 1000)); return s < 100 ? s + (s > 1 ? " secondes" : " seconde") : Math.ceil(s / 60) + " minutes"; };
    function compte(e) {               // le temps qui reste se lit à l'écran, tant que la banque fait attendre
      clearTimeout(rebours); if (fini || ligne[lieu] !== e || !(e.quand || e.jusque)) return;
      const r = !l.length && L.querySelector(".sy-rien"); const encore = Math.max(e.quand || 0, e.jusque || 0) > Date.now(); if (r && !(encore && r.contains(R.getRootNode().activeElement))) { const h = rien(); if (r.innerHTML !== h) r.innerHTML = h; }
      if (l.length) peintPied(); if (encore) rebours = setTimeout(compte, 1000, e); else if (l.length && enBas()) encorePage();
    }
    function rien() {
      const e = lieu !== "appli" && ligne[lieu];
      if (lieu !== "appli") {
        if (!mots) return `<p>Écrire un mot en haut : ${lieu === "iconify" ? "Iconify réunit près de 300 collections de symboles libres" : "Wikimedia Commons garde plus de cinq millions de dessins vectoriels"}.</p>`;
        if (e && e.quand > Date.now() && e.etat === "cherche") return `<p>${enLigne[lieu].nom} limite le nombre de recherches par minute.</p><p>Celle-ci part toute seule dans ${delai(e.quand)}.</p><p>En attendant, «&nbsp;Dans l'appli&nbsp;» et «&nbsp;Iconify&nbsp;» marchent.</p>`;
        if (!e || e.etat === "cherche" || e.etat === "dort") return "<p>Recherche…</p>";
        if (e.jusque > Date.now()) return `<p>${enLigne[lieu].nom} demande une pause : trop de recherches en peu de temps.</p><p>On pourra y chercher de nouveau dans ${delai(e.jusque)}. En attendant, «&nbsp;Dans l'appli&nbsp;» et «&nbsp;Iconify&nbsp;» marchent.</p><p><a href="https://commons.wikimedia.org/w/index.php?${esc(new URLSearchParams({ title: "Special:MediaSearch", type: "image", filemime: "svg", search: (e.mots || [])[0] || mots }))}" target="_blank" rel="noopener noreferrer">Voir cette recherche sur leur site</a></p>`;
        if (e.jusque) return `<p>La pause de ${enLigne[lieu].nom} est finie.</p><button data-fait="encore">Chercher « ${esc(mots)} »</button>`;
        if (e.etat === "erreur") return `<p>${enLigne[lieu].nom} ne répond pas : ${navigator.onLine === false ? "il n'y a pas de connexion" : esc(e.erreur)}.</p><p>Les symboles rangés dans l'appli marchent sans connexion.</p><button data-fait="encore">Réessayer</button>`;
        return `<p>Rien pour « ${esc(mots)} » chez ${enLigne[lieu].nom}.</p>`;
      }
      if (mots) return res.l.length ? "<p>Rien avec ces filtres.</p><button data-fait=\"sansFiltre\">Retirer les filtres</button>" : `<p>Rien pour « ${esc(mots)} » dans l'appli.</p><p>Essayer un autre mot, ou les banques en ligne, en haut.</p>`;
      if (gouts.fam === "recents") return "<p>Les symboles posés sur une page se retrouvent ici.</p>";
      if (gouts.fam === "favoris") return "<p>L'étoile, dans la fiche d'un symbole, le garde ici.</p>";
      return "<p>Rien avec ces filtres.</p><button data-fait=\"sansFiltre\">Retirer les filtres</button>";
    }
    function suite(n) {                // les tuiles suivantes ; leurs dessins arrivent collection par collection
      const de = montres, neufs = l.slice(de, de + (n || LOTS)); if (!neufs.length) return;
      montres += neufs.length;
      L.insertAdjacentHTML("beforeend", neufs.map((x, k) => tuile(x, de + k)).join(""));
      remplit(neufs, de);
    }
    function remplit(neufs, de) {
      const moi = l, met = (x, k) => { const b = moi === l && L.querySelector(`[data-n="${de + k}"]`); if (!b) return; if (x.rate) { b.remove(); return; } const s = src(x); if (s && !b.querySelector("img")) b.innerHTML = `<img src="${esc(s)}" alt="" draggable="false">`; };
      const manquent = new Set(neufs.filter(x => x.i != null).map(x => B.cols[B.de[x.i]].id).filter(id => !prets[id]));
      manquent.forEach(id => paquet(id).then(() => neufs.forEach((x, k) => { if (x.i != null && B.cols[B.de[x.i]].id === id) met(x, k); }), () => { if (!fini) pied.textContent = "Une collection de symboles n'a pas pu se charger : fermer la fenêtre et réessayer."; }));
      const v = neufs.filter(x => x.banque === "iconify" && !x.corps && !x.rate); if (v.length) enLigne.iconify.dessins(v, stop && stop.signal).then(() => { neufs.forEach(met); peintPied(); }, () => {});
    }
    L.addEventListener("scroll", () => { if (enBas()) { if (montres < l.length) suite(); else encorePage(); } }, { passive: true });
    async function encorePage() {      // Wikimedia Commons se lit page par page
      const e = ligne.commons; if (lieu !== "commons" || !e || !e.suite || e.etat !== "ok" || e.jusque > Date.now()) return;
      e.etat = "suite"; e.jusque = 0; try { const r = await enLigne.commons.cherche(e.mots, e.stop.signal, mots, gouts.libre, e.page + 1, q => { e.quand = q; compte(e); }), v = new Set(e.l.map(x => x.cle)); e.suite = enLigne.commons.suite; e.page++; e.l.push(...r.filter(x => !v.has(x.cle))); } catch (x) { if (x.jusque) e.jusque = x.jusque; else e.suite = false; }
      e.quand = 0; e.etat = "ok"; if (lieu === "commons" && !fini && ligne.commons === e) { l = contenu(); suite(); peintOu(); peintPied(); if (e.jusque) compte(e); }
    }
    function peintPied() {
      const s = [];
      if (lieu === "appli" && res.corrige && mots) s.push(`Compris : « ${esc(B.ecrits[res.corrige] || res.corrige)} »`);
      if (lieu === "appli" && res.partiel && mots) s.push("aucun symbole ne réunit tous ces mots : en voici qui en ont une partie");
      if (l.length) s.push(col ? `${nb_(l.length)} symboles de la collection ${esc(B.col[col].nom)}` : `${nb_(l.length)} symbole${l.length > 1 ? "s" : ""}`);
      const e = lieu === "commons" && l.length && ligne.commons, q = e && Math.max(e.quand || 0, e.jusque || 0); if (q > Date.now()) s.push(`Wikimedia Commons limite les demandes : la suite dans ${delai(q)}`);
      s.push("Double-clic, ou glisser vers la page, pour poser");
      pied.innerHTML = s.join(" · ") + (col ? ` <button data-fait="sansCol">Quitter la collection</button>` : "");
    }
    /* ---------- la fiche ---------- */
    function choisitTuile(x, b) {
      choisi = x; L.querySelectorAll('[aria-selected="true"]').forEach(e => e.setAttribute("aria-selected", "false")); if (b) { b.setAttribute("aria-selected", "true"); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
      peintFiche();
    }
    const nuances = d => { const n = couleursDe(d.corps).length, une = /currentColor/.test(d.corps); return une && !n ? "D'une seule couleur, à choisir une fois posé." : n + une < 2 ? "D'une seule couleur, qui se change une fois posé." : `${n + une} couleurs, chacune se change une fois posé.`; };
    async function peintFiche() {
      const moi = ++fiche_, x = choisi; W.classList.toggle("avec-fiche", !!x);
      if (!x) { F.innerHTML = `<p class="sy-petit">Un clic sur un symbole montre ici son dessin, son auteur et sa licence.</p>`; return; }
      let d = null, rate = ""; const lent = setTimeout(() => { if (moi === fiche_) F.innerHTML = `<div class="sy-grand${clair(x)}">${src(x) ? `<img src="${esc(src(x))}" alt="">` : ""}</div><h4>${esc(x.titre)}</h4><p class="sy-petit">Le dessin arrive…</p>`; }, 120);
      try { d = await data(x); } catch (e) { rate = e.message; } clearTimeout(lent);
      if (moi !== fiche_ || fini) return;
      const c = d && d.credit || {}, a = choisiIci() || Dessins.choisi(), lien = (t, u) => { u = O.sain(u); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t); }, id = x.i != null ? B.cols[B.de[x.i]].id : "";
      F.innerHTML = `<div class="sy-grand${clair(x, d)}">${d || src(x) ? `<img src="${esc(d ? enImage(d) : src(x))}" alt="">` : ""}</div><h4>${esc(x.titre)}</h4>`
        + (rate ? `<p class="sy-petit">${esc(majuscule(rate))}.</p>` : `<div class="sy-actes">${vers ? `<button class="fort" data-fait="donner">${esc(vers.texte)}</button>` : ""}<button${vers ? "" : ' class="fort"'} data-fait="poser">Poser sur la page</button>${a && !vers ? `<button data-fait="remplacer">Remplacer celui de la page</button>` : ""}<button data-fait="favori" aria-pressed="${estFavori(x.cle)}">${estFavori(x.cle) ? "★ En favori" : "☆ Garder en favori"}</button></div>
          <p class="sy-petit">${nuances(d)}</p>
          <dl>${c.auteur ? `<dt>Auteur</dt><dd>${lien(c.auteur, c.lienAuteur)}</dd>` : ""}<dt>Licence</dt><dd>${lien(c.licence, c.lienLicence)}<br>${c.citer ? "<b>Auteur à citer</b>" : "Rien à citer"}</dd><dt>Source</dt><dd>${id ? `<button data-fait="collection" data-id="${id}" title="Voir toute cette collection">${esc(c.banque)}</button>` : lien(c.banque, c.page)}</dd></dl>`);
    }
    const rang_ = x => { gouts.rec = [enMemoire(x.cle, x.d)].concat(gouts.rec.filter(y => y.c !== x.cle)).slice(0, 48); noteGouts(); };
    async function agit(x, fn) {
      if (!x) return; let d; try { d = await data(x); } catch (e) { dit("Pas posé : " + e.message); return; }
      if (fn(d)) { rang_({ cle: x.cle, d }); peintFiche(); }
    }
    const FAITS = {
      poser: () => agit(choisi, pose), remplacer: () => agit(choisi, remplace), donner: () => agit(choisi, geste()), encore: () => cherche_(mots, true),
      favori: async () => { const x = choisi; if (!x) return; if (estFavori(x.cle)) gouts.fav = gouts.fav.filter(y => y.c !== x.cle); else { const d = await data(x); gouts.fav.unshift(enMemoire(x.cle, d)); } noteGouts(); peintFiche(); if (!mots && !col && gouts.fam === "favoris" && lieu === "appli") peintListe(true); },
      collection: b => { col = b.dataset.id; lieu = "appli"; saisie.value = mots = ""; toutPeint(); }, sansCol: () => { col = ""; toutPeint(); },
      sansFiltre: () => { gouts.sorte = ""; gouts.libre = false; noteGouts(); toutPeint(); },
    };
    const toutPeint = () => { peintOu(); peintFiltres(); peintFamilles(); peintListe(); };
    /* ---------- chercher ---------- */
    async function cherche_(t, force) {
      t = t.trim(); if (t === mots && !force) return;
      mots = t; if (t) col = ""; if (stop) stop.abort(); clearTimeout(patiente); clearTimeout(rebours); enSuite = null; stop = new AbortController(); const moi = stop; Object.keys(ligne).forEach(k => delete ligne[k]);
      if (!B) return; res = t ? cherche(t) : { l: [] };
      if (!t) { toutPeint(); return; }
      ["iconify", "commons"].forEach(b => { ligne[b] = { etat: "cherche", l: [], page: 1, stop: moi }; });
      toutPeint();
      enSuite = async () => {          // les banques en ligne, une fois le mot fini : elles comptent les demandes
        let en = enAnglais(t); if (!en.length) { const e = navigator.onLine === false ? "" : await K.enAnglais(t).catch(() => ""); en = [e || nu(t)]; } if (moi !== stop || fini) return;
        ligne.iconify.mots = ligne.commons.mots = en; enBanque("iconify");
        if (lieu === "commons" || K.placeWiki() > 3) enBanque("commons"); else { ligne.commons.etat = "dort"; peintOu(); }      // presque plus de demandes pour cette minute : elles se gardent pour quand son onglet est ouvert
      };
      patiente = setTimeout(maintenant, force ? 0 : 600);
    }
    let enSuite = null, patiente = 0, rebours = 0;
    function maintenant() { clearTimeout(patiente); const f = enSuite; enSuite = null; if (f && !fini) f(); }
    async function enBanque(b) {
      const e = ligne[b], moi = e.stop; e.etat = "cherche";
      try { e.l = await enLigne[b].cherche(e.mots, moi.signal, mots, gouts.libre, 1, q => { e.quand = q; compte(e); }); e.suite = b === "commons" && enLigne.commons.suite; e.etat = "ok"; } catch (x) { if (x.arret || moi !== stop) return; e.etat = "erreur"; e.erreur = x.message; e.jusque = x.jusque; }
      if (moi !== stop || fini) return;
      e.quand = 0; peintOu(); if (lieu === b) { peintListe(); compte(e); }
    }
    saisie.addEventListener("input", () => { clearTimeout(attente); attente = setTimeout(() => cherche_(saisie.value), saisie.value.trim() ? 220 : 0); });
    /* ---------- les gestes ---------- */
    W.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b) return; const s = b.dataset;
      if (s.n != null) choisitTuile(l[+s.n], b);
      else if (s.ou) { lieu = s.ou; toutPeint(); maintenant(); const e = ligne[lieu]; if (e && e.etat === "dort") { enBanque(lieu); peintOu(); } else if (e) compte(e); }
      else if (s.sorte != null) { gouts.sorte = s.sorte; noteGouts(); peintOu(); peintFiltres(); peintListe(); }
      else if (s.fam) { gouts.fam = s.fam; noteGouts(); col = ""; lieu = "appli"; saisie.value = ""; cherche_(""); toutPeint(); }
      else if (s.fait) FAITS[s.fait](b);
    });
    W.addEventListener("change", ev => { if (!("libre" in ev.target.dataset)) return; gouts.libre = ev.target.checked; noteGouts(); if (mots) cherche_(mots, true); else { peintOu(); peintListe(); } });
    L.addEventListener("dblclick", ev => { const b = ev.target.closest("[data-n]"); if (b) agit(l[+b.dataset.n], geste()); });
    W.addEventListener("keydown", ev => {
      if (ev.target === saisie) { if (ev.key === "Enter" || ev.key === "ArrowDown") { ev.preventDefault(); clearTimeout(attente); cherche_(saisie.value); maintenant(); const b = L.querySelector("[data-n]"); if (b) choisitTuile(l[0], b); } return; }
      const b = ev.target.closest(".sy-t"); if (!b && ev.target !== L) return;
      if (ev.key === "Enter") { ev.preventDefault(); agit(choisi, geste()); return; }
      const t = [...L.querySelectorAll("[data-n]")], i = t.indexOf(b), n = t.length ? Math.max(1, t.filter(x => x.offsetTop === t[0].offsetTop).length) : 1, v = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[ev.key]; if (!v) return;
      ev.preventDefault(); const k = t[Math.max(0, Math.min(t.length - 1, i < 0 ? 0 : i + v))]; if (k) choisitTuile(l[+k.dataset.n], k);
    });
    L.addEventListener("dragstart", ev => {
      const b = ev.target.closest("[data-n]"); if (!b) return; const x = l[+b.dataset.n]; choisitTuile(x, b);
      porte = { data: () => data(x), fait: d => { rang_({ cle: x.cle, d }); peintFiche(); } };
      ev.dataTransfer.effectAllowed = "copy"; try { ev.dataTransfer.setData("text/plain", x.titre); } catch (e) {}
      const i = b.querySelector("img"); if (i && i.complete && ev.dataTransfer.setDragImage) ev.dataTransfer.setDragImage(i, i.width / 2, i.height / 2);
    });
    L.addEventListener("dragend", () => setTimeout(() => { porte = null; }, 300));      // le lâcher sur la page arrive d'abord
    const vitre = W.ownerDocument.defaultView || window, taille = new vitre.ResizeObserver(() => W.classList.toggle("etroit", W.clientWidth < 690)); taille.observe(W);      // le guetteur de sa propre fenêtre : celui de la fenêtre principale mesurerait une page qui ne se redessine pas en même temps qu'elle
    R.addEventListener("atelier-ferme", () => { fini = true; taille.disconnect(); clearTimeout(patiente); clearTimeout(rebours); if (stop) stop.abort(); ici = null; });
    let choisiPour = false, vers = null;            // ouverte par « Changer de symbole… » : le double-clic remplace celui de la page ; vers : ouverte pour un réglage, il le lui donne
    const geste = () => vers ? vers.fait : choisiPour ? remplace : pose;
    L.innerHTML = `<div class="sy-rien"><p>Les symboles arrivent…</p></div>`; peintFiltres(); peintFamilles(); peintFiche();
    const pret = base().then(() => { if (fini) return; if (!FAMILLES.some(f => f[0] === gouts.fam) && !/^(recents|favoris)$/.test(gouts.fam)) gouts.fam = "cirque"; const t = saisie.value.trim() || mots; mots = ""; if (t) cherche_(t, true); else toutPeint(); }, e => { L.innerHTML = `<div class="sy-rien"><p>Les symboles de l'appli n'ont pas pu se charger (${esc(e.message)}).</p></div>`; });
    setTimeout(() => { if (!fini) saisie.focus({ preventScroll: true }); }, 0);
    return { R, pret, cherche: t => { choisiPour = false; vers = null; saisie.value = t; lieu = "appli"; return pret.then(() => cherche_(t, true)); }, vise: (change, pour) => { choisiPour = !!change; vers = pour || null; if ((change || pour) && !saisie.value) saisie.focus({ preventScroll: true }); peintFiche(); }, choisi: () => choisi };
  }

  /* ---------- dans le volet « Ajouter » : la famille « Symboles » s'ouvre sur la recherche ---------- */
  const fam = CATALOGUE_ELEMENTS.find(x => x[0] === "Symboles");
  if (fam) fam[1].unshift(["symboles", "Chercher un symbole", "icone icones pictogramme emoji logo drapeau dessin vectoriel banque svg"]);
  NOUVEAUX.symboles = () => ouvre();
  MINIS_ELEMENTS.symboles = `<b class="sy-ouvre">Chercher un symbole…</b>`;

  return { ouvre, aCiter, nettoie, dessin, couleursDe, base, cherche: q => base().then(() => cherche(q)), dataDe: c => base().then(() => dataDe(B.rang.get(c))), cle, nomDe, famille: id => base().then(() => famille(id)) };
})();
const symbolesOuvre = o => symboles.ouvre(o);
window.symbolesOuvre = symbolesOuvre;
