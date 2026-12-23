// 全教科で共通の小さな道具。問題データ（generators.js / banks）はこれを使う。
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const cap=s=>s[0].toUpperCase()+s.slice(1);
const fm=n=>Number.isInteger(n)?String(n):String(+n.toFixed(2));
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
const plain=h=>String(h).replace(/<sup>(\d)<\/sup>/g,(m,d)=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).replace(/<[^>]+>/g,'');
// 解説を「正解の理由」と「誤答ごとの理由」に分ける。誤答の理由（✕ 「…」：…）は、言葉の重なりがいちばん大きい誤答に結びつける。
// 結びつかない説明は lost に入れ、画面には出さない（tests/banks.mjs で0件を確かめている）
const bigr=t=>{t=plain(t).replace(/（[^）]*）/g,'').replace(/[\s、。「」『』・]/g,'');const o=new Set();for(let i=0;i<t.length-1;i++)o.add(t.slice(i,i+2));return o};
const alike=(a,b)=>{if(plain(a)===plain(b))return 1;const A=bigr(a),B=bigr(b);if(!A.size||!B.size)return 0;let n=0;for(const x of A)if(B.has(x))n++;return n/Math.min(A.size,B.size)};
function splitExp(exp,ng){const ls=[],lost=[],why=[];
 const core=String(exp||'').replace(/(?:<br>)?<span class="small">✕ 「(.*?)」：(.*?)<\/span>/g,(_,t,d)=>{ls.push({t,d,s:ng.map(x=>[x,alike(t,x)]).sort((a,b)=>b[1]-a[1])});return''}).replace(/<br>→ <b>[\s\S]*<\/b>$/,'').replace(/^答え：<b>[\s\S]*<\/b>$/,'').trim();
 // よく合うものから決める。1つの誤答に説明が2つあるときは、つなげて1つにする
 for(const l of ls.sort((a,b)=>(b.s[0]?.[1]||0)-(a.s[0]?.[1]||0))){const top=l.s[0];if(!top||top[1]<.4){lost.push(l.t);continue}
  const free=l.s.find(([x,v])=>v>=Math.max(.4,top[1]-.1)&&!why.some(w=>w.ch===x));if(free)why.push({ch:free[0],d:l.d});else why.find(w=>w.ch===top[0]).d+=' '+l.d}
 return{core,why:ng.map(x=>why.find(w=>w.ch===x)).filter(Boolean),lost}}
// 問題文。math があれば lead は小さな見出し、なければ lead を大きく表示
const L=(lead,math)=>math?`<p class="lead">${lead}</p><div class="math">${math}</div>`:`<p class="lead big">${lead}</p>`;
// 4択問題をつくる。
//   cands: 誤答の候補。重複は除いて3つ使い、足りなければ fb() で補う。
//          ['誤答', '罠の名前'] の形にすると、その誤答を選んだときに「罠」として記録される
//   say:   英語の読み上げ用の英文
function Q(q,ans,cands,exp,fb,say){const set=[ans],trap={};
 for(let c of cands){let t=null;if(Array.isArray(c)){t=c[1];c=c[0]}if(c!=null&&!set.includes(c)){set.push(c);if(t)trap[c]=t}if(set.length===4)break}
 let g=0;while(fb&&set.length<4&&g++<80){const c=fb();if(!set.includes(c))set.push(c)}
 const ch=sh(set),o={q,ch,ok:ch.indexOf(ans),ansH:ans,exp,say,traps:ch.map(c=>trap[c]||null)};
 // 答えが「数（＋単位）」なら、覚えてきたら選択肢なしで数字を入力させる
 const m=/^(x = )?(−?\d+(?:\.\d+)?)\s?(本|人|分後|点|°|m|cm|cm²|cm³|g|g\/cm³|%|秒|時間|段階|種類|度|回|倍|個|日|年|km|N|枚|分|円|通り|m²|L|mL|kg|ページ|km²|dL)?$/.exec(ans);
 if(m)o.inp={val:m[2],pre:m[1]?'x =':'',suf:m[3]||'',kb:'num'};return o}
// 入力モード（選択肢なしで自分で答える）用の正解をつける。kb:'num'（数字キー）か 'text'（ふつうのキーボード）
const I=(q,val,o={})=>{q.inp={val:String(val),pre:o.pre||'',suf:o.suf||'',kb:o.kb||'num'};return q};
// 図解をつける。q: 問題に出す図、e: 解説に出す図
const V=(q,o)=>{if(o.q)q.viz=o.q;if(o.e)q.evz=o.e;return q};
const SK={},BVIZ={};const def=(id,name,g)=>SK[id]={name,g};
// 問題集（banks/*.txt）を登録する。1行1問：問題|正解|誤答1,誤答2,誤答3|解説（解説は省略可）
// 1問ずつが記憶カードになる（カードIDは 問題集ID#問題文のハッシュ）
// 問題集の答えが短い用語なら、覚えてきたら自分で書いて答える（思い出す練習）
function termInp(q,a){if(/<|\d{3,}/.test(a)||/[（(]/.test(a.replace(/（[^）]*）$|\([^)]*\)$/,'')))return null;const main=a.replace(/（[^）]*）|\([^)]*\)/g,'').trim(),plainA=main.replace(/\s/g,'');
 const alts=[a,...(a.match(/（([^）]+)）/g)||[]).map(x=>x.slice(1,-1))].filter(x=>!/[、。]/.test(x)&&x.length<=16);
 if(!plainA||plainA.length>12||/[、。,，→＋/／？!！「」～〜]/.test(main))return null;
 const en=/^[A-Za-z][A-Za-z' .-]*$/.test(main),blank=/（[　\s]*）|\([\s　]*\)|_{2,}/.test(q);
 if(en&&!(blank||/何という|英語で|英語/.test(q)))return null;
 if(!en&&/[ぁ-ん]/.test(main.replace(/[ぁ-ん]+$/,'')+'')&&!/何という|何と呼|を何|だれ|人物は|名前/.test(q))return null;
 if(!en&&!/何という|何と呼|を何|だれ|人物|名前|は？|は何|品詞|どれ？|何群|何型|何類/.test(q)&&!blank)return null;
 if(/どれ|正しい|あてはまる|含まれない|間違|誤っ|適切|理由|なぜ|どうなる|どのよう/.test(q)||(/意味/.test(q)&&/[ぁ-ん]{3}/.test(main)))return null;
 return{val:main,alts,kb:'text',pre:'',suf:'',term:1}}
function bank(id,name,txt,lead,opt={}){const items=txt.trim().split('\n').map(l=>l.trim().split('|'));let deck=[];const bv=BVIZ[id];
 const mk=i=>{const[q,a,w,e]=items[i];const o=Q(lead?L(lead,q):L(q),a,sh(w.split(/,(?! )/)),e?`${e}<br>→ <b>${a}</b>`:`答え：<b>${a}</b>`);
  o.card=id+'#'+hash(q);if(!o.inp){const t=termInp(q,a);if(t)o.inp=t}const bvf=bv||BVIZ[id];if(bvf){const v=bvf(q,a,e,w.split(/,(?! )/));if(v)o.evz=v}else if(opt.era&&typeof vEra==='function')o.evz=vEra(opt.era[0],opt.era[1]);return o};
 def(id,name,()=>{if(!deck.length)deck=sh(items.map((_,i)=>i));return mk(deck.pop())});
 SK[id].items=items;SK[id].keys=items.map(it=>id+'#'+hash(it[0]));SK[id].gi=mk}
// 図の問題など、1問ずつを関数で作るカード集。items：[[キー, ()=>Q(...)], ...]
function deck(id,name,items){let d=[];def(id,name,()=>{if(!d.length)d=sh(items.map((_,i)=>i));return items[d.pop()][1]()});SK[id].keys=items.map(it=>id+'#'+it[0]);SK[id].gi=i=>items[i][1]();SK[id].dk=items}
// ミニレッスン（スキルごとの30秒まとめ）。lessons.js で登録する
//   p: 要点（3つまで）、q: 例題、a: 解き方、v: 図解（SVG。なくてもよい）
// レッスンに図がないときは、そのスキルの問題の解説図を1枚借りて見せる
const lessonAutoV=sk=>{const ok=v=>typeof v==='string'&&(/^<svg/.test(v)||/^<div class="steps"/.test(v));let best='';for(let k=0;k<10;k++){let q;try{q=sk.g()}catch(e){continue}if(ok(q.evz)&&/<svg|ptab|chips|class="xl"/.test(q.evz))return q.evz;if(!best&&ok(q.viz)&&/<svg/.test(q.viz))best=q.viz;if(!best&&ok(q.evz))best=q.evz}return best};
// 書き方の型の図（上から順に組み立てる）
const wFig=(steps,title)=>vS(320,30+steps.length*52,steps.map(([h,d],i)=>`<rect x="10" y="${10+i*52}" width="300" height="42" rx="12" fill="${['var(--p-amber-400)','var(--p-world-1)','var(--p-world-2)','var(--p-world-3)','var(--p-world-4)'][i%5]}" fill-opacity=".4"/>`+vT(24,36+i*52,(i+1)+'',`font-size="16" font-weight="900" fill="currentColor"`)+vT(46,30+i*52,h,`font-size="13" font-weight="900" fill="currentColor"`)+vT(46,46+i*52,d,`font-size="10" font-weight="700" fill="currentColor"`)).join(''),title);
// 記述・作文（自分で書いて、模範解答と要素チェックで自己採点）
// items: {k, q, model, keys:[[要素名,[キーワード…]]], min, max, en, viz, tip, exp}
function wdeck(id,name,items){deck(id,name,items.map((it,i)=>[it.k||'w'+i,()=>({type:'write',q:L(it.q),viz:it.viz||'',model:it.model,keys:it.keys||[],min:it.min||0,max:it.max||0,en:!!it.en,tip:it.tip||'',exp:it.exp||'',ansH:it.model,ch:[],ok:-1,traps:[],say:it.en?it.model:''})]));SK[id].write=1}
// スピーキング：指定ワールドの英語の問題から文を借りて「言ってみよう」にする（音声認識が使える端末だけ表示）
function speakDeck(id,name,worldIds){const mk=t=>({type:'speak',q:L('英語で言ってみよう'),target:t,ansH:t,say:t,ch:[],ok:-1,traps:[],exp:'赤い単語は、お手本を聞いてからまねしよう'});
 def(id,name,()=>{let pool=W.filter(w=>worldIds.includes(w.id)).flatMap(w=>w.sk);if(!pool.length)pool=W.flatMap(w=>w.sk);pool=pool.filter(s=>SK[s]&&!SK[s].speak&&!SK[s].listen&&!SK[s].write);
  for(let k=0;k<60&&pool.length;k++){const s=pick(pool);let q;try{q=SK[s].g()}catch(e){continue}const t=q&&q.say,n=typeof t==='string'?t.split(' ').length:0;if(n>=3&&n<=14&&/^[A-Z"']/.test(t)&&/[.!?]$/.test(t)&&!/_|\d{3,}/.test(t))return mk(t)}return mk('Nice to meet you.')});SK[id].speak=1}
const lesson=(id,o)=>{const sk=SK[id];if(!sk)return;if(!o.v){let c;Object.defineProperty(o,"v",{get(){if(c===undefined)c=lessonAutoV(sk);return c},set(x){c=x},enumerable:true,configurable:true})}sk.lesson=o};

