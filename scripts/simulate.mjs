// 1日 n 問を続けたとき、どれだけ身につくかを計算して、出題の組み立て方（src/app/plan.js）を決めるための道具
// 使い方：node scripts/simulate.mjs [日数=365] [1日の問題数=10] [休む日の割合=0]
// 人の忘れ方は、FSRS-6 の既定の係数（多くの利用者の平均）のとおりと仮定する。はじめて見る問題の正解率は6割とする
import { next, recall, AGAIN, GOOD } from '../src/app/fsrs.js';
import { grade, strength } from '../src/app/state.js';
import { newQuota } from '../src/app/plan.js';

const [DAYS = 365, N = 10, SKIP = 0] = process.argv.slice(2).map(Number), TOTAL = 2750;
const random = seed => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

function run(seed, keep, quota) {
  const rnd = random(seed), truth = {}, cards = {}; let made = 0, reviews = 0, ok = 0;
  for (let d = 0; d < DAYS; d++) {
    if (rnd() < SKIP) continue;
    let due = Object.keys(cards).filter(k => cards[k][3] <= d); const room = N - Math.min(N, quota(N, due.length));
    if (due.length > room) due = due.sort((a, b) => strength(cards[b], d) - strength(cards[a], d)).slice(0, room);
    while (due.length < N && made < TOTAL) due.push('t/' + made++);
    for (const id of due) {
      const t = truth[id], hit = rnd() < (t ? recall(t.s, d - t.d) : .6), g = hit ? GOOD : AGAIN;
      if (t) { reviews++; if (hit) ok++; }
      const m = next(t ? t.m : null, t ? d - t.d : 0, g); truth[id] = { s: m.s, d, m };
      cards[id] = grade(id, cards[id], g, d, keep);
    }
  }
  const all = Object.values(truth);
  return [made, all.reduce((a, x) => a + recall(x.s, DAYS - x.d), 0), all.filter(x => x.s >= 21).length, Object.values(cards).filter(c => c[3] <= DAYS).length, 100 * ok / reviews];
}
const mean = f => { const r = [11, 22, 33, 44, 55].map(f); return r[0].map((_, i) => Math.round(r.reduce((a, x) => a + x[i], 0) / r.length)); };
const RULES = { 'いまの方式（いつも2割は新しい問題）': newQuota, '復習が片づくまで新しい問題を止める': (n, due) => Math.max(0, n - due) };
console.log(`${DAYS}日・1日${N}問・休む日 ${SKIP * 100}%\n`);
for (const keep of [.85, .9, .95]) for (const [name, rule] of Object.entries(RULES)) {
  const [made, now, solid, left, rate] = mean(s => run(s, keep, rule));
  console.log(`目標${keep * 100}% ${name}\n  はじめた ${made}問・いま思い出せる ${now}問・覚えた ${solid}問・たまった復習 ${left}問・復習の正解率 ${rate}%`);
}
