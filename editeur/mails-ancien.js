/* Origami Atelier : une boîte déjà installée par l'appli « Boîte mail ». Elle a son propre programme dans le compte Google de la personne : rien n'est à
   réinstaller, on lui parle dans sa langue à lui. Ce fichier traduit, dans les deux sens, ce que mails-porte.js demande à un script (mails-script.js).
     decode(texte)                     le code donné par Boîte mail (« Comptes », « relier un autre appareil ») → { url, cle, email, sorte: "bm" }, ou null
     fait(c, f, args, brut)            la demande « f » pour le compte c ; brut(nom, args) pose une question au programme de Boîte mail
     souci(texte)                      ce que dit une erreur → { code, dit }
     pieds(c, brut), fonds(c, brut)    ses pieds de page ; ses modèles, ses phrases et ses blocs (mails-reprise.js)
   Ce qui diffère, et que l'écran dit : chaque mail envoyé par là porte l'image invisible par laquelle Boîte mail compte les ouvertures ; un libellé n'a pas de
   numéro, son nom le remplace ; une heure n'est connue qu'à la minute. Rien ne touche à l'écran : ce fichier s'essaie dans outils/essai-ancien.js. */
"use strict";
const MailsAncien = (() => {
  const MX = typeof MailsMime !== "undefined" ? MailsMime : require("./mails-mime.js").MailsMime, MIN = 60000, LOURD = 15e6, TOTAL = 20e6, JUSTE = 52;      // JUSTE : la première version dont l'heure des envois programmés est sûre
  const rate = (code, dit) => { throw Object.assign(new Error(dit || code), { code, dit: dit || "" }); }, attends = ms => new Promise(r => setTimeout(r, ms)), texte = v => v == null ? "" : String(v);

  /* ---------- le code qui relie ---------- */
  function decode(t) {
    const m = /boitemail:\/\/relier\/?\?(?:[^\s]*&)?c=([A-Za-z0-9_\-+/=%]+)/.exec(texte(t)); if (!m) return null;
    try { const o = JSON.parse(enTexte(octets(decodeURIComponent(m[1])))); return /^https:\/\/script\.google\.com\//.test(o.u) && o.j ? { url: String(o.u), cle: String(o.j), email: texte(o.e).toLowerCase(), sorte: "bm" } : null; } catch (e) { return null; }
  }
  const octets = b64 => { const s = atob(b64.replace(/-/g, "+").replace(/_/g, "/").replace(/[\s=]+/g, "")), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  function enTexte(u, sorte) { try { return new TextDecoder(sorte || "utf-8").decode(u); } catch (e) { return new TextDecoder().decode(u); } }
  function souci(t) {                 // le programme de Boîte mail dit ses erreurs en français, sans numéro
    t = texte(t && t.message || t); if (/ACCES_REFUSE/.test(t)) return { code: "delie", dit: "" }; if (/quota|trop de (fois|demandes)|too many|limite (de|d'envoi|quotidienne|journali)|rate limit/i.test(t)) return { code: "trop", dit: t };
    if (/introuvable|n'existe (plus|pas)|not found|a été supprimé/i.test(t)) return { code: "absent", dit: t }; if (/fonction (inconnue|refus)|non autoris|pas autoris|hors liste/i.test(t)) return { code: "inconnue", dit: t }; return { code: "gmail", dit: t.slice(0, 400) };
  }

  /* ---------- un mail fabriqué par mails-mime.js, relu : { de, a, cc, cci, objet, repond, html, images, pieces } ---------- */
  const mots = s => texte(s).replace(/=\?([\w-]+)(?:\*\w+)?\?([BQ])\?([^?]*)\?=(\s+(?==\?))?/gi, (t, c, e, x) => { const u = e.toUpperCase() === "B" ? octets(x) : Uint8Array.from(x.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (y, h) => String.fromCharCode(parseInt(h, 16))), y => y.charCodeAt(0)); return "\u0001" + [...u].map(b => b.toString(16).padStart(2, "0")).join("") + "\u0002"; }).replace(/\u0002\u0001/g, "").replace(/\u0001([0-9a-f]*)\u0002/g, (t, h) => enTexte(Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16))));      // une lettre peut être coupée entre deux morceaux : on les recolle avant de lire
  function lisMime(raw) {
    const u = typeof raw === "string" ? octets(raw) : raw, latin = (() => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return s; })(), r = { html: "", texte: "", images: [], pieces: [] };
    const coupe = s => { const i = s.search(/\r?\n\r?\n/), t = {}; (i < 0 ? s : s.slice(0, i)).replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/).forEach(l => { const k = l.indexOf(":"); if (k > 0) t[l.slice(0, k).trim().toLowerCase()] = l.slice(k + 1).trim(); }); return [t, i < 0 ? "" : s.slice(i).replace(/^\r?\n\r?\n/, "")]; };
    (function va(s, tete) {
      const [t, corps] = coupe(s), ct = t["content-type"] || "text/plain", type = ct.split(";")[0].trim().toLowerCase(), lim = (/boundary="?([^";]+)"?/i.exec(ct) || [])[1]; if (tete) Object.assign(r, { de: mots(t.from), a: mots(t.to), cc: mots(t.cc), cci: mots(t.bcc), objet: mots(t.subject), repond: t["in-reply-to"] || "" });
      if (/^multipart\//.test(type) && lim) return corps.split("--" + lim).slice(1).filter(x => !x.startsWith("--")).forEach(x => va(x.replace(/^\r?\n/, "").replace(/\r?\n$/, "")));
      const code = texte(t["content-transfer-encoding"]).toLowerCase(), net = corps.replace(/\s+/g, ""), lis = () => code === "base64" ? octets(net) : Uint8Array.from(code === "quoted-printable" ? corps.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/gi, (x, h) => String.fromCharCode(parseInt(h, 16))) : corps, x => x.charCodeAt(0));
      const dispo = t["content-disposition"] || "", long = /filename\*=UTF-8''([^;]+)/i.exec(dispo), nom = long ? decodeURIComponent(long[1]) : mots((/(?:file)?name="?([^";]+)"?/i.exec(dispo + ";" + ct) || [])[1]), cid = texte(t["content-id"]).replace(/^\s*<|>\s*$/g, "");
      if (/^text\/html/.test(type) && !/^attachment/i.test(dispo)) r.html = enTexte(lis()); else if (/^text\/plain/.test(type) && !/^attachment/i.test(dispo) && !nom) r.texte = enTexte(lis()); else { const b = code === "base64" ? net : MX.base64(lis()), p = { nom: nom || "fichier", type, base64: b, taille: Math.floor(b.length * 3 / 4) - (/==$/.test(b) ? 2 : /=$/.test(b) ? 1 : 0) }; if (cid && !/^attachment/i.test(dispo)) r.images.push(Object.assign(p, { cid })); else r.pieces.push(p); }
    })(latin, true); return r;
  }

  /* ---------- lire ses réponses ---------- */
  const esc_ = s => texte(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), clair = t => texte(t).replace(/&nbsp;|&#160;/g, " ").replace(/&#39;|&rsquo;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d{2,7});/g, (x, n) => +n < 1114112 ? String.fromCodePoint(+n) : "").replace(/&amp;/g, "&"), nu = h => clair(texte(h).replace(/<!--[\s\S]*?-->/g, "").replace(/<(style|script|title)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]+>/g, " ")), serre = t => texte(t).replace(/[\u200b-\u200f\u034f\ufeff\u00ad]+/g, "").replace(/\s+/g, " ").trim();
  const ZONE = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }), ecart = t => { const p = {}; ZONE.formatToParts(new Date(t)).forEach(x => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; };
  function heure(v) {                 // « 2027-01-02T14:05 », à l'heure de Zurich, sans le dire ; ou des millisecondes ; ou une date complète
    if (typeof v === "number" || /^\d{11,}$/.test(v)) return +v; const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?$/.exec(texte(v).trim()); if (!m) return Date.parse(v) || 0;
    const u = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)), t = u - ecart(u); return u - ecart(t);
  }
  const ADR = /[^\s<>,;"'()]+@[^\s<>,;"'()]+\.[^\s<>,;"'().]{2,}/, adresse = de => { const m = /<\s*([^<>\s]+@[^<>\s]+)\s*>/.exec(texte(de)); return (m ? m[1] : (ADR.exec(texte(de)) || [""])[0]).toLowerCase(); }, nom = de => { const m = /^\s*"?((?:[^"<\\]|\\.)*?)"?\s*</.exec(texte(de)), n = m ? m[1].replace(/\\(.)/g, "$1").trim() : ""; return n || adresse(de) || texte(de).trim(); };
  const toutes = t => (texte(t).match(new RegExp(ADR.source, "g")) || []).map(x => x.toLowerCase()), miennes = c => [c.email].concat((c.envoi || []).map(x => x.email)).filter(Boolean).map(x => x.toLowerCase());
  const SITE = /(^F| · f)ormulaire du site$/, AUTO = /^\s*(r[ée]ponse automatique|auto(matic)?[ -]?reply|out of (the )?office|absence\b|abwesenheit)/i, REFUS = /^(mailer-daemon|postmaster)@/, bout = o => { const x = / : ([^:@\d]{2,80})$/.exec(texte(o)); return x && x[1].trim().split(/\s+/).length < 6 ? x[1].trim() : ""; };

  /* ce qu'on retient de chaque boîte, tant que l'appli est ouverte : sous son adresse de programme */
  const M = new Map(), ici = c => { if (!M.has(c.url)) M.set(c.url, { h: new Map(), sites: new Map(), recus: new Set(), fils: new Map(), depots: new Map(), retires: new Map(), messages: new Map(), programmes: 0, progsLe: 0, tableau: null }); return M.get(c.url); };
  const NOTES = "mep-boites-bm", notes = () => { try { return Object.assign({ lots: {}, doutes: {}, images: {} }, JSON.parse(localStorage.getItem(NOTES) || "{}")); } catch (e) { return { lots: {}, doutes: {}, images: {} }; } };      // ce qui doit survivre à l'appli : le lot d'un envoi programmé, les mails dont on n'a pas su s'ils étaient partis, et les images déjà confiées à Boîte mail
  function note(fn) { const n = notes(); fn(n); ["lots", "doutes", "images"].forEach(k => { const e = Object.entries(n[k]); if (e.length > 400) n[k] = Object.fromEntries(e.slice(-300)); }); try { localStorage.setItem(NOTES, JSON.stringify(n)); } catch (e) {} }

  function resume(c, f, dans) {       // une ligne de sa liste → la nôtre
    const m = ici(c), de = texte(f.de), moi = /^Moi\b/.test(de), vers = moi ? de.replace(/^Moi\s*(→|->)?\s*/, "").trim() : "", a = texte(f.adresse).toLowerCase(), h = [f.date, f.nb, f.brouillon ? 1 : 0, texte(f.extrait).slice(0, 40)].join("|"); m.h.set(f.id, h);
    /* un message d'un formulaire du site part de la boîte vers elle-même : sa liste dit « Moi → moi ». Ouvert une fois, on sait de qui il vient ; d'ici là, le nom au bout de l'objet */
    const aMoi = moi && (!vers || [c.nom].concat((c.envoi || []).map(x => x.nom), miennes(c)).some(x => x && x.toLowerCase() === vers.toLowerCase()) || miennes(c).includes(adresse(vers))), su = m.sites.get(f.id), site = !!su || SITE.test(de) || (aMoi && !!bout(f.objet)), qui = su ? su.nom : bout(f.objet) || de.replace(/ · f.*$/, ""); if (dans.recu) m.recus.add(f.id);
    return { id: texte(f.id), h, objet: f.objet === "(sans objet)" ? "" : texte(f.objet), date: heure(f.date), nb: +f.nb || 1, qui: [site ? qui : moi ? "Moi" : de || a], vers: site ? "" : vers, autres: 0, email: su ? su.email : site ? "" : miennes(c).includes(a) ? adresse(vers) : a, extrait: serre(clair(f.extrait)), nonLu: f.nonLu ? 1 : 0, suivi: f.suivi ? 1 : 0,
      recu: dans.recu || (!dans.spam && !dans.corbeille && m.recus.has(f.id)) ? 1 : 0, spam: dans.spam ? 1 : 0, corbeille: dans.corbeille ? 1 : 0, brouillon: f.brouillon ? 1 : 0, fb: "", pieces: f.pieces && f.pieces.length !== 0 ? 1 : 0, auto: AUTO.test(f.objet) ? 1 : 0, site: site ? 1 : 0, lib: [].concat(f.libelles || []).map(String) };
  }
  /* une image posée dans le texte est aussi dans ses pièces jointes : elle ne se montre pas deux fois */
  const dedans = html => { const s = new Set(); html.replace(/data:image\/[\w.+-]+;base64,([^"')\s]+)/gi, (x, d) => { s.add(Math.floor(d.length * 3 / 4) - (/==$/.test(d) ? 2 : /=$/.test(d) ? 1 : 0)); return ""; }); return s; };
  const SORTES = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", txt: "text/plain", ics: "text/calendar", mp3: "audio/mpeg", mp4: "video/mp4", zip: "application/zip" };
  function mail(c, t, m, rang) {
    const html = texte(m.html), moiA = miennes(c), a = adresse(m.de), n = nom(m.de), site = SITE.test(n), vues = dedans(html), plat = serre(nu(html)), sien = site ? ((/« Répondre » écrit directement à ([^\s<>]+@[^\s<>]*[^\s<>.,;])/.exec(plat) || [])[1] || "").toLowerCase() : ""; ici(c).fils.set(m.id, t.id);
    const pieces = (m.pieces || []).map((p, i) => typeof p === "string" ? { nom: p, type: SORTES[p.split(".").pop().toLowerCase()] || "", taille: 0, id: "", part: i + ":" + p } : { nom: p.nom || "fichier", type: p.type || "", taille: +p.taille || 0, id: p.id || "", part: i + ":" + (p.nom || "") }).filter(p => !(/^image\//.test(p.type) && p.taille && vues.has(p.taille)));
    return { id: texte(m.id), de: texte(m.de), nom: site ? bout(m.objet || t.objet) || sien || n : n, email: site && sien ? sien : a, a: texte(m.a), cc: texte(m.cc), cci: texte(m.cci), repondre: site ? sien : texte(m.repondreA || m.repondre).toLowerCase(), objet: texte(m.objet || t.objet), date: heure(m.date), html: /</.test(html) ? html : "", texte: /</.test(html) ? "" : html, extrait: plat.slice(0, 180), pieces,
      moi: !site && moiA.includes(a) ? 1 : 0, site: site ? 1 : 0, nonLu: m.nonLu ? 1 : 0, brouillon: m.brouillon ? 1 : 0, bid: m.brouillon ? `m:${t.id}:${m.id}` : "", auto: !site && AUTO.test(m.objet || (rang ? "" : t.objet)) ? 1 : 0, mid: "bm:" + m.id, refs: "", stop: "", spam_: m.spam, corbeille_: m.corbeille };
  }
  function conversation(c, r) {       // une conversation ouverte ; son dernier brouillon arrive à part, tel qu'on l'a écrit
    const L = (r.messages || []).map((m, i) => mail(c, r, m, i)); if (!L.length) rate("absent"); ici(c).messages.set(r.id, L.map(m => m.id)); const s = L.filter(m => m.site).pop(); if (s && !L.some(m => !m.site && !m.moi && !m.brouillon)) ici(c).sites.set(r.id, { nom: s.nom, email: s.repondre }); const b = r.brouillon, moi = miennes(c), m_ = ici(c); if (b && b.id) { const m = L.filter(x => x.brouillon).pop(); if (m) { m.bid = b.id; if (b.html != null) Object.assign(m, { html: texte(b.html), texte: "" }); ["a", "cc", "cci", "objet"].forEach(k => { if (b[k]) m[k] = texte(b[k]); }); } }
    const autres = L.filter(m => !m.moi && !m.brouillon), der = autres[autres.length - 1], jete = L.every(m => m.corbeille_), pub = L.some(m => m.spam_); L.forEach(m => { delete m.spam_; delete m.corbeille_; });
    return { id: texte(r.id), h: m_.h.get(r.id) || "", objet: r.objet === "(sans objet)" ? "" : texte(r.objet || L[0].objet), mails: L, email: der ? der.repondre || der.email : toutes(L[L.length - 1].a).filter(a => !moi.includes(a))[0] || "", nonLu: L.some(m => m.nonLu) ? 1 : 0, suivi: r.suivi ? 1 : 0, recu: !jete && !pub && m_.recus.has(r.id) ? 1 : 0, spam: pub ? 1 : 0, corbeille: jete ? 1 : 0, lib: [].concat(r.libelles || []).map(String) };
  }
  async function parPaquets(l, n, f) { const r = []; for (let i = 0; i < l.length; i += n) r.push(...await Promise.all(l.slice(i, i + n).map(f))); return r; }

  /* ---------- écrire ---------- */
  const empreinte = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + "." + s.length; };
  /* Boîte mail pose elle-même son enveloppe : il lui faut le contenu de la page, pas la page, et l'ancien message cité à part. Ce qui ressemble à une de ses variables ({{…}}) reste du texte. */
  function contenu(html) {            // → [le texte, la citation]
    let h = texte(html); const styles = (h.match(/<style[\s\S]*?<\/style>/gi) || []).join(""), b = /<body([^>]*)>([\s\S]*?)<\/body>/i.exec(h); let habit = "", cite = ""; if (b) { const s = (/\sstyle="([^"]*)"/i.exec(b[1]) || [])[1], fond = (/\sbgcolor="([^"]*)"/i.exec(b[1]) || [])[1]; habit = [fond && "background-color:" + fond, s].filter(Boolean).join(";"); h = b[2]; }
    const n = (t, m) => t.split(m).length, R = /<br><div class="gmail_quote"/g; let m; while ((m = R.exec(h))) { const av = h.slice(0, m.index); if (n(av, "<div") === n(av, "</div>") && n(av, "<table") === n(av, "</table>")) { cite = h.slice(m.index + 4); h = av; break; } }
    if (habit) h = `<div style="${habit}">${h}</div>`; if (styles && !/<style/i.test(h)) h = styles + h; return [h, cite].map(x => x.replace(/\{\{/g, "&#123;&#123;").trim());
  }
  /* Une image du texte va d'abord dans ses images à lui, qui lui donnent un numéro ; la même n'y va qu'une fois. Celles de la citation partent avec elle. */
  const cleImage = (c, b64) => c.email + "|" + empreinte(b64);
  async function confieImage(c, brut, i) {
    const k = cleImage(c, i.base64), la = notes().images[k]; if (la) return la; if (i.taille > 4e6) rate("gmail", "Une image de ce mail pèse plus de 4 Mo : Boîte mail ne la prend pas. La réduire, ou la joindre."); const r = await brut("televerserImage", [i.nom, `data:${i.type};base64,${i.base64}`]), id = texte(r && r.id || r); if (!/^img/.test(id)) rate("gmail", "Boîte mail n'a pas pris une image de ce mail."); note(n => { n.images[k] = id; }); return id;
  }
  async function habille(c, brut, html, images) {
    let [h, cite] = contenu(html); for (const i of images) { const K = ["cid:" + i.cid, "cid:" + encodeURIComponent(i.cid)], met = (t, par) => K.reduce((x, k) => x.split(k).join(par), t); if (K.some(k => h.includes(k))) h = met(h, "cid:" + await confieImage(c, brut, i)); cite = met(cite, `data:${i.type};base64,${i.base64}`); } return [h, cite];
  }
  /* et l'inverse : ses images à lui, remises dans un texte qu'on va montrer ou reprendre */
  async function avecImages(c, brut, html) {
    const ids = [...new Set((texte(html).match(/cid:[\w-]+(?=["')\s])/g) || []).map(x => x.slice(4)))]; if (!ids.length) return texte(html); let I = {}; try { I = await images(brut, ids); } catch (e) { return texte(html); }
    note(n => { for (const [id, u] of Object.entries(I)) if (/^img/.test(id) && /;base64,/.test(u)) n.images[cleImage(c, u.split(",")[1])] = id; }); return ids.reduce((h, id) => I[id] ? h.split("cid:" + id).join(I[id]) : h, texte(html));
  }
  async function depose(c, brut, pieces) {      // les pièces jointes passent par le Drive de la boîte ; la même n'y va qu'une fois
    if (pieces.some(p => p.taille > LOURD)) rate("gmail", "Boîte mail accepte des pièces jointes de 15 Mo au plus."); if (pieces.reduce((n, p) => n + p.taille, 0) > TOTAL) rate("gmail", "Boîte mail accepte 20 Mo de pièces jointes au plus dans un mail."); const D = ici(c).depots, r = [];
    for (const p of pieces) { const k = p.nom + "|" + empreinte(p.base64); if (!D.has(k)) { const x = await brut("deposerPieceJointe", [p.nom, p.type, p.base64]); D.set(k, { id: x.id, nom: x.nom || p.nom, type: x.type || p.type, taille: x.taille || p.taille }); } r.push(D.get(k)); } return r;
  }
  const vraiFil = id => /^prog:/.test(texte(id)) ? "" : texte(id);
  async function lettre(c, brut, m) { // notre mail tout fait → sa façon de le dire
    const x = lisMime(m.raw), fil = vraiFil(m.fil), vise = /^bm:(.+)/.exec(x.repond.replace(/[<>\s]/g, "")), b = m.brouillon ? await vraiBrouillon(c, brut, m.brouillon) : "", [h, cite] = x.html ? await habille(c, brut, x.html, x.images) : [esc_(x.texte).replace(/\n/g, "<br>"), ""];
    return { mode: fil ? "repondre" : "nouveau", filId: fil, messageId: fil && vise ? vise[1] : "", a: texte(x.a), cc: texte(x.cc), cci: texte(x.cci), objet: texte(x.objet).replace(/\{\{/g, "{\u200b{"), html: h, citation: cite, adresseDe: adresse(x.de), nomExpediteur: nom(x.de) === adresse(x.de) ? "" : nom(x.de), fichiers: await depose(c, brut, x.pieces), documents: [], pied: "", theme: "", projet: "", brouillonId: b, cleSecours: m.cle || "" };
  }
  async function confie(c, brut, m, suite) {      // une image retirée de ses images entre-temps bloque tout le mail : on la redonne, une fois
    const M = await lettre(c, brut, m); try { return await suite(M); } catch (e) { if (!/image/i.test(e.dit || "") || !/cid:img/.test(M.html)) throw e; note(n => { Object.keys(n.images).forEach(k => { if (k.startsWith(c.email + "|") && M.html.includes("cid:" + n.images[k])) delete n.images[k]; }); }); return suite(await lettre(c, brut, m)); }
  }
  async function vraiBrouillon(c, brut, id) { id = ici(c).retires.has(id) ? ici(c).retires.get(id).id : texte(id); const m = /^m:([^:]+):(.+)$/.exec(id); if (!m) return /^prog:/.test(id) ? "" : id; const r = await brut("idBrouillon", [m[1], m[2], "", false]); return texte(r && r.id || r); }
  /* Un mail dont la réponse s'est perdue en route est peut-être parti. Avant de le refaire, on regarde dans les envoyés. */
  async function parti(brut, M, depuis) {
    const a = toutes(M.a)[0]; if (!a) return null; const r = await brut("listeFils", [{ dossier: "envoyes", recherche: `to:${a}`, sansRemises: true }]), o = serre(M.objet).toLowerCase().replace(/^(re|tr|fwd?|aw) ?: ?/i, "");
    return (r.fils || []).find(f => heure(f.date) >= depuis - 2 * MIN && /^Moi/.test(f.de) && (M.filId ? f.id === M.filId : serre(f.objet).toLowerCase().includes(o))) || null;
  }
  const envoie = (c, brut, m) => confie(c, brut, m, async M => {
    const k = m.cle || "", doute = k && notes().doutes[k], net = () => k && note(n => { delete n.doutes[k]; }); if (doute) { const f = await parti(brut, M, doute); if (f) { net(); return { deja: 1, mail: "", fil: f.id }; } }
    const t = Date.now(); if (k && !doute) note(n => { n.doutes[k] = t; });
    try { const r = await brut("envoyerMessage", [M]); net(); return { mail: "", fil: texte(r && r.fil) || M.filId }; }
    catch (e) {
      if (!/^(muet|lent|hors|panne)$/.test(e.code)) { net(); throw e; }
      for (const ms of [4000, 12000]) { await attends(ms); let f = null; try { f = await parti(brut, M, t); } catch (x) { break; } if (f) { net(); return { mail: "", fil: f.id }; } } throw e;
    }
  });
  const unParUn = async (l, n, f) => { const r = []; let arret = ""; for (const x of l.slice(0, n)) { if (arret) { r.push({ ok: false, erreur: arret }); continue; } try { r.push(await f(x)); } catch (e) { if (/^(trop|delie|hors)$/.test(e.code)) arret = e.code; r.push({ ok: /^(muet|lent|panne)$/.test(e.code) ? null : false, erreur: e.code || "script", dit: texte(e.dit || e.message).slice(0, 200) }); } } return r; };

  /* ---------- programmer ---------- */
  const ETAT = s => /annul/i.test(s) ? "" : /[ée]chec|erreur|rat[ée]|refus/i.test(s) ? "rate" : /envoy|parti/i.test(s) ? "parti" : "attend", numero = id => texte(id).replace(/^prog:/, "");
  async function programmes(c, brut) {
    const r = await brut("listeEnvoisProgrammes", []), lots = notes().lots, l = [].concat(r && (r.liste || r.envois) || r || []).map(x => { const etat = ETAT(texte(x.statut)), q = heure(x.prevu), e = heure(x.envoyeLe); return { id: texte(x.id), quand: q, a: [].concat(x.a || []).join(", "), objet: texte(x.objet), etat, raison: etat === "rate" ? "gmail" : "", dit: texte(x.raison), essais: +x.essais || 0, parti: etat === "parti" ? e || q : 0, fil: etat === "parti" && x.fil ? texte(x.fil) : "prog:" + x.id, lot: lots[x.id] || "" }; }).filter(x => x.etat && x.id);
    Object.assign(ici(c), { programmes: l.filter(x => x.etat === "attend").length, progsLe: Date.now() }); return l;
  }
  /* pourquoi un mail ne peut pas attendre son heure dans cette boîte, ou rien */
  const sansHeure = (c, relance) => !(c.moteur >= JUSTE) ? "Cette boîte a une ancienne version de Boîte mail, dont les envois programmés sont déjà partis à la mauvaise heure : la mettre à jour dans Boîte mail, ou envoyer maintenant." : relance ? "Avec une boîte installée par Boîte mail, une relance prévue partirait même à qui a répondu entre-temps : l'envoyer plutôt le moment venu." : "";
  function peutProgrammer(c, m) {
    const non = sansHeure(c, m.sauf); if (non) rate("gmail", non); if (!(m.quand > Date.now() + 30000)) rate("passe"); if (m.quand > Date.now() + 366 * 864e5) rate("loin");
  }
  async function programme(c, brut, m) {
    peutProgrammer(c, m); ici(c).progsLe = 0; let M0 = null; if (!m.raw) { M0 = ((await brut("lireEnvoiProgramme", [numero(m.id)])) || {}).m; if (!M0) rate("absent"); }
    const pose = async M => [M, await brut("programmerEnvoi", [M, m.quand, numero(m.id)])], [M, r] = M0 ? await pose(M0) : await confie(c, brut, m, pose), id = texte(r && r.id) || numero(m.id); if (!id) rate("gmail", "Boîte mail n'a pas confirmé cet envoi : regarder dans « Programmés »."); if (m.lot) note(n => { n.lots[id] = m.lot; });
    return { id, quand: heure(r && r.prevu) || m.quand, a: m.a || M.a, objet: m.objet != null ? m.objet : M.objet, etat: "attend", essais: 0, raison: "", lot: m.lot || notes().lots[id] || "", fil: "prog:" + id };
  }
  /* Un mail programmé n'est pas dans Gmail avant son heure : il se montre comme une conversation à lui seul. */
  async function montre(c, brut, id, M, x) {
    const e = (c.envoi || []).find(y => y.defaut) || {}, de = M.adresseDe || e.email || c.email, n = M.nomExpediteur || c.nom || e.nom || "", h = await avecImages(c, brut, M.html) + (M.citation ? "<br>" + M.citation : "");
    return { id: "prog:" + id, h: "", objet: texte(M.objet), mails: [Object.assign({ id: "prog:" + id, de: n ? `"${n}" <${de}>` : de, nom: n || de, email: de, a: texte(M.a), cc: texte(M.cc), cci: texte(M.cci), repondre: "", objet: texte(M.objet), date: x.quand || Date.now(), html: h, texte: "", extrait: serre(nu(h)).slice(0, 180), pieces: (M.fichiers || []).map((f, i) => ({ nom: f.nom, type: f.type || "", taille: +f.taille || 0, id: "", part: "d" + i })), moi: 1, site: 0, nonLu: 0, brouillon: x.parti ? 0 : 1, bid: "prog:" + id, auto: 0, mid: "", refs: "", stop: "" }, x.programme ? { programme: x.programme, envoi: id } : {})],
      email: toutes(M.a)[0] || "", nonLu: 0, suivi: 0, recu: 0, spam: 0, corbeille: 0, lib: [], rep_: M.filId || "" };
  }
  async function ouvreProg(c, brut, id) { id = numero(id); const av = ici(c).retires.get("prog:" + id); if (av) return montre(c, brut, id, av.m, {}); const r = await brut("lireEnvoiProgramme", [id]); if (!r || !r.m) rate("absent"); const s = r.resume || {}, q = heure(s.prevu), etat = ETAT(texte(s.statut)); return montre(c, brut, id, r.m, { quand: etat === "parti" ? heure(s.envoyeLe) || q : q, programme: etat === "attend" ? q : 0, parti: etat === "parti" }); }
  async function retireProg(c, brut, id, garde) {      // garde : le mail redevient un brouillon, noté avant d'annuler, pour ne jamais le perdre
    id = numero(id); ici(c).progsLe = 0; let b = ""; if (garde === 1 || garde === true) { const r = await brut("lireEnvoiProgramme", [id]); if (!r || !r.m) rate("absent"); const x = await brut("enregistrerBrouillon", [Object.assign({}, r.m, { brouillonId: "" })]); b = texte(x && x.brouillonId); if (!b) rate("parti"); ici(c).retires.set("prog:" + id, { id: b, m: r.m }); }
    try { await brut("annulerEnvoiProgramme", [id]); } catch (e) { if (b) { ici(c).retires.delete("prog:" + id); await brut("supprimerBrouillon", [b]).catch(() => {}); } throw e; } note(n => { delete n.lots[id]; }); return true;
  }

  /* ---------- ce qu'il sait de la boîte ---------- */
  async function tableau(c, brut, neuf) { const m = ici(c); if (neuf || !m.tableau || Date.now() - m.tableau.la > 6e5) m.tableau = { la: Date.now(), r: await brut("donneesTableauDeBord", []) || {} }; return m.tableau.r; }
  const deChamp = (x, ...k) => { for (const n of k) if (x && x[n] != null && x[n] !== "") return x[n]; return ""; }, oui = v => v === true || v === 1 || /^(oui|vrai|true|1|x)$/i.test(texte(v));
  async function bonjour(c, brut) {   // « adresses » est venu avec la version 46 : avant, une boîte n'écrit que de son adresse. Un pied de page appartient à une adresse, jamais à toute la boîte.
    const t = await tableau(c, brut, true), email = adresse(t.compte) || texte(c.email).toLowerCase(), A = t.adresses || {}, X = t.expediteurs || {}, par = (A.reglages || {}).par || {}, P = new Map((t.piedsPage || []).map(p => [texte(p.nom), texte(p.contenu)]));
    const envoi = [].concat(A.liste || []).filter(x => x && x.email).map(x => { const a = texte(x.email).toLowerCase(), g = par[a] || par[x.email] || {}; return { email: a, nom: texte(g.nom || x.nom || ""), signature: P.get(texte(g.pied)) || "", defaut: !!x.defaut || a === texte(A.defaut).toLowerCase() }; });
    if (!envoi.length && email) envoi.push({ email, nom: texte(X.defaut || [].concat(X.liste || [])[0] || ""), signature: "", defaut: true }); if (envoi.length && !envoi.some(x => x.defaut)) (envoi.find(x => x.email === email) || envoi[0]).defaut = true; let seul = false; envoi.forEach(x => { if (x.defaut && seul) x.defaut = false; if (x.defaut) seul = true; });
    return { version: 999, moteur: +((t.moteur || {}).version || t.moteur) || 0, email, envoi, h: "" };
  }
  const contact = k => [adresse(k.email), [k.prenom, k.nom].filter(Boolean).join(" ").trim() || texte(k.structure), 1];
  function connues(x) { const l = []; (function va(v) { if (!v) return; if (typeof v === "string") { const a = adresse(v); if (a) l.push([a, nom(v) === a ? "" : nom(v), 2]); } else if (Array.isArray(v)) v.forEach(va); else if (v.email || v.adresse) l.push([adresse(v.email || v.adresse), texte(v.nom && v.prenom ? v.prenom + " " + v.nom : v.nom || v.prenom || v.structure), +v.fois || +v.n || 2]); else Object.values(v).forEach(y => { if (typeof y === "object") va(y); }); })(x); return l; }

  /* ---------- les demandes ---------- */
  const GESTES = { archive: ["archiver"], reception: ["boiteReception"], lu: ["lu"], nonLu: ["nonLu"], suit: ["suivre"], neSuitPlus: ["nePlusSuivre"], corbeille: ["corbeille"], restaure: ["restaurer", "boiteReception"], pasSpam: ["nonSpam"], libelle: ["libeller"], delibelle: ["retirerLibelle"], range: ["deplacer"] }, GRAVE = /^(hors|muet|lent|delie|trop)$/;
  async function geste(c, brut, ids, quoi, x) {
    const g = GESTES[quoi], m = ici(c);
    if (quoi === "spam") await parPaquets(ids, 4, async f => { const l = m.messages.get(f) || ((await brut("ouvrirFil", [f, true, true])).messages || []).map(y => y.id); for (const y of l) await brut("actionMessage", [f, y, "spam"]); });      // il ne signale un indésirable que mail par mail
    else { if (!g) rate("inconnue"); for (let i = 0; i < g.length; i++) { try { await brut("actionFils", x ? [ids, g[i], x] : [ids, g[i]]); break; } catch (e) { if (i === g.length - 1 || GRAVE.test(e.code)) throw e; } } }
    ids.forEach(k => { if (/^(archive|corbeille|spam|range)$/.test(quoi)) m.recus.delete(k); else if (/^(reception|restaure|pasSpam)$/.test(quoi)) m.recus.add(k); });
  }
  const F = {
    bonjour: (c, brut) => bonjour(c, brut),
    lot: (c, brut, l) => Promise.all((l || []).map(([f, a]) => fait(c, f, a || [], brut).then(r => ({ ok: true, r }), e => ({ ok: false, erreur: e.code || "script", dit: e.dit || e.message })))),
    dossiers: async (c, brut) => { const [r] = await Promise.all([brut("dossiersGmail", []), Date.now() - ici(c).progsLe > 3e5 ? programmes(c, brut).catch(() => {}) : null]), k = r.comptes || {}, n = x => Math.max(0, +k[x] || 0); return { reception: k.reception != null ? n("reception") : n("principale"), brouillons: n("brouillons"), spam: n("spam"), programmes: ici(c).programmes, libelles: (r.libelles || []).map(l => ({ id: texte(l.nom), nom: texte(l.nom), c: "", n: +l.nonLus || 0 })) }; },
    liste: async (c, brut, o) => {
      o = o || {}; const q = texte(o.q).trim(), d = o.dossier || "reception", D = { sansRemises: true }, S = /^(.*)\|(\d*)$/.exec(texte(o.suite)); if (o.libelle) D.libelle = o.libelle; else D.dossier = d; if (q) D.recherche = q; if (S) { D.jeton = S[1]; D.debut = +S[2] || 0; }
      let r = await brut("listeFils", [D]); if (r.trous) { await attends(2500); const r2 = await brut("listeFils", [D]).catch(() => null); if (r2 && (r2.fils || []).length >= (r.fils || []).length) r = r2; }      // Gmail en a refusé quelques-unes : on redemande une fois
      const dans = { recu: !o.libelle && d === "reception" || /\bin:inbox\b/.test(q), spam: d === "spam" || /\bin:spam\b/.test(q), corbeille: d === "corbeille" || /\bin:trash\b/.test(q) }; if (dans.recu && !S && !q) ici(c).recus.clear(); return { fils: (r.fils || []).map(f => resume(c, f, dans)), suite: r.jetonSuite ? r.jetonSuite + "|" + (r.suite == null ? "" : r.suite) : "", trous: r.trous ? 1 : 0 };
    },
    ouvre: async (c, brut, id, o) => { if (/^prog:/.test(id)) return ouvreProg(c, brut, id); const t = conversation(c, await brut("ouvrirFil", [id, !(o && o.lu), false])), m = t.mails.find(x => x.brouillon && /cid:/.test(x.html)); if (m) m.html = await avecImages(c, brut, m.html); return t; },
    ouvreTous: async (c, brut, ids) => (await parPaquets(ids || [], 4, id => brut("ouvrirFil", [id, true, true]).then(r => conversation(c, r), e => { if (GRAVE.test(e.code)) throw e; return null; }))).filter(Boolean),      // pour lire sans connexion ; leurs images arrivent quand on ouvre la conversation
    piece: async (c, brut, m, id, part) => {
      if (/^d\d/.test(part)) rate("gmail", "Cette pièce jointe attend dans Boîte mail : elle partira avec le mail."); const s = texte(part), k = s.indexOf(":"); let r = null; if (id) { try { r = await brut("pieceJointe", [m, id]); } catch (e) { if (/^(hors|muet|lent|delie)$/.test(e.code)) throw e; } } if (!r || !r.data) r = await brut("pieceJointeNom", [m, +s.slice(0, k) || 0, s.slice(k + 1)]);      // le numéro d'une pièce jointe se périme chez Gmail : sa place et son nom, non
      if (!r || !r.data) rate("absent"); return { base64: texte(r.data).replace(/-/g, "+").replace(/_/g, "/") };
    },
    source: async (c, brut, m) => { const r = await brut("originalMessage", [m]) || {}; if (!r.texte) rate("absent"); if (r.coupe) rate("gmail", "Ce mail est trop lourd pour être enregistré d'ici : l'ouvrir dans Gmail, et choisir « Télécharger le message »."); return { base64: MX.base64(MX.octets(r.texte)) }; },
    /* l'adresse où la personne veut qu'on lui réponde, quand ce n'est pas celle d'où elle écrit : Boîte mail ne la donne pas avec le mail */
    repondreA: async (c, brut, m) => { const t = texte((await brut("originalMessage", [m]) || {}).texte).split(/\r?\n\r?\n/)[0].replace(/\r?\n[ \t]+/g, " "), x = /^reply-to:(.*)$/im.exec(t), de = x ? mots(x[1]) : "", a = adresse(de); return { email: a, nom: a && nom(de) !== a ? nom(de) : "" }; },
    neuf: async (c, brut, h) => {
      let o = null; try { o = JSON.parse(h); } catch (e) {} if (!o || typeof o !== "object") o = null; const r = await brut("changementsDepuis", [o || {}]), h2 = JSON.stringify({ version: r.version, historyId: r.historyId }); if (!o || r.tout) return { h: h2, perime: 1 }; if (r.donnees) ici(c).tableau = null;
      const fils = (r.fils || []).map(String); let arrives = []; if (fils.length && o.historyId) { try { arrives = ((await brut("nouveauxMails", [texte(o.historyId)])).mails || []).map(x => ({ fil: texte(x.fil), de: SITE.test(nom(x.de)) ? bout(x.objet) || nom(x.de) : nom(x.de), email: adresse(x.de), moi: 0, objet: texte(x.objet), extrait: serre(x.extrait).slice(0, 140), lab: [] })); } catch (e) {} } return { h: h2, fils, nb: arrives.length, arrives };
    },
    adresses: async (c, brut) => { const T = new Map(), met = ([a, n, k]) => { if (!a || miennes(c).includes(a)) return; const x = T.get(a) || [a, "", 0]; x[2] += k; if (n && !x[1]) x[1] = n; T.set(a, x); }; ((await tableau(c, brut)).contacts || []).filter(k => !oui(k.archive)).map(contact).forEach(met); try { connues(await brut("adressesConnues", [])).forEach(met); } catch (e) { if (/^(hors|muet|lent|delie)$/.test(e.code)) throw e; } return [...T.values()].sort((x, y) => y[2] - x[2]).slice(0, 1500); },
    agit: async (c, brut, ids, quoi, x) => { ids = [].concat(ids || []).map(vraiFil).filter(Boolean).slice(0, 100); if (!ids.length) return { n: 0 }; await geste(c, brut, ids, quoi, x); return { n: ids.length, rates: [] }; },
    agitMail: async (c, brut, id, quoi, fil) => { const a = { nonLu: "nonLuDepuis", corbeille: "corbeille", restaure: "restaurer" }[quoi], f = vraiFil(fil) || ici(c).fils.get(id); if (!a) rate("inconnue"); if (!f) rate("absent"); await brut("actionMessage", [f, id, a]); return true; },
    libelle: async (c, brut, n, id) => { n = texte(n).trim(); if (!n) rate("vide"); if (id) rate("gmail", "Pour cette boîte, renommer un libellé se fait dans Gmail."); await brut("actionFils", [[], "creerLibelle", n]); return { id: n, nom: n }; },
    brouillon: async (c, brut, m) => { const [fil, r] = await confie(c, brut, m, async M => [M.filId, await brut("enregistrerBrouillon", [M])]); return r && r.dejaParti ? { parti: 1 } : { brouillon: texte(r && r.brouillonId), mail: "", fil }; },
    brouillonRetire: async (c, brut, id) => { const b = await vraiBrouillon(c, brut, id); if (b) { try { await brut("supprimerBrouillon", [b]); } catch (e) { if (e.code !== "absent") throw e; } } ici(c).retires.delete(id); return true; },
    envoie: (c, brut, m) => envoie(c, brut, m), envoieTous: (c, brut, l) => unParUn(l || [], 20, async m => { const r = await envoie(c, brut, m); return { ok: true, fil: r.fil, mail: "" }; }),
    programme: async (c, brut, m) => { const envoi = await programme(c, brut, m); return { envoi, liste: [] }; }, programmeTous: (c, brut, l) => { (l || []).forEach(m => peutProgrammer(c, m)); return unParUn(l || [], 20, async m => ({ ok: true, envoi: await programme(c, brut, m) })); }, programmes: (c, brut) => programmes(c, brut),
    programmeRetire: async (c, brut, id, garde) => { await retireProg(c, brut, id, garde); return []; }, programmeRetireTous: async (c, brut, ids) => { let n = 0; for (const id of ids || []) { try { await retireProg(c, brut, id); n++; } catch (e) { if (/^(hors|muet|lent|delie)$/.test(e.code)) throw e; } } return { n }; }, programmeMaintenant: async (c, brut, id) => { await brut("envoyerProgrammeMaintenant", [numero(id)]); return []; },
    reponses: async (c, brut, ids) => (await parPaquets((ids || []).map(vraiFil).filter(Boolean).slice(0, 60), 4, id => brut("ouvrirFil", [id, true, true]).then(r => {
      const t = conversation(c, r), o = { fil: id, mid: "", objet: "", l: [] }; t.mails.filter(m => !m.brouillon).forEach(m => { if (m.moi) { o.mid = m.mid; o.objet = m.objet; } else { const refus = REFUS.test(m.email) ? 1 : 0; o.l.push({ de: m.nom, email: m.email, date: m.date, extrait: m.extrait, auto: !refus && m.auto ? 1 : 0, refus }); } }); return o;
    }, e => { if (GRAVE.test(e.code)) throw e; return e.code === "absent" ? { fil: id, absent: 1, l: [] } : null; }))).filter(Boolean),
    /* Boîte mail traduit un mail entier, sans sa mise en page */
    traduitMail: async (c, brut, id, vers) => { const r = await brut("traduireMessage", [id, vers]) || {}; if (!r.texte) rate("gmail", "Il n'y a pas de texte à traduire dans ce mail."); return { texte: texte(r.texte), coupe: r.coupe ? 1 : 0 }; },
    traduit: () => rate("inconnue"),
  };
  async function fait(c, f, args, brut) { if (!Object.prototype.hasOwnProperty.call(F, f)) rate("inconnue"); return F[f](c, brut, ...(args || [])); }

  /* ---------- ce qu'on peut lui reprendre ---------- */
  const pieds = async (c, brut) => ((await tableau(c, brut)).piedsPage || []).map(p => ({ id: texte(p.id || p.nom), nom: texte(p.nom), html: texte(p.contenu) })).filter(p => p.nom && p.html);
  async function fonds(c, brut) {
    const t = await tableau(c, brut, true), sans = f => brut(f, []).catch(e => { if (/^(hors|muet|lent|delie)$/.test(e.code)) throw e; return []; }), [phrases, blocs] = await Promise.all([sans("mesPhrases"), sans("mesBlocs")]);
    return { modeles: (t.modeles || []).map(m => ({ id: texte(m.id || m.nom), nom: texte(m.nom), objet: texte(m.objet), corps: texte(m.corps), pied: texte(m.pied_de_page), theme: texte(m.theme) })).filter(m => m.nom && m.corps), phrases: [].concat(phrases || []).map(p => ({ id: texte(p.id), nom: texte(p.nom), raccourci: texte(p.raccourci).replace(/^;/, ""), html: texte(p.html) })).filter(p => p.html), blocs: [].concat(blocs || []).map(b => ({ id: texte(b.id), nom: texte(b.nom), html: texte(b.html) })).filter(b => b.html), pieds: await pieds(c, brut) };
  }
  const images = async (brut, ids) => { const r = {}; for (let i = 0; i < ids.length; i += 20) Object.assign(r, await brut("lireImages", [ids.slice(i, i + 20)])); return r; };
  return { decode, fait, souci, pieds, fonds, images, avecImages, sansHeure, lisMime, heure, contenu, JUSTE };
})();
if (typeof module !== "undefined") module.exports = { MailsAncien };
