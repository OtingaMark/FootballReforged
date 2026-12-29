import {
  endless,
  play,
  pieces,
  preview,
  masks,
} from "../src/pattern/engine.ts";
import assert from "node:assert/strict";
// Pre-index placements for evaluating hypothetical replies only. Each chosen
// move is resolved and cross-checked by the actual production engine.
const base = endless(0);
const shapes = masks.map((m) => m.reduce((n, i) => n | (1 << i), 0));
const table = [
  [],
  ...[1, 2, 3].map((n) =>
    base.board.flatMap((_, i) => {
      const { cells, reason } = preview(
        { ...base, rhythm: { ...base.rhythm, left: String(n) } },
        i,
      );
      if (reason) return [];
      const mask = cells.reduce((v, j) => v | (1 << j), 0);
      return [{ i, mask, checks: shapes.filter((m) => m & mask) }];
    }),
  ),
];
function move(b, a) {
  const after = b | a.mask;
  let clear = 0,
    points = 0;
  for (const m of a.checks)
    if (!points && m & (1 << a.i) && (after & m) === m) {
      points++;
      clear |= m;
    }
  return { board: after & ~clear, points };
}
function room(b, n) {
  let count = 0;
  for (const a of table[n]) if (!(a.mask & b)) count++;
  return count;
}
function bits(g) {
  return g.board.reduce((v, c, i) => (c === "player" ? v | (1 << i) : v), 0);
}
const runs = Number(process.argv[2] || 1000),
  cap = 1000;
const pct = (a, b) => Math.round((a / b) * 1000) / 10;
const round = (n) => Math.round(n * 100) / 100;
for (const policy of ["random", "greedy", "lookahead", "space"]) {
  let moves = 0,
    early = 0,
    clears = 0,
    multi = 0,
    streak = 0,
    dead = 0,
    records = 0,
    high = 0,
    over100 = 0,
    prior = 0,
    threshold = 0;
  const phases = {},
    occ = [0, 0, 0],
    counts = [0, 0, 0],
    choices = [0, 0, 0],
    scores = [],
    lengths = [];
  for (let n = 1; n <= runs; n++) {
    let g = endless(n),
      b = 0,
      s = n,
      prev = false,
      phase = -1;
    if (n % 20 === 1) high = 0;
    while (!g.over && g.turn < cap) {
      const [now, next, then] = pieces(g);
      const band = g.rhythm.band;
      const stats = (phases[band] ??= {
        entries: 0,
        turns: 0,
        exits: 0,
        scores: 0,
      });
      if (phase !== g.rhythm.phase) {
        phase = g.rhythm.phase;
        stats.entries++;
      }
      stats.turns++;
      let best = -Infinity,
        chosen,
        result,
        options = 0;
      for (const a of table[now]) {
        if (b & a.mask) continue;
        options++;
        const h = move(b, a);
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        let value = s / 4294967296;
        if (policy !== "random") value += h.points * 10;
        if (policy === "lookahead" || policy === "space") {
          let reply = -1000;
          for (const r of table[next]) {
            if (h.board & r.mask) continue;
            const t = move(h.board, r);
            const free = room(t.board, then);
            reply = Math.max(
              reply,
              (free ? 0 : -500) +
                t.points * 9 +
                free * (policy === "space" ? 2 : 0.01),
            );
          }
          value += reply;
          if (policy === "space") value += room(h.board, next) * 1.25;
        }
        if (value > best) {
          best = value;
          chosen = a.i;
          result = h;
        }
      }
      const idx = g.turn < 10 ? 0 : g.turn < 30 ? 1 : 2;
      counts[idx]++;
      choices[idx] += options;
      g = play(g, chosen);
      b = bits(g);
      assert.equal(b, result.board);
      assert.equal(g.last.length, result.points);
      assert.equal(g.over, !room(b, next));
      occ[idx] += g.board.filter((c) => c === "player").length;
      moves++;
      if (g.last.length) {
        clears += g.last.length;
        stats.scores++;
        if (g.last.length > 1) multi++;
        if (prev) streak++;
      }
      if (prev) prior++;
      prev = !!g.last.length;
      if (g.over) dead++;
      else if (g.rhythm.phase !== phase) stats.exits++;
    }
    if (g.turn < 8) early++;
    if (g.turn >= 100) over100++;
    if (g.count >= 30) threshold++;
    if (n % 20 !== 1 && g.count > high) records++;
    high = Math.max(high, g.count);
    lengths.push(g.turn);
    scores.push(g.count * 100);
  }
  const dist = (a) => {
    a.sort((a, b) => a - b);
    return [
      round(a.reduce((v, n) => v + n, 0) / a.length),
      ...[0.1, 0.5, 0.9, 0.99].map((q) => a[Math.floor(a.length * q)]),
      a[a.length - 1],
    ];
  };
  console.log(
    JSON.stringify({
      policy,
      cellsCleared: round((3 * clears) / moves),
      above3000: pct(threshold, runs),
      recordPct: pct(records, runs - Math.ceil(runs / 20)),
      turns: dist(lengths),
      points: dist(scores),
      dead,
      early,
      over100,
      threshold,
      records,
      clears: round(clears / moves),
      multi: pct(multi, moves),
      streak: pct(streak, prior),
      occupancy: occ.map((v, j) => pct(v, 19 * counts[j])),
      choices: choices.map((v, j) => round(v / counts[j])),
      phases,
    }),
  );
}
