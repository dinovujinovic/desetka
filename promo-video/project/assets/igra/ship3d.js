// DESETKA: pikselni 3D model letjelice. Isti model crta Hangar, kartice dodataka i utrku.
// Osi: x prema pramcu, y gore, z prema desnom boku. Šifre dijelova dolaze iz baze (my_hangar).
const SHIP3D=(()=>{
const INK=['#32e6dc','#3b82f6','#ffb35c','#eef2ff','#ff6fb5','#6ee7a0','#8d5aff','#d04fd8','#e5c45a','#aab4dd','#5cc8ff','#ff8a65','#a3e635'];
const SPECIAL={cosmic:['#2a1166','#3b4fd8','#9b6bff'],supernova:['#fff6a8','#ffc21a','#ff6a1a'],cyber:['#39ff14','#00e6a8','#00b8d9'],nebula:['#ff6fd8','#9d4dff','#3b82f6'],plasma:['#ff2442','#b026ff','#ff8a1a']};
const BADGE={core:['Prirodne znanosti','#6ee7a0'],cosmic:['Geografija','#5cc8ff'],digital:['Informatika i tehnologija','#32e6dc'],legend:['Zanimljivosti iz svijeta','#ffd166']};
const FLAME=['#3b9dff','#ff9a3d','#a06bff','#5df0a0','#5cc8ff','#ffd166'];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const STEEL=hex('#66719f'),DARK=hex('#232a4d'),WHITE=hex('#eef2ff'),GOLD=hex('#ffd166'),GLASS=hex('#32e6dc'),RED=hex('#ff5470'),NIGHT=hex('#0d1130');
const num=v=>Number(v)||0;

// ---------- Trup: presjeci [x, poluširina, visina, dubina] ----------
const HULLS=[
 [[-30,6,5,4],[-24,9,7,5],[-4,10,8,6],[14,8,6,5],[28,4.5,3.4,3],[38,1,.8,.8]],
 [[-30,5,4.5,3],[-20,8,6.5,4],[4,7.5,6.5,4.5],[20,5,4,3],[34,2.4,1.8,1.6],[48,.4,.4,.4]],
 [[-33,11,7,6],[-28,14,9.5,8],[2,14,9.5,8],[12,11,7.5,6.5],[30,9,5,5],[36,6,2.5,2.5]]];
const at=(hull,x)=>{const s=HULLS[hull];let i=1;while(i<s.length-1&&s[i][0]<x)i++;const a=s[i-1],b=s[i],k=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));return{w:a[1]+(b[1]-a[1])*k,t:a[2]+(b[2]-a[2])*k,b:a[3]+(b[3]-a[3])*k}};

// Vrh krila (x,y,z) i mjesto za oznaku na krilu, po vrsti krila.
const TIP=[[-26,1,21],[-15,6,17],[-33,-1,37],[-6,4,29],[8,4,33],[-11,7,40]],MARK=[[-18,13,6],[-9,11,6],[-13,17,8],[-5,18,9],[-6,16,8],[-3,15,7]];

function build(c={},t=0){
  const F=[],hull=Math.min(2,num(c.hull)),wings=num(c.wings),engine=num(c.engine),extra=num(c.extra),addons=new Set((c.addons||[]).map(Number)),S=x=>at(hull,x);
  const special=SPECIAL[c.paint]?.map(hex),paint=special?special[1]:/^#[0-9a-f]{6}$/i.test(c.paint)?hex(c.paint):c.paint==='gold'?hex('#f4f1de'):num(c.paint)?hex(INK[num(c.paint)-1]||INK[6]):hex('#8d5aff');
  const lum=(paint[0]*.3+paint[1]*.6+paint[2]*.1)/255,trim=lum>.72?hex('#3a4685'):WHITE,flame=hex(FLAME[engine]||FLAME[0]);
  let tag='hull';
  const face=(p,col,o={})=>F.push({p,c:col,tag,...o});
  // Zatvoreno tijelo od dvije mnogokutne plohe jednake duljine.
  const solid=(a,b,col,o)=>{face(a,col,o);face(b,col,o);a.forEach((v,i)=>{const j=(i+1)%a.length;face([v,a[j],b[j],b[i]],col,o)})};
  const box=(x0,x1,y0,y1,z0,z1,col,o)=>solid([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],col,o);
  const ring=(x,r,y,z,n=8)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n;return[x,y+Math.cos(a)*r,z+Math.sin(a)*r]});
  const tube=(x0,r0,x1,r1,y,z,col,o,n)=>solid(ring(x0,r0,y,z,n),ring(x1,r1,y,z,n),col,o);
  const both=f=>[1,-1].forEach(f);
  // Krilna ploča: tlocrt [x, z], visina y0 + nagib*(z-6).
  const plate=(s,pts,y0,tilt,h,col,o)=>{const lift=z=>y0+tilt*(z-6);solid(pts.map(([x,z])=>[x,lift(z)-h/2,s*z]),pts.map(([x,z])=>[x,lift(z)+h/2,s*z]),col,o)};
  const glow={e:1},painted={f:special?'grad':'panel',g:special};

  // TRUP
  const oct=([x,w,h,b])=>[[x,h,w*.5],[x,h*.35,w],[x,-b*.35,w],[x,-b,w*.5],[x,-b,-w*.5],[x,-b*.35,-w],[x,h*.35,-w],[x,h,-w*.5]];
  const sec=HULLS[hull].map(oct);
  sec.slice(1).forEach((b,i)=>b.forEach((v,j)=>{const k=(j+1)%8;face([sec[i][j],sec[i][k],b[k],v],paint,painted)}));
  face(sec[0],DARK);face(sec.at(-1),trim);
  const cx=[8,4,12][hull],c0=S(cx),c1=S(cx+7),c2=S(cx+15);
  const dome=[[cx,2.6,c0.t-.5],[cx+3,3.4,c0.t+3],[cx+8,3,c1.t+3],[cx+15,1.4,c2.t]].map(([x,w,y])=>[[x,S(x).t-1.5,w+1],[x,y,w*.6],[x,y,-w*.6],[x,S(x).t-1.5,-w-1]]);
  dome.slice(1).forEach((b,i)=>b.slice(1).forEach((v,j)=>face([dome[i][j],dome[i][j+1],v,b[j]],GLASS,{e:.35})));
  both(s=>{const a=S(-22),b=S(0);face([[-22,1.2,s*(a.w+.3)],[0,1.2,s*(b.w+.3)],[0,-.4,s*(b.w+.3)],[-22,-.4,s*(a.w+.3)]],trim)});
  if(hull===1)both(s=>solid([[30,-1,s*2.5],[20,-1,s*4.5],[20,-3,s*4.5]],[[40,-1.5,s*3],[24,-1.5,s*8],[24,-3,s*8]],STEEL));
  if(hull===2)both(s=>{box(-24,-2,-4,3,s*14,s*17,STEEL);[-20,-14,-8].forEach(x=>box(x,x+3,-1,1.5,s*17,s*17.6,GLASS,{e:.7}))});

  // KRILA
  tag='wings';
  if(!wings){both(s=>{plate(s,[[-3,5],[-24,5],[-31,20],[-22,20]],0,.05,1.4,paint,painted);box(-32,-19,-.6,2.2,s*19.5,s*22,trim)});
    const y=S(-20).t;solid([[-14,y-1,.6],[-28,y-1,.6],[-32,y+8,.6],[-26,y+8,.6]],[[-14,y-1,-.6],[-28,y-1,-.6],[-32,y+8,-.6],[-26,y+8,-.6]],paint)}
  if(wings===1)both(s=>{plate(s,[[4,5],[-19,5],[-20,16],[-7,16]],0,0,2,paint,{f:'race',k:WHITE});solid([[-5,-3,s*16],[-22,-3,s*16],[-24,8,s*18.5],[-14,8,s*18.5]],[[-5,-3,s*17.5],[-22,-3,s*17.5],[-24,8,s*20],[-14,8,s*20]],paint);box(-22,-13,8,9.2,s*18,s*20.5,RED,{e:.5})});
  if(wings===2)both(s=>{plate(s,[[12,5],[-12,5],[-37,37],[-31,37]],0,-.05,1.2,paint,painted);plate(s,[[13.5,5],[11.5,5],[-31.5,37],[-29.5,37]],.4,-.05,1.4,WHITE,{e:.3});plate(s,[[-20,5],[-28,5],[-33,15],[-30,15]],2,.55,1,trim)});
  if(wings===3)both(s=>{plate(s,[[4,5],[-14,5],[-14,28],[1,28]],-3,0,1.4,paint,{f:'band',k:RED});plate(s,[[4,9],[-14,9],[-14,28],[1,28]],7,0,1.4,paint,{f:'band',k:RED});[10,26].forEach(z=>[-11,-1].forEach(x=>box(x-.7,x+.7,-3,7,s*(z-.7),s*(z+.7),WHITE)));box(-15,2,-3.5,7.6,s*28,s*29,trim)});
  if(wings===4)both(s=>{const blue=hex('#5cc8ff');plate(s,[[-5,5],[-27,5],[4,33],[12,33]],0,.12,1.3,paint,painted);plate(s,[[-3,5],[-5.5,5],[11,33],[14,33]],.1,.12,1.8,blue,glow);plate(s,[[-26.5,5],[-29,5],[2,33],[4.5,33]],.1,.12,1.8,blue,glow);box(0,17,2,4.6,s*32.5,s*34.5,WHITE,{e:.6})});
  if(wings===5)both(s=>[[[14,0],[-14,-7],40],[[-1,-14],[-27,-20],35],[[-15,-27],[-38,-32],27]].forEach(([r,e,z],i)=>{const y=1-i*.7,k=.2-i*.03;plate(s,[[r[0],5],[r[1],5],[e[0],z],[e[1],z]],y,k,1.3,paint,painted);plate(s,[[r[0]+1.8,5],[r[0]-.6,5],[e[1]-.4,z],[e[1]+1.8,z]],y+.1,k,1.9,GOLD,{e:.35});if(i<2)plate(s,[[r[1],8],[r[1]-3,8],[e[0]-6,z-7],[e[0],z-5]],y-.4,k,.4,GLASS,{e:1,a:.45})}));
  if(addons.has(40)){tag='addon:40';const v=hex('#b79bff');both(s=>{const x=[22,18,24][hull];plate(s,[[x+4,3],[x-6,3],[x-13,19],[x-9,19]],1,.35,1,v,{e:.9,a:.6});plate(s,[[x+5,3],[x+3.5,3],[x-9.5,19],[x-8,19]],1.1,.35,1.4,WHITE,glow)})}

  // MOTOR
  tag='engine';const tail=HULLS[hull][0][0],nozzles=[];
  const jet=(y,z,r,len=6)=>{tube(tail-len,r*1.15,tail+3,r*.85,y,z,STEEL);tube(tail-len-.3,r*.85,tail-len+.2,r*.85,y,z,flame,glow);nozzles.push([tail-len,y,z,r])};
  if(engine<=0||engine>5)jet(0,0,4);
  if(engine===1)both(s=>{jet(0,s*5.5,3.4,8);tube(tail-3,4.3,tail-1,4.3,0,s*5.5,RED)});
  if(engine===2){jet(0,0,3.6,11);[0,1,2].forEach(i=>tube(tail-3-i*3,6.5-i,tail-1.6-i*3,6.5-i,0,0,i%2?DARK:flame,i%2?{}:glow));both(s=>box(tail-9,tail+2,-1,1,s*5.5,s*7,STEEL))}
  if(engine===3){jet(0,0,2.6,5);const a0=t*.6;for(let i=0;i<10;i++){const a=a0+i*Math.PI/5,b=a+.5,p=(x,r,q)=>[x,Math.cos(q)*r,Math.sin(q)*r];solid([p(tail-9,8,a),p(tail-9,10,a),p(tail-9,10,b),p(tail-9,8,b)],[p(tail-6,8,a),p(tail-6,10,a),p(tail-6,10,b),p(tail-6,8,b)],i%2?STEEL:flame,i%2?{}:glow)}both(s=>box(tail-8,tail+3,-.7,.7,s*3,s*9,STEEL))}
  if(engine===4){[-7,0,7].forEach((z,i)=>{box(tail-6,tail+3,-2.2,2.2,z-2.2,z+2.2,STEEL);box(tail-6.4,tail-6,-1.6,1.6,z-1.6,z+1.6,flame,glow);nozzles.push([tail-6.5,0,z,1.9]);const y=6+Math.sin(t*2+i*2)*1.2;box(tail-5,tail-2.5,y,y+2.5,z-1.2,z+1.2,WHITE,{e:.8})})}
  if(engine===5){solid([[tail-9,-3.5,-12],[tail-9,3.5,-12],[tail-9,3.5,12],[tail-9,-3.5,12]],[[tail+3,-3,-6],[tail+3,3,-6],[tail+3,3,6],[tail+3,-3,6]],GOLD);box(tail-9.5,tail-9,-2.3,2.3,-10.5,10.5,hex('#fff2b8'),glow);[-8,0,8].forEach(z=>nozzles.push([tail-9.5,0,z,3]));both(s=>solid([[tail-13,7,s*11],[tail-6,3,s*11],[tail+1,3,s*9]],[[tail-13,7,s*12.2],[tail-6,3,s*12.2],[tail+1,3,s*10.2]],GOLD))}
  const pods=[];
  if(addons.has(15)){tag='addon:15';const z=[14,12,20][hull],o=hex('#ffb35c');both(s=>{tube(-28,2.6,-10,3.2,-6,s*z,STEEL);tube(-10,3.2,-5,.8,-6,s*z,trim);tube(-28.5,2,-28,2,-6,s*z,o,glow);tube(-20,3.5,-18,3.5,-6,s*z,o,{e:.4});box(-20,-13,-6,-1,s*(z-4),s*(z-3),STEEL);pods.push([-28.5,-6,s*z,1.9])})}
  if(addons.has(50)){tag='addon:50';const g=hex('#39ff14');[45,135,225,315].forEach(d=>{const a=d*Math.PI/180,p=(x,r,q=0)=>[x,Math.cos(a+q)*r,Math.sin(a+q)*r];solid([p(tail+10,7,-.08),p(tail,6,-.08),p(tail-15,14,-.05),p(tail-6,14,-.05)],[p(tail+10,7,.08),p(tail,6,.08),p(tail-15,14,.05),p(tail-6,14,.05)],DARK);solid([p(tail-15,14,-.07),p(tail-6,14,-.07),p(tail-6,15.5,-.07),p(tail-15,15.5,-.07)],[p(tail-15,14,.07),p(tail-6,14,.07),p(tail-6,15.5,.07),p(tail-15,15.5,.07)],g,glow)})}

  // OPREMA: stražnji dio leđa, x oko -20
  tag='extra';const y=S(-20).t,blink=Math.sin(t*4)>0;
  if(extra===1){box(-21,-19,y-1,y+2,-2,2,STEEL);box(-20.5,-19.5,y,y+17,-.5,.5,WHITE);[[8,5],[12,3.5]].forEach(([h,w])=>box(-20.4,-19.6,y+h,y+h+1,-w,w,STEEL));box(-21,-19,y+17,y+19,-1,1,RED,{e:blink?1:.2})}
  if(extra===2){const x=[20,16,22][hull],q=S(x);both(s=>{box(x-5,x+2,-2,3,s*(q.w),s*(q.w+3),STEEL);box(x-3,x,-1,2,s*(q.w+3),s*(q.w+4),hex('#5cc8ff'),glow)})}
  if(extra===3){box(-22,-18,y-1,y+5,-1.5,1.5,STEEL);const a=t*1.4,r=(u,v,h)=>[-20+Math.cos(a)*u-Math.sin(a)*v,y+h,Math.sin(a)*u+Math.cos(a)*v];[[-8,2.5,-4,0],[-4,0,4,0],[4,0,8,2.5]].forEach(([v0,u0,v1,u1],i)=>solid([r(u0,v0,5),r(u1,v1,5),r(u1-1,v1,12),r(u0-1,v0,12)],[r(u0-1,v0,5),r(u1-1,v1,5),r(u1-2,v1,12),r(u0-2,v0,12)],i===1?WHITE:hex('#aab4dd')));solid([r(0,-.5,8),r(5,-.5,9),r(5,-.5,10)],[r(0,.5,8),r(5,.5,9),r(5,.5,10)],GLASS,glow)}
  if(extra===4){tube2(-20,y-1,6.5,y+1.5,6.5,STEEL);tube2(-20,y+1.5,5.5,y+5,4.5,GLASS,{e:.7});tube2(-20,y+5,4.5,y+7,1.5,hex('#a8fff8'),{e:.9})}
  function tube2(x,y0,r0,y1,r1,col,o){const p=(h,r)=>Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return[x+Math.cos(a)*r,h,Math.sin(a)*r]});solid(p(y0,r0),p(y1,r1),col,o)}
  if(extra===5){const b=-S(4).b;box(-2,10,b-3.5,b+1,-4,4,STEEL);tube2(4,b-6,2.5,b-3.5,3.5,DARK);tube2(4,b-7,2,b-6,2.4,hex('#6ee7a0'),glow)}
  if(addons.has(5)){tag='addon:5';const a=S(-25);solid([[-25,a.t-2,4],[-24,a.t-2,4],[-29,a.t+13,9]],[[-25,a.t-2,5],[-24,a.t-2,5],[-29,a.t+13,9.6]],WHITE);box(-30.2,-27.8,a.t+12.5,a.t+15,8,10.4,hex('#ffb35c'),{e:blink?.3:1})}
  if(addons.has(10)){tag='addon:10';both(s=>[[8,15],[17,23]].forEach(([a,b])=>{const p=S(a),q=S(b);solid([[a,p.t*.9,s*(p.w*.7)],[b,q.t*.9,s*(q.w*.7)],[b,-q.b*.4,s*(q.w+.6)],[a,-p.b*.4,s*(p.w+.6)]],[[a,p.t+1,s*(p.w*.7+1)],[b,q.t+1,s*(q.w*.7+1)],[b,-q.b*.4,s*(q.w+2.2)],[a,-p.b*.4,s*(p.w+2.2)]],STEEL,{f:'rivet'})}))}
  if(addons.has(20)){tag='addon:20';const p=.65+.35*Math.sin(t*3),w=S(-18).w;both(s=>{box(-25,-11,1.5,7,s*(w-2),s*(w+1.2),DARK);[-23.5,-19,-14.5].forEach(x=>box(x,x+2.5,2.5,6,s*(w+1.2),s*(w+1.9),hex('#6ee7a0'),{e:p}))})}
  let moon=null;
  if(addons.has(60)){tag='addon:60';const a=t*.5+2.2;moon=[-4+Math.cos(a)*16,25,Math.sin(a)*22];const[x,h,z]=moon;box(x-2,x+2,h-2,h+2,z-2,z+2,WHITE);both(s=>box(x-1.5,x+1.5,h-.3,h+.3,z+s*2.5,z+s*8,hex('#3b82f6'),{e:.4}));box(x-.6,x+.6,h-3.2,h-2,z-.6,z+.6,RED,{e:blink?1:.3})}

  // UKRAS: amblem na pločici; položaj je leđa (zadano), krila ili bokovi
  if(c.decor){
    tag='decor';const badge=BADGE[c.decor],edge=badge?hex(badge[1]):WHITE,name=badge?badge[0]:c.decor==='star'||c.decor==='crown'?c.decor:DECOR_CATEGORY[num(c.decor)],pulse=badge?.7+.3*Math.sin(t*3):0;
    // rub amblema je osmerokut pa oznaka ne izgleda kao nalijepljen kvadrat
    const mark=(o,u,v,n,r)=>{const P=(a,b,k)=>o.map((q,i)=>q+u[i]*a*r+v[i]*b*r+n[i]*k),disc=(q,k)=>[[-.45,-1],[.45,-1],[1,-.45],[1,.45],[.45,1],[-.45,1],[-1,.45],[-1,-.45]].map(([a,b])=>P(a*q,b*q,k));solid(disc(1.22,-.6),disc(1.22,.25),edge,{e:badge?pulse:.15});face(disc(1.04,.45),NIGHT);face([P(-.86,-.86,.65),P(.86,-.86,.65),P(.86,.86,.65),P(-.86,.86,.65)],NIGHT,{f:'icon',icon:name,o:P(-.86,-.86,.65),u:u.map(q=>q/(1.72*r)),v:v.map(q=>q/(1.72*r)),e:.75})};
    if(c.spot==='wings'){const[x,z,r]=MARK[wings]||MARK[0],h=wings===3?8:[1.5,1.4,.4,8,2.4,3.4][wings]??1.5;both(s=>mark([x,h,s*z],[1,0,0],[0,0,1],[0,1,0],r*.8))}
    else if(c.spot==='side'){both(s=>{const x=[-6,-8,4][hull],q=S(x);mark([x,q.t*.75,s*(q.w*.8+1.5)],[s,0,0],[0,-.82,s*.57],[0,.57,s*.82],4.8)})}
    else mark([-6,S(-6).t+.6,0],[1,0,0],[0,0,1],[0,1,0],6.2);
  }
  if(addons.has(30)){tag='addon:30';const x=[31,33,32][hull],h=S(x).t+4.5;[[[1,0,0],[0,-1,0]],[[0,0,1],[0,-1,0]]].forEach(([u,v])=>{const r=4.5,P=(a,b)=>[x+u[0]*a*r,h+v[1]*b*r,u[2]*a*r];face([P(-1,-1),P(1,-1),P(1,1),P(-1,1)],GOLD,{f:'icon',icon:'star',o:P(-1,-1),u:u.map(q=>q/(2*r)),v:v.map(q=>q/(2*r)),e:1})})}
  if(addons.has(70)){tag='addon:70';const x=cx+6,h=S(cx+6).t+8+Math.sin(t*2)*.8;for(let i=0;i<8;i++){const a=i*Math.PI/4+t*.4,p=(r,k,q)=>[x+Math.cos(q)*r,h+k,Math.sin(q)*r];face([p(4.5,0,a),p(4.5,0,a+.79),p(4.8,2.5,a+.79),p(4.8,2.5,a)],GOLD,{e:.5});face([p(4.8,2.5,a),p(4.8,2.5,a+.79),p(5.4,6,a+.39)],GOLD,{e:.7});if(i%2)box(x+Math.cos(a+.39)*4.7-.6,x+Math.cos(a+.39)*4.7+.6,h+.6,h+1.8,Math.sin(a+.39)*4.7-.6,Math.sin(a+.39)*4.7+.6,RED,glow)}}
  return{faces:F,nozzles,pods,moon,hull,wings,engine,extra,addons,tip:TIP[wings]||TIP[0]};
}

// ---------- Oznake kategorija kao male slike za teksture ----------
const icons={},SIZE=28;let iconsDone=false;
const iconArt=()=>({...Object.fromEntries(Object.entries(ICONS).map(([k,v])=>[k,v])),star:'<path d="M16 1l4.5 10 11 1-8.3 7.300L25.5 30 16 24.5 6.5 30l2.3-10.700L.5 12l11-1z" fill="#ffd166" stroke="#fff6c9"/>',crown:'<path d="M3 27V9l7 7 6-12 6 12 7-7v18z" fill="#ffd9a0" stroke="#a9760c"/><path d="M3 23h26" stroke="#ff5470" stroke-width="3"/>'});
const ready=Promise.all(Object.entries(iconArt()).map(([k,art])=>new Promise(done=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=SIZE;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,SIZE,SIZE);try{icons[k]=x.getImageData(0,0,SIZE,SIZE).data}catch(error){console.warn(error)}done()};img.onerror=done;img.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 32 32">${art}</svg>`)}))).then(()=>{iconsDone=true});

// ---------- Crtanje ----------
const camera=({yaw,pitch})=>{const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);return(x,y,z)=>{const q=z*ca-x*sa;return[x*ca+z*sa,q*sb-y*cb,q*cb+y*sb]}};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const tags=['','hull','wings','engine','extra','decor','addon:5','addon:10','addon:15','addon:20','addon:30','addon:40','addon:50','addon:60','addon:70'];
// Slika s dubinom: točno preklapanje dijelova iz svakog kuta i prepoznavanje dijela pod pokazivačem.
function raster(buf,model,view,{moves={},hot=''}={}){
  const{W,H,pix,depth,id}=buf,cam=camera(view),S=view.scale,X=W/2+(view.dx||0),Y=H/2+(view.dy||0);
  pix.fill(0);depth.fill(-1e9);id.fill(0);
  for(const f of model.faces){
    const move=moves[f.tag],show=(move?.p??1)*(f.a??1);if(show<=0)continue;
    const o=move?[move.o[0],move.o[1],move.o[2]+(move.side||0)*Math.sign(f.p[0][2]+f.p[2][2])]:[0,0,0],P=f.p.map(([x,y,z])=>{const q=cam(x+o[0],y+o[1],z+o[2]);return[X+q[0]*S,Y+q[1]*S,q[2]]});
    const[a,b,c]=f.p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    let n=cam(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);const len=Math.hypot(...n)||1,flip=n[2]<0?-1/len:1/len;
    // svjetlo sprijeda, odozgo i slijeva; razine su stepenaste zbog pikselnog izgleda
    const raw=Math.max(0,(-n[0]*.35-n[1]*.72+n[2]*.6)*flip),e=f.e||0,L=Math.min(1.15,(.3+Math.round(raw*7)/7*.85)*(1-e)+e*1.08),tagId=tags.indexOf(f.tag);
    for(let k=1;k<P.length-1;k++){
      const A=P[0],B=P[k],C=P[k+1],area=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(area)<.02)continue;
      const x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(W-1,Math.ceil(Math.max(A[0],B[0],C[0]))),y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(H-1,Math.ceil(Math.max(A[1],B[1],C[1]))),pa=f.p[0],pb=f.p[k],pc=f.p[k+1];
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const px=x+.5,py=y+.5,wb=((px-A[0])*(C[1]-A[1])-(py-A[1])*(C[0]-A[0]))/area,wc=((B[0]-A[0])*(py-A[1])-(B[1]-A[1])*(px-A[0]))/area,wa=1-wb-wc;
        if(wa<-.001||wb<-.001||wc<-.001)continue;
        const i=y*W+x,d=wa*A[2]+wb*B[2]+wc*C[2];if(d<=depth[i]||(show<1&&BAYER[(y&3)*4+(x&3)]>show))continue;
        let r=f.c[0],g=f.c[1],bl=f.c[2],l=L;
        if(f.f){
          const ox=wa*pa[0]+wb*pb[0]+wc*pc[0],oy=wa*pa[1]+wb*pb[1]+wc*pc[1],oz=wa*pa[2]+wb*pb[2]+wc*pc[2];
          if(f.f==='icon'){const m=icons[f.icon];if(!m)continue;const q=[ox-f.o[0],oy-f.o[1],oz-f.o[2]],s=Math.min(SIZE-1,Math.max(0,(q[0]*f.u[0]+q[1]*f.u[1]+q[2]*f.u[2])*SIZE|0)),w=Math.min(SIZE-1,Math.max(0,(q[0]*f.v[0]+q[1]*f.v[1]+q[2]*f.v[2])*SIZE|0)),j=(w*SIZE+s)*4;if(m[j+3]<110)continue;r=m[j];g=m[j+1];bl=m[j+2];l=1}
          else{
            if(f.g){const k=Math.max(0,Math.min(1.999,(ox+32)/36)),h=k|0,m=k-h;r=f.g[h][0]+(f.g[h+1][0]-f.g[h][0])*m;g=f.g[h][1]+(f.g[h+1][1]-f.g[h][1])*m;bl=f.g[h][2]+(f.g[h+1][2]-f.g[h][2])*m}
            const az=Math.abs(oz),line=(a,step,w)=>((a%step)+step)%step<w;
            if(f.f==='race'&&(line(az+ox*.0,4.5,1.6)&&az>7)){r=f.k[0];g=f.k[1];bl=f.k[2]}
            else if(f.f==='band'&&az>18&&az<23){r=f.k[0];g=f.k[1];bl=f.k[2]}
            else if(f.f==='rivet'){if(line(ox,3,.8)&&line(oy,3,.9))l*=1.5}
            else if(line(ox+az*.35,11,.7)||line(az,12.5,.5))l*=.62;
          }
        }
        depth[i]=d;id[i]=tagId;pix[i]=0xff000000|Math.min(255,bl*l)<<16|Math.min(255,g*l)<<8|Math.min(255,r*l);
      }
    }
  }
  // Tamni rub na prijelomu dubine odvaja dijelove, svijetli rub odvaja siluetu od tamne pozadine.
  const src=buf.copy;src.set(pix);
  const tone=(p,k,add)=>0xff000000|Math.min(255,(p>>16&255)*k+add)<<16|Math.min(255,(p>>8&255)*k+add)<<8|Math.min(255,(p&255)*k+add);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!src[i])continue;
    const l=depth[i-1],r=depth[i+1],u=depth[i-W],d=depth[i+W],m=Math.max(l,r,u,d);
    if(!src[i-W]||!src[i-1])pix[i]=tone(src[i],1,38);else if(m-depth[i]>2.6)pix[i]=tone(src[i],.48,0);
    if(hot&&buf.slotOf(tags[id[i]])===hot){const e=[i-1,i+1,i-W,i+W].some(j=>buf.slotOf(tags[id[j]])!==hot);pix[i]=e?0xffdce632:tone(pix[i],1.12,14)}}
}
const buffer=(W,H)=>{const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d'),image=ctx.createImageData(W,H);return{W,H,canvas,ctx,image,pix:new Uint32Array(image.data.buffer),copy:new Uint32Array(W*H),depth:new Float32Array(W*H),id:new Uint8Array(W*H),slotOf:slotOf}};
const SLOT={3:'engine',15:'engine',50:'engine',5:'extra',10:'extra',20:'extra',60:'extra',25:'decor',30:'decor',70:'decor',40:'wings'};
const slotOf=tag=>!tag?'':tag.startsWith('addon:')?SLOT[tag.slice(6)]:tag;

// ---------- Tragovi motora i energetski efekti ----------
const frac=v=>v-Math.floor(v),rnd=k=>frac(Math.sin(k*127.1)*43758.5453);
function brush(ctx,view,W,H){
  const cam=camera(view),S=view.scale,X=W/2+(view.dx||0),Y=H/2+(view.dy||0),to=(x,y,z)=>{const q=cam(x,y,z);return[X+q[0]*S,Y+q[1]*S]};
  return{S,to,cam,
    dot(x,y,z,r,col,a=1){const[u,v]=to(x,y,z),s=Math.max(1,Math.round(r*2*S));ctx.globalAlpha=Math.max(0,Math.min(1,a));ctx.fillStyle=col;ctx.fillRect(Math.round(u-s/2),Math.round(v-s/2),s,s)},
    glow(x,y,z,r,col,a){const[u,v]=to(x,y,z),R=Math.max(2,r*S),g=ctx.createRadialGradient(u,v,0,u,v,R);g.addColorStop(0,col);g.addColorStop(1,col+'00');ctx.globalAlpha=Math.max(0,Math.min(1,a));ctx.fillStyle=g;ctx.fillRect(u-R,v-R,R*2,R*2)},
    line(pts,col,a=1,w=1){ctx.globalAlpha=Math.max(0,a);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();pts.forEach((p,i)=>{const[u,v]=to(...p);i?ctx.lineTo(u,v):ctx.moveTo(u,v)});ctx.stroke()}};
}
// power: 0 = miran rad u hangaru, 1 = puna brzina. Čestice su funkcija vremena, pa se ništa ne pamti.
const TRAILS=[
 (b,[x,y,z,r],t,L)=>{ // Standardni: ravan plavi mlaz
  for(let i=0;i<16;i++){const k=i/16;b.dot(x-L*k,y,z,r*(1-k)*(.85+.15*Math.sin(t*30+i)),k<.25?'#d9f1ff':'#3b9dff',.75*(1-k))}},
 (b,[x,y,z,r],t,L)=>{ // Turbo: vatreni mlaz s udarnim dijamantima i iskrama
  for(let i=0;i<14;i++){const k=i/14,w=1-k*.9;b.dot(x-L*.8*k,y,z,r*w*(1+.25*Math.sin(i*1.9-t*24)),k<.2?'#fff3c4':k<.55?'#ffb02e':'#ff5a1f',.8*(1-k))}
  for(let i=1;i<4;i++)b.dot(x-L*.18*i,y,z,r*.55,'#fff8dc',.9-.2*i);
  for(let i=0;i<9;i++){const p=frac(t*1.7+rnd(i+z));b.dot(x-L*1.15*p,y+(rnd(i+3)-.5)*8*p,z+(rnd(i+7)-.5)*8*p,.45,'#ffd166',1-p)}},
 (b,[x,y,z,r],t,L)=>{ // Plazma: valovita ljubičasta struja s mjehurima
  for(let i=0;i<22;i++){const k=i/22,s=Math.sin(k*9-t*11)*3*k;b.dot(x-L*1.1*k,y+s,z,r*(1.1-k*.7),k<.15?'#f0e2ff':'#8d4dff',.6*(1-k));b.dot(x-L*1.1*k,y-s,z,r*.55*(1-k*.5),'#4f7bff',.7*(1-k))}
  for(let i=0;i<12;i++){const p=frac(t*.9+rnd(i));b.dot(x-L*1.25*p,y+(rnd(i+2)-.5)*13*p,z+(rnd(i+5)-.5)*13*p,.5+rnd(i+9)*.8,i%3?'#c79bff':'#ff8df0',.95*(1-p))}},
 (b,[x,y,z],t,L)=>{ // Energetski: tanka zraka kroz zelene prstenove
  b.line([[x,y,z],[x-L*1.4,y,z]],'#e8fff1',.95,1.5);b.line([[x,y,z],[x-L*1.5,y,z]],'#5df0a0',.45,4);
  for(let i=0;i<6;i++){const p=frac(t*.8+i/6),R=8*(1-p*.65);b.line(Array.from({length:13},(_,j)=>{const a=j*Math.PI/6;return[x-4-L*1.3*p,y+Math.cos(a)*R,z+Math.sin(a)*R]}),'#5df0a0',.95*(1-p),1.5)}
  for(let i=0;i<7;i++){const p=frac(t*1.3+rnd(i)),a=i*2.4+t*3;b.dot(x-L*1.3*p,y+Math.cos(a)*4,z+Math.sin(a)*4,.4,'#c9ffe0',1-p)}},
 (b,[x,y,z,r],t,L,n)=>{ // Kvantni: isprekidane zrake koje preskaču u prostoru i kvadratni valovi
  const step=Math.floor(t*12);for(let i=0;i<9;i++){const k=i/9,j=rnd(step+i*7+n*31),jump=j>.72?(rnd(step+i)-.5)*9:0;b.dot(x-L*1.3*k-2,y+jump,z,r*(.95-k*.5),jump?'#ffffff':'#5cc8ff',.9*(1-k));b.dot(x-L*1.3*k-4,y+jump,z,r*.5*(1-k),'#d6f2ff',.9*(1-k));if(jump){b.dot(x-L*1.3*k-2,y+jump+1,z+1.5,r*.7,'#ff4fd8',.55*(1-k));b.dot(x-L*1.3*k-2,y+jump-1,z-1.5,r*.7,'#32e6dc',.55*(1-k))}}
  if(n===1)for(let i=0;i<3;i++){const p=frac(t*.7+i/3),R=3+p*10,X=x-L*1.35*p;b.line([[X,-R,-R],[X,R,-R],[X,R,R],[X,-R,R],[X,-R,-R]],'#9fe0ff',.8*(1-p))}},
 (b,[x,y,z,r],t,L,n)=>{ // Legendarni: široka zlatna lepeza sa zvjezdanom prašinom i ružičastom maglicom
  for(let i=0;i<12;i++){const k=i/12,s=z*(1+k*.75);b.dot(x-L*k,y+Math.sin(k*5-t*6+n)*1.2*k,s,r*(.95+k*.55),k<.2?'#fff7d6':k<.55?'#ffc93d':'#ff7ac0',.5*(1-k))}
  for(let i=0;i<9;i++){const q=i+n*9,p=frac(t*.7+rnd(q));b.dot(x-L*1.5*p,y+(rnd(q+4)-.5)*14*p,z*(1+p)+(rnd(q+8)-.5)*10*p,rnd(q+2)>.7?.9:.45,rnd(q+6)>.35?'#ffe9a3':'#ff9fe0',(1-p)*(.6+.4*Math.sin(t*14+q)))}}];
function trails(ctx,model,view,W,H,t,power,moves={}){
  const b=brush(ctx,view,W,H),L=20+power*34,on=tag=>moves[tag]?.p??1,dot=b.dot;b.dot=(x,y,z,r,col,a)=>dot(x,y,z,r,col,a*(r>1?.5:1));ctx.save();ctx.globalCompositeOperation='lighter';
  const f=on('engine');
  if(f>.98||!moves.engine){model.nozzles.forEach((n,i)=>{b.glow(...n.slice(0,3),n[3]*(3+power),FLAME[model.engine]||FLAME[0],.35);(TRAILS[model.engine]||TRAILS[0])(b,n,t,L,i)})}
  if(model.pods.length&&on('addon:15')>.98)model.pods.forEach(n=>TRAILS[1](b,n,t+.3,L*.5));
  if(model.addons.has(3)){const[x,y,z]=model.tip;[1,-1].forEach(s=>{for(let i=0;i<14;i++){const k=i/14;b.dot(x-3-L*1.3*k,y+Math.sin(k*6-t*7)*.8*k,s*z,.55,k<.3?'#e8fbff':'#5cc8ff',.9*(1-k))}})}
  if(model.addons.has(25))for(let i=0;i<14;i++){const p=frac(t*.55+rnd(i+50)),c=['#ff6fb5','#ffd166','#32e6dc','#ffffff'][i%4],x=-36-L*1.7*p,y=(rnd(i+20)-.5)*26*(.3+p),z=(rnd(i+30)-.5)*46*(.3+p),a=(1-p)*(.55+.45*Math.sin(t*10+i));b.dot(x,y,z,.4,c,a);b.line([[x-1.6,y,z],[x+1.6,y,z]],c,a*.8);b.line([[x,y-1.6,z],[x,y+1.6,z]],c,a*.8)}
  ctx.restore();
}
// Štitovi, zrake i sateliti: polovica iza letjelice crta se prije nje, polovica ispred nakon nje.
function fields(ctx,model,view,W,H,t,front,moves={}){
  const b=brush(ctx,view,W,H),p=tag=>moves[tag]?.p??1,near=(x,y,z,c)=>(b.cam(x-c[0],y-c[1],z-c[2])[2]>0)===front;ctx.save();
  if(model.extra===2){const c=[4,1,0],k=p('extra'),R=[[46,20,27],[54,18,25],[46,23,32]][model.hull],P=(u,v)=>[c[0]+R[0]*Math.cos(u),c[1]+R[1]*Math.sin(u)*Math.cos(v),c[2]+R[2]*Math.sin(u)*Math.sin(v)];
    for(let i=1;i<6;i++)for(let j=0;j<12;j++){const u=i*.3,v=(j+(i%2)/2)*Math.PI/6,q=P(u,v);if(!near(...q,c))continue;const wave=.35+.4*Math.max(0,Math.sin(t*2.5-i*.8)),h=[P(u,v),P(u+.15,v+.26),P(u+.3,v+.26)];b.line(h,'#5cc8ff',wave*k*(front?1:.45));b.line([P(u,v),P(u+.15,v-.26)],'#5cc8ff',wave*k*(front?1:.45));if(i===5)b.dot(...q,.6,'#d6f2ff',k*wave)}}
  if(model.addons.has(10)){const x=[32,36,34][model.hull],R=13*Math.min(1,p('addon:10'));for(let i=0;i<12;i++){const a=i*Math.PI/6+t*.7,q=[x,Math.cos(a)*R,Math.sin(a)*R];if(near(...q,[x,0,0]))b.line([q,[x,Math.cos(a+.3)*R,Math.sin(a+.3)*R]],i%3?'#32e6dc':'#eafffd',.95*(front?1:.5),2)}}
  if(front&&model.extra===5){const y=-at(model.hull,4).b-7,k=p('extra'),w=13;ctx.globalCompositeOperation='lighter';const[a,c]=[b.to(4,y,0),[-1,1].map(s=>b.to(4+s*w,y-20,0))];ctx.globalAlpha=.22*k;ctx.fillStyle='#6ee7a0';ctx.beginPath();ctx.moveTo(...a);c.forEach(q=>ctx.lineTo(...q));ctx.fill();const q=frac(t*.6),h=20*q,s=w*q;b.line(Array.from({length:13},(_,i)=>{const g=i*Math.PI/6;return[4+Math.cos(g)*s,y-h,Math.sin(g)*s]}),'#c9ffe0',k*(1-q*.6))}
  if(front&&model.extra===4){const y=at(model.hull,-20).t+4,k=p('extra');[8.5,11].forEach((R,j)=>b.line(Array.from({length:9},(_,i)=>{const a=i*.5+t*(j?-.9:1.2);return[-20+Math.cos(a)*R,y+j*3,Math.sin(a)*R]}),'#32e6dc',.85*k))}
  if(front&&model.moon){const k=p('addon:60'),q=model.moon,o=[-20,at(model.hull,-20).t,0];for(let i=1;i<8;i++){const s=frac(i/8+t*.5);b.dot(...o.map((v,j)=>v+(q[j]-v)*s),.4,'#8fd8ff',.8*k)}}
  ctx.restore();
}
// Cijeli prizor na zadano platno.
function draw(ctx,buf,config,view,t,opt={}){
  const{W,H}=buf,model=build(config,t),power=opt.power??.5,rear=Math.sin(view.yaw)*Math.cos(view.pitch)>.25;
  raster(buf,model,view,opt);buf.ctx.putImageData(buf.image,0,0);opt.under?.();
  if(opt.trail!==false&&!rear)trails(ctx,model,view,W,H,t,power,opt.moves);
  fields(ctx,model,view,W,H,t,false,opt.moves);ctx.globalAlpha=1;ctx.drawImage(buf.canvas,0,0);fields(ctx,model,view,W,H,t,true,opt.moves);
  // Gledano straga mlaz ide prema nama: kraći je da ne prekrije letjelicu.
  if(opt.trail!==false&&rear)trails(ctx,model,view,W,H,t,power*.5,opt.moves);
  return model;
}
const VIEW={hangar:{yaw:-.55,pitch:.27},ship:{yaw:-.55,pitch:.5},race:{yaw:-.3,pitch:.62},engine:{yaw:.62,pitch:.36},wings:{yaw:-.35,pitch:1.05},extra:{yaw:-.6,pitch:.42},decor:{yaw:-.12,pitch:1.05},side:{yaw:0,pitch:.06},front:{yaw:-Math.PI/2,pitch:.12},back:{yaw:Math.PI/2,pitch:.16},top:{yaw:0,pitch:1.5}};
const motion=()=>!document.body.classList.contains('no-fx')&&!matchMedia('(prefers-reduced-motion:reduce)').matches;

// Mala slika letjelice. live: trag se kreće (utrka); pokretna je samo dok je na zaslonu.
const live=new Set();let timer=0;
function picture(config={},{view='ship',W=132,H=88,zoom=1,trail=true,moving=false,power=.35,dx=6,dy=0}={}){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.className='ship-pic';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d'),v={...VIEW[view],scale:Math.min(W/112,H/62)*zoom,dx:dx*W/132,dy:dy*H/88};
  if(!moving){const buf=buffer(W,H),paint=()=>{ctx.clearRect(0,0,W,H);draw(ctx,buf,config,v,1.3,{trail,power})};paint();if(!iconsDone)ready.then(paint);return canvas}
  // Letjelica se crta jednom, a u svakoj sličici mijenja se samo trag.
  const model=build(config,1.3),body=document.createElement('canvas');body.width=W;body.height=H;
  const bake=()=>{const b=body.getContext('2d'),buf=buffer(W,H);b.clearRect(0,0,W,H);draw(b,buf,config,v,1.3,{trail:false})};bake();
  canvas.step=t=>{const lane=canvas.closest('.lane'),run=!lane||lane.classList.contains('live');ctx.clearRect(0,0,W,H);if(run)trails(ctx,model,v,W,H,t,lane?.classList.contains('boost')?1.2:power);ctx.drawImage(body,0,0)};
  canvas.step(1.3);if(!iconsDone)ready.then(()=>{bake();canvas.step(1.3)});
  live.add(canvas);canvas.born=Date.now();timer||=setInterval(tick,66);return canvas;
}
function tick(){
  live.forEach(c=>{if(!c.isConnected){if(Date.now()-c.born>2000)live.delete(c);return}if(!document.hidden)c.step(motion()?performance.now()/1000:1.3)});
  if(!live.size){clearInterval(timer);timer=0}
}
return{build,buffer,draw,brush,picture,ready,VIEW,tags,slotOf,at,motion,frac,rnd,FLAME,SPECIAL};
})();
