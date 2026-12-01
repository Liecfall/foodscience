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

async function go(page, hash) {
  await page.goto(origin + hash, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
}

test("product routes accept plain, canonical and broken ids", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    assert.equal(await page.evaluate(() => location.hash), "#product/catalog%3Achicken");
    assert.equal(await page.locator(".product-tab").count(), 5);
    assert.match(await page.locator("#productPageTitle").innerText(), /Куриная грудка/);

    await go(page, "/#product/catalog%3Achicken");
    assert.equal(await page.locator(".product-tab").count(), 5);

    await go(page, "/#product/unknown-thing");
    assert.equal(await page.evaluate(() => location.hash), "#product/unknown-thing");
    assert.match(await page.locator("#productPageBody").innerText(), /Продукт не найден/);

    await go(page, "/#product/%E0%A4%A");
    assert.equal(await page.evaluate(() => location.hash), "#product/%E0%A4%A");
    assert.match(await page.locator("#productPageBody").innerText(), /Продукт не найден/);
  });
});

test("quick panel to full page and back keeps the catalogue context", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="products"]').click();
    await page.locator("#search").fill("Lachs");
    await page.waitForTimeout(400);
    const cards = await page.locator("#products .product").count();
    assert.ok(cards >= 1);
    await page.locator("#products .product").first().click();
    await page.locator("[data-modal-details]").click();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => location.hash.startsWith("#product/")), true);
    await page.locator("#productBack").click();
    await page.waitForTimeout(600);
    assert.equal(await page.locator("#search").inputValue(), "Lachs");
    assert.equal(await page.locator("#products .product").count(), cards);
  });
});

test("favourite and compare keep the open tab and move focus", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    await page.locator('.product-tab[data-tab="technology"]').click();
    await page.locator(".product-actions [data-favorite-key]").click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.product-tab[aria-selected="true"]').getAttribute("data-tab"), "technology");
    assert.equal(await page.locator(".product-actions [data-favorite-key]").getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-favorite-key")), true);

    await page.locator(".product-actions [data-compare-id]").click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.product-tab[aria-selected="true"]').getAttribute("data-tab"), "technology");
    assert.equal(await page.locator(".product-actions [data-compare-id]").getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-compare-id")), true);
  });
});

test("language switch keeps the product and its tab", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    await page.locator('.product-tab[data-tab="storage"]').click();
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="language"]').click();
    await page.waitForTimeout(500);
    assert.match(await page.locator("#productPageTitle").innerText(), /Hähnchenbrust/);
    assert.equal(await page.locator('.product-tab[aria-selected="true"]').getAttribute("data-tab"), "storage");
    assert.match(await page.locator('.product-tab[aria-selected="true"]').innerText(), /Lagerung/);
  });
});

test("table view favourite, sidebar compare and history work", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="products"]').click();
    await page.locator("#catalogViewTable").click();
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#productsTableWrap tbody tr").count(), 304);
    await page.locator("#productsTableWrap .favorite-btn").first().click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#productsTableWrap .favorite-btn").first().getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-favorite-key")), true);

    await page.locator('#workspaceSidebar .workspace-link[data-workspace="compare"]').click();
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => document.body.dataset.workspaceView), "compare");

    await page.evaluate(() => window.MeloraProductPage.open("chicken"));
    await page.waitForTimeout(400);
    await page.evaluate(() => window.MeloralabNavigation.openDiary());
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => location.hash), "#diary");
    await page.goBack();
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => location.hash), "#product/catalog%3Achicken");
    assert.equal(await page.locator("#productDetailPage").evaluate(node => node.hidden), false);
  });
});

test("dashboard history is deduplicated and capped", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.evaluate(() => sessionStorage.removeItem("melora-recent-views-v1"));
    for (const id of ["chicken", "egg", "chicken", "salmon"]) {
      await page.evaluate(key => window.MeloraProductPage.open(key), id);
      await page.waitForTimeout(200);
    }
    await page.evaluate(() => window.MeloralabNavigation.showOverview());
    await page.waitForTimeout(500);
    const names = await page.locator("#overviewRecent .overview-tile-name").allInnerTexts();
    assert.equal(names.length, 3);
    assert.equal(new Set(names).size, 3);
  });
});
