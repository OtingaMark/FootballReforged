import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Team } from "./Football";
import { countdown } from "./lib/time";
import { games, clubs, Timestamp } from "./matches";
import { useSession, type Draft } from "./session";
import { useOnline } from "./Pwa";

export function Fixture({
  game,
  now,
  initial = false,
}: {
  game: (typeof games)[number];
  now: number;
  initial?: boolean;
}) {
  const {
    pref: { zone },
    drafts,
    save,
    user,
  } = useSession();
  const navigate = useNavigate();
  const online = useOnline();
  const scores = drafts[game.kickoff] ?? ["1", "0"];
  const [expanded, setExpanded] = useState(initial);
  const [message, setMessage] = useState("");
  const remaining = countdown(game.kickoff, now);
  function submit() {
    if (!online || !navigator.onLine || !countdown(game.kickoff, Date.now()))
      return;
    save(game.kickoff, scores);
    if (user)
      setMessage(
        "Demo fixture. Your draft stays in this tab and won’t count towards the league.",
      );
    else navigate("/register?match=" + game.home);
  }
  return (
    <article>
      <button
        className="match"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="teams">
          <Team id={game.home} />
          <Team id={game.away} />
        </span>
        <span className="when">
          <Timestamp utc={game.kickoff} zone={zone} />
          <small>Our pick · {game.pick}</small>
        </span>
        <span className="predict">
          {expanded
            ? "Close"
            : !remaining
              ? "Locked"
              : drafts[game.kickoff]
                ? "Draft"
                : "Predict"}
          <ChevronRight size={16} />
        </span>
      </button>
      {expanded && (
        <form
          className="draft"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <p>
            Deadline · <Timestamp utc={game.kickoff} zone={zone} />
          </p>
          <strong>
            {remaining ? "Closes in " + remaining : "Predictions closed"}
          </strong>
          <div className="flex justify-center gap-5 my-4">
            {[game.home, game.away].map((id, i) => (
              <label key={id}>
                {clubs[id][0]}
                <input
                  required
                  disabled={!remaining}
                  type="number"
                  min="0"
                  max="20"
                  value={scores[i]}
                  onChange={(e) => {
                    const next: Draft = [...scores];
                    next[i] = e.target.value;
                    save(game.kickoff, next);
                    setMessage("");
                  }}
                />
              </label>
            ))}
          </div>
          <button
            disabled={!remaining || !online}
            className="primary disabled:opacity-50"
          >
            Submit prediction
          </button>
          <p role="status">
            {online
              ? message
              : "Offline · Draft only. Nothing will be sent automatically."}
          </p>
        </form>
      )}
    </article>
  );
}
