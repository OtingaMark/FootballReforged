import { course } from "./learning.ts";
import type { State } from "./engine.ts";
export type Attempt = {
  id: string;
  at: number;
  lesson: number;
  mode: "guided" | "solo" | "game";
  won: boolean;
  hints: number;
  mistake: string;
};
export function attempt(
  s: State,
  lesson: number,
  mode: Attempt["mode"],
  hints: number,
): Attempt {
  const won = s.status === "won";
  return {
    id: crypto.randomUUID?.() ?? Date.now() + "-" + Math.random(),
    at: Date.now(),
    lesson,
    mode,
    won,
    hints,
    mistake: won
      ? ""
      : s.interceptor
        ? "Intercepted"
        : s.cut
          ? "Lost possession"
          : "Turn limit",
  };
}
export function progress(log: Attempt[]) {
  const rows = course.map(([, , , badge], i) => {
    const attempts = log.filter((a) => a.lesson === i && a.mode !== "game");
    const wins = attempts.filter((a) => a.won);
    const mastered = wins.some((a) => a.mode === "solo");
    return {
      badge,
      mastered,
      attempts: attempts.length,
      wins: wins.length,
      hints: attempts.reduce((n, a) => n + a.hints, 0),
    };
  });
  const recent = log.slice(-8);
  const intercepts = recent.filter((a) => a.mistake === "Intercepted").length;
  const errors = recent.filter((a) => !a.won && a.lesson >= 0);
  const repeated = errors.find(
    (a) => errors.filter((b) => b.lesson === a.lesson).length >= 2,
  );
  const recommended =
    intercepts >= 2
      ? 0
      : (repeated?.lesson ?? rows.findIndex((r) => !r.mastered));
  const rate = (a: Attempt[]) =>
    a.length
      ? Math.round((100 * a.filter((r) => r.won).length) / a.length) + "%"
      : "—";
  const solo = log.filter((a) => a.mode === "solo");
  return {
    rows,
    recommended,
    intercepts,
    previous: rate(solo.slice(-10, -5)),
    recent: rate(solo.slice(-5)),
  };
}
