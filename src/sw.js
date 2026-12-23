// オフラインでも全テーマを使えるようにする。版ごとに全ファイルをまとめて保存し、そろってから切りかえる
const PRE = 'otona-dopashin-', CACHE = PRE + '{{version}}', FILES = '{{files}}';

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  // ブラウザーが持っている古い控えは使わず、必ずサーバーから取る
  await c.addAll(['./', ...FILES].map(u => new Request(u, { cache: 'reload' })));
  // テーマごとにページが分かれていた以前の版からは、待たずに切りかえる
  if (await caches.has(PRE + 'v1')) await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  // 同じドメインにある別のアプリ（ドパシンなど）の保存分にはさわらない
  for (const k of await caches.keys()) if (k.startsWith(PRE) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const { request: q } = e, scope = self.registration.scope;
  if (q.method !== 'GET' || !q.url.startsWith(scope)) return;
  const path = q.url.slice(scope.length).replace(/[?#].*$/, '');
  const key = path === '' || path === 'index.html' ? './' : path;
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(key);
    if (hit) return hit;
    try { return await fetch(q); } catch (err) {
      // つながらないときに以前の住所を開いたら、保存してある画面へ送る
      const m = /^[a-z]+\/([a-z]+)\.html$/.exec(path);
      if (q.mode === 'navigate') return Response.redirect(scope + (m ? '#theme-' + m[1] : ''), 302);
      throw err;
    }
  })());
});
