import { Link, useParams } from "react-router-dom";
import { useSession } from "./session";
import { Fixture } from "./Fixture";
import { useNow } from "./Football";
export function MatchCentre() {
  const { games, user, verified } = useSession(),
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
            {verified
              ? "Connected schedule"
              : "Published schedule · 29 December 2026 · updates unavailable"}
          </p>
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
