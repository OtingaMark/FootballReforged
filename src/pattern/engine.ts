import { opening, advance, queue, type Rhythm } from "./rhythm.ts";
export const width = 5;
export type Cell = null | "player" | "block";
export type Game = {
  board: Cell[];
  rhythm?: Rhythm;
  turn: number;
  count: number;
  last: number[][];
  over: boolean;
};
export const guide = [16, 18, 12];

// The same two masks power detection, the help diagrams and hint search.
export const diagrams = [
  [1, 3, 5],
  [0, 2, 4],
];
export const masks: number[][] = [];
for (let row = 0; row < width - 1; row++)
  for (let col = 0; col < width - 2; col++) {
    for (const shape of diagrams)
      masks.push(
        shape.map((i) => (row + Math.floor(i / 3)) * width + col + (i % 3)),
      );
  }
export function start(day = ""): Game {
  const board: Cell[] = Array(width * width).fill(null);
  for (const i of [0, 4, 20, 24, 11, 13]) board[i] = "block";
  if (day) {
    // UTC challenge. Two fixed markers, one on each outer row.
    const seed = Math.imul(Number(day.split("-").join("")), 2654435761) >>> 0;
    board[1 + (seed % 3)] = "block";
    board[21 + (Math.floor(seed / 3) % 3)] = "block";
  }
  return { board, turn: 0, count: 0, last: [], over: false };
}
export function endless(seed: number): Game {
  return { ...start(), rhythm: opening(seed) };
}
export function pieces(g: Game) {
  return g.rhythm ? queue(g.rhythm) : upcoming(g.turn);
}
export function current(g: Game) {
  return g.rhythm ? Number(g.rhythm.left[0]) : size(g.turn);
}
// A pitch entirely filled with singles would always clear. A fixed pair
// every fourth turn gives a real stopping condition without rotation.
export const size = (turn: number) => (turn % 4 === 3 ? 2 : 1);
export function preview(g: Game, i: number) {
  const length = current(g);
  const cells =
    length === 1 ? [i] : length === 2 ? [i, i + 1] : [i, i + 5, i + 10];
  const reason =
    !Number.isInteger(i) || i < 0 || i >= g.board.length
      ? "Choose a square on the pitch."
      : (length === 3 ? i >= 15 : (i % width) + length > width)
        ? length === 2
          ? "The pair needs space on the right."
          : "Start the trio higher up."
        : cells.some((j) => g.board[j] === "block")
          ? "A defender blocks this move."
          : cells.some((j) => g.board[j] !== null)
            ? "Choose empty squares."
            : "";
  return { cells, reason };
}
export const legal = (g: Game) =>
  g.board.flatMap((_, i) => (preview(g, i).reason ? [] : [i]));
export function play(g: Game, i: number): Game {
  const { cells, reason } = preview(g, i);
  if (g.over || reason) return g;
  const board = g.board.slice();
  for (const j of cells) board[j] = "player";
  // Endless: the tapped shirt starts one play, in top-to-bottom, left-to-right
  // window order. Supporting shirts cannot activate a second pattern.
  // Fixed campaign, Daily and Arena v1 keep their published union scoring.
  const matches = masks.filter(
    (m) =>
      m.some((j) => cells.includes(j)) && m.every((j) => board[j] === "player"),
  );
  const last: number[][] = [];
  for (const m of matches) {
    if (g.rhythm && !m.includes(i)) continue;
    last.push(m);
    for (const j of m) board[j] = null;
    if (g.rhythm) break;
  }
  const next = {
    board,
    last,
    count: g.count + last.length,
    ...(g.rhythm ? { rhythm: advance(g.rhythm) } : {}),
    turn: g.turn + 1,
    over: false,
  };
  next.over = legal(next).length === 0;
  return next;
}
export const upcoming = (turn: number) => [
  size(turn),
  size(turn + 1),
  size(turn + 2),
];
// Highlight only supplied teammates for the requested move, never an unrelated near miss.
export function partners(g: Game, i: number) {
  if (i < 0) return [];
  const next = play(g, i);
  return next.last.flat().filter((j) => g.board[j] === "player");
}
export function explain(g: Game, i: number) {
  const h = play(g, i);
  if (h === g) return "";
  if (h.last.length)
    return (
      "The star completes " +
      (h.last.length === 1 ? "a triangle." : h.last.length + " triangles.")
    );
  if (h.over) return "This move leaves no space for the next piece.";
  if (legal(h).some((j) => play(h, j).last.length))
    return "This leaves a scoring move for the next piece.";
  if (current(h) === 3) return "This keeps a row of three spaces open.";
  if (current(h) === 2)
    return "This keeps two side-by-side spaces for the pair.";
  return "This leaves room for the next player.";
}
export function hint(g: Game) {
  let best = -1,
    score = -1;
  for (const i of legal(g)) {
    const next = play(g, i);
    const progress = masks.reduce(
      (sum, m) =>
        m.some((j) => next.board[j] === "block")
          ? sum
          : sum +
            Number(m.filter((j) => next.board[j] === "player").length === 2),
      0,
    );
    const rank =
      next.last.length * 100 +
      progress +
      (next.over ? 0 : 30) +
      (legal(next).some((j) => play(next, j).last.length) ? 25 : 0);
    if (rank > score) {
      best = i;
      score = rank;
    }
  }
  return best;
}
