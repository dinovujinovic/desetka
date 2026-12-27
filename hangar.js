// DESETKA: isti crtež broda koristi se u Hangaru i u utrci.
const SHIP_INK=['#32e6dc','#3b82f6','#ffb35c','#eef2ff','#ff6fb5','#6ee7a0','#8d5aff','#d04fd8','#e5c45a','#aab4dd','#5cc8ff','#ff8a65','#a3e635'];
const HULL=['M22 24h34l26 8-26 8H22z','M18 26h30l12-6 30 12-30 12-12-6H18z','M14 20h38l14 4 24 8-24 8-14 4H14l8-12z'];
const WING=['M34 24L28 14h12l12 10zM34 40l-6 10h12l12-10z','M24 24V4l34 20zM24 40v20l34-20z','M26 24l-6-12h14l8 12zM46 24l-2-8h8l8 8zM26 40l-6 12h14l8-12zM46 40l-2 8h8l8-8z'];

WING.length=1; // novi oblici krila (šifre 1..5)
WING.push('M30 24l4-12h16l-2 12zM30 40l4 12h16l-2-12z','M22 24V4l36 20zM22 40v20l36-20z','M22 24l-4-14h14l8 14zM46 24l-2-9h9l7 9zM22 40l-4 14h14l8-14zM46 40l-2 9h9l7-9z','M26 24L14 6l24 6 18 12zM26 40L14 58l24-6 18-12z','M28 24L6 2l34 8 4 6 18 8zM28 40L6 62l34-8 4-6 18-8z');
const WING_TRIM=['','M36 16h13M36 48h13','M26 10l26 14M26 54l26-14','M22 14h12M48 18h8M22 50h12M48 46h8','M14 6h5M14 58h5','M6 2l34 8 4 6 18 8M6 62l34-8 4-6 18-8'],TRIM_INK=['','#fff','#eef2ff','#ffd166','#5cc8ff','#ffd166'];
// motori: mlaznice i mlaz
const NOZZLE=['','M14 24h10v6H14zM14 34h10v6H14z','M12 25l12-3v20l-12-3z','M14 23h4v18h-4zM20 25h4v14h-4z','M14 21h10v5H14zM14 29h10v6H14zM14 38h10v5H14z','M10 20l14 4v16l-14 4z'],
 FLAME=['#ffb35c','#ff8a3d','#b79bff','#6ee7a0','#5cc8ff','#ffd166'],JET=['M5 32l17-7v14z','M2 27l12-3v6zM2 37l12-3v6z','M0 32l12-9v18z','M0 32l6-8 8 8-8 8z','M0 23.500h14l-6 3zM0 32h14l-6 3zM0 40.500h14l-6 3z','M0 24l10 3-6 5 6 5-10 3z'];
const SPECIAL_BADGE={core:['Prirodne znanosti','#6ee7a0'],cosmic:['Geografija','#5cc8ff'],digital:['Informatika i tehnologija','#32e6dc'],legend:['Zanimljivosti iz svijeta','#ffd166']};
// Posebne boje: tri nijanse gradijenta.
const SPECIAL={cosmic:['#2a1166','#3b4fd8','#9b6bff'],supernova:['#fff6a8','#ffc21a','#ff6a1a'],cyber:['#39ff14','#00e6a8','#00b8d9'],nebula:['#ff6fd8','#9d4dff','#3b82f6'],plasma:['#ff2442','#b026ff','#ff8a1a']};
let gradientId=0;
function shipSVG(c={}){
  const colors=SPECIAL[c.paint],gradient=`paint${++gradientId}`;
  const n=v=>Number(v)||0,paint=colors?`url(#${gradient})`:/^#[0-9a-f]{6}$/.test(c.paint)?c.paint:c.paint==='gold'?'#f4f1de':c.paint?SHIP_INK[n(c.paint)-1]:'#8d5aff',engine=n(c.engine),flame=FLAME[engine],badge=SPECIAL_BADGE[c.decor];
  const P=(d,a)=>`<path d="${d}" ${a}/>`;
  const decor=!c.decor?'':badge?`<circle cx="44" cy="32" r="16" fill="#0d1130" stroke="${badge[1]}" stroke-width="2.500"/><circle cx="44" cy="32" r="12.500" fill="none" stroke="${badge[1]}" stroke-dasharray="3 2"/><g transform="translate(34.4 22.4) scale(.6)">${ICONS[badge[0]]}</g>`:c.decor==='star'?P('M46 26l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z','fill="#ffb35c"'):c.decor==='crown'?P('M40 36v-9l4 4 3-6 3 6 4-4v9z','fill="#ffd9a0"')
    :`<circle cx="44" cy="32" r="16" fill="#0d1130" stroke="#eef2ff" stroke-width="1.6"/><g transform="translate(30.4 18.4) scale(.85)">${ICONS[DECOR_CATEGORY[n(c.decor)]]||''}</g>`;
  const [under,over]=addonLayers(c.addons);
  return `<svg viewBox="0 0 100 64" aria-hidden="true"${colors?` style="filter:drop-shadow(0 0 3px ${colors[1]})"`:''}>
  ${colors?`<defs><linearGradient id="${gradient}" x1="0" y1="0" x2="1" y2="1">${colors.map((x,i)=>`<stop offset="${i/2}" stop-color="${x}"/>`).join('')}</linearGradient></defs>`:''}
  ${under}<g class="flame">${P(JET[engine],`fill="${flame}"`)}</g>
  ${P(WING[n(c.wings)],`fill="${paint}" opacity=".85" stroke="#eef2ff" stroke-width=".6"`)}
  ${c.wings?P(WING_TRIM[n(c.wings)],`fill="none" stroke="${TRIM_INK[n(c.wings)]}" stroke-width="1.5"`):''}
  ${engine?P(NOZZLE[engine],`fill="#46539a" stroke="${flame}" stroke-width="1"`):'<rect x="16" y="27" width="8" height="10" fill="#46539a"/>'}
  ${P(HULL[n(c.hull)],`fill="${paint}" stroke="#eef2ff" stroke-width="1"`)}
  ${P('M62 28h9l7 4-7 4h-9z','fill="#10132b" stroke="#32e6dc"')}${decor}
  ${({1:P('M36 24V8m-5 0h10M31 12h10','stroke="#32e6dc" stroke-width="1.500" fill="none"'),2:P('M84 14q18 18 0 36','fill="none" stroke="#5cc8ff" stroke-width="2.500"'),3:P('M28 6q8 14 18 2zM37 14v10','fill="#aab4dd" stroke="#32e6dc" stroke-width="1.200"'),4:P('M48 24q8-14 16 0z','fill="#32e6dc99" stroke="#eef2ff"'),5:P('M56 40L46 62h28z','fill="#6ee7a055" stroke="#6ee7a0" stroke-dasharray="3 2"')})[c.extra]||''}
  ${over}
  </svg>`;
}
const COLORS=[['Zelena','#22c55e'],['Crna','#111318'],['Bijela','#f4f6fb'],['Ljubičasta','#8d5aff'],['Plava','#2563eb'],['Crvena','#ef4444'],['Žuta','#facc15'],['Narančasta','#f97316'],['Tirkizna','#14b8a6'],['Ružičasta','#ec4899'],['Siva','#8b93a7']];
const SLOTS={hull:'Trup',wings:'Krila',engine:'Motor',extra:'Oprema',decor:'Ukras',paint:'Boja letjelice',special:'Posebne boje'};
function partPreview(part,config){return shipSVG(look(part,config))}
async function hangarData(){const {data,error}=await authClient.rpc('my_hangar');if(error)throw error;
  return data}
async function equip(config){const {error}=await authClient.rpc('save_ship',{p_config:config});if(error)throw error;if(typeof raceRefresh==='function')raceRefresh()}

const look=(part,config)=>{const [kind,value]=part.key.split(':');return kind==='addon'?{...config,addons:[Number(value)]}:{...config,[kind]:value,addons:[]}};
const UNIT={days:'aktivnih dana',total:'točnih odgovora',mystery:'riješenih misterija',legend:'kategorije s 50+ odgovora i 80 %+'};
FILL.hangar=async box=>{
  const data=await hangarData();if(!box.isConnected)return;
  let config={...data.config,addons:(data.config.addons||[]).map(Number)},saved=JSON.stringify(config),slot='wings',busy=false;
  const stage=el('div',{className:'hangar'},box),status=el('p',{className:'question-note',role:'status'},box),save=el('button',{type:'button',className:'go',textContent:'SPREMI LETJELICU'},box),tabs=el('div',{className:'tabs'},box),list=el('div',{className:'parts'},box);
  const owned=()=>Object.fromEntries(Object.entries(config).filter(([k,v])=>k!=='addons'&&(!v||(k==='paint'&&v[0]==='#')||data.parts.some(p=>p.open&&p.key===`${k}:${v}`))));
  const usable=()=>config.addons.filter(x=>data.parts.some(p=>p.open&&p.key===`addon:${x}`));
  let preview=null;
  const pick=(change,note)=>{preview=null;config={...config,...change};draw();status.textContent=note||'Pregled. Spremi letjelicu ako ti se sviđa.'};
  const card=(name,shown,on,open,act)=>{const b=el('button',{type:'button',className:`${open?'':'locked'}${on?' active':''}`,onclick:act},list);b.setAttribute('aria-pressed',String(on));el('div',{},b).innerHTML=shipSVG(shown);el('strong',{textContent:name},b);return b};
  const draw=()=>{
    stage.innerHTML=shipSVG(preview||config);tabs.replaceChildren();list.replaceChildren();save.disabled=JSON.stringify(config)===saved;
    Object.entries(SLOTS).forEach(([key,textContent])=>el('button',{type:'button',textContent,className:key===slot?'active':'',onclick:()=>{slot=key;preview=null;status.textContent='';draw()}},tabs));
    if(slot==='paint'){COLORS.forEach(([name,hex])=>{const on=(config.paint||'#8d5aff')===hex,b=card(name,{...config,paint:hex},on,true,()=>pick({paint:hex}));el('i',{className:'swatch'},b).style.background=hex});return}
    if(slot!=='special')card('Osnovno',{...config,[slot]:'',addons:[]},!config[slot],true,()=>pick({[slot]:''}));
    data.parts.filter(p=>slot==='special'?p.slot==='paint':p.slot===slot).forEach(p=>{
      const [kind,value]=p.key.split(':'),addon=kind==='addon',on=addon?config.addons.includes(Number(value)):config[kind]===value;
      const b=card(p.name,look(p,config),on,p.open,()=>{
        if(!p.open){preview=look(p,config);draw();status.textContent=`Samo pregled: ${p.name} je zaključan.`;return}
        pick(addon?{addons:on?config.addons.filter(x=>x!==Number(value)):[...config.addons,Number(value)]}:{[kind]:on?'':value})});
      el('span',{textContent:p.desc},b);
      p.reqs.filter(r=>r.metric!=='old').forEach(r=>{el('span',{textContent:`${UNIT[r.metric]?'':r.metric+': '}${Math.min(r.have,r.need)} / ${r.need} ${UNIT[r.metric]||'odgovora'}${r.minpct?`, točnost ${r.pct} % / ${r.minpct} %`:''}`},b);if(!p.open)el('progress',{max:r.need,value:Math.min(r.have,r.need)},b)});
      el('em',{textContent:on?'OPREMLJENO':p.open?'OTKLJUČANO':'ZAKLJUČANO'},b)});
  };
  save.onclick=async()=>{if(busy)return;busy=true;try{const next={...owned(),addons:usable()};await equip(next);const r=await authClient.rpc('save_addons',{p_list:next.addons});if(r.error)throw r.error;saved=JSON.stringify(config);draw();status.textContent='Spremljeno. Isti brod leti u utrci.'}catch(error){console.warn(error);status.textContent='Letjelicu trenutačno nije moguće spremiti.'}busy=false};
  draw();showParts(data);
};
function showParts(data){
  const fresh=data.parts.filter(p=>data.fresh.includes(p.key)).sort((a,b)=>(b.slot==='paint')-(a.slot==='paint'));if(!fresh.length)return;
  const back=el('div',{className:`unlock${fresh[0].slot==='paint'?' sparks':''}`},document.body),next=()=>{back.remove();const rest=data.fresh.filter(k=>k!==fresh[0].key);if(rest.length)showParts({...data,fresh:rest})},card=el('div',{role:'dialog'},back),part=fresh[0];card.setAttribute('aria-label','Novi dio broda');
  el('p',{textContent:part.slot==='paint'?`${part.name} OTKLJUČAN!`:'NOVI DIO OTKLJUČAN!'},card);el('div',{},card).innerHTML=partPreview(part,data.config);el('strong',{textContent:part.name},card);
  if(fresh.length>1)el('p',{textContent:`i još ${fresh.length-1} u Hangaru`},card);
  const now=el('button',{type:'button',className:'go',textContent:'OPREMI ODMAH'},card);
  now.onclick=async()=>{try{const [kind,value]=part.key.split(':');if(kind==='addon'){const r=await authClient.rpc('save_addons',{p_list:[...(data.config.addons||[]),Number(value)]});if(r.error)throw r.error}else await equip({...data.config,[kind]:value});next();if(typeof baseRoom!=='undefined'&&baseRoom==='hangar')showLogin()}catch{now.textContent='NIJE SPREMLJENO, POKUŠAJ PONOVNO'}};
  el('button',{type:'button',className:'secondary',textContent:'KASNIJE',onclick:next},card);
}
