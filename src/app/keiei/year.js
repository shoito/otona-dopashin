// 総仕上げ「店を1年やってみる」。1年目の決算（Y1）の続きを、12の選択で動かす。単位は万円
// 選択 c（0〜2 の並び）が同じなら、結果はいつも同じ。だから「もし、別のほうを選んでいたら」も計算できる
import { Y1, TAX, assets } from './calc.js';
export const MONTHS = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月'];
const SEASON = [1, 1, 1, .92, .85, 1, 1.02, 1.02, 1.12, .95, .98, 1.08], VAT = 40, BACK = 150;

function fresh() {
  // 4月の初めに、開業のとき借りたお金のうち150万円を返してから始まる
  return { b: { ...Y1.bs, cash: Y1.bs.cash - BACK, loan: Y1.bs.loan - BACK, owe: 0 }, p: { sales: 0, cogs: 0, staff: 0, rent: 0, other: 0, dep: 0, int: 0, tax: 0 }, c: { op: 0, inv: 0, fin: -BACK },
    price: 1, qty: 1, cost: 1, staff: 50, loanPay: 80 / 12, depM: 100 / 12, once: { qty: 1, price: 1 }, wait: [], lent: 0, rows: [], flags: {}, m: 0 };
}
/** お金の動く取引を、3枚の表に同時に書く */
const T = {
  pay: (s, k, x) => { s.b.cash -= x; s.b.re -= x; s.p[k] += x; s.c.op -= x; },
  sell: (s, x, cost) => { s.b.ar += x; s.b.re += x - cost; s.b.ap += cost; s.p.sales += x; s.p.cogs += cost; },
  collect: (s, x) => { s.b.ar -= x; s.b.cash += x; s.c.op += x; },
  settle: (s, x) => { s.b.ap -= x; s.b.cash -= x; s.c.op -= x; },
  buy: (s, x) => { s.b.fixed += x; s.b.cash -= x; s.c.inv -= x; },
  borrow: (s, x) => { s.b.loan += x; s.b.cash += x; s.c.fin += x; },
  repay: (s, x) => { s.b.loan -= x; s.b.cash -= x; s.c.fin -= x; },
};
const later = (s, n, f) => s.wait.push([s.m + n, f]);
/** レストランへの卸（毎月）。n か月後に入金 */
const whole = (s, x, n) => { s.flags.whole = { x, n }; };

export const EVENTS = [
  { t: '小麦粉が、値上がりした', x: () => '材料費が、今月から8%上がります。どうしますか。', u: 'nedan',
    o: [['全部の商品を、5%値上げする', (s) => { s.cost *= 1.08; s.price *= 1.05; s.qty *= .97; }, '来る人は3%ほど減りましたが、1個に残るお金は増えました。'],
      ['値段はそのまま、がまんする', (s) => { s.cost *= 1.08; }, 'お客さんは減りません。その代わり、売るたびに残るお金が少なくなりました。'],
      ['安い材料に変える', (s) => { s.cost *= .99; s.qty *= .94; }, '材料費は元に戻りました。でも「味が変わった」と、来なくなった人がいます。']] },
  { t: 'レストランから、毎月30万円の注文', x: () => '材料費は12万円。「代金は、2か月後にまとめて払います」とのことです。', u: 'kaishu',
    o: [['そのまま引き受ける', (s) => whole(s, 30, 2), 'P/Lの売上は今月から増えます。お金が入り始めるのは、2か月後です。'],
      ['「翌月払いなら」と頼む', (s) => whole(s, 24, 1), '注文は24万円に減りましたが、代金は翌月に入ります。'],
      ['断る', () => {}, '手間もつけも、増えません。いまのお客さんに集中します。']] },
  { t: '人手が足りない', x: () => '朝の行列で、あきらめて帰る人がいます。', u: 'jinken',
    o: [['アルバイトを雇う（毎月13万円）', (s) => { s.staff += 13; s.qty *= 1.12; }, '待つ人が減り、売れる数が増えました。固定費も、毎月13万円増えました。'],
      ['自分が、もっと働く', (s) => { s.qty *= 1.04; s.flags.tired = 1; }, 'お金はかかりません。でも、休みがなくなりました。'],
      ['売れない商品をやめて、手間を減らす', (s) => { s.qty *= .985; s.cost *= .95; }, '品数がしぼられ、捨てるパンも減りました。']] },
  { t: '夏は、パンが売れにくい', x: () => '毎年、7月と8月は客が減ります。', u: 'nebiki',
    o: [['2か月間、10%の値引きをする', (s) => { const f = (z) => { z.once.price *= .9; z.once.qty *= 1.1; }; f(s); later(s, 1, f); }, '数は1割増えました。でも、1個に残るお金は1割以上減っています。'],
      ['冷やして食べるパンを作る（道具に15万円）', (s) => { T.pay(s, 'other', 15); const f = (z) => { z.once.qty *= 1.1; }; f(s); later(s, 1, f); }, '始めに15万円出ました。夏の客が少し戻っています。'],
      ['何もしないで、休みを増やす', (s) => { const f = (z) => { z.once.qty *= .97; }; f(s); later(s, 1, f); s.flags.rest = 1; }, '売上は少し減りました。店主は、久しぶりにゆっくり眠れました。']] },
  { t: 'オーブンが、こわれた', x: () => `今月は消費税${VAT}万円の支払いもあります。`, u: 'lease',
    o: [['15万円で直す', (s) => { T.pay(s, 'other', 15); s.flags.old = 1; }, '今月の費用が15万円増えました。古いので、またこわれるかもしれません。'],
      ['180万円の新品を、手元のお金で買う', (s) => { T.buy(s, 180); s.depM += 3; }, '現金は180万円減りましたが、P/Lの費用になるのは、毎月3万円ずつです。'],
      ['180万円を借りて、新品を買う', (s) => { T.borrow(s, 180); T.buy(s, 180); s.depM += 3; s.loanPay += 3; }, '手元のお金は減りません。返済が、毎月3万円増えました。']] },
  { t: (s) => (s.flags.whole ? 'レストランの入金が、遅れている' : '近くの会社から、まとめ買いの相談'), u: 'kaishu',
    x: (s) => (s.flags.whole ? '約束の日を過ぎても、代金が入りません。' : '「毎月20万円分、現金で買います。1割安くしてほしい」とのことです。材料費は9万円です。'),
    o: (s) => (s.flags.whole ? [
      ['すぐに電話し、新しい日を文書で決める', (z) => { z.flags.hold = 1; later(z, 1, (y) => { y.flags.hold = 0; y.flags.paid = 'レストランの代金が、まとめて入りました。'; }); }, '忘れていただけでした。来月、まとめて入ることになりました。'],
      ['もう少し待つ', (z) => { z.flags.hold = 1; later(z, 4, (y) => { y.flags.hold = 0; const lost = y.flags.stuck / 2; y.flags.stuck -= lost; y.b.ar -= lost; y.b.re -= lost; y.p.other += lost; y.flags.paid = 'レストランから、代金の半分だけが入りました。残りの半分は、もう払えないそうです。'; }); }, '何も連絡がありません。代金は、たまっていきます。'],
      ['入るまで、出荷を止める', (z) => { z.flags.hold = 1; z.flags.whole = { ...z.flags.whole, x: 0 }; later(z, 1, (y) => { y.flags.hold = 0; y.flags.paid = 'レストランの代金が、まとめて入りました。'; }); }, '来月、たまった代金は入ることになりました。でも、注文はそれきりになりました。'],
    ] : [
      ['1割引きで引き受ける', (z) => { z.flags.bulk = { x: 20, cost: 9 }; }, '安くしましたが、代金はその場で入ります。毎月11万円ほど残ります。'],
      ['値引きなしなら、と返事する', (z) => { z.flags.bulk = { x: 13, cost: 5 }; }, '量は減りましたが、買ってもらえることになりました。'],
      ['断る', () => {}, 'いまの作り方を守ります。'],
    ]) },
  { t: '最低賃金が、上がった', x: () => '働く人の時給を上げます。毎月4万円、費用が増えます。', u: 'zangyo',
    o: [['値段を3%上げる', (s) => { s.staff += 4; s.price *= 1.03; s.qty *= .985; }, '理由を店先に書いたので、わかってもらえた人が多かったようです。'],
      ['客の少ない夕方の1時間を閉める', (s) => { s.staff += 1; s.qty *= .985; }, '働く時間が減り、増える費用は1万円ですみました。'],
      ['もうけを減らして、受け止める', (s) => { s.staff += 4; }, '何も変えていないので、毎月の利益が4万円減ります。']] },
  { t: '銀行が「100万円、貸せますよ」', x: () => 'いまは、すぐに要るお金ではありません。来月は、材料をたくさん仕入れます。', u: 'gin',
    o: [['100万円借りて、手元に置く', (s) => { T.borrow(s, 100); s.loanPay += 100 / 60; }, '現金も借金も、100万円ずつ増えました。もうけは変わりません。利息は「安心の値段」です。'],
      ['借りずに、残高の予定表をつくる', () => {}, '3か月先までの残高を書き出しました。いつ、いくら足りなくなるかが見えます。'],
      ['借金を減らすため、60万円を早めに返す', (s) => { T.repay(s, 60); }, '借金と利息は減りました。手元のお金も、60万円減りました。']] },
  { t: 'クリスマスに、120万円の大口注文', x: () => '材料費48万円と、応援の人の12万円は、今月払います。代金は、来月入ります。', u: 'unten',
    o: [['全部引き受ける', (s) => { big(s, 120, 0); }, '売上は大きく増えました。でも、今月の現金は60万円減りました。'],
      ['半分だけ引き受ける', (s) => { big(s, 60, 0); }, '手元のお金と、人手に合う量にしました。'],
      ['「前金で3割」を条件に、引き受ける', (s) => { big(s, 100, .3); }, '注文は100万円になりました。先に30万円入ったので、材料が楽に買えました。']] },
  { t: (s) => (s.flags.tired ? '店主が、寝こんだ' : '店のことが、雑誌にのった'), u: 'sonae',
    x: (s) => (s.flags.tired ? '休みなく働いたので、かぜが長引きました。10日ほど、いつものようには店に立てません。' : 'お客さんが増えそうです。'),
    o: (s) => (s.flags.tired ? [
      ['10日間、店を閉める', (z) => { z.once.qty *= .67; }, '売上は3分の1減りましたが、家賃も給料もいつもどおり出ていきました。'],
      ['応援の人をたのむ（18万円）', (z) => { T.pay(z, 'staff', 18); z.once.qty *= .95; }, '18万円かかりましたが、店は開けられました。'],
      ['無理をして、店に立つ', (z) => { z.once.qty *= .85; later(z, 1, (y) => { y.once.qty *= .8; }); }, '結局、治るまでに時間がかかり、来月も元気が出ませんでした。'],
    ] : [
      ['会員カードをつくる（8万円）', (z) => { T.pay(z, 'other', 8); z.qty *= 1.04; }, '初めて来た人が、また来てくれるようになりました。'],
      ['たくさん作って待つ', (z) => { z.once.qty *= 1.06; T.pay(z, 'other', 10); }, '数はのびましたが、10万円分のパンが売れ残りました。'],
      ['いつもどおり', (z) => { z.once.qty *= 1.03; }, '今月だけ、少し売上がのびました。'],
    ]) },
  { t: '「決算の前に、税金を減らしませんか」', x: () => '30万円の機械をすすめられました。買えば、今年の費用にできます。', u: 'hojinzei',
    o: [['税金が減るなら、と買う', (s) => { T.pay(s, 'other', 30); }, '税金は8万円ほど減りますが、現金は30万円出ていきました。使わない機械なら、差し引き22万円の損です。'],
      ['買わない', () => {}, '税金を払っても、買うより多く手元に残ります。'],
      ['前から欲しかった小さな道具だけ買う（6万円）', (s) => { T.pay(s, 'other', 6); s.cost *= .985; }, 'どうせ要る物を、決算の前に買いました。作る手間とむだが、少し減りました。']] },
  { t: '1年の終わりに、来年の準備', x: () => '残ったお金を見て、来年へ向けてひとつ決めます。', u: 'yosan',
    o: [['借金を50万円、早めに返す', (s) => { T.repay(s, 50); }, '借金と現金が、50万円ずつ減りました。もうけは変わりません。'],
      ['働く人に、25万円の賞与を出す', (s) => { T.pay(s, 'staff', 25); }, '費用が25万円増えました。来年も、いっしょに働いてくれそうです。'],
      ['手元に残しておく', () => {}, '来年の税金と、もしもの月にそなえます。']] },
];
function big(s, x, first) {
  T.sell(s, x, x * .4); T.settle(s, x * .4); T.pay(s, 'staff', x * .1);
  if (first) T.collect(s, x * first);
  later(s, 1, (z) => T.collect(z, x * (1 - first)));
}
const opts = (s, m) => { const e = EVENTS[m]; return typeof e.o === 'function' ? e.o(s) : e.o; };
const say = (f, s) => (typeof f === 'function' ? f(s) : f);
/** m か月目の出来事。選ぶ前の画面に出すもの */
export const eventOf = (s, m) => ({ t: say(EVENTS[m].t, s), x: EVENTS[m].x(s), u: EVENTS[m].u, o: opts(s, m).map((o) => o[0]) });

function month(s, m, pick) {
  const cash0 = s.b.cash, re0 = s.b.re; s.m = m; s.once = { qty: 1, price: 1 };
  const due = s.wait.filter((x) => x[0] === m); s.wait = s.wait.filter((x) => x[0] > m); for (const x of due) x[1](s);
  const [, act, told] = opts(s, m)[pick]; act(s);
  // 店の売上。8割は、カードなどで翌月に入る
  const q = 150 * SEASON[m] * s.qty * s.once.qty, sale = q * s.price * s.once.price, cost = q * .35 * s.cost;
  T.collect(s, s.shopAr ?? Y1.bs.ar); T.settle(s, s.shopAp ?? Y1.bs.ap);
  T.sell(s, sale, cost); s.shopAr = sale * .8; s.shopAp = cost * 40 / 52.5; T.collect(s, sale - s.shopAr); T.settle(s, cost - s.shopAp);
  // 卸
  const w = s.flags.whole; s.bills ??= []; s.flags.stuck ??= 0;
  if (w && w.x) { T.sell(s, w.x, w.x * .4); T.settle(s, w.x * .4); s.bills.push([m + w.n, w.x]); }
  s.flags.stuck += s.bills.filter((x) => x[0] === m).reduce((a, x) => a + x[1], 0); s.bills = s.bills.filter((x) => x[0] !== m);
  if (!s.flags.hold && s.flags.stuck) { T.collect(s, s.flags.stuck); s.flags.stuck = 0; }
  const k = s.flags.bulk; if (k) { T.sell(s, k.x, k.cost); T.settle(s, k.cost); T.collect(s, k.x); }
  // 毎月の費用
  T.pay(s, 'staff', s.staff); T.pay(s, 'rent', 15); T.pay(s, 'other', 7.5);
  s.b.fixed -= s.depM; s.b.re -= s.depM; s.p.dep += s.depM;
  T.pay(s, 'int', s.b.loan * .022 / 12); T.repay(s, Math.min(s.b.loan, s.loanPay));
  const news = [];
  if (m === 4) { T.pay(s, 'other', VAT); news.push(`消費税${VAT}万円を払いました。`); }
  if (m === 9 && s.flags.old) { T.pay(s, 'other', 25); news.push('直したオーブンが、またこわれました。修理に25万円かかりました。'); }
  if (s.flags.paid) { news.push(s.flags.paid); s.flags.paid = 0; }
  if (s.b.cash < 0) { const x = Math.ceil((30 - s.b.cash) / 10) * 10; T.borrow(s, x); T.pay(s, 'int', x * .05); s.loanPay += x / 12; s.lent += x; news.push(`<b class="k-hit">支払いの日に、現金が足りません。</b>急いで${x}万円を借りました。手数料が、${Math.round(x * .05 * 10) / 10}万円かかりました。`); }
  if (m === 11) { const ord = s.b.re - Y1.bs.re, tax = Math.max(0, ord * TAX); s.p.tax = tax; s.b.re -= tax; s.b.owe = tax; }
  s.rows.push({ m: MONTHS[m], cash: s.b.cash, profit: s.b.re - re0 + (m === 11 ? s.p.tax : 0), move: s.b.cash - cash0, told, news });
}
/** 選択 c のところまで進めた店 */
export function play(c) { const s = fresh(); c.forEach((x, m) => month(s, m, x)); return s; }
export const left = (b) => b.cash + b.ar + b.inv + b.fixed;
export const right = (b) => b.ap + b.loan + b.owe + b.capital + b.re;
export const sum = (s) => ({ net: s.b.re - Y1.bs.re, cash: s.b.cash, low: Math.min(...s.rows.map((r) => r.cash)), equity: (s.b.capital + s.b.re) / assets(s.b), lent: s.lent });
/** その月だけ別のほうを選んでいたら。利益と、年末の現金のちがい */
export function ifs(c) {
  const base = sum(play(c));
  return c.map((x, m) => { const at = play(c.slice(0, m)), e = eventOf(at, m); return { m, t: e.t, u: e.u, mine: e.o[x], alt: e.o.map((o, i) => (i === x ? null : (() => { const z = sum(play(c.map((y, j) => (j === m ? i : y)))); return { o, net: z.net - base.net, cash: z.cash - base.cash }; })())).filter(Boolean) }; });
}
