const { test } = require("node:test");
const assert = require("node:assert/strict");
const { weekDates, summarizeWeek } = require("../diary-week-logic.js");

test("uses calendar dates across the European spring and fall clock changes", () => {
  const previousTimezone = process.env.TZ;
  process.env.TZ = "Europe/Berlin";
  try {
    assert.deepEqual(weekDates("2026-03-29"),
      ["2026-03-23", "2026-03-24", "2026-03-25", "2026-03-26", "2026-03-27", "2026-03-28", "2026-03-29"]);
    assert.deepEqual(weekDates("2026-10-25", 1),
      ["2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"]);
  } finally {
    if (previousTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimezone;
  }
});

test("rolls across New Year and includes leap day", () => {
  assert.deepEqual(weekDates("2026-01-01"),
    ["2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"]);
  assert.ok(weekDates("2024-03-02").includes("2024-02-29"));
});

test("averages by recorded day, ranks by frequency then mass and excludes incomplete energy from extrema and goal", () => {
  const rows = [
    { day: "2026-11-23", name: "Хлеб", grams: 60, kcal: 223, p: 5, fat: 1, carb: 15 },
    { day: "2026-11-23", name: "Молоко", grams: 100, kcal: 65, p: 5, fat: 2, carb: 8 },
    { day: "2026-11-24", name: "Хлеб", grams: 80, kcal: 200, p: 5, fat: null, carb: 18 },
    { day: "2026-11-25", name: "Чай", grams: 120, kcal: null, p: 0, fat: null, carb: 0 },
    { day: "2026-11-30", name: "Хлеб", grams: 70, kcal: 240, p: 5 }
  ];
  const week = summarizeWeek(rows, "2026-11-29", 0, 220);
  assert.equal(week.recorded, 3);
  assert.deepEqual(week.total.kcal, { value: 488, partial: true });
  assert.deepEqual(week.average.kcal, { value: 488 / 3, partial: true });
  assert.deepEqual(week.average.fat, { value: 1, partial: true });
  assert.deepEqual(week.days[2].totals.kcal, { value: null, partial: true });
  assert.deepEqual(week.top, [
    { name: "Хлеб", grams: 140, count: 2 }, { name: "Чай", grams: 120, count: 1 }, { name: "Молоко", grams: 100, count: 1 }
  ]);
  assert.equal(week.min.day, "2026-11-24");
  assert.equal(week.max.day, "2026-11-23");
  assert.equal(week.atGoal, 1);
  assert.equal(week.incompleteEnergy, true);
});

test("an empty week has seven days and unknown averages", () => {
  const week = summarizeWeek([], "2026-11-29");
  assert.equal(week.days.length, 7);
  assert.equal(week.recorded, 0);
  assert.deepEqual(week.average.kcal, { value: null, partial: false });
  assert.equal(week.atGoal, null);
  assert.equal(week.min, null);
});
