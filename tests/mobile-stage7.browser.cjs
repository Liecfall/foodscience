"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(width, height, hash, callback, { locale = "ru-RU", motion = "reduce" } = {}) {
  const phone = width < 900;
  const context = await browser.newContext({ viewport: { width, height }, locale, isMobile: phone, hasTouch: phone, reducedMotion: motion });
  try {
    const page = await context.newPage();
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
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForFunction(() => window.MeloralabNavigation);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const height = (page, selector) => page.locator(selector).filter({ visible: true }).first().evaluate(node => node.getBoundingClientRect().height);

test("between 851 and 899px the bottom bar is there and the header fits; the sidebar takes over at 900px", async () => {
  for (const locale of ["ru-RU", "de-DE"]) {
    for (const width of [851, 899, 900]) {
      await browse(width, 900, "#catalog", async page => {
        const state = await page.evaluate(() => ({
          bar: document.querySelector(".mobile-journal-nav").checkVisibility(),
          sidebar: document.querySelector("#workspaceSidebar").checkVisibility(),
          outside: [...document.querySelectorAll("body > header a, body > header button")].filter(node => node.checkVisibility() && node.getBoundingClientRect().right > innerWidth).map(node => node.textContent.trim())
        }));
        assert.deepEqual(state, { bar: width < 900, sidebar: width >= 900, outside: [] }, width + " " + locale);
      }, { locale });
    }
  }
});

test("a phone held sideways shows every entry of the More menu without scrolling", async () => {
  await browse(844, 390, "#catalog", async page => {
    await page.locator("#mobileMoreBtn").click();
    const hidden = await page.locator("#mobileMoreMenu").evaluate(menu => {
      const box = menu.getBoundingClientRect();
      return [...menu.querySelectorAll("a, button")].filter(node => { const r = node.getBoundingClientRect(); return r.height && (r.top < box.top - 1 || r.bottom > box.bottom + 1); }).map(node => node.textContent.trim());
    });
    assert.deepEqual(hidden, []);
  });
});

test("small links and controls are at least 44px on a phone", async () => {
  const checks = [
    ["#catalog", ".legal-links a"],
    ["#product/chicken", ".raster-key"],
    ["#science/technology", ".science-quick a"],
    ["#science/technology", ".science-wrap > p:first-child > a"],
    ["#science/glossary", ".tech-related-link"],
    ["#science/glossary", ".glossary-more summary"],
    ["#science/technology/compare", "#techCompareA"],
    ["#lab/cost", ".lab-add"]
  ];
  for (const [hash, selector] of checks) {
    await browse(390, 844, hash, async page => {
      assert.ok(await height(page, selector) >= 43.5, hash + " " + selector);
    });
  }
});

test("a press anywhere on a science card opens its article", async () => {
  await browse(390, 844, "#science/technology", async page => {
    const card = page.locator(".tech-card").first();
    const target = await card.locator("h3 a").getAttribute("href");
    const box = await card.boundingBox();
    await card.click({ position: { x: box.width / 2, y: box.height - 12 } });
    await page.waitForFunction(hash => location.hash === hash, target);
  });
});

test("the calculator shows the energy result on a 320x640 screen", async () => {
  await browse(320, 640, "#catalog", async page => {
    await page.locator("[data-open-nutrition]").filter({ visible: true }).first().click();
    const energy = page.locator("#drawerResult .energy");
    await energy.waitFor();
    const bar = await page.locator(".mobile-journal-nav").evaluate(node => node.getBoundingClientRect().top);
    await page.waitForFunction(limit => document.querySelector("#drawerResult .energy").getBoundingClientRect().bottom <= limit, bar);
  });
});

test("the old #home address starts Tab at the skip link", async () => {
  await browse(1440, 900, "#home", async page => {
    await page.waitForTimeout(100);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "catalog-skip-link");
  });
});

test("a favourite switch is confirmed by a pulse only when motion is allowed", async () => {
  for (const motion of ["no-preference", "reduce"]) {
    await browse(390, 844, "#catalog", async page => {
      const button = page.locator("#products [data-favorite-key]").first();
      const key = await button.getAttribute("data-favorite-key");
      await button.click();
      const after = page.locator('#products [data-favorite-key="' + key + '"]');
      await page.waitForFunction(value => document.querySelector('#products [data-favorite-key="' + value + '"]').classList.contains("just-toggled"), key);
      assert.equal(await after.getAttribute("aria-pressed"), "true");
      const name = await after.evaluate(node => getComputedStyle(node).animationName);
      assert.equal(name, motion === "reduce" ? "none" : "confirm-pop", motion);
    }, { motion });
  }
});

test("text enlarged to 150% on a 320px phone does not push the page sideways", async () => {
  for (const hash of ["#catalog", "#diary", "", "#science/technology"]) {
    await browse(320, 640, hash, async page => {
      await page.addStyleTag({ content: "html { font-size: 150% !important; }" });
      await page.waitForTimeout(300);
      const outside = await page.evaluate(() => [...document.querySelectorAll("body > header button, main h1, main h2, section h1, section h3 > a, #diaryList")]
        .filter(node => node.checkVisibility() && node.getBoundingClientRect().right > innerWidth + 1).map(node => node.id || node.textContent.trim().slice(0, 30)));
      assert.deepEqual(outside, [], hash);
    }, { locale: "de-DE" });
  }
});
