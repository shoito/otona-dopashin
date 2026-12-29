// デザイントークン：直接の色や余白が混じっていないか、使っているトークンがあるか、文字と「記憶の濃さ」が見分けられるか
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/content.mjs';

const read = p => readFileSync(join(ROOT, p), 'utf8');
const TOKENS = read('src/styles/tokens.css'), CSS = read('src/styles/app.css'), defs = {};
for (const m of TOKENS.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) defs[m[1]] ??= m[2].trim();
const apps = readdirSync(join(ROOT, 'src/app'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => `src/app/${f}`);
const none = (list, what) => assert.equal(list.length, 0, `${what}\n  ${list.slice(0, 20).join('\n  ')}`);

test('色は tokens.css のトークンだけを使う', () => {
  const HEX = /(?<![\w&/#'"(-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi, bad = [];
  for (const f of ['src/styles/app.css', 'src/index.html', ...apps]) for (const m of read(f).replace(/<meta name="theme-color"[^>]*>/g, '').matchAll(HEX)) bad.push(`${f}: ${m[0]}`);
  none(bad, '直接の色コード');
});
test('余白・角丸・文字の大きさは、トークンだけを使う', () => {
  const bad = [];
  for (const m of CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?<![\w-])(padding|margin|gap|row-gap|column-gap|border-radius|font-size|font-weight)(-[a-z-]+)?:([^;}]+)/g)) {
    const v = m[3].replace(/var\(--[a-z0-9-]+\)|env\([^)]*\)|calc|max|min|!important|inherit|auto|[+*/() ,-]|(?<![\d.])(0|1|2|-1)(?![\d.])/g, '');
    if (v && !/^(\dpx|\d?\.?\d+em|inherit|50%|100%|vw)+$/.test(v)) bad.push(m[0]);
    if (/^font-size/.test(m[0]) && !/var\(--fs-|inherit/.test(m[3]) && !CSS.slice(Math.max(0, m.index - 40), m.index).includes('curve')) bad.push(m[0]);
  }
  none(bad, 'トークンでない寸法');
});
test('使っているトークンは、すべて決めてある', () => {
  const LOCAL = new Set(['--c', '--h', '--from', '--col']), bad = [];
  for (const f of ['src/styles/app.css', 'src/styles/tokens.css', ...apps]) for (const m of read(f).matchAll(/var\((--[a-z0-9-]+)/g)) if (!defs[m[1]] && !LOCAL.has(m[1]) && m[1] !== '--ink-' && m[1] !== '--money-') bad.push(`${f}: ${m[1]}`);
  // 図で使ってよいトークン
  for (const c of readdirSync(join(ROOT, 'content'), { withFileTypes: true }).filter(d => d.isDirectory())) for (const t of readdirSync(join(ROOT, 'content', c.name))) for (const f of readdirSync(join(ROOT, 'content', c.name, t, 'fig'))) for (const m of read(`content/${c.name}/${t}/fig/${f}`).matchAll(/var\((--[a-z0-9-]+)/g)) if (!defs[m[1]]) bad.push(`content/${c.name}/${t}/fig/${f}: ${m[1]}`);
  none([...new Set(bad)], '決めていないトークン');
});

// ---------- 見分けやすさ（ライトとダークの両方） ----------
const resolve = (v, mode, n = 0) => {
  assert.ok(n < 10, `循環: ${v}`); v = v.trim();
  let m = /^light-dark\((.*)\)$/.exec(v);
  if (m) { let d = 0, i = 0; for (; i < m[1].length; i++) { if (m[1][i] === '(') d++; else if (m[1][i] === ')') d--; else if (m[1][i] === ',' && !d) break; } return resolve(mode === 'light' ? m[1].slice(0, i) : m[1].slice(i + 1), mode, n + 1); }
  m = /^var\((--[a-z0-9-]+)\)$/.exec(v); return m ? resolve(defs[m[1]], mode, n + 1) : v;
};
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const PAIRS = [// [文字や線, 背景, 必要な差]（文字は4.5、大きな図形や線は3）
  ...['--color-bg', '--color-surface', '--color-surface-sunken'].flatMap(b => [['--color-text', b, 4.5], ['--color-text-muted', b, 4.5], ['--color-text-accent', b, 4.5]]),
  ['--color-on-accent', '--color-accent', 4.5], ['--color-on-accent-muted', '--color-accent', 4.5], ['--color-on-accent', '--color-accent-press', 4.5], ['--color-accent', '--color-on-accent', 4.5],
  ['--color-text-accent', '--color-accent-soft', 4.5], ['--color-text', '--color-selected', 4.5], ['--color-text-ok', '--color-ok-soft', 4.5], ['--color-text-ng', '--color-ng-soft', 4.5], ['--color-text', '--color-ok-soft', 4.5], ['--color-text', '--color-ng-soft', 4.5],
  ['--color-text-ok', '--color-bg', 4.5], ['--color-text-ng', '--color-bg', 4.5], ['--color-text-ng', '--color-surface', 4.5], ['--color-border-strong', '--color-surface', 3], ['--color-border-strong', '--color-bg', 2.9],
  ...['--color-surface', '--color-bg', '--color-surface-sunken'].flatMap(b => [['--money-in', b, 4.5], ['--money-out', b, 4.5], ['--money-main', b, 3]]), ['--money-main', '--color-surface', 4.5],
  ...['asset', 'debt', 'own'].map(x => ['--color-text', `--money-${x}`, 4.5]), ['--color-surface', '--color-text', 4.5], ['--color-text-ok', '--color-surface', 4.5],
  ...[1, 2, 3, 4, 5, 6].flatMap(i => [[`--p-world-${i}`, '--color-surface', 3], ['--p-white', `--p-world-${i}`, 4.5]]),
];
test('文字と線が、背景から読み取れる（WCAG 2 のコントラスト）', () => {
  const bad = [];
  for (const mode of ['light', 'dark']) for (const [f, b, need] of PAIRS) { const r = ratio(resolve(`var(${f})`, mode), resolve(`var(${b})`, mode)); if (r < need) bad.push(`${mode}: ${f} / ${b} = ${r.toFixed(2)}（${need}以上）`); }
  none(bad, 'コントラスト不足');
});
test('「記憶の濃さ」の4段が、順に濃くなり、隣と見分けられる', () => {
  const okL = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2104542553 * Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b) + .793617785 * Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b) - .0040720468 * Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); };
  for (const mode of ['light', 'dark']) {
    const L = [1, 2, 3, 4].map(i => okL(resolve(`var(--ink-${i})`, mode)) * (mode === 'light' ? -1 : 1));
    L.slice(1).forEach((x, i) => assert.ok(x - L[i] >= .06, `${mode}: ${i + 1}段と${i + 2}段の差 ${(x - L[i]).toFixed(3)}`));
    for (const b of ['--color-surface', '--color-bg']) assert.ok(ratio(resolve('var(--ink-1)', mode), resolve(`var(${b})`, mode)) >= 2, `${mode}: いちばん薄い段が ${b} から見えにくい`);
  }
});
test('text-wrap は使わない（Safari で、幅が余っていても行が変わる）', () => assert.doesNotMatch(readFileSync('src/styles/app.css', 'utf8'), /text-wrap/));
