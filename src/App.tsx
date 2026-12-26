import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useLocation,
} from "react-router-dom";
import { Menu, X, UserRound } from "lucide-react";
import { TimezonePicker } from "./Timezone";
import { Session, useSession, logo } from "./session";
import { Matchday, Fixtures, Leaderboard, Results } from "./Matchday";
import { Dashboard, Profile, Auth } from "./Account";
import { AppStatus } from "./Pwa";

const pages = [
  ["/", "Matchday"],
  ["/fixtures", "Fixtures"],
  ["/results", "Results"],
  ["/leaderboard", "Leaderboard"],
  ["/dashboard", "Dashboard"],
  ["/profile", "Profile"],
];
function Shell() {
  const { user, pref } = useSession();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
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
              <NavLink end key={url} to={url} onClick={() => setOpen(false)}>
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
        <Routes>
          <Route path="/" element={<Matchday />} />
          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/results" element={<Results />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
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
      </main>
      <footer>
        <div className="wrap flex flex-wrap justify-between items-center gap-5">
          <span>Football Reforged · Mark Otinga</span>
          <Link to="/fixtures">Make a prediction</Link>
          <Link to={user ? "/dashboard" : "/register"}>
            {user ? "My dashboard" : "Join the league"}
          </Link>
        </div>
      </footer>
    </>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Session>
        <Shell />
      </Session>
    </BrowserRouter>
  );
}
