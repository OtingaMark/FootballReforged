// All three activities are unranked. Input timing is measured locally.
export const quiz = [
  {
    category: "Laws",
    question: "Which restart cannot lead directly to an offside offence?",
    options: ["Free kick", "Throw-in"],
    correct: 1,
    why: "A player receiving the ball directly from a throw-in is exempt.",
    source: "https://www.theifab.com/laws/latest/offside/",
  },
  {
    category: "Tactics",
    question:
      "A back four faces three forwards. Before a midfielder joins the press, what numerical advantage does the back four have?",
    options: ["One spare player", "Two spare players"],
    correct: 0,
    why: "Four against three leaves one spare. The goalkeeper is excluded here.",
    source: "/games/break-the-press/training",
  },
  {
    category: "History",
    question: "Who won the first Premier League season in 1992/93?",
    options: ["Arsenal", "Manchester United"],
    correct: 1,
    why: "Manchester United took the inaugural title.",
    source: "https://www.premierleague.com/en/news/58731/1000",
  },
  {
    category: "Competitions",
    question:
      "In a 20-club double round robin, how many league games does each club play?",
    options: ["38", "40"],
    correct: 0,
    why: "Each club has 19 opponents, home and away.",
    source: "/predictor/league",
  },
  {
    category: "Clubs",
    question: "Who completed the 2003/04 Premier League undefeated?",
    options: ["Liverpool", "Arsenal"],
    correct: 1,
    why: "Arsenal finished the league campaign without losing a match.",
    source: "https://www.premierleague.com/en/news/59016/1000",
  },
  {
    category: "Laws",
    question:
      "Part of the ball still overhangs the touchline. Has it crossed completely?",
    options: ["No", "Yes"],
    correct: 0,
    why: "The whole ball must cross the line to be out of play.",
    source: "https://www.theifab.com/laws/latest/the-ball-in-and-out-of-play/",
  },
];
export const squad = [
  ["Vale", "Defender", 4, 7],
  ["Rae", "Midfield", 5, 9],
  ["Sol", "Forward", 4, 8],
  ["Ari", "Defender", 2, 4],
  ["Bo", "Midfield", 3, 6],
  ["Kit", "Forward", 2, 3],
  ["Ren", "Midfield", 2, 4],
  ["Drew", "Defender", 3, 5],
  ["Jay", "Forward", 3, 6],
] as const;
export function evaluate(ids: number[]) {
  const team = [...new Set(ids)].map((i) => squad[i]).filter(Boolean);
  const budget = team.reduce((v, p) => v + p[2], 0);
  const valid =
    team.length === 3 &&
    new Set(team.map((p) => p[1])).size === 3 &&
    budget <= 10;
  return {
    budget,
    valid,
    score: valid ? team.reduce((v, p) => v + p[3], 0) : 0,
  };
}
export function aim(ms: number) {
  const step = Math.max(0, ms) % 4000;
  return Math.round((step <= 2000 ? step : 4000 - step) / 20);
}
export const targets = [52, 74, 38, 60, 85];
export function points(power: number, target: number) {
  return Math.max(0, 100 - 5 * Math.abs(power - target));
}
