# Football Reforged release record · 29 December 2026

Historical snapshot only. Use the [authoritative launch checklist](LAUNCH_CHECKLIST.md) for current decisions.

At the time of this review the [production site](https://footballreforged.netlify.app/) served main at 0f282c9547e722d95b55e2f71dd81d022d24ac3e. Netlify site footballreforged (a41b971d-8a50-45c5-8db4-3b26a9f79007) built OtingaMark/FootballReforged with npm run build and published dist. Home, /predictor, manifest and worker responded over HTTPS.

- [x] Check remote branches and production identity. Preserve existing work.
- [x] Rehearse schema and ordered migrations in disposable PostgreSQL. Check anonymous and member denials before test-only grants. No hosted changes.
- [x] Build and inspect client output, manifest, offline recovery and dependency audit. Four moderate findings, no high or critical findings. Main script 699.58 kB minified, 194.56 kB gzip. No field performance score.
- [ ] Authenticate the Supabase CLI locally for uvfycracuhucnicfmhbe and confirm operator access to database and logs. Inspect supabase_migrations.schema_migrations and compare actual schema, grants and policies. Stop on drift, missing history or uncertain versions.
- [ ] Verify an encrypted backup outside Git, record time and recovery point, restore to isolation and rehearse the actual upgrade there. Check counts and two dedicated accounts before and after. Apply only missing approved versions in order. Never publish an intermediate state with open social RPCs.
- [ ] Verify private support, retention, registration, verification, recovery and logout. Test private access, UTC locks, settlement and consensus on hosted accounts. Keep VITE_PREDICTOR_ENABLED and VITE_ACCOUNT_FOLLOWS off until verified. Confirm snapshot corrections in PREDICTOR-2026.md and review privacy terms.
- [ ] Require PR review and passing checks before merging to main. A merge can auto-publish. Verify deploy SHA, build log, redirects, install, offline recovery and smoke tests at the production origin before posting.

## Migration inventory

Baseline schema.sql and 001 through 007 precede the following candidate versions. Hosted outstanding versions are unknown. No production migration was applied in this release attempt.

    20261228000100 pattern_private
    20261228000200 predictor
    20261229000100 consensus
    20261229000200 loyalty
    20261229000300 history
    20261229000400 recognition
    20261229000500 companion
    20261229000600 circle
    20261229000700 launch_restrictions

Local configuration has VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. No production variables were returned by the site environment check. Verify build context before relying on it. SUPABASE_SERVICE_ROLE_KEY is server-only for ranked functions. Leave FOOTBALL_DATA_TOKEN and CAREER_ASSISTANT, CAREER_RESEARCH and CAREER_IMAGE URL/key pairs unset without rights and approval. No scheduler, sweep, email, push, ads or payout activation.

## Incident response

Disable affected flags and rebuild or restore the previous verified Netlify deploy on this site only. Inspect deploy and function logs plus Supabase Auth and database logs, preserve timestamps and redacted evidence, and communicate affected functionality. Use forward SQL fixes. Restore backups to isolation for reconciliation and preserve later writes. Never drop data during rollback. Verify SHA, permissions, drafts, worker update and sign-in before reopening.

Public bugs go to [GitHub Issues](https://github.com/OtingaMark/FootballReforged/issues/new). Private support contact pending owner confirmation. Never solicit account details in public.
