# Prediction scoring · 29 December 2026

Use the first matching row only. Compare predicted home with actual home, and predicted away with actual away. A zero is a valid goal count. Only integer picks from 0 through 20 are allowed on each side.

| Points | Condition | Example for a 2–1 final |
| --- | --- | --- |
| 5 | Both counts match | 2–1 |
| 3 | Same signed home minus away difference | 1–0 or 3–2 |
| 2 | Same winner or outcome | 2–0 |
| 1 | Home or away count matches | 1–1 or 2–3 |
| 0 | No match | 1–2 |

Non-exact draws earn 3. Three examples in the 30 December brief conflict with the approved hierarchy. A 1–0 pick against 2–1 earns 3 for the same margin. Both 1–0 against 0–1 and 1–2 against 2–1 earn 0. A 0–0 pick against 1–0 earns 1 for away goals. Swapping sides cannot earn team-goal credit.

## Cutover and reconciliation

1. Confirm the hosted migration ledger through 20261229000800, approved backup and restore, role grants and verified fixtures. Rehearse on a restored copy. Check for unresolved corrections, previously finalised fixtures currently reopened, late imports, early overrides and missing status. Hold ambiguous historical rows for owner review.
2. Migration 20261229000900_goal_credit.sql takes a fixture write lock and records the IDs already finished and capture time in private loyalty.legacy_finals. It does not update a pick or recalculate history. The legacy formula stays attached to captured fixtures even on replay. New and unfinished fixtures, including upcoming GW20–38, use public.predictor_points on trusted final settlement. Do not import missing historical finals as new fixtures without a separately reviewed version decision.
3. public.settle_predictor replaces points on result correction, with server kickoff gating. The competition uses stored eligible points, as do private pool totals. Frozen tables remain unchanged. No new FRC source is introduced. For discrepancies compare fixture identity, submission time, rule version, score and stored points privately. Record anonymised counts and proposed deltas. Stop before any historical correction until the owner approves an audited forward adjustment.
4. Rehearse replay and parallel writer scenarios on staging, compare frozen totals and confirm user access restrictions. On incident stop imports, disable account entry and use a reviewed forward fix. Never reset the ledger.

Run node tests/supabase.mjs for prior-version cases, populated upgrade, all 15 examples, three boundaries, every 0–20 combination, replay, lock, role and freeze checks. The browser mirrors the formula only for explanations and local estimates. Account awards always come from the server.
