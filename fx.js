// DESETKA: postavke (utrka, zvukovi, efekti), sintetizirani arkadni zvukovi i vizualni efekti.
const prefs={sound:true,volume:50,fx:true};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('desetka.prefs')))}catch{}
const applyPrefs=()=>{document.body.classList.toggle('fx',prefs.fx);document.body.classList.toggle('no-fx',!prefs.fx);try{localStorage.setItem('desetka.prefs',JSON.stringify(prefs))}catch{}};
applyPrefs();

// ime: [prioritet, val, note "Hz[>Hz]:sekunde"] ; "n" je šum
const SOUNDS={
  click:[0,'square','660:.03'],menu:[1,'triangle','420:.04,640:.05'],close:[1,'triangle','520>260:.09'],saved:[3,'square','660:.07,880:.07,1320:.12'],
  start:[3,'square','262:.07,392:.07,523:.07,784:.14'],next:[2,'sawtooth','300>900:.12'],confirm:[2,'square','500:.05,750:.07'],right:[4,'square','784:.08,1047:.08,1568:.16'],wrong:[4,'sawtooth','220:.11,165:.18'],finish:[5,'square','523:.1,659:.1,784:.1,1047:.12,784:.08,1047:.26'],
  dossier:[3,'sawtooth','n:.1,110>220:.22'],clue:[3,'sine','880:.08,1175:.08,1760:.14'],final:[4,'sawtooth','98:.18,104:.18,147>294:.3'],reveal:[5,'triangle','196>784:.35,988:.1,1319:.25'],
  launch:[3,'sawtooth','60>240:.4'],fly:[2,'sawtooth','n:.5,120>900:.7'],land:[3,'sine','700>180:.35,330:.1'],planet:[3,'sine','600>1200:.09,1500:.08'],return:[3,'sine','900>200:.4'],
  door:[3,'sawtooth','n:.15,80>130:.3,n:.08'],mech:[2,'square','180:.03,120:.03,240:.05'],install:[3,'square','n:.05,150:.06,300:.06,600:.14'],reward:[5,'triangle','523:.08,784:.08,1047:.08,1568:.1,2093:.22'],
  title:[5,'square','392:.12,523:.12,659:.12,784:.3'],profile:[2,'triangle','330:.07,494:.07,659:.12']};
let audio=null,playing=null,lastSound=['',0];
function play(name,draft=prefs){
  const Ctx=window.AudioContext||window.webkitAudioContext;
  // bez dodira korisnika preglednik ne dopušta zvuk
  if(!draft.sound||!draft.volume||!Ctx||navigator.userActivation?.hasBeenActive===false)return;
  const [priority,type,score]=SOUNDS[name],stamp=Date.now();
  if(name===lastSound[0]&&stamp-lastSound[1]<120)return;
  audio??=new Ctx();if(audio.state==='suspended')audio.resume();
  if(playing&&playing.until>audio.currentTime){if(priority<playing.priority)return;playing.out.disconnect()}
  lastSound=[name,stamp];
  const out=audio.createGain();out.gain.value=draft.volume/100*.18;out.connect(audio.destination);let t=audio.currentTime+.01;
  score.split(',').forEach(part=>{const [note,length]=part.split(':'),d=Number(length),env=audio.createGain();let source;
    env.gain.setValueAtTime(1,t);env.gain.exponentialRampToValueAtTime(.01,t+d);env.connect(out);
    if(note==='n'){source=audio.createBufferSource();const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*d),audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*.5-.25;source.buffer=buffer}
    else{const [from,to]=note.split('>').map(Number);source=audio.createOscillator();source.type=type;source.frequency.setValueAtTime(from,t);if(to)source.frequency.exponentialRampToValueAtTime(to,t+d)}
    source.connect(env);source.start(t);source.stop(t+d);t+=d});
  playing={out,priority,until:t};
}
function flash(kind){if(!prefs.fx)return;const f=el('div',{className:`fx-flash ${kind}`},document.body);f.setAttribute('aria-hidden','true');setTimeout(()=>f.remove(),700)}

// Povezivanje s postojećim radnjama (bez mijenjanja njihove logike).
document.addEventListener('click',e=>{const b=e.target.closest('button,summary');if(!b)return;
  play(b.closest('.parts,.gear')?'mech':b.classList.contains('room')?'menu':b.textContent.includes('POVRATAK U STATISTIČKI')?'return':b.textContent.includes('NAZAD')?'close':'click')},true);
const baseQuestion=question;question=function(date){const i=currentAttempt(date).length;if(i<10)play(i?'next':'start');return baseQuestion(date)};
const baseSummary=summary;summary=async function(...args){await baseSummary(...args);play('finish');flash('gold')};
const baseGrade=showGrade;showGrade=points=>{baseGrade(points);if(points===MAX_SCORE){play('title');flash('gold');return}const kind=points>0?'right':'wrong';play(kind);flash(kind)};
const baseDraw=drawMystery;drawMystery=(box,d,saved)=>{baseDraw(box,d,saved);const kind=d.done?'reveal':saved?'confirm':d.answered>=5?'final':d.answered?'clue':'dossier';play(kind);if(d.done||kind==='final')flash('violet')};
const baseGalaxy=openGalaxy;openGalaxy=attempts=>{play('launch');baseGalaxy(attempts)};
const baseWarp=warp;warp=(layer,done)=>{if(!prefs.fx){done();play('land');return}baseWarp(layer,()=>{done();play('land')});setTimeout(()=>{if(layer.querySelector('canvas'))play('fly')},450)};
const basePlanet=planetDetail;planetDetail=(...args)=>{basePlanet(...args);play('planet')};
const baseEquip=equip;equip=async config=>{await baseEquip(config);play('install')};
const hangarView=FILL.hangar;FILL.hangar=async box=>{play('door');await hangarView(box)};
const baseProfile=showLogin;showLogin=function(){baseProfile();play('profile');if(!authUser)settingsPanel(el('section',{},app))};
new MutationObserver(records=>records.forEach(r=>{
  r.addedNodes.forEach(n=>{if(n.classList?.contains('unlock'))play(n.querySelector('[aria-label="Nova titula"]')?'title':'reward')});
  r.removedNodes.forEach(n=>{if(n.classList?.contains('unlock'))play('close')})})).observe(document.body,{childList:true});

// Postavke računa imaju prednost; prve postavke s uređaja prenose se na račun.
let syncedUser=null;
const basePaint=paintProfileButton;paintProfileButton=function(){basePaint();
  if(!authUser){syncedUser=null;return}
  const stored=authUser.user_metadata?.prefs;
  if(stored){Object.assign(prefs,stored);applyPrefs()}
  else if(syncedUser!==authUser.id&&authClient?.auth?.updateUser)Promise.resolve(authClient.auth.updateUser({data:{prefs}})).catch(console.warn);
  syncedUser=authUser.id;
};
raceMenu.remove(); // postavka utrke sada je na Kontrolnom mostu

function settingsPanel(box){
  const draft={...prefs,race:raceOn()};box.replaceChildren();box.className='settings';
  const block=(icon,title,text,key)=>{const s=el('section',{},box),head=el('div',{},s);el('i',{},head).innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" fill="none" stroke="#32e6dc" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/></svg>`;el('h3',{textContent:title},head);
    const sw=el('button',{type:'button',className:'switch'},head);sw.setAttribute('role','switch');sw.setAttribute('aria-label',title);
    const set=()=>{sw.setAttribute('aria-checked',String(draft[key]));sw.textContent=draft[key]?'UKLJUČENO':'ISKLJUČENO'};sw.onclick=()=>{draft[key]=!draft[key];set();status.textContent='Spremi postavke kako bi vrijedile.'};set();el('p',{textContent:text},s);return s};
  const race=authUser?block('M3 14l12-6 6 2-6 6-4-1-3 4 0-4zM2 8h5M2 19h3','GRUPNA UTRKA','Odaberi želiš li tijekom dnevnog kviza pratiti letjelice ostalih članova svoje grupe.','race'):null;
  const sound=block('M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M19 6q6 6 0 12','ZVUČNE POSTAVKE','Kratki arkadni zvukovi za radnje u igri.','sound');
  const row=el('label',{className:'volume'},sound);el('span',{textContent:'Glasnoća'},row);const slider=el('input',{type:'range',min:0,max:100,value:draft.volume},row),value=el('output',{textContent:`${draft.volume} %`},row);
  slider.oninput=()=>{draft.volume=Number(slider.value);value.textContent=`${draft.volume} %`};
  el('button',{type:'button',className:'secondary',textContent:'TEST ZVUKA',onclick:()=>{lastSound=['',0];playing=null;play('reward',draft);if(!draft.sound)status.textContent='Zvukovi su isključeni.'}},sound);
  block('M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500zM19 3v4M17 5h4','VIZUALNI EFEKTI','Dodatne animacije i efekti, neovisno o zvuku.','fx');
  if(race&&authClient)Promise.resolve(authClient.rpc('grp_list')).then(({data})=>{if(!(data?.length>1)||!race.isConnected)return;const s=el('select',{},race);s.setAttribute('aria-label','Grupa za utrku');data.forEach(g=>el('option',{value:g.id,textContent:g.name},s));s.value=authUser.user_metadata?.race_group||data[0].id;s.onchange=()=>{draft.race_group=s.value}}).catch(console.warn);
  const save=el('button',{type:'button',className:'go',textContent:'SPREMI POSTAVKE'},box),status=el('p',{className:'question-note',role:'status'},box);
  save.onclick=async()=>{
    const {race:raceValue,race_group,...next}=draft;Object.assign(prefs,next);applyPrefs();
    if(authUser){const data={prefs:{...prefs},race:raceValue,...(race_group?{race_group}:{})};const result=await authClient.auth.updateUser({data});if(result.error){status.textContent='Spremljeno na ovom uređaju, ali ne i na računu.';return}authUser=result.data.user;if(!raceValue)raceStop()}
    status.textContent='Postavke su spremljene.';play('saved');
  };
}
FILL.bridge=box=>settingsPanel(box);
