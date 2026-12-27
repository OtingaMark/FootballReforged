import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSession } from "../session";
import { supabase } from "../lib/supabase";
import {
  Inputs,
  values,
  Challenges,
  Assistant,
  Journal,
  Studio,
  Research,
} from "./Tools";
import { summary, type Career } from "./model";
import "./career.css";
const sections = [
  "Career Dashboard",
  "AI Assistant",
  "Club Research",
  "Challenges",
  "My Career Journal",
  "Series Studio",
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
  const tab = params.get("tab");
  const editing = tab === "Edit";
  const p = save?.profile;
  const Tool = [null, Assistant, Research, Challenges, Journal, Studio][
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
              const profile = values(e);
              const next = editing
                ? { ...save, profile }
                : { profile, id: crypto.randomUUID(), entries: [], cards: [] };
              if (await update(next)) go({ save: next.id });
            }}
          >
            <h2>{editing ? "Edit profile" : "Start your career"}</h2>
            <p>
              Only the club is required. Use one currency throughout this save.
            </p>
            <Inputs
              defaults={editing ? p : {}}
              names={[
                "Club",
                "League",
                "Country",
                "Season",
                "Game",
                "Edition",
                "Manager",
                [
                  "Type",
                  [
                    "Realistic rebuild",
                    "Youth development",
                    "Road to glory",
                    "Fallen giant revival",
                    "Financial recovery",
                    "Tactical project",
                    "Custom",
                  ],
                ],
                "Difficulty and settings",
                ["Strictness", ["Balanced", "Highly realistic", "Relaxed"]],
                "Budget",
                "Wage cap",
                "Rules",
                "Ambition",
                ["Format", ["Personal", "Video series"]],
              ]}
            />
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
                  {p.Type} / {p.Strictness}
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
                      {c.goals.filter((_, j) => c.done.includes(j)).length}/3
                    </p>
                  ))}
              </article>
            )}
          </div>
        )}
      </fieldset>
    </>
  );
}
