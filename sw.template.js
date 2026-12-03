// Service worker do app. O build (vite.config.ts) preenche ARQUIVOS e VERSAO.
const VERSAO = 'dev';
const ARQUIVOS = [];
const CACHE = `marcenaria-${VERSAO}`;
const BASE = self.registration.scope;

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const urls = [BASE, ...ARQUIVOS.map((a) => new URL(a, BASE).href)];
      // allSettled: se um arquivo opcional (ex.: ícone) faltar, o resto é guardado do mesmo jeito.
      await Promise.allSettled(urls.map((u) => cache.add(u)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(
        nomes.filter((n) => n.startsWith('marcenaria-') && n !== CACHE).map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (evento) => {
  const req = evento.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  evento.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      let achado = await cache.match(req, { ignoreSearch: true });
      if (!achado && req.mode === 'navigate') {
        achado = (await cache.match(BASE)) || (await cache.match(new URL('index.html', BASE).href));
      }
      if (achado) return achado;
      try {
        const resposta = await fetch(req);
        if (resposta.ok) cache.put(req, resposta.clone());
        return resposta;
      } catch {
        return Response.error();
      }
    })(),
  );
});
