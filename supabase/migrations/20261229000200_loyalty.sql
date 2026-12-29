begin;
-- Private schema. Only reviewed operator jobs may write evidence or issue credits.
create schema loyalty;
revoke all on schema loyalty from public,anon,authenticated;
create table loyalty.program (
 required_days int not null default 3, window_days int not null default 14 check(window_days between 1 and 365),
 check(required_days between 1 and window_days),
 version int primary key, launch timestamptz not null,effective timestamptz not null unique,
 cents_per_ten int not null default 10 check(cents_per_ten>0), terms text not null,approved_by text,
 enabled boolean default false,legal boolean default false,funded boolean default false,abuse_review boolean default false,
 check(not enabled or (legal is true and funded is true and abuse_review is true and approved_by is not null and length(terms)>0)));
create table loyalty.members (
 member uuid primary key,code uuid unique default gen_random_uuid(),person uuid unique,
 joined timestamptz default clock_timestamp(),verified boolean default false,onboarded boolean default false,
 cleared boolean default false,opt_in boolean default false);
create table loyalty.invites (
 guest uuid primary key references loyalty.members,host uuid references loyalty.members not null,
 version int references loyalty.program,created timestamptz default clock_timestamp(),
 state text default 'pending' check(state in ('pending','qualified','expired','rejected','reversed','review')),check(host<>guest));
create table loyalty.decisions(guest uuid,at_time timestamptz default clock_timestamp(),status text,reason text);
create function loyalty.audit_invite() returns trigger language plpgsql as $$
begin
 insert into loyalty.decisions(guest,status,reason) values(new.guest,new.state,case new.state when 'expired' then 'Qualification period ended' when 'qualified' then 'Verified distinct days' else 'Operator review or attribution' end);
 return new;
end$$;
create trigger audit_invite after insert or update of state on loyalty.invites for each row execute function loyalty.audit_invite();
create index invite_velocity on loyalty.invites(host,created);
-- Hold bursts for human review. Shared networks alone never disqualify a household.
create function loyalty.screen() returns trigger language plpgsql as $$
begin
 perform pg_advisory_xact_lock(hashtext(new.host::text));
 if (select count(*) from loyalty.invites where host=new.host and created>clock_timestamp()-interval '1 hour')>=20
 then new.state='review';end if;
 return new;
end$$;
create trigger screen_invite before insert on loyalty.invites for each row execute function loyalty.screen();
create table loyalty.velocity(member uuid primary key,started timestamptz,hits int);
create table loyalty.ledger (
 event text primary key,member uuid not null,guest uuid not null,version int not null references loyalty.program,
 coins int check(coins in (10,-10)),cents int not null,recorded timestamptz default clock_timestamp(),reason text not null,
 unique(guest,coins));
create function loyalty.immutable() returns trigger language plpgsql as $$begin raise exception 'Append only';end$$;
create trigger preserve_ledger before update or delete on loyalty.ledger for each row execute function loyalty.immutable();
create table loyalty.outbox(event text primary key,recipient uuid,kind text,optional boolean default false,
 status text default 'queued',attempts int default 0,created timestamptz default now());
create table loyalty.activity(member uuid,fixture text,at_time timestamptz,primary key(member,fixture));
create table loyalty.measurements(measured timestamptz primary key,active bigint);
create table loyalty.milestone(id boolean primary key check(id),measured timestamptz references loyalty.measurements);
create table loyalty.seasons(year int, member uuid,points bigint,primary key(year,member));
create trigger preserve_season before update or delete on loyalty.seasons for each row execute function loyalty.immutable();
create table loyalty.final_referrals(member uuid primary key,successful bigint,reviewer text,closed timestamptz default now());
create table loyalty.catalogue(id uuid primary key default gen_random_uuid(),title text,eligibility text,terms text,
 starts timestamptz,ends timestamptz,recurrence interval,quantity int check(quantity>0),funded boolean default false,
 approved_by text,paused boolean default true,fulfilment text,check(ends>starts));
create table loyalty.grants(id uuid references loyalty.catalogue,member uuid,reason text,approved_by text,fulfilled timestamptz,primary key(id,member));
create table loyalty.claims(id uuid primary key,batch uuid,member uuid,status text check(status in ('pending','under-review','available','paid','reversed')),evidence text);
-- Attribution only at account creation. A pre-existing host cannot be a descendant.
create function loyalty.joined() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into loyalty.members(member) values(new.id) on conflict do nothing;
 insert into loyalty.invites(guest,host,version)
 select new.id,m.member,p.version from loyalty.members m cross join (select * from loyalty.program where effective<=now() order by effective desc limit 1)p
 where m.code::text=new.raw_user_meta_data->>'referral' and m.member<>new.id and m.joined<clock_timestamp()
 and p.enabled and now()>=p.launch and now()<p.launch+interval '12 months' on conflict do nothing;
 return new;
end$$;
insert into loyalty.members(member) select id from auth.users;
create trigger referral_signup after insert on auth.users for each row execute function loyalty.joined();
create function loyalty.activity_log() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid()=new.user_id then
 insert into loyalty.velocity as v values(new.user_id,clock_timestamp(),1)
 on conflict(member) do update set
 hits=case when v.started<=excluded.started-interval '1 minute' then 1 else v.hits+1 end,
 started=case when v.started<=excluded.started-interval '1 minute' then excluded.started else v.started end;
 if exists(select from loyalty.velocity where member=new.user_id and hits>60) then raise exception 'Try again later';end if;
 end if;
 insert into loyalty.activity values(new.user_id,new.fixture_id,new.submitted_at)
 on conflict(member,fixture) do update set at_time=excluded.at_time;
 return new;
end$$;
create trigger pick_activity after insert or update of home_score,away_score on public.predictions for each row execute function loyalty.activity_log();
-- Approval flags are supplied by a trusted verification and identity review process.
create view loyalty.valid as select * from loyalty.members where verified and onboarded and cleared and person is not null and exists(select from auth.users where id=member);
-- Count the last accepted submission per fixture only after its deadline.
create table loyalty.excluded(member uuid,fixture text,reason text not null,primary key(member,fixture));
create function loyalty.days_played(who uuid,started timestamptz,days int,stamp timestamptz)
returns int language sql stable as $$
 select count(distinct (a.at_time at time zone 'UTC')::date)::int
 from loyalty.activity a join public.predictions b on b.user_id=a.member and b.fixture_id=a.fixture and b.submitted_at=a.at_time
 join public.fixtures f on f.id=a.fixture
 where a.member=who and a.at_time>=started and a.at_time<f.kickoff_at and f.kickoff_at<=stamp
 and f.kickoff_at<started+days*interval '24 hours' and f.league='Premier League' and f.season is not null
 and f.status in ('scheduled','live','finished')
 and not exists(select from loyalty.excluded x where x.member=who and x.fixture=f.id)
$$;
create function loyalty.run() returns void language plpgsql as $$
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
 join public.fixtures f on f.id=a.fixture where a.at_time>stamp-interval '30 days' and a.at_time<=stamp and a.at_time<f.kickoff_at
 and f.league='Premier League' and f.season is not null and f.status in ('scheduled','live','finished')
 and exists(select from public.predictions b where b.user_id=a.member and b.fixture_id=a.fixture and b.submitted_at=a.at_time)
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
create table loyalty.closure(singleton boolean primary key check(singleton),reviewed_by text,closed_at timestamptz default now());
create function loyalty.close_campaign(reviewer text) returns void language plpgsql as $$
begin
 perform pg_advisory_xact_lock(3292026);
 if nullif(trim(reviewer),'') is null or not exists(select from loyalty.program where launch+interval '12 months'<=now())
 or exists(select from loyalty.closure) or exists(select from loyalty.invites where state in ('pending','review'))
 then raise exception 'Review required or already closed';end if;
 insert into loyalty.closure(singleton,reviewed_by) values(true,reviewer);
 insert into loyalty.final_referrals(member,successful,reviewer)
 select host,count(*),reviewer from loyalty.invites i join loyalty.valid h on h.member=i.host join loyalty.valid g on g.member=i.guest
 where state='qualified' group by host;
end$$;
create function loyalty.freeze(y int) returns void language plpgsql as $$
declare label text:=y||'/'||right((y+1)::text,2);
begin
 if exists(select from loyalty.seasons where year=y) or
 (select count(*) from public.fixtures where league='Premier League' and season=label and status='finished' and kickoff_at<=now())<>380
 then raise exception 'Already frozen or incomplete';end if;
 insert into loyalty.seasons select y,p.user_id,sum(p.points) from public.predictions p join public.fixtures f on f.id=p.fixture_id
 where f.season=label and f.league='Premier League' and f.status='finished' and p.submitted_at<f.kickoff_at group by p.user_id;
end$$;
create function public.honours(y int,span int) returns table(place bigint,fan text,score bigint,breakdown bigint[],mine boolean)
language sql security definer set search_path='' as $$
 with totals as (select member,sum(points)::bigint pts,array_agg(points order by year) parts from loyalty.seasons
 where span in (1,2,5) and year between y-span+1 and y group by member having count(*)=span)
 select rank() over(order by pts desc),'Fan '||left(md5(member::text||y::text),10),pts,parts,coalesce(member=auth.uid(),false) from totals order by 1,2
$$;
create function public.invite_info() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('code',m.code,'opt',m.opt_in,
 'program',(select jsonb_build_object('launch',launch,'ends',launch+interval '12 months','enabled',enabled,'terms',terms,'rate',cents_per_ten,'version',version) from loyalty.program where effective<=now() order by effective desc limit 1),
 'growth',(select to_jsonb(t) from (select * from loyalty.measurements order by measured desc limit 1)t),
 'history',(select jsonb_agg(jsonb_build_object('date',i.created,'status',i.state,'version',i.version,'coins',coalesce(l.coins,0),'cents',coalesce(l.cents,0)) order by i.created desc)
 from loyalty.invites i left join (select guest,sum(coins) coins,sum(cents) cents from loyalty.ledger group by guest) l using(guest) where i.host=m.member),
 'top',(select jsonb_agg(to_jsonb(t) order by pos,fan) from (
 select rank() over(order by successful desc) pos, 'Fan '||left(md5('invite'||member::text),10) fan,successful from (
 select member,successful from loyalty.final_referrals union all select host,count(*) from loyalty.invites join loyalty.valid on member=host
 where state='qualified' and not exists(select from loyalty.final_referrals) group by host)q)t where pos<=10))
 from loyalty.members m where m.member=auth.uid()
$$;
create function public.invite_opt(consent boolean) returns void language sql security definer set search_path='' as $$
 update loyalty.members set opt_in=consent where member=auth.uid()
$$;
revoke all on function public.invite_info(),public.invite_opt(boolean) from public,anon;
grant execute on function public.invite_info(),public.invite_opt(boolean) to authenticated;
do $$declare t text;begin for t in select tablename from pg_tables where schemaname='loyalty' loop
 execute format('alter table loyalty.%I enable row level security',t); end loop;end$$;
commit;
