"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
function setup() {
  const context=vm.createContext({URL,setTimeout:()=>0,clearTimeout(){},location:{href:"https://example.test/"}});
  vm.runInContext(`
    globalThis.window=globalThis;
    const memory=new Map();
    globalThis.localStorage={get length(){return memory.size;},key:index=>[...memory.keys()][index]??null,getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
    globalThis.ui={};
    globalThis.document={getElementById:id=>ui[id]??null,currentScript:null,documentElement:{lang:'ru'}};
    globalThis.Event=class{constructor(type){this.type=type;}};globalThis.CustomEvent=class extends Event{constructor(type,opts){super(type);this.detail=opts?.detail;}};
    globalThis.events=[];globalThis.dispatchEvent=event=>events.push(event);
    globalThis.addEventListener=()=>{};
    globalThis.navigator={onLine:true};
    globalThis.confirm=()=>true;
    globalThis.FOODLAB_SUPABASE_CONFIG={url:"https://mock.example.test",publishableKey:"fake"};
    globalThis.supabase={createClient:()=>clientMock};
    globalThis.db={diary_entries:[{user_id:'a',entry_id:'one',data:{id:'one',grams:100},updated_at:'r1',deleted_at:null}],favorites:[{user_id:'a',favorite_key:'catalog:apple',source:'catalog',catalog_product_id:'apple',updated_at:'r1',deleted_at:null}],user_notes:[{user_id:'a',content:'old',updated_at:'r1'}],user_settings:[{user_id:'a',goal:1800,updated_at:'r1'}],user_dishes:[]};
    globalThis.fail=false;globalThis.race=false;globalThis.inflight=false;globalThis.writes=0;
    let revision=1;
    globalThis.pauseNextRead=false;
    globalThis.pauseCloudRead=()=>{
      pauseNextRead=true;
      globalThis.readStarted=new Promise(resolve=>{globalThis.markReadStarted=resolve});
      globalThis.readReleased=new Promise(resolve=>{globalThis.releaseRead=resolve});
    };
    globalThis.authMode="ok";globalThis.signOutCalls=0;
    globalThis.deletions=[];globalThis.deleteError=null;globalThis.delayDelete=null;globalThis.sessionUser="a";
    globalThis.clientMock={auth:{
      async getSession(){return {data:{session:{user:{id:sessionUser},access_token:"jwt-"+sessionUser}},error:null};},
      stopAutoRefresh(){}, onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}};},
      async signOut(opts){
        signOutCalls++;
        if(opts?.scope!=="local")throw new Error("Unexpected scope");
        if(authMode==="signedout-error")await api.onAuthChange(null);
        if(authMode!=="ok")return {error:new Error("network")};
        return {error:null};
      }
    },functions:{async invoke(name,options){
      deletions.push([name,options.method,options.headers.Authorization]);
      if(delayDelete)await delayDelete;
      return deleteError ? {error:deleteError} : {data:{data:{deleted:true}},error:null};
    }},from(table){
      let operation='select',payload,filters=[],start=0,end=Infinity;
      const q={select(){return this},eq(k,v){filters.push(r=>r[k]===v);return this},order(){return this},range(a,b){start=a;end=b;return this},update(v){operation='update';payload=v;return this},insert(v){operation='insert';payload=v;return this},then(resolve,reject){
        try{
          if(fail)return Promise.resolve({error:new Error('network'),data:null}).then(resolve,reject);
          if(race && operation==='update'){db[table][0].updated_at='raced';race=false;}
          let rows=db[table].filter(r=>filters.every(f=>f(r)));
          if(operation==='update'){writes++;rows.forEach(r=>Object.assign(r,payload,{updated_at:'r'+(++revision)}));}
          if(operation==='insert'){writes++;const pk=table==='diary_entries'?'entry_id':table==='favorites'?'favorite_key':table==='user_dishes'?'dish_id':'user_id';if(db[table].some(r=>r.user_id===payload.user_id&&r[pk]===payload[pk]))return Promise.resolve({error:new Error('duplicate'),data:null}).then(resolve,reject);const r={...payload,updated_at:'r'+(++revision)};db[table].push(r);rows=[r];}
          if(inflight&&operation==='update'){inflight=false;MeloralabStore.setItem('foodlab-nutrition-diary-v1',JSON.stringify({version:2,entries:[{id:'one',grams:350}]}));}
          const response={data:JSON.parse(JSON.stringify(rows.slice(start,end+1))),error:null};
          if(pauseNextRead&&operation==='select'){
            pauseNextRead=false;markReadStarted();
            return readReleased.then(()=>response).then(resolve,reject);
          }
          return Promise.resolve(response).then(resolve,reject);
        }catch(error){return Promise.reject(error).then(resolve,reject);}
      }};return q;
    }};
  `,context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,"..","sync-engine.js"),"utf8"),context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,"..","dish-sync.js"),"utf8"),context);
  let source=fs.readFileSync(path.join(__dirname,"..","account.js"),"utf8");
  const marker="  ensureUI();";
  assert.equal(source.split(marker).length,2);
  source=source.replace("  ensureUI();","  // Headless UI.");
  source=source.replace("  function showAccount() {", "  function showAccount() { if (!$(\"accountContent\")) return;");
  assert.ok(source.includes("  initialize();"));
  source=source.replace("  initialize();","  globalThis.api={syncNow,clearUserCache,onAuthChange,logout,deleteAccount,exportSnapshot,importGuest,bind(){client=clientMock;user={id:'a',email:'Owner@example.test'};}};api.bind();");
  vm.runInContext(source,context);
  return code=>vm.runInContext(code,context);
}
const setDiary = grams=>`MeloralabStore.setItem('foodlab-nutrition-diary-v1',JSON.stringify({version:2,entries:${grams===null?'[]':`[{id:'one',grams:${grams}}]`}}));`;
test("initial load stores a confirmed baseline",async()=>{const run=setup();assert.equal(await run('api.syncNow()'),true);assert.equal(run("JSON.parse(localStorage.getItem('foodlab-user:a:foodlab-sync-base-v1')).values.diary[0].grams"),100);});
test("existing diary edits reach cloud",async()=>{const run=setup();await run('api.syncNow()');run(setDiary(250));assert.equal(await run('api.syncNow()'),true);assert.equal(run('db.diary_entries[0].data.grams'),250);});
test("diary deletion uses a tombstone",async()=>{const run=setup();await run('api.syncNow()');run(setDiary(null));assert.equal(await run('api.syncNow()'),true);assert.equal(run('!!db.diary_entries[0].deleted_at'),true);});
test("favorite removal is synchronized",async()=>{const run=setup();await run('api.syncNow()');run("MeloralabStore.setItem('foodlab-favorites-v1',JSON.stringify({version:1,items:[]}))");assert.equal(await run('api.syncNow()'),true);assert.equal(run('!!db.favorites[0].deleted_at'),true);});
test("notes and goal can be updated and cleared",async()=>{const run=setup();await run('api.syncNow()');run("MeloralabStore.setItem('foodlab-free-notes-v1','');MeloralabStore.setItem('foodlab-diary-settings-v1',JSON.stringify({goal:null}))");assert.equal(await run('api.syncNow()'),true);assert.equal(run('db.user_notes[0].content'),'');assert.equal(run('db.user_settings[0].goal'),null);});
test("unchanged local record accepts remote update without reverting it",async()=>{const run=setup();await run('api.syncNow()');run("db.diary_entries[0].data.grams=400;db.diary_entries[0].updated_at='remote'");assert.equal(await run('api.syncNow()'),true);assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries[0].grams"),400);assert.equal(run('db.diary_entries[0].data.grams'),400);});
test("concurrent edits are preserved as a conflict",async()=>{const run=setup();await run('api.syncNow()');run(setDiary(200));run("db.diary_entries[0].data.grams=300;db.diary_entries[0].updated_at='remote'");assert.equal(await run('api.syncNow()'),false);assert.equal(run('db.diary_entries[0].data.grams'),300);assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries[0].grams"),200);});
test("network errors retain local edits",async()=>{const run=setup();await run('api.syncNow()');run(setDiary(200));run('fail=true');assert.equal(await run('api.syncNow()'),false);assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries[0].grams"),200);});
test("revision race rejects stale update",async()=>{const run=setup();await run('api.syncNow()');run(setDiary(200));run('race=true');assert.equal(await run('api.syncNow()'),false);assert.equal(run('db.diary_entries[0].data.grams'),100);});
test("editing during a request is kept for the next sync",async()=>{const run=setup();await run('api.syncNow()');run(setDiary(200));run('inflight=true');assert.equal(await run('api.syncNow()'),false);assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries[0].grams"),350);assert.equal(await run('api.syncNow()'),true);assert.equal(run('db.diary_entries[0].data.grams'),350);});
test("cache cleanup preserves unconfirmed notes",async()=>{const run=setup();run("MeloralabStore.setItem('foodlab-free-notes-v1','unsent')");await run("api.clearUserCache('a')");assert.equal(run("MeloralabStore.getItem('foodlab-free-notes-v1')"),'unsent');});
test("corrupt local JSON blocks writes",async()=>{const run=setup();await run('api.syncNow()');run("MeloralabStore.setItem('foodlab-nutrition-diary-v1','broken')");assert.equal(await run('api.syncNow()'),false);assert.equal(run('writes'),0);});

test("unknown old cache cannot resurrect a deleted cloud record",async()=>{const run=setup();run("db.diary_entries[0].deleted_at='deleted'");run(setDiary(200));assert.equal(await run('api.syncNow()'),false);assert.equal(run('db.diary_entries[0].deleted_at'),'deleted');});
test("switching accounts does not reuse another account's cached diary",async()=>{const run=setup();await run('api.syncNow()');await run("api.onAuthChange({id:'b'})");assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries.length"),0);assert.equal(run("JSON.parse(localStorage.getItem('foodlab-user:a:foodlab-nutrition-diary-v1')).entries[0].grams"),100);});

async function diaryConflict(run) {
  await run("api.syncNow()");
  run(setDiary(150));
  run("db.diary_entries[0].data.grams=200;db.diary_entries[0].updated_at='remote'");
  assert.equal(await run("api.syncNow()"),false);
  run("globalThis.choice=MeloralabAccountSync.getState().conflicts[0]");
}
test("conflict API exposes both versions and permits an explicit device choice",async()=>{
  const run=setup();await diaryConflict(run);
  assert.equal(run("choice.local.grams"),150);
  assert.equal(run("choice.remote.grams"),200);
  assert.equal(run("MeloralabAccountSync.getState().datasets.diary"),"conflict");
  assert.equal((await run("MeloralabAccountSync.resolveConflict(choice,'local')")).status,"resolved");
  assert.equal(run("db.diary_entries[0].data.grams"),150);
  assert.equal(await run("api.syncNow()"),true);
  assert.equal(run("MeloralabAccountSync.getState().datasets.diary"),"synced");
});
test("the account version replaces local data only after an explicit choice",async()=>{
  const run=setup();await diaryConflict(run);
  assert.equal((await run("MeloralabAccountSync.resolveConflict(choice,'remote')")).status,"resolved");
  assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries[0].grams"),200);
  assert.equal(run("writes"),0);
  assert.equal(await run("api.syncNow()"),true);
});
test("stale preview is refreshed with no write and no local overwrite",async()=>{
  const run=setup();await diaryConflict(run);
  run("db.diary_entries[0].data.grams=250;db.diary_entries[0].updated_at='newer'");
  assert.equal((await run("MeloralabAccountSync.resolveConflict(choice,'local')")).status,"changed");
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].remote.grams"),250);
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].local.grams"),150);
  assert.equal(run("writes"),0);
});
test("a write-time revision race refreshes the conflict and requires another choice",async()=>{
  const run=setup();await diaryConflict(run);
  run("race=true;");
  assert.equal((await run("MeloralabAccountSync.resolveConflict(choice,'local')")).status,"changed");
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].revision"),"raced");
  assert.equal(run("db.diary_entries[0].data.grams"),200);
});
test("resolving one conflict preserves pending notes and the other preview",async()=>{
  const run=setup();await run("api.syncNow()");
  run(setDiary(150));
  run("MeloralabStore.setItem('foodlab-free-notes-v1','local note');db.diary_entries[0].data.grams=200;db.diary_entries[0].updated_at='remote';db.user_notes[0].content='remote note';db.user_notes[0].updated_at='remote-note';");
  assert.equal(await run("api.syncNow()"),false);
  assert.equal(run("writes"),0);
  assert.equal((await run("MeloralabAccountSync.resolveConflict(MeloralabAccountSync.getState().conflicts.find(x=>x.dataset==='diary'),'remote')")).status,"resolved");
  assert.equal(run("MeloralabAccountSync.getState().conflicts.length"),1);
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].dataset"),"notes");
  assert.equal(run("db.user_notes[0].content"),"remote note");
  assert.equal(run("MeloralabStore.getItem('foodlab-free-notes-v1')"),"local note");
});
test("a deletion from an old account cache cannot disappear on first sync",async()=>{
  const run=setup();
  run("MeloralabStore.setItem('foodlab-diary-undo-v1',JSON.stringify({version:1,batches:[[{entry:{id:'one',grams:90},index:0}]]}));");
  run(setDiary(null));
  assert.equal(await run("api.syncNow()"),false);
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].local"),undefined);
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].remote.grams"),100);
  assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries.length"),0);
  assert.equal((await run("MeloralabAccountSync.resolveConflict(MeloralabAccountSync.getState().conflicts[0],'local')")).status,"resolved");
  assert.equal(await run("api.syncNow()"),true);
  assert.equal(run("MeloralabAccountSync.isDiaryDeletionConfirmed('one')"),true);
});
test("confirmed diary deletion is available for Undo scoped to the account",async()=>{
  const run=setup();await run("api.syncNow()");run(setDiary(null));
  assert.equal(run("MeloralabAccountSync.isDiaryDeletionConfirmed('one')"),false);
  await run("api.syncNow()");
  assert.equal(run("MeloralabAccountSync.isDiaryDeletionConfirmed('one')"),true);
  await run("api.onAuthChange(null)");
  assert.equal(run("MeloralabAccountSync.isDiaryDeletionConfirmed('one')"),false);
});
test("failed authentication request during logout still keeps offline account data",async()=>{
  for(const mode of ["error","signedout-error"]){
    const run=setup();await run("api.syncNow()");run(setDiary(150));
    run(`fail=true; authMode="${mode}"; localStorage.setItem("sb-mock-auth-token","fake");`);
    assert.equal(await run("api.logout()"),true);
    assert.equal(run("MeloralabAccountSync.getState().scope"),null);
    assert.equal(run("JSON.parse(localStorage.getItem('foodlab-user:a:foodlab-nutrition-diary-v1')).entries[0].grams"),150);
    assert.equal(run("localStorage.getItem('sb-mock-auth-token')"),null);
  }
});
test("offline logout skips network authentication and keeps guest and account copies",async()=>{
  const run=setup();await run("api.syncNow()");run(setDiary(150));
  run("navigator.onLine=false; localStorage.setItem('foodlab-free-notes-v1','guest'); MeloralabStore.setItem('foodlab-diary-undo-v1','account undo');");
  assert.equal(await run("api.logout()"),true);
  assert.equal(run("signOutCalls"),0);
  assert.equal(run("MeloralabStore.getItem('foodlab-free-notes-v1')"),"guest");
  assert.equal(run("localStorage.getItem('foodlab-user:a:foodlab-diary-undo-v1')"),"account undo");
});
test("explicit logout removes the scoped copy after sync but retains guest data",async()=>{
  const run=setup();await run("api.syncNow()");
  run("localStorage.setItem('foodlab-free-notes-v1','guest'); MeloralabStore.setItem('foodlab-diary-undo-v1','account undo'); localStorage.setItem('foodlab-diary-undo-v1','guest undo');");
  assert.equal(await run("api.logout(true)"),true);
  assert.equal(run("localStorage.getItem('foodlab-user:a:foodlab-free-notes-v1')"),null);
  assert.equal(run("localStorage.getItem('foodlab-user:a:foodlab-diary-undo-v1')"),null);
  assert.equal(run("MeloralabStore.getItem('foodlab-free-notes-v1')"),"guest");
  assert.equal(run("MeloralabStore.getItem('foodlab-diary-undo-v1')"),"guest undo");
});
test("explicit removal is refused when fresh synchronization fails or user declines",async()=>{
  const run=setup();await run("api.syncNow()");
  run("confirm=()=>false;");
  assert.equal(await run("api.logout(true)"),false);
  run("confirm=()=>true; fail=true;");
  assert.equal(await run("api.logout(true)"),false);
  assert.equal(run("MeloralabAccountSync.getState().scope"),"a");
  assert.equal(run("MeloralabStore.getItem('foodlab-free-notes-v1')"),"old");
});
test("a network error during sign-out cannot authorize local copy removal",async()=>{
  const run=setup();await run("api.syncNow()");
  run("authMode='error';");
  assert.equal(await run("api.logout(true)"),true);
  assert.equal(run("MeloralabAccountSync.getState().scope"),null);
  assert.equal(run("localStorage.getItem('foodlab-user:a:foodlab-free-notes-v1')"),"old");
});

test("only a confirmed baseline exposes logout with cache removal", async () => {
  const run = setup();
  run("ui.accountLogoutDelete={}; MeloralabStore.setItem('foodlab-nutrition-diary-v1',JSON.stringify({version:2,entries:[]}))");
  assert.equal(run("ui.accountLogoutDelete.hidden"), true);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("ui.accountLogoutDelete.hidden"), false);
  run("MeloralabStore.setItem('foodlab-free-notes-v1','another change')");
  assert.equal(run("ui.accountLogoutDelete.hidden"), true);
});

test("dishes are scoped, exported and never counted as pending cloud data", async () => {
  const run = setup();
  assert.equal(await run("api.syncNow()"), true);
  run(`localStorage.setItem('foodlab-dishes-v1','guest dishes');
    MeloralabStore.setItem('foodlab-dishes-v1',JSON.stringify({version:1,items:[{id:'dish-a'}]}))`);
  assert.equal(run("api.exportSnapshot('a').dishes.items[0].id"), "dish-a");
  assert.equal(run("MeloralabAccountSync.getState().datasets.dishes"), undefined);
  assert.equal(await run("api.syncNow()"), true);
  assert.equal(run("writes"), 0);
  await run("api.onAuthChange({id:'b'})");
  assert.equal(run("MeloralabStore.getItem('foodlab-dishes-v1')"), null);
  await run("api.onAuthChange(null)");
  assert.equal(run("MeloralabStore.getItem('foodlab-dishes-v1')"), "guest dishes");
});

test("export includes the stored baseline and both versions of diary conflicts", async () => {
  const run = setup();
  await diaryConflict(run);
  const data = run("api.exportSnapshot('a')");
  assert.equal(data.syncBase.diary[0].grams, 100);
  assert.equal(data.conflicts.items[0].local.grams, 150);
  assert.equal(data.conflicts.items[0].remote.grams, 200);
});

test("manual diary data round-trips through cloud without inventing missing values", async () => {
  const run = setup();
  await run("api.syncNow()");
  const entry = { id: "manual", source: "manual", name: "Soup", kcal: 120, p: null, fat: 0, day: "2026-11-29", meal: "lunch" };
  run(`const entry = ${JSON.stringify(entry)};
    localStorage.setItem('foodlab-user:a:foodlab-nutrition-diary-v1', JSON.stringify({version:2,entries:[...api.exportSnapshot('a').diary,entry]}));`);
  assert.equal(await run("api.syncNow()"), true);
  assert.deepEqual(JSON.parse(run("JSON.stringify(db.diary_entries.find(row=>row.entry_id==='manual').data)")), entry);
  run("localStorage.removeItem('foodlab-user:a:foodlab-nutrition-diary-v1'); localStorage.removeItem('foodlab-user:a:foodlab-sync-base-v1')");
  assert.equal(await run("api.syncNow()"), true);
  assert.deepEqual(JSON.parse(run("JSON.stringify(api.exportSnapshot('a').diary.find(row=>row.id==='manual'))")), entry);
});

test("deletion refuses invalid confirmation, offline state and a changed authentication session", async () => {
  const run = setup();
  assert.equal(await run("api.deleteAccount('wrong', true)"), false);
  run("navigator.onLine=false");
  assert.equal(await run("api.deleteAccount('УДАЛИТЬ', true)"), false);
  run("navigator.onLine=true; sessionUser='b'");
  assert.equal(await run("api.deleteAccount('УДАЛИТЬ', true)"), false);
  assert.equal(run("deletions.length"), 0);
  assert.equal(run("MeloralabAccountSync.getState().scope"), "a");
});

test("deletion failure retains the signed-in account and local copy", async () => {
  const run = setup();
  run("MeloralabStore.setItem('foodlab-free-notes-v1','pending');deleteError=new Error('upstream')");
  assert.equal(await run("api.deleteAccount('owner@example.test',true)"), false);
  assert.equal(run("deletions.length"), 1);
  assert.equal(run("deletions[0].join(' ')"), "delete-account POST Bearer jwt-a");
  assert.equal(run("MeloralabAccountSync.getState().scope"), "a");
  assert.equal(run("MeloralabStore.getItem('foodlab-free-notes-v1')"), "pending");
});

test("successful deletion logs out without clearing the browser copy by default", async () => {
  const run = setup();
  run(`document.documentElement.lang='de'; MeloralabStore.setItem('foodlab-free-notes-v1','keep');
    localStorage.setItem("melora-recipe-allergens-v2", JSON.stringify({"a|dish:example":{milk:"contains"}}));`);
  assert.equal(await run("api.deleteAccount('löschen')"), true);
  assert.equal(run("MeloralabAccountSync.getState().signedIn"), false);
  assert.equal(run("localStorage.getItem('foodlab-user:a:foodlab-free-notes-v1')"), "keep");
  assert.equal(run("JSON.parse(localStorage.getItem('melora-recipe-allergens-v2'))['a|dish:example'].milk"), "contains");
  assert.equal(run("signOutCalls"), 0);
});

test("double submit sends one request and deleting with a cache choice preserves other scopes", async () => {
  const run = setup();
  await run("api.syncNow()");
  run(`for (const key of ['foodlab-free-notes-v1','foodlab-dishes-v1','foodlab-diary-undo-v1','foodlab-sync-conflicts-v1','old-scoped-key']) {
    localStorage.setItem('foodlab-user:a:'+key,'mine');
    localStorage.setItem('foodlab-user:b:'+key,'other');
    localStorage.setItem(key,'guest');
  }
  delayDelete=new Promise(resolve=>{globalThis.finishDelete=resolve});`);
  const first = run("api.deleteAccount('УДАЛИТЬ',true)");
  assert.equal(await run("api.deleteAccount('УДАЛИТЬ',true)"), false);
  run("finishDelete()");
  assert.equal(await first, true);
  assert.equal(run("deletions.length"), 1);
  assert.equal(run("MeloralabAccountSync.getState().signedIn"), false);
  for (const key of ["foodlab-free-notes-v1","foodlab-dishes-v1","foodlab-diary-undo-v1","foodlab-sync-conflicts-v1","old-scoped-key","foodlab-sync-base-v1"]) {
    assert.equal(run(`localStorage.getItem('foodlab-user:a:${key}')`), null);
    if (key !== "foodlab-sync-base-v1") {
      assert.equal(run(`localStorage.getItem('foodlab-user:b:${key}')`), "other");
      assert.equal(run(`localStorage.getItem('${key}')`), "guest");
    }
  }
});

test("deletion response for the old account does not sign out a different current account", async () => {
  const run = setup();
  run(`delayDelete=new Promise(resolve=>{globalThis.finishDelete=resolve});
    localStorage.setItem('foodlab-user:b:foodlab-dishes-v1','other-account');`);
  const first = run("api.deleteAccount('УДАЛИТЬ',true)");
  while (!run("deletions.length")) await Promise.resolve();
  await run("api.onAuthChange({id:'b'})");
  run("finishDelete()");
  assert.equal(await first, true);
  assert.equal(run("MeloralabAccountSync.getState().scope"), "b");
  assert.equal(run("MeloralabStore.getItem('foodlab-dishes-v1')"), "other-account");
});

test("a local deletion and another device's edit remain an explicit conflict", async () => {
  const run = setup();
  assert.equal(await run("api.syncNow()"), true);
  run(setDiary(null));
  run("db.diary_entries[0].data.grams=250; db.diary_entries[0].updated_at='device-b'");
  assert.equal(await run("api.syncNow()"), false);
  assert.equal(run("db.diary_entries[0].deleted_at"), null);
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].local"), undefined);
  assert.equal(run("MeloralabAccountSync.getState().conflicts[0].remote.grams"), 250);
});

test("confirmed account deletion clears only its recipe metadata and allergen marks, even when sync is disabled", async () => {
  const run = setup();
  run(`for (const scope of ["a", "b", "guest"]) {
    MeloraDishSync.markRestore(localStorage, scope, "dish:example", "rev1");
    MeloraDishSync.recordRevisions(localStorage, scope, [{dish_id:"dish:example",updated_at:"rev1"}]);
  }
  localStorage.setItem("melora-recipe-allergens-v2", JSON.stringify({
    "a|dish:example": {milk:"contains"}, "a|draft:example": {eggs:"cross"},
    "b|dish:example": {milk:"cross"}, "guest|dish:example": {eggs:"contains"},
    "aa|dish:example": {nuts:"contains"}
  }));`);
  assert.equal(await run("api.deleteAccount('УДАЛИТЬ',true)"), true);
  for (const key of ["melora-dish-restores-v1", "melora-dish-revisions-v1"]) {
    assert.equal(run(`localStorage.getItem('${key}:a')`), null);
    for (const scope of ["b", "guest"]) assert.notEqual(run(`localStorage.getItem('${key}:${scope}')`), null);
  }
  assert.deepEqual(JSON.parse(run("localStorage.getItem('melora-recipe-allergens-v2')")), {
    "b|dish:example": {milk:"cross"}, "guest|dish:example": {eggs:"contains"},
    "aa|dish:example": {nuts:"contains"}
  });
});

test("corrupt local dishes cannot block exporting the synchronized account data", async () => {
  const run = setup();
  assert.equal(await run("api.syncNow()"), true);
  run("MeloralabStore.setItem('foodlab-dishes-v1','partial JSON')");
  const snapshot = run("api.exportSnapshot('a')");
  assert.equal(snapshot.dishesRaw, "partial JSON");
  assert.equal(snapshot.diary[0].id, "one");
  assert.equal(snapshot.syncBase.diary[0].id, "one");
});

test("corrupt local dishes do not block recovery export with recipe sync enabled", async () => {
  const run = setup();
  assert.equal(await run("api.syncNow()"), true);
  run("localStorage.setItem('melora-dishes-sync-v1','1'); MeloralabStore.setItem('foodlab-dishes-v1','partial JSON')");
  const snapshot = run("api.exportSnapshot('a')");
  assert.equal(snapshot.dishesRaw, "partial JSON");
  assert.equal(snapshot.diary[0].id, "one");
  assert.equal(snapshot.syncBase.diary[0].id, "one");
});

test("account export includes only the selected account's allergen marks", async () => {
  const run = setup();
  await run("api.syncNow()");
  run(`localStorage.setItem("melora-recipe-allergens-v2", JSON.stringify({
    "a|dish:example": {milk:"contains"}, "a|draft:example": {eggs:"cross"},
    "aa|dish:example": {nuts:"contains"}, "b|dish:example": {milk:"cross"},
    "guest|dish:example": {eggs:"contains"}
  }));`);
  const data = JSON.parse(run("JSON.stringify(api.exportSnapshot('a'))"));
  assert.deepEqual(data.recipeAllergens, {"dish:example":{milk:"contains"},"draft:example":{eggs:"cross"}});
});


test("a damaged shared allergen store is not exported or erased wholesale", async () => {
  const run = setup();
  await run("api.syncNow()");
  run(`localStorage.setItem("melora-recipe-allergens-v2", "broken other-account data");`);
  const data = JSON.parse(run("JSON.stringify(api.exportSnapshot('a'))"));
  assert.equal(data.recipeAllergensUnavailable, true);
  assert.equal(data.recipeAllergens, undefined);
  assert.doesNotMatch(JSON.stringify(data), /other-account data/);
  assert.equal(await run("api.deleteAccount('УДАЛИТЬ',true)"), true);
  assert.equal(run("MeloralabAccountSync.getState().signedIn"), false);
  assert.equal(run("localStorage.getItem('melora-recipe-allergens-v2')"), "broken other-account data");
});


test("guest import preserves diary, favorite, recipe, note and setting edits while cloud read is delayed", async()=>{
  const run=setup();
  run(`localStorage.setItem('melora-dishes-sync-v1','1'); db.user_notes=[]; db.user_settings=[];
    db.user_dishes=[{user_id:'a',dish_id:'dish:mine',data:{id:'dish:mine',name:'Before'},updated_at:'r1',deleted_at:null}];`);
  assert.equal(await run("api.syncNow()"), true);
  run(`localStorage.setItem('foodlab-nutrition-diary-v1',JSON.stringify({version:2,entries:[{id:'one',grams:5},{id:'guest-entry',grams:20}]}));
    localStorage.setItem('foodlab-favorites-v1',JSON.stringify({version:1,items:[{source:'catalog',id:'banana'}]}));
    localStorage.setItem('foodlab-dishes-v1',JSON.stringify({version:1,items:[{id:'dish:guest',name:'Guest'}],undo:null}));
    localStorage.setItem('foodlab-free-notes-v1','guest note');
    localStorage.setItem('foodlab-diary-settings-v1',JSON.stringify({goal:1800}));
    pauseCloudRead();`);
  const pending=run("api.importGuest()");
  await run("readStarted");
  run(`MeloralabStore.setItem('foodlab-nutrition-diary-v1',JSON.stringify({version:2,entries:[{id:'one',grams:250},{id:'local-entry',grams:50}]}));
    MeloralabStore.setItem('foodlab-favorites-v1',JSON.stringify({version:1,items:[{source:'catalog',id:'cherry'}]}));
    MeloralabStore.setItem('foodlab-dishes-v1',JSON.stringify({version:1,items:[{id:'dish:mine',name:'Edited'},{id:'dish:local',name:'New'}],undo:{item:{id:'dish:undo'}}}));
    MeloralabStore.setItem('foodlab-free-notes-v1','local note');
    MeloralabStore.setItem('foodlab-diary-settings-v1',JSON.stringify({goal:2200}));
    releaseRead();`);
  await pending;
  const local=JSON.parse(run("JSON.stringify(api.exportSnapshot('a'))"));
  assert.deepEqual(Object.fromEntries(local.diary.map(x=>[x.id,x.grams])),{one:250,'local-entry':50,'guest-entry':20});
  assert.deepEqual(local.favorites.map(x=>x.id).sort(),['banana','cherry']);
  assert.deepEqual(Object.fromEntries(local.dishes.items.map(x=>[x.id,x.name])),{'dish:mine':'Edited','dish:local':'New','dish:guest':'Guest'});
  assert.equal(local.dishes.undo.item.id,'dish:undo');
  assert.equal(local.notes,'local note');
  assert.equal(local.settings.goal,2200);
  assert.equal(run("db.diary_entries.find(x=>x.entry_id==='one').data.grams"),250);
  assert.equal(run("db.diary_entries.find(x=>x.entry_id==='guest-entry').data.grams"),20);
  assert.equal(run("JSON.parse(localStorage.getItem('foodlab-nutrition-diary-v1')).entries[0].grams"),5);
  assert.equal(run("localStorage.getItem('foodlab-free-notes-v1')"),'guest note');
});

test("guest import interrupted by account switch never writes into the new account", async()=>{
  const run=setup();
  assert.equal(await run("api.syncNow()"),true);
  run(`localStorage.setItem('foodlab-nutrition-diary-v1',JSON.stringify({version:2,entries:[{id:'guest-entry',grams:20}]})); pauseCloudRead();`);
  const pending=run("api.importGuest()");
  await run("readStarted");
  await run("api.onAuthChange({id:'b'})");
  run("releaseRead()");
  await pending;
  assert.equal(run("MeloralabAccountSync.getState().scope"),'b');
  assert.equal(run("JSON.parse(MeloralabStore.getItem('foodlab-nutrition-diary-v1')).entries.length"),0);
  assert.equal(run("db.diary_entries.some(x=>x.entry_id==='guest-entry')"),false);
  assert.equal(run("JSON.parse(localStorage.getItem('foodlab-nutrition-diary-v1')).entries[0].id"),'guest-entry');
});

test("guest import retains cloud recipes if the account's local recipe cache is absent", async()=>{
  const run=setup();
  run(`localStorage.setItem('melora-dishes-sync-v1','1');
    db.user_dishes=[{user_id:'a',dish_id:'dish:cloud',data:{id:'dish:cloud',name:'Existing'},updated_at:'r1',deleted_at:null}];`);
  assert.equal(await run("api.syncNow()"),true);
  run(`localStorage.removeItem('foodlab-user:a:foodlab-dishes-v1');
    localStorage.setItem('foodlab-dishes-v1',JSON.stringify({version:1,items:[{id:'dish:guest',name:'Imported'}],undo:null}));`);
  await run("api.importGuest()");
  const data=JSON.parse(run("JSON.stringify(api.exportSnapshot('a'))"));
  assert.deepEqual(data.dishes.items.map(x=>x.id).sort(),['dish:cloud','dish:guest']);
  assert.equal(run("db.user_dishes.find(x=>x.dish_id==='dish:cloud').deleted_at"),null);
  assert.equal(run("db.user_dishes.find(x=>x.dish_id==='dish:guest').data.name"),'Imported');
});
