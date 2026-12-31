// A single season request per refresh, shared by all club panels.
let failure = "unconfigured",
  cache,
  pending,
  retry = 0;
export function table(data) {
  const rows = data.standings?.find((s) => s.type === "TOTAL")?.table;
  if (
    data.competition?.code !== "PL" ||
    !data.season?.startDate?.startsWith("2026-") ||
    rows?.length !== 20 ||
    new Set(rows.map((r) => r.team.id)).size !== 20
  )
    throw Error();
  return rows.map((r, i) => {
    if (
      r.position !== i + 1 ||
      ![
        "points",
        "playedGames",
        "won",
        "draw",
        "lost",
        "goalsFor",
        "goalsAgainst",
        "goalDifference",
      ].every((k) => Number.isInteger(r[k])) ||
      r.won + r.draw + r.lost !== r.playedGames ||
      r.goalsFor - r.goalsAgainst !== r.goalDifference
    )
      throw Error();
    return {
      id: r.team.id,
      code: r.team.tla,
      pos: r.position,
      n: [
        r.playedGames,
        r.won,
        r.draw,
        r.lost,
        r.goalsFor,
        r.goalsAgainst,
        r.goalDifference,
        r.points,
      ],
      form: r.form,
    };
  });
}
async function update() {
  const get = async (path) => {
    const r = await fetch(
      "https://api.football-data.org/v4/competitions/PL/" +
        path +
        "?season=2026",
      {
        headers: { "X-Auth-Token": process.env.FOOTBALL_DATA_TOKEN },
        signal: AbortSignal.timeout(4500),
      },
    );
    if (!r.ok) throw Error(r.status === 429 ? "limited" : "unavailable");
    return r.json();
  };
  const rows = table(await get("standings"));
  const data = await get("scorers").catch(() => null);
  const players =
    data?.season?.startDate?.startsWith("2026-") &&
    data.competition?.code === "PL" &&
    Array.isArray(data.scorers)
      ? data.scorers
          .filter(
            (p) =>
              Number.isSafeInteger(p.player?.id) &&
              typeof p.player.name === "string" &&
              rows.some((r) => r.id === p.team?.id && r.code === p.team?.tla),
          )
          .map((p) => ({
            id: p.player.id,
            name: p.player.name,
            position:
              typeof p.player.position === "string"
                ? p.player.position
                : undefined,
            club: p.team.tla,
            goals: p.goals,
            assists: p.assists,
            apps: p.playedMatches,
          }))
      : [];
  cache = { rows, players, time: Date.now() };
}
export async function handler(event) {
  if (event.httpMethod !== "GET")
    return {
      statusCode: 405,
      headers: { Allow: "GET", "Cache-Control": "no-store" },
      body: "",
    };
  if (process.env.FOOTBALL_DATA_TOKEN && Date.now() > retry) {
    retry = Date.now() + 900000;
    pending = update()
      .catch((e) => {
        failure = e.message === "limited" ? "limited" : "unavailable";
      })
      .finally(() => (pending = null));
  }
  await pending;
  const ok = cache && Date.now() - cache.time < 86400000;
  return {
    statusCode: ok ? 200 : 503,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public,max-age=60",
      "Netlify-CDN-Cache-Control": "public,s-maxage=900",
    },
    body: JSON.stringify(ok ? cache : { unavailable: true, reason: failure }),
  };
}
