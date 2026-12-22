"use strict";

// Fit sync against an in-memory stand-in for public.fit_records. It mimics the guard trigger
// (server revision, epoch check) and row ownership; the real database is checked on staging.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const store = require("../fit/fit-store.js");
const { createSync, createController, FLAG } = require("../fit/fit-sync.js");

function memory() {
  const data = new Map();
  return {
    data,
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); }
  };
}

function server() {
  let revision = 0;
  const state = { rows: [], writes: 0, calls: 0, error: null, beforeWrite: null };
  const epochOf = user => state.rows.find(row => row.user_id === user && row.kind === "meta")?.data.epoch || 0;
  const stamp = () => "r" + String(++revision).padStart(6, "0");
  state.client = user => ({
    from(table) {
      assert.equal(table, "fit_records");
      let operation = "select", payload, start = 0, end = Infinity;
      const filters = [];
      const run = () => {
        state.calls += 1;
        if (state.error) return { data: null, error: state.error };
        if (operation !== "select" && state.beforeWrite) { const hook = state.beforeWrite; state.beforeWrite = null; hook(); }
        const mine = state.rows.filter(row => row.user_id === user && filters.every(check => check(row)));
        if (operation === "select") return { data: structuredClone(mine.slice(start, end + 1)), error: null };
        if (payload.epoch < epochOf(user)) return { data: null, error: { code: "P0001", message: "fit_epoch_stale" } };
        state.writes += 1;
        if (operation === "insert") {
          assert.equal(payload.user_id, user);
          if (state.rows.some(row => row.user_id === user && row.kind === payload.kind && row.record_id === payload.record_id)) {
            return { data: null, error: { code: "23505" } };
          }
          const row = { ...structuredClone(payload), updated_at: stamp() };
          state.rows.push(row);
          return { data: [structuredClone(row)], error: null };
        }
        for (const row of mine) Object.assign(row, structuredClone(payload), { updated_at: stamp() });
        return { data: structuredClone(mine), error: null };
      };
      const query = {
        select() { return query; },
        eq(column, value) { filters.push(row => row[column] === value); return query; },
        order() { return query; },
        range(from, to) { start = from; end = to; return query; },
        insert(value) { operation = "insert"; payload = value; return query; },
        update(value) { operation = "update"; payload = value; return query; },
        then(resolve, reject) { return Promise.resolve().then(run).then(resolve, reject); }
      };
      return query;
    },
    async rpc(name) {
      assert.equal(name, "fit_wipe");
      state.calls += 1;
      if (state.error) return { data: null, error: state.error };
      const epoch = epochOf(user) + 1;
      state.rows = state.rows.filter(row => row.user_id !== user);
      state.rows.push({ user_id: user, kind: "meta", record_id: "fit:meta-state", data: { id: "fit:meta-state", kind: "meta", epoch }, epoch, deleted_at: null, updated_at: stamp() });
      return { data: epoch, error: null };
    }
  });
  return state;
}

const USER = "user-a";
const ID = store.PROFILE_ID;
function device(cloud, userId = USER) {
  const storage = memory();
  const sync = createSync({ client: cloud.client(userId), storage, userId });
  return {
    storage, sync,
    save: profile => store.saveProfile(storage, userId, profile),
    reset: () => store.remove(storage, userId, "profile", ID),
    days: () => store.getProfile(storage, userId)?.days ?? null
  };
}
const cloudDays = cloud => cloud.rows.find(row => row.kind === "profile" && !row.deleted_at)?.data.days ?? null;

test("first sync uploads local records; a second one writes nothing", async () => {
  const cloud = server(), phone = device(cloud);
  phone.save({ days: 4 });
  assert.deepEqual(await phone.sync.run(), { conflicts: [] });
  assert.equal(cloudDays(cloud), 4);
  assert.equal(store.hasSynced(phone.storage, USER), true);
  const writes = cloud.writes;
  await phone.sync.run();
  assert.equal(cloud.writes, writes);
});

test("changes and deletions travel to the other device, and a deleted record keeps no content", async () => {
  const cloud = server(), phone = device(cloud), laptop = device(cloud);
  phone.save({ days: 4 });
  await phone.sync.run();
  await laptop.sync.run();
  assert.equal(laptop.days(), 4);
  laptop.save({ days: 6 });
  await laptop.sync.run();
  await phone.sync.run();
  assert.equal(phone.days(), 6);
  phone.reset();
  await phone.sync.run();
  assert.deepEqual(cloud.rows[0].data, { id: ID, kind: "profile" });
  assert.ok(cloud.rows[0].deleted_at);
  await laptop.sync.run();
  assert.equal(laptop.days(), null);
});

test("a record created again after a deletion is a new record, not a conflict", async () => {
  const cloud = server(), phone = device(cloud), laptop = device(cloud);
  phone.save({ days: 4 });
  await phone.sync.run();
  phone.reset();
  await phone.sync.run();
  await laptop.sync.run();
  laptop.save({ days: 2 });
  assert.deepEqual(await laptop.sync.run(), { conflicts: [] });
  assert.equal(cloudDays(cloud), 2);
});

test("a stale copy without a snapshot does not bring back a record deleted elsewhere", async () => {
  const cloud = server(), phone = device(cloud), old = device(cloud);
  phone.save({ days: 4 });
  await phone.sync.run();
  phone.reset();
  await phone.sync.run();
  old.save({ days: 4 });
  for (let round = 0; round < 2; round++) {
    const result = await old.sync.run();
    assert.equal(result.conflicts.length, 1);
    assert.equal(result.conflicts[0].remote, undefined);
    assert.equal(cloudDays(cloud), null);
    assert.equal(old.days(), 4);
  }
  const [conflict] = (await old.sync.run()).conflicts;
  assert.equal(await old.sync.resolve(conflict, "remote"), true);
  assert.equal(old.days(), null);
  assert.deepEqual(await old.sync.run(), { conflicts: [] });
});

test("choosing the device version of a deleted record restores it on purpose", async () => {
  const cloud = server(), phone = device(cloud), old = device(cloud);
  phone.save({ days: 4 });
  await phone.sync.run();
  phone.reset();
  await phone.sync.run();
  old.save({ days: 4 });
  const [conflict] = (await old.sync.run()).conflicts;
  assert.equal(await old.sync.resolve(conflict, "local"), true);
  assert.equal(cloudDays(cloud), 4);
  assert.deepEqual(await old.sync.run(), { conflicts: [] });
});

test("a version the person has not chosen yet is not pushed after the other one is deleted", async () => {
  const cloud = server(), phone = device(cloud), laptop = device(cloud);
  await phone.sync.run();
  phone.save({ days: 5 });
  laptop.save({ days: 1 });
  await laptop.sync.run();
  assert.equal((await phone.sync.run()).conflicts.length, 1);
  laptop.reset();
  await laptop.sync.run();
  assert.equal((await phone.sync.run()).conflicts.length, 1);
  assert.equal(cloudDays(cloud), null);
  assert.equal(phone.days(), 5);
});

test("two edits of one record are kept until the person chooses", async () => {
  const cloud = server(), phone = device(cloud), laptop = device(cloud);
  phone.save({ days: 3 });
  await phone.sync.run();
  await laptop.sync.run();
  phone.save({ days: 5 });
  laptop.save({ days: 1 });
  await laptop.sync.run();
  for (let round = 0; round < 2; round++) {
    const result = await phone.sync.run();
    assert.equal(result.conflicts.length, 1);
    assert.equal(phone.days(), 5);
    assert.equal(cloudDays(cloud), 1);
  }
  const [conflict] = (await phone.sync.run()).conflicts;
  assert.equal(await phone.sync.resolve(conflict, "local"), true);
  assert.equal(cloudDays(cloud), 5);
  assert.deepEqual(await phone.sync.run(), { conflicts: [] });
});

test("a choice made on an outdated preview changes nothing", async () => {
  const cloud = server(), phone = device(cloud), laptop = device(cloud);
  phone.save({ days: 3 });
  await phone.sync.run();
  await laptop.sync.run();
  phone.save({ days: 5 });
  laptop.save({ days: 1 });
  await laptop.sync.run();
  const [conflict] = (await phone.sync.run()).conflicts;
  laptop.save({ days: 2 });
  await laptop.sync.run();
  assert.equal(await phone.sync.resolve(conflict, "local"), false);
  assert.equal(cloudDays(cloud), 2);
  assert.equal(phone.days(), 5);
});

test("a write never overwrites a revision it has not read", async () => {
  const cloud = server(), phone = device(cloud);
  phone.save({ days: 3 });
  await phone.sync.run();
  phone.save({ days: 5 });
  cloud.beforeWrite = () => { cloud.rows[0].data = { ...cloud.rows[0].data, days: 7 }; cloud.rows[0].updated_at = "raced"; };
  await assert.rejects(phone.sync.run(), { code: "FIT_STALE" });
  assert.equal(cloudDays(cloud), 7);
  assert.equal(phone.days(), 5);
  assert.equal((await phone.sync.run()).conflicts.length, 1);
});

test("an edit made while a request is running survives and is sent next time", async () => {
  const cloud = server(), phone = device(cloud);
  phone.save({ days: 3 });
  await phone.sync.run();
  phone.save({ days: 5 });
  cloud.beforeWrite = () => phone.save({ days: 6 });
  await phone.sync.run();
  assert.equal(phone.days(), 6);
  assert.equal(cloudDays(cloud), 5);
  assert.deepEqual(await phone.sync.run(), { conflicts: [] });
  assert.equal(cloudDays(cloud), 6);
});

test("delete all removes the cloud rows and clears the other device instead of being undone by it", async () => {
  const cloud = server(), phone = device(cloud), laptop = device(cloud);
  phone.save({ days: 4 });
  await phone.sync.run();
  await laptop.sync.run();
  laptop.save({ days: 6 });
  await phone.sync.wipe();
  assert.deepEqual(cloud.rows.map(row => row.kind), ["meta"]);
  assert.deepEqual(await laptop.sync.run(), { conflicts: [] });
  assert.equal(laptop.days(), null);
  assert.deepEqual(cloud.rows.map(row => row.kind), ["meta"]);
  laptop.save({ days: 2 });
  await laptop.sync.run();
  assert.equal(cloudDays(cloud), 2);
});

test("accounts never see each other's records", async () => {
  const cloud = server(), mine = device(cloud), other = device(cloud, "user-b");
  mine.save({ days: 4 });
  await mine.sync.run();
  await other.sync.run();
  assert.equal(other.days(), null);
  await other.sync.wipe();
  await mine.sync.run();
  assert.equal(mine.days(), 4);
});

test("a missing table is reported as unavailable and keeps the local copy", async () => {
  const cloud = server(), phone = device(cloud);
  phone.save({ days: 4 });
  cloud.error = { code: "PGRST205", message: "Could not find the table" };
  await assert.rejects(phone.sync.run(), { code: "FIT_UNAVAILABLE" });
  assert.equal(phone.days(), 4);
  assert.equal(store.hasSynced(phone.storage, USER), false);
});

test("an account switch in the middle of a request writes nothing", async () => {
  const cloud = server(), storage = memory();
  store.saveProfile(storage, USER, { days: 4 });
  let current = true;
  const sync = createSync({ client: cloud.client(USER), storage, userId: USER, isCurrent: () => current });
  const task = sync.run();
  current = false;
  await assert.rejects(task, { code: "FIT_ACCOUNT" });
  assert.equal(cloud.writes, 0);
});

test("an invalid cloud record stops the sync before anything is stored", async () => {
  const cloud = server(), phone = device(cloud);
  cloud.rows.push({ user_id: USER, kind: "profile", record_id: ID, data: { id: "fit:someone-else", kind: "profile" }, epoch: 0, deleted_at: null, updated_at: "r0" });
  await assert.rejects(phone.sync.run(), { code: "FIT_RESPONSE" });
  assert.equal(phone.storage.data.size, 0);
});

function page(cloud, { scope = USER, flag = true } = {}) {
  const storage = memory();
  if (!flag) storage.setItem(FLAG, "0");
  const events = {};
  const win = {
    localStorage: storage,
    scope,
    addEventListener: (name, listener) => { (events[name] ||= []).push(listener); },
    setTimeout,
    MeloralabAccountSync: { getState: () => ({ scope: win.scope }), getClient: () => cloud.client(win.scope) },
    MeloralabAccountReady: { promise: Promise.resolve(null) }
  };
  const controller = createController(win);
  return { win, storage, controller, emit: name => (events[name] || []).forEach(listener => listener()) };
}

test("switched off on the device or signed out, nothing is sent", async () => {
  const cloud = server();
  for (const options of [{ flag: false }, { scope: null }]) {
    const { controller } = page(cloud, options);
    assert.equal(controller.saveProfile({ days: 4 }), true);
    await controller.syncNow();
    assert.equal(controller.status(), "local");
    assert.equal(controller.profile().days, 4);
  }
  assert.equal(cloud.calls, 0);
});

test("the page reports synced, unavailable and error states", async () => {
  const cloud = server(), { controller } = page(cloud);
  controller.saveProfile({ days: 4 });
  await controller.syncNow();
  assert.equal(controller.status(), "synced");
  cloud.error = { code: "PGRST205" };
  await controller.syncNow();
  assert.equal(controller.status(), "unavailable");
  cloud.error = { message: "Failed to fetch" };
  await controller.syncNow();
  assert.equal(controller.status(), "error");
});

test("delete all keeps everything when the cloud cannot be reached, even with sync switched off again", async () => {
  const cloud = server(), { controller, storage } = page(cloud);
  controller.saveProfile({ days: 4 });
  await controller.syncNow();
  storage.setItem(FLAG, "0");
  cloud.error = { message: "Failed to fetch" };
  assert.equal(await controller.wipe(), false);
  assert.equal(controller.profile().days, 4);
  cloud.error = null;
  assert.equal(await controller.wipe(), true);
  assert.equal(controller.profile(), null);
  assert.deepEqual(cloud.rows.map(row => row.kind), ["meta"]);
});

test("delete all for never-synced data is local and needs no network", async () => {
  const cloud = server(), { controller } = page(cloud, { flag: false });
  controller.saveProfile({ days: 4 });
  assert.equal(await controller.wipe(), true);
  assert.equal(controller.profile(), null);
  assert.equal(cloud.calls, 0);
});

test("delete all works while the table does not exist yet, if this device never synced", async () => {
  const cloud = server(), { controller } = page(cloud);
  controller.saveProfile({ days: 4 });
  cloud.error = { code: "PGRST202" };
  assert.equal(await controller.wipe(), true);
  assert.equal(controller.profile(), null);
});

test("signed out data is offered to the account and copied only on request", async () => {
  const cloud = server(), { controller, storage, win } = page(cloud);
  win.scope = null;
  controller.saveProfile({ days: 2 });
  win.scope = USER;
  await controller.syncNow();
  assert.equal(controller.profile(), null);
  assert.equal(controller.guestWaiting(), true);
  assert.equal(cloud.rows.length, 0);
  assert.equal(controller.importGuest(), true);
  await controller.syncNow();
  assert.equal(cloudDays(cloud), 2);
  assert.equal(controller.guestWaiting(), false);
  assert.equal(store.getProfile(storage, null).days, 2);
});
