-- Owner and save form the identity even when two browsers choose the same UUID.
create table public.career_saves (
 owner uuid not null references auth.users on delete cascade,
 id uuid not null,
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=500000),
 primary key(owner,id)
);
alter table public.career_saves enable row level security;
revoke all on public.career_saves from anon, authenticated;
grant select, insert, update on public.career_saves to authenticated;
create policy private_career on public.career_saves for all to authenticated
using (owner=auth.uid()) with check (owner=auth.uid());
