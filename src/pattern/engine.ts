export const title = "PATTERN XI";
export const width = 6,
  height = 8;
export type Role = "CM" | "AM" | "LW" | "ST" | "RW";
export type Cell = null | "block" | { id: string; role: Role };
type Part = [number, number, Role];
export type Piece = { id: number; parts: Part[] };
export const shapes: Part[][] = [
  [[0, 0, "ST"]],
  [[0, 0, "CM"]],
  [
    [0, 0, "LW"],
    [1, 0, "ST"],
  ],
  [
    [0, 0, "ST"],
    [1, 0, "RW"],
  ],
  [
    [0, 0, "CM"],
    [1, 0, "AM"],
  ],
  [
    [0, 0, "LW"],
    [0, 1, "CM"],
  ],
  [
    [0, 0, "RW"],
    [0, 1, "AM"],
  ],
  [
    [0, 0, "CM"],
    [1, 0, "CM"],
    [2, 0, "AM"],
  ],
  [
    [0, 0, "AM"],
    [0, 1, "ST"],
    [0, 2, "CM"],
  ],
  [
    [0, 0, "LW"],
    [1, 0, "CM"],
    [2, 0, "AM"],
    [3, 0, "RW"],
  ],
];
// Rotate clockwise around the first shirt, then normalise to a top-left anchor.
export function rotate({ parts, id }: Piece): Piece {
  const max = Math.max(...parts.map((p) => p[1]));
  return { id, parts: parts.map(([x, y, r]) => [max - y, x, r]) };
}
export function preview(board: Cell[], piece: Piece, at: number) {
  const positions = piece.parts.map(([x, y]) =>
    (at % width) + x >= width || Math.floor(at / width) + y >= height
      ? -1
      : at + x + y * width,
  );
  const reason =
    !Number.isInteger(at) || at < 0 || positions.includes(-1)
      ? "Outside the pitch"
      : positions.some((i) => board[i] === "block")
        ? "Defender blocks this space"
        : positions.some((i) => board[i])
          ? "A player is already here"
          : "";
  return { positions, reason };
}
export function fits(board: Cell[], piece: Piece) {
  for (let turn = 0; turn < 4; turn++, piece = rotate(piece))
    if (board.some((c, i) => !c && !preview(board, piece, i).reason))
      return true;
  return false;
}
export type Pattern = {
  id: string;
  name: string;
  cells: number[];
  points: number;
  why: string;
  combo: true;
};
export const rules = [
  ["Front three", 200, "LW, ST, RW left to right in one row"],
  ["Midfield box", 180, "Four CM or AM shirts in a 2×2 square"],
  ["Diamond", 220, "Four neighbours above, below and beside an open centre"],
  ["Triangle", 100, "A tip with two diagonal neighbours above or below"],
  ["Staggered line", 140, "Three shirts on consecutive diagonal squares"],
  [
    "Overload",
    120,
    "Three or four shirts in a 2×2 zone, outnumbering defenders",
  ],
] as const;
export function detect(board: Cell[]): Pattern[] {
  const hits = new Map<string, Pattern>();
  // Canonical sorted cells prevent repeated windows. Highest value wins exact ties of membership.
  function add(k: number, cells: number[]) {
    if (!cells.every((i) => i >= 0 && board[i] && board[i] !== "block")) return;
    const id = [...cells].sort((a, b) => a - b).join("-");
    const [name, points, why] = rules[k];
    if ((hits.get(id)?.points ?? 0) < points)
      hits.set(id, { id, name, points, why, cells, combo: true });
  }
  board.forEach((c, i) => {
    const x = i % width,
      y = Math.floor(i / width);
    const pos = (dx: number, dy: number) =>
      x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height
        ? -1
        : i + dx + width * dy;
    const role = (j: number) => {
      const p = board[j];
      return p && p !== "block" ? p.role : null;
    };
    const row = [i, pos(1, 0), pos(2, 0)];
    if (row.map(role).join("-") === "LW-ST-RW") add(0, row);
    const zone = [i, pos(1, 0), pos(0, 1), pos(1, 1)];
    if (!zone.includes(-1)) {
      if (zone.every((j) => ["CM", "AM"].includes(role(j) || ""))) add(1, zone);
      const shirts = zone.filter(role);
      if (
        shirts.length >= 3 &&
        shirts.length > zone.filter((j) => board[j] === "block").length
      )
        add(5, shirts);
    }
    if (!c) add(2, [pos(0, -1), pos(1, 0), pos(0, 1), pos(-1, 0)]);
    for (const d of [-1, 1]) {
      add(3, [i, pos(-1, d), pos(1, d)]);

      add(4, [i, pos(1, d), pos(2, 2 * d)]);
    }
  });
  return [...hits.values()];
}
export type Game = {
  board: Cell[];
  tray: Piece[];
  seed: number;
  next: number;
  score: number;
  count: number;
  peak: number;
  over: boolean;
  last: Pattern[];
  turn: number;
};
function deal(seed: number, next: number) {
  const tray: Piece[] = [];
  for (let n = 0; n < 3; n++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    tray.push({
      id: next++,
      parts: shapes[Math.floor((seed / 4294967296) * shapes.length)],
    });
  }
  return { tray, seed, next };
}
export function start(seed: number): Game {
  const board: Cell[] = Array(48).fill(null);
  for (const i of [9, 25, 40]) board[i] = "block";
  return {
    board,
    ...deal(seed, 0),
    score: 0,
    count: 0,
    peak: 0,
    over: false,
    last: [],
    turn: 0,
  };
}
export function play(g: Game, id: number, at: number, turns = 0): Game {
  let p = g.tray.find((t) => t.id === id);
  if (g.over || !p || !Number.isInteger(turns) || turns < 0 || turns > 3)
    return g;
  for (let t = 0; t < turns; t++) p = rotate(p);
  const { positions, reason } = preview(g.board, p, at);
  if (reason) return g;
  const board = g.board.slice();
  positions.forEach(
    (i, j) => (board[i] = { role: p.parts[j][2], id: id + "." + j }),
  );
  const last = detect(board).filter((h) =>
    h.cells.some((i) => positions.includes(i)),
  );
  const score =
    g.score + last.length * last.reduce((sum, h) => sum + h.points, 0);
  for (const i of new Set(last.flatMap((h) => h.cells))) board[i] = null;
  // One reinforcement per 1,000 points, at most one per move. Never occupy a fresh clear.
  const extra = g.board.filter((c) => c === "block").length - 3;
  if (extra >= 0 && extra < 10 && score >= (extra + 1) * 1000) {
    const spot = [
      16, 32, 7, 28, 20, 37, 4, 43, 23, 12, 35, 45, 0, 18, 31, 11,
    ].find(
      (i) => g.board[i] === null && board[i] === null && !positions.includes(i),
    );
    if (spot !== undefined) board[spot] = "block";
  }
  const remaining = g.tray.filter((t) => t.id !== id);
  const hand = remaining.length
    ? { tray: remaining, seed: g.seed, next: g.next }
    : deal(g.seed, g.next);
  return {
    ...hand,
    board,
    score,
    turn: g.turn + 1,
    count: g.count + last.length,
    peak: Math.max(g.peak, last.length),
    last,
    over: !hand.tray.some((t) => fits(board, t)),
  };
}
// Discard only when another shirt fits. This never deals a fresh tray or bypasses the end.
export function discard(g: Game, id: number) {
  const piece = g.tray.find((p) => p.id === id);
  if (!piece || g.over || fits(g.board, piece)) return g;
  return {
    ...g,
    tray: g.tray.filter((p) => p !== piece),
    score: Math.max(0, g.score - 50),
    last: [],
  };
}
// UTC calendar day controls the entire deal sequence and pitch orientation.
export function daily(day: string) {
  const seed = Number(day.split("-").join(""));
  const g = start(Math.imul(seed, 2654435761) >>> 0);
  if (seed % 2) g.board.reverse();
  return g;
}
export function lesson() {
  const game = start(1);
  for (const [i, r] of [
    [44, "CM"],
    [46, "CM"],
    [12, "LW"],
    [14, "RW"],
    [20, "AM"],
    [27, "CM"],
  ] as const)
    game.board[i] = { role: r, id: "guide" + i };
  game.tray = [1, 0, 4].map((s, id) => ({ id, parts: shapes[s] }));
  return game;
}
