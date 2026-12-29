"use strict";

// The 100 g legend (overview "food of the day" and product page): readable for every catalogue product,
// and its grams are the catalogue values of the table on the same page, not the values scaled for the cells.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function open(lang, hash, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(value => localStorage.setItem("foodlab-lang", value), lang);
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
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
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForTimeout(500);
    await callback(page, problems);
  } finally {
    await browser.close();
  }
}

// Renders the card of every product in place and returns those whose legend collides, wraps a value or sticks out.
function brokenCards({ view, lang }) {
  const foods = window.MELORALAB_FOODS.map(a => ({ id: a[0], ru: a[3], de: a[4], p: a[7], fat: a[8], carb: a[9], cal: a[10] }));
  const text = node => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect(); };
  const broken = [];
  let tried = 0;
  for (const food of foods) {
    let card;
    if (view === "daily") {
      const html = window.MeloralabRasterUI.daily([food], window.MELORA_NUTRIENTS, lang, 0);
      if (!html) continue;
      document.getElementById("overviewDaily").innerHTML = html;
      card = document.querySelector("#overviewDaily .raster-card");
    } else {
      const html = window.MeloralabRasterUI.render(food, window.MELORA_NUTRIENTS[food.id], lang);
      if (!html) continue;
      const holder = document.createElement("div");
      holder.innerHTML = html;
      card = holder.firstElementChild;
      document.querySelector("#productDetailPage .raster-card").replaceWith(card);
    }
    tried++;
    const edge = card.getBoundingClientRect().right;
    const bad = [...card.querySelectorAll(".raster-key")].some(key => {
      const label = text(key.querySelector("span")), strong = key.querySelector("strong"), value = text(strong);
      const sameRow = Math.min(label.bottom, value.bottom) - Math.max(label.top, value.top) > 2;
      return (sameRow && label.right > value.left + 0.5) || value.height > 1.6 * parseFloat(getComputedStyle(strong).fontSize)
        || key.getBoundingClientRect().right > edge + 0.5 || value.right > edge + 0.5;
    });
    const sideways = document.documentElement.scrollWidth > document.documentElement.clientWidth
      || (view === "daily" && edge > card.parentElement.getBoundingClientRect().right + 0.5);
    if (bad || sideways) broken.push(food.id);
  }
  return { tried, broken };
}

test("100 g legend: no overlap or wrapped value for any product, RU and DE, 320 to 1440 px", async () => {
  for (const lang of ["ru", "de"]) {
    for (const [view, hash, ready, least] of [["daily", "#home", "#overviewDaily .raster-key", 100], ["product", "#product/chicken", "#productDetailPage .raster-key", 300]]) {
      await open(lang, hash, async (page, problems) => {
        await page.waitForSelector(ready);
        for (const width of [320, 360, 381, 390, 412, 430, 768, 1440]) {
          await page.setViewportSize({ width, height: 844 });
          const { tried, broken } = await page.evaluate(brokenCards, { view, lang });
          assert.ok(tried >= least, `${view}: only ${tried} products checked`);
          assert.deepEqual(broken.slice(0, 5), [], `${view} ${lang} ${width}px: ${broken.length} of ${tried} products broken`);
        }
        assert.deepEqual(problems, []);
      });
    }
  }
});

const number = value => Number(value.match(/\d+(?:,\d+)?/)[0].replace(",", "."));

test("100 g legend and aria-label show the grams of the table on the same page", async () => {
  for (const [lang, over] of [["ru", /это больше 100 г/], ["de", /mehr als 100 g/]]) {
    for (const [id, isOver] of [["french_fries", true], ["pork", true], ["chicken", false], ["apple", false]]) {
      await open(lang, "#product/" + id, async (page, problems) => {
        const card = page.locator("#productDetailPage .raster-card");
        await card.waitFor();
        const table = await page.locator('#productDetailPage [data-panel="nutrition"] .nutrient-list').first().evaluate(list =>
          [...list.querySelectorAll("dt")].map(term => [term.textContent.trim(), term.nextElementSibling.textContent]));
        const water = table.find(([term]) => /^(Вода|Wasser)$/.test(term));
        const expected = { protein: table[0][1], fat: table[1][1], carb: table[2][1], ...(water ? { water: water[1] } : {}) };
        const label = await card.locator(".raster").getAttribute("aria-label");
        for (const [part, cell] of Object.entries(expected)) {
          const key = card.locator(`.raster-key[data-raster-key="${part}"]`);
          if (!await key.count()) { assert.equal(number(cell), 0, `${id}: ${part} is missing from the legend`); continue; }
          const shown = await key.locator("strong").textContent();
          assert.ok(Math.abs(number(shown) - number(cell)) <= 0.05, `${lang} ${id} ${part}: legend ${shown}, table ${cell}`);
          const name = await key.locator("span").textContent();
          assert.ok(label.includes(name + " " + shown), `${lang} ${id}: aria-label "${label}" lacks "${name} ${shown}"`);
        }
        assert.equal(await card.locator(".raster-cell").count(), 100);
        const note = await card.locator(".raster-note").textContent();
        assert.equal(over.test(note), isOver, `${lang} ${id}: ${note}`);
        assert.deepEqual(problems, []);
      });
    }
  }
});
