import { PGlite } from "@electric-sql/pglite";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { connection } from "../src/lib/config.ts";
import { mergeRecords } from "../src/pattern/cloud.ts";
import { read, write } from "../src/pattern/storage.ts";
const a = "00000000-0000-0000-0000-000000000001",
  b = a.slice(0, -1) + "2";
assert.match(connection().error, /Missing/);
assert.ok(connection("https://test.supabase.co", "sb_publishable_test").url);
assert.ok(connection("https://test.supabase.co", "sb_secret_test").error);
const cache = new Map();
Object.defineProperty(globalThis, "localStorage", {
  value: { getItem: (k) => cache.get(k), setItem: (k, v) => cache.set(k, v) },
});
write({ ...read(), best: 900 });
const record = (member, best) => ({ member, best, challenge: "lead-v2" });
const progress = { records: {}, seed: 7 };
assert.deepEqual(
  mergeRecords(progress, a, "2026-12-28", [record(a, 300), record(b, 700)])
    .uploads,
  [],
);
assert.deepEqual(
  [read().best, read("", a).best, read("", b).best],
  [900, 300, 0],
);
assert.deepEqual(
  mergeRecords(progress, a, "2026-12-28", [record(a, 100)]).uploads,
  [record(a, 300)],
);
// Use isolated PostgreSQL with switchable JWT claims. Never contact hosted Auth.
const db = new PGlite();
const exec = (sql) => db.exec(sql);
try {
  await exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
grant usage on schema auth to authenticated,anon;`);
  for (const file of [
    "schema.sql",
    ...readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => "migrations/" + f),
  ])
    await exec(readFileSync("supabase/" + file, "utf8"));
  assert.deepEqual(
    (
      await db.query(
        "select tablename from pg_tables where schemaname='public' and not rowsecurity",
      )
    ).rows,
    [],
  );
  await exec(
    `insert into auth.users values ('${a}','private@example.org','{}'),('${b}','second@example.org','{}');set role authenticated;set "request.jwt.claim.sub"='${a}'`,
  );
  const insert = (member, best) =>
    exec(
      `insert into pattern_records(member,challenge,best) values ('${member}','lead-v2',${best}) on conflict(member,challenge) do update set member=excluded.member,challenge=excluded.challenge,best=excluded.best`,
    );
  await insert(a, 300);
  await insert(a, 100);
  await assert.rejects(insert(a, 101), /check constraint/);
  await assert.rejects(insert(b, 500), /row-level security/);
  await assert.rejects(
    exec("update pattern_records set challenge='arena-v1'"),
    /identity/,
  );
  await exec(
    `set "request.jwt.claim.sub"='${b}';update pattern_records set best=900`,
  );
  const rows = async () =>
    (await db.query("select member,challenge,best from pattern_records")).rows;
  assert.deepEqual(await rows(), []);
  await assert.rejects(insert(a, 900), /row-level security/);
  await exec(`set "request.jwt.claim.sub"='${a}'`);
  assert.deepEqual(await rows(), [record(a, 300)]);
  await exec("set role anon");
  await assert.rejects(rows(), /permission denied/);
  await assert.rejects(insert(a, 900), /permission denied/);
  await exec(`reset role; insert into fixtures(id,league,season,round_start,home_team,away_team,kickoff_at)
  values ('test','Premier League','2026/27','2026-12-29','A','B',clock_timestamp()+interval '1 hour')`);
  for (const [h, v, x, y, points] of [
    [0, 0, 0, 0, 5],
    [2, 1, 3, 2, 3],
    [1, 1, 0, 0, 3],
    [2, 0, 3, 0, 2],
    [2, 0, 2, 3, 0],
    [0, 2, 0, 1, 2],
    [20, 20, 20, 20, 5],
  ]) {
    assert.equal(
      (await db.query("select predictor_points($1,$2,$3,$4) p", [h, v, x, y]))
        .rows[0].p,
      points,
    );
  }
  await exec(
    "set role authenticated; select save_pick('test',0,0);select save_pick('test',2,1)",
  );
  await assert.rejects(exec("update predictions set points=5"), /permission/);
  await assert.rejects(
    exec("select save_pick('test',21,1)"),
    /check constraint/,
  );
  await exec(`set "request.jwt.claim.sub"='${b}'`);
  assert.equal((await db.query("select * from predictions")).rows.length, 0);
  await exec(
    "select save_pick('test',2,1);reset role;update fixtures set status='postponed';set role authenticated",
  );
  await assert.rejects(exec("select save_pick('test',0,0)"), /closed/);
  await exec(
    "reset role;update fixtures set status='scheduled',kickoff_at=clock_timestamp()+interval '2 hours';set role authenticated;select save_pick('test',2,1);reset role;select pg_sleep(0.01);update fixtures set kickoff_at=clock_timestamp();set role authenticated",
  );
  await assert.rejects(exec("select save_pick('test',0,0)"), /closed/);
  await exec(
    "reset role;update fixtures set status='finished',home_score=2,away_score=1;set role anon",
  );
  const board = async () =>
    (await db.query("select * from predictor_table('2026/27')")).rows;
  assert.deepEqual(
    (await board()).map((r) => [r.place, r.total]),
    [
      [1, 5],
      [1, 5],
    ],
  );
  assert.deepEqual(Object.keys((await board())[0]), [
    "place",
    "alias",
    "total",
    "mine",
  ]);
  await exec("reset role;update fixtures set home_score=3;set role anon");
  assert.equal((await board())[0].total, 2);
  await exec("reset role");
  const sql = execFileSync(process.execPath, ["scripts/predictor-import.mjs"], {
    encoding: "utf8",
  });
  await exec(sql);
  await exec(sql);
  assert.equal(
    (await db.query("select count(*) as n from fixtures where id <> 'test'"))
      .rows[0].n,
    20,
  );
  await exec(`insert into auth.users select gen_random_uuid(), 'fan'||i||'@example.org','{}' from generate_series(1,51) i;
  update fixtures set status='scheduled',kickoff_at=clock_timestamp()+interval '1 hour' where id='test';
  insert into predictions(user_id,fixture_id,home_score,away_score) select id,'test',3,1 from auth.users where id not in ('${a}','${b}');
  select pg_sleep(0.01);update fixtures set status='finished',kickoff_at=clock_timestamp() where id='test';
  set role authenticated`);
  assert.equal((await board()).length, 51);
  assert.equal((await board()).find((r) => r.mine).place, 52);
  assert.deepEqual(
    (await db.query("select * from predictor_table('2026/27','2027-01-01')"))
      .rows,
    [],
  );
  console.log(
    "Predictor scoring, RLS, rescheduling, settlement, ties and corrections passed",
  );
  console.log(
    "Config, account isolation, ordered migrations, RLS and idempotent best scores passed",
  );
} catch (e) {
  console.error(e.message.slice(0, 250));
  process.exitCode = 1;
} finally {
  await db.close();
}
