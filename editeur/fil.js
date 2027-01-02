/* Origami Atelier : le fil des actions. Un seul pour tout le site : ⌘Z défait toujours la dernière chose faite, ⇧⌘Z la refait, qu'elle ait été faite sur la
   page ouverte, sur une autre, pour toutes les pages à la fois, dans le thème, dans la fenêtre « Pages » ou dans les réglages du site. Si elle ne se voit
   pas là où l'on est, l'appli y va (lieu) ; un mot dit ce qui vient de se passer, avec le bouton qui fait l'inverse (annonce) ; la liste des dernières
   actions, à côté de ↶ ↷, ramène le site juste après l'une d'elles (peintListe).

   Une étape : { v, f (la version et la page où l'on était), vers (la page ouverte à la fin), quand, app (l'écran), fen, e, P, r, hors, tei, nom, vue, n }
     e    ce qu'elle a changé dans le fichier : { entrée: [avant, après] }, chaque état tel qu'il s'écrit ("" : l'entrée n'existe pas)
     P    [avant, après] de la page ouverte : elle revient telle quelle, sans relire le fichier. Seulement pour un geste sur la page
     r    [avant, après] des repères posés (regles.js), qui ne vont pas dans le fichier
     hors ce que le fichier du site ne garde pas (une réservation…) : [{ defait, refait }], donnés par qui l'a fait (ajoute)
   Les gestes sur la page sont dans pile et avenir, les autres dans pileJ et avenirJ (editeur.js), à leur tour : n est la hauteur de pile (ou d'avenir) à
   ce moment-là. Tout ce qui change dans un même geste ne fait qu'une étape (ouverte, frais), même quand le thème naît avec le premier objet posé.

   Comment une étape se note, sans rien demander à qui change le site :
     valide()          un geste sur la page est fini (pas, pose) ; range() lui donne ce qui change dans le fichier (note)
     marque(k)         l'entrée k a changé hors de la page ouverte : le thème, le plan, une autre page, les réglages du site
   Ce qui ne change que la traduction (« out »), ou ce que l'appli note pour elle-même, n'est pas une action : l'étape d'avant le prend (prolonge).
   Pour le reste :
     Fil.geste(nom, fn, { page })    tout ce que fait fn, même avec des await, devient une seule étape qui porte ce nom (vide : il se trouve d'après ce
                                     qui change) ; page : où la chose se voit ; reste : rien n'en paraît sur une page, on reste où l'on est ;
                                     retour : ce qu'on dit quand il est annulé ; large : le nom qu'il prend si un geste nommé se fait dedans
     Fil.tient(cle, fn, fini)        un réglage qui dure (la souris traîne dans une palette) : une seule étape tant qu'il n'est pas fini
     Fil.muet(fn)                    l'appli se met à jour toute seule : pas d'étape, et « Rétablir » garde ce qu'il tient
     Fil.entraine(fn)                ce que fn change suit le geste en cours et s'annule avec lui, mais ce n'est pas lui : ni son nom, ni sa page
     Fil.ajoute(nom, { defait, refait, ou, retour })    un geste fait hors du fichier du site, à noter une fois fini ; ou : ce que dit la liste à la place de la
                                     page ; retour : ce qu'on dit quand il est annulé. defait et refait peuvent rendre une promesse ; false : ce n'était plus possible
     Fil.ecoute(fn)                  fn(cles) après chaque « Annuler » ou « Rétablir », avec l'ensemble des entrées qui viennent de changer : une fenêtre s'y repeint

   Défaire une étape remet l'état d'avant tel quel si rien d'autre n'y a touché ; sinon on n'y reprend que ce qu'elle avait changé (greffe) : un
   enregistrement arrivé d'ailleurs, ou un geste défait hors de son tour, ne se perd pas. */
"use strict";
const Fil = (() => {
  const MAX = 1000, POIDS = 5e7;      // au-delà, les plus vieilles étapes s'oublient : leur nombre, et la place qu'elles tiennent (en caractères)
  const ombre = new Map();            // par entrée : ce que le fil en a vu en dernier
  let ouverte = null, frais = null, attend = {}, tour = false;      // ouverte : l'étape hors de la page qui se fait ; frais : le geste sur la page qui vient de finir ; attend : des traductions refaites qui attendent leur étape
  const ecoutes = new Set();          // ceux qui veulent savoir ce qui vient de se défaire (ecoute)
  let muets = 0, suit = false, G = null, tenu = null, montrer = null;      // G : le geste composé en cours (geste) ; tenu : le réglage qui dure (tient) ; montrer : ce qu'on montrera quand la page sera là (arrive)

  /* ---------- lire une entrée ---------- */
  const lu = k => { const e = store.pages[k]; return e ? JSON.stringify(e) : ""; }, lis = s => (s ? JSON.parse(s) : null);
  const vieux = k => (ombre.has(k) ? ombre.get(k) : base[k] || ""), pareil = (a, b) => a === b || JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
  const retire = (l, x) => { const i = l.lastIndexOf(x); if (i >= 0) l.splice(i, 1); };
  const commune = k => k.slice(-2) === "/*", ditVersion = k => k.slice(0, k.indexOf("/")), ditPage = k => k.slice(k.indexOf("/") + 1), duSite = k => ditVersion(k) === "*";      // duSite : les réglages du site et son agenda, qui ne sont d'aucune page et ne se traduisent pas
  const NOTES = /^(nom|pa|tb|gf|rg|nat|ib|zp|rz|mi|cb)$/;      // ce que l'appli note d'un élément pour elle-même (drapeaux, noteCalques, noteRangee dans editeur.js) : pas un réglage
  const creux = o => o == null || (typeof o === "object" && !Object.keys(o).length);
  let nus = [];
  function nu(s) {                    // ce qu'une entrée dit à la personne : sans sa traduction, sans les notes de l'appli, sans ses parts vides
    if (!s) return "";
    const g = nus.find(x => x[0] === s); if (g) return g[1];
    const e = JSON.parse(s); delete e.out; if (e.page && e.page.theme) delete e.page.theme.css; if (e.page) for (const m in e.page.mails) delete e.page.mails[m].fait;      // fait : le mail tout prêt (mails-modeles.js)
    for (const q in e.el) for (const n in e.el[q]) if (NOTES.test(n)) delete e.el[q][n];
    for (const q in e) if (creux(e[q])) delete e[q];
    const r = Object.keys(e).length ? JSON.stringify(e) : ""; nus.unshift([s, r]); nus.length = Math.min(nus.length, 8); return r;
  }
  const reel = (a, b) => nu(a) !== nu(b), reelles = x => Object.keys(x.e).filter(k => reel(x.e[k][0], x.e[k][1]));      // les entrées où elle a vraiment changé quelque chose
  const dites = x => { const l = reelles(x), m = x.suites ? l.filter(k => !x.suites.has(k)) : l; return m.length ? m : l; };      // celles dont on parle : pas ce qui n'a fait que suivre (entraine)
  const corps = e => JSON.stringify(["el", "aj", "sec", "cop", "ord"].map(q => (e && !creux(e[q]) ? e[q] : 0)));      // ce qui se pose sur la page (le reste est sa fiche)

  /* ---------- noter ---------- */
  const etape = plus => Object.assign({ v: version, f: page, vers: page, fen: fenId, app: appareil, quand: Date.now(), e: {} }, plus);
  const prochaine = arriere => { const l = arriere ? pile : avenir, J = arriere ? pileJ : avenirJ, x = J[J.length - 1]; return x && x.n >= l.length ? x : l[l.length - 1] || null; };      // celle que ⌘Z défait (arriere), ou que ⇧⌘Z refait
  function* suite(arriere) {          // toutes, de la prochaine à la plus lointaine
    const l = arriere ? pile : avenir, J = arriere ? pileJ : avenirJ; let i = l.length, j = J.length;
    while (i || j) yield j && (!i || J[j - 1].n >= i) ? J[--j] : l[--i];
  }
  function mets(x, k, a, b) { if (suit) (x.suites = x.suites || new Set()).add(k); else if (x.suites) x.suites.delete(k); const d = x.e[k]; if (d) d[1] = b; else x.e[k] = [a, b]; if (x.e[k][0] === x.e[k][1]) delete x.e[k]; x.dit = null; }
  function prolonge(k, a, b) {        // l'entrée k se dit autrement, sans action : l'étape qui l'a laissée ainsi la prend, celle qui l'attend aussi
    for (const x of suite(true)) if (k in x.e) { if (x.e[k][1] === a) { x.e[k][1] = b; if (x.e[k][0] === b) delete x.e[k]; } break; }
    for (const x of suite(false)) if (k in x.e) { if (x.e[k][0] === a) { x.e[k][0] = b; if (x.e[k][1] === b) delete x.e[k]; } break; }
  }
  function suitP(a, b) {              // pareil pour la page ouverte
    const ici = x => x && x.P && x.v === version && x.f === page, x = pile[pile.length - 1], y = avenir[avenir.length - 1], g = G && G.x;
    if (ici(x) && x.P[1] === a) x.P[1] = b; if (ici(y) && y.P[0] === a) y.P[0] = b; if (ici(g) && g.P[1] === a) g.P[1] = b;
  }
  function redit() { const j = JSON.stringify(P); suitP(dernier, j); dernier = j; }      // P dit la même chose autrement (un repère renommé à l'ouverture de la page…) : rien à annuler
  const relis = () => muet(() => Object.keys(store.pages).forEach(marque));      // l'appli a retouché des entrées sans passer par marque (les fichiers des polices, à l'enregistrement)
  function commence(x) { x.futur = [avenir, avenirJ]; avenir = []; avenirJ = []; return x; }      // une action neuve : il n'y a plus rien à rétablir (sauf si elle n'en était pas une : renonce)
  function renonce(x) { if (x.futur && !avenir.length && !avenirJ.length) [avenir, avenirJ] = x.futur; if (x.P) suitP(x.P[0], x.P[1]); for (const k in x.e) prolonge(k, x.e[k][0], x.e[k][1]); }
  function adopte(x) { const l = attend; attend = {}; for (const k in l) mets(x, k, l[k][0], l[k][1]); }
  const plusTard = () => { if (tour) return; tour = true; queueMicrotask(() => queueMicrotask(() => { tour = false; clos(); })); };      // le geste finit avec ce qui s'exécute en ce moment, suites immédiates comprises (les polices que le volet ajoute au site : panneau.js)
  function pese(x) { let n = x.P ? x.P[1].length : 0; for (const k in x.e) n += x.e[k][1].length; return n; }
  function oublie() { if (pileJ.length && !(pileJ[0].n > 0)) pileJ.shift(); else { pile.shift(); pileJ.forEach(x => { x.n = Math.max(0, x.n - 1); }); } }
  function limite() {
    while (pile.length + pileJ.length > MAX) oublie();
    let n = 0, garde = 0; for (const x of suite(true)) { n += pese(x); if (n > POIDS && garde) break; garde++; }
    while (pile.length + pileJ.length > garde) oublie();
  }
  function ouvreJ() {                 // une étape hors de la page commence, ou reprend si c'est un réglage qui dure
    const t = tenu && prochaine(true);
    if (t && t.tient === tenu.cle && !t.fini) { ouverte = t; t.quand = Date.now(); avenir = []; avenirJ = []; }
    else { ouverte = commence(etape(tenu ? Object.assign({ tient: tenu.cle }, tenu.plus) : {})); ouverte.n = pile.length; pileJ.push(ouverte); limite(); }
    adopte(ouverte); plusTard(); return ouverte;
  }
  function clos() {                   // ce qui se faisait est fini : la suite sera une autre étape
    const x = ouverte; ouverte = frais = null;
    const l = attend; attend = {}; for (const k in l) prolonge(k, l[k][0], l[k][1]);
    if (!x) return;
    x.vers = page; if (reelles(x).length) { delete x.futur; return; }
    retire(pileJ, x); renonce(x); etat();
  }
  const aper = () => enApercu || !!apercuEnCours;      // l'aperçu d'un modèle au passage de la souris : tout reviendra (modeles.js)
  function marque(k) {                // marque (pages.js) : l'entrée k vient de changer
    if (aper()) return;
    const b = lu(k), a = vieux(k); if (a === b) return; ombre.set(k, b);
    const x = (G && G.x) || ouverte || frais; if (x) return mets(x, k, a, b);
    if (muets) return prolonge(k, a, b);
    if (!reel(a, b)) { attend[k] = [attend[k] ? attend[k][0] : a, b]; return plusTard(); }
    mets(ouvreJ(), k, a, b);
  }
  function note(k, s, x) {            // range (editeur.js) : l'entrée k, écrite d'après la page ouverte, est maintenant s ; x : l'étape de ce geste, si c'en est un
    const b = s === "null" ? "" : s, a = vieux(k); if (a === b) return; ombre.set(k, b);
    const y = x || (G && G.x) || ouverte || frais; if (y) mets(y, k, a, b); else prolonge(k, a, b);
  }
  function pas(a, b) {                // valide (editeur.js) : la page ouverte passe de a à b. Rend l'étape, ou rien si l'appli travaille pour elle-même
    if (G) { const x = G.x; if (!x.P && !x.casse && x.v === version && x.f === page) x.P = [a, b]; else if (x.P && x.P[1] === a) x.P[1] = b; else { delete x.P; x.casse = true; } return x; }
    if (muets) { suitP(a, b); return null; }
    let x = ouverte; if (x && !x.tient) { ouverte = null; retire(pileJ, x); delete x.n; } else { clos(); x = commence(etape()); }      // ce que le même geste vient de faire hors de la page (le thème né avec le premier objet) en fait partie
    x.P = [a, b]; pile.push(x); frais = x; adopte(x); plusTard(); limite(); return x;
  }
  function pose(x) {                  // et range() y a mis ce qui change : si rien ne change vraiment, ce n'était pas une action
    if (!x || (G && G.x === x)) return;
    if (reelles(x).length) { delete x.futur; return; }
    retire(pile, x); frais = null; renonce(x); etat();
  }
  function encore() {                 // la page a encore changé, pour le geste qui vient de finir (poseEnsemble, editeur.js)
    const j = JSON.stringify(P), x = pile[pile.length - 1]; if (j === dernier) return;
    if (G || !x || !x.P || x.P[1] !== dernier || prochaine(true) !== x) return valide();
    x.P[1] = j; x.dit = null; dernier = j; range(x);
  }
  function repere(a, b) { clos(); const x = commence(etape({ r: [a, b], n: pile.length })); delete x.futur; pileJ.push(x); limite(); }      // un geste sur les repères posés (regles.js)
  function entraine(fn) { const a = suit; suit = true; try { return fn(); } finally { suit = a; } }
  function muet(fn) { muets++; try { return fn(); } finally { muets--; } }
  function ajoute(nom, o) {           // dans un geste composé, il en fait partie
    if (muets) return; if (G) { (G.x.hors = G.x.hors || []).push(o); return; }
    clos(); const x = commence(etape({ nom, hors: [o], ou: o.ou || "", retour: o.retour || "", reste: 1, n: pile.length })); delete x.futur; pileJ.push(x); limite(); etat();
  }
  function tient(cle, fn, fini, plus) {
    if (G) Object.assign(G.x, plus); if (G || muets) return fn();
    clos(); const t = tenu; tenu = { cle, plus }; try { return fn(); } finally { tenu = t; clos(); const x = prochaine(true); if (fini && x && x.tient === cle) x.fini = true; }
  }
  function geste(nom, fn, o) {
    if (G && !muets && nom && G.large) { const x = G.x; x.nom = x.nom || G.large; if (o && o.page) { x.vue = o.page; delete x.reste; } }      // ce qu'une fiche règle aussi sur sa page : le nom de la fiche, et la page à montrer
    if (G || muets) return fn();      // dans un geste plus grand : il en fait partie
    clos(); const g = G = { large: o && o.large, x: etape(Object.assign({ nom: nom || "" }, o && o.page ? { vue: o.page } : {}, o && o.reste ? { reste: 1 } : {}, o && o.retour ? { retour: o.retour } : {})) };
    const fin = () => {
      if (G !== g) return; G = null; clearTimeout(g.t); const x = g.x; x.vers = page; delete x.casse;
      if (!reelles(x).length && !x.hors) { renonce(x); return; }
      commence(x); delete x.futur; if (x.P) pile.push(x); else { x.n = pile.length; pileJ.push(x); }
      if (o && o.fait) x.fait = o.fait; frais = x; plusTard(); limite(); etat();
    };
    let r; try { r = fn(); } catch (e) { fin(); throw e; }
    if (!r || typeof r.then !== "function") { fin(); return r; }
    g.t = setTimeout(fin, 20000); return r.then(v => { fin(); return v; }, e => { fin(); throw e; });      // un réseau qui ne répond pas ne retient pas le fil
  }
  function ouvre() { clos(); if (!jadis) [cle(), clePartout()].forEach(k => ombre.set(k, lu(k))); }      // une page s'ouvre (editeur.js) : ses deux entrées sont ce qu'elles sont
  function dehors(cles) { clos(); cles.forEach(k => ombre.set(k, lu(k))); }      // des entrées arrivées d'ailleurs (synchro.js) : ce n'est pas une action, et l'étape qui les avait changées ne les effacera pas (greffe)
  function depart() { ombre.clear(); Object.keys(base).concat(Object.keys(store.pages)).forEach(k => ombre.set(k, lu(k))); }

  /* ---------- défaire, refaire ---------- */
  const objet = o => !!o && typeof o === "object" && !Array.isArray(o);
  const nomme = (...l) => ["id", "n"].find(c => l.every(L => Array.isArray(L) && L.every(y => objet(y) && typeof y[c] === "string")));      // une liste dont chaque chose a un nom : les objets, les sections, les couleurs et les styles du thème (id), les polices (n)
  function greffe(C, A, B) {          // C : ce qui est là ; l'étape l'avait fait passer de B à A (ou l'inverse) : C, où seul ce qu'elle a changé revient à B
    if (pareil(A, B)) return C;
    if (objet(A) && objet(B) && objet(C)) {
      const R = {}, v = {}; let meme = true;
      new Set([...Object.keys(C), ...Object.keys(B)]).forEach(k => { const x = k in A || k in B ? greffe(C[k], A[k], B[k]) : C[k]; if (x !== undefined) v[k] = x; });
      for (const k in v) if (!(k in B)) meme = false;
      (meme ? Object.keys(B) : Object.keys(v)).forEach(k => { if (k in v) R[k] = v[k]; }); return R;      // les mêmes clés qu'avant : dans le même ordre, pour s'écrire pareil
    }
    const c = (A || C || B) && nomme(A || [], B || [], C || []); if (!c || !(Array.isArray(A) || Array.isArray(B))) return B;
    const a = new Map((A || []).map(y => [y[c], y])), b = new Map((B || []).map(y => [y[c], y])), R = [];
    (C || []).forEach(y => { const n = y[c]; if (!a.has(n) || b.has(n)) R.push(a.has(n) ? greffe(y, a.get(n), b.get(n)) : y); });      // ce qu'elle avait ajouté s'en va
    (B || []).forEach((y, i) => { if (a.has(y[c]) || R.some(z => z[c] === y[c])) return; let j = i - 1; while (j >= 0 && !R.some(z => z[c] === B[j][c])) j--; R.splice(j < 0 ? 0 : R.findIndex(z => z[c] === B[j][c]) + 1, 0, y); });      // ce qu'elle avait ôté revient à sa place
    const ordre = L => (L || []).map(y => y[c]).filter(n => a.has(n) && b.has(n)).join("\n");
    if (ordre(A) !== ordre(B)) { const places = R.map((y, i) => (b.has(y[c]) ? i : -1)).filter(i => i >= 0), l = B.filter(y => R.some(z => z[c] === y[c])).map(y => R.find(z => z[c] === y[c])); places.forEach((p, i) => { R[p] = l[i]; }); }
    return R.length || B ? R : undefined;
  }
  function enOrdre(e) { const r = {}; ["el", "aj"].concat(Object.keys(e).filter(q => !/^(el|aj|page|out)$/.test(q)), "page", "out").forEach(q => { if (e[q] !== undefined) r[q] = e[q]; }); return r; }      // l'ordre où range() les écrit
  function relit() {                  // la page ouverte, d'après le fichier
    P = lisPage(); dernier = JSON.stringify(P); oublieOrigines();
    if (!doc) return;
    if (doc.__mepCles && renommeCles(P, doc.__mepCles)) dernier = JSON.stringify(P);
    normaliseDates();
  }
  function defait(x, arriere, q) {    // remet ce que l'étape a changé comme avant elle (arriere), ou comme après ; note dans q ce qui est à repeindre
    const i = arriere ? 0 : 1, j = 1 - i, greffees = new Set(); let ici = false;
    if (x.r) { RG.pages = JSON.parse(x.r[i]); dernierJ = x.r[i]; jalonSel = null; RG.on = true; q.regles = true; return; }      // RG.on : qu'on voie ce qui revient
    for (const k in x.e) {
      const c = lu(k), voulu = x.e[k][i], A = lis(c) || {};
      if (c === x.e[k][j]) { if (voulu) store.pages[k] = lis(voulu); else delete store.pages[k]; }
      else if (!duSite(k) && !voulu && !nu(c)) delete store.pages[k];
      else {
        const V = lis(voulu), R = greffe(Object.assign({}, A, { out: 0 }), Object.assign({}, lis(x.e[k][j]), { out: 0 }), Object.assign({}, V, { out: 0 })); delete R.out;
        if (Object.keys(R).every(z => creux(R[z]))) delete store.pages[k]; else { if (!duSite(k)) { R.el = R.el || {}; R.aj = R.aj || []; R.out = A.out || (V || {}).out || {}; greffees.add(k).add(ditVersion(k) + "/*"); } store.pages[k] = enOrdre(R); }
      }
      const B = store.pages[k] || {}, a = A.page || {}, b = B.page || {}, fiche = y => Object.assign({}, y, { theme: 0, polices: 0 });
      if (k === CLE_SITE) q.site = true; else if (k === CLE_AGD) q.agenda = true;
      else { if (k === clePartout()) { if (!pareil(a.theme, b.theme)) q.theme = true; if (!pareil(a.polices, b.polices)) q.polices = true; } if (!pareil(fiche(a), fiche(b)) || !c !== !store.pages[k]) q.fiches = true; }
      if ((k === cle() || k === clePartout()) && corps(A) !== corps(B)) ici = true;
      q.cles.add(k);
    }
    greffees.forEach(k => { const e = store.pages[k]; if (!e) return; q.cles.add(k); if (e.page && e.page.theme && ditVersion(k) === version) e.page.theme.css = cssTheme(e.page.theme); e.out = sortie(k, e); });      // la traduction, une fois tout en place : ce qui est commun aux pages dépend de ce que chacune a à elle (sortieCommune, portee.js)
    if (x.P && x.v === version && x.f === page && dernier === x.P[j]) { P = JSON.parse(x.P[i]); P.ord = P.ord || {}; P.sec = P.sec || []; P.cop = P.cop || []; dernier = x.P[i]; oublieOrigines(); }
    else if (ici) relit();
    q.cles.forEach(k => ombre.set(k, lu(k)));
    if (x.fait) x.fait(arriere);
    if (x.hors) (arriere ? x.hors.slice().reverse() : x.hors).forEach(h => { let r; try { r = (arriere ? h.defait : h.refait)(); } catch (e) { console.warn(e); r = false; } if (r === false) x.rate = true; else if (r && typeof r.then === "function") r.then(y => y === false && manque(x, arriere), () => manque(x, arriere)); });
  }
  function manque(x, arriere) {       // ce qui vivait hors du fichier n'a pas pu se défaire : l'étape ne veut plus rien dire
    delete x.rate; retire(pileJ, x); retire(avenirJ, x); retire(pile, x); retire(avenir, x); etat(); dit(`${arriere ? "Impossible d'annuler" : "Impossible de rétablir"} : ${petit(decrit(x).nom)}`, 7000);
  }
  function passe(x, arriere) {        // elle change de côté
    const l = arriere ? pile : avenir, J = arriere ? pileJ : avenirJ, m = arriere ? avenir : pile, N = arriere ? avenirJ : pileJ;
    if (J[J.length - 1] === x) { J.pop(); x.n = m.length; N.push(x); } else { l.pop(); m.push(x); }
  }
  function repeint(q, suivis) {       // la page, les listes et les fenêtres montrent ce qui est revenu
    if (q.regles) { ecritRegles(); habilleRegles(); }
    q.cles.forEach(k => { if (lu(k) === (base[k] || "")) sales.delete(k); else sales.add(k); });      // revenu à ce qui est enregistré : plus rien à enregistrer
    if (fenId && !P.sec.some(x => x.fen && x.id === fenId)) fenId = null;      // la fenêtre surgissante ouverte n'existe plus
    if (q.fiches || q.theme) listes(); else peintPages();
    if (q.site) { poseMail(); peintSite(); }
    if (q.agenda) Agd.relit();        // et les pages qui le montrent
    if (q.polices) posePolices();
    if (q.theme) { poseTheme(); Degrades.themeChange(); }
    rendu();
    const nom = e => (typeof e === "string" ? e : e && e.isConnected ? selecteur(e) : null);
    sels = suivis.tous.map(nom).filter(Boolean); sel = nom(suivis.un) || sels[sels.length - 1] || null;
    if (q.theme) peintTextesTheme();
    noteBrouillon(); peint(); ecoutes.forEach(f => { try { f(q.cles); } catch (e) { console.warn(e); } });
  }
  const suivis = () => { const s = s => (Pareils.est(s) ? s : trouve(s)); return { tous: sels.map(s), un: s(sel) }; };      // l'ordre des sections peut revenir en arrière : on suit les objets choisis, pas leur repère
  const neuve = () => ({ cles: new Set() });
  function va(n) {                    // recule de n étapes (n négatif : avance), sans quitter la page. Rend la dernière
    if (rec) { finRec(false); return null; }      // annuler pendant un recadrage : c'est lui qu'on abandonne
    if (jadis || G || !prochaine(n > 0)) return null;
    finTexte(); clos(); const s = suivis(), q = neuve(); let x = null;
    for (let i = Math.abs(n); i > 0; i--) { const y = prochaine(n > 0); if (!y) break; defait(y, n > 0, q); passe(y, n > 0); x = y; }
    if (x) repeint(q, s); return x;
  }
  function ote(x) {                   // ce geste-là se défait même si d'autres l'ont suivi, et quitte le fil (le bouton ↶ de la fenêtre « Couleurs du site »)
    if (!x || jadis || G) return; clos(); const s = suivis(), q = neuve();
    defait(x, true, q); retire(pileJ, x); repeint(q, s);
  }
  const derniereDe = (sorte, v) => { for (const x of suite(true)) if (x[sorte] && x.v === v) return x; return null; };
  function defausse(j) {              // la page redevient j, ce qu'elle était avant le dernier geste : il n'a jamais eu lieu (un texte posé puis laissé vide, outils.js). Rend faux si ce n'est pas le cas
    clos(); const x = prochaine(true); if (!x || !x.P || x.P[0] !== j || x.P[1] !== dernier) return false;
    const s = suivis(), q = neuve(); defait(x, true, q); pile.pop(); repeint(q, s); return true;
  }

  /* ---------- dire ce qu'une étape a fait ---------- */
  const SORTES = [                    // les réglages d'un objet, par mot : le premier qui convient
    [/^c\.html$|^data\.html$/, "Texte"], [/^(c|data)\.(src|alt)$|^c\.(im2|imph|loupe)$/, "Image"], [/^(c|data)\.lgt?$/, "Légende"], [/^c\.vd$/, "Lecture"], [/^c\.ic$/, "Symbole"], [/^c\.(fit|posx|posy|zoom|cadre|colle)$/, "Cadrage"], [/^c\.color$/, "Couleur"], [/^c\.font$/, "Police"],
    [/^c\.(bg|deg|bgi|bgs|bgsv|bgz|bgn|bgx|bgy|bgr|bga|dia|voile|tex|bgtexte|texd|texpos|av|ap|zon|bflou)$/, "Fond"], [/^c\.(bd|bordv|filet|orne)$/, "Bordure"], [/^c\.(rayons?|rond)$|^g\.cn$/, "Coins"], [/^c\.fd$/, "Bords fondus"], [/^c\.inf$/, "Bulle au survol"], [/^c\.(sui|lgr)$/, "Écriture"], [/^c\.tf$/, "Forme du texte"], [/^c\.imt$/, "Image dans le texte"], [/^c\.mid$/, "Lien"], [/^c\.mgs$/, "Largeur"], [/^hm$/, "Avertissement des marges"], [/^c\.ombs?$/, "Ombre"], [/^c\.(opf?|mel)$/, "Transparence"],
    [/^c\.(fil|refl|fx\w*)$/, "Effets"], [/^c\.dec$/, "Décor animé"], [/^c\.(lum|cur)$/, "Souris et lumière"], [/^c\.(an|defil|par|dep|fige|sansanim|arret|doux|kb)$/, "Animation"], [/^(c\.)?sv(x|par)?$|^c\.gs$/, "Survol"], [/^c\.(lien|lienc|href|cible|bulle)$|^data\.(href|cible|clic\w*)$/, "Lien"], [/^c\.st$/, "Style de texte"],
    [/^c\.cb$/, "Lettres"], [/^c\.qd$/, "Moment d'affichage"], [/^c\.(dcur|curseur)$/, "Curseur"], [/^c\.(trav|nosel|pasimp)$/, "Affichage"], [/^c\.cl$/, "Clic"], [/^c\.css$/, "CSS"],
    [/^c\.sb$/, "Style de bouton"], [/^c\.des$/, "Dessin"], [/^c\.fen$/, "Fenêtre"], [/^c\.(pas|mnu|doux|snap|arret|prot|barr|lns|selt)$/, "Navigation"],
    [/^c\.(gras|ital|maj|ls|ws|deco|dt|alignf?|retrait|ombt|contour|lt|cap|chif|lig|mots|equi|cols|colst|colsm|colg|blanc|lett|puce|lmax|lmaxt|lmaxm|sensx)$|^g\.(fs|lh|al)$/, "Écriture"],
    [/^g\.(x|y|ancre|acc|accy|lib)$|^(dans|libre)$/, "Déplacement"], [/^g\.(w|h|wl|hp|minh|mh|sc|m[nx][wh])$/, "Taille"], [/^g\.(rot|incx|incy|tr|r3\w)$/, "Rotation"], [/^g\.z$/, "Ordre des calques"], [/^g\.hide$/, "Visibilité"], [/^g\.(forme|bords)$/, "Découpe"],
    [/^g\.fixe$/, "Épinglage"], [/^g\.(pad|pied|hv|p[tblr]|m[tblr])$/, "Marges"], [/^alias$/, "Nom"], [/^ver$/, "Verrou"], [/^grp$/, "Groupe"], [/^partout$/, "Portée"], [/^data\./, "Contenu"],
  ];
  const PORTE = /^(partout|px|tp)(\.|$)/;      // pour qui un réglage vaut (portee.js)
  const sorteDe = c => (SORTES.find(x => x[0].test(c)) || [0, "Réglages"])[1];
  function ecarts(a, b) {             // ce qui diffère entre deux états d'un objet : ["c.bg", "g.x"…], et sur quels écrans
    const r = new Set(), ou = new Set(), zone = (z, x, y, nom) => new Set([...Object.keys(x || {}), ...Object.keys(y || {})]).forEach(k => { if (!pareil((x || {})[k], (y || {})[k])) { r.add(nom + "." + k); ou.add(z); } });
    new Set([...Object.keys(a || {}), ...Object.keys(b || {})]).forEach(k => {
      if (NOTES.test(k) || k === "id") return; const x = (a || {})[k], y = (b || {})[k]; if (pareil(x, y)) return;
      if (/^(d|m|t)$/.test(k)) zone(k, x, y, "g"); else if (/^(c|data|tp)$/.test(k) || (k === "px" && (objet(x) || objet(y)))) zone("", x, y, k); else { r.add(k); ou.add(""); }
    });
    return { c: [...r], ou: [...ou] };
  }
  const court = t => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > 42 ? t.slice(0, 42) + "…" : t; };
  const mots = h => { const t = document.createElement("template"); t.innerHTML = String(h || "").replace(/<br\b[^>]*>/gi, " "); return t.content.textContent.replace(/\s+/g, " ").trim().replace(/^Nouveau texte\. Double-clic pour l'écrire\.$/, ""); };      // ce qu'on lit dans un texte (rien, tant qu'il n'est pas écrit)
  const nomDePage = (v, f) => (v === version && typeof nomPage === "function" ? nomPage(f) : nomCle(v + "/" + f));
  function union(x, i) {              // la page telle que la voyait l'étape : le commun, puis ce qu'elle a à elle
    const r = { el: {}, aj: new Map(), sec: new Map(), cop: new Map(), ord: [] }, corps_ = [];
    const l = dites(x); Object.keys(x.e).filter(k => l.includes(k) || !(x.suites && x.suites.has(k))).sort((a, b) => commune(b) - commune(a)).forEach(k => {
      const e = lis(x.e[k][i]) || {}, c = commune(k); for (const s in e.el) { if (s === "body") corps_[c ? 1 : 0] = e.el[s]; else r.el[s] = Object.assign({}, e.el[s], c ? { partout: 1 } : {}); }
      ["aj", "sec", "cop"].forEach(q => (e[q] || []).forEach(o => r[q].set(o.id, Object.assign({}, o, c ? { partout: 1 } : {})))); r.ord.push(e.ord || 0);
    });
    if (corps_.length) r.el.body = porteeOuvreCorps(corps_[0], corps_[1]).it;      // « Toute la page » : rubrique par rubrique (portee.js)
    return r;
  }
  function detail(x) {                // { plus, moins, change } : les objets qu'elle a ajoutés, ôtés, changés : [{ s, nom, c, ou }]
    const A = union(x, 0), B = union(x, 1), r = { plus: [], moins: [], change: [], ordre: !pareil(A.ord, B.ord) }, vus = new Set();
    const fini = k => lis(lu(k)) || {}, ailleurs = [fini(x.v + "/" + x.f), fini(x.v + "/*")];
    const titre = o => { const s = cleSection(o); for (const D of [B, A]) for (const a of D.aj.values()) if (a.dans === s && a.type === "texte") { const t = mots((a.data || {}).html); if (t) return " · " + t; } return ""; };      // une section sans nom porte celui de son premier texte
    const nom = (s, o, sorte) => {    // comme dans les calques ; un texte ou un bouton sans nom : ce qu'on y lit
      const l = [B, A, ...ailleurs].map(e => (e.el || {})[s]).filter(Boolean), it = l.find(y => y.alias), t = l.find(y => y.nom);
      return court(it ? it.alias : sorte === "sec" ? (o.fen ? "Fenêtre" : "Section" + titre(o)) : sorte === "aj" ? (/^(texte|bouton)$/.test(o.type) && mots((o.data || {}).html)) || (TYPES[o.type] || "Ajout").replace(/ ajoutée?$/, "") : t ? t.nom : o ? "Copie" : "un élément");
    };
    const cles = { aj: cleAjout, sec: cleSection, cop: cleCopie }, dans = (D, s, o) => (estAjout(o.dans) ? o.dans : ((D.el[s] || {}).d || {}).ancre || o.dans);      // dans : la boîte ou la section qui le porte
    const caches = (D, s) => ["d", "m", "t"].filter(z => ((D.el[s] || {})[z] || {}).hide).length, cache = s => caches(B, s) - caches(A, s);      // masqué sur un écran de plus, ou de moins
    ["sec", "cop", "aj"].forEach(q => {
      const parmi = (D, l) => D[q].forEach((o, id) => { const s = cles[q](o); vus.add(s); if ((D === A ? B : A)[q].has(id)) return; l.push({ s, nom: nom(s, o, q), dans: q === "aj" ? dans(D, s, o) : "", tous: !!o.partout, sorte: q }); });
      parmi(B, r.plus); parmi(A, r.moins);
      A[q].forEach((o, id) => { const p = B[q].get(id), s = cles[q](o); if (!p) return; const e = ecarts(o, p), f = ecarts(A.el[s], B.el[s]); e.c.push(...f.c); e.ou.push(...f.ou); if (!e.c.length) return;
        const porte = e.c.includes("partout"); if (porte) e.c = e.c.includes("dans") ? e.c.filter(y => y !== "partout") : ["partout"];      // glissé dans une section commune, il l'est avec elle : c'est un déplacement
        r.change.push({ s, nom: nom(s, p, q), c: [...new Set(e.c)], ou: porte ? [""] : [...new Set(e.ou)], tous: !!p.partout, cache: cache(s), dans: q === "aj" ? dans(B, s, p) : "" }); });
    });
    [r.plus, r.moins].forEach(l => { const s = new Set(l.map(y => y.s)); for (let i = l.length - 1; i >= 0; i--) if (l[i].dans && s.has(l[i].dans)) l.splice(i, 1); });      // une section ou une boîte arrive et part avec ce qu'elle contient
    new Set([...Object.keys(A.el), ...Object.keys(B.el)]).forEach(s => {
      if (vus.has(s) || estAjout(s) || estSection(s)) return; const e = ecarts(A.el[s], B.el[s]), regles = e.c.filter(y => !PORTE.test(y)); if (!e.c.length) return;
      if (regles.length) e.c = regles;      // un premier réglage dit aussi pour qui il vaut ; seul, c'est ce choix qui a changé (« Vaut pour »)
      const ote = y => !!((y || {}).c || {}).ote, tp = Object.assign({}, (A.el[s] || {}).tp, (B.el[s] || {}).tp), o = { s, nom: s === "body" ? "" : nom(s, null), c: e.c, ou: e.ou, cache: cache(s), tous: s !== "body" ? !!(B.el[s] || A.el[s]).partout : regles.length ? regles.every(y => tp[porteeRub(y.slice(2))]) : e.c.some(y => /^tp\./.test(y) && ((B.el[s] || {}).tp || {})[y.slice(3)]) };
      if (ote(B.el[s]) !== ote(A.el[s])) (ote(B.el[s]) ? r.moins : r.plus).push(o); else r.change.push(o);
    });
    return r;
  }
  function ditAgenda(a, b) {          // pareil pour l'agenda du site (agenda.js)
    const par = l => new Map((l || []).map(y => [y.id, y])), A = par(a.evs), B = par(b.evs), plus = [...B.values()].filter(y => !A.has(y.id)), moins = [...A.values()].filter(y => !B.has(y.id)), autres = [...B.values()].filter(y => A.has(y.id) && !pareil(A.get(y.id), y));
    const n = l => (l.length === 1 ? `« ${court(l[0].t)} »` : `${l.length} événements`), ici = " dans l'agenda", dates = (p, q) => (p.dates || []).filter(y => !(q.dates || []).some(z => z.id === y.id));
    if (plus.length && !moins.length) return [0, `Ajout de ${n(plus)}${ici}`, "ajout", n(plus), ici, plus.length > 1];
    if (moins.length && !plus.length) return [0, `Suppression de ${n(moins)}${ici}`, "retrait", n(moins), ici, moins.length > 1];
    if (autres.length && !plus.length) {
      const p = [], m = []; autres.forEach(y => { const z = A.get(y.id); p.push(...dates(y, z)); m.push(...dates(z, y)); });
      const d = (l, mot) => `${mot} ${l.length === 1 ? "d'une date" : `de ${l.length} dates`} de ${n(autres)}`, q = l => `${l.length === 1 ? "La date" : `Les ${l.length} dates`} de ${n(autres)}`;
      if (p.length && !m.length) return [0, d(p, "Ajout"), "ajout", q(p), ici, p.length > 1]; if (m.length && !p.length) return [0, d(m, "Suppression"), "retrait", q(m), ici, m.length > 1];
      return [1, `Modification de ${n(autres)}${ici}`];
    }
    return [1, pareil(a.evs, b.evs) && pareil(a.ags, b.ags) && !pareil(a.lieux, b.lieux) ? "Carnet de lieux de l'agenda" : "Modification de l'agenda"];
  }
  function ditMails(a, b) {           // pareil pour les mails du site (mails-modeles.js)
    const sans = m => m && Object.assign({}, m, { fait: 0 }), l = [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(i => !pareil(sans((a || {})[i]), sans((b || {})[i]))), A = (a || {})[l[0]], B = (b || {})[l[0]];
    if (l.length !== 1) return l.length ? [1, "Mails du site", "", "", "", false, "Mails"] : null;
    const n = `mail « ${court((B || A).nom || "Sans nom")} »`; return A && B ? [1, n.replace("m", "M"), "", "", "", false, "Mails"] : [0, (B ? "Ajout" : "Suppression") + " du " + n, B ? "ajout" : "retrait", "Le " + n, "", false, "Mails"];
  }
  function ditFiche(x) {              // ce qu'elle a changé dans la fiche d'une page, dans celle du site ou dans ses réglages : quelques mots, ou rien
    const l = [], parts = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(c => !pareil((a || {})[c], (b || {})[c]));
    dites(x).forEach(k => {
      const a = (lis(x.e[k][0]) || {}).page || {}, b = (lis(x.e[k][1]) || {}).page || {}, p = parts(a, b), q = ditPage(k), n = `« ${court(b.nom || a.nom || nomDePage(ditVersion(k), q))} »`;
      if (k === CLE_SITE) { const s = parts(a.site, b.site), m = ditMails(a.mails, b.mails); l.push(m && !s.length ? m : [1, s.length === 1 ? { nom: "Nom du site", icone: "Icône du site", mail: "Adresse de contact", anciennes: "Anciennes adresses", langue: "Langue du site", adresse: "Adresse du site" }[s[0]] || "Réglages du site" : "Réglages du site"]); return; }
      if (k === CLE_AGD) { l.push(ditAgenda(a.agenda || {}, b.agenda || {})); return; }
      if (!commune(k)) {
        if (!a.cree !== !b.cree) l.push([0, (b.cree ? "Création" : "Suppression") + " de la page " + n, b.cree ? "ajout" : "retrait", `La page ${n}`]);
        else if (!a.retiree !== !b.retiree) l.push([0, (b.retiree ? "Retrait" : "Retour") + " de la page " + n, b.retiree ? "retrait" : "", `La page ${n}`]);
        else if (p.length === 1 && p[0] === "nom") { const d = enVersion(ditVersion(k), () => nomParDefaut(q)); l.push([1, `Page « ${court(a.nom || d)} » renommée « ${court(b.nom || d)} »`]); }
        else if (p.length) l.push([1, "Réglages de la page " + n]);
        return;
      }
      if (p.includes("theme")) {
        const t = a.theme, u = b.theme, G_ = y => { const g = (y || {}).gab || {}; return { c: creux(g.c) ? 0 : g.c, p: creux(g.p) ? 0 : g.p }; }, d = parts(t, u).filter(c => !/^(css|n)$/.test(c)), un = (c, quoi) => { const s = new Map(((t || {})[c] || []).map(y => [y.id, y])), z = ((u || {})[c] || []).filter(y => !pareil(s.get(y.id), y)); return z.length === 1 && (u[c] || []).length === (t[c] || []).length ? quoi(z[0]) : ""; };
        const amb = u && u.amb && u.amb !== (t || {}).amb && typeof AMBIANCES !== "undefined" && AMBIANCES.find(y => y.id === u.amb);
        l.push([2, amb ? `Ambiance « ${amb.nom} »` : x.tei || (d.length === 1 && d[0] === "gab") || (!t && u && u.gab) ? (pareil(G_(t).c, G_(u).c) && !pareil(G_(t).p, G_(u).p) ? "Police du site" : "Couleurs du site") : !t || !u ? "Thème du site" : d.length === 1 && d[0] === "couleurs" ? un("couleurs", y => `Couleur « ${court(y.nom || y.id)} » du thème`) || "Couleurs du thème"
          : d.length === 1 && d[0] === "textes" ? un("textes", y => `Style « ${court(y.nom || y.id)} » du thème`) || "Styles de texte du thème" : d.length === 1 && d[0] === "bouton" ? "Bouton du site" : d.includes("textes") && d.includes("couleurs") && un("couleurs", y => y.nom || y.id) ? un("couleurs", y => `Couleur « ${court(y.nom || y.id)} » du thème`) : "Thème du site"]);
      }
      if (p.includes("polices")) { const m = new Set((a.polices || []).map(y => y.n)), o = new Set((b.polices || []).map(y => y.n)), plus = [...o].filter(y => !m.has(y)), moins = [...m].filter(y => !o.has(y)); l.push([4, plus.length === 1 && !moins.length ? `Ajout de la police « ${plus[0]} »` : moins.length === 1 && !plus.length ? `Retrait de la police « ${moins[0]} »` : "Polices du site"]); }
      if (p.includes("plan")) l.push([3, "Menu et ordre des pages"]);
    });
    return l.sort((a, b) => a[0] - b[0])[0] || null;
  }
  function decrit(x) {                // { nom, sorte ("ajout", "retrait" ou rien), quoi (ce qui s'ajoute ou s'en va, avec son article), ou (" dans l'agenda", " sur téléphone"…), tous (pour toutes les pages) }. Relu une fois, à la demande
    if (x.dit) return x.dit;
    const d = { nom: x.nom || "", sorte: "", quoi: "", ou: "", tous: false, entier: !!x.nom, s: [], change: [] }, finit = () => (x.dit = d);      // entier : le nom dit déjà que cela vaut partout
    if (x.r) { d.nom = d.nom || "Repères"; return finit(); }
    const r = dites(x); d.tous = r.length > 0 && r.every(commune);
    const prend = f => { d.sorte = f[2] || ""; d.quoi = f[3] || ""; d.ou = f[4] || ""; d.pluriel = !!f[5]; d.lieu = f[6] || ""; d.entier = true; };
    if (x.nom) { const f = x.reste ? null : ditFiche(x); if (f && !f[0]) prend(f); return finit(); }
    let t, f; try { t = detail(x); f = ditFiche(x); } catch (e) { console.warn(e); d.nom = d.nom || "Modification"; return finit(); }
    d.s = [t.plus, t.moins, t.change].map(l => l.map(y => y.s)); d.change = t.change;
    const de = l => { const seuls = l.filter(y => y.nom); d.entier = d.entier || !seuls.length; return !seuls.length ? (l.every(y => y.tous) ? "de toutes les pages" : "de la page") : l.length === 1 ? `de « ${l[0].nom} »` : `de ${l.length} objets`; };
    const mot = l => (l.length === 1 ? `« ${l[0].nom} »` : `${l.length} objets`), pour = !r.length || (!t.plus.length && !t.moins.length && !t.change.length && !t.ordre);
    if (f && (f[0] === 0 || pour || /^Ambiance/.test(f[1]))) { prend(f); d.nom = d.nom || f[1]; return finit(); }      // une ambiance change aussi le fond commun
    if (t.moins.length && !t.plus.length) { d.sorte = "retrait"; d.quoi = mot(t.moins); d.pluriel = t.moins.length > 1; d.nom = d.nom || "Suppression " + de(t.moins); }
    else if (t.plus.length && !t.moins.length) { d.sorte = "ajout"; d.quoi = mot(t.plus); d.pluriel = t.plus.length > 1; d.nom = d.nom || "Ajout " + de(t.plus); }
    else if (t.plus.length) d.nom = d.nom || "Remplacement " + de(t.moins);
    else if (t.change.some(y => y.c.some(z => PORTE.test(z)))) {      // pour toutes les pages, ou pour celle-ci
      const l0 = t.change.filter(y => y.c.some(z => PORTE.test(z))), s = new Set(l0.map(y => y.s)), l = l0.filter(y => !s.has(y.dans)), tous = l.every(y => y.tous), b = l.find(y => y.s === "body"), rub = b && b.c.map(y => PORTEE[y.slice(3)]).find(Boolean);
      d.nom = d.nom || (l.some(y => estAjout(y.s) || estSection(y.s)) ? (tous ? `Partage ${de(l)} sur toutes les pages` : `Retrait ${de(l)} des autres pages`) : `${rub ? rub.nom + " de la page" : b ? "Réglages de la page" : "Réglages " + de(l)}, pour ${tous ? "toutes les pages" : "cette page seulement"}`); d.entier = true;
    }
    else if (t.change.length && t.change.every(y => y.c.join() === "g.hide" && y.cache * t.change[0].cache > 0)) {      // masqué d'un ⌫, remis d'un clic sur l'œil
      const oui = t.change[0].cache > 0, ou = [...new Set([].concat(...t.change.map(y => y.ou)))], ecran = ou.length !== 1 ? "" : { m: " sur téléphone", t: " sur tablette" }[ou[0]] || "";
      d.sorte = oui ? "retrait" : "ajout"; d.quoi = mot(t.change); d.pluriel = t.change.length > 1; d.ou = ecran; d.nom = d.nom || (oui ? "Masquage " : "Retour ") + de(t.change) + ecran;
    }
    else if (t.change.length) {
      const c = new Set([].concat(...t.change.map(y => y.c)).map(sorteDe)), ou = [...new Set([].concat(...t.change.map(y => y.ou)))]; if (c.size === 2 && c.has("Taille")) c.delete("Déplacement");      // agrandir par la gauche déplace aussi
      if (c.has("Largeur")) c.delete("Coins");      // une largeur de section toute faite vient avec ses coins (plus-marges.js)
      if (c.has("Groupe")) c.forEach(y => y === "Groupe" || c.delete(y));      // grouper renote aussi la place de chacun
      d.nom = d.nom || (c.size === 1 ? [...c][0] : "Réglages") + " " + de(t.change) + (ou.length === 1 && ou[0] === "m" ? " sur téléphone" : ou.length === 1 && ou[0] === "t" ? " sur tablette" : "");
    } else d.nom = d.nom || (t.ordre ? "Ordre des sections" : f ? f[1] : "Modification");
    return finit();
  }
  const petit = t => t.replace(/^./, c => c.toLowerCase());

  /* ---------- où la chose se voit ---------- */
  function enVersion(v, fn) { const w = version; version = v; try { return fn(); } finally { version = w; } }
  const existe = (v, f) => !!f && site.versions.some(y => y.nom === v) && enVersion(v, () => pagesVersion().includes(f));
  function lieu(x, arriere) {         // { v, f } : la page à montrer une fois l'étape défaite ou refaite. On reste où l'on est quand cela s'y voit, ou ne se voit nulle part
    const ici = x.v === version && existe(version, page), reste = { v: version, f: page };
    const va = l => ({ v: x.v, f: l.concat(arriere ? [x.f, x.vers] : [x.vers, x.f], "index.html").find(y => existe(x.v, y)) || "index.html" });
    if (x.r) {                        // des repères : la page où ils sont posés
      const a = JSON.parse(x.r[0]), b = JSON.parse(x.r[1]), k = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(y => !pareil(a[y], b[y]));
      return !k.length || k.some(y => y === cle() || y === clePartout()) ? reste : commune(k[0]) ? va([]) : va([ditPage(k[0])]);
    }
    if (x.reste) return ici || (x.hors && existe(version, page)) ? reste : va([]);
    if (x.vue && existe(x.v, x.vue)) return { v: x.v, f: x.vue };
    const r = dites(x); if (r.every(duSite) && existe(version, page)) return reste;      // les réglages du site, l'agenda, une réservation
    const vues = r.filter(k => !commune(k) && ditVersion(k) === x.v).filter(k => { const a = lis(x.e[k][0]) || {}, b = lis(x.e[k][1]) || {}, p = a.page || {}, q = b.page || {}; return corps(a) !== corps(b) || !p.cree !== !q.cree || !p.retiree !== !q.retiree; }).map(ditPage).filter(f => existe(x.v, f));      // un nom ou un titre changé ne se voit pas sur la page
    if (vues.length && !(ici && vues.includes(page))) return va([x.f, x.vers].filter(f => vues.includes(f)).concat(vues));
    if (!ici) return va([]);
    if (!vues.length && r.some(commune) && doc && x.f !== page && existe(x.v, x.f)) {      // pour toutes les pages, mais rien de ce qui change n'est sur celle-ci (une page sans en-tête, sans pied) : on va là où c'était
      const l = decrit(x).s, s = [].concat(l[arriere ? 1 : 0] || [], l[2] || []).filter(y => y !== "body" && !Pareils.est(y)); if (s.length && !s.some(trouve)) return { v: x.v, f: x.f };
    }
    return reste;
  }
  function montre(x, arriere) {       // sur la page où l'on est : la fenêtre surgissante et l'écran où la chose se voit, puis un trait autour, un instant
    if (!doc || x.r) return;
    const d = decrit(x), l = d.s, s = [].concat(l[arriere ? 1 : 0] || [], l[2] || []).filter(y => y && y !== "body" && !Pareils.est(y)).slice(0, 12); if (!s.length) return;
    const e0 = s.map(trouve).find(Boolean), F = e0 && e0.closest("mep-f"), b = F && F.querySelector("mep-s[data-id]"), ou = [...new Set([].concat(...d.change.map(y => y.ou)))];
    if (mode === "edit" && (b ? b.getAttribute("data-id") : null) !== fenId && e0) { fenId = b ? b.getAttribute("data-id") : null; rendu(); peint(); }
    const seul = !(l[0] || []).length && !(l[1] || []).length && ou.length === 1 ? ou[0] : "", ecran = seul === "d" ? (appareil === "m" ? "d" : "") : seul && seul !== appareil ? seul : "", la = doc;      // la tablette suit l'ordinateur : ce qui change sur lui s'y voit
    if (ecran) $(`#appareil [data-v="${ecran}"]`).click();
    setTimeout(() => {
      if (doc !== la) return;
      const e = s.map(trouve).filter(y => y && y.getClientRects().length); if (!e.length) return;
      window.montre(e[0]);
      let st = doc.getElementById("mep-fil-css"); if (!st) { st = doc.createElement("style"); st.id = "mep-fil-css"; doc.head.appendChild(st); }
      ecritFeuille(st, s.join(",") + "{outline:3px solid #ffd400!important;outline-offset:3px!important}"); clearTimeout(montre.t); montre.t = setTimeout(() => { if (st.isConnected) ecritFeuille(st, ""); }, 1300);
    }, ecran ? 260 : 0);
  }
  function ditLa(mot, duree, b) { dit(mot, duree, b); if (montrer) montrer.redit = () => { if (!motTenu || motTenu === mot) dit(mot, duree, b); }; }      // l'appli change de page : le mot compte son temps à partir de l'arrivée (un ordinateur lent met plusieurs secondes)
  function arrive() { const m = montrer; montrer = null; if (m && m.v === version && m.f === page) { if (m.redit) m.redit(); setTimeout(() => montre(m.x, m.arriere), 60); } }      // la page demandée vient de s'afficher (brancheCadre, editeur.js)
  function amene(x, arriere) {        // l'appli va là où la chose se voit. Rend vrai si elle a changé de page
    const L = lieu(x, arriere); if (L.v === version && L.f === page) { montre(x, arriere); return false; }
    if (L.v !== version) { version = L.v; try { localStorage.setItem("mep-version", version); } catch (e) {} }
    page = L.f; montrer = { x, arriere, v: version, f: page }; listes(); window.ouvre(); return true;
  }

  /* ---------- ⌘Z, ⇧⌘Z, ↶ et ↷ ---------- */
  function annonce(x, arriere, ailleurs) {
    const d = decrit(x), siennes = x.r ? [] : dites(x).filter(k => !commune(k) && !duSite(k)), la = ailleurs ? nomPage(page) : siennes.length && !siennes.includes(cle()) ? nomDePage(ditVersion(siennes[0]), ditPage(siennes[0])) : "";      // siennes : les pages qu'elle a changées ; la : celle où l'on vient d'aller, ou celle dont il s'agit quand on reste où l'on est
    const ou = d.tous && !d.entier ? ", sur toutes les pages" : la && /toutes les pages$/.test(d.nom) ? (ailleurs ? `. Voici la page « ${la} »` : "") : la && !/(^| )page «/i.test(d.nom) ? `, sur la page « ${la} »` : "";
    const mot = arriere && x.retour ? x.retour : x.r || (x.tei && d.nom === "Couleurs du site") ? `${d.nom} : ${arriere ? "le dernier geste est annulé" : "le geste est rétabli"}`
      : d.quoi && d.sorte === (arriere ? "retrait" : "ajout") ? `${d.quoi} ${d.pluriel ? "sont" : "est"} de retour${d.ou}${ou}` : `${arriere ? "Annulé" : "Rétabli"} : ${petit(d.nom)}${ou}`;
    ditLa(mot, 7000, arriere ? { t: "Rétablir", aide: "Refaire ce qui vient d'être annulé (⇧⌘Z)", f: retablit } : { t: "Annuler", aide: "L'annuler de nouveau (⌘Z)", f: annule }); return mot;
  }
  function agit(arriere, surPlace) {  // rend ce qui vient d'être fait, en mots, ou rien ; surPlace : depuis une fenêtre qui le montre, sans changer de page
    fermeListe(); if (rec) { finRec(false); return ""; }
    if (jadis || G) return "";
    finTexte(); clos(); const x = va(arriere ? 1 : -1);
    if (!x) { dit(arriere ? "Il n'y a plus rien à annuler" : "Il n'y a rien à rétablir"); return ""; }
    if (x.rate) { manque(x, arriere); return ""; }
    return annonce(x, arriere, !(surPlace && existe(version, page)) && amene(x, arriere));
  }
  const annule = () => agit(true), retablit = () => agit(false);

  /* ---------- la liste des dernières actions ---------- */
  const bouton = $("#fil-actions"), boite = $("#fil-liste"); let combien = 40;
  const ouDit = x => {                // la page, telle qu'on la lit dans la liste
    if (x.ou) return x.ou;
    const r = x.r ? [] : dites(x), v = x.v === version ? "" : titreVersion(x.v) + " · ";
    if (r.length && r.every(duSite)) return decrit(x).lieu || (r.includes(CLE_SITE) ? "Tout le site" : "Agenda");
    return v + (r.length && r.every(commune) ? "Toutes les pages" : nomDePage(x.v, x.vue || (r.map(ditPage).includes(x.f) || x.r || !r.length ? x.f : ditPage(r.find(k => !commune(k))))));
  };
  function peintListe() {             // les plus récentes en haut ; au-dessus de « maintenant », ce qui est annulé et peut revenir
    const apres = [...suite(false)], avant = [...suite(true)], ligne = (x, n, annulee) => `<button data-va="${n}" class="${annulee ? "annulee" : n ? "" : "ici"}" title="${n ? (annulee ? "Refaire jusqu'à cette action comprise" : "Revenir juste après cette action : ce qui la suit est annulé, et peut se rétablir") : "Le site en est ici"}"><span>${esc(decrit(x).nom)}</span><small>${esc(ouDit(x))} · ${heureJadis(new Date(x.quand))}</small></button>`;
    const vus = avant.slice(0, combien), suivent = apres.slice(0, 12).map((x, i) => ligne(x, -(i + 1), true)).reverse();
    boite.innerHTML = `<h4>Dernières actions</h4><div class="fil-l">${apres.length > 12 ? `<p class="petit">${apres.length - 12} autres actions annulées plus haut</p>` : ""}${suivent.join("")}${vus.map((x, i) => ligne(x, i)).join("")}${avant.length > vus.length ? `<button data-plus><span>Plus anciennes…</span><small>${avant.length - vus.length}</small></button>`
      : `<button data-va="${avant.length}" class="${avant.length ? "" : "ici"}"><span>Le site tel qu'il était à l'ouverture</span><small>${avant.length ? "tout annuler" : "rien n'est changé depuis"}</small></button>`}</div><p class="petit">Un clic sur une action ramène le site juste après elle. Pour revenir à un enregistrement plus ancien : <button data-histoire>Historique</button></p>`;
    const ici = boite.querySelector(".ici"), L = boite.querySelector(".fil-l"); if (ici && suivent.length) L.scrollTop = Math.max(0, ici.offsetTop - L.offsetTop - 60);
  }
  function ouvreListe() {
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » d'abord"); return; }
    finTexte(); clos(); combien = 40; peintListe(); boite.hidden = false; bouton.setAttribute("aria-expanded", "true");
    const r = bouton.getBoundingClientRect(); boite.style.left = Math.max(6, Math.min(r.left - 40, innerWidth - boite.offsetWidth - 6)) + "px"; boite.style.top = r.bottom + 6 + "px";
  }
  function fermeListe() { if (!boite.hidden) { boite.hidden = true; bouton.setAttribute("aria-expanded", "false"); } }
  function saute(n) {                 // n : de combien d'étapes on recule (négatif : on avance) ; on montre l'action après laquelle on se retrouve
    fermeListe(); if (!n || jadis || G) return; const x = va(n); if (!x) return;
    const y = n > 0 ? prochaine(true) : x, ailleurs = y ? amene(y, false) : false, combien_ = Math.abs(n);
    if (!y && !existe(version, page)) { page = "index.html"; listes(); window.ouvre(); }
    ditLa(`${combien_ > 1 ? combien_ + " actions" : "Une action"} ${n > 0 ? "annulée" : "rétablie"}${combien_ > 1 ? "s" : ""}${y ? `. Dernière action ${n > 0 ? "gardée" : "faite"} : ${petit(decrit(y).nom)}` : " : le site est comme à l'ouverture"}${ailleurs ? `, sur la page « ${nomPage(page)} »` : ""}`, 8000, { t: n > 0 ? "Rétablir" : "Annuler", aide: "Revenir là où l'on était", f: () => saute(-n) });
  }
  bouton.onclick = () => (boite.hidden ? ouvreListe() : fermeListe());
  boite.addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; if (b.dataset.va != null) saute(+b.dataset.va); else if ("plus" in b.dataset) { const L = boite.querySelector(".fil-l"), h = L.scrollTop; combien += 80; peintListe(); boite.querySelector(".fil-l").scrollTop = h; } else if ("histoire" in b.dataset) { fermeListe(); fenetreHistoire(); } });
  addEventListener("mousedown", ev => { if (!boite.hidden && !boite.contains(ev.target) && !bouton.contains(ev.target)) fermeListe(); }, true);
  addEventListener("blur", fermeListe);
  addEventListener("keydown", ev => { if (!boite.hidden && ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fermeListe(); bouton.focus(); } }, true);
  [["#annuler", true, "Annuler", "⌘Z"], ["#retablir", false, "Rétablir", "⇧⌘Z"]].forEach(([s, arriere, mot, touche]) => { const b = $(s); b.onclick = () => agit(arriere); b.addEventListener("pointerenter", () => { const x = !jadis && prochaine(arriere); b.title = x ? `${mot} : ${petit(decrit(x).nom)} (${touche})` : `${mot} (${touche})`; }); });      // l'infobulle dit ce que le bouton fera
  if (window.atelierCommande) atelierCommande({ menu: "Présentation", apres: "regles", titre: "Dernières actions…", nom: "actions" }, () => ouvreListe());

  return { marque, note, entraine, pas, pose, encore, redit, relis, repere, muet, ajoute, ecoute: f => { ecoutes.add(f); return () => ecoutes.delete(f); }, tient, geste, ouvre, dehors, depart, clos, recule: arriere => va(arriere ? 1 : -1), annule, retablit, agit, va: saute, ote, derniereDe, defausse, arrive, decrit, prochaine, suite, liste: ouvreListe, lieu, greffe };
})();
