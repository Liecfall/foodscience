"use strict";

// The dish analysis panel names its metrics, units, ingredients and recipes in the page language and rounds
// like the dish table above it (one decimal). Trace micronutrients below 1 keep their digits instead of "0,0".
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

const chicken = grams => ({ productId: "chicken", name: "Куриная грудка", de: "Hähnchenbrust", grams, per100: { kcal: 110, fat: 1.2, carb: 0, p: 23.1 } });
const oil = grams => ({ productId: "olive_oil", name: "Оливковое масло", de: "Olivenöl", grams, per100: { kcal: 884, fat: 100, carb: 0, p: 0 } });
const dish = (id, ru, de, ingredients) => ({ id, ru, de, cookedMass: null, portionMode: "count", portions: 2, portionMass: null, ingredients });
const stored = { version: 1, undo: null, items: [
  dish("dish:a", "Курица с маслом", "Hähnchen mit Öl", [chicken(150), oil(10)]),
  dish("dish:b", "Просто курица", "Hähnchen pur", [chicken(100)])
] };

const expected = {
  ru: {
    metrics: ["Энергетическая ценность", "Белки", "Жиры", "Углеводы", "Клетчатка"],
    per100: ["158,4 ккал", "21,7 г", "7,4 г", "0,0 г", "—"],
    shares: [["Куриная грудка", "150 г", "93,8 %"], ["Оливковое масло", "10 г", "6,3 %"]],
    other: "Просто курица", otherKcal: "110,0 ккал", dha: ["0,028 г", "0,03 г"], unit: / (г|мг|мкг|ккал)$/
  },
  de: {
    metrics: ["Brennwert", "Eiweiß", "Fett", "Kohlenhydrate", "Ballaststoffe"],
    per100: ["158,4 kcal", "21,7 g", "7,4 g", "0,0 g", "—"],
    shares: [["Hähnchenbrust", "150 g", "93,8 %"], ["Olivenöl", "10 g", "6,3 %"]],
    other: "Hähnchen pur", otherKcal: "110,0 kcal", dha: ["0,028 g", "0,03 g"], unit: / (g|mg|µg|kcal)$/
  }
};

async function open(lang, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ locale: lang === "de" ? "de-DE" : "ru-RU", viewport: { width: 1280, height: 900 } });
    await context.addInitScript(([lang, dishes]) => {
      localStorage.setItem("foodlab-lang", lang);
      localStorage.setItem("foodlab-dishes-v1", dishes);
    }, [lang, JSON.stringify(stored)]);
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error" && !message.text().includes("Failed to load resource")) problems.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#recipes", { waitUntil: "load" });
    await page.locator('[data-dish-id="dish:a"] [data-dish-action="edit"]').click();
    await page.waitForSelector("#dishIntelligence .ri-tab");
    await callback(page);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
  }
}

const rows = table => table.locator("tbody tr").evaluateAll(nodes => nodes.map(row =>
  [...row.children].map(cell => cell.textContent.replace(/\u00AD/g, "").replace(/\s+/g, " ").trim())));
const panelTable = (page, index = 0) => page.locator("#dishIntelligence .ri-table").nth(index);
const tab = (page, name) => page.locator(`#dishIntelligence [data-ri-tab="${name}"]`).click();

function assertFormatted(cells, unit) {
  for (const cell of cells) {
    if (cell === "—" || cell === "нет данных" || cell === "keine Daten") continue;
    assert.match(cell, unit);
    const number = cell.match(/^(\d[\d ]*),(\d+)/);
    if (number && Number(number[1].replace(/ /g, "")) >= 1) assert.equal(number[2].length, 1, cell);
    assert.doesNotMatch(cell, /^0,0*[1-9]\d{2}/, "trace amounts keep two significant digits: " + cell);
  }
}

for (const [lang, want] of Object.entries(expected)) {
  test(`dish analysis ${lang}: composition and scaling use names, units and rounding of the dish table`, async () => {
    await open(lang, async page => {
      assert.deepEqual(await rows(panelTable(page, 0)), want.shares);
      const macros = await rows(panelTable(page, 1));
      assert.deepEqual(macros.map(row => row[0]), want.metrics);
      assert.deepEqual(macros.map(row => row[1]), want.per100);
      // Every metric the dish table shows must read the same in the analysis below it.
      const main = await rows(page.locator("#dishNutrition table"));
      assert.equal(main.length, 4);
      for (const [name, per100, perPortion] of main) {
        const row = macros.find(item => item[0] === name);
        assert.ok(row, "analysis has the row " + name);
        assert.deepEqual([row[1], row[2]], [per100, perPortion].map(value => value.split(" / ").pop()), name);
      }
      await tab(page, "scaling");
      assert.deepEqual((await rows(panelTable(page))).map(row => row[0]), want.shares.map(share => share[0]));
    });
  });

  test(`dish analysis ${lang}: nutrients and comparison are rounded and keep trace amounts`, async () => {
    await open(lang, async page => {
      await tab(page, "nutrients");
      const nutrients = [];
      for (const table of await page.locator("#dishIntelligence .ri-table").all()) nutrients.push(...await rows(table));
      assertFormatted(nutrients.flatMap(row => [row[1], row[2]]), want.unit);
      assert.equal(nutrients.find(row => row[0].includes("DHA"))[1], want.dha[0]);

      await tab(page, "compare");
      const select = page.locator("#dishIntelligence [data-compare-id]");
      assert.equal(await select.locator('option[value="dish:b"]').textContent(), want.other);
      await select.selectOption("dish:b");
      const compared = await rows(panelTable(page));
      assert.deepEqual(compared.slice(0, 5).map(row => row[0]), want.metrics);
      assert.deepEqual(compared[0].slice(1), [want.per100[0], want.otherKcal]);
      assertFormatted(compared.flatMap(row => [row[1], row[2]]), want.unit);
      assert.deepEqual(compared.find(row => row[0].includes("DHA")).slice(1), want.dha);
    });
  });
}
