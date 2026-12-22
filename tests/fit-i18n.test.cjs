const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dictionary, t } = require("../fit/fit-i18n.js");
const profile = require("../fit/fit-profile-logic.js");

test("every key exists in Russian and German with text", () => {
  const ru = Object.keys(dictionary.ru).sort();
  const de = Object.keys(dictionary.de).sort();
  assert.deepEqual(de, ru);
  for (const language of ["ru", "de"]) {
    for (const [key, value] of Object.entries(dictionary[language])) {
      assert.equal(typeof value, "string", language + "." + key);
      assert.ok(value.trim().length > 0, language + "." + key + " is empty");
    }
  }
});

test("German strings are not copies of the Russian ones and contain no Cyrillic", () => {
  for (const [key, value] of Object.entries(dictionary.de)) {
    assert.doesNotMatch(value, /[А-Яа-яЁё]/, "de." + key);
  }
  for (const [key, value] of Object.entries(dictionary.ru)) {
    if (key !== "menu" && key !== "title") assert.notEqual(value, dictionary.de[key], key);
  }
});

test("profile option labels exist for every enum value", () => {
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  for (const value of profile.EXPERIENCE) assert.ok(dictionary.ru["exp" + cap(value)], value);
  for (const value of profile.GOALS) assert.ok(dictionary.ru["goal" + cap(value)], value);
  for (const value of profile.EQUIPMENT) assert.ok(dictionary.ru["eq" + cap(value)], value);
});

test("t falls back to the key and to Russian", () => {
  assert.equal(t("nope", "de"), "nope");
  assert.equal(t("save", "xx"), dictionary.ru.save);
  assert.equal(t("save", "de"), dictionary.de.save);
});
