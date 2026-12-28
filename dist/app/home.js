// 「今日」の画面と、学ぶテーマを選ぶ画面
import { html, raw, icon, $, $$, cells, dateLong, weekday, inkBar, toast, num, yes, sheet } from './ui.js';
import { state, save, today, canSave, keep } from './store.js';
import { ink, days, streak, dateOf, setTheme, LEARN, REVIEW, known } from './state.js';
import { learning, dueCards, unitsLeft, themeOfCard } from './plan.js';
import * as C from './content.js';
import { planNow, tiredNow, traceNow, startTired, startTrace, startToday, paused, leftIn, begin } from './session.js';

const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const framed = window.top !== window;

/** 濃さごとの数 [まだ, 覚えはじめ, なじんできた, 覚えた, しっかり] */
export const inkCounts = ids => { const day = today(), n = [0, 0, 0, 0, 0]; for (const id of ids) n[ink(state.cards[id], day)]++; return n; };
export const inks = ids => { const day = today(); return ids.map(id => ink(state.cards[id], day)); };
/** テーマの進み具合の1行（濃さの帯と、覚えた数） */
export const progressOf = t => { const ids = C.theme(t).cards; return html`${inkBar(inkCounts(ids))}<span class="row-n">${ids.filter(id => known(state.cards[id])).length}<small>/${ids.length}</small></span>`; };

let plan = null;
export function renderHome(el) {
  if (!Object.keys(state.themes).length) return renderPick(el, true);
  const day = today(), rest = paused(), doneToday = state.done === day && !rest, all = days(state), run = streak(all, day), min = state.set.min;
  plan = rest ? null : planNow(doneToday ? 3 : min);
  const rested = doneToday && state.cur?.kind === 'tired' && state.cur.day === day, tired = doneToday || rest?.kind === 'tired' ? 0 : tiredNow().length;
  const names = u => `「${C.unit(u).name}」`;
  const line = rest ? (leftIn(rest) ? `途中までできています。あと${leftIn(rest)}問です。` : '最後まで答えました。まとめを見て終わりです。')
    : rested ? `${state.cur.res.length}問に答えました。ゆっくり休んでください。`
    : doneToday ? (all[day] ? `${all[day][0]}問を解きました。続けるなら、あと3分だけ。` : '')
    : !plan.steps.length ? '' : [plan.review && `復習${plan.review}問`, plan.units.length && `新しい単元${names(plan.units[0])}${plan.units.length > 1 ? `など${plan.units.length}つ` : ''}`].filter(Boolean).join('と、');
  const marks = rest ? rest.steps.filter(s => s.t === 'q' && s.k !== 'again').map((s, i) => rest.res[i] ? rest.res[i][3] : inks([s.c])[0]) : doneToday && state.cur?.done && state.cur.day === day ? state.cur.res.map(r => r[3]) : inks(plan.steps.filter(s => s.t === 'q').map(s => s.c));
  const empty = !rest && !plan.steps.length;
  el.innerHTML = String(html`
    <header class="top"><p class="date">${dateLong(day)}</p><a class="icon-btn" href="#settings" aria-label="設定">${icon('gear')}</a></header>
    ${moved()}
    <section class="hero ${doneToday ? 'done' : ''}">
      <h1 tabindex="-1">${rest ? '続きから' : rested ? '今日はここまで' : doneToday ? '今日の分、終わり' : empty ? '今日はお休みです' : `今日の${min}分`}</h1>
      <p>${empty && !doneToday ? 'いま出せる復習も、新しい単元もありません。テーマを選ぶと、新しい単元が出ます。' : line}</p>
      ${marks.length ? cells(marks, doneToday ? '' : 'on-accent') : ''}
      <div class="hero-row">${empty ? html`<a class="btn on-accent" href="#pick">テーマを選ぶ</a>` : html`<button class="btn ${rested ? 'quiet' : doneToday ? 'soft' : 'on-accent'}" data-act="${rest ? 'resume' : doneToday ? 'more' : 'start'}">${rest ? '続ける' : doneToday ? 'もう3分' : 'はじめる'}</button>`}
        ${!rest && !doneToday && !empty && html`<div class="seg on-accent" role="group" aria-label="1回の長さ">${[3, 5, 10].map(m => html`<button data-act="min" data-m="${m}" aria-pressed="${yes(m === min)}">${m}分</button>`)}</div>`}</div>
      ${tired ? html`<button class="btn hero-tired" data-act="tired">疲れている日は、軽めに</button>` : ''}
    </section>
    ${week(all, day, run)}
    ${notice()}
    <section class="sec"><div class="sec-h"><h2>学んでいるテーマ</h2><a class="link" href="#pick">選びなおす</a></div>${learningList()}</section>`);
}

function week(all, day, run) {
  const w = dateOf(day).w, from = day - w, max = 4;
  return html`<section class="week" aria-label="今週の学習"><ol>${Array.from({ length: 7 }, (_, i) => { const d = from + i, n = all[d]?.[0] || 0, lv = n ? Math.min(max, 1 + Math.floor(n / 8)) : 0; return html`<li class="${d === day ? 'now' : ''}"><i class="c${lv}"></i><span>${weekday(i)}</span><span class="vh">${d > day ? '' : n ? `${n}問` : '休み'}</span></li>`; })}</ol>
    <p>${run > 1 ? html`<b>${run}</b>日連続` : ''}</p></section>`;
}
function learningList() {
  const ts = learning(state), rest = Object.values(state.themes).filter(v => v[0] === REVIEW).length;
  if (!ts.length) return html`<p class="note">新しい単元を出すテーマが、まだ選ばれていません。</p>`;
  return html`<ul class="rows">${ts.map(t => { const u = unitsLeft(state, C.book, t)[0]; return html`<li><a class="row" href="#theme-${t}"><span class="row-t">${C.theme(t).name}</span><span class="row-s">${u ? `次の単元：${u.name}` : 'すべての単元を学びました'}</span><span class="row-p">${progressOf(t)}</span></a></li>`; })}</ul>
    ${rest ? html`<p class="note">ほかに、復習だけのテーマが${rest}つあります。</p>` : ''}`;
}

const card = (id, title, body, more = '') => html`<section class="notice"><h2>${title}</h2><p>${body}</p><div class="notice-row">${more}<button class="link" data-act="hide" data-id="${id}">閉じる</button></div></section>`;
/** 以前の版から来た人へ（1回だけ） */
const moved = () => {
  if (!state.from || state.hide?.from) return ''; const ts = learning(state).filter(C.theme);
  return card('from', '1つのアプリに作り直しました', html`これまでの${state.from.themes}テーマ・${num(state.from.cards)}問の記録は、そのまま引き継いでいます。復習は、全テーマまとめて「今日の${state.set.min}分」に出ます。${ts.length ? `新しい単元は${ts.map(t => `「${C.theme(t).name}」`).join('')}から出します。` : ''}`, html`<a class="link" href="#pick">テーマを選びなおす</a><a class="link" href="#about">変わったこと</a>`);
};
/** 記録を失わないためのお知らせ（1度に1つだけ） */
function notice() {
  const day = today(), n = Object.keys(state.cards).length, hid = state.hide || {};
  if (!canSave) return html`<section class="notice"><h2>この画面では記録が残りません</h2><p>${framed ? '別の画面の中で開いているためです。' : 'ブラウザーの設定で、保存が止められています。'}ためしに使うことはできます。</p></section>`;
  if (ios && !installed() && !framed && n >= 20 && !(hid.home > day)) return card('home', 'ホーム画面に追加すると、記録が消えにくくなります', 'Safari では、しばらく開かないと記録が消えることがあります。共有ボタンから「ホーム画面に追加」を選んでください。');
  if (n >= 60 && day - Math.max(state.backup, state.at) >= 45 && !(hid.backup > day)) return card('backup', '記録の控えを取っておきませんか', '記録は、この端末の中だけにあります。機種を変えるときや、消えてしまったときのために書き出せます。', html`<a class="link" href="#settings">書き出す</a>`);
  return '';
}

// ---------- テーマを選ぶ ----------
let chosen = null;
export function renderPick(el, first = false) {
  chosen = new Set(learning(state)); const total = C.themes().reduce((a, t) => a + C.theme(t).cards.length, 0);
  el.innerHTML = String(html`${first ? html`<header class="intro"><h1 tabindex="-1">1日5分、<wbr>忘れかけたころに<wbr>思い出す。</h1><p>${C.themes().length}テーマ・${num(total)}問から、今日の分を選んで出します。覚えた問題ほど間隔をあけ、忘れかけた問題を先に出します。</p><h2>学びたいテーマを選んでください</h2><p class="note">3つくらいまでがおすすめです。あとで変えられます。</p></header>`
    : html`<header class="page-h"><a class="back" href="#today">${icon('back')}今日</a><h1 tabindex="-1">学ぶテーマ</h1><p class="note">選んだテーマの新しい単元が、「今日の${state.set.min}分」に出ます。3つくらいまでがおすすめです。外したテーマも、学んだ分の復習は続きます。</p></header>`}
    ${first ? html`${notice()}<div class="quick"><button class="btn soft" data-act="quick">迷ったら、<wbr>AI・お金・健康から</button><a class="link" href="#settings">ほかの端末の記録がある</a></div>` : ''}
    ${C.catalog.courses.map(c => html`<fieldset class="pick"><legend>${c.name}</legend>${c.themes.map(t => html`<label><input type="checkbox" value="${t}" ${chosen.has(t) ? raw('checked') : ''}><span class="pick-t">${C.theme(t).name}</span><span class="pick-s">${C.theme(t).tag}</span></label>`)}</fieldset>`)}
    <div class="pick-foot" ${first ? raw('hidden') : ''}><button class="btn primary wide" data-act="${first ? 'first' : 'picked'}">これで決める</button></div>`);
  el.oninput = () => { chosen = new Set($$('.pick input:checked', el).map(i => i.value)); if (first) { const f = $('.pick-foot', el); f.hidden = !chosen.size; f.firstElementChild.textContent = `${chosen.size}つのテーマではじめる`; } };
}
function applyPick() {
  for (const t of C.themes()) { const on = chosen.has(t), now = state.themes[t]?.[0]; if (on && now !== LEARN) setTheme(state, t, LEARN); else if (!on && now === LEARN) { if (C.theme(t).cards.some(id => state.cards[id])) setTheme(state, t, REVIEW); else delete state.themes[t]; } }
  save();
}

export const actions = {
  start: () => { keep(); startToday(state.set.min); }, more: () => startToday(3).steps.length || toast('今日出せる問題は、もうありません'),
  tired: () => {
    const n = tiredNow().length, tr = traceNow().filter(s => s.t === 'q').length, item = (id, title, note) => html`<button class="way" data-do="${id}"><b>${title}</b><span>${note}</span></button>`;
    sheet(html`<h2>疲れている日の学び方</h2><p class="note">どれも、前に学んだ内容だけです。1問でも答えれば、今日の分になります。</p>${n > 1 ? item('some', `${n}問だけ思い出す`, '短い復習をして終わります。') : ''}${item('one', '1問だけ思い出す', '答えたら、すぐに休みます。')}${tr ? item('trace', `なぞる（要点と${tr}問）`, '要点を見返してから、見ながら解きます。考える元気がない日に。') : ''}`, b => { keep(); if (b.dataset.do === 'trace') startTrace(); else startTired(b.dataset.do === 'one' ? 1 : undefined); });
  },
  resume: () => { location.hash = 'play'; },
  min: b => { state.set.min = +b.dataset.m; save(); renderHome($('#main')); $(`[data-m="${b.dataset.m}"]`)?.focus(); },
  hide: b => { const id = b.dataset.id; state.hide = { ...state.hide, [id]: id === 'from' ? 1 : today() + 30 }; save(); renderHome($('#main')); },
  quick: () => { chosen = new Set(['llm', 'money', 'health']); actions.first(); },
  first: () => { applyPick(); keep(); startToday(state.set.min); },
  picked: () => { applyPick(); location.hash = 'today'; },
};
