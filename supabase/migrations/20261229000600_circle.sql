begin;
create table companion.fans(
 member uuid primary key references auth.users on delete cascade,handle text unique check(handle ~ '^[a-z][a-z0-9_]{3,19}$'),
 sharing boolean default false,alerts text[] default '{}',zone text default 'Africa/Nairobi',quiet int default 22,wake int default 7,
 suspended boolean default false);
create table companion.links(sender uuid references companion.fans on delete cascade,recipient uuid references companion.fans on delete cascade,
 accepted boolean default false,primary key(sender,recipient),check(sender<>recipient));
create unique index one_pair on companion.links(least(sender,recipient),greatest(sender,recipient));
create index incoming on companion.links(recipient);
create table companion.blocks(actor uuid references companion.fans on delete cascade,target uuid references companion.fans on delete cascade,primary key(actor,target));
create table companion.reports(actor uuid references companion.fans on delete cascade,target uuid references companion.fans on delete cascade,
 reason text check(length(reason) between 3 and 240),reported timestamptz default now(),resolved boolean default false,primary key(actor,target));
create table companion.alerts(member uuid references companion.fans on delete cascade,event text,category text,body text,
 stamp timestamptz default clock_timestamp(),seen boolean default false,primary key(member,event));
create index recent_alerts on companion.alerts(member,stamp desc);
create table companion.quests(sender uuid references companion.fans on delete cascade,recipient uuid references companion.fans on delete cascade,
 week date,accepted boolean default false,primary key(sender,recipient,week));
alter table companion.quests enable row level security;
alter table companion.alerts enable row level security;
alter table companion.blocks enable row level security;
alter table companion.reports enable row level security;
alter table companion.links enable row level security;
alter table companion.fans enable row level security;
create function companion.notify(who uuid,k text,c text,msg text) returns void language sql as $$
 insert into companion.alerts(member,event,category,body)
 select member,k,c,msg from companion.fans where member=who and c=any(alerts) and not suspended
 and (quiet=wake or (quiet<wake and extract(hour from now() at time zone zone) not between quiet and wake-1)
 or (quiet>wake and extract(hour from now() at time zone zone) between wake and quiet-1))
 on conflict do nothing
$$;
-- Operator-only reminder sweep. Quiet hours suppress delivery, never generate catch-up spam.
create function companion.sweep() returns void language plpgsql as $$
declare x record;
begin
 delete from companion.alerts where stamp<now()-interval '30 days';
 for x in select distinct a.member,f.id,f.home_team,f.away_team from public.follows a join public.fixtures f
 on a.entity='PL' and f.league='Premier League'
 where f.status='scheduled' and coalesce(f.prediction_deadline,f.kickoff_at)>now() and coalesce(f.prediction_deadline,f.kickoff_at)<=now()+interval '1 hour'
 and not exists(select from public.predictions p where p.fixture_id=f.id and p.user_id=a.member)
 loop perform companion.notify(x.member,'deadline-'||x.id,'picks',x.home_team||' v '||x.away_team||' closes within the hour');end loop;
 for x in select p.user_id,p.points,f.id,f.home_team,f.away_team from public.predictions p join public.fixtures f on f.id=p.fixture_id
 where f.status='finished' and f.kickoff_at>now()-interval '24 hours' and p.submitted_at<coalesce(f.prediction_deadline,f.kickoff_at)
 loop perform companion.notify(x.user_id,'result-'||x.id||'-'||x.points,'picks',x.home_team||' v '||x.away_team||' · '||x.points||' pts');end loop;
end$$;
create function companion.goal(who uuid,w date) returns boolean language sql stable as $$
 select exists(select from public.predictions p join public.fixtures f on f.id=p.fixture_id where p.user_id=who
 and f.status='finished' and f.league='Premier League' and p.submitted_at<coalesce(f.prediction_deadline,f.kickoff_at)
 and (f.kickoff_at at time zone 'UTC')::date between w and w+6)
$$;
create function public.circle(op text,fan text default '',detail text default '') returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare me uuid:=auth.uid();other uuid;mine companion.fans;w date:=date_trunc('week',now() at time zone 'UTC')::date; opts jsonb; invited uuid;
begin
 if me is null then raise exception 'Sign in';end if;
 insert into companion.fans(member) values(me) on conflict do nothing;
 select * into mine from companion.fans where member=me;
 if mine.suspended then return '{"error":"Account restricted"}';end if;
 fan=lower(trim(fan));
 if op='read' then
 return jsonb_build_object('handle',mine.handle,'sharing',mine.sharing,'alerts',mine.alerts,'quiet',mine.quiet,'wake',mine.wake,'week',w,'goal',companion.goal(me,w),
 'season',(select jsonb_agg(to_jsonb(t) order by round_start desc) from (
 select f.round_start,count(*) submitted,count(*) filter(where f.status='finished') settled,
 count(*) filter(where f.status='finished' and (b.home_score,b.away_score)=(f.home_score,f.away_score)) exacts,
 count(*) filter(where f.status='finished' and sign(b.home_score-b.away_score)=sign(f.home_score-f.away_score)) outcomes,
 coalesce(sum(b.points) filter(where f.status='finished'),0) points
 from public.predictions b join public.fixtures f on f.id=b.fixture_id
 where b.user_id=me and f.league='Premier League' and f.season='2026/27' and b.submitted_at<coalesce(f.prediction_deadline,f.kickoff_at)
 group by f.round_start order by f.round_start desc limit 50)t),
 'links',(select jsonb_agg(to_jsonb(t)) from (select f.handle,l.accepted,l.sender=me outgoing,
 case when l.accepted and f.sharing then companion.goal(f.member,w) end goal,
 q.accepted together,q.sender=me proposed
 from companion.links l join companion.fans f on f.member=case when l.sender=me then l.recipient else l.sender end
 left join companion.quests q on q.week=w and (q.sender,q.recipient) in ((me,f.member),(f.member,me))
 where me in (l.sender,l.recipient) and not f.suspended order by f.handle limit 100)t),
 'inbox',(select jsonb_agg(to_jsonb(t)) from (select category,body,stamp,seen from companion.alerts where member=me and stamp>now()-interval '30 days' order by stamp desc limit 50)t));
 elsif op='preferences' then
 opts=detail::jsonb;
 if not exists(select from pg_timezone_names where name=opts->>'zone') or (opts->>'quiet')::int not between 0 and 23 or (opts->>'wake')::int not between 0 and 23 then raise exception 'Invalid settings';end if;
 update companion.fans set sharing=coalesce((opts->>'sharing')::boolean,false),zone=opts->>'zone',quiet=(opts->>'quiet')::int,wake=(opts->>'wake')::int,
 alerts=array(select distinct v from jsonb_array_elements_text(opts->'alerts') v where v in ('friends','picks','pools')) where member=me;
 elsif op='seen' then update companion.alerts set seen=true where member=me;
 else
 if not companion.allowed('social',12) then return '{"error":"Try again in a minute"}';end if;
 if op='handle' then
 if mine.handle is not null or fan !~ '^[a-z][a-z0-9_]{3,19}$' or fan ~ '(admin|support|official|reforged|moderator|staff)' then return '{"error":"Choose another handle"}';end if;
 update companion.fans set handle=fan where member=me and handle is null;
 return '{"ok":true}';
 end if;
 select member into other from companion.fans where handle=fan and member<>me and not suspended;
 if other is null or mine.handle is null then return '{"error":"Handle unavailable"}';end if;
 perform pg_advisory_xact_lock(hashtext(least(me,other)::text||greatest(me,other)::text));
 if exists(select from companion.blocks where (actor,target) in ((me,other),(other,me))) then return '{"error":"Handle unavailable"}';end if;
 if op='find' then return jsonb_build_object('found',fan);
 elsif op='request' then
 insert into companion.links values(me,other,false) on conflict do nothing;
 if found then perform companion.notify(other,'friend-'||mine.handle,'friends','Request from @'||mine.handle);end if;
 elsif op='accept' then update companion.links set accepted=true where sender=other and recipient=me;
 elsif op in ('block','remove') then
 delete from companion.links where (sender,recipient) in ((me,other),(other,me));
 delete from companion.quests where (sender,recipient) in ((me,other),(other,me));
 if op='block' then insert into companion.blocks values(me,other);end if;
 elsif op='report' then insert into companion.reports(actor,target,reason) values(me,other,trim(detail)) on conflict do nothing;
 elsif exists(select from companion.links where accepted and (sender,recipient) in ((me,other),(other,me))) then
 if op='challenge' then
 if not exists(select from companion.quests where week=w and sender=other and recipient=me) then
 insert into companion.quests values(me,other,w,false) on conflict do nothing;
 perform companion.notify(other,'quest-'||mine.handle||w,'friends','Weekly goal from @'||mine.handle);
 end if;
 elsif op='play' then update companion.quests set accepted=true where sender=other and recipient=me and week=w;
 elsif op='invite' then
 select code into invited from companion.pools where owner_id=me and id=detail::uuid and not closed and expires>now();
 if invited is null or not exists(select from companion.fans where member=other and 'pools'=any(alerts)) then return '{"error":"Invite unavailable or alerts off"}';end if;
 perform companion.notify(other,'pool-'||invited,'pools','Pool invite from @'||mine.handle||' · '||invited);
 else return '{"error":"Unknown action"}';end if;
 else return '{"error":"Connection required"}';end if;
 end if;
 return '{"ok":true}';
exception when unique_violation then return '{"error":"Handle unavailable"}';
end$$;
revoke all on function public.circle from public,anon;
grant execute on function public.circle to authenticated;
commit;
