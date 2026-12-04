/* Barcode Barang - service worker v1 */
var CACHE = 'barcode-v1';
var CORE = ['manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(CORE); }).catch(function() {}));
  self.skipWaiting();
});
self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(ks) {
    return Promise.all(ks.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  // API Supabase / Loyverse / Edge Function mesti live - jangan cache
  if (u.hostname.indexOf('supabase.co') >= 0) return;
  if (u.origin !== self.location.origin) {
    // CDN supabase-js: pakai cache kalau ada, update kat belakang
    if (u.hostname.indexOf('cdn.jsdelivr.net') >= 0) {
      e.respondWith(caches.open(CACHE).then(function(c) {
        return c.match(e.request).then(function(hit) {
          var f = fetch(e.request).then(function(res) { if (res.ok) c.put(e.request, res.clone()); return res; }).catch(function() { return hit; });
          return hit || f;
        });
      }));
    }
    return;
  }
  // Page: cuba network dulu (supaya update file baru terus dapat), offline baru pakai cache
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(function(res) {
      var copy = res.clone();
      caches.open(CACHE).then(function(c) { c.put(e.request, copy); });
      return res;
    }).catch(function() { return caches.match(e.request); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function(hit) {
    if (hit) return hit;
    return fetch(e.request).then(function(res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function(c) { c.put(e.request, copy); }); }
      return res;
    });
  }));
});
