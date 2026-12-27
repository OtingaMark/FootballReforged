import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { RotateCcw, Volume2, VolumeX, ArrowUpRight } from "lucide-react";
import { useSession, logo } from "../session";
import {
  challenge,
  career,
  crowded,
  lessons,
  systems,
  play,
  type Action,
  type State,
} from "./engine";
import { daily } from "./daily";
import { Pitch } from "./Pitch";
import {
  contact,
  record,
  root,
  stats,
  type Records,
  type Result,
} from "./progress";
import { useBoard, submitDaily, type Board } from "./online";
import "./game.css";
import { Introduction, LearningProgress, Tutorial } from "./Tutorial";
import { alternative, describe, hint, reason } from "./coach";
import { attempt } from "./study";
import { Official, OfficialReplay } from "./Official";

const modes = [
  [
    "learn",
    "The Training Ground",
    "Six guided lessons. Watch, practise and try on your own.",
  ],
  [
    "training",
    "Free practice",
    "Learn six ways out. Ask for a hint or shuffle the defence.",
  ],
  ["daily", "Daily press", "One shared puzzle each UTC day. Beat your best."],
  ["career", "Career challenges", "Master each pattern to unlock the next."],
  [
    "results",
    "My records",
    "Tactical rank, badges and best scores on this device.",
  ],
];
function ModeLinks({ career }: { career: number }) {
  return (
    <div className="modes">
      {modes.map(([slug, title, copy]) => (
        <Link
          key={slug}
          to={
            root +
            "/" +
            slug +
            (slug === "career" ? "?level=" + Math.min(5, career) : "")
          }
        >
          <ArrowUpRight />
          <h3>{title}</h3>
          {copy}
        </Link>
      ))}
    </div>
  );
}
function Landing({ data, board }: { data: Records; board: Board }) {
  const { rank, high } = stats(data);
  return (
    <div className="wrap page press">
      <small>
        <Link to="/games">← Games</Link> / Tactical puzzles / 01
      </small>
      <div className="gamecover">
        <h1>
          Break
          <br />
          the <em>press</em>
        </h1>
        <p>
          Seven blue shirts. A closing press. Pass or move into the gold zone
          before you run out of turns.
        </p>
        <Link className="primary" to={root + "/training"}>
          Start training →
        </Link>
      </div>
      <div className="strip">
        <span>{rank}</span>
        <span>Best · {high} pts</span>
        <span>Daily · {data.best[board.day] ? "Cleared" : "Open"}</span>
      </div>
      <ModeLinks career={stats(data).level} />
    </div>
  );
}
function Share({ result }: { result: Result }) {
  const [message, set] = useState("");
  const text = [
    "BREAK THE PRESS",
    result.title,
    result.score + " points · " + result.turns + " moves · ×" + result.peak,
    result.events.join(" / "),
    location.origin + root,
  ].join("\n");
  return (
    <>
      <button
        className="more"
        onClick={async () => {
          try {
            if (navigator.share) await navigator.share({ text });
            else {
              await navigator.clipboard.writeText(text);
              set("Result copied");
            }
          } catch (err) {
            if ((err as Error).name !== "AbortError") set(text);
          }
        }}
      >
        Share result ↗
      </button>
      {message && <p className="whitespace-pre-line break-words">{message}</p>}
    </>
  );
}
function RecordsPage({ data }: { data: Records }) {
  const { rank, badges } = stats(data);
  return (
    <div className="wrap page press">
      <Link to={root}>← Break the Press</Link>
      <h1>My records</h1>
      <LearningProgress />
      <div className="columns">
        <section>
          <h2>{rank}</h2>
          <p>Personal bests on this device</p>
          {Object.values(data.best)
            .sort((a, b) => b.score - a.score)
            .map((r) => (
              <div className="line" key={r.id}>
                <span>
                  {r.title}
                  <small>
                    {r.turns} moves · ×{r.peak} combo
                  </small>
                </span>
                <b>{r.score} pts</b>
              </div>
            ))}
          {!data.last && (
            <Link className="primary" to={root + "/training"}>
              Play your first puzzle
            </Link>
          )}
        </section>
        <aside className="rules">
          <h2>Achievements</h2>
          <p>
            {badges.join(" · ") || "Break your first press to earn a badge."}
          </p>
          {data.last && (
            <>
              <h3>Last escape · {data.last.score} pts</h3>
              <Share result={data.last} />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

function BoardGame({
  start,
  mode,
  data,
  store,
  board,
  shuffle,
}: {
  start: State;
  mode: string;
  data: Records;
  store: (d: Records) => void;
  board: Board;
  shuffle: () => void;
}) {
  const { user, study, eligibility } = useSession();
  const [officialReplay, open] = useState<State[] | null>(null);
  const seen = eligibility.seen(board.day);
  const { setDay } = eligibility;
  useEffect(() => {
    if (mode === "daily") setDay(board.day);
  }, [mode, board.day, setDay]);
  const [hints, count] = useState(0);
  const [frames, setFrames] = useState([start]);
  const [frame, review] = useState<number | null>(null);
  const [move, setMove] = useState(false);
  const [runner, select] = useState(0);
  const [lanes, toggle] = useState(true);
  const [note, tell] = useState("");
  const [sync, status] = useState("");
  const s = frames[frame ?? frames.length - 1];
  const over = s.status !== "playing";
  const level = s.level;
  const [label, goal, tip] = lessons[level];
  const isDaily = mode === "daily";
  const title = isDaily
    ? "Daily · " + board.day
    : (mode === "career" ? "Career" : "Training") + " · " + label;
  const id = isDaily ? board.day : mode + level;
  const best = data.best[id];
  useEffect(() => {
    if (frame === null) return;
    const t = setTimeout(
      () => review(frame + 1 >= frames.length ? null : frame + 1),
      950,
    );
    return () => clearTimeout(t);
  }, [frame, frames]);
  const prior = frames[frames.length - 2];
  const better =
    s.status === "lost" && frame === null
      ? alternative(prior, s.actions[s.actions.length - 1])
      : undefined;
  function reset() {
    count(0);
    setFrames([start]);
    review(null);
    setMove(false);
    select(0);
    tell("");
    status("");
  }
  function act(a: Action) {
    if (frame !== null || over) return;
    const next = play(s, a);
    if (next === s) {
      tell(
        "Stay inside the circle and away from other shirts. You can’t run through a defender.",
      );
      return;
    }
    if (data.sound) contact(next.status);
    setFrames([...frames, next]);
    select(next.ball);
    setMove(false);
    tell(next.status === "lost" ? hint(s) : "");
    if (next.status !== "playing")
      study.add(attempt(next, [0, 5, 1, 2, 3, 5][level], "game", hints));
    if (next.status !== "playing") store(record(data, next, id, title));
    if (next.status === "won") {
      if (isDaily && board.ranked && user && eligibility.canRank(board.day)) {
        status("Verifying…");
        void submitDaily(board.day, next.actions)
          .then(status)
          .catch(() => status("Local result only. Verification unavailable."));
      }
    }
  }
  if (officialReplay)
    return <OfficialReplay frames={officialReplay} close={() => open(null)} />;
  return (
    <div className="wrap press play">
      <div className="gamehead">
        <Link to={root}>← Break the Press</Link>
        <span>{isDaily ? board.day + " UTC" : mode + " / " + (level + 1)}</span>
        <button
          aria-label="Sound"
          aria-pressed={data.sound}
          onClick={() => {
            if (!data.sound) contact("playing");
            store({ ...data, sound: !data.sound });
          }}
        >
          {data.sound ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      <div className="fieldlayout">
        <div className="objective">
          <small>
            {systems[s.system]} ·{" "}
            {best ? "Best " + best.score + " pts" : "First clear available"}
          </small>
          <h1>{label}</h1>
          <p>{goal}</p>
        </div>
        <div className="surface">
          <div className="scorebar">
            <span>
              {s.score} <small>pts</small>
            </span>
            <span>
              ×{s.combo} <small>combo</small>
            </span>
            <span>
              {s.limit - s.actions.length} <small>left</small>
            </span>
          </div>
          <Pitch
            guide={better}
            s={s}
            move={move}
            selected={runner}
            select={(i) => {
              select(i);
              tell("");
            }}
            act={act}
            disabled={over || frame !== null}
            lanes={lanes}
          />
        </div>
        <div className="bench">
          <div className="controls">
            {frame !== null ? (
              <button onClick={() => review(null)}>Stop replay</button>
            ) : over ? (
              <>
                <button className="hot" onClick={reset}>
                  Retry
                </button>
                <button onClick={() => review(0)}>Replay</button>
                {s.status === "won" && !isDaily && level < 5 && (
                  <Link to={root + "/" + mode + "?level=" + (level + 1)}>
                    Next →
                  </Link>
                )}
              </>
            ) : (
              <>
                <button
                  aria-pressed={!move}
                  onClick={() => {
                    setMove(false);
                    tell("");
                  }}
                >
                  Pass
                </button>
                <button
                  aria-pressed={move}
                  onClick={() => {
                    setMove(true);
                    select(s.ball);
                    tell("");
                  }}
                >
                  Move
                </button>
                <button aria-pressed={lanes} onClick={() => toggle(!lanes)}>
                  Lanes
                </button>
                <button aria-label="Restart puzzle" onClick={reset}>
                  <RotateCcw size={17} />
                </button>
              </>
            )}
          </div>
          <div className={"feedback " + s.status} aria-live="polite">
            {s.actions.length > 0 && (
              <strong className="reward" key={s.actions.length}>
                {s.delta >= 0 ? "+" : ""}
                {s.delta} · {s.events.join(" + ") || "Possession lost"}
              </strong>
            )}
            <b>
              {move
                ? "Move #" +
                  s.blue[runner].number +
                  " · Choose a shirt, then tap inside its circle or use arrow keys."
                : s.message}
            </b>
            {note && frame === null && <p>{note}</p>}
            {better && (
              <p>
                Alternative · {describe(prior, better)}.{" "}
                {reason(prior, play(prior, better))}
              </p>
            )}
            {level === 5 && !over && (
              <p>
                Third man {s.earned.includes("Third man") ? "✓" : "needed"} ·{" "}
                {crowded(s)} reds in range · Split block{" "}
                {s.earned.includes("Split block") ? "✓" : "needed"}
              </p>
            )}
            {over && (
              <p>
                {s.score} points · {s.actions.length} moves · Best combo ×
                {s.peak}
              </p>
            )}
            {s.status === "won" && data.last && (
              <>
                <p>{s.earned.join(" · ")}</p>
                <Share result={data.last} />
                <p>
                  {isDaily && seen ? "Practice result" : sync || "Local result"}
                </p>
              </>
            )}
          </div>
          {!isDaily && (
            <div className="coach">
              <img src={logo} alt="" />
              <p>{tip}</p>
            </div>
          )}
          {mode === "training" && (
            <div className="line">
              {!over && (
                <button
                  className="more"
                  onClick={() => {
                    count(hints + 1);
                    tell(hint(s));
                  }}
                >
                  Show hint
                </button>
              )}
              <button className="more" onClick={shuffle}>
                New setup ↻
              </button>
            </div>
          )}
          {isDaily && (
            <Official day={board.day} start={start} seen={seen} open={open} />
          )}
          {isDaily ? (
            <p>
              {board.ranked
                ? "Top scores · " + (board.top?.join(" / ") || "No scores yet")
                : "Local practice · Unranked"}
              {!user && board.ranked
                ? " · Sign in before playing to rank."
                : ""}
              {board.ranked &&
                user &&
                !seen &&
                !eligibility.canRank(board.day) &&
                " · Eligibility unconfirmed. Practice only."}
            </p>
          ) : (
            <div className="levels">
              {lessons.map(([name], i) =>
                mode === "career" && i > stats(data).level ? (
                  <span key={name}>Locked {i + 1}</span>
                ) : (
                  <Link
                    aria-current={i === level ? "step" : undefined}
                    key={name}
                    to={root + "/" + mode + "?level=" + i}
                  >
                    {i + 1} · {name}
                  </Link>
                ),
              )}
            </div>
          )}
          <details>
            <summary>How to play & score</summary>
            <p>
              Blue attacks up. Tap a blue shirt to pass. Red circles show nearby
              pressure. Longer passes give defenders more time. Move any blue
              player into space for one turn. Switch between the outer thirds.
              For a third man, keep the first pass under 34 m, then find a new
              player 9 m or more ahead.
            </p>
            <p>
              Pass +10. First press +50, line +75, third man +60, switch +40,
              one-two +35, free runner +25, draw pressure +20. Close a triangle
              for +30. Move a runner, then feed them through two defenders for
              +45. In the final puzzle, switch after a third man with two reds
              in range for a split block (+65). Each bonus pays once.
              Consecutive bonus turns multiply bonuses up to ×3. Escape +100 and
              +15 per unused turn. Turnover −50.
            </p>
          </details>
          <Link className="more" to={root + "/results"}>
            My records →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Game() {
  const { mode = "" } = useParams();
  const [params] = useSearchParams();
  const {
    practice: { data, store, warning },
    user,
  } = useSession();
  const [seed, shuffle] = useState(22);
  const { board, loading } = useBoard();
  const level = Math.min(
    mode === "career" ? stats(data).level : 5,
    Math.max(0, Math.min(5, parseInt(params.get("level") || "0", 10) || 0)),
  );
  const start = useMemo(
    () =>
      mode === "daily"
        ? daily(board.day)
        : mode === "career"
          ? career(level)
          : challenge(
              seed,
              level,
              mode === "training" && seed !== 22
                ? seed % 6
                : level === 1
                  ? 0
                  : level,
            ),
    [mode, board.day, level, seed],
  );
  if (mode === "learn")
    return <Tutorial key={(user?.id ?? "guest") + level} index={level} />;
  if (mode === "results") return <RecordsPage data={data} />;
  if (!["training", "career", "daily"].includes(mode))
    return (
      <>
        <Introduction />
        <Landing data={data} board={board} />
      </>
    );
  if (mode === "daily" && loading)
    return (
      <p role="status" className="wrap page">
        Preparing today’s press…
      </p>
    );
  return (
    <>
      <Introduction />
      {warning && <p role="alert">{warning}</p>}
      <BoardGame
        key={
          (user?.id ?? "guest") + mode + "-" + start.seed + "-" + start.level
        }
        start={start}
        mode={mode}
        data={data}
        board={board}
        shuffle={() => shuffle(Math.floor(Math.random() * 4294967295))}
        store={store}
      />
    </>
  );
}
