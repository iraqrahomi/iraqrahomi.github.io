// App-only offline support. PDF downloads and other GitHub Pages projects bypass this worker.
const CACHE_NAME = 'cyberref-v12-customizer';
const CORE = ["/", "/index.html", "/404.html", "/offline.html", "/css/offline.css", "/css/utilities.css", "/css/style.css", "/css/identity.css", "/css/learning.css", "/css/prompts.css", "/js/security.js", "/js/site-ui.js", "/js/app.js", "/js/articles-loader.js", "/js/books.js", "/js/prompts.js", "/assets/icons/logo.svg", "/assets/icons/favicon.svg", "/manifest.json"];
const OPTIONAL = ["/pages/about.html", "/pages/ai.html", "/pages/article-ad.html", "/pages/article-burp.html", "/pages/article-kali.html", "/pages/article-owasp.html", "/pages/article-sqli.html", "/pages/blog.html", "/pages/book-black-hat-python.html", "/pages/book-bug-bounty-rfi.html", "/pages/book-comptia-security-plus.html", "/pages/book-hacker-roadmap.html", "/pages/books.html", "/pages/claude-skills.html", "/pages/commands.html", "/pages/ctf.html", "/pages/deploy.html", "/pages/linux-book-review.html", "/pages/resources.html", "/pages/start.html", "/pages/tools.html", "/data/articles.json", "/data/books.json", "/data/database.json", "/data/prompts.json"];
const appRequest = url => url.pathname === '/' || CORE.includes(url.pathname) || OPTIONAL.includes(url.pathname) || url.pathname.startsWith('/assets/');
const cacheKey = url => url.origin + url.pathname;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE.map(path => new Request(new URL(path,self.location.origin), { cache:'reload' })));
    await Promise.allSettled(OPTIONAL.map(path => cache.add(new Request(new URL(path,self.location.origin), { cache:'reload' }))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('cyberref-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
async function network(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try { return await fetch(request, { signal:controller.signal, cache:'no-cache' }); }
  finally { clearTimeout(timer); }
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !appRequest(url)) return;
  event.respondWith((async () => {
    let cache;
    try { cache = await caches.open(CACHE_NAME); }
    catch { return fetch(event.request); }
    const key = cacheKey(url);
    const cached = await cache.match(key);
    try {
      const response = await network(event.request);
      if (response.ok) {
        await cache.put(key, response.clone()).catch(() => {});
        return response;
      }
      if (response.status < 500 || !cached) return response;
    } catch { /* Continue to the cached page or explicit offline fallback. */ }
    if (cached) return cached;
    if (event.request.mode === 'navigate') {
      const fallback = await cache.match(self.location.origin + '/offline.html');
      if (fallback) return new Response(await fallback.text(), { status:503, headers:{'Content-Type':'text/html; charset=utf-8'} });
    }
    return Response.error();
  })());
});
