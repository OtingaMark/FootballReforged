# Guest-first public beta

Football Reforged currently opens in guest mode. Visitors can play the local,
unranked mini-games, browse the public fixture schedule and save practice
predictions without creating an account. Device progress is stored locally;
clearing browser data or changing devices can remove progress that has not been
backed up.

## Device backup

Profile & settings includes a versioned JSON export/import tool. The backup
allowlist contains guest `fr.*` progress records only. It never includes
passwords, remembered email addresses, Supabase sessions, access tokens,
private account rows or secrets. Imports are validated, previewed before merge,
reject unsupported versions, malformed records, unknown storage keys and score
values outside the supported range. Existing local records are retained; an
import only adds missing keys and does not overwrite newer local data.

## Account features

Login, registration, rewards, referrals, account leaderboards and cross-device
synchronisation are hidden from the beta navigation. Their existing
implementations remain behind `VITE_GUEST_BETA=false` for a future release.
The beta does not create competition entries, rankings, rewards or referral
claims.

When accounts are reopened, a future **Claim your progress** flow must show the
visitor the local records, request explicit consent, merge them into the
authenticated account without duplication, and retain the original device copy
until the server confirms success. Imported historical records remain personal
unranked history; they cannot become retrospective competition entries or earn
official points because local storage cannot prove the original submission time.
