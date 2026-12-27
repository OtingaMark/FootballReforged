import { type State } from "./engine";

export const root = "/games/break-the-press";
export type Result = {
  id: string;
  title: string;
  score: number;
  turns: number;
  peak: number;
  events: string[];
  seed: number;
};
export type Records = {
  history?: (Result & { won: boolean })[];
  unlocked?: string[];
  best: Record<string, Result>;
  last?: Result;
  sound: boolean;
};
const key = (member?: string) => "fr.press.v1" + (member ? "." + member : "");
export function load(member?: string): Records {
  try {
    const r = JSON.parse(localStorage.getItem(key(member)) || "null");
    if (r?.best) return r;
  } catch {
    /* Private storage is optional. */
  }
  return { best: {}, sound: false };
}
export function record(data: Records, s: State, id: string, title: string) {
  const result: Result = {
    id,
    title,
    score: s.score,
    turns: s.actions.length,
    peak: s.peak,
    events: s.earned,
    seed: s.seed,
  };
  const best = { ...data.best };
  const won = s.status === "won";
  const history = [{ ...result, won }, ...(data.history ?? [])].slice(0, 30);
  if (!won) return { ...data, history };
  // An achievement survives a better run that used a different tactic.
  const unlocked = [
    ...new Set([
      ...stats(data).badges,
      ...stats({ best: { [id]: result }, sound: false }).badges,
    ]),
  ];
  if (!best[id] || s.score > best[id].score) best[id] = result;
  return { ...data, last: result, best, history, unlocked };
}
export function persist(data: Records, member?: string) {
  try {
    localStorage.setItem(key(member), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function stats(r: Records) {
  const rows = Object.values(r.best);
  const level = rows.filter((x) => x.id.startsWith("career")).length;
  const badges = [
    ["The Escape Artist", rows.length > 0],
    ["Line Breaker", rows.some((x) => x.events.includes("Line break"))],
    ["Third-Man Specialist", rows.some((x) => x.events.includes("Third man"))],
    ["Switch Master", rows.some((x) => x.events.includes("Switch"))],
    ["Ice Cold", rows.some((x) => x.peak >= 3)],
    ["One-Touch Wonder", rows.some((x) => x.events.includes("One-two"))],
    ["Perfect Possession", rows.some((x) => x.turns <= 2)],
    ["High Press Survivor", !!r.best.career1],
  ] as const;
  return {
    level,
    badges: [
      ...new Set([
        ...(r.unlocked ?? []),
        ...badges.filter((x) => x[1]).map((x) => x[0]),
      ]),
    ],
    high: Math.max(0, ...rows.map((x) => x.score)),
    rank: [
      "Academy",
      "Press Resistant",
      "Midfield Controller",
      "Tactical Architect",
      "Press Breaker Elite",
    ][Math.min(4, Math.floor((level * 4) / 6))],
  };
}

let context: AudioContext | undefined;
// Short percussive sound effects are synthesized only after a user gesture.
export function contact(result: State["status"]) {
  if (!window.AudioContext) return;
  try {
    const ctx = (context ??= new AudioContext());
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    const length = result === "playing" ? 0.09 : 0.32;
    osc.frequency.setValueAtTime(
      result === "lost" ? 110 : 330,
      ctx.currentTime,
    );
    osc.frequency.exponentialRampToValueAtTime(
      result === "won" ? 820 : 46,
      ctx.currentTime + length,
    );
    gain.gain.setValueAtTime(0.13, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + length);
  } catch {
    /* Visual feedback is always present. */
  }
}
