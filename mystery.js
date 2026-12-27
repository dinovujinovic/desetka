// DESETKA: Misterij dana. Odgovore provjerava isključivo Supabase funkcija mystery().
const classicHome=home;
home=function(check){
  classicHome(check);
  const start=app.querySelector(':scope > .go');if(!start)return;
  const row=document.createElement('div');row.className='modes';start.before(row);
  const quiz=el('article',{},row);el('h2',{textContent:'DNEVNI KVIZ'},quiz);
  const hint=start.nextElementSibling===row?null:start.nextElementSibling;quiz.append(start);if(hint)quiz.append(hint);
  const card=el('article',{className:'mystery-card'},row);el('h2',{textContent:'MISTERIJ DANA'},card);
  el('button',{type:'button',className:'go',textContent:'OTVORI DOSJE',onclick:()=>showMystery()},card);
  el('p',{textContent:'Pet tragova. Jedna tajna. Možeš li povezati sve dijelove i otkriti rješenje?'},card);
};
async function showMystery(step,answer){
  stopTimer();if(questionEnterHandler){document.removeEventListener('keydown',questionEnterHandler);questionEnterHandler=null}
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;
  app.replaceChildren();const box=el('section',{className:'mystery'},app);el('p',{className:'eyebrow',textContent:'MISTERIJ DANA'},box);
  const note=text=>el('p',{className:'question-note',role:'status',textContent:text},box);
  const back=()=>el('button',{type:'button',className:'secondary',textContent:'NAZAD NA POČETNU',onclick:()=>home()},box);
  if(!authUser){note('Za Misterij dana potrebna je prijava, kako bi se čuvali tvoj jedini pokušaj i napredak.');el('button',{className:'go',textContent:'PRIJAVI SE',onclick:showLogin},box);back();return}
  const wait=note('Otvaram dosje…');
  const {data,error}=await authClient.rpc('mystery',step?{p_step:step,p_answer:answer}:{});if(!box.isConnected)return;wait.remove();
  if(error){console.warn(error);note('Misterij trenutačno nije dostupan.');el('button',{className:'go',textContent:'POKUŠAJ PONOVNO',onclick:()=>showMystery()},box);back();return}
  if(data.missing){note('Za danas još nema novog dosjea.');back();return}
  drawMystery(box,data,!!step);back();
  if(data.done&&step)claimAddons().catch(console.warn);
}
function drawMystery(box,d,saved){
  el('h2',{textContent:d.title},box);
  const chain=el('ol',{className:'chain','aria-label':`Riješeno tragova: ${Math.min(d.answered,5)} od 5`},box);
  for(let i=1;i<=6;i++)el('li',{className:i<=d.answered?'done':i===d.answered+1?'now':'',textContent:i<6?i:'?'},chain);
  if(d.done){
    const right=d.clues.filter(c=>c.ok).length;
    el('h3',{className:d.ok?'solved':'',textContent:`Rješenje: ${d.solution.toLocaleUpperCase('hr')}`},box);
    el('p',{textContent:`${d.ok?'Misterij je riješen!':'Ovaj put tajna je izmaknula.'} Tragovi: ${right}/5. Konačni odgovor: ${d.mine} (${d.ok?'točno':'netočno'}). Uspješnost: ${Math.round(100*(right+(d.ok?1:0))/6)} %.`},box);
    el('p',{textContent:`Vrijeme od otvaranja dosjea: ${Math.floor(d.seconds/60)} min ${d.seconds%60} s. ${d.explain}`},box);
  }
  if(!d.done&&saved&&d.answered<6){
    el('p',{className:'question-note',role:'status',textContent:'✓ Odgovor je spremljen.'},box);
    el('button',{type:'button',className:'go',textContent:d.answered<5?'SLJEDEĆI TRAG':'OTKLJUČAJ GLAVNI MISTERIJ',onclick:()=>showMystery()},box);return;
  }
  if(d.clues)d.clues.forEach((c,i)=>{const card=el('article',{className:`clue ${c.ok?'ok':'no'}`},box);el('small',{textContent:`TRAG ${i+1}`},card);el('p',{textContent:c.q},card);
    el('strong',{textContent:d.done?`${c.ok?'✓ Točno':'✗ Netočno'}: ${c.answer}${c.ok?'':` (tvoj odgovor: ${c.mine})`}`:c.ok?c.mine:'??? skriveno'},card)});
  if(d.done)return;
  const last=d.answered>=5;
  el('h3',{textContent:last?'KOJI JE KONAČNI MISTERIJ?':`TRAG ${d.answered+1}/5`},box);
  if(!last)el('p',{className:'riddle',textContent:d.clue},box);
  const form=el('form',{},box),input=el('input',{type:'text',maxLength:60,required:true,autocomplete:'off',placeholder:last?'Konačno rješenje':'Tvoj odgovor'},form);input.setAttribute('aria-label',input.placeholder);
  const button=el('button',{className:'go',textContent:last?'ZAKLJUČAJ RJEŠENJE':'POTVRDI ODGOVOR'},form);
  form.onsubmit=e=>{e.preventDefault();if(!input.value.trim())return;button.disabled=true;showMystery(d.answered+1,input.value)};
}
if(app.classList.contains('home-screen'))home();

// Dodaci za letjelicu: samo ukras, otključavaju ih riješeni misteriji (provjerava baza).
const ADDONS=[[3,'Mali svjetlosni trag','M0 25h16M2 39h14','#5cc8ff'],[5,'Antena','M34 24V6M29 8h10M31 4h6','#eef2ff'],[10,'Retro štit','M86 12q16 20 0 40','#32e6dc'],
  [15,'Bočni motori','M20 10h20v7H20zM20 47h20v7H20zM12 13h8M12 50h8','#ffb35c'],[20,'Energetska jezgra','M32 26l6 6-6 6-6-6z','#6ee7a0'],[25,'Posebni tragovi','M2 16l5 3M8 48l5-3M0 32h4M10 9h4M4 57h6','#ff6fb5'],
  [30,'Svemirski simbol','M58 24l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z','#ffd166'],[40,'Posebna krila','M40 23L26 0l30 22M40 41L26 64l30-22','#b79bff'],[50,'Napredni pogon','M16 22L2 32l14 10M10 27l-9 5 9 5','#39ff14'],
  [60,'Mali satelit','M74 4h6v6h-6zM66 7h8M80 7h8M68 3v8M86 3v8','#aab4dd'],[70,'MISTERIJ MAJSTOR','M60 18l-2-12 7 6 5-9 5 9 7-6-2 12z','#ffd166']];
const UNDER=[3,15,25,40,50];
function addonLayers(list=[]){
  const draw=under=>ADDONS.filter(a=>list.map(Number).includes(a[0])&&UNDER.includes(a[0])===under).map(a=>`<path d="${a[2]}" fill="none" stroke="${a[3]}" stroke-width="2" stroke-linejoin="round"/>`).join('');
  return [draw(true),draw(false)];
}
async function mysteryStats(claim=false){const {data,error}=await authClient.rpc('mystery_stats',{p_claim:claim});if(error)throw error;return data}
async function claimAddons(){
  const s=await mysteryStats(true),fresh=ADDONS.filter(a=>a[0]>s.seen&&a[0]<=s.solved);if(!fresh.length)return;
  const back=el('div',{className:'unlock'},document.body),card=el('div',{role:'dialog'},back);card.setAttribute('aria-label','Novi dodatak');
  el('p',{textContent:'NOVI DODATAK ZA LETJELICU!'},card);el('div',{},card).innerHTML=shipSVG({addons:fresh.map(a=>a[0])});el('strong',{textContent:fresh.map(a=>a[1]).join(', ')},card);
  el('button',{type:'button',className:'go',textContent:'SUPER!',onclick:()=>back.remove()},card);
}
const hangarRoom=FILL.hangar,statsRoom=FILL.stats;
FILL.hangar=async box=>{
  await hangarRoom(box);const s=await mysteryStats(),data=await hangarData();if(!box.isConnected)return;
  el('h3',{className:'section-heading',textContent:'DODACI ZA LETJELICU'},box);
  let chosen=(s.chosen||[]).map(Number);const preview=el('div',{className:'hangar'},box),list=el('div',{className:'parts'},box),status=el('p',{className:'question-note',role:'status'},box);
  const draw=()=>{preview.innerHTML=shipSVG({...data.config,addons:chosen});list.replaceChildren();ADDONS.forEach(([need,name])=>{const open=s.solved>=need,on=chosen.includes(need),
    b=el('button',{type:'button',disabled:!open,className:open?(on?'active':''):'locked',onclick:()=>{chosen=on?chosen.filter(x=>x!==need):[...chosen,need];status.textContent='Pregled. Spremi ako ti se sviđa.';draw()}},list);
    b.setAttribute('aria-pressed',String(on));el('div',{},b).innerHTML=shipSVG({...data.config,addons:[need]});el('strong',{textContent:name},b);el('span',{textContent:open?(on?'✓ Uključeno':'Isključeno'):`🔒 ${s.solved}/${need} misterija`},b)})};
  el('button',{type:'button',className:'go',textContent:'SPREMI DODATKE',onclick:async()=>{const {error}=await authClient.rpc('save_addons',{p_list:chosen});status.textContent=error?'Dodatke trenutačno nije moguće spremiti.':'Spremljeno. Vide se i u utrci.';if(!error&&typeof raceRefresh==='function')raceRefresh()}},box);
  draw();claimAddons().catch(console.warn);
};
FILL.stats=async(box,data)=>{
  await statsRoom(box,data);const section=el('section',{},box);el('h3',{className:'section-heading',textContent:'STATISTIKA MISTERIJA'},section);
  try{
    const s=await mysteryStats(),rank=[[70,'Legenda misterija'],[55,'Majstor misterija'],[40,'Detektiv'],[25,'Istražitelj'],[10,'Tragač'],[0,'Početnik misterija']].find(r=>s.solved>=r[0])[1];
    el('p',{className:'solved-count',textContent:`RIJEŠENI MISTERIJI: ${s.solved} / 70 · ${rank}`},section);el('progress',{max:70,value:s.solved,className:'mystery-progress'},section).setAttribute('aria-label','Napredak kroz zbirku');
    facts(section,[['Započeti',s.started],['Dovršeni',s.finished],['Potpuno točni',s.perfect],['Pogođeno rješenje',s.final],['Prosjek točnih tragova',s.avg_clues],['Uspješnost',s.success===null?null:`${s.success} %`],['Najbolji niz riješenih',s.best_streak],['Trenutačni niz dana',s.streak],['Prosječno vrijeme',s.seconds===null?null:`${Math.floor(s.seconds/60)} min ${s.seconds%60} s`]]);
    if(s.recent.length){el('p',{textContent:'Zadnji dosjei (točnih koraka od 6)'},section);const chart=el('div',{className:'grp-chart'},section);s.recent.forEach(r=>{const bar=el('i',{title:`${r.day}: ${r.score}/6`},chart);bar.style.height=`${Math.max(4,r.score/6*100)}%`})}
  }catch(error){console.warn(error);el('p',{textContent:'Statistika misterija trenutačno nije dostupna.'},section)}
};
