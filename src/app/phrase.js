// 文節の切れ目に、見えない改行位置（U+200B）を入れる。単語の途中で行が変わらず、読みやすくなる
// iPhone の Safari は word-break: auto-phrase に対応していないので、画面に出す文字すべてに自分で入れる
import { model } from './budoux-ja.js';

export const ZW = '\u200b', WJ = '\u2060';
const F = Object.fromEntries(Object.entries(model).map(([k, v]) => [k, new Map(Object.entries(v))]));
const BASE = -Object.values(F).reduce((a, m) => { for (const x of m.values()) a += x; return a; }, 0);
const OPEN = '（「『【［(〔《〈“‘', JOIN = '）)」』】×÷＋＝〜', CLOSE = '）」』】］)〕》〉”’、。，．・：；？！?!…‥ー々〜～%％';

// モデルが途中で切ってしまう言葉。この中では切らない
const WHOLE = /円です|わるくなった|よくなった|ふたつめ|ひとつめ|さが[すしせ]|くらい|いくら|びやす[くい]|中東|利用可能性?|(?:結果|帰結)主義|一体化|行方不明|全[会員]一致|一日中|電気自動車|私的使用|一国二制度|(?:成年|任意|法定)?後見(?:監督人|制度|人)?|最近接領域|一方向性?|一方通行|間違|間隔|喫煙|禁煙|体制|後継者|分析|部分|日分|可能性|整合性|秘匿性|結晶性|対象|機関投資家|大手銀行|後半|年中|後楽園|後払い|空売り|空振り|見比べ|後知恵|後頭葉|相関係数|利害関係者|関係図|全部|主義|一夜漬け|取引業|決済手段等|結合度|同時多発テロ|非同盟運動|第[一二三四]次大戦|仲間外れ|自分自身|一字一句|観測可能|説明可能|認知行動療法|身体活動|関数呼び出し|明るい|騒がしい|しくみ|手がかり|救い主|まちが|まちがい|ちが[いうっえ]|ゆが[めみん]|みなさ|しがち|急がず|少なす|なぜなぜ|どうふる|くすり|あたたか|どおり|独り占め|など|その場|くり返|切り戻|なりがち|でした|やすい|受け止|確かめ|光施設|再エネ|わかった気|[0-9数何](?:か国|か月|ヶ月)/g;

const LONG = 10, KATA = /[ァ-ヺー]/, KANJI = /[一-龥々]/, HIRA = /[ぁ-ん]/;
// 長いカタカナ語の中で、切ってもよい部品
const PART = /アーキテクチャ|アプリケーション|アルゴリズム|インジェクション|インターフェース|エンジニアリング|エンジニア|オーナー|カウンター|キャッシュ|クリーム|コンテキスト|サービス|システム|シミュレーション|スキーマ|セキュリティ|センター|ソフトウェア|ゾンビ|データ|テスト|デザイン|トークン|トップ|ハッシュ|パターン|パラドックス|ヒューリスティック|フィッシング|フィードバック|フレームワーク|プログラミング|プロダクト|プロトコル|プロンプト|ベンチマーク|マーケティング|マイクロ|マスター|マネジメント|マネジャー|モデル|ユーザー|ランサムウェア|リーダーシップ|リスト|レビュー|ワード/g;
/** 印を入れる位置と、印（ZW は行を変えてよい、WJ は変えない） @param {string} text @returns {[number, string][]} */
function cuts(text) {
  const c = text, n = c.length, at = [], no = new Uint8Array(n + 1), score = new Float64Array(n + 1).fill(-Infinity);
  for (const m of text.matchAll(WHOLE)) no.fill(1, m.index + 1, m.index + m[0].length);
  for (let i = 1; i < n; i++) {
    const p = c[i - 1], q = c[i];
    // かっこの内側の端、句読点の前、空白のとなり、英数字どうしの間、絵文字の途中では切らない
    if (no[i] || OPEN.includes(p) || CLOSE.includes(q) || q <= ' ' || p <= ' ' || (p < '\x7f' && q < '\x7f') || (q >= '\udc00' && q <= '\udfff')) continue;
    // 「…」と、（…）で のように、かっこや記号に続くひらがなは、ブラウザーが行を変えてしまうのでつなぐ
    if ((JOIN.includes(p) && q >= 'ぁ' && q <= 'ん') || (/[〜−＋]/.test(p) && q >= '0' && q <= '9')) { at.push([i, WJ]); continue; }
    if (p === '・' || OPEN.includes(q)) { at.push([i, ZW]); continue; }
    const g = (k, x) => F[k].get(x) || 0;
    let s = BASE + 2 * (g('UW3', p) + g('UW4', q) + g('BW2', p + q));
    if (i > 2) s += 2 * (g('UW1', c[i - 3]) + g('TW1', c[i - 3] + c[i - 2] + p));
    if (i > 1) s += 2 * (g('UW2', c[i - 2]) + g('BW1', c[i - 2] + p) + g('TW2', c[i - 2] + p + q));
    if (i + 1 < n) s += 2 * (g('UW5', c[i + 1]) + g('BW3', q + c[i + 1]) + g('TW3', p + q + c[i + 1]));
    if (i + 2 < n) s += 2 * (g('UW6', c[i + 2]) + g('TW4', q + c[i + 1] + c[i + 2]));
    score[i] = s; if (s > 0) at.push([i, ZW]);
  }
  // 長くつながった言葉は、せまい画面では1行に入らない。その中でいちばん切れ目らしいところでも行を変えてよいことにする
  const split = (a, b) => {
    if (b - a <= LONG) return;
    const part = new Set(); for (const m of c.slice(a, b).matchAll(PART)) part.add(a + m.index).add(a + m.index + m[0].length);
    // カタカナは部品の切れ目だけ、漢字は2文字ずつのまとまりだけ、数字と助詞の前では切らない
    const fit = i => {
      const p = c[i - 1], q = c[i];
      if (KATA.test(p) && KATA.test(q)) return part.has(i) ? 0 : -Infinity;
      if (/[0-9.,]/.test(p) || (HIRA.test(q) && !HIRA.test(p))) return -Infinity;
      if (KANJI.test(p)) { let l = i, r = i; while (l > a && KANJI.test(c[l - 1])) l--; while (r < b && KANJI.test(c[r])) r++; if (r > i ? (i - l) % 2 || r - i < 2 : i - l < 2) return -Infinity; }
      return score[i];
    };
    let k = 0; for (let i = a + 2; i <= b - 2; i++) if (fit(i) > (k ? fit(k) : -Infinity)) k = i;
    if (k) { at.push([k, ZW]); split(a, k); split(k, b); }
  };
  const ends = at.filter(x => x[1] === ZW).map(x => x[0]); let a = 0;
  for (const m of [...ends, n]) { split(a, m); a = m; }
  return at.sort((x, y) => x[0] - y[0]);
}
/** @param {string} text */
export function phrase(text) {
  let out = '', from = 0; for (const [i, mark] of cuts(text)) { out += text.slice(from, i) + mark; from = i; }
  return out + text.slice(from);
}

const INLINE = new Set(['SPAN', 'B', 'SMALL', 'A', 'MARK', 'I']), JA = /[\u3040-\u30ff\u4e00-\u9fff]/;
/** 画面の文字に改行位置を入れる。用語や検索の印で分かれた文字も、1つの文として切れ目を決める @param {Element} root */
export function phraseIn(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 ? (/^(svg|TEXTAREA|SCRIPT|STYLE)$/.test(n.nodeName) || n.lang === 'en' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT });
  let block = null, run = [];
  const flush = () => {
    const text = run.map(t => t.data).join('');
    if (JA.test(text) && !text.includes(ZW)) {
      const at = cuts(text); let j = 0, pos = 0;
      for (const t of run) {
        const s = t.data, end = pos + s.length; let out = '', from = 0;
        for (; j < at.length && at[j][0] < end; j++) { out += s.slice(from, at[j][0] - pos) + at[j][1]; from = at[j][0] - pos; }
        if (out) t.data = out + s.slice(from);
        pos = end;
      }
    }
    run = [];
  };
  for (let t; (t = walk.nextNode());) {
    let b = t.parentNode; while (b !== root && INLINE.has(b.nodeName)) b = b.parentNode;
    if (b !== block) { flush(); block = b; }
    run.push(t);
  }
  flush();
}
/** 画面が書きかわるたびに、描かれる前に改行位置を入れる @param {Element[]} roots */
export function watch(roots) {
  const o = new MutationObserver(list => {
    const seen = new Set();
    for (const m of list) { let e = m.target; while (INLINE.has(e.nodeName) && e.parentNode) e = e.parentNode; if (e.isConnected && !seen.has(e) && !e.closest('svg,[lang=en]')) { seen.add(e); phraseIn(e); } }
  });
  for (const r of roots) { phraseIn(r); o.observe(r, { childList: true, subtree: true }); }
}
