// DESETKA: profil kao svemirska baza. Koristi postojeće podatke i funkcije.
const ROOMS=[['bridge','Kontrolni most'],['hangar','Hangar'],['trophy','Trofeji i arhiva titula'],['stats','Statistički centar'],['cabin','Kabina igrača'],['comms','Komunikacijski centar'],['nav','Navigacijski centar']];
let baseRoom=null,baseData=null;
const classicProfile=showLogin;
showLogin=function(){classicProfile();if(authUser)showBase()};

// Jednostavna ilustracija prostorije: prozor u svemir i predmet po kojem se prepoznaje.
function roomArt(id){
  const R=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`,P=(d,c)=>`<path d="${d}" fill="${c}"/>`,a='#32e6dc',b='#8d5aff',o='#ffb35c';
  const item={
   bridge:P('M20 70l20-14h80l20 14z',b)+R(45,60,20,5,a)+R(72,60,16,5,o)+R(95,60,20,5,a),
   hangar:P('M45 55h25l15-14h12l-5 14 30 7-30 7 5 12H85l-15-14H45z','#b79bff')+P('M25 62l20-6v12z',o),
   trophy:P('M68 40h24v8q0 14-12 15-12-1-12-15z',o)+R(76,63,8,8,o)+R(30,72,100,4,b)+R(36,58,10,14,a)+R(112,54,10,18,b),
   stats:R(42,58,12,18,a)+R(60,46,12,30,b)+R(78,52,12,24,a)+R(96,38,12,38,o),
   cabin:P('M62 76q0-20 18-20t18 20z',b)+`<circle cx="80" cy="47" r="10" fill="#eef2ff"/>`+R(74,44,13,6,'#10132b')+R(112,52,22,24,'#384477'),
   comms:[40,70,100].map((x,i)=>`<circle cx="${x+8}" cy="54" r="7" fill="#eef2ff"/>`+R(x,62,16,14,[a,b,o][i])).join(''),
   nav:`<circle cx="80" cy="58" r="22" fill="none" stroke="${a}" stroke-width="2"/><ellipse cx="80" cy="58" rx="34" ry="9" fill="none" stroke="${b}" stroke-width="2"/>`+P('M80 45l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z',o)
  }[id];
  return `<svg viewBox="0 0 160 90" aria-hidden="true">${R(0,0,160,90,'#111737')}${R(8,8,144,30,'#03050f')}${[18,37,59,83,104,127,143].map((x,i)=>R(x,13+i*11%19,2,2,'#dfe3ff')).join('')}${R(52,8,3,30,'#384477')}${R(104,8,3,30,'#384477')}${R(0,76,160,14,'#232b57')}${item}<g class="blink">${R(8,46,5,5,a)}${R(8,56,5,5,o)}${R(147,46,5,5,b)}</g></svg>`;
}
async function loadBase(){
  const [attempts,knowledge]=await Promise.all([fetchCloudAttempts(),authClient.rpc('my_knowledge')]);
  if(attempts.error)throw attempts.error;
  return {attempts:attempts.data,know:knowledge.data||null};
}
function showBase(){
  // postojeći profil ostaje netaknut i seli se u kabinu
  const classic=document.createElement('div');classic.append(...app.childNodes);
  const base=el('div',{className:'base'},app),head=el('p',{className:'base-head',textContent:'TVOJA SVEMIRSKA BAZA'},base);
  const map=el('div',{className:'ship-map'},base),view=el('section',{className:'room-view'},base);view.hidden=true;
  const open=async(id,button)=>{
    baseRoom=id;
    if(button){const m=map.getBoundingClientRect(),r=button.getBoundingClientRect();map.style.transformOrigin=`${r.left-m.left+r.width/2}px ${r.top-m.top+r.height/2}px`;map.classList.add('zoom');await new Promise(done=>setTimeout(done,380))}
    if(!base.isConnected||baseRoom!==id)return;
    map.hidden=true;view.hidden=false;view.replaceChildren();
    el('button',{className:'secondary',textContent:'◀ NAZAD NA BROD',onclick:()=>{baseRoom=null;view.hidden=true;map.hidden=false;void map.offsetWidth;map.classList.remove('zoom')}},view);
    el('h2',{textContent:ROOMS.find(x=>x[0]===id)[1]},view);
    const box=el('div',{},view);
    if(id==='cabin'){box.append(classic);return}
    box.textContent='Učitavanje…';
    try{const data=await baseData;if(!box.isConnected)return;box.textContent='';await FILL[id](box,data)}
    catch(error){console.warn(error);box.textContent='Podaci trenutačno nisu dostupni.'}
  };
  ROOMS.forEach(([id,name])=>{const b=el('button',{type:'button',className:`room room-${id}`},map);b.innerHTML=roomArt(id);el('span',{textContent:name},b);b.onclick=()=>open(id,b)});
  baseData=loadBase();
  // Izgled baze raste s postojećim titulama i odigranim izazovima.
  baseData.then(({attempts,know})=>{const t=know?.titles.filter(x=>x.unlocked).length||0,n=attempts.length;
    const tier=t>=7?3:t>=3||n>=30?2:t>=1||n>=7?1:0;base.classList.add(`tier-${tier}`);head.textContent=`TVOJA SVEMIRSKA BAZA · ${['POČETNA','SREDNJA','NAPREDNA','ELITNA'][tier]}`}).catch(console.warn);
  if(baseRoom)open(baseRoom);
}
function facts(box,rows){const g=el('div',{className:'holo'},box);rows.forEach(([label,value])=>{const c=el('div',{},g);el('small',{textContent:label},c);el('strong',{textContent:value??'—'},c)})}
function summaryOf({attempts,know}){
  const n=attempts.length,scores=attempts.map(a=>Number(a.total_score)||0),cats=Object.entries(know?.stats||{}).filter(([,s])=>s.n>=3).sort((a,b)=>b[1].pct-a[1].pct);
  const q=attempts.reduce((s,a)=>s+(a.total_questions||10),0),ok=attempts.reduce((s,a)=>s+(a.correct_count||0),0);
  return [['Ukupno bodova',scores.reduce((a,b)=>a+b,0)],['Najbolji rezultat',n?Math.max(...scores):null],['Prosjek bodova',n?Math.round(scores.reduce((a,b)=>a+b,0)/n):null],['Odigrane runde',n],['Točnih odgovora',q?`${Math.round(100*ok/q)} %`:null],['Najbolja kategorija',cats[0]?.[0]],['Najslabija kategorija',cats.length>1?cats.at(-1)[0]:null]];
}
function hero(box){const h=el('div',{className:'captain'},box);avatarNode(currentProfile?.avatar_id,h,true);el('h3',{textContent:currentProfile?.nickname||'IGRAČ'},h);return h}
function rankList(box,rows){
  if(!rows.length){el('p',{className:'question-note',textContent:'Još nema rezultata.'},box);return}
  rows.forEach(r=>{const place=1+rows.filter(x=>x.points>r.points).length,row=el('div',{className:`stat-row place-${place}`},box);el('b',{textContent:`${place}.`},row);avatarNode(r.avatar_id,row);el('strong',{textContent:r.nickname},row);el('em',{textContent:`${r.points} bod.`},row)});
}
const FILL={
  bridge(box,data){const h=hero(box);el('p',{textContent:data.know?.main.title||''},h);facts(box,summaryOf(data))},
  hangar(box,data){const ship=el('div',{className:'hangar'},box);ship.innerHTML=shipArt([...authUser.id].reduce((n,c)=>n+c.charCodeAt(0),0)%36);el('h3',{textContent:currentProfile?.nickname||'IGRAČ'},box);el('p',{textContent:data.know?.main.title||''},box)},
  trophy(box,{know}){
    if(!know)throw new Error('titles');
    const shelf=el('div',{className:'shelf'},box),info=el('p',{className:'question-note',role:'status',textContent:'Dodirni trofej za uvjet.'},box);
    know.titles.forEach(t=>{const b=el('button',{type:'button',className:t.unlocked?'won':'',onclick:()=>{info.textContent=`${t.title}: ${t.unlocked?'otključano':'zaključano'}. Uvjet: ${t.cats.length>3?'sve kategorije':t.cats.join(' + ')}, najmanje ${t.min} %, po 10 pitanja.`}},shelf);el('i',{textContent:t.unlocked?'🏆':'?'},b);el('span',{textContent:t.title},b)});
  },
  async stats(box,data){
    facts(box,summaryOf(data));
    const from=new Date(Date.now()-30*864e5).toISOString().slice(0,10),recent=data.attempts.filter(a=>a.challenge_date>=from).sort((a,b)=>a.challenge_date.localeCompare(b.challenge_date));
    [['Bodovi, zadnjih 30 dana',a=>a.total_score,10],['Točnost (%), zadnjih 30 dana',a=>Number(a.accuracy_percent),1]].forEach(([title,value,scale])=>{
      el('h3',{className:'section-heading',textContent:title},box);if(!recent.length){el('p',{textContent:'Nema podataka.'},box);return}
      const out=el('p',{className:'question-note',textContent:'Dodirni stupac za vrijednost.'}),chart=el('div',{className:'grp-chart'},box);box.append(out);
      recent.forEach(a=>{const text=`${a.challenge_date.split('-').reverse().join('.')}.: ${value(a)}`,bar=el('button',{type:'button',title:text,onclick:()=>out.textContent=text},chart);bar.setAttribute('aria-label',text);bar.style.height=`${Math.max(3,value(a)/scale)}%`});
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
          facts(card,[['Danas',today??'Nije igrao'],['Najbolji',m.best],['Prosjek',m.average],['Runde',m.played],['Vodi u kategorijama',best||null]])}});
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
