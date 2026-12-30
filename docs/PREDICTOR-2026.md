# Predictor activation review

## Release review · 29 December 2026

The dedicated Reforged Network route is /network. The old /predictor/rewards URL forwards query and fragment. /rules-privacy is the public notice. The snapshot contains 380 unique pairings and 20 clubs. Server locks and aggregate publication use prediction_deadline when present, otherwise kickoff_at. Review early deadlines whenever kickoff changes. Use the [versioned scoring rules](PREDICTION_SCORING_RULES.md) for new settlements.

The legacy qualification settings are unapproved. Keep creation, campaign jobs and credits disabled. Independently verify Auth throttling and bot prevention.

Owner review is required for controller identity, support and privacy request channels, moderation appeals, dispute handling, age eligibility, retention, international processing, hosting regions, Kenyan data protection review and lawful bases. Verify CSP, allowed origins and production security headers with the hosting owner. No approved contact was found. No marketing or payout activation is authorized.

Local checks include npm test, npm run build, npm run test:pwa, npm run test:timezone and node tests/home.mjs, tests/platform.mjs, tests/predictor.mjs, tests/predictor-browser.mjs, tests/league.mjs and tests/supabase.mjs individually. The repository has no lint script. Browser integration uses intercepted account requests.

## Football data

Use Node 24. The 2026/27 schedule comes from the [Premier League](https://www.premierleague.com/en/news/4675097/all-380-fixtures-for-season-2026-27). Run node scripts/season.mjs only in a review checkout. It replaces the scheduled snapshot and groups ten chronological games per round. Check provisional dates, conditional moves, UK bank holidays and the duplicate October Liverpool v Brighton entry against official match pages before publication. Keep historical IDs and preserve official results. The snapshot supplies no results and must never be used to reset an active feed.

[Football-Data.org coverage](https://www.football-data.org/coverage), [plans](https://www.football-data.org/pricing) and [terms](https://www.football-data.org/about) require operator review for the intended use. Configure FOOTBALL_DATA_TOKEN only in the server function environment. Confirm PL 2026 access, team abbreviations, commercial rights, retention and quota before enabling. Two calls per 15 minutes per warm instance, maximum one-day fallback in that instance. Cold starts may increase calls. Scorer access depends on plan. No crests or player photos licensed. Provider standings are kept in supplied order. Results and verified schedule changes still require the reviewed import path. Do not use the provider table to settle predictions.

## Hosted deployment remains separate

Start with the [GW20 release gates](LAUNCH_CHECKLIST.md) and the [historical cutoff](PREDICTION_SCORING_RULES.md). Review the actual hosted ledger and restored copy first. Include companion, circle, launch restrictions, second half, goal credit, checked pick and release controls in chronological order after recognition. Do not expose intermediate social grants.

Only reviewed Premier League 2026/27 GW20–38 rounds count. Each competitive match locks at its own UTC kickoff. Confirm consensus suppression and the [competition tie-breaks](COMPETITION_RULES.md). Use loyalty.advance for this segment. The legacy full-season freeze is unrelated.

## Programme remains disabled

No programme row or prize amount is seeded. Preserve legacy codes and historical records. The [inactive referral draft](REFERRAL_PROGRAMME.md) proposes closing ordinary creation after 10,000 verified members, with separately approved claim windows only. Existing legacy SQL does not implement this design.

Keep workers, messages, grants and conversion off. No weekly competition awards. Only the verified GW38 champion could qualify after review. Preserve original ledger rows.

Before activation obtain qualified local review for Kenya and every offered territory covering promotion licensing, consumer claims, privacy and retention, tax, fees, identity verification and payment services. Require signed funding and fraud controls, campaign terms, support, dispute and closure terms and secure operator roles. Review [AdSense policies](https://support.google.com/adsense/answer/48182) and [ODPC guidance](https://www.odpc.go.ke/). No ad engagement qualifies. No payout, redemption or transfer path exists.
