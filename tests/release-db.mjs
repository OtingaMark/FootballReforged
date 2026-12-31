import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

// Unlike the upgrade suite, install every migration before adding any users.
// Test release permissions before simulating any future programme configuration.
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
  // Exercise the real triggers with synthetic Auth rows and separate JWT subjects.
  assert.deepEqual((await db.query("select id from profiles")).rows, [
    { id: a },
  ]);
  await exec("update profiles set preferred_timezone='Africa/Nairobi'");
  assert.equal(
    await one(
      `update profiles set preferred_timezone='Europe/London' where id='${b}' returning id`,
    ),
    undefined,
  );
  await exec(`set "request.jwt.claim.sub"='${b}'`);
  assert.deepEqual((await db.query("select id from profiles")).rows, [
    { id: b },
  ]);
  await exec(`set "request.jwt.claim.sub"='${a}'`);
  assert.equal(
    (await one("select preferred_timezone from profiles")).preferred_timezone,
    "Africa/Nairobi",
  );
  const rewards = async () => (await one("select my_rewards() r")).r;
  const account = await rewards();
  assert.equal(account.code, null);
  assert.equal(account.active, false);
  assert.equal(account.balance, 0);
  for (const call of [
    "create_referral()",
    "loyalty.advance('open','spoof')",
    "public.circle('read','','')",
    "pool_action('list')",
    "loyalty.run()",
    "loyalty.award_champion()",
  ])
    await assert.rejects(exec("select " + call), /unavailable|permission/);
  await exec("reset role");
  for (const role of ["anon", "authenticated", "service_role"]) {
    for (const fn of [
      "loyalty.advance(text,text)",
      "loyalty.run()",
      "loyalty.award_champion()",
      "public.create_referral()",
      "public.my_rewards()",
      "public.second_half()",
    ]) {
      const allowed =
        fn === "public.my_rewards()"
          ? role === "authenticated"
          : fn === "public.second_half()" && role !== "service_role";
      assert.equal(
        (
          await one(
            `select has_function_privilege('${role}','${fn}','EXECUTE') ok`,
          )
        ).ok,
        allowed,
        role + fn,
      );
    }
    await exec("set role " + role);
    for (const table of [
      "segment",
      "mapping",
      "opening_review",
      "final_board",
      "champion",
      "ledger",
      "program",
    ]) {
      for (const op of ["select * from", "delete from", "insert into"]) {
        await assert.rejects(
          exec(
            op +
              " loyalty." +
              table +
              (op === "insert into" ? " default values" : ""),
          ),
          /permission/,
        );
      }
    }
    for (const sql of [
      "update loyalty.segment set state='open',opened=now()",
      "update loyalty.ledger set coins=100",
      "update loyalty.champion set coins=100",
      "update loyalty.final_board set points=100",
      "select loyalty.advance('open','spoof')",
      "select loyalty.award_champion()",
      "select loyalty.run()",
    ])
      await assert.rejects(exec(sql), /permission/);
    await exec("reset role");
  }
  await assert.rejects(
    exec("update loyalty.segment set prize=7"),
    /champion_release_hold/,
  );
  await assert.rejects(
    exec(`insert into loyalty.program(version,launch,effective,terms,approved_by,enabled,legal,funded,abuse_review)
 values(1,now(),now(),'test','test',true,true,true,true)`),
    /referral_release_hold/,
  );
  await exec(`insert into fixtures(id,league,season,round_start,home_team,away_team,kickoff_at)
 select 'r-'||n,'Premier League','2026/27','2027-01-05','A','B',now()+interval '1 day' from generate_series(1,190)n;
 insert into loyalty.mapping select 'r-'||n,n::text,20+(n-1)/10,'evidence' from generate_series(1,189)n`);
  const open = () => exec("select loyalty.advance('open','reviewer')");
  await assert.rejects(open(), /Verify/);
  await exec("insert into loyalty.mapping values('r-190','190',38,'evidence')");
  await assert.rejects(open(), /approval/);
  await assert.rejects(
    exec("update loyalty.segment set state='open',opened=now()"),
    /approval/,
  );
  await exec(`insert into loyalty.opening_review(decision,fixtures) select 'synthetic',fixtures from loyalty.opening_manifest;
 update loyalty.mapping set evidence='changed' where fixture='r-1'`);
  await assert.rejects(open(), /approval/);
  await exec(
    "update loyalty.mapping set evidence='evidence' where fixture='r-1'",
  );
  await open();
  await assert.rejects(exec("delete from loyalty.mapping"), /frozen/);
  await assert.rejects(
    exec("select loyalty.advance('complete','test')"),
    /transition/,
  );
  await exec("set role anon");
  const board = (await one("select public.second_half() r")).r;
  assert.deepEqual(Object.keys(board).sort(), [
    "fixtures",
    "opened",
    "rows",
    "start",
    "state",
  ]);
  assert.equal(board.state, "open");
  assert.equal(board.rows, null);
  assert.equal(Object.keys(board.fixtures).length, 190);
  assert.equal(board.fixtures["r-190"], 38);
  await exec("reset role");
  assert.equal((await one("select count(*) n from loyalty.champion")).n, 0);
  // Only this disposable in-memory instance simulates future approved terms.
  await exec(`alter table loyalty.program drop constraint referral_release_hold;
 grant execute on function public.create_referral() to authenticated;
 update loyalty.members set person=gen_random_uuid(),verified=true,onboarded=true,cleared=true;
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
