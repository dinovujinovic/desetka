import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const categories = ['Sport','Geografija','Povijest','Opće znanje','Hrvatski jezik','Matematika','Prirodne znanosti','Informatika i tehnologija','Kultura i umjetnost','Ekonomija i financijska pismenost','Promet','Logika','Svakodnevno praktično znanje','Zanimljivosti iz svijeta'];
const types = ['choice','text','clues','reveal','slider','order','match','sort','multi','map','flags','shape'];
const countries = [{num:'040',a2:'at',name:'Austrija'},{num:'056',a2:'be',name:'Belgija'},{num:'100',a2:'bg',name:'Bugarska'},{num:'203',a2:'cz',name:'Češka'},{num:'208',a2:'dk',name:'Danska'},{num:'246',a2:'fi',name:'Finska'},{num:'250',a2:'fr',name:'Francuska'},{num:'276',a2:'de',name:'Njemačka'},{num:'300',a2:'gr',name:'Grčka'},{num:'348',a2:'hu',name:'Mađarska'},{num:'352',a2:'is',name:'Island'},{num:'372',a2:'ie',name:'Irska'},{num:'380',a2:'it',name:'Italija'},{num:'578',a2:'no',name:'Norveška'},{num:'616',a2:'pl',name:'Poljska'},{num:'620',a2:'pt',name:'Portugal'},{num:'642',a2:'ro',name:'Rumunjska'},{num:'703',a2:'sk',name:'Slovačka'},{num:'705',a2:'si',name:'Slovenija'},{num:'724',a2:'es',name:'Španjolska'},{num:'752',a2:'se',name:'Švedska'},{num:'792',a2:'tr',name:'Turska'},{num:'156',a2:'cn',name:'Kina'},{num:'356',a2:'in',name:'Indija'},{num:'392',a2:'jp',name:'Japan'},{num:'496',a2:'mn',name:'Mongolija'},{num:'704',a2:'vn',name:'Vijetnam'},{num:'764',a2:'th',name:'Tajland'},{num:'818',a2:'eg',name:'Egipat'},{num:'404',a2:'ke',name:'Kenija'},{num:'504',a2:'ma',name:'Maroko'},{num:'124',a2:'ca',name:'Kanada'},{num:'192',a2:'cu',name:'Kuba'},{num:'484',a2:'mx',name:'Meksiko'},{num:'032',a2:'ar',name:'Argentina'},{num:'076',a2:'br',name:'Brazil'},{num:'152',a2:'cl',name:'Čile'},{num:'170',a2:'co',name:'Kolumbija'},{num:'604',a2:'pe',name:'Peru'},{num:'036',a2:'au',name:'Australija'},{num:'554',a2:'nz',name:'Novi Zeland'}];
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type':'application/json' } });
const normalize = (s: string) => s.toLocaleLowerCase('hr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const isStringArray = (v:any,min=1) => Array.isArray(v) && v.length>=min && v.every(x=>typeof x==='string' && x.trim().length>0);
function valid(q:any):boolean {
  if(!q || !categories.includes(q.cat) || typeof q.text!=='string' || q.text.trim().length<12 || typeof q.explain!=='string' || !q.explain.trim() || ![1,2,3].includes(q.level) || !types.includes(q.type) || q.answer===undefined) return false;
  switch(q.type){
    case 'choice': return Array.isArray(q.options)&&q.options.length===4&&new Set(q.options).size===4&&q.options.every((x:any)=>typeof x==='string')&&q.options.includes(q.answer)&&typeof q.answer==='string';
    case 'multi': return Array.isArray(q.options)&&q.options.length>=4&&q.options.length<=7&&new Set(q.options).size===q.options.length&&isStringArray(q.answer,2)&&q.answer.every((x:string)=>q.options.includes(x))&&q.answer.length<q.options.length;
    case 'text': return (typeof q.answer==='string'&&q.answer.trim().length>0)||(isStringArray(q.answer));
    case 'clues': return (typeof q.answer==='string'||isStringArray(q.answer))&&isStringArray(q.data,3)&&q.data.length<=5;
    case 'reveal': return typeof q.answer==='string'&&q.data&&typeof q.data.emoji==='string'&&q.data.emoji.length>0;
    case 'slider': return typeof q.answer==='number'&&q.data&&Number.isFinite(q.data.min)&&Number.isFinite(q.data.max)&&q.data.max>q.data.min&&q.answer>=q.data.min&&q.answer<=q.data.max&&Number.isFinite(q.data.tol)&&q.data.tol>0&&typeof q.data.unit==='string';
    case 'order': return isStringArray(q.answer,3)&&q.answer.length<=7&&new Set(q.answer).size===q.answer.length;
    case 'match': return Array.isArray(q.answer)&&q.answer.length>=3&&q.answer.length<=6&&q.answer.every((p:any)=>Array.isArray(p)&&p.length===2&&p.every((x:any)=>typeof x==='string'&&x.trim()))&&new Set(q.answer.map((p:any)=>p[0])).size===q.answer.length&&new Set(q.answer.map((p:any)=>p[1])).size===q.answer.length;
    case 'sort': return q.answer&&typeof q.answer==='object'&&!Array.isArray(q.answer)&&Object.keys(q.answer).length>=2&&Object.keys(q.answer).length<=4&&Object.values(q.answer).every((v:any)=>isStringArray(v,2))&&new Set(Object.values(q.answer).flat()).size===Object.values(q.answer).flat().length;
    case 'map': return countries.some(c=>c.num===String(q.answer).padStart(3,'0'));
    case 'flags': return countries.some(c=>c.a2===String(q.answer));
    case 'shape': return q.data&&countries.some(c=>c.num===String(q.data.num).padStart(3,'0')&&c.name===q.answer);
    default: return false;
  }
}
// Sličnost teksta od 0 do 1: udio zajedničkih početaka riječi, pri čemu rijetke riječi (kazaljke) vrijede više od čestih (koliko).
function similarity(rows:any[]){
  const cache=new Map<string,Set<string>>();
  const words=(q:any)=>{let set=cache.get(q.text);if(!set)cache.set(q.text,set=new Set<string>(normalize(q.text||'').split(' ').filter(w=>w.length>2||/\d/.test(w)).map(w=>w.slice(0,5))));return set};
  const count=new Map<string,number>();for(const q of rows)for(const w of words(q))count.set(w,(count.get(w)||0)+1);
  const weight=(list:Iterable<string>)=>{let sum=0;for(const w of list)sum+=Math.log((rows.length+1)/(count.get(w)||1));return sum};
  return (a:any,b:any)=>{const x=words(a),y=words(b),shared=[...x].filter(w=>y.has(w));return shared.length<2?0:weight(shared)/Math.min(weight(x),weight(y))};
}
const SIMILAR=.4,SIMILAR_DAYS=30;
// Prvo dolaze pitanja koja još nisu bila u dnevnom kvizu, zatim ona koja se najdulje nisu pojavila.
// Među njima na red posljednja dolaze pitanja slična onima iz zadnjih 30 dana ili iz istog kviza.
function pickDaily(rows:any[], date:string, past:any[]){
  const last=new Map<string,number>();for(const d of past)for(const q of d.questions||[])last.set(q.id,Math.max(last.get(q.id)||0,Date.parse(d.challenge_date)));
  const lastUsed=(q:any)=>last.get(q.id)||0;
  const recent=past.filter(d=>Math.abs(Date.parse(date)-Date.parse(d.challenge_date))<=SIMILAR_DAYS*864e5).flatMap(d=>d.questions||[]);
  const seed=Date.parse(date+'T00:00:00Z')||0;
  const score=(q:any)=>{let h=2166136261;for(const c of `${seed}:${q.id}`){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  // Vrste koje ocjenjuje funkcija quiz().
  const validRows=rows.map(r=>r.question).filter((q:any)=>valid(q)&&q.id&&['choice','text','clues','reveal'].includes(q.type));
  const alike=similarity(validRows);const echo=new Map<string,number>();
  const levels=[1,2,2,2,2,3,3,1,2,3];
  const selected:any[]=[];const usedCats=new Set<string>();
  for(const q of validRows)echo.set(q.id,+recent.some(r=>alike(q,r)>=SIMILAR));
  for(const level of levels){
    const candidates=validRows.filter(q=>q.level===level&&!usedCats.has(q.cat)&&!selected.some(s=>s.id===q.id)).sort((a,b)=>lastUsed(a)-lastUsed(b)||echo.get(a.id)!-echo.get(b.id)!||score(a)-score(b));
    const chosen=candidates[0];if(!chosen)return null;selected.push(chosen);usedCats.add(chosen.cat);
    for(const q of validRows)if(alike(q,chosen)>=SIMILAR)echo.set(q.id,1);
  }
  return selected;
}
async function openAI(prompt:string, temperature=0.5){
  const key=Deno.env.get('OPENAI_API_KEY'); if(!key) throw new Error('Nedostaje OPENAI_API_KEY secret.');
  const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Authorization':`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model:Deno.env.get('OPENAI_MODEL')||'gpt-4.1-mini',temperature,response_format:{type:'json_object'},messages:[{role:'system',content:'Ti si stručni urednik hrvatskog obrazovnog kviza. Ne izmišljaj činjenice. Ako nisi siguran, izostavi pitanje. Odgovori isključivo traženim JSON-om.'},{role:'user',content:prompt}]})});
  if(!response.ok) throw new Error(`OpenAI API ${response.status}: ${await response.text()}`);
  const payload=await response.json(); return JSON.parse(payload.choices?.[0]?.message?.content||'{}');
}
async function auditQuestions(questions:any[]){
  const audit=await openAI(`Neovisno provjeri svako pitanje. Provjeri činjeničnu točnost, jedinstvenost odgovora, jezičnu jasnoću, prikladnost ponuđene vrste i objašnjenje. Odbaci tvrdnje koje ovise o aktualnom stanju ili nisu dovoljno sigurne. Za svaki ID vrati true/false za correct, unambiguous, explanation_valid i type_valid. Vrati JSON: {"approved":true|false,"checks":[{"id":"...","correct":true,"unambiguous":true,"explanation_valid":true,"type_valid":true}],"issues":[]}. approved smije biti true samo ako su sva četiri svojstva true za svako pitanje.\nPITANJA:\n${JSON.stringify(questions)}`,0);
  const checks=audit.checks;
  return audit.approved===true&&Array.isArray(checks)&&checks.length===questions.length&&checks.every((x:any)=>x.correct===true&&x.unambiguous===true&&x.explanation_valid===true&&x.type_valid===true);
}

Deno.serve(async (req) => {
  if(req.method==='OPTIONS') return new Response('ok',{headers:cors});
  const supabase=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try{
    if(req.method==='GET'){
      const date=new URL(req.url).searchParams.get('date')||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zagreb'}).format(new Date());
      const {data,error}=await supabase.from('daily_challenges').select('challenge_date').eq('challenge_date',date).maybeSingle();
      // Pitanja izdaje isključivo baza (funkcija quiz), bez odgovora.
      if(error)throw error;return json({ready:!!data,date});
    }
    if(req.method!=='POST')return json({error:'Method not allowed'},405);
    const secret=Deno.env.get('DESETKA_CRON_SECRET');
    if(!secret||req.headers.get('x-cron-secret')!==secret)return json({error:'Unauthorized'},401);
    const body=await req.json().catch(()=>({}));

    // Ručno pokretanje serije od 50–100 pitanja. Ne prihvaća se serija bez pune AI recenzije.
    if(body.action==='generate_batch'){
      const count=Math.max(50,Math.min(100,Number(body.count)||50));
      const {data:batch,error:batchError}=await supabase.from('question_batches').insert({requested_count:count,model:Deno.env.get('OPENAI_MODEL')||'gpt-4.1-mini'}).select('id').single();
      if(batchError)throw batchError;
      try{
        let history:any[]=[];
        for(let offset=0;offset<10000;offset+=1000){const {data,error}=await supabase.from('generated_questions').select('question_text,normalized_text').order('created_at',{ascending:false}).range(offset,offset+999);if(error)throw error;history=history.concat(data||[]);if(!data||data.length<1000)break;}
        const prior=history.map(x=>x.question_text);
        const prompt=`Izradi TOČNO ${count} novih pitanja za hrvatski kviz DESETKA. Rasporedi ih što ravnomjernije kroz kategorije: ${categories.join(', ')}. Koristi sve vrste zadataka koje aplikacija podržava: ${types.join(', ')}. Raspodjela težine: 20% level 1, 50% level 2, 30% level 3. Hrvatski standardni jezik, jasna i nedvosmislena pitanja, trajne činjenice, bez aktualnih rezultata ili podataka koji se brzo mijenjaju. Ne ponavljaj činjenice ni formulacije iz arhive. Za svako pitanje obavezno koristi točno ovu strukturu: {"id":"temp-001","cat":"jedna od kategorija","type":"choice|text|clues|reveal|slider|order|match|sort|multi|map|flags|shape","text":"...","answer":"...","explain":"kratko obrazloženje","level":1}. Dodatna polja po vrsti: choice: options je niz od točno 4 stringa; multi: options 4-7 stringova i answer niz od 2+ točnih stavki; text: answer string ili niz prihvatljivih stringova; clues: data niz 3-5 tragova, answer string ili niz prihvatljivih odgovora; reveal: data {"emoji":"jedan prikladan emoji"}; slider: answer broj, data {"min":broj,"max":broj,"tol":broj,"unit":"jedinica"}; order: answer niz od 3-7 elemenata pravilnim redoslijedom; match: answer niz od 3-6 parova ["pojam","par"]; sort: answer objekt skupina:niz stavki, 2-4 skupine i najmanje 2 stavke po skupini; map: answer troznamenkasti ISO numerički kod države; flags: answer dvoslovni ISO alpha-2 kod države malim slovima; shape: answer naziv države, data {"num":"troznamenkasti ISO numerički kod"}. Za map/flags/shape koristi ISKLJUČIVO ove države i kodove: ${countries.map(c=>`${c.name}=${c.num}/${c.a2}`).join("; ")}. Svako pitanje mora imati id, cat, type, text, answer, explain, level. Vrati isključivo JSON {"questions":[...]}.\nARHIVA - izbjegni iste činjenice i slična pitanja:\n${prior.slice(0,7000).map((x,i)=>`${i+1}. ${x}`).join('\n')}`;
        const parsed=await openAI(prompt,0.65);const questions=parsed.questions;
        if(!Array.isArray(questions)||questions.length!==count||!questions.every(valid))throw new Error('Serija nije prošla strukturnu provjeru; ništa nije dodano u bazu.');
        const historySet=new Set((history||[]).map(x=>x.normalized_text));
        const batchSeen=new Set<string>();
        for(const q of questions){const n=normalize(q.text);if(historySet.has(n)||batchSeen.has(n))throw new Error('Otkriven je identičan duplikat; serija je odbijena.');batchSeen.add(n);}
        const audited=await auditQuestions(questions);if(!audited)throw new Error('Neovisna AI kontrola nije odobrila sva pitanja; serija je odbijena.');
        const rows=questions.map((q:any,i:number)=>{q.id=`bank-${crypto.randomUUID()}`;return{id:q.id,category:q.cat,question_text:q.text,normalized_text:normalize(q.text),question:q,challenge_date:new Date().toISOString().slice(0,10),batch_id:batch.id,source:'ai_batch',quality_checked:true};});
        const {error:insertError}=await supabase.from('generated_questions').insert(rows);if(insertError)throw insertError;
        await supabase.from('question_batches').update({generated_count:count,accepted_count:count,status:'completed',completed_at:new Date().toISOString(),notes:{types:[...new Set(questions.map((q:any)=>q.type))],categories:[...new Set(questions.map((q:any)=>q.cat))]}}).eq('id',batch.id);
        const {count:total}=await supabase.from('generated_questions').select('*',{count:'exact',head:true});
        return json({success:true,batch_id:batch.id,generated:count,accepted:count,total_questions:total,target:2000,remaining:Math.max(0,2000-(total||0)),types:[...new Set(questions.map((q:any)=>q.type))]});
      }catch(error){await supabase.from('question_batches').update({status:'rejected',notes:{error:String((error as Error)?.message||error)},completed_at:new Date().toISOString()}).eq('id',batch.id);throw error;}
    }

    // Dnevni kviz: prvo koristi odobrena pitanja iz banke različitih kategorija i svih podržanih tipova.
    const date=typeof body.date==='string'?body.date:new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Zagreb'}).format(new Date(Date.now()+86400000));
    const {data:existing}=await supabase.from('daily_challenges').select('questions').eq('challenge_date',date).maybeSingle();
    if(existing)return json({ready:true,date,alreadyExists:true});
    const {data:bank,error:bankError}=await supabase.from('generated_questions').select('question').eq('quality_checked',true).order('created_at',{ascending:false}).limit(10000);
    if(bankError)throw bankError;
    const {data:past,error:pastError}=await supabase.from('daily_challenges').select('challenge_date,questions').order('challenge_date',{ascending:false}).limit(1000);
    if(pastError)throw pastError;
    const bankSet=pickDaily(bank||[],date,past||[]);
    if(bankSet){
      const {error}=await supabase.from('daily_challenges').insert({challenge_date:date,questions:bankSet,source:'approved-question-bank'});
      if(error)throw error;return json({ready:true,date,count:bankSet.length,source:'approved-question-bank'});
    }
    return json({ready:false,date,reason:'Potrebno je prvo odobriti najmanje 10 pitanja iz 10 kategorija.'},409);
  }catch(e){console.error(e);return json({error:String((e as Error)?.message||e)},500);}
});
