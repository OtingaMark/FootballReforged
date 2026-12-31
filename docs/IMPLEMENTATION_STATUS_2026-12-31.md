# Remaining development status

Date: 31 December 2026

This report records what is implemented in the repository and what still needs
an isolated staging environment or authorised provider access. It does not treat
local mocks, intercepted browser requests or a successful build as production
evidence.

## Authentication and RLS

The browser uses only the public `sb_publishable_` key and initialises Supabase
Auth independently of application tables. Guest forms remain editable when the
service is unavailable, and account submission is disabled with an explicit
message. Existing account/browser tests cover validation, loading, logout and
provider response handling with intercepted requests.

Real registration, confirmation, refresh restoration, two-user isolation and
effective hosted grants remain unverified. The repository contains the RLS and
release-boundary tests, but no approved staging project was supplied for a real
two-account run. No grants or RLS policies were weakened in this pass.

## Daily Press

Verified Daily Press submissions go through the authenticated Netlify function,
which validates the replay server-side and calls the idempotent `record_press`
RPC. Practice bests use the owner-scoped `press_practice` table when that table
and its policies are available; failures remain labelled as local practice.

The tactical evaluator now accepts a final, clean line-breaking pass to a
playable receiver as a valid alternative outcome on the last allowed action.
The prescribed lesson pattern remains separately visible as a bonus signal.
The new route is covered by `tests/press.mjs`; duplicate and replay protections
remain covered by `tests/press-api.mjs` and the existing function tests.

Real hosted persistence, points restoration on another device and independent
RLS isolation still require staging evidence.

## Club follows

Guest follows are device-local and explicitly labelled. Account follows remain
guarded by `VITE_ACCOUNT_FOLLOWS` until the hosted `follows` table, policies,
effective grants and two-user tests are reviewed. The flag is intentionally not
enabled by this pass, so the UI does not claim account persistence that has not
been verified.

## Prediction integrity and concurrency

Prediction writes continue through `save_checked_pick` with the authoritative
UTC kickoff supplied for consistency checks. Client timezone changes do not
change the deadline. Local tests cover lock and replay boundaries. Independent
PostgreSQL sessions racing the same fixture and Daily Press record have not been
run because no isolated staging database is available.

## Football data provider

The only configured integration found in the repository is the optional
Football-Data.org v4 Netlify function. It requires `FOOTBALL_DATA_TOKEN`,
validates Premier League 2026 standings and returns a no-store/unavailable
response when unconfigured or stale. No token value was inspected or printed.
The repository does not contain authorised evidence for the 190-fixture
competition mapping or provider rights, so those remain release blockers.

## Release evidence

Passed locally:

- `npm.cmd test`
- `npm.cmd run build` including TypeScript and PWA generation
- `node tests/pwa.mjs`
- `node tests/home.mjs` at 320, 360, 390, 768, 1024 and 1440px

There is no configured lint script. Real staging Auth, hosted RLS/grant audit,
independent PostgreSQL concurrency, authorised provider verification and
physical-device accessibility review remain outstanding.
