/* Origami Atelier : le diaporama d'un fond (rubrique « Fond », Image de fond) : plusieurs images se suivent derrière une section, une boîte, une forme ou toute la page.
   c.dia = { l: [{ s: l'image, x, y: son cadrage en %, n: [l, h] ses dimensions, pour le zoom }…] (celles qui suivent c.bgi, la première), t: le passage (PASSAGES),
   d: combien de temps chacune reste (s), f: combien de temps dure le passage (s), m: le mouvement de chacune (MOUVEMENTS), k: sa force (%),
   h: dans le désordre, p: en pause sous la souris, tel: false : pas sur le téléphone }.
   Les images vont dans le calque <mep-b> des fonds qui restent en place (cssFondFixe, moteur.js ; mepFixes, applique.js), une par <b> ; le voile et les textures par-dessus.
   Chacune suit la même suite d'étapes, décalée d'un rang : elle arrive au-dessus (plan 2), passe dessous (plan 1) quand la suivante arrive, et ne s'efface qu'une fois
   couverte : on ne voit jamais le fond à travers deux images à moitié là. Le départ : plus-diapo-vit.js. */
"use strict";
const PASSAGES_DIA = {                 // [nom, d'où l'image arrive, où elle en est une fois là]
  fondu: ["Fondu", "opacity:0", "opacity:1"], net: ["D'un coup", "", ""], glisse: ["De la droite", "transform:translateX(100%)", "transform:none"], monte: ["Du bas", "transform:translateY(100%)", "transform:none"],
  volet: ["Volet", "clip-path:inset(0 0 0 100%)", "clip-path:inset(0 0 0 0)"], biais: ["En biais", "clip-path:polygon(135% 0,135% 0,135% 100%,100% 100%)", "clip-path:polygon(0 0,135% 0,135% 100%,-35% 100%)"],
  cercle: ["Cercle", "clip-path:circle(0% at 50% 50%)", "clip-path:circle(75% at 50% 50%)"], zoom: ["En grand", "opacity:0;transform:scale(1.3)", "opacity:1;transform:scale(1)"], pli: ["Pli", "clip-path:polygon(50% 0,50% 0,50% 100%,50% 100%)", "clip-path:polygon(0 0,100% 0,100% 100%,0 100%)"],
};
const MOUVEMENTS_DIA = { avance: "Elles s'approchent", recule: "Elles s'éloignent", tour: "L'une puis l'autre", cote: "Elles glissent de côté" };
const aDia = c => !!(c && c.bgi && !c.bgtexte && c.dia && (c.dia.l || []).some(x => x && x.s));
const diaDuree = D => { const d = Math.max(1, Math.min(60, +D.d || 6)); return { d, f: D.t === "net" ? 0.01 : Math.max(0.2, Math.min(d * 0.8, +D.f || 1.5)) }; };
function cssDia(s, c, fixe) {          // le calque des images : la première est celle du fond (c.bgi)
  const D = c.dia, l = D.l.filter(x => x && x.s), n = l.length + 1, { d, f } = diaDuree(D), T = +(n * d).toFixed(3), pc = v => +(v / T * 100).toFixed(4) + "%", P_ = PASSAGES_DIA[D.t] || PASSAGES_DIA.fondu, sec = v => +v.toFixed(3) + "s";
  const seule = x => declFond(Object.assign({}, c, { deg: null, bg: null, tex: null, voile: null, bga: fixe ? "calque" : null, sv: null }, x)), i = `${s}>mep-b>i:nth-child(1)`, opq = /opacity/.test(P_[1]);
  let r = `${i}>b:nth-child(1){${seule({})}}` + l.map((x, k) => `${i}.va>b:nth-child(${k + 2}){${seule({ bgi: x.s, bgx: x.x, bgy: x.y, bgn: x.n ? { s: x.s, w: x.n[0], h: x.n[1] } : null })}}`).join("");
  const suite = `0%{${P_[1]}${opq ? "" : ";opacity:1"};z-index:2;animation-timing-function:cubic-bezier(.45,.05,.3,1)}${pc(f)}{${P_[2]}${opq ? "" : ";opacity:1"}}${pc(d)}{z-index:2}${pc(d + 0.002)}{z-index:1}${pc(d + f)}{${P_[2]}${opq ? "" : ";opacity:1"};z-index:1}${pc(d + f + 0.002)},to{${P_[2] ? P_[2].replace(/opacity:1;?/, "") + ";" : ""}opacity:0;z-index:0}`.replace(/\{;/g, "{").replace(/;;/g, ";");
  const noms = [["mepd-" + hashTexte(suite), suite]], k = 1 + Math.max(2, Math.min(50, +D.k || 12)) / 100, fin = pc(d + f), cote = ((k - 1) * 50).toFixed(2);
  const mvt = { avance: [`0%{scale:1}${fin},to{scale:${k}}`], recule: [`0%{scale:${k}}${fin},to{scale:1}`], cote: [`0%{scale:${k};translate:${cote}% 0}${fin},to{scale:${k};translate:-${cote}% 0}`, `0%{scale:${k};translate:-${cote}% 0}${fin},to{scale:${k};translate:${cote}% 0}`] };
  mvt.tour = [mvt.avance[0], mvt.recule[0]]; const M = mvt[D.m]; if (M) M.forEach(x => noms.push(["mepd-" + hashTexte(x), x]));
  const anime = q => [noms[0]].concat(M ? [noms[1 + q % M.length]] : []).map(x => `${x[0]} ${sec(T)} linear calc(var(--mepd-r,0)*${sec(d)} - ${sec(f)}) infinite`).join(",");
  const qui = `:is(html:not(.mep-edit) ${s}>mep-b>i.va,${s}>mep-b>i.joue)>b`, pair = M && M.length > 1;
  let va = `${qui}{animation:${anime(0)}}` + (pair ? `${qui}:nth-child(even){animation:${anime(1)}}` : "") + (D.p ? `${s}:hover>mep-b>i>b{animation-play-state:paused!important}` : "");
  r += `@media (prefers-reduced-motion:no-preference)${D.tel === false ? " and (min-width:761px)" : ""}{${va}}` + noms.map(x => `@keyframes ${x[0]}{${x[1]}}`).join("");
  return r;
}
const diaSort = c => Object.assign({ u: c.dia.l.filter(x => x && x.s).map(x => x.s) }, c.dia.h ? { h: 1 } : {}, c.dia.tel === false ? { t: 0 } : {});      // ce que la page en reçoit (mepDiapo)

/* ---------- le volet ---------- */
const Diapo = (() => {
  let vue = { s: "", k: 0 }, joue = "";   // l'image qu'on regarde dans l'éditeur (son rang ; 0 : la première)
  const cibles = () => (sels.length ? sels : [sel]).filter(Boolean), fini = () => { rendu(); valide(); peint(); }, D_ = () => ((P.el[sel] || {}).c || {}).dia || {}, liste = () => D_().l || [];
  const rangDe = () => (vue.s === sel && vue.k <= liste().length ? vue.k : 0);
  const chaque = f => { cibles().forEach(s => { const c = itemDe(s, true).c, d = c.dia = c.dia || {}; d.l = d.l || []; f(d, c); if (!d.l.length) delete c.dia; }); fini(); };
  const va = (e, a, corps) => corps || (e && /^(MEP-S|SECTION|HEADER|FOOTER|MAIN)$/.test(e.tagName)) || (a && !/^(texte|bouton|ligne|separateur|image|video)$/.test(a.type) && e.tagName === "MEP-A");      // les objets où mepFixes sait poser son calque
  const boiteDe = s => { const e = s && trouve(s); return e && [...e.children].map(x => x.tagName === "MEP-B" && x.firstElementChild).find(x => x && x.classList.contains("dia")); };
  function montre() {                  // dans l'éditeur, l'image choisie dans le volet se voit sur la page, le temps qu'on règle son cadrage
    if (!doc) return; const k = mode === "edit" && vue.s && vue.s === sel && sels.length < 2 ? rangDe() : 0, ici = k ? boiteDe(sel) : null; if (joue && (mode !== "edit" || joue !== sel)) arrete();
    doc.querySelectorAll("mep-b>i.dia").forEach(b => [...b.children].forEach((x, i) => x.classList.toggle("vu", b === ici && i === k)));
  }
  function voir() {                    // « Voir » : il passe une fois en entier, sans quitter l'éditeur
    const s = sel, b = boiteDe(s); if (!b) return; if (joue) return arrete(); const { d } = diaDuree(D_()); joue = s; b.classList.add("joue");
    clearTimeout(voir.t); voir.t = setTimeout(arrete, d * (liste().length + 1) * 1000 + 300); const t = panneau.querySelector('[data-act="diaVoir"]'); if (t) t.textContent = "■ Arrêter";
    if (win.matchMedia("(prefers-reduced-motion:reduce)").matches) dit("Ton ordinateur demande de réduire les animations : le diaporama ne bouge pas ici");
  }
  function arrete() { clearTimeout(voir.t); joue = ""; if (doc) doc.querySelectorAll("mep-b>i.joue").forEach(b => b.classList.remove("joue")); const t = panneau.querySelector('[data-act="diaVoir"]'); if (t) t.textContent = "▶ Voir"; montre(); }
  function mesure(src) { const i = new win.Image(), pour = win; i.onload = () => { if (win !== pour) return; let neuf = 0; for (const k in P.el) ((((P.el[k] || {}).c || {}).dia || {}).l || []).forEach(x => { if (x.s === src && !x.n) { x.n = [i.naturalWidth, i.naturalHeight]; neuf = 1; } }); if (neuf) Fil.muet(rendu); }; i.src = src; }      // ses dimensions : le zoom en a besoin (tailleZoomee, moteur.js)
  function dessin(t) { const P_ = PASSAGES_DIA[t], mi = { fondu: "opacity:.5", net: "clip-path:inset(0 0 0 50%)", glisse: "transform:translateX(45%)", monte: "transform:translateY(45%)", volet: "clip-path:inset(0 0 0 45%)", biais: "clip-path:polygon(62% 0,100% 0,100% 100%,32% 100%)", cercle: "clip-path:circle(32% at 50% 50%)", zoom: "opacity:.6;transform:scale(1.25)", pli: "clip-path:inset(0 28%)" }[t]; return P_ && `<b style="overflow:hidden;position:relative;background:#4d4373"><i style="position:absolute;inset:0;width:auto;height:auto;background:linear-gradient(135deg,#c9beff,#8f6bff);${mi}"></i></b>`; }
  function volet(c, corps) {           // sous « Image de fond » ; corps : derrière toute la page
    const D = c.dia || {}, l = [{ s: c.bgi }].concat(D.l || []), k = rangDe(), n = l.length;
    const tete = sous("Diaporama") + `<div class="dia-l">${l.map((x, i) => n > 1 || i ? `<button data-act="diaVue" data-v="${i}" class="${i === k ? "on" : ""}" title="${i ? `Image ${i + 1} : la voir et régler son cadrage` : "La première : l'image de fond"}" aria-pressed="${i === k}"><img src="${esc(apercu(x.s))}" alt="Image ${i + 1}"><span>${i + 1}</span></button>` : "").join("")}<button data-act="diaPlus" class="plus" title="Les images qui suivront la première">＋ ${n > 1 ? "" : "Ajouter des images, qui se suivent toutes seules…"}</button></div>`;
    if (n < 2) return tete;
    const F = diaDuree(D);
    return tete + (k ? `<div class="outils">${bouton("diaAvant", "◂ Avant")}${bouton("diaApres", "Après ▸", k === n - 1 ? " disabled" : "")}${bouton("diaChange", "Changer…")}${bouton("diaRetire", "Retirer")}</div>${num("Cadrage ↔", `c.dia.l.${k - 1}.x`, { min: 0, max: 100, u: "%", ph: 50 })}${num("Cadrage ↕", `c.dia.l.${k - 1}.y`, { min: 0, max: 100, u: "%", ph: 50 })}` : `<p class="petit">Cliquer sur une image de la suite : la voir ici, la cadrer, la déplacer, la retirer.</p>`)
      + `<div class="outils">${bouton("diaVoir", joue === sel ? "■ Arrêter" : "▶ Voir")}</div>`
      + repli("dia-passage", "Comment elles se suivent", Allure.tuiles("diaPasse", Object.keys(PASSAGES_DIA).map(t => [t, PASSAGES_DIA[t][0], dessin(t)]), PASSAGES_DIA[D.t] ? D.t : "fondu", " al-petits")
        + num("Chacune reste", "c.dia.d", { min: 1, max: 30, pas: 0.5, u: "s", ph: 6 }) + (D.t === "net" ? "" : num("Le passage dure", "c.dia.f", { min: 0.2, max: 8, pas: 0.1, u: "s", ph: 1.5 })) + choix("Pendant ce temps", "c.dia.m", [["", "Elles ne bougent pas"]].concat(Object.keys(MOUVEMENTS_DIA).map(q => [q, MOUVEMENTS_DIA[q]])), true) + (D.m ? num("Mouvement", "c.dia.k", { min: 2, max: 50, u: "%", ph: 12 }) : "")
        + coche("c.dia.h", "Dans le désordre, à chaque visite") + coche("c.dia.p", "En pause sous la souris") + coche("c.dia.tel", "Sur le téléphone aussi", true), true)
      + `<p class="petit">Une image reste ${String(F.d).replace(".", ",")} s, tout le tour dure ${String(+(F.d * n).toFixed(1)).replace(".", ",")} s. Qui demande à son ordinateur de réduire les animations ne voit que la première.${corps ? " Derrière toute la page, le diaporama reste à l'écran pendant qu'elle défile." : ""}</p>`;
  }
  const FAITS = {
    diaVue: ev => { const k = +ev.currentTarget.dataset.v; if (joue) arrete(); vue = { s: sel, k: vue.s === sel && vue.k === k ? 0 : k }; peint(); montre(); },
    diaPlus: () => choisirPhoto(srcs => { const l = [].concat(srcs).filter(Boolean); if (!l.length) return; chaque((d, c) => { const r = l.slice(); if (!c.bgi) c.bgi = r.shift(); r.forEach(s => d.l.push({ s })); }); l.forEach(mesure); vue = { s: sel, k: 0 }; montre(); }, true),
    diaChange: () => { const k = rangDe(); choisirPhoto(src => { chaque(d => { if (d.l[k - 1]) d.l[k - 1] = { s: src }; }); mesure(src); montre(); }); },
    diaRetire: () => { const k = rangDe(); chaque(d => d.l.splice(k - 1, 1)); vue = { s: sel, k: 0 }; peint(); montre(); },
    diaAvant: () => bouge(-1), diaApres: () => bouge(1),
    diaPasse: ev => { const v = ev.currentTarget.dataset.v; chaque(d => { if (v === "fondu") delete d.t; else d.t = v; }); if (joue) arrete(); voir(); },
    diaVoir: () => voir(),
  };
  function bouge(sens) {               // un cran plus tôt, un cran plus tard ; la deuxième qui recule devient l'image de fond, la première
    const k = rangDe(); if (!k) return;
    chaque((d, c) => {
      const i = k - 1, j = i + sens; if (!d.l[i] || j >= d.l.length) return;
      if (j >= 0) { const x = d.l[i]; d.l[i] = d.l[j]; d.l[j] = x; return; }
      const x = d.l[0], v = { s: c.bgi }; if (c.bgx != null) v.x = c.bgx; if (c.bgy != null) v.y = c.bgy; if (c.bgn && c.bgn.s === c.bgi) v.n = [c.bgn.w, c.bgn.h]; d.l[0] = v;
      c.bgi = x.s; ["x", "y"].forEach(q => { if (x[q] == null) delete c["bg" + q]; else c["bg" + q] = x[q]; }); delete c.bgn;
    });
    vue = { s: sel, k: k + sens }; peint(); montre();
  }
  return { volet, va, montre, arrete, FAITS, rangDe };
})();
