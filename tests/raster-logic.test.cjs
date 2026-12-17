const test = require("node:test");
const assert = require("node:assert/strict");
const { PARTS, composition, cells, counts, featured } = require("../raster-logic.js");

const sum = grams => PARTS.reduce((total, key) => total + grams[key], 0);

test("composition needs all three macronutrients", () => {
  assert.equal(composition({ p: 3, fat: null, carb: 10 }), null);
  assert.equal(composition({ p: 3, fat: 1 }), null);
  assert.equal(composition(undefined), null);
});

test("without water the unsplit remainder is shown as rest", () => {
  const result = composition({ p: 23.1, fat: 1.2, carb: 0 });
  assert.equal(result.waterKnown, false);
  assert.equal(result.grams.water, 0);
  assert.ok(Math.abs(result.grams.rest - 75.7) < 1e-9);
});

test("water is taken from the nutrient profile when present", () => {
  const result = composition({ p: 0.3, fat: 0.2, carb: 11.4 }, { groups: { other: { water: { value: 85.6, unit: "g" } } } });
  assert.equal(result.waterKnown, true);
  assert.ok(Math.abs(sum(result.grams) - 100) < 1e-9);
  assert.ok(Math.abs(result.grams.rest - 2.5) < 1e-9);
});

test("values that add up over 100 g are scaled down, never negative", () => {
  const result = composition({ p: 50, fat: 40, carb: 20 });
  assert.ok(Math.abs(sum(result.grams) - 100) < 1e-9);
  assert.equal(result.grams.rest, 0);
});

test("cells are exactly 100 and follow the gram split", () => {
  for (const food of [{ p: 23.1, fat: 1.2, carb: 0 }, { p: 33.3, fat: 33.3, carb: 33.3 }, { p: 0, fat: 100, carb: 0 }, { p: 0.1, fat: 0.1, carb: 0.1 }]) {
    const list = cells(composition(food).grams);
    assert.equal(list.length, 100);
    assert.ok(list.every(part => PARTS.includes(part)));
  }
  const oil = counts(cells(composition({ p: 0, fat: 100, carb: 0 }).grams));
  assert.deepEqual(oil, { protein: 0, fat: 100, carb: 0, water: 0, rest: 0 });
});

test("largest remainder goes to the biggest fraction", () => {
  const result = counts(cells({ protein: 10.6, fat: 10.4, carb: 10.5, water: 0, rest: 68.5 }));
  assert.equal(result.protein + result.fat + result.carb + result.rest, 100);
  assert.equal(result.protein, 11);
  assert.equal(result.fat, 10);
});

test("featured food is stable per day, cycles through foods with measured water, and may be absent", () => {
  const foods = [{ id: "a", p: 1, fat: 1, carb: 1 }, { id: "b", p: 1, fat: 1, carb: 1 }, { id: "c", p: 1, fat: 1, carb: 1 }];
  const water = { groups: { other: { water: { value: 90 } } } };
  const nutrients = { a: water, c: water };
  assert.equal(featured(foods, nutrients, 10).id, featured(foods, nutrients, 10).id);
  assert.deepEqual([0, 1, 2].map(day => featured(foods, nutrients, day).id), ["a", "c", "a"]);
  assert.equal(featured(foods, {}, 5), null);
  assert.equal(featured(foods, nutrients, -1).id, "c");
});
