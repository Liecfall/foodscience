"use strict";

/*
  Two-profile integration check for MELORA recipe sync against a real staging project.

  Safety:
    - production and approved staging are read from committed target files;
    - the test site config is verified BEFORE any auth token is sent;
    - production and unapproved projects are refused;
    - passwords are read from env and never printed.

  Required env:
    STAGING_URL        site copy under test (must expose supabase-config.js)
    EMAIL_A/PASSWORD_A account A (both profiles)
    EMAIL_B/PASSWORD_B optional account B for isolation
    SUPABASE_ANON_KEY  staging publishable/anon key

  Usage: node staging/two-profile-sync.cjs
*/

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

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
if (!STAGING_URL || !EMAIL_A || !PASSWORD_A || !SUPABASE_ANON_KEY) {
  console.error("Missing STAGING_URL / EMAIL_A / PASSWORD_A / SUPABASE_ANON_KEY");
  process.exit(2);
}
if (!/^https?:\/\//.test(STAGING_URL)) {
  console.error("REFUSED: STAGING_URL must be an http(s) URL");
  process.exit(2);
}

const supabaseUrl = "https://" + staging.ref + ".supabase.co";
const authStorageKey = "sb-" + staging.ref + "-auth-token";

async function verifySiteConfig() {
  const response = await fetch(new URL("/supabase-config.js", STAGING_URL).href);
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
  if (!response.ok || !body.access_token) throw new Error("login failed for " + email + ": " + (body.msg || response.status));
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
  const context = await browser.newContext();
  await context.addInitScript(([key, value]) => {
    localStorage.setItem(key, value);
    localStorage.setItem("melora-dishes-sync-v1", "1");
  }, [authStorageKey, JSON.stringify(session)]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(STAGING_URL, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const scope = await page.evaluate(() => window.MeloralabAccountSync?.getState?.().scope || null);
  assert(scope, "account session was not restored on the test site");
  return { context, page, scope, errors };
}

const dishesKey = userId => "foodlab-user:" + userId + ":foodlab-dishes-v1";
const recipe = (id, name, grams = 150) => ({
  id, name, portions: 1,
  ingredients: [{ foodId: "chicken", grams }],
  totals: { kcal: 330, protein: 46 }
});

async function writeLocal(profile, items, undo = null) {
  await profile.page.evaluate(([key, payload]) => {
    localStorage.setItem(key, JSON.stringify(payload));
  }, [dishesKey(profile.scope), { version: 1, items, undo }]);
  await profile.page.evaluate(() => window.dispatchEvent(new CustomEvent("meloralab:local-data-changed", { detail: {} })));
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

async function resetProfiles(a1, a2, session) {
  await fetch(supabaseUrl + "/rest/v1/user_dishes?user_id=eq." + a1.scope, {
    method: "DELETE",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + session.access_token }
  });
  for (const profile of [a1, a2]) {
    await profile.page.evaluate(scope => {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("foodlab-user:" + scope) || key.startsWith("melora-dish-restores") || key.startsWith("melora-dish-revisions")) {
          localStorage.removeItem(key);
        }
      }
    }, profile.scope);
    await profile.page.reload({ waitUntil: "domcontentloaded" });
    await profile.page.waitForTimeout(1200);
  }
}

async function waitSynced(profile, check, timeoutMs, label) {
  const started = Date.now();
  let attempts = 0;
  while (Date.now() - started < timeoutMs) {
    if (await check()) return true;
    if (attempts++ % 3 === 0) await uiSync(profile);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const state = await profile.page.evaluate(() => window.MeloralabAccountSync?.getState?.());
  const local = await readLocal(profile);
  assert(false, "timeout: " + label + " state=" + JSON.stringify(state) + " local=" + JSON.stringify(local));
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
  await profile.page.evaluate(index => {
    const button = document.querySelector(`#syncConflicts .sync-conflict-card .sync-conflict-versions > div:nth-child(${index}) button`);
    button?.click();
  }, index);
  await profile.page.waitForTimeout(2000);
}

async function main() {
  await verifySiteConfig();

  const browser = await chromium.launch({ channel: "chrome" });
  const results = {};
  try {
    const sessionA = await login(EMAIL_A, PASSWORD_A);
    const a1 = await openProfile(browser, sessionA);
    const a2 = await openProfile(browser, sessionA);
    assert(a1.scope === a2.scope, "profiles must represent one account");
    await resetProfiles(a1, a2, sessionA);
    await uiSync(a1);
    await uiSync(a2);

    const id = "dish:it-" + Date.now().toString(16);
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
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === id && item.name.endsWith("edited")), 30000, "edit visible in profile 2");
    results.edit = true;

    // Offline edit is preserved and sent after reconnect.
    await a1.context.setOffline(true);
    await writeLocal(a1, [recipe(id, "Integration dish offline", 190)]);
    await a1.page.waitForTimeout(1200);
    await a1.context.setOffline(false);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === id && item.name.endsWith("offline")), 30000, "offline edit reaches profile 2 after reconnect");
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
    await resetProfiles(a1, a2, sessionA);
    await uiSync(a1);
    await uiSync(a2);
    const deleteId = id + "-d";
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

    await writeLocal(a1, [recipe(deleteId, "Restored dish", 180)]);
    await a1.page.evaluate(([key, dishId]) => {
      const state = window.MeloralabAccountSync?.getState?.();
      const mod = window.MeloraDishSync;
      const revision = mod?.revisionFor?.(localStorage, state?.scope, dishId);
      if (revision) mod.markRestore(localStorage, state.scope, dishId, revision);
      const raw = JSON.parse(localStorage.getItem(key));
      raw.items = [{ id: dishId, name: "Restored dish", portions: 1, ingredients: [{ foodId: "chicken", grams: 180 }], totals: { kcal: 330 } }];
      localStorage.setItem(key, JSON.stringify(raw));
      window.dispatchEvent(new CustomEvent("meloralab:local-data-changed", { detail: {} }));
    }, [dishesKey(a1.scope), deleteId]);
    await uiSync(a1);
    await waitSynced(a2, async () => (await readLocal(a2)).items.some(item => item.id === deleteId), 30000, "restore visible in profile 2");
    results.restore = true;

    if (EMAIL_B && PASSWORD_B) {
      const sessionB = await login(EMAIL_B, PASSWORD_B);
      const b = await openProfile(browser, sessionB);
      assert(b.scope !== a1.scope, "account B must differ from A");
      const bDishes = await readLocal(b);
      assert(!bDishes.items.some(item => item.id === id), "account B sees account A recipe");
      results.isolation = true;
      await b.context.close();
    }

    assert(a1.errors.length === 0 && a2.errors.length === 0, "page errors: " + [...a1.errors, ...a2.errors].join("; "));
    await a1.context.close();
    await a2.context.close();
    console.log(JSON.stringify({ status: "passed", results }, null, 1));
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
