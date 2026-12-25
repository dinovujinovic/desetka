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
    Q('hr14','Hrvatski jezik','choice','Koja je pravilna množina imenice „oko” kada označava organ vida?','oči','Imenica „oko” u značenju organa vida ima nepravilnu množinu „oči”.',{options:['oka','očiji','oči','okovi'],level:2}),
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


// DODATNA UJEDNAČENA BAZA – proširenje 25. 12. 2026.

BANK.logic=BANK.logic||[];
BANK.logic.push(Q("logicx001","Logika",'choice',"Koji broj nedostaje u nizu 3, 6, 12, 24, …?","48","Svaki se član množi s dva.",{options:["36","42","48","54"],level:1}));
BANK.logic.push(Q("logicx002","Logika",'choice',"Ako su svi borovi stabla, a nijedno stablo nije životinja, što sigurno vrijedi?","Nijedan bor nije životinja","Zaključak slijedi iz dviju zadanih tvrdnji.",{options:["Svi borovi su životinje","Nijedan bor nije životinja","Sve životinje su borovi","Neka stabla su životinje"],level:2}));
BANK.logic.push(Q("logicx003","Logika",'choice',"Koliko je sati 90 minuta nakon 10:45?","12:15","Nakon 60 minuta je 11:45, a nakon još 30 minuta 12:15.",{options:["11:15","12:00","12:15","12:30"],level:1}));
BANK.logic.push(Q("logicx004","Logika",'choice',"Koji broj ne pripada nizu 4, 9, 16, 25, 36?","Nijedan","Svi su brojevi kvadrati cijelih brojeva od 2 do 6.",{options:["4","9","16","25","Nijedan"],level:2}));
BANK.logic.push(Q("logicx005","Logika",'choice',"U utrci prestigneš natjecatelja na drugom mjestu. Na kojem si mjestu?","Drugom","Zauzimaš mjesto natjecatelja kojeg si prestigao.",{options:["Prvom","Drugom","Trećem","Četvrtom"],level:2}));
BANK.logic.push(Q("logicx006","Logika",'choice',"Ako 3 radnika završe posao za 12 dana jednakim tempom, koliko bi dana trebalo 6 radnika?","6 dana","Dvostruko više radnika obavlja isti posao za upola manje vremena.",{options:["3 dana","6 dana","9 dana","18 dana"],level:2}));
BANK.logic.push(Q("logicx007","Logika",'choice',"Koji je najmanji pozitivan broj djeljiv s 2, 3 i 5?","30","Najmanji zajednički višekratnik brojeva 2, 3 i 5 jest 30.",{options:["15","20","30","60"],level:2}));
BANK.logic.push(Q("logicx008","Logika",'choice',"Koliko se puta znamenka 1 pojavljuje u zapisu brojeva od 1 do 20?","12","Pojavljuje se u 1, 10–19 (deset puta) i 11 s dodatnom jedinicom; ukupno 12.",{options:["10","11","12","13"],level:3}));
BANK.logic.push(Q("logicx009","Logika",'choice',"Ako je jučer bio ponedjeljak, koji je dan prekosutra?","Četvrtak","Danas je utorak, sutra srijeda, a prekosutra četvrtak.",{options:["Srijeda","Četvrtak","Petak","Subota"],level:1}));
BANK.logic.push(Q("logicx010","Logika",'choice',"Koji broj slijedi: 1, 1, 2, 3, 5, 8, …?","13","Svaki član nakon prva dva zbroj je prethodna dva.",{options:["11","12","13","15"],level:1}));

BANK.know=BANK.know||[];
BANK.know.push(Q("knowx011","Opće znanje",'choice',"Koji je ocean najveći po površini?","Tihi ocean","Tihi ocean najveći je i najdublji ocean na Zemlji.",{options:["Atlantski ocean","Indijski ocean","Tihi ocean","Arktički ocean"],level:1}));
BANK.know.push(Q("knowx012","Opće znanje",'choice',"Koji je jezik službeni u Brazilu?","Portugalski","Brazil je najveća država portugalskog govornog područja.",{options:["Španjolski","Portugalski","Francuski","Engleski"],level:1}));
BANK.know.push(Q("knowx013","Opće znanje",'choice',"Koji je kemijski simbol za srebro?","Ag","Simbol Ag potječe od latinskog naziva argentum.",{options:["Au","Ag","Fe","Si"],level:2}));
BANK.know.push(Q("knowx014","Opće znanje",'choice',"Koji je instrument mjerilo atmosferskog tlaka?","Barometar","Barometar služi za mjerenje atmosferskog tlaka.",{options:["Higrometar","Termometar","Barometar","Anemometar"],level:1}));
BANK.know.push(Q("knowx015","Opće znanje",'choice',"U kojoj se državi nalazi Marrakeš?","Maroko","Marrakeš je jedan od poznatijih gradova Maroka.",{options:["Tunis","Maroko","Egipat","Alžir"],level:1}));
BANK.know.push(Q("knowx016","Opće znanje",'choice',"Koji je najveći planet Sunčeva sustava?","Jupiter","Jupiter ima najveći promjer i masu među planetima Sunčeva sustava.",{options:["Saturn","Neptun","Jupiter","Uran"],level:1}));
BANK.know.push(Q("knowx017","Opće znanje",'choice',"Koja je valuta Japana?","Jen","Službena valuta Japana je jen.",{options:["Won","Juan","Jen","Ringit"],level:1}));
BANK.know.push(Q("knowx018","Opće znanje",'choice',"Kako se zove znanost koja proučava potrese?","Seizmologija","Seizmologija proučava potrese i širenje seizmičkih valova.",{options:["Meteorologija","Seizmologija","Oceanografija","Vulkanologija"],level:2}));
BANK.know.push(Q("knowx019","Opće znanje",'choice',"Koja je država poznata po drevnom gradu Petra?","Jordan","Petra je povijesni arheološki lokalitet u Jordanu.",{options:["Libanon","Jordan","Sirija","Irak"],level:2}));
BANK.know.push(Q("knowx020","Opće znanje",'choice',"Koji je plin potreban za izgaranje u uobičajenim uvjetima?","Kisik","Kisik podržava izgaranje, iako sam nije gorivo.",{options:["Dušik","Helij","Kisik","Neon"],level:1}));

BANK.sport=BANK.sport||[];
BANK.sport.push(Q("sportx021","Sport",'choice',"Koliko je setova potrebno osvojiti za pobjedu u standardnom muškom Grand Slam teniskom pojedinačnom meču?","3 seta","Grand Slam muški pojedinačni mečevi igraju se na tri dobivena seta.",{options:["2 seta","3 seta","4 seta","5 setova"],level:2}));
BANK.sport.push(Q("sportx022","Sport",'choice',"Kolika je visina košarkaškog obruča od poda?","3,05 m","Službena visina obruča iznosi 10 stopa, odnosno 3,05 metara.",{options:["2,75 m","3,00 m","3,05 m","3,15 m"],level:2}));
BANK.sport.push(Q("sportx023","Sport",'choice',"Koliko kilometara iznosi jedna standardna atletska utrka na 5000 metara?","5 km","Pet tisuća metara jednako je pet kilometara.",{options:["2,5 km","4 km","5 km","10 km"],level:1}));
BANK.sport.push(Q("sportx024","Sport",'choice',"U kojem se sportu dodjeljuje Davisov kup?","Tenis","Davisov kup međunarodno je momčadsko natjecanje u muškom tenisu.",{options:["Ragbi","Tenis","Golf","Hokej"],level:2}));
BANK.sport.push(Q("sportx025","Sport",'choice',"Koliko bodova vrijedi pogodak izvan linije za tri poena u košarci?","3","Pogodak izvan linije za tri poena vrijedi tri boda.",{options:["1","2","3","4"],level:1}));
BANK.sport.push(Q("sportx026","Sport",'choice',"Koja je država osvojila prvo Svjetsko nogometno prvenstvo 1930.?","Urugvaj","Urugvaj je bio domaćin i pobjednik prvog prvenstva 1930. godine.",{options:["Brazil","Italija","Urugvaj","Argentina"],level:2}));
BANK.sport.push(Q("sportx027","Sport",'choice',"Koliko disciplina sadrži moderni petoboj?","5","Moderni petoboj obuhvaća pet sportskih disciplina.",{options:["3","4","5","6"],level:1}));
BANK.sport.push(Q("sportx028","Sport",'choice',"U kojem se sportu koristi pojam „birdie”?","Golf","Birdie u golfu znači završiti rupu jednim udarcem ispod para.",{options:["Tenis","Golf","Badminton","Kriket"],level:2}));
BANK.sport.push(Q("sportx029","Sport",'choice',"Koliko igrača jedne momčadi istodobno nastupa u vaterpolu, uključujući vratara?","7","Momčad čine šest igrača u polju i vratar.",{options:["6","7","8","9"],level:2}));
BANK.sport.push(Q("sportx030","Sport",'choice',"Koja se disciplina tradicionalno održava kao završna utrka desetoboja?","Utrka na 1500 m","U muškom desetoboju na otvorenom posljednja je disciplina utrka na 1500 metara.",{options:["Utrka na 400 m","Utrka na 800 m","Utrka na 1500 m","Utrka na 3000 m"],level:3}));

BANK.croatian=BANK.croatian||[];
BANK.croatian.push(Q("croatianx031","Hrvatski jezik",'choice',"Kako se pravilno piše niječni oblik glagola „htjeti” u 1. licu jednine?","neću","U hrvatskom standardnom jeziku niječna čestica i glagol u ovom se slučaju pišu sastavljeno: neću.",{options:["neču","ne ću","neću","neću?"],level:2}));
BANK.croatian.push(Q("croatianx032","Hrvatski jezik",'choice',"Koja je vrsta riječi riječ „jučer” u rečenici „Jučer smo trenirali”?","Prilog","Riječ „jučer” označuje vrijeme radnje i pripada prilozima.",{options:["Pridjev","Prilog","Imenica","Veznik"],level:2}));
BANK.croatian.push(Q("croatianx033","Hrvatski jezik",'choice',"Koja je vrsta riječi riječ „brzo” u rečenici „Trkač brzo trči”?","Prilog","Riječ „brzo” pobliže određuje način vršenja glagolske radnje.",{options:["Pridjev","Prilog","Imenica","Prijedlog"],level:2}));
BANK.croatian.push(Q("croatianx034","Hrvatski jezik",'choice',"Koji je superlativ pridjeva „dobar”?","Najbolji","Nepravilni komparativ i superlativ pridjeva „dobar” glase „bolji” i „najbolji”.",{options:["Dobriji","Najdobar","Najbolji","Viši"],level:2}));
BANK.croatian.push(Q("croatianx035","Hrvatski jezik",'choice',"Koji je oblik pravilno napisan?","podatci i podaci su dopuštene inačice","U standardnom jeziku prihvaćeni su oblici „podatci” i „podaci”.",{options:["podatci i podaci su dopuštene inačice","podatcići","podatcih","podatakači"],level:3}));
BANK.croatian.push(Q("croatianx036","Hrvatski jezik",'choice',"Koja je rečenica upitna?","Kada počinje utakmica?","Upitna rečenica izravno postavlja pitanje i završava upitnikom.",{options:["Utakmica počinje u pet.","Kada počinje utakmica?","Požuri na utakmicu!","Kakva sjajna utakmica."],level:1}));
BANK.croatian.push(Q("croatianx037","Hrvatski jezik",'choice',"Koji je infinitiv glagola „vidio”?","vidjeti","Oblik „vidio” glagolski je pridjev radni glagola „vidjeti”.",{options:["vidjeti","vidjeti se","vidio","vidim"],level:2}));
BANK.croatian.push(Q("croatianx038","Hrvatski jezik",'choice',"Koji je sinonim riječi „oprezan”?","obazriv","„Obazriv” znači pažljiv i oprezan.",{options:["nepažljiv","obazriv","nagao","nemaran"],level:2}));
BANK.croatian.push(Q("croatianx039","Hrvatski jezik",'choice',"Koji se znak stavlja na kraju usklične rečenice?","Uskličnik","Uskličnik označava snažan osjećaj ili zapovijed.",{options:["Točka","Zarez","Dvotočka","Uskličnik"],level:1}));
BANK.croatian.push(Q("croatianx040","Hrvatski jezik",'choice',"Koji je oblik pravilno napisan: „s obzirom na” ili „obzirom na”?","s obzirom na","Standardni prijedložni izraz glasi „s obzirom na”.",{options:["obzirom na","sa obzirom na","s obzirom na","obzirom"],level:2}));

BANK.math=BANK.math||[];
BANK.math.push(Q("mathx041","Matematika",'choice',"Koliko iznosi 5 na treću potenciju?","125","5 × 5 × 5 = 125.",{options:["25","75","100","125"],level:1}));
BANK.math.push(Q("mathx042","Matematika",'choice',"Koliki je opseg kvadrata sa stranicom duljine 7 cm?","28 cm","Opseg kvadrata četiri je puta duljina stranice: 4 × 7 = 28 cm.",{options:["14 cm","21 cm","28 cm","49 cm"],level:1}));
BANK.math.push(Q("mathx043","Matematika",'choice',"Kolika je vjerojatnost da pri bacanju pravilne kocke padne paran broj?","1/2","Tri od šest jednako vjerojatnih ishoda su parna: 2, 4 i 6.",{options:["1/6","1/3","1/2","2/3"],level:1}));
BANK.math.push(Q("mathx044","Matematika",'choice',"Koliko stupnjeva iznosi zbroj unutarnjih kutova trokuta u euklidskoj geometriji?","180°","Zbroj unutarnjih kutova svakog euklidskog trokuta iznosi 180 stupnjeva.",{options:["90°","180°","270°","360°"],level:2}));
BANK.math.push(Q("mathx045","Matematika",'choice',"Koji je razlomak jednak 0,25?","1/4","Jedna četvrtina jednaka je 0,25 odnosno 25 %.",{options:["1/2","1/3","1/4","3/4"],level:1}));
BANK.math.push(Q("mathx046","Matematika",'choice',"Koliko je 2 na petu potenciju?","32","2 × 2 × 2 × 2 × 2 = 32.",{options:["16","24","32","64"],level:1}));
BANK.math.push(Q("mathx047","Matematika",'choice',"Ako je omjer 2 : 3, koliko dijelova ukupno ima cjelina?","5","Omjer se sastoji od dva i tri dijela, ukupno pet.",{options:["2","3","5","6"],level:1}));
BANK.math.push(Q("mathx048","Matematika",'choice',"Koliko iznosi 7 × (8 − 3)?","35","Najprije se računa zagrada: 8 − 3 = 5, a zatim 7 × 5 = 35.",{options:["25","30","35","40"],level:1}));
BANK.math.push(Q("mathx049","Matematika",'choice',"Koji je najmanji zajednički višekratnik brojeva 4 i 6?","12","Najmanji pozitivan broj djeljiv i s 4 i sa 6 jest 12.",{options:["8","10","12","24"],level:2}));
BANK.math.push(Q("mathx050","Matematika",'choice',"Koliko iznosi 3/5 izraženo u postotcima?","60 %","3 podijeljeno s 5 iznosi 0,6 odnosno 60 %.",{options:["30 %","50 %","60 %","75 %"],level:2}));

BANK.priroda=BANK.priroda||[];
BANK.priroda.push(Q("prirodax051","Prirodne znanosti",'choice',"Koji je organel mjesto većine staničnog stvaranja ATP-a u aerobnim uvjetima?","Mitohondrij","Mitohondriji su glavno mjesto oksidativne fosforilacije u eukariotskim stanicama.",{options:["Ribosom","Lizosom","Mitohondrij","Golgijev aparat"],level:3}));
BANK.priroda.push(Q("prirodax052","Prirodne znanosti",'choice',"Koja je SI jedinica za električnu struju?","Amper","Električna struja mjeri se amperima (A).",{options:["Volt","Amper","Ohm","Watt"],level:2}));
BANK.priroda.push(Q("prirodax053","Prirodne znanosti",'choice',"Koji je planet najbliži Suncu?","Merkur","Merkur je prvi planet od Sunca.",{options:["Venera","Merkur","Zemlja","Mars"],level:1}));
BANK.priroda.push(Q("prirodax054","Prirodne znanosti",'choice',"Koja je pH vrijednost neutralne vodene otopine pri 25 °C?","7","Pri 25 °C neutralna vodena otopina ima pH 7.",{options:["0","5","7","14"],level:2}));
BANK.priroda.push(Q("prirodax055","Prirodne znanosti",'choice',"Koja molekula prenosi nasljednu informaciju u većini živih organizama?","DNA","DNA pohranjuje genetičku informaciju većine organizama.",{options:["ATP","DNA","Glukoza","Hemoglobin"],level:2}));
BANK.priroda.push(Q("prirodax056","Prirodne znanosti",'choice',"Koji je proces prijelaz tekućine u plinovito stanje s površine tekućine?","Isparavanje","Isparavanje se odvija na površini tekućine i može se zbivati ispod vrelišta.",{options:["Kondenzacija","Smrzavanje","Isparavanje","Sublimacija"],level:2}));
BANK.priroda.push(Q("prirodax057","Prirodne znanosti",'choice',"Koja je SI jedinica za energiju?","Joule","Energija se u SI sustavu mjeri džulima (J).",{options:["Watt","Joule","Newton","Pascal"],level:2}));
BANK.priroda.push(Q("prirodax058","Prirodne znanosti",'choice',"Koja krvna žila odvodi krv iz srca?","Arterija","Arterije odvode krv od srca, a vene je vraćaju prema srcu.",{options:["Vena","Arterija","Kapilara","Venula"],level:2}));
BANK.priroda.push(Q("prirodax059","Prirodne znanosti",'choice',"Koji je najzastupljeniji element u Sunčevu sastavu?","Vodik","Sunce je najvećim dijelom građeno od vodika, uz helij.",{options:["Kisik","Ugljik","Vodik","Željezo"],level:2}));
BANK.priroda.push(Q("prirodax060","Prirodne znanosti",'choice',"Kako se naziva prijelaz iz krutog izravno u plinovito stanje?","Sublimacija","Sublimacija je izravan prijelaz krutine u plin.",{options:["Kondenzacija","Sublimacija","Taljenje","Isparavanje"],level:3}));

BANK.povijest=BANK.povijest||[];
BANK.povijest.push(Q("povijestx062","Povijest",'choice',"Koja je civilizacija razvila klinasto pismo u Mezopotamiji?","Sumerani","Sumerani su među prvima razvili sustav klinastog pisma.",{options:["Egipćani","Sumerani","Rimljani","Feničani"],level:3}));
BANK.povijest.push(Q("povijestx063","Povijest",'choice',"Koji je grad bio središte Bizantskog Carstva?","Konstantinopol","Konstantinopol, današnji Istanbul, bio je prijestolnica Bizantskog Carstva.",{options:["Atena","Rim","Konstantinopol","Aleksandrija"],level:2}));
BANK.povijest.push(Q("povijestx064","Povijest",'choice',"Koje je godine potpisana Deklaracija neovisnosti SAD-a?","1776.","Deklaracija neovisnosti usvojena je 4. srpnja 1776. godine.",{options:["1492.","1607.","1776.","1789."],level:2}));
BANK.povijest.push(Q("povijestx065","Povijest",'choice',"Koji je pomorac 1492. doplovio do Kariba pod španjolskom zastavom?","Kristofor Kolumbo","Kolumbova ekspedicija stigla je do Kariba 1492. godine.",{options:["Vasco da Gama","Ferdinand Magellan","Kristofor Kolumbo","James Cook"],level:1}));
BANK.povijest.push(Q("povijestx066","Povijest",'choice',"Koje je carstvo izgradilo cestovnu mrežu koja je povezivala velik dio Sredozemlja?","Rimsko Carstvo","Rimljani su izgradili opsežnu mrežu cesta radi uprave, trgovine i vojske.",{options:["Perzijsko Carstvo","Rimsko Carstvo","Mongolsko Carstvo","Bizantsko Carstvo"],level:2}));
BANK.povijest.push(Q("povijestx067","Povijest",'choice',"Koje je godine započela Francuska revolucija?","1789.","Godina 1789. označava početak Francuske revolucije.",{options:["1688.","1776.","1789.","1848."],level:2}));
BANK.povijest.push(Q("povijestx068","Povijest",'choice',"Koji je dokument iz 1215. ograničio vlast engleskog kralja?","Magna Carta","Magna Carta potpisana je 1215. i ograničila je kraljevsku vlast.",{options:["Edikt iz Milana","Magna Carta","Westfalski mir","Bill of Rights"],level:3}));
BANK.povijest.push(Q("povijestx069","Povijest",'choice',"Koji je grad bio podijeljen Berlinskim zidom tijekom Hladnog rata?","Berlin","Zid je razdvajao istočni i zapadni dio Berlina.",{options:["Beč","Berlin","Prag","Budimpešta"],level:1}));
BANK.povijest.push(Q("povijestx070","Povijest",'choice',"Koja je drevna civilizacija izgradila piramide u Gizi?","Stari Egipćani","Piramide u Gizi izgrađene su u staroegipatskom razdoblju.",{options:["Maje","Stari Egipćani","Rimljani","Perzijanci"],level:1}));

BANK.informatika=BANK.informatika||[];
BANK.informatika.push(Q("informatikax071","Informatika",'choice',"Koja kratica označava memoriju s izravnim pristupom koja privremeno pohranjuje podatke tijekom rada računala?","RAM","RAM je radna memorija koja privremeno čuva podatke potrebne aktivnim programima.",{options:["ROM","RAM","CPU","GPU"],level:2}));
BANK.informatika.push(Q("informatikax072","Informatika",'choice',"Što označava kratica URL?","Uniform Resource Locator","URL je adresa resursa na internetu.",{options:["Universal Read Link","Uniform Resource Locator","User Routing List","Unified Resource Login"],level:2}));
BANK.informatika.push(Q("informatikax073","Informatika",'choice',"Koji je jezik prvenstveno namijenjen strukturiranju sadržaja web-stranice?","HTML","HTML opisuje strukturu i semantičke elemente web-dokumenta.",{options:["CSS","HTML","SQL","Python"],level:1}));
BANK.informatika.push(Q("informatikax074","Informatika",'choice',"Koja je uloga DNS-a?","Prevođenje naziva domena u IP adrese","DNS povezuje čitljive nazive domena s IP adresama.",{options:["Šifriranje datoteka","Prevođenje naziva domena u IP adrese","Ubrzavanje procesora","Pohrana lozinki"],level:2}));
BANK.informatika.push(Q("informatikax075","Informatika",'choice',"Koja je brojčana osnova binarnog sustava?","2","Binarni sustav koristi znamenke 0 i 1.",{options:["2","8","10","16"],level:1}));
BANK.informatika.push(Q("informatikax076","Informatika",'choice',"Koja vrsta zlonamjernog softvera može šifrirati datoteke i tražiti otkupninu?","Ransomware","Ransomware blokira pristup podacima, često šifriranjem, i traži otkupninu.",{options:["Adware","Ransomware","Driver","Firewall"],level:3}));
BANK.informatika.push(Q("informatikax077","Informatika",'choice',"Koji protokol služi za slanje elektroničke pošte između poslužitelja?","SMTP","SMTP je standardni protokol za prijenos odlazne elektroničke pošte.",{options:["HTTP","FTP","SMTP","DHCP"],level:2}));
BANK.informatika.push(Q("informatikax078","Informatika",'choice',"Što je otvoreni kod (open source)?","Kod čiji je izvorni tekst dostupan pod odgovarajućom licencijom","Otvoreni kod omogućuje uvid i, ovisno o licenci, izmjenu i distribuciju.",{options:["Program bez ikakve licence","Kod čiji je izvorni tekst dostupan pod odgovarajućom licencijom","Isključivo besplatan program","Datoteka bez ekstenzije"],level:3}));
BANK.informatika.push(Q("informatikax079","Informatika",'choice',"Koja je svrha vatrozida (firewalla)?","Nadziranje i filtriranje mrežnog prometa","Vatrozid primjenjuje pravila na dolazni i odlazni mrežni promet.",{options:["Hlađenje procesora","Nadziranje i filtriranje mrežnog prometa","Povećanje RAM-a","Uređivanje slika"],level:2}));
BANK.informatika.push(Q("informatikax080","Informatika",'choice',"Koja je ekstenzija tipična za dokument u PDF formatu?",".pdf","PDF datoteke uobičajeno koriste ekstenziju .pdf.",{options:[".docx",".jpg",".pdf",".exe"],level:1}));

BANK.kultura=BANK.kultura||[];
BANK.kultura.push(Q("kulturax081","Kultura",'choice',"Tko je autor romana „Proces”?","Franz Kafka","„Proces” je roman Franza Kafke, objavljen posthumno.",{options:["Thomas Mann","Franz Kafka","Hermann Hesse","Albert Camus"],level:2}));
BANK.kultura.push(Q("kulturax082","Kultura",'choice',"Koji je umjetnički pravac povezan s Claudeom Monetom?","Impresionizam","Monet je jedan od najpoznatijih predstavnika impresionizma.",{options:["Kubizam","Impresionizam","Nadrealizam","Barok"],level:2}));
BANK.kultura.push(Q("kulturax083","Kultura",'choice',"U kojem se gradu nalazi opera La Scala?","Milano","Teatro alla Scala nalazi se u Milanu u Italiji.",{options:["Venecija","Rim","Milano","Firenca"],level:1}));
BANK.kultura.push(Q("kulturax084","Kultura",'choice',"Koji je skladatelj napisao operu „Čarobna frula”?","Wolfgang Amadeus Mozart","Mozartova opera „Čarobna frula” praizvedena je 1791. godine.",{options:["Giuseppe Verdi","Richard Wagner","Wolfgang Amadeus Mozart","Gioachino Rossini"],level:2}));
BANK.kultura.push(Q("kulturax085","Kultura",'choice',"Koja je hrvatska književnica napisala roman „U registraturi”?","Ante Kovačić","„U registraturi” napisao je Ante Kovačić; djelo je roman hrvatskog realizma.",{options:["August Šenoa","Ante Kovačić","Ksaver Šandor Gjalski","Vjenceslav Novak"],level:3}));
BANK.kultura.push(Q("kulturax086","Kultura",'choice',"Koja je tehnika slikanja izvedena nanošenjem pigmenta na svježu žbuku?","Freska","Freska se izvodi na svježoj, vlažnoj žbuci.",{options:["Mozaik","Freska","Akvarel","Grafika"],level:2}));
BANK.kultura.push(Q("kulturax087","Kultura",'choice',"Koji je arhitektonski stil obilježio šiljasti luk i vitraji?","Gotika","Gotiku obilježavaju šiljasti lukovi, rebrasti svodovi i veliki vitraji.",{options:["Romanika","Gotika","Renesansa","Klasicizam"],level:2}));
BANK.kultura.push(Q("kulturax088","Kultura",'choice',"Tko je naslikao „Guernicu”?","Pablo Picasso","Picasso je naslikao „Guernicu” 1937. godine kao reakciju na bombardiranje Guernice.",{options:["Salvador Dalí","Pablo Picasso","Joan Miró","Francisco Goya"],level:2}));
BANK.kultura.push(Q("kulturax089","Kultura",'choice',"Koji se filmski festival održava u francuskom gradu Cannesu?","Filmski festival u Cannesu","Cannes je domaćin jednog od najpoznatijih međunarodnih filmskih festivala.",{options:["Berlinale","Venecijanski festival","Filmski festival u Cannesu","Sundance"],level:1}));
BANK.kultura.push(Q("kulturax090","Kultura",'choice',"Koji je instrument najčešće povezan s jazz glazbenikom Charliejem Parkerom?","Alt-saksofon","Charlie Parker bio je poznati jazz saksofonist, osobito na alt-saksofonu.",{options:["Truba","Alt-saksofon","Klavir","Trombon"],level:2}));

BANK.promet=BANK.promet||[];
BANK.promet.push(Q("prometx091","Promet",'choice',"Što označava puna neprekinuta uzdužna crta na kolniku?","Zabranu prelaska preko crte","Neprekinuta crta u pravilu zabranjuje prelazak preko nje i vožnju po njoj.",{options:["Preporučenu brzinu","Zabranu prelaska preko crte","Mjesto za parkiranje","Obvezno zaustavljanje"],level:2}));
BANK.promet.push(Q("prometx092","Promet",'choice',"Koji je oblik znaka koji upozorava na opasnost u Hrvatskoj?","Trokut s crvenim rubom","Znakovi opasnosti u pravilu su trokutasti s crvenim rubom.",{options:["Krug s plavom podlogom","Trokut s crvenim rubom","Kvadrat sa zelenom podlogom","Pravokutnik s plavom podlogom"],level:1}));
BANK.promet.push(Q("prometx093","Promet",'choice',"Što treba učiniti vozač pri nailasku na pješački prijelaz na kojem pješak već prelazi cestu?","Propustiti pješaka","Vozač mora omogućiti siguran prolazak pješaku koji je stupio na prijelaz.",{options:["Ubrzati","Propustiti pješaka","Dati dugi zvučni signal","Zaobići pješaka"],level:1}));
BANK.promet.push(Q("prometx094","Promet",'choice',"Koja je osnovna svrha ABS-a u vozilu?","Sprječavanje blokiranja kotača pri kočenju","ABS pomaže spriječiti blokiranje kotača i zadržati upravljivost pri snažnom kočenju.",{options:["Povećanje snage motora","Sprječavanje blokiranja kotača pri kočenju","Automatsko parkiranje","Smanjenje potrošnje goriva"],level:2}));
BANK.promet.push(Q("prometx095","Promet",'choice',"Što znači žuto trepćuće svjetlo na semaforu?","Povećan oprez i postupanje prema pravilima prednosti","Žuto trepćuće svjetlo upozorava na oprez; vozači postupaju prema prometnim pravilima i znakovima.",{options:["Obvezno ubrzanje","Potpuna zabrana prolaska","Povećan oprez i postupanje prema pravilima prednosti","Prednost bez ograničenja"],level:3}));
BANK.promet.push(Q("prometx096","Promet",'choice',"Koja je svrha sigurnosnog pojasa?","Smanjiti rizik ozljede pri sudaru","Sigurnosni pojas zadržava putnika i smanjuje rizik te težinu ozljeda.",{options:["Povećati udobnost sjedala","Smanjiti rizik ozljede pri sudaru","Smanjiti potrošnju","Poboljšati preglednost"],level:1}));
BANK.promet.push(Q("prometx097","Promet",'choice',"Kako se naziva sustav koji održava vozilo unutar prometne trake upozorenjem ili korekcijom?","Sustav za zadržavanje u prometnoj traci","Lane keeping assist upozorava na napuštanje trake ili pomaže zadržati vozilo.",{options:["Tempomat","Sustav za zadržavanje u prometnoj traci","ABS","Start-stop sustav"],level:3}));
BANK.promet.push(Q("prometx098","Promet",'choice',"Koji dokument u Hrvatskoj potvrđuje registraciju vozila?","Prometna dozvola","Prometna dozvola dokument je kojim se potvrđuju podaci o registriranom vozilu.",{options:["Osobna iskaznica","Prometna dozvola","Putovnica","Vozačka dozvola"],level:2}));
BANK.promet.push(Q("prometx099","Promet",'choice',"Što označava plavi kružni prometni znak s bijelom strelicom?","Obvezan smjer kretanja","Plavi kružni znakovi s bijelom strelicom označavaju obvezan smjer.",{options:["Zabranu skretanja","Obvezan smjer kretanja","Opasnost na cesti","Kraj ograničenja"],level:2}));
BANK.promet.push(Q("prometx100","Promet",'choice',"Koja je preporučena reakcija ako vozilo počne akvaplanirati?","Izbjegavati nagle pokrete i postupno smanjiti gas","Na sloju vode gume gube kontakt s cestom; nagli pokreti mogu pogoršati situaciju.",{options:["Naglo zakočiti","Snažno zakrenuti volan","Izbjegavati nagle pokrete i postupno smanjiti gas","Ubrzati do izlaska iz vode"],level:3}));

BANK.estimate=BANK.estimate||[];
BANK.estimate.push(Q('estx101','Procjena','slider',"Koliko milijuna stanovnika ima Kanada prema približnoj procjeni za 2024.?",41,"Kanada je 2024. imala približno 41 milijun stanovnika.",{data:{min:30,max:50,tol:5,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx102','Procjena','slider',"Koliko milijuna stanovnika ima Argentina prema približnoj procjeni za 2024.?",46,"Argentina ima približno 46 milijuna stanovnika.",{data:{min:35,max:60,tol:6,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx103','Procjena','slider',"Koliko milijuna stanovnika ima Španjolska prema približnoj procjeni za 2024.?",49,"Španjolska ima približno 49 milijuna stanovnika.",{data:{min:40,max:60,tol:5,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx104','Procjena','slider',"Koliko milijuna stanovnika ima Južna Koreja prema približnoj procjeni za 2024.?",52,"Južna Koreja ima približno 52 milijuna stanovnika.",{data:{min:40,max:65,tol:6,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx105','Procjena','slider',"Koliko milijuna stanovnika ima Ukrajina prema procjeni prije pune eskalacije rata 2022.?",44,"Procjene prije 2022. bile su oko 44 milijuna; rat i migracije znatno su promijenili broj.",{data:{min:30,max:55,tol:8,unit:"milijuna"},level:3}));
BANK.estimate.push(Q('estx106','Procjena','slider',"Koliko milijuna stanovnika ima Poljska prema približnoj procjeni za 2024.?",37,"Poljska ima približno 37 milijuna stanovnika.",{data:{min:25,max:48,tol:5,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx107','Procjena','slider',"Koliko milijuna stanovnika ima Irak prema približnoj procjeni za 2024.?",46,"Irak ima približno 46 milijuna stanovnika.",{data:{min:35,max:60,tol:6,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx108','Procjena','slider',"Koliko milijuna stanovnika ima Alžir prema približnoj procjeni za 2024.?",47,"Alžir ima približno 47 milijuna stanovnika.",{data:{min:35,max:60,tol:6,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx109','Procjena','slider',"Koliko milijuna stanovnika ima Peru prema približnoj procjeni za 2024.?",34,"Peru ima približno 34 milijuna stanovnika.",{data:{min:25,max:45,tol:5,unit:"milijuna"},level:2}));
BANK.estimate.push(Q('estx110','Procjena','slider',"Koliko milijuna stanovnika ima Malezija prema približnoj procjeni za 2024.?",35,"Malezija ima približno 35 milijuna stanovnika.",{data:{min:25,max:45,tol:5,unit:"milijuna"},level:2}));

BANK.economy=BANK.economy||[];
BANK.economy.push(Q("economyx111","Ekonomija i financijska pismenost",'choice',"Što označava inflacija?","Opći rast razine cijena","Inflacija je rast opće razine cijena zbog kojeg novac s vremenom gubi kupovnu moć.",{options:["Pad opće razine cijena","Opći rast razine cijena","Rast proizvodnje","Pad kamatnih stopa"],level:2}));
BANK.economy.push(Q("economyx112","Ekonomija i financijska pismenost",'choice',"Što je bruto domaći proizvod (BDP)?","Vrijednost finalnih dobara i usluga proizvedenih u zemlji u razdoblju","BDP mjeri vrijednost finalne proizvodnje unutar granica gospodarstva.",{options:["Ukupna imovina države","Vrijednost finalnih dobara i usluga proizvedenih u zemlji u razdoblju","Samo izvoz","Ukupni porezni dug"],level:3}));
BANK.economy.push(Q("economyx113","Ekonomija i financijska pismenost",'choice',"Što znači diverzifikacija ulaganja?","Raspodjela ulaganja među različite imovine","Diverzifikacija smanjuje ovisnost portfelja o jednom ulaganju ili sektoru.",{options:["Ulaganje svega u jednu dionicu","Raspodjela ulaganja među različite imovine","Prodaja svih ulaganja","Posuđivanje novca banci"],level:2}));
BANK.economy.push(Q("economyx114","Ekonomija i financijska pismenost",'choice',"Što je kamata?","Cijena korištenja posuđenog novca ili prinos na štednju","Kamata je naknada za korištenje novca ili prihod od oročene štednje.",{options:["Porez na kupnju","Cijena korištenja posuđenog novca ili prinos na štednju","Naknada za podizanje gotovine","Vrijednost valute"],level:2}));
BANK.economy.push(Q("economyx115","Ekonomija i financijska pismenost",'choice',"Što označava likvidnost osobnih financija?","Mogućnost podmirenja obveza na vrijeme","Likvidnost opisuje raspoloživost novca za podmirenje dospjelih obveza.",{options:["Visinu godišnje plaće","Mogućnost podmirenja obveza na vrijeme","Ukupnu vrijednost nekretnina","Broj bankovnih računa"],level:2}));
BANK.economy.push(Q("economyx116","Ekonomija i financijska pismenost",'choice',"Koja je glavna funkcija središnje banke u monetarnoj politici?","Upravljanje monetarnim uvjetima i stabilnošću cijena","Središnje banke vode monetarnu politiku i pridonose stabilnosti cijena.",{options:["Određivanje cijena svih proizvoda","Upravljanje monetarnim uvjetima i stabilnošću cijena","Isplata svih plaća","Upravljanje privatnim poduzećima"],level:3}));
BANK.economy.push(Q("economyx117","Ekonomija i financijska pismenost",'choice',"Što je fiksni trošak kućanstva?","Trošak koji se kratkoročno ne mijenja s potrošnjom","Primjeri su najamnina ili fiksni dio mjesečne pretplate.",{options:["Trošak koji nastaje samo pri kupnji hrane","Trošak koji se kratkoročno ne mijenja s potrošnjom","Neočekivani trošak","Trošak koji uvijek iznosi nula"],level:2}));
BANK.economy.push(Q("economyx118","Ekonomija i financijska pismenost",'choice',"Što je efekt složenog ukamaćivanja?","Kamata se obračunava i na ranije pripisanu kamatu","Kod složenog ukamaćivanja prinos se s vremenom obračunava i na prethodno ostvarenu kamatu.",{options:["Kamata se obračunava samo jednom","Kamata se obračunava i na ranije pripisanu kamatu","Glavnica se svake godine prepolovi","Dug se automatski briše"],level:3}));
BANK.economy.push(Q("economyx119","Ekonomija i financijska pismenost",'choice',"Što označava franšiza kod police osiguranja?","Ugovoreni dio štete koji snosi osiguranik","Franšiza je dio štete ili iznos koji prema polici ostaje na teret osiguranika.",{options:["Ukupnu premiju","Ugovoreni dio štete koji snosi osiguranik","Trajanje police","Porez na osiguranje"],level:3}));
BANK.economy.push(Q("economyx120","Ekonomija i financijska pismenost",'choice',"Što je proračunski deficit?","Kada su rashodi veći od prihoda","Deficit nastaje kada javni rashodi u određenom razdoblju premašuju prihode.",{options:["Kada su prihodi veći od rashoda","Kada su rashodi veći od prihoda","Kada nema javnog duga","Kada su porezi jednaki nuli"],level:2}));

BANK.practical=BANK.practical||[];
BANK.practical.push(Q("practicalx121","Svakodnevno praktično znanje",'choice',"Koji je prvi korak kod manje toplinske opekline?","Hladiti opečeno mjesto tekućom hladnom ili mlakom vodom","Opeklinu treba hladiti vodom oko 20 minuta; led se ne stavlja izravno na kožu.",{options:["Namazati maslacem","Probušiti mjehuriće","Hladiti opečeno mjesto tekućom hladnom ili mlakom vodom","Staviti led izravno na kožu"],level:2}));
BANK.practical.push(Q("practicalx122","Svakodnevno praktično znanje",'choice',"Koji je broj jedinstvenog europskog broja za hitne službe?","112","Broj 112 dostupan je u državama Europske unije za hitne slučajeve.",{options:["911","999","112","192"],level:1}));
BANK.practical.push(Q("practicalx123","Svakodnevno praktično znanje",'choice',"Što znači oznaka „rok uporabe” na lako pokvarljivoj hrani?","Nakon tog datuma hrana se ne smatra sigurnom za konzumaciju","„Upotrijebiti do” odnosi se na sigurnost hrane, za razliku od oznake minimalne trajnosti.",{options:["Hrana je tada najukusnija","Nakon tog datuma hrana se ne smatra sigurnom za konzumaciju","Hrana se može čuvati neograničeno","Datum označava dan proizvodnje"],level:3}));
BANK.practical.push(Q("practicalx124","Svakodnevno praktično znanje",'choice',"Koji je najsigurniji način provjere je li električni uređaj isključen prije čišćenja?","Isključiti ga iz napajanja","Odspajanje iz električne mreže smanjuje rizik slučajnog uključivanja i strujnog udara.",{options:["Samo smanjiti snagu","Isključiti ga iz napajanja","Politi ga vodom","Dodirnuti metalni dio"],level:1}));
BANK.practical.push(Q("practicalx125","Svakodnevno praktično znanje",'choice',"Koja je osnovna svrha ventilacije prostorije?","Izmjena unutarnjeg i vanjskog zraka","Ventilacija uklanja dio onečišćivala i dovodi svježi zrak.",{options:["Povećanje vlage","Izmjena unutarnjeg i vanjskog zraka","Smanjenje osvjetljenja","Zagrijavanje vode"],level:1}));
BANK.practical.push(Q("practicalx126","Svakodnevno praktično znanje",'choice',"Koja se namirnica u hladnjaku u pravilu čuva na najnižoj polici kako bi se smanjilo kapanje na drugu hranu?","Sirovo meso","Sirovo meso čuva se zatvoreno na donjoj polici kako sokovi ne bi kapali na drugu hranu.",{options:["Oprano voće","Kruh","Sirovo meso","Gotovi desert"],level:2}));
BANK.practical.push(Q("practicalx127","Svakodnevno praktično znanje",'choice',"Što je preporučljivo učiniti prije podizanja teškog predmeta?","Saviti koljena i držati teret blizu tijela","Takav položaj smanjuje polugu opterećenja na leđa.",{options:["Saviti leđa i držati teret daleko","Saviti koljena i držati teret blizu tijela","Zakrenuti trup pod opterećenjem","Podizati samo jednom rukom"],level:2}));
BANK.practical.push(Q("practicalx128","Svakodnevno praktično znanje",'choice',"Koji je najpouzdaniji način gašenja masnoće koja se zapalila u tavi?","Poklopiti posudu i isključiti izvor topline ako je sigurno","Poklopac guši plamen; voda može izazvati opasno širenje zapaljene masnoće.",{options:["Uliti vodu","Puhati u plamen","Poklopiti posudu i isključiti izvor topline ako je sigurno","Premjestiti tavu u sudoper"],level:3}));
BANK.practical.push(Q("practicalx129","Svakodnevno praktično znanje",'choice',"Što označava simbol recikliranja s tri strelice u obliku trokuta?","Označava povezanost s recikliranjem, ali sam po sebi ne jamči lokalnu mogućnost recikliranja","Simbol je povezan s recikliranjem; mogućnost obrade ovisi o materijalu i lokalnom sustavu.",{options:["Da je proizvod uvijek biorazgradiv","Da se proizvod može jesti","Označava povezanost s recikliranjem, ali sam po sebi ne jamči lokalnu mogućnost recikliranja","Da je ambalaža sterilna"],level:3}));
BANK.practical.push(Q("practicalx130","Svakodnevno praktično znanje",'choice',"Što treba učiniti ako osjetiš miris plina u zatvorenom prostoru?","Ne uključivati prekidače, provjetriti ako je sigurno i napustiti prostor","Električni prekidači mogu izazvati iskru; treba izbjegavati paljenje plamena i pozvati nadležnu službu izvana.",{options:["Upaliti svjetlo i provjeriti plamen","Uključiti ventilator","Ne uključivati prekidače, provjetriti ako je sigurno i napustiti prostor","Ostati unutra i čekati"],level:3}));

BANK.world=BANK.world||[];
BANK.world.push(Q("worldx131","Zanimljivosti iz svijeta",'choice',"Koji je kontinent u cijelosti smješten na južnoj hemisferi i okružen Južnim oceanom?","Antarktika","Antarktika se nalazi oko Južnog pola i okružena je Južnim oceanom.",{options:["Europa","Azija","Antarktika","Sjeverna Amerika"],level:1}));
BANK.world.push(Q("worldx132","Zanimljivosti iz svijeta",'choice',"Koja je država po površini najmanja na svijetu?","Vatikan","Država Vatikanskoga Grada najmanja je suverena država po površini.",{options:["Monako","Nauru","Vatikan","San Marino"],level:2}));
BANK.world.push(Q("worldx133","Zanimljivosti iz svijeta",'choice',"Koja je životinja poznata po tome da ima tri srca?","Hobotnica","Hobotnica ima dva srca koja pumpaju krv prema škrgama i jedno koje je šalje u tijelo.",{options:["Dupin","Hobotnica","Morski pas","Morska kornjača"],level:2}));
BANK.world.push(Q("worldx134","Zanimljivosti iz svijeta",'choice',"Koji je grad poznat po kanalima i gondolama u sjeveroistočnoj Italiji?","Venecija","Venecija je izgrađena na skupini otoka povezanih mostovima i kanalima.",{options:["Genova","Venecija","Napulj","Torino"],level:1}));
BANK.world.push(Q("worldx135","Zanimljivosti iz svijeta",'choice',"Koja je pustinja najveća na svijetu ako se računaju i polarne pustinje?","Antarktička pustinja","Antarktika je najveća pustinja prema vrlo maloj količini oborina.",{options:["Sahara","Gobi","Antarktička pustinja","Arapska pustinja"],level:3}));
BANK.world.push(Q("worldx136","Zanimljivosti iz svijeta",'choice',"Koji je morski prolaz povezao Sredozemno i Crveno more nakon otvaranja 1869.?","Sueski kanal","Sueski kanal omogućuje plovidbu između Sredozemnog i Crvenog mora.",{options:["Panamski kanal","Sueski kanal","Korintski kanal","Kielski kanal"],level:2}));
BANK.world.push(Q("worldx137","Zanimljivosti iz svijeta",'choice',"Koja je država poznata po gejziru Strokkur?","Island","Strokkur je aktivni gejzir na Islandu koji redovito izbacuje vodu.",{options:["Norveška","Island","Kanada","Novi Zeland"],level:2}));
BANK.world.push(Q("worldx138","Zanimljivosti iz svijeta",'choice',"Koji je najveći koraljni greben na svijetu?","Veliki koraljni greben","Veliki koraljni greben nalazi se uz obalu australskog Queenslanda.",{options:["Belizejski greben","Veliki koraljni greben","Crveno more","Novi Kaledonijski greben"],level:2}));
BANK.world.push(Q("worldx139","Zanimljivosti iz svijeta",'choice',"Koja država ima gradove Istanbul i Ankara?","Turska","Istanbul je najveći grad Turske, a Ankara njezin glavni grad.",{options:["Grčka","Turska","Bugarska","Gruzija"],level:1}));
BANK.world.push(Q("worldx140","Zanimljivosti iz svijeta",'choice',"Koja je planina najviša u Africi?","Kilimandžaro","Kilimandžaro u Tanzaniji najviši je vrh Afrike.",{options:["Mount Kenya","Atlas","Kilimandžaro","Ruwenzori"],level:2}));

// P5 je izraženo u milijunima, kako bi broj stanovnika imao dosljednu jedinicu.
const croatiaPop=BANK.estimate.find(q=>q.id==='p5'); if(croatiaPop){croatiaPop.answer=3.872;croatiaPop.data={min:2.5,max:6,tol:0.7,unit:'milijuna'};croatiaPop.text='Koliko je milijuna stanovnika imala Hrvatska prema popisu iz 2021. godine?';croatiaPop.explain='Prema popisu iz 2021. Hrvatska je imala 3,87 milijuna stanovnika.';}


// Raspodjela težine po kategorijama: približno 20 % laganih, 50 % srednjih i 30 % teških.
(function balanceDifficulty(){
  const all=Object.values(BANK).flat();
  const complexity=q=>{
    const typeWeight={choice:0,text:1,flags:1,map:2,shape:2,slider:2,clues:2,reveal:2,multi:3,order:3,match:3,sort:3};
    const answerLength=Array.isArray(q.answer)?q.answer.join(' ').length:typeof q.answer==='object'?JSON.stringify(q.answer).length:String(q.answer).length;
    const optionWeight=Array.isArray(q.options)?Math.min(4,q.options.length)*2:0;
    return (typeWeight[q.type]||0)*20+Math.min(80,q.text.length)*0.25+Math.min(100,(q.explain||'').length)*0.12+Math.min(60,answerLength)*0.2+optionWeight;
  };
  const categories=[...new Set(all.map(q=>q.cat))];
  for(const category of categories){
    const group=all.filter(q=>q.cat===category).sort((a,b)=>complexity(a)-complexity(b)||a.id.localeCompare(b.id));
    const easy=Math.round(group.length*0.2),hard=Math.round(group.length*0.3);
    group.forEach((q,i)=>{q.level=i<easy?1:i>=group.length-hard?3:2});
  }
})();
