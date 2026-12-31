import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verify } from "../scripts/verify-season.mjs";
// Generate a synthetic double round robin to avoid using a live data service.
const teams = Object.keys(JSON.parse(readFileSync("src/clubs.json"))).map(
  (tla, i) => ({ tla, id: i + 1 }),
);
const matches = [];
for (let week = 1; week <= 38; week++) {
  for (let i = 0; i < 10; i++) {
    const pair = [teams[i], teams[19 - i]];
    if (week > 19) pair.reverse();
    matches.push({
      competition: { code: "PL" },
      season: { startDate: "2026-08-01", endDate: "2027-06-01" },
      id: matches.length + 1,
      matchday: week,
      homeTeam: pair[0],
      awayTeam: pair[1],
      utcDate: "2027-01-01T12:00:00Z",
      status: "TIMED",
    });
  }
  teams.splice(1, 0, teams.pop());
}
const now = Date.parse("2027-06-01T12:00:00Z");
const prior = verify(matches, now);
matches[190].utcDate = "2027-05-19T13:30:00Z";
matches[190].status = "POSTPONED";
assert.equal(verify(matches, now, prior).at(-1).gw, 20);
for (const change of [
  { id: 1 },
  { status: "FINISHED" },
  { matchday: 39 },
  { season: { startDate: "2027-08-01" } },
  { competition: { code: "CL" } },
  { utcDate: null },
  { id: 999 },
]) {
  const sample = matches.slice();
  sample[190] = { ...sample[190], ...change };
  assert.throws(() => verify(sample, now, prior));
}
console.log(
  "Season, gameweek, provider identity, reschedule and missing scores passed",
);
