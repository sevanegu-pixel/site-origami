/* Origami Atelier : la vitesse dans le Studio vidéo. Un morceau va à sa vitesse, ou à une vitesse qui change en route : une courbe, tirée à la souris ou choisie toute faite.
   Dans un morceau, une vidéo posée ou un son : v, sa vitesse (1 : comme filmé) ; vc : [[instant de la source, en secondes ; combien de fois v]…], rangés ; vk : la force de la courbe, 0 à 200 ; va : comment on va d'un point à l'autre, "" en douceur, "droit", "net" d'un coup.
   Les points se notent à l'heure de la source : ils restent sur les mêmes images quand on coupe, raccourcit ou retourne le morceau.
   StudioVitesse.quand(c, u) → l'instant de la source, u secondes après le début du morceau ; ou(c, s) → l'inverse ; duree(c) ; a(c, s) la vitesse à cet instant ; change(c, fn) change la vitesse, et le volume dessiné reste sur les mêmes sons.
   StudioRampe(E, K) → la courbe dans le volet : html(l), dessine(), tire(ev), doubleClic(ev), clic(bouton), essaie(tuile), tete(t). l : "c" le morceau, "t" la vidéo posée, "a" le son. */
"use strict";
const StudioVitesse = (() => {
  const LENT = .05, VITE = 20, borne = (v, a, b) => Math.max(a, Math.min(b, v)), doux = x => x * x * (3 - 2 * x), r5 = v => Math.round(v * 1e5) / 1e5, tables = new WeakMap();
  const varie = c => !!(c.vc && c.vc.length && !c.boucle), force = c => c.vk == null ? 1 : c.vk / 100;
  function brut(c, s) {               // ce que dit la courbe, avant sa force et la vitesse du morceau
    const l = c.vc; if (!l || !l.length) return 1; const n = l.length; if (s <= l[0][0]) return l[0][1]; if (s >= l[n - 1][0]) return l[n - 1][1]; let i = 0; while (s >= l[i + 1][0]) i++;
    if (c.va === "net") return l[i][1]; const x = (s - l[i][0]) / (l[i + 1][0] - l[i][0]), p = c.va === "droit" ? x : doux(x); return Math.exp(Math.log(l[i][1]) * (1 - p) + Math.log(l[i + 1][1]) * p);
  }
  const fois = (c, k) => borne((c.v || 1) * Math.pow(k, force(c)), LENT, VITE), a = (c, s) => varie(c) ? fois(c, brut(c, s)) : c.v || 1;
  function table(c) {                 // le temps du film à chaque instant de la source, depuis le premier point
    const l = c.vc; let h = l.length; for (let i = 0; i < l.length; i++) h = h * 1.37 % 1e9 + l[i][0] * 3.1 + l[i][1] * (i + 7.7); const t = tables.get(l), v = c.v || 1, k = force(c), va = c.va || ""; if (t && t.h === h && t.v === v && t.k === k && t.va === va) return t;
    const S = [l[0][0]], T = [0]; for (let i = 0; i < l.length - 1; i++) {
      const s0 = l[i][0], d = l[i + 1][0] - s0; if (d < 1e-7) continue; if (va === "net") { S.push(s0 + d); T.push(T[T.length - 1] + d / fois(c, l[i][1])); continue; }
      const m = borne(Math.ceil(d * 120), 24, 6000), e = d / m; let p = 1 / fois(c, l[i][1]); for (let j = 1; j <= m; j++) { const s = s0 + e * j, q = 1 / (j === m ? fois(c, l[i + 1][1]) : a(c, s)); S.push(s); T.push(T[T.length - 1] + e * (p + q) / 2); p = q; }
    }
    const r = { h, v, k, va, S, T, v0: fois(c, l[0][1]), v1: fois(c, l[l.length - 1][1]) }; tables.set(l, r); return r;
  }
  function passe(X, Y, x, p0, p1) {   // de l'un à l'autre, et tout droit au-delà des bouts
    const n = X.length - 1; if (x <= X[0]) return Y[0] + (x - X[0]) * p0; if (x >= X[n]) return Y[n] + (x - X[n]) * p1; let i = 0, j = n; while (j - i > 1) { const m = i + j >> 1; if (X[m] <= x) i = m; else j = m; } return Y[i] + (Y[j] - Y[i]) * (x - X[i]) / (X[j] - X[i]);
  }
  const film = (t, s) => passe(t.S, t.T, s, 1 / t.v0, 1 / t.v1), source = (t, u) => passe(t.T, t.S, u, t.v0, t.v1);
  function quand(c, u) { const d = c.a || 0; if (!varie(c)) return c.inv ? c.b - u * (c.v || 1) : d + u * (c.v || 1); const t = table(c); return c.inv ? source(t, film(t, c.b) - u) : source(t, film(t, d) + u); }
  function ou(c, s) { const d = c.a || 0; if (!varie(c)) return (c.inv ? c.b - s : s - d) / (c.v || 1); const t = table(c); return c.inv ? film(t, c.b) - film(t, s) : film(t, s) - film(t, d); }
  const duree = c => ou(c, c.inv ? c.a || 0 : c.b), cle = c => JSON.stringify([c.v || 1, c.vc || 0, c.vk == null ? 100 : c.vk, c.va || "", c.inv ? 1 : 0]);
  function change(c, fn) {
    const avant = Object.assign({}, c); fn(c); if (c.v === 1 || c.v == null) delete c.v; else c.v = Math.round(c.v * 1e4) / 1e4; if (!c.vc || !c.vc.length) { delete c.vc; delete c.vk; delete c.va; } else { c.vc = c.vc.slice().sort((x, y) => x[0] - y[0]).map(p => [r5(p[0]), Math.round(borne(p[1], .1, 10) * 1e3) / 1e3]); if (c.vk === 100 || c.vk == null) delete c.vk; if (!c.va) delete c.va; }
    if (c.vpts) c.vpts = c.vpts.map(p => [Math.round(ou(c, quand(avant, p[0])) * 1e4) / 1e4, p[1]]);
  }
  /* les courbes toutes faites : [où, de 0 à 1 dans le sens de la lecture ; combien de fois la vitesse] */
  const MODELES = {
    milieu: { nom: "Ralenti au milieu", p: [[.28, 1], [.42, .25], [.58, .25], [.72, 1]] }, heros: { nom: "Vite, lent, vite", p: [[.26, 3], [.4, .3], [.62, .3], [.76, 3]] }, eclair: { nom: "Vite au milieu", p: [[.25, 1], [.38, 5], [.62, 5], [.75, 1]] },
    accelere: { nom: "Accélère", p: [[0, .5], [1, 2.5]] }, ralentit: { nom: "Ralentit", p: [[0, 2.5], [1, .5]] }, arrive: { nom: "Arrive vite", p: [[.15, 5], [.42, 1]] }, part: { nom: "S'en va vite", p: [[.58, 1], [.85, 5]] },
    suspend: { nom: "Reste suspendu", p: [[.5, 1], [.78, .12]] }, vagues: { nom: "En vagues", p: [[0, .5], [.17, 2.2], [.33, .5], [.5, 2.2], [.67, .5], [.83, 2.2], [1, .5]] }, acoups: { nom: "Par à-coups", va: "net", p: [[0, 3], [.2, .4], [.3, 3], [.5, .4], [.6, 3], [.8, .4], [.9, 3]] },
  };
  const points = (c, m) => m.p.map(([x, k]) => [r5(c.inv ? c.b - x * (c.b - (c.a || 0)) : (c.a || 0) + x * (c.b - (c.a || 0))), k]).sort((x, y) => x[0] - y[0]);
  function pose(c, k) { change(c, c => { const m = MODELES[k]; if (!m) { delete c.vc; return; } c.vc = points(c, m); if (m.va) { c.va = m.va; if (c.inv) c.vc = c.vc.map((p, i, l) => [i ? l[i - 1][0] : c.a || 0, p[1]]); } else delete c.va; }); }      // d'un coup, et à l'envers : chaque palier commence de l'autre côté
  const reconnait = c => !c.vc || !c.vc.length ? "" : Object.keys(MODELES).find(k => { const d = { a: c.a, b: c.b, inv: c.inv }; pose(d, k); return JSON.stringify(d.vc) === JSON.stringify(c.vc); });
  function autour(c, s, k) {          // ralentir, ou accélérer, autour de cet instant ; le reste de la courbe ne bouge pas
    const L = c.b - (c.a || 0), w = Math.min(k < 1 ? .25 : .6, L * .16), t = Math.min(.35, L * .16), d = s - w - t, f = s + w + t, e0 = c.vc ? brut(c, d) : 1, e1 = c.vc ? brut(c, f) : 1; change(c, c => { c.vc = (c.vc || []).filter(p => p[0] < d - .01 || p[0] > f + .01).concat(c.va === "net" ? [[s - w, k], [s + w, e1]] : [[d, e0], [s - w, k], [s + w, k], [f, e1]]); });
  }
  return { quand, ou, duree, a, brut, force, varie, change, cle, MODELES, pose, reconnait, autour, LENT, VITE };
})();

function StudioRampe(E, K) {
  const VI = StudioVitesse, borne = (v, a, b) => Math.max(a, Math.min(b, v)), Z = () => E.P_(), Y = k => 50 - 50 * Math.log10(borne(k, .1, 10)), dit = v => (v < .1 ? Math.round(v * 1e3) / 1e3 : Math.round(v * 100) / 100).toLocaleString("fr") + " ×"; let fantome = null, roule = 0, onde = 0;
  const vise = (l, P) => K.visee(l, P || E.P()), debutDe = (l, c) => l === "c" ? (E.pl().l.find(y => y.c.id === c.id) || { de: 0 }).de : c.de || 0, g = () => E.volet.querySelector(".st-rampe"), lieu = (c, s) => { const p = (s - (c.a || 0)) / Math.max(1e-6, c.b - (c.a || 0)); return c.inv ? 1 - p : p; }, source = (c, p) => c.inv ? c.b - p * (c.b - (c.a || 0)) : (c.a || 0) + p * (c.b - (c.a || 0)), vu = (c, k) => Math.pow(k, VI.force(c));
  function trace(c, n) { let d = "", avant = null; for (let i = 0; i <= n; i++) { const p = i / n, y = Y(vu(c, VI.brut(c, source(c, p) + (c.inv ? -1e-6 : 1e-6)))); if (c.va === "net" && avant != null && Math.abs(y - avant) > .5) d += `H${(p * 100).toFixed(2)}`; d += `${d ? "L" : "M"}${(p * 100).toFixed(2)} ${y.toFixed(2)}`; avant = y; } return d; }
  const icone = m => { const c = { a: 0, b: 1, vc: m.p, va: m.va }; return `<svg viewBox="0 12 100 76" preserveAspectRatio="none"><path d="${trace(c, 50)}"/></svg>`; };
  function html(l) {
    const c = vise(l), on = VI.reconnait(c), varie = VI.varie(c); return `<div class="st-rampes"><button data-rampe="" data-l="${l}" class="${varie ? "" : "on"}"><svg viewBox="0 12 100 76" preserveAspectRatio="none"><path d="M0 50H100"/></svg>Régulière</button>${Object.entries(VI.MODELES).map(([k, m]) => `<button data-rampe="${k}" data-l="${l}" data-survol class="${on === k ? "on" : ""}">${icone(m)}${m.nom}</button>`).join("")}</div>
      <div class="st-ligne st-rampe" data-l="${l}"><canvas></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="g" d="M0 50H100"/><path class="f"/><path class="c"/></svg><small style="top:3px">10 ×</small><small style="top:50%;margin-top:-13px">1 ×</small><small style="bottom:3px">0,1 ×</small><u></u><b hidden></b></div><p class="st-rampedit"></p>
      <div class="st-deux"><button data-ici="0.25" data-l="${l}" title="Un ralenti à l'endroit où est le curseur, quatre fois plus lent ; la courbe le règle ensuite">Ralentir ici</button><button data-ici="3" data-l="${l}" title="Trois fois plus vite, à l'endroit où est le curseur">Accélérer ici</button></div>
      ${varie ? K.seg(l + ".va", [["", "En douceur", "D'un point à l'autre, sans à-coup"], ["droit", "Tout droit", "D'un point à l'autre, régulièrement"], ["net", "D'un coup", "La vitesse change d'un seul coup à chaque point"]], c.va || "") + K.rang(l + ".vk") : ""}<p>Cliquer sur la courbe pose un point : plus haut, plus vite ; plus bas, plus lent. Un double-clic l'enlève.</p>`;
  }
  const mots = c => { const d = VI.duree(c), f = (c.b - (c.a || 0)) / (c.v || 1); return VI.varie(c) ? `Il dure ${E.court(d)}, au lieu de ${E.court(f)} à vitesse régulière.` : `Il dure ${E.court(d)}.`; };
  function dessine() {
    const e = g(); if (fantome && fantome !== e) arrete(); if (!e) return; const l = e.dataset.l, c = vise(l); if (!c || c.b == null) return; const S = E.source(c.s), t = e.querySelector("canvas"), w = t.width = e.clientWidth * 2 || 540, h = t.height = e.clientHeight * 2 || 180, x = t.getContext("2d"), o = S && S.son && S.son.cretes(() => { clearTimeout(onde); onde = setTimeout(dessine, 140); }); x.clearRect(0, 0, w, h);
    if (o) { x.fillStyle = "#352e5c"; const N = Math.round(w / 2); for (let i = 0; i < N; i++) { const a = source(c, i / N), b = source(c, (i + 1) / N); let m = 0; for (let j = Math.max(0, Math.floor(Math.min(a, b) * o.pas)); j < Math.min(o.v.length, Math.ceil(Math.max(a, b) * o.pas)); j++) m = Math.max(m, o.v[j]); const y = m / 255 * h * .46; x.fillRect(i * 2, h / 2 - y, 1.4, y * 2); } }
    e.querySelector(".c").setAttribute("d", trace(c, 200)); if (!fantome) { e.querySelector(".f").setAttribute("d", ""); const d = e.parentNode.querySelector(".st-rampedit"); if (d) d.textContent = mots(c); }
    const P = c.vc || [], li = [...e.querySelectorAll("i")]; let n = 0; P.forEach((p, i) => { const q = lieu(c, p[0]); if (q < -1e-4 || q > 1.0001) return; const a = li[n++] || e.appendChild(e.ownerDocument.createElement("i")); a.dataset.i = i; a.style.left = q * 100 + "%"; a.style.top = Y(vu(c, p[1])) + "%"; a.title = dit(VI.a(c, c.va === "net" ? p[0] + 1e-6 : p[0])); }); li.slice(n).forEach(a => a.remove()); tete(E.temps());
  }
  function tete(t) {                  // où en est le film, sur la courbe
    if (fantome) return; const e = g(); if (!e) return; const l = e.dataset.l, c = vise(l), u = e.querySelector("u"); if (!c || c.b == null) return; const k = t - debutDe(l, c), dedans = k >= -.001 && k <= VI.duree(c) + .001; u.hidden = !dedans; if (dedans) u.style.left = borne(lieu(c, VI.quand(c, k)), 0, 1) * 100 + "%";
  }
  function pose(l, id, fn, nom, suite) { K.change(N => { const c = [...N.c, ...N.t, ...N.s].find(y => y.id === id); if (!c) return false; fn(c); }, nom, suite); }
  const tient = (l, c) => { if (l === "c") E.choisit({ g: "c", id: c.id }, { sans: 1 }); };      // le morceau qu'on règle reste celui-là, même si, plus court, il passe sous le curseur
  function tire(ev) {                 // rend vrai si la souris était sur la courbe
    const e0 = ev.target.closest && ev.target.closest(".st-rampe"); if (!e0) return false; if (ev.button) return true; ev.preventDefault(); const l = e0.dataset.l, c0 = vise(l); if (!c0) return true; let i = ev.target.dataset.i; tient(l, c0); const e = g() || e0;      // choisir le morceau peut repeindre le volet : la courbe est alors une autre
    const r = e.getBoundingClientRect(), f = Math.max(.05, VI.force(c0)), suite = "rampe" + ev.timeStamp, id = c0.id, bulle = e.querySelector("b"), ou = m => [source(c0, borne((m.clientX - r.left) / r.width, 0, 1)), Math.pow(10, borne(1 - (m.clientY - r.top) / r.height * 2, -1, 1) / f)]; let P = (c0.vc || []).map(p => p.slice());
    const aimant = k => { const v = Math.pow(k, f) * (c0.v || 1); for (const q of [1, .5, .25, 2, 4]) if (Math.abs(Math.log10(v / q)) < .035) return Math.pow(q / (c0.v || 1), 1 / f); return k; };
    const met = (q, s) => { pose(l, id, c => VI.change(c, c => { c.vc = q; }), "Dessiner la vitesse", suite); const c = vise(l); if (s != null && c && c.id === id) { const x = l === "c" ? E.pl().l.find(y => y.c.id === id) : null, u = VI.ou(c, s); E.va(x ? borne(x.de + u, x.de + x.te, Math.max(x.de + x.te, x.a - x.ts - .001)) : c.de + borne(u, 0, Math.max(0, (c.d || VI.duree(c)) - .001))); bulle.hidden = false; bulle.textContent = dit(VI.a(c, c.va === "net" ? s + 1e-6 : s)); const a = lieu(c, s); bulle.style.left = borne(a, .1, .9) * 100 + "%"; bulle.style.top = (Y(vu(c, VI.brut(c, c.va === "net" ? s + 1e-6 : s))) > 30 ? 4 : 70) + "%"; } else bulle.hidden = true; };
    if (i == null) { const n = ou(ev); if (Math.abs(Y(vu(c0, VI.brut(c0, n[0]))) - Y(Math.pow(n[1], f))) < 9) n[1] = VI.brut(c0, n[0]); else n[1] = aimant(n[1]); i = P.findIndex(p => p[0] > n[0]); if (i < 0) i = P.length; P.splice(i, 0, n); met(P, n[0]); } else { i = +i; met(P.length ? P : null, P[i][0]); }
    const a = Math.min(c0.a || 0, P[0][0]), b = Math.max(c0.b, P[P.length - 1][0]); try { e.setPointerCapture(ev.pointerId); } catch (x) {} let bouge = false;
    const va = m => { if (!bouge && Math.hypot(m.clientX - ev.clientX, m.clientY - ev.clientY) < 3) return; bouge = true; const q = P.map(p => p.slice()), loin = m.clientY < r.top - 34 || m.clientY > r.bottom + 34; if (loin) { q.splice(i, 1); met(q.length ? q : null, null); return; } const n = ou(m); n[0] = borne(n[0], i ? q[i - 1][0] + .01 : a, i < q.length - 1 ? q[i + 1][0] - .01 : b); if (!m.altKey) n[1] = aimant(n[1]); q[i] = n; met(q, n[0]); };
    const fin = () => { e.removeEventListener("pointermove", va); e.removeEventListener("pointerup", fin); e.removeEventListener("pointercancel", fin); bulle.hidden = true; E.fige(); }; e.addEventListener("pointermove", va); e.addEventListener("pointerup", fin); e.addEventListener("pointercancel", fin); return true;
  }
  function doubleClic(ev) {
    const e = ev.target.closest && ev.target.closest(".st-rampe"); if (!e) return false; const l = e.dataset.l, c = vise(l), r = e.getBoundingClientRect(); if (!c || !c.vc) return true; const i = c.vc.map((p, i) => [Math.hypot(lieu(c, p[0]) * r.width - ev.clientX + r.left, Y(vu(c, p[1])) / 100 * r.height - ev.clientY + r.top), i]).filter(x => x[0] < 16).sort((a, b) => a[0] - b[0])[0]; if (i) { pose(l, c.id, c => VI.change(c, c => { c.vc = c.vc.filter((p, j) => j !== i[1]); }), "Retirer un point"); dessine(); } return true;
  }
  function clic(bt) {
    const s = bt.dataset, c = (s.rampe !== undefined || s.ici) && vise(s.l); if (!c) return false; arrete(); tient(s.l, c); if (s.rampe !== undefined) pose(s.l, c.id, c => VI.pose(c, s.rampe), s.rampe ? "Vitesse : " + VI.MODELES[s.rampe].nom.toLowerCase() : "Vitesse régulière"); else { const q = borne(VI.quand(c, E.temps() - debutDe(s.l, c)), c.a || 0, c.b); pose(s.l, c.id, c => VI.autour(c, q, +s.ici), +s.ici < 1 ? "Ralentir ici" : "Accélérer ici"); } Z().montre(); return true;
  }
  function essaie(t) {                // la souris sur une courbe toute faite : la sienne se dessine, et un trait la parcourt à son allure
    const k = t && t.dataset.rampe, e = k && g(); arrete(); if (!e) return false; const c = Object.assign({}, vise(e.dataset.l)); VI.pose(c, k); e.querySelector(".f").setAttribute("d", trace(c, 200)); const d = e.parentNode.querySelector(".st-rampedit"); if (d) d.textContent = mots(c); const u = e.querySelector("u"), F = e.ownerDocument.defaultView, t0 = F.performance.now(), L = VI.duree(c), vite = Math.max(1, L / 4); fantome = e; e.classList.add("essai");
    const pas = () => { if (!fantome) return; u.hidden = false; u.style.left = borne(lieu(c, VI.quand(c, (F.performance.now() - t0) / 1000 * vite % (L + .3 * vite))), 0, 1) * 100 + "%"; roule = F.requestAnimationFrame(pas); }; pas(); return true;
  }
  function arrete() { if (!fantome) return; const e = fantome; fantome = null; e.ownerDocument.defaultView.cancelAnimationFrame(roule); e.classList.remove("essai"); e.querySelector(".f").setAttribute("d", ""); const c = vise(e.dataset.l), d = e.parentNode && e.parentNode.querySelector(".st-rampedit"); if (c && d) d.textContent = mots(c); tete(E.temps()); }
  return { html, dessine, tire, doubleClic, clic, essaie, arrete, tete, ferme() { arrete(); clearTimeout(onde); } };
}
