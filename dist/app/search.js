// 「調べる」：全テーマの用語・単元・問題をまとめて検索する。保存した問題もここで見返す
import { html, raw, icon, $, plain, esc, num } from './ui.js';
import { state } from './store.js';
import { stuck, planUnit, themeOfCard } from './plan.js';
import * as C from './content.js';
import { qa } from './themes.js';
import { begin } from './session.js';

/** 全角と半角、大文字と小文字、カタカナとひらがなのちがいをなくす。1文字が1文字のままになるようにする（印をつける位置を合わせるため） */
export const fold = s => [...s].map(c => { const n = c.normalize('NFKC'), x = n.length === 1 ? n : c; return /[ァ-ヶ]/.test(x) ? String.fromCharCode(x.charCodeAt(0) - 96) : x.toLowerCase().length === 1 ? x.toLowerCase() : x; }).join('');
const index = [], done = new Set();
function add(t) {
  if (done.has(t)) return; done.add(t); const d = C.data(t);
  d.terms.forEach(([w, text], i) => index.push({ type: 'term', t, w, text, a: fold(w), b: fold(text), i }));
  for (const u of C.theme(t).units) {
    const L = C.lesson(u.id), name = plain(u.name), pts = plain(L.p.join(' '));
    index.push({ type: 'unit', t, u, w: name, text: pts, a: fold(name), b: fold(pts) });
    for (const id of u.cards) { const k = C.card(id), q = (k.w ? `${k.w[0]}「${k.w[1]}」` : '') + plain(k.q), ans = k.m ? k.m.join('') : plain(k.a), e = (k.e || []).join(' '); index.push({ type: 'card', t, id, w: q, text: ans, a: fold(q), b: fold(ans + ' ' + (k.c ? plain(k.c) : '') + ' ' + e) }); }
  }
}
let loading = null;
const loadAll = onStep => loading ||= Promise.all(C.themes().map(t => C.loadTheme(t).then(() => { add(t); onStep(); }))).finally(() => { loading = null; });

export function find(q) {
  const ws = fold(q).split(/[\s　]+/).filter(Boolean); if (!ws.length) return null;
  const hits = { term: [], unit: [], card: [] };
  for (const x of index) {
    let s = 0;
    for (const w of ws) { const i = x.a.indexOf(w), v = x.a === w ? 9 : i === 0 ? 6 : i > 0 ? 4 : x.b.includes(w) ? 1 : 0; if (!v) { s = 0; break; } s += v; }
    if (s) hits[x.type].push([s, x]);
  }
  for (const k in hits) hits[k] = hits[k].sort((a, b) => b[0] - a[0] || a[1].w.length - b[1].w.length).map(([, x]) => x);
  return { ...hits, ws };
}
/** 見つかったところに印をつける */
function mark(text, ws, max = 0) {
  let s = text, f = fold(text);
  if (max && s.length > max) { const i = Math.max(0, Math.min(...ws.map(w => { const p = f.indexOf(w); return p < 0 ? 1e9 : p; })) - 20), from = i > 1e6 ? 0 : i; s = (from ? '…' : '') + s.slice(from, from + max) + (from + max < text.length ? '…' : ''); f = fold(s); }
  const on = new Uint8Array(s.length); for (const w of ws) for (let i = f.indexOf(w); i >= 0; i = f.indexOf(w, i + w.length)) on.fill(1, i, i + w.length);
  let out = ''; for (let i = 0; i < s.length;) { let j = i; while (j < s.length && on[j] === on[i]) j++; const p = esc(s.slice(i, j)); out += on[i] ? `<mark>${p}</mark>` : p; i = j; }
  return raw(out);
}

let query = '', limit = 12;
export function renderSearch(el) {
  el.innerHTML = String(html`<header class="page-h"><h1 tabindex="-1">調べる</h1>
    <div class="sbox" role="search">${icon('search')}<input type="search" id="q" value="${query}" placeholder="用語、単元、問題から探す" aria-label="用語、単元、問題から探す" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div></header><div id="found"></div>`);
  const input = $('#q', el); let wait = 0;
  input.oninput = () => { query = input.value; limit = 12; clearTimeout(wait); wait = setTimeout(draw, 90); };
  draw(); loadAll(() => { if ($('#found')) { clearTimeout(wait); wait = setTimeout(draw, 60); } }).catch(() => { if ($('#found') && !index.length) $('#found').innerHTML = String(html`<p class="note">教材を読みこめませんでした。つながるところで、もう一度開いてください。</p>`); });
}
function draw() {
  const el = $('#found'); if (!el) return;
  const r = find(query), ready = done.size === C.themes().length;
  if (!r) { el.innerHTML = String(shelf(ready)); return; }
  const name = t => plain(C.theme(t).name), n = r.term.length + r.unit.length + r.card.length;
  const more = (list, m) => list.length > m ? html`<button class="link" data-act="moreHits">残り${num(list.length - m)}件も見る</button>` : '';
  el.innerHTML = String(n ? html`<p class="note" role="status">${num(n)}件${ready ? '' : '（まだ読みこんでいます）'}</p>
    ${r.term.length ? html`<section class="sec"><div class="sec-h"><h2>用語</h2></div><dl class="hits">${r.term.slice(0, limit).map(x => html`<div><dt>${mark(x.w, r.ws)}</dt><dd>${mark(x.text, r.ws)}<a class="hit-t" href="#theme-${x.t}">${name(x.t)}</a></dd></div>`)}</dl>${more(r.term, limit)}</section>` : ''}
    ${r.unit.length ? html`<section class="sec"><div class="sec-h"><h2>単元</h2></div><ul class="rows">${r.unit.slice(0, limit).map(x => html`<li><a class="row" href="#unit-${x.t}-${x.u.key}"><span class="row-t">${mark(x.w, r.ws)}</span><span class="row-s">${name(x.t)}</span><span class="row-s">${mark(x.text, r.ws, 60)}</span></a></li>`)}</ul>${more(r.unit, limit)}</section>` : ''}
    ${r.card.length ? html`<section class="sec"><div class="sec-h"><h2>問題</h2></div><div class="qa">${r.card.slice(0, limit).map(x => qa(x.id))}</div>${more(r.card, limit)}</section>` : ''}`
    : html`<div class="empty"><p>「${query.trim()}」は見つかりませんでした。</p><p class="note">${ready ? '短い言葉や、別の言い方でも探してみてください。' : 'まだ読みこんでいます。'}</p></div>`);
}
/** 言葉を入れる前に見せるもの：保存した問題と、つまずいている問題 */
function shelf(ready) {
  const saved = Object.keys(state.saved).filter(C.cardExists).sort((a, b) => state.saved[b] - state.saved[a]), hard = stuck(state).filter(C.cardExists), ok = id => C.data(themeOfCard(id));
  const list = (title, ids, act, note) => html`<section class="sec"><div class="sec-h"><h2>${title}</h2>${ids.length >= 3 ? html`<button class="link" data-act="${act}">まとめて練習</button>` : ''}</div>${note ? html`<p class="note">${note}</p>` : ''}<div class="qa">${ids.filter(ok).slice(0, 50).map(id => qa(id))}</div></section>`;
  if (!saved.length && !hard.length) return html`<div class="empty"><p>${C.themes().length}テーマの用語と問題を、まとめて探せます。</p><p class="note">答えたあとに「保存」を押した問題も、ここに並びます。</p></div>`;
  return html`${saved.length ? list('保存した問題', saved, 'drillSaved') : ''}${hard.length ? list('つまずいている問題', hard, 'drillHard', '3回以上忘れた問題です。要点を読みなおすか、AIに聞いて、覚え方を変えてみてください。') : ''}${!ready ? html`<p class="note">読みこんでいます</p>` : ''}`;
}
const drill = ids => begin('cards', ids.slice(0, 20).map(c => ({ t: 'q', c, k: 'extra' })), { back: '#search' });
export const actions = {
  moreHits: () => { limit += 40; draw(); },
  drillSaved: () => drill(Object.keys(state.saved).filter(C.cardExists).sort((a, b) => state.saved[b] - state.saved[a])),
  drillHard: () => drill(stuck(state).filter(C.cardExists)),
};
