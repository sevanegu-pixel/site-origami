/* Origami Atelier : un mail tel qu'il voyage (RFC 5322 et MIME), fabriqué ici : pour l'enregistrer dans un fichier .eml qu'une messagerie ouvre, ou pour
   le confier à Gmail (mails-porte.js). Et l'inverse pour les gens : lire des adresses tapées, collées, ou les colonnes d'un tableur. Rien ne touche à
   l'écran : ce fichier s'essaie aussi hors du navigateur (outils/essai-mails.js). */
"use strict";
const MailsMime = (() => {
  const octets = s => new TextEncoder().encode(String(s)), FIN = "\r\n";
  function base64(u8) { let r = ""; for (let i = 0; i < u8.length; i += 0x8000) r += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(r); }
  const base64url = s => base64(octets(s)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const coupe76 = s => (s.match(/.{1,76}/g) || [""]).join(FIN);
  function quoted(t) {                // « quoted-printable » : le texte reste lisible dans la source, et les filtres contre les indésirables le préfèrent au base64
    return String(t).replace(/\r\n?/g, "\n").split("\n").map(l => {
      const u = octets(l), L = []; let r = "";
      const pose = x => { if (r.length + x.length > 75) { L.push(r + "="); r = ""; } r += x; };
      u.forEach((c, i) => pose((c >= 33 && c <= 126 && c !== 61) || ((c === 32 || c === 9) && i < u.length - 1) ? String.fromCharCode(c) : "=" + c.toString(16).toUpperCase().padStart(2, "0")));
      L.push(r); return L.join(FIN);
    }).join(FIN);
  }
  function entete(t) {                // un en-tête avec des accents : des morceaux courts, sans jamais couper une lettre en deux
    t = String(t == null ? "" : t).replace(/[\r\n]+/g, " ").trim(); if (/^[\x20-\x7e]*$/.test(t)) return t;
    const L = []; let m = ""; for (const c of t) { if (octets(m + c).length > 42) { L.push(m); m = ""; } m += c; } if (m) L.push(m);
    return L.map(x => `=?UTF-8?B?${base64(octets(x))}?=`).join(FIN + " ");
  }
  const personne = p => { if (typeof p === "string") p = { email: p }; const e = String(p.email || p.a || "").replace(/[\r\n<>]/g, "").trim(), n = String(p.nom_entier || p.nomEntier || [p.prenom, p.nom].filter(Boolean).join(" ")).replace(/[\r\n"\\]/g, " ").trim(); return n ? `${/^[\x20-\x7e]*$/.test(n) ? `"${n}"` : entete(n)} <${e}>` : e; };
  const liste = l => [].concat(l || []).filter(Boolean).map(personne).join("," + FIN + " ");
  let tirage = 0; const limite = () => `=_origami_${Date.now().toString(36)}_${(++tirage).toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  const nomDe = n => { n = String(n || "fichier").replace(/[\r\n"\\/]/g, "_"); return /^[\x20-\x7e]*$/.test(n) ? `"${n}"` : `"${entete(n).replace(/\r\n /g, "")}"`; }, nomLong = n => `UTF-8''${encodeURIComponent(String(n || "fichier")).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase())}`;
  const partie = (tetes, corps) => tetes.join(FIN) + FIN + FIN + corps + FIN;
  const melange = (sorte, l, plus) => { const b = limite(); return partie([`Content-Type: multipart/${sorte}; ${plus || ""}boundary="${b}"`], l.map(x => `--${b}${FIN}${x}`).join("") + `--${b}--`); };
  const donnee = p => coupe76(p.base64 || base64(p.octets || new Uint8Array()));

  /* o : { de, a, cc, cci, repondre, objet, html, texte, images: [{ cid, nom, type, base64 | octets }], pieces: [{ nom, type, base64 | octets }], tetes: { "In-Reply-To": … }, brouillon } */
  function ecrit(o) {
    const texte = partie(["Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: quoted-printable"], quoted(o.texte || "")), html = o.html ? partie(["Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: quoted-printable"], quoted(o.html)) : "";
    let corps = html ? melange("alternative", [texte, html]) : texte;
    if ((o.images || []).length) corps = melange("related", [corps].concat(o.images.map(i => partie([`Content-Type: ${i.type || "image/jpeg"}; name=${nomDe(i.nom)}`, "Content-Transfer-Encoding: base64", `Content-ID: <${i.cid}>`, `Content-Disposition: inline; filename=${nomDe(i.nom)}`], donnee(i)))), 'type="multipart/alternative"; ');
    if ((o.pieces || []).length) corps = melange("mixed", [corps].concat(o.pieces.map(p => partie([`Content-Type: ${p.type || "application/octet-stream"}; name=${nomDe(p.nom)}`, "Content-Transfer-Encoding: base64", `Content-Disposition: attachment; filename=${nomDe(p.nom)}; filename*=${nomLong(p.nom)}`], donnee(p)))));
    const t = [o.de && `From: ${personne(o.de)}`, o.a && `To: ${liste(o.a)}`, (o.cc || []).length && `Cc: ${liste(o.cc)}`, (o.cci || []).length && `Bcc: ${liste(o.cci)}`, o.repondre && `Reply-To: ${personne(o.repondre)}`, `Subject: ${entete(o.objet)}`, o.date !== false && `Date: ${new Date(o.date || Date.now()).toUTCString().replace("GMT", "+0000")}`, "MIME-Version: 1.0", o.brouillon && "X-Unsent: 1"].concat(Object.entries(o.tetes || {}).filter(x => x[1]).map(([k, v]) => `${k}: ${String(v).replace(/[\r\n]+/g, " ")}`)).filter(Boolean);
    return t.join(FIN) + FIN + corps;
  }

  /* ---------- les gens ---------- */
  const MAIL = /[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9À-ÿ](?:[A-Za-z0-9À-ÿ.-]*[A-Za-z0-9À-ÿ])?\.[A-Za-z]{2,}/, SEUL = new RegExp("^" + MAIL.source + "$");
  const valide = e => SEUL.test(String(e || "").trim()) && !/\.\.|^\.|\.@/.test(e), cle = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const majuscule = n => n.replace(/(^|[\s'-])(\p{L})(\p{L}*)/gu, (t, a, b, c) => a + b.toUpperCase() + c.toLowerCase());
  function coupeNom(t) {              // « Camille Dupont », « DUPONT Camille », « Dupont, Camille » → { prenom, nom }
    t = String(t || "").replace(/["<>()\[\]]/g, " ").replace(/^[\s,;:'–-]+|[\s,;:–-]+$/g, "").replace(/\s+/g, " ").trim(); if (!t || /@/.test(t)) return { prenom: "", nom: "" };
    const v = /^([^,]+),\s*([^,]+)$/.exec(t); if (v) return { prenom: v[2], nom: v[1] };
    const m = t.split(" "), haut = x => x.length > 1 && x === x.toUpperCase() && /\p{L}{2}/u.test(x); if (m.length < 2) return { prenom: haut(t) ? majuscule(t) : t, nom: "" };
    const H = m.filter(haut); if (H.length && H.length < m.length) return { prenom: m.filter(x => !haut(x)).join(" "), nom: majuscule(H.join(" ")) };
    if (H.length === m.length) return { prenom: majuscule(m[0]), nom: majuscule(m.slice(1).join(" ")) };
    return { prenom: m[0], nom: m.slice(1).join(" ") };
  }
  function tableau(t, sep) {          // un texte en colonnes, guillemets compris → des lignes de cases
    const L = []; let l = [], c = "", dans = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (dans) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else dans = false; } else c += x; } else if (x === '"' && !c) dans = true; else if (x === sep) { l.push(c); c = ""; } else if (x === "\n") { l.push(c); L.push(l); l = []; c = ""; } else if (x !== "\r") c += x; }
    l.push(c); L.push(l); return L.map(y => y.map(z => z.trim())).filter(y => y.some(Boolean));
  }
  const SAIT = { email: /^(e_?mail|mail|courriel|adresse_(e_?)?mail|adresse_de_messagerie|adresse_electronique|email_address|address)/, prenom: /^(prenom|first_?name|given_?name)/, nom: /^(nom|last_?name|family_?name|surname)(_de_famille)?$/, entier: /^(nom_complet|nom_(et|&)?_?prenom|prenom_(et_)?nom|full_?name|name|contact|personne|qui)$/ };
  function enColonnes(t) {            // les lignes d'un tableur ou d'un fichier .csv : chaque colonne devient une variable ; rien si ce n'en est pas un
    const d = t.split(/\n/).slice(0, 6).join("\n"), sep = ["\t", ";", ","].find(s => tableau(d, s).filter(l => l.length > 1).length >= Math.min(2, d.split("\n").filter(x => x.trim()).length)); if (!sep) return null;
    const L = tableau(t, sep); if (L.length < 2) return null; const tete = L[0].some(c => MAIL.test(c)) ? null : L[0], corps = tete ? L.slice(1) : L, n = Math.max(...L.map(l => l.length));
    let ou = -1, mieux = 0; for (let i = 0; i < n; i++) { const k = corps.filter(l => MAIL.test(l[i] || "")).length; if (k > mieux) { mieux = k; ou = i; } } if (ou < 0 || mieux < corps.length * 0.4) return null;
    if (!tete && corps.some(l => l.filter(c => MAIL.test(c)).length > 1)) return null;      // une simple liste d'adresses, séparées par des virgules
    const noms = Array.from({ length: n }, (_, i) => cle(tete && tete[i]));
    return corps.map(l => {
      const e = MAIL.exec(l[ou] || ""); if (!e) return null; const p = { email: e[0], prenom: "", nom: "", valeurs: {} };
      l.forEach((c, i) => { const k = noms[i]; if (i === ou || !c) return; if (!k) { if (!p.prenom && !p.nom && /^[\p{L}' .-]{2,}$/u.test(c)) Object.assign(p, coupeNom(c)); return; } if (SAIT.prenom.test(k)) p.prenom = c; else if (SAIT.nom.test(k)) p.nom = c; else if (SAIT.entier.test(k)) { const x = coupeNom(c); p.prenom = p.prenom || x.prenom; p.nom = p.nom || x.nom; } else p.valeurs[k] = c; });
      if (!p.prenom && p.nom && tete && !noms.some(k => SAIT.prenom.test(k))) Object.assign(p, coupeNom(p.nom));      // une seule colonne « Nom », avec le prénom dedans
      return p;
    }).filter(Boolean);
  }
  function gens(texte) {              // tout ce qui ressemble à des adresses : « a@b.ch », « Camille Dupont <a@b.ch>, … », une ligne par personne, un tableau
    const t = String(texte || "").replace(/\u00a0/g, " ").replace(/mailto:/gi, ""), l = /[\t;,]/.test(t) && /\n/.test(t.trim()) ? enColonnes(t.trim()) : null, r = l || [], vus = new Set();
    if (!l) { let i = 0; const R = new RegExp(MAIL.source, "g"); let m; while ((m = R.exec(t))) { const avant = t.slice(i, m.index).split(/[,;\n>]/).pop().replace(/[<(]\s*$/, ""); r.push(Object.assign({ email: m[0], valeurs: {} }, coupeNom(avant))); i = R.lastIndex; } }
    return r.filter(p => { p.email = p.email.replace(/^['.]+|[.']+$/g, ""); const k = p.email.toLowerCase(); if (!valide(p.email) || vus.has(k)) return false; vus.add(k); return true; });
  }
  /* Un message d'un formulaire du site porte d'ordinaire le nom de la personne au bout de son objet, où le script de la boîte le prend. Mais un objet choisi dans le formulaire (« Inscription : Atelier clown »)
     finit par autre chose : le nom n'est gardé que si les réponses le confirment (« Nom : … », « Votre prénom : … »), sinon c'est l'adresse, qui ne trompe pas. entier : le message en entier, pas son début. */
  function nomSite(nom, email, texte, entier) {
    const p = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim(), n = p(nom), t = " " + p(texte), ECHAP = /[.*+?^${}()|[\]\\]/g; if (!n || !email || n === p(email)) return nom;
    const mot = "[^a-z](?:prenoms?|noms?|name)(?![a-z])"; if (new RegExp(mot + "(?:[^:]{0,24}:| complet| de famille| et (?:pre)?noms?)? ?" + n.split(" ")[0].replace(ECHAP, "\\$&")).test(t)) return nom;
    return !entier && t.length > 150 && !new RegExp(mot).test(t) && !t.includes(n) ? nom : email;      // un début de message qui ne montre ni nom ni réponse pareille ne dit rien
  }

  return { ecrit, entete, quoted, base64, base64url, octets, personne, gens, valide, coupeNom, cle, nomSite };
})();
if (typeof module !== "undefined") module.exports = { MailsMime };
