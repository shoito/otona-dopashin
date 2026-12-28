// 学び方のしくみと根拠（くわしくは docs/learning-science.md）
import { $, html, raw, icon } from './ui.js';
import { recall, next, interval, GOOD } from './fsrs.js';
import { REPO } from './session.js';

/** 忘れかけたころに思い出すと、忘れにくくなる様子。出題に使っているのと同じ計算で描く */
export function curve() {
  const W = 360, H = 212, L = 34, T = 14, B = 34, days = 110, x = d => L + d / days * (W - L - 12), y = r => T + (1 - r) / .5 * (H - T - B);
  const line = (from, to, s) => Array.from({ length: 41 }, (_, i) => { const d = from + (to - from) * i / 40; return `${i ? 'L' : 'M'}${x(d).toFixed(1)} ${y(Math.max(.5, recall(s, d - from))).toFixed(1)}`; }).join('');
  let m = next(null, 0, GOOD), at = 0, solid = '', dots = ''; const first = m.s;
  for (let i = 0; i < 4; i++) {
    const gap = interval(m.s, .9), to = Math.min(days, at + gap); solid += line(at, to, m.s); if (at + gap > days) break;
    solid += `M${x(to).toFixed(1)} ${y(recall(m.s, gap)).toFixed(1)}V${y(1)}`; dots += `<circle cx="${x(to).toFixed(1)}" cy="${y(recall(m.s, gap)).toFixed(1)}" r="4.5"/>`;
    m = next(m, gap, GOOD); at = to;
  }
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" role="img" aria-label="復習しないと思い出せる見込みは下がり続けるが、9割に下がるたびに思い出すと、下がり方がゆるやかになる">
  ${[1, .9, .8, .7, .6].map(r => `<path class="grid" d="M${L} ${y(r)}H${W - 12}"/><text x="${L - 6}" y="${y(r) + 4}" text-anchor="end">${r * 100}%</text>`).join('')}
  <path class="no" d="${line(0, days, first)}"/><path class="yes" d="${solid}"/><g class="dot">${dots}</g>
  ${[0, 30, 60, 90].map(d => `<text x="${x(d)}" y="${H - 12}" text-anchor="middle">${d ? d + '日' : '学んだ日'}</text>`).join('')}
  <text class="t-yes" x="${x(86)}" y="${y(.865)}" text-anchor="middle">思い出した場合</text><text x="${x(72)}" y="${y(.735)}" text-anchor="middle">復習しない場合</text></svg>`;
}

/** 学習法のカード（中身は scripts/method-cards.mjs） */
const card = ([cat, title, sub, big, what, app, src, art]) => html`<li class="mcard"><div class="mcard-a">${raw(art)}</div><div class="mcard-b">
  <p class="mcard-c">${cat}${big ? html`<span class="vh">、</span><b>効果が大きい</b>` : ''}</p><h3>${title}</h3><p class="mcard-s">${sub}</p><p class="mcard-w">${what}</p><p class="mcard-u"><b>このアプリでは</b>${app}</p><p class="mcard-r">${src}</p></div></li>`;
let cards = null;
export function renderAbout(el) {
  el.innerHTML = String(html`<header class="page-h"><a class="back" href="#settings">${icon('back')}設定</a><h1 tabindex="-1">学び方のしくみと根拠</h1></header>
    <div class="read"><p class="read-l">研究で効果がはっきり大きいのは、「自分で思い出すこと」と「間をあけること」の2つです。このアプリは、この2つを毎日の中心に置いています。</p>
    <figure class="fig">${raw(curve())}<figcaption>思い出せる見込みの変化。このアプリの計算で描いたもの</figcaption></figure>
    <section><div class="sec-h"><h2>使っている学習法</h2><div class="deck-n"><button class="icon-btn" data-act="deck" data-d="-1" aria-label="前のカード">${icon('back')}</button><button class="icon-btn" data-act="deck" data-d="1" aria-label="次のカード">${icon('go')}</button></div></div>
      <ul class="deck" id="deck" tabindex="0" aria-label="学習法のカード。横に動かせます"></ul></section>
    <section><h2>次に出す日の決め方</h2><p>1問ずつ「いま思い出せる見込み」を計算し、目標（はじめは90%）まで下がるころに出し直します。計算には、公開されている FSRS というしくみを使っています。覚えた問題ほど間があき、忘れると次の日に戻ります。</p></section>
    <section><h2>疲れた日の分</h2><p>疲れ具合に合わせて、「4問だけ思い出す」「1問だけ思い出す」「なぞる」から選べます。寝不足のときは新しいことを覚えにくいので（Newbury ら 2021）、新しい単元は出しません。「なぞる」は、前に学んだ要点を見ながら解く形です。見てからの正解では覚えているかがわからないので、復習の日は変えません。</p><p>学んだあとに静かに休むと残りやすいこともわかっていますが、健康な大人での効果は小さめです（Parra ら 2026）。問題の数と「3分」の休みは、続けやすさを考えて決めたもので、研究で確かめた値ではありません。</p></section>
    <section><h2>わかっていないこと</h2><p>ここに挙げた研究の多くは、学生が対象です。大人にも同じ大きさの効果があるとはかぎりません。いろいろなテーマをまぜて出すのは間をあけるためで、まぜること自体の効果は、文章や用語では確かめられていません（Brunmair と Richter 2019）。</p></section>
    <section><h2>「覚えた」の数え方</h2><p>3週間たっても9割がた思い出せる見込みの問題を「覚えた」、3か月なら「しっかり覚えた」と数えます。忘れると、また少ない日数から始まります。</p></section>
    <section><h2>教材について</h2><p>時事・制度・数字は2026年12月時点の内容です。投資・医療・法律・介護の問題は、しくみを知るためのもので、個別の助言ではありません。誤りを見つけたら、答えたあとの「誤りを知らせる」から教えてください。</p></section>
    <section><h2>記録と声の扱い</h2><p>記録は、この端末のブラウザーの中だけに残り、どこにも送りません。「声で答える」はブラウザーの音声認識を使うので、声がブラウザーの会社のサーバーに送られることがあります。</p></section>
    <section><h2>以前の版から変わったこと</h2><ul class="points plain"><li>テーマごとに分かれていたページを、1つのアプリにまとめました。復習も新しい単元も、「今日」から全テーマまとめて出ます。</li><li>復習の日は、決まった日数ではなく、問題ごとの忘れやすさから決めます。</li><li>レベル、XP、ミッション、タイムアタックはなくしました。かわりに、覚えた問題の数と、記憶の濃さを見られます。</li><li>用語の入力と、答える前の「自信は？」はなくしました。かわりに、選択肢なしで思い出す形と、「勘だった」があります。</li><li>「ショート」は単元のページに、つまずき診断は「調べる」の「つまずいている問題」に変わりました。</li><li>やさしめモードはなくしました。新しい単元は、いつも要点を読んでから解きます。</li></ul></section>
    <p><a class="link" href="${REPO}/blob/main/docs/learning-science.md" target="_blank" rel="noopener">くわしい根拠と参考文献（GitHub）</a></p></div>`);
  const put = () => { const d = $('#deck'); if (d && cards) d.innerHTML = String(html`${cards.map(card)}`); };
  if (cards) put(); else fetch('data/methods.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(x => { cards = x; put(); }).catch(() => $('#deck')?.closest('section').remove());
}
export const actions = {
  deck: b => { const d = $('#deck'), w = d.firstElementChild?.offsetWidth || 0; d.scrollBy({ left: b.dataset.d * (w + 12), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
};
