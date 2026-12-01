"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "food-nutrients.js"), "utf8");
const context = { window: {} };
vm.runInNewContext(source, context);
const nutrients = context.window.MELORA_NUTRIENTS;

const mapping = JSON.parse(fs.readFileSync(path.join(root, "data/usda-mapping.json"), "utf8"));
const REPORT = JSON.parse(fs.readFileSync(path.join(root, "reports/usda-import-report.json"), "utf8"));

test("pilot contains 20 mapped products with unique ids", () => {
  const ids = Object.keys(nutrients);
  assert.equal(ids.length, 20);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(mapping.products.length, 20);
  for (const item of mapping.products) {
    assert.ok(nutrients[item.id], "missing pilot entry for " + item.id);
    assert.equal(nutrients[item.id].source.fdcId, item.fdcId);
  }
});

test("every entry has an official USDA source and a 100 g basis", () => {
  for (const [id, entry] of Object.entries(nutrients)) {
    assert.equal(entry.source.provider, "USDA FoodData Central", id);
    assert.equal(entry.source.dataType, "SR Legacy", id);
    assert.match(entry.source.license, /CC0|public domain/i, id);
    assert.ok(entry.source.fdcId > 0, id);
    assert.ok(entry.source.description.length > 3, id);
    assert.equal(entry.source.retrievedAt, REPORT.retrievedAt, id);
    assert.equal(entry.basis.amount, 100, id);
    assert.equal(entry.basis.unit, "g", id);
  }
});

test("nutrient values are positive, finite and use allowed units", () => {
  const allowed = new Set(["g", "mg", "µg"]);
  for (const [id, entry] of Object.entries(nutrients)) {
    for (const [group, rows] of Object.entries(entry.groups)) {
      assert.ok(Object.keys(rows).length > 0, id + " / " + group);
      for (const [key, item] of Object.entries(rows)) {
        assert.ok(Number.isFinite(item.value), id + " " + key);
        assert.ok(item.value > 0, id + " " + key + " must not be zero-filled");
        assert.ok(allowed.has(item.unit), id + " " + key + " unit " + item.unit);
      }
    }
  }
});

test("pilot covers the required nutrient groups", () => {
  const groups = new Set();
  for (const entry of Object.values(nutrients)) for (const group of Object.keys(entry.groups)) groups.add(group);
  assert.ok(groups.has("vitamins"));
  assert.ok(groups.has("minerals"));
  assert.ok(groups.has("aminoAcids"));
  assert.ok(groups.has("fattyAcids"));
  assert.ok(groups.has("other"));
});

test("generated file documents the public-domain source", () => {
  assert.match(source, /USDA FoodData Central/);
  assert.match(source, /CC0/);
  assert.match(source, /missing nutrients are omitted/i);
});
