import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { useOnline } from "../Pwa";
import { loadProgress, saveProgress, type Progress } from "./levels";
import { mergeRecords } from "./cloud";

// Fetch and upsert only private maxima. Arena posting always requires a separate
// explicit request and verified replay. An account switch unmounts this hook.
export function useRecords(
  owner: string | undefined,
  scope: string,
  day: string,
  revision: string,
  apply: (p: Progress) => void,
) {
  const online = useOnline();
  const [status, set] = useState("Local only");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const db = supabase;
    if (!owner || !online || !db) return;
    const member = owner;
    let active = true;
    const controller = new AbortController();
    const challenges = ["lead-v2", "arena-v1", "daily-v1-" + day];
    async function sync() {
      if (!db) return;
      const { data, error } = await db
        .from("pattern_records")
        .select("member,challenge,best")
        .eq("member", member)
        .or(
          "challenge.like.academy-v1-*,challenge.in.(" +
            challenges.join(",") +
            ")",
        )
        .abortSignal(controller.signal);
      if (!active) return;
      if (error || !data) throw Error();
      const { progress, uploads } = mergeRecords(
        loadProgress(scope),
        member,
        day,
        data,
      );
      if (!saveProgress(scope, progress)) throw Error();
      apply(progress);
      if (uploads.length) {
        const reply = await db
          .from("pattern_records")
          .upsert(uploads, { onConflict: "member,challenge" })
          .abortSignal(controller.signal);
        if (reply.error) throw Error();
      }
      if (active) set("Records synced");
    }
    set("Syncing records…");
    const timer = setTimeout(
      () =>
        void sync().catch(() => {
          if (active) set("Sync failed · local only");
        }),
      600,
    );
    const timeout = setTimeout(() => controller.abort(), 15000);
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [owner, scope, day, online, revision, attempt, apply]);
  return {
    status: !online
      ? "Offline · local only"
      : !owner
        ? "Guest · local only"
        : !supabase
          ? "Local only"
          : status,
    retry: () => retry((n) => n + 1),
  };
}
