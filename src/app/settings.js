// 設定と、記録の書き出し・読みこみ
import { html, raw, icon, $, sheet, toast, copy, num, dateText, yes } from './ui.js';
import { state, save, today, replace } from './store.js';
import { emptyState, merge } from './state.js';
import { encode, decode } from './backup.js';
import * as C from './content.js';
import { REPO } from './session.js';

const seg = (key, items, label) => html`<div class="seg" role="group" aria-label="${label}">${items.map(([v, t]) => html`<button data-act="set" data-k="${key}" data-v="${v}" aria-pressed="${yes(String(state.set[key]) === String(v))}">${t}</button>`)}</div>`;
const sw = (key, title, note) => html`<label class="set"><span class="set-t">${title}</span><input type="checkbox" class="switch" data-k="${key}" ${state.set[key] ? raw('checked') : ''}>${note && html`<span class="set-s">${note}</span>`}</label>`;
const row = (title, ctl, note) => html`<div class="set"><span class="set-t">${title}</span>${ctl}${note && html`<span class="set-s">${note}</span>`}</div>`;

export function applySettings() { const d = document.documentElement; if (state.set.look) d.dataset.look = state.set.look; else delete d.dataset.look; if (state.set.size) d.dataset.size = state.set.size; else delete d.dataset.size; try { localStorage.setItem('otona:look', `${state.set.look}|${state.set.size}`); } catch { /* 次に開いたとき、一瞬だけ端末の設定で表示される */ } }

export function renderSettings(el) {
  const n = Object.keys(state.cards).length, keep = Math.round(state.set.keep * 100);
  el.innerHTML = String(html`<header class="page-h"><a class="back" href="#today">${icon('back')}今日</a><h1 tabindex="-1">設定</h1></header>
    <section class="sec"><div class="sec-h"><h2>学び方</h2></div><div class="sets">
      ${row('1回の長さ', seg('min', [[3, '3分'], [5, '5分'], [10, '10分']], '1回の長さ'), '3分は6問、5分は10問、10分は20問です。1問に時間がかかるときは、少なくします。')}
      ${row('復習で思い出せる割合の目標', seg('keep', [[.85, '85%'], [.9, '90%'], [.95, '95%']], '目標'), keep === 85 ? '復習の間隔が長めになり、新しい問題がたくさん出ます。忘れる問題は少し増えます。' : keep === 95 ? '忘れる前に、こまめに復習します。そのぶん、新しい問題は減ります。' : '忘れにくさと、進む速さのバランスがよい設定です。')}
      ${sw('recall', '覚えてきたら、選択肢なしで思い出す', 'オフにすると、いつも4択で出ます。')}
      ${sw('auto', '正解したら、自動で次へ進む', '解説を読みたいときは、画面にさわると止まります。')}
      ${sw('sound', '正解・不正解の音')}
      <label class="set"><span class="set-t">いつやるか</span><input type="text" class="text" data-k="when" maxlength="30" placeholder="例：夕食のあと" value="${state.set.when}"><span class="set-s">毎日していることのあとに決めておくと、続けやすくなります。</span></label></div></section>
    <section class="sec"><div class="sec-h"><h2>見た目</h2></div><div class="sets">
      ${row('明るさ', seg('look', [['', '端末に合わせる'], ['light', 'ライト'], ['dark', 'ダーク']], '明るさ'))}
      ${row('文字の大きさ', seg('size', [[0, '標準'], [1, '大'], [2, '特大']], '文字の大きさ'))}</div></section>
    <section class="sec"><div class="sec-h"><h2>記録</h2></div><p class="note">記録は、この端末のブラウザーの中だけにあります。${state.backup ? `最後に書き出したのは${dateText(state.backup)}です。` : ''}</p><div class="sets">
      <button class="set go" data-act="out"><span class="set-t">書き出す</span>${icon('go')}<span class="set-s">機種を変えるときや、もしものときの控えに。</span></button>
      <button class="set go" data-act="in"><span class="set-t">読みこむ</span>${icon('go')}<span class="set-s">ほかの端末の記録と合わせます。同じ問題は、あとに解いたほうを残します。</span></button>
      <button class="set go danger" data-act="reset" ${n ? '' : raw('disabled')}><span class="set-t">すべて消す</span>${icon('go')}</button></div></section>
    <section class="sec"><div class="sec-h"><h2>このアプリについて</h2></div><div class="sets">
      <a class="set go" href="#about"><span class="set-t">学び方のしくみと根拠</span>${icon('go')}</a>
      <a class="set go" href="${REPO}" target="_blank" rel="noopener"><span class="set-t">教材とプログラム（GitHub）</span>${icon('go')}</a></div></section>`);
  el.onchange = e => { const i = e.target, k = i.dataset.k; if (!k) return; state.set[k] = i.type === 'checkbox' ? +i.checked : i.value.trim(); save(); };
}

const fileName = () => { const d = new Date(); return `otona-dopashin-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.txt`; };
async function out() {
  const code = await encode(state), done = () => { state.backup = today(); save(); };
  const file = new File([code], fileName(), { type: 'text/plain' }), share = navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches;
  sheet(html`<h2>記録を書き出す</h2><p>${num(Object.keys(state.cards).length)}問分の記録を、1つのファイルかコードにします。読みこむ端末で「設定」→「読みこむ」を開いてください。</p><button class="btn primary wide" data-do="file">${share ? 'ファイルを送る・保存する' : 'ファイルに保存する'}</button><button class="btn soft wide" data-do="copy">コードをコピーする</button>`, async b => {
    if (b.dataset.do === 'copy') { if (await copy(code)) { done(); toast('コードをコピーしました'); } else toast('コピーできませんでした。ファイルで保存してください'); return; }
    if (share) { try { await navigator.share({ files: [file] }); done(); } catch { /* 途中でやめた */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); done(); toast('ファイルに保存しました');
  });
}
function bring() {
  const d = sheet(html`<h2>記録を読みこむ</h2><p>いまの記録に合わせるので、消えるものはありません。以前の版で書き出したファイルやコードも使えます。</p><input type="file" id="in-file" accept=".txt,.json,text/plain,application/json" class="vh"><label class="btn primary wide" for="in-file">ファイルを選ぶ</label><label class="vh" for="in-code">コード</label><textarea id="in-code" rows="3" placeholder="またはコードを貼り付ける"></textarea><button class="btn soft wide" data-do="code">貼り付けたコードを読みこむ</button><p class="err" role="alert"></p>`, () => { read($('#in-code').value); return false; });
  const read = async text => {
    try {
      const got = await decode(text, C.cardExists), before = Object.keys(state.cards).length, next = merge(state, got); if (got.from && !state.from) next.from = got.from;
      if (!before) next.set = { ...next.set, ...got.set };
      replace(next); d.close(); toast(`読みこみました。${num(Object.keys(got.cards).length)}問分の記録を合わせました`); applySettings(); window.dispatchEvent(new CustomEvent('otona:redraw'));
    } catch { $('.err', d).textContent = text.trim() ? '読みこめませんでした。書き出したファイルかコードを、そのまま使ってください。' : 'コードを貼り付けてください。'; }
  };
  $('#in-file', d).onchange = async e => { const f = e.target.files[0]; if (f) read(await f.text()); };
}
const reset = () => sheet(html`<h2>すべての記録を消しますか</h2><p>${num(Object.keys(state.cards).length)}問分の記録と、続いた日数、メモ、保存した問題を消します。元には戻せません。先に書き出しておくと、あとで戻せます。</p><button class="btn danger wide" data-do="reset">すべて消す</button>`, () => {
  const s = emptyState(today()); s.set = state.set; replace(s); toast('消しました'); location.hash = 'today'; window.dispatchEvent(new CustomEvent('otona:redraw'));
});
export const actions = {
  set: b => { const k = b.dataset.k, v = b.dataset.v; state.set[k] = k === 'look' ? v : +v; save(); applySettings(); const y = window.scrollY; renderSettings($('#main')); window.scrollTo(0, y); $(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  out, in: bring, reset,
};
