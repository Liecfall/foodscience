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

test("parses German commas and English dots, rejects junk", () => {
  assert.equal(F.parseNumber("2,5"), 2.5);
  assert.equal(F.parseNumber("2.5"), 2.5);
  assert.equal(F.parseNumber(" 1 000,25 "), 1000.25);
  assert.ok(Number.isNaN(F.parseNumber("2,5,1")));
  assert.ok(Number.isNaN(F.parseNumber("abc")));
  assert.ok(Number.isNaN(F.parseNumber("")));
  assert.ok(Number.isNaN(F.parseNumber("Infinity")));
});

test("mass unit conversion uses one base unit", () => {
  assert.equal(F.toKg(1000, "g"), 1);
  assert.equal(F.toKg(1, "t"), 1000);
  assert.equal(F.fromKg(1, "g"), 1000);
  assert.equal(F.fromKg(1000, "t"), 1);
  assert.throws(() => F.toKg(1, "l"));
});

test("scaling control example: 10 kg -> 50 kg, factor 5", () => {
  const result = M.scaleRecipe(10, 50, [{ name: "water", mass: 6 }, { name: "salt", mass: 0.2 }]);
  assert.equal(result.factor, 5);
  assert.deepEqual(result.rows.map(row => row.mass), [30, 1]);
  assert.equal(result.total, 31);
  assert.equal(result.difference, -19);
});

test("scaling validates zero base and negative ingredients", () => {
  assert.throws(() => M.scaleRecipe(0, 50, [{ mass: 1 }]));
  assert.throws(() => M.scaleRecipe(10, 50, [{ mass: -1 }]));
  assert.throws(() => M.scaleRecipe(10, 50, []));
});

test("mass fraction control example: 200 g in 10 kg = 2%", () => {
  const result = M.massFraction(0.2, 10);
  assert.equal(result.percent, 2);
  const reverse = M.massForFraction(2, 10);
  assert.equal(reverse.componentMass, 0.2);
  assert.throws(() => M.massFraction(1, 0));
  assert.throws(() => M.massForFraction(101, 10));
});
