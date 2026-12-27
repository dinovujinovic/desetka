/* DESETKA – dnevni izazov, deset pitanja, mjerač vremena i bodovanje. */
const app=document.getElementById('app');
const TOTAL_QUESTIONS=10, QUESTION_SECONDS=35, MAX_SCORE=1000, MAX_QUESTION_SCORE=100;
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
try{
  const cfg=window.DESETKA_CONFIG||{};
  if(window.supabase?.createClient && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY){
    authClient=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  }
}catch(error){console.warn('DESETKA: Supabase Auth nije inicijaliziran.',error)}
const getProfile=()=>currentProfile||(()=>{try{return JSON.parse(localStorage.getItem(profileKey))||null}catch{return null}})();
function setProfile(profile){currentProfile=profile||null;if(profile)localStorage.setItem(profileKey,JSON.stringify(profile));paintProfileButton()}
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

// Jednokratna prilagodba ranijih rezultata sa starog maksimuma 1300 na novi maksimum 1000.
(function migrateLegacyScores(){try{if(localStorage.getItem('desetka-score-v2'))return;const data=store.get();for(const records of Object.values(data)){if(Array.isArray(records))for(const record of records)if(record&&Number.isFinite(record.p))record.p=Math.min(100,Math.round(record.p*100/130));}store.set(data);localStorage.setItem('desetka-score-v2','1')}catch(error){console.warn('Migracija rezultata nije uspjela:',error)}})();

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
let remoteDailyCache=new Map();
async function loadDailyQuestions(date){
  if(remoteDailyCache.has(date)) return remoteDailyCache.get(date);
  const cfg=window.DESETKA_CONFIG||{};
  const configured=cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes('YOUR_PROJECT') && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes('YOUR_');
  if(configured){
    try{
      const endpoint=`${cfg.SUPABASE_URL.replace(/\/$/,'')}/functions/v1/${cfg.DAILY_FUNCTION||'generate-daily'}?date=${encodeURIComponent(date)}`;
      const response=await fetch(endpoint,{headers:{apikey:cfg.SUPABASE_ANON_KEY,Authorization:`Bearer ${cfg.SUPABASE_ANON_KEY}`}});
      if(!response.ok) throw new Error(`Dnevni izazov: HTTP ${response.status}`);
      const payload=await response.json();
      if(payload.ready && Array.isArray(payload.questions) && payload.questions.length===TOTAL_QUESTIONS && payload.questions.every(isValidQuestion)){ 
        const questions=payload.questions;remoteDailyCache.set(date,questions);return questions;
      }
      console.warn('DESETKA: udaljeni dnevni izazov još nije objavljen; koristi se pričuvna baza.');
    }catch(error){console.warn('DESETKA: dohvat udaljenog izazova nije uspio; koristi se pričuvna baza.',error)}
  }
  const fallback=dailyQuestions(date);remoteDailyCache.set(date,fallback);return fallback;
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
  choice(q,box){return options(box,shuffle(q.options,activeRng),q.answer,(b,o)=>b.textContent=o)},
  flags(q,box){
    const others=shuffle(COUNTRIES.filter(c=>c.a2!==q.answer),rng(hash(q.id))).slice(0,3).map(c=>c.a2);
    return options(box,shuffle([q.answer,...others],activeRng),q.answer,(b,a2)=>{const img=el('img',{src:`https://flagcdn.com/w320/${a2}.png`,alt:`Zastava ${a2.toUpperCase()}`,loading:'lazy'},b);img.onerror=()=>{img.remove();b.textContent=`Zastava ${a2.toUpperCase()}`}});
  },
  async shape(q,box){
    const others=shuffle(COUNTRIES.filter(c=>c.name!==q.answer),rng(hash(q.id))).slice(0,3).map(c=>c.name);
    try{await countryShape(box,q.data.num)}catch(error){console.warn('DESETKA: oblik države nije dostupan; prikazuje se tekstualna zamjena.',error);el('p',{className:'question-note',textContent:'Geografski oblik trenutačno nije dostupan. Odaberi točan naziv države.'},box)}
    return options(box,shuffle([q.answer,...others],activeRng),q.answer,(b,o)=>b.textContent=o)
  },
  text(q,box){
    const input=el('input',{type:'text',placeholder:'Upiši odgovor…',autocomplete:'off',spellcheck:false},box);
    return()=>{if(!input.value.trim())return null;input.disabled=true;const accepted=(Array.isArray(q.answer)?q.answer:[q.answer]).some(a=>norm(a)===norm(input.value));return +accepted};
  },
  clues(q,box){
    const list=el('ol',{},box);let n=0;const more=el('button',{className:'secondary',textContent:'Prikaži sljedeći trag'},box);
    const show=()=>{if(n<q.data.length)el('li',{textContent:q.data[n++]},list);more.disabled=n===q.data.length};show();more.onclick=show;
    const grade=TYPES.text(q,box);return()=>{const r=grade();return r===null?null:r*Math.max(.4,1-.2*(n-1))};
  },
  reveal(q,box){
    const pic=el('div',{className:'reveal',textContent:q.data.emoji},box),tiles=el('div',{className:'tiles'},pic);
    const all=Array.from({length:16},()=>el('b',{},tiles));const order=shuffle(all,activeRng);let opened=0;
    const open=()=>{if(opened<16)order[opened++].style.opacity=0};open();open();
    const more=el('button',{className:'secondary',textContent:'Otvori pločicu'},box);more.onclick=open;
    const grade=TYPES.text(q,box);return()=>{const r=grade();if(r===null)return null;tiles.remove();more.disabled=true;return r*Math.max(.3,1-.05*(opened-2))};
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
    el('p',{className:'question-note',textContent:'Odaberi sve tvrdnje koje su točne. Svaki točan odabir donosi dio bodova, a pogrešan odabir umanjuje rezultat.'},box);
    const grid=el('div',{className:'grid'},box),selected=new Set();const buttons=q.options.map((o,i)=>{const b=el('button',{textContent:o},grid);b.onclick=()=>{if(selected.has(o)){selected.delete(o);b.classList.remove('sel')}else{selected.add(o);b.classList.add('sel')}};return b});
    return()=>{buttons.forEach(b=>b.disabled=true);const correct=new Set(q.answer),hits=[...selected].filter(x=>correct.has(x)).length,misses=[...selected].filter(x=>!correct.has(x)).length;return Math.max(0,(hits-misses)/correct.size)};
  }
};
function options(box,list,answer,render){const grid=el('div',{className:'grid'},box);let chosen=null;const buttons=list.map(o=>{const b=el('button',{},grid);render(b,o);b.onclick=()=>{chosen=o;buttons.forEach(x=>x.classList.toggle('sel',x===b))};return b});return()=>{if(chosen===null)return null;buttons.forEach((b,i)=>{b.disabled=true;if(list[i]===answer){b.classList.remove('sel');b.classList.add('correct-answer');b.append(' ✓')}else if(list[i]===chosen){b.classList.remove('sel');b.classList.add('wrong-answer')}});return +(chosen===answer)}}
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
function scoreTimeFactor(seconds){
  // Prvih 10 sekundi nema vremenskog odbitka; nakon toga bodovi padaju postupno.
  const pointsAt=[[0,100],[10,100],[15,90],[20,75],[25,55],[30,30],[35,0]];
  const t=Math.max(0,Math.min(35,seconds));
  for(let i=1;i<pointsAt.length;i++){
    const [t1,p1]=pointsAt[i-1],[t2,p2]=pointsAt[i];
    if(t<=t2)return (p1+(p2-p1)*(t-t1)/(t2-t1))/100;
  }
  return .3;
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
  const card=el('div',{className:`grade-pop${points>=100?' perfect':''}`,role:'status'},document.body);
  el('small',{textContent:points>=100?'10 DESETKA':'OCJENA'},card);el('strong',{textContent:(points/10).toFixed(1).replace('.',',')},card);
  setTimeout(()=>card.remove(),1800);
}
function lockQuestion(){app.querySelectorAll('button,input').forEach(x=>x.disabled=true)}
async function question(date){
  if(questionEnterHandler){document.removeEventListener('keydown',questionEnterHandler);questionEnterHandler=null;}
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=false;
  stopTimer();const results=currentAttempt(date),i=results.length;
  if(i>=TOTAL_QUESTIONS)return summary(date,results);
  header(results,i);app.replaceChildren();
  el('p',{className:'question-note',textContent:'Učitavanje dnevnog izazova…'},app);
  const loading=app.lastElementChild;
  if(authUser&&(i===0||checkedKey!==`${authUser.id}:${date}`)){
    const ok=await syncAttempts(date);if(!loading.isConnected)return;
    if(!ok){loading.textContent='Trenutačno nije moguće provjeriti jesi li već igrao. Provjeri vezu.';el('button',{className:'go',textContent:'POKUŠAJ PONOVNO',onclick:()=>question(date)},app);return}
    if(currentAttempt(date).length!==i)return question(date);
  }
  let qs;try{qs=await loadDailyQuestions(date)}catch(error){console.error(error);qs=dailyQuestions(date)}
  if(!loading.isConnected)return;
  const q=qs[i];app.replaceChildren();
  if(typeof raceMount==='function')raceMount(date,app);
  const top=el('div',{className:'question-top'},app);el('div',{className:'question-count',textContent:`PITANJE ${String(i+1).padStart(2,'0')} / ${TOTAL_QUESTIONS}`},top);el('div',{className:'category-tag',textContent:q.cat},top);
  const timerRow=el('div',{className:'timer-row'},app),timer=el('div',{className:'timer',textContent:'00:35'},timerRow),track=el('div',{className:'timer-track'},timerRow),fill=el('div',{className:'timer-fill'},track),scoreChip=el('div',{className:'score-chip',textContent:`DO ${MAX_QUESTION_SCORE} BODOVA`},timerRow);el('p',{className:'question-note',textContent:'Imaš 35 sekundi za odgovor. Bodovi se postupno smanjuju nakon prvih 10 sekundi.'},app);
  el('h2',{className:'question-title',textContent:q.text},app);const box=el('div',{},app);let grade;
  activeRng=rng(hash(`${date}:${q.id}:answers`));
  try{const renderer=TYPES[q.type];if(typeof renderer!=='function')throw new Error(`Nepoznata vrsta zadatka: ${q.type||'nije navedena'}`);grade=await renderer(q,box);if(typeof grade!=='function')throw new Error('Zadatak nije vratio funkciju za provjeru odgovora.')}catch(err){
    console.error(`DESETKA: tehnička pogreška pri prikazu pitanja ${q.id} (${q.type})`,err);
    box.replaceChildren();el('p',{className:'question-note',textContent:'Ovaj zadatak trenutačno nije moguće prikazati. Nećeš izgubiti bodove zbog tehničke pogreške.'},box);
    const skip=el('button',{className:'go',textContent:'PRESKOČI TEHNIČKI NEISPRAVAN ZADATAK',onclick:()=>{
      stopTimer();const all=store.get();all[date]=[...currentAttempt(date),{accountId:authUser?.id||null,s:1,p:100,cat:q.cat,seconds:0,timedOut:false,level:q.level,technicalSkip:true,questionId:q.id,questionType:q.type,questionText:q.text,userAnswer:'Tehnički preskočeno zbog tehničke pogreške',correctAnswer:correctText(q),explanation:q.explain,mapCode:q.type==='map'?String(q.answer).padStart(3,'0'):null,mapUserCode:null}];store.set(all);question(date)
    }},app);return
  }
  let remaining=QUESTION_SECONDS,submitted=false;const start=Date.now();
  const confirm=el('button',{className:'go confirm-answer',textContent:'POTVRDI ODGOVOR'},app);
  const updateTimer=()=>{timer.textContent=`00:${String(remaining).padStart(2,'0')}`;fill.style.width=`${remaining/QUESTION_SECONDS*100}%`;const warning=remaining<=10;timer.classList.toggle('warning',warning);fill.classList.toggle('warning',warning);scoreChip.textContent=remaining>25?'100 BODOVA · BEZ ODBITKA':'BODOVI SE SMANJUJU'};
  const submit=timedOut=>{
    if(submitted)return;const userAnswer=captureUserAnswer(q,box);let s=grade();if(s===null&&!timedOut){confirm.textContent='Najprije dovrši odgovor';return}if(timedOut)s=s===null?0:s;
    submitted=true;stopTimer();const elapsed=Math.min(QUESTION_SECONDS,(Date.now()-start)/1000);const timeFactor=scoreTimeFactor(elapsed);const safePoints=Math.min(MAX_QUESTION_SCORE,Math.max(0,Math.round(Math.max(0,Math.min(1,s))*MAX_QUESTION_SCORE*timeFactor)));
    const record={accountId:authUser?.id||null,s:+Math.max(0,Math.min(1,s)).toFixed(3),p:safePoints,cat:q.cat,seconds:+elapsed.toFixed(1),timedOut:!!timedOut,level:q.level,questionId:q.id,questionType:q.type,questionText:q.text,userAnswer,correctAnswer:correctText(q),explanation:q.explain,mapCode:q.type==='map'?String(q.answer).padStart(3,'0'):null,mapUserCode:q.type==='map'?(box.dataset.selectedCountry||null):null};
    const all=store.get();all[date]=[...currentAttempt(date),record];store.set(all);header(all[date],all[date].length);showGrade(safePoints);
    if(typeof racePush==='function')racePush(date);
    lockQuestion();confirm.remove();const scoreTone=safePoints>=100?'score-blue':safePoints>=75?'score-cyan':safePoints>=50?'score-purple':safePoints>0?'score-orange':'score-red';const f=el('div',{className:`feedback ${record.s===1?'ok':record.s>0?'mid':'bad'} ${scoreTone}`},app);
    el('h3',{textContent:timedOut?'VRIJEME JE ISTEKLO':record.s===1?'TOČNO!':record.s>0?'DJELOMIČNO TOČNO':'NETOČNO'},f);
    el('p',{textContent:`+${safePoints} BODOVA  •  ${elapsed.toFixed(1).replace('.',',')} s`},f);
    if(record.s<1){const answer=correctText(q);if(answer)el('p',{textContent:`Točan odgovor: ${answer}`},f)}
    el('p',{textContent:q.explain},f);
    const next=el('button',{className:'go next-question',textContent:i<TOTAL_QUESTIONS-1?'SLJEDEĆE PITANJE':'PRIKAŽI REZULTAT',onclick:()=>question(date)},app);
    el('p',{className:'question-note',textContent:'Pritisni gumb ili ENTER kada želiš nastaviti.'},app);
  };
  questionEnterHandler=(event)=>{
    if(!box.isConnected)return;
    if(event.key!=='Enter'||event.repeat||!app.contains(event.target))return;
    const target=event.target;
    if(submitted){event.preventDefault();event.stopPropagation();question(date);return;}
    const focusedButton=target.closest('button');
    if(focusedButton&&!focusedButton.matches('.grid button,.confirm-answer'))return;
    event.preventDefault();event.stopPropagation();submit(false);
  };
  document.addEventListener('keydown',questionEnterHandler);
  confirm.onclick=()=>submit(false);updateTimer();
  activeTimer=setInterval(()=>{remaining=Math.max(0,remaining-1);updateTimer();if(remaining===0)submit(true)},1000);
}
function answerStreak(records){
  let best=0,run=0;
  for(const record of records||[]){if(Number(record?.s)>=.999){run++;best=Math.max(best,run)}else run=0}
  return best;
}
function cloudAttemptPayload(date,results){
  const score=results.reduce((n,r)=>n+(Number(r.p)||0),0);
  const correct=results.filter(r=>Number(r.s)>=.999).length;
  const partial=results.filter(r=>Number(r.s)>0&&Number(r.s)<.999).length;
  const incorrect=results.length-correct-partial;
  const seconds=results.reduce((n,r)=>n+(Number(r.seconds)||0),0);
  return {user_id:authUser.id,challenge_date:date,total_score:score,total_questions:results.length,correct_count:correct,partial_count:partial,incorrect_count:incorrect,accuracy_percent:Math.round(results.reduce((n,r)=>n+Math.max(0,Math.min(1,Number(r.s)||0)),0)/(results.length||1)*100),best_answer_streak:answerStreak(results),average_seconds:results.length?Number((seconds/results.length).toFixed(2)):0,results,completed_at:new Date().toISOString()};
}
async function saveCompletedAttempt(date,results){
  if(!authClient||!authUser||results.length!==TOTAL_QUESTIONS)return {saved:false,reason:'guest'};
  if(results.some(r=>r.accountId!==authUser.id))return {saved:false,reason:'Ovaj pokušaj nije započet pod trenutačno prijavljenim računom i nije povezan s njim.'};
  const payload=cloudAttemptPayload(date,results);
  const {data,error}=await authClient.from('daily_attempts').insert(payload).select('id').single();
  if(!error)return {saved:true,duplicate:false};
  // Jedinstveni ključ user_id + datum čini slanje idempotentnim: postojeći pokušaj se ne prepisuje.
  if(error.code==='23505'){
    const existing=await authClient.from('daily_attempts').select('id').eq('user_id',authUser.id).eq('challenge_date',date).maybeSingle();
    if(!existing.error&&existing.data)return {saved:true,duplicate:true};
  }
  console.error('DESETKA: rezultat nije spremljen u Supabase.',error);
  return {saved:false,reason:error.message||'Greška pri spremanju'};
}
// Jedna provjera u isto vrijeme: povezuje rezultate gosta i preuzima spremljeni rezultat iz Supabasea.
let syncJob=null,syncKey='',checkedKey='';
function syncAttempts(date=today()){
  if(!authClient||!authUser)return Promise.resolve(true);
  const userId=authUser.id,key=`${userId}:${date}`;
  if(syncJob&&syncKey===key)return syncJob;
  syncKey=key;
  return syncJob=runSync(userId,date).then(ok=>{if(ok)checkedKey=key;return ok}).catch(error=>{console.warn('DESETKA: provjera pokušaja nije uspjela.',error);return false}).finally(()=>{if(syncKey===key)syncJob=null});
}
function putAttempt(date,records){const all=store.get();all[date]=records;store.set(all)}
async function runSync(userId,date){
  const list=await authClient.from('daily_attempts').select('challenge_date').eq('user_id',userId);
  if(list.error)throw list.error;
  const saved=new Set(list.data.map(r=>r.challenge_date));
  for(const [day,records] of Object.entries(store.get())){
    if(authUser?.id!==userId)return false;
    if(saved.has(day)||!Array.isArray(records)||!records.length)continue;
    const owner=records[0].accountId||null;
    if(owner&&owner!==userId)continue;
    const own=records.filter(r=>(r.accountId||null)===owner).slice(0,TOTAL_QUESTIONS);
    if(!owner&&own.length<TOTAL_QUESTIONS&&day!==date)continue;
    const claimed=own.map(r=>({...r,accountId:userId}));putAttempt(day,claimed);
    if(claimed.length===TOTAL_QUESTIONS){const result=await saveCompletedAttempt(day,claimed);if(result.duplicate)saved.add(day)}
  }
  if(saved.has(date)){
    const {data,error}=await authClient.from('daily_attempts').select('results').eq('user_id',userId).eq('challenge_date',date).maybeSingle();
    if(error)throw error;
    if(data&&authUser?.id===userId)putAttempt(date,data.results.map(r=>({...r,accountId:userId})));
  }
  return authUser?.id===userId;
}
async function fetchCloudAttempts(){
  if(!authClient||!authUser)return {data:[],error:'not-authenticated'};
  const {data,error}=await authClient.from('daily_attempts').select('id,challenge_date,total_score,total_questions,correct_count,partial_count,incorrect_count,accuracy_percent,best_answer_streak,average_seconds,results,completed_at').eq('user_id',authUser.id).order('challenge_date',{ascending:false});
  return {data:data||[],error:error?.message||null};
}
function renderCloudStats(container,attempts){
  container.replaceChildren();
  const totalChallenges=attempts.length,totalPoints=attempts.reduce((n,a)=>n+(Number(a.total_score)||0),0);
  const correct=attempts.reduce((n,a)=>n+(Number(a.correct_count)||0),0);
  const questions=attempts.reduce((n,a)=>n+(Number(a.total_questions)||TOTAL_QUESTIONS),0);
  const accuracy=questions?Math.round(attempts.reduce((n,a)=>n+(Number(a.accuracy_percent)||0)*(Number(a.total_questions)||TOTAL_QUESTIONS),0)/questions):0;
  const best=attempts.reduce((n,a)=>Math.max(n,Number(a.total_score)||0),0);
  const ordered=[...attempts].sort((a,b)=>String(a.challenge_date).localeCompare(String(b.challenge_date)));
  let run=0,bestStreak=0;
  for(const attempt of ordered){for(const result of (Array.isArray(attempt.results)?attempt.results:[])){if(Number(result?.s)>=.999){run++;bestStreak=Math.max(bestStreak,run)}else run=0}}
  el('h3',{className:'section-heading',textContent:'STATISTIKA IGRAČA'},container);
  const stats=el('div',{className:'result-grid profile-stats-grid'},container);
  [[totalChallenges,'ODIGRANI IZAZOVI','purple'],[totalPoints,'UKUPNO BODOVA','cyan'],[`${accuracy}%`,'PROSJEČNA TOČNOST','blue'],[correct,'TOČNIH ODGOVORA','cyan'],[questions,'ODGOVORENIH PITANJA','blue'],[totalChallenges?Math.round(totalPoints/totalChallenges):0,'PROSJEK BODOVA','cyan'],[best,'OSOBNI REKORD','orange'],[bestStreak,'NAJBOLJI NIZ TOČNIH ODGOVORA','purple']].forEach(([v,l,tone])=>{const c=el('div',{className:`result-card stat-${tone}`},stats);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  el('h3',{className:'section-heading',textContent:'POVIJEST REZULTATA'},container);
  if(!attempts.length)el('p',{className:'question-note',textContent:'Još nema zabilježenih rezultata.'},container);
  attempts.slice(0,10).forEach(a=>{const row=el('div',{className:'result-row history-row'},container);el('span',{textContent:new Date(`${a.challenge_date}T12:00:00`).toLocaleDateString('hr-HR')},row);el('strong',{textContent:`${Number(a.total_score)||0}/${MAX_SCORE} bodova · ${Number(a.correct_count)||0}/10 točnih`},row)});
}

const squares=code=>[...code].map(c=>({2:'🟦',1:'🟪',0:'🟥'}[c])).join('');
function renderLocalStats(container){
  const data=store.get(),days=Object.entries(data).filter(([,r])=>Array.isArray(r)&&r.length===TOTAL_QUESTIONS&&r.every(v=>!v.accountId));
  const scores=days.map(([d,r])=>({date:d,score:r.reduce((a,x)=>a+x.p,0),correct:r.filter(x=>x.s>=.999).length})).sort((a,b)=>b.date.localeCompare(a.date));
  if(!scores.length){el('p',{className:'question-note',textContent:EMPTY_STATS},container);return}
  const total=scores.reduce((a,x)=>a+x.score,0),avg=scores.length?Math.round(total/scores.length):0,best=scores.length?Math.max(...scores.map(x=>x.score)):0;
  const grid=el('div',{className:'result-grid profile-stats-grid'},container);[[scores.length,'RIJEŠENIH DANA','purple'],[avg,'PROSJEK BODOVA','cyan'],[best,'NAJBOLJI REZULTAT','orange'],[scores.reduce((a,x)=>a+x.correct,0),'TOČNIH ODGOVORA','blue']].forEach(([v,l,tone])=>{const c=el('div',{className:`result-card stat-${tone}`},grid);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  el('h3',{className:'section-heading',textContent:'POSLJEDNJI REZULTATI'},container);
  
  scores.slice(0,10).forEach(x=>{const r=el('div',{className:'result-row history-row'},container);el('span',{textContent:new Date(x.date+'T12:00:00').toLocaleDateString('hr-HR')},r);el('strong',{textContent:`${x.score} / ${MAX_SCORE} bodova · ${x.correct}/10 točnih`},r)});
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
function loadProfileStats(box,retry){
  box.replaceChildren();
  const general=el('section',{className:'cloud-profile-stats'},box);el('p',{className:'question-note',textContent:'Učitavanje statistike…'},general);
  fetchCloudAttempts().then(({data,error})=>{
    if(error){general.firstChild.textContent='Statistiku trenutačno nije moguće prikazati. Zatvori pa ponovno otvori.';retry();return}
    renderCloudStats(general,data);if(data.length)renderKnowledge(box);else{general.replaceChildren();el('p',{className:'question-note',textContent:EMPTY_STATS},general);renderKnowledge(box)}
  });
}
function showLogin(){
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;
  stopTimer();const profile=getProfile();app.replaceChildren();
  el('p',{className:'eyebrow',textContent:'IGRAČKI RAČUN · DESETKA'},app);
  if(authUser){
    const shell=el('section',{className:'profile-shell'},app),hero=el('div',{className:'profile-hero'},shell),identity=el('div',{className:'profile-identity'},hero);
    const nameBlock=el('div',{className:'profile-name-block'},identity);el('span',{className:'profile-kicker',textContent:'IGRAČKI IDENTITET'},nameBlock);el('h2',{textContent:'MOJ PROFIL'},nameBlock);el('p',{className:'profile-email',textContent:authUser.email||''},nameBlock);
    const created=profile?.created_at?new Date(profile.created_at).toLocaleDateString('hr-HR'):'—';el('span',{className:'profile-since',textContent:`ČLAN OD ${created}`},hero);
    el('button',{className:'go',textContent:'MOJE GRUPE',onclick:()=>showGroups()},shell);
    statsDropdown(shell,loadProfileStats);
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
    el('button',{className:'secondary profile-logout',textContent:'ODJAVA',onclick:async()=>{const {error}=await authClient.auth.signOut();if(error){alert('Odjava nije uspjela: '+error.message);return}setProfile(null);showLogin()}},shell);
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
    el('button',{className:'secondary',textContent:'ZABORAVLJENA LOZINKA?',disabled:!authClient,onclick:async()=>{
      if(!email.reportValidity())return;const {error}=await authClient.auth.resetPasswordForEmail(email.value.trim());
      message.textContent=error?'Poveznicu trenutačno nije moguće poslati. Pokušaj ponovno.':'Ako račun postoji, poslana je poruka za promjenu lozinke.';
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
  let cloudSave={saved:false,reason:'guest'};
  if(authUser)cloudSave=await saveCompletedAttempt(date,results);
  if(cloudSave.saved&&typeof celebrateTitles==='function')celebrateTitles().catch(console.warn);
  if(cloudSave.duplicate){await syncAttempts(date);const stored=currentAttempt(date);if(stored.length===TOTAL_QUESTIONS)results=stored}
  document.body.classList.remove('home-mode');app.classList.remove('home-screen');document.getElementById('progress').hidden=true;
  stopTimer();header(results,TOTAL_QUESTIONS);const total=results.reduce((a,r)=>a+r.p,0),code=results.map(r=>r.s>=.999?2:r.s>0?1:0).join('');
  const avgTime=results.length?results.reduce((a,r)=>a+r.seconds,0)/results.length:0,correct=results.filter(r=>r.s>=.999).length,partial=results.filter(r=>r.s>0&&r.s<.999).length,wrong=results.length-correct-partial;
  const grouped={};results.forEach(r=>{const g=grouped[r.cat]||(grouped[r.cat]={sum:0,n:0});g.sum+=r.s;g.n++});
  const categories=Object.entries(grouped).map(([name,v])=>({name,rate:v.sum/v.n})).sort((a,b)=>b.rate-a.rate),best=categories[0],weak=categories[categories.length-1];
  const all=Object.values(store.get()).filter(r=>r.length===TOTAL_QUESTIONS&&r.every(v=>(v.accountId||null)===(authUser?.id||null))),avgScore=Math.round(all.reduce((a,r)=>a+r.reduce((x,y)=>x+y.p,0),0)/(all.length||1));
  const url=`${location.href.split('#')[0]}#r=${date}.${total}.${code}`,message=`DESETKA ${date}\n${squares(code)} ${total}/${MAX_SCORE}\n${url}`;
  app.replaceChildren();if(typeof raceFinal==='function')raceFinal(date);el('p',{className:'eyebrow',textContent:'DNEVNI IZAZOV ZAVRŠEN'},app);el('h2',{textContent:'TVOJ REZULTAT'},app);const scoreHero=el('div',{className:'score-hero'},app);el('div',{className:'big',textContent:`${total} / ${MAX_SCORE}`},scoreHero);el('div',{className:'score-symbols',textContent:squares(code)},scoreHero);
  const stats=el('div',{className:'result-grid'},app);
  [[correct,'TOČNO'],[partial,'DJELOMIČNO'],[wrong,'NETOČNO'],[`${avgTime.toFixed(1).replace('.',',')} s`,'PROSJEČNO VRIJEME']].forEach(([v,l])=>{const c=el('div',{className:'result-card'},stats);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  const details=el('div',{},app);[["Najbolja kategorija",best?.name||'—'],["Kategorija za napredak",weak?.name||'—'],["Tvoj prosjek svih riješenih dana",`${avgScore} bodova`],["Razlika prema tvom prosjeku",`${total>=avgScore?'+':''}${total-avgScore} bodova`],["Riješenih dnevnih izazova",String(all.length)]].forEach(([k,v])=>{const r=el('div',{className:'result-row'},details);el('span',{textContent:k},r);el('strong',{textContent:v},r)});
  if(categories.length){el('h3',{textContent:'USPJEŠNOST PO KATEGORIJAMA'},app);const bars=el('div',{className:'category-bars'},app);categories.forEach(c=>{const row=el('div',{className:'category-line'},bars);el('span',{textContent:c.name},row);const track=el('i',{},row);const fill=el('b',{},track);fill.style.width=`${Math.round(c.rate*100)}%`;el('strong',{textContent:`${Math.round(c.rate*100)}%`},row)})}
  el('h3',{className:'review-heading',textContent:'PREGLED PITANJA I TOČNIH ODGOVORA'},app);
  const review=el('div',{className:'answer-review'},app);
  for(let i=0;i<results.length;i++){
    const r=results[i],status=r.s>=.999?'TOČNO':r.s>0?'DJELOMIČNO TOČNO':r.timedOut&&(!r.userAnswer||r.userAnswer==='Nije odabrano'||r.userAnswer==='Nije upisan odgovor')?'NEODGOVORENO':'NETOČNO';
    const card=el('article',{className:`answer-review-card ${r.s>=.999?'review-correct':r.s>0?'review-partial':status==='NEODGOVORENO'?'review-unanswered':'review-wrong'}`},review);
    const head=el('div',{className:'answer-review-top'},card);el('strong',{textContent:`PITANJE ${String(i+1).padStart(2,'0')} · ${r.cat||'Opće znanje'}`},head);el('span',{className:'review-points',textContent:`${Number(r.p)||0}/100 BODOVA`},head);
    el('p',{className:'review-question',textContent:r.questionText||'Tekst pitanja nije spremljen za ovaj raniji rezultat.'},card);
    const your=el('p',{className:'review-line'},card);el('b',{textContent:'Tvoj odgovor: '},your);your.append(document.createTextNode(r.userAnswer||'Podatak nije spremljen u ranijem pokušaju.'));
    const correct=el('p',{className:'review-line'},card);el('b',{textContent:'Točan odgovor: '},correct);correct.append(document.createTextNode(r.correctAnswer||'Točan odgovor nije spremljen za ovaj raniji pokušaj.'));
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
  const friend=location.hash.match(/^#r=(\d{4}-\d\d-\d\d)\.(\d{1,4})\.([012]{10})$/);
  if(friend)el('p',{className:'question-note',textContent:`Prijatelj je ${friend[1]} osvojio ${friend[2]}/${MAX_SCORE} ${squares(friend[3])}. Možeš li bolje?`},app);
  el('p',{className:'eyebrow',textContent:'DNEVNI ARKADNI IZAZOV'},app);
  el('h1',{className:'hero-title',innerHTML:'DOBRODOŠAO U <em>DESETKU</em>'},app);
  const profile=getProfile();
  const welcome=profile?'Dobrodošao natrag!':'Spreman za izazov?';
  el('p',{className:'hero-copy',textContent:`${welcome} Deset pitanja. Jedan izazov. Tvoja prilika za rekord. Imaš 35 sekundi za svako pitanje — razmišljaj brzo, odgovaraj precizno i osvoji što više bodova. Današnji izazov jednak je za sve. Pokaži što znaš i zauzmi svoje mjesto na vrhu!`},app);
  const tiles=el('div',{className:'hero-grid'},app);
  [[10,'PITANJA'],['00:35','PO PITANJU'],[MAX_SCORE,'MAKS. BODOVA']].forEach(([v,l])=>{const c=el('div',{className:'stat-tile'},tiles);el('strong',{textContent:v},c);el('span',{textContent:l},c)});
  const done=results.length>=TOTAL_QUESTIONS;
  const startButton=el('button',{className:'go',textContent:done?'POGLEDAJ DANAŠNJI REZULTAT':results.length?`NASTAVI IZAZOV (${results.length}/10)`:'UBACI ŽETON • ZAPOČNI',disabled:!!authUser&&!done&&check,onclick:()=>done?summary(date,results):question(date)},app);
  if(done)el('p',{className:'question-note',textContent:'Današnji pokušaj je iskorišten. Novi izazov stiže u ponoć.'},app);else el('p',{className:'question-note',textContent:'Dnevni set pitanja isti je za sve igrače.'},app);
  if(authUser&&check)syncAttempts(date).then(()=>{if(startButton.isConnected)home(false)});
}
async function initializeAuth(){
  if(!authClient){home();return}
  try{
    const {data,error}=await authClient.auth.getSession();if(error)throw error;
    await loadAuthProfile(data.session?.user||null);
    authClient.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>{const before=authUser?.id;loadAuthProfile(session?.user||null).then(()=>{paintProfileButton();if(before!==authUser?.id&&(app.classList.contains('home-screen')||app.querySelector('.timer-row')))home()});},0)});
  }catch(error){console.warn('DESETKA: inicijalizacija prijave nije uspjela.',error)}
  home();
}
initializeAuth();

// Kad prođe ponoć (Europe/Zagreb), otvorena početna sama prikazuje novi izazov.
let shownDay=today();
const newDayCheck=()=>{if(today()!==shownDay&&app.classList.contains('home-screen')){shownDay=today();home()}};
setInterval(newDayCheck,15000);document.addEventListener('visibilitychange',newDayCheck);
