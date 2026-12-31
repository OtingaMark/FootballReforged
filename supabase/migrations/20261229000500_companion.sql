begin;
create table public.follows(
 member uuid references auth.users on delete cascade,
 entity text check(entity ~ '^(PL|club:[A-Z]{3}|player:[0-9]{1,10})$'),
 primary key(member,entity));
alter table public.follows enable row level security;
revoke all on public.follows from public,anon,authenticated;
grant select,insert,delete on public.follows to authenticated;
create policy personal on public.follows for all to authenticated using(member=(select auth.uid())) with check(member=(select auth.uid()));

-- Pool storage is not exposed through the Data API. Security definer functions
-- check membership before selecting scores and never return account IDs.
create schema companion;
revoke all on schema companion from public,anon,authenticated;
create table companion.pools(
 id uuid primary key default gen_random_uuid(), title text not null check(length(trim(title)) between 2 and 50),
 description text not null check(length(description)<=180),owner_id uuid references auth.users on delete cascade not null,
 code uuid unique default gen_random_uuid(),expires timestamptz default now()+interval '7 days',closed boolean default false,
 league text default 'Premier League',season text default '2026/27');
create table companion.roster(
 pool uuid references companion.pools on delete cascade,member uuid references auth.users on delete cascade,
 ticket uuid unique default gen_random_uuid(),primary key(pool,member));
create index roster_member on companion.roster(member);
create table companion.limits(member uuid references auth.users on delete cascade,action text,started timestamptz,hits int,primary key(member,action));
alter table companion.pools enable row level security;
alter table companion.roster enable row level security;
alter table companion.limits enable row level security;
-- Invalid attempts return a normal response so rate counters survive.
create function companion.allowed(op text,maximum int) returns boolean language sql as $$
 insert into companion.limits as l values(auth.uid(),op,clock_timestamp(),1)
 on conflict(member,action) do update set
 hits=case when l.started<=excluded.started-interval '1 minute' then 1 else l.hits+1 end,
 started=case when l.started<=excluded.started-interval '1 minute' then excluded.started else l.started end
 returning hits<=maximum
$$;
create function public.pool_action(op text,pid uuid default null,value_text text default '',details text default '') returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid(); p companion.pools; target uuid; out_id uuid;
begin
 if me is null then raise exception 'Sign in';end if;
 if op='list' then
 return (select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (
 select x.id,x.title,x.closed from companion.pools x join companion.roster r on x.id=r.pool where r.member=me order by x.title limit 25)t);
 end if;
 if op in ('create','join') then
 perform pg_advisory_xact_lock(hashtext(me::text));
 if not companion.allowed('pool',8) or (select count(*) from companion.roster where member=me)>=25 then return '{"error":"Pool or request limit reached"}';end if;
 if op='create' then
 insert into companion.pools(title,description,owner_id) values(trim(value_text),details,me) returning id into out_id;
 else
 select id into out_id from companion.pools where code::text=trim(value_text) and expires>clock_timestamp() and not closed for update;
 if out_id is null or (select count(*) from companion.roster where pool=out_id)>=50 then return '{"error":"Invite invalid, expired or full"}';end if;
 end if;
 insert into companion.roster(pool,member) values(out_id,me) on conflict do nothing;
 return jsonb_build_object('id',out_id);
 end if;
 select * into p from companion.pools where id=pid for update;
 if not found or not exists(select from companion.roster where pool=pid and member=me) then return '{"error":"Pool unavailable"}'; end if;
 if op='view' then
 return jsonb_build_object('title',p.title,'description',p.description,'owner',p.owner_id=me,'closed',p.closed,
 'code',case when p.owner_id=me and p.expires>now() and not p.closed then p.code end,'expires',p.expires,
 'rows',(with scored as (
 select b.user_id,b.points,f.round_start from public.predictions b join public.fixtures f on f.id=b.fixture_id
 where f.league=p.league and f.season=p.season and f.status='finished' and f.kickoff_at<=now()
 and b.submitted_at<coalesce(f.prediction_deadline,f.kickoff_at)
 ), totals as (
 select r.ticket,r.member=me mine,r.member=p.owner_id captain,count(s.points) played,coalesce(sum(s.points),0) points,
 coalesce(sum(s.points) filter(where round_start<(select max(round_start) from scored)),0) prior
 from companion.roster r left join scored s on s.user_id=r.member where r.pool=pid group by r.ticket,r.member
 ), ranks as (select *,rank() over(order by points desc) pos,rank() over(order by prior desc) oldpos from totals)
 select jsonb_agg(jsonb_build_object('name','Fan '||left(ticket::text,8),'ticket',case when me=p.owner_id then ticket end,
 'mine',mine,'captain',captain,'played',played,'points',points,'rank',pos,'movement',oldpos-pos) order by pos,ticket) from ranks));
 end if;
 if op='leave' and p.owner_id<>me then delete from companion.roster where pool=pid and member=me;
 elsif p.owner_id<>me or p.closed then return '{"error":"Owner access required"}';
 elsif op='close' then update companion.pools set closed=true,code=null where id=pid;
 elsif op='renew' then update companion.pools set code=gen_random_uuid(),expires=now()+interval '7 days' where id=pid;
 elsif op='revoke' then update companion.pools set code=null where id=pid;
 elsif op in ('transfer','remove') then
 select member into target from companion.roster where pool=pid and ticket::text=value_text and member<>me;
 if target is null then return '{"error":"Member unavailable"}';end if;
 if op='transfer' then update companion.pools set owner_id=target,code=null where id=pid;
 else delete from companion.roster where pool=pid and member=target;update companion.pools set code=null where id=pid;end if;
 else return '{"error":"Action unavailable"}';end if;
 return '{"ok":true}';
end$$;
revoke all on function public.pool_action from public,anon;
grant execute on function public.pool_action to authenticated;
commit;
