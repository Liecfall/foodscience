"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "science/technology/technology-data.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "science/technology/glossary-data.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "science/technology/technology-logic.js"), "utf8"), context);
const tech = context.window.MELORA_TECHNOLOGIES;
const glossary = context.window.MELORA_GLOSSARY;
const logic = context.window.MeloraTechnologyLogic;
const categories = context.window.MELORA_TECH_CATEGORIES;

test("12 technology articles with unique ids and valid categories", () => {
  assert.equal(tech.length, 12);
  assert.equal(new Set(tech.map(item => item.id)).size, 12);
  for (const item of tech) {
    assert.ok(categories.some(cat => cat.key === item.category), item.id + " category");
  }
});

test("every article has required bilingual fields and original German text", () => {
  for (const item of tech) {
    for (const field of ["names", "simple", "professional", "principle", "purpose", "equipment", "applications", "effects", "limitations"]) {
      assert.ok(item[field] && item[field].ru && item[field].de, item.id + " " + field);
    }
    assert.ok(Array.isArray(item.stages) && item.stages.length >= 2, item.id + " stages");
    for (const field of ["parameters", "advantages", "limitations"]) {
      const value = item[field];
      const ok = (Array.isArray(value) && value.length >= 1) || (value && value.ru && value.de);
      assert.ok(ok, item.id + " " + field);
    }
    const de = [item.simple.de, item.professional.de, item.principle.de, item.purpose.de].join(" ");
    assert.equal(/[А-Яа-яЁё]/.test(de), false, item.id + " DE Cyrillic");
    assert.notEqual(item.simple.de, item.simple.ru, item.id);
    assert.ok(item.stages.length >= 3, item.id + " stages");
  }
});

test("sources are official and related links resolve", () => {
  const ids = new Set(tech.map(item => item.id));
  for (const item of tech) {
    assert.ok(item.sources.length >= 2, item.id + " sources");
    for (const source of item.sources) {
      assert.match(source.url, /^https:\/\//);
      assert.ok(source.title && source.publisher, item.id);
    }
    for (const related of item.related) assert.ok(ids.has(related), item.id + " related " + related);
    assert.equal(item.checkedAt, "2026-12-01");
  }
});

test("glossary has 30 unique terms with bilingual definitions", () => {
  assert.equal(glossary.length, 30);
  assert.equal(new Set(glossary.map(term => term.id)).size, 30);
  const ids = new Set(tech.map(item => item.id));
  for (const term of glossary) {
    assert.ok(term.ru && term.de && term.definition.ru && term.definition.de, term.id);
    assert.equal(/[А-Яа-яЁё]/.test(term.definition.de), false, term.id);
    for (const related of term.related) assert.ok(ids.has(related), term.id + " related " + related);
  }
});

test("search, filters, comparison and glossary search work", () => {
  assert.ok(logic.search(tech, "пастер", "ru").length >= 1);
  assert.ok(logic.search(tech, "пастер", "ru").some(item => item.id === "pasteurisation"));
  assert.equal(logic.search(tech, "Trocknung", "de").length, 1);
  assert.equal(logic.byCategory(tech, "heat").length, 3);
  const rows = logic.compareRows(tech[0], tech[1]);
  assert.equal(rows.length, 6);
  for (const row of rows) assert.ok(row.left && row.right && row.ru && row.de);
  assert.ok(logic.glossarySearch("эмульсия").length >= 1);
  assert.equal(logic.glossarySearch("Viskosität").length, 1);
});
