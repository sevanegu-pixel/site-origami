/* Origami Atelier : la billetterie du téléphone (billetterie.html) s'ouvre même sans réseau. Il ne s'occupe que de cette page et de ses fichiers, qu'il prend d'abord
   sur le réseau, pour être à jour, et dans le téléphone s'il ne répond pas assez vite. Rien de Google n'est gardé ici. */
"use strict";
const COFFRE = "mep-billetterie-1", PATIENCE = 4000;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", ev => ev.waitUntil(self.clients.claim()));
self.addEventListener("message", ev => { const l = (ev.data || {}).garde; if (Array.isArray(l)) ev.waitUntil(caches.open(COFFRE).then(c => Promise.all(l.map(u => fetch(u).then(r => r.ok ? range(c, new Request(u), r) : 0).catch(() => 0))))); });
async function range(c, q, r) {       // une seule version de chaque fichier
  const u = new URL(q.url), vieux = (await c.keys()).filter(k => new URL(k.url).pathname === u.pathname && k.url !== q.url); await c.put(q.url, r.clone ? r.clone() : r); await Promise.all(vieux.map(k => c.delete(k)));
}
self.addEventListener("fetch", ev => {
  const q = ev.request, u = new URL(q.url); if (q.method !== "GET" || u.origin !== self.location.origin) return;
  ev.respondWith((async () => {
    const c = await caches.open(COFFRE), garde = () => c.match(q.url, { ignoreSearch: true }); let fini = false;
    const reseau = fetch(q).then(async r => { if (r.ok) await range(c, q, r.clone()); return r; });
    const tard = new Promise(ok => setTimeout(async () => { if (!fini) { const r = await garde(); if (r) ok(r); } }, PATIENCE));
    try { const r = await Promise.race([reseau, tard]); fini = true; return r; } catch (e) { fini = true; const r = await garde(); if (r) return r; throw e; }
  })());
});
