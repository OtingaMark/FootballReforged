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
        if (live)
          set(!error && data ? { owner, data: data as Board } : undefined);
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
    { pref } = useSession();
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
