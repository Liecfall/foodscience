"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {}, Intl, console };
context.globalThis = context;
context.crypto = { getRandomValues: array => array };
vm.runInNewContext(fs.readFileSync(path.join(root, "food-data.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "food-nutrients.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "dish-logic.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "recipe-intelligence.js"), "utf8"), context);
const RI = context.window.MeloraRecipeIntelligence;
const logic = context.MeloralabDishLogic;

function recipeWith(ingredients, cookedMass) {
  const draft = {
    ru: "Тест", de: "Test", cookedMass: cookedMass == null ? "" : cookedMass, portionMode: "count", portions: "2", portionMass: "",
    ingredients: ingredients.map(item => ({ productId: item.id, name: item.name, de: item.de || item.name, grams: item.grams, per100: { kcal: 165, fat: 3.6, carb: 0, p: 31, saturated: 1, sugars: 0, fiber: 0, salt: 0.2 } }))
  };
  const built = logic.buildRecipe(draft);
  assert.ok(built.recipe, JSON.stringify(built.errors));
  return { recipe: built.recipe, nutrition: built.nutrition };
}

function sharesSum(analysis) {
  return analysis.shares.reduce((sum, share) => sum + (share.percent || 0), 0);
}

test("input mass, output mass and shares relative to input", () => {
  const { recipe, nutrition } = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }, { id: "egg", name: "Яйцо", grams: 100 }]);
  const analysis = RI.analyze(recipe, nutrition);
  assert.equal(analysis.inputMass, 300);
  assert.equal(analysis.outputMass, 300);
  assert.equal(analysis.cookedMass, null);
  assert.equal(analysis.portionGrams, 150);
  assert.equal(analysis.portions, 2);
  assert.equal(Math.round(analysis.shares[0].percent * 100) / 100, 66.67);
  assert.ok(Math.abs(sharesSum(analysis) - 100) < 1e-9);
});

test("200 g input, 150 g output: per-100 g uses output mass", () => {
  const base = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
  const noCooked = RI.analyze(base.recipe, base.nutrition);
  const cooked = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }], 150);
  const analysis = RI.analyze(cooked.recipe, cooked.nutrition);
  assert.equal(analysis.inputMass, 200);
  assert.equal(analysis.outputMass, 150);
  assert.equal(analysis.cookedMass, 150);
  assert.ok(sharesSum(analysis) === 100);
  const nutrient = analysis.nutrients.find(item => item.key === "vitaminB12");
  const reference = noCooked.nutrients.find(item => item.key === "vitaminB12");
  assert.ok(nutrient && nutrient.per100 > reference.per100, "per-100 g must increase when output mass shrinks");
});

test("200 g input, 250 g output: per-100 g uses output mass", () => {
  const cooked = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }], 250);
  const analysis = RI.analyze(cooked.recipe, cooked.nutrition);
  assert.equal(analysis.inputMass, 200);
  assert.equal(analysis.outputMass, 250);
  assert.ok(Math.abs(sharesSum(analysis) - 100) < 1e-9);
  const reference = (() => {
    const plain = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
    return RI.analyze(plain.recipe, plain.nutrition);
  })();
  const nutrient = analysis.nutrients.find(item => item.key === "vitaminB12");
  const plain = reference.nutrients.find(item => item.key === "vitaminB12");
  assert.ok(nutrient.per100 < plain.per100, "per-100 g must decrease when output mass grows");
});

test("empty recipe produces no data and does not throw", () => {
  const analysis = RI.analyze({ ingredients: [], cookedMass: null, portionMode: "count", portions: null }, null);
  assert.equal(analysis.inputMass, 0);
  assert.equal(analysis.outputMass, 0);
  assert.equal(analysis.shares.length, 0);
  assert.ok(analysis.nutrients.every(item => item.status === "none" && item.per100 === null));
});

test("nutrient status distinguishes none, partial and complete", () => {
  const complete = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }, { id: "egg", name: "Яйцо", grams: 100 }]);
  const completeAnalysis = RI.analyze(complete.recipe, complete.nutrition);
  const b12 = completeAnalysis.nutrients.find(item => item.key === "vitaminB12");
  assert.equal(b12.status, "complete");
  assert.ok(b12.per100 > 0);

  const custom = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
  custom.recipe.ingredients.push({ productId: null, name: "Своё", de: "", grams: 100, per100: { kcal: 100, fat: 1, carb: 1, p: 1, saturated: 0, sugars: 0, fiber: 0, salt: 0 } });
  custom.nutrition = logic.buildRecipe(Object.assign({}, custom.recipe, { ingredients: custom.recipe.ingredients, ru: "Тест" })).nutrition;
  const partial = RI.analyze(custom.recipe, custom.nutrition);
  const partialB12 = partial.nutrients.find(item => item.key === "vitaminB12");
  assert.equal(partialB12.status, "partial");
  assert.equal(partialB12.unknown, 1);
  assert.ok(partialB12.knownSum > 0);

  const none = RI.analyze({ ingredients: [{ productId: null, name: "Вода", grams: 100, per100: {} }], cookedMass: null, portionMode: "count", portions: 1 }, null);
  const noneB12 = none.nutrients.find(item => item.key === "vitaminB12");
  assert.equal(noneB12.status, "none");
  assert.equal(noneB12.per100, null);
});

test("vitamin K1 and vitamin K total are not merged", () => {
  const { recipe, nutrition } = recipeWith([{ id: "egg", name: "Яйцо", grams: 100 }, { id: "milk", name: "Молоко", grams: 100 }]);
  const keys = RI.analyze(recipe, nutrition).nutrients.map(item => item.key);
  assert.ok(keys.includes("vitaminK1"));
  assert.ok(keys.includes("vitaminKTotal"));
});

test("scaling by factor, input/output mass and portions", () => {
  const { recipe, nutrition } = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }], 300);
  const analysis = RI.analyze(recipe, nutrition);
  const byFactor = RI.scale(recipe, analysis, "factor", 2);
  assert.equal(byFactor.ingredients[0].grams, 400);
  assert.equal(byFactor.inputMass, 400);
  assert.equal(byFactor.outputMass, 600);
  assert.equal(recipe.ingredients[0].grams, 200, "original is not mutated");

  const byInput = RI.scale(recipe, analysis, "mass", 600, "input");
  assert.ok(Math.abs(byInput.factor - 3) < 1e-9);
  assert.equal(byInput.inputMass, 600);
  assert.equal(byInput.outputMass, 900);

  const byOutput = RI.scale(recipe, analysis, "mass", 600, "output");
  assert.ok(Math.abs(byOutput.factor - 2) < 1e-9);

  const byPortions = RI.scale(recipe, analysis, "portions", 4);
  assert.equal(byPortions.portions, 4);
  assert.equal(byPortions.inputMass, 400);
  assert.equal(byPortions.outputMass, 600);
});

test("scaling rejects invalid values", () => {
  const { recipe, nutrition } = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
  const analysis = RI.analyze(recipe, nutrition);
  assert.throws(() => RI.scale(recipe, analysis, "factor", 0));
  assert.throws(() => RI.scale(recipe, analysis, "factor", -1));
  assert.throws(() => RI.scale(recipe, analysis, "factor", NaN));
  assert.throws(() => RI.scale(recipe, analysis, "mass", 0, "input"));
});

test("comparison uses per-100 g basis and completeness", () => {
  const first = recipeWith([{ id: "chicken", name: "Курица", grams: 200 }]);
  const second = recipeWith([{ id: "egg", name: "Яйцо", grams: 100 }]);
  const rows = RI.compare(RI.analyze(first.recipe, first.nutrition), RI.analyze(second.recipe, second.nutrition));
  const kcal = rows.find(row => row.key === "kcal");
  assert.ok(kcal && kcal.first > 0 && kcal.second > 0);
  assert.equal(kcal.unit, "kcal");
  assert.ok(rows.some(row => row.key === "vitaminB12"));
});
