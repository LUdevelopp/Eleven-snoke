// L'application s'ouvre sans réseau ; une nouvelle version est prise dès que le réseau est là.
const CACHE = 'conso-linky';
const FICHIERS = ['./', 'app.css', 'manifest.webmanifest', 'icones/icone.svg', 'icones/180.png',
  ...['app', 'calcul', 'dom', 'exemple', 'graphe', 'lecture', 'stock', 'temps'].map((n) => `js/${n}.js`)];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const reponse = await fetch(e.request, { cache: 'no-cache' });
      if (reponse.ok) await cache.put(e.request, reponse.clone());
      return reponse;
    } catch (erreur) {
      const garde = await cache.match(e.request, { ignoreSearch: true });
      if (garde) return garde;
      throw erreur;
    }
  })());
});
