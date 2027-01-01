import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const sql = await readFile(
  new URL("../supabase/migrations/20270101000100_referral_links.sql", import.meta.url),
  "utf8",
);

// Release guard: attribution is independent from FRC and never writes a reward.
assert.match(sql, /create table if not exists public\.referral_codes/);
assert.match(sql, /code uuid not null unique/);
assert.match(sql, /referred_id uuid not null unique/);
assert.match(sql, /check \(referrer_id <> referred_id\)/);
assert.match(sql, /alter table public\.referrals enable row level security/);
assert.match(sql, /auth\.uid\(\) = referrer_id/);
assert.match(sql, /on conflict \(referred_id\) do nothing/);
assert.match(sql, /capture_referral_signup/);
assert.match(sql, /grant execute on function public\.my_referrals\(\) to authenticated/);
assert.doesNotMatch(sql, /insert into .*ledger|coins\s*=/i);

console.log("Referral code uniqueness, RLS, self-referral and duplicate guards passed");
