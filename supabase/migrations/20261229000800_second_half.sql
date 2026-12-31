begin;
-- A fixture's current date cannot identify its original competition round.
create table loyalty.segment(
 id boolean primary key default true check(id),
 league text not null default 'Premier League' check(league='Premier League'),
 season text not null default '2026/27' check(season='2026/27'),
 state text not null default 'scheduled' check(state in ('scheduled','open','locked','settling','complete')),
 opened timestamptz, prize int check(prize>0), approved_by text,
 check(state='scheduled' or opened is not null));
insert into loyalty.segment default values;
create table loyalty.mapping(
 fixture text primary key references public.fixtures, provider_id text unique not null check(trim(provider_id)<>''),
 gw int not null check(gw between 20 and 38), evidence text not null check(trim(evidence)<>''));
create table loyalty.final_board(member uuid primary key, pos bigint unique not null, points bigint not null,
 exacts bigint not null, frozen timestamptz default now(), reviewer text not null);
create table loyalty.champion(event text primary key check(event='PL-2627-GW20-38'),member uuid not null,
 coins int not null check(coins>0), recorded timestamptz default now(), actor text not null);
create table loyalty.changes(at_time timestamptz default clock_timestamp(),actor text,kind text,detail jsonb);
create function loyalty.record_change() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 insert into loyalty.changes(actor,kind,detail) values(session_user,tg_table_name,jsonb_build_object('before',old,'after',new));
 return null;
end$$;
create trigger segment_log after update on loyalty.segment for each row execute function loyalty.record_change();
create trigger map_log after insert or update or delete on loyalty.mapping for each row execute function loyalty.record_change();
create trigger fixture_log after update on public.fixtures for each row
 when(old.season='2026/27' or new.season='2026/27') execute function loyalty.record_change();
create view loyalty.eligible as
 select f.id,f.kickoff_at,f.status,f.home_score,f.away_score,m.gw,s.opened
 from loyalty.segment s join public.fixtures f on f.league=s.league and f.season=s.season
 join loyalty.mapping m on m.fixture=f.id
 where coalesce(f.prediction_deadline,f.kickoff_at)=f.kickoff_at;
-- Stamp eligibility at submission. A later mapping must never promote a practice pick.
alter table public.predictions add column second_half_entry boolean not null default false;
create function loyalty.mark_entry() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 new.second_half_entry:=exists(select from loyalty.eligible f cross join loyalty.segment s
 where s.state='open' and f.id=new.fixture_id and new.submitted_at>=f.opened and new.submitted_at<f.kickoff_at);
 return new;
end$$;
create trigger zz_segment before insert or update of home_score,away_score on public.predictions
 for each row execute function loyalty.mark_entry();
-- Always derive from final scores. A replacement result cannot increment a prior total.
create view loyalty.running as
 with scores as (
 select p.user_id member,public.predictor_points(p.home_score,p.away_score,f.home_score,f.away_score) pts
 from loyalty.eligible f join public.predictions p on p.fixture_id=f.id
 where p.second_half_entry and f.status='finished' and f.kickoff_at<=now() and p.submitted_at>=f.opened and p.submitted_at<f.kickoff_at
 ), totals as (select member,sum(pts) points,count(*) filter(where pts=5) exacts,
 count(*) filter(where pts=3) margins from scores group by member)
 select member,row_number() over(order by points desc,exacts desc,margins desc,member) pos,points,exacts from totals;
create function loyalty.advance(next_state text, reviewer text) returns void language plpgsql set search_path=pg_catalog as $$
declare s loyalty.segment;
begin
 select * into s from loyalty.segment for update;
 if nullif(trim(reviewer),'') is null or next_state is null or
 (s.state,next_state) not in (('scheduled','open'),('open','locked'),('locked','settling'),('settling','complete'))
 then raise exception 'Invalid review or transition';end if;
 lock table public.fixtures,public.predictions,loyalty.mapping in share mode;
 if (select count(*) from loyalty.eligible)<>190 or exists(select gw from loyalty.eligible group by gw having count(*)<>10)
 then raise exception 'Verify every gameweek';end if;
 if next_state='open' and now()>=(select min(kickoff_at) from loyalty.eligible where gw=20)
 then raise exception 'Opening review too late';end if;
 if next_state<>'open' and exists(select from loyalty.eligible where status<>'finished' or kickoff_at>now() or home_score is null or away_score is null)
 then raise exception 'Await trusted finals';end if;
 if next_state='complete' then
 insert into loyalty.final_board(member,pos,points,exacts,reviewer) select member,pos,points,exacts,reviewer from loyalty.running;
 end if;
 update loyalty.segment set state=next_state,opened=coalesce(opened,clock_timestamp());
 insert into loyalty.changes(actor,kind,detail) values(session_user,'review',jsonb_build_object('by',reviewer,'state',next_state));
end$$;
create function loyalty.award_champion() returns void language sql set search_path=pg_catalog as $$
 insert into loyalty.champion(event,member,coins,actor)
 select 'PL-2627-GW20-38',b.member,s.prize,session_user from loyalty.segment s
 join loyalty.final_board b on b.pos=1 join loyalty.valid v using(member)
 where s.state='complete' and s.prize is not null and nullif(trim(s.approved_by),'') is not null
 on conflict do nothing
$$;
create function public.second_half() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 with board as (select member,pos,points from loyalty.running where (select state from loyalty.segment) in ('open','locked','settling')
 union all select member,pos,points from loyalty.final_board where (select state from loyalty.segment)='complete')
 select jsonb_build_object('state',state,'opened',opened,
 'start',(select min(kickoff_at) from loyalty.eligible where gw=20 and status='scheduled'),
 'fixtures',(select jsonb_object_agg(id,gw) from loyalty.eligible),
 'rows',(select jsonb_agg(jsonb_build_object('place',pos,'alias','Reforger '||left(md5('PL2627'||member::text),10),
 'total',points,'mine',coalesce(member=auth.uid(),false)) order by pos) from board where pos<=50 or member=auth.uid()))
 from loyalty.segment
$$;
revoke all on function public.second_half() from public;
grant execute on function public.second_half() to anon,authenticated;
revoke execute on function public.predictor_table(text,date) from public,anon,authenticated;
create or replace function loyalty.run() returns void language plpgsql set search_path=pg_catalog as $$
declare stamp timestamptz:=clock_timestamp(); amount bigint;
begin
 perform pg_advisory_xact_lock(3292026);
 with ok as (
 update loyalty.invites i set state='qualified' from loyalty.valid g,loyalty.valid h,loyalty.program p
 where i.guest=g.member and i.host=h.member and i.state='pending' and p.version=i.version and p.enabled
 and stamp<p.launch+interval '12 months' and loyalty.days_played(g.member,g.joined,p.window_days,stamp)>=p.required_days
 returning i.*,p.cents_per_ten
 ), award as (
 insert into loyalty.ledger(event,member,guest,version,coins,cents,reason)
 select 'credit-'||guest,host,guest,version,10,cents_per_ten,'Verified referral' from ok returning *
 ) insert into loyalty.outbox(event,recipient,kind,optional) select event,member,'qualified',true from award;
 with expired as (
 update loyalty.invites i set state='expired' from loyalty.members m,loyalty.program p
 where i.state='pending' and m.member=i.guest and p.version=i.version and
 (stamp>=p.launch+interval '12 months' or stamp>=m.joined+p.window_days*interval '24 hours')
 returning i.host,i.guest
 ) insert into loyalty.outbox(event,recipient,kind,optional) select 'expired-'||guest,host,'expired',true from expired on conflict do nothing;
 select count(distinct v.person) into amount from loyalty.valid v join loyalty.activity a using(member)
 join loyalty.eligible f on f.id=a.fixture where a.at_time>=f.opened and a.at_time>stamp-interval '720 hours' and a.at_time<=stamp and a.at_time<f.kickoff_at
 and f.status in ('scheduled','live','finished')
 and exists(select from public.predictions b where b.second_half_entry and b.user_id=a.member and b.fixture_id=a.fixture and b.submitted_at=a.at_time)
 and not exists(select from loyalty.excluded x where x.member=a.member and x.fixture=a.fixture);
 insert into loyalty.measurements values(stamp,amount);
 if amount>=100000 then
 insert into loyalty.milestone values(true,stamp) on conflict do nothing;
 if found then
 insert into loyalty.outbox(event,kind) values('milestone','admin-review');
 insert into loyalty.outbox(event,recipient,kind,optional) select 'milestone-'||member,member,'milestone',true from loyalty.valid where opt_in;
 end if;
 end if;
end$$;
-- Preserve legacy codes and ledger events. Only a deliberate request issues a new code.
alter table loyalty.members alter column code drop default;
create table loyalty.cutoff(id boolean primary key default true check(id),measured timestamptz not null references loyalty.measurements,
 active bigint not null check(active>=50000),window_start timestamptz not null);
create function loyalty.capture_cutoff() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(3292026);
 if new.active>=50000 then
 insert into loyalty.cutoff(measured,active,window_start) values(new.measured,new.active,new.measured-interval '720 hours') on conflict do nothing;
 end if;
 return new;
end$$;
create trigger capture_threshold after insert on loyalty.measurements for each row execute function loyalty.capture_cutoff();
insert into loyalty.cutoff(measured,active,window_start)
 select measured,active,measured-interval '720 hours' from loyalty.measurements where active>=50000 order by measured limit 1;
create function loyalty.program_active() returns boolean language sql stable set search_path=pg_catalog as $$
 select coalesce((select enabled and now()>=launch and now()<launch+interval '12 months'
 from loyalty.program where effective<=now() order by effective desc limit 1),false)
 and not exists(select from loyalty.closure)
$$;
create function public.create_referral() returns uuid language plpgsql security definer set search_path=pg_catalog as $$
declare key_value uuid;
begin
 perform pg_advisory_xact_lock(3292026);
 select code into key_value from loyalty.members where member=auth.uid() for update;
 if not found then raise exception 'Sign in';end if;
 if key_value is not null then return key_value;end if;
 if exists(select from loyalty.cutoff) or not loyalty.program_active()
 or not exists(select from loyalty.valid where member=auth.uid()) then raise exception 'Creation unavailable';end if;
 update loyalty.members set code=gen_random_uuid() where member=auth.uid() returning code into key_value;
 return key_value;
end$$;
-- Single read model across immutable referral entries and the one champion event.
create view loyalty.frc as
 select member,recorded,coins,'Referral' source,case when coins<0 then 'Reversed' else 'Verified referral' end explanation from loyalty.ledger
 union all select member,recorded,coins,'Champion','Verified GW20–38 champion' from loyalty.champion;
create function public.my_rewards() returns jsonb language sql stable security definer set search_path=pg_catalog as $$
 select jsonb_build_object('code',m.code,'active',loyalty.program_active(),'closed',exists(select from loyalty.cutoff),
 'eligible',exists(select from loyalty.valid where member=m.member),
 'qualified',(select count(*) from loyalty.invites where host=m.member and state='qualified'),
 'balance',(select coalesce(sum(coins),0) from loyalty.frc where member=m.member),
 'history',(select jsonb_agg(jsonb_build_object('date',recorded,'amount',coins,'source',source,'explanation',explanation,
 'status',case when coins<0 then 'Reversal' else 'Posted' end) order by recorded desc) from loyalty.frc where member=m.member))
 from loyalty.members m where m.member=auth.uid()
$$;
revoke all on function public.invite_info(),public.create_referral(),public.my_rewards() from public,anon,authenticated;
grant execute on function public.create_referral(),public.my_rewards() to authenticated;

-- Only competition submissions may contribute to referral qualification.
create or replace function loyalty.days_played(who uuid,started timestamptz,days int,stamp timestamptz)
returns int language sql stable set search_path=pg_catalog as $$
 select count(distinct (a.at_time at time zone 'UTC')::date)::int from loyalty.activity a
 join public.predictions b on b.user_id=a.member and b.fixture_id=a.fixture and b.submitted_at=a.at_time
 join loyalty.eligible f on f.id=a.fixture where a.member=who and a.at_time>=greatest(started,f.opened)
 and b.second_half_entry and f.opened is not null and a.at_time<f.kickoff_at and f.kickoff_at<=stamp
 and f.kickoff_at<started+days*interval '24 hours' and f.status in ('scheduled','live','finished')
 and not exists(select from loyalty.excluded x where x.member=who and x.fixture=f.id)
$$;
-- Preserve old rate metadata for exact reversals. New credits carry zero monetary value.
create function loyalty.non_cash() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if new.coins>0 then new.cents=0;end if;
 return new;
end$$;
create trigger zero_value before insert on loyalty.ledger for each row execute function loyalty.non_cash();
do $$declare t text;begin
 foreach t in array array['segment','mapping','changes','champion','cutoff','final_board'] loop
 execute format('alter table loyalty.%I enable row level security',t);
 if t not in ('segment','mapping') then
 execute format('create trigger immutable before update or delete on loyalty.%I for each row execute function loyalty.immutable()',t);
 end if;
 end loop;
end$$;
revoke all on all functions in schema loyalty from public,anon,authenticated;
commit;
