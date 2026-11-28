const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const { createTeaFinder } = require("../tea-logic.js");

const window = {};
runInNewContext(readFileSync(join(__dirname, "../tea-data.js"), "utf8"), { window });
const teas = Array.from(window.MELORALAB_TEAS);
const findTea = createTeaFinder(teas);

test("matches tea names with or without German and Russian diacritics", () => {
  assert.ok(findTea("Grüner Tee").length > 0);
  assert.deepEqual(findTea("  Gruner Tee "), findTea("Grüner Tee"));
  assert.ok(findTea("Зелёный чай").length > 0);
  assert.deepEqual(findTea("Зеленый чай"), findTea("Зелёный чай"));
});

test("keeps digits and applies a tea category to matching results", () => {
  const matched = findTea("80");
  assert.ok(matched.length > 0 && matched.length < teas.length);
  assert.ok(matched.every(row => row.join(" ").includes("80")));
  const category = "Зелёный чай";
  assert.ok(findTea("Sencha", category).some(row => row[3] === "Sencha"));
  assert.ok(findTea("Sencha", category).every(row => row[0] === category));
  assert.deepEqual(findTea("  "), teas);
});
