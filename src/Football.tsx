import { useState, useEffect } from "react";

export function useNow() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    // Derive time from a fresh reading after sleep or a background tab.
    const tick = () => set(Date.now());
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}

export function Rules() {
  return (
    <aside className="rules">
      <h2>How to score</h2>
      <p>
        One call per game. Only the highest matching tier counts. Enter 0–20
        goals per side.
      </p>
      {[
        "Exact score",
        "Right goal difference",
        "Right outcome",
        "Wrong outcome",
      ].map((label, i) => (
        <div className="line" key={label}>
          {label}
          <b>{[5, 3, 2, 0][i]} pts</b>
        </div>
      ))}
      <small>Predictions close at kick-off.</small>
    </aside>
  );
}
