// 以前の「おとなのドパシン」（テーマごとに分かれていた記録）を読みこむ。元の記録は消さない
import { emptyState, dayOf } from './state.js';

// 以前は「箱」0〜8で、次に出すまでの日数が決まっていた。その日数を、そのまま安定度とみなす
const BOX = [0.5, 1, 2, 4, 7, 14, 30, 60, 120];
const PREFIX = 'otona-', PREFS = 'otona-prefs';
// とちゅうで、ほかのテーマにまとめたテーマ（問題のIDは変わっていない）
const MOVED = { crypto: 'security', facilitation: 'dialogue', negotiation: 'dialogue' };
export const themeOf = key => (/^otona-([a-z]+)-v1$/.exec(key) || [])[1];
/** 以前の問題ID（単元#番号、図の問題は zu#xx:qf1）→ いまの問題ID */
export const cardOf = (theme, key) => { const k = key.split('#')[1]; return k ? `${theme}/${k.split(':').pop()}` : ''; };

/**
 * @param {Record<string, any>} data 保存されていた値（キー → 中身）
 * @param {(id: string) => boolean} exists いまもある問題か
 */
export function fromLegacy(data, exists, day = dayOf()) {
  const s = emptyState(day), log = {}, recent = {};
  const p = data[PREFS];
  for (const [key, d] of Object.entries(data)) {
    const was = themeOf(key), t = MOVED[was] || was; if (!t || !d || !d.cards) continue;
    let n = 0, last = 0;
    for (const [k, c] of Object.entries(d.cards)) {
      const id = cardOf(t, k); if (!id || !exists(id) || !c || !(c.r > 0)) continue;
      const b = Math.min(8, Math.max(0, c.b | 0)), S = BOX[b], seen = c.last || Math.max(0, (c.due || day) - Math.round(S)), lapse = c.l || 0;
      n++; last = Math.max(last, seen); if (s.cards[id] && s.cards[id][2] >= Math.min(seen, day)) continue;
      s.cards[id] = [S, Math.min(9, 2.5 + lapse * 2), Math.min(seen, day), c.due || day, Math.max(1, Math.min(c.r, b + lapse) || 1), lapse];
    }
    for (const [x, l] of Object.entries(d.log || {})) { const o = log[x] || (log[x] = [0, 0, 0, 0, 0, 0]); o[0] += l.n || 0; o[1] += l.c || 0; }
    for (const [x, r] of Object.entries(d.rv || {})) { const o = log[x] || (log[x] = [0, 0, 0, 0, 0, 0]); o[2] += r.n || 0; o[3] += r.c || 0; }
    if (n) recent[t] = Math.max(recent[t] || 0, last);
    if (d.first) s.at = Math.min(s.at, d.first);
    if (t !== was) continue;
    for (const u of Object.keys(d.lseen || {})) if (u !== 'zu') s.lessons[`${t}/${u}`] = d.first || day;
    for (const [w, stars] of Object.entries(d.boss || {})) if (stars > 0) s.tests[`${t}/${w}`] = [Math.min(10, 7 + stars), last || day];
    for (const [w, text] of Object.entries(d.myuse || {})) if (typeof text === 'string' && text.trim()) s.use[`${t}/${w}`] = [text.trim(), last || day];
    if (!p) { if (d.snd) s.set.sound = 1; if (d.when) s.set.when = d.when; }
  }
  for (const x of Object.keys(log)) if (!log[x][0]) delete log[x];
  if (Object.keys(log).length) s.log.v1 = log;
  if (p) { s.set.sound = p.snd ? 1 : 0; if (p.auto) s.set.auto = 1; if (p.when) s.set.when = p.when; }
  // 最近学んでいた3テーマは続きを出し、ほかは覚えた分の復習だけにする（テーマの画面で変えられる）
  const themes = Object.entries(recent).sort((a, b) => b[1] - a[1]); themes.forEach(([t], i) => { s.themes[t] = [i < 3 ? 2 : 1, 0]; });
  const cards = Object.keys(s.cards).length;
  if (cards) s.from = { day, themes: themes.length, cards };
  return s;
}

/** この端末に残っている以前の記録を集める */
export function readLegacy(storage) {
  const data = {};
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (!k || !k.startsWith(PREFIX)) continue; try { data[k] = JSON.parse(storage.getItem(k)); } catch { /* 読めないものはとばす */ } }
  return data;
}
