-- DESETKA: poslužitelj vodi dnevni kviz (pitanje, vrijeme, točnost, bodovi) i prepoznaje različite zapise istog odgovora.
-- Pokreni PRIJE objave nove stranice. Stara stranica nastavlja raditi dok se ne primijeni 20261228240000.
begin;
create extension if not exists fuzzystrmatch with schema extensions;

-- 1. Prihvatljivi odgovori. Red vrijedi za jedno pitanje (question_id) ili za svako pitanje s tim službenim odgovorom (answer).
-- Smjer je uvijek službeni odgovor -> varijanta, pa kratica sama po sebi ne vrijedi ni u jednom drugom pitanju.
create table public.answer_variants (
 id bigint generated always as identity primary key,
 question_id text references public.generated_questions(id) on delete cascade,
 answer text,
 variant text not null check (btrim(variant)<>''),
 kind text not null default 'odgovor' check (kind in ('odgovor','kratica','naziv','prijevod','odbij')),
 check (num_nonnulls(question_id,answer)=1)
);
comment on column public.answer_variants.kind is 'odbij = nikad ne priznaj (jače od svih ostalih pravila)';
alter table public.answer_variants enable row level security;
revoke all on public.answer_variants from public, anon, authenticated;
alter table public.generated_questions add column strict boolean not null default false;
comment on column public.generated_questions.strict is 'true = bez tolerancije pravopisnih pogrešaka';

insert into public.answer_variants(answer,variant,kind)
select split_part(l,'|',1),v,k from (values
 ('kratica','Sjedinjene Američke Države|SAD|USA|US'),('prijevod','Sjedinjene Američke Države|United States|United States of America'),
 ('kratica','Ujedinjeno Kraljevstvo|UK'),('prijevod','Ujedinjeno Kraljevstvo|United Kingdom'),
 ('naziv','Ujedinjeno Kraljevstvo|Ujedinjena Kraljevina|Ujedinjeno Kraljevstvo Velike Britanije i Sjeverne Irske'),
 ('kratica','Europska unija|EU'),('prijevod','Europska unija|European Union'),
 ('kratica','Ujedinjeni narodi|UN|OUN'),('prijevod','Ujedinjeni narodi|United Nations'),('naziv','Ujedinjeni narodi|Organizacija ujedinjenih naroda'),
 ('naziv','Njemačka|Savezna Republika Njemačka'),('naziv','Hrvatska|Republika Hrvatska'),('naziv','Češka|Češka Republika'),
 ('prijevod','Hrvatska|Croatia'),('prijevod','Austrija|Austria'),('prijevod','Belgija|Belgium'),('prijevod','Bugarska|Bulgaria'),('prijevod','Češka|Czechia|Czech Republic'),
 ('prijevod','Danska|Denmark'),('prijevod','Finska|Finland'),('prijevod','Francuska|France'),('prijevod','Njemačka|Germany'),('prijevod','Grčka|Greece'),
 ('prijevod','Mađarska|Hungary'),('prijevod','Island|Iceland'),('prijevod','Irska|Ireland'),('prijevod','Italija|Italy'),('prijevod','Norveška|Norway'),
 ('prijevod','Poljska|Poland'),('prijevod','Rumunjska|Romania'),('prijevod','Slovačka|Slovakia'),('prijevod','Slovenija|Slovenia'),('prijevod','Španjolska|Spain'),
 ('prijevod','Švedska|Sweden'),('prijevod','Turska|Turkey|Türkiye'),('prijevod','Kina|China'),('prijevod','Indija|India'),('prijevod','Mongolija|Mongolia'),
 ('prijevod','Vijetnam|Vietnam'),('prijevod','Tajland|Thailand'),('prijevod','Egipat|Egypt'),('prijevod','Kenija|Kenya'),('prijevod','Maroko|Morocco'),
 ('prijevod','Kanada|Canada'),('prijevod','Kuba|Cuba'),('prijevod','Meksiko|Mexico'),('prijevod','Čile|Chile'),('prijevod','Kolumbija|Colombia'),
 ('prijevod','Australija|Australia'),('prijevod','Novi Zeland|New Zealand'),
 ('prijevod','Beč|Vienna|Wien'),('prijevod','Bruxelles|Brussels|Brisel'),('prijevod','Sofija|Sofia'),('prijevod','Prag|Prague|Praha'),('prijevod','Kopenhagen|Copenhagen'),
 ('prijevod','Pariz|Paris'),('prijevod','Atena|Athens'),('prijevod','Budimpešta|Budapest'),('prijevod','Rim|Rome|Roma'),('prijevod','Varšava|Warsaw|Warszawa'),
 ('prijevod','Lisabon|Lisbon|Lisboa'),('prijevod','Bukurešt|Bucharest'),('prijevod','Peking|Beijing'),('prijevod','Tokio|Tokyo'),('prijevod','Kairo|Cairo'),
 ('prijevod','Ulan Bator|Ulaanbaatar'),('prijevod','Havana|La Habana'),('prijevod','Ciudad de México|Mexico City'),('naziv','Ciudad de México|Grad Meksiko')) s(k,l),
 lateral unnest((string_to_array(l,'|'))[2:]) v;

-- Mala slova, bez dijakritike i interpunkcije. Kad ima znamenki, čuvaju se decimalni znak, minus, postotak i razlomak.
create function public.answer_norm(t text) returns text language sql immutable set search_path to 'public' as $$
 with a as (select replace(replace(translate(regexp_replace(normalize(lower(btrim(coalesce(t,''))),NFD),'[\u0300-\u036f]','','g'),'đøł−','dol-'),'ß','ss'),',','.') x)
 select case when x ~ '[0-9]' then rtrim(regexp_replace(x,'[^a-z0-9.%/+-]','','g'),'.')
  else regexp_replace(btrim(regexp_replace(x,'[^a-z0-9+#]+',' ','g')),'^(na|u|the) (?=[a-z]{3})','') end from a $$;

-- Predvidljivo pravilo za tipfelere: isti broj riječi, u riječi od najmanje 6 slova smije biti jedna pogreška, ukupno najviše dvije, prvo slovo mora biti isto.
create function public.answer_typo(a text, b text) returns boolean language sql immutable set search_path to 'public','extensions' as $$
 select cardinality(x)=cardinality(y) and (select bool_and(v=w or length(v)>=6 and left(v,1)=left(w,1) and levenshtein(left(v,99),left(w,99))<=1) and count(*) filter(where v<>w)<=2
  from unnest(x,y) t(v,w)) from (select string_to_array(a,' ') x,string_to_array(b,' ') y) s $$;

create function public.answer_ok(q jsonb, p_input text) returns boolean language plpgsql stable set search_path to 'public' as $$
declare i text:=answer_norm(p_input); tight text:=replace(answer_norm(p_input),' ',''); official text[]; other text[];
begin
 if q->>'type'='choice' then return p_input is not distinct from q->>'answer'; end if;
 official:=case jsonb_typeof(q->'answer') when 'array' then array(select jsonb_array_elements_text(q->'answer')) else array[q->>'answer'] end;
 if i='' then return coalesce(btrim(p_input),'')<>'' and lower(btrim(p_input)) in (select lower(btrim(x)) from unnest(official) x); end if;
 if exists(select 1 from answer_variants v where v.kind='odbij' and replace(answer_norm(v.variant),' ','')=tight
   and (v.question_id=q->>'id' or answer_norm(v.answer) in (select answer_norm(x) from unnest(official) x))) then return false; end if;
 if tight in (select replace(answer_norm(x),' ','') from unnest(official) x) then return true; end if;
 -- Prepisivanje pojma iz teksta pitanja nije odgovor (npr. „Što znači kratica UN?“ -> „UN“).
 if position(' '||i||' ' in ' '||btrim(regexp_replace(translate(answer_norm(replace(q->>'text',',',' ')),'.%/-','    '),' +',' ','g'))||' ')>0 then return false; end if;
 other:=array(select v.variant from answer_variants v where v.kind<>'odbij' and (v.question_id=q->>'id' or answer_norm(v.answer) in (select answer_norm(x) from unnest(official) x)));
 if tight in (select replace(answer_norm(x),' ','') from unnest(other) x) then return true; end if;
 if i ~ '[0-9]' or exists(select 1 from generated_questions g where g.id=q->>'id' and g.strict) then return false; end if;
 -- Drugi poznati pojam nije tipfeler (npr. Pluton / Platon ako su oba u banci).
 return exists(select 1 from unnest(official||other) x where answer_typo(answer_norm(x),i))
  and not exists(select 1 from (
   select jsonb_array_elements_text(case jsonb_typeof(question->'options') when 'array' then question->'options' else '[]' end) t from generated_questions
   union all select question->>'answer' from generated_questions where jsonb_typeof(question->'answer')='string'
   union all select jsonb_path_query(question,'$.answer[*] ? (@.type()=="string")')#>>'{}' from generated_questions where jsonb_typeof(question->'answer')='array'
   union all select variant from answer_variants union all select answer from answer_variants) k where answer_norm(t)=i);
end $$;

-- 2. Bodovi: prvih 10 s vrijedi 10,00; zatim -0,25 u sekundi; najmanje 5,00. Isto pravilo za prikaz je pointsAt() u script.js.
create function public.question_points(p_seconds numeric) returns numeric language sql immutable set search_path to 'public' as $$
 select round(greatest(5,least(10,10-0.25*(p_seconds-10))),2) $$;

alter table public.daily_attempts drop constraint daily_attempts_total_score_check;
alter table public.daily_attempts alter column total_score type numeric(5,2);
alter table public.daily_attempts add constraint daily_attempts_total_score_check check (total_score between correct_count*5 and correct_count*10);
alter table public.race_progress drop constraint race_progress_points_check;
alter table public.race_progress alter column points type numeric(5,2);
alter table public.race_progress add constraint race_progress_points_check check (points between 0 and 100);
-- Staro pravilo (10 ili 0) vrijedi samo za upise stare stranice; quiz() upisuje kao vlasnik funkcije.
drop trigger daily_attempts_score on public.daily_attempts;
create trigger daily_attempts_score before insert or update on public.daily_attempts
 for each row when (current_user in ('anon','authenticated')) execute function public.daily_attempts_score();

-- 3. Pokušaj u tijeku. Gost ima nasumičnu oznaku iz svog preglednika.
create table public.quiz_runs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid references auth.users(id) on delete cascade,
 guest uuid,
 challenge_date date not null,
 opened_at timestamptz,
 results jsonb not null default '[]' check (jsonb_typeof(results)='array' and jsonb_array_length(results)<=10),
 unique (user_id,challenge_date), unique (guest,challenge_date),
 check (num_nonnulls(user_id,guest)=1)
);
create index quiz_runs_date on public.quiz_runs(challenge_date);
alter table public.quiz_runs enable row level security;
revoke all on public.quiz_runs from public, anon, authenticated;

create function public.quiz_finish(p_user uuid, p_date date, r jsonb) returns void language sql security definer set search_path to 'public' as $$
 with a as (select i,(x->>'s')::numeric s,(x->>'p')::numeric p,(x->>'seconds')::numeric sec from jsonb_array_elements(r) with ordinality t(x,i)),
 runs as (select count(*) len from (select i-row_number() over(order by i) g from a where s=1) z group by g)
 insert into daily_attempts(user_id,challenge_date,total_score,total_questions,correct_count,partial_count,incorrect_count,accuracy_percent,best_answer_streak,average_seconds,results,completed_at)
 select p_user,p_date,sum(p),10,count(*) filter(where s=1),0,count(*) filter(where s<>1),10*count(*) filter(where s=1),coalesce((select max(len) from runs),0),round(avg(sec),2),r,now() from a
 on conflict (user_id,challenge_date) do nothing $$;

-- Bez p_index otvara sljedeće pitanje (ili nastavlja otvoreno, sat teče dalje); s p_index prima odgovor. Ponovljeni zahtjev vraća isti ishod.
create function public.quiz(p_date date, p_guest uuid default null, p_index int default null, p_answer text default null)
 returns json language plpgsql security definer set search_path to 'public' as $$
declare uid uuid:=auth.uid(); today date:=(now() at time zone 'Europe/Zagreb')::date; run quiz_runs; qs jsonb; q jsonb; n int; el numeric; ok boolean; late boolean; expired boolean:=false; done jsonb;
 allowed constant numeric:=35; network constant numeric:=1.5; -- odgovor poslan u zadnji čas smije putovati do 1,5 s
begin
 if uid is null and p_guest is null then raise exception 'player'; end if;
 if p_date is null or p_date not between today-1 and today then raise exception 'date'; end if;
 if uid is not null then
  select results into done from daily_attempts where user_id=uid and challenge_date=p_date;
  if done is not null then return json_build_object('done',true,'records',done); end if;
 end if;
 select questions into qs from daily_challenges where challenge_date=p_date;
 if qs is null then return json_build_object('missing',true); end if;
 if p_index is null and p_date=today then
  delete from quiz_runs where challenge_date<today-30;
  insert into quiz_runs(user_id,guest,challenge_date) values(uid,case when uid is null then p_guest end,p_date) on conflict do nothing;
 end if;
 select * into run from quiz_runs where challenge_date=p_date and case when uid is null then guest=p_guest else user_id=uid end for update;
 -- Usporedni zahtjev mogao je završiti pokušaj dok je ovaj čekao.
 if run.id is null then
  select results into done from daily_attempts where user_id=uid and challenge_date=p_date;
  if done is null then raise exception 'closed'; end if;
  return json_build_object('done',true,'records',done);
 end if;
 n:=jsonb_array_length(run.results); el:=greatest(0,extract(epoch from now()-run.opened_at)); q:=qs->n;
 if p_index>n or p_index=n and run.opened_at is null then raise exception 'order'; end if;

 if p_index=n or p_index is null and el>allowed+network then
  late:=p_index is null or p_answer is null or btrim(p_answer)='' or el>allowed+network;
  expired:=p_index is null;
  ok:=not late and answer_ok(q,p_answer);
  run.results:=run.results||jsonb_build_object('s',ok::int,'p',case when ok then question_points(least(el,allowed)) else 0 end,'cat',q->'cat','level',q->'level',
   'seconds',round(least(el,allowed),2),'timedOut',late,'questionId',q->'id','questionType',q->'type','questionText',q->'text',
   'userAnswer',coalesce(nullif(btrim(left(p_answer,200)),''),'Nije odgovoreno'),'correctAnswer',case jsonb_typeof(q->'answer') when 'array' then q->'answer'->0 else q->'answer' end,'explanation',q->'explain','server',true);
  run.opened_at:=null;n:=n+1;
 end if;

 if p_index is null then
  -- shortcut: poslužitelj ocjenjuje choice, text, clues i reveal (banka za dnevni izazov ima samo choice); ostale vrste preskaču se uz 10 bodova, proširiti kad uđu u banku.
  while n<10 and run.opened_at is null and coalesce(qs->n->>'type','') not in ('choice','text','clues','reveal') loop
   q:=qs->n;run.results:=run.results||jsonb_build_object('s',1,'p',10,'cat',q->'cat','level',q->'level','seconds',0,'timedOut',false,'technicalSkip',true,'questionId',q->'id','questionType',q->'type',
    'questionText',q->'text','userAnswer','Tehnički preskočeno','correctAnswer','—','explanation',q->'explain','server',true);n:=n+1;
  end loop;
  if n<10 then run.opened_at:=coalesce(run.opened_at,clock_timestamp()); end if;
 end if;

 update quiz_runs set results=run.results,opened_at=run.opened_at where id=run.id;
 if uid is not null then
  insert into race_progress(user_id,challenge_date,answered,points,updated_at) values(uid,p_date,n,(select coalesce(sum((x->>'p')::numeric),0) from jsonb_array_elements(run.results) x),now())
  on conflict(user_id,challenge_date) do update set answered=excluded.answered,points=excluded.points,updated_at=now();
  if n=10 then perform quiz_finish(uid,p_date,run.results); delete from quiz_runs where id=run.id; end if;
 end if;
 q:=qs->n;
 return json_build_object('done',n=10,'records',run.results,'expired',expired,
  'question',case when n<10 and p_index is null then jsonb_strip_nulls(jsonb_build_object('id',q->'id','cat',q->'cat','type',q->'type','text',q->'text','level',q->'level','options',q->'options','data',q->'data')) end,
  'elapsed',greatest(0,extract(epoch from clock_timestamp()-run.opened_at)));
end $$;

-- Nakon prijave: pokušaji koje je ovaj preglednik odigrao kao gost prelaze na račun, osim za dane koje račun već ima.
create function public.quiz_sync(p_guest uuid default null) returns json language plpgsql security definer set search_path to 'public' as $$
declare uid uuid:=auth.uid(); r quiz_runs; claimed date[]:='{}';
begin
 if uid is null then raise exception 'auth'; end if;
 for r in select * from quiz_runs where guest=p_guest order by challenge_date for update loop
  if exists(select 1 from daily_attempts where user_id=uid and challenge_date=r.challenge_date) or exists(select 1 from quiz_runs where user_id=uid and challenge_date=r.challenge_date) then continue; end if;
  if jsonb_array_length(r.results)=10 then perform quiz_finish(uid,r.challenge_date,r.results); delete from quiz_runs where id=r.id;
  else update quiz_runs set user_id=uid,guest=null where id=r.id; end if;
  claimed:=claimed||r.challenge_date;
 end loop;
 return json_build_object('claimed',claimed,'today',(select results from quiz_runs where user_id=uid and challenge_date=(now() at time zone 'Europe/Zagreb')::date));
end $$;

revoke all on function public.answer_norm(text),public.answer_typo(text,text),public.answer_ok(jsonb,text),public.question_points(numeric),public.quiz_finish(uuid,date,jsonb),
 public.quiz(date,uuid,int,text),public.quiz_sync(uuid) from public, anon, authenticated;
grant execute on function public.quiz(date,uuid,int,text) to anon, authenticated;
grant execute on function public.quiz_sync(uuid) to authenticated;

-- 4. Decimalni bodovi u ljestvicama (promjena tipa stupca traži novu funkciju).
drop function public.leaderboard(text);
CREATE FUNCTION public.leaderboard(p_period text)
 RETURNS TABLE(nickname text, avatar_id text, points numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 with t as (select (now() at time zone 'Europe/Zagreb')::date today)
 select coalesce(p.nickname,'IGRAČ'),p.avatar_id,sum(d.total_score)
 from t, daily_attempts d left join profiles p on p.id=d.user_id
 where auth.uid() is not null and case p_period
   when 'today' then d.challenge_date=t.today
   when 'week' then d.challenge_date>=date_trunc('week',t.today)::date
   else true end
 group by d.user_id,p.nickname,p.avatar_id order by 3 desc limit 20 $function$;

drop function public.grp_history(uuid,uuid);
CREATE FUNCTION public.grp_history(p_group uuid, p_user uuid)
 RETURNS TABLE(challenge_date date, total_score numeric, answers jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
begin
 if not exists(select 1 from group_members where group_id=p_group and user_id=auth.uid()) then raise exception 'denied'; end if;
 return query
  select d.challenge_date,d.total_score,
   case when exists(select 1 from daily_attempts v where v.user_id=auth.uid() and v.challenge_date=d.challenge_date) then d.results end
  from daily_attempts d join group_members m on m.user_id=d.user_id
  where m.group_id=p_group and m.user_id=p_user and d.created_at>=m.joined_at
  order by d.challenge_date desc;
end $function$;
revoke all on function public.leaderboard(text),public.grp_history(uuid,uuid) from public, anon;
grant execute on function public.leaderboard(text),public.grp_history(uuid,uuid) to authenticated;

do $$ declare f text; begin
 -- Samo zaokruživanje: prosjek na dvije decimale; ostatak funkcija ostaje kakav jest.
 f:=pg_get_functiondef('public.grp_board(uuid)'::regprocedure);
 if position('round(avg(d.total_score))' in f)=0 then raise exception 'grp_board se promijenio'; end if;
 execute replace(f,'round(avg(d.total_score))','round(avg(d.total_score),2)');
 f:=pg_get_functiondef('public.grp_stats(uuid)'::regprocedure);
 if position('round(avg((x->>''p'')::numeric),1)' in f)=0 then raise exception 'grp_stats se promijenio'; end if;
 execute replace(f,'round(avg((x->>''p'')::numeric),1)','round(avg((x->>''p'')::numeric),2)');
end $$;

-- Samoprovjera: ako pravila ne vrijede, migracija se poništava.
do $$
declare uk jsonb:='{"type":"text","text":"Koja je to država?","answer":"Ujedinjeno Kraljevstvo"}';
begin
  assert public.answer_ok(uk,'UK') and public.answer_ok(uk,' ujedinjeno  kraljevstvo.'),'varijante se ne priznaju';
  assert not public.answer_ok(uk,'Engleska') and not public.answer_ok(uk,'Velika Britanija') and not public.answer_ok(uk,null),'priznat pogrešan odgovor';
  assert array(select public.question_points(35-r) from unnest(array[35,25,20,10,5,1]) r)=array[10,10,8.75,6.25,5,5],'bodovi po vremenu';
end $$;
commit;
