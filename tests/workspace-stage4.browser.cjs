"use strict";
// Stage 4 of the design plan: home, catalog, product card and the other workspace screens.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const phone = (width, height) => ({ ...devices["iPhone 13"], viewport: { width, height }, reducedMotion: "reduce" });

async function browse(url, options, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const request = new URL(route.request().url());
      if (request.origin !== origin) return route.abort();
      if (request.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, request.pathname === "/" ? "index.html" : "." + request.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "load" });
    await page.waitForFunction(() => window.MeloralabNavigation);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const box = (page, selector) => page.locator(selector).first().boundingBox();

test("phone home: the illustration stands beside the headline and search stays on the first screen", async () => {
  for (const [width, height] of [[320, 640], [390, 844]]) {
    await browse("/", phone(width, height), async page => {
      const art = await box(page, ".overview-welcome-art"), title = await box(page, "#overviewTitle");
      const search = await box(page, "#overviewSearchForm");
      assert.ok(art && art.width > 90, "illustration is shown");
      assert.ok(art.x >= title.x + title.width - 1, "illustration does not cover the headline");
      assert.ok(search.y + search.height < height - 90, "search is above the bottom navigation");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    });
  }
});

test("phone catalog: the tools take two short rows and a product starts on the first screen", async () => {
  await browse("/#catalog", phone(320, 640), async page => {
    await page.locator("#products .product").first().waitFor();
    const tools = ["#catalogOptions", "#energyBuilder", "#nutrientExplorer"];
    const tops = [];
    for (const selector of tools) tops.push((await box(page, selector + " > summary")).y);
    assert.ok(Math.abs(tops[0] - tops[1]) < 2 && tops[2] > tops[0] + 40, "two and one: " + tops);
    assert.ok((await box(page, "#products .product")).y < 420, "product starts on the first screen");
    // The keyboard follows the eye: document order is the order on screen.
    assert.deepEqual(await page.evaluate(selectors => selectors.map(selector => document.querySelector(selector))
      .every((node, index, all) => !index || Boolean(all[index - 1].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)), tools), true);
    // An open tool gets the full width again.
    await page.locator("#catalogOptions > summary").click();
    assert.ok((await box(page, "#catalogOptions")).width > 270);
  });
});

test("product counts name each food once, with the right word form", async () => {
  await browse("/", { viewport: { width: 1280, height: 900 } }, async page => {
    const listed = await page.evaluate(() => data.filter(food => !window.MeloraAliases.isAlias(food.id)).length);
    const text = await page.locator("#overviewPage").innerText();
    assert.match(text, new RegExp(listed + " продукт"));
    assert.equal(await page.evaluate(() => [1, 2, 5, 21].map(productsCount).join()), "1 продукт,2 продукта,5 продуктов,21 продукт");
  });
});

test("phone quick view: energy and the three nutrients are on the first screen", async () => {
  await browse("/#catalog", phone(390, 844), async page => {
    await page.locator("#products .product .product-open").first().click();
    const table = page.locator("#modalContent .nutri-table");
    await table.waitFor();
    await page.waitForTimeout(500);
    const bounds = await table.boundingBox();
    assert.ok(bounds.y + bounds.height < 844 - 120, "strip is above the actions: " + Math.round(bounds.y + bounds.height));
    assert.equal(await table.locator("tr").count(), 4);
  });
});

test("the comparison bar follows the reader and shows its limit", async () => {
  await browse("/#catalog", phone(390, 844), async page => {
    const buttons = page.locator("#products .product [data-compare-id].compare-mini");
    await buttons.first().waitFor();
    for (let i = 0; i < 4; i++) await buttons.nth(i).click();
    const panel = page.locator("#comparePanel"), bounds = await panel.boundingBox(), nav = await box(page, ".mobile-journal-nav");
    assert.ok(bounds.y > 0 && bounds.y + bounds.height <= nav.y + 1, "bar is visible above the navigation");
    assert.match(await panel.locator("[role=status]").innerText(), /трёх/);
    await panel.locator("[data-compare-open]").click();
    const scroll = page.locator("#compareDialog .compare-scroll");
    await scroll.evaluate(node => { node.scrollLeft = 200; });
    const first = await page.locator("#compareDialog tbody th").first().boundingBox(), frame = await scroll.boundingBox();
    assert.ok(Math.abs(first.x - frame.x) < 2, "row names stay");
  });
});

test("an address opened directly draws no frame around its heading; moving on focuses it", async () => {
  await browse("/#diary", { viewport: { width: 1280, height: 900 } }, async page => {
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "BODY");
    await page.locator('#workspaceSidebar [data-workspace="recipes"]').click();
    await page.waitForFunction(() => document.activeElement.id === "recipesPageTitle");
  });
});

test("diary: section headings stay below the page title and the empty list speaks of the diary", async () => {
  await browse("/#diary", phone(390, 844), async page => {
    const sizes = await page.evaluate(() => [...document.querySelectorAll("#diaryPage h1, #diaryPage h2")]
      .filter(node => node.offsetParent).map(node => [node.tagName, parseFloat(getComputedStyle(node).fontSize)]));
    const title = sizes.find(entry => entry[0] === "H1")[1];
    assert.ok(sizes.every(([tag, size]) => tag === "H1" || size < title), JSON.stringify(sizes));
    assert.match(await page.locator("#diaryRecent").innerText(), /недавние продукты/);
  });
});

test("Lab: an error names its field beside it, and a result survives the language change", async () => {
  await browse("/#lab/yield", phone(390, 844), async page => {
    await page.locator("#labForm").waitFor();
    await page.locator('[data-lab-action="reset"]').click();
    await page.locator('button[form="labForm"]').click();
    assert.match(await page.locator("#labFieldError").innerText(), /Масса сырья/);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.field + "," + document.activeElement.getAttribute("aria-invalid")), "inputMass,true");
    await page.locator('[data-field="inputMass"]').fill("10");
    await page.locator('[data-field="outputMass"]').fill("8");
    await page.locator('button[form="labForm"]').click();
    assert.equal(await page.locator("#labFieldError").count(), 0);
    await page.evaluate(() => document.querySelector("#langBtn").click());
    await page.waitForFunction(() => /Ergebnis/.test(document.querySelector("#labResult")?.textContent || ""));
  });
});

test("Fit profile: a language change keeps what was not saved yet", async () => {
  await browse("/#fit/profile", { viewport: { width: 1280, height: 900 } }, async page => {
    const check = page.locator('#fitPage input[type="checkbox"]').first();
    await check.waitFor();
    await check.check();
    await page.evaluate(() => document.querySelector("#langBtn").click());
    await page.waitForFunction(() => /Profil/.test(document.querySelector("#fitTitle")?.textContent || ""));
    assert.equal(await check.isChecked(), true);
  });
});

test("science: coming back from a card keeps the place in the list, an empty search offers a way back", async () => {
  await browse("/#science/additives", phone(390, 844), async page => {
    await page.locator(".science-card").first().waitFor();
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.evaluate(() => [...document.querySelectorAll(".science-card a")].find(link => link.getBoundingClientRect().top > 0).click());
    await page.waitForFunction(() => location.hash.split("/").length === 3);
    await page.locator(".science-detail").waitFor(); // Nobody goes back from a card that is not there yet.
    await page.goBack();
    await page.waitForFunction(() => Math.abs(scrollY - 700) < 5);
    await page.locator("[data-science-filter-input]").fill("zzzz");
    await page.locator("[data-science-reset]").click();
    assert.ok(await page.locator(".science-card").count() > 1);
  });
});

// The early row is painted before the rest of the grid: whatever stands below it must not be on screen and jump.
test("catalog link on a computer: nothing below the grid jumps while the cards arrive", async () => {
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    await browse("/#catalog", { viewport: { width, height }, locale: "ru-RU" }, async page => {
      // On a slow line the screen is painted before the application has arrived. Hold it back to get that order.
      await page.route(/\/script\.js/, async route => { await new Promise(done => setTimeout(done, 800)); await route.fallback(); });
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
      await page.reload({ waitUntil: "load" });
      await page.waitForFunction(() => window.MeloralabNavigation);
      const shift = await page.evaluate(() => new Promise(resolve => {
        let total = 0;
        new PerformanceObserver(list => { for (const entry of list.getEntries()) total += entry.value; })
          .observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 800);
      }));
      assert.ok(shift < 0.05, width + "x" + height + ": layout shift " + shift.toFixed(3));
    });
  }
});
