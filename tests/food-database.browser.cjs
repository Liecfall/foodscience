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

async function openProduct(page, id) {
  await page.goto(origin + "/#product/" + id, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.MeloraProductPage.route());
  await page.waitForTimeout(500);
}

test("enriched product shows all six nutrient sections", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await openProduct(page, "chicken");
    const tabs = await page.locator(".product-tab").allInnerTexts();
    assert.deepEqual(tabs, ["Обзор", "Пищевая ценность", "Витамины и минералы", "Аминокислоты", "Жирные кислоты", "Источники"]);

    await page.locator('.product-tab[data-tab="micronutrients"]').click();
    const content = await page.locator('[data-panel="micronutrients"]').innerText();
    assert.match(content, /Витамин B12/);
    assert.match(content, /Селен/);
    // A Russian page writes its units in Russian.
    assert.match(content, /мкг|мг/);
    assert.doesNotMatch(content, /µg|mg/);

    await page.locator('.product-tab[data-tab="aminoAcids"]').click();
    assert.match(await page.locator('[data-panel="aminoAcids"]').innerText(), /Лейцин/);

    await page.locator('.product-tab[data-tab="fattyAcids"]').click();
    assert.match(await page.locator('[data-panel="fattyAcids"]').innerText(), /Насыщенные жирные кислоты/);

    await page.locator('.product-tab[data-tab="sources"]').click();
    const sources = await page.locator('[data-panel="sources"]').innerText();
    assert.match(sources, /USDA FoodData Central/);
    assert.match(sources, /171052/);
    const link = page.locator('[data-panel="sources"] a');
    assert.match(await link.getAttribute("href"), /food-details\/171052/);
  });
});

test("German labels and missing data are handled", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await openProduct(page, "chicken");
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="language"]').click();
    await page.waitForTimeout(500);
    assert.match(await page.locator('.product-tab[data-tab="micronutrients"]').innerText(), /Vitamine und Mineralstoffe/);
    await page.locator('.product-tab[data-tab="micronutrients"]').click();
    assert.match(await page.locator('[data-panel="micronutrients"]').innerText(), /Vitamin B12/);

    await openProduct(page, "usda-171719");
    await page.locator('.product-tab[data-tab="micronutrients"]').click();
    assert.match(await page.locator('[data-panel="micronutrients"]').innerText(), /Noch keine Daten/);
  });
});

test("nutrient sections stay usable on a phone", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await openProduct(page, "salmon");
    await page.locator('.product-tab[data-tab="nutrition"]').click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
    assert.match(await page.locator('[data-panel="nutrition"]').innerText(), /Натрий/);
    await page.locator('.product-tab[data-tab="fattyAcids"]').click();
    assert.match(await page.locator('[data-panel="fattyAcids"]').innerText(), /Омега-3 DHA/);
  });
});
