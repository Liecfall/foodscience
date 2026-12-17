const test = require("node:test");
const assert = require("node:assert/strict");
const ri = require("../reference-intake.js");

test("percent uses the EU reference intake and converts units", () => {
  assert.equal(ri.percent("vitaminC", 40, "mg"), 50);
  assert.equal(ri.percent("vitaminD", 2.5, "µg"), 50);
  assert.equal(ri.percent("calcium", 0.4, "g"), 50);
  assert.equal(ri.percent("vitaminA", 0.4, "mg"), 50);
});

test("percent returns null without a reference, with bad values or unknown units", () => {
  assert.equal(ri.percent("sodium", 100, "mg"), null);
  assert.equal(ri.percent("vitaminC", "x", "mg"), null);
  assert.equal(ri.percent("vitaminC", -1, "mg"), null);
  assert.equal(ri.percent("vitaminC", 5, "IU"), null);
  assert.equal(ri.percent("constructor", 5, "mg"), null);
});

test("label shows traces as <1 and rounds otherwise", () => {
  assert.equal(ri.label(0.2, "de-DE"), "<1 %");
  assert.equal(ri.label(0, "de-DE"), "0 %");
  assert.equal(ri.label(49.6, "de-DE"), "50 %");
  assert.equal(ri.label(null), "");
});

test("every reference key exists in the catalogue labels or the data", () => {
  global.window = {};
  require("../nutrient-labels.js");
  const names = new Set(Object.keys(window.MELORA_NUTRIENT_LABELS.de.names));
  for (const key of Object.keys(ri.RI)) assert.ok(names.has(key), key);
  delete global.window;
});
