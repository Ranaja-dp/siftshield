const CACHE_PREFIX = 'siftshield-';
const CACHE_NAME = `${CACHE_PREFIX}shell-v3`;
const BASE_URL = self.registration.scope;
const APP_SHELL = [
  BASE_URL,
  new URL('index.html', BASE_URL).toString(),
  new URL('manifest.webmanifest', BASE_URL).toString(),
  new URL('icon.svg', BASE_URL).toString(),
  new URL('icon-192.png', BASE_URL).toString(),
  new URL('icon-512.png', BASE_URL).toString(),
];
const OFFLINE_PAGE = new URL('index.html', BASE_URL).toString();

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

  // This MVP has no share-target route. Do not forward query-bearing navigations
  // to the host, where URL parameters could be captured in request logs.
  if (request.mode === 'navigate') {
    if (requestUrl.search) {
      event.respondWith(caches.open(CACHE_NAME).then((cache) => cache.match(OFFLINE_PAGE)));
      return;
    }
    event.respondWith(fetch(request).catch(() =>
      caches.open(CACHE_NAME).then((cache) => cache.match(OFFLINE_PAGE))
    ));
    return;
  }

  // Resource URLs with query parameters are fetched but never cached.
  if (requestUrl.search) {
    event.respondWith(fetch(request));
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    })
  );
});
