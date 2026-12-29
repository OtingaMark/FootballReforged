import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { type Attempt, progress } from "./study";

function read(key: string): Attempt[] {
  try {
    const log = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(log) ? log : [];
  } catch {
    return [];
  }
}
export function useStudy(member: string | undefined, online: boolean) {
  const key = "fr.study." + (member ?? "guest");
  const [snapshot, set] = useState(() => ({ key, log: read(key) }));
  const [warning, warn] = useState("");
  const log = snapshot.key === key ? snapshot.log : read(key);
  function save(list: Attempt[]) {
    set({ key, log: list });
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      warn("Learning progress is temporary on this device.");
    }
  }
  useEffect(() => {
    warn("");
    if (!member || !online || !supabase) return;
    let active = true;
    const db = supabase;
    async function restore(member: string) {
      const { data, error } = await db
        .from("press_learning")
        .select("entry")
        .eq("member", member)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (!active) return;
      if (error || !Array.isArray(data)) {
        warn("Learning records available locally only.");
        return;
      }
      // Read again after the request so an attempt finished during restore survives.
      const local = read(key);
      const remote: Attempt[] = data
        .map((row) => row.entry)
        .filter(
          (a) =>
            a &&
            typeof a.id === "string" &&
            Number.isInteger(a.lesson) &&
            Number.isFinite(a.at) &&
            Number.isInteger(a.hints) &&
            typeof a.mistake === "string",
        );
      const entries = new Map(remote.map((a) => [a.id, a]));
      const missing = local.filter((a) => !entries.has(a.id));
      for (const a of missing) entries.set(a.id, a);
      save([...entries.values()].sort((a, b) => a.at - b.at));
      if (missing.length) await sync(missing);
    }
    void restore(member);
    return () => {
      active = false;
    };
  }, [member, online]);
  async function sync(list: Attempt[]) {
    if (!supabase || !member || !online) return;
    const { error } = await supabase.from("press_learning").upsert(
      list.map((entry) => ({ member, id: entry.id, entry })),
      { ignoreDuplicates: true },
    );
    if (error) warn("Learning records available locally only.");
  }
  return {
    ...progress(log),
    warning,
    log,
    add: (a: Attempt) => {
      save([...log, a]);
      void sync([a]);
    },
  };
}
