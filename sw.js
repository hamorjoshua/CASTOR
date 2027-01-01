
const scope = self.registration.scope;
const prefix = `castor:${scope}:`;
const cacheName = prefix + 'fbfb04d05b64';
const urls = ["index.html","icons/consuls-16.png","icons/consuls-180.png","icons/consuls-192.png","icons/consuls-32.png","icons/consuls-512.png","icons/consuls-maskable.png","manifest.webmanifest","assets/Bold-BE72Y0Oc.woff","assets/Regular-SvqfeLYq.woff","assets/atlas-C1oxGhsw.webp","assets/campaign-CtPcjj7U.webp","assets/cavor-CtOHLOU5.webp","assets/ceremony-BltojLVF.webp","assets/cinzel-DMUuCU8H.woff2","assets/crossroads-CuR2jWeg.webp","assets/decorations-KYDzwDJ7.webp","assets/dismissal-BCW_Ludn.webp","assets/frontier-BgUqe9nN.webp","assets/granaries-DAh-MrF7.webp","assets/heartland-Cl9neq5y.webp","assets/index-B5mHFbAy.js","assets/index-C9MrcfGI.css","assets/inquiry-C92fKuD6.js","assets/inquiry-worker-DfP_3HIX.js","assets/maro-CQu7Kvj4.webp","assets/orlen-i1eiwzcr.webp","assets/pass-7WeGph-y.webp","assets/peninsula-BElBbbR9.webp","assets/player-BDeD-PGN.webp","assets/source-serif-4-DMe4EKeb.woff2","assets/source-serif-4-italic-B-rCj6ir.woff2","assets/vellor-BUiLo4e2.webp","assets/war-camps-DikWlLhE.webp"].map((path) => new URL(path, scope).href);
const index = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
  if (event.data === 'clean-caches') event.waitUntil(cleanCaches());
});

// Each page asks for this once it has loaded. Older caches stay while another window may still need them,
// or while a newer version is downloading or waiting, because its cache would look out of date from here.
async function cleanCaches() {
  const keys = await caches.keys();
  const windows = (await self.clients.matchAll({includeUncontrolled:true})).filter(client => client.url.startsWith(scope));
  if (windows.length > 1 || self.registration.installing || self.registration.waiting) return;
  for (const key of keys) {
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // During an explicitly requested update, other windows may still use old hashed assets.
    if (!(await self.clients.matchAll({includeUncontrolled:true})).some(client => client.url.startsWith(scope))) {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => await cache.match(index) || fetch(request))
    );
  } else if (!urls.includes(request.url) && request.url.startsWith(new URL('assets/', scope).href)) {
    event.respondWith((async () => {
      for (const key of await caches.keys()) {
        if (!key.startsWith(prefix)) continue;
        const found = await caches.match(request, {cacheName:key});
        if (found) return found;
      }
      return fetch(request);
    })());
  } else if (urls.includes(request.url)) {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => await cache.match(request.url) || fetch(request))
    );
  }
});
