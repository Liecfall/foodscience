"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parse, serialize, plan, enabled, toRemoteRow, FLAG_KEY } = require("../dish-sync.js");

const dish = (id, name, updatedAt = "2026-12-01T10:00:00.000Z") => ({ id, name, ingredients: [{ foodId: "chicken", grams: 120 }], eaten: 1, updatedAt });

test("flag is off unless explicitly enabled", () => {
  const storage = { getItem: key => (key === FLAG_KEY ? null : null) };
  assert.equal(enabled(storage), false);
  assert.equal(enabled({ getItem: () => "1" }), true);
  assert.equal(enabled({ getItem: () => { throw new Error("blocked"); } }), false);
});

test("parse keeps version, items and undo; rejects broken snapshots", () => {
  assert.deepEqual(parse(null), { version: 1, items: [], undo: null });
  const raw = serialize([dish("a", "A")], { item: dish("b", "B"), index: 0 });
  const parsed = parse(raw);
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.undo.item.id, "b");
  assert.throws(() => parse('{"version":2,"items":[]}'));
  assert.throws(() => parse('{"version":1}'));
  assert.throws(() => parse("not json"));
});

test("serialize round-trips without losing the undo journal", () => {
  const undo = { item: dish("b", "B"), index: 2 };
  const raw = serialize([dish("a", "A")], undo);
  assert.deepEqual(parse(raw).undo, undo);
});

test("a recipe created locally is inserted once", () => {
  const local = [dish("a", "A")];
  const result = plan({ base: [], local, remote: [] });
  assert.equal(result.operations.length, 1);
  assert.equal(result.operations[0].action, "insert");
  assert.equal(result.merged.length, 1);
  assert.equal(result.conflicts.length, 0);
});

test("a recipe created on another device is merged without writes", () => {
  const result = plan({ base: [], local: [], remote: [dish("a", "A")] });
  assert.equal(result.operations.length, 0);
  assert.equal(result.merged[0].id, "a");
});

test("unknown base never deletes local or cloud recipes", () => {
  const local = [dish("a", "A")];
  const remote = [dish("b", "B")];
  const result = plan({ base: null, local, remote });
  assert.equal(result.operations.length, 1);
  assert.equal(result.operations[0].action, "insert");
  assert.equal(result.merged.length, 2);
});

test("editing the same recipe on two devices is a conflict", () => {
  const base = [dish("a", "A")];
  const result = plan({ base, local: [dish("a", "A local")], remote: [dish("a", "A cloud")] });
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.operations.length, 0);
});

test("local delete against cloud edit is a conflict and does not resurrect silently", () => {
  const base = [dish("a", "A")];
  const result = plan({ base, local: [], remote: [dish("a", "A edited")] });
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.operations.length, 0);
});

test("cloud tombstone is not resurrected by an old local copy", () => {
  const base = [dish("a", "A")];
  const result = plan({ base, local: [dish("a", "A")], remote: [] });
  assert.equal(result.operations.length, 0);
  assert.equal(result.merged.length, 0);
  assert.equal(result.conflicts.length, 0);
});

test("clearing a recipe locally is planned as one delete", () => {
  const base = [dish("a", "A")];
  const result = plan({ base, local: [], remote: [dish("a", "A")] });
  assert.equal(result.operations.length, 1);
  assert.equal(result.operations[0].action, "delete");
});

test("restoring a recipe after delete is planned as insert", () => {
  const restored = plan({ base: [], local: [dish("a", "A")], remote: [] });
  assert.equal(restored.operations[0].action, "insert");
});

test("remote row keeps the calculation payload intact", () => {
  const row = toRemoteRow(dish("a", "A"));
  assert.equal(row.dish_id, "a");
  assert.deepEqual(row.data.ingredients, [{ foodId: "chicken", grams: 120 }]);
  assert.equal(row.data.eaten, 1);
});

test("duplicate ids are rejected before any write", () => {
  assert.throws(() => plan({ base: [], local: [dish("a", "A"), dish("a", "B")], remote: [] }));
});
