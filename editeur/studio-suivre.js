/* Origami Atelier : dans le Studio vidéo, ce qui se fait avec le suivi (studio-suivi.js) : montrer qui suivre, régler le cadre qui l'accompagne, corriger, couper à chaque plan, ou faire tout le film d'un coup.
   StudioSuivre(E, K) → { html(c, v) les réglages de « Suivre quelqu'un », travail(c) ce qui est en route pour ce morceau, clic(bouton), BORNES, neufMv(c), suivis() les personnes suivies à cet instant, enRoute() le cadre qui les suit, ferme() }
   « Détourer » (studio-detourer.js) s'en sert aussi, sans que le cadre bouge, et pour les vidéos posées par-dessus le film : plus(id, [x, y]), corrige(id, [x, y]), auto(id), enleve(id, [x, y]), partout({ sans: 1, suite }), note(c, 1).
   E : la séance (studio-video.js) ; K : les pièces du volet et les gestes que lui prête studio-outils.js. Un seul travail à la fois ; pendant ce temps, on peut continuer à monter. */
"use strict";
function StudioSuivre(E, K) {
  const SU = StudioSuivi, borne = (v, a, b) => Math.max(a, Math.min(b, v)), b = (nom, min, max, pas, def, aide) => ({ nom, min, max, pas, def, aide }), Z = () => E.P_(), ic = n => Z().ic(n);
  const BORNES = {                    // les mêmes noms que pour les autres mouvements, mais d'autres mots
    "mv.so": b("Souplesse", 0, 100, 1, 45, "À gauche, le cadre colle à chaque geste ; à droite, il glisse doucement"), "mv.f": b("Serrer", 0, 100, 1, 0, "S'approcher, pour que le cadre ait la place de bouger"), "mv.m": b("Marge", 0, 100, 1, 25, "L'air laissé autour de la personne"),
    "mv.zo": b("Laisser bouger", 0, 100, 1, 0, "Le cadre ne bouge que quand la personne s'éloigne vraiment de sa place"), "mv.x": b("En largeur", .1, .9, .01, .5, "Sa place dans le cadre : 0,5 au milieu"), "mv.y": b("En hauteur", .1, .9, .01, .5, "Sa place dans le cadre : 0,5 au milieu"),
  };
  let W = null, peint = 0;            // W, le travail en cours : { id: le morceau (ou rien : tout le film), mot, part, stop, t0 }
  const pose = id => { const c = E.P().t.find(i => i.id === id && i.g === "video"); return c ? { c, de: c.de, a: c.de + c.d, d: c.d, pose: 1 } : null; }, morceau = id => E.pl().l.find(y => y.c.id === id) || pose(id), dans = (N, id) => N.c.find(y => y.id === id) || N.t.find(y => y.id === id), finDe = x => x.pose ? Math.min(x.c.b, (x.c.a || 0) + x.c.d * (x.c.v || 1)) : x.c.b, source = c => { const S = c && c.g === "video" && E.source(c.s); return S && S.sorte === "video" ? S : null; }, clip = () => K.visee("c", E.P());
  const ici = (x, S) => S.quandDe(S.rangDe(StudioFilm.instant(x, borne(E.temps(), x.de, x.a - 1e-4), S))) + 1e-4, dansFilm = (x, s) => x.de + (x.c.inv ? x.c.b - s : s - x.c.a) / (x.c.v || 1);
  const neufMv = c => { const C = StudioGeo.complet(c.r && c.r.cadre); return Object.assign({ t: "suit" }, C.l > .85 && C.h > .85 ? { f: 25 } : null); };      // un cadre qui montre déjà tout n'a pas où aller : on s'approche un peu

  /* ---------- le travail, et où il en est ---------- */
  function dit(w, part, mot) {
    if (W !== w) return; w.part = part; if (mot) w.mot = mot; const e = E.volet.querySelector(".st-travail"); if (!e) { if (performance.now() - w.dit > 500) { w.dit = performance.now(); E.dit(`${w.mot} ${Math.round(part * 100)} %`, 4000, ["Arrêter", () => { w.stop = true; E.dit("Arrêté", 2000); }]); } return; } const s = (performance.now() - w.t0) / 1000, reste = part > .06 && s > 2 ? s / part - s : 0; e.querySelector("b").textContent = reste > 1.5 ? `encore ${Math.ceil(reste)} s` : Math.round(part * 100) + " %"; e.querySelector("span").textContent = w.mot; e.querySelector("i").style.width = part * 100 + "%";
  }
  const travail = c => !W || W.id && c && W.id !== c.id ? "" : `<div class="st-travail"><canvas width="2" height="1" hidden></canvas><p><span>${W.mot}</span> <b>${Math.round(W.part * 100)} %</b></p><div class="st-jauge"><i style="width:${W.part * 100}%"></i></div><button class="st-bout" data-suivre="arrete">Arrêter</button></div>`;
  function voit(s, t, r) {            // l'image qu'il regarde, avec la personne encadrée : on voit tout de suite s'il se trompe
    const n = performance.now(), c = E.volet.querySelector(".st-travail canvas"); if (!c || n - peint < 180 || E.m.perdu) return; peint = n; const m = E.m, k = Math.min(440 / s.l, 300 / s.h), l = Math.round(s.l * k), h = Math.round(s.h * k), p = m.reduit(s, l, h), z = m.surface(l, h); m.passe("copie", z, { T: p }); m.rends(p); const v = m.lisDe(z, new Uint8Array(l * h * 4)); m.oublie(z);
    c.hidden = false; c.width = l; c.height = h; const g = c.getContext("2d"); g.putImageData(new ImageData(new Uint8ClampedArray(v.buffer), l, h), 0, 0); g.strokeStyle = "#fff"; g.lineWidth = 3; g.shadowColor = "#000"; g.shadowBlur = 6; g.strokeRect(r[0] * l, r[1] * h, (r[2] - r[0]) * l, (r[3] - r[1]) * h);
  }
  async function fais(id, mot, suite) {        // un travail à la fois ; suite(w) le fait, et rend de quoi dire la fin. Rend vrai si quelqu'un est suivi
    if (W) { E.dit("Un travail est déjà en route : l'arrêter d'abord", 4000); return false; } const w = W = { id, mot, part: 0, stop: false, ok: false, dit: 0, t0: performance.now(), arret: () => w.stop || E.S.fini || E.S.mort || E.m.perdu }; Z().montre(); let fin = "";
    try { fin = await suite(w); } catch (e) { if (!w.arret()) { console.warn("suivre", e); fin = "Ça n'a pas marché : " + (e.message || e); } } W = null; if (E.S.fini) return false; Z().montre(); E.V.peint(); if (fin && !w.stop) E.dit(fin, 7000); else if (w.dit && !w.stop) E.dit(""); return w.ok;
  }

  /* ---------- suivre quelqu'un ---------- */
  async function suis(w, id, p, rang, o) {     // p : où il est, maintenant (ou à l'instant o.t de la vidéo) ; rang : lequel on corrige, ou rien pour un nouveau
    const x = morceau(id), S = x && source(x.c); if (!S) return false; const c = x.c, t = o && o.t != null ? o.t : ici(x, S), su = await SU.suis(E.m, S, { de: [t, p[0], p[1]], a: c.a, b: finDe(x), su: rang >= 0 ? (c.su || [])[rang] : null, arret: w.arret, voit, avance: k => dit(w, o && o.de != null ? o.de + k * o.large : k) }); if (!su) return false;
    const sans = o && o.sans || x.pose; w.ok = true; K.change(N => { const k = dans(N, id); if (!k) return false; const l = k.su = (k.su || []).slice(); if (rang >= 0 && l[rang]) l[rang] = su; else l.push(su); if (sans) return; if (!k.mv || k.mv.t !== "suit") k.mv = neufMv(k); if (k.mv.f === 25 && l.length === 1) { const f = SU.place(k, StudioGeo.complet(k.r && k.r.cadre), S); if (f < 25) k.mv.f = f; } }, rang >= 0 ? sans ? "Corriger la découpe" : "Corriger le suivi" : sans ? "Garder quelqu'un" : "Suivre quelqu'un", o && o.suite); return su;
  }
  const proche = (c, t, p) => { let r = -1, d = 1e9; (c.su || []).forEach((s, i) => { const e = SU.etat(s, t, 1), q = e ? Math.hypot(e.g[0] - p[0], e.g[1] - p[1]) : 9; if (q < d) { d = q; r = i; } }); return r; };
  function montre(mot, suite) { const c = clip(); if (!c) return; E.montreEssai(null); E.dit(mot, 15000); E.V.pipette(p => { E.dit(""); suite(c, p.source); }); }
  async function trouve(w, id, t) { const x = morceau(id), S = x && source(x.c); return S ? SU.trouve(E.m, S, t == null ? ici(x, S) : t, k => dit(w, w.de != null ? w.de + k * w.large : k * .3)) : null; }

  /* ---------- tout le film ---------- */
  async function plans(w, id, o) { const x = morceau(id), S = x && source(x.c); if (!S) return 0; const l = await SU.plans(E.m, S, x.c.a, x.c.b, { arret: w.arret, avance: k => dit(w, o ? o.de + k * o.large : k) }); return l && !w.arret() ? E.coupeA(id, l, o && o.suite) : 0; }
  async function partout(w, o) {      // chaque plan à part, et dans chacun la personne qui s'y détache le mieux ; o.sans : sans que le cadre bouge
    const sans = o && o.sans, suite = o && o.suite || "partout" + Date.now(), films = E.P().c.filter(c => source(c) && (sans || !c.entier) && !(c.su || []).length), long = films.reduce((a, c) => a + c.b - c.a, 0) || 1; let fait = 0; w.mot = "Les changements de plan…"; for (const c of films) { const k = (c.b - c.a) / long * .25; await plans(w, c.id, { de: fait, large: k, suite }); fait += k; if (w.arret()) return ""; }
    const ids = E.P().c.filter(c => source(c) && (sans || !c.entier) && !(c.su || []).length && films.some(f => f.s === c.s)).map(c => c.id); let n = 0, rien = 0; for (let i = 0; i < ids.length; i++) {
      const x = morceau(ids[i]); if (!x) continue; w.mot = `Plan ${i + 1} sur ${ids.length}…`; w.de = .25 + .75 * i / ids.length; w.large = .75 / ids.length * .4; const c = x.c, S = source(c); let p = null, t = 0; for (const f of [.4, .75, .1]) { t = c.a + (c.b - c.a) * f; p = await trouve(w, ids[i], t); if (p || w.arret()) break; } if (w.arret()) break; if (!p) { rien++; continue; } void S;
      try { if (await suis(w, ids[i], p, -1, { t, de: w.de + w.large, large: w.large * 1.5, suite, sans })) n++; } catch (e) { rien++; } if (w.arret()) break;
    } return n ? `${n} plan${n > 1 ? "s" : ""} suivi${n > 1 ? "s" : ""}${rien ? `, ${rien} où personne ne se détache` : ""}. À regarder un par un : « Corriger ici » arrange celui qui se trompe` : "Personne ne s'est détaché assez nettement. Cliquer dessus, plan par plan, marche mieux";
  }

  /* ---------- le volet ---------- */
  function note(c, decoupe) {         // ce qui est suivi, et pourquoi ça s'arrête ; decoupe : c'est pour « Détourer »
    const x = morceau(c.id), fin = x && finDe(x), l = (c.su || []).map(s => [SU.lis(s), s.f || ["", ""]]).filter(y => y[0].length); if (!x || !l.length) return ""; const de = Math.min(...l.map(y => y[0][0].t)), a = Math.max(...l.map(y => y[0][y[0].length - 1].t)), tot = l.every(y => y[0][0].t > c.a + .4), tard = l.every(y => y[0][y[0].length - 1].t < fin - .4), d = k => l.some(y => y[1][k] === "plan") ? "plan" : "perdu";
    if (!tot && !tard) return `<p>${decoupe ? l.length > 1 ? `${l.length} personnes gardées` : "Une personne gardée" : l.length > 1 ? "Suivis" : "Suivi"} du début à la fin du morceau.</p>`; const q = k => d(k) === "plan" ? "le plan change" : "on ne le voit plus assez"; let m = []; const A = E.court(dansFilm(x, c.inv ? a : de)), B = E.court(dansFilm(x, c.inv ? de : a)), [p, f, kp, kf] = c.inv ? [tard, tot, 1, 0] : [tot, tard, 0, 1]; if (p) m.push(`à partir de ${A} (avant, ${q(kp)})`); if (f) m.push(`jusqu'à ${B} (après, ${q(kf)})`);
    return `<p>${decoupe ? l.length > 1 ? "Gardées" : "Gardée" : "Suivi"} ${m.join(", ")}. ${decoupe ? [0, 1].some(k => (k ? tard : tot) && d(k) === "plan") ? "Les autres plans ne sont pas détourés." : "Au-delà, il ne reste que le fond." : "Au-delà, le cadre reste où il est."}</p>${!x.pose && (tot && d(0) === "plan" || tard && d(1) === "plan") ? `<button class="st-bout" data-suivre="plans">Couper à chaque plan</button>` : ""}`;
  }
  function html(c, v) {
    const w = travail(c); if (w) return w; const n = (c.su || []).length; if (!n) return `<p>On montre quelqu'un une fois. L'appli le retrouve sur toutes les images, et le cadre l'accompagne.</p><div class="st-deux"><button data-suivre="montre">${ic("pipe")}Cliquer sur quelqu'un</button><button data-suivre="auto">${ic("oeil")}Le trouver tout seul</button></div>`;
    return `${note(c)}${Z().outil() === "recadrer" ? "<p>En pointillé : où est le cadre à cet instant.</p>" : ""}<div class="st-deux"><button data-suivre="corrige" title="Là où il se trompe : cliquer sur la bonne personne, et tout se recale autour">${ic("pipe")}Corriger ici</button><button data-suivre="plus" title="Le cadre garde tout le monde">${ic("plus")}Ajouter quelqu'un</button></div>
      ${K.seg("c.mv.g", [["", "Même cadre", "Le cadre garde sa taille"], ["pres", "Aussi grand", "Le cadre s'approche et s'éloigne : la personne garde la même taille"]], v.g || "")}${K.rang("c.mv.so", v.g === "pres" ? "c.mv.m" : "c.mv.f", "c.mv.zo")}
      <h5>Sa place dans le cadre</h5><div class="st-puces">${[["Au milieu", .5, .5], ["À gauche", .33, .5], ["À droite", .67, .5], ["Plus haut", .5, .38], ["Plus bas", .5, .62]].map(([m, x, y]) => `<button data-suivre="place" data-xy="${x},${y}" class="${Math.abs((v.x == null ? .5 : v.x) - x) < .005 && Math.abs((v.y == null ? .5 : v.y) - y) < .005 ? "on" : ""}">${m}</button>`).join("")}</div>${K.rang("c.mv.x", "c.mv.y")}
      <h5>Le cadre le suit</h5>${K.seg("c.mv.ax", [["", "Partout"], ["x", "En largeur"], ["y", "En hauteur"]], v.ax || "")}
      <div class="st-deux"><button data-suivre="points" title="Le même chemin, en points que l'on déplace un par un">En faire des points</button><button data-suivre="oublie">${ic("jette")}${n > 1 ? "Ne plus les suivre" : "Ne plus le suivre"}</button></div>`;
  }
  function clic(bt) {
    const q = bt.dataset.suivre, c = clip(); if (!q) return false;
    if (q === "arrete") { if (W) { W.stop = true; E.dit("Arrêté", 2000); } }
    else if (q === "montre" || q === "plus") montre("Cliquer sur la personne à suivre", (k, p) => fais(k.id, "On le suit…", async w => { await suis(w, k.id, p, -1); return ""; }));
    else if (q === "corrige") montre("Cliquer sur la bonne personne, à cet instant", (k, p) => fais(k.id, "On le reprend d'ici…", async w => { const x = morceau(k.id), t = ici(x, source(x.c)); await suis(w, k.id, p, proche(x.c, t, p)); return ""; }));
    else if (q === "auto") auto(c.id);
    else if (q === "plans") fais(c.id, "On cherche les changements de plan…", async w => { const n = await plans(w, c.id); return w.arret() ? "" : n ? `${n} changement${n > 1 ? "s" : ""} de plan : ${n + 1} morceaux` : "Un seul plan d'un bout à l'autre : rien à couper"; });
    else if (q === "partout") fais(null, "Les changements de plan…", w => partout(w));
    else if (q === "place") { const [x, y] = bt.dataset.xy.split(",").map(Number); K.surC(k => { for (const [n, z] of [["x", x], ["y", y]]) if (z === .5) delete k.mv[n]; else k.mv[n] = z; }, "Sa place"); }
    else if (q === "points") { const S = source(c); K.surC(k => { k.mv = { t: "points", pts: SU.enPoints(c, StudioGeo.complet(c.r && c.r.cadre), S, c.a, c.b) }; }, "En faire des points"); }
    else if (q === "oublie") K.surC(k => { if (k.r && k.r.suj) delete k.mv; else delete k.su; }, "Ne plus le suivre");      // détouré, il a encore besoin d'être suivi
    return true;
  }
  const auto = (id, o) => fais(id, "On cherche qui suivre…", async w => { const p = await trouve(w, id); if (w.arret()) return ""; if (!p) return "Personne ne se détache assez nettement : cliquer dessus"; w.mot = "On le suit…"; w.t0 = performance.now(); await suis(w, id, p, -1, o); return ""; });
  const plus = (id, p) => fais(id, "On le suit, image par image…", async w => { await suis(w, id, p, -1, { sans: 1 }); return ""; }), corrige = (id, p) => fais(id, "On le reprend d'ici…", async w => { const x = morceau(id), t = ici(x, source(x.c)); await suis(w, id, p, proche(x.c, t, p), { sans: 1 }); return ""; });
  function enleve(id, p) {            // un clic sur quelqu'un de suivi, à cet instant : on ne le suit plus
    const x = morceau(id), S = x && source(x.c); if (!S) return false; const t = ici(x, S); let r = -1, d = 1e9; (x.c.su || []).forEach((s, i) => { const e = SU.etat(s, t), b = e && e.b; if (!b || p[0] < b[0] - .01 || p[0] > b[2] + .01 || p[1] < b[1] - .01 || p[1] > b[3] + .01) return; const q = Math.hypot(e.g[0] - p[0], e.g[1] - p[1]); if (q < d) { d = q; r = i; } }); if (r < 0) return false;
    K.change(N => { const k = dans(N, id); k.su.splice(r, 1); if (!k.su.length) delete k.su; }, "Ne plus le garder"); return true;
  }
  function suivis() {                 // ce que la vue encadre, pendant qu'on règle
    const c = clip(), o = Z() && Z().outil(); if (!c || !c.su || !c.mv || c.mv.t !== "suit" || o !== "morceau" && o !== "recadrer" || !Z().deplie("mouvement")) return []; const x = morceau(c.id), S = source(c); if (!x || !S) return []; const t = StudioFilm.instant(x, E.temps(), S); return c.su.map(s => SU.etat(s, t)).filter(Boolean).map(e => e.b);
  }
  function enRoute() {                // dans « Recadrer », on voit le cadre au repos : et celui qui suit, où est-il à cet instant ?
    const c = clip(), x = c && c.mv && c.mv.t === "suit" && (c.su || []).length && Z() && Z().outil() === "recadrer" && morceau(c.id), S = x && source(c); return S ? StudioGeo.complet(StudioFilm.bouge(c, borne(E.temps() - x.de, 0, x.d), c.r && c.r.cadre, S)) : null;
  }
  return { html, travail, note, clic, BORNES, neufMv, suivis, enRoute, auto, plus, corrige, enleve, partout: o => fais(null, "Les changements de plan…", w => partout(w, o)), occupe: () => !!W, ferme() { if (W) W.stop = true; } };
}
