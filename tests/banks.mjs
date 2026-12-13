// 問題バンクの「見ただけで答えがわかる」くせを見つける
// 1) 穴うめ問題（（　　）に入ることば）の誤答が、同じテーマのほかの穴うめ問題の答えの使い回しになっていないか
// 2) 正解だけが極端に長い問題が多すぎないか（「いちばん長い選択肢を選べば当たる」を防ぐ）
import { readFileSync, readdirSync } from 'node:fs';
import { courses, ROOT } from '../scripts/lib.mjs';

let failures = 0;
const fail = (where, msg) => { failures++; if (failures <= 30) console.error(`✗ ${where}: ${msg}`); };
const LONG = 1.5, MAXRATE = 0.1;            // 正解が最長の誤答の1.5倍以上ある問題は、テーマの1割まで
let total = 0, longest = 0;

for (const c of courses()) for (const s of c.subjects) {
  const dir = `${ROOT}/content/${c.id}/${s}/banks/`;
  const items = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    readFileSync(dir + f, 'utf8').trimEnd().split('\n').forEach((line, i) => {
      const [q, a, w] = line.split('|');
      items.push({ where: `${c.id}/${s} ${f.slice(0, -4)}.${i}`, q, a, ws: w.split(/,(?! )/) });
    });
  }
  // 使い回しは「答えどうしを互いに誤答として配り合う」形で出る。ほかの穴うめの誤答にこの問題の答えも配られているときだけ数える
  const blankAns = new Map(), usedAsWrong = new Set();
  for (const it of items) if (it.q.includes('（　　）')) { blankAns.set(it.a, it.where); it.ws.forEach(x => usedAsWrong.add(x)); }
  let longN = 0;
  for (const it of items) {
    total++;
    const L = [it.a, ...it.ws].map(x => x.length), mx = Math.max(...L.slice(1));
    if (L[0] > mx) longest++;
    if (L[0] >= LONG * mx && mx > 0) longN++;
    if (it.q.includes('（　　）')) {
      const borrowed = it.ws.filter(x => blankAns.has(x) && blankAns.get(x) !== it.where);
      if (borrowed.length >= 2 && usedAsWrong.has(it.a)) fail(it.where, `穴うめの誤答がほかの穴うめ問題の答えの使い回し（${borrowed.join('・')}）`);
    }
  }
  if (longN > Math.max(3, items.length * MAXRATE)) fail(`${c.id}/${s}`, `正解だけが極端に長い問題が ${longN} 問（${items.length} 問中）`);
}
if (failures) { console.error(`問題バンクの点検：${failures} 件`); process.exit(1); }
console.log(`✓ 問題バンク：穴うめの誤答の使い回しなし・正解が最長の問題 ${Math.round(longest / total * 100)}%（${total} 問）`);
