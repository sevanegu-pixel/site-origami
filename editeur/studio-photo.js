/* Origami Atelier : le Studio photo, pour retoucher une image sans quitter l'appli. Il s'ouvre dans la grande fenêtre des ateliers (voir ateliers.js), et rien ne vient du web.
   StudioPhoto.monte(S, A) : S est la séance de l'atelier ; A, ce qu'ateliers.js prête (question, range, surOrdi, nomLibre…).
   Une image ouverte : { s: sa source, nom, l, h, r: sa recette, faits: les pas pour « Annuler », i: où l'on en est, garde: la recette déjà enregistrée }.
   L'image enregistrée sur le site garde sa recette dans sa fiche (f.rt = { de: la clé de l'original, r }) : « Retoucher » la rouvre là où on l'avait laissée, depuis l'original.
   Ce qui se pose dessus (textes, formes, images) est dans studio-dessus.js ; une image posée se retouche à part, avec les mêmes outils (entre, quitte), et sa recette se range dans celle de la photo.
   Ce qui n'est pas enregistré reste dans la mémoire de l'appli (« mep-studio-brouillons ») : une fermeture par surprise ne perd rien. */
"use strict";
const StudioPhoto = (() => {
  const BROUILLONS = "mep-studio-brouillons", POINTS = 36e6, SITE = 1800, attends = ms => new Promise(r => setTimeout(r, ms));
  const lisB = () => { try { return JSON.parse(localStorage.getItem(BROUILLONS)) || {}; } catch (e) { return {}; } };
  const poseB = (k, r) => { const b = lisB(); if (r) b[k] = { r, t: Date.now() }; else delete b[k]; const l = Object.keys(b).sort((x, y) => b[y].t - b[x].t); l.slice(40).forEach(x => delete b[x]); for (let n = Object.keys(b).length; n; n--) try { localStorage.setItem(BROUILLONS, JSON.stringify(b)); return; } catch (e) { const v = Object.keys(b).filter(x => x !== k).sort((x, y) => b[x].t - b[y].t)[0]; if (!v) return; delete b[v]; } try { localStorage.setItem(BROUILLONS, "{}"); } catch (e) {} };      // plus de place : les plus vieux brouillons s'en vont
  const copie = o => JSON.parse(JSON.stringify(o)), texte = r => JSON.stringify(r, (k, v) => k === "v" ? undefined : v);
  let presse = null;                  // les réglages copiés d'une image, à coller sur une autre
  const enBlob = (c, type, q) => new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error("image trop grande pour cet ordinateur")), type, q));
  let webp = null; const saitWebp = async () => { if (webp == null) { const c = document.createElement("canvas"); c.width = c.height = 4; c.getContext("2d").fillRect(0, 0, 4, 4); webp = (await enBlob(c, "image/webp", .8)).type === "image/webp"; } return webp; };

  function monte(S, A) {
    const D = S.D, F = D.defaultView || window, M = xpMedias, photos = [], chaudes = []; let ici = -1, n = 0, minuteB = 0, occupe = false, dedans = null;      // dedans : l'image posée qu'on retouche à part
    const scene = S.q(".at-scene"); scene.classList.add("st"); S.R.classList.add("at-studio");
    scene.insertAdjacentHTML("afterbegin", `<nav class="st-rail" aria-label="Outils"></nav><aside class="st-volet" aria-label="Réglages"></aside><div class="st-milieu"><div class="st-dedans" hidden><button>← Revenir à la photo</button><span></span></div><div class="st-hote"></div><div class="st-bande" hidden></div></div><div class="st-menu" hidden></div>`);
    const q = s => scene.querySelector(s), bande = q(".st-bande"), menu = q(".st-menu"), m = StudioMoteur.ouvre(), p = () => dedans || photos[ici];
    m.surPerte = () => S.meurt();
    const E = {
      m, S, r: () => p() ? p().r : {}, img: () => p() && p().img, dit: (t, ms, g) => S.dit(t, ms, g), question: o => A.question(S, o), occupe: () => occupe, cle: () => p() ? p().id : 0,
      bouge: oui => { if (!oui) E.fige(); }, fige: () => { if (p()) p().suite = null; },
      change(fn, nom, suite) {
        const x = p(); if (!x || !x.img) return; const r = copie(x.r); fn(r); P.nettoie(r); if (JSON.stringify(r) === JSON.stringify(x.r)) return;
        if (suite && x.suite === suite && x.i === x.faits.length - 1 && x.i) x.faits[x.i] = { r, nom }; else { x.faits.length = x.i + 1; x.faits.push({ r, nom }); x.i++; if (x.faits.length > 300) { x.faits.shift(); x.i--; } }
        x.suite = suite || null; x.r = r; if (x === dedans) verse(); S.touche = Date.now(); V.peint(); if (suite) P.valeurs(); barre(); note();
      },
      fini: () => { const a = P.avant(); P.montre(!a || dedans && a === "textes" ? "regler" : a); },
    };
    const RP = StudioRepare.outil(E), TT = StudioDessus.outil(E, S, A, { volet: q(".st-volet"), autres: () => photos.length - 1, surAutres, entre, dedans: () => !!dedans, sujet: () => SJ.assure() }), pour = k => /^rep\b/.test(k) ? RP : TT,
      SJ = StudioDetoure.outil(E, { image: TT.uneImage, nomDe: TT.nomDe, autres: () => dedans ? 0 : photos.length - 1, surAutres: detoureAutres, seule: () => !dedans, texte() { if (dedans) { S.dit("Un texte se pose sur la photo elle-même : revenir d'abord à la photo", 6000); return; } P.montre("textes"); TT.ajoute(Object.assign(StudioTextes.neuf("affiche", 0, 4), { y: .3, der: 1 }), "Un texte derrière le sujet"); } });
    Object.assign(E, { outils: { sujet: SJ.outil, reparer: RP.outil, textes: TT.outil }, traces: Object.assign({}, TT.traces, RP.traces, SJ.traces), sujet: () => SJ.assure(), essaieR: d => SJ.essaie(d), lis: k => pour(k).lis(k), ecris: (k, ...l) => pour(k).ecris(k, ...l), borneDe: k => pour(k).borneDe(k), clic: (b, ev) => SJ.clic(b) || RP.clic(b, ev) || TT.clic(b, ev), champ: TT.champ, essaie: TT.essaie }, TT.vue, {      // sur l'image, à la souris : ce qui est posé dessus, et le sujet quand on est dans « Détourer »
      boites: () => (SJ.actif() ? SJ.vue.boites() : []).concat(TT.vue.boites()), prendBoite: id => { if (id !== "sujet" && !(SJ.actif() && !id)) TT.vue.prendBoite(id); }, poseBoite: (id, ...l) => (id === "sujet" ? SJ : TT).vue.poseBoite(id, ...l), ouvreBoite: id => { if (id !== "sujet") TT.vue.ouvreBoite(id); },
    });
    const V = E.V = StudioVue(E, q(".st-hote")), P = E.P = StudioPanneaux(E, q(".st-rail"), q(".st-volet"), ["filtres", "recadrer", "regler", "sujet", "reparer", "effets", "textes", "local", "bords"]); let mauvais = 0, repose = 0; m.surRate = e => { if (Date.now() - mauvais > 9000) { mauvais = Date.now(); S.dit("Le sujet ne se détoure pas : " + A.raison(e), 9000); } }; m.surPiece = i => { const x = photos.find(y => y.img === i); if (S.fini) return; if (x && x !== p()) { mini(x); return; } V.peint(); clearTimeout(repose); repose = setTimeout(() => { if (!S.fini) P.repose(); }, 150); };
    Object.assign(S, { E, V, P, photos, TT });

    /* ---------- retoucher à part une image posée sur la photo ---------- */
    function entre(id) {
      const y = photos[ici], i = y && (y.r.sur || []).find(j => j.id === id), e = i && TT.source(i.s); if (!e || !e.img || dedans) { if (i) S.dit("Cette image n'est pas encore arrivée", 4000); return; }
      dedans = { id: "dans " + id, dans: id, nom: i.n || e.nom, l: e.l, h: e.h, img: e.img, r: copie(i.r || {}), faits: [], i: 0, suite: null }; dedans.faits.push({ r: dedans.r, nom: "" }); dansOuDehors(); P.montre("recadrer");
    }
    function verse() {                // sa recette rejoint celle de la photo, en un seul pas dans « Annuler »
      const y = photos[ici], r = copie(y.r), i = (r.sur || []).find(j => j.id === dedans.dans); if (!i) return; if (Object.keys(dedans.r).length) i.r = copie(dedans.r); else delete i.r; const s = dedans.id; if (y.suite === s && y.i === y.faits.length - 1) y.faits[y.i].r = r; else { y.faits.length = y.i + 1; y.faits.push({ r, nom: "Retoucher l'image posée" }); y.i++; } y.suite = s; y.r = r;
    }
    function dansOuDehors() { const e = q(".st-dedans"); e.hidden = !dedans; scene.classList.toggle("dedans", !!dedans); e.querySelector("span").textContent = dedans ? `« ${dedans.nom} », posée sur « ${photos[ici].nom} »` : ""; V.ajuste(); barre(); }
    function quitte() { if (!dedans) return false; dedans = null; photos[ici].suite = null; dansOuDehors(); P.montre("textes"); S.clavier(); return true; }
    q(".st-dedans button").onclick = quitte;
    function surAutres(fn, nom) {     // le même geste sur toutes les autres images ouvertes ; rend combien
      let k = 0; photos.forEach((y, i) => { if (i === ici) return; const z = copie(y.r); fn(z); P.nettoie(z); y.faits.length = y.i + 1; y.faits.push({ r: z, nom }); y.i++; y.r = z; y.suite = null; poseB(y.cle, z); mini(y); k++; }); barre(); return k;
    }

    async function detoureAutres() {  // le sujet de chacune des autres images, trouvé tout seul, dans la même tenue
      const ici_ = photos[ici], r0 = ici_ && ici_.r.suj; if (!r0 || occupe) return; const l = photos.filter(y => y !== ici_); let k = 0, sans = 0; occupe = true;
      try {
        for (const [i, y] of l.entries()) {
          if (S.fini) return; S.attente(l.length > 1 ? `Je cherche le sujet de « ${y.nom} » (${i + 1} sur ${l.length})…` : `Je cherche le sujet de « ${y.nom} »…`); const la = !!y.img; if (!la) { const c = await decode(await y.de()); y.img = m.image(c, c.width, c.height); y.l = c.width; y.h = c.height; c.width = c.height = 1; }
          const p = await StudioSujet.auto(m, y.img); if (!p) sans++; else { const z = copie(y.r), n = copie(r0); delete n.t; delete n.pl; n.p = p; z.suj = n; P.nettoie(z); y.faits.length = y.i + 1; y.faits.push({ r: z, nom: "Détourer aussi" }); y.i++; y.r = z; y.suite = null; poseB(y.cle, z); await StudioSujet.prepare(m, y.img, z.suj); k++; } await mini(y); if (!la && y.img) { m.oublie(y.img); y.img = null; }
        }
        S.dit(k ? (k > 1 ? `${k} images détourées` : "Détourée aussi") + (sans ? ` ; rien de net sur ${sans > 1 ? sans + " autres" : "une autre"}` : "") + ". À vérifier en bas de l'écran" : "Rien de net ne se détache sur ces images", 8000);
      } catch (e) { S.dit("Arrêté : " + A.raison(e), 9000); } finally { occupe = false; S.attente(""); barre(); V.peint(); }
    }

    /* ---------- la barre du haut ---------- */
    S.q(".at-gestes").innerHTML = `<button data-a="annule" title="Annuler (⌘Z)" aria-label="Annuler">↶</button><button data-a="refait" title="Rétablir (⇧⌘Z)" aria-label="Rétablir">↷</button><button data-a="partage" title="L'original et la retouche côte à côte. Garder le doigt appuyé sur l'image montre aussi l'original">Avant / après</button><span class="st-zoom"><button data-a="moins" title="Réduire (⌘−)" aria-label="Réduire">−</button><button data-a="zoom" title="Voir en entier, ou à 100 %"></button><button data-a="plus" title="Agrandir (⌘+)" aria-label="Agrandir">+</button></span><button data-a="menu" title="Copier les réglages, ouvrir d'autres images, PhotoCraft…" aria-label="Plus">⋯</button>`;
    S.q(".at-garde").textContent = "Enregistrer sur le site"; S.q(".at-garde").title = "La retouche se range à côté de l'original, jamais à sa place (⌘S : enregistrer sans fermer)";
    S.q(".at-ferme").insertAdjacentHTML("beforebegin", `<button class="at-ordi" disabled title="Choisir le format, la taille et la qualité ; le fichier arrive dans « Téléchargements »">Garder sur l'ordinateur…</button>`);
    const but = a => S.q(`.at-gestes [data-a=${a}]`);
    V.surZoom = k => { but("zoom").textContent = Math.round(k * 100) + " %"; };
    const titreB = S.q("header b"); titreB.innerHTML = "Studio photo<small></small>";
    function barre() { const x = p(), ok = !!(x && x.img); titreB.lastChild.textContent = x ? x.nom : ""; titreB.title = x ? x.nom : ""; but("annule").disabled = !ok || !x.i; but("refait").disabled = !ok || x.i >= x.faits.length - 1; but("annule").title = ok && x.i ? `Annuler : ${x.faits[x.i].nom} (⌘Z)` : "Annuler (⌘Z)"; but("partage").classList.toggle("on", V.partage()); S.q(".at-garde").disabled = S.q(".at-ordi").disabled = !ok; bande.querySelectorAll("[data-i]").forEach(b => { const y = photos[b.dataset.i]; b.classList.toggle("on", +b.dataset.i === ici); b.classList.toggle("sale", !!y && sale(y)); }); }
    const sale = x => x.faits.length > 1 && texte(x.r) !== x.garde;
    const G = {
      annule: () => S.annule(), refait: () => S.refait(), partage: () => { V.partage(!V.partage()); barre(); }, moins: () => V.zoome(V.zoom() / 1.25), plus: () => V.zoome(V.zoom() * 1.25), zoom: () => { if (Math.abs(V.zoom() - 1) < .01) V.ajuste(); else V.zoome(1); }, menu: ouvreMenu,
    };
    S.q(".at-gestes").onclick = ev => { const b = ev.target.closest("[data-a]"); if (b && !S.occupe) G[b.dataset.a](); };
    S.annule = () => { const x = p(); if (!x || !x.i) return; const f = x.faits[x.i]; x.i--; va(x, "Annulé : " + f.nom); }; S.refait = () => { const x = p(); if (!x || x.i >= x.faits.length - 1) return; x.i++; va(x, "Rétabli : " + x.faits[x.i].nom); };
    function va(x, mot) { x.r = x.faits[x.i].r; x.suite = null; if (x === dedans) verse(); else TT.prepare(x.r, true).catch(() => {}); V.peint(); P.synchro(); barre(); note(); S.dit(mot, 2500); }
    function ouvreMenu() {
      const x = p(), l = [["copie", "Copier les réglages", "⌥⌘C"], ["colle", "Coller les réglages", "⌥⌘V", !presse], ["toutes", "Appliquer à toutes les images ouvertes", "", photos.length < 2], ["zero", "Revenir à l'original", "", !x || !Object.keys(x.r).length], null, ["ouvre", "Ouvrir d'autres images…", "⌘O"], ["craft", "Continuer dans PhotoCraft (calques, sélections, peinture)…", "", !x]];
      menu.innerHTML = l.map(e => e ? `<button data-m="${e[0]}"${e[3] ? " disabled" : ""}>${e[1]}<small>${e[2] || ""}</small></button>` : "<hr>").join(""); menu.hidden = !menu.hidden; const r = but("menu").getBoundingClientRect(), s = scene.getBoundingClientRect(); menu.style.left = Math.max(6, Math.min(r.left - s.left, scene.clientWidth - 430)) + "px"; if (!menu.hidden) menu.querySelector("button:not(:disabled)").focus();
    }
    const MENU = {
      copie() { const r = copie(p().r); presse = P.extrait(r, P.COULEURS.concat(["filtre", "bord"])); S.dit("Réglages copiés", 3000); },
      colle() { if (!presse) return; E.change(r => { P.COULEURS.concat(["filtre", "bord"]).forEach(k => delete r[k]); Object.assign(r, copie(presse)); }, "Coller les réglages"); P.synchro(); },
      toutes() { const l = P.COULEURS.concat(["filtre", "bord"]), r = P.extrait(copie(p().r), l); surAutres(z => { l.forEach(k => delete z[k]); Object.assign(z, copie(r)); }, "Réglages d'une autre image"); S.dit(`Les mêmes réglages sur ${photos.length} images`, 5000); },
      zero() { E.change(r => { for (const k in r) delete r[k]; }, "Revenir à l'original"); P.synchro(); },
      ouvre: () => A.cherche(S, "Ouvrir des images", "Chacune garde ses réglages ; on passe de l'une à l'autre en bas de l'écran.", [["image", "Des images du site", "fort"]], A.LISIBLES),
      craft: () => { quitte(); A.craft(S, p()); },
    };
    menu.onclick = ev => { const b = ev.target.closest("[data-m]"); if (!b) return; menu.hidden = true; MENU[b.dataset.m](); S.clavier(); }; const dehors = ev => { if (!menu.hidden && !menu.contains(ev.target) && !ev.target.closest("[data-a=menu]")) menu.hidden = true; }; S.R.addEventListener("pointerdown", dehors, true);

    /* ---------- ouvrir des images ---------- */
    const aNoter = new Set(), note = () => { if (photos[ici]) aNoter.add(photos[ici]); clearTimeout(minuteB); minuteB = setTimeout(noteTout, 500); };
    function noteTout() { clearTimeout(minuteB); const l = [...aNoter]; aNoter.clear(); l.forEach(x => { poseB(x.cle, sale(x) && !S.jette ? x.r : null); if (!S.fini && photos.includes(x)) mini(x); }); }
    const decode = f => StudioMoteur.lisImage(f, m.max, POINTS);
    async function prete(x) {         // l'image est chez la carte graphique ; les trois dernières y restent
      if (!x.img) { const c = await decode(await x.de()); x.l = c.width; x.h = c.height; x.img = m.image(c, c.width, c.height); c.width = c.height = 1; } const j = chaudes.indexOf(x); if (j >= 0) chaudes.splice(j, 1); chaudes.push(x); while (chaudes.length > 3) { const v = chaudes.shift(); m.oublie(v.img); v.img = null; }
    }
    function fiche(s) {               // une retouche déjà faite ici se rouvre depuis l'original, avec ses réglages
      const k = s.media && s.media.k, md = k && M.media(k), rt = md && md.f && md.f.rt, o = rt && rt.r && M.media(rt.de), x = { id: ++n, s, nom: s.nom, k0: k || "", origine: k || "", de: s.lis, r: {}, img: null };
      if (o && !s.plate) { x.de = A.deMedia(o).lis; x.origine = o.k; x.r = copie(rt.r); x.reprise = true; } x.cle = (k || "ordi:" + s.nom) + (s.plate ? "|plate" : ""); x.garde = texte(x.r); x.faits = [{ r: x.r, nom: "" }]; x.i = 0; const b = lisB()[x.cle]; if (b && b.r && texte(b.r) !== x.garde) { x.faits.push({ r: b.r, nom: "Derniers réglages" }); x.i = 1; x.r = b.r; x.revenue = true; } return x;
    }
    async function montre(i, mot) {
      const x = photos[i]; if (!x) return; if (dedans) { dedans = null; dansOuDehors(); } if (ici !== i) TT.oublie(); ici = i; occupe = true; S.attente(x.img ? "" : mot || "L'image arrive…");
      try { await prete(x); } catch (e) { S.attente(""); occupe = false; photos.splice(i, 1); ici = photos.length ? Math.min(i, photos.length - 1) : -1; const { r } = await A.question(S, { titre: `« ${x.nom} » ne s'ouvre pas`, corps: `<p>${esc(e.format ? "Le Studio photo ne lit pas ce format. PhotoCraft en lit beaucoup d'autres : photos brutes d'appareil (raw), Photoshop, Krita…" : A.raison(e))}</p>`, boutons: [["", "Annuler"], ["craft", "L'ouvrir dans PhotoCraft", "fort"]] }); if (r) { A.craft(S, x); return; } if (ici >= 0) await montre(ici); else { P.montre(P.outil() || P.premier()); barre(); } return; }
      S.attente(""); occupe = false; TT.allege(x.r); TT.prepare(x.r, true).then(() => { if (!S.fini && x === p()) V.peint(); }, () => {}); V.ajuste(); P.montre(P.outil() || P.premier()); dessineBande(); barre(); mini(x);
      if (x.revenue) { x.revenue = false; S.dit("Vos derniers réglages, pas encore enregistrés, sont revenus", 9000, ["Repartir sans eux", () => { S.annule(); S.dit(""); }]); } else if (x.reprise && !x.ditR) { x.ditR = true; S.dit("La retouche reprend depuis l'original, avec ses réglages", 9000, ["Partir de la retouche telle quelle", () => plate(x)]); }
    }
    async function plate(x) { const i = photos.indexOf(x); if (i < 0) return; const y = fiche(Object.assign({}, x.s, { plate: true })); if (x.img) { m.oublie(x.img); x.img = null; } const j = chaudes.indexOf(x); if (j >= 0) chaudes.splice(j, 1); photos[i] = y; S.dit(""); await montre(i); }
    S.ajoute = async sources => { const a = photos.length; sources.forEach(s => photos.push(fiche(s))); if (photos.length > a) await montre(a, sources.length > 1 ? "Les images arrivent…" : ""); for (let i = a + 1; i < photos.length && !S.fini; i++) { await attends(30); await mini(photos[i]); } S.clavier(); };
    S.demarre = async sources => { StudioDessus.trie(localStorage.getItem(BROUILLONS) || ""); S.attente(""); P.montre(P.premier()); barre(); if (sources.length) await S.ajoute(sources); else { vide(true); S.clavier(); } };
    function vide(oui) { let e = q(".st-vide"); if (e) e.remove(); if (oui) { q(".st-hote").insertAdjacentHTML("beforeend", `<div class="st-vide"><p>Glisser une image ici</p><button class="fort">Choisir une image…</button></div>`); q(".st-vide button").onclick = () => MENU.ouvre(); } }
    /* la bande du bas : les images ouvertes ensemble */
    function dessineBande() { vide(!photos.length); bande.hidden = photos.length < 2; if (bande.hidden) return; bande.innerHTML = photos.map((x, i) => `<div data-i="${i}" role="button" tabindex="0" title="${esc(x.nom)}"><canvas width="2" height="2"></canvas><span>${esc(x.nom)}</span><button data-sors="${i}" title="Retirer de la table (le fichier ne bouge pas)">×</button></div>`).join("") + `<button data-plus title="Ouvrir d'autres images">+</button>`; photos.forEach((x, i) => { if (x.mini) poseMini(x, i); }); barre(); }
    function poseMini(x, i) { const c = bande.querySelector(`[data-i="${i}"] canvas`); if (c && x.mini) { c.width = x.mini.width; c.height = x.mini.height; c.getContext("2d").drawImage(x.mini, 0, 0); } }
    async function mini(x) { if (photos.length < 2 || S.fini) return; try { const la = !!x.img; if (!la) { const c = await decode(await x.de()); x.img = m.image(c, c.width, c.height); x.l = c.width; x.h = c.height; } await StudioRepare.prepare(m, x.img, x.r.rep); await StudioSujet.prepare(m, x.img, x.r.suj); await TT.prepare(x.r, true); if (S.fini || !x.img) return; const t = m.rendre(x.img, x.r, { l: 200 }), c = D.createElement("canvas"); c.width = t.width; c.height = t.height; c.getContext("2d").drawImage(t, 0, 0); x.mini = c; if (!la) { m.oublie(x.img); x.img = null; } poseMini(x, photos.indexOf(x)); } catch (e) { x.rate = true; } }
    bande.onclick = async ev => {
      const s = ev.target.closest("[data-sors]"), b = ev.target.closest("[data-i]"); if (ev.target.closest("[data-plus]")) { MENU.ouvre(); return; }
      if (s) { const i = +s.dataset.sors, x = photos[i]; if (sale(x)) { const { r } = await A.question(S, { titre: `Retirer « ${x.nom} » ?`, corps: "<p>Sa retouche n'est pas encore enregistrée. L'original, lui, n'a pas bougé.</p>", boutons: [["", "Annuler"], ["oui", "Retirer sans enregistrer", "danger"]] }); if (!r) return; poseB(x.cle, null); } aNoter.delete(x); photos.splice(i, 1); if (x.img) m.oublie(x.img); const j = chaudes.indexOf(x); if (j >= 0) chaudes.splice(j, 1); if (i < ici) ici--; dessineBande(); if (i === ici || ici >= photos.length) await montre(Math.min(ici, photos.length - 1)); return; }
      if (b && +b.dataset.i !== ici) montre(+b.dataset.i);
    };
    ["dragenter", "dragover"].forEach(e => scene.addEventListener(e, ev => { if (ev.dataTransfer && [...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); ev.stopPropagation(); scene.classList.add("depose"); } })); scene.addEventListener("dragleave", ev => { if (!scene.contains(ev.relatedTarget)) scene.classList.remove("depose"); });
    scene.addEventListener("drop", ev => { scene.classList.remove("depose"); const l = [...(ev.dataTransfer && ev.dataTransfer.files || [])]; if (!l.length) return; ev.preventDefault(); ev.stopPropagation(); arrive(l.map(A.deFichier), ev); });
    function arrive(l, ev) {          // des images lâchées ou collées : posées sur la photo quand on est dans « Textes », ouvertes à côté sinon
      if (!p() || dedans || P.outil() !== "textes" || l.some(s => s.sorte !== "image")) return S.ajoute(l); const r = q(".st-hote").getBoundingClientRect(), R = V.R, ou = ev ? [(ev.clientX - r.left - R.x) / R.l, (ev.clientY - r.top - R.y) / R.h] : null;
      return TT.poseImages(l, ou && ou.every(v => v > 0 && v < 1) ? ou : null).then(k => { if (k) S.dit(k > 1 ? "Posées sur la photo" : "Posée sur la photo", 8000, [k > 1 ? "Les ouvrir plutôt à côté" : "L'ouvrir plutôt à côté", () => { for (; k > 0; k--) S.annule(); S.ajoute(l); }]); });
    }
    S.R.addEventListener("paste", ev => { if (/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) return; const l = [...(ev.clipboardData && ev.clipboardData.files || [])].filter(f => /^image\//.test(f.type)); if (l.length) { ev.preventDefault(); arrive(l.map(f => A.deFichier(new File([f], /^image\.\w+$/.test(f.name) ? "Image collée." + f.name.split(".").pop() : f.name, { type: f.type })))); } });

    /* ---------- sortir l'image ---------- */
    function taille(x, max) {         // la taille finie, marge comprise, et l'échelle qui y mène
      const c = StudioGeo.complet(x.r.cadre), [l, h] = StudioGeo.taille(x.l, x.h, c), d = m.dims(l, h, x.r.bord || null), t = x.r.taille; let k = t ? t[0] / d.l : 1; if (max) k = Math.min(k, max / Math.max(d.l, d.h)); k = Math.min(k, m.max / Math.max(d.l, d.h)); const exact = t && !x.r.bord && (!max || Math.max(...t) <= max);
      return { l: exact ? t[0] : Math.max(1, Math.round(d.l * k)), h: exact ? t[1] : Math.max(1, Math.round(d.h * k)), il: exact ? t[0] : Math.max(1, Math.round(l * k)), ih: exact ? t[1] : undefined };
    }
    async function sors(x, o) {       // o : { max, type, q } ; rend une toile, ou un fichier si o.type
      await prete(x); await StudioRepare.prepare(m, x.img, x.r.rep); await StudioSujet.prepare(m, x.img, x.r.suj); await TT.prepare(x.r); await prete(x); const t = taille(x, o.max), s = m.rendre(x.img, x.r, { l: t.il, h: t.ih }), c = D.createElement("canvas"); c.width = s.width; c.height = s.height; const g = c.getContext("2d"); if (o.type === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); } g.drawImage(s, 0, 0); m.allege(); V.peint(); return o.type ? enBlob(c, o.type, o.q) : c;
    }
    S.sors = sors;
    const titre = x => A.nomLibre(x.nom, "retouche"); S.change = () => photos.some(sale);
    async function surSite(x) {       // une image, sur le site ; rend sa clé, ou rien
      S.attente("L'image se prépare…"); x.avec = 0; if (x.origine && (x.r.sur || x.r.suj)) { const r = copie(x.r); x.avec = await TT.surSite(r); if (x.avec) { x.r = r; x.faits[x.i] = { r, nom: x.faits[x.i].nom }; } S.attente("L'image se prépare…"); } const b = await sors(x, { max: SITE, type: "image/png" }), plus = x.origine ? { rt: { de: x.origine, r: copie(x.r) } } : {}, k = await A.range(S, b, titre(x), "png", x.k0 || x.origine ? { k: x.k0 || x.origine } : null, plus); if (!k) return null;
      aNoter.delete(x); x.garde = texte(x.r); poseB(x.cle, null); return k;
    }
    S.enregistre = async () => {      // ⌘S et le menu « Enregistrer » : sans fermer
      quitte(); const x = p(); if (!x || S.occupe || !x.img) return null; let k = null;
      try { k = await surSite(x); if (k) { S.garde = Date.now(); await A.garde(S, k, (x.s.media ? "Enregistrée à côté de l'original" : "Enregistrée sur le site") + (x.avec ? x.avec > 1 ? ", avec les images posées dessus" : ", avec l'image posée dessus" : ""), x.s.pose); } } catch (e) { S.dit("Pas enregistrée : " + A.raison(e), 12000); }
      S.attente(""); barre(); S.clavier(); return k;
    };
    S.q(".at-garde").onclick = async () => {      // le bouton : enregistre, et referme. Plusieurs images retouchées : toutes, si on veut
      if (S.occupe || !p()) return; quitte(); const l = photos.filter(sale); let tout = false; if (l.length > 1) { const { r } = await A.question(S, { titre: `Enregistrer ${l.length} images ?`, corps: `<p>${l.length} images ont été retouchées.</p>`, boutons: [["", "Annuler"], ["une", "Celle-ci seulement"], ["tout", "Toutes", "fort"]] }); if (!r) return; tout = r === "tout"; }
      if (!tout) { const x = p(), pose = x.s.pose, k = await S.enregistre(); if (k && !S.change()) { S.ferme(); dit(pose ? "La retouche est posée sur la page. ⌘Z remet l'image d'avant" : "La retouche est dans « Fichiers », à côté de l'original", 7000); } return; }
      try { for (let i = 0; i < l.length; i++) { const k = await surSite(l[i]); if (!k) { S.attente(""); return; } if (l[i].s.pose) await A.garde(S, k, "Enregistrée", l[i].s.pose); } S.attente(""); S.ferme(); dit(`${l.length} retouches sont dans « Fichiers »`, 7000); } catch (e) { S.attente(""); S.dit("Pas enregistrée : " + A.raison(e), 12000); barre(); }
    };
    async function surOrdinateur() {
      quitte(); const x = p(); if (!x || S.occupe) return; const t0 = taille(x), cotes = [0, 3000, 2048, 1600, 1080, 800, 500].filter(c => !c || c < Math.max(t0.l, t0.h)), W = await saitWebp(), pref = P.souvenir("sortie") || {}, creux = !!(x.r.bord && !x.r.bord.fond || x.r.cadre && x.r.cadre.vide || StudioSujet.creux(x.r.suj) && !(x.r.bord && x.r.bord.fond)); let b = null, tour = 0;
      const { r, ...o } = await A.question(S, {
        titre: "Garder sur l'ordinateur", corps: `<label>Nom<input type="text" data-c="nom" maxlength="120" value="${esc(titre(x))}"></label><label>Format<select data-c="type">${[["image/jpeg", "JPEG, pour les photos"], ["image/png", "PNG, sans perte, garde la transparence"]].concat(W ? [["image/webp", "WebP, le plus léger"]] : []).map(([v, n]) => `<option value="${v}"${v === (creux ? "image/png" : pref.type || "image/jpeg") ? " selected" : ""}>${n}</option>`).join("")}</select></label><label>Taille<select data-c="max">${cotes.map(c => `<option value="${c}">${c ? `${c} points de côté` : `À sa taille (${t0.l} × ${t0.h})`}</option>`).join("")}</select></label><label class="st-q">Qualité<span><input type="range" min="40" max="100" value="${pref.q || 90}"><input type="number" data-c="q" min="40" max="100" value="${pref.q || 90}"></span></label>${photos.length > 1 ? `<label class="at-case"><input type="checkbox" data-c="toutes">Les ${photos.length} images ouvertes</label>` : ""}<p class="at-poids">…</p>`,
        boutons: [["", "Annuler"]].concat(F.navigator.clipboard && F.ClipboardItem ? [["copie", "Copier l'image"]] : []).concat([["garde", "Garder", "fort"]]),
        prete: v => {
          const c = k => v.querySelector(`[data-c=${k}]`), g = v.querySelector(".st-q input[type=range]"); let t = 0;
          const pese = () => { clearTimeout(t); const j = ++tour; v.querySelector(".st-q").hidden = c("type").value === "image/png"; t = setTimeout(async () => { try { const z = await sors(x, { max: +c("max").value, type: c("type").value, q: +c("q").value / 100 }); if (j !== tour || !v.isConnected) return; b = z; const d = taille(x, +c("max").value); v.querySelector(".at-poids").textContent = `${d.l} × ${d.h} points, ${M.taille(z.size)}`; } catch (e) { v.querySelector(".at-poids").textContent = A.raison(e); } }, 180); };
          v.addEventListener("input", ev => { if (ev.target === g) c("q").value = g.value; else if (ev.target === c("q")) g.value = c("q").value; if (ev.target !== c("nom") && ev.target !== c("toutes")) { b = null; pese(); } }); pese();
        },
      });
      if (!r) return; P.souvenir("sortie", { type: o.type, q: +o.q }); S.attente("L'image se prépare…");
      try {
        const reg = { max: +o.max, type: o.type, q: Math.min(1, +o.q / 100) };
        if (r === "copie") { const z = o.type === "image/png" && b || await sors(x, { max: +o.max, type: "image/png" }); await F.navigator.clipboard.write([new F.ClipboardItem({ "image/png": z })]); S.dit("L'image est copiée : ⌘V la colle ailleurs", 6000); }
        else { const l = o.toutes ? photos : [x]; for (const y of l) { const z = y === x && b || await sors(y, reg), ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[z.type] || "png"; A.surOrdi(S, z, A.nomFichier(y === x ? o.nom || titre(x) : titre(y)) + "." + ext); if (l.length > 1) await attends(350); } S.garde = Date.now(); S.dit(l.length > 1 ? `${l.length} images sont dans « Téléchargements »` : "L'image est dans « Téléchargements »", 7000); }
      } catch (e) { S.dit("Pas gardée : " + A.raison(e), 10000); }
      S.attente(""); S.clavier();
    }
    S.q(".at-ordi").onclick = surOrdinateur; S.surOrdinateur = surOrdinateur;
    S.oublie = () => { S.jette = true; photos.forEach(x => poseB(x.cle, null)); }; S.montre = montre;
    S.reprise = () => [photos.map(x => x.s)];

    /* ---------- le clavier ---------- */
    S.clavier = () => { const h = q(".st-hote"); if (h) h.focus({ preventScroll: true }); };
    const touche = ev => {
      if (S.q(".at-dial") || S.fini || ev.defaultPrevented) return; const c = ev.metaKey || ev.ctrlKey, k = ev.key.toLowerCase(), t = ev.target, ecrit = t.tagName === "INPUT" && t.type === "text" || t.tagName === "TEXTAREA" || t.isContentEditable, chiffre = t.tagName === "INPUT" && t.type === "number", fait = f => { ev.preventDefault(); f(); };
      if (c && k === "s") return fait(() => ev.shiftKey ? surOrdinateur() : S.enregistre()); if (c && k === "o") return fait(MENU.ouvre); if (ecrit) { if (ev.key === "Escape") fait(S.clavier); return; }
      if (c && k === "z") return fait(() => ev.shiftKey ? S.refait() : S.annule()); if (c && k === "y") return fait(S.refait); if (c && ev.altKey && ev.code === "KeyC") return fait(MENU.copie); if (c && ev.altKey && ev.code === "KeyV") return fait(MENU.colle);
      if (!chiffre && !dedans && t.tagName !== "SELECT" && !ev.altKey && !(t.type === "range" && /^Arrow/.test(ev.key)) && !(ev.key === "Enter" && t.closest("button")) && (ev.key !== "Escape" || menu.hidden && !V.enPipette()) && TT.touche(ev, c)) { ev.preventDefault(); return; }
      if (c && (k === "+" || k === "=")) return fait(G.plus); if (c && k === "-") return fait(G.moins); if (c && k === "0") return fait(V.ajuste); if (c && k === "1") return fait(() => V.zoome(1)); if (c && !chiffre && !/^[cvxqhw]$/.test(k)) ev.preventDefault(); if (c || chiffre && !/^(Escape|Enter)$/.test(ev.key)) return;      // les autres raccourcis ⌘ changeraient la page dessous
      if (!chiffre && t.tagName !== "SELECT" && !(t.type === "range" && /^Arrow/.test(ev.key)) && (P.outil() === "reparer" ? RP.touche(ev) : P.outil() === "sujet" && !V.enPipette() && menu.hidden && SJ.touche(ev))) { ev.preventDefault(); return; } if (/^[+=-]$/.test(k) && !ev.altKey && !chiffre && V.grossit(k === "-" ? 1 / 1.15 : 1.15)) { ev.preventDefault(); return; }
      if (ev.key === "Escape") { if (!menu.hidden) menu.hidden = true; else if (V.finTrace) { V.finTrace(); S.dit(""); } else if (V.enPipette()) { V.pipette(null); S.dit(""); } else if (chiffre || t.type === "range") S.clavier(); else if (!quitte()) return; ev.preventDefault(); return; }
      if (ev.key === "Enter" && P.outil() === "recadrer" && !t.closest("button")) return fait(E.fini); if (ev.key === " " && !t.closest("button,select")) { ev.preventDefault(); V.espace(true); return; }
      if (V.enCadre() && /^Arrow/.test(ev.key) && !/^(range|number)$/.test(t.type || "") && t.tagName !== "SELECT") return fait(() => { const d = ev.shiftKey ? 10 : 1; V.decale({ ArrowLeft: -d, ArrowRight: d }[ev.key] || 0, { ArrowUp: -d, ArrowDown: d }[ev.key] || 0); });
      if (photos.length > 1 && /^(PageUp|PageDown)$/.test(ev.key)) return fait(() => montre((ici + (ev.key === "PageUp" ? photos.length - 1 : 1)) % photos.length)); if (t.tagName === "SELECT" || ev.altKey) return;
      const o = { c: "recadrer", f: "filtres", r: "regler", e: "effets", l: "local", b: "bords", g: "reparer", t: "textes", d: "sujet" }[k]; if (o && !(dedans && o === "textes")) fait(() => P.montre(o)); else if (k === "o" && !ev.repeat) fait(() => V.tient(true)); else if (k === "p") fait(G.partage);
    }, relache = ev => { if (ev.key === " ") V.espace(false); if (ev.key.toLowerCase() === "o") V.tient(false); };
    S.R.addEventListener("keydown", touche); S.R.addEventListener("keyup", relache);
    const perdue = ev => { if (ev.target !== D.body && ev.target !== D.documentElement || D.body.classList.contains("at-choix")) return; ev.stopImmediatePropagation(); (ev.type === "keydown" ? touche : relache)(ev); };      // le bouton qu'on vient de cliquer a disparu avec son volet, et la page a repris le clavier : il reste à nous
    F.addEventListener("keydown", perdue, true); F.addEventListener("keyup", perdue, true); S.adieux.push(() => { F.removeEventListener("keydown", perdue, true); F.removeEventListener("keyup", perdue, true); });
    V.surTient = oui => { q(".st-hote").classList.toggle("original", oui); };
    S.abrite = noteTout; F.addEventListener("pagehide", noteTout);      // l'appli se ferme, se recharge : ce qui n'est pas enregistré est déjà à l'abri
    S.adieux.push(() => { noteTout(); F.removeEventListener("pagehide", noteTout); S.R.removeEventListener("pointerdown", dehors, true); V.ferme(); P.ferme(); photos.forEach(y => { if (y.img) m.oublie(y.img); }); m.ferme(); });
    barre();
  }
  return { monte, brouillon: k => lisB()[k] || null };
})();
