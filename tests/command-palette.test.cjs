const test = require("node:test");
const assert = require("node:assert/strict");
const { search } = require("../command-palette.js");
const finder = require("../text-search.js");

const foods = [
  ["chicken", "meat", "", "Куриная грудка", "Hähnchenbrust", "", "", 23.1, 1.2, 0, 110],
  ["apple", "fruit", "", "Яблоко", "Apfel", "", "", 0.3, 0.2, 11.4, 52],
  ["applesauce", "fruit", "", "Яблочное пюре", "Apfelmus", "", "", 0.2, 0.1, 12, 50]
];
const sections = [{ id: "diary", label: "Tagebuch" }, { id: "science", label: "Lebensmittelwissenschaft" }];

test("empty query lists the sections and no foods", () => {
  const result = search("  ", foods, sections, "de", finder);
  assert.equal(result.sections.length, 2);
  assert.deepEqual(result.foods, []);
});

test("finds foods in both languages, umlauts and typos included", () => {
  assert.equal(search("haehnchen", foods, sections, "de", finder).foods[0][0], "chicken");
  assert.equal(search("куриная", foods, sections, "ru", finder).foods[0][0], "chicken");
  assert.equal(search("aepfel", foods, sections, "de", finder).foods[0][0], "apple");
});

test("names that start with the query come first", () => {
  assert.deepEqual(search("apf", foods, sections, "de", finder).foods.map(row => row[0]), ["apple", "applesauce"]);
});

test("sections are matched by their label", () => {
  assert.deepEqual(search("tage", foods, sections, "de", finder).sections.map(item => item.id), ["diary"]);
});
