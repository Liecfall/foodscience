"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { aliases, isAlias, canonical } = require("../product-aliases.js");

const root = path.resolve(__dirname, "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "food-data.js"), "utf8"), context);
const ids = new Set(context.window.MELORALAB_FOODS.map(row => row[0]));

test("every alias and its main id exist, and no alias points at another alias", () => {
  for (const [alias, main] of Object.entries(aliases)) {
    assert.ok(ids.has(alias), alias + " is not a product id");
    assert.ok(ids.has(main), main + " is not a product id");
    assert.ok(!isAlias(main), main + " is itself an alias");
  }
});

test("canonical keeps main ids and unknown values as they are", () => {
  assert.equal(canonical("almonds"), "almond");
  assert.equal(canonical("almond"), "almond");
  assert.equal(canonical("chicken"), "chicken");
  assert.equal(isAlias("toString"), false);
});
