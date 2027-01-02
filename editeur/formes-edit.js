/* Origami Atelier : la fenêtre « Dessiner une forme » (FormesEdit.ouvre). On y dessine et on y modifie une forme en grand : ses points, ses courbes,
   ses arrondis, ses trous et ses îlots. Trois façons d'y travailler :
     objet   la forme de l'objet choisi dans la page : la page suit chaque geste, et « Annuler » est celui de la page ;
     piece   une pièce d'un dessin du site (l'œil, une étoile), pareil ; elle peut être faite de traits qui ne se referment pas (T.o : le rang
             de ces morceaux-là) ; ce qu'on sait d'elle est dans PC (Dessins.trace) ;
     libre   une forme à part, avec son propre « Annuler » : à garder dans « Mes formes », à poser sur la page ou à donner à un objet.
   T est la forme en main, au même format que g.tr (moteur.js) : des points de 0 à 100 dans un cadre de T.l sur T.h pixels. Une forme libre encore
   vide a T.p vide. ch : les points choisis, comptés tous morceaux à la suite (ouPoint).
   Réunir, creuser, lisser, simplifier : formes-geo.js. Les gestes sur un point : decouper.js. */
"use strict";
const FormesEdit = (() => {
  const G = FormesGeo, borne = G.borne, GARDE = "mep-formes-edit", BROUILLON = "mep-formes-dessin", NS = 'xmlns="http://www.w3.org/2000/svg"';
  const vide = (l, h) => ({ p: [], l: l || 400, h: h || 400 });
  const TRAIT = d => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
  const OUTILS_F = [                   // [clé, nom, lettre, ce qu'il fait, dessin]
    ["choix", "Points", "V", "Tirer un point, une tige, un morceau. Appuyer sur le contour : un point y naît et suit la souris (⌥ : le côté droit se déplace en entier). Double-clic : retirer un point. Maj : en choisir plusieurs.", '<path d="M5 2.5 15.5 11l-5 .6 2.8 5.2-2 1-2.7-5.3L5 16z"/>'],
    ["plume", "Plume", "P", "Un clic pose un angle, un glissé pose une courbe. Revenir sur le premier point ferme la forme (ou Entrée). ⌫ : reprendre le dernier point.", '<path d="M10 2.5 14.5 11 12 15H8l-2.5-4zM10 2.5V10M8 17.5h4"/><circle cx="10" cy="11" r="1.2"/>'],
    ["crayon", "Crayon", "B", "Dessiner un contour à main levée : il se ferme quand on lâche.", '<path d="M3.5 16.5 4.5 12.5 13.5 3.5l3 3-9 9zM12 5l3 3"/>'],
    ["rect", "Rectangle", "R", "Glisser. Maj : un carré. ⌥ : à partir du milieu.", '<path d="M3 5h14v10H3z"/>'],
    ["ovale", "Ovale", "O", "Glisser. Maj : un rond. ⌥ : à partir du milieu.", '<ellipse cx="10" cy="10" rx="7.5" ry="5.5"/>'],
    ["poly", "Polygone, étoile", "G", "Glisser. Maj : des côtés égaux. ⌥ : à partir du milieu.", '<path d="M10 2.5l2.200 4.9 5.3.6-4 3.6 1.1 5.3L10 14.2l-4.6 2.7 1.1-5.3-4-3.6 5.3-.6z"/>'],
    ["main", "Main", "H", "Promener le dessin (ou tenir la barre d'espace). Pincer, ou molette avec ⌘ : zoomer.", '<path d="M6 10V5.2a1.2 1.2 0 0 1 2.4 0V9 3.7a1.2 1.2 0 0 1 2.4 0V9 4.6a1.2 1.2 0 0 1 2.4 0V10 6.6a1.2 1.2 0 0 1 2.3 0V12c0 3.3-2 5.5-5 5.5-2.4 0-3.7-1-4.8-3l-2-3.6c-.6-1.2 1-2.1 1.9-1z"/>'],
  ];
  const AJOUTS_F = ["rectangle", "arrondi", "cercle", "triangle", "etoile", "coeur", "goutte", "croissant", "hexagone", "fleche", "bulle", "nuage", "eclair", "bancal", "tache", "roue12", "dechire", "oeuf"];      // les formes toutes faites du volet ; les autres sont dans la banque
  const gouts = (() => { const d = { grille: 0, aimant: true, image: true, mode: "plus", n: 5, etoile: true, creux: 45, bord: 12 }; try { const g = JSON.parse(localStorage.getItem(GARDE) || "{}"); Object.keys(d).forEach(k => { if (typeof g[k] === typeof d[k]) d[k] = g[k]; }); } catch (e) {} return d; })();
  const noteGouts = () => { try { localStorage.setItem(GARDE, JSON.stringify(gouts)); } catch (e) {} };
  let ici = null, presse = null;       // ici : la fenêtre ouverte ; presse : des morceaux copiés, en pixels

  async function ouvre(o) {            // o : { objet : true } la forme de l'objet choisi ; { piece : true } la pièce choisie du dessin choisi ; { tr, nom, id } une forme à reprendre (id : dans « Mes formes ») ; { neuve : true } une page blanche ; { libre : true } le dessin libre, là où on l'avait laissé
    o = o || {};
    const R = await window.ATELIER_FENETRE("formes-edit", "Dessiner une forme", 1120, 760); if (!R) return null;
    if (!ici || ici.R !== R) ici = fenetre(R);
    ici.vise(o); return ici;
  }

  function fenetre(R) {
    const Dd = R.ownerDocument, Fn = Dd.defaultView || window; let fini = false;
    R.innerHTML = `<div class="sy fe"><header class="fe-haut"></header><nav class="fe-outils" aria-label="Outils">${OUTILS_F.map(o => `<button data-outil="${o[0]}" title="${esc(`${o[1]} (${o[2]}) : ${o[3]}`)}" aria-label="${esc(o[1])}">${TRAIT(o[4])}</button>`).join("")}</nav>`
      + `<div class="fe-scene" tabindex="0" aria-label="Le dessin"><div class="fe-image" hidden></div><svg ${NS}><defs><pattern id="fe-grille" patternUnits="userSpaceOnUse"><path fill="none"/></pattern></defs><g class="fe-tout"></g><g class="fe-dessus"></g></svg><p class="fe-non" hidden></p><span class="fe-mesure"></span></div>`
      + `<aside class="sy-fiche fe-fiche"></aside><footer class="sy-pied fe-pied"><span class="fe-mot"></span></footer><input type="file" data-pour="svg" accept=".svg,image/svg+xml" hidden><input type="file" data-pour="calque" accept="image/*" hidden></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), haut = q(".fe-haut"), scn = q(".fe-scene"), S = scn.querySelector("svg"), I = q(".fe-image"), tout = q(".fe-tout"), dessus = q(".fe-dessus"), F = q(".fe-fiche"), motP = q(".fe-mot"), mesure = q(".fe-mesure");
    let pour = "libre", T = vide(), ch = [], outilF = "choix", espace = false, non = "";
    let nom = "Ma forme", idM = "";    // la forme libre : son nom, et celle de « Mes formes » qu'elle reprend
    let vue = { z: 1, x: 0, y: 0, auto: true }, suis_ = null, plume = null, neuf = null, cadreSel = null, guides_ = [], survole = null, clic = { t: 0 }, calque_ = null, sig = "", objet_ = "";
    let U = { pile: [], avenir: [], d: "" }, PC = null, neuveP = "", bordP = 0;      // neuveP : la pièce que l'on ajoute au dessin, « plein » (une surface) ou « trait »

    /* ---------- d'un point de la forme à l'écran, et retour ---------- */
    const E = p => [vue.x + p[0] / 100 * T.l * vue.z, vue.y + p[1] / 100 * T.h * vue.z], V = { vers: E };
    const depuis = (x, y) => [(x - vue.x) / vue.z / T.l * 100, (y - vue.y) / vue.z / T.h * 100];
    const px = p => [p[0] / 100 * T.l, p[1] / 100 * T.h], pc = p => [centieme(p[0] / T.l * 100), centieme(p[1] / T.h * 100)];
    const souris = ev => { const r = scn.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const mDe = tr => (tr.p || []).length ? morceauxForme(tr).map((P, m) => G.marque(P, !!tr.o && tr.o.includes(m))) : [], mcx = () => mDe(T), copieM = M => M.map(P => G.marque(copie(P), P.ouvert)), enPx = M => G.changeTout(M, (x, y) => [x / 100 * T.l, y / 100 * T.h]), enPc = M => M.map(P => G.change(P, (x, y) => pc([x, y])));
    const poseM = (tr, M) => { tr.p = M[0] || []; if (M.length > 1) tr.m = M.slice(1); else delete tr.m; const o = M.map((P, m) => P.ouvert ? m : -1).filter(m => m >= 0); if (o.length) tr.o = o; else delete tr.o; return tr; };
    const fermes = l => l.filter(m => !mcx()[m].ouvert), auTrait = () => pour === "piece" && !!PC && PC.trait, tient = () => mcx().some(G.tient);
    const deTrop = (tr, c) => { if (c.coin || !tr.o || !tr.o.includes(c.m)) return false; const o = ouPoint(tr, c.i); return o.j === o.n - 1; };      // le côté qui refermerait un trait ouvert : on ne le voit pas, on ne le prend pas
    const bouts = tr => { mDe(tr).forEach(P => { if (P.ouvert) [0, P.length - 1].forEach(j => { const p = P[j]; if (!estCourbe(p) && (p[2] > 0 || tr.r > 0)) P[j] = [p[0], p[1], 0]; }); }); return tr; };      // les deux bouts d'un trait n'ont pas d'angle à arrondir
    const nbPoints = () => tousPoints(T).length;
    const debuts = () => { let d = 0; return mcx().map(P => { const r = d; d += P.length; return r; }); };
    const rangsDe = l => { const D = debuts(), M = mcx(); return [].concat(...l.map(m => M[m].map((p, j) => D[m] + j))); };      // les points de ces morceaux
    const entiers = () => { const D = debuts(), C = new Set(ch); return mcx().map((P, m) => m).filter(m => mcx()[m].every((p, j) => C.has(D[m] + j))); };      // les morceaux dont tous les points sont choisis
    const parle = t => { motP.textContent = motP.title = t; motP.classList.add("vif"); clearTimeout(parle.t); parle.t = setTimeout(() => { if (!fini) aide(); }, 4500); };
    const aide = () => { motP.classList.remove("vif"); motP.textContent = motP.title = plume ? (auTrait() ? "Revenir sur le premier point ferme le contour ; Entrée, ou un double-clic : finir là, sans le fermer. ⌫ : reprendre le dernier point. Échap : abandonner." : "Revenir sur le premier point ferme la forme (ou Entrée). ⌫ : reprendre le dernier point. Échap : abandonner.") : (pour === "piece" && !non && PC && PC.N > 1 && outilF === "choix" ? "Double-clic sur une autre pièce : la reprendre à son tour. " : "") + OUTILS_F.find(o => o[0] === outilF)[3]; };

    /* ---------- la vue ---------- */
    function etendue() {               // ce qu'il faut voir : le cadre, et ce qui en dépasse
      const b = T.p.length ? G.boite(enPx(mcx())) : { x: 0, y: 0, l: T.l, h: T.h }, x = Math.min(0, b.x), y = Math.min(0, b.y); return { x, y, l: Math.max(T.l, b.x + b.l) - x, h: Math.max(T.h, b.y + b.h) - y };
    }
    function ajusteVue() {
      const w = scn.clientWidth, h = scn.clientHeight, b = etendue(); if (!w || !h) return;
      vue.z = borne(Math.min((w - 88) / b.l, (h - 88) / b.h), 0.02, 60); vue.x = (w - b.l * vue.z) / 2 - b.x * vue.z; vue.y = (h - b.h * vue.z) / 2 - b.y * vue.z; vue.auto = true;
    }
    function zoome_(k, x, y) { const z = borne(vue.z * k, 0.02, 200); if (x == null) { x = scn.clientWidth / 2; y = scn.clientHeight / 2; } vue.x = x - (x - vue.x) / vue.z * z; vue.y = y - (y - vue.y) / vue.z * z; vue.z = z; vue.auto = false; dessine(); }

    /* ---------- dessiner ---------- */
    const f = p => { const e = E(p); return e[0].toFixed(1) + " " + e[1].toFixed(1); };
    const enLignes = (l, ou) => l.map(c => "M" + c.map(ou || f).join("L") + (c.ouvert ? "" : "Z")).join("");
    const enCourbes = (tr, l, ou) => { const u = ou || f; return l.map(P => { const k = G.tient(P) ? G.cotesDe(tr, P) : []; return k.length ? `M${u(k[0].k[0])}${k.map(c => c.droit ? `L${u(c.k[3])}` : `C${u(c.k[1])} ${u(c.k[2])} ${u(c.k[3])}`).join("")}${P.ouvert ? "" : "Z"}` : ""; }).join(""); };
    const trembles = tr => mDe(tr).map((P, m) => { if (!G.tient(P)) return []; const c = contourForme(tr, m); return P.ouvert ? G.marque(c.slice(0, c.length - borne(Math.round(tr.trn || 5), 1, 40) + 1), true) : c; }).filter(c => c.length > 1);      // comme contoursForme, sans le côté qui refermerait un trait
    const enTrace = (tr, ou) => tr.trm > 0 && (tr.p || []).length ? enLignes(trembles(tr), ou) : enCourbes(tr, mDe(tr), ou), contour = () => enTrace(T);
    function cadreT() {                // le cadre des points choisis, avec ses poignées : { x, y, l, h } en pixels de la forme
      if (outilF !== "choix" || !ch.length || non) return null;
      const e = entiers(), M = mcx(); if (!e.length && ch.length < 3) return null;
      if (e.length && rangsDe(e).length === ch.length) return G.boite(enPx(e.map(m => M[m])));
      const l = ch.map(i => lePoint(T, i)).filter(Boolean).map(px); const x = Math.min(...l.map(a => a[0])), y = Math.min(...l.map(a => a[1])); return { x, y, l: Math.max(...l.map(a => a[0])) - x, h: Math.max(...l.map(a => a[1])) - y };
    }
    const BORD = 11, POIGNEES = { nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5] };
    function placesT(b) {              // où sont ses poignées, à l'écran
      const x0 = vue.x + b.x * vue.z - BORD, y0 = vue.y + b.y * vue.z - BORD, w = b.l * vue.z + 2 * BORD, h = b.h * vue.z + 2 * BORD, r = {};
      Object.entries(POIGNEES).forEach(([k, a]) => { if ((a[0] === .5 && w < 46) || (a[1] === .5 && h < 46)) return; r[k] = [x0 + a[0] * w, y0 + a[1] * h]; }); r.rot = [x0 + w / 2, y0 - 22]; return { x0, y0, w, h, r };
    }
    let du = 0; const dessine = () => { if (!du && !fini) du = Fn.requestAnimationFrame(() => { du = 0; if (!fini) peintTout(); }); };
    function peintTout() {
      const w = scn.clientWidth, h = scn.clientHeight; if (!w) return;
      let s = ""; const [x0, y0] = E([0, 0]), L = T.l * vue.z, H = T.h * vue.z;
      peintImage(); const image = !I.hidden && I.classList.contains("plein");
      let g = gouts.grille; if (g) { while (g * vue.z < 6) g *= 5; const p = q("#fe-grille"), z = g * vue.z; p.setAttribute("width", z); p.setAttribute("height", z); p.setAttribute("x", x0); p.setAttribute("y", y0); p.firstElementChild.setAttribute("d", `M${z} 0H0V${z}`); }
      s += `<rect class="cadre" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${L.toFixed(1)}" height="${H.toFixed(1)}"/>` + (g ? `<rect class="grille" x="${x0}" y="${y0}" width="${L}" height="${H}" fill="url(#fe-grille)"/>` : "");
      if (!non) {
        const d = contour(), e = new Set(entiers()), M = mcx();
        s += `<path class="corps${image ? " vu" : ""}" fill-rule="evenodd" d="${d}"/><path class="ombre" d="${d}"/><path class="trait" d="${d}"/>`;
        if (e.size && e.size < M.length) s += `<path class="pris" d="${enCourbes(T, M.filter((P, m) => e.has(m)))}"/>`;
        if (outilF === "choix") {
          const C = new Set(ch), serre = nbPoints() > 260;
          if (ch.length <= 16) ch.forEach(i => { const p = lePoint(T, i); if (p && estCourbe(p)) s += `<path class="fe-tl" d="M${f([p[3], p[4]])}L${f(p)}L${f([p[5], p[6]])}"/>`; });
          const b = cadreT(); if (b) { const P = placesT(b); s += `<rect class="cadre-t" x="${P.x0.toFixed(1)}" y="${P.y0.toFixed(1)}" width="${P.w.toFixed(1)}" height="${P.h.toFixed(1)}"/><path class="cadre-t" d="M${P.r.rot[0].toFixed(1)} ${P.y0.toFixed(1)}V${(P.r.rot[1] + 6).toFixed(1)}"/>` + Object.entries(P.r).map(([k, a]) => k === "rot" ? `<circle class="fe-po" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="6"/>` : `<rect class="fe-po" x="${(a[0] - 4.5).toFixed(1)}" y="${(a[1] - 4.5).toFixed(1)}" width="9" height="9" rx="1.5"/>`).join(""); }
          tousPoints(T).forEach((p, i) => { const e = E(p), t = typePoint(T, i), r = serre ? 2.6 : 4.6, c = `fe-pt${C.has(i) ? " choisi" : ""}`; if (e[0] < -9 || e[1] < -9 || e[0] > w + 9 || e[1] > h + 9) return;
            s += t === "c" ? `<circle class="${c}" cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="${r}"/>` : `<rect class="${c}" x="${(e[0] - r).toFixed(1)}" y="${(e[1] - r).toFixed(1)}" width="${2 * r}" height="${2 * r}" rx="${t === "r" ? r * .6 : 0}"/>`; });
          if (ch.length <= 16) ch.forEach(i => { const p = lePoint(T, i); if (p && estCourbe(p)) [3, 5].forEach(k => { const e = E([p[k], p[k + 1]]); s += `<circle class="fe-ti" cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="4"/>`; }); });
        }
      }
      tout.innerHTML = s; peintDessus();
      const p = haut.querySelector(".fe-pc"); if (p) p.textContent = Math.round(vue.z * 100) + " %";
    }
    function peintDessus() {           // ce qui change sans que la forme change : le point à venir, les guides, le tracé en cours
      const w = scn.clientWidth, h = scn.clientHeight; let s = guides_.map(g => g.x != null ? `<path class="fe-gu" d="M${E([g.x, 0])[0].toFixed(1)} 0V${h}"/>` : `<path class="fe-gu" d="M0 ${E([0, g.y])[1].toFixed(1)}H${w}"/>`).join("");
      if (cadreSel) s += `<rect class="choix-r" x="${Math.min(cadreSel[0], cadreSel[2])}" y="${Math.min(cadreSel[1], cadreSel[3])}" width="${Math.abs(cadreSel[2] - cadreSel[0])}" height="${Math.abs(cadreSel[3] - cadreSel[1])}"/>`;
      if (neuf) s += `<path class="neuf ${creuse_() ? "creuse" : ""}" d="${neuf.libre ? "M" + neuf.libre.map(a => a[0].toFixed(1) + " " + a[1].toFixed(1)).join("L") : enCourbes({ l: T.l, h: T.h }, [neuf.P])}"/>`;
      if (plume) {
        const P = plume.P, z = P[P.length - 1], suite = P.length > 1 ? "M" + f(P[0]) + P.slice(1).map((b, i) => { const a = P[i]; return `C${f(estCourbe(a) ? [a[5], a[6]] : a)} ${f(estCourbe(b) ? [b[3], b[4]] : b)} ${f(b)}`; }).join("") : "";
        s += `<path class="neuf" d="${suite}"/>` + (plume.q && !suis_ ? `<path class="neuf fil" d="M${f(z)}C${f(estCourbe(z) ? [z[5], z[6]] : z)} ${f(plume.q)} ${f(plume.q)}"/>` : "");
        if (estCourbe(z)) s += `<path class="fe-tl" d="M${f([z[3], z[4]])}L${f(z)}L${f([z[5], z[6]])}"/>`;
        P.forEach((p, i) => { const e = E(p); s += `<rect class="fe-pt${i ? "" : " choisi"}" x="${e[0] - 4.5}" y="${e[1] - 4.5}" width="9" height="9" rx="${estCourbe(p) ? 4.5 : 0}"/>`; });
        if (plume.ferme) { const e = E(P[0]); s += `<circle class="ferme" cx="${e[0]}" cy="${e[1]}" r="10"/>`; }
      }
      if (survole && survole.quoi === "cote" && !survole.c.coin && !suis_) s += `<circle class="fe-fu" cx="${survole.r.x.toFixed(1)}" cy="${survole.r.y.toFixed(1)}" r="5"/>`;
      dessus.innerHTML = s;
    }

    /* ---------- ce qu'on voit dessous : l'image de l'objet, son fond, ou une image à décalquer ---------- */
    let sigI = "";
    let copieD = null;                 // la copie du dessin dont on reprend une pièce : { svg, e : la pièce }
    function peintDessin() {           // la pièce suit chaque geste, le reste du dessin est pâle
      const s = non || !PC || !gouts.image ? "" : "piece" + PC.i; if (s !== sigI) { sigI = s; I.textContent = ""; copieD = s ? Dessins.copieDe(PC) : null; if (copieD) I.appendChild(copieD.svg); }
      I.hidden = !s; I.classList.toggle("plein", !!s); if (!s) return; I.style.cssText = `width:${T.l * vue.z}px;height:${T.h * vue.z}px;transform:translate(${vue.x}px,${vue.y}px)`;
      if (copieD && copieD.e) copieD.e.setAttribute("d", enTrace(T, PC.ecrit));
    }
    function peintImage() {
      if (pour === "piece") { peintDessin(); return; }
      const e = pour === "objet" && !non && gouts.image ? trouve(sel) : null, m = e && mediaDe(e), cs = e && win.getComputedStyle(e), fond = cs && !m && (cs.backgroundImage !== "none" || !/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(cs.backgroundColor));
      const src = m ? (m.tagName === "IMG" ? m.currentSrc || m.src : "video") : "", n = m ? win.getComputedStyle(m) : null, c = e ? (itemDe(sel) || {}).c || {} : {};
      const pose_ = m ? `object-fit:${n.objectFit};object-position:${n.objectPosition};` + (m !== e ? `scale:${n.scale};transform:${n.transform};transform-origin:${n.transformOrigin}` : zoomImage(c) ? `transform:${transfoZoom(c)}` : "") : fond ? ["background-image", "background-color", "background-size", "background-position", "background-repeat", "background-origin", "background-clip"].map(k => `${k}:${cs.getPropertyValue(k)}`).join(";") : "";
      const s = calque_ ? "calque" + calque_.u : m || fond ? JSON.stringify([src, pose_]) : "";
      if (s !== sigI) {
        sigI = s; I.textContent = ""; if (calque_) { const i = Dd.createElement("img"); i.src = calque_.u; i.className = "a-calquer"; I.appendChild(i); }
        else if (s) ["pale", "net"].forEach(k => {
          const b = Dd.createElement("div"); b.className = k; let i;
          if (!m) i = Dd.createElement("div"); else if (m.tagName === "IMG") { i = Dd.createElement("img"); i.alt = ""; i.draggable = false; i.src = src; } else { i = Dd.createElement("canvas"); i.width = Math.min(960, m.videoWidth || 1); i.height = Math.round(i.width * (m.videoHeight || 1) / (m.videoWidth || 1)); try { i.getContext("2d").drawImage(m, 0, 0, i.width, i.height); } catch (x) {} }
          i.style.cssText = pose_; b.appendChild(i); I.appendChild(b);
        });
      }
      I.hidden = !s; I.classList.toggle("plein", !!s && !calque_); if (!s) return;
      I.style.cssText = `width:${T.l}px;height:${T.h}px;transform:translate(${vue.x}px,${vue.y}px) scale(${vue.z})`;
      if (calque_) { I.firstElementChild.style.opacity = calque_.o; return; }
      I.lastElementChild.style.clipPath = T.p.length ? `path(evenodd,"${Formes.chemin(T, T.l, T.h)}")` : "none";
    }

    /* ---------- changer la forme ---------- */
    let ecrit = 0;
    const special = tr => tr.r > 0 || tr.trm > 0 || tousPoints(tr).some(p => typeof p[2] === "number" && p[2] > 0);      // ce que le tracé seul ne dirait pas : un angle arrondi qu'on peut encore changer, un tremblé
    const pageSuit = () => { if (pour === "piece") { Dessins.redessine(PC, enTrace(T, PC.ecrit), special(T) ? copie(T) : null, mcx().length > 0 && mcx().every(P => P.ouvert)); rendu(); return; } ptForme = null; ecrisForme(sel, copie(T)); rendu(); };
    function change(n) {               // pendant un geste : le dessin suit, la page aussi
      if (n.de && JSON.stringify([n.p, n.m]) !== JSON.stringify([T.p, T.m])) delete n.de;      // un point changé à la main : ce n'est plus une forme de la banque
      T = bouts(n); dessine(); if (pour !== "libre" && !neuveP && !ecrit) ecrit = Fn.requestAnimationFrame(() => { ecrit = 0; if (!fini && pour !== "libre" && !non) pageSuit(); });
    }
    function range_() {                // le changement est fini : un pas dans « Annuler »
      if (ecrit) { Fn.cancelAnimationFrame(ecrit); ecrit = 0; }
      T = bouts(T);
      if (pour !== "libre") {
        if (!tient()) { sig = ""; suit(); return; } pageSuit(); if (neuveP) { neuveP = ""; const i = PC.i; valide(); objet_ = Dessins.cle(i); Dessins.choisitPiece(i); sig = ""; suit(); return; }      // la pièce ajoutée est dans le dessin : on continue avec elle
        sig = signe(); valide(); peint(); sig = signe();
      } else noteU();
      dessine(); peintFiche();
    }
    const fais = n => { change(n); range_(); };
    function noteU() {
      const j = JSON.stringify([T, nom, idM]); if (j === U.d) return; if (U.d) U.pile.push(U.d); if (U.pile.length > 200) U.pile.shift(); U.avenir = []; U.d = j;
      try { localStorage.setItem(BROUILLON, j); } catch (e) {} peintHaut();
    }
    function annule(refaire) {
      if (suis_) return; if (plume) { if (!refaire) { plume.P.pop(); if (!plume.P.length) plume = null; aide(); peintDessus(); } return; }
      if (pour !== "libre") { if (dlg.hasAttribute("open")) return; if (refaire) Fil.retablit(); else Fil.annule(); return; }
      const a = refaire ? U.avenir : U.pile, b = refaire ? U.pile : U.avenir; if (!a.length) return;
      b.push(U.d); U.d = a.pop(); [T, nom, idM] = JSON.parse(U.d); try { localStorage.setItem(BROUILLON, U.d); } catch (e) {}
      ch = ch.filter(i => lePoint(T, i)); dessine(); peintFiche(); peintHaut();
    }

    /* ---------- l'objet choisi dans la page ---------- */
    const raison = () => Formes.empeche() || refusForme();
    const signe = () => { if (pour === "piece") return Dessins.signe() + neuveP; const e = sel && trouve(sel), g = geoDe(sel) || {}, c = (itemDe(sel) || {}).c || {}; return JSON.stringify([sel, sels.length, appareil, raison(), g.forme, g.tr, g.bords, e ? tailleForme(e) : 0, c.rond, c.rayon, c.rayons, c.posx, c.posy, c.zoom, c.bg]); };
    function suit() {                  // la page a changé : un autre objet choisi, une annulation, un réglage du volet
      if (fini || suis_ || champ) return;
      if (pour === "piece" && !Dessins.estDessin(sel && trouve(sel))) { va("objet"); return; }
      peintHaut(); if (pour === "libre") { peintFiche(); return; }
      const s = signe(); if (pour === "piece") { sigI = "-"; dessine(); } if (s === sig) { if (pour === "piece") peintFiche(); return; } sig = s; if (pour === "piece") lisPiece(); else lisObjet();
    }
    function lisPiece() {              // la pièce choisie du dessin choisi (dessins.js), ou celle qu'on ajoute
      PC = Dessins.trace(neuveP, PC && PC.i); non = PC.non || ""; const cle = non ? "" : Dessins.cle(PC.i), autre = objet_ !== cle; objet_ = cle; sigI = "-";
      if (non) T = vide(); else { const d = Math.abs(PC.T.l - T.l) > 1 || Math.abs(PC.T.h - T.h) > 1; T = PC.T; if (!autre && d && vue.auto) ajusteVue(); if (autre) bordP = +(Math.min(T.l, T.h) * .04).toFixed(1); }
      if (autre) { ch = []; plume = null; if (!non) ajusteVue(); if (!neuveP && !/^(choix|main)$/.test(outilF)) prend("choix"); aide(); } else ch = ch.filter(i => lePoint(T, i));
      const m = q(".fe-non"); m.hidden = !non; m.textContent = non; dessine(); peintHaut(); peintFiche();
      if (autre && !non && !neuveP && PC.N > 1 && Dessins.piece() < 0) Dessins.choisitPiece(PC.i);      // le volet de droite règle la même pièce
    }
    const ajoutePiece = genre => { neuveP = genre; ch = []; sig = ""; suit(); if (genre) prend(outilF === "choix" || outilF === "main" ? "plume" : outilF); };
    function lisObjet() {
      non = raison(); const e = non ? null : trouve(sel), autre = objet_ !== (non ? "" : sel + appareil); objet_ = non ? "" : sel + appareil;
      if (e) { T = formeDepart(sel); const [w, h] = tailleForme(e), neuve = Math.abs(w - T.l) > 1 || Math.abs(h - T.h) > 1; T.l = w; T.h = h; if (neuve && vue.auto) ajusteVue(); } else T = vide();
      if (autre) { ch = []; plume = null; if (!non) ajusteVue(); } else ch = ch.filter(i => lePoint(T, i));
      const m = q(".fe-non"); m.hidden = !non; m.textContent = non; dessine(); peintHaut(); peintFiche();
    }
    function va(p) {                   // objet, piece ou libre
      if (ecrit) { Fn.cancelAnimationFrame(ecrit); ecrit = 0; }
      plume = null; suis_ = null; ch = []; pour = p; survole = null; guides_ = []; neuf = null; sigI = "-"; vue.auto = true; neuveP = ""; PC = null; I.textContent = "";
      if (p === "piece") { if (enSurvol) quitteSurvol("redessiner cette pièce"); objet_ = "-"; sig = signe(); lisPiece(); }
      else if (p === "objet") {
        if (enSurvol) quitteSurvol("dessiner sa forme"); const e = sel && trouve(sel), o = e && objetForme(e); if (o && sels.length < 2 && selecteur(o) !== sel) choisit(o, false, true);      // une image de fond se découpe par la bande de page qui la montre
        objet_ = "-"; sig = signe(); lisObjet();
      } else { non = ""; objet_ = ""; q(".fe-non").hidden = true; if (U.d) [T, nom, idM] = JSON.parse(U.d); else { T = vide(); noteU(); } ajusteVue(); dessine(); peintHaut(); peintFiche(); }
      aide();
    }
    function finie() {                 // la forme libre, dans un cadre à sa mesure ; rien tant qu'il n'y a pas de contour
      const M = mcx().filter(P => !P.ouvert && P.length > 2); if (!M.length) return null;
      const n = G.enCadre(enPx(M)); n.l = Math.max(1, n.l); n.h = Math.max(1, n.h); return Object.assign({}, T.r ? { r: T.r } : {}, copie(Formes.effetsDe(T)), n);
    }

    /* ---------- un morceau de plus ---------- */
    const creuse_ = () => (gouts.mode === "moins") !== !!(suis_ && suis_.alt);
    const airePx = M => Math.abs(M.reduce((s, P) => s + G.aire(P), 0));
    function ajouteMorceau(P, creuse, quoi) {      // P : en % ; il se fond dans la forme là où il la croise, ou il la creuse ; tout entier dedans, c'est un trou, à côté, un îlot
      const n = copie(T), M = mcx(); let dit_ = "";
      const traits = M.filter(Q => Q.ouvert), pleins = M.filter(Q => !Q.ouvert);
      if (!pleins.length || P.ouvert || auTrait()) poseM(n, M.concat([P]));      // rien à réunir ni à creuser : un trait de plus
      else {
        const A = G.fige(poseM(copie(T), copieM(pleins))), B = enPx([P]), total = airePx(G.combine(B, [], "union").length ? G.combine(B, [], "union") : B), part = airePx(G.combine(A, B, "commun")), nu = () => { delete n.r; delete n.de; };
        const avec = l => l.concat(copieM(traits)); if (part < total * 1e-3) { if (creuse) { parle("Rien à creuser à cet endroit : la forme n'est pas dessous"); return false; } poseM(n, M.concat([P])); }
        else if (part > total * 0.999) { poseM(n, M.concat([P])); dit_ = "À l'intérieur de la forme : c'est un trou"; }
        else if (creuse) { const r = G.combine(A, B, "moins"); if (!r.length) { parle("Il ne resterait rien de la forme"); return false; } nu(); poseM(n, avec(enPc(r))); }
        else if (part > airePx(G.combine(A, [], "union")) * 0.999) { poseM(n, M.concat([P])); dit_ = "Il entoure la forme d'avant, qui devient un trou"; }
        else { nu(); poseM(n, avec(enPc(G.combine(A, B, "union")))); dit_ = "Réuni avec la forme, là où ils se touchent"; }
      }
      T = bouts(n); ch = !M.length || morceauxForme(n).length === M.length + 1 ? rangsDe([morceauxForme(n).length - 1]) : []; if (dit_) parle((quoi ? `« ${quoi} » : ` : "") + dit_); range_(); return true;
    }
    function forme_(sorte, x, y, l, h) {      // un rectangle, un ovale, un polygone ou une étoile dans ce cadre, en pixels
      if (sorte === "rect") return [[x, y], [x + l, y], [x + l, y + h], [x, y + h]]; if (sorte === "ovale") return G.rondSvg(x + l / 2, y + h / 2, Math.abs(l) / 2, Math.abs(h) / 2);
      const n = borne(Math.round(gouts.n), 3, 60), N = gouts.etoile ? n * 2 : n, P = Array.from({ length: N }, (z, i) => { const a = (i / N * 2 - .5) * Math.PI, r = gouts.etoile && i % 2 ? 1 - gouts.creux / 100 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), b = G.boite([P]);
      return P.map(p => [x + (p[0] - b.x) / b.l * l, y + (p[1] - b.y) / b.h * h]);
    }

    /* ---------- ce qui est sous la souris ---------- */
    function vise_(x, y) {
      const loin = p => { const e = E(p); return Math.hypot(e[0] - x, e[1] - y); };
      if (ch.length <= 16) for (const i of ch) { const p = lePoint(T, i); if (p && estCourbe(p)) for (const k of [3, 5]) if (loin([p[k], p[k + 1]]) <= 8 && loin(p) > 6) return { quoi: "tige", i, k }; }
      let b = null; tousPoints(T).forEach((p, i) => { const d = loin(p); if (d <= 9 && (!b || d < b.d)) b = { quoi: "point", i, d }; }); if (b) return b;
      const c = cadreT(); if (c) for (const [k, a] of Object.entries(placesT(c).r)) if (Math.hypot(a[0] - x, a[1] - y) <= 9) return { quoi: "poignee", k };
      let s = null; tousCotes(T).forEach((c, j) => { if (deTrop(T, c)) return; const k = c.k.map(E); if (x < Math.min(...k.map(a => a[0])) - 8 || x > Math.max(...k.map(a => a[0])) + 8 || y < Math.min(...k.map(a => a[1])) - 8 || y > Math.max(...k.map(a => a[1])) + 8) return; const r = presDuCote(c, V, x, y); if (r.d <= 7 && (!s || r.d < s.r.d)) s = { quoi: "cote", c, j, r }; }); if (s) return s;
      const p = px(depuis(x, y)); let m = -1, a = Infinity; mcx().forEach((P, i) => { if (P.ouvert) return; const Q = enPx([P]); if (G.dedans(Q, p[0], p[1])) { const v = Math.abs(G.aire(Q[0])); if (v < a) { a = v; m = i; } } });
      if (m < 0 && c && entiers().some(i => mcx()[i].ouvert) && p[0] >= c.x && p[0] <= c.x + c.l && p[1] >= c.y && p[1] <= c.y + c.h) m = entiers().find(i => mcx()[i].ouvert);      // un trait choisi se prend par son cadre
      return m >= 0 ? { quoi: "morceau", m } : { quoi: "rien" };
    }
    const dit1 = v => Math.max(T.l, T.h) < 160 ? v.toFixed(1).replace(/\.0$/, "").replace(".", ",") : String(Math.round(v));
    const CURSEURS = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", rot: "grab" };
    function survoleA(ev) {
      const [x, y] = souris(ev), a = survole; survole = null; let c = "crosshair"; mesure.textContent = non ? "" : (p => `x ${dit1(p[0])} · y ${dit1(p[1])}`)(px(depuis(x, y)));
      if (non) c = "default"; else if (espace || outilF === "main") c = "grab";
      else if (outilF === "choix") { survole = vise_(x, y); c = { point: "move", tige: "move", cote: "copy", morceau: "move", rien: "default" }[survole.quoi] || CURSEURS[survole.k]; if (survole.quoi === "cote" && survole.c.droit && ev.altKey) c = "move"; }
      else if (plume) { plume.ferme = plume.P.length > 1 && Math.hypot(E(plume.P[0])[0] - x, E(plume.P[0])[1] - y) <= 10; plume.q = plume.ferme ? plume.P[0].slice(0, 2) : tourDroit(colle(depuis(x, y), [], ev, true), plume.P[plume.P.length - 1], ev); }
      scn.style.cursor = c; if (plume || survole || a || guides_.length) peintDessus();
    }

    /* ---------- s'aimanter ---------- */
    function colleA(l, k, sans, e) {   // des repères (en %), sur l'axe k : de combien décaler pour que l'un d'eux tombe sur quelque chose
      if (e.metaKey || e.ctrlKey) return null; const u = (k ? T.h : T.l) / 100 * vue.z, buts = gouts.aimant ? [0, 50, 100].concat(tousPoints(T).filter((p, i) => !sans.has(i)).map(p => p[k])) : []; let r = null;
      l.forEach(v => buts.forEach(b => { const d = Math.abs(b - v) * u; if (d <= 6 && (!r || d < r.d)) r = { d, a: b - v, b }; }));
      if (!r && gouts.grille) { const g = gouts.grille / (k ? T.h : T.l) * 100; l.slice(0, 1).forEach(v => { const b = Math.round(v / g) * g; r = { d: 0, a: b - v, b: null }; }); }
      return r;
    }
    function colle(p, sans, e, muet) { const s = new Set(sans), a = colleA([p[0]], 0, s, e), b = colleA([p[1]], 1, s, e); guides_ = muet && !gouts.aimant ? [] : [a && a.b != null && { x: a.b }, b && b.b != null && { y: b.b }].filter(Boolean); return [p[0] + (a ? a.a : 0), p[1] + (b ? b.a : 0)]; }
    const tourDroit = (p, de, e) => { if (!e.shiftKey || !de) return p; const a = px(p), b = px(de), r = Math.hypot(a[0] - b[0], a[1] - b[1]), t = Math.round(Math.atan2(a[1] - b[1], a[0] - b[0]) / (Math.PI / 4)) * Math.PI / 4; return pc([b[0] + Math.cos(t) * r, b[1] + Math.sin(t) * r]); };      // Maj : à plat, d'aplomb ou à 45°

    /* ---------- les gestes ---------- */
    function suis(ev, bouge, fin) {    // un appui suivi jusqu'à ce qu'on lâche ; bouge(dx, dy, e, x, y), en pixels de l'écran
      const [x0, y0] = souris(ev); suis_ = { id: ev.pointerId, x0, y0, parti: false, bouge, fin, alt: ev.altKey }; try { S.setPointerCapture(ev.pointerId); } catch (e) {}
    }
    function finSuis(ev) { const g = suis_; if (!g) return; suis_ = null; guides_ = []; cadreSel = null; if (g.parti) clic = { t: 0 }; try { S.releasePointerCapture(g.id); } catch (e) {} g.fin(g.parti, ev); dessine(); }
    const vers = (p, dx, dy) => [p[0] + dx / vue.z / T.l * 100, p[1] + dy / vue.z / T.h * 100], droitS = (dx, dy, e) => !e.shiftKey ? [dx, dy] : Math.abs(dx) > Math.abs(dy) ? [dx, 0] : [0, dy];
    const mesureP = p => { const a = px(p); mesure.textContent = `x ${dit1(a[0])} · y ${dit1(a[1])}`; };
    function tirePoints(ev, i, l, neuf_) {      // le point i, et ceux qui sont choisis avec lui
      const B = copie(T), p0 = lePoint(B, i).slice(0, 2), avant = neuf_ || JSON.stringify(T);
      suis(ev, (dx, dy, e) => { const [a, b] = droitS(dx, dy, e), z = colle(vers(p0, a, b), l, e), n = copie(B); l.forEach(k => deplacePoint(lePoint(n, k), z[0] - p0[0], z[1] - p0[1])); mesureP(z); change(n); }, () => { if (JSON.stringify(T) !== avant) range_(); else { dessine(); peintFiche(); } });
    }
    function tireTige_(ev, i, k) {     // l'autre tige reste dans le prolongement (⌥ : chacune la sienne)
      const B = copie(T), p = lePoint(B, i), a = 8 - k, u = px([p[k] - p[0], p[k + 1] - p[1]]), v = px([p[a] - p[0], p[a + 1] - p[1]]), lu = Math.hypot(...u), lv = Math.hypot(...v), liees = lu < 1 || lv < 1 || (u[0] * v[0] + u[1] * v[1]) / (lu * lv) < -0.995;
      suis(ev, (dx, dy, e) => { const z = tourDroit(vers([p[k], p[k + 1]], dx, dy), p, e).map(centieme), n = copie(B), m = lePoint(n, i), w = px([z[0] - p[0], z[1] - p[1]]), l = Math.hypot(...w); m[k] = z[0]; m[k + 1] = z[1]; if (liees && !e.altKey && l > 1) { const o = pc([-w[0] / l * lv, -w[1] / l * lv]); m[a] = centieme(p[0] + o[0]); m[a + 1] = centieme(p[1] + o[1]); } change(n); }, parti => { if (parti) range_(); });
    }
    function tireCote_(ev, o) {        // un point naît là où l'on appuie, et suit la souris ; ⌥ : un côté droit se déplace en entier
      if (o.c.coin) { ch = [o.c.i]; tirePoints(ev, o.c.i, ch); return; }
      if (ev.altKey && o.c.droit) {
        const w = ouPoint(T, o.c.i), a = o.c.i, b = w.d + (w.j + 1) % w.n, B = copie(T), A = lePoint(B, a), D = lePoint(B, b), plat = Math.abs(A[1] - D[1]) < .3, aplomb = Math.abs(A[0] - D[0]) < .3; ch = [a, b];
        suis(ev, (dx, dy, e) => { const z = colle(vers(A, plat ? 0 : dx, aplomb ? 0 : dy), [a, b], e), n = copie(B), x = plat ? 0 : z[0] - A[0], y = aplomb ? 0 : z[1] - A[1]; [a, b].forEach(k => deplacePoint(lePoint(n, k), x, y)); mesureP(z); change(n); }, parti => { if (parti) range_(); else { dessine(); peintFiche(); } }); return;
      }
      const avant = JSON.stringify(T), n = copie(T), k = glisseUnPoint(n, o.j, o.r.t); T = n; ch = [k]; clic = { t: ev.timeStamp, i: k, pose: true }; dessine(); tirePoints(ev, k, [k], avant);
    }
    function tireMorceaux(ev, m) {     // un morceau entier ; ⌥ : sa copie
      const e = entiers(); if (ev.shiftKey) { const l = rangsDe([m]); ch = e.includes(m) ? ch.filter(i => !l.includes(i)) : [...new Set(ch.concat(l))]; dessine(); peintFiche(); return; }
      const deja = e.includes(m); if (!deja) ch = rangsDe([m]); let l = ch.slice(), B = copie(T), copies = false; const b = G.boite(enPx(entiers().map(i => mcx()[i]))), bords = [b.x, b.x + b.l / 2, b.x + b.l].map(v => v / T.l * 100), hauts = [b.y, b.y + b.h / 2, b.y + b.h].map(v => v / T.h * 100);
      dessine(); suis(ev, (dx, dy, e) => {
        if (e.altKey && !copies) { copies = true; const M = mDe(B), n = M.length, L = entiers(); poseM(B, M.concat(copieM(L.map(i => M[i])))); T = copie(B); l = ch = rangsDe(L.map((z, i) => n + i)); }
        const [ax, ay] = droitS(dx, dy, e), v = vers([0, 0], ax, ay), S_ = new Set(l), u = colleA(bords.map(z => z + v[0]), 0, S_, e), w = colleA(hauts.map(z => z + v[1]), 1, S_, e); guides_ = [u && u.b != null && { x: u.b }, w && w.b != null && { y: w.b }].filter(Boolean);
        const n = copie(B), x = v[0] + (u ? u.a : 0), y = v[1] + (w ? w.a : 0); l.forEach(k => deplacePoint(lePoint(n, k), x, y)); mesureP([bords[0] + x, hauts[0] + y]); change(n);
      }, parti => { if (parti) range_(); else { if (deja && e.length > 1) ch = rangsDe([m]); dessine(); peintFiche(); } });
    }
    const transforme = (n, l, fn) => { l.forEach(k => { const o = ouPoint(n, k); if (!o) return; const p = o.P[o.j], g = (x, y) => pc(fn(x / 100 * T.l, y / 100 * T.h)), a = g(p[0], p[1]); o.P[o.j] = estCourbe(p) ? [a[0], a[1], "c", ...g(p[3], p[4]), ...g(p[5], p[6])] : typeof p[2] === "number" ? [a[0], a[1], p[2]] : a; }); return n; };      // ces points-là, fn en pixels
    function tirePoignee(ev, k) {
      const B = copie(T), b = cadreT(), l = ch.slice(), cx = b.x + b.l / 2, cy = b.y + b.h / 2;
      if (k === "rot") {
        const c = E(pc([cx, cy])), a0 = Math.atan2(suisY(ev) - c[1], souris(ev)[0] - c[0]);
        suis(ev, (dx, dy, e, x, y) => { let a = (Math.atan2(y - c[1], x - c[0]) - a0) * 180 / Math.PI; if (e.shiftKey) a = Math.round(a / 15) * 15; const r = a * Math.PI / 180, co = Math.cos(r), si = Math.sin(r); mesure.textContent = `${Math.round(((a % 360) + 540) % 360 - 180)}°`; change(transforme(copie(B), l, (x, y) => [cx + (x - cx) * co - (y - cy) * si, cy + (x - cx) * si + (y - cy) * co])); }, parti => { if (parti) range_(); }); return;
      }
      const o = /w/.test(k), e_ = /e/.test(k), n_ = /n/.test(k), s_ = /s/.test(k), S_ = new Set(l);
      suis(ev, (dx, dy, e) => {
        const m = e.altKey ? 2 : 1; let x = dx / vue.z, y = dy / vue.z;
        if (o || e_) { const v = (o ? b.x : b.x + b.l) + x, c = colleA([v / T.l * 100], 0, S_, e); if (c && !e.shiftKey) { x += c.a / 100 * T.l; guides_ = c.b != null ? [{ x: c.b }] : []; } else guides_ = []; } else { x = 0; guides_ = []; }
        if (n_ || s_) { const v = (n_ ? b.y : b.y + b.h) + y, c = colleA([v / T.h * 100], 1, S_, e); if (c && !e.shiftKey) { y += c.a / 100 * T.h; if (c.b != null) guides_.push({ y: c.b }); } } else y = 0;
        let sx = b.l > .01 ? (b.l + (o ? -x : x) * m) / b.l : 1, sy = b.h > .01 ? (b.h + (n_ ? -y : y) * m) / b.h : 1;
        if (e.shiftKey) { if (!(o || e_)) sx = sy; else if (!(n_ || s_)) sy = sx; else sx = sy = Math.abs(sx - 1) > Math.abs(sy - 1) ? sx : sy; }
        const ax = e.altKey || !(o || e_) ? cx : o ? b.x + b.l : b.x, ay = e.altKey || !(n_ || s_) ? cy : n_ ? b.y + b.h : b.y; mesure.textContent = `${dit1(Math.abs(b.l * sx))} × ${dit1(Math.abs(b.h * sy))}`;
        change(transforme(copie(B), l, (x, y) => [ax + (x - ax) * sx, ay + (y - ay) * sy]));
      }, parti => { if (parti) range_(); });
    }
    const suisY = ev => souris(ev)[1];
    function tireCadreSel(ev) {
      const deja = ev.shiftKey ? ch.slice() : []; ch = deja;
      suis(ev, (dx, dy, e, x, y) => { cadreSel = [suis_.x0, suis_.y0, x, y]; const a = Math.min(cadreSel[0], x), b = Math.max(cadreSel[0], x), c = Math.min(cadreSel[1], y), d = Math.max(cadreSel[1], y); ch = [...new Set(deja.concat(tousPoints(T).map((p, i) => i).filter(i => { const z = E(lePoint(T, i)); return z[0] >= a && z[0] <= b && z[1] >= c && z[1] <= d; })))]; dessine(); }, () => { dessine(); peintFiche(); });
    }
    function tireForme(ev, sorte) {
      const a = px(colle(depuis(...souris(ev)), [], ev));
      suis(ev, (dx, dy, e, x, y) => {
        suis_.alt = false; const b = px(colle(depuis(x, y), [], e)); let l = b[0] - a[0], h = b[1] - a[1], x0 = a[0], y0 = a[1]; if (e.shiftKey) { const m = Math.max(Math.abs(l), Math.abs(h)); l = l < 0 ? -m : m; h = h < 0 ? -m : m; } if (e.altKey) { x0 -= l; y0 -= h; l *= 2; h *= 2; }
        neuf = { P: forme_(sorte, Math.min(x0, x0 + l), Math.min(y0, y0 + h), Math.abs(l) || .1, Math.abs(h) || .1).map(p => estCourbe(p) ? [...pc(p), "c", ...pc([p[3], p[4]]), ...pc([p[5], p[6]])] : pc(p)), grand: Math.abs(l) * vue.z > 4 && Math.abs(h) * vue.z > 4 }; mesure.textContent = `${dit1(Math.abs(l))} × ${dit1(Math.abs(h))}`; peintDessus();
      }, () => { const n = neuf; neuf = null; if (n && n.grand) ajouteMorceau(n.P, gouts.mode === "moins"); });
    }
    function tireCrayon(ev) {
      const Q = [souris(ev)]; neuf = { libre: Q };
      suis(ev, (dx, dy, e, x, y) => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l.map(souris) : [[x, y]]).forEach(p => Q.push(p)); peintDessus(); }, () => {
        neuf = null; const z = Q[Q.length - 1], trait = auTrait() && Math.hypot(z[0] - Q[0][0], z[1] - Q[0][1]) > 12, t = 1.8 / vue.z, P = Q.length > 6 ? G.crayon(Q.map(p => px(depuis(p[0], p[1]))), t, trait) : null, b = P && G.boite([P]); if (!P || !G.tient(P) || (trait ? Math.max(b.l, b.h) * vue.z < 6 : b.l * vue.z < 6 || b.h * vue.z < 6)) { parle("Trop petit pour faire un contour"); return; } ajouteMorceau(enPc([P])[0], gouts.mode === "moins");
      });
    }
    function plumePresse(ev) {
      const [x, y] = souris(ev);
      if (plume && plume.P.length > 1 && Math.hypot(E(plume.P[0])[0] - x, E(plume.P[0])[1] - y) <= 10) { fermePlume(); return; }
      const der = plume && plume.P[plume.P.length - 1]; if (der && Math.hypot(E(der)[0] - x, E(der)[1] - y) < 4) { fermePlume(auTrait()); return; }      // un double-clic ferme aussi
      const p = tourDroit(colle(depuis(x, y), [], ev), der, ev).map(centieme); if (!plume) plume = { P: [] }; plume.P.push(p); plume.q = null; const i = plume.P.length - 1; aide(); peintDessus();
      suis(ev, (dx, dy, e, X_, Y_) => { if (!plume) return; const z = tourDroit(depuis(X_, Y_), p, e).map(centieme); plume.P[i] = [p[0], p[1], "c", centieme(2 * p[0] - z[0]), centieme(2 * p[1] - z[1]), z[0], z[1]]; peintDessus(); }, () => peintDessus());
    }
    function fermePlume(ouvert) {
      const P = plume && plume.P; if (!P) return; if (ouvert) { if (P.length < 2) { parle("Il faut au moins deux points pour un trait"); return; } plume = null; aide(); ajouteMorceau(G.marque(P.map(p => p.map(v => typeof v === "number" ? centieme(v) : v)), true)); return; }
      let N = P; if (P.length === 2 && P.some(estCourbe)) { const K = [].concat(...G.cotes(P).map(k => coupeCourbe(k, .5))); N = G.noeuds(K); }
      if (N.length < 3) { parle("Il faut au moins trois points pour fermer une forme"); return; } plume = null; aide(); ajouteMorceau(N.map(p => p.map(v => typeof v === "number" ? centieme(v) : v)), gouts.mode === "moins");
    }
    function tireVue(ev) { const x = vue.x, y = vue.y; scn.style.cursor = "grabbing"; suis(ev, (dx, dy) => { vue.x = x + dx; vue.y = y + dy; vue.auto = false; dessine(); }, () => { scn.style.cursor = "grab"; }); }

    S.addEventListener("pointerdown", ev => {
      if (suis_ || fini) return; scn.focus({ preventScroll: true }); if (ev.button > 1) return; ev.preventDefault();
      if (ev.button === 1 || espace || outilF === "main") { tireVue(ev); return; } if (non) return;
      if (outilF === "plume") { plumePresse(ev); return; } if (outilF === "crayon") { tireCrayon(ev); return; } if (outilF !== "choix") { tireForme(ev, outilF); return; }
      const [x, y] = souris(ev), o = vise_(x, y), double = clic.i != null && ev.timeStamp - clic.t < 400; survole = null;
      if (o.quoi === "point") {
        if (double && clic.i === o.i && !clic.pose && !ev.shiftKey) { clic = { t: 0 }; retire([o.i]); return; }      // le deuxième appui d'un double-clic retire le point, sauf celui qui vient de naître
        clic = { t: ev.timeStamp, i: o.i, pose: double && clic.pose && clic.i === o.i };
        if (ev.shiftKey) { ch = ch.includes(o.i) ? ch.filter(i => i !== o.i) : ch.concat(o.i); dessine(); peintFiche(); return; }
        if (!ch.includes(o.i)) ch = [o.i]; dessine(); const seul = o.i, l = ch.slice(); tirePoints(ev, o.i, l); const g = suis_, f0 = g.fin; g.fin = (parti, e) => { if (!parti && l.length > 1) ch = [seul]; f0(parti, e); }; return;      // un clic sur l'un des points choisis ne garde que lui
      }
      if (o.quoi !== "cote") clic = { t: 0 };
      if (o.quoi === "tige") tireTige_(ev, o.i, o.k); else if (o.quoi === "poignee") tirePoignee(ev, o.k); else if (o.quoi === "cote") tireCote_(ev, o); else if (o.quoi === "morceau") tireMorceaux(ev, o.m); else tireCadreSel(ev);
    });
    S.addEventListener("pointermove", ev => {
      if (!suis_) { survoleA(ev); return; } if (ev.pointerId !== suis_.id) return;
      if (!(ev.buttons & 5)) { finSuis(ev); return; }      // lâché hors de la fenêtre
      const [x, y] = souris(ev), dx = x - suis_.x0, dy = y - suis_.y0; if (!suis_.parti && Math.hypot(dx, dy) < 3) return; suis_.parti = true; suis_.bouge(dx, dy, ev, x, y);
    });
    ["pointerup", "pointercancel"].forEach(n => S.addEventListener(n, ev => { if (suis_ && ev.pointerId === suis_.id) finSuis(ev); }));
    S.addEventListener("dblclick", ev => {      // sur une autre pièce du dessin : c'est elle qu'on reprend
      if (fini || pour !== "piece" || non || outilF !== "choix" || !copieD) return; const [x, y] = souris(ev); if (/point|tige|cote|poignee/.test(vise_(x, y).quoi)) return;
      const i = Dessins.sous(copieD.svg, ...depuis(x, y), PC.i); if (i >= 0 && i !== PC.i) { neuveP = ""; Dessins.choisitPiece(i); }
    });
    S.addEventListener("pointerleave", () => { if (suis_) return; survole = null; if (plume) plume.q = null; peintDessus(); mesure.textContent = ""; });
    scn.addEventListener("contextmenu", ev => ev.preventDefault());
    xpPince(scn, (k, x, y) => { const r = scn.getBoundingClientRect(); zoome_(k, x - r.left, y - r.top); });
    scn.addEventListener("wheel", ev => { if (ev.ctrlKey) return; ev.preventDefault(); const u = ev.deltaMode ? 16 : 1; if (ev.metaKey) { const [x, y] = souris(ev); zoome_(Math.exp(-ev.deltaY * u / 300), x, y); return; } vue.x -= ev.deltaX * u; vue.y -= ev.deltaY * u; vue.auto = false; dessine(); }, { passive: false });

    /* ---------- les commandes ---------- */
    function retire(l) {               // des points ; tous ceux d'un morceau : il s'en va
      const n = copie(T); if (!l.length) return;
      let d = 0; const reste = mcx().map(P => { const r = G.marque(P.filter((p, j) => !l.includes(d + j)), P.ouvert); d += P.length; return r; }).filter(G.tient);      // un morceau qui n'a plus trois points (deux, pour un trait) s'en va avec eux
      if (!reste.length && (pour !== "libre" || l.length < nbPoints())) { parle(l.length < nbPoints() ? "Un morceau garde au moins trois points" : pour === "piece" ? "Une pièce garde au moins un morceau. Dans le volet de droite, « Masquer » la cache en entier." : "Une forme garde au moins un morceau. « Retirer la découpe » rend l'objet entier."); return; }
      poseM(n, copieM(reste)); ch = []; fais(n);
    }
    function typeP(n, l, t) {          // des points en angles, arrondis ou courbes ; au bout d'un trait, la courbe part vers son seul voisin
      typeDesPoints(n, l, t, null, n.l, n.h); if (t !== "c") return;
      l.forEach(k => { const o = ouPoint(n, k); if (!o || !n.o || !n.o.includes(o.m) || (o.j && o.j < o.n - 1)) return; const p = o.P[o.j], v = o.P[o.j ? o.j - 1 : 1], s = o.j ? -1 : 1, x = (v[0] - p[0]) / 3 * s, y = (v[1] - p[1]) / 3 * s; o.P[o.j] = [p[0], p[1], "c", centieme(p[0] - x), centieme(p[1] - y), centieme(p[0] + x), centieme(p[1] + y)]; });
    }
    const portee_ = () => { const e = entiers(); return e.length ? e : mcx().map((P, m) => m); };      // ce que vise une commande : les morceaux choisis, sinon tout
    function surMorceaux(fn, l) {      // fn(morceaux en pixels, leur cadre) → morceaux en pixels, dans le même ordre et avec autant de points
      const e = l || portee_(); if (!e.length) return; const n = copie(T), M = mcx(), avant = entiers().length > 0, N = enPc(fn(enPx(e.map(m => M[m])), G.boite(enPx(e.map(m => M[m]))))); poseM(n, M.map((P, m) => e.includes(m) ? N[e.indexOf(m)] : P)); T = n; if (avant) ch = rangsDe(e); else ch = []; range_();
    }
    function surPoints(fn) { const l = ch.length && !entiers().length ? ch : rangsDe(portee_()); if (!l.length) return; const n = copie(T); fn(n, l); fais(n); }      // les points choisis, sinon ceux des morceaux visés
    function remplaceM(e, N) { const M = mcx(), n = copie(T), reste = M.filter((x, m) => !e.includes(m)), P = (T.r > 0 && reste.length ? enPc(G.fige(poseM(copie(T), copieM(reste)))) : reste).concat(enPc(N)); if (!P.length) { parle("Il ne resterait rien"); return; } delete n.r; delete n.de; poseM(n, P); T = n; ch = rangsDe(N.map((x, i) => P.length - N.length + i)); range_(); }
    function croise(op) {              // réunir, creuser, garder le commun, exclure : entre les morceaux choisis ; un seul : avec le reste de la forme
      const e = entiers(), M = mcx(); if (!e.length || M.length < 2) return; if (fermes(M.map((P, m) => m)).length < M.length) { parle("Un trait ouvert n'a pas de dedans : « Fermer » d'abord"); return; } const fige1 = l => G.fige(poseM(Object.assign(copie(T), { trm: 0 }), copie(l.map(m => M[m]))));
      if (e.length > 1) remplaceM(e, G.combine(fige1([e[0]]), e.slice(1).map(m => fige1([m])), op));
      else { const reste = M.map((P, m) => m).filter(m => m !== e[0]); const A = fige1(reste), B = fige1(e); remplaceM(M.map((P, m) => m), G.combine(A, B, op)); ch = []; dessine(); peintFiche(); }
    }
    const tasse = M => { const n = l => l.reduce((s, P) => s + P.length, 0); for (const t of [.4, .8, 1.6, 3, 6, 12]) { const N = G.allege(M, t); if (n(N) < n(M)) return N; } return M; };      // le premier degré qui enlève des points
    const FAITS = {
      annule: () => annule(), retablis: () => annule(true), moinsz: () => zoome_(1 / 1.25), plusz: () => zoome_(1.25), ajustez: () => { ajusteVue(); dessine(); },
      aimant: () => { gouts.aimant = !gouts.aimant; noteGouts(); peintHaut(); }, image: () => { gouts.image = !gouts.image; noteGouts(); sigI = "-"; peintHaut(); dessine(); },
      angle: () => surPoints((n, l) => typeP(n, l, "a")), arrondi: () => surPoints((n, l) => typeP(n, l, "r")), courbe: () => surPoints((n, l) => typeP(n, l, "c")),
      retire: () => retire(ch), egales: () => surPoints((n, l) => l.forEach(k => { const p = lePoint(n, k); if (!estCourbe(p)) return; const a = px([p[3] - p[0], p[4] - p[1]]), b = px([p[5] - p[0], p[6] - p[1]]), u = [b[0] - a[0], b[1] - a[1]], lu = Math.hypot(...u) || 1, r = (Math.hypot(...a) + Math.hypot(...b)) / 2, z = pc([u[0] / lu * r, u[1] / lu * r]); p[3] = centieme(p[0] - z[0]); p[4] = centieme(p[1] - z[1]); p[5] = centieme(p[0] + z[0]); p[6] = centieme(p[1] + z[1]); })),
      double: () => { const e = entiers(), M = mcx(), n = copie(T), d = Math.min(14, Math.max(T.l, T.h) * .06); poseM(n, M.concat(enPc(G.deplace(enPx(e.map(m => M[m])), d, d)))); T = n; ch = rangsDe(e.map((z, i) => M.length + i)); range_(); },
      ouvreM: () => ouvreM_(true), fermeM: () => ouvreM_(false),
      oteM: () => retire(rangsDe(entiers())), tous: () => { ch = [...Array(nbPoints()).keys()]; dessine(); peintFiche(); }, aucun: () => { ch = []; dessine(); peintFiche(); },
      union: () => croise("union"), moins: () => croise("moins"), commun: () => croise("commun"), exclut: () => croise("exclut"),
      mh: () => surMorceaux((M, b) => G.etire(M, -1, 1, b.x + b.l / 2, 0)), mv: () => surMorceaux((M, b) => G.etire(M, 1, -1, 0, b.y + b.h / 2)), qt: () => surMorceaux((M, b) => G.tourne(M, 90, b.x + b.l / 2, b.y + b.h / 2)),
      tourneG: () => tourneDe(-1), tourneD: () => tourneDe(1), pencheG: () => surMorceaux((M, b) => G.penche(M, 8, 0, b.x + b.l / 2, b.y + b.h / 2)), pencheD: () => surMorceaux((M, b) => G.penche(M, -8, 0, b.x + b.l / 2, b.y + b.h / 2)),
      remplit: () => { if (pour === "libre") { const n = finie(); if (n) { ch = []; T = n; range_(); ajusteVue(); dessine(); } return; } surMorceaux((M, b) => G.changeTout(M, (x, y) => [(x - b.x) / (b.l || 1) * T.l, (y - b.y) / (b.h || 1) * T.h]), mcx().map((P, m) => m)); },
      centre: () => surMorceaux((M, b) => G.deplace(M, T.l / 2 - b.x - b.l / 2, T.h / 2 - b.y - b.h / 2)),
      lisse: () => surMorceaux(M => M.map(P => G.lisse(P))), redresse: () => surPoints((n, l) => l.forEach(k => { const o = ouPoint(n, k); o.P[o.j] = o.P[o.j].slice(0, 2); })),
      simplifie: () => { const e = portee_(), M = mcx(); if (!e.length) return; const a = nbPoints(), N = enPc(tasse(enPx(e.map(m => M[m])))), n = copie(T); poseM(n, M.map((P, m) => e.includes(m) ? N[e.indexOf(m)] : P)); ch = []; T = n; range_(); parle(nbPoints() < a ? `${a} points avant, ${nbPoints()} maintenant` : "Rien à simplifier : chaque point compte"); },
      affine: () => surPoints((n, l) => { const C = new Set(l); [...tousCotes(n)].map((c, j) => ({ c, j })).filter(x => !x.c.coin && !deTrop(n, x.c) && C.has(x.c.i)).reverse().forEach(x => { const j = tousCotes(n).findIndex(c => c.i === x.c.i && !c.coin); if (j >= 0) glisseUnPoint(n, j, .5); }); ch = []; }),
      inverse: () => { const r = G.combine([[[0, 0], [T.l, 0], [T.l, T.h], [0, T.h]]], G.fige(poseM(copie(T), copieM(mcx().filter(P => !P.ouvert)))), "moins"); if (!r.length) { parle("La forme remplit tout le cadre : il ne resterait rien"); return; } const n = copie(T); delete n.r; delete n.de; poseM(n, enPc(r)); ch = []; fais(n); },
      grossit: () => bord_(1), maigrit: () => bord_(-1), evide: () => bord_(0),
      demiG: () => symetrie("g"), demiD: () => symetrie("d"), demiH: () => symetrie("h"), demiB: () => symetrie("b"),
      fige: () => { const n = copie(T); if (T.trm > 0) { poseM(n, enPc(G.allege(enPx(trembles(T)), .5, 14))); ["trm", "trn", "gr"].forEach(k => delete n[k]); } else poseM(n, enPc(G.fige(T))); delete n.r; delete n.de; ch = []; fais(n); },
      autre: () => { const n = copie(T); n.gr = Math.floor(Math.random() * 9000) + 1; fais(n); },
      plus: () => { gouts.mode = "plus"; noteGouts(); peintFiche(); }, creuse: () => { gouts.mode = "moins"; noteGouts(); peintFiche(); }, etoile: () => { gouts.etoile = !gouts.etoile; noteGouts(); peintFiche(); },
      banque: () => Formes.ouvre({ pour: "dessin" }), svg: () => q('[data-pour="svg"]').click(), calque: () => q('[data-pour="calque"]').click(), otecalque: () => { calque_ = null; sigI = "-"; peintFiche(); dessine(); },
      recommence: () => { idM = ""; nom = "Ma forme"; T = vide(T.l, T.h); ch = []; plume = null; range_(); }, sans: () => { if (non) return; retireForme(); },
      garde: async () => garde_(""), enregistre: async () => garde_(idM), fichier: () => { const t = pour === "objet" ? copie(T) : finie(); if (t) Formes.telecharge(t, pour === "libre" ? nom : nomDe(trouve(sel))); else parle("Rien encore à enregistrer"); },
      pieceAvant: () => autrePiece(-1), pieceApres: () => autrePiece(1), pieceNeuve: () => ajoutePiece("plein"), neuvePlein: () => ajoutePiece("plein"), neuveTrait: () => ajoutePiece("trait"), neuveNon: () => { ajoutePiece(""); prend("choix"); }, origineP: () => { ch = []; Dessins.origine(PC.i); },
      pose: () => poser(), boite: () => poser(true), libre: () => { const t = pour === "piece" ? finie() : copie(T); if (!t) { parle("Cette pièce est faite de traits : une forme a besoin d'un contour fermé"); return; } va("libre"); T = Formes.petite(t); delete T.de; nom = "Ma forme"; idM = ""; ajusteVue(); range_(); },
      donne: () => { const t = finie(), { l, non: n } = Formes.cibles(); if (!t) { parle("Rien encore à donner"); return; } if (!l.length) { parle(n); return; } Formes.donneA(l, ta => Formes.dansLeCadre(copie(t), ta), true); if (l.length === 1) va("objet"); },
    };
    const autrePiece = d => { neuveP = ""; const i = Dessins.voisine(PC && PC.i, d); if (i >= 0) Dessins.choisitPiece(i); };
    function ouvreM_(o) { const e = entiers(), M = mcx(); if (!e.length) return; if (!o && e.some(m => M[m].length < 3)) { parle("Il faut au moins trois points pour fermer un trait"); return; } const n = copie(T); poseM(n, M.map((P, m) => e.includes(m) ? G.marque(P.slice(), o) : P)); T = n; range_(); }      // un trait qui se referme, ou un contour qui s'ouvre après son dernier point
    const tourneDe = s => { const i = F.querySelector('[data-f="angle"]'), a = (i && parseFloat(i.value)) || 15; angle_ = a; surMorceaux((M, b) => G.tourne(M, a * s, b.x + b.l / 2, b.y + b.h / 2)); }; let angle_ = 15;
    const bordDe = () => pour === "piece" ? bordP : gouts.bord;
    function symetrie(c) { const e = fermes(portee_()), M = mcx(); if (!e.length) return; const A = G.fige(poseM(Object.assign(copie(T), { trm: 0 }), copie(e.map(m => M[m])))), N = G.symetrie(A, c, G.boite(A)); if (!N.length) return; remplaceM(e, N); if (e.length === M.length) { ch = []; dessine(); peintFiche(); } }
    function bord_(s) {                // le contour poussé dehors (1) ou rentré (-1) de tant de pixels ; 0 : un bord de cette épaisseur, et le reste vide
      const e = fermes(portee_()), M = mcx(); if (!e.length) return; const tout_ = e.length === M.length, A = G.fige(poseM(Object.assign(copie(T), { trm: 0 }), copie(e.map(m => M[m])))), N = G.decale(A, (s || -1) * bordDe());
      if (!N.length) { parle(`Trop : à ${bordDe()} px du bord, il ne reste rien`); return; } remplaceM(e, s ? N : G.combine(A, [], "union").concat(N)); if (tout_) { ch = []; dessine(); peintFiche(); }
    }
    async function garde_(id) { const t = pour === "objet" ? copie(T) : finie(); if (!t) { parle("Rien encore à garder"); return; } const f = await Formes.garde(t, pour === "libre" ? nom : "Ma forme", id); if (pour === "libre") { idM = f.id; noteU(); } parle(`« ${f.nom} » est dans « Mes formes »`); peintFiche(); }
    function poser(boite) { const t = finie(); if (!t) { parle("Rien encore à poser : dessiner d'abord un contour"); return; } const s = Formes.poseSurPage(t, nom, null, boite); if (s) parle(`« ${nom} » est sur la page`); else parle(Formes.empeche()); }
    function ajoute(tr, n) {           // une forme venue de la banque, d'un symbole ou d'un fichier : au milieu de ce qu'on voit
      if (non) { parle(non); return; } const M = G.fige(Object.assign(copie(tr), { l: tr.l, h: tr.h })), seule = !mcx().length;
      if (seule && pour === "libre") { T = Object.assign(vide(), copie(tr)); delete T.de; nom = n || nom; idM = ""; ajusteVue(); ch = []; range_(); return; }
      const w = scn.clientWidth, h = scn.clientHeight, c = px(depuis(w / 2, h / 2)), k = Math.min(T.l, T.h, w / vue.z, h / vue.z) * .42 / Math.max(tr.l, tr.h), N = enPc(G.changeTout(M, (x, y) => [borne(c[0], 0, T.l) + (x - tr.l / 2) * k, borne(c[1], 0, T.h) + (y - tr.h / 2) * k]));
      const t = copie(T), a = mcx().length; poseM(t, mcx().concat(N)); T = t; ch = rangsDe(N.map((P, i) => a + i)); prend("choix"); range_(); parle("À sa place ? « Réunir » la fond dans la forme, « Creuser » l'y découpe");
    }

    /* ---------- le volet ---------- */
    let appui = false, peindre = false, dernierF = "", champ = null;
    const B_ = (k, t, titre, plus) => `<button data-fe="${k}"${titre ? ` title="${esc(titre)}" aria-label="${esc(titre)}"` : ""}${plus || ""}>${t}</button>`;
    const N_ = (k, t, v, o) => `<label class="fe-n"><span>${t}</span><input type="number" data-f="${k}" value="${v == null ? "" : v}" step="${(o && o.pas) || 1}"${o && o.min != null ? ` min="${o.min}"` : ""}${o && o.max != null ? ` max="${o.max}"` : ""}${v == null ? ' placeholder="·"' : ""}></label>`;
    const C_ = (k, t, a, b, v, u) => `<label class="fo-r"><span>${t}</span><input type="range" data-f="${k}" min="${a}" max="${b}" value="${v}"><input type="number" data-f="${k}" min="${a}" max="${b}" value="${v}" aria-label="${esc(t)}"></label>`;
    const icone = d => `<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">${d}</svg>`;
    const ALIGNE = [["gauche", "Aligner à gauche", "M2 1v14M4 4h9M4 11h5"], ["milieuh", "Aligner au milieu, de gauche à droite", "M8 1v14M3 4h10M5 11h6"], ["droite", "Aligner à droite", "M14 1v14M3 4h9M7 11h5"], ["haut", "Aligner en haut", "M1 2h14M4 4v9M11 4v5"], ["milieuv", "Aligner au milieu, de haut en bas", "M1 8h14M4 3v10M11 5v6"], ["bas", "Aligner en bas", "M1 14h14M4 3v9M11 7v5"], ["egalh", "Écarts égaux, de gauche à droite", "M2 1v14M8 4v8M14 1v14"], ["egalv", "Écarts égaux, de haut en bas", "M1 2h14M4 8h8M1 14h14"]];
    function aligne(k) {               // des points choisis à la main ; ou des morceaux entiers, les uns par rapport aux autres (un seul : par rapport au cadre)
      const e = entiers(), M = mcx(), parM = e.length && rangsDe(e).length === ch.length, L = parM ? e.map(m => ({ l: rangsDe([m]), b: G.boite(enPx([M[m]])) })) : ch.map(i => { const p = px(lePoint(T, i)); return { l: [i], b: { x: p[0], y: p[1], l: 0, h: 0 } }; });
      const h = /gauche|droite|h$/.test(k), a = h ? "x" : "y", t = h ? "l" : "h", de = Math.min(...L.map(z => z.b[a])), a_ = Math.max(...L.map(z => z.b[a] + z.b[t])), D = parM && L.length === 1 ? [0, h ? T.l : T.h] : [de, a_]; const n = copie(T), va_ = (z, v) => transforme(n, z.l, (x, y) => h ? [x + v, y] : [x, y + v]);
      if (/^egal/.test(k)) { if (L.length < 3) { parle("Il en faut au moins trois"); return; } const O = L.slice().sort((p, q) => p.b[a] + p.b[t] / 2 - q.b[a] - q.b[t] / 2), pl = O.reduce((s, z) => s + z.b[t], 0), pas = (a_ - de - pl) / (O.length - 1); let v = de; O.forEach(z => { va_(z, v - z.b[a]); v += z.b[t] + pas; }); }
      else L.forEach(z => { const but = /gauche|haut/.test(k) ? D[0] : /droite|bas/.test(k) ? D[1] - z.b[t] : (D[0] + D[1] - z.b[t]) / 2; va_(z, but - z.b[a]); });
      fais(n);
    }
    function sorte(m, M, Px) { if (M[m].ouvert) return "Trait"; const p = Px[m][0]; let n = 0; Px.forEach((P, i) => { if (i !== m && !P.ouvert && G.dedans([P], p[0], p[1])) n++; }); return auTrait() ? "Contour fermé" : n % 2 ? "Trou" : n ? "Îlot dans un trou" : M.length > 1 ? "Plein" : "Contour"; }
    function blocPoints() {
      const l = ch.filter(i => lePoint(T, i)), entier = entiers().length > 0 && rangsDe(entiers()).length === l.length; if (!l.length) return "";
      const ts = new Set(l.map(i => typePoint(T, i))), t = ts.size === 1 ? [...ts][0] : "", P = l.map(i => px(lePoint(T, i))), egal = k => P.every(p => Math.abs(p[k] - P[0][k]) < .05) ? +P[0][k].toFixed(1) : null, r = l.map(i => lePoint(T, i)).filter(p => !estCourbe(p)).map(p => typeof p[2] === "number" ? p[2] : +T.r || 0);
      return `<section><h4>${entier ? `Ses ${l.length} points` : l.length > 1 ? `${l.length} points` : "Ce point"}</h4><div class="sy-segs">${[["angle", "a", "Angle"], ["arrondi", "r", "Arrondi"], ["courbe", "c", "Courbe"]].map(x => B_(x[0], x[2], "", ` class="${t === x[1] ? "on" : ""}"`)).join("")}</div>`
        + (r.length ? C_("arr", "Arrondi", 0, 100, Math.round(r[0])) : "") + (entier ? "" : `<div class="fe-2">${N_("x", "X", egal(0))}${N_("y", "Y", egal(1))}</div>`)
        + (l.length > 1 && !entier ? `<div class="fe-al">${ALIGNE.slice(0, l.length > 2 ? 8 : 6).map(a => `<button data-al="${a[0]}" title="${a[1]}" aria-label="${a[1]}">${icone(`<path d="${a[2]}"/>`)}</button>`).join("")}</div>` : "")
        + `<div class="fe-l">${ts.has("c") ? B_("egales", "Tiges égales", "Les deux tiges de la courbe, dans le même prolongement et de même longueur") : ""}${entier ? "" : B_("retire", l.length > 1 ? "Retirer" : "Retirer le point", "⌫, ou double-clic sur le point")}</div></section>`;
    }
    function blocMorceaux() {
      const M = mcx(), e = entiers(); if (!M.length) return ""; const Px = enPx(M), b = e.length ? cadreT() || G.boite(e.map(m => Px[m])) : null;
      return `<section><h4>Morceaux</h4><div class="fe-m">${M.map((P, m) => { const c = G.boite([Px[m]]), k = 24 / Math.max(c.l, c.h, .01); return `<button data-m="${m}" class="${e.includes(m) ? "on" : ""}"><svg width="28" height="28" viewBox="-2 -2 28 28"${P.ouvert || auTrait() ? ' class="fe-trait"' : ""}><path d="${G.chemin({ p: P, l: T.l, h: T.h, r: T.r }, T.l * k, T.h * k)}" transform="translate(${centieme(-c.x * k + (24 - c.l * k) / 2)} ${centieme(-c.y * k + (24 - c.h * k) / 2)})"/></svg><span>${sorte(m, M, Px)}</span><i>${P.length} points</i></button>`; }).join("")}</div>`
        + (e.length ? `<div class="fe-2">${N_("bx", "X", +b.x.toFixed(1))}${N_("by", "Y", +b.y.toFixed(1))}${N_("bl", "Largeur", +b.l.toFixed(1), { min: 1 })}${N_("bh", "Hauteur", +b.h.toFixed(1), { min: 1 })}</div><div class="fe-al">${ALIGNE.slice(0, e.length > 2 ? 8 : 6).map(a => `<button data-al="${a[0]}" title="${a[1]}${e.length > 1 ? "" : " du cadre"}" aria-label="${a[1]}">${icone(`<path d="${a[2]}"/>`)}</button>`).join("")}</div><div class="fe-l">${B_("double", "Dupliquer", "⌘D, ou ⌥ en glissant le morceau")}${B_("oteM", "Supprimer", "⌫")}${pour !== "piece" ? "" : e.some(m => M[m].ouvert) ? B_("fermeM", "Fermer", "Relier son dernier point au premier") : auTrait() ? B_("ouvreM", "Ouvrir", "Retirer le côté qui va du dernier point au premier") : ""}</div>` : "")
        + (e.length && M.length > 1 && !auTrait() ? `<p class="sy-petit">${e.length > 1 ? "Entre les morceaux choisis" : "Ce morceau, avec le reste de la forme"} :</p><div class="fe-l">${B_("union", "Réunir", "Les fondre en un seul contour")}${B_("moins", "Creuser", e.length > 1 ? "Le premier, creusé par les autres" : "Il découpe le reste de la forme")}${B_("commun", "Commun", "Ne garder que ce qu'ils couvrent ensemble")}${B_("exclut", "Exclure", "Vider ce qu'ils couvrent ensemble")}</div>` : "") + `</section>`;
    }
    function blocTout() {
      if (!T.p.length) return ""; const e = entiers().length, plein_ = fermes(portee_()).length > 0;
      return `<section><h4>${e ? "Agir sur ce morceau" : "Agir sur toute la forme"}</h4><div class="fe-l">${B_("mh", "⇋", "Retourner de gauche à droite")}${B_("mv", "⇵", "Retourner de haut en bas")}${B_("qt", "↻ 90°", "Tourner d'un quart de tour")}<span class="fe-g">${B_("tourneG", "↺", "Tourner vers la gauche, du nombre de degrés d'à côté")}<label class="fe-n court"><input type="number" data-f="angle" value="${angle_}" min="1" max="180" aria-label="Degrés"></label>${B_("tourneD", "↻", "Tourner vers la droite, du nombre de degrés d'à côté")}</span>${B_("pencheG", "⟋", "Pencher")}${B_("pencheD", "⟍", "Pencher dans l'autre sens")}</div>`
        + `<div class="fe-l">${B_("lisse", "Lisser", "Tous les angles deviennent des courbes")}${B_("redresse", "Redresser", "Toutes les courbes redeviennent des angles")}${B_("simplifie", "Simplifier", "Le même dessin, avec moins de points")}${B_("affine", "Affiner", "Un point de plus au milieu de chaque côté")}${B_("centre", "Centrer", "Au milieu du cadre")}${B_("remplit", pour === "libre" ? "Ajuster le cadre" : "Remplir le cadre", pour === "libre" ? "Le cadre se met à la mesure de la forme" : pour === "piece" ? "Elle s'étire jusqu'aux bords du dessin" : "La forme s'étire jusqu'aux bords de l'objet")}${plein_ && !auTrait() ? B_("inverse", "Inverser", "Ce qui est plein devient vide, dans le cadre") : ""}</div>`
        + (!plein_ ? "" : `<p class="sy-petit">Son contour, partout de la même épaisseur</p><div class="fe-l">${B_("maigrit", "− Maigrir", "Le contour rentre")}<label class="fe-n court" title="De combien, en pixels"><input type="number" data-f="bord" value="${bordDe()}" min="0.1" max="400" step="${bordDe() < 5 ? .1 : 1}" aria-label="Pixels"></label>${B_("grossit", "+ Grossir", "Le contour s'écarte")}${B_("evide", "Évider", "Ne garder qu'un bord de cette épaisseur")}</div>`
        + `<p class="sy-petit">Symétrie : garder une moitié, et la répéter en miroir</p><div class="fe-l">${B_("demiG", "◧ Gauche")}${B_("demiD", "◨ Droite")}${B_("demiH", "⬒ Haut")}${B_("demiB", "⬓ Bas")}</div>`)
        + C_("r", "Arrondir tous les angles", 0, 100, +T.r || 0) + C_("trm", "Trembler, comme à main levée", 0, 60, +T.trm || 0) + (T.trm > 0 ? C_("trn", "Hésitations", 1, 40, T.trn || 5) : "") + (T.trm > 0 || T.r > 0 || tousPoints(T).some(p => p[2] > 0) ? `<div class="fe-l">${T.trm > 0 ? B_("autre", "Autre tracé", "Une autre main, au hasard") : ""}${B_("fige", "En faire des points", T.trm > 0 ? "Le tremblé devient des points à tirer un par un" : "Les arrondis deviennent des courbes à tirer")}</div>` : "") + `</section>`;
    }
    function blocAjoute() {
      const p = outilF === "poly";
      return `<section><h4>${pour === "piece" ? "Ajouter à cette pièce" : "Ajouter une forme"}</h4>` + (mcx().length && !auTrait() ? `<div class="sy-segs" title="Ce que fait un nouveau contour là où il croise la forme">${B_("plus", "Réunir", "", ` class="${gouts.mode === "plus" ? "on" : ""}"`)}${B_("creuse", "Creuser", "", ` class="${gouts.mode === "moins" ? "on" : ""}"`)}</div>` : "")
        + (p ? C_("n", gouts.etoile ? "Branches" : "Côtés", 3, 40, gouts.n) + `<label class="fo-c"><input type="checkbox" data-f="etoile"${gouts.etoile ? " checked" : ""}> En étoile</label>` + (gouts.etoile ? C_("creux", "Creux", 5, 95, gouts.creux) : "") : "")
        + `<div class="fe-t">${AJOUTS_F.map(k => `<button data-k="${k}" title="${esc(FormesBanque.CLES[k].nom)}" aria-label="${esc(FormesBanque.CLES[k].nom)}">${minis[k] || (minis[k] = Formes.dessin(FormesBanque.forme(k)))}</button>`).join("")}</div>`
        + `<div class="fe-l">${B_("banque", "Toute la banque…", "Les 321 formes, et les tiennes")}${B_("svg", "Un dessin SVG…", "Un fichier SVG devient un contour ; on peut aussi en coller un")}${pour === "libre" ? B_("calque", "Image à décalquer…", "Une image posée sous le dessin, pour en suivre les bords") : ""}</div>${calque_ ? C_("calque", "Image à décalquer", 5, 100, Math.round(calque_.o * 100)) + `<div class="fe-l">${B_("otecalque", "Retirer l'image")}</div>` : ""}</section>`;
    }
    const minis = {};
    function blocPiece() {             // quelle pièce du dessin est en main ; ou celle qu'on y ajoute
      if (pour !== "piece" || non || !PC) return "";
      if (neuveP) return `<section><h4>Une pièce de plus</h4><div class="sy-segs">${B_("neuvePlein", "Une surface", "Un contour rempli", ` class="${neuveP === "plein" ? "on" : ""}"`)}${B_("neuveTrait", "Un trait", "Une ligne, qui peut rester ouverte", ` class="${neuveP === "trait" ? "on" : ""}"`)}</div><p class="sy-petit">À dessiner avec la plume, le crayon ou une forme toute faite. Elle prend la couleur du dessin ; le volet de droite la change.</p><div class="fe-l">${B_("neuveNon", "Laisser tomber")}</div></section>`;
      const c = Dessins.changee(PC.i); return `<section><div class="ds-ou">${B_("pieceAvant", "‹", "La pièce d'avant", PC.N > 1 ? "" : " disabled")}<b>${PC.N > 1 ? `Pièce ${PC.n} sur ${PC.N}` : "Une seule pièce"}</b>${B_("pieceApres", "›", "La pièce d'après", PC.N > 1 ? "" : " disabled")}</div><div class="fe-l">${B_("pieceNeuve", "＋ Une pièce de plus", "Dessiner une pièce nouvelle dans ce dessin")}${c === "neuve" ? B_("origineP", "Retirer cette pièce") : c ? B_("origineP", "↺ Son tracé d'origine", "Reprendre le tracé que le site lui donnait") : ""}</div>${PC.pose ? '<p class="sy-petit">Le site fait bouger ce dessin. Dès qu\'une pièce y change, il s\'arrête dans cette pose.</p>' : ""}</section>`;
    }
    function blocFin() {
      if (pour === "piece") return non || neuveP ? "" : `<section class="fe-fin"><div class="sy-actes">${B_("garde", "Garder dans mes formes")}${B_("libre", "En faire une forme libre", "Une copie à part, qui ne change plus ce dessin")}${B_("fichier", "Enregistrer en SVG…")}</div></section>`;
      if (pour === "objet") return non ? "" : `<section class="fe-fin"><div class="sy-actes">${B_("garde", "Garder dans mes formes")}${B_("libre", "En faire une forme libre", "Une copie à part, qui ne change plus cet objet")}${B_("fichier", "Enregistrer en SVG…")}${(geoDe(sel) || {}).forme ? B_("sans", "Retirer la découpe", "L'objet redevient entier") : ""}</div></section>`;
      const { l } = Formes.cibles();
      return `<section class="fe-fin"><h4>Cette forme</h4><input type="text" data-f="nom" value="${esc(nom)}" maxlength="60" aria-label="Nom de la forme"><div class="fe-2">${N_("cl", "Cadre, largeur", Math.round(T.l), { min: 10, max: 4000 })}${N_("ch", "Cadre, hauteur", Math.round(T.h), { min: 10, max: 4000 })}</div><div class="sy-actes">${B_("pose", "Poser sur la page", "", ' class="fort"')}${B_("boite", "Poser en boîte conteneur", "Ce qu'on y glisse bouge avec elle")}${B_("donne", l.length > 1 ? `La donner aux ${l.length} objets choisis` : "La donner à l'objet choisi", l.length ? "Elle s'étire à sa mesure" : "Choisir d'abord un objet dans la page", l.length ? "" : " disabled")}${idM ? B_("enregistre", "Enregistrer dans mes formes", "Remplace celle qu'on avait gardée") + B_("garde", "En garder une copie") : B_("garde", "Garder dans mes formes")}${B_("fichier", "Enregistrer en SVG…")}${mcx().length ? B_("recommence", "Recommencer", "Une page blanche. « Annuler » rend ce dessin") : ""}</div></section>`;
    }
    function peintFiche() {
      if (fini) return; if (appui) { peindre = true; return; }      // un bouton est enfoncé : le repeindre maintenant ferait perdre le clic
      const h = non ? `<p class="sy-petit">${esc(non)}</p>` : blocPiece() + (entiers().length ? blocMorceaux() + blocPoints() : blocPoints() + blocMorceaux()) + blocTout() + blocAjoute() + blocFin(); if (h === dernierF) return; dernierF = h;
      const a = Dd.activeElement, k = a && F.contains(a) && a.dataset.f, haut_ = F.scrollTop; F.innerHTML = h; F.scrollTop = haut_; if (k) { const i = F.querySelector(`[data-f="${k}"]${a.type === "number" ? '[type="number"]' : ""}`); if (i) i.focus({ preventScroll: true }); }
    }
    function peintHaut() {
      const libre = pour === "libre", dessin = Dessins.estDessin(sel && trouve(sel)), onglet = (k, t) => `<button role="tab" data-va="${k}" class="${pour === k ? "on" : ""}" aria-selected="${pour === k}">${t}</button>`, b = (k, t, titre, on, plus) => `<button data-fe="${k}" title="${esc(titre)}" aria-label="${esc(titre)}" class="${on ? "on" : ""}"${plus || ""}>${t}</button>`;
      const h = `<div class="sy-segs" role="tablist">${dessin || pour === "piece" ? onglet("piece", "Pièce du dessin") : ""}${onglet("objet", dessin ? "Sa découpe" : "Objet choisi")}${onglet("libre", "Forme libre")}</div><b class="fe-nom">${esc(libre ? nom : non ? "" : nomDe(trouve(sel)))}</b>`
        + `<span class="fe-g">${b("annule", "↶", "Annuler (⌘Z)", false, (libre ? U.pile.length : Fil.prochaine(true)) ? "" : " disabled")}${b("retablis", "↷", "Rétablir (⇧⌘Z)", false, (libre ? U.avenir.length : Fil.prochaine(false)) ? "" : " disabled")}</span>`
        + `<label title="Une grille, en pixels, où les points se posent">Grille <select data-f="grille">${[0, 5, 10, 20, 50, 100].map(v => `<option value="${v}"${v === gouts.grille ? " selected" : ""}>${v ? v + " px" : "non"}</option>`).join("")}</select></label>${b("aimant", "Aimant", "Les points s'alignent sur le cadre et sur les autres points (⌘ en glissant : non)", gouts.aimant)}${libre ? "" : b("image", pour === "piece" ? "Dessin" : "Image", pour === "piece" ? "Voir le reste du dessin sous la pièce" : "Voir l'image ou le fond de l'objet sous sa forme", gouts.image)}`
        + `<span class="fe-g">${b("moinsz", "−", "Zoom arrière")}${b("ajustez", `<span class="fe-pc">${Math.round(vue.z * 100)} %</span>`, "Tout voir (⌘0)")}${b("plusz", "+", "Zoom avant")}</span>`;
      if (h !== haut.__h) { haut.__h = h; haut.innerHTML = h; }
    }
    function prend(o) { if (plume && o !== "plume") plume = null; outilF = o; survole = null; W.querySelectorAll("[data-outil]").forEach(b => { b.classList.toggle("on", b.dataset.outil === o); b.setAttribute("aria-pressed", String(b.dataset.outil === o)); }); aide(); dessine(); peintFiche(); }

    /* ---------- les écoutes ---------- */
    W.addEventListener("pointerdown", () => { appui = true; }, true);
    const relache = () => setTimeout(() => {
      const dedans = appui; appui = false; if (fini) return; if (peindre) { peindre = false; peintFiche(); }
      const a = Dd.activeElement; if (dedans && Dd.hasFocus() && (!W.contains(a) || a.tagName === "BUTTON")) scn.focus({ preventScroll: true });      // Safari ne donne pas la main au bouton qu'on clique : sans ça, le clavier n'irait plus au dessin
    }, 0); Dd.addEventListener("pointerup", relache, true); Dd.addEventListener("pointercancel", relache, true);
    W.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
      if (d.outil) prend(d.outil); else if (d.va) { if (d.va !== pour) va(d.va); } else if (d.fe) FAITS[d.fe](); else if (d.al) aligne(d.al); else if (d.k) ajoute(FormesBanque.forme(d.k), FormesBanque.CLES[d.k].nom);
      else if (d.m != null) { const l = rangsDe([+d.m]), tous = l.every(i => ch.includes(i)); ch = ev.shiftKey || ev.metaKey || ev.ctrlKey ? (tous ? ch.filter(i => !l.includes(i)) : [...new Set(ch.concat(l))]) : l; if (outilF !== "choix") prend("choix"); dessine(); peintFiche(); }
    });
    function regle(i, fini_) {         // une case du volet ; fini_ : elle est validée
      const k = i.dataset.f, v = i.type === "checkbox" ? i.checked : parseFloat(i.value);
      if (k === "nom") { nom = i.value.trim() || "Ma forme"; if (fini_) { noteU(); peintHaut(); } return; } if (k === "grille") { gouts.grille = +i.value; noteGouts(); dessine(); return; } if (k === "angle") { if (v > 0) angle_ = v; return; } if (k === "bord") { if (v > 0) { if (pour === "piece") bordP = Math.min(400, v); else { gouts.bord = Math.min(400, v); noteGouts(); } } return; }
      if (k === "etoile") { gouts.etoile = v; noteGouts(); peintFiche(); return; } if (k === "calque") { if (calque_ && isFinite(v)) { calque_.o = v / 100; dessine(); } return; }
      const jumelle = F.querySelector(`[data-f="${k}"][type="${i.type === "range" ? "number" : "range"}"]`); if (jumelle && isFinite(v)) jumelle.value = v;
      if (k === "n" || k === "creux") { if (isFinite(v)) { gouts[k] = v; if (fini_) { noteGouts(); peintFiche(); } } return; }
      if (!isFinite(v)) { if (fini_) { champ = null; dernierF = ""; peintFiche(); } return; }
      if (!champ || champ.k !== k) champ = { k, B: copie(T), b: cadreT(), ch: ch.slice() };      // tout un glissé sur la case part de la même forme
      const B = champ.B, n = copie(B), l = champ.ch;
      if (k === "r") { if (v > 0) n.r = borne(v, 0, 100); else delete n.r; morceauxForme(n).forEach(P => P.forEach((p, j) => { if (!estCourbe(p)) P[j] = p.slice(0, 2); })); }
      else if (k === "trm" || k === "trn") { if (v > 0) n[k] = v; else delete n[k]; }
      else if (k === "arr") l.forEach(j => { const o = ouPoint(n, j); if (o && !estCourbe(o.P[o.j])) o.P[o.j] = [o.P[o.j][0], o.P[o.j][1], borne(v, 0, 100)]; });
      else if (k === "x" || k === "y") l.forEach(j => { const p = lePoint(n, j), a = k === "x" ? 0 : 1; if (p) { const d = v / (a ? T.h : T.l) * 100 - p[a]; deplacePoint(p, a ? 0 : d, a ? d : 0); } });
      else if (champ.b && /^b[xylh]$/.test(k)) { const b = champ.b, c = k[1]; transforme(n, l, (x, y) => c === "x" ? [x + v - b.x, y] : c === "y" ? [x, y + v - b.y] : c === "l" ? [b.x + (x - b.x) * Math.max(1, v) / (b.l || 1), y] : [x, b.y + (y - b.y) * Math.max(1, v) / (b.h || 1)]); }
      else if (k === "cl" || k === "ch") { n[k[1]] = borne(v, 10, 4000); if (B.p.length) poseM(n, G.changeTout(G.enPixels(B), (x, y) => [centieme(x / n.l * 100), centieme(y / n.h * 100)])); }      // le cadre change, le dessin reste
      change(n); if (fini_) { champ = null; range_(); if (vue.auto && /^c[lh]$/.test(k)) { ajusteVue(); dessine(); } }
    }
    W.addEventListener("input", ev => { if (ev.target.dataset.f && ev.target.tagName !== "SELECT" && ev.target.type !== "checkbox") regle(ev.target); });
    W.addEventListener("change", ev => {
      const i = ev.target; if (i.dataset.f) { regle(i, true); return; } if (i.type !== "file") return; const x = i.files[0]; i.value = ""; if (!x) return;
      if (i.dataset.pour === "calque") { calque_ = { u: URL.createObjectURL(x), o: .5 }; sigI = "-"; peintFiche(); dessine(); } else x.text().then(t => ajoute(Formes.duSvg(t), x.name.replace(/\.svg$/i, ""))).catch(e => parle("Pas ouvert : " + e.message));
    });
    W.addEventListener("dblclick", ev => { const i = ev.target.closest(".fo-r"); if (!i || !/^(arr|r|trm)$/.test(i.querySelector("input").dataset.f)) return; const a = i.querySelector("input"); a.value = 0; regle(a); regle(a, true); });      // retour à zéro, comme dans le volet de droite
    const dansCase = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !/^(range|checkbox)$/.test(e.type);
    W.addEventListener("keydown", ev => {
      const cmd = ev.metaKey || ev.ctrlKey, k = ev.key.toLowerCase(), fait = fn => { ev.preventDefault(); fn(); };
      if (dansCase(ev.target)) { if (k === "enter" || k === "escape") fait(() => { ev.target.blur(); scn.focus({ preventScroll: true }); }); return; }
      if (cmd && k === "z") return fait(() => annule(ev.shiftKey)); if (cmd && k === "a") return fait(FAITS.tous); if (cmd && k === "d") return fait(() => { if (entiers().length) FAITS.double(); });
      if (cmd && (k === "=" || k === "+")) return fait(FAITS.plusz); if (cmd && k === "-") return fait(FAITS.moinsz); if (cmd && k === "0") return fait(FAITS.ajustez); if (cmd || ev.altKey) return;
      if (k === " " && ev.target.tagName !== "BUTTON") return fait(() => { if (!espace) { espace = true; scn.style.cursor = "grab"; } });
      if (k === "escape") return fait(() => { if (plume) { plume = null; aide(); peintDessus(); } else if (outilF !== "choix") prend("choix"); else if (ch.length) FAITS.aucun(); });
      if (k === "enter" && plume) return fait(() => fermePlume(auTrait()));
      if (k === "backspace" || k === "delete") return fait(() => { if (plume) annule(); else retire(ch); });
      const pas = (ev.shiftKey ? 10 : 1) * (pour === "piece" ? Math.min(1, Math.max(T.l, T.h) / 200) : 1), d = { arrowleft: [-pas, 0], arrowright: [pas, 0], arrowup: [0, -pas], arrowdown: [0, pas] }[k];
      if (d && ch.length && !non && ev.target.type !== "range") return fait(() => { const n = copie(T); ch.forEach(i => deplacePoint(lePoint(n, i), d[0] / T.l * 100, d[1] / T.h * 100)); fais(n); });
      const o = OUTILS_F.find(x => x[2].toLowerCase() === k); if (o && !ev.shiftKey) fait(() => prend(o[0]));
    });
    W.addEventListener("keyup", ev => { if (ev.key === " " && espace) { espace = false; scn.style.cursor = ""; } });
    const morceauxChoisis = () => { const M = mcx(), e = entiers(); return e.length ? G.fige(poseM(Object.assign(copie(T), { trm: 0 }), copie(e.map(m => M[m])))) : null; };
    W.addEventListener("copy", ev => { if (dansCase(ev.target)) return; const M = morceauxChoisis(); if (!M) return; ev.preventDefault(); presse = M; const n = G.enCadre(M); ev.clipboardData.setData("text/plain", `<svg ${NS} viewBox="0 0 ${n.l} ${n.h}"><path fill-rule="evenodd" d="${G.chemin(n, n.l, n.h)}"/></svg>`); parle(M.length > 1 ? `${M.length} morceaux copiés` : "Copié"); });
    W.addEventListener("cut", ev => { if (dansCase(ev.target) || !entiers().length) return; const M = morceauxChoisis(); ev.preventDefault(); presse = M; ev.clipboardData.setData("text/plain", ""); FAITS.oteM(); });
    W.addEventListener("paste", ev => {
      if (dansCase(ev.target) || non) return; const t = ev.clipboardData.getData("text/plain") || "";
      if (presse && (!/<svg[\s>]/i.test(t) || t.length < 1 || ev.shiftKey)) { ev.preventDefault(); colleM(presse); }
      else if (/<svg[\s>]/i.test(t)) { ev.preventDefault(); if (presse && t.startsWith(`<svg ${NS} viewBox="0 0 ${G.enCadre(presse).l} `)) colleM(presse); else try { ajoute(Formes.duSvg(t), "Dessin collé"); } catch (e) { parle("Pas collé : " + e.message); } }
    });
    const colleM = M_ => { const M = pour === "piece" ? M_ : M_.filter(P => P.length > 2).map(P => G.marque(P.slice(), false)); if (!M.length) return; const n = copie(T), a = mcx(), d = a.length ? 16 : 0; poseM(n, a.concat(enPc(G.deplace(M, d, d)))); presse = G.deplace(M, d, d); T = n; ch = rangsDe(M.map((P, i) => a.length + i)); range_(); };
    scn.addEventListener("dragover", ev => { ev.preventDefault(); });
    scn.addEventListener("drop", ev => { const x = [...(ev.dataTransfer.files || [])].find(y => /svg/.test(y.type) || /\.svg$/i.test(y.name)); if (!x) return; ev.preventDefault(); ev.stopPropagation(); x.text().then(t => ajoute(Formes.duSvg(t), x.name.replace(/\.svg$/i, ""))).catch(e => parle("Pas ouvert : " + e.message)); });
    const taille = new Fn.ResizeObserver(() => { W.classList.toggle("etroit", W.clientWidth < 760); if (vue.auto) ajusteVue(); dessine(); }); taille.observe(scn);      // le guetteur de sa propre fenêtre
    R.addEventListener("atelier-ferme", () => { fini = true; taille.disconnect(); clearTimeout(parle.t); Dd.removeEventListener("pointerup", relache, true); Dd.removeEventListener("pointercancel", relache, true); ici = null; });

    try { const j = localStorage.getItem(BROUILLON), a = j && JSON.parse(j), t = a && a[0] && (a[0].p.length ? Formes.propre(a[0]) : vide(a[0].l, a[0].h)); if (t) U.d = JSON.stringify([t, String(a[1] || "Ma forme"), String(a[2] || "")]); } catch (e) {}      // le dessin libre, là où on l'avait laissé
    const reprend = (t, n, id) => { if (pour !== "libre") va("libre"); T = t; nom = n; idM = id; ch = []; plume = null; range_(); ajusteVue(); dessine(); };
    prend("choix");
    return {
      R, suit, ajoute, annule, actif: () => Dd.hasFocus() && (Dd !== document || R.contains(Dd.activeElement)), etat: () => ({ T, ch: ch.slice(), pour, outil: outilF, vue, nom, idM, non, plume }), prend, E, fais: k => FAITS[k](),
      vise(o) {
        if (o.piece) va("piece"); else if (o.objet) va("objet"); else if (o.neuve) reprend(vide(), "Ma forme", ""); else if (o.tr) { const t = Formes.propre(copie(o.tr)); delete t.de; reprend(t, o.nom || "Ma forme", o.id || ""); } else va(o.libre || pour === "libre" ? "libre" : pour);
        scn.focus({ preventScroll: true });
      },
    };
  }

  /* Annuler et Rétablir, venus des menus de l'appli Mac : dans cette fenêtre, ils défont le dessin libre ; ailleurs, la page. */
  const page_ = window.atelier, menu_ = (sens, refaire) => () => {
    if (!ici || !ici.actif()) return page_[sens]();
    const d = ici.R.ownerDocument, a = d.activeElement;
    if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(range|checkbox)$/.test(a.type)) d.execCommand(refaire ? "redo" : "undo"); else ici.annule(refaire);
  };
  window.atelier = Object.assign({}, page_, { annuler: menu_("annuler", false), retablir: menu_("retablir", true) });
  return { ouvre, suit: () => { if (ici) ici.suit(); }, ici: () => ici };
})();
