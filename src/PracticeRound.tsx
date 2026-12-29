import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "./session";
import { quiz, evaluate, squad, aim, targets, points } from "./practice";
import "./practice.css";
type Finish = { done: (score: number) => void };
function Knowledge({ done }: Finish) {
  const [index, next] = useState(0),
    [answer, pick] = useState<number>(),
    [score, add] = useState(0);
  const q = quiz[index];
  return (
    <>
      <p>One point per correct answer. Six questions, no timer.</p>
      <small>
        {q.category} · {index + 1} / {quiz.length}
      </small>
      <h2>{q.question}</h2>
      {q.options.map((name, i) => (
        <button
          className="follow"
          key={name}
          disabled={answer !== undefined}
          onClick={() => {
            pick(i);
            if (i === q.correct) add(score + 1);
          }}
        >
          {name}
        </button>
      ))}
      {answer !== undefined && (
        <div role="status">
          <p>
            {answer === q.correct
              ? "Correct."
              : "Answer · " + q.options[q.correct] + "."}{" "}
            {q.why}
          </p>
          <a className="more" href={q.source} target="_blank" rel="noreferrer">
            {q.source.startsWith("/") ? "Practice example" : "Source"} ↗
          </a>
          <button
            className="primary"
            onClick={() => {
              if (index + 1 === quiz.length) done(score);
              else {
                pick(undefined);
                next(index + 1);
              }
            }}
          >
            {index + 1 === quiz.length ? "Finish" : "Next question"}
          </button>
        </div>
      )}
    </>
  );
}
function Builder({ done }: Finish) {
  const [ids, choose] = useState<number[]>([]);
  const result = evaluate(ids);
  return (
    <>
      <p>
        Build a three-player spine from fictional players. Choose one defender,
        one midfielder and one forward. Spend up to 10 credits. Can you reach 19
        strength?
      </p>
      <p role="status">
        Cost {result.budget} / 10 ·{" "}
        {result.valid
          ? result.score + " strength"
          : ids.length === 3
            ? "Check roles and cost"
            : "Choose " + (3 - ids.length) + " more"}
      </p>
      <div className="roster">
        {squad.map(([name, role, cost, power], i) => (
          <button
            key={name}
            className="follow"
            aria-pressed={ids.includes(i)}
            disabled={ids.length >= 3 && !ids.includes(i)}
            onClick={() =>
              choose(ids.includes(i) ? ids.filter((x) => x !== i) : [...ids, i])
            }
          >
            <b>{name}</b>
            <small>{role}</small>
            {cost} credits · {power} strength
          </button>
        ))}
      </div>
      <button
        className="primary"
        disabled={!result.valid}
        onClick={() => done(result.score)}
      >
        Lock squad
      </button>
    </>
  );
}
function Bar({ done }: Finish) {
  const [shots, shoot] = useState<number[]>([]),
    [start, run] = useState<number>(),
    [power, set] = useState(0),
    [manual, mode] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const lock = useRef(false);
  useEffect(() => {
    if (start === undefined) return;
    let id = 0;
    const tick = () => {
      set(aim(performance.now() - start));
      id = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(id);
  }, [start]);
  const target = targets[shots.length];
  function take() {
    if (start === undefined && !manual) {
      run(performance.now());
      return;
    }
    if (lock.current) return;
    lock.current = true;
    const value = start === undefined ? power : aim(performance.now() - start);
    const all = [...shots, points(value, target)];
    if (all.length === targets.length) {
      done(all.reduce((a, b) => a + b));
      return;
    }
    shoot(all);
    run(undefined);
    set(0);
    lock.current = false;
  }
  return (
    <>
      <p>
        Match the red marker. Start the power meter and strike at the target.
        Five shots, 100 points each. Each unit off costs five points.
      </p>
      <label>
        <input
          type="checkbox"
          checked={manual}
          disabled={start !== undefined || !!shots.length}
          onChange={(e) => mode(e.target.checked)}
        />{" "}
        Manual practice · no timing
      </label>
      <h2>
        Shot {shots.length + 1} · Target {target}
      </h2>
      <div className="bar-track" aria-hidden>
        <div style={{ width: power + "%" }} />
        <i style={{ left: target + "%" }} />
      </div>
      {manual && (
        <input
          type="range"
          aria-label="Shot power"
          min={0}
          max={100}
          value={power}
          onChange={(e) => set(+e.target.value)}
        />
      )}
      <p>Power {power}</p>
      <button className="primary" onClick={take}>
        {manual || start !== undefined ? "Strike" : "Start meter"}
      </button>
      <p role="status">Shot points · {shots.join(" / ") || "—"}</p>
    </>
  );
}
export function Practice({ id, title }: { id: string; title: string }) {
  const { user } = useSession();
  const key = "fr.arcade." + (user?.id || "guest") + "." + id;
  return <Round key={key} storage={key} id={id} title={title} />;
}
function Round({
  storage,
  id,
  title,
}: {
  storage: string;
  id: string;
  title: string;
}) {
  const [history, record] = useState<number[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage) || "[]");
      return Array.isArray(data)
        ? data.filter(Number.isFinite).slice(0, 10)
        : [];
    } catch {
      return [];
    }
  });
  const [last, finish] = useState<number>(),
    [warning, warn] = useState(false);
  const Game =
    id === "football-iq" ? Knowledge : id === "squad-builder" ? Builder : Bar;
  return (
    <div className="wrap page mini">
      <Link to="/games" className="more">
        ← Games
      </Link>
      <small>Practice · On device · Unranked</small>
      <h1>{title}</h1>
      {last === undefined ? (
        <Game
          done={(score) => {
            const recent = [score, ...history].slice(0, 10);
            record(recent);
            try {
              localStorage.setItem(storage, JSON.stringify(recent));
            } catch {
              warn(true);
            }
            finish(score);
          }}
        />
      ) : (
        <section>
          <h2>Final score · {last}</h2>
          <button className="primary" onClick={() => finish(undefined)}>
            Play again
          </button>
        </section>
      )}
      <p>Recent scores · {history.join(" / ") || "No completed rounds yet"}</p>
      {warning && (
        <p role="alert">Storage unavailable. Scores last for this visit.</p>
      )}
    </div>
  );
}
