// Carnet d'échecs : fonctionne hors ligne, prend la dernière version dès qu'il y a du réseau
const CACHE = "carnet-echecs-abd1f4db";
const FILES = ["./", "manifest.webmanifest", "chess.js", "icon-192.png", "icon-512.png", "fonts/anton.woff2", "fonts/archivo.woff2", "fonts/jetbrains-500.woff2", "fonts/jetbrains-700.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:"reload"}))))); self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^(carnet-echecs-|pg-)/.test(k) && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method === "POST" && u.origin === location.origin && u.pathname.endsWith("/partage")) return e.respondWith((async () => { // partie reçue du menu Partager
    let text = ""; try { const f = await e.request.formData(); for (const p of f.getAll("pgn")) if (p && p.text) text += (await p.text()) + "\n\n"; if (!text.trim()) text = [f.get("text"), f.get("title"), f.get("url")].filter(Boolean).join("\n"); } catch(x){}
    const c = await caches.open("carnet-partage"); await c.put("partage", new Response(text)); return Response.redirect("./#partage", 303);
  })());
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(u.pathname.includes("/moteur/") ? "carnet-moteur-17.1" : CACHE), hit = await c.match(e.request, {ignoreSearch:true});
    if (hit && e.request.mode !== "navigate") return hit;
    try { const r = await fetch(e.request, {cache:"no-cache", signal: hit ? AbortSignal.timeout(3000) : undefined}); if (r.ok && r.status === 200) c.put(e.request.mode === "navigate" ? "./" : e.request, r.clone()); return r; }
    catch(x){ return hit || Response.error(); }
  })());
});
