import { useRef, useState } from "react";
import { ArrowRight, CircleHelp, Menu, X, UserRound } from "lucide-react";
import { Matchday } from "./Matchday";
import { TimezonePicker, useTimezone } from "./Timezone";
import { supabase } from "./lib/supabase";

const logo = "/images/football-reforged-app-icon.png";
const links = ["Home", "Fixtures", "Results", "Leaderboard", "How it works"];
function App() {
  const pref = useTimezone();
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState("Sign in");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  function account(action: string) {
    setMenu(false);
    setMode(action);
    setMessage("");
    dialog.current?.showModal();
  }
  async function authenticate(data: FormData) {
    if (!supabase) return;
    setBusy(true);
    const credentials = {
      email: String(data.get("email")),
      password: String(data.get("password")),
    };
    try {
      const { error } =
        mode === "Sign in"
          ? await supabase.auth.signInWithPassword(credentials)
          : await supabase.auth.signUp({
              ...credentials,
              options: { data: { display_name: data.get("name") } },
            });
      setMessage(
        error?.message ??
          (mode === "Sign in"
            ? "Signed in. Demo scores remain drafts."
            : "Check your email to confirm registration."),
      );
    } catch {
      setMessage("Connection failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div id="home">
      <header>
        <div className="wrap flex items-center justify-between h-20">
          <a href="#home" className="brand">
            <img src={logo} alt="" />
            Football <span>Reforged</span>
          </a>
          <nav className={menu ? "visibleMenu" : ""}>
            {links.map((link) => (
              <a
                key={link}
                href={"#" + link.toLowerCase().replace(/ /g, "-")}
                onClick={() => setMenu(false)}
              >
                {link}
              </a>
            ))}
            <TimezonePicker pref={pref} closeMenu={() => setMenu(false)} />
          </nav>
          <button className="primary" onClick={() => account("Sign in")}>
            <UserRound size={16} />
            Sign in
          </button>
          <button
            className="lg:hidden p-2"
            aria-expanded={menu}
            aria-label="Navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <div className="hero">
          <div className="wrap intro">
            <div>
              <div className="kicker">Watch. Predict. Compete. Reforge.</div>
              <h1>
                The game is
                <br />
                <span>yours to call.</span>
              </h1>
              <p>
                Predict the scores. Challenge the crowd. Climb the rankings.
                Football is better when everyone has a say.
              </p>
              <div className="flex flex-wrap gap-3">
                <a className="primary" href="#fixtures">
                  Make predictions <ArrowRight size={18} />
                </a>
                <a href="#how-it-works" className="secondary">
                  <CircleHelp size={17} />
                  How it works
                </a>
              </div>
            </div>
            <img
              src={logo}
              alt="Football Reforged mascot studying match tactics"
            />
          </div>
        </div>
        <Matchday pref={pref} submit={() => account("Create account")} />
        <section id="how-it-works" className="bg-stadium py-12">
          <div className="wrap">
            <h2>How it works</h2>
            <div className="grid md:grid-cols-3 gap-6 my-7 text-muted">
              <p>
                <b>01 · Choose a fixture</b>
                <br />
                Open a match and enter the home and away scores before kick-off.
              </p>
              <p>
                <b>02 · Review your call</b>
                <br />
                Compare your score with our pick. This demo keeps drafts only
                until you refresh.
              </p>
              <p>
                <b>03 · Chase the top spot</b>
                <br />
                Planned scoring awards 5 for an exact score, 3 for goal
                difference or 2 for the outcome. Only the best match counts.
              </p>
            </div>
            <button
              className="primary"
              onClick={() => account("Create account")}
            >
              Create account <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </main>
      <footer className="wrap py-6 text-muted">
        Football Reforged · Independent project by Mark Otinga
      </footer>
      <dialog
        ref={dialog}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
        aria-labelledby="title"
      >
        <button
          aria-label="Close"
          className="float-right"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <img
          src={logo}
          className="rounded-full w-16 mb-4"
          alt="Football Reforged"
        />
        <h2 id="title">{mode}</h2>
        <p className="text-muted my-4">
          Submitting predictions requires a member account. Demo scores stay on
          this page and are never submitted.
        </p>
        {supabase ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              authenticate(new FormData(e.currentTarget));
            }}
          >
            {mode !== "Sign in" && (
              <input
                name="name"
                required
                aria-label="Display name"
                placeholder="Display name"
              />
            )}
            <input
              type="email"
              name="email"
              required
              aria-label="Email"
              placeholder="Email"
            />
            <input
              type="password"
              name="password"
              minLength={6}
              required
              aria-label="Password"
              placeholder="Password"
            />
            <button className="primary" disabled={busy}>
              {busy ? "Please wait…" : mode}
            </button>
            <button
              type="button"
              className="ml-3"
              disabled={busy}
              onClick={() =>
                account(mode === "Sign in" ? "Create account" : "Sign in")
              }
            >
              {mode === "Sign in" ? "Create account" : "Sign in"}
            </button>
            <p role="status">{message}</p>
          </form>
        ) : (
          <p>Registration and sign-in are unavailable in this preview.</p>
        )}
      </dialog>
    </div>
  );
}
export default App;
