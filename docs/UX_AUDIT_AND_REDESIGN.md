# UX audit and navigation redesign

Date: 31 December 2026

## Scope

This pass keeps the existing Football Reforged visual system, routes and launch
restrictions. It reduces the primary navigation to the user's core football
tasks while retaining direct links for existing bookmarks.

## Findings and corrections

| Priority | Surface | Finding | Correction |
| --- | --- | --- | --- |
| P1 | Global header | Six equal-weight destinations made the prediction journey difficult to scan. | Primary navigation is now Matchday, Fixtures, Leaderboard and Profile. Games and Network are secondary footer destinations. |
| P1 | Dashboard links | “My dashboard” implied a general destination while the screen reports picks and accuracy. | The destination is labelled “My performance”; `/dashboard` and `/predictor/history` remain valid aliases. |
| P1 | Account and practice states | Account-backed, guest and unavailable services could be confused. | Guest drafts, account history and unavailable account services remain explicitly labelled. No unavailable service is presented as competitive persistence. |
| P1 | Rewards and referrals | Referral and prize actions are restricted by launch policy. | Public screens continue to state that referrals, campaigns and prizes are inactive. No activation or coin award was added. |
| P2 | Secondary navigation | Games and Network were competing with the core prediction task. | They remain discoverable in the footer and through their existing direct URLs. |

## Route inventory

The core destinations are `/predictor` (Matchday), `/fixtures`,
`/leaderboard`, and `/profile`. Existing `/results`, `/dashboard`,
`/predictor/history`, `/games`, `/network`, `/discover`, `/match/:id`, and
`/rules-privacy` routes remain available for bookmarks and contextual links.

## Persistence boundaries verified in code

- Guest predictions and guest follows use browser storage and are labelled as
  device-only.
- Competitive prediction history reads from the authenticated Supabase session
  when the service and account flags are available.
- Account follows remain disabled unless `VITE_ACCOUNT_FOLLOWS` is explicitly
  enabled after the required hosted RLS review.
- Rewards, referral creation and prizes remain inactive. A missing or failed
  rewards read is shown as unavailable rather than being replaced with a local
  balance.
- Prediction deadlines continue to use the authoritative UTC fixture time.

## Evidence and remaining work

`tests/home.mjs` exercises the six required viewport widths, route navigation,
back/forward behaviour, guest draft persistence and overflow checks. The
existing account, timezone, PWA and release-boundary tests remain the source of
truth for those areas.

The following still require an approved staging project or owner evidence and
are intentionally not claimed as complete: real two-user Auth/RLS isolation,
hosted migration parity, independent PostgreSQL concurrency, provider rights
for the 190-fixture competition mapping, and server persistence for disabled
follow/reward surfaces.
