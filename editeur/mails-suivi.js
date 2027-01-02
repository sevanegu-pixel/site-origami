/* Origami Atelier : ce que deviennent les envois à plusieurs (mails-envois.js). Chaque envoi se note ici, sur l'ordinateur, avec les gens à qui il est parti ;
   les réponses se reconnaissent toutes seules, dans la conversation ou à côté, les adresses refusées aussi. De là, on relance ceux qui n'ont rien dit.
     debut({ b, id, modele: { id, nom }, objet, valeurs, quand, relance }) → { id, note(gens, resultats) }      un envoi commence, puis ses mails partent par lots
     liste(), un(id), bilan(x), verifie(b, { ids, force }), oublie(x), duLot(b, lot, programmes)
     ecran({ W, LIT, dit, lis(b, fil), plusieurs(x), vide(), pose(x), couleur(b) }) → { rang(x, choisi), montre(x), gestes }      ce qu'en montre la boîte mail
   Un envoi : { id, b, quand, modele, objet, valeurs, gens: [{ email, prenom, nom, valeurs, etat, erreur, fil, quand, envoi, rep, rel, mid, sujet }] }
   etat : prog (programmé), ok, flou (peut-être parti), mal (pas parti), annule ; rep : { date, extrait, fil, auto (une absence), refus (pas arrivé) } ;
   rel : les relances, [{ quand, etat, envoi, fil }], où « inutile » veut dire que la personne avait répondu avant. */
"use strict";
const MailsSuivi = (() => {
  const P = MailsPorte, LE = MailsLecture, EC = MailsEcran, MX = MailsMime, T = EC.trait, JOUR = 864e5, VIE = 150 * JOUR, LOT = 60;
  const nb = (n, un, des) => `${n} ${n > 1 ? des : un}`, nomDe = g => [g.prenom, g.nom].filter(Boolean).join(" ") || g.email;
  let L = [], lu = null;
  const tri = () => L.sort((x, y) => y.quand - x.quand), charge = () => lu || (lu = P.envois.lis().then(l => { L = l; tri(); })), liste = () => L.slice(), un = id => L.find(x => x.id === id) || null;
  async function garde(x) { await charge(); if (!L.includes(x)) L.push(x); tri(); await P.envois.garde(x); }
  async function oublie(x) { L = L.filter(y => y !== x); await P.envois.ote(x); }

  /* ---------- noter ---------- */
  async function debut(o) {
    await charge(); const R = o.relance ? un(o.relance) : null, x = R || un(o.id) || { id: o.id || nouvelId(), b: o.b, quand: o.quand || Date.now(), cree: Date.now(), modele: o.modele, objet: o.objet, valeurs: o.valeurs || {}, gens: [] }, la = o.quand || 0;
    return { id: x.id, note: (l, r) => {
      l.forEach((p, i) => {
        const y = r[i] || { ok: null }, etat = y.ok ? la ? "prog" : "ok" : y.ok === null ? "flou" : "mal", mail = String(p.email).toLowerCase(); let g = x.gens.find(z => z.email.toLowerCase() === mail);
        if (R) { if (g && etat !== "mal") (g.rel = g.rel || []).push({ quand: la || Date.now(), etat, envoi: y.envoi || "", fil: y.fil || g.fil }); return; }
        if (!g) x.gens.push(g = { email: p.email }); Object.assign(g, { prenom: p.prenom || "", nom: p.nom || "", valeurs: p.valeurs || {}, etat, erreur: y.erreur || "", fil: y.fil || "", envoi: y.envoi || "", quand: la || Date.now() }); delete g.rep;
      });
      return garde(x);
    } };
  }
  /* Un envoi programmé depuis un autre ordinateur : ici, on n'en sait que ce que Gmail garde. l : les envois programmés de ce lot */
  async function duLot(b, lot, l) { await charge(); let x = un(lot); if (x) return x; x = { id: lot, b, quand: Math.min(...l.map(y => y.quand)), cree: l[0].cree, modele: null, objet: l[0].objet || "", valeurs: {}, gens: l.map(y => Object.assign({ email: y.a, prenom: "", nom: "", valeurs: {}, fil: y.fil, envoi: y.id, quand: y.quand }, { etat: { attend: "prog", parti: "ok", rate: "mal" }[y.etat] || "annule" })) }; await garde(x); return x; }

  /* ---------- où en est chacun ---------- */
  const parti = g => g.etat === "ok" || g.etat === "flou", repondu = g => !!g.rep && !g.rep.auto && !g.rep.refus, refuse = g => !!g.rep && !!g.rep.refus, sans = g => parti(g) && !repondu(g) && !refuse(g), prevue = g => (g.rel || []).some(r => r.etat === "prog");
  const SORTES = { tous: ["Tous", () => true], rep: ["Ont répondu", repondu], sans: ["Sans réponse", sans], refus: ["Adresse refusée", refuse], mal: ["Pas partis", g => g.etat === "mal"], prog: ["À venir", g => g.etat === "prog"], annule: ["Annulés", g => g.etat === "annule"] };
  const bilan = x => Object.fromEntries(Object.entries(SORTES).map(([k, [, f]]) => [k, x.gens.filter(f).length]));
  function resume(x) { const B = bilan(x), n = B.tous - B.prog - B.mal - B.annule; return B.prog === B.tous ? `Partira ${LE.longue(x.quand)}` : [B.prog && nb(B.prog, "à venir", "à venir"), n && (B.rep ? nb(B.rep, "réponse", "réponses") : "Pas encore de réponse"), B.rep && B.sans && `${B.sans} sans réponse`, B.refus && nb(B.refus, "adresse refusée", "adresses refusées"), B.mal && nb(B.mal, "pas parti", "pas partis"), B.annule && nb(B.annule, "annulé", "annulés")].filter(Boolean).join(", "); }

  /* ---------- regarder qui a répondu ---------- */
  const enCours = {};
  async function verifie(b, o) {      // o : { ids (les conversations qui ont bougé ; sinon toutes), x (cet envoi-là, réponses ou pas) } ; rend vrai si quelque chose a changé
    o = o || {}; await charge(); const t = Date.now(), X = L.filter(x => x.b === b && (x === o.x || (!o.x && x.quand > t - VIE))); if (!X.length || (enCours[b] && !o.x)) return false; enCours[b] = true; const bouges = new Set(); let prog = false;
    try {
      const attendus = X.flatMap(x => x.gens.flatMap(g => [g].concat(g.rel || []).filter(y => y.etat === "prog" && y.envoi && (o.x || y.quand < t + 60000)).map(y => [x, g, y])));
      if (attendus.length) {          // ceux qui étaient programmés
        const S = new Map((await P.appel(b, "programmes")).map(y => [y.id, y]));
        for (const [x, g, y] of attendus) { const s = S.get(y.envoi), av = y.etat + y.quand; if (s && s.etat === "attend") y.quand = s.quand; else if (s) { y.etat = { parti: "ok", inutile: "inutile" }[s.etat] || "mal"; if (s.fil) y.fil = s.fil; if (s.parti) y.quand = s.parti; if (y.etat === "mal") y.erreur = s.raison === "efface" ? "son brouillon a été effacé" : P.MOTS[s.raison] || s.dit || ""; } else y.etat = y.quand < t - 2.5 * JOUR ? "ok" : "annule"; if (av !== y.etat + y.quand) { bouges.add(x); prog = true; } }      // Gmail n'en garde la trace que trois jours : plus vieux, il est parti
      }
      const A = new Map(); X.forEach(x => x.gens.forEach(g => { if (sans(g)) [g.fil].concat((g.rel || []).filter(y => y.etat === "ok").map(y => y.fil)).filter(Boolean).forEach(f => { if (!o.ids || o.ids.includes(f)) { if (!A.has(f)) A.set(f, []); if (!A.get(f).some(z => z[1] === g)) A.get(f).push([x, g]); } }); }));
      const fils = [...A.keys()]; for (let i = 0; i < fils.length; i += LOT) for (const r of await P.appel(b, "reponses", fils.slice(i, i + LOT))) for (const [x, g] of A.get(r.fil) || []) {
        if (r.mid && r.fil === g.fil && g.mid !== r.mid) { g.mid = r.mid; g.sujet = r.objet; bouges.add(x); }
        const l = r.l.filter(y => y.date > g.quand - 60000), y = l.find(z => !z.auto && !z.refus) || l.find(z => z.refus) || l.find(z => z.auto); if (y && !(g.rep && g.rep.date === y.date)) { g.rep = { date: y.date, extrait: y.extrait, fil: r.fil, auto: y.auto, refus: y.refus }; bouges.add(x); }
      }
      P.vues.forEach((v, k) => { if (k.startsWith(b + "|")) v.fils.forEach(f => { if (f.email && !f.auto) X.forEach(x => x.gens.forEach(g => { if (sans(g) && g.email.toLowerCase() === f.email && f.date > g.quand && f.id !== g.fil && f.qui.some(q => q !== "Moi")) { g.rep = { date: f.date, extrait: f.extrait, fil: f.id }; bouges.add(x); } })); }); });      // une réponse écrite à part, dans un nouveau mail
      if (o.x) { o.x.vu = t; bouges.add(o.x); } for (const x of bouges) await garde(x); if (prog) P.sonde(b);
    } finally { enCours[b] = false; }
    return bouges.size > 0;
  }
  window.addEventListener("boites-change", ev => { const d = ev.detail; if (d.quoi === "comptes") L = L.filter(x => P.compte(x.b)); else if (d.quoi === "neuf" && d.b) verifie(d.b, d.perime ? {} : { ids: d.ids }).catch(e => { if (!e.code) console.warn(e); }); });

  /* ---------- à l'écran, dans la boîte mail ---------- */
  function ecran(o) {
    const { W, LIT, dit } = o; let filtre = "tous", ici = null;
    const rang = (x, oui) => `<div class="ml-fl${oui ? " on" : ""}" data-v="${esc(x.id)}" role="option" style="--b:${o.couleur(x.b)}"><i class="ml-av" style="background:#4b3fa0">${x.gens.length}</i><div><p><b>${esc(x.objet || "(sans objet)")}</b><time>${esc(LE.quand(x.quand))}</time></p><p class="o">${nb(x.gens.length, "personne", "personnes")}${x.modele && x.modele.nom ? `, avec « ${esc(x.modele.nom)} »` : ""}</p><p class="e"><span>${esc(resume(x))}</span></p></div></div>`;
    function ditDe(g) {               // ce qu'on sait de chacun : [une classe, des mots, une heure]
      const R = (g.rel || []).filter(r => r.etat !== "annule" && r.etat !== "inutile").pop(), rel = !R || repondu(g) || refuse(g) ? "" : R.etat === "prog" ? ` Relance prévue ${LE.longue(R.quand)}.` : ` Relance envoyée ${LE.longue(R.quand)}.`, j = Math.floor((Date.now() - g.quand) / JOUR);
      if (g.etat === "prog") return ["", `Partira ${LE.longue(g.quand)}`, 0]; if (g.etat === "annule") return ["", "Envoi annulé", 0]; if (g.etat === "mal") return ["mal", "Pas parti" + (g.erreur ? " : " + g.erreur : ""), 0];
      if (refuse(g)) return ["mal", "Cette adresse n'existe pas, ou refuse les mails", g.rep.date]; if (repondu(g)) return ["ok", g.rep.extrait || "A répondu", g.rep.date];
      return [g.etat === "flou" ? "flou" : "", (g.etat === "flou" ? "Peut-être parti : à vérifier dans « Envoyés »." : g.rep ? `Réponse automatique : ${g.rep.extrait}` : j < 1 ? "Parti, pas encore de réponse." : `Pas de réponse depuis ${nb(j, "jour", "jours")}.`) + rel, g.rep ? g.rep.date : 0];
    }
    function montre(x) {
      if (ici !== x) { ici = x; filtre = "tous"; LIT.scrollTop = 0; } const B = bilan(x), y = LIT.scrollTop, c = P.compte(x.b) || {}, relancables = x.gens.filter(g => sans(g) && !prevue(g)).length, prevues = x.gens.filter(prevue).length; if (!B[filtre]) filtre = "tous"; const G = x.gens.filter(SORTES[filtre][1]), fin = B.tous === B.prog;
      LIT.innerHTML = `<header class="ml-lt"><div class="ml-ge"><button type="button" data-a="revient" class="ml-revient" title="Revenir à la liste">${T("retour")}</button><button type="button" data-a="envoiRegarde" title="Regarder qui a répondu">${T("recharge")}</button><span></span><button type="button" data-a="envoiPlus" title="Plus">⋯</button></div><h2>${esc(x.objet || "(sans objet)")}</h2><p class="petit">${fin ? "Partira" : "Parti"} ${esc(LE.longue(x.quand))}${P.comptes().length > 1 ? `, depuis ${esc(c.email || "")}` : ""}${x.modele && x.modele.nom ? `, avec le modèle « ${esc(x.modele.nom)} »` : ""}</p></header>
        <div class="ml-tri ml-sortes">${Object.entries(SORTES).filter(([k]) => k === "tous" || (B[k] && B[k] < B.tous)).map(([k, [n]]) => `<button type="button" class="puce${filtre === k ? " on" : ""}" data-a="envoiSorte" data-s="${k}">${n} <b>${B[k]}</b></button>`).join("")}</div>
        ${relancables || B.prog || prevues ? `<div class="ml-faire">${relancables && !B.prog ? `<button type="button" class="fort" data-a="envoiRelance">${T("repond")} Relancer ${relancables > 1 ? `les ${relancables} sans réponse` : "la personne sans réponse"}…</button>` : ""}${B.prog ? `<button type="button" data-a="envoiHeure">Changer l'heure…</button><button type="button" data-a="envoiAnnule">${B.prog > 1 ? `Annuler les ${B.prog} envois` : "Annuler l'envoi"}</button>` : ""}${prevues ? `<button type="button" data-a="envoiSansRelance">${prevues > 1 ? `Annuler les ${prevues} relances prévues` : "Annuler la relance prévue"}</button>` : ""}</div>` : ""}
        <div class="ml-eux">${G.map(g => { const [k, t, q] = ditDe(g); return `<button type="button" class="ml-eu ${k}" data-a="envoiPersonne" data-i="${x.gens.indexOf(g)}"${g.fil || (g.rep && g.rep.fil) ? "" : " disabled"}><i class="ml-av" style="background:${LE.teinte(g.email)}">${esc(LE.initiales(nomDe(g)))}</i><span><b>${esc(nomDe(g))}${nomDe(g) === g.email ? "" : ` <small>${esc(g.email)}</small>`}</b><em>${esc(t)}</em></span>${q ? `<time>${esc(LE.quand(q))}</time>` : ""}</button>`; }).join("")}</div>`;
      LIT.scrollTop = y;
    }
    const surPlace = async f => { try { await f(); } catch (e) { dit(e.message); } };
    async function regarde(x, mot) { if (mot) dit("Un instant : qui a répondu ?", { ms: 20000 }); await verifie(x.b, { x }); W.querySelectorAll(":scope>.ml-mot").forEach(m => m.remove()); }
    async function relance() {
      const x = ici; await regarde(x, 1); const l = x.gens.filter(g => sans(g) && !prevue(g)); if (!l.length) return dit("Tout le monde a répondu : personne à relancer.");
      o.plusieurs({ a: l.map(g => ({ email: g.email, prenom: g.prenom, nom: g.nom, valeurs: g.valeurs, fil: g.fil, mid: g.mid, sujet: g.sujet })), valeurs: x.valeurs, modele: "relance", boite: x.b, relance: x.id, depuis: x.quand, titre: l.length > 1 ? `Relancer ${l.length} personnes` : `Relancer ${nomDe(l[0])}` });
    }
    async function retire(x, l) { for (let i = 0; i < l.length; i += 40) await P.appel(x.b, "programmeRetireTous", l.slice(i, i + 40).map(y => y.envoi)); l.forEach(y => { y.etat = "annule"; }); await garde(x); }
    const gestes = {
      envoiSorte: e => { filtre = e.dataset.s; montre(ici); }, envoiRegarde: () => surPlace(() => regarde(ici, 1)), envoiRelance: () => surPlace(relance),
      envoiPersonne: e => { const g = ici.gens[+e.dataset.i], x = ici; o.lis(x.b, (g.rep && g.rep.fil) || g.fil, x); },
      envoiAnnule: () => surPlace(async () => { const x = ici, l = x.gens.filter(g => g.etat === "prog"); if (await EC.question(W, { titre: l.length > 1 ? `Annuler ces ${l.length} envois ?` : "Annuler cet envoi ?", texte: "Rien ne partira. La liste des gens reste ici, pour recommencer.", ok: "Annuler les envois", non: "Les laisser", danger: 1 })) { await retire(x, l); dit("C'est annulé : rien ne partira."); } }),
      envoiSansRelance: () => surPlace(async () => { const x = ici, l = x.gens.flatMap(g => (g.rel || []).filter(r => r.etat === "prog")); await retire(x, l); dit(l.length > 1 ? "Les relances sont annulées." : "La relance est annulée."); }),
      envoiHeure: () => surPlace(async () => { const x = ici, l = x.gens.filter(g => g.etat === "prog"), q = await MailsEcrire.choisitHeure(W, l[0].quand); if (!q) return; for (let i = 0; i < l.length; i += 20) { const r = await P.appel(x.b, "programmeTous", l.slice(i, i + 20).map(g => ({ id: g.envoi, quand: q }))); r.forEach((y, k) => { if (y.ok) l[i + k].quand = q; }); } x.quand = q; await garde(x); dit(`${l.length > 1 ? "Ils partiront" : "Il partira"} ${LE.longue(q)}.`); }),
      envoiPlus: e => { const x = ici; EC.menu(W, e, [["Écrire de nouveau aux mêmes…", () => o.plusieurs({ a: x.gens.filter(g => !refuse(g)).map(g => ({ email: g.email, prenom: g.prenom, nom: g.nom, valeurs: g.valeurs })), valeurs: x.valeurs, boite: x.b })], ["Copier les adresses montrées", async () => dit(await EC.copie(LIT.ownerDocument, x.gens.filter(SORTES[filtre][1]).map(g => g.email).join(", ")) ? "Les adresses sont copiées." : "Le presse-papiers n'est pas accessible ici.")], ["Enregistrer le tableau (.csv)", () => tableau(x)], "-", ["Ne plus suivre cet envoi", async () => { if (bilan(x).prog) return dit("Cet envoi n'est pas encore parti : l'annuler d'abord."); await oublie(x); o.vide(); dit("Cet envoi n'est plus suivi. Ses mails restent dans Gmail.", { fait: () => garde(x).then(() => o.pose(x)) }); }]], { droite: 1 }); },
    };
    function tableau(x) { const c = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`, iso = t => t ? new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace("T", " ") : ""; EC.telecharge(EC.sansAccent(x.objet || "envoi") + ".csv", "\ufeff" + [["Adresse", "Prénom", "Nom", "État", "Parti", "Réponse", "Ce qu'elle dit"]].concat(x.gens.map(g => [g.email, g.prenom, g.nom, Object.entries(SORTES).find(([k, [, f]]) => k !== "tous" && f(g))[1][0], parti(g) ? iso(g.quand) : "", g.rep ? iso(g.rep.date) : "", g.rep ? g.rep.extrait : ""])).map(l => l.map(c).join(";")).join("\r\n"), "text/csv"); }
    return { rang, montre, gestes, ferme: () => { ici = null; }, ouvert: () => ici, frais: x => { if (Date.now() - (x.vu || 0) > 6e5 && navigator.onLine !== false && x.gens.some(g => sans(g) || g.etat === "prog")) regarde(x).catch(() => {}); } };
  }
  return { charge, liste, un, debut, duLot, bilan, resume, verifie, oublie, garde, ecran };
})();
