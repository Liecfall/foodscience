const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validate } = require("../diary-manual.js");
const diary = require("../diary-storage.js");
const undo = require("../diary-undo.js");
const { totals } = require("../diary-week-logic.js");

const form = { name: "  Плов из кафе ", kcal: "223,5", p: "0", day: "2026-11-28", meal: "lunch" };

test("normalizes decimal values and preserves the difference between zero and missing", () => {
  const expected = { source: "manual", name: "Плов из кафе", kcal: 223.5, p: 0, fat: null, carb: null, grams: null,
    day: "2026-11-28", meal: "lunch" };
  assert.deepEqual(validate(form), { values: expected, errors: {} });
  assert.deepEqual(validate({ ...form, kcal: "223.5" }).values, expected);
  assert.equal(validate({ ...form, grams: "60,5" }).values.grams, 60.5);
  assert.equal(validate({ ...form, p: "1000" }).values.p, 1000);
});

test("rejects invalid manual values and ambiguous input", () => {
  assert.deepEqual(validate({ ...form, name: " ", day: "2026-02-29", meal: "other", fat: "-1",
    p: "1001", carb: "NaN", kcal: "0", grams: "5500" }).errors, {
    name: "manualNameError", kcal: "manualEnergyError", p: "manualMacroError", fat: "manualMacroError",
    carb: "manualMacroError", grams: "massError", day: "dateError", meal: "mealRequired"
  });
  for (const kcal of ["", "-5", "10000,1", "7e2", "1,500.5", "Infinity"]) {
    assert.equal(validate({ ...form, kcal }).errors.kcal, "manualEnergyError");
  }
  assert.equal(validate({ ...form, name: "x".repeat(81) }).errors.name, "manualNameError");
});

test("retains manual data and previous rows across serialization, repeat and undo", () => {
  const storage = new Map();
  const adapter = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  const manual = { ...validate(form).values, id: "manual" };
  const legacy = { id: "old", kcal: 125, p: 15, fat: 2, carb: 3, grams: 100, name: "Old" };
  const repeated = { ...manual, id: "repeated", day: "2026-11-29", meal: "dinner" };
  const entries = [repeated, manual, legacy];
  diary.writeDiary(adapter, entries);
  assert.deepEqual(diary.readDiary(adapter), entries);
  const metrics = totals([manual, legacy]);
  assert.deepEqual(metrics.kcal, { value: 348.5, partial: false });
  assert.deepEqual(metrics.p, { value: 15, partial: false });
  assert.deepEqual(metrics.fat, { value: 2, partial: true });
  const save = rows => { diary.writeDiary(adapter, rows); return true; };
  assert.equal(undo.saveDeletion(adapter, entries, new Set(entries.map(entry => entry.id)), save), true);
  const afterReload = { ...adapter }, current = diary.readDiary(afterReload);
  assert.deepEqual(current, []);
  assert.equal(undo.restoreDeletion(afterReload, current, save).status, "restored");
  assert.deepEqual(diary.readDiary(afterReload), entries);
});
