import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

// Unlike the upgrade suite, install every migration before adding any users.
// No grants are relaxed for these release checks.
const db = new PGlite();
const exec = (sql) => db.exec(sql);
const one = async (sql) => (await db.query(sql)).rows[0];
const a = crypto.randomUUID(),
  b = crypto.randomUUID();
try {
  await exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
 grant usage on schema auth to authenticated,anon;`);
  const files = readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const f of ["schema.sql", ...files.map((f) => "migrations/" + f)])
    await exec(readFileSync("supabase/" + f, "utf8"));
  assert.equal(
    (
      await db.query(
        "select tablename from pg_tables where schemaname in ('public','loyalty','companion') and not rowsecurity",
      )
    ).rows.length,
    0,
  );
  await exec(`insert into auth.users values('${a}','a@example.invalid','{}'),('${b}','b@example.invalid','{}');
 set role authenticated;set "request.jwt.claim.sub"='${a}'`);
  const rewards = async () => (await one("select my_rewards() r")).r;
  const account = await rewards();
  assert.equal(account.code, null);
  assert.equal(account.active, false);
  assert.equal(account.balance, 0);
  for (const call of [
    "create_referral()",
    "public.circle('read','','')",
    "pool_action('list')",
    "loyalty.run()",
    "loyalty.award_champion()",
  ])
    await assert.rejects(exec("select " + call), /unavailable|permission/);
  await exec(`reset role;update loyalty.members set person=gen_random_uuid(),verified=true,onboarded=true,cleared=true;
 insert into loyalty.program(version,launch,effective,terms,approved_by,enabled,legal,funded,abuse_review)
 values(1,now()-interval '1 day',now(),'test','test',true,true,true,true);`);
  await assert.rejects(
    exec(
      `insert into loyalty.invites(guest,host,version) values('${a}','${a}',1)`,
    ),
    /check constraint/,
  );
  await assert.rejects(
    exec(
      `update loyalty.members set person=(select person from loyalty.members where member='${a}') where member='${b}'`,
    ),
    /duplicate/,
  );
  await exec(
    "insert into loyalty.measurements values(now(),49999);set role authenticated",
  );
  // PGlite serializes this concurrent client burst. Independent backend locks
  // still need a two-session PostgreSQL rehearsal before activating rewards.
  const links = await Promise.all(
    Array.from({ length: 8 }, () => one("select create_referral() code")),
  );
  assert.equal(new Set(links.map((x) => x.code)).size, 1);
  assert.ok(links[0].code);
  await exec(`reset role;insert into loyalty.measurements values(now(),50000),(now()+interval '1 second',49999);
 set role authenticated;set "request.jwt.claim.sub"='${b}'`);
  const blocked = await Promise.allSettled(
    Array.from({ length: 8 }, () => one("select create_referral() code")),
  );
  assert(
    blocked.every(
      (r) => r.status === "rejected" && /unavailable/.test(r.reason.message),
    ),
  );
  assert.equal((await rewards()).code, null);
  await exec(`set "request.jwt.claim.sub"='${a}'`);
  assert.equal((await rewards()).code, links[0].code);
  console.log(
    files.length,
    "migrations, fresh RLS, inactive defaults, self and duplicate denial, referral bursts and sticky cutoff passed",
  );
} catch (error) {
  console.error(error.message.slice(0, 160));
  process.exitCode = 1;
} finally {
  await db.close();
}
