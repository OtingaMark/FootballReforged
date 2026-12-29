begin;
-- Explicit privileges for projects where new Data API tables start inaccessible.
revoke all on public.profiles,public.predictions,public.fixtures from public,anon,authenticated;
grant select on public.fixtures to anon,authenticated;
grant select on public.profiles,public.predictions to authenticated;
grant update(preferred_timezone) on public.profiles to authenticated;
grant insert(user_id,fixture_id,home_score,away_score),update(home_score,away_score) on public.predictions to authenticated;
revoke all on public.career_saves from public;
-- A public pseudonym is supplied only by pattern_page. No email-derived fallback.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,display_name)
 values(new.id,coalesce(nullif(left(trim(new.raw_user_meta_data->>'display_name'),60),''),'Player'));
 return new;
end $$;
revoke execute on function public.handle_new_user(),public.guard_prediction(),public.validate_profile_zone(),public.keep_practice_best() from public,anon,authenticated;
create index if not exists predictions_fixture_idx on public.predictions(fixture_id);
create index if not exists pattern_scores_member_idx on public.pattern_scores(member);
create index if not exists daily_press_member_idx on public.daily_press(member);

-- Completed academy levels and private, unverified personal records only.
-- Arena rankings still require a server replay through migration 007.
create table public.pattern_records (
 member uuid not null references auth.users(id) on delete cascade,
 challenge text not null check(challenge in ('lead-v2','arena-v1') or challenge ~ '^academy-v1-([1-9]|[12][0-9]|30)$' or challenge ~ '^daily-v1-[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 best integer not null check(best>0 and best%100=0),
 updated_at timestamptz not null default now(),
 primary key(member,challenge)
);
alter table public.pattern_records enable row level security;
revoke all on public.pattern_records from public,anon,authenticated;
grant select,insert(member,challenge,best),update(member,challenge,best) on public.pattern_records to authenticated;
create policy read_records on public.pattern_records for select to authenticated using ((select auth.uid())=member);
create policy create_records on public.pattern_records for insert to authenticated with check ((select auth.uid())=member);
create policy improve_records on public.pattern_records for update to authenticated using ((select auth.uid())=member) with check ((select auth.uid())=member);
create function public.pattern_keep_best() returns trigger language plpgsql set search_path='' as $$
begin
 if (new.member,new.challenge) is distinct from (old.member,old.challenge) then raise exception 'Record identity cannot change'; end if;
 if new.best<=old.best then return old; end if;
 new.updated_at=clock_timestamp();
 return new;
end $$;
revoke execute on function public.pattern_keep_best() from public,anon,authenticated;
create trigger pattern_best before update on public.pattern_records for each row execute function public.pattern_keep_best();
commit;
