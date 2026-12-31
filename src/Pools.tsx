import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "./session";
import { supabase } from "./lib/supabase";
import { useOnline } from "./Pwa";
type Pool = { id: string; title: string; closed: boolean };
type View = Pool & {
  description: string;
  owner: boolean;
  code?: string;
  expires: string;
  rows: {
    ticket: string;
    mine: boolean;
    captain: boolean;
    name: string;
    played: number;
    points: number;
    rank: number;
    movement: number;
  }[];
};
export function Pools() {
  const { user } = useSession();
  const online = useOnline();
  return (
    <div className="wrap page">
      <small>Premier League · 2026/27</small>
      <h1>Private pools</h1>
      <p>
        Free, invite only. Your settled season picks count from the start of the
        season. Current scoring v1 awards the best matching tier only.{" "}
        <Link className="more" to="/rules-privacy">
          Rules & privacy
        </Link>
      </p>
      {!online ? (
        <p>Reconnect to manage private pools.</p>
      ) : !user ? (
        <Link to="/login" className="primary">
          Sign in for pools
        </Link>
      ) : (
        <Manager key={user.id} />
      )}
    </div>
  );
}
function Manager() {
  const [list, save] = useState<Pool[]>([]),
    [pool, view] = useState<View>(),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  const [code, type] = useState(location.hash.slice(1));
  async function action(
    op: string,
    pid?: string,
    value_text = "",
    details = "",
  ) {
    if (!supabase || busy) return;
    wait(true);
    say("");
    try {
      const call = async (
        op: string,
        pid?: string,
        value_text = "",
        details = "",
      ) => {
        const r = await supabase!.rpc("pool_action", {
          op,
          pid,
          value_text,
          details,
        });
        if (r.error || !r.data) throw Error();
        return r.data as View & { error?: string };
      };
      const r = await call(op, pid, value_text, details);
      if (r.error) {
        say(r.error);
        return;
      }
      if (op === "join") {
        type("");
        window.history.replaceState(
          window.history.state,
          "",
          location.pathname,
        );
      }
      const id = op === "leave" ? undefined : r.id || pid;
      if (id) {
        const p = op === "view" ? r : await call("view", id);
        view(p.error ? undefined : { ...p, id });
      } else view(undefined);
      const pools = op === "list" ? r : await call("list");
      if (Array.isArray(pools)) save(pools);
    } catch {
      view(undefined);
      say("Pools unavailable. Check your connection or try later.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void action("list");
  }, []);
  return (
    <>
      <p role="status">{busy ? "Updating…" : message}</p>
      <fieldset disabled={busy}>
        <div className="columns">
          <section>
            <h2>Your pools</h2>
            {list.map((p) => (
              <button
                className="line w-full"
                key={p.id}
                onClick={() => action("view", p.id)}
              >
                {p.title} {p.closed ? "· Closed" : "→"}
              </button>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void action("join", undefined, code.trim());
              }}
            >
              <label>
                Invite code
                <input
                  className="finder"
                  required
                  value={code}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              <button className="primary">Join pool</button>
            </form>
            <h2>Start a pool</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void action(
                  "create",
                  undefined,
                  String(f.get("title")),
                  String(f.get("about")),
                );
              }}
            >
              <label>
                Pool name
                <input
                  className="finder"
                  required
                  minLength={2}
                  maxLength={50}
                  name="title"
                />
              </label>
              <label>
                Description
                <input className="finder" name="about" maxLength={180} />
              </label>
              <button className="primary">Create pool</button>
            </form>
          </section>
          {pool && (
            <section>
              <h2>{pool.title}</h2>
              <p>{pool.description}</p>
              {pool.owner && !pool.closed && (
                <>
                  {pool.code && (
                    <label>
                      Private invite · expires{" "}
                      {new Date(pool.expires).toLocaleDateString()}
                      <input
                        className="finder"
                        readOnly
                        value={location.origin + "/pools#" + pool.code}
                        onFocus={(e) => e.target.select()}
                      />
                      <small>{pool.code}</small>
                    </label>
                  )}
                  {["renew", "revoke", "close"].map((op) => (
                    <button
                      key={op}
                      className="follow"
                      onClick={() =>
                        confirm(op + " " + pool.title + "?") &&
                        action(op, pool.id)
                      }
                    >
                      {op} {op === "close" ? "pool" : "invite"}
                    </button>
                  ))}
                </>
              )}
              <p>Movement since the previous settled round</p>
              {pool.rows.map((r) => (
                <div key={r.name}>
                  <div className="line">
                    <span>
                      #{r.rank} {r.mine ? "You" : r.name}{" "}
                      {r.captain ? "· Owner" : ""}
                      <small>
                        {r.played} settled · {r.movement > 0 ? "+" : ""}
                        {r.movement} places
                      </small>
                    </span>
                    <b>{r.points} pts</b>
                  </div>
                  {pool.owner &&
                    !pool.closed &&
                    !r.mine &&
                    ["transfer", "remove"].map((op) => (
                      <button
                        key={op}
                        className="follow"
                        onClick={() =>
                          confirm(op + " · " + r.name + "?") &&
                          action(op, pool.id, r.ticket)
                        }
                      >
                        {op === "transfer" ? "Make owner" : "Remove"}
                      </button>
                    ))}
                </div>
              ))}
              {!pool.owner && (
                <button
                  className="follow"
                  onClick={() =>
                    confirm("Leave pool?") && action("leave", pool.id)
                  }
                >
                  Leave pool
                </button>
              )}
            </section>
          )}
        </div>
      </fieldset>
    </>
  );
}
