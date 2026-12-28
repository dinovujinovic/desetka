-- Pokreni NAKON objave nove stranice: preglednik više ne može sam upisati rezultat ni unaprijed pročitati odgovore.
begin;
drop policy "Users can create own daily attempts" on public.daily_attempts;
revoke insert, update, delete, truncate on public.daily_attempts from anon, authenticated;
drop trigger daily_attempts_score on public.daily_attempts;
drop function public.daily_attempts_score();
drop function public.race_push(date,text[]);
drop policy "Daily challenges are publicly readable" on public.daily_challenges;
revoke all on public.daily_challenges from anon, authenticated;
commit;
