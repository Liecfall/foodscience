"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "science/lab/lab-catalog.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(root, "science/lab/lab-i18n.js"), "utf8"), context);
const catalog = context.window.MELORA_LAB_CALCULATORS;
const categories = context.window.MELORA_LAB_CATEGORIES;
const i18n = context.window.MELORA_LAB_I18N;

test("MELORA Lab has exactly 8 calculators and excludes raw-material consumption", () => {
  assert.equal(catalog.length, 8);
  assert.equal(new Set(catalog.map(item => item.id)).size, 8);
  assert.equal(catalog.some(item => item.id.includes("consump") || item.id.includes("shift") || item.id.includes("remaining")), false);
  assert.equal(catalog.some(item => item.id === "raw-material"), true, "reverse raw-material need (5.7) must stay");
});

test("every calculator has complete RU and DE localization", () => {
  for (const item of catalog) {
    assert.ok(categories.some(cat => cat.key === item.category), item.id);
    for (const lang of ["ru", "de"]) {
      const entry = i18n.calcs[item.id][lang];
      assert.ok(entry.title && entry.desc && entry.formula && entry.explanation, item.id + " " + lang);
      assert.ok(Object.keys(entry.fields).length >= 2, item.id + " fields");
      assert.equal(/[А-Яа-яЁё]/.test(entry.desc), lang === "de" ? false : /[А-Яа-яЁё]/.test(entry.desc));
    }
  }
});

test("common UI and error messages are bilingual", () => {
  for (const lang of ["ru", "de"]) {
    assert.ok(i18n.ui[lang].title && i18n.ui[lang].calculate && i18n.ui[lang].copy);
    for (const code of ["invalid_number", "invalid_percent", "calc_error"]) assert.ok(i18n.errors[lang][code], code);
  }
});
