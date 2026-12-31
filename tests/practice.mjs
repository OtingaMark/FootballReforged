import { quiz, evaluate, aim, points, squad } from "../src/practice.ts";
import assert from "node:assert/strict";
assert.equal(new Set(quiz.map((q) => q.category)).size, 5);
for (const q of quiz) assert(q.options[q.correct] && q.why && q.source);
assert(!evaluate([0, 0, 2]).valid);
assert(!evaluate([0, 1, 2]).valid);
let best = 0;
for (const a of squad.keys())
  for (const b of squad.keys())
    for (const c of squad.keys())
      best = Math.max(best, evaluate([a, b, c]).score);
console.log("Best legal squad", best);
assert.equal(best, 19);
assert.deepEqual([0, 1000, 2000, 3000, 4000].map(aim), [0, 50, 100, 50, 0]);
assert.equal(points(51, 52), 95);
assert.equal(points(85, 85), 100);
assert.equal(points(0, 85), 0);
