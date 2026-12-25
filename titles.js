// DESETKA: titule i znanje po kategorijama (računa ih Supabase funkcija my_knowledge)
async function renderKnowledge(parent){
  const box=el('section',{className:'know'},parent);el('p',{className:'question-note',textContent:'Učitavanje titula…'},box);
  const {data,error}=await authClient.rpc('my_knowledge');if(!box.isConnected)return;box.replaceChildren();
  if(error){console.warn(error);el('p',{className:'question-note',textContent:'Titule trenutačno nisu dostupne.'},box);return}
  const hero=el('div',{className:`title-hero${data.fresh.length?' fresh':''}`},box);
  el('span',{className:'title-badge',textContent:'★','aria-hidden':'true'},hero);el('h3',{textContent:data.main.title},hero);el('p',{textContent:data.main.why},hero);
  if(data.fresh.length)el('p',{role:'status',textContent:`NOVO OTKLJUČANO: ${data.fresh.join(', ')}`},hero);
  el('h3',{className:'section-heading',textContent:'ZNANJE PO KATEGORIJAMA'},box);
  const grid=el('div',{className:'know-grid'},box);
  [...new Set([...data.categories,...Object.keys(data.stats)])].forEach(name=>{
    const s=data.stats[name],card=el('article',{},grid);el('strong',{textContent:name},card);
    if(!s){el('p',{textContent:'Još nema podataka'},card);return}
    const level=s.n<10?'Premalo pitanja za razinu':s.pct===100?'Ekspert':s.pct>=75?'Napredni znalac':s.pct>=50?'U razvoju':'Početnik';
    el('progress',{max:100,value:s.pct,'aria-label':`Uspješnost ${s.pct} %`},card);
    el('p',{textContent:`Uspješnost: ${s.pct} % | Točno: ${s.ok}/${s.n}`},card);
    el('p',{textContent:`Prosjek bodova: ${s.avg} | ${level}`},card);
  });
  const all=el('details',{className:'title-list'},box);el('summary',{textContent:`POSEBNE TITULE (${data.titles.filter(t=>t.unlocked).length}/${data.titles.length})`},all);
  data.titles.forEach(t=>{const row=el('p',{className:t.unlocked?'on':''},all);el('strong',{textContent:`${t.unlocked?'★':'🔒'} ${t.title}`},row);
    el('span',{textContent:`${t.cats.length>3?'Sve kategorije':t.cats.join(' + ')}: najmanje ${t.min} %, po 10 pitanja`},row)});
}
