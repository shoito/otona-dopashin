// ドパシン v2 ゲームエンジン
// 学習のしくみ（根拠は docs/learning-science.md）
//  - 1問ずつが記憶カード。正解するたびに次に出す日をのばす（間隔反復）
//  - 今日のクエスト：期限が来た復習＋新しい問題を、単元をまぜて出す（インターリーブ）
//  - 間違えた問題は同じセッションの少しあとで解き直す（成功するまで再学習）
//  - 覚えてきたら選択肢を消して、自分で答えを入力させる（再認より再生）
//  - 間違えたらすぐに手順と図で解説（フィードバック・二重符号化）
const $=s=>document.querySelector(s);
const SKEY=CONFIG.storageKey,DGOAL=CONFIG.dailyGoal||15;
const TODAY=()=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const dayStr=n=>{const d=new Date(n*864e5);return`${d.getUTCMonth()+1}/${d.getUTCDate()}`};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- 保存データ（v1 からの移行つき）----------
let D=null;try{D=JSON.parse(localStorage.getItem(SKEY))}catch(e){}
D=Object.assign({xp:0,sk:{},ta:0,days:[],total:0,snd:true},D||{});
if(!D.v){D.v=2;D.log={};for(const s of D.days||[]){const[y,m,d]=s.split('-').map(Number);if(y)D.log[Math.floor(Date.UTC(y,m-1,d)/864e5)]={n:0,c:0}}}
for(const k of['cards','traps','log','boss','guard','daily','lseen'])D[k]=D[k]||{};D.mons=D.mons||[];D.sess=D.sess||{start:0,last:0,brk:0};D.first=D.first||TODAY();
// 全テーマで共通の設定（音・やさしめモード・いつやるか・正解後の進み方）は otona-prefs に置く。テーマごとに設定し直さなくてよい
const PKEY='otona-prefs',SHARED=['snd','easy','when','auto'];let PJ='',saveNg=0;
const OTHER=new Set();// ほかのテーマで1問でも解いた日（連続日数は全テーマで数える）
{const others=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith('otona-')||k===SKEY||k===PKEY)continue;let o=null;try{o=JSON.parse(localStorage.getItem(k))}catch(e){}if(o&&o.cards){others.push(o);for(const[d,l]of Object.entries(o.log||{}))if(l&&l.n)OTHER.add(+d)}}}catch(e){}
 let P=null;try{PJ=localStorage.getItem(PKEY)||'';P=JSON.parse(PJ)}catch(e){}
 if(P)for(const k of SHARED){if(P[k]!=null)D[k]=P[k];else if(k in P)delete D[k]}
 else for(const o of others){if(o.snd===false)D.snd=false;if(o.easy)D.easy=true;if(o.when&&!D.when)D.when=o.when}}
const save=()=>{try{localStorage.setItem(SKEY,JSON.stringify(D));const p={};for(const k of SHARED)p[k]=D[k]??null;const j=JSON.stringify(p);if(j!==PJ){localStorage.setItem(PKEY,j);PJ=j}saveNg=0}catch(e){if(!saveNg){saveNg=1;setTimeout(()=>banner('記録を保存できません（空き容量かプライベートモードを確認してください）'),0)}}};
// ---------- 今日のミッション（毎日3つ。達成でXP、3つそろうとボーナスXP）----------
const MIS=[['inp','入力チャレンジで5問正解',5],['fever','5問連続で正解する',1],['new','新しい問題に8問挑戦',8],['combo','8問連続で正解する',8],['boss','まとめ問題に1回挑む',1],['lesson','30秒レッスンを1つ見る',1],['right','20問正解する',20]];
const misToday=()=>{const t=TODAY();let h=0;for(const ch of String(t)+SKEY)h=(h*31+ch.charCodeAt(0))>>>0;const pool=MIS.slice(),out=[];while(out.length<3){out.push(pool.splice(h%pool.length,1)[0]);h=Math.floor(h/7)+13}return out};
function misAdd(k,v=1,mx=false){const t=TODAY();D.mis=D.mis&&D.mis.d===t?D.mis:{d:t,p:{},got:{}};const m=misToday().find(x=>x[0]===k);if(!m)return;const p=D.mis.p;p[k]=mx?Math.max(p[k]||0,v):(p[k]||0)+v;
 if(p[k]>=m[2]&&!D.mis.got[k]){D.mis.got[k]=1;D.xp+=30;setTimeout(()=>{try{banner('ミッション達成！ +30 XP');tone(988,.12,'triangle',.12)}catch(e){}},400);
  if(misToday().every(x=>D.mis.got[x[0]])){D.xp+=50;setTimeout(()=>{try{banner('今日のミッションをすべて達成！ ボーナス +50 XP')}catch(e){}},1600)}}save()}
function misHtml(){const t=TODAY(),st=D.mis&&D.mis.d===t?D.mis:{p:{},got:{}},M=misToday(),n=M.filter(([k])=>st.got[k]).length;return`<details class="misd"><summary>${ico('target')}<span>今日のミッション</span><span class="mdots">${M.map(([k])=>`<i class="${st.got[k]?'on':''}"></i>`).join('')}</span><b>${n}/3</b></summary><div class="mis">${M.map(([k,lab,n])=>{const v=Math.min(st.p[k]||0,n),ok=st.got[k];return`<div class="mrow${ok?' ok':''}"><span class="mchk">${ok?'✓':''}</span><span class="mlab">${lab}</span><span class="mbar"><i style="width:${v/n*100}%"></i></span><span class="mn">${v}/${n}</span></div>`}).join('')}<p class="note">3つすべて達成すると、ボーナス 50 XP</p></div></details>`}

// ---------- カードと間隔反復 ----------
const INT=[0,1,2,4,7,14,30,60,120];// 箱（b）ごとの次の出題までの日数
// 音声認識（使えない端末ではスピーキングのスキルを出さない）
const SR=typeof window!=='undefined'&&(window.SpeechRecognition||window.webkitSpeechRecognition)||null;
if(!SR)for(const w of W)w.sk=w.sk.filter(sk=>!SK[sk]||!SK[sk].speak);
const CARDS=[],CARD={};
for(const w of W)for(const sk of w.sk){const S=SK[sk];(S.keys||[sk]).forEach((k,i)=>{const c={k,sk,w:w.id,i:S.keys?i:-1};CARDS.push(c);CARD[k]=c})}
// 問題文を直すとカードIDが変わる。もう出題されない古いカードには印（x）をつけ、入口ページの復習の数に入れない
{let ch=false;for(const[k,c]of Object.entries(D.cards)){const gone=!CARD[k];if(!!c.x!==gone){if(gone)c.x=1;else delete c.x;ch=true}}if(ch)save()}
const cardsOf=sk=>CARDS.filter(c=>c.sk===sk);
const box=k=>D.cards[k]?D.cards[k].b:0;
const mastery=sk=>{const cs=cardsOf(sk);return cs.reduce((t,c)=>t+Math.min(box(c.k),5),0)/(cs.length*5)};
const stars5=sk=>Math.round(mastery(sk)*5);
// ---------- 土台・つまずき診断・さかのぼり ----------
// 土台ワールド（下の学年）はふだんのクエストには出さず、診断やさかのぼりで見つかったつまずき（D.gap）だけを出す
const PRE=CONFIG.pre||{},BASEW=new Set(W.filter(w=>w.base).flatMap(w=>w.sk));D.gap=D.gap||{};
for(const k of Object.keys(D.gap))if(!SK[k]||!CARDS.some(c=>c.sk===k))delete D.gap[k];
const isBase=sk=>BASEW.has(sk);
// 同じスキルで続けて間違えたとき、戻る先の土台：まだ身についていない前提スキルのうち、いちばん弱いもの
function preFor(sk){const ps=(PRE[sk]||[]).filter(p=>SK[p]&&cardsOf(p).length);if(!ps.length)return null;const acc=p=>D.sk[p]&&D.sk[p].n?D.sk[p].c/D.sk[p].n:.5;
 const p=ps.sort((a,b)=>((D.gap[a]?-1:0)+mastery(a)+acc(a)*.5)-((D.gap[b]?-1:0)+mastery(b)+acc(b)*.5))[0];
 const solid=!D.gap[p]&&mastery(p)>=.6&&D.sk[p]&&D.sk[p].n>=3&&acc(p)>=.85;return solid?null:p}
// つまずき診断：やさしい順に1スキル1問。途中で答えを出さず、「わからない」も選べる
function buildDiag(){return(CONFIG.diag||[]).filter(sk=>SK[sk]&&cardsOf(sk).length).map(sk=>pick(cardsOf(sk)))}
function detour(sk,p,auto){run.det[sk]=p;D.gap[p]=D.gap[p]||TODAY();run.queue.unshift(...buildSkill(p).slice(0,3));save();if(!auto)banner('土台「'+SK[p].name+'」を3問はさむよ')}
const dueCards=()=>{const t=TODAY();return CARDS.filter(c=>D.cards[c.k]&&D.cards[c.k].due<=t&&!SK[c.sk].write)};
const dueIn=(sk,t)=>cardsOf(sk).filter(c=>D.cards[c.k]&&D.cards[c.k].due<=t).length;
// 正解：箱を1つ（すばやく正解なら2つ）進める。ただし同じ日に何度正解しても進むのは1回だけ（間隔をあけた想起だけが記憶を強くするため）
// 不正解：箱1に戻して翌日に出す
function srs(k,ok,fast){const t=TODAY();if(D.cards[k]&&D.cards[k].due<=t&&D.cards[k].last!==t){D.rv=D.rv||{};const r=D.rv[t]||(D.rv[t]={n:0,c:0});r.n++;if(ok)r.c++}const c=D.cards[k]||(D.cards[k]={b:0,due:t,r:0,l:0}),same=c.r>0&&c.last===t;c.r++;
 if(ok){if(same)return;c.b=Math.min(8,c.b+(fast&&c.b>=1?2:1))}else{c.l++;c.b=1}c.last=t;c.due=t+INT[c.b]}
function genQ(c){const S=SK[c.sk],q=c.i>=0?S.gi(c.i):S.g();q.card=c.k;q.sk=c.sk;return q}
function interleave(a){const out=[],rest=a.slice();while(rest.length){let j=rest.findIndex(c=>!out.length||c.sk!==out[out.length-1].sk);if(j<0)j=0;out.push(rest.splice(j,1)[0])}return out}
// ---------- 出題の範囲 ----------
// おとなのドパシンでは定期テスト対策を使わない（範囲の絞りこみ・ホームのおすすめ・設定の欄をすべて出さない）
const inTest=c=>true;
// 実戦模試：ワールド（大問）ごとに数問ずつ、順番どおりに20問。制限時間あり・途中で解説を出さない
const MOCKN=20,MOCKMIN=15;
function buildMock(){const ws=W.filter(w=>!w.base).map(w=>CARDS.filter(c=>c.w===w.id&&!SK[c.sk].write&&!SK[c.sk].speak&&!SK[c.sk].listen)).filter(a=>a.length);const per=Math.max(1,Math.floor(MOCKN/ws.length));let out=[];
 for(const a of ws)out.push(...sh(a).slice(0,per));const rest=sh(ws.flat().filter(c=>!out.includes(c)));out.push(...rest.slice(0,MOCKN-out.length));return out.slice(0,MOCKN).sort((a,b)=>W.findIndex(w=>w.id===a.w)-W.findIndex(w=>w.id===b.w))}
// 難しさの自動調整：最近7日の正答率で、新しい問題と復習の割合を変える（正答率8割前後を保つ）
const accRecent=()=>{const t=TODAY(),r=Object.entries(D.log).filter(([d])=>d>t-7).reduce((a,[,l])=>[a[0]+(l.c||0),a[1]+(l.n||0)],[0,0]);return r[1]>=20?r[0]/r[1]:null};
// 今日のクエストで解き終えた数。途中でやめても、次は残りだけ出す
const dqN=()=>D.dq&&D.dq.d===TODAY()?D.dq.n:0;
const dailyLeft=()=>D.daily[TODAY()]?DGOAL:Math.max(1,DGOAL-dqN());
// やさしめモード（D.easy）：正答率8割くらいを保つ。新しい問題は1日4問まで、前の章から順番に
// GOAL：今回出す数（15問より少ないときは、復習と新しい問題の割合を保ってちぢめる）
function buildDaily(GOAL=dailyLeft()){const t=TODAY(),easy=!!D.easy,due=dueCards().sort((a,b)=>(inTest(a)?0:1)-(inTest(b)?0:1)||D.cards[a.k].due-D.cards[b.k].due||box(a.k)-box(b.k));
 const ac=accRecent(),nDue=Math.min(due.length,Math.ceil(GOAL*(ac!==null&&ac<(easy?.8:.7)?13:ac!==null&&ac>.9?9:12)/15)),list=[],add=c=>{if(c&&!list.includes(c)&&list.length<GOAL)list.push(c)};
 // 土台のつまずき（診断・さかのぼりで見つかったもの）を先に
 for(const sk of sh(Object.keys(D.gap)).slice(0,3))cardsOf(sk).slice().sort((a,b)=>box(a.k)-box(b.k)).slice(0,easy?2:1).forEach(add);
 for(const c of due){if(list.length>=nDue)break;add(c)}
 const pools=W.flatMap(w=>w.sk).filter(sk=>!SK[sk].write&&!SK[sk].speak&&(!isBase(sk)||D.gap[sk])).map(sk=>cardsOf(sk).filter(c=>!D.cards[c.k])).filter(p=>p.length);
 if(easy){let n=0;for(const p of pools){for(const c of p.slice(0,2))if(n<4){add(c);n++}if(n>=4)break}}
 else{let i=0;while(list.length<GOAL&&pools.some(p=>p.length)){const p=pools[i%pools.length];if(p.length)add(p.shift());i++}}
 if(list.length<GOAL)sh(CARDS.filter(c=>!list.includes(c)&&D.cards[c.k]&&inTest(c)&&!SK[c.sk].write&&!SK[c.sk].speak)).sort((a,b)=>box(a.k)-box(b.k)).forEach(add);
 // まだ足りないとき（はじめたばかり）：新しい問題を単元ごとに順番に。やさしめモードは前の章から
 for(const ps of[easy?pools.slice(0,6):pools,pools]){let i=0;const q=ps.map(p=>p.filter(c=>!list.includes(c)));while(list.length<GOAL&&q.some(p=>p.length)){const p=q[i%q.length];if(p.length)add(p.shift());i++}}
 return interleave(sh(list))}
function buildWeak(n=10){const CS=CARDS.filter(c=>!SK[c.sk].write),seen=CS.filter(c=>D.cards[c.k]);const src=seen.length>=n?seen:CS;
 return interleave(sh(src).sort((a,b)=>((D.cards[b.k]?.l||0)-box(b.k))-((D.cards[a.k]?.l||0)-box(a.k))).slice(0,n))}
function buildSkill(sk){const cs=cardsOf(sk);if(cs.length===1)return Array(8).fill(cs[0]);if(SK[sk].write){const t=TODAY();const sc=c=>{const s=D.cards[c.k];return!s?1:s.due<=t?0:2+s.b};return sh(cs).sort((a,b)=>sc(a)-sc(b)).slice(0,3)}const t=TODAY();
 const score=c=>{const s=D.cards[c.k];return!s?1:s.due<=t?0:2+s.b};return sh(cs).sort((a,b)=>score(a)-score(b)).slice(0,10)}
function buildBoss(wid){const w=W.find(x=>x.id===wid),cs=CARDS.filter(c=>c.w===wid&&!SK[c.sk].write);let out=[];while(out.length<30)out.push(...sh(cs));return interleave(out.slice(0,30))}

// ---------- レベル ----------
const TT=CONFIG.titles;
const lvl=x=>Math.floor(Math.sqrt(x/40))+1,need=l=>40*l*l;
function streak(){let n=0,t=TODAY();const on=d=>!!D.log[d]||OTHER.has(d);if(!on(t))t--;while(on(t)){n++;t--}return n}
const ring=(p,col='var(--hero-fg)')=>`<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" fill="none" stroke="${col}" stroke-opacity=".25" stroke-width="10"/>${p>0?`<circle cx="40" cy="40" r="32" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(201*Math.min(1,p)).toFixed(1)} 201" transform="rotate(-90 40 40)"/>`:''}<text x="40" y="46" text-anchor="middle" font-size="17" font-weight="800" fill="${col}">${Math.round(Math.min(1,p)*100)}%</text></svg>`;
const starH=(n,m=3)=>Array.from({length:m},(_,i)=>`<span class="${i<n?'':'o'}">★</span>`).join('');

// ---------- 画面 ----------
const TABS={home:'tHome',dex:'mDex',stats:'mSt',voiceS:'mVoice',world:'tHome'};
function show(id){$('#lesson').hidden=true;document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));$('#tabs').hidden=!TABS[id];document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id===TABS[id]));if(id!=='play'){$('#fb').hidden=true;$('#okb').hidden=true}scrollTo(0,0);if(typeof hScr==='function')hScr(id)}
const FLAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="var(--color-streak)"/></svg>';
// 線のアイコン（24×24、currentColor）。絵文字の代わりにタイルやミッションで使う
const ICO={ta:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/>',mock:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',diag:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',short:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',pit:'<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.2v.3"/>',book:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',chev:'<path d="M9 5l7 7-7 7"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
const ico=(k,c='ico')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
function bubbleText(L1,due,done,st){if(!D.total)return'解いた問題は、忘れかけたころにもう一度出題されます。わからない問題は、迷わず「わからない」を選んでかまいません。';
 if(done)return'続きは明日のほうが記憶に残ります。'+(st>=2?`${st}日連続です。`:'');
 if(due)return'今のうちに思い出すと、次に出るまでの間隔がのびていきます。'+(st>=2?`${st}日連続中。`:'');
 return st>=2?`${st}日連続中です。`:''}
function home(){const L1=lvl(D.xp),t=TODAY(),st=streak();$('#lvN').textContent='Lv.'+L1;$('#lvT').textContent=TT[Math.min(L1-1,TT.length-1)];
 const lo=need(L1-1),hi=need(L1);$('#xpB').style.width=((D.xp-lo)/(hi-lo)*100)+'%';$('#xpTx').textContent=`次のレベルまで ${hi-D.xp} XP`;
 $('#stk').innerHTML=FLAME+st;$('#stk').title=`${st}日連続・合計${D.total}問`;$('#stk').setAttribute('aria-label',`${st}日連続`);$('#snd').textContent=D.snd?'音 ON':'音 OFF';
 const today=D.daily[t]?DGOAL:dqN(),due=dueCards().length,fresh=CARDS.filter(c=>!D.cards[c.k]).length,done=!!D.daily[t];
 $('#bubble').textContent=bubbleText(L1,due,done,st);$('#misBox').innerHTML=misHtml();$('#nextBox').innerHTML=nextHtml();$('#modes').innerHTML=tilesHtml();
 $('#dRing').innerHTML=ring(today/DGOAL,done?'var(--color-success)':'var(--hero-fg)');$('#daily').classList.toggle('done',done);$('#hero').classList.toggle('done',done);
 $('#dTitle').textContent=done?'今日のクエストは完了':'今日のクエスト';
 $('#dSub').textContent=done?'もう一度解くこともできます。':today?`あと ${dailyLeft()} 問で今日の分が完了`:due?`忘れかけた ${due} 問から、合計 ${DGOAL} 問`:`新しい問題で ${DGOAL} 問・約5分`;$('.go-pill').textContent=done?'もう一度解く':today?'続きから':'始める';
 $('#more').hidden=!done;
 const dn=Object.keys(D.guard).length;$('#dexN').textContent=dn||'';
 drawMap();show('home')}
// 単元の一覧：習熟度の輪・今日の復習の数・まとめ問題のクリアを1行ずつ
const uRing=m=>`<svg class="uring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-surface-sunken)" stroke-width="5"/>${m>0?`<circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-text-accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(100.5*Math.min(1,m)).toFixed(1)} 101" transform="rotate(-90 20 20)"/>`:''}</svg>`;
function drawMap(){const t=TODAY();
 $('#map').innerHTML=W.map(w=>{const m=w.sk.reduce((s,sk)=>s+mastery(sk),0)/w.sk.length,due=w.sk.reduce((s,sk)=>s+dueIn(sk,t),0),bs=D.boss[w.id]||0,p=Math.round(m*100);
  return`<button class="unit" data-w="${w.id}" aria-label="${esc(w.name)}・習熟度${p}%${due?'・復習'+due+'問':''}${bs?'・まとめ問題クリア':''}">${uRing(m)}<span class="ut"><b>${esc(w.name)}</b><small>習熟 ${p}%${w.sk.length?` ・ ${w.sk.length}スキル`:''}</small></span>${due?`<span class="ubadge due">復習 ${due>99?'99+':due}</span>`:bs?`<span class="ubadge done">${ico('check')}まとめ済</span>`:''}${ico('chev','chev')}</button>`}).join('')}
let curW=null;
function world(wid){curW=wid;const w=W.find(x=>x.id===wid),t=TODAY(),bs=D.boss[wid]||0;document.documentElement.style.setProperty('--color-world',w.col);
 $('#wName').textContent=w.name;$('#wSub').textContent=w.sub;$('#bossPic').innerHTML=SEAL(bs);
 $('#bossName').textContent='まとめ問題';$('#bossTx').innerHTML=bs?`クリア済み ${starH(bs)}<br>ミスが少ないほど★が増えます`:'このワールドの問題がまざって出る仕上げのテスト。ミス3回まで。';
 whyCard(w);$('#skills').innerHTML=w.sk.map(sk=>{const s=stars5(sk),due=dueIn(sk,t),n=cardsOf(sk).length,st=D.sk[sk],bp=st&&st.n>=5&&st.c/st.n<.6?preFor(sk):null;
  return`<div class="skill"><div><b>${esc(SK[sk].name)}</b> <span class="st5">${starH(s,5)}</span><small>${n>1?n+'問':'∞ 毎回ちがう問題'}${due?` ・ 復習 ${due}`:''}${st&&st.n?` ・ 正答率 ${Math.round(st.c/st.n*100)}%`:''}${D.guard[sk]?' ・ カード獲得':''}</small>${bp?`<button class="mini back" data-sk="${bp}">土台「${esc(SK[bp].name)}」から</button>`:''}</div><div class="sbtns">${SK[sk].lesson?`<button class="learn" data-learn="${sk}">学ぶ</button>`:''}<button data-sk="${sk}">練習</button></div></div>`}).join('');show('world')}

// ---------- どこで使う？（学ぶ意味。実社会とのつながり） ----------
// 初めて開いたワールドでは開いた状態で見せ、2回目からは閉じておく。まとめ問題を初めてクリアしたら「どこで使えそう？」を聞く
function whyCard(w){const y=w.why,el=$('#why');if(!y){el.hidden=true;return}D.whys=D.whys||{};D.myuse=D.myuse||{};const first=!D.whys[w.id],mine=D.myuse[w.id];
 el.innerHTML=`<details class="why"${first?' open':''}><summary><span class="wq">どこで使う？</span><span class="wt">${esc(y.t)}</span></summary><div class="whyb"><p>${y.s}</p>${mine?`<p class="mine">あなたの答え：<b>${esc(mine)}</b></p>`:y.u?'<p class="mine soft">まとめ問題を終えたら、あなたの考えも記録できます</p>':''}</div></details>`;el.hidden=false;if(first){D.whys[w.id]=1;save()}}
function useAsk(w){return`<h2>この単元、どこで使えそうですか？</h2><p>正解はありません。近いものを選ぶか、自分の言葉で書いてください</p><div class="uopts">${w.why.u.map(o=>`<button class="uopt" data-use="${esc(o)}" data-uw="${w.id}">${esc(o)}</button>`).join('')}</div><div class="urow"><input id="useIn" maxlength="40" placeholder="自分の言葉で（40字まで）" aria-label="自分の言葉で"><button class="uopt" data-usein="${w.id}">これにする</button></div>`}

// ---------- 効果 ----------
let AC;function tone(f,d,type='triangle',v=.12,dl=0){if(!D.snd)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
function floatT(t,el,cls='fl'){const r=el.getBoundingClientRect(),s=document.createElement('span');s.className='fx '+cls;s.textContent=t;s.style.cssText=`left:${r.left+10}px;top:${r.top-10}px`;document.body.appendChild(s);setTimeout(()=>s.remove(),820)}
// ---------- 英語の読み上げ ----------
// 端末にある英語の声から一番自然なもの（Natural / Neural / Enhanced など）を自動で選ぶ。設定画面で変更できる
const SP={ok:typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined',voices:[],voice:null,unlocked:false};
const RATES={slow:.65,normal:.9,fast:1.05};
function vScore(v){let s=0;if(/^en[-_]US/i.test(v.lang))s+=3;else if(/^en[-_](GB|AU|CA|IE|NZ)/i.test(v.lang))s+=2;
 if(/natural|neural|premium|enhanced|online/i.test(v.name))s+=6;if(/google/i.test(v.name))s+=3;
 if(/samantha|ava|allison|susan|zoe|evan|nathan|joelle|noelle|aria|jenny|guy|libby|sonia|serena|daniel|karen|moira|tessa|emma|brian|andrew/i.test(v.name))s+=2;
 if(/compact|eloquence|espeak|fred|albert|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|whisper|wobble|jester|organ|superstar|ralph|junior|kathy|bahh|good news|hysterical|deranged|pipe|grandma|grandpa|rocko|shelley|sandy|flo|eddy|reed/i.test(v.name))s-=10;return s}
function loadVoices(){if(!SP.ok)return;try{SP.voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)).sort((a,b)=>vScore(b)-vScore(a));SP.voice=(D.voice&&SP.voices.find(v=>v.name===D.voice))||SP.voices[0]||null;if($('#voiceS')&&$('#voiceS').classList.contains('on'))voiceUI()}catch(e){}}
if(SP.ok){loadVoices();try{speechSynthesis.addEventListener('voiceschanged',loadVoices)}catch(e){speechSynthesis.onvoiceschanged=loadVoices}}
// iPhone などは、最初の読み上げをタップの中で始めないと音が出ないため、最初のタップで無音の読み上げをしておく
function unlockSpeech(){if(!SP.ok||SP.unlocked)return;SP.unlocked=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
// 英文を単語ごとの <span> にする（読み上げ中の単語を光らせるため）
const kara=t=>{let i=0;return'<span class="kara" lang="en">'+String(t).split(' ').map(w=>{const st=i;i+=w.length+1;return`<span class="w" data-s="${st}" data-e="${st+w.length}">${esc(w)}</span>`}).join(' ')+'</span>'};
function speak(t,o={}){return new Promise(res=>{if(!t||!SP.ok||(!D.snd&&!o.force))return res();
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);if(SP.voice){u.voice=SP.voice;u.lang=SP.voice.lang}else u.lang='en-US';u.rate=o.slow?RATES.slow:RATES[D.rate||'normal'];
  const ws=o.el?[...o.el.querySelectorAll('.w')]:[];ws.forEach(w=>w.classList.remove('on'));let last=-1;
  const mark=i=>{if(i===last)return;last=i;ws.forEach(w=>w.classList.toggle('on',+w.dataset.s<=i&&i<=+w.dataset.e))};
  u.onboundary=e=>{if(ws.length&&(!e.name||e.name==='word'))mark(e.charIndex)};
  let done=false;const fin=()=>{if(done)return;done=true;clearTimeout(tm);ws.forEach(w=>w.classList.remove('on'));res()};
  u.onend=fin;u.onerror=fin;const tm=setTimeout(fin,1500+t.length*110/u.rate);SP.unlocked=true;speechSynthesis.speak(u)}catch(e){res()}})}
const sayBtns=(k='')=>`<span class="sayrow"><button class="sayb" data-play="${k}">${SPK} 発音</button><button class="sayb" data-play="${k}" data-slow="1">ゆっくり</button>${SR&&k===''?'<button class="sayb" data-mic="1">🎤 まねする</button>':''}</span><span class="micout"></span>`;
const SPK='<svg class="spk" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const bl=h=>h.replace(/___/g,'<span class="bl"></span>');
let modals=[];function modal(html,btn){modals.push([html,btn]);if(modals.length===1)nextModal()}
function nextModal(){if(!modals.length){$('#modal').hidden=true;return}const[h,b]=modals[0];$('#mBody').innerHTML=h;$('#mOk').textContent=b||'よくできました';$('#modal').hidden=false;$('#mOk').focus()}
// まとめ問題の印（判子）。クリアすると朱、未クリアは薄い線
const SEAL=done=>`<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="8" width="48" height="48" rx="10" fill="${done?'var(--color-danger)':'none'}" stroke="${done?'var(--color-danger)':'var(--color-border-strong)'}" stroke-width="3"/><text x="32" y="41" text-anchor="middle" font-size="22" font-weight="700" fill="${done?'var(--color-text-on-inverse)':'var(--color-text-muted)'}" font-family="var(--font-heading)">${done?'了':'試'}</text></svg>`;

// ---------- セッション ----------
let run=null,timer=null;
function start(mode,arg){let q=[];
 if(mode==='daily')q=buildDaily();else if(mode==='relay'){q=buildDaily(arg);if(!q.length)q=buildWeak().slice(0,arg)}else if(mode==='weak')q=buildWeak();else if(mode==='skill')q=buildSkill(arg);else if(mode==='boss')q=buildBoss(arg);else if(mode==='mock')q=buildMock();else if(mode==='diag')q=buildDiag();
 run={wr:{},mode,arg,queue:q,total:q.length,i:0,c:0,combo:0,maxc:0,xp:0,miss:[],seen:{},rq:{},lv0:lvl(D.xp),done:false,answered:0,det:{},sc:{},dg:{},ex:{}};
 clearInterval(timer);$('#bhud').hidden=mode!=='boss';
 if(mode==='boss'){misAdd('boss');const w=W.find(x=>x.id===arg);run.boss={hp:10,max:10,hearts:3};$('#bpic').innerHTML=SEAL(0);$('#bname').textContent='まとめ問題：'+(w?w.name:'');bossHud()}
 if(mode==='mock'){run.end=Date.now()+MOCKMIN*60000;run.mw={};timer=setInterval(()=>{const left=run.end-Date.now();$('#cnt').textContent=`残り ${Math.floor(Math.max(0,left)/60000)}:${String(Math.floor(Math.max(0,left)%60000/1000)).padStart(2,'0')}`;if(left<=0)finish()},500)}
 if(mode==='ta'){run.end=Date.now()+60000;timer=setInterval(()=>{const left=run.end-Date.now();$('#pg').style.width=Math.max(0,left/600)+'%';$('#cnt').textContent=Math.ceil(Math.max(0,left)/1000)+'秒';if(left<=0)finish()},100)}
 run.res=[];$('#dots').innerHTML='';
 show('play');next()}
function bossHud(){const b=run.boss;$('#hp').style.width=(b.hp/b.max*100)+'%';$('#hearts').innerHTML=Array.from({length:3},(_,i)=>`<span class="${i<b.hearts?'':'o'}">♥</span>`).join('')}
// 今日のクエストなどは5問ごとの「ラウンド」に区切る（小さなゴールで集中を保つ）
const ROUNDM=['daily','weak'],RN=5;
function roundPop(n,left){D.xp+=10;save();hud();banner(`ラウンド${n} 終了・${left>1?`あと${left}ラウンド`:'最後のラウンドです'}`);tone(660,.12,'triangle',.06);setTimeout(()=>tone(880,.16,'triangle',.06),120)}
function progress(){if(run.mode==='ta')return;if(run.mode==='mock'||run.mode==='diag'){$('#pg').style.width=(run.answered/run.total*100)+'%';if(run.mode==='diag')$('#cnt').textContent=`${run.answered}/${run.total}`;return}const tot=run.answered+run.queue.length+(run.lock?0:1);$('#pg').style.width=(tot?run.answered/tot*100:0)+'%';const bar=$('#pg').parentNode;bar.querySelectorAll('.tk').forEach(x=>x.remove());if(ROUNDM.includes(run.mode)&&tot>=10)for(let k=RN;k<tot;k+=RN)bar.insertAdjacentHTML('beforeend',`<span class="tk" style="left:${k/tot*100}%"></span>`);$('#cnt').textContent=run.mode==='boss'?`HP ${run.boss.hp}`:`${run.answered}/${tot}`}
function next(){if(run.done)return;let c;
 if(run.mode==='ta')c=pick(CARDS.filter(x=>!SK[x.sk].listen&&!SK[x.sk].write&&!isBase(x.sk)));else{if(!run.queue.length)return finish();c=run.queue.shift()}
 if(ROUNDM.includes(run.mode)&&run.answered>0&&run.answered%RN===0&&run.lastR!==run.answered&&run.answered+run.queue.length+1>=10){run.lastR=run.answered;const tot=run.answered+run.queue.length+1;roundPop(run.answered/RN,Math.ceil((tot-run.answered)/RN))}
 run.card=c;run.q=genQ(c);run.t0=Date.now();run.lock=false;run.hint=0;run.dk=false;$('#qex').innerHTML='';$('#qaux').innerHTML='';const q=run.q,w=W.find(x=>x.id===c.w);
 document.documentElement.style.setProperty('--color-world',w.col);$('#qt').textContent=SK[c.sk].name;$('#qq').innerHTML=bl(q.q);$('#qv').innerHTML=q.viz||'';
 $('#confRow')?.remove();$('#ch').classList.remove('locked');
 const isS=q.type==='speak';$('#spk').hidden=!isS;if(isS){$('#ord').hidden=true;$('#ch').hidden=true;$('#inp').hidden=true;$('#wr').hidden=true;$('#fb').hidden=true;$('#okb').hidden=true;run.inMode=false;$('#qbadge').textContent='スピーキング';speakUI(q);progress();hud();return}
 const isW=q.type==='write';$('#wr').hidden=!isW;if(isW){$('#ord').hidden=true;$('#ch').hidden=true;$('#inp').hidden=true;$('#fb').hidden=true;$('#okb').hidden=true;run.inMode=false;$('#qbadge').textContent=q.en?'英作文':'記述';writeUI(q);progress();hud();return}
 const isO=q.type==='order';run.inMode=!isO&&q.inp&&run.mode!=='ta'&&run.mode!=='boss'&&run.mode!=='mock'&&run.mode!=='diag'&&box(c.k)>=((accRecent()||0)>.9?1:D.easy?3:2);
 $('#qbadge').textContent=run.mode==='diag'?'診断':run.inMode?'入力チャレンジ XP×2':!D.cards[c.k]&&/daily|relay/.test(run.mode)?'NEW':D.cards[c.k]&&D.cards[c.k].due<=TODAY()&&/daily|relay/.test(run.mode)?'復習':'';
 $('#ord').hidden=!isO;$('#ch').hidden=isO||run.inMode;$('#inp').hidden=!run.inMode;$('#fb').hidden=true;$('#qc').classList.remove('shake');$('#oa').className='card oa';
 run.conf=null;run.askConf=!isO&&!run.inMode&&['daily','weak','skill','relay'].includes(run.mode)&&box(c.k)>=1&&Math.random()<.25;
 if(isO){run.sel=[];ord()}else if(run.inMode)inputUI(q);else{const long=q.ch.some(x=>plain(x).length>11);$('#ch').className='choices'+(long?' one':'');$('#ch').innerHTML=q.ch.map((x,i)=>`<button data-i="${i}"><span class="kbd">${i+1}</span><span>${x}</span></button>`).join('');if(run.askConf){$('#ch').insertAdjacentHTML('beforebegin','<div id="confRow" class="conf"><span>答える前に：自信は？</span><button class="ghost" data-conf="hi">ある</button><button class="ghost" data-conf="lo">ない</button></div>');$('#ch').classList.add('locked')}}
 if(q.listen){if(SP.ok&&(SP.voices.length||!speechSynthesis.getVoices().length)){$('#qq').innerHTML=q.q+`<div class="listen"><button class="lbtn" data-play="">${SPK}<span>もう一度きく</span></button><button class="sayb" data-play="" data-slow="1">ゆっくり</button></div>`;setTimeout(()=>speak(q.say,{force:true}),250)}
  else $('#qq').innerHTML=q.q+`<p class="note">この端末では英語の読み上げが使えないため、英文を表示しています。</p><div class="math">${esc(q.say)}</div>`}
 $('#okb').hidden=true;
 if(run.mode==='diag')$('#qaux').innerHTML='<button id="dunno" class="ghost dunno">わからない（とばす）</button>';else if(['daily','weak','skill','relay'].includes(run.mode)){if(D.easy)easyHelp(c,q);$('#qaux').insertAdjacentHTML('beforeend','<button id="dunno" class="ghost dunno">わからない</button>')}
 if(['daily','weak','skill','relay'].includes(run.mode)){const pw=pitWarn(c.sk);if(pw)$('#qex').insertAdjacentHTML('afterbegin',pw)}
 if((run.mode==='daily'||run.mode==='weak'||run.mode==='relay')&&(run.lc||0)<2&&D.total>=3&&!D.lseen[c.sk]&&!(D.sk[c.sk]&&D.sk[c.sk].n)&&showLesson(c.sk,'pre'))run.lc=(run.lc||0)+1;
 progress();hud()}
// 記述：字数（英語は語数）を数え、答え合わせで要素チェック → 自己採点
const wcount=(q,s)=>q.en?(s.trim().match(/[A-Za-z0-9'’-]+/g)||[]).length:s.replace(/\s/g,'').length;
// スピーキング：聞きとった英語とお手本を単語ごとにくらべる
const SEXP={"i'm":'i am',"you're":'you are',"he's":'he is',"she's":'she is',"it's":'it is',"we're":'we are',"they're":'they are',"don't":'do not',"doesn't":'does not',"didn't":'did not',"can't":'can not',cannot:'can not',"isn't":'is not',"aren't":'are not',"wasn't":'was not',"weren't":'were not',"won't":'will not',"i'll":'i will',"let's":'let us',"that's":'that is',"what's":'what is',"i've":'i have',"haven't":'have not',"hasn't":'has not'};
const SNUMW=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const stoks=s=>String(s).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean).flatMap(w=>(SEXP[w]||(/^\d+$/.test(w)&&+w<=20?SNUMW[+w]:w)).split(' ')).map(w=>w.replace(/^'+|'+$/g,''));
function smatch(target,heard){const T=stoks(target),H=stoks(heard),L=Array.from({length:T.length+1},()=>Array(H.length+1).fill(0));
 for(let i=T.length-1;i>=0;i--)for(let j=H.length-1;j>=0;j--)L[i][j]=T[i]===H[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 const ok=Array(T.length).fill(false);let i=0,j=0;while(i<T.length&&j<H.length){if(T[i]===H[j]){ok[i]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
 return{T,ok,score:T.length?ok.filter(Boolean).length/T.length:0}}
function listenOnce(){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};try{try{speechSynthesis.cancel()}catch(e){}const r=new SR();r.lang='en-US';r.interimResults=false;r.maxAlternatives=4;
 r.onresult=e=>fin({alts:[...e.results[0]].map(a=>a.transcript)});r.onerror=e=>fin({err:e.error});r.onend=()=>fin({alts:[]});r.start();setTimeout(()=>{try{r.stop()}catch(e){}},9000)}catch(e){fin({err:'start'})}})}
function smarkHtml(m,target){const o=String(target||'').split(/\s+/).filter(Boolean),W2=o.length===m.T.length?o:m.T;return W2.map((w,i)=>`<span class="${m.ok[i]?'sOk':'sNg'}">${esc(w)}</span>`).join(' ')}
async function speakTry(target,outEl,btn){if(btn.dataset.busy)return null;btn.dataset.busy=1;const lab=btn.innerHTML;btn.innerHTML='聞いています…';btn.classList.add('rec');const r=await listenOnce();btn.innerHTML=lab;btn.classList.remove('rec');delete btn.dataset.busy;
 if(r.err){outEl.innerHTML=`<p class="note">${/not-allowed|service-not-allowed/.test(r.err)?'マイクが使えません。ブラウザでマイクを許可するか、GitHub Pages 版で開いてください。':r.err==='no-speech'?'声が聞き取れませんでした。もう一度どうぞ。':'うまく聞きとれませんでした（'+esc(r.err)+'）'}</p>`;return null}
 if(!r.alts.length){outEl.innerHTML='<p class="note">声が聞き取れませんでした。もう一度どうぞ。</p>';return null}
 const best=r.alts.map(a=>smatch(target,a)).sort((a,b)=>b.score-a.score)[0],pc=Math.round(best.score*100);
 outEl.innerHTML=`<div class="sres"><b class="${pc>=80?'good':'bad'}">${pc}%</b> <span class="sw">${smarkHtml(best,target)}</span><p class="note">聞きとった英語：${esc(r.alts[0])}</p></div>`;return best}
function speakUI(q){run.sTry=0;$('#spT').innerHTML=kara(q.target);$('#spR').innerHTML='<p class="note">🔊 で聞いてから、🎤 を押して英語で言ってみましょう（80%以上で合格）</p>';$('#spM').disabled=false;$('#spSkip').disabled=false;$('#spT').className='card spT'}
async function speakGo(){const q=run.q;if(run.lock)return;const m=await speakTry(q.target,$('#spR'),$('#spM'));if(!m)return;run.sTry++;
 if(m.score>=.8){$('#spM').disabled=true;$('#spSkip').disabled=true;setTimeout(()=>judge(true,$('#spT'),null),700)}else if(run.sTry>=3){$('#spM').disabled=true;$('#spSkip').disabled=true;setTimeout(()=>judge(false,$('#spT'),null),900)}else $('#spR').insertAdjacentHTML('beforeend','<p class="note">赤い単語に気をつけて、もう一度！</p>')}
function writeUI(q){const t=$('#wtx');t.value='';t.disabled=false;t.lang=q.en?'en':'ja';t.placeholder=q.en?'Write in English…':'ここに書こう';$('#wsub').hidden=false;$('#wsub').disabled=false;$('#wres').hidden=true;$('#wres').innerHTML='';$('.wbox').className='wbox card';
 $('#wtip').textContent=q.tip||'';const up=()=>{const n=wcount(q,t.value),u=q.en?'語':'字';$('#wcnt').textContent=(q.min||q.max)?`${n}${u}（${q.min?q.min+'〜':''}${q.max?q.max:''}${u}）`:`${n}${u}`;$('#wcnt').className=(q.min&&n<q.min)||(q.max&&n>q.max)?'bad':'good'};t.oninput=up;up();setTimeout(()=>t.focus(),80)}
function writeCheck(){const q=run.q,t=$('#wtx'),v=t.value;if(run.lock||!v.trim())return;t.disabled=true;$('#wsub').hidden=true;const n=wcount(q,v),u=q.en?'語':'字';
 const nv=q.en?v.toLowerCase():kn(v);const rows=q.keys.map(([lab,kws])=>{const hit=kws.some(k=>k==='\n'?/\n\s*\S/.test(v.trim()):nv.includes(q.en?k.toLowerCase():kn(k)));return`<li class="${hit?'hit':'miss'}">${hit?'✓':'？'} ${lab}</li>`}).join('');
 const lenOk=!((q.min&&n<q.min)||(q.max&&n>q.max));
 $('#wres').innerHTML=`<div class="card wans"><p class="wl">模範解答</p><p class="wm">${q.model}</p>${q.exp?`<p class="fbx">${q.exp}</p>`:''}</div><div class="card"><p class="wl">チェック（キーワードの目安）</p><ul class="wchk">${rows}<li class="${lenOk?'hit':'miss'}">${lenOk?'✓':'？'} 字数・語数（${n}${u}）</li></ul><p class="note">？ は言いかえて書けていればOK。模範解答とくらべて自分で採点します</p></div><div class="wself"><button class="go" data-ws="2">◎ 書けた</button><button class="ghost" data-ws="1">△ おしい</button><button class="ghost" data-ws="0">✕ まだ</button></div>`;
 $('#wres').hidden=false;if(q.en&&SP.ok)speak(q.model,{el:$('#wres .wm')});setTimeout(()=>$('#wres').scrollIntoView({behavior:'smooth',block:'nearest'}),200)}
function writeSelf(s){if(run.lock)return;$('#wres .wself').remove();judge(s>=2,$('.wbox'),null)}
function inputUI(q){const p=q.inp,box=$('.ibox'),f=$('#ival');box.className='ibox card';$('#ipre').textContent=p.pre;$('#isuf').textContent=p.suf;f.value='';f.disabled=false;$('#isub').disabled=false;
 if(p.kb==='num'){f.readOnly=true;f.inputMode='none';$('#kp').hidden=false;$('#kp').innerHTML=['7','8','9','⌫','4','5','6','−','1','2','3','.','0','/'].map(k=>`<button data-k="${k}">${k}</button>`).join('')}
 else{f.readOnly=false;f.inputMode='text';$('#kp').hidden=p.term?false:true;if(p.term)$('#kp').innerHTML=`<button class="ghost ihelp" data-ih="hint">ヒント</button><button class="ghost ihelp" data-ih="mc">選択肢にする</button>`;setTimeout(()=>f.focus(),50)}}
// 用語の答え合わせ：カタカナとひらがな、全角と半角、記号のちがいは同じとみなす。1文字ちがいは「おしい」で正解
const kn=s=>String(s).normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[−ー－‐-]/g,'ー').replace(/[\s・･.,、。「」『』（）()]/g,'').toLowerCase();
const lev=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 9;const d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]};
function inHelp(k){const q=run.q;if(run.lock||!run.inMode)return;if(k==='hint'){const v=q.inp.val;$('#kp').querySelector('[data-ih="hint"]').outerHTML=`<span class="ihint">${[...v].length}文字・最初は「${[...v][0]}」</span>`;run.hinted=1;return}
 run.inMode=false;$('#inp').hidden=true;$('#qbadge').textContent='';const long=q.ch.some(x=>plain(x).length>11);$('#ch').hidden=false;$('#ch').className='choices'+(long?' one':'');$('#ch').innerHTML=q.ch.map((x,i)=>`<button data-i="${i}"><span class="kbd">${i+1}</span><span>${x}</span></button>`).join('')}
const norm=s=>String(s).replace(/[−ー－‐]/g,'-').replace(/[　\s]+/g,'').toLowerCase();
function hud(){const c=$('#combo');c.textContent=run.combo>=3?run.combo+'問連続正解':'';c.classList.remove('pop');void c.offsetWidth;if(run.combo>=3)c.classList.add('pop');$('#xpNow').textContent='+'+run.xp+' XP'}
function ord(){const q=run.q;$('#oa').innerHTML=run.sel.length?run.sel.map((w,k)=>`<button class="chip" data-o="${k}">${q.words[w]}</button>`).join(''):`<span class="ph">${q.ph||'下の単語を順番にタップ'}</span>`;
 $('#op').innerHTML=q.words.map((w,k)=>run.sel.includes(k)?`<button class="chip used" disabled>${w}</button>`:`<button class="chip" data-p="${k}">${w}</button>`).join('');$('#oc').disabled=run.sel.length!==q.words.length}
function answer(i,btn){if(run.lock||run.done||btn.disabled)return;run.pick=run.q.ch?plain(run.q.ch[i]):'';if(run.askConf&&!run.conf){banner('先に「自信」を選んでください');return}if(run.mode==='mock'||run.mode==='diag'){btn.classList.add('pick');return judge(i===run.q.ok,btn,run.q.traps?run.q.traps[i]:null)}[...$('#ch').children][run.q.ok].classList.add('right');judge(i===run.q.ok,btn,run.q.traps?run.q.traps[i]:null)}
function judge(ok,el,trap){if(run.lock||run.done)return;run.lock=true;const q=run.q,c=run.card,t=TODAY(),dt=Date.now()-run.t0,mode=run.mode;
 const st=D.sk[c.sk]||(D.sk[c.sk]={c:0,n:0});st.n++;D.total++;run.answered++;const lg=D.log[t]||(D.log[t]={n:0,c:0});lg.n++;
 const first=!run.seen[c.k];run.seen[c.k]=1;if(first&&mode==='daily'&&!D.daily[t]){D.dq={d:t,n:dqN()+1};if(D.dq.n>=DGOAL)D.daily[t]=1}if(first&&!D.cards[c.k])misAdd('new');const fast=dt<Math.min(16000,5000+plain(q.q).length*90)+(run.inMode?5000:0);
 if(first)srs(c.k,ok,fast);if(first&&run.hint&&ok&&D.cards[c.k]){D.cards[c.k].b=Math.min(D.cards[c.k].b,1);D.cards[c.k].due=t+1}const sc=run.sc[c.sk]||(run.sc[c.sk]=[0,0]);sc[1]++;if(ok)sc[0]++;if(mode==='diag'){if(first)run.dg[c.sk]=ok;if(ok){st.c++;lg.c++;run.c++}else run.miss.push(q);save();progress();return setTimeout(next,300)}if(run.conf&&first){D.cal=D.cal||{hiOk:0,hiNg:0,loOk:0,loNg:0};D.cal[(run.conf==='hi'?'hi':'lo')+(ok?'Ok':'Ng')]++;if(run.conf==='hi'&&!ok&&D.cards[c.k]){D.cards[c.k].hc=1;D.cards[c.k].due=t+1}}if(mode==='mock'){const r=run.mw[c.w]||(run.mw[c.w]=[0,0]);r[1]++;if(ok)r[0]++}
 const now=Date.now();if(now-D.sess.last>5*60000){D.sess.start=now;D.sess.brk=0}D.sess.last=now;
 if(ok){st.c++;lg.c++;run.c++;run.combo++;run.maxc=Math.max(run.maxc,run.combo);misAdd('right');misAdd('combo',run.combo,true);if(run.inMode)misAdd('inp');let g=Math.round((10+Math.min(run.combo,10)*2+(fast&&mode!=='ta'?5:0))*(run.inMode?2:1)*(run.hint?.5:1));run.xp+=g;D.xp+=g;
  run.wr[c.sk]=0;if(run.combo>=5&&mode!=='ta'){if(!$('#play').classList.contains('fever')){$('#play').classList.add('fever');floatT('5問連続正解：XP 1.5倍',$('#qc'),'fev');misAdd('fever')}g=Math.round(g*1.5);run.xp+=g-Math.round(g/1.5);D.xp+=g-Math.round(g/1.5)}const stay=['daily','weak','skill','relay'].includes(mode)&&!D.auto&&q.type!=='write'&&q.type!=='speak';react(true,stay);el.classList.add('right');tone(523+run.combo*30,.12);tone(784+run.combo*30,.16,'triangle',.12,.08);
  if(mode==='boss'){const b=run.boss,dmg=run.combo>=3?2:1;b.hp=Math.max(0,b.hp-dmg);const bp=$('#bpic');bp.classList.remove('hit');void bp.offsetWidth;bp.classList.add('hit');floatT((dmg>1?'会心！ ':'')+'-'+dmg,bp,'dmg');bossHud();if(b.hp<=0){save();return setTimeout(finish,600)}}
  save();progress();hud();if(stay)return okSheet(q,c,g,first);
  if(mode!=='ta'&&q.say&&(D.snd||q.listen)&&SP.ok){$('#qv').innerHTML=`<div class="reveal">${kara(q.say)}</div>`;const t0=Date.now();speak(q.say,{el:$('#qv'),force:q.listen}).then(()=>setTimeout(next,Math.max(250,700-(Date.now()-t0))));return}
  setTimeout(next,mode==='ta'||mode==='mock'?300:750);return}
 run.wr[c.sk]=(run.wr[c.sk]||0)+1;react(false);if(!run.dk)el.classList.add('wrong');run.combo=0;$('#play').classList.remove('fever');run.miss.push(q);if(!run.dk){$('#qc').classList.add('shake');tone(150,.3,'sawtooth',.07)}else if(q.ch&&!run.inMode)[...$('#ch').children][q.ok]?.classList.add('right');if(trap)D.traps[trap]=(D.traps[trap]||0)+1;
 if(mode==='daily'||mode==='relay'||mode==='weak'||mode==='skill'){const n=run.rq[c.k]||0;if(n<2){run.rq[c.k]=n+1;run.queue.splice(Math.min(3,run.queue.length),0,c)}}
 if(mode==='boss'){const b=run.boss;b.hearts--;const bp=$('#bpic');bp.classList.remove('atk');void bp.offsetWidth;bp.classList.add('atk');bossHud()}
 save();progress();hud();
 if(mode==='ta')return setTimeout(next,1300);if(mode==='mock'){el.classList.remove('wrong');return setTimeout(next,350)}
 const ans=q.type==='order'?q.ansH:run.inMode?q.inp.pre+' '+q.inp.val+q.inp.suf:q.ansH;
 const hp=q.type==='order'||q.type==='write'||q.type==='speak'?null:pitHit(c.sk,trap,run.inMode?($('#ival').value||''):run.pick||'',plain(q.q));$('#fbH').textContent=q.type==='speak'?'お手本をまねしてみましょう':q.type==='write'?'もう一度書いてみましょう':hp?'ハマりポイント：'+hp.name:trap?'不正解（'+trap+'）':run.dk?'ここで覚えましょう':'不正解';$('#fb').classList.remove('okay');$('#fbH').classList.toggle('neutral',run.dk||q.type==='speak'||q.type==='write');
 const gm=run.conf==='hi'?'<p class="gm">自信があったのに間違えた問題は、ここで直すと記憶に残りやすくなります。明日もう一度出します。</p>':'';
 // 間違えたとき：正解 → 選んだ答えのどこがちがうか → 正解の理由 → 図 の順。ほかの選択肢の説明は「くわしく」に
 const ex=expParts(q),mine=!run.inMode&&run.pick?ex.why.find(w=>w.ch===run.pick):null,rest=ex.why.filter(w=>w!==mine);
 const one=hp?`<p class="pitone">✓ ${esc(hp.check)}</p>`:gm,lessonB=run.wr[c.sk]>=2&&SK[c.sk].lesson?`<button class="sayb" data-learn="${c.sk}" data-help="1">30秒レッスンを見る</button>`:'',
  gl=glossFor(q),glH=gl.length?`<details class="gloss"><summary>用語メモ（${gl.length}）</summary><dl>${gl.map(([t,d])=>`<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></details>`:'',
  more=whyHtml(rest)+(hp?pitCard(hp,'hit')+gm:'')+(mode==='daily'||mode==='relay'||mode==='weak'||mode==='skill'?'<p class="note">この問題は、少しあとでもう一度出ます。</p>':'')+lessonB;
 $('#fbE').innerHTML=q.type==='write'?`<p>模範解答を見ながら、書き直すつもりで読みましょう。少しあとでもう一度出ます。</p>`:`<p>正解は <span class="ok">${ans}</span></p>${q.say&&(q.say!==q.ansH||q.listen)?`<p class="sayline">${kara(q.say)}</p>`:''}${mine?`<div class="mine"><b>選んだ答え：${esc(mine.ch)}</b><p>${mine.d}</p></div>`:''}${ex.core?`<p class="fbx">${ex.core}</p>`:''}${one}${q.evz||''}${glH}${more?`<details class="fbmore"${D.easy||run.wr[c.sk]>=2?' open':''}><summary>くわしく</summary>${more}</details>`:''}`;
 const bp=['daily','weak','skill'].includes(mode)&&run.wr[c.sk]>=2&&!run.det[c.sk]?preFor(c.sk):null;if(bp&&D.easy)detour(c.sk,bp,true);
 $('#sayrow').innerHTML=(q.say&&SP.ok?sayBtns():'')+(bp?D.easy?`<p class="note back">2回つまずいたので、土台「${esc(SK[bp].name)}」を3問はさむよ</p>`:`<button class="sayb back" data-det="${bp}">土台に戻る：${esc(SK[bp].name)}（3問）</button>`:'');$('#nx').textContent=mode==='boss'&&run.boss.hearts<=0?'結果を見る':'次へ';openFb();
 speak(q.say,{el:$('#fbE'),force:q.listen});}
// ---------- やさしめモード：お手本とヒント（手助けをだんだん減らす） ----------
// 箱0：お手本を開いて見せる／箱1：お手本はたたんでおく／箱2まで：ヒントあり／箱3から：自力
const hasSteps=v=>{const m=/<div class="steps" data-n="(\d+)"/.exec(v||'');return m&&+m[1]>=2?+m[1]:0};
function fadeSteps(html,k){const d=document.createElement('div');d.innerHTML=html;const st=d.querySelector('.steps');if(!st)return'';
 return vSteps([...st.querySelectorAll('template')].slice(0,k).map(t=>({s:t.content.querySelector('.sf')?.innerHTML||'',c:t.content.querySelector('.scap')?.innerHTML||''})))}
function exampleOf(c,q){const S=SK[c.sk];
 if(c.i<0)for(let k=0;k<8;k++){let e;try{e=S.g()}catch(x){continue}if(plain(e.q)!==plain(q.q)&&e.ansH!==q.ansH)return`<div class="wexq">${bl(e.q)}${e.viz||''}</div><p class="wexa">答え：<b>${e.ansH}</b></p>${e.evz||''}<p class="fbx">${e.exp}</p>`}
 const L=S.lesson;if(L)return`<p class="lexq"><b>例題</b>${L.q}</p><div class="lexa">${L.a}</div>`;
 if(c.i>=0&&S.keys&&S.keys.length>1){const j=(c.i+1+Math.floor(Math.random()*(S.keys.length-1)))%S.keys.length,e=S.gi(j);return`<div class="wexq">${bl(e.q)}</div><p class="wexa">答え：<b>${e.ansH}</b></p>${e.evz||''}<p class="fbx">${e.exp}</p>`}return''}
function easyHelp(c,q){const b=box(c.k);if(q.type==='write'||q.type==='speak')return;
 if(b<=1&&!run.ex[c.sk]){run.ex[c.sk]=1;const ex=exampleOf(c,q);if(ex)$('#qex').innerHTML=`<details class="wex"${b===0?' open':''}><summary>お手本：似た問題の解き方</summary><div class="wexb">${ex}</div></details>`}
 const n=hasSteps(q.evz),two=!run.inMode&&q.type!=='order'&&q.ch&&q.ch.length>2;
 if(b<=2&&(n||two))$('#qaux').innerHTML=`<button class="ghost qhint" data-hint="1">ヒント：${n?'途中までの手順を見る':'選択肢を2つにへらす'}</button>`}
function useHint(){const q=run.q;if(!run||run.lock||run.hint)return;run.hint=1;const n=hasSteps(q.evz);
 if(n){const k=Math.max(1,n-(box(run.card.k)>=1?2:1));$('#qaux').querySelector('[data-hint]').outerHTML=`<div class="qhintb"><p class="note">途中までの手順。続きは自分で考えてみましょう（ヒントを使った問題は、明日もう一度出ます）</p>${fadeSteps(q.evz,k)}</div>`}
 else{const keep=[q.ok,sh([...q.ch.keys()].filter(i=>i!==q.ok))[0]];[...$('#ch').children].forEach((b,i)=>{if(!keep.includes(i)){b.disabled=true;b.classList.add('gone')}});$('#qaux').querySelector('[data-hint]').outerHTML='<p class="note">2つに絞りました。どちらでしょう？（ヒントを使った問題は、明日もう一度出ます）</p>'}}
// ---------- つまずき診断の画面 ----------
const gradeOf=sk=>{const m=/^(s6|c[123])-/.exec(sk);if(m)return{s6:'小6',c1:'中1',c2:'中2',c3:'中3'}[m[1]];const w=W.find(x=>x.sk.includes(sk));return w?w.name:''};
function diagRes(res,r){const gaps=res.filter(sk=>!r[sk]),first=gaps[0];
 return`<div class="st dgres" style="text-align:left"><h2>土台のチェック（やさしい順）</h2><ol class="dgl">${res.map(sk=>`<li class="${r[sk]?'dok':'dng'}"><span class="dgm">${r[sk]?'✓':'✗'}</span><span class="dgn">${esc(SK[sk].name)}</span><span class="dgg">${esc(gradeOf(sk))}</span></li>`).join('')}</ol>
 ${first?`<div class="dgnext"><p>まずはここから：<b>${esc(SK[first].name)}</b></p><p class="note">いちばん下でつまずいたところから直すのが近道。上の学年の問題は、ここが土台になっている。</p><button class="go" data-sk="${first}">「${esc(SK[first].name)}」を練習する</button>${gaps.length>=3&&!D.easy?`<button class="ghost" id="easyOn" style="margin-top:8px;width:100%">やさしめモードをオンにする</button><p class="note">やさしめの問題から始めて、お手本とヒントつきで練習できるモード。</p>`:''}</div>`:'<p class="note">✓ がそろった！ つまずいたら、また診断しよう。</p>'}
 <p class="note">✗ のところは「土台」として、今日のクエストに少しずつ出ます。直せたら自動で消えます。</p></div>`}
function diagHome(){const n=(CONFIG.diag||[]).length;if(!n)return'';const r=D.diagR,gaps=Object.keys(D.gap);
 if(r&&!gaps.length&&r.d<TODAY()-30)return`<button class="ghost tlink" id="diagGo">つまずき診断をもう一度（${n}問）</button>`;
 return`<div class="tcard diag"><h3>つまずき診断</h3>${r?`<p>${dayStr(r.d)}に診断。${gaps.length?`直している土台：${gaps.slice(0,3).map(sk=>esc(SK[sk].name)).join('・')}${gaps.length>3?` ほか${gaps.length-3}つ`:''}（今日のクエストに少しずつ出ます）`:'つまずきは見つかりませんでした。'}</p>`:`<p>${n}問・約10分。どこでつまずいているかを見つけて、そこから練習できる。わからない問題は「わからない」でOK。</p>`}<button class="${r?'ghost':'go'}" id="diagGo">${r?'もう一度診断する':'診断を受ける'}</button>${D.easy?'<p class="note">やさしめモード：オン（設定で変えられます）</p>':''}</div>`}
function autoUI(){$('#autoSet').innerHTML=`<h2>正解したあと</h2><p class="note">${D.auto?'解説を出さずに、すぐ次の問題へ進みます。':'短い解説を出し、「次へ」で進みます。'}</p><button class="ghost wide" id="autoTg">${D.auto?'解説を読んでから進む':'すぐ次へ進む'}</button>`}
function easyUI(){autoUI();$('#easySet').innerHTML=`<h2>やさしめモード${D.easy?'（オン）':''}</h2><p class="note">慣れないテーマや、久しぶりに戻ったときにオンにする。正答率8割くらいの、やさしめのところから始めます。</p><ul class="note easyl"><li>新しい問題は1日4問まで。前の章から順番に</li><li>はじめての問題には「お手本」（似た問題の解き方）</li><li>「ヒント」で、手順を途中まで見られる</li><li>同じところで2回間違えたら、自動で土台の問題をはさむ</li><li>慣れてきたら、お手本とヒントはだんだん出なくなる</li></ul><button class="${D.easy?'ghost':'go'} wide" id="easyTg">${D.easy?'オフにする':'オンにする'}</button>`}
const expParts=q=>splitExp(q.exp,(q.ch||[]).filter((_,i)=>i!==q.ok).map(plain));
const whyHtml=ws=>ws.length?`<dl class="whyng">${ws.map(w=>`<dt>${esc(w.ch)}</dt><dd>${w.d}</dd>`).join('')}</dl>`:'';
function openFb(){$('#fb').hidden=false;$('#fb .sheet-in').scrollTop=0;$('#nx').focus({preventScroll:true});requestAnimationFrame(()=>{document.body.style.setProperty('--sheet-h',$('#fb').offsetHeight+'px')})}
// 正解したとき：理由を短く見せて、自分のタイミングで次へ。まぐれ当たりは「勘で選んだ」で翌日にもう一度
function okSheet(q,c,g,first){const ex=expParts(q),four=!run.inMode&&q.type!=='order';$('#okb').hidden=true;$('#fb').classList.add('okay');$('#fbH').classList.remove('neutral');$('#fbH').innerHTML=`正解<span class="xpg">+${g} XP</span>`;
 $('#fbE').innerHTML=(run.inMode||q.type==='order'?`<p><span class="ok">${run.inMode?`${q.inp.pre} ${q.inp.val}${q.inp.suf}`:q.ansH}</span></p>`:'')+(q.say?`<p class="sayline">${kara(q.say)}</p>`:'')+(ex.core?`<p class="fbx">${ex.core}</p>`:'')+(ex.why.length||q.evz?`<details class="fbmore"><summary>${q.evz?(ex.why.length?'図と':'図'):''}${ex.why.length?'ほかの選択肢':''}</summary>${q.evz||''}${whyHtml(ex.why)}</details>`:'');
 $('#sayrow').innerHTML=(q.say&&SP.ok?sayBtns():'')+(first&&four?'<button id="guess" class="sayb guess">勘で選んだ</button>':'');$('#nx').textContent='次へ';openFb();if(q.say)speak(q.say,{el:$('#fbE'),force:q.listen})}
function markGuess(b){const c=run.card,s=D.cards[c.k];if(s){s.b=Math.min(s.b,1);s.due=TODAY()+1;save()}b.outerHTML='<p class="note">明日もう一度出します。</p>'}
const PRAISE=['正解','正解・その調子です','正解・よく思い出せました','正解・確実です','正解・積み重ねが効いています'];
const GROW=['間違いは、その場で直すと記憶に残りやすくなります。','思い出そうとした分だけ、答えを見たときに覚えやすくなります。','どこで迷ったかがわかれば、次は選び分けられます。','今日の間違いは、明日もう一度出ます。そこで思い出せれば十分です。'];
function react(ok,stay){run.res.push(ok);$('#dots').innerHTML=run.res.slice(-30).map(r=>`<i class="${r?'':'x'}"></i>`).join('');
 
 try{navigator.vibrate&&navigator.vibrate(ok?12:[30,40,30])}catch(e){}
 if(ok&&!stay&&run.mode!=='ta'){$('#okT').textContent=pick(PRAISE);$('#okb').hidden=false}}
function submitInput(){if(run.lock)return;const q=run.q,v=$('#ival').value;if(!v.trim())return;let ok=norm(v)===norm(q.inp.val);if(!ok&&q.inp.term){const kv=kn(v);ok=[q.inp.val,...(q.inp.alts||[])].some(x=>kn(x)===kv);if(!ok&&/^[ぁ-んー]+$/.test(kv)&&/[一-龥]/.test(q.inp.val)&&run.kTry!==q){run.kTry=q;floatT('漢字に変換しましょう',$('.ibox'),'fev');$('#ival').focus();return}if(!ok&&kn(q.inp.val).length>=4&&lev(kv,kn(q.inp.val))<=1){ok=true;floatT('おしい！正しくは「'+q.inp.val+'」',$('.ibox'),'fev')}}$('#ival').disabled=true;$('#isub').disabled=true;judge(ok,$('.ibox'),null)}
function afterFb(){if(run.mode==='boss'&&run.boss.hearts<=0)return finish();if(run.mode==='boss'&&!run.queue.length)return finish();next()}

function finish(){if(!run||run.done)return;run.done=true;clearInterval(timer);try{speechSynthesis.cancel()}catch(e){}
 const t=TODAY(),m=run.mode;let head,sub,extra='';
 if(m==='ta'){const nb=run.c>D.ta;if(nb)D.ta=run.c;head=`${run.c}<small style="font-size:.35em"> 問</small>`;sub=nb?'自己ベスト更新！':`自己ベスト ${D.ta} 問`}
 else if(m==='mock'){const sc=Math.round(run.c/run.total*100),prev=(D.mock||[]).slice(-1)[0];D.mock=(D.mock||[]).concat([{d:t,s:sc,w:run.mw}]).slice(-30);head=`${sc}<small style="font-size:.35em"> 点</small>`;sub=prev?`前回 ${prev.s} 点（${sc-prev.s>=0?'+':''}${sc-prev.s}）`:'はじめての実戦模試';
  const ws=W.filter(w=>run.mw[w.id]).map(w=>{const[c,n]=run.mw[w.id];return`<div class="row"><span>${esc(w.name)}</span><div class="bar"><i style="width:${c/n*100}%;background:${w.col}"></i></div><b>${c}/${n}</b></div>`}).join('');
  const un=run.total-run.answered;extra=`<div class="st" style="text-align:left"><h2>分野別の得点</h2>${ws}${un?`<p class="note">時間切れで ${un} 問が未回答（0点あつかい）。時間配分も実力のうち！</p>`:''}</div>`}
 else if(m==='boss'){const b=run.boss,win=b.hp<=0,st=win?b.hearts:0;head=win?'クリア！':'もう一歩';sub=win?`ミス ${3-b.hearts} 回でクリア`:'解説を読み、単元を復習してから再挑戦しましょう';
  if(win){extra=`<div class="stars">${starH(st)}</div>`;if(!D.boss[run.arg]){const bw=W.find(x=>x.id===run.arg);if(bw&&bw.why&&bw.why.u&&!(D.myuse||{})[bw.id])modal(useAsk(bw),'あとで')}D.boss[run.arg]=Math.max(D.boss[run.arg]||0,st);tone(523,.15);tone(659,.15,'triangle',.12,.12);tone(784,.25,'triangle',.12,.24)}}
 else if(m==='diag'){const res=(CONFIG.diag||[]).filter(sk=>sk in run.dg),gaps=res.filter(sk=>!run.dg[sk]);D.diagR={d:t,r:run.dg};for(const sk of res){if(run.dg[sk])delete D.gap[sk];else D.gap[sk]=t}
  head=`${run.c}<small style="font-size:.35em"> / ${run.answered}</small>`;sub=gaps.length?`つまずきが ${gaps.length} か所 見つかりました。ここから直せば、上の問題も解けるようになる`:'土台はばっちり！ 今日のクエストへ進みましょう';extra=diagRes(res,run.dg)}
 else{head=`${run.c}<small style="font-size:.35em"> / ${run.answered}</small>`;sub=m==='daily'?'今日のクエスト クリア！':m==='relay'?relayDone():'おつかれさまでした';
  if(m==='daily'&&!D.daily[t]){D.daily[t]=1}}
 // 単元の習得（★3 に届いた単元はライブラリに記録）
 {const nw=ALL.filter(sk=>!D.guard[sk]&&stars5(sk)>=3);nw.forEach(sk=>D.guard[sk]=t);if(nw.length)modal(`<h2>単元を習得しました</h2><p>${nw.map(sk=>'「'+esc(SK[sk].name)+'」').join('<br>')}</p><p class="note">★3まで覚えた単元です。ライブラリに記録しました。</p>`)}
 if(m!=='diag')for(const sk of Object.keys(D.gap)){const s=run.sc[sk];if((s&&s[1]>=3&&s[0]/s[1]>=.8)||stars5(sk)>=2){delete D.gap[sk];modal(`<h2>土台クリア！</h2><p>「${esc(SK[sk].name)}」のつまずきを直せた。<br>土台がしっかりすると、その先の問題も解きやすくなります。</p>`,'よくできました')}}
 const L2=lvl(D.xp);
 if(Date.now()-D.sess.start>25*60000&&!D.sess.brk){D.sess.brk=1;modal('<h2>ひと休みしましょう</h2><p>25分以上続けています。<br>目を休めて、水を飲み、少し体を動かしましょう。<br>今日の分が終わっていれば、続きは明日のほうが効果的です。</p>','休憩する')}
 save();const up=L2>run.lv0;if(up)[523,659,784,1047].forEach((f,i)=>tone(f,.18,'triangle',.12,i*.11));
 $('#resC').innerHTML=`<p class="rtitle">${m==='ta'?'タイムアップ！':m==='diag'?'つまずき診断 結果':m==='mock'?'実戦模試 結果':m==='boss'?'まとめ問題':'クリア！'}</p><div class="dg big">${head}</div>${extra}<p>${sub}</p><p>最大 ${run.maxc} 問連続正解 ・ ${run.xp} XP</p>${up?`<span class="lvup">レベルアップ！ Lv.${L2}</span>`:''}${run.miss.length&&['daily','relay','weak','skill'].includes(m)?`<p class="note">${pick(GROW)}</p>`:''}`;
 $('#again').textContent=m==='daily'?'おかわり：苦手を10問':m==='relay'?relayLabel():'もう一回';
 $('#rev').innerHTML=run.miss.length?`<h2 class="sec">ふりかえり（${new Set(run.miss.map(q=>q.card)).size}問）</h2>`+run.miss.map((q,k)=>run.miss.findIndex(x=>x.card===q.card)!==k?'':`<div class="rv">${bl(q.q)}${q.viz||''}<p>正解：<span class="ok">${q.ansH}</span></p>${q.say?`<p class="sayline">${kara(q.say)}</p>`:''}${(()=>{const x=expParts(q);return(x.core?`<p>${x.core}</p>`:'')+(x.why.length||q.evz?`<details class="fbmore"><summary>${q.evz?(x.why.length?'図と':'図'):''}${x.why.length?'ほかの選択肢':''}</summary>${q.evz||''}${whyHtml(x.why)}</details>`:'')})()}${q.say&&SP.ok?sayBtns(k):''}</div>`).join(''):'<p class="note center">ノーミスでした。</p>';
 show('result')}

// ---------- 音声の設定 ----------
function voiceUI(){const r=D.rate||'normal',vs=SP.voices;$('#snd2').textContent=D.snd?'音：オン（タップでオフ）':'音：オフ（タップでオン）';
 if(!CONFIG.speech){$('#vB').innerHTML='';return}
 $('#vB').innerHTML=!SP.ok?'<p>このブラウザは読み上げに対応していません。</p>':`<div class="st"><h2>英語の声</h2>${vs.length?`<select id="vsel" class="vsel">${vs.map(v=>`<option value="${esc(v.name)}"${SP.voice&&v.name===SP.voice.name?' selected':''}>${esc(v.name)}（${esc(v.lang)}）${vScore(v)>=6?' ★おすすめ':''}</option>`).join('')}</select>`:'<p>英語の声が見つかりません。</p>'}
 <p class="note">★のついた声（Natural・Neural・Enhanced など）ほど自然です。最初は自動でいちばん自然な声を選んでいます。</p></div>
 <div class="st"><h2>話す速さ</h2><div class="rates">${[['slow','ゆっくり'],['normal','ふつう'],['fast','はやい']].map(([k,n])=>`<button data-rate="${k}" class="${k===r?'on':''}">${n}</button>`).join('')}</div>
 <p class="vtest" id="vtest">${kara("Hello! Let's study English together.")}</p><button id="vtry" class="go">${SPK} ためしに聞く</button></div>
 <div class="st"><h2>もっと自然な声にするには</h2><p class="note" style="margin:0">iPhone・iPad：設定 → アクセシビリティ → 読み上げコンテンツ → 声 → 英語 で、「拡張」や「プレミアム」の声をダウンロードすると、ここで選べるようになります。<br>Android：設定 → 音声の出力（テキスト読み上げ）で Google の音声データの英語（米国）をダウンロードします。<br>パソコンの Chrome や Edge では、名前に「Google」「Natural」「Online」がつく声がきれいです。</p></div>`}
document.addEventListener('change',e=>{if(e.target.id==='vsel'){D.voice=e.target.value;save();SP.voice=SP.voices.find(v=>v.name===D.voice)||SP.voice;speak("Hello! Let's study English together.",{force:true,el:$('#vtest')})}});
document.addEventListener('pointerdown',unlockSpeech,{once:true});
// ---------- ミニレッスン ----------
// pre：新しいスキルの最初（スキップ可）／world：ワールド画面の「学ぶ」／help：同じスキルで2回続けて間違えたとき
let lctx=null;
function showLesson(sk,mode){const L=SK[sk]&&SK[sk].lesson;if(!L)return false;document.querySelector('#lesson .ltag').textContent='30秒レッスン';misAdd('lesson');lctx={sk,mode};$('#lT').textContent=SK[sk].name;
 $('#lB').innerHTML=`${L.v||''}<ul class="lpts">${L.p.map((x,i)=>`<li class="a-up" style="animation-delay:${.15+i*.25}s">${x}</li>`).join('')}</ul><div class="lex"><p class="lexq"><b>例題</b>${L.q}</p><button class="ghost lreveal">まず考えてから、解き方を見る</button><div class="lexa" hidden>${L.a}</div></div>`;
 $('#lGo').textContent=mode==='world'?'このスキルを練習する':'解いてみる';$('#lClose').hidden=false;$('#lGo').hidden=false;$('#lClose').textContent=mode==='pre'?'スキップ':'閉じる';
 $('#lesson').hidden=false;$('#lesson').scrollTop=0;D.lseen[sk]=1;save();return true}
function closeLesson(go){$('#lesson').hidden=true;const c=lctx;lctx=null;if(!c)return;if(c.mode==='world'){if(go)start('skill',c.sk);return}if(run&&!run.done)run.t0=Date.now()}
// ---------- ライブラリ（用語集・習得した単元・まとめ問題） ----------
function dex(){const gl=GLOSS.length?`<h2 class="sec">用語集（${GLOSS.length}語）</h2><input id="glQ" class="glq" type="search" placeholder="用語や説明の言葉で探す" aria-label="用語を探す"><dl class="glist">${GLOSS.map(([t,d])=>`<div data-g="${esc((t+' '+d).toLowerCase())}"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl><p class="note" id="glN"></p>`:'';
 const done=ALL.filter(sk=>D.guard[sk]);
 const mast=`<h2 class="sec">習得した単元（${done.length}/${ALL.length}）</h2><p class="note">★3まで覚えた単元です。</p>${done.length?`<div class="libl">${done.map(sk=>`<div><b>${esc(SK[sk].name)}</b><small>${dayStr(D.guard[sk])}</small></div>`).join('')}</div>`:'<p class="note">まだありません。今日のクエストを続けると増えていきます。</p>'}`;
 const boss=`<h2 class="sec">まとめ問題（${Object.keys(D.boss).length}/${W.length}）</h2><div class="libl">${W.map(w=>`<div class="${D.boss[w.id]?'':'lock'}"><span class="seal">${SEAL(D.boss[w.id])}</span><b>${esc(w.name)}</b><small>${D.boss[w.id]?starH(D.boss[w.id]):'未挑戦'}</small></div>`).join('')}</div>`;
 $('#dexB').innerHTML=mast+boss+gl;show('dex');
 const inp=$('#glQ');if(inp)inp.oninput=()=>{const v=inp.value.trim().toLowerCase();let n=0;document.querySelectorAll('#dexB .glist>div').forEach(e=>{const on=!v||e.dataset.g.includes(v);e.hidden=!on;if(on)n++});$('#glN').textContent=v?(n?`${n}語`:'見つかりませんでした'):''}}
function heat(){const t=TODAY(),weeks=12,cell=22,startD=t-(weeks*7-1)-((new Date(t*864e5).getUTCDay()+6)%7)+6;let g='';const max=Math.max(DGOAL,...Object.values(D.log).map(l=>l.n||0));
 for(let i=0;i<weeks*7;i++){const d=t-(weeks*7-1)+i,n=D.log[d]?.n||0,col=Math.floor(i/7),row=i%7,a=n?.25+.75*Math.min(1,n/max):0;
  g+=`<rect x="${col*cell+28}" y="${row*cell+6}" width="${cell-4}" height="${cell-4}" rx="4" fill="${n?'var(--color-success)':'currentColor'}" fill-opacity="${n?a.toFixed(2):.08}"><title>${dayStr(d)}：${n}問</title></rect>`}
 return`<svg viewBox="0 0 ${weeks*cell+32} ${7*cell+26}" role="img" aria-label="12週間の学習カレンダー">${g}<text x="28" y="${7*cell+22}" font-size="11" fill="currentColor">12週前</text><text x="${weeks*cell+28}" y="${7*cell+22}" font-size="11" text-anchor="end" fill="currentColor">今日</text></svg>`}

// ---------- 実戦模試（CONFIG.exam のときだけ。おとなでは未使用） ----------
function examHtml(){if(!CONFIG.exam)return'';const ms=D.mock||[],last=ms.slice(-1)[0],goal=null;
 const spark=ms.length>1?`<svg viewBox="0 0 220 60" class="spk2"><polyline fill="none" stroke="var(--color-danger)" stroke-width="3" points="${ms.slice(-10).map((m,i,a)=>`${10+i*(200/Math.max(1,a.length-1))},${55-m.s*.5}`).join(' ')}"/>${goal?`<line x1="0" x2="220" y1="${55-goal*.5}" y2="${55-goal*.5}" stroke="var(--color-success)" stroke-dasharray="4 3"/>`:''}</svg>`:'';
 const weakW=last?W.filter(w=>last.w[w.id]).map(w=>[w,last.w[w.id][0]/last.w[w.id][1]]).sort((a,b)=>a[1]-b[1]).slice(0,2).filter(x=>x[1]<1):[];
 return`<div class="tcard exam"><h3>実戦模試（${MOCKN}問・${MOCKMIN}分）</h3><p>本番と同じく、時間内に解いて最後にまとめて答え合わせ。${goal?`この教科の目標は <b>${goal}点</b>。`:''}</p>${last?`<p>前回 <b>${last.s}点</b>${goal?`（目標まで ${Math.max(0,goal-last.s)} 点）`:''}${weakW.length?`　弱い分野：${weakW.map(([w])=>esc(w.name)).join('・')}`:''}</p>`:''}${spark}<button class="go" id="mockGo">模試を受ける</button>${weakW.length?`<button class="ghost" data-w="${weakW[0][0].id}" style="margin-top:6px;width:100%">弱い分野「${esc(weakW[0][0].name)}」を練習</button>`:''}</div>`}
// ---------- 記録を守る：iPhone・iPad の Safari は、しばらく開かないと保存データが消えることがある ----------
const IOS=typeof navigator!=='undefined'&&(/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
const STANDALONE=typeof window!=='undefined'&&(navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));
const EMBED=typeof window!=='undefined'&&window.top!==window;
const RISKY=IOS&&!STANDALONE&&!EMBED;
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
function safeHtml(){const t=TODAY();if(RISKY&&!(D.iosHide>t))return`<div class="tcard safe"><h3>ホーム画面に追加する</h3><p>Safari のままだと、しばらく開かない日が続くと記録が消えることがあります。ホーム画面のアイコンから開けば消えません。</p><ol class="steps2"><li>下の「記録をコピー」で今の記録をコピー（メモなどに保存）</li><li>Safari の共有ボタン <b>⬆︎</b> →「ホーム画面に追加」</li><li>追加したアイコンで開き、どれかのテーマの 設定 →「記録の引っ越し」に貼りつけて読み込む</li></ol><p class="note">ホーム画面のアイコンと Safari では記録が別々に保存されるので、③で記録を移してください。</p><div class="btns"><button class="go" id="safeCopy">記録をコピー</button><button class="ghost" id="safeLater">あとで</button></div></div>`;
 const gap=t-(D.bak||D.first||t),lim=RISKY||EMBED?7:30;if(D.total>=30&&gap>=lim)return`<div class="tcard safe"><h3>記録のバックアップ</h3><p>${D.bak?`最後のバックアップから ${gap} 日。`:'まだバックアップしていません。'}コードをコピーしてメモなどに保存しておくと、端末をかえたときや記録が消えたときに戻せます。</p><div class="btns"><button class="go" id="safeCopy">記録をコピー</button><button class="ghost" id="safeLater">あとで</button></div></div>`;return''}
// ---------- 学び方の根拠（根拠の強い5つ）----------
const ST=(x,y,s,o='')=>vT(x,y,s,`${o} text-anchor="middle" font-size="12" font-weight="800" fill="currentColor"`);
function secretFigs(){const H='var(--color-highlight)';
 let p1='',p2='M30 30';for(let x=0;x<=260;x+=4){p1+=(x?'L':'M')+(30+x)+' '+(30+120*(1-Math.exp(-x/45)))}
 const rv=[50,120,200];let y=30,lx=30;for(const r of rv){for(let x=lx;x<=r+30;x+=4){const d=x-lx;p2+=` L${x} ${30+Math.min(110,(1-Math.exp(-d/(r===50?45:r===120?90:160)))*120)}`}p2+=` L${r+30} 30`;lx=r+30}for(let x=lx;x<=290;x+=4)p2+=` L${x} ${30+(1-Math.exp(-(x-lx)/260))*120}`;
 const f1=vS(320,190,`<line x1="30" y1="150" x2="300" y2="150" stroke="currentColor"/><line x1="30" y1="20" x2="30" y2="150" stroke="currentColor"/><path d="${p1}" fill="none" stroke="var(--p-gray-400)" stroke-width="3"/><path d="${p2}" fill="none" stroke="${H}" stroke-width="3"/>`+rv.map(r=>ST(r+30,168,'復習','font-size="10" fill="'+H+'"')).join('')+ST(250,138,'復習しないと…','font-size="10" fill="var(--p-gray-500)"')+ST(240,24,'思い出すたびに忘れにくくなる','font-size="10" fill="'+H+'"')+ST(14,90,'記憶','font-size="10"')+ST(170,186,'日にち →','font-size="10"'),'忘却曲線と復習');
 const cal=(x,n,lab,col)=>`<rect x="${x}" y="40" width="120" height="70" rx="12" fill="${col}" fill-opacity=".3"/>`+Array.from({length:n},(_,i)=>`<rect x="${x+12+i*36}" y="58" width="28" height="34" rx="6" fill="${col}"/>`).join('')+ST(x+60,132,lab);
 const f2=vS(320,170,cal(20,1,'1日に60分まとめて','var(--p-gray-400)')+cal(180,3,'20分×3日にわける',H)+ST(160,26,'同じ60分でも…')+ST(240,158,'こっちが長く残る！','fill="'+H+'"'),'分散学習');
 const f3=vS(320,170,`<rect x="20" y="30" width="125" height="100" rx="12" fill="var(--p-gray-400)" fill-opacity=".25"/><rect x="175" y="30" width="125" height="100" rx="12" fill="${H}" fill-opacity=".2"/>`+ST(82,60,'読み返す','font-size="14"')+ST(82,86,'わかった気になる','font-size="10"')+ST(82,104,'→ すぐ忘れる','font-size="10"')+ST(237,60,'思い出す','font-size="14"')+ST(237,86,'見ないで思い出す','font-size="10"')+ST(237,104,'→ 長く残る','font-size="10" fill="'+H+'"')+ST(160,158,'このアプリが選択肢を消して「書かせる」のはこのため','font-size="10"'),'想起練習');
 const f4=vS(320,180,[0,1,2,3].map(i=>`<rect x="${30+i*65}" y="${130-i*28}" width="60" height="${30+i*28}" rx="6" fill="${['var(--p-amber-400)','var(--p-world-1)','var(--p-world-2)',H][i]}" fill-opacity=".6"/>`+ST(60+i*65,124-i*28,['1問','1日','1週間','まとめ'][i],'font-size="11"')).join('')+ST(160,24,'小さな「できた」を積み重ねると')+ST(160,42,'「自分ならできる」が育つ',`fill="${H}"`),'自己効力感');
 const f5=vS(320,170,`<rect x="20" y="40" width="130" height="80" rx="12" fill="var(--p-gray-400)" fill-opacity=".25"/><rect x="170" y="40" width="130" height="80" rx="12" fill="${H}" fill-opacity=".2"/>`+ST(85,72,'「自分にはできない」','font-size="11"')+ST(85,96,'→ 挑戦しなくなる','font-size="10"')+ST(235,72,'「まだできない」','font-size="13" fill="'+H+'"')+ST(235,96,'→ 練習すれば伸びる','font-size="10"')+ST(160,148,'脳は、間違いを直すたびに強くなる','font-size="11"'),'グロースマインドセット');
 return[[f1,'① 忘れかけたころに思い出すと、記憶が強くなる（エビングハウスの忘却曲線）'],[f2,'② 一気にやるより、毎日少しずつ（スペーシング効果）'],[f3,'③ 読むより、思い出す（想起練習）'],[f4,'④ 小さな成功が自信をつくる（自己効力感）'],[f5,'⑤ 「まだ」できないだけ（グロースマインドセット）']]}
// 15の学び方カード（scripts/method-cards.mjs から）：1枚ずつめくる
function mcarHtml(){return`<h3 class="mch">${MCARDS.length}の学び方</h3><div class="mcar"><div class="mcv" aria-live="polite">${MCARDS[0]}</div><div class="mcn"><button class="mcb" data-mc="-1" aria-label="前のカード">◀</button><span class="mcc">1 / ${MCARDS.length}</span><button class="mcb" data-mc="1" aria-label="次のカード">▶</button></div></div>`}
function mcGo(el,d){const n=MCARDS.length,i=((+(el.dataset.i||0)+d)%n+n)%n;el.dataset.i=i;el.querySelector('.mcv').innerHTML=MCARDS[i];el.querySelector('.mcc').textContent=`${i+1} / ${n}`}
document.addEventListener('click',e=>{const b=e.target.closest('.mcb');if(!b)return;mcGo(b.closest('.mcar'),+b.dataset.mc);e.stopPropagation()},true);
document.addEventListener('touchstart',e=>{const v=e.target.closest('.mcv');if(v)v._x=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',e=>{const v=e.target.closest('.mcv');if(!v||v._x==null)return;const dx=e.changedTouches[0].clientX-v._x;v._x=null;if(Math.abs(dx)>40)mcGo(v.closest('.mcar'),dx<0?1:-1)},{passive:true});
function showSecret(){const F=secretFigs();lctx={sk:null,mode:'info'};document.querySelector('#lesson .ltag').textContent='研究でわかったこと';$('#lT').textContent='学び方の根拠';
 $('#lB').innerHTML=vSteps(F.map(([s,c])=>({s,c})))+`<ul class="lpts"><li>「今日のクエスト」は、忘れかけた問題をちょうどいい日に出し直す（①②）</li><li>覚えてきたら選択肢を消して、自分で書いて答える（③）</li><li>ミッションやまとめ問題で、小さな「できた」を積み重ねる（④）</li><li>間違えても大丈夫。直した問題ほど伸びる（⑤）</li></ul><p class="note">どれも、繰り返し実験で確かめられている学び方です。</p>${mcarHtml()}`;
 $('#lGo').textContent='わかった！';$('#lClose').hidden=false;$('#lGo').hidden=false;$('#lClose').textContent='閉じる';$('#lesson').hidden=false;$('#lesson').scrollTop=0}
// ---------- ハマりポイント（content/pitfalls.json。おとなでは未使用） ----------
// はじめてのスキルで「ハマり注意」（予防）→ その罠にかかったら「ハマりポイント」の説明 → 図鑑で「見破りチャレンジ」（間違った答案のどこが違うかを見つける）
const PITS=(CONFIG.pits||[]).map(p=>({...p,skills:p.skills.filter(sk=>SK[sk]&&CARDS.some(c=>c.sk===sk))})).filter(p=>p.skills.length);D.pit=D.pit||{};
const pitSt=id=>D.pit[id]||(D.pit[id]={});
// 罠の名前で見分ける。罠の名前が大まかなスキルは、選んだ誤答（pick）や問題文（qpick）の形でも見分ける（細かいものを先に）
function pitHit(sk,trap,chosen,qt){const re=(r,t)=>new RegExp(r).test(t||''),fit=p=>p.skills.includes(sk)&&(p.pick||p.qpick?(!p.pick||re(p.pick,chosen))&&(!p.qpick||re(p.qpick,qt))&&(!p.traps.length||p.traps.includes(trap)):!!trap&&p.traps.includes(trap));
 const p=PITS.filter(p=>p.pick||p.qpick).find(fit)||PITS.find(fit);if(!p)return null;const s=pitSt(p.id);s.h=(s.h||0)+1;save();return p}
function pitWarn(sk){const p=PITS.find(p=>p.skills.includes(sk)&&!pitSt(p.id).w);if(!p)return'';pitSt(p.id).w=TODAY();save();return pitCard(p,'warn')}
function pitCard(p,kind){if(kind==='warn')return`<details class="pit warn one"><summary>ハマり注意：<s>${esc(p.bad)}</s></summary><p class="pitok">✓ ${esc(p.check)}</p></details>`;return`<div class="pit ${kind}"><p class="pith">${kind==='hit'?'よくあるハマりポイント':'ハマり注意'}：<b>${esc(p.name)}</b></p><p class="pitbad"><span>よくある間違い</span>${esc(p.bad)}</p>${kind==='hit'?`<p class="pitwhy">${esc(p.why)}</p>`:''}<p class="pitok">✓ ${esc(p.check)}</p>${kind==='hit'?`<button class="sayb" data-pit="${p.id}">${pitSt(p.id).f?'図鑑で見る':'見破りチャレンジ'}</button>`:''}</div>`}
function pitDex(){const n=PITS.length,f=PITS.filter(p=>pitSt(p.id).f).length;
 return`<p class="note">中学生がよくハマるポイント。間違った答案の「どこが間違い？」を見破ろう。見破った：<b>${f} / ${n}</b></p><div class="pitl">${PITS.map(p=>{const s=pitSt(p.id);return`<button class="pitrow${s.f?' done':''}" data-pit="${p.id}"><span class="pitm">${s.f?'✓':s.h?'!':'？'}</span><span class="pitt"><b>${esc(p.name)}</b><small><s>${esc(p.bad)}</s>${s.h?` ・ ハマった ${s.h} 回`:''}</small></span></button>`}).join('')}</div>`}
function showPit(id){const p=PITS.find(x=>x.id===id);if(!p)return;const ch=sh(p.quiz.ch.map((t,i)=>[t,i]));
 panel(''+p.name,`<p class="pith">見破りチャレンジ：この答案、どこが間違い？</p><div class="pitans">${esc(p.quiz.q)}</div><div class="choices one pitch">${ch.map(([t,i])=>`<button data-pq="${p.id}:${i}">${esc(t)}</button>`).join('')}</div><div id="pitR"></div><button class="ghost" id="pitBack" style="width:100%;margin-top:12px">← ハマりポイント</button>`)}
function pitAnswer(id,i,b){const p=PITS.find(x=>x.id===id),ok=i===0,s=pitSt(id);document.querySelectorAll('[data-pq]').forEach(x=>{x.disabled=true;if(x.dataset.pq===id+':0')x.classList.add('right')});if(!ok)b.classList.add('wrong');
 if(ok&&!s.f){s.f=TODAY();D.xp+=20;banner('見破った！ +20XP')}save();
 $('#pitR').innerHTML=`<p class="pitres ${ok?'good':'ng'}">${ok?'見破った！':'おしい！ 間違いは「'+esc(p.quiz.ch[0])+'」'}</p><p class="pitfix">正しくは：<b>${esc(p.quiz.fix)}</b></p><p class="pitwhy"><b>なぜハマる？</b> ${esc(p.why)}</p><p class="pitok">✓ ${esc(p.check)}</p><p class="note">根拠：${esc(p.src)}</p>${ok?'':`<button class="sayb" data-pit="${id}">もう一度チャレンジ</button>`}`}
//@SHORTS@
// ---------- ホームの整理：今日のクエストの下に「おすすめ」を1枚だけ。ほかは「ほかの学び方」のタイルにしまう ----------
// 優先順：記録が消える危険 → 1週間以内の定期テスト → まだ受けていない診断 → 「いつやる？」（最初のクエストのあと）
function nextHtml(){const s=safeHtml();if(s)return s;
 if((CONFIG.diag||[]).length&&!D.diagR)return diagHome();if(!D.when&&D.total>=15)return whenHtml();return''}
function tilesHtml(){const t=TODAY(),gaps=Object.keys(D.gap).length,ms=(D.mock||[]).slice(-1)[0],T=(id,cls,h,sub,ic)=>`<button id="${id}" class="tile ${cls}">${ico(ic,'ti')}<b>${h}</b><span>${sub}</span></button>`;
 return[T('mTA','ta','タイムアタック',D.ta?`自己ベスト ${D.ta} 問`:'60秒で何問解ける？','ta'),
  CONFIG.exam?T('tMock','','実戦模試',ms?`前回 ${ms.s} 点`:`${MOCKN}問・${MOCKMIN}分`,'mock'):'',
  (CONFIG.diag||[]).length?T('tDiag','','つまずき診断',gaps?`直している土台 ${gaps}`:D.diagR?`${dayStr(D.diagR.d)}に診断`:'約10分でチェック','diag'):'',
  SHLIST.length?T('tShort','short','ショート',`30秒〜1分の動画 ・ 今日 ${shToday()} / ${SHMAX}`,'short'):'',
  PITS.length?T('tPit','',`ハマりポイント`,`見破った ${PITS.filter(p=>pitSt(p.id).f).length} / ${PITS.length}`,'pit'):'',
  T('mSecret','info','学び方の根拠','記憶に残る学び方と研究','book')].join('')}
// ---------- 用語ガイド（GLOSS：[[用語, 説明], …]） ----------
// 問題文・選択肢・解説に出てくる用語を、長いものから順に拾う（「ネットワーク効果」の中の「ネットワーク」を二重に拾わない）
const GLOSS_L=GLOSS.slice().sort((a,b)=>b[0].length-a[0].length);
function glossFor(q){if(!GLOSS.length||!q)return[];let t=[plain(q.q),q.ansH,...(q.ch||[]),plain(q.exp||'')].join('\n').toLowerCase();const hit=new Set();
 for(const [term] of GLOSS_L){const k=term.toLowerCase();if(t.includes(k)){hit.add(term);t=t.split(k).join('\u0000')}}
 return GLOSS.filter(([term])=>hit.has(term)).slice(0,6)}
function glossPanel(){panel('用語集',`<p class="note">このテーマの問題に出てくる用語です。言葉で絞りこめます。</p><input id="glQ" class="glq" type="search" placeholder="用語や説明の言葉で探す" aria-label="用語を探す"><dl class="glist">${GLOSS.map(([t,d])=>`<div data-g="${esc((t+' '+d).toLowerCase())}"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl><p class="note" id="glN"></p>`);
 const inp=$('#glQ');inp.oninput=()=>{const v=inp.value.trim().toLowerCase();let n=0;document.querySelectorAll('.glist>div').forEach(e=>{const on=!v||e.dataset.g.includes(v);e.hidden=!on;if(on)n++});$('#glN').textContent=v?(n?`${n}語`:'見つかりませんでした'):''}}
function panel(title,html){lctx={sk:null,mode:'info'};document.querySelector('#lesson .ltag').textContent='ほかの学び方';$('#lT').textContent=title;$('#lB').innerHTML=html.replace(/<h3>[\s\S]*?<\/h3>/,'');$('#lClose').hidden=false;$('#lClose').textContent='閉じる';$('#lGo').hidden=true;$('#lesson').hidden=false;$('#lesson').scrollTop=0}
function whenUI(){$('#whenSet').innerHTML=whenHtml().replace('class="when"','class="when flat"')}
// 教科の性格（積み上げ型・4分野型など）と、気をつけることを、図で本人に伝える
// ---------- 上に出るお知らせ ----------
function banner(t){const b=document.createElement('div');b.className='banner';b.setAttribute('role','status');b.textContent=t;document.body.appendChild(b);setTimeout(()=>b.remove(),2300)}
const dstr=d=>{const x=new Date(d*864e5);return`${x.getUTCMonth()+1}月${x.getUTCDate()}日`};
const avgM=sks=>sks.length?sks.reduce((a,s)=>a+mastery(s),0)/sks.length:0;
const WHENS=['朝の通勤中','昼休み','夕食のあと','寝る前'];
function whenHtml(){if(D.when)return`<div class="when"><b>約束：${esc(D.when)}に${DGOAL}問</b><p class="note">決めた時間にやると習慣になりやすい。<button class="mini" id="whenRe">変える</button></p></div>`;
 return`<div class="when"><b>いつやるか、先に決めておく</b><div class="wchips">${WHENS.map(w=>`<button class="ghost" data-when="${w}">${w}</button>`).join('')}</div><p class="note">「いつ・どこで」を決めておくと、続けやすくなることが研究でわかっています。</p></div>`}
function bakUI(){$('#bakSet').innerHTML=`<h2>記録の引っ越し</h2><p class="note">会社のPCと家のスマホなど、別の端末に記録を移せます。<b>全テーマの記録をまとめて</b>書き出し、読み込むとこの端末の記録と合わせます。両方の端末で解いていても、片方が消えることはありません。</p><div class="btns"><button class="ghost" id="bOut">書き出す（コード）</button>${window.top===window?'<button class="ghost" id="bFile">ファイルで保存</button>':''}<label class="ghost btnlike">ファイルから読み込む<input type="file" id="bIn" accept=".json,application/json" hidden></label></div><textarea class="code" id="bCode" placeholder="ここに書き出したコードが出ます／移したいコードを貼りつけて「読み込む」"></textarea><div class="btns"><button class="ghost" id="bCopy">コピー</button><button class="go" id="bLoad">読み込む</button></div>`}
// 記録はテーマごとに localStorage の「otona-」で始まるキーにある。引っ越しは全部まとめて行う
const BAKP='otona-';
function bakAll(){const t=TODAY(),data={};D.bak=t;save();for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith(BAKP))continue;try{const v=JSON.parse(localStorage.getItem(k));if(k===PKEY){data[k]=v;continue}if(v&&v.cards&&k!==SKEY){v.bak=t;localStorage.setItem(k,JSON.stringify(v))}data[k]=v}catch(e){}}return{v:2,app:'otona-dopashin',at:Date.now(),data}}
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)};
const b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function bakCode(){const json=JSON.stringify(bakAll());if(typeof CompressionStream==='function'){const buf=await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();return'OTONA2:'+b64e(new Uint8Array(buf))}return'OTONA2J:'+b64e(new TextEncoder().encode(json))}
async function unBak(txt){txt=String(txt).trim().replace(/\s+/g,'');
 if(txt.startsWith('OTONA2:')){const u8=b64d(txt.slice(7));return JSON.parse(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).text())}
 if(txt.startsWith('OTONA2J:'))return JSON.parse(new TextDecoder().decode(b64d(txt.slice(8))));
 if(txt.startsWith('DOPA1:')){const[,key,b64]=txt.split(':');return{v:2,data:{[key]:JSON.parse(new TextDecoder().decode(b64d(b64)))}}}
 const o=JSON.parse(txt);if(o&&o.v===2&&o.data)return o;if(o&&o.cards)return{v:2,data:{[SKEY]:o}};throw 0}
// 2つの端末の記録を合わせる。問題ごとに、あとに解いたほうを残す。数は大きいほうを取るので、同じコードを何度読み込んでも増えない
function mergeRec(a,b){if(!a||!a.cards)return b;if(!b||!b.cards)return a;const o={...b,...a},big=(x={},y={})=>{const z={...x};for(const k in y)z[k]=Math.max(z[k]||0,y[k]||0);return z},
  pair=(x={},y={})=>{const z={...x};for(const k in y)if(!z[k]||(y[k].n||0)>(z[k].n||0))z[k]=y[k];return z},old=(x={},y={})=>{const z={...x};for(const k in y)z[k]=z[k]?Math.min(z[k],y[k]):y[k];return z};
 o.cards={...a.cards};for(const[k,c]of Object.entries(b.cards)){const m=o.cards[k];if(!m||(c.last||0)>(m.last||0)||((c.last||0)===(m.last||0)&&(c.r||0)>(m.r||0)))o.cards[k]=c}
 for(const k of['sk','log','rv'])o[k]=pair(a[k],b[k]);for(const k of['traps','boss','lseen','daily'])o[k]=big(a[k],b[k]);o.guard=old(a.guard,b.guard);o.gap=old(a.gap,b.gap);for(const k of['whys','myuse','shorts','pit'])o[k]={...b[k],...a[k]};
 for(const k of['xp','total','ta'])o[k]=Math.max(a[k]||0,b[k]||0);const cs=c=>c?c.hiOk+c.hiNg+c.loOk+c.loNg:0;if(cs(b.cal)>cs(a.cal))o.cal=b.cal;o.first=Math.min(a.first||1e9,b.first||1e9);
 if(b.dq&&(!a.dq||b.dq.d>a.dq.d||(b.dq.d===a.dq.d&&b.dq.n>a.dq.n)))o.dq=b.dq;return o}
async function bakLoad(txt){let o;try{o=await unBak(txt)}catch(e){alert('読み込めませんでした。コードが最後までコピーされているか確かめてください。');return}
 const ks=Object.keys(o.data||{}).filter(k=>k.startsWith(BAKP)),n=ks.filter(k=>o.data[k]&&o.data[k].cards).length;if(!ks.length){alert('読み込める記録が見つかりませんでした。');return}
 if(!confirm(`${n} テーマ分の記録を、この端末の記録と合わせます。問題ごとに、あとに解いたほうが残ります。よろしいですか？`))return;
 let ng=0;for(const k of ks){try{const cur=JSON.parse(localStorage.getItem(k)||'null'),v=o.data[k];if(!v||(k===PKEY||!v.cards)&&cur)continue;localStorage.setItem(k,JSON.stringify(v.cards?mergeRec(cur,v):v))}catch(e){ng++}}if(ng){alert(`${ng} テーマの記録を保存できませんでした。端末の空き容量を確かめてください。`);return}banner('記録を合わせました');setTimeout(()=>location.reload(),600)}
// 非同期で作る文字列をコピーする。Safari はタップの直後でないとコピーできないので、ClipboardItem に Promise ごと渡す
async function copyLater(p){try{if(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write){await navigator.clipboard.write([new ClipboardItem({'text/plain':p.then(t=>new Blob([t],{type:'text/plain'}))})]);banner('コピーしました');return}}catch(e){}copyText(await p)}
function report(){const t=TODAY(),wk=Object.entries(D.log).filter(([d])=>d>t-7).reduce((a,[,l])=>[a[0]+(l.c||0),a[1]+(l.n||0)],[0,0]),days=Object.entries(D.log).filter(([d,l])=>d>t-7&&l.n).length;
 const rv=Object.entries(D.rv||{}).filter(([d])=>d>t-14).reduce((a,[,r])=>[a[0]+r.c,a[1]+r.n],[0,0]);
 const sks=ALL.filter(sk=>D.sk[sk]&&D.sk[sk].n>=4),weak=sks.map(sk=>[sk,D.sk[sk].c/D.sk[sk].n]).sort((a,b)=>a[1]-b[1]).slice(0,3).filter(x=>x[1]<.8),good=ALL.map(sk=>[sk,mastery(sk)]).filter(x=>x[1]>.3).sort((a,b)=>b[1]-a[1]).slice(0,3);
 const traps=Object.entries(D.traps).sort((a,b)=>b[1]-a[1]).slice(0,3);const d=new Date();
 return`【${document.title}】${d.getMonth()+1}/${d.getDate()}\n・この7日間：${days}日 取り組み、${wk[1]}問（正答率 ${wk[1]?Math.round(wk[0]/wk[1]*100):0}%）\n・連続日数：${streak()}日／レベル ${lvl(D.xp)}\n・定着率（復習の問題をどれだけ覚えていたか・14日）：${rv[1]?Math.round(rv[0]/rv[1]*100)+'%（'+rv[1]+'問）':'まだデータなし'}\n・よく身についている：${good.length?good.map(([s])=>SK[s].name).join('、'):'これから'}\n・つまずき中：${weak.length?weak.map(([s,a])=>SK[s].name+'（'+Math.round(a*100)+'%）').join('、'):'特になし'}\n・よくかかる罠：${traps.length?traps.map(([k,v])=>k+' '+v+'回').join('、'):'特になし'}${Object.keys(D.gap).length?`\n・直している土台：${Object.keys(D.gap).map(k=>SK[k].name).join('、')}`:''}${(()=>{const h=PITS.filter(p=>pitSt(p.id).h).sort((a,b)=>pitSt(b.id).h-pitSt(a.id).h).slice(0,3);return h.length?`\n・よくハマるポイント：${h.map(p=>p.name+' '+pitSt(p.id).h+'回').join('、')}`:''})()}${D.easy?'\n・やさしめモード：オン':''}`}
function repUI(){const t=TODAY(),rv=Object.entries(D.rv||{}).filter(([d])=>d>t-14).reduce((a,[,r])=>[a[0]+r.c,a[1]+r.n],[0,0]);
 $('#repBox').innerHTML=`<h2>学習レポート</h2><div class="kv"><div><b class="good">${rv[1]?Math.round(rv[0]/rv[1]*100)+'%':'—'}</b><span>定着率（復習で覚えていた割合・14日）</span></div></div><p class="rep" id="repT">${esc(report())}</p><div class="btns"><button class="go" id="repCopy">レポートをコピー</button></div><p class="note">LINE やメールに貼りつけて送れます。名前などの個人情報は含まれません。</p>`}
async function copyText(txt){try{await navigator.clipboard.writeText(txt);banner('コピーしました')}catch(e){const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');banner('コピーしました')}catch(_){}ta.remove()}}
function stats(){const t=TODAY(),due=dueCards().length,tom=CARDS.filter(c=>D.cards[c.k]&&D.cards[c.k].due===t+1).length,seen=CARDS.filter(c=>D.cards[c.k]).length;
 const longT=CARDS.filter(c=>box(c.k)>=4).length,recent=Object.entries(D.log).filter(([d])=>d>t-14).reduce((a,[,l])=>[a[0]+(l.c||0),a[1]+(l.n||0)],[0,0]);
 const traps=Object.entries(D.traps).sort((a,b)=>b[1]-a[1]).slice(0,6),tmax=traps[0]?traps[0][1]:1;
 let h=`<div class="st"><h2>まとめ</h2><div class="kv"><div><b>${streak()}</b><span>連続日数</span></div><div><b>${D.total}</b><span>解いた問題（合計）</span></div><div><b>${seen}/${CARDS.length}</b><span>一度は解いたカード</span></div><div><b>${longT}</b><span>1週間以上覚えているカード</span></div><div><b>${due}</b><span>今日の復習</span></div><div><b>${recent[1]?Math.round(recent[0]/recent[1]*100)+'%':'—'}</b><span>最近2週間の正答率</span></div></div><p class="note" style="margin:0">明日の復習予定：${tom}問</p></div>`;
 h+=`<div class="st heat"><h2>学習カレンダー</h2>${heat()}<p class="note" style="margin:4px 0 0">毎日少しずつ（色がとぎれない）が一番記憶に残ります。</p></div>`;
 if(traps.length)h+=`<div class="st"><h2>よくかかる罠</h2>${traps.map(([k,v])=>`<div class="trap"><span>${esc(k)}</span><div class="bar"><i style="width:${v/tmax*100}%"></i></div><b>${v}回</b></div>`).join('')}<p class="note" style="margin:6px 0 0">誤答の中身から、どんなミスが多いかを数えています。</p></div>`;
 h+=W.map(w=>`<div class="st"><h2>${esc(w.name)}</h2>`+w.sk.map(sk=>{const s=D.sk[sk],a=s&&s.n?s.c/s.n:null,m=mastery(sk);return`<div class="row"><span>${esc(SK[sk].name)}</span><div class="bar"><i style="width:${m*100}%;background:${w.col}"></i></div><b>${a===null?'未挑戦':Math.round(a*100)+'%（'+s.n+'）'}</b></div>`}).join('')+'</div>').join('');
 h+='<p class="note">バーの長さは習熟度（何日先まで覚えていられるか）、右は正答率（解いた数）です。</p>';
 const cl=D.cal;if(cl&&(cl.hiOk+cl.hiNg+cl.loOk+cl.loNg)>=5){const hi=cl.hiOk+cl.hiNg,lo=cl.loOk+cl.loNg;h+=`<div class="st"><h2>自分の実力の見積もり</h2><div class="kv"><div><b>${hi?Math.round(cl.hiOk/hi*100)+'%':'—'}</b><span>「自信ある」のときの正答率（${hi}問）</span></div><div><b>${lo?Math.round(cl.loOk/lo*100)+'%':'—'}</b><span>「自信ない」のときの正答率（${lo}問）</span></div></div><p class="note" style="margin:4px 0 0">「自信ある」で正答率が高いほど、自分の実力を正しくつかめています（メタ認知）。</p></div>`}
 $('#stB').innerHTML=h;repUI();$('#reset').textContent='記録をリセット';show('stats')}

// ---------- 操作 ----------
document.addEventListener('click',e=>{const wEl=e.target.closest('[data-w]');if(wEl&&$('#home').classList.contains('on'))return world(wEl.dataset.w);
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.use!==undefined||b.dataset.usein!==undefined){const wid=b.dataset.uw||b.dataset.usein,v=b.dataset.use!==undefined?b.dataset.use:($('#useIn')?.value||'').trim();if(!v)return;D.myuse=D.myuse||{};D.myuse[wid]=v;save();tone(880,.1);tone(1175,.12,'triangle',.1,.08);modals.shift();nextModal();if(curW===wid)whyCard(W.find(x=>x.id===wid));return}
 if(b.dataset.learn)return showLesson(b.dataset.learn,b.dataset.help?'help':'world');
 if(b.classList.contains('lreveal')){b.hidden=true;b.nextElementSibling.hidden=false;return}
 if(b.dataset.sk)return start('skill',b.dataset.sk);
 if(b.dataset.det){if(run&&!run.done&&!run.det[run.card.sk]){detour(run.card.sk,b.dataset.det);b.outerHTML='<p class="note back">土台の問題を3問はさみました。「次へ」で始まります</p>'}return}
 if(b.dataset.hint)return useHint();
 if(b.dataset.pit)return showPit(b.dataset.pit);
 if(b.dataset.short)return shOpen(b.dataset.short);
 if(b.dataset.sha!==undefined)return shAnswer(+b.dataset.sha,b);
 if(b.dataset.pq){const[id,i]=b.dataset.pq.split(':');return pitAnswer(id,+i,b)}
 if(b.dataset.i!==undefined&&b.parentNode.id==='ch')return answer(+b.dataset.i,b);
 if(b.dataset.ih){return inHelp(b.dataset.ih)}
 if(b.dataset.ws!==undefined)return writeSelf(+b.dataset.ws);
 if(b.dataset.conf){run.conf=b.dataset.conf;$('#confRow').innerHTML=`<span>自信：${b.dataset.conf==='hi'?'ある':'ない'}</span>`;$('#ch').classList.remove('locked');return}
 if(b.dataset.when){D.when=b.dataset.when;save();banner('約束しました：'+D.when);return $('#voiceS').classList.contains('on')?whenUI():home()}
 if(b.dataset.mic){const q=run&&run.q;if(q&&q.say){const o=b.closest('#sayrow,.sheet-in')?.querySelector('.micout')||b.parentNode;speakTry(q.say,o,b)}return}
 if(b.dataset.k!==undefined){if(run.lock)return;const f=$('#ival');f.value=b.dataset.k==='⌫'?f.value.slice(0,-1):(f.value+b.dataset.k).slice(0,12);return}
 if(b.dataset.p!==undefined){if(!run.lock){run.sel.push(+b.dataset.p);ord()}return}
 if(b.dataset.o!==undefined){if(!run.lock){run.sel.splice(+b.dataset.o,1);ord()}return}
 if(b.dataset.play!==undefined){const k=b.dataset.play,q=k===''?run.q:run.miss[+k],el=k===''?($('#fb').hidden?$('#qq'):$('#fbE')):b.closest('.rv');return speak(q.say,{force:true,slow:!!b.dataset.slow,el})}
 if(b.dataset.rate){D.rate=b.dataset.rate;save();voiceUI();return speak('Hello! Let\'s study English together.',{force:true,el:$('#vtest')})}
 switch(b.id){case'daily':start('daily');break;case'more':start('weak');break;case'mTA':start('ta');break;case'mDex':dex();break;case'mSt':stats();break;
 
 case'nx':afterFb();break;case'wsub':writeCheck();break;case'whenRe':delete D.when;save();$('#voiceS').classList.contains('on')?whenUI():home();break;case'mSecret':showSecret();break;case'mGloss':glossPanel();break;case'tShort':panel('ショート',shList());break;case'shX':case'shDone':shClose();break;case'shPause':case'shStage':shPause();break;case'shPrev':shSkip(-1);break;case'shNext':shSkip(1);break;case'tPit':case'pitBack':panel('ハマりポイント',pitDex());break;case'tMock':panel('実戦模試',examHtml());break;case'tDiag':panel('つまずき診断',diagHome().replace('tlink','go'));break;case'safeCopy':copyLater(bakCode()).then(home);break;case'safeLater':D.iosHide=TODAY()+3;if(!RISKY||D.total>=30)D.bak=TODAY()-(RISKY||EMBED?4:23);save();home();break;case'mockGo':start('mock');break;case'diagGo':start('diag');break;case'dunno':if(run&&!run.lock){run.dk=run.mode!=='diag';run.pick='';$('#ival').disabled=true;judge(false,$('#qc'),null)}break;case'guess':markGuess(b);break;case'autoTg':D.auto=!D.auto;save();autoUI();break;case'easyTg':D.easy=!D.easy;save();easyUI();banner(D.easy?'やさしめモードをオンにしました':'やさしめモードをオフにしました');break;case'easyOn':D.easy=true;save();b.outerHTML='<p class="note">✓ やさしめモードをオンにしました</p>';break;
 
 
 
 case'bOut':bakCode().then(c=>{$('#bCode').value=c;$('#bCode').select()});break;case'bCopy':copyLater($('#bCode').value?Promise.resolve($('#bCode').value):bakCode());break;case'bLoad':bakLoad($('#bCode').value);break;
 case'bFile':{const a=document.createElement('a');const dt=new Date(),ymd=`${dt.getFullYear()}${String(dt.getMonth()+1).padStart(2,'0')}${String(dt.getDate()).padStart(2,'0')}`;a.href=URL.createObjectURL(new Blob([JSON.stringify(bakAll())],{type:'application/json'}));a.download=`otona-dopashin-${ymd}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);break}
 case'repCopy':copyText(report());break;case'spM':speakGo();break;case'spL':speak(run.q.target,{force:true,el:$('#spT')});break;case'spSkip':if(!run.lock){$('#spM').disabled=true;judge(false,$('#spT'),null)}break;case'mVoice':voiceUI();easyUI();whenUI();bakUI();show('voiceS');break;case'tHome':home();break;case'lGo':closeLesson(true);break;case'lClose':closeLesson(false);break;case'snd2':D.snd=!D.snd;save();voiceUI();break;case'vtry':speak('Hello! Let\'s study English together.',{force:true,el:$('#vtest')});break;case'back4':home();break;case'isub':submitInput();break;
 case'oc':{const q=run.q;if(run.lock||run.sel.length!==q.words.length)break;const sa=run.sel.map(k=>q.words[k]);$('#oa').innerHTML=q.sep?bl(sa.join(q.sep)):bl(cap(sa.join(' '))+q.ansH.slice(-1));judge(sa.join('\u0001')===q.toks.join('\u0001'),$('#oa'),null);$('#oc').disabled=true;break}
 case'quit':clearInterval(timer);if(run){run.done=true;save()}try{speechSynthesis.cancel()}catch(e){}home();break;
 case'again':if(run.mode==='relay'){relayGo();break}start(run.mode==='daily'?'weak':run.mode,run.arg);break;case'home2':case'back':case'back2':case'back3':home();break;
 case'bossGo':start('boss',curW);break;case'mOk':modals.shift();nextModal();break;
 case'snd':D.snd=!D.snd;save();home();break;
 case'reset':if(b.dataset.arm){clearInterval(timer);localStorage.removeItem(SKEY);location.reload()}else{b.dataset.arm=1;b.textContent='本当に消す？もう一度タップ'}break}});
document.addEventListener('keydown',e=>{if($('#lesson').hidden&&$('#play').classList.contains('on')&&run&&!run.lock&&/^[1-4]$/.test(e.key)&&!$('#ch').hidden&&document.activeElement.id!=='ival'){const b=$('#ch').children[+e.key-1];if(b){e.preventDefault();return answer(+e.key-1,b)}}
 if((e.key==='Enter'||e.key===' ')&&!$('#fb').hidden&&$('#modal').hidden&&$('#lesson').hidden&&document.activeElement.id!=='ival'&&!(document.activeElement.closest&&document.activeElement.closest('.sheet-in'))){if(e.repeat){e.preventDefault();return}e.preventDefault();return afterFb()}
 if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&document.activeElement&&document.activeElement.id==='ival'){e.preventDefault();submitInput()}
 if(e.key==='Enter'&&!$('#modal').hidden){e.preventDefault();modals.shift();nextModal()}
 if(e.key==='Enter'&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest('[data-w]')){world(document.activeElement.closest('[data-w]').dataset.w)}});
// 開いている窓（いちばん上のもの）の中だけで Tab を回し、Esc で閉じ、閉じたら開いたボタンへ戻す
const OVL=['#modal','#shortS','#lesson'],topOv=()=>OVL.map($).find(e=>e&&!e.hidden);let ovBack=null,ovOn=false,lastBtn=null;
document.addEventListener('focusin',e=>{if(!e.target.closest('#modal,#shortS,#lesson'))lastBtn=e.target});
new MutationObserver(()=>{const o=topOv();if(o&&!ovOn){ovOn=true;ovBack=lastBtn;if(!o.contains(document.activeElement)){const b=o.querySelector('.lbox,.mbox,.shin');b.tabIndex=-1;b.focus({preventScroll:true})}}
 else if(!o&&ovOn){ovOn=false;if(ovBack&&ovBack.isConnected&&ovBack.offsetParent)ovBack.focus({preventScroll:true})}}).observe(document.body,{attributes:true,attributeFilter:['hidden'],subtree:true});
document.addEventListener('keydown',e=>{const o=topOv();if(!o)return;
 if(e.key==='Escape'){e.preventDefault();if(o.id==='lesson')closeLesson(false);else if(o.id==='modal')$('#mOk').click();else shClose();return}
 if(e.key!=='Tab')return;const f=[...o.querySelectorAll('button,a[href],input,textarea,summary,select')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;
 const i=f.indexOf(document.activeElement),n=e.shiftKey?(i<=0?f.length-1:i-1):(i<0||i===f.length-1?0:i+1);if(i<0||(e.shiftKey?i===0:i===f.length-1)){e.preventDefault();f[n].focus()}});
// 同じテーマを別のタブで解いたとき、古い記録で上書きしないよう読み直す（解いている途中なら、終わるまで待つ）
addEventListener('storage',e=>{if(e.key!==SKEY)return;if($('#play').classList.contains('on')&&run&&!run.done){banner('別のタブでも同じテーマが開いています。どちらか1つで続けてください');return}location.reload()});
// ---------- 動く解説のステップ再生 ----------
const RM=matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function stepGo(el,i){const n=+el.dataset.n,t=el.querySelectorAll('template');i=Math.max(0,Math.min(n-1,i));el._i=i;el.querySelector('.sview').innerHTML=t[i].innerHTML;
 el.querySelectorAll('.sdots i').forEach((d,k)=>d.classList.toggle('on',k===i));el.querySelector('.sprev').disabled=i===0;el.querySelector('.snext').hidden=i===n-1;el.querySelector('.sre').hidden=i!==n-1||n===1;if(n===1)el.querySelector('.sctl').hidden=true}
function stepInit(root){(root.querySelectorAll?root.querySelectorAll('.steps:not([data-on])'):[]).forEach(el=>{el.dataset.on=1;stepGo(el,0);if(RM)return;
 el._t=setInterval(()=>{if(!document.body.contains(el)||el._m||el._i>=+el.dataset.n-1)return clearInterval(el._t);if(el.offsetParent)stepGo(el,el._i+1)},2400)})}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.classList&&n.classList.contains('steps'))stepInit(n.parentNode);else stepInit(n)}}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const b=e.target.closest('.sprev,.snext,.sre');if(!b)return;const el=b.closest('.steps');el._m=1;clearInterval(el._t);stepGo(el,b.classList.contains('sre')?0:el._i+(b.classList.contains('snext')?1:-1));e.stopPropagation()},true);
// 自動テスト用の窓口（ゲームの動作には影響しない）
globalThis.__dopa={get run(){return run},get D(){return D},get shs(){return shs},get SHLIST(){return SHLIST},shScene:i=>shScene(i),get HS(){return HS},CARDS,start:(m,a)=>start(m,a)};
try{if(/github\.io$|^localhost$|^127\./.test(location.hostname))$('#portal').hidden=false}catch(e){}
if(/^https?:$/.test(location.protocol)&&window.top===window&&'serviceWorker'in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
//@NAV@
// ---------- 今日の5分（入口ページで組んだ、テーマをまたぐリレー）----------
// otona-relay = {d:日, steps:[{key,href,name,n}], i:次にやる番号}。各テーマでは「今日のクエスト」と同じ選び方で n 問だけ出す
const RKEY='otona-relay';
const relayGet=()=>{try{const r=JSON.parse(localStorage.getItem(RKEY));return r&&r.d===TODAY()&&Array.isArray(r.steps)?r:null}catch(e){return null}};
const relaySet=r=>{try{localStorage.setItem(RKEY,JSON.stringify(r))}catch(e){}};
// クエストを終えたら次へ進める（いまのテーマの番のときだけ。開き直しても二重に進まない）
function relayDone(){const r=relayGet();if(!r)return'おつかれさまでした';if(r.steps[r.i]&&r.steps[r.i].key===SKEY){r.i++;relaySet(r)}return`今日の5分 ${Math.min(r.i,r.steps.length)} / ${r.steps.length}`}
function relayLabel(){const r=relayGet(),nx=r&&r.steps[r.i];return nx?`次へ：${nx.name}（${nx.n}問）▶`:'今日の5分 完了 ✓ 入口へ'}
function relayGo(){const r=relayGet(),nx=r&&r.steps[r.i];location.href=nx?'../'+nx.href+'?relay=1':'../index.html'}
{const r=/[?&]relay=1/.test(location.search)?relayGet():null,s=r&&r.steps[r.i];
 try{if(location.search)history.replaceState(null,'',location.pathname)}catch(e){}
 home();if(s&&s.key===SKEY)start('relay',s.n)}


document.addEventListener('change',e=>{if(e.target&&e.target.id==='bIn'&&e.target.files[0]){const r=new FileReader();r.onload=()=>bakLoad(r.result);r.readAsText(e.target.files[0]);e.target.value=''}});
