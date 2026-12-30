// Offline-Kopie: Mit Netz kommt immer die neueste Fassung, ohne Netz (oder wenn es länger als 4 Sekunden dauert) die gespeicherte.
// Andere Spiele unter derselben Adresse haben eigene Speicher, gelöscht wird hier nur, was mit „go-lernen-“ beginnt.
const CACHE = 'go-lernen-1', FILES = ['./', 'index.html', 'css/style.css', 'js/core.js', 'js/ai.js', 'js/mini.js', 'js/lessons.js', 'js/art.js', 'js/board.js', 'js/app.js', 'js/learn.js', 'fonts/alegreya-sans-400.woff2', 'fonts/alegreya-sans-700.woff2', 'fonts/alegreya-sans-800.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('go-lernen-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const old = () => c.match(r, { ignoreSearch: true }), net = fetch(r.url, { cache: 'no-cache' }).then(x => { if (x.ok) c.put(u.origin + u.pathname, x.clone()); return x; });
    net.catch(() => {}); const slow = new Promise(f => setTimeout(f, 4000)).then(old).then(x => x || net);
    return Promise.race([net.catch(async x => (await old()) || Promise.reject(x)), slow]);
  }));
});
