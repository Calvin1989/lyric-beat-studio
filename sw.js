/* 让在线版第二次打开更快，断网也能用。
   engine 和 lib 很大又不常变：存一份，以后都用存的。换了模型就把 BIG 的编号加一。
   页面本身：每次先问有没有新的，问不到（断网）才用存的，所以更新以后刷新就是新版 */
const BIG = 'lyric-big-1',
  PAGE = 'lyric-page-2',
  /* 照片素材会越加越多，跟着页面一起更新；用到哪张存哪张 */
  isBig = p => /^(engine|lib(?!\/(?:cutouts|places)))\//.test(p);
self.addEventListener('install', e => {
  e.waitUntil(
    (async () => {
      const r = await fetch('./', { cache: 'no-cache' }),
        c = await caches.open(PAGE),
        t = await r.clone().text();
      await c.put('./', r);
      const L = [...t.matchAll(/(?:src|href)="((?:dist|css|lib)\/[^"]+)"/g)].map(m => m[1]);
      await Promise.all(
        [...L, 'manifest.webmanifest', 'icon.svg'].map(async u => {
          const q = await fetch(u, { cache: 'no-cache' });
          if (q.ok) await (await caches.open(isBig(u) ? BIG : PAGE)).put(u, q);
        })
      );
      await self.skipWaiting();
    })()
  );
});
self.addEventListener('activate', e =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('lyric-') && k !== BIG && k !== PAGE) await caches.delete(k);
      await self.clients.claim();
    })()
  )
);
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url),
    root = new URL('./', self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  const path = u.pathname.slice(root.pathname.length);
  /* 说明里的图用不着存；视频是一段一段要的，存不了，断网时首页会显示封面图 */
  if (/^docs\/|\.mp4$/.test(path)) return;
  const big = isBig(path),
    key = path === 'index.html' || !path ? './' : path;
  e.respondWith(
    (async () => {
      const c = await caches.open(big ? BIG : PAGE),
        had = await c.match(key);
      if (big && had) return had;
      try {
        const r = await fetch(u.href, { cache: 'no-cache' });
        /* 存不下（空间满了）也照样给页面用 */
        if (r.ok) e.waitUntil(c.put(key, r.clone()).catch(() => {}));
        return r;
      } catch (x) {
        if (had) return had;
        throw x;
      }
    })()
  );
});
