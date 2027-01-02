/* Un faux compte Gmail et un faux Google Apps Script, pour essayer le script de la boîte mail (editeur/mails-script.js) sans compte Google :
     const { FauxCompte } = require("./faux-gmail.js"), c = new FauxCompte({ email: "moi@exemple.ch", nom: "Moi" });
     c.recoit({ de: "Camille <camille@exemple.ch>", objet: "Bonjour", html: "<p>…</p>" });
     const s = c.script(code);  s.poste({ f: "liste", jeton, args: [{}] })
   Il répond comme l'API de Gmail là où le script s'en sert : fils, mails, brouillons, libellés, historique, recherche simple, réveils. */
"use strict";
const crypto = require("crypto");
const b64u = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"), deb64 = s => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
const mots = s => String(s).replace(/=\?([\w-]+)\?([BQ])\?([^?]*)\?=(\s+(?==\?))?/gi, (t, c, e, x) => (e.toUpperCase() === "B" ? Buffer.from(x, "base64") : Buffer.from(x.replace(/_/g, " ").replace(/=([0-9A-F]{2})/gi, (y, h) => String.fromCharCode(parseInt(h, 16))), "latin1")).toString("utf8"));
function qp(s) { const o = []; s = s.replace(/=\r?\n/g, ""); for (let i = 0; i < s.length; i++) { if (s[i] === "=" && /^[0-9A-F]{2}$/i.test(s.slice(i + 1, i + 3))) { o.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; } else o.push(s.charCodeAt(i) & 255); } return Buffer.from(o); }

/* Un mail en texte (latin1, un octet par lettre) → le « payload » de Gmail. */
function demonte(brut, garde, partId) {
  const i = brut.search(/\r?\n\r?\n/), tete = brut.slice(0, i < 0 ? brut.length : i).replace(/\r?\n[ \t]+/g, " "), corps = i < 0 ? "" : brut.slice(i).replace(/^\r?\n\r?\n/, "");
  const headers = tete.split(/\r?\n/).filter(Boolean).map(l => { const k = l.indexOf(":"); return { name: l.slice(0, k).trim(), value: mots(Buffer.from(l.slice(k + 1).trim(), "latin1").toString("utf8")) }; });
  const h = n => (headers.find(x => x.name.toLowerCase() === n) || { value: "" }).value, ct = h("content-type") || "text/plain", mimeType = ct.split(";")[0].trim().toLowerCase(), lim = (/boundary="?([^";]+)"?/i.exec(ct) || [])[1];
  const p = { partId: partId || "", mimeType, filename: "", headers, body: { size: 0 } };
  if (/^multipart\//.test(mimeType) && lim) {
    p.parts = corps.split("--" + lim).slice(1).filter(x => !x.startsWith("--")).map((x, k) => demonte(x.replace(/^\r?\n/, "").replace(/\r?\n$/, ""), garde, (partId ? partId + "." : "") + k)); return p;
  }
  const enc = h("content-transfer-encoding").toLowerCase(), o = enc === "base64" ? Buffer.from(corps.replace(/\s+/g, ""), "base64") : enc === "quoted-printable" ? qp(corps) : Buffer.from(corps, "latin1");
  const long = /filename\*=UTF-8''([^;]+)/i.exec(h("content-disposition")), nom = /(?:file)?name="?([^";]+)"?/i.exec(h("content-disposition") + ";" + ct);
  p.filename = long ? decodeURIComponent(long[1]) : nom ? nom[1] : ""; p.body.size = o.length;
  if (p.filename || o.length > 200000 || /^(image|application|audio|video)\//.test(mimeType)) { const id = "P" + crypto.randomBytes(9).toString("hex"); garde.set(id, b64u(o)); p.body.attachmentId = id; } else p.body.data = b64u(o);
  return p;
}

class FauxCompte {
  constructor(o) {
    o = o || {}; this.email = o.email || "moi@exemple.ch"; this.nom = o.nom || "Moi"; this.signature = o.signature || ""; this.alias = o.alias || [];
    this.mails = []; this.brouillons = []; this.pieces = new Map(); this.h = 1000; this.hist = []; this.n = 0; this.appels = []; this.partis = []; this.panne = null; this.refuse = null;
    this.libelles = [["INBOX"], ["SENT"], ["DRAFT"], ["SPAM"], ["TRASH"], ["STARRED"], ["UNREAD"], ["IMPORTANT"]].map(([id]) => ({ id, name: id, type: "system" }));
    this.heure = Date.now(); this.proprietes = {}; this.cache = {}; this.reveils = [];
  }
  temps() { return this.maintenant || Date.now(); }
  numero() { return "18f" + (++this.n).toString(16).padStart(13, "0"); }
  note(k, m, plus) { this.h += 3; this.hist.push({ id: String(this.h), [k]: [Object.assign({ message: { id: m.id, threadId: m.threadId, labelIds: m.labelIds.slice() } }, plus)] }); m.historyId = String(this.h); }
  pose(brut, labels, fil, date) {
    const pc = new Map(), payload = demonte(brut, pc); pc.forEach((v, k) => this.pieces.set(k, v)); const id = this.numero();
    const m = { id, threadId: fil || id, labelIds: labels, payload, brut, internalDate: String(date || this.temps()), snippet: "" }; let t = ""; (function va(p) { if (!t && /^text\//.test(p.mimeType) && p.body.data) t = deb64(p.body.data).toString("utf8").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim(); (p.parts || []).forEach(va); })(payload);
    m.snippet = t.slice(0, 200).replace(/&(?!\w+;)/g, "&amp;").replace(/'/g, "&#39;"); this.mails.push(m); this.note("messagesAdded", m); return m;
  }
  /* o : { de, a, cc, objet, html, texte, fil, date, labels, tetes: [lignes], pieces: [{ nom, type, octets, cid }] } */
  recoit(o) {
    const enc = s => /^[\x20-\x7e]*$/.test(s) ? s : "=?UTF-8?B?" + Buffer.from(s).toString("base64") + "?=", b = "lim" + (this.n + 1), b2 = "alt" + (this.n + 1), P = o.pieces || [], t = (ty, x) => `Content-Type: ${ty}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(x).toString("base64")}`;
    const alt = o.html ? `Content-Type: multipart/alternative; boundary="${b2}"\r\n\r\n--${b2}\r\n${t("text/plain", o.texte || o.html.replace(/<[^>]+>/g, " "))}\r\n--${b2}\r\n${t("text/html", o.html)}\r\n--${b2}--` : t("text/plain", o.texte || "");
    const corps = P.length ? `Content-Type: multipart/mixed; boundary="${b}"\r\n\r\n--${b}\r\n${alt}\r\n${P.map(p => `--${b}\r\nContent-Type: ${p.type}; name="${p.nom.replace(/[^\x20-\x7e]/g, "_")}"\r\nContent-Transfer-Encoding: base64\r\n${p.cid ? `Content-ID: <${p.cid}>\r\nContent-Disposition: inline; filename="${p.nom}"` : `Content-Disposition: attachment; filename*=UTF-8''${encodeURIComponent(p.nom)}`}\r\n\r\n${Buffer.from(p.octets).toString("base64")}\r\n`).join("")}--${b}--` : alt;
    const adr = s => String(s).replace(/^([^<]*[^\x20-\x7e][^<]*)</, (x, n) => enc(n.trim()) + " <");
    const brut = [`From: ${adr(o.de)}`, `To: ${adr(o.a || this.email)}`, o.cc && `Cc: ${o.cc}`, `Subject: ${enc(o.objet || "")}`, `Message-ID: <m${this.n + 1}@exemple.ch>`].concat(o.tetes || []).filter(Boolean).join("\r\n") + "\r\n" + corps;
    return this.pose(brut, o.labels || ["INBOX", "UNREAD"], o.fil, o.date);
  }
  fil(id) { return this.mails.filter(m => m.threadId === id).sort((a, b) => a.internalDate - b.internalDate); }
  etiquette(m, plus, moins) { const avant = m.labelIds.join(); m.labelIds = m.labelIds.filter(l => !(moins || []).includes(l)).concat((plus || []).filter(l => !m.labelIds.includes(l))); if (m.labelIds.join() !== avant) this.note((plus || []).length ? "labelsAdded" : "labelsRemoved", m, { labelIds: plus.concat(moins) }); }
  cherche(q, m) {
    const tete = n => (m.payload.headers.find(h => h.name.toLowerCase() === n) || { value: "" }).value.toLowerCase(), L = m.labelIds, nu = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), tout = nu([tete("subject"), tete("from"), tete("to"), m.snippet].join(" "));
    return (q.match(/-?\w+:(?:"[^"]*"|\([^)]*\)|\S+)|"[^"]*"|\S+/g) || []).every(x => {
      const non = x[0] === "-"; if (non) x = x.slice(1); const [, k, v0] = /^(\w+):(.*)$/.exec(x) || [0, "", x], v = nu(v0.replace(/^["(]|[")]$/g, ""));
      const r = k === "in" ? { inbox: "INBOX", sent: "SENT", drafts: "DRAFT", spam: "SPAM", trash: "TRASH" }[v] ? L.includes({ inbox: "INBOX", sent: "SENT", drafts: "DRAFT", spam: "SPAM", trash: "TRASH" }[v]) : true : k === "is" ? L.includes({ starred: "STARRED", unread: "UNREAD", important: "IMPORTANT" }[v]) : k === "from" ? nu(tete("from")).includes(v) : k === "to" ? nu(tete("to")).includes(v) : k === "subject" ? nu(tete("subject")).includes(v) : k === "has" ? /mixed/.test(m.payload.mimeType) : k ? true : tout.includes(v);
      return non ? !r : r;
    });
  }
  /* l'API : rend [code, objet] */
  api(methode, chemin, d) {
    const u = new URL("http://x/" + chemin), P = decodeURIComponent(u.pathname.slice(1)).split("/"), g = k => u.searchParams.get(k), tous = k => u.searchParams.getAll(k), rate = (c, m) => [c, { error: { code: c, message: m } }]; methode = methode.toUpperCase();
    this.appels.push(methode + " " + u.pathname); if (this.refuse) { const r = this.refuse(methode, chemin); if (r) return rate(...r); }
    const maigre = (m, f) => { const r = { id: m.id, threadId: m.threadId, labelIds: m.labelIds.slice(), snippet: m.snippet, internalDate: m.internalDate, historyId: m.historyId }; if (f === "raw") r.raw = b64u(Buffer.from(m.brut, "latin1")); else if (f === "metadata") { const H = tous("metadataHeaders").map(x => x.toLowerCase()); r.payload = { mimeType: m.payload.mimeType, headers: m.payload.headers.filter(h => !H.length || H.includes(h.name.toLowerCase())) }; } else if (f !== "minimal") r.payload = JSON.parse(JSON.stringify(m.payload)); return r; };
    const visible = m => !(m.labelIds.includes("SPAM") || m.labelIds.includes("TRASH")) || g("includeSpamTrash") === "true" || tous("labelIds").some(l => l === "SPAM" || l === "TRASH"), garde = m => visible(m) && tous("labelIds").every(l => m.labelIds.includes(l)) && this.cherche(g("q") || "", m);
    const page = l => { const n = +(g("maxResults") || 100), i = +(g("pageToken") || 0); return [l.slice(i, i + n), i + n < l.length ? String(i + n) : undefined]; };
    if (P[0] === "profile") return [200, { emailAddress: this.email, messagesTotal: this.mails.length, historyId: String(this.h) }];
    if (P[0] === "settings") return [200, { sendAs: [{ sendAsEmail: this.email, displayName: this.nom, signature: this.signature, isPrimary: true, isDefault: true }].concat(this.alias.map(a => ({ sendAsEmail: a.email, displayName: a.nom, signature: a.signature || "", verificationStatus: a.attend ? "pending" : "accepted" }))) }];
    if (P[0] === "labels") {
      if (P[1]) { const l = this.libelles.find(x => x.id === P[1]); if (!l) return rate(404, "Requested entity was not found."); if (methode === "PATCH") { l.name = d.name; return [200, l]; } const F = new Map(); this.mails.filter(m => m.labelIds.includes(l.id)).forEach(m => F.set(m.threadId, F.get(m.threadId) || m.labelIds.includes("UNREAD"))); return [200, Object.assign({}, l, { threadsTotal: F.size, threadsUnread: [...F.values()].filter(Boolean).length })]; }
      if (methode === "POST") { const l = { id: "Label_" + (this.libelles.length + 1), name: d.name, type: "user" }; this.libelles.push(l); return [200, l]; } return [200, { labels: this.libelles }];
    }
    if (P[0] === "threads") {
      if (!P[1]) { const F = new Map(); this.mails.filter(garde).forEach(m => F.set(m.threadId, 1)); const l = [...F.keys()].map(id => { const t = this.fil(id); return { id, historyId: t.reduce((a, m) => Math.max(a, +m.historyId), 0) + "", d: Math.max(...t.map(m => +m.internalDate)) }; }).sort((a, b) => b.d - a.d), [x, s] = page(l); return [200, { threads: x.map(t => ({ id: t.id, historyId: t.historyId })), nextPageToken: s }]; }
      const t = this.fil(P[1]); if (!t.length) return rate(404, "Requested entity was not found."); const h = () => String(t.reduce((a, m) => Math.max(a, +m.historyId), 0));
      if (P[2] === "modify") { t.forEach(m => this.etiquette(m, d.addLabelIds || [], d.removeLabelIds || [])); return [200, { id: P[1] }]; } if (P[2] === "trash") { t.forEach(m => this.etiquette(m, ["TRASH"], ["INBOX"])); return [200, { id: P[1] }]; } if (P[2] === "untrash") { t.forEach(m => this.etiquette(m, [], ["TRASH"])); return [200, { id: P[1] }]; }
      return [200, { id: P[1], historyId: h(), messages: t.map(m => maigre(m, g("format") || "full")) }];
    }
    if (P[0] === "messages") {
      if (P[1] === "send") { const m = this.part(deb64(d.raw).toString("latin1"), d.threadId); return [200, { id: m.id, threadId: m.threadId, labelIds: m.labelIds }]; }
      if (!P[1]) { const [x, s] = page(this.mails.filter(garde).sort((a, b) => b.internalDate - a.internalDate)); return [200, { messages: x.map(m => ({ id: m.id, threadId: m.threadId })), nextPageToken: s }]; }
      const m = this.mails.find(x => x.id === P[1]); if (!m) return rate(404, "Requested entity was not found.");
      if (P[2] === "attachments") { const v = this.pieces.get(P[3]); return v ? [200, { data: v, size: deb64(v).length }] : rate(404, "Attachment not found"); }
      if (P[2] === "modify") { this.etiquette(m, d.addLabelIds || [], d.removeLabelIds || []); return [200, maigre(m, "minimal")]; } if (P[2] === "trash") { this.etiquette(m, ["TRASH"], ["INBOX"]); return [200, maigre(m, "minimal")]; } if (P[2] === "untrash") { this.etiquette(m, [], ["TRASH"]); return [200, maigre(m, "minimal")]; }
      return [200, maigre(m, g("format") || "full")];
    }
    if (P[0] === "drafts") {
      if (P[1] === "send") { const b = this.brouillons.find(x => x.id === d.id); if (!b) return rate(404, "Requested entity was not found."); const m = this.part(b.m.brut, b.m.threadId); this.oteBrouillon(b); return [200, { id: m.id, threadId: m.threadId }]; }
      if (!P[1] && methode === "GET") { const [x, s] = page(this.brouillons); return [200, { drafts: x.map(b => ({ id: b.id, message: { id: b.m.id, threadId: b.m.threadId } })), nextPageToken: s }]; }
      if (!P[1]) { const b = { id: "r" + (++this.n), m: this.pose(deb64(d.message.raw).toString("latin1"), ["DRAFT"], d.message.threadId) }; this.brouillons.push(b); return [200, { id: b.id, message: { id: b.m.id, threadId: b.m.threadId } }]; }
      const b = this.brouillons.find(x => x.id === P[1]); if (!b) return rate(404, "Requested entity was not found.");
      if (methode === "DELETE") { this.oteBrouillon(b); return [204, null]; }
      if (methode === "PUT") { const f = d.message.threadId || b.m.threadId, seul = this.fil(b.m.threadId).length === 1; this.mails = this.mails.filter(m => m !== b.m); b.m = this.pose(deb64(d.message.raw).toString("latin1"), ["DRAFT"], seul && !d.message.threadId ? undefined : f); return [200, { id: b.id, message: { id: b.m.id, threadId: b.m.threadId } }]; }
      return [200, { id: b.id, message: maigre(b.m, g("format") || "full") }];
    }
    if (P[0] === "history") { const de = +g("startHistoryId"); if (this.vieux && de < this.vieux) return rate(404, "Requested entity was not found."); return [200, { history: this.hist.filter(x => +x.id > de), historyId: String(this.h) }]; }
    return rate(404, "Requested entity was not found.");
  }
  oteBrouillon(b) { this.brouillons = this.brouillons.filter(x => x !== b); this.mails = this.mails.filter(m => m !== b.m); this.note("messagesDeleted", b.m); }
  part(brut, fil) { if (!/^Message-ID:/im.test(brut.split(/\r?\n\r?\n/)[0])) brut = `Message-ID: <p${this.n + 1}@exemple.ch>\r\n` + brut; const m = this.pose(brut, ["SENT"], fil); const h = n => (m.payload.headers.find(x => x.name.toLowerCase() === n) || { value: "" }).value; this.partis.push({ id: m.id, fil: m.threadId, a: h("to"), cc: h("cc"), cci: h("bcc"), de: h("from"), objet: h("subject"), reponse: h("in-reply-to"), refs: h("references"), m }); m.payload.headers = m.payload.headers.filter(x => x.name.toLowerCase() !== "bcc" || true); return m; }

  /* le script, dans un faux Google Apps Script */
  script(code) {
    const C = this, rep = (c, o) => ({ getResponseCode: () => c, getContentText: () => o === null ? "" : JSON.stringify(o) }), BASE = "https://gmail.googleapis.com/gmail/v1/users/me/";
    const va = (url, o) => { if (!url.startsWith(BASE)) throw new Error("adresse inattendue : " + url); if (!/^Bearer /.test((o.headers || {}).Authorization || "")) return rep(401, { error: { message: "Invalid Credentials" } }); return rep(...C.api(o.method || "get", url.slice(BASE.length), o.payload && JSON.parse(o.payload))); };
    const blob = (x, type, nom) => ({ getBytes: () => x, getDataAsString: cs => new TextDecoder(cs || "utf-8").decode(Uint8Array.from(x, y => (y + 256) % 256)), getName: () => nom });
    const bouchon = {
      UrlFetchApp: { fetch: (u, o) => va(u, o), fetchAll: l => l.map(r => va(r.url, r)) }, ScriptApp: { getOAuthToken: () => "x", getProjectTriggers: () => C.reveils.slice(), deleteTrigger: t => { C.reveils = C.reveils.filter(x => x !== t); }, newTrigger: f => ({ timeBased: () => ({ at: d => ({ create: () => { const t = { getHandlerFunction: () => f, quand: d.getTime() }; C.reveils.push(t); return t; } }) }) }) },
      Utilities: { computeDigest: (a, t) => [...crypto.createHash("sha256").update(t).digest()].map(x => x > 127 ? x - 256 : x), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, base64DecodeWebSafe: s => [...deb64(s)].map(x => x > 127 ? x - 256 : x), newBlob: blob, sleep: () => {}, getUuid: () => crypto.randomUUID() },
      CacheService: { getScriptCache: () => ({ get: k => { const v = C.cache[k]; return v && v[1] > C.temps() ? v[0] : null; }, put: (k, v, s) => { if (v.length > 1e5) throw new Error("Argument too large: value"); C.cache[k] = [v, C.temps() + s * 1000]; }, getAll: l => { const r = {}; l.forEach(k => { const v = C.cache[k]; if (v && v[1] > C.temps()) r[k] = v[0]; }); return r; }, putAll: (o, s) => Object.entries(o).forEach(([k, v]) => { C.cache[k] = [v, C.temps() + s * 1000]; }), removeAll: l => l.forEach(k => { delete C.cache[k]; }) }) },
      PropertiesService: { getScriptProperties: () => ({ getProperties: () => Object.assign({}, C.proprietes), setProperty: (k, v) => { if (v.length > 9000) throw new Error("trop long"); C.proprietes[k] = v; }, deleteProperty: k => { delete C.proprietes[k]; } }) },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Session: { getScriptTimeZone: () => "Europe/Zurich" }, GmailApp: {}, LanguageApp: { translate: (t, de, vers) => `[${vers}] ${t}` }, console: { error: e => { C.erreur = e; } },
      ContentService: { createTextOutput: t => ({ setMimeType: () => t }), MimeType: { JSON: 1 } }, Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(C.temps()); } static now() { return C.temps(); } },
    };
    const f = new Function(...Object.keys(bouchon), code + "\nreturn { doGet, doPost, partir };")(...Object.values(bouchon));
    return { get: () => JSON.parse(f.doGet()), brut: t => f.doPost({ postData: { contents: t } }), poste: d => JSON.parse(f.doPost({ postData: { contents: JSON.stringify(d) } })), sonne: () => { const t = C.temps(), l = C.reveils.filter(r => r.quand <= t); l.forEach(() => f.partir()); return l.length; } };
  }
}
module.exports = { FauxCompte, demonte };
