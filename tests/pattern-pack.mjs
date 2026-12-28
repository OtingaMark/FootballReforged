import { masks } from "../src/pattern/engine.ts";
import { analyse, layout, clean } from "./pattern-search.mjs";
let seed = 25;
const rnd = (n) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
const specs = [],
  seen = new Set();
for (let depth = 1; depth <= 6; depth++) {
  const pool = [];
  for (let t = 0; t < 220 && pool.length < 18; t++) {
    const all = new Set();
    while (all.size < 9) for (const j of masks[rnd(masks.length)]) all.add(j);
    const cells = [...all];
    const players = [];
    while (cells.length > (depth < 4 ? 7 : 5))
      players.push(...cells.splice(rnd(cells.length), 1));
    const g = layout(players, cells);
    if (!clean(g)) continue;
    const variants = Array.from({ length: 4 }, (_, v) =>
      JSON.stringify(
        g.board.map(
          (_, i) =>
            g.board[
              (v & 2 ? 4 - Math.floor(i / 5) : Math.floor(i / 5)) * 5 +
                (v & 1 ? 4 - (i % 5) : i % 5)
            ],
        ),
      ),
    );
    if (new Set(variants).size !== 4 || variants.some((v) => seen.has(v)))
      continue;
    variants.forEach((v) => seen.add(v));
    const target = [0, 1, 1, 2, 3, 3, 4][depth];
    const r = analyse(g, target, depth);
    if (r.depth === depth && r.chance > 0)
      pool.push({
        players,
        spaces: cells,
        target,
        budget: depth,
        prob: r.chance,
      });
  }
  pool.sort((a, b) => b.prob - a.prob);
  console.log(
    depth,
    pool.length,
    pool.map((p) => p.prob.toFixed(4)),
  );
  for (let j = 0; j < 5 && pool.length >= 5; j++) {
    const { prob, ...row } = pool[Math.round((j * (pool.length - 1)) / 4)];
    specs.push(row);
  }
}
if (specs.length === 30) console.log(JSON.stringify(specs));
