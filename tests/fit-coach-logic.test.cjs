"use strict";

// What a proposal becomes on the site: the day, the food it means, the records that are stored.
const test = require("node:test");
const assert = require("node:assert/strict");
const logic = require("../fit/coach-logic.js");

const food = (ru, de, extra) => ({ key: ru, kind: "catalog", ru, de, kcal: 100, ...extra });
const FOODS = [
  food("Хлеб овсяный", "Haferbrot"), food("Овсяные хлопья", "Haferflocken"), food("Творог", "Quark"), food("Яйцо куриное", "Hühnerei"),
  food("Рисовые хлебцы", "Reiswaffeln"), food("Рис белый, сухой", "Weißer Reis, trocken"), food("Гречка сухая", "Buchweizen, trocken")
];
const first = query => logic.findFoods(query, FOODS)[0]?.ru;

test("words for a food find it in both languages", () => {
  assert.equal(first("овсянка"), "Овсяные хлопья");
  assert.equal(first("яйца"), "Яйцо куриное");
  assert.equal(first("Eier"), "Яйцо куриное");
  assert.equal(first("Magerquark"), "Творог");
  assert.equal(first("Reis"), "Рис белый, сухой");
  assert.equal(first("гречку"), "Гречка сухая");
  assert.equal(first("пельмени"), undefined);
});

test("a resemblance alone is not preselected, and the person's own card wins a tie", () => {
  assert.equal(logic.findFoods("хлеба", FOODS).sure, false);
  const own = food("Творог", "Творог", { key: "fit:own", kind: "card", brand: "Ферма" });
  const found = logic.findFoods("творог", [...FOODS, own]);
  assert.equal(found[0].key, "fit:own");
  assert.equal(found.sure, true);
});

test("days are counted from the person's own date", () => {
  const now = new Date(2026, 11, 31, 23, 50);
  assert.equal(logic.resolveDay("today", now), "2026-12-31");
  assert.equal(logic.resolveDay("tomorrow", now), "2027-01-01");
  assert.equal(logic.resolveDay("yesterday", now), "2026-12-30");
  assert.equal(logic.resolveDay("2027-01-05", now), "2027-01-05");
  assert.equal(logic.resolveDay("2027-02-30", now), "2026-12-31");
});

test("a drafted plan becomes a template and a logged workout a finished session", () => {
  const template = logic.template("fit:aaaaaaaa", { title: "План", exercises: [{ exercise_id: "squat-bodyweight", sets: 3, target: 10, rest_s: 90 }] });
  assert.deepEqual(template, { id: "fit:aaaaaaaa", kind: "template", name: "План", items: [{ exercise: "squat-bodyweight", sets: 3, target: 10 }] });
  const items = [{ exercise_id: "squat-bodyweight", sets: [{ count: 10, weight: 20 }, { count: null, weight: null }] }];
  const session = logic.workout("fit:bbbbbbbb", "Тренировка", items, "2026-12-20", new Date(2026, 11, 22, 10));
  assert.equal(session.endedAt, session.startedAt);
  assert.equal(new Date(session.startedAt).getDate(), 20);
  assert.deepEqual(session.items, [{ exercise: "squat-bodyweight", unit: "reps", skipped: false, sets: [{ count: 10, weight: 20, done: true }] }]);
  assert.equal(logic.workout("fit:cccccccc", "Пусто", [{ exercise_id: "squat-bodyweight", sets: [{ count: null }] }], "2026-12-20", new Date()), null);
});
