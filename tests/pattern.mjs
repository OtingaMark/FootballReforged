import { daily } from "../src/pattern/engine.ts";
import assert from "node:assert/strict";
import {
  start,
  rotate,
  preview,
  play,
  shapes,
  detect,
  lesson,
  discard,
  fits,
} from "../src/pattern/engine.ts";
import { read, write } from "../src/pattern/storage.ts";
const board = (cells, roles = []) => {
  const b = Array(48).fill(null);
  cells.forEach((i, j) => (b[i] = { id: String(i), role: roles[j] || "CM" }));
  return b;
};
for (const parts of shapes) {
  let p = { id: 0, parts };
  for (let k = 0; k < 4; k++) {
    const { positions, reason } = preview(board([]), p, 0);
    assert(!reason);
    assert.equal(new Set(positions).size, parts.length);
    assert.deepEqual(
      positions,
      p.parts.map(([x, y]) => x + y * 6),
    );
    assert.equal(!!preview(board([]), p, 47).reason, parts.length > 1);
    p = rotate(p);
  }
  assert.deepEqual(p.parts, parts);
}
for (const [name, cells, roles] of [
  ["Triangle", [1, 6, 8]],
  ["Diamond", [1, 6, 8, 13]],
  ["Overload", [40, 41, 47]],
  ["Staggered line", [5, 10, 15]],
  ["Front three", [45, 46, 47], ["LW", "ST", "RW"]],
  ["Midfield box", [0, 1, 6, 7]],
]) {
  const has = (b) => detect(b).some((p) => p.name === name);
  assert(has(board(cells, roles)), name);
  assert(!has(board(cells.slice(1), roles)));
}
assert(!detect(board([5, 6, 7], ["LW", "ST", "RW"])).length);
assert(
  !detect(board([0, 1, 6, 7], ["ST"])).some((h) => h.name === "Midfield box"),
);
assert.equal(detect(board([0, 1, 6, 7])).length, 1);
const initial = start(42);
assert.deepEqual(initial, start(42));
assert.equal(play(initial, 0, 9), initial);
let g = lesson();
assert.equal(play(g, 0, 44), g);
assert.equal(detect(g.board).length, 0);
g = play(g, 0, 39);
assert.equal(g.score, 100);
assert.equal(g.board[39], null);
assert.equal(g.board[9], "block");
assert(g.board[14]);
assert.equal(play(g, 0, 39), g);
g = play(g, 1, 13);
assert.equal(g.score, 100 + 3 * (200 + 120 + 140));
assert.equal(g.peak, 3);
assert.equal(g.tray.length, 1);
assert.equal(play(g, 2, 0).tray.length, 3);
let diamond = {
  ...start(5),
  tray: [0, 1, 2, 3].map((id) => ({ id, parts: shapes[0] })),
};
for (const i of [1, 6, 13, 8]) diamond = play(diamond, diamond.turn, i);
assert(diamond.last.some((h) => h.name === "Diamond"));
const stuck = {
  ...start(1),
  board: Array(48).fill("block"),
  tray: [
    { id: 0, parts: shapes[0] },
    { id: 1, parts: shapes[3] },
  ],
};
stuck.board[0] = null;
assert(!fits(stuck.board, stuck.tray[1]));
assert.equal(discard(stuck, 1).tray.length, 1);
assert(play(stuck, 0, 0).over);
let raw = "{";
globalThis.localStorage = { getItem: () => raw, setItem: (_, v) => (raw = v) };
assert.equal(read().best, 0);
raw = '{"best":-2,"taught":1}';
assert.deepEqual(read(), { best: 0, taught: false, sound: false });
write({ ...read(), best: 100, taught: true });
assert.equal(read().best, 100);
assert(read().taught);
assert.deepEqual(daily("2026-12-28"), daily("2026-12-28"));
assert.notDeepEqual(daily("2026-12-28"), daily("2026-12-29"));
console.log(
  "Pattern rules, rotations, overlap, tray, defence, end and records passed",
);
