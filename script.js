/* DESETKA – dnevni izazov, deset pitanja, mjerač vremena i bodovanje. */
const app=document.getElementById('app');
const TOTAL_QUESTIONS=10, QUESTION_SECONDS=35, MAX_QUESTION_SCORE=10, MAX_SCORE=TOTAL_QUESTIONS*MAX_QUESTION_SCORE;
// Bodove službeno računa baza (question_points); ovo je isto pravilo za prikaz i za pričuvnu igru bez veze.
const pointsAt=seconds=>Math.round(Math.max(5,Math.min(MAX_QUESTION_SCORE,MAX_QUESTION_SCORE-.25*(seconds-10)))*100)/100;
const sumPoints=records=>Math.round(records.reduce((n,r)=>n+(Number(r.p)||0),0)*100)/100;
const bod=n=>Number(n).toLocaleString('hr-HR',{minimumFractionDigits:2,maximumFractionDigits:2});
// Lokalni zapisi prve verzije imali su do 100 bodova po pitanju.
const rescore=records=>records.map(r=>({...r,p:Number(r?.s)>=.999?Math.min(MAX_QUESTION_SCORE,Number(r.p)||0):0}));
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zagreb'}).format(new Date());
const dayNo=d=>Math.floor(Date.parse(`${d}T00:00:00Z`)/864e5);
const store={
  get(){try{return JSON.parse(localStorage.getItem('desetka'))||{}}catch{return{}}},
  set(v){try{localStorage.setItem('desetka',JSON.stringify(v))}catch{}}
};
function currentAttempt(date){
  const records=store.get()[date]||[];
  if(!records.length)return [];
  const owner=records[0].accountId||null;
  return records.every(r=>(r.accountId||null)===owner)&&owner===(authUser?.id||null)?records:[];
}
// Gost ne može ponoviti izazov koji je na ovom uređaju već igran s računom. shortcut: vrijedi po pregledniku, potpuna zabrana traži igru samo uz prijavu.
const playedByAccount=date=>!authUser&&(store.get()[date]||[]).some(r=>r.accountId);
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const pick=(pool,seed)=>shuffle(pool,rng(seed))[0];
let activeRng=Math.random,activeTimer=null,questionEnterHandler=null;
const profileKey='desetka-profile';
let authClient=null,authUser=null,currentProfile=null;
const AVATARS=[
  {id:'bolt',name:'Munja',symbol:'ϟ',tone:'cyan'},
  {id:'flame',name:'Plamen',symbol:'♨',tone:'orange'},
  {id:'star',name:'Zvijezda',symbol:'✦',tone:'yellow'},
  {id:'crown',name:'Kruna',symbol:'♛',tone:'purple'},
  {id:'shield',name:'Štit',symbol:'⬟',tone:'blue'},
  {id:'diamond',name:'Dijamant',symbol:'◆',tone:'cyan'},
  {id:'planet',name:'Planet',symbol:'◉',tone:'purple'},
  {id:'robot',name:'Robot',symbol:'▣',tone:'blue'},
  {id:'trophy',name:'Pehar',symbol:'♜',tone:'orange'},
  {id:'target',name:'Meta',symbol:'◎',tone:'yellow'},
  {id:'lightning',name:'Munja II',symbol:'⚡',tone:'purple'},
  {id:'comet',name:'Komet',symbol:'☄',tone:'orange'}
];
'Robot|Astronaut|Zeleni|NLO|Raketa|Kaciga|Hobotnica|Joystick|Planet|Komandant|Mačkonaut|Kristal|Meteor|Kiklop|Satelit|Kruna|Svemirac|Reaktor|Droid|Zvijezda'.split('|').forEach((name,i)=>AVATARS.push({id:`px${String(i+1).padStart(2,'0')}`,name,tone:'cyan',symbol:'',img:true}));
const avatarFor=id=>AVATARS.find(a=>a.id===id)||AVATARS[0];
function chooseAvatar(){return AVATARS[Math.floor(Math.random()*AVATARS.length)].id}
function avatarNode(id,parent,large=false){const a=avatarFor(id),node=el('div',{className:`player-avatar tone-${a.tone}${large?' avatar-large':''}`,textContent:a.symbol,title:a.name,'aria-label':`Avatar: ${a.name}`},parent);if(a.img)el('img',{src:`avatars/${a.id}.svg`,alt:''},node);return node}
// Čita se prije createClient, jer biblioteka briše podatke poveznice iz adrese.
const recoveryLink=/[#&]type=recovery(&|$)/.test(location.hash),brokenLink=/[#&]error_code=/.test(location.hash);
try{
  const cfg=window.DESETKA_CONFIG||{};
  if(window.supabase?.createClient && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY){
    authClient=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  }
}catch(error){console.warn('DESETKA: Supabase Auth nije inicijaliziran.',error)}
const getProfile=()=>currentProfile||(()=>{try{return JSON.parse(localStorage.getItem(profileKey))||null}catch{return null}})();
function setProfile(profile){currentProfile=profile||null;try{if(profile)localStorage.setItem(profileKey,JSON.stringify(profile));else localStorage.removeItem(profileKey)}catch{}paintProfileButton()}
// Ponovno učitavanje briše i podatke igrača koje u memoriji drže hangar, utrka, grupe i profil.
function leaveAccount(){try{localStorage.removeItem(profileKey)}catch{}location.replace(location.pathname)}
function paintProfileButton(){
  if(typeof raceMenuSync==='function')raceMenuSync();
  const b=document.getElementById('login-button');if(!b)return;
  const profile=authUser?currentProfile:null;b.replaceChildren();b.classList.toggle('signed-in',!!authUser);
  if(!authUser){b.textContent='PRIJAVA';b.removeAttribute('aria-label');return}
  avatarNode(profile?.avatar_id,b);el('span',{className:'nav-nick',textContent:profile?.nickname||''},b);el('span',{textContent:'PROFIL'},b);
  b.setAttribute('aria-label',`Profil: ${profile?.nickname||'igrač'}`);
}
async function loadAuthProfile(user){
  authUser=user||null;
  if(!user){setProfile(null);return}
  let nickname=user.user_metadata?.nickname||'',avatarId=user.user_metadata?.avatar_id||'',createdAt=user.created_at||'';
  try{
    const {data,error}=await authClient.from('profiles').select('nickname,avatar_id,created_at').eq('id',user.id).maybeSingle();
    if(error)throw error;
    if(data){nickname=data.nickname||nickname;avatarId=data.avatar_id||'';createdAt=data.created_at||createdAt}
    if(!data||!avatarId){
      avatarId=avatarId||chooseAvatar();
      const payload={id:user.id,nickname:nickname||user.email?.split('@')[0]||'IGRAČ',avatar_id:avatarId};
      const {error:saveError}=await authClient.from('profiles').upsert(payload,{onConflict:'id'});
      if(saveError)throw saveError;
    }
  }catch(error){console.warn('DESETKA: profil nije dohvaćen iz Supabasea.',error)}
  if(!nickname){try{nickname=JSON.parse(localStorage.getItem(profileKey))?.nickname||''}catch{}}
  setProfile({nickname:nickname||user.email?.split('@')[0]||'IGRAČ',email:user.email||'',avatar_id:avatarId||'bolt',created_at:createdAt});
  await syncAttempts();
}

// Raniji lokalni rezultati (do 1000 bodova) preračunavaju se iz točnosti odgovora; ponavljanje ne mijenja ishod.
(function migrateLegacyScores(){try{const data=store.get();for(const day of Object.keys(data))if(Array.isArray(data[day]))data[day]=rescore(data[day]);store.set(data);localStorage.removeItem('desetka-score-v2')}catch(error){console.warn('Migracija rezultata nije uspjela:',error)}})();

// Svaki dan ima stabilan izbor pitanja. Odabir je isti za sve igrače i ne ovisi o lokalnoj nasumičnosti.
function isExcludedTopic(q){
  const cat=String(q?.cat||'').toLocaleLowerCase('hr');
  const text=String(q?.text||'').toLocaleLowerCase('hr');
  if(cat==='hrvatski jezik')return true;
  return /\b(padež|padeži|glagol|imenica|pridjev|prilog|veznik|pravopis|gramatika|interpunkcija|glasovna promjena|književ|lektir|roman|sonet|ep|drama|književnik|književnica|pisac|autor romana)\b/u.test(text);
}
function isValidQuestion(q){
  if(isExcludedTopic(q))return false;
  if(!q||typeof q.id!=='string'||typeof q.cat!=='string'||typeof q.text!=='string'||!q.text.trim()||!q.type||q.answer===undefined)return false;
  if(!TYPES[q.type])return false;
  if(q.type==='choice')return Array.isArray(q.options)&&q.options.length>=2&&q.options.includes(q.answer);
  if(q.type==='multi')return Array.isArray(q.options)&&Array.isArray(q.answer)&&q.answer.length>0&&q.answer.every(a=>q.options.includes(a));
  if(q.type==='order')return Array.isArray(q.answer)&&q.answer.length>=2&&q.answer.every(x=>typeof x==='string');
  if(q.type==='match')return Array.isArray(q.answer)&&q.answer.length>=2&&q.answer.every(x=>Array.isArray(x)&&x.length===2);
  if(q.type==='sort')return q.answer&&typeof q.answer==='object'&&!Array.isArray(q.answer)&&Object.keys(q.answer).length>=2;
  if(q.type==='slider')return Number.isFinite(q.answer)&&q.data&&Number.isFinite(q.data.min)&&Number.isFinite(q.data.max)&&q.data.max>q.data.min&&Number.isFinite(q.data.tol)&&q.data.tol>0;
  if(q.type==='flags')return typeof q.answer==='string'&&COUNTRIES.some(c=>c.a2===q.answer);
  if(q.type==='map')return COUNTRIES.some(c=>c.num===String(q.answer).padStart(3,'0'));
  if(q.type==='shape')return q.data&&COUNTRIES.some(c=>c.num===String(q.data.num).padStart(3,'0'));
  if(q.type==='clues')return Array.isArray(q.data)&&q.data.length>0;
  if(q.type==='reveal')return q.data&&typeof q.data.emoji==='string';
  return ['text'].includes(q.type)?(Array.isArray(q.answer)?q.answer.length>0:!!String(q.answer)):true;
}
// Poslužitelj vodi pitanja, vrijeme i bodove. Gost ima nasumičnu oznaku kako bi mu se pokušaj kasnije mogao povezati s računom.
const guestKey='desetka-guest';let guestMemory=null;
function guestId(){
  try{guestMemory=localStorage.getItem(guestKey)||guestMemory}catch{}
  if(!guestMemory){guestMemory=crypto.randomUUID();try{localStorage.setItem(guestKey,guestMemory)}catch{}}
  return guestMemory;
}
async function quizCall(date,index=null,answer=null){
  if(!authClient)throw new Error('Supabase nije dostupan.');
  const user=authUser?.id||null,sent=Date.now();
  const {data,error}=await Promise.race([authClient.rpc('quiz',{p_date:date,p_guest:user?null:guestId(),p_index:index,p_answer:answer}),new Promise((_,no)=>setTimeout(()=>no(new Error('Poslužitelj ne odgovara.')),10000))]);
  if(error)throw error;if(data.missing)throw new Error('Današnji izazov još nije objavljen.');
  if((authUser?.id||null)!==user)throw new Error('Račun je promijenjen.');
  putAttempt(date,data.records.map(r=>({...r,accountId:user})));
  // Računa se od slanja zahtjeva, pa prikazano vrijeme nikad nije povoljnije od službenog.
  return {...data,start:sent-(Number(data.elapsed)||0)*1000};
}
function dailyQuestions(date){
  const seed=dayNo(date), all=Object.values(BANK).flat().filter(q=>{
    const valid=isValidQuestion(q);
    if(!valid)console.warn('DESETKA: pitanje je izostavljeno jer nije ispravno definirano:',q?.id,q?.type);
    return valid;
  });
  const categories=[...new Set(all.map(q=>q.cat))];
  const categoryOrder=shuffle(categories,rng(seed+0x51A7));
  const chosen=[],usedIds=new Set(),categoryCounts=new Map(),usedTypes=new Set();
  // Prvo biramo po jedno pitanje iz deset različitih kategorija kad god je to moguće.
  for(const category of categoryOrder){
    if(chosen.length>=TOTAL_QUESTIONS)break;
    const pool=all.filter(q=>q.cat===category&&!usedIds.has(q.id));
    if(!pool.length)continue;
    const freshType=pool.filter(q=>!usedTypes.has(q.type));
    const pickFrom=freshType.length?freshType:pool;
    const q=pick(pickFrom,seed+hash(category)+chosen.length*7919);
    chosen.push(q);usedIds.add(q.id);usedTypes.add(q.type);categoryCounts.set(category,1);
  }
  // Ako baza nema deset kategorija, popunjavamo set uz strogo ograničenje od dva pitanja po kategoriji.
  while(chosen.length<TOTAL_QUESTIONS){
    const eligible=all.filter(q=>!usedIds.has(q.id)&&(categoryCounts.get(q.cat)||0)<2);
    if(!eligible.length)break;
    const freshType=eligible.filter(q=>!usedTypes.has(q.type));
    const pool=freshType.length?freshType:eligible;
    const q=pick(pool,seed+chosen.length*104729);
    chosen.push(q);usedIds.add(q.id);usedTypes.add(q.type);categoryCounts.set(q.cat,(categoryCounts.get(q.cat)||0)+1);
  }
  if(chosen.length<TOTAL_QUESTIONS){
    console.error(`DESETKA: baza ima samo ${chosen.length} valjanih pitanja za dnevni izazov.`);
    throw new Error('Nema dovoljno valjanih pitanja za dnevni izazov.');
  }
  // Raspored težine: 2 laka, 5 srednje teških i 3 teška pitanja.
  const ordered=shuffle(chosen,rng(seed+0xDE10));
  const levels=[1,2,2,2,2,3,3,1,2,3];
  return ordered.map((q,i)=>({...q,level:q.level||levels[i]}));
}
function el(tag,attrs={},parent){const e=Object.assign(document.createElement(tag),attrs);parent?.append(e);return e}
const norm=s=>String(s).toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function draggable(item,onDrop){
  item.classList.add('drag');
  item.onpointerdown=e=>{if(item.disabled)return;item.setPointerCapture(e.pointerId);const y=e.clientY,x=e.clientX;
    item.onpointermove=m=>item.style.transform=`translate(${m.clientX-x}px,${m.clientY-y}px)`;
    item.onpointerup=item.onpointercancel=u=>{item.onpointermove=null;item.style.transform='';item.style.visibility='hidden';const target=document.elementFromPoint(u.clientX,u.clientY);item.style.visibility='';if(target)onDrop(target)};
  };
}
const TYPES={
  async map(q,box){
    const target=COUNTRIES.find(c=>c.num===String(q.answer).padStart(3,'0'));
    el('p',{className:'question-note',textContent:'Klikni na državu koju tražiš.'},box);
    try{
      let chosen=null;const reveal=await worldMap(box,id=>{chosen=id;box.dataset.selectedCountry=id});
      return()=>{if(!chosen)return null;reveal(String(q.answer).padStart(3,'0'),chosen);return +(String(chosen)===String(q.answer).padStart(3,'0'))};
    }catch(error){
      console.warn('DESETKA: karta nije dostupna; koristi se pričuvni odabir države.',error);
      box.querySelector('.map')?.remove();box.querySelector('.map-controls')?.remove();
      el('p',{className:'question-note',textContent:'Interaktivna karta trenutačno nije dostupna. Odaberi državu s popisa; za odgovor nije potrebna internetska veza.'},box);
      const select=el('select',{},box);el('option',{value:'',textContent:'Odaberi državu…'},select);
      shuffle(COUNTRIES,activeRng).forEach(c=>el('option',{value:c.num,textContent:c.name},select));
      return()=>{if(!select.value)return null;box.dataset.selectedCountry=select.value;select.disabled=true;return +(select.value===String(q.answer).padStart(3,'0'))};
    }
  },
  choice(q,box){return options(box,shuffle(q.options,activeRng),q,(b,o)=>b.textContent=o)},
  flags(q,box){
    const others=shuffle(COUNTRIES.filter(c=>c.a2!==q.answer),rng(hash(q.id))).slice(0,3).map(c=>c.a2);
    return options(box,shuffle([q.answer,...others],activeRng),q,(b,a2)=>{const img=el('img',{src:`https://flagcdn.com/w320/${a2}.png`,alt:`Zastava ${a2.toUpperCase()}`,loading:'lazy'},b);img.onerror=()=>{img.remove();b.textContent=`Zastava ${a2.toUpperCase()}`}});
  },
  async shape(q,box){
    const others=shuffle(COUNTRIES.filter(c=>c.name!==q.answer),rng(hash(q.id))).slice(0,3).map(c=>c.name);
    try{await countryShape(box,q.data.num)}catch(error){console.warn('DESETKA: oblik države nije dostupan; prikazuje se tekstualna zamjena.',error);el('p',{className:'question-note',textContent:'Geografski oblik trenutačno nije dostupan. Odaberi točan naziv države.'},box)}
    return options(box,shuffle([q.answer,...others],activeRng),q,(b,o)=>b.textContent=o)
  },
  text(q,box){
    const input=el('input',{type:'text',placeholder:'Upiši odgovor…',autocomplete:'off',spellcheck:false},box);
    return()=>{if(!input.value.trim())return null;input.disabled=true;const accepted=(Array.isArray(q.answer)?q.answer:[q.answer]).some(a=>norm(a)===norm(input.value));return +accepted};
  },
  clues(q,box){
    const list=el('ol',{},box);let n=0;const more=el('button',{className:'secondary',textContent:'Prikaži sljedeći trag'},box);
    const show=()=>{if(n<q.data.length)el('li',{textContent:q.data[n++]},list);more.disabled=n===q.data.length};show();more.onclick=show;
    const grade=TYPES.text(q,box);return grade;
  },
  reveal(q,box){
    const pic=el('div',{className:'reveal',textContent:q.data.emoji},box),tiles=el('div',{className:'tiles'},pic);
    const all=Array.from({length:16},()=>el('b',{},tiles));const order=shuffle(all,activeRng);let opened=0;
    const open=()=>{if(opened<16)order[opened++].style.opacity=0};open();open();
    const more=el('button',{className:'secondary',textContent:'Otvori pločicu'},box);more.onclick=open;
    const grade=TYPES.text(q,box);return()=>{const r=grade();if(r===null)return null;tiles.remove();more.disabled=true;return r};
  },
  slider(q,box){
    const {min,max,unit}=q.data;const out=el('div',{className:'range-value'},box);const range=el('input',{type:'range',min,max,step:'any',value:Math.max(min,Math.min(max,q.answer))},box);
    const numeric=el('input',{type:'text',inputMode:'decimal',autocomplete:'off',placeholder:`Unesi vrijednost (${unit})`,className:'numeric-answer'},box);
    range.setAttribute('aria-label',q.text);numeric.setAttribute('aria-label',`Brojčani odgovor u ${unit}`);
    const parse=value=>{const normalized=String(value).trim().replace(/\s/g,'').replace(',','.');if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(normalized))return NaN;return Number(normalized)};
    const paint=()=>{out.textContent=`${Number(range.value).toLocaleString('hr-HR',{maximumFractionDigits:3})} ${unit}`};
    range.oninput=()=>{numeric.value=range.value.replace('.',',');paint()};
    numeric.oninput=()=>{const v=parse(numeric.value);if(Number.isFinite(v)&&v>=min&&v<=max){range.value=String(v);paint()}};
    range.value=String(Math.max(min,Math.min(max,Math.round((min+max)/2*1000)/1000)));paint();
    return()=>{range.disabled=true;numeric.disabled=true;const typed=numeric.value.trim()?parse(numeric.value):Number(range.value);if(!Number.isFinite(typed)||typed<min||typed>max)return 0;const delta=Math.abs(typed-q.answer);return Math.max(0,1-delta/q.data.tol)};
  },
  order(q,box){
    if(!Array.isArray(q.answer)||q.answer.length<2)throw new Error('Pitanje za poredavanje nema ispravan popis odgovora.');
    el('p',{className:'question-note',textContent:'Poredaj kartice od prvoga do posljednjega mjesta. Koristi strelice ili povuci karticu.'},box);
    const list=el('div',{className:'order-list',role:'list'},box);
    let items=shuffle(q.answer,activeRng);
    if(items.every((value,index)=>value===q.answer[index]))items=items.slice(1).concat(items[0]);
    const refresh=()=>{
      const rows=[...list.querySelectorAll('.order-item')];
      rows.forEach((row,index)=>{
        row.setAttribute('aria-posinset',String(index+1));
        row.setAttribute('aria-setsize',String(rows.length));
        row.querySelector('.order-position').textContent=`${index+1}.`;
        row.querySelector('.move-up').disabled=index===0;
        row.querySelector('.move-down').disabled=index===rows.length-1;
      });
    };
    let dragged=null;
    items.forEach(text=>{
      const row=el('div',{className:'order-item',draggable:true,role:'listitem'},list);
      const position=el('strong',{className:'order-position'},row);
      const card=el('button',{type:'button',className:'order-card',textContent:String(text)},row);
      const controls=el('span',{className:'order-controls'},row);
      el('button',{type:'button',className:'move-btn move-up',textContent:'↑',title:'Pomakni gore',onclick:()=>{const prev=row.previousElementSibling;if(prev)list.insertBefore(row,prev);refresh()}},controls);
      el('button',{type:'button',className:'move-btn move-down',textContent:'↓',title:'Pomakni dolje',onclick:()=>{const next=row.nextElementSibling;if(next)list.insertBefore(next,row);refresh()}},controls);
      row.addEventListener('dragstart',event=>{dragged=row;row.classList.add('is-dragging');if(event.dataTransfer){event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(text))}});
      row.addEventListener('dragend',()=>{row.classList.remove('is-dragging');dragged=null;refresh()});
      row.addEventListener('dragover',event=>{if(dragged&&dragged!==row){event.preventDefault();if(event.dataTransfer)event.dataTransfer.dropEffect='move'}});
      row.addEventListener('drop',event=>{event.preventDefault();if(!dragged||dragged===row)return;const rect=row.getBoundingClientRect();const after=event.clientY>rect.top+rect.height/2;list.insertBefore(dragged,after?row.nextSibling:row);refresh()});
      card.addEventListener('keydown',event=>{if(event.altKey&&(event.key==='ArrowUp'||event.key==='ArrowDown')){event.preventDefault();(event.key==='ArrowUp'?row.querySelector('.move-up'):row.querySelector('.move-down')).click()}});
    });
    refresh();
    return()=>{
      const cards=[...list.querySelectorAll('.order-card')];
      cards.forEach(button=>button.disabled=true);
      return cards.length===q.answer.length?cards.filter((button,index)=>button.textContent===String(q.answer[index])).length/cards.length:0;
    };
  },
  sort(q,box){
    el('p',{className:'question-note',textContent:'Razvrstaj sve kartice u odgovarajuće skupine.'},box);const source=el('div',{},box),grid=el('div',{className:'grid'},box);
    const bins=Object.keys(q.answer).map(name=>{const b=el('div',{className:'bin',textContent:name},grid);b.dataset.name=name;return b});
    const chips=shuffle(Object.values(q.answer).flat(),activeRng).map(text=>{const c=el('button',{textContent:text},source);draggable(c,t=>t.closest('.bin')?.append(c));return c});
    return()=>{if(chips.some(c=>!bins.includes(c.parentNode)))return null;chips.forEach(c=>c.disabled=true);return chips.filter(c=>q.answer[c.parentNode.dataset.name].includes(c.textContent)).length/chips.length};
  },
  match(q,box){
    el('p',{className:'question-note',textContent:'Odaberi pojam lijevo, zatim njegov odgovarajući par desno.'},box);const grid=el('div',{className:'grid'},box);
    const rights=shuffle(q.answer.map(p=>p[1]),activeRng),pairs=new Map();let active=null;const left=[],right=[];
    const paint=()=>{left.forEach((b,i)=>{b.textContent=(pairs.has(b)?`${i+1}. `:'')+q.answer[i][0];b.classList.toggle('sel',b===active)});right.forEach((b,j)=>{const i=left.findIndex(l=>pairs.get(l)===b);b.textContent=(i>=0?`${i+1}. `:'')+rights[j]});box.dataset.userAnswer=left.map((l,i)=>`${q.answer[i][0]} – ${pairs.has(l)?rights[right.indexOf(pairs.get(l))]:'nije povezano'}`).join('; ')};
    q.answer.forEach((_,i)=>{left[i]=el('button',{onclick:()=>{active=left[i];paint()}},grid);right[i]=el('button',{onclick:()=>{if(!active)return;pairs.forEach((v,k)=>v===right[i]&&pairs.delete(k));pairs.set(active,right[i]);active=null;paint()}},grid)});paint();
    return()=>{if(pairs.size<left.length)return null;[...left,...right].forEach(b=>b.disabled=true);return left.filter((l,i)=>pairs.get(l)===right[rights.indexOf(q.answer[i][1])]).length/left.length};
  },
  multi(q,box){
    el('p',{className:'question-note',textContent:'Odaberi sve tvrdnje koje su točne. Bodove donosi samo potpuno točan odabir.'},box);
    const grid=el('div',{className:'grid options'},box),selected=new Set();const buttons=q.options.map((o,i)=>{const b=el('button',{textContent:o},grid);b.onclick=()=>{if(selected.has(o)){selected.delete(o);b.classList.remove('sel')}else{selected.add(o);b.classList.add('sel')}};return b});
    return()=>{buttons.forEach(b=>b.disabled=true);const correct=new Set(q.answer),hits=[...selected].filter(x=>correct.has(x)).length,misses=[...selected].filter(x=>!correct.has(x)).length;return Math.max(0,(hits-misses)/correct.size)};
  }
};
function options(box,list,q,render){const grid=el('div',{className:'grid options'},box);let chosen=null;const buttons=list.map(o=>{const b=el('button',{},grid);render(b,o);b.onclick=()=>{chosen=o;buttons.forEach(x=>x.classList.toggle('sel',x===b))};return b});return()=>{const answer=q.answer;buttons.forEach(b=>b.disabled=true);if(chosen===null&&answer===undefined)return null;buttons.forEach((b,i)=>{if(list[i]===answer){b.classList.remove('sel');b.classList.add('correct-answer');b.append(' ✓')}else if(list[i]===chosen){b.classList.remove('sel');b.classList.add('wrong-answer')}});return chosen===null?null:+(chosen===answer)}}
function correctText(q){
  if(q.type==='slider')return `${q.answer.toLocaleString('hr-HR')} ${q.data.unit}`;
  if(q.type==='order')return q.answer.join(' → ');
  if(q.type==='match')return q.answer.map(p=>p.join(' – ')).join('; ');
  if(q.type==='sort')return Object.entries(q.answer).map(([k,v])=>`${k}: ${v.join(', ')}`).join('; ');
  if(q.type==='multi')return q.answer.join('; ');
  if(Array.isArray(q.answer))return q.answer[0];
  if(q.type==='map')return COUNTRIES.find(c=>c.num===String(q.answer).padStart(3,'0'))?.name||q.explain;
  if(q.type==='flags')return COUNTRIES.find(c=>c.a2===q.answer)?.name||q.answer;
  return q.answer;
}
function captureUserAnswer(q,box){
  const countryName=code=>COUNTRIES.find(c=>c.num===String(code).padStart(3,'0'))?.name||String(code||'');
  if(q.type==='map'){const selected=box.dataset.selectedCountry||box.querySelector('select')?.value;return selected?countryName(selected):'Nije odabrano';}
  if(q.type==='flags'){const b=box.querySelector('.grid button.sel');const code=b?.querySelector('img')?.alt?.replace(/^Zastava /,'').toLowerCase();return code?(COUNTRIES.find(c=>c.a2===code)?.name||code):'Nije odabrano';}
  if(q.type==='text'||q.type==='clues'||q.type==='reveal')return box.querySelector('input[type="text"]')?.value?.trim()||'Nije upisan odgovor';
  if(q.type==='slider'){const v=box.querySelector('.numeric-answer')?.value?.trim()||box.querySelector('input[type="range"]')?.value;return v?`${v} ${q.data?.unit||''}`.trim():'Nije odabrano';}
  if(q.type==='order')return [...box.querySelectorAll('.order-card')].map(x=>x.textContent).join(' → ')||'Nije riješeno';
  if(q.type==='sort')return [...box.querySelectorAll('.bin')].map(b=>`${b.dataset.name}: ${[...b.querySelectorAll('button')].map(x=>x.textContent).join(', ')}`).join('; ')||'Nije razvrstano';
  if(q.type==='match')return box.dataset.userAnswer||[...box.querySelectorAll('.grid button')].map(x=>x.textContent).join(' | ')||'Nije povezano';
  if(q.type==='multi')return [...box.querySelectorAll('.grid button.sel')].map(x=>x.textContent).join('; ')||'Nije odabrano';
  const selected=box.querySelector('.grid button.sel');
  return selected?.textContent?.replace(/\s*✓\s*$/,'').trim()||'Nije odabrano';
}
function stopTimer(){if(activeTimer){clearInterval(activeTimer);activeTimer=null}}
function streakCount(){const days=store.get();let n=0,d=dayNo(today());const done=x=>{const r=days[new Date(x*864e5).toISOString().slice(0,10)]||[];return r.length===TOTAL_QUESTIONS&&r.every(v=>(v.accountId||null)===(authUser?.id||null))};if(!done(d))d--;while(done(d)){n++;d--}return n}
function header(results,current=results.length){
  document.getElementById('streak').textContent=`NIZ: ${streakCount()}`;
  paintProfileButton();
  document.getElementById('progress').replaceChildren(...Array.from({length:TOTAL_QUESTIONS},(_,i)=>{const r=results[i];return el('i',{className:r?(r.s>=.999?'ok':r.s>0?'mid':'bad'):i===current?'now':''})}));
}
function showGrade(points){
  document.querySelector('.grade-pop')?.remove();
  const card=el('div',{className:`grade-pop${points>0?' perfect':''}`,role:'status'},document.body);
  el('small',{textContent:points===MAX_SCORE?'ČISTA DESETKA!':points===MAX_QUESTION_SCORE?'DESETKA':points>0?'TOČNO':'BODOVI'},card);el('strong',{textContent:points===MAX_SCORE?points:points>0?`+${bod(points)}`:0},card);
  setTimeout(()=>card.remove(),1800);
}
function lockQuestion(){app.querySelectorAll('button,input').forEach(x=>x.disabled=true)}
// Početak pitanja u pričuvnoj igri pamti se kako ponovno učitavanje ne bi vratilo vrijeme.
function localStart(date,i){
  const key=`${date}:${i}`;let open=null;try{open=JSON.parse(localStorage.getItem('desetka-open'))}catch{}
  if(open?.key!==key){open={key,at:Date.now()};try{localStorage.setItem('desetka-open',JSON.stringify(open))}catch{}}
  return open.at;
}
async function question(date){
  if(playedByAccount(date))return home();
  if(questionEnterHandler){document.removeEventListener('keydown',questionEnterHandler);questionEnterHandler=null;}
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=false;
  stopTimer();let results=currentAttempt(date),i=results.length;
  if(i>=TOTAL_QUESTIONS)return summary(date,results);
  header(results,i);app.replaceChildren();
  el('p',{className:'question-note',textContent:'Učitavanje dnevnog izazova…'},app);
  const loading=app.lastElementChild;
  // Bez veze igra samo gost, na pitanjima iz pričuvne baze; takav rezultat ostaje na uređaju.
  let session=null,start;const local=!authUser&&i>0&&!results.some(r=>r.server);
  if(!local)try{session=await quizCall(date)}catch(error){
    console.warn('DESETKA: poslužitelj kviza nije dostupan.',error);if(!loading.isConnected)return;
    if(authUser||i>0){loading.textContent='Trenutačno nije moguće otvoriti pitanje. Provjeri vezu. Ako je pitanje već otvoreno, vrijeme teče dalje.';el('button',{className:'go',textContent:'POKUŠAJ PONOVNO',onclick:()=>question(date)},app);return}
  }
  if(!loading.isConnected)return;
  let q;
  if(session){
    results=currentAttempt(date);i=results.length;if(session.done)return summary(date,results);
    q=session.question;start=session.start;header(results,i);
  }else{q=dailyQuestions(date)[i];start=localStart(date,i)}
  app.replaceChildren();
  if(typeof raceMount==='function')raceMount(date,app);
  app.style.setProperty('--cat',PLANETS.find(p=>p[0]===sameCat(q.cat))?.[2]||'#32e6dc');
  const top=el('div',{className:'question-top'},app);el('i',{className:'category-icon',innerHTML:iconSVG(sameCat(q.cat))},top);el('div',{className:'question-count',textContent:`PITANJE ${String(i+1).padStart(2,'0')} / ${TOTAL_QUESTIONS}`},top);el('div',{className:'category-tag',textContent:q.cat},top);
  const timerRow=el('div',{className:'timer-row'},app),timer=el('div',{className:'timer'},timerRow),scoreChip=el('div',{className:'score-chip'},timerRow),track=el('div',{className:'timer-track'},timerRow),fill=el('div',{className:'timer-fill'},track);timerRow.setAttribute('aria-live','off');
  el('p',{className:'question-note',textContent:`${session?.expired?'Prethodnom je pitanju vrijeme isteklo (0 bodova). ':''}${session?'':'Nema veze s poslužiteljem, pa ovaj rezultat ostaje samo na uređaju. '}Prvih 10 sekundi točan odgovor vrijedi 10 bodova. Zatim vrijednost pada, najniže do 5.`},app);
  el('h2',{className:'question-title',textContent:q.text},app);const box=el('div',{},app);let grade;
  activeRng=rng(hash(`${date}:${q.id}:answers`));
  try{const renderer=TYPES[q.type];if(typeof renderer!=='function')throw new Error(`Nepoznata vrsta zadatka: ${q.type||'nije navedena'}`);grade=await renderer(q,box);if(typeof grade!=='function')throw new Error('Zadatak nije vratio funkciju za provjeru odgovora.')}catch(err){
    console.error(`DESETKA: tehnička pogreška pri prikazu pitanja ${q.id} (${q.type})`,err);
    box.replaceChildren();el('p',{className:'question-note',textContent:'Ovaj zadatak trenutačno nije moguće prikazati. Nećeš izgubiti bodove zbog tehničke pogreške.'},box);
    const skip=el('button',{className:'go',textContent:'PRESKOČI TEHNIČKI NEISPRAVAN ZADATAK',onclick:()=>{
      stopTimer();const all=store.get();all[date]=[...currentAttempt(date),{accountId:authUser?.id||null,s:1,p:MAX_QUESTION_SCORE,cat:q.cat,seconds:0,timedOut:false,level:q.level,technicalSkip:true,questionId:q.id,questionType:q.type,questionText:q.text,userAnswer:'Tehnički preskočeno zbog tehničke pogreške',correctAnswer:correctText(q),explanation:q.explain,mapCode:q.type==='map'?String(q.answer).padStart(3,'0'):null,mapUserCode:null}];store.set(all);question(date)
    }},app);return
  }
  let submitted=false,finished=false;
  const confirm=el('button',{className:'go confirm-answer',textContent:'POTVRDI ODGOVOR'},app);
  const elapsed=()=>Math.max(0,Math.min(QUESTION_SECONDS,(Date.now()-start)/1000));
  const updateTimer=()=>{
    const used=elapsed(),left=Math.ceil(QUESTION_SECONDS-used);
    timer.textContent=`VRIJEME: ${left} s`;scoreChip.textContent=`VRIJEDNOST PITANJA: ${bod(pointsAt(used))} / ${MAX_QUESTION_SCORE} BODOVA`;
    fill.style.width=`${(1-used/QUESTION_SECONDS)*100}%`;timerRow.dataset.phase=left>=25?'full':left>=10?'falling':left>=5?'low':'last';
    if(used>=QUESTION_SECONDS)submit(true);
  };
  // Prekid veze ne zaustavlja vrijeme: isti se odgovor šalje ponovno, a poslužitelj ga prima samo jednom.
  const send=async answer=>{
    for(;;)try{return (await quizCall(date,i,answer)).records[i]}catch(error){
      console.warn(error);if(!box.isConnected)return null;
      const note=el('p',{className:'question-note',role:'alert',textContent:'Odgovor nije poslan. Vrijeme i dalje teče.'},app),again=el('button',{className:'go',textContent:'POŠALJI PONOVNO'},app);
      again.focus();await new Promise(done=>again.onclick=done);note.remove();again.remove();
    }
  };
  const submit=async timedOut=>{
    if(submitted)return;
    const seconds=elapsed(),userAnswer=captureUserAnswer(q,box);let record;
    if(session){
      if(!timedOut&&!box.querySelector('.grid button.sel')&&!box.querySelector('input[type="text"]')?.value.trim()){confirm.textContent='Najprije dovrši odgovor';return}
      submitted=true;stopTimer();lockQuestion();confirm.textContent='ŠALJEM ODGOVOR…';
      record=await send(timedOut?null:userAnswer);if(!record||!box.isConnected)return;
      q.answer=record.correctAnswer;q.explain=record.explanation;grade();
    }else{
      let s=grade();if(s===null&&!timedOut){confirm.textContent='Najprije dovrši odgovor';return}
      submitted=true;stopTimer();s=timedOut?0:+Math.max(0,Math.min(1,s)).toFixed(3);
      record={accountId:null,s,p:s>=.999?pointsAt(seconds):0,cat:q.cat,seconds:+seconds.toFixed(2),timedOut:!!timedOut,level:q.level,questionId:q.id,questionType:q.type,questionText:q.text,userAnswer,correctAnswer:correctText(q),explanation:q.explain,mapCode:q.type==='map'?String(q.answer).padStart(3,'0'):null,mapUserCode:q.type==='map'?(box.dataset.selectedCountry||null):null};
      const all=store.get();all[date]=[...currentAttempt(date),record];store.set(all);
    }
    finished=true;const points=Number(record.p),done=currentAttempt(date);header(done,done.length);showGrade(points);
    if(typeof raceRefresh==='function')raceRefresh();
    lockQuestion();confirm.remove();const scoreTone=points?'score-blue':record.s>0?'score-orange':'score-red';const f=el('div',{className:`feedback ${points?'ok':record.s>0?'mid':'bad'} ${scoreTone}`},app);
    el('h3',{textContent:record.timedOut?'VRIJEME JE ISTEKLO':points?'TOČNO!':record.s>0?'DJELOMIČNO TOČNO':'NETOČNO'},f);
    el('p',{textContent:`${points?'+':''}${bod(points)} / ${MAX_QUESTION_SCORE} BODOVA  •  ${bod(record.seconds)} s`},f);
    el('p',{textContent:`Tvoj odgovor: ${record.userAnswer}`},f);
    if(record.correctAnswer)el('p',{textContent:`${answerLabel(record)}: ${record.correctAnswer}`},f);
    el('p',{textContent:q.explain},f);
    el('button',{className:'go next-question',textContent:i<TOTAL_QUESTIONS-1?'SLJEDEĆE PITANJE':'PRIKAŽI REZULTAT',onclick:()=>question(date)},app);
    el('p',{className:'question-note',textContent:'Pritisni gumb ili ENTER kada želiš nastaviti.'},app);
  };
  questionEnterHandler=(event)=>{
    if(!box.isConnected)return;
    if(event.key!=='Enter'||event.repeat||!app.contains(event.target))return;
    const target=event.target;
    if(submitted){if(target.closest('button')&&!finished)return;event.preventDefault();event.stopPropagation();if(finished)question(date);return;}
    const focusedButton=target.closest('button');
    if(focusedButton&&!focusedButton.matches('.grid button,.confirm-answer'))return;
    event.preventDefault();event.stopPropagation();submit(false);
  };
  document.addEventListener('keydown',questionEnterHandler);
  confirm.onclick=()=>submit(false);activeTimer=setInterval(updateTimer,200);updateTimer();
}
// Priznata varijanta (npr. „UK“) prikazuje se uz službeni naziv.
const answerLabel=r=>Number(r.s)>=.999&&norm(r.userAnswer)!==norm(r.correctAnswer)?'Priznati odgovor':'Točan odgovor';
// Jedna provjera u isto vrijeme: povezuje pokušaje gosta s računom i preuzima današnje stanje iz Supabasea.
let syncJob=null,syncKey='';
function syncAttempts(date=today()){
  if(!authClient||!authUser)return Promise.resolve(true);
  const userId=authUser.id,key=`${userId}:${date}`;
  if(syncJob&&syncKey===key)return syncJob;
  syncKey=key;
  return syncJob=runSync(userId,date).catch(error=>{console.warn('DESETKA: provjera pokušaja nije uspjela.',error);return false}).finally(()=>{if(syncKey===key)syncJob=null});
}
function putAttempt(date,records){const all=store.get();all[date]=records;store.set(all)}
async function runSync(userId,date){
  let guest=null;try{guest=localStorage.getItem(guestKey)}catch{}
  const sync=await authClient.rpc('quiz_sync',{p_guest:guest});if(sync.error)throw sync.error;
  const {data,error}=await authClient.from('daily_attempts').select('results').eq('user_id',userId).eq('challenge_date',date).maybeSingle();if(error)throw error;
  if(authUser?.id!==userId)return false;
  const own=records=>records.map(r=>({...r,accountId:userId})),local=store.get();
  for(const day of sync.data.claimed)if(Array.isArray(local[day]))putAttempt(day,own(local[day]));
  const records=data?.results||sync.data.today;if(records)putAttempt(date,own(records));
  return true;
}
async function fetchCloudAttempts(){
  if(!authClient||!authUser)return {data:[],error:'not-authenticated'};
  const {data,error}=await authClient.from('daily_attempts').select('id,challenge_date,total_score,total_questions,correct_count,partial_count,incorrect_count,accuracy_percent,best_answer_streak,average_seconds,results,completed_at').eq('user_id',authUser.id).order('challenge_date',{ascending:false});
  return {data:data||[],error:error?.message||null};
}
const squares=code=>[...code].map(c=>({2:'🟦',1:'🟪',0:'🟥'}[c])).join('');
function renderLocalStats(container){
  const data=store.get(),days=Object.entries(data).filter(([,r])=>Array.isArray(r)&&r.length===TOTAL_QUESTIONS&&r.every(v=>!v.accountId));
  const scores=days.map(([d,r])=>({date:d,score:sumPoints(r),correct:r.filter(x=>x.s>=.999).length})).sort((a,b)=>b.date.localeCompare(a.date));
  if(!scores.length){el('p',{className:'question-note',textContent:EMPTY_STATS},container);return}
  const total=scores.reduce((a,x)=>a+x.score,0),avg=total/scores.length,best=scores.length?Math.max(...scores.map(x=>x.score)):0;
  const grid=el('div',{className:'result-grid profile-stats-grid'},container);[[scores.length,'RIJEŠENIH DANA','purple'],[bod(avg),'PROSJEK BODOVA','cyan'],[bod(best),'NAJBOLJI REZULTAT','orange'],[scores.reduce((a,x)=>a+x.correct,0),'TOČNIH ODGOVORA','blue'],[scores.filter(x=>x.correct===TOTAL_QUESTIONS).length,'IZAZOVA 10/10 TOČNO','blue'],[scores.filter(x=>x.score===MAX_SCORE).length,'ČISTIH DESETKI (100)','orange']].forEach(([v,l,tone])=>{const c=el('div',{className:`result-card stat-${tone}`},grid);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  el('h3',{className:'section-heading',textContent:'POSLJEDNJI REZULTATI'},container);
  
  scores.slice(0,10).forEach(x=>{const r=el('div',{className:'result-row history-row'},container);el('span',{textContent:new Date(x.date+'T12:00:00').toLocaleDateString('hr-HR')},r);el('strong',{textContent:`${bod(x.score)} / ${MAX_SCORE} bodova · ${x.correct}/10 točnih`},r)});
  const answered=scores.length*TOTAL_QUESTIONS,correct=scores.reduce((a,x)=>a+x.correct,0);
  el('p',{textContent:`Odgovorenih pitanja: ${answered} | Točnih: ${correct} | Uspješnost: ${Math.round(100*correct/answered)} %`},container);
}
const EMPTY_STATS='Još nemaš dovoljno odigranih igara. Odigraj dnevni izazov i ovdje će se pojaviti tvoja statistika!';
// Padajuća statistika: sadržaj se učitava samo pri prvom otvaranju.
function statsDropdown(parent,load){
  const button=el('button',{type:'button',className:'go stats-toggle'},parent);button.setAttribute('aria-expanded','false');
  el('span',{textContent:'MOJA STATISTIKA'},button);
  const panel=el('div',{className:'stats-panel'},parent),inner=el('div',{},panel);panel.inert=true;
  let loaded=false;
  button.onclick=()=>{
    const open=button.getAttribute('aria-expanded')!=='true';
    button.setAttribute('aria-expanded',String(open));panel.classList.toggle('open',open);panel.inert=!open;
    if(open&&!loaded){loaded=true;load(inner,()=>{loaded=false})}
  };
}
function showLogin(){
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;
  stopTimer();const profile=getProfile();app.replaceChildren();
  el('p',{className:'eyebrow',textContent:'IGRAČKI RAČUN · DESETKA'},app);
  if(authUser){
    const shell=el('section',{className:'profile-shell'},app),hero=el('div',{className:'profile-hero'},shell),identity=el('div',{className:'profile-identity'},hero);
    const nameBlock=el('div',{className:'profile-name-block'},identity);el('span',{className:'profile-kicker',textContent:'IGRAČKI IDENTITET'},nameBlock);el('h2',{textContent:'MOJ PROFIL'},nameBlock);el('p',{className:'profile-email',textContent:authUser.email||''},nameBlock);
    const created=profile?.created_at?new Date(profile.created_at).toLocaleDateString('hr-HR'):'—';el('span',{className:'profile-since',textContent:`ČLAN OD ${created}`},hero);
    el('h3',{className:'section-heading',textContent:'ODABERI SVOJ AVATAR'},shell);
    const picker=el('div',{className:'avatar-picker',role:'group','aria-label':'Odabir avatara'},shell);
    AVATARS.filter(a=>a.img||a.id==='bolt').forEach(a=>{const b=el('button',{type:'button',className:`avatar-choice tone-${a.tone}${a.id===(profile?.avatar_id||'bolt')?' selected':''}`,title:a.name,'aria-label':`Odaberi avatar ${a.name}`,onclick:()=>saveAvatar(a.id)},picker);const icon=el('span',{className:'avatar-symbol',textContent:a.symbol},b);if(a.img)el('img',{src:`avatars/${a.id}.svg`,alt:''},icon);el('small',{textContent:a.name},b)});
    el('h3',{className:'section-heading',textContent:'POSTAVKE PROFILA'},shell);
    const nickname=el('input',{type:'text',maxLength:20,placeholder:'Tvoj nadimak',value:profile?.nickname||''},shell);
    el('button',{className:'go',textContent:'SPREMI NADIMAK',onclick:async()=>{
      const value=nickname.value.trim();if(value.length<2||value.length>20){nickname.setCustomValidity('Nadimak mora imati 2–20 znakova.');nickname.reportValidity();return}nickname.setCustomValidity('');
      const {error}=await authClient.from('profiles').upsert({id:authUser.id,nickname:value,avatar_id:profile?.avatar_id||'bolt'},{onConflict:'id'});
      if(error?.code==='23505'){nickname.setCustomValidity('Ovaj nadimak već koristi drugi igrač. Odaberi neki drugi.');nickname.reportValidity();return}
      if(error){alert('Promjene profila trenutačno nije moguće spremiti. Pokušaj ponovno.');return}
      setProfile({...profile,nickname:value,email:authUser.email});showLogin();
    }},shell);
    el('button',{className:'secondary profile-logout',textContent:'ODJAVA',onclick:async()=>{const {error}=await authClient.auth.signOut();if(error){alert('Odjava nije uspjela: '+error.message);return}leaveAccount()}},shell);
  }else{
    el('h2',{textContent:'PRIJAVA / IZRADA RAČUNA'},app);
    if(!authClient){el('p',{className:'question-note',textContent:'Prijava trenutačno nije dostupna. Pokušaj ponovno kasnije.'},app)}
    el('p',{className:'hero-copy',textContent:'Prijavi se e-mail adresom i lozinkom ili izradi novi račun. Tvoj igrački identitet bit će dostupan na svim uređajima.'},app);
    const email=el('input',{type:'email',required:true,autocomplete:'email',placeholder:'E-mail adresa'},app);
    const password=el('input',{type:'password',required:true,minLength:6,autocomplete:'current-password',placeholder:'Lozinka (najmanje 6 znakova)'},app);
    const nickname=el('input',{type:'text',maxLength:20,autocomplete:'nickname',placeholder:'Nadimak (samo za novi račun)'},app);
    const message=el('p',{className:'question-note auth-message'},app);
    el('button',{className:'go',textContent:'PRIJAVI SE',disabled:!authClient,onclick:async()=>{
      if(!email.reportValidity()||!password.reportValidity())return;
      message.textContent='Prijava u tijeku…';
      const {data,error}=await authClient.auth.signInWithPassword({email:email.value.trim(),password:password.value});
      if(error){message.textContent='Prijava nije uspjela: '+error.message;return}
      await loadAuthProfile(data.user);home();
    }},app);
    el('button',{className:'secondary',textContent:'IZRADI NOVI RAČUN',disabled:!authClient,onclick:async()=>{
      if(!email.reportValidity()||!password.reportValidity())return;
      const name=nickname.value.trim();if(name.length<2||name.length>20){nickname.setCustomValidity('Nadimak mora imati 2–20 znakova.');nickname.reportValidity();return}nickname.setCustomValidity('');
      message.textContent='Izrada računa u tijeku…';const avatarId=chooseAvatar();
      if((await authClient.rpc('nickname_free',{p_name:name})).data===false){nickname.setCustomValidity('Ovaj nadimak već koristi drugi igrač. Odaberi neki drugi.');nickname.reportValidity();return}
      const {data,error}=await authClient.auth.signUp({email:email.value.trim(),password:password.value,options:{data:{nickname:name,avatar_id:avatarId}}});
      if(error){message.textContent='Registracija nije uspjela: '+error.message;return}
      if(data.session){await loadAuthProfile(data.user);const {error:saveError}=await authClient.from('profiles').upsert({id:data.user.id,nickname:name,avatar_id:avatarId},{onConflict:'id'});if(saveError)message.textContent='Račun je izrađen, ali profil trenutačno nije moguće dovršiti. Pokušaj ponovno.';else home()}
      else message.textContent='Račun je izrađen. Provjeri e-mail i potvrdi adresu, zatim se prijavi.';
    }},app);
    el('p',{className:'question-note legal-note',innerHTML:'Za izradu računa moraš imati najmanje 16 godina; mlađima ga izrađuje roditelj ili skrbnik. Prije toga pročitaj <a href="uvjeti-koristenja/">Uvjete korištenja</a> i <a href="privatnost/">Politiku privatnosti</a>.'},app);
    el('button',{className:'secondary',textContent:'ZABORAVLJENA LOZINKA?',disabled:!authClient,onclick:async()=>{
      if(!email.reportValidity())return;const {error}=await authClient.auth.resetPasswordForEmail(email.value.trim());
      message.textContent=error?'Poveznicu trenutačno nije moguće poslati. Pokušaj ponovno.':'Ako račun postoji, poslana je poruka za promjenu lozinke. Ako je ne vidiš, pogledaj i neželjenu poštu (spam).';
    }},app);

  }
    if(!authUser)statsDropdown(app,renderLocalStats);
  el('button',{className:'secondary',textContent:'NAZAD NA POČETNU',onclick:home},app);
}
async function saveAvatar(avatarId){
  if(!authUser||!AVATARS.some(a=>a.id===avatarId))return;
  const {error}=await authClient.from('profiles').upsert({id:authUser.id,nickname:getProfile()?.nickname||authUser.email?.split('@')[0]||'IGRAČ',avatar_id:avatarId},{onConflict:'id'});
  if(error){alert('Promjena avatara nije uspjela: '+error.message);return}
  setProfile({...getProfile(),avatar_id:avatarId});showLogin();
}

async function summary(date,results){
  if(questionEnterHandler){document.removeEventListener('keydown',questionEnterHandler);questionEnterHandler=null;}
  if(authUser&&typeof celebrateTitles==='function')celebrateTitles().catch(console.warn);
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;
  stopTimer();header(results,TOTAL_QUESTIONS);const total=sumPoints(results),code=results.map(r=>r.s>=.999?2:r.s>0?1:0).join('');
  const avgTime=results.length?results.reduce((a,r)=>a+r.seconds,0)/results.length:0,correct=results.filter(r=>r.s>=.999).length,partial=results.filter(r=>r.s>0&&r.s<.999).length,wrong=results.length-correct-partial;
  const grouped={};results.forEach(r=>{const g=grouped[r.cat]||(grouped[r.cat]={sum:0,n:0});g.sum+=r.s;g.n++});
  const categories=Object.entries(grouped).map(([name,v])=>({name,rate:v.sum/v.n})).sort((a,b)=>b.rate-a.rate),best=categories[0],weak=categories[categories.length-1];
  const all=Object.values(store.get()).filter(r=>r.length===TOTAL_QUESTIONS&&r.every(v=>(v.accountId||null)===(authUser?.id||null))),avgScore=Math.round(all.reduce((a,r)=>a+sumPoints(r),0)/(all.length||1)*100)/100,difference=Math.round((total-avgScore)*100)/100;
  const url=`${location.href.split('#')[0]}#r=${date}.${total.toFixed(2).replace('.',',')}.${code}`,perfect=total===MAX_SCORE,score=`${bod(total)} / ${MAX_SCORE}${perfect?' – ČISTA DESETKA!':''}`,message=`DESETKA ${date}\n${squares(code)}\nREZULTAT: ${score}\nTOČNOST: ${correct}/${TOTAL_QUESTIONS}\n${url}`;
  app.replaceChildren();if(typeof raceFinal==='function')raceFinal(date);el('p',{className:'eyebrow',textContent:'DNEVNI IZAZOV ZAVRŠEN'},app);el('h2',{textContent:'TVOJ REZULTAT'},app);const scoreHero=el('div',{className:`score-hero${perfect?' perfect':''}`},app);el('div',{className:'big',textContent:score},scoreHero);if(perfect)showGrade(total);el('div',{className:'score-symbols',textContent:squares(code)},scoreHero);
  const stats=el('div',{className:'result-grid'},app);
  [[`${correct}/${TOTAL_QUESTIONS}`,'TOČNOST'],[partial,'DJELOMIČNO'],[wrong,'NETOČNO'],[`${avgTime.toFixed(1).replace('.',',')} s`,'PROSJEČNO VRIJEME']].forEach(([v,l])=>{const c=el('div',{className:'result-card'},stats);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  const details=el('div',{},app);[["Najbolja kategorija",best?.name||'—'],["Kategorija za napredak",weak?.name||'—'],["Tvoj prosjek svih riješenih dana",`${bod(avgScore)} bodova`],["Razlika prema tvom prosjeku",`${difference>=0?'+':''}${bod(difference)} bodova`],["Riješenih dnevnih izazova",String(all.length)]].forEach(([k,v])=>{const r=el('div',{className:'result-row'},details);el('span',{textContent:k},r);el('strong',{textContent:v},r)});
  if(categories.length){el('h3',{textContent:'USPJEŠNOST PO KATEGORIJAMA'},app);const bars=el('div',{className:'category-bars'},app);categories.forEach(c=>{const row=el('div',{className:'category-line'},bars);el('span',{textContent:c.name},row);const track=el('i',{},row);const fill=el('b',{},track);fill.style.width=`${Math.round(c.rate*100)}%`;el('strong',{textContent:`${Math.round(c.rate*100)}%`},row)})}
  el('h3',{className:'review-heading',textContent:'PREGLED PITANJA I TOČNIH ODGOVORA'},app);
  const review=el('div',{className:'answer-review'},app);
  for(let i=0;i<results.length;i++){
    const r=results[i],status=r.s>=.999?'TOČNO':r.s>0?'DJELOMIČNO TOČNO':r.timedOut&&(!r.userAnswer||r.userAnswer==='Nije odabrano'||r.userAnswer==='Nije upisan odgovor'||r.userAnswer==='Nije odgovoreno')?'NEODGOVORENO':'NETOČNO';
    const card=el('article',{className:`answer-review-card ${r.s>=.999?'review-correct':r.s>0?'review-partial':status==='NEODGOVORENO'?'review-unanswered':'review-wrong'}`},review);
    const head=el('div',{className:'answer-review-top'},card);el('strong',{textContent:`PITANJE ${String(i+1).padStart(2,'0')} · ${r.cat||'Opće znanje'}`},head);el('span',{className:'review-points',textContent:`${bod(r.p||0)} / ${MAX_QUESTION_SCORE} BODOVA`},head);
    el('p',{className:'review-question',textContent:r.questionText||'Tekst pitanja nije spremljen za ovaj raniji rezultat.'},card);
    const your=el('p',{className:'review-line'},card);el('b',{textContent:'Tvoj odgovor: '},your);your.append(document.createTextNode(r.userAnswer||'Podatak nije spremljen u ranijem pokušaju.'));
    const correct=el('p',{className:'review-line'},card);el('b',{textContent:`${answerLabel(r)}: `},correct);correct.append(document.createTextNode(r.correctAnswer||'Točan odgovor nije spremljen za ovaj raniji pokušaj.'));
    const statusLine=el('p',{className:'review-status',textContent:status},card);
    if(r.explanation)el('p',{className:'review-explanation',textContent:r.explanation},card);
    if(r.questionType==='map'&&r.mapCode){
      const mapBox=el('div',{className:'review-map-wrap'},card);
      try{const reveal=await worldMap(mapBox,()=>{});reveal(r.mapCode,r.mapUserCode||'');}catch(e){el('p',{className:'question-note',textContent:'Karta za pregled trenutačno nije dostupna.'},mapBox)}
      el('p',{className:'question-note',textContent:'Plavo označava točnu državu, a prigušena crvena tvoj pogrešan odabir.'},card);
    }
  }
  const share=el('button',{className:'go',textContent:'PODIJELI REZULTAT'},app);share.onclick=async()=>{try{if(navigator.share)await navigator.share({text:message});else{await navigator.clipboard.writeText(message);share.textContent='REZULTAT JE KOPIRAN'}}catch{el('p',{textContent:message},app)}};
  el('button',{className:'secondary',textContent:'NATRAG NA POČETNU',onclick:home},app);
}
function home(check=true){
  if(questionEnterHandler){document.removeEventListener('keydown',questionEnterHandler);questionEnterHandler=null;}
  document.body.classList.add('home-mode');app.classList.add('home-screen');document.getElementById('progress').hidden=true;
  stopTimer();const date=today(),results=currentAttempt(date);header(results,results.length);app.replaceChildren();
  const friend=location.hash.match(/^#r=(\d{4}-\d\d-\d\d)\.(\d{1,4}(?:,\d\d)?)\.([012]{10})$/);
  if(friend)el('p',{className:'question-note',textContent:`Prijatelj je ${friend[1]} osvojio ${friend[2].includes(',')?friend[2]:bod([...friend[3]].filter(x=>x==='2').length*MAX_QUESTION_SCORE)} / ${MAX_SCORE} bodova ${squares(friend[3])}. Možeš li bolje?`},app);
  el('p',{className:'eyebrow',textContent:'DNEVNI ARKADNI IZAZOV'},app);
  el('h1',{className:'hero-title',innerHTML:'DOBRODOŠAO U <em>DESETKU</em>'},app);
  const profile=getProfile();
  const welcome=profile?'Dobrodošao natrag!':'Spreman za izazov?';
  el('p',{className:'hero-copy',textContent:`${welcome} Deset pitanja. Jedan izazov. Tvoja prilika za rekord. Imaš 35 sekundi za svako pitanje — razmišljaj brzo, odgovaraj precizno i osvoji što više bodova. Današnji izazov jednak je za sve. Pokaži što znaš i zauzmi svoje mjesto na vrhu!`},app);
  const tiles=el('div',{className:'hero-grid'},app);
  [[10,'PITANJA'],['00:35','PO PITANJU'],[MAX_SCORE,'MAKS. BODOVA']].forEach(([v,l])=>{const c=el('div',{className:'stat-tile'},tiles);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  const done=results.length>=TOTAL_QUESTIONS;
  if(playedByAccount(date)){
    el('button',{className:'go',textContent:'PRIJAVI SE',onclick:showLogin},app);
    el('p',{className:'question-note',textContent:'Današnji izazov na ovom je uređaju već igran s računom. Prijavi se za nastavak ili rezultat, a novi izazov stiže u ponoć.'},app);return;
  }
  const startButton=el('button',{className:'go',textContent:done?'POGLEDAJ DANAŠNJI REZULTAT':results.length?`NASTAVI IZAZOV (${results.length}/10)`:'UBACI ŽETON • ZAPOČNI',disabled:!!authUser&&!done&&check,onclick:()=>done?summary(date,results):question(date)},app);
  if(done)el('p',{className:'question-note',textContent:'Današnji pokušaj je iskorišten. Novi izazov stiže u ponoć.'},app);else el('p',{className:'question-note',textContent:'Dnevni set pitanja isti je za sve igrače.'},app);
  if(authUser&&check)syncAttempts(date).then(()=>{if(startButton.isConnected)home(false)});
}
function newPassword(){
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;app.replaceChildren();
  el('p',{className:'eyebrow',textContent:'IGRAČKI RAČUN · DESETKA'},app);el('h2',{textContent:'NOVA LOZINKA'},app);
  el('p',{className:'hero-copy',textContent:`Upiši novu lozinku za račun ${authUser.email}.`},app);
  const password=el('input',{type:'password',required:true,minLength:6,autocomplete:'new-password',placeholder:'Nova lozinka (najmanje 6 znakova)',ariaLabel:'Nova lozinka'},app);
  const message=el('p',{className:'question-note auth-message',role:'status'},app);
  const save=el('button',{className:'go',textContent:'SPREMI LOZINKU',onclick:async()=>{
    if(!password.reportValidity())return;
    save.disabled=true;message.textContent='Spremanje…';
    const {error}=await authClient.auth.updateUser({password:password.value}).catch(error=>({error}));
    if(error){save.disabled=false;message.textContent=error.code==='same_password'?'Nova lozinka mora se razlikovati od stare.':error.code==='weak_password'?'Lozinka je preslaba. Odaberi dulju ili složeniju.':'Lozinku trenutačno nije moguće spremiti. Pokušaj ponovno ili zatraži novu poveznicu.';return}
    password.remove();save.remove();message.textContent='Lozinka je promijenjena. Prijavljen si i možeš nastaviti igrati.';
    el('button',{className:'go',textContent:'NASTAVI',onclick:()=>home()},app);
  }},app);
}
async function initializeAuth(){
  if(!authClient){home();return}
  try{
    const {data,error}=await authClient.auth.getSession();if(error)throw error;
    await loadAuthProfile(data.session?.user||null);
    authClient.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'&&authUser)return leaveAccount();setTimeout(()=>{const before=authUser?.id;loadAuthProfile(session?.user||null).then(()=>{paintProfileButton();if(before!==authUser?.id&&(app.classList.contains('home-screen')||app.querySelector('.timer-row')))home()});},0)});
  }catch(error){console.warn('DESETKA: inicijalizacija prijave nije uspjela.',error)}
  if(recoveryLink&&authUser)return newPassword();
  home();
  if(recoveryLink||brokenLink){
    history.replaceState(null,'',location.pathname);
    if(!authUser){showLogin();const message=app.querySelector('.auth-message');if(message)message.textContent='Poveznica je istekla ili je već iskorištena. Upiši e-mail i odaberi „ZABORAVLJENA LOZINKA?” za novu.'}
  }
}
initializeAuth();

// Kad prođe ponoć (Europe/Zagreb), otvorena početna sama prikazuje novi izazov.
let shownDay=today();
const newDayCheck=()=>{if(today()!==shownDay&&app.classList.contains('home-screen')){shownDay=today();home()}};
setInterval(newDayCheck,15000);document.addEventListener('visibilitychange',newDayCheck);
