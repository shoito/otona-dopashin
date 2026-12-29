// オフラインでも全テーマを使えるようにする。版ごとに全ファイルをまとめて保存し、そろってから切りかえる
const PRE = 'otona-dopashin-', CACHE = PRE + '37b84d138e', FILES = ["data/aichange.json", "data/llm.json", "data/qa.json", "data/design.json", "data/security.json", "data/english.json", "data/dialogue.json", "data/pm.json", "data/product.json", "data/team.json", "data/makerlaw.json", "data/keiei.json", "data/cogsci.json", "data/learnsci.json", "data/stats.json", "data/philosophy.json", "data/economics.json", "data/geopolitics.json", "data/energy.json", "data/history.json", "data/religion.json", "data/edupsych.json", "data/father.json", "data/teen.json", "data/thanatology.json", "data/care.json", "data/health.json", "data/money.json", "data/cryptoasset.json", "data/travel.json", "data/tsukuba.json", "data/arts.json", "data/catalog.json", "data/methods.json", "app/about.js", "app/backup.js", "app/budoux-ja.js", "app/content.js", "app/fsrs.js", "app/home.js", "app/keiei/calc.js", "app/keiei/fmt.js", "app/keiei/kits.js", "app/keiei/labs.js", "app/keiei/mount.js", "app/keiei/pages.js", "app/keiei/tax.js", "app/keiei/year.js", "app/legacy.js", "app/main.js", "app/phrase.js", "app/plan.js", "app/records.js", "app/search.js", "app/session.js", "app/settings.js", "app/speech.js", "app/state.js", "app/store.js", "app/themes.js", "app/ui.js", "app.css", "manifest.webmanifest", "apple-touch-icon.png", "favicon-32.png", "icon-512.png"];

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
