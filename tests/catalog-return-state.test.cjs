const test = require("node:test");
const assert = require("node:assert/strict");
const state = require("../catalog-return-state.js");

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

test("round-trips catalog filters, scroll position, and the visible product key", () => {
  const storage = memoryStorage();
  const value = { query: "apfel", category: "fruit", favoritesOnly: true, sortMode: "name", scrollY: 812, cardKey: "catalog:apple" };

  assert.equal(state.save(storage, value), true);
  assert.deepEqual(state.read(storage), value);
});

test("normalizes invalid optional fields without losing valid catalog state", () => {
  assert.deepEqual(state.normalize({ query: "milk", category: "dairy", favoritesOnly: 1, scrollY: -8, cardKey: 5 }), {
    query: "milk", category: "dairy", favoritesOnly: false, sortMode: null, scrollY: 0, cardKey: ""
  });
});

test("consumes a return snapshot so the next catalog link can go to the start", () => {
  const storage = memoryStorage();
  assert.equal(state.take(storage), null);
  state.save(storage, { query: "apfel", category: "fruit", scrollY: 812 });
  assert.equal(state.take(storage).scrollY, 812);
  assert.equal(state.take(storage), null);
});

test("ignores malformed and unsupported snapshots", () => {
  assert.equal(state.read(memoryStorage({ [state.KEY]: "{" })), null);
  assert.equal(state.read(memoryStorage({ [state.KEY]: JSON.stringify({ version: 9, query: "x", category: "all" }) })), null);
});

test("fails safely when session storage is unavailable", () => {
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  assert.equal(state.save(blocked, { query: "", category: "all" }), false);
  assert.equal(state.read(blocked), null);
  assert.equal(state.clear(blocked), false);
});

test("return snapshot preserves the loaded catalog batch, rejects invalid limits", () => {
  const storage = memoryStorage();
  const base = {query:"",category:"all",cardKey:"catalog:usda-170545",visibleLimit:72};
  assert.ok(state.save(storage,base));
  assert.equal(state.take(storage).visibleLimit,72);
  for (const visibleLimit of [0,-5,2.1,Infinity,"72"]) {
    assert.equal(state.normalize({...base,visibleLimit}).visibleLimit,undefined);
  }
});
