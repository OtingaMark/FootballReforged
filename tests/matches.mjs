import assert from "node:assert/strict";
import { ingestSchedule } from "../src/lib/schedule.ts";

const now = Date.parse("2027-01-10T12:00:00Z");
const base = {
  league: "Premier League",
  season: "2026/27",
  round_start: "2027-01-10",
  home_team: "Arsenal",
  away_team: "Leeds United",
  prediction_deadline: null,
};
const rows = ingestSchedule(
  [
    {
      ...base,
      id: "future",
      kickoff_at: "2027-01-12T18:30:00Z",
      status: "scheduled",
      home_score: null,
      away_score: null,
    },
    {
      ...base,
      id: "final",
      kickoff_at: "2027-01-09T15:00:00Z",
      status: "finished",
      home_score: 2,
      away_score: 1,
    },
    {
      ...base,
      id: "postponed",
      kickoff_at: "2027-01-11T19:00:00Z",
      status: "postponed",
      home_score: null,
      away_score: null,
    },
  ],
  now,
);
assert.deepEqual(rows.map((g) => g.id), ["final", "postponed", "future"]);
assert.equal(rows[0].status, "finished");
assert.deepEqual([rows[0].home_score, rows[0].away_score], [2, 1]);
assert.equal(rows[1].status, "postponed");
assert.throws(() =>
  ingestSchedule([
    {
      ...base,
      id: "fake-final",
      kickoff_at: "2027-01-09T15:00:00Z",
      status: "finished",
      home_score: null,
      away_score: null,
    },
  ], now),
);
console.log("Live schedule ingestion, historical ordering and result validation passed");
