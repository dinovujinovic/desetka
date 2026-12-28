// DESETKA: postavke (utrka, zvukovi, efekti), sintetizirani arkadni zvukovi i vizualni efekti.
const prefs={sound:true,volume:50,fx:true};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('desetka.prefs')))}catch{}
const applyPrefs=()=>{document.body.classList.toggle('fx',prefs.fx);document.body.classList.toggle('no-fx',!prefs.fx);try{localStorage.setItem('desetka.prefs',JSON.stringify(prefs))}catch{}};
applyPrefs();

// Zvučni potpis DESETKE: motiv „1–0” je skok za decimu (deset stupnjeva ljestvice), a deset pitanja su deset tonova.
// Visine su polutonovi iznad tona A3; zrak je u hercima.
const SCALE=[0,3,5,7,10,12,15,17,19,22],tenth=s=>s+([3,10].includes(s%12)?16:15);
const glass=(at,d,s,gain=1,ratio=2,to=s)=>['glass',at,d,s,to,gain,ratio],hull=(at,d,s,to,gain=1)=>['hull',at,d,s,to,gain],air=(at,d,from,to,gain=1)=>['air',at,d,from,to,gain],data=(at,d,s,to,gain=1)=>['data',at,d,s,to,gain];
const oneZero=(at,s,gain=1,d=.4)=>[glass(at,.1,s,gain),glass(at+.09,d,tenth(s),gain)];
// ime: [prioritet, (argument) => slojevi]
const SOUNDS={
  click:[0,()=>[air(0,.03,3200,2400,1),glass(0,.06,24,1.1,3.01)]],
  option:[1,(n=0)=>[air(0,.03,3200,2400,.8),glass(0,.14,[12,15,19,22][n%4],1.3)]],
  menu:[1,()=>[glass(0,.06,12),glass(.045,.12,27)]],
  close:[1,()=>[glass(0,.06,27),glass(.045,.12,12)]],
  saved:[3,()=>[data(0,.09,12,36,.4),...oneZero(.08,12,.8,.25)]],
  start:[3,()=>[hull(0,.5,-24,0,.9),air(0,.45,200,2600,.5),data(.12,.24,12,36,.4),...oneZero(.38,0,1,.5)]],
  next:[2,(n=0)=>[air(0,.16,500,3200,.7),glass(.06,.16,SCALE[n%10],1.1)]],
  confirm:[2,()=>[hull(0,.1,7,-19,1.8),air(0,.04,2600,1200,1.1),data(.05,.08,12,24,.7)]],
  right:[4,(n=0,points=10)=>[...oneZero(0,SCALE[n%10],.6+points*.04,.35),...(points>=10?[glass(.17,.3,tenth(SCALE[n%10])+12,.35),data(.17,.14,24,43,.22)]:[])]],
  wrong:[4,()=>[hull(0,.4,-3,-24,1),glass(0,.16,6,.45,1.41),glass(.02,.2,7,.45,1.41),air(.06,.3,900,150,.5)]],
  // Rezultat odsvira tvojih deset odgovora: točni zvone, promašaj je samo muk trupa.
  finish:[5,(points=[])=>{const end=points.length*.1,perfect=points.length===10&&points.every(p=>p>=10);
    return[...points.flatMap((p,i)=>p>0?[glass(i*.1,.18,SCALE[i%10],.4+p*.05)]:[hull(i*.1,.07,-12,-22,.6)]),...oneZero(end,0,.9,.8),glass(end+.09,.9,24,.6),...(perfect?[hull(end,.9,-24,-12,.8),glass(end+.18,.9,31,.6),glass(end+.27,1,36,.6),data(end+.2,.5,24,48,.3)]:[])]}],
  ten:[5,()=>[hull(0,.5,-24,-12,.7),...oneZero(0,0),...oneZero(.18,12),glass(.36,.8,36,.7),data(.3,.3,24,48,.25)]],
  dossier:[3,()=>[air(0,.18,300,1400,.8),hull(.05,.35,-24,-18,.8),glass(.14,.4,6,.5,1.41)]],
  clue:[3,()=>[glass(0,.12,12,.8,1.41),glass(.1,.12,18,.7,1.41),glass(.2,.45,27,.8,1.41)]],
  final:[4,()=>[hull(0,.16,-24,-23,1),hull(.2,.16,-24,-22,1),hull(.4,.4,-24,-10,1),air(.2,.55,300,3000,.6),glass(.6,.35,18,.5,1.41)]],
  reveal:[5,()=>[air(0,.35,300,4000,.8),hull(0,.35,-24,-5,.7),...oneZero(.3,3,.9,.6),...oneZero(.42,7,.8,.7),glass(.6,.8,31,.5)]],
  launch:[3,()=>[hull(0,.55,-29,2,1),air(0,.55,120,2000,.9)]],
  fly:[2,()=>[air(0,1,250,4200,.9),hull(0,.95,-12,12,.6),data(.35,.5,12,36,.18)]],
  land:[3,()=>[hull(0,.32,7,-24,.9),air(0,.35,1800,150,.7),glass(.28,.4,0,.7,1.41)]],
  planet:[3,()=>[glass(0,.5,19,.8,1.41),glass(.09,.45,34,.5,1.41)]],
  return:[3,()=>[air(0,.3,3200,300,.7),glass(0,.09,27,.7),glass(.08,.25,12,.7)]],
  door:[3,()=>[air(0,.22,1600,300,.9),hull(.05,.34,-26,-14,.8),hull(.4,.12,-5,-29,1),air(.4,.06,900,300,.6)]],
  mech:[2,()=>[hull(0,.05,5,-12,.8),air(0,.03,2600,1500,1),glass(.05,.09,17,1,1.41)]],
  install:[3,()=>[air(0,.05,1200,400,.8),hull(0,.1,5,-22,1),glass(.03,.14,9,.6,1.41),...oneZero(.17,7,.8,.35)]],
  reward:[5,()=>[data(0,.12,12,36,.3),...oneZero(.06,0,.9,.2),...oneZero(.24,12,.9,.5),glass(.42,.5,31,.4)]],
  title:[5,()=>[hull(0,.6,-24,-12,.8),...oneZero(0,7,.9,.25),...oneZero(.2,12,.9,.25),...oneZero(.4,19,.9,.7),glass(.58,.7,24,.6)]],
  profile:[2,()=>[data(0,.14,12,31,.35),glass(.12,.09,12,.6),glass(.2,.2,19,.6)]]};
const VOICES={
  // Staklo i metal: FM ton kojem se boja gasi brže od glasnoće.
  glass(ctx,env,t,d,s,to,ratio){const o=ctx.createOscillator(),m=ctx.createOscillator(),depth=ctx.createGain(),f=hz(s);
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(hz(to),t+d);m.frequency.value=f*ratio;depth.gain.setValueAtTime(f*2.4,t);depth.gain.exponentialRampToValueAtTime(f*.05,t+d*.7);
    m.connect(depth).connect(o.frequency);o.connect(env);return[o,m]},
  // Motor i trup: dvije razdešene pile kroz rezonantni filtar.
  hull(ctx,env,t,d,s,to){const low=ctx.createBiquadFilter();low.Q.value=7;low.frequency.setValueAtTime(hz(s)*5,t);low.frequency.exponentialRampToValueAtTime(hz(to)*5,t+d);low.connect(env);
    return[-9,9].map(cents=>{const o=ctx.createOscillator();o.type='sawtooth';o.detune.value=cents;o.frequency.setValueAtTime(hz(s),t);o.frequency.exponentialRampToValueAtTime(hz(to),t+d);o.connect(low);return o})},
  // Zrak: šum kroz uski klizni pojas.
  air(ctx,env,t,d,from,to){const o=ctx.createBufferSource(),band=ctx.createBiquadFilter();o.buffer=ctx.noise;o.loop=true;band.type='bandpass';band.Q.value=2.5;band.frequency.setValueAtTime(from,t);band.frequency.exponentialRampToValueAtTime(to,t+d);o.connect(band).connect(env);return[o]},
  // Brodsko računalo: niz skokovitih tonova, uvijek istim redom.
  data(ctx,env,t,d,s,to){const o=ctx.createOscillator();o.type='square';for(let k=0;k*.024<d;k++)o.frequency.setValueAtTime(hz(s+k*7%(to-s)),t+k*.024);o.connect(env);return[o]}};
const LEVEL={glass:.34,hull:.19,air:.7,data:.1},hz=s=>220*2**(s/12);
let audio=null,playing=null,lastSound=['',0];
// Zajednički izlaz: blago stepenast signal kao iz starog automata i kratka stereo jeka hangara.
function createAudio(){
  const ctx=new (window.AudioContext||window.webkitAudioContext)(),input=ctx.createGain(),steps=ctx.createWaveShaper(),limit=ctx.createDynamicsCompressor(),both=ctx.createChannelMerger(2);
  steps.curve=Float32Array.from({length:4096},(_,i)=>{const x=i/2047.5-1;return .72*x+.28*Math.round(x*22)/22});limit.threshold.value=-9;limit.ratio.value=8;limit.attack.value=.002;limit.release.value=.12;
  input.connect(steps).connect(limit).connect(ctx.destination);
  [.13,.19].forEach((time,side)=>{const delay=ctx.createDelay(.5),dark=ctx.createBiquadFilter(),again=ctx.createGain(),send=ctx.createGain();delay.delayTime.value=time;dark.frequency.value=2400;again.gain.value=.34;send.gain.value=.3;input.connect(send).connect(delay).connect(dark).connect(again).connect(delay);dark.connect(both,0,side)});both.connect(limit);
  ctx.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const noise=ctx.noise.getChannelData(0);for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1;
  ctx.input=input;return ctx;
}
function play(name,draft=prefs,...args){
  // bez dodira korisnika preglednik ne dopušta zvuk
  if(!draft.sound||!draft.volume||!(window.AudioContext||window.webkitAudioContext)||navigator.userActivation?.hasBeenActive===false)return;
  const [priority,layers]=SOUNDS[name],stamp=Date.now();
  if(name===lastSound[0]&&stamp-lastSound[1]<120)return;
  audio??=createAudio();if(audio.state==='suspended')audio.resume();
  if(playing&&playing.until>audio.currentTime){if(priority<playing.priority)return;playing.out.gain.setTargetAtTime(0,audio.currentTime,.012)}
  lastSound=[name,stamp];
  const out=audio.createGain(),start=audio.currentTime+.01;out.gain.value=draft.volume/100;out.connect(audio.input);let until=start;
  layers(...args).forEach(([voice,at,d,from,to,gain,colour])=>{const env=audio.createGain(),t=start+at,peak=gain*LEVEL[voice],rise=voice==='air'?d*.3:.004;
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(peak,t+rise);env.gain.exponentialRampToValueAtTime(peak*.004,t+d);env.connect(out);
    VOICES[voice](audio,env,t,d,from,to,colour).forEach(o=>{o.start(t);o.stop(t+d)});until=Math.max(until,t+d)});
  playing={out,priority,until};
}
function flash(kind){if(!prefs.fx)return;const f=el('div',{className:`fx-flash ${kind}`},document.body);f.setAttribute('aria-hidden','true');setTimeout(()=>f.remove(),700)}

// Povezivanje s postojećim radnjama (bez mijenjanja njihove logike).
document.addEventListener('click',e=>{const b=e.target.closest('button,summary');if(!b)return;
  const list=b.closest('.options');if(list){play('option',prefs,[...list.children].indexOf(b));return}
  play(b.matches('.confirm-answer')?'confirm':b.closest('.parts,.gear')?'mech':b.closest('.id-keys')?'menu':b.textContent.includes('POVRATAK NA PROFIL')?'return':b.textContent.includes('NAZAD')?'close':'click')},true);
let step=0;
const baseQuestion=question;question=function(date){const i=currentAttempt(date).length;if(i<10){step=i;play(i?'next':'start',prefs,i)}return baseQuestion(date)};
const baseSummary=summary;summary=async function(...args){await baseSummary(...args);play('finish',prefs,args[1].map(r=>Number(r.p)||0));flash('gold')};
const baseGrade=showGrade;showGrade=points=>{baseGrade(points);if(points===MAX_SCORE){play('ten');flash('gold');return}const kind=points>0?'right':'wrong';play(kind,prefs,step,points);flash(kind)};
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
raceMenu.remove(); // postavka utrke sada je u postavkama profila

function settingsPanel(box){
  const draft={...prefs,race:raceOn()};box.replaceChildren();box.className='settings';
  const block=(icon,title,text,key)=>{const s=el('section',{},box),head=el('div',{},s);el('i',{},head).innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" fill="none" stroke="#32e6dc" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/></svg>`;el('h3',{textContent:title},head);
    const sw=el('button',{type:'button',className:'switch'},head);sw.setAttribute('role','switch');sw.setAttribute('aria-label',title);
    const set=()=>{sw.setAttribute('aria-checked',String(draft[key]));sw.textContent=draft[key]?'UKLJUČENO':'ISKLJUČENO'};sw.onclick=()=>{draft[key]=!draft[key];set();status.textContent='Spremi postavke kako bi vrijedile.'};set();el('p',{textContent:text},s);return s};
  const race=authUser?block('M3 14l12-6 6 2-6 6-4-1-3 4 0-4zM2 8h5M2 19h3','GRUPNA UTRKA','Odaberi želiš li tijekom dnevnog kviza pratiti letjelice ostalih članova svoje grupe.','race'):null;
  const sound=block('M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M19 6q6 6 0 12','ZVUČNE POSTAVKE','Kratki arkadni zvukovi za radnje u igri.','sound');
  const row=el('label',{className:'volume'},sound);el('span',{textContent:'Glasnoća'},row);const slider=el('input',{type:'range',min:0,max:100,value:draft.volume},row),value=el('output',{textContent:`${draft.volume} %`},row);
  slider.oninput=()=>{draft.volume=Number(slider.value);value.textContent=`${draft.volume} %`};
  el('button',{type:'button',className:'secondary',textContent:'TEST ZVUKA',onclick:()=>{lastSound=['',0];playing=null;play('ten',draft);if(!draft.sound)status.textContent='Zvukovi su isključeni.'}},sound);
  block('M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500zM19 3v4M17 5h4','VIZUALNI EFEKTI','Dodatne animacije i efekti, neovisno o zvuku.','fx');
  if(race&&authClient)Promise.resolve(authClient.rpc('grp_list')).then(({data})=>{if(!(data?.length>1)||!race.isConnected)return;const s=el('select',{},race);s.setAttribute('aria-label','Grupa za utrku');data.forEach(g=>el('option',{value:g.id,textContent:g.name},s));s.value=authUser.user_metadata?.race_group||data[0].id;s.onchange=()=>{draft.race_group=s.value}}).catch(console.warn);
  const save=el('button',{type:'button',className:'go',textContent:'SPREMI POSTAVKE'},box),status=el('p',{className:'question-note',role:'status'},box);
  save.onclick=async()=>{
    const {race:raceValue,race_group,...next}=draft;Object.assign(prefs,next);applyPrefs();
    if(authUser){const data={prefs:{...prefs},race:raceValue,...(race_group?{race_group}:{})};const result=await authClient.auth.updateUser({data});if(result.error){status.textContent='Spremljeno na ovom uređaju, ali ne i na računu.';return}authUser=result.data.user;if(!raceValue)raceStop()}
    status.textContent='Postavke su spremljene.';play('saved');
  };
}
