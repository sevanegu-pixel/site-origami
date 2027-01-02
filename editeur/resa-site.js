/* Origami Atelier : ce que voient les visiteurs qui réservent sur le site, réglé dans la fenêtre « Réservations », rubrique « Sur le site ». À gauche les
   réglages (Allure, Ce qu'on demande, Mots, Mails, Google), à droite la vraie fenêtre des visiteurs (resa-vit.js) posée sur la page ouverte dans l'éditeur,
   à l'ordinateur ou au téléphone ; un clic sur un de ses morceaux mène à son réglage.
   Ces réglages sont dans l'agenda (agenda.resa) et valent pour toutes les dates : lg la langue, al l'allure, m les mots changés, et ce qu'on demande (att tel
   msg max f inf pay qs), qu'un événement ou une date peut avoir à lui (resaReglagesSite, dans la fiche de droite). Les réglages des mails, eux, ne vont jamais
   dans le dépôt, qui est public : Resa.regles(). Les cases portent data-k « s. » (pour tous) ou « r. » (la date), les boutons data-a « s-… ». */
"use strict";
const ResaSite = (() => {
  const A = Agd, L = ResaLiens, e_ = ResaCadre.e, CLE_VUE = "mep-resa-site";
  const V = Object.assign({ onglet: "allure", ecran: "ordi", phase: "form", mail: "confirmation" }, (() => { try { return JSON.parse(localStorage.getItem(CLE_VUE) || "{}"); } catch (e) { return {}; } })());
  const note = () => { try { localStorage.setItem(CLE_VUE, JSON.stringify(V)); } catch (e) {} };
  const ONGLETS = [["allure", "Allure"], ["demande", "Formulaire"], ["mots", "Mots"], ["mails", "Mails"], ["google", "Google"]];
  const PHASES = [["form", "Réserver"], ["attente", "Complet"], ["fait", "C'est réservé"], ["gere", "Changer, annuler"], ["liste", "Les dates"], ["mal", "Une panne"]];
  const MAILS = [["confirmation", "Confirmation"], ["attente", "Liste d'attente"], ["liberee", "Place libérée"], ["annulation", "Annulation"], ["rappel", "Rappel"], ["merci", "Merci"], ["annule", "Date annulée"]];
  let K = null, Z = null, jourDe = () => "", F = null, pret = false, OFFICE = {}, MOTS = null, cherche = "", plus = false, code = { n: "", dit: "", part: false }, oeil = null, souleve = 0;
  const z$ = s => Z && Z.querySelector(s), G = () => A.lis().resa || {}, al = () => G().al || {};

  /* ---------- changer ---------- */
  function regle(t, fn, cle) {        // ce qui vaut pour toutes les dates ; prend son rang dans « Annuler » de la fenêtre
    const lis = () => JSON.stringify(A.lis().resa || null), remet = s => () => A.change(a => { const r = JSON.parse(s); if (r) a.resa = r; else delete a.resa; }), avant = lis();
    if (!A.change(a => { a.resa = a.resa && typeof a.resa === "object" ? a.resa : {}; return fn(a.resa); }, cle)) return false;
    const apres = lis(); if (apres !== avant) Resa.dehors(t, { av: remet(avant), ap: remet(apres) }, cle); return true;
  }
  const pose = (o, k, v) => { if (v === "" || v == null || v === false) delete o[k]; else o[k] = v; };
  const metAl = (k, v, cle) => regle("Allure", r => { r.al = Object.assign({}, r.al); pose(r.al, k, v); }, cle);
  function mails(t, fn, cle) {        // les réglages des mails : privés, gardés avec les réservations
    const av = copie(Resa.regles()), g = copie(av); fn(g); if (JSON.stringify(g) === JSON.stringify(av)) return; const vide = Object.assign({}, ...Object.keys(g).map(k => ({ [k]: undefined })));
    Resa.regles(g); Resa.dehors(t, { av: () => Resa.regles(Object.assign({}, vide, av)), ap: () => Resa.regles(g) }, cle);
  }

  /* ---------- des cases ---------- */
  const champ = (k, titre, v, o) => { o = o || {}; const p = (o.p ? ` placeholder="${e_(o.p)}"` : "") + (o.t ? ` title="${e_(o.t)}"` : ""); return `<label class="rs-ch${o.c ? " " + o.c : ""}"><span>${titre}</span>${o.l ? `<textarea data-k="${k}" rows="${o.l}"${p}>${e_(v)}</textarea>` : `<input type="${o.type || "text"}" data-k="${k}" value="${e_(v)}"${p}${o.type ? "" : ' autocomplete="off" spellcheck="false"'}>`}</label>`; };
  const choix = (k, titre, v, l, t) => `<label class="rs-ch"${t ? ` title="${e_(t)}"` : ""}><span>${titre}</span><select data-k="${k}">${l.map(y => `<option value="${e_(y[0])}"${String(y[0]) === String(v) ? " selected" : ""}>${e_(y[1])}</option>`).join("")}</select></label>`;
  const coche = (k, titre, v, t) => `<label class="rs-coche"${t ? ` title="${e_(t)}"` : ""}><input type="checkbox" data-k="${k}"${v ? " checked" : ""}> ${titre}</label>`;
  const rang = (titre, h, c) => `<div class="rs-rg${c ? " " + c : ""}"><span>${titre}</span>${h}</div>`, groupe = (id, t, h) => `<section class="rs-gr" data-gr="${id}"><h4>${t}</h4>${h}</section>`;
  const retour = (k, mis, t) => `<button class="rs-off" data-a="s-office" data-c="${k}" title="${e_(t || "Revenir à « comme le site »")}" aria-label="${e_(t || "Comme le site")}"${mis ? "" : " hidden"}>↺</button>`;
  const hex = c => { if (/^#[0-9a-f]{6}$/i.test(c || "")) return c.toLowerCase(); const m = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(c || ""); return m ? "#" + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, "0")).join("") : ""; };
  const segs = (k, titre, v, l, d) => rang(titre, `<div class="segs">${l.map(y => `<button data-a="s-al" data-c="${k}" data-v="${y[0]}"${(v == null ? d || "" : String(v)) === String(y[0]) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${y[1]}</button>`).join("")}</div>`, "large");
  const glisse = (k, titre, min, max, d, u) => { const v = al()[k], n = v == null || v === "" ? OFFICE[k] != null ? OFFICE[k] : d : v; return rang(titre, `<input type="range" data-k="s.al.${k}" min="${min}" max="${max}" value="${n}" aria-label="${e_(titre)}"><input type="number" data-k="s.al.${k}#" min="${min}" max="${max}" value="${n}" aria-label="${e_(titre)}"><small>${u == null ? "px" : u}</small>${retour(k, v != null && v !== "")}`); };
  const theme = () => { try { return [...new Set(couleursTheme().map(c => c.v.slice(0, 7).toLowerCase()).concat("#ffffff", "#000000"))].filter(c => /^#[0-9a-f]{6}$/.test(c)).slice(0, 8); } catch (e) { return ["#ffffff", "#000000"]; } };
  const couleur = (k, titre) => { const v = al()[k]; return rang(titre, `<input type="color" data-k="s.al.${k}" value="${hex(v) || hex(OFFICE[k]) || "#9781ff"}" aria-label="${e_(titre)}"><span class="rs-past">${theme().map(t => `<button data-a="s-al" data-c="${k}" data-v="${t}" style="background:${t}" title="${t}" aria-label="${e_(titre)} : ${t}"${hex(v) === t ? ' class="on"' : ""}></button>`).join("")}</span>${retour(k, !!v)}`, "coul"); };
  const police = (k, titre) => { const v = String(al()[k] || "").replace(/["']/g, ""); return rang(titre, `<button class="rs-pol" data-a="s-police" data-c="${k}"${v ? ` style="font-family:'${e_(v)}'"` : ""}>${e_(v || "Comme le site")}</button>${retour(k, !!v)}`); };

  /* ---------- l'allure ---------- */
  const ALLURES = [
    ["Comme le site", {}],
    ["Nuit", { f: "#0e0c14", t: "#f3effc", a: "#9781ff", at: "#0e0c14", cf: "#1b1826", cb: "#3f3861", r: 16, vo: 72, fl: 6 }],
    ["Papier", { f: "#f7f1e5", t: "#2a2118", a: "#a63f20", at: "#ffffff", cf: "#fffaf0", cb: "#cdbb9c", r: 3, rc: 2, rb: 2, ch: "ligne", ti: 1, tt: 34, v: "#2a2118", vo: 48 }],
    ["Billet", { f: "#ffe9c7", t: "#2b1a10", a: "#c22a21", at: "#ffffff", cf: "#fff4e0", cb: "#cfa974", de: "billet", r: 14, tu: 1, an: "tourne" }],
    ["Volet", { forme: "droite", w: 460, vo: 40, an: "glisse" }],
    ["Affiche", { forme: "plein", tu: 1, tt: 60, tg: 900, r: 0, rc: 0, rb: 0, ch: "ligne", an: "fondu" }],
    ["Tordu", { de: "penche", r: 0, rc: 0, rb: 0, tu: 1, tt: 34, an: "tourne" }],
    ["Brut", { f: "#ffffff", t: "#000000", a: "#ffd400", at: "#000000", cf: "#ffffff", cb: "#000000", bo: 3, bc: "#000000", r: 0, rc: 0, rb: 0, de: "dur", tu: 1, bu: 1, tg: 800, an: "zoom" }],
    ["Doux", { f: "#fff7fb", t: "#43304a", a: "#8e3f6e", at: "#ffffff", cf: "#ffe7f2", cb: "#f0c6dc", r: 30, rc: 18, rb: 99, ch: "plein", v: "#43304a", vo: 45, fl: 8 }],
    ["Photo à côté", { im: "cote", w: 560, r: 20, an: "zoom" }],
    ["Ligne", { ch: "ligne", bt: "contour", im: "non", r: 0, rc: 0, rb: 0, bo: 1, om: 0, an: "fondu" }],
    ["Néon", { f: "#07060d", t: "#eafcff", a: "#39f3ff", at: "#07060d", cf: "#10121f", cb: "#2f4478", bo: 2, bc: "#ff3df0", r: 10, bt: "contour", vo: 75, fl: 4, an: "zoom" }],
    ["Bande", { de: "bande", r: 6, rc: 6, rb: 6 }],
    ["Cadre", { de: "cadre", r: 4, rc: 2, rb: 2, ti: 1 }],
    ["Tiroir", { forme: "bas", w: 760, r: 26 }],
    ["Cinéma", { im: "fond", f: "#000000", t: "#ffffff", a: "#ffffff", at: "#000000", r: 0, rc: 0, rb: 0, tt: 40, vo: 85, an: "fondu" }],
  ];
  const sansPolices = o => { const y = Object.assign({}, o); delete y.fo; delete y.ft; return JSON.stringify(Object.keys(y).sort().map(k => [k, y[k]])); };
  function vignette(o) {              // un dessin de la fenêtre, avec ses couleurs et sa forme
    const f = o.f || OFFICE.f || "#1b0f3c", t = o.t || OFFICE.t || "#fff", a = o.a || OFFICE.a || "#9781ff", r = Math.min(9, (o.r == null ? OFFICE.r == null ? 18 : OFFICE.r : o.r) / 3), rb = Math.min(6, (o.rb == null ? OFFICE.rb == null ? 10 : OFFICE.rb : o.rb) / 3);
    const ou = { droite: `right:0;top:0;bottom:0;width:46%;border-radius:${r}px 0 0 ${r}px`, gauche: `left:0;top:0;bottom:0;width:46%;border-radius:0 ${r}px ${r}px 0`, bas: `left:12%;right:12%;bottom:0;height:76%;border-radius:${r}px ${r}px 0 0`, plein: "inset:0" }[o.forme] || `left:${o.im === "cote" ? 14 : 25}%;right:${o.im === "cote" ? 14 : 25}%;top:9%;bottom:9%;border-radius:${r}px`;
    const de = { dur: `box-shadow:3px 3px 0 ${a}`, bande: `border-top:3px solid ${a}`, cadre: `outline:1px solid ${a};outline-offset:-4px`, penche: "border-radius:0;clip-path:polygon(0 7%,100% 0,94% 100%,5% 93%)", billet: "-webkit-mask:radial-gradient(circle 4px at 0 46%,#0000 97%,#000),radial-gradient(circle 4px at 100% 46%,#0000 97%,#000);-webkit-mask-composite:source-in;mask-composite:intersect" }[o.de] || "";
    const im = o.im === "non" ? "" : o.im === "cote" ? '<u class="im cote"></u>' : o.im === "fond" ? '<u class="im fond"></u>' : '<u class="im"></u>';
    return `<i class="rs-vi" style="--pa:${OFFICE.f || "#110633"}"><i class="b" style="${ou};background:${f};color:${t};${o.bo ? `border:${Math.min(2, o.bo)}px solid ${o.bc || a};` : ""}${de}">${im}<u class="c"><u class="h" style="${o.tu ? "height:5px;" : ""}"></u><u class="l${o.ch === "ligne" ? " li" : ""}"></u><u class="l${o.ch === "ligne" ? " li" : ""}"></u><u class="bt" style="border-radius:${rb}px;${o.bt === "contour" ? `box-shadow:inset 0 0 0 1px ${a}` : `background:${a}`}"></u></u></i></i>`;
  }
  const clarte = c => { const h = hex(c); if (!h) return null; const f = i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
  const ecart = (a, b) => { a = clarte(a); b = clarte(b); return a == null || b == null ? 21 : (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  const COTE = f => /^(droite|gauche)$/.test(f || "");
  function allureHtml() {
    const o = al(), v = k => o[k] || "", la = sansPolices(o), mal = (a, b) => ecart(v(a) || OFFICE[a], v(b) || OFFICE[b]) < 3.5;
    return groupe("toutes", "Toutes faites", `<div class="rs-al">${ALLURES.map((y, i) => `<button data-a="s-allure" data-i="${i}"${sansPolices(y[1]) === la ? ' class="on" aria-pressed="true"' : ""}>${vignette(y[1])}<span>${y[0]}</span></button>`).join("")}</div>`)
      + groupe("forme", "La fenêtre", segs("forme", "Où", o.forme, [["", "Au milieu"], ["droite", "À droite"], ["gauche", "À gauche"], ["bas", "En bas"], ["plein", "Partout"]]) + glisse("w", "Largeur", 320, 1000, 540) + (o.forme === "plein" ? "" : glisse("r", "Coins", 0, 60, 18)) + segs("de", "Décor", o.de, [["", "Aucun"], ["bande", "Bande"], ["cadre", "Cadre"], ["dur", "Ombre dure"], ["billet", "Billet"], ["penche", "Tordu"]])
        + (o.forme === "plein" ? "" : glisse("bo", "Bord", 0, 12, 0) + (o.bo ? couleur("bc", "Couleur du bord") : "") + rang("Ombre", `<label class="rs-coche"><input type="checkbox" data-k="s.al.om"${o.om === 0 ? "" : " checked"}> douce, autour</label>`)) + segs("an", "Arrivée", o.an, [["", "Monte"], ["fondu", "Fondu"], ["zoom", "Zoom"], ["glisse", "Glisse"], ["tourne", "Tourne"]], COTE(o.forme) ? "glisse" : "") + `<button class="lien" data-a="s-rejoue">Revoir l'arrivée</button>`)
      + groupe("couleurs", "Les couleurs", couleur("f", "Fond") + couleur("t", "Texte") + couleur("a", "Accent") + couleur("at", "Texte du bouton") + couleur("cf", "Cases") + couleur("cb", "Bord des cases") + couleur("er", "Erreurs")
        + (mal("t", "f") ? `<p class="rs-souci">Le texte se lit mal sur ce fond. <button class="lien" data-a="s-lisible" data-c="t" data-v="f">L'éclaircir ou le foncer</button></p>` : "") + (o.bt !== "contour" && mal("at", "a") ? `<p class="rs-souci">Les mots du bouton se lisent mal. <button class="lien" data-a="s-lisible" data-c="at" data-v="a">Corriger</button></p>` : ""))
      + groupe("titre", "Le titre", police("ft", "Police") + glisse("tt", "Taille", 16, 90, 30) + segs("tg", "Graisse", o.tg, [["", "D'office"], ["400", "Normale"], ["600", "Demi"], ["800", "Grasse"]]) + couleur("tc", "Couleur") + rang("Lettres", `<label class="rs-coche"><input type="checkbox" data-k="s.al.tu"${o.tu ? " checked" : ""}> CAPITALES</label><label class="rs-coche"><input type="checkbox" data-k="s.al.ti"${o.ti ? " checked" : ""}> <i>italique</i></label>`))
      + groupe("textes", "Les textes et les cases", police("fo", "Police") + segs("ch", "Cases", o.ch, [["", "Avec un bord"], ["plein", "Pleines"], ["ligne", "Une ligne"]]) + glisse("rc", "Coins des cases", 0, 30, 10))
      + groupe("bouton", "Le bouton", segs("bt", "Genre", o.bt, [["", "Plein"], ["contour", "Contour"]]) + glisse("rb", "Coins", 0, 99, 10) + rang("Lettres", `<label class="rs-coche"><input type="checkbox" data-k="s.al.bu"${o.bu ? " checked" : ""}> CAPITALES</label>`))
      + groupe("image", "La photo de l'événement", segs("im", "Place", o.im, [["", "En haut"], ["cote", "À côté"], ["fond", "En fond"], ["non", "Sans"]]) + (v("im") ? "" : glisse("ih", "Hauteur", 80, 400, 200)) + `<p class="rs-sous">C'est celle de la fiche, dans l'agenda.</p>`)
      + groupe("voile", "Derrière la fenêtre", couleur("v", "Voile") + glisse("vo", "Force", 0, 100, 62, "%") + glisse("fl", "Flou", 0, 30, 0));
  }

  /* ---------- ce qu'on demande ---------- */
  const DUREES = [[0, "Au début"], [15, "15 min avant"], [30, "30 min avant"], [60, "1 h avant"], [120, "2 h avant"], [180, "3 h avant"], [360, "6 h avant"], [720, "12 h avant"], [1440, "1 jour avant"], [2880, "2 jours avant"], [10080, "1 semaine avant"]];
  const TOUTES_FAITES = [["Comment nous avez-vous connus ?", "choix", ["Une affiche", "Les réseaux", "Le bouche à oreille", "Un journal", "Autrement"]], ["Une place pour un fauteuil roulant ?", "choix", ["Oui", "Non"]], ["L'âge des enfants", "", []], ["Une allergie, un régime ?", "", []]];
  function questionsHtml(p, l) {
    return (l || []).map((q, i) => `<div class="rs-qu"><div class="rs-rang2"><input type="text" data-k="${p}.qs.${i}.l" value="${e_(q.l)}" placeholder="La question" aria-label="La question"><button data-a="s-qote" data-p="${p}" data-i="${i}" title="Enlever cette question" aria-label="Enlever cette question">✕</button></div>
      <div class="rs-rang2"><select data-k="${p}.qs.${i}.t" aria-label="Genre de réponse">${[["", "Réponse courte"], ["long", "Réponse longue"], ["choix", "Au choix"]].map(y => `<option value="${y[0]}"${(q.t || "") === y[0] ? " selected" : ""}>${y[1]}</option>`).join("")}</select>${coche(`${p}.qs.${i}.ob`, "obligatoire", q.ob)}</div>${q.t === "choix" ? `<textarea data-k="${p}.qs.${i}.o" rows="${Math.max(3, (q.o || []).length + 1)}" placeholder="Une réponse par ligne" aria-label="Les réponses">${e_((q.o || []).join("\n"))}</textarea>` : ""}</div>`).join("")
      + `<div class="rs-gestes un"><button data-a="s-qplus" data-p="${p}">＋ Question</button>${p === "s" ? TOUTES_FAITES.map((y, i) => (l || []).some(q => q.l === y[0]) ? "" : `<button data-a="s-qfaite" data-i="${i}">${e_(y[0])}</button>`).join("") : ""}</div>`;
  }
  function ferme(p, r, com) {         // quand on ne peut plus réserver
    const f = r.f == null || r.f === "" ? "" : +r.f, fd = com && com.f != null && com.f !== "" ? +com.f : 60, nom = n => (DUREES.find(y => y[0] === n) || [0, `${n} min avant`])[1];
    return choix(`${p}.f`, "On ne réserve plus", f, (com ? [["", "Comme partout"]] : []).concat(DUREES, f !== "" && !DUREES.some(y => y[0] === f) ? [[f, nom(f)]] : []).map(y => !com && y[0] === 60 && f === "" ? ["", y[1]] : y), com ? `Partout : ${nom(fd).toLowerCase()}` : "");
  }
  function demandeHtml(p, r, com) {   // com : ce qui vaut partout, quand c'est une date qu'on règle
    const t = (k, l, d) => choix(`${p}.${k}`, { att: "Quand c'est complet", tel: "Téléphone", msg: "Un mot pour nous" }[k], r[k] || (com ? "" : d), (com ? [["", "Comme partout"]] : []).concat(l));
    return t("att", [["oui", "Proposer la liste d'attente"], ["non", "Dire que c'est complet"]], "oui") + `<div class="rs-2">${t("tel", [["fac", "Facultatif"], ["oui", "Obligatoire"], ["non", "Ne pas le demander"]], "fac")}${t("msg", [["non", "Ne pas le demander"], ["oui", "Le proposer"]], "non")}</div>
      ${com ? "" : `<div class="rs-2">`}${champ(`${p}.max`, "Places par réservation", r.max || "", { p: `${(com && com.max) || 10} au plus`, t: "Combien de places une même personne peut prendre" })}${com ? "" : ferme(p, r) + "</div>"}
      ${champ(`${p}.inf`, "À savoir", r.inf || "", { l: 3, p: (com && com.inf) || "Ouverture des portes 30 minutes avant. Prévoir des habits chauds…", t: "Montré sous le formulaire et dans le mail de confirmation" })}${champ(`${p}.pay`, "Régler d'avance", r.pay || "", { p: (com && com.pay) || "facultatif : un lien TWINT, PayPal, SumUp…", t: "Un bouton « Régler d'avance », une fois la réservation faite", c: r.pay && !/^https?:\/\/\S+$/.test(r.pay) ? "mal" : "" })}
      <div class="rs-ch"><span>Questions en plus${com && !(r.qs || []).length && (com.qs || []).length ? ` : celles de partout (${com.qs.length})` : ""}</span>${questionsHtml(p, r.qs)}</div>`;
  }
  const demandeTout = () => `<p class="rs-sous">Pour toutes les dates qu'on réserve sur le site. Un événement ou une date peut avoir les siens : « Les gens », la date, puis ses réglages à droite.</p>` + demandeHtml("s", G(), null) + `<p class="rs-sous">Le nom et l'e-mail sont toujours demandés : c'est là que part la confirmation. La jauge, les tarifs et les options se règlent sur chaque date.</p>`;

  /* dans la fiche de droite : comment cette date se réserve */
  const facon = r => r.m === "non" ? "" : r.m || "";
  const BOUTONS = [["", "Pas de bouton"], ["site", "Sur ce site"], ["lien", "Un lien, une billetterie"], ["mail", "Par mail"], ["tel", "Par téléphone"]];
  const siens = r => ["att", "tel", "msg", "max", "f", "inf", "pay", "qs"].filter(k => r[k] != null && r[k] !== "" && !(Array.isArray(r[k]) && !r[k].length)).length;
  function deDate(x, r) {
    const m = facon(r), com = G(), n = siens(r), d = Resa.date(x.i) || {}, seul = !ResaRelie.relie();
    return choix("r.m", "Le bouton « Réserver » du site", m, BOUTONS) + (m === "lien" ? champ("r.u", "L'adresse", r.u || "", { p: "https://…", c: r.u && !/^https?:\/\/\S+$/i.test(r.u) ? "mal" : "" }) : m === "mail" ? champ("r.u", "À quelle adresse", r.u || "", { p: mailSite() || "nom@exemple.org" }) : m === "tel" ? champ("r.u", "Le numéro", r.u || "", { p: "+41 22 000 00 00" }) : "")
      + (m === "site" ? `${champ("r.o", "On réserve dès", (r.o || "").replace(" ", "T"), { type: "datetime-local", t: "Vide : tout de suite" })}${ferme("r", r, com)}<button class="rs-plus" data-a="s-plus" aria-expanded="${plus}">${plus ? "▾" : "▸"} Ce qu'on demande${n ? ` (${n} à part)` : ", comme partout"}</button>${plus ? demandeHtml("r", r, com) : ""}
        <div class="rs-gestes un"><button data-a="s-voir">Voir la fenêtre des visiteurs</button></div>${d.cap === undefined || d.cap === "" ? `<p class="rs-sous">Sans jauge, on réserve sans limite.</p>` : ""}${seul ? `<p class="rs-sous">${envoiSite() ? "Le script Google du site n'est pas encore relié" : "Sans script Google"} : la messagerie du visiteur s'ouvre avec sa demande écrite. <button class="lien" data-a="s-google">${envoiSite() ? "Le relier" : "Tout recevoir ici"}</button></p>` : ""}` : "");
  }

  /* ---------- les mots ---------- */
  const LANGUES = [["", "Celle de la page"], ["fr", "Français"], ["en", "English"], ["de", "Deutsch"], ["it", "Italiano"], ["es", "Español"]];
  const GROUPES = [["Le formulaire", "places place date dates autres prenom nom mail tel msg fac total regler gratuit savoir duree"], ["Le bouton", "reserver reserverN attendreN envoi long"], ["Ce qui reste", "reste dernieres complet attente attenteDit attenteTrop completDit"], ["Quand on ne réserve pas", "bientot bientotLe ferme passee annule reporte rien"], ["C'est réservé", "fait faitMail faitSans faitAttente rang deja agenda ics payer changer fermer"], ["Changer, annuler", "mienne enregistrer changee annuler surAnnuler oui non annulee annuleeDit proposee confirmer confirmee"], ["Ce qui manque, les pannes", "eNom eMail eTel ePlaces eMax eRep eReste eReseau eServeur eEcrire eTrop introuvable mailto mailtoDit"], ["Lu à voix haute", "moins plus retour"]];
  const TU = { dates: "Choisis une date", attenteDit: "C'est complet pour l'instant. Laisse tes coordonnées : si des places se libèrent, nous t'écrivons.", faitMail: "Un mail de confirmation est parti à {m}. Pas reçu ? Regarde dans les indésirables.", faitSans: "Ta réservation est bien notée, mais le mail de confirmation n'a pas pu partir.", faitAttente: "Tu es sur la liste d'attente", rang: "Tu es en 1re position.|Tu es en {n}e position.", deja: "Avec tes réservations d'avant, cela fait {n} place pour cette date.|Avec tes réservations d'avant, cela fait {n} places pour cette date.", mienne: "Ta réservation", annulee: "Ta réservation est annulée", annuleeDit: "Merci d'avoir prévenu : ces places serviront à d'autres.", proposee: "Une place s'est libérée pour toi. Confirme ta venue pour la garder.", eNom: "Ton nom, s'il te plaît", eRep: "Une réponse, s'il te plaît", eReseau: "Pas de connexion. Rien n'est perdu : réessaie dans un instant.", eServeur: "La réservation n'est pas passée. Réessaie dans un instant{m}.", eEcrire: ", ou écris à {m}", eTrop: "Beaucoup de demandes en ce moment : réessaie dans quelques minutes.", mailto: "Ta messagerie s'ouvre", mailtoDit: "La demande y est déjà écrite : il ne reste qu'à l'envoyer. Rien ne s'ouvre ? Écris à {m}." };
  const langue = () => { const l = G().lg || (typeof doc !== "undefined" && doc && doc.documentElement.lang || "fr").slice(0, 2).toLowerCase(); return MOTS && MOTS[l] ? l : "fr"; };
  const office = k => (MOTS[langue()] || {})[k] || (MOTS.fr || {})[k] || "", tutoie = () => { const m = G().m || {}; return Object.keys(TU).every(k => m[k] === TU[k] || TU[k] === MOTS.fr[k]); };
  function motsHtml() {
    if (!MOTS) return `<p class="rs-sous">Un instant, l'aperçu se prépare…</p>`; const m = G().m || {}, q = Resa.mots(cherche), fr = langue() === "fr";
    const une = k => { const d = office(k), p = d.split("|"), v = (m[k] || "").split("|"), long = d.length > 60; if (!d || (q && !Resa.mots([d, m[k]].join(" ")).includes(q))) return "";
      return `<div class="rs-mo${m[k] ? " mis" : ""}" data-mo="${k}">${p.map((t, i) => `<label>${p.length > 1 ? `<small>${i ? "Plusieurs" : "Une seule"}</small>` : ""}${long ? `<textarea data-k="s.m.${k}.${i}" rows="2" placeholder="${e_(t)}">${e_(v[i] && v[i] !== t ? v[i] : "")}</textarea>` : `<input type="text" data-k="s.m.${k}.${i}" value="${e_(v[i] && v[i] !== t ? v[i] : "")}" placeholder="${e_(t)}">`}</label>`).join("")}${m[k] ? `<button class="rs-off" data-a="s-mot" data-c="${k}" title="Revenir à « ${e_(p.join(" / "))} »" aria-label="Revenir aux mots d'office">↺</button>` : ""}</div>`; };
    const l = GROUPES.map(y => { const h = y[1].split(" ").map(une).join(""); return h ? groupe("", y[0], h) : ""; }).join("");
    return choix("s.lg", "Langue de la fenêtre", G().lg || "", LANGUES) + `<div class="rs-gestes un">${fr ? `<button data-a="s-tu">${tutoie() ? "Vouvoyer les visiteurs" : "Tutoyer les visiteurs"}</button>` : ""}${Object.keys(m).length ? `<button data-a="s-motsOte">Tous les mots d'office</button>` : ""}</div><label class="rs-ch"><input type="text" data-k="s.cherche" value="${e_(cherche)}" placeholder="Chercher un mot, ou cliquer dessus dans l'aperçu" aria-label="Chercher un mot"></label><p class="rs-sous">En gris, les mots d'office : écrire par-dessus les change. Garder {n}, {m} et {d} : le nombre, l'adresse et la date s'y mettent.</p>${l || `<p class="rs-rien">Aucun mot ne correspond.</p>`}`;
  }

  /* ---------- les mails ---------- */
  function mailsHtml() {
    const g = Resa.regles(), av = g.avis || {}, au = g.auto || {}, e = Resa.etat(), nom = reglagesSite().nom || "", heures = Array.from({ length: 14 }, (_, i) => [i + 8, `${i + 8} h`]), jours = s => [1, 2, 3, 4, 5, 7, 10, 14].map(n => [n, s.replace("#", n === 1 ? "la veille" : n + " jours avant")]), apres = [1, 2, 3, 5, 7].map(n => [n, n === 1 ? "le lendemain" : n + " jours après"]);
    return (ResaRelie.relie() ? "" : `<p class="rs-souci">Ces mails partent du compte Google relié au site. <button class="lien" data-a="s-google">Le relier</button></p>`)
      + (typeof mailsOuvre === "function" ? groupe("ce", `Ce mail : ${MAILS.find(y => y[0] === V.mail)[1].toLowerCase()}`, dessineA(V.mail) ? `<p class="rs-sous">Dessiné dans la fenêtre « Mails ».</p><div class="rs-gestes un"><button data-a="s-mailDessine">Le modifier…</button><button data-a="s-mailSimple">Reprendre le mail simple</button></div>` : `<p class="rs-sous">Un mail simple, lisible partout, avec tout ce qu'il faut savoir.</p><div class="rs-gestes un"><button data-a="s-mailDessine">Le dessiner dans « Mails »…</button></div>`) : "")
      + groupe("", "De qui", champ("s.g.exp", "Le nom affiché", g.exp || "", { p: nom || "Le nom du site" }) + champ("s.g.rep", "Les réponses arrivent à", g.rep || "", { p: "la boîte du compte Google", c: g.rep && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.rep) ? "mal" : "" }))
      + groupe("", "Ce qui part tout seul", `<p class="rs-sous">La confirmation, la liste d'attente et l'annulation partent à chaque réservation faite sur le site. En plus :</p>` + coche("s.g.rappel", "Un rappel avant la date", au.rappel) + (au.rappel ? `<div class="rs-2">${choix("s.g.rappel.j", "Quand", au.rappel.j || 1, jours("#"))}${choix("s.g.rappel.h", "Dès", au.rappel.h || 10, heures)}</div>` : "") + coche("s.g.merci", "Un merci après", au.merci, "Seulement aux personnes notées « arrivées »") + (au.merci ? `<div class="rs-2">${choix("s.g.merci.j", "Quand", au.merci.j || 1, apres)}${choix("s.g.merci.h", "Dès", au.merci.h || 10, heures)}</div><p class="rs-sous">Aux personnes notées « arrivées » seulement.</p>` : ""))
      + groupe("", "Te prévenir", coche("s.g.avis.neuve", "À chaque réservation", av.neuve) + coche("s.g.avis.annule", "À chaque annulation", av.annule) + (av.neuve || av.annule ? champ("s.g.avis.a", "À quelle adresse", av.a || "", { p: "nom@exemple.org", c: !av.a || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(av.a) ? "mal" : "" }) : `<p class="rs-sous">Pas besoin d'avis : les nouvelles réservations arrivent ici, avec leur nombre sur le bouton « Réserv. ».</p>`))
      + (dessineA("attente") ? "" : groupe("", "Les mots", champ("s.g.attente", "À qui est sur la liste d'attente", (g.mots || {}).attente || "", { l: 5, p: "C'est complet pour l'instant, votre demande est bien notée. Si une place se libère, nous vous écrivons. Vous pouvez aussi venir à la billetterie : peu avant le début, une fois les personnes inscrites entrées, les places restantes sont données dans l'ordre de la liste." })))
      + (e.quota != null ? `<p class="rs-sous">Encore ${e.quota} mail${e.quota > 1 ? "s" : ""} aujourd'hui pour ce compte Google (une centaine par jour avec un compte gratuit).</p>` : "");
  }

  /* ---------- le script Google ---------- */
  const ERREURS = { code: "Ce n'est pas le bon code.", perime: "Ce code ne vaut plus : en demander un autre.", trop: "Trop d'essais : attendre un peu.", hors: "Pas de connexion.", muet: "Le script ne répond pas." };
  const ilya = t => { const m = Math.round((Date.now() - t) / 60000); return !t ? "jamais" : m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} jour${m > 2880 ? "s" : ""}`; };
  function googleHtml() {
    const E = ResaRelie.etat(), e = Resa.etat(), b = (a, t, f) => `<button data-a="${a}"${f ? ' class="fort"' : ""}>${t}</button>`;
    const sans = `<p>Sans lui, le bouton « Réserver » ouvre la messagerie du visiteur avec sa demande déjà écrite, et tu la notes ici.</p>`;
    if (E.k === "attente") return `<p>Un instant, je demande au script…</p>`;
    if (E.k === "rien") return `<p>Avec un petit script gratuit dans ton compte Google, les réservations du site arrivent ici toutes seules : la jauge se tient, la confirmation part, chacun peut changer ou annuler avec le lien de son mail. C'est le même script que celui des formulaires, à installer une fois.</p>${sans}<div class="rs-gestes">${b("s-installe", "L'installer, pas à pas", 1)}</div><p class="rs-sous">Il faut un compte Google, gratuit. Cinq étapes guidées, une seule fois, environ cinq minutes.</p>`;
    if (E.k === "vieux") return `<p>Le script Google du site répond, mais il ne tient pas encore les réservations : il faut le mettre à jour, avec le nouveau code que l'appli prépare.</p>${sans}<div class="rs-gestes">${b("s-installe", "Le mettre à jour, pas à pas", 1)}${b("s-verifie", "Vérifier encore")}</div>`;
    if (E.k === "cle") return `<p>Le script tient déjà les réservations, mais il ne connaît pas cet ordinateur. Un code à six chiffres arrive dans la boîte du compte Google qui l'a installé : il montre que c'est bien toi.</p>${code.part ? `<label class="rs-ch"><span>Le code envoyé à ${e_(E.a || "ta boîte")}</span><input type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" data-k="s.code" value="${e_(code.n)}" placeholder="123456"></label>` : ""}${code.dit ? `<p class="rs-souci">${e_(code.dit)}</p>` : ""}<div class="rs-gestes">${code.part ? b("s-codeDonne", "Relier cet ordinateur", 1) + b("s-code", "Envoyer un autre code") : b("s-code", "M'envoyer le code", 1)}</div>`;
    if (E.k === "hors" || E.k === "muet") return `<p>${E.k === "hors" ? "Pas de connexion. Tout marche quand même ici : ce qui change partira au retour d'Internet." : "Le script ne répond pas pour l'instant. S'il vient d'être mis à jour, il lui manque peut-être ton accord : l'étape « Donner son accord » du guide montre comment."}</p><div class="rs-gestes">${b("s-verifie", "Réessayer", 1)}${E.k === "muet" ? b("s-installe", "Ouvrir le guide") : ""}</div>`;
    return `${E.neuf ? `<p class="rs-souci">L'appli a une version plus récente de ce script. <button class="lien" data-a="s-installe">Le mettre à jour, pas à pas</button></p>` : ""}<p class="rs-bon">Reliées : les réservations du site arrivent ici. <small>Dernières nouvelles ${ilya(e.t)}${e.attend ? `, ${e.attend} changement${e.attend > 1 ? "s" : ""} à envoyer` : ""}.</small></p>${e.souci ? `<p class="rs-souci">${{ hors: "Pas de connexion : ce qui change partira à son retour.", lent: "Google met du temps à répondre, nouvel essai dans un instant." }[e.souci] || "Le dernier échange n'est pas passé, nouvel essai dans un instant."}</p>` : ""}
      <div class="rs-gestes">${e.feuille ? `<a class="rs-bt" href="${e_(e.feuille)}" target="_blank" rel="noopener">Ouvrir la feuille Google</a>` : ""}${b("s-synchro", "Actualiser maintenant")}</div><p class="rs-sous">Tout est aussi dans cette feuille, dans ton Google Drive : elle se lit de partout, et un changement fait là-bas arrive ici.</p>
      ${E.l ? groupe("", "Les appareils reliés", E.l.map(y => `<div class="rs-tarif"><span>${e_(y.nom)}<small>${y.ici ? "celui-ci" : y.porte ? "billetterie" : e_(A.jourCourt((y.t || "").slice(0, 10)) || "")}</small></span>${y.ici ? "" : `<button data-a="s-appareilOte" data-h="${e_(y.h)}">Enlever</button>`}</div>`).join("")) : ""}
      <div class="rs-gestes">${b("s-reprend", "Tout reprendre de la feuille")}${b("s-delie", "Ne plus relier cet ordinateur")}</div>${e.quota != null ? `<p class="rs-sous">Encore ${e.quota} mail${e.quota > 1 ? "s" : ""} aujourd'hui pour ce compte Google.</p>` : ""}`;
  }

  /* ---------- l'aperçu : la vraie fenêtre, sur la page ouverte ---------- */
  const calme = "dialog.rv.calme::before,dialog.rv.calme,dialog.rv.calme *{animation:none!important}";
  const adresseVit = () => new URL("resa-vit.js" + ((document.querySelector('script[src*="resa-site.js"]') || { src: "" }).src.match(/\?.*$/) || [""])[0], document.baseURI).href;
  function pageHtml() {
    const json = t => JSON.stringify(t).replace(/</g, "\\u003c"), vit = adresseVit();
    let base = document.baseURI, tete = "", corps = "", ca = "", ht = 'lang="fr"';
    if (typeof doc !== "undefined" && doc && doc.body) {
      base = doc.baseURI; const attr = (e, sans) => [...e.attributes].filter(y => !/^on/i.test(y.name)).map(y => `${y.name}="${e_(y.name === "class" ? y.value.replace(/\bmep-(edit|passe)\b/g, "") : y.value)}"`).join(" ");
      tete = [...doc.querySelectorAll('link[rel="stylesheet"],style')].filter(y => !y.closest("mep-resa")).map(y => y.tagName === "LINK" ? `<link rel="stylesheet" href="${e_(y.href)}">` : `<style>${y.textContent.replace(/<\/style/gi, "<\\/style")}</style>`).join(""); ht = attr(doc.documentElement); ca = attr(doc.body);
      const b = doc.body.cloneNode(true); b.querySelectorAll("script,iframe,video,audio,object,embed,noscript,dialog,mep-f,mep-o,mep-resa,footer").forEach(y => y.remove()); b.querySelectorAll("[contenteditable]").forEach(y => y.removeAttribute("contenteditable"));
      const m = b.querySelector("main") || b; [...m.children].filter(y => !/^(HEADER|NAV|STYLE)$/.test(y.tagName)).slice(3).forEach(y => y.remove()); corps = b.innerHTML;
    }
    return `<!doctype html><html ${ht}><head><meta charset="utf-8"><base href="${e_(base)}">${tete}<style>html,body{overflow:hidden!important}body>*:not(mep-resa){pointer-events:none}*{animation-duration:.01s!important;transition:none!important}</style></head><body ${ca}>${corps}<script id="mep-resa" type="application/json">${json({ u: "apercu", l: [] })}</script><script src="${e_(vit)}"></script></body></html>`;
  }
  /* ---------- « Naviguer » : sur la page ouverte, ce qui se réserve s'ouvre comme chez le visiteur, avec les réglages du moment ---------- */
  function suitLiens(d) {
    d.defaultView.addEventListener("click", ev => {
      const b = ev.target.closest && ev.target.closest('[data-resa],a[href^="#resa"]'), m = b && /^#?resa(?:-([\w-]+))?$/.exec(b.dataset.resa ? "resa-" + b.dataset.resa : b.getAttribute("href")); if (mode !== "nav" || !m || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault(); ev.stopPropagation(); if (b.getAttribute("aria-disabled") === "true") return;
      visiteur(d).then(M => { if (mode === "nav" && !M.ouvre(m[1] || "", b)) dit("Plus rien à réserver ici : les dates sont passées, ou ne se réservent pas sur le site"); }, () => dit("La fenêtre de réservation ne s'est pas chargée"));
    }, true);
  }
  function visiteur(d) {              // la fenêtre des visiteurs dans cette page : celle que le site y a mise, ou la nôtre
    const W = d.defaultView, g = G(), c = {}; ["lg", "al", "m"].forEach(k => { if (g[k]) c[k] = g[k]; });
    const met = () => { W.mepResa.met({ u: envoiSite(), mail: mailSite(), nom: reglagesSite().nom || "", tz: A.lis().tz || "Europe/Zurich", c, e: {}, l: L.donnees().map(x => Object.assign({}, x, x.img ? { img: voir(x.img) } : {})) }); return W.mepResa; };
    if (W.mepResa) return Promise.resolve(met());
    return visiteur.vole || (visiteur.vole = new Promise((ok, non) => {
      const o = d.createElement("script"), s = d.createElement("script"); o.id = "mep-resa"; o.type = "application/json"; o.textContent = "{}"; s.src = adresseVit(); s.onload = () => W.mepResa ? ok(met()) : non(); s.onerror = non; d.body.append(o, s);
    }).finally(() => { visiteur.vole = null; }));
  }
  function liens() {                  // où peut mener un lien : toutes les dates, ou un événement
    const l = L.donnees(), vus = new Map(); l.forEach(x => vus.set(x.ev, x.t)); return l.length ? [["#resa", "toutes les dates"]].concat([...vus].map(x => ["#resa-" + x[0], x[1]])) : [];
  }
  function donneesVue() {
    const g = G(), c = {}, l = L.donnees(), j = jourDe(), x = l.find(y => y.i === j) || (!j || !Resa.date(j) || Resa.date(j).perdue ? l[0] : null) || L.essai(Resa.date(j) && !Resa.date(j).perdue ? j : ((Resa.dates().find(y => !L.passee(y) && !y.perdue)) || {}).i);
    ["lg", "al", "m"].forEach(k => { if (g[k]) c[k] = g[k]; }); const pour = copie(x), demain = A.plus(A.auj(), 9); if (!pour.img && V.onglet === "allure" && typeof doc !== "undefined" && doc) { const i = [...doc.querySelectorAll("main img,img")].find(y => y.naturalWidth > 500); if (i) pour.img = i.currentSrc || i.src; }
    if (pour.img && typeof voir === "function" && !/^(https?:|data:|blob:)/.test(pour.img)) pour.img = voir(pour.img); if ((pour.d2 || pour.d) < A.auj()) pour.d = demain; delete pour.o; if (/^(complet|annule|reporte|bientot|attente)$/.test(pour.e || "") || V.phase !== "attente") delete pour.e;
    const autres = l.filter(y => y.i !== pour.i); return { d: { u: "apercu", mail: mailSite() || "nom@exemple.org", nom: reglagesSite().nom || "", tz: A.lis().tz || "", c, e: {}, l: [pour].concat(autres.length || V.phase !== "liste" ? autres : [1, 2].map(n => Object.assign({}, pour, { i: "b" + n, ev: "b" + n, d: A.plus(pour.d, n * 7) }))).sort((a, b) => A.trie(a, b)) }, id: pour.i };
  }
  function montre(arrive) {           // l'aperçu suit chaque réglage ; l'arrivée ne se rejoue que si on la demande
    if (V.onglet === "mails" && Z) return dessineMail();
    if (!F || !pret || montre.du) { montre.arrive = montre.arrive || arrive; if (F && pret) return; return; }
    montre.arrive = montre.arrive || arrive; montre.du = (F.ownerDocument.defaultView || window).requestAnimationFrame(() => { montre.du = 0; const a = montre.arrive; montre.arrive = false; dessine(a); });
  }
  function dessine(arrive, sans) {
    const W = F && F.contentWindow, M = W && W.mepResa; if (!M) return; const o = donneesVue(); if (sans) delete o.d.c.al;
    if (arrive) { const b = boite(); if (b) b.removeAttribute("open"); }
    M.pose(o.d, { date: o.id, phase: V.phase, v: { p: "Camille", n: "Martin", m: "camille@exemple.ch" } }); const b = boite(); if (!b) return; if (!b.__calme) { b.__calme = true; const s = F.contentDocument.createElement("style"); s.textContent = calme; b.parentNode.appendChild(s); } b.classList.toggle("calme", !arrive);
  }
  const dessineA = quoi => typeof mailsModeles === "function" && mailsModeles("resa").some(m => m.id === "resa-" + quoi);      // ce mail a été dessiné dans la fenêtre « Mails »
  /* les mails d'office, tels que le script les écrit : c'est son propre code qui tourne ici, sans rien envoyer */
  let facteur = null;
  function mailVue(quoi) {
    if (!facteur) facteur = new Function("__", `var NOM = __.nom(), SITES = [__.site()], Utilities = { formatDate: function () { return ""; }, parseDate: function () { return ""; } }, esc_ = function (t) { return __.esc(t); };${resaScript("apercu")}
resaPrend_ = function (k) { return __.prend(k); }; return function (quoi, r, x) { NOM = __.nom(); SITES = [__.site()]; var v = resaValeurs_(r, x, {}); return { v: v, m: resaSimple_(quoi, r, x, v) }; };`)({ nom: () => reglagesSite().nom || "Le nom du site", site: () => fabriqueSite().adresse || "https://exemple.org", esc: e_, prend: k => k === "reglages" ? Resa.regles() : null });
    const o = donneesVue(), x = Object.assign({}, o.d.l.find(y => y.i === o.id), { e: quoi === "annule" ? "annule" : "" }), t = (x.tf || [])[0], q = { id: "R-APERCU", c: "apercu", b: "", d: x.i, n: "Martin", p: "Camille", q: 2, pl: t ? [[t[0], 2, +t[1] || 0]] : [], o: (x.op || []).slice(0, 1), s: quoi === "attente" ? "attente" : quoi === "annulation" || quoi === "annule" ? "annule" : "ok", paye: 0, msg: "", src: "site" };
    const dessine = dessineA(quoi), f = facteur(quoi, q, x), m = dessine ? mailsRempli("resa-" + quoi, Object.assign({}, f.v, { avant: "demain", rang: "3" })) : f.m, g = Resa.regles(); if (dessine) m.html = m.html.replace(/^[\s\S]*?<body[^>]*>|<\/body>[\s\S]*$/gi, "");
    return `<!doctype html><meta charset="utf-8"><base target="_blank"><style>body{margin:0;background:#fff;color:#1d1a27}header{padding:14px 20px;border-bottom:1px solid #e4e0f0;font:13px/1.6 -apple-system,Arial,sans-serif;color:#6b6680}header b{display:block;color:#1d1a27;font-size:16px;font-weight:600}a{pointer-events:none}main{padding:${dessine ? 0 : "6px 20px 30px"}}</style><header><b>${e_(m.objet)}</b>De ${e_(g.exp || reglagesSite().nom || "Le nom du site")} à camille@exemple.ch${g.rep ? `<br>Réponses à ${e_(g.rep)}` : ""}</header><main>${m.html}</main>`;
  }
  function dessineMail() { const f = z$("iframe.ml"); if (!f) return; let h; try { h = mailVue(V.mail); } catch (e) { h = `<p style="font:14px sans-serif;padding:20px">L'aperçu du mail ne se fait pas : ${e_(e && e.message)}</p>`; } if (f.__h !== h) { f.__h = h; f.srcdoc = h; } }
  const boite = () => { const h = F && F.contentDocument && F.contentDocument.querySelector("mep-resa"); return h && h.shadowRoot && h.shadowRoot.querySelector("dialog"); };
  function prendOffice() {            // ce que la fenêtre prend d'elle-même à la page : de quoi remplir les cases qu'on n'a pas touchées
    dessine(false, true); const b = boite(); if (!b) return; const s = b.style, n = k => parseFloat(s.getPropertyValue("--rv-" + k)), c = k => hex(s.getPropertyValue("--rv-" + k).trim());
    OFFICE = { r: n("r"), rc: n("rc"), rb: n("rb"), tt: n("tt"), ih: n("ih"), fl: 0, vo: 62, bo: 0, w: COTE(al().forme) ? 460 : 540, v: "#000000" }; ["f", "t", "a", "at", "cf", "cb", "er"].forEach(k => { OFFICE[k] = c(k); }); OFFICE.tc = OFFICE.t; OFFICE.bc = OFFICE.a;
  }
  function charge() {
    pret = false; if (!F) return; F.onload = () => {
      const W = F.contentWindow; if (!W || !W.mepResa) return; pret = true; MOTS = W.mepResa.mots; prendOffice(); dessine(false); taille(); K.repeint();
      F.contentDocument.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); vise(ev.composedPath ? ev.composedPath()[0] : ev.target); }, true); F.contentDocument.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && /^[zs]$/i.test(ev.key)) { ev.preventDefault(); if (/s/i.test(ev.key)) enregistre(); else geste(ev.shiftKey ? "refait" : "annule"); } });
    }; F.srcdoc = pageHtml();
  }
  function taille() {                 // à l'échelle de la place qu'il y a
    const z = z$(".rs-ss"); if (!z || !F) return; const w = z.clientWidth - 24, h = z.clientHeight - 24, tel = V.ecran === "tel"; if (w < 40 || h < 40) return; const W = tel ? 390 : 1280, s = tel ? Math.min(1, w / W, h / 760) : Math.min(1, w / W), H = tel ? Math.min(844, Math.max(640, h / s)) : Math.max(600, h / s), e = tel ? s : Math.min(s, h / H);
    Object.assign(F.style, { width: W + "px", height: Math.round(H) + "px", transform: `scale(${e})`, left: 12 + Math.max(0, (w - W * e) / 2) + "px", top: 12 + Math.max(0, (h - H * e) / 2) + "px", borderRadius: (tel ? 30 : 10) / e * .7 + "px" }); const f = z$("iframe.ml"), lm = Math.min(w, tel ? 390 : 680); Object.assign(f.style, { width: lm + "px", height: h + "px", left: 12 + (w - lm) / 2 + "px", top: "12px", borderRadius: "10px" }); if (pret) montre();
  }
  /* un clic dans l'aperçu mène à son réglage : le mot dans « Mots », le morceau dans « Allure » */
  function vise(e) {
    if (!e || !e.closest) return; const c = e.closest(".rv-c"), t = (e.closest("h2,button,a,legend,small,span,p,b,em") || e).textContent.trim();
    if (V.onglet === "mots" && MOTS) { const k = motDe(t); if (k) { cherche = ""; peintReglages(); const i = z$(`[data-mo="${k}"] :is(input,textarea)`); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); i.select(); } return; } }
    if (V.onglet === "demande" && c) { const k = { tel: "tel", msg: "msg" }[c.dataset.c] || ((/^qs(\d+)$/.exec(c.dataset.c) || [])[1] != null ? `qs.${c.dataset.c.slice(2)}.l` : ""), i = k && z$(`[data-k="s.${k}"]`); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } return; }
    const g = e.closest(".rv-bt,.rv-n,.rv-g2") ? "bouton" : e.closest("h2") ? "titre" : e.closest(".rv-im") ? "image" : e.closest(".rv-c,.rv-j,.rv-info") ? "textes" : e.closest(".rv-b") ? "couleurs" : "voile"; if (V.onglet !== "allure") return; const z = z$(`[data-gr="${g}"]`); if (!z) return;
    z.scrollIntoView({ block: "start", behavior: "smooth" }); z.classList.remove("eclat"); void z.offsetWidth; z.classList.add("eclat");
  }
  function motDe(t) {                 // de quel mot vient ce texte, nombres et adresses compris
    const m = G().m || {}, l = Object.keys(MOTS.fr), ech = s => s.replace(/[.*+?^$()[\]\\|]/g, "\\$&").replace(/\{\w\}/g, ".{1,60}"); let bon = "", sur = 0;
    l.forEach(k => (m[k] || office(k)).split("|").forEach(p => { if (p && p.length > sur && new RegExp("^" + ech(p) + "$").test(t)) { bon = k; sur = p.length; } })); if (bon) return bon;
    l.forEach(k => (m[k] || office(k)).split("|").forEach(p => { if (p.length > 5 && p.length > sur && new RegExp(ech(p)).test(t)) { bon = k; sur = p.length; } })); return bon;
  }

  /* ---------- peindre ---------- */
  function monte(k, z, jour) {
    K = k; Z = z; jourDe = jour; pret = false; code = { n: "", dit: "", part: false };
    z.innerHTML = `<div class="rs-sg"><nav class="rs-sn" role="tablist"></nav><div class="rs-sc"></div></div><div class="rs-sv"><div class="rs-sb"></div><div class="rs-ss"><iframe title="Aperçu de la fenêtre des visiteurs" tabindex="-1"></iframe><iframe class="ml" title="Aperçu du mail" tabindex="-1" sandbox="" hidden></iframe></div></div>`; F = z.querySelector("iframe");
    const W = z.ownerDocument.defaultView; if (oeil) oeil.disconnect(); oeil = W.ResizeObserver ? new W.ResizeObserver(() => W.requestAnimationFrame(taille)) : null; if (oeil) oeil.observe(z.querySelector(".rs-ss"));
  }
  const peintOnglets = () => K.pose(z$(".rs-sn"), ONGLETS.map(y => `<button role="tab" data-a="s-onglet" data-v="${y[0]}"${y[0] === V.onglet ? ' class="on" aria-selected="true"' : ' aria-selected="false"'}>${y[1]}${y[0] === "google" && ResaRelie.relie() ? ' <i class="rs-vert" title="Relié"></i>' : ""}</button>`).join(""));
  function peintReglages() { const z = z$(".rs-sc"); if (!z) return; if (z.__o !== V.onglet) { z.__o = V.onglet; z.scrollTop = 0; } K.pose(z, { allure: allureHtml, demande: demandeTout, mots: motsHtml, mails: mailsHtml, google: googleHtml }[V.onglet]()); }
  function peint() {                  // appelé par la fenêtre, quand c'est cette rubrique qu'on voit
    if (!Z) return; peintOnglets(); const a = K.D().activeElement; if (!(a && a.type === "color" && Z.contains(a) && Date.now() - souleve < 1500)) peintReglages();      // la palette ouverte se refermerait
    const ml = V.onglet === "mails", vus = ml ? MAILS : PHASES, la = ml ? V.mail : V.phase; z$("iframe.ml").hidden = !ml; F.style.visibility = ml ? "hidden" : ""; if (ml) dessineMail();
    K.pose(z$(".rs-sb"), `<div class="segs rs-sp">${vus.map(y => `<button data-a="s-${ml ? "mail" : "phase"}" data-v="${y[0]}"${la === y[0] ? ' class="on"' : ""}>${y[1]}</button>`).join("")}</div><span class="rs-pousse"></span><div class="segs rs-se"><button data-a="s-ecran" data-v="ordi"${V.ecran === "ordi" ? ' class="on"' : ""} title="À l'ordinateur">Ordinateur</button><button data-a="s-ecran" data-v="tel"${V.ecran === "tel" ? ' class="on"' : ""} title="Au téléphone">Téléphone</button></div>`);
    if (F && !F.srcdoc) { charge(); ResaRelie.prete().then(() => { if (ResaRelie.etat().k !== "relie") ResaRelie.verifie(); }); } else if (pret) montre();
  }
  function quitte() { if (oeil) oeil.disconnect(); oeil = null; if (montre.du && F) { const W = F.ownerDocument.defaultView; if (W) W.cancelAnimationFrame(montre.du); montre.du = 0; } K = Z = F = null; pret = false; }

  /* ---------- les gestes ---------- */
  const polit = (k, quoi) => { const c = { nom: quoi, texte: k === "ft" ? "Titre du spectacle" : "Réserver 2 places", get actuelle() { return al()[k]; }, met: f => { metAl(k, f); const n = String(f).replace(/["']/g, ""); if (F && F.contentDocument && n) Polices.dans(F.contentDocument, n); if (Z) { const D = Z.ownerDocument; if (n) Polices.dans(D, n); K.repeint(); } } }; return c; };
  const qs = p => p === "s" ? copie(G().qs || []) : copie(ResaFenetre.courants("qs")), metQs = (p, l, cle) => p === "s" ? regle("Questions", r => { pose(r, "qs", l.length ? l : ""); }, cle) : ResaFenetre.surRegle("Questions", r => { r.qs = l.length ? l : ""; return "qs"; }, cle);
  const verifie = () => ResaRelie.verifie().then(() => { if (K) K.repeint(); });
  const GESTES = {
    onglet: b => { V.onglet = b.dataset.v; note(); if (V.onglet === "google" && ResaRelie.etat().k !== "relie") verifie(); else if (V.onglet === "google") ResaRelie.appareils(); }, phase: b => { V.phase = b.dataset.v; note(); montre(true); }, ecran: b => { V.ecran = b.dataset.v; note(); taille(); montre(); },
    rejoue: () => montre(true), plus: () => { plus = !plus; }, voir: () => { V.onglet = "demande"; V.phase = "form"; note(); ResaFenetre.vue("site"); }, google: () => { V.onglet = "google"; note(); ResaFenetre.vue("site"); verifie(); },
    al: b => { metAl(b.dataset.c, b.dataset.v); if (b.dataset.c === "an" || b.dataset.c === "forme") { if (b.dataset.c === "forme") OFFICE.w = COTE(b.dataset.v) ? 460 : 540; montre(true); } }, office: b => { metAl(b.dataset.c, ""); },
    allure: b => { const y = ALLURES[+b.dataset.i]; regle("Allure " + y[0], r => { const o = r.al || {}; r.al = +b.dataset.i ? Object.assign({}, y[1], o.fo && { fo: o.fo }, o.ft && { ft: o.ft }) : {}; }); K.parle(`Allure « ${y[0]} »`, [["Annuler", "annule"]]); montre(true); },
    lisible: b => { const k = b.dataset.c, sur = al()[b.dataset.v] || OFFICE[b.dataset.v]; metAl(k, ecart(sur, "#0e0c12") > ecart(sur, "#ffffff") ? "#0e0c12" : "#ffffff"); },
    police: b => fenetrePolices({ cible: polit(b.dataset.c, b.dataset.c === "ft" ? "le titre de la fenêtre de réservation" : "la fenêtre de réservation") }),
    qplus: b => { const p = b.dataset.p, l = qs(p); l.push({ l: "" }); metQs(p, l); K.repeint(); const c = K.r$(`[data-k="${p}.qs.${l.length - 1}.l"]`); if (c) c.focus(); }, qote: b => { const p = b.dataset.p, l = qs(p); l.splice(+b.dataset.i, 1); metQs(p, l); K.parle("Question enlevée", [["Annuler", "annule"]]); }, qfaite: b => { const y = TOUTES_FAITES[+b.dataset.i], l = qs("s"); l.push(Object.assign({ l: y[0] }, y[1] && { t: y[1] }, y[2].length && { o: y[2].slice() })); metQs("s", l); V.phase = "form"; },
    mot: b => regle("Mots", r => { r.m = Object.assign({}, r.m); delete r.m[b.dataset.c]; }), motsOte: () => { regle("Mots d'office", r => { delete r.m; }); K.parle("Les mots d'office sont revenus", [["Annuler", "annule"]]); },
    tu: () => { const o = tutoie(); regle(o ? "Vouvoyer" : "Tutoyer", r => { r.m = Object.assign({}, r.m); Object.keys(TU).forEach(k => { if (o) { if (r.m[k] === TU[k]) delete r.m[k]; } else if (TU[k] !== MOTS.fr[k]) r.m[k] = TU[k]; }); }); K.parle(o ? "On vouvoie les visiteurs" : "On tutoie les visiteurs", [["Annuler", "annule"]]); },
    mail: b => { V.mail = b.dataset.v; note(); K.repeint(); }, mailDessine: () => mailsOuvre({ id: "resa-" + V.mail }), mailSimple: () => { MailsModeles.retireSite("resa-" + V.mail); K.repeint(); K.parle("Le mail simple est repris"); }, installe: () => { ResaRelie.veut(); fenetreSite("contact", ResaRelie.etat().k === "rien" ? "neuf" : "maj"); }, verifie, synchro: () => Resa.synchro(), reprend: () => { Resa.synchro({ tout: true }); K.parle("Toute la liste se reprend de la feuille"); },
    code: async () => { code = { n: "", dit: "", part: false }; K.repeint(); const r = await ResaRelie.demandeCode(); code.part = !!r.ok; code.dit = r.ok ? "" : ERREURS[r.erreur] || "Le code n'est pas parti."; if (K) { K.repeint(); const i = z$('[data-k="s.code"]'); if (i) i.focus(); } },
    codeDonne: async () => { const n = code.n.replace(/\D/g, ""); if (code.va) return; if (n.length !== 6) { code.dit = "Le code a six chiffres."; return K.repeint(); } code.va = true; const r = await ResaRelie.donneCode(n); code.va = false; code.dit = r.ok ? "" : ERREURS[r.erreur] || "Le script a refusé."; if (r.erreur === "perime") code.part = false; if (r.ok) code = { n: "", dit: "", part: false }; if (K) { K.repeint(); if (r.ok) K.parle("Cet ordinateur est relié"); } },
    appareilOte: b => { ResaRelie.appareils(b.dataset.h).then(ok => { if (K) K.parle(ok ? "Cet appareil n'est plus relié" : "Le script ne répond pas"); }); }, delie: () => { ResaRelie.delie(); K.parle("Cet ordinateur n'est plus relié. Ses réservations restent ici."); },
  };
  function geste(a, b, ev) { if (a === "annule" || a === "refait") { ResaFenetre.geste(a); return true; } const g = /^s-/.test(a) && GESTES[a.slice(2)]; if (!g) return false; g(b, ev); K.repeint(); return true; }

  /* ---------- écrire ---------- */
  const entier = (v, min, max) => { const n = Math.round(parseFloat(String(v).replace(",", "."))); return isFinite(n) ? Math.max(min, Math.min(max, n)) : ""; };
  const COMMUNS = /^(att|tel|msg|max|f|inf|pay)$/, OFFICES = { att: "oui", tel: "fac", msg: "non", f: 60 };
  function lisQuestion(q, c, v) { if (c === "l") q.l = v; else if (c === "t") { pose(q, "t", v); if (v === "choix" && !(q.o || []).length) q.o = []; } else if (c === "ob") pose(q, "ob", v ? 1 : ""); else if (c === "o") q.o = v.split("\n").map(y => y.replace(/^\s+/, "")).filter((y, i, l) => y || i === l.length - 1); return q; }
  let serie = 0, tenue = null;        // ce qu'on tape ou qu'on glisse d'une traite fait une seule étape d'annulation ; la case quittée ou le curseur lâché, la suivante commence
  function ecrit(k, v, fini, e) {     // une case « s. » : tout de suite dans l'aperçu, et dans l'agenda
    if (!fini) { if (e !== tenue) { serie++; tenue = e; } } else if (e === tenue) tenue = null;
    const [, c, i, j] = k.split("."), cle = k + ":" + serie, suite = () => { if (fini) K.repeint(); else { montre(); K.peintPied(); } };
    if (c === "cherche") { cherche = v; return peintReglages(); } if (c === "code") { code.n = v; if (!fini && v.replace(/\D/g, "").length === 6) GESTES.codeDonne(); return; }
    if (c === "al") {
      const n = i.replace("#", ""), a = e && e.type; if (a === "color") { souleve = Date.now(); metAl(n, v, cle); } else if (n === "om") metAl("om", v ? "" : 0); else if (typeof v === "boolean") metAl(n, v ? 1 : ""); else { const x = v === "" ? "" : entier(v, +e.min, a === "number" ? 2000 : +e.max); if (a === "number" && !fini && (v === "" || +v < +e.min)) return; metAl(n, n === "bo" && !x ? "" : x, cle); const z = z$(`[data-k="s.al.${n}${/#$/.test(i) ? "" : "#"}"]`); if (z && !fini) z.value = x; }
      if (e) { const o = (e.closest(".rs-rg") || e).querySelector && e.closest(".rs-rg").querySelector(".rs-off"); if (o) o.hidden = false; } return suite();
    }
    if (c === "lg") { regle("Langue", r => pose(r, "lg", v)); return suite(); }
    if (c === "m") { regle("Mots", r => { const d = office(i).split("|"), t = (r.m && r.m[i] ? r.m[i] : office(i)).split("|"); t[+j] = v.replace(/\|/g, "") || d[+j]; r.m = Object.assign({}, r.m); if (t.join("|") === d.join("|")) delete r.m[i]; else r.m[i] = t.join("|"); }, cle); return suite(); }
    if (c === "qs") { const l = qs("s"); if (!l[+i]) return; lisQuestion(l[+i], j, v); metQs("s", l, cle); return suite(); }
    if (c === "g") { reglesMails(k.split(".").slice(2), v, cle); return suite(); }
    if (COMMUNS.test(c)) { if (c === "max" && !fini) return; const x = c === "max" ? entier(v, 1, 500) : c === "f" && v !== "" ? +v : v; regle({ inf: "À savoir", pay: "Lien pour régler" }[c] || "Ce qu'on demande", r => pose(r, c, x === OFFICES[c] ? "" : x), cle); return suite(); }
  }
  function reglesMails(p, v, cle) {
    mails("Réglages des mails", g => {
      if (p[0] === "exp" || p[0] === "rep") g[p[0]] = v.trim(); else if (p[0] === "attente") g.mots = Object.assign({}, g.mots, { attente: v }); else if (p[0] === "avis") g.avis = Object.assign({ a: "" }, g.avis, { [p[1]]: p[1] === "a" ? v.trim() : v ? 1 : 0 }, p[1] !== "a" && v && !(g.avis || {}).a && { a: mailSite() || "" });
      else { g.auto = Object.assign({}, g.auto); if (p[1]) g.auto[p[0]] = Object.assign({ j: 1, h: 10 }, g.auto[p[0]], { [p[1]]: +v }); else if (v) g.auto[p[0]] = { j: 1, h: 10 }; else delete g.auto[p[0]]; }
    }, cle);
  }
  function ecritDate(k, v, fini, surRegle) {      // une case « r. » de la fiche de droite ; rend false si elle n'est pas d'ici
    const [, c, i, j] = k.split("."), cle = k + jourDe();
    if (c === "m") { surRegle("Le bouton « Réserver »", (r, x, e) => { const ev = e.resa || {}, seule = r !== e.resa; if (seule && !r.m) Object.keys(ev).forEach(y => { if (r[y] == null) r[y] = copie(ev[y]); }); if (r.m !== v) delete r.u; r.m = v || (seule ? "non" : ""); if (seule && ev.m === r.m) { ["m", "u"].forEach(y => delete r[y]); Object.keys(r).forEach(y => { if (JSON.stringify(r[y]) === JSON.stringify(ev[y])) delete r[y]; }); } return "m"; }); return true; }
    if (c === "u") { surRegle("Le bouton « Réserver »", r => { r.u = v.trim(); return "u"; }, cle); return true; }
    if (c === "o") { if (fini) surRegle("L'ouverture des réservations", r => { r.o = v.replace("T", " ").slice(0, 16); return "o"; }, cle); return true; }
    if (c === "qs") { const l = qs("r"); if (!l[+i]) return true; lisQuestion(l[+i], j, v); metQs("r", l, cle); return true; }
    if (!COMMUNS.test(c)) return false; if (c === "max" && !fini) return true; const x = c === "max" ? entier(v, 1, 500) : c === "f" && v !== "" ? +v : v; surRegle("Ce qu'on demande", r => { r[c] = x; return c; }, cle); return true;
  }
  ResaRelie.ecoute(() => { if (K) K.repeint(); });
  window.addEventListener("mails-change", () => { if (K && V.onglet === "mails") K.repeint(); });
  return { monte, peint, quitte, geste, ecrit, ecritDate, deDate, montre, donneesVue, suitLiens, liens, ALLURES, V, regle, refait: () => { if (F) charge(); } };
})();

/* ce que les autres fenêtres demandent */
function resaReglagesSite(x, r) { return ResaSite.deDate(x, r); }
function choixLienResa(k, v) {        // dans un groupe « Lien », à côté des fenêtres surgissantes (choixLienFen, fenetres.js) : le clic ouvre la fenêtre où l'on réserve
  const l = ResaSite.liens(); if (/^#resa/.test(v) && !l.some(x => x[0] === v)) l.push([v, "un événement qui ne se réserve plus"]); if (!l.length) return "";
  return rang("Réserver", `<select data-fen-lien="${k}">${[["", "Aucune"]].concat(l.map(x => [x[0], x[1][0].toUpperCase() + x[1].slice(1)])).map(x => `<option value="${esc(x[0])}"${x[0] === v ? " selected" : ""}>${esc(x[1])}</option>`).join("")}</select>`, "Le clic ouvre la fenêtre de réservation, sur les dates d'un événement ou sur toutes");
}
function resaModes(M) { return [M[0], ["site", "Sur ce site"]].concat(M.slice(1)); }
function resaReglages(e, x) {         // dans la fiche de l'agenda, quand l'événement se réserve sur le site
  const t = Agd.auj(), d = x || e.dates.find(y => Agd.finDe(y) >= t) || e.dates[0];
  return `<p class="agd-sous">La fenêtre de réservation s'ouvre sur la page, et les réservations arrivent dans « Réservations ».</p>${d ? `<button data-a="resas" data-id="${d.id}">Jauge, tarifs, questions…</button>` : ""}`;
}
function resaLienHtml(e) {            // le bas de la fenêtre : où sont les réservations, et si tout est à jour
  const k = ResaRelie.etat().k; if (!e.relie) return `<span class="rs-doux" title="Les noms et les adresses ne vont jamais sur le site ni dans son dépôt">Gardées dans cet ordinateur</span>${k === "rien" ? "" : ` <button class="lien" data-a="s-google">${k === "cle" ? "Relier cet ordinateur" : "Le script Google"}</button>`}`;
  const t = e.envol ? "Actualisation…" : e.souci === "hors" ? `Hors connexion${e.attend ? `, ${e.attend} à envoyer` : ""}` : e.souci ? "Google ne répond pas, nouvel essai bientôt" : e.mails ? `${e.mails} mail${e.mails > 1 ? "s" : ""} en partance` : e.attend ? "À envoyer…" : "À jour";
  return `<button class="rs-sync${e.souci ? " mal" : e.envol || e.attend ? " va" : ""}" data-a="s-google" title="Le script Google du site">${t}</button>`;
}
function resaMenu() {
  const e = Resa.etat(); return [{ t: "Ce que voient les visiteurs…", s: "allure, mots, questions, mails", a: "vueSite" }].concat(e.relie ? [{ t: "Actualiser maintenant", f: () => Resa.synchro() }].concat(e.feuille ? [{ t: "Ouvrir la feuille Google", f: () => { const a = document.createElement("a"); a.href = e.feuille; a.target = "_blank"; a.rel = "noopener"; a.click(); } }] : []) : []);
}
