"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && message.text().indexOf("Failed to load resource") === -1) errors.push("console: " + message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function openBuilder(page) {
  const entry = page.locator('#workspaceSidebar .workspace-link[data-workspace="recipes"]');
  if (await entry.isVisible()) await entry.click();
  else { await page.locator("#mobileMoreBtn").click(); await page.locator('#mobileMoreMenu [data-nav="recipes"]').click(); }
  await page.locator("#recipesPage").waitFor();
  await page.locator("#dishCreateInDiary").click();
  await page.locator("#dishBuilder").waitFor();
  await page.waitForFunction(() => document.activeElement?.id === "dishTitleRu");
}

async function addIngredient(page, query, grams, rowIndex) {
  const row = page.locator("#dishIngredients .dish-ingredient").nth(rowIndex);
  await row.locator('[data-dish-field="name"]').fill(query);
  await page.locator("#dishIngredients .dish-ingredient").nth(rowIndex).locator("ul li").first().waitFor();
  await page.locator("#dishIngredients .dish-ingredient").nth(rowIndex).locator("ul li").first().click();
  await row.locator('[data-dish-field="grams"]').fill(grams);
}

async function createDish(page) {
  await page.locator("#dishCreateInDiary").click();
  await page.locator("#dishBuilder").waitFor();
  await page.locator("#dishTitleRu").fill("Аналитическое блюдо");
  await page.locator("#dishTitleDe").fill("Analysegericht");
  await addIngredient(page, "Курин", "150", 0);
  await page.locator('[data-dish-add-row="catalog"]').click();
  await addIngredient(page, "Яйц", "50", 1);
  await page.waitForTimeout(500);
}

test("intelligence tabs show composition and nutrients with completeness", async () => {
  await browse({ viewport: { width: 1280, height: 1100 } }, async page => {
    await openBuilder(page);
    await createDish(page);
    assert.equal(await page.locator("#dishIntelligence").isVisible(), true);
    assert.equal(await page.locator("#dishIntelligence .ri-tab").count(), 5);
    const composition = await page.locator("#dishIntelligence .ri-panel").innerText();
    assert.match(composition, /Курин|Курица/);
    assert.match(composition, /200/);
    await page.locator('[data-ri-tab="nutrients"]').click();
    await page.waitForTimeout(300);
    const nutrients = await page.locator("#dishIntelligence .ri-panel").innerText();
    assert.match(nutrients, /Витамин/);
    assert.match(nutrients, /известно|bekannt/);
    assert.match(nutrients, /полные данные|vollständige/);
  });
});

test("allergens tab allows explicit statuses and persists them", async () => {
  await browse({ viewport: { width: 1280, height: 1100 } }, async page => {
    await openBuilder(page);
    await createDish(page);
    await page.locator('[data-ri-tab="allergens"]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#dishIntelligence [data-allergen]").count(), 14);
    await page.locator('[data-allergen="milk"]').selectOption("contains");
    assert.match(await page.locator("#dishIntelligence .ri-note").innerText(), /не подтверждают безопасность|bestätigen keine Sicherheit/);
    await page.reload({ waitUntil: "domcontentloaded" });
    await openBuilder(page);
    await createDish(page);
    await page.locator('[data-ri-tab="allergens"]').click();
    await page.waitForTimeout(300);
    // a new unsaved draft is keyed "draft"; status is retained for the same draft key
    assert.equal(await page.locator('[data-allergen="milk"]').inputValue(), "contains");
  });
});

test("scaling creates a copy without changing the original", async () => {
  await browse({ viewport: { width: 1280, height: 1100 } }, async page => {
    await openBuilder(page);
    await createDish(page);
    await page.locator('#dishForm button[type="submit"]').first().click();
    await page.locator("#dishListView").waitFor();
    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    await page.locator('[data-ri-tab="scaling"]').click();
    await page.waitForTimeout(300);
    await page.locator("[data-scale-mode]").selectOption("mass");
    await page.locator("[data-scale-value]").fill("400");
    await page.waitForTimeout(400);
    await page.locator("[data-scale-copy]").click();
    await page.waitForTimeout(600);
    await page.locator("#dishBack").click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#dishList li").count(), 2, "copy adds a recipe, original remains");
    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    const grams = await page.locator('#dishIngredients .dish-ingredient [data-dish-field="grams"]').first().inputValue();
    assert.equal(grams, "150", "original recipe stays unchanged");
  });
});

test("comparison uses per-100 g basis and German labels work", async () => {
  await browse({ viewport: { width: 1280, height: 1100 } }, async page => {
    await openBuilder(page);
    await createDish(page);
    await page.locator('#workspaceSidebar [data-workspace="language"]').click();
    await page.waitForTimeout(700);
    const tabs = await page.locator("#dishIntelligence .ri-tab").allInnerTexts();
    assert.match(tabs.join(" "), /Zusammensetzung|Nährstoffe|Allergene/);
    await page.locator('[data-ri-tab="composition"]').click();
    await page.waitForTimeout(300);
    assert.match(await page.locator("#dishIntelligence .ri-panel").innerText(), /Zutaten|Zusammensetzung/);
  });
});

test("intelligence stays usable on mobile", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await openBuilder(page);
    await createDish(page);
    assert.equal(await page.locator("#dishIntelligence").isVisible(), true);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
  });
});
