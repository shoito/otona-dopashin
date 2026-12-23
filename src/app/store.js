// 記録の保存（この端末の localStorage）。使えない環境では、開いているあいだだけ覚えておく
import { emptyState, repair, merge, dayOf } from './state.js';
import { fromLegacy, readLegacy } from './legacy.js';

const KEY = 'otona:v3';
const store = (() => { try { const s = window.localStorage; s.setItem('otona:t', '1'); s.removeItem('otona:t'); return s; } catch { return null; } })();
export const canSave = !!store;

/** @type {import('./state.js').State} */
export let state = emptyState();
export const today = () => dayOf();

/** 保存してある記録を読む。はじめてなら、以前の版の記録を探して引き継ぐ */
export function load(exists) {
  const text = store?.getItem(KEY);
  if (text) { try { state = repair(JSON.parse(text)); return; } catch { try { store.setItem(KEY + ':broken', text); } catch { /* 控えを残せなくても続ける */ } } }
  state = store ? fromLegacy(readLegacy(store), exists) : emptyState();
  if (state.from) save();
}
let warned = false;
export function save() {
  if (!store) return;
  try { store.setItem(KEY, JSON.stringify(state)); warned = false; } catch { if (!warned) { warned = true; window.dispatchEvent(new CustomEvent('otona:full')); } }
}
export function replace(next) { state = next; save(); }

// ほかのタブで学習したら、その記録に合わせる。こちらも学習中なら、いまの続きを残したまま両方を合わせる
window.addEventListener('storage', e => {
  if (e.key !== KEY || !e.newValue) return;
  try {
    const other = repair(JSON.parse(e.newValue)), cur = state.cur;
    if (document.body.classList.contains('playing')) { state = merge(state, other); state.cur = cur; } else state = other;
    window.dispatchEvent(new CustomEvent('otona:changed'));
  } catch { /* 次の保存で直る */ }
});

/** ブラウザーに「この記録を勝手に消さない」よう頼む */
export const keep = () => { try { navigator.storage?.persist?.(); } catch { /* 頼めなくても使える */ } };
