// テーマ「経営とお金」：動かす図の計算がこわれないか、めあてを達成できるか、パン屋の数字のつじつまが合うか
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../scripts/content.mjs';
import { DEALS, Y1, Y2, Y3, assets, breakEven, cashRun, plOf, rights } from '../src/app/keiei/calc.js';
import { KITS } from '../src/app/keiei/kits.js';
import { labOf } from '../src/app/keiei/labs.js';
import { MONTHS, eventOf, ifs, left, play, right, sum } from '../src/app/keiei/year.js';

const T = loadContent().themes.keiei, sumOf = o => Object.values(o).reduce((a, b) => a + b, 0), BROKEN = /NaN|undefined|Infinity|\[object/;
const none = (list, what) => assert.equal(list.length, 0, `${what}\n  ${list.slice(0, 20).join('\n  ')}`);
/** 毎回同じ並びになる乱数 */
const dice = seed => n => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n; };
/** 図のつまみ：[印, 名前, 最小, 最大, 刻み, はじめ] */
const OWN = { dep: [['y', '', 2, 10, 1, 5]], kuro: [['wait', '', 0, 4, 1, 3], ['pay', '', 0, 3, 1, 1], ['grow', '', 0, 20, 1, 5]], bep: [['price', '', 200, 450, 10, 300], ['unit', '', 50, 250, 10, 100], ['fixed', '', 20, 100, 5, 60], ['qty', '', 0, 8000, 100, 3500]] };

test('「動かす図」と書いた単元には図があり、図のある単元にはその説明がある', () => {
  const bad = [];
  for (const [id, U] of Object.entries(T.units)) { const L = labOf(id); if (!!U.lab !== !!L?.draw) bad.push(id); else if (L) { const s = L.init(), h = (L.sliders?.(s) || '') + L.draw(s) + (L.aims?.(s) || ''); if (BROKEN.test(h)) bad.push(`${id}: ${h.match(BROKEN)[0]}`); } }
  for (const id of Object.keys(KITS)) if (!T.units[id]) bad.push(`${id} という単元はない`);
  none(bad, '動かす図の誤り');
});
test('分ける・さがす・ならべる図の答えがそろっている', () => {
  const bad = [];
  for (const [id, { kit: k }] of Object.entries(KITS)) {
    if (k?.type === 'sort' && !k.items.every(x => k.box.some(b => b[0] === x[1]) && x[2])) bad.push(`${id}: 分ける先か理由がない`);
    if (k?.type === 'find' && !(k.rows.some(r => r[2]) && k.rows.some(r => !r[2]))) bad.push(`${id}: 気になる行と、そうでない行の両方が要る`);
    if (k?.type === 'line') { const n = k.steps.length, L = labOf(id), s = L.init(); if ([...k.show].sort((a, b) => a - b).join() !== [...Array(n).keys()].join() || k.show.join() === [...k.show].sort((a, b) => a - b).join()) bad.push(`${id}: 出す順の番号`); for (let i = 0; i < n; i++) L.set(s, String(i)); if (!L.ready(s)) bad.push(`${id}: 正しい順に押しても終わらない`); }
  }
  none(bad, '練習の誤り');
});
test('つまみを端まで動かしても計算がこわれず、めあては「はじめは未達成で、動かせば達成できる」', () => {
  const bad = [], rnd = dice(11);
  for (const id of Object.keys(T.units)) {
    const k = KITS[id]?.kit, sl = OWN[id] || k?.sl || [], sw = k?.sw || [], goals = KITS[id]?.goals || [], L = labOf(id); if (!sl.length && !sw.length) continue;
    const fine = s => { const h = L.sliders(s) + L.draw({ ...s }); if (BROKEN.test(h)) bad.push(`${id}: 計算がこわれる ${JSON.stringify(s)}`); };
    for (const pick of [2, 3, 5]) for (const w of [0, 1]) { const s = { ...Object.fromEntries(sl.map(x => [x[0], x[pick]])), ...Object.fromEntries(sw.map(x => [x[0], w])) }; fine(s); for (const x of sl) for (const v of [x[2], x[3]]) fine({ ...s, [x[0]]: v }); }
    const first = L.init(), rest = new Set(goals.keys());
    goals.forEach(([t, ok, hint], i) => { if (!t || !hint) bad.push(`${id}: めあて${i + 1}の文かヒントがない`); if (ok(first)) bad.push(`${id}: めあて${i + 1}が、はじめから達成ずみ`); });
    for (let n = 0; n < 200000 && rest.size; n++) { const s = { ...first }; for (const x of sl) if (rnd(3)) s[x[0]] = +(x[2] + rnd(Math.round((x[3] - x[2]) / x[4]) + 1) * x[4]).toFixed(4); for (const x of sw) s[x[0]] = rnd(2); for (const i of rest) if (goals[i][1](s)) rest.delete(i); }
    for (const i of rest) bad.push(`${id}: 「${goals[i][0]}」を達成できない`);
  }
  none(bad, '動かす図の誤り');
});
test('パン屋の3年分の決算で、3枚の表のつじつまが合う', () => {
  const c = Y1.cf; assert.equal(plOf(Y1.pl, Y1.pl.tax).net, Y1.bs.re); assert.equal(assets(Y1.bs), rights(Y1.bs)); assert.equal(sumOf(c), Y1.bs.cash); assert.equal(c.profit + c.dep + c.ar + c.inv + c.ap, 130);
  for (const [y, was] of [[Y2, Y1], [Y3, Y2]]) {
    const net = plOf(y.pl, y.pl.tax).net, b = y.bs, d = k => b[k] - was.bs[k];
    assert.equal(assets(b), rights(b)); assert.equal(net, y.cf.profit); assert.equal(d('re'), net); assert.equal(d('cash'), sumOf(y.cf)); assert.equal(d('fixed'), -y.cf.invest - y.pl.dep);
    assert.deepEqual([-d('ar'), -d('inv'), d('ap'), d('loan')], [y.cf.ar, y.cf.inv, y.cf.ap, y.cf.borrow + y.cf.repay]);
  }
  for (const { id, b, p, c: f } of DEALS) { const g = k => b[k] || 0; assert.equal(g('cash') + g('ar') + g('inv') + g('fixed'), g('ap') + g('loan') + g('capital') + g('re'), id); assert.equal(g('cash'), sumOf(f), id); assert.equal(g('re'), (p.sales || 0) - (p.cogs || 0) - (p.exp || 0), id); }
  assert.equal(breakEven({ price: 300, unit: 100, fixed: 6e5, qty: 3500 }).need, 3000); assert.equal(cashRun({ wait: 3, pay: 1, grow: 5 }).short.m, 3);
});
test('「店を1年やってみる」は、どの選び方でも3枚の表のつじつまが合い、読む単元がある', () => {
  const rnd = dice(5), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, m);
  for (let i = 0; i < 3000; i++) {
    const c = Array.from({ length: 12 }, i < 3 ? () => i : () => rnd(3)), s = play(c), q = s.p;
    near(left(s.b), right(s.b), `B/S の左右 ${c}`); near(350 + s.c.op + s.c.inv + s.c.fin, s.b.cash, `現金と C/F ${c}`); near(q.sales - q.cogs - q.staff - q.rent - q.other - q.dep - q.int - q.tax, sum(s).net, `利益と P/L ${c}`);
    assert.ok(s.b.ar > -1e-6 && s.b.ap > -1e-6 && sum(s).low >= 0, `残高 ${c}`);
    if (i < 40) { assert.equal(ifs(c).length, 12); for (let m = 0; m < MONTHS.length; m++) { const e = eventOf(play(c.slice(0, m)), m); assert.ok(e.t && e.x && T.units[e.u] && e.o.length === 3 && !BROKEN.test(JSON.stringify(e)), `${m}: ${e.t}`); } }
  }
});
test('くわしい説明と出典が、どの単元にもある', () => none(Object.entries(T.units).filter(([, U]) => !U.more.length || !U.own || !U.src.length).map(([u]) => u), '足りない単元'));
