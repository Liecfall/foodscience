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
const BLS_REPORT = JSON.parse(fs.readFileSync(path.join(root, "data/bls-extract-report.json"), "utf8"));

test("dataset combines USDA pilot and BLS exact matches without duplicate ids", () => {
  const ids = Object.keys(nutrients);
  assert.ok(ids.length >= 45, "expected at least 45 enriched products");
  assert.equal(new Set(ids).size, ids.length);
  for (const item of mapping.products) {
    assert.ok(nutrients[item.id], "missing USDA pilot entry for " + item.id);
    assert.equal(BLS_REPORT.imported.some(row => row.id === item.id) || nutrients[item.id].source.provider === "USDA FoodData Central", true);
  }
});

test("USDA entries keep fdcId, SR Legacy data type and CC0 license", () => {
  let count = 0;
  for (const [id, entry] of Object.entries(nutrients)) {
    if (entry.source.provider !== "USDA FoodData Central") continue;
    count++;
    assert.equal(entry.source.dataType, "SR Legacy", id);
    assert.match(entry.source.license, /CC0|public domain/i, id);
    assert.ok(entry.source.fdcId > 0, id);
    assert.ok(entry.source.description.length > 3, id);
    assert.equal(entry.source.retrievedAt, REPORT.retrievedAt, id);
  }
  assert.equal(count, 17);
});

test("BLS entries carry MRI attribution, CC BY 4.0, version and source id", () => {
  const bls = Object.entries(nutrients).filter(([, entry]) => entry.source.provider === "Max Rubner-Institut");
  assert.ok(bls.length >= 28, "expected at least 28 BLS entries, got " + bls.length);
  for (const [id, entry] of bls) {
    assert.equal(entry.source.license, "CC BY 4.0", id);
    assert.match(entry.source.version, /4\.0/, id);
    assert.match(entry.source.blsCode, /^[A-Z0-9]+$/i, id);
    assert.match(entry.source.citation, /Max Rubner-Institut/);
    assert.match(entry.source.citation, /10\.25826/);
    assert.ok(entry.source.description.length > 2, id);
  }
});

test("nutrient values are positive or explicitly zero from the source, units allowed", () => {
  const allowed = new Set(["g", "mg", "µg"]);
  for (const [id, entry] of Object.entries(nutrients)) {
    for (const [group, rows] of Object.entries(entry.groups)) {
      assert.ok(Object.keys(rows).length > 0, id + " / " + group);
      for (const [key, item] of Object.entries(rows)) {
        assert.ok(Number.isFinite(item.value), id + " " + key);
        assert.ok(item.value >= 0, id + " " + key);
        assert.ok(allowed.has(item.unit), id + " " + key + " unit " + item.unit);
        if (item.value === 0) assert.ok(item.origin, id + " " + key + " explicit zero needs origin");
      }
    }
  }
});

test("pilot covers the required nutrient groups", () => {
  const groups = new Set();
  for (const entry of Object.values(nutrients)) for (const group of Object.keys(entry.groups)) groups.add(group);
  for (const required of ["vitamins", "minerals", "aminoAcids", "fattyAcids", "other"]) assert.ok(groups.has(required), required);
});

test("generated file documents both public sources and their licenses", () => {
  assert.match(source, /USDA FoodData Central/);
  assert.match(source, /CC0/);
  assert.match(source, /Bundeslebensmittelschlüssel|BLS/);
  assert.match(source, /CC BY 4\.0/);
  assert.match(source, /missing nutrients omitted/i);
});
