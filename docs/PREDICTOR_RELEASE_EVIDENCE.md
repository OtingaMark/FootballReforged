# Predictor release evidence • HOLD

This supplements the [launch checklist](LAUNCH_CHECKLIST.md) and [feature matrix](FULL_RELEASE_FEATURE_AUDIT.md). The first three changes in this pass are d869c01 (save labels and recovery notice), 640b3c2 (request and browser boundaries) and 72219c5 (inactive referral proposal). No scoring, migration or production configuration change.

## Read-only deployment review

Netlify getSite reported ready production 0f282c9547e722d95b55e2f71dd81d022d24ac3e. listSiteDeploys showed PR 1 moving from 91c28a21cc105ccfbbd9ecf4840b496d452c2782 to ready 72219c5a9d67953ff56cafa6d6e8e9840bbee674. The latter is the tested application revision before this evidence update. Verify the latest preview separately. GitHub marked deploy preview, header rules and redirect rules successful. No production release or post-deploy tests.

Netlify getEnvVars returned zero visible entries with the site and production-context filter and also with the site filter alone. This is insufficient to certify effective build settings, shared variables or environment separation. Local VITE_SUPABASE_URL matches the expected production reference, and VITE_SUPABASE_PUBLISHABLE_KEY is present locally. Local predictor and account-follow flags were absent from .env.local. Verify the actual build context, both public variables, VITE_PREDICTOR_ENABLED and VITE_ACCOUNT_FOLLOWS before release. Verify server-only SUPABASE_SERVICE_ROLE_KEY and FOOTBALL_DATA_TOKEN where required. Never copy production variables to staging.

## Threat model and regression evidence

Protect identities, private picks, eligibility, UTC times, published standings, legacy awards and operational secrets. Treat browsers, pasted IDs, device clocks and provider responses as untrusted. The release depends on trusted imports, hosted API permissions, verified session identity and independently approved operators. Severity below describes potential impact and remaining assurance gaps. No confirmed critical issue in these checks is not a security certification.

| Severity and surface | Evidence, correction and remaining risk |
| --- | --- |
| High gate • Auth and session boundary | Real Auth remains untested. Intercepted signup, error handling, reload and logout balance removal passed. Back navigation across logout, other tabs, revoked sessions and live CDN isolation remain pending. Recovery is outside this release. The UI now says so. Require a monitored private support channel, identity checks and an authorised support operator before launch. Never handle account recovery through public issues |
| High gate • ownership and private data | Local anonymous and member role denials cover private RPCs, profile and follow ownership, another member’s picks, restricted pool/social access, rewards, operator transitions and ledger writes. The suites use simulated JWT subjects. Full ordinary-client CRUD, report isolation, role inheritance, storage, service powers and direct import/settlement denial on a restored project remain unverified. See [read-only inventory](HOSTED_DATABASE_VERIFICATION_RUNBOOK.md) |
| High gate • prediction integrity | Synthetic UTC locks, zone changes, bounds, eligibility rollback, point edits denied, corrected finals, replayed settlement, tie ordering and frozen standings passed. Repeated pre-lock edits may replace a pick. Exactly-once request processing and independent simultaneous writers remain unproved. Verify activity timestamps, duplicate requests, stale edits and settlement races in [rehearsal](STAGING_MIGRATION_REHEARSAL.md) |
| High gate • partial deployment | A synthetic extra operator grant made migration 20 fail. Rollback removed its earlier hold constraint and retry preserved the synthetic account. No hosted migration ledger, encrypted restore or real staging rehearsal. Never expose intermediate grants |
| Medium • request resources | Press, Pattern and Companion previously buffered bodies before length checks. Shared reader now counts bytes during streaming and rejects malformed/non-object JSON. League allows GET only. Local boundary tests passed. No load test. Platform buffering, bot controls and distributed throttling remain unverified |
| Medium • browser and rendering | Netlify policy restricts scripts, frames, base, forms, permissions, referrer and MIME handling. Local guest routes passed under CSP. Inline styles remain for current UI. Verify actual HTTPS headers, allowed connections, authenticated callbacks and installed app. React text rendering and known fixture navigation reviewed. No active injection, redirect, SSRF or adversarial hosted testing. Review provider content, redirects and account-controlled text on staging |
| Medium • cache and persistence | Private function responses use private, no-store. League serves public data only. PWA assets, offline drafts and safe update tests passed. No proof of multi-user CDN behaviour. Stored drafts can remain on a shared device. Confirm logout and expiry isolation without merging guest data |
| Medium • build chain | npm audit reported four moderate package findings in glob, minimatch, workbox-build and vite-plugin-pwa, zero high or critical. See feature audit for remediation. No forced downgrade. Limited local Git history and built text pattern check found no matching secret markers. This excludes neither other formats nor external logs |
| Low • misleading controls | Guest and account practice, competitive resubmission, offline, unavailable and closed labels now differ. The footer no longer promises league entry. Confirmation of practice never implies competitive entry. A fixture still needs updated server verification before competition |

## Operations and remaining acceptance

- Configure provider-backed Auth limits, signup bot controls and validated redirect allowlists on the approved staging project. Review existing prediction velocity checks, per-instance Companion limits and Pattern throttling. Verify per-account and network quotas for follows, expensive functions and invitations before exposure. Local discovery search does not need a public search endpoint. Keep pools, Circle and referrals off. Review CORS and cookie/CSRF policy if introducing ambient authentication. Current game functions use bearer authentication for writes.
- Assign an operator to monitor aggregate authentication failures, rejected/late picks, settlement drift, provider errors, rate-limit responses, unusual access and worker failures. Avoid request bodies, tokens, emails and callback links. On exposure contain affected writes, preserve restricted evidence, obtain approval to rotate affected credentials, update trusted consumers and verify old access is revoked. Follow [incident procedure](INCIDENT_AND_DELETION.md). Rehearse a known-compatible frontend rollback separately from forward-only database repair.
- No approved provider export or rights evidence was available. Synthetic imports and status tests cover rescheduling, postponed, abandoned, cancelled and invalid results. Verify all 190 original rounds and identities against licensed data. Neither the local schedule nor a successful fetch proves authorisation. Require owner signoff and keep competition scheduled. No claims, credits, prizes or programme activation.
- No approved test Supabase target, physical device, production-like restore or independent database sessions were available. The [Auth runbook](AUTHENTICATION_VERIFICATION_RUNBOOK.md) and [staging matrix](STAGING_MIGRATION_REHEARSAL.md) remain open. Post-deployment smoke tests are deferred.

## Local commands passed

- npm.cmd test, node tests/predictor.mjs, node tests/verify-season.mjs, node tests/league.mjs
- node tests/supabase.mjs, node tests/release-db.mjs, node tests/audit-queries.mjs (PGlite only)
- node tests/account-browser.mjs, node tests/predictor-browser.mjs, node tests/timezone-browser.mjs (intercepted Edge requests)
- node_modules/.bin/tsc.cmd -b, npm.cmd run build (guest configuration, large-chunk warning)
- node tests/pwa.mjs, node tests/home.mjs (local guest build, six responsive widths, home also rerun with the Netlify CSP in Vite preview)
- node tests/release-boundaries.mjs, node tests/release-docs.mjs

See [inactive referral design](REFERRAL_CLAIM_DESIGN.md) for proposed acceptance tests. No random draw, entitlement or cohort service exists to exercise.
