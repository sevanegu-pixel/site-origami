/* Origami Atelier : le cœur des réservations, sans rien de l'écran. Il sert à la fenêtre « Réservations » (resa-fenetre.js) et à la billetterie, dans
   l'appli comme sur le téléphone (resa-porte.js) ; il ne sait donc rien de l'éditeur : Resa.branche({ … }) lui donne les dates, où garder ce qu'il sait,
   et comment joindre le script Google du site (resa-script.js).
   Tout marche d'abord ici, sans connexion : base est ce que le script a dit en dernier, file ce qu'on a changé depuis et qu'il ne sait pas encore ; ce
   qu'on voit est l'un avec l'autre. Une demande porte un numéro : renvoyée après une coupure, elle ne compte pas deux fois. Un mail attend quelques
   secondes avant de partir, le temps d'« Annuler ».
   Une réservation : { id, d (la date), n, p (nom, prénom), q (places), pl: [[tarif, combien, prix]], o: [options], m, tel, msg (son mot), note (à nous),
     s: "ok" | "attente" | "propose" | "annule", vu (combien sont entrés), paye, src: "site" | "appli" | "tel" | "porte", t, u, c (le secret de son lien), ml }.
   Une date : { i, t, d, h, h2, l (lieu), a (adresse), v (ville), e (état), cap (jauge), g (places gardées), max, att, tf: [[tarif, prix]], op: [options], tel,
     f (minutes avant où ça ferme), o (quand ça ouvre), p (prix écrit), ch (monnaie), pay, inf, du, ag, u, img, tz, prive, off } : ce que lit aussi le script. */
"use strict";
const Resa = (() => {
  const ATTENTE_MAIL = 8000, GESTES_GARDES = 80, FRAPPE = 3500, LETTRES = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const ETATS = { ok: "Confirmée", attente: "En attente", propose: "Proposée", annule: "Annulée" };
  const SOURCES = { site: "par le site", apercu: "essayée sur l'aperçu", appli: "notée ici", tel: "par téléphone", porte: "à la billetterie" };
  let O = {}, base = new Map(), file = [], E = neufEtat(), vue = null, envol = null, encore = false, minuteur = 0, rates = 0;
  const pile = [], avenir = [], ecoutes = new Set();
  function neufEtat() { return { v: "", vus: {}, t: 0, x: [], g: null, sd: "", sg: "", sm: {}, quota: null, feuille: "", script: 0, souci: "" }; }

  /* ---------- petites choses ---------- */
  const hasard = (n, l) => { const a = new Uint32Array(n); crypto.getRandomValues(a); return [...a].map(x => l[x % l.length]).join(""); };
  const neufId = () => { let i; do i = "R-" + hasard(6, LETTRES); while (base.has(i) || file.some(o => o.r === i)); return i; };
  const secret = n => hasard(n || 14, "abcdefghijkmnpqrstuvwxyz23456789");
  const nu = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mots = s => nu(s).replace(/['’]/g, " ").replace(/[^a-z0-9@.+]+/g, " ").trim();
  const nomDe = r => [r.p, r.n].filter(Boolean).join(" ") || r.m || r.tel || "Sans nom";
  const nomListe = r => [r.n, r.p].filter(Boolean).join(" ") || r.m || r.tel || "Sans nom";      // le nom d'abord : on cherche par là
  const de = n => (/^([aeiouàâäéèêëîïôöûüh]|y[^aeiouàâéèê])/i.test(n) ? "d'" : "de ") + n, deQui = r => de(Array.isArray(r) ? (r.length === 1 ? nomDe(r[0]) : r.length + " personnes") : nomDe(r));      // « de Marie Dupont », « d'Anne Martin », « de 3 personnes »
  const du = r => (r.pl || []).reduce((s, t) => s + t[1] * (+t[2] || 0), 0);
  const argent = (n, x) => n ? (Math.round(n * 100) / 100).toLocaleString("fr-CH", { minimumFractionDigits: n % 1 ? 2 : 0 }).replace(/[\u202f\u00a0]/g, " ") + " " + ((x || {}).ch || "CHF") : "";
  const places = n => n + (n > 1 ? " places" : " place");
  const chiffres = s => String(s || "").replace(/\D/g, "").replace(/^00/, "").replace(/^(41|33|32|352)(?=\d{8})/, "0");
  const maintenant = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };
  const entier = r => Object.assign({ n: "", p: "", q: 1, pl: [], o: [], m: "", tel: "", msg: "", note: "", s: "ok", vu: 0, paye: 0, src: "appli", t: "", u: "", c: "", ml: "" }, r);
  const avise = quoi => ecoutes.forEach(f => f(quoi));

  /* ---------- ce qu'on voit : la base, et par-dessus ce qui attend de partir ---------- */
  function applique(m, l) {
    l.forEach(o => {
      if (o.k === null) { m.delete(o.r); return; }
      const r = m.get(o.r); if (!r && !o.neuf) return;
      m.set(o.r, Object.assign(r ? Object.assign({}, r) : entier({ id: o.r, t: o.t }), o.k));
    });
    return m;
  }
  const carte = () => vue || (vue = applique(new Map(base), file));
  function parDate() {                // les réservations de chaque date, dans l'ordre où elles sont arrivées
    const c = carte(); if (parDate.de === c) return parDate.m;
    const m = new Map(); [...c.values()].sort(range).forEach(r => { if (m.has(r.d)) m.get(r.d).push(r); else m.set(r.d, [r]); }); parDate.de = c; return (parDate.m = m);
  }
  const range = (a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0;      // notées à la même seconde (une liste collée) : elles gardent l'ordre où elles sont venues
  const toutes = () => [...carte().values()], une = id => carte().get(id) || null, deDate = d => (parDate().get(d) || []).slice();
  const dates = () => (O.dates ? O.dates() : E.x) || [], date = id => { const l = dates(); if (date.de !== l) { date.de = l; date.m = new Map(l.map(x => [x.i, x])); } return date.m.get(id) || null; };
  const tient = r => r.s === "ok" || r.s === "propose";
  function compte(id) {               // ce que dit la jauge d'une date
    const x = date(id) || {}, c = { n: 0, q: 0, att: 0, natt: 0, vu: 0, nvu: 0, du: 0, paye: 0, annules: 0, neuves: 0, cap: x.cap === "" || x.cap == null ? null : +x.cap, garde: +x.g || 0 };
    deDate(id).forEach(r => {
      if (neuve(r)) c.neuves++;
      if (r.s === "attente") { c.att += r.q; c.natt++; } else if (r.s === "annule") c.annules++;
      else { c.n++; c.q += r.q; c.vu += Math.min(r.vu, r.q); if (r.vu) c.nvu++; c.du += du(r); c.paye += r.paye; }
    });
    c.libres = c.cap === null ? null : c.cap - c.garde - c.q; c.plein = c.cap !== null && c.libres <= 0;
    return c;
  }
  const attente = id => deDate(id).filter(r => r.s === "attente"), rang = r => r.s === "attente" ? attente(r.d).findIndex(y => y.id === r.id) + 1 : 0;
  function repechables(id) {          // des places se sont libérées : qui, dans l'ordre de la liste, peut en avoir
    const c = compte(id); let libres = c.libres === null ? 1e9 : c.libres; const l = [];
    attente(id).forEach(r => { if (r.q <= libres) { l.push(r); libres -= r.q; } });
    return l;
  }
  const neuve = r => (r.src === "site" || r.src === "apercu") && r.s !== "annule" && r.t > (E.vus[r.d] || E.vus[""] || "");      // arrivée par le site depuis la dernière fois qu'on a regardé cette date
  const neuves = () => toutes().filter(r => neuve(r) && date(r.d)).length;
  function vus(id) { if (!deDate(id).some(neuve)) return; E.vus[id] = maintenant(); garde(); avise("vus"); }

  /* ---------- changer ---------- */
  /* fait(libellé, fn, clé) : un geste, qui s'annule d'un coup. fn reçoit de quoi changer : pose(id, champs), neuve(champs) → id, ote(id), mail(id, modèle, valeurs).
     clé : la même case, dans la foulée (« + » trois fois de suite), ne fait qu'un geste ; retour : ce qu'on dit quand il est annulé.
     Dans l'appli, ces gestes prennent leur rang dans le fil des actions de tout le site (fil.js), que lui donne resa-liens.js : O.fil = { note(g, suite), dernier(g),
     annule(), refait(), peut(arriere) }. Sans lui, sur le téléphone, ils s'annulent dans l'ordre où ils sont empilés ici. */
  let fond = "", quandFond = 0;
  function suiteDe(cle, bon) {        // le geste que celui-ci prolonge, s'il y en a un
    const d = pile[pile.length - 1]; return cle && cle === fond && d && Date.now() - quandFond < FRAPPE && bon(d) && (!O.fil || O.fil.dernier(d)) ? d : null;
  }
  function empile(g, cle, prolonge) {
    if (!prolonge) { pile.push(g); if (pile.length > GESTES_GARDES) pile.shift(); }
    fond = cle || ""; quandFond = Date.now(); avenir.length = 0; if (O.fil) O.fil.note(g, !!prolonge);
  }
  function fait(t, fn, cle, retour) {
    const g = { t, l: [], mails: [], retour: retour || "" }, avant = carte();
    fn({
      pose(id, k) {
        const r = carte().get(id); if (!r) return; const av = {}, ap = {}; Object.keys(k).forEach(c => { if (JSON.stringify(r[c]) !== JSON.stringify(k[c])) { av[c] = r[c]; ap[c] = k[c]; } }); if (!Object.keys(ap).length) return;
        if ("s" in ap) file = file.filter(o => o.r !== id || !o.ml || o.vole);      // elle change encore d'état : le mail qui attendait dirait le contraire
        g.l.push({ r: id, av, ap }); met(id, ap);
      },
      neuve(k) { const id = k.id || neufId(), r = entier(Object.assign({ t: maintenant(), c: secret() }, k, { id })); g.l.push({ r: id, av: null, ap: r }); met(id, r, true); return id; },
      ote(id) { const r = carte().get(id); if (!r) return; g.l.push({ r: id, av: r, ap: null }); met(id, null); },
      mail(id, quoi, v) { const r = carte().get(id); if (!r || !r.m) return false; const i = hasard(10, LETTRES); g.mails.push(i); file.push({ i, r: id, k: {}, ml: quoi, v, apres: Date.now() + ATTENTE_MAIL }); return true; },
    });
    if (!g.l.length && !g.mails.length) return null;
    const der = g.mails.length ? null : suiteDe(cle, d => !d.f);
    if (der) { der.t = t; g.l.forEach(x => { const y = der.l.find(z => z.r === x.r); if (y && y.ap && x.ap) { Object.keys(x.av || {}).forEach(c => { if (y.av && !(c in y.av)) y.av[c] = x.av[c]; }); Object.assign(y.ap, x.ap); } else der.l.push(x); }); }
    empile(der || g, cle, der); suite(avant); return g;
  }
  function met(id, k, neuf) {         // dans la file : ce qui n'est pas encore parti pour la même personne se complète au lieu de s'ajouter
    if (neuf && base.has(id)) { const o = file.find(y => y.r === id && y.k === null && !y.vole); if (o) { file = file.filter(y => y !== o); neuf = false; } }      // effacée puis remise avant que le script l'ait su
    const der = [...file].reverse().find(o => o.r === id && !o.ml && !o.vole);
    if (k === null) { const jamais = file.some(o => o.r === id && o.neuf && !o.vole) && !base.has(id); file = file.filter(o => o.r !== id || o.vole); if (!jamais) file.push({ i: hasard(10, LETTRES), r: id, k: null }); }
    else if (der && der.k && file.slice(file.indexOf(der) + 1).every(o => o.r !== id)) Object.assign(der.k, copie_(k));
    else file.push(Object.assign({ i: hasard(10, LETTRES), r: id, k: copie_(k), t: maintenant() }, neuf ? { neuf: 1 } : {}));
    vue = null;
  }
  /* un geste qui ne touche à aucune réservation (les réglages des mails) prend son rang parmi les autres ; f : { av() le défait, ap() le refait } */
  function dehors(t, f, cle) {
    const der = suiteDe(cle, d => d.f); if (der) der.f = { av: der.f.av, ap: f.ap };
    empile(der || { t, l: [], mails: [], f, retour: "" }, cle, der); avise("change");
  }
  const copie_ = o => JSON.parse(JSON.stringify(o));
  function suite() { vue = null; garde(); avise("change"); pousse(); }
  function reprend(g, sens) {         // sens « av » : annuler ; « ap » : rétablir. Rend { t, mail (combien étaient déjà partis) }, ou rien quand ce n'est plus possible
    if (!g || (g.l.length && !g.l.some(x => x[sens === "av" ? "ap" : "av"] === null || carte().has(x.r)))) return null; if (g.f) g.f[sens]();      // effacées entre-temps, d'un autre ordinateur
    const partis = g.mails.filter(i => !file.some(o => o.i === i)); file = file.filter(o => !g.mails.includes(o.i) || o.vole);
    (sens === "av" ? [...g.l].reverse() : g.l).forEach(x => {
      const k = x[sens], autre = x[sens === "av" ? "ap" : "av"];
      if (k === null) met(x.r, null); else if (autre === null) met(x.r, k, true); else met(x.r, k);
    });
    [pile, avenir].forEach(l => { const i = l.indexOf(g); if (i >= 0) l.splice(i, 1); }); (sens === "av" ? avenir : pile).push(g); if (sens === "av") g.mails = []; fond = ""; suite();
    return { t: g.t, retour: g.retour, mail: sens === "av" ? partis.length : 0 };
  }
  const tour = (l, sens) => { while (l.length) { const g = l[l.length - 1], r = reprend(g, sens); if (r) return r; l.pop(); } return null; };
  const annule = () => O.fil ? O.fil.annule() : tour(pile, "av"), refait = () => O.fil ? O.fil.refait() : tour(avenir, "ap");

  /* les gestes de tous les jours */
  function repartit(r, q, x) {        // un autre nombre de places : les tarifs suivent, le premier prend ce qui change
    let pl = (r.pl || []).map(t => t.slice()); const tf = (x || {}).tf || []; q = Math.max(1, Math.min(999, Math.round(q)));
    if (!pl.length && tf.length === 1) pl = [[tf[0][0], 0, +tf[0][1] || 0]];
    if (!pl.length) return { q };
    let n = q - pl.reduce((s, t) => s + t[1], 0); if (n > 0) pl[0][1] += n;
    for (let i = pl.length - 1; n < 0 && i >= 0; i--) { const k = Math.min(pl[i][1], -n); pl[i][1] -= k; n += k; }
    return { q, pl: pl.filter(t => t[1] > 0) };
  }
  const metPlaces = (id, q) => { const r = une(id); return r && fait(`Places ${deQui(r)} : ${q}`, t => t.pose(id, Object.assign(repartit(r, q, date(r.d)), r.vu > q ? { vu: q } : {})), "q" + id); };
  function metTarif(id, nom, n) {     // tant de places à ce tarif
    const r = une(id); if (!r) return null; const x = date(r.d) || {}, y = (x.tf || []).find(t => t[0] === nom) || [nom, 0];
    const pl = (r.pl || []).map(t => t.slice()), i = pl.findIndex(t => t[0] === nom); n = Math.max(0, Math.min(999, n));
    if (i >= 0) pl[i][1] = n; else pl.push([nom, n, +y[1] || 0]);
    const l = pl.filter(t => t[1] > 0), q = l.reduce((s, t) => s + t[1], 0); if (!q) return null;
    return fait(`Places ${deQui(r)} : ${q}`, t => t.pose(id, { pl: l, q }), "q" + id);
  }

  /* les noms d'une date passée n'ont plus à être gardés : les chiffres restent, pour le bilan */
  const connue = r => !!(r.n || r.p || r.m || r.tel || r.msg || r.note);
  function oublie(l) { l = l.filter(connue); return l.length ? fait(`Oubli de ${l.length} nom${l.length > 1 ? "s" : ""}`, t => l.forEach(r => t.pose(r.id, { n: "", p: "", m: "", tel: "", msg: "", note: "", ml: "" }))) && l.length : 0; }

  /* ---------- lire une ligne : « Marie Dupont 3 places samedi marie@exemple.ch 079 123 45 67 » ---------- */
  const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
  const MAIL = /[^\s<>(),;:"]+@[^\s<>(),;:"]+\.[a-z]{2,}/i, TEL = /(?:\+|00)\d[\d\s().\/-]{7,}\d|\b0\d(?:[\s().\/-]?\d){7,9}\b/;
  function lit(t, x) {
    const r = { n: "", p: "", q: 0, pl: [], m: "", tel: "", note: "", o: [], s: "", paye: false, dit: {} }; let s = " " + String(t || "").replace(/\s+/g, " ") + " ", m;
    const prend = (re, fn) => { const a = re.exec(s); if (a) { const f = fn(a); if (f !== false) s = s.slice(0, a.index) + " " + s.slice(a.index + a[0].length); return f !== false; } return false; };
    prend(MAIL, a => { r.m = a[0].toLowerCase().replace(/[.,]+$/, ""); });
    prend(TEL, a => { r.tel = a[0].trim(); });
    prend(/[([]([^)\]]*)[)\]]|\s(?:\/\/|#)\s*(.+)$/, a => { r.note = (a[1] || a[2] || "").trim(); });
    const jr = litDate(s, x); if (jr) { s = s.slice(0, jr.de) + " " + s.slice(jr.a); r.d = jr.d; if (!x || x.i !== jr.d) x = date(jr.d) || x; }      // « … samedi » : elle va à cette date-là, avec ses tarifs
    prend(/\s(?:en |sur |sur la )?(?:liste d['’ ]attente|attente)(?=[\s,.])/i, () => { r.s = "attente"; });
    prend(/\s(?:d[ée]j[àa] )?pay[ée]e?s?(?=[\s,.])/i, () => { r.paye = true; });
    const tf = (x || {}).tf || [], op = (x || {}).op || [];
    op.forEach(o => { const w = mots(o); if (w.length > 3) prend(new RegExp("\\s" + o.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=[\\s,.])", "i"), () => { r.o.push(o); }); });
    if (tf.length) {                  // « 2 plein 1 réduit » : le début du nom d'un tarif suffit
      const noms = tf.map(y => mots(y[0])), vise = w => { w = mots(w); if (w.length < 2) return -1; let i = noms.findIndex(n => n.startsWith(w) || w.startsWith(n)); if (i < 0) i = noms.findIndex(n => (" " + n).includes(" " + w.replace(/s$/, ""))); return i; };
      const re = /\s(\d{1,3}|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s*(?:x|×)?\s*(?:places?\s+|billets?\s+)?(?:[àa]u?\s+)?(?:tarifs?\s+)?([a-zà-ÿ][\wà-ÿ'’-]*)/gi; let a, fin = [];
      while ((a = re.exec(s))) { const i = /^(places?|pers|personnes?|billets?)$/i.test(a[2]) ? -1 : vise(a[2]); if (i < 0) { re.lastIndex = a.index + 1 + a[1].length; continue; } const n = +a[1] || NOMBRES[nu(a[1])]; const d = r.pl.find(y => y[0] === tf[i][0]); if (d) d[1] += n; else r.pl.push([tf[i][0], n, +tf[i][1] || 0]); const plus = /^(?:\s+tarifs?|\s+plein)?/i.exec(s.slice(re.lastIndex))[0].length; fin.push([a.index, re.lastIndex + plus]); }
      fin.reverse().forEach(([d, f]) => { s = s.slice(0, d) + " " + s.slice(f); }); r.q = r.pl.reduce((n, y) => n + y[1], 0);
    }
    if (!r.q) {
      const N = "\\d{1,3}|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix", n = a => { r.q = +a[1] || NOMBRES[nu(a[1])] || 0; r.dit.q = true; };
      prend(new RegExp(`\\s(${N})\\s*(?:places?|personnes?|pers\\.?|pl\\.?|billets?|entr[ée]es?)(?=[\\s,.])`, "i"), n) || prend(/\s[x×]\s?(\d{1,3})(?=[\s,.])/i, n) || prend(/\s(\d{1,3})\s?[x×](?=[\s,.])/i, n) || prend(/[\s,](\d{1,2})(?=[\s,.])/, n);
      if (r.q && tf.length === 1) r.pl = [[tf[0][0], r.q, +tf[0][1] || 0]];
    } else r.dit.q = true;
    if (!r.q) { r.q = 1; if (tf.length === 1) r.pl = [[tf[0][0], 1, +tf[0][1] || 0]]; }
    s = s.replace(/[,;:]+/g, " ").replace(/\s(?:pour|places?|au nom de|nom|t[ée]l\.?|mail|e-mail)(?=\s)/gi, " ").replace(/\s+/g, " ").trim();
    Object.assign(r, litNom(s));
    if (!r.n && !r.p && r.m) { const a = r.m.split("@")[0].split(/[._-]+/).filter(y => /^[a-z]{2,}$/i.test(y)); if (a.length === 2) { r.p = beau(a[0]); r.n = beau(a[1]); r.dit.devine = true; } }
    return r;
  }
  /* « samedi », « sam. 13 », « 13 mars », « 13.3 », « demain 20h » : une date à venir de l'agenda, d'abord parmi celles du même événement ; rien si aucune ne correspond */
  const JOURS_ = "dimanche lundi mardi mercredi jeudi vendredi samedi".split(" "), MOIS_ = "janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre".split(" ");
  const RE_JOUR = new RegExp(`[\\s,(](?:le |ce |pour )?(?:(aujourd.?hui|ce soir|demain|apres.?demain)|(?:(${JOURS_.join("|")}|(?:dim|lun|mar|mer|jeu|ven|sam)\\.)(?:\\s+(?:le\\s+)?(\\d{1,2})(?:er)?(?![\\d:h]|\\s*(?:places?|pers|pl|billets?|entrees?|x|×)(?![a-z])))?|(?:(?:dim|lun|mar|mer|jeu|ven|sam)\\s+)?(\\d{1,2})(?:er)?(?=\\s+(?:${MOIS_.map(m => m.slice(0, 3)).join("|")})|[./]\\d))(?:\\s+(${MOIS_.join("|")}|(?:janv|jan|fevr|fev|avr|juil|sept|sep|oct|nov|dec)\\b\\.?)|[./](\\d{1,2})(?:[./](?:\\d{4}|\\d{2}))?)?)(?:\\s+\\d{4})?(?=[\\s,)])(?:,?\\s*(?:a\\s+)?(\\d{1,2})\\s?[h:]\\s?(\\d{2})?(?=[\\s,)]))?`, "i");
  function litDate(t, x) {
    const s = nu(t.normalize("NFC")); let m = s.length === t.length && RE_JOUR.exec(s); if (!m) return null; const r = viseDate(m, x); if (r || !m[3] || m[5] || m[6]) return r;
    m = RE_JOUR.exec(s.slice(0, m.index + m[0].lastIndexOf(m[3])).replace(/\s+(le\s+)?$/, " ")); return m && viseDate(m, x);      // « mardi 2 » : pas de mardi 2, alors mardi, et 2 places
  }
  function viseDate(m, x) {
    const auj = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, a = iso(auj), js = m[2] ? JOURS_.findIndex(j => j.startsWith(m[2].replace(".", ""))) : -1, n = +(m[3] || m[4] || 0), mo = m[5] ? MOIS_.findIndex(y => y.startsWith(m[5].replace(".", "").slice(0, m[5].startsWith("jui") ? 4 : 3))) + 1 : +m[6] || 0;
    let vise = ""; if (m[1]) { const d = new Date(auj); d.setDate(d.getDate() + (/^demain/.test(m[1]) ? 1 : /^apres/.test(m[1]) ? 2 : 0)); vise = iso(d); }
    const l = dates().filter(y => y.d && !y.perdue && (y.d2 || y.d) >= a && (vise ? y.d === vise : (js < 0 || new Date(y.d + "T12:00").getDay() === js) && (!n || +y.d.slice(8) === n) && (!mo || +y.d.slice(5, 7) === mo))); if (!l.length) return null;
    const h = m[7] ? `${m[7].padStart(2, "0")}:${m[8] || "00"}` : "", lh = h ? l.filter(y => y.h === h) : l, c = lh.length ? lh : l, moi = (x || {}).i, ev = (x || {}).ev;
    const d = c.find(y => y.i === moi) || c.find(y => ev && y.ev === ev) || c[0]; return { d: d.i, de: m.index, a: m.index + m[0].length };
  }
  const COLLECTIF = /^(famille|groupe|classe|[ée]cole|coll[èe]ge|lyc[ée]e|gymnase|universit[ée]|institut|cr[èe]che|garderie|association|asso|cie|compagnie|collectif|troupe|th[ée][âa]tre|salle|festival|cirque|maison|centre|fondation|commune|mairie|ville|service|ems|club|biblioth[èe]que|m[ée]diath[èe]que|librairie|radio|journal|mme|m\.|mr|madame|monsieur|les?|la|l['’].+)$/i;
  const PRENOM2 = /^(ang[eé]|andr[ée]|baptiste|bernard|charles|christine|christophe|claire|claude|daniel|denis|fran[çc]ois|france|guy|h[ée]l[èe]ne|henri|jacques|jos[ée]|joseph|laure|lise|louis|louise|luc|marc|marie|michel|no[ëe]l|no[ëe]lle|paul|philippe|pierre|ren[ée]|robert|rose|sophie|th[ée]r[èe]se|victor|yves)$/i;
  function litNom(s) {                // « Marie Dupont », « DUPONT Marie », « Jean-Luc de la Tour », « Marie et Paul Roux », « Théâtre du Loup »
    const w = s.split(" ").filter(Boolean), maj = w.filter(y => y.length > 1 && y === y.toUpperCase() && /[A-ZÀ-Ý]/.test(y)), et = w.findIndex((y, i) => i > 0 && i < w.length - 1 && /^(et|&|\+)$/i.test(y)), par = /^(de|du|des|von|van|der|den|di|da|dos|del|della|zu)$/i;
    const suite_ = l => l.map((y, i) => par.test(y) && (i === 0 || par.test(l[i - 1])) || (i && par.test(l[i - 1]) && /^(la|le|les|l['’])$/i.test(y)) ? y.toLowerCase() : beau(y)).join(" "), pre = l => l.map(y => /^(et|&|\+)$/i.test(y) ? y.toLowerCase() : beau(y)).join(" ");
    if (!w.length) return { n: "", p: "" };
    if (COLLECTIF.test(w[0])) return { n: /^famille$/i.test(w[0]) ? "famille " + suite_(w.slice(1)) : maj.length === w.length || s === s.toLowerCase() ? w.map((y, i) => i && (par.test(y) || /^(la|le|les|et|en|sur|sous|aux?|à)$/i.test(y)) ? y.toLowerCase() : beau(y)).join(" ") : s, p: "" };
    if (w.length === 1) return { n: beau(w[0]), p: "" };
    if (maj.length && maj.length < w.length) return { n: maj.map(beau).join(" "), p: pre(w.filter(y => !maj.includes(y))) };
    if (et > 0) { const k = et + 2; return k < w.length ? { p: pre(w.slice(0, k)), n: suite_(w.slice(k)) } : { n: pre(w), p: "" }; }
    const pa = w.findIndex((y, i) => i > 0 && (par.test(y) || /^(le|la|el|al|d['’].*)$/i.test(y))), k = pa > 0 ? pa : w.length > 3 || (w.length === 3 && /^(jean|marie|anne|pierre|charles|louis|paul)$/i.test(w[0]) && PRENOM2.test(w[1])) ? 2 : 1;
    return { p: pre(w.slice(0, k)), n: suite_(w.slice(k)) };
  }
  const beau = y => /[a-zà-ÿ]/.test(y) && /[A-ZÀ-Ý]/.test(y) ? y : y.toLowerCase().replace(/(^|[-'’])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());      // « dupont » → « Dupont », « McCarthy » reste
  /* plusieurs à la fois : une personne par ligne, ou un tableau dont la première ligne nomme les colonnes (Excel, Numbers, Google Sheets, un .csv, celui d'ici compris) */
  const COLONNES = [["n", /^(nom|nom de famille|name|last ?name|nachname)$/], ["p", /^(prenom|first ?name|vorname)$/], ["nom", /^(nom complet|nom et prenom|prenom et nom|nom prenom|prenom nom|contact|client|personne|full ?name)$/], ["q", /^((nb|nbre|nombre)( de)? ?(places?|personnes?|pers|billets?)?|places?|personnes?|pers|pax|quantite|qte|billets?|plaetze|tickets?)$/],
    ["m", /^(e ?mail|mail|courriel|adresse (e ?)?mail|adresse de messagerie)$/], ["tel", /^(tel|telephone|portable|mobile|natel|numero|no de tel(ephone)?|phone)$/], ["note", /^(notes?|remarques?|commentaires?|messages?|infos?|precisions?)$/], ["tf", /^(tarifs?|categorie|type( de billet)?)$/], ["o", /^options?$/], ["d", /^(dates?|jour|representation|seance)$/], ["h", /^(heures?|horaire)$/], ["s", /^(etat|statut|status)$/], ["paye", /^(paye|regle|paid|montant paye)$/]];
  function cellules(t, sep) {         // un tableau, guillemets compris
    const l = []; let c = "", y = [], g = false; t = t.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
    for (let i = 0; i < t.length; i++) { const k = t[i]; if (g) { if (k === '"') { if (t[i + 1] === '"') { c += k; i++; } else g = false; } else c += k; } else if (k === '"' && !c.trim()) { g = true; c = ""; } else if (k === sep) { y.push(c.trim()); c = ""; } else if (k === "\n") { y.push(c.trim()); l.push(y); y = []; c = ""; } else c += k; }
    y.push(c.trim()); l.push(y); return l.filter(z => z.some(Boolean));
  }
  function litListe(t, x) {
    const un = String(t || "").split(/\r?\n/).find(y => y.trim()) || "", sep = ["\t", ";", ","].map(y => [un.split(y).length, y]).sort((a, b) => b[0] - a[0])[0], col = sep[0] > 1 ? cellules(t, sep[1]) : [], noms = (col[0] || []).map(y => { const w = mots(y).replace(/[.-]/g, " ").replace(/\s+/g, " ").trim(), c = COLONNES.find(z => z[1].test(w)); return c ? c[0] : ""; });
    if (noms.filter(Boolean).length > 1 && noms.some(y => /^(n|p|nom|m)$/.test(y))) return col.slice(1, 1001).map(y => {
      const v = {}; noms.forEach((k, i) => { if (k && y[i]) v[k] = v[k] ? v[k] + " " + y[i] : y[i]; }); const j = v.d ? litDate(` ${v.d} ${v.h || ""} `.replace(/(\d{4})-(\d\d)-(\d\d)/, "$3.$2.$1"), x) : null, x2 = j ? date(j.d) : x;
      const tar = v.tf ? lit("X " + v.tf.replace(/×/g, " ").replace(/^(?=\D)/, (+v.q || 1) + " "), x2).pl : [], nom = v.nom && !v.n && !v.p ? litNom(v.nom) : { n: v.n || "", p: v.p || "" }, q = Math.round(+String(v.q || "").replace(",", ".")) || tar.reduce((n, z) => n + z[1], 0) || 1, tf = (x2 || {}).tf || [], et = nu(v.s), juste = tar.reduce((n, z) => n + z[1], 0) === q;
      const o = { n: nom.n, p: nom.p, q: Math.max(1, Math.min(999, q)), pl: juste ? tar : tf.length === 1 ? [[tf[0][0], q, +tf[0][1] || 0]] : [], m: (v.m || "").toLowerCase(), tel: (v.tel || "").replace(/^'/, ""), note: v.note || "", o: v.o ? v.o.split(/\s*[,;]\s*/).filter(Boolean) : [], s: /annul|cancel/.test(et) ? "annule" : /attente|wait/.test(et) ? "attente" : "", paye: 0, dit: { q: !!v.q }, brut: y.filter(Boolean).join(" · ") };
      const pa = nu(v.paye); o.paye = /^(oui|x|ok|paye|regle|yes)/.test(pa) ? du(o) || 0 : +pa.replace(/[^\d.,]/g, "").replace(",", ".") || 0; if (j) o.d = j.d; else if (v.d) o.sansDate = v.d; if (!(o.n || o.p || o.m || o.tel)) o.vide = true; return o;
    });
    return String(t || "").split(/\r?\n/).filter(y => y.trim()).slice(0, 1000).map(y => { const o = lit(y.replace(/\t+|;/g, " , "), x); o.brut = y; o.paye = o.paye ? du(o) : 0; if (!(o.n || o.p || o.m || o.tel) || /^(nom|pr[ée]nom|name)\b/i.test(y.trim())) o.vide = true; return o; });
  }
  const memes = (r, sauf) => deDate(r.d).filter(y => y.id !== sauf && y.s !== "annule" && ((r.m && y.m === r.m) || (r.tel && chiffres(y.tel) === chiffres(r.tel)) || (mots(nomDe(r)).length > 4 && mots(nomDe(y)) === mots(nomDe(r)))));      // déjà une réservation ce soir-là

  /* ---------- chercher ---------- */
  const motsDe = r => " " + mots([r.n, r.p, r.m, r.tel, r.note, r.msg, r.o.join(" "), r.id].join(" ")) + " " + chiffres(r.tel);
  function trouve(q, l) {
    const w = mots(q).split(" ").filter(Boolean), c = chiffres(q); if (!w.length) return l || [];
    return (l || toutes()).filter(r => { const t = motsDe(r); return w.every(y => t.includes(" " + y)) || (c.length > 4 && chiffres(r.tel).includes(c)); });
  }
  function gens(q, n) {               // ceux qui sont déjà venus : leur adresse et leur numéro se remplissent d'un clic
    const w = mots(q); if (w.length < 2) return []; const vus_ = new Map();
    trouve(q).sort((a, b) => a.t < b.t ? 1 : -1).forEach(r => { const k = r.m || chiffres(r.tel) || mots(nomDe(r)), y = vus_.get(k); if (y) { y.fois++; y.m = y.m || r.m; y.tel = y.tel || r.tel; } else vus_.set(k, { n: r.n, p: r.p, m: r.m, tel: r.tel, fois: 1 }); });
    return [...vus_.values()].slice(0, n || 5);
  }

  /* ---------- en sortir ---------- */
  const dateNette = s => s.split("-").reverse().join(".");
  function csv(l) {
    const q = v => { v = String(v == null ? "" : v); return /^[=+@-]/.test(v) && !/^[+-]?\d[\d\s]*$/.test(v) ? `"'${v.replace(/"/g, '""')}"` : /[";\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
    return "\ufeff" + [["Événement", "Date", "Heure", "Nom", "Prénom", "Places", "Tarifs", "À régler", "Payé", "État", "Venues", "E-mail", "Téléphone", "Options", "Message", "Note", "Reçue le", "Par"]].concat(l.map(r => { const x = date(r.d) || {}; return [x.t, x.d ? dateNette(x.d) : "", x.h, r.n, r.p, r.q, r.pl.map(t => `${t[1]} × ${t[0]}`).join(", "), du(r) || "", r.paye || "", ETATS[r.s], r.vu || "", r.m, r.tel, r.o.join(", "), r.msg, r.note, r.t, SOURCES[r.src] || r.src]; })).map(y => y.map(q).join(";")).join("\r\n") + "\r\n";
  }
  const cleNom = r => mots(nomListe(r)).replace(/^(famille|mme|m\.|mr|madame|monsieur)\s+/, "");
  const alpha = (a, b) => { const x = cleNom(a), y = cleNom(b); return x < y ? -1 : x > y ? 1 : range(a, b); };

  /* ---------- garder, et joindre le script ---------- */
  function garde() { if (O.garde) O.garde({ v: 1, base: [...base.values()], file: file.map(o => { const y = Object.assign({}, o); delete y.vole; return y; }), E }); }
  function charge(o) {
    base = new Map(((o || {}).base || []).map(r => [r.id, entier(r)])); file = ((o || {}).file || []).slice(); E = Object.assign(neufEtat(), (o || {}).E); vue = null; pile.length = avenir.length = 0;
    avise("charge");
  }
  function branche(o) { O = Object.assign(O, o); return Resa; }
  const sig = o => { const t = JSON.stringify(o); let h = 5381, k = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = (h * 33 ^ c) >>> 0; k = (k * 31 + c) >>> 0; } return h.toString(36) + k.toString(36) + t.length.toString(36); };
  const relie = () => !!(O.relie && O.relie());
  const pretes = () => file.filter(o => !o.ml || o.apres <= Date.now()).slice(0, 200);      // un mail attend son heure ; il dira ce qu'on a encore corrigé d'ici là
  const pousse = ms => { if (!relie()) return; clearTimeout(pousse.t); pousse.t = setTimeout(() => synchro(), ms == null ? 1200 : ms); const m = Math.min(...file.filter(o => o.ml).map(o => o.apres)); if (isFinite(m)) { clearTimeout(pousse.m); pousse.m = setTimeout(() => synchro(), Math.max(0, m - Date.now()) + 60); } };
  async function synchro(o) {         // porte ce qui attend, et rapporte la liste si elle a changé
    if (!relie()) return false; if (envol) { encore = true; return envol; }
    return (envol = (async () => {
      const pris = pretes(), corps = { f: "synchro", v: (o || {}).tout ? "" : E.v }; pris.forEach(y => { y.vole = true; });
      if (pris.length) corps.ops = pris.map(y => { const z = { i: y.i, r: y.r, k: y.k }; if (y.neuf) z.neuf = 1; if (y.ml) z.ml = y.ml; if (y.v) z.v = y.v; return z; });
      let sd = "", sg = "", md = null;
      if (O.dates) { const l = O.donnees ? O.donnees() : dates(); sd = sig(l); if (sd !== E.sd || (o || {}).tout) corps.dates = { l }; if (E.g && (sg = sig(E.g)) !== E.sg) corps.reglages = E.g; if (O.modeles) { md = O.modeles(); if (md && sig(md) !== E.sm) corps.modeles = md; } }
      avise("envol"); let r = null, souci = "";
      try { r = await O.appelle(corps); if (!r || r.brut != null) souci = "muet"; else if (!r.ok) souci = r.erreur || "serveur"; } catch (e) { souci = typeof navigator !== "undefined" && navigator.onLine === false ? "hors" : e && e.name === "AbortError" ? "lent" : "muet"; }
      pris.forEach(y => { delete y.vole; });
      if (souci) { E.souci = souci; rates++; envol = null; garde(); avise("souci"); if (souci !== "cle" && (pris.length || encore)) pousse(Math.min(120000, 4000 * 2 ** Math.min(rates, 5))); encore = false; return false; }
      const faits = new Set(pris.map(y => y.i)); rates = 0;
      if (r.r) base = new Map(r.r.map(y => [y.id || "L" + sig([y.n, y.p, y.t, y.m]), entier(y)])); else { const non = new Set((r.rates || []).map(y => y.i)); applique(base, pris.filter(y => !non.has(y.i))); }
      file = file.filter(y => !faits.has(y.i)); vue = null;
      if (!E.vus[""]) E.vus[""] = maintenant();      // reliée à l'instant : ce qui est déjà là n'est pas « nouveau »
      Object.assign(E, { v: r.v || E.v, t: Date.now(), souci: "" }); if (r.x) E.x = r.x; ["quota", "feuille", "script", "fin", "nom"].forEach(k => { if (r[k] != null) E[k] = r[k]; });
      if (corps.dates) E.sd = sd; if (corps.reglages) E.sg = sg; else if (r.g && (!E.g || (r.g.t || 0) > (E.g.t || 0))) { E.g = r.g; E.sg = sig(r.g); } if (corps.modeles) E.sm = sig(md);
      envol = null; garde(); avise(r.r || pris.length ? "recu" : "pareil");
      const mal = (r.mails || []).filter(y => !y.ok), ab = (r.rates || []); if (mal.length || ab.length) avise({ mails: mal, rates: ab });
      if (encore || pretes().length) { encore = false; pousse(300); }
      return true;
    })());
  }
  function veille(ms) { clearInterval(minuteur); if (ms) minuteur = setInterval(() => { if (relie() && !(typeof document !== "undefined" && document.hidden)) synchro(); }, ms); }
  function regles(k) { if (!k) return E.g || {}; E.g = Object.assign({}, E.g, k, { t: Date.now() }); garde(); avise("regles"); pousse(); return E.g; }
  const etat = () => ({ relie: relie(), envol: !!envol, attend: file.length, mails: file.filter(o => o.ml).length, t: E.t, souci: E.souci, quota: E.quota, feuille: E.feuille, script: E.script, fin: E.fin || 0, nom: E.nom || "", neuves: neuves() });
  function lacheMails(l) { const avant = file.length; file = file.filter(o => !o.ml || o.vole || (l && !l.includes(o.i))); vue = null; garde(); avise("change"); return avant - file.length; }      // « Ne pas l'envoyer »

  return { ETATS, SOURCES, branche, charge, garde, ecoute: f => { ecoutes.add(f); return () => ecoutes.delete(f); }, jalon: carte, toutes, une, deDate, dates, date, compte, attente, rang, repechables, neuve, neuves, vus, tient,
    fait, dehors, annule, refait, reprend, peutAnnuler: () => O.fil ? O.fil.peut(true) : pile.length > 0, peutRefaire: () => O.fil ? O.fil.peut(false) : avenir.length > 0, deQui, repartit, connue, oublie, metPlaces, metTarif, lit, litListe, memes, trouve, gens, csv, alpha, nomDe, nomListe, du, argent, places, chiffres, mots, maintenant, neufId, secret,
    synchro, pousse, veille, regles, etat, relie, lacheMails, oublieSync: () => { E.v = E.sd = E.sg = E.sm = ""; E.fin = 0; } };
})();
