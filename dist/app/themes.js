// テーマの一覧、テーマのページ、単元のページ
import { html, raw, icon, $, plain, cells, after, dateText, INK, yes, toast } from './ui.js';
import { state, save, today } from './store.js';
import { ink, setTheme, LEARN, REVIEW, REST, known } from './state.js';
import { planUnit, planTest, themeOfCard } from './plan.js';
import * as C from './content.js';
import { begin, lessonBody, planNow, wireLabs } from './session.js';
import { progressOf, inks } from './home.js';

export function renderThemes(el) {
  const mode = t => state.themes[t]?.[0];
  el.innerHTML = String(html`<header class="page-h"><h1 tabindex="-1">テーマ</h1></header>
    ${C.catalog.courses.map(c => html`<section class="sec"><div class="sec-h"><h2>${c.name}</h2></div><ul class="rows two">${c.themes.map(t => html`<li><a class="row" href="#theme-${t}"><span class="row-t">${C.theme(t).name}${mode(t) === LEARN ? html`<span class="tag">学んでいる</span>` : mode(t) === REVIEW ? html`<span class="tag quiet">復習だけ</span>` : ''}</span><span class="row-s">${C.theme(t).tag}</span><span class="row-p">${progressOf(t)}</span></a></li>`)}</ul></section>`)}`);
}

export async function renderTheme(el, id) {
  const T = C.theme(id); if (!T) { location.replace('#themes'); return; }
  const m = state.themes[id]?.[0], n = T.cards.filter(c => known(state.cards[c])).length;
  const draw = data => {
    el.innerHTML = String(html`<header class="page-h"><a class="back" href="#themes">${icon('back')}テーマ</a><h1 tabindex="-1">${T.name}</h1><p class="lead">${T.tag}</p></header>
      ${m === undefined ? html`<button class="btn primary wide" data-act="follow" data-id="${id}">このテーマを学ぶ</button>`
        : html`<div class="mode"><div class="seg" role="group" aria-label="学び方">${[[LEARN, '学ぶ'], [REVIEW, '復習だけ'], [REST, '休む']].map(([v, t]) => html`<button data-act="mode" data-id="${id}" data-v="${v}" aria-pressed="${yes(m === v)}">${t}</button>`)}</div><p class="note">${m === LEARN ? '新しい単元と復習が、「今日」に出ます。' : m === REVIEW ? '学んだ分の復習だけが、「今日」に出ます。' : '「今日」には何も出ません。記録は残ります。'}</p></div>`}
      ${m !== undefined && html`<button class="btn soft wide" data-act="solo" data-id="${id}">このテーマだけで${state.set.min}分</button>`}
      <p class="sum">${T.cards.length}問のうち${n}問を覚えました。</p>
      ${data?.extras && html`<ul class="rows extras">${data.extras.map(([x, n, s]) => html`<li><a class="row test" href="#extra-${id}-${x}"><span class="row-t">${n}</span><span class="row-s">${s}</span>${icon('go')}</a></li>`)}</ul>`}
      ${T.ch.map(ch => chapter(T, ch, data))}
      ${data ? html`<details class="terms"><summary>用語（${data.terms.length}）</summary><dl>${data.terms.map(([t, d]) => html`<div><dt>${t}</dt><dd>${d}</dd></div>`)}</dl></details>` : ''}`);
  };
  draw(C.data(id)); if (C.data(id)) return;
  try { const d = await C.loadTheme(id); if (location.hash === `#theme-${id}`) { draw(d); $('h1', el).focus({ preventScroll: true }); } } catch { /* 目次だけでも見られる */ }
}
function chapter(T, ch, data) {
  const key = `${T.id}/${ch.id}`, use = data?.use[ch.id], test = state.tests[key], mine = state.use[key]?.[0], n = ch.units.reduce((a, u) => a + u.cards.length, 0);
  return html`<section class="sec"><div class="sec-h"><h2>${ch.name}</h2></div>
    <ul class="rows">${ch.units.map(u => html`<li><a class="row unit" href="#unit-${u.theme}-${u.key}"><span class="row-t">${u.name}</span>${cells(inks(u.cards))}<span class="vh">${u.cards.length}問のうち${u.cards.filter(c => state.cards[c]).length}問を学習</span></a></li>`)}
      ${n >= 8 ? html`<li><button class="row test" data-act="test" data-key="${key}"><span class="row-t">まとめテスト</span><span class="row-s">${test ? `最高${test[0]}点（10点満点）${test[0] >= 8 ? '・合格' : ''}` : '10問。8問正解で合格'}</span>${icon('go')}</button></li>` : ''}</ul>
    ${use ? html`<details class="use"><summary>どこで使う？${mine ? html`<span>${mine}</span>` : ''}</summary><p>${use[1]}</p><p class="note">自分ならどこで使いますか。選ぶか、書いておくと、思い出しやすくなります。</p><div class="chips">${use[2].map(t => html`<button class="chip" data-act="use" data-key="${key}" data-v="${t}" aria-pressed="${yes(mine === t)}">${t}</button>`)}</div><form class="use-f" data-key="${key}"><label class="vh" for="use-${ch.id}">自分の言葉で書く</label><input id="use-${ch.id}" maxlength="80" placeholder="自分の言葉で書く" value="${mine && !use[2].includes(mine) ? mine : ''}"><button class="btn soft">残す</button></form></details>` : ''}</section>`;
}

export async function renderUnit(el, t, key) {
  const u = C.unit(`${t}/${key}`); if (!u) { location.replace('#themes'); return; }
  if (!C.data(t)) { el.innerHTML = '<div class="wait" role="status">読みこんでいます</div>'; try { await C.loadTheme(t); } catch { el.innerHTML = String(html`<div class="empty"><h1 tabindex="-1">教材を読みこめませんでした</h1><p>つながるところで、もう一度開いてください。</p><a class="btn quiet" href="#theme-${t}">戻る</a></div>`); return; } if (location.hash !== `#unit-${t}-${key}`) return; }
  const T = C.theme(t), i = T.units.indexOf(u), next = T.units[i + 1], day = today();
  el.innerHTML = String(html`<header class="page-h"><a class="back" href="#theme-${t}">${icon('back')}${T.name}</a><h1 tabindex="-1">${u.name}</h1></header>
    <div class="unit-body">${lessonBody(u, true)}</div>
    <button class="btn primary wide" data-act="practice" data-u="${u.id}">この単元を練習する</button>
    <section class="sec"><div class="sec-h"><h2>問題</h2></div><div class="qa">${u.cards.map(id => qa(id, day))}</div></section>
    ${next ? html`<a class="next-unit" href="#unit-${t}-${next.key}"><span>次の単元</span>${next.name}${icon('go')}</a>` : ''}`);
  wireLabs(el);
  if (!state.lessons[u.id]) { state.lessons[u.id] = day; save(); }
}
/** テーマだけの特別な画面（theme.json の extras）。プログラムは src/app/<テーマ>/pages.js にある */
export async function renderExtra(el, t, id) {
  const T = C.theme(t), at = location.hash; if (!T) { location.replace('#themes'); return; }
  el.innerHTML = '<div class="wait" role="status">読みこんでいます</div>';
  try {
    const [d, m] = await Promise.all([C.loadTheme(t), import(`./${t}/pages.js`)]); if (location.hash !== at) return;
    if (!d.extras?.some(x => x[0] === id)) { location.replace(`#theme-${t}`); return; }
    m.pages[id](el); $('h1', el)?.focus({ preventScroll: true });
  } catch (e) { console.warn(e); if (location.hash === at) el.innerHTML = String(html`<div class="empty"><h1 tabindex="-1">読みこめませんでした</h1><p>つながるところで、もう一度開いてください。</p><a class="btn quiet" href="#theme-${t}">戻る</a></div>`); }
}
/** 問題と答えの1行（開くと、答えと解説が出る） */
export function qa(id, day = today()) {
  const k = C.card(id), c = state.cards[id], lv = ink(c, day), n = c && c[3] - day;
  return html`<details><summary><i class="c${lv}" title="${INK[lv]}"></i>${k.w && html`<span class="q-ctx">${k.w[0]}「${k.w[1]}」</span> `}${k.q}${k.c && html` <span class="q-ctx">${k.c}</span>`}</summary><p class="qa-a">${k.m ? k.m.join('') : k.a}</p>${(k.e || []).map(p => html`<p>${p}</p>`)}${k.f && raw(C.figure(k.theme, k.f))}<p class="note">${c ? `${INK[lv]}。次の復習は${after(n)}${n > 1 ? `（${dateText(c[3])}）` : ''}` : 'まだ解いていません'}${state.saved[id] ? html`　<button class="link" data-act="unsave" data-id="${id}">保存から外す</button>` : ''}</p></details>`;
}

const again = () => window.dispatchEvent(new CustomEvent('otona:redraw'));
export const actions = {
  follow: b => { setTheme(state, b.dataset.id, LEARN); save(); again(); },
  mode: b => { setTheme(state, b.dataset.id, +b.dataset.v); save(); again(); },
  solo: b => { const p = planNow(state.set.min, b.dataset.id); if (p.steps.length) begin('solo', p.steps, { units: p.units, back: `#theme-${b.dataset.id}` }); else toast('このテーマで今日出せる問題は、もうありません'); },
  practice: b => { const u = C.unit(b.dataset.u); begin('unit', planUnit({ state, unit: u, day: today(), lesson: false }), { back: `#unit-${u.theme}-${u.key}` }); },
  test: async b => {
    const [t, ch] = b.dataset.key.split('/'); await C.loadTheme(t);
    // 自分で採点する問題は、テストには出さない
    const units = C.theme(t).ch.find(c => c.id === ch).units.map(u => ({ ...u, cards: u.cards.filter(id => { const k = C.card(id); return !k.m || k.v; }) }));
    begin('test', planTest({ units }), { id: b.dataset.key, back: `#theme-${t}` });
  },
  use: b => { const on = state.use[b.dataset.key]?.[0] === b.dataset.v; if (on) delete state.use[b.dataset.key]; else state.use[b.dataset.key] = [b.dataset.v, today()]; save(); keepOpen(b); },
  unsave: b => { delete state.saved[b.dataset.id]; save(); again(); },
};
const keepOpen = b => { const i = [...document.querySelectorAll('.use')].indexOf(b.closest('.use')); again(); const d = document.querySelectorAll('.use')[i]; if (d) d.open = true; };
export function onSubmit(f) { const v = f.querySelector('input').value.trim(); if (v) state.use[f.dataset.key] = [v, today()]; else delete state.use[f.dataset.key]; save(); keepOpen(f); }
