"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { localSite, fixtureIds, replaceFixtures, cleanupUrl } = require("../staging/profile-safety.cjs");
const ids = fixtureIds("dish:it-12345678-9abc");

test("staging profile only injects credentials into a trusted local origin", () => {
  for (const url of ["http://localhost:8777/", "http://127.0.0.1:8777/", "http://[::1]:8777/"]) assert.ok(localSite(url));
  for (const url of ["https://liecfall.github.io/foodscience/", "https://evil.example/", "http://localhost.evil.example", "http://user:pass@localhost", "http://localhost/?target=elsewhere", "file:///tmp/index.html"]) {
    assert.throws(() => localSite(url), /REFUSED/);
  }
});
test("staging fixture replacement preserves unrelated recipes, metadata and undo", () => {
  const existing = { id: "dish:existing", name: "Existing" };
  const undo = { id: existing.id, intent: "restore" };
  const original = { version: 1, items: [existing, { id: ids[0] }], undo, extra: "retained" };
  const added = { id: ids[1], name: "Fixture" };
  const next = replaceFixtures(original, ids, [added]);
  assert.deepEqual(next, { version: 1, items: [existing, added], undo, extra: "retained" });
  assert.deepEqual(replaceFixtures(next, ids, []).items, [existing]);
  assert.equal(original.items.length, 2);
  assert.throws(() => replaceFixtures(original, ids, [existing]), /REFUSED/);
  assert.throws(() => replaceFixtures(original, ids, [added, added]), /REFUSED/);
  assert.throws(() => replaceFixtures({ version: 2, items: [] }, ids, []), /REFUSED/);
});
test("staging cleanup cannot create a broad delete query", () => {
  const who = "11111111-1111-4111-8111-111111111111";
  const url = new URL(cleanupUrl("https://staging.example", who, ids));
  assert.equal(url.searchParams.get("user_id"), "eq." + who);
  assert.equal(url.searchParams.get("dish_id"), "in.(" + ids.join(",") + ")");
  assert.throws(() => cleanupUrl("https://staging.example", who, []), /REFUSED/);
  assert.throws(() => cleanupUrl("https://staging.example", who, [ids[0], "dish:other"]), /REFUSED/);
  assert.throws(() => cleanupUrl("https://staging.example", "any", ids), /REFUSED/);
});
test("staging recipes use the actual UI snapshot schema", () => {
  const { makeFixtureRecipe } = require("../staging/profile-safety.cjs");
  const { createDishStore } = require("../dish-logic.js");
  const recipe = makeFixtureRecipe(ids[0], "Integration recipe", 180);
  assert.equal(recipe.ru, "Integration recipe");
  const snapshot = createDishStore({ getItem: () => JSON.stringify({version: 1, items: [recipe], undo: null}) }).read();
  assert.equal(snapshot.items[0].ingredients[0].grams, 180);
  assert.equal(snapshot.items[0].id, ids[0]);
});
test("database audit generator refuses production and always emits rollback", () => {
  const { spawnSync } = require("node:child_process");
  const path = require("node:path");
  const file = path.join(__dirname, "../staging/build-pre-release-check.cjs");
  const invoke = (...args) => spawnSync(process.execPath, [file, ...args], {encoding:"utf8"});
  assert.equal(invoke("rls","avgvvekorkdgswrchxuf").status,2);
  assert.equal(invoke("hardened","unknown").status,2);
  for (const mode of ["rls","baseline","hardened","live"]) {
    const result = invoke(mode,"mnexoodyzurttdglauuq");
    assert.equal(result.status,0,result.stderr);
    assert.ok(result.stdout.startsWith("begin;"));
    assert.match(result.stdout, /rollback;\nselect 'PASS'/);
    assert.doesNotMatch(result.stdout, /\bcommit\s*;/i);
    if (mode === "live") {
      assert.doesNotMatch(result.stdout, /\b(create|drop|alter)\s+(policy|function)\b/i);
      assert.match(result.stdout, /expected 20 optimized policies/);
      assert.match(result.stdout, /melora.revision_test_mode = 'hardened'/);
    }
  }
});
