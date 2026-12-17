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
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#catalog", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#products .product");
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const open = (page, index) => page.locator("#products .product").nth(index).locator("[data-open-product]");
const title = page => page.locator("#modalTitle").innerText();
const anyInert = page => page.evaluate(() => [...document.body.children].some(element => element.inert));
const focusedIsOpener = (page, index) => page.evaluate(i => document.activeElement === document.querySelectorAll("#products .product")[i].querySelector("[data-open-product]"), index);

test("desktop: the panel is a region beside a catalog that stays usable, and another card replaces it", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    await page.waitForSelector("#modal.show");
    const modal = page.locator("#modal");
    assert.equal(await modal.getAttribute("role"), "region");
    assert.equal(await modal.getAttribute("aria-modal"), null);
    assert.equal(await anyInert(page), false);
    assert.equal(await page.evaluate(() => document.body.classList.contains("product-modal-open")), false);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("modal")).backgroundColor), "rgba(0, 0, 0, 0)");

    const first = await title(page);
    await open(page, 1).click();
    const second = await title(page);
    assert.notEqual(second, first);
    assert.equal(await page.locator("#modal.show").count(), 1);
    assert.deepEqual(await page.locator("#products .workspace-selected").evaluateAll(cards => cards.map(card => card.dataset.productKey)),
      [await page.locator("#products .product").nth(1).getAttribute("data-product-key")]);
    assert.match(await page.locator("#productPanelStatus").innerText(), new RegExp(second.replace(/[()]/g, ".")));

    await page.mouse.move(400, 500);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => scrollY) > 0, "catalog scrolls while the panel is open");

    const other = page.locator("#products .product").nth(2).locator("[data-compare-id]").first();
    await other.click();
    assert.equal(await other.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#modal.show").count(), 1);
  });
});

test("desktop: Esc and the close button close the panel and focus returns to the open card", async () => {
  await browse({ viewport: { width: 1280, height: 800 } }, async page => {
    await open(page, 0).click();
    await open(page, 2).click();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#modal.show").count(), 0);
    assert.equal(await page.locator("#products .workspace-selected").count(), 0);
    assert.equal(await focusedIsOpener(page, 2), true);

    await open(page, 1).click();
    await page.locator("#closeModal").click();
    assert.equal(await page.locator("#modal.show").count(), 0);
    assert.equal(await focusedIsOpener(page, 1), true);
  });
});

test("desktop: opening another section closes the panel", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    await page.locator('button:has-text("Дневник")').first().click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#modal.show").count(), 0);
    assert.equal(await page.locator("#diaryPage").isVisible(), true);
  });
});

test("desktop panel is compact: small picture, energy in one row, actions in two", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    const art = await page.locator("#modalContent .workspace-modal-art .product-art").boundingBox();
    assert.ok(art.height <= 180, "picture height " + art.height);
    const tops = await page.locator("#modalContent .nutri-table tr").evaluateAll(rows => rows.map(row => Math.round(row.getBoundingClientRect().top)));
    assert.equal(tops.length, 4);
    assert.equal(new Set(tops).size, 1, "energy cells share one row");
    const buttons = await page.locator("#modalContent .modal-actions > *").evaluateAll(items => items.map(item => Math.round(item.getBoundingClientRect().top)));
    assert.equal(buttons.length, 3);
    assert.equal(buttons[0], buttons[1]);
    assert.ok(buttons[2] > buttons[0], "details sits under compare and portion");
    const box = await page.locator("#modal .modal-box").evaluate(node => ({ scroll: node.scrollHeight, client: node.clientHeight }));
    assert.ok(box.scroll - box.client < 60, `panel nearly fits 900 px: ${box.scroll} vs ${box.client}`);
  });
});

test("below 1024 px the panel stays a modal dialog with focus trap and scroll lock", async () => {
  for (const width of [1023, 768, 390]) {
    await browse({ viewport: { width, height: 844 } }, async page => {
      await open(page, 0).click();
      const modal = page.locator("#modal");
      assert.equal(await modal.getAttribute("role"), "dialog", String(width));
      assert.equal(await modal.getAttribute("aria-modal"), "true");
      assert.equal(await anyInert(page), true);
      assert.equal(await page.evaluate(() => document.body.classList.contains("product-modal-open")), true);
      await page.keyboard.press("Escape");
      assert.equal(await modal.getAttribute("aria-hidden"), "true");
      assert.equal(await anyInert(page), false);
      assert.equal(await focusedIsOpener(page, 0), true);
    });
  }
});

test("resizing across 1024 px switches between dialog and region without leaving the page inert", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    await page.setViewportSize({ width: 800, height: 900 });
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#modal").getAttribute("role"), "dialog");
    assert.equal(await anyInert(page), true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#modal").getAttribute("role"), "region");
    assert.equal(await anyInert(page), false);
    assert.equal(await page.evaluate(() => document.body.classList.contains("product-modal-open")), false);
  });
});

test("German: the panel announces the new product when another card replaces it", async () => {
  const options = { viewport: { width: 1440, height: 900 }, locale: "de-DE" };
  await browse(options, async page => {
    await open(page, 0).click();
    await open(page, 1).click();
    assert.match(await page.locator("#productPanelStatus").innerText(), /^Produkt geöffnet: /);
  });
});
