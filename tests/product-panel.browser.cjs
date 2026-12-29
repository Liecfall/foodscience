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
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const open = (page, index) => page.locator("#products .product").nth(index).locator("[data-open-product]");
const title = page => page.locator("#modalTitle").innerText();
const anyInert = page => page.evaluate(() => [...document.body.children].some(element => element.inert));
const focusedIsOpener = (page, index) => page.evaluate(i => document.activeElement === document.querySelectorAll("#products .product")[i].querySelector("[data-open-product]"), index);

test("desktop: the panel is a region beside a catalog that stays usable, and another card replaces it", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    await page.waitForSelector("#modal.show");
    const modal = page.locator("#modal");
    assert.equal(await modal.getAttribute("role"), "region");
    assert.equal(await modal.getAttribute("aria-modal"), null);
    assert.equal(await anyInert(page), false);
    assert.equal(await page.evaluate(() => document.body.classList.contains("product-modal-open")), false);
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("modal")).backgroundColor), "rgba(0, 0, 0, 0)");

    const first = await title(page);
    await open(page, 1).click();
    const second = await title(page);
    assert.notEqual(second, first);
    assert.equal(await page.locator("#modal.show").count(), 1);
    assert.deepEqual(await page.locator("#products .workspace-selected").evaluateAll(cards => cards.map(card => card.dataset.productKey)),
      [await page.locator("#products .product").nth(1).getAttribute("data-product-key")]);
    assert.match(await page.locator("#productPanelStatus").innerText(), new RegExp(second.replace(/[()]/g, ".")));

    await page.mouse.move(400, 500);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => scrollY) > 0, "catalog scrolls while the panel is open");

    const other = page.locator("#products .product").nth(2).locator("[data-compare-id]").first();
    await other.click();
    assert.equal(await other.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#modal.show").count(), 1);
  });
});

test("desktop: Esc and the close button close the panel and focus returns to the open card", async () => {
  await browse({ viewport: { width: 1280, height: 800 } }, async page => {
    await open(page, 0).click();
    await open(page, 2).click();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#modal.show").count(), 0);
    assert.equal(await page.locator("#products .workspace-selected").count(), 0);
    assert.equal(await focusedIsOpener(page, 2), true);

    await open(page, 1).click();
    await page.locator("#closeModal").click();
    assert.equal(await page.locator("#modal.show").count(), 0);
    assert.equal(await focusedIsOpener(page, 1), true);
  });
});

test("desktop: opening another section closes the panel", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    await page.locator('button:has-text("Дневник")').first().click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#modal.show").count(), 0);
    assert.equal(await page.locator("#diaryPage").isVisible(), true);
  });
});

test("desktop panel is compact: small picture, energy in one row, actions in two", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    const art = await page.locator("#modalContent .workspace-modal-art .product-art").boundingBox();
    assert.ok(art.height <= 180, "picture height " + art.height);
    const tops = await page.locator("#modalContent .nutri-table tr").evaluateAll(rows => rows.map(row => Math.round(row.getBoundingClientRect().top)));
    assert.equal(tops.length, 4);
    assert.equal(new Set(tops).size, 1, "energy cells share one row");
    const buttons = await page.locator("#modalContent .modal-actions > *").evaluateAll(items => items.map(item => Math.round(item.getBoundingClientRect().top)));
    assert.equal(buttons.length, 3);
    assert.equal(buttons[0], buttons[1]);
    assert.ok(buttons[2] > buttons[0], "details sits under compare and portion");
    const box = await page.locator("#modal .modal-box").evaluate(node => ({ scroll: node.scrollHeight, client: node.clientHeight }));
    assert.ok(box.scroll - box.client < 80, `panel nearly fits 900 px: ${box.scroll} vs ${box.client}`);
  });
});

test("below 1024 px the panel stays a modal dialog with focus trap and scroll lock", async () => {
  for (const width of [1023, 768, 390]) {
    await browse({ viewport: { width, height: 844 } }, async page => {
      await open(page, 0).click();
      const modal = page.locator("#modal");
      assert.equal(await modal.getAttribute("role"), "dialog", String(width));
      assert.equal(await modal.getAttribute("aria-modal"), "true");
      assert.equal(await anyInert(page), true);
      assert.equal(await page.evaluate(() => document.body.classList.contains("product-modal-open")), true);
      await page.keyboard.press("Escape");
      assert.equal(await modal.getAttribute("aria-hidden"), "true");
      assert.equal(await anyInert(page), false);
      assert.equal(await focusedIsOpener(page, 0), true);
    });
  }
});

test("resizing across 1024 px switches between dialog and region without leaving the page inert", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await open(page, 0).click();
    await page.setViewportSize({ width: 800, height: 900 });
    await page.waitForSelector("#modal[role=dialog]");
    assert.equal(await page.locator("#modal").getAttribute("role"), "dialog");
    assert.equal(await anyInert(page), true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForSelector("#modal[role=region]");
    assert.equal(await page.locator("#modal").getAttribute("role"), "region");
    assert.equal(await anyInert(page), false);
    assert.equal(await page.evaluate(() => document.body.classList.contains("product-modal-open")), false);
  });
});

test("German: the panel announces the new product when another card replaces it", async () => {
  const options = { viewport: { width: 1440, height: 900 }, locale: "de-DE" };
  await browse(options, async page => {
    await open(page, 0).click();
    await open(page, 1).click();
    assert.match(await page.locator("#productPanelStatus").innerText(), /^Produkt geöffnet: /);
  });
});

// ---- Panel polish: first-tap open, one colour per food, substance colours, visible desktop panel ----

const touch = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const modalShown = page => page.locator("#modal.show").count();

test("mobile: one tap on a card opens the panel; favourite and compare taps do not", async () => {
  await browse(touch, async page => {
    const card = page.locator("#products .product").first();
    await card.scrollIntoViewIfNeeded();
    for (const selector of ["[data-favorite-key]", "[data-compare-id]"]) {
      await card.locator(selector).first().scrollIntoViewIfNeeded();
      const box = await card.locator(selector).first().boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(300);
      assert.equal(await modalShown(page), 0, selector + " must not open the panel");
      await page.keyboard.press("Escape");
    }
    for (const selector of [".product-open-text", ".prod-top", ".macros"]) {
      await card.locator(selector).first().scrollIntoViewIfNeeded();
      const box = await card.locator(selector).first().boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(300);
      assert.equal(await modalShown(page), 1, selector + ": first tap opens");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
    }
  });
});

test("mobile: a swallowed click (iOS hover quirk) still opens the panel from pointerup, a scroll does not", async () => {
  await browse(touch, async page => {
    const fire = (selector, up) => page.evaluate(({ selector, up }) => {
      const target = document.querySelector("#products .product " + selector);
      const box = target.getBoundingClientRect(), x = box.x + box.width / 2, y = box.y + box.height / 2;
      const init = { bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, clientX: x, clientY: y };
      target.dispatchEvent(new PointerEvent("pointerdown", init));
      if (up) target.dispatchEvent(new PointerEvent("pointerup", { ...init, clientY: y + (up === "scroll" ? 80 : 0) }));
    }, { selector, up });
    await fire("[data-favorite-key]", true);
    await page.waitForTimeout(250);
    assert.equal(await modalShown(page), 0, "favourite");
    await fire(".product-open-text", "scroll");
    await page.waitForTimeout(250);
    assert.equal(await modalShown(page), 0, "a drag is a scroll, not a tap");
    await fire(".product-open-text", true);
    await page.waitForTimeout(250);
    assert.equal(await modalShown(page), 1, "pointerup alone opens");
  });
});

const channel = value => { const [r, g, b] = value.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [channel(a), channel(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };

test("a food has the same tile colour in the grid and in the panel, for every category on the first page", async () => {
  for (const width of [1440, 390]) {
    await browse({ viewport: { width, height: 900 } }, async page => {
      const seen = new Set();
      const total = await page.locator("#products .product").count();
      for (let index = 0; index < Math.min(total, 40); index++) {
        const card = page.locator("#products .product").nth(index);
        const category = await card.getAttribute("data-food-category");
        if (seen.has(category)) continue;
        seen.add(category);
        const tile = await card.locator(".prod-top .emoji").evaluate(node => getComputedStyle(node).backgroundColor);
        const chip = await card.locator(".tag").evaluate(node => getComputedStyle(node).color);
        await card.locator("[data-open-product]").evaluate(node => node.click());
        await page.waitForSelector("#modal.show");
        assert.equal(await page.locator("#modalContent").getAttribute("data-food-category"), category);
        assert.equal(await page.locator("#modalContent .workspace-modal-art").evaluate(node => getComputedStyle(node).backgroundColor), tile, category + " tile @" + width);
        assert.equal(await page.locator("#modalContent > .kicker").evaluate(node => getComputedStyle(node).color), chip, category + " accent @" + width);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(100);
      }
      assert.ok(seen.size >= 4, "several categories compared: " + [...seen]);
    });
  }
});

test("panel energy colours come from the same tokens as the card chips and stay readable (AA)", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    const card = page.locator("#products .product").first();
    const chips = await card.locator(".macro").evaluateAll(items => items.map(item => ({
      label: item.querySelector("span").textContent, ink: getComputedStyle(item.querySelector("strong")).color,
      bar: (getComputedStyle(item).boxShadow.match(/rgb\([^)]*\)/) || [""])[0] })));
    await card.locator("[data-open-product]").click();
    await page.waitForSelector("#modal.show");
    const tiles = await page.locator("#modalContent .nutri-table tr").evaluateAll(rows => rows.map(row => {
      const style = getComputedStyle(row), value = getComputedStyle(row.lastElementChild), label = getComputedStyle(row.firstElementChild);
      return { part: row.dataset.part, bg: style.backgroundColor, value: value.color, label: label.color,
        bar: (style.boxShadow.match(/rgb\([^)]*\)/) || [""])[0], text: row.textContent };
    }));
    const byPart = Object.fromEntries(tiles.map(tile => [tile.part, tile]));
    // card order: protein, fat, carbs, kcal
    [["protein", 0], ["fat", 1], ["carb", 2]].forEach(([part, index]) => {
      assert.equal(byPart[part].value, chips[index].ink, part + " number");
      assert.equal(byPart[part].bar, chips[index].bar, part + " bar");
    });
    assert.equal(byPart.energy.value, chips[3].ink, "kcal number");
    assert.notEqual(byPart.fat.value, byPart.protein.value);
    assert.notEqual(byPart.carb.value, byPart.fat.value);
    for (const tile of tiles) {
      assert.ok(contrast(tile.value, tile.bg) >= 4.5, tile.part + " number contrast " + contrast(tile.value, tile.bg).toFixed(2));
      assert.ok(contrast(tile.label, tile.bg) >= 4.5, tile.part + " label contrast " + contrast(tile.label, tile.bg).toFixed(2));
      assert.match(tile.text, /Энергия|Белки|Жиры|Углеводы/, "the label stays beside the number");
    }
  });
});

test("desktop panel is wider and visible: 460 px from 1280, 390 px below, white surface with a green edge, fixed while the catalog scrolls", async () => {
  for (const [width, expected] of [[1440, 460], [1280, 460], [1100, 390], [1024, 390]]) {
    await browse({ viewport: { width, height: 800 } }, async page => {
      await open(page, 0).click();
      await page.waitForSelector("#modal.show");
      const box = page.locator("#modal .modal-box");
      const rect = await box.boundingBox();
      assert.ok(Math.abs(rect.width - expected) <= 4, `${width}: panel ${rect.width}px, expected ${expected}`);
      const style = await box.evaluate(node => { const s = getComputedStyle(node); return { bg: s.backgroundColor, edge: s.borderInlineStartWidth, edgeColor: s.borderInlineStartColor, shadow: s.boxShadow }; });
      assert.equal(style.bg, "rgb(255, 255, 255)");
      assert.equal(style.edge, "3px");
      assert.notEqual(style.shadow, "none");
      const title = await page.locator("#modalTitle").evaluate(node => parseFloat(getComputedStyle(node).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize));
      assert.ok(title >= 1.6 && title <= 1.8, "title " + title + "rem");
      const before = (await box.boundingBox()).y;
      await page.mouse.move(300, 500);
      await page.mouse.wheel(0, 700);
      await page.waitForTimeout(300);
      assert.ok(await page.evaluate(() => scrollY) > 0);
      assert.equal((await box.boundingBox()).y, before, "panel stays in place");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      // the catalog is still reachable beside the panel
      const left = await page.locator("#products .product").first().boundingBox();
      assert.ok(left.x + left.width <= rect.x + 1, "cards do not sit under the panel");
    });
  }
});
