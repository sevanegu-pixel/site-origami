/* Origami Atelier : grossir ce qu'on regarde, à deux doigts sur le trackpad.
   Safari et l'appli Mac annoncent le pincement par des événements « gesture » ; les autres navigateurs, par une molette avec Ctrl.
   xpPince(e, fait) : à chaque pincement au-dessus de e, fait(k, x, y, debut) ; k : de combien grossir depuis l'appel d'avant, autour du point (x, y) de l'écran.
   xpLoupe(cadre, o) : l'image ou la vidéo posée dans ce cadre grossit sur place. Pincer la grossit, deux doigts (ou la souris) la promènent.
     o.clic : un clic sur l'image grossit ou remet. data-grande sur l'image : son adresse en pleine taille, prise dès qu'on grossit. */
"use strict";

function xpPince(e, fait, sansMolette) {
  let avant = 1, debut = true, dernier = 0;
  const seul = ev => { ev.preventDefault(); ev.stopPropagation(); };
  e.addEventListener("gesturestart", ev => { seul(ev); avant = 1; debut = true; });
  e.addEventListener("gesturechange", ev => { seul(ev); const k = ev.scale / avant; avant = ev.scale; if (k > 0 && isFinite(k)) fait(k, ev.clientX, ev.clientY, debut); debut = false; });
  e.addEventListener("gestureend", seul);
  if (!sansMolette) e.addEventListener("wheel", ev => {
    if (!ev.ctrlKey) return; seul(ev);
    const d = Math.max(-25, Math.min(25, ev.deltaY * (ev.deltaMode ? 16 : 1))), t = Date.now(); fait(Math.exp(-d / 100), ev.clientX, ev.clientY, t - dernier > 400); dernier = t;
  }, { passive: false });
}

function xpLoupe(cadre, o) {
  o = o || {};
  let m = null, z = 1, x = 0, y = 0, tire = null, traine = false;
  const prend = () => { const n = cadre.querySelector("img,video"); if (n !== m) { m = n; z = 1; x = y = 0; } return m; };
  function boite() {                  // la place du média au repos dans son cadre, et celle de l'image dans le média (qui peut avoir des bandes vides autour)
    const w = m.offsetWidth, h = m.offsetHeight, nw = m.naturalWidth || m.videoWidth, nh = m.naturalHeight || m.videoHeight, k = nw && nh ? Math.min(w / nw, h / nh) : 0, cw = k ? nw * k : w, ch = k ? nh * k : h;
    return { l: m.offsetLeft, t: m.offsetTop, cw, ch, dx: (w - cw) / 2, dy: (h - ch) / 2, nette: k ? 1 / k : 1 };
  }
  const borne = (t, ou, d, c, L) => c * z <= L + .5 ? (L - c * z) / 2 - d * z - ou : Math.min(-d * z - ou, Math.max(L - c * z - d * z - ou, t));      // plus petite que le cadre : au milieu ; plus grande : jamais de vide au bord
  function pose(doux) {
    if (!prend()) return;
    if (z < 1.005) { z = 1; x = y = 0; } else { const b = boite(); x = borne(x, b.l, b.dx, b.cw, cadre.clientWidth); y = borne(y, b.t, b.dy, b.ch, cadre.clientHeight); }
    m.style.transformOrigin = "0 0"; m.style.transition = doux ? "transform .16s ease-out" : ""; m.style.transform = z > 1 ? `translate(${x}px,${y}px) scale(${z})` : ""; cadre.classList.toggle("grossi", z > 1);
    const g = z > 1.3 && m.dataset.grande; if (g) { const i = m, n = new Image(); delete i.dataset.grande; n.onload = () => { if (i.isConnected) i.src = g; }; n.src = g; }
  }
  function zoome(k, X, Y, doux) {     // autour du point (X, Y) de l'écran ; sans point, au milieu
    if (!prend()) return;
    const r = cadre.getBoundingClientRect(), b = boite(), px = (X == null ? r.left + r.width / 2 : X) - r.left - cadre.clientLeft - b.l, py = (Y == null ? r.top + r.height / 2 : Y) - r.top - cadre.clientTop - b.t, v = Math.max(1, Math.min(Math.max(5, 2 * b.nette), z * k));
    x = px - (px - x) / z * v; y = py - (py - y) / z * v; z = v; pose(doux);
  }
  const remet = doux => { z = 1; pose(doux); };
  xpPince(cadre, (k, X, Y) => zoome(k, X, Y));
  cadre.addEventListener("wheel", ev => { if (ev.ctrlKey || !prend() || z === 1) return; ev.preventDefault(); ev.stopPropagation(); const l = ev.deltaMode ? 16 : 1; x -= ev.deltaX * l; y -= ev.deltaY * l; pose(); }, { passive: false });
  cadre.addEventListener("pointerdown", ev => {
    traine = false; if (ev.button || !prend() || z === 1 || ev.target !== m || m.tagName !== "IMG") return;
    ev.preventDefault(); cadre.setPointerCapture(ev.pointerId); tire = { X: ev.clientX, Y: ev.clientY, x, y };
  });
  cadre.addEventListener("pointermove", ev => { if (!tire) return; const dx = ev.clientX - tire.X, dy = ev.clientY - tire.Y; if (Math.hypot(dx, dy) > 4) traine = true; x = tire.x + dx; y = tire.y + dy; pose(); });
  ["pointerup", "pointercancel"].forEach(n => cadre.addEventListener(n, () => { tire = null; }));
  cadre.addEventListener("click", ev => {
    if (traine) { traine = false; ev.preventDefault(); ev.stopPropagation(); return; }      // on vient de la promener : ce n'est pas un clic
    if (!o.clic || !prend() || m.tagName !== "IMG" || (ev.target !== m && !(z > 1 && ev.target === cadre))) return;
    ev.stopPropagation(); if (z > 1) remet(true); else zoome(Math.max(2, boite().nette), ev.clientX, ev.clientY, true);
  }, true);
  cadre.addEventListener("dragstart", ev => { if (z > 1) ev.preventDefault(); });
  return { zoome, remet, pose, grossi: () => z };
}
