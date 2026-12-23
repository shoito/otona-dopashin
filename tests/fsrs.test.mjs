// 復習間隔の計算が、FSRS-6 の公式実装（ts-fsrs）の値と一致するか
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { next, recall, interval } from '../src/app/fsrs.js';

const { cases, source } = JSON.parse(readFileSync(new URL('fsrs.golden.json', import.meta.url)));
const near = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b)), `${m}: ${a} と ${b}`);

test(`${source} と同じ値になる（${cases.length}通りの解き方）`, () => {
  for (const { q, states, iv, r } of cases) {
    let m = null;
    q.forEach(([g, t], i) => { m = next(m, t, g); near(m.s, states[i][0], `安定度 ${JSON.stringify(q)}`); near(m.d, states[i][1], '難しさ'); });
    [.85, .9, .95].forEach((k, i) => assert.equal(interval(m.s, k), iv[i], `間隔 ${JSON.stringify(q)}`));
    [1, 7, 30].forEach((t, i) => near(recall(m.s, t), r[i], '見込み'));
  }
});
test('思い出せた問題は間隔がのび、忘れた問題は翌日に戻る', () => {
  let m = null, last = 0;
  for (let i = 0; i < 6; i++) { const t = m ? interval(m.s, .9) : 0; m = next(m, t, 3); const iv = interval(m.s, .9); assert.ok(iv > last); last = iv; }
  const f = next(m, last, 1); assert.ok(f.s < m.s / 5); assert.ok(f.d > m.d);
});
