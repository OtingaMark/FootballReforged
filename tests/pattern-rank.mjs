import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { verify, version } from "../src/pattern/arena.ts";
import { legal, play, start } from "../src/pattern/engine.ts";
import { dispatch } from "../netlify/functions/pattern.mjs";
const db = new PGlite();
await db.exec(
  "create role authenticated; create role anon; create role service_role; create schema auth; create table auth.users(id uuid primary key);",
);
await db.exec(
  readFileSync("supabase/migrations/007_pattern_arena.sql", "utf8"),
);
const ids = (
  await db.query(
    "insert into auth.users select gen_random_uuid() from generate_series(1,25) returning id",
  )
).rows.map((r) => r.id);
await db.exec("set role authenticated");
for (const sql of [
  "select * from pattern_scores",
  "update pattern_scores set points=100",
  "select pattern_submit('" + ids[0] + "','Fake',100)",
  "select pattern_page(null,0)",
])
  await assert.rejects(db.exec(sql), /permission denied/);
await db.exec("set role service_role");
const submit = (i, score) =>
  db.query("select pattern_submit($1,$2,$3)", [ids[i], "Fan" + i, score]);
for (let i = 0; i < 24; i++) await submit(i, i === 2 ? 2300 : 2400 - 100 * i);
const page = async (n) =>
  (await db.query("select pattern_page($1,$2) result", [ids[23], n])).rows[0]
    .result;
const first = await page(0);
assert.deepEqual(
  first.rows.slice(0, 4).map((r) => r.rank),
  [1, 2, 2, 4],
);
assert.equal(first.me.rank, 24);
assert.equal(first.rows.length, 21);
assert.equal((await page(1)).rows[3].mine, true);
assert.deepEqual(Object.keys(first.rows[0]).sort(), [
  "alias",
  "mine",
  "points",
  "rank",
]);
await assert.rejects(submit(0, 0), /Retry later/);
await db.exec(
  "reset role; update pattern_scores set submitted=now()-interval '6 seconds'; set role service_role",
);
await submit(0, 100);
await submit(23, 2500);
assert.equal((await page(0)).me.rank, 1);
assert.equal((await page(0)).rows[1].points, 2400);
let g = start();
const moves = [];
while (!g.over && g.turn < 24) {
  const i = legal(g)[0];
  moves.push(i);
  g = play(g, i);
}
assert.equal(verify(moves), g.count * 100);
for (const m of [[], [1], [0], [1, 1], Array(25).fill(0), null])
  assert.equal(verify(m), null);
let saved;
const fake = {
  auth: { getUser: async () => ({ data: { user: { id: ids[24] } } }) },
  rpc: async (name, args) => {
    if (name === "pattern_submit") saved = args;
    return { data: name === "pattern_page" ? await page(0) : 100 };
  },
};
const request = (body, auth = true) =>
  dispatch(
    new Request("https://example.org/", {
      method: "POST",
      headers: auth ? { authorization: "Bearer x" } : {},
      body: JSON.stringify(body),
    }),
    fake,
  );
const run = { moves, version, name: "Alex_7" };
for (const patch of [
  { score: 1000 },
  { player: ids[0] },
  { version: "campaign" },
  { name: "x@y" },
  { moves: [0] },
])
  assert.equal((await request({ ...run, ...patch })).status, 400);
assert.equal((await request(run, false)).status, 401);
assert(!saved);
assert.equal((await request(run)).status, 200);
assert.deepEqual(saved, {
  player: ids[24],
  nickname: run.name,
  earned: g.count * 100,
});
await db.close();
console.log(
  "Arena replay, ownership, private fields, ties, pagination, improvements and throttling passed",
);
