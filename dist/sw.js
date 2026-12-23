// オフラインでも開けるようにする。いつも新しい版を先に取りにいき、つながらない・遅いときだけ保存した版を使う
// 保存するのは、入口ページ・開いたことのあるテーマ・入口ページが頼んだテーマ（始めたテーマと今日の5分）
const PRE = 'otona-dopashin-', CACHE = PRE + 'v1', WAIT = 4000;
const CORE = ['./', 'manifest.webmanifest', 'favicon-32.png', 'icon-512.png', 'apple-touch-icon.png'];
const keyOf = u => { const x = new URL(u); x.search = ''; x.hash = ''; x.pathname = x.pathname.replace(/\/index\.html$/, '/'); return x.href; };

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  // 同じドメインにある別のアプリ（ドパシンなど）のキャッシュにはさわらない
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

async function fresh(req, key) {
  const res = await fetch(req);
  if (res.ok && res.type === 'basic') { const c = await caches.open(CACHE); await c.put(key, res.clone()); }
  return res;
}
self.addEventListener('fetch', e => {
  const { request: q } = e;
  if (q.method !== 'GET' || !q.url.startsWith(self.registration.scope)) return;
  const key = keyOf(q.url), net = fresh(q, key);
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const old = await caches.match(key);
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), WAIT))]);
  })());
});
self.addEventListener('message', e => {
  const urls = e.data && e.data.keep;
  if (!Array.isArray(urls)) return;
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(urls.map(async u => {
    const url = new URL(u, self.registration.scope).href;
    if (url.startsWith(self.registration.scope) && !(await c.match(url))) await c.add(url).catch(() => {});
  }))));
});
