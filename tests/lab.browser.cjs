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
    await page.waitForTimeout(1000);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("Lab home: 8 cards, search, category, navigation", async () => {
  await browse({ viewport: { width: 1280, height: 1000 } }, "/#lab", async page => {
    assert.match(await page.locator("#scienceTitle").innerText(), /MELORA Lab/);
    assert.equal(await page.locator(".lab-card").count(), 8);
    assert.ok(await page.locator('#workspaceSidebar [data-workspace="lab"]').count() === 1);
    assert.ok(await page.locator('#mobileMoreMenu [data-workspace="lab"]').count() === 1);
    await page.locator("#labSearch").fill("себестоимость");
    await page.locator("[data-lab-search] button").click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".lab-card").count(), 1);
  });
});

const cases = [
  { id: "scaling", expect: /5/ },
  { id: "mass-fraction", expect: /2[.,]0*\s*%/ },
  { id: "dilution", expect: /10[.,]0*\s*%/ },
  { id: "dry-matter", expect: /20/ },
  { id: "material-balance", expect: /2/ },
  { id: "yield", expect: /85[.,]0*\s*%/ },
  { id: "raw-material", expect: /100/ },
  { id: "cost", expect: /5/ }
];

for (const item of cases) {
  test("calculator " + item.id + " calculates its control example", async () => {
    await browse({ viewport: { width: 1280, height: 1100 } }, "/#lab/" + item.id, async page => {
      assert.match(await page.locator("#scienceTitle").innerText().then(text => text.toLowerCase()), new RegExp(item.id === "mass-fraction" ? "массовая" : item.id === "material-balance" ? "материальный" : item.id === "raw-material" ? "потребность" : item.id === "dry-matter" ? "сухое" : item.id === "cost" ? "себестоимость" : ""));
      await page.locator('[data-lab-action="example"]').click();
      await page.waitForTimeout(300);
      await page.locator('button[form="labForm"]').click();
      await page.waitForTimeout(500);
      const text = await page.locator("#labResult").innerText();
      assert.match(text, item.expect);
      assert.equal(await page.locator('[data-lab-action="copy"]').isDisabled(), false);
      await page.locator('[data-lab-action="reset"]').click();
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#labResult").innerText(), "");
    });
  });
}

test("Lab validates bad input and stays localized on mobile", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "/#lab/scaling", async page => {
    await page.locator('[data-field="baseMass"]').fill("0");
    await page.locator('[data-field="targetMass"]').fill("-5");
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    assert.match(await page.locator("#labResult").innerText(), /Исправьте|Bitte/);
    await page.evaluate(() => document.querySelector('#workspaceSidebar [data-workspace="language"]')?.click());
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /Rezeptur skalieren/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false);
    await page.goto(origin + "/#lab/unknown-tool", { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    assert.match(await page.locator("#scienceTitle").innerText(), /не найден|nicht gefunden/);
  });
});


test("copy result and recent tools", async () => {
  await browse({ viewport: { width: 1280, height: 1100 } }, "/#lab/scaling", async page => {
    await page.locator('[data-lab-action="example"]').click();
    await page.waitForTimeout(300);
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    await page.locator('[data-lab-action="copy"]').click();
    await page.waitForTimeout(500);
    assert.match(await page.locator('[data-lab-action="copy"]').innerText(), /Скопировано|Kopiert/);
    await page.goto(origin + "/#lab", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(700);
    assert.match(await page.locator(".lab-recent").innerText(), /Масштабирование|Rezeptur skalieren/);
  });
});
