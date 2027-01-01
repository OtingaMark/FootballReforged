import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "./session";
import { useOnline } from "./Pwa";
import { supabase } from "./lib/supabase";
import { Timestamp } from "./matches";

type Account = {
  balance: number;
  referralCode?: string | null;
  referrals?: { date: string; status: string; referred_id: string }[];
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
  useEffect(() => {
    let live = true;
    if (!supabase) {
      wait(false);
      return;
    }
    void supabase
      .rpc("my_rewards", {})
      .abortSignal(AbortSignal.timeout(10000))
      .then(async ({ data, error }) => {
        if (!live) return;
        if (error || !data || typeof (data as Account).balance !== "number") {
          set(undefined);
        } else {
          const { data: referralData } = await supabase!.rpc("my_referrals", {});
          const referral = referralData as {
            code?: string | null;
            history?: NonNullable<Account["referrals"]>;
          } | null;
          set({
            ...(data as Account),
            referralCode: referral?.code ?? null,
            referrals: referral?.history ?? [],
          });
        }
        wait(false);
      });
    return () => {
      live = false;
    };
  }, []);
  if (!info)
    return (
      <p role="status">
        {busy
          ? "Checking FRC…"
          : "Private FRC balance and referral status unavailable."}
      </p>
    );
  return (
    <section className="frc">
      <small>Private balance · Football Reforged Coins</small>
      <div className="line">
        <strong>{info.balance} FRC</strong>
        {summary && <Link to="/network">Transaction history →</Link>}
      </div>
      {!summary && (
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
          {info.referralCode ? (
            <ReferralTools code={info.referralCode} history={info.referrals ?? []} />
          ) : (
            <p>Referral links are unavailable until your account is provisioned.</p>
          )}
        </>
      )}
    </section>
  );
}

function ReferralTools({
  code,
  history,
}: {
  code: string;
  history: NonNullable<Account["referrals"]>;
}) {
  const [message, setMessage] = useState("");
  const link = `${location.origin}/register?ref=${encodeURIComponent(code)}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(
    `Join me on Football Reforged: ${link}`,
  )}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Referral link copied.");
    } catch {
      setMessage("Copy is unavailable. Select and copy the link manually.");
    }
  }
  async function share() {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "Football Reforged",
        text: "Join me on Football Reforged.",
        url: link,
      });
      setMessage("Share sheet opened.");
    } catch {
      // Dismissal is not an error users need to act on.
    }
  }
  return (
    <div className="referral-tools">
      <label htmlFor="referral-link">Your referral link</label>
      <input id="referral-link" aria-label="Personal referral link" readOnly value={link} />
      <div className="paths">
        <button className="primary" type="button" onClick={() => void copy()}>
          Copy link
        </button>
        <a
          className="more"
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
        >
          WhatsApp
        </a>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button className="more" type="button" onClick={() => void share()}>
            Share
          </button>
        )}
      </div>
      <p role="status">{message}</p>
      <h3>Referral history</h3>
      {history?.length ? (
        history.map((item, index) => (
          <p key={index}>
            {item.status} · {new Date(item.date).toLocaleDateString()}
          </p>
        ))
      ) : (
        <p>No referrals recorded yet.</p>
      )}
    </div>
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
            Referral rewards are inactive. No qualifying activity or campaign
            dates have been approved.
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
