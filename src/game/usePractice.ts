import { useEffect, useState } from "react";
import { load, persist, type Records, type Result } from "./progress";
import { supabase } from "../lib/supabase";

function isBest(r: Result) {
  return (
    r &&
    /^(career|training)[0-5]$/.test(r.id) &&
    typeof r.title === "string" &&
    Number.isSafeInteger(r.score) &&
    r.score > 0 &&
    Number.isSafeInteger(r.turns) &&
    Number.isSafeInteger(r.peak) &&
    Array.isArray(r.events) &&
    r.events.every((e) => typeof e === "string")
  );
}

// Keep guest play separate from signed-in progress, including on logout.
// Only practice bests sync. Daily verification always uses the replay endpoint.
export function usePractice(member: string | undefined, online: boolean) {
  const [snapshot, set] = useState(() => ({ member, data: load(member) }));
  const [warning, warn] = useState("");
  const data = member === snapshot.member ? snapshot.data : load(member);
  useEffect(() => {
    set({ member, data: load(member) });
    warn("");
  }, [member]);
  useEffect(() => {
    if (!member || !online || !supabase) return;
    let active = true;
    const db = supabase;
    async function restore(member: string) {
      const { data: rows, error } = await db
        .from("press_practice")
        .select("result")
        .eq("member", member);
      if (!active) return;
      if (error || !Array.isArray(rows)) {
        warn("Practice sync unavailable. Scores stay on this device.");
        return;
      }
      const local = load(member);
      for (const { result } of rows) {
        if (
          isBest(result) &&
          result.score > (local.best[result.id]?.score ?? 0)
        )
          local.best[result.id] = result;
      }
      if (!persist(local, member)) {
        warn("Device storage unavailable.");
        return;
      }
      set({ member, data: local });
      warn("");
    }
    void restore(member);
    return () => {
      active = false;
    };
  }, [member, online]);
  function store(next: Records) {
    const saved = persist(next, member);
    set({ member, data: next });
    if (!saved)
      warn("Device storage unavailable. Practice progress is temporary.");
    const result = next.last;
    if (
      !member ||
      !supabase ||
      !online ||
      !result ||
      !isBest(result) ||
      data.last === result ||
      next.best[result.id] !== result
    )
      return;
    void supabase
      .from("press_practice")
      .upsert({ member, challenge: result.id, result })
      .then(({ error }) => {
        if (error)
          warn("Practice sync unavailable. Scores stay on this device.");
      });
  }
  return { data, store, warning };
}
