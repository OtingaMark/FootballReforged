import { useEffect, useState } from "react";
import { Pattern } from "./pattern/Route";
import { Companion } from "./career/Career";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  NavLink,
  Link,
  useLocation,
} from "react-router-dom";
import { Menu, X, UserRound } from "lucide-react";
import { TimezonePicker } from "./Timezone";
import { Session, useSession, logo } from "./session";
import { Following, Discover, LastGame } from "./Following";
import { Pools } from "./Pools";
import { Circle } from "./Circle";
import { MatchCentre } from "./MatchCentre";
import { Matchday, Fixtures, Leaderboard, Results } from "./Matchday";
import { Dashboard, Profile, Auth } from "./Account";
import { AppStatus } from "./Pwa";
import { Game } from "./game/Game";
import { Banner } from "./Advertising";
import {
  GamesHub,
  practices,
  Home,
  PredictorLinks,
  GameRanks,
  GameHistory,
} from "./Platform";

const pages = [
  ["/", "Home"],
  ["/games", "Games"],
  ["/predictor", "Predictor"],
  ["/leaderboard", "Leaderboards"],
  ["/network", "Reforged Network"],
  ["/profile", "Profile"],
];
function Shell() {
  const { user, pref } = useSession();
  const [open, setOpen] = useState(false);
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    setOpen(false);
    document.title =
      (document.querySelector("h1")?.textContent ?? "Matchday") +
      " | Football Reforged";
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#content">
        Skip to content
      </a>
      <header
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <div className="wrap bar">
          <Link className="brand" to="/" onClick={() => setOpen(false)}>
            <img src={logo} alt="" />
            <span>
              Football
              <br />
              <b>Reforged</b>
            </span>
          </Link>
          <nav aria-label="Main" id="menu" className={open ? "opened" : ""}>
            {pages.map(([url, name]) => (
              <NavLink
                end={url !== "/games"}
                key={url}
                to={url}
                onClick={() => setOpen(false)}
              >
                {name}
              </NavLink>
            ))}
            <TimezonePicker pref={pref} closeMenu={() => setOpen(false)} />
          </nav>
          <NavLink className="signin" to={user ? "/profile" : "/login"}>
            <UserRound size={16} />
            {user ? "Account" : "Sign in"}
          </NavLink>
          <button
            className="lg:hidden p-2"
            aria-label="Navigation"
            aria-controls="menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <AppStatus />
      <main tabIndex={-1} id="content">
        <LastGame />
        {["/predictor", "/fixtures", "/results", "/dashboard"].includes(
          pathname,
        ) && <PredictorLinks />}
        {pathname.startsWith("/predictor/") && <PredictorLinks />}
        <Routes>
          <Route path="/games" element={<GamesHub />} />
          {practices.map((g) => (
            <Route
              key={g.id}
              path={"/games/" + g.id}
              element={<Practice title={g.name} id={g.id} />}
            />
          ))}
          <Route path="/games/pattern-xi" element={<Pattern />} />
          <Route path="/games/career-mode-companion" element={<Companion />} />
          <Route path="/games/break-the-press/:mode?" element={<Game />} />
          <Route path="/" element={<Home />} />
          <Route path="/predictor/fixtures" element={<Fixtures />} />
          <Route path="/predictor/results" element={<Results />} />
          <Route path="/predictor/history" element={<Dashboard />} />
          <Route path="/predictor" element={<Matchday />} />
          <Route path="/predictor/league" element={<League />} />
          <Route
            path="/predictor/rewards"
            element={<Navigate replace to={"/network" + search + hash} />}
          />
          <Route path="/network" element={<Rewards />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/pools" element={<Pools />} />
          <Route path="/circle" element={<Circle />} />
          <Route path="/match/:id" element={<MatchCentre />} />
          <Route path="/rules-privacy" element={<RulesPrivacy />} />
          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/results" element={<Results />} />
          <Route
            path="/leaderboard"
            element={<Leaderboard daily={<GameRanks />} />}
          />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route
            path="/profile"
            element={<Profile games={<GameHistory />} />}
          />
          <Route path="/login" element={<Auth key="login" />} />
          <Route path="/register" element={<Auth register key="register" />} />
          <Route
            path="*"
            element={
              <div className="wrap page">
                <h1>Offside</h1>
                <Link className="primary" to="/">
                  Back to matchday
                </Link>
              </div>
            }
          />
        </Routes>
        <Banner />
      </main>
      <footer>
        <div className="wrap flex flex-wrap justify-between items-center gap-5">
          <span>Football Reforged · Mark Otinga</span>
          <Link to="/fixtures">Make a prediction</Link>
          <Link to="/rules-privacy">Rules & Privacy</Link>
          <Link to={user ? "/dashboard" : "/register"}>
            {user ? "My dashboard" : "Join the league"}
          </Link>
        </div>
      </footer>
    </>
  );
}
import { League } from "./League";
import { Practice } from "./PracticeRound";
import { RulesPrivacy } from "./RulesPrivacy";
import { Rewards } from "./Rewards";
export default function App() {
  const referral = new URLSearchParams(location.search).get("ref");
  if (referral && /^[a-f0-9-]{36}$/.test(referral))
    try {
      sessionStorage.setItem("fr.invite", referral);
    } catch {
      /* The signup URL still carries attribution. */
    }
  return (
    <BrowserRouter>
      <Session>
        <Following>
          <Shell />
        </Following>
      </Session>
    </BrowserRouter>
  );
}
