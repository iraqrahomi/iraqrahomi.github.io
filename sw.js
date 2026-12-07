// Service Worker for مرجع الأمن السيبراني
const CACHE_NAME = 'cyberref-v8-identity';
const PRECACHE = [
  '/',
  '/index.html',
  '/css/style.css',
  '/css/identity.css',
  '/js/site-ui.js',
  '/css/learning.css',
  '/js/app.js',
  '/js/articles-loader.js',
  '/js/books.js',
  '/data/articles.json',
  '/data/books.json',
  '/data/database.json',
  '/manifest.json',
  '/pages/tools.html',
  '/pages/ctf.html',
  '/pages/resources.html',
  '/pages/blog.html',
  '/pages/books.html',
  '/pages/start.html',
  '/pages/ai.html',
  '/js/prompts.js',
  '/css/prompts.css',
  '/data/prompts.json',
  '/pages/about.html',
  '/pages/commands.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('cyberref-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      let response;
      try {
        response = await fetch(event.request);
      } catch {
        const cached = await cache.match(event.request, { ignoreSearch: true });
        return cached || Response.error();
      }
      if (response.ok && !new URL(event.request.url).pathname.startsWith('/books/')) {
        await cache.put(event.request, response.clone()).catch(() => {});
      }
      return response;
    })()
  );
});

