import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { previewPoints, tier } from "../src/predictor.ts";

export async function scoring(db, member) {
  const examples = [
    // Signed margins outrank outcomes, which outrank a single correct tally.
    [2, 3, 2, 3, 5],
    [2, 3, 3, 4, 3],
    [2, 3, 1, 2, 3],
    [2, 3, 2, 4, 2],
    [2, 3, 2, 1, 1],
    [2, 3, 3, 2, 0],
    [2, 1, 2, 1, 5],
    [3, 2, 2, 1, 3],
    [1, 0, 2, 1, 3],
    [2, 0, 2, 1, 2],
    [1, 1, 2, 1, 1],
    [0, 0, 2, 1, 0],
    [0, 0, 1, 0, 1],
    // Only goals on the same side count, even when the winner changes.
    [1, 0, 0, 1, 0],
    [1, 0, 1, 2, 1],
    [2, 2, 1, 1, 3],
    [0, 0, 0, 0, 5],
    [3, 1, 2, 0, 3],
    [2, 1, 1, 0, 3],
    [2, 0, 1, 0, 2],
    [0, 2, 1, 2, 2],
    [1, 2, 2, 1, 0],
    [0, 0, 0, 20, 1],
    [20, 0, 20, 20, 1],
    [20, 20, 20, 20, 5],
  ];
  const sql = (s) => db.exec(s);
  const fixture = async (id) =>
    sql(`insert into fixtures(id,league,season,round_start,home_team,away_team,kickoff_at)
 values('${id}','Premier League','2026/27','2027-01-01','H','A',now()+interval '1 day');
 set role authenticated;set "request.jwt.claim.sub"='${member}';select save_pick('${id}',0,0);reset role`);
  const finish = (id) =>
    sql(
      `update fixtures set status='finished',home_score=1,away_score=0,kickoff_at=clock_timestamp() where id='${id}'`,
    );
  const awarded = async (id) =>
    (await db.query("select points from predictions where fixture_id=$1", [id]))
      .rows[0].points;
  await fixture("legacy");
  await finish("legacy");
  await fixture("pending");
  await sql(
    readFileSync("supabase/migrations/20261229000900_goal_credit.sql", "utf8"),
  );
  await finish("legacy");
  assert.equal(await awarded("legacy"), 0);
  await finish("pending");
  await sql("update fixtures set away_score=0 where id='pending'");
  assert.equal(await awarded("pending"), 1);
  await sql("set role authenticated");
  await assert.rejects(sql("select save_pick('pending',1,0)"), /closed/i);
  await assert.rejects(sql("update predictions set points=1"), /permission/);
  await sql("reset role");
  for (const [h, a, x, y, p] of examples) {
    assert.equal(previewPoints(h, a, x, y), p);
    assert.equal(
      (await db.query("select predictor_points($1,$2,$3,$4) p", [h, a, x, y]))
        .rows[0].p,
      p,
    );
  }
  assert.match(tier(0, 0, 1, 0, 0), /Recorded/);
  assert.match(tier(0, 0, 1, 0, 1), /away/);
  assert.match(tier(0, 0, 0, 1, 1), /home/);
  // One compact ordered string avoids materialising 194,481 row objects.
  const rows = (
    await db.query(`select h,string_agg(predictor_points(h,a,x,y)::text,'' order by a,x,y) scores
 from generate_series(0,20) h cross join generate_series(0,20) a cross join generate_series(0,20) x cross join generate_series(0,20) y group by h`)
  ).rows;
  assert.equal(rows.length, 21);
  for (const { h, scores } of rows) {
    let i = 0;
    for (let a = 0; a <= 20; a++)
      for (let x = 0; x <= 20; x++)
        for (let y = 0; y <= 20; y++)
          assert.equal(previewPoints(h, a, x, y), Number(scores[i++]));
  }
  console.log(
    examples.length,
    "examples, 194481 SQL/preview combinations, cutoff, locks and replay passed",
  );
}
