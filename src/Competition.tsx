import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { useSession } from "./session";
import { enabled, Timestamp } from "./matches";
import { supabase } from "./lib/supabase";
import { useNow } from "./Football";
import { countdown } from "./lib/time";
import "./competition.css";

type Board = {
  state: "scheduled" | "open" | "locked" | "settling" | "complete";
  start: string | null;
  fixtures: Record<string, number> | null;
  rows: { place: number; alias: string; total: number; mine: boolean }[] | null;
};
const Context = createContext<Board | null>(null);
// An unavailable RPC must not be interpreted as an open or practice window.
function isBoard(value: unknown): value is Board {
  const data = value as Board | null;
  return (
    !!data &&
    ["scheduled", "open", "locked", "settling", "complete"].includes(
      data.state,
    ) &&
    (data.state === "scheduled" ||
      (!!data.fixtures &&
        typeof data.fixtures === "object" &&
        Object.values(data.fixtures).every(
          (gw) => Number.isInteger(gw) && gw >= 20 && gw <= 38,
        ))) &&
    (data.rows == null || Array.isArray(data.rows))
  );
}
export const useBoardState = () => useContext(Context);

export function Competition({ children }: { children: ReactNode }) {
  const { verified, user, games } = useSession();
  const [board, set] = useState<{ owner?: string; data: Board }>();
  const owner = user?.id;
  useEffect(() => {
    let live = true;
    if (!enabled || !verified || !supabase) {
      set(undefined);
      return;
    }
    // Refresh with the authoritative schedule, never infer a week from a date.
    void supabase
      .rpc("second_half", {})
      .abortSignal(AbortSignal.timeout(10000))
      .then(({ data, error }) => {
        if (live) set(!error && isBoard(data) ? { owner, data } : undefined);
      });
    return () => {
      live = false;
    };
  }, [verified, owner, games]);
  return (
    <Context.Provider
      value={verified && board?.owner === owner ? (board?.data ?? null) : null}
    >
      {children}
    </Context.Provider>
  );
}

export function Segment({ table = false }: { table?: boolean }) {
  const board = useBoardState(),
    now = useNow(),
    { pref, history, ready, error, refresh } = useSession();
  if (enabled && !board)
    return (
      <section className="segment">
        <h2>Competition status unconfirmed</h2>
        <p>
          Account submissions are paused until the schedule and competition are
          verified. Drafts stay on this device.
        </p>
        <button type="button" className="more" onClick={refresh}>
          Retry competition check
        </button>
      </section>
    );
  const settled = history
    .filter(
      (p) =>
        p.second_half_entry &&
        p.fixtures.status === "finished" &&
        board?.fixtures?.[p.fixture_id],
    )
    .sort((a, b) => a.fixtures.kickoff_at.localeCompare(b.fixtures.kickoff_at));
  const last = settled[settled.length - 1];
  const week = last && board?.fixtures?.[last.fixture_id];
  const scheduled = !board || board.state === "scheduled";
  const me = board?.rows?.find((r) => r.mine);
  return (
    <section className="segment">
      <small>Premier League · 2026/27 · GW20–38</small>
      <div className="line">
        <h2>
          {scheduled
            ? "Competition locked"
            : board.state === "complete"
              ? "Final standings"
              : "Competition · " + board.state}
        </h2>
        {!table && <Link to="/leaderboard">Standings →</Link>}
      </div>
      {scheduled ? (
        <>
          <p>
            PRACTICE · Picks do not count towards competition points, FRC or
            prizes.
          </p>
          {board?.start && Date.parse(board.start) > now ? (
            <p>
              First kickoff · <Timestamp utc={board.start} zone={pref.zone} /> ·{" "}
              {countdown(board.start, now)}
            </p>
          ) : (
            <p>Awaiting verified GW20 schedule and opening approval.</p>
          )}
          {table && (
            <p>Predictor rankings unavailable. Device picks are unranked.</p>
          )}
        </>
      ) : (
        <>
          <p>
            Only eligible account picks count. Each fixture locks at kickoff.
          </p>
          {me && (
            <p>
              Your rank · #{me.place} · {me.total} pts
            </p>
          )}
          {ready && !error && week && board.state !== "complete" && (
            <details className="score-help">
              <summary>
                GW{week} ·{" "}
                {settled
                  .filter((p) => board.fixtures?.[p.fixture_id] === week)
                  .reduce((n, p) => n + p.points, 0)}{" "}
                pts · My form
              </summary>
              <p>
                {settled.length} settled ·{" "}
                {Math.round(
                  (100 * settled.filter((p) => p.points === 5).length) /
                    settled.length,
                )}
                % exact
              </p>
              <p>
                Recent points, oldest first ·{" "}
                {settled
                  .slice(-5)
                  .map((p) => p.points)
                  .join(" → ")}
              </p>
            </details>
          )}
          {table &&
            (!board.rows?.length ? (
              <p>No confirmed scores yet.</p>
            ) : (
              board.rows.map((r) => (
                <div className="line rank" key={r.place}>
                  #{r.place} {r.alias} {r.mine && "· You"}
                  <b>{r.total} pts</b>
                </div>
              ))
            ))}
        </>
      )}
    </section>
  );
}
