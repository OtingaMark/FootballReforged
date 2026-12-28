import assert from "node:assert/strict";
import {
  levels,
  pack,
  unlocked,
  initial,
  advance,
  replay,
  reflect,
  loadProgress,
  saveProgress,
} from "../src/pattern/levels.ts";
import {
  legal,
  play,
  size,
  upcoming,
  masks,
  guide,
  start,
  preview,
  hint,
} from "../src/pattern/engine.ts";
import { analyse, clean } from "./pattern-search.mjs";
let raw;
globalThis.localStorage = { setItem: (_, v) => (raw = v), getItem: () => raw };
let p = { seed: 42, records: {} };
assert(!unlocked(p, 2));
const unique = new Set();
for (const l of levels) {
  const variants = new Set();
  let baseline;
  for (let v = 0; v < 4; v++) {
    const g = initial(l, v);
    variants.add(JSON.stringify(g.board));
    assert(clean(g));
    const r = analyse(g, l.target, l.budget);
    assert.equal(r.depth, l.budget);
    assert(r.chance > 0);
    const metrics = [
      legal(g).length,
      legal(g).filter((i) => play(g, i).count).length,
      r.depth,
      r.choices,
      r.chance.toFixed(9),
    ];
    if (baseline) assert.deepEqual(metrics, baseline);
    baseline = metrics;
    // Compare corresponding trajectories across seeds, including pairs.
    for (let n = 1; n <= 50; n++) {
      let a = initial(l, 0),
        b = g,
        s = n;
      const mirror = ((v + l.number) & 3) ^ (l.number & 3);
      while (!a.over && a.turn < l.budget && a.count < l.target) {
        const moves = legal(a);
        s = (Math.imul(1664525, s) + 1013904223) >>> 0;
        const i = moves[s % moves.length];
        const j = reflect(i, mirror) - (mirror & 1 ? size(a.turn) - 1 : 0);
        assert(!preview(b, j).reason);
        a = play(a, i);
        b = play(b, j);
        assert.equal(a.count, b.count);
        assert.equal(a.over, b.over);
      }
    }
  }
  assert.equal(variants.size, 4);
  unique.add([...variants].sort()[0]);
  assert(unlocked(p, l.number));
  let g = initial(l, p.seed),
    moves = [];
  while (g.count < l.target) {
    const i = legal(g).find(
      (i) => analyse(play(g, i), l.target, l.budget).chance > 0,
    );
    assert.notEqual(i, undefined);
    moves.push(i);
    g = play(g, i);
    p = advance(p, l, moves.slice());
    saveProgress("test", p);
    assert.deepEqual(loadProgress("test").records, p.records);
    if (g.count < l.target)
      assert.deepEqual(replay(l, p.seed, loadProgress("test").active.moves), g);
  }
  assert(p.records[l.id]);
  if (l.number === 19) console.log("Level 19", baseline);
}
assert.equal(unique.size, 30);
assert(!unlocked(p, 31));
assert(unlocked(p, 31, [...levels, ...pack("next", 31, levels)]));
assert.equal(Object.keys(advance(p, levels[0], []).records).length, 30);
for (const m of masks) {
  const g = start();
  g.board.fill(null);
  const end = m.reduce(play, g);
  assert.equal(end.count, 1);
}
for (let n = 0; n < 100; n++)
  assert.deepEqual(upcoming(n), [size(n), size(n + 1), size(n + 2)]);
assert(guide.reduce(play, start()).count);
for (const d of ["", "2026-12-28"]) {
  let g = start(d);
  for (let n = 0; n < 25 && !g.over; n++) {
    const i = hint(g);
    assert(legal(g).includes(i));
    g = play(g, i);
  }
}
console.log(
  "30 levels, 120 layouts, 6000 paired trajectories, unlocks and resume passed",
);
