// Pamięć podręczna aplikacji: strona działa i pokazuje ostatni grafik bez zasięgu.
// Po każdej zmianie plików podnieś numer wersji, żeby telefony pobrały nowe pliki.
const WERSJA = 'grafik-v2';
const PLIKI = ['./', 'index.html', 'app.js', 'api.js', 'secs.js', 'manifest.json', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(x => x !== WERSJA).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});

// Pliki aplikacji: najpierw sieć (świeża wersja), bez sieci – kopia. Zapytań do Google nie dotykamy.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(r => { const k = r.clone(); caches.open(WERSJA).then(c => c.put(e.request, k)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
