# Football Reforged

Watch. Predict. Compete. Reforge.

An independent portfolio project by Mark Otinga. The React application uses React Router, TypeScript, Vite, Tailwind CSS, Barlow Condensed and DM Sans.

## Pages

Home lives at `/`. Choose `/games` or `/predictor` for the matchday edition. Predictor links to `/fixtures`, `/results` and `/dashboard`. The separate tables at `/leaderboard` never combine points. Visit `/profile` for settings and activity, and `/login` or `/register` for accounts. Netlify serves the app shell for direct links using the rewrite in `netlify.toml`.

## BREAK THE PRESS

Open `/games/break-the-press`. Training, daily, career and results use the subpaths `/training`, `/daily`, `/career` and `/results`. Tap a blue player to pass. For a run, choose Move, select a blue player and tap inside the circle or use an arrow key. Attack up the pitch. Different shapes change the defender response. Retry preserves the seed. The game uses Rajdhani and Inter, both served locally.

Practices, the last 30 attempts, sound preference and badges live in browser storage separately for guests and each account. With Supabase configured, signed-in training and career bests sync on new online bests. Offline attempts remain local. Private practice records do not confer ranked points.

Apply migrations in numeric order. `002_daily_press.sql` adds the official daily table and service-only score function. `003_press_practice.sql` adds owner-only practice bests. To enable ranking, configure the Netlify function with the project URL and a server-only `SUPABASE_SERVICE_ROLE_KEY`. Never prefix that credential with VITE or place it in client code. The function derives the date in UTC, verifies the member token and replays the supplied actions. Only the higher verified score is retained. Vite without Netlify runs unranked practice.

With the dev server running, run `npm run test:game` and `node tests/home.mjs`. Run `node tests/platform.mjs` for development-only ad layout checks on port 5196. Set `VITE_AD_PREVIEW=true` in development to see the reserved slots. Production loads no provider. Any future adapter needs explicit consent and receives only a placement ID.

See the [independent playtest sheet](docs/BREAK_THE_PRESS_PLAYTEST.md). The other three catalogue entries are coming soon. Wait for human feedback and approval before starting Football IQ.

## Local development

Use Node 24 and run `npm ci` followed by `npm run dev`. The homepage works without credentials. With the server on localhost port 5173 and Microsoft Edge installed, run `node tests/home.mjs` to check navigation, score drafts and standings at five viewport widths.

Run `npm run build` to type-check and generate the Netlify output in `dist`.

## Install Football Reforged

Publish the production build at the root of an HTTPS origin. Keep Netlify's SPA rewrite and serve the generated worker, manifest, icons and connection probe as static files. Use `npm run preview` on localhost for development checks. The Vite dev server does not install a worker. Plain HTTP over a LAN address does not provide the secure context required on a phone.

- Android Chrome — open Profile, choose **Install Football Reforged** when offered and confirm. The browser menu may also offer **Install app** or **Add to Home screen**.
- iPhone — in Safari, tap **Share**, then **Add to Home Screen**. Enable **Open as Web App** if available and tap **Add**.

After the first successful worker installation, all 15 routes can open offline. The worker precaches build assets only. Demo matches, scores and standings are illustrative. Offline prediction drafts stay in the tab and never enter a background submission queue. Member prediction history needs a connection. Accept the update banner when ready to reload. Session storage keeps drafts for the same fixture in the current tab when available.

Run `npm run icons` to regenerate launch icons from the original mascot. After a production build, run `npm run test:pwa` with Edge installed. The test uses a temporary profile on loopback port 5198 and simulates installation events, server loss, network recovery and a worker update. Verify native launcher appearance, browser consent and iOS safe areas separately on physical devices.

## Demo boundaries

The demo schedules fictional matches for tomorrow in Nairobi. Visitors can switch display zones in navigation. Picks, results and rankings are illustrative. Drafts survive a refresh in the same tab with session storage enabled. They are associated with a specific demo kickoff. Demo fixtures never write to Supabase. Member history uses the signed-in user's predictions and server-awarded points. No live ranking service is configured.

The starter sign-up and sign-in calls require a Supabase URL and public anonymous key in `.env.local` as shown in `.env.example`. Leave these unset for the offline demo. Never expose privileged keys in Vite.

## Fixture times and database setup

For a new Supabase project, run `supabase/schema.sql` once, then apply the migrations starting with `supabase/migrations/001_fixture_time.sql`. Existing starter databases only need outstanding migrations. Reconcile predictions referencing missing fixtures first. The first migration makes profile reads owner-only to protect timezone preferences. Public rankings should expose only public fields.

Use `kickoffUTC("2026-07-01T18:30", "Africa/Nairobi")` from `src/lib/time.ts` to obtain `2026-07-01T15:30:00Z` before inserting into `fixtures.kickoff_at`. Supply a verified instant for ambiguous or nonexistent local times. PostgreSQL compares the stored instant to its clock when accepting predictions. Insert with member and fixture IDs and both scores, then edit only score columns. Display formatting and countdowns are independent of database enforcement.

Guests store a choice locally. Signed-in members read and update their own profile. With no preference the app uses Nairobi until the visitor chooses a zone. All existing fixture views share one preference. Use the same formatter for future member dashboards and notifications.

Run `npm test` for DST, countdown and embedded PostgreSQL checks. Run `npm run test:timezone` with Edge installed for a browser test that starts Vite on port 5197 and intercepts Supabase requests with test responses.

Password recovery, live fixture ingestion, member prediction submission, scoring and rankings remain future work.

## Artwork

Original Football Reforged mascot supplied by the project owner. [Stadium photograph on Unsplash](https://images.unsplash.com/photo-1522778119026-d647f0596c20).

