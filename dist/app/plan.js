// 今日の出題を組み立てる。画面にも保存場所にもさわらない（tests/plan.test.mjs で確かめる）
import { strength, LEARN } from './state.js';

/**
 * @typedef {{ t: 'lesson', u: string } | { t: 'q', c: string, k: 'review' | 'new' | 'again' | 'extra' }} Step
 * @typedef {{ themes: Record<string, { units: { id: string, cards: string[] }[] }>, has: (id: string) => boolean, long?: (id: string) => boolean }} Book 教材の目次（問題IDは「テーマ/番号」、単元IDは「テーマ/単元」）。has: いまもある問題か、long: 長い説明を読む問題か
 */

const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const themeOfCard = id => id.split('/')[0];

/** 学んでいるテーマ（新しい単元を出すもの） */
export const learning = state => Object.entries(state.themes).filter(([, v]) => v[0] === LEARN).sort((a, b) => a[1][1] - b[1][1]).map(([t]) => t);
/** 復習の時期が来た問題 */
export const dueCards = (state, day) => Object.keys(state.cards).filter(id => state.cards[id][3] <= day && state.themes[themeOfCard(id)]?.[0]);
const fresh1 = state => c => !state.cards[c];
/** そのテーマで、まだ解いていない問題が残っている単元（先頭が、次に学ぶ単元） */
export const unitsLeft = (state, book, theme) => (book.themes[theme]?.units || []).filter(u => u.cards.some(fresh1(state)));

/** 同じテーマが続かないように並べる */
export function interleave(ids, rnd = Math.random) {
  const by = {}; for (const id of shuffle(ids, rnd)) (by[themeOfCard(id)] ||= []).push(id);
  const out = []; let last = '';
  while (out.length < ids.length) {
    const t = Object.keys(by).filter(k => by[k].length).sort((a, b) => (a === last) - (b === last) || by[b].length - by[a].length)[0];
    out.push(by[t].shift()); last = t;
  }
  return out;
}

/**
 * 1回で新しく出す問題の数。復習がたまっていても2割は新しい問題にする。
 * 1日10問で1年続けたときを計算すると、復習が片づくまで新しい問題を止めるより、思い出せる問題が1.5倍に増える（scripts/simulate.mjs）
 */
export const newQuota = (n, due) => Math.max(Math.round(n * .2), n - due);


/** 復習がたまっている日に、前の日と同じ問題を出す数の上限。まちがえた問題ばかりが毎日くり返されないように、残りは次の日からに回す */
export const SAME = 2;
/** 前の日に解いた問題。「なぞる」は復習の日を変えないので、最後のセッションの記録も見る */
const yesterday = (state, day) => { const c = state.cur, last = new Set(c?.day === day - 1 ? (c.res || []).map(r => r[0]) : []); return id => state.cards[id][2] === day - 1 || last.has(id); };

/**
 * @param {{ state: import('./state.js').State, book: Book, day: number, n: number, only?: string, rnd?: () => number }} o n: 出す問題の数、only: このテーマだけから出す
 * @returns {{ steps: Step[], review: number, fresh: number, units: string[], left: number }}
 */
export function planToday({ state, book, day, n, only, rnd = Math.random }) {
  if (only) state = { ...state, themes: { [only]: [LEARN, 0] } };
  const done = id => state.cards[id]?.[2] === day;
  const due = dueCards(state, day).filter(id => book.has(id) && !done(id));
  // 新しい単元：前に新しい問題を出してから時間がたっているテーマから順に
  const lastNew = t => state.begun[t] ?? Math.max(-1, ...Object.entries(state.lessons).filter(([u]) => u.startsWith(t + '/')).map(([, d]) => d));
  const rota = learning(state).map(t => [t, lastNew(t)]).sort((a, b) => a[1] - b[1]).map(([t]) => unitsLeft(state, book, t));
  // 1単元から一度に出すのは7問まで（残りは次の日にまわし、間をあけて出す）。学ぶテーマが1つのときは10問まで
  const cap = rota.filter(us => us.length).length > 1 ? 7 : 10, blocks = [];
  let quota = newQuota(n, due.length);
  for (const u of [0, 1, 2, 3].flatMap(i => rota.map(us => us[i])).filter(Boolean)) {
    const left = u.cards.filter(fresh1(state)), cards = left.slice(0, Math.min(cap, quota));
    // 1〜2問だけのために、次の単元を始めない
    if (quota <= 0 || (blocks.length && cards.length < Math.min(3, left.length))) break;
    blocks.push({ u: u.id, cards, left }); quota -= cards.length;
  }
  // 残った1〜2問は、いまの単元に足して、決めた数にそろえる
  for (const b of blocks) { const more = b.left.slice(b.cards.length, b.cards.length + quota); b.cards.push(...more); quota -= more.length; }
  const fresh = blocks.reduce((a, b) => a + b.cards.length, 0);
  // 復習：入りきらない日は、まだ思い出せる見込みの高いものを先に（忘れきる前に間に合わせる）。前の日と同じ問題は SAME 問まで
  const room = Math.max(0, n - fresh);
  const pick = due.length > room ? limitSame(due.sort((a, b) => strength(state.cards[b], day) - strength(state.cards[a], day)), yesterday(state, day), SAME).slice(0, room) : due;
  let rev = interleave(pick, rnd).map(c => ({ t: 'q', c, k: 'review' }));
  // どちらも足りないときは、いちばん忘れかけている問題を先に復習する
  if (rev.length + fresh < Math.min(n, 5)) {
    const more = Object.keys(state.cards).filter(id => !done(id) && !pick.includes(id) && state.themes[themeOfCard(id)]?.[0] && book.has(id)).sort((a, b) => strength(state.cards[a], day) - strength(state.cards[b], day)).slice(0, n - rev.length - fresh);
    rev = rev.concat(interleave(more, rnd).map(c => ({ t: 'q', c, k: 'extra' })));
  }
  // 復習で頭を温めてから、新しい単元（要点 → 問題）、残りの復習、の順に
  const steps = [], chunk = blocks.length ? Math.ceil(rev.length / (blocks.length + 1)) : rev.length, head = blocks.length ? Math.min(3, chunk) : rev.length;
  steps.push(...rev.splice(0, head));
  for (const b of blocks) {
    if (!state.lessons[b.u]) steps.push({ t: 'lesson', u: b.u });
    steps.push(...b.cards.map(c => ({ t: 'q', c, k: 'new' })), ...rev.splice(0, chunk));
  }
  steps.push(...rev);
  const review = steps.filter(s => s.t === 'q' && s.k !== 'new').length;
  return { steps, review, fresh, units: blocks.map(b => b.u), left: Math.max(0, due.length - pick.length) };
}

/** 前の日と同じ問題は max 問だけ先に出し、残りはいちばん後ろへまわす */
function limitSame(ids, same, max) {
  const again = ids.filter(same), rest = ids.filter(id => !same(id));
  return [...again.slice(0, max), ...rest, ...again.slice(max)];
}

/** 疲れた日に出す問題の数 */
export const TIRED = 4;
/**
 * 疲れた日の分：一度学んだ問題を、少しだけ思い出す。新しい単元と、長い説明を読む問題は出さない。
 * 復習の時期が来たもののうち、まだ思い出せる見込みの高いものから選ぶ。足りなければ、忘れかけている順に足す。
 * 前の日と同じ問題は、ほかに出せる問題があるうちは、復習の時期が来た1問までにする
 * @returns {Step[]}
 */
export function planTired({ state, book, day, n = TIRED, rnd = Math.random }) {
  const { p, due, same, pool } = learned(state, book, day);
  const ready = pool.filter(due).sort((a, b) => p(b) - p(a)), more = pool.filter(id => !due(id)).sort((a, b) => p(a) - p(b)), again = ready.filter(same).slice(0, n > 1 ? 1 : 0);
  const pick = [...again, ...limitSame([...ready, ...more].filter(id => !again.includes(id)), same, 0)].slice(0, n);
  return interleave(pick, rnd).map(c => ({ t: 'q', c, k: due(c) ? 'review' : 'extra' }));
}
/** 疲れた日に出してよい問題（学んだもののうち、長い説明を読まず、今日まだ解いていないもの） */
function learned(state, book, day) {
  const p = id => strength(state.cards[id], day), due = id => state.cards[id][3] <= day;
  return { p, due, same: yesterday(state, day), pool: Object.keys(state.cards).filter(id => state.themes[themeOfCard(id)]?.[0] && book.has(id) && !book.long?.(id) && state.cards[id][2] !== day) };
}
/** 「なぞる」で出す問題の数（要点を読む分、少なくする） */
export const TRACE = 3;
/**
 * なぞる：前に学んだ単元を1つ選び、要点を見返してから、その単元の問題を解く。
 * 前の日と同じ問題が少ない単元から。同じなら、復習の時期が来た問題が多い単元、忘れかけている単元の順に
 * @returns {Step[]}
 */
export function planTrace({ state, book, day, n = TRACE }) {
  const { p, due, same, pool } = learned(state, book, day), ok = new Set(pool);
  const units = [...new Set(pool.map(themeOfCard))].flatMap(t => book.themes[t].units).map(u => {
    const ids = u.cards.filter(c => ok.has(c)).sort((a, b) => same(a) - same(b) || due(b) - due(a) || p(a) - p(b)).slice(0, n);
    return { u: u.id, ids, due: ids.filter(due).length, same: ids.filter(same).length, mean: ids.reduce((a, c) => a + p(c), 0) / ids.length };
  }).filter(x => x.ids.length).sort((a, b) => a.same - b.same || b.due - a.due || b.ids.length - a.ids.length || a.mean - b.mean);
  return units.length ? [{ t: 'lesson', u: units[0].u }, ...units[0].ids.map(c => ({ t: 'q', c, k: due(c) ? 'review' : 'extra' }))] : [];
}

/** 単元の練習：要点 → 復習の時期が来たもの → まだの問題 → 残り（忘れかけている順） */
export function planUnit({ state, unit, day, n = 10, lesson = true }) {
  const rank = c => { const k = state.cards[c]; return !k ? 1 : k[3] <= day ? 0 : 2 + strength(k, day); };
  const ids = unit.cards.slice().sort((a, b) => rank(a) - rank(b)).slice(0, n).sort((a, b) => unit.cards.indexOf(a) - unit.cards.indexOf(b));
  return [...(lesson ? [{ t: 'lesson', u: unit.id }] : []), ...ids.map(c => ({ t: 'q', c, k: state.cards[c] ? (state.cards[c][3] <= day ? 'review' : 'extra') : 'new' }))];
}

/** まとめテスト：章の全単元から、かたよらないように選ぶ */
export function planTest({ units, n = 10, rnd = Math.random }) {
  const pools = units.map(u => shuffle(u.cards, rnd)), out = [];
  while (out.length < n && pools.some(p => p.length)) for (const p of pools) if (p.length && out.length < n) out.push(p.pop());
  return shuffle(out, rnd).map(c => ({ t: 'q', c, k: 'extra' }));
}

/** つまずいている問題：3回以上忘れたもの */
export const stuck = state => Object.entries(state.cards).filter(([id, c]) => c[5] >= 3 && c[0] < 21 && state.themes[themeOfCard(id)]?.[0]).sort((a, b) => b[1][5] - a[1][5]).map(([id]) => id);
