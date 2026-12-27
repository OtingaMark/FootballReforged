import { Setup } from "./Setup";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSession } from "../session";
import { supabase } from "../lib/supabase";
import { values, Challenges, Assistant, Journal } from "./Tools";
import { summary, type Career } from "./model";
import "./career.css";
const sections = [
  "Dashboard",
  "Career Assistant",
  "Challenges",
  "Career History",
];
const local = "fr.careers.v1";
export function Companion() {
  const { user, ready } = useSession();
  return (
    <div className="page wrap cm">
      <small>Games / 05</small>
      <h1>Career Mode Companion</h1>
      {ready && <Desk key={user?.id || "guest"} owner={user?.id} />}
    </div>
  );
}
function Desk({ owner }: { owner?: string }) {
  const [list, load] = useState<Career[]>();
  const [error, warn] = useState("");
  const [busy, set] = useState(false);
  const [params, go] = useSearchParams();
  useEffect(() => {
    // Remount the entire desk on account changes to clear drafts and answers.
    async function read() {
      try {
        if (!owner) {
          load(JSON.parse(localStorage.getItem(local) || "[]"));
          return;
        }
        const { data, error } = await supabase!
          .from("career_saves")
          .select("data")
          .eq("owner", owner);
        if (error) throw error;
        load(data.map((r) => r.data));
      } catch {
        warn("Could not open your careers. Check your connection and reload.");
      }
    }
    void read();
  }, [owner]);
  async function update(next: Career) {
    set(true);
    warn("");
    try {
      const all = [next, ...list!.filter((s) => s.id !== next.id)];
      if (owner) {
        const { error } = await supabase!
          .from("career_saves")
          .upsert({ owner, id: next.id, data: next });
        if (error) throw error;
      } else localStorage.setItem(local, JSON.stringify(all));
      load(all);
      return true;
    } catch {
      warn("Changes were not saved. Check storage or connection and retry.");
      return false;
    } finally {
      set(false);
    }
  }
  if (!list) return <p role="status">{error || "Opening careers…"}</p>;
  const save = list.find((s) => s.id === params.get("save")) || list[0];
  const old = params.get("tab") || "";
  const tab =
    (
      {
        "Career Dashboard": "Dashboard",
        "AI Assistant": "Career Assistant",
        "Club Research": "Career Assistant",
        "My Career Journal": "Career History",
        "Series Studio": "Career History",
      } as Record<string, string>
    )[old] || old;
  const editing = tab === "Edit";
  const p = save?.profile;
  const Tool = [null, Assistant, Challenges, Journal][
    sections.indexOf(tab || "")
  ];
  return (
    <>
      <p>
        {owner
          ? "Private account saves"
          : "Guest saves stay in this browser. Anyone using this browser can see them."}
      </p>
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy}>
        {save && (
          <div className="cm-row">
            <select
              aria-label="Active career"
              value={save.id}
              onChange={(e) => go({ save: e.target.value })}
            >
              {list.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.profile.Club} · {s.profile.Season} {s.profile.Manager}
                </option>
              ))}
            </select>
            <button onClick={() => go({ tab: "New" })}>New career</button>
            <button onClick={() => go({ save: save.id, tab: "Edit" })}>
              Edit profile
            </button>
          </div>
        )}
        {!save || editing || tab === "New" ? (
          <form
            key={String(editing) + save?.id}
            onSubmit={async (e) => {
              const profile = { ...(editing ? p : {}), ...values(e) };
              profile.Club = profile.Club.trim();
              const next = editing
                ? { ...save, profile }
                : { profile, id: crypto.randomUUID(), entries: [], cards: [] };
              if (await update(next)) go({ save: next.id });
            }}
          >
            <h2>{editing ? "Edit profile" : "Start your career"}</h2>
            <Setup profile={editing ? p : undefined} />
            <button>Save career</button>
            {save && (
              <button type="button" onClick={() => go({ save: save.id })}>
                Cancel
              </button>
            )}
          </form>
        ) : (
          <div key={save.id}>
            <div className="cm-row">
              {sections.map((t) => (
                <button
                  key={t}
                  aria-pressed={(tab || sections[0]) === t}
                  onClick={() => go({ save: save.id, tab: t })}
                >
                  {t}
                </button>
              ))}
            </div>
            <h2>
              {p.Club} · {tab || sections[0]}
            </h2>
            {Tool ? (
              <Tool save={save} update={update} />
            ) : (
              <article>
                <small>
                  {p["Career type"] || p.Type} · Self-reported progress
                </small>
                <h3>{p.Ambition || "Plan your next season"}</h3>
                <p>
                  {[p.Game, p.Edition, p.League, p.Season]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p>{p.Rules}</p>
                <p>
                  {summary(save.entries.filter((r) => r.Season === p.Season))}
                </p>
                <p>
                  {save.entries.length} journal entries · {save.cards.length}{" "}
                  saved challenges
                </p>
                {save.cards
                  .filter((c) => c.accepted)
                  .map((c, i) => (
                    <p key={i}>
                      {c.title} ·{" "}
                      {c.goals.filter((_, j) => c.done.includes(j)).length}/
                      {c.goals.length}
                    </p>
                  ))}
                <details>
                  <summary>Squad & tactics</summary>
                  <form
                    onSubmit={(e) =>
                      update({ ...save, profile: { ...p, ...values(e) } })
                    }
                  >
                    <label>
                      Players · one per line, e.g. RB Jordan, 21, rotation
                      <textarea
                        name="Squad"
                        rows={5}
                        maxLength={3500}
                        defaultValue={p.Squad}
                      />
                    </label>
                    <label>
                      Formation and roles
                      <input name="Formation" defaultValue={p.Formation} />
                    </label>
                    <label>
                      Form, fitness, morale, Dynamic OVR or scouting notes
                      <textarea
                        name="Observations"
                        defaultValue={p.Observations}
                      />
                    </label>
                    <button>Save squad</button>
                  </form>
                </details>
              </article>
            )}
          </div>
        )}
      </fieldset>
    </>
  );
}
