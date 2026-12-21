"use strict";

// Text contract of the migration: it does not run SQL. Behaviour on a real database (two accounts,
// wipe, triggers) is checked on staging after the owner approves applying it.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const store = require("../fit/fit-store.js");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const sql = read("supabase/migrations/20261221_fit_records.sql");
const rollback = read("supabase/rollback/20261221_fit_records_rollback.sql");

test("every operation is limited to the owner of the row", () => {
  assert.match(sql, /enable row level security/);
  for (const operation of ["select", "insert", "update", "delete"]) {
    assert.match(sql, new RegExp("create policy fit_records_" + operation + "_own on public\\.fit_records\\s+for " + operation + " to authenticated"));
  }
  assert.equal((sql.match(/\(select auth\.uid\(\)\) = user_id/g) || []).length, 5);
  assert.match(sql, /for update to authenticated\s+using \([^\n]+\)\s+with check/);
  assert.doesNotMatch(sql, /to anon/);
});

test("anonymous visitors get neither the table nor the functions", () => {
  assert.match(sql, /revoke all on public\.fit_records from anon, authenticated;\s+grant select, insert, update, delete on public\.fit_records to authenticated;/);
  assert.match(sql, /revoke all on function public\.fit_wipe\(\) from public, anon;/);
  assert.match(sql, /revoke all on function public\.fit_records_guard\(\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.fit_wipe\(\) to authenticated;/);
});

test("functions run with the caller's rights and a fixed search path", () => {
  assert.doesNotMatch(sql, /security definer/i);
  assert.equal((sql.match(/security invoker\s+set search_path = ''/g) || []).length, 2);
});

test("account deletion cascades and a client cannot drop the wipe counter", () => {
  assert.match(sql, /references auth\.users \(id\) on delete cascade/);
  assert.match(sql, /auth\.uid\(\)\) = user_id and kind <> 'meta'/);
  assert.match(sql, /fit_epoch_stale/);
});

test("deleted records keep no content", () => {
  assert.match(sql, /deleted_at is null or data - 'id' - 'kind' = '\{\}'::jsonb/);
});

test("the migration only adds and the rollback only removes what it added", () => {
  // Comments may name what the statements must not do.
  const statements = sql.replace(/--.*$/gm, "").replace(/drop (policy|trigger) if exists/g, "");
  assert.doesNotMatch(statements, /\bdrop\b|\btruncate\b|alter table (?!public\.fit_records)/i);
  const dropped = [...rollback.matchAll(/drop (\w+) if exists ([\w.()]+)/g)].map(match => match[1] + " " + match[2]);
  assert.deepEqual(dropped, ["table public.fit_records", "function public.fit_records_guard()", "function public.fit_wipe()"]);
});

test("kinds, ids and size limits match the client", () => {
  const listed = sql.match(/kind in \(([^)]+)\)/)[1].split(",").map(item => item.trim().replace(/'/g, ""));
  assert.deepEqual(listed, [...store.KINDS, "meta"]);
  assert.ok(sql.includes("record_id ~ '" + store.ID_PATTERN.source + "'"));
  assert.ok(sql.includes("then " + 2 * store.LIMITS.profile + " else " + 2 * store.LIMITS.other + " end"));
});
