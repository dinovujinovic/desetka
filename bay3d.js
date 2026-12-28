// DESETKA: prostor hangara. Prava 3D prostorija u perspektivi, crtana u istoj niskoj rezoluciji i istim osima kao letjelica (ship3d.js).
// Kamera kruži oko platforme: zid prema kameri se ne crta, pa se u hangar uvijek gleda "iznutra".
const BAY3D=(()=>{
const FLOOR=-24,X=125,Z=92,TOP=60,D=240; // D: udaljenost kamere; mjerilo u središtu jednako je mjerilu letjelice
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),pack=c=>0xff000000|c[2]<<16|c[1]<<8|c[0];
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const NIGHT=rgb('#060820'),WALL=rgb('#1a2358'),SEAM=rgb('#0a0e2c'),EDGE=rgb('#3a4aa6'),METAL=rgb('#4a5690'),AMBER=rgb('#e0a93a'),CYAN=rgb('#32e6dc'),VIOLET=rgb('#8d5aff'),WARM=rgb('#ffe2b0'),PALE=rgb('#c8f6ff'),RED=rgb('#ff5470'),GREEN=rgb('#6ee7a0'),BLUE=rgb('#3b82f6');
const shade=(c,k)=>c.map(v=>Math.min(255,v*k));
// Točka na zidu: u vodoravno, v visina, o odmak od zida prema unutra.
const SIDES={back:{L:X,at:(u,v,o=0)=>[u,v,-Z+o],n:[0,0,1]},shop:{L:X,at:(u,v,o=0)=>[-u,v,Z-o],n:[0,0,-1]},gate:{L:Z,at:(u,v,o=0)=>[X-o,v,u],n:[-1,0,0]},tail:{L:Z,at:(u,v,o=0)=>[-X+o,v,-u],n:[1,0,0]}};
const FACES=[];{ // nepomična geometrija, složena jednom
  const add=(side,p,c,o={})=>FACES.push({side,p,c,...o}),wall=(side,u0,u1,v0,v1,c,o={})=>{const s=SIDES[side].at,k=o.o||0;add(side,[s(u0,v0,k),s(u1,v0,k),s(u1,v1,k),s(u0,v1,k)],c,o)};
  // Pod: ploče osvijetljene s platforme; tamniji rubovi prostorije.
  for(let i=-1;i<11;i++)for(let j=-1;j<9;j++){const x=-X+i*25,z=-Z+j*23,far=Math.hypot(x+12.5,(z+11.5)*1.15),k=Math.max(0,1-far/135),c=mix(rgb('#0a0f30'),rgb('#2c3a80'),k);
    add('floor',[[x,FLOOR,z],[x+25,FLOOR,z],[x+25,FLOOR,z+23],[x,FLOOR,z+23]],shade(c,(i+j)&1?1:.9),{c2:shade(c,1.22),k:.3,set:1})}
  const ring=(r,y=FLOOR)=>Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12)*r,y,Math.sin(i*Math.PI/12)*r]);
  for(let i=0;i<24;i++){const a=ring(57),b=ring(50),j=(i+1)%24;add('floor',[a[i],a[j],b[j],b[i]],i%2?AMBER.map(v=>v*.8):rgb('#11163c'),{set:1})}
  add('floor',ring(50),rgb('#28346f'),{c2:rgb('#3a498f'),k:.4,set:1});add('floor',ring(33),rgb('#313f82'),{c2:rgb('#4a5baa'),k:.45,set:1});
  for(let i=0;i<5;i++)[-13,13].forEach(z=>add('floor',[[64+i*13,FLOOR,z-1.6],[71+i*13,FLOOR,z-1.6],[71+i*13,FLOOR,z+1.6],[64+i*13,FLOOR,z+1.6]],PALE,{set:1,lamp:i})); // pista prema vratima
  // Zidovi: ploče s fugama, svjetlije pri dnu i oko svjetiljki
  for(const side in SIDES){const L=SIDES[side].L,n=Math.round(L/12.5);
    for(let i=0;i<n;i++)[[FLOOR,-14],[-14,6],[6,26],[26,46],[46,TOP]].forEach(([a,b],r)=>{const u=-L+i*2*L/n,w=2*L/n,k=[1.25,1.05,.9,1.1,.7][r]*(1-.35*Math.abs(u+w/2)/L);wall(side,u,u+w,a,b,SEAM);wall(side,u+.7,u+w-.7,a+.7,b-.7,shade(WALL,k),{c2:shade(WALL,k*1.35),k:(i*7+r*3)%4/8})});
    wall(side,-L,L,TOP,TOP+90,rgb('#0b1030'));for(let i=0;i<4;i++)wall(side,-L,L,TOP+8+i*20,TOP+10+i*20,rgb('#151e52')); // vidi se samo na visokim zaslonima
    wall(side,-L,L,FLOOR,FLOOR+3,rgb('#0d1236'));wall(side,-L,L,FLOOR+3,FLOOR+4,EDGE)}
  // Panoramski prozor prema svemiru
  wall('back',-100,100,-9,45,EDGE);wall('back',-98,98,-7,43,NIGHT,{set:2});
  [-60,-20,20,60].forEach(u=>{wall('back',u-3,u+3,-8,44,rgb('#141b4a'),{late:1});wall('back',u-3,u-2,-8,44,EDGE,{late:1});for(let v=-4;v<42;v+=9)wall('back',u-1,u+1,v,v+3,AMBER,{late:1})});
  [-112,112].forEach(u=>{wall('back',u-7,u+7,-6,20,rgb('#070b22'));for(let i=0;i<5;i++)wall('back',u-5,u+4,-3+i*4,-1+i*4,i%2?CYAN:BLUE,{bar:i+u})});
  // Vrata za polijetanje: gleda ih pramac letjelice
  wall('gate',-52,52,FLOOR,40,rgb('#141b4a'));wall('gate',-46,46,FLOOR,34,NIGHT,{set:2});
  for(let i=0;i<14;i++){[-51,46.5].forEach(u=>wall('gate',u,u+4.5,FLOOR+i*4.2,FLOOR+i*4.2+2.1,AMBER,{late:1}));wall('gate',-50+i*7.3,-46.5+i*7.3,35,39,AMBER,{late:1})}
  for(let i=0;i<9;i++)wall('gate',-46,46,-20+i*6,-19.4+i*6,BLUE,{late:1,field:i});
  // Stražnji zid: štit od mlaza i oznaka 10
  wall('tail',-34,30,-16,30,rgb('#0d1236'));for(let i=0;i<7;i++)wall('tail',-31,27,-13+i*6,-10+i*6,rgb('#2a356f'),{c2:rgb('#4a5690'),k:.35});
  [[['00100','01100','00100','00100','00100','00100','01110'],40],[['01110','10001','10001','10001','10001','10001','01110'],58]].forEach(([rows,u])=>rows.forEach((row,r)=>[...row].forEach((b,i)=>{if(b==='1'){wall('tail',u+i*3+.8,u+i*3+3.8,25-r*4-.8,29-r*4-.8,shade(VIOLET,.75));wall('tail',u+i*3,u+i*3+3,25-r*4,29-r*4,CYAN.map(v=>v*.85))}})));
  // Radionica
  wall('shop',-60,60,-4,34,rgb('#0b1030'));for(let i=0;i<4;i++){const u=-56+i*29;wall('shop',u,u+25,4,30,EDGE);wall('shop',u+1,u+24,5,29,rgb('#070b22'));for(let j=0;j<6;j++)wall('shop',u+3,u+21,8+j*3.4,9.8+j*3.4,[CYAN,BLUE,VIOLET][(i+j)%3],{bar:i*6+j})}
  // Svjetiljke na vrhu zidova
  for(const side in SIDES)for(let i=-1;i<2;i++)wall(side,i*SIDES[side].L*.6-13,i*SIDES[side].L*.6+13,49,52,PALE,{tube:i+1,late:1});
  // Strop
  for(let i=0;i<5;i++)add('top',[[-X+i*50,TOP,-Z],[-X+i*50+50,TOP,-Z],[-X+i*50+50,TOP,Z],[-X+i*50,TOP,Z]],i%2?rgb('#10163c'):rgb('#0c1130'));
  [-45,0,45].forEach(z=>add('top',[[-90,TOP-1,z-2],[90,TOP-1,z-2],[90,TOP-1,z+2],[-90,TOP-1,z+2]],PALE,{tube:3}));
}
// Predmeti: kvadri [x0,x1,y0,y1,z0,z1,boja,posebno]
const box=(x,z,w,d,h,c,y=FLOOR,o={})=>({x,z,w,d,h,c,y,...o}),THINGS=[];{
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=Math.cos(a)*62,z=Math.sin(a)*62;THINGS.push(box(x,z,3,3,6,METAL),box(x,z,2.2,2.2,2,AMBER,FLOOR+6,{blink:i}))}
  THINGS.push(box(-98,-66,20,18,14,rgb('#5b4a9e')),box(-100,-68,13,12,10,rgb('#c4793a'),FLOOR+14),box(-76,-74,12,12,10,rgb('#c4793a')),box(-104,40,16,16,16,rgb('#2f6f86')),
    box(84,-76,30,13,13,rgb('#2a356f')),box(84,-76,26,9,1.5,CYAN,FLOOR+13,{dim:.55}),box(104,60,18,18,20,rgb('#39457f')),box(-40,76,34,12,12,rgb('#2a356f')),box(30,78,16,12,18,rgb('#5b4a9e')),
    // servisna ruka
    box(28,-74,9,9,30,METAL),box(28,-68,6,26,5,rgb('#e8ecff'),FLOOR+30),box(28,-56,4,4,8,AMBER,FLOOR+23),box(28,-56,2,2,2,CYAN,FLOOR+21,{blink:3}),
    // spremnik goriva
    box(-60,-80,13,13,26,rgb('#8f9ccf')),box(-60,-80,13.6,13.6,3,AMBER,FLOOR+8),box(-60,-80,8,8,3,METAL,FLOOR+26));
}
const CREW=[[-34,-66,CYAN,0],[62,-60,rgb('#ff9d42'),1],[-82,58,VIOLET,2]],MAN=['.www.','.wgw.','.www.','ccccc','wcccw','.ccc.','.c.c.','.k.k.'];
const STARS=Array.from({length:230},(_,i)=>{const r=k=>{const v=Math.sin((i+1)*k)*43758.5453;return v-Math.floor(v)},a=r(12.9)*2*Math.PI,e=(r(78.2)-.62)*1.3;return[Math.cos(a)*600,Math.sin(e)*600,Math.sin(a)*600,r(3.7)>.8?2:1,r(5.1)]});

// Planet iza prozora: ploha i simbol najbolje kategorije iz icons.js, pretvoreni jednom u sliku niske rezolucije u četiri jačine svjetla.
let world=null,wanted='';const TEX=150;
function orbit(p,label){
  wanted=p?p[0]:'';if(!p){world=null;return}if(world?.key===p[0]){world={...world,label};return}
  const img=new Image(),svg=surfaceSVG(p[0]).replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${TEX}" height="${TEX}" `).replace(/<\/svg>$/,iconSVG(p[0]).replace('<svg ','<svg x="24" y="24" width="52" height="52" ')+'</svg>');
  img.onload=()=>{if(wanted!==p[0])return;const c=document.createElement('canvas');c.width=c.height=TEX;const g=c.getContext('2d');g.drawImage(img,0,0,TEX,TEX);const d=g.getImageData(0,0,TEX,TEX).data;
    world={key:p[0],label,ring:p[5]?[pack(rgb(p[2])),pack(shade(rgb(p[2]),.6))]:null,tex:[.34,.62,.88,1.08].map(k=>Uint32Array.from({length:TEX*TEX},(_,i)=>pack(shade([d[i*4],d[i*4+1],d[i*4+2]],k).map(Math.round))))}};
  img.src='data:image/svg+xml,'+encodeURIComponent(svg);
}
function create(){
  let W=0,H=0,last='';const back=document.createElement('canvas'),front=document.createElement('canvas'),under=document.createElement('canvas');let bi,fi,ui,pix,fpix,upix,mask;
  const size=(w,h)=>{W=w;H=h;last='';for(const c of [back,front,under]){c.width=w;c.height=h}const get=c=>c.getContext('2d').createImageData(w,h);[bi,fi,ui]=[get(back),get(front),get(under)];[pix,fpix,upix]=[bi,fi,ui].map(x=>new Uint32Array(x.data.buffer));mask=new Uint8Array(w*h)};
  // Popunjavanje konveksnog lika po redcima; druga boja ulazi kroz pikselni raster, a prva 0 znači prozirno.
  function fill(out,P,a,b,k,only,set){
    let y0=1e9,y1=-1e9;for(const p of P){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}y0=Math.max(0,Math.ceil(y0-.5));y1=Math.min(H-1,Math.floor(y1-.5));
    for(let y=y0;y<=y1;y++){const c=y+.5;let l=1e9,r=-1e9;for(let i=0,n=P.length;i<n;i++){const p=P[i],q=P[(i+1)%n];if((p[1]<=c)===(q[1]<=c))continue;const x=p[0]+(c-p[1])/(q[1]-p[1])*(q[0]-p[0]);if(x<l)l=x;if(x>r)r=x}
      l=Math.max(0,Math.ceil(l-.5));r=Math.min(W-1,Math.floor(r-.5));for(let x=l,i=y*W+l;x<=r;x++,i++){if(only&&mask[i]!==only)continue;const c=k&&BAYER[(y&3)*4+(x&3)]<k?b:a;if(!c)continue;out[i]=c;if(set!==undefined&&out===pix)mask[i]=set}}
  }
  function paint(v,t,lite){ // lite: bez treptanja i odraza, za slabije uređaje
    const beat=lite?0:Math.floor(t*4),key=[v.yaw.toFixed(3),v.pitch.toFixed(3),v.scale.toFixed(2),beat,world?.key].join();if(key===last)return;last=key;
    const ca=Math.cos(v.yaw),sa=Math.sin(v.yaw),cb=Math.cos(v.pitch),sb=Math.sin(v.pitch),cx=W/2+(v.dx||0),cy=H/2+(v.dy||0),F=v.scale*D,eye=[-sa*cb*D,sb*D,ca*cb*D];
    const cam=([x,y,z])=>{const q=z*ca-x*sa;return[x*ca+z*sa,q*sb-y*cb,q*cb+y*sb]},to=p=>{const q=cam(p),s=F/(D-q[2]);return[cx+q[0]*s,cy+q[1]*s,s]};
    const open={floor:eye[1]>FLOOR,top:eye[1]<TOP};for(const s in SIDES){const{at,n}=SIDES[s],p=at(0,0);open[s]=n[0]*(eye[0]-p[0])+n[2]*(eye[2]-p[2])>0}
    pix.fill(pack(NIGHT));fpix.fill(0);mask.fill(0);
    const wave=k=>.5+.5*Math.sin(beat*.7+k*1.9),color=f=>f.tube!==undefined?shade(f.c,beat%23===f.tube*7?.55:1):f.lamp!==undefined?shade(f.c,(beat+20-f.lamp)%5?.45:1):f.c;
    const face=(f,only)=>{let P=f.p;if(f.bar!==undefined){const k=.35+.65*wave(f.bar);P=[P[0],P[0].map((q,i)=>q+(P[1][i]-q)*k),P[3].map((q,i)=>q+(P[2][i]-q)*k),P[3]]}if(f.field!==undefined&&(f.field+beat)%4)return;fill(pix,P.map(to),pack(color(f)),f.c2?pack(f.c2):0,f.c2?f.k:0,only,f.set)};
    FACES.forEach(f=>{if(!f.late&&open[f.side])face(f)});
    // Svemir kroz otvore: daleke zvijezde i planet pomiču se drukčije od prozora.
    STARS.forEach(([x,y,z,r,b])=>{const q=to([x,y,z]);if(q[2]<=0)return;const px=q[0]|0,py=q[1]|0;for(let j=0;j<r;j++)for(let i=0;i<r;i++){const X=px+i,Y=py+j,n=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&mask[n]===2)pix[n]=pack(b>.7?[207,224,255]:[110,124,190])}});
    planet([-250,-70,-560],74,['#1d1a52','#33307a','#4d48a8','#6d64cf'],world?world.ring:[pack([141,134,230]),pack([92,84,180])],world?.tex);planet([600,-60,-130],46,['#123a4d','#1b5a6a','#2b8088','#46a8a4']);
    function planet(p,r,tones,rings,tex){const q=to(p),R=r*q[2],c=tones.map(h=>pack(rgb(h)));if(q[2]<=0)return;for(let y=Math.max(0,Math.floor(q[1]-R));y<=Math.min(H-1,q[1]+R);y++)for(let x=Math.max(0,Math.floor(q[0]-R*1.9));x<=Math.min(W-1,q[0]+R*1.9);x++){const n=y*W+x;if(mask[n]!==2)continue;const a=(x-q[0])/R,b=(y-q[1])/R,d=a*a+b*b;
      if(rings){const e=a*.94+b*.34,g=(b*.94-a*.34)*4.2,o=e*e+g*g;if(o>2.1&&o<3.3&&(d>1||g>0)){pix[n]=rings[o<2.6?0:1];continue}}
      if(d<1){const l=(.62-a*.45-b*.5+(Math.sin(b*9)>.4?.12:0))*3.2+BAYER[(y&3)*4+(x&3)]-.5;const k=Math.max(0,Math.min(3,Math.floor(l)));pix[n]=tex?tex[k][((b+1)*TEX/2|0)*TEX+((a+1)*TEX/2|0)]:c[k]}}}
    FACES.forEach(f=>{if(f.late&&open[f.side])face(f)});
    // Odraz prozora i svjetiljki u ulaštenom podu
    if(open.floor&&!lite)FACES.forEach(f=>{if(!open[f.side]||!(f.tube!==undefined||f.set===2)||f.side==='top')return;const P=f.p.map(([x,y,z])=>to([x,2*FLOOR-y,z])),sky=f.set===2;fill(pix,P,0,pack(sky?rgb('#3a49a8'):PALE),sky?.13:.45,1)});
    // Predmeti od najdaljeg prema najbližem; ono ispred letjelice ide u prednji sloj.
    const items=[...THINGS.map(b=>({b,d:cam([b.x,b.y,b.z])[2]})),...CREW.map(m=>({m,d:cam([m[0],FLOOR,m[1]])[2]}))].sort((a,b)=>a.d-b.d);
    for(const{b,m,d}of items){const ahead=d>0,out=ahead?fpix:pix;
      if(m){const[x,z,c,i]=m,q=to([x,FLOOR,z]),s=q[2]*1.75;if(ahead&&d>70)continue;const hop=(beat+i*3)%9===0?1:0;MAN.forEach((row,r)=>[...row].forEach((ch,j)=>{if(ch==='.')return;const X0=q[0]+(j-2.5)*s,Y0=q[1]-(8-r)*s-(r<5?hop:0);fill(out,[[X0,Y0],[X0+s,Y0],[X0+s,Y0+s],[X0,Y0+s]],pack({w:[232,236,255],g:[29,36,86],c,k:[70,80,130]}[ch]),0,0)}));continue}
      if(ahead&&(b.y+b.h>-8||d>60))continue; // visoki predmeti ne smiju zakloniti letjelicu
      const x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,y0=b.y,y1=b.y+b.h,lit=b.blink!==undefined?(lite||(beat+b.blink)%8<4?1.25:.5):b.dim?b.dim+.25*wave(1):0,L=lit?()=>lit:k=>k*(1.05-Math.hypot(b.x,b.z)/400);
      const quad=(p,k,on)=>{if(on)fill(out,p.map(to),pack(shade(b.c,L(k))),pack(shade(b.c,L(k)*1.18)),lit?0:.25)};
      quad([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],.6,eye[2]<z0);quad([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],.6,eye[2]>z1);quad([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],.8,eye[0]<x0);quad([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],.8,eye[0]>x1);quad([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],1.3,eye[1]>y1)}
    back.getContext('2d').putImageData(bi,0,0);front.getContext('2d').putImageData(fi,0,0);
  }
  // Sjena i odraz računaju se iz već nacrtane letjelice: svaki njezin piksel zna svoju visinu iznad poda.
  function mirror(ctx,buf,v,lift,lite){
    if(Math.sin(v.pitch)*D<=FLOOR)return;upix.fill(0);const S=v.scale,cb=Math.cos(v.pitch),sb=Math.sin(v.pitch),cy=H/2+(v.dy||0);
    for(let pass=0;pass<(lite?1:2);pass++)for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){if(!buf.id[i])continue;const h=buf.depth[i]*sb-(y-cy)/S*cb-FLOOR+lift;if(h<0)continue;
      const Y=Math.round(y+(pass?2:1)*h*cb*S),n=Y*W+x;if(Y<0||Y>=H||mask[n]!==1)continue;
      if(pass){const p=buf.pix[i],a=Math.max(0,95-h*1.3)|0;if((x+Y)&1||a<8)continue;upix[n]=(a+40)<<24|p&0xffffff}else{upix[n]=0x96100804;if(Y+1<H&&mask[n+W]===1)upix[n+W]=0x96100804}}
    under.getContext('2d').putImageData(ui,0,0);ctx.drawImage(under,0,0);
  }
  return{size,paint,mirror,back,front};
}
return{create,FLOOR,orbit,world:()=>world};
})();
