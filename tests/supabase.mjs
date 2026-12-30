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
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated,anon;`);
  for (const file of [
    "schema.sql",
    ...readdirSync("supabase/migrations")
      .filter((f) => f.endsWith(".sql") && f < "20261229000800")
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
  // Check the final release privileges before enabling dormant paths only
  // inside this disposable database for behavioural regression tests.
  for (const role of ["anon", "authenticated"]) {
    await exec("set role " + role);
    for (const call of [
      "public.circle('read','','')",
      "pool_action('list')",
      "companion.sweep()",
      "companion.allowed('pool',1)",
      "companion.goal(null,current_date)",
      "companion.notify(null,'a','b','c')",
    ])
      await assert.rejects(exec("select " + call), /permission denied/);
    for (const table of [
      "companion.roster",
      "companion.links",
      "companion.blocks",
      "companion.alerts",
      "companion.reports",
    ])
      await assert.rejects(exec("select * from " + table), /permission denied/);
  }
  await exec("set role anon");
  await assert.rejects(exec("select * from follows"), /permission denied/);
  await exec(
    "reset role; select companion.sweep(); grant execute on function public.circle, public.pool_action to authenticated; set role authenticated",
  );
  await exec(`insert into follows values('${a}','club:ARS')`);
  await assert.rejects(
    exec(`insert into follows values('${b}','PL')`),
    /row-level/,
  );
  const pool = async (op, id = null, v = "") =>
    (await db.query("select pool_action($1,$2,$3) as result", [op, id, v]))
      .rows[0].result;
  const { id: pid } = await pool("create", null, "Friends");
  const { code } = await pool("view", pid);
  const switchTo = (member) => exec(`set "request.jwt.claim.sub"='${member}'`);
  await switchTo(b);
  assert.equal((await db.query("select * from follows")).rows.length, 0);
  assert((await pool("view", pid)).error);
  assert((await pool("join", null, "invalid")).error);
  await pool("join", null, code);
  await pool("join", null, code);
  assert.equal((await pool("view", pid)).rows.length, 2);
  assert.equal((await pool("view", pid)).code, null);
  assert((await pool("close", pid)).error);
  await switchTo(a);
  await pool(
    "transfer",
    pid,
    (await pool("view", pid)).rows.find((r) => !r.mine).ticket,
  );
  await pool("leave", pid);
  assert((await pool("join", null, code)).error);
  await switchTo(b);
  assert((await pool("close", pid)).ok);
  await switchTo(a);
  const circle = async (op, who = "", detail = "") =>
    (await db.query("select circle($1,$2,$3) r", [op, who, detail])).rows[0].r;
  assert((await circle("handle", "admin")).error);
  assert((await circle("handle", "striker")).ok);
  await switchTo(b);
  assert((await circle("handle", "keeper")).ok);
  assert(
    (
      await circle(
        "preferences",
        "",
        JSON.stringify({
          alerts: ["friends"],
          quiet: 0,
          wake: 0,
          zone: "Africa/Nairobi",
        }),
      )
    ).ok,
  );
  await switchTo(a);
  await circle("request", "keeper");
  await circle("request", "keeper");
  assert(!(await circle("read")).inbox);
  await switchTo(b);
  assert.equal((await circle("read")).inbox.length, 1);
  await circle("accept", "striker");
  assert.equal((await circle("read")).links[0].goal, null);
  await circle("challenge", "striker");
  await switchTo(a);
  await circle("play", "keeper");
  assert.equal((await circle("read")).links[0].together, true);
  await circle("report", "keeper", "Test report");
  await circle("block", "keeper");
  await switchTo(b);
  assert((await circle("request", "striker")).error);
  await assert.rejects(exec("select * from companion.reports"), /permission/);
  await switchTo(a);
  console.log(
    "Follow isolation, pool membership, replay, transfer and revocation passed",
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
    380,
  );
  await exec(`insert into auth.users select gen_random_uuid(), 'fan'||i||'@example.org','{}' from generate_series(1,51) i;
  update fixtures set status='scheduled',kickoff_at=clock_timestamp()+interval '1 hour' where id='test';
  insert into predictions(user_id,fixture_id,home_score,away_score) select id,'test',3,1 from auth.users where id not in ('${a}','${b}');
  select pg_sleep(0.01);update fixtures set status='finished',kickoff_at=clock_timestamp() where id='test';
  set role authenticated`);
  assert.equal((await board()).length, 51);
  const mode = async () =>
    (await db.query("select community_pick('test') m")).rows[0].m;
  assert.equal((await mode()).votes, 51);
  await assert.rejects(exec("select * from loyalty.ledger"), /permission/);
  assert.equal((await board()).find((r) => r.mine).place, 52);
  assert.deepEqual(
    (await db.query("select * from predictor_table('2026/27','2027-01-01')"))
      .rows,
    [],
  );
  await exec(
    "reset role;update fixtures set kickoff_at=clock_timestamp()+interval '1 day',status='scheduled' where id='test';set role anon",
  );
  assert.equal(await mode(), null);
  await exec(
    "reset role;update fixtures set prediction_deadline=clock_timestamp() where id='test';set role authenticated",
  );
  assert.equal((await mode()).votes, 51);
  await assert.rejects(exec("select save_pick('test',0,0)"), /closed/);
  await exec(
    "reset role;update fixtures set prediction_deadline=null where id='test';set role anon",
  );
  assert.equal(await mode(), null);
  await exec(
    "reset role;delete from predictions where fixture_id='test';update fixtures set kickoff_at=clock_timestamp() where id='test'",
  );
  assert.equal((await mode()).n, 0);
  for (let n = 1; n <= 4; n++) {
    await exec(`update fixtures set kickoff_at=clock_timestamp()+interval '1 day' where id='test';
      insert into predictions(user_id,fixture_id,home_score,away_score) select id,'test',${n % 2},0 from auth.users order by id limit 1 offset ${n - 1};
      select pg_sleep(0.01);update fixtures set kickoff_at=clock_timestamp() where id='test'`);
    if (n < 3) assert.deepEqual((await mode()).scores, []);
  }
  assert.deepEqual((await mode()).scores, ["0–0", "1–0"]);
  await exec(
    "delete from predictions where fixture_id='test' and home_score=0",
  );
  assert.equal((await mode()).n, 4);
  assert.deepEqual((await mode()).scores, ["0–0", "1–0"]);
  await exec(`insert into loyalty.program(version,launch,effective,terms,approved_by,enabled,legal,funded,abuse_review) values(1,now()-interval '1 day',now(),'test','test',true,true,true,true);
  insert into auth.users select 'ffffffff-ffff-ffff-ffff-ffffffffffff','test@example.org',jsonb_build_object('referral',code) from loyalty.members where member='${a}';
  update fixtures set kickoff_at=clock_timestamp()+interval '1 day' where id='test';
  insert into predictions(user_id,fixture_id,home_score,away_score) values('ffffffff-ffff-ffff-ffff-ffffffffffff','test',1,0);
  select loyalty.run()`);
  assert.equal((await db.query("select * from loyalty.ledger")).rows.length, 0);
  await exec(
    "update loyalty.members set person=gen_random_uuid(),verified=true,onboarded=true,cleared=true;select loyalty.run()",
  );
  const guest = "ffffffff-ffff-ffff-ffff-ffffffffffff";
  assert.equal((await db.query("select * from loyalty.ledger")).rows.length, 0);
  // Simulate historic server time in isolated PostgreSQL, never in production.
  await exec(`update loyalty.members set joined=now()-interval '6 days' where member='${guest}';
  update loyalty.members set opt_in=true where member='${a}';
  alter table predictions disable trigger prediction_deadline;alter table predictions disable trigger z_early_lock;`);
  for (const [i, d] of [5, 5, 4, 3].entries()) {
    await exec(`insert into fixtures(id,league,season,round_start,home_team,away_team,kickoff_at)
    values ('day${i}','Premier League','2026/27','2026-12-01','X','Y',now()-interval '${d} days'+interval '1 hour');
    insert into predictions(user_id,fixture_id,home_score,away_score,submitted_at) values('${guest}','day${i}',1,1,now()-interval '${d} days')`);
    if (i < 3) {
      await exec("select loyalty.run()");
      assert.equal(
        (await db.query("select * from loyalty.ledger")).rows.length,
        0,
      );
    }
  }
  await exec(
    `alter table predictions enable trigger prediction_deadline;alter table predictions enable trigger z_early_lock;update loyalty.members set verified=false where member='${guest}';select loyalty.run()`,
  );
  assert.equal((await db.query("select * from loyalty.ledger")).rows.length, 0);
  await exec(
    `update loyalty.members set verified=true where member='${guest}'; select loyalty.run();select loyalty.run()`,
  );
  assert.deepEqual(
    (await db.query("select coins,cents from loyalty.ledger")).rows,
    [{ coins: 10, cents: 10 }],
  );
  await assert.rejects(exec("delete from loyalty.ledger"), /Append only/);
  await assert.rejects(
    exec("update loyalty.program set cents_per_ten=1"),
    /Append only/,
  );
  await assert.rejects(
    exec(
      "insert into loyalty.ledger(event,member,guest,version,coins,cents,reason) select 'bad',member,guest,version,-10,-1,'test' from loyalty.ledger",
    ),
    /Unbalanced/,
  );
  const { deliver } = await import("../scripts/reward-mail.mjs");
  const env = {
    REWARD_MAIL_URL: "https://example.invalid",
    REWARD_MAIL_TOKEN: "test",
  };
  assert.equal(await deliver(db, {}), "disabled");
  assert.equal(await deliver(db, env, async () => ({ ok: false })), "queued");
  assert.equal(await deliver(db, env, async () => ({ ok: true })), "accepted");
  assert.equal(await deliver(db, env, async () => ({ ok: true })), "idle");
  await exec(
    `update loyalty.members set opt_in=true where member='${a}';select loyalty.campaign_notices(); select loyalty.campaign_notices()`,
  );
  assert.deepEqual(
    (
      await db.query(
        "select kind from loyalty.outbox where optional order by kind",
      )
    ).rows.map((r) => r.kind),
    ["launch", "qualified", "top-enter"],
  );
  await assert.rejects(
    exec("insert into loyalty.claims(id) values(gen_random_uuid())"),
    /redemption_disabled/,
  );
  await assert.rejects(
    exec(
      `insert into loyalty.grants(id,member) values(gen_random_uuid(),'${a}')`,
    ),
    /not approved/,
  );
  await assert.rejects(
    exec("select loyalty.close_campaign('reviewer')"),
    /Review required/,
  );
  await assert.rejects(exec("select loyalty.freeze(2026)"), /incomplete/);
  await exec(`insert into loyalty.seasons select y,'${a}',10 from generate_series(2026,2030)y;
  insert into loyalty.seasons values(2030,'${b}',10);
  set role authenticated`);
  for (const span of [1, 2, 5]) {
    const result = (await db.query("select * from honours(2030,$1)", [span]))
      .rows;
    assert.equal(result.length, span === 1 ? 2 : 1);
    assert.equal(result[0].score, span * 10);
    assert(result.every((r) => r.place === 1));
  }
  await exec(`set "request.jwt.claim.sub"='${a}'`);
  const report = (await db.query("select invite_info() i")).rows[0].i;
  assert.equal(report.history[0].coins, 10);
  assert.equal(report.top[0].successful, 1);
  await exec("reset role");
  const days = async (offset) =>
    (
      await db.query(
        `select loyalty.days_played('${guest}',kickoff_at-interval '14 days'+$1::interval,14,now()) d from fixtures where id='day3'`,
        [offset],
      )
    ).rows[0].d;
  assert.equal(await days("0 seconds"), 2);
  assert.equal(await days("-1 second"), 2);
  assert.equal(await days("1 second"), 3);
  await exec(`insert into loyalty.excluded values('${guest}','day3','voided')`);
  assert.equal(await days("1 second"), 2);
  await assert.rejects(
    exec(
      `insert into loyalty.invites(guest,host,version) values('${a}','${a}',1)`,
    ),
    /check constraint/,
  );
  await assert.rejects(
    exec(
      `insert into loyalty.invites(guest,host,version) values('${guest}','${b}',1)`,
    ),
    /duplicate/,
  );
  await exec(
    `insert into loyalty.ledger(event,member,guest,version,coins,cents,reason) select 'reverse',member,guest,version,-10,-10,'voided' from loyalty.ledger;select loyalty.run()`,
  );
  assert.equal(
    (await db.query("select sum(coins) n from loyalty.ledger")).rows[0].n,
    0,
  );
  assert(!JSON.stringify(report).includes("ffffffff-ffff"));
  // Upgrade populated legacy accounts and exercise the new release boundaries.
  await exec(
    readFileSync("supabase/migrations/20261229000800_second_half.sql", "utf8"),
  );
  await (await import("./scoring.mjs")).scoring(db, a);
  await exec(
    readFileSync("supabase/migrations/20261230000100_checked_pick.sql", "utf8"),
  );
  await (await import("./second-half.mjs")).verify(db, a, b);
  await exec(
    "reset role;update loyalty.program set launch=now()-interval '13 months';select loyalty.run();select loyalty.close_campaign('test')",
  );
  await assert.rejects(
    exec("select loyalty.close_campaign('test')"),
    /already closed/,
  );
  console.log(
    "Consensus privacy, ties, qualification, idempotency and scoring passed",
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
