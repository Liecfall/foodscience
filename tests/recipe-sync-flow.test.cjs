"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { plan, serialize, parse } = require("../dish-sync.js");

const recipe = (id, name, updatedAt) => ({
  id, name, updatedAt,
  ingredients: [{ foodId: "chicken", grams: 150, unit: "g" }],
  eaten: 1, portions: 2, totals: { kcal: 330, protein: 46 }
});

/* A tiny in-memory stand-in for the user_dishes table:
   the same columns, tombstones and server revisions. */
function cloud() {
  const rows = new Map();
  return {
    rows,
    insert(data) {
      if (rows.has(data.id)) throw Object.assign(new Error("duplicate"), { code: "23505" });
      rows.set(data.id, { dish_id: data.id, data, updated_at: `rev-${rows.size + 1}`, deleted_at: null });
    },
    update(id, data, expected) {
      const row = rows.get(id);
      if (!row || row.updated_at !== expected) throw Object.assign(new Error("stale"), { code: "SYNC_STALE" });
      row.data = data;
      row.updated_at = `rev-${rows.size + 10}`;
      row.deleted_at = null;
    },
    remove(id, expected) {
      const row = rows.get(id);
      if (!row || row.updated_at !== expected) throw Object.assign(new Error("stale"), { code: "SYNC_STALE" });
      row.deleted_at = "2026-12-01T12:00:00.000Z";
      row.updated_at = `rev-${rows.size + 20}`;
    },
    active() { return [...rows.values()].filter(row => !row.deleted_at).map(row => row.data); }
  };
}

function apply(db, operations, local) {
  const byId = new Map(local.map(item => [item.id, item]));
  for (const op of operations) {
    if (op.action === "insert") { const existing = db.rows.get(op.value.id); if (existing) { db.update(op.value.id, op.value, existing.updated_at); existing.deleted_at = null; } else db.insert(op.value); }
    if (op.action === "update") db.update(op.id, op.value, op.expected && db.rows.get(op.id)?.updated_at);
    if (op.action === "delete") db.remove(op.id, db.rows.get(op.id)?.updated_at);
    if (op.action === "delete") byId.delete(op.id); else byId.set(op.id, op.value);
  }
  return [...byId.values()];
}

test("device A creates a recipe and device B receives it", () => {
  const db = cloud();
  const deviceA = [recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z")];
  const first = plan({ base: [], local: deviceA, remote: [] });
  apply(db, first.operations, []);
  assert.equal(db.active().length, 1);

  const baseB = null; // new device: no snapshot yet
  const second = plan({ base: baseB, local: [], remote: db.active() });
  assert.equal(second.merged.length, 1);
  assert.equal(second.merged[0].name, "Салат");
  assert.equal(second.merged[0].ingredients[0].grams, 150);
});

test("an edit reaches the second device without losing portions or totals", () => {
  const db = cloud();
  db.insert(recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z"));
  const base = db.active();
  const edited = { ...recipe("dish:aa", "Салат с авокадо", "2026-12-01T11:00:00Z"), portions: 3 };
  const result = plan({ base, local: [edited], remote: base });
  assert.equal(result.operations[0].action, "update");
  apply(db, result.operations, [edited]);
  const onDeviceB = plan({ base, local: base, remote: db.active() });
  assert.equal(onDeviceB.merged[0].name, "Салат с авокадо");
  assert.equal(onDeviceB.merged[0].portions, 3);
  assert.deepEqual(onDeviceB.merged[0].totals, { kcal: 330, protein: 46 });
});

test("deletion propagates as a tombstone and is not resurrected", () => {
  const db = cloud();
  db.insert(recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z"));
  const base = db.active();
  const result = plan({ base, local: [], remote: base });
  assert.equal(result.operations[0].action, "delete");
  apply(db, result.operations, []);
  assert.equal(db.active().length, 0);

  const staleDevice = plan({ base, local: base, remote: db.active() });
  assert.equal(staleDevice.merged.length, 0);
  assert.equal(staleDevice.operations.length, 0);
});

test("restoring a deleted recipe creates it again once", () => {
  const db = cloud();
  db.insert(recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z"));
  const base = db.active();
  apply(db, plan({ base, local: [], remote: base }).operations, []);
  const restored = plan({ base: [], local: [recipe("dish:aa", "Салат", "2026-12-01T12:00:00Z")], remote: db.active() });
  assert.equal(restored.operations[0].action, "insert");
  apply(db, restored.operations, []);
  assert.equal(db.active().length, 1);
});

test("two edits from one base produce a conflict instead of silent overwrite", () => {
  const base = [recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z")];
  const laptop = [recipe("dish:aa", "Салат ноутбук", "2026-12-01T11:00:00Z")];
  const phone = [recipe("dish:aa", "Салат телефон", "2026-12-01T11:30:00Z")];
  const result = plan({ base, local: laptop, remote: phone });
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.operations.length, 0);
});

test("offline edits stay local and are sent again when the connection returns", () => {
  const db = cloud();
  const local = [recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z")];
  const offlinePlan = plan({ base: [], local, remote: [] });
  assert.equal(offlinePlan.operations.length, 1);
  assert.equal(db.active().length, 0); // nothing was sent while offline
  apply(db, offlinePlan.operations, []);
  assert.equal(db.active().length, 1); // retry after reconnect
});

test("a repeated insert is rejected by the server instead of duplicating the recipe", () => {
  const db = cloud();
  db.insert(recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z"));
  assert.throws(() => db.insert(recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z")), /duplicate/);
  assert.equal(db.active().length, 1);
});

test("a stale revision is reported and does not overwrite the cloud row", () => {
  const db = cloud();
  db.insert(recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z"));
  const row = db.rows.get("dish:aa");
  assert.throws(() => db.update("dish:aa", recipe("dish:aa", "Старое", "2026-12-01T09:00:00Z"), "rev-old"), /stale/);
  assert.equal(row.data.name, "Салат");
});

test("serialized local storage survives a full sync round-trip", () => {
  const db = cloud();
  const local = [recipe("dish:aa", "Салат", "2026-12-01T10:00:00Z")];
  const raw = serialize(local, { item: local[0], index: 0 });
  const parsed = parse(raw);
  apply(db, plan({ base: [], local: parsed.items, remote: [] }).operations, []);
  const inbound = plan({ base: null, local: [], remote: db.active() });
  const written = serialize(inbound.merged, parsed.undo);
  const final = parse(written);
  assert.equal(final.items[0].name, "Салат");
  assert.deepEqual(final.undo, parsed.undo);
});
