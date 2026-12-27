import {
  challenge,
  play,
  distance,
  channel,
  crowded,
  type State,
  type Action,
  type Point,
} from "./engine.ts";

export const course = [
  [
    "Find the Free Player",
    "Complete three passes without losing possession.",
    "Look for daylight along the entire route, not just an open shirt.",
    "Safe Passing Beginner",
  ],
  [
    "The Third-Man Run",
    "Use three different players to pass beyond the first line.",
    "Play short, then send the ball at least 9 m forward to a third player.",
    "Third-Man Specialist",
  ],
  [
    "Switch the Play",
    "Escape two markers by switching to an unmarked flank.",
    "When two reds close in, look across the pitch before going forward.",
    "Switch Master",
  ],
  [
    "One-Two Combinations",
    "Return the ball to the original passer beyond a defender.",
    "The first passer runs upfield automatically. Watch for the return angle.",
    "Combination Expert",
  ],
  [
    "Through Balls",
    "Move a runner ahead, then pass between defenders to them.",
    "Select Move, choose a runner and tap open grass. Pass before the gap closes.",
    "Line Breaker",
  ],
  [
    "Beat the High Press",
    "Carry possession from the back into the gold zone.",
    "Use a short outlet, then look beyond the press. Recycle if the next lane closes.",
    "Press Resistant",
  ],
];
export const separation = (s: State, p: Point) =>
  Math.min(...s.red.map((d) => distance(d, p)));

// These are starting positions, not scripted outcomes. Every touch, including
// a guided one, still goes through play() and can be intercepted.
export function scenario(index: number, solo = false) {
  const s = challenge(solo ? 33 : 22, index === 5 ? 1 : 0, 0);
  s.limit = [5, 5, 4, 4, 5, 6][index];
  const place = (p: Point, x: number, y: number) => Object.assign(p, { x, y });
  if (index === 2) {
    s.ball = 1;
    place(s.blue[1], 13, 61);
    place(s.blue[2], 55, 61);
    place(s.red[0], 14, 49);
    place(s.red[1], 22, 52);
  }
  if (index === 3) {
    s.ball = 1;
    place(s.blue[1], 12, 59);
    place(s.blue[3], 32, 45);
    place(s.red[0], 20, 58.8);
    place(s.red[1], 47, 43);
  }
  if (index === 4) {
    place(s.blue[3], 34, 49);
    place(s.red[0], 21, 57);
    place(s.red[1], 47, 57);
  }
  if (solo) {
    // Change the available side, shirt identities and distances for the test.
    for (const p of [...s.blue, ...s.red]) p.x = 68 - p.x;
    for (const [a, b] of [
      [1, 2],
      [4, 5],
    ]) {
      const left = s.blue[a],
        right = s.blue[b];
      const { x, y } = left;
      place(left, right.x, right.y);
      place(right, x, y);
    }
    if (s.ball === 1) s.ball = 2;
    if (index === 4) {
      place(s.blue[3], 30, 50);
      place(s.red[0], 44, 56);
      place(s.red[1], 20, 58);
    }
  }
  s.chain = [s.ball];
  return s;
}
export function lessonTurn(index: number, s: State, a: Action) {
  const next = play(s, a);
  if (next === s) return s;
  const base = { ...next, score: 0, delta: 0 };
  if (next.cut) return base;
  const b = next.blue[next.ball];
  const win = [
    next.chain.length >= 4,
    next.earned.includes("Third man") &&
      next.earned.includes("Press broken") &&
      b.y < 54,
    !a.point &&
      channel(s.blue[s.ball].x) * channel(b.x) === -1 &&
      crowded(s) >= 2 &&
      separation(next, b) > 9,
    !a.point &&
      s.chain[s.chain.length - 2] === a.to &&
      s.origin !== undefined &&
      s.red.some((d) => b.y < d.y && d.y < s.origin!.y),
    next.events.includes("Through ball"),
    b.y < 24,
  ][index];
  const status: State["status"] = win
    ? "won"
    : next.actions.length >= s.limit
      ? "lost"
      : "playing";
  return {
    ...base,
    status,
    message: win
      ? "Lesson cleared"
      : status === "lost"
        ? "Out of turns. " + course[index][2]
        : course[index][1],
  };
}

export function example(i: number, solo = false): Action[] {
  const side = solo ? 2 : 1;
  return [
    [{ to: side }, { to: 0 }, { to: 3 }],
    [{ to: side }, { to: 3 }],
    [{ to: solo ? 1 : 2 }],
    [{ to: 3 }, { to: side }],
    [{ to: 3, point: { x: solo ? 30 : 34, y: solo ? 43 : 42 } }, { to: 3 }],
    [{ to: side }, { to: 6 }],
  ][i];
}
export function lessonFrames(i: number, solo = false) {
  const frames = [scenario(i, solo)];
  for (const a of example(i, solo))
    frames.push(lessonTurn(i, frames[frames.length - 1], a));
  return frames;
}
