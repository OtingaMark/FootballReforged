import { start, play, legal, type Game } from "./engine.ts";
import { firstPack } from "./pack.ts";
const themes = [
  "Spot a finish",
  "Set up a finish",
  "Link two triangles",
  "Plan for the pair",
  "Use the space after a clear",
  "Chain four finishes",
];
export function pack(id: string, first: number, rows: typeof firstPack) {
  return rows.map((row, i) => ({
    ...row,
    id: id + "-" + (i + first),
    number: i + first,
    theme: themes[Math.floor(i / 5)] || "Plan your moves",
  }));
}
export const levels = pack("academy-v1", 1, firstPack);
export type Level = (typeof levels)[number];
export type Progress = {
  seed: number;
  records: Record<string, number>;
  active?: { id: string; moves: number[] };
};
export function unlocked(p: Progress, n: number, catalog = levels) {
  const index = catalog.findIndex((l) => l.number === n);
  return index >= 0 && (index === 0 || !!p.records[catalog[index - 1].id]);
}
// Horizontal and vertical reflections preserve both scoring masks. Pair anchors
// move one column left after a horizontal reflection (see parity tests).
export function reflect(i: number, v: number) {
  const r = Math.floor(i / 5),
    c = i % 5;
  return (v & 2 ? 4 - r : r) * 5 + (v & 1 ? 4 - c : c);
}
export function initial(l: Level, seed: number) {
  const g = start();
  const v = (Math.imul(seed, 2654435761) + l.number) >>> 0;
  g.board.fill("block");
  for (const i of l.spaces) g.board[reflect(i, v)] = null;
  for (const i of l.players) g.board[reflect(i, v)] = "player";
  return g;
}
export function replay(l: Level, seed: number, moves: number[]) {
  let g = initial(l, seed);
  for (const i of moves) {
    if (g.turn >= l.budget || g.count >= l.target) return;
    const next = play(g, i);
    if (g === next) return;
    g = next;
  }
  return g;
}
export function advance(p: Progress, l: Level, moves: number[]) {
  if (!unlocked(p, l.number)) return p;
  const g = replay(l, p.seed, moves);
  if (!g) return p;
  if (g.count < l.target) return { ...p, active: { id: l.id, moves } };
  return {
    ...p,
    active: undefined,
    records: {
      ...p.records,
      [l.id]: Math.max(g.count * 100, p.records[l.id] || 0),
    },
  };
}
export function loadProgress(key: string): Progress {
  const empty: Progress = {
    seed: crypto.getRandomValues(new Uint32Array(1))[0],
    records: {},
  };
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (
      !Number.isSafeInteger(data?.seed) ||
      data.seed < 0 ||
      data.seed > 4294967295
    )
      return empty;
    const p: Progress = { ...empty, seed: data.seed };
    for (const l of levels) {
      const score = data.records?.[l.id];
      if (!Number.isSafeInteger(score) || score < l.target * 100 || score % 100)
        break;
      p.records[l.id] = score;
    }
    const l = levels.find((l) => l.id === data.active?.id);
    const moves = data.active?.moves;
    if (
      l &&
      Array.isArray(moves) &&
      moves.length <= l.budget &&
      unlocked(p, l.number) &&
      replay(l, p.seed, moves)
    )
      p.active = { id: l.id, moves };
    return p;
  } catch {
    return empty;
  }
}
export function saveProgress(key: string, p: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
// The catalogue bounds the search to six turns. Return one step, never auto-place.
export function levelHint(g: Game, l: Level): number {
  for (const i of legal(g)) {
    const next = play(g, i);
    if (
      next.count >= l.target ||
      (!next.over && next.turn < l.budget && levelHint(next, l) !== -1)
    )
      return i;
  }
  return -1;
}
