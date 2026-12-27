// DESETKA: titule i znanje po kategorijama (računa ih Supabase funkcija my_knowledge)
async function renderKnowledge(parent){
  const box=el('section',{className:'know'},parent);el('p',{className:'question-note',textContent:'Učitavanje titula…'},box);
  const {data,error}=await authClient.rpc('my_knowledge');if(!box.isConnected)return;box.replaceChildren();
  if(error){console.warn(error);el('p',{className:'question-note',textContent:'Titule trenutačno nisu dostupne.'},box);return}
  const hero=el('div',{className:`title-hero${data.fresh.length?' fresh':''}`},box);
  el('span',{className:'title-badge',textContent:'★','aria-hidden':'true'},hero);el('h3',{textContent:data.main.title},hero);el('p',{textContent:data.main.why},hero);
  if(data.fresh.length)el('p',{role:'status',textContent:`NOVO OTKLJUČANO: ${data.fresh.join(', ')}`},hero);
}
