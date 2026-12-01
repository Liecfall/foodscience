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
    await page.goto(origin + "/#science", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("science home shows categories and the additives directory", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    assert.match(await page.locator("#scienceTitle").innerText(), /Наука о пище/);
    assert.equal(await page.locator(".science-cat").count(), 7);
    assert.ok(await page.locator('a[href="#science/additives"]').count() > 0);
    assert.match(await page.locator(".science-planned").innerText(), /Аллергены/);
  });
});

test("search accepts E330, E 330 and 330", async () => {
  for (const query of ["E330", "E 330", "330"]) {
    await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
      await page.locator('a[href="#science/additives"]').first().click();
      await page.waitForTimeout(600);
      assert.equal(await page.locator(".science-card").count(), 20);
      await page.locator("#scienceListSearch").fill(query);
      await page.waitForTimeout(400);
      const count = await page.locator(".science-card").count();
      assert.equal(count, 1, "query " + query);
      assert.match(await page.locator(".science-card").innerText(), /E 330/);
    });
  }
});

test("filter, sort and direct detail link work", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await page.goto(origin + "/#science/additives", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    await page.locator("#scienceListCategory").selectOption("preservative");
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".science-card").count(), 4);
    await page.locator("#scienceListSort").selectOption("desc");
    const first = await page.locator(".science-card .science-e").first().innerText();
    assert.equal(first, "E 250");
    await page.goto(origin + "/#science/additives/E330", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);
    assert.match(await page.locator("#scienceTitle").innerText(), /Лимонная кислота/);
    assert.match(await page.locator(".science-sources").innerText(), /EUR-Lex/);
    assert.match(await page.locator(".science-detail").innerText(), /01\.12\.2026|2026-12-01/);
  });
});

test("science stays usable on mobile", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    assert.match(await page.locator("#scienceTitle").innerText(), /Наука о пище/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
    await page.locator('a[href="#science/additives"]').first().click();
    await page.waitForTimeout(700);
    assert.equal(await page.locator(".science-card").count(), 20);
  });
});


test("German switch without reload localizes Science", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    assert.match(await page.locator("#scienceTitle").innerText(), /Наука о пище/);
    await page.evaluate(() => document.querySelector('#workspaceSidebar [data-workspace="language"]')?.click());
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /Lebensmittelwissenschaft/);
    assert.ok((await page.locator(".science-wrap").innerText()).includes("Lebensmittelzusatzstoffe"));
  });
});


test("spring clean-up: sorting, empty state and unknown additive", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    await page.goto(origin + "/#science/additives", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    const order = await page.locator(".science-card .science-e").allInnerTexts();
    assert.equal(order[0], "E 100");
    assert.equal(order[1], "E 160a");
    await page.locator("#scienceListSearch").fill("zzzzzz");
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".science-card").count(), 0);
    assert.equal(await page.locator(".science-empty").count(), 1);
    await page.locator("#scienceListSearch").fill("");
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".science-card").count(), 20);
    await page.goto(origin + "/#science/additives/E9999", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /не найдена|nicht gefunden/);
  });
});

test("Science sidebar is active and accessible on mobile", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, async page => {
    const link = page.locator('#workspaceSidebar [data-workspace="science"]');
    assert.equal(await link.getAttribute("aria-current"), "page");
  });
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    assert.ok(await page.locator('#mobileMoreMenu [data-workspace="science"]').count() >= 1);
  });
});
