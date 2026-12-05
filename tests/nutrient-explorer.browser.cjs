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
async function openCatalog(page) { await page.evaluate(() => { location.hash = "#catalog"; }); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(1200); await page.locator("#nutrientExplorer > summary").click(); await page.locator("#neRanking .ne-row").first().waitFor(); }

test("Explorer header matches compact disclosure design and preserves controls on reopening", async () => {
  for (const width of [320, 390, 1440]) {
    await browse({ viewport: { width, height: 900 }, hasTouch: width < 900 }, async page => {
      await page.goto(origin + "/#catalog", { waitUntil: "domcontentloaded" });
      const explorer = page.locator("#nutrientExplorer");
      const header = explorer.locator("summary");
      await header.waitFor();
      assert.equal(await header.innerText(), "Nutrient Explorer");
      assert.equal(await explorer.evaluate(node => node.open), false);
      assert.equal(await page.locator("#neNutrient").isVisible(), false);
      assert.ok(await header.evaluate(node => {
        const bounds = node.getBoundingClientRect();
        const icon = node.querySelector(".ne-summary-icon").getBoundingClientRect();
        const title = node.querySelector("#nutrientExplorerTitle").getBoundingClientRect();
        const arrow = node.querySelector(".ne-summary-chevron").getBoundingClientRect();
        return bounds.height >= 44 && icon.right <= title.left && title.right < arrow.left && bounds.right - arrow.right <= 20;
      }), "icon and title on the left, chevron on the right, touch-friendly height");
      const arrow = header.locator(".ne-summary-chevron");
      assert.equal(await arrow.evaluate(node => getComputedStyle(node).transform), "none");
      await arrow.click();
      assert.equal(await explorer.evaluate(node => node.open), true);
      assert.notEqual(await arrow.evaluate(node => getComputedStyle(node).transform), "none");
      await page.locator("#neSort").selectOption("asc");
      await page.locator("#neSearch").fill("Курин");
      await header.focus();
      await page.keyboard.press("Space");
      assert.equal(await explorer.evaluate(node => node.open), false);
      assert.equal(await page.locator("#neSearch").isVisible(), false);
      await page.keyboard.press("Enter");
      assert.equal(await explorer.evaluate(node => node.open), true);
      assert.equal(await page.locator("#neSort").inputValue(), "asc");
      assert.equal(await page.locator("#neSearch").inputValue(), "Курин");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    });
  }
});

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
    // New chicken-liver and other chicken entries may legitimately rank above breast.
    for (const name of await page.locator("#neRanking .ne-name").allTextContents()) assert.match(name, /курин/i);
    assert.ok(await page.locator('#neRanking .ne-row[data-id="chicken"]').count(), "original product is still returned outside the initial ranking");
    await page.locator(".ne-compare-toggle").first().check();
    assert.equal(await page.locator(".ne-compare-toggle:checked").count(), 1);
  });
});

test("unrelated catalog rendering keeps the open Explorer intact, while language changes refresh it", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await openCatalog(page);
    await page.locator("#neSearch").fill("Hähnchen");
    await page.locator(".ne-compare-toggle").first().check();
    await page.evaluate(() => {
      window.__explorerRowBeforeCatalogSearch = document.querySelector("#neRanking .ne-row");
      window.__explorerOptionBeforeCatalogSearch = document.querySelector("#neNutrient option");
    });
    await page.locator("#search").fill("Milch");
    assert.equal(await page.evaluate(() => (
      document.querySelector("#neRanking .ne-row") === window.__explorerRowBeforeCatalogSearch &&
      document.querySelector("#neNutrient option") === window.__explorerOptionBeforeCatalogSearch
    )), true, "catalog search must not rebuild the open, independent ranking or options");
    assert.equal(await page.locator("#neSearch").inputValue(), "Hähnchen");
    assert.equal(await page.locator(".ne-compare-toggle:checked").count(), 1);
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="language"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "de");
    assert.match(await page.locator("#nutrientExplorer .ne-content > .ne-hint").innerText(), /Nährstoff/);
    assert.equal(await page.evaluate(() => document.querySelector("#neRanking .ne-row") !== window.__explorerRowBeforeCatalogSearch), true);
    assert.equal(await page.locator("#neSearch").inputValue(), "Hähnchen");
    assert.equal(await page.locator(".ne-compare-toggle:checked").count(), 1);
  });
});
