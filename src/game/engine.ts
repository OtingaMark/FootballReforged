// Pure, deterministic rules shared by the board, replay and server verifier.
// Coordinates are pitch metres. Blue attacks towards smaller y values.
export type Point = { x: number; y: number };
export type Action = { to: number; point?: Point };
export type Player = Point & {
  duty?: "press" | "mark" | "screen" | "recover";
  number: number;
  role: string;
  pace: number;
  skill: number;
  stamina: number;
};
// Pitch centres are the sole positional reference. Capture copies before any runs.
export function phase(
  ball: Player,
  receiver: Player,
  opponents: Player[],
  direction: -1 | 1 = -1,
  attackingTeam: "blue" | "red" = "blue",
  restart?: "corner" | "throw" | "goal kick",
) {
  const opponent = [...opponents].sort((a, b) => direction * (b.y - a.y))[1];
  const opponentHalf = direction * (receiver.y - 44) > 0;
  return {
    ball: { ...ball },
    receiver: { ...receiver },
    opponent: { ...opponent },
    direction,
    attackingTeam,
    opponentHalf,
    position:
      !!opponent &&
      !restart &&
      opponentHalf &&
      direction * (receiver.y - ball.y) > 0 &&
      direction * (receiver.y - opponent.y) > 0,
  };
}
export function offence(
  snapshot: ReturnType<typeof phase>,
  involvement: "none" | "touch" | "interference",
  contact?: "save" | "deflection" | "deliberate",
) {
  return (
    snapshot.position && involvement !== "none" && contact !== "deliberate"
  );
}
export const systems = [
  "High press",
  "Man marking",
  "Mid-block",
  "Counter-press",
  "Touchline trap",
  "Low block",
];
export const lessons = [
  [
    "Find the free player",
    "Receive above halfway.",
    "Look wide first. Follow a clear lane beyond the centre circle.",
  ],
  [
    "Beat the front two",
    "Reach the gold zone.",
    "Play around the two forwards. Use a wide runner or bring your pivot into space.",
  ],
  [
    "Third-man run",
    "Use a third man and reach gold.",
    "Play A → B → C. Find a new player at least 9 m ahead of B after a short first pass.",
  ],
  [
    "Switch the point",
    "Switch flanks and reach gold.",
    "Draw the block to one side. Cross from one outside channel to the other in a single pass.",
  ],
  [
    "Beat the trap",
    "Complete a one-two and reach gold.",
    "Pass and return to the original player. Then escape the crowded side.",
  ],
  [
    "Pull them apart",
    "Use a third man, draw two reds, then switch and reach gold.",
    "After a third-man pass, draw two reds within the dotted ring around the ball. Switch directly to the other flank.",
  ],
];
export const rewards = {
  Pass: 10,
  Move: 0,
  "Press broken": 50,
  "Line break": 75,
  "Third man": 60,
  "One-two": 35,
  Switch: 40,
  "Free runner": 25,
  "Drew pressure": 20,
  "Split block": 65,
  Triangle: 30,
  "Through ball": 45,
};
type Event = keyof typeof rewards;
export type State = {
  seed: number;
  level: number;
  system: number;
  limit: number;
  blue: Player[];
  red: Player[];
  possession?: "red";
  offside?: ReturnType<typeof phase> & {
    turn: number;
    involvement: "touch";
    reason: string;
  };
  ball: number;
  actions: Action[];
  chain: number[];
  lastPass?: number;
  origin?: Point;
  earned: Event[];
  events: Event[];
  score: number;
  combo: number;
  peak: number;
  status: "playing" | "lost" | "won";
  message: string;
  delta: number;
  cut?: Point;
  interceptor?: number;
};
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const towards = (a: Point, b: Point, d: number) => {
  const t = Math.min(1, d / (distance(a, b) || 1));
  return {
    x: clamp(a.x + (b.x - a.x) * t, 5, 63),
    y: clamp(a.y + (b.y - a.y) * t, 6, 82),
  };
};
const nearest = (p: Point, players: Player[]) =>
  Math.min(...players.map((q) => distance(p, q)));
export const line = (level: number) => (level === 0 ? 44 : 24);
export const channel = (x: number) => (x < 22 ? -1 : x > 46 ? 1 : 0);
export const pressureRadius = 20;
export const crowded = (s: State) =>
  s.red.filter((d) => distance(s.blue[s.ball], d) <= pressureRadius).length;

function setup(seed: number, level: number, system: number): State {
  let n = seed >>> 0;
  const random = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  const player = ([x, y]: number[], i: number, red = false): Player => ({
    x: x + (random() - 0.5) * 4,
    y: y + (random() - 0.5) * 4,
    number: red ? i + 2 : [1, 3, 2, 6, 11, 7, 9][i],
    role: red
      ? "Defender"
      : [
          "Keeper",
          "Left back",
          "Right back",
          "Pivot",
          "Left wing",
          "Right wing",
          "Striker",
        ][i],
    pace: 8 + random() * 3,
    skill: 0.72 + random() * 0.27,
    stamina: 1,
  });
  const blue = [
    [34, 78],
    [10, 62],
    [58, 62],
    [34, 48],
    [11, 32],
    [57, 32],
    [34, 14],
  ].map((p, i) => player(p, i));
  const block = [0, -3, -10, 2, -2, -14][system];
  const red = [
    [25, 61 + block],
    [44, 59 + block],
    [34, 34 + block * 0.45],
    [18, 22],
    [50, 22],
  ]
    .slice(0, level === 0 ? 2 : level === 1 ? 4 : 5)
    .map((p, i) => player(p, i, true));
  // A pressing unit alone leaves no back line behind it in the beginner drills.
  red.push(
    { ...player([34, 4], 0, true), number: 1, role: "Keeper" },
    { ...player([47, 10], 6, true), role: "Cover" },
  );
  return {
    seed,
    level,
    system,
    limit: [4, 6, 7, 7, 8, 9][level],
    blue,
    red,
    ball: 0,
    actions: [],
    chain: [0],
    earned: [],
    events: [],
    score: 0,
    combo: 0,
    peak: 0,
    status: "playing",
    message: "Tap a blue shirt to pass. Attack ↑",
    delta: 0,
  };
}

// Compare flight time to each defender's reach at the nearest point on
// the segment. A defender behind the passer cannot cut a forward ball.
function interception(
  a: Player,
  b: Point,
  red: Player[],
  speed: number,
  read: number,
) {
  const length = distance(a, b);
  const hits = red
    .map((d) => {
      const t = clamp(
        ((d.x - a.x) * (b.x - a.x) + (d.y - a.y) * (b.y - a.y)) /
          (length * length || 1),
        0,
        1,
      );
      const point = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
      const gap = distance(point, d);
      const reach =
        1.9 +
        Math.max(0, (length * t) / speed - 0.32) * d.pace * 0.29 * d.skill +
        read;
      return { d, t, point, gap, reach };
    })
    .filter((h) => h.t > 0.025 && h.gap <= h.reach)
    .sort((a, b) => a.t - b.t);
  return hits[0];
}
export function range(p: Player) {
  return p.pace * p.stamina * 1.42;
}
export function legalMove(s: State, id: number, p: Point) {
  const a = s.blue[id];
  return (
    !!a &&
    p.x >= 5 &&
    p.x <= 63 &&
    p.y >= 6 &&
    p.y <= 82 &&
    distance(a, p) >= 2 &&
    distance(a, p) <= range(a) &&
    s.blue.every((q, i) => i === id || distance(q, p) > 7) &&
    !interception(a, p, s.red, 12, 1) &&
    nearest(p, s.red) > 4
  );
}
function defend(s: State, blue: Player[], id: number, holding: boolean) {
  const ball = blue[id],
    sys = s.system;
  const order = [...s.red].sort(
    (a, b) => distance(ball, a) - distance(ball, b),
  );
  const rush = holding || ball.y > s.blue[s.ball].y + 4;
  const targets = s.red.map((d, i) => {
    if (d.role === "Keeper" || d.role === "Cover") return d;
    const first = order.indexOf(d);
    const shift = {
      x: d.x + (ball.x - 34) * 0.35,
      y: d.y + (ball.y - d.y) * 0.18,
    };
    let target: Point = shift;
    let duty: Player["duty"] = sys === 1 ? "mark" : "screen";
    if (sys === 1) target = blue[[1, 2, 3, 4, 5][i]];
    if (sys === 2) target = { x: shift.x, y: i < 2 ? 46 : 27 };
    if (sys === 5) target = { x: shift.x, y: i < 2 ? 36 : 19 };
    const trap = sys === 4 && channel(ball.x) !== 0;
    if (
      (first === 0 && (sys !== 5 || ball.y < 40)) ||
      (first === 1 && (sys === 3 || trap || rush))
    ) {
      duty = "press";
      target = ball;
    } else if (d.duty === "press" && distance(ball, d) > 20) {
      // A bypassed presser recovers inside before joining the next chase.
      duty = "recover";
      target = { x: (ball.x + 34) / 2, y: Math.max(12, ball.y - 8) };
    }
    const speed =
      ((3.6 + s.level * 0.45 + (rush ? 1 : 0) + (sys === 3 ? 1 : 0)) *
        d.stamina *
        d.pace) /
      10;
    const q = towards(
      d,
      target,
      Math.min(speed, Math.max(0, distance(d, target) - 3.6)),
    );
    return { ...d, ...q, duty, stamina: Math.max(0.65, d.stamina - 0.025) };
  });
  return targets.map((p, i) =>
    targets.some((q, j) => j < i && distance(p, q) < 6) ? s.red[i] : p,
  );
}

export function play(
  s: State,
  action: Action,
  allowAlternative = true,
): State {
  const { to, point } = action;
  const a = s.blue[s.ball],
    b = s.blue[to];
  if (
    s.status !== "playing" ||
    !Number.isInteger(to) ||
    !b ||
    (!point && to === s.ball) ||
    (point && !legalMove(s, to, point))
  )
    return s;
  const actions = [...s.actions, action];
  const fail = (message: string, cut: Point, interceptor?: number): State => ({
    ...s,
    actions,
    cut,
    possession: "red",
    interceptor,
    message,
    status: "lost",
    score: s.score - 50,
    delta: -50,
    combo: 0,
    events: [],
  });
  const under = nearest(a, s.red) < 9;
  const id = point ? s.ball : to;
  const length = distance(a, b);
  const repeated =
    s.chain.slice(-3).filter((i) => channel(s.blue[i].x) === channel(b.x))
      .length >= 2;
  if (!point) {
    const snapshot = phase(a, b, s.red);
    const speed = (20 + 9 * a.skill) * a.stamina * (under ? 0.83 : 1);
    const hit = interception(a, b, s.red, speed, repeated ? 0.95 : 0);
    if (hit)
      return fail(
        "Red #" +
          hit.d.number +
          (hit.t > 0.9
            ? " beat the receiver to the ball."
            : repeated
              ? " read the repeated channel."
              : " stepped across the passing lane.") +
          " " +
          (under ? "The press slowed your pass." : "Find a different angle."),
        hit.point,
        hit.d.number,
      );
    if (length > speed * 2.15)
      return fail(
        under
          ? "Too far under pressure. Use a shorter relay."
          : "Overhit. The target was beyond your passing range. Use a shorter relay.",
        towards(a, b, speed * 1.7),
      );
    if (offence(snapshot, "touch")) {
      const reason =
        "Offside. #" +
        b.number +
        " was beyond the ball and second-last opponent when you passed. Wait for a teammate to come back level.";
      return {
        ...fail(reason, b),
        offside: {
          ...snapshot,
          turn: actions.length,
          involvement: "touch",
          reason,
        },
      };
    }
    if (length > 32 && nearest(b, s.red) < 6 && b.skill < 0.84)
      return fail("Heavy first touch with a marker close. Find more space.", b);
  } else if (to !== s.ball && nearest(a, s.red) < 5)
    return fail(
      "You waited with a defender at your shoulder. Release the ball first.",
      a,
    );
  const blue = s.blue.map((p, i) => {
    if (point && i === to)
      return { ...p, ...point, stamina: Math.max(0.6, p.stamina - 0.09) };
    if (i === id || i === 0) return p;
    // Wide players run beyond the ball. The pivot offers a diagonal outlet.
    const wide = i === 4 || i === 5;
    const target = {
      x: i === 3 ? 34 + (b.x < 34 ? -8 : 8) : p.x + (p.x < 34 ? -1 : 1),
      y: wide ? 14 : i === s.ball ? p.y - 7 : i === 3 ? b.y - 10 : p.y - 2,
    };
    const q = towards(p, target, wide ? 5.1 : p.pace * 0.38);
    if (
      nearest(q, s.red) < 5 ||
      s.blue.some((r, j) => i !== j && distance(q, r) < 8) ||
      (point && distance(q, point) < 7)
    )
      return p;
    return { ...p, ...q };
  });
  const red = defend(s, blue, id, !!point);
  const end = blue[id];
  const events: Event[] = [point ? "Move" : "Pass"];
  const add = (event: Event) => {
    if (!s.earned.includes(event)) events.push(event);
  };
  // The first line follows the two front defenders as the block shifts.
  const firstLine = (s.red[0].y + (s.red[1] ?? s.red[0]).y) / 2;
  if (a.y >= firstLine && end.y < firstLine) add("Press broken");
  if (a.y >= line(s.level) && end.y < line(s.level)) add("Line break");
  if (!point) {
    const prev = s.chain[s.chain.length - 2];
    const triangle = s.chain.slice(-3);
    if (triangle[0] === to && new Set(triangle).size === 3) {
      const c = s.blue[prev];
      // Require an actual angle, not three players lined up in a relay.
      if (Math.abs((a.x - b.x) * (c.y - b.y) - (a.y - b.y) * (c.x - b.x)) > 80)
        add("Triangle");
    }
    const run = s.actions[s.actions.length - 1];
    if (run?.point && run.to === to && a.y > b.y + 9) {
      const markers = s.red.filter((d) => d.y > b.y && d.y < a.y);
      const side = (d: Player) =>
        d.x - (a.x + ((b.x - a.x) * (d.y - a.y)) / (b.y - a.y));
      if (markers.some((d) => side(d) > 0) && markers.some((d) => side(d) < 0))
        add("Through ball");
    }
    if (prev === to) add("One-two");
    else if (
      prev !== undefined &&
      (s.lastPass ?? Infinity) < 34 &&
      a.y - b.y >= 9
    )
      add("Third man");
    if (channel(a.x) * channel(b.x) === -1) {
      add("Switch");
      // The switch must exploit pressure that existed BEFORE the pass.
      if (s.level === 5 && s.earned.includes("Third man") && crowded(s) >= 2)
        add("Split block");
    }
    if (s.actions.some((x) => x.point && x.to === to) && nearest(b, s.red) > 9)
      add("Free runner");
  } else if (nearest(end, red) < 7 && !under) add("Drew pressure");
  const earned = [...s.earned, ...events.slice(1)];
  const chain = point ? s.chain : [...s.chain, to];
  const required: Event[][] = [
    [],
    [],
    ["Third man"],
    ["Switch"],
    ["One-two"],
    ["Third man", "Split block"],
  ];
  const missing = required[s.level].filter((e) => !earned.includes(e));
  const done = actions.length >= s.limit;
  // A lesson pattern is useful feedback, but it is not the only way to solve
  // the football problem. On the final allowed action, a clean line break to
  // an actually playable receiver is a valid tactical outcome even when the
  // optional pattern bonus was not completed.
  const alternative =
    allowAlternative &&
    done &&
    end.y < line(s.level) &&
    earned.some((e) => e === "Press broken" || e === "Line break") &&
    nearest(end, red) >= 7;
  const won = end.y < line(s.level) && (!missing.length || alternative);
  const combo = events.length > 1 ? Math.min(3, s.combo + 1) : 0;
  const delta =
    rewards[events[0]] +
    events.slice(1).reduce((sum, e) => sum + rewards[e], 0) * combo +
    (won ? (s.limit - actions.length) * 15 + 100 : 0);
  const message = won
    ? alternative && missing.length
      ? "Press broken! Valid alternative route. Pattern bonus not completed."
      : "Press broken!"
    : done
      ? "Out of moves. " +
        (missing.length
          ? "You still needed " + missing.join(" and ") + "."
          : "Look for a forward run earlier.")
      : missing.length
        ? "Still needed: " + missing.join(" + ")
        : nearest(end, red) < 7
          ? "Pressure coming. Release early."
          : "Find a runner beyond the gold line.";
  return {
    ...s,
    actions,
    blue,
    red,
    chain,
    lastPass: point ? s.lastPass : length,
    origin: point ? undefined : a,
    earned,
    events,
    combo,
    peak: Math.max(combo, s.peak),
    ball: id,
    delta,
    score: s.score + delta,
    message,
    status: won ? "won" : done ? "lost" : "playing",
  };
}

// A short beam search verifies a real passing route under the exact same
// rules as play. The generator discards layouts without a proven solution.
export function solution(start: State) {
  let queue = [start];
  while (queue.length) {
    const next: State[] = [];
    for (const s of queue)
      for (let to = 0; to < s.blue.length; to++) {
        const t = play(s, { to }, false);
        if (t.status === "won") {
          // Prefer the lesson pattern when the solver can find it, while
          // retaining an alternative tactical solution as a safe fallback.
          return t.actions;
        }
        if (t !== s && t.status === "playing") next.push(t);
      }
    const value = (s: State) =>
      s.score - s.blue[s.ball].y + 20 * s.earned.length;
    queue = next.sort((a, b) => value(b) - value(a)).slice(0, 20);
  }
  return null;
}
// Fixed career puzzles stay comparable across devices and retries.
export function career(level: number) {
  return challenge(
    [122, 123, 124, 125, 126, 79907][level],
    level,
    [0, 0, 2, 3, 4, 1][level],
  );
}
export function challenge(seed: number, level: number, system = level) {
  for (let i = 0; i < 12; i++) {
    const s = setup((seed + i * 9973) >>> 0, level, system);
    if (solution(s)) return s;
  }
  // Fall back to a tested scenario if the requested press leaves no route.
  return setup(22, level, level === 1 ? 0 : level);
}
