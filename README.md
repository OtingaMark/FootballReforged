# Football Reforged

Watch. Predict. Compete. Reforge.

[Scoring rules](docs/PREDICTION_SCORING_RULES.md) · [Product roadmap](docs/PRODUCT_EXPERIENCE_ROADMAP.md) · [Voices pilot plan](docs/REFORGED_VOICES_PILOT.md)

## Latest game updates

Open `/games/break-the-press/learn` for the six Training Ground lessons. Apply `004_press_learning.sql` and `005_press_reveals.sql` after 003. Confirming a Daily Press solution makes that day practice-only and removes the member's ranked result. Guest restrictions rely on local storage.

The pass resolver follows [IFAB Law 11](https://www.theifab.com/laws/latest/offside/). Player centres approximate playable body parts. Blue attacks up the board. The engine snapshots the ball, receiver and actual second-last opponent on release. A completed reception beyond both in the attacking half ends the attack with the usual 50-point loss. An intercepted or overhit pass never reaches that receiver. Replay reconstructs the same snapshot. Two deep players hold their positions behind the pressing unit, so historical routes and point totals can change. Release client and verifier together. Direct restarts, deflections, saves and interference have rule tests but no separate animated events or free-kick placement in this puzzle.

## Career Mode Companion

Choose a game edition, club and career type. The club search offers a starter list with editable country and league suggestions. Custom names work too. Under Dashboard → Squad & tactics, start each line with a position code such as RB or CM. Refresh the roster when players leave. Career History records fees independently. Treat Budget as the funds available today.

The Career Assistant defaults to local rules and calculations. Online AI and club research are explicit choices. AI receives transfer totals and up to three recent exchanges alongside the settings and journal context described below. Conversations clear on leaving the assistant. Challenge completion is self-reported. Check objectives against your own restrictions and adjust before accepting. These tools never read or change a game file.

Open `/games/career-mode-companion`. Apply `006_career.sql` after 005 for account saves. Guest careers stay in browser storage and do not migrate automatically. Member saves require connectivity and use owner-scoped Supabase rows with a 500 KB limit per save. Concurrent edits are last-write-wins. Use one currency and enter seasons chronologically. Realism checks use your declared fit and limits. Verify free-text restrictions yourself before accepting an objective.

### Optional server adapters

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for authentication. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. Configure each approved HTTPS adapter separately with `CAREER_ASSISTANT_URL` and `CAREER_ASSISTANT_KEY`, `CAREER_RESEARCH_URL` and `CAREER_RESEARCH_KEY`, or `CAREER_IMAGE_URL` and `CAREER_IMAGE_KEY`. No vendor is bundled. Plain Vite supports the local tools. Use Netlify Functions to test live integrations.

Adapters receive authenticated JSON POSTs with a provider bearer key. Research receives club, country and question. Assistant receives the question, settings without manager name and up to 12 recent entries. Require the adapter to explain tradeoffs, offer alternatives, respect restrictions, ask for missing edition details and separate facts from advice. Image receives a data URL only after submission. Extract text into editable notes and confirm before saving. Use approved retention terms and exclude personal information from free text and screenshots.

Return one claim type per response as JSON with text, label and sources. Labels are Historical fact, Current fact, Estimate, Game assumption or Creative suggestion. Sources contain HTTPS url and optional ISO date. Facts and research require citations. The UI flags undated or older sources. Retrieval dates do not establish accuracy. The built-in archive covers only Liverpool and Everton. Calls time out after 12 seconds. The five requests per member per minute limit applies per warm function instance. Add a shared gateway quota before enabling billable usage.

### Verification

Run `npm test`, `npm run build` and `npm run test:pwa`. With Vite on port 5173 run `npm run test:career`, `npm run test:learning`, `npm run test:game`, `node tests/home.mjs` and `node tests/platform.mjs`. For independent testing, compare two clubs across reloads, edit a season fee, check totals, reproduce a challenge by seed and test ownership across two accounts. In staging verify provider citations and confirm that cancelling an extracted draft leaves the journal unchanged.

An independent portfolio project by Mark Otinga. The React application uses React Router, TypeScript, Vite, Tailwind CSS, Barlow Condensed and DM Sans.

## Pages

Home lives at `/`. Choose `/games` or `/predictor` for the matchday edition. Predictor links to `/fixtures`, `/results` and `/dashboard`. The separate tables at `/leaderboard` never combine points. Visit `/profile` for settings and activity, and `/login` or `/register` for accounts. Netlify serves the app shell for direct links using the rewrite in `netlify.toml`.

## BREAK THE PRESS

Open `/games/break-the-press`. Training, daily, career and results use the subpaths `/training`, `/daily`, `/career` and `/results`. Tap a blue player to pass. For a run, choose Move, select a blue player and tap inside the circle or use an arrow key. Attack up the pitch. Different shapes change the defender response. Retry preserves the seed. The game uses Rajdhani and Inter, both served locally.

Practices, the last 30 attempts, sound preference and badges live in browser storage separately for guests and each account. With Supabase configured, signed-in training and career bests sync on new online bests. Offline attempts remain local. Private practice records do not confer ranked points.

Apply migrations in numeric order. `002_daily_press.sql` adds the official daily table and service-only score function. `003_press_practice.sql` adds owner-only practice bests. To enable ranking, configure the Netlify function with the project URL and a server-only `SUPABASE_SERVICE_ROLE_KEY`. Never prefix that credential with VITE or place it in client code. The function derives the date in UTC, verifies the member token and replays the supplied actions. Only the higher verified score is retained. Vite without Netlify runs unranked practice.

With the dev server running, run `npm run test:game` and `node tests/home.mjs`. Run `node tests/platform.mjs` for development-only ad layout checks on port 5196. Set `VITE_AD_PREVIEW=true` in development to see the reserved slots. Production loads no provider. Any future adapter needs explicit consent and receives only a placement ID.

See the [independent playtest sheet](docs/BREAK_THE_PRESS_PLAYTEST.md) and [football companion inventory](docs/COMPANION.md). Football IQ, Squad Builder and Crossbar Challenge are local practice betas. Run `node tests/practice.mjs` to check scoring.

## Local development

Use Node 24 and run `npm ci` followed by `npm run dev`. The homepage works without credentials. With the server on localhost port 5173 and Microsoft Edge installed, run `node tests/home.mjs` to check navigation, score drafts and standings at six viewport widths.

Run `npm run build` to type-check and generate the Netlify output in `dist`.

## Install Football Reforged

Publish the production build at the root of an HTTPS origin. Keep Netlify's SPA rewrite and serve the generated worker, manifest, icons and connection probe as static files. Use `npm run preview` on localhost for development checks. The Vite dev server does not install a worker. Plain HTTP over a LAN address does not provide the secure context required on a phone.

- Android Chrome — open Profile, choose **Install Football Reforged** when offered and confirm. The browser menu may also offer **Install app** or **Add to Home screen**.
- iPhone — in Safari, tap **Share**, then **Add to Home Screen**. Enable **Open as Web App** if available and tap **Add**.

The service worker caches the application shell and published schedule snapshot. Offline picks remain drafts on the device and never enter a submission queue. Member history requires connectivity.

Run `npm run icons` to regenerate launch icons from the original mascot. After a production build, run `npm run test:pwa` with Edge installed. The test uses a temporary profile on loopback port 5198 and simulates installation events, server loss, network recovery and a worker update. Verify native launcher appearance, browser consent and iOS safe areas separately on physical devices.

## Premier League Predictor

See [Predictor release and operator checklist](docs/PREDICTOR-2026.md). Reforged Network lives at `/network` and Rules & Privacy at `/rules-privacy`. The current scoring implementation below awaits owner confirmation.

The [Premier League schedule](https://www.premierleague.com/en/news/4675097/all-380-fixtures-for-season-2026-27) supplies the 380-fixture 2026/27 snapshot in src/schedule.json. Recheck before release. The snapshot is finite and includes no live results. Guest drafts and unranked picks use local storage keyed by fixture identity. Local device time cannot establish competitive eligibility. Enter 0–20 per team. Exact scores earn 5, otherwise equal goal difference earns 3, otherwise correct outcome earns 2, otherwise matching either team’s goals earns 1 (zero included). All other picks earn zero.

For reviewed fixture updates, run `node scripts/predictor-import.mjs path/to/verified.json` and review the generated SQL separately. Follow the snapshot schema with explicit offset timestamps, stable IDs, original round dates and verified finals only. Check affected row counts. The importer skips identity mismatches and protects existing non-scheduled fixtures from stale snapshots. Review reinstatements manually. No automated provider ingestion is configured.

After approval only, follow docs/SUPABASE.md for prerequisites. For a database already through 20261228000100, the incremental command is `psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261228000200_predictor.sql` using an authenticated, verified target. Do not apply unrelated pending migrations without separate approval. Check the fixture import and member permissions before enabling VITE_PREDICTOR_ENABLED=true with both Supabase public variables. This enables schedule refresh from the central fixtures table, server-locked account saves and top 50 plus own rank. Future updates require a trusted fixture writer. Rebuild after configuration changes.

Run `node tests/predictor.mjs`, `node tests/supabase.mjs` and `node tests/predictor-browser.mjs` alongside the app tests. Browser API fixtures and isolated PostgreSQL do not validate hosted settings.

## Fixture times and database setup

For a new Supabase project, run `supabase/schema.sql` once, then apply the migrations starting with `supabase/migrations/001_fixture_time.sql`. Existing starter databases only need outstanding migrations. Reconcile predictions referencing missing fixtures first. The first migration makes profile reads owner-only to protect timezone preferences. Public rankings should expose only public fields.

Use `kickoffUTC("2026-07-01T18:30", "Africa/Nairobi")` from `src/lib/time.ts` to obtain `2026-07-01T15:30:00Z` before inserting into `fixtures.kickoff_at`. Supply a verified instant for ambiguous or nonexistent local times. PostgreSQL compares the stored instant to its clock when accepting predictions. Insert with member and fixture IDs and both scores, then edit only score columns. Display formatting and countdowns are independent of database enforcement.

Guests store a choice locally. Signed-in members read and update their own profile. With no preference the app uses Nairobi until the visitor chooses a zone. All existing fixture views share one preference. Use the same formatter for future member dashboards and notifications.

Run `npm test` for DST, countdown and embedded PostgreSQL checks. Run `npm run test:timezone` with Edge installed for a browser test that starts Vite on port 5197 and intercepts Supabase requests with test responses.

Password recovery and automated live fixture ingestion remain future work.

## Artwork

Original Football Reforged mascot supplied by the project owner. [Stadium photograph on Unsplash](https://images.unsplash.com/photo-1522778119026-d647f0596c20).

See [Supabase setup and private record sync](docs/SUPABASE.md).
