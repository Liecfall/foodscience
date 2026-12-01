"use strict";

/* Integration tests that execute the real account.js sync engine against a
   controllable Supabase adapter (real tables, revisions, tombstones). */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

function setup() {
  const context = vm.createContext({ URL, console, setTimeout: () => 0, clearTimeout() {}, location: { href: "https://example.test/" } });
  vm.runInContext(`
    globalThis.window = globalThis;
    const memory = new Map();
    globalThis.localStorage = { get length(){return memory.size;}, key:i=>[...memory.keys()][i]??null, getItem:k=>memory.has(k)?memory.get(k):null, setItem:(k,v)=>memory.set(k,String(v)), removeItem:k=>memory.delete(k), clear:()=>memory.clear() };
    globalThis.ui = {};
    globalThis.document = { getElementById:id=>ui[id]??null, documentElement:{lang:'ru'}, currentScript:null };
    globalThis.Event = class { constructor(type){ this.type=type; } };
    globalThis.CustomEvent = class extends Event { constructor(type,opts){ super(type); this.detail=opts?.detail; } };
    globalThis.events = [];
    globalThis.dispatchEvent = event => events.push(event);
    globalThis.addEventListener = () => {};
    globalThis.navigator = { onLine: true };
    globalThis.confirm = () => true;
    globalThis.FOODLAB_SUPABASE_CONFIG = { url: "https://mock.example.test", publishableKey: "fake" };
    globalThis.db = { diary_entries: [], favorites: [], user_notes: [], user_settings: [], user_dishes: [] };
    globalThis.tableMissing = false, globalThis.fail = false, globalThis.revision = 1;
    globalThis.sessionUser = "a";
    globalThis.clientMock = {
      auth: {
        async getSession(){ return { data: { session: { user: { id: sessionUser }, access_token: "jwt" } }, error: null }; },
        stopAutoRefresh(){}, onAuthStateChange(){ return { data: { subscription: { unsubscribe(){} } } }; },
        async signOut(){ return { error: null }; }
      },
      from(table){
        let operation = "select", payload = null, filters = [], start = 0, end = Infinity;
        const q = {
          select(){ return this; },
          eq(k,v){ filters.push(r => r[k] === v); return this; },
          order(){ return this; },
          range(a,b){ start=a; end=b; return this; },
          update(v){ operation="update"; payload=v; return this; },
          insert(v){ operation="insert"; payload=v; return this; },
          then(resolve,reject){
            try {
              if (table === "user_dishes" && tableMissing) {
                return Promise.resolve({ data:null, error:Object.assign(new Error('relation "public.user_dishes" does not exist'), { code:"42P01" }) }).then(resolve,reject);
              }
              if (fail) return Promise.resolve({ data:null, error:new Error("network") }).then(resolve,reject);
              let rows = (db[table] || []).filter(row => filters.every(f => f(row)));
              if (operation === "insert") {
                const pk = table === "user_dishes" ? "dish_id" : table === "diary_entries" ? "entry_id" : table === "favorites" ? "favorite_key" : "user_id";
                if ((db[table] || []).some(row => row.user_id === payload.user_id && row[pk] === payload[pk])) {
                  return Promise.resolve({ data:null, error:Object.assign(new Error("duplicate"), { code:"23505" }) }).then(resolve,reject);
                }
                const row = { ...payload, updated_at: "r" + (++revision) };
                (db[table] = db[table] || []).push(row);
                rows = [row];
              } else if (operation === "update") {
                for (const row of rows) Object.assign(row, payload, { updated_at: "r" + (++revision) });
              }
              return Promise.resolve({ data: JSON.parse(JSON.stringify(rows.slice(start, end + 1))), error: null }).then(resolve,reject);
            } catch (error) { return Promise.reject(error).then(resolve,reject); }
          }
        };
        return q;
      }
    };
  `, context);
  vm.runInContext(read("sync-engine.js"), context);
  vm.runInContext(read("dish-sync.js"), context);
  let source = read("account.js");
  const marker = "  ensureUI();";
  assert.equal(source.split(marker).length, 2);
  source = source.replace("  ensureUI();", "  // Headless UI.");
  assert.ok(source.includes("  initialize();"));
  source = source.replace("  initialize();",
    "  globalThis.api = { syncNow, clearUserCache, onAuthChange, logout, exportSnapshot, readValues, canRemoveCache, getState, writeValue, bind(){ client = clientMock; user = { id: 'a', email: 'a@example.test' }; } }; api.bind();");
  vm.runInContext(source, context);
  const run = code => vm.runInContext(code, context);
  run("localStorage.setItem('melora-dishes-sync-v1','1')");
  return { run, context };
}

const DISH_KEY = "foodlab-user:a:foodlab-dishes-v1";
const BASE_KEY = "foodlab-user:a:foodlab-sync-base-v1";
const recipe = (id, name) => ({ id, name, ingredients: [{ foodId: "chicken", grams: 150 }], portions: 2, totals: { kcal: 330 } });
const putDishes = (run, items, undo = null) => run(`localStorage.setItem(${JSON.stringify(DISH_KEY)}, ${JSON.stringify(JSON.stringify({ version: 1, items, undo }))})`);
const getDishes = run => JSON.parse(run(`localStorage.getItem(${JSON.stringify(DISH_KEY)})`) || '{"version":1,"items":[],"undo":null}');

test("P0: missing table never allows removing unsynchronised recipes", async () => {
  const { run } = setup();
  run("tableMissing = true");
  putDishes(run, [recipe("dish:aa", "Салат")]);
  // old confirmed snapshot without the dishes field
  run(`localStorage.setItem(${JSON.stringify(BASE_KEY)}, JSON.stringify({version:1,values:{diary:[],favorites:[],notes:"",settings:{goal:1800}},deletedDiary:[]}))`);

  assert.equal(await run("api.syncNow()"), false, "recipes stay pending while the table is unavailable");
  assert.equal(run("api.getState().datasets.diary"), "synced");
  assert.equal(run("api.getState().datasets.dishes"), "unavailable");
  assert.equal(run("api.canRemoveCache('a')"), false);
  run("api.clearUserCache('a', true, true)");
  assert.equal(getDishes(run).items.length, 1, "local recipes must survive cache cleanup");
});

test("creating a recipe sends it to the cloud and a second device receives it", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes.length"), 1);
  assert.equal(run("db.user_dishes[0].dish_id"), "dish:aa");

  // second device: same cloud, empty local state
  run("localStorage.clear()");
  run("localStorage.setItem('melora-dishes-sync-v1','1')");
  assert.equal(await run("api.syncNow()"), true);
  assert.deepEqual(getDishes(run).items.map(item => item.id), ["dish:aa"]);
});

test("editing a recipe updates the cloud row", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат с авокадо")]);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes[0].data.name"), "Салат с авокадо");
});

test("deleting a recipe writes a tombstone and keeps the undo journal", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  assert.equal(await run("api.syncNow()"), true);
  assert.ok(run("db.user_dishes[0].deleted_at"));
  assert.deepEqual(getDishes(run).items, []);
  assert.ok(getDishes(run).undo, "undo journal must survive sync");
});

test("intentional restore undeletes a recipe", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат")], null);
  run(`window.MeloraDishSync.markRestore(localStorage, "dish:aa")`);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes[0].deleted_at"), null);
  assert.equal(run("db.user_dishes[0].data.id"), "dish:aa");
});

test("a stale local copy cannot resurrect a deleted recipe without intent", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  // simulate deletion from another device
  run(`db.user_dishes[0].deleted_at = "2026-12-01T12:00:00.000Z"; db.user_dishes[0].updated_at = "r99"`);
  // same device still holds the old local copy, no restore intent
  const result = await run("api.syncNow()");
  assert.ok(run("db.user_dishes[0].deleted_at"), "deleted row must stay deleted");
  assert.equal(getDishes(run).items.some(item => item.id === "dish:aa"), false, "stale copy is not resurrected");
  assert.equal(result, true);
});

test("account switch keeps recipe scopes separate", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  await run("api.onAuthChange({ id: 'b', email: 'b@example.test' })");
  run("localStorage.setItem('melora-dishes-sync-v1','1')");
  const putDishesAt = (key, items) => run(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify({ version: 1, items, undo: null }))})`);
  putDishesAt("foodlab-user:b:foodlab-dishes-v1", [recipe("dish:bb", "Суп")]);
  await run("api.syncNow()");
  assert.ok(run("localStorage.getItem('foodlab-user:a:foodlab-dishes-v1')").includes("dish:aa"));
  assert.ok(run("localStorage.getItem('foodlab-user:b:foodlab-dishes-v1')").includes("dish:bb"));
});
