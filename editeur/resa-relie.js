/* Origami Atelier : l'appli reliée au script Google du site (resa-script.js), pour que les réservations faites sur le site y arrivent. Le script n'obéit
   qu'à une clé : chaque ordinateur a la sienne, tirée ici et gardée ici (.atelier/etat/resa-lien.json dans l'appli Mac, la mémoire du navigateur
   ailleurs), jamais dans le dépôt, qui est public. Le code du script n'a que son empreinte : l'ordinateur qui prépare le script y est relié d'office, un
   autre demande un code, qui arrive dans la boîte du compte Google.
   ResaRelie.etat() : { k, a, l }, où k dit où on en est : « rien » pas de script, « vieux » un script sans les réservations, « cle » cet ordinateur n'est pas
   relié, « hors » pas de connexion, « muet » il ne répond pas, « attente » on le lui demande, « relie » c'est bon ; a la boîte où est parti le code ; l les appareils. */
"use strict";
const ResaRelie = (() => {
  const FICHIER = "etat/resa-lien.json", OUVERTE = 30000, FERMEE = 300000;
  let L = { cle: "", u: "", t: 0, veut: 0 }, prete_ = null, E = { k: "rien", a: "", l: null }, garder = 0;
  const ecoutes = new Set(), avise = () => ecoutes.forEach(f => f());
  const met = (k, o) => { E = Object.assign({ a: E.a, l: E.l }, o, { k }); avise(); return k; };

  /* l'empreinte SHA-256, la même que Utilities.computeDigest chez Google ; écrite ici : crypto.subtle manque dans une page ouverte sans https */
  const K = [], H0 = [];
  (() => { const fr = x => ((x - Math.floor(x)) * 4294967296) | 0; for (let n = 2; K.length < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (!p) continue; if (H0.length < 8) H0.push(fr(Math.sqrt(n))); K.push(fr(Math.cbrt(n))); } })();
  function sha(t) {
    const b = [...new TextEncoder().encode(t)], n = b.length * 8, H = H0.slice(), W = []; b.push(128); while (b.length % 64 !== 56) b.push(0); for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (n >>> (i * 8)) & 255);
    const r = (x, k) => (x >>> k) | (x << (32 - k));
    for (let p = 0; p < b.length; p += 64) {
      for (let i = 0; i < 64; i++) { if (i < 16) W[i] = (b[p + i * 4] << 24) | (b[p + i * 4 + 1] << 16) | (b[p + i * 4 + 2] << 8) | b[p + i * 4 + 3]; else { const x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + W[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0; } }
      let [a, c, d, e, f, g, h, k] = H;
      for (let i = 0; i < 64; i++) { const x = (k + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + W[i]) | 0, y = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; k = h; h = g; g = f; f = (e + x) | 0; e = d; d = c; c = a; a = (x + y) | 0; }
      [a, c, d, e, f, g, h, k].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map(v => (v >>> 0).toString(16).padStart(8, "0")).join("");
  }

  /* ---------- la clé, et l'heure où l'agenda a changé ici ---------- */
  const tire = () => [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, "0")).join("");
  const ecris = () => { clearTimeout(garder); garder = 0; return ResaLiens.met_(FICHIER, JSON.stringify(L)).catch(() => {}); };
  const prete = () => prete_ || (prete_ = (async () => {
    await ResaLiens.prete(); let o = null; try { o = JSON.parse(await ResaLiens.lis_(FICHIER) || "null"); } catch (e) {}
    if (o && /^[0-9a-f]{32,64}$/.test(o.cle || "")) L = Object.assign(L, o); else { L.cle = tire(); await ecris(); }
    E.k = relie() ? "relie" : envoiSite() ? "muet" : "rien"; veille(false); avise(); return true;
  })());
  const empreinte = () => L.cle ? sha(L.cle) : "";
  const relie = () => !!L.cle && !!L.u && L.u === envoiSite();
  const veut = () => { if (!L.veut) { L.veut = 1; ecris(); } };      // on l'installe depuis la fenêtre « Réservations », peut-être avant la première date à réserver
  const sert = () => relie() || !!L.veut || Agd.lis().evs.some(e => (e.resa || {}).m === "site" || e.dates.some(x => (x.resa || {}).m === "site"));      // le site tient des réservations : le script a besoin de leur part

  /* ---------- lui parler ---------- */
  async function parle(u, corps, ms) {
    const arret = new AbortController(), t = setTimeout(() => arret.abort(), ms || 45000);
    try {
      const r = await fetch(corps ? u : u + "?resa=places", corps ? { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ resa: Object.assign({ cle: L.cle }, corps) }), signal: arret.signal } : { signal: arret.signal }), q = await r.text();
      try { return JSON.parse(q); } catch (e) { return { ok: false, brut: q.slice(0, 200) }; }
    } finally { clearTimeout(t); }
  }
  async function appelle(corps) {     // ce que resa-coeur.js envoie : les changements, et la liste en retour
    if (corps.dates) corps.dates.t = L.t || 0;
    const r = await parle(envoiSite(), corps); if (r && r.erreur === "cle") { L.u = ""; ecris(); met("cle"); } return r;
  }
  const casse = () => typeof navigator !== "undefined" && navigator.onLine === false ? "hors" : "muet";
  async function verifie() {          // où en est-on : le script est-il là, a-t-il les réservations, connaît-il cet ordinateur ?
    await prete(); const u = envoiSite(); if (!u) return met("rien"); if (E.k === "attente") return "attente"; met("attente"); let r;
    try { r = await parle(u, null, 30000); } catch (e) { return met(relie() ? "relie" : casse()); }
    if (!r || r.brut != null) return met(relie() ? "relie" : "muet");
    if (!r.ok || r.service || !r.d) { if (relie()) { L.u = ""; ecris(); } return met("vieux"); }      // un script d'avant les réservations se présente, sans plus
    E.neuf = (+r.v || 0) < RESA_V;
    try { r = await parle(u, { f: "appareil" }); } catch (e) { return met(casse()); }
    return r && r.ok ? branchee(u, r.l) : met(r && r.erreur === "cle" ? "cle" : "muet");
  }
  function branchee(u, l) { const neuve = L.u !== u; L.u = u; ecris(); met("relie", { a: "", l: l || null }); if (neuve) Resa.oublieSync(); veille(ouverte_); Resa.synchro(); return "relie"; }
  async function demandeCode() { let r; try { r = await parle(envoiSite(), { f: "code" }); } catch (e) { return { ok: false, erreur: casse() }; } if (r && r.ok) { E.a = r.a || "?"; avise(); } return r || { ok: false }; }
  async function donneCode(c) {
    const nom = (/Mac/.test(navigator.platform || "") ? "Mac" : "Ordinateur") + ", " + Agd.jourLong(Agd.auj()); let r; try { r = await parle(envoiSite(), { f: "relie", code: c, nom }); } catch (e) { return { ok: false, erreur: casse() }; }
    if (r && r.ok && /^[0-9a-f]{32,64}$/.test(r.cle || "")) { L.cle = r.cle; branchee(envoiSite(), null); appareils(); } return r || { ok: false };
  }
  async function appareils(h) {       // la liste des appareils reliés ; h : celui qu'on enlève
    let r; try { r = await parle(envoiSite(), h ? { f: "appareil", a: "ote", h } : { f: "appareil" }); } catch (e) { return false; }
    if (!r || !r.ok) { if (r && r.erreur === "cle") { L.u = ""; ecris(); met("cle"); } return false; } E.l = r.l; avise(); return true;
  }
  async function porte(o) { try { return await parle(envoiSite(), Object.assign({ f: "appareil", a: "porte" }, o)); } catch (e) { return { ok: false, erreur: casse() }; } }      // une clé pour la billetterie d'un téléphone (resa-tel.js)
  function delie() { L.u = ""; ecris(); Resa.oublieSync(); met("cle", { a: "", l: null }); }      // cet ordinateur ne reçoit plus rien ; ce qu'il sait y reste

  /* ---------- le rythme : souvent quand la fenêtre est ouverte, rarement sinon (Google compte le temps) ---------- */
  let ouverte_ = false;
  function veille(ouverte) { ouverte_ = !!ouverte; Resa.veille(ouverte ? OUVERTE : FERMEE); }
  Agd.ecoute(quoi => { if (quoi === "relit") return; if (passe()) return; L.t = Date.now(); clearTimeout(garder); garder = setTimeout(ecris, 800); if (relie()) Resa.pousse(5000); });      // l'agenda a changé ici : le script l'apprend. Le plus récent des ordinateurs a raison
  /* les mails dessinés dans « Mails » (mails-modeles.js) partent avec le reste : le script n'attend pas que le site soit publié. Ceux qui n'y sont pas restent simples (resaSimple_) */
  let faits = { k: "", o: null };
  function modeles() {
    if (typeof mailsModeles !== "function") return null; const l = mailsModeles("resa").filter(m => /^resa-(?!change$)[a-z]+$/.test(m.id)), base = (fabriqueSite().adresse || reglagesSite().adresse || "").replace(/\/+$/, "") + "/", k = base + JSON.stringify(l.map(m => MailsModeles.duSite()[m.id])) + JSON.stringify(MailsModeles.identite() || "");
    if (k !== faits.k) { const o = {}; l.forEach(m => { const f = mailsFait(m.id); if (f) o[m.id.slice(5)] = { objet: f.objet, html: base.length > 1 ? f.html.split(MailsModeles.BASE).join(base) : f.html, texte: f.texte.split(MailsModeles.BASE).join(base) }; }); if (o.confirmation) o.change = o.confirmation; faits = { k, o }; }      // une réservation corrigée : le même billet, à jour (« resa-change » dit autre chose : la date elle-même a changé)
    return faits.o;
  }
  window.addEventListener("mails-change", () => { if (relie()) Resa.pousse(6000); });
  const passe = () => typeof jadis !== "undefined" && !!jadis;      // on regarde une version d'avant du site : son agenda n'est pas celui d'aujourd'hui
  Resa.branche({ relie: () => relie() && !passe(), appelle, donnees: ResaLiens.donnees, modeles });
  addEventListener("online", () => { if (relie()) Resa.synchro(); });
  (function depart() {                // l'appli ouverte, un instant après la page : les nouvelles réservations se comptent sur le bouton sans qu'on ouvre la fenêtre
    if (typeof doc === "undefined" || !doc || !doc.body) return void setTimeout(depart, 1500);
    setTimeout(() => prete().then(() => { if (relie()) Resa.synchro(); }).catch(() => {}), 3000);
  })();
  return { prete, empreinte, sha, relie, veut, sert, verifie, demandeCode, donneCode, appareils, porte, delie, veille, etat: () => E, ecoute: f => { ecoutes.add(f); return () => ecoutes.delete(f); } };
})();
