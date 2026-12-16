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
    const context = await browser.newContext(options);
    const errors = [];
    context.on("weberror", event => errors.push(event.error().message));
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await callback(context);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("first visit follows the browser language and the choice is remembered", async () => {
  for (const [locale, lang] of [["de-DE", "de"], ["ru-RU", "ru"], ["en-US", "ru"]]) {
    await browse({ locale }, async context => {
      const page = await context.newPage();
      await page.goto(origin);
      await page.waitForFunction(expected => document.documentElement.lang === expected, lang);
      await page.locator("#overviewTitle").filter({ hasText: lang === "de" ? "Deine Welt" : "Твой мир" }).waitFor();
      if (locale !== "de-DE") return;
      await page.locator("#workspaceSidebar [data-workspace='language'], #langBtn").first().click();
      await page.reload();
      await page.waitForFunction(() => document.documentElement.lang === "ru");
    });
  }
});

test("German header controls stay inside narrow phone screens", async () => {
  for (const width of [320, 360, 390, 430]) {
    await browse({ locale: "de-DE", viewport: { width, height: 800 } }, async context => {
      const page = await context.newPage();
      await page.goto(origin);
      await page.waitForFunction(() => document.documentElement.lang === "de");
      const right = await page.locator("#langBtn").evaluate(node => node.getBoundingClientRect().right);
      assert.ok(right <= width, `${width}px: language button ends at ${right}`);
    });
  }
});

test("a second tab does not drop favorites saved by the first", async () => {
  await browse({ locale: "ru-RU", viewport: { width: 1280, height: 900 } }, async context => {
    const a = await context.newPage(), b = await context.newPage();
    await a.goto(origin + "/#catalog");
    await b.goto(origin + "/#catalog");
    const star = (page, id) => page.locator(`#products .favorite-btn[data-favorite-key="catalog:${id}"]`);
    await star(b, "egg").click();
    await a.waitForFunction(() => document.querySelector('#products .favorite-btn[data-favorite-key="catalog:egg"]')?.getAttribute("aria-pressed") === "true");
    await star(a, "milk").click();
    const saved = await a.evaluate(() => JSON.parse(localStorage.getItem("foodlab-favorites-v1")).items.map(item => item.id));
    assert.deepEqual(saved.sort(), ["egg", "milk"]);
  });
});

test("German tea section shows German descriptions", async () => {
  await browse({ locale: "de-DE" }, async context => {
    const page = await context.newPage();
    await page.goto(origin + "/#tea");
    await page.locator(".tea-card").first().waitFor();
    assert.doesNotMatch((await page.locator(".tea-card").allInnerTexts()).join(" "), /Свежий|Рекомендация/);
  });
});

test("a German user saves a dish with a German name only", async () => {
  await browse({ locale: "de-DE", viewport: { width: 1280, height: 900 } }, async context => {
    const page = await context.newPage();
    await page.goto(origin + "/#recipes");
    await page.getByRole("button", { name: "Gericht erstellen" }).first().click();
    await page.waitForFunction(() => document.activeElement?.id === "dishTitleDe");
    await page.locator("#dishTitleDe").fill("Haferbrei");
    const row = page.locator("#dishIngredients .dish-ingredient").first();
    await row.locator('[data-dish-field="name"]').fill("Hafer");
    await row.locator("ul li").first().click();
    await row.locator('[data-dish-field="grams"]').fill("100");
    await page.locator('#dishForm button[type="submit"]').first().click();
    await page.locator("#dishListView").getByText("Haferbrei").waitFor();
  });
});

test("longer science texts open in the app, in the glossary and on the technology page", async () => {
  await browse({ locale: "de-DE", viewport: { width: 390, height: 844 } }, async context => {
    const page = await context.newPage();
    await page.goto(origin + "/#science/glossary");
    await page.locator("#glossarySearch").fill("Viskosität");
    const card = page.locator(".glossary-card").first();
    await card.locator("summary").click();
    await card.getByRole("heading", { name: "In Küche und Produktion" }).waitFor();
    await page.goto(origin + "/#science/technology/freezing");
    await page.getByRole("heading", { name: "Ungefähre Lagerdauer" }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  });
});
