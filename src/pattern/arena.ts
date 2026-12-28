import { play, start } from "./engine.ts";
export const version = "arena-v1";
export const limit = 24;
export const validName = (s: unknown): s is string =>
  typeof s === "string" && /^[a-zA-Z][a-zA-Z0-9_]{2,15}$/.test(s);
export function verify(run: unknown) {
  if (!Array.isArray(run) || run.length > limit) return null;
  let g = start();
  for (const i of run) {
    const next = play(g, i);
    if (g === next) return null;
    g = next;
  }
  return g.over || g.turn === limit ? g.count * 100 : null;
}
