begin;
alter table public.fixtures add column prediction_deadline timestamptz check(prediction_deadline<=kickoff_at);
create function public.early_lock() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
declare cutoff timestamptz;
begin
 select coalesce(prediction_deadline,kickoff_at) into cutoff from public.fixtures where id=new.fixture_id for share;
 if cutoff is null or clock_timestamp()>=cutoff then raise exception 'Predictions closed';end if;
 return new;
end$$;
revoke all on function public.early_lock from public,anon,authenticated;
create trigger z_early_lock before insert or update of home_score,away_score,user_id,fixture_id on public.predictions for each row execute function public.early_lock();
create index prediction_modes on public.predictions(fixture_id,home_score,away_score,submitted_at);
-- A tied mode with one vote each would disclose every pick.
create function public.community_pick(game text) returns jsonb language sql security definer set search_path=pg_catalog as $$
 with eligible as (
 select coalesce(prediction_deadline,kickoff_at) kickoff_at from public.fixtures where id=game and league='Premier League' and season is not null
 and status in ('scheduled','live','finished') and coalesce(prediction_deadline,kickoff_at)<=clock_timestamp()
 ), counts as (
 select p.home_score h,p.away_score a,count(*) votes from public.predictions p,eligible e
 where p.fixture_id=game and p.submitted_at<e.kickoff_at group by 1,2
 ), totals as (select coalesce(sum(votes),0) n,max(votes) v from counts)
 select jsonb_build_object('n',n,'votes',case when n>=3 and v>=2 then v end,
 'scores',case when n>=3 and v>=2 then (select jsonb_agg(h||'–'||a order by h,a) from counts where votes=v) else '[]'::jsonb end)
 from totals where exists(select from eligible)
$$;
revoke all on function public.community_pick from public;
grant execute on function public.community_pick to anon,authenticated;
commit;
