import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "./lib/supabase";
import { useSession } from "./session";
import { useOnline } from "./Pwa";
import { Timestamp } from "./matches";
type Week = {
  round_start: string;
  submitted: number;
  settled: number;
  exacts: number;
  outcomes: number;
  points: number;
};
type State = {
  handle: string | null;
  alerts: string[];
  sharing: boolean;
  quiet: number;
  wake: number;
  goal: boolean;
  week: string;
  season: Week[] | null;
  links:
    | {
        handle: string;
        accepted: boolean;
        outgoing: boolean;
        goal: boolean | null;
        proposed: boolean | null;
        together: boolean | null;
      }[]
    | null;
  inbox: { stamp: string; body: string; seen: boolean }[] | null;
};
export function Circle() {
  const { user } = useSession(),
    online = useOnline();
  return (
    <div className="wrap page">
      <small>Private · Football Reforged</small>
      <h1>My circle</h1>
      {!online ? (
        <p>Reconnect for your inbox and friends.</p>
      ) : user ? (
        <Desk key={user.id} />
      ) : (
        <Link className="primary" to="/login">
          Sign in to connect
        </Link>
      )}
    </div>
  );
}
function Desk() {
  const { pref } = useSession();
  const [s, set] = useState<State>(),
    [msg, say] = useState(""),
    [found, select] = useState(""),
    [busy, wait] = useState(false);
  const [pools, list] = useState<
    { id: string; title: string; closed: boolean }[]
  >([]);
  async function act(op: string, fan = "", detail = "") {
    if (!supabase || busy) return;
    wait(true);
    say("");
    try {
      const r = await supabase.rpc("circle", { op, fan, detail });
      const reply = r.data as State & { error?: string; found?: string };
      if (r.error || !reply) throw Error();
      if (reply.error) {
        say(reply.error);
        select("");
        return;
      }
      if (op === "find") {
        select(reply.found || "");
        return;
      }
      if (op === "read") {
        set(reply);
        return;
      }
      select("");
      const fresh = await supabase.rpc("circle", { op: "read" });
      if (fresh.error || !fresh.data) throw Error();
      set(fresh.data as State);
      say(
        op === "invite"
          ? "Invite processed. Quiet hours may suppress it."
          : "Updated.",
      );
    } catch {
      say("Circle unavailable. Please try again later.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void act("read");
    void supabase?.rpc("pool_action", { op: "list" }).then((r) => {
      if (Array.isArray(r.data)) list(r.data);
    });
  }, []);
  const weeks = s?.season || [],
    sum = (k: Exclude<keyof Week, "round_start">) =>
      weeks.reduce((n, w) => n + w[k], 0);
  const best = weeks
    .filter((w) => w.settled)
    .sort((a, b) => b.points - a.points)[0];
  const preview =
    "Premier League 2026/27 · " +
    sum("points") +
    " pts · " +
    sum("exacts") +
    " exact scores · Football Reforged";
  return (
    <>
      <p role="status">{busy ? "Updating…" : msg}</p>
      {!s ? (
        <button className="follow" disabled={busy} onClick={() => act("read")}>
          Refresh
        </button>
      ) : (
        <fieldset disabled={busy}>
          <div className="columns">
            <section>
              <h2>Friends</h2>
              <p>
                Optional public handle · exact search only. Your friend list
                stays private. Never use your email. Handles are fixed once
                chosen.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(
                    s.handle ? "find" : "handle",
                    String(new FormData(e.currentTarget).get("fan")),
                  );
                  e.currentTarget.reset();
                }}
              >
                <label>
                  {s.handle
                    ? "Signed in as @" + s.handle + " · Find by exact handle"
                    : "Choose a public handle"}
                  <input
                    className="finder"
                    name="fan"
                    defaultValue={
                      s.handle
                        ? new URLSearchParams(location.search).get("handle") ||
                          ""
                        : ""
                    }
                    required
                    minLength={4}
                    maxLength={20}
                    pattern="[a-z][a-z0-9_]{3,19}"
                    placeholder="4–20 lowercase letters, digits or _"
                  />
                </label>
                <button className="primary">
                  {s.handle ? "Search" : "Publish handle"}
                </button>
              </form>
              {found && (
                <button
                  className="follow"
                  onClick={() => act("request", found)}
                >
                  Request @{found}
                </button>
              )}
              <h2>Weekly goal</h2>
              <p>
                One settled Premier League pick during the UTC week starting{" "}
                {s.week}.{" "}
                {s.goal
                  ? "Goal complete."
                  : "Take a week off whenever you like."}
              </p>
              <Link className="more" to="/predictor">
                Open Predictor →
              </Link>
              {s.links?.map((f) => (
                <article key={f.handle}>
                  <h3>@{f.handle}</h3>
                  {f.accepted ? (
                    <>
                      {f.goal && <p>Weekly goal complete</p>}
                      {f.together ? (
                        <p>Playing together this week</p>
                      ) : f.proposed === null ? (
                        <button
                          className="follow"
                          onClick={() => act("challenge", f.handle)}
                        >
                          Invite to weekly goal
                        </button>
                      ) : f.proposed ? (
                        "Goal invited"
                      ) : (
                        <button
                          className="follow"
                          onClick={() => act("play", f.handle)}
                        >
                          Join goal
                        </button>
                      )}
                      {pools
                        .filter((p) => !p.closed)
                        .map((p) => (
                          <button
                            className="follow"
                            key={p.id}
                            onClick={() => act("invite", f.handle, p.id)}
                          >
                            Invite to {p.title}
                          </button>
                        ))}
                    </>
                  ) : (
                    !f.outgoing && (
                      <button
                        className="follow"
                        onClick={() => act("accept", f.handle)}
                      >
                        Accept
                      </button>
                    )
                  )}
                  <button
                    className="follow"
                    onClick={() => act("remove", f.handle)}
                  >
                    {f.accepted
                      ? "Remove"
                      : f.outgoing
                        ? "Cancel request"
                        : "Decline"}
                  </button>
                  <button
                    className="follow"
                    onClick={() => {
                      const why = prompt("Report reason · 3–240 characters");
                      if (why) void act("report", f.handle, why);
                    }}
                  >
                    Report
                  </button>
                  <button
                    className="follow"
                    onClick={() =>
                      confirm("Block this account?") && act("block", f.handle)
                    }
                  >
                    Block
                  </button>
                </article>
              ))}
              <h2>Season review</h2>
              <p>
                {sum("submitted")} submitted · {sum("settled")} settled ·{" "}
                {sum("outcomes")} correct outcomes
              </p>
              {best && (
                <>
                  <p>
                    Best round {best.round_start} · {best.points} pts · Season
                    average {(sum("points") / sum("settled")).toFixed(2)}
                  </p>
                  <details>
                    <summary>Preview share text</summary>
                    <p>{preview}</p>
                    <button
                      className="follow"
                      onClick={() =>
                        navigator.clipboard
                          .writeText(preview)
                          .then(() => say("Copied"))
                          .catch(() => say("Copy manually from preview"))
                      }
                    >
                      Copy recap
                    </button>
                  </details>
                </>
              )}
              {weeks.map((w) => (
                <p key={w.round_start}>
                  {w.round_start} · {w.points} pts
                </p>
              ))}
            </section>
            <section>
              <h2>Inbox</h2>
              <p>Latest 50 · 30 days</p>
              {s.inbox?.map((i) => (
                <p key={i.stamp}>
                  {!i.seen && <b>New · </b>}
                  {i.body}
                  <br />
                  <Timestamp utc={i.stamp} zone={pref.zone} />
                </p>
              )) ?? "No updates yet."}
              <button className="follow" onClick={() => act("seen")}>
                Mark all read
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void act(
                    "preferences",
                    "",
                    JSON.stringify({
                      sharing: f.has("sharing"),
                      alerts: f.getAll("alert"),
                      quiet: +String(f.get("quiet")),
                      wake: +String(f.get("wake")),
                      zone: pref.zone,
                    }),
                  );
                }}
              >
                <h2>Preferences</h2>
                <label className="line">
                  Share weekly completion with friends
                  <input
                    type="checkbox"
                    name="sharing"
                    defaultChecked={s.sharing}
                  />
                </label>
                {["friends", "picks", "pools"].map((c) => (
                  <label key={c} className="line">
                    {c} alerts
                    <input
                      type="checkbox"
                      name="alert"
                      value={c}
                      defaultChecked={s.alerts.includes(c)}
                    />
                  </label>
                ))}
                <p>Quiet hours · {pref.zone} · same hour disables quiet time</p>
                <label>
                  From
                  <input
                    className="finder"
                    type="number"
                    required
                    name="quiet"
                    min={0}
                    max={23}
                    defaultValue={s.quiet}
                  />
                </label>
                <label>
                  Until
                  <input
                    className="finder"
                    type="number"
                    required
                    name="wake"
                    min={0}
                    max={23}
                    defaultValue={s.wake}
                  />
                </label>
                <button className="primary">Save preferences</button>
              </form>
            </section>
          </div>
        </fieldset>
      )}
    </>
  );
}
