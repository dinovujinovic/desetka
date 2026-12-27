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
function planetNode(p,i,parent,attempts){
  const planet=el('span',{className:`planet${p[5]?' ringed':''}`},parent),t=totals(categoryRows(attempts,p[0]));
  planet.style.cssText=`--a:${p[2]};--b:${p[3]};--s:${p[4]}px;--d:${-i*.7}s;--glow:${8+(percent(t)||0)/5}px`;
  planet.innerHTML=`<svg viewBox="-3 -3 14 14" aria-hidden="true"><path d="${EMBLEM[i]}" fill="none" stroke="#fff" stroke-width=".7" opacity=".75"/></svg>`;
}
function galaxyCard(parent,attempts){
  const card=el('button',{type:'button',className:'galaxy-card',onclick:()=>openGalaxy(attempts)},parent);
  planetNode(PLANETS[5],5,card,attempts);el('strong',{textContent:'GALAKSIJA ZNANJA'},card);el('span',{textContent:'Istraži svoje znanje kroz galaksiju kategorija'},card);
}
function openGalaxy(attempts){
  const layer=el('div',{className:'galaxy'},document.body);layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Galaksija znanja');
  document.documentElement.style.overflow='hidden';
  const close=()=>{layer.remove();document.documentElement.style.overflow=''};
  warp(layer,()=>{
    layer.replaceChildren();const map=el('div',{className:'universe'},layer),detail=el('div',{className:'planet-view'},layer);detail.hidden=true;
    el('button',{type:'button',className:'secondary',textContent:'◀ POVRATAK U STATISTIČKI CENTAR',onclick:close},map);el('h2',{textContent:'GALAKSIJA ZNANJA'},map);
    const sky=el('div',{className:'sky'},map);
    PLANETS.forEach((p,i)=>{const b=el('button',{type:'button',className:'world',onclick:()=>{const at=layer.scrollTop;map.hidden=true;detail.hidden=false;planetDetail(detail,p,i,attempts,()=>{detail.hidden=true;map.hidden=false;layer.scrollTop=at;b.focus()});layer.scrollTop=0}},sky);
      planetNode(p,i,b,attempts);el('strong',{textContent:p[0]},b);el('small',{textContent:p[1]},b)});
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
  box.replaceChildren();el('button',{type:'button',className:'secondary',textContent:'◀ POVRATAK U GALAKSIJU',onclick:back},box);
  planetNode(p,i,box,attempts);el('h2',{textContent:p[0]},box);el('p',{textContent:`Planet ${p[1]}`},box);
  const rows=categoryRows(attempts,p[0]),t=totals(rows);
  if(!t.n){el('p',{className:'question-note',textContent:'Ovaj planet još čeka tvoje prve odgovore. Postotak: nema dovoljno podataka.'},box);return}
  const ring=el('div',{className:'ring',textContent:`${percent(t)} %`},box);ring.style.setProperty('--p',percent(t));ring.setAttribute('aria-label',`Točnih ${t.ok}, netočnih ili djelomičnih ${t.n-t.ok}`);
  const day=ms=>new Date(Date.now()-ms*864e5).toISOString().slice(0,10),a=percent(totals(rows.filter(d=>d.date>day(30)))),b=percent(totals(rows.filter(d=>d.date<=day(30)&&d.date>day(60))));
  facts(box,[['Odgovorenih',t.n],['Točnih',t.ok],['Netočnih i djelomičnih',t.n-t.ok],['Dnevnih izazova',rows.length],['Najbolji dan (prosjek bodova)',Math.max(...rows.map(d=>Math.round(d.points/d.n)))],['Posljednja aktivnost',rows.at(-1).date.split('-').reverse().join('.')+'.'],['Zadnjih 30 dana prema prethodnih 30',a===null||b===null?null:`${a>=b?'+':''}${a-b} postotnih bodova`]]);
  const tabs=el('div',{className:'tabs'},box),chart=el('div',{className:'grp-chart'},box),out=el('p',{className:'question-note'},box);
  const monday=d=>{const x=new Date(`${d}T12:00:00Z`);x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);return x.toISOString().slice(0,10)};
  [['DNEVNO',d=>d],['TJEDNO',monday],['MJESEČNO',d=>d.slice(0,7)]].forEach(([label,key],k)=>{const button=el('button',{type:'button',textContent:label},tabs);button.onclick=()=>{
    tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===button));chart.replaceChildren();out.textContent='Točnost kroz vrijeme. Dodirni stupac za vrijednost.';
    const groups=new Map();rows.forEach(d=>groups.set(key(d.date),[...(groups.get(key(d.date))||[]),d]));
    [...groups].slice(-30).forEach(([name,list])=>{const s=totals(list),text=`${name.split('-').reverse().join('.')}.: ${percent(s)} % (${s.ok}/${s.n})`,bar=el('button',{type:'button',title:text,onclick:()=>out.textContent=text},chart);bar.setAttribute('aria-label',text);bar.style.height=`${Math.max(3,percent(s))}%`})};if(!k)button.click()});
}
