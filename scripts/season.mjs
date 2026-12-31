import fs from "node:fs";
import { kickoffUTC } from "../src/lib/time.ts";
const url =
  "https://www.premierleague.com/en/news/4675097/all-380-fixtures-for-season-2026-27";
const raw = await (await fetch(url)).text();
const lines = raw
  .split("<p>")
  .slice(1)
  .join("\n")
  .replace(/<br[^>]*>/g, "\n")
  .replace(/<[^>]*>/g, "")
  .replaceAll("&amp;", "&")
  .replaceAll("&#39;", "'")
  .split("\n")
  .map((l) => l.trim());
const old = JSON.parse(fs.readFileSync("src/schedule.json"));
const teams = [...new Set(old.flatMap((g) => [g.home_team, g.away_team]))];
const aliases = {
  "Man City": "Manchester City",
  "Man Utd": "Manchester United",
  Spurs: "Tottenham Hotspur",
  "Nott'm Forest": "Nottingham Forest",
  Bournemouth: "AFC Bournemouth",
};
const club = (n) =>
  aliases[n] || teams.find((t) => t === n || t.startsWith(n + " "));
let date, day, start;
const games = [];
for (let l of lines) {
  const d = l.match(
    /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) (\d+) (\w+)/,
  );
  if (d) {
    day = d[1];
    date = new Date(
      d[2] +
        " " +
        d[3] +
        " " +
        (/Aug|Sep|Oct|Nov|Dec/.test(d[3]) ? 2026 : 2027) +
        " UTC",
    )
      .toISOString()
      .slice(0, 10);
  }
  if (!l.includes(" v ")) continue;
  let [h, a] = l
    .replace("GMT ", "")
    .replace(/^\d\d:\d\d\s*/, "")
    .split(/\s*[(\*]/)[0]
    .trim()
    .split(" v ")
    .map(club);
  if (!h || !a) {
    console.log(l.slice(0, 90));
    continue;
  }
  if (
    h === "Liverpool" &&
    a === "Brighton & Hove Albion" &&
    date === "2026-10-24"
  )
    continue;
  if (games.some((g) => g.home_team === h && g.away_team === a)) continue;
  const time =
    l.match(/^\d\d:\d\d/)?.[0] ||
    (["Saturday", "Sunday", "Monday"].includes(day) ? "15:00" : "20:00");
  if (games.length % 10 === 0) start = date;
  const prior = old.find((g) => g.home_team === h && g.away_team === a);
  games.push({
    id:
      prior?.id ||
      "pl-2627-" + (h + "-" + a).toLowerCase().replace(/[^a-z]+/g, "-"),
    league: "Premier League",
    season: "2026/27",
    round_start: start,
    home_team: h,
    away_team: a,
    kickoff_at: kickoffUTC(date + "T" + time, "Europe/London"),
    status: "scheduled",
    home_score: null,
    away_score: null,
  });
}
console.log(
  games.filter((g, i) => games.findIndex((x) => x.id === g.id) !== i),
  lines.filter((l) => l.includes("Monday") || l.includes("Sunday 30 May")),
);
console.log(
  games.length,
  new Set(games.map((g) => g.id)).size,
  games.slice(-1),
);
if (games.length === 380 && new Set(games.map((g) => g.id)).size === 380)
  fs.writeFileSync("src/schedule.json", JSON.stringify(games, null, 2) + "\n");
