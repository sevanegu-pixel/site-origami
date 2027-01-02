/* Origami Atelier : montrer un mail reçu, sans lui faire confiance. Un mail peut contenir n'importe quoi : il s'affiche dans un cadre fermé (aucun script,
   aucun formulaire, rien qui se charge d'ailleurs sauf les images, et seulement si on veut), et rien de lui n'entre tel quel dans la page de l'appli.
     page(html, { images })        le document du cadre ; rend { doc, loin (images venues d'internet), cite (il y a une conversation citée) }
     montre(zone, mail, { images, lien(adresse), ecrire(adresse) })   pose le cadre, à sa bonne hauteur ; rend { f, cite(oui), images() }
     propre(html)                  du html réduit à sa mise en forme simple, pour écrire (réponse, collage, signature)
     deTexte(t)                    un mail en texte, en html : liens, citations
   Et les mots des dates et des gens : quand, longue, initiales, teinte, gens. */
"use strict";
const MailsLecture = (() => {
  const EC = MailsEcran;

  /* ---------- le texte ---------- */
  const lie = t => t.replace(/\b(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])|([\w.+-]+@[\w-]+\.[\w.-]*\w)/g, (x, u, m) => u ? `<a href="${u}">${u}</a>` : `<a href="mailto:${m}">${m}</a>`);
  function deTexte(t) {               // les lignes « > » deviennent des citations ; le reste garde ses retours à la ligne
    const L = String(t || "").replace(/\r\n?/g, "\n").split("\n"), r = []; let n = 0, l = [];
    const pose = () => { if (l.length) r.push(`<div class="ml-txt">${lie(esc(l.join("\n")))}</div>`); l = []; };
    for (const x of L) { const m = /^((?:>\s?)*)(.*)$/.exec(x), k = (m[1].match(/>/g) || []).length; if (k !== n) { pose(); for (; n < k; n++) r.push("<blockquote>"); for (; n > k; n--) r.push("</blockquote>"); } l.push(m[2]); }
    pose(); for (; n > 0; n--) r.push("</blockquote>"); return r.join("");
  }

  /* ---------- le document d'un cadre ---------- */
  const MAUVAIS = "script,iframe,frame,frameset,object,embed,applet,base,meta,link,noscript,template,portal,audio,video,source,track,dialog,title", DANGER = /^\s*(javascript|vbscript|data:(?!image\/(png|jpe?g|gif|webp|avif|bmp|svg\+xml)[;,]))/i;
  const CITE = ".gmail_quote,.gmail_quote_container,blockquote[type=cite],.yahoo_quoted,[id^=divRplyFwdMsg],#appendonsend,.OutlookMessageHeader,.moz-cite-prefix,.protonmail_quote,.zmail_extra,.ms-outlook-mobile-reference-message,.tutanota_quote";
  const ENTETE = /^\s*(le\s.{6,120}\sa\s[ée]crit\s*:|on\s.{6,120}\swrote:|am\s.{6,120}\sschrieb.*:|il\s.{6,120}\sha scritto:|-{2,}\s*(message (d'origine|transf[ée]r[ée])|original message|forwarded message|urspr[üu]ngliche nachricht)\s*-{2,})/i;
  function nettoie(n) {
    n.querySelectorAll(MAUVAIS).forEach(e => e.remove()); n.querySelectorAll("form").forEach(f => { f.removeAttribute("action"); }); n.querySelectorAll("input,button,select,textarea").forEach(e => { e.setAttribute("disabled", ""); e.removeAttribute("autofocus"); e.removeAttribute("formaction"); });
    for (const e of n.querySelectorAll("*")) for (const a of [...e.attributes]) if (/^on/i.test(a.name) || a.name === "srcdoc" || a.name === "ping" || a.name === "contenteditable" || a.name === "srcset" || (/^(href|src|action|background|xlink:href|poster|data)$/i.test(a.name) && DANGER.test(a.value.replace(/[\u0000-\u0020]+/g, "")))) e.removeAttribute(a.name);
    n.querySelectorAll("img[src]").forEach(i => { if (!/^\s*((https?:)?\/\/|data:image\/)/i.test(i.getAttribute("src"))) i.removeAttribute("src"); });      // une adresse sans site viserait l'appli elle-même
    n.querySelectorAll("img").forEach(i => { const p = k => { const v = i.getAttribute(k) || (new RegExp("(?:^|;)\\s*" + k + "\\s*:\\s*([\\d.]+)px", "i").exec(i.getAttribute("style") || "") || [])[1]; return v == null ? null : parseFloat(v); }, l = p("width"), h = p("height"); if (/^https?:/i.test(i.getAttribute("src") || "") && ((l !== null && l <= 2) || (h !== null && h <= 2))) i.remove(); });      // les images d'un point servent à savoir qui a ouvert le mail
    return n;
  }
  function marqueCite(n) {            // ce qui vient des mails d'avant se replie ; faux s'il n'y a que ça
    const B = n.body, l = [...B.querySelectorAll(CITE)].filter(e => !e.parentElement.closest(CITE)); l.forEach(e => { e.dataset.mlCite = 1; if (e.matches("[id^=divRplyFwdMsg],#appendonsend,.OutlookMessageHeader,.ms-outlook-mobile-reference-message,.moz-cite-prefix")) for (let s = e.nextElementSibling; s; s = s.nextElementSibling) s.dataset.mlCite = 1; });
    if (!l.length) { const w = n.createTreeWalker(B, 4); let t; while ((t = w.nextNode())) { const bloc = t.parentElement.closest("p,div,td,span") || t.parentElement; if (t.nodeValue.trim().length < 4 || bloc.textContent.length > 400 || !ENTETE.test(bloc.textContent)) continue; let e = bloc; while (e.parentElement && e.parentElement !== B && !e.nextElementSibling) e = e.parentElement; if (e === B) break; for (let s = e; s; s = s.nextElementSibling) s.dataset.mlCite = 1; l.push(e); break; } }
    if (!l.length) return false; const c = B.cloneNode(true); c.querySelectorAll("[data-ml-cite],style").forEach(e => e.remove()); if (c.textContent.replace(/[\s\u00a0\u200b]/g, "") || c.querySelector("img")) return true;
    n.querySelectorAll("[data-ml-cite]").forEach(e => { delete e.dataset.mlCite; }); return false;
  }
  const ALLURE = `html{overflow-x:auto;overflow-y:hidden;background:#fff;color-scheme:light}body{margin:0;padding:14px 18px 16px;font:14px/1.55 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#1d1b25;background:#fff;overflow-wrap:break-word;height:auto!important;min-height:0!important}img{max-width:100%}blockquote{margin:6px 0;padding-left:11px;border-left:2px solid #cfc8ea;color:#5b5670}pre{white-space:pre-wrap}.ml-txt{white-space:pre-wrap}a{color:#5436d6}[data-ml-cite]{display:none!important}.cite [data-ml-cite]{display:revert!important}img[data-loin]{outline:1px dashed #c9c4de;min-width:24px;min-height:18px}`;
  function page(html, o) {
    o = o || {}; const n = nettoie(new DOMParser().parseFromString(String(html || ""), "text/html")), loins = [...n.querySelectorAll("img")].filter(i => /^(https?:)?\/\//i.test(i.getAttribute("src") || "")), fonds = /url\(\s*["']?(https?:)?\/\//i.test(n.documentElement.outerHTML.replace(/<img\b[^>]*>/gi, ""));
    if (o.images === false) loins.forEach(i => { i.dataset.loin = 1; i.removeAttribute("src"); }); n.querySelectorAll("a[href],area[href]").forEach(a => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
    const cite = marqueCite(n), styles = [...n.querySelectorAll("style")].map(s => `<style>${s.textContent.replace(/<\/?style/gi, "")}</style>`).join(""); n.querySelectorAll("style").forEach(s => s.remove()); const at = [...n.body.attributes].filter(a => /^(style|bgcolor|text|link|class|dir)$/i.test(a.name)).map(a => ` ${a.name}="${esc(a.value)}"`).join("");
    const csp = `default-src 'none'; style-src 'unsafe-inline'; img-src data:${o.images === false ? "" : " https: http:"}; form-action 'none'; base-uri 'none'`;
    return { doc: `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer"><style>${ALLURE}</style>${styles}</head><body${at}>${n.body.innerHTML}</body></html>`, loin: loins.length + (fonds ? 1 : 0), cite };
  }

  /* Le moteur de Safari (l'appli Mac) n'appelle pas les écouteurs de l'appli dans un cadre où les scripts sont interdits : pour lui, c'est la règle
     « default-src 'none' », écrite en tête du document, qui les interdit. Essayé : balise script, onclick, onerror, javascript:, tout est refusé. */
  const SAFARI = /AppleWebKit/.test(navigator.userAgent) && !/Chrom|Edg|Android/.test(navigator.userAgent), ENCLOS = "allow-same-origin allow-popups allow-popups-to-escape-sandbox" + (SAFARI ? " allow-scripts" : "");
  function montre(Z, m, o) {
    o = o || {}; const d = Z.ownerDocument, Fn = d.defaultView || window, f = d.createElement("iframe"); let p = page(m.html || deTexte(m.texte), o), citee = false;
    f.className = "ml-corps"; f.title = "Le mail"; f.setAttribute("sandbox", ENCLOS); f.referrerPolicy = "no-referrer"; f.style.height = "60px";
    const mesure = () => {
      const D = f.contentDocument, B = D && D.body; if (!B || !f.clientWidth) return; B.style.zoom = ""; const l = D.documentElement.scrollWidth, k = l > f.clientWidth + 2 ? Math.max(0.45, f.clientWidth / l) : 1; if (k < 1) B.style.zoom = k;      // un mail trop large pour la fenêtre se réduit, comme dans un téléphone
      const h = Math.ceil(Math.max(B.getBoundingClientRect().height, B.scrollHeight * (k < 1 ? k : 1))); if (Math.abs(f.offsetHeight - h) > 1) f.style.height = Math.max(40, h) + "px";
    };
    f.addEventListener("load", () => {
      const D = f.contentDocument; if (!D || !D.body) return; D.documentElement.classList.toggle("cite", citee); mesure(); [...D.images].forEach(i => i.complete || i.addEventListener("load", mesure)); EC.surTaille(D.defaultView || Fn, mesure).observe(D.body);
      D.addEventListener("click", ev => { const a = ev.target.closest && ev.target.closest("a[href],area[href]"); if (!a) return; ev.preventDefault(); const u = a.getAttribute("href"); if (/^mailto:/i.test(u)) { if (o.ecrire) o.ecrire(u); } else if (/^(https?|tel):/i.test(u)) { const x = d.createElement("a"); x.href = u; x.target = "_blank"; x.rel = "noopener noreferrer"; Z.appendChild(x); x.click(); x.remove(); } });
      const vise = ev => { const a = ev.target.closest && ev.target.closest("a[href]"); if (o.lien) o.lien(a ? a.getAttribute("href") : ""); }; D.addEventListener("mouseover", vise); D.addEventListener("mouseleave", () => o.lien && o.lien(""));
      D.addEventListener("keydown", ev => { if (ev.key === "Escape" || ev.metaKey || ev.ctrlKey || ev.altKey) return; const e = new Fn.KeyboardEvent("keydown", { key: ev.key, shiftKey: ev.shiftKey, bubbles: true, cancelable: true }); Z.dispatchEvent(e); if (e.defaultPrevented) ev.preventDefault(); });      // les raccourcis de la boîte marchent aussi quand on vient de cliquer dans le mail
    });
    /* traduire sur place : chaque suite de mots d'un même paragraphe part en un morceau (coupée au gras, une phrase se traduit mal) ; les liens restent des liens */
    let avant = null; function morceaux() {
      const D = f.contentDocument, L = []; let l = []; if (!D || !D.body) return L; const ferme = () => { const t = l.map(n => n.data).join("").replace(/\s+/g, " "); if (/\p{L}{2}/u.test(t) && !/^\s*(https?:\/\/|www\.)?\S+[@.\/]\S+\s*$/.test(t)) L.push({ n: l, t: t.trim(), g: /^\s/.test(t) ? " " : "", d: /\s$/.test(t) ? " " : "" }); l = []; };
      const va = e => { for (const n of e.childNodes) { if (n.nodeType === 3) { l.push(n); continue; } if (n.nodeType !== 1 || /^(STYLE|SCRIPT|TITLE)$/.test(n.tagName)) continue; const coupe = /^(BR|IMG|HR|A)$/.test(n.tagName) || !/^inline/.test(D.defaultView.getComputedStyle(n).display); if (coupe) ferme(); if (n.tagName === "A" || n.getClientRects().length || n.tagName === "BR" || !coupe) va(n); if (coupe) ferme(); } }; va(D.body); ferme(); return L;
    }
    async function traduis(porte) {   // porte(textes) → les mêmes, traduits ; rend faux s'il n'y avait rien à traduire
      const L = morceaux(); if (!L.length) return false; const uniques = [...new Set(L.map(x => x.t))], dits = new Map(); for (let i = 0; i < uniques.length;) { const lot = []; let n = 0; while (i < uniques.length && lot.length < 50 && (!lot.length || n + uniques[i].length < 12000)) { n += uniques[i].length; lot.push(uniques[i++]); } const r = await porte(lot); lot.forEach((t, k) => dits.set(t, r[k])); }
      original(); avant = []; L.forEach(x => { x.n.forEach((n, i) => { avant.push([n, n.data]); n.data = i ? "" : x.g + (dits.get(x.t) || x.t) + x.d; }); }); mesure(); return true;
    }
    function original() { if (avant) avant.forEach(([n, t]) => { n.data = t; }); avant = null; mesure(); }
    f.srcdoc = p.doc; Z.appendChild(f); const oeil = EC.surTaille(Fn, mesure); oeil.observe(Z);
    return { f, traduis, original, traduit: () => !!avant, loin: p.loin, aCite: p.cite, cite(v) { citee = v; const D = f.contentDocument; if (D && D.documentElement) D.documentElement.classList.toggle("cite", v); mesure(); }, images() { o.images = true; p = page(m.html || deTexte(m.texte), o); f.srcdoc = p.doc; }, ferme: () => oeil.disconnect() };
  }

  /* ---------- pour écrire : seulement ce qui est connu, et sans danger ---------- */
  const BALISES = new Set("a b strong i em u s strike del ins p div span br ul ol li blockquote h1 h2 h3 h4 h5 h6 img table tbody thead tfoot tr td th caption colgroup col font center hr pre code sub sup small big wbr dl dt dd".split(" ")), JETTE = /^(script|style|title|head|meta|link|noscript|template|iframe|object|embed|svg|math|textarea|select|option|button|input|audio|video|canvas|xml)$/;
  const ATTRIBUTS = { a: ["href", "title"], img: ["src", "alt", "width", "height"], table: ["width", "cellpadding", "cellspacing", "border", "align", "bgcolor"], td: ["width", "height", "align", "valign", "bgcolor", "colspan", "rowspan"], th: ["width", "height", "align", "valign", "bgcolor", "colspan", "rowspan"], tr: ["align", "valign", "bgcolor"], font: ["color", "face", "size"], col: ["width"], ol: ["start", "type"] };
  const STYLES = /^(color|background-color|font(-family|-size|-weight|-style)?|text-(align|decoration|transform|indent)|line-height|letter-spacing|margin(-\w+)?|padding(-\w+)?|border(-\w+)*|width|max-width|height|vertical-align|white-space|list-style(-type)?|display)$/;
  function propre(html, o) {
    o = o || {}; const src = new DOMParser().parseFromString(String(html || ""), "text/html"), d = document.implementation.createHTMLDocument("");
    const va = (de, vers) => {
      for (const x of de.childNodes) {
        if (x.nodeType === 3) { vers.appendChild(d.createTextNode(x.nodeValue)); continue; } if (x.nodeType !== 1) continue; const t = x.localName; if (JETTE.test(t) || x.namespaceURI !== "http://www.w3.org/1999/xhtml") continue; if (!BALISES.has(t)) { va(x, vers); continue; }
        const e = d.createElement(t);
        for (const k of (ATTRIBUTS[t] || [])) { let v = x.getAttribute(k); if (v == null) continue; v = v.trim(); if (k === "href") { if (!/^(https?:|mailto:|tel:)/i.test(v)) continue; } else if (k === "src") { if (!/^(https?:|data:image\/(png|jpe?g|gif|webp);base64,|cid:)/i.test(v)) continue; } e.setAttribute(k, v); }
        if (!o.nu) { const s = []; for (const k of x.style) { const v = x.style.getPropertyValue(k); if (STYLES.test(k) && !/url\(|expression|javascript|position/i.test(v) && !(k === "display" && v !== "inline-block")) s.push(`${k}:${v}`); } if (s.length) e.setAttribute("style", s.join(";")); }
        if (t === "img" && !e.getAttribute("src")) continue; va(x, e); vers.appendChild(e);
      }
    };
    va(src.body, d.body); return d.body.innerHTML;
  }
  const enClair = html => { const d = new DOMParser().parseFromString(propre(html), "text/html"); d.querySelectorAll("br").forEach(b => b.replaceWith("\n")); d.querySelectorAll("li").forEach(l => l.prepend("– ")); d.querySelectorAll("a[href]").forEach(a => { const u = a.getAttribute("href"), t = a.textContent.trim(); if (/^http/i.test(u) && t && t.replace(/\/$/, "") !== u.replace(/\/$/, "")) a.append(` (${u})`); }); d.querySelectorAll("p,div,li,h1,h2,h3,h4,tr,blockquote").forEach(e => e.append("\n")); d.querySelectorAll("p").forEach(e => e.append("\n")); return d.body.textContent.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); };

  /* ---------- les dates et les gens ---------- */
  const JOUR = 864e5, minuit = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }, f_ = (o) => { const f = new Intl.DateTimeFormat("fr-CH", o); return t => f.format(new Date(t)); };
  const heure = f_({ hour: "2-digit", minute: "2-digit" }), jourMois = f_({ day: "numeric", month: "short" }), court = f_({ day: "2-digit", month: "2-digit", year: "2-digit" }), long_ = f_({ weekday: "long", day: "numeric", month: "long" }), longAn = f_({ weekday: "long", day: "numeric", month: "long", year: "numeric" }), jourSem = f_({ weekday: "short" }), mois = f_({ month: "long", year: "numeric" });
  function quand(t) { if (!t) return ""; const j = Math.round((minuit(Date.now()) - minuit(t)) / JOUR); return j === 0 ? heure(t) : j === 1 ? "hier" : j > 1 && j < 7 ? jourSem(t) : new Date(t).getFullYear() === new Date().getFullYear() || j < 200 ? jourMois(t) : court(t); }
  const longue = t => { const j = Math.round((minuit(t) - minuit(Date.now())) / JOUR); return (j === 0 ? "aujourd'hui" : j === -1 ? "hier" : j === 1 ? "demain" : new Date(t).getFullYear() === new Date().getFullYear() ? long_(t) : longAn(t)) + " à " + heure(t); };
  const jourCourt = f_({ weekday: "short", day: "numeric", month: "short" }), longueFixe = t => longAn(t) + " à " + heure(t);      // dans une réponse, la date ne dit ni « hier » ni « demain »
  const epoque = t => { const j = Math.round((minuit(Date.now()) - minuit(t)) / JOUR); return j <= 0 ? "Aujourd'hui" : j === 1 ? "Hier" : j < 7 ? "Cette semaine" : j < 14 ? "La semaine dernière" : (x => x[0].toUpperCase() + x.slice(1))(mois(t)); };
  const teinte = e => { let n = 0; for (const c of String(e || "")) n = (n * 31 + c.charCodeAt(0)) % 360; return `hsl(${n} 46% 42%)`; }, initiales = n => (String(n || "?").replace(/["'<>()@].*$/, "").trim().split(/[\s.-]+/).filter(Boolean).slice(0, 2).map(x => [...x][0]).join("") || "?").toUpperCase();
  const coupe = t => String(t || "").split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x => x.trim()).filter(Boolean), gens = t => coupe(t).map(x => { const m = /^\s*"?((?:[^"<\\]|\\.)*?)"?\s*<\s*([^<>\s]+@[^<>\s]+)\s*>/.exec(x), e = m ? m[2] : (/[^\s<>,;"']+@[^\s<>,;"']+/.exec(x) || [""])[0]; return e ? { email: e.toLowerCase(), nom: m ? m[1].replace(/\\(.)/g, "$1").trim() : "" } : null; }).filter(Boolean);
  const poids = n => n > 1e6 ? (n / 1e6).toFixed(n > 1e7 ? 0 : 1).replace(".", ",") + " Mo" : Math.max(1, Math.round(n / 1e3)) + " ko";
  return { page, montre, propre, deTexte, enClair, quand, longue, longueFixe, jourCourt, epoque, heure, teinte, initiales, gens, poids, nettoie };
})();
