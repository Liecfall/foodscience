const { test } = require("node:test");
const assert = require("node:assert/strict");
const store = require("../fit/fit-store.js");

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); }
  };
}
const record = (kind, id, extra) => ({ id, kind, ...extra });

test("each account has its own keys under the diary's account prefix", () => {
  const storage = memory();
  assert.equal(store.saveProfile(storage, null, { days: 2 }), true);
  assert.equal(store.saveProfile(storage, "user-a", { days: 6 }), true);
  assert.equal(store.getProfile(storage, null).days, 2);
  assert.equal(store.getProfile(storage, "user-a").days, 6);
  assert.equal(store.getProfile(storage, "user-b"), null);
  assert.deepEqual([...storage.data.keys()], ["melora-fit-data-v1", "foodlab-user:user-a:melora-fit-data-v1"]);
});

test("saving a profile keeps other records, removing it keeps them too", () => {
  const storage = memory();
  const other = record("template", "fit:template-0001", { title: "A" });
  store.write(storage, null, [other]);
  store.saveProfile(storage, null, { experience: "advanced" });
  store.saveProfile(storage, null, { experience: "intermediate" });
  assert.deepEqual(store.read(storage, null).map(item => item.kind), ["template", "profile"]);
  assert.equal(store.getProfile(storage, null).experience, "intermediate");
  assert.equal(store.remove(storage, null, "profile", store.PROFILE_ID), true);
  assert.deepEqual(store.read(storage, null), [other]);
});

test("invalid records are refused: unknown kind, bad id, oversized content", () => {
  assert.equal(store.isRecord(record("profile", store.PROFILE_ID, {})), true);
  assert.equal(store.isRecord(record("meta", "fit:meta-state", {})), false);
  assert.equal(store.isRecord(record("template", "dish:abcdefgh", {})), false);
  assert.equal(store.isRecord(record("template", "fit:short", {})), false);
  assert.equal(store.isRecord(record("profile", store.PROFILE_ID, { note: "x".repeat(9000) })), false);
  assert.equal(store.isRecord(record("session", "fit:session-0001", { note: "x".repeat(9000) })), true);
  assert.equal(store.write(memory(), null, [record("nope", "fit:abcdefgh", {})]), false);
});

test("damaged data is never overwritten and can still be exported", () => {
  const storage = memory({ "melora-fit-data-v1": "{broken" });
  assert.throws(() => store.read(storage, null));
  assert.equal(store.getProfile(storage, null), null);
  assert.equal(store.saveProfile(storage, null, {}), false);
  assert.equal(store.remove(storage, null, "profile", store.PROFILE_ID), false);
  assert.equal(storage.getItem("melora-fit-data-v1"), "{broken");
  assert.equal(store.exportSnapshot(storage, null).raw, "{broken");
  assert.equal(store.clear(storage, null), true);
  assert.equal(store.saveProfile(storage, null, {}), true);
});

test("a snapshot counts only while the data it describes exists", () => {
  const storage = memory();
  store.write(storage, "a", []);
  store.writeBase(storage, "a", { epoch: 2, records: [], unsure: [] });
  assert.equal(store.readBase(storage, "a").epoch, 2);
  assert.equal(store.hasSynced(storage, "a"), true);
  storage.removeItem("foodlab-user:a:melora-fit-data-v1");
  assert.equal(store.readBase(storage, "a"), null);
});

test("signed-out records are copied into an account without replacing its own", () => {
  const storage = memory();
  store.saveProfile(storage, null, { days: 2 });
  store.write(storage, "a", [record("template", "fit:template-0001", {})]);
  assert.equal(store.importGuest(storage, "a"), true);
  assert.equal(store.getProfile(storage, "a").days, 2);
  assert.equal(store.read(storage, "a").length, 2);
  store.saveProfile(storage, "a", { days: 5 });
  store.importGuest(storage, "a");
  assert.equal(store.getProfile(storage, "a").days, 5);
  assert.equal(store.getProfile(storage, null).days, 2);
});

test("a browser that refuses storage is reported, not thrown", () => {
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("quota"); }, removeItem() { throw new Error("denied"); } };
  assert.equal(store.getProfile(broken, null), null);
  assert.equal(store.saveProfile(broken, null, {}), false);
  assert.equal(store.clear(broken, null), false);
});
