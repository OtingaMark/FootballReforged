import assert from "node:assert/strict";
import {
  guide,
  hint,
  legal,
  start,
  play,
  preview,
} from "../src/pattern/engine.ts";
import { read, write } from "../src/pattern/storage.ts";

function setup(players = [], turn = 0) {
  const g = start();
  g.board.fill(null);
  for (const i of players) g.board[i] = "player";
  g.turn = turn;
  return g;
}
const taught = guide.reduce(play, start());
assert.equal(taught.count * 100, 100);
assert.deepEqual(taught.board, start().board);
assert.equal(taught.turn, 3);
assert.deepEqual(start(), start());
for (const cells of [
  [1, 5, 7],
  [0, 2, 6],
  [17, 19, 23],
  [18, 22, 24],
]) {
  for (const i of cells) {
    const g = setup(cells.filter((n) => n !== i));
    const next = play(g, i);
    assert.equal(next.count, 1);
    assert.deepEqual(next.board, setup().board);
    assert.equal(play(g, hint(g)).count, 1);
  }
}
for (const miss of [
  [0, 1, 5],
  [3, 5, 9],
  [1, 5, 11],
  [0, 2, 11],
])
  assert.equal(miss.reduce(play, setup()).count, 0);
const two = play(setup([6, 8, 16, 18, 24]), 12);
assert.equal(two.count, 2);
assert.equal(two.board[24], "player");
assert.equal(two.board.filter((c) => c === "player").length, 1);
assert.equal(play(two, 12).count, 2);
const independent = play(setup([6, 8, 17, 19], 3), 12);
assert.equal(independent.count, 2);
assert.equal(independent.board.filter((c) => c === "player").length, 0);
const pair = setup([3], 3);
assert.equal(play(pair, 2), pair);
assert.equal(play(pair, 4), pair);
assert(!preview(pair, 0).reason);
assert.deepEqual(play(pair, 0).board.slice(0, 2), ["player", "player"]);
const trapped = setup([], 2);
trapped.board.fill("block");
for (const i of [0, 1, 6, 8]) trapped.board[i] = null;
assert(play(trapped, 0).over);
assert(!play(trapped, 8).over);
assert.deepEqual(legal(play(trapped, 8)), [0]);
assert.equal(play(trapped, 3), trapped);
assert.deepEqual(start("2026-12-28"), start("2026-12-28"));
assert.notDeepEqual(start("2026-12-28"), start("2026-12-29"));
let raw = "{";
globalThis.localStorage = { getItem: () => raw, setItem: (_, v) => (raw = v) };
assert.equal(read().best, 0);
raw = '{"best":-2,"taught":1}';
assert.deepEqual(read(), { best: 0, taught: false, sound: false });
write({ ...read(), best: 100, taught: true });
assert.equal(read().best, 100);
assert(read().taught);
console.log(
  "Simple triangles, pair placement, hint, scoring, game over, Daily and records passed",
);
