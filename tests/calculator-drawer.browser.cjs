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
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#catalog", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#products .product");
    await page.waitForFunction(() => window.MeloralabNavigation?.openCalculator);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const openSalmon = async (page, grams = 100) => {
  await page.evaluate(options => window.MeloralabNavigation.openCalculator(options), { productId: "salmon", grams });
  await page.waitForSelector("#nutritionDrawer.open");
  await page.waitForSelector("#drawerResult .energy");
};
const channel = value => { const [r, g, b] = value.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [channel(a), channel(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };

test("desktop: the calculator drawer is 500 px wide, modal, with a large framed result", async () => {
  for (const width of [1440, 1024]) {
    await browse({ viewport: { width, height: 800 } }, async page => {
      await openSalmon(page);
      const drawer = page.locator("#nutritionDrawer");
      assert.ok(Math.abs((await drawer.boundingBox()).width - 500) <= 2, "width @" + width);
      assert.equal(await drawer.getAttribute("role"), "dialog");
      assert.equal(await drawer.getAttribute("aria-modal"), "true");
      assert.equal(await page.locator("#drawerBackdrop.show").count(), 1, "backdrop stays on desktop");
      const style = await page.evaluate(() => {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), size = selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize) / rem;
        const result = getComputedStyle(document.getElementById("drawerResult"));
        return { title: size("#drawerTitle"), energy: size("#drawerResult .energy"), border: result.borderTopWidth, borderColor: result.borderTopColor,
          kicker: document.querySelector(".drawer-head .kicker").textContent.trim(), kickerShown: getComputedStyle(document.querySelector(".drawer-head .kicker")).display };
      });
      assert.ok(style.title >= 1.8 && style.title <= 2, "title " + style.title);
      assert.ok(style.energy >= 2.9 && style.energy <= 3.1, "energy " + style.energy);
      assert.equal(style.border, "2px");
      assert.equal(style.kickerShown, "block");
      assert.equal(style.kicker, "Рассчитать порцию");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    });
  }
});

test("calculator macro tiles use the catalog chip colours and stay readable (AA); labels stay", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    const chips = await page.locator("#products .product").first().locator(".macro").evaluateAll(items => items.slice(0, 3).map(item => ({
      ink: getComputedStyle(item.querySelector("strong")).color, bar: (getComputedStyle(item).boxShadow.match(/rgb\([^)]*\)/) || [""])[0] })));
    await openSalmon(page);
    const tiles = await page.locator("#drawerResult .drawer-macros > div").evaluateAll(items => items.map(item => {
      const style = getComputedStyle(item);
      return { part: item.dataset.part, bg: style.backgroundColor, value: getComputedStyle(item.querySelector("strong")).color,
        label: getComputedStyle(item.querySelector("span")).color, bar: (style.boxShadow.match(/rgb\([^)]*\)/) || [""])[0], text: item.textContent };
    }));
    assert.deepEqual(tiles.map(tile => tile.part), ["protein", "fat", "carb"]);
    tiles.forEach((tile, index) => {
      assert.equal(tile.value, chips[index].ink, tile.part + " number");
      assert.equal(tile.bar, chips[index].bar, tile.part + " bar");
      assert.ok(contrast(tile.value, tile.bg) >= 4.5, tile.part + " number " + contrast(tile.value, tile.bg).toFixed(2));
      assert.ok(contrast(tile.label, tile.bg) >= 4.5, tile.part + " label " + contrast(tile.label, tile.bg).toFixed(2));
    });
    assert.match(tiles.map(tile => tile.text).join(" "), /Белки.*Жиры.*Углеводы/);
    const energy = await page.locator("#drawerResult .energy").evaluate(node => ({ color: getComputedStyle(node).color, bg: getComputedStyle(node.parentElement).backgroundColor }));
    assert.ok(contrast(energy.color, energy.bg) >= 4.5, "kcal contrast");
    assert.notEqual(tiles[0].value, tiles[1].value);
    assert.notEqual(tiles[1].value, tiles[2].value);
  });
});

test("German: kicker, labels and the result stay translated", async () => {
  await browse({ viewport: { width: 1440, height: 900 }, locale: "de-DE" }, async page => {
    await openSalmon(page);
    assert.equal(await page.locator(".drawer-head .kicker").innerText(), "PORTION BERECHNEN");
    assert.match(await page.locator("#drawerResult .drawer-macros").innerText(), /Eiwei(ß|ss)|Fett|Kohlenhydrate/);
  });
});

test("mass buttons are at least 44 px high and the chosen mass is filled", async () => {
  for (const [width, minimum] of [[1440, 48], [390, 44]]) {
    await browse({ viewport: { width, height: 844 } }, async page => {
      await openSalmon(page, 100);
      const buttons = page.locator("#calculatorPresets button");
      assert.equal(await buttons.count(), 4);
      for (const box of await buttons.evaluateAll(items => items.map(item => item.getBoundingClientRect().height))) assert.ok(box >= minimum, `${width}: ${box}px`);
      const states = await buttons.evaluateAll(items => items.map(item => ({ grams: item.dataset.grams, pressed: item.getAttribute("aria-pressed"), bg: getComputedStyle(item).backgroundColor, color: getComputedStyle(item).color })));
      assert.deepEqual(states.filter(state => state.pressed === "true").map(state => state.grams), ["100"]);
      const active = states.find(state => state.pressed === "true"), idle = states.find(state => state.pressed === "false");
      assert.notEqual(active.bg, idle.bg);
      assert.ok(contrast(active.color, active.bg) >= 4.5);
      await page.locator('#calculatorPresets [data-grams="200"]').click();
      assert.equal(await page.locator('#calculatorPresets [data-grams="200"]').getAttribute("aria-pressed"), "true");
      assert.equal(await page.locator('#calculatorPresets [data-grams="100"]').getAttribute("aria-pressed"), "false");
      await page.locator("#drawerGrams").fill("137");
      assert.equal(await page.locator('#calculatorPresets [aria-pressed="true"]').count(), 0, "a typed mass matches no preset");
    });
  }
});

test("clicking inputs does not close the drawer; backdrop, close button and Esc do; diary add works", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await openSalmon(page, 150);
    for (const selector of ["#drawerFoodSearch", "#drawerGrams", "#calculatorDay", "#calculatorMeal"]) {
      await page.locator(selector).click({ position: { x: 8, y: 8 } });
      assert.equal(await page.locator("#nutritionDrawer.open").count(), 1, selector);
    }
    // a drag that starts in a field and ends on the backdrop is not a backdrop click
    const field = await page.locator("#drawerGrams").boundingBox();
    await page.mouse.move(field.x + 20, field.y + field.height / 2);
    await page.mouse.down();
    await page.mouse.move(120, 400, { steps: 4 });
    await page.mouse.up();
    assert.equal(await page.locator("#nutritionDrawer.open").count(), 1, "drag release on the backdrop");

    await page.locator("#calculatorMeal").selectOption("lunch");
    await page.locator("#addDiary").click();
    await page.waitForSelector("#calculatorConfirmation:not(:empty)");
    assert.match(await page.locator("#calculatorConfirmation").innerText(), /Лосось/);
    assert.equal(await page.locator("#calculatorOpenDiary").isVisible(), true);

    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#nutritionDrawer.open").count(), 0, "Esc");
    await openSalmon(page);
    await page.locator("#drawerClose").click();
    assert.equal(await page.locator("#nutritionDrawer.open").count(), 0, "close button");
    await openSalmon(page);
    await page.mouse.click(100, 450);
    assert.equal(await page.locator("#nutritionDrawer.open").count(), 0, "backdrop click");
  });
});

test("opening the calculator closes the product panel; below 1024 px the drawer keeps its old size", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await page.locator("#products .product [data-open-product]").first().click();
    await page.waitForSelector("#modal.show");
    await openSalmon(page);
    assert.equal(await page.locator("#modal.show").count(), 0);
  });
  for (const [width, expected] of [[390, 390], [768, 360]]) {
    await browse({ viewport: { width, height: 844 } }, async page => {
      await openSalmon(page);
      assert.ok(Math.abs((await page.locator("#nutritionDrawer").boundingBox()).width - expected) <= 2, `${width}: ${(await page.locator("#nutritionDrawer").boundingBox()).width}`);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".drawer-head .kicker")).display), "none", "mobile header unchanged");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    });
  }
});
