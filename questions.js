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


// Proširena, tematski raznolika pitanja. Formulacije i odgovori namjerno su
// kratki i jednoznačni; nova pitanja prolaze i tehničku provjeru pri odabiru.
Object.assign(BANK, {
  sport: [
    Q('sp01','Sport','choice','Koliko igrača jedne nogometne momčadi smije istodobno biti na terenu na početku utakmice?','11','Momčad započinje utakmicu s 11 igrača, uključujući vratara.',{options:['9','10','11','12'],level:1}),
    Q('sp02','Sport','choice','Koliko igrača jedne košarkaške momčadi istodobno igra na terenu?','5','U standardnoj košarci na terenu je pet igrača iz svake momčadi.',{options:['4','5','6','7'],level:1}),
    Q('sp03','Sport','choice','Koliko igrača jedne rukometne momčadi, uključujući vratara, istodobno igra na terenu?','7','Rukometna momčad ima šest igrača u polju i vratara.',{options:['5','6','7','8'],level:1}),
    Q('sp04','Sport','choice','Koliko igrača jedne odbojkaške momčadi istodobno igra na terenu?','6','U dvoranskoj odbojci svaka momčad ima šest igrača na terenu.',{options:['5','6','7','8'],level:1}),
    Q('sp05','Sport','choice','Kolika je službena duljina maratonske utrke?','42,195 km','Službena duljina maratona iznosi 42 kilometra i 195 metara.',{options:['40 km','42 km','42,195 km','45 km'],level:1}),
    Q('sp06','Sport','choice','Koliko disciplina obuhvaća desetoboj u atletici?','10','Desetoboj se sastoji od deset atletskih disciplina.',{options:['7','8','9','10'],level:1}),
    Q('sp07','Sport','choice','Koliko traje jedna četvrtina standardne FIBA košarkaške utakmice?','10 minuta','Prema pravilima FIBA-e utakmica se igra u četiri četvrtine od po deset minuta.',{options:['8 minuta','10 minuta','12 minuta','15 minuta'],level:2}),
    Q('sp08','Sport','choice','Kolika je duljina olimpijskog bazena za natjecanja u dugom bazenu?','50 m','Natjecanja u dugom bazenu održavaju se u bazenu dugom 50 metara.',{options:['25 m','33,3 m','50 m','100 m'],level:1}),
    Q('sp09','Sport','text','Koliko setova tenisač mora osvojiti da bi pobijedio u standardnom muškom pojedinačnom meču na Grand Slam turniru?',['3','tri'],'Muški pojedinačni mečevi na Grand Slam turnirima igraju se na tri osvojena seta.',{level:2}),
    Q('sp10','Sport','choice','Koja se sprava koristi u muškoj sportskoj gimnastici, ali ne i u ženskoj?','Konj s hvataljkama','Konj s hvataljkama jedna je od disciplina muške sportske gimnastike.',{options:['Greda','Dvovisinske ruče','Konj s hvataljkama','Preskok'],level:2}),
    Q('sp11','Sport','choice','U kojem se sportu izvodi bacanje diska?','Atletika','Bacanje diska jedna je od bacačkih disciplina u atletici.',{options:['Atletika','Plivanje','Sportska gimnastika','Veslanje'],level:1}),
    Q('sp12','Sport','choice','Koliko bodova vrijedi pogodak iza crte za tri poena u košarci?','3','Pogodak iza linije za tri poena vrijedi tri boda.',{options:['1','2','3','4'],level:1}),
    Q('sp13','Sport','text','Kako se naziva udarac kojim se u tenisu započinje poen?',['servis','početni udarac'],'Poen započinje servisom.',{level:1}),
    Q('sp14','Sport','choice','Koja je država bila domaćin prvih modernih Olimpijskih igara 1896. godine?','Grčka','Prve moderne Olimpijske igre održane su u Ateni 1896. godine.',{options:['Francuska','Grčka','Italija','Ujedinjeno Kraljevstvo'],level:2}),
    Q('sp15','Sport','order','Poredaj ove atletske discipline prema redoslijedu njihova izvođenja u muškom desetoboju, od prve prema posljednjoj.',['100 metara','Skok u dalj','Kugla','Skok u vis'],'Prvoga dana desetoboj počinje utrkom na 100 metara, a zatim slijede skok u dalj, bacanje kugle i skok u vis.',{level:3}),
    Q('sp16','Sport','choice','Koji je naziv za područje unutar kojeg vratar smije rukama igrati loptom u nogometu?','Kazneni prostor','Vratar smije igrati rukama unutar vlastitoga kaznenog prostora, uz propisana pravila.',{options:['Središnji krug','Kazneni prostor','Aut-linija','Gol-aut prostor'],level:2}),
    Q('sp17','Sport','choice','U kojem se sportu koristi pojam „ippon”?','Judo','Ippon označava odlučujući rezultat u judu.',{options:['Boks','Judo','Mačevanje','Taekwondo'],level:2}),
    Q('sp18','Sport','choice','Koliko je kilometara duga standardna olimpijska utrka u hodanju na 20 km?','20 km','Disciplina se održava na udaljenosti od 20 kilometara.',{options:['5 km','10 km','20 km','42,195 km'],level:1}),
    Q('sp19','Sport','multi','Koje su od navedenih discipline sportskog penjanja na Olimpijskim igrama u formatu kombinacije?',['Boulder','Lead'],'Boulder i lead discipline su sportskog penjanja; brzinsko penjanje zasebna je disciplina.',{options:['Boulder','Lead','Skijaški skokovi','Brzinsko penjanje'],level:3}),
    Q('sp20','Sport','choice','Koja je boja kartona kojom nogometni sudac isključuje igrača?','Crvena','Crveni karton označava isključenje igrača.',{options:['Plava','Žuta','Crvena','Zelena'],level:1})
  ],
  hrvatski: [
    Q('hr01','Hrvatski jezik','choice','Koji je padež u rečenici: „Razgovaram s prijateljem”?','Instrumental','Oblik „prijateljem” odgovara na pitanje s kim? i nalazi se u instrumentalu.',{options:['Genitiv','Dativ','Akuzativ','Instrumental'],level:2}),
    Q('hr02','Hrvatski jezik','choice','Koja je riječ pravilno napisana?','ne znam','Čestica „ne” uz glagol „znati” piše se odvojeno.',{options:['neznam','ne znam','ne-znam','neZnam'],level:1}),
    Q('hr03','Hrvatski jezik','choice','Koja je riječ imenica?','brzina','Riječ „brzina” imenuje osobinu odnosno pojam i pripada imenicama.',{options:['brzo','brzina','brz','brzati'],level:1}),
    Q('hr04','Hrvatski jezik','choice','Koja je riječ prilog u rečenici: „Sportaš je brzo potrčao”?','brzo','Riječ „brzo” pobliže određuje način izvođenja radnje.',{options:['Sportaš','je','brzo','potrčao'],level:2}),
    Q('hr05','Hrvatski jezik','choice','Koji je padež u izrazu „bez vode”?','Genitiv','Prijedlog „bez” u standardnoj uporabi zahtijeva genitiv.',{options:['Nominativ','Genitiv','Dativ','Lokativ'],level:2}),
    Q('hr06','Hrvatski jezik','choice','Koji je komparativ pridjeva „visok”?','viši','Komparativ pridjeva „visok” glasi „viši”.',{options:['visokiji','više visok','viši','najviši'],level:2}),
    Q('hr07','Hrvatski jezik','choice','Koja je rečenica pravilno napisana?','Idem s prijateljem.','Prijedlog „s” pravilno je upotrijebljen uz instrumental „prijateljem”.',{options:['Idem s prijateljem.','Idem sa prijatelj.','Idem s prijatelja.','Idem prijateljem s.'],level:2}),
    Q('hr08','Hrvatski jezik','choice','Koji je antonim riječi „oskudan”?','obilan','„Obilan” je značenjska suprotnost riječi „oskudan”.',{options:['rijedak','skroman','obilan','malen'],level:2}),
    Q('hr09','Hrvatski jezik','choice','Koji je sinonim riječi „hrabar”?','odvažan','Riječi „hrabar” i „odvažan” imaju slično značenje.',{options:['plašljiv','odvažan','neodlučan','oprezan'],level:1}),
    Q('hr10','Hrvatski jezik','text','Kako se naziva skup glasova koji se izgovara jednim izgovornim vrhom?',['slog'],'Slog je izgovorna jedinica koja se ostvaruje jednim izgovornim vrhom.',{level:3}),
    Q('hr11','Hrvatski jezik','choice','Koja je vrsta riječi riječ „ali”?','Veznik','Riječ „ali” povezuje surečenice ili rečenične dijelove i pripada veznicima.',{options:['Prijedlog','Veznik','Prilog','Usklik'],level:2}),
    Q('hr12','Hrvatski jezik','choice','Koji je padež u rečenici: „O djevojci razgovaramo”?','Lokativ','Prijedlog „o” u ovom značenju zahtijeva lokativ.',{options:['Genitiv','Dativ','Lokativ','Instrumental'],level:2}),
    Q('hr13','Hrvatski jezik','choice','Koji je infinitiv glagola „išao”?','ići','Oblik „išao” glagolski je pridjev radni glagola „ići”.',{options:['ići','iđati','hodati','išao'],level:2}),
    Q('hr14','Hrvatski jezik','choice','Koja je riječ pravilno napisana?','svjetski','Pridjev izveden od riječi „svijet” piše se „svjetski”.',{options:['svijetski','svjetski','svjetksi','svjetskiy'],level:1}),
    Q('hr15','Hrvatski jezik','match','Poveži padež s pitanjem na koje odgovara.',[['Nominativ','Tko? Što?'],['Genitiv','Koga? Čega?'],['Dativ','Komu? Čemu?'],['Akuzativ','Koga? Što?']],'Ovo su osnovna pitanja za četiri padeža u hrvatskom jeziku.',{level:2})
  ],
  matematika: [
    Q('ma01','Matematika','text','Koliko iznosi 15 % od 200?',['30'],'15 % od 200 iznosi 0,15 × 200 = 30.',{level:1}),
    Q('ma02','Matematika','text','Koliko iznosi 3/4 od 80?',['60'],'80 podijeljeno s 4 pa pomnoženo s 3 iznosi 60.',{level:1}),
    Q('ma03','Matematika','choice','Koliki je zbroj unutarnjih kutova trokuta u euklidskoj geometriji?','180°','Zbroj unutarnjih kutova svakog trokuta u euklidskoj geometriji iznosi 180 stupnjeva.',{options:['90°','180°','270°','360°'],level:1}),
    Q('ma04','Matematika','text','Koliko iznosi kvadratni korijen broja 144?',['12'],'12 × 12 = 144.',{level:1}),
    Q('ma05','Matematika','text','Koliko je 7 pomnoženo s 8?',['56'],'7 × 8 = 56.',{level:1}),
    Q('ma06','Matematika','choice','Koji je od navedenih brojeva prost?','29','Broj 29 djeljiv je samo s 1 i samim sobom.',{options:['21','27','29','33'],level:2}),
    Q('ma07','Matematika','text','Koliko iznosi opseg kvadrata sa stranicom duljine 6 cm?',['24','24 cm'],'Opseg kvadrata iznosi četiri puta duljina stranice: 4 × 6 = 24 cm.',{level:1}),
    Q('ma08','Matematika','text','Koliko iznosi površina pravokutnika duljine 8 cm i širine 5 cm?',['40','40 cm2','40 cm²'],'Površina pravokutnika iznosi 8 × 5 = 40 cm².',{level:1}),
    Q('ma09','Matematika','text','Riješi jednadžbu: 3x + 5 = 20. Kolika je vrijednost x?',['5'],'Oduzimanjem 5 dobiva se 3x = 15, pa je x = 5.',{level:2}),
    Q('ma10','Matematika','text','Koliko iznosi 2 na petu potenciju?',['32'],'2 × 2 × 2 × 2 × 2 = 32.',{level:2}),
    Q('ma11','Matematika','choice','Koji je decimalni zapis razlomka 1/4?','0,25','Jedna četvrtina jednaka je 0,25.',{options:['0,2','0,25','0,4','0,5'],level:1}),
    Q('ma12','Matematika','text','Koliko iznosi 20 % od 350?',['70'],'0,20 × 350 = 70.',{level:2}),
    Q('ma13','Matematika','choice','Koliko dijagonala ima peterokut?','5','Broj dijagonala mnogokuta računa se formulom n(n−3)/2; za peterokut je to 5.',{options:['3','4','5','6'],level:3}),
    Q('ma14','Matematika','text','Koji je najmanji zajednički višekratnik brojeva 6 i 8?',['24'],'Najmanji broj djeljiv i sa 6 i s 8 jest 24.',{level:2}),
    Q('ma15','Matematika','text','Koliko iznosi prosjek brojeva 4, 8 i 12?',['8'],'Aritmetička sredina iznosi (4 + 8 + 12) / 3 = 8.',{level:1}),
    Q('ma16','Matematika','choice','Koliko stupnjeva iznosi pravi kut?','90°','Pravi kut ima 90 stupnjeva.',{options:['45°','90°','180°','360°'],level:1}),
    Q('ma17','Matematika','text','Ako proizvod stoji 80 €, a cijena mu se smanji za 25 %, kolika je nova cijena?',['60','60 €'],'Popust iznosi 20 €, pa je nova cijena 60 €.',{level:2}),
    Q('ma18','Matematika','text','Nastavi niz: 3, 6, 12, 24, …',['48'],'Svaki se član niza dobiva množenjem prethodnoga s 2.',{level:1}),
    Q('ma19','Matematika','choice','Koji je rezultat izraza 18 ÷ 3 × 2?','12','Dijeljenje i množenje imaju jednak prioritet pa se računaju slijeva nadesno: 6 × 2 = 12.',{options:['3','6','12','18'],level:2}),
    Q('ma20','Matematika','text','Koliko iznosi 0,6 + 0,35?',['0,95','0.95'],'Poravnavanjem decimalnih mjesta dobiva se 0,95.',{level:2})
  ],
  priroda: [
    Q('pr01','Prirodne znanosti','choice','Koji je plin najzastupljeniji u Zemljinoj atmosferi?','Dušik','Dušik čini približno 78 % suhog zraka.',{options:['Kisik','Dušik','Ugljikov dioksid','Argon'],level:1}),
    Q('pr02','Prirodne znanosti','choice','Koji je organ primarno odgovoran za izmjenu plinova između zraka i krvi?','Pluća','Izmjena kisika i ugljikova dioksida odvija se u plućnim alveolama.',{options:['Srce','Jetra','Pluća','Bubreg'],level:1}),
    Q('pr03','Prirodne znanosti','choice','Koja je osnovna građevna i funkcionalna jedinica živih organizama?','Stanica','Stanica je osnovna građevna i funkcionalna jedinica živih bića.',{options:['Tkivo','Organ','Stanica','Organizam'],level:1}),
    Q('pr04','Prirodne znanosti','choice','Koja je oznaka za kemijski element kisik?','O','Kemijski simbol kisika je O.',{options:['K','O','Ox','Ki'],level:1}),
    Q('pr05','Prirodne znanosti','choice','Koji planet ima najviše poznatih prstenova i najpoznatiji je po njima?','Saturn','Saturnov sustav prstenova posebno je izražen i lako uočljiv.',{options:['Mars','Venera','Saturn','Merkur'],level:1}),
    Q('pr06','Prirodne znanosti','text','Koliko kromosoma ima uobičajena ljudska tjelesna stanica?',['46','46 kromosoma'],'Većina ljudskih tjelesnih stanica ima 46 kromosoma, odnosno 23 para.',{level:2}),
    Q('pr07','Prirodne znanosti','choice','Koja je SI jedinica za silu?','Newton','Sila se u SI sustavu mjeri njutnima (N).',{options:['Joule','Watt','Newton','Pascal'],level:2}),
    Q('pr08','Prirodne znanosti','choice','Koji vitamin ljudsko tijelo može stvarati u koži pod utjecajem UVB zračenja?','Vitamin D','UVB zračenje potiče sintezu vitamina D u koži.',{options:['Vitamin A','Vitamin B12','Vitamin C','Vitamin D'],level:2}),
    Q('pr09','Prirodne znanosti','choice','Kako se naziva proces kojim biljke uz pomoć svjetlosti stvaraju organske tvari iz ugljikova dioksida i vode?','Fotosinteza','Fotosinteza pretvara svjetlosnu energiju u kemijsku energiju pohranjenu u organskim spojevima.',{options:['Stanično disanje','Fotosinteza','Fermentacija','Transpiracija'],level:2}),
    Q('pr10','Prirodne znanosti','text','Pri standardnom atmosferskom tlaku, pri kojoj temperaturi voda vrije na razini mora?',['100','100 °C','100 stupnjeva'],'Pri standardnom atmosferskom tlaku voda vrije pri 100 °C.',{level:1}),
    Q('pr11','Prirodne znanosti','choice','Koja je krvna stanica primarno zadužena za prijenos kisika?','Eritrocit','Eritrociti s pomoću hemoglobina prenose kisik.',{options:['Leukocit','Trombocit','Eritrocit','Neuron'],level:2}),
    Q('pr12','Prirodne znanosti','choice','Koji dio stanice sadrži većinu njezine nasljedne informacije?','Jezgra','U eukariotskim stanicama većina DNA nalazi se u jezgri.',{options:['Ribosom','Jezgra','Stanična membrana','Citoplazma'],level:2})
  ],
  povijest: [
    Q('po01','Povijest','choice','Koje je godine pao Berlinski zid?','1989.','Berlinski zid otvoren je u studenome 1989. godine.',{options:['1945.','1961.','1989.','1991.'],level:2}),
    Q('po02','Povijest','choice','Koje je godine počeo Prvi svjetski rat?','1914.','Prvi svjetski rat počeo je 1914. godine.',{options:['1905.','1914.','1918.','1939.'],level:1}),
    Q('po03','Povijest','choice','Koje je godine završio Drugi svjetski rat u Europi?','1945.','Rat u Europi završio je u svibnju 1945. godine.',{options:['1939.','1943.','1945.','1948.'],level:1}),
    Q('po04','Povijest','choice','Koja je civilizacija izgradila Machu Picchu?','Inke','Machu Picchu izgradili su Inke na području današnjeg Perua.',{options:['Maje','Azteci','Inke','Feničani'],level:2}),
    Q('po05','Povijest','choice','U kojem je stoljeću započela Francuska revolucija?','18. stoljeću','Francuska revolucija započela je 1789. godine, u 18. stoljeću.',{options:['16. stoljeću','17. stoljeću','18. stoljeću','19. stoljeću'],level:2}),
    Q('po06','Povijest','order','Poredaj događaje kronološki, od najstarijega prema najnovijemu.',['Pad Zapadnog Rimskog Carstva','Početak Francuske revolucije','Početak Prvog svjetskog rata','Pad Berlinskog zida'],'Događaji su se zbili 476., 1789., 1914. i 1989. godine.',{level:3}),
    Q('po07','Povijest','choice','Tko je bio prvi rimski car?','August','Oktavijan August smatra se prvim rimskim carem.',{options:['Julije Cezar','August','Neron','Trajan'],level:2}),
    Q('po08','Povijest','choice','Koje je godine čovjek prvi put stupio na Mjesec?','1969.','Neil Armstrong i Buzz Aldrin stupili su na Mjesec 1969. godine.',{options:['1957.','1961.','1969.','1972.'],level:1})
  ],
  informatika: [
    Q('in01','Informatika','choice','Što označava kratica CPU?','Središnja procesorska jedinica','CPU je središnja procesorska jedinica računala.',{options:['Glavna memorija','Središnja procesorska jedinica','Grafička kartica','Mrežna kartica'],level:2}),
    Q('in02','Informatika','choice','Koji je od navedenih primjera operacijski sustav?','Linux','Linux je obitelj operacijskih sustava.',{options:['HTML','Linux','HTTP','USB'],level:1}),
    Q('in03','Informatika','choice','Koliko bitova čini jedan bajt u uobičajenom računalnom prikazu?','8','Jedan bajt sastoji se od osam bitova.',{options:['2','4','8','16'],level:1}),
    Q('in04','Informatika','choice','Koja se oznaka najčešće koristi za sigurnu verziju HTTP protokola?','HTTPS','HTTPS koristi TLS za šifriranje komunikacije između preglednika i poslužitelja.',{options:['FTP','HTML','HTTPS','SMTP'],level:2}),
    Q('in05','Informatika','choice','Koja je ekstenzija uobičajena za datoteke JavaScripta?','.js','Datoteke s JavaScript kodom najčešće imaju ekstenziju .js.',{options:['.css','.html','.js','.py'],level:1}),
    Q('in06','Informatika','choice','Što u tablici podataka označava primarni ključ?','Jedinstveni identifikator zapisa','Primarni ključ jednoznačno identificira svaki zapis u tablici.',{options:['Naslov tablice','Jedinstveni identifikator zapisa','Lozinku korisnika','Redak zaglavlja'],level:3})
  ],
  kultura: [
    Q('ku01','Kultura','choice','Tko je napisao roman „Zločin i kazna”?','Fjodor Mihajlovič Dostojevski','Roman „Zločin i kazna” napisao je ruski književnik Fjodor Mihajlovič Dostojevski.',{options:['Lav Tolstoj','Fjodor Mihajlovič Dostojevski','Anton Čehov','Mihail Bulgakov'],level:2}),
    Q('ku02','Kultura','choice','Koji je skladatelj napisao Devetu simfoniju, poznatu po „Odi radosti”?','Ludwig van Beethoven','„Oda radosti” dio je Beethovenove Devete simfonije.',{options:['Wolfgang Amadeus Mozart','Johann Sebastian Bach','Ludwig van Beethoven','Frédéric Chopin'],level:2}),
    Q('ku03','Kultura','choice','U kojem se muzeju u Parizu nalazi slika Mona Lisa?','Louvre','Mona Lisa izložena je u muzeju Louvre u Parizu.',{options:['Musée d’Orsay','Louvre','Centre Pompidou','British Museum'],level:1}),
    Q('ku04','Kultura','choice','Koji je književni rod karakterističan za izvođenje na pozornici?','Drama','Drama je književni rod namijenjen scenskom izvođenju.',{options:['Lirika','Epika','Drama','Esej'],level:2}),
    Q('ku05','Kultura','choice','Koji je instrument poznat po tipkama, čekićima i žicama?','Klavir','Pritiskom tipke klavira pokreće se čekić koji udara odgovarajuću žicu.',{options:['Flauta','Klavir','Truba','Violina'],level:1}),
    Q('ku06','Kultura','choice','Koji je redatelj snimio film „Jurski park” iz 1993. godine?','Steven Spielberg','Film „Jurski park” iz 1993. režirao je Steven Spielberg.',{options:['James Cameron','Steven Spielberg','George Lucas','Ridley Scott'],level:2})
  ],
  promet: [
    Q('prm01','Promet','choice','Što vozač mora učiniti na znaku „STOP”?','Potpuno zaustaviti vozilo','Znak STOP obvezuje vozača na potpuno zaustavljanje i propuštanje vozila prema pravilima prednosti.',{options:['Samo usporiti','Potpuno zaustaviti vozilo','Dati zvučni signal','Uključiti sva četiri pokazivača smjera'],level:1}),
    Q('prm02','Promet','choice','Koja je najveća dopuštena brzina za osobni automobil na autocesti u Hrvatskoj, ako prometnim znakom nije određeno drukčije?','130 km/h','Opće ograničenje brzine na autocesti za osobne automobile u Hrvatskoj iznosi 130 km/h.',{options:['100 km/h','110 km/h','130 km/h','150 km/h'],level:2}),
    Q('prm03','Promet','choice','Koje svjetlo na semaforu znači zabranu prolaska?','Crveno','Crveno svjetlo na semaforu označava zabranu prolaska.',{options:['Zeleno','Žuto','Crveno','Trepćuće zeleno'],level:1}),
    Q('prm04','Promet','choice','Na kojoj se strani kolnika u Hrvatskoj u pravilu odvija promet?','Desnoj','U Hrvatskoj se promet odvija desnom stranom kolnika.',{options:['Lijevoj','Desnoj','Sredinom','Ovisi o vrsti vozila'],level:1})
  ]
});
