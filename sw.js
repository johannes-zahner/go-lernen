// Offline-Kopie: Mit Netz kommt die neueste Fassung, ohne Netz sofort die gespeicherte. Antwortet das Netz nicht binnen 2 Sekunden, auch,
// und dann eine halbe Minute lang für alle Dateien, damit man bei schlechtem Empfang nur einmal wartet.
// Andere Spiele unter derselben Adresse haben eigene Speicher, gelöscht wird hier nur, was mit „go-lernen-“ beginnt.
const CACHE = 'go-lernen-2', FILES = ['./', 'index.html', 'css/style.css', 'js/core.js', 'js/ai.js', 'js/mini.js', 'js/why.js', 'js/lessons.js', 'js/art.js', 'js/board.js', 'js/app.js', 'js/learn.js', 'fonts/alegreya-sans-400.woff2', 'fonts/alegreya-sans-700.woff2', 'fonts/alegreya-sans-800.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('go-lernen-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
let weak = 0;                                                             // bis wann das Netz als schlecht gilt
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const key = u.origin + u.pathname, net = fetch(key, { cache: 'no-cache' }).then(async x => { if (x.ok) await (await caches.open(CACHE)).put(key, x.clone()); return x; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const old = await (await caches.open(CACHE)).match(key); if (!old) return net;
    if (navigator.onLine === false || Date.now() < weak) return old;
    const slow = new Promise(f => setTimeout(f, 2000)).then(() => { throw 0; });
    try { const x = await Promise.race([net, slow]); return x.ok ? x : old; } catch (x) { weak = Date.now() + 30000; return old; }
  })());
});
