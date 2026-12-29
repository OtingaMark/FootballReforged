import { Link, useParams } from "react-router-dom";
import { useSession } from "./session";
import { Fixture } from "./Fixture";
import { useNow } from "./Football";
import { Timestamp } from "./matches";
import { useState } from "react";
export function MatchCentre() {
  const [notice, say] = useState("");
  const { games, user, verified, checked, pref } = useSession(),
    { id } = useParams(),
    now = useNow();
  const game = games.find((g) => g.id === id);
  return (
    <div className="wrap page">
      <Link className="more" to="/fixtures">
        ← Fixtures
      </Link>
      <h1>Match centre</h1>
      {!game ? (
        <p>Fixture unavailable.</p>
      ) : (
        <>
          <small>
            {game.league} · {game.season} · Round of {game.round_start}
          </small>
          <Fixture
            key={(user?.id || "guest") + game.id}
            game={game}
            now={now}
            initial
          />
          <p>
            {checked ? (
              <>
                Schedule last checked ·{" "}
                <Timestamp utc={checked} zone={pref.zone} />
                {!verified && " · stale, updates unavailable"}
              </>
            ) : (
              "Published schedule · 29 December 2026 · updates unavailable"
            )}
          </p>
          {verified && game.status === "finished" && navigator.clipboard && (
            <button
              className="more"
              onClick={async () => {
                // Public result only. Never include personal picks or URL parameters.
                try {
                  await navigator.clipboard.writeText(
                    game.home_team +
                      " " +
                      game.home_score +
                      "–" +
                      game.away_score +
                      " " +
                      game.away_team +
                      " · " +
                      location.origin +
                      "/match/" +
                      encodeURIComponent(game.id),
                  );
                  say("Result copied. Your pick stays private.");
                } catch {
                  say("Copy unavailable on this device.");
                }
              }}
            >
              Copy full-time result
            </button>
          )}
          <p role="status">{notice}</p>
          <div className="line">
            {[game.home_code, game.away_code].map(
              (code) =>
                code && (
                  <Link
                    key={code}
                    className="more"
                    to={"/predictor/league?club=" + code}
                  >
                    {code} profile →
                  </Link>
                ),
            )}
          </div>
        </>
      )}
    </div>
  );
}
