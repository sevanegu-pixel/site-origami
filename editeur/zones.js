/* Origami Atelier : les zones, là où un module (un onglet, un volet d'accordéon, un bloc) accueille n'importe quel objet de la page : un formulaire, une
   vidéo, une galerie, un composant animé, une boîte, un autre accordéon…
   L'entrée du module nomme sa zone (a.data.items[i].z). La zone est un ajout de type « boite » tenu par le module (dans : son repère) ; sa balise vit
   dans la case que le module lui garde (caseZone, dans elements.js). Elle prend la largeur de son panneau, suit son texte, et sa hauteur est celle de ce
   qu'elle contient (hauteurs, dans vivant.js). Ses objets y sont posés librement, comme dans une boîte (boites.js).
     x.zh      ses objets viennent avant le texte de l'entrée
     g.h       la hauteur de la zone, notée ici pour la page tant que son script ne l'a pas mesurée
   On ne choisit jamais la zone elle-même : un clic dans le vide d'un onglet choisit le module. Une zone vide s'en va toute seule, une entrée dupliquée
   reçoit la copie de ses objets, une entrée retirée part avec les siens (menage, à chaque modification finie). Un module sans zone s'écrit comme avant. */
"use strict";
const Zones = (() => {
  const SORTES = {                    // les modules qui ont des zones, comment on parle d'eux et de leurs entrées, et le panneau d'une entrée dans la page
    onglets: { nom: "Onglet", le: "l'onglet", du: "de l'onglet", ce: "cet onglet", son: "son onglet", mod: "les onglets", dumod: "des onglets", p: ".mepw-ong-c", aire: ".mepw-ong-p" },
    accordeon: { nom: "Volet", le: "le volet", du: "du volet", ce: "ce volet", son: "son volet", mod: "l'accordéon", dumod: "de l'accordéon", p: ".mepw-acc-c", aire: ".mepw-acc-c" },
    blocs: { nom: "Bloc", le: "le bloc", du: "du bloc", ce: "ce bloc", son: "son bloc", mod: "les blocs", dumod: "des blocs", p: ".mepw-bloc-c", aire: ".mepw-bloc" },
    tableau: { nom: "Case", le: "la case", du: "de la case", ce: "cette case", son: "sa case", mod: "le tableau", dumod: "du tableau", p: "th,td", aire: "th,td" },      // mod-tableau.js
  };
  const TROU = 14;                    // l'écart entre deux objets rangés l'un sous l'autre

  /* ---------- qui est quoi ---------- */
  const cleZ = id => cleAjout({ id });
  const sorteDe = M => { const a = ajoutDe(M); return a && SORTES.hasOwnProperty(a.type) ? SORTES[a.type] : null; };
  const entrees = a => a && a.type === "tableau" ? TableauPlus.entrees(a) : ((a && a.data && a.data.items) || []).filter(Boolean);
  const est = s => { const a = ajoutDe(s), h = a && a.type === "boite" ? ajoutDe(a.dans) : null; return !!h && h.type !== "boite"; };
  const moduleDe = Z => (ajoutDe(Z) || {}).dans || null;
  const zonesDe_ = M => P.aj.filter(a => a.type === "boite" && a.dans === M).map(cleAjout);
  function entreeDe(Z) {              // l'entrée que cette zone garnit : { M, i, x }
    const a = ajoutDe(Z), m = a && ajoutDe(a.dans), l = entrees(m), i = a ? l.findIndex(x => x.z === a.id) : -1;
    return i < 0 ? null : { M: a.dans, i, x: l[i] };
  }
  function autourDe(s) { for (let b = s; b; b = porteurDe(b)) if (est(b)) return b; return null; }      // la zone où est un objet, même à travers des boîtes
  const titre = (M, i) => { const A = ajoutDe(M); if (A && A.type === "tableau") { const n = TableauPlus.nc(A), t = A.data.entete !== false && i >= n ? brut((entrees(A)[i % n] || {}).texte).trim() : ""; return `${t || "colonne " + (i % n + 1)}, ligne ${Math.floor(i / n) + 1}`; } const x = entrees(ajoutDe(M))[i] || {}, t = (String(x.t || "").trim() || brut(x.texte).trim()).replace(/\s+/g, " "); return !t ? `n° ${i + 1}` : t.length > 28 ? t.slice(0, 28).trim() + "…" : t; };
  const mot = (M, i, k) => `${(sorteDe(M) || SORTES.onglets)[k]} « ${titre(M, i)} »`;
  const dit_ = (k, faute) => Z => { const q = entreeDe(Z); return q ? mot(q.M, q.i, k) : faute; }, nom = dit_("nom", "Zone"), le = dit_("le", "la zone"), du = dit_("du", "de la zone");
  const son = Z => (sorteDe(moduleDe(Z)) || { son: "sa zone" }).son, module = M => (sorteDe(M) || { mod: "le module" }).mod, duModule = M => (sorteDe(M) || { dumod: "du module" }).dumod;

  /* ---------- dans la page ---------- */
  const autour = e => e && e.parentElement ? e.parentElement.closest("mep-a") : null;
  const hors = e => { while (e && e.__mepZ) e = autour(e); return e; };      // à la place d'une zone : son module
  const miens = (m, q) => [].filter.call(m.querySelectorAll(q), x => x.closest("mep-a") === m);      // les parties d'un module, sans celles des modules posés dedans
  const coque = M => { const m = trouve(M); return m ? [].find.call(m.children, x => x.classList.contains("mepw")) || null : null; };
  const panneaux = M => { const m = trouve(M), S = sorteDe(M); return m && S ? miens(m, S.p) : []; };
  const panneau = (M, i) => panneaux(M)[i] || null;
  const deplie = p => p.classList.contains("mepw-ong-c") ? p.classList.contains("on") : p.classList.contains("mepw-acc-c") ? !!p.parentElement.open : true;
  function cache(e) { for (let p = e; p && p.nodeType === 1; p = p.parentElement) if (p.classList && (p.classList.contains("mepw-ong-c") || p.classList.contains("mepw-acc-c")) && !deplie(p)) return true; return false; }      // dans un onglet ou un volet fermé
  const mesure = () => { if (doc && doc.__mwHauteurs) doc.__mwHauteurs(); };      // les hauteurs des zones, tout de suite (vivant.js)
  function ouvre(M, i) {              // montre une entrée dans la page : son onglet, son volet. Rend vrai si elle était fermée
    const r = coque(M), p = panneau(M, i); if (!r || !p || deplie(p)) return false;
    if (r.__mwVa) r.__mwVa(i); else if (p.parentElement.tagName === "DETAILS") p.parentElement.open = true;
    mesure(); return true;
  }
  function devoile(e) {               // ouvre, du plus grand au plus petit, les onglets et les volets où est cet élément. Rend leur nombre
    const l = []; let n = 0; for (let z = e && e.__mepZ ? e : autour(e); z; z = autour(z)) if (z.__mepZ) l.unshift(selecteur(z));
    l.forEach(Z => { const q = entreeDe(Z); if (q && ouvre(q.M, q.i)) n++; }); return n;
  }
  function enVue(Z, f) {              // f() pendant que cette zone se voit : ses onglets, ses volets s'ouvrent le temps d'une mesure, puis chacun se remet comme il était
    const remis = [];
    for (let z = trouve(Z); z; z = autour(z)) {
      const q = z.__mepZ ? entreeDe(selecteur(z)) : null, l = q ? panneaux(q.M) : [], p = q && l[q.i]; if (!p || deplie(p)) continue;
      if (p.parentElement.tagName === "DETAILS") { const d = p.parentElement; d.open = true; remis.push(() => { d.open = false; }); }
      else { const a = l.find(deplie); if (a) a.classList.remove("on"); p.classList.add("on"); remis.push(() => { p.classList.remove("on"); if (a) a.classList.add("on"); }); }
    }
    if (remis.length) mesure(); try { return f(); } finally { remis.forEach(g => g()); if (remis.length) mesure(); }
  }
  function ouverte(M) {               // l'entrée qu'on voit : celle qui est dépliée dans le volet de droite si elle l'est aussi dans la page, sinon l'onglet choisi, le dernier volet ouvert ; -1 : aucune
    const l = panneaux(M), k = ouverts[M + "|items"]; if (k != null && l[k] && deplie(l[k])) return k;
    if (/^(blocs|tableau)$/.test((ajoutDe(M) || {}).type)) return -1; for (let i = l.length - 1; i >= 0; i--) if (deplie(l[i])) return i; return -1;
  }
  function entreeSous(x) {            // l'entrée dont cet élément de la page est le titre, le texte ou le panneau : { M, i, nav }
    const e = x && (x.nodeType === 1 ? x : x.parentElement), m = e && hors(e.closest("mep-a")), M = m && selecteur(m), S = M && sorteDe(M); if (!S) return null;
    for (let p = e; p && p !== m; p = p.parentElement) {
      if (p.closest("mep-a") !== m) continue;
      const i = panneaux(M).indexOf(p); if (i >= 0) return { M, i };
      if (p.hasAttribute("data-mepw-nav")) { const k = miens(m, "[data-mepw-nav]").indexOf(p); return k < 0 ? null : { M, i: k, nav: 1 }; }
    }
    return null;
  }

  /* ---------- créer, ranger ---------- */
  function cree(M, i) {               // la zone d'une entrée, neuve s'il le faut. Rend son repère
    const a = ajoutDe(M); if (a && a.type === "tableau" && !a.data.cases) TableauPlus.cases(a); const x = sorteDe(M) ? entrees(a)[i] : null; if (!x) return null;
    const la = x.z && ajoutDe(cleZ(x.z)); if (la && la.dans === M) return cleZ(x.z);
    const id = nouvelId(), Z = cleZ(id);
    if (!zonesDe_(M).length) { if (a.type === "onglets" && a.data.haut == null) a.data.haut = "max"; if (a.type === "accordeon" && a.data.pousse == null) a.data.pousse = true; }      // avec des objets, un onglet, un volet peuvent être bien plus hauts qu'un autre : rien ne doit se retrouver dessous
    P.aj.push({ id, dans: M, type: "boite", data: {} }); P.el[Z] = { d: { h: 0 }, m: { h: 0 }, c: {}, nom: "Zone" }; x.z = id;
    suitPartage(Z); rendu(); return Z;
  }
  function retire(Z) { const a = ajoutDe(Z); if (!a) return; P.aj.splice(P.aj.indexOf(a), 1); delete P.el[Z]; }
  function suitNoms(ss, noms) {       // des modules copiés avec leurs zones : chacun nomme les siennes (noms : ancien repère → nouveau)
    ss.forEach(s => { if (sorteDe(s)) entrees(ajoutDe(s)).forEach(x => { const n = x.z && noms[cleZ(x.z)], a = n && ajoutDe(n); if (a) x.z = a.id; }); });
  }
  function menage() {                 // remet d'accord les entrées et leurs zones. Rend vrai si quelque chose a changé
    const cites = new Set(); let n = 0;
    for (let k = 0; k < P.aj.length; k++) {      // la liste s'allonge en route : une copie peut contenir un module qui a les siennes
      const a = P.aj[k], M = cleAjout(a); if (!sorteDe(M)) continue;
      entrees(a).forEach(x => {
        if (!x.z) return; const Z = cleZ(x.z), b = ajoutDe(Z);
        if (!b || b.type !== "boite") { delete x.z; delete x.zh; n++; return; }
        if (b.dans === M && !cites.has(x.z)) { cites.add(x.z); return; }
        const l = Groupes.ensemble(() => { const noms = {}, r = poseContenu([{ a: b, it: P.el[Z] || { d: { h: 0 }, m: { h: 0 }, c: {} } }].concat(ficheContenu(Z)), noms); ancreNoms(r, noms); return r; }), c = ajoutDe(l[0]);      // une entrée dupliquée, un module copié sans elles : ses objets à lui
        c.dans = M; x.z = c.id; cites.add(c.id); suitPartage(l[0]); n++;
      });
    }
    P.aj.slice().forEach(a => { const Z = cleAjout(a); if (est(Z) && !cites.has(a.id)) { retire(Z); n++; } }); n += nettoieBoites();      // une entrée retirée part avec ses objets
    for (let l; (l = P.aj.map(cleAjout).filter(Z => est(Z) && !enfantsBoite(Z).length)).length;) l.forEach(Z => { const q = entreeDe(Z); if (q) { delete q.x.z; delete q.x.zh; } retire(Z); n++; });      // vide : l'entrée redevient un simple texte
    return n > 0;
  }
  function note() {                   // la hauteur de chaque zone qu'on voit, sur cet appareil : la page la prend en attendant de la mesurer elle-même. Rend vrai si une a changé
    if (!doc || appareil === "t") return false; let n = 0;
    P.aj.forEach(a => {
      const Z = cleAjout(a), z = a.type === "boite" && est(Z) ? trouve(Z) : null; if (!z || !z.offsetWidth) return;
      const h = Math.round(parseFloat(z.style.height)) || 0, it = P.el[Z] = P.el[Z] || { d: { h: 0 }, m: { h: 0 }, c: {} }, g = it[appareil] = it[appareil] || {}; if (Math.abs((g.h || 0) - h) > 1) { g.h = h; n++; }
    });
    return n > 0;
  }

  /* ---------- faire de la place ----------
     Un module qui s'allonge parce qu'on l'a garni ne recouvre pas ce qui est dessous : ses voisins posés plus bas descendent d'autant, leur section ou
     leur boîte s'allonge s'il le faut. Rien ne remonte quand il rapetisse. Quand il pousse la page en s'ouvrant (a.pousse, vivant.js), il se compte comme
     les visiteurs le trouvent en arrivant. */
  function cadreArrivee(s) {
    const e = trouve(s), a = ajoutDe(s); if (!e || !e.offsetWidth) return null;
    if (!a.data || !a.data.pousse || !/^(onglets|accordeon)$/.test(a.type)) return rectPage(e);
    const ds = miens(e, "details"), cs = miens(e, ".mepw-ong-c"), o = ds.map(d => d.open), on = cs.findIndex(deplie), l = entrees(a), ong = k => cs.forEach((c, i) => c.classList.toggle("on", i === k));
    ds.forEach((d, i) => { d.open = !!(l[i] || {}).ouvert; }); if (cs.length) ong(0); mesure();
    const r = rectPage(e); ds.forEach((d, i) => { d.open = o[i]; }); if (cs.length) ong(on); mesure(); return r;
  }
  const assise = M => { const r = []; for (let b = M; b; b = porteurDe(b)) if (!est(b)) r.push({ s: b, r: cadreArrivee(b) }); return r; };      // le module, et les boîtes, les modules qui le portent : leur cadre, avant qu'on le garnisse
  const sans = (ss, f) => { const es = ss.map(trouve).filter(Boolean); es.forEach(e => e.style.setProperty("display", "none", "important")); mesure(); try { return f(); } finally { es.forEach(e => e.style.removeProperty("display")); mesure(); } };      // f(), ces objets-là ôtés de la page un instant
  function espace(avant) {            // avant : assise(), prise juste avant. Rend vrai si la page a bougé
    if (appareil === "t") return false; let n = 0; mesure();      // la page ne reprend les hauteurs qu'à l'image suivante
    avant.forEach(({ s, r: A }) => {
      const B = A && cadreArrivee(s), S = B && B.b > A.b + 1 ? zoneAccroche(s) : null; if (!S) return;
      const la = (p, q) => p.l < q.r - 1 && p.r > q.l + 1, l = P.aj.filter(a => a.type !== "separateur").map(cleAjout).filter(x => x !== s && zoneAccroche(x) === S && !est(x)).map(x => ({ x, e: trouve(x) })).filter(o => o.e && o.e.offsetWidth && !cache(o.e)).map(o => Object.assign(o, { r: rectPage(o.e) })).filter(o => o.r.t >= A.b - 4);
      const bas = l.filter(o => la(o.r, A) || la(o.r, B)); for (let plus; (plus = l.filter(o => !bas.includes(o) && bas.some(b => la(o.r, b.r) && o.r.t >= b.r.b - 4))).length;) bas.push(...plus);      // ceux d'en dessous, et ceux qui sont sous ceux-là
      const haut = bas.length ? Math.min(...bas.map(o => o.r.t)) : 0, pas = bas.length ? Math.max(0, B.b + Math.min(24, Math.max(0, haut - A.b)) - haut) : 0, fond = rectPage(S).b;
      const fin0 = Math.max(A.b, ...bas.map(o => o.r.b)), fin1 = Math.max(B.b, ...bas.map(o => o.r.b + pas)), plus = fin1 + Math.min(40, Math.max(0, fond - fin0)) - fond, k = selecteur(S), buts = bas.map(o => [(o.r.l + o.r.r) / 2 - win.scrollX, (o.r.t + o.r.b) / 2 + pas - win.scrollY]);
      if (plus > 1 && !est(k) && (estSection(k) || estBoite(k))) { const g = geoDe(k, true); if (g.h != null && !g.hp) { g.h = Math.round(S.offsetHeight + plus / zoomDe(S)); delete g.hv; n++; } }
      if (pas > 0.5) { rendu(); bas.forEach((o, i) => { if (!verrou(o.x)) rattrape(o.x, geoDe(o.x, true), buts[i]); }); n++; }
      if (n) rendu();
    });
    return n > 0;
  }

  /* ---------- la place d'un objet qui arrive ----------
     Ajouté, collé, ou glissé sur un autre appareil : il se range à la suite. ordre : les objets de la zone comme ils se lisent sur l'appareil d'où vient
     le geste ; il prend alors son tour, et ceux d'après descendent. cotes : de quel côté du panneau il y est (-1 au milieu, 1 à droite). */
  const remplit = a => a.type === "texte" || (hautAuto(a) && !/^(reseaux|partage|rebours|ancre|menu|son)$/.test(a.type));      // ce qui prend toute la largeur de son panneau
  const cadreEn = s => { const e = trouve(s); return e && e.offsetWidth ? placeEnBoite(e) : null; };
  const autres = (Z, ss) => enfantsBoite(Z).map(cleAjout).filter(s => !ss.includes(s)).map(s => ({ s, p: cadreEn(s) })).filter(x => x.p);      // ce que la zone contient déjà, et où
  const lecture = Z => { const l = autres(Z, []); return ordreLecture(l.map(x => x.p)).map(i => l[i].s); };
  const pousse = (ss, dx, dy) => ss.forEach(s => {
    if (appareil === "t" && !P.el[s].t) return; const g = geoDe(s, true);      // automatique sur tablette : il suit l'ordinateur
    if (g.acc !== "e") g.x = Math.round((g.x || 0) + dx); g.y = Math.round((g.y || 0) + dy); if (!g.x) delete g.x; if (!g.y) delete g.y;
  });
  function nu(s) {                    // sa place d'avant ne dit plus rien : il se compte depuis le coin haut gauche de la zone
    const g = geoDe(s, true); if (g.acc === "e" && g.w == null) g.w = trouve(s).offsetWidth; ["accy", "accf", "wl", "fixe", "apres", "ancre", "pied"].forEach(k => delete g[k]); g.acc = "g"; return g;
  }
  function ajuste(s, arrive) {        // sa largeur : jamais plus que son panneau ; un texte, un formulaire, un module la prennent toute. arrive : lâché là à la souris, il garde sa largeur s'il tient
    const Z = boiteDe(s), W = trouve(Z).clientWidth, a = ajoutDe(s), g = geoDe(s, true), e = trouve(s); if (!W || !e.offsetWidth) return;
    const M = matDe(e), droit = Math.abs(M[1]) < 0.02 && Math.abs(M[2]) < 0.02, L = Math.abs(M[0]) * e.offsetWidth + Math.abs(M[2]) * e.offsetHeight;
    if (droit && Math.abs(M[0] - 1) < 0.02 && remplit(a) && (L > W || (!arrive && L > W * 0.5))) {
      g.acc = "e"; g.w = g.wl = W; rendu(); const t = trouve(s); if (a.type === "texte" && g.fs && t.scrollWidth > t.clientWidth + 1) { g.fs = Math.max(12, Math.floor(g.fs * t.clientWidth / t.scrollWidth)); rendu(); } return;      // un mot plus long que le panneau : des lettres plus petites
    }
    if (L > W + 1) { retrecit(s, W / L, g.h != null && !hautAuto(a)); rendu(); }
  }
  function poseBloc(ss, tot, tard) {  // ces objets, ensemble comme ils sont, sous les cadres de « tot » ; ceux de « tard » (autres) descendent s'il le faut pour leur laisser la place
    const u = union(ss.map(cadreEn).filter(Boolean)); if (!u) return;
    const y = tot.length ? Math.max(0, ...tot.map(p => p.b)) + TROU : 0, pas = tard.length ? y + u.b - u.t + TROU - Math.min(...tard.map(x => x.p.t)) : 0;
    pousse(ss, 0, y - u.t); if (pas > 0) pousse(tard.map(x => x.s), 0, pas); rendu();
  }
  const finPose = (ss, avant) => { if (accroches(ss.filter(s => cadreEn(s)))) rendu(); espace(avant); note(); tard(ss, avant); };
  let tards = [], tardif = 0;
  function tard(ss, avant) {          // des images qui n'ont pas encore leur taille (une mosaïque) : la place se refait à leur arrivée, dans le même pas de « Annuler »
    const attendues = l => l.flatMap(s => { const e = trouve(s); return e ? [...e.querySelectorAll("img")].filter(i => { if (i.loading === "lazy") i.loading = "eager"; return !i.complete; }) : []; });
    if (appareil === "t" || !attendues(ss).length) return; const d = doc; tards.push({ q: appareil, ss, avant }); clearTimeout(tardif);
    tardif = setTimeout(() => {
      const alors = dernier, lot = tards, fin = Date.now() + 6000; tards = [];
      const voit = () => {
        if (dernier !== alors || doc !== d || depart || enTexte || rec || mode !== "edit") return;      // on a déjà fait autre chose
        if (Date.now() < fin && attendues(lot.flatMap(x => x.ss)).length) { tardif = setTimeout(voit, 120); return; }
        if (lot.filter(x => surAppareil(x.q, () => espace(x.avant) || note())).length) { rendu(); dernier = JSON.stringify(P); range(); peint(); }
      }; voit();
    }, 0);
  }
  function logeTous(ss, o) {          // ss : des objets déjà dans une même zone. o : { ordre, cotes, ici : là où l'on a cliqué }
    o = o || {}; const Z = boiteDe(ss[0]), M = moduleDe(Z); devoile(trouve(Z)); const z = trouve(Z);
    if (!z || !z.clientWidth) { ss.forEach(s => { const g = geoDe(s, true); ["accy", "accf", "wl"].forEach(k => delete g[k]); g.acc = "g"; g.x = 0; g.y = 0; }); return; }      // le module est masqué sur cet appareil : en haut à gauche
    const avant = sans(ss, () => assise(M)), rang = s => o.ordre ? o.ordre.indexOf(s) : -1, al = win.getComputedStyle(z).textAlign, cote = /center/.test(al) ? -1 : /right|end/.test(al) ? 1 : 0;      // dans un panneau au texte centré, un objet se pose au milieu
    const un = (s, fin) => {
      const g = nu(s); if (!o.ici) { g.x = 0; g.y = 0; } rendu(); ajuste(s);
      if (o.ici) {
        const e = trouve(s), N = fois(matBoites(e), matDe(e)), k = zoomDe(e), w = e.offsetWidth / 2 * k, h = e.offsetHeight / 2 * k; rattrape(s, g, [o.ici.x + N[0] * w + N[2] * h, o.ici.y + N[1] * w + N[3] * h]); rendu();
        const p = cadreEn(s); pousse([s], Math.max(-p.l, Math.min(0, z.clientWidth - p.r)), Math.max(0, -p.t)); rendu(); return;
      }
      const p = cadreEn(s), c = o.cotes && o.cotes[s] || cote, L = trouve(Z).clientWidth - (p.r - p.l); pousse([s], (c ? L * (c > 0 ? 1 : 0.5) : 0) - p.l, 0);
      const l = autres(Z, reste.concat(s)), tot = o.ordre && !fin ? l.filter(x => rang(x.s) >= 0 && rang(x.s) < rang(s)) : l; poseBloc([s], tot.map(x => x.p), l.filter(x => !tot.includes(x)));
    };
    const caches = ss.filter(s => geoVu(s).hide), reste = o.ordre ? ss.slice().sort((a, b) => rang(a) - rang(b)) : ss.slice();      // reste : ceux qui n'ont pas encore leur place
    reste.filter(s => !caches.includes(s)).forEach(s => { reste.splice(reste.indexOf(s), 1); un(s); });
    caches.forEach(s => { const g = geoDe(s, true); delete g.hide; reste.splice(reste.indexOf(s), 1); un(s, true); geoDe(s, true).hide = true; rendu(); });      // masqué sur cet appareil : tout en bas, pour le jour où on le montrera
    finPose(ss, avant);
  }
  function logeNeuf(ss, ici) { const vu = appareil, tab = ss.filter(s => P.el[s].t); ["d", "m", "t"].forEach(q => { const l = q === "t" ? tab : ss; if (l.length) surAppareil(q, () => logeTous(l, { ici: q === vu ? ici : null })); }); }
  function logeBloc(ss, D) {          // plusieurs objets collés ensemble : dans leur disposition (D, editeur.js), à la suite de ce que le panneau contient, plus petits s'ils n'y tiennent pas
    const Z = boiteDe(ss[0]); devoile(trouve(Z)); const avant = sans(ss, () => assise(moduleDe(Z))), W = trouve(Z).clientWidth;
    ss.forEach((s, i) => { const g = nu(s); g.x = Math.round(D.l[i].x); g.y = Math.round(D.l[i].y); }); rendu();
    const vus = ss.filter(cadreEn), u = union(vus.map(cadreEn)); if (!u) return;
    if (u.r - u.l > W) { const r = union(vus.map(s => rectPage(trouve(s)))), k = W / (u.r - u.l); Groupes.applique(Groupes.prise(vus, [(r.l + r.r) / 2, r.t], 0), k, k, OPT.txt !== "non"); }
    const v = union(vus.map(cadreEn)); pousse(ss, (W - v.l - v.r) / 2, 0); rendu(); poseBloc(ss, autres(Z, ss).map(x => x.p), []); finPose(ss, avant);
  }
  function apres(suites) {            // dupliqués dans un panneau : les copies, ensemble, sous leurs originaux ; ce qui commençait plus bas descend. suites : [[copie, original], …]
    const par = new Map(); suites.forEach(x => { const Z = boiteDe(x[0]); par.set(Z, (par.get(Z) || []).concat([x])); });
    par.forEach((l, Z) => ["d", "m", "t"].forEach(q => {
      const cs = l.map(x => x[0]), os = l.map(x => x[1]); if (q === "t" && !cs.some(s => P.el[s].t)) return;
      surAppareil(q, () => enVue(Z, () => {
        const u = union(os.map(cadreEn).filter(Boolean)); if (!u) return; const avant = sans(cs, () => assise(moduleDe(Z)));
        poseBloc(cs, [u], autres(Z, cs).filter(x => !os.includes(x.s) && x.p.t >= u.b - 1)); finPose(cs, avant);
      }));
    }));
  }
  function suite(ss) {                // ce qu'il faut savoir, sur l'appareil regardé, pour ranger ces objets pareil sur les autres
    const Z = boiteDe(ss[0]), W = (trouve(Z) || {}).clientWidth || 0, cotes = {};
    ss.forEach(s => { const p = W && cadreEn(s); if (!p) return; const m = (p.l + p.r) / 2, large = p.r - p.l > W * 0.9; cotes[s] = large ? 0 : Math.abs(m - W / 2) <= 3 ? -1 : m > W * 0.66 ? 1 : 0; });
    return { ordre: lecture(Z), cotes };
  }

  /* ---------- à la souris ----------
     Ce qu'on glisse au-dessus d'un onglet ouvert, d'un volet ou d'un bloc y entre quand on le lâche : le panneau s'encadre en attendant. Un objet qui y
     est déjà en sort dès que la souris s'en éloigne. Tout se juge sur la place qu'avaient les panneaux au début du geste : ils ne fuient pas sous la souris. */
  function releve() {                 // les panneaux où l'on peut lâcher quelque chose : { M, i, r : tout le panneau, net : sans ses marges }
    return P.aj.filter(a => SORTES.hasOwnProperty(a.type)).flatMap(a => {
      const M = cleAjout(a), S = SORTES[a.type], m = trouve(M); if (!m || cache(m)) return [];
      return panneaux(M).map((p, i) => {
        if (!deplie(p) || !p.getClientRects().length) return null; const r = rectPage(p), cs = win.getComputedStyle(p), z = zoomDe(p), v = k => (parseFloat(cs["padding" + k]) || 0) * z;
        return { M, i, r: union([r, rectPage(p.closest(S.aire) || p)]), net: { l: r.l + v("Left"), t: r.t + v("Top"), r: r.r - v("Right"), b: r.b - v("Bottom") } };
      }).filter(Boolean);
    });
  }
  const aimants_ = exclus => releve().filter(c => { const m = trouve(c.M); return !exclus.some(x => x === m || x.contains(m)); }).map(c => Object.assign({ zone: true }, c.net));      // les bords et le milieu d'un panneau attirent ce qu'on déplace (guides.js)
  const lieu = V => { const x = V && entrees(ajoutDe(V.M))[V.i]; return x && x.z ? cleZ(x.z) : null; };      // la zone d'un panneau visé, s'il en a déjà une
  function panneauSous(r, pt, exclue, ici, cadres) {      // le panneau où irait un objet (r : son cadre, pt : la souris, dans la page) : { M, i, r } ou rien
    const w = Math.max(1, r.r - r.l), l = cadres.filter(c => {
      if (exclue(c.M) || !trouve(c.M)) return false; const L = c.r.r - c.r.l, part = Math.max(0, Math.min(r.r, c.r.r) - Math.max(r.l, c.r.l)) / Math.max(1, Math.min(w, L)), reste = ici && lieu(c) === ici;
      if (!reste && (verrou(c.M) || w > L * 1.5)) return false; const m = reste ? [30, 14, 120] : [0, 0, 24];
      return part >= (reste ? 0.3 : 0.55) && pt.x >= c.r.l - m[0] && pt.x <= c.r.r + m[0] && pt.y >= c.r.t - m[1] && pt.y <= c.r.b + m[2];
    });
    const net = c => pt.y >= c.r.t && pt.y <= c.r.b ? 1 : 0; return l.sort((a, b) => net(a) - net(b) || boiteDevant(a.M, b.M)).pop() || null;
  }
  let glisse_ = null;                 // le panneau où entrera ce qu'on glisse : { M, i }
  function survole(V, neuf) {         // pendant le geste : le panneau où l'objet est, ou ira, s'encadre. neuf : il n'y est pas encore
    glisse_ = V && neuf ? V : null; if (!doc) return; const p = V ? panneau(V.M, V.i) : null;
    doc.querySelectorAll("[data-mep-lache]").forEach(e => { if (e !== p) e.removeAttribute("data-mep-lache"); }); if (p && !p.hasAttribute("data-mep-lache")) p.setAttribute("data-mep-lache", "");
  }
  let titreTenu = null, titreMinute = 0;
  function tientTitre(e, d) {         // un objet tenu un instant sur le titre d'un onglet, d'un volet : il s'ouvre, pour qu'on puisse y lâcher l'objet
    const tenus = d.bo.ss.map(trouve), x = doc.elementsFromPoint(e.clientX, e.clientY).map(n => n.closest("[data-mepw-nav]")).find(n => n && !tenus.some(o => o && o.contains(n)));
    const q = x && entreeSous(x), p = q && !d.bo.exclue(q.M) && !verrou(q.M) ? panneau(q.M, q.i) : null, t = p && !deplie(p) ? x : null;
    if (t === titreTenu) return; clearTimeout(titreMinute); titreTenu = t; if (!t) return;
    titreMinute = setTimeout(() => {
      titreTenu = null; if (depart !== d || !t.isConnected) return;
      if (d.bo.ici && dansBoite(d.bo.ici, q.M)) passeDans(d, null);      // il était dans l'onglet qui va se fermer : il attend dans la page
      ouvre(q.M, q.i); d.bo.cadres = releve(); prepareAimants(d.bo.ss.map(trouve)); glisse(d.vu);
    }, 480);
  }
  function finGeste() { clearTimeout(titreMinute); titreTenu = null; survole(null); }
  function entrent(ss, V, avant) {    // ces objets entrent dans ce panneau, là où ils sont dans la page ; avant : etatDe(), tels qu'ils étaient au début du geste. Rend la zone
    const base = assise(V.M), Z = cree(V.M, V.i); if (!Z) return null; devoile(trouve(Z));
    const p = ss.map(photo); ss.forEach(s => metDans(s, Z)); rendu();
    ss.forEach((s, i) => { if (p[i].vu) remet(s, p[i]); ajuste(s, true); });
    const W = trouve(Z).clientWidth, u = union(ss.map(cadreEn).filter(Boolean)); if (!u) return Z;
    const dx = u.l < 0 ? -u.l : u.r > W ? Math.max(-u.l, W - u.r) : 0, dy = u.t < 0 ? -u.t : 0;      // ensemble, dans le panneau : pas par-dessus son texte, pas de côté
    if (Math.abs(dx) > 0.5 || dy > 0.5) { pousse(ss, dx, dy); rendu(); }
    if (accroches(ss)) rendu(); accordeAppareils(avant); espace(base); note(); return Z;
  }
  function place(ss, V) {             // changeBoite, pour un panneau : V, { M, i }. Rend la zone, ou rien
    const avant = etatDe(ss), vus = ss.map(trouve).every(e => e && e.offsetWidth); ouvre(V.M, V.i);
    const r = vus ? union(ss.map(s => rectPage(trouve(s)))) : null, p = panneau(V.M, V.i), q = p && p.getClientRects().length ? rectPage(p) : null;
    if (r && q && r.l < q.r && r.r > q.l && r.t < q.b + 24 && r.b > q.t) return entrent(ss, V, avant);      // il est déjà au-dessus : il y reste là où il est
    const Z = cree(V.M, V.i); if (!Z) return null; ss.forEach(s => metDans(s, Z)); rendu(); logeNeuf(ss); return Z;
  }

  /* ---------- où arrive ce qu'on ajoute ----------
     Un clic dans un onglet, un volet ou un bloc du module choisi dit où l'on veut travailler : c'est là qu'arrive ce qu'on ajoute ensuite (un module qu'on
     vient de poser ou de déplacer, lui, ne prend rien). Pareil pour un objet choisi qui y est déjà. Le panneau s'entoure d'un pointillé. */
  let visee = null;
  const vise = (M, i, sur) => { visee = { M, i, sur }; marque(); };      // sur : demandé depuis le volet de droite, c'est là que ça va, même hors de l'écran
  const enEcran = (M, i) => { const p = panneau(M, i), r = p && p.getBoundingClientRect(); if (r && r.width && (r.bottom <= 40 || r.top >= win.innerHeight - 40)) montre(p); };
  function clic(x) {                  // un simple clic dans la page, sur cet élément
    const q = entreeSous(x); visee = q && sels.length === 1 && sel === q.M && !verrou(q.M) ? q : null; marque();
  }
  const cibleAjout = () => { const p = visee && sels.length === 1 && sel === visee.M ? panneau(visee.M, visee.i) : null; return p && deplie(p) ? visee : null; };
  function pourColler(fs) {           // la zone où va ce qu'on colle : le panneau visé ou, d'un module choisi, celui qu'on voit ; un objet d'un panneau est choisi : ce panneau. Rien : la copie se pose à côté de l'original, ou dans la page
    const siens = M => fs.some(f => cleAjout(f.a) === M), k = sels.length === 1 && sorteDe(sel) && !verrou(sel) ? ouverte(sel) : -1, V = cibleAjout() || (k < 0 ? null : { M: sel, i: k });
    if (V) return siens(V.M) ? null : cree(V.M, V.i);
    const Z = sels.length === 1 && ajoutDe(sel) ? autourDe(porteurDe(sel)) : null; return !Z || (presse.cle === cle() && fs.every(f => f.a.dans === Z)) ? null : Z;
  }
  function pourClic(t, type) {        // l'outil « Texte », là où l'on clique : la zone du panneau qui est dessous, ou rien
    const b = t.closest && t.closest('mep-a[data-type="boite"]'); if (type === "separateur" || (b && !b.__mepZ)) return null;
    const q = entreeSous(t); return q && !q.nav && !verrou(q.M) ? cree(q.M, q.i) : null;
  }
  function marque() {                 // le pointillé du panneau où arrivera ce qu'on ajoute
    if (!doc) return; const V = mode === "edit" ? cibleAjout() : null, Z = !V && mode === "edit" && sels.length === 1 ? autourDe(porteurDe(sel)) : null, q = V || (Z && entreeDe(Z)), p = q && panneau(q.M, q.i);
    doc.querySelectorAll("[data-mep-vise]").forEach(e => { if (e !== p) e.removeAttribute("data-mep-vise"); }); if (p) p.setAttribute("data-mep-vise", ""); devant();
  }
  function fondDe(e) { for (; e; e = e.parentElement) { const c = win.getComputedStyle(e).backgroundColor; if (c && c !== "transparent" && !/,\s*0\)$|\/\s*0\)$/.test(c)) return c; } return "#fff"; }      // la couleur qu'on voit derrière
  function devant() {                 // ici, rien n'est poussé : un module plus haut qu'à l'arrivée sur la page (un volet ouvert) passe devant ce qui est dessous, sur la couleur de sa section, pour se lire et se régler
    const l = mode === "edit" && doc.__mwEcart ? P.aj.filter(a => a.data && a.data.pousse && /^(onglets|accordeon)$/.test(a.type)).map(a => trouve(cleAjout(a))).filter(m => m && m.offsetWidth && doc.__mwEcart(m) > 1) : [], tous = new Set();
    l.forEach(m => { for (let p = m; p; p = autour(p)) tous.add(p); const S = zoneAccroche(selecteur(hors(m))) || zoneAccroche(cleAjout(ajoutRacine(ajoutDe(selecteur(m))))); if (S && S !== doc.body) tous.add(S); const r = coque(selecteur(m)); if (r) { r.style.setProperty("--mep-voile", fondDe(m)); tous.add(r); } });
    doc.querySelectorAll("[data-mep-devant]").forEach(e => { if (!tous.has(e)) { e.removeAttribute("data-mep-devant"); e.style.removeProperty("--mep-voile"); } }); tous.forEach(e => { if (!e.hasAttribute("data-mep-devant")) e.setAttribute("data-mep-devant", ""); });
  }

  /* ---------- le volet de droite ---------- */
  const RAPIDES = [["texte", "T", "Texte"], ["image", "▣", "Image"], ["bouton", "▭", "Bouton"], ["formulaire", "✉\uFE0E", "Formulaire"], ["film", "▶\uFE0E", "Vidéo"], ["galerie", "▦", "Galerie"]];
  const dedans = Z => enfantsBoite(Z).map(x => trouve(cleAjout(x))).filter(Boolean).sort((x, y) => { const p = placeEnBoite(x), q = placeEnBoite(y); return p.t - q.t || p.l - q.l; });
  function corps(b, x, i) {           // ce que contient une entrée, dans la liste des onglets, des volets, des blocs. b : le chemin de l'entrée dans les réglages
    const S = sorteDe(sel), Z = x.z && ajoutDe(cleZ(x.z)) ? cleZ(x.z) : null, l = Z ? dedans(Z) : []; if (!S) return "";
    return sous(`Dans ${S.ce}`) + (l.length ? `<div class="fil fonds zliste" title="Un clic pour choisir l'objet et le régler">${l.map(e => { const s = selecteur(e), it = P.el[s] || {}; return `<button data-act="zoneVoir" data-s="${esc(s)}">${icone(e, 1)} ${esc(it.alias || nomDe(e))}</button>`; }).join("")}</div>`
        : `<p class="petit">Seulement son texte pour l'instant. N'importe quel objet peut y aller : le glisser de la page jusque dans ${S.ce}, ou l'ajouter ici.</p>`)
      + `<div class="outils zplus">${RAPIDES.map(r => `<button data-act="zoneAjoute" data-i="${i}" data-n="${r[0]}" title="Ajouter dans ${S.ce} : ${r[2].toLowerCase()}"><i>${r[1]}</i>${r[2]}</button>`).join("")}<button class="long" data-act="zoneCatalogue" data-i="${i}" title="Le volet « Ajouter » s'ouvre : tout ce qu'on y prend arrive dans ${S.ce}">Tout le reste : animations, composants, modèles…</button></div>`
      + (l.length ? coche(b + ".zh", "Les objets avant le texte", false, true) + (appareil === "m" ? `<div class="outils">${bouton("zoneEmpile", "Empiler ses objets", ` data-i="${i}" title="Les uns sous les autres, dans l'ordre où ils se lisent sur ordinateur"`)}</div>` : "") : "")
      + (brut(x.texte).trim() ? `<div class="outils">${bouton("zoneTexte", "Détacher le texte", ` class="long" data-i="${i}" title="Le texte devient un objet comme un autre : sa place, sa taille, ses effets se règlent à part"`)}</div>` : "");
  }
  function rangEntree() {             // en tête de « Place et taille » : l'onglet où est l'objet choisi, et de quoi l'en sortir
    const Z = boiteDe(sel), q = Z && est(Z) ? entreeDe(Z) : null; if (!q) return "";
    return `<div class="rang"><label>${sorteDe(q.M).nom}</label><span class="petit">« ${esc(titre(q.M, q.i))} »</span></div><div class="outils">${bouton("parent", `Choisir ${module(q.M)}`)}${bouton("sortBoite", `Sortir ${sorteDe(q.M).du}`)}</div>`;
  }
  function detache(i) {               // le texte d'une entrée devient un objet « texte », à la même place, avec la même allure
    const M = sel, x = entrees(ajoutDe(M))[i]; if (!x) return; ouvre(M, i); const S = ajoutDe(M).type === "blocs" ? miens(trouve(M), ".mepw-bloc-x")[i] : panneau(M, i), cs = S && win.getComputedStyle((x.z && S.querySelector(".mepw-x")) || S); if (!cs) return;
    const html = x.texte, fs = Math.round(parseFloat(cs.fontSize) * 10) / 10, lh = cs.lineHeight === "normal" ? undefined : +(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2), c = { color: enHex(cs.color), font: cs.fontFamily }; if (/center|right|justify/.test(cs.textAlign)) c.align = cs.textAlign;
    const Z = cree(M, i), id = nouvelId(), s = cleZ(id), haut = !x.zh, g = { x: 0, y: 0, w: trouve(Z).clientWidth || 300, acc: "g", fs }; if (lh) g.lh = lh; x.texte = "";
    P.aj.push({ id, dans: Z, type: "texte", data: { html } }); P.el[s] = { d: copie(g), m: copie(g), c, nom: TYPES.texte }; suitPartage(s); rendu();
    ["d", "m"].forEach(q => surAppareil(q, () => { const l = lecture(Z).filter(y => y !== s); logeTous([s], { ordre: haut ? [s].concat(l) : l.concat(s) }); }));
    sel = s; sels = [s]; rendu(); valide(); peint(); dit("Ce texte est maintenant un objet comme un autre : il se déplace, se règle et s'anime à part");
  }
  const empile = Z => enVue(Z, () => {      // sur téléphone : les objets d'une entrée les uns sous les autres, dans l'ordre où ils se lisent sur ordinateur. Rend faux s'il n'y a rien à empiler
    const b = trouve(Z), W = b && b.clientWidth, l = enfantsBoite(Z).filter(a => a.type !== "separateur").map(a => ({ a, k: cleAjout(a), px: 0, py: 0 })).filter(x => trouve(x.k) && P.el[x.k] && !(P.el[x.k].m || {}).hide); if (!l.length || !W) return false;
    const R = boitesOrdi(b, l, placeEnBoite); l.forEach(x => { if (remplit(x.a) && !P.el[x.k].grp) { const g = P.el[x.k].m = P.el[x.k].m || {}; g.w = W; g.acc = "g"; delete g.wl; } }); rendu();
    const o = Groupes.empile(l.map((x, i) => ({ s: x.k, b: R[i] })), { W, large: W, y: 0, trou: TROU, mesure: placeEnBoite, boite: pileBoite }); if (!o) return false;
    rendu(); accroches(l.map(x => x.k)); rendu(); mesure(); note(); return true;
  });
  const FAITS = {
    zoneVoir: ev => { const e = trouve(ev.currentTarget.dataset.s); if (e) { survol = null; choisit(e, false, true); montre(e); } },
    zoneAjoute: ev => { const { i, n } = ev.currentTarget.dataset; ouvre(sel, +i); vise(sel, +i, true); enEcran(sel, +i); NOUVEAUX[n](); },
    zoneCatalogue: ev => { const i = +ev.currentTarget.dataset.i; ouvre(sel, i); vise(sel, i, true); enEcran(sel, i); if (document.body.classList.contains("sans-gauche")) document.querySelector("#replier").click(); document.querySelector('#onglets [data-v="ajouter"]').click(); dit(`Ce que tu ajoutes maintenant arrive dans ${mot(sel, i, "le")}`, 6000); },
    zoneTexte: ev => detache(+ev.currentTarget.dataset.i),
    zoneEmpile: ev => { const i = +ev.currentTarget.dataset.i, x = entrees(ajout())[i], Z = x && x.z ? cleZ(x.z) : null; if (!Z) return; ouvre(sel, i); if (!empile(Z)) { dit("Rien à empiler ici"); return; } valide(); peint(); dit("Objets empilés pour le téléphone"); },
  };

  /* ---------- les calques ---------- */
  const enOrdre = (M, l) => { const a = ajoutDe(M), z = entrees(a).map(x => x.z); return l.slice().sort((p, q) => z.indexOf(p.getAttribute("data-id")) - z.indexOf(q.getAttribute("data-id"))); };      // les zones d'un module, dans l'ordre de ses entrées
  function choisitEntree(e) {         // la ligne d'un onglet, dans les calques : il s'ouvre dans la page, et son module est choisi
    const q = entreeDe(selecteur(e)); if (!q) return; ouvre(q.M, q.i); ouverts[q.M + "|items"] = q.i; choisit(trouve(q.M), false, true); vise(q.M, q.i);
  }

  const CSS = 'html.mep-edit .mepw-z>mep-a[data-type="boite"]{outline:0!important}html.mep-edit .mepw-z>mep-a[data-type="boite"]::before{content:none!important}'
    + "html.mep-edit [data-mep-vise]{outline:1.5px dashed #9781ff;outline-offset:3px}html.mep-edit [data-mep-lache]{outline:3px solid #9781ff;outline-offset:3px;background-image:linear-gradient(#9781ff1f,#9781ff1f)}"
    + "html.mep-edit :is(mep-a,mep-s,section,header,footer)[data-mep-devant]{z-index:900!important}html.mep-edit .mepw[data-mep-devant]{background-color:var(--mep-voile)}"
    + "html.mep-edit :is(.mepw-ong-c,.mepw-acc-c):empty{min-height:64px!important;position:relative}"
    + "html.mep-edit :is(.mepw-ong-c,.mepw-acc-c):empty::before{content:'Glisser ou ajouter ici n’importe quel objet';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;text-align:center;font:400 13px/1.35 system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#fff;text-shadow:0 0 5px #0b0a10,0 0 2px #0b0a10;opacity:.85;pointer-events:none}";

  return { SORTES, est, miens, sorteDe, moduleDe, entreeDe, entrees, autourDe, zonesDe: zonesDe_, titre, mot, nom, le, du, son, module, duModule, hors, cache, coque, panneau, panneaux, deplie, ouvre, ouverte, devoile, enVue, mesure, cree, suitNoms, menage, note, assise, espace, logeTous, logeNeuf, logeBloc, apres, suite,
    releve, aimants: aimants_, sous: panneauSous, lieu, survole, tientTitre, finGeste, entrent, place, clic, vise, cibleAjout, pourColler, pourClic, marque, corps, rangEntree, empile, enOrdre, choisitEntree, FAITS, CSS, get glisse() { return glisse_; } };
})();
