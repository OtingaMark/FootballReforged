begin;
-- Fail closed on unexpected live configuration. Never change an existing campaign.
alter table loyalty.program add constraint referral_release_hold check (enabled is not true);
alter table loyalty.segment add constraint champion_release_hold check (prize is null);
do $$begin
 if not exists(select from loyalty.segment where state='scheduled') then
   raise exception 'Review existing competition before installing release controls';
 end if;
end$$;

-- The migration owner is the operator. No API key, including service_role, is an operator.
revoke all on schema loyalty from public,anon,authenticated,service_role;
revoke all on all tables in schema loyalty from public,anon,authenticated,service_role;
revoke all on all functions in schema loyalty from public,anon,authenticated,service_role;
revoke all on function public.create_referral(),public.my_rewards(),public.second_half()
 from public,anon,authenticated,service_role;
grant execute on function public.my_rewards() to authenticated;
grant execute on function public.second_half() to anon,authenticated;

-- Stop for review if a hosted grant or a different owner would bypass this boundary.
do $$begin
 if exists (
   select from pg_proc p cross join lateral
     aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
   where p.oid in ('loyalty.advance(text,text)'::regprocedure,
                   'loyalty.award_champion()'::regprocedure,'loyalty.run()'::regprocedure,
                   'public.create_referral()'::regprocedure)
     and (p.proowner<>current_user::regrole or a.grantee<>p.proowner)
 ) then raise exception 'Review unexpected operator grants'; end if;
end$$;

-- A reviewer label passed to advance() alone cannot attest to the fixture list.
-- The owner must separately record the authorised decision and exact reviewed snapshot.
create view loyalty.opening_manifest as
 select jsonb_agg(jsonb_build_array(m.fixture,m.provider_id,m.gw,m.evidence,
 f.league,f.season,f.home_team,f.away_team,extract(epoch from f.kickoff_at),
 f.status,extract(epoch from f.prediction_deadline))
 order by m.fixture) as fixtures
 from loyalty.mapping m join public.fixtures f on f.id=m.fixture;
create table loyalty.opening_review(
 id boolean primary key default true check(id),
 decision text not null check(btrim(decision)<>''),
 fixtures jsonb not null check(jsonb_typeof(fixtures)='array' and jsonb_array_length(fixtures)=190),
 recorded_by name not null default session_user,
 recorded_at timestamptz not null default clock_timestamp()
);
alter table loyalty.opening_review enable row level security;
revoke all on loyalty.opening_review,loyalty.opening_manifest from public,anon,authenticated,service_role;
create trigger review_log after insert or update or delete on loyalty.opening_review
 for each row execute function loyalty.record_change();

create function loyalty.check_opening() returns trigger language plpgsql
 set search_path=pg_catalog set timezone='UTC' as $$
begin
 if (old.state,new.state) not in (('scheduled','open'),('open','locked'),
     ('locked','settling'),('settling','complete')) then
   raise exception 'Invalid competition transition';
 end if;
 if new.state='open' then
   lock table public.fixtures,loyalty.mapping,loyalty.opening_review in share mode;
   if (select count(*) from loyalty.eligible)<>190
      or exists(select gw from loyalty.eligible group by gw having count(*)<>10)
      or exists(select from loyalty.eligible where status<>'scheduled' or kickoff_at<=clock_timestamp())
      or not exists(select from loyalty.opening_review r join loyalty.opening_manifest m using(fixtures))
   then raise exception 'Current verified opening approval required'; end if;
 end if;
 return new;
end$$;
create trigger opening_gate before update of state on loyalty.segment
 for each row when(old.state is distinct from new.state) execute function loyalty.check_opening();

-- Keep original gameweeks fixed after opening. Reschedules belong on fixtures.
create function loyalty.guard_mapping() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if not exists(select from loyalty.segment where state='scheduled' for share)
 then raise exception 'Mapping is frozen';end if;
 return null;
end$$;
create trigger freeze_mapping before insert or update or delete or truncate on loyalty.mapping
 for each statement execute function loyalty.guard_mapping();
revoke all on function loyalty.check_opening(),loyalty.guard_mapping() from public,anon,authenticated,service_role;
commit;
