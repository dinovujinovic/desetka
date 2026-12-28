// DESETKA: profil kao svemirska baza. Koristi postojeće podatke i funkcije.
const ROOMS=[['hangar','Hangar'],['trophy','Arhiva titula'],['cabin','Uredi profil'],['comms','Grupe'],['nav','Navigacijski centar']];
let baseRoom=null,baseData=null;
const classicProfile=showLogin;
showLogin=function(){classicProfile();if(authUser)showBase()};

async function loadBase(){
  const [attempts,knowledge]=await Promise.all([fetchCloudAttempts(),authClient.rpc('my_knowledge')]);
  if(attempts.error)throw attempts.error;
  return {attempts:attempts.data,know:knowledge.data||null};
}
function showBase(){
  // postojeći profil ostaje netaknut i seli se u kabinu
  const classic=document.createElement('div');classic.append(...app.childNodes);
  const base=el('div',{className:'base'},app),head=el('p',{className:'base-head',textContent:'TVOJA SVEMIRSKA BAZA'},base);
  const deck=el('div',{className:'base-deck'},base),view=el('section',{className:'room-view'},base);view.hidden=true;
  const open=async id=>{
    baseRoom=id;
    deck.hidden=true;view.hidden=false;view.replaceChildren();if(base.getBoundingClientRect().top<0)base.scrollIntoView();
    el('button',{className:'secondary',textContent:'◀ NAZAD NA PROFIL',onclick:()=>{baseRoom=null;view.hidden=true;view.replaceChildren();deck.hidden=false;fillDeck()}},view);
    el('h2',{textContent:ROOMS.find(x=>x[0]===id)[1]},view);
    const box=el('div',{},view);
    if(id==='cabin'){box.append(classic);let set=classic.querySelector('.settings');if(!set){set=el('section',{});classic.querySelector('.profile-logout').before(set)}settingsPanel(set);return}
    box.textContent='Učitavanje…';
    try{const data=await baseData;if(!box.isConnected)return;box.textContent='';await FILL[id](box,data)}
    catch(error){console.warn(error);box.textContent='Podaci trenutačno nisu dostupni.'}
  };
  if(BAY3D.user!==authUser?.id){BAY3D.user=authUser?.id;BAY3D.orbit()} // planet prethodnog računa ne smije ostati vidljiv
  baseData=loadBase();
  // Naziv baze raste s postojećim titulama i odigranim izazovima.
  baseData.then(({attempts,know})=>{const t=know?.titles.filter(x=>x.unlocked).length||0,n=attempts.length;
    const tier=t>=7?3:t>=3||n>=30?2:t>=1||n>=7?1:0;head.textContent=`TVOJA SVEMIRSKA BAZA · ${['POČETNA','SREDNJA','NAPREDNA','ELITNA'][tier]}`}).catch(console.warn);
  // Paluba se puni kad se prvi put pokaže; kasnije se samo osvježi letjelica iz hangara.
  let ship=null;
  function fillDeck(){if(ship){if(hangarNow)ship.set(hangarNow);return}ship=baseDeck(deck,baseData,open)}
  if(baseRoom)open(baseRoom);else fillDeck();
}
// Zapovjedna paluba: igrač i njegova letjelica u hangaru, ispod nje konzola sa statistikom, dnevnikom i postignućima.
function baseDeck(deck,loading,open){
  const scene=el('div',{className:'bay-view deck-view'},deck),ship=shipStage(scene,()=>open('hangar')),plate=el('div',{className:'id-plate'},deck);
  avatarNode(currentProfile?.avatar_id,plate,true);const who=el('div',{},plate);el('h2',{textContent:currentProfile?.nickname||'IGRAČ'},who);const rank=el('p',{className:'id-rank',textContent:'Učitavanje…'},who);
  const since=currentProfile?.created_at;if(since)el('p',{className:'id-since',textContent:`Član od ${new Date(since).toLocaleDateString('hr-HR')}`},who);
  const keys=el('div',{className:'id-keys'},plate);[['HANGAR','hangar','go'],['SVI REZULTATI','nav','secondary'],['GRUPE','comms','secondary'],['UREDI PROFIL','cabin','secondary']].forEach(([textContent,id,className])=>el('button',{type:'button',className,textContent,onclick:()=>open(id)},keys));
  el('h2',{className:'panel-title deck-title',textContent:'OSOBNA STATISTIKA'},deck);
  const desk=el('div',{className:'console'},deck),panel=title=>{const p=el('section',{className:'panel'},desk);el('h3',{className:'panel-title',textContent:title},p);return el('div',{textContent:'Učitavanje…'},p)};
  const stats=panel('UKUPNO'),cats=panel('KATEGORIJE'),log=panel('PRETHODNI IZAZOVI'),trend=panel('ZADNJIH 30 DANA'),won=panel('POSTIGNUĆA'),galaxy=panel('ZNANJE');
  const mystery=panel('MISTERIJ DANA');mystery.parentNode.classList.add('wide');mysteryPanel(mystery);
  el('button',{type:'button',className:'panel-link',textContent:'ARHIVA TITULA',onclick:()=>open('trophy')},won.parentNode);
  loading.then(({attempts,know})=>{
    if(!deck.isConnected)return;
    [stats,cats,log,trend,won,galaxy].forEach(x=>x.textContent='');rank.textContent=know?.main?.title||'Još bez titule';facts(stats,summaryOf(attempts));
    const known=Object.entries(know?.stats||{}).sort((a,b)=>b[1].pct-a[1].pct||b[1].n-a[1].n),best=known.filter(([,c])=>c.n>=3&&c.pct>0).slice(0,3).map(([c])=>c);
    if(known.length)el('p',{className:'won-list',textContent:best.length?`★ Najuspješnije: ${best.join(', ')}`:'Najuspješnije kategorije vide se nakon 3 pitanja u kategoriji.'},cats);else cats.textContent=know?'Još nema odgovora po kategorijama.':'Podaci trenutačno nisu dostupni.';
    const list=el('div',{className:'panel-list',tabIndex:0},cats);list.setAttribute('aria-label','Rezultati po kategorijama');known.forEach(([cat,c])=>statBar(list,(best.includes(cat)?'★ ':'')+cat,c.pct/100,`${c.pct} %`,`Točno ${c.ok} od ${c.n} pitanja`,'cat-row'));
    if(attempts.length){const days=el('div',{className:'panel-list',tabIndex:0},log);days.setAttribute('aria-label','Tvoji prethodni izazovi');attempts.forEach(a=>statBar(days,hrDate(a.challenge_date),a.total_score/MAX_SCORE,bod(a.total_score),`${a.correct_count}/${a.total_questions||10} točnih`))}else log.textContent=EMPTY_STATS;
    trendChart(trend,attempts);
    const titles=know?.titles||[];facts(won,[['Titule',know?`${titles.filter(t=>t.unlocked).length} / ${titles.length}`:null]]);const got=titles.filter(t=>t.unlocked).slice(0,6);if(got.length){const row=el('div',{className:'medals'},won);got.forEach(t=>titleMedal(t,row).title=t.title)}
    if(know){el('p',{className:'won-list',textContent:know.main?.why||''},won);if(know.fresh?.length)el('p',{className:'won-list',role:'status',textContent:`★ NOVO OTKLJUČANO: ${know.fresh.join(', ')}`},won)}
    galaxyCard(galaxy,attempts);
    const top=bestPlanet(attempts);BAY3D.orbit(top?.[0],top&&`${top[0][1].toLocaleUpperCase('hr')} · ${top[0][0]} ${percent(top[1])} %`);
  }).catch(error=>{console.warn(error);rank.textContent='';[stats,cats,log,trend,won,galaxy].forEach(x=>x.textContent='Podaci trenutačno nisu dostupni.')});
  hangarData().then(data=>{hangarNow={...data.config,addons:(data.config.addons||[]).map(Number)};ship.set(hangarNow);showParts(data)}).catch(console.warn);
  return ship;
}
function facts(box,rows){const g=el('div',{className:'holo'},box);rows.forEach(([label,value])=>{const c=el('div',{},g);el('small',{textContent:label},c);el('strong',{textContent:value??'—'},c)})}
// Osobna statistika: samo pokušaji prijavljenog igrača (fetchCloudAttempts, uz RLS u bazi).
function summaryOf(attempts){
  const n=attempts.length,scores=attempts.map(a=>Number(a.total_score)||0),sum=scores.reduce((a,b)=>a+b,0),q=attempts.reduce((s,a)=>s+(a.total_questions||10),0),ok=attempts.reduce((s,a)=>s+(a.correct_count||0),0);
  const days=new Set(attempts.map(a=>dayNo(a.challenge_date)));let day=dayNo(today()),streak=0;if(!days.has(day))day--;while(days.has(day--))streak++;
  let run=0,longest=0;[...attempts].reverse().forEach(a=>(a.results||[]).forEach(r=>{run=Number(r?.s)>=.999?run+1:0;longest=Math.max(longest,run)}));
  return [['Odigrani izazovi',n],['Niz dana',streak],['Ukupno bodova',bod(sum)],['Prosjek bodova',n?bod(sum/n):null],['Najbolji rezultat',n?bod(Math.max(...scores)):null],['Čiste desetke (100)',scores.filter(x=>x===MAX_SCORE).length],['Točnost',q?`${Math.round(100*ok/q)} %`:null],['Točni odgovori',q?`${ok} / ${q}`:null],['Izazovi 10/10 točno',attempts.filter(a=>a.correct_count===TOTAL_QUESTIONS).length],['Najduži niz točnih',longest]];
}
function statBar(box,label,share,value,note,extra=''){const row=el('div',{className:`log-row ${extra}`},box);el('span',{textContent:label},row);el('i',{},row).style.setProperty('--p',Math.max(0,Math.min(1,share)));el('strong',{textContent:value},row);el('small',{textContent:note},row)}
function trendChart(box,attempts){
  const from=new Date(Date.now()-30*864e5).toISOString().slice(0,10),recent=attempts.filter(a=>a.challenge_date>=from).reverse();if(!recent.length){box.textContent='Nema podataka.';return}
  const tabs=el('div',{className:'tabs'},box),chart=el('div',{className:'grp-chart'},box),out=el('p',{className:'question-note',role:'status'},box);
  const draw=(b,key,text)=>{[...tabs.children].forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});chart.replaceChildren();out.textContent='Dodirni stupac za vrijednost.';
    recent.forEach(a=>{const label=`${hrDate(a.challenge_date)}: ${text(a[key])}`,bar=el('button',{type:'button',title:label,onclick:()=>out.textContent=label},chart);bar.setAttribute('aria-label',label);bar.style.height=`${Math.max(3,Number(a[key]))}%`})};
  [['BODOVI','total_score',bod],['TOČNOST','accuracy_percent',v=>`${v} %`]].forEach(([textContent,key,text],i)=>{const b=el('button',{type:'button',textContent,onclick:()=>draw(b,key,text)},tabs);if(!i)draw(b,key,text)});
}
// Medalja titule: simboli i boje njezinih kategorija iz icons.js i PLANETS; titula za sve kategorije ima krunu.
const CROWN='<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#ffd166" d="M1 4h2v2h2v2h2V3h2v5h2V6h2V4h2v9H1z"/><path fill="#ff9d42" d="M1 11h14v2H1z"/><path fill="#fb5572" d="M7 8h2v2H7z"/></svg>';
const catColor=cat=>PLANETS.find(p=>p[0]===cat)?.[2]||'#32e6dc';
function titleMedal(t,parent){const grand=t.cats.length>2,m=el('div',{className:'medal',innerHTML:grand?CROWN:t.cats.map(iconSVG).join('')},parent);m.setAttribute('aria-hidden','true');
  m.style.setProperty('--a',grand?'#ffd166':catColor(t.cats[0]));m.style.setProperty('--b',grand?'#ff9d42':catColor(t.cats.at(-1)));return m}
// Koliko nedostaje do titule: prvo 10 pitanja u kategoriji, zatim traženi postotak (isti uvjet kao my_knowledge).
function titleSteps(t,stats){
  const steps=t.cats.map(cat=>{const {n=0,pct=0}=stats[cat]||{};return n<10?[cat,`${n} / 10 pitanja`,n/10]:[cat,`${pct} % / ${t.min} %`,pct/t.min]});if(steps.length<3)return steps;
  const met=steps.filter(x=>x[2]>=1).length;return[['Ispunjene kategorije',`${met} / ${steps.length}`,met/steps.length]];
}
const FILL={
  trophy(box,{know}){
    if(!know)throw new Error('titles');
    const top=el('section',{className:'title-now'},box),stats=know.stats||{},won=know.titles.filter(t=>t.unlocked).length;
    el('small',{textContent:'TVOJA TITULA'},top);el('h3',{textContent:know.main?.title||'Još bez titule'},top);el('p',{textContent:know.main?.why||''},top);
    el('p',{className:'title-count',textContent:`Otključano: ${won} / ${know.titles.length}`},top);const all=el('div',{className:'title-slots','aria-hidden':'true'},top);know.titles.forEach((_,i)=>el('i',{className:i<won?'on':''},all));
    [['POSEBNE TITULE',t=>t.cats.length>1],['TITULE PO KATEGORIJAMA',t=>t.cats.length===1]].forEach(([name,pick])=>{
      const list=know.titles.filter(pick);if(!list.length)return;el('h3',{className:'title-group',textContent:name},box);const wall=el('div',{className:'title-wall'},box);
      list.forEach(t=>{const card=el('article',{className:`title-card${t.unlocked?' won':''}${t.cats.length>2?' grand':''}`},wall);titleMedal(t,card);const text=el('div',{},card);
        el('small',{textContent:t.unlocked?'★ OTKLJUČANO':'ZAKLJUČANO'},text);el('h4',{textContent:t.title},text);
        el('p',{textContent:`${t.cats.length>2?'Sve kategorije: ':t.unlocked?`${t.cats.join(' + ')}: `:''}najmanje ${t.min} % točnih, po 10 pitanja.`.replace(/^n/,'N')},text);
        if(!t.unlocked)titleSteps(t,stats).forEach(([label,value,part])=>{const row=el('div',{className:`title-step${part>=1?' met':''}`},text);el('span',{textContent:label},row);el('strong',{textContent:value},row);el('b',{},el('i',{},row)).style.width=`${Math.min(1,part)*100}%`})})});
  },
  async comms(box){
    const groups=await rpc('grp_list');
    if(!groups.length){el('p',{textContent:'Nisi ni u jednoj grupi.'},box);el('button',{className:'go',textContent:'KREIRAJ ILI SE PRIDRUŽI',onclick:showGroups},box);return}
    const pick=el('select',{},box),room=el('div',{},box);pick.setAttribute('aria-label','Grupa');groups.forEach(g=>el('option',{value:g.id,textContent:g.name},pick));
    const draw=async()=>{
      const [board,stats]=await Promise.all([rpc('grp_board',{p_group:pick.value}),rpc('grp_stats',{p_group:pick.value})]);if(!room.isConnected)return;room.replaceChildren();
      el('p',{textContent:`${board.name} · članova: ${board.members.length}`},room);
      const deck=el('div',{className:'deck'},room),card=el('div',{},room);
      board.members.forEach((m,i)=>{const c=el('button',{type:'button',className:'crew'},deck);c.style.cssText=`--d:${6+i%4*2}s;--w:${[0,30,60,14][i%4]}px`;avatarNode(m.avatar_id,c);el('i',{},c);el('span',{textContent:m.nickname},c);
        c.onclick=()=>{card.replaceChildren();el('h3',{textContent:m.nickname},card);const today=stats.members.find(x=>x.id===m.id)?.today,best=stats.best.filter(b=>b.winners.some(w=>w.nickname===m.nickname)).map(b=>b.cat).join(', ');
          facts(card,[['Danas',today==null?'Nije igrao':bod(today)],['Najbolji',bod(m.best)],['Prosjek',bod(m.average)],['Runde',m.played],['Vodi u kategorijama',best||null]])}});
    };
    pick.onchange=()=>draw().catch(console.warn);await draw();
    el('button',{className:'secondary',textContent:'POREDAK GRUPE',onclick:()=>showGroup(pick.value)},box);el('button',{className:'secondary',textContent:'UPRAVLJAJ GRUPAMA',onclick:showGroups},box);
  },
  nav:box=>communityResults(box)
};

// Svi rezultati: cijela zajednica, iz funkcije community(). Osobna statistika ostaje na profilu.
const VIEWS=[['today','DANAS','Današnji izazov','M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z'],['past','POVIJEST','Prethodni izazovi','M3 5h18v16H3zM3 10h18M8 2v5M16 2v5'],['all','UKUPNI POREDAK','Svi izazovi zajedno','M4 21V11h5v10M9.5 21V4h5v17M15 21v-7h5v7'],['versus','USPOREDBA IGRAČA','Dva igrača jedan uz drugog','M7 3v18M17 3v18M3 7l4-4 4 4M13 17l4 4 4-4']];
function communityResults(box){
  box.className='community';el('h3',{className:'panel-title',textContent:'SVI REZULTATI ZAJEDNICE'},box);const picker=el('div',{className:'settings views',role:'tablist'},box),out=el('div',{className:'view-out',role:'tabpanel',id:'svi-rezultati',tabIndex:0},box),saved=new Map();let turn=0;picker.setAttribute('aria-label','Prikaz rezultata');
  // Isti dan ili ukupni poredak dohvaća se jednom, bez obzira na broj prebacivanja.
  const load=(key,call)=>{if(!saved.has(key))saved.set(key,call().catch(e=>{saved.delete(key);throw e}));return saved.get(key)};
  const day=d=>load(d,()=>rpc('community',{p_day:d})),total=()=>load('all',()=>rpc('community'));
  const show=async id=>{
    const mine=++turn,live=()=>mine===turn&&out.isConnected;
    [...picker.children].forEach(b=>{const on=b.value===id;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;b.querySelector('.switch').textContent=on?'ODABRANO':'ODABERI'});
    out.setAttribute('aria-label',VIEWS.find(v=>v[0]===id)[2]);out.textContent='Učitavanje…';
    try{await{today:async()=>{const d=await day(today());if(live()){out.replaceChildren();ranking(out,d,'Danas još nitko nije završio izazov.')}},
      past:async()=>{const {days}=await day(today());if(!live())return;const old=days.filter(d=>d<today());out.replaceChildren();if(!old.length){el('p',{className:'question-note',textContent:'Još nema prethodnih izazova.'},out);return}
        const bar=el('div',{className:'day-pick'},out),later=el('button',{type:'button',className:'secondary',textContent:'▶'}),earlier=el('button',{type:'button',className:'secondary',textContent:'◀'},bar),pick=el('select',{},bar),list=el('div',{},out);bar.append(later);earlier.setAttribute('aria-label','Prethodni dan');later.setAttribute('aria-label','Sljedeći dan');pick.setAttribute('aria-label','Datum izazova');
        old.forEach(d=>el('option',{value:d,textContent:hrDate(d)},pick));let last=0;
        const draw=async()=>{const n=++last,i=pick.selectedIndex;earlier.disabled=i>=old.length-1;later.disabled=!i;list.textContent='Učitavanje…';try{const d=await day(pick.value);if(n!==last)return;list.replaceChildren();ranking(list,d)}catch(e){console.warn(e);if(n===last)list.textContent='Rezultati trenutačno nisu dostupni.'}};
        const step=k=>{pick.selectedIndex+=k;draw()};earlier.onclick=()=>step(1);later.onclick=()=>step(-1);pick.onchange=draw;await draw()},
      all:async()=>{out.replaceChildren();const tabs=el('div',{className:'tabs'},out),list=el('div',{},out);let last=0;
        const draw=async(b,call)=>{const n=++last;[...tabs.children].forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});list.textContent='Učitavanje…';try{const d=await call();if(n!==last)return;list.replaceChildren();ranking(list,d,'Još nema rezultata.',true)}catch(e){console.warn(e);if(n===last)list.textContent='Rezultati trenutačno nisu dostupni.'}};
        const week=()=>load('week',()=>rpc('community',{p_week:true}));
        const first=el('button',{type:'button',textContent:'SVA VREMENA',onclick:()=>draw(first,total)},tabs),second=el('button',{type:'button',textContent:'OVAJ TJEDAN',onclick:()=>draw(second,week)},tabs);await draw(first,total)},
      versus:async()=>{const d=await total();if(live()){out.replaceChildren();versus(out,d.rows)}}}[id]()
    }catch(error){console.warn(error);if(live())out.textContent='Rezultati trenutačno nisu dostupni. Odaberi prikaz ponovno.'}
  };
  VIEWS.forEach(([id,name,text,icon])=>{const b=el('button',{type:'button',value:id,onclick:()=>show(id)},picker);b.setAttribute('role','tab');b.setAttribute('aria-controls',out.id);el('i',{},b).innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" fill="none" stroke="#32e6dc" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;el('strong',{textContent:name},b);el('small',{textContent:text},b);el('span',{className:'switch'},b)});
  picker.onkeydown=e=>{const k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!k)return;e.preventDefault();const all=[...picker.children],b=all[(all.indexOf(document.activeElement)+k+all.length)%all.length];b.focus();show(b.value)};
  show('today');
}
// Postolje za prva tri igrača, ispod njega cijeli poredak.
function ranking(box,{rows,players},empty='Toga dana nema rezultata.',long=false){
  if(!rows.length){el('p',{className:'question-note',textContent:empty},box);return}
  const me=rows.find(r=>r.me);el('p',{className:'my-place',textContent:me?`Tvoje mjesto: ${me.place}. od ${players} · ${bod(me.points)} bod.`:`Igrača: ${players}. Tebe ovdje još nema.`},box);
  const stand=el('div',{className:'podium'},box);rows.slice(0,3).forEach((r,i)=>{const p=el('div',{className:`step step-${i+1} place-${r.place}${r.me?' me':''}`},stand);avatarNode(r.avatar_id,p,true);el('strong',{textContent:r.nickname},p);const block=el('div',{},p);el('b',{textContent:`${r.place}.`},block);el('span',{textContent:`${bod(r.points)} bod.`},block)});
  const top=Number(rows[0].points)||1;rows.forEach(r=>{const row=el('div',{className:`stat-row place-${r.place}${r.me?' me':''}`},box);row.style.setProperty('--p',r.points/top);el('b',{textContent:`${r.place}.`},row);avatarNode(r.avatar_id,row);const who=el('strong',{textContent:r.nickname+(r.me?' (ti)':'')},row);if(long&&r.played)el('small',{textContent:`Izazovi: ${r.played} · Prosjek: ${bod(r.average)} · Najbolji: ${bod(r.best)}`},who);el('em',{textContent:`${bod(r.points)} bod.`},row)});
  if(rows.length<players)el('p',{className:'question-note',textContent:`Prikazano je prvih ${rows.length} od ${players} igrača.`},box);
}
function versus(box,rows){
  if(rows.length<2){el('p',{className:'question-note',textContent:'Za usporedbu trebaju barem dva igrača s rezultatima.'},box);return}
  const mine=Math.max(0,rows.findIndex(r=>r.me)),picks=el('div',{className:'duel-pick'},box),table=el('div',{className:'duel'},box);
  const selects=[mine,mine?0:1].map((at,k)=>{const s=el('select',{onchange:()=>draw()},picks);s.setAttribute('aria-label',k?'Drugi igrač':'Prvi igrač');rows.forEach((r,i)=>el('option',{value:i,textContent:r.nickname+(r.me?' (ti)':'')},s));s.value=at;return s});
  function draw(){const pair=selects.map(s=>rows[s.value]);table.replaceChildren();
    const heads=el('div',{className:'duel-heads'},table);pair.forEach((r,i)=>{if(i)el('b',{textContent:'VS'},heads);const h=el('div',{},heads);avatarNode(r.avatar_id,h,true);el('strong',{textContent:r.nickname},h);el('small',{textContent:`${r.place}. mjesto`},h)});
    [['Ukupno bodova','points',bod],['Prosjek bodova','average',bod],['Najbolji rezultat','best',bod],['Odigrani izazovi','played',String]].forEach(([name,key,text])=>{const v=pair.map(r=>Number(r[key])),max=Math.max(...v)||1,row=el('div',{className:'duel-row'},table);
      el('small',{textContent:name},row);v.forEach((x,i)=>{const side=el('div',{className:x===max?'lead':''},row);side.style.setProperty('--p',x/max);el('strong',{textContent:text(x)},side)})})}
  draw();
}
