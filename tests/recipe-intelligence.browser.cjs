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

async function openRecipes(page) {
  const entry = page.locator('#workspaceSidebar .workspace-link[data-workspace="recipes"]');
  if (await entry.isVisible()) await entry.click();
  else { await page.locator('.mobile-journal-nav [data-nav="overview"]').click(); await page.locator('#overviewQuick [data-nav="recipes"]').click(); }
  await page.locator("#recipesPage").waitFor();
}
async function openBuilder(page) {
  await openRecipes(page);
  await page.locator("#dishCreateInDiary").click();
  await page.locator("#dishBuilder").waitFor();
  await page.waitForFunction(() => document.activeElement?.id === "dishTitleRu");
}
async function addIngredient(page, query, grams, index) {
  const row = page.locator("#dishIngredients .dish-ingredient").nth(index);
  await row.locator('[data-dish-field="name"]').fill(query);
  await page.locator("#dishIngredients .dish-ingredient").nth(index).locator("ul li").first().waitFor();
  await page.locator("#dishIngredients .dish-ingredient").nth(index).locator("ul li").first().click();
  await row.locator('[data-dish-field="grams"]').fill(grams);
}
async function createDish(page, title, cookedMass) {
  await page.locator("#dishCreateInDiary").click();
  await page.locator("#dishBuilder").waitFor();
  await page.waitForFunction(() => document.activeElement?.id === "dishTitleRu");
  await page.locator("#dishTitleRu").fill(title);
  await page.locator("#dishTitleDe").fill(title);
  await addIngredient(page, "Курин", "150", 0);
  await page.locator('[data-dish-add-row="catalog"]').click();
  await addIngredient(page, "Яйц", "50", 1);
  if (cookedMass) await page.locator("#dishCookedMass").fill(cookedMass);
  await page.waitForTimeout(400);
}
async function saveDish(page) {
  await page.locator('#dishForm button[type="submit"]').first().click();
  await page.locator("#dishListView").waitFor();
}

test("composition separates input and output mass; nutrients show completeness", async () => {
  await browse({ viewport: { width: 1280, height: 1200 } }, async page => {
    await openBuilder(page);
    await createDish(page, "Аналитическое блюдо", "150");
    assert.equal(await page.locator("#dishIntelligence").isVisible(), true);
    assert.equal(await page.locator("#dishIntelligence .ri-tab").count(), 5);
    const composition = await page.locator("#dishIntelligence .ri-panel").innerText();
    assert.match(composition, /Масса исходных ингредиентов/);
    assert.match(composition, /Масса готового блюда/);
    assert.match(composition, /200/);
    assert.match(composition, /150/);
    await page.locator('[data-ri-tab="composition"]').focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator('[data-ri-tab="nutrients"]').evaluate(tab => tab === document.activeElement && tab.getAttribute("aria-selected") === "true"), true);
    await page.keyboard.press("Home");
    assert.equal(await page.locator('[data-ri-tab="composition"]').evaluate(tab => tab === document.activeElement), true);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator('[data-ri-tab="nutrients"]').evaluate(tab => tab === document.activeElement), true);
    await page.waitForTimeout(300);
    const nutrients = await page.locator("#dishIntelligence .ri-panel").innerText();
    assert.match(nutrients, /Витамин/);
    assert.match(nutrients, /известно|bekannt/);
    assert.match(nutrients, /полные данные|vollständige/);
    assert.match(nutrients, /не учитывает потери|berücksichtigt keine/);
  });
});

test("scaling by portions creates a real 4-portion copy and keeps the original", async () => {
  await browse({ viewport: { width: 1280, height: 1200 } }, async page => {
    await openBuilder(page);
    await createDish(page, "Порционное блюдо", "150");
    await saveDish(page);
    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    await page.locator('[data-ri-tab="scaling"]').click();
    await page.waitForTimeout(300);
    await page.locator("[data-scale-mode]").selectOption("portions");
    await page.waitForTimeout(300);
    await page.locator("[data-scale-value]").fill("4");
    await page.waitForTimeout(400);
    const preview = await page.locator("#dishIntelligence .ri-panel").innerText();
    assert.match(preview, /Порции копии:\s*4/);
    await page.locator("[data-scale-copy]").click();
    await page.waitForTimeout(600);
    await page.locator("#dishBack").click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#dishList li").count(), 2);
    await page.locator('#dishList [data-dish-action="edit"]').nth(1).click();
    await page.locator("#dishBuilder").waitFor();
    await page.locator('[data-ri-tab="composition"]').click();
    await page.waitForTimeout(300);
    assert.match(await page.locator("#dishIntelligence .ri-panel").innerText(), /Порции:\s*4/);
    await page.locator("#dishBack").click();
    await page.waitForTimeout(300);
    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    const grams = await page.locator('#dishIngredients .dish-ingredient [data-dish-field="grams"]').first().inputValue();
    assert.equal(grams, "150", "original recipe keeps its mass");
  });
});

test("allergen marks are isolated per saved recipe and per draft", async () => {
  await browse({ viewport: { width: 1280, height: 1200 } }, async page => {
    await openBuilder(page);
    await createDish(page, "Первое блюдо", "");
    await saveDish(page);
    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    await page.locator('[data-ri-tab="allergens"]').click();
    await page.waitForTimeout(300);
    await page.locator('[data-allergen="milk"]').selectOption("contains");
    await page.locator("#dishBack").click();
    await page.waitForTimeout(300);

    await page.locator("#dishCreateInDiary").click();
    await page.locator("#dishBuilder").waitFor();
    await page.waitForFunction(() => document.activeElement?.id === "dishTitleRu");
    await page.locator("#dishTitleRu").fill("Второе блюдо");
    await addIngredient(page, "Курин", "100", 0);
    await page.waitForTimeout(400);
    await page.locator('[data-ri-tab="allergens"]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-allergen="milk"]').inputValue(), "unknown", "new draft must not inherit marks");
    await page.locator('[data-allergen="milk"]').selectOption("cross");
    await page.locator("#dishBack").click();
    await page.waitForTimeout(300);

    await page.locator('#dishList [data-dish-action="edit"]').first().click();
    await page.locator("#dishBuilder").waitFor();
    await page.locator('[data-ri-tab="allergens"]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-allergen="milk"]').inputValue(), "contains");
  });
});

test("German labels and mobile layout remain usable", async () => {
  await browse({ viewport: { width: 390, height: 900 }, isMobile: true, hasTouch: true }, async page => {
    await openBuilder(page);
    await createDish(page, "Mobiles Gericht", "150");
    await page.evaluate(() => document.querySelector('#workspaceSidebar [data-workspace="language"]')?.click());
    await page.waitForTimeout(700);
    const tabs = await page.locator("#dishIntelligence .ri-tab").allInnerTexts();
    assert.match(tabs.join(" "), /Zusammensetzung|Nährstoffe|Allergene/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
  });
});
