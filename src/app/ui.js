// 画面づくりの共通部品
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
/** そのまま入れてよい HTML（自分で作ったものと、教材の図だけに使う） */
export const raw = s => new Html(s);
const put = v => v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v);
/** aria-pressed などの属性に入れる真偽値 */
export const yes = b => b ? 'true' : 'false';
/** 差しこむ値を自動でエスケープするテンプレート（true・false・null は何も出さない） */
export const html = (parts, ...v) => new Html(parts.reduce((a, s, i) => a + put(v[i - 1]) + s));
export const $ = (q, el = document) => el.querySelector(q);
export const $$ = (q, el = document) => [...el.querySelectorAll(q)];
/** 改行位置の印（U+200B）を取りのぞく。コピー・検索・読み上げ用の文字にする */
export const plain = s => String(s).replace(/[\u200b\u2060]/g, '');

const ICONS = {
  today: '<circle cx="12" cy="12" r="8.2" opacity=".35"/><path d="M12 3.8a8.2 8.2 0 1 1-7.8 5.7"/>',
  themes: '<path d="M4 6.5h16M4 12h16M4 17.5h10"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.6 15.6 4.4 4.4"/>',
  records: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.4"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.4" fill="currentColor"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.4" fill="currentColor"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M5.8 18.2l1.7-1.7M16.5 7.5l1.7-1.7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="m14.5 5-7 7 7 7"/>', go: '<path d="m9.5 5 7 7-7 7"/>', down: '<path d="m5 9.5 7 7 7-7"/>', undo: '<path d="M8.5 5 4.5 9l4 4"/><path d="M4.5 9h9.2a5.3 5.3 0 0 1 0 10.6H9"/>',
  ok: '<path d="m5 12.5 4.6 4.6L19 7.4"/>', ng: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  save: '<path d="M6.5 4h11v16L12 15.6 6.5 20z"/>', saved: '<path d="M6.5 4h11v16L12 15.6 6.5 20z" fill="currentColor"/>',
  sound: '<path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z"/><path d="M16 9a4.4 4.4 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.8"/>',
  ask: '<path d="M4.5 5.5h15v10.6h-8L7 19.8v-3.7H4.5z"/>', flag: '<path d="M6 20.5V4.2M6 5h11.5l-2.3 3.8 2.3 3.8H6"/>', eye: '<path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
};
export const icon = (name, cls = '') => raw(`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`);

// ---------- ことば ----------
const WEEK = '月火水木金土日';
import { dateOf } from './state.js';
export const weekday = w => WEEK[w];
export const dateText = day => { const d = dateOf(day); return `${d.m}月${d.d}日`; };
export const dateLong = day => `${dateText(day)}（${WEEK[dateOf(day).w]}）`;
/** 「明日」「3日後」「2か月後」 */
export function after(n) { return n <= 0 ? '今日' : n === 1 ? '明日' : n < 45 ? `${n}日後` : n < 360 ? `${Math.round(n / 30)}か月後` : `${(n / 365).toFixed(1).replace('.0', '')}年後`; }
export const num = n => n.toLocaleString('ja-JP');

// ---------- 記憶の濃さのマス ----------
/** @param {number[]} levels 濃さ（0〜4） */
export const cells = (levels, cls = '') => html`<div class="cells ${cls}" aria-hidden="true">${levels.map(l => raw(`<i class="c${l}"></i>`))}</div>`;
export const INK = ['まだ', '覚えはじめ', 'なじんできた', '覚えた', 'しっかり覚えた'];
/** 濃さごとの数の帯。counts: [まだ, 覚えはじめ, なじんできた, 覚えた, しっかり] */
export function inkBar(counts, label = '') {
  const n = counts.reduce((a, b) => a + b, 0) || 1;
  return html`<div class="inkbar" role="img" aria-label="${label || counts.map((c, i) => c && `${INK[i]}${c}問`).filter(Boolean).reverse().join('、')}">${[4, 3, 2, 1, 0].map(i => counts[i] ? raw(`<i class="c${i}" style="flex-grow:${(counts[i] / n).toFixed(4)}"></i>`) : '')}</div>`;
}

// ---------- お知らせ・小さな画面 ----------
let timer = 0;
export function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3200); }
/** 下から出る小さな画面。閉じると、開く前にいた場所へ戻る */
export function sheet(body, onAct) {
  const d = $('#sheet'); d.innerHTML = String(html`<div class="sheet-in">${body}<button class="btn quiet wide" data-close>閉じる</button></div>`);
  d.onclick = e => { const b = e.target.closest('button,a'); if (e.target === d || b?.dataset.close !== undefined) return d.close(); if (b && onAct && onAct(b, d) !== false) d.close(); };
  d.showModal(); return d;
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* 下で伝える */ } t.remove(); return ok;
  }
}
