/* Origami Atelier : le moteur des mails. Un modèle de mail (un objet, une allure, des blocs) devient ici un vrai mail : du html que Gmail, Apple
   Mail, Outlook et les téléphones montrent pareil (des tableaux, et les styles écrits dans chaque balise, car la plupart des messageries jettent le
   reste), la même chose en texte simple, et l'objet. Rien ici ne touche à la page ni au disque : tout s'essaie aussi hors du navigateur.
     modele = { id, nom, pour, objet, avant (la ligne grise à côté de l'objet, dans la boîte de réception), a (l'allure, voir ALLURE), b: [blocs] }
     un bloc = { id, t: "texte", … } (voir BLOCS). « colonnes » et « boite » en contiennent d'autres. Communs à tous : pt pb pl pr (l'espace autour, en
       pixels) et ptm pbm plm prm (sur téléphone), al (l'alignement) et alm, bg (le fond de la rangée), cadre (un encadré : { bg, bo, bc, bs, ra, px,
       py, om, omc }), pleine (une bande sur toute la largeur de la fenêtre), si (une condition : { v, op, x }), sansm, sansd (caché sur téléphone, sur ordinateur)
     MailsMoteur.compile(modele, o) → { objet, html, texte, poids }, avec les variables encore en place ({{prenom}}…)
       o = { base: l'adresse du site en ligne, image(im, larg, fond) → { u, w, h }, couleur(v) → "#rrggbb", police(nom) → { lien } ou { css } ou rien,
             genre(nom) → « serif », « sans », « main », « machine », edition : des repères pour le créateur de modèles (mails-createur.js) }
   mailsRemplir_ pose ensuite les valeurs. MAILS_REMPLIR est son texte, que les scripts Google du site (formulaires, réservations) emportent : un mail
   parti tout seul est ainsi rempli exactement comme dans l'aperçu. */
"use strict";
/* Dans un modèle : {{prenom}}  {{prenom|toi}} (à défaut)  {{#si places}}…{{/si}}  {{#si places = 1}}…{{/si}}  {{#sinon places}}…{{/sinon}}
   {{#chaque reponses}}{{champ}} : {{valeur}}{{/chaque}}. Les majuscules, les accents et les espaces des noms ne comptent pas.
   Une valeur { html, texte } est posée telle quelle ; toute autre est protégée. Écrite pour Google Apps Script aussi : rien que du JavaScript simple. */
function mailsRemplir_(modele, valeurs) {
  var RIEN = '\u0000';
  function cle(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
  function liste(v) { return Object.prototype.toString.call(v) === '[object Array]'; }
  function table(o) { var t = {}, k; for (k in o || {}) if (Object.prototype.hasOwnProperty.call(o, k)) t[cle(k)] = o[k]; return t; }
  function clair(s) { return String(s).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&amp;/g, '&'); }
  function protege(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function brut(v) { return liste(v) ? v.map(brut).join(', ') : v === true ? 'oui' : typeof v === 'object' ? (v.texte !== undefined ? String(v.texte) : clair(String(v.html || '').replace(/<[^>]*>/g, ' '))) : String(v); }
  function vide(v) { return v === undefined || v === null || v === false || (liste(v) ? !v.length : !brut(v).replace(/\s+/g, '')); }
  function lit(ou, nom) { nom = cle(nom); for (var i = ou.length - 1; i >= 0; i--) if (Object.prototype.hasOwnProperty.call(ou[i], nom)) return ou[i][nom]; }
  function vrai(ou, c) {
    var m = /^([^=!]+?)\s*(!?=)\s*(.*)$/.exec(c), v;
    if (!m) return !vide(lit(ou, c));
    v = lit(ou, m[1]);
    return (cle(vide(v) ? '' : brut(v)) === cle(m[3])) === (m[2] === '=');
  }
  function unNom(t) {      // un seul champ « Nom », donc prénom et nom pareils : « {{prenom}} {{nom}} » ne l'écrit qu'une fois
    var p = lit(ou, 'prenom'), n = lit(ou, 'nom'), v = '\\{\\{\\s*', f = '\\s*(?:\\|[^{}]*)?\\}\\}', P = v + 'pr(?:e|é|&eacute;)nom' + f, N = v + 'nom' + f, e = '(?:\\s|\u00a0|&nbsp;)+';
    return vide(p) || vide(n) || brut(p).trim() !== brut(n).trim() ? t : t.replace(new RegExp(P + e + N + '|' + N + e + P, 'gi'), '{{nom}}');
  }
  function arbre(t) {
    t = unNom(t);
    var r = /<!--\s*\{\{([^{}]*)\}\}\s*-->|\{\{([^{}]*)\}\}/g, racine = { f: [] }, pile = [racine], i = 0, m, c, x, n, b;
    while ((m = r.exec(t))) {
      if (m.index > i) pile[pile.length - 1].f.push(t.slice(i, m.index));
      i = r.lastIndex; n = m[1] !== undefined ? m[1] : m[2]; c = clair(n).trim();
      if ((x = /^#\s*(si|sinon|chaque)\s+(.+)$/i.exec(c))) { b = { q: x[1].toLowerCase(), c: x[2], f: [] }; pile[pile.length - 1].f.push(b); pile.push(b); }
      else if (/^\/\s*(si|sinon|chaque)\b/i.test(c)) { if (pile.length > 1) pile.pop(); }
      else { x = n.indexOf('|'); pile[pile.length - 1].f.push({ v: clair(x < 0 ? n : n.slice(0, x)), d: x < 0 ? '' : n.slice(x + 1).trim(), a: t.lastIndexOf('<', m.index) > t.lastIndexOf('>', m.index), l: /(?:href|src)\s*=\s*["']?\s*$/i.test(t.slice(Math.max(0, m.index - 12), m.index)) }); }
    }
    if (i < t.length) pile[pile.length - 1].f.push(t.slice(i));
    return racine;
  }
  function rend(n, ou, html) {
    return n.f.map(function (x) {
      var v, s;
      if (typeof x === 'string') return x;
      if (x.q === 'si') return vrai(ou, x.c) ? rend(x, ou, html) : '';
      if (x.q === 'sinon') return vrai(ou, x.c) ? '' : rend(x, ou, html);
      if (x.q === 'chaque') {
        v = lit(ou, x.c); if (vide(v)) return '';
        v = liste(v) ? v : [v];
        return v.map(function (e, i) { var t = e && typeof e === 'object' && e.html === undefined ? table(e) : { valeur: e }; t.rang_ = i + 1; return rend(x, ou.concat([t]), html); }).join('');
      }
      v = lit(ou, x.v);
      if (vide(v)) return x.d ? (html ? x.d : clair(x.d)) : RIEN;
      if (!html) return brut(v);
      if (typeof v === 'object' && !liste(v) && v.html !== undefined) return x.a ? protege(brut(v)) : String(v.html);
      s = brut(v);
      if (x.l && /^\s*(javascript|vbscript|data):/i.test(s)) return '';
      return x.a ? protege(s).replace(/\s*\n\s*/g, ' ') : protege(s).replace(/\r?\n/g, '<br>');
    }).join('');
  }
  function range(s) {      // une variable vide s'en va avec l'espace qui la précédait : « Bonjour {{prenom}}, » donne « Bonjour, »
    return s.replace(/((?:[ \u00a0]|&nbsp;)*)\u0000((?:[ \u00a0]|&nbsp;|\u0000)*)/g, function (tout, a, b, ou, t) {
      var apres = t.charAt(ou + tout.length), avant = t.charAt(ou - 1);
      b = b.replace(/\u0000/g, '');
      return !apres || /[,.)\]\s<]/.test(apres) || !avant || /[\s>(]/.test(avant) ? '' : b || a;
    });
  }
  var ou = [table(valeurs)], m = modele || {};
  return {
    objet: range(rend(arbre(String(m.objet || '')), ou, false)).replace(/\s+/g, ' ').replace(/[\s:·|–—-]+$/, '').trim(),
    html: range(rend(arbre(String(m.html || '')), ou, true)),
    texte: range(rend(arbre(String(m.texte || '')), ou, false)).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  };
}
const MAILS_REMPLIR = mailsRemplir_.toString();

const MailsMoteur = (() => {
  const E = s => String(s == null ? "" : s).replace(/&(?!(?:#\d+|#x[0-9a-f]+|[a-z]+\d*);)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");      // un texte d'une ligne (un libellé, une légende) : ce qu'on y tape, tel quel
  const nb = (v, d) => v == null || v === "" || !isFinite(v) ? d : +v;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const VAR = /\{\{[^{}]*\}\}/g;
  const copieDe = o => JSON.parse(JSON.stringify(o));

  /* ---------- les couleurs ---------- */
  const HEXA = /#[0-9a-f]{6}/i;
  const coul = (v, o, d) => { const s = v && o && o.couleur ? o.couleur(v) : v, m = HEXA.exec(s || ""); return m ? m[0].toLowerCase() : d || ""; };      // une couleur du thème (« var(--mep-c3,#9781ff) ») donne sa valeur du moment
  const clarte = h => { const f = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const contraste = (a, b) => { const x = clarte(a), y = clarte(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const lisible = (c, fond, mini) => !fond || contraste(c, fond) >= (mini || 3) ? c : contraste("#ffffff", fond) >= contraste("#111111", fond) ? "#ffffff" : "#111111";      // la couleur voulue, sauf si elle ne se lirait pas sur ce fond
  const melange = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");      // de a (k = 0) à b (k = 1) : les messageries ne savent pas la transparence

  /* ---------- les polices : la vraie d'abord, puis celles que tout le monde a ---------- */
  const SURES = /^(arial|arial black|helvetica|helvetica neue|georgia|times|times new roman|courier|courier new|verdana|tahoma|trebuchet ms|impact|palatino|system-ui|-apple-system)$/i;
  const SECOURS = { serif: "Georgia,'Times New Roman',serif", sans: "'Helvetica Neue',Helvetica,Arial,sans-serif", machine: "'Courier New',Courier,monospace", main: "'Bradley Hand','Segoe Print',cursive", titre: "'Arial Black',Impact,sans-serif" };
  const famille = f => String(f || "").split(",")[0].replace(/["']/g, "").trim();
  function pile(f, o) {
    const n = famille(f), fin = String(f || "").split(",").pop().trim();
    const g = (o && o.genre && n && o.genre(n)) || (/monospace/.test(fin) ? "machine" : /cursive|fantasy/.test(fin) ? "main" : /sans/.test(fin) ? "sans" : /serif/.test(fin) ? "serif" : "sans");
    const s = SECOURS[g] || SECOURS.sans;
    return !n || s.replace(/'/g, "").toLowerCase().startsWith(n.toLowerCase() + ",") ? s : (/[^a-z-]/i.test(n) ? `'${n.replace(/[^\w \-À-ÿ]/g, "")}'` : n) + "," + s;
  }

  /* ---------- les adresses ---------- */
  const SAINE = /^(https?:\/\/|mailto:|tel:|sms:|#|\{\{)/i;
  function adresse(u, o) {            // une page ou un fichier du site, un mail, un téléphone, une variable : l'adresse entière, ou rien si elle ne mènerait nulle part
    u = String(u || "").trim(); if (!u) return "";
    const base = String((o && o.base) || "").replace(/\/*$/, "/"), dedans = /^(?:\.\.\/|\/)*((?:photos|videos|fichiers)\/[^\s"'<>]+)$/.exec(u);
    if (dedans) return base === "/" ? "" : base + dedans[1];
    if (/^[a-z0-9][a-z0-9-]*\.html(#[\w-]*)?$/i.test(u)) return base === "/" ? "" : base + u.replace(/^index\.html/, "").replace(/\.html(?=#|$)/, o && o.court ? "" : ".html");
    if (SAINE.test(u)) return u.replace(/["<>]/g, "");
    if (/^[^\s@/]+@[^\s@/]+\.[a-z]{2,}$/i.test(u)) return "mailto:" + u;
    if (/^\+?[\d\s().-]{6,}$/.test(u)) return "tel:" + u.replace(/[^\d+]/g, "");
    return /^[\w-]+(\.[\w-]+)+(\/|$|\?|#)/.test(u) ? "https://" + u.replace(/["<>]/g, "") : "";
  }

  /* ---------- le texte mis en forme ---------- */
  const BALISE = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, SEULES = /^(br|hr|img|wbr)$/;
  const attr = (a, n) => { const m = new RegExp("(?:^|\\s)" + n + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i").exec(a || ""); return m ? m[1] != null ? m[1] : m[2] != null ? m[2] : m[3] : ""; };
  const STYLES = { "color": /^(#[0-9a-f]{6}|rgba?\([\d\s.,%]+\)|var\(--mep-c\d+,#[0-9a-f]{6}\))$/i, "background-color": /^(#[0-9a-f]{6}|rgba?\([\d\s.,%]+\)|var\(--mep-c\d+,#[0-9a-f]{6}\))$/i, "font-size": /^\d+(\.\d+)?(px|%|em)$/, "font-family": /^[\w\s"',.À-ÿ-]+$/, "font-weight": /^([1-9]00|bold|normal)$/, "font-style": /^(italic|normal)$/, "text-decoration": /^(underline|line-through|none)/, "letter-spacing": /^-?\d+(\.\d+)?px$/, "text-transform": /^(uppercase|lowercase|capitalize|none)$/ };
  const enHexa = v => { const m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(v); return m ? "#" + [1, 2, 3].map(i => borne(+m[i], 0, 255).toString(16).padStart(2, "0")).join("") : v; };
  const TAILLES = { 1: "12px", 2: "14px", 3: "", 4: "20px", 5: "26px", 6: "34px", 7: "46px" };      // <font size>, qu'écrivent les vieux navigateurs et Word
  function styleDe(a, balise) {       // ce qu'on garde d'un style écrit dans le texte
    const r = {};
    String(attr(a, "style")).replace(/&quot;/g, "'").split(";").forEach(d => {
      const i = d.indexOf(":"), k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim();
      if (STYLES[k] && STYLES[k].test(v) && !(k === "text-decoration" && balise === "a")) r[k] = k === "font-family" ? v.replace(/"/g, "'") : enHexa(v);
    });
    if (balise === "font") { const c = attr(a, "color"), t = TAILLES[attr(a, "size")]; if (HEXA.test(c)) r.color = c; if (t) r["font-size"] = t; if (attr(a, "face")) r["font-family"] = attr(a, "face").replace(/"/g, "'"); }
    if (r["background-color"] === "#000000" && /rgba\(0, 0, 0, 0\)/.test(a)) delete r["background-color"];      // transparent
    return r;
  }
  /* Parcourt un bout de html et le rend bien formé, avec les seules balises d'un texte de mail ; fait(balise, attributs, fermante, profondeur) écrit chacune. */
  const GARDE = { b: "strong", strong: "strong", i: "em", em: "em", u: "u", s: "s", strike: "s", del: "s", a: "a", span: "span", font: "span", sub: "sub", sup: "sup", p: "p", div: "p", h1: "p", h2: "p", h3: "p", h4: "p", h5: "p", h6: "p", ul: "ul", ol: "ol", li: "li", blockquote: "blockquote", br: "br" };
  const BLOC = /^(p|ul|ol|li|blockquote)$/;
  function parcourt(html, fait) {
    let r = "", i = 0, muet = 0; const ouvertes = [];
    const ferme = b => { r += fait(b, "", true, ouvertes.length); };
    String(html || "").replace(BALISE, (tout, fin, nom, a, ou) => {
      if (!muet) r += String(html).slice(i, ou).replace(/</g, "&lt;").replace(/>/g, "&gt;");
      i = ou + tout.length; if (!nom) return "";
      nom = nom.toLowerCase();
      if (/^(script|style|title|head|template|noscript|xml)$/.test(nom)) { muet = Math.max(0, muet + (fin ? -1 : 1)); return ""; }
      const b = GARDE[nom]; if (muet || !b) return "";
      if (b === "br") { if (!fin) r += "<br>"; return ""; }
      if (fin) {
        const k = ouvertes.map(x => x.nom).lastIndexOf(nom); if (k < 0) return "";
        while (ouvertes.length > k) { const x = ouvertes.pop(); if (!x.sans) ferme(x.b); }
        return "";
      }
      if (b === "p") while (ouvertes.length && !ouvertes.some(x => /^(li|blockquote)$/.test(x.b)) && ouvertes.some(x => x.b === "p")) { const x = ouvertes.pop(); if (!x.sans) ferme(x.b); }      // un paragraphe dans un paragraphe : deux paragraphes
      if (/^(ul|ol|blockquote)$/.test(b)) while (ouvertes.some(x => x.b === "p")) { const x = ouvertes.pop(); if (!x.sans) ferme(x.b); }      // une liste dans un paragraphe : il se ferme d'abord
      if (b === "li" && !ouvertes.some(x => /^(ul|ol)$/.test(x.b))) { ouvertes.push({ nom, b: "p" }); r += fait("p", a, false, ouvertes.length - 1, nom); return ""; }
      const t = fait(b, a, false, ouvertes.length, nom);
      ouvertes.push({ nom, b, sans: !t }); r += t;
      return "";
    });
    if (!muet) r += String(html || "").slice(i).replace(/</g, "&lt;").replace(/>/g, "&gt;");
    while (ouvertes.length) { const x = ouvertes.pop(); if (!x.sans) ferme(x.b); }
    return r;
  }
  const styleTexte = s => Object.keys(s).map(k => `${k}:${s[k]}`).join(";");
  function enParagraphes(t) {         // entre des paragraphes, des mots restés seuls deviennent un paragraphe aussi
    if (!/<(?:p|ul|ol|blockquote)>/.test(t)) return t;
    let r = "", seul = "", prof = 0; const pose = () => { if (seul.replace(/<br>|\s/g, "")) r += `<p>${seul.trim()}</p>`; seul = ""; };
    (t.match(/<[^>]*>|[^<]+/g) || []).forEach(x => {
      const b = /^<(\/?)(?:p|ul|ol|blockquote)>$/.exec(x);
      if (!b) { if (prof) r += x; else seul += x; } else if (b[1]) { prof--; r += x; } else { if (!prof) pose(); prof++; r += x; }
    });
    pose(); return r;
  }
  function lave(html) {               // ce qu'on garde d'un texte tapé ou collé : ses paragraphes, ses listes, ses liens, son gras… et rien d'autre
    let t = parcourt(String(html || "").replace(/\r?\n/g, " "), (b, a, fin, prof, nom) => {
      if (fin) return `</${b}>`;
      if (b === "a") { const u = attr(a, "href").replace(/&amp;/g, "&"); return u && (SAINE.test(u) || adresse(u, { base: "https://x/" })) ? `<a href="${E(u)}">` : ""; }
      const s = styleDe(a, nom === "font" ? "font" : b);
      if (b === "span") return Object.keys(s).length ? `<span style="${E(styleTexte(s))}">` : "";
      if (b === "p" && /^h[1-6]$/.test(nom || "")) return "<p>";
      return `<${b}>`;
    });
    t = t.replace(/\u200b/g, "").replace(/<(strong|em|u|s|span|a|sub|sup)\b[^>]*><\/\1>/g, "").replace(/<p>\s*<br>\s*<\/p>/g, "<p></p>").replace(/<br>\s*(<\/(?:p|li)>)/g, "$1").replace(/\s+(<\/(?:p|li)>)/g, "$1").replace(/(<(?:p|li)>)\s+/g, "$1");
    t = enParagraphes(t.replace(/<p><\/p>(?=<(?:ul|ol|blockquote)>)/g, "")).replace(/^(?:\s|<p><\/p>)+|(?:\s|<p><\/p>)+$/g, "");
    return /^<p>[\s\S]*<\/p>$/.test(t) && t.indexOf("</p>") === t.length - 4 && !/<(ul|ol|blockquote)/.test(t) ? t.slice(3, -4) : t;      // un seul paragraphe : sans sa balise
  }
  const enLigne = html => lave(html).replace(/<\/(?:p|li|blockquote)>\s*<(?:p|li|blockquote)>/g, "<br>").replace(/<\/?(?:p|li|ul|ol|blockquote)>/g, "");      // pour un titre : tout sur la même suite de mots
  const entites = s => String(s).replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&#(\d+);/g, (t, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
  function enTexte(html, o) {         // la même chose en texte simple
    const listes = []; let t = "", lien = null;
    t = parcourt(html, (b, a, fin) => {
      if (b === "a") { if (!fin) { lien = adresse(attr(a, "href").replace(/&amp;/g, "&"), o); return "\u0001"; } const u = lien; lien = null; return `\u0002${u || ""}\u0003`; }
      if (b === "ul" || b === "ol") { if (fin) listes.pop(); else listes.push({ b, n: 0 }); return fin ? (listes.length ? "" : "\n") : "\n"; }
      if (b === "li") { const l = listes[listes.length - 1] || { b: "ul" }; return fin ? "" : "\n" + "  ".repeat(Math.max(0, listes.length - 1)) + (l.b === "ol" ? ++l.n + ". " : "- "); }
      if (b === "p" || b === "blockquote") return "\n\n";
      return "";
    }).replace(/<br>/g, "\n").replace(/\u0001([\s\S]*?)\u0002([^\u0003]*)\u0003/g, (x, dit, u) => !u || dit.trim() === u || u === "mailto:" + dit.trim() || u.replace(/^(tel|sms):/, "") === dit.replace(/[^\d+]/g, "") || u.replace(/^https?:\/\/(www\.)?|\/$/g, "") === dit.trim().replace(/^https?:\/\/(www\.)?|\/$/g, "") ? dit : `${dit} (${u.replace(/^mailto:/, "")})`);
    return entites(t).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  /* ---------- l'allure d'un mail ---------- */
  const ALLURE = {
    fond: "#efecf6", carte: "#ffffff", txt: "#1d1a27", titre: "", doux: "", accent: "#6b4fe0", lien: "",      // les couleurs : autour du mail, le mail, le texte, les titres (vide : comme le texte), le texte discret, les boutons, les liens (vide : l'accent)
    pol: "Arial,sans-serif", polt: "", fs: 16, lh: 1.55, par: 14, kt: 1, gt: 700, lst: 0, majt: 0,            // l'écriture : police du texte, des titres (vide : la même), corps, interligne, espace entre paragraphes ; taille, graisse, approche et capitales des titres
    larg: 600, mx: 34, mxm: 20, haut: 28, bas: 28, hautc: 16, basc: 22, ra: 0, bo: 0, bc: "", bs: "", om: 0, omc: "",      // la carte : largeur, marges de côté (ordinateur, téléphone), espace autour, espace en haut et en bas dedans, arrondi, contour (son trait : "", dashed, dotted, double), ombre franche
    bra: 4, bst: "plein", bpx: 26, bpy: 14, bfs: 0, bmaj: 0, bbg: "", bc_: "", bbo: 2, sombre: "", langue: "",      // les boutons ; « sombre » : "" (la messagerie décide), "garde" (jamais retouché) ou "adapte" (sf, sc, st, sa : les couleurs du soir)
  };
  function allureDe(a, o) {
    const r = Object.assign({}, ALLURE, a), c = (k, d) => coul(r[k], o, d);
    const x = { fond: c("fond", "#ffffff"), carte: !r.carte || r.carte === "-" ? "" : c("carte", "#ffffff"), accent: c("accent", "#6b4fe0") };
    x.dessous = x.carte || x.fond; x.txt = c("txt", lisible("#1d1a27", x.dessous)); x.titre = c("titre", x.txt); x.doux = c("doux", melange(x.txt, x.dessous, 0.38)); x.lien = c("lien", lisible(x.accent, x.dessous));
    x.bbg = c("bbg", x.accent); x.bc_ = c("bc_", ""); x.bc = c("bc", x.txt); x.omc = c("omc", x.accent);
    return Object.assign(r, x, { polt: r.polt || r.pol });
  }

  /* ---------- les morceaux d'un mail ---------- */
  const TAB = 'role="presentation" cellpadding="0" cellspacing="0" border="0"', NUL = "font-size:0;line-height:0;mso-line-height-rule:exactly";
  const si_ = (c, x) => `<!--[if mso]>${c}<![endif]-->` + (x || "");      // pour Outlook sur Windows seulement
  function registre() {               // ce que le téléphone change : des classes, écrites une fois dans l'en-tête
    const regles = new Map(), polices = new Map();
    return { polices, cl: css => { if (!css) return ""; if (!regles.has(css)) regles.set(css, "m" + (regles.size + 1)); return regles.get(css); }, css: () => [...regles].map(([css, n]) => `.${n}{${css.replace(/;|$/g, m => m ? "!important;" : "!important")}}`).join("") };
  }
  const classe = (...l) => { const t = l.filter(Boolean).join(" "); return t ? ` class="${t}"` : ""; };
  const fantome = (larg, h) => si_(`<table ${TAB} width="${larg}" align="center" style="width:${larg}px"><tr><td>`) + h + si_("</td></tr></table>");
  const ecriture = (c, s) => {        // le style d'un texte
    const fs = nb(s.fs, c.a.fs), f = s.f || c.a.pol, n = famille(f);
    if (n && !SURES.test(n)) c.R.polices.set(n, f);
    return `font-family:${pile(f, c.o)};font-size:${fs}px;line-height:${Math.round(fs * nb(s.lh, c.a.lh))}px;font-weight:${nb(s.g, 400)};${s.it ? "font-style:italic;" : ""}${s.maj ? "text-transform:uppercase;" : ""}${nb(s.ls, 0) ? `letter-spacing:${nb(s.ls, 0)}px;` : ""}color:${s.c}`;
  };
  const COUPE_MOT = ";word-break:break-word";      // un mot ou une adresse plus longs que l'écran d'un téléphone se coupent : sinon ils élargissent tout le mail, et sa droite sort de l'écran
  const tailleTel = (c, fs, lh, voulue) => { const t = nb(voulue, fs > 26 ? Math.round(22 + (fs - 22) * 0.55) : fs); return t === fs ? "" : c.R.cl(`font-size:${t}px;line-height:${Math.round(t * lh)}px`); };
  const edite = (c, chemin, riche) => c.o.edition ? ` data-e="${chemin}"${riche ? ` data-r="${riche}"` : ""}` : "";      // dans le créateur : ce qu'on peut écrire directement dans le mail
  function riche(html, c, s) {        // un texte mis en forme, prêt pour une messagerie
    const par = nb(s && s.par, c.a.par), lien = (s && s.lien) || c.lien; let premier = true;
    return parcourt(html, (b, a, fin, prof, nom) => {
      if (fin) return `</${b}>`;
      const marge = () => { const m = prof ? "0" : premier ? "0" : `${par}px 0 0`; if (!prof) premier = false; return m; };
      if (b === "p") return `<p style="margin:${marge()};padding:0">`;
      if (b === "ul" || b === "ol") return `<${b} style="margin:${prof ? "4px 0 0" : marge()};padding:0 0 0 24px">`;
      if (b === "li") return `<li style="margin:0 0 ${Math.round(par * 0.4)}px;padding:0">`;
      if (b === "blockquote") return `<blockquote style="margin:${marge()};padding:0 0 0 14px;border-left:3px solid ${c.a.accent}">`;
      if (b === "a") { const brut = attr(a, "href").replace(/&amp;/g, "&"), u = c.o.edition ? brut : adresse(brut, c.o), nu = s && s.nu; return u ? `<a href="${E(u)}" target="_blank"${classe(!nu && "da")} style="color:${nu ? s.nu : lien};text-decoration:${nu || c.a.lsans ? "none" : "underline"}">` : ""; }
      if (b === "span") {
        const x = styleDe(a, "span"); if (!c.o.edition) ["color", "background-color"].forEach(k => { if (x[k]) x[k] = coul(x[k], c.o) || x[k]; });      // dans le créateur, le texte garde ses couleurs liées au thème : il y est relu
        if (x["font-family"]) { const n = famille(x["font-family"]); if (n && !SURES.test(n)) c.R.polices.set(n, x["font-family"]); x["font-family"] = pile(x["font-family"], c.o); }
        return Object.keys(x).length ? `<span style="${styleTexte(x)}">` : "";
      }
      return b === "strong" ? '<strong style="font-weight:700">' : `<${b}>`;
    });
  }
  function ombre(h, coul_, d, large, dessous, ra) {      // une ombre franche, décalée : une bande de couleur à droite et en bas (les messageries jettent box-shadow)
    if (!d || !coul_) return h;
    if (ra > 3) return `<table ${TAB}${large ? ' width="100%"' : ""} style="border-collapse:separate;border-right:${d}px solid ${coul_};border-bottom:${d}px solid ${coul_};border-radius:${ra + d}px${large ? ";width:100%" : ""}"><tr><td style="padding:0">${h}</td></tr></table>`;      // des coins ronds : l'ombre les suit
    const coin = (w, ht) => `<div style="width:${w};height:${ht}px;background-color:${dessous};${NUL}">&nbsp;</div>`;
    return `<table ${TAB}${large ? ' width="100%"' : ""} style="border-collapse:collapse${large ? ";width:100%" : ""}"><tr><td valign="top" style="padding:0">${h}</td><td width="${d}" valign="top" bgcolor="${coul_}" style="width:${d}px;background-color:${coul_};${NUL}">${coin("100%", d)}</td></tr>`
      + `<tr><td bgcolor="${coul_}" height="${d}" style="height:${d}px;background-color:${coul_};padding:0;${NUL}">${coin(d + "px", d)}</td><td width="${d}" height="${d}" bgcolor="${coul_}" style="width:${d}px;height:${d}px;background-color:${coul_};${NUL}">&nbsp;</td></tr></table>`;
  }
  const image = (im, larg, c) => { const r = (c.o.image && im && im.src && c.o.image(im, larg, c.fond)) || null; if (r) return r; const f = im && im.fait; return { u: f ? adresse("fichiers/" + f.n, c.o) : im && /^(https?:|\{\{)/.test(im.src || "") ? im.src : adresse(im && im.src, c.o), w: f ? f.w : 0, h: f ? f.h : 0 }; };
  function img(im, larg, c, o) {      // une image à sa largeur dans le mail (larg, en pixels), jamais plus large que l'écran
    o = o || {}; const i = image(im, larg, c), lien = adresse(im && im.u, c.o), h = i.w && i.h ? Math.round(larg * i.h / i.w) : 0;
    if (!i.u && !c.o.edition) return "";
    const t = i.u ? `<img${c.o.edition && o.k ? ` data-im="${o.k}"` : ""} src="${E(i.u)}" width="${Math.round(larg)}"${h ? ` height="${h}"` : ""} alt="${E(im.alt || "")}"${classe(o.cl, c.empile && c.R.cl("max-width:100%"))} style="display:block;width:100%;max-width:${Math.round(larg)}px;height:auto;border:0;outline:none;text-decoration:none;${nb(o.ra, 0) ? `border-radius:${o.ra}px;` : ""}${ecriture(c, { fs: 14, c: c.doux })}">`
      : `<div class="ml-vide" data-im="${o.k || ""}" style="height:${Math.round(larg * 0.5)}px;border:2px dashed ${c.doux};color:${c.doux};font:14px/${Math.round(larg * 0.5)}px Arial,sans-serif;text-align:center">Choisir une image</div>`;
    return lien && i.u ? `<a href="${E(lien)}" target="_blank" style="text-decoration:none;color:${c.doux}">${t}</a>` : t;
  }
  function bouton(x, b, c, chemin) {  // x : { t, u, s, bg, c, bc } ; b : ce que le bloc règle pour tous ses boutons
    const a = c.a, s = x.s || b.s || a.bst, fs = nb(b.fs, nb(a.bfs, 0) || a.fs), plein = s !== "contour" && s !== "lien";
    const bg = coul(x.bg || b.bg, c.o, a.bbg), fonds = plein ? bg : c.fond, encre = coul(x.c || b.c, c.o) || (plein ? (a.bc_ && contraste(a.bc_, bg) >= 3 ? a.bc_ : lisible(a.carte || a.fond, bg, 4)) : lisible(bg, c.fond, 2.6));
    const bo = s === "contour" ? nb(b.bo, a.bbo) : nb(b.bo, 0), bc = coul(x.bc || b.bc, c.o, plein ? encre : encre), ra = nb(b.ra, a.bra), py = s === "lien" ? 4 : nb(b.py, a.bpy), px = s === "lien" ? 0 : nb(b.px, a.bpx), large = !!b.large;
    const u = adresse(x.u, c.o) || (c.o.edition ? "#" : ""); if (!u) return "";
    const txt = ecriture(c, { f: b.f || a.polb || a.pol, fs, lh: 1.25, g: nb(b.g, a.bg_ || 700), maj: b.maj != null ? b.maj : a.bmaj, ls: b.ls != null ? b.ls : a.bls, c: encre });
    const h = `<table ${TAB}${large ? ' width="100%"' : ""} style="border-collapse:separate${large ? ";width:100%" : ""}"><tr><td align="center"${plein ? ` bgcolor="${bg}"` : ""} style="border-radius:${ra}px;${plein ? `background-color:${bg};` : ""}${bo ? `border:${bo}px solid ${bc};` : ""}mso-padding-alt:${py}px ${px}px">`
      + `<a href="${E(u)}" target="_blank"${edite(c, chemin + ".t")} style="display:${large ? "block" : "inline-block"};padding:${py}px ${px}px;border-radius:${ra}px;${txt};text-decoration:${s === "lien" ? "underline" : "none"};mso-padding-alt:0">${E(x.t)}</a></td></tr></table>`;
    const om = s === "lien" ? 0 : nb(b.om, a.bom || 0); return ombre(h, coul(b.omc, c.o, a.bomc ? coul(a.bomc, c.o) : melange(bg, fonds === "#000000" ? "#ffffff" : "#000000", 0.45)), om, large, c.fond, ra);
  }

  /* ---------- les blocs ---------- */
  /* nom, fam : pour le catalogue ; p : l'espace au-dessus et au-dessous, d'origine ; neuf() : un bloc tout neuf ; rend(b, c) → { h, t } : le dedans de sa
     rangée, et son texte. c : { a (l'allure), o, R (registre), larg (la place qu'il a, en pixels), fond, txt, titre, doux, lien (les couleurs là où il est), al } */
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const court = m => m.length > 5 ? { janvier: "janv.", "février": "févr.", juillet: "juil.", septembre: "sept.", octobre: "oct.", novembre: "nov.", "décembre": "déc." }[m] || m : m;
  function jourDe(iso) {              // « 2026-12-12 » ou « 2026-12-12T20:00 » → les mots d'une date
    const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(iso || ""); if (!m) return null;
    const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return { sem: JOURS[d.getUTCDay()], j: String(+m[3]), mois: MOIS[m[2] - 1], court: court(MOIS[m[2] - 1]), an: m[1], h: m[4] ? `${+m[4]}\u00a0h${m[5] === "00" ? "" : "\u00a0" + m[5]}` : "" };
  }
  const datePartout = b => b.iso ? jourDe(b.iso) || {} : { sem: "{{jour_semaine}}", j: "{{jour}}", mois: "{{mois}}", court: "{{mois}}", an: "{{annee}}", h: "{{heure}}" };
  const joint = (l, s) => l.filter(Boolean).join(s || "\n");
  const ditV = s => entites(String(s == null ? "" : s));
  function feuillet(d, c, t, bg, encre, papier, ra) {      // une feuille de calendrier : le mois sur un bandeau, le jour en grand
    return `<table ${TAB} width="${t}" style="width:${t}px;border-collapse:separate;border:1px solid ${melange(papier, encre, 0.25)};border-radius:${ra}px;background-color:${papier}" bgcolor="${papier}"><tr><td align="center" bgcolor="${bg}" style="background-color:${bg};border-radius:${Math.max(0, ra - 1)}px ${Math.max(0, ra - 1)}px 0 0;padding:${Math.round(t * 0.05)}px 2px;${ecriture(c, { fs: Math.max(10, Math.round(t * 0.16)), lh: 1.25, g: 700, maj: 1, ls: 0.5, c: lisible("#ffffff", bg, 4) })}">${E(d.court || "")}</td></tr>`
      + `<tr><td align="center" style="padding:${Math.round(t * 0.05)}px 2px 0;${ecriture(c, { f: c.a.polt, fs: Math.round(t * 0.46), lh: 1.05, g: 700, c: lisible(encre, papier) })}">${E(d.j || "")}</td></tr><tr><td align="center" style="padding:0 2px ${Math.round(t * 0.07)}px;${ecriture(c, { fs: Math.max(10, Math.round(t * 0.14)), lh: 1.25, c: lisible(melange(encre, papier, 0.3), papier) })}">${E(d.sem || "")}</td></tr></table>`;
  }
  const casesDe = (b, c, k, n) => (b[k] || []).slice(0, n || 99);

  const BLOCS = {
    titre: { nom: "Titre", fam: "Texte", p: [14, 4], neuf: () => ({ h: "Un titre", n: 1 }),
      rend(b, c) {
        const a = c.a, n = borne(nb(b.n, 1), 1, 4), fs = nb(b.fs, Math.round([0, 34, 25, 20, 16][n] * nb(a.kt, 1))), lh = nb(b.lh, n < 3 ? 1.15 : 1.3), txt = enLigne(b.h);
        const s = ecriture(c, { f: b.f || a.polt, fs, lh, g: nb(b.g, a.gt), it: b.it, maj: b.maj != null ? b.maj : a.majt, ls: b.ls != null ? b.ls : a.lst, c: coul(b.c, c.o) || c.titre });
        return { h: `<h${n}${classe("dh", tailleTel(c, fs, lh, b.fsm))}${edite(c, "h", 1)} style="margin:0;padding:0;${s}${COUPE_MOT}">${riche(txt, c) || (c.o.edition ? "" : "&nbsp;")}</h${n}>`, t: txt && enTexte(txt, c.o) + "\n" + (n === 1 ? "=" : "-").repeat(Math.min(40, Math.max(3, enTexte(txt, c.o).replace(VAR, "xxxxxx").length))) };
      } },
    texte: { nom: "Texte", fam: "Texte", p: [8, 8], neuf: () => ({ h: "<p>Un paragraphe. Cliquer pour écrire.</p>" }),
      rend(b, c) {
        const fs = nb(b.fs, c.a.fs), lh = nb(b.lh, c.a.lh), encre = coul(b.c, c.o) || (b.doux ? c.doux : c.txt);      // lnu : des liens comme le reste du texte (le nom du site, en tête)
        return { h: `<div${classe("dt", tailleTel(c, fs, lh, b.fsm))}${edite(c, "h", 2)} style="${ecriture(c, { f: b.f, fs, lh, g: b.g, it: b.it, maj: b.maj, ls: b.ls, c: encre })}${COUPE_MOT}">${riche(b.h, c, { par: b.par, nu: b.lnu && encre })}</div>`, t: enTexte(b.h, c.o) };
      } },
    liste: { nom: "Liste", fam: "Texte", p: [8, 8], neuf: () => ({ m: "•", l: [{ h: "Premier point" }, { h: "Deuxième point" }, { h: "Troisième point" }] }),
      rend(b, c) {
        const fs = nb(b.fs, c.a.fs), lh = nb(b.lh, c.a.lh), mc = coul(b.mc, c.o) || lisible(c.a.accent, c.fond), e = nb(b.e, 8), rond = b.ms === "rond", tm = nb(b.mt, rond ? Math.round(fs * 1.55) : fs), L = casesDe(b, c, "l"), chiffre = b.m === "1";
        const signe = i => chiffre ? i + 1 + (rond ? "" : ".") : b.m || "•";
        const rang = (x, i) => `<tr><td valign="top" width="${Math.round(tm * (rond ? 1 : 0.9))}" style="padding:0 12px ${i < L.length - 1 ? e : 0}px 0">${rond
          ? `<div style="width:${tm}px;height:${tm}px;border-radius:${tm}px;background-color:${mc};text-align:center;${ecriture(c, { fs: Math.round(tm * 0.5), lh: 2, g: 700, c: lisible(c.fond, mc, 2.6) })}">${E(signe(i))}</div>`
          : `<div style="${ecriture(c, { fs: tm, lh: fs * lh / tm, g: 700, c: mc })}">${E(signe(i))}</div>`}</td><td valign="top"${classe("dt")} style="padding:${rond ? Math.max(0, Math.round((tm - fs * lh) / 2)) : 0}px 0 ${i < L.length - 1 ? e : 0}px;${ecriture(c, { f: b.f, fs, lh, c: coul(b.c, c.o) || c.txt })}"><div${edite(c, `l.${i}.h`, 1)}>${riche(x.h, c)}</div></td></tr>`;
        return { h: `<table ${TAB} width="100%">${L.map(rang).join("")}</table>`, t: L.map((x, i) => (chiffre ? i + 1 + ". " : "- ") + enTexte(x.h, c.o).replace(/\n/g, "\n  ")).join("\n") };
      } },
    citation: { nom: "Citation", fam: "Texte", p: [14, 14], neuf: () => ({ h: "Une phrase qui donne envie de venir.", qui: "Le nom du journal", s: "trait" }),
      rend(b, c) {
        const a = c.a, fs = nb(b.fs, Math.round(a.fs * 1.3)), ac = coul(b.ac, c.o) || lisible(a.accent, c.fond), s = b.s || "trait", ec = ecriture(c, { f: b.f || a.polt, fs, lh: 1.4, it: b.it != null ? b.it : 1, c: coul(b.c, c.o) || c.txt });
        const dit = `<div${classe("dt")}${edite(c, "h", 1)} style="${ec}">${riche(enLigne(b.h), c)}</div>`, qui = b.qui || c.o.edition ? `<div${edite(c, "qui")} style="padding-top:10px;${ecriture(c, { fs: Math.round(a.fs * 0.88), c: c.doux })}">${E(b.qui || "")}</div>` : "";
        const h = s === "guillemets" ? `<div style="${ecriture(c, { f: a.polt, fs: Math.round(fs * 2.6), lh: 0.8, g: 700, c: ac })}">«</div>${dit}${qui}` : s === "bulle" ? `<table ${TAB} width="100%" bgcolor="${ac}" style="border-collapse:separate;background-color:${ac};border-radius:18px"><tr><td style="padding:20px 24px">${dit.replace(/color:#[0-9a-f]{6}/, "color:" + lisible(c.txt, ac, 4))}</td></tr></table><table ${TAB}><tr><td style="padding:0 0 0 30px;${NUL}"><div style="width:0;height:0;border-left:14px solid transparent;border-right:0 solid transparent;border-top:16px solid ${ac};${NUL}">&nbsp;</div></td></tr></table>${qui}`
          : s === "nue" ? dit + qui : `<table ${TAB} width="100%"><tr><td style="border-left:4px solid ${ac};padding:2px 0 2px 20px">${dit}${qui}</td></tr></table>`;
        return { h, t: `« ${enTexte(b.h, c.o)} »` + (b.qui ? "\n" + ditV(b.qui) : "") };
      } },
    avis: { nom: "À retenir", fam: "Texte", p: [10, 10], neuf: () => ({ h: "<p><strong>À savoir.</strong> Les portes ouvrent trente minutes avant.</p>", g: "info", s: "bande" }),
      rend(b, c) {
        const G = { info: ["#3b6fe0", "i"], ok: ["#1f9d63", "✓"], attention: ["#d98a00", "!"], alerte: ["#d43c3c", "!"], accent: [c.a.accent, "★"] }[b.g] || ["#3b6fe0", "i"], ac = coul(b.ac, c.o, G[0]), s = b.s || "bande", fonds = s === "contour" ? c.fond : coul(b.fo, c.o) || melange(c.fond, ac, s === "plein" ? 1 : 0.13), encre = lisible(c.txt, fonds, 4), c2 = Object.assign({}, c, { fond: fonds, txt: encre, lien: lisible(c.lien, fonds) });
        const ic = b.ic === "" ? "" : `<td valign="top" width="22" style="padding:1px 12px 0 0"><div style="width:22px;height:22px;border-radius:22px;background-color:${s === "plein" ? encre : ac};text-align:center;${ecriture(c, { fs: 13, lh: 22 / 13, g: 700, c: s === "plein" ? ac : lisible("#ffffff", ac, 4) })}">${E(b.ic || G[1])}</div></td>`;
        return { h: `<table ${TAB} width="100%" bgcolor="${fonds}" style="border-collapse:separate;background-color:${fonds};border-radius:${nb(b.ra2, 6)}px;${s === "bande" ? `border-left:5px solid ${ac}` : s === "contour" ? `border:2px solid ${ac}` : ""}"><tr><td style="padding:14px 18px"><table ${TAB} width="100%"><tr>${ic}<td valign="top"${edite(c, "h", 2)} style="${ecriture(c, { fs: nb(b.fs, c.a.fs), c: encre })}${COUPE_MOT}">${riche(b.h, c2)}</td></tr></table></td></tr></table>`, t: enTexte(b.h, c.o) };
      } },
    image: { nom: "Image", fam: "Images", p: [10, 10], neuf: () => ({ im: { src: "", alt: "" } }), rend: (b, c) => {
      const w = Math.round(c.larg * borne(nb(b.w, 100), 5, 100) / 100), ra = nb(b.ra, 0), al = b.al || c.al || "center", leg = b.lg || c.o.edition && b.lg != null ? `<div${edite(c, "lg")} style="padding-top:8px;${ecriture(c, { fs: Math.round(c.a.fs * 0.84), lh: 1.4, c: c.doux })}">${E(b.lg || "")}</div>` : "";
      const cl = w < c.larg && nb(b.wm, 0) ? c.R.cl(`max-width:${b.wm === 100 ? "100%" : b.wm + "%"};width:${b.wm}%`) : "", corps = img(b.im, w, c, { ra, k: "im" });
      return { h: (w < c.larg ? `<table ${TAB} width="${w}" align="${al}"${classe(cl)} style="width:${w}px;max-width:100%;margin:${al === "center" ? "0 auto" : al === "right" ? "0 0 0 auto" : "0"}"><tr><td>${corps}</td></tr></table>${leg && '<div style="clear:both;' + NUL + '">&nbsp;</div>'}` : corps) + leg, t: joint([b.im && b.im.alt && `[${ditV(b.im.alt)}]`, b.im && b.im.u && adresse(b.im.u, c.o), ditV(b.lg || "")]) };
    } },
    galerie: { nom: "Galerie", fam: "Images", p: [10, 10], neuf: () => ({ n: 2, e: 10, l: [{ src: "", alt: "" }, { src: "", alt: "" }] }),
      rend(b, c) {
        const n = borne(nb(b.n, 2), 1, 5), e = nb(b.e, 10), w = Math.floor((c.larg - e * (n - 1)) / n), L = casesDe(b, c, "l"), R = [];
        for (let i = 0; i < L.length; i += n) R.push(L.slice(i, i + n));
        const k = b.emp ? c.R.cl(`display:block;width:100%;max-width:100%;padding:0 0 ${e}px`) : "";
        return { h: R.map((r, y) => `<table ${TAB} width="100%" style="table-layout:fixed"><tr>${r.concat(Array(n - r.length).fill(null)).map((x, i) => `<td valign="top" width="${Math.round(w / c.larg * 1000) / 10}%"${classe(k)} style="padding:${y && !b.emp ? e : 0}px 0 0">${x ? img(x, w, c, { ra: nb(b.ra, 0), k: "l." + (y * n + i) }) : "&nbsp;"}</td>${i < n - 1 ? `<td width="${e}"${classe(k && c.R.cl("display:none"))} style="width:${e}px;${NUL}">&nbsp;</td>` : ""}`).join("")}</tr></table>`).join(""), t: L.map(x => x.alt && `[${ditV(x.alt)}]`).filter(Boolean).join("\n") };
      } },
    bouton: { nom: "Bouton", fam: "Agir", p: [14, 14], neuf: () => ({ l: [{ t: "Voir le site", u: "{{lien_site}}" }] }),
      rend(b, c) {
        const L = casesDe(b, c, "l", 4), al = b.al || c.al || "left", e = nb(b.e, 12), un = L.length < 2, k = b.cote ? "" : c.R.cl("display:block;width:100%;padding:0 0 10px");
        const H = L.map((x, i) => bouton(x, b, c, "l." + i)).filter(Boolean); if (!H.length) return { h: "", t: "" };
        const plein = b.large ? ' width="100%"' : "", pos = `align="${al}" style="margin:${al === "center" ? "0 auto" : al === "right" ? "0 0 0 auto" : "0"}${b.large ? ";width:100%" : ""}"`;
        return { h: un ? `<table ${TAB}${plein} ${pos}><tr><td${b.large ? ' width="100%"' : ""}>${H[0]}</td></tr></table>` : `<table ${TAB}${plein} ${pos}><tr>${H.map((h, i) => `<td valign="middle"${classe(k)} style="padding:0 ${i < H.length - 1 ? e : 0}px 0 0">${h}</td>`).join("")}</tr></table>`, t: L.map(x => adresse(x.u, c.o) && `${ditV(x.t)} : ${adresse(x.u, c.o).replace(/^mailto:/, "")}`).filter(Boolean).join("\n") };
      } },
    menu: { nom: "Liens en ligne", fam: "Agir", p: [10, 10], neuf: () => ({ sep: "·", l: [{ t: "Spectacles", u: "index.html" }, { t: "Agenda", u: "index.html" }, { t: "Contact", u: "contact.html" }] }),
      rend(b, c) {
        const L = casesDe(b, c, "l", 9), e = nb(b.e, 10), s = ecriture(c, { f: b.f, fs: nb(b.fs, c.a.fs), g: nb(b.g, 600), maj: b.maj, ls: b.ls, c: coul(b.c, c.o) || c.lien });
        return { h: `<div style="${ecriture(c, { fs: nb(b.fs, c.a.fs), lh: 1.9, c: c.doux })}">${L.map((x, i) => `<a href="${E(adresse(x.u, c.o) || "#")}" target="_blank"${edite(c, `l.${i}.t`)} style="${s};text-decoration:${b.sl ? "underline" : "none"}">${E(x.t)}</a>`).join(b.sep ? `<span style="padding:0 ${e}px">${E(b.sep)}</span>` : `<span style="padding:0 ${e}px">&#8203;</span>`)}</div>`, t: L.map(x => `${ditV(x.t)} : ${adresse(x.u, c.o)}`).join("\n") };
      } },
    reseaux: { nom: "Réseaux", fam: "Agir", p: [12, 12], neuf: () => ({ s: "rond", l: [{ r: "instagram", u: "https://www.instagram.com/" }, { r: "facebook", u: "https://www.facebook.com/" }] }),
      rend(b, c) {
        const L = casesDe(b, c, "l", 10), t = nb(b.ta, 38), e = nb(b.e, 10), bg = coul(b.bg2, c.o) || c.a.accent, encre = coul(b.c, c.o) || lisible(c.fond, bg, 2.6), al = b.al || c.al || "left", nom = x => x.n || (NOMS_RESEAUX[x.r] || [x.r, "?"])[0], sigle = x => (NOMS_RESEAUX[x.r] || [0, nom(x).slice(0, 2)])[1], ft = x => Math.round(t * (sigle(x).length > 2 ? 0.29 : 0.38));
        const t_ = L.map(x => `${ditV(nom(x))} : ${adresse(x.u, c.o)}`).join("\n");
        if (b.s === "noms") return { h: `<div style="${ecriture(c, { lh: 1.9, c: c.doux })}">${L.map(x => `<a href="${E(adresse(x.u, c.o) || "#")}" target="_blank" style="${ecriture(c, { g: 600, lh: 1.9, c: coul(b.c, c.o) || c.lien })};text-decoration:none">${E(nom(x))}</a>`).join(`<span style="padding:0 ${e}px">·</span>`)}</div>`, t: t_ };
        const ra = b.s === "carre" ? 0 : b.s === "arrondi" ? Math.round(t * 0.24) : t, vide = b.s2 === "contour";
        return { h: `<table ${TAB} align="${al}" style="margin:${al === "center" ? "0 auto" : al === "right" ? "0 0 0 auto" : "0"}"><tr>${L.map((x, i) => `<td width="${t}" height="${t}" align="center" valign="middle"${vide ? "" : ` bgcolor="${bg}"`} style="width:${t}px;height:${t}px;border-radius:${ra}px;${vide ? `border:2px solid ${lisible(bg, c.fond, 2.2)}` : `background-color:${bg}`}"><a href="${E(adresse(x.u, c.o) || "#")}" target="_blank" title="${E(nom(x))}" style="display:block;${ecriture(c, { fs: ft(x), lh: t / ft(x), g: 700, c: vide ? lisible(bg, c.fond, 2.2) : encre })};text-decoration:none">${E(sigle(x))}</a></td>${i < L.length - 1 ? `<td width="${e}" style="width:${e}px;${NUL}">&nbsp;</td>` : ""}`).join("")}</tr></table>`, t: t_ };
      } },
    date: { nom: "Date", fam: "Spectacle", p: [12, 12], neuf: () => ({ s: "feuillet", iso: "", ou: "{{lieu}}", tt: "{{titre}}" }),
      rend(b, c) {
        const a = c.a, d = datePartout(b), ac = coul(b.ac, c.o) || a.accent, s = b.s || "feuillet", papier = coul(b.pa, c.o) || (clarte(c.fond) < 0.2 ? melange(c.fond, "#ffffff", 0.94) : "#ffffff"), heure = b.h || d.h || "", quand = joint([d.sem, d.j, d.mois, d.an], " ") + (heure ? " · " + heure : "");
        const ligne2 = `<div${classe("dt")} style="${ecriture(c, { fs: a.fs, c: c.txt })}">${E(quand)}</div>${b.ou || c.o.edition ? `<div${edite(c, "ou")} style="${ecriture(c, { fs: a.fs, c: c.doux })}">${E(b.ou || "")}</div>` : ""}`;
        const titre = b.tt || c.o.edition ? `<div${classe("dh")}${edite(c, "tt")} style="padding:0 0 4px;${ecriture(c, { f: a.polt, fs: Math.round(a.fs * 1.35), lh: 1.2, g: a.gt, c: c.titre })}">${E(b.tt || "")}</div>` : "";
        let h;
        if (s === "grand") h = `<table ${TAB}><tr><td valign="middle" style="padding:0 18px 0 0;${ecriture(c, { f: a.polt, fs: 74, lh: 0.95, g: 700, c: lisible(ac, c.fond) })}">${E(d.j)}</td><td valign="middle"><div style="${ecriture(c, { fs: 17, lh: 1.25, g: 700, maj: 1, ls: 1, c: c.txt })}">${E(joint([d.mois, d.an], " "))}</div><div style="${ecriture(c, { c: c.txt })}">${E(joint([d.sem, heure], " · "))}</div>${b.ou || c.o.edition ? `<div${edite(c, "ou")} style="${ecriture(c, { c: c.doux })}">${E(b.ou || "")}</div>` : ""}</td></tr></table>`;
        else if (s === "ruban") { const e = lisible("#ffffff", ac, 4); h = `<table ${TAB} width="100%" bgcolor="${ac}" style="background-color:${ac}"><tr><td align="center" style="padding:14px 16px">${b.tt || c.o.edition ? `<div${edite(c, "tt")} style="${ecriture(c, { f: a.polt, fs: Math.round(a.fs * 1.35), lh: 1.25, g: a.gt, c: e })}">${E(b.tt || "")}</div>` : ""}<div style="${ecriture(c, { g: 700, c: e })}">${E(quand)}</div>${b.ou || c.o.edition ? `<div${edite(c, "ou")} style="${ecriture(c, { c: e })}">${E(b.ou || "")}</div>` : ""}</td></tr></table>`; }
        else if (s === "ligne") h = `${titre}${ligne2}`;
        else h = `<table ${TAB} width="100%"><tr><td valign="top" width="${nb(b.ta, 84)}" style="padding:0 20px 0 0">${feuillet(d, c, nb(b.ta, 84), ac, "#1d1a27", papier, nb(b.ra, 8))}</td><td valign="middle">${titre}${ligne2}</td></tr></table>`;
        return { h, t: joint([ditV(b.tt || ""), quand, ditV(b.ou || "")]) };
      } },
    agenda: { nom: "Prochaines dates", fam: "Spectacle", p: [12, 12], neuf: () => ({ s: "feuillets", bt: "Réserver", l: [{ iso: "2027-03-12T20:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }, { iso: "2027-03-20T19:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }] }),
      rend(b, c) {
        const a = c.a, L = casesDe(b, c, "l", 40), ac = coul(b.ac, c.o) || a.accent, s = b.s || "feuillets", filet = melange(c.fond, c.txt, 0.18), papier = coul(b.pa, c.o) || (clarte(c.fond) < 0.2 ? melange(c.fond, "#ffffff", 0.94) : "#ffffff"), kt = c.R.cl("display:block;width:auto"), kb = c.R.cl("display:block;width:auto;text-align:left;padding:10px 0 0"), kf = c.R.cl("float:none");
        const quand = x => { const d = jourDe(x.iso) || {}; return joint([d.sem, d.j, d.mois], " ") + (d.h ? " · " + d.h : ""); };
        const btn = (x, i) => b.bt && adresse(x.u, c.o) ? bouton({ t: b.bt, u: x.u }, Object.assign({ fs: Math.round(a.fs * 0.88), px: 16, py: 9 }, b.bs ? { s: b.bs } : null), Object.assign({}, c, { o: Object.assign({}, c.o, { edition: 0 }) }), "") : "";
        const h = L.map((x, i) => {
          const d = jourDe(x.iso) || {}, dit = `<div${classe("dh")}${edite(c, `l.${i}.t`)} style="${ecriture(c, { f: a.polt, fs: Math.round(a.fs * 1.2), lh: 1.25, g: a.gt, c: c.titre })}">${E(x.t)}</div>`, lieu = `<div${edite(c, `l.${i}.ou`)} style="${ecriture(c, { fs: Math.round(a.fs * 0.94), c: c.doux })}">${E(x.ou || "")}</div>`, jour = `<div${classe("dt")} style="${ecriture(c, { fs: Math.round(a.fs * 0.94), g: 700, c: s === "lignes" ? lisible(ac, c.fond) : c.txt })}">${E(quand(x))}</div>`;
          const gauche = s === "feuillets" ? `<td valign="top" width="62" style="padding:0 16px 0 0">${feuillet(d, c, 62, ac, "#1d1a27", papier, 6)}</td>` : s === "gros" ? `<td valign="top" width="58" align="left" style="padding:0 14px 0 0"><div style="${ecriture(c, { f: a.polt, fs: 40, lh: 1, g: 700, c: lisible(ac, c.fond) })}">${E(d.j || "")}</div><div style="${ecriture(c, { fs: 13, lh: 1.3, maj: 1, ls: 1, c: c.doux })}">${E(d.court || "")}</div></td>` : "";
          const B = btn(x, i);
          return `<table ${TAB} width="100%" style="border-collapse:separate;${i ? `border-top:1px solid ${filet}` : ""}"><tr><td style="padding:${i ? 14 : 0}px 0 ${i < L.length - 1 ? 14 : 0}px"><table ${TAB} width="100%"><tr>${gauche}<td valign="middle"${classe(B && kt)}>${s === "lignes" ? jour + dit + lieu : dit + jour + lieu}</td>${B ? `<td valign="middle" align="right" width="130"${classe(kb)} style="padding:0 0 0 12px"><table ${TAB} align="right"${classe(kf)}><tr><td>${B}</td></tr></table></td>` : ""}</tr></table></td></tr></table>`;
        }).join("");
        return { h, t: L.map(x => joint([quand(x), ditV(x.t), ditV(x.ou || ""), x.u && adresse(x.u, c.o)])).join("\n\n") };
      } },
    billet: { nom: "Billet", fam: "Spectacle", p: [14, 14], neuf: () => ({ s: "classique", tag: "Billet", tt: "{{titre}}", qd: "{{date}} · {{heure}}", ou: "{{lieu}}", l: [{ k: "Places", v: "{{places}}" }, { k: "Au nom de", v: "{{prenom}} {{nom}}" }, { k: "Numéro", v: "{{numero}}" }], no: "" }),
      rend(b, c) {
        const a = c.a, s = b.s || "classique", ac = coul(b.ac, c.o) || a.accent, sombre = clarte(c.fond) < 0.2, pa = coul(b.pa, c.o) || (sombre ? melange(c.fond, "#ffffff", 0.95) : melange(c.fond, a.accent, 0.08)), encre = lisible(coul(b.c, c.o) || "#1d1a27", pa, 4), doux = melange(encre, pa, 0.4), filet = melange(pa, encre, 0.35), ra = nb(b.ra, 12), L = casesDe(b, c, "l", 6), ed = c.o.edition;
        const C = Object.assign({}, c, { fond: pa, txt: encre, titre: encre, doux, lien: lisible(ac, pa) }), dit = (k, st, riche_) => b[k] || ed ? `<div${edite(c, k)} style="${st}">${E(b[k] || "")}</div>` : "";
        const tag = coulT => dit("tag", ecriture(c, { fs: 11, lh: 1.5, g: 700, maj: 1, ls: 1.6, c: coulT })), grand = (fs, e) => dit("tt", "padding:3px 0 5px;" + ecriture(c, { f: a.polt, fs, lh: 1.15, g: a.gt, c: e })), quand = e => dit("qd", ecriture(c, { g: 700, c: e })) + dit("ou", ecriture(c, { c: e === encre ? doux : e }));
        const seul = v => { const m = /^\{\{([^{}|#/]+)\}\}$/.exec(String(v).trim()); return m ? m[1] : ""; }, si = (v, h) => !ed && seul(v) ? `<!--{{#si ${seul(v)}}}-->${h}<!--{{/si}}-->` : h;
        const cases = e => `<table ${TAB} width="100%"><tr>${L.map((x, i) => si(x.v, `<td valign="top" style="padding:0 ${i < L.length - 1 ? 14 : 0}px 0 0"><div${edite(c, `l.${i}.k`)} style="${ecriture(c, { fs: 11, lh: 1.5, maj: 1, ls: 0.8, c: e === encre ? doux : e })}">${E(x.k)}</div><div${edite(c, `l.${i}.v`)} style="${ecriture(c, { g: 700, lh: 1.35, c: e })}">${E(x.v)}</div></td>`)).join("")}</tr></table>`;
        const lignes = L.map((x, i) => si(x.v, `<tr><td valign="top" style="padding:3px 16px 3px 0;white-space:nowrap;${ecriture(c, { fs: Math.round(a.fs * 0.88), c: s === "minimal" ? c.doux : doux })}"${edite(c, `l.${i}.k`)}>${E(x.k)}</td><td valign="top" width="100%" style="padding:3px 0;${ecriture(c, { fs: Math.round(a.fs * 0.94), g: 700, c: s === "minimal" ? c.txt : encre })}"${edite(c, `l.${i}.v`)}>${E(x.v)}</td></tr>`)).join("");
        const souche = L.map((x, i) => si(x.v, `<tr><td style="padding:${i ? 9 : 0}px 0 0"><div${edite(c, `l.${i}.k`)} style="${ecriture(c, { fs: 11, lh: 1.45, maj: 1, ls: 0.8, c: doux })}">${E(x.k)}</div><div${edite(c, `l.${i}.v`)} style="${ecriture(c, { g: 700, lh: 1.3, c: encre })}">${E(x.v)}</div></td></tr>`)).join("");
        const note = b.no || (ed && b.no != null) ? `<div${edite(c, "no")} style="padding-top:10px;${ecriture(c, { fs: 13, lh: 1.45, c: s === "minimal" ? c.doux : doux })}">${E(b.no || "")}</div>` : "";
        const photo = b.im && b.im.src ? img(b.im, c.larg, Object.assign({}, C), { k: "im" }) : "";
        const coupe = `<table ${TAB} width="100%"><tr><td width="11" style="width:11px;${NUL}"><div style="width:11px;height:22px;background-color:${c.fond};border-radius:0 11px 11px 0;${NUL}">&nbsp;</div></td><td valign="middle" style="${NUL}"><div style="border-top:2px dashed ${filet};${NUL}">&nbsp;</div></td><td width="11" style="width:11px;${NUL}"><div style="width:11px;height:22px;background-color:${c.fond};border-radius:11px 0 0 11px;${NUL}">&nbsp;</div></td></tr></table>`;
        const carte = (dedans, plus) => ombre(`<table ${TAB} width="100%" bgcolor="${pa}" style="border-collapse:separate;width:100%;background-color:${pa};border-radius:${ra}px;${plus || ""}">${dedans}</table>`, coul(b.omc, c.o, ac), nb(b.om, 0), true, c.fond, ra);
        let h;
        if (s === "minimal") h = `<table ${TAB} width="100%" style="border-collapse:separate;border-top:2px solid ${c.txt};border-bottom:2px solid ${c.txt}"><tr><td style="padding:14px 0">${tag(lisible(ac, c.fond))}${grand(21, c.titre)}${dit("qd", ecriture(c, { g: 700, c: c.txt }))}${dit("ou", ecriture(c, { c: c.doux }))}<table ${TAB} width="100%" style="margin:8px 0 0">${lignes}</table>${note}</td></tr></table>`;
        else if (s === "affiche") { const e = lisible("#ffffff", ac, 4); h = carte(`${photo ? `<tr><td style="padding:0">${photo}</td></tr>` : ""}<tr><td bgcolor="${ac}" style="background-color:${ac};padding:18px 22px;border-radius:${photo ? 0 : ra}px ${photo ? 0 : ra}px 0 0">${tag(e)}${grand(28, e)}${quand(e)}</td></tr><tr><td style="padding:16px 22px 18px">${cases(encre)}${note}</td></tr>`); }
        else if (s === "souche") { const k = c.R.cl("display:block;width:auto;border-left:0;border-top:2px dashed " + filet); h = carte(`<tr><td valign="middle" style="padding:20px 22px"${classe(c.R.cl("display:block;width:auto"))}>${tag(lisible(ac, pa))}${grand(23, encre)}${quand(encre)}${note}</td><td valign="middle" width="34%"${classe(k)} style="padding:18px 20px;border-left:2px dashed ${filet}"><table ${TAB} width="100%">${souche}</table></td></tr>`); }
        else if (s === "compact") h = carte(`<tr><td width="8" bgcolor="${ac}" style="width:8px;background-color:${ac};border-radius:${ra}px 0 0 ${ra}px;${NUL}">&nbsp;</td><td style="padding:14px 18px">${grand(19, encre)}${quand(encre)}<table ${TAB} width="100%" style="margin:6px 0 0">${lignes}</table>${note}</td></tr>`);
        else h = carte(`${photo ? `<tr><td style="padding:0">${photo}</td></tr>` : ""}<tr><td style="padding:20px 24px 10px">${tag(lisible(ac, pa))}${grand(25, encre)}${quand(encre)}</td></tr><tr><td style="padding:0">${coupe}</td></tr><tr><td style="padding:10px 24px 20px">${cases(encre)}${note}</td></tr>`);
        const T = L.map(x => { const t = `${ditV(x.k)} : ${ditV(x.v)}`; return seul(x.v) ? `{{#si ${seul(x.v)}}}${t}\n{{/si}}` : t + "\n"; }).join("");
        return { h, t: joint([b.tag && `— ${ditV(b.tag)} —`, ditV(b.tt || ""), ditV(b.qd || ""), ditV(b.ou || ""), T.trim(), ditV(b.no || "")]) };
      } },
    infos: { nom: "Récapitulatif", fam: "Spectacle", p: [10, 10], neuf: () => ({ s: "lignes", l: [{ k: "Date", v: "{{date}}" }, { k: "Heure", v: "{{heure}}" }, { k: "Lieu", v: "{{lieu}}" }, { k: "Places", v: "{{places}}" }, { k: "Tarif", v: "{{tarif}}" }] }),
      rend(b, c) {
        const s = b.s || "lignes", L = casesDe(b, c, "l", 30), fs = nb(b.fs, c.a.fs), filet = coul(b.fi, c.o) || melange(c.fond, c.txt, 0.18), ed = c.o.edition, seul = v => { const m = /^\{\{([^{}|#/]+)\}\}$/.exec(String(v).trim()); return m ? m[1] : ""; };
        const h = `<table ${TAB} width="100%" style="border-collapse:collapse">${L.map((x, i) => {
          const bd = s === "nues" ? "" : `border-${s === "cases" ? `bottom:1px solid ${filet};border-top:1px solid ${filet};border-left:1px solid ${filet};border-right` : "bottom"}:1px solid ${filet};`, zebre = s === "zebre" && i % 2 === 0 ? melange(c.fond, c.txt, 0.06) : "", p = s === "nues" ? "4px" : "9px", cote = s === "cases" || s === "zebre" ? 12 : 0, k = `<div${edite(c, `l.${i}.k`)}>${E(x.k)}</div>`, v = `<div${edite(c, `l.${i}.v`)}>${E(x.v)}</div>`;
          const r = s === "dessus" ? `<tr><td style="padding:8px 0;border-bottom:1px solid ${filet}"><div style="${ecriture(c, { fs: Math.round(fs * 0.8), lh: 1.5, maj: 1, ls: 0.8, c: c.doux })}">${k}</div><div${classe("dt")} style="${ecriture(c, { fs, lh: 1.4, g: 700, c: c.txt })}${COUPE_MOT}">${v}</div></td></tr>`
            : `<tr><td valign="top" width="${nb(b.cw, 32)}%"${zebre ? ` bgcolor="${zebre}"` : ""} style="padding:${p} 12px ${p} ${cote}px;${s === "zebre" ? "" : bd}${zebre ? `background-color:${zebre};` : ""}${ecriture(c, { fs, lh: 1.4, c: c.doux })}">${k}</td><td valign="top"${zebre ? ` bgcolor="${zebre}"` : ""}${classe("dt")} style="padding:${p} ${cote}px ${p} ${s === "cases" ? cote : 0}px;${s === "zebre" ? "" : bd}${zebre ? `background-color:${zebre};` : ""}${ecriture(c, { fs, lh: 1.4, g: b.gv ? 400 : 700, c: c.txt })}${COUPE_MOT}">${v}</td></tr>`;
          return !ed && seul(x.v) ? `<!--{{#si ${seul(x.v)}}}-->${r}<!--{{/si}}-->` : r;
        }).join("")}</table>`;
        return { h, t: L.map(x => { const t = `${ditV(x.k)} : ${ditV(x.v)}\n`; return seul(x.v) ? `{{#si ${seul(x.v)}}}${t}{{/si}}` : t; }).join("").trim() };
      } },
    numero: { nom: "Chiffre en grand", fam: "Spectacle", p: [12, 12], neuf: () => ({ k: "Numéro de réservation", v: "{{numero}}" }),
      rend(b, c) {                    // s : "" (un cadre pointillé, en machine à écrire), "plein" (sur la couleur) ou "nu" (le chiffre seul, comme un score) ; dd : la légende dessous
        const s = b.s || "", ac = coul(b.ac, c.o) || (s === "plein" ? c.a.accent : lisible(c.a.accent, c.fond)), fonds = s === "plein" ? ac : c.fond, encre = s === "plein" ? lisible(c.a.bc_ || "#ffffff", ac, 4) : coul(b.c, c.o) || (s === "nu" ? ac : c.txt), al = b.al || (c.al === "left" && s === "nu" ? "left" : "center");
        const k = `<div${edite(c, "k")} style="${ecriture(c, { fs: s ? 13 : 12, lh: 1.5, maj: s === "nu" || b.dd ? 0 : 1, ls: s === "nu" || b.dd ? 0 : 1, c: s === "plein" ? encre : c.doux })}">${E(b.k || "")}</div>`, v = `<div${classe(s !== "plein" && "dt")}${edite(c, "v")} style="${ecriture(c, { f: b.f || (s ? c.a.polt : "Courier New,monospace"), fs: nb(b.fs, s ? 44 : 30), lh: s ? 1.1 : 1.3, g: s ? c.a.gt : 700, ls: nb(b.ls, s ? 0 : 3), c: encre })}">${E(b.v || "")}</div>`;
        return { h: `<table ${TAB} width="100%"${s === "plein" ? ` bgcolor="${ac}"` : ""} style="border-collapse:separate;${s === "plein" ? `background-color:${ac};` : s ? "" : `border:2px dashed ${ac};`}border-radius:${nb(b.ra, s ? 0 : 10)}px"><tr><td align="${al}" style="text-align:${al};padding:${s === "nu" ? "0" : "16px 18px"}">${s === "nu" || b.dd ? v + k : k + v}</td></tr></table>`, t: `${ditV(b.k || "")} : ${ditV(b.v || "")}` };
      } },
    reponses: { nom: "Réponses du formulaire", fam: "Spectacle", p: [10, 10], neuf: () => ({ s: "dessus" }),
      rend(b, c) {
        const fs = nb(b.fs, c.a.fs), filet = melange(c.fond, c.txt, 0.18), s = b.s || "dessus", k = ecriture(c, { fs: s === "dessus" ? Math.round(fs * 0.82) : fs, lh: 1.45, c: c.doux }), v = ecriture(c, { fs, lh: 1.5, g: s === "dessus" ? 400 : 600, c: c.txt });
        const r = s === "dessus" ? `<tr><td style="padding:10px 0;border-bottom:1px solid ${filet}"><div style="${k}">{{champ}}</div><div${classe("dt")} style="${v}">{{valeur}}</div></td></tr>` : `<tr><td valign="top" width="34%" style="padding:8px 14px 8px 0;border-bottom:1px solid ${filet};${k}">{{champ}}</td><td valign="top"${classe("dt")} style="padding:8px 0;border-bottom:1px solid ${filet};${v}">{{valeur}}</td></tr>`;
        return { h: `<table ${TAB} width="100%" style="border-collapse:collapse"><!--{{#chaque reponses}}-->${r}<!--{{/chaque}}--></table>`, t: "{{#chaque reponses}}{{champ}} : {{valeur}}\n{{/chaque}}" };
      } },
    ligne: { nom: "Ligne", fam: "Mise en page", p: [14, 14], neuf: () => ({}),
      rend(b, c) {
        const w = Math.round(c.larg * borne(nb(b.w, 100), 2, 100) / 100), e = borne(nb(b.e, 1), 1, 40), cl = coul(b.c, c.o) || melange(c.fond, c.txt, 0.22), al = b.al || c.al || "left";
        if (b.s === "signes") return { h: `<div style="text-align:${b.al || "center"};${ecriture(c, { fs: nb(b.fs, 16), lh: 1.3, ls: 8, c: coul(b.c, c.o) || lisible(c.a.accent, c.fond) })}">${E(b.sg || "✦ ✦ ✦")}</div>`, t: ditV(b.sg || "* * *") };
        return { h: `<table ${TAB} width="${w}" align="${al}" style="width:${w < c.larg ? w + "px" : "100%"};max-width:100%;margin:${al === "center" ? "0 auto" : al === "right" ? "0 0 0 auto" : "0"}"><tr><td style="border-top:${e}px ${/^(dashed|dotted|double)$/.test(b.s) ? b.s : "solid"} ${cl};${NUL}">&nbsp;</td></tr></table>`, t: "----------" };
      } },
    decoupe: { nom: "Découpe", fam: "Mise en page", p: [0, 0], nu: true, neuf: () => ({ f: "penche", h: 48, c1: "", c2: "" }), rend: (b, c) => {      // une séparation penchée, en vague, en dents… : une image que l'appli dessine (mails-images.js)
      const i = c.o.decoupe ? c.o.decoupe(b, c.larg, coul(b.c1, c.o) || c.fond, coul(b.c2, c.o) || c.a.accent) : b.fait ? { u: adresse("fichiers/" + b.fait.n, c.o) } : null, h = Math.round(nb(b.h, 48) * c.larg / 600);
      return { h: i && i.u ? `<img src="${E(i.u)}" width="${c.larg}" height="${h}" alt="" style="display:block;width:100%;height:auto;border:0">` : "", t: "" };
    } },
    espace: { nom: "Espace", fam: "Mise en page", p: [0, 0], nu: true, neuf: () => ({ h: 30 }), rend: (b, c) => { const h = borne(nb(b.h, 30), 1, 300), hm = nb(b.hm, h); return { h: `<div${classe(hm !== h && c.R.cl(`height:${hm}px;line-height:${hm}px`))} style="height:${h}px;line-height:${h}px;font-size:1px;mso-line-height-rule:exactly">&nbsp;</div>`, t: "" }; } },
    colonnes: { nom: "Colonnes", fam: "Mise en page", p: [8, 8], neuf: () => ({ e: 24, c: [{ b: [] }, { b: [] }] }),
      rend(b, c) {
        const C = (b.c || []).slice(0, 5), n = C.length || 1, e = nb(b.e, 24), libre = c.larg - e * (n - 1), somme = C.reduce((s, x) => s + nb(x.w, 1), 0) || 1, va = b.va || "top", empile = b.em !== 0;
        const larg = C.map(x => Math.floor(libre * nb(x.w, 1) / somme)), ordre = C.map((x, i) => i); if (empile && b.inv) ordre.reverse();
        const R = C.map((x, i) => {
          const bo = nb(x.bo, 0), m = x.bg || bo ? 16 : 0, px = nb(x.px, m), py = nb(x.py, m), fond = coul(x.bg, c.o) || c.fond, r = suite(x.b || [], sousContexte(c, { larg: larg[i] - 2 * px - 2 * bo, fond, al: x.al || b.al || c.al, serre: 1, empile: empile || c.empile }));
          const t = `<table ${TAB} width="100%"${x.bg ? ` bgcolor="${fond}"` : ""}${c.o.edition ? ` data-z="${b.id}:${i}"` : ""} style="border-collapse:separate;width:100%;${x.bg ? `background-color:${fond};` : ""}${bo ? `border:${bo}px solid ${coul(x.bc, c.o) || melange(c.fond, c.txt, 0.25)};` : ""}${nb(x.ra, 0) ? `border-radius:${x.ra}px;` : ""}"><tr><td style="padding:${py}px ${px}px"><table ${TAB} width="100%">${r.h || (c.o.edition ? VIDE : "")}</table></td></tr></table>`;
          return { h: t, t: r.t, vide: !r.h };
        });
        const texte = R.map(r => r.t).filter(Boolean).join("\n\n"); if (!c.o.edition && R.every(r => r.vide)) return { h: "", t: "" };
        if (!empile) return { h: `<table ${TAB} width="100%" style="table-layout:fixed"><tr>${R.map((r, i) => `<td valign="${va}" width="${Math.round(larg[i] / c.larg * 1000) / 10}%">${r.h}</td>${i < n - 1 ? `<td width="${e}" style="width:${e}px;${NUL}">&nbsp;</td>` : ""}`).join("")}</tr></table>`, t: texte };
        const k = c.R.cl("display:block;width:100%;max-width:100%"), kp = j => c.R.cl(j < n - 1 ? `padding:0 0 ${nb(b.em_, Math.min(28, e || 16))}px` : "padding:0");
        const boites = ordre.map((i, j) => { const g = i ? e / 2 : 0, d = i < n - 1 ? e / 2 : 0, w = Math.floor(larg[i] + g + d); return si_(`<td valign="${va}" width="${w}" style="width:${w}px">`) + `<div${classe(k)}${b.inv ? ' dir="ltr"' : ""} style="display:inline-block;width:100%;max-width:${w}px;vertical-align:${va};text-align:left;font-size:${c.a.fs}px"><table ${TAB} width="100%"><tr><td${classe(kp(j))} style="padding:0 ${Math.ceil(d)}px 0 ${Math.ceil(g)}px">${R[i].h}</td></tr></table></div>` + si_("</td>"); }).join("");
        return { h: `<div${b.inv ? ' dir="rtl"' : ""} style="font-size:0;text-align:${b.inv ? "right" : "left"}">${si_(`<table ${TAB} width="${c.larg}"${b.inv ? ' dir="rtl"' : ""}><tr>`)}${boites}${si_("</tr></table>")}</div>`, t: texte };
      } },
    boite: { nom: "Encadré", fam: "Mise en page", p: [10, 10], neuf: () => ({ cadre: { bg: "", px: 24, py: 22, ra: 8 }, b: [] }),
      rend(b, c) {
        const r = suite(b.b || [], sousContexte(c, { al: b.al || c.al, serre: 1 })); if (!r.h && !c.o.edition) return { h: "", t: "" };
        return { h: `<table ${TAB} width="100%"${c.o.edition ? ` data-z="${b.id}:0"` : ""}>${r.h || VIDE}</table>`, t: r.t };
      } },
    code: { nom: "Code html", fam: "Mise en page", p: [0, 0], nu: true, neuf: () => ({ h: "<p>Du html à toi.</p>" }), rend: (b, c) => { const h = String(b.h || "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ""); return { h, t: enTexte(h, c.o) }; } },
  };
  const NOMS_RESEAUX = { instagram: ["Instagram", "IG"], facebook: ["Facebook", "FB"], youtube: ["YouTube", "YT"], vimeo: ["Vimeo", "VI"], tiktok: ["TikTok", "TT"], linkedin: ["LinkedIn", "in"], x: ["X", "X"], whatsapp: ["WhatsApp", "WA"], telegram: ["Telegram", "TG"], bandcamp: ["Bandcamp", "BC"], soundcloud: ["SoundCloud", "SC"], spotify: ["Spotify", "SP"], mail: ["E-mail", "@"], tel: ["Téléphone", "Tél"], site: ["Site web", "www"] };
  const VIDE = '<tr><td class="ml-depot">Glisser un bloc ici</td></tr>';
  function sousContexte(c, x) {       // un endroit du mail : sur un autre fond, les couleurs du texte restent lisibles
    const r = Object.assign({}, c, { mx: 0, mxm: 0, serre: 0, prof: (c.prof || 0) + 1 }, x), f = r.fond;
    if (f !== c.fond) Object.assign(r, { txt: lisible(c.txt, f, 4), titre: lisible(c.titre, f), lien: lisible(c.lien, f), doux: contraste(c.doux, f) >= 3 ? c.doux : melange(lisible(c.txt, f, 4), f, 0.25) });
    return r;
  }

  /* ---------- une rangée : l'espace autour d'un bloc, son fond, son cadre, sa condition ---------- */
  const TEST = s => s && s.v ? `${s.non ? "#sinon" : "#si"} ${s.v}${s.op ? ` ${s.op} ${s.x || ""}` : ""}` : "";
  const sousSi = (b, h, com) => { const t = TEST(b.si); return t && h ? com ? `<!--{{${t}}}-->${h}<!--{{/${b.si.non ? "sinon" : "si"}}}-->` : `{{${t}}}${h}{{/${b.si.non ? "sinon" : "si"}}}` : h; };
  function rangee(b, c, bout) {       // bout : 1 le premier de sa colonne ou de son encadré, 2 le dernier, 3 le seul : il en touche le bord
    const D = BLOCS[b.t]; if (!D) return { h: "", t: "" };
    const nu = D.nu || b.bord, d = (D.p || [10, 10]).map((v, i) => bout & (i + 1) ? 0 : v), mx = nu ? 0 : c.mx, mxm = nu ? 0 : c.mxm;
    const p = [nb(b.pt, d[0]), nb(b.pr, mx), nb(b.pb, d[1]), nb(b.pl, mx)], pm = [nb(b.ptm, p[0]), nb(b.prm, b.pr != null && b.pr !== "" ? Math.min(b.pr, Math.max(mxm, 20)) : mxm), nb(b.pbm, p[2]), nb(b.plm, b.pl != null && b.pl !== "" ? Math.min(b.pl, Math.max(mxm, 20)) : mxm)];
    const bg = coul(b.bg, c.o), K = b.cadre, kb = K ? nb(K.bo, 0) : 0, kx = K ? nb(K.px, 20) : 0, ky = K ? nb(K.py, 16) : 0, kom = K ? nb(K.om, 0) : 0;
    const fondK = K ? coul(K.bg, c.o) || (b.t === "boite" && !(K.bg === "-") && !kb && !(K.im && K.im.src) ? melange(bg || c.fond, c.a.accent, 0.12) : "") : "";
    const al = b.al || c.al || "left", interieur = Math.max(40, c.larg - p[1] - p[3] - 2 * (kx + kb) - kom);
    let x = sousContexte(c, { larg: interieur, al, fond: fondK || bg || c.fond, mx: c.mx, mxm: c.mxm });
    if (K && K.c) { const e = coul(K.c, c.o); Object.assign(x, { txt: e, titre: e, doux: melange(e, x.fond, 0.3) }); }
    const r = D.rend(b, x); if (!r.h && !r.t) return { h: "", t: "" };
    let h = r.h;
    if (K) {
      const im = K.im && K.im.src ? image(K.im, c.larg - p[1] - p[3], x) : null, kxm = nb(K.pxm, Math.min(kx, 20));
      const dedans = `<td${kxm !== kx ? classe(c.R.cl(`padding-left:${kxm}px;padding-right:${kxm}px`)) : ""} align="${al}" style="padding:${ky}px ${kx}px">${h}</td>`;
      const fonds = im && im.u ? ` background="${E(im.u)}"` : "", st = `border-collapse:separate;width:100%;${fondK ? `background-color:${fondK};` : ""}${im && im.u ? `background-image:url('${im.u.replace(/'/g, "%27")}');background-size:cover;background-position:center;` : ""}${kb ? `border:${kb}px ${/^(dashed|dotted|double)$/.test(K.bs) ? K.bs : "solid"} ${coul(K.bc, c.o) || x.txt};` : ""}${nb(K.ra, 0) ? `border-radius:${K.ra}px;` : ""}`;
      h = ombre(`<table ${TAB} width="100%"${fondK ? ` bgcolor="${fondK}"` : ""}${fonds} style="${st}"><tr>${dedans}</tr></table>`, coul(K.omc, c.o) || c.a.accent, kom, true, bg || c.fond, nb(K.ra, 0));
    }
    const memes = p.every((v, i) => v === pm[i]), cl = [!memes && c.R.cl(`padding:${pm.map(v => v + "px").join(" ")}`), b.alm && b.alm !== al && c.R.cl(`text-align:${b.alm}`), b.sansm && !c.o.edition && c.R.cl("display:none"), b.sansd && "sd", b.bg && "db"];
    const td = `<tr${c.o.edition ? "" : b.sansd ? ' class="sd"' : ""}><td${classe(...cl)} align="${al}"${bg ? ` bgcolor="${bg}"` : ""}${c.o.edition ? ` data-b="${b.id}"` : ""} style="padding:${p.map(v => v + "px").join(" ")};${bg ? `background-color:${bg};` : ""}text-align:${al}${b.sansd && !c.o.edition ? ";display:none;mso-hide:all" : ""}">${h}</td></tr>`;
    return { h: c.o.edition ? td : sousSi(b, td, true), t: c.o.edition ? r.t : sousSi(b, r.t) };
  }
  function suite(l, c) { const R = l.map((b, i) => rangee(b, c, c.serre ? (i ? 0 : 1) + (i === l.length - 1 ? 2 : 0) : 0)); return { h: R.map(r => r.h).join(""), t: R.map(r => r.t).filter(Boolean).join("\n\n") }; }

  /* ---------- le mail entier ---------- */
  const COUPURE = "&#847;&zwnj;&nbsp;".repeat(70);      // après la ligne grise, pour que la messagerie n'y ajoute pas le début du mail
  function compile(m, o) {
    o = o || {}; m = m || {};
    const a = allureDe(m.a, o), R = registre(), larg = borne(nb(a.larg, 600), 320, 900), bo = nb(a.bo, 0), om = nb(a.om, 0);
    const carte = { a, o, R, larg: larg - 2 * bo - om, mx: nb(a.mx, 34), mxm: nb(a.mxm, 20), fond: a.dessous, txt: a.txt, titre: a.titre, doux: a.doux, lien: a.lien, al: a.al || "left" };
    const morceaux = []; (m.b || []).forEach(b => { const d = morceaux[morceaux.length - 1]; if (b.pleine) morceaux.push({ pleine: b }); else if (d && d.l) d.l.push(b); else morceaux.push({ l: [b] }); });
    const fr = !o.edition && /^fr/i.test(a.langue || o.langue || "fr"), textes = [], cadreCarte = h => fantome(larg, `<table ${TAB} width="100%"${a.carte ? ` bgcolor="${a.carte}"` : ""}${classe("dc")} style="border-collapse:separate;width:100%;max-width:${larg}px;margin:0 auto;${a.carte ? `background-color:${a.carte};` : ""}${bo ? `border:${bo}px ${/^(dashed|dotted|double)$/.test(a.bs) ? a.bs : "solid"} ${a.bc};` : ""}${nb(a.ra, 0) ? `border-radius:${a.ra}px;overflow:hidden;` : ""}">${h}</table>`);
    const vide = h => h ? `<tr><td style="height:${h}px;${NUL}" height="${h}">&nbsp;</td></tr>` : "";
    const H = morceaux.map((x, i) => {
      if (x.pleine) {                 // une bande sur toute la largeur de la fenêtre
        const b = x.pleine, fond = coul(b.bg, o) || a.fond, c = sousContexte(carte, { larg, fond, mx: carte.mx, mxm: carte.mxm }), r = rangee(Object.assign({}, b, { bg: "", si: null }), c);
        textes.push(o.edition ? r.t : sousSi(b, r.t));
        const t = `<tr><td align="center"${classe("db")} bgcolor="${fond}" style="background-color:${fond};padding:0">${fantome(larg, `<table ${TAB} width="100%" style="width:100%;max-width:${larg}px;margin:0 auto">${r.h}</table>`)}</td></tr>`;
        return r.h ? o.edition ? t : sousSi(b, t, true) : "";
      }
      const r = suite(x.l, carte); textes.push(r.t); if (!r.h) return "";
      const nue = !a.carte && !bo, colle = b => nue || b && (b.bord || b.bg || b.t === "decoupe");      // une image bord à bord, une bande de couleur : collée au haut ou au bas de la carte
      const c = cadreCarte((colle(x.l[0]) ? "" : vide(nb(a.hautc, 16))) + r.h + (colle(x.l[x.l.length - 1]) ? "" : vide(nb(a.basc, 22))));
      return `<tr><td align="center"${classe(R.cl(`padding-left:${nb(a.cotem, 0)}px;padding-right:${nb(a.cotem, 0)}px`))} style="padding:0 ${nue ? 0 : 12}px">${om ? fantome(larg, `<table ${TAB} width="100%" style="width:100%;max-width:${larg}px;margin:0 auto"><tr><td>${ombre(c, a.omc, om, true, a.fond, nb(a.ra, 0))}</td></tr></table>`) : c}</td></tr>`;
    }).join("");
    const polices = [...R.polices.keys()].map(n => o.police ? o.police(n) : o.base ? { lien: String(o.base).replace(/\/*$/, "/") + "polices/" + n.toLowerCase().replace(/\s+/g, "-") + "/police.css" } : null).filter(Boolean);
    const S = { f: coul(a.sf, o, "#121018"), c: coul(a.sc, o, "#1d1a27"), t: coul(a.st, o, "#f1eef8"), a: coul(a.sa, o, "#b7a8ff") };
    const soir = a.sombre === "adapte" ? [".df{background-color:" + S.f + "!important}", ".dc{background-color:" + S.c + "!important}", ".dt,.dh,.dt p,.dt li{color:" + S.t + "!important}", ".da{color:" + S.a + "!important}"] : null;
    const css = `${polices.filter(p => p.lien).map(p => `@import url("${p.lien}");`).join("")}${polices.map(p => p.css || "").join("")}`, garde = a.sombre === "garde" ? (clarte(a.dessous) < 0.2 ? "dark" : "light") : "";
    const style = `<style>${garde ? `:root{color-scheme:${garde} only;supported-color-schemes:${garde}}` : ":root{color-scheme:light dark;supported-color-schemes:light dark}"}body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0;mso-table-rspace:0}img{-ms-interpolation-mode:bicubic}a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}u+.corps a,#MessageViewBody a{color:inherit}`
      + `@media (max-width:${larg + 20}px){${R.css()}tr.sd{display:table-row!important}td.sd{display:table-cell!important}}${soir ? `@media (prefers-color-scheme:dark){${soir.join("")}}${soir.map(r => "[data-ogsc] " + r.replace(/,\./g, ",[data-ogsc] .")).join("")}` : ""}</style>`;
    const avant = String(m.avant || "").trim();
    const html = `<!DOCTYPE html><html lang="${E(a.langue || o.langue || "fr")}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no"><meta name="color-scheme" content="${garde ? garde + " only" : "light dark"}"><meta name="supported-color-schemes" content="${garde || "light dark"}"><title>${E(m.objet || "")}</title>`
      + si_(`<xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><style>table{border-collapse:collapse}td{mso-line-height-rule:exactly}</style>`) + (css ? `<!--[if !mso]><!--><style>${css}</style><!--<![endif]-->` : "") + style
      + `</head><body${classe("corps", "df")} style="margin:0;padding:0;width:100%;background-color:${a.fond}">${avant ? `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${a.fond};mso-hide:all">${E(avant)}${o.edition ? "" : COUPURE}</div>` : ""}`
      + `<table ${TAB} width="100%" bgcolor="${a.fond}"${classe("df")} style="width:100%;margin:0;padding:0;background-color:${a.fond}">${vide(nb(a.haut, 28))}${(fr ? soigne(H) : H) || (o.edition ? `<tr><td align="center">${cadreCarte(VIDE)}</td></tr>` : "")}${vide(nb(a.bas, 28))}</table></body></html>`;
    return { objet: String(m.objet || ""), html, texte: textes.filter(Boolean).join("\n\n").replace(/\u00a0/g, " "), poids: octets(html) };
  }
  /* la typographie française : un « ? » ou un « h » ne part pas tout seul à la ligne suivante (les textes, pas les balises) */
  const typo = t => t.replace(/ ([:;!?»%€])/g, "&nbsp;$1").replace(/« /g, "«&nbsp;").replace(/(\d) (h|min|CHF|EUR|km|ans|heures?|minutes?)(?![a-zà-ÿ])/gi, "$1&nbsp;$2").replace(/(\d&nbsp;h) (\d\d)(?!\d)/g, "$1&nbsp;$2");
  const soigne = h => h.replace(/>([^<>]+)(?=<)/g, (x, t) => ">" + typo(t));
  const octets = s => typeof TextEncoder === "undefined" ? unescape(encodeURIComponent(s)).length : new TextEncoder().encode(s).length;
  const COUPE = 102 * 1024;           // au-delà, Gmail coupe le mail et cache la suite sous un lien

  /* ---------- se promener dans un modèle ---------- */
  const listesDe = b => b.t === "colonnes" ? (b.c || []).map(x => x.b = x.b || []) : b.t === "boite" ? [b.b = b.b || []] : [];
  function chaque(l, f, parent) { (l || []).slice().forEach((b, i) => { f(b, l, i, parent); listesDe(b).forEach(x => chaque(x, f, b)); }); }
  function trouve(m, id) { let r = null; chaque(m.b, (b, l, i, parent) => { if (b.id === id) r = { b, l, i, parent }; }); return r; }
  const imagesDe = b => [b.im].concat(b.t === "galerie" ? b.l : []).concat(b.cadre && b.cadre.im ? [b.cadre.im] : []).filter(x => x && x.src);
  let compteur = 0;
  const idBloc = () => "b" + Date.now().toString(36) + (compteur++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
  function renumerote(l) { chaque(l, b => { b.id = idBloc(); }); return l; }      // des blocs copiés prennent des numéros à eux
  const neuf = (t, plus) => Object.assign({ id: idBloc(), t }, BLOCS[t].neuf(), plus);
  const cleDe = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");      // un nom de variable, sans accents ni espaces
  function trousDe(m) {               // celles qui laisseraient un trou, restées vides : ni « {{prenom|toi}} », ni ce qui ne se montre que si la valeur est là, ni une ligne de récapitulatif
    const s = new Set(), va = x => {
      if (typeof x === "string") x.replace(/\{\{\s*#\s*(si|sinon|chaque)\b[^{}]*\}\}[\s\S]*?\{\{\s*\/\s*\1\s*\}\}/gi, "").replace(/\{\{\s*([^#/{}|][^{}|]*?)\s*\}\}/g, (t, v) => { s.add(cleDe(v)); return ""; }); else if (Array.isArray(x)) x.forEach(va);
      else if (x && typeof x === "object" && !(x.si && x.si.v)) Object.entries(x).forEach(([k, v]) => { if (!(k === "v" && x.k != null && /^\s*\{\{[^{}|#/]+\}\}\s*$/.test(v))) va(v); });
    };
    va([m.objet, m.avant, m.b]); return s;
  }
  function variablesDe(m) {           // les variables dont un modèle se sert, dans l'ordre où elles arrivent
    const r = [], t = JSON.stringify([m.objet, m.avant, m.b]); t.replace(/\{\{\s*([^{}]*?)\s*\}\}/g, (x, v) => { v = v.replace(/^#\s*(si|sinon|chaque)\s+/i, "").split(/\||!?=/)[0].trim(); if (v && v[0] !== "/" && !r.includes(v)) r.push(v); return ""; });
    chaque(m.b, b => { if (b.si && b.si.v && !r.includes(b.si.v)) r.push(b.si.v); });
    return r;
  }

  /* ---------- ce qui peut clocher, avant d'envoyer ---------- */
  /* rend [{ g: "mal" ou "conseil", m: le mot, b: le bloc }]. connues : les variables que ce mail recevra (sans elle, on ne les vérifie pas). */
  function controle(m, o, connues) {
    const r = [], dit = (g, t, b) => r.push({ g, m: t, b: b && b.id }), c = compile(m, o), cle = cleDe;
    const objet = String(m.objet || "").replace(VAR, "xxxxxxxx").trim(); let n = 0;
    if (!objet) dit("mal", "Ce mail n'a pas d'objet."); else if (objet.length > 70) dit("conseil", `L'objet est long (${objet.length} signes) : un téléphone en montre une quarantaine.`);
    if (/^[^a-zà-ÿ]{12,}$/.test(objet.replace(/xxxxxxxx/g, "")) && /[A-ZÀ-Þ]{8}/.test(objet)) dit("conseil", "Un objet tout en capitales part plus souvent dans les indésirables.");
    if (!String(m.avant || "").trim()) dit("conseil", "La ligne grise, à côté de l'objet, est vide : la messagerie y mettra le début du mail.");
    chaque(m.b, b => {
      n++;
      (b.t === "bouton" || b.t === "menu" ? b.l || [] : []).forEach(x => { if (!adresse(x.u, o || {})) dit("mal", `« ${ditV(x.t) || "Un bouton"} » ne mène nulle part : il ne s'affichera pas.`, b); });
      if (b.t === "image" && !(b.im && b.im.src)) dit("mal", "Une image n'est pas choisie : elle ne s'affichera pas.", b);
      if (b.t === "galerie" && (b.l || []).some(x => !x.src)) dit("mal", "Il manque une image dans la galerie.", b);
      if (imagesDe(b).some(im => im.auto)) dit("conseil", "Une photo a été prise dans le site pour remplir la place : la garder, ou la changer.", b);
      imagesDe(b).forEach(im => { if (!String(im.alt || "").trim() && !(b.cadre && b.cadre.im === im)) dit("conseil", "Une image n'a pas de description : beaucoup de messageries cachent les images au début, et montrent ces mots à la place.", b); });
      if (/^(boite|colonnes)$/.test(b.t) && listesDe(b).every(l => !l.length)) dit("conseil", `Un bloc « ${BLOCS[b.t].nom} » est vide : il ne s'affichera pas.`, b);
    });
    if (!n) dit("mal", "Ce mail est vide.");
    if (c.poids > COUPE) dit("mal", `Ce mail est trop lourd (${Math.round(c.poids / 1024)} Ko de texte et de mise en page) : Gmail le coupera après 102 Ko.`); else if (c.poids > COUPE * 0.8) dit("conseil", `Ce mail pèse ${Math.round(c.poids / 1024)} Ko : au-delà de 102 Ko, Gmail le coupe.`);
    if (connues) { const C = connues.map(cle); variablesDe(m).forEach(v => { if (!C.includes(cle(v)) && !/^(champ|valeur|rang)$/.test(cle(v))) dit("mal", `« {{${v}}} » n'existe pas pour ce mail : elle restera vide.`); }); }
    const A = allureDe(m.a, o); if (contraste(A.txt, A.dessous) < 4.5) dit("conseil", "Le texte se détache mal de son fond : il sera difficile à lire.");
    return r;
  }

  return { compile, controle, BLOCS, ALLURE, NOMS_RESEAUX, allureDe, lave, enLigne, enTexte, adresse, pile, famille, SURES, coul, lisible, contraste, clarte, melange, chaque, trouve, listesDe, imagesDe, idBloc, renumerote, neuf, variablesDe, trousDe, jourDe, octets, COUPE, copieDe, entites };
})();
if (typeof module !== "undefined") module.exports = { mailsRemplir_, MAILS_REMPLIR, MailsMoteur };      // pour l'essayer hors du navigateur (outils/essai-mails.js)
