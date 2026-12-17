const test = require("node:test");
const assert = require("node:assert/strict");
const needs = require("../needs-logic.js");

const adult = { sex: "f", age: 30, height: 165, weight: 60, pal: 1.6, goal: "keep", proteinPerKg: 1.2 };

test("Mifflin-St Jeor resting energy for a woman and a man", () => {
  assert.equal(needs.restingEnergy(adult), 10 * 60 + 6.25 * 165 - 5 * 30 - 161);
  assert.equal(needs.restingEnergy({ ...adult, sex: "m" }), 10 * 60 + 6.25 * 165 - 5 * 30 + 5);
});

test("daily needs keep weight: kcal = resting * activity, protein per kg, 30 % fat", () => {
  const result = needs.dailyNeeds(adult);
  assert.equal(result.bmr, 1320);
  assert.equal(result.tdee, 2112);
  assert.equal(result.kcal, 2110);
  assert.equal(result.protein, 72);
  assert.equal(result.fat, Math.round(2112 * 0.3 / 9));
  // the macros add up to the calorie target (within rounding)
  assert.ok(Math.abs(result.protein * 4 + result.fat * 9 + result.carbs * 4 - result.kcal) < 25);
});

test("losing weight cuts 15 percent but never goes below resting energy", () => {
  assert.equal(needs.dailyNeeds({ ...adult, goal: "lose" }).kcal, 1800);
  const low = needs.dailyNeeds({ ...adult, goal: "lose", pal: 1.4 });
  assert.ok(low.kcal >= low.bmr - 5, "kcal " + low.kcal + " vs resting " + low.bmr);
  assert.ok(needs.dailyNeeds({ ...adult, goal: "gain" }).kcal > needs.dailyNeeds(adult).kcal);
});

test("invalid or missing input gives no result and names the bad fields", () => {
  assert.equal(needs.dailyNeeds({ ...adult, age: 12 }), null);
  assert.deepEqual(needs.problems({ ...adult, weight: NaN, pal: 3 }).sort(), ["pal", "weight"]);
  assert.deepEqual(needs.problems({ ...adult, sex: "x", height: "170" }).sort(), ["height", "sex"]);
  assert.equal(needs.dailyNeeds(null), null);
  assert.equal(needs.dailyNeeds({ ...adult, proteinPerKg: 5 }), null);
});
