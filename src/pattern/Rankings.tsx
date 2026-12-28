import { useOnline } from "../Pwa";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useSession } from "../session";
import { limit, validName, version } from "./arena";

type Row = { rank: number; points: number; alias: string; mine?: boolean };
type Page = { rows: Row[]; me: Row | null; version: string };
async function rankings(
  page: number,
  signal: AbortSignal,
  entry?: { name: string; moves: number[] },
): Promise<Page> {
  if (!supabase) throw Error("Global rankings are not configured here.");
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  const res = await fetch("/.netlify/functions/pattern?page=" + page, {
    signal,
    cache: "no-store",
    method: entry ? "POST" : "GET",
    headers: token ? { Authorization: "Bearer " + token } : {},
    body: entry ? JSON.stringify({ ...entry, version }) : undefined,
  });
  if (res.status === 409) throw Error("That public name is taken.");
  if (res.status === 429) throw Error("Wait five seconds and retry.");
  if (!res.ok || !res.headers.get("content-type")?.includes("application/json"))
    throw Error("Rankings unavailable. Try again later.");
  const data = await res.json();
  if (data.version !== version || !Array.isArray(data.rows))
    throw Error("Unsupported ranking version.");
  return data;
}
export function Rankings({
  best,
  run,
  start,
}: {
  best: number;
  run?: number[];
  start: () => void;
}) {
  const { user } = useSession();
  const online = useOnline();
  const [page, change] = useState(0);
  const [attempt, retry] = useState(0);
  const [board, show] = useState<Page>();
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const [sent, confirm] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    show(undefined);
    say("");
    if (!online) return;
    wait(true);
    rankings(page, c.signal)
      .then((data) => {
        if (!c.signal.aborted) show(data);
      })
      .catch((e) => {
        if (!c.signal.aborted) say(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) wait(false);
      });
    return () => c.abort();
  }, [user?.id, page, attempt, online]);
  return (
    <>
      <p>Global · All time · {version}</p>
      <p>
        One fixed pitch. {limit} moves or until stuck. 100 per triangle. No
        hints or undo.
      </p>
      <button onClick={start}>Start Arena</button>
      <p>Device best · {best}</p>
      <h3>My position</h3>
      {!user ? (
        <p>Sign in to post an Arena finish.</p>
      ) : online && board ? (
        <p>
          {board.me
            ? "#" +
              board.me.rank +
              " · " +
              board.me.alias +
              " · " +
              board.me.points +
              " pts"
            : "No verified score yet."}
        </p>
      ) : null}
      {user && run && online && board && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name"));
            if (!validName(name)) {
              say(
                "Use 3–16 letters, digits or underscores, starting with a letter.",
              );
              return;
            }
            wait(true);
            say("");
            try {
              const data = await rankings(0, AbortSignal.timeout(15000), {
                name,
                moves: run,
              });
              change(0);
              show(data);
              confirm(true);
            } catch (e) {
              say((e as Error).message);
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Public nickname · avoid personal information
            <input
              name="name"
              required
              minLength={3}
              maxLength={16}
              defaultValue={board.me?.alias || ""}
            />
          </label>
          <button disabled={busy || sent}>
            {sent ? "Score submitted" : "Submit run & update name"}
          </button>
        </form>
      )}
      <h3>Global</h3>
      <p role="status">
        {!online
          ? "Offline. Global positions unavailable."
          : busy
            ? "Checking rankings…"
            : message || (!board?.rows.length ? "No scores on this page." : "")}
      </p>
      {online &&
        !busy &&
        board &&
        board.rows.slice(0, 20).map((r) => (
          <div key={r.alias} className={"xi-rank " + (r.mine ? "mine" : "")}>
            <span>
              #{r.rank} {r.alias}
              {r.mine ? " (you)" : ""}
            </span>
            <b>{r.points}</b>
          </div>
        ))}
      {online && (
        <div className="xi-tools">
          {page > 0 && (
            <button disabled={busy} onClick={() => change(page - 1)}>
              Previous
            </button>
          )}
          <button disabled={busy} onClick={() => retry(attempt + 1)}>
            Refresh
          </button>
          {board && board.rows.length > 20 && (
            <button disabled={busy} onClick={() => change(page + 1)}>
              Next page
            </button>
          )}
        </div>
      )}
    </>
  );
}
