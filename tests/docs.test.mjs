// 説明書：学習法のカードが最新か、挙げた研究が参考文献にあるか
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { ROOT } from '../scripts/content.mjs';
import { CARDS, DOC, IMG, image, withCards } from '../scripts/method-cards.mjs';

const doc = readFileSync(DOC, 'utf8'), refs = doc.slice(doc.indexOf('## 参考文献'));
test('学習法のカードの画像と、説明書の並びが最新（node scripts/method-cards.mjs で作り直す）', () => {
  assert.deepEqual(readdirSync(IMG).sort(), CARDS.map(k => k.id + '.svg').sort());
  for (const k of CARDS) assert.equal(readFileSync(join(IMG, k.id + '.svg'), 'utf8'), image(k), k.id);
  assert.equal(doc, withCards(doc)); assert.ok(CARDS.every(k => doc.includes(`methods/${k.id}.svg`)));
});
test('カードとアプリの画面で挙げた研究は、説明書の参考文献にある', () => {
  const about = readFileSync(join(ROOT, 'src/app/about.js'), 'utf8');
  const cited = [...CARDS.map(k => k.src).join('・').split('・'), ...[...about.matchAll(/（([A-Z][^（）]*\d{4})）/g)].map(m => m[1])];
  assert.ok(cited.length > 12);
  for (const c of cited) { const who = /^[A-Z][A-Za-z]+/.exec(c)[0]; for (const y of c.match(/\d{4}/g)) assert.ok(refs.split('\n').some(l => l.startsWith(`- ${who},`) && l.includes(`(${y})`)), `参考文献にない：${c}`); }
});
test('説明書のリンク先のファイルがある', () => {
  for (const f of ['README.md', 'CLAUDE.md', 'content/README.md', 'docs/learning-science.md', 'docs/design-tokens.md']) for (const m of readFileSync(join(ROOT, f), 'utf8').replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '').matchAll(/\]\((?!https?:|#)([^)#]+)|<img src="([^"]+)"/g)) assert.ok(existsSync(join(ROOT, dirname(f), m[1] || m[2])), `${f}: ${m[1] || m[2]}`);
});
