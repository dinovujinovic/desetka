// DESETKA: simboli i površine po nazivu kategorije. Isti crteži na brodovima i planetima.
const {ICONS,DECOR_CATEGORY,iconSVG,surfaceSVG}=(()=>{
const S='stroke="#0b0e22" stroke-width="1.3" stroke-linejoin="round"';
const P=(d,f,a=S)=>`<path d="${d}" fill="${f}" ${a}/>`,O=(x,y,r,f,a=S)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`,R=(x,y,w,h,f,a=S)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${f}" ${a}/>`,L=(d,c,w=1.4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICONS={ // 32 x 32
'Sport':O(16,16,14,'#f4f6fb')+P('M16 10l6 4.4-2.3 7h-7.4L10 14.4z','#14172e')+L('M16 10V3M22 14.4l6.5-2M19.7 21.4l4 5.8M12.3 21.4l-4 5.8M10 14.4l-6.500-2','#14172e')+P('M12 3l4 2 4-2-4-1zM28.500 8l-1 4.500 2.300 4zM25 27l-3.500-.500-2 3zM7 27l3.500-.500 2 3zM3.500 8l1 4.500-2.300 4z','#14172e'),
'Geografija':L('M5 25q11 9 23-2M16 29v2M10 31h12','#ffd166',2)+O(16,15,13,'#2f86e0')+P('M9 5l6 1 1 3-3 2 1 3-3 1-2-2-4 1q0-6 4-9zM13 17l4 1 2 3-2 2-1 4-2-3-2-4zM20 6l5 3 2 5-3 1-1 4-3-3 1-4-3-2z','#54d67a','')+L('M16 2q-7 13 0 26M16 2q7 13 0 26M3 15h26','#ffffff55',.8),
'Povijest':P('M4 9l12-7 12 7z','#f0d9a0')+R(5,9,22,3,'#d9b466')+R(7,12,4,13,'#f0d9a0')+R(14,12,4,13,'#f0d9a0')+R(21,12,4,13,'#f0d9a0')+R(4,25,24,3,'#d9b466')+R(2,28,28,3,'#b08a45')+L('M9 14v9M16 14v9M23 14v9','#b08a45',.8),
'Opće znanje':P('M16 2a10 10 0 016 18l-1 3H11l-1-3A10 10 0 0116 2z','#ffe66b')+R(11,23,10,6,'#aab4dd')+L('M11 26h10M13 31h6','#46539a')+L('M13 18l3-5 3 5M16 13v9','#c97a12')+L('M10 11q1-5 6-6','#fff'),
'Matematika':R(5,2,22,28,'#3b82f6')+R(8,5,16,7,'#c8fff4')+L('M18 8.500h4','#14172e')+[0,1,2].map(x=>[0,1].map(y=>R(8+x*6,15+y*7,4,5,y&&x===2?'#ffb35c':'#eef2ff')).join('')).join(''),
'Prirodne znanosti':[0,60,120].map(a=>`<ellipse cx="16" cy="16" rx="15" ry="5.5" transform="rotate(${a} 16 16)" fill="none" stroke="#6ee7a0" stroke-width="1.6"/>`).join('')+O(16,16,4,'#ff6fb5')+O(31,16,2,'#fff')+O(8.500,3,2,'#fff')+O(8.500,29,2,'#fff'),
'Informatika i tehnologija':L('M10 1v6M16 1v6M22 1v6M10 25v6M16 25v6M22 25v6M1 10h6M1 16h6M1 22h6M25 10h6M25 16h6M25 22h6','#ffd166',2)+R(6,6,20,20,'#1c2450')+R(11,11,10,10,'#32e6dc')+L('M11 16h4v-5M21 18h-3v3','#1c2450'),
'Kultura i umjetnost':P('M2 4q8 4 17 0v11q-2 9-8.500 10Q3 23 2 15z','#ffd166')+L('M6 11h3M13 11h3M7 17q4 5 8 0','#14172e',1.8)+P('M14 12q8 4 16 0v10q-1 8-8 9-7-1-8-9z','#ff6fb5')+L('M17 19h3M24 19h3M18 27q4-4 8 0','#14172e',1.8),
'Ekonomija i financijska pismenost':[24,19].map(y=>`<ellipse cx="11" cy="${y+3}" rx="9" ry="3.500" fill="#d9a020" ${S}/>`).join('')+O(20,13,11,'#ffd166')+O(20,13,8,'none','stroke="#a9760c" stroke-width="1"')+L('M24 9q-7-3-8 4t8 4M13 12h7M13 15h7','#7a5200',1.7),
'Promet':R(10,1,12,24,'#2b2f55')+O(16,6,3.2,'#ff4d4d')+O(16,13,3.2,'#ffd166')+O(16,20,3.2,'#4ade80')+R(14,25,4,6,'#8b93a7')+L('M9 6H5M9 13H5M9 20H5M23 6h4M23 13h4M23 20h4','#8b93a7',2),
'Logika':P('M4 9h8a4 4 0 118 0h8v8a4 4 0 110 8v5H4v-8a4 4 0 100-8z','#8d5aff')+L('M7 12h5M7 27h16','#c9b6ff'),
'Svakodnevno praktično znanje':L('M11 12V7h10v5','#aab4dd',2.600)+R(2,12,28,17,'#e5483b')+L('M2 19h28','#7c1f18',1.6)+R(8,16,4,6,'#ffd166')+R(20,16,4,6,'#ffd166'),
'Zanimljivosti iz svijeta':L('M20 20l10 10','#c97a3a',5)+O(13,13,11,'#bfe9ff','stroke="#ffd166" stroke-width="2.500"')+P('M13 5l2.300 5.300 5.700.500-4.300 3.800 1.300 5.600-5-3-5 3 1.300-5.600L5 10.800l5.700-.500z','#ff6fb5')};
// Šifre ukrasa iz baze (decor 1..13) -> naziv kategorije.
const DECOR_CATEGORY={1:'Sport',2:'Geografija',3:'Povijest',4:'Opće znanje',5:'Matematika',6:'Prirodne znanosti',7:'Informatika i tehnologija',8:'Kultura i umjetnost',9:'Ekonomija i financijska pismenost',10:'Promet',11:'Logika',12:'Svakodnevno praktično znanje',13:'Zanimljivosti iz svijeta'};
// Površine planeta, 100 x 100.
const G=(c,w)=>d=>L(d,c,w);
const SURFACE={
'Sport':['#2f9e56',[0,20,40,60,80].map(x=>R(x,0,10,100,'#38b566','')).join('')+G('#eef2ff',2)('M0 50h100M50 0v100M25 0v16h50V0M25 100V84h50v16')+O(50,50,22,'none','stroke="#eef2ff" stroke-width="2"')],
'Geografija':['#1f6fd0',P('M8 22l18-12 18 4 2 12-12 6 4 12-10 4-8-10-14 2zM34 54l16 4 8 12-10 8-2 18-10-12-6-18zM60 14l20 4 14 18-10 6-4 18-14-12 4-14-14-8zM72 72l16-4 4 12-14 8z','#4cc46c','')+P('M20 2h55l-12 7H35zM25 98h50l-10-7H38z','#eef2ff','')],
'Povijest':['#b98a45',P('M0 72l20-22 20 22zM55 68l18-26 27 30z','#d9b466','')+R(12,18,5,24,'#f0d9a0','')+R(24,14,5,28,'#f0d9a0','')+R(10,11,22,4,'#f0d9a0','')+R(70,16,5,18,'#f0d9a0','')+R(82,24,5,10,'#f0d9a0','')+G('#7a5426',2)('M0 76h100M8 86h30M50 90h40M40 30l8 5 6-4')],
'Opće znanje':['#5b46b8',G('#ffe66b',1.5)('M10 30h18M14 36h14M72 70h18M72 76h12M12 68l10-6 10 6v16l-10-6-10 6zM70 14l12-5 12 5-12 5zM82 19v10')+O(20,14,3,'#ffe66b','')+O(84,52,2,'#fff','')+O(42,88,2,'#fff','')],
'Matematika':['#1d4fa8',G('#9fd8ff',.6)('M0 20h100M0 40h100M0 60h100M0 80h100M20 0v100M40 0v100M60 0v100M80 0v100')+G('#fff',2.500)('M12 16h12M18 10v12M74 14l10 10M84 14L74 24M10 78h14M10 86h14M70 80h18M79 73v.5M79 87v.5M36 12l10-6 10 6z')],
'Prirodne znanosti':['#146b62',G('#6ee7a0',1.4)('M12 70h16l-4-14V44h-8v12zM14 44h12M70 16q20 8 0 16t0 16M84 16q-20 8 0 16t0 16M74 20h6M74 36h6')+O(20,64,3,'#ff6fb5','')+O(22,36,2,'#6ee7a0','')+O(82,76,6,'none','stroke="#6ee7a0" stroke-width="1.5"')+O(68,86,3,'#6ee7a0','')],
'Informatika i tehnologija':['#0c2b48',G('#32e6dc',1.4)('M0 20h22l8 10h14M0 62h16l10 12v26M100 30H78L66 18V0M100 66H82l-8 8H58l-6 12v14M20 0v10l8 8M84 100V84l8-8')+[[22,20],[44,30],[16,62],[66,18],[78,30],[58,74],[28,18]].map(([x,y])=>O(x,y,2.500,'#ffd166','')).join('')],
'Kultura i umjetnost':['#6a2a8c',P('M0 100V74l8-8 8 8v-6h10V58q10-14 20 0v10h10v-8l22-12 22 12v40z','#3b1656','')+G('#ffd166',1.6)('M62 68v26M70 68v26M78 68v26M86 68v26M14 22q6-14 14-8t-2 18M28 32v-18M70 14v18M70 14l14-3v18')+O(67,32,3,'#ffd166','')+O(81,29,3,'#ffd166','')],
'Ekonomija i financijska pismenost':['#8a6a12',G('#ffe08a',3)('M8 82V68M18 82V58M28 82V46M72 30V20M82 30V14M92 30V6')+G('#6ee7a0',2.500)('M6 46l16-12 10 6 20-22M44 18h8v8')+O(78,72,10,'#ffd166','')+O(18,18,7,'#ffd166','')],
'Promet':['#2f8a5a',P('M-5 70Q40 40 50 0h18Q58 56 5 100zM40 45l65 20v16L30 56z','#3a3f55','')+G('#ffd166',1.6)('M3 85l8-7M18 70l8-8M34 54l7-9M48 34l3-10M46 53l9 3M66 60l9 3M86 66l9 3')+R(74,20,12,7,'#ff5d5d','')+R(14,32,11,7,'#5cc8ff','')],
'Logika':['#2a1a6e',G('#b79bff',2)('M10 10h30v14H24v14H10zM60 8h30v30M76 24v14H62M10 62h14v14h16v14H10M60 62h30v28H74V76H60z')+O(32,31,3,'#32e6dc','')+O(68,76,3,'#32e6dc','')],
'Svakodnevno praktično znanje':['#4c7a22',P('M6 46l16-14 16 14v18H6zM64 82l13-12 13 12v14H64z','#eef2ff','')+P('M6 46l16-14 16 14zM64 82l13-12 13 12z','#e5483b','')+R(17,52,9,12,'#7a4a20','')+G('#ffd166',3)('M66 18l18 18M82 14a7 7 0 108 8M12 80h24M14 88h18')],
'Zanimljivosti iz svijeta':['#1f7f8f',P('M0 80q20-22 36 0zM62 84l16-38 16 38z','#f0d9a0','')+G('#eef2ff',1.5)('M18 66V30M18 30q-12-2-14 8M18 30q12-2 14 8M18 30q-4-12-12-10M18 30q4-12 12-10')+O(76,18,9,'#ffd166','')+G('#ff9fd0',2)('M44 12q0-8 8-8t4 10q-4 2-4 7M52 27v.5')]};
const iconSVG=name=>`<svg class="mark" viewBox="-1 -1 34 34" aria-hidden="true">${ICONS[name]||''}</svg>`;
const surfaceSVG=name=>`<svg class="surface" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="${SURFACE[name][0]}"/>${SURFACE[name][1]}</svg>`;
return {ICONS,DECOR_CATEGORY,iconSVG,surfaceSVG};
})();
