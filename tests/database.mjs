import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new PGlite();
const member = "00000000-0000-0000-0000-000000000001";
// Supply the minimal Supabase auth surface for an isolated PostgreSQL database.
await db.exec(`create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql as $$ select '${member}'::uuid $$;`);
for (const file of ["schema.sql", "migrations/001_fixture_time.sql"])
  await db.exec(readFileSync("supabase/" + file, "utf8"));
await db.exec(`insert into auth.users values ('${member}','fan@example.org','{}'),(gen_random_uuid(),'other@example.org','{}');
insert into fixtures(id,league,home_team,away_team,kickoff_at)
values ('next','Demo','A','B',clock_timestamp()+interval '1 hour'),('past','Demo','C','D',clock_timestamp());
set role authenticated;`);
for (const zone of ["Europe/London", "America/New_York"]) {
  await db.query("update profiles set preferred_timezone=$1", [zone]);
  assert.deepEqual(
    (await db.query("select preferred_timezone from profiles")).rows,
    [{ preferred_timezone: zone }],
  );
}
await assert.rejects(
  db.exec("update profiles set preferred_timezone='Invalid/City'"),
  /Unknown timezone/,
);
const insert = (id) =>
  db.exec(
    `insert into predictions(user_id,fixture_id,home_score,away_score) values ('${member}','${id}',1,0)`,
  );
await insert("next");
await db.exec("update predictions set away_score=2");
await assert.rejects(insert("past"), /Predictions closed/);
await db.exec(
  "reset role; update fixtures set kickoff_at=clock_timestamp(); set role authenticated; set timezone='Pacific/Honolulu'; update profiles set preferred_timezone='Asia/Dubai'",
);
await assert.rejects(
  db.exec("update predictions set home_score=4"),
  /Predictions closed/,
);
await assert.rejects(
  db.exec("update predictions set points=500"),
  /permission denied/,
);
await db.exec("reset role; create role service_role bypassrls;");
await db.exec(readFileSync("supabase/migrations/002_daily_press.sql", "utf8"));
const record = (score, day = "(now() at time zone 'UTC')::date") =>
  db.query(`select public.record_press(${day},'${member}',${score}) as best`);
await db.exec("set role authenticated");
await assert.rejects(record(500), /permission denied/);
await assert.rejects(db.exec("select * from daily_press"), /permission denied/);
await db.exec("set role service_role");
await assert.rejects(record(100, "'2020-01-01'"), /expired/);
for (const [score, best] of [
  [200, 200],
  [100, 200],
  [320, 320],
]) {
  assert.equal((await record(score)).rows[0].best, best);
}
assert.equal((await db.query("select * from daily_press")).rows.length, 1);
await db.exec("reset role");
await db.exec(
  readFileSync("supabase/migrations/003_press_practice.sql", "utf8"),
);
await db.exec("set role authenticated");
const practice = (owner, score) =>
  db.query(
    "insert into press_practice values ($1,'career0',$2) on conflict(member,challenge) do update set result=excluded.result",
    [owner, JSON.stringify({ id: "career0", score })],
  );
await practice(member, 330);
await practice(member, 100);
assert.equal(
  (await db.query("select result from press_practice")).rows[0].result.score,
  330,
);
await assert.rejects(
  practice("00000000-0000-0000-0000-000000000002", 500),
  /row-level security/,
);
await db.close();
