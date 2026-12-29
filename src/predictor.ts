export type Game = {
  home_code?: string;
  away_code?: string;
  id: string;
  league: string;
  season: string;
  round_start: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  prediction_deadline?: string | null;
  status: string;
  home_score: number | null;
  away_score: number | null;
};
export const valid = (s: string) => /^(?:[0-9]|1[0-9]|20)$/.test(s);
export const open = (g: Game, now: number) =>
  g.status === "scheduled" &&
  now < Date.parse(g.prediction_deadline ?? g.kickoff_at);
export function normalise(rows: Game[], now: number) {
  const ids = new Set<string>();
  return rows
    .map((g) => {
      const time = Date.parse(g.kickoff_at);
      if (
        g.prediction_deadline != null &&
        (!/T.*(Z|[+-]\d\d:\d\d)$/.test(g.prediction_deadline) ||
          !(Date.parse(g.prediction_deadline) <= time))
      )
        throw Error("Invalid deadline");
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
// Only derive splits when every played match is accounted for in the table.
export function splits(games: Game[], club: string, played: number) {
  const finals = games.filter(
    (g) =>
      g.season === "2026/27" &&
      g.status === "finished" &&
      [g.home_code, g.away_code].includes(club) &&
      g.home_score !== null &&
      g.away_score !== null,
  );
  if (!played || finals.length !== played) return null;
  return [true, false].map((home) => {
    const side = finals.filter((g) => (g.home_code === club) === home);
    const diffs = side.map(
      (g) => (g.home_score! - g.away_score!) * (home ? 1 : -1),
    );
    return {
      venue: home ? "Home" : "Away",
      wins: diffs.filter((x) => x > 0).length,
      draws: diffs.filter((x) => x === 0).length,
      losses: diffs.filter((x) => x < 0).length,
      clean: side.filter((g) => (home ? g.away_score : g.home_score) === 0)
        .length,
    };
  });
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
