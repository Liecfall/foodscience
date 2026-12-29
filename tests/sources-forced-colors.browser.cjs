"use strict";

// Two layout regressions: the labels of the product "Sources" tab collapsed to one letter per line, and in forced
// colors the text of filled buttons vanished under the plate the browser paints behind text.
const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
// The account form only opens with a configured client, so that one state gets a signed-out stand-in.
const accountConfig = 'window.MELORALAB_SUPABASE_CONFIG = { url: "https://example.test", publishableKey: "fake" };';
const accountClient = `window.supabase = { createClient() { return { auth: {
  async getSession() { return { data: { session: null } }; }, onAuthStateChange() {} } }; } };`;

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(options, callback, { account = false } = {}) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", ...options });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (account && url.pathname.startsWith("/assets/vendor/supabase/")) return route.fulfill({ contentType: "text/javascript", body: accountClient });
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: account ? accountConfig : "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    const go = async url => {
      await page.goto("about:blank");
      await page.goto(origin + url, { waitUntil: "load" });
      await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    };
    await callback(page, go, context);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

test("sources tab: labels keep a readable column from phone to desktop, RU and DE", async () => {
  for (const lang of ["ru", "de"]) {
    await browse({}, async (page, go, context) => {
      // about:blank has no storage
      await context.addInitScript(value => { try { localStorage.setItem("foodlab-lang", value); } catch {} }, lang);
      for (const width of [320, 390, 430, 600, 820, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        // chicken is a USDA record, milk a BLS record with the long citation
        for (const product of ["chicken", "milk"]) {
          await go("/#product/" + product);
          await page.locator("#ptab-sources").click();
          const info = await page.locator("#ppanel-sources .source-list").evaluate(list => {
            const first = list.querySelector("dt").getBoundingClientRect(), value = list.querySelector("dd").getBoundingClientRect();
            return { narrowest: Math.min(...[...list.querySelectorAll("dt")].map(node => node.getBoundingClientRect().width)),
              stacked: Math.abs(first.left - value.left) < 1, overflow: list.scrollWidth - list.clientWidth };
          });
          const where = `${lang} ${width} ${product} ${JSON.stringify(info)}`;
          assert.ok(info.narrowest >= 100, where);
          assert.equal(info.stacked, width <= 600, where);
          assert.ok(info.overflow <= 0, where);
        }
      }
    });
  }
});

// The number of dark/light changes along the busiest pixel row. Painted letters give many; a bare plate gives two.
async function ink(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const png = await locator.screenshot({ animations: "disabled" });
  // Decoded in the same tab: a second tab would push the page into the background and slow every screenshot.
  return page.evaluate(async data => {
    const bytes = Uint8Array.from(atob(data), character => character.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    // inset: borders and rounded corners are not text
    const width = image.width - 12, height = image.height - 10;
    const pixels = context.getImageData(6, 5, width, height).data;
    const gray = [];
    for (let i = 0; i < pixels.length; i += 4) gray.push(.299 * pixels[i] + .587 * pixels[i + 1] + .114 * pixels[i + 2]);
    const low = Math.min(...gray), high = Math.max(...gray), middle = (low + high) / 2;
    if (high - low < 60) return 0;
    let most = 0;
    for (let row = 0; row < height; row++) {
      let changes = 0;
      for (let column = 1; column < width; column++) {
        if (gray[row * width + column] > middle !== gray[row * width + column - 1] > middle) changes++;
      }
      most = Math.max(most, changes);
    }
    return most;
  }, png.toString("base64"));
}

async function readable(page, selector, state) {
  const control = page.locator(selector).first();
  await control.waitFor({ state: "visible" });
  // A category button also holds a picture, so measure its name only.
  const label = await control.locator("strong").count() ? control.locator("strong") : control;
  const score = await ink(page, label);
  assert.ok(score >= 8, `${state} ${selector}: text is not painted (ink ${score})`);
  const colours = await control.evaluate(node => [...node.querySelectorAll("*")]
    .filter(child => child.textContent.trim() && getComputedStyle(child).color !== getComputedStyle(node).color)
    .map(child => child.tagName + "." + child.className + " " + getComputedStyle(child).color));
  assert.deepEqual(colours, [], `${state} ${selector}: a child keeps its own colour on the filled background`);
}

// The ring of a filled control has the Highlight colour of its fill, not a palette colour of the page.
async function focusRing(page, selector) {
  await page.keyboard.press("Shift");
  const style = await page.locator(selector).first().evaluate(node => {
    node.focus();
    const own = getComputedStyle(node);
    return { outline: own.outlineColor, width: parseFloat(own.outlineWidth), background: own.backgroundColor };
  });
  assert.equal(style.outline, style.background, selector + " focus ring");
  assert.ok(style.width >= 2, selector + " focus ring width " + style.width);
}

for (const colorScheme of ["dark", "light"]) {
  test(`forced colors (${colorScheme}): the text of filled buttons and selected controls is painted`, async () => {
    await browse({ forcedColors: "active", colorScheme, viewport: { width: 390, height: 844 } }, async (page, go) => {
      const check = (selector, state) => readable(page, selector, state);

      await go("/#home");
      await check("a.btn:not(.ghost):visible", "overview link");
      await check("button.btn:not(.ghost):visible", "overview button");
      await focusRing(page, "button.btn:not(.ghost):visible");

      await go("/#product/chicken");
      await check("#productDetailPage [data-product-portion]", "product");

      await go("/#catalog");
      await page.locator("details:has(#categoryGrid)").evaluate(node => { node.open = true; });
      await check("#catalogAllCategories.active", "catalog filters");
      await page.locator("#categoryGrid .category").first().click();
      await page.locator("details:has(#categoryGrid)").evaluate(node => { node.open = true; });
      await check("#categoryGrid .category.active", "selected category");

      await page.evaluate(() => window.MeloralabNavigation.openCalculator({ productId: "salmon", grams: 100 }));
      await page.waitForSelector("#nutritionDrawer.open");
      await check("#addDiary", "calculator");
      await check("#calculatorPresets button[aria-pressed=true]", "calculator preset");
      await check("#calculatorOpenDiary", "calculator secondary button");
      await page.locator("#drawerFoodSearch").click();
      await page.keyboard.press("ArrowDown");
      await check("#calculatorOptions li[aria-selected=true]", "calculator option");

      await go("/#diary");
      await check("#diaryPage .btn:not(.ghost):visible", "diary");

      await go("/#recipes");
      await check("#dishCreateInDiary", "recipes");

      await go("/#lab/dry-matter");
      await check(".lab-actions button[type=submit]", "lab");

      await go("/?fit=on#fit");
      await check("#fitPage a.fit-btn:visible", "Fit link");
      await check("#fitPage button.fit-btn:visible", "Fit button");
      await go("/?fit=on#fit/profile");
      await check("#fitPage button.fit-btn[type=submit]", "Fit profile");
    });
  });

  test(`forced colors (${colorScheme}): the account form button is painted`, async () => {
    await browse({ forcedColors: "active", colorScheme, viewport: { width: 390, height: 844 } }, async (page, go) => {
      await go("/#catalog");
      await page.locator("#accountBtn").click();
      await readable(page, "#authForm button[type=submit]", "account");
    }, { account: true });
  });
}
