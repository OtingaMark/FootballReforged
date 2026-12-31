begin;
-- The client supplies expectations only. The existing triggers still decide
-- the timestamp, admission and lock under the fixture row lock.
create function public.save_checked_pick(game text,h int,a int,expected_kickoff timestamptz,competitive boolean)
returns void language plpgsql security invoker set search_path=pg_catalog as $$
begin
  perform public.save_pick(game,h,a);
  -- A mismatch rolls back the whole insert/edit, including activity triggers.
  if not exists (
    select from public.predictions p join public.fixtures f on f.id=p.fixture_id
    where p.user_id=auth.uid() and p.fixture_id=game
      and f.kickoff_at=expected_kickoff and p.second_half_entry=competitive
  ) then raise exception 'Fixture or competition changed. Refresh before saving.';
  end if;
end $$;
revoke execute on function public.save_checked_pick(text,int,int,timestamptz,boolean) from public,anon;
grant execute on function public.save_checked_pick(text,int,int,timestamptz,boolean) to authenticated;
commit;
