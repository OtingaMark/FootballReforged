import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Timer } from "lucide-react";
import { TimeNotice } from "./Timezone";
import { countdown } from "./lib/time";
import { games, results, leaders, Timestamp } from "./matches";
import { useSession, logo } from "./session";
import { Team, useNow, Rules } from "./Football";
import { Fixture } from "./Fixture";
import { History } from "./Account";

function Standings({ preview = false }) {
  return (
    <table>
      <caption className="sr-only">Demo League season standings</caption>
      <thead>
        <tr>
          <th>#</th>
          <th>Player</th>
          {!preview && (
            <>
              <th>Picks</th>
              <th>Exact</th>
              <th>Accuracy</th>
            </>
          )}
          <th>Pts</th>
        </tr>
      </thead>
      <tbody>
        {leaders
          .slice(0, preview ? 5 : leaders.length)
          .map(([name, pts], i) => {
            const exact = [19, 18, 17, 16, 15, 14, 13][i];
            return (
              <tr className="rank" key={name}>
                <td>{i + 1}</td>
                <td>{name}</td>
                {!preview && (
                  <>
                    <td>50</td>
                    <td>{exact}</td>
                    <td>{exact * 2}%</td>
                  </>
                )}
                <td>{pts}</td>
              </tr>
            );
          })}
      </tbody>
    </table>
  );
}
export function Recent({ detail = false }) {
  const { pref } = useSession();
  return (
    <section id="results">
      {results.map((g, i) => (
        <article className="result" key={g.home}>
          <small>
            FT · <Timestamp utc={g.kickoff} zone={pref.zone} />
          </small>
          <div>
            <Team id={g.home} />
            <strong>{g.score}</strong>
            <Team id={g.away} />
          </div>
          {detail && (
            <p>
              {i
                ? "Example pick 1–1 · Correct goal difference · +3 pts"
                : "Example pick 1–0 · Exact score · +5 pts"}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
export function Matchday() {
  const { pref } = useSession();
  const now = useNow();
  const first = games[0];
  const remaining = countdown(first.kickoff, now);
  return (
    <>
      <div className="cover">
        <div className="wrap spread">
          <div>
            <div className="eyebrow">
              The matchday edit &nbsp; / &nbsp; Demo league · 18
            </div>
            <h1>
              Can Northbank
              <br /> <em>stop Eastport?</em>
            </h1>
            <p>
              Eastport push both full-backs high. Northbank have two quick
              wingers. One loose pass could decide it.
            </p>
            <Link className="primary" to="/fixtures?match=0">
              Make your call <ArrowRight size={19} />
            </Link>
          </div>
          <div className="feature">
            <small>Match of the round</small>
            <div className="duel">
              <Team id={0} />
              <b>VS</b>
              <Team id={1} />
            </div>
            <Timestamp utc={first.kickoff} zone={pref.zone} />
            <div className="clock">
              <Timer size={16} />
              {remaining ? "Picks close in " + remaining : "Predictions closed"}
            </div>
          </div>
        </div>
      </div>
      <div className="wrap columns page">
        <div>
          <div className="line">
            <h2>Next up</h2>
            <Link to="/fixtures">All fixtures →</Link>
          </div>
          <TimeNotice pref={pref} />
          {games.map((g) => (
            <Fixture key={g.home} game={g} now={now} />
          ))}
          <div className="line mt-10">
            <h2>Full time</h2>
            <Link to="/results">All results →</Link>
          </div>
          <Recent />
        </div>
        <div>
          <div className="line">
            <h2>Top five</h2>
            <Link to="/leaderboard">Full table →</Link>
          </div>
          <small>Demo standings · 2026/27</small>
          <Standings preview />
          <aside className="note">
            <img src={logo} alt="" />
            <small>Reforged verdict</small>
            <h3>Northbank 2–1 Eastport</h3>
            <p>
              We’re backing the counter. Watch the run to the far post when
              Eastport lose the ball.
            </p>
            <details>
              <summary>From the stands · Demo</summary>
              <p>
                Amani XI leads by four. One exact score could put The Gaffer top
                if Amani misses.
              </p>
            </details>
          </aside>
        </div>
      </div>
    </>
  );
}

export function Fixtures() {
  const { pref } = useSession();
  const now = useNow();
  const [params] = useSearchParams();
  return (
    <div className="wrap page">
      <small>Demo league · Matchday 18</small>
      <h1>Fixtures</h1>
      <TimeNotice pref={pref} />
      <div className="columns">
        <section>
          <h2>Make your picks</h2>
          {games.map((g) => (
            <Fixture
              key={g.home}
              game={g}
              now={now}
              initial={params.get("match") === String(g.home)}
            />
          ))}
          <p>Demo drafts stay in this tab. No points are awarded.</p>
          <Link className="more" to="/results">
            Completed matches →
          </Link>
        </section>
        <Rules />
      </div>
    </div>
  );
}
export function Results() {
  const { pref } = useSession();
  return (
    <div className="wrap page">
      <small>Matchday 17 · Demo league</small>
      <h1>Full time</h1>
      <TimeNotice pref={pref} />
      <div className="columns">
        <section>
          <h2>Results</h2>
          <Recent detail />
        </section>
        <section>
          <h2>Your outcomes</h2>
          <History completed />
        </section>
      </div>
    </div>
  );
}
export function Leaderboard({ daily }: { daily: React.ReactNode }) {
  return (
    <div className="wrap page">
      <h1>Leaderboards</h1>
      {daily}
      <h2>Predictor</h2>
      <small>Demo league · 2026/27 · Prediction points</small>
      <div className="podium">
        {leaders.slice(0, 3).map(([name, pts], i) => (
          <div key={name}>
            <b>0{i + 1}</b>
            <span>
              {name}
              <small>{pts} points</small>
            </span>
          </div>
        ))}
      </div>
      <div className="columns">
        <section>
          <h2>Season standings</h2>
          <Standings />
          <p>Accuracy is the share of picks that got the exact score.</p>
        </section>
        <Rules />
      </div>
    </div>
  );
}
