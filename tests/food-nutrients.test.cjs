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
const UNIT_FIXTURES = JSON.parse(fs.readFileSync(path.join(root, "data/bls-unit-fixtures.json"), "utf8"));
const ALA_FIXTURES = JSON.parse(fs.readFileSync(path.join(root, "data/usda-ala-fixtures.json"), "utf8"));

const byFdcId = Object.fromEntries(Object.entries(nutrients).filter(([, entry]) => entry.source.fdcId).map(([id, entry]) => [entry.source.fdcId, { id, entry }]));

test("dataset has at least 100 products without duplicate ids", () => {
  const ids = Object.keys(nutrients);
  assert.ok(ids.length >= 100, "expected 100+ enriched products, got " + ids.length);
  assert.equal(new Set(ids).size, ids.length);
});

test("USDA entries keep fdcId, SR Legacy data type and CC0 license", () => {
  const ADDITIONS = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data/usda-additions.json"), "utf8"));
  const added = new Set(ADDITIONS.products.map(item => "usda-" + item.fdcId));
  const usda = Object.entries(nutrients).filter(([, entry]) => entry.source.provider === "USDA FoodData Central");
  assert.ok(usda.length >= 30, "USDA entries expected, got " + usda.length);
  for (const [id, entry] of usda) {
    assert.equal(entry.source.dataType, "SR Legacy", id);
    assert.match(entry.source.license, /CC0|public domain/i, id);
    assert.ok(entry.source.fdcId > 0, id);
    assert.equal(entry.source.retrievedAt, added.has(id) ? ADDITIONS.retrievedAt : REPORT.retrievedAt, id);
  }
});

test("BLS entries carry MRI attribution, CC BY 4.0, version and source id", () => {
  const bls = Object.entries(nutrients).filter(([, entry]) => entry.source.provider === "Max Rubner-Institut");
  assert.equal(bls.length, BLS_REPORT.imported.length);
  for (const [id, entry] of bls) {
    assert.equal(entry.source.license, "CC BY 4.0", id);
    assert.match(entry.source.version, /4\.0/, id);
    assert.match(entry.source.blsCode, /^[A-Z0-9:]+$/i, id);
    assert.match(entry.source.citation, /10\.25826/, id);
  }
});

test("BLS units are converted from the official header units", () => {
  const converted = UNIT_FIXTURES.filter(row => row.rawUnit !== row.expectedUnit);
  assert.ok(converted.length > 0, "expected converted micronutrients");
  for (const key of ["vitaminB6", "copper", "manganese"]) {
    const rows = converted.filter(row => row.nutrient === key);
    assert.ok(rows.length > 0, "missing conversion fixture for " + key);
  }
  for (const row of UNIT_FIXTURES) {
    const entry = nutrients[row.productId];
    assert.ok(entry, row.productId);
    const value = entry.groups.vitamins?.[row.nutrient] || entry.groups.minerals?.[row.nutrient];
    assert.equal(value.value, row.expectedValue, row.productId + " " + row.nutrient);
    assert.equal(value.unit, row.expectedUnit, row.productId + " " + row.nutrient);
    if (row.rawUnit !== row.expectedUnit) {
      assert.ok(value.raw, "raw source value must be stored for audit");
      assert.equal(value.raw.unit, row.rawUnit);
      const factor = { "µg": 0.001, "mg": 1, "g": 1000 }[row.rawUnit] / { "µg": 0.001, "mg": 1, "g": 1000 }[row.expectedUnit];
      assert.ok(Math.abs(value.raw.value * factor - value.value) < 0.01, "conversion math for " + row.nutrient);
    }
  }
});

test("USDA ALA uses nutrient 851 (18:3 n-3), not 619", () => {
  assert.ok(ALA_FIXTURES.length >= 3);
  let verified = 0;
  for (const fixture of ALA_FIXTURES) {
    assert.equal(fixture.nutrientNumber, "851");
    const match = byFdcId[fixture.fdcId];
    if (!match) continue; // product covered by BLS in the merged dataset
    const ala = match.entry.groups.fattyAcids?.omega3ALA;
    assert.ok(ala, "missing omega3ALA for " + match.id);
    assert.equal(ala.value, fixture.rawValue, match.id);
    assert.equal(ala.unit, fixture.targetUnit);
    verified++;
  }
  assert.ok(verified >= 1, "at least one USDA ALA reference must be verifiable");
});

test("explicit zero values keep their source origin", () => {
  for (const [id, entry] of Object.entries(nutrients)) {
    for (const rows of Object.values(entry.groups)) {
      for (const [key, item] of Object.entries(rows)) {
        assert.ok(Number.isFinite(item.value), id + " " + key);
        assert.ok(item.value >= 0, id + " " + key);
        if (item.value === 0) assert.ok(item.origin, id + " " + key + " needs origin");
      }
    }
  }
});


test("non-equivalent BLS and USDA nutrients stay separate", () => {
  for (const [id, entry] of Object.entries(nutrients)) {
    const vitamins = entry.groups.vitamins || {};
    if (entry.source.provider === "Max Rubner-Institut") {
      assert.equal(vitamins.vitaminK1, undefined, id + " BLS vitamin K1 must not be merged");
      assert.equal(vitamins.folateDFE, undefined, id + " BLS folate DFE must not be merged");
    } else {
      assert.equal(vitamins.vitaminKTotal, undefined, id + " USDA total vitamin K must not be merged");
    }
  }
});


test("USDA vitamin K1 and folate fields are present in generated data", () => {
  const egg = nutrients.egg;
  assert.equal(egg.source.provider, "USDA FoodData Central");
  assert.ok(egg.groups.vitamins.vitaminK1, "USDA K1 missing");
  assert.ok(egg.groups.vitamins.folate, "USDA folate missing");
  assert.ok(egg.groups.vitamins.folateDFE, "USDA folate DFE missing");
  assert.equal(egg.groups.vitamins.vitaminKTotal, undefined);
  const milk = nutrients.milk;
  assert.equal(milk.source.provider, "Max Rubner-Institut");
  assert.equal(milk.source.blsCode, "M111300");
  const bls = Object.values(nutrients).filter(entry => entry.source.provider === "Max Rubner-Institut");
  assert.equal(bls.some(entry => entry.groups.vitamins && entry.groups.vitamins.vitaminK1), false, "BLS must not use USDA vitamin K1");
  assert.ok(fs.readFileSync(path.join(root, "nutrient-labels.js"), "utf8").includes("vitaminKTotal"), "vitaminKTotal label missing");
});

test("compact nutrient serialization round trips all source fields", async () => {
  const { serializeNutrients } = await import("../scripts/serialize-nutrients.mjs");
  const compact = serializeNutrients(nutrients);
  assert.deepEqual(JSON.parse(compact), JSON.parse(JSON.stringify(nutrients)));
  assert.ok(source.replace(/\r\n/g, "\n").includes(compact));
});
