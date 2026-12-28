// DESETKA: profil kao svemirska baza. Koristi postojeće podatke i funkcije.
const ROOMS=[['bridge','Kontrolni most'],['hangar','Hangar'],['trophy','Arhiva titula'],['stats','Statistički centar'],['cabin','Kabina igrača'],['comms','Komunikacijski centar'],['nav','Navigacijski centar']];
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
  const deck=el('div',{className:'base-deck'},base),plan=el('h2',{className:'panel-title',textContent:'KARTA BAZE'},base),map=el('div',{className:'ship-map'},base),view=el('section',{className:'room-view'},base);view.hidden=true;
  const open=async(id,button)=>{
    baseRoom=id;
    if(button){const m=map.getBoundingClientRect(),r=button.getBoundingClientRect();map.style.transformOrigin=`${r.left-m.left+r.width/2}px ${r.top-m.top+r.height/2}px`;map.classList.add('zoom');await new Promise(done=>setTimeout(done,380))}
    if(!base.isConnected||baseRoom!==id)return;
    deck.hidden=plan.hidden=map.hidden=true;view.hidden=false;view.replaceChildren();if(base.getBoundingClientRect().top<0)base.scrollIntoView();
    el('button',{className:'secondary',textContent:'◀ NAZAD NA BROD',onclick:()=>{baseRoom=null;view.hidden=true;view.replaceChildren();deck.hidden=plan.hidden=map.hidden=false;fillDeck();void map.offsetWidth;map.classList.remove('zoom')}},view);
    el('h2',{textContent:ROOMS.find(x=>x[0]===id)[1]},view);
    const box=el('div',{},view);
    if(id==='cabin'){box.append(classic);return}
    box.textContent='Učitavanje…';
    try{const data=await baseData;if(!box.isConnected)return;box.textContent='';await FILL[id](box,data)}
    catch(error){console.warn(error);box.textContent='Podaci trenutačno nisu dostupni.'}
  };
  const stage=el('div',{className:'ship-stage'},map);stage.innerHTML=SHIP_SVG;
  SHIP_ROOMS.forEach(([id,x,y,w,h])=>{const name=ROOMS.find(r=>r[0]===id)[1],b=el('button',{type:'button',className:`room room-${id}`},stage);
    b.style.cssText=`left:${x/3.2}%;top:${y/2}%;width:${w/3.2}%;height:${h/2}%`;b.setAttribute('aria-label',name);el('span',{textContent:name},b);b.onclick=()=>open(id,b)});
  if(!baseRoom)el('p',{className:'ship-hint',textContent:'Dodirni prostoriju. Na mobitelu povuci brod lijevo ili desno.'},map);
  baseData=loadBase();
  // Izgled baze raste s postojećim titulama i odigranim izazovima.
  baseData.then(({attempts,know})=>{const t=know?.titles.filter(x=>x.unlocked).length||0,n=attempts.length;
    const tier=t>=7?3:t>=3||n>=30?2:t>=1||n>=7?1:0;base.classList.add(`tier-${tier}`);head.textContent=`TVOJA SVEMIRSKA BAZA · ${['POČETNA','SREDNJA','NAPREDNA','ELITNA'][tier]}`}).catch(console.warn);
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
  const keys=el('div',{className:'id-keys'},plate);[['HANGAR','hangar','go'],['UREDI PROFIL','cabin','secondary']].forEach(([textContent,id,className])=>el('button',{type:'button',className,textContent,onclick:()=>open(id)},keys));
  const desk=el('div',{className:'console'},deck),panel=(title,room,link)=>{const p=el('section',{className:'panel'},desk);el('h3',{className:'panel-title',textContent:title},p);const body=el('div',{textContent:'Učitavanje…'},p);el('button',{type:'button',className:'panel-link',textContent:link,onclick:()=>open(room)},p);return body};
  const stats=panel('STATISTIKA','stats','STATISTIČKI CENTAR'),log=panel('DNEVNI IZAZOVI','stats','SVI REZULTATI'),won=panel('POSTIGNUĆA','trophy','ARHIVA TITULA');
  loading.then(({attempts,know})=>{
    if(!deck.isConnected)return;
    const all=Object.fromEntries(summaryOf({attempts,know}));rank.textContent=know?.main?.title||'Još bez titule';
    stats.textContent='';facts(stats,[['Niz dana',streakCount()],...['Odigrane runde','Ukupno bodova','Najbolji rezultat','Prosjek bodova','Točnih odgovora'].map(k=>[k,all[k]])]);
    log.textContent=attempts.length?'':'Još nema odigranih izazova.';attempts.slice(0,6).forEach(a=>{const points=Number(a.total_score)||0,row=el('div',{className:'log-row'},log);el('span',{textContent:a.challenge_date.split('-').reverse().slice(0,2).join('.')+'.'},row);el('i',{},row).style.setProperty('--p',points/MAX_SCORE);el('strong',{textContent:bod(points)},row);row.title=`Točnih odgovora: ${a.correct_count??'—'}`});
    const titles=know?.titles||[],have=titles.filter(t=>t.unlocked);won.textContent='';facts(won,[['Titule',`${have.length} / ${titles.length}`],['Dijelovi letjelice','—']]);
    el('p',{className:'won-list',textContent:have.length?have.slice(-3).map(t=>`★ ${t.title}`).join('  '):'Titule se otključavaju znanjem iz kategorija.'},won);showCount();
  }).catch(error=>{console.warn(error);rank.textContent='';[stats,log,won].forEach(x=>x.textContent='Podaci trenutačno nisu dostupni.')});
  let count='';const showCount=()=>{const cell=won.querySelectorAll('.holo strong')[1];if(cell&&count)cell.textContent=count};
  hangarData().then(data=>{hangarNow={...data.config,addons:(data.config.addons||[]).map(Number)};ship.set(hangarNow);count=`${data.parts.filter(p=>p.open).length} / ${data.parts.length}`;showCount();showParts(data)}).catch(console.warn);
  return ship;
}
function facts(box,rows){const g=el('div',{className:'holo'},box);rows.forEach(([label,value])=>{const c=el('div',{},g);el('small',{textContent:label},c);el('strong',{textContent:value??'—'},c)})}
function summaryOf({attempts,know}){
  const n=attempts.length,scores=attempts.map(a=>Number(a.total_score)||0),cats=Object.entries(know?.stats||{}).filter(([,s])=>s.n>=3).sort((a,b)=>b[1].pct-a[1].pct);
  const q=attempts.reduce((s,a)=>s+(a.total_questions||10),0),ok=attempts.reduce((s,a)=>s+(a.correct_count||0),0);
  return [['Ukupno bodova',bod(scores.reduce((a,b)=>a+b,0))],['Najbolji rezultat',n?bod(Math.max(...scores)):null],['Prosjek bodova',n?bod(scores.reduce((a,b)=>a+b,0)/n):null],['Izazova 10/10 točno',attempts.filter(a=>a.correct_count===TOTAL_QUESTIONS).length],['Čistih desetki (100)',scores.filter(x=>x===MAX_SCORE).length],['Odigrane runde',n],['Točnih odgovora',q?`${Math.round(100*ok/q)} %`:null],['Najbolja kategorija',cats[0]?.[0]],['Najslabija kategorija',cats.length>1?cats.at(-1)[0]:null]];
}
function hero(box){const h=el('div',{className:'captain'},box);avatarNode(currentProfile?.avatar_id,h,true);el('h3',{textContent:currentProfile?.nickname||'IGRAČ'},h);return h}
function rankList(box,rows){
  if(!rows.length){el('p',{className:'question-note',textContent:'Još nema rezultata.'},box);return}
  rows.forEach(r=>{const place=1+rows.filter(x=>x.points>r.points).length,row=el('div',{className:`stat-row place-${place}`},box);el('b',{textContent:`${place}.`},row);avatarNode(r.avatar_id,row);el('strong',{textContent:r.nickname},row);el('em',{textContent:`${bod(r.points)} bod.`},row)});
}
const FILL={
  bridge(box,data){const h=hero(box);el('p',{textContent:data.know?.main.title||''},h);facts(box,summaryOf(data))},
  trophy(box,{know}){
    if(!know)throw new Error('titles');
    const shelf=el('div',{className:'shelf'},box),info=el('p',{className:'question-note',role:'status',textContent:'Dodirni titulu za uvjet.'},box);
    know.titles.forEach(t=>{const b=el('button',{type:'button',className:t.unlocked?'won':'',onclick:()=>{info.textContent=`${t.title}: ${t.unlocked?'otključano':'zaključano'}. Uvjet: ${t.cats.length>3?'sve kategorije':t.cats.join(' + ')}, najmanje ${t.min} %, po 10 pitanja.`}},shelf);el('i',{textContent:t.unlocked?'★':'🔒'},b);el('span',{textContent:t.title},b)});
  },
  async stats(box,data){
    galaxyCard(box,data.attempts);
    facts(box,summaryOf(data));
    const from=new Date(Date.now()-30*864e5).toISOString().slice(0,10),recent=data.attempts.filter(a=>a.challenge_date>=from).sort((a,b)=>a.challenge_date.localeCompare(b.challenge_date));
    [['Bodovi, zadnjih 30 dana',a=>Number(a.total_score)],['Točnost (%), zadnjih 30 dana',a=>Number(a.accuracy_percent)]].forEach(([title,value],k)=>{
      el('h3',{className:'section-heading',textContent:title},box);if(!recent.length){el('p',{textContent:'Nema podataka.'},box);return}
      const out=el('p',{className:'question-note',textContent:'Dodirni stupac za vrijednost.'}),chart=el('div',{className:'grp-chart'},box);box.append(out);
      recent.forEach(a=>{const text=`${a.challenge_date.split('-').reverse().join('.')}.: ${k?`${value(a)} %`:bod(value(a))}`,bar=el('button',{type:'button',title:text,onclick:()=>out.textContent=text},chart);bar.setAttribute('aria-label',text);bar.style.height=`${Math.max(3,value(a))}%`});
    });
    await renderKnowledge(el('div',{},box));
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
    el('button',{className:'secondary',textContent:'UPRAVLJAJ GRUPAMA',onclick:showGroups},box);
  },
  async nav(box){
    const tabs=el('div',{className:'tabs'},box),list=el('div',{},box);let turn=0;
    const show=async(period,button)=>{
      const mine=++turn;tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===button));list.textContent='Učitavanje…';
      try{let rows;
        if(period==='group'){const g=(await rpc('grp_list'))[0];rows=g?(await rpc('grp_board',{p_group:g.id})).members.map(m=>({...m,points:m.total})):[]}
        else rows=await rpc('leaderboard',{p_period:period});
        if(mine!==turn)return;list.textContent='';rankList(list,rows);
      }catch(error){console.warn(error);if(mine===turn)list.textContent='Rang-lista trenutačno nije dostupna.'}
    };
    [['DANAS','today'],['OVAJ TJEDAN','week'],['SVA VREMENA','all'],['MOJA GRUPA','group']].forEach(([textContent,p],i)=>{const b=el('button',{type:'button',textContent,onclick:()=>show(p,b)},tabs);if(!i)show(p,b)});
  }
};
