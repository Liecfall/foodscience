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
const F = context.window.MeloraLabFormat;
const M = context.window.MeloraLabMath;

test("mass fraction above 100% is rejected", () => {
  assert.throws(() => M.massFraction(11, 10), /exceeds/);
});

test("yield above incoming mass is flagged as a material-balance violation", () => {
  assert.equal(M.yieldAndLoss(100, 120).exceedsInput, true);
  assert.equal(M.yieldAndLoss(100, 80).exceedsInput, false);
});

test("unit count must be a positive integer", () => {
  assert.throws(() => M.cost([{ mass: 1, pricePerKg: 1 }], 0, 1, 2.5), /integer/);
  assert.equal(M.cost([{ mass: 1, pricePerKg: 1 }], 0, 1, 3).costPerUnit, 1 / 3);
});

test("mass limit is checked after unit conversion", () => {
  assert.equal(F.validateMass("999999999", "t").code, "too_large");
  assert.equal(F.validateMass("999999999", "g").ok, true);
});

test("NaN is not silently treated as zero", () => {
  assert.throws(() => M.yieldAndLoss(100, 50, NaN));
  assert.throws(() => M.cost([{ mass: 1, pricePerKg: 1 }], NaN, 1));
});

test("mixing two solutions uses mass balance", () => {
  assert.equal(M.mixSolutions(10, 20, 10, 0).percent, 10);
  assert.equal(M.mixSolutions(10, 10, 10, 30).percent, 20);
});

test("scaling reports mismatch between base mass and ingredient sum", () => {
  const result = M.scaleRecipe(10, 50, [{ mass: 6 }, { mass: 3 }]);
  assert.equal(result.baseMismatch, -1);
});
