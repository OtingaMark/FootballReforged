import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file) => readFileSync(join("docs", file), "utf8");
for (const name of [
  "LAUNCH_CHECKLIST.md",
  "KNOWN_LIMITATIONS.md",
  "COMMUNITY_GUIDELINES.md",
]) {
  assert.ok(read(name.replace("_", "-")).includes(`](${name})`));
  for (const [, target] of read(name).matchAll(/\]\(([^):#]+\.md)\)/g))
    assert.ok(existsSync(join("docs", target)), target);
}
assert.match(read("REFERRAL_PROGRAMME.md"), /14-day proposal is unapproved/);
// Guard the draft against accidentally reviving the retired cutoff as policy.
const proposal = read("REFERRAL_PROGRAMME.md");
for (const row of [
  "1–1,000 | 30",
  "1,001–3,000 | 25",
  "3,001–5,000 | 20",
  "5,001–10,000 | 15",
])
  assert.ok(proposal.includes(row));
for (const file of [
  "REFERRAL_PROGRAMME.md",
  "REFERRAL_CLAIM_DESIGN.md",
  "PRODUCT_EXPERIENCE_ROADMAP.md",
])
  assert.match(read(file), /PROPOSED \/ INACTIVE \/ SUBJECT TO APPROVAL/);
assert.match(proposal, /No count triggers a release/);
assert.match(proposal, /Member copy draft .* do not publish/);
assert.match(read("REFERRAL_CLAIM_DESIGN.md"), /500, 501/);
assert.match(read("REFORGED_REWARDS_FRC.md"), /Rewards are inactive/);
assert.match(read("LAUNCH_CHECKLIST.md"), /20261230000200_release_controls/);
const audit = read("FULL_RELEASE_FEATURE_AUDIT.md");
assert.equal(new Set(audit.match(/^- `[^`]+`$/gm)).size, 86);
assert.equal(new Set(audit.match(/^- [a-f0-9]{7} /gm)).size, 44);
for (const file of [
  "FULL_RELEASE_FEATURE_AUDIT.md",
  "AUTHENTICATION_VERIFICATION_RUNBOOK.md",
  "HOSTED_DATABASE_VERIFICATION_RUNBOOK.md",
  "STAGING_MIGRATION_REHEARSAL.md",
]) {
  assert.ok(read("LAUNCH_CHECKLIST.md").includes(`](${file})`));
  for (const [, target] of read(file).matchAll(/\]\(([^):#]+\.md)\)/g))
    assert.ok(existsSync(join("docs", target)), target);
}
console.log("Canonical release links and inactive reward terms passed");
