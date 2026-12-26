import { useState, useEffect } from "react";
import { clubs } from "./matches";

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

export function Team({ id }: { id: number }) {
  const [name, initials, color] = clubs[id];
  return (
    <span className="team">
      <svg aria-hidden viewBox="0 0 48 54" width="32">
        <path
          d="M3 4L24 1L45 4V27Q44 43 24 52Q4 43 3 27Z"
          fill={color}
          stroke="#fff"
          strokeWidth="2"
        />
        {id % 2 === 0 ? (
          <path
            fill="white"
            opacity=".65"
            d="M10 5h6v33l-6-8zm22 0h6v25l-6 8z"
          />
        ) : (
          <path fill="white" d="M5 10L24 23L43 10V18L24 31L5 18Z" />
        )}
        <circle cx="24" cy="25" r="14" fill="#0b1428" stroke="white" />
        <text x="24" y="30" fill="white" fontSize="14" textAnchor="middle">
          {initials}
        </text>
        <path d="M20 42h8l-4 4Z" fill="white" />
      </svg>
      {name}
    </span>
  );
}
export function Rules() {
  return (
    <aside className="rules">
      <h2>How to score</h2>
      <p>One call per game. Only your best match counts.</p>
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
      <small>Demo scoring guide · Predictions close at kick-off.</small>
    </aside>
  );
}
