# Football Reforged UI redesign and recovery-link audit

## Redesign slice

The Matchday, Fixtures and Results routes now share a compact football page
structure: a competition/gameweek header, three live summary metrics, a single
fixture feed and a restrained sidebar for scoring guidance and competition
status. The competition lock remains visible, but it no longer occupies the
primary page surface. Mobile navigation uses the same primary destinations as
desktop: Matchday, Fixtures, Results, Leaderboard and Profile. Match Centre
remains contextual from a fixture because it needs a selected fixture.

Practice is labelled on every unranked fixture. No unavailable competition,
live-data, reward or referral capability is presented as active.

Evidence screenshots captured locally:

- `artifacts/ui-before-matchday.png` — production page before this redesign.
- `artifacts/ui-after-matchday-desktop.png` — redesigned 1440px page.
- `artifacts/ui-after-matchday-mobile.png` — redesigned 390px page.

## Recovery-link audit

The browser code now sends production recovery requests to the fixed URL
`https://footballreforged.netlify.app/reset-password`. The reset page accepts
the Supabase hash-token flow and exchanges a PKCE `code` before enabling a
password update. Local and preview builds remain origin-scoped for safe
testing.

The reported `localhost:3000` link cannot be proven to originate in this
repository without the actual Supabase email/template and URL-configuration
records. The owner must inspect the generated email's `redirect_to` value and
the Auth URL Configuration. The production Site URL and both production
redirects must be set to the Football Reforged origin; the recovery and
confirmation templates must preserve Supabase's URL variables and must not
contain a hardcoded localhost URL.

The final mailbox click, recovery-session establishment and password update
remain pending until an owner-approved test account/mailbox is available. No
mocked browser test is reported as proof of that hosted flow.
