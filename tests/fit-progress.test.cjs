"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const logic = require("../fit/progress-logic.js");
const store = require("../fit/fit-store.js");

// Local noon, so the calendar day does not depend on the time zone of the machine.
const at = (month, day) => new Date(2026, month - 1, day, 12);
const set = (count, weight = null, done = true) => ({ count, weight, done });
const workout = (id, when, items, ended = true) => ({
  id: "fit:session-" + id, kind: "session", name: "", startedAt: when.toISOString(),
  endedAt: ended ? when.toISOString() : null, pausedAt: null, pausedMs: 0,
  items: items.map(([exercise, unit, sets]) => ({ exercise, unit, skipped: false, sets }))
});
const squat = (id, when, sets) => workout(id, when, [["goblet-squat", "reps", sets]]);
const newId = () => "fit:progress-new01";

test("weeks start on Monday, include empty ones and count finished workouts only", () => {
  const records = [
    squat("a", at(12, 14), [set(8, 10)]),
    squat("b", at(12, 20), [set(8, 10)]),
    squat("c", at(12, 21), [set(8, 10)]),
    workout("d", at(12, 21), [["plank", "seconds", [set(30)]]], false),
    squat("e", at(1, 5), [set(8, 10)])
  ];
  const weeks = logic.weeks(records, at(12, 23));
  assert.equal(weeks.length, 8);
  assert.deepEqual(weeks.slice(-3), [{ start: "2026-12-07", count: 0 }, { start: "2026-12-14", count: 2 }, { start: "2026-12-21", count: 1 }]);
  assert.equal(weeks.reduce((sum, week) => sum + week.count, 0), 3);
  assert.deepEqual(logic.months(records, at(12, 23), 2), [{ start: "2026-11", count: 0 }, { start: "2026-12", count: 3 }]);
  assert.deepEqual(logic.months([], at(1, 15), 2).map(item => item.start), ["2025-12", "2026-01"]);
});

test("an exercise shows its heaviest weight per workout, oldest first, limited to the latest", () => {
  const records = [
    squat("a", at(12, 1), [set(8, 10), set(6, 12.5)]),
    squat("b", at(12, 3), [set(8, 15), set(8, 20, false)]),
    squat("c", at(12, 5), [set(8)])
  ];
  assert.deepEqual(logic.exercises(records), ["goblet-squat"]);
  const series = logic.series(records, "goblet-squat");
  assert.equal(series.metric, "kg");
  assert.deepEqual(series.points.map(point => point.value), [12.5, 15]); // No weight, no point.
  assert.deepEqual(logic.series(records, "goblet-squat", 1).points.map(point => point.value), [15]);
});

test("without weights the best set counts; minutes are added up", () => {
  const records = [workout("a", at(12, 1), [
    ["plank", "seconds", [set(30), set(45), set(90, null, false)]],
    ["walking", "minutes", [set(10), set(15)]]
  ])];
  assert.deepEqual(logic.exercises(records), ["plank", "walking"]);
  assert.deepEqual(logic.series(records, "plank").points.map(point => point.value), [45]);
  assert.equal(logic.series(records, "plank").metric, "seconds");
  assert.deepEqual(logic.series(records, "walking").points.map(point => point.value), [25]);
  assert.deepEqual(logic.series(records, "bench-press"), { metric: null, points: [] });
});

test("a measurement needs a real day up to today and a plausible number", () => {
  const save = (input, records = []) => logic.entry(records, { date: "2026-12-21", weight: "", waist: "", ...input }, at(12, 21), newId);
  assert.deepEqual(save({}), { error: "empty" });
  assert.deepEqual(save({ weight: "72,4" }).record, { id: "fit:progress-new01", kind: "progress", date: "2026-12-21", weight: 72.4, waist: null });
  for (const date of ["2026-12-22", "2026-02-30", "1999-12-31", "", "21.12.2026"]) assert.deepEqual(save({ date, weight: "70" }), { error: "date" }, date);
  for (const weight of ["5", "401", "-70", "семьдесят", "<70"]) assert.deepEqual(save({ weight }), { error: "weight" }, weight);
  assert.deepEqual(save({ weight: "70", waist: "3" }), { error: "waist" });
});

test("saving the same day again completes it instead of adding a second entry", () => {
  const old = { id: "fit:progress-old01", kind: "progress", date: "2026-12-21", weight: 72, waist: null };
  const next = logic.entry([old], { date: "2026-12-21", weight: "", waist: "80" }, at(12, 21), newId);
  assert.deepEqual(next.record, { ...old, waist: 80 });
});

test("measurements come out sorted, broken values are dropped and the store accepts them", () => {
  const records = [
    { id: "fit:progress-b0002", kind: "progress", date: "2026-12-10", weight: 71, waist: 80 },
    { id: "fit:progress-a0001", kind: "progress", date: "2026-12-01", weight: 72, waist: "wide" },
    { id: "fit:progress-c0003", kind: "progress", date: "nonsense", weight: 70 },
    { id: "fit:progress-d0004", kind: "progress", date: "2026-12-02", weight: 9999 }
  ];
  assert.deepEqual(logic.measurements(records).map(item => [item.date, item.weight, item.waist]), [["2026-12-01", 72, null], ["2026-12-10", 71, 80]]);
  const memory = new Map();
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
  assert.ok(store.save(storage, "", logic.measurement(records[0])));
  assert.equal(store.records(storage, "", "progress").length, 1);
});
