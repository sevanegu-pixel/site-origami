/* Origami Atelier : la fenêtre « Agenda » (bouton ▦ du bord gauche). À gauche, les dates : en liste, au mois, par événement ou par lieu ; à droite, la
   fiche de ce qu'on a choisi, avec d'un côté ce qui vaut pour cette date, de l'autre ce qui vaut pour tout l'événement. En haut, une ligne où l'on écrit une date comme
   on la dirait (« 12 mars 20h Des pâtes au seum, Théâtricul »). Tout vaut tout de suite, sans « Valider », et ⌘Z défait, dans cette fenêtre, ce qu'on y a fait.
   Ce que sont une date, un événement, un lieu, et comment on les lit : agenda.js (Agd). Les cases portent data-k (« x. » la date, « e. » l'événement,
   « l. » le lieu), les boutons data-a (GESTES). */
"use strict";
const AgdFenetre = (() => {
  const A = Agd, CLE_VUE = "mep-agenda-vue", e_ = v => esc(v == null ? "" : v), s_ = n => n > 1 ? "s" : "";
  const VUES = [["liste", "Liste", "Toutes les dates, dans l'ordre"], ["mois", "Mois", "Le calendrier : cliquer un jour pour y ajouter une date, glisser une date pour la déplacer"], ["evs", "Événements", "Les spectacles, ateliers, concerts… chacun avec ses dates"], ["lieux", "Lieux", "Le carnet des lieux : leur adresse s'écrit une fois pour toutes"]];
  const V = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(CLE_VUE) || "{}"); } catch (e) {} return Object.assign({ vue: "liste", sans: [], passees: false, onglet: "date", plus: false }, o && typeof o === "object" ? o : {}); })();
  const noteVue = () => { try { localStorage.setItem(CLE_VUE, JSON.stringify(V)); } catch (e) {} };
  const MANQUES = { h: ["sans heure", x => !x.h && !x.d2], l: ["sans lieu", x => !x.lieu && !x.ville], b: ["en brouillon", x => x.cache] };
  let R = null, mois = A.auj().slice(0, 7), choix = [], sur = null, ancre = "", q = "", manque = "", vite = "", pop = null, grand = null, mot = null, horlogeMot = 0;
  let appui = false, attendue = false, muet = false, enPose = false, vu = null, horloge = 0, tape = null, gestes = null;
  const r$ = s => R && R.querySelector(s), D_ = () => R ? R.ownerDocument : document;
  const ic = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
  const IC = { double: ic("M5.5 5.5h8v8h-8zM10.500 5.500v-3h-8v8h3"), ote: ic("M3 4.500h10M6.500 4.500v-2h3v2M4.500 4.500l.6 9h5.800l.6-9"), loupe: ic("M7 2.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM10.300 10.300l3.200 3.200"), image: ic("M2.500 3.500h11v9h-11zM2.500 10.500l3-3 3 3 2-2 3 3"), lieu: ic("M8 14s4.500-4.500 4.500-7.500a4.500 4.500 0 0 0-9 0C3.500 9.500 8 14 8 14zM8 5v3") };
  function teinteDe(x) {              // la couleur de l'agenda ; quand il n'y en a qu'un, chaque événement a la sienne (ici seulement), pour les reconnaître d'un coup d'œil
    const a = A.lis(); if (a.ags.length > 1) return (A.agDe(x.ag) || a.ags[0]).c || A.COULEURS[0];
    return A.COULEURS[Math.max(0, a.evs.findIndex(e => e.id === (x.ev || x.id))) % A.COULEURS.length];
  }
  const vue = src => !src ? "" : typeof apercu === "function" ? apercu(src) : src;      // une petite version de la photo, même tout juste importée
  const adrDe = l => [l.adr, l.adr && l.ville && A.mots(l.adr).includes(A.mots(l.ville)) ? "" : l.ville, l.pays].filter(Boolean).join(", ");
  const ouDe = x => [x.lieu, x.ville].filter(Boolean).join(", ");

  /* ---------- ce qu'on montre ---------- */
  const motsDe = x => " " + A.mots([x.t, x.st, x.lieu, x.ville, x.pays, x.cadre, x.cat, x.cie, x.note, x.etat && A.etatDit(x.etat), A.jourLong(x.d), x.h && A.heure(x.h), x.cache && "brouillon"].filter(Boolean).join(" "));
  const cherche = (l, mots_) => { const w = A.mots(q).split(" ").filter(Boolean); return w.length ? l.filter(x => { const m = mots_(x); return w.every(y => m.includes(" " + y)); }) : l; };
  function montrees() { const sans = new Set(caches()); return cherche(A.tout().filter(x => !sans.has(x.ag) && (!manque || (MANQUES[manque][1](x) && A.finDe(x) >= A.auj()))), motsDe); }
  function choisies() { const s = new Set(choix); return A.tout().filter(x => s.has(x.id)); }
  function surQuoi() {                // ce que montre la fiche : une date et son événement, un événement seul, un lieu, ou plusieurs dates
    if (choix.length > 1) return { plusieurs: choisies() };
    if (choix.length === 1) { const t = A.trouveDate(choix[0]); if (t) return { e: t.e, x: t.x }; }
    if (sur && sur.ev) { const e = A.evDe(sur.ev); if (e) return { e }; }
    if (sur && sur.lieu) { const l = A.lieuDe(sur.lieu); if (l) return { l }; }
    return {};
  }

  /* ---------- peindre : chaque zone ne se refait que si elle change, et garde la case où l'on est ---------- */
  function pose(z, html) {
    if (!z || z.__h === html) return;
    const a = z.ownerDocument.activeElement, dedans = a && a !== z && z.contains(a), k = dedans ? a.dataset.k || a.dataset.champ : "", sel_ = k && /^(text|search|textarea)$/.test(a.type) ? [a.selectionStart, a.selectionEnd] : null, y = z.scrollTop, frappe = k && a.dataset.k && tape === a && a.value !== a.defaultValue ? a.value : null;      // frappe : ce qu'on y tape, pas encore noté
    if (dedans) a.__du = false; z.__h = html; enPose = true; try { z.innerHTML = html; } finally { enPose = false; } z.scrollTop = y; tape = null;
    if (k) { const n = z.querySelector(`[data-k="${k}"],[data-champ="${k}"]`); if (n) { muet = true; n.focus({ preventScroll: true }); muet = false; if (frappe !== null && n.value !== frappe) { n.value = frappe; n.__du = true; tape = n; } if (sel_) try { n.setSelectionRange(sel_[0], sel_[1]); } catch (e) {} } }
    else if (dedans) foyer();
  }
  const foyer = () => { const t = r$(".agd-tout"); if (t) t.focus({ preventScroll: true }); };
  function repeint(quoi) {            // quoi « frappe » : on écrit dans la fiche, elle ne se refait pas sous les doigts
    if (!R) return;
    if (appui) { attendue = true; return; }
    const ids = new Set(A.tout().map(x => x.id)); choix = choix.filter(i => ids.has(i));
    r$(".agd-tout").classList.toggle("lecture", !!jadis);
    pose(r$(".agd-haut"), hautHtml()); pose(r$(".agd-ags"), agsHtml()); pose(r$(".agd-corps"), corpsHtml());
    if (quoi !== "frappe") { const z = r$(".agd-fiche"), s = surQuoi(), k = s.plusieurs ? "p" : s.l ? "l" + s.l.id : s.e ? V.onglet + (V.onglet === "date" ? "" : s.e.id) : ""; if (z.__k !== k) { z.__k = k; z.scrollTop = 0; } pose(z, ficheHtml()); }
    pose(r$(".agd-pied"), piedHtml()); peintLu(); peintGrand(); peintPop();
    r$(".agd-milieu").classList.toggle("avec", !!(choix.length || sur)); const z = r$(".agd-tout"); ["vide", "v-mois", "v-evs", "v-lieux", "v-liste"].forEach(c => z.classList.remove(c)); z.classList.add("v-" + V.vue); z.classList.toggle("vide", estVide());
    vu = store.pages[CLE_AGD];
  }
  const tantot = () => { clearTimeout(tantot.t); tantot.t = setTimeout(() => repeint(), 0); };
  const caches = () => V.sans.filter(i => A.agDe(i));      // les agendas qu'on ne montre pas ici
  const estVide = () => { const a = A.lis(); return !a.evs.length && !a.lieux.length; };

  function hautHtml() {
    return `<div class="segs agd-vues" role="tablist">${VUES.map(v => `<button role="tab" data-vue="${v[0]}" aria-selected="${V.vue === v[0]}"${V.vue === v[0] ? ' class="on"' : ""} title="${v[2]}">${v[1]}</button>`).join("")}</div>
      <label class="agd-cherche" title="Chercher (⌘F) : un titre, un lieu, une ville, un mois, « complet »…">${IC.loupe}<input type="text" data-champ="q" value="${e_(q)}" placeholder="Chercher" aria-label="Chercher dans l'agenda"><button data-a="videQ" title="Effacer la recherche" aria-label="Effacer la recherche">✕</button></label>
      <span class="agd-pousse"></span>
      <button data-a="annule" title="Annuler (⌘Z)"${A.peutAnnuler() ? "" : " disabled"}>↶</button><button data-a="refait" title="Rétablir (⇧⌘Z)"${A.peutRefaire() ? "" : " disabled"}>↷</button>
      <button data-a="importe" title="Coller une liste ou un tableau, prendre un fichier d'agenda (.ics) ou un tableau (.csv)">Importer…</button><button data-a="menu" title="Exporter, copier la liste, agendas…" aria-label="Autres commandes">⋯</button>`;
  }
  function agsHtml() {                // les agendas ne se montrent que s'il y en a plusieurs
    const l = A.lis().ags; if (l.length < 2) return "";
    const n = {}; A.tout().forEach(x => { if (A.finDe(x) >= A.auj()) n[x.ag] = (n[x.ag] || 0) + 1; });
    return l.map(g => `<span class="agd-ag${V.sans.includes(g.id) ? "" : " on"}" style="--c:${e_(g.c || A.COULEURS[0])}"><button data-a="montreAg" data-ag="${g.id}" aria-pressed="${!V.sans.includes(g.id)}" title="Montrer ou cacher cet agenda, ici seulement (⌥ : lui seul)"><i></i>${e_(g.nom || "Agenda")} <small>${n[g.id] || ""}</small></button><button data-a="regleAg" data-ag="${g.id}" title="Nom, couleur, suppression" aria-label="Régler l'agenda ${e_(g.nom)}">✎</button></span>`).join("") + `<button class="agd-agn" data-a="agNeuf" title="Un agenda de plus">＋</button>`;
  }

  /* la ligne où l'on écrit une date : ce qu'on en a compris se lit dessous, avant d'ajouter */
  function luVite() {
    if (!vite.trim()) return null;
    const s = surQuoi(), r = A.litLigne(vite); let p = A.etale(r);
    if (s.e && !r.ev && !r.t) p = p.map(x => Object.assign(x, { ev: s.e.id, t: s.e.t }));
    else if (s.e && !r.ev && r.t && !r.lieu && !r.l) { const l = A.lis().lieux.find(y => A.mots(y.nom) === A.mots(r.t)); if (l) p = p.map(x => Object.assign(x, { ev: s.e.id, t: s.e.t, l: l.id, lieu: l.nom, ville: l.ville })); }
    return { r, p };
  }
  function luHtml() {
    const l = luVite(); if (!l) return "";
    const { r, p } = l, x = p[0], puce = (c, t, d) => `<span class="agd-pu ${c}"${d ? ` title="${e_(d)}"` : ""}>${t}</span>`; let h = "";
    if (!p.length) h += puce("non", "Quel jour ?", "Écrire une date : 12 mars, 12.3, samedi, du 12 au 14 mars, tous les vendredis de mars…");
    else { const js = [...new Set(r.jours.map(j => j.d2 ? A.jours(j) : A.jourCourt(j.d)))]; h += puce("", e_(js.slice(0, 4).join(", ") + (js.length > 4 ? ` et ${js.length - 4} autres` : ""))); }
    h += r.heures.length ? puce("", r.heures.map(y => A.heure(y.h) + (y.h2 ? "–" + A.heure(y.h2) : "")).join(", ")) : puce("doux", "sans heure");
    const t = x ? x.t : r.ev ? r.ev.t : r.t, ev = x ? x.ev : r.ev && r.ev.id; h += t ? puce(ev ? "ok" : "neuf", e_(t), ev ? "Déjà dans l'agenda : cette date s'ajoute aux siennes" : "Un nouvel événement") : puce("non", "Quel événement ?", "Écrire son titre, ou choisir d'abord un événement à gauche");
    const ou = x ? [x.lieu, x.ville] : [r.lieu, r.ville], li = x ? x.l : r.l; if (ou.some(Boolean)) h += puce(li ? "ok" : "neuf", e_(ou.filter(Boolean).join(", ")), li ? "Ce lieu est dans le carnet" : "Un nouveau lieu, à ranger dans le carnet");
    if (r.cadre) h += puce("", e_(r.cadre), "Dans le cadre de"); if (r.etat) h += puce("", A.etatDit(r.etat)); if (r.prix) h += puce("", e_(r.prix));
    const d = p.filter(A.deja).length; if (d) h += puce("non", d === p.length ? "déjà dans l'agenda" : `${d} déjà dans l'agenda`);
    return h + (p.length && t ? `<small>↩ ${p.length > 1 ? `ajoute ${p.length} dates` : "ajoute"}</small>` : "");
  }
  function peintLu() { pose(r$(".agd-lu"), luHtml()); const b = r$("[data-a=vite]"), l = luVite(); if (b) b.disabled = !(l && l.p.length && l.p[0].t) || !!jadis; const c = r$("[data-champ=vite]"); if (c && c.value !== vite) c.value = vite; }

  /* ---------- la liste ---------- */
  const casJour = x => { const a = A.deIso(x.d), b = x.d2 ? A.deIso(x.d2) : null, n = d => d.getDate(); return b ? [a.getMonth() === b.getMonth() ? `${n(a)}–${n(b)}` : `${n(a)}→`, a.getMonth() === b.getMonth() ? A.JOURS[a.getDay()].slice(0, 3) + "." : `${n(b)} ${A.MOIS_COURTS[b.getMonth()]}`] : [n(a), A.JOURS[a.getDay()].slice(0, 3) + "."]; };
  const etatPuce = (x, toujours) => x.etat || toujours ? `<button class="agd-e e-${x.etat || "ouvert"}" data-a="etatLigne" title="Changer l'état de cette date">${A.etatDit(x.etat)}</button>` : "";
  /* les réservations (resa-coeur.js, resa-fenetre.js) : combien de places prises à cette date, et un clic pour voir qui vient */
  const gensDe = id => { const c = typeof Resa === "undefined" ? null : Resa.compte(id); return c && (c.n || c.natt) ? c : null; };
  const aDire = id => ResaLiens.changee(id);      // le jour, l'heure ou le lieu ont changé depuis que ces gens ont réservé
  const gensPuce = id => { const c = gensDe(id); return c ? `<button class="agd-gens${c.cap !== null && c.libres < 0 ? " trop" : c.plein ? " plein" : ""}" data-a="resas" data-id="${id}" title="${c.q} place${s_(c.q)} réservée${s_(c.q)}${c.cap !== null ? ` sur ${c.cap}` : ""}${c.att ? `, ${c.att} en attente` : ""} : ${aDire(id) ? "les prévenir du changement" : "voir qui vient"}">${aDire(id) ? "✉ " : ""}${c.q}${c.cap !== null ? ` / ${c.cap}` : ""}</button>` : ""; };
  const gensEn = ids => ids.reduce((n, i) => { const c = gensDe(i); return n + (c ? c.n + c.natt : 0); }, 0);
  function ligne(x) {
    const on = choix.includes(x.id), [j, s] = casJour(x);
    return `<div class="agd-l${on ? " on" : ""}${x.cache ? " br" : ""}${x.etat ? " e-" + x.etat : ""}" data-id="${x.id}" role="option" aria-selected="${on}"><span class="agd-j"><b>${j}</b><small>${s}</small></span><span class="agd-h${x.h ? "" : " sans"}">${x.h ? A.heure(x.h) : x.d2 ? "" : "–"}</span><i class="agd-c" style="--c:${e_(teinteDe(x))}"></i><span class="agd-t"><b>${e_(x.t || "Sans titre")}</b><small>${e_(ouDe(x) || "Lieu à confirmer")}${x.cadre ? " · " + e_(x.cadre) : ""}</small></span><span class="agd-d">${x.cache ? `<em>Brouillon</em>` : ""}${gensPuce(x.id)}${etatPuce(x, true)}</span><span class="agd-g"><button data-a="doubleLigne" title="Dupliquer, une semaine plus tard (⌘D)" aria-label="Dupliquer">${IC.double}</button><button data-a="oteLigne" title="Supprimer (⌫)" aria-label="Supprimer">${IC.ote}</button></span></div>`;
  }
  function parMois(l) {
    const g = []; l.forEach(x => { const k = x.d.slice(0, 7); if (!g.length || g[g.length - 1][0] !== k) g.push([k, []]); g[g.length - 1][1].push(x); });
    return g.map(([k, d]) => `<section><h4><button data-a="auMois" data-m="${k}" title="Voir ce mois dans le calendrier">${A.MOIS[+k.slice(5) - 1]} ${k.slice(0, 4)}</button><small>${d.length}</small></h4>${d.map(ligne).join("")}</section>`).join("");
  }
  function listeHtml() {
    const l = montrees(), t = A.auj(), ven = l.filter(x => A.finDe(x) >= t), pas = l.filter(x => A.finDe(x) < t).reverse(), n = ven[0] && ven[0].d > t ? A.ecart(t, ven[0].d) : 0, cache = caches().length;
    return (ven.length ? `<p class="agd-prochaine">${ven[0].d <= t ? "C'est aujourd'hui" : n === 1 ? "La prochaine date est demain" : n < 61 ? `La prochaine date est dans ${n} jours` : `La prochaine date est dans ${Math.round(n / 30.4)} mois`}</p>` + parMois(ven) : `<p class="agd-rien">${q || manque ? "Aucune date à venir ne correspond." : cache ? "Aucune date à venir dans les agendas montrés." : "Aucune date à venir. Écris la prochaine dans la ligne du haut."}</p>`)
      + (pas.length ? `<button class="agd-passees" data-a="passees" aria-expanded="${!!(V.passees || q)}">${V.passees || q ? "▾" : "▸"} ${pas.length} date${s_(pas.length)} passée${s_(pas.length)}</button>` + (V.passees || q ? `<div class="agd-vieilles">${parMois(pas)}</div>` : "") : "");
  }

  /* ---------- le mois ---------- */
  const joursMois = m => { const d = A.deIso(m + "-01"), de = A.plus(m + "-01", -((d.getDay() + 6) % 7)); return Array.from({ length: 42 }, (x, i) => A.plus(de, i)); };
  const moisPlus = (m, n) => { const d = A.deIso(m + "-01"); d.setMonth(d.getMonth() + n); return A.iso(d).slice(0, 7); };
  const nomMois = m => `${A.MOIS[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
  function parJour(l) { const r = {}; l.forEach(x => { const n = Math.min(60, A.ecart(x.d, A.finDe(x))); for (let i = 0; i <= n; i++) { const j = A.plus(x.d, i); (r[j] = r[j] || []).push([x, i, n]); } }); return r; }
  function moisHtml() {
    const l = montrees(), pj = parJour(l), t = A.auj(), a = mois.slice(0, 4), n = {}; l.forEach(x => { n[x.d.slice(0, 7)] = (n[x.d.slice(0, 7)] || 0) + 1; });
    const js = joursMois(mois), sem = js[35].slice(0, 7) === mois ? 6 : js[28].slice(0, 7) === mois ? 5 : 4;
    return `<div class="agd-nav"><button data-a="moisAvant" title="Le mois d'avant (←)">‹</button><b>${nomMois(mois)}</b><button data-a="moisApres" title="Le mois d'après (→)">›</button><button data-a="moisAuj"${mois === t.slice(0, 7) ? " disabled" : ""}>Aujourd'hui</button>
      <span class="agd-annee"><button data-a="anAvant" title="L'année d'avant">${+a - 1}</button>${A.MOIS_COURTS.map((m, i) => { const k = `${a}-${String(i + 1).padStart(2, "0")}`; return `<button data-a="auMois" data-m="${k}"${k === mois ? ' class="on"' : ""} title="${nomMois(k)}${n[k] ? ` : ${n[k]} date${s_(n[k])}` : ""}">${m.replace(".", "")}<i>${n[k] || ""}</i></button>`; }).join("")}<button data-a="anApres" title="L'année d'après">${+a + 1}</button></span></div>
      <div class="agd-semaine">${[1, 2, 3, 4, 5, 6, 0].map(i => `<span>${A.JOURS[i]}</span>`).join("")}</div>
      <div class="agd-grille" style="--n:${sem}">${js.slice(0, sem * 7).map(j => { const d = pj[j] || [], max = 4, vus = d.length > max ? d.slice(0, max - 1) : d; return `<div class="agd-case${j.slice(0, 7) !== mois ? " hors" : ""}${j === t ? " auj" : j < t ? " passe" : ""}" data-j="${j}"><span class="agd-n">${+j.slice(8)}</span>${vus.map(([x, i, n_]) => `<button class="agd-p${choix.includes(x.id) ? " on" : ""}${x.cache ? " br" : ""}${x.etat ? " e-" + x.etat : ""}${n_ ? (i ? " suite" : "") + (i < n_ ? " va" : "") : ""}" data-id="${x.id}" style="--c:${e_(teinteDe(x))}" title="${e_(`${x.h ? A.heure(x.h) + " · " : ""}${x.t}${ouDe(x) ? " · " + ouDe(x) : ""}${x.etat ? " · " + A.etatDit(x.etat) : ""}`)}">${x.h && !i ? `<small>${A.heure(x.h)}</small> ` : ""}${i && A.deIso(j).getDay() !== 1 ? "&nbsp;" : e_(x.t || "Sans titre")}</button>`).join("")}${d.length > max ? `<button class="agd-encore" data-a="encore" data-j="${j}">+ ${d.length - vus.length}</button>` : ""}</div>`; }).join("")}</div>`;
  }

  /* ---------- les événements, les lieux ---------- */
  function evsHtml() {
    const t = A.auj(), a = A.lis(), l = cherche(a.evs.filter(e => !V.sans.includes(e.ag)), e => " " + A.mots([e.t, e.st, e.cat, e.cie].filter(Boolean).join(" "))).map(e => ({ e, v: e.dates.filter(x => A.finDe(x) >= t), n: e.dates.length }));
    l.sort((x, y) => (x.v[0] ? x.v[0].d : "9") < (y.v[0] ? y.v[0].d : "9") ? -1 : (x.v[0] ? x.v[0].d : "9") > (y.v[0] ? y.v[0].d : "9") ? 1 : A.mots(x.e.t) < A.mots(y.e.t) ? -1 : 1);
    return `<div class="agd-cartes">${l.map(({ e, v, n }) => `<div class="agd-carte${sur && sur.ev === e.id && !choix.length ? " on" : ""}${e.cache ? " br" : ""}" data-ev="${e.id}" role="button" tabindex="0"><span class="agd-img"${e.img ? ` style="background-image:url('${e_(vue(e.img))}')"` : ""}>${e.img ? "" : IC.image}</span><span class="agd-t"><b>${e_(e.t || "Sans titre")}</b><small>${e_([e.cat, A.duree(+e.duree)].filter(Boolean).join(" · "))}</small><small>${v.length ? `${v.length} à venir, ${A.jourCourt(v[0].d)}` : n ? "aucune date à venir" : "aucune date"}${n - v.length ? ` · ${n - v.length} passée${s_(n - v.length)}` : ""}</small></span><i class="agd-c" style="--c:${e_(teinteDe(e))}"></i><button data-a="plusDates" data-ev="${e.id}" title="Ajouter plusieurs dates d'un coup">＋ Dates</button></div>`).join("")}<button class="agd-carte neuf" data-a="evNeuf">＋ Nouvel événement</button></div>${l.length || !q ? "" : `<p class="agd-rien">Aucun événement ne correspond.</p>`}`;
  }
  const usageLieu = id => A.tout().filter(x => { const t = A.trouveDate(x.id); return t && (t.x.l || t.e.l) === id; });
  function lieuxHtml() {
    const n = {}; A.lis().evs.forEach(e => e.dates.forEach(x => { const l = x.l || e.l; if (l) n[l] = (n[l] || 0) + 1; }));
    const l = cherche(A.lis().lieux, x => " " + A.mots([x.nom, x.ville, x.pays, x.adr].filter(Boolean).join(" "))).slice().sort((x, y) => A.mots(x.nom || x.ville) < A.mots(y.nom || y.ville) ? -1 : 1), sans = l.filter(x => !x.adr).length;
    return (l.length ? `<p class="agd-prochaine">${l.length} lieu${l.length > 1 ? "x" : ""}${sans ? ` · ${sans} sans adresse` : ""}</p>` + l.map(x => `<div class="agd-l agd-ll${sur && sur.lieu === x.id && !choix.length ? " on" : ""}" data-lieu="${x.id}" role="option"><i class="agd-ic">${IC.lieu}</i><span class="agd-t"><b>${e_(x.nom || x.ville)}</b><small>${e_(adrDe(x.nom ? x : { adr: x.adr, pays: x.pays }) || "sans adresse")}</small></span><span class="agd-d"><small>${n[x.id] ? `${n[x.id]} date${s_(n[x.id])}` : "aucune date"}</small></span></div>`).join("") : `<p class="agd-rien">${q ? "Aucun lieu ne correspond." : "Les lieux s'ajoutent tout seuls au carnet quand on les écrit dans une date."}</p>`) + `<button class="agd-passees" data-a="lieuNeuf">＋ Nouveau lieu</button>`;
  }
  function accueilHtml() {            // l'agenda est vide : par où commencer
    const n = A.duSite().length;
    return `<div class="agd-accueil"><h3>L'agenda du site</h3><p>Écris une date dans la ligne du haut, comme tu la dirais : « 12 mars 20h Des pâtes au seum, Théâtricul, Chêne-Bourg ». L'agenda se pose ensuite sur la page que tu veux, avec le modèle que tu veux.</p>
      <div>${n ? `<button class="fort" data-a="reprend"><b>Reprendre les ${n} dates du site</b><small>Elles sont aujourd'hui écrites dans ses pages. Elles arrivent ici, et les pages suivront ce que tu changes.</small></button>` : ""}<button data-a="importe"><b>Importer un agenda</b><small>Un fichier .ics de Google Agenda, du Calendrier d'Apple ou d'Outlook, un tableau, ou une liste collée.</small></button><button data-a="evNeuf"><b>Créer un événement</b><small>Un spectacle, un atelier, un concert : son titre, son image, puis ses dates.</small></button></div></div>`;
  }
  const corpsHtml = () => estVide() ? accueilHtml() : V.vue === "mois" ? moisHtml() : V.vue === "evs" ? evsHtml() : V.vue === "lieux" ? lieuxHtml() : listeHtml();

  /* ---------- la fiche ---------- */
  const champ = (k, titre, v, o) => { o = o || {}; const p = o.p ? ` placeholder="${e_(o.p)}"` : "", d = (o.s ? ` data-sugg="${o.s}" autocomplete="off"` : "") + (o.cal ? " data-cal" : "") + (o.t ? ` title="${e_(o.t)}"` : ""); return `<label class="agd-ch${o.c ? " " + o.c : ""}"><span>${titre}</span>${o.l ? `<textarea data-k="${k}" rows="${o.l}"${p}${d}>${e_(v)}</textarea>` : `<input type="text" data-k="${k}" value="${e_(v)}"${p}${d}>`}</label>`; };
  const etatsHtml = (e, a) => `<div class="agd-etats">${A.ETATS.map(x => `<button data-a="${a || "etat"}" data-e="${x[0]}" class="agd-e e-${x[0] || "ouvert"}${e === x[0] ? " on" : ""}" aria-pressed="${e === x[0]}">${x[1]}</button>`).join("")}</div>`;
  function ficheHtml() {
    const s = surQuoi(); if (s.plusieurs) return plusieursHtml(s.plusieurs); if (s.l) return lieuHtml(s.l);
    if (!s.e) return `<div class="agd-f-vide"><p>Choisis une date pour voir sa fiche.</p><p class="petit">Plusieurs à la fois : ⌘ clic, ou Maj clic pour toute une suite. Flèches pour passer de l'une à l'autre, ⌫ pour supprimer, ⌘D pour dupliquer, ⌘Z pour revenir en arrière.</p></div>`;
    const { e, x } = s, n = e.dates.length, o = x ? V.onglet : V.onglet === "date" ? "ev" : V.onglet, t = A.auj();
    const tete = `<div class="agd-f-haut"><div class="agd-f-tete"><button class="agd-img" data-a="image" title="${e.img ? "Changer l'image" : "Choisir une image dans « Fichiers »"}"${e.img ? ` style="background-image:url('${e_(vue(e.img))}')"` : ""}>${e.img ? "" : IC.image}</button><div><b>${e_(e.t || "Sans titre")}</b><small>${x ? e_(A.jours(x)) + (x.h ? " · " + A.heure(x.h) : "") : n ? `${n} date${s_(n)}` : "aucune date"}</small></div><button data-a="ferme" title="Fermer la fiche (Échap)" aria-label="Fermer la fiche">✕</button></div>
      <div class="segs agd-onglets">${[x && ["date", "Cette date"], ["ev", `L'événement${n > 1 ? ` <small>${n} dates</small>` : ""}`], ["resa", "Réserver"]].filter(Boolean).map(y => `<button data-onglet="${y[0]}"${o === y[0] ? ' class="on"' : ""}>${y[1]}</button>`).join("")}</div></div>`;
    return tete + `<div class="agd-f-corps">${o === "date" ? dateHtml(e, x) : o === "resa" ? resaHtml(e, x) : evHtml(e, x, t)}</div>`;
  }
  function direHtml(x) { const g = gensDe(x.id) && aDire(x.id); return g ? `<p class="agd-sous agd-dire">✉ ${e_(g.dit)}. <button class="lien" data-a="resas" data-id="${x.id}">Prévenir ${g.l.length > 1 ? `les ${g.l.length} personnes qui ont réservé` : "la personne qui a réservé"}</button></p>` : ""; }
  function dateHtml(e, x) {
    const l = A.lieuDe(x.l || e.l) || {}, autres = l.id ? e.dates.filter(y => y.id !== x.id && !(y.l || e.l) && !y.plc && A.finDe(y) >= A.auj()) : [], f = x.h && e.duree && !x.d2 ? A.deMinutes(A.minutes(x.h) + +e.duree) : "";
    return `<div class="agd-2">${champ("x.d", "Jour", jourDit(x.d), { cal: 1, t: "Écrire « 12 mars », « 12.3 », « samedi », ou choisir dans le calendrier" })}${champ("x.d2", "Jusqu'au", x.d2 ? jourDit(x.d2) : "", { cal: 1, p: "un seul jour" })}</div>
      <div class="agd-2">${champ("x.h", "Heure", A.heure(x.h), { s: "heures", p: "20h" })}${champ("x.h2", "Fin", A.heure(x.h2), { p: f ? A.heure(f) + ", d'après la durée" : "facultatif" })}</div>
      ${champ("x.lieu", "Lieu", [l.nom, l.ville].filter(Boolean).join(", "), { s: "lieux", p: "Lieu à confirmer", t: "Écrire « Théâtricul, Chêne-Bourg », ou choisir dans le carnet" })}
      ${l.id ? `<p class="agd-sous">${e_([l.adr, l.pays].filter(Boolean).join(", ") || "Pas encore d'adresse.")} <button class="lien" data-a="ficheLieu">${l.adr ? "Fiche du lieu" : "Ajouter l'adresse"}</button>${autres.length ? `<br><button class="lien" data-a="lieuPartout">Le mettre aussi à ${autres.length > 1 ? `ses ${autres.length} autres dates` : "son autre date"} sans lieu</button>` : ""}</p>` : ""}
      ${direHtml(x)}${champ("x.cadre", "Dans le cadre de", x.cadre, { s: "cadres", p: "Festival, première, résidence…" })}
      <div class="agd-ch"><span>État</span>${etatsHtml(x.etat || "")}</div>
      ${champ("x.note", "Mot pour le public", x.note, { l: 2, p: "Entrée par la cour, repli en salle s'il pleut…" })}
      ${champ("x.prix", "Prix, s'il change ce jour-là", x.prix, { p: e.prix ? e.prix.split("\n")[0] : "" })}
      <label class="agd-coche"><input type="checkbox" data-k="x.cache"${x.cache ? " checked" : ""}> Brouillon : ne pas encore la montrer sur le site</label>
      ${x.lab || x.plc ? `<p class="agd-sous">Les pages du site écrivent « ${e_(x.lab || A.libelle(x))} »${x.plc ? ` et « ${e_(x.plc)} »` : ""}, comme avant. <button class="lien" data-a="sansLab">L'écrire d'après la fiche</button></p>` : ""}
      <div class="agd-gestes"><button data-a="plusDates">＋ D'autres dates…</button><button data-a="double" title="La même, une semaine plus tard (⌘D)">Dupliquer</button><button data-a="ote" title="Supprimer cette date (⌫)">Supprimer</button></div>`;
  }
  const jourDit = d => { const j = A.deIso(d); return `${A.JOURS[j.getDay()].slice(0, 3)}. ${j.getDate() === 1 ? "1er" : j.getDate()} ${A.MOIS[j.getMonth()]} ${j.getFullYear()}`; };
  function evHtml(e, x, t) {
    const pages = typeof pagesVersion === "function" ? pagesVersion().filter(f => f !== "404.html") : [], dehors = e.href && !pages.includes(e.href), ags = A.lis().ags, l = e.dates, av = l.filter(y => A.finDe(y) >= t), pa = l.filter(y => A.finDe(y) < t);
    return (x && l.length > 1 ? `<p class="agd-sous">Ce qu'on change ici vaut pour ses ${l.length} dates.</p>` : "") + `${champ("e.t", "Titre", e.t, { c: "agd-gros" })}${champ("e.st", "Sous-titre", e.st, { p: "facultatif" })}
      <div class="agd-2">${champ("e.cat", "Genre", e.cat, { s: "cats", p: "Cirque, atelier…" })}${champ("e.cie", "Compagnie, artiste", e.cie, { s: "cies" })}</div>
      <div class="agd-2">${champ("e.duree", "Durée", A.duree(+e.duree), { p: "50 min, 1h10" })}${champ("e.age", "Âge, public", e.age, { s: "ages", p: "Dès 6 ans" })}</div>
      ${champ("e.prix", "Prix", e.prix, { l: 2, p: "20 / 15 CHF, chapeau… Une ligne par tarif si besoin" })}
      ${champ("e.txt", "Texte court", e.txt, { l: 3, p: "Une ou deux phrases, pour la liste des dates" })}
      <div class="agd-ch"><span>Image</span><div class="agd-gestes un"><button data-a="image">${e.img ? "Changer…" : "Choisir dans « Fichiers »…"}</button>${e.img ? `<button data-a="imageOte">Retirer</button>` : ""}</div></div>
      <label class="agd-ch"><span>Sa page</span><select data-k="e.page"><option value="">Pas de page</option>${pages.map(f => `<option value="${e_(f)}"${e.href === f ? " selected" : ""}>${e_(nomPage(f))}</option>`).join("")}<option value="?"${dehors || (sur && sur.autre === e.id) ? " selected" : ""}>Une autre adresse…</option></select></label>
      ${dehors || (sur && sur.autre === e.id) ? champ("e.href", "Son adresse", dehors ? e.href : "", { p: "https://…" }) : ""}
      ${ags.length > 1 ? `<label class="agd-ch"><span>Agenda</span><select data-k="e.ag">${ags.map(g => `<option value="${g.id}"${e.ag === g.id ? " selected" : ""}>${e_(g.nom)}</option>`).join("")}</select></label>` : ""}
      <button class="agd-plus" data-a="plus" aria-expanded="${!!V.plus}">${V.plus ? "▾" : "▸"} Texte long, distribution, description de l'image</button>
      ${V.plus ? champ("e.long", "Texte long", e.long, { l: 8, p: "Le texte entier. **gras**, _italique_, [un lien](https://…)" }) + champ("e.distrib", "Distribution", e.distrib, { l: 4, p: "De et avec…" }) + champ("e.alt", "Ce que montre l'image", e.alt, { p: "Pour qui ne la voit pas, et pour Google" }) : ""}
      <label class="agd-coche"><input type="checkbox" data-k="e.cache"${e.cache ? " checked" : ""}> Brouillon : rien de cet événement ne se montre sur le site</label>
      <div class="agd-ch"><span>Ses dates</span></div>${av.map(ligneFiche).join("") || `<p class="agd-sous">Aucune date à venir.</p>`}${pa.length ? `<details class="agd-pa"><summary>${pa.length} passée${s_(pa.length)}</summary>${pa.slice().reverse().map(ligneFiche).join("")}</details>` : ""}
      <div class="agd-gestes"><button class="fort" data-a="plusDates">＋ Ajouter des dates…</button><button data-a="evDouble" title="Le même événement, sans ses dates">Dupliquer</button><button data-a="evOte">Supprimer</button></div>`;
  }
  const ligneFiche = y => { const p = A.tout().find(z => z.id === y.id) || y; return `<button class="agd-lf${choix.includes(y.id) ? " on" : ""}" data-a="vaDate" data-id="${y.id}"><b>${A.jours(y)}</b> ${A.heure(y.h)}<small>${e_(ouDe(p))}</small>${y.etat ? `<em class="agd-e e-${y.etat}">${A.etatDit(y.etat)}</em>` : ""}</button>`; };
  const MODES = [["", "Pas de bouton"], ["lien", "Un lien"], ["mail", "Par mail"], ["tel", "Par téléphone"]];
  const modes = () => typeof resaModes === "function" ? resaModes(MODES) : MODES;      // la réservation tenue par le site s'y ajoute (reservations.js)
  function resaHtml(e, x) {
    const seule = !!(x && x.resa && x.resa.m), r = (seule ? x.resa : e.resa) || {}, m = r.m === "non" ? "" : r.m || "", n = e.dates.length;
    return `<div class="agd-ch"><span>Le bouton « Réserver »</span><div class="agd-modes">${modes().map(y => `<button data-a="mode" data-m="${y[0]}"${m === y[0] ? ' class="on"' : ""} aria-pressed="${m === y[0]}">${y[1]}</button>`).join("")}</div></div>
      ${m === "lien" ? champ("r.u", "L'adresse de la billetterie", r.u, { p: "https://…", c: r.u && !/^https?:\/\/\S+$/i.test(r.u) ? "mal" : "" }) : m === "mail" ? champ("r.u", "À quelle adresse", r.u, { p: (typeof mailSite === "function" && mailSite()) || "nom@exemple.org" }) + `<p class="agd-sous">Le bouton ouvre la messagerie du visiteur, avec le titre et la date déjà écrits. Vide : l'adresse de contact du site.</p>` : m === "tel" ? champ("r.u", "Le numéro", r.u, { p: "+41 22 000 00 00" }) : ""}
      ${m === "site" && typeof resaReglages === "function" ? resaReglages(e, x, seule) : ""}
      ${m ? "" : `<p class="agd-sous">L'agenda posé sur une page montre un bouton « Réserver » aux dates qui ont de quoi réserver.</p>`}
      ${x && n > 1 ? `<label class="agd-coche"><input type="checkbox" data-k="r.seule"${seule ? " checked" : ""}> Cette date se réserve autrement que les ${n - 1} autres</label>` : ""}${typeof ouvreReservations === "function" ? quiVient(e, x) : ""}`;
  }
  function quiVient(e, x) {           // les réservations déjà notées, date par date
    const t = A.auj(), l = x ? [x] : e.dates.filter(y => A.finDe(y) >= t).slice(0, 12); if (!l.length) return "";
    return `<div class="agd-ch"><span>Qui vient</span>${l.map(y => { const c = gensDe(y.id); return `<button class="agd-lf" data-a="resas" data-id="${y.id}">${x ? "" : `<b>${A.jours(y)}</b> `}${c ? `${x ? "<b>" : ""}${c.q} place${s_(c.q)}${c.cap !== null ? ` sur ${c.cap}` : ""}${x ? "</b>" : ""}${c.att ? `, ${c.att} en attente` : ""}` : "personne pour l'instant"} <small${c && aDire(y.id) ? ' class="vif"' : ""}>${c ? (aDire(y.id) ? "à prévenir du changement" : "voir les réservations") : "noter une réservation"}</small></button>`; }).join("")}</div>`;
  }
  function lieuHtml(l) {
    const d = usageLieu(l.id), plan = [l.nom, adrDe(l)].filter(Boolean).join(", "), autres = A.lis().lieux.filter(x => x.id !== l.id);
    return `<div class="agd-f-haut"><div class="agd-f-tete"><span class="agd-img">${IC.lieu}</span><div><b>${e_(l.nom || l.ville || "Un lieu")}</b><small>${d.length ? `${d.length} date${s_(d.length)}` : "aucune date"}</small></div><button data-a="ferme" title="Fermer la fiche (Échap)" aria-label="Fermer la fiche">✕</button></div></div>
      <div class="agd-f-corps">${champ("l.nom", "Nom", l.nom, { c: "agd-gros" })}${champ("l.adr", "Adresse", l.adr, { p: "Rue de Genève 64" })}<div class="agd-2">${champ("l.ville", "Ville", l.ville, { s: "villes", p: "1225 Chêne-Bourg" })}${champ("l.pays", "Pays", l.pays, { s: "pays", p: "facultatif" })}</div>
      ${champ("l.plan", "Lien vers un plan", l.plan, { p: "facultatif : sans lui, l'adresse s'ouvre dans une carte" })}${champ("l.note", "Pour venir", l.note, { l: 2, p: "Tram 12, arrêt Place Favre…" })}${champ("l.cap", "Jauge", l.cap || "", { p: "combien de personnes y tiennent", t: "Les réservations de ses dates s'arrêtent là, sauf si une date a sa propre jauge" })}
      ${plan ? `<p class="agd-sous"><a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(plan)}" target="_blank" rel="noopener">Vérifier sur une carte</a></p>` : ""}
      ${d.length ? `<div class="agd-ch"><span>Ses dates</span></div>${d.slice().reverse().slice(0, 40).map(y => `<button class="agd-lf" data-a="vaDate" data-id="${y.id}"><b>${A.jours(y)}</b> ${A.heure(y.h)}<small>${e_(y.t)}</small></button>`).join("")}` : ""}
      ${autres.length ? `<label class="agd-ch"><span>C'est le même lieu que</span><select data-k="l.fusion"><option value="">…</option>${autres.slice().sort((x, y) => A.mots(x.nom || x.ville) < A.mots(y.nom || y.ville) ? -1 : 1).map(x => `<option value="${x.id}">${e_([x.nom, x.ville].filter(Boolean).join(", "))}</option>`).join("")}</select></label>` : ""}
      <div class="agd-gestes"><button data-a="lieuOte"${d.length ? ` title="Ses ${d.length} dates diront « Lieu à confirmer »"` : ""}>Supprimer ce lieu</button></div></div>`;
  }
  function plusieursHtml(l) {         // plusieurs dates choisies : ce qu'on peut leur faire d'un coup
    const evs = [...new Set(l.map(x => x.ev))], memes = k => l.every(x => (x[k] || "") === (l[0][k] || "")) ? l[0][k] || "" : null, et = memes("etat");
    return `<div class="agd-f-haut"><div class="agd-f-tete"><span class="agd-img agd-nb">${l.length}</span><div><b>${l.length} dates choisies</b><small>${evs.length === 1 ? e_(l[0].t) : evs.length + " événements"}</small></div><button data-a="ferme" title="Ne plus rien choisir (Échap)" aria-label="Fermer">✕</button></div></div>
      <div class="agd-f-corps"><p class="agd-sous">Ce qu'on met ici va aux ${l.length} dates.</p>
      <div class="agd-2">${champ("p.h", "Heure", memes("h") === null ? "" : A.heure(memes("h")), { s: "heures", p: memes("h") === null ? "plusieurs" : "20h" })}${champ("p.decale", "Décaler de", "", { p: "7 jours, -1" })}</div>
      ${champ("p.lieu", "Lieu", memes("lieu") === null ? "" : [l[0].lieu, l[0].ville].filter(Boolean).join(", "), { s: "lieux", p: memes("lieu") === null ? "plusieurs" : "Lieu à confirmer" })}
      <div class="agd-ch"><span>État</span>${etatsHtml(et === null ? "?" : et)}</div>
      <label class="agd-coche"><input type="checkbox" data-k="p.cache"${l.every(x => x.cache) ? " checked" : ""}> Brouillons : pas encore sur le site</label>
      <div class="agd-gestes"><button data-a="double" title="Les mêmes, une semaine plus tard (⌘D)">Dupliquer</button><button data-a="copieListe">Copier en texte</button><button data-a="icsChoix">Fichier .ics</button><button data-a="ote">Supprimer</button></div></div>`;
  }
  function piedHtml() {
    const t = A.auj(), v = A.tout().filter(x => A.finDe(x) >= t && !V.sans.includes(x.ag)), n = v.length;
    const gab = A.lis().gab && Object.keys(A.lis().gab).length;
    return (jadis ? `<span class="agd-avert">On regarde un enregistrement d'avant : rien ne se change ici.</span>` : mot ? `<span class="agd-mot" role="status">${e_(mot.t)}${mot.defait && A.peutAnnuler() ? ` <button class="lien" data-a="annule">Annuler</button>` : ""}${mot.plus ? ` <button class="lien" data-a="${mot.plus[1]}" data-id="${mot.plus[2]}">${mot.plus[0]}</button>` : ""}</span>`
      : `<span>${n ? `${n} date${s_(n)} à venir` : estVide() ? "" : "Aucune date à venir"}</span>${Object.keys(MANQUES).map(k => { const m = v.filter(MANQUES[k][1]).length; return m || manque === k ? `<button class="lien${manque === k ? " on" : ""}" data-a="manque" data-m="${k}" title="${manque === k ? "Tout remontrer" : "Ne montrer qu'elles"}">${m} ${MANQUES[k][0]}${manque === k ? " ✕" : ""}</button>` : ""; }).join("")}${gab && sales.has(CLE_AGD) ? `<span class="agd-doux" title="Les pages du site qui ont déjà des dates se refont avec le site, en ligne">Les pages d'origine du site suivront après « Enregistrer »</span>` : ""}`)
      + `<span class="agd-pousse"></span>${poseur() && !estVide() ? `<button data-a="pose" title="Ajouter à la page ouverte un agenda relié à ces dates">Mettre sur la page</button>` : ""}`;
  }
  const poseur = () => typeof NOUVEAUX !== "undefined" && (NOUVEAUX.agenda || NOUVEAUX["agenda:liste"]) || null;
  function parle(t, defait, plus) { mot = { t, defait, plus }; clearTimeout(horlogeMot); horlogeMot = setTimeout(() => { mot = null; if (R) pose(r$(".agd-pied"), piedHtml()); }, defait ? 9000 : 5000); if (R) pose(r$(".agd-pied"), piedHtml()); }

  /* ---------- petites fenêtres : calendrier, suggestions, états, menu, ajout sur un jour ---------- */
  function calHtml(m, o) {            // un petit mois ; o : { pris: Set, deja: Set, min }
    return `<div class="agd-cal" data-mois="${m}"><div class="agd-cal-t">${o.avant ? `<button data-a="${o.avant}" aria-label="Le mois d'avant">‹</button>` : "<i></i>"}<b>${nomMois(m)}</b>${o.apres ? `<button data-a="${o.apres}" aria-label="Le mois d'après">›</button>` : "<i></i>"}</div><div class="agd-cal-g">${["l", "m", "m", "j", "v", "s", "d"].map(x => `<i>${x}</i>`).join("")}${joursMois(m).map(j => j.slice(0, 7) !== m ? "<u></u>" : `<button data-jour="${j}" class="${[o.pris && o.pris.has(j) ? "on" : "", o.deja && o.deja.has(j) ? "deja" : "", j === A.auj() ? "auj" : "", o.min && j < o.min ? "avant" : ""].filter(Boolean).join(" ")}" title="${A.jourLong(j)}">${+j.slice(8)}</button>`).join("")}</div></div>`;
  }
  function popHtml() {
    const p = pop, a = A.lis();
    if (p.t === "cal") return calHtml(p.mois, { pris: new Set([p.v].filter(Boolean)), avant: "popAvant", apres: "popApres", min: p.min });
    if (p.t === "sugg") return p.l.map((x, i) => `<button class="agd-s${i === p.i ? " on" : ""}" data-s="${i}">${e_(x.t)}${x.s ? `<small>${e_(x.s)}</small>` : ""}</button>`).join("");
    if (p.t === "etat") return etatsHtml((A.trouveDate(p.id) || { x: {} }).x.etat || "", "etatPop");
    if (p.t === "encore") return `<b class="agd-pop-t">${A.jourLong(p.j)}</b>` + (parJour(montrees())[p.j] || []).map(([x]) => `<button class="agd-p" data-a="vaDate" data-id="${x.id}" style="--c:${e_(teinteDe(x))}">${x.h ? `<small>${A.heure(x.h)}</small> ` : ""}${e_(x.t)}</button>`).join("") + `<button class="lien" data-a="jourPlus" data-j="${p.j}">＋ Ajouter ce jour-là</button>`;
    if (p.t === "menu") return p.l.map((x, i) => x === "-" ? "<hr>" : `<button class="agd-s" data-menu="${i}"${x.non ? " disabled" : ""}>${e_(x.t)}${x.s ? `<small>${e_(x.s)}</small>` : ""}</button>`).join("");
    if (p.t === "ag") { const g = A.agDe(p.id); if (!g) return ""; const n = a.evs.filter(e => e.ag === g.id).length; return `<b class="agd-pop-t">Agenda</b><input type="text" data-k="g.nom" value="${e_(g.nom)}" aria-label="Nom de l'agenda"><div class="agd-teintes">${A.COULEURS.map(c => `<button data-a="agTeinte" data-c="${c}" style="--c:${c}"${g.c === c ? ' class="on"' : ""} aria-label="Couleur ${c}"></button>`).join("")}<input type="color" data-k="g.c" value="${/^#[0-9a-f]{6}$/i.test(g.c || "") ? g.c : A.COULEURS[0]}" aria-label="Une autre couleur"></div><p class="agd-sous">${n ? `${n} événement${s_(n)}` : "Aucun événement"}</p>${a.ags.length > 1 ? `<button data-a="agOte">Supprimer${n ? `, et ranger ses événements dans « ${e_(a.ags.find(y => y.id !== g.id).nom)} »` : ""}</button>` : ""}`; }
    if (p.t === "jour") {             // un clic sur un jour du mois : quel événement ?
      const w = A.mots(p.q || "").split(" ").filter(Boolean), l = habitudes().filter(y => !w.length || w.every(z => (" " + A.mots(y.e.t)).includes(" " + z))).slice(0, 7);
      return `<b class="agd-pop-t">${A.jourLong(p.j)}</b><input type="text" data-champ="jourQ" value="${e_(p.q || "")}" placeholder="Quel événement ? « 20h Cabaret, Théâtricul »" autocomplete="off" aria-label="Quel événement">${l.map((y, i) => { const c = commeVoisine(y.e, p.j); return `<button class="agd-s${i === p.i ? " on" : ""}" data-a="jourEv" data-ev="${y.e.id}"><i class="agd-c" style="--c:${e_(teinteDe(y.e))}"></i>${e_(y.e.t || "Sans titre")}<small>${e_([c.h && A.heure(c.h), c.l && (A.lieuDe(c.l) || {}).nom].filter(Boolean).join(", "))}</small></button>`; }).join("")}${w.length ? `<button class="agd-s${p.i === l.length ? " on" : ""}" data-a="jourNeuf">＋ Ajouter « ${e_(p.q)} »</button>` : `<button class="agd-s" data-a="evNeuf" data-j="${p.j}">＋ Nouvel événement</button>`}`;
    }
    return "";
  }
  const habitudes = () => { const t = A.auj(); return A.lis().evs.map(e => ({ e, v: e.dates.reduce((m, x) => Math.min(m, Math.abs(A.ecart(t, x.d))), 9999) })).sort((x, y) => x.v - y.v); };      // les événements dont les dates sont les plus proches d'aujourd'hui d'abord
  function commeVoisine(e, j) {       // l'heure et le lieu de la date la plus proche, si l'événement a ses habitudes
    let b = null, v = 1e9; e.dates.forEach(x => { const n = Math.abs(A.ecart(j, x.d)); if (n < v) { v = n; b = x; } });
    return b ? { h: b.h, h2: b.h2, l: v <= 10 ? b.l : "" } : {};
  }
  function peintPop() {
    let z = r$(".agd-pop"); if (!pop) { if (z) z.remove(); return; }
    if (!z) { z = D_().createElement("div"); r$(".agd-tout").appendChild(z); }
    z.className = "agd-pop p-" + pop.t; pose(z, popHtml());
    const b = r$(".agd-tout").getBoundingClientRect(), w = z.offsetWidth, h = z.offsetHeight, a = pop.ancre;
    z.style.left = Math.max(6, Math.min(b.width - w - 6, a.left - b.left)) + "px";
    z.style.top = Math.max(6, a.bottom - b.top + h + 8 > b.height && a.top - b.top > h + 8 ? a.top - b.top - h - 4 : Math.min(b.height - h - 6, a.bottom - b.top + 4)) + "px";
    if (pop.large) z.style.minWidth = pop.large + "px"; else z.style.minWidth = "";
  }
  const ancreDe = e => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width }; };
  function ouvrePop(o, e) { pop = Object.assign({ ancre: ancreDe(e) }, o); peintPop(); }
  function fermePop() { if (pop) { pop = null; peintPop(); } }

  /* les propositions sous une case : le carnet de lieux, les heures habituelles, les genres déjà écrits… */
  function propositions(sorte, v) {
    const a = A.lis(), w = A.mots(v), compte = (l, k) => { const n = {}; l.forEach(x => { const y = (x[k] || "").trim(); if (y) n[y] = (n[y] || 0) + 1; }); return Object.keys(n).sort((x, y) => n[y] - n[x]); }, dates = () => [].concat(...a.evs.map(e => e.dates));
    const bon = t => !w || (" " + A.mots(t)).includes(" " + w), der = {}; if (sorte === "lieux") a.evs.forEach(e => e.dates.forEach(x => { const l = x.l || e.l; if (l && !(der[l] > x.d)) der[l] = x.d; }));
    const l = sorte === "lieux" ? a.lieux.map(x => ({ t: [x.nom, x.ville].filter(Boolean).join(", "), s: x.adr || "", v: x.id })).filter(x => bon(x.t)).sort((x, y) => (der[x.v] || "") > (der[y.v] || "") ? -1 : (der[x.v] || "") < (der[y.v] || "") ? 1 : 0)      // ceux où l'on joue, ou vient de jouer, d'abord
      : sorte === "heures" ? [...new Set(compte(dates(), "h").concat(["20:00", "18:00", "16:00", "14:00", "11:00"]))].slice(0, 7).map(h => ({ t: A.heure(h) })).filter(x => !v || x.t.startsWith(v.trim()) && x.t !== v.trim())
        : (sorte === "cats" ? compte(a.evs, "cat").concat(["Cirque", "Théâtre", "Concert", "Atelier", "Stage"]) : sorte === "cies" ? compte(a.evs, "cie") : sorte === "ages" ? compte(a.evs, "age").concat(["Tout public", "Dès 6 ans"]) : sorte === "cadres" ? compte(dates(), "cadre").concat(["Première", "Sortie de résidence"]) : sorte === "villes" ? compte(a.lieux, "ville") : sorte === "pays" ? compte(a.lieux, "pays").concat(["Suisse", "France", "Belgique"]) : []).filter((x, i, y) => y.indexOf(x) === i && bon(x)).map(t => ({ t }));
    return l.filter(x => A.mots(x.t) !== w || sorte === "heures").slice(0, sorte === "lieux" ? 40 : 8);
  }
  function propose(c, tout_) {        // tout_ : on vient d'y entrer, tout se propose ; sinon ce qui va avec ce qu'on tape
    const l = propositions(c.dataset.sugg, tout_ ? "" : c.value); if (!l.length) { if (pop && pop.t === "sugg") fermePop(); return; }
    pop = { t: "sugg", l, i: -1, k: c.dataset.k || c.dataset.champ, ancre: ancreDe(c), large: c.offsetWidth }; peintPop();
  }
  function prendSugg(i) {
    const p = pop, x = p && p.l[i]; if (!x) return; const c = R.querySelector(`[data-k="${p.k}"],[data-champ="${p.k}"]`); fermePop(); if (!c) return;
    c.value = x.t; if (c.dataset.champ) { champLibre(c.dataset.champ, c.value); c.focus(); return; }
    ecrit(p.k, x.t, true, x.v); tape = null;
  }

  /* ---------- deux grands panneaux : plusieurs dates d'un coup, et l'import ---------- */
  function peintGrand() {
    let z = r$(".agd-grand"); if (!grand) { if (z) z.remove(); return; }
    if (!z) { z = D_().createElement("div"); z.className = "agd-grand"; z.innerHTML = "<div></div>"; r$(".agd-tout").appendChild(z); }
    pose(z.firstChild, grand.t === "dates" ? datesHtml() : importHtml());
  }
  function datesHtml() {
    const g = grand, e = A.evDe(g.ev); if (!e) return ""; const m2 = moisPlus(g.mois, 1), deja_ = new Set(), n = g.jours.size, hs = heuresDe(g.h), nb = n * Math.max(1, hs.length), R_ = g.rep;
    e.dates.forEach(x => { for (let i = 0, k = A.ecart(x.d, A.finDe(x)); i <= Math.min(k, 60); i++) deja_.add(A.plus(x.d, i)); });
    return `<div class="agd-g-t"><b>Des dates pour « ${e_(e.t)} »</b><button data-a="grandFerme" aria-label="Fermer">✕</button></div>
      <p class="petit">Clique les jours, ou glisse pour en prendre plusieurs. Les jours soulignés ont déjà une date.</p>
      <div class="agd-cals">${calHtml(g.mois, { pris: g.jours, deja: deja_, avant: "calAvant" })}${calHtml(m2, { pris: g.jours, deja: deja_, apres: "calApres" })}</div>
      <div class="agd-rep"><span>Ou répéter</span><select data-champ="rep.chaque"><option value="semaine"${R_.chaque === "semaine" && R_.pas === 1 ? " selected" : ""}>chaque semaine</option><option value="semaine2"${R_.pas === 2 ? " selected" : ""}>une semaine sur deux</option><option value="jour"${R_.chaque === "jour" ? " selected" : ""}>chaque jour</option><option value="mois"${R_.chaque === "mois" ? " selected" : ""}>chaque mois, le même jour</option></select>
        ${R_.chaque === "semaine" ? `<span class="agd-js">${[1, 2, 3, 4, 5, 6, 0].map(i => `<button data-a="repJour" data-i="${i}"${R_.jours.includes(i) ? ' class="on"' : ""} title="${A.JOURS[i]}">${A.JOURS[i][0]}</button>`).join("")}</span>` : ""}
        <span>du</span><input type="text" data-champ="rep.de" value="${e_(R_.de)}" size="10" aria-label="À partir du"><span>au</span><input type="text" data-champ="rep.a" value="${e_(R_.a)}" size="10" placeholder="30 juin" aria-label="Jusqu'au"><button data-a="repCoche">Cocher ces jours</button></div>
      <div class="agd-2">${`<label class="agd-ch"><span>Heure, ou plusieurs</span><input type="text" data-champ="dates.h" value="${e_(g.h)}" placeholder="20h ou 14h et 20h"></label>`}${`<label class="agd-ch"><span>Lieu</span><input type="text" data-champ="dates.lieu" data-sugg="lieux" autocomplete="off" value="${e_(g.lieu)}" placeholder="Lieu à confirmer"></label>`}</div>
      <p class="agd-sous agd-resume">${n ? [...g.jours].sort().slice(0, 9).map(j => A.jourCourt(j)).join(", ") + (n > 9 ? ` et ${n - 9} autres` : "") : "Aucun jour choisi."}</p>
      <div class="agd-gestes"><button data-a="calVide"${n ? "" : " disabled"}>Tout décocher</button><button class="fort" data-a="datesAjoute"${n ? "" : " disabled"}>${n ? `Ajouter ${nb > 1 ? nb + " dates" : "la date"}` : "Ajouter"}</button></div>`;
  }
  const heuresDe = t => A.litLigne("1.1.2030 " + (t || "").replace(/[,;]/g, " et ")).heures;
  function ouvreDates(id) {
    const e = A.evDe(id); if (!e) return; const t = A.auj(), der = e.dates.filter(x => x.d >= t).pop() || e.dates[e.dates.length - 1], l = der && A.lieuDe(der.l), de = der && der.d >= t ? der.d : t;
    grand = { t: "dates", ev: id, mois: de.slice(0, 7), jours: new Set(), h: der ? A.heure(der.h) : "", lieu: l && der.d >= t ? [l.nom, l.ville].filter(Boolean).join(", ") : "", rep: { chaque: "semaine", pas: 1, jours: [der ? A.deIso(der.d).getDay() : 5], de: A.libelle({ d: de }), a: "" } };
    repeint();
  }
  function importHtml() {
    const g = grand, p = g.props, ok = p ? p.filter((x, i) => !x.rate && !g.sauf.has(i)) : [], rates = p ? p.filter(x => x.rate) : [], ags = A.lis().ags;
    return `<div class="agd-g-t"><b>Importer des dates</b><button data-a="grandFerme" aria-label="Fermer">✕</button></div>
      <p class="petit">Colle une liste ou un tableau, une date par ligne, ou choisis un fichier : .ics (Google Agenda, Calendrier d'Apple, Outlook) ou .csv (Excel, Numbers, Google Sheets). Tu vois ce qui a été compris avant d'ajouter.</p>
      <textarea data-champ="imp" rows="${p && p.length ? 3 : 8}" placeholder="12 mars 2027 20h, Des pâtes au seum, Théâtricul, Chêne-Bourg&#10;13 mars 2027 20h, Des pâtes au seum, Théâtricul, Chêne-Bourg">${e_(g.fichier ? "" : g.texte)}</textarea>
      <div class="agd-gestes un"><button data-a="impFichier">Choisir un fichier…</button>${g.fichier ? `<span class="agd-doux">${e_(g.fichier)}</span>` : ""}</div>
      ${p ? `<div class="agd-imp">${p.map((x, i) => x.rate ? "" : `<label class="${g.sauf.has(i) ? "non" : ""}"><input type="checkbox" data-champ="imp.${i}"${g.sauf.has(i) ? "" : " checked"}><b>${A.jours(x)}</b><span>${A.heure(x.h) || "–"}</span><span class="agd-t"><b>${e_(x.t || "Sans titre")}</b><small>${e_(ouDe(x))}</small></span>${x.deja ? "<em>déjà là</em>" : x.ev ? "" : `<em class="neuf">nouveau</em>`}</label>`).join("")}</div>${rates.length ? `<details class="agd-pa"><summary>${rates.length} ligne${s_(rates.length)} pas comprise${s_(rates.length)} : il y manque un jour</summary>${rates.map(x => `<p>${e_(x.texte)}</p>`).join("")}</details>` : ""}` : ""}
      <div class="agd-gestes">${ags.length > 1 ? `<label class="agd-doux">Les nouveaux événements vont dans <select data-champ="impAg">${ags.map(y => `<option value="${y.id}"${g.ag === y.id ? " selected" : ""}>${e_(y.nom)}</option>`).join("")}</select></label>` : ""}<button class="fort" data-a="impAjoute"${ok.length ? "" : " disabled"}>${ok.length ? `Ajouter ${ok.length > 1 ? ok.length + " dates" : "la date"}` : "Ajouter"}</button></div>`;
  }
  function ouvreImport(texte, fichier) { grand = { t: "import", texte: "", fichier: "", props: null, sauf: new Set(), ag: (A.lis().ags[0] || {}).id || "" }; if (texte) litImport(texte, fichier); repeint(); }
  function litImport(t, fichier) {
    const g = grand; g.texte = t; g.fichier = fichier || ""; g.sauf = new Set();
    g.props = !t.trim() ? null : /BEGIN:VCALENDAR|BEGIN:VEVENT/i.test(t) ? A.litIcs(t) : A.litTexte(t);
    if (g.props) g.props.forEach((x, i) => { if (!x.rate && A.deja(x)) { x.deja = true; g.sauf.add(i); } });
    if (g.props && !g.props.length) parle(fichier ? "Ce fichier n'a aucune date" : "Aucune date comprise");
  }
  async function litFichier(f) { const b = await f.arrayBuffer(); let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { t = new TextDecoder("windows-1252").decode(b); } ouvreImport(t.replace(/^\ufeff/, ""), f.name); }

  /* ---------- écrire ce qu'on tape ---------- */
  const DIRECTS = /^(e\.(t|st|cat|cie|age|prix|txt|long|distrib|alt)|x\.(cadre|note|prix)|l\.(nom|adr|ville|pays|plan|note)|r\.u|g\.nom)$/;      // écrits à chaque lettre ; les autres une fois la case finie
  function litJour(v, autour) { const r = A.litLigne(v, autour ? { auj: A.plus(A.auj(), 0) } : null).jours[0]; return r || null; }
  function ecrit(k, v, fini, id) {    // k : la case ; id : la ligne du carnet choisie dans les propositions
    const s = surQuoi(), [o, c] = k.split("."), xi = s.x && s.x.id, ei = s.e && s.e.id, li = s.l && s.l.id, ids = s.plusieurs ? s.plusieurs.map(x => x.id) : [];
    const surDate = (fn, cle_) => A.change(a => { const t = A.trouveDate(xi, a); return t ? fn(t.x, a, t.e) : false; }, cle_), sansLab = x => { delete x.lab; delete x.plc; };
    if (k === "g.nom" || k === "g.c") { const g = pop && pop.id; return A.change(a => { const y = A.agDe(g, a); if (!y) return false; y[c] = v; }, k + g); }
    if (o === "l" && c !== "fusion") return A.change(a => { const l = A.lieuDe(li, a); if (!l) return false; l[c] = c === "cap" ? +v.replace(/\D/g, "") || "" : v; }, k + li);
    if (k === "l.fusion") { if (!v) return; const n = A.lieuDe(v); A.change(a => { a.evs.forEach(e => { if (e.l === li) e.l = v; e.dates.forEach(x => { if (x.l === li) x.l = v; }); }); const d = A.lieuDe(v, a), b = A.lieuDe(li, a); ["adr", "ville", "pays", "plan", "note"].forEach(y => { if (!d[y] && b[y]) d[y] = b[y]; }); a.lieux = a.lieux.filter(l => l.id !== li); }); sur = { lieu: v }; parle(`Réuni à « ${n.nom || n.ville} »`, true); return tantot(); }
    if (o === "e" && DIRECTS.test(k)) return A.change(a => { const e = A.evDe(ei, a); if (!e) return false; e[c] = fini && c === "t" && !v.trim() ? "Sans titre" : v; }, k + ei);
    if (k === "e.cache") return A.change(a => { A.evDe(ei, a).cache = v ? 1 : 0; });
    if (k === "e.ag") return A.change(a => { A.evDe(ei, a).ag = v; });
    if (k === "e.page") { if (v === "?") { sur = Object.assign({}, sur, { autre: ei }); if (!sur.ev) sur.ev = ei; return tantot(); } if (sur) delete sur.autre; return A.change(a => { A.evDe(ei, a).href = v; }); }
    if (k === "e.href") { const u = v.trim(); return A.change(a => { A.evDe(ei, a).href = !u || /^(https?:\/\/|mailto:|tel:|#)/i.test(u) || /^[\w-]+\.html/.test(u) ? u : "https://" + u; }); }
    if (k === "e.duree") { const n = A.litDuree(v); if (v.trim() && !n) return rate(k, "Écrire « 50 min » ou « 1h10 »"); return A.change(a => { A.evDe(ei, a).duree = n; }); }
    if (o === "r") {
      const seule = !!(s.x && s.x.resa && s.x.resa.m);
      if (c === "seule") return surDate((x, a, e) => { if (v) x.resa = Object.assign({ m: "non" }, e.resa); else delete x.resa; });
      return A.change(a => { const q_ = seule ? A.trouveDate(xi, a).x : A.evDe(ei, a); q_.resa = Object.assign({}, q_.resa, { [c]: v.trim() }); }, k + (seule ? xi : ei));
    }
    if (k === "x.cache") return surDate(x => { x.cache = v ? 1 : 0; });
    if (o === "x" && DIRECTS.test(k)) return surDate(x => { x[c] = v; if (c === "cadre") delete x.plc; }, k + xi);
    if (k === "x.d") { const r = litJour(v); if (!r) return rate(k, "Écrire un jour : « 12 mars », « 12.3.2027 », « samedi »"); return surDate(x => { const n = x.d2 ? A.ecart(x.d, x.d2) : 0; x.d = r.d; x.d2 = r.d2 || (n ? A.plus(r.d, n) : ""); delete x.lab; }); }
    if (k === "x.d2") { if (!v.trim()) return surDate(x => { delete x.d2; delete x.lab; }); const r = A.litLigne(v, { auj: s.x.d }).jours[0]; if (!r || r.d < s.x.d || (!/\d{4}/.test(v) && A.ecart(s.x.d, r.d) > 300)) return rate(k, r ? "Le dernier jour vient après le premier" : "Écrire un jour : « 14 mars »"); return surDate(x => { x.d2 = r.d; delete x.lab; }); }
    if (k === "x.h" || k === "x.h2") { const r = heuresDe(v)[0], h = r ? r.h : A.litHeure(v); if (v.trim() && !h) return rate(k, "Écrire une heure : « 20h », « 20h30 »"); return surDate(x => { if (c === "h" && r && r.h2) x.h2 = r.h2; x[c] = h; delete x.lab; }); }
    if (k === "x.lieu") return surDate((x, a) => { x.l = id || lieuEcrit(a, v); sansLab(x); });
    if (o === "p") {
      const tous = fn => A.change(a => { ids.forEach(i => { const t = A.trouveDate(i, a); if (t) fn(t.x, a); }); });
      if (c === "h") { const h = A.litHeure(v) || (heuresDe(v)[0] || {}).h; if (v.trim() && !h) return rate(k, "Écrire une heure : « 20h »"); return tous(x => { x.h = h; delete x.lab; }); }
      if (c === "lieu") { if (!v.trim() && !id) return; return tous((x, a) => { x.l = id || lieuEcrit(a, v); sansLab(x); }); }
      if (c === "cache") return tous(x => { x.cache = v ? 1 : 0; });
      if (c === "decale") { const m = /^\s*([+-]?\s*\d+)\s*(s|sem|semaines?|m|mois)?/i.exec(v); if (!m) return v.trim() ? rate(k, "Écrire un nombre de jours : « 7 », « -1 », « 2 semaines »") : 0; const n = +m[1].replace(/\s/g, "") * (/^s/i.test(m[2] || "") ? 7 : 1); if (/^m/i.test(m[2] || "")) tous(x => { const d = A.ecart(x.d, moisApresJour(x.d, n)); bougeDe(x, d); }); else tous(x => bougeDe(x, n)); parle(`${ids.length} dates décalées`, true); return tantot(); }
    }
  }
  const moisApresJour = (d, n) => { const [a, m, j] = d.split("-").map(Number), q_ = new Date(a, m - 1 + n, 1, 12), der = new Date(q_.getFullYear(), q_.getMonth() + 1, 0, 12).getDate(); return A.vrai(q_.getFullYear(), q_.getMonth() + 1, Math.min(j, der)); };
  const bougeDe = (x, n) => { x.d = A.plus(x.d, n); if (x.d2) x.d2 = A.plus(x.d2, n); delete x.lab; };
  function lieuEcrit(a, v) { const [nom, ...v2] = String(v || "").split(/\s*,\s*/); return A.lieuNeuf(a, { lieu: nom, ville: v2.join(", ") }); }
  function rate(k, t) { const c = R.querySelector(`[data-k="${k}"]`); parle(t); if (c) { c.closest("label").classList.add("mal"); setTimeout(() => { const z = r$(".agd-fiche"); if (z) { z.__h = ""; repeint(); } }, 1600); } return false; }
  function champLibre(k, v, fini) {   // les cases de la fenêtre elle-même, qui n'écrivent pas dans l'agenda
    if (k === "q") { q = v; pose(r$(".agd-corps"), corpsHtml()); if (fini) tantot(); }
    else if (k === "vite") { vite = v; peintLu(); }
    else if (k === "jourQ") { if (pop) { pop.q = v; pop.i = A.mots(v) ? 0 : -1; peintPop(); } }
    else if (k === "imp") { clearTimeout(champLibre.t); champLibre.t = setTimeout(() => { if (grand && grand.t === "import") { litImport(v); peintGrand(); } }, fini ? 0 : 350); }
    else if (k === "impAg") grand.ag = v;
    else if (/^imp\.\d/.test(k)) { const i = +k.slice(4); if (v) grand.sauf.delete(i); else grand.sauf.add(i); peintGrand(); }
    else if (k === "dates.h") { grand.h = v; if (fini) tantot(); } else if (k === "dates.lieu") grand.lieu = v;
    else if (k === "rep.chaque") { grand.rep.chaque = v.replace("2", ""); grand.rep.pas = v === "semaine2" ? 2 : 1; peintGrand(); } else if (k === "rep.de" || k === "rep.a") grand.rep[k.slice(4)] = v;
  }

  /* ---------- les gestes ---------- */
  function choisit(ids, o) { o = o || {}; choix = ids; sur = null; if (ids.length) ancre = ids[ids.length - 1]; if (ids.length === 1 && V.onglet !== "date" && !o.reste) { V.onglet = "date"; noteVue(); } repeint(); if (ids.length && !o.sansVoir) enVue(ids[ids.length - 1]); }
  function enVue(id) { const e = r$(`.agd-corps [data-id="${id}"]`); if (e) e.scrollIntoView({ block: "nearest" }); }
  function ote(ids) {
    if (!ids.length) return; const g = gensEn(ids), ou = ids.find(gensDe), l = montrees().map(x => x.id), i = Math.min(...ids.map(x => l.indexOf(x)).filter(x => x >= 0)), reste = l.filter(x => !ids.includes(x));
    if (!A.change(a => { a.evs.forEach(e => { e.dates = e.dates.filter(x => !ids.includes(x.id)); }); })) return;
    choisit(reste[i] ? [reste[i]] : reste[i - 1] ? [reste[i - 1]] : [], { sansVoir: true }); parle((ids.length > 1 ? `${ids.length} dates supprimées` : "Date supprimée") + (g ? `, où il y avait ${g} réservation${s_(g)}` : ""), true, g ? ["Les voir", "resas", ou] : null);
  }
  function double(ids, n) {
    const faits = []; if (!A.change(a => { ids.forEach(i => { const t = A.trouveDate(i, a); if (!t) return; const x = copie(t.x); x.id = A.neufId("d", a); delete x.etat; bougeDe(x, n == null ? 7 : n); t.e.dates.push(x); faits.push(x.id); }); return faits.length > 0; })) return;
    choisit(faits); parle(faits.length > 1 ? `${faits.length} dates ajoutées, une semaine plus tard` : `Ajoutée le ${A.jourLong(A.trouveDate(faits[0]).x.d)}`, true);
  }
  function ajouteProps(p, ag) {
    const neufs = p.filter(x => !A.deja(x)); if (!neufs.length) { parle(p.length > 1 ? "Ces dates y sont déjà" : "Cette date y est déjà"); return []; }
    const f = A.ajoute(neufs, ag); if (!f.length) return f;
    const d = A.trouveDate(f[0]).x.d; if (V.vue === "mois") mois = d.slice(0, 7); if (V.vue === "lieux" || (V.vue === "evs" && f.length)) V.vue = "liste"; if (A.auj() > A.finDe(A.trouveDate(f[0]).x)) V.passees = true;
    q = ""; manque = ""; choisit([f[0]]); parle(f.length > 1 ? `${f.length} dates ajoutées` : `Ajoutée le ${A.jourLong(d)}`, true); return f;
  }
  const nomFichier = () => A.mots(((typeof reglagesSite === "function" && reglagesSite().nom) || "agenda")).replace(/ /g, "-") || "agenda";
  function telecharge(t, nom, type) { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([t], { type })); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  async function copieMots(t) { const W = D_().defaultView; try { await W.navigator.clipboard.writeText(t); } catch (e) { const z = D_().createElement("textarea"); z.value = t; z.style.cssText = "position:fixed;opacity:0"; R.appendChild(z); z.select(); D_().execCommand("copy"); z.remove(); foyer(); } }
  const aExporter = () => choix.length > 1 ? choisies() : montrees().filter(x => A.finDe(x) >= A.auj());
  const GESTES = {
    annule: () => { const t = A.annule(); if (t) { parle(t); repeint(); } }, refait: () => { const t = A.refait(); if (t) { parle(t); repeint(); } },      // la dernière chose faite sur le site, ici ou ailleurs (fil.js)
    videQ: () => { q = ""; repeint(); const c = r$("[data-champ=q]"); if (c) c.focus(); },
    manque: b => { manque = manque === b.dataset.m ? "" : b.dataset.m; V.vue = V.vue === "mois" ? "mois" : "liste"; repeint(); },
    passees: () => { V.passees = !V.passees; noteVue(); repeint(); },
    auMois: b => { mois = b.dataset.m; V.vue = "mois"; noteVue(); repeint(); }, moisAvant: () => { mois = moisPlus(mois, -1); repeint(); }, moisApres: () => { mois = moisPlus(mois, 1); repeint(); }, moisAuj: () => { mois = A.auj().slice(0, 7); repeint(); }, anAvant: () => { mois = moisPlus(mois, -12); repeint(); }, anApres: () => { mois = moisPlus(mois, 12); repeint(); },
    vite: () => { const l = luVite(); if (!l || !l.p.length || !l.p[0].t) return; if (ajouteProps(l.p).length) { vite = ""; peintLu(); const c = r$("[data-champ=vite]"); if (c) c.focus(); } },
    ferme: () => { choix = []; sur = null; repeint(); foyer(); },
    etat: b => { const ids = choix.slice(); metEtat(ids, b.dataset.e); }, etatPop: b => { const i = pop.id; fermePop(); metEtat([i], b.dataset.e); }, etatLigne: b => ouvrePop({ t: "etat", id: b.closest("[data-id]").dataset.id }, b),
    doubleLigne: b => double([b.closest("[data-id]").dataset.id]), oteLigne: b => { const i = b.closest("[data-id]").dataset.id; ote(choix.includes(i) ? choix.slice() : [i]); }, double: () => double(choix.slice()), ote: () => ote(choix.slice()),
    vaDate: b => { const i = b.dataset.id; fermePop(); const x = A.trouveDate(i).x; if (V.vue === "evs" || V.vue === "lieux") V.vue = "liste"; if (V.vue === "mois") mois = x.d.slice(0, 7); else if (A.finDe(x) < A.auj()) V.passees = true; choisit([i]); },
    image: () => { const s = surQuoi(), i = s.e.id; choisirPhoto((src, m) => { A.change(a => { const e = A.evDe(i, a); e.img = src; if (m && m.alt && !e.alt) e.alt = m.alt; }); if (R) { repeint(); R.ownerDocument.defaultView.focus(); } }); },
    imageOte: () => { const i = surQuoi().e.id; A.change(a => { delete A.evDe(i, a).img; }); parle("Image retirée", true); },
    plus: () => { V.plus = !V.plus; noteVue(); repeint(); },
    ficheLieu: () => { const s = surQuoi(); sur = { lieu: s.x.l || s.e.l }; choix = []; repeint(); const c = r$('[data-k="l.adr"]'); if (c) c.focus(); },
    lieuPartout: () => { const s = surQuoi(), l = s.x.l || s.e.l; A.change(a => { A.evDe(s.e.id, a).dates.forEach(y => { if (!y.l && !y.plc && A.finDe(y) >= A.auj()) { y.l = l; } }); }); parle("Lieu mis partout", true); repeint(); },
    sansLab: () => { const i = choix[0]; A.change(a => { const t = A.trouveDate(i, a); delete t.x.lab; delete t.x.plc; }); repeint(); },
    evNeuf: b => { const j = b.dataset.j; fermePop(); let id = "", d = ""; A.change(a => { id = A.neufId("e", a); const e = { id, ag: A.agendaOffice(a), t: "Nouvel événement", dates: [] }; if (j) { d = A.neufId("d", a); e.dates.push({ id: d, d: j }); } a.evs.push(e); }); V.onglet = "ev"; if (d) { choix = [d]; sur = null; } else { V.vue = V.vue === "mois" || V.vue === "liste" ? "evs" : V.vue; sur = { ev: id }; choix = []; } noteVue(); repeint(); const c = r$('[data-k="e.t"]'); if (c) { c.focus(); c.select(); } },
    evDouble: () => { const i = surQuoi().e.id; let n = ""; A.change(a => { const e = copie(A.evDe(i, a)); e.id = n = A.neufId("e", a); e.t += " (copie)"; e.dates = []; delete e.slug; a.evs.push(e); }); sur = { ev: n }; choix = []; repeint(); parle("Événement dupliqué, sans ses dates", true); },
    evOte: () => { const e = surQuoi().e, ids = e.dates.map(x => x.id), g = gensEn(ids); A.change(a => { a.evs = a.evs.filter(x => x.id !== e.id); }); choix = []; sur = null; repeint(); parle(`« ${e.t} » supprimé${ids.length ? `, avec ${ids.length > 1 ? `ses ${ids.length} dates` : "sa date"}` : ""}${g ? ` et ${g} réservation${s_(g)}` : ""}`, true, g ? ["Les voir", "resas", ids.find(gensDe)] : null); },
    resas: b => ouvreReservations(b.dataset.id),
    lieuNeuf: () => { let id = ""; A.change(a => { id = A.neufId("l", a); a.lieux.push({ id, nom: "Nouveau lieu" }); }); sur = { lieu: id }; choix = []; repeint(); const c = r$('[data-k="l.nom"]'); if (c) { c.focus(); c.select(); } },
    lieuOte: () => { const l = surQuoi().l; A.change(a => { a.lieux = a.lieux.filter(x => x.id !== l.id); a.evs.forEach(e => { if (e.l === l.id) delete e.l; e.dates.forEach(x => { if (x.l === l.id) { delete x.l; delete x.plc; } }); }); }); sur = null; repeint(); parle(`« ${l.nom || l.ville} » supprimé`, true); },
    mode: b => { const s = surQuoi(), m = b.dataset.m, seule = !!(s.x && s.x.resa && s.x.resa.m); A.change(a => { const o = seule ? A.trouveDate(s.x.id, a).x : A.evDe(s.e.id, a), r = Object.assign({}, o.resa); if (r.m !== m) delete r.u; r.m = m || (seule ? "non" : ""); o.resa = r; }); repeint(); const c = r$('[data-k="r.u"]'); if (c) c.focus(); },
    montreAg: (b, ev) => { const i = b.dataset.ag, l = A.lis().ags.map(g => g.id); V.sans = ev && ev.altKey ? (V.sans.length === l.length - 1 && !V.sans.includes(i) ? [] : l.filter(x => x !== i)) : V.sans.includes(i) ? V.sans.filter(x => x !== i) : V.sans.concat(i); noteVue(); repeint(); },
    regleAg: b => { ouvrePop({ t: "ag", id: b.dataset.ag }, b); const c = r$('[data-k="g.nom"]'); if (c) c.select(); },
    agNeuf: () => { let id = ""; A.change(a => { A.agendaOffice(a); id = A.neufId("a", a); a.ags.push({ id, nom: "Nouvel agenda", c: A.COULEURS.find(c => !a.ags.some(g => g.c === c)) || A.COULEURS[0] }); }); repeint(); const b = r$(`[data-a=regleAg][data-ag="${id}"]`); if (b) GESTES.regleAg(b); },
    agTeinte: b => { const i = pop.id; A.change(a => { A.agDe(i, a).c = b.dataset.c; }); repeint(); },
    agOte: () => { const i = pop.id, g = A.agDe(i); fermePop(); A.change(a => { const o = a.ags.find(x => x.id !== i); if (!o) return false; a.evs.forEach(e => { if (e.ag === i) e.ag = o.id; }); a.ags = a.ags.filter(x => x.id !== i); }); V.sans = V.sans.filter(x => x !== i); repeint(); parle(`Agenda « ${g.nom} » supprimé, ses événements restent`, true); },
    popAvant: () => { pop.mois = moisPlus(pop.mois, -1); peintPop(); }, popApres: () => { pop.mois = moisPlus(pop.mois, 1); peintPop(); },
    encore: b => ouvrePop({ t: "encore", j: b.dataset.j }, b), jourPlus: b => { const c = r$(`.agd-case[data-j="${b.dataset.j}"]`); ouvreJour(b.dataset.j, c || b); },
    jourEv: b => { const j = pop.j, e = A.evDe(b.dataset.ev), c = commeVoisine(e, j); fermePop(); ajouteProps([{ d: j, h: c.h, h2: c.h2, ev: e.id, t: e.t, l: c.l }]); foyer(); },
    jourNeuf: () => { const j = pop.j, v = pop.q || ""; const r = A.litLigne(v); r.jours = [{ d: j }]; const p = A.etale(r); fermePop(); if (p[0].t) ajouteProps(p); foyer(); },
    plusDates: b => { const s = surQuoi(); ouvreDates(b.dataset.ev || (s.e && s.e.id)); },
    grandFerme: () => { grand = null; peintGrand(); foyer(); }, calAvant: () => { grand.mois = moisPlus(grand.mois, -1); peintGrand(); }, calApres: () => { grand.mois = moisPlus(grand.mois, 1); peintGrand(); }, calVide: () => { grand.jours.clear(); peintGrand(); },
    repJour: b => { const i = +b.dataset.i, l = grand.rep.jours; grand.rep.jours = l.includes(i) ? l.filter(x => x !== i) : l.concat(i); peintGrand(); },
    repCoche: () => {
      const r = grand.rep, de = litJour(r.de), a = r.a.trim() ? A.litLigne(r.a, { auj: de ? de.d : A.auj() }).jours[0] : null; if (!de || !a || a.d < de.d) return parle("Dire jusqu'à quand : « 30 juin »");
      if (r.chaque === "semaine" && !r.jours.length) return parle("Choisir au moins un jour de la semaine");
      const l = A.repete({ de: de.d, a: a.d, chaque: r.chaque, pas: r.pas, jours: r.chaque === "semaine" ? r.jours : [] }); l.forEach(j => grand.jours.add(j)); if (l.length) grand.mois = l[0].slice(0, 7); peintGrand(); parle(l.length ? `${l.length} jour${s_(l.length)} coché${s_(l.length)}` : "Aucun jour ne correspond");
    },
    datesAjoute: () => {
      const g = grand, e = A.evDe(g.ev), hs = heuresDe(g.h), une = A.litHeure(g.h), l = g.lieu.trim() ? g.lieu.split(/\s*,\s*/) : []; if (g.h.trim() && !hs.length && !une) return parle("Écrire l'heure comme « 20h », ou « 14h et 20h »");
      const p = []; [...g.jours].sort().forEach(d => (hs.length ? hs : [{ h: une }]).forEach(h => p.push(Object.assign({ d, ev: e.id, t: e.t, lieu: l[0] || "", ville: l.slice(1).join(", ") }, h)))); grand = null; ajouteProps(p); foyer();
    },
    importe: () => ouvreImport(), impFichier: () => { const i = D_().createElement("input"); i.type = "file"; i.accept = ".ics,.csv,.tsv,.txt,text/calendar,text/csv,text/plain"; i.onchange = () => { if (i.files[0]) litFichier(i.files[0]); }; i.click(); },
    impAjoute: () => { const g = grand, p = g.props.filter((x, i) => !x.rate && !g.sauf.has(i)); grand = null; const f = A.ajoute(p, g.ag); q = ""; manque = ""; if (f.length) { const l = f.map(i => A.trouveDate(i).x), t = A.auj(); if (l.every(x => A.finDe(x) < t)) V.passees = true; if (V.vue === "mois") mois = l[0].d.slice(0, 7); choisit([f[0]]); parle(`${f.length} date${s_(f.length)} ajoutée${s_(f.length)}`, true); } },
    reprend: () => { const n = A.reprendSite().length; V.vue = "liste"; repeint(); parle(`${n} dates reprises du site. Ses pages suivront désormais cet agenda.`, true); },
    copieListe: async () => { const l = aExporter(); if (!l.length) return parle("Aucune date à copier"); await copieMots(l.map(A.phrase).join("\n")); parle(`${l.length} date${s_(l.length)} copiée${s_(l.length)}, à coller dans un mail ou un message`); },
    icsChoix: () => { const l = aExporter(); if (!l.length) return parle("Aucune date à mettre dans le fichier"); telecharge(A.ics(l, (typeof reglagesSite === "function" && reglagesSite().nom) || "Agenda"), nomFichier() + ".ics", "text/calendar"); parle(`${l.length} date${s_(l.length)} dans le fichier ${nomFichier()}.ics`); },
    csvTout: () => { const l = choix.length > 1 ? choisies() : montrees(); if (!l.length) return parle("Aucune date à mettre dans le tableau"); telecharge(A.csv(l), nomFichier() + ".csv", "text/csv"); parle(`${l.length} date${s_(l.length)} dans le tableau`); },
    pose: () => { const f = poseur(); if (!f) return; if (mode !== "edit") return parle("Repasser sur « Libre » pour ajouter à la page"); f(); parle("Un agenda est sur la page, relié à ces dates"); },
    menu: b => {
      const n = aExporter().length, quoi = choix.length > 1 ? "choisies" : q || manque || caches().length ? "montrées, à venir" : "à venir", u = adresseFlux(), ags = A.lis().ags.length, reste = A.duSite().length && !A.lis().gab;
      ouvrePop({ t: "menu", l: [{ t: "Copier la liste en texte", s: `les ${n} dates ${quoi}, pour un mail ou un message`, a: "copieListe", non: !n }, { t: "Fichier d'agenda (.ics)", s: "pour Google Agenda, Apple, Outlook", a: "icsChoix", non: !n }, { t: "Tableau (.csv)", s: "pour Excel, Numbers, Google Sheets", a: "csvTout" }].concat(u ? [{ t: "Copier l'adresse d'abonnement", s: "qui s'y abonne voit les dates dans son propre agenda, une fois le site publié", f: async () => { await copieMots(u); parle("Adresse copiée : " + u); } }] : [], ["-", { t: ags > 1 ? "Nouvel agenda" : "Un deuxième agenda", s: ags > 1 ? "" : "par exemple les ateliers à part de la tournée", a: "agNeuf" }], reste ? [{ t: `Reprendre les ${A.duSite().length} dates du site`, s: "celles que ses pages écrivent aujourd'hui", a: "reprend" }] : []) }, b);
    },
  };
  const adresseFlux = () => { const a = A.racine(); return a && A.tout().length ? a + "/agenda.ics" : ""; };
  function metEtat(ids, e) { A.change(a => { ids.forEach(i => { const t = A.trouveDate(i, a); if (t) t.x.etat = e; }); }); const g = e === "annule" || e === "reporte" ? gensEn(ids) : 0; if (g) parle(`${A.etatDit(e)} : ${g} réservation${s_(g)} à prévenir`, true, [g > 1 ? "Les voir" : "La voir", "resas", ids.find(gensDe)]); repeint(); }
  function ouvreJour(j, e) { ouvrePop({ t: "jour", j, q: "", i: -1, large: 260 }, e); const c = r$("[data-champ=jourQ]"); if (c) c.focus(); }

  /* ---------- souris, clavier ---------- */
  function clicLigne(id, ev) {        // ⌘ : une de plus ou de moins ; Maj : toute la suite
    if (ev.metaKey || ev.ctrlKey) return choisit(choix.includes(id) ? choix.filter(x => x !== id) : choix.concat(id), { sansVoir: true });
    if (ev.shiftKey && ancre) { const l = [...R.querySelectorAll(".agd-corps [data-id]")].map(x => x.dataset.id).filter((x, i, y) => y.indexOf(x) === i), a = l.indexOf(ancre), b = l.indexOf(id); if (a >= 0 && b >= 0) { const g = ancre; choisit(l.slice(Math.min(a, b), Math.max(a, b) + 1), { sansVoir: true }); ancre = g; return; } }
    choisit([id], { sansVoir: true, reste: V.onglet === "resa" });
  }
  function traine(ev, p) {            // une date du mois se glisse sur un autre jour ; ⌥ : elle se copie
    const id = p.dataset.id, x0 = ev.clientX, y0 = ev.clientY, D = D_(), ids = choix.includes(id) ? choix.slice() : [id], depart = p.closest(".agd-case").dataset.j; let f = null, but = "", tourne = 0;
    const bouge = e => {
      if (!f) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return; f = p.cloneNode(true); f.className = "agd-p agd-fantome"; if (ids.length > 1) f.textContent = ids.length + " dates"; r$(".agd-tout").appendChild(f); R.classList.add("traine"); }
      const b = r$(".agd-tout").getBoundingClientRect(); f.style.left = e.clientX - b.left + 8 + "px"; f.style.top = e.clientY - b.top + 8 + "px"; f.classList.toggle("copie", e.altKey);
      const s = D.elementFromPoint(e.clientX, e.clientY), c = s && s.closest(".agd-case"), n = s && s.closest('[data-a="moisAvant"],[data-a="moisApres"]'); but = c ? c.dataset.j : "";
      R.querySelectorAll(".agd-case.vise").forEach(z => { if (z !== c) z.classList.remove("vise"); }); if (c) c.classList.add("vise");
      if (n && !tourne) tourne = setTimeout(() => { tourne = 0; appui = false; GESTES[n.dataset.a](); appui = true; }, 600); else if (!n) { clearTimeout(tourne); tourne = 0; }
    }, fin = e => {
      D.removeEventListener("pointermove", bouge, true); D.removeEventListener("pointerup", fin, true); D.removeEventListener("pointercancel", fin, true); clearTimeout(tourne); R.classList.remove("traine"); R.querySelectorAll(".agd-case.vise").forEach(z => z.classList.remove("vise")); appui = false;
      if (!f) { attendue = false; return e.type === "pointerup" ? clicLigne(id, e) : 0; }
      f.remove(); const n = but && e.type === "pointerup" ? A.ecart(depart, but) : 0; if (!n) return repeint();
      if (e.altKey) return double(ids, n);
      A.change(a => { ids.forEach(i => { const t = A.trouveDate(i, a); if (t) bougeDe(t.x, n); }); }); choisit(ids, { sansVoir: true }); parle(ids.length > 1 ? `${ids.length} dates déplacées` : `Déplacée au ${A.jourLong(A.trouveDate(id).x.d)}`, true);
    };
    D.addEventListener("pointermove", bouge, true); D.addEventListener("pointerup", fin, true); D.addEventListener("pointercancel", fin, true);
  }
  function peintJours(ev, b) {        // dans « D'autres dates » : cliquer un jour, ou glisser sur plusieurs
    const met = !grand.jours.has(b.dataset.jour), D = D_(), fait = j => { if (met) grand.jours.add(j); else grand.jours.delete(j); };
    fait(b.dataset.jour); b.classList.toggle("on", met);
    const passe = e => { const s = D.elementFromPoint(e.clientX, e.clientY), c = s && s.closest(".agd-grand [data-jour]"); if (c) { fait(c.dataset.jour); c.classList.toggle("on", met); } }, fin = () => { D.removeEventListener("pointermove", passe, true); D.removeEventListener("pointerup", fin, true); appui = false; attendue = false; if (grand) peintGrand(); };
    D.addEventListener("pointermove", passe, true); D.addEventListener("pointerup", fin, true);
  }
  function prete(r) {
    r.classList.add("agd");
    r.innerHTML = `<div class="agd-tout" tabindex="-1"><header class="agd-haut"></header><div class="agd-vite"><input type="text" data-champ="vite" placeholder="Ajouter une date : « 12 mars 20h Des pâtes au seum, Théâtricul »" aria-label="Ajouter une date" autocomplete="off" spellcheck="false"><button class="fort" data-a="vite" disabled>Ajouter</button><div class="agd-lu"></div></div><div class="agd-ags"></div><div class="agd-milieu"><div class="agd-corps"></div><aside class="agd-fiche"></aside></div><footer class="agd-pied"></footer></div>`;
    const W = r.ownerDocument.defaultView, K = r.ownerDocument === document ? r : r.ownerDocument;
    r.addEventListener("click", ev => {
      const due = attendue; appui = attendue = false; if (due) tantot();      // le clic est arrivé : ce qui attendait peut se repeindre
      const b = ev.target.closest("button,[data-id],[data-ev],[data-lieu],[data-jour],.agd-case"); if (!b || !r.contains(b) || b.disabled) return; const d = b.dataset;
      if (jadis && !(d.vue || d.onglet || /^(ferme|passees|auMois|mois|an(Avant|Apres)|vaDate|encore|menu|videQ|montreAg)/.test(d.a || "") || (!d.a && (d.id || d.ev || d.lieu)))) return;
      if (d.vue) { V.vue = d.vue; if (d.vue === "mois") { const x = choisies()[0]; if (x) mois = x.d.slice(0, 7); } else if (d.vue === "evs" && choix.length) { const t = A.trouveDate(choix[0]); sur = t ? { ev: t.e.id } : null; choix = []; } noteVue(); repeint(); }
      else if (d.onglet) { V.onglet = d.onglet; noteVue(); repeint(); }
      else if (d.a) { if (GESTES[d.a]) GESTES[d.a](b, ev); }
      else if (d.s != null) prendSugg(+d.s);
      else if (d.menu != null) { const x = pop.l[+d.menu]; fermePop(); if (x.f) x.f(); else GESTES[x.a](b); }
      else if (d.jour) { if (pop && pop.t === "cal") { const k = pop.k; fermePop(); ecrit(k, d.jour.split("-").reverse().join("."), true); tantot(); } }
      else if (b.classList.contains("agd-p")) { if (!b.closest(".agd-case")) GESTES.vaDate(b); }      // dans le calendrier, c'est traine() qui répond
      else if (d.id) { clicLigne(d.id, ev); }
      else if (d.ev) { choix = []; sur = { ev: d.ev }; if (V.onglet === "date") V.onglet = "ev"; repeint(); }
      else if (d.lieu) { choix = []; sur = { lieu: d.lieu }; repeint(); }
      else if (d.j) { if (!jadis) ouvreJour(d.j, b); }
    });
    r.addEventListener("dblclick", ev => { const l = ev.target.closest(".agd-l[data-id]"); if (l && !ev.target.closest("button")) { V.onglet = "date"; repeint(); const c = r$('[data-k="x.h"]'); if (c) { c.focus(); c.select(); } } });
    r.addEventListener("input", ev => {
      const e = ev.target, d = e.dataset; tape = e;
      if (d.champ) champLibre(d.champ, e.type === "checkbox" ? e.checked : e.value); else if (d.k && e.type === "color") ecrit(d.k, e.value); else if (d.k && DIRECTS.test(d.k)) { ecrit(d.k, e.value); }
      if (d.sugg) propose(e);
    });
    r.addEventListener("change", ev => {
      const e = ev.target, d = e.dataset; if (enPose) return; e.__du = false; if (e.tagName === "SELECT") setTimeout(lache, 0);
      if (d.champ) { if (e.tagName === "SELECT" || e.type !== "checkbox") champLibre(d.champ, e.value, true); return; }
      if (!d.k) return;
      if (pop && pop.t === "sugg" && pop.k === d.k && appui) return;      // le clic sur une proposition arrive : c'est elle qui compte
      const f = r$(".agd-fiche"); if (f) f.__h = "";      // la case se réécrit comme l'agenda l'a comprise (« 19 » devient « 19h »)
      ecrit(d.k, e.type === "checkbox" ? e.checked : e.value, true); tantot();
    });
    r.addEventListener("focusin", ev => {
      const e = ev.target, d = e.dataset; if (muet || (e.tagName !== "INPUT" && e.tagName !== "TEXTAREA")) return; tape = null;
      if (d.sugg) propose(e, true); else if (d.cal != null) { const s = surQuoi(), v = s.x && (d.k === "x.d2" ? s.x.d2 || "" : s.x.d); ouvrePop({ t: "cal", k: d.k, v, mois: (v || s.x.d).slice(0, 7), min: d.k === "x.d2" ? s.x.d : "" }, e); } else if (pop && !e.closest(".agd-pop")) fermePop();
      if (/^(x\.(d|d2|h|h2)|p\.h|e\.duree)$/.test(d.k || "")) setTimeout(() => { if (e.isConnected && e === e.ownerDocument.activeElement) e.select(); }, 0);
    });
    r.addEventListener("pointerdown", ev => {
      const t = ev.target; if (pop && !t.closest(".agd-pop") && !(t.dataset && (t.dataset.sugg || t.dataset.cal != null))) fermePop();
      if (t.closest(".agd-pop") && !/^(INPUT|TEXTAREA)$/.test(t.tagName)) ev.preventDefault();      // la case garde la main pendant qu'on choisit une proposition
      if (ev.button) return; appui = true;      // tant que le bouton est enfoncé (ou qu'une liste est dépliée), rien ne se repeint sous la souris : le clic, la coche ou le choix se perdraient
      const p = t.closest(".agd-case .agd-p"); if (p && !jadis) { ev.preventDefault(); foyer(); return traine(ev, p); }
      const j = t.closest(".agd-grand [data-jour]"); if (j) { ev.preventDefault(); peintJours(ev, j); }
    }, true);
    r.addEventListener("mousedown", ev => { if (ev.target.closest(".agd-pop") && !/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) ev.preventDefault(); });
    const lache = () => { appui = false; if (attendue) { attendue = false; tantot(); } };
    ["pointerup", "pointercancel", "blur"].forEach(n => W.addEventListener(n, ev => { if (n === "blur" && ev.target !== W) return; if (!(ev.target && ev.target.tagName === "SELECT")) setTimeout(lache, 0); }, true)); W.addEventListener("pointermove", ev => { if (appui && !ev.buttons && !(D_().activeElement || {}).matches("select")) lache(); }, true);
    r.addEventListener("focusout", ev => { const e = ev.target; if (e.tagName === "SELECT") setTimeout(lache, 0); if (e.__du) e.dispatchEvent(new Event("change", { bubbles: true })); });      // une case refaite pendant qu'on y tapait ne dit pas d'elle-même qu'elle a changé
    K.addEventListener("keydown", ev => {
      const e = ev.target, cmd = ev.metaKey || ev.ctrlKey, k = ev.key, ecrire = /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(checkbox|radio|color)$/.test(e.type), c = (e.dataset || {}).champ, fait = fn => { ev.preventDefault(); ev.stopPropagation(); fn(); };
      if (pop && /^(sugg|jour)$/.test(pop.t) && (k === "ArrowDown" || k === "ArrowUp")) { const n = pop.t === "sugg" ? pop.l.length : r$(".agd-pop").querySelectorAll(".agd-s").length; return fait(() => { pop.i = (pop.i + (k === "ArrowDown" ? 1 : -1) + n + (pop.i < 0 && k === "ArrowUp" ? 1 : 0)) % n; peintPop(); const o = r$(".agd-pop .agd-s.on"); if (o) o.scrollIntoView({ block: "nearest" }); }); }
      if (k === "Enter" && pop && pop.t === "sugg" && pop.i >= 0) return fait(() => prendSugg(pop.i));
      if (k === "Enter" && c === "jourQ") return fait(() => { const b = r$(".agd-pop").querySelectorAll(".agd-s")[pop.i >= 0 ? pop.i : 0]; if (b) b.click(); });
      if (k === "Enter" && c === "vite") return fait(GESTES.vite);
      if (k === "Enter" && e.tagName === "INPUT") return fait(() => { fermePop(); e.blur(); foyer(); });
      if (k === "Escape") { if (pop) return fait(fermePop); if (ecrire) return fait(() => { e.blur(); foyer(); }); if (grand) return fait(GESTES.grandFerme); if (choix.length || sur) return fait(GESTES.ferme); return; }
      if (cmd && /^z$/i.test(k)) { if (ecrire && tape === e) return; return fait(ev.shiftKey ? GESTES.refait : GESTES.annule); }      // on tapait : ⌘Z rend d'abord les lettres
      if (cmd && /^s$/i.test(k)) return fait(() => { if (ecrire) e.blur(); enregistre(); });
      if (cmd && /^f$/i.test(k)) return fait(() => { const i = r$("[data-champ=q]"); i.focus(); i.select(); });
      if (cmd && /^n$/i.test(k)) return fait(() => r$("[data-champ=vite]").focus());
      if (ecrire || grand) return;
      if (cmd && /^a$/i.test(k)) return fait(() => choisit(montrees().filter(x => V.passees || V.vue === "mois" && x.d.slice(0, 7) === mois || V.vue !== "mois" && A.finDe(x) >= A.auj()).map(x => x.id), { sansVoir: true }));
      if (cmd && /^d$/i.test(k) && choix.length) return fait(() => double(choix.slice()));
      if (cmd && /^c$/i.test(k) && choix.length) return fait(async () => { const l = choisies(); await copieMots(l.map(A.phrase).join("\n")); parle(`${l.length} date${s_(l.length)} copiée${s_(l.length)} en texte`); });
      if (cmd || ev.altKey) return;
      if ((k === "Backspace" || k === "Delete") && choix.length) return fait(() => ote(choix.slice()));
      if (k === "ArrowLeft" && V.vue === "mois") return fait(GESTES.moisAvant); if (k === "ArrowRight" && V.vue === "mois") return fait(GESTES.moisApres);
      if (k === "ArrowDown" || k === "ArrowUp") {
        const l = [...r$(".agd-corps").querySelectorAll(".agd-l[data-id]")].map(x => x.dataset.id); if (!l.length) return;
        return fait(() => { const der = choix[choix.length - 1], i = l.indexOf(der), n = l[Math.max(0, Math.min(l.length - 1, i < 0 ? 0 : i + (k === "ArrowDown" ? 1 : -1)))]; if (ev.shiftKey && der) choisit(choix.includes(n) ? choix.slice(0, -1).filter(x => x !== n).concat(n) : choix.concat(n), { reste: true }); else choisit([n], { reste: true }); });
      }
      if (k === "Enter" && choix.length === 1) return fait(() => { V.onglet = "date"; repeint(); const i = r$('[data-k="x.d"]'); if (i) i.focus(); });
      if (k === "Enter" && e.dataset && e.dataset.ev) return fait(() => e.click());
    });
    K.addEventListener("paste", ev => { if (/^(INPUT|TEXTAREA)$/.test(ev.target.tagName) && ev.target.type !== "checkbox") { const t = ev.clipboardData.getData("text/plain"); if ((ev.target.dataset || {}).champ === "vite" && /\S\s*\r?\n\s*\S/.test(t)) { ev.preventDefault(); ouvreImport(t); } return; } const t = ev.clipboardData.getData("text/plain"); if (t.trim() && !jadis) { ev.preventDefault(); ouvreImport(t); } });
    r.addEventListener("dragover", ev => { if ([...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); ev.dataTransfer.dropEffect = "copy"; } });
    r.addEventListener("drop", ev => { const f = ev.dataTransfer.files[0]; if (!f) return; ev.preventDefault(); if (/\.(ics|csv|tsv|txt)$/i.test(f.name)) litFichier(f); else parle("Ici se lâche un agenda (.ics) ou un tableau (.csv)"); });
    r.addEventListener("atelier-ferme", () => {
      if (R !== r) return; const a = r.ownerDocument.activeElement; if (a && r.contains(a) && a.dataset.k && a.type !== "checkbox") ecrit(a.dataset.k, a.value, true);      // fermée par son bouton rouge, une fenêtre du Mac ne fait pas quitter la case
      R = null; pop = grand = null; appui = attendue = false; clearInterval(horloge); if (gestes) gestes(); gestes = null; const b = document.getElementById("rail-agenda"); if (b) b.classList.remove("on");
    }, { once: true });
  }
  async function ouvre(id, o) {
    finTexte(); if (doc) range();
    const r = await window.ATELIER_FENETRE("agenda", "Agenda", 1080, 700); if (!r) return;
    if (R !== r) {
      R = r; prete(r); gestes = A.ecoute(() => { if (mot && mot.defait) mot = null; const a = D_().activeElement, f = r$(".agd-fiche"), frappe = a && f && f.contains(a) && tape === a; repeint(frappe ? "frappe" : ""); });
      clearInterval(horloge); horloge = setInterval(() => { if (R && store.pages[CLE_AGD] !== vu) repeint(); }, 700);      // l'agenda vient d'ailleurs : un autre ordinateur, l'historique
    }
    const b = document.getElementById("rail-agenda"); if (b) b.classList.add("on");
    if (o && o.vue) V.vue = o.vue;
    const t = id && A.trouveDate(id);
    if (t) { q = manque = ""; if (V.sans.includes(t.e.ag)) V.sans = V.sans.filter(x => x !== t.e.ag); if (V.vue !== "mois") V.vue = "liste"; else mois = t.x.d.slice(0, 7); if (A.finDe(t.x) < A.auj()) V.passees = true; choisit([id]); } else repeint();
    if (!id) { const c = r$("[data-champ=vite]"); if (c && !estVide()) c.focus(); else foyer(); }
  }
  /* « Annuler » et « Rétablir » des menus du Mac, cette fenêtre devant : elle dit elle-même ce qui vient d'être défait. */
  if (window.atelier) { const page_ = window.atelier, ici = () => R && R.ownerDocument !== document && R.ownerDocument.hasFocus(); window.atelier = Object.assign({}, page_, { annuler: () => ici() ? GESTES.annule() : page_.annuler(), retablir: () => ici() ? GESTES.refait() : page_.retablir() }); }
  if (window.atelierCommande) atelierCommande({ menu: "Fenêtre", apres: "fichiers", titre: "Agenda", nom: "agenda", touche: "a", avec: "alt" }, () => ouvre());
  const rail = document.getElementById("rail-agenda"); if (rail) rail.onclick = () => ouvre();
  return { ouvre, repeint, racine: () => R };
})();
function ouvreAgenda(id) { return AgdFenetre.ouvre(id); }
