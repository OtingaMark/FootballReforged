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
  const [history, setHistory] = useState<Prediction[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const auth = supabase?.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => auth?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let active = true;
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
          "home_score,away_score,points,fixtures!inner(home_team,away_team,home_score,away_score,kickoff_at,status)",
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
  }, [user?.id, online]);
  return { user, ready, history, error };
}

function useSessionData() {
  const pref = useTimezone();
  const account = useAccount();
  const online = useOnline();
  const practice = usePractice(account.user?.id, online);
  const study = useStudy(account.user?.id, online);
  const eligibility = useEligibility(account.user?.id, online);
  // Drafts belong to the browser tab and kickoff instant. A new round must
  // never inherit a score just because it features the same teams.
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem("fr.drafts") || "{}") ?? {};
    } catch {
      return {};
    }
  });
  function save(id: string, draft: Draft) {
    const next = { ...drafts, [id]: draft };
    setDrafts(next);
    try {
      sessionStorage.setItem("fr.drafts", JSON.stringify(next));
    } catch {
      /* In-memory drafts survive route changes even when storage is blocked. */
    }
  }
  return { pref, ...account, drafts, save, practice, study, eligibility };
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
