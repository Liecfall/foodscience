"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const nutrition = require("../fit/nutrition-validate.js");
const diary = require("../fit/diary-bridge.js");

const card = (values, extra = {}) => ({ name: "Test", basis: "100g", values, ...extra });
const codes = (values, extra) => nutrition.check(card(values, extra)).map(issue => issue.level + ":" + issue.field + ":" + issue.code);

test("numbers: comma, thousands, less-than, empty is not zero", () => {
  assert.deepEqual(nutrition.parseNumber("12,5"), { value: 12.5 });
  assert.deepEqual(nutrition.parseNumber("1.234,5"), { value: 1234.5 });
  assert.deepEqual(nutrition.parseNumber("1 234.5"), { value: 1234.5 });
  assert.deepEqual(nutrition.parseNumber("<0,5"), { value: 0.5, less: true });
  assert.deepEqual(nutrition.parseNumber("0"), { value: 0 });
  assert.deepEqual(nutrition.parseNumber(""), { value: null });
  for (const bad of ["-1", "1e3", "abc", "O,5", "<", "Infinity"]) assert.deepEqual(nutrition.parseNumber(bad), { error: true }, bad);
});

test("derived values are marked as calculated and never replace stated ones", () => {
  assert.deepEqual(nutrition.derive({ kj: 2252, sodium: 0.0428 }),
    { values: { kj: 2252, sodium: 0.0428, kcal: 538, salt: 0.11 }, calculated: ["kcal", "salt"] });
  assert.deepEqual(nutrition.derive({ kcal: 100, kj: 2252, salt: 1, sodium: 1 }).calculated, []);
});

test("ordinary labels pass without a remark", () => {
  assert.deepEqual(codes({ kcal: 539, kj: 2252, fat: 30.9, satFat: 10.6, carb: 57.5, sugar: 56.3, fiber: 0, protein: 6.3, salt: 0.107, sodium: 0.0428 }), []);
  // Psyllium: far more fibre than carbohydrate is normal on an EU label.
  assert.deepEqual(codes({ kcal: 190, fat: 0.6, carb: 2, fiber: 85, protein: 2, salt: 0.2 }), []);
  assert.deepEqual(codes({}), []);
});

test("impossible values block saving", () => {
  assert.deepEqual(codes({ fat: 101 }), ["error:fat:over100"]);
  assert.deepEqual(codes({ kcal: 901 }), ["error:kcal:kcalHigh"]);
  assert.deepEqual(codes({ carb: 5, sugar: 6 }), ["error:sugar:sugarOverCarb"]);
  assert.deepEqual(codes({ fat: 5, satFat: 6 }), ["error:satFat:satOverFat"]);
  assert.deepEqual(codes({ fat: 40, protein: 40, carb: 30 }), ["error:sum:sumOver"]);
  assert.deepEqual(codes({ protein: -1 }), ["error:protein:number"]);
  assert.deepEqual(codes({}, { name: " " }), ["error:name:name"]);
  assert.deepEqual(codes({}, { basis: "cup" }), ["error:basis:basis"]);
  assert.deepEqual(codes({}, { basis: "serving", servingSize: 0 }), ["error:servingSize:serving"]);
});

test("ranges apply to a serving only once its mass is known", () => {
  assert.deepEqual(codes({ protein: 120 }, { basis: "serving" }), []);
  assert.deepEqual(codes({ protein: 25 }, { basis: "serving", servingSize: 30 }), []);
  assert.deepEqual(codes({ protein: 40 }, { basis: "serving", servingSize: 30 }), ["error:protein:over100"]);
});

test("doubtful values ask for a confirmation", () => {
  assert.deepEqual(codes({ kcal: 100, fat: 20, carb: 20, protein: 20 }), ["warning:kcal:energyMismatch"]);
  assert.deepEqual(codes({ kcal: 100, kj: 100 }), ["warning:kj:kjMismatch"]);
  assert.deepEqual(codes({ salt: 1, sodium: 1 }), ["warning:salt:saltMismatch"]);
  assert.deepEqual(codes({ salt: 0.5 }, { less: { salt: true } }), ["warning:salt:less"]);
});

test("a portion keeps unknown values unknown and only grams count as mass", () => {
  const solid = { id: "fit:abcdefgh", name: "Müsli", brand: "Marke", basis: "100g", values: { kcal: 400, protein: 10, fat: null, carb: 60 } };
  assert.deepEqual(diary.entryFields(solid, 45, { day: "2026-12-22", meal: "breakfast", amountText: "45 g" }),
    { name: "Müsli · Marke", day: "2026-12-22", meal: "breakfast", grams: "45", kcal: "180", p: "4.5", fat: "", carb: "27", fitProductId: "fit:abcdefgh" });

  const drink = { id: "fit:abcdefgh", name: "x".repeat(80), basis: "100ml", values: { kcal: 42 } };
  const poured = diary.entryFields(drink, 250, { day: "2026-12-22", meal: "snack", amountText: "250 ml" });
  assert.equal(poured.grams, "");
  assert.equal(poured.kcal, "105");
  assert.equal(poured.name.length, 80);
  assert.ok(poured.name.endsWith(" (250 ml)"));

  const counted = { id: "fit:abcdefgh", name: "Riegel", basis: "serving", values: { kcal: 190 } };
  assert.equal(diary.unitOf(counted), "serving");
  assert.equal(diary.entryFields(counted, 2, { day: "2026-12-22", meal: "snack", amountText: "2 Port." }).kcal, "380");

  const weighed = { ...counted, servingSize: 50, servingUnit: "g" };
  assert.equal(diary.unitOf(weighed), "g");
  assert.equal(diary.entryFields(weighed, 75, { day: "2026-12-22", meal: "snack", amountText: "75 g" }).kcal, "285");
});
