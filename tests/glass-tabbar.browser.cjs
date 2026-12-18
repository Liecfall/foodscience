"use strict";

// The bottom tab bar is the one Liquid Glass element (vendor/liquid-glass). It must stay a normal, usable nav bar
// with the effect on, off (script missing), in forced-colors mode and at widths where the bar is hidden.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const nav = ".mobile-journal-nav";

async function open(contextOptions, callback, { blockGlass = false } = {}) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ locale: "ru-RU", viewport: { width: 390, height: 844 }, ...contextOptions });
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      if (blockGlass && url.pathname.startsWith("/vendor/liquid-glass/")) return route.abort();
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#catalog", { waitUntil: "load" });
    await page.waitForSelector("#products .product");
    await page.waitForTimeout(500);
    await callback(page, problems);
  } finally {
    await browser.close();
  }
}

const tabs = page => page.locator(`${nav} > :is(a, button)`);
const current = page => page.evaluate(selector => [...document.querySelectorAll(selector + " > [aria-current]")]
  .map(node => node.querySelector("small").textContent.trim() + "=" + node.getAttribute("aria-current")).join(","), nav);

test("glass tab bar: five tabs of at least 44 px, readable accent, no script errors", async () => {
  await open({}, async (page, problems) => {
    assert.equal(await page.locator(nav).getAttribute("data-glass"), "tabs");
    assert.ok(await page.locator(nav).evaluate(node => node.classList.contains("lg-host")), "the library took the bar over");
    assert.equal(await tabs(page).count(), 5);
    for (const box of await tabs(page).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()))) {
      assert.ok(box.width >= 44 && box.height >= 44, JSON.stringify(box));
    }
    const accent = await page.locator(nav).evaluate(node => getComputedStyle(node).getPropertyValue("--glass-accent").trim().toLowerCase());
    assert.equal(accent, "#244b3c");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no horizontal overflow");
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: navigation and the current page mark behave as without the effect", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    assert.equal(await current(page), "Каталог=page");
    await page.locator(`${nav} [data-open-diary]`).tap();
    await page.waitForFunction(() => location.hash === "#diary");
    assert.equal(await current(page), "Дневник=page");
    // КБЖУ and Ещё open a panel; they never become the current page, so the drop must not stay on them.
    await page.locator(`${nav} [data-open-nutrition]`).tap();
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    assert.equal(await current(page), "Дневник=page");
    await page.locator(`${nav} #mobileMoreBtn`).tap();
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    assert.equal(await current(page), "Дневник=page");
    await page.locator(`${nav} #mobileCatalogNav`).tap();
    await page.waitForFunction(() => location.hash === "#catalog");
    assert.equal(await current(page), "Каталог=page");
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: keyboard reaches all five tabs with a visible focus ring", async () => {
  await open({}, async page => {
    await page.locator(`${nav} [data-nav="overview"]`).focus();
    await page.keyboard.press("Shift+Tab");
    const seen = [];
    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press("Tab");
      seen.push(await page.evaluate(selector => {
        const node = document.activeElement, style = getComputedStyle(node);
        return { inside: !!node.closest(selector), width: parseFloat(style.outlineWidth), style: style.outlineStyle };
      }, nav));
    }
    assert.equal(seen.filter(item => item.inside).length, 5, JSON.stringify(seen));
    assert.ok(seen.every(item => item.style !== "none" && item.width >= 2), JSON.stringify(seen));
  });
});

test("glass tab bar: without the script the bar keeps its plain look and still works", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    assert.equal(await page.locator(nav).evaluate(node => node.classList.contains("lg-host")), false);
    assert.equal(await tabs(page).count(), 5);
    const bar = await page.locator(nav).evaluate(node => { const style = getComputedStyle(node); return { background: style.backgroundColor, blur: style.backdropFilter }; });
    assert.notEqual(bar.background, "rgba(0, 0, 0, 0)");
    assert.match(bar.blur, /blur/);
    await page.locator(`${nav} [data-nav="overview"]`).tap();
    await page.waitForFunction(() => location.hash === "#home");
    assert.equal(await current(page), "Обзор=page");
  }, { blockGlass: true });
});

test("glass tab bar: forced-colors mode skips the effect without errors", async () => {
  await open({ forcedColors: "active" }, async (page, problems) => {
    assert.equal(await page.locator(nav).getAttribute("data-glass"), null);
    assert.equal(await page.locator(nav).evaluate(node => node.classList.contains("lg-host")), false);
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: hidden on wide screens, shown on tablets narrower than 900 px", async () => {
  for (const [width, display] of [[1024, "none"], [768, "grid"]]) {
    await open({ viewport: { width, height: 900 } }, async (page, problems) => {
      assert.equal(await page.locator(nav).evaluate(node => getComputedStyle(node).display), display, String(width));
      assert.deepEqual(problems, []);
    });
  }
});
