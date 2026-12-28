-- DESETKA: bodovanje 10 pitanja x 10 bodova = 100.
-- Pokreni jednom, neposredno prije objave nove verzije stranice. Sve je u jednoj transakciji; ponovno pokretanje se prekida bez promjena.
begin;
lock table public.daily_attempts, public.race_progress in access exclusive mode;

-- Izvorni bodovi (do 1000) ostaju sačuvani; brisanjem pokušaja ili računa briše se i ova kopija.
create table public.daily_attempts_1000 (
 id uuid primary key references public.daily_attempts(id) on delete cascade,
 total_score integer not null,
 points jsonb not null
);
alter table public.daily_attempts_1000 enable row level security;
revoke all on public.daily_attempts_1000 from public, anon, authenticated;
insert into public.daily_attempts_1000
 select d.id,d.total_score,(select jsonb_agg(x->'p' order by i) from jsonb_array_elements(d.results) with ordinality r(x,i)) from public.daily_attempts d;

-- Jedino mjesto pravila u bazi; isto pravilo je pointsFor() u script.js. Vrijedi i za stare, predmemorirane verzije stranice.
create function public.daily_attempts_score() returns trigger
 language plpgsql set search_path to 'public' as $$
declare ok int; part int;
begin
 select jsonb_agg(x||jsonb_build_object('p',case when s>=.999 then 10 else 0 end) order by i),
  count(*) filter(where s>=.999),count(*) filter(where s>0 and s<.999)
  into new.results,ok,part
  from (select x,i,coalesce((x->>'s')::numeric,0) s from jsonb_array_elements(new.results) with ordinality r(x,i)) q;
 new.correct_count:=ok;new.partial_count:=part;new.incorrect_count:=10-ok-part;new.total_score:=ok*10;
 return new;
end $$;
revoke execute on function public.daily_attempts_score() from public, anon, authenticated;
create trigger daily_attempts_score before insert or update on public.daily_attempts
 for each row execute function public.daily_attempts_score();

alter table public.daily_attempts drop constraint daily_attempts_total_score_check;
update public.daily_attempts set results=results;
alter table public.daily_attempts add constraint daily_attempts_total_score_check check (total_score=correct_count*10);

-- Utrka: završeni pokušaji dobivaju konačan rezultat; za nezavršene se točnost ne može utvrditi, pa ih postavlja sljedeći odgovor igrača.
alter table public.race_progress drop constraint race_progress_points_check;
update public.race_progress r set points=coalesce((select d.total_score from public.daily_attempts d where d.user_id=r.user_id and d.challenge_date=r.challenge_date),0);
alter table public.race_progress add constraint race_progress_points_check check (points between 0 and 100 and points%10=0);

CREATE OR REPLACE FUNCTION public.race_push(p_date date, p_answered integer, p_points integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
 if auth.uid() is null or p_date<>(now() at time zone 'Europe/Zagreb')::date then return; end if;
 insert into race_progress values(auth.uid(),p_date,p_answered,least(greatest(p_points,0)/10*10,p_answered*10),now())
 on conflict(user_id,challenge_date) do update set
  answered=greatest(race_progress.answered,excluded.answered),
  points=case when excluded.answered>=race_progress.answered then excluded.points else race_progress.points end,
  updated_at=now();
end $function$;

-- Prosjek po kategoriji sada je 0–10, pa treba jednu decimalu.
CREATE OR REPLACE FUNCTION public.grp_stats(p_group uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
 if not exists(select 1 from group_members where group_id=p_group and user_id=auth.uid()) then raise exception 'denied'; end if;
 return (with m as (
   select g.user_id id,g.joined_at,coalesce(p.nickname,'IGRAČ') nickname,p.avatar_id
   from group_members g left join profiles p on p.id=g.user_id where g.group_id=p_group),
  c as (
   select m.id,case x->>'cat' when 'Informatika' then 'Informatika i tehnologija' when 'Kultura' then 'Kultura i umjetnost' else x->>'cat' end cat,
    round(avg((x->>'p')::numeric),1) avg,count(*) n,count(*) filter(where (x->>'s')::numeric>=.999) ok
   from m join daily_attempts d on d.user_id=m.id and d.created_at>=m.joined_at, jsonb_array_elements(d.results) x
   where x->>'cat' is not null and coalesce(x->>'technicalSkip','')<>'true'
   group by 1,2 having count(*)>=3),
  r as (select *,rank() over(partition by cat order by avg desc) place from c)
  select json_build_object(
   'members',(select json_agg(json_build_object('id',m.id,'nickname',m.nickname,'avatar_id',m.avatar_id,'today',d.total_score) order by d.total_score desc nulls last,m.nickname)
     from m left join daily_attempts d on d.user_id=m.id and d.challenge_date=(now() at time zone 'Europe/Zagreb')::date),
   'best',(select coalesce(json_agg(json_build_object('cat',cat,'winners',w) order by cat),'[]') from (
     select r.cat,json_agg(json_build_object('nickname',m.nickname,'avatar_id',m.avatar_id,'avg',r.avg,'n',r.n,'ok',r.ok)) w
     from r join m on m.id=r.id where r.place=1 group by r.cat) z)));
end $function$;
commit;
