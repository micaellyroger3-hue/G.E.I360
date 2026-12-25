const CACHE_NAME = 'gei360-shell-v81';
const APP_SHELL = [
  './',
  './index.html',
  './offline-manager.js?v=20261220-01',
  './manifest.webmanifest',
  './icon.svg',
  './modules.js?v=20261220-camera-await-02',
  './inventory-purchases.js?v=20261220-mobile-receiving-01',
  './sector-workflows.js?v=20261220-sector-branch-switch-01',
  './microbusiness-quickstart.css?v=20261220-01',
  './microbusiness-quickstart.js?v=20261220-01',
  './solo-pdv-quick-checkout.css?v=20261220-01',
  './solo-pdv-quick-checkout.js?v=20261220-01',
  './pdv-mobile.css?v=20261203-pdv-scan-01',
  './hr.js?v=20261119-07',
  './hr-time.js?v=20261123-01',
  './hr-time-compliance.js?v=20261123-01',
  './business-profiles.js?v=20261116-02',
  './sector-smart-stock.js?v=20261219-06'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('gei360-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html').then(cached => cached || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok && response.type === 'basic') {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
