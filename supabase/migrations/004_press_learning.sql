begin;
-- Private coaching history is never an input to competitive scoring.
create table public.press_learning (
 member uuid not null references auth.users(id) on delete cascade,
 id text not null check(length(id) between 1 and 80),
 entry jsonb not null check (octet_length(entry::text)<1024 and entry->>'id'=id),
 created_at timestamptz not null default now(),
 primary key(member,id)
);
alter table public.press_learning enable row level security;
revoke all on public.press_learning from public,anon,authenticated;
grant select,insert on public.press_learning to authenticated;
create policy own_learning on public.press_learning for select to authenticated using ((select auth.uid())=member);
create policy append_learning on public.press_learning for insert to authenticated with check ((select auth.uid())=member);
commit;
