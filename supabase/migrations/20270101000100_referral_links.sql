begin;

-- Referral attribution is deliberately separate from FRC/reward qualification.
-- These tables record who invited whom; they never mint coins or cash value.
create table if not exists public.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default clock_timestamp()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users(id) on delete cascade,
  referred_id uuid not null unique references auth.users(id) on delete cascade,
  code uuid not null references public.referral_codes(code),
  created_at timestamptz not null default clock_timestamp(),
  status text not null default 'attributed' check (status in ('attributed','rejected')),
  check (referrer_id <> referred_id)
);

insert into public.referral_codes(user_id)
select id from auth.users
on conflict (user_id) do nothing;

alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
revoke all on public.referral_codes, public.referrals from anon, authenticated;
grant select on public.referral_codes, public.referrals to authenticated;
create policy "Members read their referral code" on public.referral_codes
  for select to authenticated using (auth.uid() = user_id);
create policy "Members read referrals they sent" on public.referrals
  for select to authenticated using (auth.uid() = referrer_id);

create or replace function public.capture_referral_signup()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  incoming uuid;
begin
  insert into public.referral_codes(user_id) values (new.id)
  on conflict (user_id) do nothing;

  begin
    incoming := (new.raw_user_meta_data->>'referral')::uuid;
  exception when invalid_text_representation then
    incoming := null;
  end;

  if incoming is not null and incoming <> new.id then
    insert into public.referrals(referrer_id, referred_id, code)
    select c.user_id, new.id, c.code
    from public.referral_codes c
    where c.code = incoming and c.user_id <> new.id
    on conflict (referred_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists referral_link_signup on auth.users;
create trigger referral_link_signup
after insert on auth.users
for each row execute function public.capture_referral_signup();

create or replace function public.my_referrals()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select jsonb_build_object(
    'code', c.code,
    'history', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', r.created_at,
        'status', r.status,
        'referred_id', r.referred_id
      ) order by r.created_at desc)
      from public.referrals r
      where r.referrer_id = auth.uid()
    ), '[]'::jsonb)
  )
  from public.referral_codes c
  where c.user_id = auth.uid();
$$;

revoke all on function public.capture_referral_signup(), public.my_referrals()
  from public, anon, authenticated, service_role;
grant execute on function public.my_referrals() to authenticated;

commit;
