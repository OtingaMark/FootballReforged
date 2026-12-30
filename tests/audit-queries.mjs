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
  for (const file of files) await db.exec(read("supabase/migrations/" + file));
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
