begin;
-- Leave legacy fixtures unclassified until the schedule has been verified.
alter table public.fixtures add column season text, add column round_start date,
 drop constraint fixtures_status_check,
 add constraint fixture_state check(status in ('scheduled','live','finished','postponed','cancelled','abandoned')),
 add constraint valid_final check(season is null or (round_start is not null and
 (status <> 'finished' or (home_score is not null and away_score is not null and home_score>=0 and away_score>=0))));
create index predictor_round on public.fixtures(league,season,round_start,kickoff_at);
create function public.predictor_points(h int,a int,x int,y int) returns int
language sql immutable strict set search_path=pg_catalog as $$
 select case when h=x and a=y then 5 when h-a=x-y then 3
 when sign(h-a)=sign(x-y) then 2 else 0 end
$$;
-- Only the trusted fixture writer can finalise a result. Corrections replace points.
create function public.settle_predictor() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 if new.status in ('live','finished') and new.kickoff_at>clock_timestamp() then raise exception 'Before kickoff'; end if;
 update public.predictions set points=case when new.status='finished' and submitted_at<new.kickoff_at
 then public.predictor_points(home_score,away_score,new.home_score,new.away_score) else 0 end
 where fixture_id=new.id;
 return new;
end $$;
revoke execute on function public.settle_predictor() from public,anon,authenticated;
create trigger predictor_result after insert or update of status,home_score,away_score,kickoff_at on public.fixtures
for each row when(new.league='Premier League' and new.season is not null) execute function public.settle_predictor();
-- Atomic insert/edit. Migration 001 takes a fixture row lock and checks clock_timestamp on both paths.
create function public.save_pick(game text,h int,a int) returns void language plpgsql security invoker set search_path=pg_catalog as $$
begin
 insert into public.predictions(user_id,fixture_id,home_score,away_score) values(auth.uid(),game,h,a)
 on conflict(user_id,fixture_id) do update set home_score=excluded.home_score,away_score=excluded.away_score;
end $$;
revoke execute on function public.save_pick from public,anon;
grant execute on function public.save_pick to authenticated;
-- Do not expose a profile name that may contain an email. Use a season pseudonym.
create function public.predictor_table(year_label text,week date default null)
returns table(place bigint,alias text,total bigint,mine boolean)
language sql stable security definer set search_path=pg_catalog as $$
 with totals as (
 select p.user_id,sum(p.points) as pts from public.predictions p join public.fixtures f on f.id=p.fixture_id
 where f.league='Premier League' and f.season=year_label and f.status='finished'
 and p.submitted_at<f.kickoff_at and f.kickoff_at<=now() and (week is null or f.round_start=week)
 group by p.user_id
 ), standings as (
 select rank() over(order by pts desc) as pos,'Fan '||left(md5(year_label||user_id::text),10) as nickname,pts,
 coalesce(user_id=auth.uid(),false) as self from totals
 ), numbered as (
 select *,row_number() over(order by pos,nickname) as n from standings
 )
 select pos,nickname,pts,self from numbered where n<=50 or self order by n
$$;
revoke execute on function public.predictor_table from public;
grant execute on function public.predictor_table to anon,authenticated;
commit;
