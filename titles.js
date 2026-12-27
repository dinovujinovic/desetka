// DESETKA: titule i znanje po kategorijama (računa ih Supabase funkcija my_knowledge)
async function renderKnowledge(parent){
  const box=el('section',{className:'know'},parent);el('p',{className:'question-note',textContent:'Učitavanje titula…'},box);
  const {data,error}=await authClient.rpc('my_knowledge');if(!box.isConnected)return;box.replaceChildren();
  if(error){console.warn(error);el('p',{className:'question-note',textContent:'Titule trenutačno nisu dostupne.'},box);return}
  const hero=el('div',{className:`title-hero${data.fresh.length?' fresh':''}`},box);
  el('span',{className:'title-badge',textContent:'★','aria-hidden':'true'},hero);el('h3',{textContent:data.main.title},hero);el('p',{textContent:data.main.why},hero);
  if(data.fresh.length)el('p',{role:'status',textContent:`NOVO OTKLJUČANO: ${data.fresh.join(', ')}`},hero);
  const all=el('details',{className:'title-list'},box);el('summary',{textContent:`POSEBNE TITULE (${data.titles.filter(t=>t.unlocked).length}/${data.titles.length})`},all);
  data.titles.forEach(t=>{const row=el('p',{className:t.unlocked?'on':''},all);el('strong',{textContent:`${t.unlocked?'★':'🔒'} ${t.title}`},row);
    el('span',{textContent:`${t.cats.length>3?'Sve kategorije':t.cats.join(' + ')}: najmanje ${t.min} %, po 10 pitanja`},row)});
}
