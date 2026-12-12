// おとなのドパシン（アーティファクト）のデータを、dopashin の content/ の形に書き出す
// 使い方：node convert.js <data.json> <repo>
const fs = require('fs'), path = require('path');
const [, , DATA, REPO] = process.argv;
const d = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const WHY = require('./why_src.cjs');

const COURSES = [
  { id: 'shigoto', name: '仕事に効く', short: '仕事', order: 10, description: '会議・品質・設計・守り・進め方', bg: '#dfe9ff', ids: ['en', 'fa', 'ng', 'pm', 'qa', 'sd', 'ai', 'cy', 'cr'] },
  { id: 'kangaeru', name: '考える道具', short: '考える', order: 20, description: '変化・判断・数字・問い', bg: '#e7ddff', ids: ['ax', 'cs', 'st', 'ph'] },
  { id: 'sekai', name: '世界を読む', short: '世界', order: 30, description: 'ニュースの背景', bg: '#d8f1ec', ids: ['gp', 'hi', 'rs', 'ec', 'ca'] },
  { id: 'jinsei', name: '家族と人生', short: '人生', order: 40, description: '子ども・親・自分の時間', bg: '#ffe6d6', ids: ['ep', 'fd', 'th'] },
  { id: 'kurashi', name: '暮らしと楽しみ', short: '暮らし', order: 50, description: 'お金・からだ・旅・芸術', bg: '#fff1c9', ids: ['mo', 'he', 'tg', 'am'] },
];
const SLUG = { en: 'english', fa: 'facilitation', ng: 'negotiation', pm: 'pm', qa: 'qa', sd: 'design', ai: 'llm', cy: 'security', cr: 'crypto',
  ax: 'aichange', cs: 'cogsci', st: 'stats', ph: 'philosophy', gp: 'geopolitics', hi: 'history', rs: 'religion', ec: 'economics', ca: 'cryptoasset',
  ep: 'edupsych', fd: 'father', th: 'thanatology', mo: 'money', he: 'health', tg: 'travel', am: 'arts' };
const SHORT = { en: '英語', fa: 'ファシリ', ng: '交渉', pm: 'PM', qa: 'QA', sd: '設計', ai: 'AI', cy: 'セキュリティ', cr: '暗号',
  ax: 'AI変化', cs: '認知', st: '統計', ph: '哲学', gp: '地政学', hi: '近現代史', rs: '宗教学', ec: '経済', ca: '暗号資産',
  ep: '教育心理', fd: '父親', th: '死生学', mo: 'お金', he: '健康', tg: '旅と地理', am: 'アート' };
const RANKS = ['見習い', 'かけだし', 'ひとり立ち', '中堅', '腕きき', '師範代', '達人', '名人', 'マスター'];
const COLS = ['#7aa2ff', '#3fd4b4', '#ff8a5c', '#c58bff', '#ffd23f', '#ff3b5c'];

// 文字の後始末：1行に収め、区切り文字（|）と、誤答の区切り（空白なしのカンマ）を避ける
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const one = s => esc(String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/\|/g, '｜').trim());
const choice = s => one(s).replace(/,(?! )/g, '、');
const norm = s => String(s).toLowerCase().replace(/[\s、。,.!?！？「」『』（）()・]/g, '');
const len = s => [...String(s)].length;
const bgs = s => { const t = norm(s); const o = new Set(); for (let i = 0; i < t.length - 1; i++) o.add(t.slice(i, i + 2)); return o };
const sim = (a, b) => { const A = bgs(a), B = bgs(b); if (!A.size || !B.size) return 0; let n = 0; for (const x of B) if (A.has(x)) n++; return n / B.size };
const hasJa = s => /[぀-ヿ一-鿿]/.test(s);

// 図：アーティファクトのテーマ変数を、dopashin のテーマ変数に置きかえる
const svgFix = s => s.trim()
  .replace(/var\(--acc\)/g, 'var(--c2,#d9435a)').replace(/var\(--panel\)/g, 'var(--card)').replace(/var\(--bg\)/g, 'var(--paper)')
  .replace(/^<svg class="vz"/, '<svg class="viz vz"');

function numVariants(r) {
  if (!/\d/.test(r) || len(r) > 24) return [];
  const out = new Set(); const nums = r.match(/\d+(\.\d+)?/g) || []; const n0 = Number(nums[0]);
  const deltas = n0 >= 1000 ? [-20, -10, -5, -3, 3, 5, 10, 15] : n0 >= 100 ? [-50, -20, -10, 10, 20, 50] : n0 >= 10 ? [-15, -10, -5, 5, 10, 15] : n0 >= 2 ? [-2, -1, 1, 2, 3] : [1, 2, 3, 4];
  for (const dl of deltas) { const t = r.replace(/\d+(\.\d+)?/g, m => { const v = Number(m) + dl; return v < 0 ? m : String(m.includes('.') ? Math.round(v * 10) / 10 : v) }); if (t !== r) out.add(t) }
  return [...out];
}
// 決まった順で選ぶ（ビルドのたびに選択肢が変わらないように）
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };

const OVR = fs.existsSync(__dirname + '/overrides.json') ? JSON.parse(fs.readFileSync(__dirname + '/overrides.json', 'utf8')) : {};
const stats = { ovr: 0, cards: 0, own: 0, num: 0, pool: 0, skipped: 0, spot3: 0 };
const FAM = { say: ['say', 'polish', 'reply'], polish: ['say', 'polish', 'reply'], reply: ['reply', 'say', 'polish'], cloze: ['cloze'], explain: ['explain'], listen: ['listen'] };

function wrongsFor(c, sb) {
  const right = c.t === 'spot' ? c.o.find(o => o[1])[0] : c.a[0];
  const bad = new Set([norm(right), ...(c.a || []).map(norm)]);
  const ok = t => t && !bad.has(norm(t));
  if (c.t === 'spot') {
    const w = c.o.filter(o => !o[1]).map(o => o[0]).filter(ok);
    // 3つ目の誤答：同じ単元の、ほかの「罠を見破る」問題の誤答（その問題でまちがいとされた文）から、長さの近いものを選ぶ
    const pool = [];
    for (const x of sb.cards) { if (x.id === c.id || x.t !== 'spot') continue; for (const o of x.o) if (!o[1]) pool.push({ t: o[0], u: x.s === c.s ? 0 : 1, d: Math.abs(len(o[0]) - len(right)) / Math.max(8, len(right)) - 2 * sim(c.q + ' ' + right, o[0]) }) }
    const nv = numVariants(right).filter(ok);
    const cand = [...nv.map(t => ({ t, u: -1, d: 0 })), ...pool.map(p => hasJa(p.t) === hasJa(right) ? p : { ...p, u: p.u + 2 })].filter(p => ok(p.t) && !w.some(x => norm(x) === norm(p.t)));
    cand.sort((a, b) => a.u - b.u || a.d - b.d || hash(c.id + a.t) - hash(c.id + b.t));
    if (!cand.length) return null;
    stats.spot3++;
    return { w: [...w, cand[0].t], why: Object.fromEntries(c.o.filter(o => !o[1]).map(o => [o[0], o[2]])), right, rightWhy: c.o.find(o => o[1])[2] };
  }
  if (c.w && c.w.length === 3) { const w = c.w.map(x => x[0]); if (w.every(ok) && new Set(w.map(norm)).size === 3) { stats.own++; return { w, why: Object.fromEntries(c.w), right } } }
  const nv = numVariants(right).filter(ok);
  if (nv.length >= 3) { stats.num++; return { w: nv.sort((a, b) => hash(c.id + a) - hash(c.id + b)).slice(0, 3), why: {}, right } }
  const fam = FAM[c.t] || [c.t]; const seen = new Set(bad); const cand = [];
  // 同じ文字の種類（日本語どうし・英数字どうし）を先に、足りなければ種類を問わずに集める
  for (const strict of [true, false]) {
    if (cand.length >= 3) break;
    for (const x of sb.cards) {
      if (x.id === c.id || !fam.includes(x.t) || !x.a || !x.a[0]) continue; const t = x.a[0];
      if ((strict && hasJa(t) !== hasJa(right)) || seen.has(norm(t))) continue; seen.add(norm(t));
      cand.push({ t, u: (x.s === c.s ? 0 : 1) + (strict ? 0 : 2), d: Math.abs(len(t) - len(right)) / Math.max(8, len(right)) - sim((c.q || c.text || '') + ' ' + right, t) });
    }
  }
  if (cand.length < 3) return null;
  if (OVR[c.id]) { stats.ovr++; return { w: OVR[c.id], why: {}, right } }
  cand.sort((a, b) => a.u - b.u || a.d - b.d || hash(c.id + a.t) - hash(c.id + b.t));
  if (cand.slice(0,3).some(x=>x.u>=2)) (stats.loose=stats.loose||[]).push(c.id+' '+right+' => '+cand.slice(0,3).map(x=>x.t).join(' / '));
  stats.pool++;
  return { w: cand.slice(0, 3).map(x => x.t), why: {}, right };
}

function questionOf(c) {
  if (c.t === 'cloze') return one(c.text.replace('___', '（　　）')) + (c.q ? ' ' + one(c.q) : '') + ' （　　）に入ることばは？';
  if (c.t === 'polish') return one(c.q) + '：「' + one(c.src) + '」';
  if (c.t === 'listen') return '英語：「' + one(c.audio) + '」 ' + one(c.q.replace(/聞こえたとおりに英語で書き取ろう/, ''));
  if (c.t === 'reply') return one(c.q) + '（相手：「' + one(c.audio) + '」）';
  if (c.t === 'explain') return one(c.q.replace(/^自分の言葉で説明して：/, '')) + ' いちばん的を射た説明は？';
  return one(c.q);
}

const tidy = t => t.replace(/[。.]\s*$/, '');
function explainOf(c, r) {
  const parts = [];
  if (r.rightWhy) parts.push(one(r.rightWhy));
  if (c.tip) parts.push(one(c.tip));
  // 誤答ごとの「なぜちがう？」（アーティファクトで問題ごとに作った解説）
  const ng = r.w.filter(w => r.why && r.why[w]).map(w => `<span class="small">✕ 「${choice(w)}」：${one(r.why[w])}</span>`);
  return parts.join(' ') + (ng.length ? '<br>' + ng.join('<br>') : '');
}

function wipe(dir) { if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true }) }
wipe(path.join(REPO, 'content'));
fs.mkdirSync(path.join(REPO, 'content'), { recursive: true });
fs.writeFileSync(path.join(REPO, 'content/pitfalls.json'), JSON.stringify({ math: [], english: [] }, null, 2) + '\n');
fs.writeFileSync(path.join(REPO, 'content/subjects.json'), '{}\n');

const SUM = [];
for (const co of COURSES) {
  const cdir = path.join(REPO, 'content', co.id); fs.mkdirSync(cdir, { recursive: true });
  const why = {};
  for (const sid of co.ids) {
    const sb = d.SUBJECTS.find(s => s.id === sid); const slug = SLUG[sid];
    const sdir = path.join(cdir, slug); fs.mkdirSync(path.join(sdir, 'banks'), { recursive: true });
    const units = Object.entries(sb.units);
    const figs = []; const figIx = new Map();
    const figOf = f => { if (!f) return -1; const k = f[0] + '\u0000' + f[1]; if (!figIx.has(k)) { figIx.set(k, figs.length); figs.push([f[0], svgFix(f[1])]) } return figIx.get(k) };
    const OU = {}, OQ = {}; const banks = []; const seenQ = new Set(); const zu = [];
    let nItems = 0;
    for (const [uk, u] of units) {
      OU[uk] = figOf(u.figSvg); OQ[uk] = {};
      const lines = [];
      for (const c of sb.cards.filter(x => x.s === uk)) {
        stats.cards++;
        const r = wrongsFor(c, sb); if (!r) { stats.skipped++; (stats.sk=stats.sk||[]).push(c.id+':'+c.t); continue }
        let q = questionOf(c); let n = 2; const q0 = q; while (seenQ.has(q)) q = q0 + '（' + (n++) + '）'; seenQ.add(q);
        const right = choice(r.right); let ws = r.w.map(choice);
        ws = ws.filter((x, i) => norm(x) !== norm(right) && ws.findIndex(y => norm(y) === norm(x)) === i);
        if (ws.length !== 3) { stats.skipped++; (stats.sk=stats.sk||[]).push(c.id+':dup'); continue }
        const e = explainOf(c, r);
        if (c.qfigSvg) { zu.push({ c, q, right, ws, e, fig: figOf(c.qfigSvg), why: r.why }); continue }
        lines.push([q, right, ws.join(','), e].join('|'));
        if (c.figSvg) OQ[uk][q] = figOf(c.figSvg);
      }
      if (!lines.length) continue;
      fs.writeFileSync(path.join(sdir, 'banks', uk + '.txt'), lines.join('\n') + '\n'); nItems += lines.length;
      banks.push({ id: uk, name: u.n });
    }
    const bankIds = new Set(banks.map(b => b.id));
    const groups = Object.entries(sb.groups);
    const worlds = groups.map(([gk, gn], i) => {
      const sk = units.filter(([k, u]) => u.a === gk && bankIds.has(k)).map(([k]) => k);
      return { id: gk, name: gn, sub: units.filter(([k, u]) => u.a === gk).map(([, u]) => u.n).join('・'), col: COLS[i % COLS.length], sk };
    }).filter(w => w.sk.length);
    // 図を読む問題（問題を出すときに図を見せる）：その単元のワールドの最後に置く
    if (zu.length) {
      const w = worlds.find(w => w.sk.includes(zu[0].c.s)) || worlds[worlds.length - 1];
      w.sk.push('zu');
    }
    const cfg = {
      name: ({ pm: 'プロジェクト管理' })[sid] || sb.name, tagline: one(sb.desc), background: co.bg, storageKey: `otona-${slug}-v1`,
      include: [], titles: RANKS.map(r => SHORT[sid] + 'の' + r),
      banks, worlds,
    };
    delete cfg.include;
    fs.writeFileSync(path.join(sdir, 'config.json'), JSON.stringify(cfg, null, 2) + '\n');
    // 図（visuals.js）：単元の図と、問題ごとの図
    const V = `// ${sb.name}の図（おとなのドパシンのアーティファクトから書き出し）。OF：[見出し, SVG]、OU：単元→図、OQ：単元→{問題文→図}\n` +
      `const OF=${JSON.stringify(figs)};\nconst OU=${JSON.stringify(OU)};\nconst OQ=${JSON.stringify(OQ)};\n` +
      `const oFig=i=>i>=0&&OF[i]?vSteps([{s:OF[i][1],c:OF[i][0]}]):'';\n`;
    fs.writeFileSync(path.join(sdir, 'visuals.js'), V);
    // generators.js：解説の図（問題に図があればそれ、なければ単元の図）と、図を読む問題
    let G = `// ${sb.name}：解説の図と、図を読む問題\n` +
      `for(const id of Object.keys(OU))BVIZ[id]=(q)=>{const m=OQ[id]||{};return oFig(q in m?m[q]:OU[id])};\n`;
    if (zu.length) {
      G += `deck('zu','図を読む',[\n` + zu.map((z, i) =>
        ` ['${z.c.id.replace(/[^\w:]/g, '')}',()=>V(Q(L(${JSON.stringify(z.q)}),${JSON.stringify(z.right)},sh(${JSON.stringify(z.ws)}),${JSON.stringify((z.e ? z.e + '<br>→ ' : '答え：') + '<b>' + z.right + '</b>')}),{q:OF[${z.fig}][1],e:oFig(${z.fig})})]`).join(',\n') + `\n]);\n`;
    }
    fs.writeFileSync(path.join(sdir, 'generators.js'), G);
    // lessons.js：単元ごとの30秒まとめ（要点3つ・例題・図）
    const les = units.filter(([k]) => bankIds.has(k)).map(([k, u]) => {
      const o = { p: (u.L || []).slice(0, 3).map(one), q: one(u.ex ? u.ex[0] : u.n), a: '<b>' + one(u.ex ? u.ex[1] : u.L[0]) + '</b>' };
      return `lesson(${JSON.stringify(k)},{...${JSON.stringify(o)},v:OU[${JSON.stringify(k)}]>=0?OF[OU[${JSON.stringify(k)}]][1]:undefined});`;
    });
    if (zu.length) les.push(`lesson('zu',{...${JSON.stringify({ p: ['図の数字・軸・矢印を先に読む', '問題文の条件を図の上で確かめる', '答えを選んだら、解説の図で理由を見直す'], q: '図を読む問題のこつ', a: '<b>先に図、次に選択肢</b>' })},v:OF[${zu[0].fig}][1]});`);
    fs.writeFileSync(path.join(sdir, 'lessons.js'), `// ${sb.name}のミニレッスン\n` + les.join('\n') + '\n');
    // 「どこで使う？」
    why[slug] = {};
    for (const w of worlds) { const y = WHY[sid] && WHY[sid][w.id]; if (!y) throw new Error(`why がない: ${sid}/${w.id}`); why[slug][w.id] = y }
    SUM.push(`${co.id}/${slug}: ${worlds.length}ワールド ${banks.length}単元 ${nItems + zu.length}問 図${figs.length}`);
  }
  fs.writeFileSync(path.join(cdir, 'course.json'), JSON.stringify({ name: co.name, order: co.order, short: co.short, description: co.description, subjects: co.ids.map(s => SLUG[s]) }, null, 2) + '\n');
  fs.writeFileSync(path.join(cdir, 'why.json'), JSON.stringify(why, null, 1) + '\n');
}
console.log(SUM.join('\n'));
console.log(stats);
