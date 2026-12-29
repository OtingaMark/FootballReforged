begin;
-- Hiding navigation does not protect direct RPC calls. Keep existing records
-- intact and require a reviewed grant before reopening either feature.
revoke execute on function public.circle(text,text,text),
  public.pool_action(text,uuid,text,text) from public, anon, authenticated;
revoke all on all functions in schema companion from public, anon, authenticated;
alter function companion.allowed(text,integer) set search_path = pg_catalog;
alter function companion.notify(uuid,text,text,text) set search_path = pg_catalog;
alter function companion.goal(uuid,date) set search_path = pg_catalog;
alter function companion.sweep() set search_path = pg_catalog;
commit;
