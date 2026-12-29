export type Game = {
  id: string;
  league: string;
  season: string;
  round_start: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
};
export const valid = (s: string) => /^(?:[0-9]|1[0-9]|20)$/.test(s);
export const open = (g: Game, now: number) =>
  g.status === "scheduled" && now < Date.parse(g.kickoff_at);
export function normalise(rows: Game[], now: number) {
  const ids = new Set<string>();
  return rows
    .map((g) => {
      const time = Date.parse(g.kickoff_at);
      if (
        !g.id ||
        ids.has(g.id) ||
        !g.home_team?.trim() ||
        !g.away_team?.trim() ||
        g.home_team === g.away_team ||
        g.league !== "Premier League" ||
        !/^\d{4}\/\d{2}$/.test(g.season) ||
        !/^\d{4}-\d\d-\d\d$/.test(g.round_start) ||
        !Number.isFinite(time) ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(
          g.kickoff_at,
        ) ||
        ![
          "scheduled",
          "finished",
          "live",
          "cancelled",
          "postponed",
          "abandoned",
        ].includes(g.status) ||
        (["finished", "live"].includes(g.status) && time > now) ||
        (g.status === "finished" &&
          ![g.home_score, g.away_score].every(
            (x) => typeof x === "number" && Number.isInteger(x) && x >= 0,
          ))
      )
        throw Error("Invalid fixture");
      ids.add(g.id);
      return { ...g, kickoff_at: new Date(time).toISOString() };
    })
    .sort((a, b) => a.kickoff_at.localeCompare(b.kickoff_at));
}
// Explain the best matching tier. PostgreSQL awards competitive points.
export function tier(h: number, a: number, x: number, y: number) {
  return h === x && a === y
    ? "Exact score"
    : h - a === x - y
      ? "Goal difference"
      : Math.sign(h - a) === Math.sign(x - y)
        ? "Correct outcome"
        : "Miss";
}
