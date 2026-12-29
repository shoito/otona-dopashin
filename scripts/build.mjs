// 教材（content/）と画面（src/）から、公開するファイル一式（dist/）を作る。使い方：npm run build
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative } from 'node:path';
import { ROOT, loadContent, recallText, expandVariant } from './content.mjs';
import { forApp } from './method-cards.mjs';

const SRC = join(ROOT, 'src'), DIST = join(ROOT, 'dist');
const read = p => readFileSync(join(SRC, p), 'utf8');
const { courses, themes, errors } = loadContent();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

// ---------- 教材 ----------
// 図に入っている、ファイル単体で開いたとき用の色と、どの図にも同じ矢印の形は、ここで外す（矢印は index.html に1つだけ置く）
const figure = svg => svg.replace(/ xmlns="[^"]*"/, '').replace(/<style>[\s\S]*?<\/style>/, '').replace(/<marker id="vz[AH]"[\s\S]*?<\/marker>/g, '').replace('<defs></defs>', '');
const pic = f => f && [f.id, f.cap];

function card(k) {
  const recall = recallText(k), o = { id: k.id, q: k.q, a: k.a };
  if (k.ctx) o.c = k.ctx;
  if (k.from) o.w = k.from;
  if (k.say) { o.say = k.say; if (k.ja) o.ja = k.ja; }
  if (k.ng.length) o.ng = k.ng.map(([t, r]) => [t, r]);
  if (k.model.length) { o.m = k.model; o.v = k.variants.map(([t, r]) => { const v = expandVariant(k.model, t); return v && !v.whole && v.ng.length ? { s: v.s, x: v.ng, r } : null; }).filter(Boolean); if (!o.v.length) delete o.v; delete o.a; }
  if (k.exp.length) o.e = k.exp;
  if (k.fig) o.f = pic(k.fig);
  if (k.qfig) o.qf = pic(k.qfig);
  if (recall) o.r = recall === k.q ? 1 : recall;
  return o;
}

const files = new Map(), put = (p, body) => files.set(p, body);
const catalog = { courses: courses.map(c => ({ id: c.id, name: c.name, short: c.short, about: c.description, themes: c.themes })), themes: {} };
for (const T of Object.values(themes)) {
  catalog.themes[T.id] = {
    name: T.name, tag: T.tagline, course: T.course, terms: T.terms.length,
    long: Object.values(T.units).flatMap(U => U.cards.filter(k => k.model.length).map(k => k.id)),
    ch: T.chapters.map(ch => ({ id: ch.id, name: ch.name, units: ch.units.map(u => [u, T.units[u].name, T.units[u].cards.map(k => k.id)]) })),
  };
  put(`data/${T.id}.json`, JSON.stringify({
    use: Object.fromEntries(T.chapters.filter(ch => ch.use).map(ch => [ch.id, [ch.use.title, ch.use.text, ch.use.for]])),
    units: Object.fromEntries(Object.entries(T.units).map(([u, U]) => [u, { p: U.points, f: pic(U.fig), ex: U.ex, ...(U.lab && { lab: U.lab }), ...(U.more.length && { more: U.more }), ...(U.own && { own: U.own }), ...(U.src.length && { src: U.src }), k: U.cards.map(card) }])),
    ...(T.extras && { extras: T.extras.map(x => [x.id, x.name, x.text]) }), terms: T.terms, figs: Object.fromEntries(Object.entries(T.figs).map(([id, s]) => [id, figure(s)])),
  }));
}
put('data/catalog.json', JSON.stringify(catalog));
put('data/methods.json', JSON.stringify(forApp().map(([cat, title, sub, big, what, app, src, art]) => [cat, title, sub, big, what, app, src, art])));

// ---------- 画面 ----------
const walk = d => readdirSync(d).sort().flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(join(SRC, 'app'))) put('app/' + relative(join(SRC, 'app'), f), readFileSync(f, 'utf8'));
put('app.css', ['tokens.css', 'app.css'].map(f => read('styles/' + f)).join('\n'));
put('manifest.webmanifest', read('manifest.webmanifest'));
for (const f of walk(join(SRC, 'static'))) put(relative(join(SRC, 'static'), f), readFileSync(f));
const N = Object.values(themes).reduce((a, T) => a + Object.values(T.units).reduce((b, U) => b + U.cards.length, 0), 0);
const fill = s => s.replaceAll('{{themes}}', Object.keys(themes).length).replaceAll('{{questions}}', N.toLocaleString('en-US')).replaceAll('{{modules}}', walk(join(SRC, 'app')).filter(f => !f.includes('keiei')).map(f => `<link rel="modulepreload" href="app/${relative(join(SRC, 'app'), f)}">`).join('\n'));
put('index.html', fill(read('index.html')));

// 版の番号：中身が1文字でも変わると変わる。Service Worker は版ごとに全部を入れかえる
const hash = createHash('sha256'); for (const [p, b] of [...files].sort(([a], [b]) => a < b ? -1 : 1)) hash.update(p).update(b);
const version = hash.digest('hex').slice(0, 10);
put('sw.js', read('sw.js').replace('{{version}}', version).replace("'{{files}}'", JSON.stringify([...files.keys()].filter(p => p !== 'index.html')).replaceAll('","', '", "')));

// 以前の住所（テーマごとのページ）は、新しいテーマの画面へ送る
for (const T of Object.values(themes)) put(`${T.course}/${T.id}.html`, read('moved.html').replaceAll('{{id}}', T.id).replaceAll('{{name}}', T.name));

rmSync(DIST, { recursive: true, force: true });
for (const [p, body] of files) { mkdirSync(dirname(join(DIST, p)), { recursive: true }); writeFileSync(join(DIST, p), body); }
const kb = n => (n / 1024).toFixed(0) + 'KB', size = f => [...files].filter(([p]) => f(p)).reduce((a, [, b]) => a + Buffer.byteLength(b), 0);
console.log(`dist/ を作りました（版 ${version}）　${Object.keys(themes).length}テーマ・${N}問　教材 ${kb(size(p => p.startsWith('data/')))}・画面 ${kb(size(p => /^app|index/.test(p)))}`);
