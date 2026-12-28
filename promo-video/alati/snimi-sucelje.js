// Snima PRAVO sučelje igre (index.html iz korijena repozitorija). Zamijenjen je samo mrežni sloj:
// pitanja dolaze iz javne pričuvne baze questions.js, a igrači na ljestvici su izmišljeni demo podaci.
// Pokretanje: node alati/snimi-sucelje.js   (treba playwright)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),vm=require('vm');
const ROOT=path.join(__dirname,'../..'),OUT=path.join(__dirname,'../project/assets/sucelje'),FONTS=path.join(__dirname,'../project/assets/fonts');fs.mkdirSync(OUT,{recursive:true});
const ctx=vm.createContext({});const bank=vm.runInContext(fs.readFileSync(path.join(ROOT,'questions.js'),'utf8')+';BANK',ctx);
const all=Object.values(bank).flat(2),pick=id=>{const q=all.find(x=>x?.id===id);if(!q)throw Error('nema pitanja '+id);return q};
const SHOW=[[1,'l2',9.4],[4,'po07',8.1],[7,'po04',7.3],[10,'sp06',5.2]].map(([no,id,seconds])=>({no,seconds,...pick(id),id:id+'-v'+no}));
const CATS=['Logika','Sport','Geografija','Povijest','Hrvatski jezik','Matematika','Prirodne znanosti','Informatika','Kultura','Promet'];
const rec=i=>({s:1,p:10,cat:CATS[i],seconds:[9.4,6.2,4.8,8.1,5.5,7.9,7.3,3.6,6.6,5.2][i],timedOut:false,level:2,questionId:'d'+i,questionType:'choice',questionText:'-',userAnswer:'-',correctAnswer:'-',explanation:''});
const RANK=['NOVA','TI','ORBITA','PIXEL','KOMET'].map((nickname,i)=>({place:i+1,nickname,me:nickname==='TI',avatar_id:['px05','px02','px09','px08','px13'][i],points:[98.25,96.5,91.75,88,84.5][i],played:1,average:90,best:98}));
const fake=`(()=>{const U={id:'u1',email:'a@b.c',user_metadata:{nickname:'TI',avatar_id:'px02',race:false}};
const R={grp_list:()=>[],my_knowledge:()=>({stats:{},titles:[],fresh:[]}),my_hangar:()=>({parts:[],fresh:[],config:{}}),mystery_stats:()=>({}),community:()=>({rows:${JSON.stringify(RANK)},players:5,days:[]}),
quiz_sync:()=>({claimed:[],today:window.__records.length===10?window.__records:null}),quiz:a=>{const q=window.__q;if(a.p_index!==null)window.__records.push({...${JSON.stringify(rec(0))},cat:q.cat,seconds:q.seconds,userAnswer:a.p_answer,correctAnswer:q.answer,explanation:q.explain});return{done:window.__records.length===10&&a.p_index===null,records:window.__records,elapsed:0,question:q}}};
const from=()=>{let one=false;const o={select:()=>o,eq:()=>o,order:()=>o,upsert:()=>o,insert:()=>o,maybeSingle(){one=true;return o},single(){one=true;return o},then(r,e){return Promise.resolve({data:one?{nickname:'TI',avatar_id:'px02'}:[],error:null}).then(r,e)}};return o};
window.supabase={createClient:()=>({from,rpc:async(n,a)=>({data:R[n]?R[n](a):null,error:null}),auth:{getSession:()=>Promise.resolve({data:{session:{user:U}}}),onAuthStateChange(){},updateUser:()=>Promise.resolve({data:{user:U},error:null})}})}})();`;
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
(async()=>{
  const server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);
  const base=`http://localhost:${server.address().port}/`,browser=await chromium.launch();
  const open=async(state={})=>{const c=await browser.newContext({viewport:{width:360,height:800},deviceScaleFactor:3,locale:'hr-HR'});
    await c.route(u=>!u.href.startsWith('http://localhost'),r=>{const u=r.request().url();if(u.includes('supabase-js'))return r.fulfill({contentType:'text/javascript',body:fake});if(u.includes('fonts.googleapis'))return r.fulfill({contentType:'text/css',body:fs.readFileSync(path.join(FONTS,'fontovi.css'),'utf8').replaceAll('url(','url('+base+'promo-video/project/')});return r.abort()});
    await c.addInitScript(s=>{window.__records=s.records||[];window.__q=s.q},state);const p=await c.newPage();p.on('pageerror',e=>console.log('GREŠKA',e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text()))console.log(m.text())});
    await p.clock.install({time:new Date('2026-12-28T10:00:00')});await p.goto(base);await p.clock.pauseAt(new Date('2026-12-28T10:01:00'));await p.clock.runFor(1500);await p.waitForSelector('.go:not([disabled])');await p.addStyleTag({content:'main .timer-row+.question-note,.scanlines,.grade-pop,.fx-flash{display:none!important}*{caret-color:transparent!important}'});await p.evaluate(()=>document.fonts.ready);return p};
  const shot=async(p,sel,name)=>(await new Promise(r=>setTimeout(r,700)),p.locator(sel).first().screenshot({path:path.join(OUT,name+'.png')}));
  let p=await open();await p.screenshot({path:path.join(OUT,'pocetna.png')});await p.context().close();
  for(const q of SHOW){
    p=await open({q,records:Array.from({length:q.no-1},(_,i)=>rec(i))});await p.click('.go');await p.clock.runFor(300);await p.waitForSelector('.confirm-answer');
    await p.mouse.move(0,0);const n='p'+String(q.no).padStart(2,'0');await shot(p,'main',n+'-a');
    if(q.no===10)for(const s of [1,2,3,4]){await p.clock.runFor(1000);await shot(p,'main',`${n}-a${s}`)}
    await p.getByRole('button',{name:q.answer,exact:true}).click();await p.mouse.move(0,0);await p.clock.runFor(200);await shot(p,'main',n+'-b');
    await p.click('.confirm-answer');await p.waitForSelector('.feedback');if(q.no===10){await p.addStyleTag({content:'.grade-pop{display:block!important;animation:none!important;opacity:1!important}'});await shot(p,'.grade-pop','ocjena-10');await p.addStyleTag({content:'.grade-pop{display:none!important}'})}await p.clock.runFor(600);if(q.no===1)await shot(p,'main',n+'-c');await p.context().close();
  }
  p=await open({records:CATS.map((_,i)=>rec(i))});await p.click('.go');await p.clock.runFor(600);await p.waitForSelector('.score-hero');await shot(p,'.score-hero','rezultat-okvir');await p.context().close();
  p=await open();await p.click('#login-button');await p.clock.runFor(500);await p.click('.id-keys >> text=SVI REZULTATI');await p.clock.runFor(500);await p.waitForSelector('.podium');await p.waitForLoadState('networkidle');
  await shot(p,'.podium','postolje');const rows=p.locator('.view-out .stat-row');for(let i=0;i<3;i++)await rows.nth(i).screenshot({path:path.join(OUT,`red-${i+1}.png`)});
  await browser.close();server.close();console.log(fs.readdirSync(OUT).length+' slika u '+OUT);
})().catch(e=>{console.error(e);process.exit(1)});
