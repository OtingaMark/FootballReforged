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
      <h2>How to play</h2>
      <p>One pick per fixture. Enter 0–20 goals per side.</p>
      <p>
        5 exact score · 3 correct goal difference · 2 correct outcome · 1
        correct home or away goal count (including zero) · 0 otherwise. Only the
        highest tier counts.
      </p>
      <small>Predictions close at the displayed deadline.</small>
    </aside>
  );
}
