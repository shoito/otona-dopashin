// ブラウザの戻る／進む対応
// 画面の積み重ね（HS.st）とオーバーレイ（レッスン・ショート・モーダル）の数から「あるべき履歴の深さ」を出し、
// 実際の履歴（HS.hd）と食いちがったら pushState / history.go で合わせる。
// 戻る：いちばん上のもの（モーダル→ショート→パネル→クエスト→画面）を1つ閉じる。進む：直前に戻った画面だけ開き直す。
const HS={st:['home'],hd:0,skip:0,fwd:[],ok:true,q:false};
try{HS.hd=(history.state&&history.state.dopa)||0;if(!history.state)history.replaceState({dopa:0},'')}catch(e){HS.ok=false}
const HOV=['#modal','#shortS','#lesson'];
const hOpen=s=>{const el=$(s);return!!el&&!el.hidden};
const HREN={home:()=>home(),world:()=>curW?world(curW):home(),dex:()=>dex(),stats:()=>stats(),voiceS:()=>{voiceUI();planUI();easyUI();whenUI();testUI();bakUI();show('voiceS')}};
function hScr(id){const s=HS.st;if(id==='home'){HS.st=['home'];return}
 if((id==='result'||id==='play')&&(s[s.length-1]==='play'||s[s.length-1]==='result'))s.pop();
 const i=s.indexOf(id);if(i>=0)s.length=i+1;else s.push(id);hQ()}
function hWant(){return HS.st.length-1+HOV.filter(hOpen).length}
function hSync(){HS.q=false;if(!HS.ok)return;const d=hWant();
 try{if(d>HS.hd){while(HS.hd<d)history.pushState({dopa:++HS.hd},'');HS.fwd=[]}
 else if(d<HS.hd){const n=HS.hd-d;HS.hd=d;HS.skip++;history.go(-n)}}catch(e){HS.ok=false}}
function hQ(){if(!HS.q){HS.q=true;queueMicrotask(hSync)}}
function hQuitRun(){clearInterval(timer);if(run){run.done=true;save()}try{speechSynthesis.cancel()}catch(e){}}
function hBack(){
 if(hOpen('#modal')){$('#mOk').click();return}
 if(hOpen('#shortS')){shClose();return}
 if(hOpen('#lesson')){closeLesson(false);return}
 const top=HS.st[HS.st.length-1];if(top==='home')return;
 if(top==='play'&&run&&!run.done){let y=true;try{y=confirm('クエストをやめる？\n（ここまでの記録は残るよ）')}catch(e){}if(!y)return;hQuitRun()}
 HS.st.pop();if(HREN[top])HS.fwd.push(top);const prev=HS.st[HS.st.length-1];(HREN[prev]||(()=>show(prev)))()}
addEventListener('popstate',e=>{if(!HS.ok)return;if(HS.skip){HS.skip--;return}
 const n=(e.state&&e.state.dopa)||0;
 if(n>HS.hd){HS.hd=n;const id=HS.fwd.pop();if(id&&HREN[id]&&!HOV.some(hOpen))HREN[id]();hQ();return}
 HS.hd=n;hBack();hQ()});
new MutationObserver(hQ).observe(document.body,{attributes:true,attributeFilter:['hidden'],subtree:true});
