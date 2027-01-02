/* Origami Atelier : les modèles. Un seul format pour tout ce qui arrive tout fait dans le catalogue « Ajouter » (sections, boutons, menus,
   fenêtres surgissantes, éléments, ambiances…), leur aperçu au passage de la souris, et « Mes modèles », ceux qu'on garde soi-même.

   ---------- le format ----------
   Chaque famille de modèles vit dans son fichier (modeles-sections.js, modeles-boutons.js, modeles-fenetres.js, modeles-menus.js,
   modeles-elements.js, modeles-ambiances.js…), chargé après celui-ci, et s'inscrit par :
     ajouteModeles(famille, [modèle, …], groupe)
   groupe (facultatif) : le sous-titre qui les réunit dans leur famille (« Plein écran », « Animés »…) ; il se déplie à part. Une case du
   catalogue qui n'est pas un modèle se range de la même façon par rangeCases(groupe, ["sec:contact", …]).
   famille : le titre d'une famille du catalogue (« Sections », « Fenêtres surgissantes », « Boutons et liens », « Menus et repères »,
   « Texte », « Images », « Contenus »…) ; les modèles s'y ajoutent après ceux qui y sont déjà. Un autre titre fait une famille de plus,
   rangée avant « Symboles ». Un modèle :
     { id       unique dans toute l'appli, en minuscules, avec le nom de sa famille devant : "sec-diagonale", "bout-neon", "menu-pastilles"
       nom      ce qu'on lit sous sa case (court : 2 lignes au plus dans une case étroite)
       mots     de quoi le trouver en cherchant (facultatif)
       mini     le petit dessin de sa case, en HTML (facultatif). S'il a une vraie vignette (une image du modèle posé, faite par
                node outils/modeles/vignettes.js, rangée dans vignettes/ et annoncée dans modeles-vignettes.js), c'est elle qu'on voit
       vig      de quoi faire cette vignette autrement : { temps: 150 } la prend 150 ms après le début de son effet… (voir outils/modeles/vignettes.js)
       ex       le numéro de sa première image d'exemple (images-exemple.js), pour un modèle à photos ; sinon il en découle de son id
       demo     (élément, objet) => ce qui montre, dans l'aperçu, ce qui ne se voit qu'au survol ou au clic (facultatif ; les menus le font seuls)
       photos   "une" ou "plusieurs" : on choisit d'abord des images, que fait(photos) reçoit (facultatif)
       apercu   false : pas d'aperçu au passage de la souris (facultatif ; à mettre seulement si fait() ouvre une fenêtre de l'appli) ;
                "image" : sa vignette, en grand, qui défile à côté de sa case, plutôt que le modèle posé dans la page
       fait     (photos) => ce qu'il pose, l'une de ces sortes :
         { sorte: "section", … }  exactement ce que rend une section toute faite (sections.js) : h, hm, alias, c, bords, partout, place,
                                  objets: [[type, data, place sur ordinateur, place sur téléphone, allure, nom du calque]] (secC, secG, secD)
         { sorte: "fenetre", … }  exactement ce que rend une fenêtre toute faite (fenetres.js) : w, h, wm, hm, d, m, alias, c, bords, fen, objets
         { sorte: "page", nom, sections }  des sections à la suite (PagesModeles, modeles-pages.js)
         { sorte: "objet", type, data, w, h, nom, g, c, libre, gd, gm, gt, vue, commun }
                                  un seul objet, posé comme ceux du catalogue : ajoute(type, data, w, h, { nom, g, c, libre }) (editeur.js)
                                  gd, gm, gt : sa place à part sur ordinateur, téléphone, tablette (gt: "m", comme le téléphone), une fois les
                                  autres calculées : { hide: true } (masqué), { fixe: "bc", tl: true, h: 64 } (une barre en bas de l'écran)…
                                  vue : "m", un modèle fait pour le téléphone (on passe à sa vue) ; commun : épinglé sur toutes les pages du site
         { sorte: "objets", w, h, wm, hm, nom, c, objets: [[type, data, place sur ordinateur, place sur téléphone, allure, nom du calque]] }
                                  plusieurs objets ensemble (un bouton et sa flèche, un menu et son logo…) : ils arrivent dans une boîte
                                  invisible de w × h (wm × hm sur téléphone ; c : l'allure de la boîte), au milieu de l'écran, et leurs places
                                  se comptent depuis le coin haut gauche de la boîte (secG) ou son milieu (secC)
                                  une septième valeur les lie : { svx: 1 }, son allure c.svx vient quand la souris passe sur la boîte ; { svpar: 1 },
                                  il ne paraît qu'à ce moment-là ; un nom de calque à la place de 1 : quand elle passe sur cette pièce-là
         { sorte: "fiches", fiches }   ce que garde « Copier » (fiche, editeur.js) : c'est la forme de « Mes modèles »
         { sorte: "geste", fais() }    tout le reste (une ambiance de couleurs, une animation posée sur l'objet choisi…) : fais() ne doit
                                  changer que P et le thème (fixeTheme, changeTheme), sans ouvrir de fenêtre, pour que l'aperçu sache le défaire
     }
   Les couleurs lavande et violet d'un modèle suivent le thème du site (accentsTheme), comme les sections toutes faites ; ses textes prennent
   un style du thème avec styleSec("t1"…"t5").

   ---------- l'aperçu ----------
   La souris s'arrête un instant sur une case : le modèle se pose pour de vrai dans la page, là où il arriverait (une section sous celle qu'on
   regarde, une fenêtre ouverte, un objet au milieu de l'écran), encadré de pointillés. La souris s'en va : tout revient comme avant, sans
   rien dans « Annuler » ni dans ce qu'il reste à enregistrer. Un clic l'ajoute. Ce vaut pour toutes les cases du catalogue, celles d'avant
   aussi : pendant l'aperçu, les fenêtres de choix d'images répondent seules (des photos du site, sinon les images d'exemple d'images-exemple.js).

   ---------- Mes modèles ----------
   La sélection se garde comme modèle (clic droit, ou « Garder la sélection » dans la famille « Mes modèles ») : ses fiches, comme « Copier ».
   [{ id, nom, quand, sorte ("section", "fenetre", "objets"), fiches }] dans commun/modeles.json de l'appli Mac (tous les sites les ont, hors
   connexion), sinon dans ce navigateur. Les images qu'il montre restent celles du site où il a été fait. */
"use strict";
const MODELES = {};                   // id → modèle
const MODELES_DOUBLES = [];          // les id donnés deux fois : le second modèle n'est pas pris (l'essai le dit)
const FAMILLES_MODELES = [];          // [[famille, [id, …]], …] dans l'ordre où elles arrivent
const GROUPES_CASES = {};             // clé d'une case du catalogue → le groupe où elle se range dans sa famille
const ORDRE_GROUPES = {};             // famille → ses groupes, dans l'ordre voulu (les autres suivent, dans l'ordre où ils arrivent)
const rangeCases = (groupe, cles) => cles.forEach(k => { GROUPES_CASES[k] = groupe; });
const VIGNETTES = {};                 // id d'un modèle (ou clé d'une case, « sec:contact ») → [largeur, hauteur, empreinte] de son image (modeles-vignettes.js)
const adresseVignette = k => { const v = VIGNETTES[k]; return v ? new URL(`vignettes/${k.replace(/:/g, "_")}.webp${v[2] ? "?v=" + v[2] : ""}`, location.href).href : ""; };      // une adresse entière : la fenêtre « Modèles » peut vivre dans un autre document
function vignette(k) {                // la vraie image d'un modèle ; « bande » : bien plus large que haute, elle prend toute la ligne (un bouton, lui, tient dans une case basse)
  const v = VIGNETTES[k], f = (MODELES[k] || {}).famille, bouton = f === "Boutons et liens"; return v ? `<i class="pv${v[0] > v[1] * (bouton ? 3.5 : 1.7) ? " bande" : bouton ? " entier plat" : f === "Cartes et listes" ? " entier" : ""}"><img src="${esc(adresseVignette(k))}" width="${v[0]}" height="${v[1]}" alt="" loading="lazy" decoding="async" draggable="false"></i>` : "";
}
function ajouteModeles(famille, liste, groupe) {
  let f = FAMILLES_MODELES.find(x => x[0] === famille); if (!f) FAMILLES_MODELES.push(f = [famille, []]);
  (liste || []).forEach(m => {
    if (!m || !m.id || typeof m.fait !== "function") { console.warn("modèle sans id ou sans fait()", m); return; }
    if (MODELES[m.id]) { MODELES_DOUBLES.push(m.id); console.warn("deux modèles portent l'id " + m.id); return; }
    MODELES[m.id] = Object.assign({ famille }, m); f[1].push(m.id); if (m.groupe || groupe) GROUPES_CASES["mod:" + m.id] = m.groupe || groupe;
    NOUVEAUX["mod:" + m.id] = () => poseModele(m.id);
  });
  if (typeof voletAjouter !== "undefined" && voletAjouter.childElementCount) peintAjouter();      // inscrit après le premier dessin du catalogue
}
const caseModele = id => { const m = MODELES[id]; return ["mod:" + id, m.nom, m.mots || ""]; };

/* ---------- poser un modèle ---------- */
function poseModele(id, photos) {
  const m = MODELES[id]; if (!m || !doc) return;
  if (m.photos && photos === undefined) { choisirPhoto(x => poseModele(id, x), m.photos === "plusieurs"); return; }
  Fil.clos(); poseDecrit(m.fait(photos), m.nom);      // ce qui change à partir d'ici (une police, le thème) est à ce geste, pas au précédent (fil.js)
}
function poseDecrit(f, nom) {         // pose ce que rend fait() ; un seul pas pour « Annuler »
  if (!f) return;
  finTexte();
  if (f.sorte === "section") return poseSectionFaite(f);
  if (f.sorte === "fenetre") return poseFenFaite(f);
  if (f.sorte === "page") return PagesModeles.pose(f);
  if (f.sorte === "objet") {
    let gd = f.gd; if (f.vue && f.vue !== appareil) { if (enApercu) gd = Object.assign({}, f.gm, { w: 390 }, f.gm && f.gm.tl ? { tl: undefined, x: undefined } : {}); else document.querySelector(`#appareil [data-v="${f.vue}"]`).click(); }      // un modèle fait pour le téléphone : on passe à sa vue (l'aperçu, lui, le montre ici même, large comme un téléphone)
    const v = valide, p = peint; valide = () => {}; peint = () => {};      // l'objet, puis ses couleurs, qui se lisent là où il tombe (lisibles.js) : un seul pas
    try { ajoute(f.type, copie(f.data), f.w, f.h, { nom: f.nom || nom, g: f.g, gd, gm: f.gm, gt: f.gt, c: f.c, libre: f.libre, commun: f.commun }); Lisible.ici(sel); } finally { valide = v; peint = p; }
    rendu(); valide(); peint(); return;
  }
  if (f.sorte === "objets") return poseObjets(f, nom);
  if (f.sorte === "fiches") { if (!pose(copie(f.fiches), 0, 0, true)) dit("Ce modèle n'a rien pu poser ici"); return; }
  if (f.sorte === "geste") { f.fais(); rendu(); valide(); peint(); return; }
  console.warn("modèle d'une sorte inconnue", f);
}
function poseObjets(brut, nom) {      // des objets ensemble, dans une boîte invisible posée au milieu de l'écran
  fixeTheme(); const suit = brut.hb != null || brut.objets.some(o => [o[2], o[3]].some(p => p && (p.fb || typeof p.y === "string"))), f = suit ? Lisible.place(brut) : brut;      // des places qui se suivent, une boîte aussi haute que ce qu'elle tient (lisibles.js)
  const v = valide, p = peint; valide = () => {}; peint = () => {};      // la boîte et ce qu'elle tient : un seul pas
  // ce qui bouge au passage de la souris sort de la boîte sans y être coupé, sauf quand le modèle le demande (dep: "hidden")
  try { ajoute("boite", copie(f.data || {}), f.w, f.h, { nom: f.nom || nom || "Boîte", g: f.g, c: Object.assign({ dep: "visible" }, copie(f.c || {})) }); } finally { valide = v; peint = p; }
  const B = sel, it = P.el[B]; if (!it) return;
  if (f.wm || f.hm || f.w <= 350) {   // sa taille sur téléphone : au milieu de l'écran, quelle que soit l'accroche que la pose lui a donnée ; assez étroite, elle y garde la sienne (ce qu'elle tient ne rétrécit pas)
    const wm = f.wm || (f.w <= 350 ? f.w : it.m.w); Object.assign(it.m, { acc: "c", x: -Math.round(wm / 2), w: wm, h: f.hm || (wm === f.w ? f.h : it.m.h) }); delete it.m.wl;
  }
  const dansZone = Zones.est(boiteDe(B)); if (dansZone) { Object.assign(it.d, { w: f.w, h: f.h }); if (!f.wm) it.m.w = Math.min(f.w, 300); }      // dans un onglet, un volet : garnie à sa taille, puis ajustée à son panneau avec ce qu'elle tient
  const cles = {}, place = o => { const k = poseDans(B, o[0], copie(o[1]), copie(o[2]), copie(o[3]), copie(o[4]), o[5]); if (o[5]) cles[o[5]] = k; return k; };
  const faits = Lisible.section(f, Lisible.sous(B)).objets.map(o => [place(o), o[6]]); faits.forEach(([k, plus]) => { for (const q in plus || {}) if (plus[q]) P.el[k][q] = plus[q] === 1 ? B : cles[plus[q]]; });      // svx (il change), svpar (il paraît) : quand la souris passe sur la boîte (1), ou sur la pièce qui porte ce nom
  const l0 = { d: it.d.w, m: it.m.w }; sel = B; sels = [B]; rendu(); if (dansZone) Zones.logeNeuf([B]); valide(); peint();
  if (suit) Lisible.replace(brut, faits.map(x => x[0]), B, { d: it.d.w / l0.d, m: it.m.w / l0.m });
}

/* ---------- l'aperçu au passage de la souris ---------- */
function photosPourApercu(n, genre, i) {      // des photos du site (les plus grandes), sinon des dessins d'exemple (images-exemple.js) ; i : le premier, pour ne pas montrer partout le même
  const l = (site && site.photos || []).filter(x => /\.(jpe?g|png|webp|avif)$/i.test(x) && !/-(500|900)\.\w+$/.test(x));
  return l.length ? Array.from({ length: n }, (_, i) => "../photos/" + l[(i * 7) % l.length]) : imagesModele(n, { genre, i });
}
let apercuEnCours = null, apercuMinute = 0, apercuDemo = 0, enApercu = false;      // enApercu : le modèle se pose en ce moment pour l'aperçu
function apercuPeut() { return !!doc && mode === "edit" && !enTexte && !jadis && !rec && !document.querySelector("#mep-menu:not([hidden])"); }
function apercuDebut(k, case_) {      // k : la clé d'une case du catalogue (NOUVEAUX) ; case_ : la case survolée, quand elle n'est pas dans « Ajouter » (fenêtre « Modèles »)
  apercuFin(); const geste = NOUVEAUX[k] || (/^st:/.test(k) ? () => texteDuTheme(k.slice(3)) : null);      // les textes du thème (theme.js) s'ajoutent sans passer par NOUVEAUX
  const im = (MODELES[k.slice(4)] || {}).apercu === "image" && adresseVignette(k.slice(4)), cs = im && (case_ || voletAjouter.querySelector(`[data-n="${CSS.escape(k)}"]`)); if (cs) { if (cs.ownerDocument === document) ModelesSites.montre(im, cs); return; }      // une page entière : son image, qui défile à côté de sa case
  if (!apercuPeut() || !geste || APERCU_NON.test(k) || (MODELES[k.slice(4)] || {}).apercu === "image" || (MODELES[k.slice(4)] || {}).apercu === false) return;
  const avant = { P: JSON.stringify(P), pages: JSON.stringify(store.pages), sales: [...sales], sel, sels: sels.slice(), fenId, cote, x: win.scrollX, y: win.scrollY, pile: pile.length, dernier };
  const vrais = { valide, peint, dit, range, noteBrouillon, xpChoisit, confirm: window.confirm }, M0 = MODELES[k.slice(4)] || {}, genre = /portrait/.test(M0.mots || "") ? "portrait" : "", ex = M0.ex != null ? M0.ex : genre ? 0 : [...k].reduce((s, x, i) => s + x.charCodeAt(0) * (i + 1), 0);
  valide = () => {}; peint = () => {}; dit = () => {}; range = () => {}; noteBrouillon = () => {}; window.confirm = () => true;
  xpChoisit = (sorte, plusieurs, suite) => { const l = sorte === "image" ? photosPourApercu(plusieurs ? 6 : 1, genre, ex) : [""]; suite(plusieurs ? l : l[0], plusieurs ? l.map(() => ({ f: {} })) : { f: {} }); };
  const ids = new Set(P.aj.map(a => a.id).concat(P.sec.map(x => x.id)));
  try { enApercu = true; geste(); } catch (e) { console.warn("aperçu de " + k, e); }
  finally { enApercu = false; valide = vrais.valide; peint = vrais.peint; dit = vrais.dit; range = vrais.range; noteBrouillon = vrais.noteBrouillon; xpChoisit = vrais.xpChoisit; window.confirm = vrais.confirm; }
  apercuEnCours = { k, avant };
  const neufs = P.aj.filter(a => !ids.has(a.id)).map(cleAjout).filter(s => !Zones.est(s)).concat(P.sec.filter(x => !ids.has(x.id)).map(cleSection));
  if (!neufs.length && avant.P === JSON.stringify(P) && !M0.demoSeule) { apercuEnCours = null; return; }
  let st = doc.getElementById("mep-apercu-css");
  if (!st) { st = doc.createElement("style"); st.id = "mep-apercu-css"; doc.head.appendChild(st); }
  st.textContent = neufs.filter(s => !ajoutDe(s) || !neufs.includes(ajoutDe(s).dans)).map(s => s + "{outline:2px dashed #9781ff !important;outline-offset:3px}").join("");      // ce qui arrive est entouré, pas chacune de ses pièces
  const n = neufs.map(trouve).find(Boolean); if (n && !fenId) { const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > win.innerHeight) win.scrollTo({ top: win.scrollY + r.top - 80, behavior: "instant" }); }
  const b = voletAjouter.querySelector(`[data-n="${CSS.escape(k)}"]`); b && b.classList.add("vu");
  const M = MODELES[k.slice(4)], hab = /^hab:/.test(k), a = n ? ajoutDe(neufs[0]) : hab && ajoutDe(sel), vu = apercuEnCours, demo = M && M.demo || a && typeof demoObjet === "function" && demoObjet(a) || demoEffets(hab ? [sel] : neufs);      // ce qui ne se voit qu'au survol ou au clic : un effet, un volet, un sous-menu
  if (demo) apercuDemo = setTimeout(() => { if (apercuEnCours === vu) try { vu.clot = demo(n || trouve(sel), a) || null; } catch (e) { console.warn("démonstration de " + k, e); } }, 420);
  etat(hab ? "Aperçu : un clic le garde" : "Aperçu : un clic l'ajoute");
}
/* Des objets sans section (un bouton, une carte) : la souris fait semblant d'y passer, encore et encore, et leurs animations jouent. */
function demoEffets(neufs) {
  const it = k => P.el[k] || {}, c = k => it(k).c || {}, l = neufs.filter(k => ajoutDe(k)), secs = neufs.filter(k => !ajoutDe(k)); if (!l.length || l.length > 60 || secs.length > 1 || secs.length && l.filter(k => ajoutDe(k).dans === secs[0]).length !== 1) return null;      // une section faite seulement pour les recevoir ne compte pas
  const s = l.find(k => l.some(j => it(j).svx === k || it(j).svpar === k)) || l.find(k => plein(c(k).sv) || (c(k).ic || {}).sv), lettres = l.filter(k => aLettres(c(k).an)), bouge = l.includes(sel) && (aBoucle(c(sel).an) || aEntree(c(sel).an));
  if (!s && !lettres.length && !bouge) return null;
  return () => {
    let la = false, h = 0, n = 0;
    const tour = () => {
      if (!(n++ % 4)) { lettres.forEach(k => { const e = trouve(k), v = lettresCompile(c(k).an.l); if (e && v) MepTextes.essai(e, v); }); if (bouge) voirAnim(); }
      if (s) { la = !la; joue(la ? s : null, Math.min(1200, dureeSurvol(s))); } h = setTimeout(tour, la ? 1500 : 1000);
    };
    tour(); return () => { clearTimeout(h); if (s) cacheSurvolVite(); };
  };
}
function apercuFin() {                // tout revient comme avant l'aperçu
  clearTimeout(apercuMinute); clearTimeout(apercuDemo); ModelesSites.cache(); if (!apercuEnCours) return;
  const a = apercuEnCours.avant, clot = apercuEnCours.clot; apercuEnCours = null; if (typeof clot === "function") try { clot(); } catch (e) { console.warn(e); }
  P = JSON.parse(a.P); store.pages = JSON.parse(a.pages); sales = new Set(a.sales); pile.length = a.pile; dernier = a.dernier;
  sel = a.sel; sels = a.sels; fenId = a.fenId; cote = a.cote;
  const st = doc && doc.getElementById("mep-apercu-css"); if (st) st.textContent = "";
  if (typeof poseTheme === "function") poseTheme();
  rendu(); peint(); etat();
  win.scrollTo({ left: a.x, top: a.y, behavior: "instant" });
  voletAjouter.querySelectorAll(".vu").forEach(b => b.classList.remove("vu"));
}
const APERCU_NON = /^(formes)$/;      // ce qui ouvre une fenêtre de l'appli
voletAjouter.addEventListener("pointerover", ev => {
  const b = ev.target.closest && ev.target.closest(".cat [data-n]"); if (!b || b.contains(ev.relatedTarget)) return;
  clearTimeout(apercuMinute); apercuMinute = setTimeout(() => apercuDebut(b.dataset.n), apercuEnCours ? 120 : 380);      // d'une case à l'autre, l'aperçu suit plus vite
});
voletAjouter.addEventListener("pointerout", ev => {
  const b = ev.target.closest && ev.target.closest(".cat [data-n]"); if (!b || b.contains(ev.relatedTarget)) return;
  clearTimeout(apercuMinute); if (!(ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest(".cat [data-n]"))) apercuFin();
});
voletAjouter.addEventListener("pointerdown", ev => { if (ev.target.closest && ev.target.closest(".cat [data-n]")) { clearTimeout(apercuMinute); apercuFin(); } }, true);      // un clic : l'aperçu s'en va, puis l'objet s'ajoute pour de bon
window.addEventListener("blur", () => apercuFin());

/* ---------- Mes modèles ---------- */
/* Le fichier : { dossiers: [noms], modeles: [{ id, nom, quand, sorte, dossier, fiches }] } (une simple liste de modèles se lit aussi).
   Un fichier d'échange (« Exporter… ») : { origami: "modeles", version: 1, modeles: [...], medias: { "photos/x-900.webp": "data:…" } }. */
const MesModeles = (() => {
  const DISQUE = window.ATELIER_DISQUE, ICI = "mep-mes-modeles", COMMUN = "commun/modeles.json";
  let liste = [], dossiers = [], lus = null;
  const nomPropre = (n, d) => String(n == null ? "" : n).replace(/\s+/g, " ").trim().slice(0, 60) || d;
  const propre = m => m && Array.isArray(m.fiches) && m.fiches.length ? { id: String(m.id || "").replace(/[^\w-]/g, "") || nouvelId(), nom: nomPropre(m.nom, "Mon modèle"), quand: m.quand || "", sorte: /^(section|fenetre|objets)$/.test(m.sorte) ? m.sorte : "objets", dossier: m.dossier ? nomPropre(m.dossier, "") : "", fiches: m.fiches } : null;
  async function lis() {
    try {
      const j = JSON.parse((DISQUE ? await DISQUE.texte(COMMUN) : localStorage.getItem(ICI)) || "[]"), l = (Array.isArray(j) ? j : j.modeles || []).map(propre).filter(Boolean);
      const d = [...new Set((Array.isArray(j) ? [] : j.dossiers || []).map(x => nomPropre(x, "")).filter(Boolean).concat(l.map(m => m.dossier).filter(Boolean)))];
      return { l, d };
    } catch (e) { return { l: [], d: [] }; }
  }
  const charge = encore => (!lus || encore ? lus = lis().then(x => { liste = x.l; dossiers = x.d; inscritTout(); peintAjouter(); }) : lus);
  async function ecrit(fn) {          // relu juste avant : une autre fenêtre (un autre site) a pu en garder un entre-temps
    const x = await lis(); liste = x.l; dossiers = x.d; fn(liste, dossiers);
    const t = JSON.stringify({ dossiers, modeles: liste }).replace(/,\{"id"/g, ',\n{"id"') + "\n";
    try { if (DISQUE) await DISQUE.ecrit(COMMUN, t); else localStorage.setItem(ICI, t); } catch (e) { dit("Pas gardé : " + (DISQUE ? e.message : "la mémoire de ce navigateur est pleine")); return false; }
    inscritTout(); peintAjouter(); return true;
  }
  function inscritTout() { Object.keys(NOUVEAUX).filter(k => /^moi:/.test(k)).forEach(k => delete NOUVEAUX[k]); liste.forEach(inscrit); }
  /* Dans l'appli Mac, les fichiers qu'un modèle montre (photos, vidéos, documents) partent avec lui dans commun/modeles/medias/ : posé dans un
     autre site, il les y recopie avant de se poser. Une photo gardée en plusieurs largeurs (x-500.webp, x-900.webp…) part avec toutes. */
  const MEDIAS = /\.\.\/(photos|videos|fichiers)\/([^"'()\s,?#\\]+)/g, RESERVE = "commun/modeles/medias/";
  const mediasDe = fs => { const l = new Set(); String(JSON.stringify(fs)).replace(MEDIAS, (t, d, n) => { try { l.add(d + "/" + decodeURIComponent(n)); } catch (e) { l.add(d + "/" + n); } }); return [...l]; };
  const pareils = (n, l) => { const m = /^(.*)\.(\w+)$/.exec(n); return (l || []).filter(x => x === n || (m && x.length > m[1].length && x.startsWith(m[1] + "-") && /^-\d+\.\w+$/.test(x.slice(m[1].length)) && x.endsWith("." + m[2]))); };
  async function emporte(fs) {
    if (!DISQUE) return;
    for (const c of mediasDe(fs)) { const [d, n] = c.split("/"); for (const x of pareils(n, site[d])) try { const b = await DISQUE.lit(d + "/" + x); if (b) await DISQUE.ecrit(RESERVE + d + "/" + x, b); } catch (e) { console.warn("modèle : " + x, e); } }
  }
  async function rapporte(fs) {       // les fichiers du modèle qui manquent à ce site
    if (!DISQUE) return;
    for (const c of mediasDe(fs)) {
      const [d, n] = c.split("/"); if ((site[d] || []).includes(n) || pareils(n, site[d]).length) continue;
      let l = []; try { l = (await DISQUE.liste(RESERVE + d)).map(f => f.nom); } catch (e) {}
      for (const x of pareils(n, l)) try { const b = await DISQUE.lit(RESERVE + d + "/" + x); if (b) { await DISQUE.ecrit(d + "/" + x, b); (site[d] = site[d] || []).push(x); } } catch (e) { console.warn("modèle : " + x, e); }
    }
  }
  function inscrit(m) { NOUVEAUX["moi:" + m.id] = () => { const x = liste.find(y => y.id === m.id); if (!x) return; if (!DISQUE || enApercu) return poseDecrit({ sorte: "fiches", fiches: x.fiches }); rapporte(x.fiches).then(() => { rendu(); poseDecrit({ sorte: "fiches", fiches: x.fiches }); }); }; }
  const sorteDe = fs => fs.length === 1 && fs[0].sec ? (fs[0].sec.fen ? "fenetre" : "section") : "objets";
  const ouvreFamille = () => { if (!familleOuverte("Mes modèles")) regleOption("familles", Object.assign({}, OPT.familles, { "Mes modèles": 1 })); };
  async function garde(dossier) {
    const ss = typeof sansContenu === "function" ? sansContenu(sels) : sels.slice(), fs = ss.map(fiche).filter(Boolean);
    if (!fs.length) { dit("Choisir d'abord ce qu'il faut garder : une section, une fenêtre surgissante, un ou plusieurs objets.", 7000); return null; }
    const sorte = sorteDe(fs), propose = fs.length === 1 ? (fs[0].it && (fs[0].it.alias || fs[0].it.nom)) || "Mon modèle" : fs.length + " objets";
    const nom = window.prompt("Le nom de ce modèle, dans « Mes modèles » :", propose); if (nom == null) return null;
    const m = { id: nouvelId(), nom: nomPropre(nom, propose), quand: new Date().toISOString().slice(0, 10), sorte, dossier: dossier || "", fiches: JSON.parse(JSON.stringify(fs)) };
    await emporte(m.fiches);
    ouvreFamille();
    if (!(await ecrit(l => l.unshift(m)))) return null;
    dit(`« ${m.nom} » est dans « Mes modèles »${DISQUE ? ", pour tous les sites de cet ordinateur" : ""}`); return m;
  }
  async function renomme(id) {
    const m = liste.find(x => x.id === id); if (!m) return;
    const nom = window.prompt("Nouveau nom du modèle :", m.nom); if (nom == null || !nom.trim()) return;
    if (await ecrit(l => { const x = l.find(y => y.id === id); if (x) x.nom = nomPropre(nom, x.nom); })) dit("Modèle renommé");
  }
  async function duplique(id) {
    const m = liste.find(x => x.id === id); if (!m) return null;
    const c = Object.assign(JSON.parse(JSON.stringify(m)), { id: nouvelId(), nom: nomPropre(m.nom + " (copie)", m.nom), quand: new Date().toISOString().slice(0, 10) });
    if (await ecrit(l => { const i = l.findIndex(y => y.id === id); l.splice(i + 1, 0, c); })) { dit(`« ${c.nom} » est fait`); return c; }
    return null;
  }
  async function retire(ids) {
    ids = [].concat(ids); const l0 = liste.filter(x => ids.includes(x.id)); if (!l0.length) return false;
    if (!window.confirm(l0.length > 1 ? `Supprimer ces ${l0.length} modèles de « Mes modèles » ? Ce qui est déjà posé sur les pages reste.` : `Supprimer « ${l0[0].nom} » de « Mes modèles » ? Ce qui est déjà posé sur les pages reste.`)) return false;
    if (await ecrit(l => { for (let i = l.length - 1; i >= 0; i--) if (ids.includes(l[i].id)) l.splice(i, 1); })) { dit(l0.length > 1 ? l0.length + " modèles supprimés" : `« ${l0[0].nom} » est supprimé de « Mes modèles »`); return true; }
    return false;
  }
  async function range(ids, dossier) {     // dans un dossier (rien : hors de tout dossier)
    ids = [].concat(ids);
    return ecrit((l, d) => { l.forEach(x => { if (ids.includes(x.id)) x.dossier = dossier || ""; }); if (dossier && !d.includes(dossier)) d.push(dossier); });
  }
  async function nouveauDossier() {
    const n = window.prompt("Nom du nouveau dossier :", "Nouveau dossier"); if (n == null || !n.trim()) return null;
    const nom = nomPropre(n, "Dossier"); if (dossiers.includes(nom)) { dit(`Le dossier « ${nom} » existe déjà`); return nom; }
    return (await ecrit((l, d) => d.push(nom))) ? nom : null;
  }
  async function renommeDossier(ancien) {
    const n = window.prompt("Nouveau nom du dossier :", ancien); if (n == null || !n.trim()) return null;
    const nom = nomPropre(n, ancien); if (nom === ancien) return ancien;
    if (dossiers.includes(nom) && !window.confirm(`Le dossier « ${nom} » existe déjà. Y mettre les modèles de « ${ancien} » ?`)) return null;
    return (await ecrit((l, d) => { l.forEach(x => { if (x.dossier === ancien) x.dossier = nom; }); d.splice(d.indexOf(ancien), 1); if (!d.includes(nom)) d.push(nom); })) ? nom : null;
  }
  async function retireDossier(nom) {
    const n = liste.filter(x => x.dossier === nom).length;
    if (!window.confirm(n ? `Supprimer le dossier « ${nom} » ? Ses ${n} modèle${n > 1 ? "s restent" : " reste"} dans « Mes modèles », hors dossier.` : `Supprimer le dossier vide « ${nom} » ?`)) return false;
    return ecrit((l, d) => { l.forEach(x => { if (x.dossier === nom) x.dossier = ""; }); const i = d.indexOf(nom); if (i >= 0) d.splice(i, 1); });
  }
  /* ---------- échanger des modèles : un fichier .json, avec les images qu'ils montrent ---------- */
  const enDonnee = b => new Promise((ok, non) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => non(r.error); r.readAsDataURL(b); });
  async function blobDe(c) {          // un fichier du site (ou de la réserve des modèles, dans l'appli Mac)
    if (DISQUE) return (await DISQUE.lit(c).catch(() => null)) || (await DISQUE.lit(RESERVE + c).catch(() => null));
    const u = imports[c.split("/")[1]] || new URL("../" + c, location.href).href;
    try { const r = await fetch(u); return r.ok ? await r.blob() : null; } catch (e) { return null; }
  }
  async function exporte(ids, nomFichier) {
    const l = liste.filter(x => !ids || ids.includes(x.id)); if (!l.length) { dit("Aucun modèle à exporter"); return; }
    dit("Préparation du fichier…", 60000);
    const medias = {};
    for (const c of mediasDe(l.map(m => m.fiches))) {
      const [d, n] = c.split("/"), noms = new Set(pareils(n, site[d]).concat([n]));
      for (const x of noms) { const b = await blobDe(d + "/" + x); if (b && b.size < 15e6) medias[d + "/" + x] = await enDonnee(b); }
    }
    const t = JSON.stringify({ origami: "modeles", version: 1, quand: new Date().toISOString().slice(0, 10), modeles: l, medias });
    const a = document.createElement("a"), u = URL.createObjectURL(new Blob([t], { type: "application/json" }));
    a.href = u; a.download = (nomFichier || (l.length === 1 ? l[0].nom : "Mes modèles")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w .()'-]+/g, " ").replace(/\s+/g, " ").trim() + ".modeles.json";      // sans accents : Chromium remplace un nom accentué par « download »
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    dit(`${l.length > 1 ? l.length + " modèles exportés" : "Modèle exporté"}${Object.keys(medias).length ? ", avec " + Object.keys(medias).length + " fichier" + (Object.keys(medias).length > 1 ? "s" : "") : ""} : à envoyer, ou à ouvrir avec « Importer… » sur un autre ordinateur`, 8000);
  }
  async function importe(fichier, dossier) {
    let j; try { j = JSON.parse(await fichier.text()); } catch (e) { dit("Ce fichier n'est pas un fichier de modèles"); return 0; }
    const l = (Array.isArray(j) ? j : j && j.modeles || []).map(propre).filter(Boolean); if (!l.length) { dit("Ce fichier ne contient aucun modèle"); return 0; }
    let sans = 0;
    for (const c in (j && j.medias) || {}) {      // les images qui viennent avec : dans la réserve des modèles (appli Mac) ; ailleurs, seulement si le site les a déjà
      const m = /^(photos|videos|fichiers)\/([^/\\]+)$/.exec(c), u = j.medias[c]; if (!m || typeof u !== "string" || !/^data:/.test(u)) continue;
      if (!DISQUE) { if (!(site[m[1]] || []).includes(m[2])) sans++; continue; }
      try { await DISQUE.ecrit(RESERVE + c, await (await fetch(u)).blob()); } catch (e) { console.warn("import : " + c, e); }
    }
    ouvreFamille();
    const ok = await ecrit((L, d) => { l.forEach(m => { if (L.some(x => x.id === m.id)) m.id = nouvelId(); if (dossier) m.dossier = dossier; if (m.dossier && !d.includes(m.dossier)) d.push(m.dossier); L.unshift(m); }); });
    if (ok) dit(`${l.length > 1 ? l.length + " modèles importés" : `« ${l[0].nom} » importé`} dans « Mes modèles »${sans ? `. ${sans} image${sans > 1 ? "s" : ""} manque${sans > 1 ? "nt" : ""} à ce site : dans l'appli Mac, elles viennent avec` : ""}`, 9000);
    return ok ? l.length : 0;
  }
  if (DISQUE) window.addEventListener("atelier-disque", ev => { if (((ev.detail || {}).chemins || []).some(c => c === COMMUN)) charge(true); });      // gardé depuis un autre site ouvert
  return { charge, garde, renomme, duplique, retire, range, nouveauDossier, renommeDossier, retireDossier, exporte, importe, liste: () => liste, dossiers: () => dossiers };
})();
const MINI_MOI = { section: ps([[0, 4, 74, 24, "opacity:.35"], [12, 10, 28, 4], [12, 18, 40, 2, "opacity:.8"]]), fenetre: ps([[15, 3, 44, 26, cadreMini], [24, 10, 26, 4], [24, 18, 18, 2, "opacity:.8"]]), objets: ps([[8, 6, 26, 20, "opacity:.6"], [40, 9, 26, 5], [40, 18, 18, 5, "border-radius:3px"]]) };
function familleMesModeles() {        // la famille « Mes modèles » du catalogue : [titre, cases], plus le bouton qui garde la sélection
  MesModeles.charge();                 // la première fois : lus dans l'ordinateur, puis le catalogue se repeint
  return ["Mes modèles", MesModeles.liste().map(m => ["moi:" + m.id, m.nom, "mes modeles moi perso " + m.sorte + " " + (m.dossier || "")])];
}
function menuModeles() {              // le clic droit sur un objet (editeur.js)
  return [{ l: "Garder comme modèle…", f: () => MesModeles.garde() }];
}
function finitMesModeles(racine) {    // après chaque dessin du catalogue : le bouton « Garder », et de quoi renommer ou retirer chaque modèle ; le gestionnaire suit
  queueMicrotask(() => { try { if (GestionModeles.ouverte()) GestionModeles.peint(); } catch (e) {} });      // gestion-modeles.js, chargé après ; une fois les textes du thème repeints
  const s = racine.querySelector('section[data-fam="Mes modèles"]'); if (!s) return;
  const cat = s.querySelector(".cat");
  cat.insertAdjacentHTML("beforebegin", `<div class="entrees mes-modeles"><button data-garde-modele title="La section, la fenêtre surgissante ou les objets choisis deviennent un modèle, à poser ensuite où l'on veut${window.ATELIER_DISQUE ? ", dans tous les sites de cet ordinateur" : ""}">Garder la sélection comme modèle</button></div>`);
  if (!MesModeles.liste().length) cat.insertAdjacentHTML("afterend", '<p class="petit">Aucun pour l\'instant. Choisir une section, une fenêtre ou des objets, puis « Garder la sélection comme modèle » (ou clic droit).</p>');
  s.querySelector("[data-garde-modele]").onclick = () => MesModeles.garde();
  cat.querySelectorAll('[data-n^="moi:"]').forEach(b => {
    const id = b.dataset.n.slice(4);
    b.insertAdjacentHTML("beforeend", `<em class="gestes-modele"><i data-renomme title="Renommer" role="button">✎</i><i data-retire title="Supprimer de « Mes modèles »" role="button">✕</i></em>`);
    b.querySelector("[data-renomme]").addEventListener("click", ev => { ev.stopPropagation(); apercuFin(); MesModeles.renomme(id); });
    b.querySelector("[data-retire]").addEventListener("click", ev => { ev.stopPropagation(); apercuFin(); MesModeles.retire(id); });
  });
}
function dessinModele(k) {            // le petit dessin d'une case de modèle
  if (/^moi:/.test(k)) { const m = MesModeles.liste().find(x => x.id === k.slice(4)); return MINI_MOI[m && m.sorte] || MINI_MOI.objets; }
  const m = MODELES[k.slice(4)]; if (!m) return "";
  return vignette(m.id) || m.mini || MINI_SORTES[m.famille] || MINI_MOI.objets;
}
const MINI_SORTES = { "Sections": MINI_MOI.section, "En-têtes et pieds de page": MINI_MOI.section, "Fenêtres surgissantes": MINI_MOI.fenetre, "Pages entières": ps([[20, 2, 34, 28, "opacity:.3"], [24, 5, 26, 7], [24, 14, 26, 2, "opacity:.8"], [24, 18, 12, 8, "opacity:.7"], [38, 18, 12, 8, "opacity:.7"]]) };
