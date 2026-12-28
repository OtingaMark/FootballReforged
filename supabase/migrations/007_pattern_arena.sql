-- Only the authenticated Netlify verifier has the service role. Never trust a browser score.
create table public.pattern_scores(
 season text not null check(season='arena-v1'),
 member uuid not null references auth.users(id) on delete cascade,
 alias text not null check(alias ~ '^[A-Za-z][A-Za-z0-9_]{2,15}$'),
 points integer not null check(points between 0 and 57600 and points%100=0),
 submitted timestamptz not null default now(),
 primary key(season,member)
);
alter table public.pattern_scores enable row level security;
revoke all on public.pattern_scores from public, anon, authenticated;
create unique index pattern_unique_name on public.pattern_scores(season,lower(alias));
create index pattern_order on public.pattern_scores(season,points desc,alias);

create function public.pattern_submit(player uuid, nickname text, earned integer)
returns integer language plpgsql security definer set search_path='' as $$
declare best integer;
begin
 insert into public.pattern_scores as s(season,member,alias,points)
 values('arena-v1',player,nickname,earned)
 on conflict(season,member) do update
 set points=greatest(s.points,excluded.points),alias=excluded.alias,submitted=now()
 where s.submitted<=now()-interval '5 seconds'
 returning points into best;
 if best is null then raise exception 'Retry later'; end if;
 return best;
end $$;

-- Return only safe public columns. Personal rank uses an indexed count, including outside this page.
create function public.pattern_page(player uuid, page_number integer)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('rows', coalesce((
 select jsonb_agg(to_jsonb(t) order by t.points desc,t.alias) from (
 select rank() over(order by points desc) as rank,alias,points,coalesce(member=player,false) as mine
 from public.pattern_scores where season='arena-v1'
 order by points desc,alias limit 21 offset greatest(page_number,0)::bigint*20
 ) t),'[]'::jsonb),
 'me',(select jsonb_build_object('alias',s.alias,'points',s.points,'rank',
 1+(select count(*) from public.pattern_scores b where b.season=s.season and b.points>s.points))
 from public.pattern_scores s where s.member=player and s.season='arena-v1'))
$$;
revoke all on function public.pattern_submit(uuid,text,integer), public.pattern_page(uuid,integer) from public,anon,authenticated;
grant execute on function public.pattern_submit(uuid,text,integer), public.pattern_page(uuid,integer) to service_role;
