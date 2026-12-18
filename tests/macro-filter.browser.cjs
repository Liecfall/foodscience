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

const openPanel = async page => { await page.locator("#catalogOptions > summary").click(); await page.waitForSelector("#macroFilter", { state: "visible" }); };
const setSlider = (page, id, value) => page.locator(id).evaluate((node, next) => { node.value = String(next); node.dispatchEvent(new Event("input", { bubbles: true })); }, value);
const switchLanguage = page => page.locator("#workspaceSidebar [data-workspace='language'], #langBtn").first().click();
const countText = page => page.locator("#count").innerText();

test("desktop: sort, view and filter share one top-aligned row of equal columns", async () => {
  for (const width of [1440, 1024]) {
    await browse({ viewport: { width, height: 900 } }, async page => {
      await openPanel(page);
      const boxes = await page.evaluate(() => ["#catalogSort", ".catalog-options-view", "#macroFilter"].map(selector => {
        const node = document.querySelector(selector), box = (selector === "#catalogSort" ? node.closest(".catalog-sort-field") : node).getBoundingClientRect();
        return { top: Math.round(box.top), left: Math.round(box.left), width: Math.round(box.width) };
      }));
      assert.ok(new Set(boxes.map(box => box.top)).size === 1, `tops ${width}: ${JSON.stringify(boxes)}`);
      assert.ok(boxes[0].left < boxes[1].left && boxes[1].left < boxes[2].left, "order sort, view, filter");
      assert.ok(Math.max(...boxes.map(box => box.width)) - Math.min(...boxes.map(box => box.width)) <= 2, "equal columns " + JSON.stringify(boxes));
      const slider = await page.locator("#macroProtein").boundingBox();
      assert.ok(slider.width <= 281, "slider width " + slider.width);
      const card = await page.locator("#macroFilter").evaluate(node => { const style = getComputedStyle(node); return [style.borderTopWidth, style.backgroundColor, style.paddingTop]; });
      assert.deepEqual(card, ["0px", "rgba(0, 0, 0, 0)", "0px"], "no separate card");
      const sizes = await page.evaluate(() => [".catalog-sort-field label", "#macroFilterTitle"].map(selector => { const style = getComputedStyle(document.querySelector(selector)); return [style.fontSize, style.color, style.fontWeight]; }));
      assert.deepEqual(sizes[1], sizes[0], "title looks like the Sort label");
    });
  }
});

test("below 1024 px the three blocks stack; nothing overflows and touch targets are 44 px", async () => {
  for (const width of [768, 375, 320]) {
    await browse({ viewport: { width, height: 800 }, hasTouch: true }, async page => {
      await openPanel(page);
      const lefts = await page.evaluate(() => [".catalog-sort-field", ".catalog-options-view", "#macroFilter"].map(selector => Math.round(document.querySelector(selector).getBoundingClientRect().top)));
      assert.ok(lefts[0] < lefts[1] && lefts[1] < lefts[2], "stacked " + lefts);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "overflow @" + width);
      await setSlider(page, "#macroProtein", 10);
      const small = await page.evaluate(() => [...document.querySelectorAll("#macroFilter input, #macroFilter button")]
        .map(node => { const box = node.getBoundingClientRect(); return { id: node.id, w: Math.round(box.width), h: Math.round(box.height) }; }).filter(box => box.h < 44 || box.w < 44));
      assert.deepEqual(small, []);
    });
  }
});

test("scale labels, 'any' at the off end, aria-valuetext and label association", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await openPanel(page);
    const scales = await page.locator(".macro-scale").evaluateAll(items => items.map(item => [...item.children].map(child => child.textContent).join(" | ")));
    assert.deepEqual(scales, ["0 г | 40 г", "0 г | 60 г", "0 г | 80 г"]);
    for (const id of ["Protein", "Fat", "Carb"]) assert.equal(await page.locator(`#macro${id}Out`).innerText(), "Любые");
    assert.equal(await page.locator("#macroProtein").getAttribute("aria-valuetext"), "Любые");
    assert.equal(await page.locator('label[for="macroProtein"]').innerText(), "Белки, не меньше");
    await page.locator("#macroProtein").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#macroProtein").inputValue(), "2", "arrow keys move by 1 g");
    assert.equal(await page.locator("#macroProtein").getAttribute("aria-valuetext"), "2 г");
    await setSlider(page, "#macroFat", 60);
    assert.equal(await page.locator("#macroFatOut").innerText(), "Любые");
    await setSlider(page, "#macroFat", 20);
    assert.equal(await page.locator("#macroFatOut").innerText(), "20 г");
    await switchLanguage(page);
    assert.equal(await page.locator("#macroFatOut").innerText(), "20 g");
    assert.equal(await page.locator("#macroCarbOut").innerText(), "Alle");
    assert.equal(await page.locator('label[for="macroProtein"]').innerText(), "Eiweiß, mindestens");
    assert.equal(await page.locator("#macroFilterTitle").innerText(), "Filter nach Nährstoffen (pro 100 g)");
    assert.equal(await page.locator("#macroReset").innerText(), "Filter zurücksetzen");
    assert.match(await page.locator(".macro-scale").first().innerText(), /0 g\s*40 g/);
  });
});

test("an active filter shows the badge, the filtered count and a reset that keeps the layout still", async () => {
  // 1024 px: the filter column is narrow enough that the title and the reset button wrap in any font.
  await browse({ viewport: { width: 1024, height: 900 } }, async page => {
    const before = await countText(page);
    assert.doesNotMatch(before, /по фильтру/);
    assert.equal(await page.locator("#catalogOptionsBadge").isVisible(), false, "badge hidden without a filter");
    await openPanel(page);
    assert.equal(await page.locator("#macroReset").isVisible(), false);
    // Measured inside the block: the count line above may wrap differently with other fonts, which is not the filter moving.
    const offset = async () => (await page.locator("#macroProtein").boundingBox()).y - (await page.locator("#macroFilter").boundingBox()).y;
    const slider = await offset();
    await setSlider(page, "#macroProtein", 20);
    await setSlider(page, "#macroCarb", 10);
    assert.equal(await offset(), slider, "the grid does not move");
    assert.equal(await page.locator("#macroReset").isVisible(), true);
    assert.equal((await page.locator("#catalogOptionsBadge > [aria-hidden]").innerText()).trim(), "2");
    assert.equal(await page.locator("#catalogOptionsBadge .visually-hidden").textContent(), "Активных фильтров: 2");
    const text = await countText(page), match = text.match(/Найдено: ([\d\s  ]+) продукт\S* · по фильтру: ([\d\s  ]+) из ([\d\s  ]+)/);
    assert.ok(match, text);
    const [found, kept, total] = match.slice(1).map(value => Number(value.replace(/\D/g, "")));
    assert.equal(found, kept);
    assert.ok(found > 0 && found < total, text);
    assert.equal(await page.locator("#products .product").count(), found);
    await page.locator("#catalogOptions > summary").click();
    assert.equal(await page.locator("#catalogOptionsBadge").isVisible(), true, "badge stays visible with the panel collapsed");
    await page.locator("#catalogOptions > summary").click();
    await switchLanguage(page);
    assert.match(await countText(page), /nach Filter: \d.* von \d/);
    await page.locator("#macroReset").click();
    assert.equal(await page.locator("#macroReset").isVisible(), false);
    assert.equal(await page.locator("#catalogOptionsBadge").isVisible(), false);
    assert.doesNotMatch(await countText(page), /nach Filter/);
    assert.equal(await page.locator("#macroProtein").inputValue(), "0");
  });
});

test("the filter state survives a reload and the badge returns", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await openPanel(page);
    await setSlider(page, "#macroFat", 5);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-filters-v1")).macroFilter);
    assert.deepEqual(saved, { minProtein: 0, maxFat: 5, maxCarb: null });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("#products .product");
    assert.equal(await page.locator("#macroFat").inputValue(), "5");
    assert.equal((await page.locator("#catalogOptionsBadge > [aria-hidden]").innerText()).trim(), "1");
    const fats = await page.evaluate(() => [...document.querySelectorAll("#products .product")].length);
    assert.ok(fats > 0);
  });
});
