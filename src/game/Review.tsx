import { useState, useEffect, type ReactNode } from "react";
import { Pitch } from "./Pitch";
import { describe, reason, caution, summary } from "./coach";
import type { State } from "./engine";

export function Review({
  frames,
  lesson = false,
  children,
}: {
  frames: State[];
  lesson?: boolean;
  children?: ReactNode;
}) {
  const [index, set] = useState(0);
  const [running, run] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const last = frames.length - 1;
  const s = frames[index],
    next = frames[index + 1];
  const action = next?.actions[next.actions.length - 1];
  useEffect(() => {
    if (!running || index >= last) return;
    const t = setTimeout(() => set((i) => i + 1), 1900);
    return () => clearTimeout(t);
  }, [running, index, last]);
  function restart() {
    set(0);
    run(true);
  }
  return (
    <div className="fieldlayout review">
      <div className="surface">
        <div className="scorebar">
          Replay · {index} / {last}
        </div>
        <Pitch
          s={s}
          move={false}
          selected={s.ball}
          select={() => {}}
          act={() => {}}
          disabled
          lanes
          guide={action}
          lesson={lesson}
        />
      </div>
      <div className="bench">
        <div className="controls">
          <button onClick={restart}>
            {index === last ? "Replay" : "Restart"}
          </button>
          <button disabled={index === last} onClick={() => run(!running)}>
            {running && index < last ? "Pause" : "Play"}
          </button>
          <button
            disabled={index === last}
            onClick={() => {
              run(false);
              set(index + 1);
            }}
          >
            Step
          </button>
        </div>
        <div className="feedback" aria-live="polite">
          {next ? (
            <>
              <b>{describe(s, action)}</b>
              <p>{reason(s, next)}</p>
            </>
          ) : (
            <b>{s.message}</b>
          )}
        </div>
        {children}
        <ol className="sequence">
          {frames.slice(1).map((after, i) => (
            <li key={i}>
              <button
                aria-current={index === i ? "step" : undefined}
                onClick={() => {
                  set(i);
                  run(false);
                }}
              >
                <b>
                  {i + 1}.{" "}
                  {describe(frames[i], after.actions[after.actions.length - 1])}
                </b>
                <br />
                {reason(frames[i], after)}
              </button>
            </li>
          ))}
        </ol>
        {!lesson && <p>{summary(frames)}</p>}
        <p>{caution(frames[0])}</p>
      </div>
    </div>
  );
}
