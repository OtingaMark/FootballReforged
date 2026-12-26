import assert from "node:assert/strict";
import { kickoffUTC, displayTime, countdown } from "../src/lib/time.ts";
const utc = kickoffUTC("2026-07-01T18:30", "Africa/Nairobi");
assert.equal(utc, "2026-07-01T15:30:00Z");
for (const [zone, summer, winter] of [
  ["Africa/Nairobi", "18:30", "18:30"],
  ["Europe/London", "16:30", "15:30"],
  ["America/New_York", "11:30", "10:30"],
]) {
  assert(displayTime(utc, zone).includes(summer));
  assert(displayTime(utc.replace("-07-", "-01-"), zone).includes(winter));
  assert.equal(countdown(utc, Date.parse(utc) - 90001000), "25:00:01");
}
assert.throws(() => kickoffUTC("2026-03-29T01:30", "Europe/London"));
assert.throws(() => kickoffUTC("2026-11-01T01:30", "America/New_York"));
assert.match(
  displayTime("2026-03-08T07:00:00Z", "America/New_York"),
  /03:00 UTC-4/,
);
assert.match(displayTime("2026-07-01T23:30:00Z", "Africa/Nairobi"), /2 Jul/);
assert.equal(countdown(utc, Date.parse(utc) - 1), "00:00:01");
assert.equal(countdown(utc, Date.parse(utc)), null);
assert.equal(countdown(utc, Date.parse(utc) + 1), null);
