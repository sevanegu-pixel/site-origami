/* Origami Atelier : ce que partagent les écrans de la fenêtre « Mails » (la bibliothèque, le créateur, l'envoi). Ses petits menus, ses questions et ses
   mots, qui restent dans la fenêtre (dans l'appli Mac, elle est un document à part) ; les petits dessins des blocs ; et de quoi montrer un mail pour de
   vrai : en vignette, en bulle au passage de la souris, ou en grand, en ne changeant à l'écran que ce qui a changé (montre). */
"use strict";
const MailsEcran = (() => {
  const MM = MailsModeles, MI = MailsImages;

  /* ---------- une bulle : un petit panneau accroché à un bouton ; une seule à la fois, un clic dehors ou Échap la ferme ---------- */
  const ouvertes = new WeakMap();     // la fenêtre (.ml) → sa bulle
  const ferme = W => { const b = ouvertes.get(W); if (b) b.ferme(); };
  function situe(W, e, ancre, o) {    // sous son bouton, ou au-dessus s'il n'y a pas la place ; jamais hors de la fenêtre
    const w = W.getBoundingClientRect(), a = ancre && ancre.getBoundingClientRect ? ancre.getBoundingClientRect() : { left: ancre.x, top: ancre.y, right: ancre.x + (ancre.w || 0), bottom: ancre.y + (ancre.h || 0), width: ancre.w || 0 };
    e.style.maxHeight = ""; const h = e.offsetHeight, l = e.offsetWidth, bas = w.bottom - a.bottom - 12, haut = a.top - w.top - 12, dessus = o && o.cote ? false : h > bas && haut > bas;
    if (o && o.cote) {                // à côté (les aperçus) : à droite, sinon à gauche
      const droite = a.right + 10 + l <= w.right; e.style.left = Math.max(6, (droite ? a.right + 10 : a.left - 10 - l) - w.left) + "px"; e.style.top = Math.max(6, Math.min(w.height - h - 6, a.top - w.top - 12)) + "px"; return;
    }
    e.style.maxHeight = Math.max(120, dessus ? haut : bas) + "px";
    e.style.left = Math.max(6, Math.min(w.width - l - 6, (o && o.droite ? a.right - l : a.left) - w.left)) + "px";
    e.style.top = (dessus ? Math.max(6, a.top - w.top - Math.min(h, haut) - 6) : a.bottom - w.top + 6) + "px";
  }
  function bulle(W, ancre, o) {       // o : { html, cls, droite, ferme() } ; rend { e, ferme, situe }
    ferme(W);
    const d = W.ownerDocument, e = d.createElement("div"); e.className = "ml-bulle" + (o.cls ? " " + o.cls : ""); e.tabIndex = -1; if (o.html != null) e.innerHTML = o.html; W.appendChild(e);
    const b = { e, ancre, situe: () => situe(W, e, ancre, o), ferme() { if (ouvertes.get(W) !== b) return; ouvertes.delete(W); d.removeEventListener("pointerdown", dehors, true); e.remove(); if (o.ferme) o.ferme(); } };
    const dehors = ev => { if (!e.contains(ev.target) && !(ancre.contains && ancre.contains(ev.target))) b.ferme(); };
    e.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); b.ferme(); if (ancre.focus) ancre.focus(); } });
    ouvertes.set(W, b); b.situe(); d.addEventListener("pointerdown", dehors, true);
    return b;
  }
  /* un menu : [["Mot", fait, { danger, coche, non, petit, picto }], "-", { titre }] */
  function menu(W, ancre, L, o) {
    const d = W.ownerDocument, deja = ouvertes.get(W); if (deja && deja.ancre === ancre && deja.menu) { deja.ferme(); return null; }      // un second clic sur le bouton referme son menu
    const b = bulle(W, ancre, Object.assign({ cls: "ml-menu", html: L.filter(Boolean).map((x, i) => x === "-" ? "<hr>" : x.titre ? `<h6>${esc(x.titre)}</h6>` : `<button type="button" role="menuitem" data-i="${i}"${(x[2] || {}).non ? " disabled" : ""} class="${(x[2] || {}).danger ? "danger" : ""}${(x[2] || {}).coche ? " on" : ""}">${(x[2] || {}).picto || ""}<span>${esc(x[0])}</span>${(x[2] || {}).petit ? `<small>${esc(x[2].petit)}</small>` : ""}</button>`).join("") }, o)), l = L.filter(Boolean);
    b.menu = true; const boutons = [...b.e.querySelectorAll("button:not(:disabled)")];
    b.e.addEventListener("click", ev => { const x = ev.target.closest("[data-i]"); if (!x) return; const f = l[+x.dataset.i][1]; b.ferme(); if (f) f(); });
    b.e.addEventListener("keydown", ev => { const i = boutons.indexOf(d.activeElement); if (/^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); const n = boutons[(i + (ev.key === "ArrowDown" ? 1 : boutons.length - 1) + boutons.length) % boutons.length]; if (n) n.focus(); } });
    if (o && o.clavier !== false) b.e.focus({ preventScroll: true });
    return b;
  }

  /* ---------- une question : une petite boîte au milieu de la fenêtre ---------- */
  /* o : { titre, texte, champ (la valeur de départ), ph, ok, non, danger, html, prete(e) } ; rend la valeur, vrai, ou null si on renonce */
  function question(W, o) {
    ferme(W);
    return new Promise(rends => {
      const d = W.ownerDocument, avant = d.activeElement, v = d.createElement("div"); v.className = "ml-voile"; v.setAttribute("role", "dialog");
      v.innerHTML = `<form class="ml-boite${o.cls ? " " + o.cls : ""}"><h4>${esc(o.titre)}</h4>${o.texte ? `<p>${esc(o.texte)}</p>` : ""}${o.html || ""}${o.champ != null ? `<input type="text" value="${esc(o.champ)}" placeholder="${esc(o.ph || "")}" maxlength="120">` : ""}<footer>${o.non === false ? "" : `<button type="button" data-non>${esc(o.non || "Annuler")}</button>`}<button type="submit" class="${o.danger ? "danger plein" : "fort"}">${esc(o.ok || "D'accord")}</button></footer></form>`;
      const F = v.firstChild, i = F.querySelector("input[type=text]"), fin = r => { v.remove(); if (avant && avant.isConnected && avant.focus) avant.focus({ preventScroll: true }); rends(r); };
      F.addEventListener("submit", ev => { ev.preventDefault(); if (o.champ != null && !i.value.trim()) { i.focus(); return; } fin(o.champ != null ? i.value.trim() : o.lis ? o.lis(F) : true); });
      v.addEventListener("pointerdown", ev => { if (ev.target === v) fin(null); });
      v.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Escape") { ev.preventDefault(); fin(null); } });
      F.querySelector("[data-non]") && F.querySelector("[data-non]").addEventListener("click", () => fin(null));
      W.appendChild(v); if (o.prete) o.prete(F, fin); (i || F.querySelector("button[type=submit]")).focus(); if (i && o.champ != null) i.select();
    });
  }
  function mot(W, t, o) {             // un mot au bas de la fenêtre, quelques secondes ; o.fait, o.geste : un bouton (« Annuler »)
    const d = W.ownerDocument; W.querySelectorAll(":scope>.ml-mot").forEach(x => x.remove());
    const e = d.createElement("div"); e.className = "ml-mot"; e.setAttribute("role", "status"); e.textContent = t;
    if (o && o.fait) { const b = d.createElement("button"); b.type = "button"; b.textContent = o.geste || "Annuler"; b.onclick = () => { e.remove(); o.fait(); }; e.appendChild(b); }
    W.appendChild(e); setTimeout(() => e.remove(), (o && o.ms) || (o && o.fait ? 9000 : 4500));
  }

  /* ---------- montrer un mail ---------- */
  const SANS_SCRIPT = `<meta http-equiv="Content-Security-Policy" content="script-src 'none'; object-src 'none'; frame-src 'none'">`;      // un bloc « Code html » ne lance rien ici
  const BLANC = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">${SANS_SCRIPT}</head><body></body></html>`;
  function cadre(d, cls) {            // un cadre vide, prêt à montrer des mails : rend { f, pret }
    const f = d.createElement("iframe"); f.className = cls || ""; f.title = "Le mail";
    const pret = new Promise(ok => f.addEventListener("load", () => ok(f.contentDocument), { once: true })); f.srcdoc = BLANC;
    return { f, pret };
  }
  const lis = html => { const n = new DOMParser().parseFromString(html, "text/html"), w = n.createTreeWalker(n, 128), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(x => x.remove()); return n; };      // sans les commentaires pour Outlook
  const repere = e => e && e.nodeType === 1 && e.tagName === "TR" && e.firstElementChild && e.firstElementChild.dataset.b || "";      // la rangée d'un bloc se reconnaît à son numéro : déplacée, elle garde ses images
  const MIENS = /^(contenteditable|spellcheck)$/;
  function morphe(a, b, tenu) {       // a (à l'écran) devient b ; tenu : le texte où l'on écrit, qu'on ne touche pas
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    for (const t of [...a.attributes]) if (!b.hasAttribute(t.name) && !MIENS.test(t.name)) a.removeAttribute(t.name);
    for (const t of [...b.attributes]) if (a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
    if (a === tenu) return;
    const par = new Map(); for (const x of a.children) { const r = repere(x); if (r) par.set(r, x); }
    let x = a.firstChild;
    for (const y of [...b.childNodes]) {
      const r = repere(y); let n = null;
      if (r) { n = par.get(r) || null; if (n) par.delete(r); } else if (x && x.nodeType === y.nodeType && !repere(x) && (y.nodeType !== 1 || x.tagName === y.tagName)) n = x;
      if (!n) { n = a.ownerDocument.importNode(y, true); a.insertBefore(n, x); continue; }
      if (n !== x) a.insertBefore(n, x); else x = x.nextSibling;
      if (!n.isEqualNode(y)) morphe(n, y, tenu);
    }
    while (x) { const s = x.nextSibling; x.remove(); x = s; }
  }
  function montre(D, n, tenu) {       // D : le document du cadre ; n : le mail lu (lis)
    const S = [...n.querySelectorAll("style")], la = [...D.querySelectorAll("style[data-mail]")];
    S.forEach((s, i) => { if (la[i]) { if (la[i].textContent !== s.textContent) la[i].textContent = s.textContent; } else { const e = D.createElement("style"); e.dataset.mail = i; e.textContent = s.textContent; D.head.insertBefore(e, D.head.querySelector("style:not([data-mail])")); } });
    la.slice(S.length).forEach(e => e.remove()); S.forEach(s => s.remove());
    D.documentElement.lang = n.documentElement.lang || "fr";
    morphe(D.body, n.body, tenu);
  }
  const hauteurDe = D => { const t = D.body.lastElementChild; return t ? Math.ceil(t.getBoundingClientRect().bottom - D.body.getBoundingClientRect().top) : 0; };
  const rempli = (m, valeurs) => MM.remplit(MM.compile(m, { but: "voir" }), Object.assign(MM.exemple(m.pour), valeurs));

  /* ---------- les vignettes : le vrai mail, en petit, dessiné quand il arrive à l'écran (un cadre déplacé dans la page se recharge, vide : il est redessiné) ---------- */
  const surTaille = (Fn, f) => { let a = 0; return new Fn.ResizeObserver(() => { clearTimeout(a); a = setTimeout(f, 0); }); };      // f change lui-même des tailles : il passe après la mesure du navigateur, jamais dedans
  const vues = new Set(); let minute = 0;
  function dessine(E) {
    const v = E.__vig; if (!v || !v.vue) return;
    if (!v.cadre) { v.cadre = cadre(E.ownerDocument); v.cadre.f.tabIndex = -1; v.cadre.f.setAttribute("aria-hidden", "true"); v.cadre.f.setAttribute("scrolling", "no"); E.appendChild(v.cadre.f); v.cadre.pret.then(() => { v.la = true; dessine(E); v.cadre.f.addEventListener("load", () => { v.html = null; dessine(E); }); }); return; }
    if (!v.la || !E.isConnected) return;
    const c = rempli(v.m, v.valeurs); if (v.html === c.html) return cale(E); v.html = c.html; E.style.backgroundColor = (/<body[^>]*background-color:([^;"]+)/.exec(c.html) || [])[1] || ""; montre(v.cadre.f.contentDocument, lis(c.html)); v.cadre.f.contentDocument.documentElement.style.overflow = "hidden"; cale(E);
  }
  function cale(E) {
    const v = E.__vig, l = E.clientWidth; if (!v || !v.cadre || !l) return;
    const k = l / v.larg, h = v.entier && v.la ? hauteurDe(v.cadre.f.contentDocument) : 0; if (h) E.style.height = Math.min(v.entier, Math.ceil(h * k)) + "px";
    v.cadre.f.style.cssText = `width:${v.larg}px;height:${Math.ceil(E.clientHeight / k)}px;transform:scale(${k})`;
  }
  function vignette(E, m, o) {        // o : { larg (640), valeurs, entier (hauteur la plus grande : la boîte prend celle du mail) }
    o = o || {}; const Fn = E.ownerDocument.defaultView || window, neuve = !E.__vig;
    E.classList.add("ml-vig"); E.__vig = Object.assign(E.__vig || {}, { m, larg: o.larg || 640, valeurs: o.valeurs, entier: o.entier });
    if (neuve) {
      vues.add(E);
      new Fn.IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { E.__vig.vue = true; dessine(E); } }), { rootMargin: "240px" }).observe(E);
      surTaille(Fn, () => cale(E)).observe(E);
    } else dessine(E);
    return E;
  }
  const repeint = () => vues.forEach(E => { if (!E.isConnected) vues.delete(E); else dessine(E); });
  MI.ecoute(() => { clearTimeout(minute); minute = setTimeout(repeint, 90); });      // une image vient d'être prête

  /* au passage de la souris : le mail, ou le bloc, pour de vrai */
  let attente = 0, bulleVue = null;
  function apercu(W, ancre, m, o) {
    apercuFin(); attente = setTimeout(() => {
      if (!ancre.isConnected) return;
      const e = W.ownerDocument.createElement("div"); e.className = "ml-apercu"; e.innerHTML = `<div></div>${o && o.mot ? `<p>${esc(o.mot)}</p>` : ""}`; W.appendChild(e); bulleVue = e;
      const z = e.firstChild; z.style.height = "10px"; vignette(z, m, { larg: (o && o.larg) || 620, entier: (o && o.haut) || 420 });
      const suit = surTaille(W.ownerDocument.defaultView, () => { if (e.isConnected) situe(W, e, ancre, { cote: 1 }); else suit.disconnect(); }); suit.observe(e); situe(W, e, ancre, { cote: 1 });
    }, (o && o.delai) != null ? o.delai : 260);
  }
  function apercuFin() { clearTimeout(attente); if (bulleVue) { bulleVue.remove(); bulleVue = null; } }

  /* ---------- les petits dessins ---------- */
  const D_ = (h, v) => `<svg class="ml-p" viewBox="${v || "0 0 40 30"}" aria-hidden="true">${h}</svg>`;
  const DESSINS = {
    titre: '<path class="g" d="M11 7h18M20 7v16"/>', texte: '<path d="M6 7h28M6 12h28M6 17h28M6 22h17"/>',
    liste: '<path d="M14 8h20M14 15h20M14 22h14"/><circle class="a" cx="7.500" cy="8" r="2"/><circle class="a" cx="7.500" cy="15" r="2"/><circle class="a" cx="7.500" cy="22" r="2"/>',
    citation: '<path class="a" d="M7 14c0-4 2-6 5-7l.7 1.600c-2 .8-2.700 2-2.700 3.400h3v6H7zM17 14c0-4 2-6 5-7l.7 1.600c-2 .8-2.700 2-2.700 3.400h3v6h-6z"/><path d="M7 24h20"/>',
    avis: '<rect class="f" x="5" y="6" width="30" height="18" rx="2"/><path class="a" d="M5 6h3v18H5z"/><path d="M13 12h17M13 18h11"/>',
    image: '<rect x="6" y="5" width="28" height="20" rx="2"/><circle class="a" cx="14" cy="11" r="2.300"/><path class="f" d="M7 24l9-9 6 6 4-4 7 7z"/>',
    galerie: '<rect class="f" x="6" y="4" width="13" height="10"/><rect x="21" y="4" width="13" height="10"/><rect x="6" y="16" width="13" height="10"/><rect class="f" x="21" y="16" width="13" height="10"/>',
    bouton: '<rect class="a" x="6" y="9" width="28" height="12" rx="4"/><path class="n" d="M14 15h12"/>', menu: '<path d="M4 15h8M16 15h8M28 15h8"/><circle class="a" cx="14" cy="15" r=".9"/><circle class="a" cx="26" cy="15" r=".9"/>',
    reseaux: '<circle class="a" cx="9" cy="15" r="4.500"/><circle class="a" cx="20" cy="15" r="4.500"/><circle class="a" cx="31" cy="15" r="4.500"/>',
    date: '<rect x="10" y="5" width="20" height="20" rx="2"/><path class="a" d="M10 5h20v6H10z"/><path class="g" d="M17 20.500h6"/>',
    agenda: '<rect class="a" x="6" y="5" width="6" height="5"/><rect class="a" x="6" y="13" width="6" height="5"/><rect class="a" x="6" y="21" width="6" height="5"/><path d="M16 7.500h18M16 15.500h18M16 23.500h12"/>',
    billet: '<path d="M5 8h30v4a3 3 0 0 0 0 6v4H5v-4a3 3 0 0 0 0-6z"/><path class="t" d="M26 9v12"/><path d="M10 13h11M10 17h7"/>',
    infos: '<path d="M6 8h9M6 15h9M6 22h9"/><path class="g" d="M19 8h15M19 15h11M19 22h13"/>', numero: '<rect class="t" x="6" y="7" width="28" height="16" rx="3"/><text x="20" y="19.500" text-anchor="middle">123</text>',
    reponses: '<rect x="7" y="5" width="26" height="8" rx="1.500"/><rect x="7" y="17" width="26" height="8" rx="1.500"/><path class="a" d="M10 8h9v2h-9zM10 20h14v2H10z"/>',
    ligne: '<path class="g" d="M5 15h30"/>', decoupe: '<path class="a" d="M5 21L35 9v15H5z"/>', espace: '<path d="M6 5h28M6 25h28"/><path class="g" d="M20 10v10M17 12.500l3-3 3 3M17 17.500l3 3 3-3"/>',
    colonnes: '<rect class="f" x="6" y="5" width="13" height="20" rx="1.500"/><rect x="21" y="5" width="13" height="20" rx="1.500"/>', boite: '<rect class="f" x="6" y="5" width="28" height="20" rx="4"/><path d="M12 12h16M12 18h10"/>',
    code: '<path class="g" d="M14 9l-7 6 7 6M26 9l7 6-7 6M22 7l-4 16"/>',
  };
  const TRAITS = {                    // les boutons de la barre, 20 × 20
    gauche: "M3 5h14M3 10h9M3 15h12", milieu: "M3 5h14M5.500 10h9M4 15h12", droite: "M3 5h14M8 10h9M5 15h12", puces: "M8 5h9M8 10h9M8 15h9M3.500 5h.01M3.500 10h.01M3.500 15h.01", nombres: "M9 5h8M9 10h8M9 15h8M3 4l1.300-.8V8M3 12.500c0-1.600 2.600-1.600 2.600 0 0 1-2.600 2-2.600 3h2.700",
    lien: "M8.500 11.500l3-3M9 6l1.700-1.700a3.400 3.400 0 0 1 4.900 4.900L14 11M11 14l-1.700 1.700a3.400 3.400 0 0 1-4.900-4.900L6 9", net: "M5 5h9M9.500 5L8 15M12 12l4.500 4.500M16.500 12L12 16.500", annule: "M4 8h8a4 4 0 0 1 0 8H8M7 4.500L3.500 8 7 11.500", refait: "M16 8H8a4 4 0 0 0 0 8h4M13 4.500L16.500 8 13 11.500",
    ordi: "M3 4h14v9H3zM7.500 16.500h5M10 13v3.500", tel: "M6.500 2.500h7v15h-7zM9.300 15h1.400", lune: "M15.500 12.300A6.500 6.500 0 0 1 7.700 4.500a6.500 6.500 0 1 0 7.800 7.800z", oeil: "M2.500 10S5.300 5 10 5s7.500 5 7.500 5-2.800 5-7.500 5-7.500-5-7.500-5zM10 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", double: "M7 7h9v9H7zM4 13V4h9", corbeille: "M4 6h12M8 6V4h4v2M5.500 6l.7 10.500h7.600L14.500 6M8.500 9v5M11.500 9v5",
    monte: "M10 15.500v-11M5.500 9L10 4.500 14.500 9", descend: "M10 4.500v11M5.500 11l4.500 4.500 4.500-4.500", poignee: "M7.500 5h.01M12.500 5h.01M7.500 10h.01M12.500 10h.01M7.500 15h.01M12.500 15h.01", plus: "M10 4v12M4 10h12", parent: "M10 15V6M6 9.500L10 5.500l4 4M4 15h12", image: "M3 4.500h14v11H3zM3.500 15l4.500-4.500 3 3 2-2 3.500 3.500", surligne: "M4 16.500h12M6.500 12.500L13 6l3 3-6.500 6.500H6.500z", etoile: "M10 3l2.100 4.500 4.900.6-3.600 3.400.9 4.900L10 14l-4.300 2.400.9-4.900L3 8.100l4.900-.6z", fichier: "M5 2.500h6.500L15 6v11.500H5zM11.500 2.500V6H15", envoi: "M3 10l14-6.500L12.500 17l-3-5.500zM9.500 11.500L17 3.500",
    reception: "M3 11l2.500-7h9l2.500 7v5H3zM3 11h4.200a2.800 2.800 0 0 0 5.600 0H17", archive: "M3 4h14v4H3zM4.500 8v8.500h11V8M8 11.300h4", repond: "M8 5L3.500 9.500 8 14M4 9.500h7a5.500 5.500 0 0 1 5.500 5.500", repondTous: "M11.500 5L7 9.500l4.500 4.500M7 5L2.500 9.500 7 14M7.500 9.500h5a5 5 0 0 1 5 5", transfere: "M12 5l4.500 4.500L12 14M16 9.500H9A5.500 5.500 0 0 0 3.500 15", trombone: "M13.800 7.200l-5.600 5.600a1.600 1.600 0 0 1-2.300-2.300l6.200-6.200a3.100 3.100 0 0 1 4.400 4.400l-6.300 6.300a4.600 4.600 0 0 1-6.500-6.500l5.300-5.300",
    roue: "M10 12.600a2.600 2.600 0 1 0 0-5.200 2.600 2.600 0 0 0 0 5.200zM10 2.800v2.300M10 14.900v2.300M2.800 10h2.300M14.900 10h2.300M4.900 4.900l1.600 1.600M13.500 13.500l1.600 1.600M15.100 4.900l-1.600 1.600M6.500 13.500l-1.600 1.600", loupe: "M9 14.500a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM13 13l4 4", lettre: "M3 5h14v10.500H3zM3.500 5.500l6.500 5 6.500-5", lettreLue: "M3 8.300L10 4l7 4.300V16H3zM3.500 8.800l6.500 4 6.500-4",
    horloge: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 6v4l2.800 1.800", etiquette: "M3.500 3.500h6l7 7-6 6-7-7zM6.800 6.800h.01", recharge: "M15.800 11a6 6 0 1 1-1.500-5.200M16.300 3v3.500h-3.500", detache: "M8 4.500H4V16h11.500v-4M11.500 3.500h5V8.500M16 4l-6 6", interdit: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM5.200 5.200l9.600 9.600", bas: "M4.500 7.500L10 13l5.500-5.500", retour: "M12 4.500L6.500 10l5.500 5.500", phrase: "M3.500 4.500h13v9H9l-3.500 3v-3h-2zM6.500 7.700h7M6.500 10.300h4.500", gens: "M7.500 9.200a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400zM2.500 16.500c0-3 2.200-5 5-5s5 2 5 5M12.700 4.300a2.400 2.400 0 1 1 .6 4.700M14.300 11.600c1.900.4 3.200 2.100 3.200 4.500", agenda: "M3.500 5h13v11.500h-13zM3.500 8.500h13M7 3v3.500M13 3v3.500",
  };
  const picto = t => D_(DESSINS[t] || ""), trait = n => `<svg class="ml-t" viewBox="0 0 20 20" aria-hidden="true"><path d="${TRAITS[n] || ""}"/></svg>`;

  /* ---------- le presse-papiers et les fichiers ---------- */
  async function copie_(d, texte, html) {       // met du texte, et sa version mise en forme, dans le presse-papiers ; rend faux si le navigateur refuse
    const Fn = d.defaultView || window;
    try { if (Fn.navigator.clipboard && Fn.ClipboardItem && html) { await Fn.navigator.clipboard.write([new Fn.ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([texte], { type: "text/plain" }) })]); return true; } if (Fn.navigator.clipboard && !html) { await Fn.navigator.clipboard.writeText(texte); return true; } } catch (e) {}
    let ok = false; const pose = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); ev.clipboardData.setData("text/plain", texte); if (html) ev.clipboardData.setData("text/html", html); ok = true; };
    d.addEventListener("copy", pose, true); try { d.execCommand("copy"); } catch (e) {} d.removeEventListener("copy", pose, true); return ok;
  }
  const sansAccent = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w .()-]+/g, " ").replace(/\s+/g, " ").trim() || "mail";      // un nom de fichier qui passe partout
  function telecharge(nom, contenu, type) { const a = document.createElement("a"), u = URL.createObjectURL(contenu instanceof Blob ? contenu : new Blob([contenu], { type: type || "application/octet-stream" })); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }

  /* Une fenêtre étroite montre un volet à la fois. largeurs : W porte « moyen », « etroit », « mince », « mini » selon la place ; volets : des onglets, et data-vu dit lequel se voit. */
  function largeurs(W, L, f) { const va = () => { const l = W.clientWidth, a = W.className; if (!l) return; Object.entries(L).forEach(([c, n]) => W.classList.toggle(c, l < n)); if (f) f(a !== W.className); }, o = surTaille(W.ownerDocument.defaultView || window, va); o.observe(W); va(); return o; }
  const onglets = l => `<nav class="ml-trois">${l.map(([k, n]) => `<button type="button" data-volet="${k}">${n}</button>`).join("")}</nav>`;
  function volets(W, vu, f) { const va = k => { W.dataset.vu = k; W.querySelectorAll("[data-volet]").forEach(b => b.classList.toggle("on", b.dataset.volet === k)); if (f) f(k); }; W.addEventListener("click", ev => { const b = ev.target.closest("[data-volet]"); if (b) va(b.dataset.volet); }); va(vu); return va; }
  return { largeurs, onglets, volets, bulle, menu, ferme, question, mot, cadre, lis, morphe, montre, hauteurDe, rempli, vignette, repeint, surTaille, apercu, apercuFin, picto, trait, copie: copie_, telecharge, sansAccent, situe };
})();
