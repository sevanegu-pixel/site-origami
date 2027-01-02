/* Origami Atelier : le Studio vidéo, pour couper, recadrer, assembler des vidéos et y poser des textes, sans quitter l'appli. Il s'ouvre dans la grande fenêtre des ateliers (voir ateliers.js), et rien ne vient du web.
   StudioVideo.monte(S, A) : S est la séance de l'atelier ; A, ce qu'ateliers.js prête.
   Le film est un projet P (voir studio-film.js) : { f: le film, c: [les morceaux], t: [textes et images posés], s: [les sons] }. Les vidéos d'origine ne changent jamais.
   Tout changement passe par pose(avant, apres, nom, suite) : les textes et les sons suivent le morceau qu'ils accompagnent (suis), les morceaux prennent la forme du film (accorde), et c'est un pas de plus dans « Annuler ».
   Les pièces : la vue (studio-vue.js), le volet (studio-panneaux.js, studio-outils.js, et studio-detourer.js pour « Détourer »), la ligne de temps (studio-temps.js), le moteur de film (studio-film.js), ce qu'on entend (studio-son.js). */
"use strict";
const StudioVideo = (() => {
  const BROUILLON = "mep-film-brouillon", attends = ms => new Promise(r => setTimeout(r, ms)), copie = o => JSON.parse(JSON.stringify(o)), VI = StudioVitesse, borne = (v, a, b) => Math.max(a, Math.min(b, v)), pair = n => Math.max(2, Math.round(n / 2) * 2), r4 = v => Math.round(v * 1e4) / 1e4, r5 = v => Math.round(v * 1e5) / 1e5;
  const lisB = () => { try { return JSON.parse(localStorage.getItem(BROUILLON)); } catch (e) { return null; } };
  let presse = null, compteur = 0;    // presse : ce qu'on a copié, à coller
  const neuf = k => k + Date.now().toString(36) + (compteur++).toString(36);

  function monte(S, A) {
    const D = S.D, W = D.defaultView || window, M = xpMedias, scene_ = S.q(".at-scene"); scene_.classList.add("st", "film"); S.R.classList.add("at-studio");
    scene_.insertAdjacentHTML("afterbegin", `<nav class="st-rail" aria-label="Outils"></nav><aside class="st-volet" aria-label="Réglages"></aside><div class="st-milieu"><div class="st-hote"></div></div><div class="st-temps" aria-label="Ligne de temps"></div><div class="st-menu" hidden></div>`);
    const q = s => scene_.querySelector(s), menu = q(".st-menu"), volet = q(".st-volet"), m = StudioMoteur.ouvre(), sources = new Map(), source = n => { const x = sources.get(n); return x && x.S || null; }, F = StudioFilm.film(m, source), ec = StudioSon.ecoute();
    m.surPerte = () => S.meurt();
    let P = { f: {}, c: [], t: [], s: [] }, pl = StudioFilm.plan(P), faits = [{ P, nom: "" }], rang = 0, suiteF = null, T = 0, sel = null, scene = null, enMarche = null, encore = false, jeton = 0, vueT = null, joue = null, essai = null, roulis = 0, sort = false, garde = null, gardeP = JSON.stringify(P), premiere = null, taille0 = [1920, 1080], dernier = "", minuteB = 0, minuteV = 0, appuye = false, capture = false, jonction = null, attendJ = null, gesteT = 0, minuteD = 0, cleD = "", prepare_ = false, vifVu = "", minuteR = 0;

    /* ---------- où l'on est ---------- */
    const ditHeure = t => TT.ditHeure(t), nomDe = n => (sources.get(n) || {}).nom || n || "";
    function clipA(t) { const l = StudioFilm.morceaux(pl, t); return l.length < 2 ? l[0] || null : t - l[1].de > l[0].ts / 2 ? l[1] : l[0]; }
    function clipX() { if (sel && sel.g === "c") { const x = pl.l.find(y => y.c.id === sel.id); if (x && T >= x.de - 1e-6 && T <= x.a + 1e-6) return x; } return clipA(Math.min(T, Math.max(0, pl.duree - 1e-4))); }      // le morceau choisi s'il est sous le curseur, sinon celui qui s'y trouve
    const objet = () => sel && sel.g === "t" ? P.t.find(i => i.id === sel.id) || null : null, dansScene = id => scene && (scene.l.concat(scene.sur || []).find(e => e.x.c.id === id) || {}).img || null;
    function vise() {                 // ce que règlent « Filtres », « Recadrer », « Effets »… : l'image posée qu'on a choisie, sinon le morceau sous le curseur
      const i = objet(); if (i && (i.g === "image" || i.g === "video") && dansScene(i.id)) return { i, r: i.r || {}, img: dansScene(i.id) }; const x = clipX(); return x ? { x, c: x.c, r: x.c.r || {}, img: dansScene(x.c.id) } : null;
    }
    const estLibre = v => !!(v.i || P.f.libre || v.c.entier), naturel = S_ => S_ && S_.l ? S_.l / S_.h : 16 / 9, tourneR = (S_, c) => { const [a, b] = StudioGeo.tourne(S_.l, S_.h, c); return a / b; }, rapport = (S_, r) => { const c = StudioGeo.complet(r && r.cadre); return tourneR(S_, c) * c.l / c.h; };

    /* ---------- l'établi : ce que la vue, le volet et la ligne de temps demandent ---------- */
    const E = {
      m, S, copie, dit: (t, ms, g) => S.dit(t, ms, g), question: o => A.question(S, o), occupe: () => !!joue || sort || capture || !!enMarche, cle: () => { const v = vise(); return v ? (v.i || v.c).id : 0; }, court: s => TT.court(s), ditHeure,
      P: () => P, pl: () => pl, source, nomDe, temps: () => T, sel: () => sel, clipX, taille: () => taille0, ips, V: null, volet, longS: c => TT.longS(c), enLecture: () => !!joue, calme: () => !joue && !sort && !capture && !enMarche,
      img: () => { const v = vise(); return v && v.img || null; }, pret: () => !!scene && !!pl.l.length,
      r() {                           // la recette, avec le cadre tel qu'il est à cet instant quand il bouge
        const v = vise(); if (!v) return {}; if (v.i) return v.r; const c = v.c, t = c.mv && c.mv.t, fixe = Pa && Pa.outil() === "recadrer" && t !== "points", cadre = t && !fixe ? StudioFilm.bouge(c, borne(T - v.x.de, 0, v.x.d), v.r.cadre, v.img) : v.r.cadre;
        if (estLibre(v)) return cadre === v.r.cadre ? v.r : Object.assign({}, v.r, { cadre }); return Object.assign({}, v.r, { cadre: Object.assign({}, cadre || { auto: 1 }, { r: P.f.r || 0 }) });
      },
      recadre_: () => { const v = vise(); return !!v && (!!(v.r.cadre && !v.r.cadre.auto) || !!(v.c && (v.c.entier || v.c.mv && v.c.mv.t))); }, forme_: () => { const v = vise(); return v && !v.i ? P.f.libre ? 0 : P.f.r || 0 : v && v.r.cadre && v.r.cadre.r || 0; },
      bouge: oui => { if (!oui) E.fige(); }, fige: () => { suiteF = null; },
      change(fn, nom, suite) {
        const v = vise(); if (!v || !v.img) return; const N = copie(P), id = (v.i || v.c).id, o = (v.i ? N.t : N.c).find(y => y.id === id), r = o.r || {}, c0 = r.cadre ? copie(r.cadre) : null; fn(r); Pa.nettoie(r);
        if (v.c && r.cadre && !estLibre(v)) delete r.cadre.r; if (v.c && r.cadre && StudioGeo.neutre(r.cadre) && !r.cadre.vide) delete r.cadre; if (Object.keys(r).length) o.r = r; else delete o.r; const c1 = r.cadre || null;
        if (v.c && JSON.stringify(c0) !== JSON.stringify(c1)) cadreChange(N, o, v, c0, c1); pose(P, N, nom, suite);
      },
      fini: () => Pa.montre("morceau"),
      film(o) {                       // le film entier, à cet instant, tel que la vue le demande
        if (sort || !scene) return null; let c; const v = o.essai && vise();
        if (essai) c = essai.rend(o.l, o.h, (performance.now() - essai.t0) / 1000); else c = F.compose(scene, o.l, o.h, { essai: !v ? null : v.i ? { t: Object.assign({}, v.i, { r: o.essai }), u: borne(scene.t - v.i.de, 0, v.i.d) } : { id: v.c.id, r: o.essai }, nu: o.nu, seul: o.seul, alerte: o.alerte });
        if (!c) return null; const t = F.montre(essai ? VIDE : scene, c, { nu: o.nu }); F.rends(c); return t;
      },
      cadreImage(l, h) { const v = vise(); if (!v || !v.i) return null; const b = StudioTextes.boite(v.i, l, h, v.img); return { x: b.x - b.l / 2, y: b.y - b.h / 2, l: b.l, h: b.h }; },
      boites() {
        if (!scene || essai) return []; const [L, H] = taille0, t = scene.t; return (SJ.actif() ? SJ.vue.boites() : []).concat(P.t.filter(i => !i.off && t >= i.de - 1e-6 && t < i.de + i.d).map(i => { const b = StudioTextes.boite(i, L, H, dansScene(i.id)); return { id: i.id, x: b.x / L, y: b.y / H, l: b.l / L, h: b.h / H, a: b.a || 0, on: !!sel && sel.g === "t" && sel.id === i.id, cotes: i.g === "texte" || i.g === "forme" ? 1 : 0, haut: i.g === "forme" ? 1 : 0 }; }));
      },
      prendBoite(id) { if (id === "sujet") return; if (id) choisit({ g: "t", id }); else if (sel && sel.g === "t") choisit(null); },
      poseBoite(id, o, suite) {       // les mesures se comptent depuis l'objet tel qu'il était au début du geste
        if (id === "sujet") { SJ.vue.poseBoite(id, o, suite); return; }
        if (!boiteDe || boiteDe.suite !== suite) boiteDe = { suite, P, i: P.t.find(i => i.id === id) }; const b = boiteDe.i, N = copie(boiteDe.P), i = N.t.find(y => y.id === id); if (!b || !i) return; const [L, H] = taille0; if (o.h != null) o = Object.assign({}, o, { h: o.h * H }); pose(boiteDe.P, N, StudioTextes.tire(b, i, o, L), suite);
      },
      ouvreBoite(id) { if (id === "sujet") return; choisit({ g: "t", id }); const i = objet(); if (i && i.g === "texte") { Pa.montre("textes"); const z = volet.querySelector("textarea"); if (z) { z.focus(); z.select(); } } else if (i && i.g !== "forme") Pa.montre("recadrer"); },
    };
    const VIDE = { t: 1, l: [], fin: [], pl: { P: { f: {}, t: [] }, l: [], duree: 1e9, boucle: 0 } }; let boiteDe = null, Pa = null;
    const V = E.V = StudioVue(E, q(".st-hote")), O = StudioOutils(E), formeVue = V.forme;
    const SJ = StudioDetoure.outil(E, { film: 1, volet: () => Pa, cible: () => { const v = vise(); return v ? { c: v.i || v.c, g: (v.i || v.c).g || "video", pose: !!v.i } : null; }, suivre: O.suivre, etat: () => F.VF.etat(), ouvert: () => { prevoit(0); const v = vise(), i = v && v.img; if (i && (v.i || v.c).g === "video" && ((v.i || v.c).su || []).length && !i.vif && !joue && !enMarche) rafraichit(); }, image: suite => unFond(suite), nomDe, autres: () => { const v = vise(); return v && v.c ? P.c.filter(c => c.g === "video" && c.id !== v.c.id).length : 0; }, surAutres: () => detourePartout(), oublie: plusDetourer,
      texte() { E.ajouteObjet(Object.assign(StudioTextes.neuf("affiche", T, E.dureeVoulue("affiche")), { y: .3, der: 1 })); } });
    Object.assign(E, { outils: Object.assign({}, O.outils, { sujet: SJ.outil }), traces: Object.assign({}, O.traces, SJ.traces), sujet: () => SJ.assure(), essaieR: d => SJ.essaie(d), pied: O.pied, sousFormes: quoi => { const v = vise(); return v && v.i ? "" : O.sousFormes(quoi); }, borneDe: O.borneDe, lis: O.lis, ecris: O.ecris, clic: (b, ev) => SJ.clic(b) || O.clic(b, ev), essaie: O.essaie, champ: O.champ, ouverts: O.ouverts, P_: () => Pa, choisit, pose, va, joue: () => lecture(), image, joint: O.joint, entete, suivis: O.suivre.suivis, enRoute: O.suivre.enRoute });
    Pa = StudioPanneaux(E, q(".st-rail"), volet, ["morceau", "recadrer", "sujet", "filtres", "regler", "effets", "local", "bords", "son", "textes", "passages", "film"]); E.ic = Pa.ic; E.menu = menuMorceau; E.ouvre = ouvre;
    volet.addEventListener("pointerdown", O.tire); volet.addEventListener("dblclick", O.doubleClic);
    E.gestes = gestes(); const TT = E.TT = StudioTemps(E, q(".st-temps")), teteT = TT.tete; TT.tete = (t, o) => { teteT(t, o); O.rampe.tete(t); }; Object.assign(S, { E, V, P: Pa, F, TT, sources, projet: () => P, plan: () => pl });
    function entete(o) { const i = objet(); return i && i.g !== "texte" && i.g !== "forme" && /^(filtres|recadrer|sujet|regler|effets|local|bords)$/.test(o) && dansScene(i.id) ? `<p class="st-nom">Sur « ${esc(nomDe(i.s))} », posée par-dessus<button class="st-bout" data-o="tous">Revenir au film</button></p>` : ""; }

    /* ---------- le film garde sa forme, et chaque morceau s'y range ---------- */
    function cadreChange(N, o, v, c0, c1) {      // le cadre d'un morceau vient de changer : celui du film suit, ou un point se pose
      if (v.c.entier) return; const S_ = source(o.s), a = StudioGeo.complet(c0), b = StudioGeo.complet(c1), n = rapport(S_, { cadre: b }), seul = N.c.length === 1;
      if (a.q % 2 !== b.q % 2 && !seul) { o.r.cadre = Object.assign(b, { auto: 1 }); } else if (Math.abs(n / (N.f.r || n) - 1) > .002 && (N.f.libre || seul)) N.f.r = r5(n);
      if (o.mv && o.mv.t === "points" && ["x", "y", "l", "h"].some(k => Math.abs(a[k] - b[k]) > 1e-6)) notePoint(o, v.x, b);
    }
    function notePoint(o, x, c) { const t = StudioFilm.instantMv(o, borne(T - x.de, 0, x.d)), v = o.mv, un = .5 / ((source(o.s) || {}).ips || 25) * (o.g === "video" ? VI.a(o, t) : 1), p = (v.pts || []).filter(y => Math.abs(y[0] - t) > un); p.push([r5(t), r5(c.x), r5(c.y), r5(c.l)]); v.pts = p.sort((a, b) => a[0] - b[0]); }
    E.pointIci = () => { const v = vise(); if (!v || !v.c) return; const N = copie(P), o = N.c.find(c => c.id === v.c.id), c = StudioGeo.complet(StudioFilm.bouge(v.c, T - v.x.de, v.r.cadre, v.img)); if (!o.mv) o.mv = { t: "points", pts: [] }; notePoint(o, v.x, c); pose(P, N, "Poser un point"); };
    E.versCadre = (u, v) => { const x = vise(), C = StudioGeo.complet(x.r.cadre), M = StudioGeo.complet(StudioFilm.bouge(x.c, borne(T - x.x.de, 0, x.x.d), x.r.cadre, x.img)), f = (k, l, w) => Math.round(borne((M[k] + (w - .5) * M[l] - C[k]) / C[l] + .5, 0, 1) * 100) / 100; return [f("x", "l", u), f("y", "h", v)]; };      // un point de ce qu'on voit, en parts du cadre au repos
    E.vaPoint = i => { const v = vise(); if (!v || !v.c) return; const c = v.c, p = (c.mv.pts || []).slice().sort((a, b) => a[0] - b[0])[i], u = c.g === "video" ? VI.ou(c, p[0]) : p[0]; va(borne(v.x.de + u, v.x.de + v.x.te, v.x.a - v.x.ts - .001)); Pa.montre(); };
    const plein = k => { if (k.auto && !k.a && !k.pv && !k.ph && !k.lent && k.l > .997 && k.h > .997) Object.assign(k, { x: 0, y: 0, l: 1, h: 1 }); return k; };      // à un cheveu près, toute l'image
    function accorde(N) {             // chaque morceau remplit le film : son cadre en prend la forme, autour du même milieu
      if (!N.f.r) { const c = N.c.find(x => x.g === "video" && source(x.s)) || N.c.find(x => source(x.s)); if (c) N.f.r = r5(rapport(source(c.s), c.r)); } const R = N.f.r; if (!R) return;
      for (const c of N.c) {
        const S_ = source(c.s); if (!S_ || !S_.l || c.entier) continue; const C = StudioGeo.complet(c.r && c.r.cadre), n = tourneR(S_, C) * C.l / C.h; if (Math.abs(n / R - 1) < .003) continue; let k = StudioGeo.plusGrand(S_.l, S_.h, Object.assign({}, C, { v: undefined }), R);
        if (!C.auto) { const a = StudioGeo.plusGrand(S_.l, S_.h, C, n), z = borne(Math.max(C.l / a.l, C.h / a.h), .02, 1), droit = !C.a && !C.pv && !C.ph && !C.lent; k = Object.assign({}, k, { l: k.l * z, h: k.h * z, x: C.x, y: C.y }); if (droit) { k.x = borne(k.x, -(1 - k.l) / 2, (1 - k.l) / 2); k.y = borne(k.y, -(1 - k.h) / 2, (1 - k.h) / 2); } else k = StudioGeo.rentre(S_.l, S_.h, k); } else k.auto = 1;      // z : combien on s'était approché
        delete k.v; delete k.r; plein(k); c.r = Object.assign({}, c.r, { cadre: k }); if (StudioGeo.neutre(k)) delete c.r.cadre; if (!Object.keys(c.r).length) delete c.r;
      }
    }
    V.forme = (r, nom) => {
      const v = vise(); if (v && v.i) { formeVue(r, nom); return; } const N = copie(P); if (!+r) N.f.libre = 1; else { delete N.f.libre; const pareil = N.c.map(c => source(c.s)).find(S_ => S_ && S_.l && Math.abs(naturel(S_) / r - 1) < .003); N.f.r = r5(pareil ? naturel(pareil) : +r); if (v && v.c && !v.c.entier) { const o = N.c.find(c => c.id === v.c.id); if (o.r && o.r.cadre && Math.abs(rapport(source(o.s), o.r) / r - 1) < .003 && o.r.cadre.auto !== 1) { const k = StudioGeo.plusGrand(source(o.s).l, source(o.s).h, StudioGeo.complet(o.r.cadre), +r); delete k.v; delete k.r; o.r.cadre = plein(Object.assign(k, { auto: 1 })); } } } pose(P, N, nom || "Forme du film");      // la même forme, redemandée : le plus grand cadre
    };
    E.forme = r => { V.forme(r, "Forme du film"); Pa.montre(); };
    E.entier = oui => { const N = copie(P), v = clipX(), c = v && N.c.find(y => y.id === v.c.id); if (!c) return; if (oui) { c.entier = 1; c.r = c.r || {}; if (c.r.cadre) { const k = StudioGeo.complet(c.r.cadre); c.r.cadre = Object.assign(StudioGeo.plusGrand(source(c.s).l, source(c.s).h, Object.assign(k, { v: undefined }), 0), { auto: 1 }); delete c.r.cadre.r; delete c.r.cadre.v; if (StudioGeo.neutre(c.r.cadre)) delete c.r.cadre; } if (!c.r.bord) c.r.bord = { fond: "flou" }; } else { delete c.entier; if (c.r) { if (c.r.bord && !c.r.bord.marge && !c.r.bord.coin) delete c.r.bord; if (!Object.keys(c.r).length) delete c.r; } } pose(P, N, oui ? "Entier, avec un fond" : "Remplir le film"); Pa.montre(); };
    function mesure() {               // la taille du film : la plus grande qu'une de ses vidéos remplisse sans être agrandie
      const R = P.f.r || 16 / 9, mes = l => l.map(c => { const S_ = source(c.s); if (!S_ || !S_.l) return 0; const k = StudioGeo.complet(c.r && c.r.cadre), [w, h] = StudioGeo.tourne(S_.l, S_.h, k); return Math.max(k.l * w, k.h * h * R) > 0 ? tourneR(S_, k) * k.l / k.h > R ? k.l * w : k.h * h * R : 0; }), vid = mes(P.c.filter(c => c.g !== "image")), im = mes(P.c.filter(c => c.g === "image")).map(l => Math.min(l, R >= 1 ? 1920 : 1920 * R));
      let L = Math.max(0, ...(vid.some(Boolean) ? vid : im)) || 1280, H = L / R; const k = Math.min(1, Math.min(3840, m.max) / Math.max(L, H), Math.sqrt(3840 * 2160 / (L * H))); L = pair(L * k); H = pair(H * k); taille0 = [Math.max(16, L), Math.max(16, H)];
    }
    function ips() { if (+P.f.ips) return +P.f.ips; const c = P.c.find(x => x.g === "video" && source(x.s)), v = c && source(c.s).ips || 30; return v > 61 ? 30 : Math.max(12, [24000 / 1001, 24, 25, 30000 / 1001, 30, 48, 50, 60000 / 1001, 60].find(x => Math.abs(x - v) < .008) || Math.round(v * 100) / 100); }

    /* ---------- textes et sons suivent le morceau qu'ils accompagnent ---------- */
    function suis(A_, N) {
      if (!A_.c.length || JSON.stringify(A_.c) === JSON.stringify(N.c)) return; const a = StudioFilm.plan(A_), b = StudioFilm.plan(N);
      const src = (c, u) => c.g === "video" ? VI.quand(c, u) : u, dansN = (y, s) => y.c.g !== "video" ? s : VI.ou(y.c, s);
      for (const cle of ["t", "s"]) for (const o of N[cle]) {
        const av = A_[cle].find(y => y.id === o.id); if (!av || av.de !== o.de || o.libre || cle === "s" && av.de < .05) continue; const l = StudioFilm.morceaux(a, Math.min(av.de, a.tout - 1e-4)), x = l[l.length - 1]; if (!x) continue; const u = av.de - x.de, s = src(x.c, u), y = b.l.find(k => k.c.id === x.c.id); let de = null;
        if (y) { const w = dansN(y, s); if (w >= -1e-3 && w <= y.d + 1e-3) de = y.de + Math.max(0, w); else { const z = b.l.find(k => k !== y && k.c.s === x.c.s && k.c.g === x.c.g && k.c.g === "video" && !A_.c.some(c => c.id === k.c.id) && s >= k.c.a && s <= k.c.b); de = z ? z.de + dansN(z, s) : w < 0 ? y.de : Math.max(y.de, y.a - .1); } }
        else { const avant = a.l.slice(0, x.i).reverse().map(k => b.l.find(z => z.c.id === k.c.id)).find(Boolean); de = avant ? avant.a - avant.ts + Math.min(u, .001) : 0; } de = Math.max(0, Math.min(de, Math.max(0, b.tout - .2))); if (Math.abs(de - o.de) > 5e-4) o.de = r4(de);
      }
    }

    /* ---------- changer le film ---------- */
    function pose(avant, N, nom, suite) {
      suis(avant, N); accorde(N); StudioSousTitres.accorde(avant, N); if (JSON.stringify(N) === JSON.stringify(P)) return false; const dans = suite && suiteF === suite && rang === faits.length - 1 && rang; if (dans) faits[rang] = { P: N, nom }; else { faits.length = rang + 1; faits.push({ P: N, nom }); rang++; if (faits.length > 300) { faits.shift(); rang--; } }
      suiteF = suite || null; reste(N); remplace(N); if (suite) { Pa.valeurs(); O.rampe.dessine(); } bientotVolet(suite ? 260 : 0); return true;
    }
    function reste(N) {               // la vitesse d'un morceau change : le curseur reste sur la même image, pas à la même heure
      const x = joue || sort ? null : clipX(), c = x && x.c.g === "video" && N.c.find(y => y.id === x.c.id); if (!c || c.a !== x.c.a || c.b !== x.c.b || c.inv !== x.c.inv || c.s !== x.c.s || VI.cle(c) === VI.cle(x.c)) return; const s = VI.quand(x.c, borne(T - x.de, 0, x.d)), y = StudioFilm.plan(N).l.find(y => y.c.id === c.id); T = borne(y.de + VI.ou(c, s), y.de, Math.max(y.de, y.a - y.ts - 1e-3));
    }
    function remplace(N) {            // le film devient N : tout ce qui le montre se remet à jour
      montreEssai(null); P = N; pl = StudioFilm.plan(P); S.touche = Date.now(); if (sel && !(sel.g === "p" ? P.c : P[sel.g]).some(x => x.id === sel.id)) sel = null; if (!joue) T = borne(T, 0, Math.max(0, pl.duree - 1e-4)); mesure(); relie(); TT.dessine(); barre(); note(); prevoit(); if (joue) relance(); else rafraichit(); V.peint();
    }
    function relie() {                // la scène déjà décodée montre tout de suite les nouveaux réglages
      if (!scene) return; if (!pl.l.length) { scene = null; return; } const l = scene.l.map(e => { const x = pl.l.find(y => y.c.id === e.x.c.id && y.c.s === e.x.c.s); return x ? Object.assign({}, e, { x }) : e; }), sur = (scene.sur || []).map(e => { const c = P.t.find(y => y.id === e.x.c.id); return c ? Object.assign({}, e, { x: { c, de: c.de, a: c.de + c.d, d: c.d } }) : e; }); if (l.length === 2 && !l[0].x.ts) l.length = 1; scene = Object.assign({}, scene, { pl, l, sur });
    }
    const surAppui = ev => { gesteT = performance.now(); appuye = ev.type === "pointerdown"; if (!appuye && minuteV === -1) bientotVolet(30); }; ["pointerdown", "pointerup", "pointercancel"].forEach(n => S.R.addEventListener(n, surAppui, true));
    function bientotVolet(ms) { if (minuteV > 0) clearTimeout(minuteV); minuteV = setTimeout(() => { if (S.fini) return; const a = D.activeElement; if (appuye) { minuteV = -1; return; } if (a && volet.contains(a) && (a.tagName === "TEXTAREA" || a.type === "text" || a.type === "color")) return; minuteV = 0; if (!joue) Pa.montre(); }, ms || 0); }      // jamais pendant un clic : le bouton visé serait remplacé entre l'appui et le relâchement
    S.annule = () => { if (!rang || sort) return; const f = faits[rang]; rang--; saute("Annulé : " + f.nom); }; S.refait = () => { if (rang >= faits.length - 1 || sort) return; rang++; saute("Rétabli : " + faits[rang].nom); };
    function saute(mot) { suiteF = null; boiteDe = null; remplace(faits[rang].P); Pa.synchro(); E.polices(); S.dit(mot, 2500); }
    E.polices = () => StudioTextes.polices(P.t, () => { V.peint(); TT.peint(); });
    E.surTous = (o, T_) => { const v = vise(); if (!v || !v.c) return; const cles = T_[o] || Pa.COULEURS.filter(k => k !== "fx"), r = Pa.extrait(v.r, cles), N = copie(P); N.c.forEach(c => { if (c.id === v.c.id) return; const n = c.r || {}; cles.forEach(k => { if (c.entier && k === "bord") return; delete n[k]; }); Object.assign(n, copie(c.entier ? Object.assign({}, r, { bord: n.bord }) : r)); if (!n.bord) delete n.bord; if (Object.keys(n).length) c.r = n; else delete c.r; }); pose(P, N, "Sur tous les morceaux"); S.dit(`Les mêmes réglages sur les ${P.c.length} morceaux`, 4000); };

    /* ---------- choisir ---------- */
    function choisit(s, o) {
      const meme = JSON.stringify(s) === JSON.stringify(sel); sel = s; const outil = Pa.outil(), partage = /^(filtres|recadrer|sujet|regler|effets|local|bords)$/.test(outil); if (o && o.va && s && s.g === "t") { const i = P.t.find(y => y.id === s.id); if (T < i.de || T >= i.de + i.d) va(i.de + Math.min((i.in && i.in.d || 0) + .05, i.d / 2)); }
      if (s && s.g === "p" && !meme && !joue) { const x = pl.l.find(y => y.c.id === s.id); if (x && (T < x.a - x.ts - .02 || T > x.a + .02)) va(x.a - x.ts / 2); }      // on voit le passage qu'on règle
      if (!meme || !s) { TT.dessine(); V.peint(); } const i = objet(), v = !s ? outil : s.g === "s" ? "son" : s.g === "p" ? "passages" : s.g === "t" ? partage && i && (i.g === "image" || i.g === "video") ? outil : i && i.g === "video" && outil === "son" ? "son" : "textes" : partage || outil === "son" ? outil : "morceau"; if (!meme || v !== outil) Pa.montre(v);
    }
    function ouvre(s) { if (s.g === "c") { const x = pl.l.find(y => y.c.id === s.id); if (x && (T < x.de || T > x.a)) va(x.de + x.te); choisit(s); Pa.montre("recadrer"); } else if (s.g === "t") { choisit(s, { va: 1 }); E.ouvreBoite(s.id); } else choisit(s); }

    /* ---------- montrer l'instant voulu ---------- */
    function va(t, o) {
      if (sort) return; if (o && o.vue) { vueT = t; rafraichit(); return; } vueT = null; T = borne(t, 0, Math.max(0, pl.duree - 1e-4)); TT.tete(T); if (joue) { relance(1); return; } rafraichit();
    }
    function image(n) { arrete(); const i = ips(), k = Math.round(T * i + .001) + n; va((k + .02) / i); TT.voitTete(); }
    async function rafraichit() {     // une image à la fois ; si la décoder prend du temps, on finit celle-là avant la suivante, pour que l'écran suive la souris
      if (joue || sort || S.fini) return; if (capture) { encore = true; return; } const t0 = performance.now(); if (enMarche && t0 - enMarche < 260) { encore = true; return; } encore = false; enMarche = t0; const moi = ++jeton, t = vueT == null ? T : vueT, pl0 = pl; let s = null;
      try { s = pl.l.length ? await F.prepare(pl, t) : null; } catch (e) { console.warn("studio vidéo", e); if (!S.fini && !/perdu|lost/.test(e.message)) S.dit("Cette image du film ne se lit pas : " + A.raison(e), 7000); } if (moi !== jeton || S.fini) return; enMarche = null;
      if (s && !joue) { scene = s; if (pl0 !== pl) relie(); arrivee(); } else if (!pl.l.length) { scene = null; arrivee(); } if (encore || (vueT == null ? T : vueT) !== t || pl0 !== pl) rafraichit();
    }
    function arrivee() { V.peint(); vignettesDuSujet(); const v = vise(), k = v ? (v.i || v.c).id + (v.img ? "" : "?") : ""; if (k !== dernier) { dernier = k; if (!joue) bientotVolet(0); } }      // un autre morceau sous le curseur : le volet montre les siens

    /* ---------- détourer dans un film : chaque image a sa forme, cherchée d'avance ---------- */
    F.vise = () => Pa && Pa.outil() === "sujet" ? E.cle() : null; F.VF.libre = () => prepare_ || E.calme() && !appuye && !O.suivre.occupe() && performance.now() - gesteT > 350;
    F.VF.surAvance = e => { SJ.avance(e); if (e.tout && e.faits >= e.tout && !sort && !joue && !S.fini) rafraichit(); };      // ce qui est calmé d'une image à l'autre a maintenant ses voisines
    function prevoit(ms) {            // la liste de ce qu'il faudra, quand le film ou l'outil a changé
      const suivi = P.c.concat(P.t).some(c => (c.su || []).length); if (!suivi && !cleD) return; clearTimeout(minuteD); minuteD = setTimeout(() => { if (S.fini || sort) return; const k = suivi ? JSON.stringify([P.c, P.t.map(i => [i.id, i.g, i.de, i.d, i.der, i.off, i.a, i.b, VI.cle(i), i.su, i.r]), F.vise(), ips()]) : ""; if (k === cleD) return; cleD = k; F.detoureTout(pl, ips(), T); }, ms == null ? 450 : ms);
    }
    function vignettesDuSujet() {     // l'image a changé sous le curseur : les tenues se montrent sur elle
      if (joue || !Pa || Pa.outil() !== "sujet") return; const i = E.img(), k = i && i.vif ? i.vif.cle : ""; if (k === vifVu) return; vifVu = k; clearTimeout(minuteR); minuteR = setTimeout(() => { if (!S.fini && !joue && Pa.outil() === "sujet" && !appuye) Pa.repose(); }, 220);
    }
    function unFond(suite) { arrete(); cherche("Ce qu'il y a derrière", "Une image, ou une vidéo qui passe en même temps.", [["image", "Une image du site"], ["video", "Une vidéo du site"]], "image/*,video/*", async l => { const y = (await ouvreTous(l.slice(0, 1))).filter(z => z.S.sorte !== "son")[0]; if (y) suite(y.n, y.s.nom); S.clavier(); }); }
    function plusDetourer(rien) {     // la recette redevient celle d'avant ; et si rien d'autre ne s'en sert, on ne le suit plus
      const v = vise(); if (!v) return; const N = copie(P), id = (v.i || v.c).id, o = (v.i ? N.t : N.c).find(y => y.id === id); if (o.r) { rien(o.r); ["loc", "fx"].forEach(k => { if (o.r[k] && !o.r[k].length) delete o.r[k]; }); if (!Object.keys(o.r).length) delete o.r; } if (!(o.mv && o.mv.t === "suit")) delete o.su; pose(P, N, "Ne plus détourer"); rafraichit();
    }
    async function detourePartout() { // la même tenue sur tout le film ; là où personne n'est encore suivi, on cherche d'abord
      const v = vise(); if (!v || !v.c) return; const id = v.c.id, suj = copie(v.r.suj || {}), suite = "detoure" + Date.now(); ["p", "t", "pl"].forEach(k => delete suj[k]); if (P.c.some(c => c.g === "video" && !(c.su || []).length)) await O.suivre.partout({ sans: 1, suite }); if (S.fini) return;
      const N = copie(P); let n = 0; N.c.forEach(c => { if (c.id === id || c.g !== "video" || !(c.su || []).length) return; c.r = Object.assign({}, c.r, { suj: copie(suj) }); n++; }); if (n) { pose(P, N, "Détourer tout le film", suite); E.fige(); S.dit(`La même tenue sur ${n + 1} morceaux`, 5000); } Pa.montre();
    }
    async function aUnSujet(id) {     // y a-t-il quelqu'un, sur ce morceau, derrière qui passer ? Sinon, on le cherche
      const c = P.c.find(x => x.id === id), i = dansScene(id); if (!c || !i) return false; if (c.g === "video") return (c.su || []).some(s => s.l && !s.off) || O.suivre.auto(id, { sans: 1 }); if (((c.r || {}).suj || {}).p) return true;
      S.dit("Je cherche le sujet…"); let p = null; try { p = await StudioSujet.auto(m, i); } catch (e) { console.warn("détourer", e); } if (!p) { S.dit("Rien ne se détache nettement sur cette image : le montrer dans « Détourer »", 7000); return false; } S.dit(""); const N = copie(P), o = N.c.find(x => x.id === id); if (!o) return false; o.r = o.r || {}; o.r.suj = Object.assign({}, o.r.suj, { p }); pose(P, N, "Trouver le sujet"); return true;
    }

    /* ---------- lire ---------- */
    async function lecture(de, a, apres) {
      if (joue && de == null) { arrete(); return; } if (sort || !pl.l.length) return; if (joue) arrete(true); montreEssai(null); vueT = null; if (de != null) T = de; else if (T >= pl.duree - .06) T = 0; const moi = joue = { a: a || 0, apres, son: "", vif: F.vifs(pl) }; if (moi.vif && !a) { const e = F.VF.etat(); if (e.tout && e.faits < e.tout * .9) S.dit("La découpe de chaque image se prépare encore : en attendant, la lecture en saute. La vidéo enregistrée, elle, les a toutes", 6000); } V.joue = true; TT.lecture(true); V.peint();
      await Promise.race([StudioFilm.ouvreSons(pl, source).catch(() => {}), attends(2500)]); if (joue !== moi) return; await part(moi); tourne(moi);
    }
    const voixDe = () => F_muet ? [] : StudioFilm.voix(pl, source); const cleSon = v => JSON.stringify(v, (k, x) => k === "son" && x && typeof x === "object" ? 1 : x) + JSON.stringify(StudioFilm.reglages(pl));
    async function part(j) { const v = voixDe(); j.son = cleSon(v); j.part = true; await ec.joue(v, T, StudioFilm.reglages(pl)).catch(e => console.warn("son", e)); j.part = false; }
    let minuteS = 0; function relance(vite) { const j = joue; if (!j) return; clearTimeout(minuteS); minuteS = setTimeout(() => { if (joue === j && (vite || cleSon(voixDe()) !== j.son)) { if (!vite) T = ec.temps() == null ? T : ec.temps(); part(j); } }, vite ? 0 : 120); if (vite) j.saut = true; }      // le film a changé pendant qu'on l'écoute
    async function tourne(j) {
      while (joue === j && !S.fini) {
        if (j.part || j.saut) { if (j.saut && !j.part) { j.saut = false; await attends(5); } const s = await F.prepare(pl, T, { joue: 1 }).catch(() => null); if (joue !== j) return; if (s) { scene = s; V.force(); } await ecranSuivant(); continue; }
        let t = ec.temps(); if (t != null && j.vif) { const i = ips(); t = Math.floor(t * i + 1e-3) / i + 1e-4; } if (t == null) { await ecranSuivant(); if (++j.vide > 60) break; continue; } const fin = j.a ? Math.min(j.a, pl.duree) : pl.duree;
        if (t >= fin - 1e-3) { if (pl.boucle && !j.a) { T = 0; await part(j); continue; } T = j.a ? fin : Math.max(0, pl.duree - 1e-3); break; }
        let s = null; try { s = await F.prepare(pl, t, { joue: 1 }); } catch (e) { console.warn("lecture", e); S.dit("La lecture s'est arrêtée : " + A.raison(e), 7000); break; } if (joue !== j) return; if (s) { scene = s; T = t; V.force(); TT.tete(t, true); F.prevois(pl, t); } await ecranSuivant();
      }
      if (joue === j) { const f = j.apres; arrete(); if (f) f(); }
    }
    const ecranSuivant = () => new Promise(f => { let ok = false; const g = () => { if (!ok) { ok = true; f(); } }; W.requestAnimationFrame(g); setTimeout(g, 120); });
    function arrete(sans) { if (!joue) return; joue = null; clearTimeout(minuteS); ec.arrete(); F.arrete(); V.joue = false; TT.lecture(false); TT.tete(T); enMarche = null; if (!sans) { rafraichit(); bientotVolet(0); TT.peint(); } }

    /* ---------- essayer sans poser : la souris sur une tuile ---------- */
    function montreEssai(e) { if (e && (joue || sort)) return; const avait = essai; essai = e || null; V.essaiFilm = !!e; W.cancelAnimationFrame(roulis); if (e) { e.t0 = performance.now(); if (e.fixe) V.peint(); else anime(); } else if (avait) V.peint(); }
    E.montreEssai = montreEssai; function anime() { const e = essai; if (!e) return; V.peint(); if (e.fin && (performance.now() - e.t0) / 1000 > e.fin) { montreEssai(null); return; } roulis = W.requestAnimationFrame(anime); }
    E.essaieObjet = (i, quoi) => {
      if (!pl.l.length || !scene) return; const de = (i.in && StudioTextes.ANIMS[i.in.t] ? i.in.d || .6 : 0), a = (i.out && StudioTextes.ANIMS[i.out.t] ? i.out.d || .6 : 0), milieu = borne(de + .05, 0, i.d - a - .01), u = s => quoi === "fixe" ? borne(scene.t - i.de, milieu, Math.max(milieu, i.d - a - .01)) : quoi === "in" ? borne(s % (de + 1.3), 0, milieu + .02) : quoi === "out" ? i.d - a - .5 + Math.min(a + .499, s % (a + 1)) : quoi === "bo" ? milieu + s % 6 : Math.min(s, Math.max(milieu, 3));
      montreEssai({ fixe: quoi === "fixe", rend: (L, H, s) => F.compose(scene, L, H, { essai: { t: i, u: u(s) } }) }); E.policesDe([i]);
    };
    E.policesDe = l => StudioTextes.polices(l, () => V.peint()); E.voirAnim = q => { const i = objet(); if (!i) return; E.essaieObjet(i, q); if (essai) essai.fin = q === "bo" ? 3 : q === "in" ? (i.in.d || .6) + .7 : (i.out.d || .6) + .6; };
    E.essaieMouvement = mv => { const x = clipX(), e = x && scene && scene.l.find(y => y.x.c.id === x.c.id); if (!e || !e.img) return; const c = Object.assign({}, x.c, { mv }), d = Math.min(x.d, 4); montreEssai({ fixe: !mv, rend: (L, H, s) => F.compose(Object.assign({}, VIDE, { l: [{ x: { c, de: 0, a: x.d, d: x.d }, u: s % (d + .6) / d > 1 ? x.d : s % (d + .6) / d * x.d, img: e.img }] }), L, H, {}) }); };

    /* les deux images d'un passage, gardées pour en montrer toutes les variantes sans relire les vidéos */
    const cleJ = (a, b) => JSON.stringify([a, b].map(c => Object.assign({}, c, { p: 0 }))) + taille0.join();
    function jonctionDe(id) { const i = P.c.findIndex(c => c.id === id), a = P.c[i], b = P.c[i + 1]; return a && b ? { a, b, cle: cleJ(a, b) } : null; }
    async function prepareJ(id) {
      const j = jonctionDe(id); if (!j) return null; if (jonction && jonction.cle === j.cle) return jonction; if (attendJ && attendJ.cle === j.cle) return attendJ.p; const moi = attendJ = { cle: j.cle };
      moi.p = (async () => {
        for (let n = 0; n < 200 && (joue || capture || enMarche) && !S.fini; n++) await attends(25); if (S.fini || joue || attendJ !== moi) return null; capture = true;
        try { const [L, H] = taille0, k = Math.min(1, 1280 / Math.max(L, H)), g = [pair(L * k), pair(H * k)], kp = Math.min(1, 300 / Math.max(L, H)), p = [pair(L * kp), pair(H * kp)], r = { cle: j.cle }, d = (c, debut) => { const x = StudioFilm.plan({ f: {}, c: [Object.assign({}, c, { p: null })], t: [], s: [] }); return [x, debut ? Math.min(.25, x.duree / 2) : Math.max(0, x.duree - Math.min(.25, x.duree / 2))]; };
          for (const [n, c, debut] of [["a", j.a, false], ["b", j.b, true]]) { let s = null; for (let z = 0; z < 3 && !s; z++) s = await F.prepare(...d(c, debut)); if (!s || S.fini) return null; r[n] = F.compose(s, ...g, {}); r["p" + n] = F.compose(s, ...p, {}); }
          if (jonction) ["a", "b", "pa", "pb"].forEach(n => m.rends(jonction[n])); return jonction = r; } catch (e) { console.warn("passage", e); return null; } finally { capture = false; if (attendJ === moi) attendJ = null; encore = false; rafraichit(); }
      })(); return moi.p;
    }
    E.vignettePassage = (c, id, t) => { const peint = j => { if (!j || !c.isConnected || m.perdu) return; const e = t ? Object.assign(StudioPassages.neuf(t), { tir: 3 }) : { t: "fondu" }, s = StudioPassages.pose(m, j.pa, j.pb, e, t ? t === "couleur" ? .22 : .45 : 1, .4), z = F.montre(VIDE, s, {}); c.width = z.width; c.height = z.height; c.getContext("2d").drawImage(z, 0, 0); m.rends(s); }, j = jonctionDe(id); if (jonction && j && jonction.cle === j.cle) peint(jonction); else prepareJ(id).then(peint); };
    E.essaiePassage = async (id, p) => { const j = await prepareJ(id); if (!j || joue) return; const d = p ? p.d || .6 : .01; montreEssai({ rend: (L, H, s) => StudioPassages.pose(m, j.a, j.b, p || { t: "fondu" }, borne((s % (d + 1) - .4) / d, 0, 1), s) }); };
    E.voirPassage = id => { const x = pl.l.find(y => y.c.id === id), n = x && pl.l[x.i + 1]; if (!n) return; const mi = x.a - x.ts / 2; lecture(Math.max(0, x.a - x.ts - .7), Math.min(pl.duree, x.a + .7), () => va(mi)); };
    E.vignetteTexte = (c, i, forme) => StudioTextes.vignette(m, c, i, forme);

    /* ---------- ouvrir des fichiers ---------- */
    function nomUnique(f, s) { const e = s.ext || M.extDe(f) || { video: "mp4", son: "mp3", image: "png" }[s.sorte] || "mp4", b = A.nomFichier(s.nom); let n = `${b}.${e}`; for (let k = 2; [...sources.keys()].some(x => x.toLowerCase() === n.toLowerCase()); k++) n = `${b} ${k}.${e}`; return n; }
    async function ouvreSource(s, nom) { // rend { n, s, S } ; le même fichier du site, ouvert deux fois, reste le même
      if (!nom && s.media) { const d = [...sources.values()].find(x => x.s.media && x.s.media.k === s.media.k && x.S); if (d) return d; } let f = null, url = s.url || ""; if (!url) f = await s.lis(); const n = nom || nomUnique(f ? f.name : url.split(/[?#]/)[0], s), x = { n, s, nom: s.nom, S: null }; sources.set(n, x);
      try { try { x.S = await StudioFilm.source({ url: url || undefined, fichier: f || undefined, nom: n }); } catch (e) { if (!url) throw e; x.S = await StudioFilm.source({ fichier: await s.lis(), nom: n }); } if (S.fini) { StudioFilm.ferme(x.S); return x; } if (x.S.ouvreSon && x.S.sorte !== "image") x.S.ouvreSon().then(son_ => { if (!S.fini) { TT.peint(); if (son_ && Pa.outil() === "son") bientotVolet(0); if (joue) relance(); } }, () => {}); return x; } catch (e) { sources.delete(n); throw e; }
    }
    async function ouvreTous(l, mot) { // rend ceux qui s'ouvrent ; dit ceux qui ne s'ouvrent pas
      S.attente(mot || (l.length > 1 ? "Les fichiers arrivent…" : "Le fichier arrive…")); const ok = [], rates = []; for (const s of l) { try { ok.push(await ouvreSource(s)); } catch (e) { rates.push([s, A.raison(e)]); } if (S.fini) return []; } S.attente("");
      if (rates.length) { const [s, e] = rates[0], v = rates.filter(x => x[0].sorte === "video"); S.dit(rates.length > 1 ? `${rates.length} fichiers ne s'ouvrent pas. « ${s.nom} » : ${e}` : `« ${s.nom} » ne s'ouvre pas : ${e}`, v.length ? 0 : 12000, v.length ? ["L'ouvrir dans FilmCraft", () => A.filmcraft(S, v.map(x => x[0]))] : null); } return ok;
    }
    function enMorceau(x) {           // un fichier ouvert devient un morceau du film
      const c = { id: neuf("c"), s: x.n, g: x.S.sorte === "image" ? "image" : "video" }; if (c.g === "video") { c.a = 0; c.b = r5(x.S.duree); } else c.d = 4; const R = P.f.r; if (R && P.c.length) { const n = naturel(x.S), reste = Math.min(n / R, R / n); if (reste < .52) { c.entier = 1; c.r = { bord: { fond: "flou" } }; } } return c;      // debout dans un film couché : on la voit entière, sur un fond flou
    }
    S.ajoute = async (l, o) => {      // o : { rang : avant quel morceau, de : quand commence le son }
      if (!l.length || sort) return; arrete(); o = o || {}; const vide0 = !P.c.length && !P.s.length, ok = await ouvreTous(l); if (!ok.length || S.fini) { S.clavier(); if (!S.fini) { montreVide(); Pa.montre(); } return; } const vus = ok.filter(x => x.S.sorte !== "son"), sons = ok.filter(x => x.S.sorte === "son"), N = copie(P); premiere = premiere || (vus[0] || sons[0]).s; let va_ = T;
      if (vus.length) { const l_ = vus.map(enMorceau), k = o.rang == null ? N.c.length : o.rang; if (!N.f.r) { const x = vus.find(y => y.S.sorte === "video") || vus[0]; N.f.r = r5(naturel(x.S)); } N.c.splice(k, 0, ...l_); const pn = StudioFilm.plan(N); va_ = vide0 ? 0 : pn.l[k].de + pn.l[k].te + .001; sel = { g: "c", id: l_[0].id }; }
      const nouveaux = sons.map((x, i) => ({ id: neuf("s"), s: x.n, de: r4(o.de == null ? 0 : o.de), a: 0, b: r5(x.S.duree) })); N.s.push(...nouveaux); if (nouveaux.length && !vus.length) sel = { g: "s", id: nouveaux[0].id };
      pose(P, N, l.length > 1 ? "Ajouter des fichiers" : "Ajouter « " + ok[0].nom + " »"); if (vide0) { faits = [{ P, nom: "" }]; rang = 0; suiteF = null; gardeP = JSON.stringify(P); barre(); } T = borne(va_, 0, Math.max(0, pl.duree - 1e-4)); montreVide(); TT.dessine(); TT.tete(T); TT.voitTete(); rafraichit(); Pa.montre(!vus.length ? "son" : /^(film|textes|passages|son)$/.test(Pa.outil()) && vide0 || !Pa.outil() ? "morceau" : Pa.outil());
      if (!vide0 && vus.length && vus.length === ok.length && !S.q(".at-dit button")) S.dit(vus.length > 1 ? `${vus.length} morceaux ajoutés` : "Ajouté au film", 3000); if (nouveaux.length && !P.c.length) S.dit("Le son est là. Ajouter une vidéo ou une image : il l'accompagnera", 7000); S.clavier();
    };
    S.demarre = async (l, repris) => {
      S.attente(""); Pa.montre("film"); barre(); montreVide(); TT.dessine(); S.clavier(); if (repris) { await reprend(repris); return; } if (l.length) { await S.ajoute(l); return; }
      const b = lisB(); if (b && b.P && b.P.c.length && b.sources.every(x => x.k && M.media(x.k))) S.dit("Un film commencé attend ici, pas encore gardé", 0, ["Le reprendre", () => { S.dit(""); reprend({ projet: JSON.stringify(b.P), sources: b.sources, nom: b.nom, brouillon: 1 }); }]);
    };
    function montreVide() { let e = q(".st-vide"); const vide = !P.c.length; if (!vide) { if (e) e.remove(); return; } if (e) return; q(".st-hote").insertAdjacentHTML("beforeend", `<div class="st-vide"><p>Glisser ici des vidéos, des images, des sons</p><button class="fort">Choisir des fichiers…</button><button data-montages>Un montage gardé…</button></div>`); e = q(".st-vide"); e.firstElementChild.nextElementSibling.onclick = () => E.gestes.ajoute(); e.querySelector("[data-montages]").onclick = () => A.montages(S, garde); }
    let pourQui = null; const cherche = (titre, corps, sortes, accept, suite) => { pourQui = suite || null; A.cherche(Object.assign(Object.create(S), { ajoute: l => { const f = pourQui; pourQui = null; if (f) f(l); else S.ajoute(l); } }), titre, corps, sortes, accept); };

    /* glisser des fichiers : sur un endroit de la ligne de temps, ou n'importe où */
    let ici = -1; const fichiers = ev => ev.dataTransfer && [...ev.dataTransfer.types].includes("Files");
    ["dragenter", "dragover"].forEach(n => scene_.addEventListener(n, ev => { if (!fichiers(ev)) return; ev.preventDefault(); ev.stopPropagation(); scene_.classList.add("depose"); const z = ev.target.closest(".tp-zone"); ici = z && P.c.length ? TT.rangA(ev.clientX) : -1; }));
    scene_.addEventListener("dragleave", ev => { if (!scene_.contains(ev.relatedTarget)) scene_.classList.remove("depose"); });
    scene_.addEventListener("drop", ev => { scene_.classList.remove("depose"); const l = [...(ev.dataTransfer && ev.dataTransfer.files || [])]; if (!l.length) return; ev.preventDefault(); ev.stopPropagation(); S.ajoute(l.map(A.deFichier), ici >= 0 ? { rang: ici } : null); });
    S.R.addEventListener("paste", ev => { if (/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return; const l = [...(ev.clipboardData && ev.clipboardData.files || [])].filter(f => /^(image|video|audio)\//.test(f.type)); if (l.length && !(presse && presse.t > entree)) { ev.preventDefault(); S.ajoute(l.map(f => A.deFichier(new File([f], /^image\.\w+$/.test(f.name) ? "Image collée." + f.name.split(".").pop() : f.name, { type: f.type })))); } });
    let entree = 0; const surEntree = () => { entree = Date.now(); }; W.addEventListener("focus", surEntree); S.adieux.push(() => W.removeEventListener("focus", surEntree));

    /* ---------- les gestes du montage ---------- */
    const coupeLigne = (p, u) => { if (!p || !p.length) return [null, null]; const l = p.slice().sort((a, b) => a[0] - b[0]), v = t => { let i = 0; while (i < l.length && l[i][0] <= t) i++; return i === 0 ? l[0][1] : i === l.length ? l[i - 1][1] : l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (t - l[i - 1][0]) / Math.max(1e-6, l[i][0] - l[i - 1][0]); }, m_ = Math.round(v(u)); return [l.filter(x => x[0] < u).concat([[r4(u), m_]]), [[0, m_]].concat(l.filter(x => x[0] > u).map(x => [r4(x[0] - u), x[1]]))]; };
    function enDeux(c, u) {           // un morceau, coupé u secondes après son début : [avant, après], ou rien s'il ne reste qu'un bout trop court
      const a = copie(c), b = Object.assign(copie(c), { id: neuf("c") }), S_ = source(c.s), d = StudioFilm.dureeDe(c); if (c.g === "video") { const un = 1 / S_.ips, s = S_.quandDe(S_.rangDe(StudioFilm.instant({ c, de: 0, a: d, d }, u, S_))), t = c.inv ? s + un : s; if (t - c.a < un * .5 || c.b - t < un * .5) return null; if (c.inv) { a.a = r5(t); b.b = r5(t); } else { a.b = r5(t); b.a = r5(t); } u = VI.ou(c, t); } else { if (u < .04 || d - u < .04) return null; a.d = r4(u); b.d = r4(d - u); }
      const [p1, p2] = coupeLigne(c.vpts, u); if (p1) { a.vpts = p1; b.vpts = p2; } delete a.p; delete a.fs; delete b.fe; if (c.mv && c.mv.t && !/^(points|suit)$/.test(c.mv.t)) { const p0 = c.mv.p0 || 0, pf = c.mv.p1 == null ? 1 : c.mv.p1, k = p0 + (pf - p0) * u / d; a.mv.p1 = b.mv.p0 = r4(k); b.mv.p1 = pf; } else if (c.mv && c.g !== "video") b.mv.pts = (c.mv.pts || []).map(p => [r5(p[0] - u)].concat(p.slice(1))); return [a, b];
    }
    E.coupeA = (id, l, suite) => {    // un morceau, coupé à ces instants de sa vidéo ; rend le nombre de coupes
      const x = pl.l.find(y => y.c.id === id); if (!x) return 0; const N = copie(P); let k = x.i, n = 0; for (const s of x.c.inv ? l.slice().reverse() : l) { const c = N.c[k], r = enDeux(c, VI.ou(c, s) + 1e-4); if (r) { N.c.splice(k, 1, ...r); k++; n++; } } if (n) { pose(P, N, "Couper à chaque plan", suite); rafraichit(); } return n;
    };
    function gestes() {
      const trop = () => S.dit("Le curseur est déjà sur une coupe", 3000);
      const G = {
        async derriere() {            // un titre, une forme, une image : derrière la personne
          const i = objet(); if (!i) return; if (!i.der) { const l = StudioFilm.morceaux(pl, T), x = l[l.length - 1]; if (x && !await aUnSujet(x.c.id)) return; } const oui = !i.der, id = i.id; O.change(N => { const j = N.t.find(y => y.id === id); if (!j) return false; if (oui) j.der = 1; else delete j.der; }, oui ? "Derrière le sujet" : "Devant le sujet"); choisit({ g: "t", id }); Pa.montre(); rafraichit();
        },
        coupe() {
          if (!pl.l.length) return; arrete(true); const s = sel || {}, o = s.g === "s" || s.g === "t" ? P[s.g].find(x => x.id === s.id) : null, L = o && (s.g === "s" ? TT.longS(o) : o.d);
          if (o && T > o.de + .05 && T < o.de + L - .05) { const N = copie(P), i = N[s.g].findIndex(x => x.id === o.id), a = N[s.g][i], b = Object.assign(copie(a), { id: neuf(s.g) }), u = T - o.de, m_ = o.b == null ? 0 : r5(VI.quand(o, u)); b.de = r4(T); if (s.g === "t") { a.d = r4(u); b.d = r4(o.d - u); delete a.out; delete b.in; if (o.g === "video") b[o.inv ? "b" : "a"] = m_; } else { if (o.boucle) { a.d = r4(u); b.d = r4(L - u); b.a = o.a; } else if (o.inv) { a.a = m_; b.b = m_; } else { a.b = m_; b.a = m_; } delete a.fs; delete b.fe; } const [p1, p2] = coupeLigne(o.vpts, u); if (p1) { a.vpts = p1; b.vpts = p2; } N[s.g].splice(i + 1, 0, b); sel = { g: s.g, id: b.id }; pose(P, N, "Couper"); rafraichit(); return; }
          const x = clipA(T), r = x && enDeux(x.c, T - x.de); if (!r) { trop(); rafraichit(); return; } const N = copie(P); N.c.splice(x.i, 1, ...r); if (sel && sel.g === "c" && sel.id === x.c.id) sel = { g: "c", id: r[1].id }; pose(P, N, "Couper"); const y = pl.l.find(z => z.c.id === r[1].id); va(y.de + .0005); if (!Pa.outil()) Pa.montre("morceau");
        },
        sousTitre(quoi) {             // "ici" : au curseur, et pendant la lecture sans l'arrêter ; "suite" : celui d'après, ou un nouveau juste derrière
          if (!pl.l.length) { S.dit("Il faut d'abord une vidéo ou une image : « Ajouter »", 6000); return; } const SS = StudioSousTitres, l = SS.liste(P), cur = objet(), moi = quoi === "suite" && cur && cur.st ? cur : null, lit = !!joue && !moi;
          const ecris_ = () => { Pa.montre("textes"); volet.scrollTop = 0; const z = volet.querySelector("textarea"); if (z) { z.focus({ preventScroll: true }); z.select(); } }, prends = i => { arrete(true); sel = { g: "t", id: i.id }; if (T < i.de || T >= i.de + i.d) va(Math.min(i.de + .02, pl.duree)); TT.dessine(); TT.voitTete(); V.peint(); ecris_(); };
          if (moi) { const n = l[l.findIndex(i => i.id === moi.id) + 1]; if (n) { prends(n); return; } } const de = moi ? moi.de + moi.d : T, deja = !moi && l.find(i => de >= i.de - .05 && de <= i.de + .2); if (deja) { if (!lit) prends(deja); return; }
          const N = copie(P), dans = N.t.find(i => i.st && de > i.de + .2 && de < i.de + i.d - .01), apres = l.find(i => i.de > de + .05), d = Math.min(3, (apres ? apres.de : pl.tout) - de); if (d < .3) { S.dit(apres ? "Pas de place ici : un autre sous-titre commence juste après" : "Le film finit ici", 5000); return; }
          if (dans) dans.d = r4(de - dans.de); const i = SS.neuf(de, d, "", l[0] && SS.allure(l[0])); N.t.push(i); if (!lit) { arrete(true); sel = { g: "t", id: i.id }; } pose(P, N, "Ajouter un sous-titre"); E.polices(); TT.dessine(); if (lit) { S.dit(`Sous-titre ${l.length + 1} posé : les mots s'écrivent après`, 2500); return; } if (moi) { va(Math.min(i.de + .02, pl.duree)); TT.voitTete(); } else rafraichit(); ecris_();
        },
        sousTitres(quoi, arg) {
          const SS = StudioSousTitres, l = SS.liste(P);
          if (quoi === "garde" || quoi === "vtt") { const d = l.filter(i => (i.texte || "").trim() && !i.off).map(i => [i.de, i.de + i.d, i.texte]), vtt = quoi === "vtt"; if (!d.length) { S.dit("Aucun sous-titre n'est écrit", 4000); return; } A.surOrdi(S, new Blob([SS.ecris(d, vtt)], { type: vtt ? "text/vtt" : "application/x-subrip" }), A.nomFichier(nomFilm() || "Film") + (vtt ? ".vtt" : ".srt")); S.dit(`${d.length} sous-titre${d.length > 1 ? "s" : ""} dans « Téléchargements »`, 6000); return; }
          if (quoi === "fichier") { const i = D.createElement("input"); i.type = "file"; i.accept = ".srt,.vtt,.txt,text/plain,text/vtt"; i.onchange = async () => { const f = i.files[0]; if (f) lisSous(await f.text(), f.name); }; i.click(); return; }
          if (!l.length) return; arrete(true); const N = copie(P), L = SS.liste(N);
          if (quoi === "cache") { const tous = L.every(i => i.off); L.forEach(i => { if (tous) delete i.off; else i.off = 1; }); pose(P, N, tous ? "Montrer les sous-titres" : "Cacher les sous-titres"); }
          else if (quoi === "allure") { const a = SS.complete(arg); L.forEach(i => SS.habille(i, a)); pose(P, N, "Sous-titres : " + SS.ALLURES[arg][0].toLowerCase()); E.polices(); }
          else if (quoi === "durees") { L.forEach((i, k) => { const n = L[k + 1], max = (n ? n.de - .04 : pl.tout) - i.de; i.d = r4(Math.max(.3, Math.min(SS.duree(i.texte), max))); }); pose(P, N, "Durées d'après les phrases"); S.dit("Chaque sous-titre reste le temps de le lire", 4000); }
          else if (quoi === "jette") { N.t = N.t.filter(i => !i.st); if (sel && sel.g === "t" && !N.t.some(i => i.id === sel.id)) sel = null; pose(P, N, "Retirer les sous-titres"); }
          else if (quoi === "seul") { const i = objet(), o = i && N.t.find(y => y.id === i.id); if (!o) return; delete o.st; pose(P, N, "Un texte à part"); }
          TT.dessine(); Pa.montre(); rafraichit();
        },
        retire() {
          arrete(true); const s = sel || {}; if (s.g === "t" || s.g === "s") { const N = copie(P); N[s.g] = N[s.g].filter(x => x.id !== s.id); sel = null; pose(P, N, s.g === "t" ? "Retirer" : "Retirer le son"); Pa.montre(); rafraichit(); return; } if (s.g === "p") { O.change(N => { const c = N.c.find(x => x.id === s.id); if (c) delete c.p; }, "Retirer le passage"); Pa.montre(); rafraichit(); return; }
          const x = s.g === "c" ? pl.l.find(y => y.c.id === s.id) : clipA(T); if (!x) { rafraichit(); return; } const N = copie(P); N.c.splice(x.i, 1); if (N.c.length) delete N.c[N.c.length - 1].p; sel = null; if (!N.c.length) { delete N.f.r; delete N.f.libre; } const t = T > x.a ? T - (x.d - x.ts) : Math.min(T, x.de + .001); pose(P, N, "Retirer le morceau"); va(t); montreVide(); Pa.montre(N.c.length ? undefined : "film");
        },
        double() {
          const s = sel || {}, N = copie(P); if (s.g === "t") { const i = N.t.find(x => x.id === s.id), n = Object.assign(copie(i), { id: StudioTextes.idNeuf(), x: r4(StudioTextes.val(i, "x") + .03), y: r4(StudioTextes.val(i, "y") + .04) }); N.t.push(n); sel = { g: "t", id: n.id }; } else if (s.g === "s") { const c = N.s.find(x => x.id === s.id), n = Object.assign(copie(c), { id: neuf("s"), de: r4(Math.min(c.de + TT.longS(c), Math.max(0, pl.tout - .2))) }); N.s.push(n); sel = { g: "s", id: n.id }; } else { const x = clipX(); if (!x) return; const n = Object.assign(copie(x.c), { id: neuf("c") }); delete N.c[x.i].p; N.c.splice(x.i + 1, 0, n); sel = { g: "c", id: n.id }; } pose(P, N, "Dupliquer"); if (sel.g === "c") { const y = pl.l.find(z => z.c.id === sel.id); va(y.de + y.te + .001); } Pa.montre(); rafraichit();
        },
        fige() {
          arrete(true); const x = clipA(T); if (!x) return; if (x.c.g !== "video") { S.dit("C'est déjà une image fixe : sa durée se règle dans « Morceau »", 4000); return; } const c = x.c, S_ = source(c.s), u = T - x.de, s = S_.quandDe(S_.rangDe(StudioFilm.instant(x, T, S_))), f = { id: neuf("c"), s: c.s, g: "fige", a: r5(s + .25 / S_.ips), d: 2 }, N = copie(P), r = enDeux(c, u), qui = F.VF.places(c, s + 1e-4, S_.l / S_.h); if (c.r) f.r = copie(c.r); if (qui && qui.length) f.r = Object.assign({}, f.r, { suj: Object.assign({}, (c.r || {}).suj, { p: qui.map(y => y.p.map(r4)) }) }); if (c.entier) f.entier = 1; if (c.mv && c.mv.t) { const k = StudioFilm.bouge(c, u, (c.r || {}).cadre, dansScene(c.id)); f.r = Object.assign({}, f.r, { cadre: Object.assign({}, k, { auto: 0 }) }); delete f.r.cadre.r; }
          if (r) N.c.splice(x.i, 1, r[0], f, r[1]); else if (u < x.d / 2) N.c.splice(x.i, 0, f); else { if (c.p) { f.p = copie(c.p); delete N.c[x.i].p; } N.c.splice(x.i + 1, 0, f); } sel = { g: "c", id: f.id }; pose(P, N, "Arrêt sur image"); va(pl.l.find(z => z.c.id === f.id).de + .05); Pa.montre("morceau");
        },
        ajoute() { arrete(); cherche("Ajouter au film", "Une vidéo ou une image se place à la fin ; un son, au début. Ils se glissent ensuite où l'on veut.", [["image", "Une image du site"], ["son", "Un son du site"], ["video", "Une vidéo du site", "fort"]], "video/*,image/*,audio/*"); },
        musique() { arrete(); cherche("Une musique, un son", "Il se pose sous le film, à l'endroit du curseur.", [["son", "Un son du site", "fort"]], "audio/*,video/*", async l => { const ok = (await ouvreTous(l)).filter(x => x.S.sorte === "son" || x.S.pisteSon || x.S.sorte === "video"); if (!ok.length) return; const N = copie(P), d0 = T < .2 ? 0 : r4(T); ok.forEach(x => { const c = { id: neuf("s"), s: x.n, de: d0, a: 0, b: r5(x.S.duree) }, reste = pl.tout - d0; if (pl.tout && c.b > reste + .2) { c.b = r5(Math.max(.5, reste)); c.fs = Math.min(1.5, reste / 3); } N.s.push(c); sel = { g: "s", id: c.id }; }); premiere = premiere || ok[0].s; pose(P, N, "Ajouter un son"); TT.dessine(); Pa.montre("son"); S.clavier(); }); },
        voix: () => enregistreVoix(), remplace() {
          const x = clipX(); if (!x) return; cherche("Remplacer ce morceau", "Il garde sa place, sa durée et ses réglages.", [["image", "Une image du site"], ["video", "Une vidéo du site", "fort"]], "video/*,image/*", async l => { const y = (await ouvreTous(l.slice(0, 1))).filter(z => z.S.sorte !== "son")[0]; if (!y) return; const N = copie(P), c = N.c[x.i], d = x.d; c.s = y.n; if (y.S.sorte === "image") { c.g = "image"; c.d = r4(d); ["a", "b", "v", "vc", "vk", "va", "inv", "vpts"].forEach(k => delete c[k]); } else { const a0 = c.a || 0; c.g = "video"; delete c.d; c.a = 0; if (c.vc) c.vc = c.vc.map(p => [r5(p[0] - a0), p[1]]); const b = VI.quand(Object.assign({}, c, { inv: 0 }), d); c.b = r5(Math.min(y.S.duree, b)); } if (c.r && c.r.cadre) { const r = c.r.cadre; if (r.auto) delete c.r.cadre; } if (c.mv && /^(points|suit)$/.test(c.mv.t)) delete c.mv; delete c.su; if (c.r && c.r.suj) { delete c.r.suj.p; delete c.r.suj.t; } pose(P, N, "Remplacer"); rafraichit(); Pa.montre(); });
        },
        incruste(sorte) { arrete(); cherche(sorte === "image" ? "Poser une image" : "Poser une vidéo", "Par-dessus le film : on la glisse et on l'agrandit sur l'image.", [[sorte, sorte === "image" ? "Une image du site" : "Une vidéo du site", "fort"]], sorte + "/*", async l => { for (const y of (await ouvreTous(l)).filter(z => z.S.sorte !== "son")) E.ajouteObjet(incruste_(y)); }); },
        changeObjet() { const i = objet(); if (!i) return; cherche("Remplacer", "Elle garde sa place et ses animations.", [["image", "Une image du site"], ["video", "Une vidéo du site"]], "image/*,video/*", async l => { const y = (await ouvreTous(l.slice(0, 1))).filter(z => z.S.sorte !== "son")[0]; if (!y) return; const N = copie(P), o = N.t.find(z => z.id === i.id); o.s = y.n; o.g = y.S.sorte; if (o.g === "video") { o.a = 0; o.b = r5(y.S.duree); o.d = Math.min(o.d, o.b); } delete o.su; if (o.r) { delete o.r.cadre; if (o.r.suj) { delete o.r.suj.p; delete o.r.suj.t; } } pose(P, N, "Remplacer"); rafraichit(); }); },
        retoucheObjet: () => Pa.montre("recadrer"),
        detache() { const x = clipX(); if (!x || x.c.g !== "video") return; const N = copie(P), c = N.c[x.i], n = { id: neuf("s"), s: c.s, de: r4(x.de), a: c.a, b: c.b }; ["v", "vc", "vk", "va", "inv", "vol", "vpts", "fe", "fs", "bal", "grave", "aigu", "coupe", "voix", "ton"].forEach(k => { if (c[k] != null) { n[k] = copie(c[k]); if (!/^(v|vc|vk|va|inv)$/.test(k)) delete c[k]; } }); c.muet = 1; N.s.push(n); sel = { g: "s", id: n.id }; pose(P, N, "Détacher le son"); TT.dessine(); Pa.montre("son"); },
        envers() { const x = clipX(); if (x) { O.ecris("c.inv", x.c.inv ? null : 1, x.c.inv ? "À l'endroit" : "À l'envers"); Pa.montre(); } }, muet() { const x = clipX(); if (x) { O.change(N => { const c = N.c[x.i]; if (c.muet) delete c.muet; else c.muet = 1; }, "Couper le son"); Pa.montre(); } },
        debutIci: () => bordIci(true), finIci: () => bordIci(false), photo: () => gardeImage(),
        fond() { A.question(S, { titre: "Un fond de couleur", corps: `<p>Un morceau tout uni, pour un titre ou une respiration.</p><label>Couleur<input type="color" data-c="c" value="#281467"></label><label class="at-case"><input type="checkbox" data-c="deux">En dégradé, vers<input type="color" data-c="d" value="#9781ff"></label>`, boutons: [["", "Annuler"], ["ok", "Ajouter", "fort"]] }).then(async ({ r, c, deux, d }) => { if (!r) return; const f = await uni(c, deux ? d : ""); S.ajoute([A.deFichier(f)], P.c.length && clipX() ? { rang: clipX().i + (T > clipX().de + clipX().d / 2 ? 1 : 0) } : null); }); },
      };
      return G;
    }
    async function uni(a, b) { const R = P.f.r || 16 / 9, c = D.createElement("canvas"); c.width = R >= 1 ? 1920 : Math.round(1920 * R); c.height = Math.round(c.width / R); const x = c.getContext("2d"); if (b) { const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; } else x.fillStyle = a; x.fillRect(0, 0, c.width, c.height); return new File([await new Promise(r => c.toBlob(r, "image/png"))], `Fond ${a.slice(1)}.png`, { type: "image/png" }); }
    function incruste_(y) { const i = { id: StudioTextes.idNeuf(), g: y.S.sorte, s: y.n, de: T, d: 4, x: .5, y: .5, l: r4(Math.min(.42, .6 * naturel(y.S) / (P.f.r || 1.78))), in: { t: "fondu", d: .4 }, out: { t: "fondu", d: .4 } }; if (i.g === "video") { i.a = 0; i.b = r5(y.S.duree); i.d = r4(Math.min(y.S.duree, Math.max(1, pl.tout - T || 4))); } return i; }
    function bordIci(debut) {         // le morceau commence, ou finit, là où est le curseur
      arrete(true); const x = clipX(), r = x && enDeux(x.c, T - x.de); if (!r) { S.dit("Le curseur est déjà au bord du morceau", 3000); rafraichit(); return; } const N = copie(P), n = r[debut ? 1 : 0]; n.id = x.c.id; if (!debut && x.c.p) n.p = x.c.p; N.c[x.i] = n; pose(P, N, debut ? "Commencer ici" : "Finir ici"); const y = pl.l[x.i]; va(debut ? y.de + y.te + .001 : y.a - y.ts - .5 / ips());
    }
    const val_ = (i, k) => StudioTextes.val(i, k); E.dureeVoulue = mod => { const x = mod && StudioTextes.MODELES.find(y => y[0] === mod); if (x && x[3].dur) return undefined; return r4(Math.max(1.5, Math.min(4, pl.tout - T > 1.5 ? pl.tout - T : 4))); };
    function clarteSous(i) {          // de 0 à 255 : la lumière du film, là où le texte se pose
      try { if (!scene) return 0; const [L, H] = taille0, c = D.createElement("canvas"), b = StudioTextes.boite(i, L, H); c.width = 48; c.height = 27; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(E.film({ l: 96, h: pair(96 * H / L) }), 0, 0, 48, 27); const l = borne(b.l / L, .1, 1), h = borne(b.h / H, .1, 1), d = g.getImageData(Math.round(borne(val_(i, "x") - l / 2, 0, .9) * 48), Math.round(borne(val_(i, "y") - h / 2, 0, .9) * 27), Math.max(1, Math.round(l * 48)), Math.max(1, Math.round(h * 27))).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; return s / (d.length / 4); } catch (e) { return 0; }
    }
    E.ajouteObjet = i => {
      if (i.g === "texte" && !["coul", "deg", "cont", "omb", "halo", "creux"].some(k => i[k]) && (!i.fond || /^(trait|barre)$/.test(i.fond)) && clarteSous(i) > 165) { i.coul = "#0b0a10"; if (i.suite && i.suite.coul) i.suite.coul = "#4b3bb0"; }      // un titre blanc ne se lit pas sur une image claire
      if (!pl.l.length) { S.dit("Il faut d'abord une vidéo, une image ou un fond : « Ajouter »", 6000); return; } arrete(true); const de = i.in ? i.in.d || .6 : 0, N = copie(P); i.de = r4(Math.max(0, Math.min(T - de - .03, pl.tout - Math.min(i.d, pl.tout)))); N.t.push(i); sel = { g: "t", id: i.id }; pose(P, N, i.g === "texte" ? "Ajouter un texte" : i.g === "forme" ? "Ajouter une forme" : "Poser « " + nomDe(i.s) + " »"); E.polices();
      if (T < i.de + de + .03) va(Math.min(i.de + de + .04, i.de + i.d / 2)); else rafraichit(); TT.dessine(); Pa.montre("textes"); volet.scrollTop = 0; if (i.g === "texte") { const z = volet.querySelector("textarea"); if (z) { z.focus({ preventScroll: true }); z.select(); } } else S.clavier();
    };
    E.place = (i, x, y) => StudioTextes.colle(i, x, y, taille0[0], taille0[1], dansScene(i.id));
    E.volumeJuste = a => { const S_ = source(a.s), o = S_ && S_.son && S_.son.cretes(); if (!o || !o.fini) return null; const i = Math.floor((a.a || 0) * o.pas), j = Math.min(o.v.length, Math.ceil((a.b || S_.duree) * o.pas)), e = Array.from(o.rms.subarray(i, j)).sort((x, y) => y - x), n = Math.max(1, Math.round(e.length * .5)); const moy = Math.sqrt(e.slice(0, n).reduce((x, y) => x + y, 0) / n); if (!(moy > 1e-4)) return 100; return Math.round(borne(100 * .1 / moy, 5, 200)); };      // environ -20 dB, la hauteur d'une voix posée
    async function enregistreVoix() { // le micro, pendant que le film passe sans son ; gardé en wav
      const md = W.navigator.mediaDevices; if (!md || !md.getUserMedia) { S.dit("Le micro n'est pas accessible ici. Une voix enregistrée ailleurs s'ajoute avec « Une musique, un son… »", 8000); return; } arrete(); let flux; try { flux = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { S.dit("Le micro n'a pas été autorisé", 6000); return; }
      const ac = new W.AudioContext(), en = ac.createMediaStreamSource(flux), ps = ac.createScriptProcessor(4096, 1, 1), l = [], de = T; let n = 0, fini = false; ps.onaudioprocess = ev => { const x = ev.inputBuffer.getChannelData(0); l.push(new Float32Array(x)); n += x.length; }; en.connect(ps); ps.connect(ac.destination); F_muet = true; if (pl.l.length) lecture(T, 0, () => stop()); S.dit("On enregistre : parler maintenant", 0, ["Arrêter", () => stop()]);
      async function stop() {
        if (fini) return; fini = true; F_muet = false; arrete(); en.disconnect(); ps.disconnect(); flux.getTracks().forEach(t => t.stop()); const tx = ac.sampleRate; ac.close().catch(() => {}); S.dit(""); if (n < tx * .3) return; const b = new DataView(new ArrayBuffer(44 + n * 2)), mot = (p, s) => [...s].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0))); mot(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); mot(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, tx, true); b.setUint32(28, tx * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); mot(36, "data"); b.setUint32(40, n * 2, true); let p = 44; for (const x of l) for (let i = 0; i < x.length; i++, p += 2) b.setInt16(p, borne(x[i], -1, 1) * 32767, true);
        const x = (await ouvreTous([A.deFichier(new File([b.buffer], "Ma voix.wav", { type: "audio/wav" }))]))[0]; if (!x) return; const N = copie(P), c = { id: neuf("s"), s: x.n, de: r4(de), a: 0, b: r5(x.S.duree), voix: 1 }; N.s.push(c); sel = { g: "s", id: c.id }; pose(P, N, "Ma voix"); va(de); Pa.montre("son");
      }
    }
    let F_muet = false; E.micro = !!(W.navigator.mediaDevices && W.navigator.mediaDevices.getUserMedia) && !(window.ATELIER_MAC && !window.ATELIER_MAC.micro);

    /* ---------- la barre du haut, les menus ---------- */
    S.q(".at-gestes").innerHTML = `<button data-a="annule" title="Annuler (⌘Z)" aria-label="Annuler">↶</button><button data-a="refait" title="Rétablir (⇧⌘Z)" aria-label="Rétablir">↷</button><button data-a="partage" title="Sans et avec les réglages, côte à côte">Avant / après</button><span class="st-zoom"><button data-a="moins" title="Réduire (⌘−)" aria-label="Réduire">−</button><button data-a="zoom" title="Voir en entier, ou à 100 %"></button><button data-a="plus" title="Agrandir (⌘+)" aria-label="Agrandir">+</button></span><button data-a="menu" title="Montages gardés, copier les réglages, FilmCraft…" aria-label="Plus">⋯</button>`;
    S.q(".at-garde").textContent = "Enregistrer la vidéo…"; S.q(".at-garde").title = "Choisir la taille, la qualité, et où la ranger"; const titreB = S.q("header b"); titreB.innerHTML = "Studio vidéo<small></small>"; const but = a => S.q(`.at-gestes [data-a=${a}]`); V.surZoom = k => { but("zoom").textContent = Math.round(k * 100) + " %"; };
    const nomFilm = () => garde && garde.nom || premiere && premiere.nom || "";
    function barre() { const ok = !!P.c.length; titreB.lastChild.textContent = nomFilm(); titreB.title = nomFilm(); but("annule").disabled = !rang; but("refait").disabled = rang >= faits.length - 1; but("annule").title = rang ? `Annuler : ${faits[rang].nom} (⌘Z)` : "Annuler (⌘Z)"; but("partage").classList.toggle("on", V.partage()); S.q(".at-garde").disabled = !ok; }
    const G = { annule: () => S.annule(), refait: () => S.refait(), partage: () => { V.partage(!V.partage()); barre(); }, moins: () => V.zoome(V.zoom() / 1.25), plus: () => V.zoome(V.zoom() * 1.25), zoom: () => { if (Math.abs(V.zoom() - 1) < .01) V.ajuste(); else V.zoome(1); }, menu: () => { const r = but("menu").getBoundingClientRect(); ouvreMenu([["garde", "Garder le montage", "⌘S", !P.c.length], ["montages", "Les montages gardés…", ""], ["photo", "Garder l'image sous le curseur…", "", !scene], null, ["copieR", "Copier les réglages de l'image", "⌥⌘C", !vise()], ["colleR", "Coller les réglages", "⌥⌘V", !reglesCopies || !vise()], null, ["ajoute", "Ajouter des fichiers…", "⌘O"], ["fond", "Ajouter un fond de couleur…", ""], ["filmcraft", "Ouvrir ces vidéos dans FilmCraft…", "", !sources.size]], r.left, r.bottom + 4); } };
    S.q(".at-gestes").onclick = ev => { const b = ev.target.closest("[data-a]"); if (!b || S.occupe) return; G[b.dataset.a](); if (b.dataset.a !== "menu") S.clavier(); };
    let reglesCopies = null; const QUOI = () => Pa.COULEURS.concat(["filtre", "bord"]);
    const MENU = {
      garde: () => gardeVite(), montages: () => A.montages(S, garde), photo: () => gardeImage(), ajoute: () => E.gestes.ajoute(), fond: () => E.gestes.fond(), filmcraft: () => A.filmcraft(S, [...sources.values()].map(x => x.s)),
      copieR() { const v = vise(); reglesCopies = Pa.extrait(copie(v.r), QUOI()); S.dit("Réglages copiés", 3000); }, colleR() { if (!reglesCopies) return; E.change(r => { QUOI().forEach(k => delete r[k]); Object.assign(r, copie(reglesCopies)); }, "Coller les réglages"); Pa.synchro(); },
      coupe: () => E.gestes.coupe(), retire: () => E.gestes.retire(), double: () => E.gestes.double(), fige: () => E.gestes.fige(), detache: () => E.gestes.detache(), remplace: () => E.gestes.remplace(), envers: () => E.gestes.envers(), muet: () => E.gestes.muet(), copier: () => copier(), coller: () => coller(), debutIci: () => bordIci(true), finIci: () => bordIci(false), recadrer: () => Pa.montre("recadrer"),
    };
    function ouvreMenu(l, x, y) { const deja = !menu.hidden; menu.hidden = true; if (deja) return; menu.innerHTML = l.map(e => e ? `<button data-m="${e[0]}"${e[3] ? " disabled" : ""}>${e[1]}<small>${e[2] || ""}</small></button>` : "<hr>").join(""); menu.hidden = false; const s = scene_.getBoundingClientRect(); menu.style.left = borne(x - s.left, 6, scene_.clientWidth - menu.offsetWidth - 6) + "px"; menu.style.top = borne(y - s.top, 6, Math.max(6, scene_.clientHeight - menu.offsetHeight - 6)) + "px"; const b = menu.querySelector("button:not(:disabled)"); if (b) b.focus(); }
    async function lisSous(txt, nom) { // un fichier .srt ou .vtt : ses sous-titres, à leurs heures
      const SS = StudioSousTitres, l = SS.lis(txt).filter(x => x[0] < pl.tout - .05), deja = SS.liste(P), s_ = n => n > 1 ? "s" : ""; if (!pl.l.length) { S.dit("Il faut d'abord une vidéo ou une image : « Ajouter »", 6000); return; } if (!l.length) { S.dit(`Aucun sous-titre lu dans « ${nom} » : il faut un fichier .srt ou .vtt`, 8000); return; } let plus = false;
      if (deja.length) { const r = await A.question(S, { titre: "Sous-titres", corps: `<p>Le film a déjà ${deja.length} sous-titre${s_(deja.length)}.</p>`, boutons: [["", "Annuler"], ["plus", "Ajouter à ceux-là"], ["ok", "Les remplacer", "fort"]] }); if (!r || !r.r) return; plus = r.r === "plus"; }
      arrete(true); const N = copie(P), a = deja[0] ? SS.allure(deja[0]) : null; if (!plus) N.t = N.t.filter(i => !i.st); l.forEach(([de, fin, t]) => N.t.push(SS.neuf(de, Math.min(fin, pl.tout) - de, t, a))); if (sel && sel.g === "t" && !N.t.some(i => i.id === sel.id)) sel = null; pose(P, N, "Sous-titres de « " + nom + " »"); E.polices(); TT.dessine(); Pa.montre("textes"); rafraichit(); S.dit(`${l.length} sous-titre${s_(l.length)} posé${s_(l.length)}`, 5000);
    }
    function menuMorceau(ev, g) { const v = g === "c", x = v && clipX(), vid = x && x.c.g === "video"; menu.hidden = true; ouvreMenu([["coupe", "Couper ici", "S"], ["double", "Dupliquer", "⌘D"], ["copier", "Copier", "⌘C"], ["retire", "Retirer", "⌫"]].concat(v ? [null, ["debutIci", "Commencer au curseur", "I"], ["finIci", "Finir au curseur", "O"], ["recadrer", "Recadrer", "C"]].concat(vid ? [["fige", "Arrêt sur image", ""], ["envers", x.c.inv ? "Remettre à l'endroit" : "Mettre à l'envers", ""], ["muet", x.c.muet ? "Remettre le son" : "Couper le son", ""], ["detache", "Détacher le son", "", x.c.muet]] : []).concat([["remplace", "Remplacer…", ""]]) : []), ev.clientX, ev.clientY); }
    menu.onclick = ev => { const b = ev.target.closest("[data-m]"); if (!b) return; menu.hidden = true; S.clavier(); MENU[b.dataset.m](); }; const dehors = ev => { if (!menu.hidden && !menu.contains(ev.target) && !ev.target.closest("[data-a=menu]")) menu.hidden = true; }; S.R.addEventListener("pointerdown", dehors, true);
    function copier() { const s = sel || {}, o = s.g === "t" || s.g === "s" ? P[s.g].find(x => x.id === s.id) : clipX() && clipX().c; if (!o) return; presse = { g: s.g === "t" || s.g === "s" ? s.g : "c", o: copie(o), t: Date.now(), de: S }; S.dit("Copié. ⌘V le pose au curseur", 2500); }
    function coller() { if (!presse || presse.de !== S) return; const N = copie(P), o = copie(presse.o); if (presse.g === "c") { o.id = neuf("c"); delete o.p; const x = clipX(), k = x ? T > x.de + x.d / 2 ? x.i + 1 : x.i : N.c.length; N.c.splice(k, 0, o); } else { o.id = neuf(presse.g); o.de = r4(Math.min(T, Math.max(0, pl.tout - .2))); N[presse.g].push(o); } sel = { g: presse.g, id: o.id }; pose(P, N, "Coller"); if (presse.g === "c") { const y = pl.l.find(z => z.c.id === o.id); va(y.de + y.te + .001); } else rafraichit(); Pa.montre(presse.g === "s" ? "son" : presse.g === "t" ? "textes" : undefined); E.polices(); }

    /* ---------- sortir la vidéo ---------- */
    const QUALITES = A.QUALITES, TAUXSON = 160e3, entend = () => !P.f.muet && voixDe().length > 0;
    async function panneauSortie() {
      const [L, H] = taille0, d = pl.duree, petit = Math.min(L, H), auto = ips(), muet = !entend(), tailles = [[1, `La plus belle (${L} × ${H})`]].concat([1080, 720, 540, 360].filter(p => p < petit - 1).map(p => [p / petit, `${pair(L * p / petit)} × ${pair(H * p / petit)}`])), octets = (t, qu, son, i) => (A.debitDe(L * t, H * t, i, QUALITES[qu][1]) + (son ? TAUXSON : 0)) * d / 8;
      let t0 = 1, q0 = "normale"; for (const [t] of tailles) { t0 = t; if (octets(t, "normale", !muet, auto) < A.LOURD * .9) break; } if (octets(t0, "normale", !muet, auto) > A.LOURD * .9) q0 = "legere"; const nomI = i => String(Math.round(i * 100) / 100).replace(".", ","), cad = [...new Set([auto, 24, 25, 30, 50, 60])];
      return A.question(S, {
        titre: "Enregistrer la vidéo", corps: `<label>Nom<input type="text" data-c="nom" value="${esc(A.nomLibre(nomFilm() || "Film", "montage"))}" maxlength="120"></label><label>Taille<select data-c="taille">${tailles.map(([t, l]) => `<option value="${t}"${t === t0 ? " selected" : ""}>${l}</option>`).join("")}</select></label><label>Qualité<select data-c="qualite">${Object.keys(QUALITES).map(x => `<option value="${x}"${x === q0 ? " selected" : ""}>${QUALITES[x][0]}</option>`).join("")}</select></label><label>Images<select data-c="ips">${cad.map((x, i) => `<option value="${x}"${i ? "" : " selected"}>${nomI(x)} par seconde${i ? "" : ", comme le film"}</option>`).join("")}</select></label><label class="at-case"><input type="checkbox" data-c="son"${muet ? " disabled" : " checked"}>Garder le son</label><p class="at-poids"></p>`,
        boutons: [["", "Annuler"], ["ordi", "Garder sur l'ordinateur"], ["site", "Enregistrer sur le site", "fort"]],
        prete: v => { const c = n => v.querySelector(`[data-c=${n}]`), calcule = () => { const o = octets(+c("taille").value, c("qualite").value, c("son").checked, +c("ips").value), trop = o > A.LOURD, e = v.querySelector(".at-poids"); e.textContent = `${A.duree(d)} de film, environ ${M.taille(o)}.` + (trop ? " Le site prend 40 Mo au plus : choisir une taille ou une qualité plus petite, ou garder la vidéo sur l'ordinateur." : ""); e.classList.toggle("trop", trop); v.querySelector("[data-r=site]").disabled = trop; }; v.addEventListener("change", calcule); calcule(); },
      });
    }
    async function sors(o) {          // o : { taille, qualite, ips, son } → le fichier, ou rien si on l'arrête
      arrete(true); montreEssai(null); while (capture || enMarche) await attends(20); const [L, H] = taille0, l = pair(L * o.taille), h = pair(H * o.taille), i = +o.ips || ips(); let t0 = Date.now(), stop = false; sort = true; F.arrete(); const dis = p => { const e = (Date.now() - t0) / 1000, reste = p > .03 ? e / p - e : 0; S.attente(reste > 1 ? `La vidéo se fabrique… encore ${A.duree(reste)}` : "La vidéo se fabrique…", p, () => { stop = true; }); }, arret = () => stop || S.fini || S.mort; dis(0);
      try {
        await StudioTextes.polices(P.t); if (F.vifs(pl)) {      // d'abord la découpe de toutes les images : chacune se calme d'après ses voisines
          prepare_ = true; F.detoureTout(pl, i, 0); const d0 = F.VF.etat().faits; try { for (let e; (e = F.VF.etat()).faits < e.tout && !arret();) { const f = (e.faits - d0) / Math.max(1, e.tout - d0), s = (Date.now() - t0) / 1000, r = f > .04 ? s / f - s : e.reste || 0; S.attente(r > 1 ? `On découpe chaque image… encore ${A.duree(r)}` : "On découpe chaque image…", f, () => { stop = true; }); await attends(150); } } finally { prepare_ = false; cleD = ""; } if (arret()) return null; t0 = Date.now(); dis(0);
        }
        const son = o.son && entend() ? StudioFilm.son(pl, source, { debit: TAUXSON, arret }) : null; if (son) son.catch(() => {}); return await StudioFilm.sors(F, pl, { l, h, ips: i, debit: A.debitDe(l, h, i, QUALITES[o.qualite || "normale"][1]), son, avance: dis, arret }); } finally { sort = false; S.attente(""); m.allege && m.allege(); prevoit(); rafraichit(); }
    }
    S.sors = sors;
    S.enregistre = async () => {
      if (S.occupe || S.q(".at-dial") || sort) return null; if (!P.c.length) { S.dit("Il n'y a encore rien dans le film", 5000); return null; } arrete(); const o = await panneauSortie(); if (!o.r) return null; let k = null; o.taille = +o.taille; const nom = o.nom || "Film";
      try {
        const b = await sors(o); if (!b) { if (!S.fini) S.dit("Arrêté : rien n'a été enregistré", 5000); return null; } S.dernierRendu = b;
        if (o.r === "site") { if (b.size > A.LOURD) throw new Error(`${M.taille(b.size)}, c'est trop lourd pour le site : choisir une qualité plus petite`); k = await A.range(S, b, nom, "mp4", premiere && premiere.media); if (!k) { S.attente(""); return null; } } else A.surOrdi(S, b, A.nomFichier(nom) + ".mp4");
        await gardeMontage(nom, k); S.garde = Date.now(); if (k) await A.garde(S, k, `Enregistrée sur le site (${M.taille(b.size)})`, S.pose || premiere && premiere.pose); else S.dit(`La vidéo est dans « Téléchargements » (${M.taille(b.size)})`, 10000);
      } catch (e) { S.dit("Pas enregistrée : " + A.raison(e), 14000); }
      S.attente(""); barre(); S.clavier(); return k;
    };
    async function gardeImage() {     // l'image sous le curseur, en grand
      if (!scene || S.occupe) return; arrete(); const [L, H] = taille0, { r, nom, type } = await A.question(S, { titre: "Garder cette image", corps: `<label>Nom<input type="text" data-c="nom" maxlength="120" value="${esc((nomFilm() || "Film") + " " + ditHeure(T).replace(":", " min ").replace(",", "."))}"></label><label>Format<select data-c="type"><option value="image/jpeg">JPEG</option><option value="image/png">PNG, sans perte</option></select></label><p>${L} × ${H} points.</p>`, boutons: [["", "Annuler"], ["ordi", "Sur l'ordinateur"], ["site", "Sur le site", "fort"]] }); if (!r) return;
      try { S.attente("L'image se prépare…"); const s = F.compose(scene, L, H, {}), t = F.montre(scene, s, {}), c = D.createElement("canvas"); c.width = L; c.height = H; c.getContext("2d").drawImage(t, 0, 0); F.rends(s); const b = await new Promise(f => c.toBlob(f, type, .93)), ext = type === "image/png" ? "png" : "jpg"; if (r === "site") { const k = await A.range(S, b, nom || "Image du film", ext, premiere && premiere.media); if (k) await A.garde(S, k, "L'image est sur le site"); } else { A.surOrdi(S, b, A.nomFichier(nom || "Image du film") + "." + ext); S.dit("L'image est dans « Téléchargements »", 7000); } } catch (e) { S.dit("Pas gardée : " + A.raison(e), 9000); } S.attente(""); V.peint();
    }

    /* ---------- garder le montage, le reprendre ---------- */
    S.change = () => !!P.c.length && JSON.stringify(P) !== gardeP;
    const fondDe = x => x.r && x.r.suj && x.r.suj.fond && x.r.suj.fond.s, employees = () => { const l = new Set(P.c.concat(P.t, P.s).flatMap(x => [x.s, fondDe(x)]).filter(Boolean)); return [...sources.values()].filter(x => l.has(x.n)); };
    async function gardeMontage(nom, k, suivi) { // sur cet ordinateur : le projet, et ce qu'il emploie ; k : la vidéo du site qui en sort
      try {
        const l = []; for (const x of employees()) l.push(Object.assign({ n: x.n, nom: x.s.nom, sorte: x.S ? x.S.sorte : x.s.sorte }, x.s.media ? { k: x.s.media.k } : { fichier: await x.s.lis() })); const sortie = k || (premiere ? A.cleDe(premiere) : "");
        const g = { id: garde ? garde.id : "m" + Date.now().toString(36), studio: 1, nom: nom || nomFilm() || "Film", quand: Date.now(), projet: JSON.stringify(P), taille0, premiere: premiere && premiere.nom, sorties: [...new Set([...(garde && garde.sorties || []), sortie])].filter(Boolean), sources: l }; await A.RESERVE.pose(g, suivi); garde = g; if (sortie) A.noteSortie(sortie, g.id); gardeP = JSON.stringify(P); S.garde = Date.now(); S.rate = ""; oublieB(); barre(); return true;
      } catch (e) { console.warn("montage", e); S.rate = A.raison(e); return false; }
    }
    S.gardeMontage = async () => { S.attente("Le montage se garde…"); const ok = await gardeMontage("", "", p => S.attente("Le montage se garde…", p)); S.attente(""); if (!ok) S.dit("Le montage n'a pas pu être gardé : " + S.rate, 10000); return ok; };
    async function gardeVite() { if (!P.c.length || S.occupe) return; if (await S.gardeMontage()) S.dit("Le montage est gardé sur cet ordinateur : « Montages » le retrouve", 6000); S.clavier(); }
    async function reprend(g) {
      S.attente("Le montage revient…"); const manque = [];
      for (const x of g.sources) { try { let s = x.s; if (!s) { const md = x.k && M.media(x.k); if (x.k && !md) throw new Error("il n'est plus sur le site"); s = Object.assign(md ? A.deMedia(md) : A.deFichier(await A.RESERVE.source(x)), { nom: x.nom, sorte: x.sorte }); } await ouvreSource(s, x.n); } catch (e) { console.warn("montage", x.nom, e); manque.push(x); } if (S.fini) return; }
      const N = JSON.parse(g.projet), perdus = new Set(manque.map(x => x.n)); N.f = N.f || {}; ["c", "t", "s"].forEach(k => { N[k] = (N[k] || []).filter(x => !x.s || !perdus.has(x.s)); N[k].forEach(x => { if (perdus.has(fondDe(x))) delete x.r.suj.fond; }); }); if (!g.memoire && !g.brouillon) garde = g; premiere = ((g.sources.find(x => x.nom === g.premiere) || g.sources[0] || {}).n && sources.get((g.sources.find(x => x.nom === g.premiere) || g.sources[0]).n) || {}).s || null;
      P = N; accorde(P); faits = [{ P, nom: "" }]; rang = 0; sel = null; T = 0; if (!g.brouillon && !g.memoire && !manque.length) gardeP = JSON.stringify(P); remplace(P); await E.polices(); S.attente(""); montreVide(); Pa.montre("morceau"); rafraichit(); if (manque.length) S.dit(manque.length > 1 ? `${manque.length} fichiers manquent : leurs morceaux ont été retirés` : `« ${manque[0].nom} » manque : ses morceaux ont été retirés`, 12000); S.clavier();
    }
    S.reprise = () => P.c.length ? [[], { memoire: 1, projet: JSON.stringify(P), premiere: premiere && premiere.nom, sources: employees().map(x => ({ n: x.n, nom: x.s.nom, sorte: x.s.sorte, s: x.s })) }] : [[]];
    function oublieB() { try { localStorage.removeItem(BROUILLON); } catch (e) {} }
    function noteTout() { clearTimeout(minuteB); if (S.jette || !S.change()) { if (S.jette || P.c.length) oublieB(); return; } try { localStorage.setItem(BROUILLON, JSON.stringify({ t: Date.now(), nom: nomFilm(), P, sources: employees().map(x => ({ n: x.n, nom: x.s.nom, sorte: x.s.sorte, k: x.s.media ? x.s.media.k : "" })) })); } catch (e) {} }
    const note = () => { clearTimeout(minuteB); minuteB = setTimeout(noteTout, 900); }; S.abrite = noteTout; S.oublie = () => { S.jette = true; oublieB(); }; W.addEventListener("pagehide", noteTout);

    /* ---------- le clavier ---------- */
    S.clavier = () => { const h = q(".st-hote"); if (h) h.focus({ preventScroll: true }); };
    const touche = ev => {
      if (S.q(".at-dial") || S.fini || ev.defaultPrevented) return; if (S.occupe) { if (ev.metaKey || ev.ctrlKey || ev.key === " ") ev.preventDefault(); return; } const c = ev.metaKey || ev.ctrlKey, k = ev.key.toLowerCase(), t = ev.target, ecrit = t.tagName === "INPUT" && t.type === "text" || t.tagName === "TEXTAREA" || t.isContentEditable, chiffre = t.tagName === "INPUT" && t.type === "number", fait = f => { ev.preventDefault(); f(); };
      if (c && k === "s") return fait(gardeVite); if (c && k === "e") return fait(S.enregistre); if (c && k === "o") return fait(() => E.gestes.ajoute()); if (ecrit && c && ev.key === "Enter" && (objet() || {}).st) return fait(() => E.gestes.sousTitre("suite")); if (ecrit) { if (ev.key === "Escape") fait(S.clavier); return; }
      if (c && k === "z") return fait(() => ev.shiftKey ? S.refait() : S.annule()); if (c && k === "y") return fait(S.refait); if (c && ev.altKey && ev.code === "KeyC") return fait(() => vise() && MENU.copieR()); if (c && ev.altKey && ev.code === "KeyV") return fait(() => vise() && MENU.colleR());
      if (!chiffre) { if (c && k === "c") return fait(copier); if (c && k === "x") return fait(() => { if (!sel || sel.g === "p") return; copier(); E.gestes.retire(); }); if (c && k === "v" && presse && presse.de === S && presse.t > entree) return fait(coller); }
      if (c && k === "k" || c && k === "b") return fait(() => E.gestes.coupe()); if (c && k === "d") return fait(() => E.gestes.double()); if (c && (k === "+" || k === "=")) return fait(G.plus); if (c && k === "-") return fait(G.moins); if (c && k === "0") return fait(V.ajuste); if (c && k === "1") return fait(() => V.zoome(1)); if (c && !chiffre && !/^[vqhw]$/.test(k)) ev.preventDefault(); if (c || chiffre && !/^(Escape|Enter| )$/.test(ev.key)) return;
      if (ev.key === " ") { if (!ev.repeat) fait(() => { if (t.tagName === "BUTTON") S.clavier(); lecture(); }); else ev.preventDefault(); return; }      // l'espace lit, même quand un bouton vient d'être cliqué
      if (ev.key === "Escape") { if (!menu.hidden) menu.hidden = true; else if (V.finTrace) { V.finTrace(); S.dit(""); } else if (V.enPipette()) { V.pipette(null); S.dit(""); } else if (joue) arrete(); else if (Pa.outil() === "sujet" && SJ.touche(ev)) ; else if (chiffre || t.type === "range") S.clavier(); else if (sel) choisit(null); else return; ev.preventDefault(); return; }
      if (ev.key === "Enter" && Pa.outil() === "recadrer" && !t.closest("button")) return fait(E.fini); if (t.tagName === "SELECT" || t.type === "range" && /^(Arrow|Home|End)/.test(ev.key)) return; if (menu.contains(t) && /^Arrow(Up|Down)$/.test(ev.key)) return fait(() => { const l = [...menu.querySelectorAll("button:not(:disabled)")], i = l.indexOf(t); l[(i + (ev.key === "ArrowUp" ? l.length - 1 : 1)) % l.length].focus(); });
      if (/^Arrow/.test(ev.key)) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key], f = ev.shiftKey ? 10 : 1, i = objet(); return fait(() => { if (V.enCadre()) V.decale(d[0] * f, d[1] * f); else if (i && E.boites().some(b => b.on)) E.poseBoite(i.id, { x: StudioTextes.val(i, "x") + d[0] * f / taille0[0], y: StudioTextes.val(i, "y") + d[1] * f / taille0[1] }, "fleche" + Date.now()); else if (d[0]) { if (ev.shiftKey) { arrete(); va(T + d[0]); } else image(d[0]); } else { const l = [0, ...pl.l.slice(1).map(x => x.de + x.te / 2), pl.duree], n = d[1] < 0 ? l.filter(x => x < T - .01).pop() : l.find(x => x > T + .01); arrete(); if (n != null) { va(n + .0005); TT.voitTete(); } } }); }
      if (ev.key === "Backspace" || ev.key === "Delete") return fait(() => E.gestes.retire()); if (ev.key === "Home") return fait(() => { va(0); TT.voitTete(); }); if (ev.key === "End") return fait(() => { va(pl.duree); TT.voitTete(); }); if (ev.altKey) return;
      if (k === ",") return fait(() => image(-1)); if (k === ".") return fait(() => image(1)); if (k === "+" || k === "=") return fait(() => TT.zoome(1.4)); if (k === "-") return fait(() => TT.zoome(1 / 1.4)); if (k === "s") return fait(() => E.gestes.coupe()); if (k === "n") return fait(() => E.gestes.sousTitre("ici")); if (k === "i") return fait(() => bordIci(true)); if (k === "o") return fait(() => bordIci(false));
      const o = { c: "recadrer", f: "filtres", r: "regler", e: "effets", l: "local", b: "bords", d: "sujet", m: "morceau", t: "textes", p: "passages" }[k]; if (o) fait(() => Pa.montre(o));
    }, relache = ev => { if (ev.key === " " && !/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) ev.preventDefault(); };
    S.R.addEventListener("keydown", touche); S.R.addEventListener("keyup", relache);
    const perdue = ev => { if (ev.target !== D.body && ev.target !== D.documentElement || D.body.classList.contains("at-choix")) return; ev.stopImmediatePropagation(); (ev.type === "keydown" ? touche : relache)(ev); }; W.addEventListener("keydown", perdue, true); W.addEventListener("keyup", perdue, true);
    V.surTient = oui => { q(".st-hote").classList.toggle("original", oui); };
    Object.assign(S, { va, lecture, arrete, pose, choisit, temps: () => T, sel: () => sel, etat: () => ({ T, sel, joue: !!joue, scene, sort, capture, enMarche: !!enMarche, faits: faits.map(f => f.nom), rang, taille: taille0, ips: ips(), essai: !!essai }), pret: async () => { for (let n = 0; n < 600 && (enMarche || capture || encore || S.occupe); n++) await attends(20); } });
    S.adieux.push(() => { noteTout(); arrete(true); montreEssai(null); [W].forEach(w => { w.removeEventListener("pagehide", noteTout); w.removeEventListener("keydown", perdue, true); w.removeEventListener("keyup", perdue, true); }); S.R.removeEventListener("pointerdown", dehors, true); clearTimeout(minuteV); clearTimeout(minuteB); clearTimeout(minuteD); clearTimeout(minuteR); TT.ferme(); V.ferme(); Pa.ferme(); O.ferme(); ec.ferme(); StudioTextes.oublie(m); F.ferme(); sources.forEach(x => { if (x.S) StudioFilm.ferme(x.S); }); m.ferme(); });
    barre();
  }
  return { monte, brouillon: lisB };
})();
