"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { resolve } = require("../product-key.js");
const fs = require("node:fs");
const vm = require("node:vm");

test("accepts plain ids and canonical catalog keys", () => {
  assert.deepEqual(resolve("chicken"), { id: "chicken", key: "catalog:chicken" });
  assert.deepEqual(resolve("catalog:chicken"), { id: "chicken", key: "catalog:chicken" });
});

test("accepts percent-encoded variants", () => {
  assert.deepEqual(resolve("catalog%3Achicken"), { id: "chicken", key: "catalog:chicken" });
  assert.deepEqual(resolve("%zz"), null);
  assert.deepEqual(resolve(encodeURIComponent("catalog:chicken")), { id: "chicken", key: "catalog:chicken" });
});

test("rejects malformed, unknown shapes and broken escapes", () => {
  assert.equal(resolve(""), null);
  assert.equal(resolve("   "), null);
  assert.equal(resolve(null), null);
  assert.equal(resolve(42), null);
  assert.equal(resolve("%E0%A4%A"), null);
  assert.equal(resolve("catalog:"), null);
  assert.equal(resolve("../etc/passwd"), null);
  assert.equal(resolve("<script>alert(1)</script>"), null);
  assert.equal(resolve("Chicken"), null);
  assert.equal(resolve("catalog:catalog:chicken"), null);
});

test("never throws on hostile input", () => {
  for (const value of ["%", "%zz", "catalog:%zz", "%%%", "catalog:--", "\u0000", "x".repeat(10000)]) {
    assert.doesNotThrow(() => resolve(value));
  }
});

test("resolves every existing catalog ID without changing it", () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(require.resolve("../food-data.js"), "utf8"), context);
  const foods = context.window.MELORALAB_FOODS;
  assert.equal(foods.length, 352);
  assert.equal(new Set(foods.map(food => food[0])).size, foods.length);
  for (const [id] of foods) {
    const expected = { id, key: `catalog:${id}` };
    assert.deepEqual(resolve(id), expected);
    assert.deepEqual(resolve(`catalog:${id}`), expected);
    assert.deepEqual(resolve(encodeURIComponent(`catalog:${id}`)), expected);
  }
});
