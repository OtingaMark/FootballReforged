import { useEffect, useState } from "react";
import { displayTime } from "./lib/time";
import { supabase } from "./lib/supabase";
import { normalise, type Game } from "./predictor";
import snapshot from "./schedule.json";
import { useOnline } from "./Pwa";
export const schedule = normalise(snapshot, Date.now());
export const enabled =
  import.meta.env.VITE_PREDICTOR_ENABLED === "true" && !!supabase;
export function useSchedule() {
  const online = useOnline();
  const [games, set] = useState<Game[]>(schedule);
  const [verified, mark] = useState(false);
  const [attempt, refresh] = useState(0);
  useEffect(() => {
    const db = supabase;
    if (!enabled || !online || !db) {
      mark(false);
      return;
    }
    let active = true,
      pending = false;
    async function load() {
      if (!db || pending) return;
      pending = true;
      try {
        const { data, error } = await db
          .from("fixtures")
          .select("*")
          .eq("league", "Premier League")
          .not("season", "is", null)
          .order("kickoff_at", { ascending: false })
          .limit(900)
          .abortSignal(AbortSignal.timeout(12000));
        if (error || !data?.length) throw Error();
        const fresh = normalise(data, Date.now());
        if (active) {
          set(fresh);
          mark(true);
        }
      } catch {
        if (active) mark(false);
      } finally {
        pending = false;
      }
    }
    void load();
    const timer = setInterval(load, 60000);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [online, attempt]);
  return {
    games,
    verified: verified && online,
    refresh: () => refresh((n) => n + 1),
  };
}
export function Timestamp({ utc, zone }: { utc: string; zone: string }) {
  return <time dateTime={utc}>{displayTime(utc, zone)}</time>;
}
