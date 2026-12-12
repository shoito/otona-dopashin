const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2]||'artifact.html','utf8');
const s0=html.indexOf('<script>')+8;const s1=html.indexOf('</script>',s0);const js=html.slice(s0,s1);
const cut=js.indexOf('// ---------- state ----------');
const pw0=js.indexOf("// 問題ごとに作った誤答");const pw1=js.indexOf('// ---------- 出題のしくみ');
let code=js.slice(0,cut)+'\n'+js.slice(pw0,pw1);
code=code.replace(/^\s*\{/, '');
code+=`
;globalThis.__OUT={SUBJECTS:SUBJECTS.map(sb=>({id:sb.id,name:sb.name,desc:sb.desc,lang:sb.lang,how:sb.how,groups:sb.groups,tipTitle:sb.tipTitle,tips:sb.tips,
 units:Object.fromEntries(Object.entries(sb.units).map(([k,u])=>[k,{...u,figSvg:u.fig&&FIGS[u.fig]?FIGS[u.fig]:null}])),
 cards:sb.cards.map(c=>({...c,figSvg:c.fig&&FIGS[c.fig]?FIGS[c.fig]:null,qfigSvg:c.qfig&&FIGS[c.qfig]?FIGS[c.qfig]:null}))})),CATS};`;
const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':stub,apply:()=>stub,construct:()=>stub});
const ctx={console,document:stub,window:stub,localStorage:{getItem:()=>null,setItem(){}},navigator:{userAgent:''},matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},setTimeout(){},innerWidth:400,location:{hash:''},speechSynthesis:stub};
vm.createContext(ctx);
try{vm.runInContext(code,ctx)}catch(e){console.error('ERR',e.message,e.stack.split('\n').slice(0,3).join('\n'))}
const o=ctx.__OUT;if(o){fs.writeFileSync('data.json',JSON.stringify(o));console.log(o.SUBJECTS.map(s=>s.id+':'+s.cards.length+'/'+Object.keys(s.units).length).join(' '))}
