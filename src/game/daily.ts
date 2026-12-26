import { challenge, play, type Action } from "./engine.ts";

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);
export function daily(day: string) {
  const seed = Number(day.replace(/-/g, ""));
  return challenge(seed, 1 + (seed % 5), (seed * 7) % 6);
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
