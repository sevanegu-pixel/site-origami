/* Origami Atelier : reprendre ce qu'on a déjà dans l'appli Boîte mail. Une boîte qu'elle a installée (mails-ancien.js) garde des modèles, des phrases toutes
   faites, des blocs et des pieds de page ; on choisit lesquels, en les voyant, et ils arrivent dans « Mes modèles » et dans les phrases, en blocs qu'on peut
   changer comme les autres. Rien ne change dans Boîte mail.
     enBlocs(html, o)            un html de mail → les blocs de mails-moteur.js ; o.image(src) rend l'adresse d'une image d'ici, ou rien
     modele(m, pieds, o)         un modèle de Boîte mail → un modèle à soi
     ouvre(W, compte, { dit, fini })      la fenêtre où l'on choisit ; fini({ modeles, blocs, phrases }) : ce qui est arrivé
   Dans Boîte mail, un bloc est une table qui dit ses réglages (data-bloc, data-reglages) : ceux que l'on connaît deviennent le bloc pareil d'ici. Le reste se lit
   dans son html : titres, textes, images, boutons, listes, colonnes, encadrés, liens vers les réseaux. */
"use strict";
const MailsReprise = (() => {
  const M = MailsMoteur, MM = MailsModeles, EC = MailsEcran, esc_ = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const B = (t, p) => { const b = Object.assign({ id: M.idBloc(), t }, M.BLOCS[t].neuf(), p); Object.keys(b).forEach(k => { if (b[k] === undefined) delete b[k]; }); return b; };
  const COTES = { gauche: "left", centre: "center", droite: "right", left: "left", center: "center", right: "right", start: "left", end: "right" }, VIDE = /^[\s\u00a0\u200b-\u200f\ufeff\u00ad]*$/, LARGE = 540;
  const RESEAU = [[/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(facebook\.com|fb\.(com|me))$/, "facebook"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)vimeo\.com$/, "vimeo"], [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)linkedin\.com$/, "linkedin"], [/(^|\.)(x|twitter)\.com$/, "x"], [/(^|\.)(wa\.me|whatsapp\.com)$/, "whatsapp"], [/(^|\.)(t\.me|telegram\.(me|org))$/, "telegram"], [/(^|\.)bandcamp\.com$/, "bandcamp"], [/(^|\.)soundcloud\.com$/, "soundcloud"], [/(^|\.)spotify\.com$/, "spotify"]];
  const reseau = u => { try { const h = new URL(u).hostname; return (RESEAU.find(x => x[0].test(h)) || [])[1] || ""; } catch (e) { return ""; } };
  const MOIS = ["jan", "fev", "mar", "avr", "mai", "juin", "juil", "aou", "sep", "oct", "nov", "dec"];

  /* « 14 nov. 2026 », « samedi 12 décembre 2026, 20h30 », « 12.03.2027 » → 2026-11-14, ou rien */
  function iso(t) {
    t = String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); const deux = n => String(n).padStart(2, "0"); let m = /\b(\d{1,2})(?:er)?\s+([a-z]{3,9})\.?\s+(20\d\d)\b/.exec(t), a, mo, j;
    if (m) { j = +m[1]; a = m[3]; mo = MOIS.findIndex(x => m[2].startsWith(x)) + 1; } else if (m = /\b(\d{1,2})[./](\d{1,2})[./](20\d\d)\b/.exec(t)) { j = +m[1]; mo = +m[2]; a = m[3]; } else if (m = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(t)) { a = m[1]; mo = +m[2]; j = +m[3]; }
    if (!m || !mo || mo > 12 || !j || j > 31) return ""; const h = /\b(\d{1,2})\s*(?:h|:)\s*(\d\d)?\b/.exec(t.slice(m.index + m[0].length)); return `${a}-${deux(mo)}-${deux(j)}` + (h && +h[1] < 24 ? `T${deux(h[1])}:${h[2] || "00"}` : "");
  }

  /* ---------- lire le html ---------- */
  const hexa = v => { const m = /^#([0-9a-f]{3})$/i.exec(v) || null; if (m) return "#" + [...m[1]].map(c => c + c).join("").toLowerCase(); if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); const r = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?/i.exec(v || ""); return r && r[4] !== "0" ? "#" + [1, 2, 3].map(i => Math.min(255, +r[i]).toString(16).padStart(2, "0")).join("") : ""; };
  const px = v => { const m = /^(-?\d+(?:\.\d+)?)(px|pt)?$/.exec(String(v || "").trim()); return m ? Math.round(+m[1] * (m[2] === "pt" ? 4 / 3 : 1)) : 0; }, dit = e => e.textContent.replace(/\s+/g, " ").trim(), nu = e => VIDE.test(e.textContent);
  const fondDe = e => hexa(e.style.backgroundColor || e.getAttribute("bgcolor") || ""), coteDe = e => COTES[e.style.textAlign] || COTES[String(e.getAttribute("align") || "").toLowerCase()] || "";
  const cache = e => e.style.display === "none" || /^(SCRIPT|STYLE|TITLE|HEAD|META|LINK|TEMPLATE|NOSCRIPT)$/.test(e.tagName);
  const enBouton = a => a.tagName === "A" && !nu(a) && !a.querySelector("img") && (fondDe(a) || (px(a.style.borderTopWidth) && px(a.style.paddingLeft) > 6)) && (px(a.style.paddingLeft) > 6 || px(a.style.width) > 20);
  const filet = e => e.tagName === "HR" || (/^(DIV|P|TD)$/.test(e.tagName) && nu(e) && !e.querySelector("img,hr") && (px(e.style.borderTopWidth) || px(e.style.borderBottomWidth)) && !px(e.style.borderLeftWidth));
  const SPECIAL = "img,hr,table,h1,h2,h3,h4,h5,h6", special = e => !!e.querySelector(SPECIAL) || [...e.querySelectorAll("a,div,td,p")].some(x => enBouton(x) || filet(x) || (x.tagName !== "A" && fondDe(x) && !nu(x))), ENLIGNE = /^(A|B|STRONG|I|EM|U|S|STRIKE|DEL|SPAN|FONT|SUB|SUP|SMALL|BIG|LABEL|CODE|MARK|ABBR|TIME|WBR)$/;
  const SURES = /^(arial|helvetica|sans-serif|-apple-system|system-ui|inherit)$/i;
  function ecrit(e, av) {             // l'écriture dont un bloc hérite : ce qui devient les réglages du texte
    const s = e.style, r = Object.assign({}, av), c = hexa(s.color || e.getAttribute("color") || ""), f = s.fontFamily, t = px(s.fontSize); if (c) r.c = c; if (f) r.f = SURES.test(f.split(",")[0].replace(/["']/g, "").trim()) ? undefined : f.replace(/"/g, "'"); if (t) r.fs = t;
    if (s.fontWeight) r.g = /^(bold|[6-9]00)$/.test(s.fontWeight) ? 700 : undefined; if (s.fontStyle) r.it = s.fontStyle === "italic" ? 1 : undefined; if (s.textTransform) r.maj = s.textTransform === "uppercase" ? 1 : undefined; if (s.letterSpacing) r.ls = px(s.letterSpacing) || undefined; return r;
  }

  /* les couleurs écrites dans le html : un gris presque noir n'est que « la couleur du texte », et une couleur qui disparaîtrait dans son fond laisse celle de l'allure */
  function accorde(L, fond) {
    const banal = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return M.contraste(c, "#ffffff") > 8 && Math.max(...v) - Math.min(...v) < 26; }, perd = (c, f) => /^#[0-9a-f]{6}$/i.test(c || "") && (banal(c) ? M.contraste(c, f) < 4.5 || f === "#ffffff" : M.contraste(c, f) < 2.4);
    L.forEach(b => {
      const x = b.cadre && /^#/.test(b.cadre.bg || "") ? b.cadre.bg : fond; if (b.t === "texte" || b.t === "titre" || b.t === "ligne") { if (perd(b.c, x)) delete b.c; } if (typeof b.h === "string" && /[";\s]color:/i.test(b.h)) { const h = b.h.replace(/(["';\s])color:\s*(#[0-9a-f]{6})\b;?/gi, (t, d, c) => perd(c, x) ? d : t); if (h !== b.h) b.h = b.t === "titre" ? M.enLigne(h) : M.lave(h); }
      if (b.b) accorde(b.b, x); if (b.t === "colonnes") b.c.forEach(c => accorde(c.b || [], /^#/.test(c.bg || "") ? c.bg : x));
    }); return L;
  }

  function enBlocs(html, o) {
    o = o || {}; html = String(html || ""); if (!/<[a-z][^>]*>/i.test(html)) { const l = html.replace(/\r/g, "").trim().split(/\n{2,}/).filter(x => x.trim()); return l.length ? [B("texte", { h: l.map(p => `<p>${esc_(M.entites(p.trim())).replace(/\n/g, "<br>")}</p>`).join("") })] : []; }      // un texte simple : ses lignes vides font les paragraphes
    const D = document.implementation.createHTMLDocument(""); D.body.innerHTML = html.replace(/<!--[\s\S]*?-->/g, ""); D.body.querySelectorAll("script, style, svg, template, iframe, object").forEach(n => n.remove());
    const image = (i, a) => { const src = i.getAttribute("src") || "", s = /placehold\.co\//.test(src) ? "" : /^(cid|data):/i.test(src) ? (o.image && o.image(src)) || "" : /^https?:/i.test(src) ? src : "", u = a ? a.getAttribute("href") || "" : ""; return { src: s, alt: i.getAttribute("alt") || "", u: /^https?:\/\/$/.test(u) ? "" : u || undefined }; };

    let ici = LARGE;                  // la largeur de la colonne que l'on lit
    /* un endroit du mail : ce qu'on y a déjà posé, et la ligne en cours */
    function lieu(st, al) {
      const L = [], Z = { L, par: [], ligne: "", lst: null, lal: "" };
      Z.finit = () => { const t = Z.ligne.replace(/^(\s|<br>)+|(\s|<br>)+$/g, ""); if (t && !VIDE.test(t.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " "))) Z.par.push({ h: t, st: Z.lst || {}, al: Z.lal }); Z.ligne = ""; Z.lst = null; };
      Z.pose = () => {                // des paragraphes de la même écriture font un seul texte
        Z.finit(); let b = null, k = ""; Z.par.forEach(p => { if (p.blanc) { if (b) b.blanc = 1; return; } const n = JSON.stringify([p.st, p.al]), h = p.brut ? p.h : `<p>${p.h}</p>`; if (b && n === k) { b.h = p.serre && b.serre && !b.blanc && !p.brut && /<\/p>$/.test(b.h) ? b.h.slice(0, -4) + "<br>" + p.h + "</p>" : b.h + h; b.serre = p.serre; b.blanc = 0; } else { b = Object.assign({ h, serre: p.serre }, p); b.h = h; k = n; L.push(b); } });
        for (let i = 0; i < L.length; i++) if (!L[i].t) { const x = L[i], h = M.lave(x.h); L[i] = h ? B("texte", Object.assign({ h, al: x.al || undefined }, x.st)) : null; }
        for (let i = L.length - 1; i >= 0; i--) if (!L[i]) L.splice(i, 1); Z.par = [];
      };
      Z.bloc = b => { Z.pose(); [].concat(b).forEach(x => L.push(x)); }; return Z;
    }
    function dans(noeuds, Z, st, al) {
      noeuds.forEach(n => {
        if (n.nodeType === 3) { if (VIDE.test(n.nodeValue) && !Z.ligne) return; Z.lst = Z.lst || st; Z.lal = al; Z.ligne += esc_(n.nodeValue.replace(/\s+/g, " ")); return; } if (n.nodeType !== 1 || cache(n)) return;
        const T = n.tagName, a2 = coteDe(n) || al; if (n.dataset.bloc) { const b = connu(n, st, al); Z.bloc(b || decoupe(n, st, al)); return; }
        if (T === "BR") { Z.ligne += "<br>"; return; } if (filet(n)) { const c = hexa(n.style.borderTopColor || n.style.borderBottomColor || ""), w = px(n.style.width); Z.bloc(B("ligne", { c: c || undefined, e: Math.max(1, px(n.style.borderTopWidth) || px(n.style.borderBottomWidth)), w: w && w < LARGE ? Math.max(4, Math.round(w / LARGE * 100)) : undefined, al: w ? al || undefined : undefined })); return; }
        if (T === "IMG") { poseImage(n, null, Z, al); return; }
        if (/^H[1-6]$/.test(T)) { const s = ecrit(n, {}); if (!nu(n)) Z.bloc(B("titre", { h: M.enLigne(n.innerHTML), n: Math.min(4, +T[1]), al: a2 || undefined, c: s.c, f: s.f, fs: s.fs, it: s.it })); if (n.querySelector("img")) n.querySelectorAll("img").forEach(i => poseImage(i, i.closest("a"), Z, a2)); return; }
        if (T === "A") {
          const u = n.getAttribute("href") || "", r = reseau(u), i = n.querySelector("img"), d = Z.L[Z.L.length - 1];
          if ((i && r && nu(n) && (px(i.getAttribute("width")) || px(i.style.width) || 99) < 60) || (enBouton(n) && px(n.style.width) && px(n.style.width) < 60)) { Z.finit(); const x = { r: r || "site", u }, t = i ? px(i.getAttribute("width")) || px(i.style.width) : px(n.style.width), suite = !Z.par.length && d && d.t === "reseaux"; if (suite) d.l.push(x); else Z.bloc(B("reseaux", { l: [x], ta: Math.max(24, Math.min(48, t || 32)), al: al || undefined })); return; }
          if (i && nu(n)) { poseImage(i, n, Z, al); return; }
          if (enBouton(n)) { Z.finit(); const f = fondDe(n), c = hexa(n.style.color), x = { t: dit(n), u: /^https?:\/\/$/.test(u) ? "" : u }, ra = px(n.style.borderRadius) || 0, suite = !Z.par.length && d && d.t === "bouton" && d.l.length < 4 && d.ra === ra; if (f) { x.bg = f; if (c) x.c = c; } else x.s = "contour"; if (suite) d.l.push(x); else Z.bloc(B("bouton", { l: [x], ra, al: al || undefined, large: n.style.display === "block" ? 1 : undefined })); return; }
        }
        if (ENLIGNE.test(T)) { if (special(n)) { dans(n.childNodes, Z, ecrit(n, st), al); return; } if (nu(n) && !n.querySelector("br")) { if (Z.ligne) Z.ligne += " "; return; } Z.lst = Z.lst || st; Z.lal = al; const c = n.cloneNode(true); c.querySelectorAll("[class],[data-r]").forEach(x => { x.removeAttribute("class"); x.removeAttribute("data-r"); }); c.removeAttribute("class"); if (T === "A" && n.style.fontWeight && /^(bold|[6-9]00)$/.test(n.style.fontWeight)) c.innerHTML = `<b>${c.innerHTML}</b>`; Z.ligne += c.outerHTML; return; }
        if (/^(UL|OL)$/.test(T)) { Z.finit(); if (!nu(n)) Z.par.push({ h: n.outerHTML, brut: 1, st, al }); return; }
        if (T === "TABLE") { tableau(n, Z, ecrit(n, st), a2); return; }
        const f = fondDe(n), bord = px(n.style.borderLeftWidth) || px(n.style.borderTopWidth);      // une boîte, un paragraphe, une ligne de Gmail
        if (f && !nu(n) && f !== "#ffffff") { Z.bloc(encadre(n, n.childNodes, ecrit(n, st), a2, f)); return; }
        if (T === "BLOCKQUOTE" && bord) { Z.finit(); if (!nu(n)) Z.par.push({ h: n.outerHTML, brut: 1, st, al: a2 }); return; }
        const s2 = ecrit(n, st); Z.finit(); if (nu(n) && !special(n)) { Z.par.push({ blanc: 1 }); return; } const avant = Z.par.length, rang = Z.L.length; dans(n.childNodes, Z, s2, a2); Z.finit(); if (T !== "P" && Z.L.length === rang) for (let i = avant; i < Z.par.length; i++) if (!Z.par[i].brut && !Z.par[i].blanc) Z.par[i].serre = 1;
      });
    }
    function poseImage(i, a, Z, al) {
      const l = px(i.getAttribute("width")) || px(i.style.width) || px(i.style.maxWidth), im = image(i, a); if (l && l < 26 && Z.ligne) return; if (l && l < 26 && !im.u) return;      // une petite icône devant un mot
      if (l === 1 || (!im.src && !im.alt)) return; Z.bloc(B("image", { im, w: l && l < ici * 0.97 ? Math.max(5, Math.round(l / ici * 100)) : undefined, ra: Math.min(300, px(i.style.borderRadius)) || undefined, al: al || undefined }));
    }
    function encadre(n, noeuds, st, al, f) { const Z = lieu(st, al); dans(noeuds, Z, st, al); Z.pose(); return B("boite", { al: al || undefined, cadre: { bg: f || "-", px: Math.max(12, px(n.style.paddingLeft)), py: Math.max(10, px(n.style.paddingTop)), ra: px(n.style.borderRadius), bo: px(n.style.borderLeftWidth) || undefined, bc: px(n.style.borderLeftWidth) ? hexa(n.style.borderLeftColor) || undefined : undefined }, b: Z.L }); }
    function tableau(t, Z, st, al) {
      const rangs = [...t.rows].map(r => [...r.cells].filter(c => !cache(c) && (!nu(c) || special(c) || c.querySelector("img")))), ft = fondDe(t); if (ft && ft !== "#ffffff" && !nu(t)) { const z = lieu(st, al); rangees(rangs, z, st, al); z.pose(); Z.bloc(B("boite", { al: al || undefined, cadre: { bg: ft, px: 16, py: 12, ra: px(t.style.borderRadius) }, b: z.L })); return; }
      if (rangs.length > 1 && rangs.every(r => r.length === 2 && r.every(c => !special(c)))) { Z.bloc(B("infos", { l: rangs.map(r => ({ k: dit(r[0]), v: dit(r[1]) })) })); return; } rangees(rangs, Z, st, al);
    }
    function largeurs(r) {            // les parts de chaque colonne : celles qu'elle dit, sinon celle de son image (un logo à côté d'une adresse) ; rien quand tout est égal
      const l = r.slice(0, 5).map(c => { const w = c.getAttribute("width") || c.style.width || "", p = /^(\d+(?:\.\d+)?)%$/.exec(w); if (p) return +p[1]; if (px(w)) return px(w) / ici * 100; const i = c.querySelectorAll("img"), x = nu(c) && i.length === 1 && (px(i[0].getAttribute("width")) || px(i[0].style.width)); return x ? (x + 20) / ici * 100 : 0; });
      const libres = l.filter(x => !x).length, t = l.reduce((a, x) => a + x, 0); if (!t || t > 100.5 || (libres && t > 92)) return []; const part = libres ? (100 - t) / libres : 0, w = l.map(x => Math.max(5, Math.round(x || part))); return w.every(x => Math.abs(x - w[0]) < 2) ? [] : w;
    }
    function rangees(rangs, Z, st, al) {
      rangs.forEach(r => {
        if (!r.length) return; const une = c => { const s = ecrit(c.parentNode, st), s2 = ecrit(c, s), a = coteDe(c) || coteDe(c.parentNode) || al, f = fondDe(c) || fondDe(c.parentNode); return f && f !== "#ffffff" && !nu(c) ? [encadre(c, c.childNodes, s2, a, f)] : (() => { const z = lieu(s2, a); dans(filet(c) ? [c] : c.childNodes, z, s2, a); z.pose(); return z.L; })(); };
        if (r.length === 1) { const c = r[0]; Z.bloc(une(c)); return; } const W_ = largeurs(r), l = r.slice(0, 5), tout = ici, c_ = l.map((c, i) => { ici = Math.max(40, (tout - 16 * (l.length - 1)) * (W_[i] || 100 / l.length) / 100); const b = une(c); ici = tout; return Object.assign(W_[i] ? { w: W_[i] } : {}, { b }); }); Z.bloc(B("colonnes", { e: 16, c: c_ }));
      });
    }

    /* ---------- les blocs de Boîte mail, d'après leurs réglages ---------- */
    function connu(n, st, al) {
      let R; try { R = JSON.parse(n.dataset.reglages || "{}"); } catch (e) { return null; } const a = COTES[R.alignement] || coteDe((n.rows[0] || {}).cells ? n.rows[0].cells[0] || n : n) || undefined, E = Array.isArray(R.elements) ? R.elements.filter(Boolean) : [], x = CONNUS[n.dataset.bloc]; if (!x) return null;
      let l; try { l = x(R, E, a, n); } catch (e) { l = null; } if (!l || !(l = [].concat(l).filter(Boolean)).length) return null;
      const c = n.rows[0] && n.rows[0].cells[0], f = c && fondDe(c), bo = c && px(c.style.borderLeftWidth); return R.fond && R.fond !== "aucun" && f || bo ? [B("boite", { al: a, cadre: { bg: f || "-", px: Math.max(12, px(c.style.paddingLeft)), py: Math.max(10, px(c.style.paddingTop)), ra: px(c.style.borderRadius), bo: bo || undefined, bc: bo ? hexa(c.style.borderLeftColor) || undefined : undefined }, b: l })] : l;
    }
    const txt = t => esc_(String(t == null ? "" : t)).replace(/\n/g, "<br>"), par_ = t => String(t || "").split(/\n{2,}/).map(p => `<p>${txt(p.trim())}</p>`).join(""), lien = u => /^https?:\/\/$/.test(String(u || "").trim()) ? "" : String(u || "").trim(), uneImage = (src, alt, u) => image({ getAttribute: k => k === "src" ? src : alt || "" }, u ? { getAttribute: () => lien(u) } : null);
    const gros = (t, a, n) => t && B("titre", { h: txt(t), n: n || 3, al: a }), phrase = (t, p) => t && B("texte", Object.assign({ h: par_(t) }, p)), rangs = (E, n, une, e) => { const l = []; n = Math.max(1, Math.min(5, +n || 2)); for (let i = 0; i < E.length; i += n) { const c = E.slice(i, i + n).map(x => ({ b: [].concat(une(x)).filter(Boolean) })); l.push(c.length > 1 ? B("colonnes", { e: e || 16, c }) : c[0].b); } return l.flat(); }, large = v => +v && +v < LARGE ? Math.max(5, Math.round(+v / LARGE * 100)) : undefined;
    const desDates = (R, E) => { if (!E.length) return null; const l = E.map(x => ({ iso: iso([x.date, x.heure].filter(Boolean).join(" ")), t: x.lieu || x.titre || "", ou: x.ville || "", u: lien(x.lien) })); return l.every(x => x.iso) ? B("agenda", { s: R.style === "cartes" || !R.style ? "feuillets" : "lignes", bt: l.some(x => x.u) ? "Réserver" : "", l }) : B("infos", { l: E.map(x => ({ k: x.date || "", v: [x.lieu, x.ville].filter(Boolean).join(", ") })) }); };
    const CONNUS = {
      entete: (R, E, a, n) => { const i = n.querySelector("img"); return [i && B("image", { im: image(i, i.closest("a")), w: large(R.taille), al: a || "center" }), R.accroche && B("texte", { h: txt(R.accroche), al: a || "center", it: 1 })]; },
      titre: (R, E, a) => [R.surTitre && B("texte", { h: txt(R.surTitre), fs: 12, ls: 3, maj: 1, al: a, pb: 0 }), R.texte && B("titre", { h: R.soulignement === "filets" ? `\u2014 ${txt(R.texte)} \u2014` : txt(R.texte), n: +R.taille && +R.taille < 22 ? 3 : +R.taille && +R.taille < 29 ? 2 : 1, fs: +R.taille || undefined, c: "accent", al: a, pt: R.surTitre ? 2 : undefined }), R.soulignement === "trait" && B("ligne", { e: 2, c: "accent", pt: 2, pb: 6 }), R.sousTitre && B("texte", { h: txt(R.sousTitre), it: 1, al: a, pt: 2 })],
      affiche: (R, E, a) => { const im = R.image && uneImage(R.image, R.titre), i = im && im.src && B("image", { im }), t = [R.surTitre && B("texte", { h: txt(R.surTitre), fs: 12, ls: 3, maj: 1, al: a || "center", pb: 0 }), gros(R.titre, a || "center", 1), R.sousTitre && B("texte", { h: txt(R.sousTitre), al: a || "center", pt: 2 })]; return R.position === "dessus" ? [...t, i] : [i, ...t]; },
      texte: (R, E, a) => phrase(R.texte, { al: a, fs: +R.taille || undefined, g: R.style === "gras" ? 700 : undefined, it: R.style === "italique" ? 1 : undefined, c: R.style === "accent" ? "accent" : undefined }),
      "texte-image": (R, E, a) => { const w = Math.max(20, Math.min(70, +R.largeurImage > 100 ? +R.largeurImage / 6 : +R.largeurImage || 40)), im = R.image ? uneImage(R.image, R.titre) : { src: "", alt: R.titre || "" }, c = [{ w, b: [B("image", { im, ra: Math.min(300, +R.coinsImage || 0) || undefined })] }, { w: 100 - w, b: [gros(R.titre, a), phrase(R.texte, { al: a }), lien(R.lien) && B("bouton", { l: [{ t: "En savoir plus", u: lien(R.lien) }], al: a })].filter(Boolean) }]; return B("colonnes", { e: 20, va: "middle", c: R.cote === "droite" ? c.reverse() : c, inv: R.cote === "droite" ? 1 : undefined }); },
      galerie: (R, E, a) => { E = E.filter(x => x.image); if (!E.length) return null; const ra = Math.min(300, +R.coinsImages || 0) || undefined, n = Math.max(1, Math.min(5, +R.parLigne || 2)), lg = R.legendes !== false && E.some(x => x.legende), une = x => B("image", { im: uneImage(x.image, x.legende, x.lien), lg: lg && x.legende || undefined, ra, al: "center" }); return E.length === 1 || n === 1 ? E.map(une) : lg ? rangs(E, n, une, 10) : B("galerie", { n, l: E.map(x => uneImage(x.image, x.legende, x.lien)), ra }); },
      video: (R, E, a) => { const im = R.image ? uneImage(R.image, R.titre || "Voir la vidéo", R.lien) : null, la = im && im.src; if (la) im.t = { r: "16:9", play: 1 }; return [la && B("image", { im }), !la && gros(R.titre, "center"), !la && R.texte && B("texte", { h: txt(R.texte), al: "center" }), (R.bouton || lien(R.lien)) && B("bouton", { l: [{ t: R.bouton || "Voir la vidéo", u: lien(R.lien) }], al: "center" })]; },
      chiffres: (R, E) => rangs(E, R.parLigne || 4, x => B("numero", { v: String(x.valeur == null ? "" : x.valeur), k: String(x.libelle || ""), s: R.styleCase === "nu" ? "nu" : R.styleCase === "contour" ? "" : "plein", dd: 1, ac: R.styleCase === "clair" ? clair : undefined, al: "center", fs: 22, ls: R.styleCase === "contour" ? 0 : undefined, ra: 6 }), 8),
      express: (R, E) => rangs(E, R.parLigne || 4, x => B("numero", { v: [x.picto, x.valeur].filter(Boolean).join(" "), k: String(x.libelle || ""), s: "nu", al: "center", fs: 20 }), 8),
      liste: (R, E, a) => [gros(R.titre, a), B("liste", { m: R.puce || "•", l: E.map(x => ({ h: txt(x.texte) })) })],
      tableau: (R, E, a) => [gros(R.titre, a), B("infos", { s: R.zebre ? "zebre" : "lignes", cw: +R.largeurLibelle >= 15 && +R.largeurLibelle <= 70 ? +R.largeurLibelle : undefined, l: E.map(x => ({ k: x.libelle || "", v: x.valeur || "" })) })],
      chronologie: (R, E) => B("infos", { gv: 1, l: E.map(x => ({ k: x.date || "", v: x.texte || "" })) }),
      dates: desDates, "dates-pres": (R, E, a) => [gros(R.titre, a), desDates({ style: "liste" }, E)],
      citation: (R, E) => E.map(x => B("citation", { h: txt(x.texte), qui: x.source || "", s: R.style === "guillemets" ? "guillemets" : R.style === "cartes" ? "bulle" : "trait" })),
      personnes: (R, E) => rangs(E, R.parLigne || 3, x => [x.image && B("image", { im: Object.assign(uneImage(x.image, x.nom), R.rondes === false ? {} : { t: { r: "1:1" } }), ra: R.rondes === false ? undefined : 300, w: 70, al: "center" }), B("texte", { h: `<strong>${txt(x.nom)}</strong>${R.roles === false || !x.role ? "" : `<br>${txt(x.role)}`}`, al: "center" })]),
      partenaires: (R, E, a) => { const l = E.filter(x => x.image); return [gros(R.titre, a || "center"), l.length ? B("galerie", { n: Math.max(1, Math.min(5, +R.parLigne || 4)), e: 20, l: l.map(x => uneImage(x.image, x.nom, x.lien)) }) : B("texte", { h: txt(E.map(x => x.nom).filter(Boolean).join(" · ")), al: "center" })]; },
      reseaux: (R, E, a, n) => { const l = [...n.querySelectorAll("a[href]")].map(x => x.getAttribute("href")).filter((u, i, L) => /^https?:\/\/[^/]/.test(u) && L.indexOf(u) === i).map(u => ({ r: reseau(u) || "site", u })); return l.length ? B("reseaux", { l, ta: Math.max(20, Math.min(56, +R.taille || 34)), s: R.noms ? "noms" : "rond", bg2: R.style === "noir" ? "#111111" : undefined, al: a || "center" }) : null; },
      boutons: (R, E, a) => { if (!E.length) return null; if (E.every(x => x.style === "lien")) return B("menu", { sep: "·", l: E.slice(0, 9).map(x => ({ t: x.texte || "", u: lien(x.lien) })), al: a }); const l = []; for (let i = 0; i < E.length; i += 4) l.push(B("bouton", { l: E.slice(i, i + 4).map(x => ({ t: x.texte || "", u: lien(x.lien), s: x.style === "contour" ? "contour" : x.style === "lien" ? "lien" : undefined })), al: a, large: R.largeur === "pleine" ? 1 : undefined })); return l; },
      documents: (R, E, a) => { const l = E.filter(x => x.nom); return l.length ? [gros(R.titre, a), B("liste", { m: "→", l: l.map(x => ({ h: lien(x.lien) ? `<a href="${esc_(lien(x.lien))}">${txt(x.nom)}</a>` : txt(x.nom) })) })] : null; },
      lieu: (R, E, a) => [gros(R.titre, a), R.image && B("image", { im: uneImage(R.image, R.nom, R.lien) }), (R.nom || R.adresse) && B("texte", { h: `<p>${[R.nom && `<strong>${txt(R.nom)}</strong>`, R.adresse && txt(R.adresse)].filter(Boolean).join("<br>")}</p>`, al: a }), lien(R.lien) && B("bouton", { l: [{ t: "Voir sur la carte", u: lien(R.lien), s: "contour" }], al: a })],
      separateur: (R, E, a) => R.style === "vide" ? B("espace", { h: 30 }) : R.style === "points" ? B("ligne", { s: "signes", sg: "• • •" }) : R.style === "etoiles" ? B("ligne", { s: "signes" }) : B("ligne", R.style === "ligne-courte" ? { w: 16, al: a || "center" } : {}),
      signature: (R, E, a, n) => { const i = R.logo !== false && n.querySelector("img"); return [(R.nom || R.fonction || R.telephone || R.texteLien) && B("texte", { h: [R.nom && `<strong>${txt(R.nom)}</strong>`, R.fonction && txt(R.fonction), R.telephone && txt(R.telephone), (R.texteLien || lien(R.lien)) && (lien(R.lien) ? `<a href="${esc_(lien(R.lien))}">${txt(R.texteLien || lien(R.lien).replace(/^https?:\/\/|\/$/g, ""))}</a>` : txt(R.texteLien))].filter(Boolean).join("<br>"), al: a }), i && B("image", { im: Object.assign(image(i, i.closest("a")), i.getAttribute("alt") ? {} : { alt: "Logo" }), w: large(R.tailleLogo) || large(px(i.getAttribute("width"))) || 30, al: a || "left" })]; },
      "signature-scan": (R, E, a) => { const c = { gauche: "left", droite: "right" }[R.cote] || a; return [R.formule && B("texte", { h: txt(R.formule), al: c }), R.image && B("image", { im: uneImage(R.image, R.nom ? "Signature de " + R.nom : "Signature"), w: large(R.largeur) || 30, al: c || "left" }), (R.nom || R.fonction) && B("texte", { h: [R.nom && `<strong>${txt(R.nom)}</strong>`, txt(R.fonction)].filter(Boolean).join("<br>"), al: c })]; },
      agenda: (R, E, a) => { const d = iso(R.jour); return [d ? B("date", { iso: d + (/^\d\d:\d\d$/.test(R.heure || "") ? "T" + R.heure : ""), tt: R.titre || "", ou: R.lieu || "" }) : gros(R.titre, a), !d && B("infos", { l: [["Date", R.jour], ["Heure", R.heure], ["Lieu", R.lieu]].filter(x => x[1]).map(([k, v]) => ({ k, v })) }), phrase(R.texte, { al: a })]; },
      billet: R => B("billet", { tt: R.spectacle || "", qd: [R.date, R.heure].filter(Boolean).join(" · "), ou: R.lieu || "", l: R.talon ? [{ k: "Talon", v: R.talon }] : [], no: R.mention || "" }),
      carnet: (R, E, a) => [gros(R.titre, a), ...E.flatMap(x => [x.date && B("texte", { h: `<strong>${txt(x.date)}</strong>`, al: a, pb: 2 }), x.image && B("image", { im: uneImage(x.image, x.date) }), phrase(x.texte, { al: a })])],
      intention: (R, E, a) => [gros(R.titre, a), phrase(R.texte, { al: a }), R.exergue && B("citation", { h: txt(R.exergue), qui: "", s: "trait" })],
      "trois-mots": (R, E, a) => [gros(R.titre, a || "center"), B("titre", { h: E.map(x => txt(x.mot)).filter(Boolean).join(" · "), n: 2, al: a || "center" })],
    };
    const accent = hexa(o.accent || ""), clair = M.melange(o.fond || "#ffffff", accent || "#7d3c5e", 0.14), decoupe = (n, st, al) => { const Z = lieu(st, al); tableau(n, Z, st, al); Z.pose(); return Z.L; }, Z = lieu({}, ""); dans(D.body.childNodes, Z, {}, ""); Z.pose(); return accorde(Z.L, o.fond || "#ffffff");
  }

  /* un modèle de Boîte mail : son objet, son allure (celle du même nom, ou la plus proche), ses réglages, son corps, puis son pied de page */
  const POLICES = ["Arial,sans-serif", "Georgia,serif", "Verdana,sans-serif", "'Trebuchet MS',sans-serif", "Helvetica,Arial,sans-serif", "'Times New Roman',serif", "'Courier New',monospace", "Tahoma,sans-serif"];
  function modele(m, pieds, o) {
    const [id, accent, regl] = String(m.theme || "").split("|"), al = MM.REPRISES.find(x => x.id === "bm-" + id) || MM.ALLURES.find(x => x.id === "sobre"), a = { pr: al.id }, c = hexa(accent || ""), G = Object.fromEntries(String(regl || "").split(";").map(x => x.split(":")).filter(x => x.length === 2)); if (c && c !== al.a.accent) a.accent = c;
    [["fond", "fond"], ["carte", "carte"], ["texte", "txt"]].forEach(([k, v]) => { const h = hexa(G[k] || ""); if (h && h !== al.a[v]) a[v] = h; }); if (POLICES[G.police]) a.pol = POLICES[G.police]; if (/^\d+$/.test(G.rayon || "")) a.ra = +G.rayon; if (/^\d+$/.test(G.marge || "")) Object.assign(a, MM.autour(+G.marge));
    const A = M.allureDe(Object.assign({}, al.a, a), {}), O = Object.assign({ accent: A.accent, fond: A.dessous }, o), p = m.pied && (pieds || []).find(x => x.nom === m.pied), b = enBlocs(m.corps, O);
    return { nom: m.nom, pour: "libre", objet: m.objet || "", avant: "", a, b: p ? b.concat(enBlocs(p.html, O)) : b, bm: m.id || m.nom };
  }

  /* ---------- choisir quoi reprendre ---------- */
  const cids = h => [...String(h || "").matchAll(/\bcid:([\w.-]+)/g)].map(x => x[1]), DOSSIER = "Boîte mail";
  async function ouvre(W, id, o) {
    const P = MailsPorte, c = P.compte(id), brut = (f, a) => P.brut(id, f, a); if (!c) return null; o.dit("Boîte mail est interrogée…", { ms: 30000 }); let F, I = {};
    try { F = await MailsAncien.fonds(c, brut); const l = [...new Set([].concat(F.modeles.map(m => m.corps), F.phrases.map(p => p.html), F.blocs.map(b => b.html), F.pieds.map(p => p.html)).flatMap(cids))]; if (l.length) I = await MailsAncien.images(brut, l); } catch (e) { o.dit(e.message || "Boîte mail n'a pas répondu."); return null; }
    if (!(F.modeles.length + F.phrases.length + F.blocs.length + F.pieds.length)) { o.dit("Il n'y a rien à reprendre : cette boîte n'a ni modèle, ni phrase, ni pied de page."); return null; }
    const medias = {}, TYPES = { png: "png", jpeg: "jpg", jpg: "jpg", gif: "gif", webp: "webp" }, connues = new Map(), image = src => {      // une image gardée par Boîte mail devient une photo du site ; une image écrite dans le texte aussi
      if (connues.has(src)) return connues.get(src); const n = /^cid:([\w.-]+)/i.exec(src), d = n ? I[n[1]] : src, t = /^data:image\/(\w+)[^,]*;base64,/i.exec(d || ""), e = t && TYPES[t[1].toLowerCase()]; let r = ""; if (e) { let h = 5381; if (!n) for (let i = 0; i < d.length; i += 7) h = (h * 33 ^ d.charCodeAt(i)) >>> 0; const f = `bm-${n ? n[1].replace(/[^\w-]/g, "-").slice(0, 40) : h.toString(36)}.${e}`; medias["photos/" + f] = d; if (!imports[f]) imports[f] = d; r = "../photos/" + f; } connues.set(src, r); return r;
    };
    const L = F.modeles.map(m => ({ sorte: "modeles", nom: m.nom, m: modele(m, F.pieds, { image }) })).concat(F.blocs.map(b => ({ sorte: "blocs", nom: b.nom || "Bloc", m: { nom: b.nom, pour: "libre", objet: "", avant: "", a: { pr: "sobre" }, b: enBlocs(b.html, { image }), bm: "bloc:" + (b.id || b.nom) } })), F.pieds.map(p => ({ sorte: "pieds", nom: p.nom, m: { nom: p.nom, pour: "libre", objet: "", avant: "", a: { pr: "sobre" }, b: enBlocs(p.html, { image }), bm: "pied:" + p.nom } }))).filter(x => x.m.b.length);
    const la = new Set(MM.miens().map(m => m.bm).concat(MM.blocs().map(b => b.bm)).filter(Boolean)), Ph = F.phrases.map(p => ({ id: "bm-" + String(p.id || p.nom).replace(/[^\w-]/g, "-"), nom: p.nom || M.enTexte(p.html, {}).slice(0, 40), rac: String(p.raccourci || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 16), h: MailsLecture.propre(p.html.replace(/<img\b[^>]*>/gi, t => { const x = /\bsrc\s*=\s*["']?cid:([\w.-]+)/i.exec(t), d = x && I[x[1]]; return !x ? t : d && d.length < 8e5 ? t.replace(/cid:[\w.-]+/, d) : ""; })) })), dejaP = new Set(MM.phrases().map(p => p.id)); o.tais && o.tais();
    const SORTES = [["modeles", "Modèles", "Ils arrivent dans « Mes modèles », dossier « Boîte mail »."], ["blocs", "Blocs gardés", "Ils arrivent dans « Mes morceaux », à gauche du créateur."], ["pieds", "Pieds de page", "Eux aussi, dans « Mes morceaux » : pour finir un modèle d'un clic. La signature de tes mails vient déjà de Boîte mail."]], coche = (k, non, t) => `<input type="checkbox" data-k="${k}"${non ? "" : " checked"} aria-label="${esc_(t)}">`;
    const sans = Object.keys(medias).length && !MM.peutImages(), r = await EC.question(W, { cls: "large ml-rep-bm", titre: `Reprendre de Boîte mail`, ok: "Reprendre", html: `<p>Ce que garde ${esc_(c.email)}. Rien ne change dans Boîte mail : ce sont des copies.${sans ? " Leurs images ne viendront pas : pour les garder, l'Atelier doit d'abord être relié au site (Réglages)." : ""}</p><div class="ml-rbm">${SORTES.map(([s, t, d]) => { const l = L.map((x, i) => [x, i]).filter(y => y[0].sorte === s); return l.length ? `<h6>${t}<button type="button" data-tous="${s}">Tous</button></h6><p class="petit">${d}</p><div class="ml-rbg">${l.map(([x, i]) => { const d_ = la.has(x.m.bm); return `<label><i data-v="${i}"></i><span>${coche(i, d_ || s === "pieds", x.nom)}<b>${esc_(x.nom)}</b></span>${d_ ? "<small>Déjà repris</small>" : ""}</label>`; }).join("")}</div>` : ""; }).join("")}${Ph.length ? `<h6>Phrases<button type="button" data-tous="phrases">Toutes</button></h6><p class="petit">Elles arrivent dans « Phrases », quand on écrit un mail, avec leur raccourci.</p><div class="ml-rbp">${Ph.map((p, i) => `<label>${coche("p" + i, dejaP.has(p.id), p.nom)}<span><b>${esc_(p.nom)}</b>${p.rac ? `<code>;${esc_(p.rac)}</code>` : ""}<small>${esc_(M.enTexte(p.h, {}).replace(/\s+/g, " ").slice(0, 110))}</small></span></label>`).join("")}</div>` : ""}</div>`,
      lis: G => [...G.querySelectorAll("[data-k]:checked")].map(x => x.dataset.k), prete: G => {
        const ok = G.querySelector("button[type=submit]"), compte = () => { const n = G.querySelectorAll("[data-k]:checked").length; ok.disabled = !n; ok.textContent = n ? `Reprendre (${n})` : "Reprendre"; }; G.querySelectorAll("[data-v]").forEach(e => EC.vignette(e, L[+e.dataset.v].m, { larg: 640 })); G.addEventListener("change", compte); compte();
        G.addEventListener("click", ev => { const t = ev.target.closest("[data-tous]"); if (!t) return; const s = t.dataset.tous, l = [...G.querySelectorAll("[data-k]")].filter(x => s === "phrases" ? /^p/.test(x.dataset.k) : !/^p/.test(x.dataset.k) && L[+x.dataset.k].sorte === s), v = l.some(x => !x.checked); l.forEach(x => { x.checked = v; }); compte(); });
      } });
    if (!r || !r.length) return null; const pris = r.filter(k => !/^p/.test(k)).map(k => L[+k]), ph = r.filter(k => /^p/.test(k)).map(k => Ph[+k.slice(1)]);
    const x = await MM.reprend({ modeles: pris.filter(y => y.sorte === "modeles").map(y => y.m), blocs: pris.filter(y => y.sorte !== "modeles").map(y => ({ nom: y.nom, b: y.m.b, bm: y.m.bm })), phrases: ph, medias }, DOSSIER); if (x && o.fini) o.fini(x); return x;
  }
  return { enBlocs, modele, ouvre, iso, DOSSIER };
})();
