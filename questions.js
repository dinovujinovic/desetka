/* BAZA PITANJA
   Svako pitanje: {id, cat, type, text, answer, options, explain, level, data}
   Tipovi: map, choice, flags, shape, text, clues, reveal, slider, order, match, sort, multi
   Novo pitanje = novi redak. Nova država = novi redak u COUNTRIES
   (iz nje nastaju 4 pitanja: karta, glavni grad, zastava, oblik). */

// ISO 3166 numerički | alfa-2 | država | glavni grad | kontinent
const COUNTRIES = `040|at|Austrija|Beč|Europa
056|be|Belgija|Bruxelles|Europa
100|bg|Bugarska|Sofija|Europa
203|cz|Češka|Prag|Europa
208|dk|Danska|Kopenhagen|Europa
246|fi|Finska|Helsinki|Europa
250|fr|Francuska|Pariz|Europa
276|de|Njemačka|Berlin|Europa
300|gr|Grčka|Atena|Europa
348|hu|Mađarska|Budimpešta|Europa
352|is|Island|Reykjavík|Europa
372|ie|Irska|Dublin|Europa
380|it|Italija|Rim|Europa
578|no|Norveška|Oslo|Europa
616|pl|Poljska|Varšava|Europa
620|pt|Portugal|Lisabon|Europa
642|ro|Rumunjska|Bukurešt|Europa
703|sk|Slovačka|Bratislava|Europa
705|si|Slovenija|Ljubljana|Europa
724|es|Španjolska|Madrid|Europa
752|se|Švedska|Stockholm|Europa
792|tr|Turska|Ankara|Azija
156|cn|Kina|Peking|Azija
356|in|Indija|New Delhi|Azija
392|jp|Japan|Tokio|Azija
496|mn|Mongolija|Ulan Bator|Azija
704|vn|Vijetnam|Hanoi|Azija
764|th|Tajland|Bangkok|Azija
818|eg|Egipat|Kairo|Afrika
404|ke|Kenija|Nairobi|Afrika
504|ma|Maroko|Rabat|Afrika
124|ca|Kanada|Ottawa|Sjeverna Amerika
192|cu|Kuba|Havana|Sjeverna Amerika
484|mx|Meksiko|Ciudad de México|Sjeverna Amerika
032|ar|Argentina|Buenos Aires|Južna Amerika
076|br|Brazil|Brasília|Južna Amerika
152|cl|Čile|Santiago|Južna Amerika
170|co|Kolumbija|Bogotá|Južna Amerika
604|pe|Peru|Lima|Južna Amerika
036|au|Australija|Canberra|Oceanija
554|nz|Novi Zeland|Wellington|Oceanija`.split('\n').map(r=>{const [num,a2,name,capital,cont]=r.split('|');return{num,a2,name,capital,cont}});

const Q=(id,cat,type,text,answer,explain,extra={})=>({id,cat,type,text,answer,explain,level:2,...extra});
const C='choice',T='text',S='slider',L='Logika',Z='Opće znanje',P='Procjena',V='Pogodi što je';
const slide=(id,text,ans,min,max,tol,unit,explain)=>Q(id,P,S,text,ans,explain,{data:{min,max,tol,unit}});

const BANK={
 map:[], capital:[], flags:[], shape:[],
 logic:[
  Q('l1',L,T,'Nastavi niz: 2, 6, 12, 20, 30…',['42'],'Razlike rastu za 2: +4, +6, +8, +10, +12.'),
  Q('l2',L,C,'Koji pojam ne pripada ostalima?','Mjesec','Ostalo su planeti, a Mjesec je prirodni satelit.',{options:['Mars','Venera','Mjesec','Jupiter']}),
  Q('l3',L,C,'Ana je starija od Ive, a Marko je mlađi od Ive. Tko je najstariji?','Ana','Redoslijed je Ana, Iva, Marko.',{options:['Ana','Iva','Marko','Ne može se znati']}),
  Q('l4',L,T,'Pet strojeva u pet minuta izradi pet dijelova. Koliko je minuta potrebno da 100 strojeva izradi 100 dijelova?',['5'],'Svaki stroj izradi jedan dio za 5 minuta.'),
  Q('l5',L,T,'Površina koju prekrivaju lopoči svakog se dana udvostručuje. Ako prekriju cijelo jezero za 48 dana, koji će dan prekriti polovicu jezera?',['47','47.'],'Dan prije potpunog prekrivanja jezera lopoči su zauzimali polovicu njegove površine.'),
  Q('l6',L,T,'Koje slovo slijedi u nizu: P, U, S, Č, P, S…?',['N'],'To su početna slova dana u tjednu; zadnja je nedjelja.'),
  Q('l7',L,C,'Koji broj je uljez?','39','39 = 3 × 13, ostali su prosti brojevi.',{options:['17','23','29','39']}),
  Q('l8',L,T,'Reket i loptica zajedno stoje 1,10 €. Reket je 1 € skuplji od loptice. Koliko centi stoji loptica?',['5'],'Loptica 0,05 € i reket 1,05 €.'),
  Q('l9',L,T,'Nastavi niz: 81, 27, 9, 3, …',['1'],'Svaki se broj dijeli s 3.'),
 ],
 know:[
  Q('z1',Z,T,'U kojem je mjestu rođen Nikola Tesla?',['Smiljan','u Smiljanu'],'Tesla je rođen 1856. u Smiljanu kraj Gospića.'),
  Q('z2',Z,C,'Koji je najveći organ ljudskoga tijela?','Koža','Koža odrasle osobe ima površinu od oko 1,5 do 2 m².',{options:['Jetra','Koža','Pluća','Mozak']}),
  Q('z3',Z,'order','Poredaj navedene događaje kronološki, od najstarijega prema najnovijemu.',['Gutenbergov tisak','Kolumbov dolazak u Ameriku','Francuska revolucija','Prvi čovjek na Mjesecu'],'Oko 1450., 1492., 1789. i 1969.'),
  Q('z4',Z,'match','Poveži svakog autora s njegovim djelom.',[['Marko Marulić','Judita'],['Ivan Gundulić','Osman'],['Ivan Mažuranić','Smrt Smail-age Čengića'],['August Šenoa','Zlatarovo zlato']],'Četiri klasika hrvatske književnosti.'),
  Q('z5',Z,'sort','Razvrstaj životinje u odgovarajuće skupine.',{'Sisavci':['Dupin','Šišmiš'],'Ptice':['Pingvin','Noj']},'Dupin i šišmiš doje mlade; pingvin i noj su ptice iako ne lete.'),
  Q('z6',Z,T,'Koja je kemijska oznaka za zlato?',['Au'],'Au dolazi od latinske riječi aurum.'),
  Q('z7',Z,'order','Poredaj planete prema udaljenosti od Sunca, od najbližega prema najudaljenijemu.',['Merkur','Venera','Zemlja','Mars'],'To su četiri stjenovita planeta.'),
  Q('z8',Z,'match','Poveži svaku osobu s njezinim izumom ili otkrićem.',[['Nikola Tesla','Indukcijski motor'],['Alexander G. Bell','Telefon'],['Alexander Fleming','Penicilin'],['Johannes Gutenberg','Tiskarski stroj']],'Fleming je penicilin otkrio 1928.'),
  Q('z9',Z,'sort','Razvrstaj navedene pojmove na rijeke i planine.',{'Rijeke':['Drava','Kupa'],'Planine':['Velebit','Dinara']},'Na Dinari je najviši vrh Hrvatske (Sinjal).'),
  Q('z10',Z,C,'Koje je godine Republika Hrvatska postala članica Europske unije?','2013.','Hrvatska je članica od 1. srpnja 2013.',{options:['2004.','2007.','2013.','2023.']}),
 ],
 estimate:[
  slide('p1','Kolika je visina Mount Everesta?',8849,5000,11000,1500,'m','Službena visina iz 2020. je 8849 m.'),
  slide('p2','Kolika je zračna udaljenost od Zagreba do Splita?',260,50,600,150,'km','Oko 260 km; cestom je znatno dulje.'),
  slide('p3','Kolika je visina Eiffelova tornja, uključujući antene?',330,100,600,100,'m','Visok je oko 330 m.'),
  slide('p4','Koje je godine predstavljen prvi model iPhonea?',2007,1995,2020,5,'. godine','Predstavljen je u siječnju 2007.'),
  slide('p5','Koliko je stanovnika imala Hrvatska prema popisu iz 2021. godine?',3872,2500,6000,700,'tisuća','Popisano je oko 3,87 milijuna stanovnika.'),
  slide('p6','Kolika je prosječna udaljenost Mjeseca od Zemlje?',384,100,900,150,'tisuća km','Prosječno oko 384 400 km.'),
  slide('p7','Koliko kostiju ima odrasli čovjek?',206,100,400,60,'kostiju','Obično 206; novorođenče ih ima više.'),
  slide('p8','Kolika je brzina zvuka u zraku pri temperaturi od 20 °C?',343,100,1000,200,'m/s','Približno 343 m/s.'),
 ],
 reveal:[['🐘','slon'],['🦒','žirafa'],['🐙','hobotnica'],['🚲','bicikl'],['🎸','gitara'],['🐧','pingvin'],['⚓','sidro'],['☂️','kišobran']]
   .map(([e,a],i)=>Q('r'+i,V,'reveal','Što se krije iza pločica? Što manje ih otvoriš, to bolje.',[a],'Odgovor: '+a+'.',{data:{emoji:e}})),
 multi:[
  Q('x1',Z,'multi','Koje su od navedenih životinja sisavci?',['Dupin','Šišmiš'],'Dupin i šišmiš su sisavci; pingvin i krokodil nisu.',{options:['Dupin','Pingvin','Šišmiš','Krokodil']}),
  Q('x2',Z,'multi','Koje su tvrdnje o Sunčevu sustavu točne?',['Zemlja kruži oko Sunca.','Jupiter je najveći planet.'],'Zemlja kruži oko Sunca, a Jupiter je najveći planet Sunčeva sustava.',{options:['Zemlja kruži oko Sunca.','Sunce kruži oko Zemlje.','Jupiter je najveći planet.','Mars je najveći planet.']}),
  Q('x3',L,'multi','Koji su od navedenih brojeva prosti?',['2','11','17'],'Prosti brojevi imaju točno dva pozitivna djelitelja.',{options:['2','9','11','17']}),
  Q('x4',Z,'multi','Koje su države članice Europske unije?',['Hrvatska','Slovenija','Austrija'],'Hrvatska, Slovenija i Austrija članice su Europske unije.',{options:['Hrvatska','Srbija','Slovenija','Austrija']}),
  Q('x5',Z,'multi','Koje su od navedenih veličina SI jedinice?',['metar','sekunda','kilogram'],'Metar, sekunda i kilogram osnovne su SI jedinice.',{options:['metar','litra','sekunda','kilogram']})
 ],
 clues:[
  Q('t1',V,'clues','Koja je to građevina?',['Koloseum','Kolosej'],'Koloseum je dovršen u 1. stoljeću.',{data:['Stara je gotovo 2000 godina.','Primala je desetke tisuća gledatelja.','Nalazi se u Rimu.']}),
  Q('t2',V,'clues','Koja je to životinja?',['klokan','kengur'],'Mladunče klokana razvija se u majčinoj tobolici.',{data:['Dobar sam boksač.','Mlade nosim u tobolcu.','Skačem po Australiji.']}),
  Q('t3',V,'clues','Koji je to predmet?',['kompas'],'Igla kompasa poravnava se sa Zemljinim magnetskim poljem.',{data:['Stane u džep.','Pomorci me dugo koriste.','Moja igla pokazuje sjever.']}),
 ]
};

// Pitanja generirana iz popisa država
COUNTRIES.forEach(c=>{
  BANK.map.push(Q('m'+c.num,'Geografija','map',`Odaberi državu ${c.name} na karti svijeta.`,c.num,`${c.name}: ${c.cont}, glavni grad ${c.capital}.`));
  BANK.capital.push(Q('g'+c.num,'Geografija',T,`Koji je glavni grad ${c.name}?`,[c.capital],`Glavni grad je ${c.capital}.`,{data:{a2:c.a2}}));
  BANK.flags.push(Q('f'+c.num,'Geografija','flags',`Koja od ponuđenih zastava pripada državi ${c.name}?`,c.a2,`${c.name}: ${c.cont}.`));
  BANK.shape.push(Q('s'+c.num,V,'shape','Koju državu prikazuje ovaj geografski oblik?',c.name,`To je ${c.name}.`,{data:{num:c.num}}));
});
