const test = require("node:test");
const assert = require("node:assert/strict");
const { searchProducts, massValue, validDiaryDate, validatePortion } = require("../calculator-logic.js");

const banana = { id: "banana", ru: "Банан", de: "Banane" };
const products = [
  { id: "shake", ru: "Молочный коктейль с бананом", de: "Bananenmilch" },
  { id: "cottage", ru: "Творог", de: "Körniger Frischkäse" },
  { id: "beet", ru: "Свёкла", de: "Rote Bete" },
  banana,
  { id: "sauce", ru: "Соус", de: "Süß-scharfe Soße" }
];

test("ranks exact matches above prefixes in either catalog language", () => {
  assert.equal(searchProducts(products, "banane", "ru")[0], banana);
  assert.equal(searchProducts(products, "БАНАН", "de")[0], banana);
  assert.deepEqual(searchProducts(products, "банан", "ru").map(row => row.id), ["banana", "shake"]);
});

test("handles accents, German sharp S, and multiple words", () => {
  assert.equal(searchProducts(products, "свекла", "de")[0].id, "beet");
  assert.equal(searchProducts(products, "frisch korni", "ru")[0].id, "cottage");
  assert.equal(searchProducts(products, "suss sauce", "ru").length, 0);
  assert.equal(searchProducts(products, "suss sosse", "ru")[0].id, "sauce");
});

test("limits initial and matching lists and reports a query with no results", () => {
  const catalog = Array.from({ length: 10 }, (_, id) => ({ id, ru: "Груша " + id, de: "Birne " + id }));
  assert.equal(searchProducts(catalog, "", "ru").length, 6);
  assert.equal(searchProducts(catalog, "bir", "ru").length, 6);
  assert.deepEqual(searchProducts(catalog, "???", "ru"), []);
  assert.deepEqual(searchProducts(catalog, "нишевый сыр", "ru"), []);
});

test("accepts decimal mass with a comma or dot and rejects values outside the range", () => {
  assert.equal(massValue(" 150,5 "), 150.5);
  assert.equal(massValue("0.5"), 0.5);
  assert.equal(massValue(5000), 5000);
  for (const value of ["", "0", "-1", "5000,1", "1e2", "5 g", "1,2.3"]) {
    assert.equal(massValue(value), null, String(value));
  }
});

test("checks calendar dates including leap days", () => {
  assert.equal(validDiaryDate("2024-02-29"), true);
  for (const value of ["", "2023-02-29", "2026-02-31", "2026-11-00", ["2026-11-28"]]) {
    assert.equal(validDiaryDate(value), false, String(value));
  }
});

test("requires a selected product, valid mass, day and meal before saving", () => {
  const valid = { product: banana, query: "", mass: "150,5", day: "2026-11-28", meal: "snack" };
  assert.deepEqual(validatePortion(valid), { grams: 150.5, errors: {} });
  assert.deepEqual(validatePortion({ ...valid, query: "яблоко" }).errors, { food: "calculatorChooseProduct" });
  assert.deepEqual(validatePortion({ product: null, query: "", mass: "0", day: "", meal: "brunch" }), {
    grams: null,
    errors: { food: "calculatorChooseProduct", mass: "calculatorMassError", day: "dateError", meal: "mealRequired" }
  });
});
