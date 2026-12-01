"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {}, Intl };
vm.runInNewContext(fs.readFileSync(path.join(root, "science/lab/lab-format.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "science/lab/lab-math.js"), "utf8"), context);
const M = context.window.MeloraLabMath;

test("yield control example: 100 kg input, 85 kg output = 85%", () => {
  const result = M.yieldAndLoss(100, 85);
  assert.equal(result.yieldPercent, 85);
  assert.equal(result.difference, 15);
});

test("yield accounts for added water and states it explicitly", () => {
  const result = M.yieldAndLoss(90, 100, 10);
  assert.equal(result.totalIn, 100);
  assert.equal(result.yieldPercent, 100);
  assert.equal(result.addedMass, 10);
});

test("raw material control example: 85 kg output at 85% needs 100 kg", () => {
  const result = M.rawMaterialNeed(85, 85);
  assert.equal(result.inputMass, 100);
  assert.equal(result.losses, 15);
  assert.throws(() => M.rawMaterialNeed(85, 0));
  assert.throws(() => M.rawMaterialNeed(85, 110));
});

test("cost separates material and additional costs", () => {
  const result = M.cost([{ mass: 2, pricePerKg: 5 }, { mass: 3, pricePerKg: 2 }], 4, 4, 20);
  assert.equal(result.materialCost, 16);
  assert.equal(result.additionalCost, 4);
  assert.equal(result.totalCost, 20);
  assert.equal(result.costPerKg, 5);
  assert.equal(result.costPerUnit, 1);
});

test("cost validates empty ingredients, zero output and negative prices", () => {
  assert.throws(() => M.cost([], 0, 1));
  assert.throws(() => M.cost([{ mass: 1, pricePerKg: 2 }], 0, 0));
  assert.throws(() => M.cost([{ mass: 1, pricePerKg: -2 }], 0, 1));
});
