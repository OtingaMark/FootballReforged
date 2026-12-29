begin;
-- Serialize the cutoff with fixture writers. No existing predictions or final boards are rewritten.
lock table public.fixtures in share row exclusive mode;
create table loyalty.legacy_finals(
 fixture text primary key, captured_at timestamptz not null default statement_timestamp());
alter table loyalty.legacy_finals enable row level security;
insert into loyalty.legacy_finals(fixture) select id from public.fixtures where status='finished';
create trigger preserve_cutoff before update or delete on loyalty.legacy_finals
 for each row execute function loyalty.immutable();

alter function public.predictor_points(int,int,int,int) rename to predictor_points_v1;
revoke all on function public.predictor_points_v1(int,int,int,int) from public,anon,authenticated;
create function public.predictor_points(h int,a int,x int,y int) returns int
language sql immutable strict set search_path=pg_catalog as $$
 select case when h=x and a=y then 5
 when h-a=x-y then 3
 when sign(h-a)=sign(x-y) then 2
 when h=x or a=y then 1 else 0 end
$$;
revoke all on function public.predictor_points(int,int,int,int) from public,anon,authenticated;
create or replace function public.settle_predictor() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare legacy boolean;
begin
 if new.status in ('live','finished') and new.kickoff_at>clock_timestamp() then raise exception 'Before kickoff'; end if;
 select exists(select from loyalty.legacy_finals where fixture=new.id) into legacy;
 update public.predictions set points=case
 when new.status<>'finished' or submitted_at>=new.kickoff_at then 0
 when legacy then public.predictor_points_v1(home_score,away_score,new.home_score,new.away_score)
 else public.predictor_points(home_score,away_score,new.home_score,new.away_score) end
 where fixture_id=new.id;
 return new;
end $$;
-- Rank settled server points, including the original tier version for old finals.
create or replace view loyalty.running as
 with totals as (
 select p.user_id member,sum(p.points) points,count(*) filter(where p.points=5) exacts,
 count(*) filter(where p.points=3) margins
 from loyalty.eligible f join public.predictions p on p.fixture_id=f.id
 where p.second_half_entry and f.status='finished' and f.kickoff_at<=now()
 and p.submitted_at>=f.opened and p.submitted_at<f.kickoff_at group by p.user_id)
 select member,row_number() over(order by points desc,exacts desc,margins desc,member) pos,points,exacts from totals;
commit;
