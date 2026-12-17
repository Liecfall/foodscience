const test = require("node:test");
const assert = require("node:assert/strict");
const { PROTEIN_REFERENCE, gap, suggest } = require("../diary-gap-logic.js");

const total = (value, partial = false) => ({ value, partial });
const foods = [
  { id: "chicken", cat: "meat", p: 23, cal: 110 },
  { id: "cheese", cat: "dairy", p: 28, cal: 400 },
  { id: "oil", cat: "oils", p: 0.5, cal: 880 },
  { id: "cola", cat: "drinks", p: 1, cal: 40 },
  { id: "salmon", cat: "fish", p: 20, cal: 200 }
];

test("gap needs known protein and never goes negative", () => {
  assert.equal(gap({ p: total(10, true), kcal: total(500) }, 2000), null);
  assert.equal(gap({ p: total(null), kcal: total(500) }, 2000), null);
  assert.equal(gap({ p: total(70), kcal: total(1800) }, 2000).left, 0);
  assert.equal(gap({ p: total(20), kcal: total(1800) }, 2000).left, PROTEIN_REFERENCE - 20);
});

test("remaining energy is only known with a goal and complete energy values", () => {
  assert.equal(gap({ p: total(20), kcal: total(1000) }, null).kcalLeft, null);
  assert.equal(gap({ p: total(20), kcal: total(1000, true) }, 2000).kcalLeft, null);
  assert.equal(gap({ p: total(20), kcal: total(2300) }, 2000).kcalLeft, 0);
  assert.equal(gap({ p: total(20), kcal: total(1000) }, 2000).kcalLeft, 1000);
});

test("no suggestions when the reference is reached or the energy goal is used up", () => {
  assert.deepEqual(suggest(foods, { left: 0, kcalLeft: null }), []);
  assert.deepEqual(suggest(foods, { left: 20, kcalLeft: 0 }), []);
  assert.deepEqual(suggest(foods, null), []);
});

test("oils and drinks are never suggested; lean foods win when several close the gap", () => {
  const list = suggest(foods, { left: 20, kcalLeft: null });
  assert.ok(!list.some(item => ["oil", "cola"].includes(item.food.id)));
  assert.equal(list[0].food.id, "chicken");
});

test("portion shrinks to the remaining energy and tiny portions are dropped", () => {
  const cheese = suggest(foods, { left: 20, kcalLeft: 200 }, 10).find(item => item.food.id === "cheese");
  assert.equal(cheese.grams, 50);
  assert.equal(cheese.protein, 14);
  assert.ok(!suggest(foods, { left: 20, kcalLeft: 100 }, 10).some(item => item.food.id === "cheese"));
});

test("a personal protein target replaces the EU reference", () => {
  const totals = { kcal: { value: 1200, partial: false }, p: { value: 40, partial: false } };
  const reference = gap(totals, 2000);
  assert.equal(reference.target, 50);
  assert.equal(reference.personal, false);
  assert.equal(reference.left, 10);
  const own = gap(totals, 2000, 72);
  assert.equal(own.target, 72);
  assert.equal(own.personal, true);
  assert.equal(own.left, 32);
  assert.equal(gap(totals, 2000, 0).target, 50);
  assert.equal(gap(totals, 2000, NaN).personal, false);
});
