// 文節の切れ目に、見えない改行位置（U+200B）を入れる。単語の途中で行が変わらず、読みやすくなる
// iPhone の Safari は word-break: auto-phrase に対応していないので、教材を組み立てるときに入れておく
import { model } from './vendor/budoux-ja.mjs';

export const ZW = '\u200b';
const F = Object.fromEntries(Object.entries(model).map(([k, v]) => [k, new Map(Object.entries(v))]));
const BASE = -Object.values(F).reduce((a, m) => { for (const x of m.values()) a += x; return a; }, 0);
const OPEN = '（「『【［(〔《〈“‘', CLOSE = '）」』】］)〕》〉”’、。，．・：；？！?!…‥ー々〜～%％';

/** @param {string} text */
export function phrase(text) {
  const c = [...text], n = c.length; let out = c[0] || '';
  for (let i = 1; i < n; i++) {
    const g = (k, ...x) => F[k].get(x.join('')) || 0;
    let s = BASE + 2 * (g('UW3', c[i - 1]) + g('UW4', c[i]) + g('BW2', c[i - 1], c[i]));
    if (i > 2) s += 2 * (g('UW1', c[i - 3]) + g('TW1', c[i - 3], c[i - 2], c[i - 1]));
    if (i > 1) s += 2 * (g('UW2', c[i - 2]) + g('BW1', c[i - 2], c[i - 1]) + g('TW2', c[i - 2], c[i - 1], c[i]));
    if (i + 1 < n) s += 2 * (g('UW5', c[i + 1]) + g('BW3', c[i], c[i + 1]) + g('TW3', c[i - 1], c[i], c[i + 1]));
    if (i + 2 < n) s += 2 * (g('UW6', c[i + 2]) + g('TW4', c[i], c[i + 1], c[i + 2]));
    // かっこの内側の端と、句読点の前では切らない
    const cut = (s > 0 || c[i - 1] === '・' || (OPEN.includes(c[i]) && !OPEN.includes(c[i - 1]))) && !OPEN.includes(c[i - 1]) && !CLOSE.includes(c[i]) && c[i] !== ' ' && c[i - 1] !== ' ';
    out += (cut ? ZW : '') + c[i];
  }
  return out;
}
