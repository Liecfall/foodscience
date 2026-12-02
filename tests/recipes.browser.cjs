"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") {
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function openRecipes(page) {
  const entry = page.locator('#workspaceSidebar .workspace-link[data-workspace="recipes"]');
  if (await entry.isVisible()) await entry.click();
  else { await page.locator('.mobile-journal-nav [data-nav="overview"]').click(); await page.locator('#overviewQuick [data-nav="recipes"]').click(); }
  await page.locator("#recipesPage").waitFor();
  await page.locator("#dishListView").waitFor();
}

async function addIngredient(page, query, grams) {
  const row = page.locator("#dishIngredients .dish-ingredient").first();
  await row.locator('[data-dish-field="name"]').fill(query);
  await page.locator("#dishIngredients .dish-ingredient ul li").first().waitFor();
  await page.locator("#dishIngredients .dish-ingredient ul li").first().click();
  await row.locator('[data-dish-field="grams"]').fill(grams);
}

async function saveDish(page) {
  await page.locator('#dishForm button[type="submit"]').first().click();
  await page.locator("#dishListView").waitFor();
}

const importedDishes = JSON.stringify({
  version: 1,
  items: [{
    id: "dish:imported-test-1",
    ru: "Импортированное блюдо",
    de: "Importiertes Gericht",
    ingredients: [{
      productId: "chicken", name: "Куриная грудка", de: "Hähnchenbrust", grams: 100,
      per100: { kcal: 110, fat: 1.2, carb: 0, p: 23.1, saturated: null, sugars: null, fiber: null, salt: null }
    }],
    cookedMass: null, portionMode: "count", portions: 1, portionMass: null
  }]
});

test("recipes page creates, reloads and edits a saved dish", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await openRecipes(page);
    assert.equal(await page.locator("#dishBuilder").isVisible(), false);
    assert.equal(await page.locator("#dishEmpty").isVisible(), true);

    await page.locator("#dishCreateInDiary").click();
    await page.locator("#dishBuilder").waitFor();
    await page.waitForFunction(() => document.activeElement?.id === "dishTitleRu");

    await page.locator("#dishTitleRu").fill("Тестовое блюдо");
    await page.locator("#dishTitleDe").fill("Testgericht");
    await addIngredient(page, "Курин", "150");
    await saveDish(page);

    await page.locator("#dishList li").first().waitFor();
    assert.equal(await page.locator("#dishList li").count(), 1);
    assert.match(await page.locator("#dishList .dish-meta").first().innerText(), /165/);
    assert.match(await page.locator("#dishList .dish-name").first().innerText(), /Тестовое блюдо/);

    await page.reload({ waitUntil: "domcontentloaded" });
    await openRecipes(page);
    await page.locator("#dishList li").first().waitFor();
    assert.equal(await page.locator("#dishList li").count(), 1);

    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    assert.equal(await page.locator("#dishTitleRu").inputValue(), "Тестовое блюдо");
    await page.locator("#dishTitleRu").fill("Изменённое блюдо");
    await saveDish(page);
    assert.match(await page.locator("#dishList .dish-name").first().innerText(), /Изменённое блюдо/);
  });
});

test("recipes import, search and adding a dish to the diary keep stored data", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await openRecipes(page);
    await page.locator("#dishImportFile").setInputFiles({
      name: "dishes.json", mimeType: "application/json", buffer: Buffer.from(importedDishes)
    });
    await page.locator("#dishList li").first().waitFor();
    assert.equal(await page.locator("#dishList li").count(), 1);
    assert.match(await page.locator("#dishListStatus").innerText(), /Импортировано/);

    await page.locator("#dishSearch").fill("импорт");
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#dishList li").count(), 1);
    await page.locator("#dishSearch").fill("нет такого блюда");
    await page.locator("#dishEmpty").waitFor();
    assert.equal(await page.locator("#dishEmpty").isVisible(), true);
    await page.locator("#dishSearch").fill("");
    await page.locator("#dishList li").first().waitFor();

    await page.locator('#dishList [data-dish-action="use"]').first().click();
    await page.locator("#nutritionDrawer.open").waitFor();
    await page.locator("#calculatorMeal").selectOption("lunch");
    await page.locator("#addDiary").click();
    await page.waitForFunction(() => {
      try { return JSON.parse(localStorage.getItem("foodlab-nutrition-diary-v1")).entries.length === 1; }
      catch { return false; }
    });
    const entry = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-nutrition-diary-v1")).entries[0]);
    assert.equal(entry.meal, "lunch");
    assert.ok(entry.kcal > 0);
    assert.equal(await page.locator("#recipesPage").isVisible(), true);
  });
});

test("imported recipe names render as text in the list and dashboard", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await openRecipes(page);
    const unsafe = JSON.parse(importedDishes);
    unsafe.items[0].ru = '<img data-untrusted src=x>';
    await page.locator('#dishImportFile').setInputFiles({
      name: 'dishes.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(unsafe))
    });
    await page.locator('#dishList li').first().waitFor();
    assert.equal(await page.locator('#dishList [data-untrusted]').count(), 0);
    assert.match(await page.locator('#dishList .dish-name').innerText(), /<img data-untrusted/);
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="overview"]').click();
    assert.equal(await page.locator('#overviewDishes [data-untrusted]').count(), 0);
  });
});
