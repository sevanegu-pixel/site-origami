/* Origami Atelier : la billetterie du soir. La même dans la fenêtre « Réservations » (resa-fenetre.js) et sur la page du téléphone (billetterie.html) :
   elle ne connaît que resa-coeur.js, où sont les réservations, et resa-cadre.js, qui peint. Rien de l'éditeur ici.
   ResaPorte.monte(K, z, { jour(), va(date), dates(), plus }) : K le cadre, z où elle se dessine, jour() la date ouverte ; plus { nom, html() } est un
   panneau de plus à droite (« Sur un téléphone », resa-tel.js). Un appui sur une personne dit qu'elle est entrée, avec tous les siens ; le reste
   (une partie seulement, l'argent, un autre tarif) est dessous, à portée de doigt. Tout s'annule. Les boutons portent data-a « p-… ». */
"use strict";
const ResaPorte = (() => {
  const e_ = ResaCadre.e, s_ = n => n > 1 ? "s" : "", BILLETS = [5, 10, 20, 50, 100, 200], LIGNES_ABC = 14;
  let K = null, Z = null, O = {}, mesure = null, connues = null, sel = "";
  const V = { f: "attendues", q: "", ouvert: "", panier: {}, recu: 0, volet: "", force: false };
  const z$ = s => Z && Z.querySelector(s), date = () => Resa.date(O.jour()), nom = r => r.src === "porte" && /^sur place$/i.test(r.n) ? "Sur place" : Resa.nomListe(r);
  const somme = r => Resa.du(r), reste = r => Math.max(0, Math.round((somme(r) - r.paye) * 100) / 100), argent = n => Resa.argent(n, date()) || "0 " + ((date() || {}).ch || "CHF");
  const quand = (x, court) => { const d = x.d ? new Date(x.d + "T12:00:00") : null, h = /^(\d+):(\d+)/.exec(x.h || ""); return [d ? d.toLocaleDateString("fr-CH", court ? { weekday: "short", day: "numeric", month: "short" } : { weekday: "long", day: "numeric", month: "long" }) : "", h ? +h[1] + "h" + (h[2] === "00" ? "" : h[2]) : ""].filter(Boolean).join(", "); };
  const lettre = r => { const c = Resa.mots(Resa.nomListe(r)).replace(/^(famille|mme|madame|m|mr|monsieur) +/, "")[0] || ""; return /[a-z]/.test(c) ? c.toUpperCase() : "#"; };
  const chiffres = () => { const c = Resa.compte(O.jour()); return Object.assign(c, { dehors: c.q - c.vu, salle: c.cap === null ? null : c.cap - c.vu }); };      // dehors : réservées, pas encore entrées ; salle : les sièges où personne n'est assis

  /* ---------- qui ---------- */
  function liste() {
    const l = Resa.deDate(O.jour()); if (V.q.trim()) { const rg = r => !Resa.tient(r) ? r.s === "attente" ? 1 : 3 : r.vu >= r.q ? 2 : 0; return Resa.trouve(V.q, l).sort((a, b) => rg(a) - rg(b) || Resa.alpha(a, b)); }
    if (V.f === "attente") return l.filter(r => r.s === "attente" || (r.id === V.ouvert && Resa.tient(r)));
    return l.filter(r => Resa.tient(r) && (V.f === "arrivees" ? r.vu > 0 : r.vu < r.q || r.id === V.ouvert)).sort((a, b) => (nom(a) === "Sur place") - (nom(b) === "Sur place") || Resa.alpha(a, b));
  }
  const ailleurs = () => V.q.trim().length < 2 ? [] : Resa.trouve(V.q).filter(r => r.d !== O.jour() && r.s !== "annule" && !r.vu && Resa.date(r.d)).slice(0, 4);      // quelqu'un qui s'est trompé de soir
  const detail = r => [r.pl.length ? r.pl.map(t => `${t[1]} ${t[0]}`).join(", ") : "", r.o.join(", "), r.note, r.msg].filter(Boolean).join(" · ");

  /* ---------- peindre ---------- */
  function hautHtml() {
    const x = date(); if (!x) return ""; const c = chiffres(), l = O.dates(), p = Math.round(c.vu / Math.max(1, c.q) * 100), t = (k, m, n) => `<button data-a="p-filtre" data-f="${k}"${V.f === k && !V.q ? ' class="on"' : ""} aria-pressed="${V.f === k}">${m}${n ? ` <b>${n}</b>` : ""}</button>`;
    return `<div class="rp-titre"><div><b>${e_(x.t)}</b>${l.length > 1 ? `<select data-p="date" aria-label="La date">${l.map(y => `<option value="${e_(y.i)}"${y.i === x.i ? " selected" : ""}>${e_(quand(y) + (l.some(z => z !== y && z.d === y.d && z.h === y.h) ? " · " + y.t : ""))}</option>`).join("")}</select>` : `<small>${e_([quand(x), x.l || x.v].filter(Boolean).join(" · "))}</small>`}</div><span class="rp-reste${c.libres !== null && c.libres < 0 ? " mal" : ""}">${c.libres === null ? "" : c.libres > 0 ? `<b>${c.libres}</b> libre${s_(c.libres)}` : c.libres ? `<b>${-c.libres}</b> de trop` : "<b>complet</b>"}</span>${O.plus ? `<button data-a="p-volet" data-v="plus"${V.volet === "plus" ? ' class="on"' : ""}>${e_(O.plus.nom)}</button>` : ""}</div>
      <div class="rp-compte"><span class="rp-grand"><b>${c.vu}</b> entrée${s_(c.vu)}</span><span><b>${c.dehors}</b> attendue${s_(c.dehors)}</span>${c.libres === null ? "" : c.libres < 0 ? `<span class="mal"><b>${-c.libres}</b> de trop</span>` : `<span><b>${c.libres}</b> libre${s_(c.libres)}</span>`}${c.paye ? `<span><b>${e_(argent(c.paye))}</b> reçus</span>` : ""}</div><i class="rp-barre" style="--p:${p}%"></i>
      <div class="rp-outils"><label class="rp-q"><input type="text" data-champ="p-q" value="${e_(V.q)}" placeholder="Un nom" aria-label="Chercher un nom" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button data-a="p-vide" aria-label="Effacer">✕</button></label><div class="rp-f">${t("attendues", "Attendues", c.dehors)}${t("arrivees", "Entrées", c.vu)}${c.natt || V.f === "attente" ? t("attente", "Liste d'attente", c.att) : ""}${t("bilan", "Bilan")}</div></div>`;
  }
  function ligne(r, i, abc) {
    const tient = Resa.tient(r), la = tient && r.vu >= r.q, part = tient && r.vu > 0 && !la, d = detail(r), m = reste(r), k = la ? " la" : part ? " part" : r.s === "attente" ? " att" : r.s === "annule" ? " ann" : "";
    return `<div class="rp-l${k}${r.id === V.ouvert ? " on" : ""}${r.id === sel ? " vise" : ""}" data-l="${r.id}"${abc ? ` data-abc="${abc}"` : ""}><button class="rp-p" data-a="p-entre" data-id="${r.id}" aria-label="${e_(`${Resa.nomDe(r)}, ${Resa.places(r.q)}${la ? ", entrée" : ""}`)}"><span class="rp-o">${la ? "✓" : r.s === "attente" && V.f === "attente" && !V.q ? i + 1 : ""}</span><span class="rp-n"><b>${e_(r.n || nom(r))}</b>${r.n && r.p ? " " + e_(r.p) : ""}${r.s === "attente" ? ` <em>en attente</em>` : r.s === "annule" ? ` <em>annulée</em>` : ""}${d ? `<small>${e_(d)}</small>` : ""}</span>${m ? `<span class="rp-du">${e_(argent(m))}</span>` : ""}<span class="rp-nb">${part ? `${r.vu}<small>/${r.q}</small>` : r.q}</span></button>${r.id === V.ouvert ? dessous(r) : ""}</div>`;
  }
  function dessous(r) {               // ce qui se règle d'une personne, une fois touchée
    if (!Resa.tient(r)) return ""; const x = date() || {}, m = reste(r), tf = x.tf || [], pas = (a, n, plus, i) => `<span class="rp-pas"><button data-a="${a}" data-n="-1"${i != null ? ` data-i="${i}"` : ""} aria-label="Un de moins"${n <= 0 ? " disabled" : ""}>−</button><b>${n}</b><button data-a="${a}" data-n="1"${i != null ? ` data-i="${i}"` : ""} aria-label="Un de plus">${plus || "+"}</button></span>`;
    return `<div class="rp-d">${m ? `<div class="rp-argent"><button class="fort" data-a="p-paye">${r.paye ? "Il reste" : "Encaisser"} ${e_(argent(m))}</button>${rendre(m, "p-rendu")}</div>` : somme(r) ? `<div class="rp-argent"><span class="rp-ok">${e_(argent(r.paye))} payés</span><button class="lien" data-a="p-impaye">pas encore</button></div>` : ""}
      <div class="rp-r"><span>${r.vu >= r.q ? r.q > 1 ? "Entrées, toutes" : "Entrée" : `Entrées, sur ${r.q}`}</span>${pas("p-part", r.vu)}</div>${r.vu > 0 && r.vu < r.q ? `<div class="rp-r"><span>${r.q - r.vu > 1 ? `Les ${r.q - r.vu} autres` : "L'autre"} ne vien${r.q - r.vu > 1 ? "nent" : "t"} pas ?</span><button data-a="p-libere">Rendre ${r.q - r.vu > 1 ? "ces places" : "cette place"}</button></div>` : ""}
      ${tf.length > 1 ? tf.map((t, i) => `<div class="rp-r"><span>${e_(t[0])}<small>${+t[1] ? e_(argent(+t[1])) : ""}</small></span>${pas("p-tarif", (r.pl.find(y => y[0] === t[0]) || [0, 0])[1], "", i)}</div>`).join("") : ""}
      ${r.tel || r.m ? `<div class="rp-r rp-doux">${r.tel ? `<a href="tel:${e_(r.tel.replace(/[^\d+]/g, ""))}">${e_(r.tel)}</a>` : ""}${r.m ? `<span>${e_(r.m)}</span>` : ""}</div>` : ""}</div>`;
  }
  const rendre = (m, a) => `<span class="rp-rendre"><small>reçu</small>${[...new Set(BILLETS.map(b => Math.ceil(m / b) * b))].filter(v => v > m).sort((p, q) => p - q).slice(0, 4).map(v => `<button data-a="${a}" data-v="${v}"${V.recu === v ? ' class="on"' : ""} title="Le visiteur donne ${v}">${v}</button>`).join("")}${V.recu > m ? `<b>à rendre ${e_(argent(V.recu - m))}</b>` : ""}</span>`;
  function listeHtml() {
    if (V.f === "bilan" && !V.q) return bilanHtml(); const l = liste(), c = chiffres(), autre = ailleurs(); let h = "", m = "";
    if (V.f === "attente" && !V.q && c.cap !== null) h += `<p class="rp-dit">${c.libres > 0 ? `${Resa.places(c.libres)} libre${s_(c.libres)}.` : "Toutes les places sont prises."}${c.dehors ? ` ${c.dehors} ${c.dehors > 1 ? "personnes attendues ne sont" : "personne attendue n'est"} pas encore là : une fois tout le monde entré, ${c.dehors > 1 ? "leurs places peuvent être données" : "sa place peut être donnée"}.` : ""}</p>`;
    const abc = V.f !== "attente" && !V.q && l.length > LIGNES_ABC;
    h += l.map((r, i) => { const t = lettre(r), g = abc && nom(r) !== "Sur place" && t !== m; if (g) m = t; return ligne(r, i, g ? t : ""); }).join("");
    if (!l.length && !autre.length) h += `<p class="rp-rien">${V.q ? `Personne à ce nom pour cette date.<br><button data-a="p-venteNom">Vendre une place sur place</button>` : V.f === "attendues" ? c.n ? "Tout le monde est entré." : "Aucune réservation pour cette date." : V.f === "arrivees" ? "Personne n'est encore entré." : "Personne sur la liste d'attente."}</p>`;
    if (autre.length) h += `<h4>À une autre date</h4>` + autre.map(r => `<div class="rp-l ail"><button class="rp-p" data-a="p-ici" data-id="${r.id}"><span class="rp-o"></span><span class="rp-n"><b>${e_(r.n || Resa.nomListe(r))}</b>${r.n && r.p ? " " + e_(r.p) : ""}<small>${e_(quand(Resa.date(r.d)))} : la faire entrer ici</small></span><span class="rp-nb">${r.q}</span></button></div>`).join("");
    return h;
  }
  function abcHtml() {
    if (V.q || V.f === "bilan" || V.f === "attente") return ""; const l = liste().filter(r => nom(r) !== "Sur place"); if (l.length <= LIGNES_ABC) return "";
    return [...new Set(l.map(lettre))].map(t => `<b data-vers="${t}">${t}</b>`).join("");
  }
  /* vendre à l'entrée */
  const tarifs = () => { const x = date() || {}; return (x.tf || []).length ? x.tf : [["Entrée", 0]]; };
  const panier = () => { const l = tarifs().map((t, i) => [t[0], V.panier[i] || 0, +t[1] || 0]).filter(t => t[1]); return { l, q: l.reduce((n, t) => n + t[1], 0), s: l.reduce((n, t) => n + t[1] * t[2], 0) }; };
  function venteHtml() {
    const x = date(); if (!x) return ""; const p = panier(), c = chiffres(), trop = c.libres !== null && p.q > c.libres ? p.q - Math.max(0, c.libres) : 0;
    return `<div class="rp-vt"><b>Sur place</b><small>${c.libres === null ? "" : c.libres > 0 ? `${Resa.places(c.libres)} libre${s_(c.libres)}` : "complet"}</small><button class="rp-x" data-a="p-volet" data-v="" aria-label="Fermer">✕</button></div>
      ${tarifs().map((t, i) => `<div class="rp-t${V.panier[i] ? " on" : ""}"><button class="rp-tp" data-a="p-plus" data-i="${i}"><span>${e_(t[0])}<small>${+t[1] ? e_(argent(+t[1])) : ""}</small></span><b>${V.panier[i] || "+"}</b></button>${V.panier[i] ? `<button class="rp-tm" data-a="p-moins" data-i="${i}" aria-label="Un de moins">−</button>` : ""}</div>`).join("")}
      ${p.q ? `${p.s ? `<div class="rp-tot"><span>${Resa.places(p.q)}</span><b>${e_(argent(p.s))}</b></div>${rendre(p.s, "p-recu")}` : ""}${trop ? `<p class="rp-dit mal">${c.libres > 0 ? `Il ne reste que ${Resa.places(c.libres)}.` : "C'est complet."}${c.dehors ? ` ${c.dehors} ${c.dehors > 1 ? "attendues ne sont" : "attendue n'est"} pas encore là.` : ""}</p>` : ""}
      <button class="${trop ? "rp-vend mal" : "rp-vend fort"}" data-a="p-vend">${p.s ? `Encaisser ${e_(argent(p.s))}` : `Faire entrer ${p.q > 1 ? p.q + " personnes" : "1 personne"}`}${trop ? " quand même" : ""}</button>` : `<p class="rp-sous">${tarifs().length > 1 ? "Toucher un tarif, autant de fois qu'il y a de personnes." : "Toucher, autant de fois qu'il y a de personnes."}</p>`}`;
  }
  /* le compte de la soirée */
  function bilan() {
    const l = Resa.deDate(O.jour()), t = new Map(), b = { venues: 0, reservees: 0, place: 0, absentes: 0, annulees: 0, attente: 0, recu: 0, recuPlace: 0, reste: 0, l: [] };
    l.forEach(r => {
      if (r.s === "annule") { b.annulees += r.q; return; } if (r.s === "attente") { b.attente += r.q; return; }
      const v = Math.min(r.vu, r.q); b.venues += v; if (r.src === "porte") b.place += v; else { b.reservees += r.q; b.absentes += r.q - v; } b.recu += r.paye; if (r.src === "porte") b.recuPlace += r.paye; if (v) b.reste += reste(r);
      let n = v; (r.pl.length ? r.pl : [["Sans tarif", r.q, 0]]).forEach(y => { const k = Math.min(n, y[1]); n -= k; if (!k) return; const z = t.get(y[0]) || [0, 0]; z[0] += k; z[1] += k * (+y[2] || 0); t.set(y[0], z); });
    });
    b.l = [...t].map(y => [y[0], y[1][0], y[1][1]]); return b;
  }
  function bilanTexte() {
    const x = date(), b = bilan(); return [`${x.t}, ${quand(x)}`, "", `Entrées : ${b.venues}${b.place ? ` (${b.venues - b.place} avec réservation, ${b.place} sur place)` : ""}`, b.absentes ? `Pas venues : ${b.absentes}` : "", b.annulees ? `Places annulées : ${b.annulees}` : "", b.attente ? `Restées en attente : ${b.attente}` : "", ...(b.l.length > 1 || (b.l[0] && b.l[0][2]) ? [""].concat(b.l.map(t => `${t[0]} : ${t[1]}${t[2] ? `, ${argent(t[2])}` : ""}`)) : []), b.recu ? `\nReçu : ${argent(b.recu)}${b.recuPlace && b.recuPlace !== b.recu ? `, dont ${argent(b.recuPlace)} sur place` : ""}` : "", b.reste ? `Pas encore encaissé : ${argent(b.reste)}` : ""].filter((y, i) => y || i === 1).join("\n");
  }
  function bilanHtml() {
    const b = bilan(), r = (t, n, k) => `<div class="rp-b${k ? " " + k : ""}"><span>${t}</span><b>${n}</b></div>`;
    return `<div class="rp-bilan">${r("Entrées", b.venues, "gros")}${b.place ? r("avec réservation", b.venues - b.place, "sous") + r("sur place", b.place, "sous") : ""}${b.absentes ? r("Pas venues", b.absentes) : ""}${b.attente ? r("En liste d'attente", b.attente) : ""}${b.annulees ? r("Annulées", b.annulees) : ""}
      ${b.l.length > 1 || (b.l[0] && b.l[0][2]) ? `<h4>Par tarif</h4>${b.l.map(t => `<div class="rp-b"><span>${e_(t[0])}</span><i>${t[1]}</i><b>${t[2] ? e_(argent(t[2])) : ""}</b></div>`).join("")}` : ""}
      ${b.recu || b.reste ? `<h4>La caisse</h4>${r("Reçu", e_(argent(b.recu)), "gros")}${b.recuPlace && b.recuPlace !== b.recu ? r("dont sur place", e_(argent(b.recuPlace)), "sous") : ""}${b.reste ? r("Entrées sans avoir payé", e_(argent(b.reste))) : ""}` : ""}
      <div class="rp-gestes"><button data-a="p-copie">Copier ce bilan</button></div></div>`;
  }
  function peint() {
    if (!K || !Z) return; const x = date(), vt = Z.querySelector(".rp"); vt.classList.toggle("vente", V.volet === "vente"); vt.classList.toggle("plus", V.volet === "plus" && !!O.plus);
    if (!x) { K.pose(z$(".rp-haut"), ""); K.pose(z$(".rp-liste"), `<p class="rp-rien">Aucune date à ouvrir.</p>`); K.pose(z$(".rp-abc"), ""); K.pose(z$(".rp-cote"), ""); return; }
    K.pose(z$(".rp-haut"), hautHtml()); K.pose(z$(".rp-liste"), listeHtml()); K.pose(z$(".rp-abc"), abcHtml()); K.pose(z$(".rp-cote"), V.volet === "plus" && O.plus ? O.plus.html() : venteHtml()); K.pose(z$(".rp-bas"), `<button class="fort" data-a="p-volet" data-v="vente">＋ Vendre sur place</button>`);
  }

  /* ---------- les gestes ---------- */
  const fait = (t, fn, dit, cle) => { const g = Resa.fait(t, fn, cle); if (g && dit) K.parle(dit, [["Annuler", "annule"]]); else K.repeint(); return g; };
  function entre(id, force) {
    const r = Resa.une(id); if (!r) return; const tient = Resa.tient(r), c = chiffres(), n = Resa.nomDe(r); V.recu = 0;
    if (tient && r.vu >= r.q) { V.ouvert = V.ouvert === id ? "" : id; return K.repeint(); }
    if (!tient && !force && c.libres !== null && r.q > c.libres) { V.aForcer = id; return K.parle(`${c.libres > 0 ? `Il ne reste que ${Resa.places(c.libres)}` : "Toutes les places sont prises"}${c.dehors ? `, ${c.dehors} attendue${s_(c.dehors)} pas encore là` : ""}.`, [["La faire entrer quand même", "p-force"]]); }
    V.ouvert = id; fait(`${n} : ${r.q > 1 ? "entrées" : "entrée"}`, t => t.pose(id, Object.assign({ vu: r.q }, tient ? {} : { s: "ok" })), `${n} : ${r.q > 1 ? r.q + " entrées" : "entrée"}${reste(r) ? `, ${argent(reste(r))} à encaisser` : ""}`);
    if (V.q) { V.q = ""; const i = z$('[data-champ="p-q"]'); if (i) i.value = ""; K.repeint(); voir(id); }
  }
  const voir = id => { const e = z$(`[data-l="${id}"]`); if (e) e.scrollIntoView({ block: "nearest" }); };
  const ouverte = () => Resa.une(V.ouvert);
  function vend() {
    const p = panier(), x = date(); if (!p.q || !x) return; const rend = V.recu > p.s ? V.recu - p.s : 0, tf = (x.tf || []).length;
    V.panier = {}; V.recu = 0; if (V.volet === "vente") V.volet = "";
    fait(`${Resa.places(p.q)} sur place`, t => t.neuve({ d: x.i, n: "Sur place", src: "porte", q: p.q, pl: tf ? p.l : [], vu: p.q, paye: p.s }), `${Resa.places(p.q)} sur place${p.s ? `, ${argent(p.s)} reçus` : ""}${rend ? `, ${argent(rend)} à rendre` : ""}`);
  }
  const G = {
    "p-filtre": b => { V.f = b.dataset.f; V.q = ""; V.ouvert = sel = ""; const i = z$('[data-champ="p-q"]'); if (i) i.value = ""; K.repeint(); z$(".rp-liste").scrollTop = 0; },
    "p-vide": () => { V.q = ""; const i = z$('[data-champ="p-q"]'); i.value = ""; K.repeint(); i.focus(); },
    "p-entre": b => entre(b.dataset.id), "p-force": () => { const id = V.aForcer; V.aForcer = ""; if (id) entre(id, true); },
    "p-ici": b => { const r = Resa.une(b.dataset.id), x = date(); if (!r || !x) return; V.ouvert = r.id; fait(`${Resa.nomDe(r)} : entrée ici`, t => t.pose(r.id, { d: x.i, vu: r.q, s: "ok" }), `${Resa.nomDe(r)} entre à cette date`); V.q = ""; const i = z$('[data-champ="p-q"]'); if (i) i.value = ""; K.repeint(); voir(r.id); },
    "p-part": b => { const r = ouverte(), n = r && r.vu + +b.dataset.n; if (!r || n < 0) return; if (n > r.q) { const c = chiffres(); fait(`${Resa.nomDe(r)} : ${Resa.places(n)}`, t => t.pose(r.id, Object.assign(Resa.repartit(r, n, date()), { vu: n })), `${Resa.nomDe(r)} : une place de plus${c.libres !== null && c.libres < 1 ? ", au-delà de la jauge" : ""}`, "v" + r.id); } else fait(`${Resa.nomDe(r)} : ${n} entrée${s_(n)}`, t => t.pose(r.id, { vu: n }), "", "v" + r.id); },
    "p-libere": () => { const r = ouverte(); if (r) fait(`${Resa.nomDe(r)} : ${Resa.places(r.vu)}`, t => t.pose(r.id, Resa.repartit(r, r.vu, date())), `${Resa.places(r.q - r.vu)} rendue${s_(r.q - r.vu)}`); },
    "p-tarif": b => { const r = ouverte(), x = date(), y = r && x.tf[+b.dataset.i], n = y && (r.pl.find(t => t[0] === y[0]) || [0, 0])[1] + +b.dataset.n; if (!y || n < 0) return; const tous = r.vu >= r.q; if (Resa.metTarif(r.id, y[0], n)) { const z = Resa.une(r.id); if (tous && z.vu !== z.q || z.vu > z.q) Resa.fait(`${Resa.nomDe(r)} : ${Resa.places(z.q)}`, t => t.pose(r.id, { vu: z.q }), "q" + r.id); } else K.parle("Il faut au moins une place"); K.repeint(); },
    "p-paye": () => { const r = ouverte(); if (!r) return; const m = reste(r), rend = V.recu > m ? V.recu - m : 0; V.recu = 0; fait(`${Resa.nomDe(r)} : payé`, t => t.pose(r.id, { paye: somme(r) }), `${argent(m)} reçus de ${Resa.nomDe(r)}${rend ? `, ${argent(rend)} à rendre` : ""}`); },
    "p-impaye": () => { const r = ouverte(); if (r) fait(`${Resa.nomDe(r)} : pas encore payé`, t => t.pose(r.id, { paye: 0 })); },
    "p-rendu": b => { V.recu = V.recu === +b.dataset.v ? 0 : +b.dataset.v; K.repeint(); }, "p-recu": b => { V.recu = V.recu === +b.dataset.v ? 0 : +b.dataset.v; K.repeint(); },
    "p-plus": b => { V.panier[b.dataset.i] = (V.panier[b.dataset.i] || 0) + 1; V.recu = 0; V.ouvert = ""; K.repeint(); }, "p-moins": b => { V.panier[b.dataset.i] = Math.max(0, (V.panier[b.dataset.i] || 0) - 1); V.recu = 0; K.repeint(); },
    "p-vend": vend, "p-volet": b => { V.volet = V.volet === b.dataset.v ? "" : b.dataset.v; V.recu = 0; if (V.volet === "plus" && O.plus) O.plus.ouvre(); K.repeint(); }, "p-venteNom": () => { V.q = ""; V.volet = "vente"; V.panier = { 0: 1 }; const i = z$('[data-champ="p-q"]'); if (i) i.value = ""; K.repeint(); },
    "p-copie": async () => { K.parle(await ResaCadre.copie(bilanTexte(), K.r) ? "Bilan copié : il se colle dans un mail ou un message" : "La copie n'a pas marché"); },
  };
  function geste(a, b) { if (G[a]) { G[a](b); return true; } return !!(O.plus && O.plus.geste(a, b)); }

  /* au clavier, dans l'appli : écrire cherche, ↩ fait entrer la première personne, ↑ ↓ choisissent, ⌘↩ encaisse */
  function touche(ev, fait_) {
    const e = ev.target, k = ev.key, cmd = ev.metaKey || ev.ctrlKey, cherche = (e.dataset || {}).champ === "p-q", l = () => V.f === "bilan" && !V.q ? [] : liste();
    if (cmd && k === "Enter") return panier().q ? (fait_(vend), true) : false; if (cmd || ev.altKey) return false;
    if (k === "ArrowDown" || k === "ArrowUp") { if (ResaCadre.ecrire(e) && !cherche) return false; fait_(() => { const t = l().map(r => r.id), i = t.indexOf(sel); sel = t[Math.max(0, Math.min(t.length - 1, i < 0 ? 0 : i + (k === "ArrowDown" ? 1 : -1)))] || ""; K.repeint(); voir(sel); }); return true; }
    if (k === "Enter" && (cherche || !ResaCadre.ecrire(e)) && !(e.closest && e.closest("button"))) { fait_(() => { const r = l().find(y => y.id === sel) || (V.q ? l()[0] : null); sel = ""; if (r) entre(r.id); }); return true; }
    if (k === "Escape") { if (V.q || cherche) { fait_(() => { V.q = ""; const i = z$('[data-champ="p-q"]'); i.value = ""; i.blur(); K.foyer(); K.repeint(); }); return true; } if (V.ouvert || V.volet || sel) { fait_(() => { V.ouvert = V.volet = sel = ""; K.repeint(); }); return true; } return false; }
    if (k.length === 1 && /[\p{L}]/u.test(k) && !ResaCadre.ecrire(e)) { const i = z$('[data-champ="p-q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } return true; }      // la lettre s'écrit d'elle-même dans la case
    return false;
  }

  /* ---------- poser ---------- */
  function monte(k, z, o) {
    quitte(); K = k; Z = z; O = o; if (O.plus) O.plus.monte(k, o); sel = V.ouvert = ""; connues = null;
    z.innerHTML = `<div class="rp"><section class="rp-g"><header class="rp-haut"></header><div class="rp-m"><main class="rp-liste"></main><nav class="rp-abc" aria-hidden="true"></nav></div><footer class="rp-bas"></footer></section><aside class="rp-cote"></aside></div>`;
    if (!z.__porte) {
      z.__porte = true;
      z.addEventListener("click", ev => { const b = ev.target.closest("[data-a]"); if (b && /^[pt]-/.test(b.dataset.a) && z.contains(b)) { ev.stopPropagation(); if (!b.disabled) geste(b.dataset.a, b); } });
      z.addEventListener("input", ev => { const c = ev.target.dataset.champ || ""; if (/^t-/.test(c) && O.plus) { ev.stopPropagation(); return O.plus.ecrit(c, ev.target.value); } if (c !== "p-q") return; ev.stopPropagation(); V.q = ev.target.value; sel = ""; V.ouvert = ""; K.repeint(); const l = z$(".rp-liste"); if (l) l.scrollTop = 0; });
      z.addEventListener("change", ev => { const d = ev.target.dataset; if (/^[pt]-/.test(d.champ || "")) ev.stopPropagation(); if (d.p !== "date") return; ev.stopPropagation(); V.ouvert = V.q = sel = ""; V.panier = {}; connues = null; const v = ev.target.value; K.plusTard(() => O.va(v)); });
      const abc = ev => { const n = ev.target.closest(".rp-abc") || (ev.type === "pointermove" && ev.buttons && z$(".rp-abc.tenu")); if (!n) return; ev.preventDefault(); n.classList.add("tenu"); const t = [...n.children], r = n.getBoundingClientRect(), a = t[0].getBoundingClientRect(), i = Math.max(0, Math.min(t.length - 1, Math.floor((ev.clientY - a.top) / Math.max(1, a.height)))), h = z$(`.rp-liste [data-abc="${t[i].dataset.vers}"]`), li = z$(".rp-liste"); t.forEach((y, j) => y.classList.toggle("on", j === i)); if (h && r) li.scrollTop += h.getBoundingClientRect().top - li.getBoundingClientRect().top; }, lache = () => { const n = z$(".rp-abc.tenu"); if (n) { n.classList.remove("tenu"); [...n.children].forEach(y => y.classList.remove("on")); } };
      z.addEventListener("pointerdown", abc); z.addEventListener("pointermove", abc); z.addEventListener("pointerup", lache); z.addEventListener("pointercancel", lache);
    }
    const W = z.ownerDocument.defaultView; if (W.ResizeObserver) { mesure = new W.ResizeObserver(t => { const r = z$(".rp"), w = t[0].contentRect.width; if (r) r.classList.toggle("large", w >= 760); }); mesure.observe(z); }
    peint();
  }
  function quitte() { if (mesure) mesure.disconnect(); mesure = null; if (O.plus) O.plus.quitte(); K = Z = null; }
  Resa.ecoute(quoi => {               // quelqu'un vient de réserver sur le site, ou d'entrer par l'autre porte
    if (!K) return; const l = Resa.deDate(O.jour()), n = new Set(l.map(r => r.id)); if (quoi === "recu" && connues) { const r = l.find(y => !connues.has(y.id) && y.src !== "porte" && y.src !== "appli"); if (r) K.parle(`Nouvelle réservation : ${Resa.nomDe(r)}, ${Resa.places(r.q)}${r.s === "attente" ? ", en attente" : ""}`); } connues = n;
  });
  return { monte, quitte, peint, geste, touche, bilan, bilanTexte, quand, V };
})();
