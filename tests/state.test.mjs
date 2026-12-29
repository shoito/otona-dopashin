// 学習の記録：採点・連続日数・2台の記録を合わせる・以前の版からの引き継ぎ・バックアップ
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, repair, grade, ink, addLog, days, streak, merge, dayOf, dateOf, pace, setTheme, PACE } from '../src/app/state.js';
import { fromLegacy, readLegacy } from '../src/app/legacy.js';
import { encode, decode } from '../src/app/backup.js';

const D = 20000;

test('1日は午前4時に切りかわる', () => {
  const at = (h, m = 0) => dayOf(new Date(2026, 11, 23, h, m).getTime());
  assert.equal(at(3, 59), at(12) - 1); assert.equal(at(4), at(23, 59));
  assert.deepEqual(dateOf(at(12)), { y: 2026, m: 12, d: 23, w: 2 });
});
test('採点すると次に出す日が決まり、濃さが変わる', () => {
  const a = grade('t/a', null, 3, D, .9); assert.equal(a[3], D + 2); assert.equal(ink(a, D), 1);
  const b = grade('t/a', a, 3, D + 2, .9); assert.ok(b[3] >= D + 12); assert.equal(ink(b, D + 3), 2);
  const c = grade('t/a', b, 1, b[3], .9); assert.equal(c[3], b[3] + 1); assert.equal(c[5], 1); assert.equal(ink(c, c[2]), 1);
  assert.equal(ink(null, D), 0);
  assert.deepEqual(a, grade('t/a', null, 3, D, .9), '同じ入力なら同じ結果');
});
test('連続日数：7日に1日までの休みは途切れない', () => {
  const L = (...d) => Object.fromEntries(d.map(x => [D + x, [5, 5, 0, 0, 60, 5]]));
  assert.equal(streak({}, D), 0);
  assert.equal(streak(L(0, -1, -2), D), 3);
  assert.equal(streak(L(-1, -2), D), 2, '今日まだでも続いている');
  assert.equal(streak(L(0, -1, -3, -4), D), 4, '1日休み');
  assert.equal(streak(L(-2, -3), D), 2, 'きのう休んでも、今日やれば続く');
  assert.equal(streak(L(0, -3, -4), D), 1, '2日続けて休むと切れる');
  assert.equal(streak(L(0, -2, -4, -5), D), 2, '休みが7日より近いと切れる');
  assert.equal(streak(L(0, -1, -2, -3, -4, -5, -7, -8), D), 8);
});
test('1問にかかる時間は最近の記録から決める', () => {
  const s = log => ({ log });
  assert.equal(pace(s({}), D), PACE); assert.equal(pace(s({ a: { [D]: [10, 8, 0, 0, 450, 0] } }), D), PACE, '20問までは目安のまま');
  assert.equal(pace(s({ a: { [D]: [30, 20, 0, 0, 1200, 0] } }), D), 40); assert.equal(pace(s({ a: { [D - 20]: [30, 20, 0, 0, 1200, 0] } }), D), PACE, '古い記録は使わない');
});
test('以前の版から引き継いだ、時間のない記録で、1問の時間が短くならない', () => {
  const now = { [D - 1]: [10, 8, 0, 0, 350, 0], [D]: [10, 8, 0, 0, 350, 0] };
  assert.equal(pace({ log: { a: now, v1: { [D - 5]: [60, 50, 0, 0, 0, 0], [D]: [40, 30, 0, 0, 0, 0] } } }, D), 35); assert.equal(pace({ log: { v1: { [D]: [80, 60, 0, 0, 0, 0] } } }, D), PACE);
});
test('2台の記録を合わせる：新しい答えが残り、くり返しても増えない', () => {
  const a = emptyState(D), b = emptyState(D); a.dev = 'aaaaa'; b.dev = 'bbbbb';
  a.cards = { 'x/1': [5, 5, D, D + 5, 2, 0], 'x/2': [3, 5, D - 3, D, 1, 0] }; b.cards = { 'x/1': [2, 6, D - 1, D + 1, 3, 1], 'x/2': [9, 5, D - 1, D + 8, 2, 0], 'x/3': [1, 7, D, D + 1, 1, 0] };
  addLog(a, D, [10, 8, 5, 4, 200, 5]); addLog(b, D, [6, 6, 6, 6, 90, 0]);
  a.themes = { x: [2, 100] }; b.themes = { x: [1, 200], y: [2, 50] }; a.use = { 'x/c': ['前', 1] }; b.use = { 'x/c': ['あと', 2] };
  const m = merge(a, b), again = merge(merge(m, b), a);
  assert.deepEqual(m.cards, { 'x/1': a.cards['x/1'], 'x/2': b.cards['x/2'], 'x/3': b.cards['x/3'] });
  assert.deepEqual(days(m)[D], [16, 14, 11, 10, 290, 5]); assert.deepEqual(m.themes, { x: [1, 200], y: [2, 50] }); assert.equal(m.use['x/c'][0], 'あと');
  assert.deepEqual(again.cards, m.cards); assert.deepEqual(days(again), days(m));
  assert.equal(a.cards['x/3'], undefined, '元の記録は変わらない');
});
test('こわれた保存データでも動く', () => {
  assert.equal(repair(null).v, 3); assert.equal(repair({ v: 1 }).v, 3);
  const s = repair({ v: 3, cards: { a: [1, 5, D, D + 1, 1, 0], b: null, c: [0, 0, 0, 0] }, log: null, set: { min: 10 } });
  assert.deepEqual(Object.keys(s.cards), ['a']); assert.equal(s.set.min, 10); assert.equal(s.set.keep, .9); assert.deepEqual(s.log, {});
});

const OLD = {
  'otona-llm-v1': { xp: 900, first: D - 40, snd: true, lseen: { tk: 1, zu: 1 }, boss: { base: 3, safe: 0 }, myuse: { base: ' 社内の説明会で使う ' },
    log: { [D - 1]: { n: 12, c: 9 }, [D]: { n: 5, c: 5 } }, rv: { [D - 1]: { n: 6, c: 5 } },
    cards: { 'tk#1i2s5hp': { b: 5, due: D + 10, r: 6, l: 1, last: D - 4 }, 'zu#x1:qf1': { b: 1, due: D, r: 1, l: 0, last: D - 1 }, 'tk#gone': { b: 3, due: D, r: 3, l: 0, last: D }, 'tk#never': { b: 0, due: 0, r: 0 } } },
  'otona-pm-v1': { log: { [D - 9]: { n: 3, c: 1 } }, cards: { 'ev#aaa': { b: 8, due: D + 100, r: 9, l: 0, last: D - 20 } } },
  'otona-prefs': { snd: false, auto: true, when: '朝のコーヒーのあと' }, 'otona-empty-v1': { cards: {} },
};
const has = id => ['llm/1i2s5hp', 'llm/qf1', 'pm/aaa'].includes(id);
test('以前の版の記録を引き継ぐ', () => {
  const s = fromLegacy(OLD, has, D);
  assert.deepEqual(Object.keys(s.cards).sort(), ['llm/1i2s5hp', 'llm/qf1', 'pm/aaa']);
  assert.deepEqual(s.cards['llm/1i2s5hp'].slice(2), [D - 4, D + 10, 6, 1]); assert.equal(s.cards['llm/1i2s5hp'][0], 14);
  assert.equal(s.cards['pm/aaa'][0], 120); assert.equal(s.cards['pm/aaa'][3], D + 100);
  assert.deepEqual(days(s)[D - 1], [12, 9, 6, 5, 0, 0]); assert.equal(streak(days(s), D), 2);
  assert.deepEqual(s.themes, { llm: [2, 0], pm: [2, 0] }); assert.deepEqual(s.lessons, { 'llm/tk': D - 40 });
  assert.deepEqual(s.tests, { 'llm/base': [10, D - 1] }); assert.equal(s.use['llm/base'][0], '社内の説明会で使う');
  assert.equal(s.set.sound, 0); assert.equal(s.set.auto, 1); assert.equal(s.set.when, '朝のコーヒーのあと'); assert.deepEqual(s.from, { day: D, themes: 2, cards: 3 });
  assert.equal(fromLegacy({}, has, D).from, undefined);
});
test('学んでいたテーマが多いときは、最近の3つだけ続きを出す', () => {
  const o = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((t, i) => [`otona-${t}-v1`, { cards: { 'u#q': { b: 2, due: D, r: 2, l: 0, last: D - i } } }]));
  assert.deepEqual(Object.fromEntries(Object.entries(fromLegacy(o, () => true, D).themes).map(([k, v]) => [k, v[0]])), { a: 2, b: 2, c: 2, d: 1, e: 1 });
});
test('あとでほかのテーマにまとめたテーマの記録も引き継ぐ', () => {
  const c = (last, b = 2) => ({ b, due: last + 2, r: 2, l: 0, last });
  const s = fromLegacy({ 'otona-crypto-v1': { cards: { 'hs#q1': c(D - 9), 'hs#q2': c(D - 9) }, lseen: { hs: 1 }, log: { [D - 9]: { n: 2, c: 2 } } }, 'otona-security-v1': { cards: { 'hs#q1': c(D - 1, 4) }, log: { [D - 9]: { n: 3, c: 1 } } }, 'otona-negotiation-v1': { cards: { 'dc#q3': c(D - 5) } } }, id => ['security/q1', 'security/q2', 'dialogue/q3'].includes(id), D);
  assert.deepEqual(Object.keys(s.cards).sort(), ['dialogue/q3', 'security/q1', 'security/q2']); assert.equal(s.cards['security/q1'][2], D - 1, '同じ問題は、あとに解いたほう');
  assert.deepEqual(s.themes, { security: [2, 0], dialogue: [2, 0] }); assert.deepEqual(s.lessons, {}); assert.deepEqual(days(s)[D - 9], [5, 3, 0, 0, 0, 0]); assert.equal(s.from.themes, 2);
});
test('この端末に残っている以前の記録だけを読む', () => {
  const m = { 'otona-llm-v1': '{"cards":{}}', 'otona-bad-v1': '{', 'dopashin-x': '{}', 'otona:v3': '{}' }, k = Object.keys(m);
  assert.deepEqual(readLegacy({ length: k.length, key: i => k[i], getItem: x => m[x] }), { 'otona-llm-v1': { cards: {} } });
});
test('書き出したコードを読みもどせる。以前の版のコードも読める', async () => {
  const s = fromLegacy(OLD, has, D); setTheme(s, 'llm', 1); s.cur = { steps: [] };
  const code = await encode(s); assert.match(code, /^OTONA3:/);
  assert.deepEqual(await decode(code.replace(/(.{60})/g, '$1\n'), has), { ...s, cur: null });
  assert.deepEqual((await decode(JSON.stringify({ ...s, cur: null }), has)).cards, s.cards);
  const j = JSON.stringify({ v: 2, data: OLD }), gz = new Uint8Array(await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  for (const c of ['OTONA2:' + Buffer.from(gz).toString('base64'), 'OTONA2J:' + Buffer.from(j).toString('base64'), j]) assert.equal(Object.keys((await decode(c, has)).cards).length, 3);
  for (const bad of ['', 'こんにちは', 'OTONA3:xxxx', '{"v":2,"data":{}}', '{}']) await assert.rejects(decode(bad, has));
});

test('新しい問題を最後に解いた日（begun）がない以前の記録も読め、合わせるときは新しい日を残す', () => {
  const old = { v: 3, dev: 'x', cards: { 'a/1': [5, 5, D, D + 5, 1, 0] }, lessons: { 'a/p': D }, themes: { a: [2, 1] } }, a = repair(structuredClone(old)), b = repair(structuredClone(old));
  assert.deepEqual(a.begun, {}); assert.equal(a.cards['a/1'][3], D + 5); a.begun = { a: D, b: D - 3 }; b.begun = { a: D - 1, c: D };
  assert.deepEqual(merge(a, b).begun, { a: D, b: D - 3, c: D });
});
test('「店を1年」と「自分の数字」：前からある記録に足され、こわれた値は捨て、合わせるときは新しいほうを残す', () => {
  const old = emptyState(D); delete old.year; delete old.mine; old.cards['t/a'] = [5, 5, D, D + 5, 1, 0];
  const s = repair(JSON.parse(JSON.stringify(old))); assert.equal(s.year, null); assert.deepEqual(s.mine, {}); assert.ok(s.cards['t/a']);
  const odd = repair({ ...emptyState(D), year: { c: [0, 9], n: 1, at: 1 }, mine: { sales: '<b>', cash: 5 } }); assert.equal(odd.year, null); assert.deepEqual(odd.mine, { cash: 5 });
  const a = { ...emptyState(D), year: { c: [0], n: 0, at: 10 }, mine: { sales: 1 } }, b = { ...emptyState(D), year: { c: [0, 1], n: 0, at: 20 }, mine: { sales: 2, cash: 3 } };
  assert.deepEqual(merge(a, b).year.c, [0, 1]); assert.deepEqual(merge(b, a).year.c, [0, 1]); assert.deepEqual(merge(a, b).mine, { sales: 1, cash: 3 });
});
test('自分の会社の数字は、書き出しに入れない', async () => {
  const s = { ...emptyState(D), year: { c: [2], n: 0, at: 5 }, mine: { sales: 1234567 } }, back = await decode(await encode(s));
  assert.deepEqual(back.mine, {}); assert.deepEqual(back.year.c, [2]); assert.deepEqual(s.mine, { sales: 1234567 }, '元の記録はそのまま');
});
