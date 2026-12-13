// すべての問題を何千回も作って、壊れた問題がないか確かめる
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { courses, subjectConfig, subjectScript, ROOT } from '../scripts/lib.mjs';
const GAME = readFileSync(ROOT + '/src/engine/game.js', 'utf8');

const N = Number(process.env.ROUNDS || 1500);
// 図解は SVG 1枚か、動く解説（steps）。動く解説は各コマが空でないこと
const okViz = v => /^<svg[\s\S]*<\/svg>$/.test(v) || (/^<div class="steps" data-n="(\d+)">[\s\S]*<\/div>$/.test(v) && (v.match(/<template>/g) || []).length === +v.match(/data-n="(\d+)"/)[1] && !/<template><div class="sf"><\/div>/.test(v));
let failures = 0;
const PITSEEN = new Set();
const fail = (where, msg) => { failures++; if (failures <= 30) console.error(`✗ ${where}: ${msg}`); };

for (const c of courses()) {
  for (const s of c.subjects) {
    const where0 = `${c.id}/${s}`;
    const cfg = subjectConfig(c.id, s);
    const ctx = vm.createContext({ console });
    // 画面の部品（game.js）と名前がぶつかっていないか（同じ名前の const があるとページが動かない）
    try { new vm.Script(subjectScript(c.id, s) + '\n' + GAME); } catch (e) { fail(where0, `ページとして読みこめない: ${e.message}`); }
    vm.runInContext(subjectScript(c.id, s) + '\n;globalThis.__={SK,W,ALL,CONFIG,GLOSS};', ctx);
    const { SK, W, ALL, CONFIG, GLOSS } = ctx.__;
    // 用語ガイド：[用語, 説明] の形で、用語が重複せず、どれもこの教科の問題・解説・レッスンのどこかに出てくること
    if (GLOSS.length) {
      const seenT = new Set();
      const text = W.flatMap(w => w.sk).map(id => (SK[id].items || []).flat().join('\n') + JSON.stringify(SK[id].lesson || '')).join('\n').toLowerCase();
      for (const g of GLOSS) {
        if (!Array.isArray(g) || g.length !== 2 || !g[0] || !g[1] || /[<>]/.test(g.join(''))) { fail(where0, `用語の形が不正: ${JSON.stringify(g)}`); continue; }
        if (seenT.has(g[0])) fail(where0, `用語が重複: ${g[0]}`); seenT.add(g[0]);
        if (!text.includes(g[0].toLowerCase())) fail(where0, `用語「${g[0]}」が問題・解説・レッスンのどこにも出てこない`);
      }
    }
    // つまずき診断・さかのぼり：参照するスキルが地図にあること
    const inMap = new Set(W.flatMap(w => w.sk));
    for (const [k, v] of Object.entries(CONFIG.pre || {})) for (const x of [k, ...v]) if (!inMap.has(x)) fail(where0, `pre のスキル ${x} が地図にない`);
    // ハマりポイント：見破り問題の形と、罠の名前が教室の問題にあるか
    for (const p of CONFIG.pits || []) {
      if (!p.quiz || p.quiz.ch.length !== 4 || new Set(p.quiz.ch).size !== 4 || !p.quiz.fix || !p.check || !p.bad) fail(where0, `ハマりポイント ${p.id} の形が不正`);
      const on = p.skills.filter(x => inMap.has(x));
      if (on.length) PITSEEN.add(p.id);
    }
    for (const x of CONFIG.diag || []) if (!inMap.has(x) || SK[x].write || SK[x].speak || SK[x].listen) fail(where0, `診断のスキル ${x} が使えない`);
    // どのワールドにも「どこで使う？」（why.json）があるか
    for (const w of W) if (!w.base && (!w.why || !w.why.t || !w.why.s || !Array.isArray(w.why.u) || w.why.u.length < 3)) fail(where0, `ワールド ${w.id} に「どこで使う？」がない（content/${c.id}/why.json）`);
    // ワールドのスキルがすべて定義されているか
    for (const id of ALL) if (!SK[id]) fail(where0, `スキル ${id} が定義されていない`);
    for (const id of ALL) if (SK[id] && !SK[id].lesson) fail(where0, `スキル ${id} にミニレッスンがない`);
    for (const id of ALL) { const l = SK[id] && SK[id].lesson; if (l && (!Array.isArray(l.p) || !l.p.length || !l.q || !l.a || /undefined|NaN/.test(JSON.stringify(l)) || (l.v && !okViz(l.v)))) fail(where0, `ミニレッスン ${id} の形式エラー`); }
    // 記憶カードのIDが重複していないか（同じ問題文が2回あると、同じカードとして扱われてしまう）
    const ids = new Set();
    for (const id of ALL) for (const k of SK[id].keys || [id]) { if (ids.has(k)) fail(where0, `カードIDが重複: ${k}`); ids.add(k); }
    // 問題集の行の形式
    for (const id of Object.keys(SK)) {
      for (const it of SK[id].items || []) {
        if (it.length < 3 || it[2].split(/,(?! )/).length !== 3) fail(`${where0}/${id}`, `形式エラー: ${it.join('|')}`);
        else if (it[2].split(/,(?! )/).includes(it[1])) fail(`${where0}/${id}`, `誤答に正解が入っている: ${it[0]}`);
      }
    }
    // 生成した問題のチェック
    let count = 0, withInp = 0, withViz = 0, withTrap = 0;
    for (const id of ALL) {
      if (!SK[id]) continue;
      const rounds = SK[id].items ? SK[id].items.length * 3 : SK[id].dk ? SK[id].dk.length * 4 : N;
      for (let k = 0; k < rounds; k++) {
        const q = SK[id].g(); count++; if (q.inp) withInp++; if (q.viz || q.evz) withViz++; if (q.traps && q.traps.some(Boolean)) withTrap++;
        const text = JSON.stringify(q);
        if (/undefined|NaN|Infinity/.test(text)) { fail(`${where0}/${id}`, `不正な値: ${text.slice(0, 160)}`); continue; }
        if (q.type === 'speak') { if (!q.target || q.target.split(' ').length < 2) fail(`${where0}/${id}`, 'スピーキングの文がない'); continue; }
        if (q.type === 'write') { if (!q.model || !Array.isArray(q.keys) || !q.keys.length) fail(`${where0}/${id}`, '記述問題の形式エラー'); continue; }
        if (q.type === 'order') {
          if (q.words.join(' ') === q.toks.join(' ')) fail(`${where0}/${id}`, '並べかえが最初から正解の順');
          if ([...q.words].sort().join() !== [...q.toks].sort().join()) fail(`${where0}/${id}`, '単語カードと正解が一致しない');
          continue;
        }
        if (q.ch.length !== 4) fail(`${where0}/${id}`, `選択肢が${q.ch.length}個: ${text.slice(0, 160)}`);
        else if (new Set(q.ch).size !== 4) fail(`${where0}/${id}`, `選択肢が重複: ${q.ch.join(' / ')}`);
        if (q.ok < 0 || q.ch[q.ok] !== q.ansH) fail(`${where0}/${id}`, '正解が選択肢にない');
        // 罠タグは文字列か null
        if (!Array.isArray(q.traps) || q.traps.some(t => t !== null && typeof t !== 'string')) fail(`${where0}/${id}`, '罠タグの形式エラー');
        if (q.traps && q.traps[q.ok]) fail(`${where0}/${id}`, '正解に罠タグが付いている');
        // 入力モードの正解が、選択肢の正解と一致しているか
        if (q.inp) {
          const norm = t => String(t).replace(/<[^>]+>/g, '').replace(/[−ー－‐]/g, '-').replace(/[\s　]+/g, '').toLowerCase();
          const full = norm((q.inp.kb === 'text' ? '' : q.inp.pre) + q.inp.val + q.inp.suf);
          if (q.inp.kb === 'text' ? (q.inp.term ? !norm(q.ansH).startsWith(norm(q.inp.val)) : norm(q.inp.val) !== norm(q.ansH)) : full !== norm(q.ansH)) fail(`${where0}/${id}`, `入力モードの正解が選択肢の正解と違う: ${q.inp.val} / ${q.ansH}`);
          if (q.inp.kb === 'num' && !/^-?\d+(\.\d+)?$/.test(norm(q.inp.val))) fail(`${where0}/${id}`, `数字キーで入力できない答え: ${q.inp.val}`);
        }
        // 図解は SVG か
        for (const v of [q.viz, q.evz]) if (v && !okViz(v)) fail(`${where0}/${id}`, '図解の形式エラー: ' + String(v).slice(0, 80));
      }
    }
    console.log(`✓ ${where0}  ${W.length}ワールド ${ALL.length}スキル ${ids.size}カード ${count}問を確認（入力 ${Math.round(withInp / count * 100)}%・図解 ${Math.round(withViz / count * 100)}%・罠 ${Math.round(withTrap / count * 100)}%）`);
  }
}
{ const all = JSON.parse(readFileSync(ROOT + '/content/pitfalls.json', 'utf8')); for (const k of ['math', 'english']) for (const p of all[k]) if (!PITSEEN.has(p.id)) fail('pitfalls.json', `ハマりポイント ${p.id} がどの教室のスキルにもつながっていない`); }
if (failures) { console.error(`\n${failures} 件の問題が見つかりました`); process.exit(1); }
console.log('\nすべてOK');
