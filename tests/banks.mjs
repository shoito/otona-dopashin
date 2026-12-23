// 問題バンクの「見ただけで答えがわかる」くせを見つける
// 1) 穴うめ問題（（　　）に入ることば）の誤答が、同じテーマのほかの穴うめ問題の答えの使い回しになっていないか
// 2) 正解だけが極端に長い問題が多すぎないか、正解が一番長い／一番短い選択肢に偏っていないか（長さで当てられるのを防ぐ）
// 3) 誤答ごとの説明（✕ 「…」：…）が、いまの誤答のどれかに結びつくか（誤答だけ書き直して説明が取り残されるのを防ぐ）
// 4) 誤答どうしがほぼ同じ意味になっていないか（片方がもう片方に含まれると、2つとも消去法で外せる）
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { courses, ROOT } from '../scripts/lib.mjs';

const { splitExp, alike } = vm.runInNewContext(readFileSync(ROOT + '/src/engine/core.js', 'utf8') + ';({ splitExp, alike })');

let failures = 0;
const fail = (where, msg) => { failures++; if (failures <= 30) console.error(`✗ ${where}: ${msg}`); };
const LONG = 1.5, MAXRATE = 0.1;            // 正解が最長の誤答の1.5倍以上ある問題は、テーマの1割まで
let total = 0, longest = 0, shortest = 0;
const DUP = 0.75, DUPOK = new Set(['X25519', '根のハッシュを作った人の秘密鍵', 'Accounting, please.', 'response', 'I do it.', '弾が中心に固まっている']); // 言葉は似ていても意味がちがうもの
const EDGE = 0.4;                           // 正解が「唯一の最長」「唯一の最短」になる問題は、それぞれテーマの4割まで

for (const c of courses()) for (const s of c.subjects) {
  const dir = `${ROOT}/content/${c.id}/${s}/banks/`;
  const items = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    readFileSync(dir + f, 'utf8').trimEnd().split('\n').forEach((line, i) => {
      const [q, a, w, e] = line.split('|');
      const at = `${c.id}/${s} ${f.slice(0, -4)}.${i}`, ws = w.split(/,(?! )/);
      for (const t of splitExp(e, ws).lost) fail(at, `説明「${t}」がどの誤答にも結びつかない`);
      ws.forEach(x => ws.forEach(y => { if (x.length >= 6 && y.length >= x.length * 1.6 && alike(x, y) >= DUP && !DUPOK.has(x)) fail(at, `誤答「${x}」が「${y}」とほぼ同じ意味`); }));
      items.push({ where: `${c.id}/${s} ${f.slice(0, -4)}.${i}`, q, a, ws: w.split(/,(?! )/) });
    });
  }
  // 使い回しは「答えどうしを互いに誤答として配り合う」形で出る。ほかの穴うめの誤答にこの問題の答えも配られているときだけ数える
  const blankAns = new Map(), usedAsWrong = new Set();
  for (const it of items) if (it.q.includes('（　　）')) { blankAns.set(it.a, it.where); it.ws.forEach(x => usedAsWrong.add(x)); }
  let longN = 0, topN = 0, lowN = 0;
  for (const it of items) {
    total++;
    const L = [it.a, ...it.ws].map(x => x.length), mx = Math.max(...L.slice(1));
    if (L[0] > mx) { longest++; topN++; }
    if (L[0] < Math.min(...L.slice(1))) { shortest++; lowN++; }
    if (L[0] >= LONG * mx && mx > 0) longN++;
    if (it.q.includes('（　　）')) {
      const borrowed = it.ws.filter(x => blankAns.has(x) && blankAns.get(x) !== it.where);
      if (borrowed.length >= 2 && usedAsWrong.has(it.a)) fail(it.where, `穴うめの誤答がほかの穴うめ問題の答えの使い回し（${borrowed.join('・')}）`);
    }
  }
  if (topN > items.length * EDGE) fail(`${c.id}/${s}`, `正解が一番長い選択肢になる問題が多すぎる（${topN}/${items.length}）`);
  if (lowN > items.length * EDGE) fail(`${c.id}/${s}`, `正解が一番短い選択肢になる問題が多すぎる（${lowN}/${items.length}）`);
  if (longN > Math.max(3, items.length * MAXRATE)) fail(`${c.id}/${s}`, `正解だけが極端に長い問題が ${longN} 問（${items.length} 問中）`);
}
if (failures) { console.error(`問題バンクの点検：${failures} 件`); process.exit(1); }
console.log(`✓ 問題バンク：穴うめの誤答の使い回しなし・説明と誤答の食い違いなし・正解が最長 ${Math.round(longest / total * 100)}%・最短 ${Math.round(shortest / total * 100)}%（${total} 問）`);
