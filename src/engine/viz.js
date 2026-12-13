// 図解（SVG）。問題や解説に「言葉＋図」で示すための部品（二重符号化：Mayer のマルチメディア原理）
// どれも <svg class="viz"> の文字列を返す。色は currentColor（文字色）と var(--color-world)（教科・ワールドの色）
const vS=(w,h,body,label)=>`<svg class="viz" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label||'図'}">${body}</svg>`;
const vT=(x,y,t,o='')=>`<text x="${x}" y="${y}" ${o}>${plain(t)}</text>`;
const vArrowDef=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--color-highlight)"/></marker></defs>`;
let vId=0;

// 数直線：a から d だけ動く
function vLine(a,d){const b=a+d,lo=Math.min(a,b,0)-2,hi=Math.max(a,b,0)+2,W=360,H=96,px=x=>20+(x-lo)/(hi-lo)*(W-40),id='va'+(vId++);
 const step=hi-lo>24?5:hi-lo>12?2:1;let t='';for(let x=Math.ceil(lo);x<=hi;x++){const big=x%step===0;t+=`<line x1="${px(x)}" y1="${big?58:62}" x2="${px(x)}" y2="${big?72:68}" stroke="currentColor"/>`;if(big)t+=vT(px(x),88,x<0?'−'+(-x):x,`text-anchor="middle" font-size="12" fill="currentColor"${x===0?' font-weight="800"':''}`)}
 const xa=px(a),xb=px(b),mid=(xa+xb)/2;
 return vS(W,H,vArrowDef(id)+`<line x1="14" y1="65" x2="${W-14}" y2="65" stroke="currentColor" stroke-width="2"/>${t}
 <circle cx="${xa}" cy="65" r="6" fill="currentColor"/><circle cx="${xb}" cy="65" r="7" fill="var(--color-highlight)"/>
 <path d="M${xa} 54Q${mid} ${18} ${xb} 54" fill="none" stroke="var(--color-highlight)" stroke-width="3" marker-end="url(#${id})"/>
 ${vT(mid,22,(d<0?'−':'+')+Math.abs(d),'text-anchor="middle" font-size="15" font-weight="800" fill="var(--color-highlight)"')}`,`数直線で ${a} から ${d} 動いて ${b}`)}

// 座標平面：pts=[[x,y,'ラベル']], line=比例定数a（y=ax）, inv=反比例の比例定数（y=k/x）
function vCoord({pts=[],line=null,inv=null,anim=false,rect=null,quad=0,mirror=null}={}){const m=Math.max(6,...pts.flatMap(p=>[Math.abs(p[0]),Math.abs(p[1])]));const lim=[6,8,10,12,20,40,60].find(v=>v>=m)||Math.ceil(m/10)*10;
 const S=300,c=S/2,u=(S/2-18)/lim,X=x=>c+x*u,Y=y=>c-y*u,step=lim<=12?1:lim<=20?2:lim<=40?5:10;let g='';
 for(let v=-lim;v<=lim;v+=step){if(!v)continue;g+=`<line x1="${X(v)}" y1="${Y(-lim)}" x2="${X(v)}" y2="${Y(lim)}" stroke="currentColor" stroke-opacity=".12"/><line x1="${X(-lim)}" y1="${Y(v)}" x2="${X(lim)}" y2="${Y(v)}" stroke="currentColor" stroke-opacity=".12"/>`}
 const lab=lim<=12?[lim]:[lim,lim/2];for(const v of lab){g+=vT(X(v),c+14,v,'font-size="10" text-anchor="middle" fill="currentColor"')+vT(c-5,Y(v)+4,v,'font-size="10" text-anchor="end" fill="currentColor"')}
 g+=`<line x1="${X(-lim)}" y1="${c}" x2="${X(lim)}" y2="${c}" stroke="currentColor" stroke-width="1.6"/><line x1="${c}" y1="${Y(-lim)}" x2="${c}" y2="${Y(lim)}" stroke="currentColor" stroke-width="1.6"/>`;
 g+=vT(X(lim)-2,c-6,'x','font-size="13" text-anchor="end" font-style="italic" fill="currentColor"')+vT(c+6,Y(lim)+10,'y','font-size="13" font-style="italic" fill="currentColor"')+vT(c-5,c+14,'O','font-size="11" text-anchor="end" fill="currentColor"');
 const q=[['第1象限',lim/2,lim/2],['第2象限',-lim/2,lim/2],['第3象限',-lim/2,-lim/2],['第4象限',lim/2,-lim/2]];for(const[n,x,y]of q)g+=vT(X(x),Y(y),n,'font-size="11" text-anchor="middle" fill="currentColor" fill-opacity=".35"');
 let cv='';const A=anim?' pathLength="100" class="a-draw"':'';
 if(quad){const sx=quad===1||quad===4?1:-1,sy=quad<=2?1:-1;cv+=`<rect x="${Math.min(c,X(sx*lim))}" y="${Math.min(c,Y(sy*lim))}" width="${lim*u}" height="${lim*u}" fill="var(--color-highlight)" fill-opacity=".14"${anim?' class="a-fade"':''}/>`}
 if(rect){const[rx,ry]=rect;cv+=`<rect x="${Math.min(c,X(rx))}" y="${Math.min(c,Y(ry))}" width="${Math.abs(rx)*u}" height="${Math.abs(ry)*u}" fill="var(--p-amber-400)" fill-opacity=".45" stroke="var(--p-amber-700)" stroke-width="2"${anim?' class="a-fade"':''}/>`}
 if(mirror){cv+=`<line x1="${X(mirror[0])}" y1="${Y(mirror[1])}" x2="${X(mirror[2])}" y2="${Y(mirror[3])}" stroke="currentColor" stroke-width="2" stroke-dasharray="5 5"${anim?' class="a-fade"':''}/>`}
 if(line!=null){const x1=Math.min(lim,lim/Math.abs(line||1));cv+=`<line x1="${X(-x1)}" y1="${Y(-x1*line)}" x2="${X(x1)}" y2="${Y(x1*line)}" stroke="var(--color-highlight)" stroke-width="3"${A}/>`}
 if(inv!=null){for(const sg of[1,-1]){let d='';for(let i=0;i<=60;i++){const x=sg*(Math.abs(inv)/lim+(lim-Math.abs(inv)/lim)*i/60),y=inv/x;if(Math.abs(y)>lim)continue;d+=(d?'L':'M')+X(x).toFixed(1)+' '+Y(y).toFixed(1)}cv+=`<path d="${d}" fill="none" stroke="var(--color-highlight)" stroke-width="3"${A}/>`}}
 pts.forEach(([x,y,l],pi)=>{const last=anim&&pi===pts.length-1&&pts.length>1;cv+=`<circle${last?' class="a-pop d2"':''} cx="${X(x)}" cy="${Y(y)}" r="6" fill="var(--color-highlight)" stroke="var(--color-surface,var(--p-white))" stroke-width="2"/>`;if(l){const rt=x>=0?X(x)<S-70:X(x)<70;cv+=vT(X(x)+(rt?9:-9),Y(y)+(Y(y)<20?20:-9),l,`font-size="13" font-weight="800" text-anchor="${rt?'start':'end'}" fill="currentColor" paint-order="stroke" stroke="var(--color-surface,var(--p-white))" stroke-width="4"${last?' class="a-fade d2"':''}`)}});
 return vS(S,S,g+cv,'座標平面')}

// 天びん：方程式は「両辺が等しい」つり合い
function vBalance(l,r){return vS(340,130,`<path d="M170 30L170 110M120 118L220 118" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M150 118L170 104L190 118" fill="currentColor"/>
 <line x1="40" y1="30" x2="300" y2="30" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="170" cy="30" r="6" fill="var(--color-highlight)"/>
 <path d="M40 30L18 72M40 30L62 72M300 30L278 72M300 30L322 72" stroke="currentColor"/>
 <rect x="4" y="72" width="142" height="34" rx="8" fill="var(--color-world)" stroke="currentColor" stroke-width="2"/><rect x="194" y="72" width="142" height="34" rx="8" fill="var(--color-world)" stroke="currentColor" stroke-width="2"/>
 ${vT(75,95,l,'text-anchor="middle" font-size="17" font-weight="800" fill="var(--p-gray-900)"')}${vT(265,95,r,'text-anchor="middle" font-size="17" font-weight="800" fill="var(--p-gray-900)"')}
 ${vT(170,18,'＝ つり合っている','text-anchor="middle" font-size="12" font-weight="800" fill="currentColor"')}`,'天びん')}

// おうぎ形
function vSector(r,a,o={}){if(a>=360)return vS(220,196,`<circle cx="110" cy="95" r="70" fill="var(--color-world)" fill-opacity=".55" stroke="currentColor" stroke-width="2.5"/><line x1="110" y1="95" x2="180" y2="95" stroke="var(--color-highlight)" stroke-width="2.5"/>${vT(145,88,r+' cm','text-anchor="middle" font-size="14" font-weight="800" fill="currentColor"')}${vT(110,188,'円全部 ＝ 360°','text-anchor="middle" font-size="13" font-weight="800" fill="currentColor"')}`,'円');const R=70,cx=110,cy=95,rad=d=>(90-d)*Math.PI/180,x=cx+R*Math.cos(rad(a)),y=cy-R*Math.sin(rad(a)),big=a>180?1:0;
 return vS(220,180,`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="4 4"/>
 <path d="M${cx} ${cy}L${cx} ${cy-R}A${R} ${R} 0 ${big} 1 ${x.toFixed(1)} ${y.toFixed(1)}Z" fill="var(--color-world)" stroke="currentColor" stroke-width="2.5"/>
 <path d="M${cx} ${cy-20}A20 20 0 ${big} 1 ${(cx+20*Math.cos(rad(a))).toFixed(1)} ${(cy-20*Math.sin(rad(a))).toFixed(1)}" fill="none" stroke="var(--color-highlight)" stroke-width="2.5"/>
 ${vT(cx-8,cy-R/2,r+' cm','text-anchor="end" font-size="14" font-weight="800" fill="currentColor"')}${vT(cx+26,cy-24,a+'°','font-size="14" font-weight="800" fill="var(--color-highlight)"')}`,`半径${r}cm 中心角${a}度のおうぎ形`)}

// 立体：kind = cyl（円柱）/ cone（円錐）/ sphere（球）/ pyr（正四角錐）
function vSolid(kind,a,b){const f='fill="var(--color-world)" fill-opacity=".55" stroke="currentColor" stroke-width="2.2"',d='stroke="currentColor" stroke-dasharray="5 4" fill="none" stroke-width="1.6"',lab=(x,y,t,o='')=>vT(x,y,t,`font-size="14" font-weight="800" fill="currentColor" paint-order="stroke" stroke="var(--color-surface,var(--p-white))" stroke-width="4" ${o}`);let g;
 if(kind==='cyl')g=`<path d="M60 40V140A60 16 0 0 0 180 140V40" ${f}/><ellipse cx="120" cy="40" rx="60" ry="16" ${f}/><path d="M60 140A60 16 0 0 1 180 140" ${d}/><line x1="120" y1="40" x2="180" y2="40" stroke="var(--color-highlight)" stroke-width="2.5"/>${lab(150,18,a,'text-anchor="middle"')}<line x1="196" y1="40" x2="196" y2="140" stroke="var(--color-highlight)" stroke-width="2.5"/>${lab(202,95,b)}`;
 else if(kind==='cone')g=`<path d="M120 24L60 140A60 16 0 0 0 180 140Z" ${f}/><path d="M60 140A60 16 0 0 1 180 140" ${d}/><line x1="120" y1="24" x2="120" y2="140" ${d}/><line x1="120" y1="140" x2="180" y2="140" stroke="var(--color-highlight)" stroke-width="2.5"/>${lab(150,160,a,'text-anchor="middle"')}${lab(126,96,b)}`;
 else if(kind==='sphere')g=`<circle cx="120" cy="90" r="66" ${f}/><ellipse cx="120" cy="90" rx="66" ry="16" ${d}/><line x1="120" y1="90" x2="186" y2="90" stroke="var(--color-highlight)" stroke-width="2.5"/><circle cx="120" cy="90" r="3" fill="currentColor"/>${lab(150,84,a,'text-anchor="middle"')}`;
 else g=`<path d="M120 22L50 132L150 150Z" ${f}/><path d="M120 22L150 150L196 122Z" ${f}/><path d="M50 132L96 104L196 122M96 104L120 22" ${d}/><line x1="120" y1="22" x2="122" y2="128" ${d}/>${lab(100,166,a,'text-anchor="middle"')}${lab(128,82,b)}`;
 return vS(240,175,g,'立体の図')}

// 食塩水：溶質と溶媒の内訳（濃度は「全体」で割る）
function vBeaker(s,w){const tot=s+w,W=320,bw=W-40,sx=20+bw*s/tot;
 return vS(W,110,`<rect x="20" y="30" width="${bw}" height="34" rx="6" fill="var(--p-indigo-300)" stroke="currentColor" stroke-width="2"/><rect x="20" y="30" width="${(sx-20).toFixed(1)}" height="34" rx="6" fill="var(--color-highlight)" stroke="currentColor" stroke-width="2"/>
 ${vT(20,22,'食塩 '+s+' g','font-size="13" font-weight="800" fill="currentColor"')}${vT(W-20,22,'水 '+w+' g','text-anchor="end" font-size="13" font-weight="800" fill="currentColor"')}
 <path d="M20 76V84H${W-20}V76" fill="none" stroke="currentColor" stroke-width="2"/>${vT(W/2,102,'食塩水全部 ＝ '+tot+' g（ここで割る）','text-anchor="middle" font-size="13" font-weight="800" fill="currentColor"')}`,'食塩水の内訳')}

// 経度と時差：経度15度で1時間
function vMeridian(city,lon){const W=340,px=l=>20+(l+180)/360*(W-40),j=px(135),c=px(lon);let t='';for(let l=-180;l<=180;l+=45)t+=`<line x1="${px(l)}" y1="40" x2="${px(l)}" y2="64" stroke="currentColor" stroke-opacity=".35"/>`+vT(px(l),78,l===0?'0°':l<0?'西'+(-l):'東'+l,'text-anchor="middle" font-size="9" fill="currentColor"');
 const h=Math.abs(135-lon)/15;
 return vS(W,124,`<rect x="20" y="44" width="${W-40}" height="16" rx="8" fill="var(--p-indigo-300)" fill-opacity=".45"/>${t}
 <circle cx="${j}" cy="52" r="7" fill="var(--color-highlight)"/>${vT(j,32,'日本 東経135°','text-anchor="middle" font-size="11" font-weight="800" fill="currentColor"')}
 <circle cx="${c}" cy="52" r="7" fill="currentColor"/>${vT(c,94,city,'text-anchor="middle" font-size="12" font-weight="800" fill="currentColor"')}
 <path d="M${c} 102H${j}" stroke="var(--color-highlight)" stroke-width="2.5"/>${vT((c+j)/2,118,Math.abs(135-lon)+'° ÷ 15 ＝ '+h+'時間','text-anchor="middle" font-size="11" font-weight="800" fill="var(--color-highlight)"')}`,'経度と時差')}

// 歴史の年表：from〜to の時代を強調
const ERAS=['縄文','弥生','古墳','飛鳥','奈良','平安','鎌倉','室町','戦国'];
function vEra(a,b){const W=340,w=(W-20)/ERAS.length;
 return vS(W,62,ERAS.map((e,i)=>{const on=i>=a&&i<=b,x=10+i*w;return`<rect x="${x+1}" y="8" width="${w-2}" height="34" rx="6" fill="${on?'var(--color-highlight)':'currentColor'}" fill-opacity="${on?1:.08}"/>`+vT(x+w/2,30,e,`text-anchor="middle" font-size="12" font-weight="800" fill="${on?'var(--p-white)':'currentColor'}"`)}).join('')+vT(10,58,'古い','font-size="10" fill="currentColor"')+vT(W-10,58,'新しい →','text-anchor="end" font-size="10" fill="currentColor"'),'年表')}

// 地震波：P波とS波の到着と初期微動継続時間
function vWave(tp,ts){const W=340,mx=ts*1.25,px=t=>20+t/mx*(W-40);let wave='M20 60';for(let x=20;x<=W-20;x+=3){const t=(x-20)/(W-40)*mx,amp=t<tp?0:t<ts?5:16;wave+=`L${x} ${(60+amp*Math.sin(x*1.7)).toFixed(1)}`}
 return vS(W,120,`<path d="${wave}" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="${px(tp)}" y1="24" x2="${px(tp)}" y2="86" stroke="var(--p-indigo-500)" stroke-width="2.5"/><line x1="${px(ts)}" y1="24" x2="${px(ts)}" y2="86" stroke="var(--color-highlight)" stroke-width="2.5"/>
 ${vT(px(tp),18,'P波 '+fm(tp)+'秒','text-anchor="middle" font-size="11" font-weight="800" fill="var(--p-indigo-500)"')}${vT(px(ts),18,'S波 '+fm(ts)+'秒','text-anchor="middle" font-size="11" font-weight="800" fill="var(--color-highlight)"')}
 <path d="M${px(tp)} 98H${px(ts)}" stroke="currentColor" stroke-width="2"/>${vT((px(tp)+px(ts))/2,114,'初期微動 '+fm(ts-tp)+'秒','text-anchor="middle" font-size="12" font-weight="800" fill="currentColor"')}`,'地震計の記録')}

// ドットプロット：データの分布と代表値
function vDots(vals,mark,label){const W=340,lo=Math.min(...vals,0),hi=Math.max(...vals,10),px=v=>24+(v-lo)/(hi-lo)*(W-48),cnt={};let g='';
 for(const v of[...vals].sort((a,b)=>a-b)){cnt[v]=(cnt[v]||0)+1;g+=`<circle cx="${px(v)}" cy="${78-cnt[v]*15}" r="6.5" fill="${v===mark?'var(--color-highlight)':'var(--color-world)'}" stroke="currentColor" stroke-width="1.5"/>`}
 let ax='';for(let v=lo;v<=hi;v++)ax+=`<line x1="${px(v)}" y1="80" x2="${px(v)}" y2="86" stroke="currentColor"/>`+vT(px(v),100,v,'text-anchor="middle" font-size="11" fill="currentColor"');
 const mk=mark==null?'':`<path d="M${px(mark)} 104V112" stroke="var(--color-highlight)" stroke-width="3"/>`+vT(px(mark),126,label||'','text-anchor="middle" font-size="12" font-weight="800" fill="var(--color-highlight)"');
 return vS(W,134,`<line x1="16" y1="80" x2="${W-16}" y2="80" stroke="currentColor" stroke-width="2"/>${ax}${g}${mk}`,'データの分布')}

// ===== 動く解説（ステップ再生） =====
// frames: [{s: 図（SVG か HTML）, c: ひとこと}] → コマ送りの解説。自動で進み、タップで前後に動かせる
// 図の中で使える動き（style.css）：a-draw（線を描く。pathLength="100" をつける）、a-pop（ポンと出る）、a-fade、a-glow（光る）、a-blink、d1〜d4（遅らせる）
function vSteps(fr){fr=fr.filter(Boolean);return`<div class="steps" data-n="${fr.length}">${fr.map(f=>`<template><div class="sf">${f.s||''}</div><p class="scap">${f.c||''}</p></template>`).join('')}<div class="sview" aria-live="polite"></div><div class="sctl"><button class="sprev" aria-label="前へ">◀</button><span class="sdots">${fr.map(()=>'<i></i>').join('')}</span><button class="snext">次へ ▶</button><button class="sre" hidden>もう一度</button></div></div>`}
// 式の変形を1行ずつ見せる（HTML）。parts: 文字列 or [文字列, 'hl'|'new'|'dim'|'big']
const vX=(...lines)=>`<div class="xl">${lines.map(l=>`<div class="xrow">${(Array.isArray(l)?l:[l]).map(p=>Array.isArray(p)?`<span class="x-${p[1]}">${p[0]}</span>`:`<span>${p}</span>`).join('')}</div>`).join('')}</div>`;
// 色つきのチップ（HTML）：items=[[文字, 色クラス]]
const vChips=(items,cls='')=>`<div class="chips ${cls}">${items.map(([t,c,a])=>`<span class="cp ${c||''} ${a||''}">${t}</span>`).join('')}</div>`;
// 文字の書きかえ（つづり・仮名遣い）：from → to の、同じ部分は残し、消える文字に線、増える文字をポン
function vSpell(from,to,note){const a=[...from],b=[...to];let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;let s=0;while(s<a.length-p&&s<b.length-p&&a[a.length-1-s]===b[b.length-1-s])s++;
 const keep1=a.slice(0,p).join(''),del=a.slice(p,a.length-s).join(''),add=b.slice(p,b.length-s).join(''),keep2=a.slice(a.length-s).join('');
 return vSteps([{s:`<div class="spell"><span>${keep1}</span><span class="sp-del0">${del}</span><span>${keep2}</span></div>`,c:'もとの形'},
  {s:`<div class="spell"><span>${keep1}</span><span class="sp-del">${del}</span><span class="sp-add a-pop">${add}</span><span>${keep2}</span></div>`,c:note||'変わるところ'},
  {s:`<div class="spell done"><span>${keep1}</span><span class="sp-add">${add}</span><span>${keep2}</span></div>`,c:`→ <b>${to}</b>`}])}
