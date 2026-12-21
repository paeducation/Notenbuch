const CACHE_NAME = 'notenbuch-v559';
const ASSETS = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  // Jede Datei einzeln und am Cache vorbei holen (wie bei der Update-Prüfung), statt cache.addAll():
  // addAll() respektiert den HTTP-Cache und könnte sonst ausgerechnet beim Installieren eine
  // veraltete index.html erwischen und dauerhaft als "neueste Version" ablegen.
  event.waitUntil(
    Promise.all(ASSETS.map((url) =>
      fetch(url, {cache: 'no-store'}).then((res) => {
        if(!res.ok) throw new Error('Abruf fehlgeschlagen: ' + url);
        return caches.open(CACHE_NAME).then((cache) => cache.put(url, res));
      })
    )).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request, {cache: 'no-cache'}).then((networkResponse) => {
        if(networkResponse && networkResponse.status === 200){
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      }).catch((err) => {
        if(cached) return cached;
        throw err; // kein Cache-Fallback vorhanden -> echten Netzwerkfehler durchreichen statt "undefined" zurückzugeben
      });
      return cached || fetchPromise;
    })
  );
});
