export const width = 5;
export type Cell = null | "player" | "block";
export type Game = {
  board: Cell[];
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
// A pitch entirely filled with singles would always clear. A fixed pair
// every fourth turn gives a real stopping condition without rotation.
export const size = (turn: number) => (turn % 4 === 3 ? 2 : 1);
export function preview(g: Game, i: number) {
  const cells = size(g.turn) === 1 ? [i] : [i, i + 1];
  const reason =
    !Number.isInteger(i) || i < 0 || i >= g.board.length
      ? "Choose a square on the pitch."
      : cells.length === 2 && i % width === width - 1
        ? "The pair needs space on the right."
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
  // Score each mask once, then remove the union so shared players clear once.
  const last = masks.filter(
    (m) =>
      m.some((j) => cells.includes(j)) && m.every((j) => board[j] === "player"),
  );
  for (const j of new Set(last.flat())) board[j] = null;
  const next = {
    board,
    last,
    count: g.count + last.length,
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
  if (size(h.turn) === 2)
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
