/*
 * Tap Guardians service worker. Kept small on purpose:
 * - Pages always come from the network, so a new release shows up on the next launch; when the network is down the
 *   last copy of the game page is used, or offline.html if there is none.
 * - Files under /assets/ (code, art, sound) are served from the cache when there, and refreshed from the network in
 *   the background, so repeat launches are fast and art that changed without a new file name still updates (one
 *   launch later). A started game can keep running offline.
 * - Anything else (Supabase, Google sign-in, analytics) is never touched.
 */
const VERSION = 'tg-v1';
const PAGES = `${VERSION}-pages`;
const FILES = `${VERSION}-files`;
const OFFLINE = './offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll([OFFLINE, './icon-512-v2.png']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname === new URL('./', self.location).pathname) {
            const copy = res.clone();
            void caches.open(PAGES).then((c) => c.put('./', copy));
          }
          return res;
        })
        .catch(async () => {
          // The game page offline only when its code is cached too; any other page gets the offline screen.
          const home = url.pathname === new URL('./', self.location).pathname;
          return (home && (await caches.match('./'))) || (await caches.match(OFFLINE));
        }),
    );
    return;
  }

  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.open(FILES).then(async (cache) => {
        const hit = await cache.match(req);
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') void cache.put(req, res.clone());
            return res;
          })
          .catch(() => undefined);
        if (hit) {
          event.waitUntil(fresh);
          return hit;
        }
        return (await fresh) ?? Response.error();
      }),
    );
    return;
  }

  // Everything else of ours (icons, the manifest) from the network, falling back to any cached copy offline.
  event.respondWith(fetch(req).catch(async () => (await caches.match(req)) ?? Response.error()));
});
