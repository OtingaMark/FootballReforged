import { useEffect, useState } from "react";
import { displayTime } from "./lib/time";
import { supabase } from "./lib/supabase";
import type { Game } from "./predictor";
import snapshot from "./schedule.json";
import { ingestSchedule } from "./lib/schedule";
import clubs from "./clubs.json";
const codes = new Map(Object.entries(clubs).map(([id, name]) => [name, id]));
const identify = (g: Game) => ({
  ...g,
  home_code: codes.get(g.home_team),
  away_code: codes.get(g.away_team),
});
import { useOnline } from "./Pwa";
export const schedule = ingestSchedule(snapshot, Date.now()).map(identify);
export const enabled =
  import.meta.env.VITE_PREDICTOR_ENABLED === "true" && !!supabase;

// Keep the public schedule read separate from the competitive feature flag.
// Results must remain visible even while account prediction entry is held.
export function useSchedule() {
  const online = useOnline();
  const [games, set] = useState<Game[]>(schedule);
  const [verified, mark] = useState(false);
  const [checked, stamp] = useState<string>();
  const [attempt, refresh] = useState(0);
  useEffect(() => {
    const db = supabase;
    if (!online || !db) {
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
          // Include prior rounds so settled results remain available after a
          // new gameweek starts. The database remains the authoritative feed.
          .order("kickoff_at", { ascending: true })
          .limit(900)
          .abortSignal(AbortSignal.timeout(12000));
        if (error || !data?.length) throw Error();
        const fresh = ingestSchedule(data, Date.now()).map(identify);
        if (active) {
          set(fresh);
          stamp(new Date().toISOString());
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
    checked,
    verified: verified && online,
    refresh: () => refresh((n) => n + 1),
  };
}
export function Timestamp({ utc, zone }: { utc: string; zone: string }) {
  return <time dateTime={utc}>{displayTime(utc, zone)}</time>;
}
