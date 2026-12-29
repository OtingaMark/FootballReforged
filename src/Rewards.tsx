import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useSession } from "./session";
import { supabase } from "./lib/supabase";
import { useNow } from "./Football";
import { Timestamp } from "./matches";
type Info = {
  code: string;
  opt: boolean;
  program?: {
    launch: string;
    ends: string;
    enabled: boolean;
    terms: string;
    rate: number;
    version: number;
  };
  growth?: { active: number; measured: string };
  history?: {
    date: string;
    coins: number;
    cents: number;
    status: string;
    version: number;
  }[];
  top?: { fan: string; pos: number; successful: number }[];
};
export function Rewards() {
  const { user } = useSession();
  return <Panel key={user?.id || "guest"} signed={!!user} />;
}
function Panel({ signed }: { signed: boolean }) {
  const { pref } = useSession();
  const [info, set] = useState<Info>();
  const [message, say] = useState("");
  const [span, change] = useState(1);
  const [year, choose] = useState(Math.max(2026, new Date().getFullYear() - 1));
  const [rows, show] = useState<
    {
      fan: string;
      place: number;
      score: number;
      breakdown: number[];
      mine: boolean;
    }[]
  >();
  const now = useNow();
  useEffect(() => {
    let active = true;
    if (signed && supabase)
      void supabase.rpc("invite_info", {}).then((r) => {
        if (active && r.data) set(r.data as Info);
      });
    return () => {
      active = false;
    };
  }, [signed]);
  useEffect(() => {
    let active = true;
    show(undefined);
    if (supabase)
      void supabase.rpc("honours", { y: year, span }).then((r) => {
        if (active && r.data) show(r.data);
      });
    return () => {
      active = false;
    };
  }, [span, year]);
  const p = info?.program,
    h = info?.history || [];
  const active =
    p?.enabled && Date.parse(p.launch) <= now && Date.parse(p.ends) > now;
  const link = location.origin + "/register?ref=" + info?.code;
  async function share() {
    try {
      if (navigator.share) await navigator.share({ url: link });
      else await navigator.clipboard.writeText(link);
      say("Link shared or copied.");
    } catch {
      say("Select the link to copy manually.");
    }
  }
  return (
    <div className="wrap page">
      <small>Football Reforged · Free to join</small>
      <h1>Reforged Network</h1>
      <h2>Connect. Play. Grow Together.</h2>
      <Link className="more" to="/rules-privacy">
        Rules & Privacy
      </Link>
      <p>
        Help grow our football community. No payment, investment or ad views
        required. Coins cannot be redeemed. Future rewards depend on approval
        and funding.
      </p>
      <div className="columns">
        <section>
          <h2>Invest in us. We invest in you.</h2>
          <p>
            {p ? (
              <>
                <Timestamp utc={p.launch} zone={pref.zone} /> –{" "}
                <Timestamp utc={p.ends} zone={pref.zone} /> ·{" "}
                {active
                  ? Math.ceil((Date.parse(p.ends) - now) / 86400000) +
                    " days left"
                  : now >= Date.parse(p.ends)
                    ? "Ended"
                    : "Inactive"}{" "}
                · Version {p.version} · {p.terms}
              </>
            ) : (
              "Launch dates pending confirmation."
            )}
          </p>
          <p>
            A new member must register through your link, verify email, complete
            their profile and pass anti-abuse review. Proposed minimum pending
            approval: submit eligible predictions on three distinct UTC dates
            within 14 days of registration. Each must lock in time. Incomplete
            invitations expire. One credit per genuine person.
          </p>
          <p>
            Proposed award · 10 coins per qualifying referral.{" "}
            {p
              ? "Future benchmark USD " +
                (p.rate / 100).toFixed(2) +
                " per 10 coins"
              : "Proposed minimum benchmark · 100 coins = USD 1, or USD 0.10 per referral"}
            . No cash guarantee.
          </p>
          {!signed ? (
            <Link className="more" to="/login">
              Sign in to view referrals
            </Link>
          ) : !info ? (
            <p>Referral records unavailable.</p>
          ) : (
            <>
              {active && (
                <>
                  <input
                    aria-label="Referral link"
                    readOnly
                    value={link}
                    onFocus={(e) => e.target.select()}
                  />
                  <button className="primary" onClick={share}>
                    Share or copy link
                  </button>
                </>
              )}
              <h2>{h.reduce((n, x) => n + x.coins, 0)} coins</h2>
              <p>
                Future reward value · USD{" "}
                {(h.reduce((n, x) => n + x.cents, 0) / 100).toFixed(2)} · Not
                yet redeemable
              </p>
              {[
                "qualified",
                "pending",
                "review",
                "expired",
                "rejected",
                "reversed",
              ].map((s) => (
                <span key={s}>
                  {s} {h.filter((x) => x.status === s).length} ·{" "}
                </span>
              ))}
              {h.map((x, i) => (
                <p key={i}>
                  <Timestamp utc={x.date} zone={pref.zone} /> · {x.status} ·{" "}
                  {x.coins} coins · v{x.version}
                </p>
              ))}
              <label>
                <input
                  type="checkbox"
                  checked={info.opt}
                  onChange={async (e) => {
                    const consent = e.target.checked;
                    const r = await supabase?.rpc("invite_opt", { consent });
                    if (r && !r.error) set({ ...info, opt: consent });
                    else say("Preference unavailable.");
                  }}
                />{" "}
                Optional campaign emails
              </label>
              <p role="status">{message}</p>
            </>
          )}
          <h2>Community growth</h2>
          <p>
            Unique cleared members with a valid prediction in the last 30 days.
            At 100,000 we review eligibility and funding.
          </p>
          {info?.growth ? (
            <>
              <progress max={100000} value={info.growth.active} />
              <p>
                {info.growth.active} / 100,000 ·{" "}
                <Timestamp utc={info.growth.measured} zone={pref.zone} />
              </p>
            </>
          ) : (
            <p>Verified count unavailable.</p>
          )}
          <h2>Campaign top 10</h2>
          <p>
            Successful referrals only. Ties share rank. Extra recognition
            requires closing review and published terms.
          </p>
          {info?.top?.map((x) => (
            <p key={x.fan}>
              #{x.pos} {x.fan} · {x.successful}
            </p>
          )) ?? "No confirmed rankings."}
        </section>
        <section>
          <h2>Season honours</h2>
          <label className="round-filter">
            Ending season
            <select value={year} onChange={(e) => choose(+e.target.value)}>
              {Array.from(
                { length: new Date().getFullYear() - 2025 },
                (_, i) => (
                  <option key={i} value={2026 + i}>
                    {2026 + i}/{2027 + i}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="round-filter">
            Consecutive seasons
            <select value={span} onChange={(e) => change(+e.target.value)}>
              {[1, 2, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <p>
            {year - span + 1} to {year + 1} · Scored participation required each
            season.
          </p>
          {rows?.length
            ? rows.map((r) => (
                <p key={r.fan}>
                  #{r.place} {r.mine ? "You" : r.fan} ·{" "}
                  {r.breakdown.join(" + ")} = {r.score} pts{" "}
                  {span === 1 && r.place <= 5 && "· Season Top Five"}
                </p>
              ))
            : "Awaiting confirmed final standings."}
          <h2>Programme timeline</h2>
          <p>
            Activation checklist · Terms, privacy, fraud review, legal
            clearance, funding and fulfilment must be approved. Redemption is
            disabled.
          </p>
          <details>
            <summary>Terms, privacy & support</summary>
            <p>
              Only the invite status and credits are shared with the inviter.
              Duplicate, abusive or test accounts are excluded. Optional emails
              can be disabled above. Closure, dispute and support arrangements
              must be published before launch. No prizes or payments have been
              promised.
            </p>
          </details>
        </section>
      </div>
    </div>
  );
}
