import assert from "node:assert/strict";
import {
  challenge,
  career,
  solution,
  play,
  legalMove,
  distance,
  range,
} from "../src/game/engine.ts";
import { daily, verify } from "../src/game/daily.ts";
for (let i = 0; i < 120; i++) {
  const s = challenge(i * 131, i % 6, Math.floor(i / 6) % 6);
  assert.deepEqual(s, challenge(i * 131, i % 6, Math.floor(i / 6) % 6));
  const actions = solution(s);
  assert(actions && actions.length <= s.limit);
  const win = actions.reduce(play, s);
  assert.equal(win.status, "won");
  assert.equal(win.earned.length, new Set(win.earned).size);
  assert.equal(play(win, { to: 0 }), win);
  assert.equal(s.score, 0);
  if (s.level === 5)
    assert(win.earned.includes("Third man") && win.earned.includes("Switch"));
}
const start = challenge(22, 2);
const final = career(5);
assert.equal(final.system, 1);
assert(solution(final).reduce(play, final).earned.includes("Split block"));
assert(
  [2, 3, 0]
    .reduce((s, to) => play(s, { to }), start)
    .earned.includes("Triangle"),
);
const runAhead = play(challenge(22, 0), { to: 3, point: { x: 34, y: 41 } });
assert(play(runAhead, { to: 3 }).earned.includes("Through ball"));
const pass = play(start, { to: 2 });
assert.equal(pass.score, 10);
assert.notDeepEqual(pass.red, start.red);
assert.notDeepEqual(pass.blue[4], start.blue[4]);
const win = solution(start).reduce(play, start);
assert.equal(win.peak, 2);
assert.equal(win.score, 10 + 10 + 50 + 60 + 10 + 2 * 75 + 160);
assert.equal(play(start, { to: 0 }), start);
assert.equal(play(start, { to: 3, point: { x: 0, y: -5 } }), start);
const p = start.blue[1],
  target = { x: p.x, y: p.y - 5 };
assert(legalMove(start, 1, target) && distance(p, target) < range(p));
assert.equal(play(start, { to: 1, point: target }).blue[1].y, target.y);
const blocked = play(
  {
    ...start,
    red: [
      {
        ...start.red[0],
        x: (p.x + start.blue[0].x) / 2,
        y: (p.y + start.blue[0].y) / 2,
      },
    ],
  },
  { to: 1 },
);
assert.equal(blocked.status, "lost");
assert.equal(blocked.delta, -50);
assert.match(blocked.message, /Red #/);
assert.equal(play({ ...start, limit: 1 }, { to: 2 }).status, "lost");
const day = "2026-12-26",
  run = solution(daily(day));
assert.equal(verify(day, run), run.reduce(play, daily(day)).score);
assert.equal(verify(day, [...run, { to: 0 }]), null);
assert.equal(verify(day, [{ to: 0, point: { x: 32, y: 8 } }]), null);
assert.equal(verify(day, [{ to: 5, score: 10000 }]), null);
console.log(
  "120 layouts, movement, interceptions, combos, deadlines and replay validation passed",
);
