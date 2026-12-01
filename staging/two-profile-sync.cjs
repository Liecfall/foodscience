"use strict";

/*
  Two-profile integration check for MELORA recipe sync against a real staging project.
  Runs only against the URL passed in STAGING_URL; refuses production hosts.

  Required environment:
    STAGING_URL          e.g. https://<staging-ref>.supabase.co  (site copy) or http://127.0.0.1:8777
    SUPABASE_URL         staging project URL
    SUPABASE_ANON_KEY    staging publishable/anon key
    EMAIL_A / PASSWORD_A test account A (used in both browser profiles)
    EMAIL_B / PASSWORD_B optional second account for isolation checks

  Usage:
    node staging/two-profile-sync.cjs
*/

const { chromium } = require("playwright");

const PRODUCTION_REF = "avgvvekorkdgwswrchxuf";
const { STAGING_URL, SUPABASE_URL, SUPABASE_ANON_KEY, EMAIL_A, PASSWORD_A, EMAIL_B, PASSWORD_B } = process.env;

function fail(message) {
  console.error("FAIL: " + message);
  process.exitCode = 1;
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function projectRef(url) {
  const match = String(url || "").match(/https:\/\/([a-z0-9]+)\.supabase\.co/);
  return match ? match[1] : null;
}

function storageKeyFor(url) {
  const ref = projectRef(url);
  if (!ref) throw new Error("SUPABASE_URL must be a Supabase project URL");
  return "sb-" + ref.split(".")[0] + "-auth-token";
}

async function login(email, password) {
  const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify({ email, password })
  });
  const body = await response.json();
  if (!response.ok || !body.access_token) {
    throw new Error("login failed for " + email + ": " + (body.error_description || body.msg || response.status));
  }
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
  const key = storageKeyFor(SUPABASE_URL);
  await context.addInitScript(([storageKey, value]) => {
    localStorage.setItem(storageKey, value);
    localStorage.setItem("melora-dishes-sync-v1", "1");
  }, [key, JSON.stringify(session)]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(STAGING_URL, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const scope = await page.evaluate(() => window.MeloralabAccountSync?.getState?.().scope || null);
  if (!scope) throw new Error("account session was not restored on " + STAGING_URL);
  return { context, page, scope, errors };
}

const dishesKey = userId => "foodlab-user:" + userId + ":foodlab-dishes-v1";
const recipe = (id, name, grams = 150) => ({
  id, name, portions: 1,
  ingredients: [{ foodId: "chicken", grams }],
  totals: { kcal: 330, protein: 46 }
});

async function putDishes(profile, items, undo = null) {
  await profile.page.evaluate(([key, payload]) => {
    localStorage.setItem(key, JSON.stringify(payload));
  }, [dishesKey(profile.scope), { version: 1, items, undo }]);
  await profile.page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("meloralab:local-data-changed", { detail: {} }));
  });
}

async function readDishes(profile) {
  return profile.page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : { items: [] };
  }, dishesKey(profile.scope));
}

async function waitFor(fn, timeoutMs, label) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await fn()) return true;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  fail("timeout: " + label);
}

async function main() {
  if (!STAGING_URL || !SUPABASE_URL || !SUPABASE_ANON_KEY || !EMAIL_A || !PASSWORD_A) {
    console.error("Missing STAGING_URL/SUPABASE_URL/SUPABASE_ANON_KEY/EMAIL_A/PASSWORD_A");
    process.exit(2);
  }
  const ref = projectRef(SUPABASE_URL);
  if (!ref) fail("SUPABASE_URL is not a Supabase project URL");
  if (ref === PRODUCTION_REF) fail("refusing production project " + PRODUCTION_REF);

  const browser = await chromium.launch({ channel: "chrome" });
  const results = {};
  try {
    const sessionA = await login(EMAIL_A, PASSWORD_A);
    const a1 = await openProfile(browser, sessionA);
    const a2 = await openProfile(browser, sessionA);
    assert(a1.scope === a2.scope, "profiles must represent the same account");

    const id = "dish:it-" + Date.now().toString(16);
    await putDishes(a1, []);
    await waitFor(async () => (await readDishes(a2)).items.length === 0, 15000, "initial empty state");
    results.initial = true;

    await putDishes(a1, [recipe(id, "Integration dish", 150)]);
    await waitFor(async () => (await readDishes(a2)).items.some(item => item.id === id), 30000, "create propagates to profile 2");
    results.create = true;

    await putDishes(a1, [recipe(id, "Integration dish edited", 180)]);
    await waitFor(async () => (await readDishes(a2)).items.some(item => item.id === id && item.name.endsWith("edited")), 30000, "edit propagates");
    results.edit = true;

    await putDishes(a1, []);
    await waitFor(async () => !(await readDishes(a2)).items.some(item => item.id === id), 30000, "delete propagates");
    results.delete = true;

    await putDishes(a1, [recipe(id, "Integration dish restored", 180)]);
    await a1.page.evaluate(async ([key, dishId]) => {
      const mod = window.MeloraDishSync;
      const revision = mod.revisionFor(localStorage, window.MeloralabAccountSync?.getState?.().scope, dishId);
      if (revision) mod.markRestore(localStorage, window.MeloralabAccountSync?.getState?.().scope, dishId, revision);
      localStorage.setItem(key, JSON.stringify({ version: 1, items: [{ id: dishId, name: "Integration dish restored", portions: 1, ingredients: [{ foodId: "chicken", grams: 180 }], totals: { kcal: 330 } }], undo: null }));
      window.dispatchEvent(new CustomEvent("meloralab:local-data-changed", { detail: {} }));
    }, [dishesKey(a1.scope), id]);
    await waitFor(async () => (await readDishes(a2)).items.some(item => item.id === id), 30000, "restore propagates");
    results.restore = true;

    if (EMAIL_B && PASSWORD_B) {
      const sessionB = await login(EMAIL_B, PASSWORD_B);
      const b = await openProfile(browser, sessionB);
      assert(b.scope !== a1.scope, "account B must be different");
      const bDishes = await readDishes(b);
      assert(!bDishes.items.some(item => item.id === id), "account B must not see account A recipe");
      results.isolation = true;
      await b.context.close();
    }

    assert(a1.errors.length === 0 && a2.errors.length === 0, "page errors: " + [...a1.errors, ...a2.errors].join("; "));
    results.errors = [];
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
