const prefix = 'wardrobe-shell:' + self.registration.scope + ':';
const cacheName = prefix + '1';
const shell = ['./','./index.html','./style.css','./app.mjs','./style-engine.mjs',
  './storage.mjs','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
const assets = new Set(shell.map(path => new URL(path,self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    shell.map(path => new Request(new URL(path,self.registration.scope),{cache:'reload'})))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate' &&
      (url.pathname === new URL('./',self.registration.scope).pathname ||
       url.pathname === new URL('./index.html',self.registration.scope).pathname)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match('./index.html')).then(hit => hit ?? fetch(request)));
  } else if (assets.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(request)).then(hit => hit ?? fetch(request)));
  }
});
