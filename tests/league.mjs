import { table } from "../netlify/functions/league.mjs";
import assert from "node:assert/strict";
const data = {
  competition: { code: "PL" },
  season: { startDate: "2026-08-21" },
  standings: [
    {
      type: "TOTAL",
      table: Array.from({ length: 20 }, (_, i) => ({
        team: { id: i },
        position: i + 1,
        playedGames: 1,
        won: 0,
        lost: 0,
        draw: 1,
        points: 1,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
      })),
    },
  ],
};
assert.equal(table(data).length, 20);
assert.equal(table(data)[1].pos, 2);
assert.throws(() => table({ ...data, season: { startDate: "2025-08-20" } }));
data.standings[0].table[1].points = null;
assert.throws(() => table(data));
console.log("Provider season, order and missing data checks passed");
