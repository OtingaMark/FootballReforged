import {enabled,useSchedule} from "./matches"
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { useTimezone } from "./Timezone";
import { useOnline } from "./Pwa";
import { usePractice } from "./game/usePractice";
import { useStudy } from "./game/useStudy";
import { useEligibility } from "./game/eligibility";

export const logo = "/icons/mascot-512.png";
export type Draft = [string, string];
type Prediction = {
 second_half_entry?:boolean;
 fixture_id:string;
  home_score: number;
  away_score: number;
  points: number;
  fixtures: {
    home_team: string;
    away_team: string;
    home_score: number | null;
    away_score: number | null;
    kickoff_at: string;
    status: string;
  };
};
function useAccount() {
  const online = useOnline();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!supabase);
  const [revision,reload]=useState(0)
  const [history, setHistory] = useState<Prediction[]>([]);
  const [owner, setOwner] = useState<string>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const auth = supabase.auth.onAuthStateChange((_, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setReady(true);
    });
    // INITIAL_SESSION is normally emitted by Supabase, but an explicit read
    // makes refresh and installed-PWA restoration deterministic across SDK versions.
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setUser(data.session?.user ?? null);
      if (error) setError("Could not restore your session. Please sign in again.");
      setReady(true);
    });
    return () => {
      active = false;
      auth.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    let active = true;
    setOwner(user?.id);
    setHistory([]);
    setError("");
    if (user && !online) {
      setReady(true);
      setError("Offline");
      return;
    }
    if (user && supabase) {
      setReady(false);
      void supabase
        .from("predictions")
        .select(
          (enabled?"second_half_entry,":"")+"fixture_id,home_score,away_score,points,fixtures!inner(home_team,away_team,home_score,away_score,kickoff_at,status)",
        )
        .eq("user_id", user.id)
        .order("submitted_at", { ascending: false })
        .returns<Prediction[]>()
        .then(({ data, error }) => {
          if (!active) return;
          if (error)
            setError(
              "We couldn’t load your predictions. Please refresh to try again.",
            );
          else setHistory(data);
          setReady(true);
        });
    }
    return () => {
      active = false;
    };
  }, [user?.id, online,revision]);
  // Effects run after paint. Never show the last member's history during a switch.
  return { user, ready, history:owner===user?.id?history:[], error,reload:()=>reload(n=>n+1) };
}

function useSessionData() {
  const pref = useTimezone();
  const account = useAccount();
  const online = useOnline();
  const practice = usePractice(account.user?.id, online);
  const study = useStudy(account.user?.id, online);
  const eligibility = useEligibility(account.user?.id, online);
const schedule=useSchedule()
return {pref,...account,...schedule, practice, study, eligibility };
}
const Context = createContext<ReturnType<typeof useSessionData> | null>(null);
export function Session({ children }: { children: ReactNode }) {
  return (
    <Context.Provider value={useSessionData()}>{children}</Context.Provider>
  );
}
export function useSession() {
  return useContext(Context)!;
}
