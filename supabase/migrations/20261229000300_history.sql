begin;
-- Keep only the public aggregate. A changed deadline invalidates the snapshot.
create table loyalty.consensus(fixture text primary key references public.fixtures on delete cascade,
 cutoff timestamptz not null, summary jsonb not null);
alter table loyalty.consensus enable row level security;
alter function public.community_pick(text) rename to calculate_pick;
revoke all on function public.calculate_pick(text) from public,anon,authenticated;
create function public.community_pick(game text) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare deadline timestamptz; result jsonb;
begin
 select coalesce(prediction_deadline,kickoff_at) into deadline from public.fixtures where id=game and league='Premier League'
 and season is not null and status in ('scheduled','live','finished') for share;
 if not found or clock_timestamp()<deadline then return null;end if;
 select summary into result from loyalty.consensus where fixture=game and cutoff=deadline;
 if found then return result;end if;
 insert into loyalty.consensus values(game,deadline,public.calculate_pick(game))
 on conflict(fixture) do nothing;
 return (select summary from loyalty.consensus where fixture=game and cutoff=deadline);
end$$;
revoke all on function public.community_pick(text) from public;
grant execute on function public.community_pick(text) to anon,authenticated;
create function loyalty.before_removal() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform public.community_pick(old.fixture_id);
 return old;
end$$;
create trigger preserve_consensus before delete on public.predictions for each row execute function loyalty.before_removal();
create function loyalty.rescheduled() returns trigger language plpgsql security definer set search_path='' as $$
begin
 delete from loyalty.consensus where fixture=new.id;
 return new;
end$$;
create trigger reset_consensus after update of kickoff_at,prediction_deadline on public.fixtures for each row
 when(coalesce(old.prediction_deadline,old.kickoff_at) is distinct from coalesce(new.prediction_deadline,new.kickoff_at)) execute function loyalty.rescheduled();

-- Reversal entries must offset the original rate even after subsequent changes.
create function loyalty.reconcile() returns trigger language plpgsql as $$
begin
 if new.coins is null or (new.coins=10 and not exists(
 select from loyalty.invites i join loyalty.program p using(version)
 where i.guest=new.guest and i.host=new.member and i.version=new.version
 and i.state='qualified' and new.cents=p.cents_per_ten))
 or (new.coins=-10 and not exists(select from loyalty.ledger l where l.member=new.member
 and l.guest=new.guest and l.version=new.version and l.coins=10 and l.cents=-new.cents))
 then raise exception 'Unbalanced entry';end if;
 if new.coins=-10 then update loyalty.invites set state='reversed' where guest=new.guest;end if;
 return new;
end$$;
create trigger check_credit before insert on loyalty.ledger for each row execute function loyalty.reconcile();
create trigger keep_rate before update of cents_per_ten,terms,effective,version,required_days,window_days on loyalty.program for each row execute function loyalty.immutable();
commit;
