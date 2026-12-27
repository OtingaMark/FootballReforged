import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../session";
import { Pitch } from "./Pitch";
import { Review } from "./Review";
import { course, example, lessonFrames, lessonTurn } from "./learning";
import { alternative, hint, reason, describe } from "./coach";
import { distance, type Action } from "./engine";
import { attempt } from "./study";
import { root, contact } from "./progress";

export function Introduction() {
  const { user, study } = useSession();
  const key = "fr.intro." + (user?.id ?? "guest");
  const [closed, close] = useState(() => {
    try {
      return !!localStorage.getItem(key);
    } catch {
      return false;
    }
  });
  if (closed || study.log.some((a) => a.mode !== "game")) return null;
  function dismiss() {
    close(true);
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* Session-only dismissal. */
    }
  }
  return (
    <div className="intro-course wrap">
      <Link to={root + "/learn"} onClick={dismiss}>
        New to the game? <b>Start The Training Ground →</b>
      </Link>
      <button onClick={dismiss}>Skip</button>
    </div>
  );
}
export function LearningProgress() {
  const { study } = useSession();
  return (
    <section className="study">
      <h2>Training Ground</h2>
      {study.recommended >= 0 && (
        <p>
          {study.intercepts >= 2 ? "Repeated interceptions. " : ""}Recommended ·{" "}
          <Link
            className="more"
            to={root + "/learn?level=" + study.recommended}
          >
            {course[study.recommended][0]}
          </Link>
        </p>
      )}
      <p>
        Solo success · previous five {study.previous} · latest five{" "}
        {study.recent}. Interceptions in the last eight attempts ·{" "}
        {study.intercepts}.
      </p>
      <div className="levels">
        {study.rows.map((r, i) => (
          <Link key={i} to={root + "/learn?level=" + i}>
            <b>
              {i + 1}. {course[i][0]}
            </b>
            <br />
            {r.wins}/{r.attempts} won · {r.hints} hints
            {r.mastered && <small>✓ {r.badge}</small>}
          </Link>
        ))}
      </div>
      {study.warning && <p role="status">{study.warning}</p>}
    </section>
  );
}

export function Tutorial({ index }: { index: number }) {
  const { study, practice } = useSession();
  const [stage, setStage] = useState<"Demo" | "Guided" | "Solo">("Demo");
  const solo = stage === "Solo";
  const demo = useMemo(() => lessonFrames(index), [index]);
  const [frames, setFrames] = useState([demo[0]]);
  const [move, setMove] = useState(false);
  const [selected, select] = useState(0);
  const [hints, count] = useState(0);
  const [note, tell] = useState("");
  const [review, show] = useState(false);
  const s = frames[frames.length - 1],
    before = frames[frames.length - 2];
  const over = s.status !== "playing",
    won = s.status === "won";
  const [title, objective, tip, badge] = course[index];
  const guide =
    stage === "Guided" && !over ? example(index)[s.actions.length] : undefined;
  const better =
    over && !won
      ? alternative(before, s.actions[s.actions.length - 1])
      : undefined;
  function begin(independent: boolean) {
    const start = independent ? lessonFrames(index, true)[0] : demo[0];
    setStage(independent ? "Solo" : "Guided");
    setFrames([start]);
    select(start.ball);
    setMove(false);
    tell("");
    count(0);
    show(false);
  }
  function act(a: Action) {
    if (over) return;
    if (
      guide &&
      (guide.to !== a.to ||
        !!guide.point !== !!a.point ||
        (a.point && guide.point && distance(a.point, guide.point) > 3))
    ) {
      tell("Follow the gold ring for this exercise. " + tip);
      return;
    }
    const next = lessonTurn(index, s, guide ?? a);
    if (next === s) {
      tell("Try a shorter run into open grass inside the circle.");
      return;
    }
    if (practice.data.sound) contact(next.status);
    setFrames([...frames, next]);
    select(next.ball);
    setMove(false);
    tell("");
    if (next.status !== "playing")
      study.add(attempt(next, index, solo ? "solo" : "guided", hints));
  }
  return (
    <div className="wrap press play">
      <div className="gamehead">
        <Link to={root}>← Break the Press</Link>
        <Link to={root + "/training"}>Free practice →</Link>
      </div>
      <small>Break the Press · The Training Ground · {index + 1} / 6</small>
      <h1 className="lesson-heading">{title}</h1>
      <p>{objective}</p>
      {stage === "Demo" ? (
        <Review frames={demo} lesson={index !== 5}>
          <p>{tip}</p>
          <button className="primary" onClick={() => begin(false)}>
            Start guided practice
          </button>
        </Review>
      ) : review ? (
        <Review frames={frames} lesson={index !== 5}>
          <button className="primary" onClick={() => show(false)}>
            Back to explanation
          </button>
        </Review>
      ) : (
        <div className="fieldlayout">
          <div className="surface">
            <div className="scorebar">
              {over ? "Explanation" : stage} · {s.actions.length} / {s.limit}{" "}
              moves
            </div>
            <Pitch
              s={s}
              move={move}
              selected={selected}
              select={(i) => {
                select(i);
                tell("");
              }}
              act={act}
              disabled={over}
              lanes
              guide={guide ?? better}
              lesson={index !== 5}
            />
          </div>
          <div className="bench">
            {!over ? (
              <div className="controls">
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
                    tell("");
                  }}
                >
                  Move
                </button>
                <button
                  onClick={() => {
                    count(hints + 1);
                    tell(hint(s) + " " + tip);
                  }}
                >
                  Hint
                </button>
              </div>
            ) : (
              <div className="controls">
                <button onClick={() => begin(solo)}>Retry</button>
                <button onClick={() => show(true)}>Review</button>
              </div>
            )}
            <div className={"feedback " + s.status} aria-live="polite">
              {over ? (
                <>
                  <b>
                    {won
                      ? solo
                        ? "Mastered · " + badge
                        : "Guided practice cleared"
                      : s.message}
                  </b>
                  {won && <p>{reason(before, s)}</p>}
                  <p>{tip}</p>
                  {better && (
                    <p>
                      Instead, try {describe(before, better)}.{" "}
                      {reason(before, lessonTurn(index, before, better))}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <b>
                    {guide
                      ? guide.point
                        ? "Choose Move, select #" +
                          s.blue[guide.to].number +
                          " and tap the gold spot above it."
                        : "Pass to #" +
                          s.blue[guide.to].number +
                          " in the gold ring."
                      : move
                        ? "Choose a runner and tap inside its circle."
                        : "Your turn. Tap a blue shirt to pass."}
                  </b>
                  {before && <p>{reason(before, s)}</p>}
                  <p>{note || (!solo ? tip : "")}</p>
                </>
              )}
            </div>
            {won &&
              (!solo ? (
                <button className="primary" onClick={() => begin(true)}>
                  Try on my own
                </button>
              ) : (
                <Link
                  className="primary"
                  to={
                    index < 5
                      ? root + "/learn?level=" + (index + 1)
                      : root + "/results"
                  }
                >
                  {index < 5 ? "Next lesson" : "See progress"} →
                </Link>
              ))}
            <button
              className="more"
              onClick={() => {
                setStage("Demo");
                show(false);
              }}
            >
              Watch demonstration
            </button>
          </div>
        </div>
      )}
      <LearningProgress />
    </div>
  );
}
