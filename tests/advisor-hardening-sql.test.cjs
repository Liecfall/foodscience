"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const up = read("supabase/migrations/20261217_advisor_hardening.sql");
const down = read("supabase/rollback/20261217_advisor_hardening_rollback.sql");

test("advisor migration only narrows access and drops nothing", () => {
  assert.match(up, /revoke execute on function public\.rls_auto_enable\(\) from public, anon, authenticated;/);
  assert.match(up, /alter function public\.foodlab_set_updated_at\(\) set search_path = '';/);
  assert.match(up, /to_regprocedure\('public\.rls_auto_enable\(\)'\) is not null/);
  assert.doesNotMatch(up.replace(/^\s*--.*$/gm, ""), /\b(drop|delete|truncate|disable row level security)\b/i);
  assert.doesNotMatch(up.replace(/^\s*--.*$/gm, ""), /service_role/);
});

test("advisor rollback restores exactly what the migration changed", () => {
  assert.match(down, /grant execute on function public\.rls_auto_enable\(\) to public, anon, authenticated;/);
  assert.match(down, /alter function public\.foodlab_set_updated_at\(\) reset search_path;/);
});
