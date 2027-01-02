/* Origami Atelier : ouvrir la billetterie du soir sur un téléphone (billetterie.html), depuis la fenêtre « Réservations ». Un panneau à droite de la billetterie
   (resa-porte.js) : choisir ce que le téléphone verra, donner un code à scanner, et la liste des téléphones, pour en retirer un.
   Le code est un lien avec une clé tirée par le script Google : elle ne vaut que pour ces dates, jusqu'au lendemain de la dernière. Elle n'est montrée
   qu'une fois, et n'est notée nulle part. */
"use strict";
const ResaTel = (() => {
  const e_ = ResaCadre.e, s_ = n => n > 1 ? "s" : "", ENLIGNE = "https://sevanegu-pixel.github.io/site-origami/apercu/editeur/billetterie.html";
  let K = null, O = null, code = null, va = false; const V = { portee: "date", nom: "" };
  const page = () => !/^https?:$/.test(location.protocol) ? ENLIGNE : new URL("billetterie.html", location.href.split(/[?#]/)[0]).href;      // dans l'appli Mac, l'éditeur vit dans l'ordinateur : le téléphone prend la page en ligne
  const aVenir = () => Resa.dates().filter(x => x.d && !ResaLiens.passee(x));
  function portees() {                // ce que le téléphone peut voir : cette date, toutes celles du spectacle, toutes
    const x = Resa.date(O.jour()); if (!x) return []; const l = aVenir(), ev = l.filter(y => y.ev && y.ev === x.ev), tenues = l.filter(y => y.site || y.cap || y.tf || Resa.deDate(y.i).length);
    return [["date", "Cette date", [x]]].concat(ev.length > 1 ? [["ev", `Les ${ev.length} dates`, ev]] : [], tenues.length > Math.max(1, ev.length) ? [["tout", `Tout (${Math.min(40, tenues.length)})`, tenues.slice(0, 40)]] : []);
  }
  const portee = () => { const l = portees(); return l.find(y => y[0] === V.portee) || l[0]; };
  const fin = l => { const d = new Date(l.map(x => x.d2 || x.d).sort().pop() + "T12:00:00"); d.setDate(d.getDate() + 1); return Math.max(d.getTime(), Date.now() + 43200000); };
  const jourDit = t => new Date(t).toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" });
  function dessin(t) {
    if (typeof qrcode !== "function") return ""; const q = qrcode(0, "L"); q.addData(t); q.make(); const n = q.getModuleCount(); let p = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x + 3} ${y + 3}h1v1h-1z`;
    return `<svg class="rp-qr" viewBox="0 0 ${n + 6} ${n + 6}" role="img" aria-label="Le code à scanner" shape-rendering="crispEdges"><path d="M0 0h${n + 6}v${n + 6}H0z" style="fill:#fff"/><path d="${p}" style="fill:#000"/></svg>`;
  }
  function html() {
    const r = ResaRelie.etat(), tel = (r.l || []).filter(y => y.porte), haut = `<div class="rp-vt"><b>Sur un téléphone</b><small></small><button class="rp-x tjs" data-a="p-volet" data-v="" aria-label="Fermer">✕</button></div>`;
    if (!ResaRelie.relie()) return `${haut}<p class="rp-sous">La même billetterie, sur un téléphone ou une tablette à l'entrée : la liste est à jour des deux côtés, et marche aussi sans réseau.</p><p class="rp-sous">Il faut d'abord relier le script Google du site, qui fait le lien entre les deux.</p><button class="rp-vend fort" data-a="s-google">Le relier…</button>`;
    const l = portees(), c = portee(); let h = haut;
    if (code) h += `${dessin(code.lien)}<p class="rp-sous rp-clair">Le viser avec l'appareil photo du téléphone, puis toucher le lien.</p><div class="rp-gestes un"><button data-a="t-copie">Copier le lien</button><a href="${e_(code.lien)}" target="_blank" rel="noopener">L'ouvrir ici</a></div><p class="rp-sous">${e_(code.nom)} : ${code.n > 1 ? `${code.n} dates` : "une date"}, jusqu'au ${e_(jourDit(code.fin))}. Qui a ce lien voit les noms et les numéros : le donner seulement à la personne qui tient l'entrée.</p><button data-a="t-autre">Un autre téléphone</button>`;
    else if (c) h += `<p class="rp-sous">La liste est à jour des deux côtés, et marche aussi sans réseau.</p>${l.length > 1 ? `<div class="rp-f rp-port">${l.map(y => `<button data-a="t-portee" data-v="${y[0]}"${y[0] === c[0] ? ' class="on"' : ""} aria-pressed="${y[0] === c[0]}">${e_(y[1])}</button>`).join("")}</div>` : ""}<label class="rp-q rp-nomtel"><input type="text" data-champ="t-nom" value="${e_(V.nom)}" placeholder="À qui est-il ? (facultatif)" aria-label="À qui est ce téléphone" autocomplete="off"></label><button class="rp-vend fort" data-a="t-code"${va ? " disabled" : ""}>${va ? "Un instant…" : "Faire le code"}</button>`;
    if (tel.length) h += `<h4>Téléphone${s_(tel.length)} relié${s_(tel.length)}</h4>${tel.map(y => `<div class="rp-r"><span>${e_(y.nom)}<small>jusqu'au ${e_(new Date(y.fin).toLocaleDateString("fr-CH", { day: "numeric", month: "long" }))}</small></span><button data-a="t-ote" data-h="${e_(y.h)}" title="Ce téléphone ne verra plus rien">Retirer</button></div>`).join("")}`;
    return h;
  }
  async function fais() {
    const c = portee(); if (!c || va) return; va = true; K.repeint(); const l = c[2], f = fin(l), nom = V.nom.trim() || `Billetterie, ${ResaPorte.quand(l[0], true)}`;
    await Resa.synchro(); const r = await ResaRelie.porte({ nom, d: l.map(x => x.i), fin: f }); va = false; if (!K) return;
    if (r && r.ok && r.cle) { code = { fin: r.fin || f, lien: `${page()}#u=${envoiSite().replace(/^https:\/\/script\.google\.com/, "")}&k=${r.cle}`, nom, n: l.length }; V.nom = ""; ResaRelie.appareils(); } else K.parle(r && r.erreur === "hors" ? "Pas de connexion : le code se fait avec du réseau" : "Le script Google ne répond pas. Réessayer dans un instant"); K.repeint();
  }
  const G = {
    "t-portee": b => { V.portee = b.dataset.v; K.repeint(); }, "t-code": fais, "t-autre": () => { code = null; K.repeint(); }, "t-copie": async () => K.parle(await ResaCadre.copie(code.lien, K.r) ? "Lien copié" : "La copie n'a pas marché"),
    "t-ote": b => { const y = (ResaRelie.etat().l || []).find(z => z.h === b.dataset.h); ResaRelie.appareils(b.dataset.h).then(ok => { if (!K) return; if (ok && code && y && y.nom === code.nom) code = null; K.parle(ok ? `${y ? y.nom : "Ce téléphone"} ne voit plus rien` : "Le script ne répond pas"); K.repeint(); }); },
  };
  return { nom: "Sur un téléphone", html, monte: (k, o) => { K = k; O = o; code = null; va = false; }, quitte: () => { K = null; code = null; }, ouvre: () => { code = null; if (ResaRelie.relie()) ResaRelie.appareils(); },
    geste: (a, b) => { if (!G[a]) return false; G[a](b); return true; }, ecrit: (c, v) => { if (c === "t-nom") V.nom = v; }, lien: () => code && code.lien };
})();
