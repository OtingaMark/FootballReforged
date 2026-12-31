# Football Reforged • full PR release audit

**Decision — hold merge and production.** GitHub reported PR #1 open and draft on product/football-companion-foundations. At intake origin/main was 0f282c9547e722d95b55e2f71dd81d022d24ac3e and PR, remote branch and local HEAD matched 6a18de83c8a0ab2a34b6dcd675cdc3a8cb723e0c. The three-dot diff comprised 86 paths, 10,561 insertions and 307 deletions in 44 commits. Inventory below is fixed at intake. This review combines history and path inventory, focused implementation inspection and behavioural tests. It is not a claim that every line or remote setting passed review. The pre-existing whitespace-only schema edit is excluded.

## Evidence key and environment

Numbers in the matrix refer to the [ordered migration manifest](STAGING_MIGRATION_REHEARSAL.md). No remote configuration, licensed export, production data or real Auth session was verified. Existing runtime compatibility is therefore conditional for every backend path. See [Auth verification](AUTHENTICATION_VERIFICATION_RUNBOOK.md) and [hosted inspection](HOSTED_DATABASE_VERIFICATION_RUNBOOK.md).

All commands below passed locally on Windows. Node tests used the repo's installed dependencies. Browser runs used desktop Edge with Playwright, simulated sizes and no real member accounts. For the disconnected preview use intentionally invalid non-secret overrides for both Vite Supabase variables, build and verify the production ref is absent before preview at localhost port 5173. Empty PowerShell variables alone allowed Vite to recover local production configuration. No production preview was exercised. Intercepted tests set their own loopback variables.

| Key | Command and scope |
| --- | --- |
| U | npm.cmd test — time, database helpers, Press, learning, Career and Pattern rules. Press API tests simulate Supabase |
| D | node tests/supabase.mjs — synthetic upgrade through 19, locks, RLS, consensus, mock competition transitions, scoring, legacy awards and freezes |
| R | node tests/release-db.mjs — fresh 20 migrations, JWT subject isolation, disabled defaults, role denials, mapping and synthetic cutoff. The test relaxes the hold only on its disposable instance after permission checks |
| Q | node tests/audit-queries.mjs — reads all three SQL blocks against PGlite with stub provider schemas. Unexpected grant at 20 caused rejection and rollback. Retry retained a synthetic linked profile. No restore or multi-session coverage |
| H | node tests/home.mjs — guest production preview at 320, 360, 390, 768, 1024 and 1440. Headings, direct links, overflow, 390 reloads, navigation, Enter activation of Rules link and score disclosure, device picks, favourite and guest follow. Local beta rounds at 360 and 1440 |
| A | node tests/account-browser.mjs — intercepted registration, errors, login, reload, follows and logout. See Auth matrix |
| B | node tests/predictor-browser.mjs — injected synthetic session and intercepted requests, denied save, retry, edit, reload and inactive rewards |
| T | node tests/timezone-browser.mjs — intercepted profile preferences, guest and deadline display |
| S | node tests/predictor.mjs and node tests/verify-season.mjs — local boundaries, synthetic season, provider identity drift and reschedule |
| L | node tests/league.mjs — provider-shaped data checks, no live feed |
| P | node tests/pwa.mjs — local built shell, icons, worker, offline drafts, recovery and update. Installation choices, standalone and iPhone simulated |
| G | node tests/game-browser.mjs and node tests/learn-browser.mjs — Press guest preview at five widths and six lessons |
| X | node tests/pattern-browser.mjs — guest 360 and 1280. node tests/pattern-ranking-browser.mjs — intercepted error, empty, loading and paging |
| C | node tests/career-browser.mjs — guest preview at 320 and 1440 |
| V | node tests/practice.mjs — deterministic squad checks. node tests/release-docs.mjs — links and inactive copy |
| Build | node_modules/.bin/tsc.cmd -b and npm.cmd run build passed. The first responsive launcher blocked its event loop and timed out. The asynchronous rerun passed. No physical phone certification |

## Feature decisions

For each account feature, stale, revoked and switched sessions remain P0 tests unless specifically identified. Local fallback is for practice only. Enable recommendations below are scoped to the feature after shared release gates pass.

| Surface and route | Guest and member experience, data | Dependencies and failure behaviour | Evidence, risk and recommendation |
| --- | --- | --- | --- |
| Home / and /games | Public navigation, schedule, six games. Device favourite separated by owner | Bundled snapshot plus optional verified schedule. Storage denial loses local persistence | H. Check drawer focus, zoom and long names. Enable guest navigation |
| /predictor, /fixtures, /predictor/fixtures | Guest device picks. Member API when enabled, otherwise device practice | 1, 9–10, 18–20. VITE_PREDICTOR_ENABLED plus valid client. Fetch on focus and per minute, 12-second timeout. Failed refresh clears verification and can leave last-known rows | H B S T. Device time can mislead but server locks. Enable labelled practice, hold account entry |
| /results and /predictor/results | Public snapshot or fetched finals. Personal saved pick distinct from draft | 9, 19. Require trusted final feed. Last known status on failure | H S D. Stale or partial scores require clear date and source. Hold live claims |
| Score preview and /dashboard, /predictor/history | Guest estimates and sign-in prompts. Owner-only history and stored points | 1, 8–10, 18–19. Offline or failed history shows reconnect or retry. Validate correction and revoked session on staging | D B H. 25 examples and 194,481 pairs passed. Keep practice and [signed scoring](PREDICTION_SCORING_RULES.md), hold member claims |
| /match/:id and consensus | Public match card, account save subject to same conditions. No live events feed | 10, 12. Only locked verified games request community_pick. Minimum three picks and two matching votes for modes. Counts can still be small. Failure suppresses panel | H D. Assess small-cohort inference and reader announcements. Hold consensus until reviewed |
| /leaderboard and competition | Public aliases, points, top 50 and own extra row. No guest entry | 18–20. Requires verified schedule and second_half. Unavailable response cannot open competition. IDs must stay private | D R H. Tie order points, exacts, margins, then internal member ID pending approval. Alias linkability and actual rank outside 50 require staging. Keep scheduled |
| /register and /login | Public forms or disabled controls. Member sees dashboard link | Auth provider plus 1, 8, 11. No independent Auth flag. Missing config or offline disables. Confirmation depends on provider default Site URL | A H R. Password-manager, offline feedback, real mail, expiry and restart pending. Block release |
| /profile and timezone | Guest local zone and favourites. Member metadata, profile zone, logout, personal history | 1, 8. Late profile responses discarded. Failed zone save can be temporary. Browser storage survives logout | A T R. No name editor, self-service deletion or password recovery. Verify two accounts and assistive tech. Hold accounts |
| /network, redirect /predictor/rewards | Guest sign-in prompt. Private historical FRC for members only | 11–14, 18, 20. Offline or RPC failure shows unavailable. Ledger remounts per user | A B H R. Legacy link hidden. Keep information, hold private launch |
| Referrals, awards and mail | No signup attribution by UI, link action, approved qualification, prize or redemption | 11–14, 18, 20. Enabled programmes and prizes fail migration. Worker and delivery credentials must stay off | B D R Q. Old campaign tests simulate earlier rules. Keep disabled |
| /discover, club follows | Guest local list. Account follows require VITE_ACCOUNT_FOLLOWS | 15. Owner RLS. Offline account writes unavailable, guest state separate. A flag alone cannot revoke SQL access | H A B D. Keyboard search, shared-device privacy. Enable guest, keep sync off |
| /predictor/league with club or player query | Same public club list for both. Cached table, form and player data from Netlify league | Server-only FOOTBALL_DATA_TOKEN and rights. In-memory data up to 24 hours plus browser 60s and CDN 900s. Failure falls back to clubs and unavailable messaging | L H. No verified player deep link or live entitlement. Check long rows and freshness on tab resume. Hide unsupported statistics |
| /pools and /circle | Offside for both. Dormant friend, invite, inbox and pool components | 15–17. pool_action and circle revoked for API users. Old PWA allowlist entries only load shell | H D R. Private discovery, moderation, transfer and deletion risks. Keep hidden and prohibited |
| /games/football-iq | Six local questions for either role. No leaderboard | No database. Local records keyed by user or guest. Device clear loses progress | H U. Review question announcements and focus. Preview unranked |
| /games/squad-builder | Local fictional squad puzzle for either role | No backend. Local history only, no account migration | H V. Check disabled choices and contrast. Preview unranked |
| /games/crossbar-challenge | Local shot power simulation for both | No backend. Recent device results, storage can fail | H. Keyboard range and low-frame-rate phone still pending. Preview unranked |
| /games/break-the-press/:mode? | Guest training and learning, account records and daily eligibility separate | 2–5, Press server function and server-only credentials. Do not promise remote saves or Daily eligibility offline | G U. Motion, pitch targeting and deep mode links need device checks. Preview practice, hold verified ranks |
| /games/pattern-xi | Guest puzzle, hints and records. Account arena and daily integrations | 7–8, Pattern function. Separate local scores and remote ranking failures | X U. Keyboard board and first-time human observation pending. Enable local play, hold ranked claims |
| /games/career-mode-companion | Guest journal stored on device. Members use owner-specific career_saves | 6 and optional companion function. Failed reads and writes show error. No assumption of remote assistant availability | C U. Sensitive free text and mobile forms. Preview local only, hold cloud |
| Install and offline across allowed routes | Same app shell, personal data depends on current session. Local drafts persist | HTTPS, correct service worker scope, Netlify fallback. Assets precached, no runtime API cache. Block offline submission. Cache isolation does not clear local storage | P H. Real install, eviction, update and account-switch checks pending. Preview |
| /rules-privacy and community | Static public copy for all, no backend | Cached shell may retain older terms until update. Links must survive direct launch | H A V. Check reading order, operator contact, retention and legal review. Keep visible as draft guidance |
| Voices and future Career | No active route for either role | Planning documents only. No contributors, publication, multiplayer or voice infrastructure assumed | Source inventory only. Keep out of GW20 |

## Data and operational findings

The local schedule contains 380 unique IDs and 38 round_start groups. Filtering kickoff_at from 2027-01-05 produced 190 scheduled rows in 19 groups of ten. This is a snapshot check only. scripts/season.mjs parses a published page. Never use dates to infer original gameweeks. With an authorised export, run node scripts/verify-season.mjs <export-file> <prior-reviewed-file> in private storage. Review the entire 380-match output locally, including PL code, season dates, stable provider IDs, home and away club IDs and codes, original matchday, status, UTC kickoff, postponements, final scores and prior mappings. Independently reconcile numeric competition and season identity, ten matches per GW20–38, 20 teams per round, provider rights, quota, attribution, caching, player data and commercial redistribution. No licensed export or permission evidence was supplied.

A successful nonempty fixture query marks schedule retrieval verified. That flag does not certify completeness, provider licence or original rounds. The database separately checks mapping, eligibility and a recorded manifest before opening. The reviewer still has to authenticate evidence. Check competition entries for early-lock overrides. Server fixture locks and clock_timestamp decide admission. Rescheduling does not automatically promote a prior practice pick. Late results, duplicate settlements, race conditions and user privacy require [rehearsal](STAGING_MIGRATION_REHEARSAL.md).

## Scope, dependencies and device risks

The PR adds companion, social, referral, provider and beta surfaces beyond essential Predictor work. Keep unpublished scope dormant. Preserve migrations and historical records. Review removal of unreachable Pools and Circle UI, unused referral client contracts, obsolete navigation allowlist entries and inactive mail tooling separately. The underscore checklists, limitations and community files are authoritative. Hyphenated files preserve links or dated history. Older security and pilot notes describe pre-hold behaviour. The latest [launch checklist](LAUNCH_CHECKLIST.md) controls. No package manifest or lockfile changes in the intake diff. VITE_AD_PREVIEW is development-only. Never expose service credentials through Vite.

npm.cmd audit --json reported four moderate package findings. npm.cmd ls glob minimatch workbox-build traced the build chain. No dependency changes applied. The exposure assessment assumes tracked build patterns and trusted build inputs. Reassess before allowing external patterns or untrusted filesystem inputs.

| Dependency | Finding and exposure | Remediation and regression checks |
| --- | --- | --- |
| glob 11.1.0 transitive | GHSA-3g3m-2fjr-6pw4 cancellation may allow continued traversal. Build resource risk | Seek compatible patched Workbox dependency, verify glob output and interrupted builds |
| minimatch 10.2.6 transitive under glob | GHSA-g3hv-75wg-m249 pattern amplification and GHSA-c859-jr93-m5j4 escape mismatch. No player-controlled Workbox patterns identified | Verify fixed version outside reported range with parent constraints, compare exclusions and precache |
| workbox-build 7.4.1 transitive | Inherits glob finding while generating service worker | Test compatible plugin and builder pair in isolation, rerun cache and offline suite |
| vite-plugin-pwa 2.0.0 direct | Inherits builder risk. Audit suggests 1.1.0, a major downgrade | No blind downgrade. Verify Vite compatibility, icons, registration, safe activation, navigation and rollback first |

Production-mode local build main JS 708.63 kB minified, 197.52 kB gzip. Pattern chunk 25.09 kB, main CSS 42.72 kB. Guest build main JS 708.56 kB, 29 precached entries totalling 2653.96 KiB. Investigate route-level loading for Career, Press and League before touching shared session code. Measure first navigation, failure fallback and offline chunk availability. Splitting alone may leave precache download unchanged.

On a low-memory Android phone in Kenya, record model, Chrome version, data saver, storage and real or throttled network. Test cold load and transfer cost, install over HTTPS, icon and standalone navigation, deep links, large text, TalkBack, switch apps under memory pressure, reconnect after kickoff, deny stale drafts, verify local time, simulate eviction and upgrade with an unsent draft. Check logout and second-user privacy after restart. Also test iPhone Share installation. No physical phone or full accessibility certification. Unsupported paths include real email callbacks, revoked sessions, physical install, real provider league deep links, full keyboard-only game completion and hosted competition.

## Intake path inventory

### Documentation (26)

- `README.md`
- `docs/COMMUNITY-GUIDELINES.md`
- `docs/COMMUNITY_GUIDELINES.md`
- `docs/COMPANION.md`
- `docs/COMPETITION_RULES.md`
- `docs/DATA_PROVIDER_AND_FIXTURE_POLICY.md`
- `docs/FOOTBALL_FAN_RESEARCH.md`
- `docs/INCIDENT_AND_DELETION.md`
- `docs/KNOWN-LIMITATIONS.md`
- `docs/KNOWN_LIMITATIONS.md`
- `docs/LAUNCH-ANNOUNCEMENT.md`
- `docs/LAUNCH-CHECKLIST.md`
- `docs/LAUNCH_CHECKLIST.md`
- `docs/LEGAL_COMPLIANCE_GAP_REPORT.md`
- `docs/PREDICTION_SCORING_RULES.md`
- `docs/PREDICTOR-2026.md`
- `docs/PRIVACY_NOTICE.md`
- `docs/PRODUCT_EXPERIENCE_ROADMAP.md`
- `docs/PRODUCT_RULES_GW20.md`
- `docs/REFERRAL_PROGRAMME.md`
- `docs/REFORGED_REWARDS_FRC.md`
- `docs/REFORGED_VOICES_PILOT.md`
- `docs/RELEASE_2026-12-30.md`
- `docs/SECURITY_AUDIT.md`
- `docs/TERMS_OF_SERVICE.md`
- `docs/UX_AUDIT.md`

### Build and PWA (2)

- `index.html`
- `vite.config.ts`

### Provider, imports and operations (6)

- `netlify/functions/league.mjs`
- `scripts/reward-mail.mjs`
- `scripts/season.mjs`
- `scripts/verify-season.mjs`
- `src/clubs.json`
- `src/schedule.json`

### Identity and client contracts (3)

- `src/Account.tsx`
- `src/lib/database.ts`
- `src/session.tsx`

### UI and features (23)

- `src/App.tsx`
- `src/Circle.tsx`
- `src/Community.tsx`
- `src/Competition.tsx`
- `src/Fixture.tsx`
- `src/Following.tsx`
- `src/Football.tsx`
- `src/League.tsx`
- `src/MatchCentre.tsx`
- `src/Matchday.tsx`
- `src/Platform.tsx`
- `src/Pools.tsx`
- `src/PracticeRound.tsx`
- `src/Rewards.tsx`
- `src/RulesPrivacy.tsx`
- `src/companion.css`
- `src/competition.css`
- `src/matches.tsx`
- `src/practice.css`
- `src/practice.ts`
- `src/predictor.css`
- `src/predictor.ts`
- `src/styles.css`

### Database (11)

- `supabase/migrations/20261229000100_consensus.sql`
- `supabase/migrations/20261229000200_loyalty.sql`
- `supabase/migrations/20261229000300_history.sql`
- `supabase/migrations/20261229000400_recognition.sql`
- `supabase/migrations/20261229000500_companion.sql`
- `supabase/migrations/20261229000600_circle.sql`
- `supabase/migrations/20261229000700_launch_restrictions.sql`
- `supabase/migrations/20261229000800_second_half.sql`
- `supabase/migrations/20261229000900_goal_credit.sql`
- `supabase/migrations/20261230000100_checked_pick.sql`
- `supabase/migrations/20261230000200_release_controls.sql`

### Tests (15)

- `tests/account-browser.mjs`
- `tests/fan-performance.mjs`
- `tests/home.mjs`
- `tests/league.mjs`
- `tests/practice.mjs`
- `tests/predictor-browser.mjs`
- `tests/predictor.mjs`
- `tests/pwa.mjs`
- `tests/release-db.mjs`
- `tests/release-docs.mjs`
- `tests/scoring.mjs`
- `tests/second-half.mjs`
- `tests/supabase.mjs`
- `tests/timezone-browser.mjs`
- `tests/verify-season.mjs`

## Intake commit inventory in chronological order

- f60c87f Expand the Premier League schedule and validate club pairings
- 916d575 Add server-side league data and club form with unavailable states
- e3cb443 Lock predictions and publish private aggregates at the configured deadline
- df41160 Require verified participation across distinct UTC days for referral credits
- b5b7c94 Preserve deadline snapshots and enforce reward review and ledger controls
- 7ab8a26 Promote Reforged Network and publish Predictor rules and privacy guidance
- 993926d Check mobile navigation, invitation sharing and account saves
- 45f9442 Document release configuration, owner approvals and unresolved scoring
- 0f1ffe1 Add owner-only follows and invite-based pool standings with membership tests
- 47496b6 Personalise Home and connect football discovery, match pages and private pools
- d06a2f1 Check following across reloads and document companion rollout boundaries
- 1690bf9 Restrict friend requests and weekly challenges to verified account sessions
- 2309547 Connect private season recaps, opt-in inbox and friend controls
- f7ed857 Connect club schedules, scorer profiles and exact-handle discovery
- 6e0e0bb Define and test original quiz, squad and timing practice rules
- c13c7ce Make three offline practice betas playable from the catalogue and search
- b123647 Exercise full practice rounds and document local score boundaries
- 9d8fb13 Explain companion visibility and verify failed follows preserve guest choices
- cd2b922 Restrict pool and social RPCs and test client permission boundaries
- ec8e7c0 Withhold unverified account, social and referral features from launch
- c4d75c4 Clarify scoring, privacy, public bug reporting and social previews
- 165435c Record release gates, incident recovery and organic launch drafts
- 9c2bcce Validate licensed season exports against stable fixture and original round identities
- 0bdc11e Separate competitive entries and freeze reviewed GW20–38 standings with private FRC and referral gates
- 8e7a90f Lead with upcoming fixtures and distinguish practice from verified second-half standings
- 889f863 Connect private rewards, opt-in referral creation and Reforger profile settings
- 890935d Draft competition, reward and referral rules and document provider verification
- fb64ed9 Document Kenyan legal questions, privacy drafts and incident procedures
- bf3b019 Record security findings and remaining production gates
- e437d57 Version one-sided goal credit and verify every score combination
- 6e38a8b Explain settled picks and add accessible score controls and freshness indicators
- 079c7c2 Personalise matchday and measure lightweight navigation
- 05de381 Document fan research, product priorities and the unpublished Voices pilot
- 9b82f05 fix(predictor): reject saves when kickoff or competition eligibility changes
- 7be6875 test(auth): cover account validation, follow persistence and logout privacy
- ee52f34 test(timezone): follow the same kickoff across mixed matchdays
- 6059cc4 fix(fixtures): open the next editable match in a partially played round
- 8a326e3 test(release): rehearse fresh permissions, referral limits and competition ties
- 25f1943 docs(roadmap): keep Career and Voices as planning-only initiatives
- 69141e0 docs(release): align GW20 rules, migration gates and QA record
- 5e83e69 test(scoring): distinguish reversed scores from matching home goals
- 977987b fix(competition): bind opening approval to reviewed fixtures and restrict operator access
- 90188f3 fix(rewards): keep referral actions and proposed terms off public screens
- 6a18de8 docs(release): consolidate launch guidance and mark reward terms unapproved
