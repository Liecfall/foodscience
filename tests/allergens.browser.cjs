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
    page.on("console", message => { if (message.type() === "error" && message.text().indexOf("Failed to load resource") === -1) errors.push("console: " + message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#science/allergens", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("allergen list, search and direct detail", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    assert.equal(await page.locator(".allergen-card").count(), 14);
    await page.locator("#allergenSearch").fill("молоко");
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".allergen-card").count(), 1);
    assert.match(await page.locator(".allergen-card").innerText(), /Молоко/);
    await page.locator(".allergen-card a").click();
    await page.waitForTimeout(600);
    assert.match(await page.locator("#scienceTitle").innerText(), /Молоко/);
    assert.match(await page.locator(".science-detail").innerText(), /лактоз|Laktose/i);
    assert.match(await page.locator(".science-sources").innerText(), /1169\/2011/);
    assert.match(await page.locator(".science-detail").innerText(), /Исключения из маркировки/);
    assert.match(await page.locator(".science-detail").innerText(), /не означает/);
    assert.equal(await page.locator(".science-sources a").first().getAttribute("target"), "_blank");
    await page.goBack();
    await page.waitForTimeout(600);
    assert.equal(await page.locator("#allergenSearch").inputValue(), "молоко");
  });
});

test("search by German synonym and unknown allergen route", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await page.locator("#allergenSearch").fill("Sesam");
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".allergen-card").count(), 1);
    await page.goto(origin + "/#science/allergens/gluten", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    assert.match(await page.locator("#scienceTitle").innerText(), /Злаки/);
    await page.goto(origin + "/#science/allergens/unknown-group", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    assert.match(await page.locator("#scienceTitle").innerText(), /не найден|nicht gefunden/);
  });
});

test("allergens are localized and mobile friendly", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await page.evaluate(() => document.querySelector('#workspaceSidebar [data-workspace="language"]')?.click());
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /Allergene/);
    assert.match(await page.locator(".allergen-card").first().innerText(), /Glutenhaltiges|Krebstiere|Eier/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
  });
});
