"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { parse } = require("../fit/label-parse.js");
const nutrition = require("../fit/nutrition-validate.js");

// The stated values only, so that a test names exactly what was recognised.
const stated = text => Object.fromEntries(Object.entries(parse(text).values).filter(([, value]) => value !== null));

test("a German table: of-which rows, thousands, percentages and ingredients stay apart", () => {
  const label = [
    "Haferdrink Natur", "Zutaten: Wasser, Hafer 11 %, Speisesalz 0,1 %, Sonnenblumenöl.", "",
    "Nährwerte je 100 ml        % RM*",
    "Energie  1.505 kJ / 359 kcal   18 %",
    "Fett 1,5 g 2 %", "davon gesättigte Fettsäuren 0,3 g", "Kohlenhydrate 72,4 g", "davon Zucker <0,5 g",
    "Ballaststoffe 3,9 g", "Eiweiß 7,2 g", "Salz 0,08 g"
  ].join("\n");
  const card = parse(label);
  assert.deepEqual(stated(label), { kcal: 359, kj: 1505, fat: 1.5, satFat: 0.3, carb: 72.4, sugar: 0.5, fiber: 3.9, protein: 7.2, salt: 0.08 });
  assert.deepEqual(card.less, { sugar: true });
  assert.equal(card.basis, "100ml");
  assert.match(card.ingredients, /^Wasser, Hafer 11 %, Speisesalz/);
  assert.equal(card.count, 9);
});

test("a Russian label written as running text, with milligrams of sodium", () => {
  const label = "Пищевая ценность на 100 г: белки – 12,6 г, жиры – 3,3 г, в том числе насыщенные жирные кислоты – 0,7 г, "
    + "углеводы – 62 г, из них сахара – 1,2 г, пищевые волокна – 10 г, натрий – 40 мг. Энергетическая ценность 1320 кДж / 312 ккал";
  assert.deepEqual(stated(label), { kcal: 312, kj: 1320, fat: 3.3, satFat: 0.7, carb: 62, sugar: 1.2, fiber: 10, protein: 12.6, sodium: 0.04 });
  assert.equal(parse(label).basis, "100g");
});

test("an English table with a kJ/kcal pair, a serving and two columns", () => {
  const label = [
    "Nutrition per 100 g per serving (30 g)", "Energy kJ/kcal 1680/400 504/120", "Fat 8 g 2.4 g", "of which saturates 1 g 0.3 g",
    "Carbohydrate 68 g 20 g", "of which sugars 22 g 6.6 g", "Protein 10 g 3 g", "Salt 0.5 g 0.15 g", "Portion 30 g"
  ].join("\n");
  assert.deepEqual(stated(label), { kcal: 400, kj: 1680, fat: 8, satFat: 1, carb: 68, sugar: 22, protein: 10, salt: 0.5 });
  const card = parse(label);
  assert.equal(card.servingSize, 30);
  assert.equal(card.servingUnit, "g");
  assert.equal(card.basis, "100g");
});

test("what is not on the label stays unknown, and odd text invents nothing", () => {
  assert.equal(parse("Fett 3 g\nProtein 5 g").values.carb, null);
  for (const text of ["", "Bio Qualität seit 1928", "Salzbrezeln 250 g", "Fettarm und lecker 2024", null]) {
    assert.equal(parse(text).count, 0, String(text));
  }
});

test("a unit letter read as a 9 leaves the value open", () => {
  assert.equal(parse("Fett 1,59\nKohlenhydrate 72 g\nEiweiß 12 g").values.fat, null);
  assert.equal(parse("Fett 39\nEiweiß 12 g").values.fat, null);
  assert.equal(parse("Fett 1,59 g\nEiweiß 12 g").values.fat, 1.59);
  assert.equal(parse("Fett 0,9\nEiweiß 12 g").values.fat, 0.9);
  // A table that names the unit only in its head keeps its numbers.
  assert.equal(parse("Angaben in g je 100 g\nFett 19\nEiweiß 12").values.fat, 19);
});

test("a parsed table goes through the same checks as a typed card", () => {
  const card = parse("je 100 g\nEnergie 1505 kJ 359 kcal\nFett 1,5 g\nKohlenhydrate 72 g\nEiweiß 12 g");
  assert.deepEqual(nutrition.check({ ...card, name: "Hafer" }).filter(issue => issue.level === "error"), []);
  // "12 g" misread as "129" is caught by the range check, not stored.
  const misread = parse("je 100 g\nEiweiß 129");
  assert.ok(nutrition.check({ ...misread, name: "x" }).some(issue => issue.field === "protein" && issue.level === "error"));
});
