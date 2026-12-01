"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "science/allergens/allergen-data.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "science/allergens/allergen-exceptions.js"), "utf8"), context);
const allergens = context.window.MELORA_ALLERGENS;
const source = context.window.MELORA_ALLERGEN_SOURCE;

test("14 EU allergen groups with unique ids and numbers", () => {
  assert.equal(allergens.length, 14);
  assert.equal(new Set(allergens.map(item => item.id)).size, 14);
  assert.equal(allergens.map(item => item.number).sort((a, b) => a - b).join(","), "1,2,3,4,5,6,7,8,9,10,11,12,13,14");
});

test("required RU/DE fields and original German text", () => {
  for (const item of allergens) {
    for (const field of ["names", "description", "examples", "labeling"]) {
      assert.ok(item[field] && item[field].ru && item[field].de, item.id + " " + field);
    }
    assert.ok(Array.isArray(item.synonyms.ru) && item.synonyms.ru.length > 0, item.id + " ru synonyms");
    assert.ok(Array.isArray(item.synonyms.de) && item.synonyms.de.length > 0, item.id + " de synonyms");
    const de = [item.description.de, item.examples.de, item.labeling.de].join(" ");
    assert.equal(/[А-Яа-яЁё]/.test(de), false, item.id + " DE contains Cyrillic");
    assert.notEqual(item.description.de, item.description.ru, item.id);
  }
});

test("official sources are linked", () => {
  assert.match(source.regulation.url, /eur-lex\.europa\.eu/);
  assert.match(source.regulation.title, /1169\/2011/);
  assert.match(source.guidance.url, /^https:\/\/food\.ec\.europa\.eu/);
});


test("statutory labelling exceptions exist for all 14 groups", () => {
  const exceptions = context.window.MELORA_ALLERGEN_EXCEPTIONS;
  for (const item of allergens) {
    assert.ok(exceptions[item.id], item.id + " exceptions missing");
    assert.ok(exceptions[item.id].ru && exceptions[item.id].de, item.id);
    assert.equal(/[А-Яа-яЁё]/.test(exceptions[item.id].de), false, item.id + " DE Cyrillic");
  }
  assert.match(context.window.MELORA_ALLERGEN_EXCEPTION_NOTE.ru, /не означает|безопасен/i);
});
