/* PETICA – tijek igre, vrste zadataka, bodovanje i spremanje */
const app=document.getElementById('app');
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zagreb'}).format(new Date());
const dayNo=d=>Date.parse(d)/864e5;
const store={
  get(){try{return JSON.parse(localStorage.getItem('petica'))||{}}catch{return{}}},
  set(v){try{localStorage.setItem('petica',JSON.stringify(v))}catch{}}
};

// Nasumičnost sa sjemenom: svi igrači istog dana dobivaju isto
function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
// Redom kroz izmiješani skup: nema ponavljanja dok se skup ne potroši
const pick=(pool,n,seed)=>shuffle(pool,rng(seed))[n%pool.length];

function dailyQuestions(date){
  const d=dayNo(date), visual=['flags','shape','reveal','clues'][d%4];
  const know=d%3===0?pick(BANK.capital,d/3|0,2):pick(BANK.know,d-Math.ceil(d/3),3);
  return shuffle([pick(BANK.map,d,1),pick(BANK.logic,d,4),pick(BANK[visual],d/4|0,5),know,pick(BANK.estimate,d,6)],rng(d));
}

function el(tag,attrs={},parent){
  const e=Object.assign(document.createElement(tag),attrs);
  parent?.append(e);return e;
}
const norm=s=>s.toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');

// Povlačenje mišem i prstom
function draggable(item,onDrop){
  item.classList.add('drag');
  item.onpointerdown=e=>{
    if(item.disabled)return;
    item.setPointerCapture(e.pointerId);
    const y=e.clientY,x=e.clientX;
    item.onpointermove=m=>item.style.transform=`translate(${m.clientX-x}px,${m.clientY-y}px)`;
    item.onpointerup=item.onpointercancel=u=>{
      item.onpointermove=null;item.style.transform='';item.style.visibility='hidden';
      const target=document.elementFromPoint(u.clientX,u.clientY);
      item.style.visibility='';
      if(target)onDrop(target);
    };
  };
}

/* Svaka vrsta zadatka crta sučelje i vraća funkciju grade():
   null = još nema odgovora, inače udio točnosti od 0 do 1 */
const TYPES={
  async map(q,box){
    el('p',{textContent:'Povuci i približi kartu, dodirni državu pa potvrdi.'},box);
    let chosen=null;
    const reveal=await worldMap(box,id=>chosen=id);
    return()=>{if(!chosen)return null;reveal(q.answer,chosen);return +(chosen===q.answer)};
  },
  choice(q,box){return options(box,shuffle(q.options,Math.random),q.answer,(b,o)=>b.textContent=o)},
  flags(q,box){
    const others=shuffle(COUNTRIES.filter(c=>c.a2!==q.answer),rng(+q.id.slice(1))).slice(0,3).map(c=>c.a2);
    return options(box,shuffle([q.answer,...others],Math.random),q.answer,(b,a2)=>el('img',{src:`https://flagcdn.com/w320/${a2}.png`,alt:'Zastava'},b));
  },
  async shape(q,box){
    await countryShape(box,q.data.num);
    const others=shuffle(COUNTRIES.filter(c=>c.name!==q.answer),rng(+q.data.num)).slice(0,3).map(c=>c.name);
    return options(box,shuffle([q.answer,...others],Math.random),q.answer,(b,o)=>b.textContent=o);
  },
  text(q,box){
    const input=el('input',{type:'text',placeholder:'Upiši odgovor',autocomplete:'off'},box);
    return()=>{if(!input.value.trim())return null;input.disabled=true;return +q.answer.some(a=>norm(a)===norm(input.value))};
  },
  clues(q,box){
    const list=el('ol',{},box);let n=0;
    const more=el('button',{textContent:'Novi trag (−20 bodova)'},box);
    const show=()=>{el('li',{textContent:q.data[n++]},list);more.disabled=n===q.data.length};
    show();more.onclick=show;
    const grade=TYPES.text(q,box);
    return()=>{const r=grade();return r===null?null:r*(1-.2*(n-1))};
  },
  reveal(q,box){
    const pic=el('div',{className:'reveal',textContent:q.data.emoji},box),tiles=el('div',{className:'tiles'},pic);
    const all=Array.from({length:16},()=>el('b',{},tiles));
    const order=shuffle(all,Math.random);let opened=0;
    const open=()=>{if(opened<16)order[opened++].style.opacity=0};
    open();open();
    const more=el('button',{textContent:'Otvori pločicu (−5 bodova)',onclick:open},box);
    const grade=TYPES.text(q,box);
    return()=>{const r=grade();if(r===null)return null;const score=r*Math.max(.3,1-.05*(opened-2));tiles.remove();more.disabled=true;return score};
  },
  slider(q,box){
    const {min,max,tol,unit}=q.data;
    const out=el('div',{className:'big'},box);
    const range=el('input',{type:'range',min,max,value:Math.round((min+max)/2)},box);
    range.setAttribute('aria-label',q.text);
    (range.oninput=()=>out.textContent=`${range.value} ${unit}`)();
    return()=>{range.disabled=true;return Math.max(0,1-Math.abs(range.value-q.answer)/tol)};
  },
  order(q,box){
    el('p',{textContent:'Povuci kartice u pravi redoslijed.'},box);
    const list=el('div',{},box);
    let items=shuffle(q.answer,Math.random);
    if(items.join()===q.answer.join())items.push(items.shift());
    items.forEach(text=>{
      const b=el('button',{textContent:text},list);
      draggable(b,t=>{
        const other=t.closest('.drag');
        if(!other||other===b||other.parentNode!==list)return;
        const after=b.compareDocumentPosition(other)&Node.DOCUMENT_POSITION_FOLLOWING;
        after?other.after(b):other.before(b);
      });
    });
    return()=>{const now=[...list.children];now.forEach(b=>b.disabled=true);return now.filter((b,i)=>b.textContent===q.answer[i]).length/now.length};
  },
  sort(q,box){
    el('p',{textContent:'Povuci svaku karticu u jednu od dvije skupine.'},box);
    const source=el('div',{},box),grid=el('div',{className:'grid'},box);
    const bins=Object.keys(q.answer).map(name=>{const b=el('div',{className:'bin',textContent:name},grid);b.dataset.name=name;return b});
    const chips=shuffle(Object.values(q.answer).flat(),Math.random).map(text=>{
      const c=el('button',{textContent:text},source);
      draggable(c,t=>t.closest('.bin')?.append(c));return c;
    });
    return()=>{
      if(chips.some(c=>!bins.includes(c.parentNode)))return null;
      chips.forEach(c=>c.disabled=true);
      return chips.filter(c=>q.answer[c.parentNode.dataset.name].includes(c.textContent)).length/chips.length;
    };
  },
  match(q,box){
    el('p',{textContent:'Dodirni pojam lijevo, zatim njegov par desno. Isti broj označava par.'},box);
    const grid=el('div',{className:'grid'},box);
    const rights=shuffle(q.answer.map(p=>p[1]),Math.random);
    const pairs=new Map();let active=null;const left=[],right=[];
    const paint=()=>{
      left.forEach((b,i)=>{b.textContent=(pairs.has(b)?`${i+1}. `:'')+q.answer[i][0];b.classList.toggle('sel',b===active)});
      right.forEach((b,j)=>{const i=left.findIndex(l=>pairs.get(l)===b);b.textContent=(i>=0?`${i+1}. `:'')+rights[j]});
    };
    q.answer.forEach((_,i)=>{
      left[i]=el('button',{onclick:()=>{active=left[i];paint()}},grid);
      right[i]=el('button',{onclick:()=>{
        if(!active)return;
        pairs.forEach((v,k)=>v===right[i]&&pairs.delete(k));
        pairs.set(active,right[i]);active=null;paint();
      }},grid);
    });
    paint();
    return()=>{
      if(pairs.size<left.length)return null;
      [...left,...right].forEach(b=>b.disabled=true);
      return left.filter((l,i)=>pairs.get(l)===right[rights.indexOf(q.answer[i][1])]).length/left.length;
    };
  }
};

function options(box,list,answer,render){
  const grid=el('div',{className:'grid'},box);let chosen=null;
  const buttons=list.map(o=>{
    const b=el('button',{},grid);render(b,o);
    b.onclick=()=>{chosen=o;buttons.forEach(x=>x.classList.toggle('sel',x===b))};
    return b;
  });
  return()=>{
    if(chosen===null)return null;
    buttons.forEach((b,i)=>{b.disabled=true;if(list[i]===answer){b.classList.add('sel');b.append(' ✓')}});
    return +(chosen===answer);
  };
}

function correctText(q){
  if(q.type==='slider')return `${q.answer} ${q.data.unit}`;
  if(q.type==='order')return q.answer.join(' → ');
  if(q.type==='match')return q.answer.map(p=>p.join(' – ')).join('; ');
  if(q.type==='sort')return Object.entries(q.answer).map(([k,v])=>`${k}: ${v.join(', ')}`).join('; ');
  if(Array.isArray(q.answer))return q.answer[0];
  return ['map','flags'].includes(q.type)?'':q.answer;
}

function header(results,current){
  const days=store.get();let n=0,d=dayNo(today());
  const done=x=>days[new Date(x*864e5).toISOString().slice(0,10)]?.length===5;
  if(!done(d))d--;
  while(done(d--))n++;
  document.getElementById('streak').textContent=`🔥 Niz: ${n}`;
  document.getElementById('progress').replaceChildren(...[0,1,2,3,4].map(i=>{
    const r=results[i];
    return el('i',{className:r?(r.s===1?'ok':r.s>0?'mid':'bad'):i===current?'now':''});
  }));
}

async function question(date){
  const results=store.get()[date]||[], i=results.length;
  if(i===5)return summary(date,results);
  header(results,i);
  const q=dailyQuestions(date)[i];
  app.replaceChildren();
  el('p',{textContent:`Izazov ${i+1} od 5: ${q.cat}`},app);
  el('h2',{textContent:q.text},app);
  const box=el('div',{},app);
  let grade;
  try{grade=await TYPES[q.type](q,box)}
  catch{
    el('p',{textContent:'Zadatak se nije učitao. Provjeri internetsku vezu.'},box);
    el('button',{textContent:'Pokušaj ponovno',onclick:()=>question(date)},box);return;
  }
  const start=Date.now();
  const go=el('button',{className:'go',textContent:'Potvrdi odgovor'},app);
  go.onclick=()=>{
    const s=grade();
    if(s===null){go.textContent='Najprije dovrši odgovor, pa potvrdi';return}
    // 100 bodova za znanje + najviše 10 za brzinu (unutar 60 s)
    const p=Math.round(s*100)+Math.round(s*10*Math.max(0,1-(Date.now()-start)/6e4));
    results.push({s,p});
    const all=store.get();all[date]=results;store.set(all);
    header(results);go.remove();
    const f=el('div',{className:'feedback '+(s===1?'ok':s>0?'mid':'bad')},app);
    el('h2',{textContent:`${s===1?'Točno!':s>0?'Djelomično točno':'Netočno'} +${p}`},f);
    if(s<1&&correctText(q))el('p',{textContent:'Točan odgovor: '+correctText(q)},f);
    el('p',{textContent:q.explain},f);
    el('button',{className:'go',textContent:i<4?'Sljedeći izazov':'Pogledaj rezultat',onclick:()=>results.length<5?question(date):summary(date,results)},app);
    f.scrollIntoView({behavior:'smooth',block:'nearest'});
  };
}

const squares=code=>[...code].map(c=>({2:'🟩',1:'🟨',0:'🟥'}[c])).join('');

function summary(date,results){
  header(results);
  const total=results.reduce((a,r)=>a+r.p,0);
  const code=results.map(r=>r.s===1?2:r.s>0?1:0).join('');
  const all=Object.values(store.get()).filter(r=>r.length===5);
  const avg=Math.round(all.reduce((a,r)=>a+r.reduce((x,y)=>x+y.p,0),0)/(all.length||1));
  const url=`${location.href.split('#')[0]}#r=${date}.${total}.${code}`;
  const message=`PETICA ${date}\n${squares(code)} ${total}/550\n${url}`;
  app.replaceChildren();
  el('h2',{textContent:'Današnja PETICA je riješena'},app);
  el('div',{className:'big',textContent:`${total} / 550`},app);
  el('div',{className:'big',textContent:squares(code)},app);
  el('p',{textContent:`Odigranih dana: ${all.length}. Prosjek: ${avg} bodova. Novi izazov stiže u ponoć po hrvatskom vremenu.`},app);
  const share=el('button',{className:'go',textContent:'Podijeli rezultat'},app);
  share.onclick=async()=>{
    try{
      if(navigator.share)await navigator.share({text:message});
      else{await navigator.clipboard.writeText(message);share.textContent='Rezultat je kopiran'}
    }catch{el('p',{textContent:message},app)}
  };
}

function home(){
  const date=today(), results=store.get()[date]||[];
  header(results);
  app.replaceChildren();
  // Poveznica prijatelja: #r=datum.bodovi.uzorak
  const friend=location.hash.match(/^#r=(\d{4}-\d\d-\d\d)\.(\d{1,3})\.([012]{5})$/);
  if(friend)el('p',{textContent:`Prijatelj je ${friend[1]} osvojio ${friend[2]}/550 ${squares(friend[3])}. Možeš li bolje?`},app);
  el('h2',{textContent:'Pet izazova. Svaki dan novi.'},app);
  el('p',{textContent:'Pronađi državu na karti, riješi mozgalicu i procijeni što bliže. Traje oko 4 minute.'},app);
  el('button',{className:'go',textContent:results.length===5?'Pogledaj današnji rezultat':results.length?'Nastavi igru':'Igraj današnju PETICU',onclick:()=>question(date)},app);
}
home();
