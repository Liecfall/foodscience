const { test } = require("node:test");
const assert = require("node:assert/strict");
const { KEY, saveDeletion, pendingDeletion, restoreDeletion } = require("../diary-undo.js");

function memory(initial) {
  const data = new Map(initial ? [[KEY, initial]] : []);
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value)
  };
}

const entries = [
  { id: "a", name: "Картофель", day: "2026-11-28", meal: "dinner", grams: 100 },
  { id: "b", name: "Овёс", day: "2026-11-28", meal: "breakfast", grams: 60 },
  { id: "c", name: "Творог", day: "2026-11-27", meal: "snack", grams: 120 }
];

test("stores the removed entry before writing the diary and restores its original ID and position", () => {
  const storage = memory();
  let rows = entries.slice();
  assert.equal(saveDeletion(storage, rows, new Set(["b"]), next => {
    assert.equal(JSON.parse(storage.getItem(KEY)).batches[0][0].entry.id, "b");
    rows = next;
    return true;
  }), true);
  assert.deepEqual(pendingDeletion(storage, rows), [entries[1]]);
  const reloadedStorage = memory(storage.getItem(KEY));
  const result = restoreDeletion(reloadedStorage, rows, next => { rows = next; return true; });
  assert.equal(result.status, "restored");
  assert.deepEqual(rows, entries);
  assert.deepEqual(pendingDeletion(reloadedStorage, rows), []);
});

test("keeps previous removals available after restoring the last batch", () => {
  const storage = memory();
  let rows = entries.slice();
  const save = next => { rows = next; return true; };
  saveDeletion(storage, rows, new Set(["b"]), save);
  saveDeletion(storage, rows, new Set(["a", "c"]), save);
  assert.deepEqual(pendingDeletion(storage, rows), [entries[0], entries[2]]);
  assert.equal(restoreDeletion(storage, rows, save).status, "restored");
  assert.deepEqual(pendingDeletion(storage, rows), [entries[1]]);
  assert.equal(restoreDeletion(storage, rows, save).status, "restored");
  assert.deepEqual(rows, entries);
});

test("leaves the active diary unchanged if the undo journal cannot be written", () => {
  const storage = memory();
  storage.setItem = () => { throw Error("quota"); };
  let called = false;
  assert.equal(saveDeletion(storage, entries, new Set(["a"]), () => { called = true; }), false);
  assert.equal(called, false);
});

test("a failed diary save is not an apparent deletion and a failed restore remains undoable", () => {
  const storage = memory();
  assert.equal(saveDeletion(storage, entries, new Set(["a"]), () => false), false);
  assert.deepEqual(pendingDeletion(storage, entries), []);
  let rows;
  assert.equal(saveDeletion(storage, entries, new Set(["a"]), next => { rows = next; return true; }), true);
  assert.equal(restoreDeletion(storage, rows, () => false).status, "error");
  assert.deepEqual(pendingDeletion(storage, rows), [entries[0]]);
});

test("restoring a batch preserves newer versions already present in the diary", () => {
  const storage = memory();
  saveDeletion(storage, entries, new Set(["a", "b"]), () => true);
  const current = [{ ...entries[0], grams: 130 }, entries[2]];
  let restored;
  assert.equal(restoreDeletion(storage, current, next => { restored = next; return true; }).status, "restored");
  assert.deepEqual(restored, [current[0], entries[1], entries[2]]);
});

test("does not overwrite a damaged undo journal", () => {
  const storage = memory("{broken");
  assert.equal(saveDeletion(storage, entries, new Set(["a"]), () => assert.fail()), false);
  assert.equal(storage.getItem(KEY), "{broken");
  assert.equal(restoreDeletion(storage, entries, () => assert.fail()).status, "error");
});
