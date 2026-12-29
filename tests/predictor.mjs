import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalise, valid, open } from "../src/predictor.ts";
import { displayTime } from "../src/lib/time.ts";
const games = normalise(
  JSON.parse(readFileSync("src/schedule.json", "utf8")),
  0,
);
assert.equal(games.length, 380);
assert.equal(new Set(games.map((g) => g.home_team)).size, 20);
assert.equal(
  new Set(games.map((g) => g.home_team + "/" + g.away_team)).size,
  380,
);
const g = games[170],
  k = Date.parse(g.kickoff_at);
assert.match(displayTime(g.kickoff_at, "Africa/Nairobi"), /22:30/);
assert.equal(open(g, k - 1), true);
assert.equal(open(g, k), false);
const early = { ...g, prediction_deadline: new Date(k - 60000).toISOString() };
assert(open(early, k - 60001));
assert(!open(early, k - 60000));
assert.throws(() =>
  normalise([{ ...g, prediction_deadline: "2026-01-01" }], 0),
);
assert.equal(open({ ...g, kickoff_at: games[172].kickoff_at }, k), true);
for (const status of [
  "live",
  "finished",
  "postponed",
  "abandoned",
  "cancelled",
])
  assert.equal(open({ ...g, status }, k - 1), false);
for (const kickoff_at of ["2026-12-29", "2026-12-29T17:00", "bad"])
  assert.throws(() => normalise([{ ...g, kickoff_at }], 0));
assert.throws(() => normalise([g, g], 0));
assert.throws(() => normalise([{ ...g, status: "finished" }], k + 1));
assert.throws(() => normalise([{ ...g, status: "live" }], k - 1));
for (const v of ["-1", "1.5", "1e1", "21", ""]) assert(!valid(v));
for (const v of ["0", "10", "20"]) assert(valid(v));
console.log(
  "Predictor source, boundary, reschedule, score range and Nairobi time passed",
);
