/* Origami Atelier : la ligne de temps du Studio vidéo. En haut les boutons (lire, couper, retirer…), dessous la règle, les textes et les images posés, les morceaux du film avec leurs images et leur onde, puis les sons.
   StudioTemps(E, hote) → T. E, « l'établi », vient de studio-video.js :
     E.P()  le projet ; E.pl()  où tombe chaque morceau (StudioFilm.plan) ; E.source(n) → la source ouverte, ou rien ; E.nomDe(n)
     E.temps(), E.va(t, { vue: 1 : montre seulement, le curseur ne bouge pas }) ; E.sel() → { g: "c", "t", "s" ou "p" (un passage), id } ; E.choisit(sel)
     E.pose(avant, apres, nom, suite)  un nouveau projet, calculé depuis « avant » ; E.copie(o) ; E.joue(), E.enLecture(), E.calme() (rien ne presse : les vignettes peuvent se lire)
     E.gestes  ce que font les boutons ; E.ouvre(sel)  double-clic ; E.menu(ev)  clic droit ; E.ic(trace)
   T.dessine() après un changement ; T.tete(t, suit) le curseur ; T.mini(S, t) → une petite image de la source à cet instant, ou rien en attendant ; T.rangA(x) où se glisserait un morceau lâché là
   Le film est aimanté : pas de trou, un morceau retiré ou raccourci rapproche les suivants. */
"use strict";
function StudioTemps(E, hote) {
  const D = hote.ownerDocument, F = D.defaultView || window, borne = (v, a, b) => Math.max(a, Math.min(b, v)), HT = { regle: 24, t: 27, c: 66, s: 38 }, BORD = 18, MINI = .08, ic = E.ic;
  hote.innerHTML = `<div class="tp-tire" title="Tirer pour donner plus ou moins de place à la ligne de temps"></div>
    <div class="tp-barre"><button data-t="debut" title="Au début (Origine)">${ic("debut")}</button><button data-t="recule" title="Une image en arrière (←)">${ic("gauche1")}</button><button class="tp-joue" data-t="joue" title="Lire, arrêter (espace)">${ic("joue")}</button><button data-t="avance" title="Une image en avant (→)">${ic("droite1")}</button><b class="tp-heure"></b><i class="tp-sep"></i>
      <button data-t="coupe" title="Couper le film là où est le curseur (S, ou ⌘K)">${ic("coupe")}<span>Couper ici</span></button><button data-t="retire" title="Retirer ce qui est choisi (⌫) : les morceaux suivants se rapprochent">${ic("jette")}<span>Retirer</span></button><button data-t="double" title="Dupliquer ce qui est choisi (⌘D)">${ic("copie")}<span>Dupliquer</span></button><button data-t="fige" title="L'image sous le curseur s'arrête deux secondes, puis le film repart">${ic("fige")}<span>Arrêt sur image</span></button><button data-t="ajoute" title="Ajouter des vidéos, des images, des sons">${ic("plus")}<span>Ajouter…</span></button>
      <span class="tp-zoom"><button data-t="moins" title="Voir plus large (−)">−</button><input type="range" min="0" max="100" aria-label="Zoom de la ligne de temps"><button data-t="plus" title="Voir de plus près (+)">+</button><button data-t="tout" title="Tout le film dans la largeur">Tout voir</button></span></div>
    <div class="tp-zone"><div class="tp-fond"><canvas class="tp-regle"></canvas><div class="tp-corps"></div><i class="tp-ici" hidden></i><i class="tp-aimant" hidden></i><div class="tp-tete"><i></i></div></div></div><div class="tp-mot" hidden></div>`;
  const q = s => hote.querySelector(s), zone = q(".tp-zone"), fond = q(".tp-fond"), corps = q(".tp-corps"), regle = q(".tp-regle"), tete = q(".tp-tete"), heure = q(".tp-heure"), ici = q(".tp-ici"), aimant = q(".tp-aimant"), mot = q(".tp-mot"), curseur = q(".tp-zoom input"), blocs = new Map();
  let pps = 0, tout = true, prevu = 0, fini = false, geste = null, hautT = 0, hautS = 0;      // pps : points de l'écran par seconde ; tout : le film entier tient dans la largeur
  const X = t => BORD + t * pps, tA = x => (x - zone.getBoundingClientRect().left + zone.scrollLeft - BORD) / pps, duree = () => E.pl().duree;
  const large = () => zone.clientWidth || 800, plein = () => borne((large() - 2 * BORD - 54) / Math.max(.2, E.pl().tout || 1), .4, 260), MAXI = 700;
  const ditHeure = t => { const s = Math.max(0, t) + 1e-6; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")},${String(Math.floor(s * 100 % 100)).padStart(2, "0")}`; }, court = s => s < 60 ? `${(Math.round(s * 100) / 100).toLocaleString("fr")} s` : ditHeure(s);

  /* ---------- ranger les blocs ---------- */
  function rangees(l, fin) {          // ce qui se chevauche se met l'un au-dessus de l'autre
    const libre = [], ou = new Map(); for (const i of l.slice().sort((a, b) => a.de - b.de)) { const a = i.de, b = fin(i); let n = libre.findIndex(x => x <= a + 1e-3); if (n < 0) n = libre.length; libre[n] = b; ou.set(i.id, n); } return { ou, n: libre.length };
  }
  const longS = c => { const L = c.boucle ? c.d || 1e9 : StudioVitesse.duree(c); return Math.max(.02, Math.min(L, E.pl().tout - c.de)); };      // un son ne dépasse pas la fin du film
  function bloc(cle, g, id) {
    let e = blocs.get(cle); if (!e) { e = D.createElement("div"); e.className = "tp-m tp-" + g; e.dataset.g = g; e.dataset.id = id; e.innerHTML = `<canvas></canvas><span></span><i data-b="g"></i><i data-b="d"></i>${g === "s" ? `<b data-f="e" title="Le son arrive doucement"></b><b data-f="s" title="Le son s'en va doucement"></b>` : ""}`; corps.append(e); blocs.set(cle, e); } return e;
  }
  const NOMS = { texte: i => (i.texte || "").replace(/\s+/g, " ").trim() || (i.st ? "à écrire" : "Texte"), forme: i => (StudioTextes.FORMES[i.f] || ["Forme"])[0], image: i => E.nomDe(i.s), video: i => E.nomDe(i.s) };
  function dessine() {
    if (fini) return; const P = E.P(), pl = E.pl(), s = E.sel() || {}; if (!pps || tout && !geste) pps = plein(); else if (!geste) pps = borne(pps, Math.min(plein(), 4), MAXI);
    const fin_ = i => i.de + i.d, T0 = rangees(P.t.filter(i => i.st), fin_), T1 = rangees(P.t.filter(i => !i.st), fin_), T = { n: T0.n + T1.n, ou: new Map([...T0.ou, ...[...T1.ou].map(([k, n]) => [k, n + T0.n])]) }, S = rangees(P.s, c => c.de + longS(c)), la = new Set(), met = (e, x, y, l, h) => { const c = e.style; c.left = x + "px"; c.top = y + "px"; c.width = Math.max(3, l) + "px"; c.height = h + "px"; }; hautT = HT.regle + 6 + T.n * HT.t; hautS = hautT + HT.c + 8;
    pl.l.forEach((x, i) => {
      const c = x.c, a = x.de + x.te / 2, b = x.a - x.ts / 2, e = bloc("c" + c.id, "c", c.id); la.add("c" + c.id); met(e, X(a) + .5, hautT, (b - a) * pps - 1, HT.c); e.classList.toggle("on", s.g === "c" && s.id === c.id); e.classList.toggle("muet", !!c.muet);
      const mots = [E.nomDe(c.s)]; if (c.g === "fige") mots.unshift("❚❚"); if (StudioVitesse.varie(c)) mots.unshift("∿"); if (c.v && c.v !== 1) mots.unshift((Math.round(c.v * 100) / 100).toLocaleString("fr") + " ×"); if (c.inv) mots.unshift("◀"); e.children[1].textContent = mots.join("  "); e.title = `${E.nomDe(c.s)}, ${court(x.d)}`;
      const n = pl.l[i + 1]; if (n) { const k = "j" + c.id; la.add(k); let j = blocs.get(k); if (!j) { j = D.createElement("button"); j.className = "tp-joint"; j.dataset.id = c.id; j.innerHTML = ic("passages"); corps.append(j); blocs.set(k, j); } j.style.left = X(x.a - x.ts / 2) + "px"; j.style.top = hautT + HT.c - 13 + "px"; j.style.setProperty("--m", HT.c / 2 - 13 + "px"); j.classList.toggle("mis", !!(c.p && c.p.t)); j.classList.toggle("on", s.g === "p" && s.id === c.id); j.style.setProperty("--l", Math.max(0, x.ts * pps) + "px"); j.title = c.p && c.p.t ? `${(StudioPassages.PASSAGES[c.p.t] || {}).nom}, ${court(x.ts)}` : "Choisir le passage d'un morceau à l'autre"; }
    });
    for (const i of P.t) { const e = bloc("t" + i.id, "t", i.id); la.add("t" + i.id); met(e, X(i.de), hautT - 5 - (T.ou.get(i.id) + 1) * HT.t + 2, i.d * pps, HT.t - 3); e.classList.toggle("on", s.g === "t" && s.id === i.id); e.classList.toggle("off", !!i.off); e.classList.toggle("sous", !!i.st); e.dataset.sorte = i.g; e.children[1].innerHTML = ic(i.g === "texte" ? "textes" : i.g === "forme" ? "forme" : "image") + esc(NOMS[i.g](i)); }
    for (const c of P.s) { const e = bloc("s" + c.id, "s", c.id), L = longS(c); la.add("s" + c.id); met(e, X(c.de), hautS + S.ou.get(c.id) * HT.s, L * pps, HT.s - 4); e.classList.toggle("on", s.g === "s" && s.id === c.id); e.classList.toggle("off", !!c.off); e.children[1].innerHTML = ic("son") + esc(E.nomDe(c.s)); const [f, g] = e.querySelectorAll("b"); f.style.left = (c.fe || 0) * pps + "px"; g.style.right = (c.fs || 0) * pps + "px"; }
    blocs.forEach((e, k) => { if (!la.has(k)) { e.remove(); blocs.delete(k); } });
    let plus = corps.querySelector(".tp-plus"); if (!plus) { plus = D.createElement("button"); plus.className = "tp-plus"; plus.dataset.t = "ajoute"; plus.title = "Ajouter à la suite"; plus.textContent = "+"; corps.append(plus); } plus.style.left = X(pl.tout) + 8 + "px"; plus.style.top = hautT + "px"; plus.style.height = HT.c + "px"; plus.hidden = !pl.l.length;
    let fx = corps.querySelector(".tp-bout"); if (pl.boucle) { if (!fx) { fx = D.createElement("i"); fx.className = "tp-bout"; fx.title = "Ce bout-là se fond dans le début : le film tourne sans couture"; corps.append(fx); } Object.assign(fx.style, { left: X(pl.duree) + "px", width: pl.boucle * pps + "px", top: hautT + "px", height: HT.c + "px" }); } else if (fx) fx.remove();
    fond.style.width = Math.max(large(), X(pl.tout) + Math.max(90, tout ? 0 : large() * .5)) + "px"; fond.style.height = Math.max(zone.clientHeight, hautS + S.n * HT.s + 8) + "px"; if (!geste) { const k = Math.log(pps / Math.min(plein(), 4)) / Math.log(MAXI / Math.min(plein(), 4)); curseur.value = borne(k * 100, 0, 100); }
    q("[data-t=coupe]").disabled = q("[data-t=fige]").disabled = !pl.l.length; q("[data-t=retire]").disabled = q("[data-t=double]").disabled = !s.g || s.g === "p" && !((P.c.find(c => c.id === s.id) || {}).p || {}).t; hote.classList.toggle("vide", !pl.l.length); tete_(E.temps()); peint();
  }

  /* ---------- le curseur ---------- */
  function tete_(t, suit) {
    if (geste && geste.fixe) return; const x = X(t); tete.style.transform = `translateX(${x}px)`; heure.innerHTML = `${ditHeure(t)}<small> / ${ditHeure(duree())}</small>`;
    if (suit) { const g = zone.scrollLeft, l = large(); if (x < g + 10 || x > g + l - 60) zone.scrollLeft = Math.max(0, x - 80); }
  }
  const voitTete = () => { const x = X(E.temps()), g = zone.scrollLeft, l = large(); if (x < g + BORD || x > g + l - 40) zone.scrollLeft = Math.max(0, x - l / 2); };

  /* ---------- peindre : la règle, les images, les ondes ; seulement ce qui se voit ---------- */
  const peint = () => { if (!prevu && !fini) prevu = F.requestAnimationFrame(peins); };
  const dpr = () => Math.min(2, F.devicePixelRatio || 1);
  function peins() {
    prevu = 0; if (fini || !zone.clientWidth) return; const g = zone.scrollLeft, l = large(), r = dpr(), pl = E.pl(); peinsRegle(g, l, r); demandes = [];
    blocs.forEach((e, k) => {
      if (k[0] === "j" || k[0] === "t" && e.dataset.sorte === "texte") return; const bx = parseFloat(e.style.left), bl = parseFloat(e.style.width), bh = parseFloat(e.style.height), x0 = Math.max(0, g - bx - 40), x1 = Math.min(bl, g + l - bx + 40), c = e.firstChild; if (x1 <= x0) { if (c.width > 1) c.width = c.height = 1; return; }
      const w = Math.ceil(x1 - x0), L = Math.round(w * r), H = Math.round(bh * r); if (c.width !== L || c.height !== H) { c.width = L; c.height = H; } c.style.left = x0 + "px"; c.style.width = w + "px"; c.style.height = bh + "px"; const x = c.getContext("2d"); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, bh);
      if (k[0] === "c") { const m = pl.l.find(y => y.c.id === e.dataset.id); if (m) peinsMorceau(x, m, m.te / 2, x0, x1, bh); } else if (k[0] === "s") { const s = E.P().s.find(y => y.id === e.dataset.id); if (s) peinsOnde(x, s, E.source(s.s), x0, x1, 15, bh - 2, longS(s)); } else { const i = E.P().t.find(y => y.id === e.dataset.id), S = i && i.s && E.source(i.s); if (S) peinsVues(x, S, u => i.g === "video" ? StudioVitesse.quand(i, u) : 0, x0, x1, bh); }
    });
    travaille();
  }
  const PAS = [.04, .1, .2, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
  function peinsRegle(g, l, r) {
    const L = Math.round(l * r), H = Math.round(HT.regle * r); if (regle.width !== L || regle.height !== H) { regle.width = L; regle.height = H; } regle.style.width = l + "px"; regle.style.height = HT.regle + "px"; const x = regle.getContext("2d"); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, l, HT.regle); x.fillStyle = "#121019"; x.fillRect(0, 0, l, HT.regle);
    const pas = PAS.find(p => p * pps >= 64) || 600, sous = [10, 5, 4, 2, 1].find(n => pas / n * pps >= 7) || 1, a = Math.max(0, Math.floor((g - BORD) / pps / pas) - 1), fin = E.pl().tout; x.font = "10px -apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif"; x.textBaseline = "middle";
    for (let n = a; n * pas * pps < g + l; n++) for (let j = 0; j < sous; j++) { const t = (n + j / sous) * pas, px = BORD + t * pps - g; if (px < -60 || px > l + 2) continue; x.fillStyle = t <= fin + .001 ? j ? "#4a4368" : "#7f78a0" : "#2c2840"; x.fillRect(Math.round(px), HT.regle - (j ? 4 : 8), 1, j ? 4 : 8); if (!j) { x.fillStyle = t <= fin + .001 ? "#9d98b5" : "#4a4368"; x.fillText(pas < 1 ? `${Math.floor(t / 60)}:${(t % 60).toFixed(pas < .1 ? 2 : 1).padStart(pas < .1 ? 5 : 4, "0").replace(".", ",")}` : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`, px + 4, 8); } }
  }
  const HV = 46;                      // la hauteur des images dans un morceau ; dessous, l'onde
  function peinsMorceau(x, m, de, x0, x1, bh) {
    const c = m.c, S = E.source(c.s), son = S && S.son && c.g === "video"; x.fillStyle = "#1e1a2c"; x.fillRect(0, 0, x1 - x0, bh); if (!S) { x.fillStyle = "#6f6890"; return; }
    peinsVues(x, S, u => c.g === "fige" ? c.a || 0 : StudioFilm.instant(m, m.de + de + u, S), x0, x1, son ? HV : bh); if (son) { x.fillStyle = "#171423"; x.fillRect(0, HV, x1 - x0, bh - HV); peinsOnde(x, c, S, x0, x1, HV + 1, bh - 1, m.d, de); } if (c.g === "video" && StudioVitesse.varie(c)) peinsVitesse(x, c, de, x0, x1);
  }
  function peinsVitesse(x, c, de, x0, x1) {   // la courbe de la vitesse, sur les images : en haut, vite ; en bas, lent
    const V = StudioVitesse; x.beginPath(); for (let p = x0; p <= x1; p += 2) { const s = V.quand(c, de + p / pps), y = HV / 2 - borne(Math.log10(V.a(c, s) / (c.v || 1)), -1, 1) * (HV / 2 - 5); if (p === x0) x.moveTo(p - x0, y); else x.lineTo(p - x0, y); } x.lineJoin = "round"; x.strokeStyle = "#0e0c15b0"; x.lineWidth = 4; x.stroke(); x.strokeStyle = "#cfc4ff"; x.lineWidth = 1.6; x.stroke();
  }
  function peinsVues(x, S, quand, x0, x1, h) {
    if (!S.l || !S.h) return; const w = Math.max(18, h * borne(S.l / S.h, .4, 3)); for (let n = Math.floor(x0 / w); n * w < x1; n++) { const v = vue(S, quand((n + .5) * w / pps), w / pps); if (v) { const k = Math.max(w / v.width, h / v.height), a = w / k, b = h / k; x.drawImage(v, (v.width - a) / 2, (v.height - b) / 2, a, b, n * w - x0, 0, w + .5, h); } }
  }
  function volume(c, t, L) { let v = (c.vol == null ? 100 : c.vol) / 100; const p = c.vpts; if (p && p.length) { let i = 0; while (i < p.length && p[i][0] <= t) i++; v *= (i === 0 ? p[0][1] : i === p.length ? p[i - 1][1] : p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / Math.max(1e-6, p[i][0] - p[i - 1][0])) / 100; } if (c.fe && t < c.fe) v *= t / c.fe; if (c.fs && t > L - c.fs) v *= Math.max(0, (L - t) / c.fs); return v; }
  function peinsOnde(x, c, S, x0, x1, h0, h1, L, de) {      // l'onde telle qu'on l'entendra : le volume et les fondus compris
    const son = S && S.son; if (!son) { if (S && S.ouvreSon && !S.ecoute) S.ouvreSon().then(peint, () => {}); return; } const o = son.cretes(() => peint()), v = c.v || 1, V = StudioVitesse, mi = h1, H = h1 - h0, muet = c.muet || c.off, D_ = de || 0, long = c.b - c.a; x.beginPath(); x.moveTo(0, mi);
    for (let p = Math.floor(x0); p <= x1; p++) { const t = p / pps + D_, t1 = t + 1 / pps; let a = V.quand(c, c.inv ? t1 : t), b = V.quand(c, c.inv ? t : t1); if (c.boucle && long > 0) { const k = Math.floor(t * v / long) * long * (c.inv ? -1 : 1); a -= k; b -= k; } let m = 0; const i1 = Math.min(o.v.length, Math.ceil(b * o.pas)); for (let i = Math.max(0, Math.floor(a * o.pas)); i < i1; i++) if (o.v[i] > m) m = o.v[i]; x.lineTo(p - x0, mi - Math.min(1, m / 255 * volume(c, t, L)) * H); }
    x.lineTo(x1 - x0, mi); x.closePath(); x.fillStyle = muet ? "#3a3454" : c.de == null ? "#7d6fd0" : "#b7a8ff"; x.fill();
    if (c.vpts && c.vpts.length && !muet) { x.beginPath(); for (let p = Math.floor(x0); p <= x1; p += 2) { const y = mi - Math.min(1, volume({ vpts: c.vpts }, p / pps + D_, L) / 2) * H; if (p === Math.floor(x0)) x.moveTo(p - x0, y); else x.lineTo(p - x0, y); } x.strokeStyle = "#ffd27a"; x.lineWidth = 1.2; x.stroke(); }
  }

  /* ---------- les petites images : lues à part, sans presser, une fois pour toutes ---------- */
  const vues = new Map(); let demandes = [], marche = false, fil = null, repos = 0;      // vues : source → Map(rang → toile)
  const salle = S => { let v = vues.get(S); if (!v) { v = new Map(); vues.set(S, v); } return v; };
  function vue(S, t, large) {         // la petite image la plus juste qu'on ait ; la bonne est demandée si elle manque
    const V = salle(S); if (S.sorte === "image") { if (V.has(0)) return V.get(0); if (!demandes.some(d => d.S === S)) demandes.push({ S, r: 0 }); return null; } if (S.sorte !== "video") return null;
    const pas = 2 ** Math.round(Math.log2(Math.max(1 / S.ips, large || .5))), r0 = S.rangDe(borne(Math.round(t / pas) * pas, 0, S.duree)); let r = r0; if (S.cleDe && pas > .3) { const k = S.rang[S.cleDe(r0)]; if (Math.abs(S.quandDe(k) - S.quandDe(r0)) <= pas * .6) r = k; }      // une image entière toute proche se lit bien plus vite
    const v = V.get(r); if (v) return v; if (!demandes.some(d => d.S === S && d.r === r)) demandes.push({ S, r }); let b = null, e = 1e9; V.forEach((y, k) => { const d = Math.abs(k - r); if (d < e) { e = d; b = y; } }); return b;
  }
  function petite(f, l, h, q) { const k = 92 / (q & 1 ? l : h), w = Math.max(2, Math.round((q & 1 ? h : l) * k)), c = D.createElement("canvas"); c.width = Math.min(360, w); c.height = 92; const x = c.getContext("2d"), a = q & 1 ? 92 : c.width, b = q & 1 ? c.width : 92; x.translate(c.width / 2, 46); x.rotate((q || 0) * Math.PI / 2); x.drawImage(f, -a / 2, -b / 2, a, b); return c; }
  async function travaille() {
    if (marche || fini) return; marche = true; clearTimeout(repos);
    while (demandes.length && !fini) {
      if (!E.calme()) { await new Promise(f => setTimeout(f, 160)); continue; } const { S, r } = demandes.shift(), V = salle(S); if (V.has(r) || S.fermee) continue;
      try {
        if (S.sorte === "image") { const c = S.image || await S.charge(); if (c) { V.set(0, petite(c, c.width, c.height, 0)); peint(); } continue; }
        if (!fil || fil.S !== S) { if (fil) fil.ferme(); fil = StudioFilm.flux(S); } const y = await fil.image(r, { arriere: 0 }); if (y && y.f) { V.set(r, petite(y.f, S.q & 1 ? S.h : S.l, S.q & 1 ? S.l : S.h, S.q || 0)); if (V.size > 900) V.delete(V.keys().next().value); peint(); } else V.set(r, V.values().next().value || petite(D.createElement("canvas"), 2, 2, 0));
      } catch (e) { V.set(r, null); if (fil) { fil.ferme(); fil = null; } }
      await new Promise(f => setTimeout(f, S.lent ? 30 : 0));
    }
    marche = false; repos = setTimeout(() => { if (fil && !marche) { fil.ferme(); fil = null; } }, 4000);
  }

  /* ---------- les gestes ---------- */
  function aimante(t, points, px) { let m = null; for (const p of points) { const d = Math.abs(p - t) * pps; if (d < (px || 8) && (!m || d < m.d)) m = { d, p }; } return m ? m.p : null; }
  const montreAimant = t => { aimant.hidden = t == null; if (t != null) aimant.style.left = X(t) + "px"; };
  function bords(sauf) { const P = E.P(), l = [0, E.pl().duree, E.temps()]; E.pl().l.forEach(x => { if (x.c.id !== sauf) l.push(x.de, x.a); }); P.t.forEach(i => { if (i.id !== sauf) l.push(i.de, i.de + i.d); }); P.s.forEach(c => { if (c.id !== sauf) l.push(c.de, c.de + longS(c)); }); return l; }
  function dis(ev, t) { mot.hidden = !t; if (!t) return; mot.textContent = t; const r = hote.getBoundingClientRect(); mot.style.left = borne(ev.clientX - r.left, 40, r.width - 40) + "px"; mot.style.top = ev.clientY - r.top - 34 + "px"; }
  function tire(ev, sur, fin) {       // un geste, du bouton appuyé au bouton lâché ; près d'un bord, la ligne défile
    const id = ev.pointerId, t = ev.target; let e0 = ev, h = 0; ev.preventDefault(); try { t.setPointerCapture(id); } catch (e) {}
    const defile = () => { const r = zone.getBoundingClientRect(), a = e0.clientX - r.left, v = a < 26 ? a - 26 : a > r.width - 26 ? a - r.width + 26 : 0; if (v) { const g = zone.scrollLeft; zone.scrollLeft += borne(v * .5, -22, 22); if (zone.scrollLeft !== g) sur(e0); } h = F.requestAnimationFrame(defile); }; h = F.requestAnimationFrame(defile);
    const va = e => { if (e.pointerId === id) { e0 = e; sur(e); } }, bout = e => { if (e.pointerId !== id) return; F.cancelAnimationFrame(h); t.removeEventListener("pointermove", va); t.removeEventListener("pointerup", bout); t.removeEventListener("pointercancel", bout); montreAimant(null); dis(e, ""); if (fin) fin(e); }; t.addEventListener("pointermove", va); t.addEventListener("pointerup", bout); t.addEventListener("pointercancel", bout);
  }
  function promene(ev) { const va = e => { let t = tA(e.clientX); if (!e.altKey && !E.enLecture()) { const p = aimante(t, E.pl().l.flatMap(x => [x.de, x.a]).concat(E.P().t.flatMap(i => [i.de, i.de + i.d])), 6); if (p != null) t = p; } E.va(borne(t, 0, duree())); }; va(ev); tire(ev, va); }
  function rangA(x) { const t = tA(x), l = E.pl().l; let n = 0; while (n < l.length && t > (l[n].de + l[n].a) / 2) n++; return n; }

  zone.addEventListener("pointerdown", ev => {
    if (ev.button) return; const b = ev.target.closest(".tp-m"), j = ev.target.closest(".tp-joint"); if (ev.target.closest(".tp-plus") || ev.offsetX > zone.clientWidth && ev.target === zone) return;
    if (j) { ev.preventDefault(); E.choisit({ g: "p", id: j.dataset.id }); return; } if (!b) { if (ev.target !== regle && !ev.target.closest(".tp-tete")) E.choisit(null); promene(ev); return; }
    const g = b.dataset.g, id = b.dataset.id, bord = ev.target.dataset.b, fondu = ev.target.dataset.f; if (fondu) tireFondu(ev, id, fondu); else if (bord) tireBord(ev, g, id, bord); else bougeBloc(ev, g, id, b);
  });
  function bougeBloc(ev, g, id, b) {
    const x0 = ev.clientX, s0 = zone.scrollLeft, P0 = E.P(), suite = "bouge" + ev.timeStamp, t0 = tA(x0), deja = (E.sel() || {}).id === id; let loin = false, cible = -1; if (!deja || g !== "c") E.choisit({ g, id }, g === "c" ? { sans: 1 } : null);
    tire(ev, e => {
      const dx = e.clientX - x0 + zone.scrollLeft - s0; if (!loin && Math.abs(dx) < 5) return; if (!loin) { loin = true; b.classList.add("va"); geste = { bouge: 1 }; }
      if (g === "c") {                // un morceau change de place dans le film
        if (P0.c.length < 2) return; b.style.transform = `translate(${dx}px,-7px)`; const n = rangA(e.clientX), i = P0.c.findIndex(c => c.id === id); cible = n === i || n === i + 1 ? -1 : n; ici.hidden = cible < 0; if (cible >= 0) { const l = E.pl().l, t = n < l.length ? l[n].de + l[n].te / 2 : l[l.length - 1].a; ici.style.left = X(t) + "px"; ici.style.top = hautT - 4 + "px"; ici.style.height = HT.c + 8 + "px"; } return;
      }
      const k = g === "t" ? "t" : "s", o = P0[k].find(y => y.id === id), L = g === "t" ? o.d : longS(o); let de = o.de + dx / pps, colle = null; if (!e.altKey) { const l = bords(id), a = aimante(de, l), z = aimante(de + L, l); if (a != null && (z == null || Math.abs(a - de) <= Math.abs(z - de - L))) { de = a; colle = a; } else if (z != null) { de = z - L; colle = z; } } de = borne(de, 0, Math.max(0, E.pl().tout - .1)); montreAimant(colle);
      const N = E.copie(P0); N[k].find(y => y.id === id).de = Math.round(de * 1e4) / 1e4; E.pose(P0, N, "Déplacer", suite); dis(e, ditHeure(de));
    }, e => {
      b.classList.remove("va"); b.style.transform = ""; ici.hidden = true; geste = null; if (!loin) { if (g === "c") { const x = E.pl().l.find(y => y.c.id === id); if (x) E.va(borne(t0, x.de + x.te, Math.max(x.de + x.te, x.a - x.ts - .001))); } return; }
      if (g === "c" && cible >= 0) { const N = E.copie(P0), i = N.c.findIndex(c => c.id === id), c = N.c.splice(i, 1)[0]; N.c.splice(cible > i ? cible - 1 : cible, 0, c); E.pose(P0, N, "Déplacer le morceau"); const x = E.pl().l.find(y => y.c.id === id); E.va(x.de + x.te + .001); voitTete(); } else dessine();
    });
  }
  function tireBord(ev, g, id, bord) {      // raccourcir ou rallonger ; ce qu'on voit est l'image du bord
    const x0 = ev.clientX, s0 = zone.scrollLeft, P0 = E.P(), pl0 = E.pl(), suite = "bord" + ev.timeStamp, T0 = E.temps(), gauche = bord === "g", fixes = bords(id); E.choisit({ g, id }, { sans: 1 }); geste = { fixe: g === "c" };
    tire(ev, e => {
      const N = E.copie(P0); let dt = (e.clientX - x0 + zone.scrollLeft - s0) / pps;
      if (g === "c") {
        const x = pl0.l.find(y => y.c.id === id), c = N.c.find(y => y.id === id), S = E.source(c.s), V = StudioVitesse, c0 = x.c, bt = gauche ? x.de + x.te / 2 : x.a - x.ts / 2; if (!e.altKey) { const p = aimante(bt + dt, fixes); if (p != null) dt = p - bt; montreAimant(p != null && gauche === false ? p : null); }
        if (c.g === "video") { const fin = S ? S.duree : c.b, s = V.quand(c0, gauche ? dt : V.duree(c0) + dt), mini = Math.max(MINI * V.a(c0, s), 1 / (S && S.ips || 25)); if (gauche !== !!c.inv) c.a = Math.round(borne(s, 0, c.b - mini) * 1e5) / 1e5; else c.b = Math.round(borne(s, c.a + mini, fin) * 1e5) / 1e5; if (gauche) recale(c, V.ou(c0, c.inv ? c.b : c.a)); }
        else c.d = Math.round(borne((c.d || 4) + (gauche ? -dt : dt), .1, 600) * 1e4) / 1e4;
        E.pose(P0, N, gauche ? "Début du morceau" : "Fin du morceau", suite); const y = E.pl().l.find(k => k.c.id === id); fond.style.transition = ""; fond.style.transform = gauche ? `translateX(${(x.d - y.d) * pps}px)` : ""; E.va(gauche ? y.de + y.te + .001 : y.a - y.ts - .02, { vue: 1 }); dis(e, court(y.d)); return;
      }
      if (g === "t") { const i = N.t.find(y => y.id === id), bt = gauche ? i.de : i.de + i.d; if (!e.altKey) { const p = aimante(bt + dt, fixes); if (p != null) dt = p - bt; montreAimant(p); } const S = i.g === "video" && E.source(i.s), V = StudioVitesse; if (gauche) { let d = borne(dt, -i.de, i.d - .1); if (S) { d = Math.max(d, V.ou(i, i.inv ? S.duree : 0)); i[i.inv ? "b" : "a"] = V.quand(i, d); } i.de += d; i.d -= d; } else { i.d = Math.max(.1, i.d + dt); if (S) i.d = Math.min(i.d, V.duree(i)); } for (const k of ["a", "b", "de", "d"]) if (i[k] != null && (!/^[ab]$/.test(k) || S)) i[k] = Math.round(i[k] * 1e4) / 1e4; E.pose(P0, N, "Durée", suite); dis(e, court(i.d)); return; }
      const c = N.s.find(y => y.id === id), S = E.source(c.s), V = StudioVitesse, L = longS(P0.s.find(y => y.id === id)), bt = gauche ? c.de : c.de + L; if (!e.altKey) { const p = aimante(bt + dt, fixes); if (p != null) dt = p - bt; montreAimant(p); }
      if (c.boucle) { if (gauche) { const d = borne(dt, -c.de, L - .1); c.de += d; c.d = L - d; } else c.d = Math.max(.1, L + dt); } else if (gauche) { const d = borne(dt, Math.max(-c.de, c.inv ? V.ou(c, S ? S.duree : c.b) : V.ou(c, 0)), V.duree(c) - .1), s = V.quand(c, d); c.de += d; if (c.inv) c.b = s; else c.a = s; recale(c, d); } else { const s = V.quand(c, Math.max(.1, L + dt)); if (c.inv) c.a = borne(s, 0, c.b); else c.b = borne(s, c.a + .05, S ? S.duree : c.b); }
      for (const k of ["a", "b", "de", "d"]) if (c[k] != null) c[k] = Math.round(c[k] * 1e5) / 1e5; E.pose(P0, N, "Durée du son", suite); const C = E.P().s.find(y => y.id === id); dis(e, court(longS(C)));
    }, () => {
      const f = geste && geste.fixe, g0 = gauche ? parseFloat((/\((-?[\d.]+)px/.exec(fond.style.transform) || [0, 0])[1]) : 0; geste = null; if (f) { const s = zone.scrollLeft; if (g0) { zone.scrollLeft = Math.max(0, s - g0); const reste = g0 - (s - zone.scrollLeft); fond.style.transform = reste ? `translateX(${reste}px)` : ""; F.requestAnimationFrame(() => { fond.style.transition = "transform .16s"; fond.style.transform = ""; }); } E.va(borne(T0, 0, duree())); } dessine();
    });
  }
  function recale(c, d) { if (c.vpts) c.vpts = c.vpts.map(p => [Math.round((p[0] - d) * 1e4) / 1e4, p[1]]); }      // la ligne de volume reste sur les mêmes instants du son
  function tireFondu(ev, id, f) { const x0 = ev.clientX, P0 = E.P(), suite = "fondu" + ev.timeStamp, c0 = P0.s.find(y => y.id === id), L = longS(c0), k = f === "e" ? "fe" : "fs"; E.choisit({ g: "s", id }, { sans: 1 }); tire(ev, e => { const d = (e.clientX - x0) / pps * (f === "e" ? 1 : -1), v = borne((c0[k] || 0) + d, 0, L), N = E.copie(P0), c = N.s.find(y => y.id === id); if (v < .05) delete c[k]; else c[k] = Math.round(v * 100) / 100; E.pose(P0, N, f === "e" ? "Le son arrive doucement" : "Le son s'en va doucement", suite); dis(e, court(v)); }); }
  zone.addEventListener("dblclick", ev => { const b = ev.target.closest(".tp-m"); if (b) E.ouvre({ g: b.dataset.g, id: b.dataset.id }); });
  zone.addEventListener("contextmenu", ev => { const b = ev.target.closest(".tp-m"); ev.preventDefault(); if (!b) return; E.choisit({ g: b.dataset.g, id: b.dataset.id }, { sans: 1 }); E.menu(ev, b.dataset.g); });
  zone.addEventListener("dragstart", ev => ev.preventDefault());

  /* ---------- voir de plus près ---------- */
  function zoome(n, px) {             // sans que bouge l'instant sous la souris, sinon le curseur, sinon le milieu
    const r = zone.getBoundingClientRect(), x = X(E.temps()) - zone.scrollLeft, a = px != null ? px - r.left : x > 0 && x < r.width ? x : r.width / 2, t = (a + zone.scrollLeft - BORD) / pps, mini = Math.min(plein(), 4); pps = borne(n, mini, MAXI); tout = Math.abs(pps / plein() - 1) < .01; dessine(); zone.scrollLeft = Math.max(0, X(t) - a); peint();
  }
  zone.addEventListener("wheel", ev => { const f = ev.deltaMode === 1 ? 16 : 1; if (ev.ctrlKey || ev.metaKey) { ev.preventDefault(); zoome(pps * Math.exp(-borne(ev.deltaY * f, -60, 60) * .012), ev.clientX); } else if (!ev.deltaX && !ev.shiftKey && zone.scrollHeight <= zone.clientHeight + 2) { ev.preventDefault(); zone.scrollLeft += ev.deltaY * f; } }, { passive: false });
  let pince = 1; ["gesturestart", "gesturechange", "gestureend"].forEach(n => zone.addEventListener(n, ev => { ev.preventDefault(); if (n === "gesturestart") pince = pps; else if (n === "gesturechange") zoome(pince * ev.scale, ev.clientX); }));
  zone.addEventListener("scroll", peint, { passive: true });
  curseur.addEventListener("input", () => { const m = Math.min(plein(), 4); geste = geste || {}; zoome(m * (MAXI / m) ** (curseur.value / 100)); }); curseur.addEventListener("change", () => { geste = null; });
  const BARRE = { joue: () => E.joue(), debut: () => { E.va(0); zone.scrollLeft = 0; }, recule: () => E.image(-1), avance: () => E.image(1), moins: () => zoome(pps / 1.5), plus: () => zoome(pps * 1.5), tout: () => { tout = true; pps = 0; dessine(); zone.scrollLeft = 0; } };
  hote.addEventListener("click", ev => { const j = ev.target.closest(".tp-joint"); if (j && !ev.detail) return E.choisit({ g: "p", id: j.dataset.id });      // au clavier
    const b = ev.target.closest("[data-t]"); if (!b || b.disabled) return; const k = b.dataset.t; if (BARRE[k]) BARRE[k](); else E.gestes[k](b); });
  const HAUTEUR = "mep-studio-temps", tirette = q(".tp-tire"), poseH = h => { hote.parentNode.style.setProperty("--tp-h", h + "px"); }; try { const h = +localStorage.getItem(HAUTEUR); if (h > 130) poseH(Math.min(h, 560)); } catch (e) {}
  tirette.addEventListener("pointerdown", ev => { if (ev.button) return; const y0 = ev.clientY, h0 = hote.clientHeight; let h = h0; tire(ev, e => { h = Math.round(borne(h0 + y0 - e.clientY, 140, Math.max(200, hote.parentNode.clientHeight - 220))); poseH(h); }, () => { try { localStorage.setItem(HAUTEUR, h); } catch (e) {} }); }); tirette.addEventListener("dblclick", () => { hote.parentNode.style.removeProperty("--tp-h"); try { localStorage.removeItem(HAUTEUR); } catch (e) {} });
  const veille = new F.ResizeObserver(() => dessine()); veille.observe(zone);
  return {
    dessine, peint, tete: tete_, rangA, zoome: k => zoome(pps * k), voitTete, ditHeure, court, longS, recale, pps: () => pps,
    lecture: oui => { const b = q(".tp-joue"); b.innerHTML = ic(oui ? "pause" : "joue"); b.classList.toggle("on", oui); }, mini: (S, t) => { const v = vue(S, t, 1); if (!v) travaille(); return v; },
    oublie: S => { vues.delete(S); demandes = demandes.filter(d => d.S !== S); if (fil && fil.S === S) { fil.ferme(); fil = null; } },
    ferme() { fini = true; clearTimeout(repos); veille.disconnect(); demandes = []; if (prevu) F.cancelAnimationFrame(prevu); if (fil) fil.ferme(); fil = null; vues.clear(); },
  };
}
