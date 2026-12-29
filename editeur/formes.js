/* Origami Atelier : la fenêtre « Formes » (Formes.ouvre). On y cherche, on y règle et on y pose les formes de la banque (formes-banque.js), et
   la personne y garde les siennes.
   Posée ou donnée à un objet, une forme devient sa découpe (g.forme = "perso", g.tr : moteur.js, decouper.js). g.tr.de dit alors d'où elle vient :
     { k : sa clé dans la banque, v : ses réglages, e : 0 quand elle garde ses proportions dans le cadre, mh et mv : retournée, qt : quarts de tour }.
   Tant que ses points ne sont pas touchés, le volet de droite et la fenêtre la redessinent avec ses propres réglages, et elle se refait quand
   l'objet change de proportions (ajuste) : les dents d'un papier déchiré gardent leur taille. Un point tiré à la main, et g.tr.de s'en va
   (ecrisForme) : elle devient une forme comme une autre.
   « Mes formes » : [{ id, nom, tr }], dans commun/formes.json de l'appli Mac (tous les sites les ont), sinon dans ce navigateur. */
"use strict";
const Formes = (() => {
  const G = FormesGeo, B = FormesBanque, DISQUE = window.ATELIER_DISQUE, GARDE = "mep-formes", MIENNES = "mep-mes-formes", COMMUNES = "commun/formes.json", COULEUR = "#9781ff", GRAND = 520;
  const EFFETS = ["trm", "trn", "gr", "fon", "ron", "ond", "ondt", "au"];      // ce qu'un bord a en plus de son dessin (reglagesTrace, decouper.js)
  const nb = v => typeof v === "number" && isFinite(v), effetsDe = tr => { const r = {}; EFFETS.forEach(k => { if (tr && tr[k] !== undefined) r[k] = tr[k]; }); return copie(r); };
  const pareilles = (a, b) => JSON.stringify([a.p, a.m || 0]) === JSON.stringify([b.p, b.m || 0]);

  /* ---------- d'une forme de la banque à la découpe d'un objet ---------- */
  const aSonArrondi = F => F.reg.some(x => x[0] === "r");      // elle n'arrondit que certains coins : l'arrondi de tous les angles n'y a pas de sens
  const deBanque = (k, v) => { const F = B.CLES[k], d = { k, v: Object.assign({ arr: F.arr }, F.v, v) }; if (aSonArrondi(F)) delete d.v.arr; return d; };
  function bouge(tr, f) { const M = G.changeTout(morceauxForme(tr), (x, y) => f(x, y).map(centieme)); tr.p = M[0]; if (M.length > 1) tr.m = M.slice(1); else delete tr.m; return tr; }
  function dansLeCadre(tr, taille, garde) {      // la forme dans un objet de taille [l, h] : étirée à ses mesures, ou entière au milieu, avec ses proportions
    if (garde) { const k = Math.min(taille[0] / tr.l, taille[1] / tr.h), a = tr.l * k / taille[0], b = tr.h * k / taille[1]; bouge(tr, (x, y) => [50 + (x - 50) * a, 50 + (y - 50) * b]); }
    tr.l = Math.round(taille[0]); tr.h = Math.round(taille[1]); return tr;
  }
  function tourneForme(tr, d) {        // d : { mh, mv, qt }
    if (d.mh) bouge(tr, (x, y) => [100 - x, y]); if (d.mv) bouge(tr, (x, y) => [x, 100 - y]);
    for (let i = (d.qt || 0) % 4; i > 0; i--) { bouge(tr, (x, y) => [100 - y, x]); const l = tr.l; tr.l = tr.h; tr.h = l; }
    return tr;
  }
  function trace(de, taille) {         // taille : [l, h] de l'objet à remplir ; sans elle, la forme a sa taille à elle
    const F = B.CLES[de.k]; if (!F) return null;
    const couche = (de.qt || 0) % 2, tr = tourneForme(B.forme(F, de.v, taille && de.e !== 0 ? (couche ? [taille[1], taille[0]] : taille) : null), de);
    return taille ? dansLeCadre(tr, taille, de.e === 0) : tr;
  }
  function refait(tr, k, v, taille) {  // un réglage de la forme (« v.n », « mh »…) prend la valeur v ; sans k, elle est seulement recalculée à cette taille. Ses effets de bord restent
    const de = copie(tr.de), F = B.CLES[de.k]; if (!F) return null;
    if (k) { const [a, b] = k.split("."); v = v === true ? 1 : v === false ? 0 : v; if (b) { de.v = de.v || {}; de.v[b] = v === undefined ? (b === "arr" ? F.arr : F.v[b]) : v; } else if (v === undefined) delete de[a]; else de[a] = v; }
    const n = trace(de, taille); if (!n) return null;
    const r = Object.assign({}, tr, n, { de }); if (!n.m) delete r.m; if (!n.r) delete r.r; return r;
  }
  function ajuste() {                  // appelée avant de ranger un changement : une forme de la banque se refait aux nouvelles proportions de son objet
    if (!doc || !sel || enSurvol) return; let fait = false;
    (sels.length ? sels : [sel]).forEach(s => {
      const g = geoDe(s) || {}, t = g.forme === "perso" && g.tr, e = t && t.de && B.CLES[t.de.k] ? trouve(s) : null; if (!e || !e.getClientRects().length) return;
      const [w, h] = tailleForme(e); if (!(w > 1 && h > 1) || Math.abs(Math.log(w / h * t.h / t.l)) < 0.004) return;
      const n = refait(t, "", 0, [w, h]); if (!n || pareilles(n, t)) return;
      ecrisForme(s, n, true); fait = true;
    });
    if (fait) rendu();
  }

  /* ---------- mes formes ---------- */
  function propre(tr) {                // une forme lue dans un fichier : des nombres, et rien d'autre
    if (!tr || typeof tr !== "object") return null;
    const point = p => !Array.isArray(p) || !nb(p[0]) || !nb(p[1]) ? null : p[2] === "c" ? ([3, 4, 5, 6].every(i => nb(p[i])) ? p.slice(0, 7) : null) : nb(p[2]) ? p.slice(0, 3) : p.slice(0, 2);
    const morceau = P => (Array.isArray(P) ? P : []).map(point).filter(Boolean), p = morceau(tr.p); if (p.length < 3) return null;
    const r = { p, l: tr.l > 0 && nb(tr.l) ? tr.l : 240, h: tr.h > 0 && nb(tr.h) ? tr.h : 240 }, m = (Array.isArray(tr.m) ? tr.m : []).map(morceau).filter(P => P.length > 2), d = tr.de, u = tr.au, paire = q => Array.isArray(q) && q.length === 2 && q.every(nb);
    if (m.length) r.m = m;
    ["r", "trm", "trn", "gr", "fon", "ron", "ond", "ondt"].forEach(k => { if (nb(tr[k])) r[k] = tr[k]; });
    if (u && paire(u.a) && paire(u.b)) { r.au = { a: u.a.slice(), b: u.b.slice() }; if (Array.isArray(u.c) && u.c.length === 4 && u.c.every(nb)) r.au.c = u.c.slice(); ["trm", "fon", "ron", "ond"].forEach(k => { if (u[k] === true) r.au[k] = true; }); }
    if (d && Object.prototype.hasOwnProperty.call(B.CLES, d.k)) { r.de = { k: d.k, v: {} }; Object.keys(d.v || {}).forEach(k => { if (/^\w{1,8}$/.test(k) && nb(d.v[k])) r.de.v[k] = d.v[k]; }); ["e", "mh", "mv", "qt"].forEach(k => { if (nb(d[k])) r.de[k] = d[k]; }); }
    return r;
  }
  let miennes = [], lues = null, ici = null;      // ici : la fenêtre ouverte
  async function lis() { try { const l = JSON.parse((DISQUE ? await DISQUE.texte(COMMUNES) : localStorage.getItem(MIENNES)) || "[]"); return (Array.isArray(l) ? l : []).map(f => { const tr = f && propre(f.tr); return tr && { id: String(f.id || "").replace(/[^\w-]/g, "") || nouvelId(), nom: String(f.nom || "Ma forme").slice(0, 60), tr }; }).filter(Boolean); } catch (e) { return []; } }
  const lisMiennes = encore => (!lues || encore ? lues = lis().then(l => miennes = l) : lues);
  async function changeMiennes(fn) {   // relues juste avant d'écrire : un autre site ouvert a pu en ajouter
    await lisMiennes(true); fn(miennes); const t = "[" + miennes.map(f => JSON.stringify(f)).join(",\n") + "]\n";
    try { if (DISQUE) await DISQUE.ecrit(COMMUNES, t); else localStorage.setItem(MIENNES, t); } catch (e) { dit("Pas gardée : " + (DISQUE ? e.message : "la mémoire de ce navigateur est pleine")); }
    if (ici) ici.miennesChangent();
  }
  const petite = tr => { const T = Math.max(tr.l, tr.h), k = T > GRAND ? GRAND / T : 1; tr.l = Math.max(1, Math.round(tr.l * k)); tr.h = Math.max(1, Math.round(tr.h * k)); return tr; };      // une forme prise à une grande zone se pose à une taille maniable
  async function garde(tr, nom, id) {  // une forme de plus dans « Mes formes » ; id : elle remplace celle-là
    const f = { id: id || nouvelId(), nom: (nom || "Ma forme").trim().slice(0, 60) || "Ma forme", tr: petite(propre(copie(tr))) };
    await changeMiennes(l => { const i = l.findIndex(x => x.id === f.id); if (i < 0) l.unshift(f); else l[i] = f; }); return f;
  }

  /* ---------- les dessins ---------- */
  const suites = (l, w, h) => l.map(c => "M" + c.map(q => `${centieme(q[0] / 100 * w)} ${centieme(q[1] / 100 * h)}`).join("L") + "Z").join("");
  const chemin = (tr, w, h) => tr.trm > 0 ? suites(contoursForme(Object.assign({}, tr, { l: w, h })), w, h) : G.chemin(tr, w, h);
  const dessin = tr => `<svg viewBox="0 0 ${centieme(tr.l)} ${centieme(tr.h)}" aria-hidden="true"><path fill-rule="evenodd" d="${chemin(tr, tr.l, tr.h)}"/></svg>`;
  const enSvg = tr => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${centieme(tr.l)} ${centieme(tr.h)}" width="${Math.round(tr.l)}" height="${Math.round(tr.h)}"><path fill="${COULEUR}" fill-rule="evenodd" d="${chemin(tr, tr.l, tr.h)}"/></svg>\n`;
  function telecharge(tr, nom) { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([enSvg(tr)], { type: "image/svg+xml" })); a.href = u; a.download = ((nom || "forme").replace(/[\\/:*?"<>|]+/g, " ").trim() || "forme") + ".svg"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  function duSvg(texte) {              // un fichier SVG devient une forme : tout ce qu'il peint, réuni
    const d = symboles.nettoie(String(texte).replace(/<svg(?![^>]*\sxmlns=)/i, '<svg xmlns="http://www.w3.org/2000/svg"')), D = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${d.vb}">${d.corps}</svg>`, "image/svg+xml"), r = D.documentElement; if (!r || r.localName !== "svg") throw new Error("ce dessin est illisible");
    const x = G.deSvg(r); if (!x.M.length) throw new Error("ce dessin n'a pas de surface : une forme se fait à partir d'un contour fermé");
    const tr = G.enCadre(x.M), k = 240 / Math.max(tr.l, tr.h); tr.l = Math.max(1, Math.round(tr.l * k)); tr.h = Math.max(1, Math.round(tr.h * k)); return tr;
  }

  /* ---------- à qui on la donne ---------- */
  const empeche = () => !doc ? "La page n'est pas encore là" : jadis ? "Vous regardez une version d'avant : « Revenir à maintenant » d'abord" : mode !== "edit" ? "Repasser sur « Éditer » pour changer la page" : "";
  function refusDe(s) {                // pourquoi l'objet s ne prend pas de forme ; rien quand il en prend une
    const e = s && trouve(s), a = s && ajoutDe(s); if (!e || e === doc.body) return "Choisir un objet dans la page : une image, une vidéo, une boîte, une zone, un bouton…";
    if (verrou(s)) return "Cet objet est verrouillé. ⌘L le déverrouille.";
    if (estSepSite(e) || (a && a.type === "separateur")) return "Un séparateur a déjà sa forme : elle se règle dans le volet de droite.";
    if (a && a.type === "ligne") return "Une ligne se dessine avec ses propres points.";
    return "";
  }
  function cibles() {                  // { l : les objets choisis qui prennent une forme, non : sinon, pourquoi aucun }
    const non = empeche(); if (non) return { l: [], non };
    const tous = [...new Set((sels.length ? sels : [sel]).map(s => { const e = s && trouve(s), f = e && e !== doc.body && objetForme(e); return f ? selecteur(f) : s; }))], l = tous.filter(s => !refusDe(s));      // une image de fond prend la forme par la bande de page qui la montre
    return { l, non: l.length ? "" : refusDe(tous[0]) };
  }
  function poseSurPage(tr, nom, ou, boite) {      // un objet neuf qui a cette forme ; ou : { x, y } dans la page, là où on l'a lâché ; boite : une boîte conteneur. Rend son repère
    const non = empeche(); if (non) { dit(non); return ""; }
    finTexte(); tr = petite(tr); const k = boite ? Math.max(1, 460 / Math.max(tr.l, tr.h)) : 1; tr.l = Math.round(tr.l * k); tr.h = Math.round(tr.h * k); if (tr.de) delete tr.de.e;
    if (ou) choisit(null);
    if (boite) ajoute("boite", {}, tr.l, tr.h, { nom: "Boîte : " + nom, g: { forme: "perso", tr }, c: copie(FORMES_BOITE) }); else ajoute("forme", {}, tr.l, tr.h, { libre: true, nom, g: { forme: "perso", tr }, c: { bg: COULEUR } });
    if (ou) { const g = geoDe(sel, true); rattrape(sel, g, [ou.x, ou.y]); rangeParPlace(sel); reancre(); accroches([sel]); rendu(); valide(); peint(); }
    dit(`« ${nom} » est sur la page`); return sel;
  }
  function donneA(l, forme, fin) {     // l : des objets de la page ; forme([largeur, hauteur]) : ce que chacun reçoit ; fin : le geste est fini, il se range
    ptForme = null;
    l.forEach(s => { const g = geoDe(s) || {}, tr = forme(tailleForme(trouve(s))); ecrisForme(s, Object.assign(g.forme === "perso" ? effetsDe(g.tr) : {}, tr), true); });      // ses effets de bord à lui restent
    rendu(); if (fin) { valide(); peint(); }
  }
  let porte = null;                    // la forme qu'on glisse vers la page
  frame.addEventListener("load", () => {
    const d = frame.contentDocument; if (!d || d.__formes) return; d.__formes = 1;
    const suit = ev => { if (!porte) return; ev.preventDefault(); ev.stopImmediatePropagation(); ev.dataTransfer.dropEffect = "copy"; };
    d.addEventListener("dragenter", suit, true); d.addEventListener("dragover", suit, true);
    d.addEventListener("drop", ev => { if (!porte) return; ev.preventDefault(); ev.stopImmediatePropagation(); const f = porte; porte = null; f({ x: ev.clientX, y: ev.clientY }); }, true);
  });

  /* ---------- ce qu'on garde d'une fois à l'autre ---------- */
  const gouts = (() => { const d = { fav: [], rec: [], fam: "simples" }; try { const g = JSON.parse(localStorage.getItem(GARDE) || "{}"); ["fav", "rec"].forEach(k => { if (Array.isArray(g[k])) d[k] = g[k].filter(x => typeof x === "string"); }); if (typeof g.fam === "string") d.fam = g.fam; } catch (e) {} return d; })();
  const noteGouts = () => { try { localStorage.setItem(GARDE, JSON.stringify(gouts)); } catch (e) {} };

  /* ---------- la fenêtre ---------- */
  async function ouvre(o) {            // o : { pour : "objet" (donner à l'objet choisi) ou "page", q : ce qu'on cherche, fam : la famille à montrer }
    o = o || {};
    const R = await window.ATELIER_FENETRE("formes", "Formes", 960, 660); if (!R) return null;
    if (!ici || ici.R !== R) ici = fenetre(R);
    await ici.pret; ici.vise(o); return ici;
  }
  function fenetre(R) {
    const Dd = R.ownerDocument; let fini = false;
    R.innerHTML = `<div class="sy fo"><header class="sy-haut"><label class="sy-cherche"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><input type="search" placeholder="Chercher une forme : étoile, déchiré, bulle, engrenage…" aria-label="Chercher une forme" spellcheck="false"></label></header>`
      + `<nav class="sy-fam" aria-label="Familles de formes"></nav><div class="sy-liste" tabindex="0" role="listbox" aria-label="Formes"></div><aside class="sy-fiche"></aside><footer class="sy-pied"></footer><input type="file" accept=".svg,image/svg+xml" hidden></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), saisie = q(".sy-cherche input"), fichier = q("input[type=file]"), L = q(".sy-liste"), F = q(".sy-fiche"), pied = q(".sy-pied");
    /* Une forme de la liste : { cle, nom, k } (de la banque) ou { cle, nom, id, tr } (à la personne). En main : f, la forme choisie ; de, ses réglages si
       elle vient de la banque ; tr, son dessin sinon, avec d, ses retournements ; fx, ses effets de bord. */
    let mots = "", l = [], main = null, pour = "page", attente = 0, vues = {}, vue = "", ote = null, posee = "";      // posee : l'objet que la fenêtre vient de poser ; tant qu'il reste choisi, les curseurs le règlent
    const deCle = c => { if (c.startsWith("m:")) { const f = miennes.find(x => x.id === c.slice(2)); return f ? { cle: c, nom: f.nom, id: f.id, tr: f.tr } : null; } const x = B.CLES[c]; return x ? { cle: c, nom: x.nom, k: c } : null; };
    const prend = f => f && (f.k ? { f, de: deBanque(f.k), fx: {} } : f.tr.de && B.CLES[f.tr.de.k] ? { f, de: copie(f.tr.de), fx: effetsDe(f.tr) } : { f, tr: copie(f.tr), d: {}, fx: effetsDe(f.tr) });
    function courante(taille) {        // la forme en main, prête à découper
      const m = main; let t;
      if (m.de) { t = trace(m.de, taille); t.de = copie(m.de); } else { t = tourneForme(copie(m.tr), m.d); if (taille) dansLeCadre(t, taille, m.d.e === 0); }
      return Object.assign(t, copie(m.fx));
    }

    /* ---------- la liste ---------- */
    const FAMS = () => [["recentes", "Récentes"], ["favorites", "Favorites"], ["miennes", "Mes formes"], null, ["toutes", "Toutes"]].concat(B.FAMILLES);
    function contenu() {
      if (mots) { const m = B.nu(mots).split(" ").filter(Boolean); return miennes.filter(f => m.every(x => B.nu(f.nom).includes(x))).map(f => deCle("m:" + f.id)).concat(B.cherche(mots).map(x => deCle(x.k))); }
      const fam = B.FAMILLES.find(x => x[0] === gouts.fam); if (fam) return fam[2].map(x => deCle(x.k));
      return (gouts.fam === "recentes" ? gouts.rec : gouts.fam === "favorites" ? gouts.fav : gouts.fam === "miennes" ? miennes.map(f => "m:" + f.id) : [].concat(...B.FAMILLES.map(x => x[2].map(y => y.k)))).map(deCle).filter(Boolean);
    }
    const mini = f => f.id ? dessin(f.tr) : vues[f.k] || (vues[f.k] = dessin(B.forme(f.k)));
    const tuile = (f, n) => `<button class="sy-t fo-t" role="option" data-n="${n}" draggable="true" title="${esc(f.nom)}" aria-selected="${!!main && main.f.cle === f.cle}">${mini(f)}<span>${esc(f.nom)}</span></button>`;
    function peintFamilles() {
      const n = id => id === "miennes" ? miennes.length : id === "toutes" ? Object.keys(B.CLES).length : id === "recentes" || id === "favorites" ? "" : B.FAMILLES.find(x => x[0] === id)[2].length;
      q(".sy-fam").innerHTML = FAMS().map(x => x ? `<button data-fam="${x[0]}" class="${!mots && x[0] === gouts.fam ? "on" : ""}">${x[1]}${n(x[0]) ? `<i>${n(x[0])}</i>` : ""}</button>` : "<hr>").join("");
    }
    function peintListe(tient) {
      const haut = tient ? L.scrollTop : 0, a = gouts.fam === "miennes" && !mots; l = contenu();
      const rien = mots ? `Aucune forme pour « ${esc(mots)} ». Essayer un autre mot, ou la dessiner : « Mes formes », puis « Dessiner une forme… ».` : gouts.fam === "recentes" ? "Les formes posées ou données à un objet se retrouvent ici." : gouts.fam === "favorites" ? "L'étoile, à côté du nom d'une forme, la range ici." : a ? `Aucune forme à toi pour l'instant. ${DISQUE ? "Celles que tu gardes se retrouvent dans tous tes sites." : "Celles que tu gardes restent dans ce navigateur."}` : "";
      const titres = gouts.fam === "toutes" && !mots; let fam = "";
      L.innerHTML = (a ? `<div class="fo-miennes"><button data-fo="neuve" class="fort">Dessiner une forme…</button><button data-fo="prendre">Garder celle de l'objet choisi</button><button data-fo="svg">Ouvrir un dessin SVG…</button></div>` : "")
        + (l.length ? l.map((f, n) => { const x = titres && B.CLES[f.k].fam !== fam ? (fam = B.CLES[f.k].fam, `<h4 class="fo-titre">${esc(B.FAMILLES.find(y => y[0] === fam)[1])}</h4>`) : ""; return x + tuile(f, n); }).join("") : `<div class="sy-rien">${rien}</div>`);
      L.scrollTop = haut; peintPied();
    }
    function peintPied() { pied.innerHTML = [l.length ? `${l.length} forme${l.length > 1 ? "s" : ""}` : "", pour === "objet" ? "Double-clic : la donner à l'objet choisi · Glisser vers la page : en poser une neuve" : pour === "dessin" ? "Double-clic : l'ajouter au dessin" : "Double-clic, ou glisser vers la page, pour poser"].filter(Boolean).join(" · ") + (ote ? ` · « ${esc(ote.f.nom)} » est supprimée. <button data-fo="rend">Annuler</button>` : ""); }

    /* ---------- la fiche ---------- */
    const curseur = (nom, k, a, b, pas, v, d) => `<label class="fo-r"><span>${esc(nom)}</span><input type="range" data-r="${k}" min="${a}" max="${b}" step="${pas}" value="${v}" data-d="${d}"><input type="number" data-r="${k}" min="${a}" max="${b}" step="${pas}" value="${v}" data-d="${d}" aria-label="${esc(nom)}"></label>`;
    function reglagesFiche() {
      const m = main, F_ = m.de && B.CLES[m.de.k], v = m.de ? m.de.v : null, t = m.de ? trace(m.de) : m.tr;
      const r = (F_ ? F_.reg : []).map(x => x[2] === "graine" ? "" : x[2] === "coche" ? `<label class="fo-c"><input type="checkbox" data-r="${x[0]}"${v[x[0]] ? " checked" : ""}> ${esc(x[1])}</label>` : curseur(x[1], x[0], x[2], x[3], x[5] || 1, v[x[0]] == null ? x[4] : v[x[0]], F_.v[x[0]])).join("");
      const angles = !(F_ && aSonArrondi(F_)) && morceauxForme(t).some(P => P.some(p => !estCourbe(p)));      // un rond n'a pas d'angle à arrondir
      return r + (angles ? curseur("Arrondi", "arr", 0, 100, 1, m.de ? v.arr || 0 : +t.r || 0, F_ ? F_.arr : +m.f.tr.r || 0) : "")
        + `<div class="fo-l">${F_ && F_.reg.some(x => x[2] === "graine") ? `<button data-fo="tirage" title="Un autre tirage au hasard">Au hasard</button>` : ""}<button data-fo="mh" title="Retourner de gauche à droite" aria-label="Retourner de gauche à droite">⇋</button><button data-fo="mv" title="Retourner de haut en bas" aria-label="Retourner de haut en bas">⇵</button><button data-fo="qt" title="Tourner d'un quart de tour" aria-label="Tourner d'un quart de tour">↻</button><button data-fo="depart" title="Ses réglages de départ">Remettre</button></div>`;
    }
    const porteCelle = s => { const g = geoDe(s) || {}, d = g.forme === "perso" && g.tr && g.tr.de; return !!(d && main.de && d.k === main.de.k); };      // l'objet s a déjà cette forme de la banque : les curseurs agissent sur lui
    const enDirect = () => (pour === "objet" || (!!posee && sel === posee && sels.length < 2)) && cibles().l.some(porteCelle);
    function blocQui() {
      if (pour === "dessin" && !dessinOuvert()) pour = "page";
      const { l: c, non } = cibles(), m = main, onglets = `<div class="sy-segs" role="tablist">${[["page", "Nouvel objet"], ["objet", "Objet choisi"]].concat(dessinOuvert() ? [["dessin", "Dessin"]] : []).map(x => `<button role="tab" data-pour="${x[0]}" class="${pour === x[0] ? "on" : ""}" aria-selected="${pour === x[0]}">${x[1]}</button>`).join("")}</div>`;
      if (pour === "dessin") return onglets + `<div class="sy-actes"><button class="fort" data-fo="ajoute">L'ajouter au dessin</button></div><p class="sy-petit">Un morceau de plus, dans la fenêtre « Dessiner une forme ».</p>`;
      if (pour === "page") return onglets + `<div class="sy-actes"><button class="fort" data-fo="pose">Poser sur la page</button><button data-fo="boite" title="Une boîte conteneur qui a cette forme : ce qu'on y glisse bouge avec elle">Poser en boîte conteneur</button></div>` + (enDirect() ? `<p class="sy-petit">Posée. Les réglages agissent sur elle tant qu'elle est choisie.</p>` : "");
      if (!c.length) return onglets + `<p class="sy-petit">${non}</p>`;
      const e = (m.de || m.d).e === 0, deja = c.every(porteCelle);
      return onglets + `<p class="sy-petit">${c.length > 1 ? `${c.length} objets choisis` : esc(nomDe(trouve(c[0])))}</p><div class="sy-actes"><button class="fort" data-fo="donne">${deja ? "Lui redonner cette forme" : c.length > 1 ? "Leur donner cette forme" : "Lui donner cette forme"}</button></div>`
        + `<label class="fo-c"><input type="radio" name="fo-e" data-e="1"${e ? "" : " checked"}> Étirée pour remplir l'objet</label><label class="fo-c"><input type="radio" name="fo-e" data-e="0"${e ? " checked" : ""}> Entière, avec ses proportions</label>` + (deja ? `<p class="sy-petit">C'est sa forme : les réglages agissent sur ${c.length > 1 ? "eux" : "lui"}.</p>` : "");
    }
    function peintFiche() {
      W.classList.toggle("avec-fiche", !!main);
      if (!main) { F.innerHTML = `<p class="sy-petit">Un clic sur une forme montre ici ses réglages, et de quoi la poser ou la donner à l'objet choisi.</p>`; return; }
      const f = main.f, fav = gouts.fav.includes(f.cle);
      F.innerHTML = `<div class="fo-vue"></div><div class="fo-nom">${f.id ? `<input type="text" data-nom value="${esc(f.nom)}" maxlength="60" aria-label="Nom de la forme">` : `<h4>${esc(f.nom)}</h4>`}<button data-fo="favorite" aria-pressed="${fav}" title="${fav ? "Retirer des favorites" : "Garder dans les favorites"}">${fav ? "★" : "☆"}</button></div>`
        + `<div class="fo-qui">${blocQui()}</div><div class="fo-reg">${reglagesFiche()}</div>`
        + `<div class="sy-actes fo-plus"><button data-fo="points">Modifier ses points…</button><button data-fo="garde">${f.id ? "En garder une copie" : "Garder dans mes formes"}</button>${f.id ? `<button data-fo="retouche" title="Les réglages d'ici remplacent ceux de cette forme">Garder ces réglages</button>` : ""}<button data-fo="fichier">Enregistrer en SVG…</button>${f.id ? `<button data-fo="supprime">Supprimer</button>` : ""}</div>`;
      vue = signe(); peintVue();
    }
    function peintVue() {              // l'aperçu : la forme seule, ou dans le cadre de l'objet choisi, avec son image
      const V = q(".fo-vue"), c = pour === "objet" ? cibles().l : [], e = c.length === 1 ? trouve(c[0]) : null, [w, h] = e ? tailleForme(e) : [0, 0]; if (!V) return;
      let t; try { t = courante(e && w > 1 && h > 1 ? [w, h] : null); } catch (x) { V.textContent = ""; return; }
      const k = Math.min((V.clientWidth - 24 || 210) / t.l, (V.clientHeight - 24 || 146) / t.h), a = Math.max(1, t.l * k), b = Math.max(1, t.h * k), img = e && mediaDe(e), u = img && img.tagName === "IMG" ? img.currentSrc || img.src : "";
      V.innerHTML = `<svg width="${centieme(a)}" height="${centieme(b)}" viewBox="0 0 ${centieme(a)} ${centieme(b)}">${e ? `<rect class="fo-cadre" x=".5" y=".5" width="${centieme(a - 1)}" height="${centieme(b - 1)}"/>` : ""}${u ? `<clipPath id="fo-clip"><path clip-rule="evenodd" d="${chemin(t, a, b)}"/></clipPath><image width="${centieme(a)}" height="${centieme(b)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#fo-clip)"/>` : `<path fill-rule="evenodd" d="${chemin(t, a, b)}"/>`}</svg>`;
      if (u) V.querySelector("image").setAttribute("href", u);
    }
    const signe = () => JSON.stringify([pour, cibles(), sel && (geoDe(sel) || {}).tr && [geoDe(sel).tr.de, geoDe(sel).tr.l, geoDe(sel).tr.h], appareil]);
    function suitChoix() {             // la page a changé : un autre objet choisi, sa taille, une annulation
      if (!main || fini) return; const s = signe(); if (s === vue) return; vue = s;
      const c = enDirect() && cibles().l.find(porteCelle); if (c) { main.de = copie(geoDe(c).tr.de); main.fx = {}; q(".fo-reg").innerHTML = reglagesFiche(); }
      const b = q(".fo-qui"); if (b) b.innerHTML = blocQui(); peintVue();
    }
    function choisitTuile(f, b) {
      main = prend(f); L.querySelectorAll('[aria-selected="true"]').forEach(x => x.setAttribute("aria-selected", "false")); if (b) { b.setAttribute("aria-selected", "true"); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
      if (pour === "objet" && main.de) { const c = cibles().l.find(porteCelle); if (c) { main.de = copie(geoDe(c).tr.de); main.fx = {}; } }      // l'objet choisi la porte déjà : on repart de ses réglages à lui
      peintFiche();
    }
    const recente = f => { gouts.rec = [f.cle].concat(gouts.rec.filter(x => x !== f.cle)).slice(0, 40); noteGouts(); };

    /* ---------- poser, donner ---------- */
    function pose(ou, boite) {
      if (!main) return false; const s = poseSurPage(courante(), main.f.nom, ou, boite); if (!s) return false;
      posee = s; if (main.de) { main.de = copie((geoDe(s) || {}).tr.de); main.fx = {}; } vue = ""; suitChoix(); recente(main.f); return true;
    }
    function applique(fin) {           // la forme en main va à l'objet choisi (ou aux objets) ; fin : le geste est fini, il se range
      const c = cibles(); if (!c.l.length) { if (fin) dit(c.non); return false; }
      donneA(c.l, courante, fin); return true;
    }
    const donne = () => { if (main && applique(true)) { recente(main.f); vue = ""; suitChoix(); dit(`« ${main.f.nom} » : c'est sa forme`); return true; } return false; };
    let encours = 0;
    function change(fin) {             // un réglage vient de changer : l'aperçu suit, et l'objet s'il porte cette forme
      peintVue(); if (!enDirect()) return;
      const D = Dd.defaultView || window; if (fin) { if (encours) D.cancelAnimationFrame(encours); encours = 0; applique(true); vue = signe(); } else if (!encours) encours = D.requestAnimationFrame(() => { encours = 0; if (!fini) applique(); });
    }
    function regle(k, v) { const m = main; if (m.de) m.de.v[k] = v; else if (k === "arr") { if (v) m.tr.r = v; else delete m.tr.r; m.tr.p = m.tr.p.map(sansArrondi); if (m.tr.m) m.tr.m = m.tr.m.map(P => P.map(sansArrondi)); } }
    const sansArrondi = p => estCourbe(p) ? p : p.slice(0, 2), coup = fn => { const d = main.de || main.d; fn(d); change(true); };

    /* ---------- les commandes ---------- */
    const dessinOuvert = () => typeof FormesEdit !== "undefined" && FormesEdit.ici();      // la fenêtre où l'on dessine une forme (formes-edit.js)
    const auDessin = () => { const d = dessinOuvert(); if (!d || !main) return false; d.ajoute(courante(), main.f.nom); recente(main.f); return true; };
    const principal = () => pour === "objet" ? donne() : pour === "dessin" && dessinOuvert() ? auDessin() : pose();
    const FAITS = {
      pose: () => pose(), boite: () => pose(null, true), donne, ajoute: auDessin,
      tirage: () => coup(d => { const g = B.CLES[d.k].reg.find(x => x[2] === "graine"); d.v[g[0]] = 1 + Math.floor(Math.random() * 9999); }),
      mh: () => coup(d => { const t = (d.qt || 0) % 2 ? "mv" : "mh"; if (d[t]) delete d[t]; else d[t] = 1; }), mv: () => coup(d => { const t = (d.qt || 0) % 2 ? "mh" : "mv"; if (d[t]) delete d[t]; else d[t] = 1; }),      // une forme couchée d'un quart de tour : ses côtés ont changé de nom
      qt: () => coup(d => { d.qt = ((d.qt || 0) + 1) % 4; if (!d.qt) delete d.qt; }),
      depart: () => { const e = (main.de || main.d).e; main = prend(deCle(main.f.cle) || main.f); if (e === 0) (main.de || main.d).e = 0; q(".fo-reg").innerHTML = reglagesFiche(); change(true); },
      favorite: b => { const c = main.f.cle, i = gouts.fav.indexOf(c); if (i < 0) gouts.fav.unshift(c); else gouts.fav.splice(i, 1); noteGouts(); b.textContent = i < 0 ? "★" : "☆"; b.setAttribute("aria-pressed", String(i < 0)); if (!mots && gouts.fam === "favorites") peintListe(true); },
      garde: async () => { const f = await garde(courante(), main.f.nom + (main.f.id ? " (copie)" : "")); montreMienne(f); dit(`« ${f.nom} » est dans « Mes formes »`); },
      retouche: async () => { const f = await garde(courante(), main.f.nom, main.f.id); montreMienne(f); dit(`« ${f.nom} » garde ces réglages`); },
      fichier: () => telecharge(courante(), main.f.nom),
      supprime: async () => { const c = main.f.id; await changeMiennes(x => { const i = x.findIndex(f => f.id === c); if (i >= 0) ote = { i, f: x.splice(i, 1)[0] }; }); gouts.fav = gouts.fav.filter(x => x !== "m:" + c); gouts.rec = gouts.rec.filter(x => x !== "m:" + c); noteGouts(); main = null; peintListe(true); peintFiche(); },
      rend: async () => { const o = ote; ote = null; if (!o) return; await changeMiennes(x => x.splice(Math.min(o.i, x.length), 0, o.f)); montreMienne(o.f); },
      points: () => { const { l: c } = cibles(); if (pour === "objet" && c.some(porteCelle)) FormesEdit.ouvre({ objet: true }); else FormesEdit.ouvre({ tr: courante(), nom: main.f.nom, id: main.f.id }); },
      neuve: () => FormesEdit.ouvre({ neuve: true }),
      prendre: async () => { const { l: c, non } = cibles(); if (!c.length) { dit(non); return; } const f = await garde(formeDepart(c[0]), nomDe(trouve(c[0])).slice(0, 60)); montreMienne(f); dit(`« ${f.nom} » est dans « Mes formes »`); },
      svg: () => fichier.click(),
    };
    function montreMienne(f) { gouts.fam = "miennes"; noteGouts(); mots = saisie.value = ""; peintFamilles(); peintListe(); const n = l.findIndex(x => x.id === f.id); if (n >= 0) choisitTuile(l[n], L.querySelector(`[data-n="${n}"]`)); }
    function cherche(t) { t = t.trim(); if (t === mots) return; mots = t; peintFamilles(); peintListe(); }

    /* ---------- les gestes ---------- */
    saisie.addEventListener("input", () => { clearTimeout(attente); attente = setTimeout(() => cherche(saisie.value), saisie.value.trim() ? 120 : 0); });
    fichier.addEventListener("change", async () => { const x = fichier.files[0]; fichier.value = ""; if (!x) return; try { const f = await garde(duSvg(await x.text()), x.name.replace(/\.svg$/i, "")); montreMienne(f); dit(`« ${f.nom} » est dans « Mes formes »`); } catch (e) { dit("Pas ouvert : " + e.message); } });
    W.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b) return; const s = b.dataset;
      if (s.n != null) choisitTuile(l[+s.n], b);
      else if (s.fam) { gouts.fam = s.fam; noteGouts(); clearTimeout(attente); mots = saisie.value = ""; ote = null; peintFamilles(); peintListe(); }
      else if (s.pour) { pour = s.pour; if (pour === "objet" && main && main.de) { const c = cibles().l.find(porteCelle); if (c) { main.de = copie(geoDe(c).tr.de); } } peintFiche(); peintPied(); }
      else if (s.fo) FAITS[s.fo](b);
    });
    const valeur = i => { const a = +i.min, b = +i.max; let v = parseFloat(i.value); if (!isFinite(v)) v = +i.dataset.d; return Math.max(a, Math.min(b, v)); };
    W.addEventListener("input", ev => {
      const i = ev.target, k = i.dataset.r; if (k == null || !main) return;
      if (i.type === "checkbox") { regle(k, i.checked ? 1 : 0); change(true); return; }
      const v = valeur(i); W.querySelectorAll(`.fo-reg [data-r="${k}"]`).forEach(x => { if (x !== i) x.value = v; }); regle(k, v); change();
    });
    W.addEventListener("change", ev => {
      const i = ev.target; if (!main) return;
      if (i.dataset.e != null) { const d = main.de || main.d; if (i.dataset.e === "0") d.e = 0; else delete d.e; change(true); }
      else if (i.dataset.nom != null) { const n = i.value.trim() || "Ma forme", id = main.f.id; main.f.nom = n; changeMiennes(x => { const f = x.find(y => y.id === id); if (f) f.nom = n; }); }
      else if (i.dataset.r != null && i.type !== "checkbox") { if (i.type === "number") i.value = valeur(i); change(true); }
    });
    W.addEventListener("dblclick", ev => {
      const t = ev.target.closest("[data-n]"), r = ev.target.closest(".fo-r"); if (t) { principal(); return; }
      if (r && !(ev.target.type === "number" && ev.target.value === "")) { const i = r.querySelector('[type="range"]'), v = +i.dataset.d; r.querySelectorAll("input").forEach(x => { x.value = v; }); regle(i.dataset.r, v); change(true); }      // retour à la valeur de départ, comme dans le volet
    });
    W.addEventListener("keydown", ev => {
      if (ev.target === saisie) { if (ev.key === "Enter" || ev.key === "ArrowDown") { ev.preventDefault(); clearTimeout(attente); cherche(saisie.value); const b = L.querySelector("[data-n]"); if (b) choisitTuile(l[0], b); } return; }
      const b = ev.target.closest(".fo-t"); if (!b && ev.target !== L) return;
      if (ev.key === "Enter") { ev.preventDefault(); principal(); return; }
      const t = [...L.querySelectorAll("[data-n]")], i = t.indexOf(b), n = t.length ? Math.max(1, t.filter(x => x.offsetTop === t[0].offsetTop).length) : 1, v = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n }[ev.key]; if (!v) return;
      ev.preventDefault(); const k = t[Math.max(0, Math.min(t.length - 1, i < 0 ? 0 : i + v))]; if (k) choisitTuile(l[+k.dataset.n], k);
    });
    L.addEventListener("dragstart", ev => { const b = ev.target.closest("[data-n]"); if (!b) return; const f = l[+b.dataset.n]; if (!main || main.f.cle !== f.cle) choisitTuile(f, b); porte = ou => pose(ou); ev.dataTransfer.effectAllowed = "copy"; try { ev.dataTransfer.setData("text/plain", f.nom); } catch (e) {} });
    L.addEventListener("dragend", () => setTimeout(() => { porte = null; }, 300));      // le lâcher sur la page arrive d'abord
    const taille = new (Dd.defaultView || window).ResizeObserver(() => W.classList.toggle("etroit", W.clientWidth < 690)); taille.observe(W);      // le guetteur de sa propre fenêtre
    R.addEventListener("atelier-ferme", () => { fini = true; taille.disconnect(); clearTimeout(attente); ici = null; });
    if (!FAMS().some(x => x && x[0] === gouts.fam)) gouts.fam = "simples";
    const pret = lisMiennes(true).then(() => { if (!fini) { peintFamilles(); peintListe(); peintFiche(); } });
    setTimeout(() => { if (!fini) saisie.focus({ preventScroll: true }); }, 0);
    return {
      R, pret, suit: suitChoix, choisie: () => main, miennesChangent: () => { if (fini) return; peintFamilles(); if (gouts.fam === "miennes" || mots) peintListe(true); },
      vise(o) {
        if (o.pour) pour = o.pour; if (o.q != null) { saisie.value = o.q; mots = null; cherche(o.q); }
        const d = pour === "objet" ? cibles().l.map(s => { const g = geoDe(s) || {}; return g.forme === "perso" && g.tr && g.tr.de && B.CLES[g.tr.de.k]; }).find(Boolean) : null, fam = o.fam || (d && o.q == null ? d.fam : "");
        if (fam) { gouts.fam = fam; noteGouts(); mots = saisie.value = ""; peintFamilles(); peintListe(); }
        if (d && o.q == null) { const n = l.findIndex(x => x.k === d.k); if (n >= 0) { choisitTuile(l[n], L.querySelector(`[data-n="${n}"]`)); peintPied(); return; } }      // l'objet choisi porte une forme de la banque : la voilà, avec ses réglages
        peintFiche(); peintPied();
      },
    };
  }

  /* ---------- dans le volet de droite ---------- */
  const deLaBanque = tr => tr && tr.de && Object.prototype.hasOwnProperty.call(B.CLES, tr.de.k) ? B.CLES[tr.de.k] : null;
  function reglages(tr) {              // les réglages d'une forme de la banque que porte l'objet choisi (reglagesTrace, decouper.js) ; "" quand elle est à la main
    const f = deLaBanque(tr); if (!f) return "";
    return `<p class="petit">« ${esc(f.nom)} », de la banque de formes. Tirer un de ses points à la main en fait une forme libre, sans ces réglages.</p>`
      + f.reg.map(([k, nom, a, b, c, pas]) => a === "graine" ? "" : a === "coche" ? coche("g.tr.de.v." + k, esc(nom), !!f.v[k]) : num(esc(nom), "g.tr.de.v." + k, { min: a, max: b, pas: pas || 1, ph: f.v[k] })).join("")
      + `<div class="outils">${f.reg.some(x => x[2] === "graine") ? bouton("formeTirage", "Au hasard") : ""}${bouton("formeMh", "⇋", ' title="Retourner de gauche à droite" aria-label="Retourner de gauche à droite"')}${bouton("formeMv", "⇵", ' title="Retourner de haut en bas" aria-label="Retourner de haut en bas"')}${bouton("formeQt", "↻", ' title="Tourner d\'un quart de tour" aria-label="Tourner d\'un quart de tour"')}</div>`;
  }
  const surDe = fn => { (sels.length ? sels : [sel]).forEach(s => { const g = geoDe(s) || {}, f = g.forme === "perso" && deLaBanque(g.tr); if (f) fn(s, g.tr.de, f); }); rendu(); valide(); peint(); };
  const retourne = (a, b) => () => surDe((s, d) => { const k = (d.qt || 0) % 2 ? b : a; regleTrace(s, "de." + k, d[k] ? undefined : 1); });
  const FAITS = {
    formesBanque: () => ouvre({ pour: "objet" }), formesPoints: () => FormesEdit.ouvre({ objet: true }),
    formeTirage: () => surDe((s, d, f) => { const g = f.reg.find(x => x[2] === "graine"); if (g) regleTrace(s, "de.v." + g[0], 1 + Math.floor(Math.random() * 9999)); }),
    formeMh: retourne("mh", "mv"), formeMv: retourne("mv", "mh"), formeQt: () => surDe((s, d) => regleTrace(s, "de.qt", ((d.qt || 0) + 1) % 4 || undefined)),
  };
  MINIS_ELEMENTS.formes = `<span class="fo-mini">${["bancal", "etoile", "dechire", "bulle", "roue12", "tache"].map(k => dessin(B.forme(k))).join("")}</span>`;      // sa tuile, en tête de la famille « Formes » du volet « Ajouter »
  if (window.atelierCommande) { atelierCommande({ menu: "Insertion", apres: "symboles", titre: "Forme de la banque…", nom: "formes" }, () => ouvre({ pour: "page" })); atelierCommande({ menu: "Insertion", apres: "formes", titre: "Dessiner une forme…", nom: "formes-edit" }, () => FormesEdit.ouvre({ libre: true })); }      // dans les menus de l'appli Mac (mac.js)
  return { ouvre, trace, refait, ajuste, garde, telecharge, duSvg, dessin, chemin, propre, petite, empeche, cibles, poseSurPage, donneA, dansLeCadre, reglages, deLaBanque, aSonArrondi, effetsDe, FAITS, suit: () => { if (ici) ici.suit(); }, lisMiennes, miennes: () => miennes, ici: () => ici };
})();
