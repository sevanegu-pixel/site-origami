/* Origami Atelier, partie moteur : la place d'une section dans la largeur de la page (« pleine largeur, avec marge »).
     c.mgs = { x, xt, xm, l, h, b, u }   x : la marge de chaque côté, en px (xt : sur tablette, xm : sur téléphone ; vides : comme sur ordinateur, et 12 px au plus
                                      sur téléphone) · l : sa largeur maximum, au-delà de laquelle elle reste au milieu · h, b : les écarts au-dessus et au-dessous
                                      u : la largeur de page pour laquelle le gabarit est dessiné, quand ses mesures suivent son unité --u (les copies du Wix) :
                                      le contenu de la section rétrécit alors avec elle, comme il le fait sur un écran plus étroit (0 : il garde sa taille)
   Une section garde tout ce qu'elle a (fond, bordure, ombre, coins, séparateurs) : c'est sa boîte qui rétrécit, et ses objets suivent par leur accroche.
   Sur téléphone, une section ajoutée se montre alors un peu réduite (« zoom », et --mep-z comme sur tablette) : ses objets y sont posés pour tout l'écran,
   et les derniers pixels d'un texte seraient coupés. Une section du gabarit, elle, range son texte dans la largeur qui lui reste. */
"use strict";
const MARGE_TEL = 12, LARGE_TEL = 390;
const mgsDe = c => { const m = c && c.mgs; return m && (["x", "xt", "xm", "l", "h", "b"].some(k => +m[k] > 0)) ? m : null; };
function mesuresMgs(m, q) {           // pour un appareil (d, t, m) : { x, l }
  const p = v => Math.max(0, +v || 0);
  return { x: q === "m" ? (m.xm != null ? p(m.xm) : Math.min(MARGE_TEL, p(m.x))) : q === "t" && m.xt != null ? p(m.xt) : p(m.x), l: q === "m" ? 0 : p(m.l) };
}
const zoomTelMgs = (s, m) => { const x = estSection(s) ? mesuresMgs(m, "m").x : 0; return x > 0 ? Math.floor((1 - 2 * Math.min(x, 150) / LARGE_TEL) * 10000) / 10000 : 1; };      // de combien une section ajoutée se réduit sur téléphone
function declMgs(s, m, q) {           // la boîte de la section s, sur l'appareil q
  const { x, l } = mesuresMgs(m, q), z = q === "m" ? zoomTelMgs(s, m) : 1, n = v => +v.toFixed(2), X = l > 0 ? `max(${n(x)}px,50% - ${n(l / 2)}px)` : `${n(x / z)}px`;
  return `margin-left:${X}${I}margin-right:${X}${I}width:calc(100% - 2*${X})${I}max-width:none${I}min-width:0${I}box-sizing:border-box${I}` + (z < 1 ? `zoom:${z}${I}--mep-z:${z};` : "")
    + (m.u > 0 && !estSection(s) && (x > 0 || l > 0) ? `--u:calc(min(var(--vw) - ${n(2 * x)}px${l > 0 ? `,${n(l)}px` : ""},${n(m.u)}px) / ${n(m.u)});` : "");
}
/* Ce que compile en écrit : commun (tous les écrans) et par écran. coins : elle a des coins arrondis, que rien ne doit dépasser ; coupe : ce qu'elle fait déjà
   de ce qui dépasse (c.dep). */
function cssMgs(s, c, sur, coins) {
  const m = mgsDe(c); if (!m) return "";
  const ecart = v => +(+v).toFixed(2), d = +m.x > 0 || +m.l > 0;
  if (d) sur.grand += `${s}{${declMgs(s, m, "d")}}`;
  if (m.xt != null && (d || +m.xt > 0)) sur.tab += `${s}{${declMgs(s, m, "t")}}`;
  if (mesuresMgs(m, "m").x > 0) {
    const z = zoomTelMgs(s, m); sur.petit += `${s}{${declMgs(s, m, "m")}}` + (z < 1 ? `@media (max-width:359.98px){${s}{zoom:${+(z * 0.8889).toFixed(4)}${I}--mep-z:${+(z * 0.8889).toFixed(4)}}}` : "");
  }
  return (m.h != null ? `margin-top:${ecart(Math.max(0, +m.h || 0))}px${I}` : "") + (m.b != null ? `margin-bottom:${ecart(Math.max(0, +m.b || 0))}px${I}` : "") + (c.dep ? "" : coins ? "overflow:clip;" : "overflow-x:clip;");      // sans « !important » : une bordure en dégradé coupe à sa place (anneauBord, plus-allure.js)
}
