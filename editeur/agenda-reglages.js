/* Origami Atelier : le volet de droite d'un agenda (elements-agenda.js). Trois groupes, sous l'icône « Contenu » :
   - Dates : d'où elles viennent (écrites ici, ou l'agenda du site), leur liste, lesquelles se montrent ;
   - Mise en page : un autre modèle pour les mêmes dates, la mise en page, puis ce qui se voit, la date, les titres, les images, les cartes ou
     les traits, le bouton et les états, le rangement par mois ou par ville. Ne se montre que ce qui a un sens pour la mise en page choisie ;
   - Pour le visiteur : trier, un calendrier, ce qui se passe au survol, la langue et les mots.
   Dans la page, un titre s'écrit d'un double-clic ; un double-clic ailleurs dans une date la déplie ici (ELEMENTS.agenda.ouvre). */
"use strict";
/* Ce qui est du contenu : un autre modèle ne le change pas. Le reste est son dessin. */
const AGENDA_GARDE = ["source", "items", "ag", "ev", "q", "n", "plus", "tri", "vide", "lg", "lib", "sur", "suit"];
/* Réglé pour une mise en page : n'a plus de sens dans une autre (les couleurs, les polices, le tri et le calendrier, eux, restent). */
const AGENDA_TAILLES = ["cols", "colst", "colsm", "mil", "gap", "il", "img", "ratio", "prem", "dp", "alt", "nav", "deco", "pen", "coupe", "tt", "ttm", "tl", "fd", "dj", "dm", "dt", "dtm", "df", "dr", "pad", "so", "ax", "hm", "xt", "vo", "ls", "lt"];
const AGENDA_VUES = [["Listes", ["lignes", "table", "gros", "plis", "tournee", "departs", "texte"]], ["Cartes et billets", ["billets", "cartes", "affiches", "feuilles", "tampons", "pastilles"]], ["Frises", ["frise", "horizon", "serpent"]], ["Une date, ou un bandeau", ["une", "defile"]]];
const agendaDuSite = () => typeof agendaDates === "function";
const agendaVivantes = () => agendaDuSite() ? agendaDates().filter(x => x && x.d && !x.cache) : [];
const agendaAujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const agendaJour = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const agendaPasse = x => !!(x && x.d) && (x.d2 && x.d2 > x.d ? x.d2 : x.d) < agendaAujourdhui();
const agendaCourt = x => x && x.d ? `${x.d.slice(8, 10)}.${x.d.slice(5, 7)}${x.d.slice(0, 4) === agendaAujourdhui().slice(0, 4) ? "" : "." + x.d.slice(2, 4)}` : "sans date";
/* Des lignes collées d'un tableau ou d'un message : une date par ligne, le reste dans l'ordre (titre, lieu, ville), l'heure et l'adresse où qu'elles soient. */
function agendaLit(texte) {
  const sans = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), mois = {}, r = [];
  Object.values(AGENDA.LG).forEach(L => [L.m, L.mc].forEach(l => l.forEach((m, i) => { mois[sans(m).replace(/\.$/, "")] = i + 1; })));
  const an = new Date().getFullYear(), date = (j, m, a) => { if (!(m >= 1 && m <= 12 && j >= 1 && j <= 31)) return ""; const plein = a ? (a < 100 ? 2000 + a : a) : an, d = `${plein}-${String(m).padStart(2, "0")}-${String(j).padStart(2, "0")}`; return !a && d < agendaAujourdhui() ? `${plein + 1}${d.slice(4)}` : d; };      // sans année : la prochaine fois
  String(texte || "").split(/\r?\n/).forEach(ligne => {
    if (!ligne.trim()) return;
    const x = {}; let t = ligne.replace(/https?:\/\/[^\s;|\t]+/i, u => { x.resa = u.replace(/[),.]+$/, ""); return " "; });
    t = t.replace(/\b(\d{4})-(\d\d)-(\d\d)\b/, (m, a, b, c) => { x.d = date(+c, +b, +a); return x.d ? "" : m; });
    if (!x.d) t = t.replace(/(?:\b[a-zà-ÿ]{2,9}\.?\s+)?\b(\d{1,2})\s*[./]\s*(\d{1,2})(?:\s*[./]\s*(\d{4}|\d{2}))?(?!\d)/i, (m, j, mm, a) => { x.d = date(+j, +mm, +a || 0); return x.d ? "" : m; });
    if (!x.d) t = t.replace(/(?:\b[a-zà-ÿ]{2,9}\.?\s+)?\b(\d{1,2})(?:er)?\.?\s+([a-zà-ÿ]{3,10})\.?(?:\s+(\d{4}))?/i, (m, j, mm, a) => { const k = mois[sans(mm)]; if (!k) return m; x.d = date(+j, k, +a || 0); return x.d ? "" : m; });
    t = t.replace(/\b([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)?(?!\d)/i, (m, h, mn) => { x.h = `${h.padStart(2, "0")}:${mn || "00"}`; return " "; });
    const l = t.split(/\t|;|\||\s[–—-]\s|,(?=\s)|\s{3,}/).map(s => s.replace(/^[\s,;:–—-]+|[\s,;:–—-]+$/g, "")).filter(Boolean);
    if (!x.d || (!l.length && !x.h)) return;
    ["t", "lieu", "ville"].forEach((k, i) => { if (l[i]) x[k] = l[i]; }); if (l.length > 3) x.st = l.slice(3).join(", ");
    r.push(Object.assign({ id: nouvelId() }, x));
  });
  return r;
}
/* Un modèle d'agenda donné à un agenda déjà là : il en prend le dessin et garde ses dates. */
function agendaPrend(id) {
  const m = MODELES[id], a = ajout(); if (!m || !m.agenda || !a || a.type !== "agenda") return;
  const neuf = accentsTheme(copie(m.agenda())), d = a.data, garde = {}, it = item(true), g = geo(true); AGENDA_GARDE.forEach(k => { if (d[k] !== undefined) garde[k] = d[k]; });
  if (d.fl && Object.keys(d.fl).some(k => d.fl[k])) garde.fl = d.fl;
  Object.keys(d).forEach(k => delete d[k]); AGENDA_GARDE.forEach(k => delete neuf[k]); Object.assign(d, neuf, garde, { mod: id }); Lisible.objet("agenda", d, it.c, sel); mbPolicesDe([{ font: d.tfo }, { font: d.dfo }]);
  if (g.fs && m.fsAgenda) g.fs = m.fsAgenda; finListe(); dit(`« ${m.nom} » : les mêmes dates, dessinées autrement`);
}
/* La date dépliée dans le volet se voit dans la page : elle y est entourée, et montrée même si « Voir plus » la cachait (agenda-vit.js). */
function datesMontrees() {
  if (!doc) return;
  const a = sels.length === 1 ? ajout() : null, e = a && a.type === "agenda" && a.data.source !== "site" ? trouve(sel) : null, i = e ? ouverts[sel + "|items"] : null;
  doc.querySelectorAll("mep-a .mepw-agd").forEach(r => {
    const h = r.closest("mep-a"), t = h.__mwEtat || (h.__mwEtat = {}), v = h === e && i != null ? i : null; if ((t.ici == null ? null : t.ici) === v) return;
    t.ici = v; if (r.__mwIci) r.__mwIci(); const li = v != null && r.querySelector(".mepw-ici"); if (li) { const q = li.getBoundingClientRect(); if (q.bottom < 40 || q.top > win.innerHeight - 40) li.scrollIntoView({ block: "center" }); }
  });
}
/* Ce qui doit se lire quand un modèle prend les couleurs du site (lisibles.js) : textes, accent, boutons, chacun sur ce qu'il a dessous. */
ELEMENTS.agenda.lisible = (d, c, L) => {
  const A = "#9781ff", essais = ["#ed11ff", "#281467", "#9781ff"], voile = d.vue === "affiches" || d.vue === "une" && d.deco === "affiche", f = L.f || L.page;
  if (voile && d.vc && L.perdu("#ffffff", L.dessous(d.vc, f), 3)) d.vc = "#0b0a10";      // un voile devenu clair n'assombrit plus les photos : le blanc ne s'y lirait pas
  const pose = d.fond && d.fond !== "transparent" && !voile, g = voile ? L.dessous(d.vc || "#0b0a10", f) : d.vue === "departs" ? null : pose ? L.dessous(d.fond, f) : f, moi = { t: c.color || "var(--mep-c2,#ffffff)" };
  if (!voile && L.corrige(moi, "t", f, 3)) c.color = moi.t;
  if (!g) return;
  if (pose) { if (d.couleur) L.corrige(d, "couleur", g, 3); else { const v = { t: c.color || "var(--mep-c2,#ffffff)" }; if (L.corrige(v, "t", g, 3)) d.couleur = v.t; } } else if (d.couleur && !voile) L.corrige(d, "couleur", f, 2.5);
  const a = { v: d.ca || A }; if ((!voile || d.ca) && L.corrige(a, "v", g, 2.2, essais)) d.ca = a.v;
  ["kc", "tc", "df"].forEach(k => L.corrige(d, k, g, k === "df" ? 1.3 : 2.5, essais)); ["gcc", "lc"].forEach(k => L.corrige(d, k, f, k === "lc" ? 1.3 : 2.5, essais));
  if (d.dc) L.corrige(d, "dc", d.df ? L.dessous(d.df, g) : g, 2.5, essais);
  const plein = !d.bst || d.bst === "fleche"; if (plein) { if (d.bf) L.corrige(d, "bf", g, 1.4, essais); if (d.bco) L.corrige(d, "bco", L.dessous(d.bf || d.ca || A, g), 3); } else { ["bco", "bb"].forEach(k => L.corrige(d, k, g, 3)); }
  if (d.ef && d.ec) L.corrige(d, "ec", L.dessous(d.ef, g), 3);
};
/* Un double-clic dans une date, ailleurs que sur un texte qui s'écrit sur place : sa fiche s'ouvre. */
ELEMENTS.agenda.ouvre = (el, vise) => {
  const li = vise.closest(".mepw-ev"), a = ajoutDe(selecteur(el)); if (!li || !a) return false;
  if (a.data.source === "site") { if (typeof ouvreAgenda !== "function") return false; ouvreAgenda(li.getAttribute("data-agd")); return true; }
  const i = li.hasAttribute("data-i") ? +li.getAttribute("data-i") : -1; if (!(a.data.items || [])[i]) return false;
  sel = selecteur(el); sels = [sel]; ouverts[sel + "|items"] = i; rubVoulue = "contenu"; peint(); const f = panneau.querySelector('[data-liste="items"] .item.on'); if (f) f.scrollIntoView({ block: "nearest" }); return true;
};
ELEMENTS.agenda.regle = (a, it, k) => { if (k === "vue") { AGENDA_TAILLES.forEach(x => delete a.data[x]); delete a.data.mod; } };

REGLAGES.agenda = {
  neuf() {                             // une date de plus : une semaine après la dernière, au même endroit, à la même heure
    const l = (ajout().data.items || []).filter(x => x && x.d).sort((x, y) => x.d < y.d ? -1 : 1), d = l[l.length - 1], auj = agendaAujourdhui(), x = { id: nouvelId(), t: d ? d.t : "Titre de la date", d: agendaJour(d && d.d > auj ? d.d : auj, 7), h: d && d.h || "20:00" };
    ["st", "cat", "cie", "lieu", "ville", "pays", "prix", "duree", "age", "img", "alt", "cad", "href"].forEach(k => { if (d && d[k]) x[k] = copie(d[k]); }); return x;
  },
  volet(d) {
    const V = AGENDA.VUES, v = V[d.vue] ? d.vue : "lignes", D = V[v], dans = (k, l) => (" " + (l || "") + " ").includes(" " + k + " "), k = l => [...l].some(x => (D.k || "").includes(x)), est = (...l) => l.includes(v), site_ = d.source === "site", items = d.items || [];
    const vu = x => d.m && d.m[x] != null ? !!d.m[x] : !dans(x, D.sans), fd = d.fd || D.fd || "bloc", lg = AGENDA.LG[d.lg] ? d.lg : "fr", T = AGENDA.LG[lg].t, chiffres = fd === "chiffres" || d.dm === "num", nomme = (l, x) => (l.find(y => y[0] === x) || ["", ""])[1];
    const police = (label, c, nom) => { const f = lire(c); return rang(label, `<button data-act="agendaPolice" data-pour="${c}" data-nom="${esc(nom)}"${f ? ` style="font-family:${esc(f)}"` : ""}>${f ? esc(String(f).split(",")[0].replace(/["']/g, "")) : "Choisir…"}</button>${f ? `<button data-act="agendaSansPolice" data-pour="${c}" title="Revenir à la police de l'objet">✕</button>` : ""}`); };
    const deco = l => l.map(([x, nom]) => `<div class="rang seul"><label><input type="checkbox" data-act="agendaDeco" data-v="${x}"${dans(x, d.deco) ? " checked" : ""}> ${nom}</label></div>`).join("");
    const jourK = (label, c, t, aide) => rang(label, `<input type="${t || "date"}" data-k="${c}" data-re="1">`, aide);

    /* ---- les dates ---- */
    const duSite = agendaVivantes(), desAgendas = typeof agendaListe === "function" ? agendaListe() : [], evs = []; duSite.forEach(x => { if (x.ev && !evs.some(y => y[0] === x.ev)) evs.push([x.ev, x.t || "(sans titre)"]); });
    const avenir = duSite.filter(x => !agendaPasse(x) && (!d.ag || x.ag === d.ag) && (!d.ev || x.ev === d.ev)).length, passees = items.filter(agendaPasse).length, ordonnees = items.every((x, i) => !i || !x || !x.d || !items[i - 1] || (items[i - 1].d || "") <= x.d);
    const uneDate = (b, x, i) => `${jourK("Jour", b + ".d")}${jourK("Heure", b + ".h", "time")}${champ("Titre", b + ".t", "Titre du rendez-vous", null, true)}${champ("Lieu", b + ".lieu", "Théâtre, salle, place…")}${champ("Ville", b + ".ville", "Genève")}
      ${x.d2 && x.d2 < x.d ? alerte("Le dernier jour vient avant le premier.") : ""}${agendaPasse(x) && !/^(tout|passees)$/.test(d.q) ? alerte("Cette date est passée : elle ne se montre plus.") : ""}
      ${champ("Page", b + ".href", "page.html ou https://…", "mep-pages")}${champ("Réservation", b + ".resa", "https://…, mail ou page", "mep-pages")}${choix("État", b + ".etat", AGENDA.ETATS, true)}
      ${image("Image", b + ".img", x.img)}${x.img ? recadreItem(sel, i) + retoucheItem(b + ".img") + champ("Description", b + ".alt", "Pour qui ne voit pas l'image") : ""}
      ${repli("agd-plus", "Jusqu'au, sous-titre, prix, texte…", `${jourK("Jusqu'au", b + ".d2", "date", "Pour plusieurs jours de suite")}${jourK("Fin", b + ".h2", "time")}${champ("Sous-titre", b + ".st", "Une phrase courte")}${champ("Catégorie", b + ".cat", "Concert, atelier…", "agd-cats")}${champ("Compagnie", b + ".cie")}${champ("Pays", b + ".pays", "s'il faut le dire")}${champ("Prix", b + ".prix", "25.– ou Chapeau")}${champ("Durée", b + ".duree", "1h10")}${champ("Âge", b + ".age", "dès 8 ans")}
        ${zone("Texte", b + ".txt", { rangs: 4, html: true, ph: "Quelques lignes. Dans la page, elles s'écrivent d'un double-clic." })}${champ("Mot du bouton", b + ".bt", x.resa ? T.resa : T.infos)}${coche(b + ".cache", "Ne pas la montrer (brouillon)", false, true)}`, !!(x.d2 || x.st || x.txt))}`;
    const lesDates = (agendaDuSite() || site_ ? rang("D'où viennent-elles", `<div class="segs">${[["", "D'ici", "Des dates écrites dans cet agenda"], ["site", "De l'agenda du site", "Une date changée dans l'agenda du site change partout où elle se montre"]].map(o => `<button data-act="agendaSource" data-v="${o[0]}" title="${o[2]}"${(d.source || "") === o[0] ? ' class="on"' : ""}>${o[1]}</button>`).join("")}</div>`) : "")
      + (site_ ? `<p class="petit">${duSite.length ? `${avenir} date${avenir > 1 ? "s" : ""} à venir${d.ag || d.ev ? " dans ce choix" : ""}, ${duSite.length} en tout.` : "L'agenda du site est vide : y écrire une date, elle se montrera ici."}</p>${typeof ouvreAgenda === "function" ? `<div class="outils">${bouton("agendaOuvre", "Ouvrir l'agenda du site…")}</div>` : ""}
          ${desAgendas.length > 1 ? choix("Quel agenda", "a.ag", [["", "Tous"]].concat(desAgendas.map(x => [x.id, x.nom || "Agenda"])), true) : ""}${evs.length > 1 ? choix("Quel rendez-vous", "a.ev", [["", "Tous"]].concat(evs), true) : ""}`
        : `<datalist id="agd-cats">${[...new Set(items.map(x => x && x.cat).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join("")}</datalist>` + liste("items", items, { nom: x => `${agendaCourt(x)} · ${x.t || x.ville || ""}${x.cache ? " (cachée)" : ""}`, vignette: x => x.img, corps: uneDate, plus: "Ajouter une date", autres: ordonnees ? "" : bouton("agendaRange", "Ranger par date", ' title="Dans la page, elles se montrent toujours dans l\'ordre des dates"') })
          + (passees && !/^(tout|passees)$/.test(d.q) ? `<p class="petit">${passees > 1 ? `${passees} dates sont passées : elles ne se montrent plus.` : "Une date est passée : elle ne se montre plus."}</p>` : "")
          + repli("agd-coller", "Coller plusieurs dates d'un coup", `<textarea rows="5" data-agdcolle placeholder="12 mars 2027, 20h30, Titre, Lieu, Ville, https://…\n28.03.2027	19:00	Titre	Lieu	Ville"></textarea><p class="petit">Une date par ligne, copiée d'un tableau, d'un mail ou d'un document. Le jour et l'heure se reconnaissent tout seuls, puis viennent le titre, le lieu, la ville.</p><div class="outils">${bouton("agendaColle", "Ajouter ces dates")}</div>`))
      + sous("Lesquelles") + (est("une") ? "" : choix("Montrer", "a.q", [["", "Les dates à venir"], ["tout", "Toutes, passées comprises"], ["passees", "Les dates passées (archives)"], ["une", "La prochaine seulement"]], true) + (d.q === "une" ? "" : num("Combien", "a.n", { min: 0, max: 60, ph: "tout", re: true }) + (!(d.defil && k("s")) && !est("horizon", "defile") ? num("Sur téléphone", "a.nm", { min: 0, max: 60, ph: d.n > 0 ? d.n : "tout", re: true }) : "") + ((d.n > 0 || d.nm > 0) && !(d.defil && k("s")) && v !== "horizon" ? champ("Bouton pour la suite", "a.plus", T.plus) : ""))
        + choix("Ordre", "a.tri", [["", "La plus proche d'abord"], ["desc", "La plus lointaine d'abord"]])) + champ("Quand il n'y en a pas", "a.vide", T.vide);

    /* ---- la mise en page ---- */
    const defile = est("horizon") || d.defil && k("s"), cols = bornes(d.cols, 1, 8, D.cols || 1);
    const larges = k("c") ? num("Colonnes", "a.cols", { min: 1, max: 8, ph: D.cols, re: true }) + numTab("Colonnes", "a.colst", ["a.cols", D.cols], { min: 1, max: 8 }) + num("Colonnes, téléphone", "a.colsm", { min: 1, max: 4, ph: est("feuilles", "tampons") ? 2 : 1 }) + (est("billets", "cartes", "affiches", "feuilles", "tampons") && !defile && !d.prem ? coche("a.mil", "Au milieu quand la rangée n'est pas pleine") : "") : "";
    const ecart = est("texte", "serpent", "departs", "tournee") ? "" : num("Écart", "a.gap", { min: 0, max: 120, u: "px" });
    const propres = {
      lignes: () => num("Hauteur des lignes", "a.pad", { min: 0, max: 80, u: "px" }),
      table: () => coche("a.tete", "Le nom des colonnes en haut", true) + segs("Une ligne sur deux", "a.deco", [["", "Pareille"], ["raies", "Teintée"]], true) + num("Hauteur des lignes", "a.pad", { min: 0, max: 60, u: "px" }),
      gros: () => num("Hauteur des lignes", "a.pad", { min: 0, max: 80, u: "px" }) + `<p class="petit">L'image sort au passage de la souris et la suit.</p>`,
      plis: () => coche("a.un", "Une seule dépliée à la fois", true) + num("Place de la date", "a.ax", { min: 40, max: 400, u: "px" }) + num("Hauteur des lignes", "a.pad", { min: 0, max: 60, u: "px" }),
      texte: () => segs("Entre deux dates", "a.deco", [["", "/"], ["etoiles", "✦"], ["points", "•"]]),
      billets: () => num("Largeur de la souche", "a.so", { min: 70, max: 320, u: "px" }) + deco([["codebarres", "Un code-barres"], ["numero", "Un numéro"], ["dents", "Les bords dentelés"], ["cadre", "Un filet tout autour"]]),
      cartes: () => segs("L'image", "a.img", [["", "Au-dessus"], ["g", "⇤ À gauche"], ["d", "À droite ⇥"]], true) + segs("Allure", "a.deco", [["", "Une carte"], ["photo", "Une photo scotchée"]], true) + (defile || cols < 2 ? "" : coche("a.prem", "La première en grand")),
      affiches: () => segs("Décor du titre", "a.deco", [["", "Aucun"], ["bande", "Une bande"], ["numero", "Un grand numéro"]], true) + num("Voile sur l'image", "a.vo", { min: 0, max: 1, pas: 0.05 }) + couleur("Couleur du voile", "a.vc") + (defile || cols < 2 ? "" : coche("a.prem", "La première en grand")),
      feuilles: () => num("De travers", "a.pen", { min: -12, max: 12, pas: 0.5, u: "°" }),
      tampons: () => num("De travers", "a.pen", { min: -30, max: 30, pas: 1, u: "°" }),
      frise: () => coche("a.alt", "Une date à gauche, une date à droite", false, true) + num("Place de la date", "a.ax", { min: 40, max: 400, u: "px" }),
      horizon: () => coche("a.alt", "Une date au-dessus, une date au-dessous", false, true),
      departs: () => num("Lettres du titre", "a.nt", { min: 6, max: 40, ph: 18 }) + (vu("ville") ? num("Lettres de la ville", "a.nv", { min: 4, max: 24, ph: 11 }) : "") + (vu("etat") ? num("Lettres de l'état", "a.ne", { min: 4, max: 20, ph: 9 }) : "") + couleur("Clapets", "a.cl") + couleur("Lettres", "a.couleur") + `<p class="petit">Chez le visiteur, les clapets tournent quand le tableau arrive à l'écran.</p>`,
      une: () => champ("Petit titre", "a.sur", T.prochaine) + coche("a.rb", "Le compte à rebours", true, true) + segs("Allure", "a.deco", [["", "L'image à côté"], ["affiche", "L'image derrière"]], true) + (d.deco === "affiche" ? num("Hauteur", "a.hm", { min: 200, max: 1000, u: "px", ph: 520 }) + num("Voile sur l'image", "a.vo", { min: 0, max: 1, pas: 0.05 }) + couleur("Couleur du voile", "a.vc") : segs("Côté de l'image", "a.img", [["", "⇤ À gauche"], ["d", "À droite ⇥"]])),
      defile: () => num("Vitesse", "a.vit", { min: 0, max: 300, u: "px/s", ph: 60 }) + segs("Entre deux dates", "a.deco", [["", "✦"], ["barre", "/"], ["point", "•"]]),
    };
    const modeles = Object.keys(MODELES).filter(id => MODELES[id].agenda), groupes = []; modeles.forEach(id => { const q = GROUPES_CASES["mod:" + id] || ""; let g = groupes.find(x => x[0] === q); if (!g) groupes.push(g = [q, []]); g[1].push(id); });
    const grille = modeles.length ? repli("agd-modeles", "Un autre modèle, pour ces mêmes dates", `<div class="agd-mod">${groupes.map(([q, l]) => (q ? `<h5>${esc(q)}</h5>` : "") + l.map(id => `<button data-act="agendaModele" data-v="${id}"${d.mod === id ? ' class="on"' : ""} title="Prendre ce dessin, garder ces dates">${vignette(id) || `<i class="pv">${MODELES[id].mini || ""}</i>`}<small>${esc(MODELES[id].nom)}</small></button>`).join("")).join("")}</div>`) : "";
    const voit = est("tampons") ? "" : repli("agd-voit", "Ce qui se voit", AGENDA.MORCEAUX.filter(([x]) => !(est("departs") && dans(x, "img cat t st lieu txt prix"))).map(([x, nom]) => coche("a.m." + x, nom, !dans(x, D.sans), true)).join("") + `<p class="petit">Un morceau coché ne se montre que pour les dates qui l'ont.</p>`);
    const formes = [["", `D'origine (${nomme(AGENDA.FORMES, D.fd || "bloc").toLowerCase()})`]].concat(AGENDA.FORMES), ausd = /^(feuille|pastille|geant)$/.test(fd);
    const laDate = est("departs") ? "" : repli("agd-date", "La date", `${est("tampons", "feuilles") ? "" : choix("Forme", "a.fd", formes, true)}
        ${choix("Jour de la semaine", "a.dj", fd === "chiffres" ? [["", "Non"], ["court", "En court (sam.)"], ["long", "En entier (samedi)"]] : [["", "En court (sam.)"], ["long", "En entier (samedi)"], ["non", "Non"]])}${fd === "chiffres" ? "" : choix("Mois", "a.dm", [["", "En entier (mars)"], ["court", "En court (sept.)"], ["num", "En chiffres (03)"]], true)}${choix("Année", "a.da", [["", "Non"], ["oui", "En entier (2027)"], ["court", "En court (’27)"]])}
        ${chiffres ? champ("Entre le jour et le mois", "a.ds", ".") : coche("a.dz", "Le jour sur deux chiffres (05)")}${vu("h") ? choix("Heure", "a.dh", [["", `Comme en ${AGENDA.LG[lg].nom.toLowerCase()}`], ["h", "20h30"], [":", "20:30"]]) : ""}
        ${police("Police", "a.dfo", "la date de cet agenda")}${num("Taille", "a.dt", { min: 8, max: 260, u: "px" })}${num("Taille, téléphone", "a.dtm", { min: 8, max: 160, u: "px" })}${choix("Graisse", "a.dg", [["", "D'origine"], ["300", "Fine"], ["400", "Normale"], ["600", "Demi-grasse"], ["700", "Grasse"], ["900", "Très grasse"]])}${couleur("Couleur", "a.dc")}${fd === "geant" ? "" : couleur(ausd ? "Fond" : "Fond derrière elle", "a.df")}${d.df && !ausd || fd === "feuille" ? num("Coins arrondis", "a.dr", { min: 0, max: 60, u: "px" }) : ""}
        ${est("cartes") && vu("img") && !/^(g|d)$/.test(d.img) ? segs("Sa place", "a.dp", [["", "Sous l'image"], ["coin", "Dans le coin"], ["cheval", "À cheval"]], true) : est("affiches") ? segs("Sa place", "a.dp", [["", "En haut"], ["bas", "En bas"], ["geante", "Immense"]], true) : ""}`, !!(d.fd || d.dfo || d.dt || d.dc || d.df));
    const titres = est("departs") ? "" : repli("agd-titres", "Titres et textes", `${police("Police des titres", "a.tfo", "les titres de cet agenda")}${num("Taille des titres", "a.tt", { min: 10, max: 260, u: "px" })}${num("Taille, téléphone", "a.ttm", { min: 10, max: 120, u: "px" })}${choix("Graisse", "a.tg", [["", "D'origine"], ["300", "Fine"], ["400", "Normale"], ["600", "Demi-grasse"], ["700", "Grasse"], ["900", "Très grasse"]])}${choix("Lettres", "a.tm", [["", "Comme c'est écrit"], ["uppercase", "CAPITALES"], ["lowercase", "minuscules"]])}${num("Entre les lettres", "a.tl", { min: -8, max: 30, pas: 0.5, u: "px" })}${couleur("Couleur des titres", "a.tc")}
        ${num("Taille des textes", "a.xt", { min: 9, max: 60, u: "px" })}${vu("cat") ? couleur("Couleur de la catégorie", "a.kc") : ""}${est("texte", "cartes", "affiches", "pastilles", "tournee", "une") ? segs("Alignement", "a.al", [["", "⇤ À gauche"], ["c", "↔ Au milieu"]]) : ""}<p class="petit">La police, la taille et la couleur de tout le reste : icône « Texte ».</p>`, !!(d.tfo || d.tt || d.tc || d.tm));
    const images = vu("img") && !est("tampons", "departs") ? repli("agd-images", "Images", `${est("affiches") ? choix("Format", "a.ratio", AGENDA_FORMATS) : est("billets") || est("cartes") && d.img || est("une") && d.deco === "affiche" ? "" : choix("Format", "a.ratio", AGENDA_FORMATS)}${est("lignes", "gros", "plis", "billets") || est("cartes") && d.img || est("une") && d.deco !== "affiche" ? num("Largeur", "a.il", { min: 8, max: 80, u: "%" }) : ""}${choix("Couleurs", "a.fim", [["", "Les siennes"], ["nb", "Noir et blanc, en couleur au passage"], ["duo", "À la couleur d'accent"]])}${est("lignes", "gros", "plis", "horizon") ? num("Coins arrondis", "a.rayon", { min: 0, max: 80, u: "px" }) : ""}`) : "";
    const palette = Object.keys(d.cs || {}).filter(x => d.cs[x]).length, cartes = k("f") || est("lignes", "tampons") ? repli("agd-cartes", est("lignes") ? "Fond de chaque ligne" : est("tampons") ? "Encre" : est("une") ? "Fond et cadre" : est("frise") ? "Fond de chaque date" : "Dessin des cartes", `${est("tampons") ? "" : couleur("Fond", "a.fond")}${couleur(est("tampons") ? "Couleur" : "Couleur du texte", "a.couleur")}
        ${est("une", "frise") ? "" : `${Array.from({ length: Math.min(8, palette + 1) }, (_, i) => couleur(palette ? `${i + 1}ᵉ couleur`.replace("1ᵉ", "1ʳᵉ") : "Plusieurs couleurs", `a.cs.${i}`)).join("")}<div class="outils">${bouton("agendaPalette", "Les couleurs du site")}${palette ? bouton("agendaSansPalette", "Une seule") : ""}</div>`}
        ${est("tampons") ? "" : num("Coins arrondis", "a.rayon", { min: 0, max: 80, u: "px" })}${est("cartes", "affiches", "billets", "feuilles", "pastilles") ? choix("Coupe", "a.coupe", AGENDA.COUPES, true) : ""}${est("cartes", "affiches", "billets", "pastilles") ? num("De travers", "a.pen", { min: -12, max: 12, pas: 0.5, u: "°" }) : ""}
        ${est("cartes", "affiches", "pastilles", "frise", "une") ? num("Marge intérieure", "a.pad", { min: 0, max: 80, u: "px" }) : ""}${est("billets", "feuilles", "tampons") ? "" : num("Bordure", "a.be", { min: 0, max: 16, u: "px", re: true }) + (d.be ? couleur("Couleur de la bordure", "a.bc") : "")}${est("tampons", "billets", "feuilles") || d.coupe ? "" : choix("Ombre", "a.om", [["", "Aucune"], ["douce", "Douce"], ["forte", "Forte"], ["dure", "Dure, à la couleur d'accent"], ["noire", "Dure et noire"]])}`, !!(d.fond || palette || d.coupe || d.be || d.om)) : "";
    const traits = est("lignes", "table", "gros", "plis", "tournee", "frise", "serpent", "horizon") ? repli("agd-traits", est("frise", "horizon", "serpent") ? "Le trait de la frise" : "Traits entre les dates", `${est("horizon") ? "" : choix("Trait", "a.ls", est("frise", "serpent") ? AGENDA.LIGNES.filter(x => est("frise") ? /^(|points|tirets|vague)$/.test(x[0]) : /^(|points)$/.test(x[0])).concat(est("serpent") ? [["plein", "Continu"]] : []).map(x => est("serpent") && !x[0] ? ["", "Tirets"] : x) : AGENDA.LIGNES, true)}${d.ls === "non" ? "" : num("Épaisseur", "a.lt", { min: 1, max: 20, u: "px" }) + couleur("Couleur", "a.lc")}`, !!(d.ls || d.lt || d.lc)) : "";
    const boutonEtats = vu("bt") || vu("etat") ? repli("agd-bouton", "Bouton et étiquettes", `${vu("bt") && !est("tampons") ? `${choix("Bouton", "a.bst", [["", "Plein"], ["contour", "En contour"], ["lien", "Mot souligné"], ["suite", "Mot et flèche"], ["fleche", "Rond avec une flèche"]], true)}${/^(lien|suite)$/.test(d.bst) ? couleur("Couleur", "a.bco") : couleur("Fond", "a.bf") + couleur("Couleur", "a.bco") + num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" }) + (d.bst === "fleche" ? "" : num("Marge", "a.bp", { min: 2, max: 40, u: "px" })) + (d.bst === "contour" ? num("Contour", "a.bee", { min: 1, max: 8, u: "px" }) + couleur("Couleur du contour", "a.bb") : "")}${num("Taille du mot", "a.bt", { min: 9, max: 40, u: "px" })}` : ""}
        ${vu("etat") && !est("departs", "tampons") ? sous("Complet, entrée libre…") + couleur("Fond", "a.ef") + couleur("Couleur", "a.ec") : ""}`) : "";
    const parGroupe = est("une", "defile", "texte", "horizon") || d.defil ? "" : repli("agd-groupes", "Ranger par mois, par ville…", `${choix("Ranger par", "a.grp", [["", "Ne pas ranger"], ["mois", "Mois"], ["annee", "Année"], ["jour", "Jour (un festival)"], ["ville", "Ville"], ["cat", "Catégorie"], ["t", "Titre (un spectacle, ses dates)"]], true)}${d.grp ? `${choix("Dessin", "a.gs", [["", "Un titre au-dessus"], ["ligne", "Un titre et un trait"], ["grand", "Un titre immense"], ["bande", "Une bande de couleur"], ["cote", "Sur le côté, il accompagne"], ["debout", "Debout, sur le côté"]], true)}
        ${num("Taille du titre", "a.gt", { min: 10, max: 260, u: "px" })}${couleur("Couleur du titre", "a.gcc")}${/^(cote|debout)$/.test(d.gs) ? num("Place du titre", "a.gl", { min: 40, max: 500, u: "px" }) : ""}` : ""}`, !!d.grp);
    const dessin = grille + choixG("Mise en page", "a.vue", AGENDA_VUES.map(([t, l]) => [t, l.map(x => [x, V[x].nom])]), true) + couleur("Couleur d'accent", "a.ca") + larges + ecart
      + (k("s") && !est("horizon") ? coche("a.defil", "Une rangée qui défile sur le côté", false, true) : "") + (defile ? choix("Ses flèches", "a.nav", [["", "En haut, à droite"], ["bas", "Dessous"], ["cotes", "De chaque côté"], ["non", "Sans flèches"]]) : "")
      + (propres[v] ? propres[v]() : "") + voit + laDate + titres + images + cartes + traits + boutonEtats + parGroupe + coche("a.suit", "Sa section s'allonge et raccourcit avec lui", true);

    /* ---- pour le visiteur ---- */
    const fl = d.fl || {}, trie = ["cat", "ville", "mois", "q"].some(x => fl[x]), survols = [["", "Rien"]].concat(AGENDA.SURVOLS.filter(x => !(x[0] === "image" && !vu("img")) && !(/^(souleve|redresse|lueur)$/.test(x[0]) && !k("f") && !est("feuilles", "tampons")) && !(x[0] === "remplit" && !est("lignes", "table", "gros", "plis", "tournee"))));
    const visiteur = (est("une", "defile", "departs", "tampons") ? "" : repli("agd-trier", "Trier les dates", `${coche("a.fl.cat", "Par catégorie", false, true)}${coche("a.fl.ville", "Par ville", false, true)}${coche("a.fl.mois", "Par mois", false, true)}${coche("a.fl.q", "Un champ pour chercher", false, true)}${trie ? choix("Dessin", "a.fls", [["", "Des pastilles"], ["texte", "Des mots soulignés"], ["listes", "Des listes à dérouler"]]) : ""}<p class="petit">Un choix ne se montre que s'il mène à une date.</p>`, trie))
      + (est("une", "defile") ? "" : repli("agd-calendrier", "Un calendrier où cliquer", `${choix("Calendrier", "a.cal", [["", "Aucun"], ["haut", "Au-dessus des dates"], ["cote", "À côté des dates"]], true)}${d.cal ? `${choix("Il montre", "a.cf", [["", "Un mois"], ["semaine", "Une semaine"], ["bande", "Une bande de jours"], ["annee", "Toute l'année"]], true)}${/^(bande|annee)$/.test(d.cf) ? "" : choix("Dans chaque jour", "a.cc", [["", "Le numéro"], ["titres", "Les titres"], ["images", "Les images"]], true)}${d.cal === "cote" ? num("Largeur", "a.kw", { min: 180, max: 700, u: "px", ph: 300 }) : ""}${num("Taille du texte", "a.kt", { min: 9, max: 40, u: "px" })}${d.cc ? "" : num("Coins des jours", "a.kr", { min: 0, max: 40, u: "px" })}${couleur("Fond", "a.kf")}${couleur("Jours avec une date", "a.kj")}` : ""}<p class="petit">Chez le visiteur, un clic sur un jour ne montre que ses dates.</p>`, !!d.cal))
      + (est("departs", "defile") ? "" : sous("Au passage de la souris") + choix("Effet", "a.sv", survols, true) + (d.sv ? `<div class="outils">${bouton("agendaVoirEffet", "▶ Voir l'effet")}</div>` : ""))
      + coche("a.tout", "Toute la date est un lien, pas seulement son titre")
      + repli("agd-mots", "Langue et mots", `${choix("Langue", "a.lg", Object.keys(AGENDA.LG).map(x => [x === "fr" ? "" : x, AGENDA.LG[x].nom]), true)}${[["resa", "Bouton de réservation"], ["infos", "Bouton vers la page"], ["complet", "Complet"], ["attente", "Liste d'attente"], ["dernieres", "Dernières places"], ["gratuit", "Entrée libre"], ["bientot", "Bientôt en vente"], ["annule", "Annulé"], ["reporte", "Reporté"]].concat(trie ? [["tout", "Toutes les catégories"], ["ville", "Toutes les villes"], ["mois", "Tous les mois"], ["cherche", "Chercher"]] : []).map(([x, nom]) => champ(nom, "a.lib." + x, T[x])).join("")}`, !!(d.lg || d.lib && Object.keys(d.lib).length));
    return groupe("w-agd-dates", site_ ? "Dates" : `Dates (${items.length})`, lesDates, true) + groupe("w-agd-dessin", "Mise en page", dessin, true) + groupe("w-agd-visiteur", "Pour le visiteur", visiteur, true);
  },
};
const AGENDA_FORMATS = [["", "D'origine"], ["1", "Carré"], ["4/3", "Paysage 4:3"], ["3/2", "Photo 3:2"], ["16/9", "Cinéma 16:9"], ["21/9", "Bandeau 21:9"], ["3/4", "Debout 3:4"], ["2/3", "Affiche 2:3"], ["9/16", "Très haut 9:16"]];

Object.assign(FAITS_ELEMENTS, {
  agendaModele: ev => agendaPrend(ev.currentTarget.dataset.v),
  agendaSource: ev => {                // de ses dates à celles du site, et retour : les siennes restent gardées
    const d = ajout().data, v = ev.currentTarget.dataset.v; if ((d.source || "") === v) return;
    if (v) d.source = v; else { delete d.source; if (!(d.items || []).length) d.items = agendaVivantes().filter(x => (!d.ag || x.ag === d.ag) && (!d.ev || x.ev === d.ev)).map(agendaCopie); }
    finListe(); if (!v) dit("Ces dates sont à cet agenda : elles ne suivent plus l'agenda du site");
  },
  agendaOuvre: () => ouvreAgenda(),
  agendaRange: () => { const L = ajout().data.items, k = sel + "|items", o = ouverts[k] != null ? L[ouverts[k]] : null; L.sort((x, y) => ((x && x.d || "9") + (x && x.h || "")) < ((y && y.d || "9") + (y && y.h || "")) ? -1 : 1); if (o) ouverts[k] = L.indexOf(o); finListe(); },
  agendaColle: () => {
    const t = panneau.querySelector("[data-agdcolle]"), l = agendaLit(t && t.value); if (!l.length) { dit("Aucune date reconnue : commencer chaque ligne par le jour, « 12 mars 2027 » ou « 12.03.2027 »", 7000); return; }
    const d = ajout().data; d.items = (d.items || []).concat(l); ouverts[sel + "|items"] = null; finListe(); dit(l.length > 1 ? `${l.length} dates ajoutées` : "Une date ajoutée");
  },
  agendaDeco: ev => { const d = ajout().data, v = ev.currentTarget.dataset.v, l = String(d.deco || "").split(" ").filter(x => x && x !== v); if (ev.currentTarget.checked) l.push(v); ecrire("a.deco", l.join(" ") || undefined); finListe(); },
  agendaPolice: ev => {
    const k = ev.currentTarget.dataset.pour, pour = sel, u = (ajout().data.items || [])[0];
    Polices.fenetre({ cible: { nom: ev.currentTarget.dataset.nom, get actuelle() { return sel === pour && ajout() ? lire(k) : ""; }, texte: k === "a.dfo" ? "Samedi 12 mars" : (u && u.t) || "Prochaines dates", met: f => { if (sel !== pour || !ajout()) { dit("L'agenda n'est plus choisi : le rechoisir, puis reprendre la police"); return; } ecrire(k, f); finListe(); } } });
  },
  agendaSansPolice: ev => { ecrire(ev.currentTarget.dataset.pour, undefined); finListe(); },
  agendaPalette: () => { fixeTheme(); ajout().data.cs = accentsTheme(["#9781ff", "#ed11ff", "#ffffff", "#281467"]); finListe(); },
  agendaSansPalette: () => { delete ajout().data.cs; finListe(); },
  agendaVoirEffet: () => {             // comme si la souris passait sur la deuxième date, puis s'en allait
    const e = trouve(sel), l = e && [...e.querySelectorAll(".mepw-ev:not([hidden])")], li = l && (l[1] || l[0]); if (!li) return;
    passe(2600); li.classList.add("mepw-sur"); setTimeout(() => li.classList.remove("mepw-sur"), 1700);
  },
});
/* Une date de l'agenda du site, recopiée dans un agenda qui a les siennes. */
const agendaCopie = x => { const o = {}; ["t", "st", "cat", "cie", "d", "h", "d2", "h2", "lieu", "ville", "pays", "adr", "img", "alt", "txt", "age", "prix", "href", "resa", "etat"].forEach(k => { if (x[k]) o[k] = copie(x[k]); }); if (x.duree) o.duree = typeof x.duree === "number" ? (x.duree < 60 ? x.duree + " min" : Math.floor(x.duree / 60) + "h" + (x.duree % 60 ? String(x.duree % 60).padStart(2, "0") : "")) : x.duree; o.id = nouvelId(); return o; };
/* Dans le catalogue : l'agenda tout simple, dans la section qu'on a choisie ou la boîte, sinon dans une section à lui (les sections du site ne s'allongent pas) ; puis ses modèles (modeles-agendas.js). */
NOUVEAUX.agenda = () => {
  const B = boitePour("agenda"), h = B || fenBoite() ? null : section(300), ici = B || fenBoite() || (h && h.tagName === "MEP-S");
  if (!ici) return poseModele("agenda-lignes");
  const f = MODELES["agenda-lignes"].fait(), o = f.objets.find(x => x[0] === "agenda"); ajoute("agenda", o[1], Math.min(1000, Math.round((B ? trouve(B) : fenBoite() || h).clientWidth * .86)), 420, { c: o[4] });
};
CATALOGUE_ELEMENTS.unshift(["Agenda", [["agenda", "Agenda", "dates événements programme calendrier spectacles réserver"]]]);
MINIS_ELEMENTS.agenda = '<b class="pg">▤</b>';
