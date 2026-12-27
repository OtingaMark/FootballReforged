begin;
-- One verified best per UTC challenge and member. No direct client writes.
create table public.daily_press (
  challenge_day date not null,
  member uuid not null references auth.users(id) on delete cascade,
  score integer not null check (score > 0),
  primary key (challenge_day, member)
);
alter table public.daily_press enable row level security;
revoke all on public.daily_press from public, anon, authenticated;
grant select,insert,update on public.daily_press to service_role;
create index daily_press_order on public.daily_press(challenge_day,score desc);

create function public.record_press(p_day date,p_member uuid,p_score integer)
returns integer language plpgsql set search_path='' as $$
declare
  today date := (clock_timestamp() at time zone 'UTC')::date;
  best integer;
begin
  if p_day is distinct from today then raise exception 'Challenge expired'; end if;
  insert into public.daily_press as d(challenge_day,member,score)
  values (today,p_member,p_score)
  on conflict (challenge_day,member) do update set score=greatest(d.score,excluded.score)
  returning score into best;
  return best;
end $$;
revoke execute on function public.record_press(date,uuid,integer) from public,anon,authenticated;
grant execute on function public.record_press(date,uuid,integer) to service_role;
commit;
