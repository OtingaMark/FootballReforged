import { start, play, preview, rotate } from "../src/pattern/engine.ts";
// Replayable baseline for testing pressure without a solver.
export function round(seed) {
  let g = start(seed),
    moves = [];
  let random = 37;
  while (!g.over && g.turn < 180) {
    const opts = [];
    for (let p of g.tray)
      for (let t = 0; t < 4; t++, p = rotate(p))
        for (let j = 0; j < 48; j++)
          if (!preview(g.board, p, j).reason) opts.push([p.id, j, t]);
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const m = opts[random % opts.length];
    moves.push(m);
    g = play(g, ...m);
  }
  return { g, moves };
}
