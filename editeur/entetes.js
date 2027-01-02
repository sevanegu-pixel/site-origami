/* Origami Atelier : l'en-tête et le pied de page, page par page. Ceux du site sont les mêmes sur toutes les pages : ceux du gabarit de la version (ses
   <header>, <footer> et son logo fixe, autour du contenu) et les sections ajoutées ici « communes à toutes les pages ». Chaque page choisit, pour
   son haut et pour son bas :
   - « Celui du site » : rien n'est noté, elle le suit ;
   - « Le sien » : une section à elle (« place » sans « partout »), qui part de la copie de celle du site. Un en-tête du gabarit ne se copie pas : il est
     réglé à part (« apart » dans son réglage). Ce qu'on change dedans ne touche pas les autres pages (itemDe, editeur.js), et l'inverse (garde) ;
   - « Aucun » : ceux du site y sont cachés (« cache », portee.js) ; les siens aussi, gardés de côté.
   Le choix se fait dans « Toute la page », sur l'en-tête choisi, dans la fiche ⚙ d'une page, dans la fenêtre « Pages » (une petite page y montre ce que
   chacune a) et dans la fenêtre « En-têtes et pieds de page », qui les montre toutes. Tout y passe par regle(). */
"use strict";
const Entetes = (() => {
  const BOUTS = ["haut", "bas"], NOM = { haut: "En-tête", bas: "Pied de page" }, PEU = { haut: "en-tête", bas: "pied de page" }, LE = { haut: "l'en-tête", bas: "le pied de page" }, AU = { haut: "à l'en-tête", bas: "au pied de page" };
  const CHOIX = [["site", "Celui du site", "Le même que sur les autres pages : on le change une fois, il change partout"], ["propre", "Le sien", "Un à elle, qui part de celui du site : ce qu'on y change ne touche pas les autres pages"], ["aucun", "Aucun", "Cette page s'affiche sans"]];
  const enPhrase = l => l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l[l.length - 1] : l[0] || "";

  /* ---------- ceux du site ---------- */
  const lues = {}, demandees = {};    // par version : ce que son gabarit met autour du contenu de ses pages, [{ s (son repère), nom, bout }]
  const repere = (d, e) => { const t = e.tagName.toLowerCase(), c = e.classList[0] && `${t}.${CSS.escape(e.classList[0])}`; return e.id ? "#" + CSS.escape(e.id) : c && d.querySelectorAll(c).length === 1 ? c : `body>${t}:nth-of-type(${[...d.body.children].filter(x => x.tagName === e.tagName).indexOf(e) + 1})`; };      // comme selecteur (editeur.js), dans une page qui n'est pas ouverte
  const lis = (d, rep) => [...d.body.children].filter(e => (/^(HEADER|FOOTER)$/.test(e.tagName) || e.matches("a.pin-logo")) && !e.hasAttribute("data-mep-c")).map(e => ({ s: rep(e), nom: e.tagName === "A" ? "Logo" : e.tagName === "FOOTER" ? NOM.bas : NOM.haut, bout: e.tagName === "FOOTER" ? "bas" : "haut" }));
  const nue = f => coquePage(f) === "_vierge.html" && !!versionOuverte().gabarit;      // une page vierge, dans une version dont le gabarit a un en-tête : elle ne l'a pas
  const nueOuverte = () => !!versionOuverte().gabarit && /\/_vierge\.html$/.test(doc.location.pathname);      // celle qui s'affiche en est une (sa fiche a pu changer, et l'écran pas encore)
  function duGabarit() {
    if (doc && doc.body && !nueOuverte()) return lues[version] = lis(doc, selecteur);
    if (!lues[version]) demande_();
    return lues[version] || [];
  }
  async function demande_() {         // une page vierge est ouverte : ce que les autres ont se lit dans la page de départ de la version
    const v = version; if (demandees[v]) return; demandees[v] = 1;
    let t = ""; try { const r = await fetch(`../${v}/_gabarit.html`); if (r.ok) t = await r.text(); } catch (e) {}
    if (!t || lues[v]) return;
    const d = new DOMParser().parseFromString(t, "text/html"); lues[v] = lis(d, e => repere(d, e));
    if (v === version) { peintPages(); if (sel === "body") peint(); }
  }
  const commun = s => (P.com || {})[s] || ((P.el[s] || {}).partout ? P.el[s] : null);      // le réglage de toutes les pages
  function masqueTout(z, oui) {       // celui du site, caché ou montré sur toutes les pages qui le suivent
    let it = commun(z.s);
    if (!it) { const v = { d: {}, m: {}, c: {} }; if (P.el[z.s]) it = (P.com = P.com || {})[z.s] = v; else { if (trouve(z.s)) it = itemDe(z.s, true); else it = P.el[z.s] = Object.assign(v, { nom: z.nom }); it.partout = true; } }
    porteeMasque(it, oui);
  }
  function zones(b) {                 // ceux du site, en haut ou en bas : [{ s, nom, gab (il vient du gabarit) }]
    const nomme = (s, n) => (commun(s) || {}).alias || n;
    return duGabarit().filter(z => z.bout === b).map(z => ({ s: z.s, nom: nomme(z.s, z.nom), gab: 1 }))
      .concat((P.sec || []).filter(x => x.partout && !x.fen && (x.place === "haut" ? "haut" : "bas") === b).map(x => ({ s: cleSection(x), nom: nomme(cleSection(x), NOM[b]) })));
  }
  const laZone = z => z.nom === "Logo" ? "le logo" : z.nom === NOM.haut ? LE.haut : z.nom === NOM.bas ? LE.bas : `« ${z.nom} »`;

  /* ---------- ce qu'une page en fait ---------- */
  const entree = f => store.pages[`${version}/${f}`] || {};
  const propre = (f, s) => { if (f !== page) return (entree(f).el || {})[s] || null; const it = P.el[s]; return it && !it.partout ? it : null; };      // le réglage que cette page a à elle
  const siennes = (f, b) => (f === page ? P.sec.filter(x => !x.partout) : entree(f).sec || []).filter(x => !x.fen && x.place === b).map(cleSection);
  const enFait = (f, s) => propre(f, s) || commun(s);
  function etat(f, b) {               // { v : « site », « propre », « aucun », ou « mixte » (une partie seulement, ou les deux à la fois) ; Z : ceux du site ; manque : ceux qu'elle ne montre pas ; cote : elle en a un à elle, caché ; regle : elle règle un peu celui du site, pour elle seule (« Vaut pour : Cette page ») }
    const Z = zones(b), nu = nue(f), vus = Z.filter(z => !porteeMasquee(commun(z.s))), du = vus.length ? vus : Z, S = siennes(f, b);
    const la = Z.filter(z => !(nu && z.gab) && !porteeMasquee(enFait(f, z.s))), aElle = la.filter(z => (propre(f, z.s) || {}).apart), duSite = la.filter(z => !aElle.includes(z)), sesVues = S.filter(s => !porteeMasquee(enFait(f, s)));
    const n = aElle.length + sesVues.length, manque = du.filter(z => !la.includes(z));
    const ecrans = [["d", "sur ordinateur"], ["t", "sur tablette"], ["m", "sur téléphone"]].filter(([q]) => la.length + sesVues.length && la.map(z => z.s).concat(sesVues).every(s => ((enFait(f, s) || {})[q] || {}).hide)).map(x => x[1]);
    const regle = duSite.some(z => { const p = propre(f, z.s); return !!p && !p.cache && porteeVue(p) !== porteeVue(commun(z.s)); });
    return { v: !duSite.length && !n ? "aucun" : !duSite.length ? "propre" : n || manque.length ? "mixte" : "site", Z, manque, n, ecrans, cote: S.length > sesVues.length, regle, vues: sesVues.concat(aElle.map(z => z.s), duSite.map(z => z.s)) };
  }
  const mot = E => (E.v === "aucun" ? "aucun" : E.v === "propre" ? "le sien" : "celui du site" + (E.n ? " et le sien" : "") + (E.manque.length ? ", sans " + enPhrase(E.manque.map(laZone)) : "") + (E.regle ? ", un peu réglé pour elle" : "")) + (E.ecrans.length ? `, caché ${enPhrase(E.ecrans)}` : "");
  function resume(b) {                // une phrase : où celui du site est épinglé, et les pages qui font autrement (leurs noms se cliquent)
    const l = pagesVersion().map(f => ({ f, E: etat(f, b) })), Z = zones(b), noms = v => l.filter(x => x.E.v === v).map(x => x.f), site = noms("site"), sans = noms("aucun"), leurs = noms("propre");
    const aussi = l.filter(x => x.E.v === "mixte").map(x => `${porteeLiens([x.f])} (${esc(mot(x.E))})`), ont = leurs.length ? `${porteeLiens(leurs)} (${leurs.length > 1 ? "le leur" : "le sien"})` : "", dit_ = (...x) => enPhrase(x.filter(Boolean));
    if (!Z.length) return leurs.length ? `Le site n'en a pas de commun à toutes les pages. Seulement sur ${porteeLiens(leurs)}.` : "Aucune page n'en a.";
    if (Z.every(z => porteeMasquee(commun(z.s)))) { const x = dit_(site.length && porteeLiens(site), ont, ...aussi); return "Caché sur toutes les pages" + (x ? `, sauf ${x}.` : "."); }
    if (site.length === l.length) return "Épinglé sur toutes les pages.";
    const x = dit_(sans.length && `${porteeLiens(sans)} (aucun)`, ont, ...aussi);
    return site.length * 2 >= l.length ? `Épinglé sur toutes les pages, sauf ${x}.` : site.length ? `Épinglé sur ${porteeLiens(site)} seulement. Ailleurs : ${x}.` : `Épinglé sur aucune page : ${x}.`;
  }
  const vue = f => { const [h, b] = BOUTS.map(x => etat(f, x).v); return `<i class="bt-vue" aria-hidden="true"><u class="${h}"></u><u class="${b}"></u></i>`; };      // une petite page, avec ses deux bandes

  /* ---------- en changer ---------- */
  const fiche = it => { const c = Object.assign({ d: {}, m: {}, c: {} }, copie(it)); ["partout", "cache", "apart", "px"].forEach(k => delete c[k]); return c; };
  const dedans = (s, z) => { const Z = trouve(z), e = Z && !Pareils.est(s) ? trouve(s) : null; return e ? Z !== e && Z.contains(e) : s.indexOf(z + ">") === 0 || s.indexOf(z + " ") === 0; };
  function cacheIci(el, z) {          // celui du site ne se montre plus dans cette page ; ce qu'elle y avait réglé reste noté
    const x = el[z.s]; if (x && !x.cache && (x.apart || porteeVue(x) !== porteeVue(commun(z.s)))) porteeMasque(x, true); else el[z.s] = porteeAucun((commun(z.s) || {}).nom || z.nom);      // sous le nom que porteeRange lui donnera : ouvrir la page n'y change rien
  }
  function suisIci(el, z, montre) {   // et il s'y montre de nouveau, comme ailleurs (montre : même si le site le cache partout)
    const x = el[z.s], c = commun(z.s);
    if (x && x.apart) { delete el[z.s]; Object.keys(el).forEach(s => { if (s !== "body" && dedans(s, z.s)) delete el[s]; }); }
    else if (x && (x.cache || porteeVue(x) === porteeVue(c))) delete el[z.s]; else if (x) porteeMasque(x, false);
    if (montre && !el[z.s] && porteeMasquee(c)) el[z.s] = porteeMasque(fiche(c), false);
  }
  function copieIci(e, z, b) {        // une section de toutes les pages et ce qu'elle contient, copiées dans l'entrée e d'une page : des objets à elle, qui portent d'autres noms
    const C = store.pages[clePartout()] || {}, x = (C.sec || []).find(y => cleSection(y) === z.s); if (!x) return;
    const aj = [], prend = h => (C.aj || []).forEach(a => { if (a.dans === h && !aj.includes(a)) { aj.push(a); prend(cleAjout(a)); } }); prend(z.s);
    const noms = new Map([[x.id, "s" + nouvelId()]].concat(aj.map(a => [a.id, nouvelId()]))), el = {};
    [z.s].concat(aj.map(cleAjout)).forEach(s => { const p = e.el[s], it = p && !p.cache ? p : (C.el || {})[s]; if (it) el[s] = it; });      // telle que cette page la montre
    const N = JSON.parse(JSON.stringify({ sec: Object.assign({}, x, { place: b }), aj, el }).replace(/[a-z][a-z0-9]{5,}/g, t => noms.get(t) || t));      // mot à mot : un nom ne se confond pas avec un plus long qui le contient
    Groupes.ensemble(() => Object.values(N.el).forEach(it => Groupes.suis(it))); porteeMasque(N.el[cleSection(N.sec)] = N.el[cleSection(N.sec)] || { d: {}, m: {}, c: {} }, false);
    e.sec = (e.sec || []).concat(N.sec); e.aj = (e.aj || []).concat(N.aj); Object.assign(e.el, N.el);
  }
  function pose(e, f, b, v) {         // le choix v, écrit dans l'entrée e de la page f. Rend « oui » si la page change de page de départ (elle est alors à rouvrir)
    const el = e.el, Z = zones(b), S = (e.sec || []).filter(x => !x.fen && x.place === b).map(cleSection), aElle = z => !!(el[z.s] || {}).apart, sienne = oui => S.forEach(s => porteeMasque(el[s] = el[s] || { d: {}, m: {}, c: {} }, !oui));
    const prend = nue(f) && Z.some(z => z.gab) && (v === "site" || (v === "propre" && !S.length));
    if (prend) { e.page = Object.assign({}, e.page, { cree: "gabarit" }); zones(b === "haut" ? "bas" : "haut").forEach(z => { if (z.gab) el[z.s] = porteeAucun(z.nom); }); }      // une page vierge prend l'en-tête de la version : elle en a maintenant tout le tour, et l'autre bout reste caché
    if (v === "aucun") { Z.forEach(z => { if (!(z.gab && nue(f))) cacheIci(el, z); }); sienne(false); }
    else if (v === "site") { const rien = Z.every(z => porteeMasquee(commun(z.s))); Z.forEach(z => suisIci(el, z, rien)); sienne(false); }
    else if (S.length || Z.some(aElle)) { Z.forEach(z => { if (aElle(z)) porteeMasque(el[z.s], false); else if (!(z.gab && nue(f))) cacheIci(el, z); }); sienne(true); }
    else {                            // elle n'en a pas encore : il part de celui du site
      const vus = Z.filter(z => !porteeMasquee(commun(z.s)));
      (vus.length ? vus : Z).forEach(z => { if (!z.gab) copieIci(e, z, b); else el[z.s] = Object.assign(porteeMasque(fiche(el[z.s] && !el[z.s].cache ? el[z.s] : commun(z.s)), false), { apart: 1 }); });
      Z.forEach(z => { if (!aElle(z)) cacheIci(el, z); });
    }
    return prend;
  }
  const geste = (nom, f, fn, retour) => Fil.geste(nom, fn, Object.assign(f && f !== page ? { page: f } : {}, retour ? { retour } : {}));      // une seule action, pour « Annuler »
  function change(fs, fn) {           // fn(entrée, page) change l'entrée de chacune de ces pages ; celle qui est ouverte suit aussitôt
    finTexte(); if (doc) range();
    let rouvre = false; const c = clePartout();
    fs.forEach(f => {
      const k = `${version}/${f}`, e = store.pages[k] || { el: {}, aj: [] }; e.el = e.el || {}; e.aj = e.aj || [];
      if (fn(e, f) && f === page) rouvre = true;
      const n = store.pages[k] = { el: e.el, aj: e.aj }; ["sec", "cop", "ord", "page"].forEach(z => { if (e[z] && (!Array.isArray(e[z]) || e[z].length)) n[z] = e[z]; });      // dans l'ordre où range() les écrit
      nettoie(k); if (store.pages[k]) n.out = sortie(k, n); marque(k);
    });
    if (store.pages[c]) { store.pages[c].out = sortie(c, store.pages[c]); marque(c); }      // l'entrée commune sait ce que chaque page règle à part
    if (rouvre) { listes(); ouvre(); return; }
    if (fs.includes(page)) {
      P = lisPage(); if (!doc) { dernier = JSON.stringify(P); return; }
      rendu(); valide(); suitChoisi();
    }
    peint(); peintPages();
  }
  function suitChoisi() {             // ce qui était choisi vient de disparaître : on revient aux réglages de la page, là où se fait ce choix
    const ss = sels.filter(s => { const e = s === "body" ? doc.body : trouve(s); return e && (s === "body" || e.getClientRects().length); });
    if (ss.length === sels.length) return;
    if (ss.length) { sels = ss; sel = ss[ss.length - 1]; } else if (sel) { rubVoulue = "bouts"; sel = "body"; sels = ["body"]; }
  }
  const libre = () => { if (jadis) dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour changer les pages."); return !jadis; };
  const QUOI = { site: "celui du site", propre: "le sien", aucun: "aucun" };
  function regle(f, b, v, muet) {     // le choix v (« site », « propre », « aucun ») pour le haut ou le bas de la page f
    if (!libre()) return false; const avant = etat(f, b); if (avant.v === v) return false;
    if (!avant.Z.length && (v === "site" || !siennes(f, b).length)) { if (v !== "aucun") neuf(f, b, v === "site"); return false; }      // le site n'en a pas : rien à suivre, ni à copier
    const ici = f === page;
    geste(`Choix ${b === "haut" ? "de l'en-tête" : "du pied de page"} de « ${nomPage(f)} »`, f, () => change([f], (e, g) => pose(e, g, b, v)));
    if (muet) return true;
    const P_ = ici ? "Cette page" : `« ${nomPage(f)} »`, perdu = v === "site" && avant.v !== "aucun" && avant.Z.some(z => z.gab) && avant.n;
    dit(v === "aucun" ? `${P_} s'affiche sans ${PEU[b]}. Les autres pages ne changent pas.`
      : v === "site" ? `${P_} a de nouveau ${LE[b]} du site${perdu ? ". Ce qu'elle y réglait à part est oublié" + (ici || typeof Fil !== "undefined" ? " : ⌘Z le fait revenir" : "") : avant.v === "propre" ? ". Le sien est gardé de côté" : ""}.`
      : avant.cote ? `${P_} retrouve son ${PEU[b]} à elle.` : `${P_} a maintenant son ${PEU[b]} à elle, qui part de celui du site. Ce qu'on y change ne touche pas les autres pages.`, 8000);
    return true;
  }
  function zone(s, oui) {             // une seule de ses parties (le logo, ou l'en-tête) sur la page ouverte
    const b = boutDe(s), z = b && zones(b).find(x => x.s === s); if (!z || !libre()) return;
    geste(`${oui ? "Montrer" : "Cacher"} ${laZone(z)} sur « ${nomPage(page)} »`, page, () => change([page], e => { if (oui) { if ((e.el[s] || {}).apart) porteeMasque(e.el[s], false); else suisIci(e.el, z, true); } else cacheIci(e.el, z); }));
  }
  function partout(b) {               // toutes les pages suivent de nouveau celui du site
    if (!libre()) return; const fs = pagesVersion().filter(f => etat(f, b).v !== "site"); if (!fs.length) return;
    const nues = fs.filter(nue), caches = zones(b).filter(z => porteeMasquee(commun(z.s)));
    geste(`${NOM[b]} du site sur toutes les pages`, null, () => { if (caches.length === zones(b).length) caches.forEach(z => masqueTout(z, false)); change([page].concat(fs.filter(f => f !== page)), (e, f) => pose(e, f, b, "site")); });
    dit(`${NOM[b]} du site épinglé sur toutes les pages${nues.length ? ", pages vierges comprises" : ""}.`, 7000);
  }

  /* ---------- rien à copier : un en-tête tout fait ---------- */
  let attendu = null;                 // { f, b, tous } : la page qu'on ouvre pour le poser dessus
  function neuf(f, b, tous) {
    if (f !== page || !doc) { attendu = { f, b, tous }; ouvrePage(f); return; }
    const F = SECTIONS_FAITES[b === "haut" ? "entete" : "pied"]; fixeTheme();
    poseSectionFaite(Object.assign(F.fait(), { partout: !!tous, place: b }), "fait");
    dit(`${NOM[b]} à composer ${tous ? "pour toutes les pages" : "pour cette page seulement"}. D'autres modèles : volet « Ajouter », « En-têtes et pieds de page ».`, 9000);
  }
  function arrive() {                 // la page demandée vient de s'afficher (brancheCadre, editeur.js)
    duGabarit();
    const a = attendu; attendu = null; if (a && a.f === page) setTimeout(() => neuf(a.f, a.b, a.tous), 0);
  }

  /* ---------- un en-tête réglé à part, dans la page ouverte ---------- */
  const aParts = () => Object.keys(P.el).filter(s => P.el[s].apart && !P.el[s].partout);
  const aPart = e => { if (!e || !e.closest) return false; const l = aParts(); return l.length > 0 && l.some(s => { const Z = trouve(s); return !!Z && Z.contains(e); }); };
  function garde(tous) {              // (range, editeur.js) les réglages communs vont changer : l'en-tête qu'une autre page règle à part garde ce qu'il montrait
    const avant = (store.pages[clePartout()] || {}).el || {}, v = version + "/";
    Object.keys(store.pages).forEach(k => {
      const el = store.pages[k].el || {}; if (k.indexOf(v) || k === cle() || k === clePartout()) return;
      const Z = Object.keys(el).filter(s => el[s].apart); let n = 0; if (!Z.length) return;
      new Set(Object.keys(avant).concat(Object.keys(tous.el))).forEach(s => {
        if (s === "body" || s in el || estAjout(s) || estSection(s) || porteeDit(avant[s]) === porteeDit(tous.el[s]) || !Z.some(z => dedans(s, z))) return;
        el[s] = avant[s] ? copie(avant[s]) : { d: {}, m: {}, c: {}, px: 1 }; n++;
      });
      if (n) Fil.entraine(() => { store.pages[k].out = sortie(k, store.pages[k]); marque(k); });      // avec le geste qui change le commun (fil.js)
    });
  }

  /* ---------- supprimer, ajouter : de cette page, ou de toutes ? ---------- */
  function question(titre, mots, l) { // l : [[valeur, texte, aide]], la dernière d'office. Rend la valeur choisie, ou rien (Échap, « Annuler »)
    return new Promise(fini => {
      dlg.innerHTML = `<h3>${esc(titre)}</h3><p>${mots}</p><div class="pied bt-question"><button data-x>Annuler</button>${l.map(([v, t, aide], i) => `<button data-v="${v}"${i === l.length - 1 ? ' class="fort"' : ""} title="${esc(aide || "")}">${esc(t)}</button>`).join("")}</div>`;
      let rep = null; const sort = () => { dlg.removeEventListener("close", sort); fini(rep); };
      dlg.addEventListener("close", sort);
      $("[data-x]", dlg).onclick = fermeDlg; dlg.querySelectorAll("[data-v]").forEach(x => x.onclick = () => { rep = x.dataset.v; fermeDlg(); });
      if (!dlg.hasAttribute("open")) ouvreDlg(); $(".fort", dlg).focus();
    });
  }
  const boutDe = s => BOUTS.find(b => zones(b).some(z => z.s === s) || siennes(page, b).includes(s)) || "";      // de quel bout de la page ouverte cet élément est l'en-tête, ou le pied
  function retire() {                 // ⌫ (supprimer, editeur.js). Rend « oui » quand l'en-tête ou le pied du site est dans ce qu'on supprime : on demande d'abord de quelles pages
    const L = BOUTS.flatMap(zones).filter(z => sels.includes(z.s)), reste = sels.filter(s => !L.some(z => z.s === s)); if (!L.length || pagesVersion().length < 2) return false;
    const revient = ou => `${enPhrase(L.map(laZone)).replace(/^./, c => c.toUpperCase())} ${L.length > 1 ? "sont" : "est"} de retour ${ou}`;      // ce que dit ⌘Z
    const ici = () => {
      geste(`Supprimer ${enPhrase(L.map(laZone))} de « ${nomPage(page)} »`, page, () => { change([page], e => L.forEach(z => cacheIci(e.el, z))); if (reste.length) { sels = reste; sel = reste[reste.length - 1]; supprimer("toutes"); } }, revient(`sur la page « ${nomPage(page)} »`));
      dit(`${L.length > 1 ? "Retirés" : "Retiré"} de cette page seulement : les autres ${L.length > 1 ? "les" : "le"} gardent. ⌘Z ${L.length > 1 ? "les" : "le"} fait revenir.`, 8000);
    };
    if (L.every(z => (P.el[z.s] || {}).apart)) { ici(); return true; }      // celui-là n'est déjà qu'à cette page
    const autres = b => zones(b).some(z => L.some(x => x.s === z.s)) ? sansLiens(resume(b)) : "";
    question(`Supprimer ${enPhrase(L.map(laZone))} ?`, `${L.length > 1 ? "Ils sont les mêmes" : "Il est le même"} sur tout le site. ${esc(BOUTS.map(autres).filter(Boolean).join(" "))}`,
      [["toutes", "De toutes les pages", "Plus aucune page ne le montre"], ["ici", "De cette page seulement", "Les autres pages ne changent pas"]]).then(v => {
      if (v === "ici") ici(); if (v !== "toutes") return;
      const G = L.filter(z => z.gab), S = L.filter(z => !z.gab).map(z => z.s).concat(reste), n = S.length - reste.length;
      geste(`Supprimer ${enPhrase(L.map(laZone))} de toutes les pages`, null, () => {
        G.forEach(z => masqueTout(z, true));      // celui du gabarit ne s'enlève pas : il est caché partout, et se remontre
        if (S.length) { sels = S; sel = S[S.length - 1]; supprimer("toutes"); } else { rendu(); valide(); suitChoisi(); peint(); }
      }, revient("sur toutes les pages"));
      dit(`${enPhrase(L.map(laZone)).replace(/^./, c => c.toUpperCase())} ${G.length ? "caché" : "supprimé"}${L.length > 1 ? "s" : ""} sur toutes les pages. ⌘Z ${L.length > 1 ? "les" : "le"} fait revenir${G.length && !n ? ", ou la fenêtre « Pages »" : ""}.`, 9000);
    });
    return true;
  }
  function ditMasque(ss) {            // l'œil des calques, « Masquer » : ce qui est commun se cache sur toutes les pages, et rien à l'écran ne le montre
    const l = ss.filter(s => (P.el[s] || {}).partout && geoVu(s).hide), b = l.map(boutDe).find(Boolean); if (!l.length || pagesVersion().length < 2) return;
    dit(`Masqué${l.length > 1 ? "s" : ""} sur ${NOMS_APPAREIL[appareil]}, sur toutes les pages. Pour cette page seulement : ${b ? `« Toute la page », « Haut et bas », « Aucun »` : `d'abord « Vaut pour : Cette page », dans le volet de droite`}.`, 9000);
  }
  const dejaLa = b => zones(b).filter(z => !porteeMasquee(commun(z.s)));      // ceux du site qui se montrent là où un nouveau arriverait
  const place = (b, nom, sienne) => question(`Le site a déjà un ${PEU[b]}`, `Que faire de « ${esc(nom)} » ?`,      // un en-tête arrive alors que le site en a déjà un. Rend « remplace », « ici », « plus », ou rien
    [["plus", "L'ajouter en plus", "Les deux se montrent, l'un sous l'autre, sur toutes les pages"]].concat(sienne ? [] : [["ici", "Sur cette page seulement", "Cette page a le sien ; les autres gardent celui du site"]], [["remplace", "Remplacer celui du site", "Il est épinglé sur toutes les pages, à la place de l'ancien"]]));
  const choix = b => pagesVersion().map(f => [f, etat(f, b).v]);
  function remplace(b, s, vieux, avant) {      // la section s prend la place de ceux du site (vieux) ; les pages qui n'en voulaient pas, ou qui ont le leur, ne changent pas (avant : ce qu'elles avaient choisi)
    vieux.forEach(z => { if (z.gab) masqueTout(z, true); else { const x = secDe(z.s); if (x) retireSection(x); } });
    const sans = avant.filter(([f, v]) => f !== page && (v === "aucun" || v === "propre")).map(x => x[0]), z = { s, nom: NOM[b] };
    change([page].concat(sans), (e, f) => { if (f === page) pose(e, f, b, "site"); else cacheIci(e.el, z); });
  }
  function seule(b, s) {              // la section s est l'en-tête (le pied) de la page ouverte, et d'elle seule : celui du site s'y cache, et ce qu'elle avait déjà à elle
    change([page], e => { zones(b).forEach(z => cacheIci(e.el, z)); siennes(page, b).forEach(k => { if (k !== s) porteeMasque(e.el[k], true); }); });
  }

  async function partage(s, oui) {    // la case « Commune à toutes les pages » d'une section (panneau.js)
    const x = secDe(s), n = trouve(s); if (!x || !n) return;
    if (!oui) { const b = x.place, autres = pagesVersion().length > 1; partageSection(s, false); if (autres) dit(`${b ? `${b === "haut" ? "Cet en-tête" : "Ce pied de page"} n'est plus que` : "Cette section n'est plus que"} sur cette page : les autres ne l'ont plus. ⌘Z l'annule.`, 8000); return; }
    const b = x.place || bordDe(n), vieux = dejaLa(b), avant = choix(b), su = vieux.length ? await place(b, (P.el[s] || {}).alias || NOM[b], true) : "plus";
    if (!su || secDe(s) !== x) { peint(); return; }
    if (su === "remplace") Fil.geste(`Partage de « ${(P.el[s] || {}).alias || NOM[b]} » sur toutes les pages`, () => { Object.assign(x, { partout: true }); P.el[s].partout = true; placeSection(x, b); enfantsSection(s).forEach(a => suitPartage(cleAjout(a))); rendu(); remplace(b, s, vieux, avant); }); else partageSection(s, true);
    dit(`${NOM[b]} épinglé sur toutes les pages${su === "remplace" ? ", à la place de l'ancien" : ""}.`, 7000);
  }

  /* ---------- où ça se choisit ---------- */
  const phrase = b => !zones(b).length ? `Le site n'a pas ${b === "haut" ? "d'en-tête" : "de pied de page"} commun à toutes les pages.` : `Celui du site : ${resume(b).replace(/^./, c => c.toLowerCase())}`;
  const sansLiens = h => h.replace(/<[^>]+>/g, "");
  function bloc(b, ici) {             // dans le volet de droite, pour la page ouverte : ses trois choix, ses parties, et ce qu'il en est ailleurs (ici : c'est lui qui est choisi)
    const E = etat(page, b), Z = E.Z;
    return `<div class="rang seul"><label>${NOM[b]}</label></div><div class="segs bouts">${CHOIX.map(([v, t, aide]) => `<button data-act="bout" data-b="${b}" data-v="${v}" class="${E.v === v ? "on" : ""}" aria-pressed="${E.v === v}"${v === "site" && !Z.length ? " disabled" : ""} title="${esc(aide)}">${t}</button>`).join("")}</div>
      ${Z.length > 1 ? Z.map(z => `<div class="rang seul zone-page"><label><input type="checkbox" data-act="zonePage" data-v="${esc(z.s)}"${E.vues.includes(z.s) ? " checked" : ""}> ${esc(z.nom)}</label></div>`).join("") : ""}
      <p class="petit">${E.v === "mixte" || E.ecrans.length || E.regle ? `Cette page a ${esc(mot(E))}. ` : ""}${phrase(b)}${E.cote && E.v !== "propre" ? ` Le sien est gardé de côté : « Le sien » le remet.` : ""}</p>
      <div class="outils">${E.v === "aucun" || ici ? "" : bouton("boutVa", `Aller ${AU[b]}`, ` data-b="${b}" title="Le choisir dans la page, pour le régler"`)}${Z.length ? "" : bouton("boutNeuf", "＋ Pour toutes les pages", ` data-b="${b}" title="Un ${PEU[b]} tout fait, à composer, sur toutes les pages"`)}</div>`;
  }
  const versToutes = () => `<div class="outils">${bouton("boutsPages", "Page par page…", ' class="long" title="L\'en-tête et le pied de page de chaque page, d\'un coup d\'œil"')}</div>`;
  const groupePage = () => groupe("bouts", "En-tête et pied de page", BOUTS.map(b => bloc(b)).join("") + versToutes(), true) + (typeof passagePage === "function" ? passagePage(page) : "");      // « Toute la page » ; passagePage : le passage en arrivant sur cette page, quand il existe
  function groupeIci() {              // un en-tête ou un pied de page est choisi : ce que cette page en fait
    const b = sels.length === 1 && !Pareils.la() ? boutDe(sel) : ""; return b ? groupe("boutici", "Sur cette page", bloc(b, true) + versToutes(), true) : "";
  }
  const note = () => `<p class="petit">Cette page règle cette zone à part : ce qui se change ici ne vaut que pour elle. « Celui du site », sous « Toute la page », la rend aux autres.</p>`;      // à la place de « Vaut pour » (panneau.js)
  function va(b) {                    // choisir l'en-tête (le pied) que cette page montre
    const e = etat(page, b).vues.map(trouve).filter(Boolean).sort((x, y) => (x.tagName === "A") - (y.tagName === "A"))[0]; if (!e) return;
    rubVoulue = "place"; choisit(e, false, true); montre_(e);
  }
  const montre_ = e => { const r = e.getBoundingClientRect(); if (r.bottom < 40 || r.top > win.innerHeight - 40) amene(e, "nearest"); };
  const options = (f, b, pris) => { const E = Object.assign(etat(f, b), pris && pris !== "mixte" ? { v: pris } : null); return (E.v === "mixte" ? `<option value="mixte" selected>${esc(mot(E).replace(/^./, c => c.toUpperCase()))}</option>` : "") + CHOIX.map(([v, t]) => `<option value="${v}"${E.v === v ? " selected" : ""}${v === "site" && !E.Z.length ? " disabled" : ""}>${t}</option>`).join(""); };
  const rangs = (f, l) => BOUTS.map(b => `<div class="rang"><label>${NOM[b]}</label><div class="duo"><select data-bout="${b}" title="Celui du site, le sien, ou aucun">${options(f, b, ((l || []).find(x => x[0] === b) || [])[1])}</select></div></div>`).join("");      // dans la fiche ⚙ d'une page (fenetreReglages, pages.js)
  const lisRangs = R => [...R.querySelectorAll("[data-bout]")].map(x => [x.dataset.bout, x.value]);
  function poseRangs(f, l) { l.forEach(([b, v]) => { if (v && v !== "mixte") regle(f, b, v, true); }); }
  const menu_ = f => BOUTS.map(b => { const E = etat(f, b); return `<h5>${NOM[b]}${E.v === "mixte" ? ` : ${esc(mot(E))}` : ""}</h5>` + CHOIX.map(([v, t, aide]) => `<button data-bout="${b}" data-v="${v}" class="${E.v === v ? "on" : ""}" aria-pressed="${E.v === v}"${v === "site" && !E.Z.length ? " disabled" : ""} title="${esc(aide)}">${t}</button>`).join(""); }).join("") + `<hr><button data-a="bouts">Page par page…</button>`;      // le menu de la petite page, dans la fenêtre « Pages »
  const bilan = () => `<h4>En-tête et pied de page</h4>${BOUTS.map(b => `<div class="pgs-bout"><b>${NOM[b]}</b><span>${resume(b)}</span></div>`).join("")}
    <div class="pgs-outils"><button data-a="bouts" title="L'en-tête et le pied de page de chaque page, à voir et à choisir dans une liste">Page par page…</button></div>`;      // au bas de la liste des pages (peintPages, pages.js)
  function fenetre() {                // toutes les pages, d'un coup d'œil
    finTexte(); if (doc) range(); const v = versionOuverte();
    dlg.innerHTML = `<h3>En-têtes et pieds de page · ${esc(v.titre || version)}</h3>
      <div class="fonds-pages">${BOUTS.map(b => `<div class="fpg commun" data-commun="${b}"><div><b>${NOM[b]} du site</b><small></small></div><button data-partout title="Toutes les pages suivent celui du site, y compris celles qui n'en ont pas ou qui ont le leur">Épingler partout</button><button data-va title="Aller le régler dans la page">Régler…</button></div>`).join("")}
        <div class="bt-tete"><span></span><b>${NOM.haut}</b><b>${NOM.bas}</b></div>
        <div class="fpg-liste">${pagesVersion().map(f => `<div class="fpg bt-page" data-f="${esc(f)}">${vue(f)}<div><button class="lien-page" data-ouvre title="Ouvrir cette page">${esc(nomPage(f))}</button></div>${BOUTS.map(b => `<select data-bout="${b}" aria-label="${NOM[b]} de ${esc(nomPage(f))}"></select>`).join("")}</div>`).join("")}</div></div>
      <p class="petit">« Celui du site » est le même partout : changé une fois, il change sur toutes ces pages. « Le sien » part d'une copie, et ne suit plus les autres.</p>
      <div class="pied"><button data-x class="fort">Fermer</button></div>`;
    const R = $(".fonds-pages", dlg), suit = () => {      // retouchée sur place : rien n'est remplacé sous la souris
      R.querySelectorAll("[data-commun]").forEach(r => { const b = r.dataset.commun, l = choix(b); $("small", r).innerHTML = resume(b); $("[data-partout]", r).hidden = !zones(b).length || l.every(x => x[1] === "site"); $("[data-va]", r).hidden = !l.some(x => x[1] === "site" || x[1] === "mixte"); });
      R.querySelectorAll("[data-f]").forEach(r => { const f = r.dataset.f, w = vue(f); if ($(".bt-vue", r).outerHTML !== w) $(".bt-vue", r).outerHTML = w; r.querySelectorAll("select").forEach(x => { const o = options(f, x.dataset.bout); if (x.__o !== o) { x.__o = o; x.innerHTML = o; } x.className = etat(f, x.dataset.bout).v; }); });
    };
    R.addEventListener("change", ev => { const x = ev.target.closest("select"), r = x && x.closest("[data-f]"); if (!r) return; if (!zones(x.dataset.bout).length && x.value !== "aucun") fermeDlg(); regle(r.dataset.f, x.dataset.bout, x.value); suit(); });
    R.addEventListener("click", ev => {
      const t = ev.target.closest("button"), r = t && t.closest("[data-f]"), c = t && t.closest("[data-commun]"); if (!t) return;
      if (t.dataset.lienPage || (r && t.hasAttribute("data-ouvre"))) { const f = t.dataset.lienPage || r.dataset.f; fermeDlg(); if (f !== page) ouvrePage(f); }
      else if (c && t.hasAttribute("data-partout")) { partout(c.dataset.commun); suit(); }
      else if (c) { fermeDlg(); vaCommun(c.dataset.commun); }
    });
    $("[data-x]", dlg).onclick = () => { fermeDlg(); peint(); };
    suit(); if (!dlg.hasAttribute("open")) ouvreDlg();
  }
  function vaCommun(b) {              // régler celui du site : sur la page ouverte si elle l'a, sinon sur la première qui le montre
    const a = f => /^(site|mixte)$/.test(etat(f, b).v) && !etat(f, b).n, f = a(page) ? page : pagesVersion().find(a); if (!f) return;
    if (f === page) va(b); else porteeVa(f, (zones(b).filter(z => etat(f, b).vues.includes(z.s)).sort((x, y) => (x.nom === "Logo") - (y.nom === "Logo"))[0] || {}).s, "place");
  }

  return { BOUTS, NOM, zones, etat, mot, resume, vue, regle, zone, partout, arrive, aPart, garde, retire, ditMasque, dejaLa, place, choix, remplace, seule, partage, boutDe, siennes, groupePage, groupeIci, note, va, neuf, rangs, lisRangs, poseRangs, menu: menu_, bilan, fenetre, question, geste };
})();
function zonesDePage() {              // ce qui entoure le contenu de la page ouverte et se répète sur les autres : [{ s, nom }]
  return doc && doc.body ? Entetes.BOUTS.flatMap(Entetes.zones).filter(z => trouve(z.s)).map(({ s, nom }) => ({ s, nom })) : [];
}
const FAITS_ENTETES = {
  bout: ev => { const b = ev.currentTarget.dataset; Entetes.regle(page, b.b, b.v); },
  boutVa: ev => Entetes.va(ev.currentTarget.dataset.b),
  boutNeuf: ev => Entetes.neuf(page, ev.currentTarget.dataset.b, true),
  boutsPages: () => Entetes.fenetre(),
  zonePage: ev => Entetes.zone(ev.currentTarget.dataset.v, ev.currentTarget.checked),
};
