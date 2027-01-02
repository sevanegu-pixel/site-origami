/* Origami Atelier : ce que la fiche d'une page (fenêtre « Pages », bouton ⚙ : fenetreReglages, pages.js) règle en plus : comment elle paraît dans Google et dans un partage, avec son
   aperçu ; un titre et une description à part pour les partages ; sa langue ; la couleur de la barre du navigateur ; l'adresse où elle envoie les visiteurs.
   Dans la fiche de la page : ptitre, pdesc, langue, teinte, renvoi. mep.py (page_propre) les pose, et vérifie leur forme. */
"use strict";
const PagePlus = (() => {
  const CLES = ["ptitre", "pdesc", "langue", "teinte", "renvoi"], LIMITES = { titre: 60, desc: 155 }, ouverts_ = {};
  const pli = (k, titre, corps, dit) => `<details class="pg-plus" data-pg="${k}"${ouverts_[k] ? " open" : ""}><summary>${titre}${dit ? ` <small>${dit}</small>` : ""}</summary><div>${corps}</div></details>`;
  const petit = (t, plus) => `<p class="petit"${plus || ""}>${t}</p>`, ligne = (l, h) => `<div class="rang"><label>${l}</label><div class="duo">${h}</div></div>`;
  function rangs(f, p) {
    if (f === ERREUR) return ""; const S = ReglagesSite, l = S.LANGUES.slice(); if (p.langue && !l.some(x => x[0] === p.langue)) l.push([p.langue, p.langue]);
    const regles = [p.ptitre || p.pdesc ? "partage" : "", p.langue ? "langue" : "", p.teinte ? "couleur" : "", p.renvoi ? "renvoi" : ""].filter(Boolean);
    return pli("vue", "Comment elle paraît dans Google et dans un partage", `<div class="rgs-google"><div><p><b data-pg-nom></b><small data-pg-adresse></small></p></div><h5 data-pg-titre></h5><p data-pg-desc></p></div>${petit("", " data-pg-compte")}
        <div class="rgs-partage"><div class="rgs-vide" data-pg-image>Pas d'image</div><p><small data-pg-hote></small><b data-pg-ptitre></b><span data-pg-pdesc></span></p></div>`)
      + pli("plus", "Plus de réglages", ligne("Titre dans un partage", `<input type="text" data-c="ptitre" value="${esc(p.ptitre || "")}" placeholder="le même que dans Google">`)
        + `<div class="rang seul"><label>Description dans un partage</label></div><textarea data-c="pdesc" rows="2" placeholder="la même que dans Google">${esc(p.pdesc || "")}</textarea>${petit("Ce que montrent WhatsApp, Facebook et les autres quand on leur donne l'adresse de cette page.")}`
        + ligne("Langue", `<select data-c="langue"><option value="">Celle du site</option>${l.map(x => `<option value="${x[0]}"${x[0] === p.langue ? " selected" : ""}>${esc(x[1])}</option>`).join("")}</select>`) + petit("Pour une page traduite : les lecteurs d'écran la lisent avec le bon accent, et Google la montre au bon public.")
        + ligne("Barre du navigateur", `<input type="hidden" data-c="teinte" value="${esc(p.teinte || "")}"><input type="color" data-pg-teinte value="${esc(p.teinte || "#0b0a10")}"><button type="button" data-pg-sans${p.teinte ? "" : " hidden"}>Comme le site</button>`) + petit("Sa couleur autour de la page, sur un téléphone.")
        + ligne("Envoyer ailleurs", `<input type="text" data-c="renvoi" list="mep-pages" value="${esc(p.renvoi || "")}" placeholder="contact.html ou https://…">`) + petit("Qui ouvre cette page arrive tout de suite à cette adresse. La page reste ici, à régler. Vide : elle se montre, comme d'habitude."), regles.length ? "réglés : " + regles.join(", ") : "");
  }
  const AILLEURS = /^(https?:\/\/[^\s"'<>\\]+|(photos|fichiers|videos)\/[A-Za-z0-9._-]+|[a-z0-9][a-z0-9-]*\.html(#[\w-]+)?)$/;
  function net(p, f) {                 // → un souci à dire, ou rien ; range ce qui est saisi
    let u = String(p.renvoi || "").trim().replace(/^\.\.\//, ""); if (u && /^www\.|^[\w-]+(\.[\w-]+)*\.(ch|com|fr|org|net|eu|io)(\/|$)/i.test(u)) u = "https://" + u; if (u && /^[a-z0-9][a-z0-9-]*$/.test(u)) u += ".html"; p.renvoi = u;
    if (!u) return ""; if (!AILLEURS.test(u)) return "« Envoyer ailleurs » attend une page du site (contact.html) ou une adresse entière (https://…)."; const g = u.split("#")[0];
    if (g === f || g === adresseDe(p.adresse || f)) return "Cette page ne peut pas envoyer vers elle-même."; if (/\.html$/.test(g) && !/^https?:/.test(g) && !pagesVersion().includes(g)) return `La page « ${g} » n'existe pas.`;
    let t = g, vus = new Set([f]); while (t && /\.html$/.test(t) && !/^https?:/.test(t)) { if (vus.has(t)) return "Ces pages s'enverraient l'une à l'autre, sans fin."; vus.add(t); t = String((fichePage(t) || {}).renvoi || "").split("#")[0]; } return "";
  }
  function branche(f, p, cree) {       // l'aperçu suit ce qu'on écrit
    const q = s => $(s, dlg), met = (s, t) => { const e = q(s); if (e) e.textContent = t; }, lit = k => { const e = q(`[data-c="${k}"]`); return e ? e.value.trim() : ""; };
    dlg.querySelectorAll(".pg-plus").forEach(d => d.addEventListener("toggle", () => { ouverts_[d.dataset.pg] = d.open; }));
    let gab = {}, titreSeul = ""; const coupe = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + " …" : t;
    const suit = () => {
      if (!q("[data-pg-titre]")) return; const S = ReglagesSite, hote = S.hote(S.adresseMontree()) || "www.mon-site.ch", t = lit("titre") || titreSeul || lit("nom") || nomPage(f), d = lit("desc") || gab.desc || "", a = (lit("adresse") || f).replace(/\.html$/, ""), im = p.image || gab.image || S.imageMontree();
      met("[data-pg-nom]", S.nomSite() || hote); met("[data-pg-adresse]", hote + (a === "index" ? "" : " › " + a)); met("[data-pg-titre]", coupe(t, LIMITES.titre + 5)); met("[data-pg-desc]", coupe(d, LIMITES.desc + 5) || "Sans description, Google prend un passage de la page."); met("[data-pg-hote]", hote); met("[data-pg-ptitre]", lit("ptitre") || t); met("[data-pg-pdesc]", lit("pdesc") || d);
      met("[data-pg-compte]", [t.length > LIMITES.titre ? `Le titre est un peu long (${t.length} signes) : Google en coupera la fin, vers ${LIMITES.titre}.` : "", d.length > LIMITES.desc ? `La description aussi sera coupée (${d.length} signes), vers ${LIMITES.desc}.`.replace(t.length > LIMITES.titre ? "" : " aussi", "") : ""].filter(Boolean).join(" ") || "Titre et description ont une bonne longueur.");
      const v = q("[data-pg-image]"); if (v) { v.style.background = im ? `center/cover url("${S.adresseFichier(im).replace(/["\\\n]/g, "")}")` : ""; v.textContent = im ? "" : "Pas d'image"; }
    };
    dlg.addEventListener("input", suit, { signal: fini() }); suit();
    ReglagesSite.titreSansLeSien(f, version).then(t => { titreSeul = cree ? "" : t || ""; gab = ReglagesSite.gabaritDe(f) || {}; const H = q('[data-c="teinte"]'), T = q("[data-pg-teinte]"), c = reglagesSite().teinte || gab.teinte; if (T && !H.value && /^#[0-9a-f]{6}$/i.test(c || "")) T.value = c; suit(); }).catch(() => {});
    const T = q("[data-pg-teinte]"), H = q('[data-c="teinte"]'), B = q("[data-pg-sans]"); if (T) { T.oninput = () => { H.value = T.value; B.hidden = false; }; B.onclick = () => { H.value = ""; B.hidden = true; }; }
  }
  let ecoute = null; const fini = () => { if (ecoute) ecoute.abort(); ecoute = new AbortController(); return ecoute.signal; };
  const suit = (k, f, g) => { const p = (store.pages[k] || {}).page; if (p && p.renvoi && p.renvoi.split("#")[0] === f) { p.renvoi = g + p.renvoi.slice(f.length); marque(k); } };      // une page change d'adresse : celles qui y envoient suivent
  return { rangs, net, branche, suit, CLES };
})();
