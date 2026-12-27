import { useState } from "react";
import { Review } from "./Review";
import { official } from "./daily";
import { useSession } from "../session";
import type { State } from "./engine";

export const revealedLabel = "SOLUTION REVEALED — PRACTICE ONLY";
export function Official({
  day,
  start,
  seen,
  open,
}: {
  day: string;
  start: State;
  seen: boolean;
  open: (frames: State[]) => void;
}) {
  const { eligibility } = useSession();
  const [confirm, ask] = useState(false);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  async function show() {
    wait(true);
    report("");
    try {
      const frames = official(day, start);
      if (!frames) {
        report(
          "No verified replay is available for this puzzle. Your status has not changed.",
        );
        return;
      }
      await eligibility.reveal(day);
      ask(false);
      open(frames);
    } catch {
      report(
        "Couldn’t confirm your practice status. Check your connection and browser storage, then try again.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <aside className="official">
      {seen && (
        <p role="status">
          <b>{revealedLabel}</b>
          <br />
          Keep practising or replay the puzzle. No competitive points today.
        </p>
      )}
      {confirm && !seen ? (
        <div
          className="feedback"
          role="group"
          aria-label="Confirm solution reveal"
        >
          <p>
            Viewing the official solution will permanently disqualify you from
            earning competitive points in today's Daily Press challenge.
          </p>
          <p>
            You can still practise and replay the challenge, but your attempts
            will not count towards today's competitive rankings.
          </p>
          <div className="controls">
            <button disabled={busy} className="hot" onClick={show}>
              VIEW SOLUTION
            </button>
            <button
              disabled={busy}
              onClick={() => {
                ask(false);
                report("");
              }}
            >
              CANCEL
            </button>
          </div>
        </div>
      ) : (
        <button
          className="more"
          disabled={busy}
          onClick={() => (seen ? show() : ask(true))}
        >
          VIEW OFFICIAL SOLUTION
        </button>
      )}
      {busy && <p>Checking replay…</p>}
      {error && <p role="alert">{error}</p>}
    </aside>
  );
}
export function OfficialReplay({
  frames,
  close,
}: {
  frames: State[];
  close: () => void;
}) {
  return (
    <div className="wrap press play">
      <h1 className="lesson-heading">Official solution</h1>
      <p>{revealedLabel}</p>
      <Review frames={frames}>
        <button className="primary" onClick={close}>
          Back to practice
        </button>
      </Review>
    </div>
  );
}
