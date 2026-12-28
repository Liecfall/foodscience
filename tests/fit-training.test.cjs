"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const catalogue = require("../fit/exercises-data.js");
const logic = require("../fit/training-logic.js");
const store = require("../fit/fit-store.js");
const profile = require("../fit/fit-profile-logic.js");

const at = minutes => new Date(Date.UTC(2026, 11, 21, 10, minutes));
const ID = "fit:0123456789abcdef";
const plan = { id: "fit:template-0001", kind: "template", name: "Ganzkörper", items: [
  { exercise: "goblet-squat", sets: 2, target: 12 }, { exercise: "plank", sets: 1, target: 30 }
] };

test("the catalogue has about 40 exercises with unique ids and both languages", () => {
  assert.ok(catalogue.ALL.length >= 40);
  assert.equal(new Set(catalogue.ALL.map(item => item.id)).size, catalogue.ALL.length);
  for (const item of catalogue.ALL) {
    assert.match(item.id, /^[a-z-]{3,40}$/);
    assert.ok(catalogue.GROUPS.includes(item.group), item.id);
    assert.ok(profile.EQUIPMENT.includes(item.equipment), item.id);
    assert.ok(["reps", "seconds", "minutes"].includes(item.unit), item.id);
    for (const language of ["ru", "de"]) {
      assert.ok(item[language].name.length > 1 && item[language].hint.length > 10, item.id + " " + language);
    }
    assert.doesNotMatch(item.de.name + item.de.hint, /[А-Яа-яЁё]/, item.id);
    assert.notEqual(item.ru.hint, item.de.hint, item.id);
  }
  for (const group of catalogue.GROUPS) assert.ok(catalogue.ALL.some(item => item.group === group), group);
  // Someone without any equipment still gets exercises for the basics.
  for (const group of ["legs", "chest", "back", "core", "cardio", "mobility"]) {
    assert.ok(catalogue.ALL.some(item => item.group === group && item.equipment === "none"), group);
  }
});

test("typed numbers: empty stays empty, odd input is refused", () => {
  assert.deepEqual(logic.parseCount("", "reps"), { value: null });
  assert.deepEqual(logic.parseCount("12", "reps"), { value: 12 });
  for (const bad of ["0", "-1", "1,5", "abc", "<5", "5000"]) assert.equal(logic.parseCount(bad, "reps").error, true, bad);
  assert.deepEqual(logic.parseWeight("22,5"), { value: 22.5 });
  assert.deepEqual(logic.parseWeight("0"), { value: 0 });
  for (const bad of ["-2", "1001", "x"]) assert.equal(logic.parseWeight(bad).error, true, bad);
});

test("a workout from a template starts with the planned sets, none ticked", () => {
  const session = logic.start(ID, plan.name, plan, at(0));
  assert.equal(session.items.length, 2);
  assert.deepEqual(session.items[0].sets, [{ count: 12, weight: null, done: false }, { count: 12, weight: null, done: false }]);
  assert.equal(session.items[1].unit, "seconds");
  assert.equal(logic.doneSets(session), 0);
  assert.equal(logic.allSets(session), 3);
  assert.deepEqual(logic.start(ID, "Тренировка", null, at(0)).items, []);
});

test("pauses do not count as training time", () => {
  let session = logic.start(ID, "x", plan, at(0));
  session = logic.pause(session, at(10));
  assert.equal(logic.elapsed(session, at(25)), 10 * 60000);
  assert.equal(logic.pause(session, at(20)).pausedAt, session.pausedAt);
  session = logic.resume(session, at(25));
  assert.equal(logic.elapsed(session, at(30)), 15 * 60000);
  assert.equal(logic.resume(session, at(40)), session);
});

test("finishing keeps only ticked sets, and only once", () => {
  let session = logic.start(ID, "x", plan, at(0));
  assert.equal(logic.finish(session, at(5)), null);
  session = logic.editSet(session, 0, 1, { done: true, weight: 20 });
  session = logic.editSet(session, 1, 0, { done: true });
  session = logic.setSkipped(session, 1, true);
  session = logic.pause(session, at(20));
  const done = logic.finish(session, at(30));
  assert.deepEqual(done.items, [{ exercise: "goblet-squat", unit: "reps", skipped: false, sets: [{ count: 12, weight: 20, done: true }] }]);
  assert.equal(done.pausedAt, null);
  assert.equal(logic.elapsed(done, at(90)), 20 * 60000);
  assert.equal(logic.finish(done, at(90)), done);
});

test("sets and exercises stay inside their limits", () => {
  let session = logic.start(ID, "x", null, at(0));
  for (let i = 0; i < 25; i++) session = logic.addExercise(session, "goblet-squat");
  assert.equal(session.items.length, logic.LIMITS.items);
  for (let i = 0; i < 30; i++) session = logic.addSet(session, 0);
  assert.equal(session.items[0].sets.length, logic.LIMITS.sets);
  for (let i = 0; i < 30; i++) session = logic.removeSet(session, 0);
  assert.equal(session.items[0].sets.length, 1);
  assert.equal(logic.addExercise(logic.start(ID, "x", null, at(0)), "no-such-exercise").items.length, 0);
});

test("the largest possible workout still fits into one stored record", () => {
  let session = logic.start(ID, "Ä".repeat(60), null, at(0));
  for (let i = 0; i < logic.LIMITS.items; i++) session = logic.addExercise(session, "romanian-deadlift");
  for (let index = 0; index < logic.LIMITS.items; index++) {
    for (let i = 0; i < logic.LIMITS.sets; i++) session = logic.addSet(session, index);
    for (let set = 0; set < logic.LIMITS.sets; set++) session = logic.editSet(session, index, set, { count: 1000, weight: 999.75, done: true });
  }
  assert.equal(store.isRecord(logic.finish(session, at(60))), true);
  assert.equal(store.isRecord(session), true);
});

test("a repeated workout keeps the numbers and clears the ticks", () => {
  let old = logic.start(ID, "Beine", plan, at(0));
  old = logic.finish(logic.editSet(old, 0, 0, { done: true, weight: 24, count: 8 }), at(30));
  const next = logic.repeat("fit:fedcba9876543210", old, at(60));
  assert.equal(next.id, "fit:fedcba9876543210");
  assert.equal(next.endedAt, null);
  assert.equal(next.name, "Beine");
  assert.deepEqual(next.items[0].sets, [{ count: 8, weight: 24, done: false }]);
});

test("damaged or foreign records are read safely", () => {
  const session = logic.session({ id: ID, kind: "session", name: 5, startedAt: "yesterday", pausedMs: -5, items: [
    { exercise: "goblet-squat", unit: "miles", sets: [{ count: "12", weight: -1, done: "yes" }] }, { exercise: 7 }, null
  ] });
  assert.equal(session.name, "");
  assert.equal(session.pausedMs, 0);
  assert.deepEqual(session.items, [{ exercise: "goblet-squat", unit: "reps", skipped: false, sets: [{ count: null, weight: null, done: false }] }]);
  assert.equal(logic.elapsed(session, at(0)) >= 0, true);
  assert.deepEqual(logic.template({ items: "no" }).items, []);
});

test("unfinished and finished workouts are listed apart, newest first", () => {
  const first = logic.start("fit:aaaaaaaaaaaaaaaa", "1", plan, at(0));
  const second = logic.finish(logic.editSet(logic.start("fit:bbbbbbbbbbbbbbbb", "2", plan, at(5)), 0, 0, { done: true }), at(9));
  const third = logic.start("fit:cccccccccccccccc", "3", plan, at(10));
  assert.deepEqual(logic.running([first, second, third]).map(item => item.name), ["3", "1"]);
  assert.deepEqual(logic.history([first, second, third]).map(item => item.name), ["2"]);
});

const planned = record => [record.dates || [], record.weekdays || []];

test("a template keeps only real planned weekdays and dates", () => {
  const read = logic.template({ ...plan, weekdays: [6, 0, 0, 7, "1", -1], dates: ["2026-12-31", "2026-02-30", "soon", "2026-12-24", "2026-12-24"] });
  assert.deepEqual(read.weekdays, [0, 6]);
  assert.deepEqual(read.dates, ["2026-12-24", "2026-12-31"]);
  assert.ok(!("weekdays" in logic.template(plan)) && !("dates" in logic.template(plan)), "an unplanned template stays as it was");
});

test("a day is planned once or every week, and taken off again", () => {
  const today = "2026-12-22"; // A Tuesday.
  assert.equal(logic.weekday(today), 1);
  const once = logic.planDay({ ...plan, dates: ["2026-12-01"] }, "2026-12-24", false, today);
  assert.deepEqual(planned(once), [["2026-12-24"], []], "the past date is dropped");
  const weekly = logic.planDay(once, "2026-12-31", true, today);
  assert.deepEqual(planned(weekly), [[], [3]], "single Thursdays give way to every Thursday");
  assert.deepEqual(planned(logic.planDay(weekly, "2027-01-07", false, today)), [[], [3]], "already planned");
  assert.deepEqual(planned(logic.unplanDay(weekly, "2027-01-07")), [[], []]);
  assert.deepEqual(planned(logic.unplanDay(once, "2026-12-24")), [[], []]);
  const full = { ...plan, dates: Array.from({ length: 60 }, (_, at) => logic.dayKey(new Date(2027, 0, at + 1))) };
  assert.equal(logic.planDay(full, "2027-06-01", false, today), null);
  assert.equal(logic.planDay(full, "2027-01-05", false, today).dates.length, 60);
});

test("a month is laid out in weeks from Monday", () => {
  const weeks = logic.monthGrid(2026, 11);
  assert.equal(weeks.length, 5);
  assert.deepEqual(weeks[0], [null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
  assert.deepEqual(weeks[4], ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
  assert.equal(logic.monthGrid(2027, 1).length, 4);
  assert.equal(logic.monthGrid(2028, 1).flat().filter(Boolean).length, 29);
});

test("a day shows finished workouts, and plans only from today on", () => {
  const done = logic.finish(logic.editSet(logic.start("fit:dddddddddddddddd", plan.name, plan, at(0)), 0, 0, { done: true }), at(9));
  const day = logic.dayKey(at(0));
  const other = logic.template({ ...plan, id: "fit:template-0002", name: "Beine", weekdays: [logic.weekday(day)] });
  const same = logic.template({ ...plan, weekdays: [logic.weekday(day)] });
  const past = logic.history([done]);
  assert.deepEqual(logic.dayPlan(past, [same, other], day, day).done.map(item => item.name), [plan.name]);
  assert.deepEqual(logic.dayPlan(past, [same, other], day, day).planned.map(item => item.name), ["Beine"], "a finished plan is not offered twice");
  assert.deepEqual(logic.dayPlan(past, [same, other], day, "2099-01-01").planned, []);
});
