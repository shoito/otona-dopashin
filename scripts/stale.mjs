// 時点つきの問題（「2026年12月時点」など）のうち、古くなったものを一覧にする。見直しの順番を決めるために使う
// 使い方：npm run stale（6か月より古いもの）／ npm run stale -- 3（3か月より古いもの）
import { readFileSync, readdirSync } from 'node:fs';
import { courses, ROOT } from '../scripts/lib.mjs';
const months = Number(process.argv[2] ?? 6), d = new Date(), now = d.getFullYear() * 12 + d.getMonth();
let all = 0; const old = [];
for (const c of courses()) for (const s of c.subjects) {
  const dir = `content/${c.id}/${s}/banks/`;
  for (const f of readdirSync(`${ROOT}/${dir}`).filter(f => f.endsWith('.txt')).sort())
    readFileSync(`${ROOT}/${dir}${f}`, 'utf8').trimEnd().split('\n').forEach((line, i) => {
      const at = [...line.matchAll(/(20\d\d)年(\d{1,2})月時点/g)].map(m => m[1] * 12 + (m[2] - 1));
      if (!at.length) return;
      all++; const age = now - Math.max(...at);
      if (age >= months) old.push([age, `${dir}${f}:${i + 1}`, line.split('|')[0].slice(0, 60)]);
    });
}
old.sort((a, b) => b[0] - a[0]);
for (const [age, at, q] of old) console.log(`${age}か月前  ${at}  ${q}`);
console.log(`時点つきの問題 ${all} 問のうち、${months} か月以上前のもの：${old.length} 問`);
