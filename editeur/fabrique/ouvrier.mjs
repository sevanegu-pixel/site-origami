/* Origami Atelier : fabrique le vrai site dans l'ordinateur, sans connexion. Un fil à part (l'éditeur ne se fige pas) où Pyodide, qui est Python pour
   navigateur, exécute le même mep.py que GitHub : voir vrai_site.py. Reçoit { n, demande } (le JSON de vrai_site.repond), rend { n, ok } ou { n, souci }. */
import { loadPyodide } from "./pyodide/pyodide.mjs";

const texte = async u => {
  const r = await fetch(new URL(u, import.meta.url));
  if (!r.ok) throw new Error(u + " manque au logiciel");
  return r.text();
};
// Les fichiers d'editeur/ que mep.py lit pour écrire les pages du site (open(… "editeur", …)) : un de plus, une ligne de plus.
const DU_SITE = [
  "applique.js",
  "vivant.js",
  "agenda-vit.js",
  "formulaires-vit.js",
  "formulaires-dates.js",
  "anime-texte.js",
  "passage.js",
  "ouverture.js",
  "anime-decor.js",
  "anime-scenes.js",
  "anime-persos.js",
  "anime-pliages.js",
  "anime-objets.js",
  "anime-signes.js",
  "anime-souris.js",
  "anime-photo.js",
  "anime-fil.js",
  "anime-suite.js",
  "resa-vit.js",
  "plus-vivant.js",
  "plus-objets.js",
  "plus-courbe.js",
  "plus-vif.js",
  "plus-diapo-vit.js",
  "plus-soustitres.js",
];
let pret;
const prepare = () => pret || (pret = (async () => {
  const [py, mep, vrai, ici, polices, ...scripts] = await Promise.all([
    loadPyodide({ indexURL: new URL("pyodide/", import.meta.url).href }),
    texte("mep.py"), texte("vrai_site.py"), texte("ici.js"), texte("../polices/catalogue.json"), ...DU_SITE.map(f => texte("../" + f))]);
  const F = py.FS, pose = (c, t) => { F.mkdirTree(c.slice(0, c.lastIndexOf("/"))); F.writeFile(c, t); };
  pose("/atelier/mep.py", mep); pose("/atelier/vrai_site.py", vrai); pose("/atelier/ici.js", ici);
  DU_SITE.forEach((f, i) => pose("/atelier/editeur/" + f, scripts[i]));
  JSON.parse(polices).forEach(p => pose(`/atelier/editeur/polices/${p.s}/police.css`, ""));      // mep.py regarde seulement si une police est au logiciel
  py.runPython('import sys; sys.path.insert(0, "/atelier"); import vrai_site');
  return py;
})().catch(e => { pret = null; throw e; }));

onmessage = async ev => {
  const { n, demande } = ev.data;
  try {
    const py = await prepare();
    if (!demande) return postMessage({ n, ok: "" });      // seulement se préparer
    postMessage({ n, ok: py.globals.get("vrai_site").repond(demande) });
  } catch (e) { postMessage({ n, souci: String(e && e.message || e).trim().split("\n").pop() }); }
};
