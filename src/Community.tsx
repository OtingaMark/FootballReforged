import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { useSession } from "./session";
import type { Game } from "./predictor";
export function Community({ game, locked }: { game: Game; locked: boolean }) {
  const { verified, games } = useSession();
  const [data, set] = useState<{
    n: number;
    votes: number;
    scores: string[];
  } | null>(null);
  useEffect(() => {
    let active = true;
    set(null);
    if (locked && verified && supabase)
      void supabase.rpc("community_pick", { game: game.id }).then((r) => {
        if (active && !r.error) set(r.data);
      });
    return () => {
      active = false;
    };
  }, [game, locked, verified, games]);
  return (
    <div className="feed">
      <b>
        Match centre · {game.home_team} v {game.away_team}
      </b>
      <p>{locked ? "Match statistics unavailable" : "Awaiting kickoff"}</p>
      {locked && verified && data && (
        <aside className="rules">
          {!data.n ? (
            "No community predictions yet"
          ) : !data.scores.length ? (
            data.n + " picks · insufficient shared predictions"
          ) : (
            <>
              <strong>
                {data.scores.length > 1
                  ? "Joint most predicted scores"
                  : "Most predicted score"}{" "}
                · {data.scores.join(" / ")}
              </strong>
              <p>
                {Math.round((100 * data.votes) / data.n)}%{" "}
                {data.scores.length > 1 ? "each" : ""} · Based on {data.n}{" "}
                predictions
              </p>
            </>
          )}
        </aside>
      )}
    </div>
  );
}
