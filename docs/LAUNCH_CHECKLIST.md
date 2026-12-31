# GW20 release gate · HOLD

This is the authoritative checklist. See [current limitations](KNOWN_LIMITATIONS.md) and [community guidelines](COMMUNITY_GUIDELINES.md).

Review [Predictor release evidence](PREDICTOR_RELEASE_EVIDENCE.md) for deployment records, local security checks and unverified controls. The [referral proposal](REFERRAL_PROGRAMME.md) is inactive and outside this release.

- [ ] **P0 authentication** — Complete [real staging Auth verification](AUTHENTICATION_VERIFICATION_RUNBOOK.md). Intercepted sessions do not clear this gate. Verify confirmation, persistence, expiry, logout, two-user isolation and profile ownership.
- [ ] **P0 database** — Obtain separate scope for [read-only hosted inspection](HOSTED_DATABASE_VERIFICATION_RUNBOOK.md) and [backup, restore and migration rehearsal](STAGING_MIGRATION_REHEARSAL.md). Require redacted evidence of effective roles, successful recovery and independent concurrent sessions.
- [ ] Review all [feature decisions and test limitations](FULL_RELEASE_FEATURE_AUDIT.md). Confirm provider approval, rights and original round mapping. Keep rewards inactive and the segment scheduled.

- [ ] Rehearse 20261230000200_release_controls.sql after checked pick. Stop on an enabled campaign, a configured prize, a state other than scheduled or unexpected operator grants. Never clear these to force installation.
- [ ] Verify the migration owner is the trusted operator. Inspect inherited roles, owner membership, superusers and direct grants on the restored database. API roles have no administrative access. No hosted grant audit has been completed.
- [ ] Independently verify all 190 fixtures against the authorised provider, including identity, UTC kickoff and ten original fixtures per round. Require owner sign-off before recording a decision reference and the exact reviewed opening_manifest.fixtures in loyalty.opening_review. The database compares snapshots, it cannot authenticate provider evidence. Any change before opening requires fresh review. Use only loyalty.advance for transitions. Mapping is frozen after opening.
- [ ] Leave referral creation, campaign activation and champion prizes disabled. Enabling any of these requires separate approved terms and a reviewed migration. Existing private balances remain readable.

Before entering results, review the [scoring cutoff](PREDICTION_SCORING_RULES.md) for 20261229000900_goal_credit.sql after 20261229000800. Confirm the finished-fixture inventory, rehearse concurrent writers and preserve historical awards.

The client also requires 20261230000100_checked_pick.sql after goal credit. This transaction adds an invoker RPC and authenticated execution grant. It neither backfills records nor replaces the lock triggers. Check function absence before applying once. A mismatch rolls back the entire submission. In recovery disable account saves and restore the prior compatible client. Never rerun versioned migrations blindly.

[Prior deployment record](LAUNCH-CHECKLIST.md) remains the baseline. New migration 20261229000800_second_half.sql follows 20261229000700_launch_restrictions.sql. Neither local file presence nor isolated success demonstrates hosted state. No production release or migration in this update.

- [x] Rehearse a populated synthetic upgrade, provider validation and client-denial tests.
- [ ] Confirm project uvfycracuhucnicfmhbe with authenticated operator access. Inventory migration history and policies, preserve an encrypted backup outside Git, restore to isolation, compare row counts and rehearse outstanding versions only. Test production-like privileges, concurrent creation, award replay and account lifecycle.
- [ ] Confirm legal operator, eligibility, privacy, registration and rewards classification in [gap report](LEGAL_COMPLIANCE_GAP_REPORT.md). Leave the champion amount unset. Approve referral rules, dates and legacy code handling. No conversion or cash.
- [ ] Verify licensed provider IDs, fixture mappings, kickoff freshness, final status and reschedules. Resolve early deadline overrides. Confirm identity, anti-fraud, appeals and incident owners. Keep competition scheduled until approved.
- [ ] Review draft PR and all changes before merge. Netlify builds main automatically. Verify production SHA, PWA, mobile, two-account smoke tests and logs. Restore a known good build on incident and use reviewed forward database fixes. Never reset, truncate or destructively downgrade the ledger.
