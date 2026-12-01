"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {}, Intl, console };
context.globalThis = context;
context.window.window = context.window;
context.crypto = { getRandomValues: array => array };
vm.runInNewContext(fs.readFileSync(path.join(root, "food-data.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "food-nutrients.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "dish-logic.js"), "utf8"), context);
context.window.MeloralabDishLogic = context.MeloralabDishLogic;
vm.runInNewContext(fs.readFileSync(path.join(root, "recipe-intelligence.js"), "utf8"), context);
const RI = context.window.MeloraRecipeIntelligence;
const logic = context.MeloralabDishLogic;

function recipeWith(ingredients, cookedMass) {
  const draft = {
    ru: "Тест", de: "Test", cookedMass: cookedMass || "", portionMode: "count", portions: "2", portionMass: "",
    ingredients: ingredients.map(item => ({ productId: item.id, name: item.name, de: item.de || item.name, grams: item.grams, per100: { kcal: 165, fat: 3.6, carb: 0, p: 31, saturated: 1, sugars: 0, fiber: 0, salt: 0.2 } }))
  };
  const built = logic.buildRecipe(draft);
  assert.ok(built.recipe, JSON.stringify(built.errors));
  return { recipe: built.recipe, nutrition: built.nutrition };
}

test("composition totals, shares and per-portion basis", () => {
  const { recipe, nutrition } = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }, { id: "egg", name: "Яйцо", grams: 100 }]);
  const analysis = RI.analyze(recipe, nutrition);
  assert.equal(analysis.totalGrams, 300);
  assert.equal(analysis.cookedMass, 300);
  assert.equal(analysis.portionGrams, 150);
  assert.equal(analysis.portions, 2);
  assert.equal(Math.round(analysis.shares[0].percent * 100) / 100, 66.67);
  assert.equal(Math.round(analysis.shares[1].percent * 100) / 100, 33.33);
});

test("nutrient completeness distinguishes partial data from complete data", () => {
  const { recipe, nutrition } = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }, { id: "egg", name: "Яйцо", grams: 100 }]);
  const complete = RI.analyze(recipe, nutrition);
  const b12 = complete.nutrients.find(item => item.key === "vitaminB12");
  assert.ok(b12, "vitamin B12 present");
  assert.equal(b12.unknown, 0);
  assert.equal(b12.complete, true);
  assert.ok(b12.per100 > 0);
  assert.ok(b12.sources.length > 0);

  const withCustom = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
  withCustom.recipe.ingredients.push({ productId: null, name: "Своё", de: "", grams: 100, per100: { kcal: 100, fat: 1, carb: 1, p: 1, saturated: 0, sugars: 0, fiber: 0, salt: 0 } });
  withCustom.nutrition = logic.buildRecipe(Object.assign({}, withCustom.recipe, { ingredients: withCustom.recipe.ingredients, ru: "Тест" })).nutrition;
  const partial = RI.analyze(withCustom.recipe, withCustom.nutrition);
  const partialB12 = partial.nutrients.find(item => item.key === "vitaminB12");
  assert.equal(partialB12.complete, false);
  assert.equal(partialB12.unknown, 1);
  assert.ok(partialB12.knownSum > 0);
});

test("vitamin K1 and vitamin K total are not merged", () => {
  const { recipe, nutrition } = recipeWith([{ id: "egg", name: "Яйцо", grams: 100 }, { id: "milk", name: "Молоко", grams: 100 }]);
  const analysis = RI.analyze(recipe, nutrition);
  const keys = analysis.nutrients.map(item => item.key);
  assert.ok(keys.includes("vitaminK1"));
  assert.ok(keys.includes("vitaminKTotal"));
});

test("scaling by factor, mass and portions returns a new recipe", () => {
  const { recipe, nutrition } = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }], 300);
  const analysis = RI.analyze(recipe, nutrition);
  const byFactor = RI.scale(recipe, analysis, "factor", 2);
  assert.equal(byFactor.ingredients[0].grams, 400);
  assert.equal(byFactor.cookedMass, 600);
  assert.equal(recipe.ingredients[0].grams, 200, "original is not mutated");
  const byMass = RI.scale(recipe, analysis, "mass", 600);
  assert.ok(Math.abs(byMass.factor - 2) < 1e-9);
});

test("comparison uses per-100 g basis and reports completeness", () => {
  const first = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
  const second = recipeWith([{ id: "egg", name: "Яйцо", grams: 100 }]);
  const rows = RI.compare(RI.analyze(first.recipe, first.nutrition), RI.analyze(second.recipe, second.nutrition));
  const kcal = rows.find(row => row.key === "kcal");
  assert.ok(kcal && kcal.first > 0 && kcal.second > 0);
  assert.equal(kcal.unit, "kcal");
  assert.ok(rows.some(row => row.key === "vitaminB12"));
});
