/* Origami Atelier : les dégradés, réglés à la souris. La fenêtre « Dégradé » (ATELIER_FENETRE, flottant.js) montre un grand aperçu où l'on tire la
   direction ou le centre, une bande où l'on glisse les couleurs (un clic en ajoute une, la tirer hors de la bande la retire), la couleur
   choisie, et des dégradés tout faits. Le volet de droite n'en garde qu'un aperçu (Degrades.bande).
   Un dégradé est rangé comme avant : { t : "" en ligne, "rad" en rond, "con" en éventail ; a : l'angle ; x, y : le centre ; c1, p1, c2, p2, c3, p3 }.
   À partir de quatre couleurs s'y ajoute s : [[couleur, place], …], qui passe devant c1, c2, c3 (voir degrade() dans moteur.js).
   Degrades.fenetre(source) sert à d'autres réglages que le fond : source = { titre, lit() → le dégradé ou rien, ecrit(le dégradé) }. */
"use strict";
const Degrades = (() => {
  let R = null, src = null, D = null, i = 0, suivie = "";      // D : le dégradé montré { t, a, x, y, s } ; i : la couleur choisie
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), rond = v => Math.round(v * 10) / 10, HAUT = { "": "En ligne", rad: "En rond", con: "En éventail" };
  /* ---------- couleurs ---------- */
  const alpha = v => { const a = alphaCouleur(v); return a === "" ? 100 : a; };
  const montre = v => { const h = hexCouleur(v) || "#9781ff", a = alpha(v); return a >= 100 ? h : h + Math.round(a * 2.55).toString(16).padStart(2, "0"); };      // la couleur du moment, sans variable du thème (l'appli ne les a pas)
  const pleine = v => HEX.test(v || "") || couleurLiee(v) ? v : hexRgb(v) || "#9781ff";
  function melange(p, q, k) {         // la couleur entre deux autres, comme le navigateur la peint
    const f = v => { const h = hexCouleur(v) || "#000000", a = alpha(v) / 100; return [1, 3, 5].map(n => parseInt(h.slice(n, n + 2), 16)).concat(a); };
    const a = f(p), b = f(q), o = a[3] + (b[3] - a[3]) * k, c = [0, 1, 2].map(n => o ? Math.round((a[n] * a[3] * (1 - k) + b[n] * b[3] * k) / o) : a[n]);
    return "#" + c.map(n => borne(n, 0, 255).toString(16).padStart(2, "0")).join("") + (o < 0.995 ? Math.round(o * 255).toString(16).padStart(2, "0") : "");
  }
  /* ---------- du réglage à la fenêtre, et retour ---------- */
  function ouvreD(d) {
    const s = (Array.isArray(d.s) && d.s.length > 1 ? d.s : d.c3 ? [[d.c1, d.p1], [d.c2, d.p2 == null ? 50 : d.p2], [d.c3, d.p3]] : [[d.c1, d.p1], [d.c2, d.p2]]).map((x, n, l) => [pleine(x[0]), x[1] == null ? (n === l.length - 1 ? 100 : 0) : +x[1]]);
    for (let n = 1; n < s.length; n++) s[n][1] = Math.max(s[n][1], s[n - 1][1]);      // une place plus petite que celle d'avant compte pour celle d'avant
    return { t: d.t || "", a: d.a, x: d.x, y: d.y, s };
  }
  function fermeD(D_) {
    const d = {}; if (D_.t) d.t = D_.t; ["a", "x", "y"].forEach(k => { if (D_[k] != null) d[k] = D_[k]; });
    const s = D_.s;
    if (s.length <= 3) s.forEach((x, n) => { d["c" + (n + 1)] = x[0]; d["p" + (n + 1)] = rond(x[1]); });
    else { d.c1 = s[0][0]; d.c2 = s[s.length - 1][0]; d.s = s.map(x => [x[0], rond(x[1])]); }
    return d;
  }
  const vu = D_ => ({ t: D_.t, a: D_.a, x: D_.x, y: D_.y, s: D_.s.map(x => [montre(x[0]), rond(x[1])]) });
  const enCss = D_ => degrade(vu(D_));
  const enLigne = D_ => degrade({ a: 90, s: vu(D_).s });
  const angle = () => D.a == null ? (D.t === "con" ? 0 : 180) : D.a, cx = () => D.x == null ? 50 : D.x, cy = () => D.y == null ? 50 : D.y;

  const FOND = {                      // le fond des objets choisis
    titre: "Dégradé",
    lit: () => { const c = (P.el[sel] || {}).c; return c && c.deg && c.deg.c1 && c.deg.c2 ? c.deg : null; },
    ecrit: d => { (sels.length ? sels : [sel]).forEach(s => { if (s) itemDe(s, true).c.deg = copie(d); }); },
  };
  function pose(fini) {               // la page suit pendant le geste ; un geste entier ne fait qu'un pas dans « Annuler »
    if (jadis || !D) return;
    if (D.s.some(x => couleurLiee(x[0]))) fixeTheme();
    src.ecrit(fermeD(D)); rendu();
    if (fini) { valide(); peint(); note(); }
  }
  const note = () => { suivie = JSON.stringify([sels, src && src.lit()]); };

  /* ---------- la fenêtre ---------- */
  async function fenetre(source) {
    if (!source && !FOND.lit()) return;
    const r = await window.ATELIER_FENETRE("degrade", (source || FOND).titre || "Dégradé", 350, 660);
    if (!r) return;
    src = source || FOND;
    if (R !== r) {
      R = r; r.classList.add("deg"); branche(r); ecarteFenetre(r, "degrade");
      r.addEventListener("atelier-ferme", () => { if (R === r) R = src = D = null; }, { once: true });
    }
    relit(true);
  }
  function relit(neuf) { const d = src.lit(); D = d ? ouvreD(d) : null; if (neuf || !D) i = 0; else i = Math.min(i, D.s.length - 1); note(); dessine(); }
  function suit() {                   // à chaque dessin du volet : un autre objet choisi, un « Annuler »
    if (!R) return;
    const s = JSON.stringify([sels, src.lit()]); if (s === suivie) return;
    relit(JSON.stringify(JSON.parse(suivie || "[[]]")[0]) !== JSON.stringify(sels));
  }
  const tousFaits = () => {
    const c = couleursTheme().map(x => ecritLiee(x.id, x.v.slice(0, 7))), l = [];
    for (let a = 0; a < c.length && l.length < 4; a++) for (let b = a + 1; b < c.length && l.length < 4; b++) if (a > 1 || b > 2) l.push([[c[a], 0], [c[b], 100]]);
    return l.concat([["#9781ff", "#ed11ff"], ["#281467", "#9781ff", "#ffd6f5"], ["#0b0a10", "#281467"], ["#ff5f6d", "#ffc371"], ["#f83600", "#f9d423"], ["#fc466b", "#3f5efb"], ["#00c6ff", "#0072ff"], ["#11998e", "#38ef7d"],
      ["#134e5e", "#71b280"], ["#0f2027", "#203a43", "#2c5364"], ["#fdfbfb", "#d7d2cc"], ["#833ab4", "#fd1d1d", "#fcb045"], ["#ff0040", "#ff9900", "#ffee00", "#22cc66", "#2277ff", "#9933ff"], ["#000000", "#00000000"], ["#ffffff", "#ffffff00"], ["#9781ff", "#9781ff00"]].map(x => x.map((k, n) => [k, Math.round(n * 100 / (x.length - 1))])));
  };
  let faits = [];
  function dessine() {
    if (!R) return;
    if (!D) { R.innerHTML = `<p class="petit">${sel && src === FOND ? "L'objet choisi n'a pas de dégradé." : "Choisir dans la page un objet qui a un dégradé."}</p>${sel && panneau.querySelector('[data-act="degrade"]') ? `<div class="outils"><button data-neuf class="fort">Lui en donner un</button></div>` : ""}`; return; }
    faits = tousFaits();
    R.innerHTML = `<div class="segs deg-sorte">${Object.keys(HAUT).map(t => `<button data-t="${t}">${HAUT[t]}</button>`).join("")}</div>
      <div class="deg-vue damier"><i class="deg-peint"></i><svg><line/></svg><b class="deg-centre" title="Glisser : le centre du dégradé"></b><b class="deg-bout" title="Glisser : la direction (Maj : de 15° en 15°)"></b></div>
      <div class="deg-nombres"></div>
      <div class="deg-bande damier" title="Un clic ajoute une couleur"><i></i><div class="deg-arrets"></div></div>
      <p class="petit">Glisser une couleur la déplace, un clic sur la bande en ajoute une, la tirer vers le bas la retire.</p>
      <div class="deg-couleur"></div>
      <div class="outils"><button data-f="inverse">⇄ Inverser</button><button data-f="egal">Espacer également</button></div>
      <h4>Tout faits</h4><div class="deg-faits">${faits.map((s, n) => `<button data-fait="${n}" class="damier" title="Prendre ces couleurs"><i style="background:${esc(enLigne({ s }))}"></i></button>`).join("")}</div>`;
    nombres(); arrets(); teinte(); peintVue();
  }
  function peintVue() {               // ce qui bouge pendant un geste : l'aperçu, les prises, les nombres
    const V = R.querySelector(".deg-vue"), W = V.clientWidth, H = V.clientHeight, a = angle() * Math.PI / 180, t = D.t;
    V.querySelector(".deg-peint").style.background = enCss(D); R.querySelector(".deg-bande>i").style.background = enLigne(D);
    R.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === t));
    const C = V.querySelector(".deg-centre"), B = V.querySelector(".deg-bout"), L = V.querySelector("line"), x = t ? cx() * W / 100 : W / 2, y = t ? cy() * H / 100 : H / 2, r = Math.min(W, H) * 0.38;
    C.hidden = !t; C.style.left = x + "px"; C.style.top = y + "px"; B.hidden = t === "rad"; L.style.display = t === "rad" ? "none" : "";
    const dx = Math.sin(a) * r, dy = -Math.cos(a) * r, bx = borne(x + dx, 9, W - 9), by = borne(y + dy, 9, H - 9);
    B.style.left = bx + "px"; B.style.top = by + "px";
    [["x1", t ? x : x - dx], ["y1", t ? y : y - dy], ["x2", bx], ["y2", by]].forEach(k => L.setAttribute(k[0], k[1]));
    R.querySelectorAll(".deg-nombres input").forEach(n => { if (n !== n.ownerDocument.activeElement) n.value = Math.round({ a: angle(), x: cx(), y: cy() }[n.dataset.n]); });
    R.querySelectorAll(".deg-arrets b").forEach((b, n) => { b.style.left = D.s[n][1] + "%"; b.querySelector("i").style.background = montre(D.s[n][0]); b.classList.toggle("on", n === i); });
    const p = R.querySelector("[data-place]"); if (p && p !== p.ownerDocument.activeElement) p.value = rond(D.s[i][1]);
  }
  const case_ = (nom, k, min, max, u) => `<label>${nom} <input type="number" data-n="${k}" min="${min}" max="${max}"><span class="petit">${u}</span></label>`;
  function nombres() { R.querySelector(".deg-nombres").innerHTML = (D.t === "rad" ? "" : case_("Angle", "a", 0, 360, "°")) + (D.t ? case_("Centre ↔", "x", 0, 100, "%") + case_("↕", "y", 0, 100, "%") : `<div class="segs">${[[0, "↑"], [45, "↗"], [90, "→"], [135, "↘"], [180, "↓"], [225, "↙"], [270, "←"], [315, "↖"]].map(x => `<button data-angle="${x[0]}" title="${x[0]}°">${x[1]}</button>`).join("")}</div>`); }
  function arrets() { R.querySelector(".deg-arrets").innerHTML = D.s.map((x, n) => `<b tabindex="0" data-i="${n}" role="slider" aria-label="Couleur ${n + 1}" class="damier"><i></i></b>`).join(""); }
  function teinte() {
    const v = D.s[i][0], l = couleurLiee(v), past = (c, val, plus) => `<i class="${plus}${(l ? val === ecritLiee(l.id, l.hex) || (couleurLiee(val) || {}).id === l.id : !couleurLiee(val) && val.toLowerCase() === (hexCouleur(v) || "")) ? " on" : ""}" style="background:${c}" data-c="${esc(val)}"></i>`;
    R.querySelector(".deg-couleur").innerHTML = `<div class="deg-rang"><input type="color" data-couleur value="${hexCouleur(v) || "#9781ff"}" title="La couleur choisie sur la bande"><label>Opacité <input type="number" data-alpha-deg min="0" max="100" step="5" value="${alpha(v)}"><span class="petit">%</span></label><label>Place <input type="number" data-place min="0" max="100" value="${rond(D.s[i][1])}"><span class="petit">%</span></label><button data-f="retire" title="Retirer cette couleur"${D.s.length < 3 ? " disabled" : ""}>🗑</button></div>
      <div class="pastilles">${couleursTheme().map(c => past(c.v, ecritLiee(c.id, c.v.slice(0, 7)), "liee")).join("")}${COULEURS.map(c => past(c, c, "")).join("")}</div>`;
  }
  const choisit_ = n => { i = n; teinte(); peintVue(); };
  function retire(n) { if (D.s.length < 3) return false; D.s.splice(n, 1); i = Math.min(n, D.s.length - 1); arrets(); teinte(); peintVue(); return true; }
  function range_() { const x = D.s[i]; D.s.sort((a, b) => a[1] - b[1]); i = D.s.indexOf(x); }
  function ajoute(p) {
    const s = D.s, n = s.findIndex(x => x[1] > p), a = n < 0 ? s[s.length - 1] : s[Math.max(0, n - 1)], b = n < 0 ? a : s[n], k = b[1] > a[1] ? borne((p - a[1]) / (b[1] - a[1]), 0, 1) : 0;
    const x = [melange(a[0], b[0], k), rond(p)]; s.splice(n < 0 ? s.length : n, 0, x); i = s.indexOf(x); arrets(); teinte(); peintVue();
  }

  /* ---------- les gestes ---------- */
  function tire(ev, bouge, fin) {     // un écran par-dessus tout, le temps du geste : sans lui, la page (un cadre à part) garde les mouvements
    const W = R.ownerDocument.defaultView, e = R.ownerDocument.createElement("div"); e.className = "flot-ecran"; e.style.cursor = "grabbing"; R.ownerDocument.body.appendChild(e);
    let image = 0, der = null; const passe = () => { image = 0; if (R && D && der) bouge(der); };
    const b = x => { der = x; if (!image) image = W.requestAnimationFrame(passe); }, f = () => { ["pointermove", "pointerup", "pointercancel", "blur"].forEach(n => W.removeEventListener(n, n === "pointermove" ? b : f, true)); if (image) { W.cancelAnimationFrame(image); passe(); } e.remove(); if (R && D) { if (fin) fin(); pose(true); } };
    W.addEventListener("pointermove", b, true); W.addEventListener("pointerup", f, true); W.addEventListener("pointercancel", f, true); W.addEventListener("blur", f, true);
  }
  function branche(r) {
    r.addEventListener("pointerdown", ev => {
      if (ev.button || !D) return;
      const t = ev.target, V = t.closest(".deg-vue"), A = t.closest(".deg-arrets b"), B = t.closest(".deg-bande");
      if (V) {
        ev.preventDefault();
        const q = V.getBoundingClientRect(), centre = D.t === "rad" || t.closest(".deg-centre"), va = e => {
          const x = e.clientX - q.left, y = e.clientY - q.top;
          if (centre) { D.x = Math.round(borne(x / q.width * 100, 0, 100)); D.y = Math.round(borne(y / q.height * 100, 0, 100)); if (!e.altKey) ["x", "y"].forEach(k => { if (Math.abs(D[k] - 50) < 3) D[k] = 50; }); }      // le milieu attire
          else { const X = D.t ? cx() * q.width / 100 : q.width / 2, Y = D.t ? cy() * q.height / 100 : q.height / 2; if (Math.hypot(x - X, y - Y) < 4) return; let a = Math.atan2(x - X, Y - y) * 180 / Math.PI; const pas = e.shiftKey ? 15 : 1; a = (Math.round(a / pas) * pas + 360) % 360; if (!e.shiftKey && !e.altKey) { const d = Math.round(a / 45) * 45; if (Math.abs(a - d) < 3) a = d % 360; } D.a = a; }
          peintVue(); pose();
        };
        va(ev); tire(ev, va);
      } else if (B) {
        ev.preventDefault();
        const q = B.getBoundingClientRect(), ou = e => borne((e.clientX - q.left) / q.width * 100, 0, 100);
        if (A) choisit_(+A.dataset.i); else { ajoute(ou(ev)); pose(); }
        const b0 = r.querySelectorAll(".deg-arrets b")[i]; b0.focus({ preventScroll: true });
        const x = D.s[i], ecart = A ? x[1] - ou(ev) : 0, x0 = ev.clientX; let parti = false, hors = false;
        tire(ev, e => {
          if (!parti && Math.hypot(e.clientX - x0, e.clientY - ev.clientY) < 3) return; parti = true;
          hors = D.s.length > 2 && (e.clientY > q.bottom + 45 || e.clientY < q.top - 45);
          x[1] = rond(borne(ou(e) + ecart, 0, 100)); const avant = i; range_(); if (avant !== i) arrets();
          peintVue(); const el = r.querySelectorAll(".deg-arrets b")[i]; if (el) el.classList.toggle("part", hors); pose();
        }, () => { if (hors) retire(i); else teinte(); });
      }
    });
    r.addEventListener("dragstart", ev => ev.preventDefault());
    r.addEventListener("dblclick", ev => { if (D && ev.target.closest(".deg-arrets b") && retire(i)) pose(true); });
    r.addEventListener("input", ev => {
      const e = ev.target, v = e.value === "" ? null : +e.value; if (!D) return;
      if (e.matches("[data-couleur]")) { const a = alpha(D.s[i][0]); D.s[i][0] = a < 100 ? avecAlpha(e.value, a) : e.value; }
      else if (e.matches("[data-alpha-deg]")) D.s[i][0] = avecAlpha(D.s[i][0], borne(v == null ? 100 : v, 0, 100));
      else if (e.matches("[data-place]")) { if (v == null) return; D.s[i][1] = borne(v, 0, 100); const avant = i; range_(); if (avant !== i) arrets(); }
      else if (e.dataset.n) D[e.dataset.n] = v == null ? undefined : e.dataset.n === "a" ? ((v % 360) + 360) % 360 : borne(v, 0, 100);
      else return;
      peintVue(); pose();
    });
    r.addEventListener("change", ev => { if (D && ev.target.matches("input")) { pose(true); teinte(); } });
    r.addEventListener("click", ev => {
      const b = ev.target.closest("button,.pastilles i"); if (!b) return;
      if (b.hasAttribute("data-neuf")) { const n = panneau.querySelector('[data-act="degrade"]'); if (n) n.click(); return; }
      if (!D) return;
      if (b.dataset.t != null) { D.t = b.dataset.t; nombres(); }
      else if (b.dataset.angle) D.a = +b.dataset.angle;
      else if (b.dataset.fait) { D.s = copie({ s: faits[+b.dataset.fait] }).s; i = 0; arrets(); teinte(); }
      else if (b.dataset.f === "inverse") { D.s = D.s.map(x => [x[0], rond(100 - x[1])]).reverse(); i = D.s.length - 1 - i; teinte(); }
      else if (b.dataset.f === "egal") D.s.forEach((x, n) => { x[1] = rond(n * 100 / (D.s.length - 1)); });
      else if (b.dataset.f === "retire") { if (!retire(i)) return; }
      else if (b.dataset.c) { const a = alpha(D.s[i][0]); D.s[i][0] = a < 100 ? avecAlpha(b.dataset.c, a) : b.dataset.c; teinte(); }
      else return;
      peintVue(); pose(true);
    });
    r.addEventListener("keydown", ev => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "z" && !ev.target.matches("input[type=number]")) { ev.preventDefault(); if (ev.shiftKey) recule(avenir, pile); else recule(pile, avenir); return; }
      const A = D && ev.target.closest && ev.target.closest(".deg-arrets b"); if (!A) return;
      const k = ev.key, d = (ev.shiftKey ? 10 : 1) * (/^Arrow(Left|Down)$/.test(k) ? -1 : /^Arrow(Right|Up)$/.test(k) ? 1 : 0);
      if (+A.dataset.i !== i) choisit_(+A.dataset.i);
      if (d) { D.s[i][1] = rond(borne(D.s[i][1] + d, 0, 100)); range_(); } else if (k === "Delete" || k === "Backspace") { if (!retire(i)) return; } else return;
      ev.preventDefault(); peintVue(); pose(true); r.querySelectorAll(".deg-arrets b")[i].focus();
    });
    if (r.ownerDocument.defaultView.ResizeObserver) new (r.ownerDocument.defaultView.ResizeObserver)(() => { if (R === r && D && r.querySelector(".deg-vue")) peintVue(); }).observe(r);
  }
  const bande = d => `<button class="deg-apercu damier" data-act="degradeOuvre" title="Ouvrir la fenêtre « Dégradé »"><i style="background:${esc(enCss(ouvreD(d)))}"></i></button>`;      // le dégradé, en petit, dans le volet de droite
  return { fenetre, suit, bande };
})();
