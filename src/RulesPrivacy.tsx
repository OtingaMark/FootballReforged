import { Link } from "react-router-dom";
export function RulesPrivacy() {
  return (
    <article className="wrap page policy">
      <small>Football Reforged · Last updated 29 December 2026</small>
      <h1>Predictor Rules, Community Standards & Privacy</h1>
      <p>
        Football Reforged is an independent football community. Play for
        entertainment. Predictions offer no guaranteed outcome, betting advice
        or financial advice. There is no paid entry or wagering. We claim no
        official league or club affiliation.
      </p>
      <h2>Making a prediction</h2>
      <p>
        Check the teams and time zone before you play. Enter 0–20 goals per
        side. Guest picks stay on this browser and are unranked. Offline edits
        are drafts. Where account submissions are enabled, wait for server
        confirmation. Only the last accepted pick counts.
      </p>
      <p>
        The server closes entries at the displayed deadline, normally kickoff,
        using UTC. Until then you can edit your own pick. Locked picks cannot be
        changed or withdrawn. Changing your time zone only changes the display.
      </p>
      <p>
        Schedules, statistics and results can be delayed, missing or corrected
        during provider interruptions and maintenance. A reschedule can change
        the deadline. Postponed, abandoned and cancelled games block
        submissions. Final treatment of disrupted games and the points formula
        are under review. Only confirmed finals settle account points.
        Corrections may change standings. Other games have separate scores.
      </p>
      <h2>What others can see</h2>
      <p>
        Public tables use fan aliases, ranks and totals. Account picks remain
        linked to members. After the deadline we can show the most common score,
        including ties. We withhold scorelines below three entries or when every
        score has only one vote. A saved aggregate can survive deletion of
        individual picks. Never try to identify or pressure a player.
      </p>
      <h2>Reforged Network</h2>
      <p>
        Joining is optional and free. “Invest in us. We invest in you.” is a
        slogan about participation. Coins are platform points. They confer no
        ownership, cryptocurrency, deposit, interest or investment return.
      </p>
      <p>
        The proposed first-year campaign is pending approval. A new member would
        need a valid invite, verified email, completed profile and fraud review.
        The proposed minimum is one eligible prediction on each of three
        distinct UTC dates within 14 days of registration. Each must be
        submitted before kickoff and lock within that window. Only the final
        submission date counts. Visits, clicks, ads and multiple picks on one
        day cannot replace another day. Incomplete invitations expire. Invalid
        credits may be withheld or reversed.
      </p>
      <p>
        The proposed award is 10 coins per qualified person. The suggested 100
        coins per USD 1 benchmark is inactive and carries no guaranteed cash
        value. Redemption is disabled. Reaching 100,000 verified active members
        over 30 days would trigger review only. Top-ten privileges and extra
        rewards depend on approved terms and funding.
      </p>
      <h2>Community standards</h2>
      <p>
        Respect members, staff and moderators. No harassment, hate, threats,
        discriminatory abuse, impersonation, doxxing, illegal or infringing
        content. Keep names and images respectful. Never share private
        information, sell accounts or coins, spam, misrepresent rewards, refer
        yourself or farm duplicate accounts.
      </p>
      <p>
        No bots, automated submissions, exploiting bugs, disrupting services,
        scraping private data or accessing other accounts or administrative
        systems. Suspicious referrals may be held for review or rejected. Keep
        your credentials private.
      </p>
      <h2>Privacy and controls</h2>
      <p>
        Follows are private. Guest choices, recent practice scores and the last
        game route use this browser. Signed-in follows use your account. The
        optional handle you publish in <Link to="/circle">My circle</Link>
        can be found by exact search. Friends can see weekly completion only
        when you enable sharing. Your connections stay private. Reports are
        restricted to operators. Blocking ends the connection and shared goal.
      </p>
      <p>
        Anyone with an active pool code can join until it expires or is revoked.
        Members see aliases, ranks and settled totals for the whole season.
        Share codes privately. In-app alerts are optional. The inbox shows the
        latest 50 from the last 30 days. Quiet hours and category settings are
        in My circle.
      </p>
      <p>
        Netlify hosts the site. Supabase provides account services. Email,
        authentication records and profile details support sign-in and settings.
        Where enabled, predictions, points and season records support settlement
        and rankings. Restricted referral records include attribution, activity
        evidence, review decisions and credits. Inviters can see status and
        credit history without invitee identities or private picks. Treat a
        shared invite link as visible to its recipients.
      </p>
      <p>
        Browser storage keeps sessions, preferences, time zone, drafts and
        device picks. A referral code can persist for the tab during signup. The
        installed app caches static files. Clearing site data may sign you out
        and erase local picks. It does not delete server records. Sign out on
        shared devices.
      </p>
      <p>
        Use <Link to="/profile">Profile</Link> for settings,{" "}
        <Link to="/dashboard">My picks</Link> for history and{" "}
        <Link to="/network">Reforged Network</Link> for optional email
        preferences. Access controls restrict private records, but security
        cannot be guaranteed.
      </p>
      <p>
        Support and privacy contacts for access, correction, deletion,
        restriction, objections and compromised accounts are pending
        publication. Retention periods, age eligibility, processing regions and
        dispute procedures remain under review. Updates will appear here with a
        revised date. Your statutory rights remain unaffected.
      </p>
      <Link to="/predictor">← Return to Predictor</Link>
    </article>
  );
}
