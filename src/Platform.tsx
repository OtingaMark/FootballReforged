import { Link, NavLink } from "react-router-dom";
import { PatternLink } from "./pattern/Route";
import { ArrowRight, Brain, Goal, Users } from "lucide-react";
import { root, stats } from "./game/progress";
import { useBoard } from "./game/online";
import { Fixture } from "./Fixture";
import { open } from "./predictor";
import { useNow } from "./Football";
import { useSession } from "./session";
import { TimeNotice } from "./Timezone";
import { Recent } from "./Matchday";
import { ForYou } from "./Following";
import { Segment } from "./Competition";
import { countdown } from "./lib/time";
import { BetaNotice, guestBeta } from "./GuestBeta";

export const practices = [
  {
    id: "football-iq",
    name: "Football IQ",
    genre: "Football trivia",
    icon: Brain,
  },
  {
    id: "squad-builder",
    name: "Squad Builder",
    genre: "Tactical management",
    icon: Users,
  },
  {
    id: "crossbar-challenge",
    name: "Crossbar Challenge",
    genre: "Shooting accuracy",
    icon: Goal,
  },
];

// Decorative diagram only. The interactive pitch lives in the game module.
function Diagram() {
  return (
    <svg viewBox="0 0 390 256" aria-hidden="true" className="diagram">
      <g fill="none" stroke="#9ff2cf60" strokeWidth="2">
        <rect x="10" y="8" width="370" height="240" />
        <path d="M195 8v240M10 58h84v140H10M380 58h-84v140h84M10 96h30v64H10M380 96h-30v64h30" />
        <circle cx="195" cy="128" r="40" />
      </g>
      <path
        d="M55 162L153 214L219 82L333 48"
        stroke="#ffdb7b"
        strokeWidth="3"
        fill="none"
        strokeDasharray="6 6"
      />
      <path
        d="M309 43l25 5-16 20"
        stroke="#ffdb7b"
        strokeWidth="4"
        fill="none"
      />
      {[
        [55, 162],
        [153, 214],
        [219, 82],
        [130, 49],
        [276, 187],
      ].map(([x, y], i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={y}
            r="15"
            fill="#135bc4"
            stroke="white"
            strokeWidth="2"
          />
          <text
            x={x}
            y={y + 5}
            fontWeight="800"
            fontSize="14"
            textAnchor="middle"
            fill="white"
          >
            {[1, 3, 6, 11, 9][i]}
          </text>
        </g>
      ))}
      {[
        [118, 130],
        [178, 84],
        [247, 155],
        [309, 101],
      ].map(([x, y]) => (
        <rect
          key={x}
          x={x - 11}
          y={y - 11}
          width="22"
          height="22"
          rx="5"
          fill="#e82541"
          stroke="white"
          strokeWidth="2"
        />
      ))}
      <circle
        cx="55"
        cy="162"
        r="21"
        fill="none"
        stroke="#ffdb7b"
        strokeWidth="2"
      />
    </svg>
  );
}
function Feature({ home = false }: { home?: boolean }) {
  const { board } = useBoard();
  const done = useSession().practice.data.best[board.day];
  const Title = home ? "h1" : "h2";
  return (
    <section className="spotlight" data-game="break-the-press">
      <div>
        <small>Tactical puzzle &nbsp; / &nbsp; Open playtest</small>
        <Title>
          Break the <em>Press</em>
        </Title>
        <p>
          Pick the pass. Draw a defender. Can you find the free player before
          the space closes?
        </p>
        <div className="paths">
          <Link className="primary" to={root + "/training"}>
            Play now <ArrowRight size={17} />
          </Link>
          <Link to={root + "/daily"}>
            Daily press · {done ? done.score + " pts" : "Try today’s"}
          </Link>
        </div>
        <Link className="modes-link" to={root}>
          How to play & all modes →
        </Link>
      </div>
      <Diagram />
    </section>
  );
}

export function GamesHub() {
  return (
    <div className="wrap page">
      {guestBeta && <BetaNotice />}
      <small>Football Reforged / 01–06</small>
      <h1>Games</h1>
      <Feature />
      <PatternLink />
      <Link
        className="cm-link"
        data-game="career-mode-companion"
        to="/games/career-mode-companion"
      >
        <small>05 / Manager’s desk</small>
        <h3>Career Mode Companion →</h3>
        <p>Plan your rebuild, set challenges and keep a season journal.</p>
      </Link>
      <div className="shelf">
        {practices.map(({ id, name, genre, icon: Icon }) => (
          <article data-game={id} key={id}>
            <Icon size={28} aria-hidden />
            <small>Practice beta · Local, unranked</small>
            <h3>{name}</h3>
            <p>{genre}</p>
            <Link className="more follow" to={"/games/" + id}>
              Play {name} →
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
export function GameHistory() {
  const { data: records, warning } = useSession().practice;
  const { rank, high, badges, level } = stats(records);
  return (
    <section className="record-book">
      <h2>Break the Press</h2>
      <small>On this device · {rank}</small>
      {warning && <p role="status">{warning}</p>}
      <div className="line">
        Personal best <b>{high} pts</b>
      </div>
      <div className="line">
        Career <b>{level} / 6</b>
      </div>
      <p>{badges.join(" · ") || "Your first escape earns a badge."}</p>
      <h3>Recent attempts</h3>
      {records.history?.slice(0, 3).map((item, i) => (
        <div key={i} className="line">
          <span>
            {item.title}
            <small>
              {item.won ? "Escaped" : "Stopped"} · {item.turns}{" "}
              {item.turns === 1 ? "move" : "moves"}
            </small>
          </span>
          <b>{item.score} pts</b>
        </div>
      ))}
      {!records.history?.length && (
        <p>{records.last?.title ?? "No attempts here yet."}</p>
      )}
      <Link className="more" to={root + "/results"}>
        All personal bests →
      </Link>
    </section>
  );
}

const productFeatures = [
  {
    title: "Matchday",
    description: "See the current round and the next prediction deadline.",
    status: "Available",
    to: "/predictor",
  },
  {
    title: "Fixtures and predictions",
    description: "Browse scheduled fixtures and submit a score prediction.",
    status: "Available",
    to: "/fixtures",
  },
  {
    title: "Match results",
    description: "Review final scores only after they are verified and settled.",
    status: "Data-dependent",
    to: "/results",
  },
  {
    title: "Match Centre",
    description: "Open a fixture for its teams, status and prediction details.",
    status: "Available",
    to: "/fixtures",
  },
  {
    title: "Leaderboard",
    description: "Competition standings will appear when verified settlement is open.",
    status: "Not available yet",
    to: "/leaderboard",
  },
  {
    title: "Personal profile and prediction history",
    description: "Keep your account details and settled prediction record together.",
    status: "Available",
    to: "/profile",
  },
  {
    title: "Football mini-games",
    description: "Play local, unranked football practice games between matchdays.",
    status: "Available",
    to: "/games",
  },
  {
    title: "Installable app and automatic updates",
    description: "Install on a supported browser and receive safe updates on HTTPS.",
    status: "Available on HTTPS",
    to: "/profile",
  },
] as const;

export function ProductFeatures() {
  return (
    <section className="product-features" aria-labelledby="product-features-title">
      <div className="section-heading">
        <div>
          <small>Football Reforged / What’s here</small>
          <h2 id="product-features-title">A clearer way to follow your football</h2>
        </div>
        <p>Core tools are ready now; data-dependent features stay clearly marked until verified.</p>
      </div>
      <div className="product-features-grid">
        {productFeatures.map((feature) => (
          <Link className="product-feature" key={feature.title} to={feature.to}>
            <span className="product-feature-status">{feature.status}</span>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
            <span className="product-feature-link">Open {feature.title} →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Home() {
  const { pref, games, user, verified } = useSession();
  const now = useNow();
  const next = games.find((g) => open(g, now));
  return (
    <div className="wrap page home">
      {guestBeta && <BetaNotice />}
      <h1>Matchday</h1>
      <Segment />
      <div className="columns">
        <section>
          <div className="line">
            <h2>Predictor</h2>
            <Link to="/predictor">Matchday →</Link>
          </div>
          <small>
            Premier League ·{" "}
            {verified
              ? "Schedule"
              : "29 Dec 2026 schedule · updates unavailable"}
          </small>
          <TimeNotice pref={pref} />
          {next && (
            <p>
              Next deadline ·{" "}
              {countdown(next.prediction_deadline ?? next.kickoff_at, now)}
            </p>
          )}
          {games
            .filter((g) => open(g, now))
            .slice(0, 2)
            .map((game) => (
              <div key={(user?.id || "guest") + game.id}>
                <Fixture game={game} now={now} />
                <Link
                  className="match-jump"
                  to={"/match/" + game.id}
                  aria-label={
                    "Match centre for " +
                    game.home_team +
                    " v " +
                    game.away_team
                  }
                >
                  Match centre →
                </Link>
              </div>
            ))}
          <div className="line">
            <Link to="/fixtures">All fixtures →</Link>
            <Link to="/results">Results →</Link>
          </div>
          <Recent />
        </section>
        <ForYou />
      </div>
      <Link className="more" to="/games">
        All games →
      </Link>
      <Feature />
      <GameHistory />
      <ProductFeatures />
    </div>
  );
}

export function PredictorLinks() {
  return (
    <div className="predictor-links wrap">
      {[
        ["/predictor", "Matchday"],
        ["/fixtures", "Fixtures"],
        ["/results", "Results"],
        ...(!guestBeta ? [["/dashboard", "My picks"], ["/predictor/league", "League"]] : []),
        ["/rules-privacy", "Rules & Privacy"],
        ...(!guestBeta ? [["/leaderboard", "Standings"]] : []),
      ].map(([url, name]) => (
        <NavLink key={url} to={url}>
          {name}
        </NavLink>
      ))}
    </div>
  );
}
export function GameRanks() {
  const { board, loading } = useBoard();
  return (
    <section className="game-ranks">
      <h2>Daily Press</h2>
      <small>{board.day} UTC · Game points</small>
      {loading ? (
        <p role="status">Checking rankings…</p>
      ) : !board.ranked ? (
        <p>Online rankings unavailable. Practice scores stay on your device.</p>
      ) : board.top?.length ? (
        <ol>
          {board.top.map((points, i) => (
            <li key={i} className="line">
              #{board.top!.indexOf(points) + 1}
              <b>{points} pts</b>
            </li>
          ))}
        </ol>
      ) : (
        <p>No verified escapes yet today.</p>
      )}
      <Link className="more" to={root + "/daily"}>
        Play Daily Press →
      </Link>
    </section>
  );
}
import "./platform.css";
