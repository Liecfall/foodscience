"use strict";

// What account.js does with Fit data: export, sign out with copy removal, account deletion.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const store = require("../fit/fit-store.js");

const read = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

function setup() {
  const context = vm.createContext({ URL, setTimeout: () => 0, clearTimeout() {}, location: { href: "https://example.test/" } });
  vm.runInContext(`
    globalThis.window=globalThis;
    const memory=new Map();
    globalThis.localStorage={get length(){return memory.size;},key:i=>[...memory.keys()][i]??null,getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
    globalThis.document={getElementById:()=>null,currentScript:null,documentElement:{lang:'ru'}};
    globalThis.addEventListener=()=>{};globalThis.dispatchEvent=()=>{};
  `, context);
  vm.runInContext(read("sync-engine.js"), context);
  const source = read("account.js")
    .replace("  ensureUI();", "  // Headless UI.")
    .replace("  initialize();", "  globalThis.api={canRemoveCache,clearUserCache,exportSnapshot};");
  vm.runInContext(source, context);
  const storage = vm.runInContext("localStorage", context);
  storage.setItem("foodlab-user:a:foodlab-sync-base-v1", JSON.stringify({ version: 1, values: { diary: [], favorites: [] } }));
  const api = vm.runInContext("api", context);
  const keys = () => [...Array(storage.length).keys()].map(i => storage.key(i)).filter(key => key.includes("melora-fit"));
  return { api, storage, keys };
}

const sync = (storage, records) => store.writeBase(storage, "a", { epoch: 0, records, unsure: [] });

test("synced Fit data is removed with the account copy; guest data stays", () => {
  const { api, storage, keys } = setup();
  store.saveProfile(storage, null, { days: 2 });
  store.saveProfile(storage, "a", { days: 4 });
  sync(storage, store.read(storage, "a"));
  assert.equal(api.canRemoveCache("a"), true);
  assert.equal(api.clearUserCache("a", true), true);
  assert.deepEqual(keys(), ["melora-fit-data-v1"]);
});

test("unsent Fit changes block removing the account copy", () => {
  const { api, storage } = setup();
  store.saveProfile(storage, "a", { days: 4 });
  sync(storage, store.read(storage, "a"));
  store.saveProfile(storage, "a", { days: 5 });
  assert.equal(api.canRemoveCache("a"), false);
  store.remove(storage, "a", "profile", store.PROFILE_ID);
  assert.equal(api.canRemoveCache("a"), false);
});

test("Fit data that never reached the cloud neither blocks sign out nor gets deleted by it", () => {
  const { api, storage, keys } = setup();
  store.saveProfile(storage, "a", { days: 4 });
  assert.equal(api.canRemoveCache("a"), true);
  api.clearUserCache("a", true);
  assert.deepEqual(keys(), ["foodlab-user:a:melora-fit-data-v1"]);
});

test("damaged Fit data is kept and still exported", () => {
  const { api, storage } = setup();
  storage.setItem("foodlab-user:a:melora-fit-data-v1", "{broken");
  assert.equal(api.canRemoveCache("a"), false);
  assert.equal(api.exportSnapshot("a").fitRaw, "{broken");
});

test("account deletion with copy removal takes the Fit keys with it", () => {
  const { api, storage, keys } = setup();
  store.saveProfile(storage, "a", { days: 4 });
  sync(storage, []);
  api.clearUserCache("a", true, true, true);
  assert.deepEqual(keys(), []);
});

test("the account export contains the Fit records, and no Fit block without Fit data", () => {
  const { api, storage } = setup();
  assert.equal("fit" in api.exportSnapshot("a"), false);
  store.saveProfile(storage, "a", { days: 4 });
  assert.equal(api.exportSnapshot("a").fit[0].days, 4);
});
