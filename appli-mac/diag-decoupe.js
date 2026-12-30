// Diagnostic temporaire (pas un essai à garder) : une image ajoutée découpée à la main, avec ou sans survol, telle que WebKit du Mac la dessine.
// A : survol qui la déplace (donc « transition: 200ms » sur tout), B : sans survol, C : comme A mais sans transition de clip-path, D : comme A sans transition du tout.
const dort = ms => new Promise(f => setTimeout(f, ms));
for (let i = 0; i < 1200 && !(typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete"); i++) await dort(100);
await dort(1500);
const r = { moteur: navigator.userAgent, page: win.location.pathname };
try {
  choisit(null); win.scrollTo({ top: 0, behavior: "instant" });
  const src = [...doc.querySelectorAll("main img")].map(x => x.currentSrc || x.src).find(Boolean);
  window.choisirPhoto = cb => cb(src);
  NOUVEAUX["sec:imageTexte"](); await dort(800);
  const kA = P.aj.filter(a => a.type === "image").pop(), sA = cleAjout(kA), sec = kA.dans;
  const places = { A: -620, B: -200, C: 220, D: -620 };
  const cles = { A: sA };
  ["B", "C", "D"].forEach(n => { choisit(trouve(sA)); ajoute("image", { src }, 360, 260, { g: { x: places[n], y: n === "D" ? 300 : 40, acc: "c" } }); cles[n] = sel; });
  Object.keys(cles).forEach(n => { const it = itemDe(cles[n], true); Object.assign(it.d, { x: places[n], y: n === "D" ? 300 : 40, w: 360, h: n === "D" ? 200 : 260, acc: "c" }); if (n !== "B") it.c.sv = { dx: 611, dy: 10 }; });
  P.el[sec].d.h = 600; rendu(); valide();
  let st = doc.getElementById("diag-fix"); if (!st) { st = doc.createElement("style"); st.id = "diag-fix"; doc.head.appendChild(st); }
  st.textContent = `html body ${cles.C}{transition:all 200ms,clip-path 0s,-webkit-clip-path 0s!important}html body ${cles.D}{transition:none!important}`;
  amene(trouve(sec), "start"); await dort(500);
  for (const n of ["A", "B", "C", "D"]) {
    const s = cles[n]; choisit(trouve(s)); peint(); prendOutil("decouper"); await dort(200);
    const e = trouve(s), [w, h] = tailleForme(e);
    const tr = { p: [[0, 0], [100, 0], [100, 100], [0, 100]], l: Math.round(w), h: Math.round(h) };
    ecrisForme(s, JSON.parse(JSON.stringify(tr))); rendu(); valide(); await dort(100);
    tr.p.splice(1, 0, [30, 0]); ecrisForme(s, JSON.parse(JSON.stringify(tr))); rendu();      // un point naît sur le bord du haut et suit la souris
    for (let k = 1; k <= 12; k++) { tr.p[1] = [30 + k * 0.6, k * 3]; ecrisForme(s, JSON.parse(JSON.stringify(tr))); rendu(); await dort(16); }
    valide(); await dort(50);
    tr.p.splice(2, 0, [45, 2]); tr.p.splice(5, 0, [30, 85]); tr.p.push([0, 50]); ecrisForme(s, JSON.parse(JSON.stringify(tr))); rendu(); valide();
    typeDesPoints(tr, [1], "c", 0, w, h); poseLaForme(s, tr); await dort(120);
    const anims = () => (trouve(s).getAnimations ? trouve(s).getAnimations() : []).map(a => (a.transitionProperty || a.animationName || "?") + ":" + a.playState);
    const avant = { clip: win.getComputedStyle(trouve(s)).clipPath.slice(0, 30), anims: anims() };
    document.querySelector('#dec-barre [data-d="ok"]').click(); await dort(700);
    const b = trouve(s).getBoundingClientRect(), x = b.left + b.width * 0.36, y = b.top + b.height * 0.04;
    r[n] = { avant, apres: { clip: win.getComputedStyle(trouve(s)).clipPath.slice(0, 30), anims: anims(), transition: win.getComputedStyle(trouve(s)).transition.slice(0, 80), dessous: (doc.elementFromPoint(x, y) || {}).tagName, forme: (P.el[s].d || {}).forme } };
  }
  choisit(null); peint(); await dort(1200);
  r.vu = Object.keys(cles).map(n => { const b = trouve(cles[n]).getBoundingClientRect(); return n + "@" + Math.round(b.left) + "," + Math.round(b.top); }).join(" ");
} catch (x) { r.souci = String(x && x.stack || x).slice(0, 600); }
return JSON.stringify(r);
