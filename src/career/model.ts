export type Fields = Record<string, string>;
export const categories = [
  "Club identity",
  "Financial",
  "Squad building",
  "Tactical",
  "Performance",
  "Narrative",
];
export const levels = ["Standard", "Hard", "Expert"];
export function generate(
  p: Fields,
  category: string,
  difficulty: string,
  seed: string,
) {
  // Stable selection allows a shared seed to reproduce a brief without sharing a save.
  const hash = Array.from(seed + p.Club + p.Season + p.League).reduce(
    (h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0,
    0,
  );
  const i = category === "Random" ? hash % 6 : categories.indexOf(category);
  const games = [3, 5, 8][levels.indexOf(difficulty)];
  const [title, a, b] = [
    [
      "The club DNA",
      "Choose one trait to preserve from your current XI",
      "Identify a player who embodies that trait",
    ],
    [
      "Balance the books",
      "Freeze new transfer spending",
      "Record wages or fees saved by using an existing player",
    ],
    [
      "Next in line",
      "Name an understudy for a key role",
      "Review their readiness after the run",
    ],
    [
      "The shape test",
      "Choose a pressing trigger for your current formation",
      "Log one example where the press worked or failed",
    ],
    [
      "Raise the floor",
      "Set a points target from your last three results",
      "Compare points per game against that baseline",
    ],
    [
      "The dressing room",
      "Choose a player whose role is uncertain",
      "Write a decision on their future after the run",
    ],
  ][i];
  return {
    title: p.Club + " · " + title,
    category: categories[i],
    difficulty,
    seed,
    story:
      [p.League, p.Season, p.Type].filter(Boolean).join(" · ") +
      " — " +
      (p.Ambition || "Build a sustainable squad") +
      ". " +
      [
        "Test your identity without changing the squad.",
        "Protect the budget before recruiting.",
        "Check your depth before entering the market.",
        "Find out whether the system suits your players.",
        "Measure consistency against your own form.",
        "Give a fringe player a clear path.",
      ][i],
    rules: p.Rules || "Keep current save restrictions",
    goals: [
      a,
      "Complete " +
        games +
        " matches and record " +
        ["a recurring pattern", "a selection decision", "one adjustment"][
          hash % 3
        ],
      b,
    ],
    bonus: "Write a journal review with a specific next step",
    done: [] as number[],
    accepted: false,
  };
}
export type Card = ReturnType<typeof generate>;
export type Career = {
  id: string;
  profile: Fields;
  entries: Fields[];
  cards: Card[];
};
export function totals(rows: Fields[]) {
  const sum = (kind: string) =>
    rows
      .filter((r) => r.Event === kind)
      .reduce((n, r) => n + Number(r.Fee || 0), 0);
  const spent = sum("Purchase"),
    sales = sum("Sale");
  return {
    spent,
    sales,
    net: spent - sales,
    missing: rows.some((r) => ["Purchase", "Sale"].includes(r.Event) && !r.Fee),
  };
}
export function review(p: Fields, d: Fields) {
  const reasons: string[] = [];
  let risk = 0;
  for (const [field, cap] of [
    ["Fee", "Budget"],
    ["Wage", "Wage cap"],
  ]) {
    if (!d[field] || !p[cap]) {
      reasons.push(field + " or limit unknown");
      risk = Math.max(risk, 1);
      continue;
    }
    if (+d[field] > +p[cap])
      return (
        "Unrealistic under the selected rules — " + field + " exceeds " + cap
      );
    if (+d[field] > 0.75 * +p[cap]) {
      risk++;
      reasons.push(field + " uses over 75% of " + cap);
    }
  }
  for (const key of Object.keys(d).filter(
    (k) => !["Fee", "Wage"].includes(k),
  )) {
    if (d[key] === "Conflict") {
      risk++;
      reasons.push(key + " conflicts with plan");
    }
    if (d[key] === "Unknown") {
      risk = Math.max(1, risk);
      reasons.push(key + " unknown");
    }
  }
  if (d["House rules"] === "Conflict")
    return "Unrealistic under the selected rules — breaks a house rule";
  if (reasons.some((r) => r.includes("unknown")))
    return "More information needed — " + reasons.join(", ");
  const index = Math.min(
    3,
    Math.max(
      risk ? 1 : 0,
      risk +
        (p.Strictness === "Highly realistic"
          ? 1
          : p.Strictness === "Relaxed"
            ? -1
            : 0),
    ),
  );
  return (
    ["Highly realistic", "Plausible", "Ambitious but possible", "Unlikely"][
      index
    ] +
    " — " +
    (reasons.join(", ") || "within limits and all supplied fit checks agree") +
    " (" +
    p.Strictness +
    ")"
  );
}
export function summary(rows: Fields[]) {
  const { spent, sales, net, missing } = totals(rows);
  return (
    (missing ? "Known fees only · " : "") +
    "Spent " +
    spent +
    " · Sales " +
    sales +
    " · Net " +
    net
  );
}
export function report(rows: Fields[]) {
  return [...new Set(rows.map((r) => r.Season))]
    .map((season) => {
      const list = rows.filter((r) => r.Season === season);
      return (
        season +
        " · " +
        summary(list) +
        "\n" +
        list
          .map((r) =>
            [r.Event, r.Position, r.Notes, r.Fee].filter(Boolean).join(" · "),
          )
          .join("\n")
      );
    })
    .join("\n\n");
}
