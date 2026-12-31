# Referral claim windows • PROPOSED / INACTIVE / SUBJECT TO APPROVAL

No schema, endpoint, scheduled job, UI or entitlement is introduced. Keep the existing [release controls](LAUNCH_CHECKLIST.md) in force. This design requires separate implementation review and approval of the [programme draft](REFERRAL_PROGRAMME.md).

## Trusted records and lifecycle

1. Assign each reviewed identity one immutable cohort position using an approved ordering of verified signups and a deterministic tie rule. Resolve duplicates before counting. Record the source snapshot, version and adjudication reasons privately. Never accept position or rate from a client. Serialize allocation at the 10,000 boundary. Approval must define late verification, legacy accounts and disputed positions before allocation.
2. Separate initial opportunities from later milestone opportunities. An authorised operator records each release ID, milestone evidence, capacity, terms and eligibility version, approved UTC open and close times, approvers and announcement. Default to disabled. No threshold listener can create a release. No automatic repeat, carryover or refill.
3. Announce eligibility, accessible local times, audit method, appeal route and handling of invalidated claims in advance. Freeze an independently reviewed eligibility snapshot. Include later members. Check verified identity, account age, genuine activity and abuse clearance against the published policy. No numeric qualification thresholds are set here.
4. The server authenticates the claimant and derives identity from the session. In one transaction lock the release, check server time in the half-open interval, verify the snapshot and current account standing, then insert once per release and verified person. Enforce unique account and person constraints, with one opportunity per verified account across releases. Reject previous holders, duplicate identities and transfers. A retry returns the existing claim without improving odds. Rate-limit submissions by account and network. Apply bot challenges and private review for disposable identities, coordinated referral rings, farming and automation. Never collect unnecessary personal evidence.
5. Close under the same lock and seal the ordered eligible claim set after review. Collect no client-supplied winners or random input. For zero claims record an empty outcome. For up to capacity select all. For oversubscription, an operator-independent server job uses a maintained cryptographic random generator and unbiased sampling without replacement. Publish the method and version before the window. Bind a single draw to the sealed snapshot, use independent witnesses, protect randomness evidence under restricted access and refuse rerolls. Approve reproducibility and audit policy before implementation.
6. Persist the selection and opportunities in one transaction with a unique draw per release, unique recipient and a capacity check under lock. Store restricted selected account IDs, milestone, snapshot reference, time boundaries, eligibility reasons, method/version, counts, actor, decision and timestamps in an append-only audit trail. A retry reads the recorded outcome. Report aggregate counts only and allow members to see their own result. Require retention, access review and a private appeal decision trail.
7. On explicit member request only, atomically consume an approved opportunity and issue one non-transferable link. Revalidate the release permissions, identity, current eligibility and existing links. A retry must return the same outcome. Neither signup nor selection creates a link. Neither creates a credit.
8. Qualify a unique referred identity only after published activity checks, both-party review and self-referral and ring screening. Derive points from the approved immutable terms version, separately configurable for later links and disabled until approved. Only a trusted server job can append a credit keyed by the unique qualifying event. Handle retries idempotently and reversals with linked compensating entries. No client writes to counts, outcomes, opportunities or ledger. Never affect Predictor standings.

## Required acceptance tests before implementation can ship

These are pending design cases, not executed functionality. Use synthetic identities, isolated PostgreSQL sessions and no real issuance.

| Boundary | Required result |
| --- | --- |
| Disabled, unauthenticated, premature, closed, unapproved or wrong identity | Denied with no mutation, including direct requests |
| Positions 1, 1,000, 1,001, 3,000, 3,001, 5,000, 5,001, 10,000, 10,001 | Proposed values 30, 30, 25, 25, 20, 20, 15, 15, no ordinary opportunity |
| Zero, 499, 500, 501 and larger eligible sets | Zero, 499, 500, 500 and 500 unique selections. No ineligible selection. Verify no arrival-order preference |
| Duplicate account, identity, prior holder, suspended, self or automated | No additional opportunity, link or credit. Review evidence retained privately |
| Two sessions claim simultaneously or race closing | One durable claim per verified person and window, no late entry or excess allocation |
| Concurrent draw, worker retry, interrupted transaction | One sealed outcome, no partial allocation, complete restricted audit and no public identity list |
| Repeated issuance and qualification, appeal and reversal | One link per opportunity, one ledger credit per event, a linked reversal only once, no competition effect |
| Milestone reached or later exceeded without a decision | No window, no automatic invitation and no link |
