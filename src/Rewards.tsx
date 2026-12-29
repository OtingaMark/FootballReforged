import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "./session";
import { useOnline } from "./Pwa";
import { supabase } from "./lib/supabase";
import { Timestamp } from "./matches";

type Account = {
  balance: number;
  code: string | null;
  active: boolean;
  closed: boolean;
  eligible: boolean;
  qualified: number;
  history:
    | {
        date: string;
        source: string;
        amount: number;
        status: string;
        explanation: string;
      }[]
    | null;
};

export function Balance({ summary = false }: { summary?: boolean }) {
  const { user } = useSession();
  const online = useOnline();
  if (!user)
    return <Link to="/login">Sign in to see your private FRC balance</Link>;
  if (!online) return <p>Reconnect for private rewards.</p>;
  // Remount before the next account paints, including pending requests.
  return <Ledger key={user.id} summary={summary} />;
}
function Ledger({ summary }: { summary: boolean }) {
  const { pref } = useSession();
  const [info, set] = useState<Account>();
  const [busy, wait] = useState(true);
  const [message, say] = useState("");
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    if (!supabase) {
      wait(false);
      return;
    }
    void supabase
      .rpc("my_rewards", {})
      .abortSignal(AbortSignal.timeout(10000))
      .then(({ data, error }) => {
        if (!live) return;
        set(
          !error && data && typeof (data as Account).balance === "number"
            ? (data as Account)
            : undefined,
        );
        wait(false);
      });
    return () => {
      live = false;
    };
  }, [revision]);
  async function create() {
    if (!supabase || busy) return;
    wait(true);
    say("");
    const { error } = await supabase
      .rpc("create_referral", {})
      .abortSignal(AbortSignal.timeout(10000));
    if (error)
      say(
        "Link creation unavailable. Check your eligibility or try again later.",
      );
    refresh((n) => n + 1);
  }
  if (!info)
    return (
      <p role="status">
        {busy
          ? "Checking FRC…"
          : "Private FRC balance and referral status unavailable."}
      </p>
    );
  const link = info.code ? location.origin + "/register?ref=" + info.code : "";
  async function share(native: boolean) {
    try {
      if (native) await navigator.share({ url: link });
      else {
        await navigator.clipboard.writeText(link);
        say("Link copied.");
      }
    } catch {
      say("Select the link to copy it manually.");
    }
  }
  return (
    <section className="frc">
      <small>Private balance · Football Reforged Coins</small>
      <div className="line">
        <strong>{info.balance} FRC</strong>
        {summary && <Link to="/network">Transaction history →</Link>}
      </div>
      {summary ? (
        link && (
          <Link to="/network">My referrals · {info.qualified} qualified</Link>
        )
      ) : (
        <>
          <h2>Transaction history</h2>
          {info.history?.length ? (
            info.history.map((t, i) => (
              <article key={i}>
                <Timestamp utc={t.date} zone={pref.zone} />
                <p>
                  {t.source} · {t.amount > 0 ? "+" : ""}
                  {t.amount} FRC · {t.status}
                </p>
                <small>{t.explanation}</small>
              </article>
            ))
          ) : (
            <p>No transactions yet.</p>
          )}
          <h2>Referrals</h2>
          {info.closed && (
            <p>
              Referral link creation is currently closed. Existing referral
              links created before the milestone remain active under the
              programme terms.
            </p>
          )}
          <p>
            {info.active ? "Programme open" : "Referrals are inactive."} ·{" "}
            {info.qualified} qualified
          </p>
          {link ? (
            <>
              <input
                aria-label="Personal referral link"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
              />
              {info.active && (
                <>
                  <button onClick={() => share(false)}>Copy link</button>
                  {navigator.share !== undefined && (
                    <button onClick={() => share(true)}>Share link</button>
                  )}
                </>
              )}
            </>
          ) : (
            !info.closed &&
            info.active &&
            (info.eligible ? (
              <button className="primary" disabled={busy} onClick={create}>
                Create my referral link
              </button>
            ) : (
              <p>Verification and eligibility review required.</p>
            ))
          )}
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}

export function Rewards() {
  return (
    <div className="wrap page">
      <small>Reforged Rewards</small>
      <h1>Reforged Network</h1>
      <div className="columns">
        <section>
          <Balance />
        </section>
        <section className="frc">
          <h2>How FRC works</h2>
          <p>
            FRC are promotional points only. No cash value, purchases,
            transfers, investment or redemption. No weekly coin payouts.
          </p>
          <p>
            Only the verified GW20–38 champion could receive a competition
            award. No prize amount is approved. Reaching 100,000 verified active
            users would trigger review only.
          </p>
          <p>
            New links close at 50,000 verified active users. The proposed
            referral terms require three active UTC dates in 14 days. Approval
            and programme dates are pending.
          </p>
          <Link to="/rules-privacy">Rules &amp; Privacy</Link>
          <h2>Community</h2>
          <Link to="/discover">Discover clubs and follow teams →</Link>
          <p>Private pools and friend requests are unavailable.</p>
        </section>
      </div>
    </div>
  );
}
