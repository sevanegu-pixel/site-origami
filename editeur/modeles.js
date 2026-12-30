/* Origami Atelier : les modèles. Un seul format pour tout ce qui arrive tout fait dans le catalogue « Ajouter » (sections, boutons, menus,
   fenêtres surgissantes, éléments, ambiances…), leur aperçu au passage de la souris, et « Mes modèles », ceux qu'on garde soi-même.

   ---------- le format ----------
   Chaque famille de modèles vit dans son fichier (modeles-sections.js, modeles-boutons.js, modeles-fenetres.js, modeles-menus.js,
   modeles-elements.js, modeles-ambiances.js…), chargé après celui-ci, et s'inscrit par :
     ajouteModeles(famille, [modèle, …])
   famille : le titre d'une famille du catalogue (« Sections », « Fenêtres surgissantes », « Boutons et liens », « Menus et repères »,
   « Texte », « Images », « Contenus »…) ; les modèles s'y ajoutent après ceux qui y sont déjà. Un autre titre fait une famille de plus,
   rangée avant « Symboles ». Un modèle :
     { id       unique dans toute l'appli, en minuscules, avec le nom de sa famille devant : "sec-diagonale", "bout-neon", "menu-pastilles"
       nom      ce qu'on lit sous sa case (court : 2 lignes au plus dans une case étroite)
       mots     de quoi le trouver en cherchant (facultatif)
       mini     le petit dessin de sa case, en HTML (facultatif ; sans : une vignette faite de son aperçu, voir plus bas)
       photos   "une" ou "plusieurs" : on choisit d'abord des images, que fait(photos) reçoit (facultatif)
       apercu   false : pas d'aperçu au passage de la souris (facultatif ; à mettre seulement si fait() ouvre une fenêtre de l'appli)
       fait     (photos) => ce qu'il pose, l'une de ces sortes :
         { sorte: "section", … }  exactement ce que rend une section toute faite (sections.js) : h, hm, alias, c, bords, partout, place,
                                  objets: [[type, data, place sur ordinateur, place sur téléphone, allure, nom du calque]] (secC, secG, secD)
         { sorte: "fenetre", … }  exactement ce que rend une fenêtre toute faite (fenetres.js) : w, h, wm, hm, d, m, alias, c, bords, fen, objets
         { sorte: "objet", type, data, w, h, nom, g, c, libre }
                                  un seul objet, posé comme ceux du catalogue : ajoute(type, data, w, h, { nom, g, c, libre }) (editeur.js)
         { sorte: "objets", w, h, wm, hm, nom, c, objets: [[type, data, place sur ordinateur, place sur téléphone, allure, nom du calque]] }
                                  plusieurs objets ensemble (un bouton et sa flèche, un menu et son logo…) : ils arrivent dans une boîte
                                  invisible de w × h (wm × hm sur téléphone ; c : l'allure de la boîte), au milieu de l'écran, et leurs places
                                  se comptent depuis le coin haut gauche de la boîte (secG) ou son milieu (secC)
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
   aussi : pendant l'aperçu, les fenêtres de choix d'images répondent seules (des photos du site, sinon des images grises).

   ---------- Mes modèles ----------
   La sélection se garde comme modèle (clic droit, ou « Garder la sélection » dans la famille « Mes modèles ») : ses fiches, comme « Copier ».
   [{ id, nom, quand, sorte ("section", "fenetre", "objets"), fiches }] dans commun/modeles.json de l'appli Mac (tous les sites les ont, hors
   connexion), sinon dans ce navigateur. Les images qu'il montre restent celles du site où il a été fait. */
"use strict";
const MODELES = {};                   // id → modèle
const FAMILLES_MODELES = [];          // [[famille, [id, …]], …] dans l'ordre où elles arrivent
function ajouteModeles(famille, liste) {
  let f = FAMILLES_MODELES.find(x => x[0] === famille); if (!f) FAMILLES_MODELES.push(f = [famille, []]);
  (liste || []).forEach(m => {
    if (!m || !m.id || typeof m.fait !== "function") { console.warn("modèle sans id ou sans fait()", m); return; }
    if (MODELES[m.id]) { console.warn("deux modèles portent l'id " + m.id); return; }
    MODELES[m.id] = Object.assign({ famille }, m); f[1].push(m.id);
    NOUVEAUX["mod:" + m.id] = () => poseModele(m.id);
  });
  if (typeof voletAjouter !== "undefined" && voletAjouter.childElementCount) peintAjouter();      // inscrit après le premier dessin du catalogue
}
const caseModele = id => { const m = MODELES[id]; return ["mod:" + id, m.nom, m.mots || ""]; };

/* ---------- poser un modèle ---------- */
function poseModele(id, photos) {
  const m = MODELES[id]; if (!m || !doc) return;
  if (m.photos && photos === undefined) { choisirPhoto(x => poseModele(id, x), m.photos === "plusieurs"); return; }
  poseDecrit(m.fait(photos), m.nom);
}
function poseDecrit(f, nom) {         // pose ce que rend fait() ; un seul pas pour « Annuler »
  if (!f) return;
  finTexte();
  if (f.sorte === "section") return poseSectionFaite(f);
  if (f.sorte === "fenetre") return poseFenFaite(f);
  if (f.sorte === "objet") return ajoute(f.type, copie(f.data), f.w, f.h, { nom: f.nom || nom, g: f.g, c: f.c, libre: f.libre });
  if (f.sorte === "objets") return poseObjets(f, nom);
  if (f.sorte === "fiches") { if (!pose(copie(f.fiches), 0, 0, true)) dit("Ce modèle n'a rien pu poser ici"); return; }
  if (f.sorte === "geste") { f.fais(); rendu(); valide(); peint(); return; }
  console.warn("modèle d'une sorte inconnue", f);
}
function poseObjets(f, nom) {         // des objets ensemble, dans une boîte invisible posée au milieu de l'écran
  fixeTheme();
  const v = valide, p = peint; valide = () => {}; peint = () => {};      // la boîte et ce qu'elle tient : un seul pas
  try { ajoute("boite", {}, f.w, f.h, { nom: f.nom || nom || "Boîte", c: f.c }); } finally { valide = v; peint = p; }
  const B = sel, it = P.el[B]; if (!it) return;
  if (f.wm) { it.m.w = f.wm; it.m.x = -Math.round(f.wm / 2); }
  if (f.hm) it.m.h = f.hm;
  f.objets.forEach(o => poseDans(B, o[0], copie(o[1]), copie(o[2]), copie(o[3]), copie(o[4]), o[5]));
  sel = B; sels = [B]; rendu(); valide(); peint();
}

/* ---------- l'aperçu au passage de la souris ---------- */
const PHOTO_GRISE = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#2a2638"/><path d="M0 600L260 330 420 470 560 360 800 560V600Z" fill="#3d3654"/><circle cx="600" cy="170" r="60" fill="#3d3654"/></svg>');
function photosPourApercu(n) {        // des photos du site (les plus grandes), sinon des images grises
  const l = (site && site.photos || []).filter(x => /\.(jpe?g|png|webp|avif)$/i.test(x) && !/-(500|900)\.\w+$/.test(x));
  return Array.from({ length: n }, (_, i) => l.length ? "../photos/" + l[(i * 7) % l.length] : PHOTO_GRISE);
}
let apercuEnCours = null, apercuMinute = 0, enApercu = false;      // enApercu : le modèle se pose en ce moment pour l'aperçu
function apercuPeut() { return !!doc && mode === "edit" && !enTexte && !jadis && !rec && !document.querySelector("#mep-menu:not([hidden])"); }
function apercuDebut(k) {             // k : la clé d'une case du catalogue (NOUVEAUX)
  apercuFin(); const geste = NOUVEAUX[k] || (/^st:/.test(k) ? () => texteDuTheme(k.slice(3)) : null);      // les textes du thème (theme.js) s'ajoutent sans passer par NOUVEAUX
  if (!apercuPeut() || !geste || APERCU_NON.test(k) || (MODELES[k.slice(4)] || {}).apercu === false) return;
  const avant = { P: JSON.stringify(P), pages: JSON.stringify(store.pages), sales: [...sales], sel, sels: sels.slice(), fenId, cote, x: win.scrollX, y: win.scrollY, pile: pile.length, dernier };
  const vrais = { valide, peint, dit, range, noteBrouillon, xpChoisit, confirm: window.confirm };
  valide = () => {}; peint = () => {}; dit = () => {}; range = () => {}; noteBrouillon = () => {}; window.confirm = () => true;
  xpChoisit = (sorte, plusieurs, suite) => { const l = sorte === "image" ? photosPourApercu(plusieurs ? 6 : 1) : [""]; suite(plusieurs ? l : l[0], plusieurs ? l.map(() => ({ f: {} })) : { f: {} }); };
  const ids = new Set(P.aj.map(a => a.id).concat(P.sec.map(x => x.id)));
  try { enApercu = true; geste(); } catch (e) { console.warn("aperçu de " + k, e); }
  finally { enApercu = false; valide = vrais.valide; peint = vrais.peint; dit = vrais.dit; range = vrais.range; noteBrouillon = vrais.noteBrouillon; xpChoisit = vrais.xpChoisit; window.confirm = vrais.confirm; }
  apercuEnCours = { k, avant };
  const neufs = P.aj.filter(a => !ids.has(a.id)).map(cleAjout).concat(P.sec.filter(x => !ids.has(x.id)).map(cleSection));
  if (!neufs.length && avant.P === JSON.stringify(P)) { apercuEnCours = null; return; }
  let st = doc.getElementById("mep-apercu-css");
  if (!st) { st = doc.createElement("style"); st.id = "mep-apercu-css"; doc.head.appendChild(st); }
  st.textContent = neufs.map(s => s + "{outline:2px dashed #9781ff !important;outline-offset:3px}").join("");
  const n = neufs.map(trouve).find(Boolean); if (n && !fenId) { const r = n.getBoundingClientRect(); if (r.bottom < 0 || r.top > win.innerHeight) win.scrollTo({ top: win.scrollY + r.top - 80, behavior: "instant" }); }
  const b = voletAjouter.querySelector(`[data-n="${CSS.escape(k)}"]`); b && b.classList.add("vu");
  etat("Aperçu : un clic l'ajoute");
}
function apercuFin() {                // tout revient comme avant l'aperçu
  clearTimeout(apercuMinute); if (!apercuEnCours) return;
  const a = apercuEnCours.avant; apercuEnCours = null;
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
const MesModeles = (() => {
  const DISQUE = window.ATELIER_DISQUE, ICI = "mep-mes-modeles", COMMUN = "commun/modeles.json";
  let liste = [], lus = null;
  const propre = m => m && Array.isArray(m.fiches) && m.fiches.length ? { id: String(m.id || "").replace(/[^\w-]/g, "") || nouvelId(), nom: String(m.nom || "Mon modèle").slice(0, 60), quand: m.quand || "", sorte: m.sorte || "objets", fiches: m.fiches } : null;
  async function lis() { try { const l = JSON.parse((DISQUE ? await DISQUE.texte(COMMUN) : localStorage.getItem(ICI)) || "[]"); return (Array.isArray(l) ? l : []).map(propre).filter(Boolean); } catch (e) { return []; } }
  const charge = encore => (!lus || encore ? lus = lis().then(l => { liste = l; l.forEach(inscrit); peintAjouter(); }) : lus);
  async function ecrit(fn) {          // relu juste avant : une autre fenêtre (un autre site) a pu en garder un entre-temps
    liste = await lis(); fn(liste); const t = "[" + liste.map(m => JSON.stringify(m)).join(",\n") + "]\n";
    try { if (DISQUE) await DISQUE.ecrit(COMMUN, t); else localStorage.setItem(ICI, t); } catch (e) { dit("Pas gardé : " + (DISQUE ? e.message : "la mémoire de ce navigateur est pleine")); return false; }
    Object.keys(NOUVEAUX).filter(k => /^moi:/.test(k)).forEach(k => delete NOUVEAUX[k]); liste.forEach(inscrit); peintAjouter(); return true;
  }
  function inscrit(m) { NOUVEAUX["moi:" + m.id] = () => { const x = liste.find(y => y.id === m.id); if (!x) return; if (!DISQUE || enApercu) return poseDecrit({ sorte: "fiches", fiches: x.fiches }); rapporte(x.fiches).then(() => { rendu(); poseDecrit({ sorte: "fiches", fiches: x.fiches }); }); }; }
  /* Dans l'appli Mac, les fichiers qu'un modèle montre (photos, vidéos, documents) partent avec lui dans commun/modeles/medias/ : posé dans un
     autre site, il les y recopie avant de se poser. Une photo gardée en plusieurs largeurs (x-500.webp, x-900.webp…) part avec toutes. */
  const MEDIAS = /\.\.\/(photos|videos|fichiers)\/([^"'()\s,?#\\]+)/g, RESERVE = "commun/modeles/medias/";
  const mediasDe = fs => { const l = new Set(); String(JSON.stringify(fs)).replace(MEDIAS, (t, d, n) => { l.add(d + "/" + decodeURIComponent(n)); }); return [...l]; };
  const pareils = (n, l) => { const m = /^(.*)\.(\w+)$/.exec(n); return (l || []).filter(x => x === n || (m && new RegExp("^" + m[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "-\\d+\\." + m[2] + "$").test(x))); };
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
  const sorteDe = fs => fs.length === 1 && fs[0].sec ? (fs[0].sec.fen ? "fenetre" : "section") : "objets";
  async function garde() {
    const ss = typeof sansContenu === "function" ? sansContenu(sels) : sels.slice(), fs = ss.map(fiche).filter(Boolean);
    if (!fs.length) { dit("Choisir d'abord ce qu'il faut garder : une section, une fenêtre surgissante, un ou plusieurs objets.", 7000); return; }
    const sorte = sorteDe(fs), propose = fs.length === 1 ? (fs[0].it && (fs[0].it.alias || fs[0].it.nom)) || "Mon modèle" : fs.length + " objets";
    const nom = window.prompt("Le nom de ce modèle, dans « Mes modèles » :", propose); if (nom == null) return;
    const m = { id: nouvelId(), nom: nom.trim().slice(0, 60) || propose, quand: new Date().toISOString().slice(0, 10), sorte, fiches: JSON.parse(JSON.stringify(fs)) };
    await emporte(m.fiches);
    if (await ecrit(l => l.unshift(m))) { if (!familleOuverte("Mes modèles")) { regleOption("familles", Object.assign({}, OPT.familles, { "Mes modèles": 1 })); peintAjouter(); } dit(`« ${m.nom} » est dans « Mes modèles »${DISQUE ? ", pour tous les sites de cet ordinateur" : ""}`); }
  }
  async function renomme(id) {
    const m = liste.find(x => x.id === id); if (!m) return;
    const nom = window.prompt("Nouveau nom du modèle :", m.nom); if (nom == null || !nom.trim()) return;
    if (await ecrit(l => { const x = l.find(y => y.id === id); if (x) x.nom = nom.trim().slice(0, 60); })) dit("Modèle renommé");
  }
  async function retire(id) {
    const m = liste.find(x => x.id === id); if (!m || !window.confirm(`Retirer « ${m.nom} » de « Mes modèles » ? Ce qui est déjà posé sur les pages reste.`)) return;
    if (await ecrit(l => { const i = l.findIndex(y => y.id === id); if (i >= 0) l.splice(i, 1); })) dit(`« ${m.nom} » est retiré de « Mes modèles »`);
  }
  if (DISQUE) window.addEventListener("atelier-disque", ev => { if (((ev.detail || {}).chemins || []).some(c => c === COMMUN)) charge(true); });      // gardé depuis un autre site ouvert
  return { charge, garde, renomme, retire, liste: () => liste };
})();
const MINI_MOI = { section: ps([[0, 4, 74, 24, "opacity:.35"], [12, 10, 28, 4], [12, 18, 40, 2, "opacity:.8"]]), fenetre: ps([[15, 3, 44, 26, cadreMini], [24, 10, 26, 4], [24, 18, 18, 2, "opacity:.8"]]), objets: ps([[8, 6, 26, 20, "opacity:.6"], [40, 9, 26, 5], [40, 18, 18, 5, "border-radius:3px"]]) };
function familleMesModeles() {        // la famille « Mes modèles » du catalogue : [titre, cases], plus le bouton qui garde la sélection
  MesModeles.charge();                 // la première fois : lus dans l'ordinateur, puis le catalogue se repeint
  return ["Mes modèles", MesModeles.liste().map(m => ["moi:" + m.id, m.nom, "mes modeles moi perso " + m.sorte])];
}
function menuModeles() {              // le clic droit sur un objet (editeur.js)
  return [{ l: "Garder comme modèle…", f: () => MesModeles.garde() }];
}
function finitMesModeles(racine) {    // après chaque dessin du catalogue : le bouton « Garder », et de quoi renommer ou retirer chaque modèle
  const s = racine.querySelector('section[data-fam="Mes modèles"]'); if (!s) return;
  const cat = s.querySelector(".cat");
  cat.insertAdjacentHTML("beforebegin", `<div class="entrees mes-modeles"><button data-garde-modele title="La section, la fenêtre surgissante ou les objets choisis deviennent un modèle, à poser ensuite où l'on veut${window.ATELIER_DISQUE ? ", dans tous les sites de cet ordinateur" : ""}">Garder la sélection comme modèle</button></div>`);
  if (!MesModeles.liste().length) cat.insertAdjacentHTML("afterend", '<p class="petit">Aucun pour l\'instant. Choisir une section, une fenêtre ou des objets, puis « Garder la sélection comme modèle » (ou clic droit).</p>');
  s.querySelector("[data-garde-modele]").onclick = () => MesModeles.garde();
  cat.querySelectorAll('[data-n^="moi:"]').forEach(b => {
    const id = b.dataset.n.slice(4);
    b.insertAdjacentHTML("beforeend", `<em class="gestes-modele"><i data-renomme title="Renommer" role="button">✎</i><i data-retire title="Retirer de « Mes modèles »" role="button">✕</i></em>`);
    b.querySelector("[data-renomme]").addEventListener("click", ev => { ev.stopPropagation(); apercuFin(); MesModeles.renomme(id); });
    b.querySelector("[data-retire]").addEventListener("click", ev => { ev.stopPropagation(); apercuFin(); MesModeles.retire(id); });
  });
}
function dessinModele(k) {            // le petit dessin d'une case de modèle
  if (/^moi:/.test(k)) { const m = MesModeles.liste().find(x => x.id === k.slice(4)); return MINI_MOI[m && m.sorte] || MINI_MOI.objets; }
  const m = MODELES[k.slice(4)]; if (!m) return "";
  return m.mini || MINI_SORTES[m.famille] || MINI_MOI.objets;
}
const MINI_SORTES = { "Sections": MINI_MOI.section, "Fenêtres surgissantes": MINI_MOI.fenetre };
