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
      if (url.pathname === "/supabase-config.js") {
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function openWorkspace(page, name, fallback) {
  const entry = page.locator(`#workspaceSidebar [data-workspace="${name}"]`);
  if (await entry.isVisible()) return entry.click();
  return page.locator(fallback).first().click();
}

test("mobile manual entry retains missing macros and undo survives a reload", async () => {
  await browse({ viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true }, async page => {
    await page.locator(".mobile-journal-nav [data-open-nutrition]").click();
    await page.locator("#drawerFoodSearch").fill("Блюдо из кафе");
    await page.locator("#calculatorManualButton").click();
    const manual = page.locator("#calculatorManualForm");
    assert.equal(await page.locator(":focus").getAttribute("id"), "manual-add-name");
    await manual.locator('[type="submit"]').click();
    assert.equal(await manual.locator('[name="kcal"]').getAttribute("aria-invalid"), "true");
    await manual.locator('[name="kcal"]').fill("223,5");
    await manual.locator('[name="grams"]').fill("60");
    await manual.locator('[name="meal"]').selectOption("lunch");
    await manual.locator('[type="submit"]').click();
    await manual.locator("[data-manual-diary]").click();

    const entry = page.locator("#diaryList .diary-item");
    assert.match(await entry.innerText(), /60 г · 223,5 ккал/);
    assert.match(await page.locator("#diaryTotals").innerText(), /частично/);
    const entryId = await entry.locator("[data-edit]").getAttribute("data-edit");
    await entry.locator("[data-edit]").click();
    const edit = page.locator("[data-edit-entry]");
    await edit.locator('[name="kcal"]').fill("224.5");
    await edit.locator('[type="submit"]').click();
    assert.equal(await entry.locator("[data-edit]").getAttribute("data-edit"), entryId);
    assert.match(await entry.innerText(), /224,5 ккал/);
    let confirmation = "";
    page.once("dialog", dialog => { confirmation = dialog.message(); return dialog.accept(); });
    await page.locator("#clearDiary").click();
    assert.match(confirmation, /\(1\)/);
    assert.equal(await entry.count(), 0);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".mobile-journal-nav [data-open-diary]").click();
    await page.locator("#diaryUndoButton").click();
    assert.match(await entry.innerText(), /224,5 ккал/);
    assert.equal(await entry.locator("[data-edit]").getAttribute("data-edit"), entryId);
    await entry.locator("[data-copy-entry]").click();
    await page.locator("#repeatTargetMeal").selectOption("dinner");
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#repeatConfirm").click();
    assert.equal(await entry.count(), 2);
    await page.locator("#diaryRecent [data-recent]").click();
    assert.equal(await page.locator("#manual-add-kcal").inputValue(), "224.5");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#nutritionDrawer").evaluate(node => node.classList.contains("open")), false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  });
});

test("German weekly summary keeps keyboard focus and opens the calculator on the displayed week", async () => {
  await browse({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" }, async page => {
    await openWorkspace(page, "language", "#langBtn");
    await openWorkspace(page, "diary", "header [data-open-diary]");
    await page.locator("#diaryDate").fill("2026-11-29");
    await page.evaluate(() => {
      const entry = { id: "test-week-entry", source: "manual", name: "Mittagessen",
        day: "2026-11-29", meal: "lunch", kcal: 220, grams: 130 };
      window.MeloralabStore.setItem("foodlab-nutrition-diary-v1", JSON.stringify({ version: 2, entries: [entry] }));
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
    });
    await page.locator("#diaryWeek").locator("..").locator("summary").click();
    await page.locator(".week-table").waitFor();
    assert.equal(await page.locator(".week-table tbody tr").count(), 7);
    assert.equal(await page.locator(".week-chart").getAttribute("aria-hidden"), "true");
    assert.match(await page.locator("#diaryWeek").innerText(), /Durchschnitt an Tagen mit Einträgen/);
    await page.locator("#weekNext").click();
    assert.equal(await page.locator(":focus").getAttribute("id"), "weekNext");
    assert.equal(await page.locator(".week-table").count(), 0);
    await page.locator("[data-week-add]").click();
    assert.equal(await page.locator("#calculatorDay").inputValue(), "2026-11-30");
  });
});
