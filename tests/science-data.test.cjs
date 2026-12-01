"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "science/science-data.js"), "utf8"), context);
const additives = context.window.MELORA_ADDITIVES;
const categories = context.window.MELORA_ADDITIVE_CATEGORIES;

test("20 unique additives with mandatory fields and sources", () => {
  assert.equal(additives.length, 20);
  assert.equal(new Set(additives.map(item => item.eNumber)).size, 20);
  for (const item of additives) {
    assert.match(item.id, /^e[0-9]+[a-z]?$/);
    assert.match(item.eNumber, /^E \d+[a-z]?$/);
    for (const field of ["names", "synonyms", "description", "function", "uses", "notes"]) {
      assert.ok(item[field] && item[field].ru && item[field].de, item.id + " field " + field);
    }
    assert.ok(categories.some(cat => cat.key === item.category), item.id + " category");
    assert.ok(item.sources.length >= 2, item.id + " sources");
    for (const source of item.sources) {
      assert.match(source.url, /^https:\/\//);
      assert.ok(source.title && source.publisher, item.id + " source title");
    }
    assert.equal(item.checkedAt, "2026-12-01");
    assert.equal(item.editorialStatus, "checked");
    assert.equal(item.regulatory.jurisdiction, "EU");
  }
});

test("no unverified safety claims or numeric limits", () => {
  const text = JSON.stringify(additives).toLowerCase();
  assert.equal(text.includes("adi "), false, "ADI values must not be invented");
  assert.equal(text.includes("мг/кг"), false, "legal limits must not be invented");
  assert.equal(text.includes("безопасна"), false);
  assert.equal(text.includes("вредна"), false);
});

test("E-number candidates from the task are all present", () => {
  const expected = ["E 100", "E 160a", "E 200", "E 202", "E 211", "E 250", "E 300", "E 322", "E 330", "E 331", "E 338", "E 407", "E 410", "E 412", "E 415", "E 440", "E 450", "E 471", "E 500", "E 621"];
  const actual = additives.map(item => item.eNumber);
  for (const eNumber of expected) assert.ok(actual.includes(eNumber), eNumber);
});


test("German fields are original translations, not copied Russian", () => {
  for (const item of additives) {
    const text = [item.description.de, item.function.de, item.uses.de, item.notes.de, item.mechanism ? item.mechanism.de : ""].join(" ");
    assert.equal(/[А-Яа-яЁё]/.test(text), false, item.id + " DE text contains Cyrillic");
    assert.notEqual(item.description.de, item.description.ru, item.id + " description must differ");
    assert.notEqual(item.function.de, item.function.ru, item.id + " function must differ");
    assert.ok(item.description.de.length > 20, item.id + " DE description too short");
  }
});
