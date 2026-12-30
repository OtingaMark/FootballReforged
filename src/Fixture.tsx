import { useState } from "react";
import { Community } from "./Community";
import { useBoardState } from "./Competition";
import { useSession, type Draft } from "./session";
import { useOnline } from "./Pwa";
import { open, valid, tier, previewPoints, type Game } from "./predictor";
import { Timestamp, enabled } from "./matches";
import { countdown } from "./lib/time";
import { supabase } from "./lib/supabase";
type Entry = { draft?: Draft; saved?: Draft };
function read(key: string): Entry {
  try {
    const p = JSON.parse(localStorage.getItem(key) || "{}");
    const pair = (v: unknown) =>
      Array.isArray(v) &&
      v.length === 2 &&
      v.every((x) => typeof x === "string");
    return {
      draft: pair(p.draft) ? p.draft : undefined,
      saved: pair(p.saved) && p.saved.every(valid) ? p.saved : undefined,
    };
  } catch {
    return {};
  }
}
export function Fixture({
  game: g,
  now,
  initial = false,
}: {
  game: Game;
  now: number;
  initial?: boolean;
}) {
  const { pref, user, history, ready, reload, verified, error } = useSession();
  const online = useOnline();
  const key = "fr.pick.v1." + (user?.id || "guest") + "." + g.id;
  const [entry, set] = useState(() => read(key));
  const [expanded, toggle] = useState(initial);
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const remote = history.find((p) => p.fixture_id === g.id);
  const account = !!user && enabled;
  const board = useBoardState();
  const week = account && board?.fixtures?.[g.id];
  const competitive = !!week && board?.state === "open";
  const unavailable =
    account &&
    (!verified ||
      !board ||
      !!error ||
      (!!week && board.state !== "scheduled" && !competitive));
  const saved: Draft | undefined = account
    ? remote
      ? [String(remote.home_score), String(remote.away_score)]
      : undefined
    : entry.saved;
  const scores: Draft = entry.draft ?? saved ?? ["", ""];
  const editable = open(g, now);
  const deadline = g.prediction_deadline ?? g.kickoff_at;
  const final =
    g.status === "finished" && g.home_score !== null && g.away_score !== null;
  // Keep an unsent draft separate from the prediction that actually settled.
  const result =
    final && saved
      ? ([
          Number(saved[0]),
          Number(saved[1]),
          g.home_score!,
          g.away_score!,
        ] as const)
      : null;
  const synced =
    remote?.fixtures.status === "finished" &&
    remote.fixtures.home_score === g.home_score &&
    remote.fixtures.away_score === g.away_score;
  function changeScore(side: number, value: string) {
    const draft: Draft = [...scores];
    draft[side] = value;
    store({ ...entry, draft });
  }
  const status = entry.draft
    ? "Unsaved draft"
    : saved
      ? account
        ? "Saved to account"
        : "Saved on device"
      : "Predict";
  function store(next: Entry) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      say("");
    } catch {
      if (next.draft) set(next);
      say("Device storage unavailable. Keep this page open.");
    }
  }
  async function submit() {
    if (!open(g, Date.now()) || !navigator.onLine || busy || !ready) return;
    if (!scores.every(valid)) {
      say("Enter a whole number from 0 to 20 for each team.");
      return;
    }
    if (!account) {
      store({ saved: scores });
      return;
    }
    if (unavailable || !supabase) return;
    wait(true);
    try {
      const reply = await supabase
        .rpc("save_checked_pick", {
          game: g.id,
          h: +scores[0],
          a: +scores[1],
          expected_kickoff: g.kickoff_at,
          competitive,
        })
        .abortSignal(AbortSignal.timeout(12000));
      if (reply.error?.code === "P0001") {
        say(
          "Pick not saved. Check the updated kickoff and competition status before retrying.",
        );
        return;
      }
      if (reply.error) throw Error();
      store({});
      reload();
      say("Account save confirmed.");
    } catch {
      say(
        "Save unconfirmed. Check your connection and the deadline before retrying.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <article className="pick">
      <button
        className="match"
        aria-expanded={expanded}
        onClick={() => toggle(!expanded)}
      >
        <span className="pick-clubs">
          <small>
            {account && !board
              ? "Entry status unconfirmed"
              : week &&
                  board?.state !== "scheduled" &&
                  (!remote || remote.second_half_entry)
                ? "Competition · GW" + week
                : week && board?.state === "open" && remote && editable
                  ? "PRACTICE · resubmit to enter GW" + week
                  : "PRACTICE"}
          </small>
          <b>{g.home_team}</b>
          <b>{g.away_team}</b>
        </span>
        <span className="when">
          <Timestamp utc={g.kickoff_at} zone={pref.zone} />
          <small>
            {editable
              ? status
              : g.status === "scheduled"
                ? "Locked"
                : g.status === "live" && !verified
                  ? "Status unavailable"
                  : g.status}
            {saved && " · " + saved.join("–")}
          </small>
        </span>
        {final && (
          <strong>
            {g.home_score}–{g.away_score}
          </strong>
        )}
      </button>
      {expanded && final && (
        <div className="settled">
          <strong>
            Full time · {g.home_score}–{g.away_score}
          </strong>
          {!verified && <p>Last known result · updates unavailable</p>}
          {saved && result && (
            <>
              <p>Your pick · {saved.join("–")}</p>
              {account && !synced ? (
                <p>Awaiting account settlement. Refresh for points.</p>
              ) : (
                <p>
                  <b>{remote?.points ?? previewPoints(...result)} pts</b> ·{" "}
                  {tier(...result, remote?.points)}
                  {!account && " · practice estimate only"}
                </p>
              )}
            </>
          )}
          {entry.draft && <p>Unsubmitted draft excluded.</p>}
        </div>
      )}
      {expanded && !final && (
        <form
          className="draft"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p>
            Deadline · <Timestamp utc={deadline} zone={pref.zone} />
          </p>
          <strong>
            {editable
              ? "Editable · Closes in " + countdown(deadline, now)
              : "Predictions closed"}
          </strong>
          {editable && (
            <details className="score-help">
              <summary>Scoring · 5 / 3 / 2 / 1 / 0</summary>
              <p>
                First matching rule only. Exact score 5, same signed goal
                difference (home minus away) 3, right outcome 2, one team’s
                goals right 1, otherwise 0. A zero counts too.
              </p>
              <p>
                If it ends 2–1, a 1–1 pick earns 1 for away goals. A 2–0 pick
                earns 2 for a home win.
              </p>
            </details>
          )}
          <div className="pick-inputs">
            {[g.home_team, g.away_team].map((name, i) => (
              <div className="score-side" key={name}>
                <label>
                  {i ? "Away" : "Home"} · {name}
                  <input
                    required
                    disabled={!editable || busy}
                    inputMode="numeric"
                    type="number"
                    min="0"
                    max="20"
                    value={scores[i]}
                    onChange={(e) => changeScore(i, e.target.value)}
                  />
                </label>
                {editable && (
                  <div className="adjust">
                    {[-1, 1].map((step) => (
                      <button
                        key={step}
                        type="button"
                        aria-label={
                          (step < 0 ? "Decrease " : "Increase ") +
                          name +
                          " goals"
                        }
                        disabled={
                          busy ||
                          (step < 0 ? !(+scores[i] > 0) : +scores[i] >= 20)
                        }
                        onClick={() =>
                          changeScore(
                            i,
                            String(
                              Math.min(
                                20,
                                Math.max(0, Math.trunc(+scores[i]) + step),
                              ),
                            ),
                          )
                        }
                      >
                        {step < 0 ? "−" : "+"}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            className="primary disabled:opacity-50"
            disabled={!editable || !ready || busy || !online || unavailable}
          >
            {busy
              ? "Saving…"
              : !editable
                ? "Closed"
                : !online
                  ? "Offline · drafts only"
                  : unavailable
                    ? "Account save unavailable"
                    : !account
                      ? "Save practice pick on device"
                      : competitive
                        ? "Submit competition pick"
                        : "Save practice pick to account"}
          </button>
          <p role="status">
            {message ||
              (!online
                ? "Offline · drafts only"
                : unavailable
                  ? "Account submission unavailable · drafts only"
                  : entry.draft
                    ? "Unsaved changes · draft on device"
                    : saved
                      ? status
                      : account
                        ? "Save to your account"
                        : "Device only · unranked")}
          </p>
        </form>
      )}
      {expanded && <Community game={g} locked={now >= Date.parse(deadline)} />}
    </article>
  );
}
