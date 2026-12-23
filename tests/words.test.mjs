// 検索の言葉合わせと、声の聞きとりの比べ方
import { test } from 'node:test';
import assert from 'node:assert/strict';
// 画面のない環境で読みこめるように、最小限の代わりを用意する
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };
globalThis.document = { querySelector: () => null, addEventListener() {} };
globalThis.matchMedia = window.matchMedia;
const { fold } = await import('../src/app/search.js'), { compare, words } = await import('../src/app/speech.js');

test('検索：全角と半角、大文字と小文字、カタカナとひらがなを同じとみなし、文字数は変えない', () => {
  assert.equal(fold('ＬＬＭのトークン'), 'llmのとーくん'); assert.equal(fold('リーンＸＰ'), fold('りーんxp'));
  for (const s of ['㍿テスト', 'ヴァン・ゴッホ', 'İstanbul', 'ｶﾞｽ', '①と２']) assert.equal([...fold(s)].length, [...s].length, s);
});
test('声：短縮形や記号のちがいは同じとみなし、ちがう単語だけを示す', () => {
  assert.deepEqual(words("I'm not sure—it's 3 o'clock."), ['i', 'am', 'not', 'sure', 'it', 'is', 'three', "o'clock"]);
  assert.equal(compare("I'm worried about performance.", 'i am worried about performance').rate, 1);
  const r = compare('Could you say that again?', 'could you see that again'); assert.deepEqual(r.ok, [true, true, false, true, true]); assert.deepEqual(r.shown, ['Could', 'you', 'say', 'that', 'again?']);
  assert.equal(compare('Hello there.', '').rate, 0);
});
