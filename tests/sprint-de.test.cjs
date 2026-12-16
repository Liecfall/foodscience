const test = require("node:test");
const assert = require("node:assert/strict");
const { listProducts } = require("../catalog-logic.js");
const { searchProducts } = require("../calculator-logic.js");
const { buildRecipe } = require("../dish-logic.js");

const foods = [
  { id: "chicken", ru: "Куриная грудка", de: "Hähnchenbrust", cat: "meat" },
  { id: "broccoli", ru: "Брокколи", de: "Brokkoli", cat: "veg" },
  { id: "apple", ru: "Яблоко", de: "Apfel", cat: "fruit" }
];
const find = query => listProducts(foods, { query, category: "all", sortMode: "all", language: "de" }).map(f => f.id);

test("search forgives umlaut spelling, one typo and Russian word forms", () => {
  assert.deepEqual(find("Haehnchen"), ["chicken"]);
  assert.deepEqual(find("Hänchen"), ["chicken"]);
  assert.deepEqual(find("Brokoli"), ["broccoli"]);
  assert.deepEqual(find("яблко"), ["apple"]);
  assert.deepEqual(find("курица"), ["chicken"]);
  assert.deepEqual(find("zzzzzz"), []);
  assert.deepEqual(searchProducts(foods, "курица", "ru").map(f => f.id), ["chicken"]);
});

test("a dish saves with only a German name", () => {
  const result = buildRecipe({ ru: "", de: "Haferbrei", ingredients: [] });
  assert.equal(result.errors.ru, undefined);
  assert.equal(buildRecipe({ ru: "", de: "", ingredients: [] }).errors.ru, "nameError");
});
