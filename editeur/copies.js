/* Origami Atelier : copier un élément du site (une zone, une section, une date de l'agenda, une carte, une photo de galerie).
   Un élément du site n'existe que dans la page du gabarit. Pour en avoir un de plus, l'appli garde son HTML tel que le gabarit l'a écrit (P.cop),
   le pose à côté de l'original dans la page ouverte (poseCopies), et mep.py l'écrit au même endroit dans la page fabriquée (ecrit_copies). La copie
   est alors un élément comme les autres : elle se règle, s'écrit, se déplace et se copie encore, et ses réglages sont à elle (P.el, sous
   [data-mep-c="<id>"]).
     copieSite(s)     une copie juste après l'original, avec ses réglages et les objets posés dessus ; rend son repère
     ficheSite(s)     la même chose, prête à être reposée ailleurs (poseSite, colleSite), même sur une autre page de la version
     retireCopie(s)   la copie s'en va, avec ce qu'elle contient
   Un élément du gabarit, lui, ne peut pas quitter la page (elle est refabriquée) : « Supprimer » le masque. Les listes et les galeries du site,
   où l'on ajoute et retire des entrées, sont dans listes.js. */
"use strict";
const cleCopie = x => `[data-mep-c="${x.id}"]`;
const estCopie = e => !!e && e.nodeType === 1 && e.hasAttribute("data-mep-c");
const copieDe = s => /^\[data-mep-c="[^"]*"\]$/.test(s || "") ? P.cop.find(x => cleCopie(x) === s) || null : null;

/* ---------- où est un élément du site ---------- */
/* Un chemin : chaque balise et son rang parmi celles de sa sorte dans la page d'origine, « main:1>ul:2>li:3 », ou « c:<id> », une copie, et la
   suite dedans ; pour ranger une copie à l'intérieur d'une date de l'agenda, « j:<son jour> » et la suite (une date qui passe change de liste). Un script du gabarit a pu retirer des éléments de la page ouverte (une date passée) ou en ajouter : les rangs se comptent donc
   dans la page que le serveur envoie dès qu'elle est lue (srcPage). */
const srcCopies = new Map();          // l'identifiant d'une copie → son élément tel qu'elle l'a gardé
function elementDe(h) { const t = document.createElement("template"); t.innerHTML = h; return t.content.firstElementChild; }
function pageNue(t) {                 // la page que le serveur envoie, sans ce que l'appli y a ajouté
  const d = new DOMParser().parseFromString(t, "text/html");
  d.querySelectorAll("[data-mep-c],[data-mep-z],mep-a,mep-f,mep-s,mep-x").forEach(n => n.remove()); nommeDates(d);
  return d;
}
/* Une date de l'agenda se repère par son jour (data-mep-j), pas par son rang : quand une date passe, les autres remontent, ou changent de liste,
   et leurs réglages doivent les suivre. mep.py pose les mêmes noms dans les pages dont un réglage s'en sert (nomme_dates). */
function nommeDates(d) {
  const vus = {};
  d.querySelectorAll("li").forEach(e => {
    e.removeAttribute("data-mep-j"); if (e.closest("nav,[data-mep-c],mep-a,mep-s,mep-f") || e.querySelector("li")) return;
    const t = e.querySelectorAll("time[datetime]"), j = e.getAttribute("data-iso") || (t.length === 1 ? t[0].getAttribute("datetime") : "");
    if (/^\d{4}-\d{2}-\d{2}[T\d:.Z+-]*$/.test(j)) { const n = vus[j] = (vus[j] || 0) + 1; e.setAttribute("data-mep-j", n > 1 ? j + "~" + n : j); }
  });
}
const dateDe = (d, j) => [...d.querySelectorAll("[data-mep-j]")].find(e => e.getAttribute("data-mep-j") === j) || null;
const memeSorte = (p, tag) => mepEnfants(p).filter(c => c.tagName.toLowerCase() === tag);
const duGabarit = (p, tag) => mepOrigine(p).filter(c => c.tagName.toLowerCase() === tag);      // les mêmes, sans les copies, dans leur ordre d'origine
function pasDans(o, pas) { const [t, i] = pas.split(":"); return memeSorte(o, t)[i - 1] || null; }
function chemin(d, v) {               // l'élément que désigne un chemin dans une page telle que le serveur l'envoie (copies posées ou non)
  const pas = v ? v.split(">") : []; let e = d.body;
  if (pas.length && !pas[0].indexOf("c:")) e = mepCopieDe(d, pas.shift().slice(2)); else if (pas.length && !pas[0].indexOf("j:")) e = dateDe(d, pas.shift().slice(2));
  for (const p of pas) { const [t, i] = p.split(":"); e = e && duGabarit(e, t)[i - 1] || null; }
  return e;
}
function srcDe(v) {                   // l'élément d'origine que désigne un chemin : dans la page que le serveur envoie, ou dans le HTML d'une copie
  if (v == null) return null;
  const pas = v ? v.split(">") : []; let o = srcPage && srcPage.doc.body;
  if (pas.length && !pas[0].indexOf("c:")) {
    const id = pas.shift().slice(2), x = P.cop.find(y => y.id === id); if (!x) return null;
    if (!srcCopies.has(id)) srcCopies.set(id, elementDe(x.h));
    o = srcCopies.get(id);
  } else if (pas.length && !pas[0].indexOf("j:")) o = srcPage && dateDe(srcPage.doc, pas.shift().slice(2));
  for (const p of pas) o = o && pasDans(o, p);
  return o || null;
}
function rangs(o) {                   // et l'inverse : le chemin d'un élément d'origine
  const r = []; for (; o.parentElement && o.tagName !== "BODY"; o = o.parentElement) { const t = o.tagName.toLowerCase(); r.unshift(t + ":" + (memeSorte(o.parentElement, t).indexOf(o) + 1)); }
  return (o.tagName === "BODY" ? r : ["c:" + o.getAttribute("data-mep-c")].concat(r)).join(">");
}
const motsDe = n => n.__mepOrig !== undefined ? n.__mepOrig.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : [].map.call(n.childNodes, c => c.nodeType === 3 ? c.data : c.nodeType === 1 && !/^(MEP-|SCRIPT|STYLE)/.test(c.tagName) && !estCopie(c) ? motsDe(c) : "").join("");      // les mots d'un élément, avant tout réglage
const bref = n => [...motsDe(n).replace(/\s+/g, "")].slice(0, 60).join("");
function signe(x) {                   // de quoi reconnaître un élément d'une page à l'autre, avant tout réglage
  const lu = k => (x.__mepAttrs && k in x.__mepAttrs ? x.__mepAttrs[k] : x.getAttribute(k)) || "";
  return [x.id, lu("href"), lu("src"), lu("data-full"), motsDe(x).replace(/\s+/g, "")].join("|");
}
function alignes(l, s) {              // pour chaque élément de l, la place de son pareil dans s (-1 : il n'y est pas)
  if (l.length === s.length) return l.map((x, i) => i);
  const a = l.map(signe), b = s.map(signe), n = a.length, m = b.length, T = [...Array(n + 1)].map(() => new Uint16Array(m + 1)), r = new Array(n).fill(-1);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) if (a[i] === b[j]) r[i++] = j++; else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  for (let i = 0; i < n; i++) {       // entre deux éléments reconnus, autant d'inconnus d'un côté que de l'autre : ce sont les mêmes, un peu changés
    if (r[i] >= 0) continue;
    let k = i; while (k < n && r[k] < 0) k++;
    const de = i ? r[i - 1] + 1 : 0, a2 = k < n ? r[k] : m;
    if (a2 - de === k - i) for (let q = i; q < k; q++) r[q] = de + q - i;
    i = k;
  }
  return r;
}
function cheminDe(e) {                // rien : un script l'a fabriqué, ou il n'est pas du site
  const l = []; let x = e;
  for (; x !== doc.body && !estCopie(x) && !(x && x.hasAttribute("data-mep-z")); x = x.parentElement) { if (!x || /^(MEP-|HTML$)/.test(x.tagName)) return null; l.unshift(x); }
  let v = x === doc.body ? "" : estCopie(x) ? "c:" + x.getAttribute("data-mep-c") : x.getAttribute("data-mep-z"), o = x.hasAttribute("data-mep-z") ? null : srcDe(v), p = x;
  for (const c of l) {
    const t = c.tagName.toLowerCase(), vus = duGabarit(p, t), s = o && memeSorte(o, t), i = vus.indexOf(c), k = s ? alignes(vus, s)[i] : i;
    if (!(k >= 0)) return null;
    v += (v ? ">" : "") + t + ":" + (k + 1); o = s ? s[k] || null : null; p = c;
  }
  return v;
}
function viseChemin(v) {              // l'élément de la page ouverte que désigne un chemin
  const pas = v ? v.split(">") : []; let e = doc.body, o = srcPage && srcPage.doc.body;
  if (pas.length && !pas[0].indexOf("c:")) { const id = pas.shift().slice(2); e = mepCopieDe(doc, id); o = srcDe("c:" + id); } else if (pas.length && !pas[0].indexOf("j:")) { const j = pas.shift(); e = dateDe(doc, j.slice(2)); o = srcDe(j); }
  for (const p of pas) {
    if (!e) return null;
    const [t, k] = p.split(":"), vus = duGabarit(e, t), s = o && memeSorte(o, t);
    e = (s ? vus[alignes(vus, s).indexOf(k - 1)] : vus[k - 1]) || null; o = s ? s[k - 1] || null : null;
  }
  return e;
}
function placeDans(e, x) {            // la place de x dans e telle que les voilà (« ul:1>li:3 » ; rien : e lui-même ; null : x n'y est pas)
  const r = [];
  for (; x && x !== e; x = x.parentElement) { const p = x.parentElement; if (!p) return null; const t = x.tagName.toLowerCase(); r.unshift(t + ":" + (memeSorte(p, t).indexOf(x) + 1)); }
  return x ? r.join(">") : null;
}
function suisPlace(n, v) { for (const p of v ? v.split(">") : []) n = n && pasDans(n, p); return n || null; }

/* ---------- à quelle place va une copie ---------- */
/* P.cop : [{ id, v, av, j, js, t, p, h, c, partout }], une copie toujours après celles dont elle a besoin.
     v   à côté de quoi elle se range : le chemin d'un élément du gabarit, « <sa zone>>rien:1 » (à la fin de sa zone), ou « c:<id> », une autre copie
         (à l'intérieur d'une date de l'agenda, ce chemin part d'elle : cheminZone)
     av  avant lui, et non après
     j   si ce voisin est une date de l'agenda, son jour ; js : celui de la date qui suit la copie (si la première est passée, elle va juste avant celle-là)
     t   ce que dit l'élément juste avant sa zone (le titre « À venir ») : la zone se reconnaît à lui quand la page a changé
     p   la balise de sa zone, vide
     h   son HTML, avec data-mep-c="<id>" sur sa racine ; il ne change jamais pour un même identifiant (refaitCopie)
     c   collée ailleurs : les règles du gabarit qui n'y valent pas (allure.js)
   Le site change sans l'appli : une date passe, content.py gagne une ligne. Le voisin n'y est plus : la copie garde son rang. La zone n'y est
   plus (plus aucune date à venir, donc plus de liste) : elle est refaite sous le même titre, sinon à la fin de ce qui la contenait
   (data-mep-z="<son chemin>"). Une date ajoutée dont le jour est passé quitte les dates à venir pour celles de son année (datesPassees), comme
   le gabarit le fait des siennes. ecrit_copies, dans mep.py, fait le même calcul : l'un ne change pas sans l'autre. */
const avantZone = z => { const p = z.parentElement, l = p ? mepOrigine(p) : [], i = l.indexOf(z); return i > 0 ? bref(l[i - 1]) : ""; };
const telleZone = (y, q) => !!y && y.tagName === q.tagName && (y.getAttribute("class") || "") === (q.getAttribute("class") || "");
const jourVu = e => estCopie(e) ? jourDe(e, true) : (e.getAttribute("data-mep-j") || "").slice(0, 10);      // le jour d'une date, du gabarit ou ajoutée
const aujourdhui = () => new Date().toISOString().slice(0, 10);
function jourPasse(x) {               // le jour de cette copie, si c'est une date de l'agenda et qu'il est passé (data-iso : un script du gabarit la retire alors lui-même)
  const o = srcDe("c:" + x.id), j = o && o.tagName === "LI" && !o.hasAttribute("data-iso") ? jourDe(o, true) : ""; return j && j < aujourdhui() ? j : "";
}
function datesPassees(x, z, q, S) {   // z : la liste où x se range (rien : elle n'existe plus). La liste des dates passées où x va maintenant ; rien : x reste
  const j = jourPasse(x), auj = aujourdhui(); if (!j) return null;
  const jours = u => memeSorte(u, "li").filter(e => !estCopie(e)).map(jourVu).filter(Boolean), l = z ? jours(z) : [auj]; if (!l.length || l.some(k => k < auj)) return null;
  return [...S.body.getElementsByTagName(q.tagName)].find(u => u !== z && telleZone(u, q) && !u.closest("[data-mep-c],mep-a,mep-s,mep-f") && jours(u).length && jours(u).every(k => k < auj) && (t => !/^\d{4}$/.test(t) || t === j.slice(0, 4))(avantZone(u))) || null;
}
function lieuDe(x, d, n = 0) {        // où va la copie x dans d, la page ouverte ou une page relue : { p (sa zone), ref (son voisin ; rien : à la fin), av, passe (partie avec les dates passées) }. Rien : elle n'a plus de place
  const S = d === doc && srcPage ? srcPage.doc : d, dans = v => S === d ? chemin(d, v) : srcDe(v), vif = o => S === d ? o : viseChemin(rangs(o));
  const pas = String(x.v).split(">"), [tag, k] = pas.pop().split(":"), vz = pas.join(">");
  if (tag === "c") {                  // juste après une autre copie. Si l'une des deux est partie avec les dates passées, à partir de ce que suivait l'autre
    const c = mepCopieDe(d, k), y = P.cop.find(q => q.id === k), l = y && n < 999 && (!c || c.__mepPasse || jourPasse(x)) ? lieuDe(Object.assign({}, x, { v: y.v, av: y.av, j: y.j, js: y.js }), d, n + 1) : null;
    return c && c.parentElement && !c.__mepPasse && !(l && l.passe) ? { p: c.parentElement, ref: c, av: false } : l;
  }
  const q0 = x.p ? elementDe(x.p) : null, a = q0 && dans(pas.slice(0, -1).join(">")), l = a ? mepOrigine(a) : []; let z = dans(vz), h = null, p = null;      // a : ce qui contient sa zone ; h : le titre de sa zone
  if (q0 && !(telleZone(z, q0) && (x.t == null || avantZone(z) === x.t))) {
    h = x.t ? l.find(y => bref(y) === x.t) : null; const suit = h && l[l.indexOf(h) + 1];
    const loin = !h && x.t && vz.indexOf("c:") ? [...S.body.getElementsByTagName(q0.tagName)].find(y => telleZone(y, q0) && !y.closest("[data-mep-c],mep-a,mep-s,mep-f") && avantZone(y) === x.t) : null;      // le même titre, ailleurs dans la page : les années de l'agenda, quand une autre s'y ajoute
    if (h) z = telleZone(suit, q0) ? suit : null; else if (loin) z = loin; else if (!telleZone(z, q0)) z = l.find(y => telleZone(y, q0)) || null;
  }
  const passe = q0 && datesPassees(x, z, q0, S), u = passe && vif(passe);
  if (u) {                            // parmi les dates passées : à sa place, de la plus récente à la plus ancienne (ou l'inverse, si la liste est ainsi)
    const j = jourPasse(x), k = memeSorte(u, "li").filter(e => e.getAttribute("data-mep-c") !== x.id && jourVu(e)), g = k.filter(e => !estCopie(e)), monte = jourVu(g[0]) < jourVu(g[g.length - 1]), ref = k.find(e => monte ? jourVu(e) > j : jourVu(e) < j);
    return { p: u, ref: ref || k[k.length - 1], av: !!ref, passe: true };
  }
  if (!z && q0) {                     // plus de zone pareille : elle est refaite
    if (x.partout) return null;       // une page qui n'a pas ce bout de pied de page n'en reçoit pas un morceau
    p = [...d.querySelectorAll("[data-mep-z]")].find(n => n.getAttribute("data-mep-z") === vz);
    if (!p) {
      let q = a, haut = pas.slice(0, -1); while (!q && haut.length) { haut.pop(); q = dans(haut.join(">")); if (!q && haut.length === 1 && /^[cj]:/.test(haut[0])) return null; }
      const m = q && vif(q), t = d.createElement("template"); if (!m) return null;
      t.innerHTML = x.p; p = t.content.firstElementChild; p.setAttribute("data-mep-z", vz);
      const de = h && vif(h); m.insertBefore(p, de && de.parentElement === m ? de.nextSibling : null); p.__mepDe = de && de.parentElement === m ? de : null;
    }
    p.__mepT = x.t; return { p, ref: null, av: false };
  }
  if (!z) { if (x.partout || /^[cj]:/.test(vz)) return null; const haut = pas.slice(); while (!z && haut.length) { haut.pop(); z = dans(haut.join(">")); } }      // la page n'a plus cette section : au plus près
  p = z && vif(z); if (!p) return null;
  if (tag === "rien") return { p, ref: null, av: false };
  const s = S === d ? duGabarit(z, tag) : memeSorte(z, tag), le = j => j ? s.find(y => y.getAttribute("data-mep-j") === j) : null, suit = !le(x.j) && x.j && le(x.js), o = le(x.j) || suit || s[Math.min(+k, s.length) - 1], av = suit ? true : !!x.av;
  if (!o) return { p, ref: null, av: false };
  if (S === d) return { p, ref: o, av };
  const vus = duGabarit(p, tag), r = alignes(vus, s), c = s.indexOf(o), i = r.indexOf(c); if (i >= 0) return { p, ref: vus[i], av };
  let de = -1; r.forEach((q, n) => { if (q >= 0 && q < c) de = n; });      // un script du gabarit l'a retiré (une date passée) : après celui qui le précédait
  return de >= 0 ? { p, ref: vus[de], av: false } : { p, ref: vus[0] || null, av: !!vus.length };
}
const cleLieu = x => [x.v, x.av, x.j, x.js, x.t].join("|");
function poseCopies(d, copies) {      // met les copies dans la page, chacune dans sa zone (mepOrdonne, applique.js, les y range ensuite) ; celles qui ne sont plus dans la liste s'en vont. Rend les zones
  const garde = new Set(copies.map(x => x.id)), zones = new Set();
  d.querySelectorAll("[data-mep-c]").forEach(n => { if (!garde.has(n.getAttribute("data-mep-c"))) n.remove(); });
  copies.forEach(x => {
    let n = mepCopieDe(d, x.id); const v = cleLieu(x), l = n && n.__mepV === v && (n.__mepDe ? n.__mepDe.isConnected : n.parentElement) ? { p: (n.__mepDe || n).parentElement, ref: n.__mepDe, av: n.__mepAv, passe: n.__mepPasse } : lieuDe(x, d);
    if (!l) { if (n) n.remove(); return; }
    if (!n) {
      const t = d.createElement("template"); t.innerHTML = x.h; n = t.content.firstElementChild; if (!n) return;
      n.__mepNeuve = 1;               // posée sur une page déjà ouverte : les scripts du gabarit ne l'ont pas vue (eveilleCopies)
    }
    if (n.parentElement !== l.p) l.p.insertBefore(n, l.ref ? (l.av ? l.ref : l.ref.nextSibling) : null);
    if (l.av && estCopie(l.ref)) mepVoisin(n); else { n.__mepDe = l.ref; n.__mepAv = l.av; }
    n.__mepV = v; n.__mepPasse = !!l.passe; if (l.p.hasAttribute("data-mep-z")) { l.p.__mepT = l.p.__mepT || x.t; if (l.p.__mepDe === undefined) l.p.__mepDe = l.p.previousElementSibling; }
    zones.add(l.p);
  });
  d.querySelectorAll("[data-mep-z]").forEach(z => { if (!z.querySelector("[data-mep-c]")) z.remove(); });
  return [...zones];
}
function cheminZone(p) {              // le chemin d'une zone où l'on range des copies : dans une date de l'agenda, à partir d'elle
  const v = cheminDe(p), d = v != null && p !== doc.body && p.closest("[data-mep-j]"); return d ? "j:" + d.getAttribute("data-mep-j") + v.slice(cheminDe(d).length) : v;
}
function noteVoisins(p) {             // chaque copie de p se range d'après ce qui la précède dans la page (la toute première, d'après ce qui la suit)
  const l = mepEnfants(p).filter(c => c.tagName !== "MEP-S" && !c.hasAttribute("data-mep-z") && !bruit(c)); if (!l.some(estCopie)) return;
  const sur = l.filter(c => estCopie(c) || cheminDe(c) != null), z = cheminZone(p), t = p.hasAttribute("data-mep-z") ? p.__mepT : contenant(p) ? avantZone(srcDe(z) || p) : null;      // un élément fabriqué par un script n'est pas dans le fichier : rien ne peut s'y accrocher
  sur.forEach((c, i) => {
    const x = estCopie(c) && P.cop.find(y => y.id === c.getAttribute("data-mep-c")); if (!x) return;
    const suit = i ? null : sur.find(y => !estCopie(y)), de = i ? sur[i - 1] : suit || null, jour = y => y && y.getAttribute("data-mep-j"), note = (k, v) => { if (v) x[k] = v; else delete x[k]; };
    x.v = de && estCopie(de) ? cheminDe(de) : (z ? z + ">" : "") + (de ? cheminDe(de).split(">").pop() : "rien:1"); note("av", suit ? 1 : 0); note("j", jour(de)); note("js", !suit && jour(de) && jour(sur.slice(i + 1).find(y => !estCopie(y)))); if (t != null) x.t = t; else delete x.t;
    c.__mepDe = de; c.__mepAv = !!suit; c.__mepV = cleLieu(x); c.__mepPasse = false;
  });
  const autres = P.cop.filter(x => /^c:[^>]*$/.test(x.v)).map(x => [trouve(cleCopie(x)), mepCopieDe(doc, x.v.slice(2))]).find(([a, b]) => a && (!b || b.parentElement !== a.parentElement)); if (autres && autres[0].parentElement !== p) noteVoisins(autres[0].parentElement);      // celle qu'une autre suivait est partie avec les dates passées
  const n = new Map(P.cop.map(x => [x, trouve(cleCopie(x))]));      // dans l'ordre de la page : une copie vient toujours après ce qu'elle suit et après ce qui la contient
  P.cop.sort((x, y) => { const a = n.get(x), b = n.get(y); return !a || !b ? (a ? -1 : b ? 1 : 0) : a === b ? 0 : a.compareDocumentPosition(b) & 4 ? -1 : 1; });
}

/* ---------- le HTML d'origine ---------- */
function nuDe(e) {                    // { o, de } : l'élément tel que le gabarit l'a écrit, avec les copies qu'il contient et l'ordre donné à ses enfants, mais sans réglage ni ce que les scripts y changent ; de(x) : ce qu'y est un élément de la page
  const v = cheminDe(e);
  if (v != null && srcPage) {
    const d = pageNue(srcPage.t); d.__mepPose = l => poseCopies(d, l); mepOrdonne(d, P.ord, [], P.cop);
    const o = chemin(d, v); if (o && o.tagName === e.tagName) return { o, de: x => { const w = cheminDe(x); return w == null ? null : chemin(d, w); } };
  }
  const o = nettoieVif(e); return { o, de: x => suisPlace(o, placeDans(e, x)) };      // la page d'origine n'a pas pu être relue : l'élément tel qu'il est, moins ce que l'appli y a mis
}
function nettoieVif(e) {
  const c = e.cloneNode(true), a = [e, ...e.querySelectorAll("*")], b = [c, ...c.querySelectorAll("*")];
  a.forEach((x, i) => { const y = b[i], m = x.__mepAttrs || {}; for (const k in m) { if (m[k] == null) y.removeAttribute(k); else y.setAttribute(k, m[k]); } });
  a.forEach((x, i) => { (x.__mepI || []).forEach(k => b[i].style.removeProperty(k)); });      // ce qu'un geste de souris demande à un lien (anime-souris.js)
  a.forEach((x, i) => { if (x.__mepPos != null) { if (x.__mepPos) b[i].style.setProperty("object-position", x.__mepPos); else b[i].style.removeProperty("object-position"); if (!b[i].getAttribute("style")) b[i].removeAttribute("style"); } });      // une photo vivante (anime-photo.js)
  a.forEach((x, i) => { if (x.__mepOrig !== undefined) b[i].innerHTML = x.__mepOrig; });
  c.querySelectorAll("mep-a,mep-b,mep-c,mep-d,mep-f,mep-fil,mep-lum,mep-o,mep-ph,mep-s,mep-suite,mep-x").forEach(x => x.remove());
  [c, ...c.querySelectorAll("*")].forEach(x => {
    [...x.attributes].forEach(k => { if (/^data-mep(-|[bdu]$)/.test(k.name) && k.name !== "data-mep-c") x.removeAttribute(k.name); });
    [...x.classList].forEach(k => { if (/^mep/.test(k)) x.classList.remove(k); }); if (!x.getAttribute("class")) x.removeAttribute("class");
    if (x.style) { [...x.style].forEach(k => { if (/^--(mw|mep)/.test(k)) x.style.removeProperty(k); }); if (!x.getAttribute("style")) x.removeAttribute("style"); }
  });
  return c;
}
const APPELS = /^(for|headers|list|form|aria-(labelledby|describedby|controls|owns|details|activedescendant|flowto|errormessage))$/;      // les attributs qui appellent un élément par son identifiant
function habilleCopie(h, id) {        // le HTML d'une copie. L'adresse de contact est celle des réglages (poseMail, reglages-site.js) ; un identifiant ne peut pas être deux fois dans la page : ceux de la copie prennent le sien, et ce qui les appelle à l'intérieur les suit
  const neuf = mailSite(), vieux = fabriqueSite().mail; if (neuf && vieux && neuf !== vieux) h = h.replace(motifMail(vieux), (tout, avant) => avant + neuf);
  const r = elementDe(h); r.querySelectorAll("script").forEach(x => x.remove());      // un script ne se joue pas deux fois
  const tous = [r, ...r.querySelectorAll("*")], noms = {};
  tous.forEach(x => { x.removeAttribute("data-mep-c"); x.removeAttribute("data-mep-j"); if (x.id) noms[x.id] = x.id + "-" + id; });
  if (Object.keys(noms).length) tous.forEach(x => [...x.attributes].forEach(a => {
    const v = a.value, n = a.name === "id" ? noms[v] || v : APPELS.test(a.name) ? v.split(/\s+/).map(y => noms[y] || y).join(" ") : /^(xlink:)?href$/.test(a.name) && v[0] === "#" ? (noms[v.slice(1)] ? "#" + noms[v.slice(1)] : v)
      : v.includes("url(") ? v.replace(/url\(\s*(["']?)#([^"')]+)\1\s*\)/g, (tout, q, y) => noms[y] ? `url(#${noms[y]})` : tout) : v;
    if (n !== v) a.value = n;
  }));
  r.setAttribute("data-mep-c", id);
  return r.outerHTML;
}
function zoneVide(p) { const c = (srcDe(cheminDe(p)) || nettoieVif(p)).cloneNode(false); [...c.attributes].forEach(a => { if (/^(id$|data-mep-)/.test(a.name)) c.removeAttribute(a.name); }); return c.outerHTML; }      // la balise d'une zone, sans rien dedans
const contenant = p => p === doc.body || p.tagName === "MAIN" || estCopie(p) || p.closest("[data-mep-j]") ? "" : zoneVide(p);      // celle où l'on range une copie : si le gabarit ne l'écrit plus un jour (une liste de dates sans aucune date à venir), la copie garde la sienne

/* ---------- copier, poser, retirer ---------- */
const MENU_SUIT = "Le menu suit le plan des pages : ses entrées s'ajoutent, se rangent et se retirent dans la fenêtre « Pages ».";
function decale(e, bouge, retour) {   // une autre page a-t-elle, dans cette zone commune, un réglage à elle qui viserait autre chose après « bouge » ? Rend cette page, la zone remise comme avant
  const v = version + "/", vises = [];
  Object.keys(store.pages).forEach(k => { if (!k.indexOf(v) && k !== cle() && k !== clePartout()) for (const s in (store.pages[k] || {}).el || {}) { const x = communAuSite(trouve(s)) && trouve(s); if (x) vises.push([k, s, x]); } });
  if (!vises.length) return "";
  bouge(); const r = vises.find(([k, s, x]) => trouve(s) !== x); retour();
  return r ? r[0].slice(v.length) : "";
}
function refusCopie(e) {              // pourquoi cet élément ne se copie pas (rien : il se copie)
  if (!e || !doc.body.contains(e) || tientTout(e)) return "Cette zone contient toutes les sections de la page : elle ne se duplique pas. Choisir une section, puis la dupliquer.";
  if (e.closest("mep-a,mep-s,mep-f,mep-c,mep-o,.vbar") || bruit(e)) return "Cet objet ne se duplique pas.";
  if (e.ownerSVGElement) return "Un morceau de dessin ne se duplique pas seul : choisir le dessin entier (Échap).";
  if (e.closest("nav") || e.closest("header details") || (communAuSite(e) && e.querySelector("nav"))) return MENU_SUIT;
  if (e.parentElement === doc.body && /^(HEADER|FOOTER)$/.test(e.tagName)) return "Une page n'a qu'un en-tête et qu'un pied de page : choisir dedans ce qu'il faut dupliquer.";
  if (e.closest(".lightbox,[hidden]")) return "Cet objet est caché tant qu'on ne clique pas : il ne se duplique pas.";
  if (cheminDe(e) == null) return "C'est un script du gabarit qui fabrique cet objet : il ne se duplique pas.";
  if (communAuSite(e)) {              // une copie dans l'en-tête ou le pied de page vaut pour toutes les pages
    const t = e.cloneNode(true); [t, ...t.querySelectorAll("[id]")].forEach(x => x.removeAttribute("id"));
    const g = decale(e, () => e.after(t), () => t.remove());
    if (g) return `La page « ${nomPage(g)} » a ses propres réglages dans cette zone commune : une copie ici les ferait changer d'objet. Les faire d'abord valoir pour toutes les pages : sur cette page-là, l'élément réglé à part, rubrique « Plus », « Vaut pour ».`;
  }
  return "";
}
function normaliseDates() {           // à l'ouverture d'une page : un réglage noté quand une date se repérait encore par son rang prend son nouveau repère (nommeDates)
  const c = {}, note = s => { if (!s || /data-mep-j/.test(s) || c[s]) return; const e = trouve(s); if (e && e.closest("[data-mep-j]")) c[s] = selecteur(e); };
  Object.keys(P.el).forEach(s => { note(s); chaqueGeo(P.el[s], g => note(g.ancre)); }); P.aj.forEach(a => note(a.dans)); Object.keys(P.ord).forEach(note);
  if (Object.keys(c).length && renommeCles(P, c)) Fil.redit();      // sans pas de plus dans « Annuler »
}
const copieAutour = e => { const n = e && e.closest("[data-mep-c]"), x = n && P.cop.find(y => y.id === n.getAttribute("data-mep-c")); return x && !x.partout ? x : null; };      // la copie où est e, si elle n'existe que sur cette page
const entreeDe = e => /^(LI|TR|TD|DT|DD|OPTION)$/.test(e.tagName) || !!e.parentElement && [...e.parentElement.children].some(x => x !== e && pareilles(x, e));      // elle a des pareilles à côté d'elle, dans la même zone
const pareilles = (x, e) => x.tagName === e.tagName && (/^(LI|TR|TD|DT|DD)$/.test(e.tagName) || (!!e.classList.length && classesDe(x)[0] === classesDe(e)[0]) || (!e.classList.length && !x.classList.length && !!e.firstElementChild && !!x.firstElementChild && e.firstElementChild.tagName === x.firstElementChild.tagName));      // deux éléments de la même sorte
const classesDe = e => { const o = origineSrc(e) || e; return [...o.classList].filter(c => !SANS_SCRIPT.test(c)); };
function ficheSite(s, loin) {         // un élément du site avec ce qui a été réglé dessus ; loin : il peut être collé ailleurs (allure.js). Rien s'il ne se copie pas (refusCopie dit pourquoi)
  const e = trouve(s); if (refusCopie(e)) return null;
  const N = nuDe(e), refs = {}, vues = new Map(), section = sectionDe(e) === e;
  const lieu = k => { if (!vues.has(k)) { const x = k && !estAjout(k) && !estSection(k) ? trouve(k) : null, y = x && (x === e || e.contains(x)) ? N.de(x) : null; vues.set(k, y ? placeDans(N.o, y) : null); } return vues.get(k); };
  const note = k => { const v = lieu(k); if (v != null) refs[k] = v; };
  const dedans = Object.keys(P.el).filter(k => lieu(k) != null).map(k => ({ v: lieu(k), it: copie(P.el[k]) }));
  const objets = [].concat(...P.aj.filter(a => lieu(a.dans) != null).map(a => [a].concat(contenuDe(cleAjout(a))))).map(a => ({ a: copie(a), it: copie(P.el[cleAjout(a)]) }));
  dedans.concat(objets).forEach(f => { chaqueGeo(f.it, g => note(g.ancre)); note(f.it.svpar); note(f.it.svx); if (f.a) note(f.a.dans); });
  const zone = !section && entreeDe(e) && !/^(BODY|MAIN)$/.test(e.parentElement.tagName), y = P.cop.find(x => x.id === ((loin || estCopie(e)) && e.closest("[data-mep-c]") || e).getAttribute("data-mep-c"));
  return { site: true, s, version, nom: nomDe(e), section, tag: e.tagName, cls: classesDe(e)[0] || "", zone: zone ? zoneVide(e.parentElement) : "", h: N.o.outerHTML, c: (y && y.c) || "", allure: loin ? allureDe(e, N.o, zone ? N.o.parentElement : null, section) : [], refs, dedans, objets };
}
const poseSite = (...x) => Groupes.ensemble(() => poseFiche(...x));      // les groupes qu'elle contient restent des groupes dans la copie
function poseFiche(f, ref, avant, change, dans, seul) {      // repose une fiche juste après ref, un élément du site ou une section ajoutée (ou juste avant ; sans ref : dans une zone vide) ; change(racine) : ce qu'il faut encore changer à son HTML ; seul : loin de ses pareilles, elle emporte son allure (allure.js). Rend le repère de la copie. Reste à appeler rendu(), valide() et peint()
  const p = dans || ref.parentElement, id = "c" + nouvelId().slice(1), commune = communAuSite(ref || dans), x = { id, v: "" };
  if (change) { const r = elementDe(f.h); change(r); f = Object.assign({}, f, { h: r.outerHTML }); }
  const z = contenant(p); if (z) x.p = z;
  x.h = habilleCopie(f.h, id); if (commune) x.partout = true;      // l'en-tête et le pied de page sont les mêmes partout
  gardeReperes(() => {
    const t = doc.createElement("template"); t.innerHTML = x.h; const n = t.content.firstElementChild; n.__mepNeuve = 1;
    p.insertBefore(n, !ref ? null : avant ? ref : ref.nextSibling); P.cop.push(x); const c = (f.c || "") + (seul ? cssAllure(f.allure, n) : ""); if (c) x.c = c;
  }, commune);
  noteOrdre(p);
  const s = cleCopie(x), n = trouve(s), noms = {};
  const regle = it => { it = copie(it); delete it.nat; delete it.partout; if (it.c && it.c.mid) { const m = Math.random().toString(36).slice(2, 8); noms[`[data-mepp-id="${it.c.mid}"]`] = `[data-mepp-id="${m}"]`; it.c.mid = m; } if (commune) it.partout = true; return Groupes.suis(it); };
  for (const k in f.refs) { const y = suisPlace(n, f.refs[k]); if (y) noms[k] = selecteur(y); }
  const neufs = f.dedans.map(d => { const y = suisPlace(n, d.v), k = y && selecteur(y); if (k) P.el[k] = regle(d.it); return k; }).filter(Boolean);
  const poses = poseContenu(f.objets, noms); if (commune) poses.forEach(k => { ajoutDe(k).partout = true; P.el[k].partout = true; });
  neufs.forEach(k => chaqueGeo(P.el[k], g => { if (noms[g.ancre]) g.ancre = noms[g.ancre]; }));
  ancreNoms(neufs.concat(poses), noms);
  if (P.el[s]) chaqueGeo(P.el[s], g => { delete g.hide; if (f.section) delete g.y; });      // elle se voit, et une section se pose sous l'originale, sans son décalage
  if (P.el[s] && P.el[s].c) delete P.el[s].c.ote;
  if (/absolute|fixed/.test(win.getComputedStyle(n).position)) { itemDe(s, true); chaqueGeo(P.el[s], g => { g.x = (g.x || 0) + 24; g.y = (g.y || 0) + 24; }); }      // posé par-dessus la page : sinon elle couvrirait exactement l'original
  return s;
}
function copieSite(s) {               // une copie juste après l'original : elle devient l'objet choisi. Reste à appeler valide() et peint()
  const e = trouve(s), non = refusCopie(e); if (non) { dit(non, 8000); return null; }
  const n = poseSite(ficheSite(s), e); sel = n; sels = [n]; rendu();
  return n;
}
function dupliqueSites(es) {          // des éléments du site choisis ensemble : chacun sa copie, juste après lui. Rend les copies
  const l = es.filter(e => !es.some(o => o !== e && o.contains(e))), non = l.map(refusCopie).find(Boolean);
  const ns = l.filter(e => !refusCopie(e)).map(e => trouve(poseSite(ficheSite(selecteur(e)), e)));
  if (non) dit(non, 8000);
  return ns;
}
const ACCUEILLE = /^(DIV|SECTION|ARTICLE|ASIDE|MAIN|HEADER|FOOTER|BLOCKQUOTE|DETAILS|FIELDSET|DD|TD)$/;      // ce qui peut contenir un morceau du site
function ouColler(f) {                // où se pose une fiche du site : { ref : juste après cet élément } ou { dans : à la fin de cette zone } ; seul : elle n'a pas de pareille à cet endroit. Rien : nulle part
  const bon = e => !!e && e !== doc.body && !e.closest("mep-a,mep-f,nav,.lightbox,.vbar") && (e.tagName === "MEP-S" ? !e.parentElement.closest("mep-s") : !e.closest("mep-s") && cheminDe(e) != null) && !tientTout(e);
  const tel = e => e.tagName === f.tag && (classesDe(e)[0] || "") === f.cls, S = sel && trouve(sel), H = S && S.tagName === "MEP-A" ? hoteDe(sel) : S === doc.body ? null : S, M = doc.querySelector("main");
  const Z = H ? sectionDe(H) : null, ici = Z && !communAuSite(Z) && bon(Z) ? Z : null;      // ici : la section de l'objet choisi
  const sous = () => {                // sinon celle qu'on a sous les yeux, sinon la dernière de la page
    const z = section(); if (bon(z) && !communAuSite(z)) return z;
    return M ? mepEnfants(M).filter(x => bon(x) && !communAuSite(x)).pop() : null;
  };
  if (f.section) { const z = ici || sous(); return z ? { ref: z } : M ? { dans: M } : null; }
  for (let x = H; x && x !== doc.body; x = x.parentElement) if (tel(x) && bon(x)) return { ref: x };      // après l'élément pareil qui est choisi
  const o = presse && presse.cle === cle() ? trouve(f.s) : null; if (bon(o) && (!ici || ici.contains(o))) return { ref: o };      // après l'original, sauf si une autre section est choisie
  const l = [...doc.getElementsByTagName(f.tag)].filter(e => tel(e) && bon(e) && !communAuSite(e) && (!ici || ici.contains(e)) && (f.cls || (f.zone && e.parentElement.className === elementDe(f.zone).className)));
  const vus = l.filter(e => { const r = e.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < win.innerHeight; }), c = vus.length ? vus : l;
  if (c.length) return { ref: c[c.length - 1] };      // après le dernier pareil (de la section choisie, ou de la page)
  const z = ici || sous(); if (!z) return M ? { seul: true, dans: M } : null;
  if (z.tagName === "MEP-S") return { seul: true, ref: z };      // une section ajoutée ne contient que des objets ajoutés : juste après elle
  let x = ici && H !== z ? H : null;  // après l'objet choisi, en sortant de ce qui ne peut pas recevoir une zone (un paragraphe, un lien, une carte, une liste)
  for (let y = x; y && y !== z; y = y.parentElement) if (!ACCUEILLE.test(y.parentElement.tagName) || (y.parentElement !== z && estEntree(y.parentElement))) x = y.parentElement;
  const tient = (p, apres) => {       // un morceau de plus s'y verrait-il ? Une section à hauteur fixe coupe ce qui arrive après ce qu'elle contient déjà
    if (!/hidden|clip/.test(win.getComputedStyle(z).overflowY)) return true;
    const t = doc.createElement("div"); t.style.cssText = "height:60px;width:100%"; p.insertBefore(t, apres ? apres.nextSibling : null);
    const oui = t.getBoundingClientRect().bottom <= z.getBoundingClientRect().bottom + 1; t.remove(); return oui;
  };
  if (x && x !== z && bon(x) && tient(x.parentElement, x)) return { seul: true, ref: x };
  let d = z; for (;;) { const e = mepEnfants(d).filter(y => !bruit(y) && y.tagName !== "SCRIPT"); if (e.length === 1 && e[0].tagName === "DIV" && cheminDe(e[0]) != null) d = e[0]; else break; }      // la section elle-même est choisie : à la fin de ce qu'elle contient
  return ACCUEILLE.test(d.tagName) && tient(d) ? { seul: true, dans: d } : { seul: true, ref: z };      // elle n'a pas de place pour lui : juste après elle
}
function colleSite(fs) {              // colle des fiches du site. Rend les copies
  const ns = []; let avant = null; if (fenBoite()) { dit("Un morceau du site ne se colle pas dans une fenêtre surgissante : revenir d'abord à la page (Échap).", 7000); return ns; }
  for (const f of fs) {
    if (f.version !== version) { dit(`« ${f.nom} » vient d'une autre version du site, qui a ses propres styles : elle ne se colle pas ici.`, 8000); continue; }
    if (coquePage(page) === "_vierge.html") { dit(`Cette page est une page vide : elle n'a pas les styles du site, et « ${f.nom} » y perdrait son allure. Créer plutôt une page « Avec l'en-tête et le pied de page » (fenêtre « Pages »), et l'y coller.`, 10000); continue; }
    const suite = avant && avant.tag === f.tag && avant.cls === f.cls && avant.section === f.section, ou = suite ? { ref: ns[ns.length - 1].tagName === f.tag ? ns[ns.length - 1] : ns[ns.length - 1].firstElementChild } : ouColler(f);      // plusieurs entrées copiées ensemble restent ensemble, dans leur ordre
    if (!ou || !(ou.ref || ou.dans)) { dit("Choisir d'abord l'objet de la page après lequel coller.", 7000); continue; }
    let g = f;
    if (ou.seul && f.zone) {          // une ligne d'une liste, là où il n'y a pas de telle liste : elle vient avec la sienne, qu'on pourra remplir
      const z = elementDe(f.zone), pas = v => { const t = f.tag.toLowerCase() + ":1"; return v ? t + ">" + v : t; }; z.innerHTML = f.h;
      g = Object.assign({}, f, { h: z.outerHTML, zone: "", refs: Object.fromEntries(Object.entries(f.refs).map(([k, v]) => [k, pas(v)])), dedans: f.dedans.map(d => ({ v: pas(d.v), it: d.it })) });
    }
    ns.push(trouve(poseSite(g, ou.ref, false, null, ou.dans, ou.seul || f.section))); avant = f;
  }
  return ns;
}
function refusRetrait(s) {            // une copie de l'en-tête ou du pied de page ne part pas si les réglages d'une autre page y changeaient d'objet
  const x = copieDe(s), n = trouve(s); if (!x || !x.partout || !n) return "";
  const p = n.parentElement, apres = n.nextSibling, g = decale(n, () => n.remove(), () => p.insertBefore(n, apres));
  return g ? `La page « ${nomPage(g)} » a ses propres réglages dans cette zone commune : retirer cette copie les ferait changer d'objet. La masquer, ou faire d'abord valoir ces réglages pour toutes les pages : sur cette page-là, l'élément réglé à part, rubrique « Plus », « Vaut pour ».` : "";
}
function retireCopie(s) {             // elle s'en va, avec ses réglages, les objets posés dessus et les copies faites dedans. Reste à appeler rendu(), valide() et peint()
  const x = copieDe(s), n = trouve(s); if (!x) return false;
  if (!n) { P.cop.splice(P.cop.indexOf(x), 1); [P.el, P.com || {}].forEach(o => Object.keys(o).forEach(k => { if (k.includes(s)) delete o[k]; })); return true; }
  const p = n.parentElement, dans = k => { const y = k && trouve(k); return !!y && n.contains(y); };
  P.aj.filter(a => !estAjout(a.dans) && dans(a.dans)).forEach(a => { P.aj.splice(P.aj.indexOf(a), 1); delete P.el[cleAjout(a)]; }); nettoieBoites();
  Object.keys(P.el).forEach(k => { if (!estAjout(k) && dans(k)) delete P.el[k]; else chaqueGeo(P.el[k], g => { if (dans(g.ancre)) delete g.ancre; }); });
  Object.keys(P.ord).forEach(k => { if (dans(k)) delete P.ord[k]; }); Object.keys(P.com || {}).forEach(k => { if (dans(k)) delete P.com[k]; });
  sels = sels.filter(k => !dans(k)); if (!sels.includes(sel)) sel = sels[sels.length - 1] || null;
  gardeReperes(() => { P.cop = P.cop.filter(y => !dans(cleCopie(y))); n.remove(); }, x.partout);
  noteOrdre(p); return true;
}
function refaitCopie(s, change) {     // change ce qu'une copie garde (change reçoit la racine de son HTML). Elle prend un nouvel identifiant, pour qu'« Annuler » rende l'ancienne. Rend son nouveau repère
  const x = copieDe(s); if (!x) return s;
  const vieux = x.id, neuf = "c" + nouvelId().slice(1), r = elementDe(x.h), nom = k => k ? k.split(vieux).join(neuf) : k; change(r); x.h = r.outerHTML;
  P = JSON.parse(nom(JSON.stringify(P))); if (presse) presse = JSON.parse(nom(JSON.stringify(presse))); sel = nom(sel); sels = sels.map(nom);
  return nom(s);
}

/* ---------- les scripts du gabarit et les copies faites ici ---------- */
/* Une copie posée sur une page déjà ouverte n'a pas été vue par les scripts du gabarit : ce qui y attend d'être montré au défilement (« rv » dans
   la page, puis « in ») attendrait pour toujours. Elle reçoit donc les classes que ces scripts ajoutent à ses semblables. Sur le site, la copie
   est dans la page dès le départ : les scripts la trouvent, et elle paraît comme les autres. */
function eveilleCopies(toutes) {      // toutes : la page d'origine vient d'être lue, ou un script vient de changer des classes
  if (!doc || !P.cop.length) return;
  const l = P.cop.map(c => trouve(cleCopie(c))).filter(n => n && (n.__mepNeuve === 1 || (toutes && n.__mepNeuve))); if (!l.length) return;
  const vus = new Map(), semblables = x => {
    const k = x.getAttribute("class"); if (vus.has(k)) return vus.get(k);
    const r = []; vus.set(k, r);
    for (const c of x.classList) for (const e of [...doc.getElementsByClassName(c)].slice(0, 80)) {
      if (e === x || e.closest("mep-a")) continue;
      const o = origineSrc(e), plus = o ? [...e.classList].filter(y => !o.classList.contains(y) && !SANS_SCRIPT.test(y)) : [];
      if (plus.length && !r.some(q => q.join() === plus.join())) r.push(plus);
    }
    return r;
  };
  const obs = doc.__mepScripts; if (obs && obs.takeRecords) noteScripts(obs.takeRecords());      // ce qui suit n'est pas l'œuvre d'un script
  l.forEach(n => {
    n.__mepNeuve = 2;
    [n, ...n.querySelectorAll("*")].forEach(x => {
      if (!x.classList || !x.classList.length || x.ownerSVGElement || x.closest("mep-a")) return;
      const t = x.style.getPropertyValue("transition"), i = x.style.getPropertyPriority("transition"); x.style.setProperty("transition", "none", "important");      // l'état d'arrivée, pas le chemin
      if (invisible(x)) semblables(x).some(q => { const q2 = q.filter(y => !x.classList.contains(y)); x.classList.add(...q2); if (!invisible(x)) return true; x.classList.remove(...q2); return false; });
      if (t) x.style.setProperty("transition", t, i); else x.style.removeProperty("transition"); if (!x.getAttribute("style")) x.removeAttribute("style");
    });
  });
  if (obs && obs.takeRecords) obs.takeRecords();
}
let veille = 0;
function veilleCopies(l) {            // l : les changements vus par l'observateur (elements-site.js). Un semblable vient d'être montré : la copie aussi
  if (veille || !P.cop.length || !l.some(m => m.attributeName === "class")) return;
  veille = setTimeout(() => { veille = 0; eveilleCopies(true); }, 150);
}
