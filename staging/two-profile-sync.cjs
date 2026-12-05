"use strict";

/*
  Two-profile integration check for MELORA recipe sync against a real staging project.

  Safety:
    - production and approved staging are read from committed target files;
    - the test site config is verified BEFORE any auth token is sent;
    - production and unapproved projects are refused;
    - passwords are read from env and never printed.

  Required env:
    STAGING_URL        locally served site copy (must expose supabase-config.js)
    EMAIL_A/PASSWORD_A account A (both profiles)
    EMAIL_B/PASSWORD_B separate staging account B for isolation
    SUPABASE_ANON_KEY  staging publishable/anon key

  Usage: node staging/two-profile-sync.cjs
*/

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { randomUUID } = require("node:crypto");
const { localSite, fixtureIds, replaceFixtures, cleanupUrl, makeFixtureRecipe } = require("./profile-safety.cjs");

const stagingDir = __dirname;

function readTarget(name) {
  const file = path.join(stagingDir, name);
  if (!fs.existsSync(file)) return null;
  const value = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!value.ref || !/^[a-z0-9]{20,24}$/.test(value.ref)) throw new Error("invalid " + name);
  return value;
}

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL: " + message);
    process.exitCode = 1;
    throw new Error(message);
  }
}

const production = readTarget("production-target.json");
const staging = readTarget("staging-target.json");
if (!production) {
  console.error("REFUSED: staging/production-target.json missing");
  process.exit(2);
}
if (!staging) {
  console.error("REFUSED: staging/staging-target.json missing. Create it only after owner approval.");
  process.exit(5);
}
if (staging.ref === production.ref) {
  console.error("REFUSED: staging target equals production");
  process.exit(2);
}

const { STAGING_URL, EMAIL_A, PASSWORD_A, EMAIL_B, PASSWORD_B, SUPABASE_ANON_KEY } = process.env;
if (!STAGING_URL || !EMAIL_A || !PASSWORD_A || !EMAIL_B || !PASSWORD_B || !SUPABASE_ANON_KEY) {
  console.error("Missing STAGING_URL / both test accounts / SUPABASE_ANON_KEY");
  process.exit(2);
}
let site;
try { site = localSite(STAGING_URL); }
catch (error) { console.error(error.message); process.exit(2); }
const runId = "dish:it-" + randomUUID();
const runFixtures = fixtureIds(runId);

const supabaseUrl = "https://" + staging.ref + ".supabase.co";
const authStorageKey = "sb-" + staging.ref + "-auth-token";

async function verifySiteConfig() {
  const response = await fetch(new URL("supabase-config.js", site.href.endsWith("/") ? site.href : site.href + "/").href, { redirect: "error" });
  assert(response.ok, "cannot read supabase-config.js from the test site");
  const text = await response.text();
  const match = text.match(/https:\/\/([a-z0-9]+)\.supabase\.co/);
  assert(match, "test site config has no Supabase URL");
  assert(match[1] !== production.ref, "test site points to production");
  assert(match[1] === staging.ref, "test site points to an unapproved project");
}

async function login(email, password) {
  const response = await fetch(supabaseUrl + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify({ email, password })
  });
  const body = await response.json();
  if (!response.ok || !body.access_token) throw new Error("staging password login failed (HTTP " + response.status + ")");
  return {
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    expires_in: body.expires_in,
    expires_at: Math.floor(Date.now() / 1000) + (body.expires_in || 3600),
    token_type: "bearer",
    user: body.user
  };
}

async function openProfile(browser, session) {
  const context = await browser.newContext({ serviceWorkers: "block" });
  await context.route("**/*", route => {
    const host = new URL(route.request().url()).hostname;
    if (host.endsWith(".supabase.co") && host !== staging.ref + ".supabase.co") return route.abort();
    return route.continue();
  });
  await context.addInitScript(([key, value, origin]) => {
    if (location.origin !== origin) return;
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    localStorage.setItem("melora-dishes-sync-v1", "1");
  }, [authStorageKey, JSON.stringify(session), site.origin]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(STAGING_URL, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(id => window.MeloralabAccountSync?.getState?.().scope === id, session.user.id, { timeout: 15000 });
  const scope = await page.evaluate(() => window.MeloralabAccountSync?.getState?.().scope || null);
  assert(scope === session.user.id, "account session was not restored for the expected staging user");
  return { context, page, scope, errors };
}

const dishesKey = userId => "foodlab-user:" + userId + ":foodlab-dishes-v1";
const recipe = makeFixtureRecipe;

async function writeLocal(profile, items, restoreId = null) {
  // Read the current snapshot inside the page before mutating it. Preserve
  // unrelated recipes, metadata and undo state even if other entries exist.
  const key = dishesKey(profile.scope);
  const current = await profile.page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : { version: 1, items: [], undo: null };
  }, key);
  const payload = replaceFixtures(current, runFixtures, items);
  await profile.page.evaluate(([key, original, payload, expectedScope, restoreId]) => {
    const raw = localStorage.getItem(key);
    const latest = raw ? JSON.parse(raw) : { version: 1, items: [], undo: null };
    if (JSON.stringify(latest) !== JSON.stringify(original)) throw new Error("REFUSED: recipe snapshot changed during fixture edit");
    const state = window.MeloralabAccountSync?.getState?.();
    if (state?.scope !== expectedScope) throw new Error("REFUSED: scope changed during fixture edit");
    if (restoreId) {
      const mod = window.MeloraDishSync;
      const revision = mod?.revisionFor?.(localStorage, state.scope, restoreId);
      if (!revision || !mod.markRestore(localStorage, state.scope, restoreId, revision)) throw new Error("Missing restore revision");
    }
    window.MeloralabStore.setItem("foodlab-dishes-v1", JSON.stringify(payload));
  }, [key, current, payload, profile.scope, restoreId]);
}

async function readLocal(profile) {
  return profile.page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : { items: [] };
  }, dishesKey(profile.scope));
}

/* Re-sync through the existing account UI: #accountBtn -> #accountSync. */
async function uiSync(profile) {
  await profile.page.evaluate(() => document.getElementById("accountBtn")?.click());
  await profile.page.waitForTimeout(400);
  const hasSync = await profile.page.evaluate(() => Boolean(document.getElementById("accountSync")));
  if (hasSync) {
    await profile.page.evaluate(() => document.getElementById("accountSync")?.click());
    await profile.page.waitForTimeout(1200);
  }
  await profile.page.keyboard.press("Escape");
  await profile.page.waitForTimeout(200);
}

async function cleanupFixtures(session) {
  const url = cleanupUrl(supabaseUrl, session.user.id, runFixtures);
  const response = await fetch(url, {
    method: "DELETE",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + session.access_token }
  });
  assert(response.ok, "fixture-only cleanup failed (HTTP " + response.status + ")");
}

async function waitSynced(profile, check, timeoutMs, label) {
  const started = Date.now();
  let attempts = 0;
  while (Date.now() - started < timeoutMs) {
    if (await check()) return true;
    if (attempts++ % 3 === 0) await uiSync(profile);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert(false, "timeout: " + label);
}

async function waitFor(check, timeoutMs, label) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await check()) return true;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert(false, "timeout: " + label);
}

async function dishState(profile) {
  return profile.page.evaluate(() => window.MeloralabAccountSync?.getState?.().datasets?.dishes || null);
}

async function conflictVisible(profile) {
  return profile.page.evaluate(() => {
    const panel = document.getElementById("meloralabSyncPanel");
    const list = document.getElementById("syncConflicts");
    return Boolean(panel && !panel.hidden && list && list.querySelector(".sync-conflict-card"));
  });
}

async function chooseConflict(profile, choice) {
  const index = choice === "local" ? 1 : 2;
  await profile.page.evaluate(([index, expectedScope, allowed]) => {
    const state = window.MeloralabAccountSync?.getState?.();
    if (state?.scope !== expectedScope || !state.conflicts.length ||
        state.conflicts.some(item => item.dataset !== "dishes" || !allowed.includes(item.id))) {
      throw new Error("REFUSED: conflict outside this test run");
    }
    const button = document.querySelector(`#syncConflicts .sync-conflict-card .sync-conflict-versions > div:nth-child(${index}) button`);
    if (!button || button.disabled) throw new Error("Missing enabled test conflict choice");
    button.click();
  }, [index, profile.scope, runFixtures]);
  await profile.page.waitForTimeout(2000);
}

async function main() {
  await verifySiteConfig();

  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const results = {};
  try {
    const sessionA = await login(EMAIL_A, PASSWORD_A);
    const a1 = await openProfile(browser, sessionA);
    const a2 = await openProfile(browser, await login(EMAIL_A, PASSWORD_A));
    assert(a1.scope === a2.scope, "profiles must represent one account");
    await uiSync(a1);
    await uiSync(a2);

    const [id, deleteId] = runFixtures;
    await writeLocal(a1, []);
    await uiSync(a1);
    await uiSync(a2);
    results.initial = true;

    await writeLocal(a1, [recipe(id, "Integration dish")]);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === id), 30000, "create visible in profile 2");
    results.create = true;

    await writeLocal(a1, [recipe(id, "Integration dish edited", 180)]);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === id && item.ru.endsWith("edited")), 30000, "edit visible in profile 2");
    results.edit = true;

    // Offline edit is preserved and sent after reconnect.
    await a1.context.setOffline(true);
    await writeLocal(a1, [recipe(id, "Integration dish offline", 190)]);
    await a1.page.waitForTimeout(1200);
    await a1.context.setOffline(false);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === id && item.ru.endsWith("offline")), 30000, "offline edit reaches profile 2 after reconnect");
    results.offline = true;

    // Conflict: both profiles edit while offline, then sync both.
    await a1.context.setOffline(true);
    await a2.context.setOffline(true);
    await writeLocal(a1, [recipe(id, "Integration dish laptop")]);
    await writeLocal(a2, [recipe(id, "Integration dish phone")]);
    await a1.context.setOffline(false);
    await a2.context.setOffline(false);
    await uiSync(a1);
    await uiSync(a2);
    await waitFor(async () => (await conflictVisible(a2)) || (await conflictVisible(a1)), 30000, "conflict panel appears");
    results.conflict = true;
    for (const profile of [a1, a2]) {
      if (await conflictVisible(profile)) await chooseConflict(profile, "local");
      await uiSync(profile);
    }
    for (const profile of [a1, a2]) {
      if (await conflictVisible(profile)) await chooseConflict(profile, "local");
      await uiSync(profile);
    }
    await waitFor(async () => !(await conflictVisible(a1)) && !(await conflictVisible(a2)), 30000, "conflict resolved in both profiles");
    results.conflictResolved = true;
    await waitFor(async () => (await dishState(a1)) === "synced" && (await dishState(a2)) === "synced", 30000, "both profiles synced after conflict");
    await uiSync(a1);
    await uiSync(a2);

    // Delete and intentional restore on a fresh recipe (independent of the conflict above).
    await uiSync(a1);
    await uiSync(a2);
    await writeLocal(a1, [recipe(deleteId, "Delete dish")]);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === deleteId), 30000, "fresh recipe visible in profile 2");

    await writeLocal(a1, []);
    await uiSync(a1);
    if (await conflictVisible(a2)) {
      await chooseConflict(a2, "remote");
      await uiSync(a2);
    }
    await waitSynced(a2, async () => !(await readLocal(a2)).items.some(item => item.id === deleteId), 30000, "delete visible in profile 2");
    results.delete = true;

    await writeLocal(a1, [recipe(deleteId, "Restored dish", 180)], deleteId);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === deleteId), 30000, "restore visible in profile 2");
    results.restore = true;

    if (EMAIL_B && PASSWORD_B) {
      const sessionB = await login(EMAIL_B, PASSWORD_B);
      const b = await openProfile(browser, sessionB);
      assert(b.scope !== a1.scope, "account B must differ from A");
      const bDishes = await readLocal(b);
      assert(!bDishes.items.some(item => runFixtures.includes(item.id)), "account B sees account A recipe");
      results.isolation = true;
      await b.context.close();
    }

    assert(a1.errors.length === 0 && a2.errors.length === 0, "unexpected page error (details omitted to avoid exposing account data)");
    await a1.context.close();
    await a2.context.close();
    await cleanupFixtures(sessionA);
    console.log(JSON.stringify({ status: "passed", results }, null, 1));
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
