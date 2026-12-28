// Zajedničke funkcije filma. Sve što se crta ovisi samo o vremenu, pa je svaki render jednak.
window.FILM=(()=>{
  const q=(s,r=document)=>r.querySelector(s),rnd=k=>{const v=Math.sin(k*127.1+3.7)*43758.5453;return v-Math.floor(v)};
  const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,k)=>a+(b-a)*k,out=k=>1-Math.pow(1-k,3);
  // Font u matrici 8x8 stišće slova s kvačicom; ovdje je kvačica zaseban pikselni znak iznad punog slova.
  const kvacice=root=>root.querySelectorAll('.px').forEach(p=>p.innerHTML=p.innerHTML.replace(/[ŠŽČ]/g,c=>`<span class="kv">${{Š:'S',Ž:'Z',Č:'C'}[c]}<svg viewBox="0 0 7 3" shape-rendering="crispEdges"><path d="M0 0h2v1h3V0h2v1H6v1H5v1H2V2H1V1H0z" fill="currentColor"/></svg></span>`));
  // Poziva crtaj(t) pri svakom pomaku vremenske crte, i unatrag.
  const crtaj=(tl,duration,fn)=>{let now=0;const clock={get t(){return now},set t(v){now=v;fn(v)}};tl.fromTo(clock,{t:0},{t:duration,duration,ease:'none'},0);fn(0)};
  // Udar: naslov padne na mjesto u četiri sličice i potom miruje.
  const udar=(tl,sel,t,from=2.2)=>{tl.fromTo(sel,{opacity:0},{opacity:1,duration:.03,ease:'none'},t).fromTo(sel,{scale:from},{scale:1,duration:.16,ease:'power4.out'},t)};
  const trzaj=(tl,sel,t,a=22)=>[[a,-a*.6],[-a*.7,a*.5],[a*.35,a*.3],[0,0]].forEach(([x,y],i)=>tl.set(sel,{x,y},t+i/30));
  const slike={};const slika=src=>slike[src]||=new Promise(done=>{const i=new Image();i.onload=()=>done(i);i.src=src});
  // Slika se sastavlja od pločica cols x rows; k=1 je točna, nepromijenjena slika.
  const sastavi=(ctx,img,x,y,w,h,cols,rows,k)=>{
    if(k>=1){ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x,y,w,h);return}
    const cw=w/cols,ch=h/rows,sw=img.width/cols,sh=img.height/rows;
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const n=r*cols+c,wait=rnd(n)*.45+Math.abs(c/cols-.5)*.3,p=clamp((k-wait)/(1-.6));if(p<=0)continue;
      const e=out(p),ang=rnd(n+9)*6.28,far=(1-e)*(500+rnd(n+5)*900),g=Math.max(1,cw|0),dx=Math.round(Math.cos(ang)*far/g)*g,dy=Math.round(Math.sin(ang)*far/g)*g;
      ctx.drawImage(img,c*sw,r*sh,sw,sh,x+c*cw+dx,y+r*ch+dy,cw+.5,ch+.5)}};
  // Prijelaz: kvadratni blokovi prekriju kadar bojom sljedećeg i odmah ga otkriju.
  const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const prijelazi=(canvas,tl,total,cuts)=>{const c=canvas.getContext('2d'),B=120,IN=4/30,OUT=6/30;
    crtaj(tl,total,t=>{c.clearRect(0,0,1080,1920);for(const [at,color] of cuts){const d=t-at;if(d<-IN-.001||d>OUT)continue;const k=d<0?1+d/IN+.12:1-d/OUT;c.fillStyle=color;for(let y=0;y<16;y++)for(let x=0;x<9;x++)if((BAYER[(y&3)*4+(x&3)]+.5)/16<k)c.fillRect(x*B,y*B,B,B)}})};
  // Pikselni raster pri dnu kadra (Bayerov uzorak iz igre); val se polako penje.
  const raster=(tl,duration,root)=>{const all=[...root.querySelectorAll('canvas.raster')].map(e=>{e.width=27;e.height=48;return[e.getContext('2d'),e.dataset.boja]});
    crtaj(tl,duration,t=>all.forEach(([c,b])=>{c.clearRect(0,0,27,48);c.fillStyle=b;for(let y=26;y<48;y++)for(let x=0;x<27;x++)if((BAYER[(y&3)*4+(x&3)]+.5)/16<(y-30)/17+Math.sin(x*.33+Math.floor(t*10)*.22)*.17)c.fillRect(x,y,1,1)}))};
  // Hangar igre: BAY3D i SHIP3D su neizmijenjeni moduli igre; ovdje je samo kamera i redoslijed dijelova.
  const W=270,H=480,SLOTS={engine:{o:[-30,0,0]},wings:{o:[0,0,0],side:24},extra:{o:[0,26,0]},decor:{o:[0,14,0]}},SIDRO={engine:[-33,0,0],wings:[-12,2,14],extra:[-20,9,0],decor:[-6,10,0]};
  function hangar(canvas){
    canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d'),buf=SHIP3D.buffer(W,H),room=BAY3D.create();room.size(W,H);
    // koraci: [vrijeme, dio, vrijednost]
    return({t,koraci=[],pocetak={},yaw,pitch=.27,zoom=1,power=.45,let:fly=0,dx=0,dy=0,soba=1})=>{
      const c={...pocetak},moves={};let novi=null;for(const [at,k,v] of koraci)if(t>=at){c[k]=v;novi=[at,k]}
      let sjaj=-1;if(novi){const e=(t-novi[0])/.42;if(e<1.4)sjaj=e;const slot=SLOTS[novi[1]];if(e<1&&slot){const k=out(e);moves[novi[1]=== 'decor'?'decor':novi[1]]={p:Math.min(1,k*1.25),o:slot.o.map(v=>v*(1-k)),side:(slot.side||0)*(1-k)}}}
      const S=W/128*zoom,bob=Math.round(Math.sin(t*1.6)*S*1.3),v={yaw,pitch,scale:S,dx:W*.035*Math.cos(yaw)+dx,dy:bob+dy},hall={...v,dx:W*.035*Math.cos(yaw),dy:0,scale:S};
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);
      if(soba>0){room.paint(hall,t,false);ctx.globalAlpha=soba;ctx.drawImage(room.back,0,0);ctx.globalAlpha=1}
      const b=SHIP3D.brush(ctx,v,W,H);
      if(fly>0)for(let i=0;i<80;i++){const p=rnd(i)+t*(.5+rnd(i+99)*1.1),f=p-Math.floor(p),x=130-f*260;b.line([[x,(rnd(i+200)-.5)*230,(rnd(i+300)-.5)*190],[x+3+fly*16,(rnd(i+200)-.5)*230,(rnd(i+300)-.5)*190]],['#ffffff','#8fd8ff','#b79bff'][i%3],.75*fly)}
      ctx.globalAlpha=1;SHIP3D.draw(ctx,buf,c,v,t,{moves,power:power+(sjaj>=0&&novi[1]==='engine'?.6*(1-sjaj/1.4):0),under:()=>{if(soba>.5&&!dx&&!dy)room.mirror(ctx,buf,v,-bob/S/Math.cos(pitch),false)}});
      if(soba>0){ctx.globalAlpha=soba;ctx.drawImage(room.front,0,0);ctx.globalAlpha=1}
      if(sjaj>=0){const k=Math.min(1,sjaj),x=-40+k*84;ctx.globalCompositeOperation='lighter';b.line(Array.from({length:17},(_,i)=>{const a=i*Math.PI/8;return[x,Math.cos(a)*20,Math.sin(a)*26]}),'#8ffcf5',.9*(1-k),1);
        const s=SIDRO[novi[1]]||[0,4,0],j=clamp(sjaj/1.4);for(const z of novi[1]==='wings'?[1,-1]:[1])for(let i=0;i<16;i++){const a=i*2.4,r=(3+rnd(i)*16)*j;b.dot(s[0]+Math.cos(a)*r,s[1]+Math.sin(a)*r*.8-j*j*5,s[2]*z+Math.sin(a*1.7)*r,.6,i%3?'#ffe9a3':'#ffffff',1-j)}ctx.globalCompositeOperation='source-over'}
    }}
  return{q,rnd,clamp,mix,out,kvacice,crtaj,udar,trzaj,slika,sastavi,prijelazi,raster,hangar};
})();
// Simboli na letjelici i logotip su slike: render čeka da se učitaju.
window.__hf=window.__hf||{};window.__hf.buildReady=window.__hf.buildReady||{};
window.__hf.buildReady.desetka=Promise.all([SHIP3D.ready,FILM.slika('assets/logo-znak.svg'),FILM.slika('assets/logo-rijec.svg'),document.fonts.load("40px 'Press Start 2P'",'SŠ'),document.fonts.load("700 40px Rajdhani",'SŠ')]);
