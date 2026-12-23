// 「学び方の根拠」に出す学習法カード（ドパシンの scripts/doc-cards.mjs をもとに、おとな向けの見た目と文言にしたもの）
// 色・書体はすべて tokens.css のトークン（ダークモードにもそのまま対応）。scripts/lib.mjs が教科のページに埋めこむ
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const CAT = {
  mem: { name: '記憶に残す', c: 'var(--p-world-1)' },
  err: { name: '間違いから学ぶ', c: 'var(--p-world-6)' },
  und: { name: 'わかるようにする', c: 'var(--p-world-5)' },
  mot: { name: '続ける・やる気', c: 'var(--p-world-2)' },
};
const N = 'var(--color-text)', Y = 'var(--color-accent)', R = 'var(--color-danger)', G = 'var(--color-success)', S = 'var(--color-text-muted)';
const SURF = 'var(--color-surface)', LINE = 'var(--color-border)', ON = 'var(--color-on-strong)', ONA = 'var(--color-on-accent)', MUT = 'var(--color-text-muted)';

// 左の絵（170×260 の中、中心 85,130）
const ART = {
  recall: `<rect x="30" y="70" width="110" height="80" rx="12" fill="${SURF}" stroke="${N}" stroke-width="3"/><text x="85" y="126" text-anchor="middle" style="font-size:48px;font-weight:800;fill:${N}">?</text>
<path d="M85 160 v22" stroke="${N}" stroke-width="3"/><path d="M78 176 l7 9 7-9" fill="none" stroke="${N}" stroke-width="3"/>
<circle cx="85" cy="212" r="20" fill="${Y}"/><text x="85" y="221" text-anchor="middle" style="font-size:24px;font-weight:800;fill:${ONA}">!</text>`,
  spaced: `<path d="M18 70 L18 200 L156 200" fill="none" stroke="${S}" stroke-width="2"/>
<path d="M20 80 Q32 150 44 160 L44 80 Q62 140 78 150 L78 80 Q102 125 124 132 L124 80 Q140 100 156 104" fill="none" stroke="${N}" stroke-width="3"/>
<g fill="${Y}"><circle cx="44" cy="80" r="6"/><circle cx="78" cy="80" r="6"/><circle cx="124" cy="80" r="6"/></g>
<text x="44" y="222" text-anchor="middle" style="font-size:13px">1日</text><text x="78" y="222" text-anchor="middle" style="font-size:13px">2日</text><text x="124" y="222" text-anchor="middle" style="font-size:13px">4日…</text>`,
  relearn: `<defs><marker id="mc-relearn" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${N}"/></marker></defs>
<path d="M135 128 A50 50 0 1 1 122 94" fill="none" stroke="${N}" stroke-width="4" marker-end="url(#mc-relearn)"/>
<circle cx="50" cy="90" r="16" fill="${R}"/><text x="50" y="97" text-anchor="middle" style="font-size:18px;font-weight:800;fill:${ON}">×</text>
<circle cx="85" cy="128" r="22" fill="${G}"/><text x="85" y="137" text-anchor="middle" style="font-size:24px;font-weight:800;fill:${ON}">✓</text>
<text x="85" y="210" text-anchor="middle" style="font-size:14px;font-weight:700">できるまで</text>`,
  interleave: `<text x="18" y="84" style="font-size:13px;fill:${MUT}">まとめて</text>
${['A','A','A','B','B','C'].map((k,i)=>box(18+i*23,92,k)).join('')}
<text x="18" y="160" style="font-size:13px;fill:${MUT};font-weight:700">まぜて</text>
${['A','C','B','A','C','B'].map((k,i)=>box(18+i*23,168,k)).join('')}`,
  produce: `<rect x="22" y="66" width="126" height="30" rx="8" fill="${SURF}" stroke="${S}"/><rect x="22" y="104" width="126" height="30" rx="8" fill="${SURF}" stroke="${S}"/>
<path d="M18 78 L152 122" stroke="${R}" stroke-width="3"/>
<rect x="22" y="152" width="126" height="40" rx="8" fill="${SURF}" stroke="${N}" stroke-width="3"/><path d="M40 162 v20" stroke="${N}" stroke-width="3"/>
<path d="M118 196 l22 -40 8 4 -22 40 -10 4z" fill="${Y}" stroke="${N}" stroke-width="2"/>
<path d="M30 214 q10 -10 20 0 t20 0 t20 0" fill="none" stroke="${N}" stroke-width="2"/><text x="100" y="220" style="font-size:13px">声に出す</text>`,
  feedback: `<circle cx="52" cy="110" r="26" fill="${R}"/><text x="52" y="120" text-anchor="middle" style="font-size:28px;font-weight:800;fill:${ON}">×</text>
<path d="M82 110 h18" stroke="${N}" stroke-width="4"/><path d="M96 102 l8 8 -8 8" fill="none" stroke="${N}" stroke-width="4"/>
<circle cx="130" cy="110" r="26" fill="${G}"/><text x="130" y="120" text-anchor="middle" style="font-size:28px;font-weight:800;fill:${ON}">✓</text>
<rect x="30" y="160" width="110" height="44" rx="10" fill="${SURF}" stroke="${N}" stroke-width="2"/><path d="M42 192 L64 172 L84 184 L104 168 L128 178" fill="none" stroke="${Y}" stroke-width="4"/>
<text x="85" y="226" text-anchor="middle" style="font-size:13px">すぐに図で</text>`,
  errex: `<rect x="22" y="72" width="126" height="120" rx="10" fill="${SURF}" stroke="${N}" stroke-width="2"/>
<text x="34" y="104" style="font-size:16px;font-weight:700">x + 5 = 12</text><text x="34" y="138" style="font-size:16px;font-weight:700">x = 12 + 5</text>
<path d="M32 132 h104" stroke="${R}" stroke-width="2" opacity=".8"/><text x="34" y="172" style="font-size:16px;font-weight:700;fill:${G}">x = 12 − 5</text>
<circle cx="126" cy="196" r="20" fill="none" stroke="${N}" stroke-width="4"/><path d="M140 210 l14 14" stroke="${N}" stroke-width="6" stroke-linecap="round"/>`,
  hyper: `<path d="M30 150 A55 55 0 0 1 140 150" fill="none" stroke="${LINE}" stroke-width="14"/><path d="M110 104 A55 55 0 0 1 140 150" fill="none" stroke="${Y}" stroke-width="14"/>
<path d="M85 150 L124 112" stroke="${N}" stroke-width="4" stroke-linecap="round"/><circle cx="85" cy="150" r="6" fill="${N}"/>
<text x="85" y="88" text-anchor="middle" style="font-size:13px;font-weight:700">自信あり</text>
<circle cx="85" cy="196" r="20" fill="${R}"/><text x="85" y="204" text-anchor="middle" style="font-size:20px;font-weight:800;fill:${ON}">×</text>
<text x="120" y="208" style="font-size:22px;font-weight:800;fill:${Y}">★</text>`,
  dual: `<rect x="20" y="78" width="60" height="70" rx="8" fill="${SURF}" stroke="${N}" stroke-width="2"/><path d="M30 96h40M30 110h40M30 124h28" stroke="${S}" stroke-width="4" stroke-linecap="round"/>
<text x="92" y="122" text-anchor="middle" style="font-size:24px;font-weight:800">+</text>
<rect x="104" y="78" width="50" height="70" rx="8" fill="${SURF}" stroke="${N}" stroke-width="2"/><path d="M110 128 L122 104 L134 118 L148 92" fill="none" stroke="${Y}" stroke-width="4"/>
<path d="M85 160 v18" stroke="${N}" stroke-width="3"/><path d="M78 172 l7 9 7-9" fill="none" stroke="${N}" stroke-width="3"/>
<circle cx="85" cy="208" r="18" fill="${Y}"/><text x="85" y="215" text-anchor="middle" style="font-size:20px;font-weight:800;fill:${ONA}">!</text>`,
  fading: `${[0,1,2].map(i=>`<rect x="${20+i*46}" y="78" width="38" height="120" rx="8" fill="${SURF}" stroke="${N}" stroke-width="2"/>`+[0,1,2,3].map(j=>j<4-i-(i?1:0)?`<rect x="${27+i*46}" y="${90+j*26}" width="24" height="14" rx="4" fill="${Y}"/>`:`<rect x="${27+i*46}" y="${90+j*26}" width="24" height="14" rx="4" fill="none" stroke="${S}" stroke-dasharray="3 3"/>`).join('')).join('')}
<text x="39" y="220" text-anchor="middle" style="font-size:12px">お手本</text><text x="85" y="220" text-anchor="middle" style="font-size:12px">ヒント</text><text x="131" y="220" text-anchor="middle" style="font-size:12px">自力</text>`,
  difficulty: `<path d="M24 160 A61 61 0 0 1 146 160" fill="none" stroke="${LINE}" stroke-width="16"/>
<path d="M108 109 A61 61 0 0 1 134 128" fill="none" stroke="${G}" stroke-width="16"/>
<path d="M85 160 L118 120" stroke="${N}" stroke-width="4" stroke-linecap="round"/><circle cx="85" cy="160" r="6" fill="${N}"/>
<text x="24" y="186" style="font-size:12px;fill:${MUT}">むずかしい</text><text x="146" y="186" text-anchor="end" style="font-size:12px;fill:${MUT}">かんたん</text>
<text x="85" y="216" text-anchor="middle" style="font-size:15px;font-weight:700;fill:${G}">正答率 8割前後</text>`,
  utility: `<rect x="20" y="96" width="50" height="62" rx="6" fill="${SURF}" stroke="${N}" stroke-width="2"/><path d="M45 96 v62" stroke="${N}" stroke-width="2"/>
<text x="45" y="178" text-anchor="middle" style="font-size:12px">教科書</text>
<path d="M76 127 h18" stroke="${N}" stroke-width="3" stroke-dasharray="4 3"/><path d="M90 120 l7 7 -7 7" fill="none" stroke="${N}" stroke-width="3"/>
<circle cx="125" cy="127" r="28" fill="${SURF}" stroke="${N}" stroke-width="2"/><path d="M99 127 h52 M125 99 q-16 28 0 56 q16 -28 0 -56" fill="none" stroke="${G}" stroke-width="2"/>
<text x="125" y="178" text-anchor="middle" style="font-size:12px">くらし</text>`,
  plan: `<rect x="34" y="80" width="102" height="96" rx="10" fill="${SURF}" stroke="${N}" stroke-width="2"/><rect x="34" y="80" width="102" height="24" rx="10" fill="${N}"/><rect x="34" y="94" width="102" height="10" fill="${N}"/>
<text x="85" y="146" text-anchor="middle" style="font-size:26px;font-weight:800">19:00</text>
<circle cx="132" cy="176" r="16" fill="${G}"/><text x="132" y="183" text-anchor="middle" style="font-size:16px;font-weight:800;fill:${ON}">✓</text>
<text x="85" y="216" text-anchor="middle" style="font-size:13px">いつ・どこで</text>`,
  growth: `<path d="M20 196 H150" stroke="${S}" stroke-width="2"/>
<ellipse cx="38" cy="190" rx="9" ry="6" fill="var(--p-world-5)"/>
<path d="M85 196 V170" stroke="${G}" stroke-width="3"/><path d="M85 178 q-12 -4 -14 -14 q12 2 14 14z M85 174 q12 -4 14 -14 q-12 2 -14 14z" fill="${G}"/>
<path d="M132 196 V110" stroke="${G}" stroke-width="4"/><path d="M132 160 q-22 -6 -24 -24 q20 4 24 24z M132 140 q22 -6 24 -24 q-20 4 -24 24z M132 118 q-16 -6 -16 -22 q16 6 16 22z" fill="${G}"/>
<path d="M50 150 q30 -40 70 -60" fill="none" stroke="${Y}" stroke-width="3" stroke-dasharray="5 5"/>`,
  game: `<rect x="22" y="84" width="126" height="22" rx="11" fill="${LINE}"/><rect x="22" y="84" width="84" height="22" rx="11" fill="${Y}"/><text x="30" y="100" style="font-size:13px;font-weight:800">XP</text>
<path d="M60 128 h50 v26 q0 26 -25 26 q-25 0 -25 -26z" fill="${Y}" stroke="${N}" stroke-width="2"/><path d="M60 136 h-12 q0 18 14 20 M110 136 h12 q0 18 -14 20" fill="none" stroke="${N}" stroke-width="2"/>
<rect x="74" y="180" width="22" height="10" fill="${N}"/><rect x="64" y="190" width="42" height="10" rx="3" fill="${N}"/>
<text x="140" y="140" style="font-size:20px;fill:${Y}">★</text><text x="20" y="150" style="font-size:16px;fill:${Y}">★</text>`,
};
function box(x, y, k) { const col = { A: N, B: Y, C: G }[k]; return `<rect x="${x}" y="${y}" width="20" height="28" rx="5" fill="${col}"/><text x="${x + 10}" y="${y + 19}" text-anchor="middle" style="font-size:12px;font-weight:800;fill:${k === 'B' ? ONA : ON}">${k}</text>`; }

const CARDS = [
  { id: 'recall', cat: 'mem', title: '想起練習', sub: 'テスト効果', big: true, what: ['見直すより、自分で', '思い出すほうが残る'], dopa: ['すべてを「問題に答える」', '形で練習する'], src: 'Dunlosky ら 2013' },
  { id: 'spaced', cat: 'mem', title: '間隔反復', sub: '分散学習', big: true, what: ['忘れかけた頃に', 'もう一度思い出す'], dopa: ['今日のクエストが', 'ちょうどいい日に出し直す'], src: 'Cepeda ら 2006・Dunlosky ら 2013' },
  { id: 'relearn', cat: 'mem', title: '成功するまで再学習', sub: '', what: ['正解できるまで解き直し、', '日を変えてくり返す'], dopa: ['まちがえた問題は少しあとで', 'もう一度、翌日以降も'], src: 'Rawson & Dunlosky 2011, 2022' },
  { id: 'interleave', cat: 'mem', title: 'インターリーブ', sub: '交互練習', what: ['単元をまぜて解くと、', '解き方を選ぶ力がつく'], dopa: ['今日のクエストと今日の5分は', '単元やテーマをまぜて出す'], src: 'Rohrer ら 2020' },
  { id: 'produce', cat: 'mem', title: '自分で書く', sub: '再生', what: ['選ぶより、自分で書いて', '答えるほうが覚える'], dopa: ['覚えてきた短い用語は', '選択肢を消して入力'], src: 'Kang ら 2007・Butler & Roediger 2007' },
  { id: 'feedback', cat: 'err', title: 'すぐに正す', sub: '即時フィードバック', what: ['まちがいはその場で', '正しい答えにおきかえる'], dopa: ['正解しても間違えても、', '理由をその場で表示'], src: 'Butler & Roediger 2008・Butler ら 2008' },
  { id: 'errex', cat: 'err', title: 'まちがいから学ぶ', sub: '', what: ['なぜちがうのかがわかると', '同じミスをしにくい'], dopa: ['選んだ誤答のどこがちがうかを', '最初に表示'], src: 'Metcalfe 2017' },
  { id: 'hyper', cat: 'err', title: '自信ありのミス', sub: 'ハイパーコレクション', what: ['自信があったのに外すと、', '正解が強く記憶に残る'], dopa: ['答える前に「自信は？」、', '自信ありのミスは翌日も'], src: 'Butterfield & Metcalfe 2001' },
  { id: 'dual', cat: 'und', title: 'ことばと図', sub: '二重符号化', what: ['説明と図をいっしょに', '見るとわかりやすい'], dopa: ['全単元に図、', '図を見て答える問題'], src: 'Mayer 2009' },
  { id: 'fading', cat: 'und', title: '例題から学ぶ', sub: '例題効果', what: ['はじめは解き方の手本を', '見てから解く'], dopa: ['単元ごとの30秒レッスン', '（要点・例題・図）'], src: 'Sweller & Cooper 1985・Atkinson ら 2000' },
  { id: 'difficulty', cat: 'mot', title: 'ちょうどいい難しさ', sub: '望ましい困難', what: ['少し手ごたえがあるほうが', '記憶に残る'], dopa: ['正答率に合わせて', '新しい問題と復習の量を調整'], src: 'Bjork & Bjork 2011・Wilson ら 2019' },
  { id: 'utility', cat: 'mot', title: '何に使えるか', sub: '有用性の気づき', what: ['仕事や暮らしとのつながりに', '気づくとやる気が続く'], dopa: ['ワールドごとの', '「どこで使う？」'], src: 'Hulleman & Harackiewicz 2009' },
  { id: 'plan', cat: 'mot', title: 'いつやるか決める', sub: '実行意図', what: ['「いつ・どこで」を先に', '決めると実行しやすい'], dopa: ['「いつやる？」の約束'], src: 'Gollwitzer & Sheeran 2006' },
  { id: 'growth', cat: 'mot', title: 'のびると知る', sub: 'グロースマインドセット', what: ['能力は練習でのびる、と', '知ると挑戦しやすい'], dopa: ['間違いのあった日の', '終わりのひとこと'], src: 'Yeager ら 2019・Sisk ら 2018（効果は小さめ）' },
  { id: 'game', cat: 'mot', title: 'ゲームのしかけ', sub: 'ゲーミフィケーション', what: ['レベルや達成の記録で', '続けやすくなる'], dopa: ['レベルと称号、連続日数、', 'ミッション、まとめ問題'], src: 'Sailer & Homner 2020（効果は小〜中）' },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// 縦長（絵が上、文字が下）。白とグレーの平らな見た目：角丸は小さめ、色は帯と細い線だけ
export function card(k) {
  const c = CAT[k.cat], W = 400, H = 496;
  const label = `${k.title}${k.sub ? `（${k.sub}）` : ''}：${k.what.join('')}。このアプリでは、${k.dopa.join('')}。根拠：${k.src}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" fill="${N}" style="font-family:var(--font-body)">
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="${SURF}" stroke="${LINE}" stroke-width="2"/>
<path d="M1 11 Q1 1 11 1 H${W - 11} Q${W - 1} 1 ${W - 1} 11 V200 H1z" fill="${c.c}" fill-opacity=".1"/>
<rect x="1" y="1" width="6" height="199" fill="${c.c}"/>
<text x="22" y="32" style="font-size:13px;font-weight:700;fill:${c.c}">${c.name}</text>
${k.big ? `<rect x="${W - 86}" y="16" width="68" height="24" rx="4" fill="none" stroke="${Y}" stroke-width="2"/><text x="${W - 52}" y="33" text-anchor="middle" style="font-size:13px;font-weight:700;fill:var(--color-text-accent)">効果大</text>` : ''}
<g transform="translate(115,-34)">${ART[k.id]}</g>
<path d="M1 200 H${W - 1}" stroke="${LINE}" stroke-width="2"/>
<text x="24" y="246" style="font-size:27px;font-weight:700;font-family:var(--font-heading)">${esc(k.title)}</text>
${k.sub ? `<text x="24" y="272" style="font-size:14px;fill:${MUT}">${esc(k.sub)}</text>` : ''}
${k.what.map((l, i) => `<text x="24" y="${312 + i * 29}" style="font-size:20px">${esc(l)}</text>`).join('')}
<path d="M24 366 H48" stroke="${c.c}" stroke-width="3"/><text x="56" y="371" style="font-size:13px;font-weight:700;fill:${c.c}">このアプリでは</text>
${k.dopa.map((l, i) => `<text x="24" y="${410 + i * 28}" style="font-size:19px;font-weight:700">${esc(l)}</text>`).join('')}
<text x="${W - 18}" y="${H - 14}" text-anchor="end" style="font-size:12px;fill:${MUT}">${esc(k.src)}</text>
</svg>`;
}
export { CARDS, CAT };

// node scripts/method-cards.mjs → docs/img/methods/<id>.svg（docs/learning-science.md 用）
// 画像として開くと CSS の変数が使えないので、tokens.css のライトモードの値に置きかえて書き出す
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { mkdirSync, writeFileSync } = await import('node:fs');
  const T = readFileSync(new URL('../src/engine/tokens.css', import.meta.url), 'utf8');
  const defs = {};
  for (const m of T.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)) defs[m[1]] = m[2].trim();
  const res = (v, d = 0) => {
    v = v.trim(); if (d > 10) return v;
    const ld = /^light-dark\((.*)\)$/.exec(v);
    if (ld) { let k = 0, i = 0; const x = ld[1]; for (; i < x.length; i++) { if (x[i] === '(') k++; else if (x[i] === ')') k--; else if (x[i] === ',' && !k) break; } return res(x.slice(0, i), d + 1); }
    return v.replace(/var\((--[a-z0-9-]+)\)/g, (_, n) => res(defs[n] || '', d + 1));
  };
  mkdirSync('docs/img/methods', { recursive: true });
  for (const k of CARDS) {
    const svg = card(k).replace(/var\((--[a-z0-9-]+)\)/g, (m) => res(m).replace(/"/g, "'"))
      .replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 496"', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 496" width="400" height="496"');
    writeFileSync(`docs/img/methods/${k.id}.svg`, svg + '\n');
  }
  console.log(`docs/img/methods/ に ${CARDS.length} 枚`);
}
