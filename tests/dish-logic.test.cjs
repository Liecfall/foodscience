const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRecipe, asCalculatorProduct, catalogIngredient, createDishStore, storageKey } = require("../dish-logic.js");
const { calculatePortion } = require("../calculator-logic.js");

const reference = { name: "Zutat", grams: "100", per100: { kcal: "261,0", fat: "1,0", saturated: "0.1", carb: "51.4", sugars: "0.6", p: "9.4", salt: "0.6" } };
const blank = (overrides = {}) => ({ ru: "Блюдо", de: "Gericht", ingredients: [reference], portions: "1", ...overrides });
const bread = { id: "bread", ru: "Хлеб", de: "Brot", cal: 261, fat: 1, carb: 51.4, p: 9.4 };
const setup = () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  let id = 0;
  return { storage, store: createDishStore(storage, () => "dish:" + ++id) };
};

test("calculates label values with decimal comma and converts from kcal using 4.184", () => {
  const { recipe, nutrition } = buildRecipe(blank());
  assert.equal(recipe.ingredients[0].per100.kcal, 261);
  assert.equal(nutrition.per100.kcal, 261);
  assert.ok(Math.abs(nutrition.per100.kcal * 4.184 - 1092.024) < 1e-9);
  for (const key of ["fat", "saturated", "carb", "sugars", "p", "salt"]) {
    assert.equal(nutrition.per100[key], Number(reference.per100[key].replace(",", ".")));
    assert.equal(nutrition.perPortion[key], nutrition.per100[key]);
  }
  assert.equal(nutrition.per100.fiber, null);
});

test("uses the cooked mass and gives equivalent portions by count or weight", () => {
  const result = buildRecipe(blank({ cookedMass: "200", portions: "4" })).nutrition;
  const byWeight = buildRecipe(blank({ cookedMass: "200", portionMode: "weight", portionMass: "50" })).nutrition;
  assert.equal(result.per100.kcal, 130.5);
  assert.equal(result.portionGrams, 50);
  assert.equal(result.perPortion.kcal, 65.25);
  assert.deepEqual(result, byWeight);
});

test("preserves missing values, ingredient IDs and snapshots without losing known zeros", () => {
  const ingredient = catalogIngredient({ ...bread, p: null, fat: 0 });
  const { recipe, nutrition } = buildRecipe(blank({ ingredients: [{ ...ingredient, grams: 100 }, reference] }));
  assert.equal(recipe.ingredients[0].productId, "bread");
  assert.equal(nutrition.per100.p, null);
  assert.equal(nutrition.per100.fat, 0.5);
  assert.equal(nutrition.per100.saturated, null);
  assert.equal(nutrition.missing.p[0].de, "Brot");
  assert.equal(nutrition.missing.saturated.length, 1);
});

test("rejects missing fields, impossible portions and invalid masses and nutrients", () => {
  for (const grams of ["0", "-1", "999999999", "not a number", ""]) {
    assert.equal(buildRecipe(blank({ ingredients: [{ ...reference, grams }] })).errors.ingredients[0].grams, "massError");
  }
  assert.equal(buildRecipe(blank({ ingredients: [] })).errors.list, "ingredientRequired");
  assert.equal(buildRecipe(blank({ cookedMass: "-50" })).errors.cookedMass, "massError");
  assert.equal(buildRecipe(blank({ portions: "1.5" })).errors.portions, "countError");
  assert.equal(buildRecipe(blank({ portionMode: "weight", portionMass: "101" })).errors.portionMass, "portionError");
  assert.equal(buildRecipe(blank({ ingredients: [{ ...reference, per100: { kcal: 1010, fat: 0, carb: 0 } }] })).errors.ingredients[0].kcal, "energyError");
  assert.equal(buildRecipe(blank({ ingredients: [{ ...reference, per100: { kcal: 0, fat: 0, carb: 0 } }] })).errors.ingredients[0].p, "nutrientError");
});

test("round-trips recipes without overwriting a collision and tracks deletion across reloads", () => {
  const { storage, store } = setup();
  const recipe = store.save(blank());
  assert.equal(store.save({ ...blank({ ru: "Переименовано" }), id: recipe.id }).id, recipe.id);
  const duplicate = store.duplicate(recipe.id);
  assert.notEqual(duplicate.id, recipe.id);
  const serialized = store.exportRecipes();
  assert.equal(JSON.parse(serialized).version, 1);
  assert.equal(store.importRecipes(serialized), 2);
  assert.equal(new Set(store.read().items.map(dish => dish.id)).size, 4);
  store.remove(recipe.id);
  const reloaded = createDishStore(storage, () => "dish:new");
  assert.equal(reloaded.read().undo.item.id, recipe.id);
  assert.equal(reloaded.restore().id, recipe.id);
  assert.equal(reloaded.read().items.find(dish => dish.id === recipe.id).ru, "Переименовано");
});

test("a corrupted snapshot or malformed import cannot destroy saved dishes", () => {
  const { storage, store } = setup();
  store.save(blank());
  assert.throws(() => store.importRecipes('{"version":1,"items":[null]}'));
  assert.equal(store.read().items.length, 1);
  storage.setItem(storageKey, "broken");
  assert.throws(() => store.save(blank()));
  assert.equal(storage.getItem(storageKey), "broken");
});

test("a previously recorded portion keeps its source when the dish changes", () => {
  const { store } = setup();
  const dish = store.save(blank());
  const selected = asCalculatorProduct(dish);
  const per100 = selected.dishPer100;
  const diaryPortion = calculatePortion(per100, 100);
  const updated = store.save({ ...blank({ cookedMass: 200 }), id: dish.id });
  assert.equal(asCalculatorProduct(updated).cal, 130.5);
  assert.equal(diaryPortion.kcal, 261);
  assert.equal(calculatePortion(per100, 200).kcal, 522);
});
