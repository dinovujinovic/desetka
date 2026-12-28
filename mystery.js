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

async function mysteryStats(claim=false){const {data,error}=await authClient.rpc('mystery_stats',{p_claim:claim});if(error)throw error;return data}
const statsRoom=FILL.stats;
FILL.stats=async(box,data)=>{
  await statsRoom(box,data);const section=el('section',{},box);el('h3',{className:'section-heading',textContent:'STATISTIKA MISTERIJA'},section);
  try{
    const s=await mysteryStats(),rank=[[1,'Legenda misterija'],[.8,'Majstor misterija'],[.6,'Detektiv'],[.4,'Istražitelj'],[.2,'Tragač'],[0,'Početnik misterija']].find(r=>s.solved>=Math.ceil(r[0]*s.total))[1];
    el('p',{className:'solved-count',textContent:`RIJEŠENI MISTERIJI: ${s.solved}/${s.total} (${s.total?Math.round(100*s.solved/s.total):0} %) · ${rank}`},section);el('progress',{max:s.total,value:s.solved,className:'mystery-progress'},section).setAttribute('aria-label','Napredak kroz zbirku');
    facts(section,[['Započeti',s.started],['Dovršeni',s.finished],['Potpuno točni',s.perfect],['Pogođeno rješenje',s.final],['Prosjek točnih tragova',s.avg_clues],['Uspješnost',s.success===null?null:`${s.success} %`],['Najbolji niz riješenih',s.best_streak],['Trenutačni niz dana',s.streak],['Prosječno vrijeme',s.seconds===null?null:`${Math.floor(s.seconds/60)} min ${s.seconds%60} s`]]);
    if(s.recent.length){el('p',{textContent:'Zadnji dosjei (točnih koraka od 6)'},section);const chart=el('div',{className:'grp-chart'},section);s.recent.forEach(r=>{const bar=el('i',{title:`${r.day}: ${r.score}/6`},chart);bar.style.height=`${Math.max(4,r.score/6*100)}%`})}
  }catch(error){console.warn(error);el('p',{textContent:'Statistika misterija trenutačno nije dostupna.'},section)}
};
