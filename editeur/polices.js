/* Origami Atelier : les polices. Celles du logiciel (près de 900, libres de droit) vivent dans editeur/polices/ : catalogue.json les liste, un
   dossier par police (voir fabrique.py). Le site ne prend que celles dont il se sert : mep.py copie leur dossier dans polices/ à la fabrication.
   Les polices de la personne (« Ajouter mes polices ») sont des fichiers du site comme les autres, dans fichiers/.
   Ce que le site emploie en plus des polices de sa version est noté dans pages["<version>/*"].page.polices :
   { n } (une police du logiciel) ou { n, f: [{ u : "../fichiers/x.woff2", w : "400" ou "100 900", i : 1 si italique }] } (une police à soi).
   Dans l'appli Mac, une police ajoutée à un site est aussi rangée dans commun/polices/ (commun/polices.json : [{ n, f: [{ u: "x.woff2", w, i }] }]) :
   la fenêtre la propose dans tous les autres sites. Tant qu'on l'essaie là-bas, elle se lit dans commun/ ; ses fichiers viennent dans le site quand on
   enregistre, qu'on le montre dans le navigateur ou qu'on l'exporte (Polices.rapatrie).
   D'anciennes entrées portent aussi « q » (les graisses demandées à Google) : il ne sert plus si la police est au catalogue.
   La fenêtre « Polices » (ATELIER_FENETRE, flottant.js) les montre toutes, chacune écrite avec ses lettres. Un clic la donne au texte choisi, ou au
   style du thème pour lequel on l'a ouverte, et l'ajoute au site ; une police seulement essayée en repart quand on passe à la suivante. */
"use strict";
const policesSite = () => ((store.pages[clePartout()] || {}).page || {}).polices || [];
const dossierPolice = n => String(n).toLowerCase().replace(/\s+/g, "-");      // le même que dans mep.py
const policeDuGabarit = n => !!doc && [...doc.fonts].some(f => f.family.replace(/["']/g, "") === n) && ![...doc.querySelectorAll("[data-mep-police],[data-ouv]")].some(x => (x.getAttribute("href") || "").endsWith(`/polices/${dossierPolice(n)}/police.css`));      // la page l'a d'elle-même : pas par une balise de l'éditeur, qui peut rester après un aperçu ou « Annuler » quand le site n'a plus cette police
const nomPolice = n => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 _-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);      // sans accents : un nom de police passe partout tel quel (thème, mep.py)
const facesPolice = (p, adr) => p.f.map(x => `@font-face{font-family:"${nomPolice(p.n)}";font-style:${x.i ? "italic" : "normal"};font-weight:${/^\d{1,4}( \d{1,4})?$/.test(x.w) ? x.w : "400"};font-display:swap;src:url("${adr(x.u)}")}`).join("");
function policeSite(fn) {             // ajoute ou retire une police du site
  const k = clePartout(), p = ficheDe(k, true); p.polices = p.polices || []; fn(p.polices); nettoie(k); marque(k); posePolices(); peintPages();
}

const Polices = (() => {
  const FAMILLES = [["", "Toutes"], ["site", "Du site"], ["miennes", "Mes polices"], ["titre", "Titres"], ["sans", "Sans empattement"], ["serif", "Avec empattement"], ["main", "Écrites à la main"], ["machine", "Machine à écrire"]];
  const FICHIER = /\.(ttf|otf|woff2?)$/i;
  let cat = null, attente = null, R = null, vue = "", mots = "", phrase = "", pour = null, essayee = "", oeil = null, occupe = "", orphelines = {};
  const nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const auCatalogue = n => cat && cat.find(x => x.n === n);
  const absolue = c => new URL(c, location.href).href;
  const D = window.ATELIER_DISQUE, COMMUNES = "commun/polices.json", AILLEURS = /^\.\.\/commun\/polices\//;
  let communes = [];                  // les polices de la personne, dans tous ses sites (appli Mac)
  const voir = u => { if (AILLEURS.test(u)) return absolue(u); const n = u.split("/").pop(); return imports[n] || absolue("../fichiers/" + n); };      // un fichier tout juste envoyé n'est pas encore dans l'aperçu
  function charge() {
    return attente || (attente = fetch("polices/catalogue.json").then(r => { if (!r.ok) throw new Error("catalogue des polices : " + r.status); return r.json(); }).then(l => { cat = l; }, e => { attente = null; cat = cat || []; console.warn(e.message); }));
  }

  /* ---------- les polices dans la page et dans l'appli ---------- */
  const googleDe = p => "https://fonts.googleapis.com/css2?family=" + p.n.replace(/[^A-Za-z0-9 ]/g, "").trim().replace(/ /g, "+") + (p.q ? ":" + p.q.replace(/[^a-z0-9,;@.]/g, "") : "") + "&display=swap";      // une police qui n'est pas au catalogue : la même que dans mep.py
  function pose(d, l) {               // dans le document d, les polices l et elles seules (les balises « data-mep-police »)
    const balise = p => p.f ? "s" + facesPolice(p, voir) : "l" + (auCatalogue(p.n) ? absolue(`polices/${dossierPolice(p.n)}/police.css`) : googleDe(p));
    const voulues = l.map(balise), la = [...d.querySelectorAll("[data-mep-police]")];
    la.forEach(x => { const m = !x.__mepPolice && /\/polices\/([a-z0-9-]+)\/police\.css$/.exec(x.href || ""); if (m) x.__mepPolice = "l" + absolue(`polices/${m[1]}/police.css`); });      // écrite à la fabrication, depuis la copie du site : la même
    la.forEach(x => { if (!voulues.includes(x.__mepPolice)) x.remove(); });
    voulues.forEach(v => {
      if (la.some(x => x.__mepPolice === v)) return;
      const n = d.createElement(v[0] === "s" ? "style" : "link");
      if (v[0] === "s") n.textContent = v.slice(1); else { n.rel = "stylesheet"; n.href = v.slice(1); }
      n.setAttribute("data-mep-police", ""); n.__mepPolice = v;
      if (d === doc) { if (v[0] === "s") setTimeout(arrivee); else n.onload = arrivee; }
      d.head.appendChild(n);
    });
  }
  const arrivee = () => { if (doc && !enTexte && !panneau.contains(document.activeElement)) peint(); };      // la liste « Police » du volet de droite la propose dès qu'elle est là
  function poseTout() { if (doc) pose(doc, policesSite()); pose(document, policesSite()); }

  /* ---------- lire une police : son nom, sa graisse, son style ---------- */
  async function degonfle(b) { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()); }
  async function lisPolice(buf, nomFichier) {
    const o = new Uint8Array(buf), v = new DataView(buf), sig = v.getUint32(0), r = devine(nomFichier), T = {};
    try {
      if (sig === 0x774F4646) {       // woff : chaque table est comprimée à part
        for (let i = 0, p = 44; i < v.getUint16(12); i++, p += 20) { const t = String.fromCharCode(...o.subarray(p, p + 4)); if (!/^(name|OS\/2|fvar)$/.test(t)) continue; const d = v.getUint32(p + 4), c = v.getUint32(p + 8), l = v.getUint32(p + 12), x = o.slice(d, d + c); T[t] = c < l ? await degonfle(x) : x; }
      } else if (sig === 0x00010000 || sig === 0x4F54544F || sig === 0x74727565) {
        for (let i = 0, p = 12; i < v.getUint16(4); i++, p += 16) { const t = String.fromCharCode(...o.subarray(p, p + 4)); if (/^(name|OS\/2|fvar)$/.test(t)) T[t] = o.slice(v.getUint32(p + 8), v.getUint32(p + 8) + v.getUint32(p + 12)); }
      } else return r;                // woff2 : tout est comprimé ensemble, dans un format que le navigateur ne sait pas ouvrir pour nous : son nom de fichier dit l'essentiel
      const vue_ = t => new DataView(t.buffer, t.byteOffset, t.byteLength);
      if (T.name) {
        const d = vue_(T.name), base = d.getUint16(4), noms = {};
        for (let i = 0, p = 6; i < d.getUint16(2); i++, p += 12) {
          const plate = d.getUint16(p), id = d.getUint16(p + 6), l = d.getUint16(p + 8), a = base + d.getUint16(p + 10); if (id !== 1 && id !== 16) continue;
          let s = ""; if (plate === 1) s = String.fromCharCode(...T.name.subarray(a, a + l)); else for (let k = 0; k + 1 < l; k += 2) s += String.fromCharCode(d.getUint16(a + k));
          if (s.trim() && (!noms[id] || (plate === 3 && d.getUint16(p + 4) === 0x409))) noms[id] = s.trim();
        }
        r.n = nomPolice(noms[16] || noms[1]) || r.n;
      }
      if (T["OS/2"]) { const d = vue_(T["OS/2"]), w = d.getUint16(4); if (w >= 1 && w <= 1000) r.w = String(w < 10 ? w * 100 : w); r.i = d.getUint16(62) & 1 ? 1 : 0; }
      if (T.fvar) { const d = vue_(T.fvar); for (let i = 0, p = d.getUint16(4); i < d.getUint16(8); i++, p += d.getUint16(10)) if (String.fromCharCode(...T.fvar.subarray(p, p + 4)) === "wght") r.w = `${Math.round(d.getInt32(p + 4) / 65536)} ${Math.round(d.getInt32(p + 12) / 65536)}`; }
    } catch (e) {}                    // une table inattendue : le nom du fichier suffit
    return r;
  }
  const MOTS = [["(extra|ultra)[ -]?light", 200], ["(semi|demi)[ -]?bold", 600], ["(extra|ultra)[ -]?bold", 800], ["thin|hairline", 100], ["light", 300], ["medium", 500], ["black|heavy", 900], ["bold", 700], ["regular|normal|book|roman", 400]];
  function devine(f) {                // d'après le nom du fichier : « MaPolice-BoldItalic.woff2 »
    let s = String(f || "").replace(/\.[^.]+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " "), w = "400", i = 0;
    s = s.replace(/\b(italic|oblique|ital)\b/i, () => { i = 1; return ""; });
    for (const [m, g] of MOTS) { const re = new RegExp("\\b(" + m + ")\\b", "i"); if (re.test(s)) { w = String(g); s = s.replace(re, ""); break; } }
    if (/\b(variable( font)?|vf|wght)\b/i.test(f.replace(/[_-]+/g, " "))) { s = s.replace(/\b(variable( font)?|vf|wght)\b/ig, ""); w = "100 900"; }
    return { n: nomPolice(s) || "Ma police", w, i };
  }

  /* ---------- mes polices ---------- */
  function miennes() {                // toutes celles que la personne a ajoutées, dans n'importe quelle version du site, et les fichiers de police qui ne servent à aucune
    const par = {}, la = new Set(), met = p => p.f.forEach(x => {
      const n = x.u.split("/").pop(); if (la.has(n) || !(site.fichiers || []).includes(n)) return;
      la.add(n); (par[p.n] = par[p.n] || { n: p.n, f: [] }).f.push(x);
    });
    Object.keys(store.pages).forEach(k => ((store.pages[k].page || {}).polices || []).forEach(p => { if (p.f) met(p); }));
    Object.keys(orphelines).forEach(n => { const x = orphelines[n]; if (x) met({ n: x.n, f: [{ u: "../fichiers/" + n, w: x.w, i: x.i }] }); });
    communes.forEach(c => { if (!par[c.n]) par[c.n] = { n: c.n, ailleurs: 1, f: c.f.map(x => Object.assign({}, x, { u: "../commun/polices/" + x.u })) }; });
    return Object.values(par).sort((a, b) => a.n.localeCompare(b.n, "fr"));
  }
  async function lisOrphelines() {
    const prises = new Set(); Object.values(store.pages).forEach(e => ((e.page || {}).polices || []).forEach(p => (p.f || []).forEach(x => prises.add(x.u.split("/").pop()))));
    const l = (site.fichiers || []).filter(n => FICHIER.test(n) && !prises.has(n) && !(n in orphelines)); if (!l.length) return;
    for (const n of l) try { const r = await fetch(voir("../fichiers/" + n)); if (r.ok) orphelines[n] = nomLibre(await lisPolice(await r.arrayBuffer(), n)); } catch (e) {}
    liste();
  }

  /* ---------- mes polices, dans tous mes sites (appli Mac) ---------- */
  const face = x => x.w + (x.i ? "i" : "");
  async function lisCommunes() {
    let l = []; try { l = JSON.parse(await D.texte(COMMUNES) || "[]"); } catch (e) {}
    return (Array.isArray(l) ? l : []).filter(p => p && typeof p.n === "string" && Array.isArray(p.f)).map(p => ({ n: p.n, f: p.f.filter(x => x && /^[\w-]+\.(ttf|otf|woff2?)$/i.test(x.u)) })).filter(p => p.f.length);
  }
  async function partage(neuves) {    // les polices que ce site emploie rejoignent celles de tous les sites ; neuves : les noms de celles qu'on vient d'ajouter, qui remplacent leurs pareilles
    if (!D) return;
    const l = await lisCommunes(), du = {}; let change = false;
    Object.values(store.pages).forEach(e => ((e.page || {}).polices || []).forEach(p => { if (p.f) (du[p.n] = du[p.n] || []).push(...p.f); }));
    for (const n in du) for (const x of du[n]) {
      if (AILLEURS.test(x.u)) continue;
      const c = l.find(p => p.n === n) || { n, f: [] }, la = c.f.find(y => face(y) === face(x)); if (la && !(neuves || []).includes(n)) continue;
      const b = await D.lit("fichiers/" + x.u.split("/").pop()); if (!b) continue;
      const u = [dossierPolice(n), String(x.w).replace(/ /g, "-")].concat(x.i ? "i" : []).join("-") + "." + x.u.split(".").pop().toLowerCase();
      await D.ecrit("commun/polices/" + u, b); if (la && la.u !== u) await D.retire("commun/polices/" + la.u).catch(() => {});
      c.f = c.f.filter(y => y !== la).concat(Object.assign({ u, w: x.w }, x.i ? { i: 1 } : {})); if (!l.includes(c)) l.push(c); change = true;
    }
    if (change) await D.ecrit(COMMUNES, JSON.stringify(l, null, 1) + "\n");
    communes = l; if (R) liste();
  }
  async function rapatrie() {         // celles d'un autre site dont celui-ci se sert : leurs fichiers viennent dans « fichiers », comme si on les y avait ajoutés
    if (!D) return;
    const lues = () => Object.keys(store.pages).map(k => ((store.pages[k] || {}).page || {}).polices || []).reduce((a, b) => a.concat(b), []).reduce((a, p) => a.concat((p.f || []).map(x => [p, x])), []).filter(x => AILLEURS.test(x[1].u));
    const venus = {};
    for (const [p, x] of lues()) {
      if (x.u in venus) continue;
      const nom = x.u.split("/").pop(), b = await D.lit(x.u.slice(3)); venus[x.u] = ""; if (!b) continue;
      if ((site.fichiers || []).includes(nom) && synchro.poids["fichiers/" + nom] === b.size) { venus[x.u] = "../fichiers/" + nom; continue; }      // déjà venue une autre fois
      const r = await xpMedias.importe([{ fichier: new File([b], nom, { type: b.type }), fiche: { nom: p.n, mots: ["police"] } }]); if (r.par[0]) venus[x.u] = "../" + r.par[0];
    }
    const l = lues(); l.forEach(([, x]) => { if (venus[x.u]) x.u = venus[x.u]; }); if (l.length) { posePolices(); Fil.relis(); }
  }
  async function oublie(n) {          // plus proposée dans les autres sites ; ceux qui s'en servent ont ses fichiers
    if (!confirm(`Retirer « ${n} » de tes polices ? Elle ne sera plus proposée dans tes autres sites. Ceux qui s'en servent déjà la gardent.`)) return;
    const l = await lisCommunes(), c = l.find(p => p.n === n);
    await D.ecrit(COMMUNES, JSON.stringify(l.filter(p => p !== c), null, 1) + "\n");
    for (const x of c ? c.f : []) await D.retire("commun/polices/" + x.u).catch(() => {});
    communes = l.filter(p => p !== c); liste();
  }

  const nomLibre = x => { if (auCatalogue(x.n)) x.n += " perso"; return x; };      // une police à soi qui porte le nom d'une police du logiciel : les deux restent distinctes
  async function ajoute(fichiers) {
    const l = [...fichiers], bons = [], rates = [];
    if (!l.length || occupe) return;
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour ajouter une police."); return; }
    if (!xpMedias.peut()) { relier(false); return; }
    await charge();
    const mot = t => { occupe = t; bas(); };
    mot("Lecture des polices…");
    for (const f of l) {
      if (!FICHIER.test(f.name)) { rates.push(`${f.name} : ce n'est pas une police (.ttf, .otf, .woff ou .woff2)`); continue; }
      try { const b = await f.arrayBuffer(); await new FontFace("mep-essai", b.slice(0)).load(); bons.push({ f, x: nomLibre(await lisPolice(b, f.name)) }); } catch (e) { rates.push(`${f.name} : cette police ne se lit pas`); }
    }
    if (bons.length) try {
      const r = await xpMedias.importe(bons.map(b => ({ fichier: b.f, fiche: { nom: b.f.name.replace(/\.[^.]+$/, ""), mots: ["police"] } })), { suivi: s => mot(`Envoi de ${s.nom} (${Math.min(s.fait + 1, s.total)} sur ${s.total})`) });
      r.rates.forEach(x => rates.push(`${x.nom} : ${x.raison}`));
      policeSite(P_ => bons.forEach((b, i) => {
        const k = r.par[i]; if (!k) return;
        let p = P_.find(y => y.f && y.n === b.x.n); if (!p) P_.push(p = { n: b.x.n, f: [] });
        p.f = p.f.filter(y => y.w !== b.x.w || !!y.i !== !!b.x.i).concat([Object.assign({ u: "../" + k, w: b.x.w }, b.x.i ? { i: 1 } : {})]);      // la même graisse déposée une deuxième fois remplace la première
      }));
      partage(bons.filter((b, i) => r.par[i]).map(b => b.x.n)).catch(e => console.warn(e));
      const n = Object.keys(r.par).length; if (n) { vue = "miennes"; mots = ""; dit(n > 1 ? `${n} fichiers de police ajoutés au site. « Enregistrer » pour les garder.` : `« ${bons[+Object.keys(r.par)[0]].x.n} » est ajoutée au site. « Enregistrer » pour la garder.`, 8000); }
    } catch (e) { rates.push(e.message); }
    occupe = ""; if (R) peintTout();
    if (rates.length) alert("Pas ajouté :\n" + rates.join("\n"));
  }

  /* ---------- donner une police ---------- */
  const sert = n => { const m = `\\"${n}\\"`; return [P.el, P.aj].concat(Object.keys(store.pages).filter(k => k.startsWith(version + "/") && k !== `${version}/${page}`).map(k => [store.pages[k].el, store.pages[k].aj])).some(x => JSON.stringify(x || null).includes(m)) || JSON.stringify([(themeSite() || {}).textes, Teintes.polices(), (Agd.lis().resa || {}).al]).includes(m); };
  const cible = () => {               // à quoi va la police qu'on clique ; pour : ce pour quoi on a ouvert la fenêtre, un style du thème (son id) ou un réglage à part ({ nom, actuelle, met, hors })
    if (pour && pour.met) return pour;
    if (pour) { const s = themeCourant().textes.find(x => x.id === pour); if (s) return { nom: `le style « ${s.nom || s.id} » du thème`, actuelle: s.font, met: f => changeTheme(th => { th.textes.find(x => x.id === pour).font = f; }) }; pour = null; }
    if (doc && !jadis && mode === "edit" && sel && panneau.querySelector('[data-k="c.font"]')) return { nom: sels.length > 1 ? `les ${sels.length} objets choisis` : `« ${(P.el[sel] || {}).alias || nomDe(trouve(sel))} »`, actuelle: lire("c.font"), met: f => { ecrire("c.font", f); rendu(); valide(); } };
    return null;
  };
  const dansPage = policeDuGabarit;
  function entree(n) { const m = miennes().find(x => x.n === n); return m ? { n, f: m.f } : { n }; }
  function donne(n) {
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour changer une police."); return; }
    const c = cible(); if (c && c.hors) { c.met(`"${n}"`); liste(); return; }      // hors du site (l'icône, qui n'en garde que le dessin) : le site n'a pas à la porter
    const avant = essayee, la = policesSite().some(p => p.n === n) || dansPage(n); let retire = "";
    Fil.geste("", () => {             // la police donnée, et celle qui arrive dans le site ou en repart : un seul pas pour « Annuler »
      if (c) c.met(`"${n}"`);
      retire = avant && avant !== n && !sert(avant) ? avant : "";
      if (!la || retire) policeSite(l => { if (retire) { const i = l.findIndex(p => p.n === retire); if (i >= 0) l.splice(i, 1); } if (!la) l.push(entree(n)); });
    });
    if (c) essayee = la ? (avant === n ? n : "") : n; else if (!la) dit(`« ${n} » est ajoutée au site : elle est maintenant dans la liste « Police » du volet de droite.`);
    if (c) { peint(); peintTextesTheme(); }
    liste();
  }
  function ote(n) {
    if (sert(n) && !confirm(`« ${n} » sert encore dans le site. La retirer quand même ? Les textes qui la portent prendront une autre police.`)) return;
    if (essayee === n) essayee = "";
    policeSite(l => { const i = l.findIndex(p => p.n === n); if (i >= 0) l.splice(i, 1); }); peint(); liste();
  }

  /* ---------- la fenêtre ---------- */
  async function fenetre(o) {
    finTexte(); pour = (o && (o.cible || o.style)) || null;
    if (o && o.vue != null) vue = o.vue;
    const r = await window.ATELIER_FENETRE("polices", "Polices", 400, 640);
    if (!r) return;
    if (R !== r) {
      R = r; r.classList.add("pol"); branche(r); if (!pour) ecarteFenetre(r, "polices");
      r.addEventListener("atelier-ferme", () => { if (R === r) { R = null; pour = null; essayee = ""; if (oeil) oeil.disconnect(); } }, { once: true });
    }
    await charge(); if (D && !communes.length) communes = await lisCommunes().catch(() => []); if (R !== r) return;
    suivie = etatChoix(); peintTout(); lisOrphelines();
  }
  function peintTout() {
    R.innerHTML = `<div class="pol-haut"><input type="search" data-cherche placeholder="Chercher une police…" value="${esc(mots)}"><div class="pol-fam">${FAMILLES.map(x => `<button data-fam="${x[0]}"${x[0] === vue ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div>
      <input type="text" data-phrase placeholder="Le texte de l'aperçu" value="${esc(phrase)}" maxlength="60"><p class="petit" data-cible></p></div><div class="pol-liste"></div>
      <div class="pol-bas"><button class="fort" data-ajoute>Ajouter mes polices…</button><input type="file" accept=".ttf,.otf,.woff,.woff2" multiple hidden><span class="petit" data-mot></span></div>`;
    liste(); bas();
  }
  function bas() { const m = R && R.querySelector("[data-mot]"); if (!m) return; m.textContent = occupe || "Fichiers .ttf, .otf, .woff, .woff2. " + (D ? "Une fois ajoutées, elles se retrouvent dans tous tes sites. " : "") + "À vérifier : leur licence doit permettre un usage sur un site."; R.querySelector("[data-ajoute]").disabled = !!occupe; }
  function apercu() { if (phrase.trim()) return phrase.trim(); if (pour && pour.texte) return pour.texte; const e = !pour && sel && trouve(sel), t = e && panneau.querySelector('[data-k="c.font"]') ? e.textContent.replace(/\s+/g, " ").trim() : ""; return t && t.length < 200 ? t.slice(0, 42) : "Compagnie Origami"; }
  function liste() {
    const L = R && R.querySelector(".pol-liste"); if (!L || !cat) return; ausite = etatSite();
    const c = cible(), actuelle = c && c.actuelle ? String(c.actuelle).split(",")[0].replace(/["']/g, "").trim() : "", site_ = policesSite(), noms = new Set(site_.map(p => p.n)), mie = miennes(), nmie = new Set(mie.map(p => p.n));
    R.querySelector("[data-cible]").textContent = c ? `Un clic donne la police à ${c.nom}.` : "Aucun texte choisi : un clic ajoute la police au site.";
    const gab = doc ? [...new Set([...doc.fonts].map(f => f.family.replace(/["']/g, "")))].filter(n => !noms.has(n)).sort() : [];
    let l = vue === "miennes" ? mie : vue === "site" ? site_.map(p => auCatalogue(p.n) || p).concat(gab.map(n => ({ n, gabarit: 1 }))) : vue ? cat.filter(x => x.f === vue) : mie.concat(cat);
    const m = nu(mots).split(/\s+/).filter(Boolean); if (m.length) l = l.filter(x => m.every(y => nu(x.n).includes(y)));
    const t = esc(apercu()), garde = L.__vue === vue + "|" + mots ? L.scrollTop : 0; L.__vue = vue + "|" + mots;
    L.innerHTML = l.map(x => `<div class="pol-l${x.n === actuelle ? " on" : ""}" data-n="${esc(x.n)}"><button data-donne title="${esc(c ? "Donner cette police à " + c.nom : "Ajouter cette police au site")}"><small>${esc(x.n)}${x.gabarit ? " · de cette version" : x.ailleurs ? " · à moi, d'un autre site" : nmie.has(x.n) ? " · à moi" : ""}</small><b style="font-family:'${esc(x.n)}',monospace">${t}</b></button>${noms.has(x.n) ? `<button data-ote title="Dans le site. Un clic la retire">✓</button>` : x.ailleurs ? `<button data-oublie title="La retirer de mes polices">×</button>` : ""}</div>`).join("")
      || `<p class="petit">${vue === "miennes" && !m.length ? "Aucune pour l'instant. Glisser ici des fichiers de police, ou « Ajouter mes polices… »." : "Aucune police de ce nom."}</p>`;
    L.scrollTop = garde;
    if (oeil) oeil.disconnect();      // une police ne se charge que quand sa ligne arrive à l'écran
    const d = R.ownerDocument, F = d.defaultView.IntersectionObserver;
    oeil = new F(es => es.forEach(e => { if (!e.isIntersecting) return; oeil.unobserve(e.target); amene(d, e.target.dataset.n, mie); }), { root: L, rootMargin: "300px 0px" });
    L.querySelectorAll(".pol-l").forEach(x => oeil.observe(x));
  }
  function amene(d, n, mie) {
    const x = mie.find(p => p.n === n), vues = d.__polices = d.__polices || {}, v = x ? facesPolice(x, voir) : auCatalogue(n) ? absolue(`polices/${dossierPolice(n)}/police.css`) : "";
    if (!v || vues[n] === v) return; vues[n] = v;
    const e = d.createElement(x ? "style" : "link"); if (x) e.textContent = v; else { e.rel = "stylesheet"; e.href = v; } e.setAttribute("data-police-vue", n); d.head.appendChild(e);
  }
  async function montre(n, style, texte) {      // la police n est là, prête à dessiner ce texte dans l'appli (un canevas ne l'attendrait pas)
    await charge(); if (D && !communes.length) communes = await lisCommunes().catch(() => []);
    amene(document, n, miennes());
    const e = [...document.querySelectorAll("link[data-police-vue]")].find(x => x.getAttribute("data-police-vue") === n);
    if (e && !e.__la) await new Promise(ok => { const fin = () => { e.__la = true; ok(); }; if (e.sheet) return fin(); e.addEventListener("load", fin); e.addEventListener("error", fin); setTimeout(ok, 6000); });
    await document.fonts.load(`${style} 40px "${n}"`, texte || undefined).catch(() => {});
  }
  function quitte(c) { if (pour === c) { pour = null; liste(); } }      // le réglage pour lequel on l'avait ouverte n'est plus à l'écran
  function branche(r) {
    r.addEventListener("input", ev => { const i = ev.target; if (i.matches("[data-cherche]")) { mots = i.value; liste(); } else if (i.matches("[data-phrase]")) { phrase = i.value; const t = apercu(); r.querySelectorAll(".pol-l b").forEach(b => { b.textContent = t; }); } });
    r.addEventListener("change", ev => { if (ev.target.type === "file") { const l = [...ev.target.files]; ev.target.value = ""; ajoute(l); } });
    r.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b) return;
      const L = b.closest(".pol-l");
      if (b.hasAttribute("data-fam")) { vue = b.dataset.fam; r.querySelectorAll("[data-fam]").forEach(x => x.classList.toggle("on", x === b)); liste(); if (vue === "miennes") lisOrphelines(); }
      else if (b.hasAttribute("data-ajoute")) r.querySelector("input[type=file]").click();
      else if (b.hasAttribute("data-donne")) donne(L.dataset.n);
      else if (b.hasAttribute("data-ote")) ote(L.dataset.n);
      else if (b.hasAttribute("data-oublie")) oublie(L.dataset.n);
    });
    r.addEventListener("dragover", ev => { if ([...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); r.classList.add("lache"); } });
    r.addEventListener("dragleave", ev => { if (!r.contains(ev.relatedTarget)) r.classList.remove("lache"); });
    r.addEventListener("drop", ev => { r.classList.remove("lache"); if (!ev.dataTransfer.files.length) return; ev.preventDefault(); ev.stopPropagation(); ajoute(ev.dataTransfer.files); });
    r.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && ev.key === "z" && !ev.target.matches("input")) { ev.preventDefault(); if (ev.shiftKey) Fil.retablit(); else Fil.annule(); } });
  }
  let suivie = "", ausite = "";
  const policeChoisie = () => sel && String(((P.el[sel] || {}).c || {}).font || "").replace(/^"([^"]+)"$/, "$1"), etatChoix = () => sels.join() + "|" + policeChoisie() + "|" + version;
  const etatSite = () => policesSite().map(p => p.n).join() + "|" + ((cible() || {}).actuelle || "");      // ce que « Annuler » a pu changer sous la fenêtre
  function suit() {                   // à chaque dessin du volet : la fenêtre suit l'objet choisi, et une police du logiciel que porte un texte (collé d'ailleurs, revenu par « Annuler ») est bien dans le site
    if (!cat || jadis) return;
    const n = policeChoisie();
    if (n && auCatalogue(n) && !policesSite().some(p => p.n === n) && !dansPage(n)) Fil.muet(() => policeSite(l => l.push({ n })));      // l'appli s'en charge : ce n'est pas une action à annuler
    if (!R) return;
    const s = etatChoix(), t = etatSite(); if (s === suivie && t === ausite) return;
    if (s !== suivie && sel && pour) pour = null; suivie = s;
    liste();
  }
  return { charge, poseTout, fenetre, suit, ajoute, partage, rapatrie, lisPolice, devine, miennes, montre, dans: (d, n) => amene(d, n, miennes()), quitte, catalogue: () => cat };
})();
function posePolices() {              // les polices du site arrivent dans la page ouverte et dans l'appli (sur le site, c'est mep.py qui les pose)
  if (Polices.catalogue()) Polices.poseTout(); else Polices.charge().then(Polices.poseTout);
}
const fenetrePolices = o => Polices.fenetre(o);

/* une fenêtre qui règle l'objet choisi ne s'ouvre pas dessus : elle passe du côté où elle le cache le moins. Une fenêtre déjà placée à la main
   (flottant.js garde sa place) reste où elle est ; dans une vraie fenêtre de l'appli Mac, il n'y a rien à écarter. */
function ecarteFenetre(racine, nom) {
  const F = racine.closest(".flot"), e = typeof sel === "string" && sel && trouve(sel);
  let place = null; try { place = JSON.parse(localStorage.getItem("mep-fenetres") || "{}")[nom]; } catch (x) {}
  if (!F || !e || (place && place.x != null)) return;
  const f = frame.getBoundingClientRect(), s = document.getElementById("scene").getBoundingClientRect(), b = e.getBoundingClientRect(), marge = 16, w = F.offsetWidth;
  const g = Math.max(s.left, f.left + b.left * zoom), d = Math.min(s.right, f.left + b.right * zoom), h = f.top + b.top * zoom, bas = f.top + b.bottom * zoom;
  if (d <= g || bas <= F.offsetTop || h >= F.offsetTop + F.offsetHeight) return;      // l'objet n'est pas à la même hauteur : rien à cacher
  const cache = x => Math.max(0, Math.min(x + w, d + marge) - Math.max(x, g - marge)), max = s.right - w - 8;
  const x = [F.offsetLeft, max, g - marge - w, d + marge, s.left + 8].filter(v => v >= s.left && v <= Math.max(max, F.offsetLeft)).sort((a, b) => cache(a) - cache(b))[0];
  if (x != null) F.style.left = Math.round(x) + "px";
  const G = g - 8 - (s.left + 8), D = s.right - 8 - (d + 8), L = Math.floor(Math.max(G, D));      // il manque un peu de place à côté : la fenêtre se resserre plutôt que de mordre sur l'objet
  if (x != null && Math.min(x + w, d) > Math.max(x, g) && L >= 340 && L < w) { F.style.width = L + "px"; F.style.left = Math.round(G >= D ? s.left + 8 : d + 8) + "px"; }
}
