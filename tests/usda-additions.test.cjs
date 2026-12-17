"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const additions = JSON.parse(fs.readFileSync(path.join(root, "data/usda-additions.json"), "utf8")).products;
const context = { window: {} };
vm.createContext(context);
for (const file of ["food-data.js", "food-nutrients.js"]) vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context);
const foods = new Map(context.window.MELORALAB_FOODS.map(row => [row[0], row]));
const nutrients = context.window.MELORA_NUTRIENTS;

test("every added food is in the catalog with both names, a source note and an extended profile", () => {
  assert.equal(new Set(additions.map(item => item.fdcId)).size, additions.length);
  for (const item of additions) {
    const row = foods.get("usda-" + item.fdcId);
    assert.ok(row, item.ru + " is missing from food-data.js");
    assert.equal(row[3], item.ru);
    assert.equal(row[4], item.de);
    assert.ok(row[5].includes("FDC " + item.fdcId) && row[6].includes("FDC " + item.fdcId), item.ru + " needs its source id in both languages");
    assert.equal(nutrients["usda-" + item.fdcId].source.fdcId, item.fdcId);
  }
});

test("added energy matches the macros, alcohol excepted", () => {
  for (const item of additions) {
    const [, , , , , , , protein, fat, carbs, kcal] = foods.get("usda-" + item.fdcId);
    for (const value of [protein, fat, carbs, kcal]) assert.ok(Number.isFinite(value) && value >= 0, item.ru);
    const atwater = protein * 4 + fat * 9 + carbs * 4;
    if (item.noteRu) { assert.ok(kcal > atwater, item.ru + " alcohol must add energy"); continue; }
    assert.ok(Math.abs(kcal - atwater) <= Math.max(12, atwater * 0.2), `${item.ru}: ${kcal} kcal vs ${Math.round(atwater)} from macros`);
  }
});

test("alcoholic drinks carry a warning in both languages", () => {
  for (const item of additions.filter(entry => entry.noteRu)) {
    const row = foods.get("usda-" + item.fdcId);
    assert.ok(/алкогол/i.test(row[5]) && /Alkohol/.test(row[6]), item.ru);
  }
  assert.equal(additions.filter(entry => entry.noteRu).length, 3);
});
