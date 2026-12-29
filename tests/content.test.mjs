// 教材の点検：書式、数、選択肢の質（見ただけで正解がわかるくせがないか）、図・用語のつながり
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { loadContent, expandVariant, recallText, sentences, parseUnit } from '../scripts/content.mjs';
import { phrase, ZW, WJ } from '../src/app/phrase.js';

const { courses, themes, errors } = loadContent();
const cards = Object.values(themes).flatMap(T => Object.entries(T.units).flatMap(([u, U]) => U.cards.map(k => ({ ...k, at: `content/${T.course}/${T.id}/${u}.md:${k.line}`, theme: T.id }))));
/** 見つかったものを全部並べて知らせる */
const none = (list, what) => assert.equal(list.length, 0, `${what}（${list.length}件）\n  ${list.slice(0, 20).join('\n  ')}`);
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[\s。、.,!?！？「」（）()・]/g, '');

test('書式の誤りがない', () => none(errors, '読めない行'));
test('テーマと単元の形', () => {
  const bad = [];
  for (const T of Object.values(themes)) {
    if (new Set(T.chapters.map(c => c.id)).size !== T.chapters.length) bad.push(`${T.id}: 章のIDが重なっている`);
    for (const ch of T.chapters) if (!/^[a-z0-9]+$/.test(ch.id) || !ch.use?.text || !(ch.use.for?.length >= 3)) bad.push(`${T.id}/${ch.id}: 章のID・「どこで使う？」・使う場面3つ以上が必要`);
    for (const [u, U] of Object.entries(T.units)) {
      if (!/^[a-z0-9]+$/.test(u)) bad.push(`${T.id}/${u}: 単元のIDは英小文字と数字`);
      if (!U.name || U.points.length !== 3 || !U.fig || !U.ex?.[1] || U.cards.length < 5) bad.push(`${T.id}/${u}: 名前・要点3つ・図・例題と答え・5問以上が必要`);
    }
  }
  none(bad, '足りないもの');
});
test('問題のIDは、テーマの中で重ならない', () => {
  const seen = new Set(), bad = [];
  for (const k of cards) { const id = `${k.theme}/${k.id}`; if (seen.has(id) || !/^[a-z0-9]+$/.test(k.id)) bad.push(`${k.at} ${k.id}`); seen.add(id); }
  none(bad, '重なっている、または使えない文字のID');
});
test('選択式の問題：正解1つと、ちがう誤答3つ', () => {
  const bad = [];
  for (const k of cards) if (!k.model.length) {
    const all = [k.a, ...k.ng.map(([t]) => t)];
    if (!k.a || k.ng.length !== 3) bad.push(`${k.at} 誤答が${k.ng.length}つ`);
    else if (new Set(all.map(norm)).size !== 4 && new Set(all).size !== 4) bad.push(`${k.at} 同じ選択肢がある`);
    if (k.q.includes('（　　）') && !k.exp.length) bad.push(`${k.at} 穴うめに解説がない`);
  }
  none(bad, '選択肢の誤り');
});
test('まちがい探しの問題：変えた文が、模範の文の番号と合っている', () => {
  const bad = []; let n = 0;
  for (const k of cards) if (k.model.length) {
    if (k.model.some(s => sentences(s).length !== 1)) bad.push(`${k.at} 模範の文は1行に1文`);
    for (const [t, r] of k.variants) {
      const v = expandVariant(k.model, t); if (!v) { bad.push(`${k.at} 読めない: ${t.slice(0, 30)}`); continue; }
      if (v.whole) continue; n++;
      if (!r) bad.push(`${k.at} 理由がない: ${t.slice(0, 30)}`);
      if (v.ng.some(i => k.model.includes(v.s[i]))) bad.push(`${k.at} 変えていない: ${t.slice(0, 30)}`);
    }
  }
  none(bad, 'まちがい探しの誤り'); assert.ok(n > 300);
});
test('長さで正解がわからない', () => {
  const bad = [];
  for (const T of Object.values(themes)) {
    const ks = cards.filter(k => k.theme === T.id && !k.model.length); let top = 0, low = 0, far = 0;
    for (const k of ks) { const L = k.ng.map(([t]) => t.length), a = k.a.length; if (a > Math.max(...L)) top++; if (a < Math.min(...L)) low++; if (a >= 1.5 * Math.max(...L)) far++; }
    if (top > ks.length * .4) bad.push(`${T.id}: 正解がいちばん長い ${top}/${ks.length}`);
    if (low > ks.length * .4) bad.push(`${T.id}: 正解がいちばん短い ${low}/${ks.length}`);
    if (far > Math.max(3, ks.length * .1)) bad.push(`${T.id}: 正解だけがとても長い ${far}/${ks.length}`);
  }
  none(bad, 'かたより');
});
test('誤答どうしが、ほぼ同じ意味になっていない', () => {
  // 片方の言葉がもう片方にほとんど含まれていると、2つとも消去法で外せる。言葉は似ていても意味がちがうものは除く
  const OK = new Set(['X25519', '根のハッシュを作った人の秘密鍵', 'Accounting, please.', 'response', 'I do it.', '弾が中心に固まっている']);
  const grams = s => { const t = norm(s), g = []; for (let i = 0; i < t.length - 1; i++) g.push(t.slice(i, i + 2)); return g; };
  const part = (x, y) => { const g = grams(x), h = new Set(grams(y)); return g.length ? g.filter(v => h.has(v)).length / g.length : 0; }, bad = [];
  for (const k of cards) for (const [x] of k.ng) for (const [y] of k.ng) if (x !== y && x.length >= 6 && y.length >= x.length * 1.6 && !OK.has(x) && part(x, y) >= .8) bad.push(`${k.at}「${x}」と「${y}」`);
  none(bad, '似すぎた誤答');
});
test('穴うめの誤答が、ほかの穴うめの答えの使い回しになっていない', () => {
  const bad = [];
  for (const T of Object.values(themes)) {
    const ks = cards.filter(k => k.theme === T.id && k.q.includes('（　　）')), ans = new Map(ks.map(k => [k.a, k.id])), used = new Set(ks.flatMap(k => k.ng.map(([t]) => t)));
    for (const k of ks) { const b = k.ng.filter(([t]) => ans.has(t) && ans.get(t) !== k.id); if (b.length >= 2 && used.has(k.a)) bad.push(`${k.at} ${b.map(([t]) => t).join('・')}`); }
  }
  none(bad, '使い回し');
});
test('図：参照している図があり、使っていない図がない。色はトークンを使う', () => {
  const bad = [];
  for (const T of Object.values(themes)) {
    const used = new Set(Object.values(T.units).flatMap(U => [U.fig, ...U.cards.flatMap(k => [k.fig, k.qfig])]).filter(Boolean).map(f => f.id));
    for (const id of used) if (!T.figs[id]) bad.push(`${T.id}/fig/${id}.svg がない`);
    for (const [id, svg] of Object.entries(T.figs)) {
      if (!used.has(id)) bad.push(`${T.id}/fig/${id}.svg はどこからも使われていない`);
      if (!/^<svg [^>]*viewBox="[^"]+"[^>]*aria-label="[^"]+"/.test(svg) || !svg.endsWith('</svg>')) bad.push(`${T.id}/fig/${id}.svg は viewBox と aria-label が必要`);
      if (/#[0-9a-f]{3,8}\b(?!\))/i.test(svg.replace(/<style>[\s\S]*?<\/style>/, '').replace(/url\(#\w+\)/g, '').replace(/>[^<]*</g, '><'))) bad.push(`${T.id}/fig/${id}.svg に直接の色コード`);
    }
  }
  none(bad, '図の誤り');
});
test('用語：重ならず、どれもそのテーマの教材に出てくる', () => {
  const bad = [];
  for (const T of Object.values(themes)) {
    const text = Object.values(T.units).flatMap(U => [...U.points, ...U.more, ...(U.ex || []), U.name, ...U.cards.flatMap(k => [k.q, k.a, k.ctx, k.say, ...k.model, ...k.exp, ...k.ng.flat(), ...k.variants.flat()])]).join('\n').toLowerCase(), seen = new Set();
    for (const [t] of T.terms) { if (seen.has(t)) bad.push(`${T.id}: ${t} が重なっている`); seen.add(t); if (!text.includes(t.toLowerCase())) bad.push(`${T.id}: ${t} が教材に出てこない`); }
  }
  none(bad, '用語の誤り');
});
test('選択肢なしで思い出せる問題の見分け', () => {
  const k = (q, a, o = {}) => recallText({ q, a, model: [], ...o });
  assert.ok(k('脳の損傷で新しい記憶が作れなくなる状態を何という？', '前向性健忘')); assert.equal(k('次のうち正しいのは？', 'A'), null); assert.equal(k('当てはまらないものは？', 'A'), null);
  assert.ok(k('日本で最も長い川は？', '信濃川')); assert.equal(k('交渉の準備として最も効果が大きいとされるのは？', '利害とBATNAを書き出す'), null);
  assert.equal(k('「寝る準備して」。自然な英語はどれ？', 'Get ready for bed.'), '「寝る準備して」。英語で言うと？'); assert.equal(k('何という？', 'A', { only: true }), null);
  const n = cards.filter(c => recallText(c)).length; assert.ok(n > 1800 && n < 2500, `${n}問`);
});
test('文節の切れ目：文字は変わらず、かっこと句読点の前では切れない', () => {
  assert.equal(phrase('大規模言語モデルが文章を扱うときの最小単位は？'), ['大規模言語モデルが', '文章を', '扱う', 'ときの', '最小単位は？'].join(ZW));
  assert.equal(phrase('「中東戦争」と（用語）で'), `「中東戦争」${WJ}と${ZW}（用語）${WJ}で`);
  for (const c of cards) for (const t of [c.q, c.a]) { const p = phrase(t); assert.equal(p.replaceAll(ZW, '').replaceAll(WJ, ''), t); assert.doesNotMatch(p, /\u200b[、。）」』？]|[（「『]\u200b/); }
});
test('書式の誤りを、行番号つきで知らせる', () => {
  const { errors: e } = parseUnit('# 単元\n- 要点\nなにこれ\n## 問題だけ\n## ある？ <!-- x1 -->\n- [x] はい\n- [x] いいえ', 'a.md');
  assert.deepEqual(e.map(x => x.split(' ')[0]), ['a.md:3', 'a.md:4', 'a.md:7']);
});
test('長い言葉は、せまい画面のために、部品の切れ目で行を変えてよいことにする', () => {
  for (const t of ['コンテキスト|エンジニアリング', 'プロンプト|インジェクション対策', 'フィッシングと|なりすまし', 'はっきり|するかもしれません。']) assert.equal(phrase(t.replaceAll('|', '')).replaceAll(ZW, '|'), t);
});
test('図の中の文字は、言葉の途中で行を変えない', () => {
  // 幅が足りず、部品の切れ目で分けた言葉
  const ok = new Set(['起こり|にくい', '起こり|やすい', '起き|にくい', '温かさ|少', '温かさ|多', 'レトロ|スペクティブ', 'プロダクト|オーナー', 'スクラム|マスター', 'ウィンド|プロファイラ', '内之浦宇宙|空間観測所', 'ペロブスカイト|太陽電池', '2026.12|時点', '日本|金曜18時', '日本|土曜7時', '逆張り（カウンター|ポジショニング）', '例：問題ない|ですよね？', '例：いちばん|気になる点は？', '→ 隠すように|なりやすい', '何回か試して|ばらつきも見る', 'コンスタンティ|ノープル|（1054年に分裂）']);
  const bad = [];
  for (const f of globSync('content/**/*.svg')) for (const m of readFileSync(f, 'utf8').matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)) {
    const lines = [...m[1].matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map(x => x[1].replace(/&\w+;/g, '&')); if (lines.length < 2 || ok.has(lines.join('|'))) continue;
    const text = lines.join(''), may = new Set(); let n = 0; for (const x of phrase(text).split(ZW)) may.add(n += x.replaceAll(WJ, '').length);
    n = 0; for (const l of lines.slice(0, -1)) { n += l.length; if (!may.has(n) && !/[、。：→≒ A-Za-z]$/.test(l) && !/^[（←→]/.test(text.slice(n))) { bad.push(`${f} ${lines.join('|')}`); break; } }
  }
  assert.deepEqual(bad, []);
});
