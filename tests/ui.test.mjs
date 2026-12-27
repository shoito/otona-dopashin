// 画面づくりの共通部品：差しこむ値のエスケープと、日付・日数のことば
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, raw, esc, plain, after, dateText, dateLong, num } from '../src/app/ui.js';

const D = Date.UTC(2026, 11, 27) / 864e5;

test('差しこんだ値はエスケープされ、raw と html で作ったものだけがそのまま入る', () => {
  assert.equal(esc(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(String(html`<p title="${'"><script>'}">${'<img onerror=x>'}</p>`), '<p title="&quot;&gt;&lt;script&gt;">&lt;img onerror=x&gt;</p>');
  assert.equal(String(html`<p>${raw('<i>図</i>')}${html`<b>${'&'}</b>`}</p>`), '<p><i>図</i><b>&amp;</b></p>', '入れ子にしても二重にエスケープしない');
  assert.equal(String(html`<ul>${['<a>', raw('<li>b</li>'), ['c']]}</ul>`), '<ul>&lt;a&gt;<li>b</li>c</ul>', '配列はつなげ、中身もエスケープする');
});
test('true・false・null・undefined は何も出さず、0 と空文字はそのまま出す', () => {
  assert.equal(String(html`[${true}${false}${null}${undefined}]`), '[]');
  assert.equal(String(html`[${0}|${''}]`), '[0|]');
});
test('改行位置の印を取りのぞく', () => {
  assert.equal(plain('忘れかけた\u200bころに\u200b思い出す'), '忘れかけたころに思い出す');
});
test('次に出す日までを、日・か月・年で言う', () => {
  for (const [n, s] of [[-3, '今日'], [0, '今日'], [1, '明日'], [2, '2日後'], [44, '44日後'], [60, '2か月後'], [359, '12か月後'], [365, '1年後'], [548, '1.5年後'], [730, '2年後']]) assert.equal(after(n), s, String(n));
});
test('日付と数のことば', () => {
  assert.equal(dateText(D), '12月27日'); assert.equal(dateLong(D), '12月27日（日）'); assert.equal(dateLong(D + 1), '12月28日（月）');
  assert.equal(num(2750), '2,750');
});
