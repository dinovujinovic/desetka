-- Navigacijski centar: rezultati svih igrača za jedan dan (p_day), tekući tjedan (p_week) ili ukupno, s poretkom i popisom odigranih dana.
-- Samo čitanje: nadimak, avatar i bodovi. Bez odgovora, kategorija, e-maila i identifikatora računa.
create function public.community(p_day date default null,p_week boolean default false)
 returns json
 language sql
 stable security definer
 set search_path to 'public'
as $function$
 with s as (select user_id,sum(total_score) points,count(*) played,round(avg(total_score),2) average,max(total_score) best
   from daily_attempts where (p_day is null or challenge_date=p_day)
    and (not p_week or challenge_date>=date_trunc('week',now() at time zone 'Europe/Zagreb')::date) group by user_id),
  r as (select s.*,rank() over(order by points desc) place from s)
 select case when auth.uid() is not null then json_build_object(
  'days',(select coalesce(json_agg(d order by d desc),'[]') from (select distinct challenge_date d from daily_attempts) x),
  'players',(select count(*) from r),
  -- shortcut: prvih 200 igrača i pozivatelj, straničenje kad zajednica to preraste
  'rows',(select coalesce(json_agg(json_build_object('nickname',coalesce(p.nickname,'IGRAČ'),'avatar_id',p.avatar_id,'me',r.user_id=auth.uid(),
     'place',r.place,'points',r.points,'played',r.played,'average',r.average,'best',r.best) order by r.place,p.nickname),'[]')
   from r left join profiles p on p.id=r.user_id where r.place<=200 or r.user_id=auth.uid())) end
$function$;
revoke all on function public.community(date,boolean) from public,anon;
grant execute on function public.community(date,boolean) to authenticated;
