# Isolated migration rehearsal • approval required

No hosted connection, backup, restore or real multi-session test has been performed. This plan authorises no change. Use the [read-only inventory](HOSTED_DATABASE_VERIFICATION_RUNBOOK.md) before requesting separate backup, restore, staging or production approval. Record operator, approval reference, environment, UTC time, commit, migration version, expected deltas, observed counts, exceptions and independent reviewer for every boundary.

## Recovery prerequisite

1. Confirm the source ref, region, PostgreSQL major version, provider retention and recovery point with the owner. Obtain a provider-supported restorable backup or an authorised compatible pg_dump custom archive covering schema and data at a consistent snapshot. Include migration history, triggers, RLS, grants, functions and extensions. Inventory roles separately without passwords. Reconcile managed Auth schemas, storage objects versus metadata, external jobs and provider-specific exclusions. A logical dump alone cannot establish full provider recovery.
2. Encrypt before transfer, restrict access to named custodians, separate keys from the archive, store outside Git, sync and public folders. Log size, integrity digest, source, timestamp, version, retention expiry and deletion owner. Verify digest and archive readability before restoring.
3. Explicitly identify a different isolated target. Block outbound traffic, real mail, rewards, cron, webhooks, provider calls, client connections and production credentials. Restore under restricted operator access. Keep any sensitive recovery copy quarantined. Use sanitised or synthetic rows for functional testing. Record restore duration, recovery point and discrepancies. An untested backup fails this gate.
4. Compare migration versions, relation and column definitions, constraints, validated indexes, trigger states, policies, effective privileges, role memberships, view and function definitions, owners, extensions and table counts. Reconcile historical points per fixture and member, ledger totals per member and event, reversals, retained invite codes and referrals, competition state, board, prize and champion inside isolation. Report only aggregate mismatch counts. Require zero unexplained changes.

## Ordered manifest

20 SQL files at 6a18de8. The base supabase/schema.sql is separate. For fresh disposable databases provision matching Auth roles and schemas, then the baseline once. For a populated restored copy compare the actual ledger and definitions first. Never replay the baseline, regenerate history from filenames alone or rerun a completed migration. Compare the sorted list from Get-ChildItem supabase/migrations -Filter *.sql before every run.

1. 001_fixture_time.sql
2. 002_daily_press.sql
3. 003_press_practice.sql
4. 004_press_learning.sql
5. 005_press_reveals.sql
6. 006_career.sql
7. 007_pattern_arena.sql
8. 20261228000100_pattern_private.sql
9. 20261228000200_predictor.sql
10. 20261229000100_consensus.sql
11. 20261229000200_loyalty.sql
12. 20261229000300_history.sql
13. 20261229000400_recognition.sql
14. 20261229000500_companion.sql
15. 20261229000600_circle.sql
16. 20261229000700_launch_restrictions.sql
17. 20261229000800_second_half.sql
18. 20261229000900_goal_credit.sql
19. 20261230000100_checked_pick.sql
20. 20261230000200_release_controls.sql

## Approval-gated staging work only

- Rehearse fresh and populated paths independently with the intended migration role. Restore a pre-boundary checkpoint into a disposable copy for each file. Inspect transaction boundaries and lock duration. Stop once before each file, simulate an interruption inside its transaction on the copy, verify rollback or detect partial nontransactional changes, then restore the checkpoint before testing success. Never mark partial work applied. Keep intermediate API access closed, especially before restrictions at 17.
- Compare the inventory after each version. Require review of existing finals, reopened matches and unresolved corrections before 18. The fixture lock and legacy snapshot protect previous awards. Check 19 rejects stale saves atomically. At 20 test refusal with an enabled campaign, configured prize, wrong runner, extra grants or non-scheduled state. Investigate drift without clearing flags or rewriting records to pass.
- Run node tests/audit-queries.mjs, node tests/release-db.mjs and node tests/supabase.mjs locally. The first two install all 20 on synthetic schemas. The populated suite applies through checked pick (19) and exercises pre-hold behaviour. release-db temporarily simulates future terms only inside disposable PGlite after checking the hold. Neither suite demonstrates a production-like populated upgrade to 20.
- On failure close staging writes, capture redacted evidence, compare the last good checkpoint and rehearse an independently reviewed forward repair. Never reverse ledgers, delete settled picks, edit frozen awards or disable triggers as recovery. Require another restore rehearsal after a material change. Production requires its own reviewed plan and owner approval.

## Two-session PostgreSQL matrix • pending

Use independent backend connections A and B plus a read-only observer. Confirm different backend PIDs, role and isolation settings. Use bounded lock and statement timeouts, synchronise starts, hold A uncommitted while B reaches the contested operation, then commit or abort A. Repeat in reverse order and inspect final state after both complete. Capture transaction times, lock waits, SQLSTATE and aggregate deltas. Retry whole aborted transactions on a fresh fixture. Never use real signups or real awards.

| Race on synthetic copies | Expected evidence |
| --- | --- |
| A holds fixture through UTC kickoff, B submits. Reverse order and repeat with two edits | Server checks time after acquiring lock. Late attempt denied, one member/fixture row, no late activity or points |
| A reschedules or changes eligibility while B saves stale expectations | Checked RPC aborts all effects. Exercise direct writes and save_pick separately. Earlier practice stays excluded without explicit valid resubmission |
| A and B race opening or completion. A edits mapping while B opens | Missing or stale decision fails. No split snapshot, skipped transition, duplicated frozen rows or post-open mapping edit. Inspect deadlocks from segment versus mapping lock order |
| A updates a final while B settles or replays a correction | One deterministic stored total, legacy version retained, frozen table unchanged |
| A and B request links across 49,999 to 50,000 and a later drop | Both denied under release hold. On an isolated synthetic pre-hold fixture only, verify one code at most before cutoff and permanent closure afterwards. Check advisory lock ordering |
| A and B replay champion and run jobs | No event under hold. On disposable historical synthetic fixtures verify at most one event per key, no double posting and no delivery |
| A transfers pool ownership while B removes a synthetic account | API denied under hold. On historical copy check ownership, cascades, preserved accounting and private reports before deletion approval |
| A requests standings as a member outside top 50, B as another member and guest | Only own extra row, no private fields or hidden ranks. Verify aliases, ties and private FRC isolation across changes of session |

Keep competition scheduled and campaigns disabled outside disposable synthetic fixtures. Any unexpected result blocks promotion.
