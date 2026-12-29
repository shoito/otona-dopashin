// 教材（content/）を読み、形を確かめ、アプリ用のデータに組み立てる。書式の説明は content/README.md
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT = join(ROOT, 'content');
const read = p => readFileSync(p, 'utf8');

/** 「。」で文に分ける。かっこの中の「。」では分けない */
export function sentences(text) {
  const out = []; let cur = '', depth = 0;
  for (const ch of text) {
    cur += ch;
    if ('「『（'.includes(ch)) depth++; else if ('」』）'.includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === '。' && !depth) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const IMG = /^!\[(.*)\]\(fig\/([\w-]+)\.svg\)$/;

/** 単元ファイル1つを読む。形がおかしい行は、行番号つきで errors に入れる */
export function parseUnit(src, where = '') {
  const errors = [], unit = { name: '', points: [], fig: null, ex: null, lab: '', more: [], own: '', src: [], cards: [] };
  const err = (i, m) => errors.push(`${where}:${i + 1} ${m}`);
  let card = null, opt = null, phase = 'q';
  src.split('\n').forEach((line, i) => {
    const s = line.trim();
    if (!s) return;
    if (line.startsWith('# ')) { unit.name = line.slice(2).trim(); return; }
    if (line.startsWith('## ')) {
      const m = /^## (.+?) <!-- ([\w-]+)(?: (選択だけ|思い出す))? -->$/.exec(line);
      if (!m) { err(i, '問題の見出しは「## 問題文 <!-- ID -->」の形で書く'); card = null; return; }
      card = { id: m[2], q: m[1], ctx: '', from: null, say: '', ja: '', a: '', ng: [], model: [], variants: [], exp: [], fig: null, qfig: null, only: m[3] === '選択だけ', free: m[3] === '思い出す', line: i + 1 };
      unit.cards.push(card); opt = null; phase = 'q'; return;
    }
    const img = IMG.exec(s);
    if (!card) {
      if (img) unit.fig = { id: img[2], cap: img[1] };
      else if (line.startsWith('- ')) unit.points.push(line.slice(2).trim());
      else if (s.startsWith('例題：')) unit.ex = [s.slice(3).trim(), ''];
      else if (s.startsWith('→ ') && unit.ex) unit.ex[1] = s.slice(2).trim();
      else if (s.startsWith('動かす図：')) unit.lab = s.slice(5).trim();
      else if (s.startsWith('くわしく：')) unit.more.push(s.slice(5).trim());
      else if (s.startsWith('考えてみる：')) unit.own = s.slice(6).trim();
      else if (s.startsWith('出典：')) { const m = /^出典：\[(.+)\]\((https:\/\/\S+)\)$/.exec(s); if (m) unit.src.push([m[1], m[2]]); else err(i, '出典は「出典：[名前](https://…)」の形で書く'); }
      else err(i, `要点のところで読めない行: ${s.slice(0, 40)}`);
      return;
    }
    if (img) { card[phase === 'q' ? 'qfig' : 'fig'] = { id: img[2], cap: img[1] }; return; }
    if (line.startsWith('- [x] ')) { if (card.a) err(i, '正解が2つある'); card.a = line.slice(6).trim(); opt = null; phase = 'opt'; return; }
    if (line.startsWith('- [ ] ')) { opt = [line.slice(6).trim(), '']; (card.model.length ? card.variants : card.ng).push(opt); phase = 'opt'; return; }
    if (line.startsWith('  - ')) { if (!opt) err(i, '理由は、誤答のすぐ下に書く'); else opt[1] = line.slice(4).trim(); return; }
    if (line.startsWith('> ')) { card.model.push(line.slice(2).trim()); phase = 'opt'; return; }
    if (phase === 'q') {
      const who = /^相手（(.+?)）：(.+)$/.exec(s);
      if (who) card.from = [who[1], who[2]];
      else if (s.startsWith('音声：')) card.say = s.slice(3).trim();
      else if (s.startsWith('訳：')) card.ja = s.slice(2).trim();
      else card.ctx += (card.ctx ? ' ' : '') + s;
    } else card.exp.push(s);
  });
  return { unit, errors };
}

/** 説明の問題の「2-3: 置きかえた文」を、全文と「変えた文の番号」に直す */
export function expandVariant(model, text) {
  if (text.startsWith('全体: ')) return { whole: true, s: sentences(text.slice(4)), ng: [] };
  const s = [], ng = [], edits = new Map();
  for (const part of text.split(/ ＋ (?=\d+(?:-\d+)?: )/)) {
    const m = /^(\d+)(?:-(\d+))?: (.*)$/.exec(part);
    if (!m) return null;
    edits.set(+m[1], { to: +(m[2] || m[1]), ins: m[3] === '（なし）' ? [] : sentences(m[3]) });
  }
  for (let n = 1; n <= model.length; n++) {
    const e = edits.get(n);
    if (!e) { s.push(model[n - 1]); continue; }
    for (const x of e.ins) { ng.push(s.length); s.push(x); }
    n = e.to;
  }
  return { whole: false, s, ng };
}

// 選択肢を見ないと答えが決まらない聞き方
const CHOICE = /正しい|適切|適して|ふさわし|あてはま|当てはま|含まれ|まちが(い|って)(いる|は|な)|誤って|誤り(は|なのは)|どれ|どちらの|近い(の|もの|説明|考え)|ないのは|ないものは|次のうち|言え(ること|ない)|教えてもよい/;
// 答えが用語なら思い出せるが、文で答えるなら決まらない聞き方
const OPEN = /ものは？|いちばん|最も|もっとも|避けたい|すすめ|勧め|よい(の|もの|こと|聞き方|伝え方|対応|方法|書き方)|よさそう|効果的|注意|問題は？|大事な|大切な|とされる(の|こと|傾向)は|心がけ|読み方|受け(取|と)り?方|受けとめ|見方|気をつけ|つながりやすい|べき(こと|点)|コツ|工夫/;
const TERM = /^[^をにがはで、。]{1,20}$/, ENGLISH = /^[\x20-\x7e’‘“”…—]+$/, JAPANESE = /[ぁ-んァ-ヶ一-龠]/;

/**
 * 覚えてきたら選択肢なしで思い出せる問題なら、そのときの問題文を返す。ずっと選択式の問題は null。
 * 見分けがうまくいかない問題は、IDのあとに「選択だけ」「思い出す」と書いて決める（content/README.md）
 */
export function recallText(card) {
  if (card.only || card.say || card.qfig) return null;
  if (card.model.length || card.q.includes('（　　）') || card.free) return card.q;
  if (ENGLISH.test(card.a) && /[a-z]{2}/.test(card.a) && card.a.includes(' ') && JAPANESE.test(card.q)) return card.q.replace(/(いちばん)?自然な(英語はどれ|のは(どれ)?)？$/, '英語で言うと？');
  if (CHOICE.test(card.q)) return null;
  if (OPEN.test(card.q)) return TERM.test(card.a) ? card.q : null;
  return card.a.length <= 34 ? card.q : null;
}

const themeDir = (c, t) => join(CONTENT, c, t);

/** 全教材を読む。返り値の errors が空でなければ、組み立てない */
export function loadContent() {
  const courses = JSON.parse(read(join(CONTENT, 'courses.json'))), themes = {}, errors = [];
  for (const c of courses) for (const id of c.themes) {
    const dir = themeDir(c.id, id), meta = JSON.parse(read(join(dir, 'theme.json')));
    const T = themes[id] = { id, course: c.id, ...meta, units: {}, figs: {}, terms: [] };
    for (const u of meta.chapters.flatMap(ch => ch.units)) {
      const r = parseUnit(read(join(dir, `${u}.md`)), `content/${c.id}/${id}/${u}.md`);
      T.units[u] = r.unit; errors.push(...r.errors);
    }
    for (const f of readdirSync(join(dir, 'fig')).filter(f => f.endsWith('.svg')).sort()) T.figs[f.slice(0, -4)] = read(join(dir, 'fig', f)).trim();
    if (existsSync(join(dir, 'terms.md'))) read(join(dir, 'terms.md')).split('\n').forEach((l, i) => {
      if (!l.startsWith('- ')) return;
      const m = /^- \*\*(.+?)\*\*：(.+)$/.exec(l);
      if (m) T.terms.push([m[1], m[2]]); else errors.push(`content/${c.id}/${id}/terms.md:${i + 1} 用語は「- **用語**：説明」の形で書く`);
    });
  }
  return { courses, themes, errors };
}
