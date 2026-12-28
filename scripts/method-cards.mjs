// 学習法のカード。文言と絵はここで直す。
// アプリの「学び方のしくみと根拠」には npm run build で入る。docs/learning-science.md とその画像は node scripts/method-cards.mjs で書き出す
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './content.mjs';

const N = 'var(--color-text)', Y = 'var(--color-text-accent)', R = 'var(--color-text-ng)', G = 'var(--color-text-ok)', S = 'var(--color-border-strong)', M = 'var(--color-text-muted)', F = 'var(--color-surface)';
const line = (d, c = N, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, c = N, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${F}" stroke="${c}" stroke-width="2.5"${more}/>`;
const mark = (x, y, r, c, d) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>${line(d.map(([a, b], i) => `${i && a !== null ? (d[i - 1][0] === null ? 'M' : 'L') : a === null ? '' : 'M'}${a === null ? '' : `${x + a * r} ${y + b * r}`}`).join(''), F, Math.max(2.5, r / 6))}`;
const ok = (x, y, r = 22, c = G) => mark(x, y, r, c, [[-.42, .04], [-.1, .36], [.46, -.32]]), ng = (x, y, r = 22) => mark(x, y, r, R, [[-.32, -.32], [.32, .32], [null], [.32, -.32], [-.32, .32]]);
const text = (x, y, s, { size = 13, c = M, w = 400 } = {}) => `<text x="${x}" y="${y}" text-anchor="middle" style="font-size:${size}px;font-weight:${w};fill:${c}">${s}</text>`;
const arrow = (x, y, c = N) => line(`M${x} ${y}h22M${x + 15} ${y - 7}l7 7-7 7`, c);

// 絵は 240×140 の中に描く
const ART = {
  recall: box(38, 34, 76, 72) + text(76, 85, '?', { size: 42, c: N, w: 700 }) + arrow(128, 70) + `<circle cx="184" cy="70" r="26" fill="${Y}"/>` + text(184, 81, '!', { size: 30, c: F, w: 700 }),
  spaced: line('M30 24V108H214', S, 2) + line('M34 30Q42 56 58 62V30Q76 54 106 62V30Q142 54 204 62', Y) + [58, 106, 204].map(x => `<circle cx="${x}" cy="62" r="6" fill="${F}" stroke="${Y}" stroke-width="3"/>`).join('') + text(58, 128, '2日後') + text(110, 128, '11日後') + text(194, 128, '46日後'),
  relearn: line('M158 50A46 46 0 1 0 166 74', N, 3.5) + line('M163 32l-4 19-19-4', N, 3.5) + ok(120, 70, 24) + ng(80, 44, 15),
  voice: [30, 54, 78].map(y => `<rect x="34" y="${y}" width="66" height="16" rx="5" fill="none" stroke="${S}" stroke-width="2" stroke-dasharray="4 4"/>`).join('') + line('M28 98L106 26', R) + `<path d="M134 34h66a10 10 0 0 1 10 10v38a10 10 0 0 1-10 10h-42l-16 16v-16h-8a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z" fill="${F}" stroke="${N}" stroke-width="2.5" stroke-linejoin="round"/>` + line('M142 58v10M153 50v26M164 56v14M175 46v34M186 55v16M197 60v6', Y, 3.5),
  feedback: ng(70, 42, 24) + arrow(109, 42) + ok(170, 42, 24) + box(52, 82, 136, 42) + line('M66 97h106M66 110h72', S, 4),
  errex: box(62, 16, 116, 108) + line('M78 40h84', S, 5) + line('M78 66h64', S, 5) + line('M72 66h78', R) + line('M78 92h72', G, 5) + `<circle cx="168" cy="98" r="19" fill="none" stroke="${N}" stroke-width="4"/>` + line('M182 112l15 15', N, 6),
  unsure: `<circle cx="68" cy="60" r="26" fill="none" stroke="${S}" stroke-width="3" stroke-dasharray="6 6"/>` + text(68, 71, '?', { size: 30, w: 700 }) + arrow(109, 60) + ok(172, 60, 26) + text(68, 116, '勘だった') + text(172, 116, '次の日に確かめる'),
  figure: box(32, 34, 74, 74) + line('M46 54h46M46 70h46M46 86h28', S, 4) + text(120, 82, '+', { size: 30, c: N, w: 700 }) + box(134, 34, 74, 74) + line('M146 94l16-22 14 12 20-32', Y, 3.5),
  first: box(56, 14, 128, 112) + line('M72 34h96M72 50h58', S, 4) + `<rect x="70" y="66" width="100" height="46" rx="6" fill="none" stroke="${Y}" stroke-width="2.5" stroke-dasharray="6 5"/>` + text(120, 98, '?', { size: 26, c: Y, w: 700 }),
  use: line('M66 48q-16-10-34-6v54q18-4 34 6 16-10 34-6V42q-18-4-34 6zM66 48v54') + line('M114 72h18', S) + line('M126 65l7 7-7 7', S) + line('M146 74l32-28 32 28M154 68v34h48V68', N) + line('M171 102V84h14v18', Y) + text(66, 128, '学んだこと') + text(178, 128, '仕事・暮らし'),
  when: box(66, 18, 108, 92) + `<path d="M66 42V26a8 8 0 0 1 8-8h92a8 8 0 0 1 8 8v16z" fill="${N}"/>` + text(120, 82, '夕食のあと', { size: 17, c: N, w: 700 }) + ok(172, 108, 17),
  rest: [0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${32 + i * 26}" y="58" width="20" height="20" rx="4" fill="${i === 4 ? 'none' : `var(--ink-3)`}" stroke="${i === 4 ? S : 'none'}" stroke-width="2"/>`).join('') + line('M120 50q26-26 52 0', Y) + line('M170 38l2 12-12-1', Y) + text(120, 106, '休みをはさんでも、続いている'),
  tired: `<path d="M88 26a40 40 0 1 0 34 58A34 34 0 0 1 88 26z" fill="none" stroke="${N}" stroke-width="3.5" stroke-linejoin="round"/>` + [0, 1, 2, 3].map(i => `<rect x="${140 + i % 2 * 30}" y="${38 + (i >> 1) * 30}" width="22" height="22" rx="4" fill="var(--ink-3)"/>`).join('') + text(120, 130, '少しだけ思い出して、休む'),
};
const CAT = { mem: '記憶に残す', err: 'まちがいを生かす', und: 'わかるようにする', mot: '続ける' };
/** what：わかっていること、app：このアプリでは（docs の画像では、この区切りで行を変える） */
export const CARDS = [
  { id: 'recall', cat: 'mem', title: '想起練習', sub: 'テスト効果', big: true, what: ['読み返すより、自分で', '思い出すほうが残る'], app: ['すべてを「問題に答える」', '形で練習する'], src: 'Dunlosky ら 2013' },
  { id: 'spaced', cat: 'mem', title: '間隔反復', sub: '分散学習', big: true, what: ['忘れかけたころに', 'もう一度思い出す'], app: ['問題ごとに、忘れかける日を', '計算して出し直す'], src: 'Cepeda ら 2006・Latimier ら 2021' },
  { id: 'relearn', cat: 'mem', title: '成功するまで再学習', sub: 'くり返しの習得', what: ['正解できるまで解き直し、', '日を変えてくり返す'], app: ['まちがえた問題は少しあとで', 'もう一度、次の日にも出す'], src: 'Rawson と Dunlosky 2011, 2022' },
  { id: 'voice', cat: 'mem', title: '声に出して思い出す', sub: '選択肢なしの練習', what: ['頭の中で答えるより、', '声に出すほうが少し残りやすい'], app: ['覚えてきたら選択肢を消し、', '小さく声に出して答える'], src: 'Yu ら 2025' },
  { id: 'feedback', cat: 'err', title: 'すぐに正す', sub: '即時フィードバック', what: ['まちがいはその場で', '正しい答えに置きかえる'], app: ['正解でもまちがいでも、', '理由をその場で見せる'], src: 'Butler と Roediger 2008' },
  { id: 'errex', cat: 'err', title: 'まちがいから学ぶ', sub: '誤りの説明', what: ['なぜちがうのかがわかると、', '同じまちがいをしにくい'], app: ['選んだ答えがどうちがうかを', '最初に見せる'], src: 'Metcalfe 2017' },
  { id: 'unsure', cat: 'err', title: '自信のない正解', sub: '確かめ直し', what: ['まぐれで当たった答えも、', '確かめ直すと残りやすい'], app: ['「勘だった」を押すと、', '次の日にもう一度出す'], src: 'Butler ら 2008' },
  { id: 'figure', cat: 'und', title: '言葉と図', sub: 'マルチメディア学習', what: ['説明と図をいっしょに', '見るとわかりやすい'], app: ['すべての単元に図をつけ、', '図を見て答える問題も出す'], src: 'Mayer 2009' },
  { id: 'first', cat: 'und', title: '先に考える', sub: '事前テスト', what: ['答えを見る前に考えると、', 'まちがえても残りやすい'], app: ['例題は、考えてから', '答えを開く'], src: 'Kornell ら 2009' },
  { id: 'use', cat: 'mot', title: '何に使えるか', sub: '自分にとっての意味', what: ['仕事や暮らしとのつながりに', '気づくと、やる気が続く'], app: ['章ごとの「どこで使う？」で', '使う場面を決めておく'], src: 'Hulleman と Harackiewicz 2009' },
  { id: 'when', cat: 'mot', title: 'いつやるか決める', sub: '実行意図', what: ['「いつ・どこで」を先に', '決めると実行しやすい'], app: ['「夕食のあと」のように決め、', '終わりの画面で確かめる'], src: 'Gollwitzer と Sheeran 2006' },
  { id: 'rest', cat: 'mot', title: '休んでもいい日', sub: '予備のある目標', what: ['休んでよい日を少し', '用意した目標は続きやすい'], app: ['連続日数は、7日に1日までの', '休みなら途切れない'], src: 'Sharif と Shu 2017' },
  { id: 'tired', cat: 'mot', title: '疲れた日は軽く', sub: '新しいことは後日に', what: ['寝不足のときは、新しいことが', '頭に入りにくい'], app: ['疲れた日は新しい単元を出さず、', '学んだことを少しだけなぞる'], src: 'Newbury ら 2021' },
];
/** アプリに渡す形：[分類, 名前, 別名, 効果が大きいか, わかっていること, このアプリでは, 出典, 絵] */
export const forApp = () => CARDS.map(k => [CAT[k.cat], k.title, k.sub, k.big ? 1 : 0, k.what.join('') + '。', k.app.join('') + '。', k.src, `<svg viewBox="0 0 240 140" aria-hidden="true">${ART[k.id]}</svg>`]);

// ---------- docs の画像 ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const alt = k => `${k.title}（${k.sub}）：${k.what.join('')}。このアプリでは、${k.app.join('')}。根拠：${k.src}`;
/** 画像として開くと tokens.css を読めないので、ライトの色に置きかえる */
const defs = {}; for (const m of readFileSync(join(ROOT, 'src/styles/tokens.css'), 'utf8').matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) defs[m[1]] ??= m[2].trim();
const light = v => { const m = /^light-dark\((var\(--[a-z0-9-]+\)|#[0-9a-f]+),/.exec(v = v.trim()); return m ? light(m[1]) : /^var\(/.test(v) ? light(defs[v.slice(4, -1)]) : v; };
export function image(k) {
  const W = 400, H = 470, t = (y, s, size, c = N, w = 400) => `<text x="24" y="${y}" style="font-size:${size}px;font-weight:${w};fill:${c}">${esc(s)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(alt(k))}" style="font-family:-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif">
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="18" fill="${F}" stroke="var(--color-border)" stroke-width="2"/>
<path d="M2 180V19A17 17 0 0 1 19 2H${W - 19}A17 17 0 0 1 ${W - 2} 19V180z" fill="var(--color-accent-soft)"/>
<g transform="translate(62,22)">${ART[k.id]}</g>
${t(214, CAT[k.cat] + (k.big ? '・効果が大きい' : ''), 13, k.big ? Y : M, 600)}${t(248, k.title, 26, N, 700)}${t(273, k.sub, 14, M)}
${k.what.map((s, i) => t(308 + i * 28, s, 19)).join('')}
${t(368, 'このアプリでは', 13, Y, 600)}${k.app.map((s, i) => t(394 + i * 26, s, 17, N, 600)).join('')}
<text x="${W - 20}" y="${H - 16}" text-anchor="end" style="font-size:12px;fill:${M}">${esc(k.src)}</text>
</svg>
`.replace(/var\(--[a-z0-9-]+\)/g, light);
}
/** docs/learning-science.md の、カードを並べるところ（<!-- cards --> のあいだ） */
export const DOC = join(ROOT, 'docs/learning-science.md'), IMG = join(ROOT, 'docs/img/methods');
export const withCards = md => md.replace(/(<!-- cards -->\n)[\s\S]*?(<!-- \/cards -->)/, (_, a, b) => a + Object.entries(CAT).map(([c, name]) => `**${name}**\n\n${CARDS.filter(k => k.cat === c).map(k => `<img src="img/methods/${k.id}.svg" width="260" alt="${esc(alt(k))}">`).join('\n')}\n\n`).join('') + b);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(IMG, { recursive: true }); for (const k of CARDS) writeFileSync(join(IMG, k.id + '.svg'), image(k));
  writeFileSync(DOC, withCards(readFileSync(DOC, 'utf8')));
  console.log(`docs/img/methods/ に ${CARDS.length}枚書き出し、docs/learning-science.md に並べました`);
}
