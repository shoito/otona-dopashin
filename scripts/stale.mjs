// 時点つきの問題（「2026年12月時点」など）のうち、古くなったものを一覧にする。見直しの順番を決めるために使う
// テーマごとに決めた「見直す日」（theme.json の due）が来たものも知らせる
// 使い方：npm run stale（6か月より古いもの）／ npm run stale -- 3（3か月より古いもの）
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, CONTENT, loadContent } from './content.mjs';

const months = Number(process.argv[2] ?? 6), d = new Date(), now = d.getFullYear() * 12 + d.getMonth(), old = []; let all = 0;
const walk = p => readdirSync(p, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => e.isDirectory() ? walk(join(p, e.name)) : e.name.endsWith('.md') ? [join(p, e.name)] : []);
for (const f of walk(CONTENT)) {
  // 問題（「## 」から次の「## 」まで）ごとに、いちばん新しい時点を見る
  let head = '', line = 0, buf = [];
  const flush = () => { const at = [...buf.join('\n').matchAll(/(20\d\d)年(\d{1,2})月時点/g)].map(m => m[1] * 12 + (m[2] - 1)); if (head && at.length) { all++; const age = now - Math.max(...at); if (age >= months) old.push([age, `${relative(ROOT, f)}:${line}`, head.slice(0, 60)]); } };
  readFileSync(f, 'utf8').split('\n').forEach((l, i) => { if (l.startsWith('## ')) { flush(); head = l.slice(3).replace(/ <!--.*/, ''); line = i + 1; buf = []; } buf.push(l); });
  flush();
}
old.sort((a, b) => b[0] - a[0]);
for (const [age, at, q] of old) console.log(`${age}か月前  ${at}  ${q}`);
console.log(`時点つきの問題 ${all} 問のうち、${months} か月以上前のもの：${old.length} 問`);

// 決まりが変わる日など、前もってわかっている「見直す日」
const day = d.toISOString().slice(0, 10), due = Object.values(loadContent().themes).flatMap(T => (T.due || []).map(x => [T.name, ...x])).sort((a, b) => a[1] < b[1] ? -1 : 1);
for (const [t, at, what, where] of due.filter(x => x[1] <= day)) console.log(`見直す日が過ぎています（${at}）  ${t}：${what}  → ${where}`);
const next = due.find(x => x[1] > day); if (next) console.log(`次に見直す日：${next[1]}  ${next[0]}：${next[2]}`);
