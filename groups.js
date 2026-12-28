// DESETKA: natjecateljske grupe (koristi el, avatarNode, authClient iz script.js)
const hrDate=d=>new Date(`${d}T12:00:00`).toLocaleDateString('hr-HR');
async function rpc(name,args){const {data,error}=await authClient.rpc(name,args);if(error){console.warn(error);throw error}return data}
function groupPage(title,back,backText){
  stopTimer();document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;
  app.replaceChildren();const s=el('section',{className:'grp'},app);el('h2',{textContent:title},s);
  el('button',{className:'secondary',textContent:backText,onclick:back},app);return s;
}
const fail=(box,text='Trenutačno nije dostupno. Pokušaj ponovno.')=>{if(box.isConnected)el('p',{className:'question-note',role:'alert',textContent:text},box)};

async function showGroups(){
  const s=groupPage('MOJE GRUPE',showLogin,'NAZAD NA PROFIL');
  const form=(placeholder,max,label,fn,error)=>{
    const f=el('form',{className:'grp-form'},s),i=el('input',{type:'text',required:true,minLength:2,maxLength:max,placeholder,'aria-label':placeholder},f),b=el('button',{className:'go',textContent:label},f);
    f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{showGroup(await fn(i.value.trim()))}catch{b.disabled=false;fail(f,error)}};
  };
  form('Naziv nove grupe',30,'KREIRAJ GRUPU',v=>rpc('grp_create',{p_name:v}),'Grupu nije moguće kreirati. Naziv mora imati 2–30 znakova.');
  form('Pozivni kod',8,'PRIDRUŽI SE',v=>rpc('grp_join',{p_code:v}),'Provjeri pozivni kod i pokušaj ponovno.');
  try{
    const list=await rpc('grp_list');if(!s.isConnected)return;
    if(!list.length)el('p',{className:'question-note',textContent:'Još nisi ni u jednoj grupi. Kreiraj svoju ili upiši kod prijatelja.'},s);
    list.forEach(g=>{const b=el('button',{className:'grp-row',onclick:()=>showGroup(g.id)},s);el('strong',{textContent:g.name},b);el('span',{textContent:`Članova: ${g.members}${g.is_admin?' (ti si administrator)':''}`},b)});
  }catch{fail(s)}
}

async function showGroup(id){
  const s=groupPage('LJESTVICA',showGroups,'NAZAD NA GRUPE'),box=el('div',{},s);
  const act=async(action,user,question,after)=>{if(question&&!confirm(question))return;try{await rpc('grp_manage',{p_group:id,p_action:action,p_user:user});after()}catch{fail(box)}};
  let last='';
  const load=async()=>{
    if(!box.isConnected)return;
    try{
      const g=await rpc('grp_board',{p_group:id});if(!box.isConnected)return;
      const snapshot=JSON.stringify(g);
      if(snapshot!==last){
        last=snapshot;box.replaceChildren();s.querySelector('h2').textContent=g.name;
        if(g.admin){const c=el('div',{className:'grp-code'},box);el('span',{textContent:'Pozivni kod'},c);el('strong',{textContent:g.code},c);el('button',{className:'secondary',textContent:'NOVI KOD',onclick:()=>act('code',null,'Stari kod prestat će vrijediti. Nastaviti?',load)},c)}
        g.members.forEach(m=>{
          const card=el('article',{className:`grp-card place-${m.place}`},box),open=el('button',{className:'grp-member',onclick:()=>showMember(id,m)},card);
          el('b',{textContent:`${m.place}.`},open);avatarNode(m.avatar_id,open);el('strong',{textContent:m.nickname+(m.admin?' ★':'')},open);el('em',{textContent:`${bod(m.total)} bod.`},open);
          el('span',{textContent:`Izazovi: ${m.played} | Prosjek: ${bod(m.average)} | Najbolji: ${bod(m.best)}`},open);
          if(g.admin&&m.id!==authUser.id){const a=el('div',{className:'grp-admin'},card);
            el('button',{textContent:'Ukloni',onclick:()=>act('remove',m.id,`Ukloniti člana ${m.nickname}?`,load)},a);
            el('button',{textContent:'Predaj administraciju',onclick:()=>act('transfer',m.id,`${m.nickname} postaje administrator. Nastaviti?`,load)},a)}
        });
        el('button',{className:'secondary',textContent:'NAPUSTI GRUPU',onclick:()=>act('leave',null,'Napustiti grupu? Bodovi u ovoj grupi se gube.',showGroups)},box);
      }
    }catch{box.replaceChildren();last='';fail(box)}
    setTimeout(load,30000);
  };
  load();
  groupStats(id,el('div',{},s));
}
async function groupStats(id,box){
  try{
    const d=await rpc('grp_stats',{p_group:id});if(!box.isConnected)return;
    box.replaceChildren();el('h3',{className:'section-heading',textContent:'STATISTIKA GRUPE'},box);
    el('p',{textContent:'Današnji rezultati (jedan izazov dnevno)'},box);
    const played=d.members.filter(m=>m.today!==null);
    d.members.forEach(m=>{const place=m.today===null?0:1+played.filter(x=>x.today>m.today).length;
      const row=el('div',{className:`stat-row place-${place}`},box);el('b',{textContent:place?`${place}.`:'–'},row);avatarNode(m.avatar_id,row);el('strong',{textContent:m.nickname},row);
      el('em',{textContent:place?`${bod(m.today)} bodova`:'Nije igrao danas'},row)});
    el('h3',{className:'section-heading',textContent:'NAJBOLJI U KATEGORIJAMA'},box);
    el('p',{textContent:'Najviši prosjek bodova, uz najmanje 3 pitanja u kategoriji otkako je član u grupi.'},box);
    if(!d.best.length){el('p',{className:'question-note',textContent:'Još nema dovoljno podataka.'},box)}
    const grid=el('div',{className:'best-grid'},box);
    d.best.forEach(c=>{const card=el('article',{},grid);el('h4',{textContent:c.cat},card);
      c.winners.forEach(w=>{const row=el('div',{className:'stat-row'},card);avatarNode(w.avatar_id,row);el('strong',{textContent:w.nickname},row);el('em',{textContent:`${bod(w.avg)} (${w.ok}/${w.n})`},row)})});
  }catch{box.replaceChildren();fail(box,'Statistika grupe trenutačno nije dostupna.')}
  setTimeout(()=>{if(box.isConnected)groupStats(id,box)},30000);
}

async function showMember(groupId,m){
  const s=groupPage(m.nickname,()=>showGroup(groupId),'NAZAD NA LJESTVICU');
  try{
    const rows=await rpc('grp_history',{p_group:groupId,p_user:m.id});if(!s.isConnected)return;
    if(!rows.length){el('p',{className:'question-note',textContent:'Još nema rezultata otkako je član u grupi.'},s);return}
    el('p',{textContent:`Najbolji: ${bod(m.best)} | Prosjek: ${bod(m.average)}`},s);
    const chart=el('div',{className:'grp-chart',role:'img','aria-label':'Kretanje rezultata kroz vrijeme'},s);
    [...rows].reverse().slice(-30).forEach(r=>{const bar=el('i',{title:`${hrDate(r.challenge_date)}: ${bod(r.total_score)}`},chart);bar.style.height=`${Math.max(2,r.total_score)}%`});
    rows.forEach(r=>{
      const d=el('details',{className:'grp-day'},s);el('summary',{textContent:`${hrDate(r.challenge_date)}: ${bod(r.total_score)} bodova`},d);
      if(!r.answers){el('p',{textContent:'Odgovori se otključavaju kad i ti završiš izazov tog dana.'},d);return}
      r.answers.forEach((q,i)=>{const ok=Number(q.s)>=.999,c=el('div',{className:`answer-review-card ${ok?'review-correct':Number(q.s)>0?'review-partial':'review-wrong'}`},d);
        el('p',{className:'review-question',textContent:`${i+1}. ${q.questionText||'Tekst pitanja nije spremljen.'}`},c);
        el('p',{textContent:`${answerLabel(q)}: ${q.correctAnswer||'nije spremljen'}`},c);
        el('p',{textContent:`Odgovor člana: ${q.userAnswer||'nije spremljen'}`},c);
        el('p',{className:'review-status',textContent:`${ok?'TOČNO':Number(q.s)>0?'DJELOMIČNO TOČNO':'NETOČNO'}, ${bod(q.p||0)} / ${MAX_QUESTION_SCORE} bodova`},c)});
    });
  }catch{fail(s)}
}
