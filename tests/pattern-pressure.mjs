import assert from "node:assert/strict";
import {
  endless,
  start,
  masks,
  play,
  legal,
  guide,
  pieces,
  hint,
  preview,
} from "../src/pattern/engine.ts";
import { advance, opening, bands, queue } from "../src/pattern/rhythm.ts";
const all = endless(1);
all.board.fill("player");
assert.equal(masks.length, 24);
assert.equal(new Set(masks.map((m) => m.join())).size, 24);
assert.deepEqual(legal(all), []);
assert.equal(play(all, 0), all);
// All configurations of the 19 playable squares, including those that
// could contain dormant triangles. Check terminal moves independently.
const field = endless(1),
  free = legal(field);
const available = free.reduce((s, i) => s | (1 << i), 0);
const bits = (m) => m.reduce((s, i) => s | (1 << i), 0);
const patterns = masks.map(bits).filter((m) => (m & available) === m);
const metrics = [1, 2, 3].map((n) => {
  const g = { ...field, rhythm: { ...field.rhythm, left: String(n) } };
  const placements = legal(g).map((i) => bits(preview(g, i).cells));
  let dead = 0,
    withTriangles = 0;
  for (let occupied = available; ; occupied = (occupied - 1) & available) {
    if (!placements.some((m) => !(m & occupied))) {
      dead++;
      if (patterns.some((m) => (m & occupied) === m)) withTriangles++;
    }
    if (!occupied) break;
  }
  return { dead, withTriangles };
});
console.log("Playable masks", patterns.length, metrics);
assert.equal(metrics[0].dead, 1);
assert(metrics[2].dead > metrics[1].dead && metrics[1].dead > 1);
const dense = endless(5);
for (const i of free) dense.board[i] = "player";
dense.board[12] = null;
dense.rhythm.left = "12";
const cleared = play(dense, 12);
assert.equal(cleared.count, 1);
assert.equal(cleared.board.filter((c) => !c).length, 3);
assert(cleared.over);
assert.equal(play(cleared, 12), cleared);
const pair = { ...dense, rhythm: { ...dense.rhythm, left: "2" } };
assert(!legal(pair).length);
const trio = { ...dense, rhythm: { ...dense.rhythm, left: "3" } };
assert(!legal(trio).length);
for (const i of [2, 7]) trio.board[i] = null;
assert.deepEqual(legal(trio), [2]);
const overlap = endless(1);
for (const i of [5, 6, 8, 16, 18]) overlap.board[i] = "player";
const finish = play(overlap, 12);
assert.deepEqual(finish.last, [[6, 8, 12]]);
for (const i of [5, 16, 18]) assert.equal(finish.board[i], "player");
const variations = new Set();
const seen = new Set();
for (let n = 0; n < 1000; n++) {
  let r = opening(n),
    sequence = "";
  const g = endless(n);
  assert.equal(guide.reduce(play, g).count, 1);
  for (let j = 0; j < 80; j++) {
    const next = advance(r);
    assert.deepEqual(queue(r).slice(1), queue(next).slice(0, 2));
    assert.deepEqual(advance({ ...r, score: 999, best: 1000 }).left, next.left);
    if (next.phase !== r.phase) {
      assert(bands[next.band].includes(next.left));
      if (next.band === "recovery")
        assert(["hard", "intense"].includes(r.band));
    }
    seen.add(r.band);
    sequence += r.left[0];
    r = next;
  }
  assert(!sequence.includes("333"));
  variations.add(sequence);
}
assert.equal(seen.size, 4);
assert(variations.size > 900);
let old = start();
for (let i = 0; i < 3; i++) old = play(old, hint(old));
const again = Array.from({ length: 12 }).reduce((g) => play(g, hint(g)), old);
// Preserve the original exploit as a control for the Endless comparison.
assert.deepEqual(again.board, old.board);
assert.equal(again.count - old.count, 5);
console.log(
  "No cascade, exact lead clear, phase bounds and preview checks passed",
);
