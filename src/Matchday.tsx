import { useState, useEffect } from "react";
import {
  countdown,
  defaultZone,
  displayTime,
  demoDate,
  kickoffUTC,
} from "./lib/time";
import { TimeNotice, type useTimezone } from "./Timezone";
import { ChevronRight, Clock3, Trophy } from "lucide-react";

// Use fictional clubs so sample fixtures can't be mistaken for a live feed.
const clubs = [
  ["Northbank FC", "NB", "#db2437"],
  ["Eastport City", "EC", "#3898d7"],
  ["Kingsbridge", "KB", "#2855bd"],
  ["Westford", "WF", "#8b2747"],
  ["Rovers", "RV", "#178163"],
  ["Albion", "AL", "#764dc4"],
];
// The demo always previews tomorrow in Nairobi, regardless of the visitor's time zone.
const tomorrow = demoDate(1);
const scheduled = (clock: string) =>
  kickoffUTC(tomorrow + "T" + clock, defaultZone);
const games = [
  { home: 0, away: 1, kickoff: scheduled("15:00"), pick: "2–1" },
  { home: 2, away: 3, kickoff: scheduled("17:30"), pick: "1–1" },
  { home: 4, away: 5, kickoff: scheduled("20:00"), pick: "0–2" },
];
const results = [
  {
    home: 0,
    away: 4,
    score: "1–0",
    kickoff: kickoffUTC(demoDate(-1) + "T15:00", defaultZone),
  },
  {
    home: 1,
    away: 3,
    score: "2–2",
    kickoff: kickoffUTC(demoDate(-1) + "T19:30", defaultZone),
  },
];
function Timestamp({ utc, zone }: { utc: string; zone: string }) {
  return <time dateTime={utc}>{displayTime(utc, zone)}</time>;
}
const leaders = [
  ["Amani XI", 128],
  ["The Gaffer", 124],
  ["Nia K.", 119],
  ["Sam United", 116],
  ["Otieno FC", 112],
  ["Tess 10", 109],
  ["Mo City", 105],
] as const;

function Team({ id }: { id: number }) {
  const [name, initials, color] = clubs[id];
  return (
    <span className="team">
      <span aria-hidden className="crest" style={{ backgroundColor: color }}>
        {initials}
      </span>
      {name}
    </span>
  );
}

function Fixture({
  zone,
  now,
  game,
  submit,
}: {
  game: (typeof games)[number];
  zone: string;
  now: number;
  submit: () => void;
}) {
  // Keep each draft mounted when the account dialog opens or another game expands.
  const [scores, setScores] = useState([1, 0]);
  const [expanded, setExpanded] = useState(false);
  const teams = [game.home, game.away];
  const remaining = countdown(game.kickoff, now);
  return (
    <article className="panel">
      <button
        className="match"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="time">
          <Clock3 size={14} />
          <Timestamp utc={game.kickoff} zone={zone} />
        </span>
        <Team id={game.home} />
        <span className="text-muted text-xs">vs</span>
        <Team id={game.away} />
        <span className="predict">
          {expanded ? "Close" : remaining ? "Predict" : "Locked"}{" "}
          <ChevronRight size={16} />
        </span>
      </button>
      {expanded && (
        <form
          className="border-t border-line p-4 text-center"
          onSubmit={(e) => {
            e.preventDefault();
            if (countdown(game.kickoff, Date.now())) submit();
          }}
        >
          <p className="text-muted">
            Reforged pick <strong className="text-white">{game.pick}</strong> ·
            Deadline <Timestamp utc={game.kickoff} zone={zone} />
          </p>
          <p className="tabular-nums mt-2">
            {remaining ? "Closes in " + remaining : "Predictions closed"}
          </p>
          <div className="flex justify-center gap-5 my-4">
            {teams.map((id, i) => (
              <label key={id}>
                {clubs[id][0]}
                <input
                  required
                  disabled={!remaining}
                  type="number"
                  min="0"
                  max="20"
                  value={Number.isNaN(scores[i]) ? "" : scores[i]}
                  onChange={(e) =>
                    setScores(
                      scores.map((n, j) =>
                        j === i ? e.target.valueAsNumber : n,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <button disabled={!remaining} className="primary disabled:opacity-50">
            Submit prediction
          </button>
        </form>
      )}
    </article>
  );
}

export function Matchday({
  submit,
  pref,
}: {
  submit: () => void;
  pref: ReturnType<typeof useTimezone>;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    // Recompute from the instant after a sleeping tab resumes, never decrement a counter.
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const [all, setAll] = useState(false);
  return (
    <div className="wrap grid lg:grid-cols-[1.8fr_1fr] gap-9 py-10">
      <section id="fixtures">
        <h2>Upcoming fixtures</h2>
        <p className="meta">Demo League · Matchday 18</p>
        <TimeNotice pref={pref} />
        <div className="grid gap-3">
          {games.map((game) => (
            <Fixture
              key={game.home}
              zone={pref.zone}
              now={now}
              game={game}
              submit={submit}
            />
          ))}
        </div>
        <details className="my-5">
          <summary className="cursor-pointer font-bold">
            Reforged picks · Matchday 18
          </summary>
          <p className="text-muted my-3">
            Northbank’s wingers should find space behind Eastport’s full-backs.
            We’re backing a narrow home win.
          </p>
          {games.map((g) => (
            <p key={g.home}>
              {clubs[g.home][0]} <b>{g.pick}</b> {clubs[g.away][0]}
              {" · "}
              <Timestamp utc={g.kickoff} zone={pref.zone} />
            </p>
          ))}
        </details>
        <section id="results" className="mt-9">
          <h2>Latest results</h2>
          <p className="meta">Demo League · Full time</p>
          {results.map((g) => (
            <div key={g.home}>
              <p className="text-center text-muted text-xs mt-4">
                <Timestamp utc={g.kickoff} zone={pref.zone} />
              </p>
              <div className="result">
                <Team id={g.home} />
                <strong>{g.score}</strong>
                <Team id={g.away} />
              </div>
            </div>
          ))}
        </section>
      </section>
      <section id="leaderboard">
        <h2>
          Leaderboard <Trophy size={21} className="text-amber-400" />
        </h2>
        <p className="meta">Demo season · 2026/27</p>
        <div className="panel px-5">
          {leaders
            .slice(0, all ? leaders.length : 5)
            .map(([name, points], i) => (
              <div className="rank" key={name}>
                <b style={{ color: ["#ffc751", "#d2def2", "#e99868"][i] }}>
                  {i + 1}
                </b>
                <span
                  className="avatar"
                  style={{
                    backgroundColor: ["#68364c", "#264c79", "#226052"][i],
                  }}
                >
                  {name[0]}
                </span>
                {name}
                <strong className="ml-auto">{points} pts</strong>
              </div>
            ))}
          <button
            className="w-full font-bold py-4 text-red-400"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? "Show top five" : "View full leaderboard →"}
          </button>
        </div>
      </section>
    </div>
  );
}
