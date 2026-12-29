// 教材の数字と計算。単位は、ことわりがなければ万円
/** 1年目の決算（架空のパン屋） */
export const Y1 = {
  pl: { sales: 1800, cogs: 630, staff: 600, rent: 180, other: 90, dep: 100, int: 10, tax: 50 },
  bs: { cash: 350, ar: 120, inv: 30, fixed: 400, ap: 40, loan: 420, capital: 300, re: 140 },
  cf: { profit: 140, dep: 100, ar: -120, inv: -30, ap: 40, invest: -500, own: 300, borrow: 500, repay: -80 },
};
/** 2年目と3年目。売上は伸びるのに、もうけの割合と現金が減っていく話（8章） */
export const Y2 = {
  pl: { sales: 2160, cogs: 799, staff: 760, rent: 180, other: 110, dep: 100, int: 9, tax: 53 },
  bs: { cash: 404, ar: 240, inv: 45, fixed: 300, ap: 60, loan: 340, capital: 300, re: 289 },
  cf: { profit: 149, dep: 100, ar: -120, inv: -15, ap: 20, invest: 0, own: 0, borrow: 0, repay: -80 },
};
export const Y3 = {
  pl: { sales: 2500, cogs: 975, staff: 900, rent: 180, other: 140, dep: 160, int: 12, tax: 35 },
  bs: { cash: 217, ar: 400, inv: 70, fixed: 440, ap: 80, loan: 360, capital: 300, re: 387 },
  cf: { profit: 98, dep: 160, ar: -160, inv: -25, ap: 20, invest: -300, own: 0, borrow: 100, repay: -80 },
};
/** 働く人の数（店主を入れて） */
export const PEOPLE = [2, 2.5, 3];
/** 会社の健康診断の6つの数字。prev：前の年の売上 */
export function health(y, people, prev) {
  const p = plOf(y.pl, y.pl.tax), b = y.bs, month = y.pl.sales / 12;
  return { grow: prev ? y.pl.sales / prev - 1 : null, margin: p.op / y.pl.sales, labor: p.op / people, debt: (b.loan - b.cash) / (p.op + y.pl.dep), work: (b.ar + b.inv - b.ap) / month, equity: (b.capital + b.re) / assets(b) };
}
export const TAX = 0.263;
export function plOf(p, tax = null) {
  const gross = p.sales - p.cogs, sga = p.staff + p.rent + p.other + p.dep, op = gross - sga, ord = op - p.int, t = tax ?? Math.max(0, Math.round(ord * TAX));
  return { gross, sga, op, ord, tax: t, net: ord - t };
}
export const assets = (b) => b.cash + b.ar + b.inv + b.fixed, rights = (b) => b.ap + b.loan + b.capital + b.re;
/** 定額で分けた、毎年の費用。1年目の初めから使うものとする */
export const depreciate = (cost, years, n = 10) => Array.from({ length: n }, (_, i) => (i < years ? cost / years : 0));
/** 月ごとの現金。売上100万円から始まり、仕入れは売上の6割、毎月の固定費は30万円 */
export function cashRun({ wait, pay, grow, start = 200, months = 12 }) {
  const sale = (m) => (m < 1 ? 0 : 100 * (1 + grow / 100) ** (m - 1)), rows = []; let cash = start, profit = 0;
  for (let m = 1; m <= months; m++) {
    profit += sale(m) * 0.4 - 30;
    cash += sale(m - wait) - sale(m - pay) * 0.6 - 30;
    rows.push({ m, sale: sale(m), cash, profit });
  }
  const low = rows.reduce((a, b) => (b.cash < a.cash ? b : a)), short = rows.find((r) => r.cash < 0);
  const last = (n) => Array.from({ length: n }, (_, i) => sale(months - i)).reduce((a, b) => a + b, 0);
  return { rows, profit, low, short, ar: last(wait), ap: last(pay) * 0.6 };
}
/** 損益分岐点。円と個 */
export function breakEven({ price, unit, fixed, qty }) {
  const margin = price - unit;
  return { margin, need: margin > 0 ? Math.ceil(fixed / margin) : Infinity, profit: margin * qty - fixed };
}
/** 取引。b：B/S の動き、p：P/L の動き、c：C/F の動き */
export const DEALS = [
  { id: 'cash', t: 'パンが現金で10万円売れた', s: '材料は4万円分', b: { cash: 10, inv: -4, re: 6 }, p: { sales: 10, cogs: 4 }, c: { op: 10 }, why: '売れたので、もうけが6増える。同じ日にお金も入るので、3枚とも動く。' },
  { id: 'credit', t: 'レストランに20万円分、つけで売った', s: '材料は8万円分。入金は来月', b: { ar: 20, inv: -8, re: 12 }, p: { sales: 20, cogs: 8 }, c: {}, why: '渡した時点で売上になる。お金はまだなので、C/Fは動かない。もうけは12増えたのに、現金は1円も増えていない。' },
  { id: 'collect', t: 'つけの20万円が入金された', s: '先月売った分', b: { cash: 20, ar: -20 }, p: {}, c: { op: 20 }, why: '売上は、売った月にもう数えた。今日は「もらう約束」が現金に変わっただけなので、P/Lは動かない。' },
  { id: 'buy', t: '小麦粉を15万円分、つけで仕入れた', s: '支払いは来月', b: { inv: 15, ap: 15 }, p: {}, c: {}, why: '材料が増え、払う約束も増えた。費用になるのはパンが売れたとき、お金が動くのは払ったとき。今日はB/Sだけ。' },
  { id: 'rent', t: '今月の家賃15万円を払った', s: '', b: { cash: -15, re: -15 }, p: { exp: 15 }, c: { op: -15 }, why: '今月使った分の費用で、お金も出ていった。3枚とも動く。' },
  { id: 'borrow', t: '銀行から100万円借りた', s: '', b: { cash: 100, loan: 100 }, p: {}, c: { fin: 100 }, why: '現金は増えるが、同じだけ返す約束も増える。もうけたわけではないので、P/Lは動かない。' },
  { id: 'repay', t: '借りたお金を10万円返した', s: '利息は別に払う', b: { cash: -10, loan: -10 }, p: {}, c: { fin: -10 }, why: '返した元本は費用ではない。費用になるのは利息だけ。だから「利益は出ているのに、返済でお金が減る」ことが起こる。' },
  { id: 'oven', t: '60万円のオーブンを現金で買った', s: '', b: { cash: -60, fixed: 60 }, p: {}, c: { inv: -60 }, why: '現金がオーブンに変わった。長く使うものなので、買った日には費用にせず、使う年数に分けて費用にする。' },
  { id: 'dep', t: 'オーブンの今月分、5万円を費用にした', s: '減価償却', b: { fixed: -5, re: -5 }, p: { exp: 5 }, c: {}, why: '使って古くなった分だけ、オーブンの値段を下げて費用にする。お金は買った日に払い終えているので、C/Fは動かない。' },
];
export const moved = (d) => ({ bs: Object.keys(d.b).length > 0, pl: Object.keys(d.p).length > 0, cf: Object.keys(d.c).length > 0 });
