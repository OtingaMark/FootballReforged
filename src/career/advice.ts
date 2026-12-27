import { generate, levels, summary, type Career } from "./model.ts";

// Never assume a recorded signing is still at the club. The manual roster is authoritative.
function depth(save: Career) {
  const counts = new Map<string, number>();
  for (const line of (save.profile.Squad || "").split("\n")) {
    const role = line
      .trim()
      .toUpperCase()
      .match(/^(GK|LB|RB|RWB|LWB|CB|CDM|CM|CAM|LM|RM|LW|RW|CF|ST)\b/)?.[1];
    if (role) counts.set(role, (counts.get(role) || 0) + 1);
  }
  return counts;
}
export function suggest(save: Career, difficulty = levels[0], seed = "1") {
  const p = save.profile;
  const n = levels.indexOf(difficulty) + 1;
  const player = p["Career type"] === "Player Career";
  const ambition = [p.Ambition, p.Type, p.Rules].join(" ");
  const europe = /europ|champions league/i.test(ambition);
  const youth = /youth|academy|young/i.test(ambition);
  const rows = save.entries.filter((r) => r.Season === p.Season);
  const recent = rows.filter((r) => r.Event === "Match").slice(-1)[0];
  const crowded = [...depth(save)].sort((a, b) => b[1] - a[1])[0];
  const card = generate(p, "Performance", difficulty, seed);
  const goals: string[] = [];
  if (player)
    goals.push(
      "Record your role and match rating in " + (2 + n) + " appearances",
      "Review one skill after each appearance",
    );
  else {
    if (europe)
      goals.push(
        "Finish in a qualification place for " +
          (/champions league/i.test(ambition)
            ? "the Champions League"
            : "European competition"),
      );
    if (youth)
      goals.push(
        "Give " +
          n +
          " academy prospect(s) at least two first-team appearances each",
      );
    if (p.Budget)
      goals.push(
        "Keep new commitments within the available " + p.Budget + " from today",
      );
    if (crowded && crowded[1] >= 2)
      goals.push(
        "Compare two " +
          crowded[0] +
          " options over " +
          (2 + n) +
          " matches before recruiting",
      );
    const purchase = rows.filter((r) => r.Event === "Purchase").slice(-1)[0];
    if (purchase)
      goals.push(
        "Review " +
          purchase.Notes +
          " after " +
          (n + 2) +
          " matches and record minutes played",
      );
    if (/promoted/i.test(ambition))
      goals.unshift("Finish above the relegation places");
  }
  if (goals.length < 2)
    goals.push(
      "Record " + (n + 2) + " match results and review one recurring issue",
      "Test one adjustment in the next " + (n + 1) + " appearances",
    );
  return {
    ...card,
    title:
      p.Club +
      " · " +
      (player
        ? "Earn your place"
        : europe
          ? "The European project"
          : youth
            ? "The academy pathway"
            : "Season plan"),
    story: [
      p.Season || "This season",
      p.Ambition || p.Type,
      crowded && crowded[1] > 1 && !player
        ? crowded[1] + " listed at " + crowded[0]
        : null,
      recent && "Last result · " + recent.Notes,
      rows.length && summary(rows),
    ]
      .filter(Boolean)
      .join(" · "),
    goals: goals.slice(0, 3),
  };
}
export function advise(save: Career, question: string) {
  const p = save.profile;
  const q = question
    .toLowerCase()
    .replace(/right[ -]?backs?/g, "rb")
    .replace(/left[ -]?backs?/g, "lb");
  const role = q
    .match(/\b(gk|lb|rb|rwb|lwb|cb|cdm|cm|cam|lm|rm|lw|rw|cf|st)\b/)?.[1]
    .toUpperCase();
  const count = role && depth(save).get(role);
  const facts = [
    p.Club,
    p.Edition,
    p.Season,
    p.Ambition,
    p.Rules && "Rules · " + p.Rules,
    p.Budget && "Available · " + p.Budget,
  ].filter(Boolean);
  let advice = "";
  if (/spent|spend|finance|budget|sales|net cost/.test(q)) {
    const fees = save.entries.filter((r) =>
      ["Purchase", "Sale"].includes(r.Event),
    );
    if (!fees.length)
      return "No transfers recorded yet. Add a purchase or sale in Career History.";
    return (
      p.Club +
      " · All recorded seasons\n" +
      summary(fees) +
      "\n" +
      fees
        .map((r) =>
          [r.Season, r.Event, r.Notes, r.Fee || "Unknown fee"]
            .filter(Boolean)
            .join(" · "),
        )
        .join("\n")
    );
  }
  if (role || /sign|transfer|recruit|depth/.test(q)) {
    if (role)
      facts.push(
        count ? count + " listed at " + role : "No recorded depth at " + role,
      );
    advice =
      count && count >= 2
        ? "Compare minutes, age, form and fitness first. With two options already, defer a signing unless the target adds a missing role or someone leaves."
        : "Which role needs cover? Add your squad with position codes and compare the fee and wages against your limits.";
  } else if (/wing|tactic|formation|conced/.test(q)) {
    if (p.Formation) facts.push(p.Formation);
    advice = /3-5-2/.test(q + " " + p.Formation)
      ? "Keep one wing-back deeper and ask the near midfielder to cover the channel. Track wide chances conceded over three matches."
      : "What formation and defensive roles do you use? Try staggering the full-backs and compare wide chances conceded.";
  } else if (/academy|youth|develop/.test(q))
    advice =
      "Pick a prospect with a route to minutes. Review their form and fitness after two appearances before deciding on a loan.";
  else if (/champions league|europe/i.test(q + " " + p.Ambition))
    advice =
      "Protect your league XI. Identify two rotation options for European weeks and review fitness before each double matchweek.";
  else advice = suggest(save).goals.join(" · ");
  return "Your save · " + facts.join(" · ") + "\nSuggestion · " + advice;
}
