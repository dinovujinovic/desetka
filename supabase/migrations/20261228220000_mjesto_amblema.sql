-- Hangar: igrač bira mjesto amblema (leđa su zadana, pa se ne spremaju). Uvjeti otključavanja ostaju isti.
create or replace function public.save_ship(p_config jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare k text; v text; clean jsonb:='{}';
begin
 if auth.uid() is null then raise exception 'auth'; end if;
 for k,v in select * from jsonb_each_text(p_config) loop
  if k='paint' and (v in('#22c55e','#111318','#f4f6fb','#8d5aff','#2563eb','#ef4444','#facc15','#f97316','#14b8a6','#ec4899','#8b93a7')
     or (v ~ '^#[0-9a-f]{6}$' and v=(select config->>'paint' from ship_config where user_id=auth.uid()))) then
   clean:=clean||jsonb_build_object(k,v);
  elsif k='spot' and v in('wings','side') then
   clean:=clean||jsonb_build_object(k,v);
  elsif k in('hull','wings','engine','extra','decor','paint') and v<>'' then
   if not exists(select 1 from user_parts where user_id=auth.uid() and part=k||':'||v) then raise exception 'locked'; end if;
   clean:=clean||jsonb_build_object(k,v);
  end if;
 end loop;
 insert into ship_config values(auth.uid(),clean) on conflict(user_id) do update set config=excluded.config;
end $function$;
