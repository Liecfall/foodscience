const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const energy = require("../energy-logic.js");

test("energy uses the EU factors for kcal and kJ", () => {
  const result = energy.energy({ protein: 10, fat: 10, carb: 20, fiber: 3, alcohol: 1 });
  assert.equal(result.kcal, 40 + 90 + 80 + 6 + 7);
  assert.equal(result.kj, 170 + 370 + 340 + 24 + 29);
  assert.equal(energy.energy({}).kcal, 0);
  assert.equal(energy.energy({ protein: -5, fat: NaN }).kcal, 0);
});

test("limit never lets the parts pass 100 g", () => {
  const grams = { protein: 40, fat: 30, carb: 20, fiber: 0, alcohol: 0 };
  assert.equal(energy.limit(grams, "fiber", 50), 10);
  assert.equal(energy.limit(grams, "protein", 90), 50);
  assert.equal(energy.limit(grams, "fat", -3), 0);
  assert.equal(energy.limit(grams, "fat", "x"), 0);
});

test("fromFood compares calculated and listed energy", () => {
  const result = energy.fromFood({ p: 23.1, fat: 1.2, carb: 0, cal: 110 });
  assert.equal(Math.round(result.kcal), 103);
  assert.equal(result.listed, 110);
  assert.equal(Math.round(result.difference), -7);
  assert.deepEqual(result.shares.map(item => item.key), ["protein", "fat", "carb"]);
  assert.equal(energy.fromFood({ p: 1, fat: null, carb: 2, cal: 10 }), null);
});

test("the catalogue's listed energy matches protein, fat and carbohydrate within 15 percent or 20 kcal", () => {
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "food-data.js"), "utf8"), context);
  const foods = context.window.MELORALAB_FOODS;
  assert.ok(foods.length >= 300);
  // Carbohydrate "by difference" includes dietary fibre (spices, cocoa, dried tomato); USDA energy uses specific factors there.
  const FIBRE_RICH = new Set(["usda-167749", "usda-168567", "usda-169593", "usda-171329", "usda-170931", "usda-171320", "usda-170923"]);
  // Beer and wine: ethanol supplies energy that protein, fat and carbohydrate do not show. Must stay above that sum.
  const ALCOHOL = new Set(["usda-168746", "usda-173190", "usda-173200"]);
  const off = [];
  for (const row of foods) {
    if (FIBRE_RICH.has(row[0])) continue;
    if (ALCOHOL.has(row[0])) { assert.ok(row[10] > row[7] * 4 + row[8] * 9 + row[9] * 4, row[0]); continue; }
    const food = { id: row[0], p: row[7], fat: row[8], carb: row[9], cal: row[10] };
    const result = energy.fromFood(food);
    assert.ok(result, food.id);
    const allowed = Math.max(20, food.cal * 0.15);
    if (Math.abs(result.difference) > allowed) off.push(food.id + " " + food.cal + " vs " + Math.round(result.kcal));
  }
  assert.deepEqual(off, []);
});
