import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const json = p => JSON.parse(read(p));

// content/ の下にある course.json を持つフォルダがコース（chu1, chu2, chu3, juken …）
export function courses() {
  const dir = join(ROOT, 'content');
  return readdirSync(dir, { withFileTypes: true })
    .filter(d => d.isDirectory() && existsSync(join(dir, d.name, 'course.json')))
    .map(d => ({ id: d.name, ...json(`content/${d.name}/course.json`) }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export function subjectConfig(course, subject) {
  return json(`content/${course}/${subject}/config.json`);
}

// 教科の問題データ部分の JavaScript（core + generators + banks + ワールド構成）
export function subjectScript(course, subject) {
  const base = `content/${course}/${subject}`;
  const cfg = subjectConfig(course, subject);
  const gen = existsSync(join(ROOT, base, 'generators.js')) ? read(`${base}/generators.js`) : '';
  // include：ほかのコースの図解などを共有する（例 "chu1/science/visuals.js"）
  const inc = (cfg.include || []).map(p => read(`content/${p}`)).join('\n');
  const vis = inc + '\n' + (existsSync(join(ROOT, base, 'visuals.js')) ? read(`${base}/visuals.js`) : '');
  // modules：ほかの学年の問題（generators・lessons など）を関数で包んで読みこむ（ブロックだと function 宣言が外へもれるため）。
  // 名前の衝突を避け、スキルIDに接頭辞（例 c1-）を付ける。高校受験の総復習で使う
  const bankCall = (dir, b) => `bank(${JSON.stringify(b.id)},${JSON.stringify(b.name)},${JSON.stringify(read(`content/${dir}/banks/${b.id}.txt`))},${JSON.stringify(b.lead || '')},${JSON.stringify(b.era ? { era: b.era } : {})});`;
  const modJs = m => {
    const bk = m.banksFrom ? (json(`content/${m.banksFrom}/config.json`).banks || []).map(b => bankCall(m.banksFrom, b)).join('\n') : '';
    const gen = m.files.map(f => read(`content/${f}`)).join('\n');
    const les = (m.lessons || []).map(f => read(`content/${f}`)).join('\n');
    const ex = topNames(gen).filter(n => !RESERVED.has(n)).map(n => `${JSON.stringify(n)}:typeof ${n}!=='undefined'?${n}:void 0`).join(',');
    // 名前の公開は generators の直後（lessons や図解が別ファイルの関数を使うため）
    return `__snap();(()=>{const SK=__px(${JSON.stringify(m.prefix)});\n${gen}\n;__ex({${ex}});\n${bk}\n${les}\n})();__pre(${JSON.stringify(m.prefix)});`;
  };
  // after：その教科の問題のあとに読みこむ（下の学年の「土台」。教科自身の名前を先に作っておくため）
  const mods = (cfg.modules || []).filter(m => !m.after).map(modJs).join('\n');
  const modsAfter = (cfg.modules || []).filter(m => m.after).map(modJs).join('\n');
  const modHelp = cfg.modules ? "const __px=p=>new Proxy(SK,{get:(t,k)=>t[p+'-'+k]??t[k],set:(t,k,v)=>{t[k]=v;return true}});const __ex=o=>{for(const k in o)if(o[k]!==undefined&&!(k in globalThis))globalThis[k]=o[k]};" + "let __S0;const __snap=()=>{__S0=new Map(Object.entries(SK))};const __pre=p=>{for(const k of Object.keys(SK))if(!__S0.has(k)||__S0.get(k)!==SK[k]){const s=SK[k],n=p+'-'+k;if(__S0.has(k))SK[k]=__S0.get(k);else delete SK[k];if(s.keys)s.keys=s.keys.map(x=>n+x.slice(k.length));SK[n]=s}};" : '';
  const les = existsSync(join(ROOT, base, 'lessons.js')) ? read(`${base}/lessons.js`) : '';
  const banks = (cfg.banks || []).map(b => {
    const opt = b.era ? { era: b.era } : {};
    return `bank(${JSON.stringify(b.id)},${JSON.stringify(b.name)},${JSON.stringify(read(`${base}/banks/${b.id}.txt`))},${JSON.stringify(b.lead || '')},${JSON.stringify(opt)});`;
  }).join('\n');
  return [
    read('src/engine/core.js'),
    read('src/engine/viz.js'),
    read('src/engine/monsters.js'),
    vis,
    modHelp,
    mods,
    gen,
    banks,
    les,
    modsAfter,
    existsSync(join(ROOT, `content/shorts/${subject}.js`)) ? read(`content/shorts/${subject}.js`) : '',
    `const CONFIG=${JSON.stringify({ storageKey: cfg.storageKey, titles: cfg.titles, dailyGoal: cfg.dailyGoal || 15, speech: !!cfg.speech, exam: !!cfg.exam, pre: cfg.pre || {}, diag: cfg.diag || [], ...natureOf(subject, cfg.name, course) })};`,
    // 用語ガイド（content/<コース>/<教科>/glossary.json：[[用語, 説明], …]）。なければ空
    `const GLOSS=${JSON.stringify(existsSync(join(ROOT, base, 'glossary.json')) ? json(`${base}/glossary.json`) : [])};`,
    `const W=${JSON.stringify(withWhy(course, subject, cfg.worlds))};`,
    'const ALL=W.flatMap(w=>w.sk);const colOf=id=>W.find(w=>w.sk.includes(id)).col;',
  ].join('\n');
}

export function buildSubject(course, subject) {
  const c = courses().find(x => x.id === course);
  const cfg = subjectConfig(course, subject);
  const script = subjectScript(course, subject) + '\n//--UI--\n' + read('src/engine/game.js').replace('//@SHORTS@', read('src/engine/shorts.js')).replace('//@NAV@', read('src/engine/nav.js'));
  const vars = {
    SUBJECT: cfg.name, COURSE: c.name, COURSE_SHORT: c.short, TAGLINE: cfg.tagline,
    BG: cfg.background, MATH_SIZE: cfg.mathSize, STYLE: read('src/engine/tokens.css') + '\n' + read('src/engine/style.css'), SCRIPT: script,
  };
  return read('src/engine/template.html').replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in vars)) throw new Error(`template: unknown {{${k}}}`);
    return vars[k];
  });
}

// 入口ページ：公開中のコース（content/）と準備中のコース（site/plan.json）を並べる
export function buildPortal() {
  const live = courses().map(c => ({
    id: c.id, name: c.name, order: c.order ?? 99,
    subjects: c.subjects.map(s => {
      const cfg = subjectConfig(c.id, s);
      return { id: s, name: cfg.name, tagline: cfg.tagline, bg: cfg.background, key: cfg.storageKey };
    }),
  }));
  const planned = json('site/plan.json').filter(p => !live.some(c => c.id === p.id)).map(p => ({ ...p, subjects: [] }));
  const data = { courses: [...live, ...planned].sort((a, b) => a.order - b.order) };
  const vars = { DATA: JSON.stringify(data), ENGINE: read('src/engine/core.js') + read('src/engine/monsters.js'), TOKENS: read('src/engine/tokens.css') };
  return read('site/index.html').replace(/\{\{(DATA|ENGINE|TOKENS)\}\}/g, (_, k) => vars[k]);
}

const RESERVED = new Set(['true', 'false', 'null', 'undefined', 'this', 'new', 'return', 'typeof']);
// ブロックの一番外側で宣言された名前（const/let/function）を拾う（modules で外へ公開するため）
export function topNames(src) {
  const out = new Set(); let d = 0, i = 0, q = null;
  const re = /^(?:const|let|var|function\*?|class)\s+/;
  while (i < src.length) {
    const c = src[i];
    if (q) { if (c === '\\') { i += 2; continue; } if (c === q) q = null; else if (q === '`' && c === '$' && src[i + 1] === '{') { /* テンプレート内の式は浅く扱う */ } i++; continue; }
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; i++; continue; }
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
    if (d === 0 && (i === 0 || /[\s;]/.test(src[i - 1]))) {
      const m = re.exec(src.slice(i, i + 20));
      if (m) {
        const isDecl = !m[0].startsWith('function') && !m[0].startsWith('class');
        let j = i + m[0].length; const n = /^[A-Za-z_$][\w$]*/.exec(src.slice(j)); if (n) out.add(n[0]);
        if (isDecl) { // const a=..., b=... の2つ目以降
          let k = j, dd = 0, qq = null;
          for (; k < src.length; k++) { const ch = src[k];
            if (qq) { if (ch === '\\') { k++; continue; } if (ch === qq) qq = null; continue; }
            if (ch === '"' || ch === "'" || ch === '`') { qq = ch; continue; }
            if ('([{'.includes(ch)) dd++; else if (')]}'.includes(ch)) dd--;
            else if (dd === 0 && (ch === ';' || ch === '\n')) break;
            else if (dd === 0 && ch === ',') { const n2 = /^\s*([A-Za-z_$][\w$]*)\s*=/.exec(src.slice(k + 1)); if (n2) out.add(n2[1]); }
          }
        }
      }
    }
    i++;
  }
  return [...out];
}

// content/<course>/why.json：ワールドごとの「どこで使う？」{ 教科: { ワールドID: [見出し, 説明, [選択肢…]] } }
function withWhy(course, subject, worlds) {
  const p = `content/${course}/why.json`;
  if (!existsSync(join(ROOT, p))) return worlds;
  const m = (json(p)[subject]) || {};
  return worlds.map(w => m[w.id] ? { ...w, why: { t: m[w.id][0], s: m[w.id][1], u: m[w.id][2] } } : w);
}

// content/subjects.json：5教科それぞれが「どんな教科か」（積み上げ型など）。教科の画面で子ども向けに見せる
const SUBJ_NAMES = { math: '数学', english: '英語', science: '理科', social: '社会', japanese: '国語' };
let COURSE_NOW = null;
function natureOf(subject, name, course) {
  COURSE_NOW = course;
  const all = json('content/subjects.json');
  if (!all[subject]) return {};
  const natAll = Object.entries(all).map(([k, v]) => ({ k, name: SUBJ_NAMES[k], type: v.type, stack: v.stack, memo: v.memo }));
  // ハマりポイント（数学・英語）：「学年:スキルID」を、この教室でのスキルID に直して渡す（下の学年は s6- / c1- などの接頭辞）
  const own = { sho6: 's6', chu1: 'c1', chu2: 'c2', chu3: 'c3' }[COURSE_NOW] || null;
  const local = g => { const [gr, s] = g.split(':'); return gr === own ? s : gr + '-' + s; };
  const pits = (json('content/pitfalls.json')[subject] || []).map(p => ({ ...p, skills: p.skills.map(local) }));
  return { subj: subject, subjName: name, nature: all[subject], natAll, pits, grade: own };
}
