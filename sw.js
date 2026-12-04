// Screenshots and the avatar come from this cache for 24 hours; after that the next visit fetches a fresh copy.
const CACHE = 'ghz-img-v1';
const DAY = 24 * 60 * 60 * 1000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Only this page's own images; the project apps that share this origin keep their own caching.
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith('/assets/') || !/\.(jpe?g|png|webp)$/i.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request);
    if (hit && Date.now() - Number(hit.headers.get('x-cached-at') || 0) < DAY) return hit;
    try {
      const res = await fetch(e.request);
      if (res.ok) {
        const h = new Headers(res.headers); h.set('x-cached-at', String(Date.now()));
        await cache.put(e.request, new Response(await res.clone().blob(), { status: res.status, headers: h }));
      }
      return res;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  })());
});
