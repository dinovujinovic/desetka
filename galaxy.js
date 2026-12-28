// DESETKA: Galaksija znanja (računa se iz spremljenih pokušaja).
// kategorija, ime planeta, dvije boje, promjer, prsten
const PLANETS=[['Sport','Sportaron','#ff8a3d','#7a1f3d',112,1],['Geografija','Terravia','#38d39f','#14508f',124,0],['Povijest','Kronos','#d9a441','#5b3416',104,0],['Opće znanje','Omnia','#b9a7ff','#3b2a7a',96,1],['Matematika','Aritmos','#5cc8ff','#1b2f7a',92,0],['Prirodne znanosti','Atomis','#6ee7a0','#0f5a5a',116,1],['Informatika i tehnologija','Kodex','#32e6dc','#10204a',108,0],['Kultura i umjetnost','Muzara','#ff6fb5','#4b1f6e',100,0],['Ekonomija i financijska pismenost','Valutar','#ffd166','#6a5410',88,0],['Promet','Signalis','#ff5d5d','#2b2f55',90,1],['Logika','Enigma','#8d5aff','#141040',94,0],['Svakodnevno praktično znanje','Praktika','#a3e635','#2f4a1a',86,0],['Zanimljivosti iz svijeta','Mirabilis','#ff9fd0','#1f6f8b',102,1]];
const sameCat=c=>c==='Informatika'?'Informatika i tehnologija':c==='Kultura'?'Kultura i umjetnost':c;
function categoryRows(attempts,cat){
  return attempts.map(a=>{const r=(a.results||[]).filter(x=>sameCat(x.cat)===cat&&!x.technicalSkip);
    return {date:a.challenge_date,n:r.length,ok:r.filter(x=>Number(x.s)>=.999).length,points:r.reduce((s,x)=>s+(Number(x.p)||0),0)}}).filter(d=>d.n).sort((a,b)=>a.date.localeCompare(b.date));
}
const totals=rows=>rows.reduce((t,d)=>({n:t.n+d.n,ok:t.ok+d.ok}),{n:0,ok:0});
const percent=t=>t.n?Math.floor(100*t.ok/t.n):null;
const catTotals=(attempts,cat)=>totals(categoryRows(attempts,cat));
// Najbolja kategorija: najveća točnost uz barem 3 odgovora, pri istom postotku ona s više odgovora.
const bestPlanet=attempts=>PLANETS.map(p=>[p,catTotals(attempts,p[0])]).filter(([,t])=>t.n>=3&&t.ok).sort((a,b)=>percent(b[1])-percent(a[1])||b[1].n-a[1].n)[0];
// Prsten oko planeta je točnost; planet bez odgovora ostaje u sjeni.
function planetNode(p,i,parent,attempts){
  const t=catTotals(attempts,p[0]),planet=el('span',{className:`planet${p[5]?' ringed':''}${t.n?'':' dark'}`},parent);
  planet.style.cssText=`--a:${p[2]};--b:${p[3]};--s:${p[4]}px;--d:${-i*.7}s;--glow:${t.n?8+percent(t)/5:0}px;--p:${percent(t)||0}`;
  planet.innerHTML=`<i class="gauge"></i>${surfaceSVG(p[0])}${iconSVG(p[0])}`;
}
// Spiralna galaksija iscrtana jednom u niskoj rezoluciji; nagib i vrtnju radi CSS.
function galaxyDisc(parent){
  const box=el('span',{className:'disc'},parent),c=el('canvas',{width:220,height:220},box),g=c.getContext('2d');box.setAttribute('aria-hidden','true');let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<5200;i++){const r=Math.pow(rnd(),.7)*108,a=(i%3)*2.094+r*.052+(rnd()+rnd()-1)*(.95-r*.004),q=1-r/112;
    g.globalAlpha=.12+q*.55*rnd();g.fillStyle=r<26?'#fff1c2':['#8d5aff','#5cc8ff','#ff6fb5','#46539a','#b9a7ff'][i*7%5];const d=rnd()>.93?2:1;g.fillRect(Math.round(110+Math.cos(a)*r),Math.round(110+Math.sin(a)*r),d,d)}
}
const explored=attempts=>PLANETS.filter(p=>catTotals(attempts,p[0]).n).length;
function galaxyCard(parent,attempts){
  const card=el('button',{type:'button',className:'galaxy-card',onclick:()=>openGalaxy(attempts)},parent),view=el('span',{className:'mini'},card);
  galaxyDisc(view);const i=Math.max(0,PLANETS.findIndex(p=>catTotals(attempts,p[0]).n));planetNode(PLANETS[i],i,view,attempts);el('strong',{textContent:'GALAKSIJA ZNANJA'},card);el('span',{textContent:`Istraženo planeta: ${explored(attempts)} / ${PLANETS.length}`},card);
}
function openGalaxy(attempts){
  const opener=document.activeElement,layer=el('div',{className:'galaxy'},document.body);layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Galaksija znanja');
  document.documentElement.style.overflow='hidden';let back=null;
  const close=()=>{removeEventListener('keydown',keys);layer.remove();document.documentElement.style.overflow='';opener?.focus?.()};
  const keys=e=>{if(!layer.isConnected)return removeEventListener('keydown',keys);
    if(e.key==='Escape')back?back():close();
    if(e.key==='Tab'){const all=[...layer.querySelectorAll('button')].filter(b=>b.offsetParent),end=e.shiftKey?0:all.length-1;if(all.length&&(document.activeElement===all[end]||!layer.contains(document.activeElement))){e.preventDefault();all[e.shiftKey?all.length-1:0].focus()}}};
  addEventListener('keydown',keys);
  warp(layer,()=>{
    layer.replaceChildren();const map=el('div',{className:'universe'},layer),detail=el('div',{className:'planet-view'},layer);detail.hidden=true;
    const exit=el('button',{type:'button',className:'secondary',textContent:'◀ POVRATAK NA PROFIL',onclick:close},map);el('h2',{textContent:'GALAKSIJA ZNANJA'},map);
    const list=PLANETS.map(p=>[p,catTotals(attempts,p[0])]),all=list.reduce((s,[,t])=>({n:s.n+t.n,ok:s.ok+t.ok}),{n:0,ok:0}),top=bestPlanet(attempts);
    el('p',{className:'question-note',textContent:all.n?'Svaki planet je jedna kategorija. Prsten pokazuje tvoju točnost; dodirni planet za detalje.':'Planeti se pale kad odgovoriš na prvo pitanje iz njihove kategorije.'},map);
    facts(map,[['Istraženi planeti',`${explored(attempts)} / ${PLANETS.length}`],['Odgovorena pitanja',all.n],['Točni odgovori',all.ok],['Najjači planet',top?.[0][0]]]);
    const sky=el('div',{className:'sky'},map);galaxyDisc(sky);['orbit in','orbit'].forEach(className=>el('i',{className},sky));
    const sun=el('div',{className:'sun'},sky);el('strong',{textContent:all.n?`${percent(all)} %`:'—'},sun);el('small',{textContent:'ukupna točnost'},sun);
    const worlds=PLANETS.map((p,i)=>{const t=list[i][1],inner=i<4,a=(inner?45+i*90:-90+(i-4)*40)*Math.PI/180;
      const b=el('button',{type:'button',className:`world${t.n?'':' new'}`,onclick:()=>{const at=layer.scrollTop;map.hidden=true;detail.hidden=false;
        back=()=>{back=null;detail.hidden=true;map.hidden=false;layer.scrollTop=at;worlds[Number(detail.dataset.at)].focus({preventScroll:true})};planetDetail(detail,p,i,attempts,()=>back());layer.scrollTop=0}},sky);
      b.style.cssText=`--x:${(50+Math.cos(a)*(inner?21:42)).toFixed(1)}%;--y:${(50+Math.sin(a)*(inner?19:41)).toFixed(1)}%;--k:${(.82+Math.sin(a)*(inner?.06:.14)).toFixed(2)}`;
      planetNode(p,i,b,attempts);el('strong',{textContent:p[0]},b);el('small',{textContent:t.n?`${percent(t)} % · ${t.ok}/${t.n}`:'NEISTRAŽENO'},b);return b});
    exit.focus({preventScroll:true});
  });
}
// Kratki let kroz zvijezde (3,5 s), s preskakanjem.
function warp(layer,done){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
  const canvas=el('canvas',{width:innerWidth,height:innerHeight},layer),g=canvas.getContext('2d'),stars=Array.from({length:innerWidth<700?110:220},()=>[Math.random()*2-1,Math.random()*2-1,Math.random()]);
  let finished=false,start=performance.now(),last=start;
  const finish=()=>{if(finished)return;finished=true;if(layer.isConnected)done()};
  el('button',{type:'button',className:'secondary skip',textContent:'PRESKOČI',onclick:finish},layer);
  const frame=now=>{if(finished||!layer.isConnected)return;const t=(now-start)/3500,dt=Math.min(50,now-last)/1000;last=now;const w=canvas.width,h=canvas.height,speed=.1+t*t*1.3;
    g.fillStyle=`rgba(5,6,22,${t<.2?.2:.45})`;g.fillRect(0,0,w,h);
    stars.forEach(s=>{const before=s[2];s[2]-=speed*dt;if(s[2]<=.03){s[2]=1;return}const at=z=>[w/2+s[0]*w*.3/z,h/2+s[1]*h*.3/z];const [x1,y1]=at(before),[x2,y2]=at(s[2]);g.strokeStyle=s[0]>0?'#b9a7ff':'#7fe9ff';g.lineWidth=(1-s[2])*3;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()});
    if(t>.65){const r=(t-.65)*Math.max(w,h),glow=g.createRadialGradient(w/2,h/2,0,w/2,h/2,r);glow.addColorStop(0,'#8d5affaa');glow.addColorStop(1,'#8d5aff00');g.fillStyle=glow;g.fillRect(0,0,w,h)}
    if(t<1)requestAnimationFrame(frame);else finish()};
  requestAnimationFrame(frame);setTimeout(finish,4200);
}
function planetDetail(box,p,i,attempts,back){
  box.replaceChildren();box.dataset.at=i;const bar=el('div',{className:'planet-nav'},box);el('button',{type:'button',className:'secondary',textContent:'◀ POVRATAK U GALAKSIJU',onclick:back},bar).focus({preventScroll:true});
  [[-1,'◀','Prethodni planet'],[1,'▶','Sljedeći planet']].forEach(([k,textContent,name])=>{const b=el('button',{type:'button',className:'secondary',textContent,onclick:()=>{const j=(i+k+PLANETS.length)%PLANETS.length;planetDetail(box,PLANETS[j],j,attempts,back);box.querySelector(`[aria-label="${name}"]`).focus({preventScroll:true})}},bar);b.setAttribute('aria-label',name)});
  const rows=categoryRows(attempts,p[0]),t=totals(rows),side=el('div',{className:'planet-side'},box);planetNode(p,i,side,attempts);el('h2',{textContent:p[0]},side);el('p',{textContent:`Planet ${p[1]}`},side);
  const main=el('div',{className:'planet-main'},box);
  if(!t.n){el('p',{className:'question-note',textContent:'Ovaj planet još čeka tvoje prve odgovore. Upalit će se kad se kategorija pojavi u dnevnom izazovu i odgovoriš na pitanje.'},main);return}
  el('strong',{className:'planet-pct',textContent:`${percent(t)} %`},side);el('small',{textContent:'točnost'},side);
  const day=ms=>new Date(Date.now()-ms*864e5).toISOString().slice(0,10),a=percent(totals(rows.filter(d=>d.date>day(30)))),b=percent(totals(rows.filter(d=>d.date<=day(30)&&d.date>day(60))));
  facts(main,[['Odgovorenih',t.n],['Točnih',t.ok],['Netočnih i djelomičnih',t.n-t.ok],['Dnevnih izazova',rows.length],['Najbolji dan (prosjek bodova)',bod(Math.max(...rows.map(d=>d.points/d.n)))],['Posljednja aktivnost',rows.at(-1).date.split('-').reverse().join('.')+'.'],['Zadnjih 30 dana prema prethodnih 30',a===null||b===null?null:`${a>=b?'+':''}${a-b} postotnih bodova`]]);
  const tabs=el('div',{className:'tabs'},main),chart=el('div',{className:'grp-chart'},main),out=el('p',{className:'question-note'},main);
  const monday=d=>{const x=new Date(`${d}T12:00:00Z`);x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);return x.toISOString().slice(0,10)};
  [['DNEVNO',d=>d],['TJEDNO',monday],['MJESEČNO',d=>d.slice(0,7)]].forEach(([label,key],k)=>{const button=el('button',{type:'button',textContent:label},tabs);button.onclick=()=>{
    tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===button));chart.replaceChildren();out.textContent='Točnost kroz vrijeme. Dodirni stupac za vrijednost.';
    const groups=new Map();rows.forEach(d=>groups.set(key(d.date),[...(groups.get(key(d.date))||[]),d]));
    [...groups].slice(-30).forEach(([name,list])=>{const s=totals(list),text=`${name.split('-').reverse().join('.')}.: ${percent(s)} % (${s.ok}/${s.n})`,bar=el('button',{type:'button',title:text,onclick:()=>out.textContent=text},chart);bar.setAttribute('aria-label',text);bar.style.height=`${Math.max(3,percent(s))}%`})};if(!k)button.click()});
}
