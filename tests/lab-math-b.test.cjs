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

test("dilution: 10 kg 20% + 10 kg water = 10%", () => {
  const result = M.dilutedConcentration(10, 20, 10);
  assert.equal(result.soluteMass, 2);
  assert.equal(result.totalMass, 20);
  assert.equal(result.percent, 10);
});

test("water needed to reach a target concentration", () => {
  const result = M.waterToReachConcentration(10, 20, 10);
  assert.equal(result.waterMass, 10);
  assert.equal(result.finalMass, 20);
  assert.throws(() => M.waterToReachConcentration(10, 10, 10));
  assert.throws(() => M.waterToReachConcentration(10, 10, 20));
});

test("dry matter control example: 100 kg at 80% moisture has 20 kg dry matter", () => {
  const result = M.dryMatter(100, 80);
  assert.equal(result.dryMass, 20);
  assert.equal(result.waterMass, 80);
  assert.equal(result.dryPercent, 20);
});

test("water removal conserves dry matter", () => {
  const result = M.massAfterWaterRemoval(100, 80, 50);
  assert.equal(result.dryMass, 20);
  assert.equal(result.finalMass, 40);
  assert.equal(result.removedWater, 60);
  assert.throws(() => M.massAfterWaterRemoval(100, 50, 60));
});

test("material balance shows unexplained difference, not losses", () => {
  const result = M.materialBalance({ inputs: [{ mass: 100 }], additional: [], product: [{ mass: 85 }], waste: [{ mass: 10 }], residual: [{ mass: 3 }] });
  assert.equal(result.totalIn, 100);
  assert.equal(result.totalOut, 98);
  assert.equal(result.difference, 2);
  assert.equal(result.unexplained, 2);
  assert.equal(result.balanced, false);
});

test("material balance accepts a balanced case", () => {
  const result = M.materialBalance({ inputs: [{ mass: 50 }], additional: [{ mass: 10 }], product: [{ mass: 55 }], waste: [{ mass: 5 }], residual: [] });
  assert.equal(result.totalIn, 60);
  assert.equal(result.totalOut, 60);
  assert.equal(result.balanced, true);
  assert.equal(result.unexplained, 0);
});
