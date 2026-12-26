# Football Reforged

A matchday prediction community: browse fixtures as a guest, create an account to submit predictions, save a season history and compete on the leaderboard.

## Brand direction

Keep the existing Football Reforged cartoon mascot as the master brand. The app icon uses the same character, stadium lighting, football and tactics-board cues, simplified for small screens. Core palette: midnight navy, stadium blue and signature red.

## Stack

- React + TypeScript + Vite
- Supabase Auth and Postgres for accounts and saved predictions
- Netlify for hosting

## Run locally

```bash
npm install
npm run dev
```

## Activate accounts and saved predictions

1. Create a Supabase project.
2. Open the SQL Editor and run `supabase/schema.sql`.
3. Copy the Project URL and anon/public key into a local `.env` file using `.env.example`.
4. Restart the dev server.

Never put a Supabase service-role key in the frontend. Only the anon/public key belongs in `VITE_SUPABASE_ANON_KEY`.

## Deploy to Netlify

- Push this repository to GitHub.
- Import the repository in Netlify.
- Build command: `npm run build`
- Publish directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Netlify site environment variables.

## Current build status

This is the first UI foundation. It includes the Football Reforged visual identity, guest fixture browsing, score picker, account modal, Supabase Auth wiring and prediction upsert path. Next milestones:

1. Connect fixture data and real kickoff timestamps.
2. Enforce prediction lock at kickoff on the server/database side.
3. Build profile history and season leaderboard views.
4. Add reliable result ingestion and scoring jobs.
5. Add admin tools for fixtures, corrections and season management.

## Important scoring rule

The proposed scoring rules are not yet implemented. Agree and version the scoring policy before the first live season. Never calculate final points solely in the browser.
