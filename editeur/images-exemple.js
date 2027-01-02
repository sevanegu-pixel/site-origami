/* Origami Atelier : des images d'exemple, dessinées par du code aux couleurs du thème du site, pour les modèles qui montrent des photos
   (menus en images, cartes, équipe, galeries, agendas…) quand le site n'en a pas encore. Ce sont des dessins (SVG) écrits dans la page
   elle-même : aucun fichier de plus, et rien à télécharger. On les remplace par ses images comme n'importe quelle image.
     imagesModele(n, { genre, i })  n images pour un modèle : les photos du site quand il en a, sinon des exemples
     exemple(i, genre)              un exemple seul : genre "scene" (couché), "debout", "portrait" (une personne, en carré) */
"use strict";
const Exemples = (() => {
  const rvb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), hex = l => "#" + l.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mele = (a, b, t) => { const x = rvb(a), y = rvb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const clair = h => { const [r, g, b] = rvb(h); return (r * 299 + g * 587 + b * 114) / 1000; };
  function palette() {                // les couleurs du thème : a l'accent, b la profonde, c une vive, n le plus sombre, l le plus clair
    const t = (themeCourant().couleurs || []).map(x => String(x.v || "").slice(0, 7)).filter(v => /^#[0-9a-f]{6}$/i.test(v)), v = id => { const x = (themeCourant().couleurs || []).find(c => c.id === id); return x && /^#[0-9a-f]{6}/i.test(x.v) ? x.v.slice(0, 7) : null; };
    const a = v("c3") || "#9781ff", b = v("c4") && v("c4") !== a ? v("c4") : mele(a, "#0b0a10", .6), tri = t.slice().sort((x, y) => clair(x) - clair(y)), n = tri.length && clair(tri[0]) < 90 ? tri[0] : "#14121f", l = tri.length && clair(tri[tri.length - 1]) > 190 ? tri[tri.length - 1] : "#f6f1ff";
    const vif = v("c5") && clair(v("c5")) > 50 && clair(v("c5")) < 215 && v("c5") !== a ? v("c5") : mele(a, "#ff5a3c", .62);
    return { a, b: clair(b) > 150 ? mele(b, n, .55) : b, c: vif, n, l, ab: mele(a, b, .5), al: mele(a, l, .55), cl: mele(vif, l, .45) };
  }
  const r1 = v => Math.round(v * 10) / 10, suite = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const poly = (pts, f, plus) => `<path d="M${pts.map(p => p.map(r1).join(" ")).join("L")}Z" fill="${f}"${plus || ""}/>`, rond = (x, y, r, f, plus) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${f}"${plus || ""}/>`;
  /* Un corps simple, d'un seul aplat : tête, buste, jambes ; bras et pose par les traits. */
  const trait = (d, c, e) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/>`;
  /* Chaque scène se compose dans 1200 × 900, son sujet au milieu : elle supporte d'être recadrée en carré ou debout. */
  const SCENES = [
    p => {                             // un chapiteau rayé sous la lune
      const X = 600, pan = (x0, x1, y0, y1, f) => poly([[X + (x0 - X) * .04, 250], [X + (x1 - X) * .04, 250], [x1, y1], [x0, y0]], f);
      return [p.b, rond(905, 210, 88, p.l) + suite(7, i => { const a = 230 + i * 106, b = a + 106; return pan(a, b, 560, 560, i % 2 ? p.l : p.c); }) + suite(7, i => { const a = 230 + i * 106; return `<path d="M${a} 558h106v34a53 53 0 0 1-106 0Z" fill="${i % 2 ? p.al : p.a}"/>`; })
        + suite(7, i => `<rect x="${262 + i * 97}" y="588" width="97.5" height="312" fill="${i % 2 ? p.l : p.c}"/>`) + `<path d="M530 900V716q70-76 140 0v184Z" fill="${p.n}"/>` + trait("M600 252V150", p.l, 8) + poly([[604, 150], [700, 178], [604, 206]], p.a) + `<path d="M0 850q300-60 600-18t600-10v78H0Z" fill="${p.n}"/>`];
    },
    p => [p.l, poly([[150, 560], [520, 330], [610, 640]], p.a) + poly([[520, 330], [610, 640], [760, 470]], p.ab) + poly([[610, 640], [760, 470], [1060, 250]], p.b) + poly([[610, 640], [1060, 250], [860, 600]], p.a) + poly([[150, 560], [610, 640], [420, 700]], p.b) + poly([[520, 330], [430, 150], [610, 400]], p.c) + poly([[520, 330], [430, 150], [350, 250]], p.cl) + poly([[610, 640], [860, 600], [700, 790]], p.al) + poly([[610, 640], [420, 700], [700, 790]], p.ab)],      // un oiseau de papier plié
    p => [p.a, rond(600, 400, 250, p.l) + trait("M0 640Q600 700 1200 620", p.n, 9) + trait("M600 420v118M600 538l-44 126M600 538l52 124M600 452l-120 40M600 452l118 26", p.n, 26) + rond(600, 372, 36, p.n) + trait("M330 520L880 462", p.c, 9) + `<path d="M0 900V790l190-90 170 110 260-60 240 90 340-130v190Z" fill="${p.b}"/>`],      // sur le fil
    p => [p.n, suite(9, i => { const x = i * 134; return `<path d="M${x} 0h134q-30 430 0 900H${x}q34-470 0-900Z" fill="${i % 2 ? p.c : mele(p.c, p.n, .35)}"/>`; }) + `<path d="M420 0h360l230 900H190Z" fill="${p.l}" opacity=".3"/><ellipse cx="600" cy="800" rx="390" ry="70" fill="${p.l}" opacity=".85"/>` + trait("M600 560v110M600 670l-46 128M600 670l48 126M600 588l-96-70M600 588l100-64", p.n, 27) + rond(600, 508, 38, p.n)],      // le rideau, et quelqu'un dans la lumière
    p => [p.b, trait("M240 760Q330 60 600 190T960 760", p.ab, 5) + trait("M340 760Q440 280 600 380T860 760", p.ab, 5) + [[268, 610, p.c], [318, 400, p.l], [428, 222, p.a], [600, 190, p.c], [772, 262, p.l], [872, 440, p.a], [930, 640, p.cl]].map(b => rond(b[0], b[1], 48, b[2])).join("") + `<path d="M250 900q0-110 110-110t110 110ZM730 900q0-110 110-110t110 110Z" fill="${p.l}"/>`],      // des balles qui volent
    p => [p.al, rond(840, 270, 130, p.c) + poly([[0, 640], [300, 260], [470, 480], [620, 330], [960, 700], [1200, 540], [1200, 900], [0, 900]], p.a) + poly([[300, 260], [470, 480], [380, 560], [330, 460], [250, 520]], p.l) + poly([[0, 800], [260, 560], [560, 800], [820, 590], [1200, 820], [1200, 900], [0, 900]], p.b) + poly([[260, 560], [560, 800], [330, 780]], p.ab) + poly([[820, 590], [1200, 820], [900, 800]], p.ab)],      // des montagnes de papier
    p => [p.n, rond(600, 300, 170, p.l) + rond(668, 252, 150, p.n) + [0, 1, 2, 3].map(i => `<path d="M0 ${500 + i * 100}q100-80 200 0t200 0 200 0 200 0 200 0 200 0V900H0Z" fill="${[p.a, p.ab, p.c, p.b][i]}"/>`).join("")],      // des vagues sous un croissant
    p => [p.cl, `<path d="M0 0h1200v900H0Z" fill="${p.a}" opacity=".18"/>` + trait("M430 0L470 400M770 0L730 400", p.n, 7) + trait("M440 402H760", p.n, 16) + trait("M560 404q-6-60-10-70M640 404q6-60 10-70M600 470V600M600 470L552 404M600 470l48-66M600 600l-80 110M600 600l96 92", p.b, 28) + rond(600, 448, 38, p.b) + rond(190, 700, 120, p.a) + rond(1030, 190, 74, p.c)],      // au trapèze
    p => [p.b, rond(930, 190, 70, p.cl) + [[60, 380, 190, p.a], [250, 250, 170, p.ab], [420, 460, 150, p.c], [570, 180, 200, p.a], [770, 400, 160, p.al], [930, 300, 200, p.ab]].map(([x, y, w, f], k) => `<rect x="${x}" y="${y}" width="${w}" height="${900 - y}" fill="${f}"/>` + suite(3, i => suite(5, j => (i * 7 + j * 3 + k) % 4 ? `<rect x="${x + 22 + i * (w - 44) / 3}" y="${y + 36 + j * 92}" width="${(w - 44) / 3 - 14}" height="46" fill="${(i + j + k) % 3 ? p.n : p.l}"/>` : ""))).join("")],      // une ville la nuit
    p => [p.l, [[600, 900, 0, p.b], [470, 900, -38, p.a], [740, 900, 36, p.c], [360, 900, -70, p.ab], [860, 900, 68, p.a]].map(([x, y, a, f]) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x} ${y}C${x - 190} ${y - 300} ${x - 120} ${y - 560} ${x} ${y - 760}C${x + 120} ${y - 560} ${x + 190} ${y - 300} ${x} ${y}Z" fill="${f}"/>` + trait(`M${x} ${y}V${y - 680}M${x} ${y - 200}l-80-90M${x} ${y - 200}l80-90M${x} ${y - 360}l-76-90M${x} ${y - 360}l76-90M${x} ${y - 510}l-50-66M${x} ${y - 510}l50-66`, p.l, 6) + "</g>").join("")],      // de grandes feuilles
    p => [p.a, [400, 320, 240, 160, 84].map((r, i) => rond(600, 450, r, [p.b, p.c, p.l, p.a, p.n][i])).join("") + suite(12, i => { const a = i * Math.PI / 6; return trait(`M${r1(600 + Math.cos(a) * 430)} ${r1(450 + Math.sin(a) * 430)}L${r1(600 + Math.cos(a) * 560)} ${r1(450 + Math.sin(a) * 560)}`, p.l, 14); })],      // une cible, un soleil
    p => [p.c, suite(6, i => `<path d="M${i * 150 + 130} ${840 - i * 120}h1200v900H${i * 150 + 130}Z" fill="${[p.b, p.ab, p.a, p.al, p.l, p.cl][i]}"/>`) + rond(356, 626, 74, p.n) + rond(240, 190, 96, p.l)],      // un escalier, une balle
    p => [p.ab, [0, 1, 2].map(i => { const x = 190 + i * 280; return `<path d="M${x} 900V430a130 130 0 0 1 260 0v470Z" fill="${[p.l, p.c, p.al][i]}"/><path d="M${x + 44} 900V446a86 86 0 0 1 172 0v454Z" fill="${[p.b, p.n, p.b][i]}"/>`; }).join("") + rond(600, 560, 46, p.l) + `<path d="M530 900V690q0-70 70-70t70 70v210Z" fill="${p.l}"/>`],      // trois arches, quelqu'un
    p => [p.n, rond(600, 450, 330, p.b) + [286, 244, 202].map(r => `<circle cx="600" cy="450" r="${r}" fill="none" stroke="${p.ab}" stroke-width="5"/>`).join("") + rond(600, 450, 130, p.c) + rond(600, 450, 26, p.l) + `<path d="M600 450L770 170A330 330 0 0 1 890 300Z" fill="${p.l}" opacity=".22"/>` + trait("M1010 120v360l-130 130", p.a, 20) + rond(1010, 120, 46, p.a)],      // un disque
    p => [p.l, suite(26, i => { const x = (i * 353 + 90) % 1200, y = (i * 211 + 70) % 900, f = [p.a, p.c, p.b, p.ab, p.cl][i % 5], t = i % 3; return t === 0 ? rond(x, y, 34 + i % 4 * 9, f) : t === 1 ? `<rect x="${x - 42}" y="${y - 14}" width="84" height="28" rx="14" fill="${f}" transform="rotate(${i * 37} ${x} ${y})"/>` : `<path d="M${x - 40} ${y + 34}L${x} ${y - 40}L${x + 40} ${y + 34}Z" fill="${f}" transform="rotate(${i * 53} ${x} ${y})"/>`; })],      // des confettis
    p => [p.al, `<path d="M0 620Q300 520 600 620T1200 600V900H0Z" fill="${p.a}"/>` + [[420, 0, p.c], [600, -70, p.b], [780, 10, p.c]].map(([x, dy, f]) => `<path d="M${x - 88} ${430 + dy}a88 104 0 1 1 176 0c0 76-52 128-88 156c-36-28-88-80-88-156Z" fill="${f}"/><path d="M${x - 30} ${372 + dy}a44 52 0 0 1 30-46" fill="none" stroke="${p.l}" stroke-width="10" stroke-linecap="round"/>` + trait(`M${x} ${588 + dy}Q${x + (600 - x) * .2 + 20} 700 600 820`, p.n, 5)).join("") + rond(600, 826, 30, p.n)],      // des ballons
  ];
  const PORTRAITS = [                  // des bustes en aplats, dans 900 × 900 : fond, vêtement, peau, cheveux
    { c: "M250 420Q230 180 450 176T650 420Q670 300 600 262T330 300Q262 340 250 420Z", v: "droit" }, { c: "M262 560Q190 330 280 240T540 166Q700 200 664 420Q690 520 640 600Q650 400 560 318Q420 380 300 350Q260 450 262 560Z", v: "rond" },
    { c: "M276 400Q262 210 450 196T624 400Q600 290 450 290T276 400ZM392 190a58 58 0 1 1 116 0a58 58 0 1 1-116 0Z", v: "v" }, { c: "M230 330h440v36H230ZM300 332q0-170 150-170t150 170Z", v: "droit" },
    { b: [[310, 300, 76], [380, 230, 82], [480, 212, 86], [574, 262, 80], [616, 350, 62], [286, 386, 56]], v: "rond" }, { c: "M268 380Q270 190 450 190T632 380Q560 250 420 268Q330 280 268 380ZM300 470q20 190 150 190t150-190q-50 70-150 70t-150-70Z", v: "v" },
  ];
  function portrait(i, p) {
    const o = PORTRAITS[i % PORTRAITS.length], k = i % 6, fond = [p.a, p.c, p.al, p.b, p.cl, p.ab][k], hab = [p.n, p.b, p.c, p.a, p.b, p.l][k], peau = ["#e9b996", "#8a5a3c", "#f0cbb0", "#c98f67", "#5f3d2a", "#dca680"][(i * 5 + 1) % 6], ch = [p.n, p.n, "#b4572a", p.l, p.n, "#4a2c1d"][k], ombre = mele(peau, "#000000", .16);
    const col = o.v === "v" ? `<path d="M372 664l78 120 78-120Z" fill="${peau}"/>` : o.v === "rond" ? `<path d="M362 676q88 96 176 0Z" fill="${peau}"/>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="900" height="900"><rect width="900" height="900" fill="${fond}"/><path d="M110 900q20-220 240-246h200q220 26 240 246Z" fill="${hab}"/>${col}<path d="M386 540h128v140q-64 62-128 0Z" fill="${ombre}"/><ellipse cx="450" cy="420" rx="166" ry="196" fill="${peau}"/>${o.c ? `<path d="${o.c}" fill="${ch}"/>` : ""}${(o.b || []).map(b => rond(b[0], b[1], b[2], ch)).join("")}</svg>`;
  }
  const enUrl = s => "data:image/svg+xml," + s.replace(/%/g, "%25").replace(/#/g, "%23").replace(/"/g, "'").replace(/</g, "%3C").replace(/>/g, "%3E");
  function exemple(i, genre) {
    const p = palette(); i = Math.abs(i | 0); if (genre === "portrait") return enUrl(portrait(i, p));
    const [fond, corps] = SCENES[i % SCENES.length](p), deb = genre === "debout";
    return enUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${deb ? "240 0 720 900" : "0 0 1200 900"}" width="${deb ? 720 : 1200}" height="900"><path d="M0 0h1200v900H0Z" fill="${fond}"/>${corps}</svg>`);
  }
  function images(n, o) {             // les photos du site quand il en a (les plus grandes d'abord), sinon des exemples
    o = o || {}; const l = o.genre === "portrait" ? [] : (site && site.photos || []).filter(x => /\.(jpe?g|png|webp|avif)$/i.test(x) && !/-(500|900)\.\w+$/.test(x)), de = o.i || 0;
    return Array.from({ length: n }, (_, k) => l.length >= Math.min(n, 4) ? "../photos/" + l[((k + de) * 7) % l.length] : exemple(k + de, o.genre));
  }
  return { exemple, images, nombre: SCENES.length, portraits: PORTRAITS.length };
})();
const exemple = Exemples.exemple, imagesModele = Exemples.images;
