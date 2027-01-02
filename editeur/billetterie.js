/* Origami Atelier : la billetterie du soir, sur un téléphone ou une tablette. Une page à part, sans l'éditeur : les réservations (resa-coeur.js), le cadre
   (resa-cadre.js) et la billetterie elle-même (resa-porte.js), la même que dans l'appli.
   Elle s'ouvre par un lien que l'appli donne (resa-tel.js) : « #u=…&k=… », où u est l'adresse du script Google du site et k une clé qui ne vaut que pour
   quelques dates, et jusqu'à un jour donné. Ce qui suit le # ne part jamais sur le réseau ; il est gardé ici et ôté de l'adresse. Sans réseau, tout marche,
   et part dès qu'il revient ; la page elle-même reste dans le téléphone (billetterie-sw.js). La clé finie ou retirée, les noms s'effacent. */
"use strict";
const Billetterie = (() => {
  const CLE = "mep-billetterie", LIEN = "mep-billetterie-lien", RYTHME = 15000, FORME = /^\/(a\/macros\/[A-Za-z0-9.-]+\/|macros\/)s\/[\w-]{20,}\/exec$/;
  const $ = s => document.querySelector(s), R = $("#bt"), e_ = ResaCadre.e, s_ = n => n > 1 ? "s" : "";
  let L = null, jour = "", ecran = null, arret = "", garder = 0, bouge = Date.now();
  const lis = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, met = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const auj = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const attend = () => Resa.etat().attend, finie = () => { const f = Resa.etat().fin; return !!f && f < Date.now(); };

  /* ---------- le lien ---------- */
  function lisLien() {
    const h = new URLSearchParams(location.hash.slice(1)), u = h.get("u"), k = h.get("k"); let l = lis(LIEN);
    if (u || k) {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
      if (FORME.test(u || "") && /^[0-9a-f]{32,64}$/.test(k || "")) { if (l && l.u !== u) { met(CLE, null); charge(null); } else if (l && l.k !== k) Resa.oublieSync(); l = { u, k }; met(LIEN, l); arret = ""; } else if (!l) arret = "lien";
    }
    L = l;
  }
  async function appelle(corps) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 40000);
    try {
      const r = await fetch("https://script.google.com" + L.u, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ resa: Object.assign({ cle: L.k }, corps) }), signal: c.signal }), q = await r.text(); let o;
      try { o = JSON.parse(q); } catch (e) { return { ok: false, brut: q.slice(0, 200) }; } if (o.erreur === "cle") refusee(); return o;
    } finally { clearTimeout(t); }
  }
  function refusee() { arret = "fini"; if (!attend()) vide(); }      // ce qui n'a pas pu partir reste là : un nouveau lien l'emportera
  function vide() { clearTimeout(garder); garder = 0; met(CLE, null); charge(null); }
  const charge = o => { Resa.charge(o); };
  const garde = o => { garde.o = o; if (!garder) garder = setTimeout(ecris, 250); }, ecris = () => { clearTimeout(garder); garder = 0; if (garde.o) met(CLE, garde.o); garde.o = null; };

  /* ---------- peindre ---------- */
  const dates = () => Resa.dates().slice().sort((a, b) => (a.d + (a.h || "")) < (b.d + (b.h || "")) ? -1 : 1);
  function choisis() { const l = dates(); if (l.some(x => x.i === jour)) return; const a = auj(), x = l.find(y => y.d === a) || l.find(y => y.d > a) || l[l.length - 1]; jour = x ? x.i : ""; }
  function etat() {
    const e = Resa.etat(), n = e.attend, k = `${n} changement${s_(n)}`; if (e.souci === "hors" || navigator.onLine === false) return ["hors", n ? `Sans réseau : ${k} à envoyer` : "Sans réseau : tout marche quand même"];
    if (e.souci && e.souci !== "cle") return ["hors", n ? `Google ne répond pas : ${k} à envoyer` : "Google ne répond pas, nouvel essai bientôt"]; if (!e.t) return ["va", "Ouverture…"]; return n ? ["va", "Envoi…"] : ["", "À jour"];
  }
  function page() {                   // ce qu'on montre quand il n'y a pas de billetterie à montrer
    const n = attend(), p = (t, x, b) => `<div class="bt-page"><h1>${t}</h1>${x.map(y => `<p>${y}</p>`).join("")}${b || ""}</div>`;
    if (arret === "fini") return p("Ce téléphone n'est plus relié", n ? [`${n} changement${s_(n)} n'${n > 1 ? "ont" : "a"} pas pu partir. Ouvrir un nouveau code dans Origami Atelier (Réservations, Billetterie, « Sur un téléphone ») et le scanner ici : ${n > 1 ? "ils partiront" : "il partira"}.`] : ["Le lien a fait son temps, ou il a été retiré. Les noms sont effacés de ce téléphone.", "Pour recommencer : dans Origami Atelier, Réservations, Billetterie, « Sur un téléphone »."]);
    if (!L) return p("Billetterie", [arret === "lien" ? "Ce lien n'est pas complet : il vaut mieux scanner le code." : "Cette page s'ouvre en scannant le code que donne Origami Atelier : Réservations, Billetterie, « Sur un téléphone »."]);
    if (!Resa.etat().t) { const [c] = etat(); return p(c === "hors" ? "Pas de réseau" : "Ouverture…", [c === "hors" ? "La première fois, il en faut un pour recevoir les réservations. Ensuite, la billetterie marche sans." : "Les réservations arrivent."]); }
    return dates().length ? "" : p("Aucune date", ["Ce lien ne donne plus aucune date. Elles ont peut-être été retirées de l'agenda."]);
  }
  let montee = false;
  const K = ResaCadre(document.body, { ou: "#bt", pied: haut, pop: () => "", peint() {
    if (finie() && !arret) refusee(); choisis(); const v = page(), z = $(".bt-z"); haut();
    if (v) { if (montee) { ResaPorte.quitte(); montee = false; } K.pose(z, v); return; }
    if (!montee) { z.__h = null; montee = true; ResaPorte.monte(K, z, { jour: () => jour, va: id => { jour = id; met("mep-billetterie-jour", id); K.repeint(); }, dates }); } else ResaPorte.peint();
  } });
  function haut() {                   // l'état, ou ce qui vient d'être fait
    const e = etat(), h = $(".bt-haut"), mot = K.motHtml(); h.classList.toggle("dit", !!mot); K.pose(h, page() && !Resa.etat().t && !mot ? "" : `${mot ? `<div class="bt-e point ${e[0]}" title="${e_(e[1])}"><i></i></div>${mot}` : `<div class="bt-e ${e[0]}"><i></i><span>${e_(e[1])}</span></div>`}${/"annule"/.test(mot) ? "" : `<button data-a="annule" aria-label="Annuler"${Resa.peutAnnuler() ? "" : " disabled"}>↶</button>`}<button data-a="clair" aria-label="Clair ou sombre">${document.documentElement.classList.contains("rp-jour") ? "☾" : "☀"}</button><button data-a="menu" aria-label="Plus">⋯</button>`);
  }
  function dis(r, sens) { K.parle(r ? (sens === "Annulé" && r.retour) || `${sens} : ${r.t.replace(/^./, c => c.toLowerCase())}` : "Rien à annuler"); K.repeint(); }
  const G = {
    annule: () => { const r = Resa.annule(); dis(r, "Annulé"); }, refait: () => { const r = Resa.refait(); dis(r, "Rétabli"); }, clair: () => { clair(!document.documentElement.classList.contains("rp-jour"), true); K.repeint(); },
    menu: b => { const e = Resa.etat(), f = e.fin ? new Date(e.fin) : null; K.ouvrePop({ t: "menu", droite: true, l: [{ titre: [e.nom || "Ce téléphone", f ? "jusqu'au " + f.toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" }) : ""].filter(Boolean).join(", ") }, { t: "Actualiser", f: () => Resa.synchro() }, { t: "Rétablir", f: G.refait, non: !Resa.peutRefaire() }, { t: "Effacer les noms de ce téléphone", s: "la billetterie s'y ferme", f: () => { if (attend()) return K.parle(`Des changements ne sont pas encore partis : ${attend()}`, [["Effacer quand même", "efface"]]); G.efface(); } }] }, b); },
    efface: () => { vide(); met(LIEN, null); met("mep-billetterie-jour", null); L = null; arret = ""; K.parle(""); K.repeint(); },
  };
  R.addEventListener("click", ev => { const b = ev.target.closest("[data-a],[data-menu]"); if (!b || b.disabled) return; if (b.dataset.menu != null) { const x = K.pop && K.pop.l[+b.dataset.menu]; K.fermePop(); if (x && x.f) x.f(); return; } if (G[b.dataset.a]) G[b.dataset.a](b); else ResaPorte.geste(b.dataset.a, b); });
  const doigt = matchMedia("(pointer:coarse)");
  R.addEventListener("keydown", ev => {
    const fait = fn => { ev.preventDefault(); fn(); }; if (K.pop && ev.key === "Escape") return fait(K.fermePop); if (ev.key === "Enter" && doigt.matches && ev.target.tagName === "INPUT") return fait(() => ev.target.blur());      // « OK » du clavier du téléphone le referme : c'est le doigt qui choisit
    if ((ev.metaKey || ev.ctrlKey) && /^z$/i.test(ev.key)) return fait(ev.shiftKey ? G.refait : G.annule); if (montee) ResaPorte.touche(ev, fait);
  });
  function clair(v, garde_) { document.documentElement.classList.toggle("rp-jour", v); $("meta[name=theme-color]").content = v ? "#ffffff" : "#0b0a10"; if (garde_) met("mep-billetterie-clair", v ? 1 : 0); }

  /* ---------- le rythme, et l'écran qui ne s'éteint pas ---------- */
  const la = () => document.visibilityState === "visible" && Date.now() - bouge < 3 * 3600000, synchro = () => { if (L && !arret) Resa.synchro(); };
  async function veille() { if (ecran || !navigator.wakeLock || !L || !la()) return; try { ecran = await navigator.wakeLock.request("screen"); ecran.addEventListener("release", () => { ecran = null; }); } catch (e) {} }
  setInterval(() => { if (la()) synchro(); }, RYTHME); setInterval(() => { if (L && finie() && !arret) K.repeint(); }, 60000);
  ["pointerdown", "keydown"].forEach(n => addEventListener(n, () => { bouge = Date.now(); veille(); }, true));
  addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { bouge = Date.now(); synchro(); veille(); K.repeint(); } else ecris(); }); addEventListener("pagehide", ecris);
  addEventListener("online", () => { synchro(); K.repeint(); }); addEventListener("offline", () => K.repeint()); addEventListener("hashchange", () => { lisLien(); K.repeint(); synchro(); });
  Resa.branche({ relie: () => !!L && !arret, appelle, garde }); Resa.ecoute(q => { if (q && q.rates && q.rates.length) K.parle("Un changement a été refusé par le script : la liste est celle de l'ordinateur"); K.repeint(); });

  /* ---------- partir ---------- */
  const c0 = lis("mep-billetterie-clair"); clair(c0 == null ? false : !!c0); charge(lis(CLE)); jour = lis("mep-billetterie-jour") || ""; { const x = Resa.date(jour); if (!x || x.d !== auj()) jour = ""; }      // elle s'ouvre sur la date du jour
  lisLien(); K.repeint(); synchro(); veille();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || /^(localhost|127\.)/.test(location.hostname))) navigator.serviceWorker.register("billetterie-sw.js", { scope: "billetterie.html" }).then(() => navigator.serviceWorker.ready).then(r => { const l = [location.pathname + location.search].concat(performance.getEntriesByType("resource").map(x => x.name).filter(x => x.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(x))); r.active.postMessage({ garde: [...new Set(l)] }); }).catch(() => {});
  return { K, ecris, lien: () => L };
})();
