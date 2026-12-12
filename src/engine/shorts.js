// ---------- ショート（30〜60秒の縦型アニメーション＋最後に1問） ----------
// データは content/shorts/<教科>.js の SHORTS（scenes() は場面の配列：{v:SVG, t:字幕と日本語の読み上げ, en:英語の読み上げ}）
// 見るだけで終わらせないため、最後にそのスキルの本物の問題を1問出し、答えは間隔反復（記憶カード）に入れる。1日5本まで
const SHMAX=5,SHC={bg:'var(--p-sumi-750)',w:'var(--p-white)',y:'var(--p-brass-500)',r:'var(--p-world-6)',g:'var(--p-world-2)',b:'var(--p-world-1)',m:'var(--p-sumi-300)',o:'var(--p-brass-500)'};
const shSvg=inner=>`<svg class="shv" viewBox="0 0 360 400" role="img">${inner}</svg>`;
const shT=(x,y,t,o={})=>`<text class="ap" x="${x}" y="${y}" text-anchor="${o.a||'middle'}" font-size="${o.s||28}" font-weight="${o.w||900}" fill="${SHC[o.c||'w']||o.c}" style="--d:${o.d||0}s">${t}</text>`;
const shR=(x,y,w,h,c,o={})=>`<rect class="ap" x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx??12}" fill="${SHC[c]||c}" fill-opacity="${o.op??1}" stroke="${o.st?SHC[o.st]||o.st:'none'}" stroke-width="${o.sw||3}" style="--d:${o.d||0}s"/>`;
const shL=(x1,y1,x2,y2,c,o={})=>`<line class="ap" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${SHC[c]||c}" stroke-width="${o.sw||4}" stroke-linecap="round" style="--d:${o.d||0}s"${o.dash?` stroke-dasharray="${o.dash}"`:''}/>`;
// 大きな文字を縦にならべる。行は文字列か [文字, 色, 大きさ]。色 ng は ✗＋取り消し線、ok は ✓
function shB(lines,o={}){const L=lines.map(l=>Array.isArray(l)?l:[l]),gap=o.gap||66,y0=(o.y??200)-(L.length-1)*gap/2;
 return shSvg(L.map(([t,c,s],i)=>{const y=y0+i*gap,d=(o.d||0)+i*(o.step??.55),fs=s||(o.s||34);
  if(c==='ng'){const w=[...('✗ '+t)].reduce((a,ch)=>a+(ch.charCodeAt(0)<256?.56:1),0)*fs;return shT(180,y,'✗ '+t,{c:'r',s:fs,d})+shL(Math.max(8,180-w/2+fs*.9),y-fs*.32,Math.min(352,180+w/2),y-fs*.32,'r',{d:d+.35,sw:4})}
  if(c==='ok')return shT(180,y,'✓ '+t,{c:'g',s:fs,d});return shT(180,y,t,{c:c||'w',s:fs,d})}).join(''))}
// 数直線（-n〜n）と矢印
function shNum(from,to,o={}){const X=v=>180+v*28,ar=`<path class="ap" d="M${X(from)} 210 Q${(X(from)+X(to))/2} ${150} ${X(to)} 205" fill="none" stroke="${SHC[o.c||'y']}" stroke-width="5" style="--d:${o.d??.6}s"/>`;
 let h=shL(20,230,340,230,'m',{sw:3});for(let v=-5;v<=5;v++)h+=shL(X(v),222,X(v),238,'m',{sw:2})+shT(X(v),262,v<0?'−'+(-v):String(v),{s:14,c:'m',w:700});
 return h+`<circle class="ap" cx="${X(from)}" cy="230" r="9" fill="${SHC.w}" style="--d:.3s"/>`+ar+`<circle class="ap" cx="${X(to)}" cy="230" r="10" fill="${SHC[o.c||'y']}" style="--d:${(o.d??.6)+.5}s"/>`}
// 天びん（左右に文字）
const shScale=(l,r,o={})=>shL(180,120,180,330,'m',{sw:6})+shL(70,150,290,150,'w',{sw:6,d:.2})+shR(40,160,120,60,'b',{op:.85,d:.4})+shR(200,160,120,60,'o',{op:.85,d:.4})+shT(100,200,l,{s:o.s||26,d:.6})+shT(260,200,r,{s:o.s||26,d:.6})+shR(140,330,80,14,'m',{rx:6})
const SHORTS_ON=typeof SHORTS!=='undefined'?SHORTS:[];
const shLocal=g=>{const[gr,s]=g.split(':');return gr===CONFIG.grade?s:gr+'-'+s};
const SHLIST=SHORTS_ON.map(x=>({...x,sk:x.skills.map(shLocal).find(k=>SK[k]&&CARDS.some(c=>c.sk===k))})).filter(x=>x.sk);
D.shorts=D.shorts||{};
const shToday=()=>{const t=TODAY();return D.shd&&D.shd.d===t?D.shd.n:0};
const shs={cur:null,i:0,tok:0,paused:false};
function shJaVoice(){try{const v=speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang));return v.find(x=>/natural|neural|premium|enhanced|online|google|kyoko|o-ren|nanami/i.test(x.name))||v[0]||null}catch(e){return null}}
function speakJa(t){return new Promise(res=>{if(!t||!SP.ok||!D.snd)return res();try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(plain(t).replace(/[✓✗]/g,''));const v=shJaVoice();if(v)u.voice=v;u.lang='ja-JP';u.rate=1.05;let done=false;const fin=()=>{if(!done){done=true;res()}};u.onend=fin;u.onerror=fin;setTimeout(fin,4000+plain(t).length*220);speechSynthesis.speak(u)}catch(e){res()}})}
const shWait=ms=>new Promise(r=>setTimeout(r,ms));
function shList(){const n=shToday(),order=SHLIST.slice().sort((a,b)=>(D.shorts[a.id]?1:0)-(D.shorts[b.id]?1:0)||(D.gap[a.sk]?0:1)-(D.gap[b.sk]?0:1));
 return`<p class="note">1本30〜60秒。最後に1問答えると、ふだんの復習にも入るよ。今日は <b>${n} / ${SHMAX}</b> 本。${n>=SHMAX?'<br>今日はここまで！ また明日。':''}</p><div class="shl">${order.map(x=>`<button class="shrow${D.shorts[x.id]?' done':''}" data-short="${x.id}"${n>=SHMAX?' disabled':''}><span class="shic">${D.shorts[x.id]?'✓':'▶'}</span><span><b>${esc(x.title)}</b><small>${esc(x.hook)}</small></span></button>`).join('')}</div>`}
function shOpen(id){if(shToday()>=SHMAX){banner('今日のショートはここまで！ また明日');return}const x=SHLIST.find(s=>s.id===id);if(!x)return;$('#lesson').hidden=true;unlockSpeech();
 shs.cur={...x,sc:x.scenes()};shs.paused=false;$('#shT').textContent=x.title;$('#shQ').hidden=true;$('#shQ').innerHTML='';$('#shStage').hidden=false;$('#shCap').hidden=false;$('#shNav').hidden=false;
 $('#shBar').innerHTML=shs.cur.sc.map(()=>'<i><b></b></i>').join('')+'<i class="q"><b></b></i>';$('#shortS').hidden=false;document.body.classList.add('noscroll');shScene(0)}
function shClose(){shs.tok++;try{speechSynthesis.cancel()}catch(e){}$('#shortS').hidden=true;document.body.classList.remove('noscroll');home()}
async function shScene(i){const S=shs.cur;if(!S)return;const tok=++shs.tok;shs.i=i;const sc=S.sc[i],min=Math.max(2600,plain(sc.t).length*130)+(sc.en?1600:0);
 $('#shStage').innerHTML=sc.v;$('#shCap').innerHTML=`${sc.t}${sc.en?`<span class="shen" lang="en">${kara(sc.en)}</span>`:''}`;
 [...$('#shBar').children].forEach((b,j)=>{b.className=(j<i?'done':j===i?'on':'')+(j===S.sc.length?' q':'');b.firstChild.style.animationDuration=j===i?(min+(D.snd&&SP.ok?1500:0))+'ms':''});
 $('#shPause').textContent=shs.paused?'▶':'⏸';if(shs.paused)return;
 if(D.snd&&SP.ok){await speakJa(sc.t);if(tok!==shs.tok)return;if(sc.en){await shWait(250);await speak(sc.en,{force:true,el:$('#shCap .shen')});if(tok!==shs.tok)return}await shWait(600)}
 else await shWait(min);
 if(tok!==shs.tok||shs.paused)return;i+1<S.sc.length?shScene(i+1):shQuiz()}
function shPause(){if(!shs.cur)return;shs.paused=!shs.paused;shs.tok++;try{speechSynthesis.cancel()}catch(e){}$('#shPause').textContent=shs.paused?'▶':'⏸';$('#shortS').classList.toggle('paused',shs.paused);if(!shs.paused)shScene(shs.i)}
function shSkip(d){if(!shs.cur)return;const j=shs.i+d;try{speechSynthesis.cancel()}catch(e){}shs.paused=false;$('#shortS').classList.remove('paused');if(j<0)return shScene(0);j<shs.cur.sc.length?shScene(j):shQuiz()}
// 最後の1問：そのスキルの本物の問題（選択式）。答えは記憶カードに入る
function shQuiz(){const S=shs.cur;shs.tok++;let c,q;for(let k=0;k<12;k++){c=pick(cardsOf(S.sk));q=genQ(c);if(q.ch&&q.ch.length>=2&&q.type!=='order'&&q.type!=='write'&&q.type!=='speak')break;q=null}
 [...$('#shBar').children].forEach((b,j)=>b.className=j<S.sc.length?'done':'on q');
 D.shd={d:TODAY(),n:shToday()+1};const st=D.shorts[S.id]||(D.shorts[S.id]={});st.v=TODAY();save();
 $('#shStage').hidden=true;$('#shCap').hidden=true;$('#shNav').hidden=true;$('#shQ').hidden=false;
 if(!q){$('#shQ').innerHTML=shEnd(null);return}shs.q=q;shs.c=c;
 $('#shQ').innerHTML=`<p class="shql">さっそく1問！</p><div class="shqq">${q.q}${q.viz||''}</div><div class="choices${q.ch.some(x=>plain(x).length>14)?' one':''}">${q.ch.map((x,i)=>`<button data-sha="${i}"><span class="k">${i+1}</span>${x}</button>`).join('')}</div>`}
function shAnswer(i,b){const q=shs.q,c=shs.c;if(!q||q.done)return;q.done=1;const ok=i===q.ok;srs(c.k,ok,false);const s=D.sk[c.sk]||(D.sk[c.sk]={c:0,n:0});s.n++;if(ok)s.c++;D.total++;const st=D.shorts[shs.cur.id];st.ok=ok?1:0;
 document.querySelectorAll('[data-sha]').forEach((x,j)=>{x.disabled=true;if(j===q.ok)x.classList.add('right')});if(!ok)b.classList.add('wrong');if(ok){D.xp+=10;tone(880,.15)}else tone(150,.3,'sawtooth',.07);save();
 $('#shQ').insertAdjacentHTML('beforeend',`<div class="shres ${ok?'good':'ng'}"><b>${ok?'正解！ +10XP':'おしい！'}</b>${ok?'':`<p>正解は <span class="ok">${q.ansH}</span></p>${q.evz||''}<p class="fbx">${q.exp}</p>`}</div>`+shEnd(ok))}
function shEnd(ok){const left=SHMAX-shToday(),nx=SHLIST.find(s=>!D.shorts[s.id]&&s.id!==shs.cur.id);
 return`<div class="shend">${left>0&&nx?`<button class="go" data-short="${nx.id}">次のショート ▶<small>${esc(nx.title)}</small></button>`:`<p class="note">${left<=0?'今日のショートはここまで。続きは今日のクエストで！':'今日の分はすべて見ました'}</p>`}<button class="ghost" id="shDone">ホームに戻る</button></div>`}
