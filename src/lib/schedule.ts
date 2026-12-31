import { normalise, type Game } from "../predictor.ts";

// Validate provider/database rows before they can replace the visible feed.
export function ingestSchedule(rows: Game[], now = Date.now()) {
  return normalise(rows, now);
}
