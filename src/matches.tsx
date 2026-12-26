import { defaultZone, displayTime, demoDate, kickoffUTC } from "./lib/time";

// Use fictional clubs so sample fixtures can't be mistaken for a live feed.
export const clubs = [
  ["Northbank FC", "NB", "#db2437"],
  ["Eastport City", "EC", "#3898d7"],
  ["Kingsbridge", "KB", "#2855bd"],
  ["Westford", "WF", "#8b2747"],
  ["Rovers", "RV", "#178163"],
  ["Albion", "AL", "#764dc4"],
];
// The demo always previews tomorrow in Nairobi, regardless of the visitor's time zone.
const tomorrow = demoDate(1);
const scheduled = (clock: string) =>
  kickoffUTC(tomorrow + "T" + clock, defaultZone);
export const games = [
  { home: 0, away: 1, kickoff: scheduled("15:00"), pick: "2–1" },
  { home: 2, away: 3, kickoff: scheduled("17:30"), pick: "1–1" },
  { home: 4, away: 5, kickoff: scheduled("20:00"), pick: "0–2" },
];
export const results = [
  {
    home: 0,
    away: 4,
    score: "1–0",
    kickoff: kickoffUTC(demoDate(-1) + "T15:00", defaultZone),
  },
  {
    home: 1,
    away: 3,
    score: "2–2",
    kickoff: kickoffUTC(demoDate(-1) + "T19:30", defaultZone),
  },
];
export function Timestamp({ utc, zone }: { utc: string; zone: string }) {
  return <time dateTime={utc}>{displayTime(utc, zone)}</time>;
}
export const leaders = [
  ["Amani XI", 128],
  ["The Gaffer", 124],
  ["Nia K.", 119],
  ["Sam United", 116],
  ["Otieno FC", 112],
  ["Tess 10", 109],
  ["Mo City", 105],
] as const;
