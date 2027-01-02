/* Origami Atelier : les sous-titres du Studio vidéo. Un sous-titre est un texte posé comme les autres (studio-textes.js), avec st: 1 : il a sa ligne à lui dans la ligne de temps, et tous les sous-titres d'un film ont la même allure.
   StudioSousTitres.neuf(de, d, texte, allure) → un sous-titre ; allure(i) → ce qu'ils ont tous en commun (tout, sauf l'instant, la durée et les mots) ; accorde(avant, N) : l'allure de celui qu'on vient de changer passe aux autres ;
   lis(texte d'un fichier .srt ou .vtt) → [[de, a, texte]…] ; ecris(liste, vtt) → le texte du fichier ; duree(texte) → le temps qu'il faut pour le lire ; ALLURES : celles toutes faites, une entrée par allure. */
"use strict";
const StudioSousTitres = (() => {
  const A_SOI = new Set(["id", "g", "st", "de", "d", "texte", "off"]), borne = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1e3) / 1e3;
  const BASE = { police: "Barlow", poids: 600, taille: 5, y: .87, l: .86, interl: 118 };
  const ALLURES = {
    classique: ["Classique", { cont: 14, contc: "#000000", omb: 45, ombf: 35, ombd: 8 }], fond: ["Sur un fond", { poids: 500, fond: "lignes", fondc: "#0b0a10", fondo: 72, fondr: 25, fondm: 35 }], cinema: ["Cinéma", { coul: "#ffe14d", cont: 14, contc: "#000000" }],
    gros: ["Gros", { police: "Anton", poids: 400, maj: 1, taille: 7.5, cont: 16, contc: "#000000" }], surligne: ["Surligné", { poids: 800, coul: "#0b0a10", fond: "lignes", fondc: "#ffe14d", fondm: 30 }], lavande: ["Lavande", { poids: 700, coul: "#0b0a10", fond: "lignes", fondc: "#9781ff", fondr: 45, fondm: 38 }],
    bande: ["Une bande", { poids: 500, y: .91, l: .94, fond: "bande", fondc: "#0b0a10", fondo: 80, fondm: 45 }], machine: ["Machine", { police: "Special Elite", poids: 400, taille: 4.6, fond: "lignes", fondc: "#f3efe6", coul: "#0b0a10", fondm: 35 }], main: ["À la main", { police: "Amatic SC", poids: 700, taille: 8.5, omb: 60, ombf: 30, ombd: 10 }],
  };
  const complete = k => Object.assign({}, BASE, (ALLURES[k] || ALLURES.classique)[1]);
  let compte = 0; const idNeuf = () => "o" + Date.now().toString(36) + "s" + (compte++).toString(36);
  const neuf = (de, d, texte, a) => Object.assign({ id: idNeuf(), g: "texte", st: 1, de: r3(de), d: r3(d), texte: texte || "" }, JSON.parse(JSON.stringify(a || complete("classique"))));
  function allure(i) { const o = {}; for (const k of Object.keys(i).sort()) if (!A_SOI.has(k)) o[k] = i[k]; return o; }
  function habille(i, a) { for (const k of Object.keys(i)) if (!A_SOI.has(k)) delete i[k]; Object.assign(i, JSON.parse(JSON.stringify(a))); return i; }
  function accorde(avant, N) {        // un seul a changé : les autres le suivent ; un nouveau prend l'allure de ceux qui étaient là
    const l = N.t.filter(i => i.st); if (l.length < 2) return; const av = new Map((avant && avant.t || []).map(i => [i.id, i])), cle = i => JSON.stringify(allure(i));
    const ref = l.find(i => { const a = av.get(i.id); return a && a.st && cle(a) !== cle(i); }) || l.find(i => av.has(i.id) && av.get(i.id).st) || l[0], a = allure(ref), k = JSON.stringify(a); for (const i of l) if (i !== ref && cle(i) !== k) habille(i, a);
  }
  const quelle = i => Object.keys(ALLURES).find(k => JSON.stringify(allure(Object.assign({}, complete(k)))) === JSON.stringify(allure(i))) || "";
  /* ---------- les fichiers ---------- */
  const heure = s => { const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/.exec(s.trim()); return m ? +(m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +m[4].padEnd(3, "0") / 1000 : 0) : null; };
  function lis(txt) {                 // .srt ou .vtt : les balises et les réglages de place sont laissés de côté
    const l = []; for (const bloc of String(txt).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/)) {
      const li = bloc.split("\n"), k = li.findIndex(x => x.includes("-->")); if (k < 0) continue; const [a, b] = li[k].split("-->"), de = heure(a), fin = heure((b || "").trim().split(/\s+/)[0] || ""); if (de == null || fin == null || fin <= de) continue;
      const t = li.slice(k + 1).join("\n").replace(/<[^>]*>/g, "").replace(/\{\\[^}]*\}/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").split("\n").map(x => x.trim()).filter(Boolean).join("\n"); if (t) l.push([de, fin, t]);
    }
    return l.sort((x, y) => x[0] - y[0]);
  }
  function ecris(l, vtt) {
    const p = (n, k) => String(n).padStart(k, "0"), H = t => { const ms = Math.round(t * 1000); return `${p(Math.floor(ms / 3600000), 2)}:${p(Math.floor(ms / 60000) % 60, 2)}:${p(Math.floor(ms / 1000) % 60, 2)}${vtt ? "." : ","}${p(ms % 1000, 3)}`; };
    return (vtt ? "WEBVTT\n\n" : "") + l.map(([a, b, t], i) => `${i + 1}\n${H(a)} --> ${H(b)}\n${String(t).split("\n").map(x => x.trim()).filter(Boolean).join("\n")}\n`).join("\n");
  }
  const duree = t => borne(.9 + String(t || "").replace(/\s+/g, " ").trim().length * .062, 1.2, 7);      // le temps de lire : une quinzaine de lettres par seconde
  const liste = P => P.t.filter(i => i.st).sort((a, b) => a.de - b.de);
  return { ALLURES, BASE, complete, neuf, allure, habille, accorde, quelle, lis, ecris, duree, liste };
})();
