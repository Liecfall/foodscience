"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, url, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && message.text().indexOf("Failed to load resource") === -1) errors.push("console: " + message.text()); });
    await page.route("**/*", async route => {
      const request = new URL(route.request().url());
      if (request.origin !== origin) return route.abort();
      if (request.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, request.pathname === "/" ? "index.html" : "." + request.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("technology list, search, filter and detail with SVG", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, "/#science/technology", async page => {
    assert.equal(await page.locator(".tech-card").count(), 12);
    await page.locator("#techSearch").fill("пастер");
    await page.locator("[data-tech-search] button").click();
    await page.waitForTimeout(500);
    assert.ok(await page.locator(".tech-card").count() >= 1);
    assert.match(await page.locator(".tech-card").first().innerText(), /Пастеризация/);
    await page.locator("#techSearch").fill("");
    await page.locator("[data-tech-search] button").click();
    await page.waitForTimeout(400);
    await page.locator("[data-tech-cat=\"heat\"]").click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".tech-card").count(), 3);
    await page.goto(origin + "/#science/technology/pasteurisation", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    assert.match(await page.locator("#scienceTitle").innerText(), /Пастеризация/);
    assert.equal(await page.locator(".tech-diagram").count(), 1);
    const boxes = await page.locator(".tech-diagram rect").count();
    assert.ok(boxes >= 4, "diagram must contain process boxes");
    assert.match(await page.locator(".science-detail").innerText(), /Основные стадии/);
    assert.match(await page.locator(".science-sources").innerText(), /EUR-Lex|FAO|FDA/);
    assert.ok(await page.locator(".tech-related-link").count() > 0);
  });
});

test("technology comparison table", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, "/#science/technology/compare", async page => {
    assert.match(await page.locator("#scienceTitle").innerText(), /Сравнение технологий/);
    assert.equal(await page.locator(".tech-compare-table tbody tr").count(), 6);
    assert.match(await page.locator(".tech-compare-table thead").innerText(), /Пастеризация/);
    assert.match(await page.locator(".tech-compare-table thead").innerText(), /Стерилизация/);
    await page.locator("#techCompareB").selectOption("freezing");
    await page.waitForTimeout(600);
    assert.match(await page.locator(".tech-compare-table thead").innerText(), /Замораживание/);
  });
});

test("glossary search and links", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, "/#science/glossary", async page => {
    assert.equal(await page.locator(".glossary-card").count(), 30);
    await page.locator("#glossarySearch").fill("эмульсия");
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".glossary-card").count(), 1);
    assert.match(await page.locator(".glossary-card").innerText(), /Эмульсия/);
    assert.ok(await page.locator(".glossary-card .tech-related-link").count() > 0);
  });
});

test("technology is localized, mobile friendly and unknown ids are handled", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "/#science/technology", async page => {
    await page.evaluate(() => document.querySelector('#workspaceSidebar [data-workspace="language"]')?.click());
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /Lebensmitteltechnologie/);
    assert.equal(await page.locator(".tech-card").count(), 12);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
    assert.equal(await page.locator('#workspaceSidebar .workspace-link.active').count(), 1);
    await page.goto(origin + "/#science/technology/unknown-process", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /не найден|nicht gefunden/);
  });
});
