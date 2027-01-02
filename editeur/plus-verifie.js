/* Origami Atelier : « Vérifier le site ». La fenêtre passe les pages en revue, à la largeur d'un ordinateur puis d'un téléphone, et dit ce qu'un visiteur trouverait cassé ou gênant :
   un lien qui ne mène nulle part, une image sans description, floue ou lourde, un texte qui se lit mal, trop petit, coupé, ou posé sur un autre, une page sans titre… Chaque ligne mène à
   l'objet ; ce qui se règle d'un mot se règle dans la fenêtre. Rien ne change sur la page ouverte : chaque page est refaite, avec ses réglages en cours, dans un cadre hors de l'écran (monte).
   Une règle de plus : une entrée dans REGLES, et un appel à note() dans lis(). Ce qu'on choisit d'ignorer est retenu sur cet ordinateur (localStorage « mep-verifie »). */
"use strict";
const Verifie = (() => {
  const LARGES = { d: [1280, 860], m: [390, 780] }, CLE = "mep-verifie";
  const REGLES = {                     // gravité (2 : à corriger, 1 : à voir), titre
    mort: [2, "Un lien vers une page qui n'existe pas"], ancre: [2, "Un lien vers un endroit qui n'existe pas"], fen: [2, "Un lien vers une fenêtre supprimée"], vide: [2, "Un lien qui ne mène nulle part"], incomplet: [2, "Un lien incomplet"], exemple: [2, "Un lien d'exemple"],
    bouche: [2, "Un texte d'exemple est resté"], absente: [2, "Une image qui ne s'affiche pas"], lit: [2, "Un texte qui se lit mal"], dehors: [2, "Un texte coupé par le bord"], dessus: [2, "Deux textes l'un sur l'autre"], cote: [2, "La page glisse de côté"],
    alt: [1, "Une image sans description"], floue: [1, "Une image floue"], lourde: [1, "Une image lourde"], petit: [1, "Un texte très petit"], doigt: [1, "Un bouton difficile à toucher"], creux: [1, "Une section vide"], h1: [1, "Pas de grand titre"],
    titre: [1, "Pas de titre à elle"], desc: [1, "Pas de description"], jumeau: [1, "Le même titre qu'une autre page"], seule: [1, "Aucun lien n'y mène"],
  };
  let R = null, tout = false, L = [], tour = 0, occupe = "", court_ = false, horloge = 0, defait = null, ignorees = {}, montre = false, vues = new Set();
  try { ignorees = JSON.parse(localStorage.getItem(CLE) || "{}") || {}; } catch (e) {}
  const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(ignorees)); } catch (e) {} }, pause = ms => new Promise(f => setTimeout(f, ms));
  const cle_ = (x, f) => [version, f, x.r, x.s, x.x || ""].join("|"), nomme = x => cle_(x, x.fs ? "*" : x.f), tue = x => ignorees[cle_(x, "*")] || ignorees[cle_(x, x.f)], court = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t; };

  /* ---------- une page, refaite hors de l'écran ---------- */
  function dedans(d, w, fn) { const a = doc, b = win; doc = d; win = w; try { return fn(); } finally { doc = a; win = b; } }      // les outils de l'éditeur lisent la page ouverte : le temps d'un appel, c'est celle-ci
  function sortieDe(f) { const a = page, z = zonesSans; try { page = f; const p = lisPage(); return { p, out: Object.assign(provisoire(compile(p.el, p.aj, p.ord, p.sec, p.cop)), { ici: f }) }; } finally { page = a; zonesSans = z; } }
  function gele(d, w) {                // tout à sa place d'arrivée, et ce qui bouge sans fin (un bandeau qui défile) marqué : il sort de l'écran exprès
    let st = d.querySelector("#vrf-gel"); if (st) st.remove(); else { st = d.createElement("style"); st.id = "vrf-gel"; st.textContent = "html:not(#_):not(#_):not(#_) *,html:not(#_):not(#_):not(#_) *::before,html:not(#_):not(#_):not(#_) *::after{animation:none!important;transition:none!important}"; } d.querySelectorAll("body *").forEach(e => { const c = w.getComputedStyle(e); e.__vrfBouge = c.animationName !== "none" && /infinite/.test(c.animationIterationCount); }); d.head.appendChild(st);
  }
  async function monte(f, q) {         // q : « d » (ordinateur) ou « m » (téléphone) ; chargée à cette largeur, comme chez un visiteur : les scripts du gabarit n'ont rien à refaire
    const D = document.createElement("iframe"); D.tabIndex = -1; D.setAttribute("aria-hidden", "true"); D.className = "vrf-cadre"; D.style.cssText = `position:fixed;left:-6000px;top:0;border:0;visibility:hidden;width:${LARGES[q][0]}px;height:${LARGES[q][1]}px`;
    D.src = `../${version}/${coquePage(f) || f}?edition=1`; document.body.appendChild(D);
    try {
      const t0 = Date.now(), la = () => { try { const x = D.contentDocument; return x && x.body && /[?&]edition/.test(D.contentWindow.location.search) ? x.readyState : ""; } catch (e) { return ""; } };
      for (let x = la(); x !== "complete" && !(x === "interactive" && Date.now() - t0 > 4000); x = la()) { if (Date.now() - t0 > 20000) throw new Error("trop long"); await pause(40); }      // une vidéo ou une carte d'un autre site peut tarder, surtout hors connexion : on ne l'attend pas
      const d = D.contentDocument, w = D.contentWindow;
      const { p, out } = sortieDe(f), v = d.querySelector("#mep-css"); if (v) v.remove(); const st = d.createElement("style"); st.id = "mep-css"; d.head.appendChild(st); const plus = d.createElement("style");
      plus.textContent = "html *{pointer-events:auto!important}.vbar{display:none!important}html{scroll-behavior:auto!important;scroll-snap-type:none!important}"; d.head.appendChild(plus); d.documentElement.classList.add("mep-edit");
      d.querySelectorAll("mep-f,mep-s,mep-a[data-pose]").forEach(n => n.remove()); d.querySelectorAll("img[loading=lazy]").forEach(i => { i.loading = "eager"; });
      dedans(d, w, () => { if (Polices.catalogue()) Polices.poseTout(); poseTheme(); nommeDates(d); d.__mepPose = l => poseCopies(d, l); poseMail(); mepOrdonne(d, out.ordre, out.sections, out.copies); st.textContent = site.css + out.css; poseFiltres(d, out.filtres); mepApplique(d, out); });
      gele(d, w); const im = [...d.images].filter(i => !i.complete); await Promise.race([Promise.all(im.map(i => new Promise(r => { i.onload = i.onerror = r; }))), pause(5000)]); try { await Promise.race([d.fonts.ready, pause(1500)]); } catch (e) {} await pause(60);
  w.scrollTo(0, 0); return { f, q, d, w, p, out, sors: () => D.remove() };
    } catch (e) { D.remove(); throw e; }
  }

  /* ---------- ce qu'on y regarde ---------- */
  const rgba = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ""); if (!m) return null; const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const clarte_ = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const rapport = (a, b) => { const x = clarte_(a), y = clarte_(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, sur = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  /* la place de l'encre : une ligne de texte prend plus haut que ses lettres, et deux lignes serrées se recouvrent sans que rien ne se touche */
  let toile_ = null; const encre = (t, b, c) => { toile_ = toile_ || document.createElement("canvas").getContext("2d"); let m; try { toile_.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; m = toile_.measureText(c.textTransform === "uppercase" ? t.toUpperCase() : t); } catch (e) {} if (!m || !m.fontBoundingBoxAscent) return Object.assign({}, b, { y: b.y + b.h * .2, h: b.h * .55 }); const k = b.h / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), base = b.y + m.fontBoundingBoxAscent * k; return Object.assign({}, b, { y: base - m.actualBoundingBoxAscent * k, h: Math.max(1, (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k) }); };
  const EXEMPLE = /^(nouveau (texte|titre|sous-titre|bouton)\b.*|ton (texte|titre)( ici)?|votre (texte|titre)( ici)?|lorem ipsum.*|titre ici|texte ici)$/i;
  function lis(V) {
    const { d, w, f, p, q } = V, r = [], cs = e => w.getComputedStyle(e), W = d.documentElement.clientWidth, pages = pagesVersion(), vu = e => { const b = e.getBoundingClientRect(), c = cs(e); return b.width > 1 && b.height > 1 && c.visibility !== "hidden" && c.display !== "none"; };
    const objet = e => { const a = e.closest("mep-a"); return a || e; }, sel_ = e => { try { return dedans(d, w, () => selecteur(objet(e))); } catch (x) { return ""; } }, mot = e => { const s = sel_(e), n = (p.el[s] || {}).alias; return n || dedans(d, w, () => etiquette(objet(e))); };
    const note = (k, e, dit_, x) => r.push(Object.assign({ f, r: k, q, s: e ? sel_(e) : "", nom: e ? mot(e) : "", dit: dit_ || "" }, x)), dansFen = e => !!e.closest("mep-f");
    const ajoutDeS = e => { const a = e.closest("mep-a"), id = a && a.getAttribute("data-id"); return id ? p.aj.find(x => x.id === id) : null; };
    if (q === "d") {
      d.querySelectorAll("a[href],area[href]").forEach(a => {
        if (a.closest("svg") || (!a.offsetWidth && !dansFen(a) && !a.closest("nav,header"))) return; const u = (a.getAttribute("href") || "").trim(), T = court(a.textContent, 40) || (a.querySelector("img") || {}).alt || "", dit_ = T ? `« ${T} »` : ""; let m;
        if (!u || u === "#") { if (!a.matches("[role=button],[aria-expanded],[aria-haspopup],[onclick]") && (a.closest("mep-a") || !a.closest("nav,header"))) note("vide", a, dit_); return; }
        if (/^#mep-fen-/.test(u)) { if (!p.sec.some(x => "#mep-fen-" + x.id === u)) note("fen", a, dit_); return; } if (/^#(mep-|resa|top$|haut$)/.test(u)) { if (/^#mep-(montre|va|video|copie)=$/.test(u)) note("incomplet", a, dit_); return; }
        if (u[0] === "#") { let id = u.slice(1); try { id = decodeURIComponent(id); } catch (e) {} if (!d.getElementById(id) && !d.getElementsByName(id).length) note("ancre", a, `${dit_} cherche « ${id} » sur cette page`, { x: u }); return; }
        if (/^mailto:/i.test(u)) { if (!/^mailto:[^@\s?]+@[^@\s?]+\.[^\s?]+/i.test(u)) note("incomplet", a, dit_ + " : il manque l'adresse du mail"); else if (/@(exemple|example)\./i.test(u)) note("exemple", a, `${dit_} écrit à ${u.slice(7).split("?")[0]}`); return; } if (/^(tel|sms):/i.test(u)) { if ((u.match(/\d/g) || []).length < 3) note("incomplet", a, dit_ + " : il manque le numéro"); return; }
        if (/^(https?:)?\/\//i.test(u)) { let U = null; try { U = new URL(u, "https://x.ch"); } catch (e) {} if (!U || !/\./.test(U.hostname)) note("incomplet", a, `${dit_} : ${court(u, 50)}`); else if (/(^|\.)(exemple|example|mon-site|votre-site|ton-site)\.[a-z]+$/i.test(U.hostname)) note("exemple", a, `${dit_} mène à ${U.hostname}`, { x: u }); return; }
        if ((m = /^(?:\.\/)?([a-z0-9][a-z0-9-]*\.html)(?:[?#].*)?$/i.exec(u))) { (V.vers = V.vers || new Set()).add(m[1]); if (!pages.includes(m[1])) note("mort", a, `${dit_} mène à ${m[1]}`, { x: m[1] }); }
      });
      d.querySelectorAll("img").forEach(i => {
        const fen = dansFen(i); if (!fen && !vu(i)) return; const b = i.getBoundingClientRect(), src = i.getAttribute("src") || "", nomF = court(decodeURIComponent(src.split("/").pop().split("?")[0]), 40), A = ajoutDeS(i); if (!src) { if (A && A.type === "image") note("absente", i, "aucune image n'a été choisie"); return; }
        if (i.complete && !i.naturalWidth && !/\.svg/i.test(src)) { note("absente", i, nomF, { x: src }); return; }
        if (!i.closest("[aria-hidden=true]") && (i.getAttribute("alt") == null || (A && !i.alt.trim() && !/^(boite|forme|ligne)$/.test(A.type)))) note("alt", i, nomF, { x: src, champ: A && A.type === "image" ? "a.alt" : !A && !i.closest("mep-a") ? "c.alt" : "" });
        const pts = Math.max(0, ...[...(i.getAttribute("srcset") || "").matchAll(/\s(\d+)w/g)].map(m => +m[1])) || i.naturalWidth;      // une image à plusieurs tailles : la plus grande
        if (!fen && pts && b.width > 220 && b.width * b.height > 60000 && pts < b.width * .62 && cs(i).objectFit !== "contain" && !/^data:/.test(src) && !/\.svg/i.test(src)) note("floue", i, `${pts} points de large, montrée sur ${Math.round(b.width)}`, { x: src });
      });
      try { const la = new Set(); w.performance.getEntriesByType("resource").forEach(e => { if (!/\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(e.name) || e.encodedBodySize < 1.5e6 || la.has(e.name)) return; la.add(e.name); const i = [...d.images].find(x => x.currentSrc === e.name); note("lourde", i || null, `${decodeURIComponent(e.name.split("/").pop())} : ${(e.encodedBodySize / 1e6).toFixed(1).replace(".", ",")} Mo`, { x: e.name }); }); } catch (e) {}
      d.querySelectorAll("mep-s").forEach(s => { if (!dansFen(s) && !s.childElementCount && s.offsetHeight > 20 && cs(s).backgroundImage === "none" && !(rgba(cs(s).backgroundColor) || [0, 0, 0, 0])[3]) note("creux", s); });
    }
    /* les textes : chaque élément qui porte lui-même des mots */
    const T = [], marche = d.createTreeWalker(d.body, 4); let n; const faits_ = new Set();
    while ((n = marche.nextNode())) { const e = n.parentElement; if (!/[\p{L}\p{N}]/u.test(n.data) || faits_.has(e) || e.closest("script,style,noscript,template,svg,select,option,textarea,mep-x,iframe,.vbar") || dansFen(e)) continue; faits_.add(e); const c = cs(e); if (c.visibility === "hidden" || +c.opacity === 0 || parseFloat(c.fontSize) < 2) continue;
      const g = d.createRange(); g.selectNodeContents(n); const l = [...g.getClientRects()].filter(b => b.width > 1 && b.height > 1); if (!l.length) continue; let op = 1, cache = false; for (let x = e; x && x !== d.body; x = x.parentElement) { const y = cs(x); op *= +y.opacity; if (x.matches("details:not([open])") && !e.closest("summary")) cache = true; } if (op < .06 || cache) continue;
      T.push({ e, t: n.data.trim(), c, op, l: l.map(b => ({ x: b.left + w.scrollX, y: b.top + w.scrollY, w: b.width, h: b.height })) }); }
    const mien = e => { const s = sel_(e), a = e.closest("mep-a"); if (a) return true; for (let x = e; x && x !== d.body; x = x.parentElement) { const y = dedans(d, w, () => selecteur(x)), g = p.el[y]; if (g && [g.d, g.m, g.t].some(o => o && Object.keys(o).some(k => /^(x|y|w|h|fs|rot|sc|pl|pr)$/.test(k)))) return true; } return false; };      // ce que le gabarit place seul est juste ; ce qu'on a bougé peut ne plus l'être
    T.forEach(t => {
      const fs = parseFloat(t.c.fontSize), e = t.e, A = ajoutDeS(e); if (q === "d" && A && EXEMPLE.test((A.type === "texte" || A.type === "bouton" ? e.closest("mep-a").textContent : t.t).trim())) note("bouche", e, `« ${court(t.t, 40)} »`, { x: "b" });
      if (q === "m" && fs < 10 && t.t.length > 6) note("petit", e, `« ${court(t.t, 40)} » : ${String(Math.round(fs * 10) / 10).replace(".", ",")} points`, { x: "p" });
      const gros = fs >= 24 || (fs >= 18.5 && +t.c.fontWeight >= 700), col = rgba(t.c.webkitTextFillColor || t.c.color) || rgba(t.c.color); if (!col || col[3] < .05 || t.c.textShadow !== "none" || t.c.mixBlendMode !== "normal" || /text/.test(t.c.webkitBackgroundClip || t.c.backgroundClip || "") || parseFloat(t.c.webkitTextStrokeWidth) > 0) return;
      const b = t.l[0], haut = b.y - w.innerHeight / 2; w.scrollTo(0, Math.max(0, haut)); const X = Math.min(W - 2, Math.max(1, b.x + Math.min(b.w / 2, 60) - w.scrollX)), Y = b.y + b.h / 2 - w.scrollY; if (Y < 0 || Y > w.innerHeight || b.x > W || b.x + b.w < 0) return;
      const pile_ = d.elementsFromPoint(X, Y); let i = pile_.findIndex(x => x === e || e.contains(x)); if (i < 0) return; while (i < pile_.length - 1 && e.contains(pile_[i + 1])) i++; let fond = null, voiles = [], op = 1;
      for (let j = pile_.findIndex(x => x === e || e.contains(x)); j < pile_.length; j++) { const x = pile_[j], y = cs(x); if (/^(IMG|VIDEO|CANVAS|SVG|PICTURE|IFRAME|PATH|IMAGE|RECT|POLYGON)$/i.test(x.tagName) || y.backgroundImage !== "none" || y.mixBlendMode !== "normal" || y.filter !== "none" && x.contains(e) || (x.contains(e) && /matrix3d/.test(y.transform))) return; for (const z of ["::before", "::after"]) { const k = w.getComputedStyle(x, z); if (k.content !== "none" && k.content !== "normal" && k.position === "absolute" && (k.backgroundImage !== "none" || (rgba(k.backgroundColor) || [0, 0, 0, 0])[3] > .05)) return; }
        if (x.contains(e) && x.querySelector(":scope>mep-b")) return; const k = rgba(y.backgroundColor); if (x.contains(e)) op *= +y.opacity; if (k && k[3] > .01) { k[3] *= x.contains(e) ? 1 : +y.opacity; if (k[3] > .97) { fond = k; break; } voiles.push(k); } }
      if (!fond) { if (d.querySelector("body>mep-b,body>mep-d")) return; fond = [d.documentElement, d.body].map(x => rgba(cs(x).backgroundColor)).find(k => k && k[3] > .9) || [255, 255, 255, 1]; } while (voiles.length) fond = sur(voiles.pop(), fond); const dessus_ = sur([col[0], col[1], col[2], col[3] * op], fond), k = rapport(dessus_, fond); if (k < (gros ? 1.9 : 2.6)) note("lit", e, `« ${court(t.t, 40)} » : sa couleur ressemble trop à ce qui est dessous`, { x: "c" + Math.round(col[0]) });
    }); w.scrollTo(0, 0);
    const tourne = e => { for (let x = e; x && x !== d.body; x = x.parentElement) { const y = cs(x), m = /^matrix\(([^)]+)\)/.exec(y.transform); if (/matrix3d/.test(y.transform) || (m && Math.abs(parseFloat(m[1].split(",")[1])) > .02) || (y.rotate && y.rotate !== "none" && parseFloat(y.rotate))) return true; } return false; };      // penché : sa boîte à l'écran ne dit plus où sont ses lettres
    const bouge = T.filter(t => mien(t.e)).map(t => Object.assign(t, { o: objet(t.e), penche: tourne(t.e), n: t.l.map(b => encre(t.t, b, t.c)), b: { x: Math.min(...t.l.map(b => b.x)), y: Math.min(...t.l.map(b => b.y)), X: Math.max(...t.l.map(b => b.x + b.w)), Y: Math.max(...t.l.map(b => b.y + b.h)) } })), defile = e => { for (let x = e; x && x !== d.body; x = x.parentElement) { const y = cs(x); if (/auto|scroll/.test(y.overflowX) || x.__vrfBouge || /mepw-(defile|bandeau|gal)/.test(x.className || "")) return true; } return false; };
    bouge.forEach(t => { const g = -t.b.x, dr = t.b.X - W, v = Math.max(g, dr); if (v > 8 && v < (t.b.X - t.b.x) * .9 && !defile(t.e)) note("dehors", t.e, `« ${court(t.t, 40)} » dépasse ${g > dr ? "à gauche" : "à droite"} de ${Math.round(v)} points`, { x: "d" }); });
    for (let i = 0; i < bouge.length; i++) for (let j = i + 1; j < bouge.length; j++) {
      const a = bouge[i], b = bouge[j], F = [a, b].map(t => parseFloat(t.c.fontSize)); if (a.o === b.o || a.o.contains(b.o) || b.o.contains(a.o) || a.t === b.t || a.penche || b.penche || Math.max(...F) > Math.min(...F) * 3.2 || Math.min(a.op, b.op) < .5) continue;      // un petit texte posé sur un mot géant, ou sur un mot presque effacé : c'est voulu
      if (Math.min(a.b.X, b.b.X) - Math.max(a.b.x, b.b.x) < 8 || Math.min(a.b.Y, b.b.Y) - Math.max(a.b.y, b.b.y) < 4) continue;
      const touche = a.n.some(m => b.n.some(k => Math.min(m.x + m.w, k.x + k.w) - Math.max(m.x, k.x) > 8 && Math.min(m.y + m.h, k.y + k.h) - Math.max(m.y, k.y) > Math.min(m.h, k.h) * .3)); if (touche && !defile(a.e) && !defile(b.e)) note("dessus", b.e, `« ${court(a.t, 26)} » et « ${court(b.t, 26)} »`, { x: sel_(a.e) });
    }
    if (q === "m") {
      const L_ = d.scrollingElement || d.documentElement; w.scrollTo(200, 0); const va = w.scrollX; w.scrollTo(0, 0); if (va > 4) { let pire = null, m = W + 4; d.querySelectorAll("mep-a,main *,footer *,header *").forEach(e => { const b = e.getBoundingClientRect(); if (b.right > m && vu(e) && !defile(e.parentElement)) { m = b.right; pire = e; } }); note("cote", pire, `elle fait ${L_.scrollWidth} points de large pour un écran de ${W}`, { x: "l" }); }
      d.querySelectorAll('mep-a[data-type="bouton"]>a').forEach(a => { const b = a.getBoundingClientRect(); if (!dansFen(a) && vu(a) && b.height < 26) note("doigt", a, `« ${court(a.textContent, 30)} » : ${Math.round(b.height)} points de haut`, { x: "t" }); });
    }
    return r;
  }
  function grandTitre(V) {             // une page sans titre de niveau 1 : on propose son plus grand texte
    const { f, d, w, p } = V; if (f === ERREUR || (fichePage(f) || {}).renvoi || [...d.querySelectorAll('h1,[role=heading][aria-level="1"]')].some(e => !e.closest("mep-f") && e.textContent.trim())) return [];
    let g = null, m = 0; d.querySelectorAll('mep-a[data-type="texte"]>div').forEach(e => { const n = parseFloat(w.getComputedStyle(e).fontSize), t = e.textContent.trim(); if (n > m && t && !e.closest("mep-f") && e.offsetWidth) { m = n; g = e; } }); if (!g || m < 20) return [{ f, r: "h1", s: "", dit: "Google et les lecteurs d'écran ne savent pas de quoi elle parle", ouvre: 1 }];
    const s = dedans(d, w, () => selecteur(g.parentElement)); return [{ f, r: "h1", s, nom: "", dit: `« ${court(g.textContent, 50)} » est son plus grand texte : est-ce son titre ?`, titre1: 1 }];
  }
  function fiche(V) {                  // la page elle-même : son titre, sa description, son grand titre
    const { f, d } = V, r = [], p = fichePage(f) || {}, m = (a, n) => ((d.querySelector(`meta[${a}="${n}"]`) || {}).content || "").trim(); if (f === ERREUR || p.cache || p.renvoi) return r;
    V.titre = p.titre || (estCreee(f) ? p.nom : "") || d.title.trim(); V.desc = p.desc || (f === "index.html" ? reglagesSite().desc : "") || (estCreee(f) ? "" : m("name", "description") || m("property", "og:description"));
    if (!V.titre || /^nouvelle page$/i.test(V.titre)) r.push({ f, r: "titre", s: "", dit: "L'onglet du navigateur et Google n'ont pas de nom à montrer", fiche: 1 }); if (!V.desc) r.push({ f, r: "desc", s: "", dit: "Google et les partages prendront un bout de texte au hasard", fiche: 1 });
    return r;
  }

  /* ---------- le tour des pages ---------- */
  async function relit(V) {         // un script du gabarit range parfois la page un peu après : ce qui déborde ou se touche se regarde deux fois avant d'être dit
    const P_ = /^(cote|dehors|dessus|lit)$/, a = lis(V); if (!a.some(x => P_.test(x.r))) return a; await pause(900); const k = x => x.r + x.s + x.x, b = new Set(lis(V).map(k)); return a.filter(x => !P_.test(x.r) || b.has(k(x)));
  }
  async function passe(seul) {         // seul : la page ouverte vient de changer, on la relit sans rien annoncer
    const moi = ++tour; if (!seul) finTexte(); if (doc) range(); const l = tout && !seul ? pagesVersion() : [page], res = [], V_ = [], entier = l.length > 1, reste = entier ? [] : eclate(L).filter(x => x.f !== l[0] || /^(jumeau|seule)$/.test(x.r)); court_ = !!seul;
    for (let i = 0; i < l.length; i++) {
      if (moi !== tour || !R) return; occupe = entier ? `${nomPage(l[i])} (${i + 1} sur ${l.length})…` : "La page est passée en revue…"; if (!seul) montre_(); let V = null, M = null;
      try {
        const x = await Promise.allSettled([monte(l[i], "d"), monte(l[i], "m")]); V = x[0].value; M = x[1].value; const ko = x.find(y => y.status === "rejected"); if (ko) throw ko.reason; if (moi !== tour) return;
        const r = await Promise.all([relit(V), relit(M)]); if (moi !== tour) return; res.push(...fiche(V), ...grandTitre(V), ...r.flat()); V_.push({ f: V.f, titre: V.titre, vers: V.vers || new Set() });
      }
      catch (e) { console.warn("vérifier", l[i], e); res.push({ f: l[i], r: "mort", s: "", dit: "Cette page n'a pas pu être lue (" + e.message + ")", illisible: 1 }); } finally { [V, M].forEach(x => x && x.sors()); }
      L = unis(reste.concat(res)); vues.add(l[i]);
    }
    if (entier) { const par = {}; V_.forEach(v => { const t = (v.titre || "").toLowerCase(); if (t && v.f !== ERREUR) (par[t] = par[t] || []).push(v.f); }); Object.values(par).filter(x => x.length > 1).forEach(x => x.slice(1).forEach(f => res.push({ f, r: "jumeau", s: "", dit: `comme « ${nomPage(x[0])} » : Google les confond`, fiche: 1 })));
      const la = new Set(V_.flatMap(v => [...v.vers].filter(x => x !== v.f))); planSite().filter(x => !x.hors).forEach(x => { if (x.f) la.add(x.f); (x.sous || []).forEach(y => y.f && la.add(y.f)); }); V_.forEach(v => { if (!la.has(v.f) && !/^(index|404|merci)/.test(v.f) && !(fichePage(v.f) || {}).renvoi) res.push({ f: v.f, r: "seule", s: "", dit: "ni menu, ni bouton, ni texte" }); }); L = unis(res); }
    occupe = ""; montre_();
  }
  const eclate = l => l.flatMap(x => x.fs ? x.fs.map(f => Object.assign({}, x, { f, fs: undefined })) : [x]);
  function unis(l) {                   // la même chose vue à l'ordinateur et au téléphone ne se dit qu'une fois
    const o = {}, r = []; eclate(l).forEach(x => { const k = [x.f, x.r, x.s, x.r === "dessus" || x.r === "mort" || x.r === "ancre" ? x.x : ""].join("|"); if (o[k]) { if (x.q && !o[k].qs.includes(x.q)) o[k].qs.push(x.q); return; } o[k] = x; x.qs = x.qs ? x.qs.slice() : x.q ? [x.q] : []; r.push(x); });
    if (!tout) return r; const m = {}; r.forEach(x => { if (x.s && x.r !== "alt") { const k = [x.r, x.s, x.dit, x.x].join("|"); (m[k] = m[k] || []).push(x); } });      // un en-tête, un pied de page : une ligne pour toutes les pages qui l'ont
    return r.filter(x => { const g = x.s && x.r !== "alt" && m[[x.r, x.s, x.dit, x.x].join("|")]; if (!g || g.length < 3) return true; if (g[0] !== x) return false; x.fs = g.map(y => y.f); if (x.fs.includes(page)) x.f = page; return true; });
  }

  /* ---------- la fenêtre ---------- */
  const A_ECRAN = { d: "à l'ordinateur", m: "au téléphone" }, GEO_ = /^(lit|dehors|dessus|petit|cote|doigt)$/;
  function ligne(x, i) {
    const G = REGLES[x.r], ou = GEO_.test(x.r) && x.qs && x.qs.length === 1 && x.r !== "petit" && x.r !== "doigt" && x.r !== "cote" ? " " + A_ECRAN[x.qs[0]] : "", ig = tue(x);
    return `<li class="vrf-l${G[0] === 2 ? " fort" : ""}${ig ? " ig" : ""}" data-i="${i}"><i aria-hidden="true"></i><div><b>${esc(x.illisible ? "Une page qui ne s'ouvre pas" : G[1])}${/^(petit|doigt|cote)$/.test(x.r) ? " au téléphone" : ou}</b><p>${esc([x.nom && !(x.dit || "").includes(x.nom.split(" · ")[1] || "\u0000") ? x.nom : "", x.dit].filter(Boolean).join(" · "))}${x.fs ? ` · ${x.fs.length} pages` : ""}</p>
      ${x.champ && !ig ? `<div class="vrf-dire"><input type="text" data-dire placeholder="Ce qu'on y voit, en quelques mots"><button data-a="garde">OK</button></div>` : ""}<div class="outils">${x.titre1 && !ig ? `<button data-a="titre">C'est son titre</button>` : ""}${x.s ? `<button data-a="va">Voir</button>` : x.fiche ? `<button data-a="fiche">Régler la page…</button>` : x.r === "seule" || x.ouvre ? `<button data-a="page">Ouvrir</button>` : ""}<button data-a="${ig ? "reprend" : "ignore"}" class="lien">${ig ? "Ne plus ignorer" : x.r === "alt" ? "C'est un décor" : "Ignorer"}</button></div></div></li>`;
  }
  function montre_() {
    if (!R) return; const a = R.ownerDocument.activeElement; if (a && R.contains(a) && a.dataset.dire != null && a.value) return;      // on écrit une description : la liste attend
    const la = x => tout || x.f === page || (x.fs || []).includes(page), l = L.map((x, i) => [x, i]).filter(([x]) => la(x) && (montre || !tue(x))), ig = L.filter(x => la(x) && tue(x)).length, n2 = l.filter(([x]) => REGLES[x.r][0] === 2 && !tue(x)).length, n1 = l.filter(([x]) => REGLES[x.r][0] === 1 && !tue(x)).length, P_ = tout ? ["*"].concat(pagesVersion()) : [page], fait = tout ? !occupe && vues.size >= pagesVersion().length : vues.has(page);
    const bilan = occupe && !court_ ? occupe : !fait ? "" : !n1 && !n2 ? (tout ? "Rien à signaler sur les " + pagesVersion().length + " pages." : "Rien à signaler sur cette page.") : [n2 ? n2 + " à corriger" : "", n1 ? n1 + " à voir" : ""].filter(Boolean).join(", ") + ".", haut = R.scrollTop;
    const html = `<div class="vrf-tete"><div class="segs"><div class="seg"><button data-a="ici" class="${tout ? "" : "on"}">Cette page</button><button data-a="tout" class="${tout ? "on" : ""}">Tout le site</button></div><button data-a="encore"${occupe && !court_ ? " disabled" : ""}>Revérifier</button></div><p class="vrf-bilan${occupe && !court_ ? " court" : ""}" role="status">${esc(bilan)}</p></div>
      ${P_.map(f => { const x = l.filter(([x]) => !tout || (x.fs ? "*" : x.f) === f).sort((a, b) => REGLES[b[0].r][0] - REGLES[a[0].r][0]); return x.length ? `${tout ? `<h4>${f === "*" ? "Sur plusieurs pages" : esc(nomPage(f))}</h4>` : ""}<ul class="vrf">${x.map(([x, i]) => ligne(x, i)).join("")}</ul>` : ""; }).join("")}
      ${ig ? `<p class="petit"><button class="lien" data-a="montre">${montre ? "Cacher" : "Montrer"} ${ig === 1 ? "ce qui est ignoré" : "les " + ig + " lignes ignorées"}</button></p>` : ""}<p class="petit">Chaque page est regardée à la largeur d'un ordinateur et d'un téléphone, telle qu'elle est maintenant dans l'appli.</p>`;
    if (R.__html === html) return; R.__html = html; R.innerHTML = html; R.scrollTop = haut;
  }
  async function amene_(x) {           // ouvre la page, choisit l'objet, à l'écran où ça se voit
    if (x.f !== page) { ouvrePage(x.f); await attendPage(x.f); } const q = GEO_.test(x.r) && x.qs && x.qs.length === 1 ? x.qs[0] : "", b = q && q !== appareil && document.querySelector(`#appareil [data-v="${q}"]`); if (b) { b.click(); await pause(500); }
    const e = x.s && trouve(x.s); if (!e) { if (x.s) dit("Cet objet n'est plus sur la page.", 4000); return; } const F = e.closest("mep-f"); if (/^(lit|petit|bouche)$/.test(x.r)) rubVoulue = "texte"; else if (/^(mort|ancre|fen|vide|incomplet|exemple)$/.test(x.r)) rubVoulue = "contenu"; choisit(e, false, true); if (!F) amene(e, "center");
  }
  const attendPage = async f => { for (let i = 0; i < 100; i++) { await pause(100); if (doc && page === f && doc.readyState === "complete" && doc.querySelector("#mep-css")) { await pause(250); return true; } } return false; };
  function suit() {                    // quelque chose a changé (valide), ou une autre page s'est ouverte : la page ouverte se relit
    if (!R) return; if (!tout) montre_(); clearTimeout(horloge); horloge = setTimeout(() => { if (!R || mode !== "edit" || enTexte) return; if (occupe) suit(); else passe(vues.has(page)); }, 1200);
  }
  function branche(r) {
    r.addEventListener("click", ev => {
      const b = ev.target.closest("[data-a]"); if (!b || b.disabled) return; const a = b.dataset.a, li = b.closest("[data-i]"), x = li && L[+li.dataset.i];
      if (a === "ici" || a === "tout") { tout = a === "tout"; montre_(); if (tout ? vues.size < pagesVersion().length : !vues.has(page)) passe(); } else if (a === "encore") passe(); else if (a === "montre") { montre = !montre; montre_(); }
      else if (!x) return; else if (a === "va") amene_(x); else if (a === "page") ouvrePage(x.f); else if (a === "fiche") fenetreReglages(x.f); else if (a === "ignore") { ignorees[nomme(x)] = 1; garde(); montre_(); } else if (a === "reprend") { delete ignorees[cle_(x, "*")]; (x.fs || [x.f]).forEach(f => delete ignorees[cle_(x, f)]); garde(); montre_(); } else if (a === "titre") regle_(x, a => { a.data.niv = "1"; }, "C'est le titre de la page."); else if (a === "garde") decrit(x, li.querySelector("[data-dire]"));
    });
    r.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.dataset.dire != null) { ev.preventDefault(); decrit(L[+ev.target.closest("[data-i]").dataset.i], ev.target); } });
    r.addEventListener("atelier-ferme", () => { if (R === r) { R = null; tour++; occupe = ""; clearTimeout(horloge); } }, { once: true });
  }
  async function regle_(x, fn, mot) {  // ce qui se règle sans quitter la fenêtre, comme dans le volet
    if (x.f !== page) { ouvrePage(x.f); if (!(await attendPage(x.f))) return; } const a = ajoutDe(x.s); if (!a && !trouve(x.s)) { dit("Cet objet n'est plus sur la page.", 4000); return; }
    fn(a); rendu(); valide(); L = L.filter(y => y !== x); montre_(); if (sel === x.s) window.peint(); dit(mot, 2500);
  }
  function decrit(x, champ_) { const t = champ_.value.trim(); if (!t) return; champ_.value = ""; champ_.blur(); regle_(x, a => { if (a) a.data.alt = t; else itemDe(x.s, true).c.alt = t; }, "Description gardée."); }      // la description d'une image
  async function ouvre_(o) {
    const r = await window.ATELIER_FENETRE("verifie", "Vérifier le site", 400, 620); if (!r) return; if (R !== r) { R = r; r.classList.add("vrf-f"); r.__html = ""; branche(r); vues = new Set(); L = []; } tout = !!(o && o.tout); montre_(); await passe(); return L;
  }
  if (window.atelierCommande) atelierCommande({ menu: "Fichier", apres: "site", titre: "Vérifier le site…", nom: "verifier" }, () => ouvre_());
  return { ouvre: ouvre_, suit, REGLES, resultat: () => ({ L, occupe, tout }), racine: () => R, monte, lis, fiche };
})();
