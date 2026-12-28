// DESETKA: Hangar – servisni centar u kojem se letjelica pregledava, okreće i oprema. Model je u ship3d.js.
const COLORS=[['Zelena','#22c55e'],['Crna','#111318'],['Bijela','#f4f6fb'],['Ljubičasta','#8d5aff'],['Plava','#2563eb'],['Crvena','#ef4444'],['Žuta','#facc15'],['Narančasta','#f97316'],['Tirkizna','#14b8a6'],['Ružičasta','#ec4899'],['Siva','#8b93a7']];
const SLOTS={engine:'Motori',wings:'Krila',extra:'Oprema',decor:'Ukrasi',hull:'Trup',paint:'Boja letjelice',special:'Posebne boje'};
const BASIC={hull:['Početni trup','Uravnotežen trup s kojim svaka letjelica kreće.'],wings:['Klasična retro krila','Kratka krila sa svijetlim vrhovima i repnom perajom.'],engine:['Standardni motor','Ravan plavi energetski trag.'],extra:['Bez opreme','Čista leđa letjelice.'],decor:['Bez ukrasa','Letjelica bez amblema.']};
// Što se na letjelici vidi. Naziv, uvjeti i napredak dolaze iz baze.
const EFFECT={'hull:1':'Dug i uzak trup s bočnim stabilizatorima na nosu.','hull:2':'Širok trup s bočnim modulima i osvijetljenim prozorima.',
'wings:1':'Kompaktna krila s prugama i uspravnim vrhovima.','wings:2':'Duga, oštro zakošena krila i dvije repne peraje.','wings:3':'Dvokrilac: gornje i donje krilo spojeno nosačima.','wings:4':'Krila okrenuta prema naprijed, s plavim svjetlosnim rubovima.','wings:5':'Tri zlatna pera po strani s holografskim poljem između njih.',
'engine:1':'Dvije mlaznice s vatrenim mlazom i iskrama.','engine:2':'Valoviti ljubičasto-plavi trag s česticama plazme.','engine:3':'Tanka zraka koja prolazi kroz zelene prstenove.','engine:4':'Tri isprekidana traga koja preskaču kroz prostor.','engine:5':'Široka zlatna lepeza sa zvjezdanom prašinom i maglicom.',
'extra:1':'Visoka antena sa signalnim svjetlom na leđima.','extra:2':'Šesterokutno energetsko polje oko prednjeg dijela.','extra:3':'Radarski tanjur koji se okreće na leđima.','extra:4':'Svjetleća kupola s holografskim prstenovima.','extra:5':'Modul ispod trupa koji snopom pretražuje prostor.',
'decor:core':'Znanstveni amblem u zelenom prstenu koji pulsira.','decor:cosmic':'Globus u plavom prstenu koji pulsira.','decor:digital':'Čip u tirkiznom prstenu koji pulsira.','decor:legend':'Amblem u zlatnom prstenu koji pulsira.',
'addon:3':'Dvije tanke svjetlosne niti s vrhova krila.','addon:5':'Kosa antena s narančastim svjetlom na repu.','addon:10':'Oklopne ploče i svjetlosni prsten oko nosa.','addon:15':'Dva mala motora s vlastitim plamenom ispod krila.','addon:20':'Zelene ćelije koje pulsiraju na bokovima trupa.','addon:25':'Raznobojne zvjezdice koje ostaju iza letjelice.','addon:30':'Zlatna zvijezda na nosu.','addon:40':'Dodatna energetska krilca uz nos.','addon:50':'Četiri svjetleća stabilizatora oko motora.','addon:60':'Satelit koji kruži i povezan je s letjelicom.','addon:70':'Zlatna kruna koja lebdi iznad kabine.'};
const SPOTS=[['','LEĐA'],['wings','KRILA'],['side','BOKOVI']];
const UNIT={days:'aktivnih dana',total:'točnih odgovora',mystery:'riješenih misterija',legend:'kategorije s 50+ odgovora i 80 %+'};
async function hangarData(){const {data,error}=await authClient.rpc('my_hangar');if(error)throw error;
  return data}
async function equip(config){const {error}=await authClient.rpc('save_ship',{p_config:config});if(error)throw error;if(typeof raceRefresh==='function')raceRefresh()}
const partOf=part=>{const [kind,value]=part.key.split(':');return{kind,value,addon:kind==='addon'}};
const look=(part,config)=>{const {kind,value,addon}=partOf(part);return addon?{...config,addons:[Number(value)]}:{...config,[kind]:value,addons:[]}};
const slotView=slot=>({engine:'engine',wings:'wings',extra:'extra',decor:'decor'}[slot]||'ship');
const partPicture=(part,config)=>SHIP3D.picture(look(part,config),part.key==='addon:25'?{view:'engine',power:.7}:part.key==='addon:30'||part.key==='addon:70'?{view:'ship',zoom:1.2}:{view:slotView(part.slot),zoom:part.slot==='decor'?1.35:part.slot==='wings'?1.05:1.2,power:.45,dx:part.slot==='engine'?12:6});

// Pozadina servisnog prostora (320 x 200): vrata prema svemiru, nosači, konzole i pista.
const BAY=(()=>{const r=(x,y,w,h,f,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${a}/>`,row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  return `<svg class="bay-room" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">
  ${r(0,0,320,200,'#0b1030')}${r(58,18,204,112,'#04061a')}${row(46,i=>r(60+i*47%200,20+i*29%106,i%7?1:2,i%7?1:2,i%3?'#5a68a8':'#cfe0ff'))}
  <circle cx="226" cy="52" r="17" fill="#33307a"/><path d="M213 45h22M210 53h30M214 61h20" stroke="#4d48a8" stroke-width="3"/><path d="M203 60l46-15" stroke="#8d86e6" stroke-width="2"/>
  ${row(7,i=>r(0,18+i*18,58,16,i%2?'#121a44':'#101739')+r(262,18+i*18,58,16,i%2?'#121a44':'#101739'))}${r(0,0,320,14,'#161f50')}${r(0,14,320,2,'#2d3a80')}
  ${[50,262].map(x=>r(x,14,8,118,'#26327a')+r(x+3,14,2,118,'#3a4aa6')+row(9,i=>r(x+1,20+i*13,6,3,i%2?'#151c48':'#e0a93a'))).join('')}
  ${row(4,i=>r(74+i*50,3,24,4,'#c8f6ff',`class="lamp-tube" style="animation-delay:${-i*1.3}s"`))}
  ${[[8,44],[276,44]].map(([x,y],k)=>r(x,y,36,28,'#070b22')+r(x,y,36,1,'#3a4aa6')+row(5,i=>r(x+4,y+5+i*4,8+(i*11+k*7)%20,2,i%2?'#32e6dc':'#3b82f6',`class="bay-data" style="animation-delay:${-i*.7-k}s"`))).join('')}
  ${[[10,84],[278,84]].map(([x,y],k)=>row(6,i=>r(x+i%3*11,y+(i/3|0)*9,7,5,['#ff5470','#ffd166','#6ee7a0'][(i+k)%3],`class="bay-led" style="animation-delay:${-i*.55-k}s"`))).join('')}
  ${r(0,130,320,70,'#0e1438')}${r(0,130,320,2,'#3a4aa6')}${row(17,i=>`<path d="M${160+(i-8)*16} 132L${160+(i-8)*46} 200" stroke="#1f2a66"/>`)}${[137,145,156,171,190].map(y=>r(0,y,320,1,'#1f2a66')).join('')}
  ${row(8,i=>r(i*42-6,194,22,6,'#e0a93a'))}</svg>`})();

// Interaktivni prikaz: povlačenje okreće, dodir dijela otvara njegovu kategoriju.
function shipStage(box,onPart){
  const canvas=el('canvas',{className:'bay-ship',tabIndex:0},box),ctx=canvas.getContext('2d'),tip=el('span',{className:'bay-tip',hidden:true},box);
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Tvoja letjelica. Strelicama je okreni, tipkama plus i minus približi ili udalji.');
  let config={},next=null,swap=null,buf=null,view={...SHIP3D.VIEW.ship,zoom:1},goal={...view},power=.45,boost=0,flying=0,fly=false,hot='',dirty=true,last=0,cost=0,pixel=2,seen=true;
  const slots={engine:{o:[-30,0,0]},wings:{o:[0,0,0],side:24},extra:{o:[0,26,0]},decor:{o:[0,14,0]},hull:{o:[0,0,0]}},anchor={engine:[-33,0,0],wings:[-12,2,14],extra:[-20,9,0],decor:[-6,10,0],hull:[4,4,0]};
  const size=()=>{const w=Math.max(120,Math.round(box.clientWidth/pixel)),h=Math.max(90,Math.round(box.clientHeight/pixel));if(buf?.W===w&&buf.H===h)return;canvas.width=w;canvas.height=h;buf=SHIP3D.buffer(w,h);dirty=true};
  const start=()=>{pixel=box.clientWidth<520?1.5:2;size()};start();
  const names=c=>{const m=new Map(['hull','wings','engine','extra','decor'].map(k=>[k,k==='decor'?(c.decor?c.decor+'|'+(c.spot||''):''):String(c[k]||'')]));(c.addons||[]).forEach(a=>m.set('addon:'+a,'1'));return m};
  function show(c,install){
    if(next){config=next;next=null}
    const a=names(config),b=names(c),changed=[...new Set([...a.keys(),...b.keys()])].filter(k=>(a.get(k)||'')!==(b.get(k)||''));
    if(changed.some(k=>SHIP3D.slotOf(k)==='engine'))boost=install?1.5:1;
    if(!changed.length||!SHIP3D.motion()){config=c;swap=null;dirty=true;return}
    next=c;swap={t:performance.now(),out:changed.filter(k=>a.get(k)||(k==='wings'||k==='engine'||k==='hull')),in:changed.filter(k=>b.get(k)||(k==='wings'||k==='engine'||k==='hull')),install};
  }
  const move=(tag,k)=>{const s=slots[SHIP3D.slotOf(tag)],down=tag==='extra'&&(next||config).extra==='5';return{p:Math.min(1,k*1.25),o:s.o.map((v,i)=>v*(1-k)*(down&&i===1?-1:1)),side:(s.side||0)*(1-k)}};
  function sparks(b,t,k,tags){[...new Set(tags.map(SHIP3D.slotOf))].forEach(slot=>{const [x,y,z]=anchor[slot];for(const s of slot==='wings'?[1,-1]:[1])for(let i=0;i<14;i++){const q=SHIP3D.rnd(i+slot.length),a=i*2.4,r=(3+q*13)*k;b.dot(x+Math.cos(a)*r,y+Math.sin(a)*r*.8-k*k*5,z*s+Math.sin(a*1.7)*r,.5,i%3?'#ffe9a3':'#ffffff',1-k)}})}
  function paint(now){
    const t=SHIP3D.motion()?now/1000:1.3,{W,H}=buf,opt={hot,moves:{}};let shown=config,k=1,phase='';
    if(swap){const e=now-swap.t,out=swap.out.length?200:0,length=swap.install?520:300;
      if(e<out){phase='out';swap.out.forEach(x=>opt.moves[x]=move(x,1-e/out))}
      else if(e<out+length+260){phase='in';shown=next;k=Math.min(1,(e-out)/length);const eased=1-Math.pow(1-k,3);if(k<1)swap.in.forEach(x=>opt.moves[x]=move(x,eased));k=(e-out)/(length+260)}
      else{config=shown=next;next=null;swap=null}}
    const S=Math.min(W/128,H/76)*view.zoom,bob=SHIP3D.motion()&&!drag?Math.round(Math.sin(t*1.6)*S*1.3):0,v={yaw:view.yaw,pitch:view.pitch,scale:S,dx:W*.035*Math.cos(view.yaw),dy:bob-H*.02};
    ctx.clearRect(0,0,W,H);const b=SHIP3D.brush(ctx,v,W,H);
    if(flying>.02){for(let i=0;i<46;i++){const p=SHIP3D.frac(SHIP3D.rnd(i)+t*(.35+SHIP3D.rnd(i+99)*.9)),x=130-p*260,y=(SHIP3D.rnd(i+200)-.5)*150,z=(SHIP3D.rnd(i+300)-.5)*190,c=['#ffffff','#8fd8ff','#b79bff'][i%3];b.line([[x,y,z],[x+3+flying*14,y,z]],c,.75*flying)}}
    if(flying<.98){const y=-24-bob/S;ctx.globalAlpha=1;for(const [R,n,d] of [[44,24,.12],[37,8,-.2]])for(let i=0;i<n;i++){const a=i*2*Math.PI/n+t*d,w=Math.PI/n;b.line([a,a+w].map(q=>[Math.cos(q)*R,y,Math.sin(q)*R]),R>40?'#32e6dc':'#8d5aff',.55*(1-flying))}
      for(let i=0;i<10;i++){const a=i*.63+t*.3,p=SHIP3D.frac(SHIP3D.rnd(i)+t*.22);b.dot(Math.cos(a)*40,y+p*18,Math.sin(a)*40,.4,'#32e6dc',(1-p)*.6*(1-flying))}}
    opt.power=power;SHIP3D.draw(ctx,buf,shown,v,t,opt);
    if(phase==='in'&&swap.install){const p=Math.min(1,k*1.15),x=-40+p*84;ctx.globalCompositeOperation='lighter';b.line(Array.from({length:17},(_,i)=>{const a=i*Math.PI/8;return[x,Math.cos(a)*20,Math.sin(a)*26]}),'#8ffcf5',.9*(1-p),1);if(k>.35)sparks(b,t,(k-.35)/.65,swap.in);ctx.globalCompositeOperation='source-over'}
    ctx.globalAlpha=1;
  }
  let drag=null;const touches=new Map();
  function frame(now){
    if(!canvas.isConnected){watch.disconnect();resize.disconnect();return}
    requestAnimationFrame(frame);
    const calm=!SHIP3D.motion();if(!seen||document.hidden||(calm&&!dirty)||now-last<30)return;
    const dt=Math.min(.1,(now-last)/1000);last=now;dirty=false;
    const ease=calm?1:1-Math.exp(-dt*9);for(const key of ['yaw','pitch','zoom'])view[key]+=(goal[key]-view[key])*ease;
    boost=Math.max(0,boost-dt);flying+=((fly?1:0)-flying)*(calm?1:1-Math.exp(-dt*4));power+=((fly?1.15:boost>.15?1.1:.45)-power)*(calm?1:1-Math.exp(-dt*7));
    const began=performance.now();paint(now);cost=cost*.9+(performance.now()-began)*.1;
    // Slabiji uređaj: grublji pikseli umjesto trzanja.
    if(cost>16&&pixel<3){pixel+=.5;cost=0;size()}
  }
  const hit=e=>{const r=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*buf.W),y=Math.floor((e.clientY-r.top)/r.height*buf.H);
    for(let d=0;d<5;d++)for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){if(Math.max(Math.abs(i),Math.abs(j))!==d)continue;const X=x+i,Y=y+j,tag=X>=0&&Y>=0&&X<buf.W&&Y<buf.H?SHIP3D.tags[buf.id[Y*buf.W+X]]:'';if(tag)return SHIP3D.slotOf(tag)}return''};
  const hover=(slot,e)=>{if(slot!==hot){hot=slot;dirty=true}tip.hidden=!slot;canvas.style.cursor=slot?'pointer':'grab';if(slot){const r=box.getBoundingClientRect();tip.textContent=SLOTS[slot];tip.style.left=`${Math.min(r.width-120,Math.max(4,e.clientX-r.left+12))}px`;tip.style.top=`${Math.max(4,e.clientY-r.top-30)}px`}};
  const turn=(yaw,pitch)=>{goal.yaw+=yaw;goal.pitch=Math.max(-.6,Math.min(1.5,goal.pitch+pitch));dirty=true},zoom=k=>{goal.zoom=Math.max(.7,Math.min(2.6,goal.zoom*k));dirty=true};
  const gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,moved:touches.size>1?99:0,gap:touches.size>1?gap():0}};
  canvas.onpointermove=e=>{if(!drag){if(e.pointerType==='mouse')hover(hit(e),e);return}
    touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size>1){const g=gap();if(drag.gap)zoom(g/drag.gap);drag.gap=g;return}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;if(drag.moved>6){hover('');turn(-dx*.011,dy*.009)}};
  canvas.onpointerup=e=>{touches.delete(e.pointerId);if(drag&&drag.moved<=6){const slot=hit(e);if(slot)onPart(slot)}if(!touches.size)drag=null};
  canvas.onpointercancel=e=>{touches.delete(e.pointerId);if(!touches.size)drag=null};canvas.onpointerleave=()=>{if(!drag)hover('')};
  canvas.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.004))},{passive:false});
  canvas.onkeydown=e=>{const go={ArrowLeft:()=>turn(.25,0),ArrowRight:()=>turn(-.25,0),ArrowUp:()=>turn(0,-.18),ArrowDown:()=>turn(0,.18),'+':()=>zoom(1.2),'-':()=>zoom(1/1.2)}[e.key];if(go){e.preventDefault();go()}};
  const watch=new IntersectionObserver(([x])=>{seen=x.isIntersecting;dirty=true}),resize=new ResizeObserver(size);watch.observe(canvas);resize.observe(box);
  SHIP3D.ready.then(()=>{dirty=true});requestAnimationFrame(frame);
  return{show,zoom,set:c=>{config=c;next=swap=null;dirty=true},look:name=>{const v=SHIP3D.VIEW[name],turns=Math.round((goal.yaw-v.yaw)/(2*Math.PI));goal={...v,yaw:v.yaw+turns*2*Math.PI,zoom:1};dirty=true},fly:on=>{fly=on;dirty=true;box.classList.toggle('flight',on)}};
}

FILL.hangar=async box=>{
  const data=await hangarData();if(!box.isConnected)return;
  let config={...data.config,addons:(data.config.addons||[]).map(Number)},saved=config,slot='engine',preview=null,queue=Promise.resolve();
  const root=el('div',{className:'hangar'},box),bay=el('div',{className:'bay'},root),scene=el('div',{className:'bay-view'},bay);scene.innerHTML=BAY;
  const stage=shipStage(scene,key=>{open(key);tabs.querySelector('.active')?.scrollIntoView({block:'nearest',behavior:SHIP3D.motion()?'smooth':'auto'})}),bar=el('div',{className:'bay-preview',hidden:true},scene);
  const tools=el('div',{className:'bay-tools'},bay),status=el('p',{className:'question-note',role:'status'},bay),fitted=el('div',{className:'fitted'},bay),shop=el('div',{className:'shop'},root),tabs=el('div',{className:'tabs'},shop),spots=el('div',{className:'spots'},shop),list=el('div',{className:'gear'},shop);
  const button=(parent,textContent,onclick,label)=>{const b=el('button',{type:'button',textContent,onclick},parent);if(label)b.setAttribute('aria-label',label);return b};
  [['3/4','ship','Kosi pogled'],['BOK','side','Pogled s boka'],['SPRIJEDA','front','Pogled sprijeda'],['STRAGA','back','Pogled straga'],['ODOZGO','top','Pogled odozgo']].forEach(([text,view,label])=>button(tools,text,()=>stage.look(view),label));
  button(tools,'−',()=>stage.zoom(1/1.25),'Udalji');button(tools,'+',()=>stage.zoom(1.25),'Približi');
  const test=button(tools,'PROBNI LET',()=>{const on=test.getAttribute('aria-pressed')!=='true';test.setAttribute('aria-pressed',String(on));stage.fly(on)});test.className='test-flight';test.setAttribute('aria-pressed','false');
  const isOn=part=>{const {kind,value,addon}=partOf(part);return addon?config.addons.includes(Number(value)):String(config[kind]||'')===value};
  const withPart=(part,c=config)=>{const {kind,value,addon}=partOf(part);return addon?{...c,addons:c.addons.includes(Number(value))?c.addons:[...c.addons,Number(value)]}:{...c,[kind]:value}};
  const without=part=>{const {kind,value,addon}=partOf(part);return addon?{...config,addons:config.addons.filter(x=>x!==Number(value))}:{...config,[kind]:''}};
  // U bazu ide samo ono što je otključano; to provjerava i sama baza.
  const clean=c=>Object.fromEntries(Object.entries(c).filter(([k,v])=>k!=='addons'&&(!v||k==='spot'||(k==='paint'&&v[0]==='#')||data.parts.some(p=>p.open&&p.key===`${k}:${v}`))));
  const usable=c=>c.addons.filter(x=>data.parts.some(p=>p.open&&p.key===`addon:${x}`)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function commit(next,text){
    config=next;preview=null;stage.show(config,true);status.textContent=`${text} Spremam…`;sync();
    queue=queue.then(async()=>{if(next!==config)return; // stigla je novija promjena, ona sprema sve
      try{
        if(!same(clean(next),clean(saved)))await equip(clean(next));
        if(!same(usable(next),usable(saved))){const {error}=await authClient.rpc('save_addons',{p_list:usable(next)});if(error)throw error;if(typeof raceRefresh==='function')raceRefresh()}
        saved=next;if(next===config)status.textContent=`${text} Spremljeno, ista letjelica leti u utrci.`;
      }catch(error){console.warn(error);if(next!==config)return;
        // dio je mogao biti spremljen prije greške, pa se prikazuje stvarno stanje iz baze
        try{const now=await hangarData();saved={...now.config,addons:(now.config.addons||[]).map(Number)}}catch{}
        if(next!==config)return;config=saved;stage.show(config);sync();status.textContent='Promjenu trenutačno nije moguće spremiti. Provjeri vezu i pokušaj ponovno.'}
    });
  }
  const shut=()=>{preview=null;stage.show(config);status.textContent='';sync()};
  function peek(part){preview=part;stage.show(withPart(part));if(part.slot!==slot||part.key==='addon:25')stage.look('engine');status.textContent=part.open?'':`${part.name} je zaključan. Ovo je samo pregled.`;sync()}
  const fit=part=>commit(withPart(part),`${part.name}: opremljeno.`),drop=part=>commit(without(part),`${part.name}: uklonjeno.`);
  let cards=[];
  function sync(){
    bar.hidden=!preview;bar.replaceChildren();scene.classList.toggle('previewing',!!preview);
    if(preview){const part=preview;el('span',{textContent:`PREGLED: ${part.name}${part.open?"":" (zaključano)"}`},bar);if(part.open)button(bar,'OPREMI',()=>fit(part));button(bar,'ZATVORI',shut)}
    cards.forEach(c=>c());spots.hidden=slot!=='decor'||!config.decor;[...spots.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',String((config.spot||'')===b.value)));
    fitted.replaceChildren();el('strong',{textContent:'OPREMLJENO'},fitted);
    ['engine','wings','extra','decor','hull'].forEach(k=>{const own=data.parts.filter(p=>p.slot===k&&isOn(p)).map(p=>p.name);if(!config[k]&&['engine','wings','hull'].includes(k))own.unshift(BASIC[k][0]);
      const b=button(fitted,'',()=>open(k));el('small',{textContent:SLOTS[k]},b);el('span',{textContent:own.join(', ')||'ništa'},b)});
  }
  function card(name,text,art,{on,open=true,reqs=[],peek:see,fit:put,drop:off}){
    const box=el('article',{className:'part'},list),view=el('button',{type:'button',className:'part-art',onclick:see},box);view.setAttribute('aria-label',`Pregledaj: ${name}`);
    const state=el('em',{},box);el('h3',{textContent:name},box);el('p',{textContent:text},box);
    reqs.filter(r=>r.metric!=='old').forEach(r=>{const have=Math.min(r.have,r.need);el('small',{textContent:`${UNIT[r.metric]?'':r.metric+': '}${have} / ${r.need} ${UNIT[r.metric]||'odgovora'}${r.minpct?`, točnost ${r.pct} % / ${r.minpct} %`:''}`},box);if(!open){const bar=el('progress',{max:r.need,value:have},box);bar.setAttribute('aria-label','Napredak prema otključavanju')}});
    const row=el('div',{className:'part-actions'},box),look=button(row,'PREGLED',see,`Pregledaj: ${name}`),act=open?button(row,'',()=>on()?off():put()):null;let drawn='';
    cards.push(()=>{const active=on(),key=JSON.stringify(config);if(key!==drawn){drawn=key;view.replaceChildren(art())}
      box.className=`part${active?' active':''}${open?'':' locked'}${preview&&preview.name===name?' peeking':''}`;state.textContent=active?'OPREMLJENO':open?'OTKLJUČANO':'ZAKLJUČANO';look.hidden=active;
      if(act){act.textContent=active?'UKLONI':'OPREMI';act.hidden=active&&!off;act.className=active?'':'fit';act.setAttribute('aria-label',`${active?'Ukloni':'Opremi'}: ${name}`)}});
  }
  function open(key){
    slot=key;const had=preview;preview=null;if(had)stage.show(config);status.textContent='';stage.look(slotView(slot));cards=[];list.replaceChildren();
    [...tabs.children].forEach(b=>{b.classList.toggle('active',b.value===slot);b.setAttribute('aria-pressed',String(b.value===slot))});
    list.className=`gear${slot==='paint'?' swatches':''}`;
    if(slot==='paint')COLORS.forEach(([name,hex])=>{const b=button(list,name,()=>commit({...config,paint:hex},`Boja: ${name}.`));const i=el('i',{},b);i.style.background=hex;cards.push(()=>{const on=(config.paint||'#8d5aff')===hex;b.className=on?'active':'';b.setAttribute('aria-pressed',String(on))})});
    else{
      if(BASIC[slot]){const [name,text]=BASIC[slot],basic={key:`${slot}:`,slot,name,open:true};card(name,text,()=>partPicture(basic,config),{on:()=>!config[slot],peek:()=>peek(basic),fit:()=>commit({...config,[slot]:''},`${name}.`)})}
      data.parts.filter(p=>slot==='special'?p.slot==='paint':p.slot===slot).forEach(p=>card(p.name,EFFECT[p.key]||(p.slot==='paint'?'Prijelaz triju boja preko cijele letjelice.':p.desc),()=>partPicture(p,config),{on:()=>isOn(p),open:p.open,reqs:p.reqs,peek:()=>peek(p),fit:()=>fit(p),drop:()=>drop(p)}));
    }
    sync();
  }
  Object.entries(SLOTS).forEach(([key,name])=>{button(tabs,name,()=>open(key)).value=key});
  el('span',{textContent:'Mjesto amblema:'},spots);SPOTS.forEach(([value,name])=>{button(spots,name,()=>{if((config.spot||'')!==value)commit({...config,spot:value},`Amblem: ${name.toLowerCase()}.`)}).value=value});
  stage.set(config);open('engine');stage.look('ship');status.textContent='Povuci letjelicu da je okreneš. Dodirni njezin dio za nadogradnje.';
  showParts(data);
};
function showParts(data){
  const fresh=data.parts.filter(p=>data.fresh.includes(p.key)).sort((a,b)=>(b.slot==='paint')-(a.slot==='paint'));if(!fresh.length)return;
  const back=el('div',{className:`unlock${fresh[0].slot==='paint'?' sparks':''}`},document.body),next=()=>{back.remove();const rest=data.fresh.filter(k=>k!==fresh[0].key);if(rest.length)showParts({...data,fresh:rest})},card=el('div',{role:'dialog'},back),part=fresh[0];card.setAttribute('aria-label','Novi dio broda');
  el('p',{textContent:part.slot==='paint'?`${part.name} OTKLJUČAN!`:'NOVI DIO OTKLJUČAN!'},card);el('div',{},card).append(SHIP3D.picture(look(part,data.config),{view:slotView(part.slot),W:176,H:112,moving:true}));el('strong',{textContent:part.name},card);
  if(fresh.length>1)el('p',{textContent:`i još ${fresh.length-1} u Hangaru`},card);
  const now=el('button',{type:'button',className:'go',textContent:'OPREMI ODMAH'},card);
  now.onclick=async()=>{try{const [kind,value]=part.key.split(':');if(kind==='addon'){const r=await authClient.rpc('save_addons',{p_list:[...(data.config.addons||[]),Number(value)]});if(r.error)throw r.error}else await equip({...data.config,[kind]:value});next();if(typeof baseRoom!=='undefined'&&baseRoom==='hangar')showLogin()}catch{now.textContent='NIJE SPREMLJENO, POKUŠAJ PONOVNO'}};
  el('button',{type:'button',className:'secondary',textContent:'KASNIJE',onclick:next},card);
}
