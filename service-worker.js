const CACHE_NAME = 'pouchdb-pwa-v1';
const ASSETS_TO_CACHE = [
  './',
  'index.html',
  'app.js',
  'styles.css',
  'manifest.json',
  'https://cdn.jsdelivr.net/npm/pouchdb@9.0.0/dist/pouchdb.min.js',
  'icons/192.png',
  'icons/512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.map((key) => {
        if (key !== CACHE_NAME) return caches.delete(key);
      })
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  event.respondWith(
    caches.match(req)
      .then((cached) => {
        // Intenta primero desde la caché
        if (cached) return cached;
        
        // Si no está en caché, intenta desde la red
        return fetch(req).then(response => {
          // Si la respuesta es válida, guárdala en caché
          if (response && response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(req, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          // Si falla la red y es una navegación, devuelve index.html como fallback
          if (req.mode === 'navigate') {
            return caches.match('index.html');
          }
        });
      })
  );
});
