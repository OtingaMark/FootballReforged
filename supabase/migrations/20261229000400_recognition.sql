begin;
-- Owner-run only. Make each catalogue award auditable and enforce limits under concurrency.
create function loyalty.guard_grant() returns trigger language plpgsql as $$
declare c loyalty.catalogue;
begin
 select * into c from loyalty.catalogue where id=new.id for update;
 if c.paused is not false or c.funded is not true or c.approved_by is null or c.terms is null
 or c.eligibility is null or c.fulfilment is null or new.reason is null or new.approved_by is null
 or c.quantity is null or c.starts is null or c.ends is null or now()<c.starts or now()>=c.ends
 or not exists(select from loyalty.valid where member=new.member)
 or (select count(*) from loyalty.grants where id=c.id)>=c.quantity
 then raise exception 'Reward not approved';end if;
 if c.eligibility='campaign-top-ten' and not exists(
 select from (select member,rank() over(order by successful desc) pos from loyalty.final_referrals) r
 where r.member=new.member and pos<=10) then raise exception 'Closing review required';end if;
 insert into loyalty.outbox(event,recipient,kind) values('grant-'||new.id||'-'||new.member,new.member,'privilege');
 return new;
end$$;
create trigger approved_grants before insert on loyalty.grants for each row execute function loyalty.guard_grant();
create trigger protect_grants before delete or update of member,id,reason,approved_by on loyalty.grants for each row execute function loyalty.immutable();
create function loyalty.reject_notice() returns trigger language plpgsql as $$
begin
 insert into loyalty.outbox(event,recipient,kind) values('reject-'||new.guest,new.host,'rejected') on conflict do nothing;
 return new;
end$$;
create trigger reject_notice after update of state on loyalty.invites for each row when(new.state='rejected') execute function loyalty.reject_notice();
create table loyalty.previous_top(member uuid primary key);
alter table loyalty.previous_top enable row level security;
create function loyalty.campaign_notices() returns void language plpgsql as $$
declare p loyalty.program; kind_now text;
begin
 perform pg_advisory_xact_lock(3292026);
 select * into p from loyalty.program where effective<=now() order by effective desc limit 1;
 if not found or not p.enabled or now()<p.launch then return;end if;
 kind_now=case when now()>=p.launch+interval '12 months' then 'closed'
 when now()>=p.launch+interval '12 months'-interval '7 days' then 'closing'
 when now()<p.launch+interval '7 days' then 'launch' end;
 if kind_now is not null then
 insert into loyalty.outbox(event,recipient,kind,optional)
 select kind_now||'-'||member,member,kind_now,true from loyalty.valid where opt_in on conflict do nothing;
 end if;
 if kind_now='closed' then return;end if;
 with leaders as (select host,rank() over(order by count(*) desc) pos from loyalty.invites
 join loyalty.valid on host=member where state='qualified' group by host),
 changes as (select v.member,case when l.host is null then 'top-exit' else 'top-enter' end k
 from loyalty.valid v left join loyalty.previous_top t using(member) left join leaders l on l.host=v.member and l.pos<=10
 where v.opt_in and (l.host is null)<>(t.member is null))
 insert into loyalty.outbox(event,recipient,kind,optional)
 select 'top-'||member||'-'||date_trunc('week',now() at time zone 'UTC')::date,member,k,true from changes on conflict do nothing;
 delete from loyalty.previous_top;
 insert into loyalty.previous_top select host from (select host,rank() over(order by count(*) desc) pos from loyalty.invites
 join loyalty.valid on host=member where state='qualified' group by host) r where pos<=10;
end$$;
-- Never accept a payout record in this release, including an operator insert.
alter table loyalty.claims add constraint redemption_disabled check(false);
commit;
