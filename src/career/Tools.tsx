import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import {
  categories,
  generate,
  levels,
  review,
  report,
  summary,
  type Career,
  type Fields,
  type Card,
} from "./model";
export function values(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Fields;
}
export function Inputs({
  names,
  defaults = {},
}: {
  names: (string | [string, string[]])[];
  defaults?: Fields;
}) {
  return (
    <div className="cm-grid">
      {names.map((n) => {
        const k = typeof n === "string" ? n : n[0];
        const num = ["Fee", "Wage", "Budget", "Wage cap"].includes(k);
        return (
          <label key={k}>
            {k}
            {typeof n === "string" ? (
              <input
                type={num ? "number" : "text"}
                min={num ? 0 : undefined}
                step="any"
                required={["Club", "Notes", "Seed"].includes(k)}
                pattern={num ? undefined : ".*\\S.*"}
                maxLength={k === "Notes" ? 6000 : 150}
                name={k}
                defaultValue={defaults[k]}
              />
            ) : (
              <select name={k} defaultValue={defaults[k]}>
                {n[1].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            )}
          </label>
        );
      })}
    </div>
  );
}
export type ToolProps = {
  save: Career;
  update: (s: Career) => Promise<boolean>;
};
export function Challenges({ save, update }: ToolProps) {
  const [preview, set] = useState<Card>();
  const p = save.profile;
  const put = (card: Card, i: number) =>
    update({
      ...save,
      cards:
        i < 0
          ? [card, ...save.cards]
          : save.cards.map((x, j) => (i === j ? card : x)),
    });
  function render(c: Card, i: number) {
    const complete = c.goals.every((_, j) => c.done.includes(j));
    return (
      <article key={i}>
        <small>
          {c.category} / {c.difficulty} · Seed {c.seed}
        </small>
        <h3>{c.title}</h3>
        <p>{c.story}</p>
        <p>Rules · {c.rules}</p>
        <b>{complete ? "Completed" : "Finish all three to succeed"}</b>
        {[...c.goals, "Bonus · " + c.bonus].map((g, j) => (
          <label key={j}>
            <input
              type="checkbox"
              disabled={!c.accepted}
              checked={c.done.includes(j)}
              onChange={(e) =>
                put(
                  {
                    ...c,
                    done: e.target.checked
                      ? [...c.done, j]
                      : c.done.filter((k) => k !== j),
                  },
                  i,
                )
              }
            />
            {g}
          </label>
        ))}
        {i < 0 && (
          <button
            onClick={async () => {
              if (await put(c, i)) set(undefined);
            }}
          >
            Save challenge
          </button>
        )}
        {!c.accepted && (
          <button
            onClick={async () => {
              if (await put({ ...c, accepted: true }, i)) set(undefined);
            }}
          >
            Accept
          </button>
        )}
        {!c.accepted ? (
          <button
            onClick={() =>
              i < 0
                ? set(undefined)
                : update({
                    ...save,
                    cards: save.cards.filter((_, j) => j !== i),
                  })
            }
          >
            Reject
          </button>
        ) : (
          <button
            onClick={() => {
              const next = generate(
                p,
                c.category,
                levels[Math.min(2, levels.indexOf(c.difficulty) + 1)],
                c.seed + "+",
              );
              set({
                ...next,
                story: "Build on " + c.title + ". " + next.story,
              });
            }}
          >
            Follow up
          </button>
        )}
      </article>
    );
  }
  return (
    <>
      <form
        onSubmit={(e) => {
          const d = values(e);
          set(generate(p, d.Category, d.Difficulty, d.Seed));
        }}
      >
        <Inputs
          names={[
            ["Category", ["Random", ...categories]],
            ["Difficulty", levels],
            "Seed",
          ]}
          defaults={{ Seed: String(Date.now()).slice(-6) }}
        />
        <button>Generate</button>{" "}
        <button
          type="button"
          onClick={(e) => {
            const f = e.currentTarget.form!;
            (f.elements.namedItem("Seed") as HTMLInputElement).value = crypto
              .randomUUID()
              .slice(0, 8);
            f.requestSubmit();
          }}
        >
          Shuffle
        </button>
      </form>
      {preview && render(preview, -1)}
      {save.cards.map(render)}
    </>
  );
}
type Result = {
  text: string;
  label: string;
  checked: string;
  sources: { url: string; date: string | null }[];
};
const path = "/.netlify/functions/companion";
function Remote({
  save,
  kind,
  draft,
}: {
  save: Career;
  kind: string;
  draft?: (v: string) => void;
}) {
  const [state, set] = useState("Checking connection…");
  const [result, show] = useState<Result>();
  useEffect(() => {
    fetch(path, { cache: "no-store" })
      .then((r) => r.json())
      .then((a) => set(a.includes(kind) ? "" : "Service unavailable"))
      .catch(() => set("Service unavailable"));
  }, [kind]);
  if (!supabase || state === "Service unavailable")
    return <p>Online {kind} service unavailable. No request sent.</p>;
  async function ask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    set("Working…");
    show(undefined);
    try {
      const session = (await supabase!.auth.getSession()).data.session;
      if (!session) {
        set("Sign in to use this tool.");
        return;
      }
      const file = form.get("file") as File | null;
      if (file && file.size > 1000000) {
        set("Use an image under 1 MB.");
        return;
      }
      const image = file
        ? await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          })
        : undefined;
      const profile = { ...save.profile };
      delete profile.Manager;
      const res = await fetch(path, {
        method: "POST",
        signal: AbortSignal.timeout(18000),
        headers: {
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kind,
          image,
          question: form.get("question"),
          profile:
            kind === "image"
              ? undefined
              : kind === "research"
                ? { Club: profile.Club, Country: profile.Country }
                : profile,
          entries: kind === "assistant" ? save.entries.slice(-12) : undefined,
        }),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      show(data);
      draft?.(data.text);
      set("");
    } catch {
      set("Could not get a response. Try again in a minute.");
    }
  }
  return (
    <form onSubmit={ask}>
      {draft ? (
        <label>
          Screenshot · up to 1 MB. Remove personal details.
          <input
            name="file"
            type="file"
            required
            accept="image/png,image/jpeg,image/webp"
          />
        </label>
      ) : (
        <label>
          {kind === "assistant"
            ? "Send your question, save settings and last 12 entries to the assistant"
            : "Research a topic using your club and country"}
          <input name="question" required maxLength={500} />
        </label>
      )}
      <button disabled={state.endsWith("…")}>
        {draft ? "Send for extraction" : "Ask"}
      </button>
      <p role="status">{state}</p>
      {result && (
        <article>
          <small>
            {draft ? "Unconfirmed draft" : result.label} · Retrieved{" "}
            {result.checked.slice(0, 10)}
          </small>
          <p>{result.text}</p>
          {result.sources.map((s, i) => (
            <p key={i}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.url}
              </a>{" "}
              · {s.date || "Undated"}
            </p>
          ))}
          {result.sources.some(
            (s) => !s.date || !(Date.parse(s.date) > Date.now() - 2592000000),
          ) && <b>Source may be outdated. Verify before using.</b>}
        </article>
      )}
    </form>
  );
}
export function Research({ save }: { save: Career }) {
  const club = save.profile.Club.toLowerCase().trim();
  return (
    <>
      <h3>{save.profile.Club} archive</h3>
      {["liverpool", "liverpool fc", "everton", "everton fc"].includes(club) ? (
        <article>
          <small>Historical fact · Checked 28 Dec 2026</small>
          <p>
            Everton played at Anfield before the split. In 1892 John Houlding
            parted ways with Everton and founded Liverpool.
          </p>
          <a href="https://www.liverpoolfc.com/history/how-liverpool-fc-was-founded-in-1892">
            Liverpool FC · Club history (undated)
          </a>
        </article>
      ) : (
        <p>No offline club history available.</p>
      )}
      <p>
        Check your game edition and database before using real-world squad
        information.
      </p>
      <Remote kind="research" save={save} />
    </>
  );
}
export function Assistant({ save }: { save: Career }) {
  const [assessment, set] = useState("");
  const seasons = [...new Set(save.entries.map((r) => r.Season))];
  const spending = seasons
    .slice(-2)
    .map(
      (s) => s + " · " + summary(save.entries.filter((r) => r.Season === s)),
    );
  return (
    <>
      {!save.profile.Edition && (
        <p>
          Which edition and database are you using? Add them in Edit profile for
          squad advice.
        </p>
      )}
      <Remote kind="assistant" save={save} />
      <h3>From your journal</h3>
      <details>
        <summary>How does spending compare?</summary>
        {spending.length < 2 ? (
          "Enter fees in two seasons to compare."
        ) : (
          <p>{spending.join("\n")}</p>
        )}
      </details>
      <details>
        <summary>Which positions have I recruited?</summary>
        <p>
          {save.entries
            .filter((r) => r.Event === "Purchase")
            .map((r) => r.Position)
            .filter(Boolean)
            .join(", ") || "No purchase positions logged."}{" "}
          Review uncovered roles against squad depth.
        </p>
      </details>
      <details>
        <summary>How has my academy developed?</summary>
        <p>
          {report(save.entries.filter((r) => r.Event === "Academy")) ||
            "Log academy decisions first."}
        </p>
      </details>
      <details>
        <summary>Summarise my first three recorded seasons</summary>
        <p>
          {report(
            save.entries.filter((r) => seasons.slice(0, 3).includes(r.Season)),
          ) || "Add a season to your journal first."}
        </p>
      </details>
      <details>
        <summary>What should I focus on next?</summary>
        <p>
          Planning suggestion for {save.profile.Club} ·{" "}
          {save.profile.Ambition || save.profile.Type}
        </p>
        <p>
          {save.cards
            .filter((c) => c.accepted)
            .flatMap((c) => c.goals.filter((_, i) => !c.done.includes(i)))[0] ||
            (save.profile.Type === "Youth development"
              ? "Compare academy minutes over the next three matches to find a pathway into the first team."
              : save.profile.Type === "Financial recovery"
                ? "Audit expiring contracts before recruiting to protect your wage budget."
                : "Record your starting XI and an alternative for each role before committing to a transfer.")}
        </p>
        <p>{save.profile.Rules}</p>
      </details>
      <h3>Transfer realism</h3>
      <p>
        Estimate only. Compare the proposed move to your profile limits in the
        same currency and wage period.
      </p>
      <form onSubmit={(e) => set(review(save.profile, values(e)))}>
        <Inputs
          names={[
            "Fee",
            "Wage",
            ...[
              "League and reputation",
              "Age and recruitment",
              "Squad depth",
              "Tactical fit",
              "Contract and minutes",
              "House rules",
            ].map((k): [string, string[]] => [
              k,
              ["Unknown", "Fits", "Conflict"],
            ]),
          ]}
        />
        <button>Assess move</button>
        <p role="status">{assessment}</p>
      </form>
    </>
  );
}
export function Journal({ save, update }: ToolProps) {
  const [editing, edit] = useState(-1);
  const [draft, set] = useState("");
  return (
    <>
      <Remote
        kind="image"
        save={save}
        draft={(v) => {
          edit(-1);
          set(v);
        }}
      />
      <form
        key={editing + draft}
        onSubmit={async (e) => {
          const row = values(e),
            form = e.currentTarget;
          if (
            await update({
              ...save,
              entries:
                editing < 0
                  ? [...save.entries, row]
                  : save.entries.map((x, i) => (i === editing ? row : x)),
            })
          ) {
            form.reset();
            edit(-1);
            set("");
          }
        }}
      >
        <Inputs
          names={[
            "Season",
            [
              "Event",
              [
                "Season summary",
                "League position",
                "Cup",
                "Continental",
                "Purchase",
                "Sale",
                "Statistics",
                "Award",
                "Tactics",
                "Decision",
                "Board objective",
                "Milestone",
                "Academy",
                "Story",
                "Match",
              ],
            ],
            "Position",
            "Fee",
            "Notes",
          ]}
          defaults={
            save.entries[editing] || {
              Season: save.profile.Season,
              Notes: draft,
            }
          }
        />
        <button>{editing < 0 ? "Confirm entry" : "Save changes"}</button>
      </form>
      <p>{report(save.entries) || "Record your first match or transfer."}</p>
      {save.entries.map((r, i) => (
        <button key={i} onClick={() => edit(i)}>
          Edit {i + 1} · {r.Event}
        </button>
      ))}
    </>
  );
}
export function Studio({ save }: { save: Career }) {
  const last = save.entries[save.entries.length - 1];
  return last ? (
    <>
      <small>Creative suggestions · Based on your entries</small>
      <h3>{save.profile.Club} / Inside the rebuild</h3>
      <p>
        Episode {save.entries.length} · {last.Event} — what changes now?
      </p>
      <p>
        Open with “{last.Notes}”. Cut to the team sheet, then revisit the goal
        of {save.profile.Ambition || "building a stronger squad"}.
      </p>
      <h3>Season recap / voiceover notes</h3>
      <p>{report(save.entries)}</p>
      <p>
        Thumbnail · Split the dugout and your {last.Event.toLowerCase()} screen
        under “WHAT NEXT?” in club colours.
      </p>
      <p>
        Short · Give fans 15 seconds to vote on your next decision. Reveal their
        choice in the finale.
      </p>
    </>
  ) : (
    <p>Add a journal entry to draft an episode.</p>
  );
}
