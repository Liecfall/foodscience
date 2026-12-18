"use strict";

// Switching pages with the bottom tab bar must stay fast and correct, also when the taps come quickly and in any order.
// The catalog grid is not rebuilt when its filters did not change, so these tests also guard against a stale grid.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const nav = ".mobile-journal-nav";
const tabs = { overview: ["[data-nav=\"overview\"]", "#home"], catalog: ["#mobileCatalogNav", "#catalog"], diary: ["[data-open-diary]", "#diary"] };

async function open(callback, contextOptions = {}) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ locale: "ru-RU", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...contextOptions });
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#catalog", { waitUntil: "load" });
    await page.waitForSelector("#products .product");
    await page.waitForTimeout(600);
    await callback(page, context, problems);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
  }
}

const tap = async (page, key) => {
  const box = await page.locator(`${nav} ${tabs[key][0]}`).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
};
const state = page => page.evaluate(selector => ({
  hash: location.hash,
  current: document.querySelector(`${selector} > [aria-current]`)?.textContent.trim(),
  drop: document.querySelector(`${selector} > [data-lg-on]`)?.textContent.trim(),
  shown: ["home", "overviewPage", "diaryPage"].filter(id => !document.getElementById(id).hidden),
}), nav);

test("quick taps in random order: every tap opens its page and the last one wins", async () => {
  await open(async (page, context) => {
    await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const keys = Object.keys(tabs);
    let seed = 5, previous = "catalog", last = "catalog";
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let index = 0; index < 36; index += 1) {
      let key;
      do key = keys[Math.floor(random() * keys.length)]; while (key === previous);
      previous = last = key;
      await tap(page, key);
      await page.waitForTimeout(20 + Math.floor(random() * 90));
    }
    await page.waitForTimeout(1500);
    const result = await state(page);
    const labels = { overview: "Обзор", catalog: "Каталог", diary: "Дневник" };
    assert.equal(result.hash, tabs[last][1], "page");
    assert.equal(result.current, labels[last], "current tab");
    assert.equal(result.drop, labels[last], "glass drop");
    assert.equal(result.shown.length, 1, "exactly one screen is visible");
  });
});

test("returning to the catalog keeps search and filters without a stale grid", async () => {
  await open(async page => {
    await page.fill("#search", "лосось");
    await page.waitForTimeout(500);
    const before = await page.locator("#products > .product").count();
    assert.ok(before > 0 && before < 50, "the search narrows the list");
    for (const away of ["overview", "diary", "overview"]) {
      await tap(page, away);
      await page.waitForTimeout(500);
      await tap(page, "catalog");
      await page.waitForSelector("#products .product");
      await page.waitForTimeout(400);
      assert.equal(await page.inputValue("#search"), "лосось");
      assert.equal(await page.locator("#products > .product").count(), before, "same cards after coming back from " + away);
    }
    // the search is cleared while another page is open: the grid must catch up, not show the old result
    await tap(page, "overview");
    await page.waitForTimeout(400);
    await page.evaluate(() => { const input = document.getElementById("search"); input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); });
    await tap(page, "catalog");
    await page.waitForTimeout(600);
    assert.ok(await page.locator("#products > .product").count() > 300, "the full list is back");
  });
});

test("language switched on another page: the catalog is rebuilt in that language when you come back", async () => {
  await open(async page => {
    await tap(page, "diary");
    await page.waitForTimeout(500);
    await page.locator("#langBtn").click();
    await page.waitForTimeout(600);
    const lang = await page.evaluate(() => document.documentElement.lang);
    await tap(page, "catalog");
    await page.waitForSelector("#products .product");
    await page.waitForTimeout(400);
    const heading = await page.evaluate(() => document.getElementById("catalogTitle")?.textContent.trim());
    const first = await page.locator("#products > .product").first().innerText();
    assert.equal(lang, "de");
    assert.ok(/Hähnchen|Huhn|Brust|Ei|Lachs|Milch|Hafer|Apfel|g\b/.test(first) && !/Куриная грудка/.test(first), first.slice(0, 60) + " / " + heading);
  });
});

test("off-screen catalog cards are skipped by the renderer but keep their place in the list", async () => {
  await open(async page => {
    const info = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#products > .product")];
      return { skipped: getComputedStyle(cards[0]).contentVisibility, count: cards.length, grid: document.getElementById("products").getBoundingClientRect().height };
    });
    assert.equal(info.skipped, "auto");
    // 2 columns at 390 px, about 338 px per row: the list is as tall as before, so the scroll bar and "return to card" still work
    assert.ok(info.grid > (info.count / 2) * 300, "list height " + info.grid);
  });
});

test("switching tabs does not rebuild the catalog grid when nothing changed", async () => {
  await open(async page => {
    await page.evaluate(() => { window.__rebuilt = 0; new MutationObserver(list => { window.__rebuilt += list.filter(item => item.type === "childList").length; }).observe(document.getElementById("products"), { childList: true }); });
    for (const key of ["overview", "catalog", "diary", "catalog", "overview", "catalog"]) {
      await tap(page, key);
      await page.waitForTimeout(450);
    }
    assert.equal(await page.evaluate(() => window.__rebuilt), 0);
    assert.equal((await state(page)).hash, "#catalog");
  });
});
