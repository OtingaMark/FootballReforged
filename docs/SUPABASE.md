# Football Reforged database review

Use one project and the existing Auth session. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in ignored .env.local and restart Vite. Only publishable keys belong in this client. Never include a database password or SUPABASE_SERVICE_ROLE_KEY in the browser, source control or logs.

## Review before enabling hosted access

1. Confirm project identity, backups and migration history with the owner. Obtain explicit approval before any hosted changes. A successful Auth settings request only confirms that the project accepts the client configuration.
2. Rehearse on an isolated database. For an empty project keep API access closed during setup. Run supabase/schema.sql once, then 001 through 007 in order followed by 20261228000100_pattern_private.sql. The baseline is outside migrations and initially allows broad profile reads. For an existing project compare applied SQL first, resolve orphan predictions, review existing display names for email exposure and apply only missing changes.
3. Verify RLS and effective grants including inherited and column grants with anonymous and two authenticated test sessions. Check signup confirmation and permitted redirect URLs. Verify fixture deadlines against database time. Review existing data before exposing any nickname. Keep API access closed on any failure and restore the reviewed backup if necessary.
4. Configure server-only credentials in the function environment for verified rankings. Test authenticated replay, rejected runs, ties and pagination before enabling rankings. Use request limits upstream. A valid replay cannot establish that a human played it.
5. Local checks are npm test, node tests/supabase.mjs, node tests/pattern-pressure.mjs and npm run test:pattern. PostgreSQL tests simulate Auth claims and browser sync tests intercept HTTP. Neither exercises hosted policies or email delivery.

## Data boundaries

The baseline provides profiles, fixtures and predictions. Migration 001 restricts profiles and protects UTC deadlines. Migrations 002 and 005 handle Daily Press, 003 and 004 store practice and learning, 006 stores careers and 007 provides verified Arena scores and paged rankings.

The timestamped migration narrows grants, avoids email-derived default names and indexes foreign keys. pattern_records has one private best per member and challenge. Owner policies allow reads, inserts and improvements. A trigger prevents moving a record or lowering its score. These client-reported values cannot populate public rankings.

Guest records stay on this browser. Signed-in players merge completed academy records, Endless, private Arena bests and the selected or current UTC Daily record by maximum. Partial runs, layout seeds, tutorial settings and older offline Daily records stay local. Local storage is device data and can be inspected by anyone with browser access. Reconnect or retry to reconcile records. Offline Arena play never queues a public submission. Only the explicit server replay path can publish a qualifying run.
