-- Bodove utrke računa baza iz poslanih odgovora; broj bodova iz preglednika više se ne prima.
begin;
drop function public.race_push(date,integer,integer);
create function public.race_push(p_date date, p_answers text[])
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare n int:=cardinality(p_answers); pts int;
begin
 if auth.uid() is null or p_date is distinct from (now() at time zone 'Europe/Zagreb')::date or n is null or n>10 then return; end if;
 -- shortcut: uživo se boduju samo pitanja tipa choice (sva u banci su takva), proširiti kad se uvede drugi tip; konačan rezultat ionako dolazi iz daily_attempts.
 select 10*count(*) into pts
 from daily_challenges c, unnest(p_answers) with ordinality a(answer,i)
 where c.challenge_date=p_date and c.questions->(i::int-1)->>'type'='choice' and c.questions->(i::int-1)->>'answer'=a.answer;
 -- Isti broj odgovora samo osvježava vrijeme, pa se već poslan odgovor ne može popravljati.
 insert into race_progress(user_id,challenge_date,answered,points,updated_at) values(auth.uid(),p_date,n,pts,now())
 on conflict(user_id,challenge_date) do update set
  answered=greatest(race_progress.answered,excluded.answered),
  points=case when excluded.answered>race_progress.answered then excluded.points else race_progress.points end,
  updated_at=now();
end $function$;
revoke all on function public.race_push(date,text[]) from public, anon, service_role;
grant execute on function public.race_push(date,text[]) to authenticated;
commit;
