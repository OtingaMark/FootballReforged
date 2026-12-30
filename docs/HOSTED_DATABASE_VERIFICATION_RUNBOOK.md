# Hosted database verification • HOLD

No hosted inspection has been performed. This is a plan for a separately authorised, read-only operator session. Never use a browser key as an operator credential. Keep results in an access-controlled evidence folder outside Git. Share only redacted counts, findings and decisions. Do not export identities, SQL bodies, secrets, connection details, user records, link codes or tokens into a ticket.

## Identify before connecting

1. Obtain written scope naming project, read-only queries, time window, operator and evidence custodian. The production candidate reference in the launch checklist and local production-mode Vite configuration is uvfycracuhucnicfmhbe. Treat it as production. Verify the account, organisation, region and ref against the owner’s dashboard and the intended Netlify site footballreforged.netlify.app. Database name alone cannot distinguish projects. Stop on mismatch.
2. Record separate staging identity and isolation approval. None is verified. Local PGlite has synthetic roles and Auth tables. Neither an unlabelled URL nor a preview build establishes isolation.
3. Inspect Netlify environment scopes for production, previews and branches by name only. Compare VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY pairing, VITE_PREDICTOR_ENABLED, VITE_ACCOUNT_FOLLOWS, server-only FOOTBALL_DATA_TOKEN, function permissions, redirects, cache headers and deploy SHA. Check Edge function inventory, JWT verification, scheduled jobs, hooks, vault references, delivery workers and logs for redaction. Keep reward mail offline. Check API exposed schemas, trusted origins and private storage policies. Follow the [Auth runbook](AUTHENTICATION_VERIFICATION_RUNBOOK.md) for email, Site URL, redirects, verification and recovery.
4. Use an approved read-only connection in the provider console. Keep the default role, no impersonation. Run each block independently on a consistent snapshot or record time drift. Stop on missing access or unexpected state. Missing catalogue visibility is unknown, never a pass. Inspect counts on a restored copy if load or privacy is a concern. Do not call application RPCs during inspection. Even community_pick can persist a snapshot.

## READ-ONLY • identity and schema

```sql
begin transaction isolation level repeatable read read only;
select current_database(), current_user, session_user, current_setting('server_version'),
       current_setting('transaction_read_only'), current_setting('session_replication_role');
select extname, extversion from pg_extension order by 1;
select to_regclass('supabase_migrations.schema_migrations') as history,
       to_regclass('storage.buckets') as buckets;
select n.nspname,c.relname,c.relkind,c.relowner::regrole,c.relrowsecurity,
       c.relforcerowsecurity,c.reloptions,c.reltuples::bigint as estimated_rows
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','loyalty','companion','storage','auth')
and c.relkind in ('r','p','v','m','S') order by 1,2;
select table_schema,table_name,column_name,data_type,is_nullable,is_generated
from information_schema.columns where table_schema in ('public','loyalty','companion')
order by 1,2,ordinal_position;
select conrelid::regclass,conname,contype,convalidated,pg_get_constraintdef(oid)
from pg_constraint where connamespace in
(select oid from pg_namespace where nspname in ('public','loyalty','companion'));
select indrelid::regclass,indexrelid::regclass,indisvalid,indisunique
from pg_index where indrelid in (select oid from pg_class where relnamespace in
(select oid from pg_namespace where nspname in ('public','loyalty','companion')));
select tgrelid::regclass,tgname,tgenabled,tgfoid::regprocedure
from pg_trigger where not tgisinternal order by 1,2;
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_policies where schemaname in ('public','loyalty','companion','storage');
rollback;
```

Read definitions privately. Compare indexes, view definitions (pg_get_viewdef), column defaults, constraints and trigger definitions (pg_get_triggerdef) to the restored baseline. Check trigger enablement for ordinary sessions, replication settings, extension versions and invalid indexes. Confirm no exposed private schemas or owner-executed views leaking underlying rows.

## READ-ONLY • direct and effective access

```sql
begin transaction read only;
select rolname,rolsuper,rolbypassrls,rolinherit,rolcanlogin,rolcreaterole,rolcreatedb,rolreplication from pg_roles;
select member::regrole,roleid::regrole,admin_option from pg_auth_members;
select u.rolname,r.rolname as reachable,r.rolsuper,r.rolbypassrls,
       pg_has_role(u.oid,r.oid,'USAGE') as immediately_inherited
from pg_roles u cross join pg_roles r where u.oid<>r.oid and pg_has_role(u.oid,r.oid,'MEMBER');
select defaclrole::regrole,defaclnamespace,defaclobjtype,defaclacl from pg_default_acl;
select nspname,nspowner::regrole,nspacl from pg_namespace
where nspname in ('public','loyalty','companion','auth','storage');
select r.rolname,n.nspname,has_schema_privilege(r.oid,n.oid,'USAGE') as usage,
       has_schema_privilege(r.oid,n.oid,'CREATE') as can_create
from pg_roles r cross join pg_namespace n where n.nspname in ('public','loyalty','companion');
select c.oid::regclass,c.relacl,a.attname,a.attacl
from pg_class c join pg_namespace n on n.oid=c.relnamespace
left join pg_attribute a on a.attrelid=c.oid and a.attacl is not null
where n.nspname in ('public','loyalty','companion') and c.relkind in ('r','p','v','m','S');
select r.rolname,c.oid::regclass,x.privilege
from pg_roles r cross join pg_class c join pg_namespace n on n.oid=c.relnamespace
cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','TRIGGER','REFERENCES']) x(privilege)
where n.nspname in ('public','loyalty','companion') and c.relkind in ('r','p','v','m')
and has_table_privilege(r.oid,c.oid,x.privilege);
select r.rolname,c.oid::regclass,a.attname,x.privilege
from pg_roles r cross join pg_class c join pg_namespace n on n.oid=c.relnamespace
join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
cross join unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) x(privilege)
where n.nspname in ('public','loyalty','companion') and c.relkind in ('r','p','v')
and has_column_privilege(r.oid,c.oid,a.attnum,x.privilege)
and not has_table_privilege(r.oid,c.oid,x.privilege);
select p.oid::regprocedure,p.proowner::regrole,p.prosecdef,
       array(select v from unnest(p.proconfig) v where v like 'search_path=%') as fixed_path,
       coalesce(p.proacl,acldefault('f',p.proowner)) as acl,
       array(select rolname from pg_roles r where has_function_privilege(r.oid,p.oid,'EXECUTE')) as executors
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','loyalty','companion') or p.prosecdef order by 1;
rollback;
```

ACL entries with an empty grantee denote PUBLIC. Null ACLs imply object defaults, including routine execution by PUBLIC unless revoked. Review membership chains and role switching separately, including SET and INHERIT options where supported. Compare owner and schema privileges with effective grants, column exceptions, policies and view execution context. Owners can change grants and usually bypass RLS. Superusers and BYPASSRLS require separate scrutiny even with explicit revokes. Verify service_role, authenticator, migration runner, Auth admin, scheduled workers and every role able to assume them. Escalate unknown owners or privilege paths. Inspect pg_get_functiondef for each application routine privately, including overloads. Never copy arbitrary source or configuration values to a shared log.

## READ-ONLY • optional aggregates

Check every referenced relation and column first. Run only present statements independently under read-only transactions. Skip unavailable versions and record missing migrations. RLS can suppress rows. Reconcile with an approved aggregate-capable operator before concluding anything is empty.

```sql
begin transaction read only;
select version from supabase_migrations.schema_migrations order by version;
select public,count(*) from storage.buckets group by public;
select count(*) from storage.objects;
select count(*) from auth.users;
select count(*) from public.profiles;
select count(*) as missing_profiles from auth.users u left join public.profiles p on p.id=u.id where p.id is null;
select status,count(*) from public.fixtures group by status;
select f.status,count(*),sum(p.points) from public.predictions p join public.fixtures f on f.id=p.fixture_id group by f.status;
select count(*),sum(p.points) from public.predictions p join loyalty.legacy_finals l on l.fixture=p.fixture_id;
select enabled,count(*) from loyalty.program group by enabled;
select count(*),count(code),count(distinct code) from loyalty.members;
select state,count(*) from loyalty.invites group by state;
select count(*),count(distinct event),sum(coins) from loyalty.ledger;
select source,count(*),sum(coins) from loyalty.frc group by source;
select state,opened is not null as has_opened,prize is not null as has_prize from loyalty.segment;
select gw,count(*),count(distinct provider_id) from loyalty.mapping group by gw order by gw;
select gw,status,count(*) from loyalty.eligible group by gw,status order by gw,status;
select count(*) from loyalty.opening_review r join loyalty.opening_manifest m using(fixtures);
select count(*) from loyalty.final_board;
select count(*),sum(coins) from loyalty.champion;
select count(*) from loyalty.cutoff;
rollback;
```

## Source findings and stop criteria

- 20261230000200 requires a scheduled segment, no enabled programme and no configured prize. It checks the runner against four routine owners and direct ACLs, including create_referral. This does not certify table ownership, inherited rights, other definer functions or roles outside the named revokes. Check all table and view owners, default grants and group memberships independently.
- Expect owner-only advance(text,text), award_champion() and run(). No client create_referral(). Require authenticated-only my_rewards() scoped to auth.uid(). second_half() intentionally exposes fixture keys, rounds, dates, state and top 50 aliases with totals plus the caller's row. Aliases are linkable pseudonyms. Confirm no private identifiers, codes, email or opponent picks. pool_action and circle must deny API users. Inspect invite_opt separately. Follows use direct owner policies. Inspect handle_new_user, joined, profile timezone and account cleanup triggers.
- Inspect save_pick, save_checked_pick and direct prediction column grants. The checked wrapper adds stale-time and eligibility rollback. Legacy writes still rely on fixture row locks, clock_timestamp, guard_prediction, early_lock and mark_entry. Verify settled points and eligibility columns cannot be written by members. Inspect settle_predictor, versioned predictor_points, community_pick and its private cache. Test every path on staging.
- Private triggers include functions without an explicit path such as loyalty.reconcile. Check qualification, writable schemas, implicit temporary lookup and each definer's call graph. Observed dynamic table setup uses fixed lists and quoted identifiers. Review any hosted deviations before approval. Check privileged writers cannot bypass review through direct state updates, disabled triggers or bulk loads. Approval snapshot equality cannot verify the provider or reviewer. Mapping and segment locks can contend in opposite order. Direct owner updates can bypass advance's finality checks. Exclusively use the reviewed transition path.
- Stop for any unexplained grant, missing role evidence, client write to ledger, unsafe definition, duplicate event, missing backup or unknown job. No DDL or DML authorised here. Follow [isolated rehearsal](STAGING_MIGRATION_REHEARSAL.md) before seeking a separate production change decision.
