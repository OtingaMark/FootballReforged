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
import { Session, useSession } from "./session";
import { Competition } from "./Competition";
import { Following, Discover, LastGame } from "./Following";
import { MatchCentre } from "./MatchCentre";
import { Matchday, Fixtures, Leaderboard, Results } from "./Matchday";
import {
  Dashboard,
  Profile,
  Auth,
  AuthCallback,
  ForgotPassword,
  ResetPassword,
} from "./Account";
import { AppStatus } from "./Pwa";
import { Game } from "./game/Game";
import { Banner } from "./Advertising";
import {
  GamesHub,
  practices,
  Home,
  GameRanks,
  GameHistory,
} from "./Platform";

const pages = [
  // Keep the primary task flow short. Games and Network remain available from
  // secondary links without competing with fixture discovery and predictions.
  ["/predictor", "Matchday"],
  ["/fixtures", "Fixtures"],
  ["/results", "Results"],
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
  useEffect(() => {
    // Netlify can inject either the Powered by Netlify badge or a deploy
    // preview toolbar iframe. Both are outside the product UI; remove only
    // those known Netlify frames, never arbitrary application content.
    const removeInjectedFrames = () => {
      document.querySelectorAll("iframe").forEach((frame) => {
        const src = frame.getAttribute("src") ?? "";
        if (
          frame.id === "nl-badge-frame" ||
          src.startsWith("https://app.netlify.com/cdp/")
        )
          frame.remove();
      });
    };
    removeInjectedFrames();
    const observer = new MutationObserver(removeInjectedFrames);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    const poll = window.setInterval(removeInjectedFrames, 500);
    return () => {
      observer.disconnect();
      window.clearInterval(poll);
    };
  }, []);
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
            {/* Reuse the launch icon instead of decoding the 512px install asset. */}
            <img src="/icons/mascot-192.png" alt="" />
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
          {!guestBeta ? (
            <NavLink className="signin" to={user ? "/profile" : "/login"}>
              <UserRound size={16} />
              {user ? "Account" : "Sign in"}
            </NavLink>
          ) : (
            <span className="signin" aria-label="Guest beta mode">Guest beta</span>
          )}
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
          <Route path="/network" element={guestBeta ? <BetaUnavailable feature="Member rewards and referrals" /> : <Rewards />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/match/:id" element={<MatchCentre />} />
          <Route path="/rules-privacy" element={<RulesPrivacy />} />
          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/results" element={<Results />} />
          <Route
            path="/leaderboard"
            element={guestBeta ? <BetaUnavailable feature="Leaderboard" /> : <Leaderboard daily={<GameRanks />} />}
          />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route
            path="/profile"
            element={<Profile games={<GameHistory />} />}
          />
          <Route path="/login" element={<Auth key="login" />} />
          <Route path="/register" element={<Auth register key="register" />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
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
          <span>Football Reforged</span>
          <Link to="/fixtures">Make a prediction</Link>
          <Link to="/games">Games</Link>
          {!guestBeta && <Link to="/network">Network</Link>}
          <Link to="/rules-privacy">Rules & Privacy</Link>
          {!guestBeta && (
            <Link to={user ? "/dashboard" : "/register"}>
              {user ? "My performance" : "Create account"}
            </Link>
          )}
        </div>
      </footer>
    </>
  );
}
import { League } from "./League";
import { Practice } from "./PracticeRound";
import { RulesPrivacy } from "./RulesPrivacy";
import { Rewards } from "./Rewards";
import { BetaUnavailable, guestBeta } from "./GuestBeta";
export default function App() {
  return (
    <BrowserRouter>
      <Session>
        <Following>
          <Competition>
            <Shell />
          </Competition>
        </Following>
      </Session>
    </BrowserRouter>
  );
}
