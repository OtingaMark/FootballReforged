import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "./lib/supabase";
import { logo, useSession } from "./session";
import { TimeNotice, TimezonePicker } from "./Timezone";
import { games, clubs, Timestamp } from "./matches";
import { Team } from "./Football";
import { InstallPanel, useOnline } from "./Pwa";

export function History({ completed = false }: { completed?: boolean }) {
  const { ready, user, history, error, pref } = useSession();
  const online = useOnline();
  if (!online) return <p>Reconnect to see personal predictions and scores.</p>;
  if (!ready) return <p role="status">Loading your picks…</p>;
  if (error) return <p role="alert">{error}</p>;
  if (!user)
    return (
      <p>
        <Link className="more" to="/login">
          Sign in
        </Link>{" "}
        to see your predictions and points.
      </p>
    );
  const rows = history.filter(
    (p) => !completed || p.fixtures.status === "finished",
  );
  if (!rows.length)
    return <p>No {completed ? "settled" : ""} predictions yet.</p>;
  return (
    <>
      {rows.map(({ fixtures: g, home_score: h, away_score: a, points }, i) => {
        const final =
          g.status === "finished" &&
          g.home_score !== null &&
          g.away_score !== null;
        const diff = Number(g.home_score) - Number(g.away_score);
        const outcome =
          h === g.home_score && a === g.away_score
            ? "Exact score"
            : diff === h - a
              ? "Goal difference"
              : Math.sign(h - a) === Math.sign(diff)
                ? "Correct outcome"
                : "Miss";
        return (
          <article className="py-4 border-b border-line" key={i}>
            <Timestamp utc={g.kickoff_at} zone={pref.zone} />
            <h3>
              {g.home_team} {final ? g.home_score + "–" + g.away_score : "vs"}{" "}
              {g.away_team}
            </h3>
            Your pick {h}–{a} ·{" "}
            {final ? outcome + " · " + points + " pts" : g.status}
          </article>
        );
      })}
    </>
  );
}

export function Dashboard() {
  const { user, history, ready, error, pref, drafts } = useSession();
  const finished = history.filter(
    (p) =>
      p.fixtures.status === "finished" &&
      p.fixtures.home_score !== null &&
      p.fixtures.away_score !== null,
  );
  const hits = finished.filter(
    (p) =>
      p.home_score === p.fixtures.home_score &&
      p.away_score === p.fixtures.away_score,
  );
  return (
    <div className="wrap page">
      <small>Dashboard</small>
      <h1>My matchday</h1>
      {!user && ready ? (
        <p>
          <Link className="more" to="/login">
            Sign in
          </Link>{" "}
          to track your season. Guest drafts stay in this tab.
        </p>
      ) : (
        ready &&
        !error && (
          <div className="stats">
            <span>
              {history.length}
              <small>Picks</small>
            </span>
            <span>
              {finished.reduce((sum, p) => sum + p.points, 0)}
              <small>Points</small>
            </span>
            <span>
              {finished.length
                ? Math.round((hits.length / finished.length) * 100) + "%"
                : "—"}
              <small>Exact scores</small>
            </span>
            <span>
              —<small>Unranked</small>
            </span>
          </div>
        )
      )}
      <div className="columns">
        <section>
          <h2>Next round · Demo</h2>
          {games.map((g) => (
            <Link
              key={g.home}
              to={"/fixtures?match=" + g.home}
              className="line"
            >
              <span className="teams">
                <Team id={g.home} />
                <Team id={g.away} />
              </span>
              <span className="text-right">
                <Timestamp utc={g.kickoff} zone={pref.zone} />
                <small>
                  {drafts[g.kickoff]
                    ? "Draft " + drafts[g.kickoff].join("–")
                    : "Make a pick →"}
                </small>
              </span>
            </Link>
          ))}
        </section>
        <section>
          <h2>Recent picks</h2>
          <History />
        </section>
      </div>
    </div>
  );
}

export function Profile({ games }: { games: React.ReactNode }) {
  const online = useOnline();
  const { user, pref } = useSession();
  const [error, setError] = useState("");
  const name =
    user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Guest";
  return (
    <div className="wrap page">
      <small>Profile & settings</small>
      <div className="flex items-center gap-5">
        <img className="w-20 rounded-full" src={logo} alt="" />
        <h1>{String(name)}</h1>
      </div>
      <div className="columns">
        <section>
          <h2>Account</h2>
          {user ? (
            <>
              <p>{user.email}</p>
              <p>
                Member since {new Date(user.created_at).toLocaleDateString()}
              </p>
              <button
                disabled={!online}
                className="more"
                onClick={async () => {
                  const res = await supabase?.auth.signOut();
                  setError(res?.error?.message ?? "");
                }}
              >
                Sign out
              </button>
              <p role="alert">{error}</p>
            </>
          ) : (
            <p>
              <Link to="/login" className="more">
                Sign in
              </Link>{" "}
              or{" "}
              <Link className="more" to="/register">
                create an account
              </Link>{" "}
              to sync your settings.
            </p>
          )}
          <h2 className="mt-10">Fixture timezone</h2>
          <TimeNotice pref={pref} />
          <TimezonePicker pref={pref} closeMenu={() => {}} />
          <InstallPanel />
        </section>
        <section>
          <h2>Prediction history</h2>
          <History />
          <Link className="more" to="/dashboard">
            Prediction performance →
          </Link>
          {games}
        </section>
      </div>
    </div>
  );
}

export function Auth({ register = false }: { register?: boolean }) {
  const online = useOnline();
  const [params] = useSearchParams();
  const { drafts, user } = useSession();
  const game = games.find((g) => String(g.home) === params.get("match"));
  const draft = game && drafts[game.kickoff];
  const search = game ? "?match=" + game.home : "";
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const title = register ? "Create account" : "Sign in";
  async function authenticate(data: FormData) {
    if (!supabase || !online || !navigator.onLine) return;
    setBusy(true);
    const credentials = {
      email: String(data.get("email")),
      password: String(data.get("password")),
    };
    try {
      const result = register
        ? await supabase.auth.signUp({
            ...credentials,
            options: { data: { display_name: data.get("name") } },
          })
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) setMessage(result.error.message);
      else if (result.data.session)
        navigate(game ? "/fixtures" + search : "/dashboard", { replace: true });
      else setMessage("Check your email to confirm your account.");
    } catch {
      setMessage("Couldn’t connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <div className="wrap">
        <section>
          <img
            src={logo}
            width="74"
            className="rounded-full"
            alt="Football Reforged"
          />
          <h1>{title}</h1>
          {game && draft && (
            <p>
              Your demo draft is here.{" "}
              <Link className="more" to={"/fixtures" + search}>
                {clubs[game.home][0]} {draft.join("–")} {clubs[game.away][0]} →
              </Link>
            </p>
          )}
          {user ? (
            <Link className="primary" to="/dashboard">
              My dashboard
            </Link>
          ) : (
            <>
              {!supabase && (
                <p role="status">
                  Accounts are offline in this preview. You can still try every
                  demo fixture.
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  authenticate(new FormData(e.currentTarget));
                }}
              >
                <fieldset disabled={!supabase || busy || !online}>
                  {register && (
                    <label>
                      Display name
                      <input name="name" required autoComplete="nickname" />
                    </label>
                  )}
                  <label>
                    Email
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      name="password"
                      autoComplete={
                        register ? "new-password" : "current-password"
                      }
                      minLength={6}
                      required
                    />
                  </label>
                  <button className="primary">
                    {busy ? "Please wait…" : title}
                  </button>
                </fieldset>
                <p role="status">{message}</p>
              </form>
              <Link
                className="more"
                to={(register ? "/login" : "/register") + search}
              >
                {register
                  ? "Already a member? Sign in"
                  : "New here? Create account"}
              </Link>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
