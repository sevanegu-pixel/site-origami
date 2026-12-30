/* Origami Atelier : l'allure d'un morceau du site collé ailleurs.
   Le gabarit écrit des règles qui ne valent que dans une page ou dans une zone (« .home section », « .papier .btn »). Collé ailleurs, un morceau
   du site les perdrait, et avec elles la place de ses photos ou sa mise en page au téléphone : il les emporte donc.
     allureDe(e, o, r, section)   en copiant, la page d'origine ouverte : ce qu'il y aura peut-être à emporter
     cssAllure(l, n)              en collant : ce qui, parmi l, ne s'applique pas de soi-même à n, la copie qu'on vient de poser. C'est le CSS que la copie garde (P.cop, « c »)
     cssCopies(cop)               ce CSS, écrit pour les copies de la page (compile, moteur.js)
   Dans ce CSS, «r» est la copie ; «1», la copie et ce qu'elle contient, au poids d'une classe (celui de « .home ») ; «0», la même chose, sans poids. */
"use strict";
const PSEUDOS = /:not\(:(?:hover|focus[\w-]*|active)\)|::?(?:before|after|first-l\w+|placeholder|selection|marker|backdrop|file-selector-button|-(?:webkit|moz)-[\w-]+)(?:\([^)]*\))?|:(?:hover|focus[\w-]*|active|visited|link|any-link|target|checked|disabled|enabled|placeholder-shown|invalid|valid)(?![\w(-])/g;
function coupeCss(s, ou) {            // un texte de CSS coupé à chaque « ou », hors des parenthèses, des crochets et des guillemets
  const r = [""]; let p = 0, q = "", brut = false;
  for (const c of s) {
    if (brut) brut = false; else if (c === "\\") brut = true; else if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c;
    else if (c === "(" || c === "[") p++; else if (c === ")" || c === "]") p--; else if (!p && c === ou) { r.push(""); continue; }
    r[r.length - 1] += c;
  }
  return r.map(x => x.trim()).filter(Boolean);
}
const declarations = d => coupeCss(d, ";").map(x => { const i = x.indexOf(":"); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
const famille = n => n.startsWith("--") || /^(min-|max-)?(width|height)$/.test(n) ? n : /^(top|right|bottom|left)$/.test(n) ? "inset" : n === "line-height" ? "font" : /^(row|column)-gap$/.test(n) ? "gap" : /^(align|justify|place)-/.test(n) ? "place" : n.replace(/^-webkit-/, "").split("-")[0];      // les propriétés qui peuvent se contredire
const sansEtat = s => coupeCss(s, " ").map(t => t.replace(PSEUDOS, "") || "*").join(" ");      // un sélecteur sans « :hover », « ::before » : l'élément qu'il vise, quel que soit son état
const poidsSel = s => (s.replace(/:where\([^)]*\)/g, "").replace(/::[\w-]+/g, "").match(/#[\w-]+|\.[\w-]+|\[[^\]]*\]|:(?!(?:is|not|has|where)\()[\w-]+/g) || []).length;      // ce qu'il pèse, en classes
function porteSel(s, n) {             // le même, pour la copie seulement, et plus lourd de n classes
  const q = coupeCss(s, " "), f = q.pop(), i = f.search(/::|:(?:before|after|first-l\w+)\b/), p = n ? "«1»".repeat(n) : "«0»";
  return q.concat(i < 0 ? f + p : f.slice(0, i) + p + f.slice(i)).join(" ");
}
const vise = (ou, s) => { try { return [...ou.querySelectorAll(s)]; } catch (e) { return []; } };
const visee = (e, s) => { try { return e.matches(s); } catch (x) { return false; } };
const sansScripts = e => [e, ...e.querySelectorAll("*")].filter(x => x.tagName !== "SCRIPT");      // une copie laisse les scripts (habilleCopie) : les autres éléments ont donc le même rang dans l'original et dans elle
function trieAllure(l, loin) {        // l, dans l'ordre du gabarit : ce qu'il faut écrire pour la copie, si « loin » dit quelles règles lui manquent. Celles-là, et ce que les suivantes redisent sur les mêmes éléments, qui doit continuer à passer après
  const T = new Map(), r = [];
  for (const x of l) {
    const D = declarations(x.d), F = x.o && loin(x) ? D : D.filter(([n]) => x.h.some(k => T.has(k) && T.get(k).has(famille(n)))); if (!F.length) continue;
    x.h.forEach(k => { if (!T.has(k)) T.set(k, new Set()); F.forEach(([n]) => T.get(k).add(famille(n))); });
    r.push([x, F.map(f => f.join(":")).join(";")]);
  }
  return r;
}
const fondDerriere = e => { for (let x = e; x; x = x.parentElement) { const s = win.getComputedStyle(x), t = s.backgroundColor + s.backgroundImage; if (!/^(rgba\(0, 0, 0, 0\)|transparent)none$/.test(t)) return t; } return ""; };
const herite = (p, n) => /^background/.test(n) ? fondDerriere(p) : win.getComputedStyle(p).getPropertyValue(n).trim();      // ce que p donne à ce qu'il contient
function allureDe(e, o, r, section) { // e : le morceau dans la page ouverte ; o : lui, dans la page que le serveur envoie (nuDe) ; r : la liste qui viendrait avec lui (rien : lui seul). [{ m : ses @media, d : ce qu'elle dit, n : qui elle vise, h : lesquels de ses éléments, s : la règle écrite pour la copie, o : elle ne vaut que là-bas } ou { …, v : ce que donne ce qui l'entoure }]
  const d = o.ownerDocument, l = [], tour = []; if (!d.body || !d.body.contains(o)) return l;
  const seul = doc.implementation.createHTMLDocument(""), c = seul.importNode(o, true), R = r ? seul.importNode(r, false) : c; if (r) R.append(c);
  seul.body.appendChild(seul.createElement("main")).append(R);
  const rang = new Map((r ? [r] : []).concat(sansScripts(o)).map((x, i) => [x, i])), jumeau = new Map(sansScripts(R).map((x, i) => [x, i])), rangsDe = (l, m) => l.map(x => m.get(x)).filter(k => k !== undefined);
  const autour = [], P0 = r ? e.parentElement.parentElement : e.parentElement; for (let x = (r || o).parentElement; x && x !== d.documentElement; x = x.parentElement) autour.unshift(x);
  const passe = section ? /^(--|color$|font|line-height$|(letter|word)-spacing$|text-|white-space$|background)/ : /^(--|font|line-height$|(letter|word)-spacing$|text-|white-space$)/;      // une section garde aussi le fond et la couleur de sa page ; une carte prend ceux de l'endroit où elle arrive
  const noteTour = (g, m, n, texte) => { const q = declarations(texte).filter(([k]) => passe.test(k)); if (q.length) tour.push({ g, m, n, d: q.map(f => f.join(":")).join(";"), v: q.map(([k]) => [k, herite(P0, k)]) }); };
  const lit = (regles, m) => { for (const x of regles) {
    if (!x.selectorText) { if (x.cssRules && !/^@(-webkit-)?(keyframes|font|property|page|counter)/.test(x.cssText)) lit(x.cssRules, m.concat(x.cssText.slice(0, x.cssText.indexOf("{")).trim())); continue; }
    const texte = x.style.cssText; if (!texte) continue;
    for (const s of coupeCss(x.selectorText, ",")) {
      const n = sansEtat(s), g = n === s ? autour.findIndex(y => visee(y, s)) : -1, h = rangsDe(vise(d, n), rang); if (g >= 0) noteTour(g, m, s, texte);
      if (!h.length) continue;
      const ici = new Set(rangsDe(vise(seul, n), jumeau)), dehors = h.filter(k => !ici.has(k)); if (!dehors.length) { l.push({ m, n, h, d: texte, s: porteSel(s, 0) }); continue; }
      const q = coupeCss(s, " ");     // « .home > section .stage » : ce qu'il en reste une fois la page d'origine enlevée, « section .stage »
      for (let k = 1; k < q.length; k++) {
        if (/^[>+~]$/.test(q[k])) continue;
        const b = q.slice(k).join(" "), v = new Set(rangsDe(vise(seul, sansEtat(b)), jumeau)); if (dehors.every(j => v.has(j))) { l.push({ m, n, h, d: texte, s: porteSel(b, poidsSel(q.slice(0, k).join(" "))), o: 1 }); break; }
      }
    }
  } };
  [...doc.styleSheets].forEach(f => { if (!/^mep/.test((f.ownerNode || {}).id || "")) try { lit(f.cssRules, []); } catch (er) {} });      // une feuille venue d'ailleurs (les polices) ne se laisse pas lire
  autour.forEach((y, g) => noteTour(g, [], "", y.getAttribute("style") || ""));
  return tour.sort((a, b) => a.g - b.g).concat(trieAllure(l, () => true).map(([x]) => x));
}
function cssAllure(l, n) {
  const N = sansScripts(n), p = n.parentElement, tour = []; for (let x = p; x; x = x.parentElement) tour.push(x);
  const r = l.filter(x => x.v && ((x.n && !tour.some(y => visee(y, x.n))) || x.v.some(([k, v]) => herite(p, k) !== v))).map(x => [{ m: x.m, s: ":where(«r»)" }, x.d]).concat(trieAllure(l.filter(x => !x.v), x => !x.h.some(k => N[k] && visee(N[k], x.n))));
  return r.map(([x, d]) => x.m.reduceRight((t, m) => `${m}{${t}}`, `${x.s}{${d}}`)).join("");
}
const cssCopies = cop => (cop || []).filter(x => x.c).map(x => { const r = cleCopie(x), t = `${r},${r} *`; return x.c.replace(/«r»/g, r).replace(/«1»/g, `:is(${t})`).replace(/«0»/g, `:where(${t})`); }).join("");
