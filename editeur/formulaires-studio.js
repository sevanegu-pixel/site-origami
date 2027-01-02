/* Origami Atelier : la fenêtre « Créateur de formulaires » (FormStudio.ouvre). À gauche les champs, au milieu le formulaire pour de vrai, à droite
   ses réglages (formulaires-reglages.js) : Champ, Allure, Comportement. Un champ s'y choisit d'un clic, s'écrit d'un double-clic, se glisse
   ailleurs (au bord d'un autre : côte à côte), s'élargit par son bord droit ; « Essayer » le remplit et l'envoie pour de faux.
   L'aperçu est une page à part (un cadre) qui reprend les feuilles de style de la page ouverte, la place et le fond du formulaire, et le
   dessine exactement comme le fera le site : même html (formulaires.js), même css (compile, moteur.js), même moteur (formulaires-vit.js).
   Un formulaire d'avant ne change pas tant qu'on ne touche à rien : on le montre tel qu'il entrera dans le créateur (Formu.prepare), et il n'y
   entre qu'au premier réglage. Chaque geste fait un pas dans « Annuler ». */
"use strict";
const FormStudio = (() => {
  const { SORTES, MUETS, CHOIX, lignes, nuM } = Formu, RG = FormuReglages, GARDE = "mep-form-studio", COPIE = "mep-form-allure", MIENS = "mep-form-styles";
  const LOOK = ["gap", "lt", "lc", "ob", "cf", "cc", "cb", "ce", "cr", "cp", "cx", "bf", "bc", "br", "bp", "bt", "bal"];      // l'allure, avec data.s
  const lu = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, garde = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const gouts = Object.assign({ fond: "page", zoom: "", etat: "x", ouverts: ["a-ch", "b-ou", "b-ap"] }, lu(GARDE, {})); if (!Array.isArray(gouts.ouverts)) gouts.ouverts = [];
  const noteGouts = () => garde(GARDE, gouts), VUES = { d: 1280, t: 820, m: 390 }, FAUX = "fxe", S_ = `mep-a[data-id="${FAUX}"]`;
  const VOIR = [["", "Au repos"], ["h", "Souris dessus"], ["x", "En cours"], ["p", "Rempli"], ["e", "À corriger"], ["v", "Juste"], ["coche", "Réponses cochées"], ["cal", "Calendrier ouvert"], ["envoye", "Après l'envoi"], ["rate", "Envoi raté"], ["clos", "Fermé"]];
  const D_ = { ecran_d: "M3 5h18v12H3zM9 21h6M12 17v4", ecran_t: "M6 3h12v18H6zM11 18h2", ecran_m: "M8 3h8v18H8zM11.5 18h1", haut: "M12 19V5M6 11l6-6 6 6", bas: "M12 5v14M6 13l6 6 6-6", copie: "M9 9h11v11H9zM5 15H4V4h11v1", ote: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5", oblig: "M12 5v14M5.9 8.5l12.2 7M18.1 8.5l-12.2 7", si: "M6 4v6c0 4 12 4 12 10M6 10v10M18 4v2M15 17l3 3 3-3", bouton: "M4 8h16v8H4zM8 12h8", fin: "M4 12.5l5 5 11-11" };
  const dessin_ = k => RG.svg(24, D_[k]);
  let ici = null;

  /* ouvre(o) : { id } le formulaire (sinon celui qui est choisi, ou le seul de la page), { champ } celui à régler, { onglet }, { neuf : true } : en faire un nouveau, d'après un modèle */
  async function ouvre(o) {
    o = o || {}; if (!doc) return null;
    if (jadis) { dit("Vous regardez une version d'avant : « Revenir à maintenant » d'abord"); return null; }
    finTexte(); const R = await window.ATELIER_FENETRE("formstudio", "Créateur de formulaires", 1240, 800); if (!R) return null;
    if (!ici || ici.R !== R) ici = fenetre(R);
    if (o.sous && o.id) o = Object.assign({ champ: sous(o.sous) }, o); ici.vise(o); return ici;
  }
  function sous(e) {                   // le champ de la page qu'on vient de double-cliquer
    const c = e.closest && e.closest(".mepw-ch"), f = e.closest && e.closest(".mepw-form"); if (!c) return e.closest && e.closest(".mepw-form-pied,.mepw-bt") ? "@bouton" : "";
    return c.dataset.c || "c" + ([...f.querySelectorAll(".mepw-ch")].indexOf(c) + 1);
  }
  const lesFormulaires = () => (P && P.aj || []).filter(a => a.type === "formulaire");
  const nomForm = a => { const it = P.el[cleAjout(a)] || {}; return (a.data && a.data.nom) || it.alias || "Formulaire"; };

  function fenetre(R) {
    const Dd = R.ownerDocument, Fn = Dd.defaultView || window; let fini = false;
    const un = f => FormuAllure.forme(() => `.fs-f[data-f="${f}"]:not(.petit)`, f, { seul: 1, e: 1.5, g: 4, a: f === "bancal" ? 4 : f === "main" || f === "croquis" ? 2.4 : null }) + FormuAllure.forme(() => `.fs-f.petit[data-f="${f}"]`, f, { seul: 1, e: 1.5, g: 3, petit: 1 });
    R.innerHTML = `<div class="sy fs" tabindex="-1"><style>${Object.keys(FormuAllure.FORMES).filter(Boolean).concat("rond").map(un).join("").replace(/\.fs-f/g, ".fs-grille .fs-f")}.fs-grille .fs-f[data-f="losange"]{border-radius:0;transform:rotate(45deg) scale(.78)}</style>
      <header class="fs-haut"></header><nav class="fs-gauche" aria-label="Les champs"><div class="sy-segs" data-gauche><button type="button" data-v="liste">Champs</button><button type="button" data-v="reserve">＋ Ajouter</button></div><ul class="fs-liste" role="listbox" aria-label="Les champs du formulaire" tabindex="0"></ul><div class="fs-reserve" hidden></div></nav>
      <div class="fs-scene" tabindex="0" aria-label="L'aperçu"><div class="fs-toile"><iframe title="Aperçu du formulaire" tabindex="-1"></iframe><div class="fs-calque"></div></div></div>
      <aside class="fs-fiche"><div class="fs-ong" role="tablist">${[["champ", "Champ"], ["allure", "Allure"], ["comp", "Comportement"]].map(x => `<button type="button" role="tab" data-v="${x[0]}">${x[1]}</button>`).join("")}</div><div class="fs-corps"></div></aside>
      <footer class="sy-pied fs-pied"><span class="mot" role="status"></span><label>Fond <select data-gout="fond"><option value="page">de la page</option><option value="clair">clair</option><option value="sombre">sombre</option></select></label><label>Taille <select data-gout="zoom"><option value="">ajustée</option><option value="0.75">75 %</option><option value="1">100 %</option><option value="1.5">150 %</option></select></label></footer><datalist id="fs-pages"></datalist></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), haut = q(".fs-haut"), L = q(".fs-liste"), reserve = q(".fs-reserve"), scene = q(".fs-scene"), toile = q(".fs-toile"), I = q("iframe"), calque = q(".fs-calque"), ongs = q(".fs-ong"), F = q(".fs-corps"), motP = q(".fs-pied .mot");
    let idF = "", ch = "", onglet = "champ", ecran = "d", voirE = "", gauche = "liste", essai = false, rate = false, ficheDe = "";
    let pd = null, pw = null, docVu = null, feuilles = "", ech = 1, memo = { pas: 0 }, oeil = null, htmlVu = "", form = null, ecrit = null, geste = null, appuye = false, passe = false, aPeindre = false, sig = "", sale = false, minuteur = 0, tour = 0, survole = "", copieD = null, ouverts = new Set(gouts.ouverts), plusApres = "", scriptVu = "", vieuxScript = false;

    /* ---------- le formulaire ---------- */
    const lui = () => (P && P.aj || []).find(a => a.id === idF && a.type === "formulaire") || null;
    function D() { const a = lui(); if (!a) return null; if (a.data.fx) return a.data; const j = JSON.stringify(a.data); if (!copieD || copieD.j !== j) copieD = { j, d: Formu.prepare(JSON.parse(j)) }; return copieD.d; }      // un formulaire d'avant : ce qu'il sera dans le créateur, sans y toucher
    const mut = () => Formu.prepare(lui().data), champs = () => (D() || {}).champs || [], leChamp = id => champs().find(c => c && c.id === id) || null;
    const tient = (p, d, neuf) => { const k = p.split("."), t = k.shift(); if (neuf && (t === "s" || t === "b") && !d[t]) d[t] = {}; return [t === "c" ? (d.champs || []).find(c => c.id === (ficheDe || ch)) : t === "d" ? d : d[t], k]; };
    function lis(p) { const d = D(); if (!d) return undefined; let [o, k] = tient(p, d); for (const x of k) { if (o == null) return undefined; o = o[x]; } return o; }
    function ecris(p, v, tel) {        // rien, ou "" : le réglage s'efface, et ce qui ne contenait que lui avec (tel : "" est une vraie valeur)
      const d = mut(), rien = v == null || (v === "" && !tel); let [o, k] = tient(p, d, !rien); if (!o) return; const pas = [], z = k.pop();
      for (const x of k) { if (!o[x] || typeof o[x] !== "object") { if (rien) return; o[x] = {}; } pas.push([o, x]); o = o[x]; }
      if (rien) { delete o[z]; while (pas.length) { const [a, x] = pas.pop(); if (Object.keys(a[x]).length) break; delete a[x]; } } else o[z] = v;
      if (p === "d.nom") { const it = P.el[cleAjout(lui())]; if (it) { if (v) it.alias = String(v).slice(0, 60); else delete it.alias; } }      // son nom se lit aussi dans les calques
    }
    const signe = () => { const a = lui(), it = a && P.el[cleAjout(a)]; return [idF, a ? JSON.stringify(a.data) : "", it ? JSON.stringify([it.c, it.d && it.d.w, it.t && it.t.w, it.m && it.m.w]) : "", mode, !!jadis, appareil, couleursTheme().map(c => c.v).join(), pile.length + pileJ.length, avenir.length + avenirJ.length].join("|"); };
    const laPage = () => { clearTimeout(minuteur); if (sale) { sale = false; rendu(); } };
    const bouge = () => { sale = true; if (!tour) tour = Fn.requestAnimationFrame(() => { tour = 0; if (!fini) { apercu(); peintListe(); } }); clearTimeout(minuteur); minuteur = setTimeout(laPage, 200); };      // pendant le geste : l'aperçu suit tout de suite, la page un peu après
    const deborde = () => {            // il a grandi : une section du site coupe ce qui dépasse d'elle, et son bouton avec. Il passe alors par-dessus (« Peut dépasser de sa section »)
      const a = lui(), s = a && cleAjout(a), it = s && P.el[s]; if (!it || a.libre || boiteDe(s) || fenDe(a.dans)) return false;
      const e = trouve(s), h = trouve(a.dans); if (!e || !h || h === doc.body || h.tagName === "MEP-S" || !e.offsetHeight || e.getBoundingClientRect().bottom <= h.getBoundingClientRect().bottom + 1) return false;
      a.libre = true; chaqueGeo(it, g => { g.ancre = g.ancre || a.dans; }); return true;
    };
    function commit(fiche) { if (!lui()) return; sale = true; laPage(); if (deborde()) rendu(); valide(); sig = signe(); peint(); apercu(); peintListe(); peintHaut(); if (fiche !== false) peintFiche(); laMain(); }
    const change = fn => { const d = mut(); fn(d); commit(); };
    const parle = (t, dur) => { motP.textContent = motP.title = t; motP.classList.add("vif"); clearTimeout(parle.t); parle.t = setTimeout(() => { if (!fini) aide(); }, dur || 5000); };
    const aide = () => { motP.classList.remove("vif"); motP.textContent = motP.title = !lui() ? "" : essai ? "Remplir, envoyer : rien ne part pour de vrai." : ch && ch[0] !== "@" ? "Double-clic sur un texte : l'écrire ici. Glisser : déplacer, côte à côte si on le lâche au bord d'un autre. ⌘D dupliquer, ⌫ supprimer, ⌥↑ ⌥↓ déplacer." : "Cliquer un champ pour le régler, double-cliquer un texte pour l'écrire."; };

    /* ---------- les champs ---------- */
    const large = (c, e) => { e = e || ecran; return e === "m" ? +c.wm || 12 : e === "t" ? +c.wt || +c.w || 12 : +c.w || 12; };
    function poseLarge(c, v) { v = Math.round(v * 100) / 100; if (ecran === "m") { if (v === 12) delete c.wm; else c.wm = v; } else if (ecran === "t") { if (v === (+c.w || 12)) delete c.wt; else c.wt = v; } else if (v === 12) delete c.w; else c.w = v; }
    function rangees(l) { const r = []; let w = 0, qui = null; l.forEach(c => { if (!c || c.type === "cache") return; if (c.type === "etape") { r.push([c]); qui = null; return; } const n = large(c); if (!qui || w + n > 12.05) { qui = []; w = 0; r.push(qui); } qui.push(c); w += n; }); return r; }
    const rangeeDe = (l, c) => rangees(l).find(r => r.includes(c)) || [c], partage = r => r.forEach(c => poseLarge(c, 12 / r.length)), pleine = r => r.reduce((s, c) => s + large(c), 0) > 11.9;
    const pasDe = id => { const l = champs(); let n = 0, vu = false; for (let i = 0; i < l.length; i++) { if (l[i].type === "etape") { if (vu) n++; vu = true; } else vu = true; if (l[i].id === id) return n; } return 0; };      // à quelle étape il est
    const nbPas = () => { const l = champs(); let n = 0, vu = false; l.forEach(c => { if (c.type === "etape") { n++; vu = true; } else if (!vu) { n = 1; vu = true; } }); return n; };
    const enPas = () => nbPas() > 1 || (nbPas() === 1 && !!((D().b || {}).et || {}).recap);
    const NOMS = { texte: ["Nom", "Prénom", "Organisation", "Ville", "Question"], zone: ["Message", "Remarques", "Votre réponse"], nombre: ["Nombre", "Âge", "Quantité"], titre: ["Vos coordonnées", "Votre demande", "Pour finir"], etape: ["Étape suivante", "Pour finir"] };
    function champNeuf(type, d) { const c = Object.assign({ id: Formu.idNeuf(d.champs), type }, copie(SORTES[type][2])), pris = new Set(d.champs.map(x => x.l)), l = NOMS[type]; if (c.l && pris.has(c.l)) { const libre = l && l.find(x => !pris.has(x)); if (libre) c.l = libre; else { let n = 2; while (pris.has(c.l + " " + n)) n++; c.l += " " + n; } } return c; }
    function insere(d, c, ou) {        // ou : { id, sens : avant | apres | gauche | droite } ; rien : après le champ choisi, sinon à la fin
      const l = d.champs, v = ou && ou.id ? l.find(x => x.id === ou.id) : null, tous = [].concat(c);
      if (!v) { l.push(...tous); return; }
      if (/^(gauche|droite)$/.test(ou.sens) && v.type !== "etape" && tous.length === 1) { const r = rangeeDe(l, v); l.splice(l.indexOf(v) + (ou.sens === "droite" ? 1 : 0), 0, tous[0]); partage(r.concat(tous)); return; }
      const r = rangeeDe(l, v); l.splice(ou.sens === "avant" ? l.indexOf(r[0]) : l.indexOf(r[r.length - 1]) + 1, 0, ...tous);
    }
    function ajouteChamp(type, ou) {
      if (!lui()) return; const d = mut(), premiere = type === "etape" && !d.champs.some(c => c.type === "etape"), c = champNeuf(type, d);
      if (!ou) { const v = d.champs.find(x => x.id === (plusApres || ch)); if (v) ou = { id: v.id, sens: "apres" }; }
      insere(d, c, ou);
      if (premiere && d.champs[0] !== c) { const t = { id: Formu.idNeuf(d.champs), type: "etape", l: "Pour commencer" }; d.champs.unshift(t); }      // la première coupure : ce qui est avant devient une étape aussi, avec son titre
      plusApres = ""; commit(false); choisit(c.id, { garde: true }); parle(`Ajouté : ${SORTES[type][0].toLowerCase()}.`, 3000);
    }
    function ajouteBloc(k, ou) { const B = FormuModeles.BLOCS.find(x => x.id === k); if (!B || !lui()) return; const d = mut(), ids = {}, l = copie(B.champs).map(c => { const vieux = c.id, n = Object.assign(c, { id: Formu.idNeuf(d.champs.concat(Object.values(ids).map(id => ({ id })))) }); if (vieux) ids[vieux] = n.id; else ids["_" + n.id] = n.id; return n; }); accorde(l, ids); if (!ou) { const v = d.champs.find(x => x.id === (plusApres || ch)); if (v) ou = { id: v.id, sens: "apres" }; } insere(d, l, ou); plusApres = ""; commit(false); choisit(l[0].id, { garde: true }); parle(`Ajouté : ${B.nom.toLowerCase()}.`, 3000); }
    function accorde(l, ids) { l.forEach(c => { if (c.si && c.si.r) c.si.r.forEach(r => { r[0] = ids[r[0]] || r[0]; }); (c.tr || []).forEach(t => { if (t.c) t.c = ids[t.c] || t.c; if (t.x) t.x = ids[t.x] || t.x; }); }); }      // des champs recopiés : leurs conditions et leurs totaux visent les copies
    function retire(id) {
      const d = mut(), l = d.champs, i = l.findIndex(c => c.id === id); if (i < 0) return; const r = rangeeDe(l, l[i]), plein = r.length > 1 && pleine(r), v = l[i + 1] || l[i - 1];
      l.splice(i, 1); if (plein) partage(r.filter(c => c.id !== id));
      l.forEach(c => { if (c.si && c.si.r) { c.si.r = c.si.r.filter(x => x[0] !== id); if (!c.si.r.length) delete c.si; } if (c.tr) { c.tr = c.tr.filter(x => x.c !== id); c.tr.forEach(x => { if (x.x === id) delete x.x; }); if (!c.tr.length) delete c.tr; } }); if (d.b.rte && d.b.rte.c === id) delete d.b.rte;
      commit(false); choisit(v ? v.id : ""); parle("Retiré. ⌘Z le remet.");
    }
    function double(id) { const d = mut(), l = d.champs, i = l.findIndex(c => c.id === id); if (i < 0) return; const n = copie(l[i]), r = rangeeDe(l, l[i]); n.id = Formu.idNeuf(l); l.splice(l.indexOf(r[r.length - 1]) + 1, 0, n); commit(false); choisit(n.id); }
    function deplace(id, ou) {         // un champ vers une autre place ; il rend sa part à ceux dont il partageait la rangée
      const d = mut(), l = d.champs, c = l.find(x => x.id === id), v = l.find(x => x.id === ou.id); if (!c || !v || c === v) return;
      const r = rangeeDe(l, c), plein = r.length > 1 && pleine(r), meme = r.includes(v); l.splice(l.indexOf(c), 1); const reste = r.filter(x => x !== c);
      if (/^(gauche|droite)$/.test(ou.sens) && c.type !== "etape" && v.type !== "etape") { if (!meme && plein) partage(reste); insere(d, c, ou); }
      else if (/^(gauche|droite)$/.test(ou.sens)) { if (plein) partage(reste); insere(d, c, { id: v.id, sens: ou.sens === "gauche" ? "avant" : "apres" }); }
      else { if (plein) partage(reste); if (r.length > 1 && !ou.liste) poseLarge(c, 12); if (ou.liste) { const k = l.indexOf(v) + (ou.sens === "apres" ? 1 : 0), a = l[k - 1], b = l[k], ra = a && b && rangeeDe(l, a); l.splice(k, 0, c); if (ra && ra.includes(b)) partage(ra.concat(c)); else if (r.length > 1) poseLarge(c, 12); } else insere(d, c, ou); }
      commit(false); choisit(id, { doux: !!ou.souris });
    }
    function pousse(id, sens) { const l = champs(), i = l.findIndex(c => c.id === id), v = l[i + sens]; if (!v) return; const r = rangeeDe(l, l[i]); if (r.includes(v)) deplace(id, { id: v.id, sens: sens < 0 ? "gauche" : "droite" }); else deplace(id, { id: v.id, sens: sens < 0 ? "avant" : "apres" }); }
    /* les réponses proposées d'un champ : une ligne chacune ; leur prix, leur image et leur aide sont rangés sous leur texte (ox), et d'autres champs les citent */
    const reponses = c => lignes((c || {}).opts);
    function poseReponses(c, l) { c.opts = l.join("\n"); const s = new Set(l); if (c.ox) { Object.keys(c.ox).forEach(k => { if (!s.has(k) || !Object.keys(c.ox[k]).length) delete c.ox[k]; }); if (!Object.keys(c.ox).length) delete c.ox; } if (c.val != null) { const v = lignes(c.val).filter(x => s.has(x)); if (v.length) c.val = v.join("\n"); else delete c.val; } }
    function renomme(d, c, i, t) {
      const l = reponses(c), vieux = l[i]; t = String(t).replace(/\s*\n\s*/g, " ").trim(); if (vieux == null || t === vieux) return; if (!t) { l.splice(i, 1); poseReponses(c, l); return; }
      if (c.ox && c.ox[vieux] && !l.some((x, j) => j !== i && x === vieux)) { c.ox[t] = c.ox[vieux]; delete c.ox[vieux]; } if (c.val) c.val = lignes(c.val).map(x => x === vieux ? t : x).join("\n"); l[i] = t; poseReponses(c, l);
      d.champs.forEach(x => ((x.si || {}).r || []).forEach(r => { if (r[0] === c.id && r[2] === nuM(vieux)) r[2] = nuM(t); })); ((d.b.rte || {}).r || []).forEach(r => { if (d.b.rte.c === c.id && r.v === vieux) r.v = t; });
    }
    function sorte(type) {             // le même champ, d'une autre sorte : il garde tout ce qui a encore un sens
      change(d => { const c = d.champs.find(x => x.id === ficheDe); if (!c || !SORTES[type]) return; const n = SORTES[type][2]; if (CHOIX.test(type) && !reponses(c).length) c.opts = n.opts; if (CHOIX.test(c.type) && !CHOIX.test(type)) { delete c.val; delete c.st; delete c.dispo; } if (/^(echelle|curseur|compteur)$/.test(type)) ["min", "max", "val"].forEach(k => { if (c[k] == null && n[k] != null) c[k] = n[k]; }); if (type === "robot" && !c.rep) { c.rep = n.rep; c.l = n.l; } if (type === "cache" && !c.de) c.de = n.de; c.type = type; if (type === "etape" || MUETS.test(type)) delete c.req; if (!c.l && n.l) c.l = n.l; });
    }

    /* ---------- l'aperçu ---------- */
    const EDITION = /html\.mep-edit/, sources = () => [...doc.querySelectorAll('link[rel~="stylesheet"],style')].filter(e => !/^mep-(css|ouvre|survol|apercu-css|teinte-montre)$/.test(e.id) && !(e.tagName === "STYLE" && EDITION.test(e.textContent)) && !e.closest("mep-a,mep-x,mep-f,svg"));
    const signeFeuilles = l => l.map(e => e.tagName === "LINK" ? e.href : e.textContent.length + e.textContent.slice(0, 60)).join("|");
    function cadre() {                 // la page de l'aperçu : les feuilles de style de la vraie, et rien d'autre
      pd = I.contentDocument; pw = I.contentWindow; pd.open(); pd.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><base href="${esc(doc.baseURI)}"></head><body><div id="fs-hote"><mep-a data-id="${FAUX}" data-type="formulaire"></mep-a></div></body></html>`); pd.close();
      docVu = doc; htmlVu = ""; form = null; const l = sources(); feuilles = signeFeuilles(l);
      l.forEach(e => { const n = pd.createElement(e.tagName); if (e.tagName === "LINK") { n.rel = "stylesheet"; n.href = e.href; if (e.media) n.media = e.media; n.onload = () => { if (!fini) mesure(); }; } else n.textContent = e.textContent; pd.head.appendChild(n); });
      ["fs-css", "fs-fixe"].forEach(id => { const s = pd.createElement("style"); s.id = id; pd.head.appendChild(s); });
      [[doc.documentElement, pd.documentElement], [doc.body, pd.body]].forEach(([a, b]) => { [...a.attributes].forEach(x => { if (/^(class|lang|dir|data-(?!mep).*)$/.test(x.name)) b.setAttribute(x.name, x.value); }); b.classList.remove(...[...b.classList].filter(x => /^mep-/.test(x))); });
      if (oeil) oeil.disconnect(); oeil = new pw.ResizeObserver(() => { if (!fini) mesure(); }); oeil.observe(pd.getElementById("fs-hote"));
      if (pd.fonts && pd.fonts.ready) pd.fonts.ready.then(() => { if (!fini) mesure(); });
      pd.addEventListener("submit", () => setTimeout(() => { const e = essai && form && form.querySelector(".mepw-faux"); if (e) montre(e); }, 30), true);
      pd.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.preventDefault(); fais("essai"); } });
    }
    function largeurForme(e) {         // la largeur du formulaire sur cet écran : celle de la page ouverte, sinon celle de ses réglages
      const a = lui(), it = P.el[cleAjout(a)] || {}, n = trouve(cleAjout(a)); if (e === appareil && n && n.offsetWidth) return n.offsetWidth;
      const g = (e === "t" ? it.t || it.d : it[e]) || {}, w = +g.w; return bornes(w || (e === "m" ? 340 : 520), 160, { d: 1180, t: 760, m: 380 }[e]);
    }
    function contexte(h, vrai) {       // ce que le formulaire reçoit de l'endroit où il est : l'écriture, la couleur, le fond ; vrai : celui de la page, même si l'aperçu en montre un autre
      const n = lui() && trouve(cleAjout(lui())); h = h || (n && n.parentElement) || doc.body; const cs = win.getComputedStyle(h), fs = parseFloat(cs.fontSize) || 16, lh = parseFloat(cs.lineHeight), r = { font: `font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};font-style:${cs.fontStyle};line-height:${lh ? +(lh / fs).toFixed(3) : "normal"};letter-spacing:${cs.letterSpacing};text-transform:${cs.textTransform};text-align:${cs.textAlign}`, coul: cs.color, fond: "", image: "" };
      for (let e = h; e && e.nodeType === 1 && !r.fond; e = e.parentElement) { const s = win.getComputedStyle(e); if (!r.image && /url\(|gradient/.test(s.backgroundImage)) r.image = s.backgroundImage; if (hexRgb(s.backgroundColor) && !/,\s*0?\.\d+\)$/.test(s.backgroundColor)) r.fond = s.backgroundColor; }
      if (!r.fond) r.fond = "#ffffff"; if (!vrai && gouts.fond !== "page") { r.fond = gouts.fond === "clair" ? "#ffffff" : "#0b0a10"; r.coul = gouts.fond === "clair" ? "#0b0a10" : "#ffffff"; r.image = ""; } return r;
    }
    const remplace = t => Object.keys(imports).length ? t.replace(/\.\.\/(?:photos|videos|fichiers)\/([^"')\s,?#]+)/g, (tout, n) => imports[n] || tout) : t;      // une image tout juste importée n'est pas encore à son adresse
    function apercu() {
      const a = lui(); toile.hidden = !a; if (!a || fini) return peintNon(); const non = scene.querySelector(".fs-non"); if (non) non.remove();
      if (docVu !== doc || !pd || !pd.getElementById("fs-hote") || signeFeuilles(sources()) !== feuilles) cadre();
      const d = D(), it = copie(P.el[cleAjout(a)] || {}), b = { id: FAUX, dans: "body", type: "formulaire", data: d }, K = contexte(), W_ = largeurForme(ecran), M = ecran === "m" ? Math.max(5, (390 - W_) / 2) : 40, N = 'html:not(#_):not(#_):not(#_):not(#_)';
      delete it.svpar; let css = ""; try { css = compile({ [S_]: it }, [b], {}, [], []).css; } catch (e) { css = CSS_ELEMENTS.base + FormuAllure.commun(); }
      const voir = !essai && /^[hxpev]$/.test(voirE); ecritFeuille(pd.getElementById("fs-css"), remplace(css + (voir ? FormuAllure.css(b, true) : "")));
      ecritFeuille(pd.getElementById("fs-fixe"), `${N}{margin:0!important;padding:0!important;overflow:hidden!important;background:${K.fond}!important;scroll-behavior:auto!important}${N} body{position:static!important;display:block!important;width:auto!important;max-width:none!important;min-width:0!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:visible!important;transform:none!important;opacity:1!important;visibility:visible!important;animation:none!important;background:${K.image ? K.image.replace(/;/g, "") + " center/cover" : "none"}!important}${N} body::before,${N} body::after,${N}::before{display:none!important}${N} body>:not(#fs-hote):not(canvas){display:none!important}`
        + `${N} #fs-hote{box-sizing:content-box!important;position:relative!important;width:${W_}px!important;padding:${ecran === "m" ? 28 : 40}px ${M}px!important;margin:0!important;color:${K.coul};${K.font}}${N} ${S_}{position:relative!important;inset:auto!important;width:100%!important;max-width:none!important;min-width:0!important;height:auto!important;margin:0!important;transform:none!important;rotate:none!important;translate:none!important;scale:none!important;zoom:1!important;opacity:1!important;visibility:visible!important;animation:none!important;display:block!important;z-index:auto!important}`
        + (essai ? "" : `${N} *,${N} *::before,${N} *::after{transition:none!important}${N} .mepw-form *{animation-duration:0s!important}`));
      const html = remplace(ELEMENTS.formulaire.html(d, b, {})), etat = (essai ? "E" : "") + voirE + html;
      pd.documentElement.classList.toggle("mep-edit", !essai); pw.__mepEssai = essai ? { rate } : null; if (essai && window.mepEnvois) pw.mepEnvois = window.mepEnvois;
      if (etat !== htmlVu) {
        if (form && form.__mxCal) form.__mxCal(null); htmlVu = etat; const hote = pd.querySelector(S_); hote.innerHTML = html; form = hote.querySelector("form");
        if (form) { form.addEventListener("mepw-bouge", () => { if (!fini) mesure(); }); mepFormulaire(form, pd, memo); if (essai) form.addEventListener("mepw-envoye", ev => mailRecu(ev.detail)); else montreEtat(form, d); }
      }
      if (!essai) { pasDuChoix(); if (form && form.__mxCal) form.__mxCal(voirE === "cal" ? ch || "" : null); } mesure();
    }
    function pasDuChoix() { if (form && form.__mxVoir && enPas()) { if (ch && ch[0] !== "@") memo.pas = pasDe(ch); else if (ch === "@bouton" && voirE !== "envoye") { /* l'étape qu'on regardait */ } memo.pas = Math.min(memo.pas, nbPas() - ((D().b.et || {}).recap ? 0 : 1)); form.__mxVoir(memo.pas); } }
    const EXEMPLES = { texte: ["Camille Rochat", "Genève", "Bonjour"], zone: ["Bonjour, une question sur l'atelier de samedi."], email: ["camille@exemple.ch"], tel: ["079 123 45 67"], nombre: ["3"], url: ["https://exemple.ch"], robot: ["sept"], heure: ["19:30"], compteur: ["2"] };
    function montreEtat(f, d) {        // un état qu'on ne verrait qu'en s'en servant
      const tous = s => [...f.querySelectorAll(s)];
      if (/^[hxpev]$/.test(voirE)) f.setAttribute("data-voir", voirE);
      if (/^([pv]|cal)$/.test(voirE)) tous(".mepw-ch[data-c]").forEach(e => {      // une date : 1997 pour une naissance, sinon le milieu du mois
        const c = leChamp(e.dataset.c), V = e.querySelectorAll(".mepw-dv"); if (!c || !Formu.EST_DATE.test(c.type)) return; const t = new Date(), j = (x, h) => (Formu.usage(c) === "naissance" ? `1997-01-${x}` : `${t.getFullYear()}-${("0" + (t.getMonth() + 1)).slice(-2)}-${x}`).slice(0, { m: 7, a: 4 }[c.pr] || 10) + (c.type === "dateheure" ? h : "");
        if (e.__dt) { if (![...V].some(x => x.value)) { V[0].value = j(Formu.usage(c) === "naissance" ? 24 : 12, "T" + (Formu.heures(c)[1] || "19:30")); if (V[1]) V[1].value = j(17, ""); e.__dt.relit(true); } } else if (voirE !== "cal") e.querySelectorAll(".mepw-i").forEach((x, i) => { if (!x.value) x.value = j(i ? 17 : 12, "T19:30"); }); if (voirE !== "cal") e.classList.add("mepw-plein");
      });
      if (/^[pv]$/.test(voirE)) tous(".mepw-ch[data-c]").forEach((e, n) => { if (e.__dt) return; const ex = EXEMPLES[e.dataset.t]; if (ex) { e.querySelectorAll(".mepw-i").forEach(x => { if (x.tagName !== "SELECT" && !x.value) x.value = ex[n % ex.length]; }); e.classList.add("mepw-plein"); } const s = e.querySelector("select"); if (s && s.options.length > 1) { s.selectedIndex = 1; e.classList.add("mepw-plein"); } });
      if (/^([pv]|coche)$/.test(voirE)) { tous(".mepw-xs").forEach(g => { const l = [...g.querySelectorAll(".mepw-xi")]; if (l.length && !l.some(x => x.checked)) { l[0].checked = true; if (l[2] && l[0].type === "checkbox") l[2].checked = true; } }); tous(".mepw-xseul .mepw-xi").forEach(x => { x.checked = true; }); tous(".mepw-note").forEach(g => [...g.children].forEach((x, i) => x.classList.toggle("on", i < 4))); }
      if (voirE === "e" && f.__mxFaute) f.__mxFaute();
      const p = f.querySelector(".mepw-form-etat"), ok = f.querySelector(".mepw-ok"), b = d.b || {};
      if (voirE === "envoye") { if (ok) { f.classList.add("mepw-fait"); ok.hidden = false; } else if (p) { p.textContent = b.ap === "page" ? "(Le visiteur va à la page choisie)" : b.ap === "fen" ? "(La fenêtre choisie s'ouvre)" : d.merci || (envoiSite() || d.envoi === "service" ? "Merci, votre message est bien parti." : "Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer."); p.classList.add("bien"); } }
      if (voirE === "rate" && p) { p.textContent = d.erreur || "Le message n'a pas pu partir. Merci de réessayer."; p.classList.add("mal"); }
      if (voirE === "clos" && p) { f.classList.add("mepw-clos"); p.textContent = b.apres || "Ce formulaire est fermé."; }
    }
    function mesure() {                // la place de l'aperçu : on ne montre que le formulaire et un peu d'air, dans une page qui a la largeur de l'écran choisi
      const h = pd && pd.getElementById("fs-hote"); if (!h || !lui() || fini) return; const bulle = form && [...form.querySelectorAll(".mepw-cal:not(.mepw-cal-o)")].find(e => !e.hidden), rb = bulle ? bulle.getBoundingClientRect() : null, l = ecran === "m" ? 390 : Math.max(h.offsetWidth, rb ? Math.ceil(rb.right + 20) : 0), H = Math.max(Math.ceil(h.getBoundingClientRect().height), rb ? Math.ceil(rb.bottom + 24) : 0, ecran === "m" ? 560 : 130), w = scene.clientWidth; if (!w) return;
      ech = +gouts.zoom || Math.min(1, (w - 44) / l); I.style.width = VUES[ecran] + "px"; if (I.style.height !== H + "px") I.style.height = H + "px"; I.style.transform = ech === 1 ? "" : `scale(${ech})`;
      toile.style.width = l * ech + "px"; toile.style.height = H * ech + "px"; toile.classList.toggle("tel", ecran === "m"); pw.scrollTo(0, 0); peintCadres();
    }
    const boite = e => { const r = e.getBoundingClientRect(); return { x: r.left * ech, y: r.top * ech, w: r.width * ech, h: r.height * ech }; };
    function ou(id) {                  // l'élément de l'aperçu qui montre ce choix
      if (!form || !id) return null; if (id === "@bouton") return form.querySelector(".mepw-form-pied"); if (id === "@fin") return [...form.querySelectorAll(".mepw-ok,.mepw-form-etat")].find(e => e.offsetHeight) || null;
      const c = leChamp(id); if (c && c.type === "etape") return [...form.querySelectorAll(".mepw-pas")][pasDe(id)] || null; const e = form.querySelector(`.mepw-ch[data-c="${id}"]`); return e && e.offsetWidth ? e : null;
    }
    const nomDe = id => id === "@bouton" ? "Bouton" : id === "@fin" ? "Après l'envoi" : (c => c ? RG.nomChamp(c) : "")(leChamp(id));
    function peintCadres() {
      toile.querySelectorAll(".fs-cadre,.fs-outils,.fs-plus").forEach(e => e.remove()); if (essai || !form) return;
      if (survole && survole !== ch) { const e = ou(survole); if (e) { const b = boite(e); calque.insertAdjacentHTML("afterend", `<div class="fs-cadre vise" style="left:${b.x - 5}px;top:${b.y - 5}px;width:${b.w + 10}px;height:${b.h + 10}px"></div>`); } }
      const e = ou(ch); if (!e) return; const b = boite(e), c = leChamp(ch), x = b.x - 5, y = b.y - 5, l = b.w + 10, h = b.h + 10;
      toile.insertAdjacentHTML("beforeend", `<div class="fs-cadre" style="left:${x}px;top:${y}px;width:${l}px;height:${h}px">${c && c.type !== "etape" ? `<i class="fs-bord" title="Tirer : sa largeur"></i>` : ""}</div>`);
      if (!c) return; const but = (k, t, plus) => `<button type="button" data-outil="${k}" title="${t}" aria-label="${t}"${plus || ""}>${dessin_(k)}</button>`, L_ = champs(), i = L_.indexOf(c);
      toile.insertAdjacentHTML("beforeend", `<div class="fs-outils">${but("haut", "Plus haut (⌥↑)", i ? "" : " disabled")}${but("bas", "Plus bas (⌥↓)", i < L_.length - 1 ? "" : " disabled")}${MUETS.test(c.type) || /^(total|cache)$/.test(c.type) ? "" : but("oblig", c.req ? "Obligatoire : le rendre facultatif" : "Le rendre obligatoire", c.req ? ' class="on"' : "")}${but("copie", "Dupliquer (⌘D)")}${but("ote", "Supprimer (⌫)")}</div><button type="button" class="fs-plus" data-outil="plus" title="Ajouter un champ ici" aria-label="Ajouter un champ dessous">＋</button>`);
      const O = toile.querySelector(".fs-outils"), T = toile.clientWidth, lab = e.querySelector(":scope>.mepw-lab:not(.mepw-nv)"); let dans = false; O.style.left = Math.max(2, Math.min(T - O.offsetWidth - 2, x + l - O.offsetWidth)) + "px";
      if (lab && !/mepw-lp-(flot|bord|g)/.test(e.className)) { const g = pd.createRange(); g.selectNodeContents(lab); const q_ = g.getBoundingClientRect(); dans = q_.right * ech + 12 < x + l - O.offsetWidth && q_.height * ech < 40; }      // au bout de la ligne de l'intitulé quand il y a la place : la barre ne cache alors aucun voisin
      O.classList.toggle("dans", dans); O.style.top = (dans ? y + 1 : y > O.offsetHeight ? Math.max(1, y - O.offsetHeight - 4) : Math.min(toile.clientHeight - O.offsetHeight - 2, y + h + 4)) + "px";
      const p = toile.querySelector(".fs-plus"); p.style.left = x + l / 2 + "px"; p.style.top = Math.min(toile.clientHeight - 25, y + h - 9) + "px";
    }
    function montre(e) { const b = boite(e), y = toile.offsetTop + b.y; if (y < scene.scrollTop + 20 || y + b.h > scene.scrollTop + scene.clientHeight - 20) scene.scrollTo({ top: Math.max(0, y - Math.max(30, (scene.clientHeight - b.h) / 2)), behavior: "smooth" }); }
    function peintNon() {
      const l = lesFormulaires(); toile.querySelectorAll(".fs-cadre,.fs-outils,.fs-plus").forEach(e => e.remove()); const v = scene.querySelector(".fs-non"); if (v) v.remove();
      scene.insertAdjacentHTML("beforeend", `<div class="fs-non"><p>${l.length ? "Quel formulaire régler ?" : "Aucun formulaire sur cette page."}</p>${l.map(a => `<button type="button" data-form="${esc(a.id)}">${esc(nomForm(a))}</button>`).join("")}<button type="button" class="fort" data-fait="neuf">＋ Nouveau formulaire…</button></div>`);
    }

    /* ---------- peindre les volets ---------- */
    function peintHaut() {
      const a = lui(), d = D() || {}, foc = Dd.activeElement === haut.querySelector(".fs-nom");
      if (foc && haut.querySelector(".fs-nom") && !essai) { const b = haut.querySelectorAll("[data-fait=annule],[data-fait=retablis]"); if (b[0]) { b[0].disabled = !Fil.prochaine(true); b[1].disabled = !Fil.prochaine(false); } return; }
      haut.innerHTML = a ? `<input type="text" class="fs-nom" data-p="d.nom" value="${esc(d.nom || (P.el[cleAjout(a)] || {}).alias || "")}" placeholder="Nom du formulaire" aria-label="Nom du formulaire" title="Son nom, dans les calques et dans les mails reçus : le visiteur ne le voit pas"${essai ? " hidden" : ""}>
        ${essai ? `<b>Essai</b><span class="sy-petit">Remplir, envoyer : rien ne part pour de vrai.</span>` : `<span class="sy-segs"><button type="button" data-fait="annule" title="Annuler (⌘Z)"${Fil.prochaine(true) ? "" : " disabled"}>↶</button><button type="button" data-fait="retablis" title="Rétablir (⇧⌘Z)"${Fil.prochaine(false) ? "" : " disabled"}>↷</button></span>`}
        <span class="sy-segs" data-ecran role="group" aria-label="Écran">${[["d", "Ordinateur"], ["t", "Tablette"], ["m", "Téléphone"]].map(x => `<button type="button" data-v="${x[0]}" title="${x[1]}" aria-label="${x[1]}"${ecran === x[0] ? ' class="on"' : ""}>${dessin_("ecran_" + x[0])}</button>`).join("")}</span>
        ${essai ? `<label><input type="checkbox" data-rate${rate ? " checked" : ""}> L'envoi rate</label><span class="fs-d"><button type="button" data-fait="rejoue">↺ Recommencer</button><button type="button" class="fort" data-fait="essai">■ Finir l'essai</button></span>`
          : `<label>Voir <select data-voir>${VOIR.filter(x => x[0] !== "cal" || aCal()).map(x => `<option value="${x[0]}"${voirE === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></label><span class="fs-d"><button type="button" data-fait="modeles">Modèles…</button><button type="button" class="fort" data-fait="essai" title="Le remplir et l'envoyer pour de faux">▶ Essayer</button></span>`}` : `<b>Créateur de formulaires</b>`;
    }
    function peintListe() {
      q("[data-gauche]").querySelectorAll("button").forEach(b => { b.classList.toggle("on", b.dataset.v === gauche); b.disabled = !lui(); }); L.hidden = gauche !== "liste"; reserve.hidden = gauche !== "reserve";
      if (!lui()) { L.innerHTML = reserve.innerHTML = ""; return; }
      const l = champs(), x = contexteReglages(), html = l.map(c => { const s = SORTES[c.type] || SORTES.texte, si = c.si && (c.si.r || []).length; return `<li class="fs-l${c.type === "etape" ? " etape" : ""}${c.id === ch ? " on" : ""}" data-id="${esc(c.id)}" role="option" aria-selected="${c.id === ch}" title="${esc(s[0] + (si ? ", " + RG.phraseSi(x, c) : ""))}">${RG.svg(20, s[1])}<span>${esc(RG.nomChamp(c))}</span>${si ? `<i>${RG.svg(24, D_.si).replace(/(width|height)="24"/g, '$1="13"')}</i>` : ""}${c.req && !MUETS.test(c.type) ? `<i class="ob" title="Obligatoire">*</i>` : ""}${large(c) < 12 && c.type !== "cache" ? `<i title="Sa largeur">${{ 6: "½", 4: "⅓", 8: "⅔", 3: "¼", 9: "¾" }[large(c)] || Math.round(large(c) * 100 / 12) + " %"}</i>` : ""}<button type="button" data-l="copie" title="Dupliquer" aria-label="Dupliquer">${dessin_("copie")}</button><button type="button" data-l="ote" title="Supprimer" aria-label="Supprimer">${dessin_("ote")}</button></li>`; }).join("")
        + `<li class="fs-l bout${ch === "@bouton" ? " on" : ""}" data-id="@bouton" role="option" aria-selected="${ch === "@bouton"}">${dessin_("bouton")}<span>${esc((D() || {}).bouton || "Envoyer")}</span></li><li class="fs-l bout${ch === "@fin" ? " on" : ""}" style="margin-top:0" data-id="@fin" role="option" aria-selected="${ch === "@fin"}">${dessin_("fin")}<span>Après l'envoi</span></li>`;
      if (html !== L.__vu) { const y = L.scrollTop; L.innerHTML = L.__vu = html; L.scrollTop = y; }
      if (!reserve.innerHTML) reserve.innerHTML = RG.GENRES.map(g => `<h5>${g[0]}</h5><div>${g[1].map(k => `<button type="button" class="fs-p" data-type="${k}" title="Cliquer, ou glisser dans le formulaire">${RG.svg(20, SORTES[k][1])}<span>${SORTES[k][0]}</span></button>`).join("")}</div>`).join("") + `<h5>Plusieurs d'un coup</h5><div>${FormuModeles.BLOCS.map(b => `<button type="button" class="fs-p" data-bloc="${b.id}" title="${esc(b.dit)}">${RG.svg(20, b.ic)}<span>${esc(b.nom)}</span></button>`).join("")}</div>`;
    }
    const datesDe = () => champs().filter(c => Formu.EST_DATE.test(c.type)).map(Formu.selecteur), aCal = () => datesDe().includes("cal");
    function contexteReglages() {
      const a = lui(), n = nbPas();
      return { d: D() || {}, c: leChamp(ficheDe), ch, lis, ecran, ouverts, etat: gouts.etat, champs: champs(), dates: datesDe(), listes: datesDe().includes("listes") || champs().some(c => /^(heure|dateheure)$/.test(c.type) && c.sh === "liste"), reponses, adresse: u => adresseVue(u), enPas: a ? enPas() : false, nbPas: n + (((D() || {}).b || {}).et || {}).recap * 1 || n, page: page,
        contexte: { direct: !!envoiSite(), vieux: vieuxScript, mail: mailDuSite(), fens: fensPage().map(x => [x.id, nomFen(x)]), autres: lesFormulaires().filter(x => x.id !== idF).map(x => [x.id, nomForm(x)]), copie: !!lu(COPIE, null) } };
    }
    const adresseVue = u => { const n = /([^/?#]+)(?:[?#].*)?$/.exec(u || ""), i = n && imports[n[1]]; if (i) return i; try { return new URL(u, doc.baseURI).href; } catch (e) { return u; } };
    function peintFiche(haut_) {
      if (appuye || passe) { aPeindre = haut_ ? "haut" : aPeindre || true; return; }      // un clic en cours, ou la main qui passe d'une case à l'autre (tabulation) : repeindre maintenant leur retirerait ce qu'ils visent
      aPeindre = false; ongs.querySelectorAll("button").forEach(b => { const o = b.dataset.v === onglet; b.classList.toggle("on", o); b.setAttribute("aria-selected", o); }); ficheDe = ch && ch[0] !== "@" ? ch : "";
      if (!lui()) { F.innerHTML = `<p>${lesFormulaires().length ? "Choisir un formulaire." : "Un formulaire reçoit les messages, les inscriptions, les réservations. Le créer ici, puis le placer dans la page."}</p>`; return; }
      const act = Dd.activeElement, foc = act && F.contains(act) ? { k: cleCase(act), d: act.selectionStart, f: act.selectionEnd } : null, y = F.scrollTop;
      F.innerHTML = RG.peint(contexteReglages(), onglet); if (haut_) F.scrollTop = 0; else F.scrollTop = y;
      if (foc && foc.k) { const e = F.querySelectorAll(foc.k.s)[foc.k.n]; if (e) { e.focus({ preventScroll: true }); try { if (foc.d != null && e.setSelectionRange && /^(text|textarea|)$/.test(e.type)) e.setSelectionRange(foc.d, foc.f); } catch (x) {} } }
      const st = F.querySelector("[data-styles]"); if (st) vitrineStyles(st); verifieScript();
      q("#fs-pages").innerHTML = pagesVersion().filter(f => f !== ERREUR).map(f => `<option value="${esc(f)}">${esc(nomPage(f))}</option>`).join("");
    }
    function cleCase(e) { const s = ["p", "o", "si", "tr", "rt", "borne", "borneJ", "sorte", "reprend", "fait", "segs", "segs1", "raz1", "etat", "va", "mot", "police", "ouvre", "coul", "jour", "v"].filter(k => e.dataset[k] != null).map(k => `[data-${k.replace(/[A-Z]/g, m => "-" + m.toLowerCase())}="${e.dataset[k].replace(/["\\]/g, "\\$&")}"]`).join(""); if (!s) return null; const t = e.tagName.toLowerCase() + (e.type && e.tagName === "INPUT" ? `[type="${e.type}"]` : "") + s; try { const l = [...F.querySelectorAll(t)]; return { s: t, n: l.indexOf(e) }; } catch (x) { return null; } }
    function peintTout() { aide(); peintHaut(); peintListe(); apercu(); peintFiche(); W.classList.toggle("essai", essai); laMain(); }

    /* ---------- choisir ---------- */
    const voirCal = () => { if (onglet === "allure" && ouverts.has("a-da") && aCal()) voirE = "cal"; else if (voirE === "cal") voirE = ""; };      // on règle le calendrier : autant le voir ouvert
    function choisit(id, o) {          // o : { garde } : le volet de gauche ne bouge pas, { doux } : sans défiler
      o = o || {}; finChamp(); finEcrit(true); const avant = ch; ch = id && (id[0] === "@" || leChamp(id)) ? id : ""; if (ch !== "@fin" && voirE === "envoye") voirE = ""; if (ch === "@fin") { voirE = "envoye"; if (onglet === "champ") onglet = "comp"; ouverts.add("b-ap"); } else if (ch && avant !== ch && onglet === "comp") onglet = "champ";
      if (onglet === "allure" && ch && ch !== avant) { const c = leChamp(ch), t = c && c.type, g = ch === "@bouton" ? "a-bo" : !t ? "" : /^(radio|cases|coche|images)$/.test(t) ? "a-ca" : { inter: "a-in", curseur: "a-cu", note: "a-no", etape: "a-ep", titre: "a-ti", par: "a-ti", trait: "a-ti", total: "a-ti", echelle: "a-pu" }[t] || (Formu.EST_DATE.test(t) && { cal: "a-da", calo: "a-da", molettes: "a-da", jours: "a-pu" }[Formu.selecteur(c)]) || "a-ch"; if (g && !ouverts.has(g)) { [...ouverts].filter(x => /^a-/.test(x)).forEach(x => ouverts.delete(x)); ouverts.add(g); } voirCal(); }      // l'allure s'ouvre à ce qu'on vient de choisir
      if (id !== avant) { survole = ""; }
      peintHaut(); peintListe(); apercu(); peintFiche(id !== avant); aide(); laMain(); const li = L.querySelector(".fs-l.on"); if (li && !L.hidden) { const r = li.getBoundingClientRect(), t = L.getBoundingClientRect(); if (r.top < t.top) L.scrollTop -= t.top - r.top + 6; else if (r.bottom > t.bottom) L.scrollTop += r.bottom - t.bottom + 6; }
      const e = !o.doux && ou(ch); if (e) montre(e);
    }
    /* la main reste à la fenêtre : un bouton repeint emporte la sienne avec lui, et « Supprimer » irait alors à l'appli, qui retirerait tout le formulaire de la page */
    let dedans = true; const cadreF = R.closest(".flot") || R, noteMain = ev => { dedans = cadreF.contains(ev.target) || !!(ev.target.closest && ev.target.closest(".flot-ecran,.fs-suit")); };
    const laMain = () => setTimeout(() => { if (fini || !dedans) return; const a = Dd.activeElement; if (!a || a === Dd.body || a === Dd.documentElement) scene.focus({ preventScroll: true }); }, 0);
    Dd.addEventListener("pointerdown", noteMain, true); W.addEventListener("click", laMain); W.addEventListener("keydown", laMain, true);
    let finit = false; const finChamp = () => { const a = Dd.activeElement; if (a && (F.contains(a) || haut.contains(a)) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { finit = true; a.blur(); finit = false; } };      // ce qu'on était en train d'écrire s'enregistre avant de passer à autre chose
    const vaOnglet = (o, g) => { finChamp(); onglet = o; if (g) ouverts.add(g); const v = voirE; voirCal(); if (v !== voirE) { peintHaut(); apercu(); } peintFiche(!g); if (g) { const s = F.querySelector(`[data-g="${g}"]`); if (s) F.scrollTop += s.getBoundingClientRect().top - F.getBoundingClientRect().top - 8; } };

    /* ---------- la souris sur l'aperçu ---------- */
    const dansPage = ev => { const r = toile.getBoundingClientRect(); return [(ev.clientX - r.left) / ech, (ev.clientY - r.top) / ech]; };
    function zone(ev) {                // ce qui est sous le pointeur : [le choix, l'élément de l'aperçu]
      if (!form) return ["", null]; const [x, y] = dansPage(ev); let e = pd.elementFromPoint(x, y); if (!e) return ["", null];
      const vu = (s) => [...form.querySelectorAll(s)].find(n => { const r = n.getBoundingClientRect(); return r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });      // ce qui laisse passer la souris (un intitulé posé dans son champ) se trouve par sa place
      const dedans = vu(".mepw-lp-flot>.mepw-lab,.mepw-lp-bord>.mepw-lab,.mepw-ech-l span,.mepw-fic-t"); if (dedans) e = dedans;
      const c = e.closest(".mepw-ch[data-c]"); if (c) return [c.dataset.c, e]; if (e.closest(".mepw-form-pied")) return ["@bouton", e]; if (e.closest(".mepw-ok,.mepw-form-etat")) return ["@fin", e];
      const li = e.closest(".mepw-pas-h li"); if (li) { const k = [...li.parentNode.children].indexOf(li); return ["#" + k, e]; }
      if (e.closest(".mepw-pas-t,.mepw-pas-d")) { const k = [...form.querySelectorAll(".mepw-pas")].findIndex(p => p.contains(e)), et = etapes()[k]; return [et ? et.id : "", e]; }
      const pres = [...form.querySelectorAll(".mepw-ch[data-c]")].map(n => [n, n.getBoundingClientRect()]).filter(r => r[1].width).map(r => [r[0], Math.max(r[1].left - x, x - r[1].right, 0) + Math.max(r[1].top - y, y - r[1].bottom, 0)]).sort((a, b) => a[1] - b[1])[0]; return pres && pres[1] < 9 ? [pres[0].dataset.c, pres[0]] : ["", e];
    }
    function etapes() { const l = champs(), r = []; let vu = false; l.forEach(c => { if (c.type === "etape") { r.push(c); vu = true; } else if (!vu) { r.push(null); vu = true; } }); return r; }      // le champ « Nouvelle étape » de chaque étape (rien pour la première, si rien ne l'annonce)
    calque.addEventListener("pointermove", ev => { if (geste) return; const [id] = zone(ev), v = id[0] === "#" ? "" : id; calque.style.cursor = id[0] === "#" ? "pointer" : v && v[0] !== "@" ? "grab" : v ? "pointer" : ""; if (v !== survole) { survole = v; peintCadres(); } });
    calque.addEventListener("pointerleave", () => { if (survole && !geste) { survole = ""; peintCadres(); } });
    calque.addEventListener("pointerdown", ev => {
      if (ev.button) return; ev.preventDefault(); scene.focus({ preventScroll: true }); const [id] = zone(ev);
      if (id[0] === "#") { const k = +id.slice(1), et = etapes()[k]; memo.pas = k; if (et) choisit(et.id, { doux: true }); else { finChamp(); ch = ""; if (form.__mxVoir) form.__mxVoir(k); peintListe(); peintFiche(true); mesure(); } return; }
      if (id !== ch) choisit(id, { doux: true }); if (id && id[0] !== "@" && (leChamp(id) || {}).type !== "etape") tire(ev, { id });
    });
    calque.addEventListener("dblclick", ev => { const [id, e] = zone(ev); if (e && id[0] !== "#") ecritIci(e, id); });
    toile.addEventListener("scroll", () => { toile.scrollLeft = toile.scrollTop = 0; });      // un champ qui prend la main ferait glisser l'aperçu sous son cadre
    toile.addEventListener("pointerdown", ev => { const b = ev.target.closest(".fs-bord"); if (b && !ev.button) { ev.preventDefault(); elargit(ev); } });
    toile.addEventListener("click", ev => { const b = ev.target.closest("[data-outil]"); if (!b) return; const k = b.dataset.outil; if (k === "plus") { plusApres = ch; gauche = "reserve"; peintListe(); parle("Choisir ce qui vient dessous."); } else outil(k); });
    const outil = k => { if (!leChamp(ch)) return; if (k === "haut") pousse(ch, -1); if (k === "bas") pousse(ch, 1); if (k === "copie") double(ch); if (k === "ote") retire(ch); if (k === "oblig") change(d => { const c = d.champs.find(x => x.id === ch); if (c.req) delete c.req; else c.req = true; }); };

    /* un geste : l'écran transparent suit la souris partout, même au-dessus de l'aperçu (un cadre à part garderait ses mouvements). Il ne se
       pose qu'au premier mouvement : posé dès l'appui, c'est lui qui recevrait le double-clic */
    function suit_(ev, surBouge, surFin, curseur) {
      const e = Dd.createElement("div"); e.className = "flot-ecran"; e.style.cursor = curseur || ""; geste = true;
      const b = x => { if (!e.isConnected && Math.hypot(x.clientX - ev.clientX, x.clientY - ev.clientY) > 2) Dd.body.appendChild(e); surBouge(x); }, f = x => { Fn.removeEventListener("pointermove", b, true); ["pointerup", "pointercancel"].forEach(n => Fn.removeEventListener(n, f, true)); Fn.removeEventListener("blur", f); Fn.removeEventListener("keydown", k, true); e.remove(); geste = null; surFin(x && x.type === "pointerup", x); }, k = x => { if (x.key === "Escape") { x.stopPropagation(); x.preventDefault(); f(null); } };
      Fn.addEventListener("pointermove", b, true); ["pointerup", "pointercancel"].forEach(n => Fn.addEventListener(n, f, true)); Fn.addEventListener("blur", f); Fn.addEventListener("keydown", k, true);
    }
    function depot(X, Y, quoi) {       // où tomberait ce qu'on tient : { id, sens, liste }
      const li = Dd.elementsFromPoint(X, Y).map(e => e.closest && e.closest(".fs-l[data-id]")).find(e => e && L.contains(e)); if (li) { const r = li.getBoundingClientRect(); if (li.dataset.id[0] === "@") { const l = champs(); return l.length ? { id: l[l.length - 1].id, sens: "apres", liste: 1 } : { id: "", sens: "apres" }; } return { id: li.dataset.id, sens: Y < r.top + r.height / 2 ? "avant" : "apres", liste: 1 }; }
      const t = scene.getBoundingClientRect(); if (X < t.left || X > t.right || Y < t.top || Y > t.bottom || !form) return null; const [x, y] = dansPage({ clientX: X, clientY: Y }), l = [...form.querySelectorAll(".mepw-ch[data-c]")].map(n => [n.dataset.c, n.getBoundingClientRect()]).filter(r => r[1].width);
      if (!l.length) { const et = etapes()[memo.pas]; return { id: et ? et.id : "", sens: "apres" }; }
      const p = l.map(r => [r, Math.max(r[1].left - x, x - r[1].right, 0) * 0.6 + Math.max(r[1].top - y, y - r[1].bottom, 0)]).sort((a, b) => a[1] - b[1])[0][0], r = p[1], bord = Math.min(70, r.width * 0.24), cote = y > r.top - 4 && y < r.bottom + 4 && !/^(etape|espace)$/.test(quoi.type) && !quoi.bloc;
      if (cote && x < r.left + bord) return { id: p[0], sens: "gauche" }; if (cote && x > r.right - bord) return { id: p[0], sens: "droite" }; return { id: p[0], sens: y < r.top + r.height / 2 ? "avant" : "apres" };
    }
    function peintDepot(c, quoi) {
      toile.querySelectorAll(".fs-trait").forEach(e => e.remove()); L.querySelectorAll(".avant,.apres").forEach(e => e.classList.remove("avant", "apres")); if (!c || c.id === quoi.id) return;
      if (c.liste) { const li = L.querySelector(`[data-id="${c.id}"]`); if (li) li.classList.add(c.sens); return; }
      const e = ou(c.id); if (!e) { const b = boite(form); toile.insertAdjacentHTML("beforeend", `<i class="fs-trait" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:3px"></i>`); return; } const b = boite(e), h = /^(gauche|droite)$/.test(c.sens); let x = b.x, w = b.w;
      if (!h) { const P_ = boite(form); x = P_.x; w = P_.w; const r = rangeeDe(champs(), leChamp(c.id)).map(y => ou(y.id)).filter(Boolean).map(boite); if (r.length) { b.y = Math.min(...r.map(y => y.y)); b.h = Math.max(...r.map(y => y.y + y.h)) - b.y; } }
      toile.insertAdjacentHTML("beforeend", h ? `<i class="fs-trait" style="left:${c.sens === "gauche" ? b.x - 6 : b.x + b.w + 3}px;top:${b.y}px;width:3px;height:${b.h}px"></i>` : `<i class="fs-trait" style="left:${x}px;top:${c.sens === "avant" ? b.y - 6 : b.y + b.h + 3}px;width:${w}px;height:3px"></i>`);
    }
    function tire(ev, quoi, clic) {    // un champ qu'on déplace, ou un neuf qu'on sort de la réserve ; clic : si on ne l'a pas glissé
      const x0 = ev.clientX, y0 = ev.clientY; let mot = null, c = null, vu = ev, tourne = 0;
      const nom = quoi.id ? nomDe(quoi.id) : quoi.bloc ? FormuModeles.BLOCS.find(b => b.id === quoi.bloc).nom : SORTES[quoi.type][0];
      const roule = () => { if (!mot) return; [scene, L].forEach(z => { if (z.hidden) return; const r = z.getBoundingClientRect(); if (vu.clientX < r.left || vu.clientX > r.right) return; const p = vu.clientY < r.top + 36 ? -9 : vu.clientY > r.bottom - 36 ? 9 : 0; if (p) z.scrollTop += p; }); tourne = Fn.requestAnimationFrame(roule); };
      suit_(ev, e => {
        vu = e; if (!mot) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return; mot = Dd.createElement("div"); mot.className = "fs-suit"; mot.textContent = nom; Dd.body.appendChild(mot); toile.querySelectorAll(".fs-outils,.fs-plus").forEach(x => x.remove()); const li = quoi.id && L.querySelector(`[data-id="${quoi.id}"]`); if (li) li.classList.add("tenu"); roule(); }
        mot.style.left = e.clientX + 14 + "px"; mot.style.top = e.clientY + 12 + "px"; c = depot(e.clientX, e.clientY, quoi.id ? Object.assign({ type: (leChamp(quoi.id) || {}).type }, quoi) : quoi); peintDepot(c, quoi);
      }, bon => {
        Fn.cancelAnimationFrame(tourne); const fait = !!mot; if (mot) mot.remove(); mot = null; peintDepot(null, quoi); L.querySelectorAll(".tenu").forEach(x => x.classList.remove("tenu"));
        if (!fait) { if (bon && clic) clic(); return; } if (!bon || !c) { peintCadres(); return; }
        if (quoi.id) { if (c.id && c.id !== quoi.id) deplace(quoi.id, Object.assign({ souris: 1 }, c)); else peintCadres(); } else if (quoi.bloc) ajouteBloc(quoi.bloc, c.id ? c : null); else ajouteChamp(quoi.type, c.id ? c : null);
      }, "grabbing");
    }
    function elargit(ev) {             // son bord droit : sa part des douze colonnes ; son voisin de rangée prend le reste
      const id = ch, e = ou(id), H = e && e.parentElement; if (!e) return; const l = champs(), c0 = leChamp(id), r0 = rangeeDe(l, c0), k = r0.indexOf(c0), gx = parseFloat(pw.getComputedStyle(H).columnGap) || 0, Wc = H.getBoundingClientRect().width + gx, x0 = e.getBoundingClientRect().left, v0 = large(c0), n0 = r0[k + 1] ? large(r0[k + 1]) : 0, avant = r0.slice(0, k).reduce((s, c) => s + large(c), 0), apres = r0.slice(k + 2).reduce((s, c) => s + large(c), 0); let v1 = v0;
      suit_(ev, x => {
        let v = Math.round((dansPage(x)[0] - x0 + gx) / Wc * 12); v = Math.max(2, Math.min(n0 ? v0 + n0 - 2 : 12 - avant - apres, v)); if (v === v1) return; v1 = v;
        const d = mut(), c = d.champs.find(y => y.id === id), n = n0 && d.champs.find(y => y.id === r0[k + 1].id); poseLarge(c, v); if (n) poseLarge(n, v0 + n0 - v); bouge(); parle(`Largeur : ${{ 12: "toute la rangée", 6: "la moitié", 4: "un tiers", 8: "deux tiers", 3: "un quart", 9: "trois quarts" }[v] || v + " colonnes sur 12"}`);
      }, () => { if (v1 !== v0) commit(); else peintCadres(); }, "ew-resize");
    }

    /* ---------- écrire sur place ---------- */
    function ecritIci(e, id) {
      const f = s => e.closest(s), c = leChamp(id); let n = null, lit = null, met = null, multi = false; const chemin = (p, plusieurs, depart) => { lit = () => lis(p) || depart || ""; met = v => ecris(p, v.trim() === (depart || "") ? "" : v); multi = plusieurs; };
      ficheDe = c ? id : ficheDe; const B = f(".mepw-bt,.mepw-bt2");
      if (B) { n = B.querySelector("span") || B; if (B.hasAttribute("data-raz")) chemin("b.raz"); else if (B.hasAttribute("data-encore")) chemin("b.encore"); else if (B.type === "submit") chemin("d.bouton", false, "Envoyer"); else chemin(+B.dataset.va > 0 ? "b.et.suiv" : "b.et.prec", false, +B.dataset.va > 0 ? "Suivant" : "Retour"); }
      else if ((n = f(".mepw-ok-t"))) chemin("b.apt", false, "Merci !"); else if ((n = f(".mepw-ok-x"))) chemin("b.apx", true, "Votre message est bien parti."); else if ((n = f(".mepw-form-etat"))) chemin(voirE === "rate" ? "d.erreur" : "d.merci", true, n.textContent);
      else if ((n = f(".mepw-pas-t"))) chemin(c ? "c.l" : "b.et.recapt", false, c ? "" : "Vérifier avant d'envoyer"); else if ((n = f(".mepw-pas-d"))) chemin("c.aide", true);
      else if (c) {
        const xo = f(".mepw-xs .mepw-xo");
        if ((n = f(".mepw-aide"))) chemin("c.aide", true); else if (xo && c.type === "echelle") n = null;
        else if (xo) { const i = [...xo.parentNode.children].filter(x => x.classList.contains("mepw-xo")).indexOf(xo), t = reponses(c).filter(x => x[0] !== "#")[i]; n = xo.querySelector(".mepw-xt"); if (t == null) chemin("c.autre", false, "Autre"); else { lit = () => t; met = v => { const d = mut(), y = d.champs.find(z => z.id === id); renomme(d, y, reponses(y).indexOf(t), v); }; } }
        else if ((n = f(".mepw-lab,.mepw-ti,.mepw-pa,.mepw-tot>span,.mepw-xseul .mepw-xt"))) chemin("c.l", /^(par|coche|inter)$/.test(c.type));
        else if ((n = f(".mepw-ech-l span"))) chemin(n.previousElementSibling ? "c.d" : "c.g"); else if ((n = f(".mepw-av")) && c.type !== "periode") chemin("c.av"); else if ((n = f(".mepw-ap"))) chemin(c.ap ? "c.ap" : "c.u");
        else if ((n = f(".mepw-av"))) chemin(n.closest(".mepw-cx").previousElementSibling ? "c.d" : "c.g", false, n.textContent);
        else if ((n = f(".mepw-fic"))) { n = n.querySelector(".mepw-fic-t"); chemin("c.ph", false, c.ph ? "" : n.textContent); } else if (/^(texte|zone|email|tel|nombre|url|robot|choix)$/.test(c.type) && (n = f(".mepw-cx"))) { n = n.querySelector(".mepw-i"); chemin("c.ph", c.type === "zone"); }
        else if (e.closest(".mepw-xseul")) { n = e.closest(".mepw-xseul").querySelector(".mepw-xt"); chemin("c.l", true); }
      }
      if (!n || !met) return; finEcrit(); const b = boite(n), cs = pw.getComputedStyle(n), t = Dd.createElement("textarea"); t.className = "fs-ecrit"; t.value = lit(); t.rows = 1; t.spellcheck = true;
      const de = ficheDe, place = () => { const l = Math.min(toile.clientWidth - 12, Math.max(120, b.w + 26)); t.style.width = l + "px"; t.style.left = Math.max(2, Math.min(toile.clientWidth - l - 4, b.x - 7)) + "px"; t.style.top = Math.max(2, b.y - 5) + "px"; t.style.height = "0"; t.style.height = Math.max(b.h + 8, t.scrollHeight + 3) + "px"; };
      t.style.font = `${cs.fontStyle} ${cs.fontWeight} ${Math.max(12, parseFloat(cs.fontSize) * ech)}px/1.3 ${cs.fontFamily}`; t.style.textAlign = cs.textAlign; toile.appendChild(t); place(); const depart = t.value;
      ecrit = { t, fin(non) { if (ecrit !== x) return; ecrit = null; const v = t.value; t.remove(); if (non || v === depart) return; const g = ficheDe; ficheDe = de; met(multi ? v : v.replace(/\s*\n\s*/g, " ")); ficheDe = g; commit(); } }; const x = ecrit;
      t.addEventListener("input", place); t.addEventListener("blur", () => x.fin()); t.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Escape") { ev.preventDefault(); x.fin(true); scene.focus({ preventScroll: true }); } else if (ev.key === "Enter" && !(multi && ev.shiftKey)) { ev.preventDefault(); x.fin(); scene.focus({ preventScroll: true }); } });
      t.focus({ preventScroll: true }); t.select(); parle(multi ? "Entrée : c'est bon. ⇧Entrée : à la ligne. Échap : ne rien changer." : "Entrée : c'est bon. Échap : ne rien changer.");
    }
    const finEcrit = () => { if (ecrit) ecrit.fin(); };

    /* ---------- la liste et la réserve ---------- */
    L.addEventListener("pointerdown", ev => { const li = ev.target.closest(".fs-l[data-id]"); if (!li || ev.button || ev.target.closest("button")) return; ev.preventDefault(); L.focus({ preventScroll: true }); const id = li.dataset.id; if (id !== ch) choisit(id); if (id[0] !== "@") tire(ev, { id }); });
    L.addEventListener("click", ev => { const b = ev.target.closest("[data-l]"); if (!b) return; const id = b.closest("[data-id]").dataset.id; if (b.dataset.l === "ote") retire(id); else double(id); });
    L.addEventListener("dblclick", ev => { const li = ev.target.closest(".fs-l[data-id]"); if (!li || ev.target.closest("button")) return; if (li.dataset.id[0] !== "@") { onglet = "champ"; peintFiche(true); const i = F.querySelector('input[type="text"],textarea'); if (i) { i.focus(); i.select(); } } });
    reserve.addEventListener("pointerdown", ev => { const b = ev.target.closest(".fs-p"); if (!b || ev.button) return; ev.preventDefault(); finChamp(); const quoi = b.dataset.bloc ? { bloc: b.dataset.bloc } : { type: b.dataset.type }; tire(ev, quoi, () => quoi.bloc ? ajouteBloc(quoi.bloc) : ajouteChamp(quoi.type)); });
    reserve.addEventListener("click", ev => { const b = ev.target.closest(".fs-p"); if (!b || ev.detail) return; if (b.dataset.bloc) ajouteBloc(b.dataset.bloc); else ajouteChamp(b.dataset.type); });      // au clavier, ou par le code (un clic de souris est déjà passé par « tire »)

    /* ---------- les réglages ---------- */
    const reste = i => i.tagName === "SELECT" || i.type === "checkbox" || i.type === "radio";
    function valeurDe(i) { if (i.hasAttribute("data-date")) return i.value.trim() ? mepDates.lit(i.value, {}) || undefined : null; if (i.type === "number" || i.type === "range") { if (i.value === "") return null; const v = +i.value; return isNaN(v) ? undefined : v; } if (i.hasAttribute("data-n") && i.value !== "") return +i.value; return i.value; }
    function jumeau(i, v) { const r = i.closest(".fs-r"); if (!r || !/^(number|range)$/.test(i.type)) return; r.querySelectorAll(`input[data-p="${i.dataset.p}"]`).forEach(j => { if (j !== i) { if (j.type === "range") { j.classList.toggle("vide", v == null); if (v != null) j.value = v; } else j.value = v == null ? "" : v; } else if (j.type === "range") j.classList.remove("vide"); }); }
    function saisit(ev) {
      const i = ev.target, k = i.dataset; if (reste(i) || !lui()) return;
      if (k.p) { const v = valeurDe(i); if (v === undefined) return; jumeau(i, v); ecris(k.p, v, i.hasAttribute("data-garde")); bouge(); }
      else if (k.o === "p" || k.o === "a") { uneReponse(i, (c, l, n) => poseOx(c, l[n], k.o, k.o === "p" ? valeurDe(i) : i.value)); bouge(); }
      else if (k.si === "v") { const n = +i.closest("[data-i]").dataset.i, v = i.hasAttribute("data-date") ? valeurDe(i) : i.value; if (v === undefined) return; surChamp(c => { c.si.r[n][2] = v || ""; }); bouge(); }
      else if (k.tr === "p") { const n = +i.closest("[data-i]").dataset.i, v = valeurDe(i); surChamp(c => { if (v == null) delete c.tr[n].p; else c.tr[n].p = v; }); bouge(); }
      else if (k.bornej != null || k.borneJ != null) { const v = valeurDe(i); if (v != null) { ecris("c." + k.borneJ, (v < 0 ? "-" : "+") + Math.abs(v)); bouge(); } }
    }
    const surChamp = fn => { const c = mut().champs.find(x => x.id === ficheDe); if (c) fn(c); }, uneReponse = (i, fn) => surChamp(c => { const l = reponses(c), e = i.dataset.i == null && i.closest ? i.closest("[data-i]") : i; fn(c, l, e ? +e.dataset.i : NaN); });
    function poseOx(c, t, k, v) { const o = c.ox = c.ox || {}, x = o[t] = o[t] || {}; if (v == null || v === "") delete x[k]; else x[k] = v; if (!Object.keys(x).length) delete o[t]; if (!Object.keys(o).length) delete c.ox; }
    function range_(ev) {              // une case est lâchée : le réglage entre dans « Annuler »
      const i = ev.target, k = i.dataset; if (!lui()) return;
      if (!reste(i) && !finit) { passe = true; setTimeout(() => { passe = false; if (aPeindre && !appuye && !fini) peintFiche(aPeindre === "haut"); }, 0); }
      if (k.p) {
        if (i.type === "checkbox") { const v = JSON.parse(i.checked ? k.oui : k.non); ecris(k.p, v === "" ? null : v, v === false); }
        else { let v = valeurDe(i); if (v === undefined) { if (i.hasAttribute("data-date")) { i.value = mepDates.ecrit(lis(k.p), {}); dit("Cette date ne se lit pas : 24/01/1997, par exemple"); } return; } if (i.type === "number" && v != null) { if (i.min !== "" && v < +i.min) v = +i.min; if (i.max !== "" && v > +i.max) v = +i.max; if (+i.value !== v) i.value = v; } ecris(k.p, v, i.hasAttribute("data-garde")); jumeau(i, v); }
        return commit(i.hasAttribute("data-re"));
      }
      if (k.sorte != null) return sorte(i.value);
      if (k.o) {
        if (k.o === "liste") { const t = RG.LISTES[i.value]; if (t) surChamp(c => { const l = reponses(c), neuf = (SORTES[c.type][2] || {}).opts, n = lignes(t); poseReponses(c, c.opts === neuf || !l.length ? n : l.concat(n.filter(x => !l.includes(x)))); }); return commit(); }
        if (k.o === "t") { const d = mut(), c = d.champs.find(x => x.id === ficheDe); if (c) renomme(d, c, +i.closest("[data-i]").dataset.i, i.value); return commit(!i.value.trim()); }
        if (k.o === "val") uneReponse(i, (c, l, n) => { const s = i.type === "radio" ? new Set(i.checked ? [l[n]] : []) : new Set(lignes(c.val)); if (i.type !== "radio") { if (i.checked) s.add(l[n]); else s.delete(l[n]); } if (s.size) c.val = l.filter(x => s.has(x)).join("\n"); else delete c.val; });
        return commit(false);
      }
      if (k.si) {
        surChamp(c => {
          const n = i.closest("[data-i]") ? +i.closest("[data-i]").dataset.i : -1, v = i.value, neuve = () => { const l = champs().filter(x => x.id !== c.id && !MUETS.test(x.type) && !/^(robot|cache)$/.test(x.type)), q = l.filter(x => champs().indexOf(x) < champs().indexOf(c)).pop() || l[0]; return regleNeuve(q); };
          if (k.si === "mode") { if (!v) delete c.si; else { c.si = c.si || { r: [neuve()] }; if (v === "sauf") c.si.x = 1; else delete c.si.x; } }
          if (k.si === "m") { if (v) c.si.m = v; else delete c.si.m; }
          if (k.si === "c") c.si.r[n] = regleNeuve(leChamp(v)); if (k.si === "op") { c.si.r[n][1] = v; if (/^[rv]$/.test(v)) c.si.r[n].length = 2; else if (c.si.r[n][2] == null) c.si.r[n][2] = ""; } if (k.si === "v") { const w = i.hasAttribute("data-date") ? valeurDe(i) : v; if (w !== undefined) c.si.r[n][2] = w || ""; }
        }); return commit();
      }
      if (k.tr) { const n = +i.closest("[data-i]").dataset.i; surChamp(c => { if (k.tr === "p") return; if (i.value) c.tr[n][k.tr] = i.value; else delete c.tr[n][k.tr]; }); return commit(k.tr !== "p"); }
      if (k.rt) { const d = mut(), b = d.b; if (k.rt === "c") { if (i.value) b.rte = { c: i.value, r: [] }; else delete b.rte; } else { const r = (b.rte.r || []).filter(x => x.v !== k.v); if (i.value.trim()) r.push({ v: k.v, a: i.value.trim() }); b.rte.r = r; } return commit(k.rt === "c"); }
      if (k.borne) { ecris("c." + k.borne, { "": "", auj: "auj", j: "+7", d: new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }[i.value]); return commit(); }
      if (k.borneJ) return commit(false);
      if (k.reprend != null) { const v = i.value; if (v) reprend(v === "@" ? lu(COPIE, null) : allureDe(lesFormulaires().find(a => a.id === v).data)); }
    }
    const regleNeuve = q => { const g = RG.genreSi((q || {}).type); return !q ? ["", "r"] : g === "coche" || g === "rempli" ? [q.id, "r"] : g === "choix" || g === "cases" ? [q.id, "=", nuM(reponses(q).filter(x => x[0] !== "#")[0] || "")] : g === "nombre" ? [q.id, ">", "0"] : [q.id, "r"]; };
    F.addEventListener("input", saisit); F.addEventListener("change", range_); haut.addEventListener("input", ev => { if (ev.target.dataset.p) saisit(ev); });
    haut.addEventListener("change", ev => { const i = ev.target; if (i.dataset.p) return range_(ev); if (i.hasAttribute("data-voir")) { voirE = i.value; if (voirE === "envoye" && ch !== "@fin") { apercu(); return; } apercu(); } if (i.hasAttribute("data-rate")) { rate = i.checked; if (pw) pw.__mepEssai = { rate }; } });
    F.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b || !lui()) { if (ev.target.closest("[data-raz]") && ev.detail === 2) { ecris(ev.target.closest("[data-raz]").dataset.raz, null); commit(); } return; }
      const k = b.dataset;
      if (k.ouvre) { if (ouverts.has(k.ouvre)) ouverts.delete(k.ouvre); else ouverts.add(k.ouvre); gouts.ouverts = [...ouverts].slice(-24); noteGouts(); peintFiche(); if (k.ouvre === "a-et" ) voirE = ouverts.has("a-et") ? gouts.etat : ""; if (k.ouvre === "a-da") voirCal(); if (/^a-/.test(k.ouvre)) { if (k.ouvre === "a-me") voirE = ouverts.has("a-me") ? "e" : ""; peintHaut(); apercu(); } const s = F.querySelector(`[data-g="${k.ouvre}"]`); if (s && ouverts.has(k.ouvre)) { const r = s.getBoundingClientRect(), t = F.getBoundingClientRect(); if (r.bottom > t.bottom) F.scrollTop += Math.min(r.top - t.top - 8, r.bottom - t.bottom + 8); } return; }
      if (k.coul) return palette(b, k.coul);
      if (k.police) { const p = k.police, de = ficheDe, c = { nom: `« ${k.nom.toLowerCase()} »`, actuelle: lis(p) || "", texte: p === "s.b.fo" ? D().bouton || "Envoyer" : "Camille Rochat", met: f => { const g = ficheDe; ficheDe = de; ecris(p, f); ficheDe = g; commit(); } }; return Polices.fenetre({ cible: c }); }
      if (k.raz1) { ecris(k.raz1, null); return commit(); }
      if (k.segs1) { ecris(k.segs1, lis(k.segs1) === k.v ? null : k.v); return commit(); }
      if (k.mot) { const h = b.parentNode.dataset.pour, i = F.querySelector(`[data-p="${h}"]`); if (!i) return; const a = i.selectionStart == null ? i.value.length : i.selectionStart, av = i.value.slice(0, a), ap = i.value.slice(i.selectionEnd == null ? a : i.selectionEnd); ecris(h, av + (av && !/\s$/.test(av) ? " " : "") + k.mot + ap); return commit(); }
      if (k.va) return choisit(k.va);
      if (k.jour) { surChamp(c => { const l = new Set(String(c.js || "") || "1234567"); if (l.has(k.jour)) l.delete(k.jour); else l.add(k.jour); if (l.size && l.size < 7) c.js = [...l].sort().join(""); else delete c.js; }); return commit(); }      // un jour de la semaine, possible ou non
      const sg = b.closest("[data-segs]");
      if (sg) { const p = sg.dataset.segs, v = k.v; if (v === "~") ecris(p, null); else ecris(p, sg.hasAttribute("data-n") && v !== "" ? (/^c\.w[tm]?$/.test(p) && v === "12" && p !== "c.wt" ? null : +v) : v, sg.hasAttribute("data-garde")); if (p === "c.wt") { const c = leChamp(ficheDe); if (c && c.wt === (+c.w || 12)) ecris("c.wt", null); } return commit(); }
      if (b.closest("[data-etat]")) { gouts.etat = voirE = k.v; noteGouts(); peintHaut(); peintFiche(); return apercu(); }
      if (k.o === "ote") { uneReponse(b, (c, l, n) => { l.splice(n, 1); poseReponses(c, l); }); return commit(); }
      if (k.o === "image") { const n = +b.closest("[data-i]").dataset.i, de = ficheDe; return choisirPhoto(src => { const c = mut().champs.find(x => x.id === de); if (c) poseOx(c, reponses(c)[n], "i", src); commit(); }); }
      if (k.si === "ote") { const n = +b.closest("[data-i]").dataset.i; surChamp(c => { c.si.r.splice(n, 1); if (!c.si.r.length) delete c.si; }); return commit(); }
      if (k.tr === "ote") { const n = +b.closest("[data-i]").dataset.i; surChamp(c => { c.tr.splice(n, 1); if (!c.tr.length) delete c.tr; }); return commit(); }
      if (k.fait) fais(k.fait, b);
    });
    F.addEventListener("dblclick", ev => { const s = ev.target.closest("[data-raz]"); if (s && lui()) { ecris(s.dataset.raz, null); commit(); } });
    F.addEventListener("keydown", ev => { const i = ev.target; if (ev.key === "Enter" && i.dataset.o === "t") { ev.preventDefault(); const n = +i.closest("[data-i]").dataset.i; finChamp(); uneReponse({ dataset: { i: n } }, (c, l) => { l.splice(n + 1, 0, libre(l)); poseReponses(c, l); }); commit(); const e = F.querySelector(`.fs-o[data-i="${n + 1}"] [data-o="t"]`); if (e) { e.focus(); e.select(); } } else if (ev.key === "Enter" && i.tagName === "INPUT" && !reste(i)) { ev.preventDefault(); const k = cleCase(i); finChamp(); const e = k && F.querySelectorAll(k.s)[k.n]; if (e) e.focus({ preventScroll: true }); } });      // « Entrée » : c'est noté, et la main reste là
    const libre = l => { let t = "Nouvelle réponse", n = 2; while (l.includes(t)) t = "Nouvelle réponse " + n++; return t; };
    F.addEventListener("paste", ev => { const i = ev.target, t = i.dataset.o === "t" && (ev.clipboardData || { getData: () => "" }).getData("text"); if (!t || !/\n/.test(t.trim())) return; ev.preventDefault(); uneReponse(i, (c, l, n) => { l.splice(n, 1, ...lignes(t)); poseReponses(c, [...new Set(l)]); }); commit(); });      // une liste collée dans une réponse : une réponse par ligne
    F.addEventListener("pointerdown", ev => {      // glisser une réponse à une autre place
      const p = ev.target.closest(".poi"); if (!p || ev.button) return; ev.preventDefault(); finChamp(); const de = +p.closest("[data-i]").dataset.i, l = () => [...F.querySelectorAll(".fs-o[data-i]")]; let va = de;
      suit_(ev, e => { const t = l(); t.forEach(x => x.classList.remove("avant", "apres")); let n = t.findIndex(x => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }); if (n < 0) n = t.length; va = n > de ? n - 1 : n; if (va !== de) (t[n] ? t[n].classList.add("avant") : t[t.length - 1].classList.add("apres")); }, bon => { l().forEach(x => x.classList.remove("avant", "apres")); if (bon && va !== de) { surChamp(c => { const r = reponses(c); r.splice(va, 0, r.splice(de, 1)[0]); poseReponses(c, r); }); commit(); } }, "grabbing");
    });
    ongs.addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; finChamp(); onglet = b.dataset.v; if (onglet !== "allure" && /^([hxpev]|cal)$/.test(voirE)) voirE = ""; else if (onglet === "allure" && ouverts.has("a-da") && aCal() && !voirE) voirE = "cal"; else if (onglet === "allure" && ouverts.has("a-et") && !voirE) voirE = gouts.etat; peintHaut(); peintFiche(true); apercu(); });
    q("[data-gauche]").addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) { gauche = b.dataset.v; if (gauche === "liste") plusApres = ""; peintListe(); } });
    q(".fs-pied").addEventListener("change", ev => { const k = ev.target.dataset.gout; if (k) { gouts[k] = ev.target.value; noteGouts(); apercu(); } });
    haut.addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; if (b.dataset.fait) return fais(b.dataset.fait, b); if (b.closest("[data-ecran]")) { ecran = b.dataset.v; finEcrit(); peintHaut(); peintListe(); apercu(); peintFiche(); } });
    scene.addEventListener("click", ev => { const f = ev.target.closest("[data-form]"), b = ev.target.closest("[data-fait]"); if (f) vise({ id: f.dataset.form }); else if (b) fais(b.dataset.fait, b); });
    scene.addEventListener("pointerdown", ev => { if (ev.target === scene && ch && !essai) choisit(""); });

    /* ---------- une couleur ---------- */
    function palette(bt, p) {
      const vieux = W.querySelector(".fs-pal"); if (vieux) { const meme = vieux.dataset.pour === p; vieux.remove(); if (meme) return; }
      const de = ficheDe, E = Dd.createElement("div"); E.className = "fs-pal"; E.dataset.pour = p; E.setAttribute("role", "dialog"); E.setAttribute("aria-label", "Une couleur");
      const vaut = () => { const g = ficheDe; ficheDe = de; const v = lis(p); ficheDe = g; return v; }, met = (v, vite) => { const g = ficheDe; ficheDe = de; ecris(p, v); ficheDe = g; if (vite) { bouge(); const b = F.querySelector(`[data-coul="${p}"] b`); if (b) b.style.background = RG.teinte(v); } else { commit(); dessine(); } };
      const dessine = () => {
        const v = vaut(), h = hexCouleur(v) || "#9781ff", a = alphaCouleur(v), l = couleurLiee(v), pt = (c, val, on, t) => `<button type="button" class="pt${on ? " on" : ""}" style="background:${esc(c)}" data-c="${esc(val)}" title="${esc(t)}" aria-label="${esc(t)}"></button>`;
        E.innerHTML = `<p>Couleurs du site</p><div>${couleursTheme().map(c => pt(c.v, ecritLiee(c.id, c.v.slice(0, 7)), l && l.id === c.id, (c.nom || c.id) + " : change avec le site")).join("")}</div><p>Palette</p><div>${COULEURS.map(c => pt(c, c, !l && v && hexCouleur(v) === c, c)).join("")}</div><p>Une autre</p><div class="lg"><input type="color" value="${h}" aria-label="Choisir une couleur"><input value="${v ? h : ""}" placeholder="#9781ff" aria-label="Son code" spellcheck="false" maxlength="9"></div><p>Opacité</p><div class="lg"><input type="range" min="0" max="100" step="1" value="${a === "" ? 100 : a}" aria-label="Opacité"><small>${a === "" ? 100 : a} %</small></div><div class="lg"><button type="button" data-pal="transparent">Aucune</button><button type="button" data-pal="">Comme au départ</button></div>`;
      };
      dessine(); W.appendChild(E); const r = bt.getBoundingClientRect(), t = W.getBoundingClientRect(); E.style.left = Math.max(6, Math.min(t.width - E.offsetWidth - 6, r.right - t.left - E.offsetWidth)) + "px"; E.style.top = Math.max(6, Math.min(t.height - E.offsetHeight - 6, r.bottom - t.top + 4)) + "px";
      const avec = h => { const a = alphaCouleur(vaut()); return a === "" ? h : avecAlpha(h, a) || h; };
      E.addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; if (b.dataset.c) { if (couleurLiee(b.dataset.c)) fixeTheme(); met(avec(b.dataset.c)); } else if (b.dataset.pal != null) met(b.dataset.pal || null); });
      E.addEventListener("input", ev => { const i = ev.target; if (i.type === "color") met(avec(i.value), true); else if (i.type === "range") { const v = vaut() || "#9781ff", n = avecAlpha(v === "transparent" ? "#000000" : v, +i.value); i.nextElementSibling.textContent = i.value + " %"; if (n) met(n, true); } });
      E.addEventListener("change", ev => { const i = ev.target; if (i.type === "color" || i.type === "range") { commit(); dessine(); } else { let v = i.value.trim().toLowerCase(); if (v && v[0] !== "#") v = "#" + v; if (/^#[0-9a-f]{3}$/.test(v)) v = "#" + [...v.slice(1)].map(x => x + x).join(""); if (!v || HEX.test(v)) met(v.length > 7 ? v : v ? avec(v) : null); else dessine(); } });
      E.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Escape") E.remove(); if (ev.key === "Enter" && !ev.target.type.match(/button/)) { ev.preventDefault(); ev.target.blur(); } });
    }
    W.addEventListener("pointerdown", ev => { appuye = true; const E = W.querySelector(".fs-pal"); if (E && !E.contains(ev.target) && !ev.target.closest("[data-coul]")) { const a = Dd.activeElement; if (a && E.contains(a)) a.blur(); E.remove(); } }, true);
    const lache = () => setTimeout(() => { appuye = false; if (aPeindre && !fini) peintFiche(aPeindre === "haut"); }, 0); W.addEventListener("click", () => { appuye = false; }, true);      // le clic arrive : ce qu'il fait peut repeindre
    Fn.addEventListener("pointerup", lache, true); Fn.addEventListener("pointercancel", lache, true);

    /* ---------- les styles et les modèles ---------- */
    const allureDe = d => { const e = d.fx ? d : Formu.prepare(copie(d)), r = { s: copie(e.s || {}) }; LOOK.forEach(k => { if (e[k] != null) r[k] = copie([e[k]])[0]; }); return r; };
    function reprend(a) { if (!a) return; polices_(a); change(d => { LOOK.forEach(k => { delete d[k]; if (a[k] != null) d[k] = a[k]; }); d.s = copie(a.s || {}); accentsTheme(d); }); }
    const polices_ = a => { const s = a.s || {}; [s.ff, s.lf, s.tf, (s.b || {}).fo].filter(Boolean).forEach(f => { try { mbPolicesDe([{ font: f }]); } catch (e) {} }); };      // les polices d'un style tout fait entrent dans le site
    function ambiance(ou_) {           // de quoi accorder un modèle ou un style à l'endroit de la page où il se pose
      const K = contexte(ou_, true), h = (/^#/.test(K.fond) ? K.fond : hexRgb(K.fond)) || "#ffffff", a = themeCourant().couleurs.find(x => x.id === "c3"), c = hexCouleur(a && a.v) || "#9781ff"; return { fond: K.fond, hex: h.slice(0, 7), sombre: Formu.clarte(h) < 0.5, coul: K.coul, acc: c };
    }
    const ambianceNeuve = () => { let s = null; try { s = section(420); } catch (e) {} return ambiance(s || doc.body); };
    const miens = () => lu(MIENS, []).filter(x => x && x.a).map(x => ({ id: "m-" + x.nom, nom: x.nom, mien: 1, fait: () => copie(x.a) }));
    const petitForm = a => Object.assign({ champs: [{ id: "c1", type: "texte", l: "Nom", ph: "Camille" }, { id: "c2", type: "coche", l: "D'accord", val: "1" }], bouton: "Envoyer", fx: 1, b: {} }, a);
    let rang = null;                   // la petite vitrine du volet : faite une fois, reposée à chaque fois que le volet se repeint
    function vitrineStyles(h) {
      const K = ambiance(), l = miens().concat(FormuModeles.STYLES), cle = JSON.stringify([K, lu(MIENS, [])]);
      if (!rang || rang.cle !== cle) { const e = Dd.createElement("div"); h.appendChild(e); rang = { cle, e, x: 0 }; rang.v = FormuModeles.vitrine(e, l.map(x => ({ x, nom: x.nom, d: petitForm(x.fait(K)) })), Object.assign({ larg: 250, ligne: 1 }, K), t => reprend(t.x.fait(K))).shadowRoot.querySelector(".v"); rang.v.addEventListener("scroll", () => { if (rang.v.isConnected) rang.x = rang.v.scrollLeft; }); }
      else { const x = rang.x; h.appendChild(rang.e); rang.v.scrollLeft = x; }
    }
    function tiroir(genre) {
      const vieux = W.querySelector(".fs-tiroir"); if (vieux) vieux.remove(); finChamp(); finEcrit(); const a = lui(), neuf = genre === "neuf", styles = genre === "styles", T = Dd.createElement("div"); T.className = "fs-tiroir"; T.dataset.genre = genre;
      T.innerHTML = `<header><div><h4>${styles ? "Styles tout faits" : neuf ? "Nouveau formulaire" : "Modèles de formulaires"}</h4><p>${styles ? "L'allure change, les champs et leurs réglages restent." : neuf ? "Partir d'un modèle ou d'une page blanche : tout se change ensuite." : "Les champs et le comportement du modèle remplacent ceux du formulaire ; ⌘Z les remet."}</p></div>${styles || neuf || !a ? "" : `<label><input type="checkbox" checked data-garde-allure> Garder l'allure du mien</label>`}<button type="button" data-ferme title="Fermer" aria-label="Fermer">✕</button></header><div></div>`;
      W.appendChild(T); const K = a && !neuf ? ambiance() : ambianceNeuve(), z = T.lastElementChild, ferme = () => { T.remove(); scene.focus({ preventScroll: true }); };
      T.querySelector("[data-ferme]").onclick = ferme; T.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Escape") ferme(); });
      if (styles) { const mont = () => { const l = miens().concat(FormuModeles.STYLES); FormuModeles.vitrine(z, l.map(x => ({ x, nom: x.nom, mien: x.mien, d: petitForm(x.fait(K)) })), Object.assign({ larg: 300, min: 220 }, K), t => { ferme(); reprend(t.x.fait(K)); }, t => { garde(MIENS, lu(MIENS, []).filter(y => y.nom !== t.nom)); mont(); }); }; mont(); T.querySelector("[data-ferme]").focus({ preventScroll: true }); return; }
      const al = () => { const c = T.querySelector("[data-garde-allure]"); return a && !neuf && c && c.checked ? allureDe(a.data) : null; }, mont = () => { const g = al(); FormuModeles.vitrine(z, FormuModeles.DEPARTS.map(x => { const d = x.fait(K); return { x, nom: x.nom, dit: x.dit, w: Math.max(460, x.w || 0), d: Object.assign({ fx: 1 }, d, g || {}, g ? { s: g.s } : {}) }; }), Object.assign({ larg: 460, min: 250, haut: 300 }, K), t => { ferme(); if (neuf || !lui()) nouveau(t.x, K); else pose(t.x, K, al); }); };
      const c = T.querySelector("[data-garde-allure]"); if (c) c.onchange = mont; mont(); T.querySelector("button").focus({ preventScroll: true });
    }
    function pose(m, K, al) { const g = lui() && al ? al() : null; change(d => { const n = m.fait(K), vient = { mail: d.mail, envoi: d.envoi, service: d.service, nom: d.nom }; Object.keys(d).forEach(k => delete d[k]); Object.assign(d, { fx: 1, s: {}, b: {} }, n); Object.keys(vient).forEach(k => { if (vient[k]) d[k] = vient[k]; }); if (g) { LOOK.forEach(k => { delete d[k]; if (g[k] != null) d[k] = g[k]; }); d.s = g.s; } accentsTheme(d); }); polices_(D()); ch = ""; memo.pas = 0; voirE = ""; onglet = "champ"; peintTout(); }
    function nouveau(m, K) {
      const d = Object.assign({ fx: 1, s: {}, b: {} }, m.fait(K)); if (!d.nom) d.nom = m.nom; polices_(d); ajoute("formulaire", d, m.w || 480, m.h || 420, { nom: m.nom }); const a = (P.aj || []).find(x => cleAjout(x) === sel); if (!a) return; idF = a.id; ch = ""; memo.pas = 0; voirE = ""; onglet = "champ"; sig = signe(); peintTout(); parle("Ajouté à la page. Il se place et s'élargit dans la page, comme un autre objet.", 7000);
    }
    const sansMail = () => scene.querySelectorAll(".fs-mail").forEach(m => m.remove());
    function mailRempli(id, vals) {    // un modèle de mail (mails.js), rempli avec ce qui vient d'être écrit ; ce qui manque reste vide, comme dans le script. null : pas de modèle
      if (!id || typeof mailsRempli !== "function") return null; const vide = {}; try { Object.keys(MailsModeles.exemple("form")).forEach(k => { vide[k] = ""; }); return mailsRempli(id, Object.assign(vide, vals)); } catch (e) { return null; }
    }
    const cadreMail = m => `<iframe class="fs-mail-vrai" sandbox="allow-same-origin" title="Le mail" srcdoc="${esc(m.html)}"></iframe>`;
    const poseCadres = () => scene.querySelectorAll(".fs-mail-vrai").forEach(f => { const h = () => { try { f.style.height = Math.min(900, f.contentDocument.documentElement.scrollHeight) + "px"; } catch (e) {} }; f.addEventListener("load", h); setTimeout(h, 250); setTimeout(h, 1200); });
    const nomSite = () => (typeof MailsModeles === "object" && MailsModeles.identite().nom) || location.hostname;
    async function mailRecu(l) {       // en essayant : le mail qui serait arrivé, et la réponse au visiteur
      sansMail(); const la = form, v = form.__mxEnvoi || {}, d = D(); if (d.b && (d.b.arm || d.b.rem) && typeof MailsModeles === "object") { await Promise.all([MailsModeles.lisIdentite(), Polices.charge()]).catch(() => {}); if (fini || !essai || form !== la) return; sansMail(); }
      const service = d.envoi === "service", autre = Formu.ENVOIS[d.envoi], qui = service ? "le service d'envoi" : v.a || mailSite() || "(adresse à régler)", pr = (l.find(x => /^(votre |ton )?pr[ée]noms?(?![a-zà-ÿ])/i.test(x[0])) || [])[1], no = (l.find(x => /^(votre |ton )?(noms?|name)(?![a-zà-ÿ])/i.test(x[0])) || [])[1], nom = pr && no && !no.toLowerCase().includes(pr.toLowerCase()) ? pr + " " + no : no || pr || v.visiteur;
      const vis = (d.b || {}).ar && !service && !autre && v.visiteur ? reponseVue(d, l, v) : "", page_ = (v.page || location.href).split(/[?#]/)[0];
      const plein = !service && !autre && envoiSite() ? mailRempli((d.b || {}).rem, Object.assign(Object.fromEntries(l.slice().reverse().map(x => [x[0], x[1]])), { prenom: pr || no || "", nom: no || pr || "", mail: v.visiteur || "", formulaire: d.nom || "Contact", site: nomSite(), page: page_, reponses: l.map(x => ({ champ: x[0], valeur: x[1] })) })) : null;
      scene.insertAdjacentHTML("beforeend", `<div class="fs-mail"><h4>${esc(plein && plein.objet && /\{\{/.test((MailsModeles.lit(d.b.rem) || {}).objet || "") ? plein.objet : (v.objet || "Message depuis le site") + (nom && !/\{/.test(d.objet || "") ? " : " + nom : ""))}</h4><p>${autre ? esc(autre.nom) : (envoiSite() || service ? "Arriverait à " : "Le logiciel de mail du visiteur s'ouvrirait avec ce message, pour ") + esc(qui)}${(v.fichiers || []).length ? " · " + v.fichiers.length + " fichier" + (v.fichiers.length > 1 ? "s" : "") + (envoiSite() || service ? " en pièce jointe" : " à joindre soi-même") : ""}</p>${plein ? cadreMail(plein) : `<dl>${l.map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>`}</div>${vis}`); poseCadres();
    }
    function reponseVue(d, l, v) {     // la réponse au visiteur, comme la fait le script (repond_, dans envoi-formulaires.js)
      const b = d.b, cle = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim(), C = (JSON.parse(form.dataset.fx || "{}") || {}).c || {}, sur = x => { x = String(x || "").replace(/\s+/g, " ").trim(); return /^[\p{L}\p{M}][\p{L}\p{M} .'’-]{0,39}$/u.test(x) && !/\.\S/.test(x) && x.split(" ").length <= 4 ? x : ""; };
      const cherche = r => (l.find(x => r.test(x[0])) || [])[1], pr = cherche(/^(votre |ton )?pr[ée]noms?(?![a-zà-ÿ])/i), no = cherche(/^(votre |ton )?(noms?|name)(?![a-zà-ÿ])/i), vals = { prenom: sur(pr || no), nom: sur(no || pr), mail: v.visiteur, "e-mail": v.visiteur, formulaire: d.nom || "", site: nomSite() };
      const sures = Object.keys(v.bruts || {}).map(id => { const c = C[id] || {}; return [c.n, /^(choix|radio|cases|images)$/.test(c.t) ? [].concat(v.bruts[id]).join(", ") : (l.find(x => x[0] === c.n) || [])[1]]; }).filter(x => x[0] && x[1]); sures.forEach(r => { const k = cle(r[0]); if (!vals[k]) vals[k] = r[1]; });
      const pose = t => String(t || "").replace(/([ \u00a0]*)\{([^{}\n]{1,80})\}/g, (m, av, k) => { const x = vals[cle(k)]; return x ? av + x : ""; }).trim(), modele = mailRempli(b.arm, Object.assign({}, vals, { reponses: sures.map(x => ({ champ: x[0], valeur: x[1] })) }));
      return `<div class="fs-mail"><h4>${modele ? esc(modele.objet || "Votre message est bien arrivé") : esc(pose(b.aro) || "Votre message est bien arrivé")}</h4><p>${envoiSite() ? "Répondrait à " : "Répondrait, une fois la réception par mail réglée, à "}${esc(v.visiteur)}</p>${modele ? cadreMail(modele) : `<div style="white-space:pre-line">${esc(pose(b.art) || "Merci, votre message est bien arrivé.")}</div>${b.arr && sures.length ? `<dl style="margin-top:12px">${sures.map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>` : ""}`}</div>`;
    }

    async function modeleMail(k) {     // un modèle de mail (module des mails, s'il est là) : arm, la réponse au visiteur ; rem, le mail reçu
      if (typeof mailsChoisit !== "function") return; const de = idF, l = champs().filter(c => !MUETS.test(c.type) && !/^(robot|cache)$/.test(c.type) && (k === "rem" || /^(choix|radio|cases|images|note|echelle|nombre|compteur|curseur|total|date|dateheure|heure|periode)$/.test(c.type))).map(c => nuM(c.nomm || c.l || c.ph || "")).filter(Boolean);
      const id = await mailsChoisit({ pour: "form", id: (D().b || {})[k] || "", variables: ["prenom", "nom", "formulaire", "site"].concat(k === "rem" ? ["mail", "page"] : [], l, ["reponses"]) }); if (id == null || fini || idF !== de || !lui()) return; ecris("b." + k, id || null); commit();
    }
    function verifieScript() {         // un script Google d'avant ne connaît ni les fichiers joints ni la réponse au visiteur : on le demande une fois, quand le formulaire en a besoin
      const u = envoiSite(), d = lui() && D(); if (!u || !d || u === scriptVu || navigator.onLine === false || !((d.b || {}).ar || (d.champs || []).some(c => c.type === "fichier"))) return; scriptVu = u;
      EnvoiFormulaires.verifie(u, []).then(r => { const v = r.etat === "ancien"; if (!fini && v !== vieuxScript) { vieuxScript = v; peintFiche(); } }).catch(() => {});
    }

    /* ---------- les gestes des boutons ---------- */
    const FAITS = {
      annule: () => { finChamp(); finEcrit(); Fil.annule(); }, retablis: () => Fil.retablit(),      // le fil des actions de tout le site (fil.js)
      essai: () => { finChamp(); finEcrit(); essai = !essai; rate = false; voirE = ""; htmlVu = ""; memo = { pas: 0 }; sansMail(); peintTout(); if (essai && form) { const i = form.querySelector(".mepw-i,.mepw-xi"); if (i) { I.focus(); i.focus({ preventScroll: true }); } } else scene.focus({ preventScroll: true }); },
      rejoue: () => { htmlVu = ""; memo = { pas: 0 }; sansMail(); apercu(); },
      modeles: () => tiroir("modeles"), neuf: () => tiroir("neuf"), styles: () => tiroir("styles"), reserve: () => { gauche = "reserve"; peintListe(); },
      copie: () => double(ficheDe), ote: () => retire(ficheDe),
      tirage: () => change(d => { d.s.fs = (d.s.fs || 1) + 1; }), tirageB: () => change(d => { d.s.b = d.s.b || {}; d.s.b.gr = (d.s.b.gr || (d.s.fs || 1) + 9) + 1; }),
      repPlus: () => { uneReponse({ dataset: {} }, (c, l) => { l.push(libre(l)); poseReponses(c, l); }); commit(); const l = F.querySelectorAll('.fs-o [data-o="t"]'), e = l[l.length - 1]; if (e) { e.focus(); e.select(); } },
      repPrix: () => { ouverts.add("prix"); peintFiche(); const e = F.querySelector('[data-o="p"]'); if (e) e.focus(); }, repAide: () => { ouverts.add("aides"); peintFiche(); const e = F.querySelector('[data-o="a"]'); if (e) e.focus(); },
      repImages: () => { const de = ficheDe, c = leChamp(de); if (!c) return; choisirPhoto(srcs => { const x = mut().champs.find(y => y.id === de), l = reponses(x).filter(y => y[0] !== "#"); [].concat(srcs).forEach((s, i) => { if (l[i]) poseOx(x, l[i], "i", s); }); if (x.type !== "images") { x.pl = x.type === "cases" ? 1 : undefined; if (!x.pl) delete x.pl; x.type = "images"; delete x.st; } commit(); }, true); parle("Choisir une image par réponse, dans l'ordre."); },
      repColle: () => { const c = leChamp(ficheDe), de = ficheDe, E = Dd.createElement("div"); E.className = "fs-pal"; E.style.cssText = "width:290px;right:20px;top:120px"; E.innerHTML = `<p>Une réponse par ligne</p><textarea rows="9">${esc(reponses(c).join("\n"))}</textarea><div class="lg" style="margin-top:8px"><button type="button" class="fort">Remplacer la liste</button><button type="button">Annuler</button></div>`; W.appendChild(E); const t = E.querySelector("textarea"); t.focus(); t.select(); E.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Escape") E.remove(); }); E.addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; if (b.className) { const x = mut().champs.find(y => y.id === de); if (x) { poseReponses(x, [...new Set(lignes(t.value))]); commit(); } } E.remove(); }); },
      siPlus: () => { surChamp(c => { const q = leChamp((c.si.r[c.si.r.length - 1] || [])[0]); c.si.r.push(regleNeuve(q || champs().find(x => x.id !== c.id && !MUETS.test(x.type)))); }); commit(); },
      trPlus: () => { surChamp(c => { const l = champs().filter(x => x.id !== c.id && /^(nombre|compteur|curseur|coche|inter|radio|choix|cases|images)$/.test(x.type)), pris = new Set((c.tr || []).map(x => x.c)), q = l.find(x => !pris.has(x.id)) || l[0]; (c.tr = c.tr || []).push(q ? { c: q.id } : {}); }); commit(); },
      luiRien: () => { ecris("c.a", null); commit(); }, reception: () => { scriptVu = ""; fenetreSite("contact"); }, mailPlus: () => ajouteChamp("email"),
      mailAr: () => modeleMail("arm"), mailArOte: () => { ecris("b.arm", null); commit(); }, mailRecu: () => modeleMail("rem"), mailRecuOte: () => { ecris("b.rem", null); commit(); },
      etapePlus: () => ajouteChamp("etape", (l => l.length ? { id: l[l.length - 1].id, sens: "apres" } : null)(champs())), robotPlus: () => ajouteChamp("robot", (l => l.length ? { id: l[l.length - 1].id, sens: "apres" } : null)(champs())),
      fete: () => { if (!form) return; const s = (D().b || {}).fete; htmlVu = ""; const avant = essai; essai = true; apercu(); const f = form; essai = avant; if (f.__mxFete) f.__mxFete(s); setTimeout(() => { if (!fini && !essai) { htmlVu = ""; apercu(); } }, 2600); },
      allureGarde: () => { const E = Dd.createElement("div"), l = lu(MIENS, []); E.className = "fs-pal"; E.style.cssText = "right:20px;top:90px"; E.innerHTML = `<p>Le nom de ce style</p><div class="lg"><input maxlength="30" value="Mon style${l.length ? " " + (l.length + 1) : ""}"><button type="button" class="fort">Garder</button></div><p>Il se retrouve dans « Styles tout faits », dans tous vos sites sur cet ordinateur.</p>`; W.appendChild(E); const i = E.querySelector("input"); i.focus(); i.select(); const ok = () => { const nom = i.value.trim() || "Mon style"; garde(MIENS, l.filter(x => x.nom !== nom).concat({ nom, a: allureDe(lui().data) })); E.remove(); peintFiche(); parle(`« ${nom} » est gardé.`); }; E.querySelector("button").onclick = ok; E.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Enter") ok(); if (ev.key === "Escape") E.remove(); }); },
      allureCopie: () => { garde(COPIE, allureDe(lui().data)); peintFiche(); parle("Allure copiée : dans un autre formulaire, « Reprendre l'allure de… »."); }, allureRien: () => change(d => { LOOK.forEach(k => delete d[k]); d.s = {}; }),
    };
    function fais(k, b) { if (FAITS[k]) FAITS[k](b); }

    /* ---------- le clavier ---------- */
    W.addEventListener("keydown", ev => {
      const t = ev.target, ecrire = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(range|checkbox|radio|color)$/.test(t.type), cmd = ev.metaKey || ev.ctrlKey, k = (ev.key || "").toLowerCase(), fait = f => { ev.preventDefault(); f(); };
      if (cmd && k === "s") return fait(() => { finChamp(); finEcrit(); laPage(); enregistre(); });
      if (ecrire) return; if (cmd && k === "z") return fait(() => fais(ev.shiftKey ? "retablis" : "annule"));
      if (!lui()) return; if (k === "escape") return fait(() => { const E = W.querySelector(".fs-pal"); if (E) E.remove(); else if (essai) fais("essai"); else if (ch) choisit(""); });
      if (essai || t.closest(".fs-fiche,.fs-haut,.fs-pied")) return; const l = champs().map(c => c.id).concat("@bouton", "@fin"), i = l.indexOf(ch), c = leChamp(ch);
      if (ev.altKey && c && /^arrow(up|down|left|right)$/.test(k)) return fait(() => pousse(ch, /up|left/.test(k) ? -1 : 1));
      if (!cmd && /^arrow(up|down)$/.test(k)) return fait(() => choisit(l[Math.max(0, Math.min(l.length - 1, i < 0 ? 0 : i + (k === "arrowup" ? -1 : 1)))]));
      if (c && cmd && k === "d") return fait(() => double(ch)); if (c && (k === "backspace" || k === "delete")) return fait(() => retire(ch));
      if (k === "enter" && ch && ch[0] !== "@") return fait(() => { const e = ou(ch), z = e && (e.querySelector(".mepw-lab,.mepw-ti,.mepw-pa,.mepw-xseul .mepw-xt,.mepw-pas-t,.mepw-tot>span") || e.querySelector(".mepw-cx")); if (z) ecritIci(z, ch); });
    });

    /* ---------- suivre la page ---------- */
    function vise(o) {
      const l = lesFormulaires(), s = sel && l.find(a => cleAjout(a) === sel); let id = o.id || (o.neuf ? "" : (s || (idF && l.find(a => a.id === idF)) || (l.length === 1 && l[0]) || {}).id) || "";
      if (id !== idF) { finEcrit(true); idF = id; ch = ""; memo = { pas: 0 }; voirE = ""; essai = false; gauche = "liste"; plusApres = ""; }
      if (o.onglet) onglet = o.onglet; if (o.champ) ch = o.champ === true ? (champs()[0] || {}).id || "" : o.champ; if (ch && ch[0] !== "@" && !leChamp(ch)) ch = ""; const T = W.querySelector(".fs-tiroir"); if (T && !o.neuf) T.remove();
      sig = signe(); etroit(); peintTout(); if (o.neuf || (!id && !l.length)) tiroir("neuf"); else if (id && !champs().length) tiroir("modeles");
    }
    function suit() {                  // la page a changé ailleurs : un autre formulaire choisi, une annulation, un réglage du volet
      if (fini) return; const s = sel && lesFormulaires().find(a => cleAjout(a) === sel); if (s && s.id !== idF && !essai) return vise({ id: s.id });
      const z = signe(); if (z === sig) return; sig = z; if (idF && !lui()) { idF = ""; ch = ""; essai = false; } if (ch && ch[0] !== "@" && !leChamp(ch)) ch = ""; finEcrit(); peintTout();
    }
    const etroit = () => W.classList.toggle("etroit", W.clientWidth < 820);
    const Ro = new Fn.ResizeObserver(() => { if (!fini) { etroit(); mesure(); } }); Ro.observe(scene); Ro.observe(W);
    q('[data-gout="fond"]').value = gouts.fond; q('[data-gout="zoom"]').value = gouts.zoom;
    R.addEventListener("atelier-ferme", () => { if (fini) return; if (ecrit) ecrit.fin(); laPage(); fini = true; clearTimeout(minuteur); clearTimeout(parle.t); Ro.disconnect(); if (oeil) oeil.disconnect(); Fn.removeEventListener("pointerup", lache, true); Fn.removeEventListener("pointercancel", lache, true); Dd.removeEventListener("pointerdown", noteMain, true); if (ici && ici.R === R) ici = null; });
    return { R, W, vise, suit, choisit, fais, ajouteChamp, ajouteBloc, retire, deplace, pousse, double, ecris: (p, v, tel) => { ficheDe = ch && ch[0] !== "@" ? ch : ""; ecris(p, v, tel); commit(); }, lis: p => { ficheDe = ch && ch[0] !== "@" ? ch : ""; return lis(p); }, onglet: vaOnglet, tiroir, reprend, pose: (id, g) => pose(FormuModeles.DEPARTS.find(x => x.id === id), ambiance(), g ? () => allureDe(lui().data) : null), nouveau: id => nouveau(FormuModeles.DEPARTS.find(x => x.id === id), ambianceNeuve()), styles: () => FormuModeles.STYLES.map(x => x.id), style: id => reprend(FormuModeles.style(id, ambiance())),
      vue: o => { if (o.ecran) ecran = o.ecran; if (o.voir != null) voirE = o.voir; if (o.gauche) gauche = o.gauche; peintTout(); }, etat: () => ({ id: idF, ch, onglet, ecran, voirE, essai, ech, form, pd, d: D(), pas: memo.pas }) };
  }

  /* dans le volet de droite de l'appli : de quoi ouvrir la fenêtre, et y aller droit sur un champ */
  function volet(d) {
    const fx = Formu.est(d), L = (d.champs || []).filter(Boolean);
    return `<div class="fs-ouvre"><button data-act="formOuvre" class="fort">✎ Ouvrir le créateur…</button></div>` + (fx ? `<div class="fs-rang">${[["allure", "Allure"], ["comp", "Comportement"]].map(x => `<button data-act="formOuvre" data-onglet="${x[0]}">${x[1]}</button>`).join("")}</div><div class="fs-rang">${L.map(c => `<button data-act="formOuvre" data-champ="${esc(c.id)}" title="${esc((SORTES[c.type] || SORTES.texte)[0])}">${esc(RG.nomChamp(c))}</button>`).join("")}</div>`
      : `<p class="petit">Y dessiner les champs, les cases et le bouton, et choisir comment le formulaire se comporte : étapes, conditions, calcul d'un total, message après l'envoi…</p>`
        + (L.some(c => Formu.EST_DATE.test(c.type)) ? `<div class="fs-ouvre"><button data-act="formDates">Des dates plus pratiques</button></div><p class="petit">Une date de naissance se choisit alors dans trois listes, une autre dans un calendrier où l'on va droit au mois et à l'année.</p>` : ""));
  }
  FAITS_ELEMENTS.formDates = () => { const a = ajout(); if (!a || a.type !== "formulaire") return; Formu.prepare(a.data); finListe(); dit("Dates changées : « Ouvrir le créateur… » a les autres façons de les choisir"); };
  FAITS_ELEMENTS.formOuvre = ev => { const b = ev.currentTarget && ev.currentTarget.dataset ? ev.currentTarget : ev.target.closest("[data-act]"), k = b.dataset, a = ajout(); ouvre({ id: a && a.id, onglet: k.onglet || (k.champ ? "champ" : undefined), champ: k.champ }); };

  const ouverte = () => ici, suit = () => { if (ici) ici.suit(); };
  return { ouvre, suit, ouverte, volet, LOOK, nomForm };
})();
