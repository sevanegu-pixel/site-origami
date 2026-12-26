/* Origami Atelier : les gestes sur les cases de valeur (les cases à chiffre et leurs curseurs), partout dans l'appli.
   - Glisser sur une case à chiffre : vers le haut la valeur monte, vers le bas elle descend. ⇧ : dix fois plus vite ; ⌥ : quatre fois plus
     finement. Un clic sans glisser reste un clic (on tape la valeur comme avant), un glissé de côté sélectionne le texte comme avant. La
     valeur s'arrête aux bornes de la case, sinon à celles de son curseur, qui s'allonge pour les pixels (sauf si on avait tapé une valeur au-delà : elle peut en revenir).
   - Double-clic sur une case du volet de droite, ou sur son curseur : la valeur revient à son point de départ. La case se vide : c'est 0
     pour un décalage, 100 % pour une luminosité, la valeur du gabarit pour une taille (departCase, dans panneau.js).
   Les cases ne savent rien de ces gestes : ils leur envoient les événements « input » puis « change » de la frappe, et tout un glissé ne
   fait qu'un pas dans « Annuler ». */
"use strict";
(() => {
  const SEUIL = 4, FLECHES = 18;      // en pixels : avant ce chemin, c'est un clic ; la bande des petites flèches, au bout de la case
  const estChiffre = i => !!i && i.tagName === "INPUT" && i.type === "number" && !i.disabled && !i.readOnly;
  const surFleches = (i, ev) => ev.clientX > i.getBoundingClientRect().right - FLECHES;
  const decimales = n => { const s = String(n), p = s.indexOf("."); return p < 0 ? 0 : s.length - p - 1; };
  const nombre = t => { const n = parseFloat(t); return isFinite(n) ? n : null; };
  const envoie = (i, n) => i.dispatchEvent(new Event(n, { bubbles: true }));
  const voisine = (i, type) => {      // le curseur d'une case à chiffre, ou la case d'un curseur : même réglage, même rangée
    const r = i.closest(".rang"), k = i.dataset.k;
    return (r && k && Array.from(r.querySelectorAll("input")).find(j => j !== i && j.type === type && j.dataset.k === k)) || null;
  };
  const depart = i => {               // la valeur d'une case vide : celle que montre son curseur, sinon celle du volet, sinon ce qu'elle annonce en gris
    const c = voisine(i, "range");
    if (c && nombre(c.value) != null) return nombre(c.value);
    if (i.dataset.k && typeof window.departCase === "function") return window.departCase(i);
    return nombre(i.placeholder) || 0;
  };

  let g = null;                       // le geste en cours : { i, id, x0, y0 } puis, une fois parti, sa valeur, son pas, ses bornes
  function part(ev) {
    const i = g.i, c = voisine(i, "range"), pas = nombre(i.step) || 1, v = i.value === "" ? depart(i) : nombre(i.value) || 0;
    let min = nombre(i.min), max = nombre(i.max), px = 2;
    if (c) {
      const a = nombre(c.min), b = nombre(c.max);
      const libre = !!c.dataset.libre;      // un réglage en pixels : son curseur s'allonge, il ne borne pas (etendCurseur, panneau.js)
      if (min == null && a != null && !(libre && a < 0)) min = Math.min(a, v);
      if (max == null && b != null && !libre) max = Math.max(b, v);
      if (a != null && b != null && b > a) px = Math.max(2, Math.min(8, 240 / ((b - a) / pas)));      // tout le curseur tient dans 240 px de chemin au moins
    }
    Object.assign(g, { parti: true, v, v0: i.value, pas, min, max, px, reste: 0, y: g.y0, dec: Math.max(decimales(pas), decimales(v)) });
    const d = i.ownerDocument; if (d.activeElement === i) i.blur();      // la case ne garde pas la main : le texte ne se sélectionne pas pendant le geste
    const s = d.getSelection(); if (s) s.removeAllRanges();
    try { i.setPointerCapture(g.id); } catch (e) {}  // le geste continue hors de la case, et au-dessus de la page
    d.documentElement.classList.add("glisse-case");
  }
  function bouge(ev) {
    if (!g || ev.pointerId !== g.id) return;
    if (!g.i.isConnected || !(ev.buttons & 1)) { finit(); return; }      // la case a disparu, ou le bouton a été lâché hors de la fenêtre
    if (!g.parti) {
      const dy = Math.abs(ev.clientY - g.y0);
      if (dy < SEUIL || dy < Math.abs(ev.clientX - g.x0)) return;
      part(ev);
    }
    ev.preventDefault();
    g.reste += g.y - ev.clientY; g.y = ev.clientY;
    const px = g.px * (ev.altKey ? 4 : 1), n = Math.trunc(g.reste / px);
    if (!n) return;
    g.reste -= n * px;
    let v = g.v + n * g.pas * (ev.shiftKey ? 10 : 1);
    if (g.min != null) v = Math.max(g.min, v);
    if (g.max != null) v = Math.min(g.max, v);
    v = +v.toFixed(g.dec);
    if (v === g.v) return;
    g.v = v; g.i.value = String(v); envoie(g.i, "input");
  }
  function finit() {
    const f = g; g = null;
    if (!f || !f.parti) return;
    f.i.ownerDocument.documentElement.classList.remove("glisse-case");
    try { f.i.releasePointerCapture(f.id); } catch (e) {}
    if (f.i.isConnected && f.i.value !== f.v0) envoie(f.i, "change");
  }
  /* ---------- où on les écoute : la page de l'appli, et chaque fenêtre à part de l'appli Mac, qui est un document à elle (mac.js) ---------- */
  function ecoute(d) {
    d.addEventListener("pointerdown", ev => {
      if (g) finit();
      const i = ev.target;
      if (ev.button || !ev.isPrimary || !estChiffre(i) || surFleches(i, ev)) return;
      g = { i, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY };
    }, true);
    d.addEventListener("pointermove", bouge, true);
    ["pointerup", "pointercancel"].forEach(n => d.addEventListener(n, ev => { if (g && ev.pointerId === g.id) finit(); }, true));
    d.defaultView.addEventListener("blur", () => { if (g) finit(); });
    d.addEventListener("dragstart", ev => { if (estChiffre(ev.target)) ev.preventDefault(); }, true);      // un chiffre sélectionné ne s'emporte pas à la souris : le geste reste un glissé de valeur
    /* le double-clic : la valeur de départ. Seulement là où une case vide veut dire « d'origine » : les cases du volet (data-k, data-alpha). */
    d.addEventListener("dblclick", ev => {
      const i = ev.target;
      if (!estChiffre(i) || !(i.dataset.k || i.dataset.alpha) || surFleches(i, ev)) return;      // deux clics pressés sur les petites flèches ne sont pas un double-clic sur la valeur
      ev.preventDefault(); revient(i);
    });
    d.addEventListener("mousedown", ev => {     // sur un curseur, le second clic ne le déplace pas une fois de plus : il le ramène
      const i = ev.target;
      if (ev.button || ev.detail !== 2 || !i || i.tagName !== "INPUT" || i.type !== "range" || i.disabled) return;
      const c = voisine(i, "number");
      if (!c) return;
      ev.preventDefault(); revient(c);
    }, true);
  }
  const revient = c => { if (c.value === "") return; c.value = ""; envoie(c, "input"); envoie(c, "change"); };
  ecoute(document);
  window.casesDans = ecoute;
})();
