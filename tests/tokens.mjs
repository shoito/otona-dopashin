// デザイントークンのチェック：直接の色コードが残っていないか、使っている var(--…) がすべて定義されているか、主な組み合わせのコントラスト
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib.mjs';
const read = p => readFileSync(join(ROOT, p), 'utf8');
const TOKENS = read('src/engine/tokens.css');
const defs = {};
for (const m of TOKENS.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) defs[m[1]] = m[2].trim();
const errors = [];

// 1. 直接の色コード（#rgb など）を書かない場所
const files = ['src/engine/style.css', 'src/engine/game.js', 'src/engine/viz.js', 'src/engine/core.js', 'src/engine/shorts.js', 'src/engine/nav.js', 'src/engine/template.html', 'site/index.html'];
for (const c of readdirSync(join(ROOT, 'content'), { withFileTypes: true }).filter(d => d.isDirectory()))
  for (const s of readdirSync(join(ROOT, 'content', c.name), { withFileTypes: true }).filter(d => d.isDirectory()))
    for (const f of ['visuals.js', 'generators.js', 'lessons.js', 'config.json']) if (existsSync(join(ROOT, 'content', c.name, s.name, f))) files.push(`content/${c.name}/${s.name}/${f}`);
const HEX = /(?<![\w$#'"(])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
for (const f of files) {
  const src = read(f).replace(/<meta name="theme-color" content="#[0-9a-fA-F]{6}"( media="[^"]*")?>/g, '');
  const hits = [...src.matchAll(HEX)].map(m => m[0]).filter(h => !/^#(fbE|\d{4})$/.test(h)); // #fbE は要素のID、#7119 などは電話番号
  if (hits.length) errors.push(`${f}: 直接の色コードが ${hits.length} か所（${[...new Set(hits)].slice(0, 5).join(' ')}）。tokens.css のトークンを使う`);
}
// 2. 使っている var(--…) が定義されているか
const LOCAL = new Set(['--x', '--y', '--d', '--math-size', '--subject-bg', '--sheet-h']);
for (const f of files) {
  for (const m of read(f).matchAll(/var\((--[a-z0-9-]+)/g)) if (!defs[m[1]] && !LOCAL.has(m[1])) { errors.push(`${f}: 未定義のトークン ${m[1]}`); break; }
}
// 3. コントラスト（WCAG）。ライトとダークの両方で計算する
const resolve = (v, mode, depth = 0) => {
  if (depth > 10) throw new Error('循環: ' + v);
  v = v.trim();
  let m = /^light-dark\((.*)\)$/.exec(v);
  if (m) { let d = 0, i = 0; const s = m[1]; for (; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') d--; else if (s[i] === ',' && !d) break; } return resolve(mode === 'light' ? s.slice(0, i) : s.slice(i + 1), mode, depth + 1); }
  m = /^var\((--[a-z0-9-]+)\)$/.exec(v); if (m) return resolve(defs[m[1]], mode, depth + 1);
  return v;
};
const lum = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// [文字の色, 背景の色, 必要な比]（文字は4.5、大きな文字や線・図形は3）
const PAIRS = [
  ['--color-text', '--color-bg', 4.5], ['--color-text', '--color-surface', 4.5], ['--color-text', '--color-surface-sunken', 4.5],
  ['--color-text-muted', '--color-bg', 4.5], ['--color-text-muted', '--color-surface', 4.5], ['--color-text-muted', '--color-surface-sunken', 4.5],
  ['--color-text-on-inverse', '--color-surface-inverse', 4.5], ['--color-text-on-inverse-muted', '--color-surface-inverse', 4.5],
  // 今日のクエスト（群青の面）と決定ボタン
  ['--hero-fg', '--hero-bg', 4.5], ['--hero-fg-muted', '--hero-bg', 4.5], ['--btn-primary-fg', '--btn-primary-bg', 4.5], ['--color-accent', '--color-on-accent', 4.5],
  ['--btn-secondary-fg', '--btn-secondary-bg', 4.5], ['--color-text', '--color-accent-soft', 4.5],
  ['--color-text-accent', '--color-surface', 4.5], ['--color-text-accent', '--color-bg', 4.5], ['--color-text-accent', '--color-surface-sunken', 4.5],
  ['--color-on-strong', '--color-success', 4.5], ['--color-on-strong', '--color-danger', 4.5],
  ['--color-text-success', '--color-success-soft', 4.5], ['--color-text-danger', '--color-danger-soft', 4.5], ['--color-text-success', '--color-surface', 4.5], ['--color-text-danger', '--color-surface', 4.5],
  ['--color-text-warning', '--color-warning-soft', 4.5], ['--color-text', '--color-success-soft', 4.5], ['--color-text', '--color-danger-soft', 4.5],
  ['--color-highlight', '--color-surface', 4.5], ['--color-success', '--color-surface', 3], ['--color-danger', '--color-surface', 3],
  ['--color-focus', '--color-surface', 3], ['--color-border-strong', '--color-surface', 3],
  ...[1, 2, 3, 4, 5, 6].map(i => [`--p-world-${i}`, '--color-surface', 3]),
  ...[1, 2, 3, 4, 5, 6].map(i => ['--p-white', `--p-world-${i}`, 4.5]),
];
const report = [];
for (const mode of ['light', 'dark']) for (const [fg, bg, need] of PAIRS) {
  const r = ratio(resolve(`var(${fg})`, mode), resolve(`var(${bg})`, mode));
  if (r < need) errors.push(`コントラスト不足（${mode}）: ${fg} / ${bg} = ${r.toFixed(2)}（${need}以上が必要）`);
  report.push(r);
}
if (errors.length) { console.error(errors.map(e => '✗ ' + e).join('\n')); console.error(`\n${errors.length} 件`); process.exit(1); }
console.log(`✓ デザイントークン：直接の色コードなし・未定義のトークンなし・コントラスト ${PAIRS.length * 2} 組（最小 ${Math.min(...report).toFixed(2)}）`);
