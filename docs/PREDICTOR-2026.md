# Predictor activation review

## Release review · 29 December 2026

The dedicated Reforged Network route is /network. The old /predictor/rewards URL forwards query and fragment. /rules-privacy is the public notice. The snapshot contains 380 unique pairings and 20 clubs. Server locks and aggregate publication use prediction_deadline when present, otherwise kickoff_at. Review early deadlines whenever kickoff changes. Existing non-stacking 5/3/2/0 settlement remains unchanged until the owner resolves the additive alternative.

Proposed defaults are three distinct UTC submission dates during the first 14 × 24 hours after registration. Each corresponding prediction must lock before expiry, remain valid and belong to the invited member. The latest saved submission replaces earlier edits. One fixture can count only once. Game sessions and browsing do not count. Trusted operators must clear identities, exclude suspicious or test activity, and review reversals. Programme versions pin required_days and window_days. Review and update public text before activating a different threshold. Automatically hold invitations beyond 20 per host per hour for review. Limit member writes to 60 per minute. Configure Supabase Auth registration limits and bot prevention separately before launch.

Owner review is required for controller identity, support and privacy request channels, moderation appeals, dispute handling, age eligibility, retention, international processing, hosting regions, Kenyan data protection review and lawful bases. Verify CSP, allowed origins and production security headers with the hosting owner. No approved contact was found. No marketing or payout activation is authorized.

Local checks include npm test, npm run build, npm run test:pwa, npm run test:timezone and node tests/home.mjs, tests/platform.mjs, tests/predictor.mjs, tests/predictor-browser.mjs, tests/league.mjs and tests/supabase.mjs individually. The repository has no lint script. Browser integration uses intercepted account requests.

## Football data

Use Node 24. The 2026/27 schedule comes from the [Premier League](https://www.premierleague.com/en/news/4675097/all-380-fixtures-for-season-2026-27). Run node scripts/season.mjs only in a review checkout. It replaces the scheduled snapshot and groups ten chronological games per round. Check provisional dates, conditional moves, UK bank holidays and the duplicate October Liverpool v Brighton entry against official match pages before publication. Keep historical IDs and preserve official results. The snapshot supplies no results and must never be used to reset an active feed.

[Football-Data.org coverage](https://www.football-data.org/coverage), [plans](https://www.football-data.org/pricing) and [terms](https://www.football-data.org/about) require operator review for the intended use. Configure FOOTBALL_DATA_TOKEN only in the server function environment. Confirm PL 2026 access, team abbreviations, commercial rights, retention and quota before enabling. Two calls per 15 minutes per warm instance, maximum one-day fallback in that instance. Cold starts may increase calls. Scorer access depends on plan. No crests or player photos licensed. Provider standings are kept in supplied order. Results and verified schedule changes still require the reviewed import path. Do not use the provider table to settle predictions.

## Hosted deployment remains separate

Inspect the target migration history. Follow SUPABASE.md for prerequisites. After separate approval, on an already prepared database through 20261228000200_predictor.sql, run in order using a verified operator connection

    psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261229000100_consensus.sql
    psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261229000200_loyalty.sql
    psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261229000300_history.sql
    psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261229000400_recognition.sql

Verify the fixture IDs, import reviewed data, test anonymous and two-account access and confirm server time before setting VITE_PREDICTOR_ENABLED=true with the public Supabase settings. Consensus uses final eligible rows and freezes on the first post-deadline request or before a post-deadline prediction deletion. Rescheduling invalidates that aggregate. The current cutoff controls reschedules. Suppress modes below three participants or two votes per mode. Rank equal points together. Scoring remains 5/3/2/0.

## Programme remains disabled

No programme row is seeded. Never grant clients access to loyalty. A trusted reviewer must establish confirmed email, completed onboarding, unique person and abuse clearance before any positive flags. Flags are manual inputs. No automatic identity or bot detection is installed. Keep invalid accounts uncleared. Version launch, terms and cents per ten prospectively. Preserve the launch date across versions and pause every version when suspending. One person per verified identity. Qualification must finish inside the 12 months. Record reversals separately with negative amounts matching the original version and an audited reason.

Use an owner-only scheduled worker for loyalty.run() after review. It counts cleared people who submitted eligible predictions in the trailing 30 days and queues milestone review once. Route the admin event to a verified operator. Call loyalty.close_campaign(reviewer) only after resolving reviews. Call loyalty.freeze(start_year) after independent season settlement review. Each participating season requires at least one eligible pick. Final standings are immutable. No correction UI exists.

scripts/reward-mail.mjs requires an isolated database connection and a trusted HTTPS gateway configured with REWARD_MAIL_URL and REWARD_MAIL_TOKEN. Supply verified address resolution, approved templates, unsubscribe handling and durable idempotency at the gateway. Acceptance does not prove delivery. Schedule workers and monitor failed attempts. Run loyalty.campaign_notices() daily to queue opted-in launch, closing, closed and weekly limited rank changes. Qualification, rejection, privilege and milestone notices use separate triggers or loyalty.run(). The catalogue requires reviewed grants. Use campaign-top-ten for awards that require a frozen ranking. Claims are blocked at the database level. Recurring catalogue scheduling, legal approval and provider delivery remain operator dependencies.

Before activation obtain qualified local review for Kenya and every offered territory covering promotion licensing, consumer claims, privacy and retention, tax, fees, identity verification and payment services. Require signed funding and fraud controls, campaign terms, support, dispute and closure terms and secure operator roles. Review [AdSense policies](https://support.google.com/adsense/answer/48182) and [ODPC guidance](https://www.odpc.go.ke/). No ad engagement qualifies. No payout, redemption or transfer path exists.
