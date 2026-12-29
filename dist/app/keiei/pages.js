// テーマ「経営とお金」の特別な画面：店を1年やってみる、自分の数字を読む
import { html, icon, $, $$ } from '../ui.js';
import { state, save } from '../store.js';
import * as C from '../content.js';
import { Y1, health, plOf } from './calc.js';
import { cnt, cols, man, man1, pct, plus } from './fmt.js';
import { fall, sheet } from './labs.js';
import { MONTHS, eventOf, ifs, play, sum } from './year.js';

const back = () => html`<a class="back" href="#theme-keiei">${icon('back')}${C.theme('keiei').name}</a>`;
const unitName = (u) => C.unit(`keiei/${u}`).name;
const show = (el, h) => { el.innerHTML = `<div class="kk k-page k-stack">${back()}${h}</div>`; };
const top = (el) => { window.scrollTo(0, 0); $('h1', el)?.focus({ preventScroll: true }); };
const line = (n, v, c = '') => `<div class="k-ln"><span>${n}</span><b class="${c}">${v}</b></div>`;
const tone = (n) => (n < 0 ? 'k-hit' : 'k-up');
const stat = (n, v, low) => `<div><dt>${n}</dt><dd class="${low ? 'k-hit' : ''}">${cnt(v)}<small>万円</small></dd></div>`;

// ---------- 店を1年やってみる ----------
/** on：始める前の説明を読み終えたか、told：いま選んだ月の結果を見せているか（どちらも保存しない） */
let on = false, told = false;
window.addEventListener('hashchange', () => { on = told = false; });
const keep = (o) => { state.year = { c: [], n: 0, ...state.year, ...o, at: Math.floor(Date.now() / 1000) }; save(); };
const graph = (s) => `<figure>${cols(MONTHS.map((m, i) => [m.replace('月', ''), s.rows[i]?.cash ?? null]), 0, Math.max(400, ...s.rows.map((r) => r.cash)), '月末の現金')}<figcaption class="note">月末の現金（万円）</figcaption></figure>`;
const restart = (el) => { on = true; told = false; keep({ c: [] }); renderYear(el); top(el); };

export function renderYear(el) {
  const rec = state.year, c = rec?.c || [];
  if (!on && !c.length) return intro(el, rec);
  if (c.length === 12 && !told) return result(el, c);
  const m = told ? c.length - 1 : c.length, s = play(c), e = eventOf(told ? play(c.slice(0, m)) : s, m), go = () => { renderYear(el); top(el); };
  const head = `<div class="k-dots" role="img" aria-label="12か月のうち${m + 1}か月目">${MONTHS.map((_, i) => `<i class="${i <= m ? 'on' : ''}"></i>`).join('')}</div><p class="note">${MONTHS[m]}</p><h1 tabindex="-1">${e.t}</h1><p>${e.x}</p>`;
  const now = `<dl class="k-stats two">${stat('手元の現金', s.b.cash)}${stat('今年の利益', sum(s).net, sum(s).net < -.5)}</dl>`;
  if (told) {
    const r = s.rows[m], odd = r.profit > 1 && r.move < -1 ? 'もうけは出たのに、現金は減った月です。' : r.profit < -1 && r.move > 1 ? '赤字なのに、現金は増えた月です。' : '';
    show(el, `${head}<p class="k-do">選んだこと：${e.o[c[m]]}</p><div class="k-told" role="status"><p>${r.told}</p>${r.news.map((t) => `<p>${t}</p>`).join('')}</div>
      <h2>${MONTHS[m]}の終わり</h2><div>${line('この月の利益', plus(r.profit), tone(r.profit))}${line('この月の現金の動き', plus(r.move), tone(r.move))}</div>${odd && `<p class="k-do">${odd}</p>`}${now}${graph(s)}
      <button class="btn primary wide" data-go>${m === 11 ? '1年の決算を見る' : 'つぎの月へ'}</button>`);
  } else show(el, `${head}${now}<p class="k-do">どうしますか。</p><div class="k-opts">${e.o.map((t, i) => `<button class="k-opt" data-v="${i}">${t}</button>`).join('')}</div>${m ? '' : '<p class="note">正解が1つに決まっている月は、ほとんどありません。選んだあと、もうけと現金がどう動くかを見てください。</p>'}`);
  $$('[data-v]', el).forEach((b) => b.addEventListener('click', () => {
    const k = [...c, +b.dataset.v], z = k.length === 12 && sum(play(k));
    keep(z ? { c: k, n: (rec?.n || 0) + 1, last: [Math.round(z.net), Math.round(z.low)] } : { c: k }); on = told = true; go();
  }));
  $('[data-go]', el)?.addEventListener('click', () => { on = true; told = false; go(); });
}
function intro(el, rec) {
  show(el, `<h1 tabindex="-1">店を1年やってみる</h1><p>開業から1年たった、あのパン屋の2年目です。毎月ひとつ、決めることが起こります。</p><p>始まりは、手元の現金200万円、借入金270万円。<b>もうけ</b>と<b>現金</b>の両方を見ながら、来年の春まで店を続けてください。</p>${rec?.last ? `<p class="k-warn">前の回は、税金を引いた利益が${man(rec.last[0])}、現金がいちばん少ない月で${man(rec.last[1])}でした。</p>` : ''}<p class="note">約10分。途中でやめても、続きから始められます。出来事と数字は、学ぶために作った架空のものです。</p><button class="btn primary wide" data-go>4月から始める</button>`);
  $('[data-go]', el).addEventListener('click', () => restart(el));
}
function result(el, c) {
  const s = play(c), z = sum(s), p = s.p, alts = ifs(c), H = health({ pl: p, bs: s.b }, 2, Y1.pl.sales), op = plOf(p, p.tax).op, all = alts.flatMap((x) => x.alt.map((a) => ({ ...a, x })));
  const best = all.reduce((a, b) => (b.net > a.net ? b : a)), low = s.rows.reduce((a, b) => (b.cash < a.cash ? b : a)), gap = s.b.cash - 200;
  const why = z.net > 0 && gap < 0 ? `もうけは出ましたが、現金は、4月の初めの200万円から${man(s.b.cash)}に減りました。借入金を返した分、設備を買った分、まだもらっていない代金が、その間にあります。`
    : z.net > 0 ? `もうけが出て、現金も、4月の初めの200万円から${man(s.b.cash)}に増えました。`
    : gap > 0 ? '赤字ですが、現金は増えました。借りたお金か、早く入った代金が支えています。来年は、もうけを取りもどす必要があります。'
    : 'もうけも現金も減りました。どの選択がきいたのかを、下の表で見てください。';
  show(el, `<p class="note">3月31日</p><h1 tabindex="-1">1年の決算</h1><dl class="k-stats">${stat('残った利益', z.net, z.net < 0)}${stat('年末の現金', z.cash)}${stat('最も少ない月', z.low, z.low < 50)}</dl>
  <p class="k-do">${why}</p>${z.lent ? `<p>${z.lent}万円の急ぎの借入がありました。${low.m}の前に、何か月先まで見えていたら防げたでしょうか。</p>` : z.low < 50 ? `<p>${low.m}は、現金が${man(low.cash)}まで減りました。もう1つ悪いことが重なったら、支払えなかったかもしれません。</p>` : ''}
  ${graph(s)}
  <h2>P/L　1年のもうけ</h2>${fall([['売上', p.sales, '='], ['材料費', -p.cogs, ''], ['粗利', p.sales - p.cogs, '='], ['給料', -p.staff, ''], ['家賃', -p.rent, ''], ['そのほか（消費税や修理も）', -p.other, ''], ['減価償却費', -p.dep, ''], ['営業利益', op, '='], ['利息', -p.int, ''], ['税金', -p.tax, ''], ['残った利益', z.net, '=']], Math.min(0, z.net, op) - 20, Math.ceil(p.sales / 100) * 100)}
  <h2>B/S　3月31日の姿</h2>${sheet(s.b)}
  <h2>C/F　現金の動き</h2><div>${line('営業（店の仕事）', plus(s.c.op))}${line('投資（設備）', plus(s.c.inv))}${line('財務（借りる・返す）', plus(s.c.fin))}${line('1年の動き', plus(s.c.op + s.c.inv + s.c.fin))}${line('去年の終わりの350万円から', man(s.b.cash))}</div><p class="note">財務には、4月の初めに返した150万円が入っています。税金は、5月に払うので、B/Sの「払う税金」に残っています。</p>
  <h2>健康診断</h2><div>${line('売上は、1年目とくらべて', (H.grow > 0 ? '＋' : '') + pct(H.grow, 1))}${line('営業利益率（1年目は11.1%）', pct(H.margin, 1))}${line('借金は、稼ぐ力の何年分', H.debt <= 0 ? '借金より現金が多い' : H.margin * p.sales + p.dep <= 0 ? '稼ぐ力がマイナス' : `${cnt(H.debt, 1)}年分`)}${line('自己資本比率', pct(H.equity, 1))}</div>
  <h2>もし、別のほうを選んでいたら</h2><p>${best.net > .5 ? `利益をいちばん変えたのは、${MONTHS[best.x.m]}の「${best.x.t}」です。「${best.o}」を選んでいたら、残った利益は${man(best.net)}多くなっていました。` : 'どの月も、利益がいちばん多くなるほうを選んでいました。'}</p><p class="note">その月だけを変えて、残りは同じだったときの計算です。お客さんの気持ちや、働く人の疲れは、この数字には入りません。</p>
  <div class="k-ifs">${alts.map((x) => `<details><summary>${MONTHS[x.m]}　${x.t}<span class="note">選んだこと：${x.mine}</span></summary>${x.alt.map((a) => `<p><b>${a.o}</b></p><p class="note">利益 ${plus(a.net)}、年末の現金 ${plus(a.cash)}</p>`).join('')}<p><a class="link" href="#unit-keiei-${x.u}">単元「${unitName(x.u)}」を読む</a></p></details>`).join('')}</div>
  <button class="btn primary wide" data-go>もう一度、4月から</button>`);
  $('[data-go]', el).addEventListener('click', () => restart(el));
}

// ---------- 自分の数字を読む ----------
const F = [
  ['P/L（損益計算書）から', [['sales', '1年の売上'], ['cogs', '材料費や仕入れ（売上原価）'], ['fix', 'そのほかの費用（給料、家賃、減価償却費など）'], ['dep', 'そのうちの、減価償却費'], ['rate', '利息']]],
  ['B/S（貸借対照表）から', [['cash', '現金と預金'], ['ar', '売掛金'], ['inv', '在庫'], ['ap', '買掛金'], ['loan', '借入金の残り'], ['total', '資産の合計'], ['net', '純資産の合計']]],
  ['返済の予定表から', [['repay', '1年で返す元本']]],
];
const SAMPLE = { sales: 2500, cogs: 975, fix: 1380, dep: 160, rate: 12, cash: 217, ar: 400, inv: 70, ap: 80, loan: 360, total: 1127, net: 687, repay: 80 };
/** 入れた数字から言えることだけを返す。[見出し, 値, 読み方, 単元] */
export function readMine(v) {
  const has = (...k) => k.every((x) => typeof v[x] === 'number'), out = [];
  if (has('sales', 'cogs', 'fix') && v.sales > 0) {
    const op = v.sales - v.cogs - v.fix, k = 1 - v.cogs / v.sales, need = k > 0 ? v.fix / k : null;
    out.push(['本業のもうけ', `${man1(op)}（売上の${pct(op / v.sales, 1)}）`, op >= 0 ? `100円売ると、本業で${cnt(op / v.sales * 100, 1)}円残ります。去年の割合とくらべてみてください。` : '本業が赤字です。値段、材料費、固定費のどれを動かすかを考えます。', 'pl']);
    out.push(['赤字を抜ける売上', need == null ? '計算できません' : `年${man(need)}（月${man(need / 12)}）`, need == null ? '材料費や仕入れが、売上より多くなっています。売るほど赤字が増える形です。' : need <= v.sales ? `いまの売上は、あと${pct(1 - need / v.sales, 0)}減ると赤字になります。` : `いまの売上では、${man(need - v.sales)}足りません。`, 'bep']);
  }
  if (has('cash', 'fix') && v.fix - (v.dep || 0) > 0) {
    const month = (v.fix - (v.dep || 0)) / 12, n = v.cash / month;
    out.push(['売上が止まっても、もつ期間', `約${cnt(n, 1)}か月`, `現金を、毎月出ていく固定費${man1(month)}で割りました。${n < 2 ? '入金が1か月おくれるだけで、苦しくなるかもしれません。半年先までの残高を書き出してみてください。' : '借入の返済と税金は、別に要ります。'}`, 'kuri']);
  }
  if (has('ar', 'inv', 'ap', 'sales') && v.sales > 0) {
    const w = v.ar + v.inv - v.ap, m = w / (v.sales / 12);
    out.push(['立てかえているお金（運転資金）', `${man(w)}（売上の${cnt(m, 1)}か月分）`, w > 0 ? `売上が2割増えると、立てかえも${man(w * .2)}ほど増えます。その分の現金が要ります。` : '先にお金が入る形です。売上が減るときは、逆に現金が減ります。', 'unten']);
  }
  if (has('sales', 'cogs', 'fix', 'dep', 'repay')) {
    const src = v.sales - v.cogs - v.fix - (v.rate || 0) + v.dep;
    out.push(['返済のもと', `${man1(src)}（返す元本は${man1(v.repay)}）`, src >= v.repay ? `税金を引く前で、返済のあとに${man1(src - v.repay)}残ります。ここから、税金と次の設備のお金を出します。` : `生み出すお金より、返すお金のほうが${man1(v.repay - src)}多い形です。早めに、返す期間を銀行と相談する場面です。`, 'gin']);
  }
  if (has('sales', 'cogs', 'fix', 'dep', 'loan', 'cash')) {
    const e = v.sales - v.cogs - v.fix + v.dep, d = v.loan - v.cash;
    out.push(['借金を返す力', d <= 0 ? '借金より現金が多い' : e <= 0 ? '稼ぐ力がマイナス' : `${cnt(d / e, 1)}年分`, d <= 0 ? 'いま手元にあるお金で、借金を全部返せる形です。' : e <= 0 ? '本業でお金が減っています。返す前に、もうけを取りもどす手を考えます。' : '現金を引いた借金が、本業で生むお金の何年分かを見ています。', 'kenshin']);
  }
  if (has('total', 'net') && v.total > 0) out.push(['蓄え（自己資本比率）', pct(v.net / v.total, 1), v.net < 0 ? '負債が資産より多い、債務超過の形です。税理士や銀行と、早めに話してください。' : `資産100円のうち、${cnt(v.net / v.total * 100)}円は返さなくてよいお金です。`, 'bs']);
  return out;
}
/** 入力の文字を数にする。空なら null、数でなければ NaN */
export const toNum = (text) => { const t = text.normalize('NFKC').replace(/[,\s、]/g, '').replace(/^[−－ー▲△]/, '-'); return t === '' ? null : Number(t); };

export function renderMine(el) {
  const v = state.mine;
  show(el, `<h1 tabindex="-1">自分の数字を読む</h1><p>決算書を見ながら、わかる所だけ入れてください。入れた数字で言えることから、下に出てきます。</p><p class="note">単位は万円。数字は、この端末のブラウザーの中だけに残り、どこにも送りません。「設定」の「書き出す」にも入りません。</p><button class="btn soft wide" data-fill>例を入れてみる（パン屋の3年目）</button>
  ${F.map(([t, l]) => `<h2>${t}</h2><div>${l.map(([k, n]) => `<div class="k-fld"><label for="n-${k}">${n}</label><span><input class="text" type="text" inputmode="decimal" id="n-${k}" data-n="${k}" value="${v[k] ?? ''}" autocomplete="off">万円</span></div>`).join('')}</div>`).join('')}
  <p class="note">個人事業では、店主の給料が費用に入っていません。もうけから、自分の生活費と税金を引いて考えてください。</p><h2>読めること</h2><div data-res class="k-stack" aria-live="polite"></div><p class="k-warn">おおよその読み方です。お金を借りる、返し方を変える、税金を決めるときは、税理士、銀行、商工会議所などに相談してください。</p><button class="btn quiet wide" data-wipe>入れた数字を消す</button>`);
  const paint = () => {
    const r = readMine(v);
    $('[data-res]', el).innerHTML = r.length ? r.map(([t, a, b, u]) => `<section class="k-read"><h3>${t}</h3><p class="k-big">${a}</p><p>${b}</p><p><a class="link" href="#unit-keiei-${u}">単元「${unitName(u)}」</a></p></section>`).join('') : '<p class="note">まず、売上、材料費、そのほかの費用の3つを入れてみてください。</p>';
  };
  paint();
  $$('[data-n]', el).forEach((e) => e.addEventListener('input', () => {
    const x = toNum(e.value), bad = x !== null && !Number.isFinite(x); e.setAttribute('aria-invalid', bad);
    if (x === null || bad) delete v[e.dataset.n]; else v[e.dataset.n] = x;
    save(); paint();
  }));
  const set = (o) => { state.mine = o; save(); renderMine(el); top(el); };
  $('[data-fill]', el).addEventListener('click', () => set({ ...SAMPLE }));
  $('[data-wipe]', el).addEventListener('click', () => set({}));
}

export const pages = { year: renderYear, mine: renderMine };
