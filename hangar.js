// DESETKA: isti crtež broda koristi se u Hangaru i u utrci.
const SHIP_INK=['#32e6dc','#3b82f6','#ffb35c','#eef2ff','#ff6fb5','#6ee7a0','#8d5aff','#d04fd8','#e5c45a','#aab4dd','#5cc8ff','#ff8a65','#a3e635'];
const EMBLEM=['M0 4a4 4 0 108 0 4 4 0 10-8 0zM1 4h6','M4 0a4 4 0 100 8 4 4 0 100-8zM0 4h8M4 0v8','M0 2l4-2 4 2H0zM1 3v4M4 3v4M7 3v4M0 8h8','M4 0v5M4 7v1','M0 4h8M4 0v8','M3 0v3L0 8h8L5 3V0','M0 1h8v5H0zM2 8h4','M2 7a1 1 0 100-.1M3 7V0l4 2','M6 1C0 0 0 8 6 7M0 3h5M0 5h5','M4 0l4 8H0z','M0 0h3v3H0zM5 5h3v3H5zM3 2l3 3','M0 4l4-4 4 4M1 4v4h6V4','M4 0l1 3h3L5 5l1 3-2-2-2 2 1-3-3-2h3z'];
const HULL=['M22 24h34l26 8-26 8H22z','M18 26h30l12-6 30 12-30 12-12-6H18z','M14 20h38l14 4 24 8-24 8-14 4H14l8-12z'];
const WING=['M34 24L28 14h12l12 10zM34 40l-6 10h12l12-10z','M24 24V4l34 20zM24 40v20l34-20z','M26 24l-6-12h14l8 12zM46 24l-2-8h8l8 8zM26 40l-6 12h14l8-12zM46 40l-2 8h8l8-8z'];
// Posebne boje: tri nijanse gradijenta.
const SPECIAL={cosmic:['#2a1166','#3b4fd8','#9b6bff'],supernova:['#fff6a8','#ffc21a','#ff6a1a'],cyber:['#39ff14','#00e6a8','#00b8d9'],nebula:['#ff6fd8','#9d4dff','#3b82f6'],plasma:['#ff2442','#b026ff','#ff8a1a']};
let gradientId=0;
function shipSVG(c={}){
  const colors=SPECIAL[c.paint],gradient=`paint${++gradientId}`;
  const n=v=>Number(v)||0,paint=colors?`url(#${gradient})`:/^#[0-9a-f]{6}$/.test(c.paint)?c.paint:c.paint==='gold'?'#f4f1de':c.paint?SHIP_INK[n(c.paint)-1]:'#8d5aff',engine=n(c.engine),flame=['#ffb35c','#b79bff','#5cc8ff'][engine];
  const P=(d,a)=>`<path d="${d}" ${a}/>`;
  const decor=!c.decor?'':c.decor==='star'?P('M46 26l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z','fill="#ffb35c"'):c.decor==='crown'?P('M40 36v-9l4 4 3-6 3 6 4-4v9z','fill="#ffd9a0"')
    :`<circle cx="46" cy="32" r="7" fill="#0d1130" stroke="${SHIP_INK[n(c.decor)-1]}"/><g transform="translate(42 28)">${P(EMBLEM[n(c.decor)-1]||'',`fill="none" stroke="${SHIP_INK[n(c.decor)-1]}" stroke-width="1.2"`)}</g>`;
  return `<svg viewBox="0 0 100 64" aria-hidden="true"${colors?` style="filter:drop-shadow(0 0 3px ${colors[1]})"`:''}>
  ${colors?`<defs><linearGradient id="${gradient}" x1="0" y1="0" x2="1" y2="1">${colors.map((x,i)=>`<stop offset="${i/2}" stop-color="${x}"/>`).join('')}</linearGradient></defs>`:''}
  <g class="flame">${P(`M${engine===2?0:5} 32L22 ${25-engine}v${14+engine*2}z`,`fill="${flame}"`)}${engine?P('M2 22h14M2 42h14',`stroke="${flame}" stroke-width="2"`):''}</g>
  ${P(WING[n(c.wings)],`fill="${paint}" opacity=".85" stroke="#eef2ff" stroke-width=".6"`)}
  <rect x="16" y="${27-engine}" width="8" height="${10+engine*2}" fill="#46539a"/>
  ${P(HULL[n(c.hull)],`fill="${paint}" stroke="#eef2ff" stroke-width="1"`)}
  ${P('M62 28h9l7 4-7 4h-9z','fill="#10132b" stroke="#32e6dc"')}${decor}
  ${c.extra==='1'?P('M36 24V8m-5 0h10M31 12h10','stroke="#32e6dc" stroke-width="1.5"'):c.extra==='2'?P('M84 14q18 18 0 36','fill="none" stroke="#5cc8ff" stroke-width="2.5"'):''}
  </svg>`;
}
const SLOTS={hull:'Trup',wings:'Krila',engine:'Motor',extra:'Oprema',decor:'Ukras',paint:'Boja'};
function partPreview(part,config){return shipSVG({...config,[part.slot]:part.key.split(':')[1]})}
async function hangarData(){const {data,error}=await authClient.rpc('my_hangar');if(error)throw error;return data}
async function equip(config){const {error}=await authClient.rpc('save_ship',{p_config:config});if(error)throw error;if(typeof raceRefresh==='function')raceRefresh()}

FILL.hangar=async box=>{
  const data=await hangarData();if(!box.isConnected)return;
  let config={...data.config},slot='hull',busy=false;
  const stage=el('div',{className:'hangar'},box),status=el('p',{className:'question-note',role:'status'},box),tabs=el('div',{className:'tabs'},box),list=el('div',{className:'parts'},box);
  const draw=()=>{
    stage.innerHTML=shipSVG(config);tabs.replaceChildren();list.replaceChildren();
    Object.entries(SLOTS).forEach(([key,textContent])=>el('button',{type:'button',textContent,className:key===slot?'active':'',onclick:()=>{slot=key;draw()}},tabs));
    [{key:`${slot}:`,slot,name:'Osnovno',open:true},...data.parts.filter(p=>p.slot===slot&&!p.metric2)].forEach(p=>{
      const value=p.key.split(':')[1],on=(config[slot]||'')===value;
      const b=el('button',{type:'button',className:`${p.open?'':'locked'}${on?' active':''}`,disabled:!p.open},list);
      el('div',{},b).innerHTML=partPreview(p,config);el('strong',{textContent:p.name},b);
      if(p.metric){const what=p.metric==='days'?'dana igranja':p.metric==='total'?'točnih odgovora':`točnih (${p.metric})`;
        el('span',{textContent:p.open?(on?'Opremljeno':'Otključano'):`${p.have}/${p.need} ${what}, još ${p.need-p.have}`},b);
        if(!p.open)el('progress',{max:p.need,value:p.have},b)}
      b.onclick=async()=>{if(busy)return;busy=true;const next={...config,[slot]:value};
        try{await equip(next);config=next;status.textContent='Spremljeno. Isti brod leti u utrci.';draw()}catch(error){console.warn(error);status.textContent='Promjenu trenutačno nije moguće spremiti.'}busy=false};
    });
  };
  // Slobodan odabir boje: pregled uživo, sprema se tek gumbom.
  const picker=el('div',{className:'picker'},box);box.insertBefore(picker,tabs);
  const color=el('input',{type:'color',value:/^#/.test(config.paint)?config.paint:'#8d5aff'},picker),text=el('input',{type:'text',value:color.value,maxLength:18},picker);
  color.setAttribute('aria-label','Birač boje');text.setAttribute('aria-label','HEX ili RGB vrijednost');
  let chosen=color.value;
  const preview=value=>{chosen=value;stage.innerHTML=shipSVG({...config,paint:value});status.textContent=value?'Pregled. Spremi boju ako ti se sviđa.':'Upiši npr. #ff8800 ili 255,136,0.'};
  color.oninput=()=>{text.value=color.value;preview(color.value)};
  text.oninput=()=>{const t=text.value.trim().toLowerCase(),rgb=t.match(/^(?:rgb\()?\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)?$/);
    const hex=/^#?[0-9a-f]{6}$/.test(t)?'#'+t.replace('#',''):rgb&&rgb.slice(1).every(v=>v<=255)?'#'+rgb.slice(1).map(v=>(+v).toString(16).padStart(2,'0')).join(''):'';
    if(hex)color.value=hex;preview(hex)};
  const wear=async paint=>{if(busy)return;busy=true;try{await equip({...config,paint});config.paint=paint;status.textContent='Spremljeno. Isti brod leti u utrci.';draw();specials()}catch(error){console.warn(error);status.textContent='Boju trenutačno nije moguće spremiti.'}busy=false};
  el('button',{type:'button',className:'go',textContent:'SPREMI BOJU',onclick:()=>chosen&&wear(chosen)},picker);
  el('h3',{className:'section-heading',textContent:'POSEBNE BOJE – OTKLJUČAJ SVOJ IZGLED'},box);
  const grid=el('div',{className:'parts special'},box);
  const specials=()=>{grid.replaceChildren();data.parts.filter(p=>p.metric2).forEach(p=>{const value=p.key.split(':')[1],card=el('article',{className:p.open?'':'locked'},grid);
    el('div',{},card).innerHTML=shipSVG({...config,paint:value});el('strong',{textContent:p.name},card);el('span',{textContent:p.open?'Otključano':'Zaključano'},card);
    [[p.metric,p.have],[p.metric2,p.have2]].forEach(([cat,have])=>{const shown=p.open?p.need:have;el('span',{textContent:`${cat}: ${shown}/${p.need}`},card);el('progress',{max:p.need,value:shown},card)});
    if(p.open)el('button',{type:'button',textContent:config.paint===value?'OPREMLJENO':'OPREMI',onclick:()=>wear(value)},card)})};
  draw();specials();showParts(data);
};
function showParts(data){
  const fresh=data.parts.filter(p=>data.fresh.includes(p.key)).sort((a,b)=>!!b.metric2-!!a.metric2);if(!fresh.length)return;
  const back=el('div',{className:`unlock${fresh[0].metric2?' sparks':''}`},document.body),next=()=>{back.remove();const rest=data.fresh.filter(k=>k!==fresh[0].key);if(rest.length)showParts({...data,fresh:rest})},card=el('div',{role:'dialog'},back),part=fresh[0];card.setAttribute('aria-label','Novi dio broda');
  el('p',{textContent:part.metric2?`${part.name} OTKLJUČAN!`:'NOVI DIO OTKLJUČAN!'},card);el('div',{},card).innerHTML=partPreview(part,data.config);el('strong',{textContent:part.name},card);
  if(fresh.length>1)el('p',{textContent:`i još ${fresh.length-1} u Hangaru`},card);
  const now=el('button',{type:'button',className:'go',textContent:'OPREMI ODMAH'},card);
  now.onclick=async()=>{try{await equip({...data.config,[part.slot]:part.key.split(':')[1]});next();if(typeof baseRoom!=='undefined'&&baseRoom==='hangar')showLogin()}catch{now.textContent='NIJE SPREMLJENO, POKUŠAJ PONOVNO'}};
  el('button',{type:'button',className:'secondary',textContent:'KASNIJE',onclick:next},card);
}
// Na kraju runde: prvo titule, a dijelovi se prikazuju iznad njih.
const titlesCelebration=celebrateTitles;
celebrateTitles=async()=>{await titlesCelebration();const data=await hangarData();setTimeout(()=>showParts(data),1100)};
