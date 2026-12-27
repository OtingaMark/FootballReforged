import {
  challenge,
  play,
  solution,
  type Action,
  type State,
} from "./engine.ts";

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);
export function daily(day: string) {
  const seed = Number(day.replace(/-/g, ""));
  return challenge(seed, 1 + (seed % 5), (seed * 7) % 6);
}

// Rebuild from the UTC challenge, never from a player's partial attempt.
// Refuse a stale build, seed mismatch, illegal step or incomplete replay.
export function official(day: string, start: State) {
  const initial = daily(day);
  if (JSON.stringify(initial) !== JSON.stringify(start)) return null;
  const route = solution(initial);
  if (!route) return null;
  const frames = [initial];
  for (const action of route) {
    const before = frames[frames.length - 1];
    const after = play(before, action);
    if (before === after || after.status === "lost") return null;
    frames.push(after);
  }
  const end = frames[frames.length - 1];
  return end.status === "won" && verify(day, route) === end.score
    ? frames
    : null;
}

// Accept only decisions. Neither scores nor player coordinates supplied by
// a browser are authoritative. A move target is checked by the engine.
export function verify(day: string, raw: unknown) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 9) return null;
  let state = daily(day);
  for (const entry of raw) {
    if (!Number.isInteger(entry?.to)) return null;
    const a: Action = { to: entry.to };
    if (entry.point !== undefined) {
      const p = entry.point;
      if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return null;
      a.point = { x: p.x, y: p.y };
    }
    const next = play(state, a);
    if (next === state) return null;
    state = next;
  }
  return state.status === "won" ? state.score : null;
}
