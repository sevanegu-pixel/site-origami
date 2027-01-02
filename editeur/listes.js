/* Origami Atelier : les listes et les galeries du site.
   Les dates de l'agenda, les cartes des spectacles, l'équipe, les soutiens, les photos d'une galerie sont écrits par le gabarit (content.py). Quand
   on choisit l'une de ces entrées, ou un objet dedans, le haut du volet dit laquelle (« Date 3 sur 11 ») et de quoi en ajouter, la ranger, la retirer.
     Ajouter  une copie de l'entrée, juste après elle (copies.js) : ses textes, son lien, son image se changent ensuite comme les autres. Une
              photo : la même vignette, avec l'image qu'on choisit.
     Retirer  une entrée ajoutée ici s'en va ; une entrée du gabarit se masque sur tous les écrans (c.ote), et revient d'un clic. La visionneuse
              du site la saute (vivant.js). */
"use strict";
const PAS_ENTREE = /^(P|H[1-6]|SPAN|EM|STRONG|I|B|U|S|SMALL|SUP|SUB|MARK|TIME|BR|HR|LABEL|INPUT|TEXTAREA|SELECT|OPTION|IMG|PICTURE|SOURCE|VIDEO|AUDIO|IFRAME|CANVAS|SVG|UL|OL|DL|TABLE|THEAD|TBODY|MAIN|HEADER|FOOTER|NAV|BODY|SCRIPT|STYLE|SUMMARY)$/i;
const estPhoto = e => !!e && e.nodeType === 1 && e.hasAttribute("data-full") && e.tagName !== "IMG" && !!e.querySelector("img");      // une vignette que le site ouvre en grand
const pareillesDe = e => e.parentElement ? mepEnfants(e.parentElement).filter(x => x === e || pareilles(x, e)) : [e];
const seVoit = e => win.getComputedStyle(e).display !== "none";
function estEntree(e) {               // une entrée d'une liste ou d'une galerie du site : elle a ses pareilles à côté d'elle
  if (!e || e.nodeType !== 1 || PAS_ENTREE.test(e.tagName) || e.ownerSVGElement) return false;
  const p = e.parentElement; if (!p || p === doc.body || (p.tagName === "MAIN" && !/^(A|ARTICLE|FIGURE)$/.test(e.tagName)) || p.id === "mep-page" || e.closest("nav,header details,mep-a,mep-s,mep-f,mep-o,mep-c,.lightbox,[hidden],[aria-hidden='true']")) return false;
  if (estPhoto(e) || /^(LI|TR)$/.test(e.tagName)) return true;
  if (!e.firstElementChild || estFond(e) || estSepSite(e) || /^(absolute|fixed)$/.test(win.getComputedStyle(e).position)) return false;
  return (classesDe(e).length > 0 || /^(ARTICLE|FIGURE|DT|DD)$/.test(e.tagName)) && pareillesDe(e).length > 1;
}
function entreeListe(e) {             // celle où est e (ou e lui-même)
  for (let x = e; x && x !== doc.body && !/^MEP-/.test(x.tagName); x = x.parentElement) if (estEntree(x)) return x;
  return null;
}
function colonneDe(x) {               // dans une galerie en colonnes, celle d'une photo : une photo de plus vient dans une colonne de plus
  const p = x.parentElement, q = p && p.parentElement, bon = c => { const l = mepEnfants(c); return l.length > 0 && l.every(estPhoto); };
  if (!q || q.tagName === "MAIN" || q === doc.body || !bon(p)) return null;
  const l = mepEnfants(q).filter(c => !c.hasAttribute("data-mep-z")); return l.length > 1 && l.every(c => c.tagName === p.tagName && c.className === p.className && bon(c)) ? p : null;
}
const sontPhotos = G => [...G.querySelectorAll("[data-full]")].filter(estPhoto);
function motsEntree(e) {              // [« Date », « une date », « ajoutée »…] : de quoi parler d'elle
  if (estPhoto(e)) return ["Photo", "une photo", "Photos"];
  if (e.tagName === "LI" && (e.hasAttribute("data-iso") || e.querySelector("time"))) return ["Date", "une date", "Dates"];
  if (/(^|[-_ ])(card|carte|fiche)/i.test(e.className)) return ["Carte", "une carte", "Cartes"];
  if (e.tagName === "P") return ["Paragraphe", "un paragraphe", "Paragraphes"];
  if (/^(A|BUTTON)$/.test(e.tagName) && !e.firstElementChild) { const n = nomDe(e); return [n, "un " + n.toLowerCase(), n + "s"]; }
  return ["Entrée", "une entrée", "Entrées"];
}
function motsDits(e) {                // ce qu'elle dit, en quelques mots (une photo : sa description)
  const im = e.querySelector("img"), w = doc.createTreeWalker(e, 4), l = []; for (let t; (t = w.nextNode());) if (t.data.trim() && !/^(SCRIPT|STYLE)$/.test(t.parentElement.tagName)) l.push(t.data);
  const t = (estPhoto(e) ? im.getAttribute("alt") || im.getAttribute("src").replace(/^.*\/|(-\d+)?\.\w+$/g, "") : l.join(" ") || (im && im.getAttribute("alt")) || "").replace(/\s+/g, " ").trim();
  return t.length > 30 ? t.slice(0, 29).trim() + "…" : t || "sans texte";
}
const otee = e => { const it = P.el[selecteur(e)]; return !!(it && it.c && it.c.ote && it.d && it.d.hide); };

/* ---------- le haut du volet ---------- */
let rangees = [];                     // ce qu'il propose : [{ e (l'entrée), l (ses pareilles, dans l'ordre), mots, otees }] ; ou { liste, … } quand c'est la liste elle-même qui est choisie
function rangeeDe(e) {
  const photo = estPhoto(e), col = photo && colonneDe(e), l = photo ? sontPhotos((col || e).parentElement) : pareillesDe(e);
  return { e, l: l.filter(x => x === e || seVoit(x)), otees: l.filter(otee), mots: motsEntree(e) };
}
function rangListes(e) {              // e : l'objet choisi
  rangees = []; if (!e || sels.length !== 1 || estAjout(sel) || estSection(sel) || e === doc.body || e.closest("nav,mep-a,mep-s,mep-f") || e.ownerSVGElement) return "";
  const x = entreeListe(e);
  if (x !== e && /^(P|A|BUTTON)$/.test(e.tagName) && !e.closest("header") && e.parentElement.tagName !== "MAIN" && pareillesDe(e).length > 1 && texteDirect(e)) rangees.push(rangeeDe(e));      // un paragraphe, un bouton parmi d'autres
  if (x !== e) {                      // la liste elle-même
    const G = sontPhotos(e), l = G.length > 1 ? G : mepEnfants(e).filter(estEntree), tout = G.length > 1 || (l.length > 0 && l.length >= mepEnfants(e).filter(y => !bruit(y) && !y.hasAttribute("data-mep-z")).length / 2);
    if (l.length && tout && (G.length < 2 || G.every(y => { const c = colonneDe(y); return (c || y).parentElement === e; }))) rangees.push({ liste: e, l: l.filter(seVoit), otees: l.filter(otee), mots: motsEntree(l[0]) });
  }
  if (x) rangees.push(rangeeDe(x));
  return rangees.map((r, i) => {
    const [mot, un, plusieurs] = r.mots, n = r.l.length, k = r.l.indexOf(r.e), photo = mot === "Photo", partie = !!r.e && otee(r.e), b = (act, texte, titre, off) => bouton(act, texte, ` data-i="${i}" title="${esc(titre)}"${off ? " disabled" : ""}`);
    return `<div class="fil fonds"><span>${r.liste ? n ? `${n} ${(n > 1 ? plusieurs : mot).toLowerCase()}` : `Plus ${/^une/.test(un) ? "aucune" : "aucun"} ${mot.toLowerCase()}` : partie ? `${mot} retiré${/^une/.test(un) ? "e" : ""} de la page` : `${mot} ${k + 1} sur ${n}`}</span>`
      + b(photo ? "listePhotos" : "listePlus", `＋ Ajouter${r.liste ? " " + un : ""}${photo ? "…" : ""}`, photo ? "Choisir une ou plusieurs photos : elles se rangent juste après" + (r.liste ? " la dernière" : " celle-ci") : `Pareil${/^une/.test(un) ? "le" : ""}, juste après ${r.liste ? "la dernière entrée" : "l'objet choisi"} : ses textes et son lien se changent ensuite`)
      + (r.liste || partie ? "" : b("listeMonte", "▲", "La faire passer avant la précédente", k < 1) + b("listeDescend", "▼", "La faire passer après la suivante", k === n - 1) + b("listeOte", "Retirer", `${estCopie(r.e) ? "Supprimer" : "Retirer"} ${/^une/.test(un) ? "cette" : "ce"} ${mot.toLowerCase()}, sur tous les écrans (⌘Z revient en arrière)`)) + "</div>"
      + (r.otees.length ? `<div class="fil fonds"><span>Retiré${/^une/.test(un) ? "e" : ""}${r.otees.length > 1 ? "s" : ""}</span>${r.otees.slice(0, 8).map((y, j) => `<button data-act="listeRemet" data-i="${i}" data-n="${j}" title="Remettre dans la page">↺ ${esc(motsDits(y))}</button>`).join("")}${r.otees.length > 8 ? `<span>et ${r.otees.length - 8} de plus, dans « Masqués »</span>` : ""}</div>` : "")
      + (!r.liste && jourDe(r.e) ? `<div class="rang"><label>Jour</label><div class="duo"><input type="date" data-jour="${i}" value="${jourDe(r.e)}"></div></div>${r.e.hasAttribute("data-iso") && jourDe(r.e) < aujourdhui() ? `<p class="petit">Ce jour est passé : le visiteur ne voit plus cette date.</p>` : ""}` : "");
  }).join("");
}
function brancheListes() {
  panneau.querySelectorAll("[data-jour]").forEach(c => { c.onchange = () => { const r = rangees[+c.dataset.jour]; if (r && /^\d{4}-\d{2}-\d{2}$/.test(c.value)) changeJour(r.e, c.value); }; });
}

/* ---------- ajouter, ranger, retirer ---------- */
function neuves(l, mot) {             // l : les repères de ce qui vient d'être ajouté
  sels = l; sel = l[l.length - 1]; rendu(); valide(); peint();
  const n = trouve(sel); if (n) montre(n);
  dit(mot + (copieDe(sel) && copieDe(sel).partout ? " Sur toutes les pages." : " Sur cette page seulement."), 7000);
}
function ajouteEntree(x) {            // une de plus, juste après
  const non = refusCopie(x); if (non) { dit(non, 8000); return; }
  const [mot, un] = motsEntree(x), f = /^une/.test(un), date = !!jourDe(x, true);
  neuves([poseSite(ficheSite(selecteur(x)), x)], `${mot} ajouté${f ? "e" : ""} : double-clic sur ses textes pour les réécrire${date ? ", et son jour en haut du volet" : ""}.`);
}
const SANS_IMAGE = ["src", "alt", "full", "cag", "posx", "posy", "zoom"];      // ce qui, sur une vignette, ne vaut que pour son image
function ajoutePhotos(x) {
  const base = colonneDe(x) || x, non = refusCopie(base); if (non) { dit(non, 8000); return; }
  const f = ficheSite(selecteur(base)); f.dedans.forEach(d => { SANS_IMAGE.forEach(k => delete (d.it.c || {})[k]); });
  choisirPhoto((srcs, ms) => {
    let ref = base; if (!ref.isConnected) return;
    const l = srcs.map((src, i) => {
      ref = trouve(poseSite(f, ref, false, r => {
        const b = estPhoto(r) ? r : r.querySelector("[data-full]"), im = b.querySelector("img"); r.querySelectorAll("[data-full]").forEach(y => { if (y !== b) y.remove(); });
        im.setAttribute("src", src); im.removeAttribute("srcset"); im.removeAttribute("sizes"); im.setAttribute("alt", ms && ms[i] && ms[i].f && ms[i].f.alt || ""); b.setAttribute("data-full", grandFichier(src));
      })); return ref;
    });
    if (l.length) neuves(l.map(selecteur), l.length > 1 ? `${l.length} photos ajoutées.` : "Photo ajoutée.");
  }, true);
}
function bougeEntree(x, sens) {       // avant la précédente, ou après la suivante ; une photo d'une galerie en colonnes : d'abord dans sa colonne, puis avec elle
  let e = x; const c = estPhoto(x) && colonneDe(x), rang = y => pareillesDe(y).filter(z => z === y || seVoit(z));
  if (c && !rang(x)[rang(x).indexOf(x) + sens]) e = c;
  const v = rang(e)[rang(e).indexOf(e) + sens]; if (!v) { dit(sens < 0 ? "C'est déjà la première place" : "C'est déjà la dernière place"); return; }
  reordonne(e, v, sens < 0); const n = trouve(sel); if (n) amene(n, "center");
}
function retireEntree(x) {            // sur tous les écrans. Rend « copie » (partie pour de bon), « ote » (masquée, elle se remet), ou rien (elle ne peut pas partir : la raison est dite). Reste à appeler rendu(), valide() et peint()
  const c = estPhoto(x) && colonneDe(x), e = c && mepEnfants(c).filter(seVoit).length < 2 ? c : x, s = selecteur(e);      // la dernière photo d'une colonne part avec sa colonne
  if (copieDe(s)) { const non = refusRetrait(s); if (non) { dit(non, 9000); return ""; } retireCopie(s); return "copie"; }
  [...new Set([e, x])].forEach(y => { const it = itemDe(selecteur(y), true); ["d", "m"].concat(it.t ? ["t"] : []).forEach(k => { (it[k] = it[k] || {}).hide = true; }); it.c.ote = 1; });
  return "ote";
}
const aRetirer = e => entreeListe(e) === e ? e : e.tagName === "IMG" && estPhoto(e.parentElement) ? e.parentElement : null;      // « Supprimer » sur l'entrée d'une liste, ou sur l'image d'une vignette, retire l'entrée ; sur un objet dedans, il ne masque que lui
const motRetrait = e => { const v = estCopie(e) ? e : aRetirer(e); return !v ? "" : estCopie(v) ? "Supprimer la copie" : `Retirer ${/^une/.test(motsEntree(v)[1]) ? "cette" : "ce"} ${motsEntree(v)[0].toLowerCase()}`; };
function oteEntree(x) {
  const c = estPhoto(x) && colonneDe(x), l = rangeeDe(x).l, k = l.indexOf(x), suite = l[k + 1] || l[k - 1] || (c || x).parentElement, [mot, un] = motsEntree(x), f = /^une/.test(un), r = retireEntree(x); if (!r) return;
  sel = suite && suite.isConnected && suite !== doc.body ? selecteur(suite) : null; sels = sel ? [sel] : []; rendu(); valide(); peint();
  dit(r === "copie" ? `${mot} supprimé${f ? "e" : ""}. ⌘Z ${f ? "la" : "le"} fait revenir.` : `${mot} retiré${f ? "e" : ""}, sur tous les écrans. « ↺ », en haut du volet, ${f ? "la" : "le"} remet.`, 7000);
}
function remontre(s) {                // un objet masqué se montre de nouveau ; une entrée retirée revient sur tous les écrans, avec sa colonne
  const it = P.el[s]; if (!it) return; if (it.cache) { porteeMasque(it, false); return; }      // caché sur cette page seulement (« Aucun » en-tête, entetes.js) : il se montre de nouveau sur tous les écrans
  if (!(it.c && it.c.ote)) { delete geoDe(s, true).hide; return; }
  delete it.c.ote; chaqueGeo(it, g => { delete g.hide; });
  const e = trouve(s), c = e && estPhoto(e) && colonneDe(e), l = c ? [c] : e ? mepEnfants(e).filter(estPhoto).slice(0, 1) : [];
  l.forEach(y => { const k = selecteur(y); if (P.el[k] && P.el[k].c && P.el[k].c.ote) { delete P.el[k].c.ote; chaqueGeo(P.el[k], g => { delete g.hide; }); } });
}

/* ---------- le jour d'une date ajoutée ---------- */
/* Une date du gabarit a son jour dans content.py. Une date ajoutée ici porte celui de la date qu'elle copie, dans son HTML : plusieurs versions du
   site retirent d'elles-mêmes une date passée d'après lui. Le changer récrit aussi le texte, tant qu'il dit un jour. */
const MOIS_LONGS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], MOIS_BREFS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MOTIF_JOUR = (() => { const j = "(?:1er|\\d{1,2})", m = `(?:${MOIS_LONGS.concat(MOIS_BREFS.map(x => x.replace(".", "\\."))).join("|")})`; return new RegExp(`^\\s*(?:du\\s+)?${j}(?:\\s*${m})?(?:\\s*(?:–|-|et|au)\\s*${j})?\\s*${m}\\s+\\d{4}(\\s+à\\s.*)?\\s*$`, "i"); })();
const diJour = iso => { const [a, m, j] = iso.split("-").map(Number); return `${j === 1 ? "1er" : j} ${MOIS_LONGS[m - 1]} ${a}`; };
function jourDe(e, tous) {            // le jour d'une date ajoutée (tous : ou d'une date du gabarit), « 2027-02-07 »
  if (!e || (!tous && !estCopie(e))) return "";
  const t = e.querySelectorAll("time[datetime]"), j = e.getAttribute("data-iso") || (t.length === 1 ? t[0].getAttribute("datetime") : "") || ""; return (/^\d{4}-\d{2}-\d{2}/.exec(j) || [""])[0];
}
function ecritJour(r, vieux, neuf) {  // r : une entrée, ou le bout de texte qu'on y a réécrit
  const [a, m, j] = vieux.split("-").map(Number), [a2, m2, j2] = neuf.split("-").map(Number), w = document.createTreeWalker(r, 4);
  for (let t; (t = w.nextNode());) {
    const v = t.data.trim(), d = MOTIF_JOUR.exec(v), dansTime = r.tagName === "TIME" || !!t.parentElement.closest("time"), n = d ? diJour(neuf) + (d[1] || "") : !dansTime ? null : v === String(j) || v === "1er" ? String(j2) : v === MOIS_BREFS[m - 1] ? MOIS_BREFS[m2 - 1] : v === MOIS_LONGS[m - 1] ? MOIS_LONGS[m2 - 1] : v === String(a) ? String(a2) : null;
    if (n != null) t.data = t.data.replace(v, () => n);
  }
}
function listeDuJour(x, j) {          // la liste de l'agenda où ce jour se range, pour la copie x : les dates à venir, ou les dates passées de son année. Rien : la page n'a pas de liste pareille
  const q = x.p && elementDe(x.p), auj = aujourdhui(), passe = j < auj; if (!q || !srcPage) return null;
  const u = [...srcPage.doc.body.getElementsByTagName(q.tagName)].find(u => { const l = telleZone(u, q) ? memeSorte(u, "li").map(jourVu).filter(Boolean) : [], t = avantZone(u); return l.length && l.every(k => (k < auj) === passe) && (!passe || !/^\d{4}$/.test(t) || t === j.slice(0, 4)); });
  return u ? viseChemin(rangs(u)) : null;
}
function changeJour(e, neuf) {        // le jour d'une date ajoutée. Elle va dans la liste où il se range : d'elle-même quand elle quitte les dates à venir (datesPassees, copies.js), ou reposée là quand elle vient des dates passées
  const s = selecteur(e), vieux = jourDe(e), avant = e.parentElement; if (!copieDe(s) || !vieux || vieux === neuf) return;
  let k = refaitCopie(s, r => {
    ecritJour(r, vieux, neuf); if (r.hasAttribute("data-iso")) r.setAttribute("data-iso", neuf);
    r.querySelectorAll("time[datetime]").forEach(t => t.setAttribute("datetime", t.getAttribute("datetime").replace(vieux, neuf)));
  });
  Object.keys(P.el).forEach(q => { const c = P.el[q].c; if (q.indexOf(k) || !c || c.html == null) return; const t = document.createElement(/time/.test(q.slice(k.length)) ? "time" : "i"); t.innerHTML = c.html; ecritJour(t, vieux, neuf); c.html = t.innerHTML; });
  rendu(); let n = trouve(k); if (!n) { valide(); peint(); return; }
  const auj = aujourdhui(), passe = neuf < auj, an = neuf.slice(0, 4), iso = n.hasAttribute("data-iso"), jours = u => memeSorte(u, "li").filter(x => !estCopie(x)).map(jourVu).filter(Boolean), passees = u => { const l = jours(u); return l.length > 0 && l.every(j => j < auj); };
  const la = iso || n.__mepPasse || !passees(n.parentElement) ? null : listeDuJour(copieDe(k), neuf);
  if (la && la !== n.parentElement) {
    const d = memeSorte(la, "li").filter(jourVu), g = jours(la), monte = g.length > 1 ? g[0] < g[g.length - 1] : !passe, ref = d.find(x => monte ? jourVu(x) > neuf : jourVu(x) < neuf);
    const k2 = poseSite(ficheSite(k), ref || d[d.length - 1], !!ref); sel = k2; sels = [k2]; retireCopie(k); rendu(); n = trouve(k2);
  }
  valide(); peint(); const p = n.parentElement, partie = p !== avant, t = avantZone(p); if (partie) amene(n, "center");
  dit(iso && passe ? "Ce jour est passé : le visiteur ne verra pas cette date. Dans cette version du site, la liste des dates à venir retire d'elle-même celles qui sont passées."
    : passe && (!passees(p) ? jours(p).length : /^\d{4}$/.test(t) && t !== an) ? `Ce jour est passé, et cette page n'a pas de liste pour les dates de ${an} : celle-ci reste parmi ${passees(p) ? "celles de " + t : "les dates à venir"}.`
    : !passe && passees(p) ? "Ce jour est à venir, mais cette liste est celle des dates passées. Pour l'annoncer, ajouter plutôt une date depuis la liste des dates à venir."
    : partie ? passe ? `Ce jour est passé : la date a rejoint celles de ${an}, parmi les dates passées.` : "La date a rejoint les dates à venir."
    : "Jour changé, dans son texte aussi.", 8000);
}

const FAITS_LISTE = (() => {
  const de = ev => rangees[+ev.currentTarget.dataset.i], bout = r => r.e || r.l[r.l.length - 1] || r.otees[0];
  return {
    remet: () => { remontre(sel); rendu(); valide(); peint(); const n = trouve(sel); if (n) montre(n); },
    listePlus: ev => { const r = de(ev); if (r && bout(r)) ajouteEntree(bout(r)); }, listePhotos: ev => { const r = de(ev); if (r && bout(r)) ajoutePhotos(bout(r)); },
    listeMonte: ev => { const r = de(ev); if (r) bougeEntree(r.e, -1); }, listeDescend: ev => { const r = de(ev); if (r) bougeEntree(r.e, 1); },
    listeOte: ev => { const r = de(ev); if (r) oteEntree(r.e); },
    listeRemet: ev => { const r = de(ev), e = r && r.otees[+ev.currentTarget.dataset.n]; if (!e) return; const s = selecteur(e); remontre(s); sel = s; sels = [s]; rendu(); valide(); peint(); const n = trouve(s); if (n) montre(n); },
  };
})();
