import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const read = (path) => readFileSync(path, "utf8");
const db = new PGlite();
try {
  // Only the shapes referenced by inspection queries. No hosted connection.
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql as $$select null::uuid$$;
    create schema storage; create table storage.buckets(public boolean);
    create table storage.objects(id uuid);
    create schema supabase_migrations; create table supabase_migrations.schema_migrations(version text);`);
  await db.exec(read("supabase/schema.sql"));
  const files = readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const sql = read("supabase/migrations/" + file);
    if (file === "20261230000200_release_controls.sql") {
      // A grant to an unexpected role must abort the entire migration.
      await db.exec(`insert into auth.users values(gen_random_uuid(),'audit@example.invalid','{}');
        create role unexpected_runner;
        grant execute on function loyalty.run() to unexpected_runner`);
      await assert.rejects(db.exec(sql), /unexpected operator grants/);
      await db.exec("rollback");
      assert.equal(
        (
          await db.query(
            "select count(*) n from pg_constraint where conname='referral_release_hold'",
          )
        ).rows[0].n,
        0,
      );
      await db.exec(
        "revoke execute on function loyalty.run() from unexpected_runner",
      );
    }
    await db.exec(sql);
  }
  assert.deepEqual(
    (
      await db.query(`select count(*) n from public.profiles p join loyalty.members m on m.member=p.id
      where m.code is null and not exists(select from loyalty.ledger)`)
    ).rows,
    [{ n: 1 }],
  );
  const blocks = [
    ...read("docs/HOSTED_DATABASE_VERIFICATION_RUNBOOK.md").matchAll(
      /```sql\r?\n([\s\S]*?)```/g,
    ),
  ];
  assert.equal(blocks.length, 3);
  for (const [, sql] of blocks) {
    assert.match(sql, /^begin transaction .*read only;/);
    assert.match(sql.trim(), /rollback;$/);
    await db.exec(sql);
  }
  console.log(
    "Read-only inspection blocks passed on synthetic schema",
    files.length,
  );
} catch (error) {
  console.error(error.message.slice(0, 150));
  process.exitCode = 1;
} finally {
  await db.close();
}
