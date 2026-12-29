// 起動と画面の切りかえ。住所は #名前 だけを使う（例：#theme-llm、#unit-llm-tk）
import { $, $$, sheet, html, icon, plain, toast } from './ui.js';
import { state, load, save, today } from './store.js';
import { watch } from './phrase.js';
import * as C from './content.js';
import * as Session from './session.js';
import * as Home from './home.js';
import * as Themes from './themes.js';
import * as Search from './search.js';
import * as Records from './records.js';
import * as Settings from './settings.js';
import * as About from './about.js';

const main = $('#main'), actions = { ...Home.actions, ...Themes.actions, ...Search.actions, ...Records.actions, ...Settings.actions, ...About.actions };
/** 住所 → [描く関数, 選ばれるタブ, 題名] */
function route(hash) {
  const [a, b, c] = hash.split('-');
  return a === 'themes' ? [Themes.renderThemes, 'themes', 'テーマ'] : a === 'theme' ? [el => Themes.renderTheme(el, b), 'themes', plain(C.theme(b)?.name || '')]
    : a === 'unit' ? [el => Themes.renderUnit(el, b, c), 'themes', plain(C.unit(`${b}/${c}`)?.name || '')] : a === 'extra' ? [el => Themes.renderExtra(el, b, c), 'themes', plain(C.data(b)?.extras?.find(x => x[0] === c)?.[1] || C.theme(b)?.name || '')] : a === 'search' ? [Search.renderSearch, 'search', '調べる']
    : a === 'records' ? [Records.renderRecords, 'records', '記録'] : a === 'settings' ? [Settings.renderSettings, '', '設定'] : a === 'about' ? [About.renderAbout, '', '学び方のしくみと根拠']
    : a === 'pick' ? [Home.renderPick, 'today', '学ぶテーマ'] : a === 'play' ? [Session.render, '', '学習中'] : [Home.renderHome, 'today', ''];
}
let at = null; const scrolls = new Map(); let moved = false;
function draw({ keep = false } = {}) {
  let hash = location.hash.slice(1);
  if (hash === 'go') { history.replaceState(null, '', '#today'); if (Session.paused()) { location.hash = 'play'; return; } if (Object.keys(state.themes).length && Session.startToday(state.set.min).steps.length) return; hash = 'today'; }
  if (at === 'play' && hash !== 'play') Session.leave();
  const [view, tab, title] = route(hash), y = window.scrollY; at = hash;
  main.oninput = main.onchange = null; main.className = `v-${hash.split('-')[0] || 'today'}`;
  $$('.nav a').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = title ? `${title}｜おとなのドパシン` : 'おとなのドパシン'; view(main);
  if (keep) { window.scrollTo(0, y); return; }
  window.scrollTo(0, moved ? 0 : scrolls.get(hash) || 0); moved = false;
  if (hash !== 'play') $('h1', main)?.focus({ preventScroll: true });
}
document.addEventListener('scroll', () => { if (at !== null) scrolls.set(at, window.scrollY); }, { passive: true });
window.addEventListener('hashchange', () => draw());
window.addEventListener('otona:redraw', () => draw({ keep: true }));
window.addEventListener('otona:changed', () => { if (at !== 'play') draw({ keep: true }); });
window.addEventListener('otona:full', () => toast('端末の空きが足りず、記録を保存できませんでした'));

document.addEventListener('click', e => {
  const t = e.target.closest('[data-term]'); if (t) { const [th, i] = t.dataset.term.split(':'), [w, d] = C.data(th).terms[+i]; sheet(html`<h2>${w}</h2><p>${d}</p>`); return; }
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) { const f = (at === 'play' ? Session.actions : actions)[b.dataset.act]; if (f) f(b); return; }
  if (e.target.closest('a[href^="#"]')) moved = true;
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('.use-f')) Themes.onSubmit(e.target); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || $('#sheet').open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (e.target.dataset?.term && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return e.target.click(); }
  if (at === 'play') return Session.onKey(e);
  if (e.key === '/') { e.preventDefault(); location.hash = 'search'; setTimeout(() => $('#q')?.focus(), 30); }
});

// ---------- オフライン ----------
async function offline() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('sw.js');
    // 新しい版は、学習中でなく、画面を見ていないときに入れかえる
    const swap = () => { if (reg.waiting && document.hidden && at !== 'play') reg.waiting.postMessage('update'); };
    document.addEventListener('visibilitychange', () => { swap(); if (!document.hidden) reg.update().catch(() => {}); });
    if (had) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  } catch { /* 使えない環境でも、つながっていれば動く */ }
}

// ---------- 起動 ----------
watch([main, $('#sheet'), $('#toast')]);
let opened = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && opened !== today()) { opened = today(); if (at !== 'play') draw(); } });
history.scrollRestoration = 'manual';
try {
  await C.loadCatalog(); load(C.cardExists); Settings.applySettings();
  for (const t of Object.keys(state.themes)) if (!C.theme(t)) delete state.themes[t];
  if (state.cur && !state.cur.done && !state.cur.steps?.every(s => s.t === 'lesson' ? C.unit(s.u) : C.cardExists(s.c))) { state.cur = null; save(); }
  document.body.classList.remove('boot'); draw(); offline();
} catch (e) {
  console.error(e); document.body.classList.remove('boot');
  main.innerHTML = String(html`<div class="empty"><h1>読みこめませんでした</h1><p>つながるところで、もう一度開いてください。</p><button class="btn primary" onclick="location.reload()">もう一度</button></div>`);
}
