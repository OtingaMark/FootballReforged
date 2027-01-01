import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import clubs from "./clubs.json";
import { useSession } from "./session";
import { useOnline } from "./Pwa";
import { supabase } from "./lib/supabase";
import { open, type Game } from "./predictor";
import { Timestamp } from "./matches";
import { useNow } from "./Football";
import { countdown } from "./lib/time";
import { guestBeta } from "./GuestBeta";
import "./companion.css";

// Enable only after two-account checks on the hosted follows policies.
const accountFollows = import.meta.env.VITE_ACCOUNT_FOLLOWS === "true";
const storage = "fr.follow.guest.v1";
const catalog: Record<string, string> = {
  PL: "Premier League",
  ...Object.fromEntries(
    Object.entries(clubs).map(([code, name]) => ["club:" + code, name]),
  ),
};
function local() {
  try {
    const list = JSON.parse(localStorage.getItem(storage) || "[]");
    return Array.isArray(list)
      ? list.filter(
          (x: unknown) =>
            typeof x === "string" && /^(PL|club:[A-Z]{3}|player:\d+)$/.test(x),
        )
      : [];
  } catch {
    return [];
  }
}
const Context = createContext({
  club: "",
  favourite: (_club: string) => {},
  items: [] as string[],
  busy: true,
  status: "",
  change: (_id: string) => {},
});
export const useFollowing = () => useContext(Context);
export function Following({ children }: { children: ReactNode }) {
  const { user, ready } = useSession(),
    online = useOnline();
  const owner = user?.id;
  const key = "fr.club." + (owner || "guest");
  const [selection, pick] = useState({ key: "", club: "" });
  useEffect(() => {
    try {
      const value = localStorage.getItem(key) || "";
      pick({
        key,
        club: Object.prototype.hasOwnProperty.call(clubs, value) ? value : "",
      });
    } catch {
      pick({ key, club: "" });
    }
  }, [key]);
  function favourite(club: string) {
    pick({ key, club });
    try {
      localStorage.setItem(key, club);
    } catch {
      /* Remains available until reload. */
    }
  }
  const [state, set] = useState<{
    owner?: string;
    items: string[];
    status: string;
    busy: boolean;
  }>({ items: [], status: "", busy: true });
  useEffect(() => {
    let alive = true;
    const db = supabase;
    if (!owner) set({ items: local(), busy: !ready, status: "" });
    else if (!accountFollows)
      set({
        owner,
        items: [],
        busy: true,
        status: "Account follows are unavailable.",
      });
    else if (!db || !online)
      set({
        owner,
        items: [],
        busy: true,
        status: "Reconnect for account follows.",
      });
    else {
      set({ owner, items: [], busy: true, status: "Loading follows…" });
      void db
        .from("follows")
        .select("entity")
        .eq("member", owner)
        .limit(250)
        .then(({ data, error }) => {
          if (alive)
            set({
              owner,
              items: data?.map((r) => r.entity) || [],
              busy: !!error,
              status: error ? "Account follows unavailable." : "",
            });
        });
    }
    return () => {
      alive = false;
    };
  }, [owner, ready, online]);
  async function change(id: string) {
    if (state.busy || state.owner !== owner) return;
    const remove = state.items.includes(id);
    const items = remove
      ? state.items.filter((x) => x !== id)
      : [...state.items, id];
    set({ ...state, items, busy: true, status: "" });
    let failed = false;
    try {
      if (!owner) localStorage.setItem(storage, JSON.stringify(items));
      else {
        if (!supabase || !online) throw Error();
        const q = supabase.from("follows");
        const r = await (remove
          ? q.delete().eq("member", owner).eq("entity", id)
          : q.insert({ member: owner, entity: id }));
        failed = !!r.error;
      }
    } catch {
      failed = true;
    }
    set((prev) =>
      prev.owner !== owner
        ? prev
        : {
            owner,
            items: failed ? state.items : items,
            busy: false,
            status: failed ? "Change was not saved. Try again." : "",
          },
    );
  }
  return (
    <Context.Provider
      value={{
        ...(state.owner === owner
          ? state
          : { items: [], busy: true, status: "" }),
        change,
        club: selection.key === key ? selection.club : "",
        favourite,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function Follow({ id, label }: { id: string; label: string }) {
  const { items, busy, change } = useFollowing();
  return (
    <button
      className="follow"
      disabled={busy}
      aria-label={"Follow " + label}
      aria-pressed={items.includes(id)}
      onClick={() => change(id)}
    >
      {items.includes(id) ? "Following" : "Follow"}
    </button>
  );
}
export function following(g: Game, ids: string[]) {
  return (
    ids.includes("PL") ||
    ids.includes("club:" + g.home_code) ||
    ids.includes("club:" + g.away_code)
  );
}
export function Discover() {
  const { items, status } = useFollowing(),
    { games, user } = useSession();
  const [query, search] = useState("");
  const [players, load] = useState<Record<string, string>>({});
  const [stamp, time] = useState("");
  const [term, update] = useState("");
  useEffect(() => {
    const t = setTimeout(() => update(query.trim().toLowerCase()), 180);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/.netlify/functions/league", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.players) && Number.isFinite(d.time)) {
          load(
            Object.fromEntries(
              d.players
                .filter((p: { id: number }) => Number.isInteger(p.id))
                .map((p: { id: number; name: string; club: string }) => [
                  "player:" + p.id,
                  p.name + " · " + p.club,
                ]),
            ),
          );
          time(new Date(d.time).toLocaleString());
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  const choices = { ...catalog, ...players };
  const results = Object.entries(choices).filter(([id, title]) =>
    (id + " " + title).toLowerCase().includes(term),
  );
  return (
    <div className="wrap page">
      <small>Football Reforged · Private to you</small>
      <h1>Your football</h1>
      <p>
        Choose clubs, the competition or available scorers.{" "}
        {user
          ? accountFollows
            ? "Account preferences."
            : "Browse only."
          : "Saved on this device."}
      </p>
      <div className="line">
        <Link className="more" to="/">
          Skip for now
        </Link>
        <Link className="primary" to="/">
          Done
        </Link>
      </div>
      <label>
        Search football
        <input
          className="finder"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Club, player, match or game"
        />
      </label>
      <p role="status">{status || items.length + " following"}</p>
      {term &&
        games
          .filter((g) =>
            (g.home_team + " v " + g.away_team).toLowerCase().includes(term),
          )
          .slice(0, 6)
          .map((g) => (
            <Link key={g.id} className="line" to={"/match/" + g.id}>
              {g.home_team} v {g.away_team}
            </Link>
          ))}
      {Object.entries({
        "Break the Press": "break-the-press",
        "Pattern XI": "pattern-xi",
        "Career Mode Companion": "career-mode-companion",
        "Football IQ": "football-iq",
        "Squad Builder": "squad-builder",
        "Crossbar Challenge": "crossbar-challenge",
      })
        .filter(([name]) => term && name.toLowerCase().includes(term))
        .map(([name, path]) => (
          <Link className="line" key={path} to={"/games/" + path}>
            {name}
          </Link>
        ))}
      <h2>Clubs & competition</h2>
      {items
        .filter((id) => !choices[id])
        .map((id) => (
          <div className="line" key={id}>
            Unavailable player <Follow id={id} label={id} />
          </div>
        ))}
      {results.map(([id, name]) => (
        <div className="line" key={id}>
          <Link
            to={
              "/predictor/league" +
              (id.startsWith("club:")
                ? "?club=" + id.slice(5)
                : id.startsWith("player:")
                  ? "?player=" + id.slice(7)
                  : "")
            }
          >
            {name}
          </Link>
          <Follow id={id} label={name} />
        </div>
      ))}
      {!results.length && <p>No matching follows available.</p>}
      <p className="feed">
        {stamp
          ? "Football data provided by the Football-Data.org API · " + stamp
          : "Player feed unavailable. Club follows still work."}
      </p>
    </div>
  );
}
export function Summary() {
  const { items, status, club, favourite } = useFollowing();
  return (
    <>
      <label className="fan-choice">
        Favourite club on this device
        <select value={club} onChange={(e) => favourite(e.target.value)}>
          <option value="">No favourite</option>
          {Object.entries(clubs)
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </select>
      </label>
      <Link className="more" to="/discover">
        Manage follows →
      </Link>
      <p>
        {status ||
          items
            .map((id) => catalog[id] || "Player #" + id.slice(7))
            .join(" · ") ||
          (club
            ? "Your favourite appears on Home."
            : "Follow a club to personalise Home.")}
      </p>
    </>
  );
}
export function ForYou() {
  const { games, pref, verified } = useSession(),
    { items, club } = useFollowing(),
    now = useNow();
  const favourite = (g: Game) =>
    !!club && [g.home_code, g.away_code].includes(club);
  const list = games
    .filter((g) => favourite(g) || following(g, items))
    .sort((a, b) => Number(favourite(b)) - Number(favourite(a)));
  const next = list.filter((g) => open(g, now)).slice(0, 3);
  const recent = verified
    ? list
        .filter((g) => g.status === "finished")
        .sort((a, b) => b.kickoff_at.localeCompare(a.kickoff_at))
        .slice(0, 2)
    : [];
  return (
    <section className="your-football">
      <small>
        {club
          ? catalog["club:" + club] + " · Favourite"
          : "Personalise matchday"}
      </small>
      <div className="line">
        <h2>Your football</h2>
        <Link to="/discover">Discover →</Link>
      </div>
      {!items.length && !club ? (
        <Link className="more" to="/profile">
          Choose a favourite club →
        </Link>
      ) : (
        <>
          {next.length > 0 && <h3>Upcoming &amp; recent</h3>}
          {[...next, ...recent].map((g) => (
            <Link key={g.id} className="line" to={"/match/" + g.id}>
              <span>
                {g.home_team} v {g.away_team}
                <small>
                  <Timestamp utc={g.kickoff_at} zone={pref.zone} />
                </small>
              </span>
              <b>
                {g.status === "finished"
                  ? "FT · " + g.home_score + "–" + g.away_score
                  : countdown(g.prediction_deadline || g.kickoff_at, now)}
              </b>
            </Link>
          ))}
          {!next.length && !recent.length && (
            <p>No confirmed updates for your follows.</p>
          )}
        </>
      )}
      <div className="line">
        <Link to="/dashboard">My picks →</Link>
        {!guestBeta && <Link to="/network">Reforged Network →</Link>}
      </div>
    </section>
  );
}
export function LastGame() {
  const { pathname } = useLocation(),
    { user } = useSession();
  const key = "fr.last.game." + (user?.id || "guest");
  const [last, remember] = useState("");
  useEffect(() => {
    try {
      if (
        /^\/games\/(pattern-xi|break-the-press|career-mode-companion|football-iq|squad-builder|crossbar-challenge)(\/[-a-z]+)?$/.test(
          pathname,
        )
      )
        localStorage.setItem(key, pathname);
      const path = localStorage.getItem(key) || "";
      remember(path.startsWith("/games/") ? path : "");
    } catch {
      remember("");
    }
  }, [pathname, key]);
  return pathname === "/" && last ? (
    <div className="wrap">
      <Link className="more" to={last}>
        Continue playing · {last.slice(7).replace(/-/g, " ")}
      </Link>
    </div>
  ) : null;
}
