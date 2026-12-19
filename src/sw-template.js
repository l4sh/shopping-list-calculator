/* Service worker. The build fills in the version and asset list below (see vite.config.ts). */
const VERSION = __VERSION__;
const ASSETS = __ASSETS__;
const CACHE = `slc-${VERSION}`;
const scope = self.registration.scope;

self.addEventListener('install', (event) => {
  // No skipWaiting: a new version takes over once every window of the old one has closed.
  // cache: 'reload' skips the HTTP cache, so an older index.html can never be stored next to
  // this build's hashed assets.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(ASSETS.map((a) => new Request(new URL(a, scope), { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('slc-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  if (req.mode === 'navigate') {
    // Every page is the single app shell.
    event.respondWith(
      caches.match(new URL('index.html', scope).href).then((hit) => hit || fetch(req)),
    );
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
