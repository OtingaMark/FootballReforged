begin;
-- Private practice only. Never select these self-reported scores for rankings.
create table public.press_practice (
  member uuid not null references auth.users(id) on delete cascade,
  challenge text not null check (challenge ~ '^(career|training)[0-5]$'),
  result jsonb not null check (
    jsonb_typeof(result)='object' and result ? 'id' and result->>'id'=challenge
    and result ? 'score' and jsonb_typeof(result->'score')='number'
    and (result->>'score')::integer between 1 and 10000
    and octet_length(result::text)<2048
  ),
  primary key(member,challenge)
);
alter table public.press_practice enable row level security;
revoke all on public.press_practice from public,anon,authenticated;
grant select,insert,update on public.press_practice to authenticated;
create policy own_practice on public.press_practice for all to authenticated
using ((select auth.uid())=member) with check ((select auth.uid())=member);

-- A delayed write from another device must never reduce a personal best.
create function public.keep_practice_best() returns trigger
language plpgsql set search_path='' as $$
begin
  if (new.result->>'score')::integer < (old.result->>'score')::integer then
    return old;
  end if;
  return new;
end $$;
create trigger keep_best before update on public.press_practice
for each row execute function public.keep_practice_best();
commit;
