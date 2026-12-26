begin;

-- NULL means the member hasn't chosen yet. Keep private settings off public reads.
alter table public.profiles add column preferred_timezone text;
drop policy "Profiles are publicly readable" on public.profiles;
create policy "Read own profile" on public.profiles for select using (auth.uid() = id);

create function public.validate_profile_zone() returns trigger
language plpgsql set search_path = pg_catalog as $$
begin
  if new.preferred_timezone is not null and not exists (
    select from pg_timezone_names where name = new.preferred_timezone
      and (name = 'UTC' or name ~ '^[A-Z][A-Za-z_]+/')
  ) then
    raise exception 'Unknown timezone' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger validate_zone before insert or update of preferred_timezone on public.profiles
for each row execute function public.validate_profile_zone();

-- Existing orphan demo rows need reconciliation before adding this constraint.
alter table public.predictions add constraint prediction_fixture
  foreign key (fixture_id) references public.fixtures(id);

-- Serialize with fixture rescheduling. Read wall time AFTER waiting for the row
-- lock, since now() would let a transaction opened before kickoff write late.
create function public.guard_prediction() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare
  game public.fixtures%rowtype;
begin
  if tg_op = 'UPDATE' and (new.fixture_id, new.user_id) is distinct from
      (old.fixture_id, old.user_id) then
    raise exception 'Cannot move a prediction';
  end if;
  select * into game from public.fixtures where id = new.fixture_id for share;
  new.submitted_at := clock_timestamp();
  if not found or game.status <> 'scheduled' or new.submitted_at >= game.kickoff_at then
    raise exception 'Predictions closed';
  end if;
  return new;
end $$;
create trigger prediction_deadline before insert or update of home_score, away_score, fixture_id, user_id
on public.predictions for each row execute function public.guard_prediction();

-- Only scores can be edited by clients. Points remain server-owned.
revoke insert, update, delete on public.predictions from public, anon, authenticated;
grant insert (user_id,fixture_id,home_score,away_score),
      update (home_score,away_score) on public.predictions to authenticated;
grant select on public.profiles, public.predictions to authenticated;
grant update (preferred_timezone) on public.profiles to authenticated;
commit;

