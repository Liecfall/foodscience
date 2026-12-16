"use strict";

// Regression checks for the stabilisation fixes: clipping, overflow, focus ring,
// language-dependent formats and phone form controls.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, hash, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage({ locale: "de-DE", ...options });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForTimeout(500);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const overflow = (page, selector) => page.evaluate(selector => [...document.querySelectorAll(selector)]
  .filter(element => element.getClientRects().length && element.scrollWidth > element.clientWidth + 1)
  .map(element => element.textContent.trim().slice(0, 40)), selector);

test("German sidebar labels fit without horizontal scrolling", async () => {
  for (const width of [1024, 1366]) {
    await browse({ viewport: { width, height: 900 } }, "", async page => {
      assert.deepEqual(await overflow(page, ".workspace-nav, .workspace-link, .workspace-link span"), []);
    });
  }
});

test("science categories and headings keep long German words inside", async () => {
  for (const width of [320, 390, 1366]) {
    await browse({ viewport: { width, height: 900 } }, "#science", async page => {
      assert.deepEqual(await overflow(page, "#sciencePage h1, #sciencePage h3, .science-cats > *"), []);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    });
  }
});

test("German category names are not split in the middle of a word", async () => {
  for (const width of [390, 768, 1024, 1366, 1920]) {
    await browse({ viewport: { width, height: 900 } }, "#science", async page => {
      const split = await page.locator(".science-cats h3").evaluateAll(headings => headings.flatMap(heading => {
        const text = heading.firstChild;
        return [...text.textContent.matchAll(/\S+/g)].filter(word => {
          const range = document.createRange();
          range.setStart(text, word.index);
          range.setEnd(text, word.index + word[0].length);
          return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size > 1;
        }).map(word => word[0]);
      }));
      assert.deepEqual(split, []);
    });
  }
});

test("product values use a decimal comma and dates the day-month-year order", async () => {
  await browse({ viewport: { width: 1366, height: 900 } }, "#product/catalog%3Aapple", async page => {
    for (const tab of await page.locator(".product-tab").all()) await tab.click();
    const text = await page.locator("#productDetailPage").textContent();
    assert.match(text, /\d,\d\s?g/);
    assert.doesNotMatch(text, /\d\.\d\s?g\b/);
    assert.match(text, /\d{2}\.\d{2}\.20\d{2}/);
    assert.doesNotMatch(text, /20\d{2}-\d{2}-\d{2}/);
  });
});

test("product source panel wraps long sources", async () => {
  for (const width of [375, 1366]) {
    await browse({ viewport: { width, height: 900 } }, "#product/catalog%3Achicken", async page => {
      for (const tab of await page.locator(".product-tab").all()) await tab.click();
      assert.ok(await page.locator(".source-list").count());
      assert.deepEqual(await overflow(page, ".source-list, .source-list dd"), []);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    });
  }
});

test("heading focus ring shows for the keyboard only", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, "#catalog", async page => {
    const ring = () => page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      return [document.activeElement.tagName, style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0];
    });
    for (const workspace of ["recipes", "diary"]) {
      await page.locator('#workspaceSidebar [data-workspace="' + workspace + '"]').click();
      await page.waitForTimeout(400);
      const [tag, visible] = await ring();
      assert.equal(/^H[12]$/.test(tag) && visible, false, workspace);
    }
    // Still in pointer mode, open a product page.
    await page.evaluate(() => location.hash = "#product/catalog%3Achicken");
    await page.locator("#productPageTitle").waitFor();
    await page.waitForTimeout(400);
    assert.equal((await ring())[1], false, "product title after a click");
    await page.keyboard.press("Tab");
    await page.evaluate(() => { const title = document.querySelector("#productPageTitle"); title.blur(); title.focus(); });
    assert.equal((await ring())[1], true, "product title after the keyboard");
  });
});

test("numbers, plurals and lab examples follow the language", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, "#lab/scaling", async page => {
    assert.deepEqual(await page.evaluate(() => [1, 2].map(portions)), ["1 Portion", "2 Portionen"]);
    await page.locator('[data-lab-action="example"]').click();
    const values = await page.locator("#labForm input").evaluateAll(inputs => inputs.map(input => input.value));
    assert.ok(values.includes("Mehl") || values.includes("Wasser"), values.join());
    assert.equal(values.some(value => /[а-яё]/i.test(value)), false);
    // Switching is instant: the same document, no reload.
    await page.evaluate(() => window.__sameDocument = true);
    await page.locator("#workspaceSidebar [data-workspace='language']").click();
    assert.equal(await page.evaluate(() => window.__sameDocument), true);
    assert.deepEqual(await page.evaluate(() => [1, 2, 5].map(portions)), ["1 порция", "2 порции", "5 порций"]);
  });
});

test("phone form fields are at least 16px so iOS does not zoom", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "#lab/scaling", async page => {
    const small = await page.locator("input, select, textarea").evaluateAll(fields => fields
      .filter(field => field.getClientRects().length && parseFloat(getComputedStyle(field).fontSize) < 16)
      .map(field => field.id || field.name));
    assert.deepEqual(small, []);
  });
});
