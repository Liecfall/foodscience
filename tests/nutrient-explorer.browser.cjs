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
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const numbers = async page => page.locator("#neRanking .ne-value").allInnerTexts();
async function openCatalog(page) { await page.evaluate(() => { location.hash = "#catalog"; }); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(1200); await page.locator("#nutrientExplorer > summary").click(); }

test("explorer ranks products by a selected nutrient", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await openCatalog(page);
    assert.equal(await page.locator("#nutrientExplorer").count(), 1);
    const rows = await page.locator("#neRanking .ne-row").count();
    assert.ok(rows > 0, "ranking must not be empty");
    assert.ok(await page.locator(".extended-badge").count() > 0, "extended badge expected");
    await page.locator("#neNutrient").selectOption("vitaminC");
    const desc = await numbers(page);
    assert.ok(desc.length >= 2);
    await page.locator("#neSort").selectOption("asc");
    const asc = await numbers(page);
    const parse = text => Number(text.replace(/[^0-9,.]/g, "").replace(",", "."));
    assert.ok(parse(asc[0]) <= parse(asc[1]), "ascending order expected");
  });
});

test("explorer compares up to three products", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await openCatalog(page);
    const toggles = page.locator(".ne-compare-toggle");
    await toggles.nth(0).check();
    await toggles.nth(1).check();
    assert.equal(await page.locator("#neCompare table").count(), 1);
    assert.equal(await page.locator("#neCompare thead th").count(), 3);
    await toggles.nth(2).check();
    assert.equal(await page.locator("#neCompare thead th").count(), 4);
    assert.ok(await page.locator("#neCompare tbody tr").count() > 14, "all comparison rows shown");
  });
});

test("explorer is localized and mobile friendly", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await openCatalog(page);
    assert.equal(await page.locator("#nutrientExplorer").count(), 1);
    await page.evaluate(() => document.querySelector('#workspaceSidebar .workspace-link[data-workspace="language"]')?.click());
    await page.waitForTimeout(600);
    assert.match(await page.locator("#nutrientExplorer .ne-field").first().innerText(), /Nährstoff/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
  });
});


test("search finds a product outside the top-12", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await openCatalog(page);
    await page.locator("#neSearch").fill("Курин");
    await page.waitForTimeout(300);
    const rows = await page.locator("#neRanking .ne-row").count();
    assert.ok(rows >= 1, "search result expected");
    assert.match(await page.locator("#neRanking .ne-row").first().innerText(), /Курин/);
    await page.locator(".ne-compare-toggle").first().check();
    assert.equal(await page.locator(".ne-compare-toggle:checked").count(), 1);
  });
});
