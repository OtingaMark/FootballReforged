import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TimeNotice } from "./Timezone";
import { useSession } from "./session";
import { Rules, useNow } from "./Football";
import { Fixture } from "./Fixture";
import { enabled } from "./matches";
import { open } from "./predictor";
import { useOnline } from "./Pwa";
import { supabase } from "./lib/supabase";
import "./predictor.css";

export function Picks({
  personal = false,
  results = false,
  short = false,
}: {
  personal?: boolean;
  results?: boolean;
  short?: boolean;
}) {
  const { games, user, verified, refresh, history } = useSession();
  const now = useNow();
  const online = useOnline();
  const [params] = useSearchParams();
  const [picked, choose] = useState("");
  const next = games.find((g) => open(g, now));
  const selected = games.find((g) => g.id === params.get("match"));
  const rounds = [...new Set(games.map((g) => g.round_start))];
  const current =
    picked ||
    selected?.round_start ||
    next?.round_start ||
    rounds[rounds.length - 1];
  const list = games.filter((g) => {
    if (results) return g.status === "finished";
    if (personal) {
      if (history.some((p) => p.fixture_id === g.id)) return true;
      try {
        return !!localStorage.getItem(
          "fr.pick.v1." + (user?.id || "guest") + "." + g.id,
        );
      } catch {
        return false;
      }
    }
    return g.round_start === current;
  });
  return (
    <>
      {!short && (
        <p className="feed" role="status">
          {!online ? (
            "Offline · schedule may be outdated. Drafts only."
          ) : verified ? (
            "Schedule connected"
          ) : enabled ? (
            "Updates unavailable · check kickoff before picking."
          ) : (
            <>
              Published schedule ·{" "}
              <a href="https://www.premierleague.com/en/news/4675097/all-380-fixtures-for-season-2026-27">
                Premier League
              </a>{" "}
              · 29 Dec 2026. Changes and results require an update.
            </>
          )}
          {online && enabled && !verified && (
            <button className="more" onClick={refresh}>
              Refresh
            </button>
          )}
          {!results && (
            <small>
              {user && enabled
                ? "Account picks lock at kickoff."
                : "Device only · unranked. " +
                  (!enabled ? "Account sync is not configured." : "")}
            </small>
          )}
        </p>
      )}
      {!personal && !results && (
        <label className="round-filter">
          Round starting
          <select value={current} onChange={(e) => choose(e.target.value)}>
            {rounds.map((r) => (
              <option key={r} value={r}>
                {r}
                {r === next?.round_start ? " · Next up" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {!next && !personal && !results && <p>No upcoming kickoff confirmed.</p>}
      {!list.length && (
        <p>
          {results ? "No verified final results available." : "No picks yet."}
        </p>
      )}
      {(short ? list.slice(-2) : list).map((g, i) => (
        <div key={(user?.id || "guest") + g.id}>
          {!short && (i === 0 || list[i - 1].round_start !== g.round_start) && (
            <small>
              Premier League · {g.season} · Round of {g.round_start}
            </small>
          )}
          <Fixture
            game={g}
            now={now}
            initial={
              personal || selected === g || (!i && params.get("match") === "0")
            }
          />
          <Link className="more" to={"/match/" + g.id}>
            Match centre →
          </Link>
        </div>
      ))}
    </>
  );
}
function Page({
  title,
  results = false,
}: {
  title: string;
  results?: boolean;
}) {
  const { pref } = useSession();
  return (
    <div className="wrap page">
      <small>Premier League · Predictor</small>
      <h1>{title}</h1>
      <TimeNotice pref={pref} />
      <div className="columns">
        <section>
          <Picks results={results} />
        </section>
        <section>
          <Rules />
          <Link className="more" to="/predictor/league">
            League table & club schedules →
          </Link>
          <Link className="more" to="/dashboard">
            My picks →
          </Link>
        </section>
      </div>
    </div>
  );
}
export function Matchday() {
  return <Page title="Matchday" />;
}
export function Fixtures() {
  return <Page title="Fixtures" />;
}
export function Results() {
  return <Page title="Full time" results />;
}
export function Recent() {
  return (
    <div id="results">
      <Picks results short />
    </div>
  );
}
type Row = { place: number; alias: string; total: number; mine: boolean };
export function Leaderboard({ daily }: { daily: React.ReactNode }) {
  const { verified, games, user } = useSession();
  const [week, select] = useState("");
  const [rows, set] = useState<Row[] | null>(null);
  const season = games[games.length - 1]?.season;
  useEffect(() => {
    let active = true;
    set(null);
    if (verified && season && supabase)
      void supabase
        .rpc("predictor_table", { year_label: season, week: week || null })
        .then(({ data, error }) => {
          if (active && !error) set(data);
        });
    return () => {
      active = false;
    };
  }, [verified, season, week, user?.id, games]);
  return (
    <div className="wrap page">
      <h1>Leaderboards</h1>
      {daily}
      <h2>Predictor</h2>
      {!verified ? (
        <p>Predictor rankings unavailable. Device picks are unranked.</p>
      ) : (
        <>
          <label className="round-filter">
            Standings
            <select value={week} onChange={(e) => select(e.target.value)}>
              <option value="">Season {season}</option>
              {[
                ...new Set(
                  games
                    .filter((g) => g.season === season)
                    .map((g) => g.round_start),
                ),
              ].map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <p>Top 50 and your position. Equal scores share rank.</p>
          {!rows ? (
            <p>Rankings unavailable or loading.</p>
          ) : !rows.length ? (
            <p>No scored picks yet.</p>
          ) : (
            rows.map((r) => (
              <div className="line rank" key={r.alias}>
                #{r.place} {r.alias} {r.mine && "· You"}
                <b>{r.total} pts</b>
              </div>
            ))
          )}
        </>
      )}
      <Rules />
    </div>
  );
}
