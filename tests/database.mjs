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
await db.close();
