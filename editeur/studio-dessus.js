/* Origami Atelier : ce qui se pose sur une photo du Studio photo : textes, formes, images (un logo, une signature, une autre photo). Les mêmes objets que sur un film (studio-textes.js), sans rien qui dure.
   Dans la recette : r.sur = [objets], du plus loin au plus près. Leur place et leur taille se comptent en parts de l'image finie, marge comprise : ils suivent quand on la sort plus petite.
     Une image posée : { g: "image", s: sa source, n: son nom, r: sa recette à elle (cadre, couleurs, bords, retouches : tout le studio) } ; s vaut « m:<clé> » pour un média du site, « r:<nom> » pour une copie gardée sur cet ordinateur.
   StudioDessus.pose(m, surface, r.sur, L, H) → la surface avec tout ce qui est posé dessus (m.rendre s'en sert) ; m.posee(s) lui donne les images.
   StudioDessus.outil(E, S, A, o) → l'outil « Textes » du studio, et ce qu'il faut à la vue pour prendre les objets à la souris.
   Ce qui vient de l'ordinateur est gardé à côté (dans le dossier du site, « travail/images », ou dans la mémoire du navigateur), pour qu'un brouillon le retrouve ; l'enregistrement sur le site met aussi ces images dans « Fichiers ». */
"use strict";
const StudioDessus = (() => {
  const TX = StudioTextes, copie = o => JSON.parse(JSON.stringify(o)), borne = (v, a, b) => Math.max(a, Math.min(b, v)), r4 = x => Math.round(x * 1e4) / 1e4;
  const nu = i => { for (const k of ["in", "out", "bo", "de", "d"]) delete i[k]; return i; };      // une photo ne bouge pas
  function pose(m, film, sur, L, H) {
    const P = { t: sur.map(i => Object.assign({}, i, { de: 0, d: 1e9 })) }; return TX.pose(m, film, { pl: { P }, t: 1, sur: sur.filter(i => i.g === "image").map(i => ({ x: { c: { id: i.id } }, img: m.posee && m.posee(i.s) })) }, L, H, { max: Math.min(8192, m.max) });
  }

  /* ---------- les images venues de l'ordinateur, gardées pour les brouillons ---------- */
  const DISQUE = window.ATELIER_DISQUE, LA = "travail/images";
  const base = (geste, mode) => new Promise((ok, non) => { const o = indexedDB.open("mep-studio", 1); o.onupgradeneeded = () => o.result.createObjectStore("images", { keyPath: "n" }); o.onerror = () => non(o.error); o.onsuccess = () => { const t = o.result.transaction("images", mode || "readonly"), r = geste(t.objectStore("images")); t.oncomplete = () => { o.result.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { o.result.close(); non(t.error || new Error("place insuffisante")); }; }; });
  const GARDE = DISQUE ? {
    pose: (n, f) => DISQUE.ecrit(LA + "/" + n, f), lit: n => DISQUE.lit(LA + "/" + n), noms: async () => (await DISQUE.liste(LA)).map(f => f.nom), retire: n => DISQUE.retire(LA + "/" + n),
  } : {
    pose: (n, f) => base(b => b.put({ n, f }), "readwrite"), lit: async n => { const x = await base(b => b.get(n)); return x && x.f || null; }, noms: () => base(b => b.getAllKeys()), retire: n => base(b => b.delete(n), "readwrite"),
  };
  const quand = n => parseInt((/^([0-9a-z]+)-/.exec(n) || [])[1], 36) || 0;      // son nom commence par l'heure où elle est arrivée
  async function trie(brouillons) { try { for (const n of await GARDE.noms()) if (Date.now() - quand(n) > 2 * 864e5 && !brouillons.includes("r:" + n)) await GARDE.retire(n); } catch (e) { console.warn("images posées", e); } }      // celles dont plus aucun brouillon ne se sert s'en vont

  let presse = null;                  // l'objet copié (⌘C), à coller ici ou sur une autre image

  /* o : { volet, autres() : combien d'autres images ouvertes, surAutres(geste, nom), entre(id) : retoucher l'image posée, dedans() : y est-on ? } */
  function outil(E, S, A, o) {
    const m = E.m, V = () => E.V, M = xpMedias, sources = new Map(); let sel = null, de = null;
    const liste = () => E.r().sur || [], objet = () => sel && liste().find(i => i.id === sel) || null;

    /* ---------- les images posées : les charger, les retrouver ---------- */
    function charge(k, s) {           // s : d'où elle vient, quand on vient de la choisir
      let e = sources.get(k); if (e && (e.img || e.pr)) return e.pr || Promise.resolve(e); e = { k, nom: s && s.nom || "", img: null, l: 1, h: 1, pr: null, rate: "" }; sources.set(k, e);
      e.pr = (async () => {
        try {
          let f = null; const c = k.slice(2); if (s) f = await s.lis(); else if (k[0] === "m") { const x = M.media(c); if (!x) throw new Error("cette image n'est plus sur le site"); e.nom = x.titre; f = await A.deMedia(x).lis(); } else { f = await GARDE.lit(c); if (!f) throw new Error("cette image n'est plus sur cet ordinateur"); }
          const t = await StudioMoteur.lisImage(f, Math.min(m.max, 4096), 14e6); if (S.fini) return e; e.l = t.width; e.h = t.height; e.img = m.image(t, t.width, t.height); t.width = t.height = 1;
        } catch (x) { e.rate = A.raison(x); console.warn("image posée", k, x); } e.pr = null; return e;
      })(); return e.pr;
    }
    const dites = new Set(); m.posee = k => { const e = sources.get(k); if (e) return e.img; charge(k).then(x => { if (S.fini) return; if (x.img) V().peint(); else if (!dites.has(k)) { dites.add(k); E.dit(`Une image posée sur la photo manque : ${x.rate}`, 9000); } }); return null; };
    const fondDe = r => { const f = r.suj && r.suj.fond; return f && f.g === "image" && f.s || ""; };
    async function prepare(r, calme) { // tout ce qu'il faut pour sortir la photo : ses images, ses polices, leurs retouches
      if (fondDe(r)) await charge(fondDe(r)); for (const i of r.sur || []) if (i.g === "image" && i.r && i.r.suj) { const e = await charge(i.s); if (fondDe(i.r)) await charge(fondDe(i.r)); if (e && e.img) await StudioSujet.prepare(m, e.img, i.r.suj); }
      const l = r.sur || [], f = fondDe(r); if (f && !(sources.get(f) || {}).img && !calme) throw new Error(`il manque l'image « ${r.suj.fond.n || "du fond"} », derrière le sujet : la remplacer ou changer de fond`); if (!l.length) return; await Promise.all([TX.polices(l, () => { if (!S.fini) V().peint(); }), ...l.filter(i => i.g === "image").map(i => charge(i.s))]); for (const i of l) if (i.g === "image" && i.r && i.r.rep) { const e = sources.get(i.s); if (e && e.img) await StudioRepare.prepare(m, e.img, i.r.rep); }
      const manque = l.filter(i => i.g === "image" && !(sources.get(i.s) || {}).img); if (manque.length && !calme) throw new Error(`il manque l'image « ${manque[0].n || "posée dessus"} », posée sur la photo : la remplacer ou la retirer`);
    }
    function allege(r) {              // les images posées que la photo ouverte n'utilise plus
      if (sources.size < 12) return; const la = new Set((r.sur || []).map(i => i.s).concat(fondDe(r), (r.sur || []).map(i => i.r ? fondDe(i.r) : ""))); for (const [k, e] of sources) if (!la.has(k) && e.img && sources.size > 8) { m.oublie(e.img); sources.delete(k); }
    }

    /* ---------- où sont les objets ---------- */
    const dims = r => { const i = E.img(), [l, h] = StudioGeo.taille(i.l, i.h, StudioGeo.complet(r.cadre)), d = m.dims(l, h, r.bord || null); return [d.l, d.h]; }, imgDe = i => i.g === "image" ? (sources.get(i.s) || {}).img : null;
    function clarteSous(i) {          // de 0 à 255 : la lumière de la photo, là où le texte se pose
      try { const r = copie(E.r()); delete r.sur; const [L, H] = dims(r), c = document.createElement("canvas"), b = TX.boite(i, L, H), s = m.rendre(E.img(), r, { l: 160 }); c.width = 48; c.height = 32; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(s, 0, 0, 48, 32); const l = borne(b.l / L, .1, 1), h = borne(b.h / H, .1, 1), d = g.getImageData(Math.round(borne(TX.val(i, "x") - l / 2, 0, .9) * 48), Math.round(borne(TX.val(i, "y") - h / 2, 0, .9) * 32), Math.max(1, Math.round(l * 48)), Math.max(1, Math.round(h * 32))).data; let n = 0; for (let k = 0; k < d.length; k += 4) n += d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; return n / (d.length / 4); } catch (e) { return 0; }
    }

    /* ---------- l'établi des outils du film, tendu à la photo ---------- */
    const P = () => ({ c: [], s: [], f: {}, t: liste() }), fige = () => E.fige(), montre = () => E.P.montre("textes");
    function met(N, nom, suite) { E.change(r => { if (N.t.length) r.sur = N.t; else delete r.sur; }, nom, suite); }
    function choisit(s) { sel = s && s.g === "t" ? s.id : null; if (sel || E.P.outil() === "textes") montre(); V().peint(); }
    function ajoute(i, nom) {
      nu(i); if (!E.img()) return; if (i.g === "texte" && !["coul", "deg", "cont", "halo", "creux"].some(k => i[k]) && (!i.fond || /^(trait|barre)$/.test(i.fond)) && clarteSous(i) > 165) { i.coul = "#0b0a10"; delete i.omb; if (i.suite && i.suite.coul) i.suite.coul = "#4b3bb0"; }      // un titre blanc ne se lit pas sur une image claire
      for (let n = 0; n < 8 && liste().some(j => Math.abs(TX.val(j, "x") - TX.val(i, "x")) < .02 && Math.abs(TX.val(j, "y") - TX.val(i, "y")) < .02); n++) { const y = TX.val(i, "y"); i.y = r4(y > .6 ? y - .12 : y + .12); if (i.g !== "texte") i.x = r4(TX.val(i, "x") + .04); }      // pas juste par-dessus le précédent
      const N = copie(P()); N.t.push(i); sel = i.id; met(N, nom || (i.g === "texte" ? "Ajouter un texte" : i.g === "forme" ? "Ajouter une forme" : `Poser « ${i.n} »`)); F.polices(); montre(); o.volet.scrollTop = 0; V().peint();
      if (i.g === "texte") { const z = o.volet.querySelector("textarea"); if (z) { z.focus({ preventScroll: true }); z.select(); } } else S.clavier();
    }
    async function source(s) {        // une image choisie : sa clé, une fois chez la carte graphique ; rien si elle ne s'ouvre pas
      let k = "", f = null; if (s.media && s.media.k) k = "m:" + s.media.k; else { f = await s.lis(); k = `r:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${(/\.(\w{2,5})$/.exec(f.name || "") || [, (f.type || "image/png").split(/[/+]/)[1]])[1].toLowerCase()}`; }
      const e = await charge(k, Object.assign({}, s, f ? { lis: async () => f } : null)); if (!e.img) { sources.delete(k); E.dit(`« ${s.nom} » ne s'ouvre pas : ${e.rate}`, 8000); return null; } if (f) GARDE.pose(k.slice(2), f).catch(x => console.warn("image posée, sans copie", x)); return { k, e, nom: s.nom };
    }
    async function poseImages(l, ou) { // des images par-dessus la photo ; ou : [x, y], là où on les a lâchées
      const faites = []; S.attente("L'image arrive…"); try { for (const s of l) { const x = await source(s); if (x) faites.push(x); } } finally { S.attente(""); } if (S.fini || !E.img()) return 0;
      const [L, H] = dims(E.r()); faites.forEach((x, n) => { const c = Math.min(1, .45 * H / (.42 * L * x.e.h / x.e.l)); ajoute({ id: TX.idNeuf(), g: "image", s: x.k, n: x.nom, x: ou ? r4(borne(ou[0] + n * .04, 0, 1)) : .5, y: ou ? r4(borne(ou[1] + n * .04, 0, 1)) : .5, l: r4(.42 * c) }); }); return faites.length;
    }
    const cherche = (titre, corps, suite) => A.cherche(Object.assign(Object.create(S), { ajoute: suite }), titre, corps, [["image", "Une image du site", "fort"]], "image/*");
    const surT = (fn, nom) => { const N = copie(P()), i = N.t.find(j => j.id === sel); if (!i || fn(i, N) === false) return; met(N, nom); montre(); V().peint(); };
    const F = {
      photo: 1, volet: o.volet, get V() { return V(); }, P_: () => E.P, P, copie, dit: E.dit, fige, sel: () => sel ? { g: "t", id: sel } : null, clipX: () => null, source: k => sources.get(k), nomDe: k => (liste().find(i => i.s === k) || {}).n || (sources.get(k) || {}).nom || "Image", ditHeure: () => "", court: () => "", temps: () => 0, pl: () => ({ tout: 4, duree: 4, l: [] }), dureeVoulue: () => 4,
      autres: () => o.autres(), pose: (P0, N, nom, suite) => met(N, nom, suite), polices: () => F.policesDe(liste()), policesDe: l => TX.polices(l, () => { if (!S.fini) { V().peint(); } }), choisit, ajouteObjet: ajoute, place: (i, x, y) => TX.colle(i, x, y, ...dims(E.r()), imgDe(i)), vignetteTexte: (c, i, forme) => TX.vignette(m, c, nu(Object.assign({}, i)), forme), voirAnim() {},
      montreEssai(e) { if (!e && V().essai && V().essai.essai_) { V().essai = null; V().peint(); } },
      essaieObjet(i) { const r = Object.assign({}, E.r()), l = liste(), n = nu(copie(i)), j = l.findIndex(x => x.id === n.id); r.sur = l.slice(); if (j < 0) r.sur.push(n); else r.sur[j] = n; r.essai_ = 1; V().essai = r; V().peint(); F.policesDe([n]); },
      gestes: {
        double: () => surT((i, N) => { const c = Object.assign(copie(i), { id: TX.idNeuf(), x: r4(TX.val(i, "x") + .03), y: r4(TX.val(i, "y") + .04) }); N.t.splice(N.t.indexOf(i) + 1, 0, c); sel = c.id; }, "Dupliquer"), retire: () => { surT((i, N) => { N.t.splice(N.t.indexOf(i), 1); }, "Retirer"); sel = null; montre(); V().peint(); S.clavier(); },
        incruste: () => cherche("Poser une image", "Un logo, une signature, une autre photo : on la glisse et on l'agrandit sur l'image.", l => poseImages(l)), retoucheObjet: () => o.entre(sel),
        derriere: async () => { const id = sel, i = objet(); if (!i) return; if (!i.der && o.sujet && !await o.sujet()) return; sel = id; surT(j => { if (j.der) delete j.der; else j.der = 1; }, i.der ? "Devant le sujet" : "Derrière le sujet"); },
        changeObjet: () => { const id = sel; cherche("Remplacer", "L'autre image prend sa place, avec les mêmes bords et les mêmes couleurs.", async l => { S.attente("L'image arrive…"); const x = await source(l[0]).finally(() => S.attente("")); if (!x || S.fini) return; sel = id; surT(i => { i.s = x.k; i.n = x.nom; if (i.r) { delete i.r.cadre; delete i.r.rep; delete i.r.loc; delete i.r.suj; if (!Object.keys(i.r).length) delete i.r; } }, "Remplacer"); }); },
        partout: () => { const i = objet(); if (!i) return; const n = o.surAutres(r => { r.sur = (r.sur || []).concat(Object.assign(copie(i), { id: TX.idNeuf() })); }, "Posé aussi ici"); E.dit(`Posé aussi sur ${n > 1 ? `les ${n} autres images ouvertes` : "l'autre image ouverte"}`, 5000); },
      },
    };
    const O = StudioOutils(F);

    /* ---------- à la souris, sur la photo ---------- */
    const vue = {
      boites() { if (!E.img() || o.dedans() || !liste().length) return []; const r = E.r(), [L, H] = dims(r), la = E.P.outil() === "textes"; return liste().filter(i => !i.off).map(i => { const b = TX.boite(i, L, H, imgDe(i)); return { id: i.id, x: b.x / L, y: b.y / H, l: b.l / L, h: b.h / H, a: b.a || 0, on: la && i.id === sel, cotes: i.g === "image" ? 0 : 1, haut: i.g === "forme" ? 1 : 0 }; }); },
      prendBoite(id) { if (id) choisit({ g: "t", id }); else if (sel) choisit(null); },
      poseBoite(id, q, suite) { if (!de || de.suite !== suite) de = { suite, P: copie(P()) }; const b = de.P.t.find(i => i.id === id), N = copie(de.P), i = N.t.find(j => j.id === id); if (!b) return; const [L, H] = dims(E.r()); if (q.h != null) q = Object.assign({}, q, { h: q.h * H }); met(N, TX.tire(b, i, q, L), suite); },
      ouvreBoite(id) { choisit({ g: "t", id }); const i = objet(); if (!i) return; if (i.g === "texte") { const z = o.volet.querySelector("textarea"); if (z) { z.focus(); z.select(); } } else if (i.g === "image") o.entre(id); },
    };
    function decale(x, y) { const i = objet(); if (!i) return false; const N = copie(P()), j = N.t.find(k => k.id === sel), [L, H] = dims(E.r()); j.x = r4(TX.val(j, "x") + x / V().R.l); j.y = r4(TX.val(j, "y") + y / V().R.h); void L; void H; met(N, "Déplacer", "fleche" + sel); return true; }      // un point de l'écran à la fois
    function touche(ev, c) {          // c : ⌘ est tenue ; rend vrai si la touche était pour l'objet choisi
      const k = ev.key.toLowerCase(); if (c && k === "v" && presse && presse.t > entree) { const i = copie(presse.i); i.id = TX.idNeuf(); if (presse.de === E.cle()) { i.x = r4(TX.val(i, "x") + .03); i.y = r4(TX.val(i, "y") + .04); } const N = copie(P()); N.t.push(i); sel = i.id; met(N, "Coller"); F.polices(); montre(); V().peint(); return true; }
      if (!objet() || E.P.outil() !== "textes") return false; if (c) { if (k === "c" || k === "x") { presse = { i: copie(objet()), de: E.cle(), t: Date.now() }; if (k === "x") F.gestes.retire(); else E.dit("Copié : ⌘V le colle ici, ou sur une autre image", 3000); return true; } if (k === "d") { F.gestes.double(); return true; } return false; }
      if (k === "backspace" || k === "delete") { F.gestes.retire(); return true; } if (k === "escape") { choisit(null); return true; } if (k === "enter" && objet().g !== "forme") { vue.ouvreBoite(sel); return true; } if (/^arrow/.test(k)) { const d = ev.shiftKey ? 10 : 1; return decale({ arrowleft: -d, arrowright: d }[k] || 0, { arrowup: -d, arrowdown: d }[k] || 0); } return false;
    }
    const W = S.D.defaultView || window, retour = () => { entree = Date.now(); }; let entree = 0; W.addEventListener("focus", retour); S.adieux.push(() => { W.removeEventListener("focus", retour); sources.forEach(e => { if (e.img) m.oublie(e.img); }); TX.oublie(m); });      // on revient d'une autre appli : ce qu'on y a copié passe avant

    async function surSite(r) {       // avant d'enregistrer sur le site : les images venues de l'ordinateur y vont aussi, pour que la retouche se rouvre partout ; rend combien
      const tous = (r.sur || []).filter(i => i.g === "image").concat([r, ...(r.sur || []).map(i => i.r)].filter(x => x && fondDe(x)).map(x => x.suj.fond)), ks = [...new Set(tous.filter(i => i.s[0] === "r").map(i => i.s))]; if (!ks.length || !M.peut()) return 0; const l = []; for (const k of ks) { const f = await GARDE.lit(k.slice(2)), n = tous.find(i => i.s === k).n || "Image posée"; if (!f) throw new Error(`« ${n} » n'est plus sur cet ordinateur`); l.push({ fichier: new File([f], `${A.nomFichier(n)}.${k.split(".").pop()}`, { type: f.type }), fiche: { nom: n } }); }
      const x = await M.importe(l, { suite: true }); ks.forEach((k, n) => { const c = x.par[n]; if (!c) throw new Error(x.rates[0] ? x.rates[0].raison : "le site n'a pas pris l'image posée dessus"); const e = sources.get(k); if (e && !sources.has("m:" + c)) { sources.set("m:" + c, e); sources.delete(k); } tous.forEach(i => { if (i.s === k) i.s = "m:" + c; }); }); return ks.length;
    }
    const uneImage = suite => cherche("Une image derrière le sujet", "Un décor, un ciel, une affiche : elle prend la place du fond.", async l => { S.attente("L'image arrive…"); const x = await source(l[0]).finally(() => S.attente("")); if (x && !S.fini) suite(x.k, x.nom); });
    const nomDe = k => (sources.get(k) || {}).nom || "Image";
    return { uneImage, nomDe, ajoute, outil: O.outils.textes, traces: O.traces, lis: O.lis, ecris: O.ecris, borneDe: O.borneDe, clic: O.clic, champ: O.champ, essaie: O.essaie, ouverts: O.ouverts, vue, touche, prepare, allege, poseImages, surSite, source: k => sources.get(k), choisi: () => sel, oublie: () => { sel = null; } };
  }
  return { pose, outil, trie, nu };
})();
