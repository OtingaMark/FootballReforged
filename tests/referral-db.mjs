import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new PGlite();
const exec = (sql) => db.exec(sql);
const one = async (sql) => (await db.query(sql)).rows[0];
const host = crypto.randomUUID();
const invalid = crypto.randomUUID();
const guest = crypto.randomUUID();
const duplicate = crypto.randomUUID();

try {
  await exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
    grant usage on schema auth to authenticated,anon;`);
  await exec(readFileSync("supabase/schema.sql", "utf8"));
  await exec(readFileSync("supabase/migrations/20270101000100_referral_links.sql", "utf8"));

  await exec(`insert into auth.users values
    ('${host}','host@example.invalid','{}'),
    ('${invalid}','invalid@example.invalid','{"referral":"not-a-uuid"}');`);
  const code = (await one(`select code from referral_codes where user_id='${host}'`)).code;
  assert.equal((await one("select count(*)::int n from referrals")).n, 0);

  // Exercise the trigger with a row whose code owner is the new user. This is
  // isolated to a probe table so the Auth row can be prepared first.
  const self = crypto.randomUUID();
  await exec(`alter table auth.users disable trigger referral_link_signup;
    insert into auth.users values('${self}','self@example.invalid','{}');
    alter table auth.users enable trigger referral_link_signup;
    create table auth.user_probe (like auth.users including all);
    create trigger probe_referral after insert on auth.user_probe
      for each row execute function public.capture_referral_signup();
    insert into auth.user_probe values('${self}','self@example.invalid',jsonb_build_object('referral',
      (select code::text from referral_codes where user_id='${self}')));`);
  assert.equal((await one(`select count(*)::int n from referrals where referred_id='${self}'`)).n, 0);

  // A legitimate referral is attributed exactly once.
  await exec(`insert into auth.users values('${guest}','guest@example.invalid',jsonb_build_object('referral','${code}'))`);
  assert.equal((await one(`select count(*)::int n from referrals where referred_id='${guest}'`)).n, 1);
  assert.equal((await one(`select referrer_id from referrals where referred_id='${guest}'`)).referrer_id, host);

  // The database rejects a direct self-referral attempt without touching Auth.
  await assert.rejects(
    exec(`insert into referrals(referrer_id,referred_id,code) values('${host}','${host}','${code}')`),
    /referrer_id <> referred_id|check constraint/,
  );

  // A second attribution for the same referred account is rejected by the unique key.
  await assert.rejects(
    exec(`insert into referrals(referrer_id,referred_id,code) values('${host}','${guest}','${code}')`),
    /duplicate key|unique/,
  );

  // RLS exposes only the referring member's own rows.
  await exec(`set role authenticated; set "request.jwt.claim.sub"='${host}'`);
  assert.equal((await db.query("select * from referrals")).rows.length, 1);
  await exec(`set "request.jwt.claim.sub"='${duplicate}'`);
  assert.equal((await db.query("select * from referrals")).rows.length, 0);
  console.log("Referral trigger: invalid/self-safe signup, legitimate attribution, duplicate guard and RLS passed");
} finally {
  await db.close();
}
