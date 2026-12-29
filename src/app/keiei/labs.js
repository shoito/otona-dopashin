// 手を動かす図。draw(s) が HTML を返し、s（いまの状態）は画面の間だけ持つ
import { Y1, DEALS, moved, plOf, depreciate, cashRun, breakEven, assets } from './calc.js';
import { KITS } from './kits.js';
import { man, plus, yen } from './fmt.js';
const LEFT = [['cash', '現金'], ['ar', '売掛金'], ['inv', '在庫'], ['fixed', '設備']], RIGHT = [['ap', '買掛金', 'li'], ['owe', '払う税金', 'li'], ['loan', '借入金', 'li'], ['capital', '資本金', 'eq'], ['re', 'ためた利益', 'eq']];
const seg = (items, on) => `<div class="k-seg">${items.map(([v, t]) => `<button data-set="${v}" aria-pressed="${String(v) === String(on)}">${t}</button>`).join('')}</div>`;

function bs(b, d = {}) {
  const box = ([k, n, c = 'as']) => (b[k] > 0 || d[k] ? `<div class="k-bx ${c} ${d[k] ? 'mv' : ''}" style="flex-grow:${Math.max(0, b[k])}"><span>${n}</span>${d[k] ? `<em>${plus(d[k])}</em>` : ''}<b>${man(b[k])}</b></div>` : '');
  return `<div class="k-bs"><p>左：いまの姿（資産）</p><p>右：お金の出どころ</p><div class="col">${LEFT.map(box).join('')}</div><div class="col">${RIGHT.map(box).join('')}</div><p class="k-sum">合計 ${man(assets(b))}</p><p class="k-sum">合計 ${man(assets(b))}</p></div>`;
}
const key = '<p class="note">だいだいの箱は返すお金（負債）、青緑の箱は返さなくてよいお金（純資産）。小さい額は、読めるように少し大きく描いています。</p>';
/** 段ごとの棒。rows：[名前, 額, 種類]。種類が = なら、そこまでの合計 */
function fall(rows, lo, hi, cls = () => '') {
  const x = (v) => (v - lo) / (hi - lo) * 100; let at = 0;
  return `<div class="k-fall">${rows.map(([n, v, k], i) => {
    const a = k === '=' ? 0 : at, z = k === '=' ? v : at + v; at = z;
    return `<div class="${cls(i)}"><div class="k-l"><span>${k === '=' ? `<b>${n}</b>` : n}</span><b>${k === '=' ? man(v) : plus(v)}</b></div><div class="k-tr"><i style="left:${x(Math.min(a, z))}%;width:${Math.abs(z - a) / (hi - lo) * 100}%;background:var(--money-${k === '=' ? (v < 0 ? 'out' : 'main') : v < 0 ? 'out' : 'in'})"></i>${lo < 0 ? `<u style="left:${x(0)}%"></u>` : ''}</div></div>`;
  }).join('')}</div>`;
}
const slide = (k, label, v, text, min, max, step) => `<label class="k-sl" for="r-${k}"><span>${label}<b id="v-${k}">${text}</b></span></label><input type="range" id="r-${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}">`;

const OPEN = [
  ['自分のお金を出す', { cash: 300, capital: 300 }, '店主が300万円を出しました。右に「どこから来たか」、左に「いまは現金」と書きます。'],
  ['銀行から借りる', { cash: 800, capital: 300, loan: 500 }, '500万円を借りました。現金は増えましたが、返すお金（負債）も同じだけ増えています。'],
  ['オーブンと内装を買う', { cash: 300, fixed: 500, capital: 300, loan: 500 }, '現金500万円が、設備に姿を変えました。右は動きません。'],
  ['1年後の決算', Y1.bs, '1年店を続けた姿です。もうけの140万円が右の青緑に足され、借入金は返した80万円だけ減りました。左には、まだもらっていない代金（売掛金）や在庫もあります。'],
];
const full = (b) => ({ cash: 0, ar: 0, inv: 0, fixed: 0, ap: 0, loan: 0, capital: 0, re: 0, ...b });
const EV = [
  ['base', '1年目のまま', {}, 'これが1年目の決算です。'],
  ['price', '5%値上げ', { sales: 90 }, '売れる数が同じなら、材料費は増えません。90万円は、粗利から下へそのまま残ります（そのあと、税金が少し増えます）。'],
  ['more', '売れる数が5%増', { sales: 90, cogs: 31.5 }, '売上は値上げと同じだけ増えますが、材料費も増えるので、残るのは約59万円です。'],
  ['flour', '材料が10%高い', { cogs: 63 }, 'いちばん上の粗利から減り、その下は全部減ります。'],
  ['staff', '人を増やす', { staff: 120 }, '粗利は変わりません。営業利益から下が減ります。人を増やす前に、増えた粗利で120万円を払えるかを考えます。'],
  ['rate', '利息が2倍', { int: 10 }, '本業の力は変わらないので、営業利益はそのまま。経常利益から下が減ります。'],
];
const S0 = { sales: 0, cogs: 0, exp: 0 }, C0 = { op: 0, inv: 0, fin: 0 }, add = (a, d, m = 1) => { const o = { ...a }; for (const k in d) o[k] = (o[k] || 0) + d[k] * m; return o; };

const LABS = {
  bs: { init: () => ({ v: 0 }), draw: (s) => `${seg(OPEN.map((o, i) => [i, o[0]]), s.v)}<p aria-live="polite">${OPEN[s.v][2]}</p>${bs(full(OPEN[s.v][1]))}${key}`, set: (s, v) => { s.v = +v; }, ready: (s) => s.v > 0 },
  pl: { init: () => ({ v: 'base' }),
    draw: (s) => {
      const e = EV.find((x) => x[0] === s.v), p = add(Y1.pl, e[2]), b = plOf(Y1.pl, 50), n = s.v === 'base' ? b : plOf(p);
      const L = [['売上', p.sales, '=', Y1.pl.sales], ['材料費（売上原価）', -p.cogs, '', -Y1.pl.cogs], ['粗利（売上総利益）', n.gross, '=', b.gross], ['給料・家賃など（販管費）', -n.sga, '', -b.sga], ['営業利益', n.op, '=', b.op], ['利息（営業外費用）', -p.int, '', -Y1.pl.int], ['経常利益', n.ord, '=', b.ord], ['税金', -n.tax, '', -b.tax], ['当期純利益', n.net, '=', b.net]];
      const d = L.map((r) => Math.round(r[1] - r[3]));
      return `${seg(EV.map((x) => [x[0], x[1]]), s.v)}<p aria-live="polite">${e[3]}</p>${fall(L.map((r, i) => [r[0] + (d[i] ? ` <span class="${d[i] < 0 ? 'k-hit' : 'k-up'}">${(r[1] < 0 ? -d[i] : d[i]) < 0 ? '▼' : '▲'}${man(Math.abs(d[i]))}</span>` : ''), r[1], r[2]]), 0, 1900)}<p class="note">▲▼は、1年目とくらべた動き。だいだいは利益が減る動き、青緑は増える動きです。税金は、もうけの約26%として計算しました。実際の税率は、会社の大きさや場所で変わります。</p>`;
    }, set: (s, v) => { s.v = v; }, ready: (s) => s.v !== 'base' },
  cf: { end: () => ( `<h3>この店の1年目</h3>${fall([['営業（店の仕事）', 130, ''], ['投資（オーブンと内装）', -500, ''], ['財務（自分のお金・借入・返済）', 720, ''], ['1年で増えた現金', 350, '=']], -400, 400)}`) },
  link: { init: () => ({ i: 0, pick: [], open: false, seen: [], b: { ...Y1.bs }, p: { ...S0 }, c: { ...C0 } }),
    draw: (s) => {
      const d = DEALS[s.i], m = moved(d), names = [['bs', 'B/S', '持っているもの'], ['pl', 'P/L', 'もうけ'], ['cf', 'C/F', '現金の動き']];
      const right = names.every(([k]) => m[k] === s.pick.includes(k));
      const ln = (n, v, dv, cost) => `<div class="k-ln"><span>${n}</span><span>${dv ? `<b class="${dv < 0 || cost ? 'k-hit' : 'k-up'}">${plus(dv)}</b>　` : ''}${man(v)}</span></div>`;
      const P = s.p, C = s.c, dp = s.open ? d.p : {}, dc = s.open ? d.c : {};
      return `<p class="note">取引 ${s.i + 1} / ${DEALS.length}</p><p class="k-big">${d.t}</p>${d.s ? `<p class="note">${d.s}</p>` : ''}
      <p class="k-do">${s.open ? '' : '動く表を、全部押してください。'}</p><div class="k-trio">${names.map(([k, a, b]) => `<button data-set="p:${k}" ${s.open ? 'disabled' : ''} aria-pressed="${!s.open && s.pick.includes(k)}" class="${s.open ? (m[k] ? 'ok' : s.pick.includes(k) ? 'ng' : '') : ''}">${a}<small>${s.open ? (m[k] ? '動く' : '動かない') : b}</small></button>`).join('')}</div>
      ${s.open ? `<div role="status"><b class="${right ? 'k-yes' : 'k-no'}">${right ? '✓ 予想どおり' : '✕ 予想とちがいました'}</b><p>${d.why}</p></div><button class="btn soft wide" data-set="next">${s.i + 1 < DEALS.length ? 'つぎの取引' : 'はじめからもう一度'}</button>` : `<button class="btn primary wide" data-set="open" ${s.pick.length ? '' : 'disabled'}>答えを見る</button>`}
      <div class="k-cards3"><div class="${s.open && !m.bs ? 'off' : ''}"><h3>B/S　持っているものと、出どころ</h3>${bs(s.b, s.open ? d.b : {})}</div>
      <div class="${s.open && !m.pl ? 'off' : ''}"><h3>P/L　2年目のもうけ</h3>${ln('売上', P.sales, dp.sales)}${ln('材料費', P.cogs, dp.cogs, 1)}${ln('そのほかの費用', P.exp, dp.exp, 1)}${ln('<b>ここまでの利益</b>', P.sales - P.cogs - P.exp)}</div>
      <div class="${s.open && !m.cf ? 'off' : ''}"><h3>C/F　2年目の現金の動き</h3>${ln('営業', C.op, dc.op)}${ln('投資', C.inv, dc.inv)}${ln('財務', C.fin, dc.fin)}${ln('<b>現金の増減</b>', C.op + C.inv + C.fin)}</div></div><p class="note">「ためた利益」には、1年目の140万円と、2年目のここまでの利益が入っています。税金は入れていません。</p>`;
    },
    set: (s, v) => {
      const d = DEALS[s.i];
      if (v.startsWith('p:')) { const k = v.slice(2); s.pick = s.pick.includes(k) ? s.pick.filter((x) => x !== k) : [...s.pick, k]; }
      else if (v === 'open') { s.open = true; s.b = add(s.b, d.b); s.p = add(s.p, d.p); s.c = add(s.c, d.c); if (!s.seen.includes(s.i)) s.seen.push(s.i); return 'next'; }
      else if (s.i + 1 < DEALS.length) { s.i++; s.pick = []; s.open = false; return 'p:bs'; }
      else { const seen = s.seen; Object.assign(s, LABS.link.init(), { seen }); return 'p:bs'; }
    }, ready: (s) => s.seen.length >= 3 },
  dep: { init: () => ({ y: 5 }), sliders: (s) => slide('y', '使う年数', s.y, `${s.y}年`, 2, 10, 1), text: { y: (v) => `${v}年` },
    draw: (s) => {
      const c = depreciate(500, s.y), bar = (v, col) => `<i style="height:${v / 5}%;background:var(--money-${col})"></i>`, yl = `<div class="k-yl">${c.map((_, i) => `<span>${i + 1}</span>`).join('')}</div>`, f = (500 / s.y).toLocaleString('ja-JP', { maximumFractionDigits: 1 });
      return `<h3>費用になる額（P/L）</h3><p>毎年${f}万円を、${s.y}年つづける</p><div class="k-yrs" role="img" aria-label="1年目から${s.y}年目まで、毎年${f}万円">${c.map((v) => bar(v, 'main')).join('')}</div>${yl}<h3>出ていく現金（C/F）</h3><p>1年目に500万円だけ</p><div class="k-yrs" role="img" aria-label="1年目に500万円、そのあとは0円">${c.map((_, i) => bar(i ? 0 : 500, 'out')).join('')}</div>${yl}<p class="note">横の数字は年目。同じ額ずつ分ける「定額法」で、1年目の初めに買ったときの計算です。</p>`;
    } },
  kuro: { init: () => ({ wait: 3, pay: 1, grow: 5 }), text: { wait: (v) => (+v ? `${v}か月後` : 'その月'), pay: (v) => (+v ? `${v}か月後` : 'その月'), grow: (v) => `${v}%` },
    sliders: (s) => slide('wait', '売った代金をもらうのは', s.wait, LABS.kuro.text.wait(s.wait), 0, 4, 1) + slide('pay', '仕入れの代金を払うのは', s.pay, LABS.kuro.text.pay(s.pay), 0, 3, 1) + slide('grow', '売上の伸び（毎月）', s.grow, LABS.kuro.text.grow(s.grow), 0, 20, 1),
    draw: (s) => {
      const r = cashRun(s), W = 340, H = 210, l = 46, b = 26, t = 14, all = r.rows.flatMap((x) => [x.cash, x.profit]), top = Math.max(300, ...all), lo = Math.min(-100, ...all), hi = top + (top - lo) * .06, x = (m) => l + m / 12 * (W - l - 8), y = (v) => t + (hi - v) / (hi - lo) * (H - t - b);
      const line = (k, z) => `M${x(0)} ${y(z)}` + r.rows.map((o) => `L${x(o.m).toFixed(1)} ${y(o[k]).toFixed(1)}`).join('');
      return `<p class="k-big">${r.short ? `1年の利益は${plus(r.profit)}。それでも、<span class="k-hit">${r.short.m}か月目に現金が足りなくなります。</span>` : `1年の利益は${plus(r.profit)}。現金は足りていて、いちばん少ない月で${man(r.low.cash)}です。`}</p>
      <svg class="k-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="12か月の現金と、利益の積み重ねの線"><rect x="${l}" y="${y(0)}" width="${W - l - 8}" height="${H - b - y(0)}" fill="var(--money-debt)" opacity=".6"/><path d="M${l} ${y(0)}H${W - 8}" stroke="var(--color-text)" stroke-width="1.5"/><text x="${l - 6}" y="${y(0) + 5}" text-anchor="end">0</text><text x="${l - 6}" y="${y(200) + 5}" text-anchor="end">200</text>${[3, 6, 9, 12].map((m) => `<text x="${x(m)}" y="${H - 7}" text-anchor="${m === 12 ? 'end' : 'middle'}">${m}か月</text>`).join('')}<path d="${line('profit', 0)}" fill="none" stroke="var(--money-in)" stroke-width="2.5" stroke-dasharray="5 5"/><path d="${line('cash', 200)}" fill="none" stroke="var(--money-main)" stroke-width="3.5" stroke-linejoin="round"/><circle cx="${x(r.low.m)}" cy="${y(r.low.cash)}" r="5.500" fill="var(--color-surface)" stroke="var(--money-out)" stroke-width="3"/></svg>
      <p class="note k-key"><b class="k-main">━ 現金</b> <b class="k-yes">┅ 利益の積み重ね</b> <b class="k-hit">○ いちばん少ない月</b></p>
      <p>12か月目の立てかえは、売掛金${man(r.ar)} − 買掛金${man(r.ap)} ＝ <b>${man(r.ar - r.ap)}</b>。</p><p class="note">現金200万円、最初の月の売上100万円で始めます。仕入れは売上の6割、ほかの費用は毎月30万円で、その月に払います。</p>`;
    } },
  bep: { init: () => ({ price: 300, unit: 100, fixed: 60, qty: 3500 }), text: { price: (v) => `${v}円`, unit: (v) => `${v}円`, fixed: (v) => `${v}万円`, qty: (v) => `${(+v).toLocaleString('ja-JP')}個` },
    sliders: (s) => slide('price', '1個の値段', s.price, `${s.price}円`, 200, 450, 10) + slide('unit', '1個の変動費（材料など）', s.unit, `${s.unit}円`, 50, 250, 10) + slide('fixed', '毎月の固定費', s.fixed, `${s.fixed}万円`, 20, 100, 5) + slide('qty', '月に売る数', s.qty, LABS.bep.text.qty(s.qty), 0, 8000, 100),
    draw: (s) => {
      const f = s.fixed * 1e4, r = breakEven({ ...s, fixed: f }), W = 340, H = 220, l = 46, b = 26, t = 10, N = 8000, hi = Math.max(s.price, s.unit + f / N) * N * 1.02, x = (n) => l + n / N * (W - l - 8), y = (v) => t + (1 - v / hi) * (H - t - b), step = hi > 3e6 ? 1e6 : 5e5;
      return `<p class="k-big">${r.margin <= 0 ? '1個売るたびに赤字です。いくつ売っても、固定費を埋められません。' : `1個で${r.margin}円残り、<span class="k-main">${r.need.toLocaleString('ja-JP')}個</span>で赤字を抜けます。`}<br>いまの利益は、<span class="${r.profit < 0 ? 'k-hit' : 'k-up'}">月${yen(r.profit)}</span>です。</p>
      <svg class="k-g" viewBox="0 0 ${W} ${H}" role="img" aria-label="売る数と、売上と費用の線">${Array.from({ length: Math.floor(hi / step) + 1 }, (_, i) => `<path d="M${l} ${y(i * step)}H${W - 8}" stroke="var(--color-border)"/><text x="${l - 6}" y="${y(i * step) + 5}" text-anchor="end">${i * step / 1e4}万</text>`).join('')}${[2000, 4000, 6000, 8000].map((n) => `<text x="${x(n)}" y="${H - 7}" text-anchor="${n === N ? 'end' : 'middle'}">${n.toLocaleString('ja-JP')}${n === N ? '個' : ''}</text>`).join('')}
      <path d="M${x(0)} ${y(f)}H${x(N)}" stroke="var(--money-out)" stroke-width="1.5" stroke-dasharray="4 5"/><path d="M${x(0)} ${y(f)}L${x(N)} ${y(f + s.unit * N)}" stroke="var(--money-out)" stroke-width="3"/><path d="M${x(0)} ${y(0)}L${x(N)} ${y(s.price * N)}" stroke="var(--money-main)" stroke-width="3"/>
      <path d="M${x(s.qty)} ${y(s.price * s.qty)}V${y(f + s.unit * s.qty)}" stroke="var(--money-${r.profit < 0 ? 'out' : 'in'})" stroke-width="7"/>${r.need <= N ? `<circle cx="${x(r.need)}" cy="${y(r.need * s.price)}" r="6" fill="var(--color-surface)" stroke="var(--color-text)" stroke-width="3"/>` : ''}</svg>
      <p class="note k-key"><b class="k-main">━ 売上</b> <b class="k-hit">━ 費用の合計</b> <b class="k-hit">┅ 固定費</b> <b>○ 損益分岐点</b></p><p class="note">太い縦の線は、いまの売る数での利益か赤字です。</p>`;
    } },
};
/** 分ける練習。kit：{ box: [[印, 名前]], items: [[説明, 正しい印, 理由]] } */
function sorter({ box, items }, end) {
  const done = (s) => Object.keys(s.a).length === items.length;
  return { init: () => ({ a: {} }), ready: done,
    draw: (s) => {
      const n = Object.keys(s.a).length, hit = items.filter((x, i) => s.a[i] === x[1]).length;
      return `<ul class="k-sort">${items.map(([t, ans, why], i) => { const p = s.a[i]; return `<li><p>${t}</p><div class="k-seg">${box.map(([k, name]) => `<button data-set="${i}:${k}" ${p ? 'disabled' : ''} class="${p ? (k === ans ? 'ok' : k === p ? 'ng' : '') : ''}">${p && k === ans ? '✓ ' : p === k ? '✕ ' : ''}${name}</button>`).join('')}</div>${p ? `<p class="note">${why}</p>` : ''}</li>`; }).join('')}</ul><p class="k-do" role="status">${n < items.length ? `あと${items.length - n}つ` : `${items.length}つのうち${hit}つ、最初から分けられました。`}</p>${done(s) && end ? end() : ''}`;
    },
    set: (s, v) => { const [i, k] = v.split(':'); s.a[i] ??= k; const n = items.findIndex((_, j) => !s.a[j]); return n < 0 ? null : `${n}:${box[0][0]}`; } };
}
/** まちがいさがし。kit：{ doc: 書類の名前, rows: [[見出し, 中身, 気になるなら理由]], ok: 気にならない行の説明 } */
function finder({ doc, rows, ok }) {
  const all = rows.filter((r) => r[2]).length, found = (s) => rows.filter((r, i) => r[2] && s.a.includes(i)).length;
  return { init: () => ({ a: [] }), ready: (s) => found(s) === all,
    draw: (s) => `<div class="k-paper"><h3>${doc}</h3>${rows.map(([h, t, why], i) => { const p = s.a.includes(i); return `<button class="k-rw ${p ? (why ? 'bad' : 'fine') : ''}" data-set="${i}" ${p ? 'disabled' : ''}><small>${h}</small>${t}${p ? `<span class="k-why">${why ? '<b class="k-no">！</b> ' + why : '<b class="k-yes">✓</b> ' + (ok || 'ここは問題ありません')}</span>` : ''}</button>`; }).join('')}</div><p class="k-do" role="status">${found(s) < all ? `気をつけたい所は、あと${all - found(s)}つ` : `${all}つとも見つけました。`}</p>`,
    set: (s, v) => { if (!s.a.includes(+v)) s.a.push(+v); return null; } };
}
/** 順番にならべる。kit：{ steps: [[すること, 説明]]（正しい順）, show: 出す順 } */
function liner({ steps, show }) {
  return { init: () => ({ n: 0, miss: null }), ready: (s) => s.n === steps.length,
    draw: (s) => `<ol class="k-line">${steps.slice(0, s.n).map(([t, w], i) => `<li><i>${i + 1}</i><div><b>${t}</b><p class="note">${w}</p></div></li>`).join('')}</ol>${s.n < steps.length ? `<p class="k-do" role="status">${s.miss != null ? `<span class="k-hit">「${steps[s.miss][0]}」は、もう少しあとです。</span>` : `${s.n + 1}番目は？`}</p><div class="k-opts">${show.filter((i) => i >= s.n).map((i) => `<button class="k-opt" data-set="${i}">${steps[i][0]}</button>`).join('')}</div>` : '<p class="k-do" role="status">ならびました。</p>'}`,
    set: (s, v) => { if (+v === s.n) { s.n++; s.miss = null; return String(show.find((i) => i >= s.n)); } s.miss = +v; } };
}
/** 数字を動かす計算。kit：{ sl: [[印, 名前, 最小, 最大, 刻み, はじめ, 単位か書き方]], sw: [[印, 名前]]（入り切り）, out: (s) => ({ big, bars, rows, html, note }) } */
function mover({ sl = [], sw = [], out }) {
  const text = Object.fromEntries(sl.map(([k, , , , , , u]) => [k, typeof u === 'function' ? (v) => u(+v) : (v) => (+v).toLocaleString('ja-JP') + u]));
  return { init: () => Object.fromEntries([...sl.map((x) => [x[0], x[5]]), ...sw.map((x) => [x[0], 0])]), text,
    sliders: (s) => sl.map(([k, n, lo, hi, st]) => slide(k, n, s[k], text[k](s[k]), lo, hi, st)).join('') + (sw.length ? `<div class="k-seg k-sw">${sw.map(([k, n]) => `<button data-sw="${k}" aria-pressed="${!!s[k]}">${n}</button>`).join('')}</div>` : ''),
    draw: (s) => {
      const o = out(s), max = Math.max(1e-9, ...(o.bars || []).map((b) => Math.abs(b[1])));
      return `<p class="k-big">${o.big}</p>${o.html || ''}${o.bars ? `<div class="k-fall">${o.bars.map(([n, v, t, c = 'main']) => `<div><div class="k-l"><span>${n}</span><b>${t}</b></div><div class="k-tr"><i style="left:0;width:${Math.abs(v) / max * 100}%;background:var(--money-${c})"></i></div></div>`).join('')}</div>` : ''}${o.rows ? `<div>${o.rows.map(([n, t]) => `<div class="k-ln"><span>${n}</span><b>${t}</b></div>`).join('')}</div>` : ''}${o.note ? `<p class="note">${o.note}</p>` : ''}`;
    } };
}
/** めあて。goals：[[すること, できたか(s), ヒント]]。s._t は、つまみに触れたしるし。s._g は、できた番号 */
function aimed(L, goals) {
  const n = (s) => (s._g ??= []), base = L.draw;
  return { ...L, goals, ready: (s) => n(s).length === goals.length,
    draw: (s) => { if (s._t) goals.forEach(([, ok], i) => { if (!n(s).includes(i) && ok(s)) n(s).push(i); }); return base(s); },
    aims: (s) => `<p class="k-name">めあて</p><ol class="k-aims">${goals.map(([t, , hint], i) => { const ok = n(s).includes(i); return `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : i + 1}</i><div>${t}${ok ? '' : s._h === i ? `<p class="note">${hint}</p>` : `<button data-hint="${i}">ヒント</button>`}</div></li>`; }).join('')}</ol>` };
}
const SHAPES = { sort: sorter, find: finder, line: liner, calc: mover };
/** 単元ごとの「手を動かす」。専用の図（LABS）か、単元の kit から作る */
const made = new Map([...new Set([...Object.keys(LABS), ...Object.keys(KITS)])].map((id) => { const u = KITS[id] || {}, L = u.kit ? SHAPES[u.kit.type](u.kit, LABS[id]?.end) : LABS[id]; return [id, u.goals ? aimed(L, u.goals) : L]; }));
export { bs as sheet, fall };
export const labOf = (id) => made.get(id);
