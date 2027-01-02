/* Origami Atelier : ce que les éléments du site eux-mêmes règlent encore (lot 20).
   - Une vidéo du site : lecture automatique, boucle, son, commandes, image d'attente (c.vid ; attributs écrits par attrsSite, moteur.js).
   - Une vidéo de YouTube ou de Vimeo intégrée par le gabarit (une <iframe>) : son adresse et sa lecture (c.cadre, filmAdresse).
   - Un formulaire du site : à qui il part, l'objet du mail, le mot après l'envoi (c.form ; lu par mep.formulaires) ; un champ : son texte
     d'aide, obligatoire ou non, sa sorte, son nom dans le mail (c.champ).
   - Un lien : choisir un fichier du site au lieu de taper l'adresse ; une image ou une zone du site qui mène quelque part d'un clic
     (c.lien, c.lienc ; vivant.js, liensSite).
   - Les animations faites par le script du gabarit (apparition au défilement, parallaxe, œil et étoiles qui tournent, logo qui se cache…) :
     l'appli les repère (scriptsDe : ce qu'un script a changé aux classes et au style de l'élément, comparé à la page d'origine, et ce qu'il
     change pendant qu'on travaille) et peut les couper (c.fige : mep.figeScript sur le site, figeEditeur ici). */
"use strict";
let srcPage = null;                   // { href, t, doc } : la page telle que le serveur l'envoie, avant tout script (t : son texte ; doc : lue, sans ce que l'appli y a ajouté)
const scriptsVus = new WeakMap();     // élément → { cls: Set, props: Set, snap: { class, style } } : ce qu'un script du gabarit y change
const SANS_SCRIPT = /^(mep|noimg|scrolled$)/;      // les classes de l'appli, et l'état « après défilement » (etats.js)
function suitScripts() {              // une page s'ouvre dans l'éditeur (editeur.js)
  const d = doc, w = win; if (!d || !w) return;
  srcPage = null; srcCopies.clear();
  const href = w.location.href.replace(/[?#].*$/, "");
  try { fetch(href).then(r => r.ok ? r.text() : "").then(t => { if (t && doc === d) { srcPage = { href, t, doc: pageNue(t) }; if (P.cop.length) { d.querySelectorAll("[data-mep-c]").forEach(n => { n.__mepV = null; }); if (!depart && !enTexte) rendu(); eveilleCopies(true); } } }).catch(() => {}); } catch (e) {}
  if (!w.MutationObserver || d.__mepScripts) return;
  d.__mepScripts = new w.MutationObserver(l => { if (doc !== d) return; noteScripts(l); figeEditeur(); suitVolet(); veilleCopies(l); });      // une page qu'on quitte ne compte plus
  d.__mepScripts.observe(d.documentElement, { subtree: true, attributes: true, attributeFilter: ["class", "style"], attributeOldValue: true });
  // ce qui ne tourne qu'au défilement (la roue de l'accueil) se repère sans attendre que la page défile : un pixel, aller et retour, le temps de deux images (ou d'un instant : une page lourde fait attendre ses premières images)
  const y = w.scrollY, retour = () => { if (doc === d && !rendue && Math.abs(w.scrollY - y) <= 1.5) w.scrollTo({ top: y, behavior: "instant" }); rendue = true; }; let rendue = false;
  w.scrollTo({ top: y + 1, behavior: "instant" }); if (w.scrollY === y && y) w.scrollTo({ top: y - 1, behavior: "instant" });
  w.requestAnimationFrame(() => w.requestAnimationFrame(retour)); setTimeout(retour, 150);
}
let scriptsDits = null, scriptsMinute = 0;      // ce que le volet dit de l'objet choisi : « repère|mots » (rien : il n'en parle pas)
function suitVolet() {                // une animation repérée après coup (on a défilé jusqu'à l'objet choisi dans les calques) : le volet la propose, sauf pendant une saisie ou un geste
  if (scriptsMinute || scriptsDits == null) return;
  scriptsMinute = setTimeout(() => {
    scriptsMinute = 0; const e = doc && mode === "edit" && sel && sels.length === 1 && trouve(sel); if (!e || scriptsDits == null) return;
    if (scriptsDits === sel + "|" + nomsScripts(scriptsDe(e)).join() || panneau.contains(document.activeElement) || panneau.querySelector(":active")) return;
    peint();
  }, 400);
}
function noteScripts(l) {             // l : les changements vus par l'observateur
  l.forEach(m => {
    const e = m.target; if (e.nodeType !== 1 || e.closest("mep-a,mep-s,mep-f,mep-o")) return;
    let v = scriptsVus.get(e); if (!v) scriptsVus.set(e, v = { cls: new Set(), props: new Set(), snap: {} });
    if (!(m.attributeName in v.snap)) v.snap[m.attributeName] = m.oldValue;
    if (m.attributeName === "class") { const a = (m.oldValue || "").split(/\s+/).filter(Boolean), b = [...e.classList]; a.concat(b).forEach(c => { if (!SANS_SCRIPT.test(c) && (a.includes(c) !== b.includes(c))) v.cls.add(c); }); }
    else { const t = document.createElement("i"); t.setAttribute("style", m.oldValue || ""); const ks = new Set([...e.style, ...t.style]); ks.forEach(k => { if (!/^--(mw|mep)/.test(k) && t.style.getPropertyValue(k) !== e.style.getPropertyValue(k)) v.props.add(k); }); }
  });
}
function origineSrc(e) {              // l'élément de la page d'origine qui correspond à e, s'il se trouve (dans une copie : ce qu'elle a gardé)
  if (!srcPage || !e || e.closest("mep-a,mep-s,mep-f,mep-o")) return null;
  const o = srcDe(cheminDe(e)); return o && o.tagName === e.tagName ? o : null;
}
function scriptsDe(e) {               // { cls: […], props: […] } : ce qu'un script du gabarit change sur e
  const v = scriptsVus.get(e), cls = new Set(v ? v.cls : []), props = new Set(v ? v.props : []), o = origineSrc(e);
  if (o) {
    const a = [...o.classList]; [...e.classList].forEach(c => { if (!a.includes(c) && !SANS_SCRIPT.test(c)) cls.add(c); });
    const t = doc.createElement("i"); t.setAttribute("style", o.getAttribute("style") || ""); [...e.style].forEach(k => { if (!/^--(mw|mep)/.test(k) && t.style.getPropertyValue(k) !== e.style.getPropertyValue(k)) props.add(k); });
  }
  return { cls: [...cls], props: [...props], cache: !!etatCache(e) };
}
function etatCache(e) {               // un objet fixé à l'écran que la feuille du gabarit sait cacher d'une classe (le logo qui se retire quand la page descend) : cette classe
  if (!/fixed|sticky/.test(win.getComputedStyle(e).position)) return "";
  let r = "";
  const lit = regles => { for (const x of regles) {
    if (r) return; if (!x.selectorText) { if (x.cssRules) lit(x.cssRules); continue; }
    if (x.style.opacity !== "0" && x.style.visibility !== "hidden" && x.style.display !== "none") continue;
    x.selectorText.split(",").forEach(s => (s.match(/\.[\w-]+(?=[^\s>+~]*$)/g) || []).forEach(c => { if (e.classList.contains(c.slice(1))) return; try { if (e.matches(s.trim().replace(c, "") || "*")) r = c.slice(1); } catch (er) {} }));
  } };
  [...doc.styleSheets].forEach(f => { if (!/^mep/.test((f.ownerNode || {}).id || "")) try { lit(f.cssRules); } catch (er) {} });
  return r;
}
function nomsScripts(x) {             // ce que fait l'animation, en mots
  const n = new Set(); if (x.cache) n.add("se cache quand la page descend");
  x.cls.forEach(c => n.add(/^(in|rv.*|reveal.*|visible|is-visible|shown|vu|seen)$/.test(c) ? "apparition au défilement" : /hide|cache/.test(c) ? "se cache quand la page descend" : "change d'allure"));
  x.props.forEach(p => n.add(p === "--rot" || p === "rotate" ? "tourne avec le défilement" : /^--(sc|s|k)$/.test(p) || p === "scale" ? "change de taille" : /^--(py|y|x|cx|cy|t)$/.test(p) || p === "translate" ? "glisse avec le défilement (parallaxe)" : /^--(r|sk)$/.test(p) ? "se déforme" : p === "--d" ? "attend avant d'apparaître" : p === "transform" ? "bouge" : "change d'allure"));
  return [...n];
}
const figes = () => Object.keys(P.el || {}).filter(s => P.el[s] && P.el[s].c && P.el[s].c.fige);
const invisible = e => { const c = win.getComputedStyle(e); return +c.opacity < 0.05 || c.visibility === "hidden" || c.display === "none" || /inset\([^)]*(100|[5-9]\d(\.\d+)?)%|(circle|ellipse)\(0/.test(c.clipPath); };
/* Couper une animation, c'est rendre l'objet comme la page d'origine le donne. Mais si elle le cache en attendant que le script le montre
   (« rv » déjà dans la page, puis « in »), il disparaîtrait : on garde alors les classes que le script ajoute, sans leur mouvement.
   Rend « true » (l'état de départ suffit), les classes à garder, ou « false » si l'objet resterait caché malgré elles. */
function gardeFige(e) {
  const o = origineSrc(e), v = scriptsVus.get(e), src = o ? o.getAttribute("class") || "" : v && "class" in v.snap ? v.snap.class || "" : null;
  if (src == null) return true;
  const base = src.split(/\s+/).filter(Boolean), plus = [...e.classList].filter(c => !base.includes(c) && !SANS_SCRIPT.test(c)), mep = [...e.classList].filter(c => /^mep/.test(c));
  const obs = doc.__mepScripts, cls = e.getAttribute("class"), sty = e.getAttribute("style");
  if (obs && obs.takeRecords) noteScripts(obs.takeRecords());      // ce que l'essai ci-dessous change n'est pas l'œuvre d'un script
  const vuAvec = l => { e.setAttribute("class", l.concat(mep).join(" ")); return !invisible(e); };
  e.style.setProperty("transition", "none", "important"); e.style.setProperty("animation", "none", "important");
  const r = vuAvec(base) ? true : plus.length && vuAvec(base.concat(plus)) ? plus.join(" ") : false;
  if (cls == null) e.removeAttribute("class"); else e.setAttribute("class", cls);
  if (sty == null) e.removeAttribute("style"); else e.setAttribute("style", sty);
  if (obs && obs.takeRecords) obs.takeRecords();
  return r;
}
function figeEditeur() {              // dans l'éditeur aussi, ce qui est coupé reste comme dans la page d'origine
  if (!doc) return;
  figes().forEach(s => {
    const e = trouve(s); if (!e) return;
    const o = origineSrc(e), v = scriptsVus.get(e) || { snap: {} };
    const cls = o ? o.getAttribute("class") : "class" in v.snap ? v.snap.class : null, sty = o ? o.getAttribute("style") : "style" in v.snap ? v.snap.style : null;
    if (cls != null || o) { const g = P.el[s].c.fige, a = ((cls || "") + (typeof g === "string" ? " " + g : "")).split(/\s+/).filter(Boolean); [...e.classList].forEach(c => { if (!a.includes(c) && !/^mep/.test(c)) e.classList.remove(c); }); a.forEach(c => { if (!e.classList.contains(c)) e.classList.add(c); }); }
    if (sty != null || o) { const t = doc.createElement("i"); t.setAttribute("style", sty || ""); [...e.style].reverse().forEach(k => { if (/^--(mw|mep)/.test(k)) return; const w = t.style.getPropertyValue(k); if (w !== e.style.getPropertyValue(k)) { if (w) e.style.setProperty(k, w, t.style.getPropertyPriority(k)); else e.style.removeProperty(k); } }); [...t.style].forEach(k => { if (e.style.getPropertyValue(k) !== t.style.getPropertyValue(k)) e.style.setProperty(k, t.style.getPropertyValue(k), t.style.getPropertyPriority(k)); }); }
  });
}
/* ---------- le volet ---------- */
const nomContenu = (e, h) =>           // l'icône et le nom de la rubrique « Contenu » d'un élément du site, selon ce qu'elle règle (barreRubriques, panneau.js)
  e && cadreDe(e) ? ["▶", "Vidéo"] : e && h.includes(' data-g="formsite"') ? ["✉", e.matches("input,textarea,select") ? "Champ" : "Formulaire"] : / data-g="(lien|lienclic)"/.test(h) ? ["🔗", "Lien"] : ["✦", "Contenu"];
const avantGabarit = (e, a) => { const o = e.__mepAttrs && a in e.__mepAttrs ? e.__mepAttrs[a] : e.getAttribute(a); return o != null; };      // ce que le gabarit avait mis, avant tout réglage
function reglagesVideoSite(e) {       // dans le groupe « Vidéo » d'une vidéo du site
  const g = k => avantGabarit(e, k), c = (P.el[sel] || {}).c || {}, v = c.vid || {}, auto = ouiNon(v.auto) ?? g("autoplay"), son = ouiNon(v.son) ?? !g("muted");
  return `${sous("Lecture")}${choix("Lecture automatique", "c.vid.auto", [["", `Comme le gabarit (${g("autoplay") ? "oui" : "non"})`], ["1", "Oui, dès qu'elle paraît"], ["0", "Non, elle attend un clic"]], true)}
    ${choix("En boucle", "c.vid.boucle", [["", `Comme le gabarit (${g("loop") ? "oui" : "non"})`], ["1", "Oui"], ["0", "Non, une seule fois"]])}
    ${choix("Son", "c.vid.son", [["", `Comme le gabarit (${g("muted") ? "coupé" : "avec le son"})`], ["0", "Coupé"], ["1", "Avec le son"]], true)}
    ${choix("Commandes", "c.vid.cmd", [["", `Comme le gabarit (${g("controls") ? "visibles" : "cachées"})`], ["1", "Visibles (lecture, son, plein écran)"], ["0", "Cachées"]])}
    ${auto && son ? `<p class="petit">Les navigateurs ne lancent pas tout seuls une vidéo avec le son : elle attendra que le visiteur clique (« Commandes » visibles), ou se lancera sans le son.</p>` : ""}
    ${sous("Image d'attente")}<div class="outils">${bouton("vposter", v.poster ? "Changer l'image…" : "Choisir une image…", ' title="L\'image montrée tant que la vidéo n\'est pas lancée ou pas encore chargée"')}${v.poster ? bouton("vposterRetire", "Retirer") : ""}</div>
    <p class="petit">Dans l'éditeur, une vidéo ne se lance pas toute seule : « Naviguer » la montre comme au visiteur.</p>`;
}
const cadreDe = e => !e ? null : e.tagName === "IFRAME" ? e : e.children.length === 1 && e.firstElementChild.tagName === "IFRAME" ? e.firstElementChild : null;
function groupeCadreSite(e) {         // une vidéo de YouTube ou de Vimeo que le gabarit intègre
  const f = cadreDe(e); if (!f || e.closest("mep-a")) return "";
  if (f !== e) return groupe("cadresite", "Vidéo intégrée", `<p class="petit">Cette zone contient une vidéo de YouTube ou de Vimeo.</p><div class="outils">${bouton("cadreChoisit", "Régler la vidéo")}</div>`, true);
  const c = (P.el[sel] || {}).c || {}, d = c.cadre || {}, u = d.url ? filmAdresse(Object.assign({}, d, { source: /youtu/.test(d.url) ? "youtube" : "vimeo" })) : "";
  return groupe("cadresite", "Vidéo intégrée", `${champ("Adresse de la vidéo", "c.cadre.url", f.getAttribute("src") || "https://vimeo.com/… ou https://youtu.be/…", null, true)}
    ${d.url && !u ? alerte("Cette adresse n'est pas reconnue : coller celle de la page de la vidéo, sur YouTube ou Vimeo.") : ""}
    ${d.url ? coche("c.cadre.auto", "Lecture automatique (sans le son)") + coche("c.cadre.boucle", "En boucle") + coche("c.cadre.muet", "Sans le son") + `<div class="rang seul"><label><input type="checkbox" data-k="c.cadre.commandes" data-faux="1"> Commandes cachées</label></div>` : ""}
    <p class="petit">${d.url ? "La vidéo du gabarit est remplacée par celle-ci." : "Vide : la vidéo que le gabarit a mise."} Elle ne se voit qu'avec une connexion.</p>`, true);
}
function groupeFormulaire(e) {        // un formulaire du site, ou un de ses champs
  const F = e.closest("form"); if (!F || e.closest("mep-a")) return "";
  const c = (P.el[sel] || {}).c || {};
  if (e === F) {
    const n = F.getAttribute("name");
    return groupe("formsite", "Formulaire", `${champ("Envoyé à", "c.form.dest", mailSite() || "l'adresse de contact du site")}
      ${champ("Objet du mail", "c.form.objet", n === "newsletter" ? "Inscription à l'infolettre" : "Message depuis le site")}
      ${champ("Mot après l'envoi", "c.form.merci", envoiSite() ? (n === "newsletter" ? "Merci, votre inscription est bien arrivée." : "Merci, votre message est bien parti.") : "Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer.")}
      <p class="petit">${envoiSite() ? "Le message part dès qu'on clique sur « Envoyer », et il arrive par mail à cette adresse si le site publié la montre ; sinon dans la boîte du compte Google du script. Vide : l'adresse de contact du site (« Réglages du site »)."
        : "Le site n'a pas de serveur : l'envoi ouvre la messagerie du visiteur, avec un mail déjà rempli à cette adresse. Vide : l'adresse de contact du site. Pour que le message parte tout seul : « Recevoir les messages par mail », dans « Réglages du site », Contact."}</p>
      <p class="petit">Un champ se règle en le choisissant (texte d'aide, obligatoire…) ; son titre s'écrit comme un texte. L'œil des calques retire un champ.</p>`, true);
  }
  const champs = e.matches("input,textarea,select") ? e : null;
  if (!champs) return groupe("formsite", "Formulaire", `<div class="outils">${bouton("formChoisit", "Régler le formulaire", ' title="À qui il part, l\'objet du mail, le mot après l\'envoi"')}</div>`, true);
  const t = e.tagName === "INPUT" ? (e.getAttribute("type") || "text") : "";
  if (/^(submit|button|hidden|checkbox|radio)$/.test(t)) return "";
  return groupe("formsite", "Champ du formulaire", `${e.tagName !== "SELECT" ? champ("Texte d'aide", "c.champ.aide", e.getAttribute("placeholder") || "écrit en pâle dans le champ vide") : ""}
    ${choix("Obligatoire", "c.champ.oblig", [["", `Comme le gabarit (${avantGabarit(e, "required") ? "oui" : "non"})`], ["1", "Oui"], ["0", "Non"]])}
    ${t ? choix("Sorte", "c.champ.sorte", [["", `Comme le gabarit (${{ text: "texte", email: "adresse e-mail", tel: "téléphone", number: "nombre", date: "date", url: "adresse web" }[t] || t})`], ["text", "Texte"], ["email", "Adresse e-mail"], ["tel", "Téléphone"], ["number", "Nombre"], ["date", "Date"], ["url", "Adresse web"]]) : ""}
    ${champ("Nom dans le mail", "c.champ.nom", e.getAttribute("name") || "", null)}
    <div class="outils">${bouton("formChoisit", "Régler le formulaire")}</div>`, true);
}
function groupeLienClic(e, G) {       // une image ou une zone du site qui mène quelque part d'un clic
  if (!e || e === doc.body || e.closest("a,button,mep-a,form,iframe") || e.querySelector("a,button,input,textarea,select,iframe") || !/^(image|zone|section|texte|dessin)$/.test(G) || (G === "image" && mediaDeFond(e))) return "";      // une image de fond est sous le contenu : elle ne reçoit pas le clic
  const c = (P.el[sel] || {}).c || {};
  return groupe("lienclic", "Lien au clic", `${Medias.lien("c.lien", c.lien, champ("Adresse", "c.lien", "contact.html ou https://…", "mep-pages", true)
      + `<div class="outils">${bouton("lienFichier", "Choisir un fichier…", ' title="Un document, une image ou une vidéo du site (PDF d\'un dossier de presse…)"')}</div>`)}
    ${c.lien ? coche("c.lienc", "Ouvrir dans un nouvel onglet") : ""}
    <p class="petit">Tout l'objet devient cliquable, chez le visiteur (souris, toucher, touche Entrée). Une page du site (contact.html), une adresse complète, mailto:… ou tel:…</p>`, !!c.lien);
}
function groupeScripts(e) {           // l'animation que le script du gabarit donne à cet objet
  scriptsDits = null; if (!e || e === doc.body || e.closest("mep-a,mep-s")) return "";
  const c = (P.el[sel] || {}).c || {}, n = nomsScripts(scriptsDe(e)); scriptsDits = sel + "|" + n.join();
  if (!n.length && !c.fige) return "";
  return groupe("scriptanim", "Animation du gabarit (par script)", `<p class="petit">${n.length ? "Le script du gabarit anime cet objet : " + esc(n.join(", ")) + "." : "Le script du gabarit animait cet objet."}</p>
    ${cocheAct("figeBascule", !!c.fige, "Couper cette animation")}
    <p class="petit">Coupée, l'objet est là tout de suite et ne bouge plus, aussi chez le visiteur. Pour une autre animation, réglable (apparition, effet au défilement, boucle), voir « Animation » plus bas : elle remplace celle du gabarit.</p>`, true);
}
const FAITS_SITE = {
  figeBascule: () => {
    const e = trouve(sel); if (!e) return;
    let v; if (!((P.el[sel] || {}).c || {}).fige) { v = gardeFige(e); if (v === false) { dit("Cette animation est ce qui fait paraître l'objet : la couper le cacherait. Elle est gardée."); peint(); return; } }
    ecrire("c.fige", v); rendu(); valide(); peint();
  },
  vposter: () => choisirPhoto(u => { ecrire("c.vid.poster", u); rendu(); valide(); peint(); }),
  vposterRetire: () => { ecrire("c.vid.poster", undefined); rendu(); valide(); peint(); },
  cadreChoisit: () => { const f = cadreDe(trouve(sel)); if (f) { choisit(f, false, true); peint(); } },
  formChoisit: () => { const e = trouve(sel), F = e && e.closest("form"); if (F) { choisit(F, false, true); peint(); } },
  lienFichier: () => choisirFichier(u => { ecrire("c.lien", u); rendu(); valide(); peint(); }),
  lienFichierHref: () => { const a = ajout(); choisirFichier(u => { ecrire(a ? "a.href" : "c.href", u); rendu(); valide(); peint(); }); },
};
