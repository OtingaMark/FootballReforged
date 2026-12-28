import { start, legal, play, masks } from "../src/pattern/engine.ts";
export function analyse(g, target, budget) {
  const memo = new Map();
  function visit(s) {
    if (s.count >= target) return { chance: 1, depth: s.turn, choices: 0 };
    if (s.turn === budget || s.over)
      return { chance: 0, depth: Infinity, choices: 0 };
    const key =
      s.turn +
      "." +
      s.count +
      "." +
      s.board.reduce((n, c, i) => n + (c === "player" ? 2 ** i : 0), 0);
    if (memo.has(key)) return memo.get(key);
    const children = legal(s).map((i) => visit(play(s, i)));
    const result = {
      chance: children.reduce((n, r) => n + r.chance, 0) / children.length,
      depth: Math.min(...children.map((r) => r.depth)),
      choices: children.filter((r) => r.chance > 0).length,
    };
    memo.set(key, result);
    return result;
  }
  return visit(g);
}
export function layout(players, spaces) {
  const g = start();
  g.board.fill("block");
  for (const i of players) g.board[i] = "player";
  for (const i of spaces) g.board[i] = null;
  return g;
}
export function clean(g) {
  return !masks.some((m) => m.every((i) => g.board[i] === "player"));
}
