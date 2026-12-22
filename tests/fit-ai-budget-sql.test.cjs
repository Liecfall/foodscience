"use strict";

// Text contract of the migration: it does not run SQL. The behaviour check for a real database is
// supabase/tests/fit_ai_budget_check.sql, run on staging after the owner approves applying it.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8").replace(/\r\n/g, "\n");
const sql = read("supabase/migrations/20261222_fit_ai_budget.sql");
const rollback = read("supabase/rollback/20261222_fit_ai_budget_rollback.sql");
const statements = sql.replace(/--.*$/gm, "");
const TABLES = ["ai_config", "ai_beta_users", "ai_budget_month", "ai_requests"];

test("everything lives in a private schema that no browser role can reach", () => {
  assert.match(sql, /create schema if not exists fit_private;\nrevoke all on schema fit_private from public, anon, authenticated;/);
  assert.deepEqual([...statements.matchAll(/create table if not exists (\S+)/g)].map(m => m[1]), TABLES.map(name => "fit_private." + name));
  for (const name of TABLES) assert.match(sql, new RegExp("alter table fit_private\\." + name + " enable row level security;"));
  assert.match(sql, /revoke all on all tables in schema fit_private from public, anon, authenticated;/);
  assert.doesNotMatch(statements, /\bgrant\b|create policy|security definer|\bpublic\.\w/i);
  assert.equal((statements.match(/revoke all on function fit_private\.ai_\w+\([^)]*\) from public, anon, authenticated;/g) || []).length, 2);
  assert.equal((statements.match(/security invoker\nset search_path = ''/g) || []).length, 2);
});

test("the coach starts switched off and the month cannot exceed the agreed limit by default", () => {
  assert.match(sql, /kill_switch boolean not null default true/);
  assert.match(sql, /monthly_limit_micro bigint not null default 5000000 /);
  assert.match(sql, /if not found or cfg\.kill_switch then return 'disabled'/);
});

test("reservations take turns and no request books money twice", () => {
  const reserve = statements.slice(statements.indexOf("function fit_private.ai_reserve"), statements.indexOf("function fit_private.ai_reconcile"));
  const lock = reserve.indexOf("for update");
  assert.ok(lock > 0);
  for (const check of ["'duplicate'", "'rate_limited'", "'busy'", "> cfg.monthly_limit_micro", "insert into fit_private.ai_requests"]) {
    assert.ok(reserve.indexOf(check) > lock, check + " must come after the lock");
  }
  assert.match(sql, /request_id uuid primary key/);
  assert.match(sql, /r\.status not in \('reserved', 'unknown'\) then return false/);
});

test("no column can hold a question or an answer", () => {
  const columns = sql.slice(sql.indexOf("create table if not exists fit_private.ai_requests"), sql.indexOf("create index"));
  assert.doesNotMatch(columns, /\b(message|question|answer|content|prompt|text_body|jsonb)\b/);
});

test("the migration only adds and the rollback removes exactly its own objects", () => {
  assert.doesNotMatch(statements, /\bdrop\b|\btruncate\b|alter table (?!fit_private\.)/i);
  const dropped = [...rollback.replace(/--.*$/gm, "").matchAll(/drop (\w+) if exists (fit_private[\w.]*)/g)].map(m => m[1] + " " + m[2]);
  assert.deepEqual(dropped.sort(), [
    "function fit_private.ai_reconcile", "function fit_private.ai_reserve",
    ...TABLES.map(name => "table fit_private." + name), "schema fit_private"
  ].sort());
  assert.doesNotMatch(rollback.replace(/--.*$/gm, ""), /cascade/i);
});
