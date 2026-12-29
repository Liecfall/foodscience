"use strict";
// Stage 5 of the design plan: charts and data views (colours, zeros, keys, units, high contrast, scrolling).
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const phone = (width, height) => ({ ...devices["iPhone 13"], viewport: { width, height }, reducedMotion: "reduce" });
const desktop = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };

const pad = number => String(number).padStart(2, "0");
const day = back => {
  const date = new Date(Date.now() - back * 86400000);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
const entry = (id, back, kcal) => ({ id, name: "Овсянка", day: day(back), meal: "lunch", kcal, p: 40, fat: 30, carb: 100, grams: 100 });
const chicken = { productId: "chicken", name: "Куриная грудка", de: "Hähnchenbrust", grams: 150, per100: { kcal: 110, fat: 1.2, carb: 0, p: 23.1 } };
const oats = { productId: "oats", name: "Овсяные хлопья", de: "Haferflocken", grams: 60, per100: { kcal: 370, fat: 7, carb: 60, p: 13 } };
const dish = (id, ru, de, ingredients) => ({ id, ru, de, cookedMass: null, portionMode: "count", portions: 2, portionMass: null, ingredients });
const workout = () => {
  const when = new Date().toISOString();
  return { id: "fit:session-0001", kind: "session", name: "Всё тело", startedAt: when, endedAt: when, pausedAt: null, pausedMs: 0, items: [{ exercise: "goblet-squat", unit: "reps", skipped: false, sets: [{ count: 10, weight: 15, done: true }] }] };
};
const SEED = {
  "foodlab-nutrition-diary-v1": { version: 2, entries: [entry("a", 0, 1850)] },
  "foodlab-diary-settings-v1": { goal: 2000 },
  "foodlab-dishes-v1": { version: 1, undo: null, items: [dish("dish:a", "Курица с овсянкой", "Hähnchen mit Hafer", [chicken, oats]), dish("dish:b", "Просто курица", "Hähnchen pur", [chicken])] },
  "melora-fit-data-v1": { version: 1, records: [workout()] }
};

async function browse(url, options, callback, lang = "ru") {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ serviceWorkers: "block", ...options });
    await context.addInitScript(([language, seed]) => {
      if (localStorage.getItem("seeded")) return;
      localStorage.setItem("seeded", "1");
      localStorage.setItem("foodlab-lang", language);
      for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
    }, [lang, SEED]);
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

const background = locator => locator.evaluate(node => getComputedStyle(node).backgroundColor);

test("a measured zero stays in the 100 g legend", async () => {
  await browse("/#product/catalog%3Achicken", phone(390, 844), async page => {
    const key = page.locator('#productDetailPage .raster-key[data-raster-key="carb"]');
    await key.waitFor();
    assert.match(await key.innerText(), /Углеводы\s+0 г/);
  });
});

test("energy builder: every part has a visible square, alcohol differs from fibre", async () => {
  await browse("/#catalog", phone(320, 640), async page => {
    await page.locator("#energyBuilder > summary").click();
    const squares = page.locator(".energy-slider .raster-swatch");
    await squares.first().waitFor();
    for (const square of await squares.all()) {
      const size = await square.boundingBox();
      assert.ok(size && size.width === 12 && size.height === 12, JSON.stringify(size));
    }
    const colour = part => background(page.locator(`.energy-slider .raster-swatch[data-part="${part}"]`));
    assert.notEqual(await colour("alcohol"), await colour("rest"));
  });
});

test("comparison: the bar has the colour of its substance and the table scrolls by keyboard", async () => {
  await browse("/#catalog", desktop, async page => {
    const buttons = page.locator("#products .product [data-compare-id].compare-mini");
    await buttons.first().waitFor();
    for (let i = 0; i < 3; i++) await buttons.nth(i).click();
    await page.locator("#comparePanel [data-compare-open]").click();
    const bar = part => background(page.locator(`#compareDialog tr[data-part="${part}"] .compare-metric-track > span`).first());
    assert.deepEqual([await bar("protein"), await bar("fat"), await bar("carb")], ["rgb(36, 75, 60)", "rgb(146, 112, 57)", "rgb(87, 124, 131)"]);
    const scroll = page.locator("#compareDialog .compare-scroll");
    assert.equal(await scroll.getAttribute("tabindex"), "0");
    assert.equal(await scroll.getAttribute("aria-label"), "Таблица сравнения");
  });
});

test("Nutrient Explorer says how much it shows and keeps the first three choices", async () => {
  await browse("/#catalog", phone(390, 844), async page => {
    await page.locator("#nutrientExplorer > summary").click();
    const rows = page.locator("#neRanking .ne-row");
    await rows.first().waitFor();
    assert.equal(await rows.count(), 12);
    const total = Number((await page.locator("#neCount").innerText()).match(/Показано 12 из (\d+)/)[1]);
    const boxes = page.locator("#neRanking .ne-compare-toggle");
    for (let i = 0; i < 4; i++) await boxes.nth(i).click();
    assert.deepEqual(await boxes.evaluateAll(list => list.slice(0, 4).map(box => box.checked)), [true, true, true, false]);
    assert.match(await page.locator("#neCount").innerText(), /до трёх/);
    await page.locator("#neMore").click();
    assert.equal(await rows.count(), total);
    assert.equal(await page.locator("#neMore").isVisible(), false);
    assert.match(await rows.first().innerText(), /(мг|мкг| г)/);
  });
});

test("Russian pages write г and ккал, German ones g and kcal", async () => {
  for (const [lang, expected, other] of [["ru", /\d\s?(г|ккал)/, /\d\s(g|kcal)\b/], ["de", /\d\s?(g|kcal)\b/, /[А-Яа-яЁё]/]]) {
    await browse("/#catalog", phone(390, 844), async page => {
      const cards = page.locator("#products .product .macros");
      await cards.first().waitFor();
      const text = (await cards.evaluateAll(list => list.slice(0, 12).map(node => node.innerText))).join(" ").replace(/\n/g, " ");
      assert.match(text, expected);
      assert.doesNotMatch(text, other);
      await page.evaluate(() => { location.hash = "#product/catalog%3Aoats"; });
      await page.locator("#productDetailPage #ptab-nutrition").click();
      const panel = await page.locator("#productDetailPage .product-nutrition").innerText();
      assert.match(panel, expected);
      assert.doesNotMatch(panel, other);
      // The swap list writes its own units, in every goal.
      for (const goal of ["similar", "moreProtein", "lessEnergy"]) {
        await page.locator(`#productDetailPage [data-swap-goal="${goal}"]`).click();
        const swaps = await page.locator("#productDetailPage .swap-section").innerText();
        assert.doesNotMatch(swaps, /undefined/);
        assert.doesNotMatch(swaps, other);
      }
    }, lang);
  }
});

test("diary week: a day without data is marked and the chart marks are explained", async () => {
  await browse("/#diary", phone(390, 844), async page => {
    await page.evaluate(() => { const details = document.querySelector("#diaryWeek").closest("details"); details.open = true; details.dispatchEvent(new Event("toggle")); });
    const chart = page.locator("#diaryWeek .week-chart");
    await chart.waitFor();
    assert.equal(await chart.locator(".week-chart-bar").count() + await chart.locator(".week-chart-none").count(), 7);
    assert.match(await chart.locator(".week-chart-key").textContent(), /Цель.*нет данных/);
  });
});

test("dish analysis: one fibre row, tables stay inside the card and scroll by keyboard", async () => {
  for (const options of [desktop, phone(320, 640)]) {
    await browse("/#recipes", options, async page => {
      await page.locator('[data-dish-id="dish:a"] [data-dish-action="edit"]').click();
      const panel = page.locator("#dishIntelligence");
      await panel.locator(".ri-scroll").first().waitFor();
      const inside = () => panel.evaluate(node => {
        const card = node.getBoundingClientRect();
        return [...node.querySelectorAll(".ri-scroll")].every(box => box.tabIndex === 0 && box.getAttribute("aria-label") && box.getBoundingClientRect().right <= card.right + 1)
          && document.documentElement.scrollWidth <= innerWidth;
      });
      assert.equal(await inside(), true);
      await panel.locator('[data-ri-tab="compare"]').click();
      await panel.locator("select[data-compare-id]").selectOption("dish:b");
      const names = await panel.locator(".ri-table tbody tr > :first-child").allInnerTexts();
      assert.equal(names.filter(name => name.trim() === "Клетчатка").length, 1);
      assert.equal(await inside(), true);
    });
  }
});

test("high contrast: composition strips, squares and Fit bars stay visible", async () => {
  await browse("/#catalog", { ...desktop, forcedColors: "active" }, async page => {
    await page.locator("#products .product").first().waitFor();
    await page.evaluate(() => document.querySelector("#catalogViewTable").click());
    const protein = page.locator('.catalog-table .composition-strip > i[data-part="protein"]').first();
    await protein.waitFor();
    assert.notEqual(await background(protein), "rgb(255, 255, 255)");
    const marks = await page.locator(".table-key .raster-swatch").evaluateAll(list => list.map(node => {
      const style = getComputedStyle(node);
      return style.backgroundColor + style.backgroundImage;
    }));
    assert.equal(new Set(marks).size, marks.length, "every part has its own mark: " + marks.join(" | "));
    await page.evaluate(() => { location.hash = "#fit/progress"; });
    // Weeks without a workout have an empty bar: take one that has a height.
    const bar = page.locator("#fitPage .fit-bar:visible").first();
    await bar.waitFor();
    assert.notEqual(await background(bar), "rgb(255, 255, 255)");
  });
});
