const test = require("node:test");
const assert = require("node:assert/strict");
const { formatVersion } = require("../account-sync-ui.js");

test("diary conflict previews show portion, date and meal even when weights match", () => {
  const entry = { name: "Овсяные хлопья", grams: 150.5, day: "2026-11-28", meal: "breakfast", kcal: 218, p: 6 };
  const local = formatVersion("diary", entry, "ru");
  assert.match(local, /Овсяные хлопья\n150,5 г · 218 ккал/);
  assert.match(local, /2026-11-28 · Завтрак/);
  assert.notEqual(local, formatVersion("diary", { ...entry, meal: "dinner" }, "ru"));
  assert.match(formatVersion("diary", entry, "de"), /2026-11-28 · Frühstück/);
});

test("conflict previews distinguish deleted entries, missing goals and favorites", () => {
  assert.equal(formatVersion("diary", undefined, "ru"), "Записи нет");
  assert.equal(formatVersion("settings", { goal: null }, "de"), "Kein Ziel festgelegt");
  assert.equal(formatVersion("settings", { goal: 2000 }, "de"), "2.000 kcal");
  assert.equal(formatVersion("favorites", undefined, "ru"), "Нет в избранном");
  assert.equal(formatVersion("favorites", { id: "apple" }, "de"), "In Favoriten");
});

test("notes preserve the original content, including line breaks and markup characters", () => {
  const note = "Lunch\n<script>plain text</script>";
  assert.equal(formatVersion("notes", note, "ru"), note);
  assert.equal(formatVersion("notes", "", "de"), "Notizbuch leer");
});

test("manual diary conflict preserves zero and distinguishes missing values", () => {
  const entry = { id: "manual", name: "Плов", source: "manual", kcal: 223.5, p: 0, fat: null, carb: null, grams: null, day: "2026-11-28", meal: "lunch" };
  assert.match(formatVersion("diary", entry, "ru"), /— · 223,5 ккал/);
  assert.match(formatVersion("diary", entry, "de"), /Eiweiß: 0 g · Fett: — · Kohlenhydrate: —/);
});
