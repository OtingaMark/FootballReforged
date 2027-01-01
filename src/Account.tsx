import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { backendError, googleAvailable, supabase } from "./lib/supabase";
import { logo, useSession } from "./session";
import { TimeNotice, TimezonePicker } from "./Timezone";
import { Timestamp } from "./matches";
import { Picks } from "./Matchday";
import { Summary } from "./Following";
import { Balance } from "./Rewards";
import { tier } from "./predictor";
import { useBoardState } from "./Competition";
import { InstallPanel, useOnline } from "./Pwa";
import { BetaNotice, GuestProgressBackup, guestBeta } from "./GuestBeta";

export function History({ completed = false }: { completed?: boolean }) {
  const { ready, user, history, error, pref } = useSession();
  const online = useOnline();
  if (!online) return <p>Reconnect to see personal predictions and scores.</p>;
  if (!ready) return <p role="status">Loading your picks…</p>;
  if (error) return <p role="alert">{error}</p>;
  if (!user)
    return (
      <p>
        <Link className="more" to="/login">
          Sign in
        </Link>{" "}
        to see your predictions and points.
      </p>
    );
  const rows = history.filter(
    (p) => !completed || p.fixtures.status === "finished",
  );
  if (!rows.length)
    return <p>No {completed ? "settled" : ""} predictions yet.</p>;
  return (
    <>
      {rows.map(({ fixtures: g, home_score: h, away_score: a, points }, i) => {
        const final =
          g.status === "finished" &&
          g.home_score !== null &&
          g.away_score !== null;
        const outcome = final
          ? tier(h, a, g.home_score!, g.away_score!, points)
          : "";
        return (
          <article className="py-4 border-b border-line" key={i}>
            <Timestamp utc={g.kickoff_at} zone={pref.zone} />
            <h3>
              {g.home_team} {final ? g.home_score + "–" + g.away_score : "vs"}{" "}
              {g.away_team}
            </h3>
            {rows[i].second_half_entry ? "Competition" : "PRACTICE"} · Your pick{" "}
            {h}–{a} · {final ? outcome + " · " + points + " pts" : g.status}
          </article>
        );
      })}
    </>
  );
}

export function Dashboard() {
  const { user, history, ready, error } = useSession();
  const finished = history.filter(
    (p) =>
      p.fixtures.status === "finished" &&
      p.fixtures.home_score !== null &&
      p.fixtures.away_score !== null,
  );
  const hits = finished.filter(
    (p) =>
      p.home_score === p.fixtures.home_score &&
      p.away_score === p.fixtures.away_score,
  );
  return (
    <div className="wrap page">
      <small>Dashboard</small>
      <h1>My performance</h1>
      {!user && ready ? (
        <p>
          <Link className="more" to="/login">
            Sign in
          </Link>{" "}
          to track your season. Guest picks stay on this device.
        </p>
      ) : (
        ready &&
        !error && (
          <div className="stats">
            <span>
              {history.length}
              <small>Picks</small>
            </span>
            <span>
              {finished.reduce((sum, p) => sum + p.points, 0)}
              <small>All picks · includes practice</small>
            </span>
            <span>
              {finished.length
                ? Math.round((hits.length / finished.length) * 100) + "%"
                : "—"}
              <small>Exact scores</small>
            </span>
            <span>
              <Link to="/leaderboard">Rankings</Link>
            </span>
          </div>
        )
      )}
      <div className="columns">
        <section>
          <h2>My fixtures</h2>
          <Picks personal />
        </section>
        <section>
          <h2>Recent picks</h2>
          {guestBeta ? <Picks personal /> : <History />}
        </section>
      </div>
    </div>
  );
}

export function Profile({ games }: { games: React.ReactNode }) {
  const mine = useBoardState()?.rows?.find((r) => r.mine);
  const online = useOnline();
  const { user, pref, history } = useSession();
  const [error, setError] = useState("");
  const name =
    user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Guest";
  return (
    <div className="wrap page">
      <small>Profile & settings</small>
      {guestBeta && <BetaNotice />}
      {guestBeta && <GuestProgressBackup />}
      <Summary />
      {user && <Badge key={user.id} owner={user.id} />}
      {user && (
        <>
          <Balance summary />
          <Link to="/dashboard">
            {history.length} saved picks · View performance
          </Link>
          {mine && (
            <p>
              GW20–38 · #{mine.place} · {mine.total} pts
            </p>
          )}
        </>
      )}
      <div className="flex items-center gap-5">
        <img className="w-20 rounded-full" src={logo} alt="" />
        <h1>{String(name)}</h1>
      </div>
      <div className="columns">
        <section>
          <h2>Account</h2>
          {user ? (
            <>
              <p>{user.email}</p>
              <p>
                Member since {new Date(user.created_at).toLocaleDateString()}
              </p>
              <button
                disabled={!online}
                className="more"
                onClick={async () => {
                  const res = await supabase?.auth.signOut();
                  setError(
                    res?.error
                      ? "Could not sign out. Reconnect and retry."
                      : "",
                  );
                }}
              >
                Sign out
              </button>
              <p role="alert">{error}</p>
            </>
          ) : guestBeta ? (
            <p>Guest mode is active. Settings and progress are stored on this device for the beta.</p>
          ) : (
            <p>
              <Link to="/login" className="more">Sign in</Link> or{" "}
              <Link className="more" to="/register">create an account</Link> to sync your settings.
            </p>
          )}
          <h2 className="mt-10">Fixture timezone</h2>
          <TimeNotice pref={pref} />
          <TimezonePicker pref={pref} closeMenu={() => {}} />
          <InstallPanel />
          <details className="score-help">
            <summary>Give matchday feedback</summary>
            <p>
              What did you open the app for? What was confusing? What would
              bring you back? What would you remove?
            </p>
            <p>
              Optional · GitHub posts are public. Leave out personal details,
              picks and account information.
            </p>
            <a
              className="more"
              href="https://github.com/OtingaMark/FootballReforged/issues/new?title=Matchday%20feedback"
              rel="noreferrer"
            >
              Write feedback on GitHub →
            </a>
          </details>
          {!guestBeta && (
            <Link className="more" to="/network">
              Reforged Network · Season honours
            </Link>
          )}
        </section>
        <section>
          <h2>Prediction history</h2>
          {guestBeta ? <Picks personal /> : <History />}
          <Link className="more" to="/dashboard">
            Prediction performance →
          </Link>
          {games}
        </section>
      </div>
    </div>
  );
}

function Badge({ owner }: { owner: string }) {
  const key = "fr.badge." + owner;
  const [show, set] = useState(() => {
    try {
      return localStorage.getItem(key) === "yes";
    } catch {
      return false;
    }
  });
  return (
    <label>
      <input
        type="checkbox"
        checked={show}
        onChange={(e) => {
          set(e.target.checked);
          try {
            localStorage.setItem(key, e.target.checked ? "yes" : "no");
          } catch {
            /* Session only when storage is disabled. */
          }
        }}
      />{" "}
      {show
        ? "Reforger · badge on this device"
        : "Show Reforger badge on this device"}
    </label>
  );
}
// Confirmed and concealed duplicate signups must have the same public response.
const confirmation =
  "Check your email for a confirmation link if required. You can also try signing in.";
const rememberedEmailKey = "football-reforged:remembered-email";
const productionOrigin = "https://footballreforged.netlify.app";
function authRedirect(path: string) {
  // Hosted auth links always land on the real application, even when a request
  // was accidentally started from localhost. Local-only testing is explicit so
  // a development origin can never leak into a production recovery email.
  const localOverride =
    import.meta.env.DEV && import.meta.env.VITE_LOCAL_AUTH_REDIRECT === "true";
  const origin = localOverride ? location.origin : productionOrigin;
  return new URL(path, origin).href;
}
function accountError(
  error: { code?: string; status?: number },
  register: boolean,
) {
  if (error.status === 429)
    return "Too many attempts. Please wait before retrying.";
  if (!error.status || error.status >= 500)
    return "Account service unavailable. Please try again later.";
  if (
    register &&
    ["user_already_exists", "email_exists"].includes(error.code ?? "")
  )
    return confirmation;
  if (register && error.code === "weak_password")
    return "Choose a stronger password and try again.";
  if (error.code === "email_address_invalid")
    return "Enter a valid email address.";
  if (error.code === "email_not_confirmed")
    return "Check your email for the confirmation link before signing in.";
  return register
    ? "Could not register. Check your details and try again."
    : "Invalid credentials or sign-in unavailable. Please try again.";
}

export function Auth({ register = false }: { register?: boolean }) {
  const online = useOnline();
  const [params] = useSearchParams();
  const { user, games } = useSession();
  const game = games.find((g) => g.id === params.get("match"));
  const search = game ? "?match=" + encodeURIComponent(game.id) : "";
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [google, setGoogle] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(rememberedEmailKey) ?? "";
    } catch {
      return "";
    }
  });
  const [rememberEmail, setRememberEmail] = useState(() => {
    try {
      return Boolean(localStorage.getItem(rememberedEmailKey));
    } catch {
      return false;
    }
  });
  const [duplicateSignup, setDuplicateSignup] = useState(false);
  const referral = params.get("ref");
  const validReferral = referral &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(referral)
    ? referral
    : undefined;
  useEffect(() => {
    setGoogle(false);
    if (!online || user || !supabase) return;
    const controller = new AbortController();
    void googleAvailable(controller.signal).then((enabled) => {
      if (!controller.signal.aborted) setGoogle(enabled);
    });
    return () => controller.abort();
  }, [online, user]);
  async function continueWithGoogle() {
    if (!supabase || !google || busy || !online || !navigator.onLine) return;
    setBusy(true);
    setMessage("");
    try {
      // Never accept a return URL from the address bar.
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: authRedirect("/auth/callback") },
      });
      if (error) throw error;
    } catch {
      setMessage("Google sign-in is unavailable. Please use email instead.");
    } finally {
      setBusy(false);
    }
  }
  const title = register ? "Create account" : "Sign in";
  const callback = authRedirect("/auth/callback");
  if (guestBeta)
    return (
      <div className="auth">
        <div className="wrap">
          <section>
            <img src={logo} width="74" className="rounded-full" alt="Football Reforged" />
            <BetaNotice />
            <h1>Guest beta mode</h1>
            <p>Accounts are not part of the current public beta. Play games, browse fixtures and save practice predictions on this device without signing in.</p>
            <Link className="primary" to="/">Continue as guest</Link>
          </section>
        </div>
      </div>
    );
  async function resendConfirmation() {
    if (!supabase || !confirmationEmail || busy || !online) return;
    setBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: confirmationEmail,
        options: { emailRedirectTo: callback },
      });
      setMessage(
        error
          ? accountError(error, true)
          : "If that account needs confirmation, a new email is on its way.",
      );
    } catch {
      setMessage("Couldn’t resend confirmation. Please try again later.");
    } finally {
      setBusy(false);
    }
  }
  async function authenticate(data: FormData) {
    if (!supabase || busy || !online || !navigator.onLine) return;
    setMessage("");
    setBusy(true);
    const credentials = {
      email: String(data.get("email")),
      password: String(data.get("password")),
    };
    try {
      if (rememberEmail) localStorage.setItem(rememberedEmailKey, credentials.email);
      else localStorage.removeItem(rememberedEmailKey);
    } catch {
      // Private browsing or storage policy should not block authentication.
    }
    setConfirmationEmail(credentials.email);
    setDuplicateSignup(false);
    try {
      const result = register
        ? await supabase.auth.signUp({
            ...credentials,
            options: {
              data: {
                display_name: String(data.get("name")).trim(),
                ...(validReferral ? { referral: validReferral } : {}),
              },
              emailRedirectTo: callback,
            },
          })
        : await supabase.auth.signInWithPassword(credentials);
      if (result.error) {
        setDuplicateSignup(
          register &&
            ["user_already_exists", "email_exists"].includes(
              result.error.code ?? "",
            ),
        );
        setMessage(accountError(result.error, register));
      }
      else if (result.data.session?.user?.id)
        navigate(
          game ? "/fixtures" + search : register ? "/discover" : "/dashboard",
          { replace: true },
        );
      else if (register && result.data.user?.id) setMessage(confirmation);
      else setMessage("No session was established. Please try again.");
    } catch {
      setMessage("Couldn’t connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <div className="wrap">
        <section>
          <img
            src={logo}
            width="74"
            className="rounded-full"
            alt="Football Reforged"
          />
          <h1>{title}</h1>
          {register && (
            <p>
              Referrals are inactive. Signing up earns no coins.{" "}
              <Link to="/rules-privacy">Rules & Privacy</Link>
            </p>
          )}
          {game && (
            <p>
              Return to your fixture.{" "}
              <Link className="more" to={"/fixtures" + search}>
                {game.home_team} v {game.away_team} →
              </Link>
            </p>
          )}
          {user ? (
            <Link className="primary" to="/dashboard">
              My dashboard
            </Link>
          ) : (
            <>
              {!supabase && (
                <p role="status">
                  Accounts are unavailable. {backendError || "Reconnect and try again."} Guest picks stay on this device.
                </p>
              )}
              {register && validReferral && (
                <p role="status">Referral link recognised. Attribution is recorded only when the programme is active.</p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  authenticate(new FormData(e.currentTarget));
                }}
              >
                {/* Only submission needs the provider. Keep keyboard access offline. */}
                <fieldset disabled={busy}>
                  {register && (
                    <label>
                      Display name
                      <input
                        name="name"
                        required
                        pattern={".*\\S.*"}
                        maxLength={60}
                        autoComplete="nickname"
                      />
                    </label>
                  )}
                  <label>
                    Email
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </label>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(event) => setRememberEmail(event.target.checked)}
                    />
                    Remember my email on this device
                  </label>
                  <label htmlFor="account-password">Password</label>
                  <div className="account-password">
                    <input
                      id="account-password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete={
                        register ? "new-password" : "current-password"
                      }
                      minLength={6}
                      required
                    />
                    <button
                      type="button"
                      aria-controls="account-password"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      onClick={() => setShowPassword((visible) => !visible)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <button
                    className="primary"
                    type="submit"
                    disabled={!supabase || !online || busy}
                  >
                    {busy ? "Please wait…" : title}
                  </button>
                </fieldset>
                <p role="status">
                  {online ? message : "Reconnect to access your account."}
                </p>
              {duplicateSignup && (
                <p role="status">
                  Already have an account? <Link to="/login">Sign in</Link> or{" "}
                  <Link to="/forgot-password">reset your password</Link>.
                </p>
              )}
              </form>
              {confirmationEmail &&
                /confirmation link|Check your email/i.test(message) && (
                  <button
                    className="more"
                    type="button"
                    disabled={busy || !online}
                    onClick={() => void resendConfirmation()}
                  >
                    Resend confirmation email
                  </button>
                )}
              {google && online && (
                <button
                  className="more"
                  type="button"
                  disabled={busy}
                  onClick={continueWithGoogle}
                >
                  Continue with Google
                </button>
              )}
              {!register && (
                <Link className="more" to="/forgot-password">
                  Forgot password?
                </Link>
              )}
              {email && (
                <button
                  className="more"
                  type="button"
                  onClick={() => {
                    setEmail("");
                    setRememberEmail(false);
                    try {
                      localStorage.removeItem(rememberedEmailKey);
                    } catch {
                      /* Storage may be unavailable. */
                    }
                  }}
                >
                  Forget saved email
                </button>
              )}
              <Link
                className="more"
                to={(register ? "/login" : "/register") + search}
              >
                {register
                  ? "Already a member? Sign in"
                  : "New here? Create account"}
              </Link>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function authMessage(error: unknown) {
  const e = error as { status?: number; code?: string; message?: string };
  if (
    e?.status === 429 ||
    e?.code === "over_email_send_rate_limit" ||
    /email.*rate.?limit/i.test(e?.message ?? "")
  )
    return "Email sending is temporarily rate-limited. Wait a few minutes before trying again.";
  if (!e?.status || e.status >= 500)
    return "Account service unavailable. Please try again later.";
  return "Couldn’t send the reset email. Please try again later.";
}

export function ForgotPassword() {
  const online = useOnline();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [retryAt, setRetryAt] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const rateLimited = retryAt > clock;
  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !online || busy || rateLimited) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authRedirect("/reset-password"),
      });
      if (error) {
        setMessage(authMessage(error));
        const details = error as { status?: number; code?: string; message?: string };
        if (
          details.status === 429 ||
          details.code === "over_email_send_rate_limit" ||
          /email.*rate.?limit/i.test(details.message ?? "")
        )
          setRetryAt(Date.now() + 60_000);
      } else {
        setMessage(
          "If an account exists for that address, a recovery email is on its way.",
        );
      }
    } catch (error) {
      setMessage(authMessage(error));
      const details = error as { status?: number; code?: string; message?: string };
      if (
        details.status === 429 ||
        details.code === "over_email_send_rate_limit" ||
        /email.*rate.?limit/i.test(details.message ?? "")
      )
        setRetryAt(Date.now() + 60_000);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <div className="wrap">
        <section>
          <img src={logo} width="74" className="rounded-full" alt="Football Reforged" />
          <h1>Reset your password</h1>
          <p>Enter the email for your Football Reforged account.</p>
          <form onSubmit={submit}>
            <label>
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={!supabase || !online || busy || rateLimited}
            >
              {busy ? "Sending…" : "Send reset email"}
            </button>
            <p role="status">
              {message ||
                (online
                  ? "We never reveal whether an email is registered."
                  : "Reconnect to request a reset email.")}
            </p>
            {rateLimited && (
              <small>
                Try again in {Math.ceil((retryAt - clock) / 1000)} seconds.
              </small>
            )}
          </form>
          <Link className="more" to="/login">Back to sign in</Link>
        </section>
      </div>
    </div>
  );
}

export function ResetPassword() {
  const online = useOnline();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    async function establishRecoverySession() {
      if (!supabase) {
        setMessage("Accounts are unavailable. Please return later.");
        setReady(true);
        return;
      }
      try {
        const search = new URLSearchParams(location.search);
        const code = search.get("code");
        const recoveryHash = /(?:^|&)access_token=/.test(location.hash);
        const recoveryHandoff = search.get("flow") === "recovery";
        // Never treat an ordinary signed-in session as proof of a recovery
        // link. A reset must originate from a recovery token or callback.
        if (!code && !recoveryHash && !recoveryHandoff) {
          setReady(true);
          setMessage("This recovery link is expired or invalid. Request a new one.");
          return;
        }
        if (code) {
          const result = await supabase.auth.exchangeCodeForSession(code);
          if (result.error) throw result.error;
        }
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setReady(true);
        if (!data.session)
          setMessage("This recovery link is expired or invalid. Request a new one.");
      } catch {
        if (active) {
          setReady(true);
          setMessage("This recovery link is expired or invalid. Request a new one.");
        }
      }
    }
    void establishRecoverySession();
    return () => {
      active = false;
    };
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !online || busy || !ready || message) return;
    if (password.length < 6) return setMessage("Use at least 6 characters.");
    if (password !== confirm) return setMessage("Passwords do not match.");
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
      setMessage("Password updated. You can now sign in with the new password.");
    } catch (error) {
      const e = error as { status?: number; message?: string };
      setMessage(
        e?.status === 429
          ? "Too many attempts. Please wait before retrying."
          : "This recovery link is expired or invalid. Request a new one.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <div className="wrap">
        <section>
          <img src={logo} width="74" className="rounded-full" alt="Football Reforged" />
          <h1>Choose a new password</h1>
          {done ? (
            <>
              <p role="status">{message}</p>
              <Link className="primary" to="/login">Sign in</Link>
            </>
          ) : (
            <form onSubmit={submit}>
              <label>
                New password
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>
              <button
                className="primary"
                disabled={!supabase || !online || busy || !ready || Boolean(message)}
              >
                {busy ? "Updating…" : "Update password"}
              </button>
              <p role="alert">{message}</p>
            </form>
          )}
          {!done && message && (
            <Link className="more" to="/forgot-password">
              Request a fresh recovery email
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}

export function AuthCallback() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Completing your secure link…");
  useEffect(() => {
    let active = true;
    async function complete() {
      if (!supabase) {
        setMessage("Accounts are unavailable. Please return later.");
        return;
      }
      const query = new URLSearchParams(location.search);
      const error = query.get("error_description") || query.get("error");
      if (error) {
        setMessage("This link is expired or has already been used. Request a new one.");
        return;
      }
      const code = query.get("code");
      if (code) {
        const result = await supabase.auth.exchangeCodeForSession(code);
        if (result.error) {
          setMessage("This link is expired or has already been used. Request a new one.");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (!data.session) {
        setMessage("This link is expired or has already been used. Request a new one.");
        return;
      }
      navigate(
        query.get("flow") === "recovery"
          ? "/reset-password?flow=recovery"
          : "/dashboard",
        {
        replace: true,
        },
      );
    }
    void complete().catch(() =>
      setMessage("We couldn’t complete this link. Request a new email and try again."),
    );
    return () => {
      active = false;
    };
  }, [navigate]);
  return <p role="status" className="wrap page">{message}</p>;
}
