import { useEffect, useState } from "react";
import clubs from "./clubs.json";
import { Follow } from "./Following";
import { splits } from "./predictor";
import { Link, useSearchParams } from "react-router-dom";
import { open } from "./predictor";
import { useSession } from "./session";
import { Timestamp } from "./matches";
type Row = { code: string; pos: number; n: number[]; form?: string };
type Player = {
  id: number;
  name: string;
  club: string;
  goals?: number;
  assists?: number;
  apps?: number;
  position?: string;
};
export function League() {
  const { games, pref } = useSession();
  const [data, set] = useState<{
    rows: Row[];
    players: Player[];
    time: number;
  }>();
  const [params, route] = useSearchParams();
  const club = params.get("club") || "";
  const select = (code: string) => route(code ? { club: code } : {});
  const player = params.get("player");
  const profile = data?.players.find((p) => String(p.id) === player);
  const next = games.find(
    (g) => [g.home_code, g.away_code].includes(club) && open(g, Date.now()),
  );
  const [status, report] = useState("Loading standings…");
  const names: Record<string, string> = clubs;
  useEffect(() => {
    const controller = new AbortController();
    fetch("/.netlify/functions/league", { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        report(
          d.reason === "limited"
            ? "Provider rate limit reached. Try again later."
            : d.reason === "unconfigured"
              ? "Statistics feed not configured."
              : "Standings unavailable.",
        );
        if (
          d.rows?.length === 20 &&
          new Set(d.rows.map((r: Row) => r.code)).size === 20 &&
          d.rows.every((r: Row) => Object.hasOwnProperty.call(names, r.code))
        )
          set(d);
      })
      .catch(() => report("Standings unavailable."));
    return () => controller.abort();
  }, []);
  const rows =
    data?.rows ||
    Object.keys(names)
      .sort()
      .map((code) => ({ code, pos: 0, n: [], form: "" }));
  const selected = rows.find((r) => r.code === club);
  return (
    <div className="wrap page">
      <small>Premier League · 2026/27</small>
      <h1>League centre</h1>
      <Link to="/predictor">← Matchday</Link>
      <p className="feed">
        {data ? (
          <>
            Football data provided by the Football-Data.org API ·{" "}
            {Date.now() - data.time > 900000 ? "Stale snapshot" : "Cached"}{" "}
            <Timestamp
              utc={new Date(data.time).toISOString()}
              zone={pref.zone}
            />
          </>
        ) : (
          status + " Choose a club to see its schedule."
        )}
      </p>
      {player ? (
        <section>
          <Link to="/predictor/league">All clubs</Link>
          {profile ? (
            <>
              <h2>{profile.name}</h2>
              <Follow id={"player:" + profile.id} label={profile.name} />
              <Link className="more" to={"?club=" + profile.club}>
                {names[profile.club]} →
              </Link>
              <p>{profile.position || "Position unavailable"}</p>
              <div className="stats">
                <span>
                  {profile.goals ?? "—"}
                  <small>Goals</small>
                </span>
                <span>
                  {profile.assists ?? "—"}
                  <small>Assists</small>
                </span>
                <span>
                  {profile.apps ?? "—"}
                  <small>Appearances</small>
                </span>
              </div>
            </>
          ) : (
            <p>Player profile unavailable.</p>
          )}
        </section>
      ) : selected ? (
        <>
          <button className="more" onClick={() => select("")}>
            All clubs
          </button>
          <h2>{names[club]}</h2>
          {next && (
            <Link className="more" to={"/match/" + next.id}>
              Predict the next match →
            </Link>
          )}
          <Follow id={"club:" + club} label={names[club]} />
          {splits(games, club, selected.n[0])?.map((s) => (
            <p key={s.venue}>
              {s.venue} · {s.wins}W {s.draws}D {s.losses}L · Clean sheets{" "}
              {s.clean}
            </p>
          ))}
          {data && (
            <p>
              #{selected.pos} · {selected.n[7]} pts · Form{" "}
              {selected.form || "—"} · P W D L GF GA GD ·{" "}
              {selected.n.slice(0, 7).join(" / ")}
            </p>
          )}
          {games
            .filter(
              (g) =>
                g.season === "2026/27" &&
                [g.home_code, g.away_code].includes(club),
            )
            .map((g) => (
              <Link to={"/match/" + g.id} className="line" key={g.id}>
                <span>
                  {g.home_team} v {g.away_team}
                  <small>
                    {g.status === "finished"
                      ? g.home_score + "–" + g.away_score
                      : g.status === "scheduled" &&
                          Date.parse(g.kickoff_at) < Date.now()
                        ? "Result pending"
                        : g.status}
                  </small>
                </span>
                <Timestamp utc={g.kickoff_at} zone={pref.zone} />
              </Link>
            ))}
        </>
      ) : (
        <>
          <div style={{ overflowX: "auto" }} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {[
                    "#",
                    "Club",
                    "P",
                    "W",
                    "D",
                    "L",
                    "GF",
                    "GA",
                    "GD",
                    "Pts",
                    "Form",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code}>
                    <td>{r.pos || "—"}</td>
                    <td>
                      <button
                        style={{ minHeight: 44, textAlign: "left" }}
                        onClick={() => select(r.code)}
                      >
                        {r.code} · {names[r.code]}
                      </button>
                    </td>
                    {Array.from({ length: 8 }, (_, i) => (
                      <td key={i}>{r.n[i] ?? "—"}</td>
                    ))}
                    <td>{r.form || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2>Top scorers</h2>
          {data?.players.length ? (
            data.players.map((p) => (
              <p key={p.id}>
                <Follow id={"player:" + p.id} label={p.name} />
                <Link className="more" to={"?player=" + p.id}>
                  {p.name}
                </Link>{" "}
                · {p.club} · Goals {p.goals ?? "—"} · Assists {p.assists ?? "—"}{" "}
                · Apps {p.apps ?? "—"}
              </p>
            ))
          ) : (
            <p>Player statistics unavailable.</p>
          )}
        </>
      )}
    </div>
  );
}
