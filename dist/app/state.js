// 学習の記録。ここにあるのは、画面にも保存場所にもさわらない関数だけ（tests/state.test.mjs で確かめる）
import { next, recall, interval, AGAIN } from './fsrs.js';

/**
 * 問題1つの記録：[安定度, 難しさ, 最後に解いた日, 次に出す日, 解いた日数, 忘れた回数]
 * @typedef {[number, number, number, number, number, number]} Card
 * 1日の記録：[解いた数, 正解, 復習した数, 復習で思い出せた数, かかった秒, はじめての問題]
 * @typedef {[number, number, number, number, number, number]} Day
 * テーマの学び方：2:学ぶ（新しい単元も出す） 1:復習だけ 0:休む（何も出さない）。[学び方, 変えた時刻（秒）]
 * @typedef {{ v: 3, dev: string, at: number, cards: Record<string, Card>, log: Record<string, Record<string, Day>>,
 *   themes: Record<string, [0 | 1 | 2, number]>, lessons: Record<string, number>, tests: Record<string, [number, number]>,
 *   saved: Record<string, number>, begun: Record<string, number>, use: Record<string, [string, number]>, year: { c: number[], n: number, last?: number[], at: number } | null, mine: Record<string, number>, done: number, backup: number, set: Settings, cur: any, from?: any }} State
 *   lessons:「テーマ/単元」→ 要点を読んだ日、tests と use:「テーマ/章」→ [最高点, 日] と [自分のメモ, 書いた日]、
 *   year:「店を1年やってみる」の記録（c: 月ごとに選んだ番号、n: 終えた回数、last: 前の回の利益と、いちばん少ない現金、at: 変えた時刻）、mine:「自分の数字を読む」に入れた数字（書き出しには入れない）、
 *   begun: テーマ → 新しい問題を最後に解いた日、done: 今日の分を最後までやった日、backup: 最後に書き出した日、cur: 途中のセッション、from: 以前の版から引き継いだときの控え
 * @typedef {{ min: number, keep: number, auto: number, recall: number, sound: number, size: number, look: string, when: string }} Settings
 */

/** 1日は午前4時に切りかわる（夜ふかしして解いた分は、その日の分になる） */
export const dayOf = (ms = Date.now()) => { const d = new Date(ms - 4 * 36e5); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
export const dateOf = day => { const d = new Date(day * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: (d.getUTCDay() + 6) % 7 }; };

export const SETTINGS = { min: 5, keep: 0.9, auto: 0, recall: 1, sound: 0, size: 0, look: '', when: '' };
const newId = () => Math.random().toString(36).slice(2, 7).padEnd(5, '0');

/** @returns {State} */
export const emptyState = (day = dayOf()) => ({ v: 3, dev: newId(), at: day, cards: {}, log: {}, themes: {}, lessons: {}, tests: {}, saved: {}, begun: {}, use: {}, year: null, mine: {}, done: 0, backup: 0, set: { ...SETTINGS }, cur: null });

/** 足りない項目を補う（古い保存データや、こわれた保存データでも動くように） */
export function repair(s) {
  const e = emptyState(); if (!s || typeof s !== 'object' || s.v !== 3) return e;
  for (const k of Object.keys(e)) if (s[k] === undefined || (typeof e[k] === 'object' && e[k] && (typeof s[k] !== 'object' || !s[k]))) s[k] = e[k];
  s.set = { ...SETTINGS, ...s.set };
  for (const [id, c] of Object.entries(s.cards)) if (!Array.isArray(c) || !(c[0] > 0) || !(c[1] >= 1) || !Number.isFinite(c[3])) delete s.cards[id];
  if (s.year && !(Array.isArray(s.year.c) && s.year.c.length <= 12 && s.year.c.every(x => x === 0 || x === 1 || x === 2))) s.year = null;
  if (s.year && !(Array.isArray(s.year.last) && s.year.last.every(Number.isFinite))) delete s.year.last;
  for (const [k, x] of Object.entries(s.mine)) if (!Number.isFinite(x)) delete s.mine[k];
  return s;
}

// ---------- 問題ごとの記録 ----------
// 同じ日にまとめて同じ問題が集まらないよう、問題ごとに決まった少しのずれをつける（3日以上先のものだけ、±5%）
const spread = (id, iv) => { if (iv < 3) return iv; let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return Math.max(2, Math.round(iv * (1 + ((h % 101) / 100 - .5) * .1))); };

/** 評価したあとの記録（元の記録は変えない） @returns {Card} */
export function grade(id, card, g, day, keep) {
  const n = next(card && { s: card[0], d: card[1] }, card ? day - card[2] : 0, g);
  const iv = g === AGAIN ? 1 : spread(id, interval(n.s, keep));
  return [+n.s.toFixed(3), +n.d.toFixed(3), day, day + iv, (card ? card[4] : 0) + 1, (card ? card[5] : 0) + (g === AGAIN && card ? 1 : 0)];
}
/** いま思い出せる見込み */
export const strength = (card, day) => recall(card[0], day - card[2]);
/** 青の濃さ。0:まだ 1:覚えはじめ 2:なじんできた 3:覚えた 4:しっかり覚えた。復習の時期が来たものは1つ薄くなる */
export function ink(card, day) {
  if (!card) return 0;
  const lv = card[0] < 5 ? 1 : card[0] < 21 ? 2 : card[0] < 90 ? 3 : 4;
  return card[3] <= day ? Math.max(1, lv - 1) : lv;
}
export const known = card => !!card && card[0] >= 21;

// ---------- 日ごとの記録 ----------
// 端末ごとに分けて持つ。2台の記録を合わせるとき、端末ごとに多いほうを残せば、二重に数えない
export function addLog(state, day, d) {
  const mine = state.log[state.dev] || (state.log[state.dev] = {}), row = mine[day] || (mine[day] = [0, 0, 0, 0, 0, 0]);
  d.forEach((x, i) => { row[i] += x; });
}
/** 全端末を足した日ごとの記録 @returns {Record<string, Day>} */
export function days(state) {
  const out = {};
  for (const log of Object.values(state.log)) for (const [d, r] of Object.entries(log)) { const o = out[d] || (out[d] = [0, 0, 0, 0, 0, 0]); r.forEach((x, i) => { o[i] += x || 0; }); }
  return out;
}
/** 連続日数。休みは、7日のうち1日までなら途切れない（数えるのは解いた日だけ） */
export function streak(all, today) {
  const on = d => !!(all[d] && all[d][0]);
  let n = 0, rest = -99, d = on(today) ? today : today - 1;
  if (!on(d)) { if (on(d - 1)) rest = d--; else return 0; }
  for (; ; d--) {
    if (on(d)) { n++; continue; }
    if (on(d - 1) && (rest === -99 || rest - d >= 7)) { rest = d; continue; }
    return n;
  }
}
/** 1問にかかる時間の目安（秒）。要点を読む時間と、まちがえた問題をもう一度解く時間も含む。5分で10問 */
export const PACE = 30;
/** その人が1問にかけている時間（秒）。最近2週間の平均から。時間の記録がない分（以前の版から引き継いだ記録）は数えない */
export function pace(state, today) {
  let n = 0, s = 0;
  for (const log of Object.values(state.log)) for (let d = today - 13; d <= today; d++) if (log[d]?.[4]) { n += log[d][0]; s += log[d][4]; }
  return n >= 20 ? Math.min(60, Math.max(10, s / n)) : PACE;
}

// ---------- 2台の記録を合わせる ----------
const newer = (a, b) => (b[2] > a[2] || (b[2] === a[2] && b[4] > a[4]) ? b : a);
/** b の記録を a に合わせる。同じものを何度合わせても結果は変わらない @returns {State} */
export function merge(a, b) {
  const o = structuredClone(a);
  for (const [id, c] of Object.entries(b.cards)) o.cards[id] = o.cards[id] ? newer(o.cards[id], c) : c;
  for (const [dev, log] of Object.entries(b.log)) { const t = o.log[dev] || (o.log[dev] = {}); for (const [d, r] of Object.entries(log)) if (!t[d] || r[0] > t[d][0]) t[d] = r; }
  for (const [t, v] of Object.entries(b.themes)) if (!o.themes[t] || v[1] > o.themes[t][1]) o.themes[t] = v;
  for (const k of ['lessons', 'saved']) for (const [id, d] of Object.entries(b[k])) if (!o[k][id] || d < o[k][id]) o[k][id] = d;
  for (const [t, d] of Object.entries(b.begun)) o.begun[t] = Math.max(o.begun[t] || 0, d);
  for (const [id, v] of Object.entries(b.tests)) if (!o.tests[id] || v[0] > o.tests[id][0]) o.tests[id] = v;
  for (const [id, v] of Object.entries(b.use)) if (!o.use[id] || v[1] > o.use[id][1]) o.use[id] = v;
  if (b.year && (!o.year || (b.year.at || 0) > (o.year.at || 0))) o.year = b.year;
  o.mine = { ...b.mine, ...o.mine };
  o.at = Math.min(a.at, b.at); o.done = Math.max(a.done, b.done); o.backup = Math.max(a.backup, b.backup);
  return o;
}
export const LEARN = 2, REVIEW = 1, REST = 0;
export const setTheme = (state, id, mode) => { state.themes[id] = [mode, Math.floor(Date.now() / 1000)]; };
