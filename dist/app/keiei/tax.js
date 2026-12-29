// 税金と社会保険の、おおよその計算。単位は万円。2026年分（会社は2026年4月以後に始まる年度）の決まりで、東京23区の小さな店を想定
const up = (table, x) => table.find(([to]) => x <= to);
/** 所得税の速算表：[ここまで, 税率, 引く額] */
export const BRACKETS = [[195, .05, 0], [330, .1, 9.75], [695, .2, 42.75], [900, .23, 63.6], [1800, .33, 153.6], [4000, .4, 279.6], [Infinity, .45, 479.6]];
/** 基礎控除（2026年分）：[合計所得がここまで, 額] */
const BASIC = [[489, 104], [655, 67], [2350, 62], [2400, 48], [2450, 32], [2500, 16], [Infinity, 0]];
export const basicOf = (income) => up(BASIC, income)[1];
/** 個人の所得にかかる税金。income：合計所得、other：社会保険料など、ほかに引けるもの */
export function personTax(income, other = 0) {
  const base = Math.max(0, income - other - basicOf(income)), [, rate, minus] = up(BRACKETS, base), it = Math.max(0, base * rate - minus) * 1.021;
  const rt = Math.max(0, income - other - 43) * .1, juu = income > 45 ? rt + .5 : 0;
  return { base, rate: base ? rate : 0, income: it, resident: juu, sum: it + juu };
}
/** 個人事業税。青色申告特別控除は引けない */
export const kojinJigyo = (profit) => Math.max(0, profit - 290) * .05;
/** 給与所得控除（2026年分） */
export const salaryCut = (s) => Math.min(s, s <= 220 ? 74 : s <= 360 ? s * .3 + 8 : s <= 660 ? s * .2 + 44 : s <= 850 ? s * .1 + 110 : 195);
/** 会社の所得にかかる税金と、赤字でもかかる均等割 */
export function companyTax(x) {
  const p = Math.max(0, x), ho = Math.min(p, 800) * .15 + Math.max(0, p - 800) * .232, boei = Math.max(0, ho - 500) * .04;
  const jigyo = Math.min(p, 400) * .035 + Math.max(0, Math.min(p, 800) - 400) * .053 + Math.max(0, p - 800) * .07;
  const national = ho + ho * .103 + boei, local = ho * .07 + jigyo * 1.37;
  return { national, local, flat: 7, sum: national + local + 7 };
}
/** 会社で働く人の社会保険料（1年分、40歳になる前）。東京の協会けんぽ 2026年度の率。上限は月139万円と65万円 */
export function insurance(salary) {
  const h = Math.min(salary, 139 * 12) * (.0985 + .0023) / 2, k = Math.min(salary, 65 * 12) * .183 / 2;
  return { me: h + k, firm: h + k + Math.min(salary, 65 * 12) * .0036 };
}
