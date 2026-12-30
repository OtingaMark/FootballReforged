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
assert.match(read("REFORGED_REWARDS_FRC.md"), /Rewards are inactive/);
assert.match(read("LAUNCH_CHECKLIST.md"), /20261230000200_release_controls/);
console.log("Canonical release links and inactive reward terms passed");
