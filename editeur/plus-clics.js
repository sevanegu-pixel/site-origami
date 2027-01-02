/* Origami Atelier : ce qu'un clic montre ou cache, et l'objet jusqu'où il mène. L'adresse du lien dit tout (plus-vivant.js la lit chez le visiteur) :
     #mep-montre=options;verbe objet;verbe objet…    verbes : b (bascule), m (montre), c (cache) ; options : v (la page y descend), h (un clic ailleurs le
                                                     referme), 1 ou 2 (s'en souvenir pendant la visite, ou toujours)
     #mep-va=options;objet                           m : au milieu de l'écran plutôt qu'en haut
   Un objet ajouté, une section ajoutée ont leur nom à eux ; un élément du site en reçoit un ici (c.mid, qui s'écrit data-mepp-id) : son repère dans la page
   peut changer, ce nom non.   c.qd.cl : il est caché tant qu'aucun clic ne l'a montré ; c.qd.ar, c.qd.dr : comment il arrive, en combien de temps. */
"use strict";
const Clics = (() => {
  const petit = t => `<p class="petit">${t}</p>`, VERBES = [["b", "Montre, puis cache"], ["m", "Montre"], ["c", "Cache"]], RE_ID = /^\[data-mepp-id="([\w-]+)"\]$/;
  const ARRIVEES = [["", "En fondu"], ["monte", "Il monte"], ["descend", "Il descend"], ["gauche", "De la gauche"], ["droite", "De la droite"], ["grandit", "Il grandit"], ["retrecit", "Il rétrécit"], ["tourne", "Il tourne"], ["bascule", "Il bascule"], ["net", "D'un coup"]];
  const aSonNom = s => estAjout(s) || estSection(s);
  const objetDe = ref => { const m = RE_ID.exec(ref || ""); return m ? Object.keys(P.el).find(s => ((P.el[s] || {}).c || {}).mid === m[1]) || "" : ref && trouve(ref) ? ref : ""; };      // l'objet que nomme l'adresse
  function nomme(s) {                  // le nom par lequel une adresse l'appelle
    if (aSonNom(s)) return s; const c = itemDe(s, true).c; if (!c.mid) { do c.mid = Math.random().toString(36).slice(2, 8); while (Object.keys(P.el).some(x => x !== s && ((P.el[x] || {}).c || {}).mid === c.mid)); } return `[data-mepp-id="${c.mid}"]`;
  }
  const nom = s => { const e = s && trouve(s); if (!e) return "un objet retiré"; const it = P.el[s] || {}, t = (e.textContent || "").trim().replace(/\s+/g, " "); return it.alias || nomDe(e) + (t && !/^(IMG|VIDEO)$/.test(e.tagName) ? " « " + (t.length > 26 ? t.slice(0, 25) + "…" : t) + " »" : ""); };
  const lis = v => { const p = String(v || "").split(";"); return { o: p[0] || "", l: p.slice(1).map(x => [x[0], x.slice(2)]).filter(x => x[1]) }; }, ecris = x => x.o + x.l.map(q => `;${q[0]} ${q[1]}`).join("");

  function designe(mot, f) {           // le prochain objet cliqué sur la page
    choixPar = e => { const s = e && e !== doc.body && e !== doc.documentElement ? selecteur(e) : ""; if (e && !s) dit("Cet objet ne peut pas être choisi."); f(s); }; document.body.classList.add("choix-par"); dit(mot + " Échap : rien ne change.", 15000);
  }
  const candidats = pris => P.aj.filter(a => a.type !== "separateur").map(cleAjout).concat(P.sec.filter(x => !x.fen).map(cleSection)).filter(s => s !== sel && !pris.includes(s) && trouve(s)).slice(0, 80);
  const liste = (pris, k, quoi) => `<div class="rang cl-plus"><select data-cl="${quoi}" data-lk-k="${k}"><option value="">${pris.length ? "＋ Un autre objet…" : "Choisir l'objet…"}</option>${candidats(pris).map(s => `<option value="${esc(s)}">${esc(nom(s))}</option>`).join("")}</select><button data-act="clDesigne" data-v="${quoi}" data-k="${k}" title="Cliquer ensuite sur l'objet, dans la page">✛ Le montrer</button></div>`;
  function cases(x, k) {               // les cases du clic, sous « Un clic » (Medias.lien)
    if (x.t === "va") { const p = String(x.v || "").split(";"), s = objetDe(p.slice(1).join(";")); return (s ? `<div class="cl-l"><button class="cl-nom" data-act="clVoir" data-v="${esc(s)}" title="Le montrer dans la page">${esc(nom(s))}</button></div>` : p[1] ? petit("Cet objet n'est plus dans la page.") : "") + liste(s ? [s] : [], k, "va") + (s ? rang("Il arrive", `<select data-cl="vao" data-lk-k="${k}"><option value="">en haut de l'écran</option><option value="m"${p[0] === "m" ? " selected" : ""}>au milieu de l'écran</option></select>`) : ""); }
    const M = lis(x.v), L = M.l.map(q => [q[0], q[1], objetDe(q[1])]), o = (c, t, aide) => `<div class="rang seul"><label title="${esc(aide || "")}"><input type="checkbox" data-cl="opt" data-v="${c}" data-lk-k="${k}"${M.o.includes(c) ? " checked" : ""}> ${t}</label></div>`;
    return L.map(([v, r, s], i) => `<div class="cl-l"><select data-cl="verbe" data-i="${i}" data-lk-k="${k}">${VERBES.map(y => `<option value="${y[0]}"${y[0] === v ? " selected" : ""}>${y[1]}</option>`).join("")}</select><button class="cl-nom" data-act="clVoir" data-v="${esc(s)}"${s ? "" : " disabled"} title="Le montrer dans la page">${esc(nom(s))}</button><button class="cl-x" data-act="clRetire" data-v="${i}" data-k="${k}" title="Ne plus s'en occuper" aria-label="Retirer">×</button>${s && v !== "c" ? `<label><input type="checkbox" data-cl="cache" data-s="${esc(s)}"${(((P.el[s] || {}).c || {}).qd || {}).cl ? " checked" : ""}> Caché au départ</label>` : ""}</div>`).join("")
      + liste(L.map(q => q[2]), k, "montre") + (L.length ? o("v", "La page descend jusqu'à lui") + o("h", "Un clic ailleurs le referme", "Ou la touche Échap. Pour un menu, une petite fenêtre, une bulle") + rang("S'en souvenir", `<select data-cl="souv" data-lk-k="${k}"><option value="">Non : la page repart comme au départ</option><option value="1"${M.o.includes("1") ? " selected" : ""}>Pendant la visite</option><option value="2"${M.o.includes("2") ? " selected" : ""}>Toujours (une annonce fermée le reste)</option></select>`) : petit("Un texte qui se déplie, une image qui vient, des onglets à ta façon : chaque bouton montre ses objets et cache les autres."));
  }
  /* ce que dit l'objet caché, dans « Quand il se montre » (Espace.quand) : d'où vient le clic, comment il arrive */
  function declencheurs(s) {           // les objets dont le clic s'occupe de s
    const r = aSonNom(s) ? s : (((P.el[s] || {}).c || {}).mid && `[data-mepp-id="${P.el[s].c.mid}"]`); if (!r) return []; const dit_ = u => { const m = /^#mep-montre=(.*)$/.exec(String(u || "")); if (!m) return false; let v = m[1]; try { v = decodeURIComponent(v); } catch (e) {} return lis(v).l.some(q => q[1] === r); };
    return P.aj.filter(a => a.data && dit_(a.data.href)).map(cleAjout).concat(Object.keys(P.el).filter(k => { const c = (P.el[k] || {}).c || {}; return dit_(c.href) || dit_(c.lien); }));
  }
  function cache(c) {
    const q = c.qd || {}, D = sel ? declencheurs(sel) : [];
    return coche("c.qd.cl", "Caché tant qu'un clic ne l'a pas montré") + (D.length ? petit("Le clic vient de " + D.map(s => `<button class="cl-nom" data-act="clVoir" data-v="${esc(s)}">${esc(nom(s))}</button>`).join(", ") + ".") : q.cl ? petit("Aucun clic ne le montre encore : choisir un bouton, puis « Un clic » › « Montre ou cache un objet ».") : "")
      + choix("Il arrive", "c.qd.ar", ARRIVEES, true) + num("En", "c.qd.dr", { min: 0, max: 2000, pas: 50, u: "ms", ph: 450 });
  }
  let met = null;                      // (k, x) : écrit l'adresse (Medias.branche)
  const change = (k, f) => { const x = Medias.lisLien(lire(k)), v = x.t === "va" ? x : Object.assign(x, { m_: lis(x.v) }); f(v); if (v.m_) { v.v = ecris(v.m_); delete v.m_; } met(k, v); peint(); };
  function ajouteObjet(k, quoi, s) {
    if (!s) return; if (s === sel) { dit("C'est ce bouton lui-même : en choisir un autre."); return; }
    change(k, x => { if (quoi === "va") { x.v = (String(x.v || "").split(";")[0] || "") + ";" + nomme(s); return; } if (x.m_.l.some(q => objetDe(q[1]) === s)) { dit("Cet objet est déjà dans la liste."); return; } const neuf = !x.m_.l.length; x.m_.l.push(["b", nomme(s)]); if (neuf || x.m_.l.length) { const c = itemDe(s, true).c; c.qd = Object.assign({}, c.qd, { cl: true }); } });
  }
  function branche(f) {
    met = f; panneau.querySelectorAll("[data-cl]").forEach(i => { i.onchange = () => {
      const k = i.dataset.lkK, q = i.dataset.cl;
      if (q === "montre" || q === "va") { const s = i.value; if (s) ajouteObjet(k, q, s); return; }
      if (q === "cache") { const c = itemDe(i.dataset.s, true).c; if (i.checked) c.qd = Object.assign({}, c.qd, { cl: true }); else if (c.qd) { delete c.qd.cl; if (!aMoment(c)) delete c.qd; } rendu(); valide(); peint(); return; }
      if (q === "vao") { change(k, x => { x.v = i.value + ";" + String(x.v || "").split(";").slice(1).join(";"); }); return; }
      change(k, x => { const M = x.m_; if (q === "verbe") { M.l[+i.dataset.i][0] = i.value; if (i.value === "c") { const s = objetDe(M.l[+i.dataset.i][1]), c = s && (P.el[s] || {}).c; if (c && c.qd && c.qd.cl && !declencheurs(s).some(d => d !== sel)) { delete c.qd.cl; if (!aMoment(c)) delete c.qd; } } } else if (q === "opt") M.o = i.checked ? M.o + i.dataset.v : M.o.replace(i.dataset.v, ""); else if (q === "souv") M.o = M.o.replace(/[12]/g, "") + i.value; });
    }; });
  }
  function suit(s, noms) {             // un bouton et ce qu'il montre, copiés ensemble : la copie du bouton mène à la copie de l'objet (ancreNoms, boites.js)
    const a = ajoutDe(s), c = (P.el[s] || {}).c, neuf = u => { const m = /^#mep-(montre|va)=(.*)$/.exec(String(u || "")); if (!m) return u; let v = m[2]; try { v = decodeURIComponent(v); } catch (e) {} const w = v.split(";").map((x, i) => { if (!i) return x; const t = m[1] === "montre" ? x.slice(0, 2) : "", r = x.slice(t.length); return t + (noms[r] || r); }).join(";"); return w === v ? u : Medias.ecritLien({ t: m[1], v: w }); };
    if (a && a.data && a.data.href) a.data.href = neuf(a.data.href); if (c) ["href", "lien"].forEach(k => { if (c[k]) c[k] = neuf(c[k]); });
  }
  const FAITS = {
    clDesigne: ev => { const { v, k } = ev.currentTarget.dataset; designe(v === "va" ? "Clique sur l'objet jusqu'où la page doit aller." : "Clique sur l'objet à montrer ou à cacher.", s => ajouteObjet(k, v, s)); },
    clRetire: ev => { const { v, k } = ev.currentTarget.dataset; change(k, x => { const q = x.m_.l.splice(+v, 1)[0], s = q && objetDe(q[1]); if (s && !declencheurs(s).some(d => d !== sel)) { const c = (P.el[s] || {}).c; if (c && c.qd && c.qd.cl) { delete c.qd.cl; if (!aMoment(c)) delete c.qd; } } }); },      // plus personne ne le montrerait : il ne reste pas caché
    clVoir: ev => { const e = trouve(ev.currentTarget.dataset.v); if (e) { montre(e); flashe(e); } },
  };
  function flashe(e) { try { e.animate([{ outline: "4px solid #ffd84a", outlineOffset: "4px" }, { outline: "4px solid #ffd84a00", outlineOffset: "14px" }], { duration: 900, iterations: 2 }); } catch (x) {} }
  return { cases, cache, branche, designe, nomme, objetDe, declencheurs, suit, FAITS, ARRIVEES, lis, ecris };
})();
