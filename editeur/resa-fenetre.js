/* Origami Atelier : la fenêtre « Réservations » (bouton ▤ du bord gauche). À gauche, les dates de l'agenda avec leur jauge ; au milieu, les gens de la date
   choisie, et en haut une ligne où l'on écrit une réservation comme on la dirait (« Marie Dupont 3 places marie@exemple.ch 079… ») ; à droite, la fiche de
   la personne, ou, quand personne n'est choisi, les réglages de la date. Aucune question : un geste se fait tout de suite, et le bas de la fenêtre
   propose « Annuler » et « La prévenir ». Ce que sont une réservation et une date : resa-coeur.js ; ce qui vient de l'agenda : resa-liens.js.
   Les cases portent data-k (« p. » la personne, « r. » les réglages), les boutons data-a (GESTES). */
"use strict";
const ResaFenetre = (() => {
  const A = Agd, L = ResaLiens, e_ = ResaCadre.e, s_ = n => n > 1 ? "s" : "", CLE_VUE = "mep-resa-vue";
  const V = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(CLE_VUE) || "{}"); } catch (e) {} return Object.assign({ tri: "nom", portee: "ev" }, o && typeof o === "object" ? o : {}); })();
  const noteVue = () => { try { localStorage.setItem(CLE_VUE, JSON.stringify(V)); } catch (e) {} };
  let R = null, K = null, jour = "", choix = [], ancre = "", q = "", vite = "", passees = false, autres = false, annulees = false, colle = null, fraiches = new Set(), prevenir = null, vu = null, horloge = 0, vue = "gens";      // vue : « gens », les réservations ; « porte », la billetterie du soir (resa-porte.js) ; « site », ce que voient les visiteurs (resa-site.js)
  const r$ = s => R && R.querySelector(s);
  const ic = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = { loupe: ic("M7 2.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM10.300 10.300l3.200 3.200"), mail: ic("M2 3.500h12v9H2zM2 4.500l6 4.500 6-4.500"), tel: ic("M4.500 2l2 3.500-1.500 1.500c.8 1.700 2.300 3.200 4 4l1.500-1.500 3.500 2c-.3 1.700-1.300 2.500-2.500 2.500C6 14 2 10 2 4.500 2 3.300 2.800 2.300 4.500 2z"), note: ic("M3 2.500h10v8l-3 3H3zM10 13.500v-3h3M5.500 5.500h5M5.500 8h3"), coche: ic("M3 8.500l3.500 3.500L13 4.500"), ote: ic("M4 4l8 8M12 4l-8 8"), agenda: ic("M2.500 3.500h11v10h-11zM2.500 6.500h11M5.500 2v3M10.500 2v3") };
  const date = () => Resa.date(jour), suivie = x => !!(x.site || x.cap || x.tf || Resa.deDate(x.i).length);      // une date dont on tient les réservations

  /* ---------- à gauche : les dates et leur jauge ---------- */
  function jaugeHtml(c, x) {
    if (c.cap === null) return c.q ? `<small class="rs-jc">${Resa.places(c.q)}${c.att ? ` · ${c.att} en attente` : ""}</small>` : `<small class="rs-jc">${x.site ? "aucune réservation" : ""}</small>`;
    const p = Math.min(100, Math.round((c.q + c.garde) / Math.max(1, c.cap) * 100)), k = c.libres < 0 ? " trop" : c.plein ? " plein" : p >= 90 ? " presque" : "";
    return `<i class="rs-jg${k}" style="--p:${p}%"></i><small class="rs-jc">${c.q} / ${c.cap}${c.libres < 0 ? ` · ${-c.libres} de trop` : c.plein ? " · complet" : ""}${c.att ? ` · ${c.att} en attente` : ""}</small>`;
  }
  function dateHtml(x) {
    const c = Resa.compte(x.i), d = x.d ? A.deIso(x.d) : null, e = x.e && x.e !== "gratuit" ? A.etatDit(x.e) : "";
    return `<button class="rs-j${x.i === jour && !q ? " on" : ""}${x.e === "annule" || x.e === "reporte" ? " barre" : ""}" data-date="${e_(x.i)}" title="${e_([L.quandLong(x), L.ou(x), e].filter(Boolean).join(" · "))}"><span class="rs-jn"><b>${d ? d.getDate() : "?"}</b><small>${d ? A.JOURS[d.getDay()].slice(0, 3) + "." : ""}</small></span><span class="rs-jt"><b>${e_(x.t)}</b><small>${e_([x.h && A.heure(x.h), x.l || x.v].filter(Boolean).join(" · ") || (x.perdue ? "plus dans l'agenda" : ""))}${e ? ` <em class="rs-e e-${x.e}">${e}</em>` : ""}</small>${jaugeHtml(c, x)}</span>${c.neuves ? `<em class="rs-n" title="${c.neuves} nouvelle${s_(c.neuves)} réservation${s_(c.neuves)}">+${c.neuves}</em>` : ""}</button>`;
  }
  function parMois(l) { let m = ""; return l.map(x => { const k = (x.d || "").slice(0, 7), t = k !== m ? `<h4>${k ? `${A.MOIS[+k.slice(5) - 1]} ${k.slice(0, 4)}` : "Sans date"}</h4>` : ""; m = k; return t + dateHtml(x); }).join(""); }
  function datesHtml() {
    const l = Resa.dates(), av = l.filter(x => !L.passee(x)), su = av.filter(suivie), re = su.length ? av.filter(x => !suivie(x)) : [], va = su.length ? su : av, pa = l.filter(x => L.passee(x) && suivie(x)).reverse();
    return (va.length ? parMois(va) : `<p class="rs-rien">Aucune date à venir dans l'agenda.<br><button class="lien" data-a="ouvreAgenda">Ouvrir l'agenda</button></p>`)
      + (re.length ? `<button class="rs-plus" data-a="autres" aria-expanded="${autres}">${autres ? "▾" : "▸"} ${re.length} autre${s_(re.length)} date${s_(re.length)}</button>${autres ? parMois(re) : ""}` : "")
      + (pa.length ? `<button class="rs-plus" data-a="passees" aria-expanded="${passees}">${passees ? "▾" : "▸"} ${pa.length} date${s_(pa.length)} passée${s_(pa.length)}</button>${passees ? `<div class="rs-vieilles">${parMois(pa)}</div>` : ""}` : "");
  }

  /* ---------- au milieu : la date, la ligne d'ajout, les gens ---------- */
  function hautHtml() {
    const vues = `<div class="segs rs-vues">${[["gens", "Les gens"], ["porte", "Billetterie"], ["site", "Sur le site"]].map(y => `<button data-a="vue" data-v="${y[0]}"${vue === y[0] ? ' class="on"' : ""} aria-pressed="${vue === y[0]}">${y[1]}</button>`).join("")}</div>`, retour = `<button data-a="annule" title="Annuler (⌘Z)"${Resa.peutAnnuler() ? "" : " disabled"}>↶</button><button data-a="refait" title="Rétablir (⇧⌘Z)"${Resa.peutRefaire() ? "" : " disabled"}>↷</button>`;
    if (vue !== "gens") return vues + `<span class="rs-pousse"></span>${retour}`;
    return `${vues}<label class="rs-cherche" title="Chercher quelqu'un dans toutes les dates (⌘F) : un nom, une adresse, un numéro">${IC.loupe}<input type="text" data-champ="q" value="${e_(q)}" placeholder="Chercher quelqu'un" aria-label="Chercher quelqu'un"><button data-a="videQ" title="Effacer la recherche" aria-label="Effacer la recherche">✕</button></label>
      <span class="rs-pousse"></span>${retour}<button data-a="ecrire" title="Écrire aux personnes de cette date, ou à celles qu'on a choisies"${date() ? "" : " disabled"}>Écrire…</button><button data-a="imprime" title="La liste de l'entrée, prête à imprimer (⌘P)"${date() ? "" : " disabled"}>Imprimer</button><button data-a="menu" title="Coller une liste, exporter…" aria-label="Autres commandes">⋯</button>`;
  }
  const chiffre = (n, t, k, d) => `<span class="rs-c${k ? " " + k : ""}"${d ? ` title="${e_(d)}"` : ""}><b>${n}</b> ${t}</span>`;
  function teteHtml() {
    const x = date(); if (!x) return "";
    if (q) return "";
    const c = Resa.compte(x.i), reste = c.du - c.paye, jourJ = x.d && x.d <= A.auj();
    return `<div class="rs-titre"><div><b>${e_(x.t)}</b><small>${e_([L.quandLong(x), L.ou(x)].filter(Boolean).join(" · ") || "plus dans l'agenda")}</small></div>${x.perdue ? "" : `<button class="rs-e e-${x.e || "ouvert"}" data-a="etat" title="L'état de cette date, sur le site aussi">${A.etatDit(x.e)} ▾</button><button data-a="agenda" title="Voir cette date dans l'agenda" aria-label="Voir dans l'agenda">${IC.agenda}</button>`}</div>
      <div class="rs-chiffres">${chiffre(c.q, `réservée${s_(c.q)}`, "", `${c.n} réservation${s_(c.n)}`)}${c.cap === null ? "" : chiffre(c.libres < 0 ? -c.libres : c.libres, c.libres < 0 ? "de trop" : `libre${s_(c.libres)}`, c.libres < 0 ? "trop" : c.plein ? "plein" : "", `Jauge ${c.cap}${c.garde ? `, dont ${c.garde} gardées` : ""}`)}${c.att ? chiffre(c.att, "en attente", "att", `${c.natt} personne${s_(c.natt)} sur la liste d'attente`) : ""}${jourJ || c.vu ? chiffre(c.vu, `arrivée${s_(c.vu)}`, c.vu && c.vu === c.q ? "tous" : "") : ""}${reste > 0 ? chiffre(Resa.argent(reste, x), "à encaisser") : ""}</div>${c.cap === null ? "" : jaugeHtml(c, x).replace(/<small.*$/, "")}${annonceHtml(x, c)}`;
  }
  function annonceHtml(x, c) {        // ce qui demande un geste : des places libres pour la liste d'attente, des gens à prévenir
    const l = c.natt ? Resa.repechables(x.i) : [];
    if (x.e === "annule" || x.e === "reporte") { const n = Resa.deDate(x.i).filter(r => r.s !== "annule" && r.m).length; return n ? `<p class="rs-annonce">Cette date est ${x.e === "annule" ? "annulée" : "reportée"}. <button data-a="previensTous">Prévenir ${n > 1 ? `les ${n} personnes` : "la personne"}</button></p>` : ""; }
    return changeeHtml(x) + attenteHtml(c, l);
  }
  function changeeHtml(x) {           // le jour, l'heure ou le lieu ont changé depuis que des gens ont réservé
    const g = L.changee(x.i); if (!g) return ""; const m = g.l.filter(r => r.m), sans = g.l.filter(r => !r.m), t = sans.slice(0, 3).map(r => [Resa.nomDe(r), r.tel].filter(Boolean).join(" ")).join(", ");
    return `<p class="rs-annonce">${e_(g.dit)}. ${m.length ? `<button data-a="previensChange">Prévenir ${m.length > 1 ? `les ${m.length} personnes` : e_(Resa.nomDe(m[0]))}</button>` : ""}<button data-a="changeDite" title="Ne plus le rappeler">C'est fait</button>${sans.length ? `<small>Sans e-mail : ${e_(sans.length > 3 ? `${t}, et ${sans.length - 3} autre${s_(sans.length - 3)}` : t)}</small>` : ""}</p>`;
  }
  function attenteHtml(c, l) {
    return l.length ? `<p class="rs-annonce">${c.cap === null ? "" : `${Resa.places(c.libres)} libre${s_(c.libres)} : `}${l.slice(0, 2).map(r => `<button data-a="confirme" data-id="${r.id}" title="Passer de la liste d'attente aux réservations">Confirmer ${e_(Resa.nomDe(r))} (${r.q})</button>`).join(" ")}${l.length > 1 ? ` <button data-a="confirmeTous">${l.length > 2 ? `Les ${l.length} qui tiennent` : "Les deux"}</button>` : ""}</p>` : "";
  }

  /* ce que dit la ligne d'ajout, avant qu'on l'ajoute */
  function luVite() { if (!vite.trim() || !date()) return null; const r = Resa.lit(vite, date()); r.d = r.d || jour; return r.n || r.p || r.m || r.tel ? r : Object.assign(r, { vide: true }); }
  const PU = (k, t, d) => `<span class="rs-pu ${k}"${d ? ` title="${e_(d)}"` : ""}>${t}</span>`;
  function luHtml() {
    const r = luVite(); if (!r) return ""; const x = Resa.date(r.d), c = Resa.compte(r.d), trop = c.cap !== null && r.s !== "attente" && r.q > c.libres, m = r.vide ? [] : Resa.memes(r), g = Resa.gens(vite.replace(/\d+\s*(places?|pl|x)\b.*$/i, ""), 4).filter(y => !(r.m && y.m === r.m) && !(y.n === r.n && y.p === r.p && !y.m && !y.tel));
    return (r.vide ? PU("non", "Qui ?", "Un nom, une adresse ou un numéro") : PU("", e_([r.p, r.n].filter(Boolean).join(" ") || "sans nom"), r.dit.devine ? "D'après l'adresse" : "")) + (r.d !== jour ? PU("jour", e_(L.nomDate(x)), "Elle ira à cette date") : "") + PU(r.dit.q ? "" : "doux", r.pl.length > 1 || (r.pl.length && (x.tf || []).length > 1) ? r.pl.map(t => `${t[1]} ${e_(t[0])}`).join(", ") : Resa.places(r.q))
      + (r.m ? PU("", e_(r.m)) : "") + (r.tel ? PU("", e_(r.tel)) : "") + r.o.map(o => PU("", e_(o))).join("") + (r.note ? PU("", `« ${e_(r.note)} »`, "Une note, pour nous") : "") + (r.paye ? PU("ok", "payé") : "") + (r.s === "attente" ? PU("att", "liste d'attente") : trop ? PU("non", c.libres === 1 ? "il n'en reste qu'une" : c.libres > 0 ? `il n'en reste que ${c.libres}` : "complet", "Rien n'empêche de l'ajouter quand même") : "")
      + m.slice(0, 1).map(y => PU("non", `a déjà ${Resa.places(y.q)} ce jour-là`)).join("") + `<small>↩ ajoute${trop ? `, ⌥↩ en liste d'attente` : ""}</small>`
      + (g.length ? `<div class="rs-gens">${g.map((y, i) => `<button data-a="prendGens" data-i="${i}" title="Déjà venue : reprendre ses coordonnées (Tab)">${e_([y.p, y.n].filter(Boolean).join(" ") || y.m || y.tel)}<small>${e_([y.m, y.tel].filter(Boolean).join(" · "))}</small></button>`).join("")}</div>` : "");
  }
  function peintLu() { K.pose(r$(".rs-lu"), luHtml()); const b = r$("[data-a=vite]"), r = luVite(); if (b) b.disabled = !r || !!r.vide; const c = r$("[data-champ=vite]"); if (c && c.value !== vite) c.value = vite; if (c) c.disabled = !date(); }

  /* une personne dans la liste */
  function ligneHtml(r, x, o) {
    o = o || {}; const on = choix.includes(r.id), c = o.c, du = Resa.du(r) - r.paye, jourJ = x && x.d && x.d <= A.auj(), att = r.s === "attente", ann = r.s === "annule", dit = [r.pl.length && (r.pl.length > 1 || (x && (x.tf || []).length > 1)) ? r.pl.map(t => t[1] + " " + t[0]).join(", ") : "", r.o.join(", "), r.note, !r.note && r.msg ? `« ${r.msg} »` : ""].filter(Boolean).join(" · ");
    return `<div class="rs-l${on ? " on" : ""}${fraiches.has(r.id) ? " neuve" : ""}${att ? " att" : ""}${ann ? " ann" : ""}${r.vu >= r.q && r.vu ? " la" : ""}" data-id="${r.id}" role="option" aria-selected="${on}">${att && o.rang ? `<span class="rs-rang" title="Son rang sur la liste d'attente">${o.rang}</span>` : ""}<span class="rs-t"><b>${e_(Resa.nomListe(r))}</b><small>${o.ou ? e_(x ? L.nomDate(x) : "") + (dit ? " · " : "") : ""}${e_(dit)}</small></span>
      <span class="rs-i">${r.msg ? `<i title="${e_(r.msg)}">${IC.note}</i>` : ""}${r.m ? `<button data-a="ecrisUn" title="Écrire à ${e_(r.m)}" aria-label="Écrire">${IC.mail}</button>` : ""}${r.tel ? `<a href="tel:${e_(r.tel.replace(/[^\d+]/g, ""))}" title="${e_(r.tel)}" aria-label="Appeler le ${e_(r.tel)}">${IC.tel}</a>` : ""}</span>
      <span class="rs-du">${ann ? "" : du > 0 ? Resa.argent(du, x) : r.paye ? `<em class="paye">payé</em>` : ""}</span>
      <span class="rs-q">${ann ? `<b>${r.q}</b>` : `<button data-a="moins" title="Une place de moins (−)" aria-label="Une place de moins"${r.q < 2 ? " disabled" : ""}>−</button><b>${r.q}</b><button data-a="plus" title="Une place de plus (+)" aria-label="Une place de plus">+</button>`}</span>
      <span class="rs-g">${att ? `<button class="${c && (c.libres === null || r.q <= c.libres) ? "fort" : ""}" data-a="confirme" title="Passer de la liste d'attente aux réservations">Confirmer</button>` : ann ? `<button data-a="remet">Remettre</button>` : jourJ || r.vu ? `<button class="rs-vu" data-a="arrive" title="${r.vu >= r.q ? "Arrivée : cliquer pour l'enlever" : "Noter son arrivée (Espace)"}" aria-pressed="${r.vu >= r.q}">${r.vu && r.vu < r.q ? r.vu : IC.coche}</button>` : ""}${ann ? `<button class="rs-x" data-a="efface" title="Effacer pour de bon (⌫)" aria-label="Effacer">${IC.ote}</button>` : `<button class="rs-x" data-a="annuleUn" title="Annuler cette réservation (⌫)" aria-label="Annuler la réservation">${IC.ote}</button>`}</span></div>`;
  }
  const range = l => l.sort(V.tri === "nom" ? Resa.alpha : (a, b) => a.t < b.t ? 1 : a.t > b.t ? -1 : 0);
  function corpsHtml() {
    if (colle) return colleHtml();
    if (q.trim()) return trouvesHtml();
    const x = date(); if (!x) return `<p class="rs-rien">Choisis une date à gauche.</p>`;
    const l = Resa.deDate(jour), c = Resa.compte(jour), ok = range(l.filter(Resa.tient)), at = Resa.attente(jour), an = range(l.filter(r => r.s === "annule"));
    if (!l.length) return `<div class="rs-accueil"><p>Personne pour l'instant.</p><p>Écris une réservation dans la ligne du haut, comme tu la dirais : « Marie Dupont 3 places marie@exemple.ch 079 123 45 67 ». Plusieurs à la fois : colle une liste, une personne par ligne.</p></div>`;
    return (ok.length ? `<div class="rs-t2"><span>${c.n} réservation${s_(c.n)}</span><span class="rs-tri">Par <button data-tri="nom"${V.tri === "nom" ? ' class="on"' : ""}>nom</button><button data-tri="arrivee"${V.tri !== "nom" ? ' class="on"' : ""} title="Les dernières reçues d'abord">date reçue</button></span></div>${ok.map(r => ligneHtml(r, x, { c })).join("")}` : "")
      + (at.length ? `<div class="rs-t2"><span>Liste d'attente : ${Resa.places(c.att)}</span></div>${at.map((r, i) => ligneHtml(r, x, { c, rang: i + 1 })).join("")}` : "")
      + (an.length ? `<button class="rs-plus" data-a="annulees" aria-expanded="${annulees}">${annulees ? "▾" : "▸"} ${an.length} annulée${s_(an.length)}</button>${annulees ? an.map(r => ligneHtml(r, x, { c })).join("") : ""}` : "");
  }
  function trouvesHtml() {            // la recherche traverse toutes les dates, celle qui est ouverte d'abord, puis les prochaines
    const l = Resa.trouve(q), m = new Map(); l.forEach(r => { if (!m.has(r.d)) m.set(r.d, []); m.get(r.d).push(r); }); const t = A.auj();
    const ds = [...m.keys()].map(i => Resa.date(i) || { i, t: "", d: "" }).sort((a, b) => (b.i === jour) - (a.i === jour) || (L.finDe(b) >= t) - (L.finDe(a) >= t) || (L.finDe(a) >= t ? (a.d < b.d ? -1 : 1) : a.d < b.d ? 1 : -1));
    return l.length ? `<div class="rs-t2"><span>${l.length} réservation${s_(l.length)} trouvée${s_(l.length)}</span></div>` + ds.map(x => `<div class="rs-t2 rs-t3"><button class="lien" data-a="vaDate" data-date="${e_(x.i)}">${e_(L.nomDate(x))}</button></div>${range(m.get(x.i)).map(r => ligneHtml(r, x, {})).join("")}`).join("") : `<p class="rs-rien">Personne ne correspond à « ${e_(q)} ».</p>`;
  }
  function colleHtml() {              // plusieurs à la fois : une personne par ligne
    const x = date(), l = colle.l, ok = l.filter((r, i) => !r.vide && !colle.sauf.has(i));
    return `<div class="rs-colle"><h3>Plusieurs réservations pour ${e_(L.nomDate(x))}</h3><p>Une personne par ligne, comme elles viennent : nom, places, e-mail, téléphone. Ou un tableau d'Excel, de Numbers ou de Google Sheets, avec ses titres de colonnes. Si un jour est écrit, la réservation va à ce jour-là.</p><textarea data-champ="colle" rows="7" placeholder="Marie Dupont 3 places marie@exemple.ch&#10;Paul Martin 2&#10;famille Roux 2 adultes 3 enfants 079 123 45 67">${e_(colle.t)}</textarea>
      ${l.length ? `<div class="rs-lus">${l.map((r, i) => `<label class="${r.vide || colle.sauf.has(i) ? "non" : ""}"><input type="checkbox" data-champ="colle.${i}"${r.vide ? " disabled" : colle.sauf.has(i) ? "" : " checked"}><b>${e_([r.p, r.n].filter(Boolean).join(" ") || r.m || r.tel || "Pas compris")}</b><span>${r.vide ? e_(r.brut) : e_([r.pl.length > 1 ? r.pl.map(t => t[1] + " " + t[0]).join(", ") : Resa.places(r.q), r.d && r.d !== jour ? L.quand(Resa.date(r.d)) : "", r.m, r.tel, r.note].filter(Boolean).join(" · "))}</span>${r.la ? "<em>déjà là</em>" : r.sansDate ? `<em title="Aucune date de l'agenda ne correspond à « ${e_(r.sansDate)} » : elle ira à celle-ci">${e_(r.sansDate)} ?</em>` : r.s === "attente" ? "<em>en attente</em>" : r.s === "annule" ? "<em>annulée</em>" : ""}</label>`).join("")}</div>` : ""}
      <div class="rs-gestes"><button data-a="colleFerme">Fermer</button><button data-a="colleFichier" title="Un fichier .csv, .tsv ou .txt ; on peut aussi le glisser dans la fenêtre">Choisir un fichier…</button><button class="fort" data-a="colleAjoute"${ok.length ? "" : " disabled"}>${ok.length ? `Ajouter ${ok.length} réservation${s_(ok.length)}, ${Resa.places(ok.reduce((n, r) => n + r.q, 0))}` : "Ajouter"}</button></div></div>`;
  }

  /* ---------- à droite : la personne, plusieurs, ou les réglages de la date ---------- */
  const champ = (k, titre, v, o) => { o = o || {}; const p = (o.p ? ` placeholder="${e_(o.p)}"` : "") + (o.t ? ` title="${e_(o.t)}"` : ""); return `<label class="rs-ch${o.c ? " " + o.c : ""}"><span>${titre}</span>${o.l ? `<textarea data-k="${k}" rows="${o.l}"${p}>${e_(v)}</textarea>` : `<input type="${o.type || "text"}" data-k="${k}" value="${e_(v)}"${p}${o.type ? "" : ' autocomplete="off" spellcheck="false"'}>`}</label>`; };
  const pas = (k, n, t, o) => `<span class="rs-pas"><button data-a="pas" data-v="${k}" data-n="-1" aria-label="${t} : un de moins"${n <= ((o || {}).min || 0) ? " disabled" : ""}>−</button><b>${n}</b><button data-a="pas" data-v="${k}" data-n="1" aria-label="${t} : un de plus"${o && o.max != null && n >= o.max ? " disabled" : ""}>+</button></span>`;
  function ficheHtml() {
    if (choix.length > 1) return plusieursHtml(choix.map(Resa.une).filter(Boolean));
    const r = choix.length ? Resa.une(choix[0]) : null; return r ? personneHtml(r) : q ? `<p class="rs-rien">Un clic sur quelqu'un montre sa fiche.</p>` : reglagesHtml();
  }
  function personneHtml(r) {
    const x = Resa.date(r.d) || {}, tf = x.tf || [], noms = [...new Set(tf.map(t => t[0]).concat(r.pl.map(t => t[0])))], op = [...new Set((x.op || []).concat(r.o))], du = Resa.du(r), autres_ = r.m ? Resa.toutes().filter(y => y.id !== r.id && y.m === r.m) : r.tel ? Resa.toutes().filter(y => y.id !== r.id && Resa.chiffres(y.tel) === Resa.chiffres(r.tel)) : [], rang = Resa.rang(r);
    const etats = [["ok", "Confirmée"], ["attente", "En attente"], ["annule", "Annulée"]], quandRecu = r.t ? `${A.jourCourt(r.t.slice(0, 10))}, ${A.heure(r.t.slice(11, 16)) || r.t.slice(11, 16)}` : "", ds = Resa.dates().filter(y => y.i === r.d || !L.passee(y));
    return `<div class="rs-f-tete"><div><b>${e_(Resa.nomDe(r))}</b><small>${Resa.places(r.q)}${rang ? ` · ${rang === 1 ? "1re" : rang + "e"} sur la liste d'attente` : ""}${quandRecu ? ` · ${e_(quandRecu)}, ${Resa.SOURCES[r.src] || "notée ici"}` : ""}</small></div><button data-a="ferme" title="Fermer la fiche (Échap)" aria-label="Fermer la fiche">✕</button></div>
      <div class="rs-f">${q ? `<p class="rs-sous"><button class="lien" data-a="vaDate" data-date="${e_(r.d)}">${e_(L.nomDate(x))}</button></p>` : ""}<div class="segs rs-etats">${etats.map(y => `<button data-a="etatUn" data-e="${y[0]}" class="${r.s === y[0] || (r.s === "propose" && y[0] === "ok") ? "on" : ""}" aria-pressed="${r.s === y[0]}">${y[1]}</button>`).join("")}</div>
      ${r.msg ? `<blockquote class="rs-msg">${e_(r.msg)}</blockquote>` : ""}
      <div class="rs-2">${champ("p.p", "Prénom", r.p)}${champ("p.n", "Nom", r.n)}</div>${champ("p.m", "E-mail", r.m, { c: r.m && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.m) ? "mal" : "", p: "facultatif" })}${champ("p.tel", "Téléphone", r.tel, { p: "facultatif" })}
      ${noms.length ? `<div class="rs-ch"><span>Places</span>${noms.map((n, i) => { const t = tf.find(y => y[0] === n), m = r.pl.find(y => y[0] === n); return `<div class="rs-tarif"><span>${e_(n)}<small>${t || m ? Resa.argent(+(m ? m[2] : t[1]) || 0, x) || "gratuit" : ""}</small></span>${pas("t." + i, m ? m[1] : 0, n)}</div>`; }).join("")}${r.pl.length ? "" : `<div class="rs-tarif"><span>Sans tarif</span>${pas("q", r.q, "Places", { min: 1 })}</div>`}</div>` : `<div class="rs-tarif"><span>Places</span>${pas("q", r.q, "Places", { min: 1 })}</div>`}
      ${op.length ? `<div class="rs-ch"><span>Options</span>${op.map((o, i) => `<label class="rs-coche"><input type="checkbox" data-k="p.o.${i}" data-o="${e_(o)}"${r.o.includes(o) ? " checked" : ""}> ${e_(o)}</label>`).join("")}</div>` : ""}
      ${champ("p.note", "Note, pour nous", r.note, { l: 2, p: "Arrivent en retard, place au premier rang…" })}
      ${du || r.paye ? `<div class="rs-tarif"><span>Payé<small>sur ${Resa.argent(du, x) || "0"}</small></span><span class="rs-paye"><input type="text" inputmode="decimal" data-k="p.paye" value="${r.paye || ""}" placeholder="0" aria-label="Payé">${r.paye >= du && du ? "" : `<button data-a="paye">Tout payé</button>`}</span></div>` : ""}
      ${r.s === "annule" ? "" : `<div class="rs-tarif"><span>Arrivées</span>${pas("vu", r.vu, "Arrivées", { max: r.q })}</div>`}
      <label class="rs-ch"><span>Changer de date</span><select data-k="p.d">${ds.map(y => `<option value="${e_(y.i)}"${y.i === r.d ? " selected" : ""}>${e_(L.nomDate(y))}</option>`).join("")}</select></label>
      ${autres_.length ? `<div class="rs-ch"><span>Ses autres réservations</span>${autres_.slice(0, 6).map(y => `<button class="rs-lf" data-a="va" data-id="${y.id}"><b>${e_(L.quand(Resa.date(y.d) || {}))}</b> ${e_((Resa.date(y.d) || {}).t || "")} <small>${Resa.places(y.q)}${y.s !== "ok" ? ", " + Resa.ETATS[y.s].toLowerCase() : ""}</small></button>`).join("")}</div>` : ""}
      ${r.ml ? `<details class="rs-pa"><summary>Mails envoyés</summary>${e_(r.ml).split("\n").map(t => `<p>${t}</p>`).join("")}</details>` : ""}
      <div class="rs-gestes">${r.m ? `<button data-a="ecrisUn">Écrire</button><button data-a="confirmation" title="Lui renvoyer le mail de confirmation">Sa confirmation</button>` : ""}<button data-a="efface" title="L'effacer pour de bon, sans trace">Effacer</button></div></div>`;
  }
  function plusieursHtml(l) {
    const p = l.reduce((n, r) => n + r.q, 0), m = l.filter(r => r.m).length, et = l.every(r => r.s === l[0].s) ? l[0].s : "", ds = Resa.dates().filter(y => !L.passee(y));
    return `<div class="rs-f-tete"><div><b>${l.length} personnes</b><small>${Resa.places(p)}${m < l.length ? ` · ${l.length - m} sans e-mail` : ""}</small></div><button data-a="ferme" title="Ne plus rien choisir (Échap)" aria-label="Fermer">✕</button></div>
      <div class="rs-f"><div class="segs rs-etats">${[["ok", "Confirmées"], ["attente", "En attente"], ["annule", "Annulées"]].map(y => `<button data-a="etatUn" data-e="${y[0]}"${et === y[0] ? ' class="on"' : ""}>${y[1]}</button>`).join("")}</div>
      <label class="rs-ch"><span>Les déplacer à une autre date</span><select data-k="p.d"><option value="">…</option>${ds.map(y => `<option value="${e_(y.i)}">${e_(L.nomDate(y))}</option>`).join("")}</select></label>
      <div class="rs-gestes">${m ? `<button data-a="ecrire">Écrire…</button>` : ""}<button data-a="copieTexte">Copier en texte</button><button data-a="arriveTous">Arrivées</button><button data-a="efface">Effacer</button></div></div>`;
  }
  function reglagesHtml() {
    const x = date(); if (!x) return ""; if (x.perdue) return `<div class="rs-f"><p class="rs-sous">Cette date a été supprimée de l'agenda. Ses réservations restent ici : choisis-les pour les déplacer à une autre date, ou les effacer.</p></div>`;
    const y = A.trouveDate(x.i); if (!y) return ""; const r = A.resaDe(y.e, y.x), n = y.e.dates.length, seule = n < 2 ? "ev" : V.portee, c = Resa.compte(x.i), tar = {}, opt = {}, l = Resa.deDate(x.i).filter(Resa.tient), lieu = A.lieuDe(y.x.l || y.e.l) || {}, prop = L.tarifsDe(y.x.prix || y.e.prix), tf = r.tf || [], op = r.op || [];
    l.forEach(p => { p.pl.forEach(t => { tar[t[0]] = (tar[t[0]] || 0) + t[1]; }); p.o.forEach(o => { opt[o] = (opt[o] || 0) + 1; }); });
    const lg = o => Object.keys(o).map(k => `<span>${e_(k)} <b>${o[k]}</b></span>`).join(""), propre_ = n > 1 && y.x.resa && !y.x.resa.m && Object.keys(y.x.resa).length;
    return `<div class="rs-f-tete"><div><b>Réglages</b><small>${n > 1 ? `« ${e_(x.t)} » a ${n} dates` : e_(L.quand(x))}</small></div></div><div class="rs-f">${Object.keys(tar).length || Object.keys(opt).length ? `<div class="rs-bilan">${lg(tar)}${lg(opt)}</div>` : ""}
      ${n > 1 ? `<div class="segs"><button data-portee="ev"${seule === "ev" ? ' class="on"' : ""}>Pour ses ${n} dates</button><button data-portee="date"${seule === "date" ? ' class="on"' : ""}>Cette date seulement</button></div>${propre_ ? `<p class="rs-sous">Cette date a ses propres réglages. <button class="lien" data-a="commeAutres">Comme les autres</button></p>` : ""}` : ""}
      <div class="rs-2">${champ("r.cap", "Jauge", r.cap != null ? r.cap : "", { p: lieu.cap ? `${lieu.cap}, celle du lieu` : "sans limite", t: "Combien de places en tout" })}${champ("r.g", "Places gardées", r.g || "", { p: "0", t: "Pour la compagnie, la presse, la technique : elles ne se réservent pas" })}</div>
      <div class="rs-ch"><span>Tarifs</span>${tf.map((t, i) => `<div class="rs-rang2"><input type="text" data-k="r.tf.${i}.0" value="${e_(t[0])}" placeholder="Plein tarif" aria-label="Nom du tarif"><input type="text" inputmode="decimal" data-k="r.tf.${i}.1" value="${t[1] || t[1] === 0 ? t[1] : ""}" placeholder="0" aria-label="Prix"><small>${e_(x.ch || "CHF")}</small><button data-a="tarifOte" data-i="${i}" title="Enlever ce tarif" aria-label="Enlever ce tarif">✕</button></div>`).join("")}<div class="rs-gestes un"><button data-a="tarifPlus">＋ Tarif</button>${!tf.length && prop.length ? `<button data-a="tarifsFiche" title="D'après le prix écrit dans l'agenda : ${e_(y.x.prix || y.e.prix)}">${e_(prop.map(t => `${t[0]} ${t[1]}`).join(", "))}</button>` : ""}</div></div>
      <div class="rs-ch"><span>Options à cocher</span>${op.map((o, i) => `<div class="rs-rang2"><input type="text" data-k="r.op.${i}" value="${e_(o)}" placeholder="Repas végétarien" aria-label="Option"><button data-a="optionOte" data-i="${i}" title="Enlever cette option" aria-label="Enlever cette option">✕</button></div>`).join("")}<div class="rs-gestes un"><button data-a="optionPlus">＋ Option</button></div></div>
      ${typeof resaReglagesSite === "function" ? resaReglagesSite(x, r, y) : ""}</div>`;
  }

  function piedHtml() {
    const l = Resa.dates().filter(x => !L.passee(x)), p = l.reduce((n, x) => n + Resa.compte(x.i).q, 0), e = Resa.etat();
    return (K.motHtml() || (vue === "site" ? `<span>Ces réglages vont sur le site quand on l'enregistre (⌘S) et qu'on le publie</span>` : vue === "porte" ? `<span>Toucher une personne la fait entrer. Au clavier : un nom, puis ↩</span>` : "") || `<span>${p ? `${Resa.places(p)} réservée${s_(p)} pour les dates à venir` : "Aucune réservation pour les dates à venir"}</span>`) + `<span class="rs-pousse"></span>${typeof resaLienHtml === "function" ? resaLienHtml(e) : `<span class="rs-doux" title="Les noms et les adresses ne vont jamais sur le site ni dans son dépôt">Gardées dans cet ordinateur</span>`}`;
  }

  /* ---------- peindre ---------- */
  function peint(quoi) {
    if (!R) return; if (!date()) { const l = premiere(); jour = l ? l.i : ""; } const x = date(); choix = choix.filter(i => Resa.une(i));
    if (jour && !q) { const n = Resa.deDate(jour).filter(Resa.neuve); if (n.length) { n.forEach(r => fraiches.add(r.id)); Resa.vus(jour); } }
    const P = K.pose; ["site", "porte"].forEach(v => r$(".rs-tout").classList.toggle(v, vue === v)); P(r$(".rs-haut"), hautHtml()); if (vue !== "gens") { (vue === "site" ? ResaSite : ResaPorte).peint(); P(r$(".rs-pied"), piedHtml()); vu = A.lis(); return; } P(r$(".rs-dates"), datesHtml()); P(r$(".rs-tete"), teteHtml()); P(r$(".rs-corps"), corpsHtml());
    if (quoi !== "frappe") { const z = r$(".rs-fiche"), k = choix.length > 1 ? "p" : choix[0] || "r" + jour; if (z.__k !== k) { z.__k = k; z.scrollTop = 0; } P(z, ficheHtml()); }
    peintLu(); P(r$(".rs-pied"), piedHtml()); const t = r$(".rs-tout"); t.classList.toggle("avec", choix.length > 0); t.classList.toggle("cherche", !!q || !!colle); t.classList.toggle("sans", !x); vu = A.lis();
  }
  const repeint = q_ => { if (K) K.repeint(q_); };
  function premiere() { const l = Resa.dates(), av = l.filter(x => !L.passee(x)); return av.find(x => suivie(x)) || av[0] || l[l.length - 1] || null; }

  /* ---------- les gestes ---------- */
  const sur = b => { const l = b && b.closest("[data-id]"); return l ? (choix.includes(l.dataset.id) && choix.length > 1 ? choix.slice() : [l.dataset.id]) : choix.slice(); };
  const gensDe = ids => ids.map(Resa.une).filter(Boolean), qui = l => l.length > 1 ? `${l.length} personnes` : l.length ? Resa.nomDe(l[0]) : "";
  function dis(t, l, quoi) {          // ce qui vient d'être fait ; quoi : le mail qui irait avec
    const g = [["Annuler", "annule"]], m = (l || []).map(Resa.une).filter(r => r && r.m); prevenir = quoi && m.length ? { ids: m.map(r => r.id), quoi } : null;
    if (prevenir) g.push([m.length > 1 ? `Prévenir les ${m.length} par mail` : "Prévenir par mail", "previens"]); K.parle(t, g); repeint();
  }
  function choisit(ids, o) { choix = ids; if (ids.length) ancre = ids[ids.length - 1]; repeint(); if (ids.length && !(o || {}).sansVoir) { const e = r$(`.rs-corps [data-id="${ids[ids.length - 1]}"]`); if (e) e.scrollIntoView({ block: "nearest" }); } }
  function vaDate(id) { if (id !== jour) fraiches.clear(); jour = id; q = ""; choix = []; colle = null; const z = r$(".rs-corps"); if (z) z.scrollTop = 0; const x = date(); if (x && L.passee(x)) passees = true; else if (x && !suivie(x)) autres = true; repeint(); }
  function change(t, ids, fn, cle, retour) { return Resa.fait(t, y => ids.forEach(i => fn(y, Resa.une(i), i)), cle, retour); }
  function recule(fn) {               // annuler, rétablir : la fenêtre montre la date dont il s'agit
    L.reprise(); const t = fn(); if (!t) return; const d = vue === "site" ? "" : L.reprise(); if (!K) return; if (d && d !== jour && !q && Resa.date(d)) vaDate(d); else if (choix.length) choix = choix.filter(Resa.une); K.parle(t); repeint();
  }
  function vaVue(v) { if (v === vue) return; vue = v; if (v === "porte") vaCeSoir(); repeint(); K.foyer(); }
  const datesPorte = () => { const l = Resa.dates().filter(x => x.d && (x.i === jour || suivie(x))).sort((a, b) => (a.d + (a.h || "")) < (b.d + (b.h || "")) ? -1 : 1), n = l.filter(L.passee).length; return n > 12 ? l.filter((x, i) => i >= n - 12 || x.i === jour) : l; };
  function vaCeSoir() { const x = date(); if (x && x.d === A.auj()) return; const l = datesPorte().filter(y => y.d === A.auj()); if (l.length) vaDate(l[0].i); }      // la billetterie s'ouvre sur la date du jour
  function metEtats(ids, e) {
    const l = gensDe(ids).filter(r => r.s !== e); if (!l.length) return; const avant = l[0].s, c = Resa.compte(l[0].d);
    const plus = l.length > 1; change({ ok: "Confirmation ", attente: "Mise en attente ", annule: plus ? "Annulation " : "Annulation de la réservation " }[e] + Resa.deQui(l), l.map(r => r.id), (y, r, i) => y.pose(i, { s: e }), "", e === "annule" ? (plus ? `Les réservations ${Resa.deQui(l)} sont de retour` : `La réservation ${Resa.deQui(l)} est de retour`) : ""); const a = Resa.compte(l[0].d), trop = e === "ok" && a.libres !== null && a.libres < 0;
    dis(`${qui(l)} : ${{ ok: l.length > 1 ? "confirmées" : "confirmée", attente: "sur la liste d'attente", annule: l.length > 1 ? "annulées" : "annulée" }[e]}${trop ? `, ${-a.libres} place${s_(-a.libres)} de trop` : ""}`, l.map(r => r.id), e === "annule" ? "annulation" : e === "ok" ? (avant === "attente" || avant === "propose" ? "liberee" : "confirmation") : "attente");
    if (e === "annule" && !annulees && choix.length === 1 && l.length === 1 && !q) { choix = []; repeint(); } void c;
  }
  function places(r, n) { const q0 = r.q; if (n < 1 || n > 999 || n === q0) return; Resa.metPlaces(r.id, n); const c = Resa.compte(r.d); dis(`${Resa.nomDe(r)} : ${Resa.places(n)}${c.libres !== null && c.libres < 0 && Resa.tient(r) ? `, ${-c.libres} de trop` : ""}`, [r.id], "change"); }
  function deplace(ids, d) {
    const l = gensDe(ids).filter(r => r.d !== d), x = Resa.date(d); if (!l.length || !x) return; change(`Changement de date ${Resa.deQui(l)}`, l.map(r => r.id), (y, r, i) => y.pose(i, { d })); const c = Resa.compte(d);
    if (!q) choix = choix.filter(i => Resa.une(i).d === jour); dis(`${qui(l)} : ${L.quand(x) || x.t}${c.libres !== null && c.libres < 0 ? `, où il y a ${-c.libres} place${s_(-c.libres)} de trop` : ""}`, l.map(r => r.id), "change");
  }
  function ajoute(att) {
    const r = luVite(); if (!r || r.vide) return; const s = r.s || (att ? "attente" : "ok"), ailleurs = r.d !== jour, k = { d: r.d, n: r.n, p: r.p, q: r.q, pl: r.pl, m: r.m, tel: r.tel, note: r.note, o: r.o, s, src: "appli" }; let id = ""; if (r.paye) k.paye = Resa.du(k) || 0;
    Resa.fait(`Réservation ${Resa.deQui(k)}`, y => { id = y.neuve(k); }); vite = ""; peintLu(); if (ailleurs) vaDate(r.d); choix = [id]; const c = Resa.compte(jour);
    dis(`${Resa.nomDe(Resa.une(id))} : ${Resa.places(r.q)}${ailleurs ? ", " + L.quand(date()) : ""}${s === "attente" ? " en attente" : c.libres !== null && c.libres < 0 ? `, ${-c.libres} de trop` : ""}`, [id], s === "attente" ? "attente" : "confirmation");
    const e = r$(`.rs-corps [data-id="${id}"]`); if (e) e.scrollIntoView({ block: "nearest" }); const i = r$("[data-champ=vite]"); if (i) i.focus();
  }
  function previens(ids, quoi) {      // par le script du site quand il est relié, sinon dans la messagerie de la personne
    const l = gensDe(ids).filter(r => r.m); if (!l.length) return K.parle("Aucune adresse e-mail");
    if (Resa.relie()) { Resa.fait(`Mail à ${qui(l)}`, y => l.forEach(r => y.mail(r.id, quoi))); K.parle(l.length > 1 ? `${l.length} mails partent dans un instant` : "Le mail part dans un instant", [["Ne pas l'envoyer", "sansMail"]], 8000); return repeint(); }
    L.ecrisA(l, quoi); K.parle(l.length > 1 ? "Ta messagerie s'ouvre, les adresses en copie cachée" : "Ta messagerie s'ouvre avec le mail déjà écrit");
  }
  async function litFichier(f) {      // un .csv, parfois écrit par un vieil Excel : si l'UTF-8 ne passe pas, c'est du Windows
    if (!f || !date()) return; if (/\.(xlsx?|numbers|ods|pdf)$/i.test(f.name)) return K.parle("Ce fichier ne se lit pas directement : y copier les cases, puis les coller ici", [], 9000);
    const b = await f.arrayBuffer(); let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { t = new TextDecoder("windows-1252").decode(b); }
    colle = { t: "", l: [], sauf: new Set() }; litColle(t); repeint();
  }
  function litColle(t) {              // une ligne, une personne, ou un tableau
    colle.t = t; colle.l = Resa.litListe(t, date()); colle.l.forEach(r => { if (!r.vide) r.la = Resa.memes(Object.assign({ d: jour }, r)).length > 0; });
    colle.sauf = new Set(colle.l.map((r, i) => r.la ? i : -1).filter(i => i >= 0));
  }
  const texteListe = l => l.map(r => `${Resa.nomDe(r)}, ${r.pl.length > 1 ? r.pl.map(t => t[1] + " " + t[0]).join(", ") : Resa.places(r.q)}${r.tel ? ", " + r.tel : ""}${r.m ? ", " + r.m : ""}${r.s === "attente" ? " (en attente)" : ""}`).join("\n");
  const nomFichier = x => "reservations-" + (Resa.mots(x ? [x.d, x.t].join(" ") : "toutes").replace(/ /g, "-") || "liste");
  const pour = () => { const l = choix.length > 1 ? gensDe(choix) : Resa.deDate(jour).filter(r => r.s !== "annule"); return l.filter(r => r.m); };
  const surRegle = (t, fn, cle) => { const y = A.trouveDate(jour), ev = !y || y.e.dates.length < 2 || V.portee === "ev"; L.regle(t, jour, ev ? "ev" : "date", (r, x, e) => { const k = fn(r, x, e); if (ev && k && x.resa) { x.resa = Object.assign({}, x.resa); delete x.resa[k]; } }, cle); };
  const courants = k => { const y = A.trouveDate(jour); return copie((y && A.resaDe(y.e, y.x)[k]) || []); };
  const vieilles = () => Resa.toutes().filter(r => { const x = Resa.date(r.d); return x && x.d && L.passee(x); });
  const GESTES = {
    vue: b => vaVue(b.dataset.v), vueSite: () => vaVue("site"),
    annule: () => recule(Resa.annule), refait: () => recule(Resa.refait),      // la dernière chose faite sur le site, ici ou ailleurs (fil.js)
    videQ: () => { q = ""; repeint(); const c = r$("[data-champ=q]"); if (c) c.focus(); }, passees: () => { passees = !passees; repeint(); }, autres: () => { autres = !autres; repeint(); }, annulees: () => { annulees = !annulees; repeint(); },
    vaDate: b => vaDate(b.dataset.date), va: b => { const r = Resa.une(b.dataset.id); if (r) { vaDate(r.d); if (r.s === "annule") annulees = true; choisit([r.id]); } }, ferme: () => { choix = []; repeint(); K.foyer(); },
    vite: (b, ev) => ajoute(ev && ev.altKey), prendGens: b => { const g = Resa.gens(vite.replace(/\d+\s*(places?|pl|x)\b.*$/i, ""), 4)[+b.dataset.i]; prendGens(g); },
    moins: b => { const r = Resa.une(sur(b)[0]); if (r) places(r, r.q - 1); }, plus: b => { const r = Resa.une(b.closest("[data-id]").dataset.id); if (r) places(r, r.q + 1); },
    pas: b => { const r = Resa.une(choix[0]), n = +b.dataset.n, v = b.dataset.v; if (!r) return; if (v === "q") places(r, r.q + n); else if (v === "vu") { change(`Arrivées ${Resa.deQui(r)}`, [r.id], (y, z, i) => y.pose(i, { vu: Math.max(0, Math.min(z.q, z.vu + n)) }), "vu" + r.id); repeint(); }
      else { const x = Resa.date(r.d) || {}, nom = [...new Set((x.tf || []).map(t => t[0]).concat(r.pl.map(t => t[0])))][+v.slice(2)], m = r.pl.find(t => t[0] === nom), av = r.q; if (!Resa.metTarif(r.id, nom, (m ? m[1] : 0) + n)) return K.parle("Il reste au moins une place. Pour l'enlever : « Annulée »."); const z = Resa.une(r.id); dis(`${Resa.nomDe(r)} : ${z.pl.map(t => t[1] + " " + t[0]).join(", ")}`, [r.id], z.q !== av ? "change" : ""); } },
    etatUn: b => metEtats(choix.slice(), b.dataset.e), annuleUn: b => metEtats(sur(b), "annule"), remet: b => metEtats(sur(b), "ok"), confirme: b => metEtats([b.dataset.id || b.closest("[data-id]").dataset.id], "ok"), confirmeTous: () => metEtats(Resa.repechables(jour).map(r => r.id), "ok"),
    efface: b => { const ids = sur(b), l = gensDe(ids); if (!l.length) return; Resa.fait(`Suppression de ${l.length > 1 ? `${l.length} réservations` : "la réservation " + Resa.deQui(l)}`, y => ids.forEach(i => y.ote(i)), "", l.length > 1 ? `${l.length} réservations sont de retour` : `La réservation ${Resa.deQui(l)} est de retour`); choix = []; dis(`${qui(l)} : effacée${s_(l.length)}`); K.foyer(); },
    arrive: b => { const r = Resa.une(b.closest("[data-id]").dataset.id); arrive([r.id]); }, arriveTous: () => arrive(choix.slice()),
    paye: () => { const r = Resa.une(choix[0]); change(`Paiement ${Resa.deQui(r)}`, [r.id], (y, z, i) => y.pose(i, { paye: Resa.du(z) })); dis(`${Resa.nomDe(r)} : ${Resa.argent(Resa.du(r), Resa.date(r.d))} payés`); },
    ecrisUn: b => { const r = Resa.une(sur(b)[0]); if (r) { L.ecrisA([r], ""); } }, confirmation: () => previens(choix.slice(), Resa.une(choix[0]).s === "attente" ? "attente" : Resa.une(choix[0]).s === "annule" ? "annulation" : "confirmation"),
    previens: () => { const p = prevenir; if (p) previens(p.ids, p.quoi); prevenir = null; }, previensChange: () => { const g = L.changee(jour); if (!g) return; previens(g.l.filter(r => r.m).map(r => r.id), "change"); L.changeDite(jour); repeint(); }, changeDite: () => { L.changeDite(jour); repeint(); }, previensTous: () => previens(Resa.deDate(jour).filter(r => r.s !== "annule" && r.m).map(r => r.id), "annule"), sansMail: () => { Resa.lacheMails(); K.parle("Le mail ne partira pas"); repeint(); },
    ecrire: b => {
      const l = pour(), n = new Set(l.map(r => r.m)).size; if (!n) return K.parle(choix.length > 1 ? "Aucune de ces personnes n'a laissé d'e-mail" : "Personne n'a laissé d'e-mail pour cette date");
      K.ouvrePop({ t: "menu", droite: true, l: [{ titre: `${n} adresse${s_(n)}` }].concat(typeof mailsOuvre === "function" ? [{ t: "Avec Mails…", s: "un modèle, leur prénom, leur date et leurs places déjà remplis", f: () => parMails(l) }] : [], [{ t: "Dans ma messagerie", s: n > 1 ? "toutes en copie cachée" : "", f: () => { L.ecrisA(l, ""); } }, { t: `Copier ${n > 1 ? "les adresses" : "l'adresse"}`, f: async () => { await ResaCadre.copie([...new Set(l.map(r => r.m))].join(", "), R); K.parle(`${n} adresse${s_(n)} copiée${s_(n)}`); } }]) }, b);
    },
    imprime: async () => { const ids = q || !jour ? [] : [jour]; if (!ids.length) return K.parle("Choisir d'abord une date"); try { if (!await L.imprime(ids)) K.parle("Le navigateur a bloqué la fenêtre à imprimer"); } catch (e) { K.parle("La liste ne s'ouvre pas : " + (e && e.message || e)); } },
    copieTexte: async () => { const l = choix.length > 1 ? gensDe(choix) : Resa.deDate(jour).filter(r => r.s !== "annule"); if (!l.length) return K.parle("Personne à copier"); await ResaCadre.copie(texteListe(l), R); K.parle(`${l.length} réservation${s_(l.length)} copiée${s_(l.length)}, à coller où tu veux`); },
    csv: () => { const l = Resa.deDate(jour).sort(Resa.alpha); ResaCadre.telecharge(Resa.csv(l), nomFichier(date()) + ".csv", "text/csv"); K.parle(`${l.length} réservation${s_(l.length)} dans le tableau`); },
    csvTout: () => { const l = Resa.toutes(); ResaCadre.telecharge(Resa.csv(l), nomFichier() + ".csv", "text/csv"); K.parle(`${l.length} réservation${s_(l.length)} dans le tableau`); },
    colle: () => { if (!date()) return K.parle("Choisir d'abord une date"); colle = { t: "", l: [], sauf: new Set() }; repeint(); const c = r$("[data-champ=colle]"); if (c) c.focus(); }, colleFerme: () => { colle = null; repeint(); K.foyer(); }, colleFichier: () => { const i = K.D().createElement("input"); i.type = "file"; i.accept = ".csv,.tsv,.txt,text/csv,text/plain"; i.onchange = () => litFichier(i.files[0]); i.click(); },
    colleAjoute: () => { const l = colle.l.filter((r, i) => !r.vide && !colle.sauf.has(i)), ids = []; Resa.fait(`Ajout de ${l.length} réservation${s_(l.length)}`, y => l.forEach(r => ids.push(y.neuve({ d: r.d || jour, n: r.n, p: r.p, q: r.q, pl: r.pl, m: r.m, tel: r.tel, note: r.note, o: r.o, s: r.s || "ok", src: "appli", paye: r.paye || 0 })))); colle = null; const c = Resa.compte(jour); dis(`${ids.length} réservation${s_(ids.length)} ajoutée${s_(ids.length)}${c.libres !== null && c.libres < 0 ? `, ${-c.libres} place${s_(-c.libres)} de trop` : ""}`); K.foyer(); },
    menu: b => { const n = Resa.deDate(jour).length, t = Resa.toutes().length; K.ouvrePop({ t: "menu", droite: true, l: [{ t: "Coller une liste de réservations…", s: "une personne par ligne, ou un tableau", a: "colle", non: !date() }, "-", { t: "Copier cette liste en texte", s: "pour un message", a: "copieTexte", non: !n }, { t: "Tableau de cette date (.csv)", s: "pour Excel, Numbers, Google Sheets", a: "csv", non: !n }, { t: "Tableau de toutes les dates (.csv)", a: "csvTout", non: !t }, "-", { t: "Oublier les noms des dates passées", s: "les chiffres restent ; noms, adresses et numéros s'effacent", a: "oublie", non: !vieilles().some(Resa.connue) }].concat(typeof resaMenu === "function" ? ["-"].concat(resaMenu()) : []) }, b); },
    oublie: () => { const n = Resa.oublie(vieilles()); if (n) dis(`${n} réservation${s_(n)} passée${s_(n)} : les noms sont effacés, les chiffres restent`); },
    etat: b => K.ouvrePop({ t: "etat", droite: true }, b), etatPop: b => { K.fermePop(); L.metEtat(jour, b.dataset.e); dis(`${A.etatDit(b.dataset.e)} : le site suivra après « Enregistrer »`); },
    agenda: () => ouvreAgenda(jour), ouvreAgenda: () => ouvreAgenda(),
    tarifPlus: () => { const l = courants("tf"); l.push(["", ""]); surRegle("Tarifs", r => { r.tf = l; return "tf"; }); repeint(); const c = r$(`[data-k="r.tf.${l.length - 1}.0"]`); if (c) c.focus(); }, tarifOte: b => { const l = courants("tf"); l.splice(+b.dataset.i, 1); surRegle("Tarifs", r => { r.tf = l.length ? l : ""; return "tf"; }); dis("Tarif enlevé"); },
    tarifsFiche: () => { const y = A.trouveDate(jour), l = L.tarifsDe(y.x.prix || y.e.prix); surRegle("Tarifs", r => { r.tf = l; return "tf"; }); dis(`${l.length} tarif${s_(l.length)} repris de la fiche`); },
    optionPlus: () => { const l = courants("op"); l.push(""); surRegle("Options", r => { r.op = l; return "op"; }); repeint(); const c = r$(`[data-k="r.op.${l.length - 1}"]`); if (c) c.focus(); }, optionOte: b => { const l = courants("op"); l.splice(+b.dataset.i, 1); surRegle("Options", r => { r.op = l.length ? l : ""; return "op"; }); dis("Option enlevée"); },
    commeAutres: () => { L.regle("Comme les autres dates", jour, "date", (r, x) => { x.resa = null; }); dis("Cette date suit les autres"); },
  };
  function arrive(ids) { const l = gensDe(ids).filter(r => r.s !== "annule"); if (!l.length) return; const la = l.every(r => r.vu >= r.q); change(`Arrivée${s_(l.length)} ${Resa.deQui(l)}`, l.map(r => r.id), (y, r, i) => y.pose(i, { vu: la ? 0 : r.q })); K.parle(`${qui(l)} : ${la ? "pas encore là" : l.length > 1 ? "arrivées" : "arrivée"}`, [["Annuler", "annule"]]); repeint(); }
  function prendGens(g) { if (!g) return; const r = luVite() || {}; vite = [[g.p, g.n].filter(Boolean).join(" "), g.m, g.tel].filter(Boolean).join(" ") + " " + (r.dit && r.dit.q ? r.q + (r.q > 1 ? " places" : " place") : ""); peintLu(); const c = r$("[data-champ=vite]"); if (c) { c.focus(); c.setSelectionRange(vite.length, vite.length); } }
  function parMails(l) {              // le module « Mails » : ses modèles, rempli pour chacun ; l'envoi passe par le script des réservations quand il est relié
    mailsOuvre({ ecrire: { a: l.map(r => ({ email: r.m, prenom: r.p, nom: r.n, valeurs: L.valeurs(r) })), modele: "", valeurs: {} } });
  }

  /* ---------- écrire dans une case ---------- */
  const nombre = v => { const n = +String(v).replace(/[^\d.,]/g, "").replace(",", "."); return isFinite(n) ? n : 0; };
  function ecrit(k, v, fini, e) {
    const [o, c, i, j] = k.split("."); if (o === "s") return ResaSite.ecrit(k, v, fini, e);
    if (o === "p") {
      if (c === "d") return v && deplace(choix.slice(), v); const r = Resa.une(choix[0]); if (!r) return;
      if (c === "paye") { change(`Paiement ${Resa.deQui(r)}`, [r.id], (y, z, n) => y.pose(n, { paye: nombre(v) }), "paye" + r.id); return repeint(fini ? "" : "frappe"); }
      if (c === "o") { const nom = e.dataset.o; change(`Options ${Resa.deQui(r)}`, [r.id], (y, z, n) => y.pose(n, { o: v ? z.o.concat(nom) : z.o.filter(t => t !== nom) })); return repeint(); }
      change(`${{ n: "Nom", p: "Prénom", m: "Adresse", tel: "Téléphone", note: "Note" }[c]} ${Resa.deQui(r)}`, [r.id], (y, z, n) => y.pose(n, { [c]: c === "m" ? v.trim().toLowerCase() : c === "note" ? v : v.replace(/\s+/g, " ") }), c + r.id); return repeint(fini ? "" : "frappe");
    }
    if (o === "r") {
      if (c === "tf") { const l = courants("tf"); if (!l[i]) return; l[i][+j] = +j ? (v.trim() ? nombre(v) : "") : v; surRegle("Tarifs", r => { r.tf = l; return "tf"; }, k + jour); return repeint(fini ? "" : "frappe"); }
      if (c === "op") { const l = courants("op"); l[i] = v; surRegle("Options", r => { r.op = l; return "op"; }, k + jour); return repeint(fini ? "" : "frappe"); }
      if (c === "cap" || c === "g") { if (!fini) return; const n = v.trim() ? Math.round(nombre(v)) : ""; surRegle(c === "cap" ? "Jauge" : "Places gardées", r => { r[c] = n; return c; }, k + jour); return repeint(); }
      if (ResaSite.ecritDate(k, v, fini, surRegle) !== false) return repeint(fini ? "" : "frappe");
    }
  }
  const DIRECTS = /^(p\.(n|p|m|tel|note|paye)|r\.(tf|op)\.|r\.(pay|inf|u)$|r\.qs\.\d+\.[lo]$|s\.)/;
  function champLibre(k, v, fini) {
    if (k === "q") { q = v; choix = []; colle = null; repeint("frappe"); K.pose(r$(".rs-fiche"), ficheHtml()); }
    else if (k === "vite") { vite = v; peintLu(); }
    else if (k === "colle") { clearTimeout(champLibre.t); champLibre.t = setTimeout(() => { if (colle) { litColle(v); K.pose(r$(".rs-corps"), corpsHtml()); } }, fini ? 0 : 250); }
    else if (/^colle\./.test(k)) { const i = +k.slice(6); if (v) colle.sauf.delete(i); else colle.sauf.add(i); K.pose(r$(".rs-corps"), corpsHtml()); }
  }

  /* ---------- souris, clavier ---------- */
  function clicLigne(id, ev) {
    if (ev.metaKey || ev.ctrlKey) return choisit(choix.includes(id) ? choix.filter(x => x !== id) : choix.concat(id), { sansVoir: true });
    if (ev.shiftKey && ancre) { const l = lignes(), a = l.indexOf(ancre), b = l.indexOf(id); if (a >= 0 && b >= 0) { const g = ancre; choisit(l.slice(Math.min(a, b), Math.max(a, b) + 1), { sansVoir: true }); ancre = g; return; } }
    choisit(choix.length === 1 && choix[0] === id ? [] : [id], { sansVoir: true });
  }
  const lignes = () => [...R.querySelectorAll(".rs-corps .rs-l")].map(x => x.dataset.id);
  function traine(ev, l) {            // des gens se glissent sur une autre date
    const id = l.dataset.id, x0 = ev.clientX, y0 = ev.clientY, D = K.D(), ids = choix.includes(id) ? choix.slice() : [id]; let f = null, but = "";
    const bouge = e => {
      if (!f) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return; f = D.createElement("div"); f.className = "rs-fantome"; f.textContent = qui(gensDe(ids)); r$(".rs-tout").appendChild(f); R.classList.add("traine"); }
      const b = r$(".rs-tout").getBoundingClientRect(), s = D.elementFromPoint(e.clientX, e.clientY), c = s && s.closest(".rs-j"); f.style.left = e.clientX - b.left + 10 + "px"; f.style.top = e.clientY - b.top + 10 + "px"; but = c && c.dataset.date !== Resa.une(id).d ? c.dataset.date : "";
      R.querySelectorAll(".rs-j.vise").forEach(z => { if (z !== c) z.classList.remove("vise"); }); if (but) c.classList.add("vise");
    }, fin = e => {
      D.removeEventListener("pointermove", bouge, true); D.removeEventListener("pointerup", fin, true); D.removeEventListener("pointercancel", fin, true); R.classList.remove("traine"); R.querySelectorAll(".rs-j.vise").forEach(z => z.classList.remove("vise"));
      if (!f) return; f.remove(); K.appui(false); traine.fini = Date.now(); if (but && e.type === "pointerup") deplace(ids, but); else repeint();
    };
    D.addEventListener("pointermove", bouge, true); D.addEventListener("pointerup", fin, true); D.addEventListener("pointercancel", fin, true);
  }
  function popHtml(p) { return p.t === "etat" ? `<div class="rs-etats2">${A.ETATS.map(y => `<button data-a="etatPop" data-e="${y[0]}" class="rs-e e-${y[0] || "ouvert"}${((date() || {}).e || "") === y[0] ? " on" : ""}">${y[1]}</button>`).join("")}</div>` : ""; }
  function prete(r) {
    r.classList.add("rs");
    r.innerHTML = `<div class="rs-tout" tabindex="-1"><header class="rs-haut"></header><div class="rs-milieu"><nav class="rs-dates" aria-label="Les dates"></nav><main class="rs-gensde"><div class="rs-tete"></div><div class="rs-vite"><input type="text" data-champ="vite" placeholder="Ajouter : Marie Dupont 3 places marie@exemple.ch" aria-label="Ajouter une réservation" autocomplete="off" spellcheck="false"><button class="fort" data-a="vite" disabled title="⌥ clic : en liste d'attente">Ajouter</button><div class="rs-lu"></div></div><div class="rs-corps" role="listbox" aria-multiselectable="true"></div></main><aside class="rs-fiche"></aside></div><div class="rs-porte"></div><div class="rs-site"></div><footer class="rs-pied"></footer></div>`;
    ResaSite.quitte(); K = ResaCadre(r, { ou: ".rs-tout", peint, pied: () => K.pose(r$(".rs-pied"), piedHtml()), pop: popHtml }); ResaSite.monte(K, r$(".rs-site"), () => jour); ResaPorte.monte(K, r$(".rs-porte"), { jour: () => jour, va: vaDate, dates: datesPorte, plus: ResaTel });
    const D = r.ownerDocument, KB = D === document ? r : D;
    r.addEventListener("click", ev => {
      const b = ev.target.closest("button,a,[data-id]"); if (!b || !r.contains(b) || b.disabled || b.tagName === "A") return; const d = b.dataset;
      if (d.a) { if (GESTES[d.a]) GESTES[d.a](b, ev); else if (!ResaPorte.geste(d.a, b)) ResaSite.geste(d.a, b, ev); }
      else if (d.menu != null) { const x = K.pop.l[+d.menu]; K.fermePop(); if (x.f) x.f(); else GESTES[x.a](b); }
      else if (d.date) vaDate(d.date); else if (d.tri) { V.tri = d.tri; noteVue(); repeint(); } else if (d.portee) { V.portee = d.portee; noteVue(); repeint(); }
      else if (d.id && Date.now() - (traine.fini || 0) > 60) clicLigne(d.id, ev);
    });
    r.addEventListener("dblclick", ev => { const l = ev.target.closest(".rs-l"); if (l && !ev.target.closest("button,a")) { choisit([l.dataset.id]); const c = r$('[data-k="p.n"]'); if (c) { c.focus(); c.select(); } } });
    r.addEventListener("input", ev => { const e = ev.target, d = e.dataset; K.tape = e; if (d.champ) { if (e.type !== "checkbox") champLibre(d.champ, e.value); } else if (d.k && e.type !== "checkbox" && e.tagName !== "SELECT" && DIRECTS.test(d.k)) ecrit(d.k, e.value, false, e); });
    r.addEventListener("change", ev => { const e = ev.target, d = e.dataset, v = e.type === "checkbox" ? e.checked : e.value; if (d.champ) { if (d.champ !== "q" && d.champ !== "vite") champLibre(d.champ, v, true); return; } if (!d.k) return; const f = r$(".rs-fiche"); if (f) f.__h = ""; K.plusTard(() => ecrit(d.k, v, true, e)); });
    r.addEventListener("focusin", ev => { const e = ev.target; if (K.muet() || !ResaCadre.ecrire(e)) return; K.tape = null; if (/^r\.(cap|g|tf\.\d+\.1)$|^p\.paye$/.test(e.dataset.k || "")) setTimeout(() => { if (e.isConnected && e === D.activeElement) e.select(); }, 0); });
    r.addEventListener("pointerdown", ev => { const l = ev.target.closest(".rs-l"); if (l && !ev.button && !ev.target.closest("button,a") && ev.pointerType !== "touch") { traine(ev, l); if (ResaCadre.ecrire(D.activeElement)) D.activeElement.blur(); setTimeout(() => K.foyer(), 0); } });
    r.addEventListener("paste", ev => { const e = ev.target; if (!e.dataset || e.dataset.champ !== "vite") return; const t = (ev.clipboardData || { getData: () => "" }).getData("text/plain"); if (t.split(/\r?\n/).filter(x => x.trim()).length > 1 && date()) { ev.preventDefault(); colle = { t: "", l: [], sauf: new Set() }; litColle(t); repeint(); } });
    const avecFichier = ev => [...((ev.dataTransfer || {}).types || [])].includes("Files");
    r.addEventListener("dragover", ev => { if (avecFichier(ev)) { ev.preventDefault(); ev.stopPropagation(); ev.dataTransfer.dropEffect = date() ? "copy" : "none"; } });
    r.addEventListener("drop", ev => { if (avecFichier(ev)) { ev.preventDefault(); ev.stopPropagation(); litFichier(ev.dataTransfer.files[0]); } });
    KB.addEventListener("keydown", ev => {
      const e = ev.target, cmd = ev.metaKey || ev.ctrlKey, k = ev.key, ecrire = ResaCadre.ecrire(e), c = (e.dataset || {}).champ, fait = fn => { ev.preventDefault(); ev.stopPropagation(); fn(); };
      if (K.pop && k === "Escape") return fait(K.fermePop);
      if (vue === "porte") { if (ResaPorte.touche(ev, fait)) return; if (cmd && /^f$/i.test(k)) return fait(() => { const i = r$("[data-champ=p-q]"); if (i) { i.focus(); i.select(); } }); if (cmd && /^n$/i.test(k)) return fait(() => ResaPorte.geste("p-volet", { dataset: { v: "vente" } })); if (ecrire && !cmd) return; }
      if (c === "vite") { if (k === "Enter") return fait(() => ajoute(ev.altKey)); if (k === "Tab" && !ev.shiftKey && r$(".rs-gens button")) return fait(() => r$(".rs-gens button").click()); if (k === "Escape" && vite) return fait(() => { vite = ""; peintLu(); }); }
      if (c === "q" && (k === "Enter" || k === "ArrowDown")) return fait(() => { const l = lignes(); if (l.length) { choisit([l[0]]); K.foyer(); } });
      if (k === "Enter" && e.tagName === "INPUT" && e.type !== "checkbox") return fait(() => { const m = /^r\.(tf|op)\./.exec(e.dataset.k || ""); e.blur(); K.foyer(); if (m) GESTES[m[1] === "tf" ? "tarifPlus" : "optionPlus"](); });
      if (k === "Escape") { if (ecrire) return fait(() => { e.blur(); K.foyer(); }); if (colle) return fait(GESTES.colleFerme); if (q) return fait(GESTES.videQ); if (choix.length) return fait(GESTES.ferme); return; }
      if (cmd && /^z$/i.test(k)) { if (ecrire && K.tape === e) return; return fait(ev.shiftKey ? GESTES.refait : GESTES.annule); }
      if (cmd && /^s$/i.test(k)) return fait(() => { if (ecrire) e.blur(); enregistre(); });
      if (vue === "site" && cmd && /^[fnp]$/i.test(k)) return fait(() => {});
      if (cmd && /^f$/i.test(k)) return fait(() => { const i = r$("[data-champ=q]"); i.focus(); i.select(); });
      if (cmd && /^n$/i.test(k)) return fait(() => r$("[data-champ=vite]").focus());
      if (cmd && /^p$/i.test(k)) return fait(GESTES.imprime);
      if (ecrire || colle || vue !== "gens") return;
      if (cmd && /^a$/i.test(k)) return fait(() => choisit(lignes(), { sansVoir: true }));
      if (cmd && /^c$/i.test(k) && choix.length) return fait(async () => { await ResaCadre.copie(texteListe(gensDe(choix)), R); K.parle(`${choix.length} réservation${s_(choix.length)} copiée${s_(choix.length)}`); });
      if (cmd || ev.altKey) return;
      if (k.length === 1 && /\p{L}/u.test(k) && date() && !q) { const i = r$("[data-champ=vite]"); if (i) i.focus(); return; }      // on tape un nom : il va dans la ligne d'ajout
      const un = Resa.une(choix[0]);
      if ((k === "Backspace" || k === "Delete") && choix.length) return fait(() => { if (gensDe(choix).every(r => r.s === "annule")) GESTES.efface(); else metEtats(choix.slice(), "annule"); });
      if ((k === "+" || k === "=") && un && choix.length === 1) return fait(() => places(un, un.q + 1)); if (k === "-" && un && choix.length === 1) return fait(() => places(un, un.q - 1));
      if (k === " " && choix.length && !(e.closest && e.closest("button"))) return fait(() => arrive(choix.slice()));
      if (k === "Enter" && un && !(e.closest && e.closest("button"))) return fait(() => { const i = r$('[data-k="p.n"]'); if (i) { i.focus(); i.select(); } });
      if (k === "ArrowDown" || k === "ArrowUp") { const l = lignes(); if (!l.length) return; return fait(() => { const i = l.indexOf(choix[choix.length - 1]), n = l[Math.max(0, Math.min(l.length - 1, i < 0 ? 0 : i + (k === "ArrowDown" ? 1 : -1)))]; if (ev.shiftKey && choix.length) choisit(choix.includes(n) ? choix.slice(0, -1).filter(x => x !== n).concat(n) : choix.concat(n)); else choisit([n]); }); }
      if (k === "ArrowLeft" || k === "ArrowRight") { const l = [...R.querySelectorAll(".rs-dates [data-date]")].map(x => x.dataset.date), i = l.indexOf(jour); if (l.length) return fait(() => { vaDate(l[Math.max(0, Math.min(l.length - 1, i + (k === "ArrowRight" ? 1 : -1)))]); const z = r$(".rs-j.on"); if (z) z.scrollIntoView({ block: "nearest" }); }); }
    });
    r.addEventListener("atelier-ferme", () => { if (R === r) ferme(); }, { once: true });
  }
  function ferme() {
    if (!R) return; const a = R.ownerDocument.activeElement; if (a && R.contains(a) && a.dataset.k && a.type !== "checkbox" && a.tagName !== "SELECT") ecrit(a.dataset.k, a.value, true, a);      // fermée par son bouton rouge, une fenêtre du Mac ne fait pas quitter la case
    L.ecrit(); ResaSite.quitte(); ResaPorte.quitte(); K.ferme(); R = K = null; ResaRelie.veille(false); clearInterval(horloge); colle = null; allume(false);
  }
  const allume = v => { const b = document.querySelector("#rail-resa"); if (b) b.classList.toggle("on", v); };

  /* ---------- ouvrir ---------- */
  async function ouvre(o) {
    if (typeof finTexte === "function") finTexte(); await L.prete(); const r = await window.ATELIER_FENETRE("resa", "Réservations", 1140, 740); if (!r) return null; allume(true);
    if (R !== r) { if (R) ferme(); R = r; prete(r); }
    o = o || {}; if (o.site || o.porte) vue = o.site ? "site" : "porte"; else if (o.date || o.id) vue = "gens"; const un = o.id && Resa.une(o.id); if (o.date || un) { vaDate(o.date || un.d); if (un) { if (un.s === "annule") annulees = true; choisit([un.id]); } } else if (!date()) { const x = premiere(); jour = x ? x.i : ""; } if (o.porte) vaCeSoir();
    repeint(); K.foyer(); ResaRelie.prete().then(() => { if (!R) return; ResaRelie.veille(true); if (ResaRelie.relie()) Resa.synchro(); else if (envoiSite()) ResaRelie.verifie(); }); clearInterval(horloge); horloge = setInterval(() => { if (R && A.lis() !== vu) repeint(); }, 700); if (K && o.ajoute) { const c = r$("[data-champ=vite]"); if (c) c.focus(); } return r;
  }
  /* « Annuler » et « Rétablir » des menus du Mac, cette fenêtre devant : elle dit elle-même ce qui vient d'être défait */
  if (window.atelier) { const page_ = window.atelier, ici = () => R && R.ownerDocument !== document && R.ownerDocument.hasFocus(); window.atelier = Object.assign({}, page_, { annuler: () => ici() ? GESTES.annule() : page_.annuler(), retablir: () => ici() ? GESTES.refait() : page_.retablir() }); }
  A.ecoute(() => { if (R) repeint(); });
  Resa.ecoute(quoi => { pastille(); if (quoi === "envol" || quoi === "vus") return; if (R) repeint(); if (AgdFenetre.racine()) AgdFenetre.repeint(); });
  function pastille() {               // combien de nouvelles, sur le bouton du bord gauche
    const b = document.querySelector("#rail-resa"); if (!b) return; const n = Resa.neuves(); let p = b.querySelector("em"); if (!n) { if (p) p.remove(); return; } if (!p) { p = document.createElement("em"); b.appendChild(p); } p.textContent = n;
  }
  return { ouvre, repeint, racine: () => R, vue: v => { if (R) vaVue(v); }, geste: a => GESTES[a] && GESTES[a](), courants: k => courants(k), surRegle };
})();
function ouvreReservations(o) { return ResaFenetre.ouvre(typeof o === "string" ? { date: o } : o); }
function resaOuvre(id) { return ResaFenetre.ouvre({ id }); }
(() => {
  const b = document.querySelector("#rail-resa"); if (b) b.onclick = () => ouvreReservations();
  if (window.atelierCommande) atelierCommande({ menu: "Fenêtre", apres: "fichiers", titre: "Réservations", nom: "resa", touche: "r", avec: "alt" }, () => ouvreReservations());
})();
