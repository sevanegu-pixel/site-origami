/* Origami Atelier : volet de gauche. Les calques de la page, classés par section (ajouts, contenu, fond),
   et le catalogue des objets à ajouter. */
"use strict";
const volet = $("#calques"), voletAjouter = $("#ajouter");
let lignes = [], cles = new Map(), ajoutsPar = new Map(), dernierChoix = "", porte = null, deListe = false;
/* Ce qui est déplié. Trois sources, dans cet ordre : « autos », ce que la sélection a ouvert (le chemin jusqu'à l'objet choisi sur la
   page ; il se referme quand on choisit ailleurs) ; « plis », ce que la personne a ouvert ou fermé elle-même avec la flèche (cela reste) ;
   sinon l'état de départ : les sections fermées, et dans une section ouverte ses zones principales dépliées. */
let plis = new WeakMap(), autos = new WeakSet();

function tetes() {                    // les grandes zones de la page, dans l'ordre : en-tête, sections, pied…
  const r = [];
  [...doc.body.children].forEach(e => {
    if (bruit(e) || e.tagName === "MEP-A") return;
    if (e.tagName === "MAIN" && e.firstElementChild && !texteDirect(e)) [...e.children].forEach(x => { if (!bruit(x) && x.tagName !== "MEP-A") r.push(x); });
    else r.push(e);
  });
  return r;
}
const masquee = e => { const s = cles.get(e), it = s && P.el[s]; return !!(it && geoVu(s).hide); };
function enfants(e) {                 // du dessus vers le fond : les ajouts comme ils sont empilés à l'écran, puis le contenu dans l'ordre de lecture, puis les séparateurs (et les ajouts passés tout derrière), puis les fonds
  if (e === doc.body) return [];
  if (estGroupeSep(e) && couchesDe(e).length < 2) return [];      // un séparateur du site d'une seule couche : rien à déplier
  const r = (ajoutsPar.get(e) || []).slice().sort((a, b) => plusHaut(b, a)), fonds = []; let k = r.length;
  while (k && (estSepAjout(r[k - 1]) || niveauDe(r[k - 1]) < 0)) k--;
  const seps = r.splice(k);
  if (e.tagName !== "MEP-A" && !estFeuille(e)) [...e.children].forEach(x => {
    if (bruit(x) || x.tagName === "MEP-A") return;
    if (win.getComputedStyle(x).display === "none" && !masquee(x) && !devoilable(x)) return;      // un sous-menu, la visionneuse : cachés tant qu'on ne clique pas, ils restent dans la liste (etats.js)
    (estFond(x) ? fonds : estGroupeSep(x) ? seps : r).push(x);
  });
  return r.concat(seps, fonds);
}
function ouvert(e, niv) {
  if (autos.has(e)) return true;
  if (plis.has(e)) return plis.get(e);
  if (e.parentElement && e.parentElement.tagName === "MEP-F") return e.getAttribute("data-id") === fenId;      // une fenêtre surgissante : dépliée quand elle est ouverte dans la page
  return niv === 1 && !estFond(e) && win.getComputedStyle(e).pointerEvents !== "none";
}
function cheminCalque(e) {            // les lignes à déplier pour voir celle d'un objet : sa section, puis les zones qui le contiennent
  const r = []; while (enBoite(e)) r.push(e = e.parentElement);      // les boîtes où il est
  const a = e.tagName === "MEP-A" ? ajoutDe(selecteur(e)) : null, depuis = a ? trouve(geoVu(selecteur(e)).ancre || a.dans) : e.parentElement;
  for (let p = a ? depuis && sectionDe(depuis) : depuis; p && p !== doc.body && p !== doc.documentElement; p = p.parentElement) r.push(p);
  return r;
}
function replieTout() {               // tout refermer : il ne reste que la liste des sections
  plis = new WeakMap(); autos = new WeakSet();
  if (fenId) fensPage().forEach(x => { const e = trouve(cleSection(x)); if (e) plis.set(e, false); });      // la fenêtre surgissante ouverte dans la page se referme aussi dans la liste
  peintCalques();
}
function icone(e, niv) {
  if (e === doc.body) return "▤";
  if (e.tagName === "MEP-S") return e.parentElement && e.parentElement.tagName === "MEP-F" ? "❐" : "▬";
  if (e.tagName === "MEP-A") { const t = e.getAttribute("data-type"); return { texte: "T", bouton: "▭", image: "▣", forme: "◆", ligne: "〰", separateur: "◣", boite: "⊡" }[t] || (ELEMENTS[t] && ELEMENTS[t].ic) || "✦"; }
  if (e.tagName === "IMG" || e.tagName === "PICTURE") return "▣";
  if (e.tagName === "VIDEO") return "▶";
  if (estSepSite(e)) return "◣";
  if (/^svg$/i.test(e.tagName)) return "✎";
  if (e.tagName === "A" || e.tagName === "BUTTON") return "▭";
  if (texteDirect(e)) return "T";
  if (estFond(e)) return "▨";
  return niv ? "□" : "▬";
}
function nomCalque(e, it, niv) {
  if (it && it.alias) return it.alias;
  if (e === doc.body) return "Toute la page";
  if (estGroupeSep(e)) return "Séparateur · " + (coinSep(e)[0] === "b" ? "en bas" : "en haut");
  if (estCoucheSep(e)) return "Couche " + (1 + couchesDe(e.parentElement).indexOf(e));
  if (estSepAjout(e)) { const a = ajoutDe(selecteur(e)), d = (a && a.data) || {}; return (SEPARATEURS[d.forme === "dents" && +d.n === 1 ? "pointe" : d.forme] || SEPARATEURS.angle)[0] + " · " + (d.bord === "b" ? "en bas" : "en haut"); }      // un séparateur ajouté porte le nom de sa forme (une seule dent de scie : une pointe)
  let n = etiquette(e);
  if (e.tagName === "MEP-A" && e.getAttribute("data-type") === "boite") { const x = e.querySelector('mep-a[data-type="texte"],mep-a[data-type="bouton"]'), t = x ? x.textContent.replace(/\s+/g, " ").trim() : ""; return n + (t ? " · " + (t.length > 28 ? t.slice(0, 28) + "…" : t) : ""); }      // une boîte porte le nom de ce qu'on y lit
  if (!estFeuille(e)) {
    const j = e.tagName === "LI" ? e.querySelector("time") : null, h = j || e.querySelector("h1,h2,h3,h4,h5,h6") || (niv ? [].find.call(e.querySelectorAll("p,a,li,span,button,strong,em"), x => texteDirect(x)) : null);   // une zone porte le nom de ce qu'on y lit, une date de l'agenda celui de son jour
    const t = j ? motsDits(j) : h ? h.textContent.replace(/\s+/g, " ").trim() : "", c = e.classList && e.classList[0];
    const m = t ? null : [].find.call(e.querySelectorAll("img,video"), x => !x.closest("mep-a")), alt = m && m.tagName === "IMG" ? (m.getAttribute("alt") || "").replace(/\s+/g, " ").trim() : "";      // une zone sans texte : l'image ou la vidéo qu'elle montre
    if (t) n += " · " + (t.length > 28 ? t.slice(0, 28) + "…" : t);
    else if (m && !/^Fond/.test(n)) n += " · " + (m.tagName === "VIDEO" ? "vidéo" : "image") + (alt ? " " + (alt.length > 22 ? alt.slice(0, 22) + "…" : alt) : "");
    else if (c && !/^Fond/.test(n)) n += " (" + c + ")";
  }
  return n;
}
function peintCalques() {
  if (!doc) { volet.innerHTML = ""; return; }
  cles = new Map(); for (const s in P.el) { const e = trouve(s); if (e) cles.set(e, s); }
  ajoutsPar = new Map();
  P.aj.forEach(a => {
    const s = cleAjout(a), n = trouve(s), anc = trouve(geoVu(s).ancre || a.dans), z = !anc ? doc.body : anc.tagName === "MEP-A" ? anc : sectionDe(anc);      // une boîte tient ses objets sous elle
    if (n) { if (!ajoutsPar.has(z)) ajoutsPar.set(z, []); ajoutsPar.get(z).push(n); }
  });
  const choisis = new Set(sels.map(trouve).filter(Boolean)), choix = sels.map(s => s + (boiteDe(s) || "")).join("|"), autour = new Set();
  choisis.forEach(e => cheminCalque(e).forEach(p => autour.add(p)));
  if (choix !== dernierChoix) {       // la sélection a changé, ou elle est entrée dans une boîte : on ouvre le chemin jusqu'à elle
    dernierChoix = choix;
    if (!OPT.repli) autour.forEach(p => plis.set(p, true));      // sans le repli automatique : ce que la sélection ouvre reste ouvert
    else if (autour.size || [...choisis].some(e => tetes().includes(e))) {      // rien de choisi, toute la page, ou une enveloppe qui n'a pas de ligne (<main>) : la liste reste comme elle est
      /* Avec le repli : ce que la sélection précédente avait ouvert se referme, sauf quand le choix vient de la liste elle-même
         (les lignes ne doivent pas bouger sous la souris) ; tous les objets d'une sélection multiple gardent leur chemin ouvert. */
      const neufs = deListe ? autos : new WeakSet();
      autour.forEach(p => neufs.add(p));
      if (!deListe) choisis.forEach(e => { if (!plis.has(e)) neufs.add(e); });      // une zone choisie sur la page : on voit ce qu'elle contient
      autos = neufs;
    }
  }
  lignes = []; let h = `<div class="outils-calques"><button data-replie-tout title="Referme toutes les sections et toutes les zones de la liste">⊟ Tout replier</button>`
    + `<button data-repli class="${OPT.repli ? "on" : ""}" aria-pressed="${OPT.repli ? "true" : "false"}" title="${OPT.repli ? "Repli automatique : en marche. La liste suit la sélection : elle ouvre la section de l'objet choisi sur la page et referme celles qu'elle avait ouvertes. Ce qu'on ouvre soi-même avec la flèche reste ouvert. Un clic pour l'arrêter." : "Repli automatique : à l'arrêt. Tout ce qui s'ouvre reste ouvert. Un clic pour le remettre."}">Repli auto</button></div>`;
  const rang = (e, niv) => {
    const s = cles.get(e), it = s ? P.el[s] : null, cache = masquee(e), enf = enfants(e), o = enf.length > 0 && ouvert(e, niv), i = lignes.push(e) - 1;
    h += `<div class="lg${choisis.has(e) ? " on" : ""}${cache ? " cache" : ""}${niv === 0 ? " tete" : ""}${!o && autour.has(e) ? " dedans" : ""}" data-i="${i}" data-o="${o ? 1 : 0}" style="--n:${niv}" draggable="true"${!o && autour.has(e) ? ' title="L\'objet choisi est dans cette zone repliée"' : ""}>`
      + `<i class="plie"${enf.length ? ` data-plie title="${o ? "Replier" : "Déplier"} (avec la touche ⌥ : tout ce qu'il y a dedans aussi)"` : ""}>${enf.length ? (o ? "▾" : "▸") : ""}</i><span class="ic">${icone(e, niv)}</span><span class="lb">${esc(nomCalque(e, it, niv))}</span>`
      + (it && it.partout ? '<i class="marque" title="Sur toutes les pages">∞</i>' : "") + (it && it.grp ? '<i class="marque" title="Dans un groupe">⧉</i>' : "") + (it && it.svpar ? '<i class="marque sv" title="N\'apparaît qu\'au survol d\'un autre objet">survol</i>' : "") + (it && it.svx && !it.svpar ? '<i class="marque sv" title="Change au survol d\'un autre objet">survol</i>' : "")
      + (e === doc.body ? "" : `<i class="ver${it && it.ver ? " oui" : ""}" data-ver title="${it && it.ver ? "Déverrouiller" : "Verrouiller"}">${it && it.ver ? "🔒" : "🔓"}</i><i class="oeil" data-oeil title="${cache ? "Afficher" : "Masquer"}">${cache ? "◌" : "●"}</i>`) + "</div>";
    if (o) enf.forEach(x => rang(x, niv + 1));
  };
  rang(doc.body, 0);
  (ajoutsPar.get(doc.body) || []).slice().sort((a, b) => plusHaut(b, a)).forEach(n => rang(n, 0));
  tetes().forEach(e => { if (win.getComputedStyle(e).display !== "none" || masquee(e) || devoilable(e)) rang(e, 0); });
  const fens = fensPage().map(x => trouve(cleSection(x))).filter(Boolean);      // les fenêtres surgissantes : cachées dans la page, toujours dans la liste ; un clic les ouvre
  if (fens.length) { h += `<div class="titre-calques" title="Un clic sur une fenêtre l'ouvre dans la page, pour la composer">Fenêtres surgissantes</div>`; fens.forEach(e => rang(e, 0)); }
  h += `<div class="pied-calques"><button data-plus-section title="Une section vide, après celle qu'on a sous les yeux">＋ Section</button><button data-plus-fen title="Une fenêtre surgissante (popup), à composer comme une section : elle s'ouvre par un lien, à l'arrivée sur la page, au défilement…">＋ Fenêtre</button></div>`;
  const haut = volet.scrollTop; volet.innerHTML = h; volet.scrollTop = haut;
  volet.querySelector("[data-plus-section]").onclick = () => { if (mode !== "edit") { dit("Repasser sur « Éditer » pour ajouter une section"); return; } ajouteSection(); };
  volet.querySelector("[data-plus-fen]").onclick = () => ajouteFen();
  const vu = volet.querySelector(".lg.on");
  if (vu && choix && choix !== volet.dataset.vu) { const r = vu.getBoundingClientRect(), v = volet.getBoundingClientRect(); if (r.top < v.top || r.bottom > v.bottom) vu.scrollIntoView({ block: "center" }); }
  volet.dataset.vu = choix;
}
function montre(e) {                  // amène l'objet sous les yeux s'il est hors de l'écran
  if (e === doc.body) return;
  const c = win.getComputedStyle(e).position === "fixed" ? sectionDe(e) : e, r = c.getBoundingClientRect();
  if (r.bottom < 40 || r.top > win.innerHeight - 40) amene(c, r.height > win.innerHeight ? "start" : "center");
}
const ligneDe = ev => { const lg = ev.target.closest ? ev.target.closest(".lg") : null, e = lg ? lignes[+lg.dataset.i] : null; return e && e.isConnected ? { lg, e } : null; };
volet.addEventListener("click", ev => {
  if (ev.target.hasAttribute("data-replie-tout")) { replieTout(); return; }
  if (ev.target.hasAttribute("data-repli")) {
    regleOption("repli", OPT.repli ? 0 : 1); peintCalques();
    dit(OPT.repli ? "Repli automatique : la liste suit la sélection et referme ce qu'elle avait ouvert" : "Repli automatique arrêté : tout ce qui s'ouvre reste ouvert", 3200); return;
  }
  const x = ligneDe(ev); if (!x || ev.target.tagName === "INPUT") return;
  if (ev.target.hasAttribute("data-plie")) {      // la flèche : ouvrir ou fermer soi-même, et cela reste ; avec ⌥, toutes les zones qu'il y a dedans aussi
    const o = x.lg.dataset.o !== "1", pose = e => { plis.set(e, o); if (!o) autos.delete(e); };
    pose(x.e);
    if (ev.altKey) { const tout = e => enfants(e).forEach(k => { if (enfants(k).length) { pose(k); tout(k); } }); tout(x.e); }
    peintCalques(); return;
  }
  const s = selecteur(x.e);
  if (ev.target.hasAttribute("data-oeil")) { const g = geoDe(s, true); if (g.hide) remontre(s); else if (tientTout(trouve(s))) { choisit(trouve(s)); gardeTout(); return; } else g.hide = true; rendu(); valide(); peint(); return; }
  if (ev.target.hasAttribute("data-ver")) { const it = itemDe(s, true); if (it.ver) delete it.ver; else it.ver = 1; valide(); peint(); return; }
  if (mode !== "edit") return;
  const plus = ev.shiftKey || ev.metaKey || ev.ctrlKey;
  deListe = true;
  try { if (plus || sels.length !== 1 || sel !== s) choisit(x.e, plus, true); }      // déjà choisi : on ne redessine pas la liste (le double-clic doit retrouver sa ligne)
  finally { deListe = false; }
  montre(x.e);
});
volet.addEventListener("dblclick", ev => {       // double-clic sur le nom : renommer le calque
  const x = ligneDe(ev), lb = x && x.lg.querySelector(".lb"); if (!lb || x.e === doc.body || ev.target.hasAttribute("data-plie")) return;
  const s = selecteur(x.e), champ = document.createElement("input");
  champ.value = (P.el[s] || {}).alias || ""; champ.placeholder = lb.textContent; lb.replaceWith(champ); champ.focus();
  const fin = garde => { if (garde) { const it = itemDe(s, true), v = champ.value.trim(); if (v) it.alias = v; else delete it.alias; valide(); } peint(); };
  champ.onblur = () => fin(true);
  champ.onkeydown = e => { e.stopPropagation(); if (e.key === "Enter") champ.blur(); if (e.key === "Escape") { champ.onblur = null; fin(false); } };
});
volet.addEventListener("mouseover", ev => { const x = ligneDe(ev); survol = x && mode === "edit" && x.e !== doc.body ? x.e : null; });
volet.addEventListener("mouseleave", () => { survol = null; });
volet.addEventListener("contextmenu", ev => {
  const x = ligneDe(ev); if (!x || mode !== "edit") return;
  ev.preventDefault();
  deListe = true;
  try { if (!sels.includes(selecteur(x.e))) choisit(x.e, false, true); } finally { deListe = false; }
  menuObjet(ev.clientX, ev.clientY, []);
});
/* Glisser un calque : changer l'ordre des sections ou des objets voisins, mettre un ajout devant ou derrière un autre,
   ou l'accrocher à une autre section. */
volet.addEventListener("dragstart", ev => { const x = ligneDe(ev); if (!x || x.e === doc.body || mode !== "edit") { ev.preventDefault(); return; } porte = x.e; ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", "calque"); } catch (e) {} });
volet.addEventListener("dragover", ev => {
  const x = ligneDe(ev); if (!porte || !x || x.e === porte || x.e === doc.body) return;
  ev.preventDefault();
  const r = x.lg.getBoundingClientRect(), avant = ev.clientY < r.top + r.height / 2;
  otDepots(); x.lg.classList.add(dansCalque(porte, x.e, ev, r) ? "depot-dedans" : avant ? "depot-haut" : "depot-bas");
});
const otDepots = () => volet.querySelectorAll(".depot-haut,.depot-bas,.depot-dedans").forEach(l => l.classList.remove("depot-haut", "depot-bas", "depot-dedans"));
/* Lâché au milieu de la ligne d'une boîte : il entre dedans (sur ses bords : devant ou derrière elle, comme pour tout objet). */
const dansCalque = (e, vers, ev, r) => { const a = ajoutDe(selecteur(e)), B = selecteur(vers); return !!a && a.type !== "separateur" && estBoite(B) && !vers.contains(e) && !e.contains(vers) && Math.abs(ev.clientY - r.top - r.height / 2) < r.height / 4; };
volet.addEventListener("dragend", () => { porte = null; otDepots(); });
volet.addEventListener("drop", ev => {
  const x = ligneDe(ev), e = porte; porte = null;
  if (!e || !x || x.e === e) return;
  ev.preventDefault();
  const r = x.lg.getBoundingClientRect();
  deListe = true;
  try { if (dansCalque(e, x.e, ev, r)) dansBoiteCalque(e, selecteur(x.e)); else deplaceCalque(e, x.e, ev.clientY < r.top + r.height / 2); } finally { deListe = false; }
});
function dansBoiteCalque(e, B) {      // un calque lâché sur une boîte
  const s = selecteur(e), n = trouve(B); if (!changeBoite([s], B)) return;
  plis.set(n, true); valide(); choisit(trouve(s), false, true); montre(trouve(s)); dit(`Dans la boîte « ${nomBoite(B)} »`);
}
function deplaceCalque(e, vers, avant) {         // « avant » : au-dessus de « vers » dans la liste
  const s = selecteur(e), a = ajoutDe(s);
  if (fenDe(s)) { dit("Une fenêtre surgissante ne se range pas parmi les sections : elle s'ouvre par-dessus la page."); return; }
  if (a) {
    const C = vers.tagName === "MEP-A" ? boiteDe(selecteur(vers)) : null, change = C !== boiteDe(s);      // à côté d'un objet d'une boîte : dans cette boîte ; ailleurs : hors de la sienne (boites.js)
    if (change && !changeBoite([s], C)) { dit("Une boîte ne va pas dans elle-même"); return; }
    if (vers.tagName === "MEP-A") {               // devant ou derrière un autre ajout (la liste va du dessus vers le fond)
      posePile(e, vers, avant);
    }
    if (C) { rendu(); if (accroche(s)) rendu(); valide(); choisit(trouve(s), false, true); montre(trouve(s)); return; }
    const zone = sectionDe(vers.tagName === "MEP-A" ? trouve(geoDe(selecteur(vers)).ancre || ajoutDe(selecteur(vers)).dans) || doc.body : vers);
    const g = geoDe(s, true), vieux = trouve(g.ancre || a.dans);
    if (zone && zone !== doc.body && vieux && zone !== sectionDe(vieux)) {     // il change de section : il s'y pose, à la même hauteur dans la zone
      versSection(s, zone); delete g.accy;      // compté depuis le haut de sa nouvelle section
      g.y = Math.round(Math.max(0, Math.min(g.y || 0, zone.getBoundingClientRect().height / zoomDe(e) - e.offsetHeight)));
    }
    rendu(); if (accroche(s)) rendu(); valide(); choisit(trouve(s), false, true); montre(trouve(s)); return;
  }
  if (vers.tagName !== "MEP-A" && vers.parentElement === e.parentElement) {    // voisins : on change leur ordre dans la page
    reordonne(e, vers, avant); choisit(e, false, true); montre(e); return;
  }
  dit("Un objet du site reste dans sa zone. Pour le sortir : le glisser sur la page, ou le dupliquer (il devient un objet libre).");
}

/* ---------- le catalogue « Ajouter » ---------- */
/* Chaque famille (Texte, Images, Formes…) se déplie d'un clic sur son titre ; celles qu'on a ouvertes le restent (OPT.familles). */
const familleOuverte = t => !!(OPT.familles || {})[t];
voletAjouter.addEventListener("click", ev => {
  const t = ev.target.closest ? ev.target.closest("h2") : null, s = t && t.parentElement;
  if (!s || !s.dataset.fam) return;
  const o = Object.assign({}, OPT.familles);
  if (s.classList.toggle("plie")) delete o[s.dataset.fam]; else o[s.dataset.fam] = 1;
  regleOption("familles", o);
});
function peintAjouter() {
  const mini = { titre: '<b style="font:700 19px Georgia,serif">Titre</b>', soustitre: '<b style="font:600 14px Georgia,serif">Sous-titre</b>', texte: '<span style="font-size:10.5px;line-height:1.25;text-align:left">Un paragraphe de texte courant.</span>',
    bouton: '<i class="pb" style="background:#9781ff;color:#0b0a10;rotate:-3deg">Bouton</i>', boutonContour: '<i class="pb" style="border:1.5px solid #fff">Bouton</i>', boutonRond: '<i class="pb" style="background:#fff;color:#0b0a10;border-radius:20px">Bouton</i>', boutonTexte: '<i class="pb" style="color:#9781ff;text-decoration:underline">Lien →</i>',
    image: '<i class="pi" style="rotate:3deg;clip-path:polygon(0 8%,100% 0,100% 100%,0 90%)"></i>', imageDroite: '<i class="pi"></i>', imageRonde: '<i class="pi" style="border-radius:50%;width:34px"></i>',
    forme: '<i class="pf" style="width:70px;height:16px;rotate:-5deg;clip-path:polygon(0 20%,18% 0,40% 25%,62% 5%,82% 22%,100% 8%,100% 86%,80% 100%,55% 80%,30% 100%,10% 82%,0 96%)"></i>', rectangle: '<i class="pf" style="width:52px;height:34px"></i>', cadre: '<i class="pf" style="width:52px;height:34px;background:none;border:2px solid #9781ff"></i>' };
  const trait = (d, plus) => `<svg viewBox="0 0 100 40" width="70" height="28"><path d="${d}" fill="none" stroke="#9781ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${plus || ""}/></svg>`;
  Object.assign(mini, { ligne: trait("M4 24L22 8L40 30L60 12L78 28L96 16"), ligneCourbe: trait("M4 24C20 0 34 40 50 20S82 4 96 22"), ligneDroite: trait("M4 20L96 20"), lignePoints: trait("M4 20L96 20", 'stroke-dasharray="0.01 10"'), ligneTirets: trait("M4 20L96 20", 'stroke-dasharray="11 10"'), ligneVerticale: trait("M50 3L50 37") });
  mini.section = '<i class="pf" style="width:74px;height:30px;background:none;border:1.5px dashed #9781ff;border-radius:3px"></i>';
  Object.assign(mini, MINIS_BOITES);   // les boîtes conteneurs (boites.js)
  Object.keys(SEPARATEURS).forEach(k => { mini["sep:" + k] = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" width="74" height="30" style="border-bottom:1.5px solid #9781ff">${traceSeparateur({ forme: k, bord: "b", couleur: "#9781ff" })}</svg>`; });      // les séparateurs : leur forme, posée sur un bord
  const groupes = [
    ["Sections", [["section", "Section vide"]].concat(Object.keys(SECTIONS_FAITES).map(k => ["sec:" + k, SECTIONS_FAITES[k].nom, SECTIONS_FAITES[k].mots]))],
    ["Séparateurs", Object.keys(SEPARATEURS).map(k => ["sep:" + k, SEPARATEURS[k][0], "separation diviseur bord frontiere bas haut de section biais"])],
    ["Fenêtres surgissantes", [["fen", "Fenêtre vide", "popup lightbox pop-up"]].concat(Object.keys(FENS_FAITES).map(k => ["fen:" + k, FENS_FAITES[k].nom, FENS_FAITES[k].mots]))],
    ["Texte", [["titre", "Titre"], ["soustitre", "Sous-titre"], ["texte", "Paragraphe"]]],
    ["Boutons et liens", [["bouton", "Plein"], ["boutonContour", "Contour"], ["boutonRond", "Arrondi"], ["boutonTexte", "Lien"]]],
    ["Images", [["image", "Penchée"], ["imageDroite", "Droite"], ["imageRonde", "Ronde"]]],
    ["Lignes", [["ligne", "Tordue"], ["ligneCourbe", "Courbe"], ["ligneDroite", "Droite"], ["lignePoints", "Pointillés"], ["ligneTirets", "Tirets"], ["ligneVerticale", "Verticale"]]],
    ["Boîtes", CATALOGUE_BOITES],
    ["Bandes et cadres", [["forme", "Bande tordue"], ["rectangle", "Rectangle"], ["cadre", "Cadre vide"]]],
    ["Formes", [["formes", "Toutes les formes", "banque formes mes formes dessiner"]].concat(Object.keys(FORMES).map(k => ["forme:" + k, FORMES[k][0]]))],
  ];
  const tout = [familleMesModeles()].concat(groupes.slice(0, 6), CATALOGUE_ELEMENTS.slice(0, -1), groupes.slice(6)).map(([t, xs]) => [t, xs.slice()]), symb = CATALOGUE_ELEMENTS.slice(-1);      // « Mes modèles » en tête, les éléments tout faits entre les images et les lignes, les symboles à la fin
  FAMILLES_MODELES.forEach(([t, ids]) => { const f = tout.find(x => x[0] === t) || (tout.push([t, []]), tout[tout.length - 1]); f[1].push(...ids.map(caseModele)); });      // les modèles (modeles.js) : dans leur famille, ou dans une famille à eux
  tout.push(...symb);
  const dessin = k => mini[k] || MINIS_ELEMENTS[k] || MINIS_SECTIONS[k] || MINIS_FENS[k] || (/^(mod|moi):/.test(k) ? dessinModele(k) : /^symbole:/.test(k) ? `<b class="pg">${esc(k.slice(8))}\uFE0E</b>` : `<i class="pf" style="clip-path:${FORMES[k.slice(6)][1]}"></i>`);
  voletAjouter.innerHTML = `<input type="search" id="cherche" placeholder="Chercher un élément…" aria-label="Chercher un élément à ajouter"><div class="entrees"><button data-xp="tous" title="Les images, vidéos, sons et documents du site, et ceux de cet ordinateur">Mes fichiers…</button><button data-xp="banques" title="Chercher des images, des vidéos et des sons libres de droits, dans toutes les banques à la fois">Images libres…</button><button data-symboles title="Chercher un symbole vectoriel parmi 48 000 rangés dans l'appli, ou dans les banques en ligne">Symboles…</button><button data-formes title="Chercher une forme parmi ${Object.keys(FormesBanque.CLES).length}, la régler, ou retrouver les tiennes">Formes…</button></div><div class="entrees ailleurs" hidden><button data-ailleurs="formes"></button><button data-ailleurs="symboles"></button></div>`
    + tout.map(([t, xs]) => (t === "Texte" ? "<section data-textes-theme hidden></section>" : "") + `<section data-fam="${esc(t)}"${familleOuverte(t) ? "" : ' class="plie"'}><h2 title="Déplier ou replier cette famille">${t}</h2><div class="cat${t === "Symboles" ? " serre" : ""}">${xs.map(([k, l, mots]) => `<button data-n="${k}" data-mots="${esc((t + " " + l + " " + k + " " + (mots || "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase())}" title="Ajouter : ${esc(l)}">${dessin(k)}${t === "Symboles" ? "" : `<span>${esc(l)}</span>`}</button>`).join("")}</div></section>`).join("")
    + `<p class="petit">Un clic sur un titre déplie sa famille. L'objet arrive au milieu de l'écran, dans la section visible. Il se déplace, se tourne et se règle ensuite dans le volet de droite. Une section arrive sous celle qu'on regarde ; un en-tête ou un pied de page, en haut ou en bas de toutes les pages. Un séparateur se colle au bas de la section visible (au haut, si le bas en a déjà un). Une boîte tient ce qu'on y glisse : tout bouge avec elle ; tant qu'elle est choisie, ce qu'on ajoute y arrive. Une fenêtre surgissante s'ouvre par-dessus la page : tant qu'elle est ouverte, ce qu'on ajoute y arrive.</p>`;
  voletAjouter.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { if (!doc) return; if (mode !== "edit") { dit("Repasser sur « Éditer » pour ajouter un objet"); return; } NOUVEAUX[b.dataset.n](); });
  voletAjouter.querySelector("[data-symboles]").onclick = () => symbolesOuvre();      // la fenêtre des symboles vectoriels (symboles.js)
  voletAjouter.querySelector("[data-formes]").onclick = () => Formes.ouvre({ pour: "page" });      // la banque de formes (formes.js)
  voletAjouter.querySelectorAll("[data-xp]").forEach(b => b.onclick = () => xpOuvre({ lieu: b.dataset.xp }));      // l'explorateur de fichiers et les banques d'images (explorateur.js)
  $("#cherche").oninput = ev => {      // ne garde que les éléments dont le nom contient ce qu'on tape
    const q = ev.target.value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    voletAjouter.classList.toggle("cherche", !!q);      // pendant qu'on cherche, tout ce qui correspond se voit, famille repliée ou non
    voletAjouter.querySelectorAll("section").forEach(s => { let vu = 0; s.querySelectorAll("[data-n]").forEach(b => { const oui = !q || b.dataset.mots.includes(q); b.hidden = !oui; if (oui) vu++; }); s.hidden = !vu; });
    const l = voletAjouter.querySelector(".ailleurs"), mot = ev.target.value.trim(), n = q ? FormesBanque.cherche(q).length : 0, [f, y] = l.children;      // ce qu'on cherche est peut-être dans la banque de formes, ou parmi les symboles
    l.hidden = !q; f.hidden = !n; f.textContent = `${n} forme${n > 1 ? "s" : ""} « ${mot} »…`; y.textContent = `Symboles « ${mot} »…`; [f, y].forEach(b => { b.title = b.textContent; });
    f.onclick = () => Formes.ouvre({ pour: "page", q: mot }); y.onclick = () => symbolesOuvre().then(i => i && i.cherche(mot));
  };
  finitMesModeles(voletAjouter);       // le bouton qui garde la sélection, et de quoi renommer ou retirer ses modèles (modeles.js)
  peintTextesTheme();                  // les textes du thème du site (theme.js) : repeints quand le thème ou la page change
}
