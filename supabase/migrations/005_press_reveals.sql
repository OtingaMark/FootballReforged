begin;
-- Reveal and score writes contend on the same unique (day, member) row.
-- An empty score is only valid when the solution was viewed before a win.
alter table public.daily_press add column revealed boolean not null default false;
alter table public.daily_press alter column score drop not null;
alter table public.daily_press add constraint daily_result_or_reveal check (revealed or score is not null);

create function public.press_status(p_day date,p_member uuid,p_reveal boolean)
returns boolean language plpgsql set search_path='' as $$
begin
 if p_day is distinct from (clock_timestamp() at time zone 'UTC')::date then raise exception 'Challenge expired'; end if;
 if p_reveal then
   insert into public.daily_press(challenge_day,member,revealed)
   values(p_day,p_member,true)
   on conflict(challenge_day,member) do update set revealed=true;
   return true;
 end if;
 return exists(select from public.daily_press where challenge_day=p_day and member=p_member and revealed);
end $$;
revoke execute on function public.press_status(date,uuid,boolean) from public,anon,authenticated;
grant execute on function public.press_status(date,uuid,boolean) to service_role;

create or replace function public.record_press(p_day date,p_member uuid,p_score integer)
returns integer language plpgsql set search_path='' as $$
declare best integer;
begin
 if p_day is distinct from (clock_timestamp() at time zone 'UTC')::date then raise exception 'Challenge expired'; end if;
 insert into public.daily_press as d(challenge_day,member,score)
 values(p_day,p_member,p_score)
 on conflict(challenge_day,member) do update set score=excluded.score
 where not d.revealed and excluded.score>d.score
 returning score into best;
 if not found then
   select score into best from public.daily_press where challenge_day=p_day and member=p_member and not revealed;
   if not found then raise exception 'Practice only' using errcode='42501'; end if;
 end if;
 return best;
end $$;
commit;
