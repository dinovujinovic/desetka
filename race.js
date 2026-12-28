// DESETKA: grupna svemirska utrka i animacija nove titule
let raceBox=null,raceTimer=null,raceOwner='',raceEnd=null;
const raceOn=()=>!!authUser?.user_metadata?.race;

function raceStop(){clearTimeout(raceTimer);raceTimer=null;raceBox?.remove()}
function raceMount(date,parent){
  if(!raceOn()||date!==today()){raceStop();return}
  raceCreate();raceBox.classList.remove('final');
  parent.prepend(raceBox);raceRefresh();
}
function raceCreate(){
  if(raceBox&&raceOwner===authUser.id)return;
  raceOwner=authUser.id;raceBox=document.createElement('section');raceBox.className='race';raceBox.setAttribute('aria-live','off');raceBox.setAttribute('aria-label','Grupna utrka');
}
// Završni ekran: ista utrka (isti element i podaci) iznad rezultata, poredana po bodovima.
function raceFinal(date){
  raceEnd=null;
  if(!authUser||!authClient||date!==today())return;
  raceEnd=document.createElement('div');app.prepend(raceEnd);
  if(!raceOn()){raceStop();return}
  raceCreate();raceBox.classList.add('final');raceEnd.append(raceBox);raceRefresh();
}
function raceNote(text){raceBox.replaceChildren();if(raceBox.classList.contains('final'))return;el('p',{className:'race-note',textContent:text},raceBox)}
let raceRequest=0;
async function raceRefresh(){
  clearTimeout(raceTimer);
  const box=raceBox,user=authUser;if(!box?.isConnected||!user||!raceOn())return;
  const request=++raceRequest,stale=()=>request!==raceRequest||!box.isConnected||authUser?.id!==user.id;
  try{
    if(!document.hidden){
      const groups=await authClient.rpc('grp_list');if(groups.error)throw groups.error;if(stale())return;
      const group=groups.data.find(g=>g.id===user.user_metadata.race_group)||groups.data[0];
      if(!group)raceNote('Nisi ni u jednoj grupi. Pridruži se grupi u profilu.');
      else{
        const state=await authClient.rpc('race_state',{p_group:group.id});if(state.error)throw state.error;if(stale())return;
        const ships=await authClient.rpc('group_ships',{p_group:group.id});if(ships.error)console.warn(ships.error);if(stale())return;
        raceDraw(group,state.data.map(r=>({...r,ship:ships.data?.find(s=>s.user_id===r.id)?.config})),user.id);
      }
    }
  }catch(error){console.warn(error);if(!stale())raceNote('Utrka trenutačno nije dostupna.')}
  const final=box.classList.contains('final');
  // Na kraju se osvježava rjeđe, a staje kad su svi u cilju.
  if(!stale()&&!(final&&box.querySelector('.lane')&&!box.querySelector('.lane:not(.done)')))raceTimer=setTimeout(raceRefresh,final?10000:4000);
}
// Staza jednog igrača. Istu koristi i pregled u Hangaru, pa letjelica svugdje izgleda jednako.
function raceLane(track,id,avatar){const lane=el('div',{},track);lane.dataset.id=id;const pos=el('div',{className:'race-pos'},lane),ship=el('div',{className:'ship'},pos);el('i',{},ship);const tag=el('span',{},ship);avatarNode(avatar,tag);el('b',{},tag);return lane}
function raceShip(lane,config){const look=JSON.stringify(config||{});if(lane.look!==look){lane.look=look;lane.querySelector('i').replaceChildren(SHIP3D.picture(config||{},{view:'race',W:112,H:60,zoom:1.1,dx:14,moving:true}))}}
function raceMove(lane,points,name){
  const faster=points>Number(lane.dataset.points);lane.dataset.points=points;lane.className=`${name}${points>=70&&name.includes(' live')?' warp':''}`;
  const pos=lane.querySelector('.race-pos');void pos.offsetWidth;pos.style.transform=`translateX(${Math.min(100,points)}%)`;
  if(faster){lane.classList.add('boost');setTimeout(()=>lane.classList.remove('boost'),900)}
}
function raceDraw(group,rows,me){
  if(rows.length<2){raceNote(`${group.name}: još nema drugih članova za utrku.`);return}
  let track=raceBox.querySelector('.race-track');
  if(!track||track.dataset.group!==group.id){
    raceBox.replaceChildren();el('p',{className:'race-title'},raceBox);track=el('div',{className:'race-track'},raceBox);track.dataset.group=group.id;
    el('p',{className:'race-note'},raceBox);
  }
  const final=raceBox.classList.contains('final'),ranked=rows.filter(r=>r.status!=='idle').sort((a,b)=>b.points-a.points);
  const place=r=>ranked.findIndex(x=>x.points===r.points)+1;
  raceBox.querySelector('.race-title').textContent=`${final?'POREDAK UTRKE':'UTRKA'}: ${group.name}`;
  raceBox.querySelector('.race-note').textContent=rows.some(r=>r.id!==me&&r.status!=='idle')?(final&&ranked.length&&rows.some(r=>r.status!=='done')?'Poredak je privremen dok svi ne završe.':''):'Nitko drugi danas još nije započeo rundu.';
  const lanes=new Map([...track.children].map(x=>[x.dataset.id,x]));
  [...rows].sort((a,b)=>(b.id===me)-(a.id===me)).forEach(r=>{
    let lane=lanes.get(r.id);lanes.delete(r.id);
    if(!lane){lane=raceLane(track,r.id,r.avatar_id);lane.dataset.points=r.points}
    raceShip(lane,r.ship);
    const status={idle:'neaktivan',paused:'stao',done:'cilj',live:final?'u utrci':''}[r.status];
    lane.style.order=final?(r.status==='idle'?99:place(r)):'';
    const rank=final&&r.status!=='idle'?`${place(r)}. `:'';
    lane.querySelector('b').textContent=`${rank}${r.id===me?'TI':r.nickname} · ${r.status==='idle'?status:`${bod(r.points)} bod.${status?' · '+status:''}`}`;
    raceMove(lane,r.points,`lane ${r.status}${r.id===me?' me':''}`);
  });
  lanes.forEach(x=>x.remove());
}

// Postavke: mali bočni izbornik, spremljen u korisnički račun.
const raceMenu=document.createElement('div');raceMenu.className='race-menu';raceMenu.hidden=true;
const raceToggle=el('button',{type:'button',className:'race-gear',textContent:'🚀',title:'Grupna utrka'},raceMenu);raceToggle.setAttribute('aria-label','Postavke grupne utrke');
const racePanel=el('div',{className:'race-panel'},raceMenu);racePanel.hidden=true;document.body.append(raceMenu);
async function raceSave(data){
  const {data:result,error}=await authClient.auth.updateUser({data});
  if(error){console.warn(error);el('p',{textContent:'Postavku trenutačno nije moguće spremiti.'},racePanel);return}
  authUser=result.user;raceMenuDraw();
  const question=app.querySelector('.timer-row');
  if(raceOn()&&question)raceMount(today(),app);else if(raceOn()&&raceEnd?.isConnected)raceFinal(today());else if(!raceOn())raceStop();else raceRefresh();
}
async function raceMenuDraw(){
  racePanel.replaceChildren();
  [['UKLJUČI GRUPNU UTRKU',true],['ISKLJUČI GRUPNU UTRKU',false]].forEach(([textContent,race])=>{const b=el('button',{type:'button',textContent,className:raceOn()===race?'active':'',onclick:()=>raceSave({race})},racePanel);b.setAttribute('aria-pressed',String(raceOn()===race))});
  const {data}=await authClient.rpc('grp_list');
  if(data?.length>1&&!racePanel.querySelector('select')){const s=el('select',{onchange:()=>raceSave({race_group:s.value})},racePanel);s.setAttribute('aria-label','Grupa za utrku');data.forEach(g=>el('option',{value:g.id,textContent:g.name},s));s.value=authUser.user_metadata.race_group||data[0].id}
}
raceToggle.onclick=()=>{racePanel.hidden=!racePanel.hidden;if(!racePanel.hidden)raceMenuDraw()};
function raceMenuSync(){raceMenu.hidden=!authUser;if(!authUser){racePanel.hidden=true;raceStop()}}
raceMenuSync();

// Nova titula: my_knowledge vraća 'fresh' samo pri prvom upisu u bazu, pa se ne ponavlja.
async function celebrateTitles(){
  const userId=authUser?.id;const {data,error}=await authClient.rpc('my_knowledge');
  if(error){console.warn(error);return}
  if(!data?.fresh?.length||authUser?.id!==userId)return;
  setTimeout(()=>{
    const back=el('div',{className:'unlock'},document.body),card=el('div',{role:'dialog'},back);card.setAttribute('aria-label','Nova titula');
    el('p',{textContent:'NOVA TITULA OTKLJUČANA!'},card);data.fresh.forEach(name=>{const t=data.titles.find(x=>x.title===name);if(t)titleMedal(t,card);el('strong',{textContent:name},card)});
    const close=el('button',{type:'button',className:'go',textContent:'SUPER!',onclick:()=>back.remove()},card);close.focus();
  },900);
}
