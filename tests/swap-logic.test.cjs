const test = require("node:test");
const assert = require("node:assert/strict");
const { GOALS, distance, similar, swaps } = require("../swap-logic.js");

const food = (id, cat, p, fat, carb, cal) => ({ id, cat, p, fat, carb, cal });
const chicken = food("chicken", "meat", 23.1, 1.2, 0, 110);
const turkey = food("turkey", "meat", 24, 1, 0, 105);
const salmon = food("salmon", "fish", 20, 13, 0, 200);
const lentil = food("lentil", "legumes", 9, 0.4, 20, 115);
const apple = food("apple", "fruit", 0.3, 0.2, 11.4, 52);
const unknown = { id: "x", cat: "meat", p: null, fat: 1, carb: 0, cal: 100 };
const pool = [chicken, turkey, salmon, lentil, apple, unknown];

test("distance is zero for the same composition and symmetric", () => {
  assert.equal(distance(chicken, chicken), 0);
  assert.equal(distance(chicken, salmon), distance(salmon, chicken));
});

test("similar foods: nearest first, never the food itself, incomplete data skipped", () => {
  const list = similar(chicken, pool, 3);
  assert.equal(list[0].id, "turkey");
  assert.ok(!list.some(item => item.id === "chicken" || item.id === "x"));
  assert.deepEqual(similar(unknown, pool), []);
});

test("other category is pushed back", () => {
  const near = food("near-fruit", "fruit", 23, 1.2, 0.1, 110);
  const fattier = food("fattier", "meat", 20, 13, 0, 200);
  assert.equal(similar(chicken, [near, fattier], 1)[0].id, "fattier");
});

test("swaps keep the direction and the minimum improvement", () => {
  const less = swaps(salmon, "lessEnergy", pool);
  assert.ok(less.length > 0);
  for (const entry of less) assert.ok(entry.delta <= -GOALS.lessEnergy.min);
  const more = swaps(lentil, "moreProtein", pool);
  assert.ok(more.every(entry => entry.delta >= GOALS.moreProtein.min));
});

test("swaps stay on the same shelf: meat may become fish or legumes, fruit stays fruit", () => {
  assert.ok(swaps(chicken, "lessFat", pool).every(entry => ["meat", "fish", "legumes"].includes(entry.food.cat)));
  assert.deepEqual(swaps(apple, "lessEnergy", pool), []);
});

test("unknown goal or incomplete data gives nothing", () => {
  assert.deepEqual(swaps(chicken, "lessSalt", pool), []);
  assert.deepEqual(swaps(unknown, "lessEnergy", pool), []);
});
