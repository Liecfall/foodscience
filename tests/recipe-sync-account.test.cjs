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
    globalThis.timers = []; globalThis.__timerId = 0;
    globalThis.setTimeout = (fn, ms) => { const id = ++__timerId; timers.push({ id, fn, ms, cancelled: false }); return id; };
    globalThis.clearTimeout = id => { const timer = timers.find(item => item.id === id); if (timer) timer.cancelled = true; };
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
    globalThis.tableMissing = false, globalThis.fail = false, globalThis.revision = 1, globalThis.raceDishes = false;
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
              if (raceDishes && table === "user_dishes" && operation === "update") { raceDishes = false; db.user_dishes[0].updated_at = "raced"; }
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
    "  globalThis.api = { importGuest, syncNow, clearUserCache, onAuthChange, logout, exportSnapshot, readValues, canRemoveCache, getState, writeValue, resolveConflict, retryState: () => ({ retryAttempt, retryTimer }), bind(){ client = clientMock; user = { id: 'a', email: 'a@example.test' }; } }; api.bind();");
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
const flushTimer = run => run("(async()=>{ const timer = timers.find(item => !item.cancelled); if(!timer) return false; timer.cancelled = true; await timer.fn(); return true; })()");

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
  run(`window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa"))`);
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
  assert.equal(result, true);
  assert.ok(run("db.user_dishes[0].deleted_at"), "deleted row must stay deleted");
  assert.equal(getDishes(run).items.some(item => item.id === "dish:aa"), false, "unchanged stale copy is dropped, not resurrected");
  assert.equal(run("api.getState().conflicts.some(item => item.dataset === 'dishes')"), false, "no conflict when the local copy equals its base");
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

test("unavailable table does not schedule an endless retry loop", async () => {
  const { run } = setup();
  run("tableMissing = true");
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  assert.equal(run("timers.filter(item => !item.cancelled).length"), 0);
  assert.equal(run("api.getState().datasets.dishes"), "unavailable");
});

test("network retries back off and stop after the limit", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  run("fail = true");
  await run("api.syncNow()");
  let attempts = 0;
  while (attempts < 10 && await flushTimer(run)) attempts++;
  assert.ok(attempts >= 1 && attempts <= 6, "retries=" + attempts);
  assert.equal(await flushTimer(run), false);
});

test("restore intent survives a network failure and is consumed only after success", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат")], null);
  run('window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa"))');
  run("fail = true");
  assert.equal(await run("api.syncNow()"), false);
  assert.ok(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'), "intent must survive the failure");
  run("fail = false");
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes[0].deleted_at"), null);
  assert.equal(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'), null);
});

test("a concurrent server change turns the restore into a conflict", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат")], null);
  run('window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa"))');
  run('db.user_dishes[0].deleted_at = new Date(Date.now() + 60000).toISOString(); db.user_dishes[0].updated_at = "r999"');
  const result = await run("api.syncNow()");
  assert.equal(result, false);
  assert.ok(run("db.user_dishes[0].deleted_at"), "row must stay deleted");
  assert.ok(run("api.getState().conflicts.some(item => item.dataset === 'dishes')"), "a dish conflict must be shown");
  assert.ok(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'), "intent survives a stale write");
});

test("a missing baseline reports a dish conflict instead of resurrecting", async () => {
  const { run } = setup();
  run('localStorage.setItem("foodlab-user:a:foodlab-sync-base-v1", JSON.stringify({version:1,values:{},deletedDiary:[]}))');
  putDishes(run, [recipe("dish:aa", "Салат")]);
  run('db.user_dishes.push({user_id:"a", dish_id:"dish:aa", data:{id:"dish:aa",name:"Старый"}, updated_at:"r1", deleted_at:"2026-12-01T12:00:00.000Z"})');
  assert.equal(await run("api.syncNow()"), false);
  assert.ok(run("api.getState().conflicts.some(item => item.dataset === 'dishes')"));
  assert.ok(run("db.user_dishes[0].deleted_at"), "row must stay deleted");
});

test("restore intents are scoped to the account and do not leak", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  run('window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa"))');
  assert.ok(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'));
  assert.equal(run('window.MeloraDishSync.restoreEntry(localStorage, "b", "dish:aa")'), null);
  assert.equal(run('window.MeloraDishSync.restoreEntry(localStorage, "guest", "dish:aa")'), null);
});

test("cloud choice removes the local copy and the conflict does not repeat", async () => {
  const { run } = setup();
  run('localStorage.setItem("foodlab-user:a:foodlab-sync-base-v1", JSON.stringify({version:1,values:{},deletedDiary:[]}))');
  putDishes(run, [recipe("dish:aa", "Салат")]);
  run('db.user_dishes.push({user_id:"a", dish_id:"dish:aa", data:{id:"dish:aa",name:"Старый"}, updated_at:"2026-12-01T12:00:00.000000+00:00", deleted_at:"2026-12-01T12:00:00.000000+00:00"})');
  await run("api.syncNow()");
  assert.ok(run("api.getState().conflicts.length"));
  const resolved = await run("api.resolveConflict(api.getState().conflicts[0], 'remote')");
  assert.equal(resolved.status, "resolved");
  assert.deepEqual(getDishes(run).items, []);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("api.getState().conflicts.length"), 0);
});

test("restore works with a skewed device clock", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат")], null);
  run("Date.now = () => 4102444800000");
  run('window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa"))');
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes[0].deleted_at"), null);
});

test("a lost response is idempotent and clears the intent", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат")], null);
  const revision = run('window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa")');
  run('window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", ' + JSON.stringify(revision) + ')');
  // server applied the restore but the response was lost
  run('db.user_dishes[0].deleted_at = null; db.user_dishes[0].data = {id:"dish:aa",name:"Салат",ingredients:[{foodId:"chicken",grams:150}],portions:2,totals:{kcal:330}}; db.user_dishes[0].updated_at = "2026-12-02T09:00:00.000000+00:00"');
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes.length"), 1);
  assert.equal(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'), null);
});

test("manual sync and account switch cancel pending retry timers", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  run("fail = true");
  await run("api.syncNow()");
  assert.ok(run("timers.some(item => !item.cancelled)"));
  run("fail = false");
  await run("api.syncNow()");
  assert.equal(run("api.retryState().retryAttempt"), 0);
  assert.equal(run("api.retryState().retryTimer"), 0);
  run("fail = true");
  await run("api.syncNow()");
  run("fail = false");
  await run("api.onAuthChange({ id: 'b', email: 'b@example.test' })");
  assert.equal(run("timers.filter(item => !item.cancelled).length"), 0);
});

test("deduplicates repeated dish conflicts and continues after a choice", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат с авокадо")], null);
  run('db.user_dishes[0].deleted_at = "2026-12-02T10:00:00.000000+00:00"; db.user_dishes[0].updated_at = "2026-12-02T10:00:00.000000+00:00"');
  assert.equal(await run("api.syncNow()"), false);
  const conflicts = run("api.getState().conflicts.filter(item => item.dataset === 'dishes' && item.id === 'dish:aa').length");
  assert.equal(conflicts, 1);
  const resolved = await run("api.resolveConflict(api.getState().conflicts.find(item => item.dataset === 'dishes'), 'remote')");
  assert.equal(resolved.status, "resolved");
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("api.getState().conflicts.length"), 0);
});

test("unavailable table keeps restore intents, revisions and local recipes, then recovers", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [], { item: recipe("dish:aa", "Салат"), index: 0 });
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат")], null);
  run('window.MeloraDishSync.markRestore(localStorage, "a", "dish:aa", window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa"))');
  const revision = run('window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa")');
  run("tableMissing = true");
  await run("api.syncNow()");
  assert.equal(getDishes(run).items.length, 1);
  assert.ok(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'));
  assert.equal(run('window.MeloraDishSync.revisionFor(localStorage, "a", "dish:aa")'), revision);

  run("tableMissing = false");
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("db.user_dishes.length"), 1);
  assert.equal(run("db.user_dishes[0].deleted_at"), null);
  assert.equal(getDishes(run).items.length, 1);
  assert.equal(getDishes(run).items[0].id, "dish:aa");
  assert.equal(run("api.getState().conflicts.length"), 0);
  assert.equal(run('window.MeloraDishSync.restoreEntry(localStorage, "a", "dish:aa")'), null);
});

test("local choice for a duplicated dish conflict keeps one recipe and clears the conflict", async () => {
  const { run } = setup();
  putDishes(run, [recipe("dish:aa", "Салат")]);
  await run("api.syncNow()");
  putDishes(run, [recipe("dish:aa", "Салат с авокадо")], null);
  run('db.user_dishes[0].deleted_at = "2026-12-02T10:00:00.000000+00:00"; db.user_dishes[0].updated_at = "2026-12-02T10:00:00.000000+00:00"');
  assert.equal(await run("api.syncNow()"), false);
  assert.equal(run("api.getState().conflicts.filter(item => item.dataset === 'dishes' && item.id === 'dish:aa').length"), 1);
  const resolved = await run("api.resolveConflict(api.getState().conflicts.find(item => item.dataset === 'dishes'), 'local')");
  assert.equal(resolved.status, "resolved");
  assert.equal(run("db.user_dishes.length"), 1);
  assert.equal(run("db.user_dishes[0].deleted_at"), null);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("api.getState().conflicts.length"), 0);
  assert.equal(getDishes(run).items.length, 1);
});

test("guest dishes reach the account even while dish sync is off", async () => {
  const { run } = setup();
  run("localStorage.removeItem('melora-dishes-sync-v1')");
  run(`localStorage.setItem('foodlab-dishes-v1', ${JSON.stringify(JSON.stringify({ version: 1, items: [recipe("dish:guest", "Суп")], undo: null }))})`);
  run("ui.accountContent = {}; ui.accountDialog = { querySelector: () => null }");
  await run("api.importGuest().catch(() => {})");
  assert.deepEqual(getDishes(run).items.map(item => item.id), ["dish:guest"]);
  assert.equal(run("db.user_dishes.length"), 0, "sync stays off: the copy is local only");
});
