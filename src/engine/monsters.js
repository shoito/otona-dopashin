// SVG で自動生成するキャラクター。同じ種（seed）からは必ず同じキャラができる。
// デザイン：しずく形のやわらかい体、落ち着いた和の色、白く光る点の目（口はなし）、小さな手足、旅と勉強の小物
// stage: 0=たまご 1=ちび 2=こども 3=おとな 4=ボス。rarity: N / R / SR（小物の数と珍しさが変わる）
function mRng(seed){let s=parseInt(hash(seed),36)|0;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const M_SYL=['ド','パ','ピ','ポ','モ','ル','ニャ','ガ','ズ','キ','ム','ベ','チ','ラ','ゴ','ノ','ペ','ク','ミ','ボ','リ','ダ','ヌ','フ'],M_END=['ン','ル','ッチ','モン','ゴン','リン','タ','ボー','ピー','ドン','マル','すけ'];
function monName(seed){const r=mRng(seed+'name'),n=1+Math.floor(r()*2);let s='';for(let i=0;i<n;i++)s+=M_SYL[Math.floor(r()*M_SYL.length)];return s+M_END[Math.floor(r()*M_END.length)]}
// 体の色：藍・桜・墨・栗・灰茶 を中心にした落ち着いた色
const M_COL=['#24345e','#f0c3cb','#5b5e63','#8b5434','#9b918a','#24345e','#f0c3cb','#4a5578','#c9b8a0','#6e7f63','#b07a74'];
const mShade=(hex,f)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.round(f<0?v*(1+f):v+(255-v)*f));return'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')};
const mLight=hex=>{const n=parseInt(hex.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)>150};
let mUid=0;
function monster(seed,{stage=3,rarity='N',boss=false}={}){const r=mRng(seed),id='m'+(mUid++),ink='#2e2b33';
 const base=boss?pick2(r,['#24345e','#3b3d42','#5b2f2a']):M_COL[Math.floor(r()*M_COL.length)],hi=mShade(base,.28),lo=mShade(base,-.28),line=mShade(base,-.55);
 const lightBody=mLight(base);
 const defs=`<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${lo}"/></linearGradient><radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
 const shadow=`<ellipse cx="60" cy="110" rx="${stage===0?20:boss?34:26}" ry="4" fill="#3a3550" opacity=".16"/>`;
 // たまご：割れ目から白い目がのぞく
 if(stage===0){return`<svg class="mon" viewBox="0 -6 120 126" role="img" aria-label="たまご">${defs}${shadow}<path d="M60 40C78 40 88 66 88 82C88 98 76 108 60 108C44 108 32 98 32 82C32 66 42 40 60 40Z" fill="url(#${id}g)" stroke="${line}" stroke-width="2"/>
  <path d="M38 76l7 -5l6 6l6 -6l6 6l6 -6l6 6l7 -5" fill="none" stroke="${line}" stroke-width="2" stroke-linejoin="round"/><path d="M40 78l5 -3l6 6l6 -6l6 6l6 -6l6 6l5 -3V86H40Z" fill="${ink}" opacity=".85"/>
  <circle cx="53" cy="81" r="2.6" fill="#fff"/><circle cx="67" cy="81" r="2.6" fill="#fff"/><ellipse cx="50" cy="56" rx="6" ry="9" fill="#fff" opacity=".22"/></svg>`}
 const s=[0,.72,.86,1,1.14][stage],shape=boss?0:Math.floor(r()*3),w=[28,24,30][shape]*s,H=[64,72,58][shape]*s,bot=106,top=bot-H,my=bot-H*.42,tilt=shape===2?0:(r()-.4)*10*s;
 const tx=60+tilt,body=shape===2
  ?`M60 ${top}C${60+w*.95} ${top} ${60+w} ${top+H*.34} ${60+w} ${my}C${60+w} ${bot-5} ${60+w*.55} ${bot} 60 ${bot}C${60-w*.55} ${bot} ${60-w} ${bot-5} ${60-w} ${my}C${60-w} ${top+H*.34} ${60-w*.95} ${top} 60 ${top}Z`
  :`M${tx} ${top}C${tx+w*.22} ${top+H*.1} ${60+w*1.02} ${top+H*.2} ${60+w} ${my}C${60+w} ${bot-5} ${60+w*.55} ${bot} 60 ${bot}C${60-w*.55} ${bot} ${60-w} ${bot-5} ${60-w} ${my}C${60-w*1.02} ${top+H*.2} ${tx-w*.22} ${top+H*.1} ${tx} ${top}Z`;
 const ey=shape===2?top+H*.42:bot-H*.56,ex=w*.4,er=3.6*s;
 // 小物を選ぶ（レアほど多く・珍しく）
 const COMMON=['scarf','camera','furoshiki','glasses','book'],SPECIAL=['kasa','wagasa','hachimaki'];
 let acc=[];if(boss)acc=['kabuto'];else if(stage===2)acc=r()<.6?[pick2(r,COMMON)]:[];else if(stage>=3){
  if(rarity==='N')acc=r()<.8?[pick2(r,COMMON)]:[];else if(rarity==='R')acc=[pick2(r,SPECIAL)].concat(r()<.5?[pick2(r,COMMON)]:[]);else acc=[pick2(r,SPECIAL),pick2(r,COMMON)];
  if(acc.includes('kasa')&&acc.includes('hachimaki'))acc=acc.filter(a=>a!=='hachimaki')}
 const has=a=>acc.includes(a);
 const stroke=`stroke="${line}" stroke-width="1.8"`;
 // 腕・足
 const armY=my+6*s,armUp=has('wagasa');
 const armL=`<ellipse cx="${60-w-1}" cy="${armY}" rx="${4.6*s}" ry="${8*s}" fill="${base}" ${stroke} transform="rotate(22 ${60-w-1} ${armY})"/>`;
 const armR=armUp?`<ellipse cx="${60+w+1}" cy="${armY-7*s}" rx="${4.6*s}" ry="${8*s}" fill="${base}" ${stroke} transform="rotate(-35 ${60+w+1} ${armY-7*s})"/>`:`<ellipse cx="${60+w+1}" cy="${armY}" rx="${4.6*s}" ry="${8*s}" fill="${lo}" ${stroke} transform="rotate(-22 ${60+w+1} ${armY})"/>`;
 const feet=`<ellipse cx="${60-w*.42}" cy="${bot-1}" rx="${6*s}" ry="${3.6*s}" fill="${lo}" ${stroke}/><ellipse cx="${60+w*.42}" cy="${bot-1}" rx="${6*s}" ry="${3.6*s}" fill="${lo}" ${stroke}/>`;
 const bod=`<path d="${body}" fill="url(#${id}g)" ${stroke}/><ellipse cx="${60-w*.4}" cy="${top+H*.38}" rx="${w*.22}" ry="${H*.12}" fill="#fff" opacity=".16"/>`;
 // 目：白く光る点
 let eyes;if(boss)eyes=`<path d="M${60-ex-er*1.6} ${ey-er*.9}L${60-ex+er*1.5} ${ey+er*.4}L${60-ex+er*1.2} ${ey+er*1.3}L${60-ex-er*1.6} ${ey+er*.2}Z M${60+ex+er*1.6} ${ey-er*.9}L${60+ex-er*1.5} ${ey+er*.4}L${60+ex-er*1.2} ${ey+er*1.3}L${60+ex+er*1.6} ${ey+er*.2}Z" fill="#fff"/><circle cx="${60-ex}" cy="${ey}" r="${er*3}" fill="url(#${id}h)" opacity=".35"/><circle cx="${60+ex}" cy="${ey}" r="${er*3}" fill="url(#${id}h)" opacity=".35"/>`;
 else eyes=[60-ex,60+ex].map(x=>`<circle cx="${x}" cy="${ey}" r="${er*2.6}" fill="url(#${id}h)" opacity="${lightBody?.25:.4}"/><circle cx="${x}" cy="${ey}" r="${er}" fill="#fff"${lightBody?` stroke="${mShade(base,-.18)}" stroke-width=".8"`:''}/>`).join('');
 // ---- 小物 ----
 let back='',front='',head='';
 const hatY=shape===2?top+H*.12:top+H*.24;
 if(has('kasa')){const bw=w*1.25;head+=`<path d="M${60-bw} ${hatY+3}Q60 ${hatY-H*.42} ${60+bw} ${hatY+3}Q60 ${hatY+9*s} ${60-bw} ${hatY+3}Z" fill="#d9b65a" stroke="#8a6a24" stroke-width="1.6"/>`+[-.5,-.2,.1,.4].map(f=>`<path d="M60 ${hatY-H*.17}L${60+bw*f*1.6} ${hatY+3}" stroke="#b08f3c" stroke-width=".8"/>`).join('')+
  `<path d="M${60-w*.62} ${hatY+4}Q${60-w*.55} ${ey+12*s} 60 ${ey+14*s}Q${60+w*.55} ${ey+12*s} ${60+w*.62} ${hatY+4}" fill="none" stroke="#caa33f" stroke-width="1.3"/><path d="M57 ${ey+14*s}q-4 4 -2 7M63 ${ey+14*s}q4 4 2 7" fill="none" stroke="#caa33f" stroke-width="1.3"/>`}
 if(has('hachimaki')){const y=ey-er*3.4,hw=w*.98;head+=`<path d="M${60-hw} ${y+2}Q60 ${y-3} ${60+hw} ${y+2}L${60+hw} ${y+7*s}Q60 ${y+2} ${60-hw} ${y+7*s}Z" fill="#fff" stroke="${ink}" stroke-width="1.2"/><circle cx="60" cy="${y+2.4*s}" r="${2.6*s}" fill="#c8322f"/><path d="M${60+hw-1} ${y+3}q9 -6 14 -2M${60+hw-1} ${y+5}q8 3 12 8" fill="none" stroke="#fff" stroke-width="${3*s}" stroke-linecap="round"/><path d="M${60+hw-1} ${y+3}q9 -6 14 -2M${60+hw-1} ${y+5}q8 3 12 8" fill="none" stroke="${ink}" stroke-width=".8"/>`}
 if(has('glasses'))head+=[60-ex,60+ex].map(x=>`<circle cx="${x}" cy="${ey}" r="${er*2.4}" fill="#fff" fill-opacity=".08" stroke="#c9a24a" stroke-width="1.4"/>`).join('')+`<path d="M${60-ex+er*2.4} ${ey}H${60+ex-er*2.4}" stroke="#c9a24a" stroke-width="1.4"/>`;
 if(has('scarf')){const y=ey+12*s,sw=w*.97;front+=`<path d="M${60-sw} ${y}Q60 ${y+6*s} ${60+sw} ${y}L${60+sw} ${y+7*s}Q60 ${y+13*s} ${60-sw} ${y+7*s}Z" fill="#c8322f" stroke="#7d1d1b" stroke-width="1.3"/><path d="M${60+w*.35} ${y+7*s}l${3*s} ${17*s}l${7*s} ${-1*s}l${-3*s} ${-17*s}Z" fill="#b52b28" stroke="#7d1d1b" stroke-width="1.3"/><path d="M${60+w*.35+3*s} ${y+22*s}l1 3M${60+w*.35+6*s} ${y+22*s}l1 3" stroke="#7d1d1b" stroke-width="1"/>`}
 if(has('camera')){const y=ey+22*s;front+=`<path d="M${60-w*.75} ${ey+6*s}Q${60-w*.3} ${y} 60 ${y}Q${60+w*.3} ${y} ${60+w*.75} ${ey+6*s}" fill="none" stroke="${ink}" stroke-width="1.6"/><rect x="${60-8*s}" y="${y-3*s}" width="${16*s}" height="${11*s}" rx="${2*s}" fill="#e8964a" stroke="#8a4f1c" stroke-width="1.3"/><circle cx="60" cy="${y+2.6*s}" r="${3.4*s}" fill="#f6d7a8" stroke="#8a4f1c" stroke-width="1.2"/><circle cx="60" cy="${y+2.6*s}" r="${1.4*s}" fill="#5a3412"/><rect x="${60+3*s}" y="${y-5*s}" width="${4*s}" height="${2.4*s}" fill="#8a4f1c"/>`}
 if(has('book')){const y=armY+2*s,x=60-w*.95;front+=`<rect x="${x-3*s}" y="${y-4*s}" width="${15*s}" height="${18*s}" rx="${1.5*s}" fill="#3e6db5" stroke="#1f3a6a" stroke-width="1.3" transform="rotate(-10 ${x} ${y})"/><path d="M${x} ${y}h${9*s}M${x} ${y+4*s}h${9*s}" stroke="#fff" stroke-width="1" opacity=".7" transform="rotate(-10 ${x} ${y})"/>`}
 if(has('furoshiki')){const x=60+w+5*s,y=bot-6*s;front+=`<path d="M${x-9*s} ${y}Q${x-10*s} ${y-12*s} ${x} ${y-12*s}Q${x+10*s} ${y-12*s} ${x+9*s} ${y}Q${x} ${y+5*s} ${x-9*s} ${y}Z" fill="#4f8a5a" stroke="#2c5233" stroke-width="1.3"/><path d="M${x-3*s} ${y-12*s}l-3 -6l5 3M${x+3*s} ${y-12*s}l3 -6l-5 3" fill="#4f8a5a" stroke="#2c5233" stroke-width="1.2"/><path d="M${x-5*s} ${y-5*s}q2 -3 4 0q2 3 4 0M${x-3*s} ${y-1*s}q2 -2 3 0" fill="none" stroke="#e8f2e4" stroke-width="1.1"/>`}
 if(has('wagasa')){const hx=60+w+2*s,hy=armY-12*s,cx=hx+10*s,cy=top-2*s,R=24*s;back+=`<path d="M${hx} ${hy}L${cx} ${cy}" stroke="#5a3d22" stroke-width="1.8"/>`;
  front+=`<path d="M${cx-R} ${cy+4*s}Q${cx} ${cy-R*.85} ${cx+R} ${cy+4*s}Z" fill="#3a5a8a" stroke="#1e3557" stroke-width="1.5" transform="rotate(14 ${cx} ${cy})"/>`+[-.66,-.33,0,.33,.66].map(f=>`<path d="M${cx} ${cy-R*.4}L${cx+R*f*1.05} ${cy+4*s}" stroke="#1e3557" stroke-width=".9" transform="rotate(14 ${cx} ${cy})"/>`).join('')+`<circle cx="${cx}" cy="${cy-R*.4}" r="${1.6*s}" fill="#1e3557" transform="rotate(14 ${cx} ${cy})"/><path d="M${hx} ${hy}L${hx+3*s} ${hy+6*s}" stroke="#5a3d22" stroke-width="2.2" stroke-linecap="round"/>`}
 if(has('kabuto')){const y=top+H*.3;head+=`<path d="M${60-w*1.02} ${y+6}Q60 ${y-H*.36} ${60+w*1.02} ${y+6}Q60 ${y-2} ${60-w*1.02} ${y+6}Z" fill="#2b2d34" stroke="#111" stroke-width="1.6"/><path d="M${60-w*1.1} ${y+5}q-4 8 2 12h${w*.5}M${60+w*1.1} ${y+5}q4 8 -2 12h${-w*.5}" fill="#2b2d34" stroke="#111" stroke-width="1.4"/><path d="M60 ${y-H*.1}C${60-12*s} ${y-H*.22} ${60-22*s} ${y-H*.4} ${60-15*s} ${y-H*.5}C${60-15*s} ${y-H*.36} ${60-7*s} ${y-H*.24} 60 ${y-H*.17}C${60+7*s} ${y-H*.24} ${60+15*s} ${y-H*.36} ${60+15*s} ${y-H*.5}C${60+22*s} ${y-H*.4} ${60+12*s} ${y-H*.22} 60 ${y-H*.1}Z" fill="#d8b04a" stroke="#7d5f16" stroke-width="1.4"/><circle cx="60" cy="${y-H*.1}" r="${3*s}" fill="#d8b04a" stroke="#7d5f16" stroke-width="1.2"/>`}
 const glow=rarity==='SR'?`<circle cx="60" cy="${my-6}" r="${w*1.9}" fill="#f6e6b8" opacity=".55"/>`:rarity==='R'?`<circle cx="60" cy="${my-6}" r="${w*1.75}" fill="#e6ecf4" opacity=".6"/>`:'';
 const spark=rarity==='SR'?[[22,30],[98,40],[94,92]].map(([x,y])=>`<path d="M${x} ${y-5}Q${x} ${y} ${x+5} ${y}Q${x} ${y} ${x} ${y+5}Q${x} ${y} ${x-5} ${y}Q${x} ${y} ${x} ${y-5}Z" fill="#d8b04a"/>`).join(''):'';
 return`<svg class="mon" viewBox="0 -6 120 126" role="img" aria-label="${monName(seed)}">${defs}${glow}${shadow}${back}${feet}${armL}${bod}${armR}${eyes}${front}${head}${spark}</svg>`}
function pick2(r,a){return a[Math.floor(r()*a.length)]}
