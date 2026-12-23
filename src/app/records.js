// 「記録」：覚えた数、つづいた日、これから来る復習、全問題の「記憶の地図」
import { html, raw, icon, $, plain, dateText, weekday, inkBar, INK, num } from './ui.js';
import { state, today } from './store.js';
import { days, streak, dateOf, known, ink, strength } from './state.js';
import * as C from './content.js';
import { inkCounts } from './home.js';

const WEEKS = 12;
export function renderRecords(el) {
  const day = today(), all = days(state), ids = C.themes().flatMap(t => C.theme(t).cards), n = inkCounts(ids), got = ids.filter(id => known(state.cards[id])).length;
  const total = Object.values(all).reduce((a, r) => a + r[0], 0), active = Object.values(all).filter(r => r[0]).length;
  if (!total) { el.innerHTML = String(html`<header class="top"><h1 class="page-t" tabindex="-1">記録</h1><a class="icon-btn" href="#settings" aria-label="設定">${icon('gear')}</a></header><div class="empty"><p>最初の1回を終えると、覚えた数や、これから来る復習がここに出ます。</p><a class="btn primary" href="#today">今日の分へ</a></div>${map()}`); return; }
  el.innerHTML = String(html`<header class="top"><h1 class="page-t" tabindex="-1">記録</h1><a class="icon-btn" href="#settings" aria-label="設定">${icon('gear')}</a></header>
    <section class="panel"><p class="figure"><b>${num(got)}</b>問を覚えました</p><p class="note">3週間たっても9割がた思い出せる見込みの問題を、「覚えた」と数えています。学んだ${num(ids.length - n[0])}問のうち、いま思い出せる見込みは約${num(Math.round(ids.reduce((a, id) => a + (state.cards[id] ? strength(state.cards[id], day) : 0), 0)))}問です。</p>
      ${inkBar(n)}<ul class="legend">${[4, 3, 2, 1, 0].map(i => html`<li><i class="c${i}"></i>${INK[i]}<b>${num(n[i])}</b></li>`)}</ul></section>
    <div class="cols">
    <section class="panel"><h2>つづいた日</h2><p class="figure s"><b>${streak(all, day)}</b>日連続</p><p class="note">1日休んでも、前の休みから7日たっていれば途切れません。これまでに${num(active)}日、${num(total)}問。</p>${calendar(all, day)}</section>
    <section class="panel"><h2>これから来る復習</h2>${forecast(day)}</section></div>
    ${rate(all, day)}
    ${map()}`);
}
/** 12週間のカレンダー。左が古い週、上が月曜 */
function calendar(all, day) {
  const from = day - dateOf(day).w - (WEEKS - 1) * 7, lv = n => n ? Math.min(4, 1 + Math.floor(n / 8)) : 0; let sum = 0;
  const cols = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, i) => { const d = from + w * 7 + i, n = all[d]?.[0] || 0; sum += n; return d > day ? raw('<i class="none"></i>') : raw(`<i class="c${lv(n)}${d === day ? ' now' : ''}" title="${dateText(d)}：${n ? n + '問' : '休み'}"></i>`); }));
  const months = Array.from({ length: WEEKS }, (_, w) => { const a = dateOf(from + w * 7), b = dateOf(from + w * 7 - 7); return !w || a.m !== b.m ? `${a.m}月` : ''; });
  return html`<div class="cal" role="img" aria-label="この12週間に${num(sum)}問を解きました"><div class="cal-m">${months.map(m => html`<span>${m}</span>`)}</div><div class="cal-d">${[0, 2, 4].map(i => html`<span style="grid-row:${i + 1}">${weekday(i)}</span>`)}</div><div class="cal-g">${cols}</div></div>`;
}
/** 14日先までの復習の数 */
function forecast(day) {
  const n = Array(14).fill(0); for (const [id, c] of Object.entries(state.cards)) if (state.themes[id.split('/')[0]]?.[0]) { const d = Math.max(0, c[3] - day); if (d < 14) n[d]++; }
  const max = Math.max(...n, 1), sum = n.reduce((a, b) => a + b, 0), top = n.indexOf(max);
  return html`<p class="figure s"><b>${num(sum)}</b>問<small>2週間で</small></p><div class="bars" role="img" aria-label="${n.map((x, i) => `${i ? dateText(day + i) : '今日'}${x}問`).join('、')}">${n.map((x, i) => html`<div class="bar" tabindex="0" title="${i ? dateText(day + i) : '今日'}：${x}問">${x && (i === 0 || i === top) ? html`<b>${x}</b>` : ''}<i style="--h:${(x / max).toFixed(3)}"></i><span>${i === 0 ? '今日' : i % 3 === 0 ? dateText(day + i).replace('月', '/').replace('日', '') : ''}</span></div>`)}</div>`;
}
/** 復習で思い出せた割合を、目標と比べる */
function rate(all, day) {
  let n = 0, ok = 0; for (let d = day - 29; d <= day; d++) if (all[d]) { n += all[d][2]; ok += all[d][3]; }
  if (n < 20) return '';
  const p = Math.round(ok / n * 100), goal = Math.round(state.set.keep * 100), diff = p - goal;
  return html`<section class="panel"><h2>復習で思い出せた割合</h2><p class="figure s"><b>${p}</b>%<small>目標は${goal}%</small></p><div class="meter" role="img" aria-label="${p}%。目標は${goal}%"><i style="width:${p}%"></i><u style="left:${goal}%"></u></div><p class="note">最近30日の復習${num(n)}問から。${diff >= 5 && goal < 95 ? '目標より高いので、復習の間隔はもう少し長くてもよさそうです。設定で目標を下げると、新しい問題が増えます。' : diff <= -8 && goal < 95 ? '目標より低めです。設定で目標を上げると、忘れる前に復習が来ます。' : '目標に近い値です。いまの間隔が合っています。'}</p></section>`;
}
/** 全問題を1つずつのマスで見せる */
function map() {
  const day = today(), S = 9, G = 2, W = 34;
  const grid = T => { const at = [[], [], [], [], []]; T.cards.forEach((id, i) => at[ink(state.cards[id], day)].push(`M${i % W * (S + G)} ${Math.floor(i / W) * (S + G)}h${S}v${S}h-${S}z`)); const h = Math.ceil(T.cards.length / W) * (S + G) - G; return raw(`<svg viewBox="0 0 ${W * (S + G) - G} ${h}" aria-hidden="true">${at.map((p, i) => p.length ? `<path class="c${i}" d="${p.join('')}"/>` : '').join('')}</svg>`); };
  return html`<section class="sec"><div class="sec-h"><h2>記憶の地図</h2></div><p class="note">1マスが1問です。覚えるほど濃くなり、復習の時期が来ると薄くなります。</p>
    <div class="map">${C.themes().map(t => { const T = C.theme(t), n = T.cards.filter(id => state.cards[id]).length; return html`<a href="#theme-${t}" aria-label="${plain(T.name)}：${T.cards.length}問のうち${n}問を学習"><span>${T.name}</span>${grid(T)}</a>`; })}</div></section>`;
}
export const actions = {};
