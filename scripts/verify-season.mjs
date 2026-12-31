// Offline review of a licensed provider export. Never fetch or apply SQL here.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { normalise } from "../src/predictor.ts";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const snapshot = read("src/schedule.json");
const clubs = read("src/clubs.json");
const states = {
  TIMED: "scheduled",
  SCHEDULED: "scheduled",
  POSTPONED: "postponed",
  CANCELLED: "cancelled",
  IN_PLAY: "live",
  PAUSED: "live",
  FINISHED: "finished",
};
export function verify(matches, now, prior = []) {
  if (!Array.isArray(matches) || matches.length !== 380)
    throw Error("Incomplete export");
  const ids = new Set(),
    weeks = new Map(),
    teams = new Map(),
    reverse = new Map();
  const previous = new Map(prior.map((m) => [m.id, m]));
  const rows = matches.map((m) => {
    if (
      m.competition?.code !== "PL" ||
      !m.season?.startDate?.startsWith("2026-") ||
      !m.season?.endDate?.startsWith("2027-") ||
      !Number.isSafeInteger(m.id) ||
      m.id <= 0 ||
      ids.has(m.id) ||
      !Number.isInteger(m.matchday) ||
      m.matchday < 1 ||
      m.matchday > 38 ||
      !Object.hasOwn(states, m.status)
    )
      throw Error("Unknown match, season, status or duplicate");
    ids.add(m.id);
    const week = weeks.get(m.matchday) ?? new Set();
    for (const t of [m.homeTeam, m.awayTeam]) {
      if (
        !Number.isSafeInteger(t?.id) ||
        t.id <= 0 ||
        !Object.hasOwn(clubs, t.tla) ||
        week.has(t.id) ||
        (teams.has(t.id) && teams.get(t.id) !== t.tla) ||
        (reverse.has(t.tla) && reverse.get(t.tla) !== t.id)
      )
        throw Error("Team mapping requires review");
      teams.set(t.id, t.tla);
      reverse.set(t.tla, t.id);
      week.add(t.id);
    }
    weeks.set(m.matchday, week);
    const g = snapshot.find(
      (g) =>
        g.home_team === clubs[m.homeTeam.tla] &&
        g.away_team === clubs[m.awayTeam.tla],
    );
    const old = previous.get(g?.id);
    if (
      !g ||
      (old &&
        (old.provider_id !== String(m.id) ||
          old.gw !== m.matchday ||
          (old.status === "finished" && m.status !== "FINISHED")))
    )
      throw Error("Fixture identity or status drift");
    const final = m.status === "FINISHED";
    return {
      ...g,
      gw: m.matchday,
      provider_id: String(m.id),
      kickoff_at: m.utcDate,
      status: states[m.status],
      home_score: final ? m.score?.fullTime?.home : null,
      away_score: final ? m.score?.fullTime?.away : null,
    };
  });
  return normalise(rows, now);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const rows = verify(
    read(process.argv[2]).matches,
    Date.now(),
    process.argv[3] ? read(process.argv[3]) : [],
  );
  console.log(JSON.stringify(rows, null, 2));
}
