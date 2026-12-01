"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "nutrient-explorer.js"), "utf8");
const nutrients = {
  chicken: { source: { provider: "Max Rubner-Institut" }, groups: { vitamins: { vitaminC: { value: 2.3, unit: "mg" } }, minerals: { sodium: { value: 63, unit: "mg" } } } },
  egg: { source: { provider: "USDA FoodData Central" }, groups: { vitamins: { vitaminC: { value: 5, unit: "mg" } } } },
  empty: { source: { provider: "USDA FoodData Central" }, groups: { other: { water: { value: 90, unit: "g" } } } }
};
const context = { window: { MELORA_NUTRIENTS: nutrients }, document: { addEventListener() {} }, encodeURIComponent };
vm.runInNewContext(source, context);
const explorer = context.window.MeloraNutrientExplorer;
const foods = [
  { id: "chicken", ru: "Курица", de: "Hähnchen" },
  { id: "egg", ru: "Яйцо", de: "Ei" },
  { id: "empty", ru: "Пусто", de: "Leer" }
];

test("ranking sorts by value and excludes unknown values when filtering", () => {
  const desc = explorer.ranking(foods, "vitaminC", { lang: "ru", onlyData: true, direction: "desc" });
  assert.deepEqual(desc.map(row => row.id), ["egg", "chicken"]);
  assert.equal(desc[0].value, 5);
  const asc = explorer.ranking(foods, "vitaminC", { lang: "ru", onlyData: true, direction: "asc" });
  assert.deepEqual(asc.map(row => row.id), ["chicken", "egg"]);
});

test("unknown nutrient is not treated as zero", () => {
  const all = explorer.ranking(foods, "vitaminC", { lang: "ru", onlyData: false, direction: "desc" });
  const empty = all.find(row => row.id === "empty");
  assert.equal(empty.value, null);
  assert.equal(empty.hasData, false);
  assert.equal(empty.value === 0, false);
});

test("comparison builds a matrix for selected products only", () => {
  const matrix = explorer.comparison(foods, ["chicken", "egg"], "ru");
  assert.equal(matrix.products.length, 2);
  const vitamin = matrix.rows.find(row => row.key === "vitaminC");
  assert.deepEqual(vitamin.cells.map(cell => cell.value), [2.3, 5]);
  assert.equal(explorer.comparison(foods, ["chicken"], "ru"), null);
});

test("source labels are localized", () => {
  assert.equal(explorer.ranking([foods[0]], "vitaminC", { lang: "ru", onlyData: true, direction: "desc" })[0].source, "BLS 4.0");
  assert.equal(explorer.ranking([foods[1]], "vitaminC", { lang: "de", onlyData: true, direction: "desc" })[0].source, "USDA");
});
