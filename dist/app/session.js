// 出題の画面。要点を読む → 答える → 解説を読む → 次へ、をくり返し、最後にまとめを出す
import { html, raw, icon, $, $$, plain, cells, after, dateText, toast, copy, yes } from './ui.js';
import { state, save, today } from './store.js';
import { grade, ink, addLog, pace, setTheme, PACE, REVIEW } from './state.js';
import { AGAIN, HARD, GOOD, EASY } from './fsrs.js';
import { planToday, planTired, planTrace, dueCards, themeOfCard } from './plan.js';
import * as C from './content.js';
import { speak, hush, hasVoice, canListen, listen, compare, chime } from './speech.js';

export const REPO = 'https://github.com/shoito/otona-dopashin';
const GOAL = 8;// まとめテストの合格点（10問中）

// ---------- 始める ----------
/** 何分かに合わせた問題数。3分は6問、5分は10問、10分は20問まで。1問に時間がかかっている人には減らし、速くなっても増やさない */
export const sizeOf = min => Math.max(5, Math.round(min * 60 / Math.max(PACE, pace(state, today()))));
export const planNow = (min = state.set.min, only) => planToday({ state, book: C.book, day: today(), n: sizeOf(min), only });
export function begin(kind, steps, more = {}) {
  if (!steps.length) return;
  state.cur = { kind, day: today(), steps, i: 0, res: [], again: {}, how: {}, ...more }; save(); location.hash = 'play';
}
export const startToday = min => { const p = planNow(min); begin('today', p.steps, { units: p.units }); return p; };
/** 疲れた日の分。trace は「なぞる」（要点を見返してから解く） */
export const tiredNow = n => planTired({ state, book: C.book, day: today(), n });
export const traceNow = () => planTrace({ state, book: C.book, day: today() });
export const startTired = n => begin('tired', tiredNow(n));
export const startTrace = () => begin('tired', traceNow(), { trace: 1 });
/** 途中でやめたセッション（その日のうちだけ） */
export const paused = () => { const c = state.cur; return c && !c.done && c.day === today() && c.steps?.length && c.i < c.steps.length ? c : null; };
/** 残りの問題数。答えたあと「次へ」を押さずに離れたとき（ans）は、次の問題から数える */
export const leftIn = c => c.steps.slice(c.i + (c.ans || 0)).filter(s => s.t === 'q').length;

// ---------- 1問ごとの画面 ----------
let root, cur, step, k, mode, opts, right, picked, answered, shownAt, snap, seenTerms, autoTimer, undo = null;
const isEn = s => /^[\x20-\x7e‘’“”…—–]+$/.test(plain(s)) && /[a-z]/.test(s);
const lang = s => isEn(s) ? raw(' lang="en"') : '';
const BLANK = /（[\u3000\u200b]+）/;
/** 空欄を枠で見せる。答えたあとは、枠の中に答えを入れる */
const withBlank = (s, fill) => { const [a, b] = s.split(BLANK); return b === undefined ? html`${s}` : html`${a}<span class="blank ${fill ? 'on' : ''}">${fill || raw('&emsp;&emsp;<span class="vh">空欄</span>')}</span>${b}`; };
/** 声に出せる英語（英語の問題だけ） */
const english = () => k.say || (!/^(english|dialogue)\//.test(step.c) || !k.a || !isEn(k.a) ? '' : BLANK.test(k.q) && isEn(k.q.replace(BLANK, '')) ? plain(k.q.replace(BLANK, plain(k.a))) : / /.test(k.a) ? plain(k.a) : '');

/** どの答え方で出すか：ふだんは4択。覚えてきたら、選択肢を見ずに思い出す */
function modeOf() {
  if (cur.how[step.c]) return cur.how[step.c];
  const c = state.cards[step.c], strong = c && c[0] >= 7 && state.set.recall && cur.kind !== 'test';
  if (k.m) return k.v && !(strong && c[0] >= 14) ? 'find' : 'recall';
  return strong && k.r ? 'recall' : 'choice';
}

export async function render(el) {
  root = el; cur = state.cur;
  if (!cur || (!cur.done && cur.i >= cur.steps.length)) { location.replace('#today'); return; }
  document.body.classList.add('playing');
  const need = [...new Set(cur.steps.map(s => themeOfCard(s.c || s.u)))];
  if (need.some(t => !C.data(t))) {
    el.innerHTML = '<div class="wait" role="status">読みこんでいます</div>';
    try { await Promise.all(need.map(C.loadTheme)); } catch {
      el.innerHTML = String(html`<div class="empty"><h1 tabindex="-1">教材を読みこめませんでした</h1><p>つながるところで、もう一度ためしてください。ここまでの記録は残っています。</p><button class="btn primary" data-act="retry">もう一度</button><a class="btn quiet" href="#today">戻る</a></div>`); return;
    }
    if (location.hash !== '#play') return;
  }
  undo = null; if (cur.ans && !cur.done) advance();
  if (cur.done) end(); else show();
}
export function leave() { document.body.classList.remove('playing'); clearTimeout(autoTimer); hush(); }

const frame = (body, foot) => {
  const qs = cur.steps.filter(s => s.t === 'q' && s.k !== 'again').length, n = cur.res.length, again = step.k === 'again';
  root.innerHTML = String(html`<div class="play">
    <header class="play-top"><button class="icon-btn" data-act="quit" aria-label="${cur.kind === 'tired' && n ? 'ここで終わる' : '中断する'}">${icon('close')}</button>
      <div class="prog" role="progressbar" aria-label="進み具合" aria-valuemin="0" aria-valuemax="${qs}" aria-valuenow="${n}">${Array.from({ length: qs }, (_, i) => raw(`<i class="${i < n ? (cur.res[i][1] ? 'ok' : 'ng') : i === n && step.t === 'q' && !again ? 'now' : ''}"></i>`))}</div>
      ${undo?.i === cur.i - 1 && html`<button class="icon-btn" data-act="undo" aria-label="ひとつ前の答えを取り消す">${icon('undo')}</button>`}<span class="prog-n">${again ? 'もう一度' : `${Math.min(qs, n + (step.t === 'q' ? 1 : 0))}/${qs}`}</span></header>
    <div class="play-body enter">${body}</div>
    <footer class="play-foot">${foot}</footer></div>`);
  window.scrollTo(0, 0);
};

function show() {
  clearTimeout(autoTimer); hush();
  step = cur.steps[cur.i]; if (!step) return end();
  shownAt = Date.now(); answered = false; picked = -1; seenTerms = new Set();
  if (step.t === 'lesson') return showLesson();
  k = C.card(step.c); if (!k) { cur.steps.splice(cur.i, 1); return show(); }
  mode = cur.how[step.c] = modeOf(); snap = null;
  if (mode === 'recall') showRecall(); else showChoices();
  $('.q', root).focus({ preventScroll: true });
}

function showLesson() {
  const u = C.unit(step.u);
  frame(html`<p class="q-theme">${C.theme(u.theme).name}</p><h1 class="q" tabindex="-1">${u.name}</h1>${cur.trace ? html`<p class="note">前に学んだ要点です。小さく声に出しながら、なぞるように読んでください。</p>` : ''}${lessonBody(u)}`, html`<button class="btn primary wide" data-act="next">この単元の問題へ</button>`);
  wireLabs(root);
  $('.q', root).focus({ preventScroll: true });
}
/** 単元の要点（図・3つの要点・例題と、あれば動かす図・くわしい説明）。page は単元のページ（動かす図を開いて出す） */
export function lessonBody(u, page = false) {
  const L = C.lesson(u.id), seen = new Set();
  return html`${raw(C.figure(u.theme, L.f))}
    <ol class="points">${L.p.map(p => html`<li>${raw(C.withTerms(u.theme, p, seen))}</li>`)}</ol>
    ${L.ex && html`<section class="ex"><h2>例題</h2><p>${L.ex[0]}</p>${L.ex[1] && html`<details><summary>答えを見る</summary><p>${raw(C.withTerms(u.theme, L.ex[1], seen))}</p></details>`}</section>`}
    ${L.lab && html`<details class="lab" data-lab="${u.id}"${page && raw(' open')}><summary>${icon('down')}動かして確かめる</summary><p>${L.lab}</p><div class="lab-in"><p class="note" role="status">読みこんでいます</p></div></details>`}
    ${L.more && html`<details class="more"><summary>${icon('down')}くわしく</summary>${L.more.map(p => html`<p>${raw(C.withTerms(u.theme, p, seen))}</p>`)}${L.own && html`<p class="own"><b>考えてみる</b>${L.own}</p>`}${L.src && html`<ul class="src">${L.src.map(([t, h]) => html`<li><a href="${h}" target="_blank" rel="noopener">${t}</a></li>`)}</ul>`}</details>`}`;
}
/** 動かす図のプログラムは、開いたときにはじめて読みこむ（どのテーマにも要るものではないため） */
export function wireLabs(el) {
  for (const d of $$('[data-lab]', el)) {
    let done = false; const [t, key] = d.dataset.lab.split('/');
    const load = async () => {
      if (!d.open || done) return; done = true;
      try { const m = await import(`./${t}/mount.js`); if (d.isConnected) m.mountLab($('.lab-in', d), key); }
      catch (e) { done = false; console.warn(e); $('.lab-in', d).innerHTML = '<p class="note">読みこめませんでした。つながるところで、もう一度開いてください。</p>'; }
    };
    d.addEventListener('toggle', load); load();
  }
}

const head = (text = k.q) => html`<p class="q-theme">${C.theme(k.theme).name}</p>
  ${mode === 'find' && html`<p class="q-task">次の説明には、まちがっている文があります。どれですか？</p>`}
  ${k.w && html`<div class="bubble"><span>${k.w[0]}</span><p lang="en">${k.w[1]}</p>${hasVoice() && html`<button data-act="from" aria-label="相手の言葉を聞く">${icon('sound')}</button>`}</div>`}
  <h1 class="q ${mode === 'find' ? 'small' : ''}" tabindex="-1"${lang(text.replace(BLANK, ''))}>${withBlank(text)}</h1>
  ${k.c && html`<p class="q-ctx">${k.c}</p>`}${k.qf && raw(C.figure(k.theme, k.qf))}
  ${k.say && (hasVoice() && !cur.mute ? html`<div class="hear"><button class="btn soft" data-act="say">${icon('sound')}聞く</button><button class="btn quiet" data-act="slow">ゆっくり</button></div>` : html`<p class="q-ctx">${k.ja && mode === 'choice' ? `音声のかわりに、日本語で出します。英語にすると？「${k.ja}」` : '音声のかわりに、文で出します。'}</p>${!(k.ja && mode === 'choice') && html`<p class="say" lang="en">${k.say}</p>`}`)}`;

/** 「なぞる」のときは、要点を見ながら解ける */
const peek = () => cur.trace ? html`<details class="whole"><summary>要点を見ながら解く</summary><ul class="points plain">${C.lesson(k.unit).p.map(p => html`<li>${p}</li>`)}</ul></details>` : '';

function showChoices() {
  if (mode === 'find') {
    const v = k.v[(state.cards[step.c]?.[4] || 0) % k.v.length];
    opts = v.s.map((t, i) => [t, v.x.includes(i) ? v.r : '']); right = i => v.x.includes(i);
  } else {
    const all = [[k.a, '', 1], ...k.ng.map(([t, r]) => [t, r, 0])]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    opts = all; right = i => !!all[i][2];
  }
  frame(html`${head()}<ol class="opts ${mode}">${opts.map(([t], i) => html`<li><button class="opt" data-act="pick" data-i="${i}"><span class="opt-n" aria-hidden="true">${i + 1}</span><span class="opt-t"${lang(t)}>${t}</span></button></li>`)}</ol>${peek()}`,
    html`<div class="foot-row even"><button class="btn quiet" data-act="dunno">わからない</button>${k.say && hasVoice() && !cur.mute && html`<button class="btn quiet" data-act="mute">いまは聞けない</button>`}</div>`);
  if (k.say && hasVoice() && !cur.mute) speak(k.say);
}

function showRecall() {
  frame(html`${head(k.r === 1 || !k.r ? k.q : k.r)}<p class="think">${k.m ? '自分の言葉で最後まで説明してから、答えを見ます。' : english() ? '英語で声に出して言ってから、答えを見ます。' : '小さく声に出すか、頭の中で言い切ってから、答えを見ます。'}</p>${peek()}<div class="talk"></div><div class="reveal"></div>`,
    html`<div class="foot-row">${!k.m && html`<button class="btn quiet" data-act="choices">選択肢を出す</button>`}<button class="btn primary grow" data-act="reveal">答えを見る</button></div>`);
  if (english() && canListen) $('.talk', root).innerHTML = String(html`<button class="btn soft" data-act="talk">${icon('mic')}声で答える</button><div class="talk-out" role="status"></div>`);
}

// ---------- 答える ----------
/** 採点して記録する。押しなおし（勘だった・余裕など）のときは、答える前の記録に戻してからやり直す */
function settle(g) {
  const id = step.c, day = today(), log = state.log[state.dev]?.[day];
  if (snap) restore(snap, id); else snap = { card: state.cards[id], day, row: log && [...log], steps: [...cur.steps], again: { ...cur.again }, res: [...cur.res] };
  const was = snap.card, ok = g > AGAIN;
  if (cur.trace) {
    // 要点を見た直後の正解では、覚えているかがわからない。復習の日は変えず、思い出せた割合にも数えない
    if (!ok) state.cards[id] = grade(id, was, g, day, state.set.keep);
    addLog(state, day, [1, +ok, 0, 0, 0, 0]); cur.res.push([id, +ok, ink(was, day), ink(state.cards[id], day)]);
  } else if (step.k !== 'again') {
    // 復習の間隔を変えるのは、その日はじめて解いたときだけ
    if (!was || was[2] !== day) {
      state.cards[id] = grade(id, was, g, day, state.set.keep);
      addLog(state, day, [1, +ok, was ? 1 : 0, was && ok ? 1 : 0, 0, was ? 0 : 1]);
      if (!was) state.begun[k.theme] = day;
      if (!state.themes[k.theme]) setTheme(state, k.theme, REVIEW);
    } else addLog(state, day, [1, +ok, 0, 0, 0, 0]);
    cur.res.push([id, +ok, was ? ink(was, day) : 0, ink(state.cards[id], day)]);
  }
  // まちがえた問題は、ほかの問題をはさんでもう一度出す（2回まで）。疲れた日は増やさず、次の日に出す
  if (!ok && cur.kind !== 'test' && cur.kind !== 'tired' && (cur.again[id] || 0) < 2) {
    cur.again[id] = (cur.again[id] || 0) + 1; cur.steps.splice(Math.min(cur.steps.length, cur.i + 4), 0, { t: 'q', c: id, k: 'again' });
  }
  cur.ans = 1; save(); return ok;
}
function restore(s, id) {
  delete cur.ans;
  if (s.card) state.cards[id] = s.card; else delete state.cards[id];
  if (s.row) state.log[state.dev][s.day] = [...s.row]; else if (state.log[state.dev]) delete state.log[state.dev][s.day];
  cur.steps = [...s.steps]; cur.again = { ...s.again }; cur.res = [...s.res];
}
const nextText = () => { if (cur.trace && cur.res.at(-1)[1]) return '復習の日は変えません'; const c = state.cards[step.c], n = c[3] - today(); return `次は${after(n)}${n > 1 ? `（${dateText(c[3])}）` : ''}`; };
const later = () => cur.steps.slice(cur.i + 1).some(s => s.c === step.c);

function answer(i) {
  if (answered) return; answered = true; picked = i;
  const ok = i >= 0 && right(i); settle(ok ? GOOD : AGAIN); chime(ok ? 'ok' : 'ng');
  const list = $('.opts', root); list.classList.add('done');
  $$('li', list).forEach((li, n) => {
    const b = $('.opt', li), good = right(n), mine = n === i, wrong = mode === 'find' ? good : !good; b.disabled = true;
    li.className = mode === 'find' ? (good ? 'ng' : mine ? 'mine' : 'rest') : good ? 'ok' : mine ? 'ng' : 'rest';
    $('.opt-n', b).innerHTML = String(mode === 'find' ? (good ? icon('ng') : '') : good ? icon('ok') : icon('ng'));
    b.setAttribute('aria-label', `${mode === 'find' ? (good ? 'まちがっている文' : mine ? 'あなたが選んだ文' : '正しい文') : good ? '正解' : mine ? 'あなたの答え・不正解' : '不正解の選択肢'}：${plain(opts[n][0])}`);
    if (mode === 'find' && mine && !good) li.insertAdjacentHTML('beforeend', '<p class="opt-r">選んだこの文は、合っています。</p>');
    if (wrong && opts[n][1]) li.insertAdjacentHTML('beforeend', String(html`<p class="opt-r">${raw(C.withTerms(k.theme, opts[n][1], seenTerms))}</p>`));
  });
  if (BLANK.test(k.q)) $('.q', root).innerHTML = String(withBlank(k.q, k.a));
  if (mode === 'find') { const fix = k.m.filter(s => !opts.some(([t]) => t === s)), at = $$('li.ng', list).pop(); if (fix.length) at.insertAdjacentHTML('afterend', String(html`<li class="ok"><div class="opt"><span class="opt-n" aria-hidden="true">${icon('ok')}</span><span class="opt-t"><span class="vh">正しくは：</span>${fix}</span></div></li>`)); }
  $('.hear', root)?.remove();
  list.insertAdjacentHTML('afterend', String(feedback(ok, i < 0)));
  const stop = cur.kind === 'tired' && cur.i < cur.steps.length - 1;
  $('.play-foot', root).innerHTML = String(stop ? html`<div class="foot-row even"><button class="btn quiet" data-act="quit">ここで終わる</button><button class="btn primary" data-act="next">次へ</button></div>` : html`<button class="btn primary wide" data-act="next">次へ</button>`);
  progress(); $('[data-act=next]', root).focus({ preventScroll: true });
  if (ok && state.set.auto) autoTimer = setTimeout(next, 1500);
}
const progress = () => { const i = cur.res.length - 1, c = $$('.prog i', root)[i]; if (c && step.k !== 'again') c.className = cur.res[i][1] ? 'ok' : 'ng'; };

function explain() {
  const en = english();
  return html`${k.say && html`${plain(k.a) !== k.say && html`<p class="say" lang="en">${k.say}</p>`}${k.ja && html`<p>${k.ja}</p>`}`}
    ${(k.e || []).map(p => html`<p>${raw(C.withTerms(k.theme, p, seenTerms))}</p>`)}
    ${mode === 'find' && html`<details class="whole"><summary>正しい説明の全文</summary><p>${k.m}</p></details>`}
    ${k.f && raw(C.figure(k.theme, k.f))}
    ${en && hasVoice() && html`<div class="hear"><button class="btn soft" data-act="say">${icon('sound')}聞く</button><button class="btn quiet" data-act="slow">ゆっくり</button>${canListen && html`<button class="btn quiet" data-act="talk">${icon('mic')}まねする</button>`}</div><div class="talk-out" role="status"></div>`}`;
}
const tools = () => html`<div class="tools"><button data-act="save" aria-pressed="${yes(state.saved[step.c])}">${icon(state.saved[step.c] ? 'saved' : 'save')}<span>${state.saved[step.c] ? '保存ずみ' : '保存'}</span></button><button data-act="ask">${icon('ask')}<span>AIに聞く</span></button><a href="${report()}" target="_blank" rel="noopener">${icon('flag')}<span>誤りを知らせる</span></a></div>`;

function feedback(ok, dunno) {
  const rest = mode === 'choice' && k.ng.some(([, r]) => r), again = step.k === 'again';
  return html`<section class="fb">
    <p class="fb-v ${ok ? 'ok' : 'ng'}" role="status">${ok ? '正解' : dunno ? '答えはこちら' : 'ちがいます'}<span class="fb-n">${again ? '' : later() ? `このあともう一度。${nextText()}` : nextText()}</span></p>
    <div class="fb-e">${explain()}</div>
    ${rest && html`<button class="link" data-act="rest" aria-expanded="false">ほかの選択肢がちがう理由${icon('down')}</button>`}
    ${!again && cur.kind !== 'test' && !dunno && html`<div class="chips">${(ok ? [['guess', '勘だった'], ...(cur.trace ? [] : [['easy', '余裕だった']])] : [['slip', '押しまちがえた']]).map(([a, t]) => html`<button class="chip" data-act="${a}" aria-pressed="false">${t}</button>`)}</div>`}
    ${tools()}</section>`;
}
/** 「勘だった」「余裕だった」「押しまちがえた」。もう一度押すと元に戻る */
function regrade(btn) {
  clearTimeout(autoTimer);
  const on = btn.getAttribute('aria-pressed') !== 'true', base = picked >= 0 && right(picked) ? GOOD : AGAIN;
  settle(on ? { guess: AGAIN, easy: EASY, slip: GOOD }[btn.dataset.act] : base);
  $$('.chip', root).forEach(b => b.setAttribute('aria-pressed', on && b === btn)); $('.fb-n', root).textContent = later() ? `このあともう一度。${nextText()}` : nextText(); progress();
}

function reveal() {
  if (answered) return; answered = true; hush();
  if (BLANK.test(k.q)) $('.q', root).innerHTML = String(withBlank(k.q, k.a));
  $('.think', root)?.remove(); $('.talk .btn', root)?.remove();
  $('.reveal', root).innerHTML = String(html`${k.m ? html`<div class="model"><h2>答えの例</h2><p>${k.m.map(s => raw(C.withTerms(k.theme, s, seenTerms)))}</p></div>` : html`<p class="ans"${lang(k.a)} tabindex="-1">${k.a}</p>`}<section class="fb"><div class="fb-e">${explain()}</div>${tools()}</section>`);
  const day = today(), was = state.cards[step.c], fresh = step.k !== 'again' && (!was || was[2] !== day);
  const when = g => cur.trace && g > AGAIN ? '' : fresh ? after(grade(step.c, was, g, day, state.set.keep)[3] - day) : g === AGAIN && (cur.again[step.c] || 0) < 2 ? 'このあと' : '';
  $('.play-foot', root).innerHTML = String(html`<div class="grades" role="group" aria-label="思い出せましたか">${[[AGAIN, '忘れていた'], [HARD, 'あやふや'], [GOOD, '思い出せた']].map(([g, t]) => html`<button class="btn soft" data-act="grade" data-g="${g}"><b>${t}</b><small>${when(g)}</small></button>`)}</div>`);
  ($('.ans', root) || $('.model', root)).focus?.({ preventScroll: true });
}

function next() {
  clearTimeout(autoTimer); hush();
  addLog(state, today(), [0, 0, 0, 0, Math.round(Math.min(step.t === 'lesson' ? 120 : 90, (Date.now() - shownAt) / 1000)), 0]);
  if (step.t === 'lesson' && !(cur.trace && state.lessons[step.u])) state.lessons[step.u] = today();
  advance(); show();
}
const advance = () => { cur.i++; delete cur.ans; save(); };

// ---------- 声で答える ----------
async function talk(btn) {
  const out = btn.closest('.talk')?.querySelector('.talk-out') || $('.talk-out', root), label = btn.innerHTML, target = english();
  btn.disabled = true; btn.innerHTML = String(html`${icon('mic')}聞いています`); clearTimeout(autoTimer);
  const r = await listen(); btn.disabled = false; btn.innerHTML = label; if (!out.isConnected) return;
  if (!r.text) { out.textContent = /not-allowed/.test(r.error) ? 'マイクが使えません。ブラウザーの設定で、このページにマイクを許可してください。' : r.error === 'no-speech' ? '声が聞きとれませんでした。もう一度どうぞ。' : '聞きとりが使えませんでした。声に出してから、答えを見て比べてください。'; return; }
  const best = r.text.map(t => ({ ...compare(target, t), t })).sort((a, b) => b.rate - a.rate)[0];
  out.innerHTML = String(answered ? html`<p lang="en">${best.shown.map((w, i) => html`<span class="${best.ok[i] ? 'w-ok' : 'w-ng'}">${w}</span> `)}</p><p class="note">${best.rate > .95 ? 'お手本のとおりに聞こえました。' : `下線の単語が、ちがって聞こえました：${best.t}`}</p>` : html`<p class="note">こう聞こえました</p><p lang="en">${best.t}</p>`);
}

// ---------- 補助 ----------
const about = () => `【テーマ】${plain(C.theme(k.theme).name)}\n【問題】${k.w ? `${k.w[0]}「${k.w[1]}」\n` : ''}${plain(k.q)}${k.c ? `\n${plain(k.c)}` : ''}\n【答え】${k.m ? k.m.join('') : k.say || plain(k.a)}${k.e ? `\n【解説】${k.e.join('\n')}` : ''}`;
const report = () => `${REPO}/issues/new?title=${encodeURIComponent(`教材の誤り：${plain(k.q).slice(0, 40)}`)}&body=${encodeURIComponent(`問題のID：${step.c}\n${about()}\n\n【気づいたこと】\n`)}`;
async function ask() {
  const text = `次の内容を、もっと深く理解したいです。\n\n${about()}\n\n1. なぜそうなるのかを、身近な具体例で説明してください。\n2. まちがえやすい点があれば教えてください。\n3. 最後に、わたしが理解できたかを確かめる質問を1つ出してください。`;
  toast(await copy(text) ? 'コピーしました。ClaudeやChatGPTに貼ると、続きを聞けます' : 'コピーできませんでした');
}

// ---------- 終わり ----------
/** 疲れた日の終わり。続きはすすめず、休むことをすすめる */
function endTired(first) {
  const day = today(), N = cur.res.length, ok = cur.res.filter(r => r[1]).length, left = dueCards(state, day).length;
  if (first) { cur.done = 1; state.done = day; save(); chime('end'); }
  root.innerHTML = String(html`<div class="play end"><div class="play-body">
    <h1 class="end-t" tabindex="-1">今日はここまで</h1>
    ${cells(cur.res.map(r => r[3]), 'big')}
    <p class="end-s">${N}問中${ok}問に正解。${ok < N ? 'まちがえた問題は、明日からの復習に入ります。' : ''}${cur.trace && ok ? '要点を見てからの正解なので、復習の日は変えていません。' : ''}${left ? '残りの復習は、明日からの分に回します。' : ''}</p>
    <section class="end-sec"><h2>このあと3分は、スマホを見ない</h2><p>画面を閉じ、目を閉じて休んでください。学んだあとに静かに休むと、覚えたことが少し残りやすいという研究があります。眠いときは、早めに寝るのがいちばんです。</p></section>
    </div><footer class="play-foot"><a class="btn primary wide" href="#today">終わる</a></footer></div>`);
  $('.end-t', root).focus({ preventScroll: true }); window.scrollTo(0, 0);
}
function end() {
  if (cur.kind === 'tired') return endTired(!cur.done);
  const day = today(), first = !cur.done, N = cur.res.length, ok = cur.res.filter(r => r[1]).length, miss = cur.res.filter(r => !r[1]).map(r => r[0]);
  const up = cur.res.filter(r => r[3] > r[2]).length, tomorrow = dueCards(state, day + 1).length, learned = (cur.units || []).filter(u => state.lessons[u]), test = cur.kind === 'test', pass = test && ok >= GOAL * N / 10;
  if (first) {
    cur.done = 1; if (cur.kind === 'today') state.done = day;
    if (test) { const o = state.tests[cur.id]; if (!o || ok * 10 / N > o[0]) state.tests[cur.id] = [Math.round(ok * 10 / N), day]; }
    save(); chime('end');
  }
  const title = test ? (pass ? 'まとめテスト、合格' : 'まとめテスト、もう少し') : cur.kind === 'today' ? `今日の${cur.min || state.set.min}分、終わり` : '練習、終わり';
  const mins = Math.max(1, Math.round(tomorrow * pace(state, day) / 60)), when = state.set.when;
  root.innerHTML = String(html`<div class="play end"><div class="play-body">
    <h1 class="end-t" tabindex="-1">${title}</h1>
    ${N ? html`<div class="cells big ink-in" aria-hidden="true">${cur.res.map((r, i) => raw(`<i class="c${r[3]}" style="--from:var(--ink-${r[2]});animation-delay:${Math.min(i * 45, 900) + 200}ms"></i>`))}</div>` : ''}
    <p class="end-s">${N}問中${ok}問に正解${test ? `（合格は${Math.ceil(GOAL * N / 10)}問から）` : ''}。${up ? `${up}問の記憶が濃くなりました。` : ''}</p>
    ${learned.length ? html`<section class="end-sec"><h2>今日学んだ単元</h2>${learned.map(u => html`<h3>${C.unit(u).name}</h3><ul class="points plain">${C.lesson(u).p.map(p => html`<li>${p}</li>`)}</ul>`)}</section>` : ''}
    ${miss.length ? html`<section class="end-sec"><h2>まちがえた問題</h2><div class="qa">${[...new Set(miss)].map(id => { const x = C.card(id); return html`<details><summary>${x.q}</summary><p class="qa-a"${lang(x.a || '')}>${x.m ? x.m.join('') : x.a}</p></details>`; })}</div></section>` : ''}
    <section class="end-sec"><h2>次の復習</h2><p>${!tomorrow ? '明日は復習がありません。新しい単元に進めます。' : tomorrow > sizeOf(state.set.min) ? `明日は${tomorrow}問。1回で終わらない分は、次の日に回ります。` : `明日は${tomorrow}問、約${mins}分です。`}${when && `「${when}」の約束です。`}</p>
    ${!when && html`<p class="note">いつやるかを先に決めると、続けやすくなります。</p><div class="chips">${['朝の支度のあと', '通勤の電車で', '昼休みに', '夕食のあと', '寝る前に'].map(w => html`<button class="chip" data-act="when" data-w="${w}">${w}</button>`)}</div>`}</section>
    </div><footer class="play-foot"><div class="foot-row">${cur.kind === 'today' ? html`<button class="btn quiet" data-act="more">もう3分</button>` : cur.kind === 'test' && !pass ? html`<button class="btn quiet" data-act="retest">もう一度</button>` : ''}<a class="btn primary grow" href="${cur.back || '#today'}">${cur.back ? '戻る' : '終わる'}</a></div></footer></div>`);
  $('.end-t', root).focus({ preventScroll: true }); window.scrollTo(0, 0);
}

// ---------- 操作 ----------
export const actions = {
  retry: () => render(root), quit: () => { if (cur.kind === 'tired' && !cur.done && cur.res.length) { clearTimeout(autoTimer); hush(); return end(); } location.hash = cur.back?.slice(1) || 'today'; }, next,
  pick: b => answer(+b.dataset.i), dunno: () => answer(-1), reveal,
  choices: () => { mode = cur.how[step.c] = 'choice'; showChoices(); $('.q', root).focus({ preventScroll: true }); },
  mute: () => { cur.mute = 1; save(); hush(); showChoices(); },
  undo: () => { const u = undo; undo = null; restore(u.snap, u.id); cur.i = u.i; save(); show(); },
  grade: b => { settle(+b.dataset.g); undo = { snap, id: step.c, i: cur.i }; chime(+b.dataset.g > AGAIN ? 'ok' : 'ng'); next(); },
  guess: regrade, easy: regrade, slip: regrade,
  say: () => { clearTimeout(autoTimer); speak(english()); }, slow: () => { clearTimeout(autoTimer); speak(english(), true); }, from: () => speak(k.w[1]), talk,
  rest: b => { clearTimeout(autoTimer); const on = $('.opts', root).classList.toggle('all'); b.setAttribute('aria-expanded', on); },
  save: b => { clearTimeout(autoTimer); if (state.saved[step.c]) delete state.saved[step.c]; else state.saved[step.c] = today(); save(); b.closest('.tools').outerHTML = String(tools()); if (state.saved[step.c]) toast('保存しました。「調べる」から見返せます'); },
  ask: () => { clearTimeout(autoTimer); ask(); },
  more: () => { const p = planNow(3); if (!p.steps.length) return toast('今日出せる問題は、もうありません'); state.cur = null; begin('today', p.steps, { units: p.units, min: 3 }); render(root); },
  retest: () => { const again = cur; begin('test', [...again.steps].sort(() => Math.random() - .5), { id: again.id, back: again.back }); render(root); },
  when: b => { state.set.when = b.dataset.w; save(); b.closest('.chips').outerHTML = String(html`<p>「${b.dataset.w}」に決めました。設定で変えられます。</p>`); },
};
export function onKey(e) {
  if (!step && !cur?.done) return;
  const n = +e.key, onButton = e.target.closest?.('button,a,summary');
  if (e.key === 'Escape') return actions.quit();
  if (e.key === 'z' && undo?.i === cur.i - 1) return actions.undo();
  if (cur.done || !step) return;
  if (step.t === 'lesson') { if (e.key === 'Enter' && !onButton) next(); return; }
  if (mode === 'recall') {
    if (!answered && (e.key === ' ' || e.key === 'Enter') && !onButton) { e.preventDefault(); reveal(); }
    else if (answered && n >= 1 && n <= 3) $$('.grades .btn', root)[n - 1]?.click();
  } else if (!answered && n >= 1 && n <= opts.length) answer(n - 1);
  else if (!answered && e.key === '0') answer(-1);
  else if (answered && e.key === 'Enter' && !onButton) next();
}
