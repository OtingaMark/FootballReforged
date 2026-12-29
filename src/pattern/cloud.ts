import { levels, type Progress } from "./levels.ts";
import { read, write } from "./storage.ts";
import type { RecordRow } from "../lib/database.ts";

// Never merge guest data into an account or replace the active replay/seed.
export function mergeRecords(
  p: Progress,
  owner: string,
  day: string,
  rows: RecordRow[],
) {
  const remote = new Map(
    rows
      .filter(
        (r) =>
          r.member === owner &&
          Number.isSafeInteger(r.best) &&
          r.best > 0 &&
          r.best % 100 === 0,
      )
      .map((r) => [r.challenge, r.best]),
  );
  const uploads: RecordRow[] = [];
  function maximum(challenge: string, local: number) {
    const cloud = remote.get(challenge) || 0;
    if (local > cloud) uploads.push({ member: owner, challenge, best: local });
    return Math.max(local, cloud);
  }
  const records = { ...p.records };
  for (const l of levels) {
    const value = maximum(l.id, records[l.id] || 0);
    if (value < l.target * 100) break;
    records[l.id] = value;
  }
  for (const [challenge, mode] of [
    ["lead-v2", ""],
    ["arena-v1", "arena-v1"],
    ["daily-v1-" + day, day],
  ]) {
    const local = read(mode, owner);
    const best = maximum(challenge, local.best);
    if (best > local.best && !write({ ...local, best }, mode, owner))
      throw Error("Device storage unavailable");
  }
  return { progress: { ...p, records }, uploads };
}
