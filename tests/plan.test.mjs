// 今日の出題の組み立て
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from '../src/app/state.js';
import { planToday, planUnit, planTest, planTired, planTrace, SAME, interleave, newQuota, themeOfCard, stuck } from '../src/app/plan.js';

const D = 20000, unit = (t, u, n) => ({ id: `${t}/${u}`, cards: Array.from({ length: n }, (_, i) => `${t}/${u}${i}`) });
const book = { themes: { a: { units: [unit('a', 'p', 10), unit('a', 'q', 8)] }, b: { units: [unit('b', 'p', 9)] }, c: { units: [unit('c', 'p', 9)] } } };
book.has = id => !id.includes('gone');
const qs = p => p.steps.filter(s => s.t === 'q'), card = (due, s = 5) => [s, 5, due - 5, due, 2, 0];
const seeded = (seed = 1) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const state = (themes, cards = {}) => Object.assign(emptyState(D), { themes: Object.fromEntries(Object.entries(themes).map(([k, v], i) => [k, [v, i]])), cards });

test('はじめての日：要点を読んでから問題を解く。1単元は7問まで', () => {
  const p = planToday({ state: state({ a: 2, b: 2 }), book, day: D, n: 14, rnd: seeded() });
  assert.deepEqual(p.steps[0], { t: 'lesson', u: 'a/p' }); assert.deepEqual(p.units, ['a/p', 'b/p']); assert.equal(p.fresh, 14); assert.equal(p.review, 0);
  assert.equal(p.steps.filter(s => s.t === 'lesson').length, 2); assert.equal(new Set(qs(p).map(s => s.c)).size, 14);
});
test('1〜2問足りないときは、次の単元を始めずに、いまの単元から足して10問にそろえる', () => {
  for (const due of [0, 1, 2]) {
    const cards = Object.fromEntries(Array.from({ length: due }, (_, i) => ['b/p' + i, card(D - i)])), p = planToday({ state: state({ a: 2, b: 2 }, cards), book, day: D, n: 10, rnd: seeded() });
    assert.equal(qs(p).length, 10, `復習${due}問`); assert.equal(new Set(qs(p).map(s => s.c)).size, 10); assert.equal(p.review, due); assert.equal(p.units.length, due ? 1 : 2);
  }
});
test('復習と新しい単元をまぜる。最初は復習から', () => {
  const p = planToday({ state: state({ a: 2, b: 1 }, { 'b/p0': card(D), 'b/p1': card(D - 2), 'b/p2': card(D), 'b/p3': card(D - 1), 'b/p4': card(D + 3) }), book, day: D, n: 14, rnd: seeded() });
  assert.equal(p.review, 4); assert.equal(p.steps[0].k, 'review'); assert.ok(qs(p).every(s => s.c !== 'b/p4')); assert.deepEqual(p.units, ['a/p']);
  assert.equal(p.steps.filter(s => s.t === 'lesson').length, 1);
});
test('復習だけのテーマは新しい単元を出さず、休むテーマは何も出さない', () => {
  const p = planToday({ state: state({ a: 1, b: 0 }, { 'a/p0': card(D), 'b/p0': card(D) }), book, day: D, n: 14, rnd: seeded() });
  assert.deepEqual(qs(p).map(s => s.c), ['a/p0']); assert.equal(p.fresh, 0);
});
test('復習がたまっていても、2割は新しい問題にする', () => {
  assert.equal(newQuota(15, 200), 3); assert.equal(newQuota(15, 5), 10); assert.equal(newQuota(15, 0), 15);
  const cards = Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['b/x' + i, card(D - i, 5)])), p = planToday({ state: state({ a: 2, b: 1 }, cards), book, day: D, n: 15, rnd: seeded() });
  assert.equal(p.review, 12); assert.equal(p.fresh, 3); assert.equal(p.left, 28);
  assert.ok(qs(p).filter(s => s.k === 'review').every(s => +s.c.slice(3) < 12), 'まだ思い出せる見込みの高いものから');
});
test('1つのテーマだけから出すときは、「復習だけ」のテーマでも新しい単元を出す', () => {
  const s = state({ a: 2, b: 1 }, { 'a/p0': card(D), 'b/p0': card(D) }), p = planToday({ state: s, book, day: D, n: 8, only: 'b', rnd: seeded() });
  assert.ok(qs(p).every(x => x.c.startsWith('b/'))); assert.equal(p.review, 1); assert.equal(p.fresh, 7); assert.equal(s.themes.b[0], 1);
});
test('教材からなくなった問題は出さない', () => {
  assert.deepEqual(qs(planToday({ state: state({ a: 1 }, { 'a/gone': card(D), 'a/p1': card(D) }), book, day: D, n: 14, rnd: seeded() })).map(x => x.c), ['a/p1']);
});
test('今日もう解いた問題は、もう一度は出さない', () => {
  const s = state({ a: 1 }, { 'a/p0': [5, 5, D, D, 2, 0], 'a/p1': card(D) });
  assert.deepEqual(qs(planToday({ state: s, book, day: D, n: 14, rnd: seeded() })).map(x => x.c), ['a/p1']);
});
test('復習も新しい単元もない日は、忘れかけている順に出す', () => {
  const s = state({ a: 1 }, { 'a/p0': card(D + 9, 30), 'a/p1': card(D + 1, 2), 'a/p2': card(D + 4, 9) }), p = planToday({ state: s, book, day: D, n: 14, rnd: seeded() });
  assert.deepEqual(new Set(qs(p).map(x => x.c)), new Set(['a/p0', 'a/p1', 'a/p2'])); assert.ok(qs(p).every(x => x.k === 'extra'));
  assert.equal(planToday({ state: state({}), book, day: D, n: 14 }).steps.length, 0);
});
test('途中まで解いた単元は、残りの問題から始める', () => {
  const s = state({ a: 2 }, Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => ['a/p' + i, card(D + 9)]))); s.lessons['a/p'] = D - 1;
  const p = planToday({ state: s, book, day: D, n: 8, rnd: seeded() });
  assert.deepEqual(p.steps.slice(0, 4), [...[7, 8, 9].map(i => ({ t: 'q', c: 'a/p' + i, k: 'new' })), { t: 'lesson', u: 'a/q' }]); assert.equal(p.fresh, 8);
});
test('同じテーマの復習が続かないように並べる', () => {
  const ids = ['a/1', 'a/2', 'a/3', 'b/1', 'b/2', 'c/1'];
  for (let i = 1; i < 30; i++) { const o = interleave(ids, seeded(i)).map(themeOfCard); assert.equal(o.length, 6); assert.ok(o.every((t, k) => !k || t !== o[k - 1]), o.join()); }
});
test('単元の練習とまとめテスト', () => {
  const u = book.themes.a.units[0], s = state({ a: 2 }, { 'a/p3': card(D), 'a/p1': card(D + 9, 50) });
  const p = planUnit({ state: s, unit: u, day: D, n: 5 }); assert.equal(p[0].t, 'lesson'); assert.equal(p.length, 6); assert.ok(p.some(x => x.c === 'a/p3' && x.k === 'review')); assert.ok(!p.some(x => x.c === 'a/p1'));
  const t = planTest({ units: book.themes.a.units, rnd: seeded() }); assert.equal(t.length, 10); assert.equal(t.filter(x => x.c.startsWith('a/q')).length, 5);
});
test('つまずいている問題は、3回以上忘れてまだ覚えていないもの', () => {
  const s = state({ a: 1, b: 0 }, { 'a/p0': [2, 9, D, D + 1, 6, 4], 'a/p1': [30, 7, D, D + 30, 9, 3], 'a/p2': [2, 5, D, D + 1, 3, 2], 'b/p0': [2, 9, D, D + 1, 6, 5] });
  assert.deepEqual(stuck(s), ['a/p0']);
});
test('疲れた日の分：学んだ問題だけを4問。新しい問題・長い問題・休むテーマ・今日解いた問題は出さない', () => {
  const long = { ...book, long: id => id === 'a/p1' }, s = state({ a: 2, b: 1, c: 0 }, { 'a/p0': card(D), 'a/p1': card(D), 'a/p2': card(D - 40), 'a/p3': card(D - 1), 'a/p4': [5, 5, D, D, 2, 0], 'b/p0': card(D), 'b/p1': card(D - 2), 'c/p0': card(D), 'a/gone': card(D) });
  const p = planTired({ state: s, book: long, day: D, rnd: seeded() });
  assert.deepEqual(p.map(x => x.c).sort(), ['a/p0', 'a/p3', 'b/p0', 'b/p1'], '思い出せる見込みの高いものから'); assert.ok(p.every(x => x.t === 'q' && x.k === 'review'));
});
test('疲れた日の分：復習が足りなければ、忘れかけているものを足す。学んだ問題がなければ、何も出さない', () => {
  const s = state({ a: 2 }, { 'a/p0': card(D), 'a/p1': [60, 5, D - 1, D + 40, 2, 0], 'a/p2': card(D + 1, 2), 'a/p3': card(D + 3, 9), 'a/p4': card(D + 4, 10) }), p = planTired({ state: s, book, day: D, rnd: seeded() });
  assert.deepEqual(p.map(x => x.c).sort(), ['a/p0', 'a/p2', 'a/p3', 'a/p4']); assert.equal(p.filter(x => x.k === 'extra').length, 3);
  assert.deepEqual(planTired({ state: state({ a: 2 }), book, day: D }), []);
});
test('なぞる：前に学んだ単元を1つ選び、要点のあとに、その単元の学んだ問題だけを3問まで', () => {
  const s = state({ a: 2, b: 1, c: 0 }, { 'a/p0': card(D), 'a/p1': card(D + 3, 9), 'b/p0': card(D), 'b/p1': card(D - 1), 'b/p2': card(D - 2), 'b/p3': card(D + 2, 9), 'c/p0': card(D), 'c/p1': card(D), 'c/p2': card(D) });
  const p = planTrace({ state: s, book, day: D }); assert.deepEqual(p[0], { t: 'lesson', u: 'b/p' }); assert.deepEqual(p.slice(1).map(x => x.c).sort(), ['b/p0', 'b/p1', 'b/p2']);
  assert.deepEqual(planTrace({ state: state({ a: 2 }), book, day: D }), []);
});

const yest = (s = 1) => [s, 6, D - 1, D, 2, 1];// 前の日にまちがえて、今日また出す問題
test('復習が入りきらない日は、前の日と同じ問題を2問までにする。入りきる日は、全部出す', () => {
  const again = Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['b/p' + i, yest(9)])), old = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['c/x' + i, card(D - i)]));
  const same = p => qs(p).filter(x => x.c.startsWith('b/p')).length, go = cards => planToday({ state: state({ a: 2, b: 1, c: 1 }, cards), book, day: D, n: 10, rnd: seeded() });
  const p = go({ ...again, ...old }); assert.equal(same(p), SAME); assert.equal(p.review, 8); assert.equal(same(go(again)), 6);
  // ほかの復習が足りなければ、前の日と同じ問題で埋める
  const few = go({ ...again, ...Object.fromEntries(Object.entries(old).slice(0, 4)) }); assert.equal(few.review, 8); assert.equal(same(few), 4);
});
test('新しい問題のテーマは毎日替わる。1つの単元を何日かに分けて学んでいても、次のテーマへ進む', () => {
  const s = state({ a: 2, b: 2, c: 2 }, Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['a/x' + i, card(D - i)]))), seen = [];
  for (let d = D; d < D + 9; d++) for (const x of planToday({ state: s, book, day: d, n: 10, rnd: seeded() }).steps) {
    if (x.t === 'lesson') s.lessons[x.u] = d; else if (x.k === 'new') { const t = themeOfCard(x.c); s.cards[x.c] = [2, 5, d, d + 2, 1, 0]; s.begun[t] = d; if (seen.at(-1)?.[0] !== d) seen.push([d, t]); }
  }
  assert.equal(seen.map(x => x[1]).join(''), 'abcabcabc');
});
test('疲れた日の分：前の日と同じ問題は、ほかに出せるものがあれば1問まで。なければ出す', () => {
  const again = Object.fromEntries([0, 1, 2, 3].map(i => ['a/p' + i, yest(9)])), s = c => state({ a: 2, b: 1 }, c), ids = (c, n) => planTired({ state: s(c), book, day: D, n, rnd: seeded() }).map(x => x.c).sort();
  const more = { 'b/p0': card(D - 3), 'b/p1': card(D + 3, 9), 'b/p2': card(D + 2, 9) };
  assert.deepEqual(ids({ ...again, ...more }).filter(c => c[0] === 'b'), ['b/p0', 'b/p1', 'b/p2']); assert.equal(ids({ ...again, ...more }).length, 4);
  assert.deepEqual(ids({ ...again, ...more }, 1), ['b/p0'], '1問だけのときは、前の日と別の問題'); assert.equal(ids(again).length, 4);
});
test('なぞる：前の日になぞった単元とは別の単元を選ぶ', () => {
  const s = state({ a: 2, b: 1 }, { 'a/p0': card(D), 'a/p1': card(D), 'b/p0': card(D) }); assert.equal(planTrace({ state: s, book, day: D })[0].u, 'a/p');
  s.cur = { kind: 'tired', day: D - 1, res: [['a/p0', 1, 1, 1], ['a/p1', 1, 1, 1]] }; assert.equal(planTrace({ state: s, book, day: D })[0].u, 'b/p');
});
