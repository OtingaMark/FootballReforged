# Football companion release inventory

Base predictor-network at 45f9442. Source inventory only. Production state has separate approval gates.

| Area | Base capability | Gap and release |
| --- | --- | --- |
| Home and Profile | Fixed game feature, shared timezone, picks and local game history | A adds private follows, discovery, relevant games, fixtures and last game route |
| Predictor | Snapshot, UTC locks, optional account settlement, aggregate pick | A adds private pools and match links |
| League | Conditional standings and top scorers | Player data depends on existing plan. Events, lineups and advanced metrics unavailable |
| Social | Referral and recognition preparation | Friends, alerts, challenges and season recap require separate work |
| Games | Break the Press, Pattern XI and Career Companion | Football IQ, Squad Builder and Crossbar listed as future concepts. LIFE XI excluded |
| Notifications | Connection and install banners | No delivery infrastructure enabled |

## A · Foundations

Use /discover for optional onboarding or Profile to edit. /match/:id uses existing fixtures and the same pick control. /pools uses the existing identity. Guest follows stay under fr.follow.guest.v1. Account follows are owner-only, have no public visibility option and roll back on failed saves. The last game link resumes a route. Each game controls its own saved state.

Pool membership is private. Share only with intended recipients. The URL fragment carries the seven-day invitation. Owners can rotate it, revoke it, remove members, transfer ownership or close admission. Leave before joining other groups if at the 25 pool limit. Up to 50 members per pool. Eight create/join attempts per account per minute. Standings include the entire Premier League 2026/27 season using stored settlement points. Equal totals share ranks. Movement compares current membership with scores before the latest settled round. Closed groups retain season results and allow non-owner exits. Account deletion cascades through owned pools, so transfer first.

Review 20261229000500_companion.sql after the earlier Predictor migrations. Rehearse in isolation. For rollback disable routes first, revoke pool_action and follows access and preserve membership data for owner review. No production changes. Review privacy notice and retention before enabling accounts.

Run node tests/supabase.mjs for ownership and invitation tests. Run npm run build before npm run test:pwa. Run node tests/home.mjs against local Vite or TEST_URL pointing at a preview. Use the same browser and viewport when comparing navigation timings. Bundle warnings are lab observations only.

## B · My circle

Review 20261229000600_circle.sql after Foundations. /circle is linked from Profile and Home. Handles are optional, fixed and exact-match only. Twelve social requests per minute per member. Lists stay private. Friend goal visibility and in-app alerts default off. Quiet hours use the profile timezone saved with preferences. The 50 newest updates are visible for 30 days. Schedule companion.sweep() under a restricted operator account for reminders, settlement notices and retention before activation. Monitor job failure and duration externally. No email, push, direct messages or contact imports. Reports are private operator records. Suspensions require a trusted reviewer and an approved moderation policy. No public admin UI.

Weekly partner goals use a settled match in the current UTC week. Skipping carries no penalty. The recap preview contains aggregate season numbers only. Local database tests exercise both accounts and block enforcement. Revoke circle execution and remove links before rolling back. Retain operator evidence pending policy review.

## C · Football discovery

Search /discover to open clubs, fixtures, games or the optional exact-handle lookup. Select available scorers to view the provider's season numbers and follow them. Club and player deep links use league query parameters. The match centre uses existing verified fixture fields, settlement and consensus. No events, player ratings, extra leagues or lineups are inferred. The Football-Data.org token, current season entitlement and rights review remain prerequisites. Avoid publishing unsupported statistics. Test the adapter with node tests/league.mjs and the club-to-match route with tests/home.mjs.

## D · Practice betas

Open Games to try Football IQ, Squad Builder or Crossbar Challenge. Each retains ten local scores per browser identity. There is no shared leaderboard, coin award or prize. Football IQ uses linked laws, historical references, arithmetic and a tactical exercise. Squad Builder is a fictional three-role budget puzzle. Crossbar uses a four-second power cycle and a manual alternative that defaults on for reduced motion. LIFE XI remains excluded pending safeguarding and age review. Run node tests/practice.mjs and test completed rounds at 360 and 1440 pixels using tests/home.mjs. The PWA suite checks each game route offline.

## Owner checks before release

Review migration permissions on an isolated project. Confirm operator moderation staffing, report handling, removal and retention rules, child safety and applicable privacy obligations. Verify provider rights, live configuration, data freshness and scheduled inbox maintenance. No push messaging or new external services are required. Keep main and production separate from this branch.
