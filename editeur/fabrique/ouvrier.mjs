/* Origami Atelier : fabrique le vrai site dans l'ordinateur, sans connexion. Un fil à part (l'éditeur ne se fige pas) où Pyodide, qui est Python pour
   navigateur, exécute le même mep.py que GitHub : voir vrai_site.py. Reçoit { n, demande } (le JSON de vrai_site.repond), rend { n, ok } ou { n, souci }. */
import { loadPyodide } from "./pyodide/pyodide.mjs";

const texte = async u => {
  const r = await fetch(new URL(u, import.meta.url));
  if (!r.ok) throw new Error(u + " manque au logiciel");
  return r.text();
};
let pret;
const prepare = () => pret || (pret = (async () => {
  const [py, mep, vrai, ici, applique, vivant, textes, passage, decor, scenes, polices] = await Promise.all([
    loadPyodide({ indexURL: new URL("pyodide/", import.meta.url).href }),
    texte("mep.py"), texte("vrai_site.py"), texte("ici.js"), texte("../applique.js"), texte("../vivant.js"), texte("../anime-texte.js"), texte("../passage.js"), texte("../anime-decor.js"), texte("../anime-scenes.js"), texte("../polices/catalogue.json")]);
  const F = py.FS, pose = (c, t) => { F.mkdirTree(c.slice(0, c.lastIndexOf("/"))); F.writeFile(c, t); };
  pose("/atelier/mep.py", mep); pose("/atelier/vrai_site.py", vrai); pose("/atelier/ici.js", ici);
  pose("/atelier/editeur/applique.js", applique); pose("/atelier/editeur/vivant.js", vivant); pose("/atelier/editeur/anime-texte.js", textes); pose("/atelier/editeur/passage.js", passage);
  pose("/atelier/editeur/anime-decor.js", decor); pose("/atelier/editeur/anime-scenes.js", scenes);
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
