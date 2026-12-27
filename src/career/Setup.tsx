import { useState } from "react";
import { Inputs } from "./Tools";
import type { Fields } from "./model";
// Editable starting suggestions, independent of game edition or promotions in a save.
const clubs = [
  [
    "England",
    "Premier League",
    "Everton|Arsenal|Liverpool|Manchester City|Manchester United|Chelsea|Tottenham Hotspur|Aston Villa|Brighton|Newcastle United|Brentford|Fulham|Crystal Palace|Bournemouth|Nottingham Forest|West Ham United|Wolves|Leeds United",
  ],
  [
    "Spain",
    "La Liga",
    "Barcelona|Real Madrid|Atlético Madrid|Sevilla|Valencia|Athletic Club",
  ],
  ["Italy", "Serie A", "AC Milan|Inter Milan|Juventus|Roma|Napoli|Lazio"],
  [
    "Germany",
    "Bundesliga",
    "Bayern Munich|Borussia Dortmund|Bayer Leverkusen|RB Leipzig",
  ],
  ["France", "Ligue 1", "Paris Saint-Germain|Marseille|Lyon|Monaco"],
  ["Netherlands", "Eredivisie", "Ajax|PSV|Feyenoord"],
  ["Scotland", "Premiership", "Celtic|Rangers"],
  ["Kenya", "Kenyan Premier League", "Gor Mahia|AFC Leopards"],
].flatMap(([Country, League, names]) =>
  names.split("|").map((Club) => ({ Club, Country, League })),
);
export function Setup({ profile: p = {} }: { profile?: Fields }) {
  const [club, set] = useState(p.Club || "");
  const match = clubs.find(
    (c) => c.Club.toLowerCase() === club.trim().toLowerCase(),
  );
  const defaults = club === p.Club ? p : match;
  return (
    <>
      <p>Choose a club or type your own. You control your save in the game.</p>
      <label>
        Club
        <input
          name="Club"
          autoComplete="off"
          required
          maxLength={100}
          pattern=".*\S.*"
          placeholder="Search by name"
          value={club}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {club.trim() &&
        !match &&
        clubs
          .filter((c) =>
            c.Club.toLowerCase().includes(club.trim().toLowerCase()),
          )
          .slice(0, 5)
          .map((c) => (
            <button type="button" key={c.Club} onClick={() => set(c.Club)}>
              {c.Club} · {c.Country}
            </button>
          ))}
      {defaults?.League && (
        <p>
          {defaults.League} · {defaults.Country} · Editable below
        </p>
      )}
      <label>
        Game edition
        <input
          required
          name="Edition"
          list="versions"
          defaultValue={p.Edition || "EA SPORTS FC 27"}
        />
      </label>
      <datalist id="versions">
        {[
          "EA SPORTS FC 27",
          "EA SPORTS FC 26",
          "EA SPORTS FC 25",
          "EA SPORTS FC 24",
          "FIFA 23",
        ].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </datalist>
      <Inputs
        defaults={p}
        names={[["Career type", ["Manager Career", "Player Career"]]]}
      />
      <details open={!!p.Club}>
        <summary>Optional settings</summary>
        <Inputs
          key={match?.Club || String(club === p.Club)}
          defaults={defaults}
          names={["League", "Country"]}
        />
        <Inputs
          defaults={p}
          names={[
            "Season",
            "Manager",
            "Budget",
            "Wage cap",
            "Rules",
            "Ambition",
            "Difficulty and settings",
            [
              "Type",
              [
                "Realistic rebuild",
                "Youth development",
                "Road to glory",
                "Fallen giant revival",
                "Financial recovery",
                "Tactical project",
                "Custom",
              ],
            ],
            ["Strictness", ["Balanced", "Highly realistic", "Relaxed"]],
          ]}
        />
      </details>
    </>
  );
}
