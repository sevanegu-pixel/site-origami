/* Origami Atelier : « Tous les pareils ». Régler d'un seul coup tout ce que le site dessine de la même façon : les six titres des spectacles, les
   quarante-six dates de l'agenda, les liens du menu, sur toutes les pages.

   Ce qui est « pareil » se lit dans la feuille du gabarit : la règle qui donne sa taille à ce titre (« .h-title h2 ») désigne aussi les autres. Le réglage
   se range à la clé « :where(.h-title h2:not(mep-a *)):not(.mep-0) » : P.el la traite comme n'importe quel élément du site, et mep.py n'a rien à en
   savoir. Toutes ces clés pèsent pareil, une classe (« :where » ne pèse rien, .mep-0 n'existe pas) : assez pour passer devant ce que le gabarit impose
   (« !important », jamais plus lourd qu'une classe : voir le README), pas plus que le repère le plus léger d'un élément réglé à part.
   À poids égal, le dernier écrit l'emporte : compile (moteur.js) met ces clés avant les éléments, de la plus large (« a ») à la plus précise (« nav a »).
   Ils valent d'office pour toutes les pages (« Vaut pour », portee.js).

   trouve (editeur.js) ne rend rien pour ces clés, comme pour un élément d'une autre page : ce qui suit les éléments un par un (repères, copies, dates) les
   laisse tranquilles. Seule celle qui est choisie rend un élément, celui d'où l'on est parti, que le volet lit.

   Tant que sel est une de ces clés, le volet ne montre que l'allure, et les lettres animées (le même effet pour tous les titres du site) : la place, le
   contenu, les autres animations restent à chacun. La clé compte comme
   verrouillée (verrou, editeur.js) : ni glisser, ni flèches, ni poignées. */
"use strict";
const Pareils = (() => {
  const HORS = ":not(mep-a *)", RUBS = /^(texte|fond|decoranime|bordure|fondus|ombre|effets|survol|marges|lettres|gestes|photovive|lumsouris|cursouris)$/;
  const est = s => estPareils(s || "") || Parties.est(s), la = () => est(sel);      // une partie d'un module se choisit et se règle de la même façon (mod-parties.js)
  let tenu = null, regles = { d: null, l: [] }, cles = new WeakMap();      // tenu : l'élément d'où l'on est parti, celui que le volet lit ; regles : celles du gabarit de cette page

  function coupe(t) {                 // « a, b:is(c,d) » : [a, b:is(c,d)]
    const r = []; let n = 0, d = 0;
    for (let i = 0; i <= t.length; i++) { const c = t[i]; if (c === "(" || c === "[") n++; else if (c === ")" || c === "]") n--; else if (i === t.length || (c === "," && !n)) { r.push(t.slice(d, i).trim()); d = i + 1; } }
    return r.filter(Boolean);
  }
  const nu = s => s.replace(/(^|[\s>+~])?:where\(([^(),]+)\)/g, (t, a, x) => a === undefined && /^[a-z*]/i.test(x) ? t : (a || "") + x);      // « .h-title :where(h2) » : « .h-title h2 »
  function lit() {                    // les règles du gabarit, une fois par page ouverte : ses feuilles à lui, pas les nôtres
    if (regles.d === doc) return regles.l;
    const l = [], prend = (x, media) => { for (const r of x) { if (r.media && /print/.test(r.media.mediaText)) continue; if (r.selectorText) l.push({ r, media, s: coupe(r.selectorText).filter(s => !/::|:(hover|focus|active|visited|target|checked)|mep-|#_/.test(s)).map(nu).map(s => ({ s, f: poidsSelecteur(s) })) }); else if (r.cssRules && !/^@(-webkit-)?keyframes/.test(r.cssText)) prend(r.cssRules, media || !!r.media); } };
    [...doc.styleSheets].forEach(f => { if (/^mep-/.test((f.ownerNode || {}).id || "")) return; try { prend(f.cssRules, false); } catch (e) {} });
    regles = { d: doc, l }; cles = new WeakMap();
    return l;
  }
  function regleDe(e, props) {        // le sélecteur de la règle qui l'emporte pour ces propriétés ; celles d'un écran seulement (@media) ne servent qu'à défaut
    let m = null;
    lit().forEach(({ r, media, s }, i) => {
      if (!props.some(p => r.style.getPropertyValue(p))) return;
      s.forEach(x => { if (m && !m.media && media) return; let oui = false; try { oui = e.matches(x.s); } catch (z) {} if (oui && (!m || (m.media && !media) || x.f > m.f || (x.f === m.f && i >= m.i))) m = { s: x.s, f: x.f, i, media }; });
    });
    return m && !/^(\*|html|body|:root)$/.test(m.s) ? m.s : null;
  }
  const aTexte = e => [...e.childNodes].some(n => (n.nodeType === 3 || /^MEP-(LX|V)$/.test(n.nodeName)) && n.textContent.trim());
  function parRegle(e) {              // ce qui dit son genre dans la feuille du gabarit : la règle de sa taille (un texte), de son fond ou de sa bordure (une boîte)
    const texte = aTexte(e), boite = ["background-color", "background-image", "border-top-width", "border-top-left-radius", "box-shadow", "padding-top"], mots = ["font-size"], img = /^(IMG|VIDEO|SVG)$/i.test(e.tagName) ? ["object-fit", "width", "height", "border-top-left-radius"] : [];
    let s = regleDe(e, texte ? mots : img.length ? img : boite) || regleDe(e, texte ? ["color", "font-weight", "line-height", "letter-spacing", "text-transform", "font-family"].concat(boite) : boite);
    if (!s) {                         // aucune règle à lui : son genre et ses classes, ou son genre dans la zone qui en a une
      const c = classesDe(e), genre = e.tagName.toLowerCase(), z = e.parentElement && e.parentElement.closest("[class]");
      s = c.length ? genre + c.map(x => "." + CSS.escape(x)).join("") : z && z !== doc.body && classesDe(z).length ? `.${CSS.escape(classesDe(z)[0])} ${genre}` : null;
    }
    return s;
  }
  function cle(e) {                   // la clé des pareils de cet élément du site ; rien s'il n'en a pas
    if (!doc || !e || e.nodeType !== 1 || e === doc.body || e === doc.documentElement || tientTout(e) || e.closest("mep-a,mep-s,mep-f,svg")) return null;
    lit(); let k = cles.get(e);
    if (k === undefined) { k = parRegle(e); k = k && `:where(${k}${HORS}):not(.mep-0)`; if (k && !va(e, k)) k = null; cles.set(e, k); }
    return k;
  }
  const siennes = e => Object.keys(P.el).filter(k => est(k) && va(e, k) && !vide(P.el[k]));      // les clés déjà réglées qui comptent cet élément
  const va = (e, k) => { try { return e.matches(k); } catch (x) { return false; } };
  const tous = k => { try { return [...doc.querySelectorAll(k)].filter(x => x.getClientRects().length); } catch (e) { return []; } };
  const regles_ = k => !!P.el[k] && !vide(P.el[k]);

  function entre(e, k) {              // le volet règle maintenant tous ses pareils. k : une autre de ses clés
    k = k || cle(e); if (!k) return; finTexte();
    tenu = e; sel = k; sels = [k]; jalonSel = null; cote = "haut"; oublieOrigines(); suitSurvol(); peint(); surveilleOrigine();
  }
  function sort() {                   // de retour à l'élément seul
    if (!la()) return false; if (Parties.la()) return Parties.sort(); const e = trouve(sel); oublieOrigines(); choisit(e && e.isConnected ? e : null, false, true); return true;
  }
  const autres = () => { const v = frame.getBoundingClientRect(), h = v.height / (zoom || 1), e = trouve(sel); return tous(sel).filter(x => { if (x === e) return false; const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < h; }).slice(0, 80); };      // ceux qu'on voit : leur cadre se dessine avec celui de l'élément choisi
  const PLURIEL = { Titre: "titres pareils", Texte: "textes pareils", Lien: "liens pareils", Bouton: "boutons pareils", Image: "images pareilles", Photo: "photos pareilles", Date: "dates pareilles", Ligne: "lignes pareilles", Zone: "zones pareilles", Morceau: "morceaux pareils" };
  function bouton_(e) {               // dans le volet d'un élément du site
    const k = cle(e), l = siennes(e).filter(x => x !== k); if (!k && !l.length) return "";
    const un = (x, large) => { const n = tous(x).length, r = regles_(x); return bouton("pareils", (n > 1 ? `Régler les ${n} ${PLURIEL[nomDe(e)] || "pareils"}` : "Régler ses pareils") + (large ? " (en plus large)" : "") + "…" + (r ? " <b>•</b>" : ""), ` class="long" data-v="${esc(x)}" title="Changer d'un coup tout ce que le site dessine de la même façon${n > 1 ? ` : ${n} sur cette page, et ceux des autres pages` : ", sur toutes les pages"}${r ? ". Ils ont déjà des réglages" : ""}"`); };
    return `<div class="outils">${k ? un(k) : ""}${l.map(x => un(x, true)).join("")}</div>`;
  }
  function entete(e, ou) {            // le haut du volet, à la place de celui de l'élément
    if (Parties.la()) return Parties.entete(e, ou);
    const n = tous(sel).length, mot = (e.textContent || "").replace(/\s+/g, " ").trim(), t = mot ? ` « ${mot.length > 28 ? mot.slice(0, 27).trim() + "…" : mot} »` : "";
    return `<div class="entete"><span class="ic">⧉</span><div><b>Tous les pareils</b><small>${esc(nomDe(e))} · ${n} sur cette page · réglages pour ${ou}</small></div></div>${voletTablette(sels)}
    <div class="bloc"><p class="petit">Ce qui se règle ici change tout ce que le site dessine comme${esc(t) || " cet élément"}. Un élément réglé à part garde ses réglages à lui.</p>${porteeRang(sel)}
    <div class="outils">${bouton("pareilsSort", "← Celui-ci seulement", ' title="Revenir à l\'élément choisi (Échap)"')}${bouton("zero", "↺ D'origine", ' title="Oublier ces réglages : retrouver ce que le site dessinait"')}</div></div><!--rubriques-->`;
  }
  function refuse(quoi) {             // un geste qui n'a pas de sens pour tous à la fois
    if (!la()) return false; if (Parties.la()) return Parties.refuse(quoi); dit(`« ${quoi} » vaut pour un seul élément. Cliquer d'abord sur lui dans la page.`, 6000); return true;
  }
  return { est, la, cle, tous, autres, entre, sort, bouton: bouton_, entete, refuse, regle: id => (Parties.la() ? Parties.RUBS : RUBS).test(id), nom: () => Parties.la() ? "✎ " + Parties.nom(sel) : "⧉ Tous les pareils", tenu: s => Parties.est(s) ? Parties.tenu(s) : s !== sel ? null : tenu && tenu.isConnected && tenu.ownerDocument === doc && va(tenu, s) ? tenu : doc.querySelector(s) };
})();
const FAITS_PAREILS = { pareils: ev => Pareils.entre(trouve(sel), ev.currentTarget.dataset.v), pareilsSort: () => Pareils.sort() };
