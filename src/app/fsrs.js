// 復習の間隔を決める計算（FSRS-6）。
// 公開されている式と既定の係数をそのまま使う。1日に2回以上解いても、その日の最初の1回だけで計算する。
//   S（安定度）：思い出せる見込みが90%まで下がるのにかかる日数
//   D（難しさ）：1〜10
// 参照：https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm （tests/fsrs.test.mjs で公式実装の値と照合）

/** 答えの評価。1:出てこなかった 2:あやふや 3:思い出せた 4:余裕 */
export const AGAIN = 1, HARD = 2, GOOD = 3, EASY = 4;

const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const DECAY = -W[20], FACTOR = 0.9 ** (1 / DECAY) - 1;
const S_MIN = 0.001, S_MAX = 36500;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** t日たったときに思い出せる見込み（0〜1） */
export const recall = (s, t) => (1 + FACTOR * Math.max(0, t) / s) ** DECAY;

/** 見込みが keep まで下がる日数（1日以上） */
export const interval = (s, keep) => Math.max(1, Math.round(s / FACTOR * (keep ** (1 / DECAY) - 1)));

const initD = g => W[4] - Math.exp((g - 1) * W[5]) + 1;

/**
 * 答えたあとの安定度と難しさ
 * @param {{s:number,d:number}|null} m 前の状態（はじめての問題は null）
 * @param {number} t 前に解いてからの日数
 * @param {1|2|3|4} g 評価
 */
export function next(m, t, g) {
  if (!m) return { s: clamp(W[g - 1], S_MIN, S_MAX), d: clamp(initD(g), 1, 10) };
  const { s, d } = m, r = recall(s, t);
  const damp = -W[6] * (g - 3) * (10 - d) / 9;
  const nd = clamp(W[7] * initD(EASY) + (1 - W[7]) * (d + damp), 1, 10);
  if (g === AGAIN) {
    const f = W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp((1 - r) * W[14]);
    return { s: clamp(Math.min(f, s / Math.exp(W[17] * W[18])), S_MIN, S_MAX), d: nd };
  }
  const grow = Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp((1 - r) * W[10]) - 1) * (g === HARD ? W[15] : 1) * (g === EASY ? W[16] : 1);
  return { s: clamp(s * (1 + grow), S_MIN, S_MAX), d: nd };
}
