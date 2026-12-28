import { legal, play, start } from "../src/pattern/engine.ts";
import assert from "node:assert/strict";
// Each policy samples the same number of candidate actions. Bound search at two plies.
for (const policy of ["random", "greedy", "lookahead"]) {
  let dead = 0,
    early = 0,
    moves = 0,
    clears = 0,
    blocked = 0;
  const scores = [];
  for (let n = 1; n <= 1000; n++) {
    let seed = n;
    const random = (a) =>
      a[(seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % a.length];
    let g = start();
    assert(legal(g).length);
    while (!g.over && g.turn < 40) {
      const options = legal(g);
      let best = -1,
        next;
      for (let i = 0; i < (policy === "random" ? 1 : 4); i++) {
        const h = play(g, random(options));
        let value = h.count * 10;
        if (policy === "lookahead") {
          const a = legal(h);
          value += h.over
            ? -100
            : Math.max(
                ...[1, 2, 3].map(() => play(h, random(a)).count - h.count),
              ) *
                8 +
              Math.min(1, a.length / 10);
        }
        if (value > best || !next) {
          best = value;
          next = h;
        }
      }
      g = next;
      moves++;
      if (g.last.length) clears++;
    }
    if (g.over) {
      dead++;
      if (g.board.includes(null)) blocked++;
    }
    if (g.turn < 8) early++;
    scores.push(g.count * 100);
  }
  scores.sort((a, b) => a - b);
  console.log({
    policy,
    moves: moves / 1000,
    clearPct: Math.round((100 * clears) / moves),
    dead,
    blocked,
    early,
    p10: scores[100],
    median: scores[500],
    p90: scores[900],
  });
}
