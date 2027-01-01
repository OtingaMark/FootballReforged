import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TimeNotice } from "./Timezone";
import { useSession } from "./session";
import { Rules, useNow } from "./Football";
import { Fixture } from "./Fixture";
import { enabled } from "./matches";
import { open } from "./predictor";
import { useOnline } from "./Pwa";
import { Segment } from "./Competition";
import { countdown } from "./lib/time";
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
  // Earlier games in this round may already be locked. Resolve the next-match
  // shortcut by eligibility, preserving explicit links to completed fixtures.
  const requested = params.get("match");
  const selected =
    requested === "0" ? next : games.find((g) => g.id === requested);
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
          <Fixture game={g} now={now} initial={personal || selected === g} />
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
  const { pref, games, verified, user, history } = useSession();
  const now = useNow();
  const next = games.find((g) => open(g, now));
  const round = next?.round_start || games[games.length - 1]?.round_start;
  const available = games.filter((g) => open(g, now)).length;
  const finished = games.filter((g) => g.status === "finished").length;
  const settled = history.filter((p) => p.fixtures.status === "finished");
  return (
    <div className="wrap page football-page">
      <section className="football-hero">
        <div>
          <small>Premier League / 2026–27</small>
          <h1>{title}</h1>
          <p>
            {results
              ? "Verified full-time scores and how your predictions performed."
              : "The next fixtures, deadlines and picks in one calm matchday view."}
          </p>
        </div>
        <div className="football-hero-meta">
          <span>{round ? `Round starting ${round}` : "Round unavailable"}</span>
          <span>{verified ? "Schedule connected" : "Schedule not verified"}</span>
        </div>
      </section>
      <div className="matchday-stats" aria-label="Matchday summary">
        <div><b>{results ? finished : available}</b><small>{results ? "Finished" : "Available to predict"}</small></div>
        <div><b>{next ? countdown(next.prediction_deadline ?? next.kickoff_at, now) : "—"}</b><small>{next ? "Next deadline" : "No confirmed deadline"}</small></div>
        <div><b>{user ? settled.length : "Guest"}</b><small>{user ? "Settled picks" : "Device-only picks"}</small></div>
      </div>
      <TimeNotice pref={pref} />
      <div className="football-content">
        <section className="fixture-feed">
          <Picks results={results} />
        </section>
        <aside className="matchday-aside">
          <Rules />
          {!results && <Segment />}
          <Link className="more" to="/predictor/league">
            League table & club schedules →
          </Link>
          <Link className="more" to="/dashboard">
            My picks →
          </Link>
        </aside>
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
export function Leaderboard({ daily }: { daily: React.ReactNode }) {
  return (
    <div className="wrap page">
      <h1>Leaderboards</h1>
      <Segment table />
      <Rules />
      {daily}
    </div>
  );
}
