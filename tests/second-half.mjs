import assert from "node:assert/strict";

// Synthetic fixture IDs and the operator role exist only in the in-memory database.
export async function verify(db, a, b) {
  const run = (sql) => db.exec(sql);
  const read = async (expr) =>
    (await db.query("select " + expr + " as value")).rows[0].value;
  const user = (id) =>
    run('set role authenticated; set "request.jwt.claim.sub"=\'' + id + "'");
  const c = b.slice(0, -1) + "3",
    d = b.slice(0, -1) + "4";
  await run("set role anon");
  assert.equal((await read("second_half()")).state, "scheduled");
  for (const sql of [
    "select my_rewards()",
    "select create_referral()",
    "select save_checked_pick('case-1',1,0,now(),false)",
    "select loyalty.award_champion()",
    "select * from loyalty.frc",
  ])
    await assert.rejects(run(sql), /permission/);
  await user(a);
  const legacy = await read("my_rewards()");
  assert.equal(legacy.balance, 0);
  assert.equal(legacy.history.length, 2);
  assert(legacy.code);
  for (const sql of [
    "insert into loyalty.champion default values",
    "delete from loyalty.ledger",
    "update loyalty.segment set prize=100",
    "select loyalty.run()",
    "select invite_info()",
    "select my_rewards('bad')",
    "select create_referral(20)",
    "update predictions set second_half_entry=true",
  ])
    await assert.rejects(run(sql), /permission|does not exist/);
  await user(b);
  assert.equal((await read("my_rewards()")).history, null);
  await run(
    "reset role; insert into auth.users values ('" +
      c +
      "','one@sample.invalid','{}'),('" +
      d +
      "','two@sample.invalid','{}'); update loyalty.members set verified=true,cleared=true,onboarded=true,person=gen_random_uuid() where member in ('" +
      c +
      "','" +
      d +
      "'); insert into loyalty.measurements values(now(),49999)",
  );
  await user(c);
  assert.equal((await read("my_rewards()")).code, null);
  const code = await read("create_referral()");
  assert.equal(await read("create_referral()"), code);
  await run(
    "reset role; insert into loyalty.measurements values(now(),50000),(now()+interval '1 second',50001)",
  );
  assert.equal(await read("(select count(*) from loyalty.cutoff)"), 1);
  await user(d);
  await assert.rejects(run("select create_referral()"), /unavailable/);
  await user(c);
  assert.equal(await read("create_referral()"), code);
  // A signup through an existing link still works after creation closes.
  const invited = b.slice(0, -1) + "5";
  await run(
    `reset role; insert into auth.users values ('${invited}','postcutoff@sample.invalid',jsonb_build_object('referral','${code}'))`,
  );
  assert.equal(
    await read(`(select host from loyalty.invites where guest='${invited}')`),
    c,
  );
  await run("select loyalty.run()");
  await run(
    "reset role; insert into fixtures(id,league,season,round_start,home_team,away_team,kickoff_at) select 'case-'||n,'Premier League','2026/27','2027-01-05','A','B',now()+interval '1 day' from generate_series(1,190)n",
  );
  await assert.rejects(run("select loyalty.advance('open','test')"), /Verify/);
  for (const gw of [19, 39])
    await assert.rejects(
      run(
        "insert into loyalty.mapping values('case-1','abc'," + gw + ",'test')",
      ),
      /check/,
    );
  await run(
    "insert into loyalty.mapping select 'case-'||n,n::text,20+(n-1)/10,'test' from generate_series(1,190)n",
  );
  await user(b);
  const checked = (id, competitive, h = 1) =>
    run(
      `select save_checked_pick('${id}',${h},0,(select kickoff_at from fixtures where id='${id}'),${competitive})`,
    );
  await checked("case-1", false);
  await run("reset role;select loyalty.advance('open','test')");
  await user(b);
  await assert.rejects(checked("case-1", false, 2), /competition changed/);
  assert.equal(
    await read(
      "(select home_score from predictions where fixture_id='case-1')",
    ),
    1,
  );
  await user(a);
  await assert.rejects(
    run("select save_checked_pick('case-1',0,0,now(),true)"),
    /competition changed/,
  );
  assert.equal(
    await read("(select count(*) from predictions where fixture_id='case-1')"),
    0,
  );
  await checked("case-1", true);
  await checked("case-190", true);
  await run(
    "reset role;update fixtures set kickoff_at=clock_timestamp() where id='case-1'",
  );
  await user(a);
  await run("set time zone 'America/New_York'");
  await assert.rejects(checked("case-1", true), /closed/i);
  // The later fixture in the very same week must still accept edits.
  await checked("case-2", true, 0);
  await run("set time zone 'Africa/Nairobi'");
  await checked("case-2", true, 2);
  await run(
    "reset role;set time zone 'UTC';update fixtures set status='abandoned' where id='case-2'",
  );
  await user(a);
  await assert.rejects(checked("case-2", true), /closed/i);
  await run(
    "reset role;update fixtures set status='scheduled',kickoff_at=now()+interval '2 days' where id='case-2'",
  );
  await user(a);
  await run(
    "select save_checked_pick('case-2',2,2,kickoff_at,true) from fixtures where id='case-2';reset role",
  );
  await assert.rejects(
    run("select loyalty.advance('locked','test')"),
    /finals/,
  );
  // B gets 3+2+2. The earlier practice exact score must not add another 5.
  await user(b);
  await run(`select save_checked_pick(id,2,case when id='case-3' then 1 else 0 end,kickoff_at,true)
    from fixtures where id in ('case-3','case-4','case-5');reset role`);
  await run(
    "update fixtures set status='finished',kickoff_at=clock_timestamp(),home_score=1,away_score=0 where id like 'case-%'",
  );
  const board = async () => (await read("second_half()")).rows;
  assert.deepEqual(
    (await board()).map((r) => r.total),
    [10, 7],
  );
  assert(!JSON.stringify(await board()).includes(b));
  await run('set role anon;reset "request.jwt.claim.sub"');
  for (const row of await board()) {
    assert.deepEqual(Object.keys(row).sort(), [
      "alias",
      "mine",
      "place",
      "total",
    ]);
    assert.match(row.alias, /^Reforger [a-f0-9]{10}$/);
    assert.equal(row.mine, false);
  }
  await run("reset role");
  // A wrong outcome with one correct side counts once in standings too.
  await run("update fixtures set home_score=0 where id='case-1'");
  assert.deepEqual(
    (await board()).map((r) => r.total),
    [7, 6],
  );
  await run(
    "update fixtures set home_score=2 where id='case-1';update fixtures set home_score=2 where id='case-1'",
  );
  // A wins the tie on exact scores despite B having a correct margin.
  await user(a);
  assert.deepEqual(
    (await board()).map((r) => [r.total, r.mine]),
    [
      [7, true],
      [7, false],
    ],
  );
  await run("reset role");
  await run(
    "select loyalty.advance('locked','test');select loyalty.advance('settling','test');select loyalty.advance('complete','test');select loyalty.award_champion()",
  );
  assert.equal(await read("(select count(*) from loyalty.champion)"), 0);
  await run(
    "update fixtures set home_score=1 where id='case-1';update loyalty.segment set prize=7,approved_by='test';select loyalty.award_champion();select loyalty.award_champion()",
  );
  assert.equal((await board())[0].total, 7);
  await user(a);
  assert.equal((await read("my_rewards()")).balance, 7);
  await user(b);
  assert.equal((await read("my_rewards()")).balance, 0);
  await run("reset role");
  console.log(
    "GW boundaries, practice isolation, corrections, freeze, private FRC and cutoff passed",
  );
}
